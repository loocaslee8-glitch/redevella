"use client";

import Link from "next/link";

export default function AdminUnavailable({ reset }: { reset: () => void }) {
  return <div className="page-shell section-shell">
    <h1 className="page-title">The workspace could not load</h1>
    <p className="page-lede">Check your connection or the Supabase project status, then try again.</p>
    <button className="button button-outline" type="button" onClick={reset}>Try again</button>
    <Link className="button button-outline" href="/admin/login">Return to sign-in</Link>
  </div>;
}
