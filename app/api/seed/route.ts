import { NextResponse } from "next/server";
import { seedDemoData } from "@/lib/seed";

export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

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
