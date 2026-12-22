# Go-live setup checklist

Checked against the code and Meta's docs on 2026-12-21. Background: `03-tech-stack.md` sections 4, 8, 9 and 10.

**Biggest risk:** Meta's [webhook setup page](https://developers.facebook.com/documentation/instagram-platform/webhooks/setup) says Advanced Access is required for `comments` notifications. Its [overview](https://developers.facebook.com/docs/instagram-platform/overview) says Standard Access is enough for an app that only serves your own account. SP-001 settles which applies. Do only what is needed to reach SP-001, and hold off on polish until it passes.

## 1. Accounts
- [ ] Instagram account is Creator or Business, and public
- [ ] Second Instagram account for test comments
- [ ] Meta developer account, Supabase project, Vercel account

## 2. Production env file
Keep production values in `.env.deploy`. It is git-ignored and Next.js does not load it. Leave `.env.local` for local work.

- [ ] Create it with fresh secrets (this overwrites an existing `.env.deploy`):

```bash
npm run --silent gen-secrets > .env.deploy
```

- [ ] Create the owner password hash and the push keys, then paste both outputs into the file:

```bash
npm run hash-password
```

```bash
npm run vapid
```

- [ ] Fill in the rest from this table

| Variable | Where the value comes from | In Vercel? |
|---|---|---|
| `APP_URL` | Your Vercel production URL, `https://`, no trailing slash | Yes |
| `DATABASE_URL` | Supabase, Connect, transaction pooler (step 3) | Yes, Sensitive |
| `DATABASE_MIGRATION_URL` | Supabase, Connect, session pooler (step 3) | **Never** |
| `META_APP_SECRET` | Meta app dashboard (step 5) | Yes, Sensitive |
| `META_VERIFY_TOKEN` | `gen-secrets` | Yes |
| `OWNER_USERNAME` | You choose | Yes, Sensitive |
| `OWNER_PASSWORD_HASH` | `hash-password` (password of 16+ characters) | Yes, Sensitive |
| `SESSION_SECRET` | `gen-secrets` | Yes, Sensitive |
| `TOKEN_ENCRYPTION_KEY` | `gen-secrets`. Changing it later means pasting the Instagram token again | Yes, Sensitive |
| `IP_HASH_SALT` | `gen-secrets` | Yes, Sensitive |
| `CRON_SECRET` | `gen-secrets` | Yes, Sensitive |
| `OWNER_TIMEZONE` | IANA name. Default `Asia/Singapore` | Optional |
| `MCP_TOKEN` | `gen-secrets`. Without it the MCP endpoint refuses every call | Optional, Sensitive |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | `vapid`. Needed for phone alerts | Optional, private key Sensitive |
| `VAPID_SUBJECT` | `mailto:` plus your email | Optional |
| `META_APP_ID` | Meta app dashboard. Not needed for the MVP | Optional |
| `IG_SPIKE_TOKEN` | The Instagram token from step 5, for the spike commands | **Never** |
| `META_API_BASE_URL` | Leave out. Production refuses to start with it set | **Never** |
| `TEST_DATABASE_URL` | Local tests only | **Never** |

## 3. Supabase
- [ ] Copy the **session pooler** string (port 5432, user `postgres.<project-ref>`) into `DATABASE_MIGRATION_URL`, with `?sslmode=require` on the end. Percent-encode special characters in the password.
- [ ] Run the migrations. They create the `autoreply` schema and the `autoreply_app` role:

```bash
node --env-file=.env.deploy node_modules/drizzle-kit/bin.cjs migrate
```

- [ ] In the Supabase SQL editor, set the role's password: `alter role autoreply_app password '<strong password>';`
- [ ] Copy the **transaction pooler** string (port 6543) into `DATABASE_URL`. Change the user to `autoreply_app.<project-ref>`, use the new password, and add `?sslmode=require`.
- [ ] Do not add `autoreply` to the Data API's exposed schemas.

