// Checks the rules for our own domain: how SITE_URL is read, and which old addresses move to it.
// Run it with: npm run test:domain
import { moveHome, siteAddress } from '../src/data/address.ts';

let bad = 0;
const check = (name, ok) => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}`);
};

console.log('What MAS types in SITE_URL');
for (const typed of ['https://example.com', 'https://example.com/', ' Https://Example.com ', 'HTTPS://EXAMPLE.COM/about'])
  check(`"${typed}" is read as https://example.com`, siteAddress(typed) === 'https://example.com');
for (const typed of [undefined, '', 'example.com', 'http://example.com', 'https://', 'https://exa mple.com', 'javascript:alert(1)'])
  check(`"${typed}" is not used`, siteAddress(typed) === '');

console.log('\nWho moves to the domain');
const go = (from, setting = 'https://example.com', method = 'GET') => moveHome(new Request(from, { method }), setting);
const old = 'https://halalpreneur-website.somebody.workers.dev';
check('the free address moves, with the page', go(`${old}/b/shop?from=qr`) === 'https://example.com/b/shop?from=qr');
check('a private link that was sent before still arrives', go(`${old}/my/abc`) === 'https://example.com/my/abc');
check('"www." moves to the name without it', go('https://www.example.com/') === 'https://example.com/');
check('and the other way round', go('https://example.com/list', 'https://www.example.com') === 'https://www.example.com/list');
check('the domain itself stays', go('https://example.com/') === '');
check('a second project on "toor." is left alone', go('https://toor.example.com/') === '');
check('no setting: nobody moves', go(`${old}/`, '') === '');
check('SITE_URL is the free address: nobody moves', go(`${old}/`, old) === '');
check('a form that is being sent is not moved', go(`${old}/admin/do`, undefined, 'POST') === '' && go(`${old}/admin/do`, 'https://example.com', 'POST') === '');
check('the buttons of an open page are not moved', go(`${old}/api/push`) === '');
check('the test website in this session never moves', go('http://localhost:4321/') === '');
check('an address after "//" can not lead away', go(`${old}//evil.test/x`).startsWith('https://example.com/'));

console.log(bad ? `\n${bad} problem(s)` : '\nAll fine');
process.exit(bad ? 1 : 0);
