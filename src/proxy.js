import { NextResponse } from "next/server";
import { auth } from "@/auth";

// Next 16 renamed middleware → proxy. Page routes are gated here on the server,
// API routes additionally authenticate every request themselves.
export default auth((req) => {
  if (!req.auth) {
    const url = new URL("/signin", req.nextUrl.origin);
    url.searchParams.set("callbackUrl", req.nextUrl.pathname + req.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*", "/board/:path*", "/invite/:path*"],
};
