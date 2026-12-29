import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/auth-token";
import { connectDB } from "@/lib/db";
import { ServiceError } from "@/lib/errors";
import User from "@/models/User";
import type { SessionUser, UserRole } from "@/types";

const BCRYPT_ROUNDS = 12;

export class AuthenticationError extends ServiceError {
  constructor(
    message: string,
    status: 401 | 403,
  ) {
    super(message, status);
    this.name = "AuthenticationError";
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export async function authenticateUser(
  email: string,
  password: string,
): Promise<SessionUser | null> {
  await connectDB();
  const user = await User.findOne({ email: email.trim().toLowerCase() })
    .select("+passwordHash")
    .exec();

  if (
    !user ||
    user.accountStatus !== "Active" ||
    !(await verifyPassword(password, user.passwordHash))
  ) {
    return null;
  }

  return {
    userId: user.userId,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const claims = await verifySessionToken(token);
  if (!claims) {
    return null;
  }

  await connectDB();
  const user = await User.findOne({ userId: claims.userId })
    .select("userId name email role accountStatus")
    .lean()
    .exec();

  if (
    !user ||
    user.accountStatus !== "Active" ||
    user.role !== claims.role
  ) {
    return null;
  }

  return {
    userId: user.userId,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function requireAuth(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new AuthenticationError("Authentication is required.", 401);
  }

  return user;
}

export async function requireRole(
  ...allowedRoles: readonly UserRole[]
): Promise<SessionUser> {
  const user = await requireAuth();
  if (!allowedRoles.includes(user.role)) {
    throw new AuthenticationError("You are not allowed to access this resource.", 403);
  }

  return user;
}
