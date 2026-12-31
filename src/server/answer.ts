// Small helpers for our addresses under /api, which answer a script on the page.
import { notTooMany } from './spam';

export const answer = (status: number, data: object) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

/** Reads what was sent, but stops as soon as it is too big. A robot can lie about the size, so we count ourselves. */
export function atMost(request: Request, max: number): Response {
  let size = 0;
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(part, next) {
      size += part.byteLength;
      if (size > max) next.error(new Error('Too big.'));
      else next.enqueue(part);
    },
  });
  return new Response(request.body?.pipeThrough(counter) ?? null, { headers: { 'Content-Type': request.headers.get('content-type') ?? '' } });
}

/** Reads what a page sent. Gives an answer instead when we must stop here. */
export async function readSent(request: Request, limit: RateLimit): Promise<Record<string, unknown> | Response> {
  // It must come from our own page, not from another website
  if (request.headers.get('origin') !== new URL(request.url).origin) return answer(403, { message: 'Please use the page on Halalpreneur.' });
  if (!(await notTooMany(request, limit))) return answer(429, { message: 'Too many from here at once. Please wait one minute and try again.' });
  const text = await atMost(request, 10_000).text().catch(() => null);
  if (text === null) return answer(413, { message: 'This is too long.' });
  try {
    const sent = JSON.parse(text);
    if (sent && typeof sent === 'object' && !Array.isArray(sent)) return sent;
  } catch {
    // Not from our page. The answer below says so.
  }
  return answer(400, { message: 'It did not arrive complete. Please try again.' });
}

export const sorry = 'Something broke on our side, so it is not saved. Please try again in a few minutes.';
