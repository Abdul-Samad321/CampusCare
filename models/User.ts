import mongoose, { Schema } from "mongoose";
import { ACCOUNT_STATUSES, USER_ROLES } from "@/lib/constants";
import type { IUser } from "@/types";

const userSchema = new Schema<IUser>(
  {
    userId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, required: true, enum: [...USER_ROLES] },
    accountStatus: {
      type: String,
      required: true,
      enum: [...ACCOUNT_STATUSES],
      default: "Active",
    },
  },
  { timestamps: true },
);

const User =
  mongoose.models.User ?? mongoose.model<IUser>("User", userSchema);

export default User;
