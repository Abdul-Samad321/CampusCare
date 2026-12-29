import { z } from "zod";
import {
  ACCOUNT_STATUSES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  USER_ROLES,
} from "@/lib/constants";

const emailSchema = z.string().trim().email("Enter a valid email address.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const userManagementSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    email: emailSchema.optional(),
    password: z.string().min(8).max(128).optional(),
    role: z.enum(USER_ROLES).optional(),
    accountStatus: z.enum(ACCOUNT_STATUSES).optional(),
  })
  .refine(
    (user) =>
      Object.values(user).some((value) => value !== undefined),
    { error: "Provide at least one user field to update." },
  );

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailSchema,
  password: z.string().min(8).max(128),
  role: z.enum(USER_ROLES),
  accountStatus: z.enum(ACCOUNT_STATUSES).default("Active"),
});

export const complaintCreationSchema = z.object({
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(10).max(5000),
  category: z.string().trim().min(2).max(100),
  location: z.string().trim().min(2).max(160),
  roomNumber: z.string().trim().max(40).optional(),
  image: z
    .string()
    .trim()
    .regex(/^\/uploads\/[A-Za-z0-9._-]+$/, "Upload an image using CampusCare.")
    .optional(),
  priority: z.enum(COMPLAINT_PRIORITIES).default("Medium"),
});

export const complaintFiltersSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES).optional(),
  search: z.string().trim().max(120).optional(),
});

export const assignmentSchema = z.object({
  complaintId: z.string().trim().min(1),
  assignedToUserId: z.string().trim().min(1),
});

export const complaintAssignmentSchema = z.object({
  priority: z.enum(COMPLAINT_PRIORITIES),
  assignedTo: z.string().trim().min(1),
  note: z.string().trim().min(1).max(1000),
});

export const duplicateReviewSchema = z.object({
  action: z.enum(["confirm", "dismiss"]),
  note: z.string().trim().min(1).max(1000),
});

export const complaintProgressSchema = z
  .object({
    newStatus: z.enum(["In Progress", "Resolved"]),
    note: z.string().trim().max(1000).optional(),
  })
  .refine(
    (input) => input.newStatus !== "Resolved" || Boolean(input.note?.trim()),
    { error: "Add a resolution note before marking the complaint resolved." },
  );

export const complaintCloseSchema = z.object({
  note: z.string().trim().max(1000).optional(),
});

export const adminComplaintFiltersSchema = z
  .object({
    status: z.enum(COMPLAINT_STATUSES).optional(),
    category: z.string().trim().max(100).optional(),
    location: z.string().trim().max(160).optional(),
    priority: z.enum(COMPLAINT_PRIORITIES).optional(),
    dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    duplicatesOnly: z.enum(["true", "false"]).optional(),
    search: z.string().trim().max(120).optional(),
  })
  .refine(
    (filters) =>
      !filters.dateFrom ||
      !filters.dateTo ||
      filters.dateFrom <= filters.dateTo,
    { error: "The start date must not be after the end date." },
  );

export const staffTaskFiltersSchema = z.object({
  status: z.enum(["All", ...COMPLAINT_STATUSES] as const).optional(),
});

export const userUpdateSchema = z
  .object({
    role: z.enum(USER_ROLES).optional(),
    accountStatus: z.enum(ACCOUNT_STATUSES).optional(),
  })
  .refine(
    (user) =>
      user.role !== undefined || user.accountStatus !== undefined,
    { error: "Provide a role or account status to update." },
  );

export const statusUpdateSchema = z.object({
  complaintId: z.string().trim().min(1),
  status: z.enum(COMPLAINT_STATUSES),
  note: z.string().trim().max(1000).optional(),
});

export const feedbackSchema = z.object({
  complaintId: z.string().trim().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional(),
});

export const notificationReadSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("read"),
    notificationId: z.string().trim().min(1),
  }),
  z.object({ action: z.literal("read-all") }),
]);

export const categoryLocationSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("category"),
    categoryName: z.string().trim().min(2).max(100),
  }),
  z.object({
    type: z.literal("location"),
    building: z.string().trim().min(2).max(160),
    roomDetails: z.string().trim().max(300).optional(),
  }),
]);

export const categoryLocationUpdateSchema = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("category"),
      categoryName: z.string().trim().min(2).max(100).optional(),
      isActive: z.boolean().optional(),
    })
    .refine(
      (data) =>
        data.categoryName !== undefined || data.isActive !== undefined,
      { error: "Provide a category name or active state to update." },
    ),
  z
    .object({
      type: z.literal("location"),
      building: z.string().trim().min(2).max(160).optional(),
      roomDetails: z.string().trim().max(300).optional(),
      isActive: z.boolean().optional(),
    })
    .refine(
      (data) =>
        data.building !== undefined ||
        data.roomDetails !== undefined ||
        data.isActive !== undefined,
      { error: "Provide a location field or active state to update." },
    ),
]);

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type ComplaintCreationInput = z.infer<
  typeof complaintCreationSchema
>;
