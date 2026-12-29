import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { complaintProgressSchema } from "@/lib/validators";
import { requireRole } from "@/modules/auth/auth.service";
import { updateComplaintProgress } from "@/modules/assignment/assignment.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await connection();
  let staff;
  try {
    staff = await requireRole("Maintenance Staff");
  } catch (error) {
    return apiErrorResponse(error, "Authorize task status update");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = complaintProgressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid task status update.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const { id } = await context.params;
    const complaint = await updateComplaintProgress(staff, id, parsed.data);
    return NextResponse.json({ complaint });
  } catch (error) {
    return apiErrorResponse(error, "Update task status");
  }
}
