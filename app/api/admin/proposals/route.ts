import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { requireAdminApi } from "@/lib/admin-auth";
export async function POST(request:Request){
 const access=await requireAdminApi();
 if(!access.ok)return access.response;
 const db=access.client;
 const b=await request.json().catch(()=>null);
 if(!b||typeof b.project_id!=="string"||typeof b.overview!=="string"||b.overview.length>10000||!["scope","deliverables","exclusions","assumptions","milestones"].every(k=>Array.isArray(b[k])&&b[k].length<=50&&b[k].every((x:unknown)=>typeof x==="string"&&x.length<=1000))||typeof b.timeline!=="string"||!Number.isInteger(b.total_cents)||b.total_cents<0||!Number.isFinite(b.deposit_percent)||b.deposit_percent<0||b.deposit_percent>100||!Number.isInteger(b.revisions)||b.revisions<0||typeof b.acceptance_terms!=="string")return NextResponse.json({error:"Invalid proposal fields."},{status:400});

 const {data:latest,error:lookupError}=await db.from("proposals").select("id,version,status,updated_at").eq("project_id",b.project_id).order("version",{ascending:false}).limit(1).maybeSingle();
 if(lookupError)return NextResponse.json({error:"Could not look up the existing proposal."},{status:503});
 if(latest&&latest.status!=="draft")return NextResponse.json({error:"An approved or sent proposal is read-only."},{status:409});
 if(latest&&(b.id!==latest.id||b.updated_at!==latest.updated_at))return NextResponse.json({error:"The draft changed since you opened it. Reload and review the saved version."},{status:409});
 const fields={overview:b.overview,scope:b.scope,deliverables:b.deliverables,exclusions:b.exclusions,assumptions:b.assumptions,timeline:b.timeline,milestones:b.milestones,total_cents:b.total_cents,deposit_percent:b.deposit_percent,revisions:b.revisions,acceptance_terms:b.acceptance_terms,updated_at:new Date().toISOString()};
 const draftHash=createHash("sha256").update(randomBytes(32)).digest("hex");
 const readFields="id,status,updated_at,sent_at,overview,scope,deliverables,exclusions,assumptions,timeline,milestones,total_cents,deposit_percent,revisions,acceptance_terms";
 const result=latest
  ?await db.from("proposals").update(fields).eq("id",latest.id).eq("status","draft").eq("updated_at",latest.updated_at).select(readFields).maybeSingle()
  :await db.from("proposals").insert({...fields,project_id:b.project_id,version:1,access_token_hash:draftHash}).select(readFields).single();
 if(result.error?.code==="23505"||(!result.error&&!result.data))return NextResponse.json({error:"The draft changed. Reload it before saving."},{status:409});
 if(result.error)return NextResponse.json({error:"Could not save proposal."},{status:500});
 return NextResponse.json({proposal:result.data});
}

