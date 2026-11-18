import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_LOCALE,
  getLocalizedPath,
  isLocalizedPublicPath,
  isSupportedLocale,
  stripLocalePrefix,
} from "@/lib/international";

const LOCALE_COOKIE = "redevella-locale";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Keep the existing Supabase-backed admin authentication boundary intact.
  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }

    const url =
      process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const key =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      return NextResponse.redirect(
        new URL("/admin/login?setup=required", request.url),
      );
    }

    let response = NextResponse.next({ request });
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(
          cookies: {
            name: string;
            value: string;
            options?: import("@supabase/ssr").CookieOptions;
          }[],
        ) {
          cookies.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookies.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || user.app_metadata?.redevella_admin !== true) {
      const login = new URL("/admin/login", request.url);
      login.searchParams.set("next", pathname);
      return NextResponse.redirect(login);
    }

    return response;
  }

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

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
