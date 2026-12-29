import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/auth.service";
import { getActiveCategoriesAndLocations } from "@/modules/complaint/complaint.service";

export async function GET() {
  await connection();

  try {
    await requireAuth();
    return NextResponse.json(await getActiveCategoriesAndLocations());
  } catch (error) {
    return apiErrorResponse(error, "Get campus metadata");
  }
}
