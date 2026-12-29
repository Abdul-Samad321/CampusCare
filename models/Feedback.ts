import mongoose, { Schema } from "mongoose";
import type { IFeedback } from "@/types";

const feedbackSchema = new Schema<IFeedback>({
  complaintId: {
    type: Schema.Types.ObjectId,
    ref: "Complaint",
    required: true,
    unique: true,
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, trim: true, maxlength: 2000 },
  date: { type: Date, default: Date.now },
});

const Feedback =
  mongoose.models.Feedback ??
  mongoose.model<IFeedback>("Feedback", feedbackSchema);

export default Feedback;
