import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { categoryLocationUpdateSchema } from "@/lib/validators";
import { requireRole } from "@/modules/auth/auth.service";
import { updateCategoryOrLocation } from "@/modules/users/users.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await connection();
  try {
    await requireRole("Administrator");
  } catch (error) {
    return apiErrorResponse(error, "Authorize category update");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = categoryLocationUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid category or location update.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const { id } = await context.params;
    const entry = await updateCategoryOrLocation(id, parsed.data);
    return NextResponse.json({ entry });
  } catch (error) {
    return apiErrorResponse(error, "Update category or location");
  }
}
