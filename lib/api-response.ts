import { NextResponse } from "next/server";
import { ServiceError } from "@/lib/errors";

export function apiErrorResponse(error: unknown, context: string) {
  if (error instanceof ServiceError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode },
    );
  }

  console.error(`${context} failed.`, error);
  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500 },
  );
}
