import { connectDB } from "@/lib/db";
import { ServiceError } from "@/lib/errors";
import Feedback from "@/models/Feedback";
import Complaint from "@/models/Complaint";
import Counter from "@/models/Counter";
import Notification from "@/models/Notification";
import StatusHistory from "@/models/StatusHistory";
import User from "@/models/User";
import {
  createNotification,
  createNotificationsForRole,
} from "@/modules/notification/notification.service";

export interface FeedbackInput {
  rating: number;
  comment?: string;
}

export async function submitFeedback(
  userId: string,
  complaintId: string,
  feedbackInput: FeedbackInput,
) {
  await connectDB();
  await Promise.all([
    Complaint.init(),
    Counter.init(),
    Feedback.init(),
    Notification.init(),
    StatusHistory.init(),
  ]);
  const owner = await User.findOne({
    userId,
    accountStatus: "Active",
  })
    .select("_id")
    .lean()
    .exec();
  if (!owner) {
    throw new ServiceError("The active user account could not be found.", 404);
  }

  const complaint = await Complaint.findOne({
    complaintId,
    createdBy: owner._id,
  }).exec();
  if (!complaint) {
    throw new ServiceError("Complaint not found.", 404);
  }
  if (complaint.status !== "Resolved") {
    throw new ServiceError(
      "Feedback can only be submitted for resolved complaints.",
      409,
    );
  }

  const existingFeedback = await Feedback.findOne({
    complaintId: complaint._id,
  })
    .select("_id")
    .lean()
    .exec();
  if (existingFeedback) {
    throw new ServiceError(
      "Feedback has already been submitted for this complaint.",
      409,
    );
  }

  const submittedAt = new Date();
  const statusUpdate = await Complaint.updateOne(
    {
      _id: complaint._id,
      createdBy: owner._id,
      status: "Resolved",
    },
    { $set: { status: "Closed" } },
    { runValidators: true },
  ).exec();
  if (statusUpdate.modifiedCount !== 1) {
    throw new ServiceError(
      "The complaint status changed before feedback could be saved.",
      409,
    );
  }

  const savedFeedback = await Feedback.create({
    complaintId: complaint._id,
    userId: owner._id,
    rating: feedbackInput.rating,
    ...(feedbackInput.comment ? { comment: feedbackInput.comment } : {}),
    date: submittedAt,
  });
  await StatusHistory.create({
    complaintId: complaint._id,
    oldStatus: "Resolved",
    newStatus: "Closed",
    changedBy: owner._id,
    date: submittedAt,
    note: "Closed after owner feedback",
  });

  const notificationMessage = `Complaint ${complaintId} was closed after owner feedback.`;
  if (complaint.assignedTo) {
    await createNotification({
      recipientId: complaint.assignedTo,
      complaintId,
      message: notificationMessage,
    });
  }
  await createNotificationsForRole(
    "Administrator",
    complaintId,
    notificationMessage,
  );

  return {
    rating: savedFeedback.rating,
    comment: savedFeedback.comment,
    date: savedFeedback.date.toISOString(),
  };
}
