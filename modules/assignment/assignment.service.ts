import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { ServiceError } from "@/lib/errors";
import Complaint from "@/models/Complaint";
import Counter from "@/models/Counter";
import Notification from "@/models/Notification";
import StatusHistory from "@/models/StatusHistory";
import User from "@/models/User";
import {
  createNotification,
  createNotificationsForRole,
} from "@/modules/notification/notification.service";
import type {
  ComplaintPriority,
  ComplaintStatus,
  SessionUser,
} from "@/types";

export interface AssignComplaintInput {
  priority: ComplaintPriority;
  assignedTo: string;
  note?: string;
}

export interface ProgressUpdateInput {
  newStatus: "In Progress" | "Resolved" | "Closed";
  note?: string;
}

export interface DuplicateReviewInput {
  action: "confirm" | "dismiss";
  note: string;
}

async function getActiveActor(
  userId: string,
  role: SessionUser["role"],
) {
  const user = await User.findOne({
    userId,
    role,
    accountStatus: "Active",
  })
    .select("_id")
    .lean()
    .exec();

  if (!user) {
    throw new ServiceError("The active user account could not be found.", 404);
  }

  return user;
}

async function initializeAssignmentModels() {
  await Promise.all([
    Complaint.init(),
    Counter.init(),
    Notification.init(),
    StatusHistory.init(),
  ]);
}

export async function assignComplaintAndPriority(
  adminId: string,
  complaintId: string,
  input: AssignComplaintInput,
) {
  await connectDB();
  await initializeAssignmentModels();

  const admin = await getActiveActor(adminId, "Administrator");
  const staff = await User.findOne({
    userId: input.assignedTo,
    role: "Maintenance Staff",
    accountStatus: "Active",
  })
    .select("_id")
    .lean()
    .exec();
  if (!staff) {
    throw new ServiceError("Choose an active Maintenance Staff account.", 400);
  }

  const complaint = await Complaint.findOne({ complaintId }).exec();
  if (!complaint) {
    throw new ServiceError("Complaint not found.", 404);
  }
  const owner = await User.findById(complaint.createdBy)
    .select("_id")
    .lean()
    .exec();

  const oldStatus = complaint.status;
  const newStatus = oldStatus === "Submitted" ? "Assigned" : oldStatus;
  const note =
    input.note?.trim() ||
    `Assigned to maintenance staff; priority set to ${input.priority}.`;
  const changedAt = new Date();
  const update = await Complaint.updateOne(
    { _id: complaint._id, status: oldStatus },
    {
      $set: {
        assignedTo: staff._id,
        priority: input.priority,
        status: newStatus,
      },
    },
    { runValidators: true },
  ).exec();
  if (update.matchedCount !== 1) {
    throw new ServiceError(
      "The complaint changed before it could be assigned. Refresh and retry.",
      409,
    );
  }

  await StatusHistory.create({
    complaintId: complaint._id,
    oldStatus,
    newStatus,
    changedBy: admin._id,
    date: changedAt,
    note,
  });

  const message = `Complaint ${complaintId} was assigned to you (${input.priority} priority).`;
  await createNotification({ recipientId: staff._id, complaintId, message });
  if (owner) {
    await createNotification({
      recipientId: owner._id,
      complaintId,
      message: `Your complaint was assigned to maintenance staff. Priority: ${input.priority}.`,
    });
  }

  return { complaintId, status: newStatus, priority: input.priority };
}

export async function updateComplaintProgress(
  actor: SessionUser,
  complaintId: string,
  input: ProgressUpdateInput,
) {
  await connectDB();
  await initializeAssignmentModels();

  const activeActor = await getActiveActor(actor.userId, actor.role);
  const complaint = await Complaint.findOne({ complaintId }).exec();
  if (!complaint) {
    throw new ServiceError("Complaint not found.", 404);
  }

  const isStaff = actor.role === "Maintenance Staff";
  if (
    isStaff &&
    (!complaint.assignedTo || !complaint.assignedTo.equals(activeActor._id))
  ) {
    throw new ServiceError(
      "You can only update complaints assigned to you.",
      403,
    );
  }

  const allowed =
    (isStaff &&
      ((complaint.status === "Assigned" && input.newStatus === "In Progress") ||
        (complaint.status === "In Progress" &&
          input.newStatus === "Resolved"))) ||
    (actor.role === "Administrator" &&
      complaint.status === "Resolved" &&
      input.newStatus === "Closed");
  if (!allowed) {
    throw new ServiceError(
      "This status transition is not allowed for your role.",
      409,
    );
  }

  if (input.newStatus === "Resolved" && !input.note?.trim()) {
    throw new ServiceError(
      "Add a resolution note before marking the complaint resolved.",
      400,
    );
  }

  const oldStatus = complaint.status;
  const newStatus = input.newStatus;
  const note =
    input.note?.trim() ||
    (newStatus === "Closed" ? "Closed by an administrator." : "Work started.");
  const owner = await User.findById(complaint.createdBy)
    .select("_id")
    .lean()
    .exec();
  const update = await Complaint.updateOne(
    {
      _id: complaint._id,
      status: oldStatus,
      ...(isStaff ? { assignedTo: activeActor._id } : {}),
    },
    { $set: { status: newStatus } },
    { runValidators: true },
  ).exec();
  if (update.matchedCount !== 1) {
    throw new ServiceError(
      "The complaint changed before its status could be updated. Refresh and retry.",
      409,
    );
  }

  await StatusHistory.create({
    complaintId: complaint._id,
    oldStatus,
    newStatus,
    changedBy: activeActor._id,
    date: new Date(),
    note,
  });

  if (owner) {
    await createNotification({
      recipientId: owner._id,
      complaintId,
      message: `Your complaint status changed to ${newStatus}.`,
    });
  }

  if (newStatus === "Resolved") {
    await createNotificationsForRole(
      "Administrator",
      complaintId,
      `Complaint ${complaintId} has been resolved by maintenance staff.`,
    );
  }

  return { complaintId, status: newStatus };
}

