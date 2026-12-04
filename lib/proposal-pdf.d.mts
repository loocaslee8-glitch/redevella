export function generateProposalPdf(proposal: {
  projects: { reference: string; client_name: string; company: string };
  version: number; overview: string; scope: string[]; deliverables: string[];
  exclusions: string[]; assumptions: string[]; timeline: string; milestones?: string[];
  total_cents: number; deposit_percent: number; revisions: number; acceptance_terms: string;
}): Promise<Uint8Array | null>;
