import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { feedbackSchema } from "@/lib/validators";
import { requireRole } from "@/modules/auth/auth.service";
import { submitFeedback } from "@/modules/feedback/feedback.service";

export async function POST(request: Request) {
  let user;
  try {
    user = await requireRole("Student / Faculty / Staff");
  } catch (error) {
    return apiErrorResponse(error, "Authorize feedback submission");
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

  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Feedback must include a rating from 1 to 5.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const feedback = await submitFeedback(
      user.userId,
      parsed.data.complaintId,
      parsed.data,
    );
    return NextResponse.json({ feedback, status: "Closed" }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error, "Submit complaint feedback");
  }
}
