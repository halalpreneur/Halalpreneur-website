// Sends the emails to MAS with Resend. Without a key (test mode) it keeps the email as a preview instead.
import { env, waitUntil } from 'cloudflare:workers';
import { askEmail, deleteEmail, introEmail, newListingEmail, reportEmail, type Email, type NewListing } from '../data/email';

/** "id" = the name of this email. Resend never sends the same id twice in one day. */
export async function sendEmail(email: Email, id: string): Promise<boolean> {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) {
    await env.PHOTOS.put('last-email-preview', JSON.stringify(email));
    console.log(`No email key yet. Saved a preview: "${email.subject}"`);
    return false;
  }

  const answer = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': id,
    },
    body: JSON.stringify({
      from: 'Halalpreneur <onboarding@resend.dev>',
      to: [env.NOTIFY_EMAIL],
      subject: email.subject,
      html: `<!doctype html><html lang="en"><body style="margin:0">${email.html}</body></html>`,
      text: email.text,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!answer.ok) console.error(`The email did not go out. Resend answered ${answer.status}.`);
  return answer.ok;
}

/** A founder sent the form. */
export const tellMas = (listing: NewListing, siteUrl: string) => sendEmail(newListingEmail(listing, siteUrl), listing.ref);

// Resend's free plan sends 100 emails a day. A robot that sends many reports must not use them up,
// because then no email about a new founder comes. After this many in 24 hours the daily email tells the rest.
export const mostInOneDay = 20;
const fewToday = async (table: 'reports' | 'intro_requests' | 'asks') =>
  ((await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE created_at > datetime('now', '-1 day')`).first<number>('n')) ?? 0) <= mostInOneDay;

// These two run after the visitor has the answer. It is saved already, so a broken email never loses anything.
const later = (work: Promise<unknown>) => waitUntil(work.catch((error) => console.error('The email did not go out.', error)));

export const tellAboutReport = (id: number, businessId: number, siteUrl: string) => later((async () => {
  const b = await env.DB.prepare('SELECT name, city FROM live_businesses WHERE business_id = ?').bind(businessId).first<{ name: string; city: string }>();
  if (b && (await fewToday('reports'))) await sendEmail(reportEmail(b, siteUrl), `report-${id}`);
})());

export const tellAboutIntro = (id: number, businessId: number | null, category: string, siteUrl: string) => later((async () => {
  const business = businessId ? await env.DB.prepare('SELECT name FROM live_businesses WHERE business_id = ?').bind(businessId).first<string>('name') : '';
  if (await fewToday('intro_requests')) await sendEmail(introEmail({ business: business ?? '', category }, siteUrl), `intro-${id}`);
})());

export const tellAboutAsk = (id: number, siteUrl: string) => later((async () => {
  const a = await env.DB.prepare('SELECT category, city FROM asks WHERE id = ?').bind(id).first<{ category: string; city: string }>();
  if (a && (await fewToday('asks'))) await sendEmail(askEmail(a, siteUrl), `ask-${id}`);
})());

/** A founder asks to delete the page. One email a day for each business, however often it is tapped. */
export const tellAboutDelete = (ref: string, name: string, siteUrl: string) =>
  later(sendEmail(deleteEmail(name, ref, siteUrl), `delete-${ref}-${new Date().toISOString().slice(0, 10)}`));
