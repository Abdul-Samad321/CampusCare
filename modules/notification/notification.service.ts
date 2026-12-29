import type { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { nextSequence } from "@/lib/sequence";
import { ServiceError } from "@/lib/errors";
import Notification from "@/models/Notification";
import User from "@/models/User";
import type { INotification, UserRole } from "@/types";

export interface NotificationInput {
  recipientId: Types.ObjectId;
  complaintId: string;
  message: string;
}

export interface NotificationView {
  notificationId: string;
  complaintId: string;
  message: string;
  readStatus: boolean;
  date: string;
}

function toNotificationView(notification: INotification): NotificationView {
  return {
    notificationId: notification.notificationId,
    complaintId: notification.complaintId,
    message: notification.message,
    readStatus: notification.readStatus,
    date: notification.date.toISOString(),
  };
}

export async function createNotification(
  input: NotificationInput,
): Promise<NotificationView> {
  await connectDB();
  const sequence = await nextSequence("notification", 0);
  const notificationId = `NTF-${String(sequence).padStart(4, "0")}`;
  const values = {
    notificationId,
    recipient: input.recipientId,
    complaintId: input.complaintId,
    message: input.message,
    readStatus: false,
    date: new Date(),
  };

  const notification = await Notification.create(values);
  return toNotificationView(notification);
}

export async function createNotificationsForRole(
  role: UserRole,
  complaintId: string,
  message: string,
): Promise<NotificationView[]> {
  await connectDB();
  const users = await User.find({ role, accountStatus: "Active" })
    .select("_id")
    .lean()
    .exec();
  const notifications: NotificationView[] = [];
  for (const user of users) {
    notifications.push(
      await createNotification({
        recipientId: user._id,
        complaintId,
        message,
      }),
    );
  }
  return notifications;
}

async function getUserObjectId(userId: string) {
  await connectDB();
  const user = await User.findOne({ userId, accountStatus: "Active" })
    .select("_id")
    .lean()
    .exec();

  if (!user) {
    throw new ServiceError("The active user account could not be found.", 404);
  }

  return user._id;
}

export async function getUserNotifications(userId: string): Promise<{
  notifications: NotificationView[];
  unreadCount: number;
}> {
  const recipientId = await getUserObjectId(userId);
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: recipientId })
      .sort({ date: -1 })
      .limit(50)
      .lean()
      .exec(),
    Notification.countDocuments({ recipient: recipientId, readStatus: false }),
  ]);

  return {
    notifications: notifications.map((notification) =>
      toNotificationView(notification),
    ),
    unreadCount,
  };
}

export async function markAsRead(
  notificationId: string,
  userId: string,
): Promise<NotificationView> {
  const recipientId = await getUserObjectId(userId);
  const notification = await Notification.findOneAndUpdate(
    { notificationId, recipient: recipientId },
    { $set: { readStatus: true } },
    { new: true, runValidators: true },
  )
    .lean()
    .exec();

  if (!notification) {
    throw new ServiceError("Notification not found.", 404);
  }

  return toNotificationView(notification);
}

export async function markAllAsRead(userId: string): Promise<number> {
  const recipientId = await getUserObjectId(userId);
  const result = await Notification.updateMany(
    { recipient: recipientId, readStatus: false },
    { $set: { readStatus: true } },
  ).exec();

  return result.modifiedCount;
}
