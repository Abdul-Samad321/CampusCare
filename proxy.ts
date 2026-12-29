import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/auth-token";
import { ROLE_DEFINITIONS, USER_ROLES } from "@/lib/constants";
import type { UserRole } from "@/types";

const roleRoutes: readonly {
  prefix: string;
  roles: readonly UserRole[];
}[] = [
  { prefix: "/admin", roles: ["Administrator"] },
  { prefix: "/staff", roles: ["Maintenance Staff"] },
];

function getAllowedRoles(pathname: string): readonly UserRole[] | null {
  const normalizedPath = pathname.replace(/\/$/, "") || "/";
  const roleRoute = roleRoutes.find(
    ({ prefix }) =>
      normalizedPath === prefix ||
      normalizedPath.startsWith(`${prefix}/`),
  );

  if (roleRoute) {
    return roleRoute.roles;
  }

  if (
    normalizedPath !== "/complaints" &&
    !normalizedPath.startsWith("/complaints/")
  ) {
    return null;
  }

  if (
    normalizedPath === "/complaints" ||
    normalizedPath === "/complaints/new"
  ) {
    return ["Student / Faculty / Staff"];
  }

  if (/^\/complaints\/[^/]+$/.test(normalizedPath)) {
    return USER_ROLES;
  }

  return ["Student / Faculty / Staff"];
}

export async function proxy(request: NextRequest) {
  const allowedRoles = getAllowedRoles(request.nextUrl.pathname);
  if (!allowedRoles) {
    return NextResponse.next();
  }

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (!allowedRoles.includes(session.role)) {
    const redirectTo = ROLE_DEFINITIONS[session.role].redirectTo;
    return NextResponse.redirect(new URL(redirectTo, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/complaints/:path*", "/admin/:path*", "/staff/:path*"],
};
