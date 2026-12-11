import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "./lib/session";

// Pages anyone can see: home, sign in, apply, advertise. Everything else needs a session;
// membership (approved + paid) is checked on each page.
export async function middleware(req: NextRequest) {
  const s = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!s) {
    if (req.nextUrl.pathname.startsWith("/api/")) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/search/:path*", "/listings/:path*", "/saved/:path*", "/post/:path*", "/messages/:path*", "/partners/:path*", "/admin/:path*", "/account/:path*", "/pending/:path*", "/api/upload/:path*", "/api/stripe/checkout/:path*", "/api/stripe/portal/:path*"],
};
