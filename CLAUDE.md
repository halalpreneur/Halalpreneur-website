# 🕌 Halalpreneur website: project brief for Claude Code

Read this file before every task. It holds the decisions already made and how to work with me.

_Version 20, 1 January 2027. The bazaar (Ramadan and Eid). Muslim-focused. **No login for visitors in version 1.** The founder form is built inside the website, and I get an email when someone fills it. Code first in GitHub, setup and going online later._

## 🤝 How to work with me

- I am MAS, creator of Halalpreneur (Instagram @halal_preneur1, about 60k followers). I am not a web developer, and English is not my first language.
- Explain in simple English. Explain a hard word the first time you use it.
- I want to understand the code, not just copy it. Keep it simple, with short comments where something is not obvious.
- After each task tell me shortly: what you did, how I check it, and one thing to learn from it.
- My Claude usage is limited. Do not read big files again and again, and do not write long reports.
- Spend no money. If something needs a card or a paid plan, stop and tell me.
- Never ask me to paste a password or a secret key in this chat.
- Keep a short `PROGRESS.md`: what is done, what is next, what is broken. Read it when a new session starts.
- Keep a file `REMAINING.md`: everything that is still left for me to do or decide, like empty details, missing photos or accounts. **Whenever you notice something that remains, add it there in the same task**, in simple English, with where I fill it in. Do not stop your work for it. Tick it when it is done. I will do them at the end.
- Commit and push after every finished part, so nothing is lost if my limit ends.

## 📱 I have no laptop (very important)

- I work only from my phone. Claude Code runs in the cloud and the code lives in this GitHub repo.
- I **cannot** open `localhost`, use a terminal or edit files on a computer. Never give me steps that need those.
- Screenshots may not open in my phone app. So show me your work with the **preview link** (below). Still take screenshots at 390 px and 1280 px for your own checking.
- Every cloud session starts fresh from the `main` branch. So at the end of every task: commit, push, and give me a pull request with a simple title. It must be merged before the next task. When I say "merge it", merge it for me. If you are not allowed to, give me the link and tell me what to tap.
- Files that are not in git disappear after a session. So everything needed to start again (install, make the test database, load the made-up businesses) must work with **one command**, written in `PROGRESS.md`.

### 👀 The preview link (do this at the end of every task)

- Publish the website as **one private artifact** (a page on claude.ai that only I can open). I must be able to tap through all finished pages in it, like the real website.
- Make it with a small script that packs the built pages, fonts and photos into one HTML file. Do not write a second website by hand, because that wastes my limit and will not match.
- Always use the **same link**. Write it in `PROGRESS.md`, and update that artifact in the next session.
- Use only made-up businesses and made-up people in it. Forms and buttons can pretend to send. Tell me what is pretend.
- If you cannot publish an artifact, tell me and suggest another way to see it on my phone.

### 🔓 The GitHub repo is public for now

I will make it private later. Until then be extra careful: no keys, no private numbers and no real founder answers in the code, commits or pull requests.

## 💻 Two modes

- **Test mode (now):** the full website must work inside your cloud session with **no account, no key and no outside service**. Use Cloudflare's local database and local storage, with made-up businesses. Make test keys by yourself.
- **Live mode (later):** Cloudflare builds and publishes from this GitHub repo when `main` changes. I only add settings in the Cloudflare dashboard on my phone. Nothing in the code should need rewriting.
- When a setting is missing in test mode, do not break. For example, save the notification email as a preview instead of sending it.
- In live mode, made-up businesses must never appear.

## 🎯 What we are building

**The ummah's home for Muslim businesses.** People come because it feels like their own: when they buy from a Muslim founder, or list their own business, they lift the ummah.

| Person | Their one job | What the site gives |
| --- | --- | --- |
| Customer | Find a Muslim business near me and order | Search, photos, prices, one order button, and "Ask the ummah" when they can't find it |
| Founder | Get customers and trust | Fills one form, gets a free page that works like a small website, and a private page with a secret link |
| Supporter | Be part of it | Supports businesses, picks what they like, can leave a contact and get a member card |
| Investor | Meet good founders early | A private introduction through me |
| Me (admin) | Check listings and see what the ummah wants | One private admin page |

