// Small helpers for our addresses under /api, which answer a script on the page.
import { notTooMany } from './spam';

export const answer = (status: number, data: object) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

/** Reads what a page sent. Gives an answer instead when we must stop here. */
export async function readSent(request: Request, limit: RateLimit): Promise<Record<string, unknown> | Response> {
  // It must come from our own page, not from another website
  if (request.headers.get('origin') !== new URL(request.url).origin) return answer(403, { message: 'Please use the page on Halalpreneur.' });
  if (!(await notTooMany(request, limit))) return answer(429, { message: 'Too many from here at once. Please wait one minute and try again.' });
  const tooLong = Number(request.headers.get('content-length')) > 10_000;
  const text = tooLong ? '' : await request.text();
  if (tooLong || text.length > 10_000) return answer(413, { message: 'This is too long.' });
  try {
    const sent = JSON.parse(text);
    if (sent && typeof sent === 'object' && !Array.isArray(sent)) return sent;
  } catch {
    // Not from our page. The answer below says so.
  }
  return answer(400, { message: 'It did not arrive complete. Please try again.' });
}

export const sorry = 'Something broke on my side, so it is not saved. Please try again in a few minutes.';
