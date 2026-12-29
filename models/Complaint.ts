import mongoose, { Schema } from "mongoose";
import {
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from "@/lib/constants";
import type { IComplaint } from "@/types";

const complaintSchema = new Schema<IComplaint>(
  {
    complaintId: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    category: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    roomNumber: { type: String, trim: true },
    image: { type: String, trim: true },
    priority: {
      type: String,
      required: true,
      enum: [...COMPLAINT_PRIORITIES],
      default: "Medium",
    },
    status: {
      type: String,
      required: true,
      enum: [...COMPLAINT_STATUSES],
      default: "Submitted",
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User" },
    isPossibleDuplicate: { type: Boolean, default: false },
    duplicateOf: { type: String, trim: true },
    duplicateReviewed: { type: Boolean, default: false },
  },
  { timestamps: true },
);

complaintSchema.index({ status: 1, category: 1, location: 1 });
complaintSchema.index({ createdBy: 1 });
complaintSchema.index({ assignedTo: 1 });

const Complaint =
  mongoose.models.Complaint ??
  mongoose.model<IComplaint>("Complaint", complaintSchema);

export default Complaint;
