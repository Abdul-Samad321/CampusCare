import { NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/auth-token";
import { ROLE_DEFINITIONS } from "@/lib/constants";
import { loginSchema } from "@/lib/validators";
import { authenticateUser } from "@/modules/auth/auth.service";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Check the email and password fields.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  try {
    const user = await authenticateUser(parsed.data.email, parsed.data.password);
    if (!user) {
      return NextResponse.json(
        { error: "Email or password is incorrect, or the account is inactive." },
        { status: 401 },
      );
    }

    const token = await signSessionToken(user);
    const response = NextResponse.json({
      user,
      redirectTo: ROLE_DEFINITIONS[user.role].redirectTo,
    });
    response.cookies.set(
      AUTH_COOKIE_NAME,
      token,
      getSessionCookieOptions(),
    );

    return response;
  } catch (error) {
    console.error("Login request failed.", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 },
    );
  }
}
