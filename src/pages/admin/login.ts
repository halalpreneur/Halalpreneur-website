// Log in and log out ( /admin/login ).
import type { APIRoute } from 'astro';
import { adminIsOn, fromHere, goTo, loginCookie, logoutCookie, notTooManyTries, plain, rightKey } from '../../server/login';
import { atMost } from '../../server/answer';
import { isRef } from '../../data/listing';

export const prerender = false;

export const GET: APIRoute = () => goTo('/admin');

export const POST: APIRoute = async ({ request }) => {
  if (!fromHere(request)) return plain(403, 'This did not come from the admin page.');
  const form = await atMost(request, 5_000).formData().catch(() => null);
  if (!form) return plain(413, 'This is too long.');
  if (form.get('out')) return goTo('/admin', logoutCookie);

  const open = String(form.get('open') ?? '');
  const back = isRef(open) ? `&open=${open}` : '';
  if (!(await notTooManyTries(request))) return goTo(`/admin?no=wait${back}`);
  if (!adminIsOn()) return goTo(`/admin?no=off${back}`);
  if (!(await rightKey(String(form.get('key') ?? '')))) return goTo(`/admin?no=wrong${back}`);
  return goTo(back ? `/admin/${open}` : '/admin', await loginCookie());
};
