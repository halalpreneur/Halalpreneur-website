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

- Step 7: the whole website checked on phone and laptop, polished and tested like a stranger would attack it. Link previews for WhatsApp and Instagram, `/sitemap.xml`, "Add to my phone", and the live build works with an empty database and no made-up businesses. `npm run test:live` proves it.

- Step 8: finding a business is easy now. One search bar ("What do you need?" and "City") is the first thing on Home and Explore. It understands spelling mistakes, Hinglish and other words for the same thing. Results come in this order: in the city, delivers there or works online, close matches. Every label says why it is shown. When nothing fits, one tap tells us what is needed. Admin → Data connects words that found nothing with a business or category. Stage and "Open to investors" are filters on the investors page. `npm run test:search` proves it.

- Step 9: ratings and "Sort by". People who tapped the order button (12 hours later), or who open the founder's rating link, give 1 to 5 stars and one short line. MAS reads each one in Admin → Ratings before it shows. Labels show the stars and the number, or "New". Explore sorts by best match, highest rated, newest and lowest price. `npm run test:ratings` proves it, also with a cheat who skips the pages.

- Step 10: trust and easy orders. The box "Checked by Halalpreneur" shows the date and what MAS really ticked, and the same words are used everywhere. Every product can have a photo and has "Order this" with a ready message (product, price, city). Buying facts are short points. Photos open big with swipe and zoom. MAS gets an email at once for a report and an investor request, and one short email a day when something waits. The rating gap is fixed, and the city box works for screen readers.

- Step 11: easy to get many good shops. The founder form has 4 short steps (about 2 minutes, one photo is needed), and everything else can come later with the founder's own link "Add more". Photo examples and "Make it brighter". A founder kit for every live business (`/b/<name>/kit`): Story picture, QR poster, parcel labels, badge. "I know a good shop" (`/suggest`) with Admin → Shops and a ready invitation. With fewer than 10 live businesses Home speaks to founders first. `npm run test:shops` and `npm run test:form` prove it.

- Step 12: on a phone it feels like an app. A bar at the bottom (Home, Search, List shop, Saved, Me), one heart on every shop that saves and supports, the pages `/saved` and `/me`, Home about 4 phone screens instead of 12, small labels two in a row on Explore, investors see what a founder sells and the city, "we" instead of "I", and much less to download. `npm run test:website` proves the heart, the bar and the pages.

- New logo: the jumping H is in the header, footer, browser icon, app icons, link preview, member card and founder kit. All rules are in `docs/LOGO.md`.
- Step 13: everybody can put Halalpreneur on the phone. The page `/app`, a way out of Instagram, a kind question at a good moment, an opening screen, and the website opens without internet with the day of each page. New versions come by themselves. Admin → Data shows how many add it and open it. `npm run test:app` proves it, with the internet and the server switched off.

- Step 14: phone notifications without another company, and the Friday Drop. `/news` (choose city and wishes, then the phone asks), `/friday`, Admin → News (write, count, look, try, send) and Admin → Friday (open all shops together). At most 2 in a week, never at night, one tap to stop. It needs the new setting `PUSH_KEY`. Without it everything else works and `/news` says "come soon". `npm run test:news` proves it with a pretend Google that really unlocks every message.

- Step 15: every founder has a private page with a secret link (`/my/<code>`): where the listing is, changes that wait for MAS, honest numbers, one tip, founder kit, rating link, take a break, ask to delete. Admin sends the link again or makes a new one. `npm run test:founder` attacks it with another founder's link.

