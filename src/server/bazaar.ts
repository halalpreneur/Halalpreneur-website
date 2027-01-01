// The bazaar: what public pages and the founder's private page read and write.
// Public readers take a shop only together with live_businesses, and only the words MAS said yes to.
import { env } from 'cloudflare:workers';
import { lastDayOf, latestDay, phaseOf, wordsOf, type Joined, type Phase, type Round } from '../data/bazaar';
import { todayInIndia } from '../data/founder';
import type { Business } from '../data/businesses';
import { inTime, theseLive } from './live';

const db = (sql: string, ...values: unknown[]) => env.DB.prepare(sql).bind(...values);

/** The newest round. */
export const currentRound = () => db('SELECT * FROM bazaars ORDER BY id DESC LIMIT 1').first<Round>();

export interface Bazaar { round: Round; phase: Phase; words: ReturnType<typeof wordsOf> }
const asBazaar = (round: Round): Bazaar => ({ round, phase: phaseOf(round), words: wordsOf(round) });

// The menu and Home ask on every page, so we remember for a minute. "null" = there is no bazaar to show
let memory: { until: number; value: Bazaar | null } = { until: 0, value: null };
/** The bazaar that visitors may see now: opens soon, open or just over. */
export async function bazaarNow(): Promise<Bazaar | null> {
  if (Date.now() < memory.until) return memory.value;
  let value: Bazaar | null = null;
  try {
    const round = await inTime(currentRound(), 1);
    value = round && phaseOf(round) !== 'off' ? asBazaar(round) : null;
    memory = { until: __TEST__ ? 0 : Date.now() + 60_000, value };
  } catch { /* no database: no bazaar in the menu */ }
  return value;
}

export interface Stall { shop: Business; aisle: string; lastDay: string; offer: string; memberOffer: string; closed: boolean }
type Line = { slug: string; aisle: string; last_day: string; offer: string; member_offer: string };
const asStall = (round: Round, line: Line, shop: Business): Stall => {
  const lastDay = lastDayOf(round, line.last_day);
  return { shop, aisle: line.aisle, lastDay, offer: line.offer, memberOffer: line.member_offer, closed: lastDay < todayInIndia() };
};
const publicLines = `SELECT l.slug, s.aisle, s.last_day, s.offer, s.member_offer FROM bazaar_shops s JOIN live_businesses l ON l.business_id = s.business_id
  WHERE s.bazaar_id = ?1 AND l.paused_until <= date('now', '+330 minutes')`;

/** Everything for the page /bazaar. null = the database does not answer. Shops that still take orders come first, the most urgent first. */
export async function bazaarPage(): Promise<{ bazaar: Bazaar | null; stalls: Stall[] } | null> {
  try {
    const round = await inTime(currentRound());
    const bazaar = round && phaseOf(round) !== 'off' ? asBazaar(round) : null;
    if (!bazaar || bazaar.phase === 'over') return { bazaar, stalls: [] };
    const lines = (await inTime(db(`${publicLines} ORDER BY s.joined_at, s.business_id LIMIT 60`, round!.id).all<Line>())).results;
    const shops = await theseLive(lines.map((l) => l.slug));
    if (!shops) return null;
    const stalls = lines.flatMap((line) => {
      const shop = shops.find((s) => s.slug === line.slug);
      return shop ? [asStall(round!, line, shop)] : [];
    });
    stalls.sort((a, b) => Number(a.closed) - Number(b.closed) || (a.lastDay < b.lastDay ? -1 : a.lastDay > b.lastDay ? 1 : 0));
    return { bazaar, stalls };
  } catch (error) {
    console.error('The bazaar could not be read.', error);
    return null;
  }
}

/** For the page of one shop: is it in the bazaar now? */
export async function stallOf(shop: Business): Promise<{ bazaar: Bazaar; stall: Stall } | null> {
  const bazaar = await bazaarNow();
  if (!bazaar || bazaar.phase === 'over' || shop.paused) return null;
  try {
    const line = await inTime(db(`${publicLines} AND l.slug = ?2`, bazaar.round.id, shop.slug).first<Line>());
    return line ? { bazaar, stall: asStall(bazaar.round, line, shop) } : null;
  } catch {
    return null;
  }
}

// ---------- The founder's private page. "id" always comes from byCode() ----------

export interface Mine { aisle: string; last_day: string; offer: string; member_offer: string; new_offer: string; new_member_offer: string; waiting: number }
/** Empty = the bazaar is off or over. */
export async function bazaarFor(id: number): Promise<{ bazaar: Bazaar; mine: Mine | null } | null> {
  const round = await currentRound();
  const phase = phaseOf(round);
  if (!round || (phase !== 'soon' && phase !== 'open')) return null;
  const mine = await db('SELECT * FROM bazaar_shops WHERE bazaar_id = ? AND business_id = ?', round.id, id).first<Mine>();
  return { bazaar: asBazaar(round), mine };
}

/** Joins, or changes. The day and the aisle count at once. New words wait for MAS, empty words go at once. */
export async function join(round: Round, id: number, j: Joined) {
  await db(
    `INSERT INTO bazaar_shops (bazaar_id, business_id, aisle, last_day, new_offer, new_member_offer, waiting) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?5 <> '' OR ?6 <> '')
     ON CONFLICT (bazaar_id, business_id) DO UPDATE SET aisle = ?3, last_day = ?4,
       offer = CASE WHEN ?5 = offer THEN offer ELSE '' END, member_offer = CASE WHEN ?6 = member_offer THEN member_offer ELSE '' END,
       new_offer = ?5, new_member_offer = ?6, waiting = ?5 <> CASE WHEN ?5 = offer THEN offer ELSE '' END OR ?6 <> CASE WHEN ?6 = member_offer THEN member_offer ELSE '' END,
       changed_at = CURRENT_TIMESTAMP`,
    round.id, id, j.aisle, j.lastDay, j.offer, j.memberOffer,
  ).run();
}
export const leave = (round: Round, id: number) => db('DELETE FROM bazaar_shops WHERE bazaar_id = ? AND business_id = ?', round.id, id).run();
export { latestDay };
