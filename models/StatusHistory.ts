import mongoose, { Schema } from "mongoose";
import { COMPLAINT_STATUSES } from "@/lib/constants";
import type { IStatusHistory } from "@/types";

const statusHistorySchema = new Schema<IStatusHistory>({
  complaintId: {
    type: Schema.Types.ObjectId,
    ref: "Complaint",
    required: true,
    index: true,
  },
  oldStatus: {
    type: String,
    required: true,
    enum: ["None", ...COMPLAINT_STATUSES],
  },
  newStatus: { type: String, required: true, enum: [...COMPLAINT_STATUSES] },
  changedBy: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  date: { type: Date, default: Date.now },
  note: { type: String, required: true, trim: true, maxlength: 1000 },
});

const StatusHistory =
  mongoose.models.StatusHistory ??
  mongoose.model<IStatusHistory>("StatusHistory", statusHistorySchema);

export default StatusHistory;
