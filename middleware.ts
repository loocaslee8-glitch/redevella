import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_LOCALE,
  getLocalizedPath,
  isLocalizedPublicPath,
  isSupportedLocale,
  stripLocalePrefix,
} from "@/lib/international";

const LOCALE_COOKIE = "redevella-locale";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const firstSegment = pathname.split("/")[1] ?? "";

  if (isSupportedLocale(firstSegment)) {
    const unprefixedPath = stripLocalePrefix(pathname);

    if (!isLocalizedPublicPath(unprefixedPath)) {
      return NextResponse.next();
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-redevella-locale", firstSegment);

    const destination = request.nextUrl.clone();
    destination.pathname = unprefixedPath;

    const response = NextResponse.rewrite(destination, {
      request: { headers: requestHeaders },
    });

    response.cookies.set(LOCALE_COOKIE, firstSegment, {
      httpOnly: true,
      maxAge: COOKIE_MAX_AGE,
      path: "/",
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
    });

    return response;
  }

  if (isLocalizedPublicPath(pathname)) {
    const savedLocale = request.cookies.get(LOCALE_COOKIE)?.value;
    const locale =
      savedLocale && isSupportedLocale(savedLocale) ? savedLocale : DEFAULT_LOCALE;
    const destination = request.nextUrl.clone();
    destination.pathname = getLocalizedPath(locale, pathname);
    return NextResponse.redirect(destination);
  }

  const requestHeaders = new Headers(request.headers);
  const savedLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  requestHeaders.set(
    "x-redevella-locale",
    savedLocale && isSupportedLocale(savedLocale) ? savedLocale : DEFAULT_LOCALE,
  );

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
