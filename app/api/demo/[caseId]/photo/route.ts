import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { DEMO_CASES } from '@/data/demo-cases';

export async function GET(_req: Request, { params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params;
  const c = DEMO_CASES.find((d) => d.id === caseId);
  if (!c) return new Response('Not found', { status: 404 });
  const bytes = await readFile(path.join(process.cwd(), 'data/photos', c.photoFile));
  return new Response(new Uint8Array(bytes), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } });
}
