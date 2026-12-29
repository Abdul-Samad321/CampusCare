import type {
  ComplaintPriority,
  ComplaintStatus,
  UserRole,
} from "@/types";

export const USER_ROLES = [
  "Student / Faculty / Staff",
  "Administrator",
  "Maintenance Staff",
] as const satisfies readonly UserRole[];

export const ACCOUNT_STATUSES = ["Active", "Inactive"] as const;

export const COMPLAINT_STATUSES = [
  "Submitted",
  "Assigned",
  "In Progress",
  "Resolved",
  "Closed",
] as const satisfies readonly ComplaintStatus[];

export const COMPLAINT_PRIORITIES = [
  "Low",
  "Medium",
  "Urgent",
] as const satisfies readonly ComplaintPriority[];

export const ROLE_DEFINITIONS = {
  "Student / Faculty / Staff": {
    label: "Student / Faculty / Staff",
    redirectTo: "/complaints",
  },
  Administrator: {
    label: "Administrator",
    redirectTo: "/admin",
  },
  "Maintenance Staff": {
    label: "Maintenance Staff",
    redirectTo: "/staff",
  },
} as const satisfies Record<UserRole, { label: string; redirectTo: string }>;

export const STATUS_TRANSITIONS: Record<
  ComplaintStatus,
  readonly ComplaintStatus[]
> = {
  Submitted: ["Assigned"],
  Assigned: ["In Progress"],
  "In Progress": ["Resolved"],
  Resolved: ["Closed"],
  Closed: [],
};

export const STATUS_METADATA: Record<
  ComplaintStatus,
  { label: string; color: string }
> = {
  Submitted: { label: "Submitted", color: "slate" },
  Assigned: { label: "Assigned", color: "blue" },
  "In Progress": { label: "In Progress", color: "amber" },
  Resolved: { label: "Resolved", color: "emerald" },
  Closed: { label: "Closed", color: "slate" },
};

export const PRIORITY_METADATA: Record<
  ComplaintPriority,
  { label: string; color: string }
> = {
  Low: { label: "Low", color: "slate" },
  Medium: { label: "Medium", color: "orange" },
  Urgent: { label: "Urgent", color: "rose" },
};

export const DEFAULT_CATEGORIES = [
  "Electricity & Lighting",
  "Water Leakage & Plumbing",
  "Internet & Wi-Fi",
  "Furniture & Fixtures",
  "Cleanliness & Sanitation",
  "HVAC & Cooling",
] as const;

export const DEFAULT_BUILDINGS = [
  "Academic Block A - CS & SE",
  "Academic Block B",
  "Central Library",
  "Jinnah Boys Hostel",
  "Admin & Exam Block",
] as const;

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;
