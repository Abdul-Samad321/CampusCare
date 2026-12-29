import { connection, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { adminComplaintFiltersSchema } from "@/lib/validators";
import { requireRole } from "@/modules/auth/auth.service";
import { getAllComplaintsFiltered, getAdminSummaryReports } from "@/modules/reports/reports.service";
import { getActiveMaintenanceStaff, getAllCategoriesAndLocations } from "@/modules/users/users.service";

export async function GET(request: Request) {
  await connection();

  try {
    await requireRole("Administrator");
    const url = new URL(request.url);
    const parsed = adminComplaintFiltersSchema.safeParse(
      Object.fromEntries(url.searchParams.entries()),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid complaint filters.", issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const filters = {
      ...parsed.data,
      duplicatesOnly: parsed.data.duplicatesOnly === "true",
    };
    const [summary, complaints, staff, entries] = await Promise.all([
      getAdminSummaryReports(),
      getAllComplaintsFiltered(filters),
      getActiveMaintenanceStaff(),
      getAllCategoriesAndLocations(),
    ]);

    return NextResponse.json({
      summary,
      complaints,
      staff,
      categories: entries
        .filter((entry) => entry.type === "category" && entry.isActive)
        .flatMap((entry) => (entry.categoryName ? [entry.categoryName] : [])),
      locations: entries
        .filter((entry) => entry.type === "location" && entry.isActive)
        .flatMap((entry) => (entry.building ? [entry.building] : [])),
    });
  } catch (error) {
    return apiErrorResponse(error, "Get administrator dashboard");
  }
}
