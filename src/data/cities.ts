// The city that a person typed, cleaned. The names themselves are in india.ts
import { bigCities, cityName } from './india';
import { clean, hasEmail, hasPhone } from './listing';

export const cities = bigCities;

/** "  hyderabad " becomes "Hyderabad". Empty = this can't be a city. */
export function readCity(value: unknown): string {
  const text = clean(value);
  return !text || text.length > 40 || hasPhone(text) || hasEmail(text) ? '' : cityName(text);
}
