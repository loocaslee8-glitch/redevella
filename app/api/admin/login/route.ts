import type { CookieOptions } from "@supabase/ssr";
import { adminJson, createAdminSessionClient, isAdminAuthUnavailable } from "@/lib/admin-auth";
import { isAdminUser } from "@/lib/proposal-server";
import { isAllowedSameOriginRequest, isJsonContentType, readBoundedRequestBody } from "@/lib/contact-security.mjs";

export async function POST(request: Request) {
  if (!isAllowedSameOriginRequest({
    origin: request.headers.get("origin"),
    requestOrigin: new URL(request.url).origin,
    secFetchSite: request.headers.get("sec-fetch-site"),
  })) return adminJson({ error: "Invalid sign-in request." }, 403);
  if (!isJsonContentType(request.headers.get("content-type"))) return adminJson({ error: "Invalid sign-in request." }, 415);
  const body = await readBoundedRequestBody(request, 8_000);
  if (!body.ok) return adminJson({ error: "Invalid sign-in request." }, body.reason === "too-large" ? 413 : 400);

  let input;
  try { input = JSON.parse(body.text); } catch { return adminJson({ error: "Invalid credentials." }, 400); }
  const email = typeof input?.email === "string" ? input.email.trim() : "";
  const password = typeof input?.password === "string" ? input.password : "";
  if (!email || email.length > 254 || !password || password.length > 1024) {
    return adminJson({ error: "Invalid credentials." }, 400);
  }

  // Do not give the browser a session until the trusted admin claim is verified.
  const pendingCookies = new Map<string, { name: string; value: string; options?: CookieOptions }>();
  const client = await createAdminSessionClient(false, pendingCookies);
  if (!client) return adminJson({ error: "Admin sign-in is not configured." }, 503);
  try {
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (isAdminAuthUnavailable(error)) return adminJson({ error: "Admin sign-in is temporarily unavailable. Try again shortly." }, 503);
    if (error || !isAdminUser(data.user)) {
      // Failed passwords must not sign out an existing session. If a non-admin
      // did authenticate, discard only the new session on this device.
      if (data.session) await client.auth.signOut({ scope: "local" });
      return adminJson({ error: "Sign-in failed. Check your credentials and admin access." }, 401);
    }
    const response = adminJson({ ok: true });
    pendingCookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    return response;
  } catch {
    return adminJson({ error: "Admin sign-in is temporarily unavailable. Try again shortly." }, 503);
  }
}
