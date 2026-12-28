# Progress

**Preview link:** https://claude.ai/artifact/38MSTKAuX8kZ6PjGWwHqDz (private, always the same link)

## ✅ Done

- Step 1: the Astro project, header, footer and Home. Home matches the design exactly at 390 px and 1280 px.

## ➡️ Next

- Step 2: the other pages and the Muslim focus. The words on Home are still the words of the design.

## 🐞 Broken or not ready

- Links to Explore, For founders, For investors and the business pages lead nowhere yet (step 2).
- "Turn on alerts", "Add to my phone" and "Report a listing" only open a small message.
- YouTube is hidden in the footer until the link is in `src/data/my-links.ts`.
- **Before going live:** Home still shows made-up businesses (step 5 replaces them). Do not publish before that.

## 🗂️ Folders

| Folder | What is inside |
| --- | --- |
| `src/pages` | One file = one page. `index.astro` is Home |
| `src/components` | Parts we use again: header, footer, business label. `home/` has the sections of Home |
| `src/layouts` | The frame around every page |
| `src/styles` | Colours, fonts, shapes. `global.css` for all pages, `home.css` only for Home |
| `src/data` | Businesses (made up), categories, my links |
| `src/art` | The drawings (cake, pot, scissors...) |
| `public` | Photos and fonts, sent to the visitor as they are |
| `scripts` | `make-preview.mjs` packs the website into one file for the preview link |
| `design`, `my-content` | The finished design and MAS's own words. Not part of the website |

## 🛠️ Notes for Claude

- Start again with one command: `npm run setup` (installs, builds, makes `preview/halalpreneur.html`).
- Update the preview: publish `preview/halalpreneur.html` as `index.html` to artifact slug `11391460-da0a-464f-9a33-85ad0c3c0771`.
- `npm run build` writes to `.cloudflare/output/`, not `dist/`. Run `npx astro preview stop` before building again.
- The Cloudflare settings file is `cloudflare.config.ts`. The new Astro adapter does not read `wrangler.jsonc`. Deploy command: `npm run deploy`.
- `getBusinesses()` in `src/data/businesses.ts` is the only place pages get businesses from.
- CSS for the pages of step 2 (explore, business, steps, questions, lists) is still only in the design file, lines 65 to 78, plus their phone rules in lines 84 to 92.
- The preview has no `?q=...` in its address. Explore will need a small addition in `make-preview.mjs`.
- The two logo fonts (Hindi, Urdu) hold only the letters of the name. The full fonts are in `design/fonts`.
- `npm audit` warns about `svgo` inside Astro. It is a build tool, not on the website. Do not use `--force`.
