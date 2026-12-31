// How many phones get this message? ( /admin/news/count?city=Indore&category=Travel ) Asked while MAS writes.
import type { APIRoute } from 'astro';
import { readCity } from '../../../data/cities';
import { answer } from '../../../server/answer';
import { stopStrangers } from '../../../server/login';
import { countPhones } from '../../../server/news';

export const prerender = false;

export const GET: APIRoute = async ({ request, url }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  return answer(200, await countPhones({ city: readCity(url.searchParams.get('city')), category: (url.searchParams.get('category') ?? '').slice(0, 40) }));
};
