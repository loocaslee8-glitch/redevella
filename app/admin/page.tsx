import Link from "next/link";
import { getServiceClient } from "@/lib/proposal-server";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic="force-dynamic";

export default async function AdminDashboard() {
 await requireAdmin();
 const supabase=getServiceClient();
 const {data:projects,error}=await supabase.from("projects").select("id,reference,client_name,client_email,company,status,created_at").order("created_at",{ascending:false}).limit(200);
 if(error) throw new Error("Could not load projects.");
 const rows=projects||[];
 const statuses=["inquiry","draft","awaiting_acceptance","active"];
 return <main className="page-shell section-shell"><p className="page-kicker">REDEVELLA / PRIVATE WORKSPACE</p><h1 className="page-title">Project dashboard</h1><p className="page-lede">Private inquiries, proposals awaiting acceptance, and active work.</p><div className="admin-status-grid">{statuses.map(status=><article key={status}><span>{status.replaceAll("_"," ")}</span><strong>{rows.filter(row=>row.status===status).length}</strong></article>)}</div><section className="admin-project-list"><h2>Projects</h2>{rows.length===0?<p>No projects yet. New inquiries will appear here when Supabase is configured.</p>:rows.map(project=><Link href={"/admin/projects/"+project.id} key={project.id} className="admin-project-row"><span><strong>{project.company}</strong><small>{project.reference} · {project.client_name} · {project.client_email}</small></span><span className="admin-status">{project.status.replaceAll("_"," ")}</span></Link>)}</section></main>;
}
