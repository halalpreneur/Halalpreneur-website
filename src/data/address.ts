// The address of the website. It comes from the setting SITE_URL, which MAS types on a phone.
// A domain is a web address you buy, like halalpreneur.com.

/** "https://halalpreneur.com" from what was typed. Spaces, capital letters and a "/" at the end do not matter. Empty = not usable. */
export const siteAddress = (typed: string | undefined): string =>
  (typed ?? '').trim().match(/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?=\/|$)/i)?.[0].toLowerCase() ?? '';

/**
 * With our own domain, the old addresses send people there: the free "…workers.dev" one, and the one
 * with or without "www.". So printed QR codes and private links that were sent before keep working.
 * Only those. Another name in front, like "toor.", is another website and is left alone.
 * Empty = stay here.
 */
export function moveHome(request: Request, setting: string | undefined): string {
  const home = siteAddress(setting);
  if (!home || (request.method !== 'GET' && request.method !== 'HEAD')) return '';
  const here = new URL(request.url);
  const host = new URL(home).hostname;
  const bare = (name: string) => name.replace(/^www\./, '');
  const old = here.hostname !== host && (bare(here.hostname) === bare(host) || (here.hostname.endsWith('.workers.dev') && !host.endsWith('.workers.dev')));
  return old && !here.pathname.startsWith('/api/') ? home + here.pathname + here.search : '';
}
