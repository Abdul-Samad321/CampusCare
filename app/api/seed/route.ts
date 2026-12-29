import { NextResponse } from "next/server";
import { seedDemoData } from "@/lib/seed";

export async function POST() {
  try {
    const counts = await seedDemoData();
    return NextResponse.json({
      message: "CampusCare demo data is ready.",
      counts,
    });
  } catch (error) {
    console.error("Demo data seeding failed.", error);
    return NextResponse.json(
      { error: "Unable to seed demo data. Check the database connection." },
      { status: 500 },
    );
  }
}