Most visitors come from **Instagram on phones**. Every page must also look good on a laptop. Website language: simple, professional English.

## 💚 The Muslim focus

- **Main line:** "Buy from the ummah. Build the ummah."
- **Line under it:** "Find Muslim founders in your city and order from them directly."
- **Tone:** proud, warm, hopeful. Never guilt, never against any other community, no politics.
- **"We" and "I":** the website says "we". It says "I" only next to my photo (and in what a visitor or founder says, like "I know a good shop"). Every button says exactly what happens.
- **What motivates people:** one heart ("Save and support") with a real count, a numbered member card they can share on their Story, "Ummah in numbers" with real counts, and one short reminder.
- Show "Ummah in numbers" only when there are at least 5 businesses. Never invent a number.
- **Look:** still the matchbox design. No mosque shapes, domes, crescents or green-and-gold patterns. An early version looked like a mosque website and I rejected it. The Muslim feeling comes from the words, the people and the numbers.

### Reminders (use only these, never write new Quran or hadith text yourself)

These give the meaning in simple words. Show the reference with each one.

1. After the prayer, go out and look for Allah's bounty. (Quran 62:10)
2. Help one another in goodness and taqwa. (Quran 5:2)
3. No food is better than what a person earns with their own hands. (Sahih al-Bukhari 2072)
4. Allah helps a person for as long as that person helps his brother. (Sahih Muslim 2699)

## 🗂️ Pages

| Page | Address | What it holds |
| --- | --- | --- |
| Home | / | About 5 phone screens, real shops on the first one. **With fewer than 10 live businesses Home speaks to founders first:** "Be one of the first 50", one lit match for each live business, then the shops. It changes by itself at 10. **From 10 on:** the search bar ("What do you need?" and "City"), the main line, 4 shops, "See all shops", categories, "Why you can trust this" with my photo and the numbers, list your business. Must look good and honest with 0, 1 or 5 businesses |
| Explore | /explore | The same search bar, and categories. **Small labels, two in a row on a phone,** always in the same order: city, photo, name, stars, price, one line, why it is shown. One featured shop has the big label, only while nobody asked for something. Results in this order: in their city, delivers there or works online, close matches. Never a dead end. "What should we add next?" (tap a category) is here, at the end. The address keeps the search, like `/explore?q=cake&city=Hyderabad` |
| Ask the ummah | /ask | What they need, city, date and budget if they like, name and WhatsApp number (private). No login. Linked from Home, the search, Me, the top menu and the footer |
| The customer's private link | /ask/[code] | Where the request is, the answers with price and order button, close it, delete it |
| Google pages | /find/[page] | Like "Cakes in Hyderabad". Only when at least 3 live shops **in that city** fit. No empty pages |
| The bazaar | /bazaar | Ramadan and Eid, Eid al-Adha or a wedding season: stalls, "Until when can I order?", offers, extra for members, a Story picture. "Opens soon" before the day, closed after Eid |
| Reel links | /r/[code] | A short link for one reel, made in admin. It leads to one of our pages and counts for that reel |
| Saved | /saved | The shops with a heart, kept only on this phone |
| Me | /me | My member card, my saved shops, add to my phone, hear about new shops, list my business, I know a good shop, about, help |
| Business page | /b/[slug] | Photos (open big, with swipe and zoom), name, founder, order button, the box "Checked by Halalpreneur", products with photo, price and "Order this", the buying facts as short points, story, links, the heart "Save and support", share, report, similar businesses |
| Founder kit | /b/[slug]/kit | Made by the phone for every live business: Story picture, QR poster (A4), 8 parcel labels, badge "Find us on Halalpreneur", 6 colours |
| Add to my phone | /app | For the bio and the reels. Why, the steps with drawings for Android and iPhone, a QR code for a laptop. Inside Instagram first: "Open in Chrome / Safari", "Copy link" and one picture step |
| Hear about new shops | /news | Phone notifications. First the benefit, then city and wishes, and only after a tap the phone asks. iPhone: add the app first. Everybody else: my WhatsApp Channel (Instagram while the Channel link is empty) |
| The Friday Drop | /friday | The shops that opened together on the last Friday |
| I know a good shop | /suggest | Shop name, city, Instagram. Goes only to me in admin. Nothing is on the website before the owner says yes |
| Founder's private page | /my/[code] | The secret link I send on WhatsApp, no password. Where the listing is (we got it, we are checking it, needs a fix, live), honest numbers (this week and in total), one tip, founder kit, rating link, take a break, ask to delete |
| Change my page | /my/[code]/change | Change photos, products, prices and texts. The old page stays live until I tap "Approve the change". I see only what changed. The old address /list/more/[code] leads here |
| For founders | /list | What you get, a founder story, "Print your own label", what to keep ready, how it works, questions, rules, "Start your listing" |
| Founder form | /list/form | The form below |
| For investors | /investors | In the top menu only from 10 open founders (before that: footer and Me). What you can see, open founders with what they sell, the city and the filters stage and category, how an introduction works, what we never do, a short request form |
| Admin | /admin | Only for me |
| About, Privacy, Terms, 404 | /about, /privacy, /terms | My story, the people, Ummah in numbers, how we check, what we collect, the rules, a friendly not-found page |

