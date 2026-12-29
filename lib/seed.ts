import type { Types } from "mongoose";
import CategoryLocation from "@/models/CategoryLocation";
import Complaint from "@/models/Complaint";
import Feedback from "@/models/Feedback";
import Notification from "@/models/Notification";
import StatusHistory from "@/models/StatusHistory";
import User from "@/models/User";
import { connectDB } from "@/lib/db";
import {
  DEFAULT_BUILDINGS,
  DEFAULT_CATEGORIES,
} from "@/lib/constants";
import { DEMO_ACCOUNTS } from "@/lib/demo-credentials";
import { hashPassword } from "@/modules/auth/auth.service";
import type { ComplaintStatus, IUser } from "@/types";

type SeededUser = IUser & { _id: Types.ObjectId };

type SeedHistoryEvent = {
  oldStatus: ComplaintStatus | "None";
  newStatus: ComplaintStatus;
  changedBy: Types.ObjectId;
  date: Date;
  note: string;
};

type SeedComplaint = {
  complaintId: string;
  title: string;
  description: string;
  category: string;
  location: string;
  roomNumber?: string;
  priority: "Low" | "Medium" | "Urgent";
  status: ComplaintStatus;
  createdBy: SeededUser;
  assignedTo?: SeededUser;
  isPossibleDuplicate?: boolean;
  duplicateOf?: string;
  history: SeedHistoryEvent[];
};

const seedDate = (day: number, hour = 9) =>
  new Date(Date.UTC(2026, 10, day, hour));

