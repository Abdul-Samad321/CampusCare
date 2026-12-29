import type { Types } from "mongoose";

export type UserRole =
  | "Student / Faculty / Staff"
  | "Administrator"
  | "Maintenance Staff";

export type AccountStatus = "Active" | "Inactive";

export type ComplaintPriority = "Low" | "Medium" | "Urgent";

export type ComplaintStatus =
  | "Submitted"
  | "Assigned"
  | "In Progress"
  | "Resolved"
  | "Closed";

export type StatusHistoryState = ComplaintStatus | "None";

export interface IUser {
  userId: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IComplaint {
  complaintId: string;
  title: string;
  description: string;
  category: string;
  location: string;
  roomNumber?: string;
  image?: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  createdBy: Types.ObjectId;
  assignedTo?: Types.ObjectId;
  isPossibleDuplicate: boolean;
  duplicateOf?: string;
  duplicateReviewed: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IStatusHistory {
  complaintId: Types.ObjectId;
  oldStatus: StatusHistoryState;
  newStatus: ComplaintStatus;
  changedBy: Types.ObjectId;
  date: Date;
  note: string;
}

export type CategoryLocationType = "category" | "location";

export interface ICategoryLocation {
  type: CategoryLocationType;
  categoryName?: string;
  building?: string;
  roomDetails?: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface INotification {
  notificationId: string;
  recipient: Types.ObjectId;
  complaintId: string;
  message: string;
  readStatus: boolean;
  date: Date;
}

export interface IFeedback {
  complaintId: Types.ObjectId;
  userId: Types.ObjectId;
  rating: number;
  comment?: string;
  date: Date;
}

export interface SessionUser {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
}
