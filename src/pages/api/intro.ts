// The request form for investors sends here ( /api/intro ). MAS gets an email at once, and reads it in admin, under Messages.
import { siteAddress } from '../../data/address';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { categories } from '../../data/categories';
import { clean, isEmail, linkKinds, readLink } from '../../data/listing';
import { answer, readSent, sorry } from '../../server/answer';
import { tellAboutIntro } from '../../server/notify';
import { inTime } from '../../server/live';
import { robotCheck } from '../../server/spam';

export const prerender = false;

const linkedinRule = linkKinds.find((kind) => kind.key === 'linkedin');

export const POST: APIRoute = async ({ request, url }) => {
  try {
    const sent = await readSent(request, env.FORM_LIMIT);
    if (sent instanceof Response) return sent;
    const wrong = (field: string, message: string) => answer(400, { message, field });

    const [name, email, slug, category] = ['name', 'email', 'business', 'category'].map((key) => clean(sent[key]));
    const linkedin = readLink(clean(sent.linkedin), linkedinRule);
    const note = clean(sent.note, true);
    if (!name || name.length > 80) return wrong('name', 'Please write your name.');
    if (!isEmail(email) || email.length > 120) return wrong('email', 'Please check your email. It should look like name@gmail.com.');
    if (!linkedin) return wrong('linkedin', 'Please check your LinkedIn link. It should look like linkedin.com/in/yourname.');
    if (category && !categories.some((c) => c.name === category)) return wrong('category', 'Please choose a category from the list.');
    if (note.length > 400) return wrong('note', 'Your message is too long. Please use up to 400 letters.');
    if (sent.agree !== 'yes') return wrong('agree', 'Please tick the box above the button.');
    const robot = await robotCheck(sent, String(sent.human ?? ''), 5);
    if (robot) return answer(400, { message: robot, again: true });

    // Only a founder who is live and said yes to introductions can be chosen
    const business = slug
      ? await inTime(env.DB.prepare('SELECT business_id FROM live_businesses WHERE slug = ? AND open_to_investors = 1').bind(slug).first<number>('business_id'))
      : null;
    if (slug && !business) return wrong('business', 'This founder is not open to introductions any more. Please choose another one.');

    const id = await inTime(
      env.DB.prepare('INSERT INTO intro_requests (name, email, linkedin, business_id, category, note) VALUES (?, ?, ?, ?, ?, ?) RETURNING id')
        .bind(name, email, linkedin, business, category, note).first<number>('id'),
    );
    tellAboutIntro(id!, business, category, siteAddress(env.SITE_URL) || url.origin);
    return answer(200, { ok: true });
  } catch (error) {
    console.error('An investor request could not be saved.', error);
    return answer(503, { message: sorry });
  }
};
