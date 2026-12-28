# Progress

**Preview link:** https://claude.ai/artifact/38MSTKAuX8kZ6PjGWwHqDz (private, always the same link)

**Things MAS has to do:** see `REMAINING.md`

## ✅ Done

- Step 1: the Astro project, header, footer and Home.
- Step 2: the Muslim focus on Home, and the pages Explore, business page, For founders, For investors, About, Privacy, Terms and 404. Home and Explore work with 0, 1 or 5 businesses.

## ➡️ Next

- Step 3: the founder form and the email to MAS. Replace the page `src/pages/list/form.astro`.

## 🐞 Not ready yet (they say so on the website)

- `/list/form` only says "The form opens soon" (step 3).
- "I support this" remembers the tap on the phone, but nothing is sent and the count is made up (step 5).
- The investor request form does not send. "Report" asks people to message on Instagram (step 5).
- "Add to my phone" only explains how (step 7).

## 🗂️ Folders

| Folder | What is inside |
| --- | --- |
| `src/pages` | One file = one page. `index.astro` is Home. `b/[slug].astro` is the template for every business page |
| `src/components` | Parts we use again: header, footer, business label. `home/` has the sections of Home |
| `src/layouts` | The frame around every page |
| `src/styles` | Colours, fonts, shapes. `global.css` for all pages, `home.css` only for Home, `pages.css` for all other pages |
| `src/data` | Businesses (made up), categories, reminders, the order button, my links |
| `src/scripts` | Code that two pages share: the search |
| `src/art` | The drawings (cake, pot, scissors...) |
| `public` | Photos and fonts, sent to the visitor as they are |
| `scripts` | `make-preview.mjs` packs the website into one file for the preview link. `check-links.mjs` looks for broken links |
| `design`, `my-content` | The finished design and MAS's own words. Not part of the website |

## 🛠️ Notes for Claude

- Start again with one command: `npm run setup` (installs, builds, makes `preview/halalpreneur.html`). Then `npm run check` checks all links.
- Update the preview: publish `preview/halalpreneur.html` as `index.html` to artifact slug `11391460-da0a-464f-9a33-85ad0c3c0771`.
- `npm run build` writes to `.cloudflare/output/`, not `dist/`. Run `npx astro preview stop` before building again.
- The Cloudflare settings file is `cloudflare.config.ts`. The new Astro adapter does not read `wrangler.jsonc`. Deploy command: `npm run deploy`.
- `getBusinesses()` in `src/data/businesses.ts` is the only place pages get businesses from.
- `SAMPLES=0|1|5|all npm run build` chooses how many made-up businesses are shown. On Cloudflare (`WORKERS_CI`) and in `npm run deploy` it is 0, so they never appear live.
- The preview holds 4 builds (0, 1, 5, 10) with a switch at the top. In a page script use `location.search` and `history.replaceState`, the preview replaces them.
- MAS's details are read from `my-content/my-details.txt` when we build. Empty = hidden.
- `global.css` is inside `@layer shared`, so `home.css` and `pages.css` always win.
- Made-up businesses have no phone number and no links on purpose. Their buttons open a message.
- The two logo fonts (Hindi, Urdu) hold only the letters of the name. The full fonts are in `design/fonts`.
- `npm audit` warns about `svgo` inside Astro. It is a build tool, not on the website. Do not use `--force`.
