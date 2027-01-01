// What we tell Google about a shop. Only what stands on the page, and only what is true.
import type { FullBusiness } from './businesses';

/** "₹1,200" gives 1200. "Ask for price", "AED 40" or "₹200 to ₹400" give nothing. */
const rupees = (price: string) => (/^\s*(₹|rs\.?)\s*[\d,]+(\s*\/-)?\s*$/i.test(price) ? Number(price.replace(/\/-|\D/g, '')) : 0);

export function shopData(b: FullBusiness, site: string, links: string[]) {
  const address = `${site}/b/${b.slug}`;
  const offers = b.products.map((p) => ({ p, price: rupees(p.price) })).filter((x) => x.price > 0);
  const prices = offers.map((x) => x.price);
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': address,
    url: address,
    name: b.name,
    description: b.line,
    ...(b.photo && { image: `${site}${b.photo}-big` }),
    address: { '@type': 'PostalAddress', addressLocality: b.city, addressRegion: b.region },
    ...(prices.length && { priceRange: prices.length > 1 && Math.min(...prices) !== Math.max(...prices) ? `₹${Math.min(...prices)} to ₹${Math.max(...prices)}` : `₹${prices[0]}` }),
    ...(offers.length && !b.paused && {
      makesOffer: offers.map(({ p, price }) => ({ '@type': 'Offer', price, priceCurrency: 'INR', url: address, itemOffered: { '@type': 'Product', name: p.name, ...(p.photo && { image: `${site}${p.photo}-big` }) } })),
    }),
    ...(b.rated.count > 0 && {
      aggregateRating: { '@type': 'AggregateRating', ratingValue: Math.round((b.rated.sum / b.rated.count) * 10) / 10, ratingCount: b.rated.count, bestRating: 5, worstRating: 1 },
    }),
    ...(links.length && { sameAs: links }),
  };
}
