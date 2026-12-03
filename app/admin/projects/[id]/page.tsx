import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { getCommercialPackage } from "@/lib/commercial";
import ProposalEditor from "./proposal-editor";
import ProjectControls from "./project-controls";

export const dynamic="force-dynamic";

export default async function ProjectPage({params}:{params:Promise<{id:string}>}) {
 const db=await requireAdmin();
 const {id}=await params;

 const [{data:project},{data:proposals}]=await Promise.all([
  db.from("projects").select("*").eq("id",id).single(),
  db.from("proposals").select("*").eq("project_id",id).order("version",{ascending:false}),
 ]);
 if(!project)notFound();
 const packageInterest = typeof project.inquiry?.packageId === "string" ? getCommercialPackage(project.inquiry.packageId) : undefined;
 return <div className="page-shell section-shell"><p className="page-kicker">PRIVATE PROJECT / {project.reference}</p><h1 className="page-title">{project.company}</h1><p className="page-lede">{project.client_name} · {project.client_email} · {project.status}</p><section className="form-card"><h2>Submitted inquiry</h2><pre style={{whiteSpace:"pre-wrap"}}>{JSON.stringify(project.inquiry,null,2)}</pre></section><ProjectControls projectId={project.id} initialStatus={project.status} initialNotes={project.internal_notes}/><ProposalEditor projectId={project.id} initialProposal={proposals?.[0]||null} packageInterest={packageInterest}/></div>;
}

