export function deliverApprovedProposal(options: {
  rpc: (method: string, params: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }>;
  fetchEmail?: typeof fetch;
  proposalId: string; draft?: { clientName: string; clientEmail: string; version: number };
  retry: boolean; apiKey?: string; from?: string; encryptionKey?: string; siteUrl: string;
  clock?: () => number;
}): Promise<{ http: number; body: { error?: string; ok?: boolean; status?: string; confirmed?: boolean } }>;