### 📱 Like an app on a phone

- **A bar at the bottom:** Home, Search, List shop, Saved, Me. It never covers the order button. The founder form and the founder's private pages have no bar: one job at a time. On a laptop the menu is at the top.
- **One heart on every shop** saves it and supports it, without login. A second tap takes both back. Never two buttons for this. Our server knows only the count and a random number, not who it is.
- Ask people what they want **once on a page**, never more.
- **Installing:** we ask only after somebody saved a shop or came back from an order, never at once. After "Not now" 4 weeks quiet, then 12 weeks, and after 3 times never again. Inside the installed app there is no install button. Instagram can't install, so there we help people to the real browser, and their saved shops come along.
- **Notifications:** at most 2 in a week for one phone, only from 9 in the morning to 9 in the evening on its own clock, one tap to stop. The server keeps these rules, not me. Never ask for them on Home or with a pop-up: only on `/news`, after a tap.
- **Without internet** the shops people saved or saw in the last 30 days still open, always with the words "You are offline" and the day of the page. Never an old price without its day.
- Only the pages named in `src/app/service-worker.js` may stay on a phone. **Never** admin, the founder form, the founder's private pages (/my), rating links or `/api`.
- **A new version** reaches everybody by itself: pages always come fresh when there is internet.

## 📝 The founder form (inside the website, works like a Google Form)

Many founders are beginners filling this on a phone. Use short steps, easy words, examples and a progress bar. Save it by itself on their own phone while they type.

**The quick listing, 4 steps, about 2 minutes.** Only these are needed:

1. **Your business:** name, one line, category, city (we know the state from the city)
2. **One good photo:** at least 1, up to 5. One good and one bad example, and "Make it brighter". Product name and price are asked, but can stay empty
3. **Orders:** how people order (WhatsApp is chosen already), the public number or link, where they sell, can people buy now
4. **Check and send:** founder name and the 4 ticks

The order number on WhatsApp is also where I write to them. If they order another way, or want another number for me, the private WhatsApp number is asked.

**Everything else below is optional.** They add it in the form (step 4 shows "Add"), or any day later on their private page. It never shows a private answer, and can't change name, city, category or order number.

All answers:

- **You:** founder name*, WhatsApp number to reach you (private), email (private), founder photo
- **Business:** name*, one line* (90 letters), category*, city*, state or country, where you sell* (my city, across India, online, outside India), stage* (idea, building, launched), year started, about (600 letters), why I started (400 letters)
- **Selling:** up to 4 products with prices and a photo each, how customers order* (WhatsApp, website, app, Instagram, phone call), public order number or link*, the buying facts (delivery area, ready in, how to pay, returns; all can stay empty, no UPI ID), anything else people should know (200 letters), the words customers use to find them (200 letters, public), an offer for our visitors
- **Photos:** logo, 1* to 5 photos
- **Links:** Instagram, YouTube, website, LinkedIn, Facebook, app, marketplace, Google Maps, one other link
- **Growth:** what I am looking for, one thing I am proud of, open to investor introductions (yes or no, empty means no), monthly revenue range (private)
- **Ticks*:** "This is a Muslim-owned business." · "Halalpreneur may show my public answers and photos on its website, Instagram and YouTube. I can ask to remove them at any time." · "My answers and photos are true and my own, and I will not ask the public for investment." · "I am 18 or older."

