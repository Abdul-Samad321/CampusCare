import mongoose, { Schema } from "mongoose";
import type { ICategoryLocation } from "@/types";

const categoryLocationSchema = new Schema<ICategoryLocation>(
  {
    type: {
      type: String,
      required: true,
      enum: ["category", "location"],
      index: true,
    },
    categoryName: { type: String, trim: true, maxlength: 100 },
    building: { type: String, trim: true, maxlength: 160 },
    roomDetails: { type: String, trim: true, maxlength: 300 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

categoryLocationSchema.index({ type: 1, isActive: 1 });

const CategoryLocation =
  mongoose.models.CategoryLocation ??
  mongoose.model<ICategoryLocation>(
    "CategoryLocation",
    categoryLocationSchema,
  );

export default CategoryLocation;
