# Progress

**Preview link:** https://claude.ai/artifact/38MSTKAuX8kZ6PjGWwHqDz (private, always the same link)

**Things MAS has to do:** see `REMAINING.md`

## ✅ Done

- Step 1: the Astro project, header, footer and Home.
- Step 2: the Muslim focus on Home, and the pages Explore, business page, For founders, For investors, About, Privacy, Terms and 404. Home and Explore work with 0, 1 or 5 businesses.
- Step 3: the database with all tables, the founder form (`/list/form`), the thank-you page, the email to MAS and the spam protection. Tested on phone size with `npm run test:form`.
- Step 4: the private admin page (`/admin`): login, new businesses first, checklist, approve / needs a fix / reject, edit, photos, feature, remove, delete for ever, notes, WhatsApp messages, CSV download. `npm run test:admin` proves that it is closed without the login.

- Step 5: the whole website reads from the database. A business shows as soon as MAS approves it, and is gone when he removes it. Support (once per browser, real count), order button, share, report and investor request work. Admin has a page **Messages** with the reports and investor requests. When the database does not answer, a kind message comes. `npm run test:website` proves all this, and that nothing private is public.

- Step 6: learning about people without login. "What are you looking for?" on Home and on Explore when nothing is found, the invite, the member card (also at `/member`), all counts, and the page **Data** in admin with a CSV of the contacts. `npm run test:people` proves it.

## ➡️ Next

- Step 7: link previews, "Add to my phone", and going online.

## 🐞 Not ready yet (they say so on the website)

- The preview link has no server. Forms, support, order buttons and admin only pretend there, and say so.
- The email needs MAS's Resend key. Until then the email is kept as a preview.
- MAS gets no email for a report or an investor request. He sees "new messages" at the top of admin.
- Updates to members are not sent by the website. MAS downloads the contacts and writes to them himself.
- "Add to my phone" only explains how (step 7).

## 🗂️ Folders

| Folder | What is inside |
| --- | --- |
| `src/pages` | One file = one page. `index.astro` is Home. `b/[slug].astro` is the template for every business page |
| `src/components` | Parts we use again: header, footer, business label. `home/` has the sections of Home |
| `src/layouts` | The frame around every page |
| `src/styles` | Colours, fonts, shapes. `global.css` for all pages, `home.css` only for Home, `pages.css` for all other pages |
| `src/data` | What we know about a business, categories, reminders, the order button, my links |
| `src/scripts` | Code that runs on the visitor's phone: the search, the founder form, making photos small, saving the unfinished form |
| `src/pages/api` | Code that runs on the server. `list.ts` gets the founder form, `support.ts`, `report.ts` and `intro.ts` the other buttons |
| `src/pages/admin` | The admin page. `do.ts` does what the buttons say, `login.ts` checks the key |
| `src/pages/photo` | Gives the photos of live businesses to everyone |
| `src/server` | Helpers for the server: `live.ts` reads businesses for the public pages, `businesses.ts` is only for admin. Also the email, photos, stopping robots, the login, reading and changing businesses |
| `migrations` | The database tables. Never change an old file, add a new one |
| `src/art` | The drawings (cake, pot, scissors...) |
| `public` | Photos and fonts, sent to the visitor as they are |
| `scripts` | `make-preview.mjs` packs the website into one file for the preview link. `check-links.mjs` looks for broken links. `test-website.mjs`, `test-form.mjs`, `test-admin.mjs` and `test-people.mjs` test everything. `samples.mjs` loads or removes the made-up businesses |
| `test-data` | The made-up businesses, their photos, and the made-up numbers for the Data page (`visitors` in `made-up.mjs`). The website itself never uses this folder |
| `design`, `my-content` | The finished design and MAS's own words. Not part of the website |

## 🛠️ Notes for Claude

