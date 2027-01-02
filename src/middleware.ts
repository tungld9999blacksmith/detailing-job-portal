import { NextResponse, type NextRequest } from "next/server";

// Convenience only: a cookie may be fake. The real check is in requireStaff().
export function middleware(request: NextRequest) {
  if (request.cookies.has("session")) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = { matcher: ["/staff/:path*", "/portal/:path*"] };