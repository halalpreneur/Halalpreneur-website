# 💻 Halalpreneur Website: Code Prompts

🗓️ **28 December 2026** · 🎯 Goal: **the full website code, saved in GitHub** · 💰 **₹0** · 📱 **Only your phone needed**

> 📌 This file has only the plan and the Claude Code prompts. What **you** do by hand, and all the setup for later, is in the other file: **Your Work**.

---

## 🧭 1. What changed

| Before | Now |
| --- | --- |
| 🔑 Everyone logs in | **No login** for visitors |
| 📝 Google Form | A form **inside your website**, same easy steps |
| 🔔 You check a Sheet | You get an **email** when a founder sends the form |
| 🗄️ Supabase + Cloudflare + Gmail setup | **Only Cloudflare**, and only later |
| 🌐 Go online first | **Code first**, online later |

---

## 📊 2. How you will know who is ready to log in

You don't need to guess. The website counts it for you:

```
100 people visit
   ↓  how many tap "What are you looking for?"     → who likes what
   ↓  how many see the invite
   ↓  how many open it
   ↓  how many leave a contact                     → who is ready
   ↓  WhatsApp or email?                           → which login to build
```

- **Interests need no name.** One tap on "Food" or "Clothing" is saved with the city.
- **The contact is optional.** People choose WhatsApp or email, and get a numbered member card as a thank you.
- 🎯 **My suggestion:** build login when **200 people** have left a contact, and at least **5 of every 100** who saw the invite did it. This is a starting line, not a rule.

---

## 🗓️ 3. The order

The most useful parts come first. So if your limit ends, you still have something that works.

| # | Prompt | You have at the end |
| --- | --- | --- |
| 1️⃣ | Start + Home | Your design as a real website |
| 2️⃣ | Other pages + Muslim focus | All public pages |
| 3️⃣ | Founder form + notification | ⭐ Founders can send their business |
| 4️⃣ | Admin page | ⭐ You approve and edit |
| 5️⃣ | Real data on the website | ⭐ Approved businesses appear |
| 6️⃣ | Interests + contacts + counting | You know what people want |
| 7️⃣ | Final check | Ready to go online later |

---

## ▶️ 4. How to run them from your phone

1. Open the Claude app → **Code** tab. Choose the repo **halalpreneur-website** and the branch **main**.
2. Paste **one prompt** and send it. You can close the app, because it keeps working.
3. When it finishes, look at the **screenshots** and do the ✅ check.
4. Happy? Open the **pull request** and tap **Merge**. ("Merge" means: add this work to the main website code.)
5. Start a **new session** for the next prompt.

⚠️ **Always merge before the next prompt.** A new session starts from `main`, so it cannot see work that is not merged.

**⏳ If your limit ends in the middle,** go back to the same session after the reset and send:

```text
My limit ended in the middle. Check what is finished and what is not, then complete the rest.
```

---

## 🚀 5. The prompts

### 1️⃣ Start the project and build Home

```text
Read CLAUDE.md fully before you start. It explains my website and how to work with me. I have only my phone.

Set up the Astro project in this repo, ready for Cloudflare Workers. I have no Cloudflare account yet and I don't need it today.

My finished design is design/Halalpreneur_Website.html. Build the shared header, the footer and the Home page so they look the same as my design, on a phone and on a laptop. Use the made-up businesses from the design. Compare your page with my design side by side and fix the differences.

Send me screenshots of Home at phone size and laptop size. Explain the folders in simple English. Then commit, push and make a pull request for me to merge.
```
✅ **Check:** the screenshots look like your design. 🎓 **Learn:** what a component is.

---

### 2️⃣ The other pages and the Muslim focus

```text
/impeccable Read CLAUDE.md and PROGRESS.md first. Keep my matchbox design. This is not a redesign.

1. Bring the Muslim focus from CLAUDE.md into the website: the main line, the words, the reminder, Ummah in numbers and the "I support this" button. Think like a top designer about where each one should go, so a Muslim visitor feels "this is ours" in the first 5 seconds.
2. Build Explore, the business page, For founders, For investors, About, Privacy, Terms and the 404 page. One template should make the page for every business.
3. Make Home and Explore look good and honest when there are 0, 1 or 5 businesses.

Take my own words and links from the my-content folder. At the end check every link, and send me screenshots of every page at phone size.

At the end commit, push and make a pull request.
```
✅ **Check:** read the words in the screenshots. Do they feel right to you? 🎓 **Learn:** one template, many pages.

---

### 3️⃣ The founder form and the notification ⭐

```text
Read CLAUDE.md and PROGRESS.md first. Build the founder form inside my website, as easy as a Google Form, in my matchbox design.

1. Make the database with all the tables in CLAUDE.md. It must run inside your session without any account.
2. Build the form in short steps with a progress bar, easy words and examples. It saves by itself on the founder's phone while they type, shrinks the photos before upload, and shows a live preview of their page.
3. When they send it, save everything with the status "new" and show the thank-you page.
4. Send me the notification email. I have no email key yet, so send me a screenshot of how the email will look. It should start working by itself when I add the key later.
5. Add the spam protection.

Then test it like a real founder on phone size: a full form with photos, a form with missing answers, very long text and a wrong file. Fix what breaks.

At the end send me screenshots, then commit, push and make a pull request.
```
✅ **Check:** look at the screenshot of each form step and the email. Would a beginner founder understand every question? 🎓 **Learn:** why a form is checked twice, on the phone and on the server.

