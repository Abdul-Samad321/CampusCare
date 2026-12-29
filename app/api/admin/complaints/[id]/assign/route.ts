import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { complaintAssignmentSchema } from "@/lib/validators";
import { requireRole } from "@/modules/auth/auth.service";
import { assignComplaintAndPriority } from "@/modules/assignment/assignment.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await connection();
  let admin;
  try {
    admin = await requireRole("Administrator");
  } catch (error) {
    return apiErrorResponse(error, "Authorize complaint assignment");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = complaintAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid assignment details.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const { id } = await context.params;
    const result = await assignComplaintAndPriority(admin.userId, id, parsed.data);
    return NextResponse.json({ complaint: result });
  } catch (error) {
    return apiErrorResponse(error, "Assign complaint");
  }
}