If either connection fails with a self-signed certificate error, use `?uselibpqcompat=true&sslmode=require`. The connection stays encrypted, but the server's certificate is no longer checked.

If the pooler rejects `autoreply_app.<project-ref>`, stop there: that is open risk T-02.

## 4. Vercel
- [ ] Push `main` to GitHub first, because Vercel builds only `main`
- [ ] Import `autoreply-instagram` and add the variables from step 2 to the Production environment
- [ ] For the first deploy, use any placeholder for `META_APP_SECRET` and your expected URL for `APP_URL`
- [ ] Set the function region to the one nearest your Supabase project
- [ ] Deploy, correct `APP_URL` if the real URL differs, and redeploy. Every env change needs a redeploy.
- [ ] Open the site and sign in. If a variable is wrong, the sign-in page names it.

## 5. Meta app
Meta renames these screens often, so labels may differ slightly.

- [ ] New Meta apps use Unified login (D-046): follow README step 5 instead of the Instagram login items below
- [ ] Create an app: use case **Other**, type **Business**
- [ ] Add the **Instagram** product and open **API setup with Instagram login** (some pages say "Instagram business login")
- [ ] Add your Instagram account. Give the second account a role on the app too, and accept the invite from it.
- [ ] Check these permissions are present: `instagram_business_basic`, `instagram_business_manage_comments`, `instagram_business_manage_messages`
- [ ] Put the app secret in `META_APP_SECRET` in Vercel and redeploy. Start with App settings, Basic, App Secret, which is what Meta's docs name.
- [ ] Configure the webhook:

| Setting | Value |
|---|---|
| Callback URL | `https://<your-vercel-url>/api/webhook` |
| Verify token | Same value as `META_VERIFY_TOKEN` |
| Fields | `comments`, `messages`, `messaging_postbacks` |

- [ ] Click **Generate token** next to your account. It lasts 60 days, and the app refreshes it daily.
- [ ] Paste the token into the app's Settings page and press **connect**. This also subscribes your account to the webhook fields. Put the same token in `.env.deploy` as `IG_SPIKE_TOKEN`.
- [ ] Switch the app to **Live** (published). If Meta asks for Business Verification or App Review here, stop: that conflicts with D-006.

## 6. Spikes
Run these before creating any rules, so the app does not reply first.

**SP-001: do comments arrive?**
- [ ] Comment on one of your posts from the second account, wait 60 seconds, then run:

```bash
npx tsx --env-file=.env.deploy scripts/spike.ts logs
```

- [ ] Pass: a row with the field `comments`
- [ ] No row: check the Vercel logs for `/api/webhook`
  - A 403 on a POST means the wrong signing secret. Try the Instagram app secret from the Instagram setup page, redeploy, and comment again.
  - No request at all, with the fields subscribed and the app Live, means SP-001 fails. Stop and decide. Polling is ruled out (D-005).

**SP-003: can the DM carry buttons?**
- [ ] Get the full comment payload in the Supabase SQL editor: `select payload from autoreply.webhook_log where field = 'comments' order by received_at desc limit 1;`
- [ ] Send the test DM, using the comment's `id`:

```bash
npx tsx --env-file=.env.deploy scripts/spike.ts private-reply COMMENT_ID
```

- [ ] Pass: the second account sees the DM with both buttons

**SP-002: does a tap reveal follow status?**
- [ ] Tap "I followed" from the second account, then run this with the commenter's id (`from.id` in the same payload):

```bash
npx tsx --env-file=.env.deploy scripts/spike.ts profile COMMENTER_ID
```

- [ ] Pass: `is_user_follow_business` is `true` or `false`, not `(not returned)`

## 7. First real run
- [ ] Create a rule on one post, comment the keyword from the second account, and check that the DM, the link click and the stats all show up
- [ ] Delete `IG_SPIKE_TOKEN` from `.env.deploy`
- [ ] Record the spike results and the correct signing secret in `progress.md`