---

### 4️⃣ Your admin page ⭐

```text
Read CLAUDE.md and PROGRESS.md first. Build my private admin page. I will use it mostly on my phone, for about 15 minutes at a time.

1. A safe login only for me, as described in CLAUDE.md. Make a test key by yourself for testing.
2. New businesses first: see all answers and photos, open their links, then Approve, Needs a fix or Reject. I can also edit any answer, feature, remove, and write private notes.
3. Put a short checklist next to the buttons: real photos, working links, honest prices, working order number, nothing haram, no investment or "fixed return" offers.
4. Ready WhatsApp messages to the founder: your page is live, something needs a fix, sorry not this time.
5. A download button for all businesses as a CSV file that is safe to open in Excel.

Prove with a test that nobody can open or use admin without the login.

At the end send me screenshots, then commit, push and make a pull request.
```
✅ **Check:** the screenshots show approve and edit, and the test says that without login only a login box appears. 🎓 **Learn:** hiding a page is not enough, the server must also say no.

---

### 5️⃣ Real data on the website ⭐

```text
Read CLAUDE.md and PROGRESS.md first. Now make the whole website read from the database.

1. Home, Explore, search and the business pages show a business as soon as I approve it, and hide it when I remove it.
2. The support button works once per browser, with the real count.
3. The order button, share, report and the investor request work.
4. Move the made-up businesses into a test file that can be loaded or removed with one command. They must never appear online.
5. If the database does not answer, show a kind message, not a broken page.

Check that no private answer is anywhere in the public pages, also not in the page source.

At the end send me screenshots, then commit, push and make a pull request.
```
✅ **Check:** the screenshots show a business before and after approval. 🎓 **Learn:** the difference between a page and its data.

---

### 6️⃣ Know what people want, without login

```text
Read CLAUDE.md and PROGRESS.md first. Build the part "Learning about people without login".

1. "What are you looking for?" with one-tap categories and city.
2. The optional invite where people can leave a WhatsApp number or an email. Think like a top designer: it must feel like a warm invitation, not an annoying popup.
3. The member card in my matchbox design, so beautiful that people want to share it on their Instagram Story. They can save it as a picture.
4. A Data page in admin: what people are looking for, in which cities, searches that found nothing, page opens and order taps for each business, all contacts with a CSV download, and the steps that show me how many people are ready to give their WhatsApp number or email.

Put made-up test numbers in the local database so I can see how the Data page looks, and keep them only in the test file.

At the end send me screenshots, then commit, push and make a pull request.
```
✅ **Check:** look at the invite, the member card and the Data page in the screenshots. 🎓 **Learn:** what a funnel is (how many people reach each step).

---

### 7️⃣ Final check, ready to go online

```text
/impeccable audit my whole website on a phone and a laptop. Read CLAUDE.md and PROGRESS.md first and keep my matchbox design. Fix what you find and polish it.

Then check it like a strict tester and a strict security expert:
1. Do every job once: search, order, support, send the founder form, approve, edit, remove, leave a contact, investor request, report.
2. Look for private numbers, emails and keys in the public pages, the code and the git history.
3. Add link previews for WhatsApp and Instagram, a sitemap, and simple steps to install the website on a phone like an app.
4. Make the final live build and check that it works without the made-up businesses.
5. Check that Cloudflare can build and publish it straight from this GitHub repo.

At the end update PROGRESS.md with a short list of the settings I must add when I go online. Tell me in simple English: passed, fixed, and what is still a risk.

At the end send me screenshots, then commit, push and make a pull request.
```
✅ **Check:** the report shows everything passed. 🎉 **Your code is ready.** Merge it. Open **Your Work → Part B** when you want to go online.

---

## 🆘 6. Help prompts

**Something broke**
```text
This happened when I did ___. Here is the full error: ___
Tell me in simple words what it means. Find the real reason, fix it and test it again.
```

**I don't like the last change**
```text
Take the project back to how it was before the last pull request. Tell me first what I will lose. Then make a pull request.
```

---

## 🌱 7. Later ideas

- 🔑 **Login**, when the numbers say people are ready
- 💼 **Jobs** from approved businesses (your idea from 2 December)
- 🌐 **Your own domain**
- 🏙️ **City pages**, like "Muslim home bakers in Hyderabad"

---

## ⚠️ 8. Risks, in short

- 🔒 You will hold people's private numbers. Prompts 4, 5 and 7 test that nobody else can see them. Never share the CSV files.
- 🧪 Contacts are not checked by a code, so a few will be fake.
- 🕵️ Check every listing yourself before you approve it.
- ☪️ Every page says you do not certify halal status.
- 📜 The permission ticks and the Privacy page are there from day one. This is not legal advice.