**Categories:** Food and drinks; Fashion and clothing; Beauty and personal care; Health and fitness; Education; Tech and apps; Services; Travel; Gifts and home; Retail and e-commerce; Media and content; Social impact; Other.

**We do not list:** alcohol, pork, gambling, interest-based loans, adult content, or "fixed return" schemes.

**After sending:** a thank-you page with a reference number, "I check every listing by hand", and how to ask for a change (they message me, and I edit it in admin).

## 🔑 The founder's private page

- One secret link for each founder: `/my/` and 24 random signs. No password. It is the same secret as the old "Add more" link.
- **It never** appears on a public page, in Google (`noindex`, no cache, no referrer), in our counts or in the CSV download. It never shows the income, the private number or email, or my notes.
- A change waits until I approve it. Admin shows only old and new. The founder can take it back.
- **Numbers:** people who saw the page, tapped order, saved, shared and scanned, for 7 days and in total, each explained in simple words. Real counts only. The founder's own taps on their phone are not counted.
- **Take a break:** works at once, with or without a day when it opens again. The page stays and says "Taking a break", without order buttons, and the shop is out of Home and the search.
- **Delete:** the founder asks. The page takes no orders at once, I get an email, and only I delete for ever. The founder can take it back until then.
- In admin I send the link again, or **make a new link**: the old one stops at once.
- Keep `npm run test:founder` passing: it attacks the page like somebody who has another founder's link.

## 🏮 The bazaar (festival market)

- **MAS decides:** the season, the opening day, the first day of Ramadan and the Eid day are set in Admin → Bazaar, because of the moon, with a switch on/off. Off = no trace of it on the website.
- **It runs by itself:** before the opening day `/bazaar` says "opens soon", after the Eid day it is closed. Home and Explore show a band only while it is coming or open.
- **Founders join with one tap** on their private page. The last order day is proposed (a week before Eid), they can change it. It is never on or after Eid (a wedding season: never after its last day). Offer and extra for members are optional.
- **Words wait:** the offer and the member extra show only after MAS says yes. Dates and the stall count at once. No numbers or links in them.
- **Customers** see on every shop until when to order. The ready message asks if it arrives before Eid.
- **Members:** the extra is shown to everyone. With a card on the phone, the member number goes into the order message.
- **Story pictures:** one for the bazaar (`/bazaar`), one for each shop (its founder kit). Drawn by the phone.
- **A new season** = choose it in admin and set dates. A new kind of season = one new block in `src/data/bazaar.ts`.
- Decoration: little paper flags and matchbox labels. Never crescents, domes or lanterns-on-mosques.
- Real shops and real numbers only. "N shops have joined" only from 5.
- Keep `npm run test:bazaar` passing.

## 🙋 Ask the ummah (so orders come also with few shops)

- A customer writes what they need. **Nothing shows to anyone until I approve it in admin.** I can take private things out of the words first.
- Admin suggests the founders who fit (same search as Explore), with the reason, and a ready WhatsApp message to each one with their private page link. Only the founders I tick can see and answer the request, on their private page.
- **The customer's name and number are never public and founders never see them.** Founders see only what, city, date and budget.
- An answer is a price and a few words. No numbers or links in it. The customer orders with the founder's own order button, and the founder is paid directly.
- A request closes by itself after its date (without a date after 30 days). 30 days later it is deleted with the name, number and answers. The customer can close or delete it at any time.
- Spam and not allowed: trap field, minimum time, Turnstile, 3 open requests for one number, 40 new a day for everybody, and the things we do not list are refused (`src/data/ask.ts`).
- Keep `npm run test:asks` passing.

## 🔎 Google and reels

- Google pages are made by `src/data/topics.ts`. A shop counts only with words the founder wrote, or its category. Never invent a shop, price or rating.
- Business pages and Google pages give Google facts (structured data, `src/data/google.ts`): only what stands on the page. Ratings only when there are approved ones. No private number.
- A reel link counts visits, order taps and requests **in the same visit**, with the random visit number only.

## 🔔 Notification to me

