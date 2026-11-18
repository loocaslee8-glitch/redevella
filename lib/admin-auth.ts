import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isAdminUser } from "@/lib/proposal-server";

export async function requireAdmin() {
  const jar = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase authentication is not configured.");
  const client = createServerClient(url, key, {
    cookies: { getAll: () => jar.getAll(), setAll: (values: { name: string; value: string; options?: import("@supabase/ssr").CookieOptions }[]) => values.forEach(({ name, value, options }) => jar.set(name, value, options)) },
  });
  const { data: { user } } = await client.auth.getUser();
  if (!user || !isAdminUser(user)) redirect("/admin/login");
  return client;
}
