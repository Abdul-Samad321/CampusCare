import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/auth.service";
import { getComplaintByIdForViewer } from "@/modules/complaint/complaint.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await connection();

  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const complaint = await getComplaintByIdForViewer(id, user);
    if (!complaint) {
      return NextResponse.json({ error: "Complaint not found." }, { status: 404 });
    }

    return NextResponse.json({ complaint });
  } catch (error) {
    return apiErrorResponse(error, "Get complaint details");
  }
}
