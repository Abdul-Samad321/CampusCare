import type { UserRole } from "@/types";

export interface DemoAccount {
  userId: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export const DEMO_ACCOUNTS = [
  {
    userId: "USR-1001",
    name: "Dr. Tariq Mahmood",
    email: "admin@campuscare.edu.pk",
    password: "Admin@123",
    role: "Administrator",
  },
  {
    userId: "USR-1002",
    name: "Kamran Ahmed - Electrical & IT",
    email: "staff.electric@campuscare.edu.pk",
    password: "Staff@123",
    role: "Maintenance Staff",
  },
  {
    userId: "USR-1003",
    name: "Bilal Hassan - Plumbing & Civil",
    email: "staff.plumbing@campuscare.edu.pk",
    password: "Staff@123",
    role: "Maintenance Staff",
  },
  {
    userId: "USR-1004",
    name: "Abdul Samad",
    email: "samad@campuscare.edu.pk",
    password: "Student@123",
    role: "Student / Faculty / Staff",
  },
  {
    userId: "USR-1005",
    name: "Prof. Ayesha Siddiqui",
    email: "faculty@campuscare.edu.pk",
    password: "Student@123",
    role: "Student / Faculty / Staff",
  },
] as const satisfies readonly DemoAccount[];
