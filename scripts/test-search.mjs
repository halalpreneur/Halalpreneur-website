// Tests the search brain ( src/data/search.ts ) with words that real people type.
// Run it with: npm run test:search   (it needs no website and no database, so it is very fast)
import { liveBusinesses } from '../test-data/made-up.mjs';
import { load } from './local-site.mjs';

const { makeSearch, guessCategory } = await load('src/data/search.ts');
const { cityName, towns } = await load('src/data/india.ts');
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
};
const title = (text) => console.log('\n' + text);

const items = liveBusinesses.map((b) => ({
  slug: b.name, city: b.city, sellsIn: b.sellsIn, category: b.category, stage: b.stage,
  text: [b.name, b.founder, b.line, b.product1, b.product2, b.product3, b.product4, b.searchWords].filter(Boolean).join(' | '),
}));
const search = makeSearch(items);
const names = (found) => found.map((f) => `${f.item.slug}: ${f.why}`);
const ask = (text, city = '', use = search) => {
  const r = use({ text, city });
  return { ...r, near: names(r.near), reach: names(r.reach), close: names(r.close) };
};
if (process.argv[2]) {
  const { near, reach, close, repaired, city, words, guess } = ask(process.argv[2], process.argv[3]);
  console.log({ near, reach, close, repaired, city, words, guess });
  process.exit(0);
}

title('The searches that MAS asked for');
let r = ask('resin based gifts', 'Indore');
check('“resin based gifts” in Indore: the resin shop first', r.near.join() === 'Resin Rang: In Indore' && !r.reach.length, r);
check('and other gift shops as close matches, with the reason', r.close.includes('Tohfa Box: Gifts, delivers to Indore') && r.close.includes('Lakdi Studio: Gifts, delivers to Indore'), r.close);
r = ask('kurta', 'Hyderabad');
check('“kurta” in Hyderabad: nobody there, but one delivers', !r.near.length && r.reach.join() === 'Noor Threads: Delivers to Hyderabad', r);
r = ask('gift for wife');
check('“gift for wife”: the gift shops, those that say “wife” first', r.reach.length === 3 && r.reach.slice(0, 2).every((x) => /Resin Rang|Tohfa Box/.test(x)) && r.reach[2].startsWith('Lakdi'), r.reach);
r = ask('wooden box');
check('“wooden box”: finds “Walnut boxes”', r.reach.join() === 'Lakdi Studio: Delivers across India', r);
check('and not every business with the word “box”', !/Hisaab|Crumbs|Zaytoon/.test(r.close.join()), r.close);
r = ask('byriani');
check('“byriani”: understood as biryani', r.reach.join() === 'Zaytoon Kitchen: Only in Hyderabad' && r.repaired === 'biryani', r);
r = ask('online tutor', 'Indore');
check('“online tutor” in Indore: works online', r.reach.join() === 'Math Mantra: Works online', r);

title('How real people type');
for (const [text, wanted] of [
  ['mujhe cake chahiye', 'Crumbs by Sana'], ['Birthday Cakes!!', 'Crumbs by Sana'], ['best cake shop near me', 'Crumbs by Sana'], ['shaadi ka cake', 'Crumbs by Sana'], ['केक', 'Crumbs by Sana'],
  ['biriyani', 'Zaytoon Kitchen'], ['briyani', 'Zaytoon Kitchen'], ['ghar ka khana', 'Zaytoon Kitchen'], ['dabba service', 'Zaytoon Kitchen'],
  ['kurtaa', 'Noor Threads'], ['kurti for eid', 'Noor Threads'], ['shawl', 'Noor Threads'], ['darzi', 'Noor Threads'], ['red kurta size L', 'Noor Threads'],
  ['sabun', 'Glow Ritual'], ['saop', 'Glow Ritual'], ['neem soaps', 'Glow Ritual'], ['lakdi ka dabba', 'Lakdi Studio'], ['wood tray', 'Lakdi Studio'],
  ['maths tutor', 'Math Mantra'], ['mathematics tution', 'Math Mantra'], ['pahad trip', 'Safar Trails'], ['treking', 'Safar Trails'], ['hisab app', 'HisaabBox'],
  ['tohfa', 'Resin Rang,Tohfa Box,Lakdi Studio'], ['giftbox', 'Tohfa Box'], ['key chain', 'Resin Rang'], ['epoxy', 'Resin Rang'], ['for wife', 'Resin Rang,Tohfa Box,Lakdi Studio'],
]) {
  const found = search({ text });
  const got = [...found.near, ...found.reach].map((f) => f.item.slug);
  check(`“${text}”`, wanted.split(',').every((w) => got.includes(w)) && got[0] !== undefined && wanted.includes(got[0]), got);
}

