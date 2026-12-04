import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { getCommercialPackage } from "@/lib/commercial";
import ProposalEditor from "./proposal-editor";
import ProjectControls from "./project-controls";
import AdminSignOut from "../../sign-out";

export const dynamic="force-dynamic";

export default async function ProjectPage({params}:{params:Promise<{id:string}>}) {
 const db=await requireAdmin();
 const {id}=await params;

 const [{data:project,error:projectError},{data:proposals,error:proposalError}]=await Promise.all([
  db.from("projects").select("id,reference,client_name,client_email,company,status,inquiry,internal_notes").eq("id",id).maybeSingle(),
  db.from("proposals").select("id,status,updated_at,sent_at,overview,scope,deliverables,exclusions,assumptions,timeline,milestones,total_cents,deposit_percent,revisions,acceptance_terms").eq("project_id",id).order("version",{ascending:false}).limit(1),
 ]);
 if(projectError||proposalError)throw new Error("Could not load project details.");
 if(!project)notFound();
 const packageInterest = typeof project.inquiry?.packageId === "string" ? getCommercialPackage(project.inquiry.packageId) : undefined;
 return <div className="page-shell section-shell"><p className="page-kicker">PRIVATE PROJECT / {project.reference}</p><h1 className="page-title">{project.company}</h1><p className="page-lede">{project.client_name} · {project.client_email} · {project.status}</p><AdminSignOut/><section className="form-card"><h2>Submitted inquiry</h2><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{typeof project.inquiry?.brief==="string"?project.inquiry.brief:"No brief is available for this project."}</pre></section><ProjectControls projectId={project.id} initialStatus={project.status} initialNotes={project.internal_notes}/><ProposalEditor projectId={project.id} initialProposal={proposals?.[0]||null} packageInterest={packageInterest}/></div>;
}

