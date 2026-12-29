import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { complaintCloseSchema } from "@/lib/validators";
import { requireRole } from "@/modules/auth/auth.service";
import { updateComplaintProgress } from "@/modules/assignment/assignment.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await connection();
  let admin;
  try {
    admin = await requireRole("Administrator");
  } catch (error) {
    return apiErrorResponse(error, "Authorize complaint closure");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = complaintCloseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid close request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const { id } = await context.params;
    const complaint = await updateComplaintProgress(admin, id, {
      newStatus: "Closed",
      note: parsed.data.note,
    });
    return NextResponse.json({ complaint });
  } catch (error) {
    return apiErrorResponse(error, "Close complaint");
  }
}