title('Cities');
r = ask('biryani hyderabad');
check('a city inside the words', r.city === 'Hyderabad' && r.words === 'biryani' && r.near.join() === 'Zaytoon Kitchen: In Hyderabad', r);
r = ask('indore mein resin gift');
check('also in Hinglish', r.city === 'Indore' && r.near.length === 1, r);
r = ask('trek', 'Calicut');
check('Calicut and Kozhikode are one city', r.near.join() === 'Safar Trails: In Calicut', r);
check('a city can be a food: “puri”', ask('puri bhaji').city === '');
r = ask('biryani', 'Indore');
check('a shop that sells only in its own city says so', !r.near.length && !r.reach.length && r.close[0] === 'Zaytoon Kitchen: Only in Hyderabad', r);
r = ask('kurta', 'Dubai');
check('“across India” does not reach Dubai', !r.reach.length && r.close.join() === 'Noor Threads: Only inside India', r);
r = ask('', 'Indore');
check('only a city: that city first, then who delivers there', r.near.length === 1 && r.reach.length === 7 && r.everything, r);
for (const [typed, wanted] of [['kozhikode', 'Calicut'], ['Hyderabad, Mehdipatnam', 'Hyderabad'], ['gurgaon', 'Gurugram'], ['chota gaon', 'Chota Gaon']]) check(`city “${typed}” is ${wanted}`, cityName(typed) === wanted, cityName(typed));
check('more than 900 cities, each once', towns.length > 900 && new Set(towns.map((t) => t.name)).size === towns.length, towns.length);

title('Nothing fits');
r = ask('spaceship', 'Indore');
check('an unknown word finds nothing, and does not guess', !r.near.length && !r.reach.length && !r.close.length && r.rest.length === 11 && !r.repaired, r);
check('a known word without a business: we know the category', ask('plumber').guess === 'Services' && guessCategory('halal gym') === 'Health and fitness' && guessCategory('xyz') === '');
for (const [text, never] of [['boots', 'Book'], ['laptop', 'Crumbs'], ['photographer', 'Safar'], ['lawyer', 'Noor']]) {
  r = ask(text);
  check(`“${text}” finds nothing wrong`, !r.reach.length && !r.close.join().includes(never), r);
}

title('MAS connects words in admin');
const linked = makeSearch(items, [{ words: 'mehndi artist', slug: 'Glow Ritual', category: '' }, { words: 'zxcv', slug: '', category: 'Travel' }]);
r = ask('mehndi artist near me', 'Indore', linked);
check('words to a business', r.reach.join() === 'Glow Ritual: Delivers to Indore', r);
check('only these words, not half of them', !ask('mehndi', '', linked).reach.length);
check('words to a category', ask('zxcv', '', linked).reach.length === 1);

const many = makeSearch(Array.from({ length: 150 }, (_, i) => ({ ...items[i % items.length], slug: String(i) })));
const start = performance.now();
for (let i = 0; i < 20; i++) many({ text: 'byriani for my wife', city: 'Indore' });
const time = (performance.now() - start) / 20;
check('150 businesses: one search is faster than a blink', time < 25, time);

console.log(bad ? `\n${bad} problem(s)` : '\nAll good: the search understands people.');
process.exit(bad ? 1 : 0);
