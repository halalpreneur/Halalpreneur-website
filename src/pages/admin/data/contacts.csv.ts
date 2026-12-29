// The download with all contacts ( /admin/data/contacts.csv ). Only MAS gets it.
import type { APIRoute } from 'astro';
import { csv } from '../../../data/csv';
import { readContacts } from '../../../server/data';
import { keepPrivate, stopStrangers } from '../../../server/login';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  const titles = ['Member number', 'Name', 'City', 'WhatsApp', 'Email', 'Wants updates', 'Joined and agreed on', 'Same contact as number'];
  const rows = (await readContacts()).map((c) => [c.member_no, c.name, c.city, c.whatsapp, c.email, c.wants_updates ? 'yes' : 'no', c.created_at.slice(0, 10), c.same_as]);
  const headers = new Headers({ 'Content-Type': 'text/csv; charset=utf-8' });
  keepPrivate(headers);
  headers.set('Content-Disposition', `attachment; filename="halalpreneur-contacts-${new Date().toISOString().slice(0, 10)}.csv"`);
  return new Response(csv([titles, ...rows]), { headers });
};
