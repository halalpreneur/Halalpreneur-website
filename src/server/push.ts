// Sends one notification to one phone, without another company in between: we talk directly to Google, Apple or Mozilla.
// They are the only ones who can wake up a phone. We lock every message first (RFC 8291), so they can't read it,
// and we sign it with our own key (RFC 8292), so nobody else can write to our visitors.
import { env } from 'cloudflare:workers';
import { myLinks } from '../data/my-links';

export interface Target { address: string; p256dh: string; auth: string }

export const toBytes = (text: string) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (letter) => letter.charCodeAt(0));
const toText = (bytes: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const letters = (text: string) => new TextEncoder().encode(text);
function join(...parts: Uint8Array[]) {
  const all = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) { all.set(part, at); at += part.length; }
  return all;
}

/** The setting PUSH_KEY is "public.private", made on the page /admin/news. Empty = there is none, so notifications are off. */
function ourKey() {
  const [open, secret] = (env.PUSH_KEY ?? '').trim().split('.');
  return /^B[\w-]{86}$/.test(open ?? '') && /^[\w-]{43}$/.test(secret ?? '') ? { open, secret } : null;
}
export const publicKey = () => ourKey()?.open ?? '';
/** Enough of the key to see if a phone joined with this one. */
export const keyStart = (key = publicKey()) => key.slice(0, 16);

const curve = { name: 'ECDH', namedCurve: 'P-256' };
const signs = new Map<string, { text: string; until: number }>();
/** Our signature for one carrier. It is good for 12 hours, so we make it once for many phones. */
async function signature(address: string): Promise<string> {
  const carrier = new URL(address).origin;
  const old = signs.get(carrier);
  if (old && old.until > Date.now() + 3_600_000) return old.text;
  const key = ourKey()!;
  const until = Date.now() + 12 * 3_600_000;
  const point = toBytes(key.open);
  const secret = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: toText(point.slice(1, 33)), y: toText(point.slice(33)), d: key.secret }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  // "sub" = where the carrier can reach us when something is wrong. A public page, never a private email
  const text = [{ typ: 'JWT', alg: 'ES256' }, { aud: carrier, exp: Math.floor(until / 1000), sub: myLinks.instagram }].map((part) => toText(letters(JSON.stringify(part)))).join('.');
  const signed = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, secret, letters(text));
  const done = `vapid t=${text}.${toText(signed)}, k=${key.open}`;
  signs.set(carrier, { text: done, until });
  return done;
}

const stretch = async (from: ArrayBuffer, salt: Uint8Array, info: Uint8Array, size: number) =>
  crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', from, 'HKDF', false, ['deriveBits']), size * 8);

/** Locks a message, so only this one phone can open it. */
async function lock(message: string, to: Target): Promise<Uint8Array> {
  const phone = toBytes(to.p256dh);
  const pair = (await crypto.subtle.generateKey(curve, false, ['deriveBits'])) as CryptoKeyPair; // new for every message
  const mine = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer);
  const theirs = await crypto.subtle.importKey('raw', phone, curve, false, []);
  // Cloudflare's own types write "$public" here, the real name is "public"
  const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: theirs } as unknown as SubtleCryptoDeriveKeyAlgorithm, pair.privateKey, 256);
  const base = await stretch(shared, toBytes(to.auth), join(letters('WebPush: info\0'), phone, mine), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const [key, start] = await Promise.all([stretch(base, salt, letters('Content-Encoding: aes128gcm\0'), 16), stretch(base, salt, letters('Content-Encoding: nonce\0'), 12)]);
  const box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: start }, await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']), join(letters(message), new Uint8Array([2])));
  return join(salt, new Uint8Array([0, 0, 16, 0, 65]), mine, new Uint8Array(box));
}

/** sent · gone = this phone does not exist any more · failed = no answer now, maybe later. "seconds" = how long the carrier may keep it. */
export async function push(message: string, to: Target, seconds: number): Promise<'sent' | 'gone' | 'failed'> {
  let body: Uint8Array;
  try {
    body = await lock(message, to);
  } catch {
    return 'gone'; // its keys are nonsense: a robot made this phone up
  }
  try {
    const answer = await fetch(to.address, {
      method: 'POST', body, redirect: 'manual', signal: AbortSignal.timeout(10_000),
      headers: { Authorization: await signature(to.address), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(seconds), Urgency: 'normal' },
    });
    await answer.body?.cancel();
    if (answer.ok) return 'sent';
    if (answer.status === 404 || answer.status === 410) return 'gone';
    console.error(`A notification did not go out: ${new URL(to.address).hostname} answered ${answer.status}.`);
  } catch {
    console.error(`A notification did not go out: ${new URL(to.address).hostname} did not answer.`);
  }
  return 'failed';
}
