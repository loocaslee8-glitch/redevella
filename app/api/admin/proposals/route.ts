import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { requireAdmin } from "@/lib/admin-auth";
import { getServiceClient } from "@/lib/proposal-server";
export async function POST(request:Request){
 await requireAdmin();
 const b=await request.json().catch(()=>null);
 if(!b||typeof b.project_id!=="string"||typeof b.overview!=="string"||b.overview.length>10000||!["scope","deliverables","exclusions","assumptions"].every(k=>Array.isArray(b[k])&&b[k].length<=50&&b[k].every((x:unknown)=>typeof x==="string"&&x.length<=1000))||typeof b.timeline!=="string"||!Number.isInteger(b.total_cents)||b.total_cents<0||!Number.isFinite(b.deposit_percent)||b.deposit_percent<0||b.deposit_percent>100||!Number.isInteger(b.revisions)||b.revisions<0||typeof b.acceptance_terms!=="string")return NextResponse.json({error:"Invalid proposal fields."},{status:400});
 const db=getServiceClient();
 const {data:latest}=await db.from("proposals").select("id,version,status").eq("project_id",b.project_id).order("version",{ascending:false}).limit(1).maybeSingle();
 if(latest&&latest.status!=="draft")return NextResponse.json({error:"A sent proposal is immutable. Create a new version."},{status:409});
 const fields={overview:b.overview,scope:b.scope,deliverables:b.deliverables,exclusions:b.exclusions,assumptions:b.assumptions,timeline:b.timeline,total_cents:b.total_cents,deposit_percent:b.deposit_percent,revisions:b.revisions,acceptance_terms:b.acceptance_terms,updated_at:new Date().toISOString()};
 const draftHash=createHash("sha256").update(randomBytes(32)).digest("hex");
 const result=latest?await db.from("proposals").update(fields).eq("id",latest.id).select("*").single():await db.from("proposals").insert({...fields,project_id:b.project_id,version:1,access_token_hash:draftHash}).select("*").single();
 if(result.error)return NextResponse.json({error:"Could not save proposal."},{status:500});
 return NextResponse.json({proposal:result.data});
}
