# 🚀 Put the website online, from your phone

Do the parts in order. Use Chrome or Safari, not the browser inside Instagram or WhatsApp.
**Never send a key or password in a chat.** Save each one in your phone's password manager.

Buttons in Cloudflare sometimes change their names. If you can't find one, send me a screenshot **with no key visible**.

## 1. Before you start (5 minutes)

1. Merge the pull request of this step (ask me "merge it").
2. GitHub → your repo → **Settings** → bottom → **Change repository visibility** → **Private**.
3. GitHub → your photo → **Settings** → **Emails** → switch on **Keep my email addresses private**.

## 2. Make two free accounts (no card)

1. **cloudflare.com** → Sign up → confirm the email they send.
2. **resend.com** → Sign up **with the email where you want the website's messages**. Without your own domain, Resend can send only to that email.

## 3. Publish the website

In the Cloudflare dashboard (the page you see after log in):

1. Menu → **Workers & Pages** → **Create application** → **GitHub**.
2. Log in to GitHub when asked. Give access to **only** `Halalpreneur-website`.
3. Tap the repository, then fill the boxes:

| Box | What to write |
| --- | --- |
| Project name | `halalpreneur-website` (exactly this, or publishing fails) |
| Build command | leave **empty** |
| Deploy command | `npm run deploy` (delete what is there first) |
| Builds for other branches (also called "Preview builds") | **off** |
| Root directory / Path | leave as it is |
| API token | leave as it is |
| Variables | add nothing |

4. Tap **Save and Deploy**. Wait 2 to 5 minutes until it says success.
5. The first time, Cloudflare may ask you to choose your **workers.dev subdomain** (your free address). Choose `halalpreneur`. Your website is then at `https://halalpreneur-website.halalpreneur.workers.dev` (or with the word you got).
6. If Cloudflare opens a pull request on GitHub to "configure" the project, **do not merge it**. Tell me.

**Only if publishing fails and the log talks about the database:**
Menu → **Storage & Databases** → **D1** → **Create database** → name `halalpreneur` → copy its **Database ID**.
Then your Worker → **Settings** → **Build** → **Build variables and secrets** → add name `D1_DATABASE_ID`, value = the ID. Start the build again (**Retry build**).
Any other failure: copy the last lines of the build log to me.

## 4. Make your keys

1. **Admin key:** your phone's password manager → new password → **40 letters and numbers** → save as "Halalpreneur admin".
2. **Resend key:** resend.com → **API Keys** → **Create API Key** → Name `halalpreneur` → Permission **Sending access** → **Add**. Copy it at once, it is shown only once. (I could not open Resend's help pages from here, so a button may be named a little differently.)
3. **"Are you human" check:** Cloudflare menu → **Turnstile** → **Add widget**:

| Box | What to write |
| --- | --- |
| Widget name | `Halalpreneur` |
| Hostname | your free address without `https://`, like `halalpreneur-website.halalpreneur.workers.dev` |
| Widget mode | **Managed** |
| Region (if asked) | **Rest of World** |
| Pre-clearance | No |

Tap **Create**. Keep this page open: it shows the **Site Key** and the **Secret Key**.

## 5. Put the settings in

**Workers & Pages** → **halalpreneur-website** → **Settings** → **Variables and Secrets** → **Add**.

For every line: Type = **Secret** (never "Text", it gets deleted at the next publish).

| Variable name | Value |
| --- | --- |
| `SITE_URL` | your free address, with `https://` |
| `ADMIN_KEY` | the admin key from the password manager |
| `NOTIFY_EMAIL` | the email of your Resend account |
| `RESEND_API_KEY` | the Resend key |
| `TURNSTILE_SITE_KEY` | Site Key |
| `TURNSTILE_SECRET_KEY` | Secret Key |

Tap **Deploy**.

## 6. Check it (10 minutes)

1. Open your address. You should see **"Be one of the first 50"** and **no made-up shops**.
2. Open `/admin` and log in with the admin key.
3. Open `/list/form` and send a test listing with your own number. Does the email come? (Look in Spam too.)
4. In admin approve it. Open its page and tap the order button. Then in admin: **Remove** → **Delete for ever**.
5. **Notifications:** Admin → **News** → **Make and copy my key**. Save it in the password manager, then add one more **Secret** named `PUSH_KEY` and **Deploy**. Make it only once.

## 7. Your own domain (optional, costs money)

Decide this **before** founders print posters or people add the website to their phone.
A domain is a web address you buy, like `yourdomain.com`. It is paid every year. Nothing else here costs money.

**Buy it in Cloudflare:** menu → **Domain Registration** → **Register domains** → search → **Purchase** → choose 1 year → your details → pay. "Auto-renew" is on: keep it on, or you can lose the name.

**Or, if you bought it somewhere else** (for example when Cloudflare does not sell that ending):
dashboard → **Onboard a domain** → type the domain → **Continue** → **Free** plan. Cloudflare shows 2 **nameservers** (the computers that say where your domain points). In the shop where you bought the domain, replace the old nameservers with these 2. Wait until Cloudflare says **Active** (up to a day).

**Then connect it:**

1. **Workers & Pages** → **halalpreneur-website** → **Settings** → **Domains & Routes** → **Add** → **Custom Domain** → `yourdomain.com` → **Add Custom Domain**.
2. Do it again with `www.yourdomain.com`.
3. Menu → your domain → **SSL/TLS** → **Edge Certificates** → **Always Use HTTPS**: on.
4. Wait until `https://yourdomain.com` opens the website.
5. **Only now:** change the secret `SITE_URL` to `https://yourdomain.com` → **Deploy**.
6. **Turnstile** → Halalpreneur → **Settings** → add the hostname `yourdomain.com` → **Save**. Without this the founder form stops working on the domain.
7. Log in to `/admin` again on the new address.

The old free address and `www.` now forward to your domain by themselves. Leave the free address switched on, so old links keep working.

## 8. Later: a second project on `toor.yourdomain.com`

Nothing in this website must change. It never forwards `toor.` away, and its admin login does not work there.

- A **new GitHub repo** and a **new Worker** with another name.
- Its own database and photo storage, with other names than `halalpreneur`.
- Its own keys. Never use this admin key again.
- In the new Worker: **Settings** → **Domains & Routes** → **Add** → **Custom Domain** → `toor.yourdomain.com`.

Both share one free account: 100,000 visits a day, 100,000 database writes a day, 1,000 photo saves a day, and 5 timed jobs (this website uses 2).
