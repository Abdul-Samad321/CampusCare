import { connection, NextResponse } from "next/server";
import { AuthenticationError, requireAuth } from "@/modules/auth/auth.service";

export async function GET() {
  await connection();

  try {
    const user = await requireAuth();
    return NextResponse.json({ user });
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }

    console.error("Session lookup failed.", error);
    return NextResponse.json(
      { error: "Unable to retrieve the current session." },
      { status: 500 },
    );
  }
}
