import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getSiteUrl } from "@/lib/site";

export async function PATCH(request:Request) {
 const db=await requireAdmin();
 const body=await request.json().catch(()=>null);
 if(!body||typeof body.id!=="string"||!["approve","send"].includes(body.action))return NextResponse.json({error:"Invalid action."},{status:400});

 const {data:p,error}=await db.from("proposals").select("*,projects(client_name,client_email,company,reference)").eq("id",body.id).single();
 if(error||!p)return NextResponse.json({error:"Proposal not found."},{status:404});
 if(body.action==="approve"){
  if(p.status!=="draft"||!p.overview?.trim()||!p.scope?.some((item: string)=>item.trim())||!p.deliverables?.some((item: string)=>item.trim())||!p.timeline?.trim()||!p.total_cents||!p.acceptance_terms?.trim())return NextResponse.json({error:"Complete the overview, scope, deliverables, timeline, price, and acceptance terms before approval."},{status:400});
  if(body.updatedAt!==p.updated_at)return NextResponse.json({error:"The proposal changed. Reload it and review the saved version before approval."},{status:409});
  const {data:approved,error:e}=await db.from("proposals").update({status:"approved",approved_at:new Date().toISOString()}).eq("id",p.id).eq("status","draft").eq("updated_at",p.updated_at).select("id").maybeSingle();
  if(e)return NextResponse.json({error:"Approval failed."},{status:500});
  if(!approved)return NextResponse.json({error:"The proposal changed before approval. Reload it and review the saved version."},{status:409});
  return NextResponse.json({ok:true,status:"approved"});
 }
 if(p.status!=="approved")return NextResponse.json({error:"Only an approved proposal can be sent."},{status:409});
 const key=process.env.RESEND_API_KEY,from=process.env.CONTACT_FROM_EMAIL;
 if(!key||!from)return NextResponse.json({error:"Resend is not configured."},{status:503});
 const token=randomBytes(32).toString("base64url"),hash=createHash("sha256").update(token).digest("hex");
 const origin=getSiteUrl(),url=origin+"/proposal/"+token;
 const client=p.projects;
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({from,to:[client.client_email],subject:"Your Redevella project proposal",text:"Hello "+client.client_name+",\n\nVersion "+p.version+" of your proposal is ready.\n\nReview and respond: "+url+"\nDownload the PDF: "+origin+"/api/proposal/"+token+"/pdf"+"\n\nThe links are private. If you need a PDF that preserves characters not supported by the direct download, open the proposal and choose Print or save as PDF.\n\nRedevella"})});
 if(!response.ok)return NextResponse.json({error:"Proposal email delivery failed."},{status:502});
 const {error:e}=await db.from("proposals").update({access_token_hash:hash,status:"sent",sent_at:new Date().toISOString()}).eq("id",p.id).eq("status","approved");
 if(e)return NextResponse.json({error:"The email was sent but proposal state could not be updated. Contact support before retrying."},{status:500});
 await db.from("projects").update({status:"awaiting_acceptance"}).eq("id",p.project_id);
 return NextResponse.json({ok:true,status:"sent"});
}

