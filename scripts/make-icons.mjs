// Draws the icons for the phone and the picture for link previews, from our own logo, fonts and photo.
// Only needed again when the logo or the main line changes: node scripts/make-icons.mjs
import { mkdirSync, readFileSync } from 'node:fs';
import { browserTool } from './local-site.mjs';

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

mkdirSync('public/icons', { recursive: true });
const browser = await browserTool().launch();
for (const [name, html, width, height] of [
  ['192.png', icon(logo, 192), 192, 192], ['512.png', icon(logo, 512), 512, 512], ['full.png', icon(full, 512), 512, 512],
  ['apple.png', icon(square, 180), 180, 180], ['share.jpg', share, 1200, 630],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/icons/${name}`, omitBackground: name.endsWith('png'), ...(name.endsWith('jpg') && { type: 'jpeg', quality: 86 }) });
}
await browser.close();