export async function seedDemoData() {
  await connectDB();

  const users = await Promise.all(
    DEMO_ACCOUNTS.map(async (account) => {
      const passwordHash = await hashPassword(account.password);
      const user = await User.findOneAndUpdate(
        { email: account.email },
        {
          $set: {
            userId: account.userId,
            name: account.name,
            email: account.email,
            passwordHash,
            role: account.role,
            accountStatus: "Active",
          },
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
      ).exec();

      if (!user) {
        throw new Error(`Unable to seed demo user ${account.email}.`);
      }

      return user;
    }),
  );

  const userByEmail = new Map(users.map((user) => [user.email, user]));
  const admin = userByEmail.get("admin@campuscare.edu.pk");
  const electricalStaff = userByEmail.get("staff.electric@campuscare.edu.pk");
  const plumbingStaff = userByEmail.get("staff.plumbing@campuscare.edu.pk");
  const student = userByEmail.get("samad@campuscare.edu.pk");
  const faculty = userByEmail.get("faculty@campuscare.edu.pk");

  if (!admin || !electricalStaff || !plumbingStaff || !student || !faculty) {
    throw new Error("Demo user records are incomplete.");
  }

  await Promise.all([
    ...DEFAULT_CATEGORIES.map((categoryName) =>
      CategoryLocation.updateOne(
        { type: "category", categoryName },
        { $set: { type: "category", categoryName, isActive: true } },
        { upsert: true, runValidators: true },
      ).exec(),
    ),
    ...DEFAULT_BUILDINGS.map((building) =>
      CategoryLocation.updateOne(
        { type: "location", building },
        { $set: { type: "location", building, isActive: true } },
        { upsert: true, runValidators: true },
      ).exec(),
    ),
  ]);

  const complaints: SeedComplaint[] = [
    {
      complaintId: "CMP-2026-0001",
      title: "Flickering lights in the computer lab",
      description:
        "Several ceiling lights in the CS lab flicker during lectures and need an electrical inspection.",
      category: "Electricity & Lighting",
      location: "Academic Block A - CS & SE",
      roomNumber: "A-204",
      priority: "Medium",
      status: "Submitted",
      createdBy: student,
      history: [
        {
          oldStatus: "None",
          newStatus: "Submitted",
          changedBy: student._id,
          date: seedDate(18),
          note: "Complaint submitted.",
        },
      ],
    },
    {
      complaintId: "CMP-2026-0002",
      title: "Water leak by the west restroom",
      description:
        "Water is pooling outside the west restroom and the source appears to be a leaking pipe.",
      category: "Water Leakage & Plumbing",
      location: "Admin & Exam Block",
      roomNumber: "Ground floor, west corridor",
      priority: "Urgent",
      status: "Assigned",
      createdBy: faculty,
      assignedTo: plumbingStaff,
      history: [
        {
          oldStatus: "None",
          newStatus: "Submitted",
          changedBy: faculty._id,
          date: seedDate(16),
          note: "Complaint submitted.",
        },
        {
          oldStatus: "None",
          newStatus: "Assigned",
          changedBy: admin._id,
          date: seedDate(16, 11),
          note: "Assigned to the plumbing and civil team.",
        },
      ],
    },
    {
      complaintId: "CMP-2026-0003",
      title: "Possible duplicate: damp floor near west restroom",
      description:
        "A damp floor and slow drip were reported near the same west restroom pipe leak.",
      category: "Water Leakage & Plumbing",
      location: "Admin & Exam Block",
      roomNumber: "Ground floor, west corridor",
      priority: "Urgent",
      status: "In Progress",
      createdBy: student,
      assignedTo: plumbingStaff,
      isPossibleDuplicate: true,
      duplicateOf: "CMP-2026-0002",
      history: [
        {
          oldStatus: "None",
          newStatus: "Submitted",
          changedBy: student._id,
          date: seedDate(15),
          note: "Complaint submitted and flagged for possible duplication.",
        },
        {
          oldStatus: "None",
          newStatus: "Assigned",
          changedBy: admin._id,
          date: seedDate(15, 10),
          note: "Assigned to the plumbing and civil team for review.",
        },
        {
          oldStatus: "Assigned",
          newStatus: "In Progress",
          changedBy: plumbingStaff._id,
          date: seedDate(16, 8),
          note: "Inspection started; related report CMP-2026-0002 is being reviewed.",
        },
      ],
    },
    {
      complaintId: "CMP-2026-0004",
      title: "Unstable Wi-Fi in the central library",
      description:
        "The study area on the second floor repeatedly loses its wireless connection.",
      category: "Internet & Wi-Fi",
      location: "Central Library",
      roomNumber: "Level 2",
      priority: "Medium",
      status: "Resolved",
      createdBy: faculty,
      assignedTo: electricalStaff,
      history: [
        {
          oldStatus: "Submitted",
          newStatus: "Submitted",
          changedBy: faculty._id,
          date: seedDate(10),
          note: "Complaint submitted.",
        },
        {
          oldStatus: "Submitted",
          newStatus: "Assigned",
          changedBy: admin._id,
          date: seedDate(10, 11),
          note: "Assigned to the electrical and IT team.",
        },
        {
          oldStatus: "Assigned",
          newStatus: "In Progress",
          changedBy: electricalStaff._id,
          date: seedDate(11, 9),
          note: "Access point and network cabling inspected.",
        },
        {
          oldStatus: "In Progress",
          newStatus: "Resolved",
          changedBy: electricalStaff._id,
          date: seedDate(12, 14),
          note: "Access point reconfigured and connectivity verified.",
        },
      ],
    },
    {
      complaintId: "CMP-2026-0005",
      title: "Broken study chairs in the hostel common room",
      description:
        "Two chairs in the Jinnah Boys Hostel common room have loose legs and need repair or replacement.",
      category: "Furniture & Fixtures",
      location: "Jinnah Boys Hostel",
      roomNumber: "Common room",
      priority: "Low",
      status: "Closed",
      createdBy: student,
      assignedTo: plumbingStaff,
      history: [
        {
          oldStatus: "Submitted",
          newStatus: "Submitted",
          changedBy: student._id,
          date: seedDate(5),
          note: "Complaint submitted.",
        },
        {
          oldStatus: "Submitted",
          newStatus: "Assigned",
          changedBy: admin._id,
          date: seedDate(5, 11),
          note: "Assigned to the campus maintenance team.",
        },
        {
          oldStatus: "Assigned",
          newStatus: "In Progress",
          changedBy: plumbingStaff._id,
          date: seedDate(6, 9),
          note: "Repair materials and replacement chair arranged.",
        },
        {
          oldStatus: "In Progress",
          newStatus: "Resolved",
          changedBy: plumbingStaff._id,
          date: seedDate(7, 14),
          note: "Chairs repaired and checked for stability.",
        },
        {
          oldStatus: "Resolved",
          newStatus: "Closed",
          changedBy: student._id,
          date: seedDate(8, 10),
          note: "Reporter confirmed the repair.",
        },
      ],
    },
  ];

  const seededComplaints = new Map<string, Types.ObjectId>();
  for (const complaint of complaints) {
    const { history, ...complaintFields } = complaint;
    const record = await Complaint.findOneAndUpdate(
      { complaintId: complaint.complaintId },
      {
        $set: {
          ...complaintFields,
          createdBy: complaint.createdBy._id,
          ...(complaint.assignedTo
            ? { assignedTo: complaint.assignedTo._id }
            : {}),
          duplicateReviewed: false,
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    ).exec();

    if (!record) {
      throw new Error(`Unable to seed complaint ${complaint.complaintId}.`);
    }
    seededComplaints.set(complaint.complaintId, record._id);

    for (const event of history) {
      await StatusHistory.updateOne(
        {
          complaintId: record._id,
          oldStatus: event.oldStatus,
          newStatus: event.newStatus,
          date: event.date,
        },
        {
          $set: {
            changedBy: event.changedBy,
            note: event.note,
          },
        },
        { upsert: true, runValidators: true },
      ).exec();
    }

    const recipient = complaint.createdBy;
    await Notification.updateOne(
      { notificationId: `NTF-${complaint.complaintId}` },
      {
        $set: {
          notificationId: `NTF-${complaint.complaintId}`,
          recipient: recipient._id,
          complaintId: complaint.complaintId,
          message: `Your request "${complaint.title}" is ${complaint.status.toLowerCase()}.`,
          readStatus: false,
          date: seedDate(18, 15),
        },
      },
      { upsert: true, runValidators: true },
    ).exec();
  }

  const feedbackEntries = [
    {
      complaintId: "CMP-2026-0004",
      user: faculty,
      rating: 5,
      comment: "The connection is stable again. Thank you for the quick fix.",
      date: seedDate(13, 10),
    },
    {
      complaintId: "CMP-2026-0005",
      user: student,
      rating: 4,
      comment: "The chairs are repaired and safe to use.",
      date: seedDate(9, 10),
    },
  ];

  for (const feedback of feedbackEntries) {
    const complaintObjectId = seededComplaints.get(feedback.complaintId);
    if (!complaintObjectId) {
      throw new Error(`Missing seeded complaint ${feedback.complaintId}.`);
    }

    await Feedback.updateOne(
      { complaintId: complaintObjectId },
      {
        $set: {
          complaintId: complaintObjectId,
          userId: feedback.user._id,
          rating: feedback.rating,
          comment: feedback.comment,
          date: feedback.date,
        },
      },
      { upsert: true, runValidators: true },
    ).exec();
  }

  return {
    users: users.length,
    categories: DEFAULT_CATEGORIES.length,
    locations: DEFAULT_BUILDINGS.length,
    complaints: complaints.length,
    statusHistory: complaints.reduce(
      (count, complaint) => count + complaint.history.length,
      0,
    ),
    notifications: complaints.length,
    feedback: feedbackEntries.length,
  };
}
