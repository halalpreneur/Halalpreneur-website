// The login of the admin page. There is only one person: MAS, with one long secret key (ADMIN_KEY).
import { env } from 'cloudflare:workers';
import { isRef } from '../data/listing';

const cookie = '__Host-hp-admin'; // "__Host-" = the browser keeps it only for this website, only over https
const days = 7;
const leastLetters = 32;
const bytes = (text: string) => new TextEncoder().encode(text);

/** False when the key is missing or too short. Then nobody can log in, also not MAS. */
export const adminIsOn = () => (env.ADMIN_KEY ?? '').length >= leastLetters;

// A signature that only someone with the admin key can make
async function sign(text: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', bytes(env.ADMIN_KEY!), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, bytes(text)));
  return Array.from(signature, (n) => n.toString(16).padStart(2, '0')).join('');
}

// Compares two texts in the same time, right or wrong. So nobody can guess letter by letter with a stopwatch.
async function same(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([a, b].map((text) => crypto.subtle.digest('SHA-256', bytes(text))));
  return crypto.subtle.timingSafeEqual(x, y);
}

/** Is this MAS? Every admin page and every admin action asks this first. */
export async function isMas(request: Request): Promise<boolean> {
  if (!adminIsOn()) return false;
  const parts = (request.headers.get('cookie') ?? '').split(/;\s*/);
  const value = parts.find((part) => part.startsWith(cookie + '='))?.slice(cookie.length + 1) ?? '';
  const [until, signature] = value.split('.');
  if (!/^\d{13}$/.test(until ?? '') || !signature || Number(until) < Date.now()) return false;
  return same(signature, await sign(`admin until ${until}`));
}

/** The first line of every admin endpoint. Gives an answer when it must stop here. */
export async function stopStrangers(request: Request): Promise<Response | null> {
  if (!(await isMas(request))) return plain(401, 'Please log in first.');
  // The order must come from our own page, not from another website that MAS has open.
  if (request.method !== 'GET' && !fromHere(request)) return plain(403, 'This did not come from the admin page.');
  return null;
}
/** Where an email button may lead: one business, or one of these pages. Everything else gives nothing. */
export const placeInAdmin = (open: string | null) => (open && (isRef(open) || ['messages', 'ratings', 'asks', 'bazaar'].includes(open)) ? open : '');
export const fromHere = (request: Request) => request.headers.get('origin') === new URL(request.url).origin;

export const rightKey = (typed: string) => same(typed.trim(), env.ADMIN_KEY!.trim());

/** At most 5 tries in a minute from one connection. The address is not saved. */
export async function notTooManyTries(request: Request): Promise<boolean> {
  const { success } = await env.LOGIN_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? 'test' });
  return success;
}

// HttpOnly = no script can read it. Lax = other websites can't use it to send something.
const settings = 'Path=/; Secure; HttpOnly; SameSite=Lax';
export async function loginCookie(): Promise<string> {
  const until = Date.now() + days * 86_400_000;
  return `${cookie}=${until}.${await sign(`admin until ${until}`)}; Max-Age=${days * 86_400}; ${settings}`;
}
export const logoutCookie = `${cookie}=; Max-Age=0; ${settings}`;

/** Rules for the browser: never keep, never show inside another website, never list in Google. */
export function keepPrivate(headers: Headers) {
  headers.set('Cache-Control', 'private, no-store');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'same-origin'); // a founder's website does not see our admin address
  // Only our own files may run here, even if a founder manages to put code into an answer.
  headers.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
}

export function plain(status: number, message: string): Response {
  const headers = new Headers({ 'Content-Type': 'text/html; charset=utf-8' });
  keepPrivate(headers);
  // "message" is always our own text, never something that was typed
  return new Response(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Admin</title><p style="font:18px/1.5 sans-serif;max-width:34em;margin:2em auto;padding:0 1em">${message} <a href="/admin">Go to admin</a></p></html>`, { status, headers });
}
export function goTo(address: string, setCookie?: string): Response {
  const headers = new Headers({ Location: address });
  keepPrivate(headers);
  if (setCookie) headers.set('Set-Cookie', setCookie);
  return new Response(null, { status: 303, headers });
}
