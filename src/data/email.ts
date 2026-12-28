// The email MAS gets when a founder sends the form.
// It never holds private answers, because an email can be read in many places.
export interface NewListing { ref: string; name: string; category: string; city: string }

const safe = (text: string) =>
  text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`); // so nobody can put code into the email

export function newListingEmail(b: NewListing, siteUrl: string) {
  const open = `${siteUrl.replace(/\/+$/, '')}/admin?open=${encodeURIComponent(b.ref)}`;
  const row = (title: string, text: string) =>
    `<tr><td style="padding:10px 16px 10px 0;border-top:2px solid #4A0D1A;vertical-align:top">${title}</td>` +
    `<td style="padding:10px 0;border-top:2px solid #4A0D1A;font-weight:bold;word-break:break-word">${safe(text)}</td></tr>`;

  // Email apps know only old, simple HTML. That is why this uses tables and styles inside each tag.
  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#117A50;border-collapse:collapse"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFC72E;border-radius:10px"><tr><td style="padding:10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid #4A0D1A;border-radius:5px"><tr><td style="padding:24px 22px;font:17px/1.5 Arial,sans-serif;color:#4A0D1A">
<p style="margin:0 0 6px">A founder sent the form</p>
<p style="margin:0 0 18px;font:bold 32px/1.1 Georgia,serif;word-break:break-word">${safe(b.name)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font:17px/1.4 Arial,sans-serif;color:#4A0D1A;border-bottom:2px solid #4A0D1A">${row('Category', b.category)}${row('City', b.city)}${row('Number', b.ref)}</table>
<p style="margin:22px 0"><a href="${safe(open)}" style="display:block;background:#4A0D1A;color:#FFF3DC;text-align:center;text-decoration:none;font-weight:bold;border-radius:6px;padding:16px 20px">Open it in admin</a></p>
<p style="margin:0;font-size:15px">The founder’s private answers are only in admin, never in an email.</p>
</td></tr></table></td></tr></table></td></tr></table>`;

  return {
    subject: `New business: ${b.name} (${b.city})`,
    html,
    text: `A founder sent the form.\n\n${b.name}\nCategory: ${b.category}\nCity: ${b.city}\nNumber: ${b.ref}\n\nOpen it in admin: ${open}`,
  };
}
