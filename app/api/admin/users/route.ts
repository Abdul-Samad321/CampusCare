import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { createUserSchema } from "@/lib/validators";
import { requireRole } from "@/modules/auth/auth.service";
import { createUser, getAllUsers } from "@/modules/users/users.service";

export async function GET() {
  await connection();
  try {
    await requireRole("Administrator");
    return NextResponse.json({ users: await getAllUsers() });
  } catch (error) {
    return apiErrorResponse(error, "Get users");
  }
}

export async function POST(request: Request) {
  await connection();
  try {
    await requireRole("Administrator");
  } catch (error) {
    return apiErrorResponse(error, "Authorize user creation");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid user details.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const user = await createUser(parsed.data);
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error, "Create user");
  }
}