- Step 16: orders also with few shops. "Ask the ummah" (`/ask`, private link `/ask/<code>`, Admin → Requests, answers on the founder's private page), pages for Google (`/find/…`, only with 3 shops in a city) with shop, price and rating data, and short links for reels (`/r/<code>`, Admin → Reels). Also fixed: on a phone the filter buttons in admin had turned into a thin line since step 12. `npm run test:asks` proves it.

- Step 17: the Ramadan and Eid Bazaar (`/bazaar`, Admin → Bazaar, "Join the bazaar" on the founder's private page, offers that wait for MAS, extra for members, Story pictures, opens soon and closes by itself). It works again for Eid al-Adha and weddings. `npm run test:bazaar` proves it.

## ➡️ Next

- Going online: MAS makes the accounts and adds the settings below. Then Claude checks the real website.

## 🌍 Settings to add when we go online

1. **Cloudflare → Workers & Pages → Create → import this GitHub repo.** Name: `halalpreneur-website`. Build command: leave empty. Deploy command: `npm run deploy`. Turn off builds for other branches than `main`.
2. **After the first publish: the Worker → Settings → Variables and Secrets.** Add each one as type **Secret**:

| Name | What to write |
| --- | --- |
| `SITE_URL` | The address of the website, starting with `https://` |
| `ADMIN_KEY` | A password of 40 letters and numbers, made by the phone |
| `NOTIFY_EMAIL` | The email where MAS wants the messages (the one of the Resend account) |
| `RESEND_API_KEY` | From resend.com, free plan |
| `TURNSTILE_SITE_KEY` | From Cloudflare → Turnstile, free |
| `TURNSTILE_SECRET_KEY` | From the same place |
| `PUSH_KEY` | Made on the phone in Admin → News, "Make and copy my key". Can come later than the others |

3. **Only if the first publish cannot make the database:** make a D1 database with the name `halalpreneur` in the dashboard, and add its ID as a **build** variable `D1_DATABASE_ID`. Then publish again.

The database tables make themselves at the first visit.

## 🐞 Not ready yet (they say so on the website)

- The preview link has no server. Forms, support, order buttons and admin only pretend there, and say so.
- The email needs MAS's Resend key. Until then the email is kept as a preview.
- Notifications are tested only with a pretend Google. The real Google and Apple can't be reached from here, so MAS must try it once on a real Android phone and iPhone.
- The daily email is tested here, but it rings by itself only on the real Cloudflare.
- Updates to members are not sent by the website. MAS downloads the contacts and writes to them himself.
- Publishing on the real Cloudflare is not tried yet, because there is no account. The build and a "dry run" of the publish work.

## 🗂️ Folders

| Folder | What is inside |
| --- | --- |
| `src/pages` | One file = one page. `index.astro` is Home. `b/[slug].astro` is the template for every business page |
| `src/components` | Parts we use again: header, footer, business label. `home/` has the sections of Home |
| `src/layouts` | The frame around every page |
| `src/styles` | Colours, fonts, shapes. `global.css` for all pages, `search.css` for the search bar and results, `home.css` only for Home, `sections.css` for big sections that moved to About and For founders, `me.css` for Me, `pages.css` for all other pages |
| `src/data` | What we know about a business, categories, reminders, the order button, my links |
| `src/app` | The helper that keeps pages on the phone for days without internet |
| `src/scripts` | Code that runs on the visitor's phone: the search bar, the founder form, making photos small, saving the unfinished form |
| `src/pages/api` | Code that runs on the server. `list.ts` gets the founder form, `support.ts`, `report.ts` and `intro.ts` the other buttons |
| `src/pages/admin` | The admin page. `do.ts` does what the buttons say, `login.ts` checks the key |
| `src/pages/photo` | Gives the photos of live businesses to everyone |
| `src/middleware.ts` | Runs before every page the server makes: checks the tables, adds the safety rules from `src/data/safety.ts` |
| `src/server` | Helpers for the server: `tables.ts` makes the database tables, `live.ts` reads businesses for the public pages, `businesses.ts` is only for admin. Also the email, photos, stopping robots, the login, reading and changing businesses |
| `migrations` | The database tables. Never change an old file, add a new one |
| `src/art` | The drawings (cake, pot, scissors...) |
| `public` | Photos, fonts and app icons, sent to the visitor as they are |
| `scripts` | `make-preview.mjs` packs the website into one file for the preview link. `check-links.mjs` looks for broken links. `test-website.mjs`, `test-form.mjs`, `test-admin.mjs` `test-people.mjs`, `test-shops.mjs`, `test-app.mjs`, `test-news.mjs`, `test-search.mjs`, `test-ratings.mjs` and `test-live.mjs` test everything, `test-all.mjs` runs them all. `make-icons.mjs` draws the app icons and the link preview picture. `samples.mjs` loads or removes the made-up businesses |
| `test-data` | The made-up businesses, their photos, and the made-up numbers for the Data page (`visitors` in `made-up.mjs`). The website itself never uses this folder |
| `design`, `my-content` | The finished design and MAS's own words. Not part of the website |

## 🛠️ Notes for Claude

- **Bazaar:** words and rules in `src/data/bazaar.ts` (a new season = one block in `kinds`, then `node scripts/make-icons.mjs` for its link picture). `src/server/bazaar.ts` (public and founder), `bazaar-admin.ts`. Public readers join `live_businesses` and never read `new_offer`. A new season is off until MAS switches it on. Made-up shops in it: `bazaarShops` in `test-data/made-up.mjs`, loaded by `loadBazaar()` (dates count from today). The preview reads it open, then "soon" and "over".

- **Ask the ummah:** rules in `src/data/ask.ts`, `src/server/asks.ts` (customer and founder) and `asks-admin.ts` (admin, suggestions with `fitting()`). Founders reach a request only through `byCode()` + `ask_matches`. `cleanAsks()` runs in the daily clock.
- **Google:** topics in `src/data/topics.ts` (add a line for a new one), structured data in `src/data/google.ts` + `JsonLd.astro`. The test and the preview move 2 made-up shops to Hyderabad for a moment (`threeForNikah()`), because the made-up data has only 2 there.
- **Reels:** `visit.ts` reads `?reel=`, every count carries it. `/r/*` leads only to our own pages.
- The class `tabs` is the bottom bar. Admin's filter buttons are `pick-tabs`.

- **Founder's private page:** `pages/my/[code]` (+ `change`, `photo/[id]`), `/api/my` (pause, delete, undo), `/api/more` (a change). Words, states and tips in `src/data/founder.ts`, server parts in `src/server/founder.ts` and `more.ts`. The secret is the column `more_code`. Every new thing there must start from `byCode()`, and photos are looked up only among that one business.
- `paused_until` (also in `live_businesses`): lists in `live.ts` leave a paused shop out, its own page has no order button.
- `localStorage` "own" = the founder's own shops, so `count()` leaves their taps out. Never put the code there.

- **Notifications:** rules in `src/data/news.ts` (2 a week, 9 to 21, lengths, allowed carriers), locking and signing in `src/server/push.ts` (Web Push, RFC 8291 and 8292, no library), who gets it and sending in `src/server/news.ts`. `src/worker.ts` rings every minute → `sendGroup()`. Try it: `/cdn-cgi/local/scheduled?cron=*+*+*+*+*`.
- `groupSize` is 12: measured in Cloudflare's own engine, one group costs about 3.3 ms, one message 0.27 ms. The limit is 10 ms. So the clock alone reaches about 700 phones in an hour, and it is much faster while Admin → News is open.
- Phones are taken (`UPDATE … RETURNING`) before we send. So if something breaks off, a phone gets nothing, but never the same message twice.
- `PUSH_KEY` = public part `.` secret part. `/api/push` gives only the public part. A new key: old phones are left alone and join again when they open the website (`lookAgain()` in `src/scripts/news.ts`).
- **Friday Drop:** `businesses.friday = 1` while the status is still "new", so it can't get into `live_businesses`. `openFriday()` opens at most 20 at once. `drop_on` = the day, and `/friday` shows the newest day.
- The helper (`src/app/service-worker.js`) shows the notification. An iPhone wants that every push shows something.
- `test:news` uses the big Chromium, because the small one can't show notifications.
- "Phone:" in the preview bar pretends to be an Android, an iPhone, the iPhone app or Instagram.

- **Without internet:** `src/app/service-worker.js` is the helper on the phone. `scripts/make-service-worker.mjs` adds the list of our files after each build → `/sw.js`. Pages: internet first, copy only when it fails or after 8 seconds. Scripts: copy first (their names change when they change). Four boxes: `files`, `pages`, `photos`, `mine` (shops with a heart). A new public page must be added to `allowed` there if it should open offline. Never add a private one: `test:app` looks for them.
- The helper writes the yellow line by looking for `<p class="offline" … hidden></p>` in `Header.astro`, and it cuts labels at `<div class="shop"`. Change these only together.
- `src/scripts/keep.ts` starts the helper, and loads a page new after 30 minutes of sleep (not while somebody types). To switch the helper off one day: publish a `/sw.js` that deletes all caches and calls `registration.unregister()`. Do not only delete the file.
- **Installing:** all rules are in `src/scripts/install.ts` (weeks, 3 times, the links out of Instagram). `data-install` on a part hides it inside the app. The memory of the question is `localStorage` "app-ask".
- **Saved shops move** with `?moved=a,b` (Instagram → browser) and with the cookie `moved` for one day (Safari → app on an iPhone, because Apple copies only cookies). `takeOver()` in `saved.ts` reads both.
- **Opening screens** for iPhones: sizes in `src/data/iphones.json`, drawn by `node scripts/make-icons.mjs`. A new iPhone size = one more line there. Android makes its own from the icon and the green in the manifest.
- "No internet" in the preview bar only pretends.

- **The bar at the bottom:** `TabBar.astro`. `--bar` (in `global.css`) = how high it is, 0 on a laptop. Everything that sticks to the bottom must stand on `bottom:var(--bar)`. `<Layout oneTask>` = a page without the bar (form, Add more).
- **The heart:** `Heart.astro` + `src/scripts/saved.ts`. The phone keeps `saved` = `{slug: {on, told, at}}` and `support-number`. `told: false` = our server does not know it yet, the next page tries again. `/api/support` gets `on: true` or `false` and gives back the real count. `/saved/labels?shops=a,b` gives fresh labels (`theseLive()` in `live.ts`).
- **Labels in a list** need `<div class="labels">` (`search.css`). `star` = the one big label. `data-find` is on the box around the label, not on the link.
- **For investors in the menu:** `enoughOpenFounders` in `src/data/opening.ts`, counted in `investorsInMenu()` and remembered for 5 minutes.
- **Fonts:** `anek.woff2` holds only the weights and letters we use (32 KB, before 104). A new weight outside 500 to 800, or a wider letter shape, needs a new file from `design/fonts`. ₹ has its own 1 KB file. The Hindi and Urdu name is a drawing now (`public/icons/names.svg`).
- **Explore:** the script does not touch the labels when they are already in the right order. Keep it so: moving them makes the photos show 1 second later.
- `test-data/photos/small` = small copies like the ones the form makes, so a speed test is honest.
- The preview joins all scripts of a page into one, because a file used twice must run once.

- Start again with one command: `npm run setup` (installs, makes the test database and `.dev.vars`, builds, makes `preview/halalpreneur.html`, loads the made-up businesses).
- **Made-up businesses:** `npm run samples` loads them, `npm run samples:remove` takes them out. They go in through the real form and the real Approve button. The tests and the preview remove them at the end, so load them again after.
- **Tests: `npm test`** runs all of them in about 2 minutes, each in its own copy of the project, so the test database stays as it is. One alone: `npm run check` (links), `test:founder`, `test:asks`, `test:website`, `test:form`, `test:admin`, `test:people`, `test:shops`, `test:app`, `test:news`, `test:ratings` (build first, one after the other, they use the same database) and `test:live` (makes its own live build).
- Update the preview: publish `preview/halalpreneur.html` as `index.html` to artifact slug `11391460-da0a-464f-9a33-85ad0c3c0771`.
- The preview may offer files (capability `downloads`), so the card and the contacts CSV can really be saved there. "New visitor" in the bar forgets the member card, so the invite comes again.
- **Home before 10 businesses:** the numbers 10 and 50 are in `src/data/opening.ts`. `place_no` = the place of a business in the row, given at the first Approve and never changed. "One of the first 50" is read from it.
- **Form steps:** `steps` in `src/data/listing.ts`: 4 quick ones (`lastStep`), then the ones with `more`, which are drawn by `Extras.astro` in the form and on `/list/more/<code>`. Parts for both are in `src/scripts/form-parts.ts`.
- **Changes by a founder:** only the keys in `moreKeys` (and photos) can be changed, everything waits in `additions`, and only "Approve the change" in admin writes it.
- **Founder kit:** drawn by the phone in `src/scripts/draw-kit.ts`, from the public page only. Same tools as the member card (`draw-card.ts`). The QR code holds the web address with `?from=qr`, so we count scans.
- **"I know a good shop":** `src/data/tips.ts` (rules and the invitation text), `src/server/tips.ts`. `/list/form?invite=<code>` fills name, city and Instagram. The helper's phone keeps random tickets (`localStorage` "tips") and asks `/api/tip-news` if a shop is live.
- **Search:** all thinking is in `src/data/search.ts` (`makeSearch` → near, reach, close, rest), and it runs on the phone. Words are in `src/data/words.ts`: to teach it a new word, add it there and add a line in `scripts/test-search.mjs`. Try one search: `npm run test:search -- "byriani" Indore`. Cities are in `src/data/india.ts`.
- `src/scripts/search-bar.ts` makes the bar work on both pages, `city-box.ts` the city list. The chosen city stays in the phone (`localStorage` "city") and is not sent as "remembered".
- A search counts as "found nothing" also when there were only close matches. So admin sees what is really missing.
- "Tell us what you need" (`NeedBox.astro`) → `/api/need` → table `needs`. MAS's connections are in `word_links`, and Home and Explore read them with `forSearch()` in `live.ts`.
- The founder's search words (`search_words`) are a PUBLIC answer.
- **Ratings:** all rules are in `src/data/rating.ts`: 12 hours, 120 letters, and `score()` for "Highest rated" (every business starts with 5 pretend ratings of 3.5, only for the order). `src/scripts/orders.ts` remembers the orders on the phone (`localStorage` "orders"), with another random number (ticket) for each business. `RateAsk.astro` asks, `RateForm.astro` is the form, `/rate/[code]` is the founder's link.
- Table `ratings` is private. A line starts at the order tap and gets its stars later. `src/server/ratings.ts` only writes, `src/server/ratings-admin.ts` is only for admin. Only `ratingsToLive()` copies the approved ones to `live_businesses`. Never connect a ticket with a visit number.
- The code of a rating link is in `rate_links`. It is secret: never on a public page (`test:website` checks it).
- "Next day" in the preview bar pretends that one day went by, so the website asks for the rating.
- "Sort by" is `sorts` and `sorted()` in `src/data/search.ts`. It never brings in a business that does not fit the search.
- **Checked by Halalpreneur:** the 6 points and "Not checked: …" are in `src/data/checks.ts`. Column `ticked` holds what MAS ticked. `saveAnswers()` and the photo functions take a point out when that part changes. `checked_on` = the last check (shown), `live_since` = the first day live (used for "newest"), so "Check it again" does not make a business new.
- **Order this:** words in `productMessage()` in `src/data/order.ts`, the city on the phone in `src/scripts/products.ts`. The city must stay the last line.
- The photo of a product is inside the `products` JSON (key `photo`). `slots` = the place 1 to 4 in the form, so a photo stays with its product.
- **Big photos:** every `<a data-big="words" href="…-big">` on a page with `<PhotoViewer />` joins the viewer.
- **Emails:** texts in `src/data/email.ts`, sending in `src/server/notify.ts`, the daily one in `src/server/daily.ts`. `src/worker.ts` starts it, the time (3:30 UTC = 9:00 in India) is in `cloudflare.config.ts`. Try it in the test website: `/cdn-cgi/local/scheduled`.
- **Counting:** `count()` in `src/scripts/visit.ts` → `/api/count` → table `events`. The visit number is new after 30 quiet minutes. A contact is saved without a visit number and with the day only, so nobody can connect the two. Keep it like this.
- `src/server/count.ts` only writes, `src/server/data.ts` only reads and is only for admin. The test checks this.
- The invite: other parts call `askInvite()` (`src/scripts/invite.ts`). `Invite.astro` itself decides if it may show (once in a visit, never for a member). One `<Invite />` on a page, not more.
- The member card is drawn by the phone: `src/scripts/draw-card.ts`. The colours are in `looks`.
- When the same contact joins again it gets a new number, and admin says "Same contact as no. …". The website never tells it, because then anyone could test who is a member.
- `npm run build` writes to `.cloudflare/output/`, not `dist/`. Run `npx astro preview stop` before building again.
- The Cloudflare settings file is `cloudflare.config.ts`. The new Astro adapter does not read `wrangler.jsonc`. Deploy command: `npm run deploy`.
- Public pages get businesses only from `src/server/live.ts`. It reads only `live_businesses`, and gives `null` when the database does not answer. Then the page shows `Sorry.astro` with status 503.
- Made-up businesses can't be live: `src` does not know them, the loader talks only to the test website, and a live build (`WORKERS_CI` or `LIVE=1`, `__TEST__` is false) refuses their send numbers.
- The preview takes the pages from the running test website, with 0, 1, 5, 11 businesses and with no database. The bar at the top switches. In a page script use `location.search`, `history.replaceState`, `localStorage`, `navigator.share`: the preview replaces them.
- **Speed:** Home and Explore send all live businesses to the phone. In my test 100 are fine, and one search in 150 takes a few milliseconds. At about 150 businesses change Explore so that the server searches and sends one page at a time, because the free plan allows 10 ms for a page.
- The colour of a label comes from the name of the business (`labelColour`), shape and drawing from the category. The founder form shows the same.
- `supports` has one line for each browser. The count is also in `live_businesses.supports`, so a page does not have to count.
- The founder's number (HP-…) is not public. That is why photo addresses are `/photo/<slug>/<name>-small`, without the number.
- MAS's details are read from `my-content/my-details.txt` when we build. Empty = hidden.
- `global.css` is inside `@layer shared`, so `home.css` and `pages.css` always win.
- `npm audit` warns about `svgo` inside Astro. It is a build tool, not on the website. Do not use `--force`.
- All rules of the founder form are in `src/data/listing.ts`. The phone and the server use the same file. Change limits, choices and error texts only there.
- Photos are in KV under `HP-XXXXXX/<random>-big` and `-small`. The database keeps the name without the ending. `/admin/photo/...` shows them only to MAS, `/photo/...` to everyone when the business is live.
- `/test/email` shows all 4 emails. It exists only in test builds, never live.
- Secret settings are named in `cloudflare.config.ts` only when `.dev.vars` exists. If we name a secret there and it is empty, Cloudflare refuses to publish. Live, MAS must add each one as type **Secret** in the dashboard. Type "Text" is deleted at the next publish.
- **Tables:** `src/server/tables.ts` runs the files in `migrations/` that the database does not have yet, at the first visit. It keeps the list in `d1_migrations`, like Cloudflare's own tool. One new file is enough, nobody has to run anything. Keep one publish under 40 commands (free plan: 50 for one visit).
- **No scripts inside the HTML** on any page (Content-Security-Policy in `src/data/safety.ts`, the same rules in `public/_headers`). Astro puts them in files by itself (`assetsInlineLimit` in `astro.config.mjs`).
- **Link previews** need the full address, so every public page is made by the server (`prerender = false`). It comes from `SITE_URL`, or from the address of the visit when that is empty. A new page must also be added in `src/pages/sitemap.xml.ts`.
- **Pages made by the server must be in `runWorkerFirst` in `cloudflare.config.ts`.** If not, browsers get the 404 page (curl does not show this).
- Every file in `src/pages/admin` must first ask `isMas()` or `stopStrangers()`. `test:admin` finds all files there by itself and tries to open them as a stranger.
- Only `copyToLive()` in `src/server/businesses.ts` puts answers into `live_businesses`. Every change runs it, so the public copy exists only while the status is "approved". A new public column must be added in `publicColumns` there.
- The admin login is a signed cookie for 7 days. A new `ADMIN_KEY` logs out every device. The test key is made by `scripts/test-settings.mjs` in `.dev.vars`.
- Admin pages allow no script inside the HTML (Content-Security-Policy). Put scripts in a file, like `src/scripts/admin.ts`.
