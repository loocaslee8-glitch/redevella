import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getSiteUrl } from "@/lib/site";
import { deliverApprovedProposal } from "@/lib/proposal-delivery.mjs";

export const runtime = "nodejs";

export async function PATCH(request:Request) {
 const access=await requireAdminApi();
 if(!access.ok)return access.response;
 const db=access.client;
 const body=await request.json().catch(()=>null);
 if(!body||typeof body.id!=="string"||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.id)||!["approve","send","retry_send"].includes(body.action))return NextResponse.json({error:"Invalid action."},{status:400});

 const {data:p,error}=await db.from("proposals").select("*,projects(client_name,client_email,company,reference)").eq("id",body.id).maybeSingle();
 if(error)return NextResponse.json({error:"Could not load the proposal. Try again shortly."},{status:503});
 if(!p)return NextResponse.json({error:"Proposal not found."},{status:404});
 if(body.action==="approve"){
  if(p.status!=="draft"||!p.overview?.trim()||!p.scope?.some((item: string)=>item.trim())||!p.deliverables?.some((item: string)=>item.trim())||!p.timeline?.trim()||!p.total_cents||!p.acceptance_terms?.trim())return NextResponse.json({error:"Complete the overview, scope, deliverables, timeline, price, and acceptance terms before approval."},{status:400});
  if(body.updatedAt!==p.updated_at)return NextResponse.json({error:"The proposal changed. Reload it and review the saved version before approval."},{status:409});
  const {data:approved,error:e}=await db.from("proposals").update({status:"approved",approved_at:new Date().toISOString()}).eq("id",p.id).eq("status","draft").eq("updated_at",p.updated_at).select("id").maybeSingle();
  if(e)return NextResponse.json({error:"Approval failed."},{status:500});
  if(!approved)return NextResponse.json({error:"The proposal changed before approval. Reload it and review the saved version."},{status:409});
  return NextResponse.json({ok:true,status:"approved"});
 }
 const client=p.projects;
 const result=await deliverApprovedProposal({
  rpc:(name,params)=>db.rpc(name,params),
  proposalId:p.id,
  retry:body.action==="retry_send",
  draft:p.status==="approved"&&client?{clientName:client.client_name,clientEmail:client.client_email,version:p.version}:undefined,
  apiKey:process.env.RESEND_API_KEY,
  from:process.env.CONTACT_CONFIRMATION_FROM_EMAIL || process.env.CONTACT_FROM_EMAIL,
  encryptionKey:process.env.PROPOSAL_DELIVERY_ENCRYPTION_KEY,
  siteUrl:getSiteUrl(),
 });
 return NextResponse.json(result.body,{status:result.http});
}
