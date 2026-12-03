import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const locale =
    pathname === "/en" || pathname.startsWith("/en/") ? "en" : "ar";
  const headers = new Headers(request.headers);
  headers.set("x-bytex-locale", locale);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
