// The invite sends here ( /api/member ). It saves the contact and gives back the member number.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { checkMember } from '../../data/member';
import { answer, readSent, sorry } from '../../server/answer';
import { saveMember } from '../../server/count';
import { robotCheck } from '../../server/spam';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const sent = await readSent(request, env.FORM_LIMIT);
    if (sent instanceof Response) return sent;
    const { person, field, message } = checkMember(sent);
    if (!person) return answer(400, { message, field });
    const robot = await robotCheck(sent, String(sent.human ?? ''), 3);
    if (robot) return answer(400, { message: robot, again: true });
    // We do not say when this contact is here already. If we did, anyone could test who is a member.
    // MAS sees "same contact as no. 12" in admin.
    return answer(200, { number: await saveMember(person), name: person.name, city: person.city });
  } catch (error) {
    console.error('A contact could not be saved.', error);
    return answer(503, { message: sorry });
  }
};
