import mongoose, { Schema } from "mongoose";
import type { INotification } from "@/types";

const notificationSchema = new Schema<INotification>({
  notificationId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  recipient: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  complaintId: { type: String, required: true, trim: true, index: true },
  message: { type: String, required: true, trim: true, maxlength: 500 },
  readStatus: { type: Boolean, default: false },
  date: { type: Date, default: Date.now },
});

const Notification =
  mongoose.models.Notification ??
  mongoose.model<INotification>("Notification", notificationSchema);

export default Notification;