export async function reviewPossibleDuplicate(
  adminId: string,
  complaintId: string,
  input: DuplicateReviewInput,
) {
  await connectDB();
  await initializeAssignmentModels();

  const admin = await getActiveActor(adminId, "Administrator");
  const complaint = await Complaint.findOne({ complaintId }).exec();
  if (!complaint) {
    throw new ServiceError("Complaint not found.", 404);
  }
  if (!complaint.isPossibleDuplicate) {
    throw new ServiceError(
      "This complaint is not flagged as a possible duplicate.",
      409,
    );
  }

  const isPossibleDuplicate = input.action === "confirm";
  const update = await Complaint.updateOne(
    { _id: complaint._id, isPossibleDuplicate: true },
    {
      $set: {
        isPossibleDuplicate,
        duplicateReviewed: true,
      },
    },
    { runValidators: true },
  ).exec();
  if (update.matchedCount !== 1) {
    throw new ServiceError(
      "The duplicate flag changed before it could be reviewed. Refresh and retry.",
      409,
    );
  }

  await StatusHistory.create({
    complaintId: complaint._id,
    oldStatus: complaint.status,
    newStatus: complaint.status,
    changedBy: admin._id,
    date: new Date(),
    note: input.note.trim(),
  });

  return {
    complaintId,
    isPossibleDuplicate,
    duplicateReviewed: true,
  };
}

export async function getAssignedTasks(
  staffId: string,
  status?: ComplaintStatus,
) {
  await connectDB();
  const staff = await getActiveActor(staffId, "Maintenance Staff");
  const baseQuery = { assignedTo: staff._id };
  const [allComplaints, resolvedIds] = await Promise.all([
    Complaint.find({
      ...baseQuery,
      ...(status ? { status } : {}),
    })
      .sort({ updatedAt: -1 })
      .populate({ path: "createdBy", select: "name email" })
      .lean()
      .exec(),
    StatusHistory.distinct("complaintId", {
      changedBy: staff._id,
      newStatus: "Resolved",
    }).exec(),
  ]);

  const complaintIds = allComplaints.map((complaint) => complaint._id);
  const history = complaintIds.length
    ? await StatusHistory.find({ complaintId: { $in: complaintIds } })
        .sort({ date: 1 })
        .populate({ path: "changedBy", select: "name role" })
        .lean()
        .exec()
    : [];
  const historyByComplaint = new Map<string, typeof history>();
  for (const entry of history) {
    const key = entry.complaintId.toString();
    const entries = historyByComplaint.get(key) ?? [];
    entries.push(entry);
    historyByComplaint.set(key, entries);
  }

  const tasks = allComplaints.map((complaint) => {
    const creator = complaint.createdBy as unknown as
      | { name: string; email: string }
      | null;
    const entries = historyByComplaint.get(complaint._id.toString()) ?? [];

    return {
      complaintId: complaint.complaintId,
      title: complaint.title,
      description: complaint.description,
      category: complaint.category,
      location: complaint.location,
      roomNumber: complaint.roomNumber,
      image: complaint.image,
      priority: complaint.priority,
      status: complaint.status,
      createdAt: complaint.createdAt?.toISOString(),
      updatedAt: complaint.updatedAt?.toISOString(),
      createdBy: creator
        ? { name: creator.name, email: creator.email }
        : null,
      statusHistory: entries.map((entry) => {
        const actorRecord = entry.changedBy as unknown as
          | { name: string; role: string }
          | null;
        return {
          oldStatus: entry.oldStatus,
          newStatus: entry.newStatus,
          note: entry.note,
          date: entry.date.toISOString(),
          changedBy: actorRecord
            ? { name: actorRecord.name, role: actorRecord.role }
            : null,
        };
      }),
    };
  });

  const [assignedCount, inProgressCount] = await Promise.all([
    Complaint.countDocuments(baseQuery).exec(),
    Complaint.countDocuments({ ...baseQuery, status: "In Progress" }).exec(),
  ]);

  return {
    tasks,
    stats: {
      assignedTasks: assignedCount,
      inProgress: inProgressCount,
      resolvedByMe: new Set(
        resolvedIds.map((id: Types.ObjectId) => id.toString()),
      ).size,
    },
  };
}
