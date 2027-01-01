// The emails MAS gets. They never hold private answers, because an email can be read in many places:
// no numbers, no names of investors, no words of a report. Those are only in admin.
export interface Email { subject: string; html: string; text: string }
export interface NewListing { ref: string; name: string; category: string; city: string }

const safe = (text: string) =>
  text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`); // so nobody can put code into the email

interface Letter {
  subject: string;
  small: string; // the line above
  big: string;
  rows: [title: string, text: string][];
  button: string;
  link: string; // empty = we do not know our own address yet, so there is no button
  note: string;
}
// All emails have the same matchbox look.
function letter({ subject, small, big, rows, button, link, note }: Letter): Email {
  const row = ([title, text]: [string, string]) =>
    `<tr><td style="padding:10px 16px 10px 0;border-top:2px solid #4A0D1A;vertical-align:top">${safe(title)}</td>` +
    `<td style="padding:10px 0;border-top:2px solid #4A0D1A;font-weight:bold;word-break:break-word">${safe(text)}</td></tr>`;

  // Email apps know only old, simple HTML. That is why this uses tables and styles inside each tag.
  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#117A50;border-collapse:collapse"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFC72E;border-radius:10px"><tr><td style="padding:10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid #4A0D1A;border-radius:5px"><tr><td style="padding:24px 22px;font:17px/1.5 Arial,sans-serif;color:#4A0D1A">
<p style="margin:0 0 6px">${safe(small)}</p>
<p style="margin:0 0 18px;font:bold 32px/1.1 Georgia,serif;word-break:break-word">${safe(big)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font:17px/1.4 Arial,sans-serif;color:#4A0D1A;border-bottom:2px solid #4A0D1A">${rows.map(row).join('')}</table>
${link && `<p style="margin:22px 0"><a href="${safe(link)}" style="display:block;background:#4A0D1A;color:#FFF3DC;text-align:center;text-decoration:none;font-weight:bold;border-radius:6px;padding:16px 20px">${safe(button)}</a></p>`}
<p style="margin:${link ? 0 : '22px'} 0 0;font-size:15px">${safe(note)}</p>
</td></tr></table></td></tr></table></td></tr></table>`;

  const lines = rows.map(([title, text]) => `${title}: ${text}`).join('\n');
  return { subject, html, text: `${small}.\n\n${big}\n${lines}\n\n${link ? `${button}: ${link}\n\n` : ''}${note}` };
}
const admin = (siteUrl: string, open = '') => siteUrl && `${siteUrl.replace(/\/+$/, '')}/admin${open && `?open=${encodeURIComponent(open)}`}`;

/** At once: a founder sent the form. */
export const newListingEmail = (b: NewListing, siteUrl: string) => letter({
  subject: `New business: ${b.name} (${b.city})`,
  small: 'A founder sent the form', big: b.name,
  rows: [['Category', b.category], ['City', b.city], ['Number', b.ref]],
  button: 'Open it in admin', link: admin(siteUrl, b.ref),
  note: 'The founder’s private answers are only in admin, never in an email.',
});

/** At once: somebody reported a page. */
export const reportEmail = (b: { name: string; city: string }, siteUrl: string) => letter({
  subject: `Report about ${b.name}`,
  small: 'Somebody reported a page', big: b.name,
  rows: [['City', b.city]],
  button: 'Read it in admin', link: admin(siteUrl, 'messages'),
  note: 'What they wrote is only in admin, never in an email.',
});

/** At once: an investor asks for an introduction. "business" is empty when any founder fits. */
export const introEmail = (i: { business: string; category: string }, siteUrl: string) => letter({
  subject: `Investor request${i.business && `: ${i.business}`}`,
  small: 'An investor asks for an introduction', big: i.business || 'Any founder that fits',
  rows: [['Category', i.category || 'All categories']],
  button: 'Read it in admin', link: admin(siteUrl, 'messages'),
  note: 'The name and email of the investor are only in admin, never in an email.',
});

/** At once: a customer asks for something. Their words and number are only in admin. */
export const askEmail = (a: { category: string; city: string }, siteUrl: string) => letter({
  subject: `New request from a customer (${a.city})`,
  small: 'Ask the ummah', big: 'A customer needs something',
  rows: [['Category', a.category || 'Not sure'], ['City', a.city]],
  button: 'Check it in admin', link: admin(siteUrl, 'asks'),
  note: 'What they need and their number are only in admin, never in an email.',
});

/** At once: a founder asks to delete the page. */
export const deleteEmail = (name: string, ref: string, siteUrl: string) => letter({
  subject: `Delete request: ${name}`,
  small: 'A founder asks to delete their page', big: name,
  rows: [['Number', ref]],
  button: 'Open it in admin', link: admin(siteUrl, ref),
  note: 'The page takes no orders now. Deleting it for ever is your tap.',
});

/** One kind of thing that waits for MAS. "days" = how long the oldest one waits. */
export interface Waiting { one: string; many: string; count: number; days: number }

/** Once a day. null = nothing waits, so there is no email. */
export function dailyEmail(all: Waiting[], siteUrl: string): Email | null {
  const waiting = all.filter((w) => w.count > 0);
  if (!waiting.length) return null;
  const total = waiting.reduce((sum, w) => sum + w.count, 0);
  const said = (w: Waiting) => `${w.count} ${w.count === 1 ? w.one : w.many}`;
  const since = (w: Waiting) => (w.days < 1 ? 'since today' : `${w.count === 1 ? 'waits' : 'the oldest waits'} ${w.days === 1 ? '1 day' : `${w.days} days`}`);
  return letter({
    subject: `Waiting for you: ${waiting.map(said).join(', ')}`,
    small: 'Assalamu alaikum MAS, this waits in admin', big: total === 1 ? '1 thing to do' : `${total} things to do`,
    rows: waiting.map((w) => [said(w), since(w)]),
    button: 'Open admin', link: admin(siteUrl),
    note: 'This email comes once a day, and only when something waits.',
  });
}
