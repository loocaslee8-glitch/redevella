import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";

export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}) {
 const access=await requireAdminApi();
 if(!access.ok)return access.response;
 const supabase=access.client;
 const {id}=await params;
 const body=await request.json().catch(()=>null);
 if(!body||typeof body.status!=="string"||!["inquiry","draft","awaiting_acceptance","accepted","active","completed","declined","archived"].includes(body.status)||typeof body.internal_notes!=="string"||body.internal_notes.length>10000)return NextResponse.json({error:"Invalid project update."},{status:400});

 const {data,error}=await supabase.from("projects").update({status:body.status,internal_notes:body.internal_notes,updated_at:new Date().toISOString()}).eq("id",id).select("id,reference,status,internal_notes").single();
 if(error)return NextResponse.json({error:"Project update failed."},{status:500});
 return NextResponse.json({project:data});
}

