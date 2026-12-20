"use client";

import { useState } from "react";


export default function AdminLogin() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError("");
    try {
      const response=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});
      const result=await response.json().catch(()=>null);
      if(!response.ok||result?.ok!==true){setError(result?.error||"Sign-in failed. Try again shortly.");return;}
      window.location.replace("/admin");
    } catch {
      setError("Could not reach the sign-in service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  return <div className="page-shell section-shell"><div className="page-kicker">REDEVELLA / PRIVATE ADMIN</div><h1 className="page-title">Admin sign in</h1><form onSubmit={submit} className="form-card" style={{maxWidth:520}}><label className="form-field"><span>Email</span><input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="form-field"><span>Password</span><input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p role="alert" className="form-error">{error}</p>}<button className="button button-dark" disabled={busy}>{busy?"Signing in…":"Sign in"}</button></form><p className="local-note">Sign-in is limited to an administrator account configured in Supabase.</p></div>;
}

