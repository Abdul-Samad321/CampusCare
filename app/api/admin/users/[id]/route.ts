import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { userUpdateSchema } from "@/lib/validators";
import { requireRole } from "@/modules/auth/auth.service";
import { updateUser } from "@/modules/users/users.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await connection();
  try {
    await requireRole("Administrator");
  } catch (error) {
    return apiErrorResponse(error, "Authorize user update");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = userUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid user update.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const { id } = await context.params;
    const user = await updateUser(id, parsed.data);
    return NextResponse.json({ user });
  } catch (error) {
    return apiErrorResponse(error, "Update user");
  }
}
