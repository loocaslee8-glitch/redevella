"use client";

import { useState } from "react";
import { createClient } from "@supabase/supabase-js";

export default function AdminLogin() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError("");
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if(!url||!key){setError("Admin sign-in is not configured.");setBusy(false);return;}
    const client=createClient(url,key);
    const {error}=await client.auth.signInWithPassword({email,password});
    setBusy(false);
    if(error){setError("Sign-in failed. Check your credentials and try again.");return;}
    window.location.assign("/admin");
  }
  return <main className="page-shell section-shell"><div className="page-kicker">REDEVELLA / PRIVATE ADMIN</div><h1 className="page-title">Admin sign in</h1><form onSubmit={submit} className="form-card" style={{maxWidth:520}}><label className="form-field"><span>Email</span><input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="form-field"><span>Password</span><input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p role="alert" className="form-error">{error}</p>}<button className="button button-dark" disabled={busy}>{busy?"Signing in…":"Sign in"}</button></form><p className="local-note">Access is restricted to the server-side ADMIN_EMAILS allowlist.</p></main>;
}