- When a founder sends the form, I get **one email**: business name, category, city, and a button to open it in admin. Do not put private numbers or answers in the email.
- **At once** I also get an email for a **report**, for an **investor request**, for a **customer request** (category and city only) and when a founder **asks to delete** the page.
- **Once a day** (9 in the morning, India) I get one short email with everything that waits: new businesses, changes from founders, delete requests, customer requests and new answers, good shops to invite, ratings, reports, investor requests. Nothing waits = no email.
- None of these emails holds private answers, names of visitors or their words. After 20 reports or investor requests in one day the daily email tells the rest, so a robot can't use up the free emails.
- Send it with **Resend**, free plan, from `onboarding@resend.dev` to my own email. Without my own domain it can send only to me, and that is enough.
- Save the form first, then send the email. If the email fails, the form must still be safe and marked "new" in admin.

## 📊 Learning about people without login

1. **"What should we add next?"** at the end of Explore (and "What are you looking for?" on Home while there is no business). People tap categories and their city. When a search finds nothing, **"Tell us what you need"** is one tap, with their own words already filled in. No name, no contact. One tap must be enough.
2. **The invite**, after they tap, support a business or search: "Want to know when we add this in your city?" They can leave a **WhatsApp number or an email, whichever they like**, with name and city. It is optional and easy to close. Show it at most once per visit.
3. **Reward:** they get a member card with a real number ("Ummah member no. 27"). The first 500 are "Founding members". They can save it as a 1080 x 1920 Story picture.
4. **Ticks for the invite:** "Send me updates" and "I am 18 or older and I agree to the Privacy page."

**Count these steps, so I know if people are ready for login:** visitors → invite seen → invite opened → contact given → gave WhatsApp / gave email. Show them in admin as numbers and percentages.

Also count page opens, order taps, shares, the steps of "Add to my phone", and what people searched for, above all **searches that found nothing**.

To count people, use a random visit number in the browser. Never connect it to a person's contact. No IP address, no tracking cookies, no advertising tools.

## ⚙️ How it works

- **Astro** website on **Cloudflare Workers**, free plan. Use the current versions and check the official docs, because these tools change.
- **Database:** Cloudflare **D1**. Free plan: 500 MB for one database.
- **Photos:** Cloudflare **Workers KV**. Free plan: 1 GB, 1,000 saves and 100,000 reads a day. Do not use R2, because it asks for a card.
- Shrink every photo in the browser before upload: one big version (1200 px, about 200 KB) and one small version (480 px, about 40 KB). This also removes hidden location data. Accept only JPG, PNG and WebP, and check again on the server. Let the browser keep photos for a long time.
- Keep it light: plain CSS, very little JavaScript, no big libraries. The free plan allows only 10 ms of computing time per page and 100,000 requests a day.
- Everything goes through our own server code. The browser never talks to the database directly.
- **Settings:** `SITE_URL`, `NOTIFY_EMAIL`, `RESEND_API_KEY`, `ADMIN_KEY`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `PUSH_KEY` (for notifications, made on my phone in Admin → News; without it `/news` says “come soon”). In test mode they live in `.dev.vars`. Make a `.dev.vars.example` that shows only the names.

### Tables

| Table | Holds |
| --- | --- |
| `businesses` | Everything a founder sent, with status: new, approved, needs a fix, rejected, removed |
| `live_businesses` | A copy of **only the public answers**, written when I approve |
| `interests` | Categories and city people tapped, no name |
| `needs` | What people asked for in "Tell us what you need", no name |
| `word_links` | Search words that I connected to a business or category in admin |
| `contacts` | Name, city, WhatsApp or email, ticks, member number |
| `supports` | Which browser supported which business, once each |
| `events` | The counts above, and scans of a founder's QR code |
| `additions` | A change from a founder's private page (answers, new photos, photos to take away), until I say yes or no |
| `shop_tips`, `tip_tickets` | "I know a good shop", and a random ticket so the phone of the helper can see that the shop is live |
| `phones` | Phones with notifications on: secret address, city, wishes, clock, the last two times we wrote. No name. Deleted when they stop or no longer answer |
| `news` | The notifications I sent |
| `asks`, `ask_matches`, `ask_answers` | Customer requests (private), the founders I chose, their answers |
| `bazaars`, `bazaar_shops` | Each round of the bazaar with its dates; the shops in it, their last order day, offers (shown and waiting) |
| `reels` | Short links for reels. `events.reel` says which reel brought the visit |
| `intro_requests`, `reports`, `admin_notes` | Investor requests, reports, my private notes |

