import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { staffTaskFiltersSchema } from "@/lib/validators";
import { requireRole } from "@/modules/auth/auth.service";
import { getAssignedTasks } from "@/modules/assignment/assignment.service";

export async function GET(request: Request) {
  await connection();
  try {
    const staff = await requireRole("Maintenance Staff");
    const parsed = staffTaskFiltersSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams.entries()),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid task status filter.", issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const result = await getAssignedTasks(
      staff.userId,
      parsed.data.status && parsed.data.status !== "All"
        ? parsed.data.status
        : undefined,
    );
    return NextResponse.json(result);
  } catch (error) {
    return apiErrorResponse(error, "Get staff tasks");
  }
}
