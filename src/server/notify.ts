// Sends the email with Resend. Without a key (test mode) it keeps the email as a preview instead.
import { env } from 'cloudflare:workers';
import { newListingEmail, type NewListing } from '../data/email';

export async function tellMas(listing: NewListing, siteUrl: string): Promise<boolean> {
  const email = newListingEmail(listing, siteUrl);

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
      'Idempotency-Key': listing.ref, // the same business is never emailed twice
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
