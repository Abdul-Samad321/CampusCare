import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { notificationReadSchema } from "@/lib/validators";
import { requireAuth } from "@/modules/auth/auth.service";
import {
  getUserNotifications,
  markAllAsRead,
  markAsRead,
} from "@/modules/notification/notification.service";

export async function GET() {
  await connection();

  try {
    const user = await requireAuth();
    return NextResponse.json(await getUserNotifications(user.userId));
  } catch (error) {
    return apiErrorResponse(error, "Get notifications");
  }
}

export async function PATCH(request: Request) {
  let user;
  try {
    user = await requireAuth();
  } catch (error) {
    return apiErrorResponse(error, "Authorize notification update");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsed = notificationReadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid notification read request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    if (parsed.data.action === "read") {
      await markAsRead(parsed.data.notificationId, user.userId);
    } else {
      await markAllAsRead(user.userId);
    }

    return NextResponse.json(await getUserNotifications(user.userId));
  } catch (error) {
    return apiErrorResponse(error, "Update notifications");
  }
}
