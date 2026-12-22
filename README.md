<div align="center">

<img src="public/icons/icon-192.png" width="88" alt="autoreply logo" />

# autoreply-instagram

**A self-hosted, $0, open-source ManyChat for Instagram.**

Someone comments a keyword on your reel, they get a DM with your link. Optional follow gate, per-post stats, and analytics you can ask Claude about.

[![GitHub stars](https://img.shields.io/github/stars/desraymondz/autoreply-instagram?style=social)](https://github.com/desraymondz/autoreply-instagram/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/desraymondz/autoreply-instagram)](https://github.com/desraymondz/autoreply-instagram/commits/main)
![Node 22+](https://img.shields.io/badge/node-22%2B-339933?logo=node.js&logoColor=white)
![Runs for $0](https://img.shields.io/badge/cost-%240%2Fmonth-success)

[Watch the tutorial](#-video-tutorial) · [Features](#-features) · [Set it up](#-set-it-up) · [Ask Claude](#-ask-claude-about-your-reels-mcp)

</div>

---

## 🎬 Video tutorial

<a href="https://www.youtube.com/watch?v=W2jCOlkYtgQ">
  <img src="https://img.youtube.com/vi/W2jCOlkYtgQ/maxresdefault.jpg" alt="Watch the autoreply-instagram tutorial on YouTube" width="720" />
</a>

[▶ Watch the tutorial on YouTube](https://www.youtube.com/watch?v=W2jCOlkYtgQ)

## ✨ Features

- **Comment a keyword, get a DM.** Match by "contains", whole word, exact or regex. Each keyword only fires on the post you set it on.
- **Set it up before you post.** Make a draft rule while you write the caption. When the first comment lands on your new post, the app spots your keyword in the caption and the rule switches on for that post, so even the fastest commenter gets the DM. Paste your caption into "check a caption" to see whether it gets picked up.
- **Follow gate.** Optionally ask people to follow you first. They tap a button, the app checks, then sends the link.
- **One DM per person per rule.** No duplicates, even when Instagram sends the same comment twice.
- **Per-post stats.** Matched, delivered, failed, link clicks and click rate for every reel, plus a lead list you can export as CSV.
- **Tracked links.** Clicks are counted through your own short link; Instagram's link preview bots are ignored.
- **Retry failed DMs** within Instagram's 7-day window.
- **Alerts on your phone.** Installable web app with push notifications for failures, token problems and posts that suddenly take off.
- **Ask Claude.** Connect it to Claude and ask "which reel converted best this week?" in plain words, or have Claude set up rules for you.
- **Your data stays yours.** Runs on your own free Vercel and Supabase accounts. Nothing personal lives in the code.

## 🛠️ Tech stack

<p>
  <a href="https://skillicons.dev">
    <img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,postgres,supabase,vercel,nodejs" alt="Next.js, React, TypeScript, Tailwind CSS, Postgres, Supabase, Vercel, Node.js" />
  </a>
</p>

| Layer | What |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS 4, Radix UI, Phosphor icons |
| Data | Postgres on Supabase, Drizzle ORM and plain SQL migrations |
| Hosting | Vercel Hobby, one daily cron |
| Instagram | Official Instagram API with Unified Login or Instagram Login (no scraping, no unofficial APIs) |
| Extras | `re2js` for safe regex, `web-push` for phone alerts, Model Context Protocol server |

## 🧭 How it works

```mermaid
flowchart LR
  A[Someone comments<br/>a keyword on your reel] --> B[Meta sends a webhook<br/>to your Vercel app]
  B --> C{Matches this<br/>post's rule?}
  C -- no --> D[Logged, nothing sent]
  C -- yes --> E{Follow gate on?}
  E -- no --> F[DM with your link]
  E -- yes --> G[DM: follow me,<br/>then tap the button]
  G --> H{Follows you?}
  H -- yes --> F
  H -- no --> G
  F --> I[Stats on your dashboard<br/>and in Claude]
```

## 🚀 Set it up

### What you need

- An Instagram account set to **Creator** or **Business**, and public
- A second Instagram account to test with (any personal account)
- Free accounts on [GitHub](https://github.com), [Vercel](https://vercel.com), [Supabase](https://supabase.com) and [Meta for Developers](https://developers.facebook.com)
- [Node.js](https://nodejs.org) 22 or newer on your computer

> [!IMPORTANT]
> Turn on two-factor sign-in for GitHub, Vercel, Supabase and Meta first. Those accounts hold every key this app uses.

### Step 1. Create your Meta app

1. Go to [developers.facebook.com/apps](https://developers.facebook.com/apps) and click **Create app**.
2. For the use case, pick **Manage messaging & content on Instagram** if you see it. If not, pick **Other**, then the app type **Business**. Give it any name.
3. Connect the app to a **business portfolio** when Meta asks. You can create one for free on that screen.
4. In the left menu, open **App settings**, then **Basic**. Next to **App secret**, click **Show** and copy it. You will need it in step 2.

Meta renames its screens often, so the labels may be a little different for you.

### Step 2. Get the code and fill in your settings

[Fork this repo](https://github.com/desraymondz/autoreply-instagram/fork), then download your copy and install it:

```bash
git clone https://github.com/<your-github-name>/autoreply-instagram.git
```

```bash
cd autoreply-instagram && npm install
```

Now run the setup. It creates a file called `.env.local` with all your settings, makes the random keys for you, and asks you to pick a username and password for your dashboard:

```bash
npm run setup
```

Open `.env.local` in any text editor. Every line has a comment saying what it is. Paste your Meta app secret from step 1 after `META_APP_SECRET=`. You'll fill in `APP_URL` in step 4.

<details>
<summary><b>What's in <code>.env.local</code>?</b></summary>

| Setting | Required? | Where it comes from |
|---|---|---|
| `APP_URL` | Required | Your Vercel address (step 4) |
| `META_APP_SECRET` | Required | Your Meta app (step 1) |
| `DATABASE_URL` | Required | `npm run db:setup` (step 3) |
| `OWNER_USERNAME`, `OWNER_PASSWORD_HASH` | Required | `npm run setup` asks you |
| `META_VERIFY_TOKEN`, `SESSION_SECRET`, `TOKEN_ENCRYPTION_KEY`, `IP_HASH_SALT`, `CRON_SECRET` | Required | Made by `npm run setup` |
| `OWNER_TIMEZONE` | Optional | Made by `npm run setup` from your computer's timezone |
| `MCP_TOKEN` | Optional | Made by `npm run setup`. Lets Claude read your stats |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Optional | Made by `npm run setup`. Alerts on your phone |

Running `npm run setup` again never overwrites what you already filled in.

</details>

### Step 3. Set up the database

1. In [Supabase](https://supabase.com/dashboard), open your project (a new one, or one you already use) and click **Connect** at the top.
2. Choose **Session pooler** and copy the connection string.
3. Run this and paste the string when it asks. Put your database password where it says `[YOUR-PASSWORD]`:

```bash
npm run db:setup
```

It creates the tables and fills in `DATABASE_URL` for you. Your Supabase password is used once and is not saved.

> [!NOTE]
> **Already using this Supabase project for something else? That's fine.** Everything goes into its own `autoreply` area (a separate schema), and the app logs in with its own limited user that can only see that area. It can't read or change your other tables.

### Step 4. Put it online with Vercel

1. In [Vercel](https://vercel.com/new), click **Add New**, then **Project**, and import your fork.
2. Pick a project name. Your app's address will be `https://<project-name>.vercel.app`. Put that after `APP_URL=` in `.env.local` (no slash at the end).
3. Open **Environment Variables**, copy everything in `.env.local` and paste it into the first **Key** box. Vercel splits it into rows for you. Remove any row that has no value.
4. Click **Deploy**.
5. Open your app's address and sign in with the username and password from step 2. If a setting is missing or wrong, the sign-in page tells you which one.

If Vercel gives you a different address, change `APP_URL` in Vercel (**Settings**, **Environment Variables**) and redeploy. Every settings change needs a redeploy.

The app runs in Singapore (`sin1` in `vercel.json`). If your Supabase project is in another region, change it to the [Vercel region](https://vercel.com/docs/regions) closest to Supabase.

### Step 5. Connect Instagram

Back in your Meta app at [developers.facebook.com/apps](https://developers.facebook.com/apps):

1. Open **API setup with Unified login**. It is under **Instagram** in the left menu, or under **Use cases**, **Customize**. If it asks for a business portfolio, connect one.
2. **Add testers:** in **App roles**, **Roles**, add your main Instagram account and your second one as **Instagram testers**. Then accept both invites. In a computer browser, log in to instagram.com as each account, open [Apps and websites](https://www.instagram.com/accounts/manage_access/), click **Tester invites**, then **Accept**. No notification is sent, and the phone app may not show the invite.
3. **Configure your app:** click **Create new configuration**. Click **Edit permissions** and keep only `instagram_basic`, `instagram_manage_messages` and `instagram_manage_comments`. Leave **Redirect URL** empty.
4. **Generate access tokens:** click **Add account** and pick your main account. Click **Generate token** and copy the token right away, because Meta shows it only once.
5. **Configure webhooks:** fill in these and click **Verify and save**, then turn on the three fields:

   | Box | What to put |
   |---|---|
   | Callback URL | `https://<your-app>.vercel.app/api/webhook` |
   | Verify token | The `META_VERIFY_TOKEN` value from your `.env.local` |
   | Webhook fields | `comments`, `messages`, `messaging_postbacks` |

6. In your app's dashboard, go to **Settings**, paste the token and click **connect**. The app stores it encrypted and turns on the webhooks for your account.
7. In Meta, open **App settings**, **Basic** and fill in:

   | Box | What to put |
   |---|---|
   | Privacy policy URL | `https://<your-app>.vercel.app/privacy` |
   | User data deletion | Choose **Data deletion instructions URL** and put `https://<your-app>.vercel.app/privacy#delete` |

   Your app already has this privacy page. It names your Instagram account as the contact, so people DM you to ask for their data to be deleted.
8. Switch the app from **Development** to **Live** at the top of the page. You can skip **Complete App Review** if you only use the app for your own Instagram account.

> [!NOTE]
> **Does your Meta app say "API setup with Instagram login" instead?** Older Meta apps still have it, and it works too. Generate the token there and paste it the same way. That token lasts 60 days and the app renews it every day.

### Step 6. Try it

Create a rule on one of your posts, then comment the keyword from your second account. The DM should arrive within seconds, and the post's stats fill in. The checklist on the Home page ticks itself off as you go.

<details>
<summary><b>Something not working?</b></summary>

- **Comments don't show up in the app.** Open your Vercel project, **Logs**, and look for `/api/webhook`. A `403` means the app secret doesn't match: copy the **App secret** again from **App settings**, **Basic** (older apps: the **Instagram app secret** on the **API setup with Instagram login** page), put it in `META_APP_SECRET` in Vercel, redeploy and comment again.
- **`npm run db:setup` says the password is wrong.** Reset it in Supabase under **Project Settings**, **Database**, then run it again.
- **`npm run db:setup` says "direct connection".** In Supabase's **Connect** window, copy the **Session pooler** string, not the direct one.
- **Sign out of every device.** Change `SESSION_SECRET` in Vercel and redeploy.

</details>

## 🤖 Ask Claude about your reels (MCP)

You can connect the app to Claude and ask things like *"which reel had the best click rate this month?"*, *"why did DMs fail yesterday?"*, *"set up a rule on my latest reel for the keyword GUIDE"* or *"make a draft rule for my next reel with the keyword RECIPE"*.

Your connector link is your app address, then `/api/mcp/`, then the `MCP_TOKEN` value from your `.env.local`:

```text
https://<your-app>.vercel.app/api/mcp/<MCP_TOKEN>
```

**In Claude (web, desktop or phone):** open **Settings**, **Connectors**, click **Add custom connector**, give it a name and paste the link.

**In Claude Code:**

```bash
claude mcp add --transport http autoreply "https://<your-app>.vercel.app/api/mcp/<MCP_TOKEN>"
```

> [!WARNING]
> Treat the link like a password: anyone who has it can read your stats and change your rules. If it leaks, change `MCP_TOKEN` in Vercel, redeploy, and add the connector again with the new link.

| Tool | What it does |
|---|---|
| `list_posts`, `list_rules` | Your posts and their rules |
| `post_stats`, `top_posts` | Matched, delivered, failed and clicks, and your best posts |
| `recent_events`, `failure_breakdown` | Recent comments on a post, and why DMs failed |
| `create_rule`, `update_rule`, `pause_rule`, `resume_rule`, `delete_rule` | Manage your keyword rules |
| `test_keyword` | Check whether a comment would match a rule |
| `check_caption` | Check which draft rule a caption would pick up before you post |

It cannot send DMs and never shows your tokens or passwords.

## 💻 Local development

Run `npm run setup` and `npm run db:setup` as above, set `APP_URL=http://localhost:3000`, then:

```bash
npm run dev
```

Other commands: `npm run lint`, `npm run typecheck`, `npm run build`.

## 📏 Good to know

- **Free tiers.** Vercel Hobby and Supabase Free cover a single creator. Vercel Hobby is for non-commercial use.
- **Instagram limits.** One private reply per comment, within 7 days of the comment, and up to 750 an hour. Comments over the limit are logged and can be retried.
- **One account per deployment.** Each creator runs their own copy.
- **Someone asks you to delete their data.** In Supabase, open **SQL Editor** and run `delete from autoreply.events where commenter_username = 'their_username';`. Their link clicks go with it, and Instagram's raw notifications are cleared after 30 days on their own.

## 👥 Contributors

<a href="https://github.com/desraymondz/autoreply-instagram/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=desraymondz/autoreply-instagram" alt="Contributors" />
</a>

Issues and pull requests are welcome.

## ⭐ Stars to the moon

<a href="https://star-history.com/#desraymondz/autoreply-instagram&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=desraymondz/autoreply-instagram&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=desraymondz/autoreply-instagram&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=desraymondz/autoreply-instagram&type=Date" />
  </picture>
</a>

If this saved you a ManyChat subscription, a star helps other creators find it.
