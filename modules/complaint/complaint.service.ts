import { type Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { ServiceError } from "@/lib/errors";
import { nextSequence } from "@/lib/sequence";
import CategoryLocation from "@/models/CategoryLocation";
import Complaint from "@/models/Complaint";
import Counter from "@/models/Counter";
import Feedback from "@/models/Feedback";
import Notification from "@/models/Notification";
import StatusHistory from "@/models/StatusHistory";
import User from "@/models/User";
import type {
  ComplaintPriority,
  ComplaintStatus,
  IComplaint,
  SessionUser,
  StatusHistoryState,
} from "@/types";
import type { ComplaintCreationInput } from "@/lib/validators";
import { createNotificationsForRole } from "@/modules/notification/notification.service";
import { checkPossibleDuplicate } from "@/modules/duplicate/duplicate.service";

export interface ComplaintFilters {
  status?: ComplaintStatus;
  search?: string;
}

export interface ComplaintListItem {
  complaintId: string;
  title: string;
  category: string;
  location: string;
  roomNumber?: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  isPossibleDuplicate: boolean;
  duplicateOf?: string;
  createdAt: string;
}

export interface CreatedComplaint extends ComplaintListItem {
  description: string;
  image?: string;
}

export interface ComplaintDetails extends ComplaintListItem {
  description: string;
  image?: string;
  createdBy: { name: string };
  assignedTo: {
    userId: string;
    name: string;
    email: string;
    role: string;
  } | null;
  statusHistory: {
    oldStatus: StatusHistoryState;
    newStatus: ComplaintStatus;
    changedBy: { name: string; role: string } | null;
    date: string;
    note: string;
  }[];
  feedback: { rating: number; comment?: string; date: string } | null;
}

function toIsoString(date: Date | undefined, field: string): string {
  if (!date) {
    throw new Error(`Persisted complaint is missing ${field}.`);
  }

  return date.toISOString();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toComplaintListItem(complaint: IComplaint & { _id: Types.ObjectId }) {
  return {
    complaintId: complaint.complaintId,
    title: complaint.title,
    category: complaint.category,
    location: complaint.location,
    roomNumber: complaint.roomNumber,
    priority: complaint.priority,
    status: complaint.status,
    isPossibleDuplicate: complaint.isPossibleDuplicate,
    duplicateOf: complaint.duplicateOf,
    createdAt: toIsoString(complaint.createdAt, "createdAt"),
  } satisfies ComplaintListItem;
}

export async function createComplaint(
  userId: string,
  data: ComplaintCreationInput,
) {
  await connectDB();
  await Promise.all([
    Complaint.init(),
    Counter.init(),
    StatusHistory.init(),
    Notification.init(),
  ]);
  const creator = await User.findOne({
    userId,
    accountStatus: "Active",
  })
    .select("_id")
    .lean()
    .exec();

  if (!creator) {
    throw new ServiceError("The active user account could not be found.", 404);
  }

  const duplicate = await checkPossibleDuplicate({
    category: data.category,
    location: data.location,
  });
  const year = new Date().getFullYear();
  const prefix = `CMP-${year}-`;
  const latestComplaint = await Complaint.findOne({
    complaintId: { $regex: `^${prefix}\\d+$` },
  })
    .sort({ complaintId: -1 })
    .select("complaintId")
    .lean()
    .exec();
  const lastSequence = latestComplaint
    ? Number(latestComplaint.complaintId.slice(prefix.length))
    : 0;

  if (!Number.isSafeInteger(lastSequence) || lastSequence < 0) {
    throw new Error("The latest complaint identifier is invalid.");
  }

  const sequence = await nextSequence(`complaint:${year}`, lastSequence);
  const complaintId = `${prefix}${String(sequence).padStart(4, "0")}`;
  const complaint = await Complaint.create({
    ...data,
    complaintId,
    status: "Submitted",
    createdBy: creator._id,
    isPossibleDuplicate: duplicate.isPossibleDuplicate,
    ...(duplicate.duplicateOf ? { duplicateOf: duplicate.duplicateOf } : {}),
    duplicateReviewed: false,
  });

  const submittedAt = new Date();
  await StatusHistory.create({
    complaintId: complaint._id,
    oldStatus: "None",
    newStatus: "Submitted",
    changedBy: creator._id,
    date: submittedAt,
    note: "Complaint submitted",
  });

  await createNotificationsForRole(
    "Administrator",
    complaintId,
    `A new complaint was submitted: ${complaint.title}.`,
  );

  return {
    ...toComplaintListItem(complaint),
    description: complaint.description,
    image: complaint.image,
  } satisfies CreatedComplaint;
}

export async function getComplaintsForUser(
  userId: string,
  filters: ComplaintFilters = {},
): Promise<ComplaintListItem[]> {
  await connectDB();
  const user = await User.findOne({ userId, accountStatus: "Active" })
    .select("_id")
    .lean()
    .exec();

  if (!user) {
    throw new ServiceError("The active user account could not be found.", 404);
  }

  const search = filters.search?.trim();
  const expression = search
    ? new RegExp(escapeRegExp(search), "i")
    : undefined;
  const query = {
    createdBy: user._id,
    ...(filters.status ? { status: filters.status } : {}),
    ...(expression
      ? {
          $or: [
            { complaintId: expression },
            { title: expression },
            { category: expression },
            { location: expression },
          ],
        }
      : {}),
  };

  const complaints = await Complaint.find(query)
    .sort({ createdAt: -1 })
    .lean()
    .exec();

  return complaints.map((complaint) => toComplaintListItem(complaint));
}

export async function getComplaintByIdForViewer(
  complaintId: string,
  viewer: SessionUser,
): Promise<ComplaintDetails | null> {
  await connectDB();
  const user = await User.findOne({
    userId: viewer.userId,
    accountStatus: "Active",
  })
    .select("_id")
    .lean()
    .exec();

  if (!user) {
    return null;
  }

  const complaintQuery =
    viewer.role === "Student / Faculty / Staff"
      ? Complaint.findOne({ complaintId, createdBy: user._id })
      : viewer.role === "Maintenance Staff"
        ? Complaint.findOne({ complaintId, assignedTo: user._id })
        : Complaint.findOne({ complaintId });
  const complaint = await complaintQuery.lean().exec();
  if (!complaint) {
    return null;
  }

  const [creator, assignedTo, history, feedback] = await Promise.all([
    User.findById(complaint.createdBy).select("name").lean().exec(),
    complaint.assignedTo
      ? User.findById(complaint.assignedTo)
          .select("userId name email role")
          .lean()
          .exec()
      : null,
    StatusHistory.find({ complaintId: complaint._id })
      .sort({ date: 1 })
      .lean()
      .exec(),
    Feedback.findOne({ complaintId: complaint._id }).lean().exec(),
  ]);

  const actorIds = [
    ...new Map(
      history.map((entry) => [
        entry.changedBy.toString(),
        entry.changedBy,
      ]),
    ).values(),
  ];
  const actors = actorIds.length
    ? await User.find({ _id: { $in: actorIds } })
        .select("name role")
        .lean()
        .exec()
    : [];
  const actorById = new Map(
    actors.map((actor) => [actor._id.toString(), actor]),
  );

  if (!creator) {
    throw new Error("Complaint creator record is missing.");
  }

  return {
    ...toComplaintListItem(complaint),
    description: complaint.description,
    image: complaint.image,
    createdBy: { name: creator.name },
    assignedTo: assignedTo
      ? {
          userId: assignedTo.userId,
          name: assignedTo.name,
          email: assignedTo.email,
          role: assignedTo.role,
        }
      : null,
    statusHistory: history.map((entry) => {
      const actor = actorById.get(entry.changedBy.toString());
      return {
        oldStatus: entry.oldStatus,
        newStatus: entry.newStatus,
        changedBy: actor ? { name: actor.name, role: actor.role } : null,
        date: toIsoString(entry.date, "status history date"),
        note: entry.note,
      };
    }),
    feedback: feedback
      ? {
          rating: feedback.rating,
          comment: feedback.comment,
          date: toIsoString(feedback.date, "feedback date"),
        }
      : null,
  };
}

export async function getActiveCategoriesAndLocations(): Promise<{
  categories: string[];
  locations: string[];
}> {
  await connectDB();
  const [categories, locations] = await Promise.all([
    CategoryLocation.find({ type: "category", isActive: true })
      .sort({ categoryName: 1 })
      .select("categoryName")
      .lean()
      .exec(),
    CategoryLocation.find({ type: "location", isActive: true })
      .sort({ building: 1 })
      .select("building")
      .lean()
      .exec(),
  ]);

  return {
    categories: categories.flatMap((item) =>
      item.categoryName ? [item.categoryName] : [],
    ),
    locations: locations.flatMap((item) =>
      item.building ? [item.building] : [],
    ),
  };
}
