# 🚀 Halalpreneur Website: Final Prompts

📱 **Only your phone** · 💰 **₹0** · 📦 Your brief and design are **already in GitHub**

---

## 📍 1. Where to paste

| When | Where |
| --- | --- |
| ▶️ Starting a **new step** (1 to 7) | **New chat** in the Code tab |
| ✏️ You want a **change** in that step | **Same chat** |
| 🐞 Something **broke** in that step | **Same chat** |
| ⏳ Your **limit ended** in the middle | **Same chat**, after the limit resets |

**Easy rule: one step = one chat.**

### How to open a new chat

1. Open the **Claude app** → tap **Code**.
2. Start a **new session**.
3. Choose the repo **Halalpreneur-website** and the branch **main**.
4. If it asks for a mode, choose **Auto**, so it does not stop to ask you every time.
5. Paste the prompt and send. You can close the app. It keeps working.

⚠️ Paste in the **Code** tab, not in a normal Claude chat.

---

## 👀 2. How you will see the website

At the end of every step Claude Code gives you a **preview link**. Tap it and the website opens on your phone.

- 🔒 It is private. Only you can open it.
- 👆 You can tap through the pages, like a real website.
- 🔁 It stays the same link, and each step updates it.
- 🎭 The businesses are made up, and the forms only pretend to send. That is normal for now.

🌐 Want a **real website link** that you can also send to friends? See **section 5**. It is optional, and best after Step 3.

---

## 🔁 3. Do this for every step

1. 📋 **New chat** → paste the prompt.
2. 👀 Open the **preview link** and look at it.
3. ✏️ Not happy? Say what to change, in the **same chat**.
4. ✅ Happy? Send this in the **same chat**:

```text
Looks good. Merge it into main.
```

5. ➡️ Start the next step in a **new chat**.

**Merge** means: add this work to the main website code. If Claude Code says it can't merge, open the pull request link and tap **Merge pull request → Confirm merge**.

⚠️ **Always merge before the next step.** A new chat can't see work that is not merged.

---

## 💬 4. The 7 prompts

### 1️⃣ Start + Home page

📍 **New chat**

```text
Read CLAUDE.md fully before you start. It explains my website and how to work with me. I have only my phone.

Set up the Astro project in this repo, ready for Cloudflare Workers. I have no Cloudflare account yet and I don't need it today.

My finished design is design/Halalpreneur_Website.html. Build the shared header, the footer and the Home page so they look the same as my design, on a phone and on a laptop. Use the made-up businesses from the design. Compare your page with my design side by side and fix the differences.

Explain the folders in simple English. At the end commit, push, make a pull request, and give me the preview link.
```

✅ **Check:** does it look like your design?
🎓 **Learn:** what a component is.

---

### 2️⃣ Other pages + Muslim focus

📍 **New chat** · ✍️ Fill in your details first. Leave a line empty if you don't have it. You can attach your photo too.

```text
Read CLAUDE.md and PROGRESS.md first. Use the Impeccable skill if you have it. Keep my matchbox design. This is not a redesign.

My details, save them in the my-content folder:
- About me:
- YouTube link:
- Purevesting link:
- WhatsApp Channel link:
- Contact email for the website:

1. Bring the Muslim focus from CLAUDE.md into the website: the main line, the words, the reminder, Ummah in numbers and the "I support this" button. Think like a top designer about where each one should go, so a Muslim visitor feels "this is ours" in the first 5 seconds.
2. Build Explore, the business page, For founders, For investors, About, Privacy, Terms and the 404 page. One template should make the page for every business.
3. Make Home and Explore look good and honest when there are 0, 1 or 5 businesses.

Check every link. At the end commit, push, make a pull request, and update my preview link.
```

✅ **Check:** read the words. Do they feel right to you?
🎓 **Learn:** one template can make many pages.

---

### 3️⃣ Founder form + email to you ⭐

📍 **New chat**

```text
Read CLAUDE.md and PROGRESS.md first. Build the founder form inside my website, as easy as a Google Form, in my matchbox design.

1. Make the database with all the tables in CLAUDE.md. It must run inside your session without any account.
2. Build the form in short steps with a progress bar, easy words and examples. It saves by itself on the founder's phone while they type, shrinks the photos before upload, and shows a live preview of their page.
3. When they send it, save everything with the status "new" and show the thank-you page.
4. Send me the notification email. I have no email key yet, so show me in the preview link how the email will look. It should start working by itself when I add the key later.
5. Add the spam protection.

Then test it like a real founder on phone size: a full form with photos, a form with missing answers, very long text and a wrong file. Fix what breaks.

At the end commit, push, make a pull request, and update my preview link.
```

✅ **Check:** fill the form in the preview. Would a beginner founder understand every question?
🎓 **Learn:** why a form is checked twice, on the phone and on the server.

---

### 4️⃣ Your admin page ⭐

📍 **New chat**

