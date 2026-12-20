import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { isAdminUser } from "@/lib/proposal-server";

type SessionCookie = { name: string; value: string; options?: CookieOptions };

export async function createAdminSessionClient(writable: boolean, deferred?: Map<string, SessionCookie>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const jar = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      // Middleware handles refresh writes on page requests; Server Components cannot write cookies.
      setAll(values: SessionCookie[]) {
        if (deferred) values.forEach(cookie => deferred.set(cookie.name, cookie));
        else if (writable) values.forEach(({ name, value, options }) => jar.set(name, value, options));
      },
    },
  });
}

export function adminJson(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export function isAdminAuthUnavailable(error: { status?: number; name?: string } | null) {
  return Boolean(error && ((error.status ?? 0) >= 500 || error.name === "AuthRetryableFetchError"));
}

async function getAdminAccess(writable: boolean) {
  const client = await createAdminSessionClient(writable);
  if (!client) return { ok: false, reason: "setup", status: 503, message: "Admin sign-in is not configured." } as const;
  try {
    const { data: { user }, error } = await client.auth.getUser();
    if (isAdminAuthUnavailable(error)) throw error;
    if (!user) return { ok: false, reason: "signin", status: 401, message: "Sign in again to use the admin workspace." } as const;
    if (!isAdminUser(user)) return { ok: false, reason: "signin", status: 403, message: "This account does not have admin access." } as const;
    return { ok: true, client } as const;
  } catch {
    return { ok: false, reason: "unavailable", status: 503, message: "Admin sign-in is temporarily unavailable." } as const;
  }
}

export async function requireAdmin() {
  const access = await getAdminAccess(false);
  if (access.ok) return access.client;
  if (access.reason === "setup") redirect("/admin/login?setup=required");
  if (access.reason === "unavailable") redirect("/admin/login?setup=unavailable");
  redirect("/admin/login");
}

export async function requireAdminApi() {
  const access = await getAdminAccess(true);
  return access.ok ? access : { ok: false as const, response: adminJson({ error: access.message }, access.status) };
}
