// Draws the icons for the phone and the picture for link previews, from our own logo, fonts and photo.
// Only needed again when the logo or the main line changes: node scripts/make-icons.mjs
import { mkdirSync, readFileSync } from 'node:fs';
import { browserTool, load } from './local-site.mjs';

const file = (path, type) => `data:${type};base64,${readFileSync(path).toString('base64')}`;
const logo = readFileSync('public/favicon.svg', 'utf8');
const square = logo.replace(' rx="18"', ''); // phones cut the corners round by themselves
const label = (inside) => `<style>
@font-face{font-family:R;src:url(${file('public/fonts/rozha.woff2', 'font/woff2')})}
@font-face{font-family:A;font-weight:100 800;src:url(${file('public/fonts/anek.woff2', 'font/woff2')})}
*{box-sizing:border-box;margin:0}body{background:#117A50}svg{display:block;width:100%}
.lab{position:absolute;inset:26px;background:#C2431C;border-radius:16px;padding:16px;color:#FFF3DC}
.in{height:100%;border:4px solid;border-radius:9px;outline:2px solid;outline-offset:-14px;display:grid;grid-template-columns:1fr 430px;align-items:end;padding:0 46px 0 62px;gap:20px;position:relative}
.words{align-self:center}h1{font:400 82px/1.02 R}p{font:650 31px/1.3 A;margin-top:26px}
.name{display:flex;align-items:center;gap:16px;font:800 36px/1 A;margin-bottom:30px}.name svg{width:58px}
.win{position:relative;height:462px}.win i{position:absolute;inset:70px 0 0;background:#117A50;border:4px solid #FFF3DC;border-bottom:0;border-radius:999px 999px 0 0}
.win img{position:absolute;bottom:0;left:50%;height:96%;transform:translateX(-50%)}
</style>${inside}`;
const share = label(`<div class="lab"><div class="in"><div class="words"><div class="name">${logo}Halalpreneur</div><h1>Buy from<br>the ummah.<br>Build<br>the ummah.</h1></div>
<div class="win"><i></i><img src="${file('public/photos/hero-cake.webp', 'image/webp')}"></div></div></div>`);
const icon = (svg, size) => `<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`;
// "full" fills the whole square and keeps the logo in the middle, because Android may cut it into a circle
const full = `<svg viewBox="-14 -14 128 128" xmlns="http://www.w3.org/2000/svg"><rect x="-14" y="-14" width="128" height="128" fill="#0B3B36"/>${square.replace(/^<svg[^>]*>/, '').replace('</svg>', '')}</svg>`;

// The small sign at the top of an Android phone when a notification comes. Android uses only its shape, in white
const badge = `<svg viewBox="12 14 76 76" xmlns="http://www.w3.org/2000/svg">${logo.replace(/^<svg[^>]*><rect[^>]*>/, '').replaceAll(/fill="#\w+"/g, 'fill="#fff"')}`;

// The opening screen of the app on an iPhone: one matchbox label in the middle, on our green
const opening = `<style>
@font-face{font-family:R;src:url(${file('public/fonts/rozha.woff2', 'font/woff2')})}
@font-face{font-family:A;font-weight:100 800;src:url(${file('public/fonts/anek.woff2', 'font/woff2')})}
*{box-sizing:border-box;margin:0}body{background:#117A50;height:100vh;display:grid;place-items:center}
.lab{width:66vw;aspect-ratio:3/4;background:#C2431C;color:#FFF3DC;border-radius:12px;padding:11px}
.in{height:100%;border:2px solid;border-radius:6px;outline:1px solid;outline-offset:-7px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5vw;text-align:center}
svg{width:27vw;display:block}b{font:800 7.2vw/1 A}p{font:650 4.1vw/1.35 A}</style>
<div class="lab"><div class="in">${logo}<b>Halalpreneur</b><p>Buy from the ummah.<br>Build the ummah.</p></div></div>`;
// Two pictures that Android shows next to the button "Install". Only our own drawings and words, never a made-up shop
const poster = (colour, ink, words, picture) => `<style>
@font-face{font-family:R;src:url(${file('public/fonts/rozha.woff2', 'font/woff2')})}
*{box-sizing:border-box;margin:0}body{background:#117A50;padding:36px;height:100vh}
.lab{height:100%;background:${colour};color:${ink};border-radius:20px;padding:20px}
.in{height:100%;border:5px solid;border-radius:11px;outline:2px solid;outline-offset:-16px;padding:80px 50px 50px;display:flex;flex-direction:column;gap:56px;text-align:center}
h1{font:400 84px/1.05 R}.win{flex:1;min-height:0;border:5px solid;border-radius:999px 999px 6px 6px;background:#0B4A32;overflow:hidden;display:grid;place-items:end center}
.win>*{width:100%;height:94%;object-fit:contain;object-position:50% 100%;display:block}.win>svg{height:76%;align-self:center}</style>
<div class="lab"><div class="in"><h1>${words}</h1><div class="win">${picture}</div></div></div>`;
const hatch = '<svg width="0" height="0" style="position:absolute"><defs><pattern id="h1" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="2" height="6" fill="#4A0D1A"/></pattern></defs></svg>';
// The link preview of the bazaar, one for each season: flags, its name and our name
const { kinds } = await load('src/data/bazaar.ts');
const flags = Array.from({ length: 22 }, (_, i) => `<i style="--c:${['#FFC72E', '#F6A5B4', '#FFF3DC', '#C2431C'][i % 4]}"></i>`).join('');
const bazaar = (kind) => label(`<style>.lab{background:#4A3A9C}.in{display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:26px;padding:40px}
.flags{position:absolute;top:26px;left:26px;right:26px;display:flex;border-top:4px solid}.flags i{flex:1;height:54px;background:var(--c);clip-path:polygon(6% 0,94% 0,50% 100%)}
h1{font-size:96px}.name{margin:0}p{margin:0;font-size:38px}</style>
<div class="lab"><div class="in"><div class="flags">${flags}</div><h1>${kind.name}</h1><p>Order from Muslim founders, in time for ${kind.big}.</p><div class="name">${logo}Halalpreneur</div></div></div>`);
const iphones = JSON.parse(readFileSync('src/data/iphones.json', 'utf8'));

mkdirSync('public/icons/open', { recursive: true });
const browser = await browserTool().launch();
for (const [name, html, width, height, sharp = 1] of [
  ['192.png', icon(logo, 192), 192, 192], ['512.png', icon(logo, 512), 512, 512], ['full.png', icon(full, 512), 512, 512],
  ['apple.png', icon(square, 180), 180, 180], ['badge.png', icon(badge, 96), 96, 96], ['share.jpg', share, 1200, 630],
  ['app-1.jpg', poster('#C2431C', '#FFF3DC', 'Muslim shops, one tap away', `<img src="${file('public/photos/hero-cake.webp', 'image/webp')}">`), 720, 1280],
  ['app-2.jpg', hatch + poster('#FFC72E', '#4A0D1A', 'Your saved shops open without internet', readFileSync('src/art/phone.svg', 'utf8')), 720, 1280],
  ...Object.entries(kinds).map(([key, kind]) => [`bazaar-${key}.jpg`, bazaar(kind), 1200, 630]),
  ...iphones.map(([w, h, sharp]) => [`open/${w * sharp}x${h * sharp}.png`, opening, w, h, sharp]),
]) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: sharp });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/icons/${name}`, omitBackground: name.endsWith('png'), ...(name.endsWith('jpg') && { type: 'jpeg', quality: 86 }) });
}
await browser.close();
