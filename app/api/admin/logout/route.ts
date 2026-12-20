import { adminJson, createAdminSessionClient } from "@/lib/admin-auth";
import { isAllowedSameOriginRequest } from "@/lib/contact-security.mjs";

export async function POST(request: Request) {
  if (!isAllowedSameOriginRequest({
    origin: request.headers.get("origin"),
    requestOrigin: new URL(request.url).origin,
    secFetchSite: request.headers.get("sec-fetch-site"),
  })) return adminJson({ error: "Invalid sign-out request." }, 403);

  const client = await createAdminSessionClient(true);
  if (!client) return adminJson({ error: "Admin sign-out is not configured." }, 503);
  try {
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) return adminJson({ error: "Sign-out could not be confirmed. Try again shortly." }, 503);
    return adminJson({ ok: true });
  } catch {
    return adminJson({ error: "Sign-out could not be confirmed. Try again shortly." }, 503);
  }
}