**The guard:** public pages read only `live_businesses`. Only the approve action writes there, and it copies public answers one by one. A private answer can never appear by mistake.

### Admin

- One login, only for me: a long secret admin key kept in settings, at least 32 letters. After login use a safe cookie that lasts 7 days. Stop repeated wrong tries.
- Anyone else who opens /admin sees only a plain login box. Every admin action checks the login again on the server.

### News and the Friday Drop (in admin)

- **News:** I write a title and one line, choose city and category, see how many phones get it and how it looks, can try it on my own phone, then send. We send directly to Google, Apple, Mozilla and Microsoft, with no other company in between, in groups of 12 (free plan: 10 ms). The clock of the server sends one group a minute, and faster while I look at the page.
- **Friday Drop:** "Approve for Friday" checks a shop, but nobody sees it. On Friday I open all of them with one button and one notification. If I change something after my check, that shop waits until I check it again.

### Spam

- A hidden trap field, a minimum time before sending, limits on length and photo size, and **Cloudflare Turnstile** (a free "are you human" check) in live mode.

## 🛒 Order button

- WhatsApp: `https://wa.me/<digits with country code>?text=` + "Assalamu alaikum, I found [business] on Halalpreneur. I would like to order…". Label "Order on WhatsApp", colour `#0B6B3A`, white text.
- **"Order this"** at every product. The message already says the product, the price and the city of the customer. The city stays on their phone, we do not get it. For Instagram the message is copied, for a phone call the page says to tell the product.
- Phone: `tel:` link, "Call to order". Others open the founder's link: "Order on their website", "Get the app", "Message on Instagram".
- Under it: "You pay the business directly."
- Show only links that start with `https://`. Open them in a new tab with `rel="noopener noreferrer"`.

## 🎨 Design

**The finished design is `design/Halalpreneur_Website.html`. Copy it closely:** layout, colours, shapes, logo and behaviour. New parts (the form, the invite, the member card, admin) must look like the same family. Where its words differ from this file, this file wins.

The fonts are in `design/fonts/` and the photos in `design/photos/`, already taken out of the page.

- **Idea:** every business gets its own printed label, like old Indian matchboxes: flat colour, a double line inside, a picture in a shaped window, the name in fat letters.
- **Colours:** green `#117A50` (page), clay `#C2431C`, coin yellow `#FFC72E`, violet `#4A3A9C`, pink `#F6A5B4`, cream `#FFF3DC`, deep green `#0B4A32`, footer `#0B2D1E`, maroon ink `#4A0D1A` (text).
- **Fonts:** Rozha One for headings and names, Anek Latin for the rest. Keep them inside the project.
- **Logo (final, always use this one):** an H that is also a person jumping with arms up. Colours, letters, files and rules are in `docs/LOGO.md`. It replaces the matchsticks logo in the design file. The name next to it is in Anek Latin ExtraBold.
- **Never:** cartoon people, gradients, shadows, emoji on the site, small labels above headings.
- Touch areas at least 44px, readable contrast, visible keyboard focus, and no movement for people who turn motion off.

## 🛡️ Safety rules (never break these)

- The only phone number on the public site is the order number the founder chose to share.
- Never put private numbers, emails, revenue, notes or contacts in public pages, the code, logs or git.
- `.dev.vars` and the local database stay out of git.
- No payments, no investment offers and no amounts to raise on the site.
- Never ask a visitor or customer for their religion. Anyone may browse, buy and support.
- Every business page has the box **"Checked by Halalpreneur"** with the date and only the points I really ticked in admin. Under it: "Not checked: halal certificate, quality and payments." Use these same words everywhere (they live in `src/data/checks.ts`). Never say "verified" or "certified".
- When a price, link, order number or photo changes, that point leaves the box until I check it again in admin.

## ✍️ My words (in `my-content/my-details.txt`)

About me text, YouTube link, Purevesting link, WhatsApp Channel link and contact email. My photo is in `my-content/`. If one is missing, hide that part and continue. Never invent it.