```text
Read CLAUDE.md and PROGRESS.md first. Build my private admin page. I will use it mostly on my phone, for about 15 minutes at a time.

1. A safe login only for me, as described in CLAUDE.md. Make a test key by yourself for testing.
2. New businesses first: see all answers and photos, open their links, then Approve, Needs a fix or Reject. I can also edit any answer, feature, remove, and write private notes.
3. Put a short checklist next to the buttons: real photos, working links, honest prices, working order number, nothing haram, no investment or "fixed return" offers.
4. Ready WhatsApp messages to the founder: your page is live, something needs a fix, sorry not this time.
5. A download button for all businesses as a CSV file that is safe to open in Excel.

Prove with a test that nobody can open or use admin without the login.

At the end commit, push, make a pull request, and update my preview link. Show me admin there with made-up founders only.
```

✅ **Check:** can you approve and edit easily with one thumb?
🎓 **Learn:** hiding a page is not enough. The server must also say no.

---

### 5️⃣ Real data on the website ⭐

📍 **New chat**

```text
Read CLAUDE.md and PROGRESS.md first. Now make the whole website read from the database.

1. Home, Explore, search and the business pages show a business as soon as I approve it, and hide it when I remove it.
2. The support button works once per browser, with the real count.
3. The order button, share, report and the investor request work.
4. Move the made-up businesses into a test file that can be loaded or removed with one command. They must never appear on the live website.
5. If the database does not answer, show a kind message, not a broken page.

Check that no private answer is anywhere in the public pages, also not in the page source.

At the end commit, push, make a pull request, and update my preview link.
```

✅ **Check:** ask it "Show me one business before and after I approve it."
🎓 **Learn:** the difference between a page and its data.

---

### 6️⃣ Know what people want, without login

📍 **New chat**

```text
Read CLAUDE.md and PROGRESS.md first. Build the part "Learning about people without login".

1. "What are you looking for?" with one-tap categories and city.
2. The optional invite where people can leave a WhatsApp number or an email. Think like a top designer: it must feel like a warm invitation, not an annoying popup.
3. The member card in my matchbox design, so beautiful that people want to share it on their Instagram Story. They can save it as a picture.
4. A Data page in admin: what people are looking for, in which cities, searches that found nothing, page opens and order taps for each business, all contacts with a CSV download, and the steps that show me how many people are ready to give their WhatsApp number or email.

Put made-up test numbers in the test file so I can see how the Data page looks.

At the end commit, push, make a pull request, and update my preview link.
```

✅ **Check:** would **you** share this member card on your Story?
🎓 **Learn:** what a funnel is (how many people reach each step).

---

### 7️⃣ Final check

📍 **New chat**

```text
Read CLAUDE.md and PROGRESS.md first. Use the Impeccable skill if you have it. Check my whole website on a phone and a laptop, keep my matchbox design, fix what you find and polish it.

Then check it like a strict tester and a strict security expert:
1. Do every job once: search, order, support, send the founder form, approve, edit, remove, leave a contact, investor request, report.
2. Look for private numbers, emails and keys in the public pages, the code and the git history.
3. Add link previews for WhatsApp and Instagram, a sitemap, and simple steps to install the website on a phone like an app.
4. Make the final live build and check that it works without the made-up businesses.
5. Check that Cloudflare can build and publish it straight from this GitHub repo.

Update PROGRESS.md with a short list of the settings I must add when I go online. Tell me in simple English: passed, fixed, and what is still a risk.

At the end commit, push, make a pull request, and update my preview link.
```

✅ **Check:** everything says passed.
🎉 **Your code is ready.** Next, open the file **Your Work → Part B** to go online.

---

## 🌐 5. Optional: a real website link after every step

The preview link is a demo. If you want the **real website**, where the form really sends, connect Cloudflare once. It is free, and takes about 10 to 15 minutes. After that, Cloudflare adds a **test website link** to every new pull request.

🕐 **Best time:** after Step 3 is merged, because then there is a form to test.

📍 **New chat**

```text
Read CLAUDE.md and PROGRESS.md first. I want a real test website link for every pull request, using Cloudflare Workers Builds and Worker Previews, on the free plan. I have only my phone.

Prepare the code for it. The test website needs its own test database and photo storage, separate from the live website. Google must not list it.

Then tell me step by step, in simple English, what to tap in the Cloudflare dashboard and what to write in every box. Never ask me to paste a key here.
```

If a website asks for a **card**, stop.

---

## 🆘 6. Help prompts (paste in the same chat)

**⏳ My limit ended in the middle**

```text
My limit ended in the middle. Check what is finished and what is not, then complete the rest.
```

**👀 There is no preview link, or it doesn't open**

```text
I can't see the website on my phone. Publish it as a private artifact and give me the link. If you can't, tell me why and give me another way to see it on my phone.
```

**🐞 Something broke**

```text
This happened when I did ___. Tell me in simple words what it means. Find the real reason, fix it and test it again.
```

**↩️ I don't like the last change**

```text
Take the website back to how it was before the last change. Tell me first what I will lose.
```

---

## ⚠️ 7. Keep in mind

- 🔓 Your repo is **public** now, so anyone can see the code. Make it **private before you go online**.
- 🔑 Never paste a password or a secret key in any chat.
- 🧪 Until you go online, use only made-up businesses and numbers.

## 🔗 Sources (checked 28 December 2026)

- [Claude Code in the cloud](https://code.claude.com/docs/en/web-quickstart) · [Artifacts, the preview link](https://code.claude.com/docs/en/artifacts)
- [Cloudflare link on every pull request](https://developers.cloudflare.com/workers/previews/examples/)
