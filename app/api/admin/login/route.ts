import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isAdminUser } from "@/lib/proposal-server";

export async function POST(request: Request) {
  const body=await request.json().catch(()=>null);
  if(!body||typeof body.email!=="string"||typeof body.password!=="string")return NextResponse.json({error:"Invalid credentials."},{status:400});
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL||process.env.SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url||!key)return NextResponse.json({error:"Admin sign-in is not configured."},{status:503});
  const jar=await cookies();
  const client=createServerClient(url,key,{cookies:{getAll:()=>jar.getAll(),setAll:(values:{name:string;value:string;options?:import("@supabase/ssr").CookieOptions}[])=>values.forEach(({name,value,options})=>jar.set(name,value,options))}});
  const {data,error}=await client.auth.signInWithPassword({email:body.email,password:body.password});
  if(error||!isAdminUser(data.user)){await client.auth.signOut();return NextResponse.json({error:"Sign-in failed."},{status:401});}
  return NextResponse.json({ok:true});
}

