# Progress

**Preview link:** https://claude.ai/artifact/38MSTKAuX8kZ6PjGWwHqDz (private, always the same link)

**Things MAS has to do:** see `REMAINING.md`

## ✅ Done

- Step 1: the Astro project, header, footer and Home.
- Step 2: the Muslim focus on Home, and the pages Explore, business page, For founders, For investors, About, Privacy, Terms and 404. Home and Explore work with 0, 1 or 5 businesses.
- Step 3: the database with all tables, the founder form (`/list/form`), the thank-you page, the email to MAS and the spam protection. Tested on phone size with `npm run test:form`.

## ➡️ Next

- Step 4: the admin page (`/admin`). The email button already points to `/admin?open=HP-XXXXXX`.

## 🐞 Not ready yet (they say so on the website)

- The founder form works and saves in the test database. In the preview link it only pretends to send.
- The email needs MAS's Resend key. Until then the email is kept as a preview.
- Nobody can see sent businesses yet, because admin is step 4. They do not show on the website until step 5.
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
| `src/scripts` | Code that runs on the visitor's phone: the search, the founder form, making photos small, saving the unfinished form |
| `src/pages/api` | Code that runs on the server. `list.ts` gets the founder form |
| `src/server` | Helpers for the server: the email, photos, stopping robots |
| `migrations` | The database tables. Never change an old file, add a new one |
| `src/art` | The drawings (cake, pot, scissors...) |
| `public` | Photos and fonts, sent to the visitor as they are |
| `scripts` | `make-preview.mjs` packs the website into one file for the preview link. `check-links.mjs` looks for broken links. `test-form.mjs` tests the founder form |
| `design`, `my-content` | The finished design and MAS's own words. Not part of the website |

## 🛠️ Notes for Claude

- Start again with one command: `npm run setup` (installs, makes the test database and `.dev.vars`, builds, makes `preview/halalpreneur.html`). Then `npm run check` checks all links and `npm run test:form` tests the form (10 seconds).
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
- All rules of the founder form are in `src/data/listing.ts`. The phone and the server use the same file. Change limits, choices and error texts only there.
- Photos are in KV under `HP-XXXXXX/<random>-big` and `-small`. The database keeps the name without the ending. There is no address that shows them yet: step 4 needs one for admin, step 5 one for live businesses.
- `/test/email` shows the email. It exists only in builds with made-up businesses, never live.
- Secret settings are named in `cloudflare.config.ts` only when `.dev.vars` exists. If we name a secret there and it is empty, Cloudflare refuses to publish. Live, MAS must add each one as type **Secret** in the dashboard. Type "Text" is deleted at the next publish.
- Before going live (step 7): the live database needs its tables. `cf d1 migrations apply` needs the id of the real database, so plan how that runs from Cloudflare.
- Business page: `about` and `lookingFor` are new and optional. Logo and state or country are saved but the page does not show them yet (step 5).
