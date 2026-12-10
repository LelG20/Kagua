import type { AuditEvent } from '@/lib/types';

/** Streams events one JSON object per line. A failure ends the stream with an `error` event, never a silent cut. */
export function ndjsonResponse(run: (emit: (e: AuditEvent) => void) => Promise<void>): Response {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      const emit = (e: AuditEvent) => ctrl.enqueue(enc.encode(JSON.stringify(e) + '\n'));
      try {
        await run(emit);
      } catch (err) {
        console.error('audit stream failed', err);
        emit({ type: 'error', message: 'The audit could not finish. Please try again.' });
      }
      ctrl.close();
    },
  });
  return new Response(body, { headers: { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' } });
}

export const clientIp = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
