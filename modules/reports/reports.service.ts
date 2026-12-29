import { connectDB } from "@/lib/db";
import { COMPLAINT_PRIORITIES, COMPLAINT_STATUSES } from "@/lib/constants";
import Complaint from "@/models/Complaint";
import Feedback from "@/models/Feedback";
import User from "@/models/User";
import type { ComplaintPriority, ComplaintStatus } from "@/types";

export interface AdminComplaintFilters {
  status?: ComplaintStatus;
  category?: string;
  location?: string;
  priority?: ComplaintPriority;
  dateFrom?: string;
  dateTo?: string;
  duplicatesOnly?: boolean;
  search?: string;
}

type BreakdownItem = { label: string; count: number };

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function countMap(
  rows: { _id: string; count: number }[],
): Map<string, number> {
  return new Map(rows.map((row) => [row._id, row.count]));
}

export async function getAdminSummaryReports() {
  await connectDB();
  const [
    totalComplaints,
    pendingAction,
    resolvedAndClosed,
    flaggedDuplicates,
    statusRows,
    categoryRows,
    priorityRows,
    averageRows,
    recentFeedback,
  ] = await Promise.all([
    Complaint.countDocuments().exec(),
    Complaint.countDocuments({
      status: { $in: ["Submitted", "Assigned", "In Progress"] },
    }).exec(),
    Complaint.countDocuments({ status: { $in: ["Resolved", "Closed"] } }).exec(),
    Complaint.countDocuments({ isPossibleDuplicate: true }).exec(),
    Complaint.aggregate<{ _id: string; count: number }>([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]).exec(),
    Complaint.aggregate<{ _id: string; count: number }>([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
    ]).exec(),
    Complaint.aggregate<{ _id: string; count: number }>([
      { $group: { _id: "$priority", count: { $sum: 1 } } },
    ]).exec(),
    Feedback.aggregate<{ _id: null; average: number }>([
      { $group: { _id: null, average: { $avg: "$rating" } } },
    ]).exec(),
    Feedback.find()
      .sort({ date: -1 })
      .limit(6)
      .lean()
      .exec(),
  ]);

  const recentUserIds = [
    ...new Set(recentFeedback.map((entry) => entry.userId.toString())),
  ];
  const recentComplaintIds = [
    ...new Set(recentFeedback.map((entry) => entry.complaintId.toString())),
  ];
  const [users, complaints] = await Promise.all([
    recentUserIds.length
      ? User.find({ _id: { $in: recentUserIds } })
          .select("name")
          .lean()
          .exec()
      : [],
    recentComplaintIds.length
      ? Complaint.find({ _id: { $in: recentComplaintIds } })
          .select("complaintId title")
          .lean()
          .exec()
      : [],
  ]);
  const userNames = new Map(users.map((user) => [user._id.toString(), user.name]));
  const complaintDetails = new Map(
    complaints.map((complaint) => [
      complaint._id.toString(),
      { complaintId: complaint.complaintId, title: complaint.title },
    ]),
  );

  const statusCountMap = countMap(statusRows);
  const priorityCountMap = countMap(priorityRows);
  const statusBreakdown: BreakdownItem[] = COMPLAINT_STATUSES.map((status) => ({
    label: status,
    count: statusCountMap.get(status) ?? 0,
  }));
  const priorityBreakdown: BreakdownItem[] = COMPLAINT_PRIORITIES.map(
    (priority) => ({
      label: priority,
      count: priorityCountMap.get(priority) ?? 0,
    }),
  );

  return {
    totalComplaints,
    pendingAction,
    resolvedAndClosed,
    flaggedDuplicates,
    byStatus: statusBreakdown,
    byCategory: categoryRows.map((row) => ({
      label: row._id,
      count: row.count,
    })),
    byPriority: priorityBreakdown,
    averageFeedbackRating: averageRows[0]?.average ?? null,
    recentFeedback: recentFeedback.map((entry) => {
      const complaint = complaintDetails.get(entry.complaintId.toString());
      return {
        complaintId: complaint?.complaintId ?? "",
        title: complaint?.title ?? "Complaint",
        userName: userNames.get(entry.userId.toString()) ?? "Campus user",
        rating: entry.rating,
        comment: entry.comment,
        date: entry.date.toISOString(),
      };
    }),
  };
}

export async function getAllComplaintsFiltered(
  filters: AdminComplaintFilters = {},
) {
  await connectDB();
  const query: Record<string, unknown> = {};
  if (filters.status) query.status = filters.status;
  if (filters.category) query.category = filters.category;
  if (filters.location) query.location = filters.location;
  if (filters.priority) query.priority = filters.priority;
  if (filters.duplicatesOnly) query.isPossibleDuplicate = true;

  if (filters.dateFrom || filters.dateTo) {
    const createdAt: { $gte?: Date; $lt?: Date } = {};
    if (filters.dateFrom) {
      createdAt.$gte = new Date(`${filters.dateFrom}T00:00:00.000Z`);
    }
    if (filters.dateTo) {
      const end = new Date(`${filters.dateTo}T00:00:00.000Z`);
      end.setUTCDate(end.getUTCDate() + 1);
      createdAt.$lt = end;
    }
    query.createdAt = createdAt;
  }

  const search = filters.search?.trim();
  if (search) {
    const expression = new RegExp(escapeRegExp(search), "i");
    query.$or = [
      { complaintId: expression },
      { title: expression },
      { description: expression },
      { category: expression },
      { location: expression },
    ];
  }

  const complaints = await Complaint.find(query)
    .sort({ createdAt: -1 })
    .populate({ path: "createdBy", select: "userId name email" })
    .populate({ path: "assignedTo", select: "userId name email" })
    .lean()
    .exec();
  const duplicateOfIds = [
    ...new Set(
      complaints.flatMap((complaint) =>
        complaint.duplicateOf ? [complaint.duplicateOf] : [],
      ),
    ),
  ];
  const linkedComplaints = duplicateOfIds.length
    ? await Complaint.find({ complaintId: { $in: duplicateOfIds } })
        .select("complaintId title category location status")
        .lean()
        .exec()
    : [];
  const linkedById = new Map(
    linkedComplaints.map((complaint) => [
      complaint.complaintId,
      {
        complaintId: complaint.complaintId,
        title: complaint.title,
        category: complaint.category,
        location: complaint.location,
        status: complaint.status,
      },
    ]),
  );

  return complaints.map((complaint) => {
    const creator = complaint.createdBy as unknown as
      | { userId: string; name: string; email: string }
      | null;
    const assigned = complaint.assignedTo as unknown as
      | { userId: string; name: string; email: string }
      | null;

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
      isPossibleDuplicate: complaint.isPossibleDuplicate,
      duplicateOf: complaint.duplicateOf,
      duplicateComplaint: complaint.duplicateOf
        ? linkedById.get(complaint.duplicateOf) ?? null
        : null,
      duplicateReviewed: complaint.duplicateReviewed,
      createdAt: complaint.createdAt?.toISOString(),
      updatedAt: complaint.updatedAt?.toISOString(),
      createdBy: creator
        ? {
            userId: creator.userId,
            name: creator.name,
            email: creator.email,
          }
        : null,
      assignedTo: assigned
        ? {
            userId: assigned.userId,
            name: assigned.name,
            email: assigned.email,
          }
        : null,
    };
  });
}
