import { NextResponse } from "next/server";

export function middleware(req) {
  const sessionToken =
    req.cookies.get("next-auth.session-token") ||
    req.cookies.get("__Secure-next-auth.session-token");

  const isBoardRoute = req.nextUrl.pathname.startsWith("/board");
  const isDashboard = req.nextUrl.pathname.startsWith("/dashboard");

  if ((isBoardRoute || isDashboard) && !sessionToken) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/board/:path*", "/dashboard/:path*"],
};