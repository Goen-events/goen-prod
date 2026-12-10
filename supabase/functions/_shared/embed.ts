// Embeddings with Supabase's built-in gte-small model (384 dims, runs inside the
// Edge Runtime, no external API or key). Matches notes.embedding vector(384).

// The Edge Runtime provides this global; declared here so `deno check` passes locally.
declare const Supabase: {
  ai: { Session: new (model: string) => { run(input: string, opts: { mean_pool: boolean; normalize: boolean }): Promise<unknown> } };
};

type Session = InstanceType<typeof Supabase.ai.Session>;
let session: Session | null = null;

export async function embed(texts: string[]): Promise<number[][]> {
  session ??= new Supabase.ai.Session('gte-small');
  const out: number[][] = [];
  for (const t of texts) out.push((await session.run(t, { mean_pool: true, normalize: true })) as number[]);
  return out;
}
