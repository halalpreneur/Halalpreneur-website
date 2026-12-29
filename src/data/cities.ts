// Cities people can tap or choose. Any other city can be typed too.
import { clean, hasEmail, hasPhone } from './listing';

export const cities = [
  'Hyderabad', 'Mumbai', 'Delhi', 'Bengaluru', 'Lucknow', 'Chennai', 'Kolkata', 'Pune', // these 8 are buttons
  'Ahmedabad', 'Aligarh', 'Aurangabad', 'Bhopal', 'Bhiwandi', 'Calicut', 'Coimbatore', 'Dehradun', 'Guwahati', 'Indore',
  'Jaipur', 'Kanpur', 'Kochi', 'Malegaon', 'Mangaluru', 'Meerut', 'Moradabad', 'Mysuru', 'Nagpur', 'Patna', 'Ranchi',
  'Saharanpur', 'Srinagar', 'Surat', 'Vadodara', 'Varanasi', 'Vijayawada', 'Visakhapatnam',
];

// Different names for the same city. Without this, one city would be counted as two.
const sameCity: Record<string, string> = {
  bangalore: 'Bengaluru', bombay: 'Mumbai', calcutta: 'Kolkata', madras: 'Chennai', 'new delhi': 'Delhi', hyd: 'Hyderabad',
  mysore: 'Mysuru', mangalore: 'Mangaluru', kozhikode: 'Calicut', cochin: 'Kochi', vizag: 'Visakhapatnam', baroda: 'Vadodara',
};

/** "  hyderabad " becomes "Hyderabad". Empty = this can't be a city. */
export function readCity(value: unknown): string {
  const text = clean(value);
  if (!text || text.length > 40 || hasPhone(text) || hasEmail(text)) return '';
  return sameCity[text.toLowerCase()] ?? text.toLowerCase().replace(/(^|[\s(-])\p{L}/gu, (letter) => letter.toUpperCase());
}