- Start again with one command: `npm run setup` (installs, makes the test database and `.dev.vars`, builds, makes `preview/halalpreneur.html`, loads the made-up businesses).
- **Made-up businesses:** `npm run samples` loads them, `npm run samples:remove` takes them out. They go in through the real form and the real Approve button. The tests and the preview remove them at the end, so load them again after.
- Tests: `npm run check` (links), `npm run test:website` (30 seconds), `npm run test:form`, `npm run test:admin`, `npm run test:people` (10 to 20 seconds). Build first, and run them one after the other: they use the same database. Faster: copy the project (without `node_modules`, link that) once for each test, give each copy other ports, and run them together.
- Update the preview: publish `preview/halalpreneur.html` as `index.html` to artifact slug `11391460-da0a-464f-9a33-85ad0c3c0771`.
- The preview may offer files (capability `downloads`), so the card and the contacts CSV can really be saved there. "New visitor" in the bar forgets the member card, so the invite comes again.
- **Counting:** `count()` in `src/scripts/visit.ts` → `/api/count` → table `events`. The visit number is new after 30 quiet minutes. A contact is saved without a visit number and with the day only, so nobody can connect the two. Keep it like this.
- `src/server/count.ts` only writes, `src/server/data.ts` only reads and is only for admin. The test checks this.
- The invite: other parts call `askInvite()` (`src/scripts/invite.ts`). `Invite.astro` itself decides if it may show (once in a visit, never for a member). One `<Invite />` on a page, not more.
- The member card is drawn by the phone: `src/scripts/draw-card.ts`. The colours are in `looks`.
- When the same contact joins again it gets a new number, and admin says "Same contact as no. …". The website never tells it, because then anyone could test who is a member.
- `npm run build` writes to `.cloudflare/output/`, not `dist/`. Run `npx astro preview stop` before building again.
- The Cloudflare settings file is `cloudflare.config.ts`. The new Astro adapter does not read `wrangler.jsonc`. Deploy command: `npm run deploy`.
- Public pages get businesses only from `src/server/live.ts`. It reads only `live_businesses`, and gives `null` when the database does not answer. Then the page shows `Sorry.astro` with status 503.
- Made-up businesses can't be live: `src` does not know them, the loader talks only to the test website, and a live build (`WORKERS_CI` or `LIVE=1`, `__TEST__` is false) refuses their send numbers.
- The preview takes the pages from the running test website, with 0, 1, 5, 10 businesses and with no database. The bar at the top switches. In a page script use `location.search`, `history.replaceState`, `localStorage`, `navigator.share`: the preview replaces them.
- **Speed:** Home and Explore send all live businesses to the phone. In my test 100 are fine. At about 150 businesses change Explore so that the server searches and sends one page at a time, because the free plan allows 10 ms for a page.
- The colour of a label comes from the name of the business (`labelColour`), shape and drawing from the category. The founder form shows the same.
- `supports` has one line for each browser. The count is also in `live_businesses.supports`, so a page does not have to count.
- The founder's number (HP-…) is not public. That is why photo addresses are `/photo/<slug>/<name>-small`, without the number.
- MAS's details are read from `my-content/my-details.txt` when we build. Empty = hidden.
- `global.css` is inside `@layer shared`, so `home.css` and `pages.css` always win.
- The two logo fonts (Hindi, Urdu) hold only the letters of the name. The full fonts are in `design/fonts`.
- `npm audit` warns about `svgo` inside Astro. It is a build tool, not on the website. Do not use `--force`.
- All rules of the founder form are in `src/data/listing.ts`. The phone and the server use the same file. Change limits, choices and error texts only there.
- Photos are in KV under `HP-XXXXXX/<random>-big` and `-small`. The database keeps the name without the ending. `/admin/photo/...` shows them only to MAS, `/photo/...` to everyone when the business is live.
- `/test/email` shows the email. It exists only in test builds, never live.
- Secret settings are named in `cloudflare.config.ts` only when `.dev.vars` exists. If we name a secret there and it is empty, Cloudflare refuses to publish. Live, MAS must add each one as type **Secret** in the dashboard. Type "Text" is deleted at the next publish.
- Before going live (step 7): the live database needs its tables. `cf d1 migrations apply` needs the id of the real database, so plan how that runs from Cloudflare.
- **Pages made by the server must be in `runWorkerFirst` in `cloudflare.config.ts`.** If not, browsers get the 404 page (curl does not show this).
- Every file in `src/pages/admin` must first ask `isMas()` or `stopStrangers()`. `test:admin` finds all files there by itself and tries to open them as a stranger.
- Only `copyToLive()` in `src/server/businesses.ts` puts answers into `live_businesses`. Every change runs it, so the public copy exists only while the status is "approved". A new public column must be added in `publicColumns` there.
- The admin login is a signed cookie for 7 days. A new `ADMIN_KEY` logs out every device. The test key is made by `scripts/test-settings.mjs` in `.dev.vars`.
- Admin pages allow no script inside the HTML (Content-Security-Policy). Put scripts in a file, like `src/scripts/admin.ts`.
