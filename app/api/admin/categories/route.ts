import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { categoryLocationSchema } from "@/lib/validators";
import { requireRole } from "@/modules/auth/auth.service";
import {
  createCategoryOrLocation,
  getAllCategoriesAndLocations,
} from "@/modules/users/users.service";

export async function GET() {
  await connection();
  try {
    await requireRole("Administrator");
    return NextResponse.json({
      categoriesAndLocations: await getAllCategoriesAndLocations(),
    });
  } catch (error) {
    return apiErrorResponse(error, "Get categories and locations");
  }
}

export async function POST(request: Request) {
  await connection();
  try {
    await requireRole("Administrator");
  } catch (error) {
    return apiErrorResponse(error, "Authorize category creation");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = categoryLocationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid category or location.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const entry = await createCategoryOrLocation(parsed.data);
    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error, "Create category or location");
  }
}
