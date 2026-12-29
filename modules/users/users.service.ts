import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { ServiceError } from "@/lib/errors";
import { nextSequence } from "@/lib/sequence";
import CategoryLocation from "@/models/CategoryLocation";
import Counter from "@/models/Counter";
import User from "@/models/User";
import { hashPassword } from "@/modules/auth/auth.service";
import type {
  AccountStatus,
  CategoryLocationType,
  UserRole,
} from "@/types";
import type {
  categoryLocationSchema,
  categoryLocationUpdateSchema,
} from "@/lib/validators";
import type { z } from "zod";

export type CreateManagedUserInput = {
  name: string;
  email: string;
  password: string;
  role: UserRole;
};

export type UpdateManagedUserInput = {
  role?: UserRole;
  accountStatus?: AccountStatus;
};

export type CreateCategoryLocationInput = z.infer<
  typeof categoryLocationSchema
>;
export type UpdateCategoryLocationInput = z.infer<
  typeof categoryLocationUpdateSchema
>;

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getAllUsers() {
  await connectDB();
  const users = await User.find()
    .select("-passwordHash")
    .sort({ createdAt: -1 })
    .lean()
    .exec();

  return users.map((user) => ({
    userId: user.userId,
    name: user.name,
    email: user.email,
    role: user.role,
    accountStatus: user.accountStatus,
    createdAt: user.createdAt?.toISOString(),
  }));
}

export async function getActiveMaintenanceStaff() {
  await connectDB();
  const users = await User.find({
    role: "Maintenance Staff",
    accountStatus: "Active",
  })
    .select("userId name email")
    .sort({ name: 1 })
    .lean()
    .exec();

  return users.map(({ userId, name, email }) => ({ userId, name, email }));
}

export async function createUser(input: CreateManagedUserInput) {
  await connectDB();
  await Promise.all([User.init(), Counter.init()]);
  const passwordHash = await hashPassword(input.password);
  const email = input.email.trim().toLowerCase();
  const duplicate = await User.findOne({ email }).select("_id").lean().exec();
  if (duplicate) {
    throw new ServiceError("A user with this email already exists.", 409);
  }

  const prefix = "USR-";
  const latestUser = await User.findOne({
    userId: { $regex: `^${prefix}\\d+$` },
  })
    .sort({ userId: -1 })
    .select("userId")
    .lean()
    .exec();
  const lastSequence = latestUser
    ? Number(latestUser.userId.slice(prefix.length))
    : 0;
  if (!Number.isSafeInteger(lastSequence) || lastSequence < 0) {
    throw new Error("The latest user identifier is invalid.");
  }

  const sequence = await nextSequence("user", lastSequence);
  try {
    const user = await User.create({
      userId: `${prefix}${String(sequence).padStart(4, "0")}`,
      name: input.name.trim(),
      email,
      passwordHash,
      role: input.role,
      accountStatus: "Active",
    });

    return {
      userId: user.userId,
      name: user.name,
      email: user.email,
      role: user.role,
      accountStatus: user.accountStatus,
    };
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ServiceError("A user with this email already exists.", 409);
    }
    throw error;
  }
}

export async function updateUser(
  userId: string,
  input: UpdateManagedUserInput,
) {
  await connectDB();
  const update: Partial<{ role: UserRole; accountStatus: AccountStatus }> = {};
  if (input.role !== undefined) update.role = input.role;
  if (input.accountStatus !== undefined) {
    update.accountStatus = input.accountStatus;
  }

  const user = await User.findOneAndUpdate(
    { userId },
    { $set: update },
    { new: true, runValidators: true },
  )
    .select("-passwordHash")
    .lean()
    .exec();

  if (!user) {
    throw new ServiceError("User not found.", 404);
  }

  return {
    userId: user.userId,
    name: user.name,
    email: user.email,
    role: user.role,
    accountStatus: user.accountStatus,
  };
}

export async function getAllCategoriesAndLocations() {
  await connectDB();
  const entries = await CategoryLocation.find()
    .sort({ type: 1, categoryName: 1, building: 1 })
    .lean()
    .exec();

  return entries.map((entry) => ({
    id: entry._id.toString(),
    type: entry.type as CategoryLocationType,
    categoryName: entry.categoryName,
    building: entry.building,
    roomDetails: entry.roomDetails,
    isActive: entry.isActive,
  }));
}

async function assertUniqueCategoryLocation(
  type: CategoryLocationType,
  value: string,
  excludeId?: string,
) {
  const field = type === "category" ? "categoryName" : "building";
  const duplicate = await CategoryLocation.findOne({
    type,
    [field]: new RegExp(`^${escapeRegExp(value)}$`, "i"),
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  })
    .select("_id")
    .lean()
    .exec();

  if (duplicate) {
    throw new ServiceError(
      `This ${type === "category" ? "category" : "location"} already exists.`,
      409,
    );
  }
}

export async function createCategoryOrLocation(
  input: CreateCategoryLocationInput,
) {
  await connectDB();
  const value =
    input.type === "category" ? input.categoryName : input.building;
  await assertUniqueCategoryLocation(input.type, value);

  const entry = await CategoryLocation.create(input);
  return {
    id: entry._id.toString(),
    type: entry.type,
    categoryName: entry.categoryName,
    building: entry.building,
    roomDetails: entry.roomDetails,
    isActive: entry.isActive,
  };
}

export async function updateCategoryOrLocation(
  id: string,
  input: UpdateCategoryLocationInput,
) {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError("Category or location not found.", 404);
  }

  const update: Record<string, unknown> = {};
  if (input.type === "category") {
    if (input.categoryName !== undefined) {
      await assertUniqueCategoryLocation(
        "category",
        input.categoryName,
        id,
      );
      update.categoryName = input.categoryName;
    }
    if (input.isActive !== undefined) update.isActive = input.isActive;
  } else {
    if (input.building !== undefined) {
      await assertUniqueCategoryLocation("location", input.building, id);
      update.building = input.building;
    }
    if (input.roomDetails !== undefined) {
      update.roomDetails = input.roomDetails;
    }
    if (input.isActive !== undefined) update.isActive = input.isActive;
  }

  const entry = await CategoryLocation.findOneAndUpdate(
    { _id: id, type: input.type },
    { $set: update },
    { new: true, runValidators: true },
  )
    .lean()
    .exec();

  if (!entry) {
    throw new ServiceError("Category or location not found.", 404);
  }

  return {
    id: entry._id.toString(),
    type: entry.type,
    categoryName: entry.categoryName,
    building: entry.building,
    roomDetails: entry.roomDetails,
    isActive: entry.isActive,
  };
}
