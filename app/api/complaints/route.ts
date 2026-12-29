import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import {
  complaintCreationSchema,
  complaintFiltersSchema,
} from "@/lib/validators";
import { requireAuth, requireRole } from "@/modules/auth/auth.service";
import {
  createComplaint,
  getComplaintsForUser,
} from "@/modules/complaint/complaint.service";

export async function GET(request: Request) {
  await connection();

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const parsedFilters = complaintFiltersSchema.safeParse({
    ...(status && status !== "All" ? { status } : {}),
    ...(url.searchParams.has("search")
      ? { search: url.searchParams.get("search") }
      : {}),
  });

  if (!parsedFilters.success) {
    return NextResponse.json(
      { error: "Invalid complaint filters.", issues: parsedFilters.error.issues },
      { status: 400 },
    );
  }

  try {
    const user = await requireAuth();
    const complaints = await getComplaintsForUser(
      user.userId,
      parsedFilters.data,
    );
    return NextResponse.json({ complaints });
  } catch (error) {
    return apiErrorResponse(error, "Get complaints");
  }
}

export async function POST(request: Request) {
  let user;
  try {
    user = await requireRole("Student / Faculty / Staff");
  } catch (error) {
    return apiErrorResponse(error, "Authorize complaint creation");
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

  const parsed = complaintCreationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Review the complaint details and try again.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const complaint = await createComplaint(user.userId, parsed.data);
    return NextResponse.json({ complaint }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error, "Create complaint");
  }
}
