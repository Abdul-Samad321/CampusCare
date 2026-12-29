import mongoose, { Schema } from "mongoose";

interface ICounter {
  key: string;
  sequence: number;
}

const counterSchema = new Schema<ICounter>(
  {
    key: { type: String, required: true, unique: true },
    sequence: { type: Number, required: true, default: 0, min: 0 },
  },
  { versionKey: false },
);

const Counter =
  mongoose.models.Counter ?? mongoose.model<ICounter>("Counter", counterSchema);

export default Counter;
