import { NextResponse } from "next/server";
import { getPublicClient } from "@/lib/proposal-server";

export async function POST(request:Request,{params}:{params:Promise<{token:string}>}) {
 const {token}=await params;
 if(!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return NextResponse.json({error:"Proposal not found."},{status:404});
 const body=await request.json().catch(()=>null);
 if(!body||!["accept","decline"].includes(body.action)) return NextResponse.json({error:"Invalid response."},{status:400});
 const db=getPublicClient();
 const {data,error}=await db.rpc("respond_to_client_proposal",{p_token:token,p_action:body.action});
 if(error||!data) return NextResponse.json({error:"Proposal is unavailable or has already been answered."},{status:404});
 return NextResponse.json({ok:true,status:data});
}
