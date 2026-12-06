Status: Locked (2026-11-28), amended at Step 3 and Step 4 gates (see decisions.md D-011, D-024, D-026, D-033)

# 01 PRD: autoreply-instagram

Source: `00-brief.md` (Locked). IDs: features F-xxx, criteria F-xxx.n, spikes SP-xxx.

## 0. Phase 0 spikes (go / no-go before feature work)
| ID | Question | Pass | If it fails |
|---|---|---|---|
| SP-001 | With Standard Access and the app in Live mode, does a comment from a second account on the owner's reel reach our webhook? | `comments` event received within 60s | Stop. Owner decides (no polling, see brief R-001) |
| SP-002 | Does tapping a postback button in our DM grant consent, so the User Profile API returns `is_user_follow_business`? | Field returned after tap | Gate asks the commenter to reply "done" (a typed message grants consent) |
| SP-003 | Can a private reply carry a button (web_url and postback)? | DM shows a tappable button | Plain text DM with the link inline; gate uses a typed reply |

## 1. Features

### F-001 Owner sign-in (MVP)
As the owner, I sign in so only I can see and change anything.
- F-001.1 Sign-in is username + password checked server-side against `OWNER_USERNAME` and `OWNER_PASSWORD_HASH` (scrypt hash, never the plain password). README tells self-hosters to mark both, plus `SESSION_SECRET`, as Sensitive in Vercel. Comparison is constant-time; no user table, no sign-up.
- F-001.1a A bundled command (`npm run hash-password`) prompts for a password, refuses anything under 16 characters, and prints the value for `OWNER_PASSWORD_HASH`.
- F-001.1b If `OWNER_USERNAME`, `OWNER_PASSWORD_HASH` or `SESSION_SECRET` (min 32 chars) is missing or malformed, sign-in is disabled and the sign-in page shows a setup error naming the variable (never its value).
- F-001.1c A wrong username or password shows one generic error ("wrong username or password"), never which one was wrong.
- F-001.1d Per-IP lockout: 5 failed attempts from one IP in 15 minutes locks that IP for 15 minutes. Global slow-down: above 20 failed attempts across all IPs in 15 minutes, every attempt waits 2 seconds. Attempts are stored server-side (IP stored hashed) so redeploys and cold starts do not reset them. A correct login from a non-locked IP always works.
- F-001.1e Success sets a session cookie signed with `SESSION_SECRET`: httpOnly, Secure, SameSite=Lax, 30-day expiry. Changing `SESSION_SECRET` or `OWNER_PASSWORD_HASH` invalidates all existing sessions.
- F-001.1f Sign-out clears the cookie.
- F-001.2 Every dashboard page and every non-public API route returns 401 or redirects to sign-in without a valid owner session.
- F-001.3 Public routes are only: webhook, tracked link redirect, MCP (own token auth), cron (own secret), sign-in pages, PWA assets.

### F-002 Connect Instagram account (MVP)
As the owner, I connect my Instagram professional account once.
- F-002.1 Settings page accepts a long-lived Instagram User access token; the app validates it by fetching the account id and username, and shows them.
- F-002.2 On save, the app subscribes the account to the `comments`, `messages` and `messaging_postbacks` webhook fields and shows success or the Meta error.
- F-002.3 The token is stored encrypted at rest; it never appears in the UI after saving (last 4 chars only), in logs, or in API responses.
- F-002.4 Only one account can be connected; connecting a new token replaces the old one after confirmation.

### F-003 Webhook receiver (MVP)
- F-003.1 `GET` verification: echoes `hub.challenge` with 200 when `hub.verify_token` matches `META_VERIFY_TOKEN`, else 403.
- F-003.2 `POST`: verifies `X-Hub-Signature-256` (HMAC-SHA256 of the raw body with the app secret). Invalid or missing signature returns 403 and nothing is processed.
- F-003.3 Valid events return 200 within 5 seconds; processing that needs Meta API calls continues after the response.
- F-003.4 Every valid payload is stored raw (field, payload, received time) for debugging, and `webhook_last_seen_at` is updated.
- F-003.5 Unknown or unsubscribed fields are stored and ignored without error.

### F-004 Reel rules (MVP)
As the owner, when I upload a reel I set its keyword, message and resource in the dashboard.
- F-004.1 "Posts" page lists my latest 25 media from Instagram (thumbnail, caption start, type, date) and marks which have a rule.
- F-004.2 Creating a rule for a post sets: keywords (1 to 20), match mode (`contains`, `whole_word`, `exact`, `regex`), DM text, resource URL, button label, follow required (on/off), gate text, public reply on/off and 1 to 10 variants, active on/off.
- F-004.3 A post has at most one rule. Saving a second rule for the same post is rejected.
- F-004.4 Matching is case-insensitive and ignores leading and trailing spaces and emoji-only differences in spacing.
- F-004.5 Regex: max 200 chars, must compile, and is run with a linear-time engine (no catastrophic backtracking). Invalid regex is rejected on save with the error shown.
- F-004.6 The rule form has a "test a comment" box showing match / no match before saving.
- F-004.7 Rules can be edited, paused and deleted. Deleting keeps past events (shown as "rule deleted").

### F-005 Comment matching and scoping (MVP)
- F-005.1 A comment is checked only against the rule of the post it was made on. A keyword from another post's rule never fires (brief S2).
- F-005.2 Comments by the connected account itself are ignored (no loops from our own public replies).
- F-005.3 Comments on posts with no rule, or a paused rule, are not logged as events (raw webhook log only).
- F-005.4 Comments older than 7 days at processing time are logged as `skipped_expired`.

### F-006 DM delivery and follow gate (MVP)
- F-006.1 Follow not required: send one private reply with the DM text and a button opening the tracked link (F-010). Outcome `sent`.
- F-006.2 Follow required: send one private reply with the gate text and a postback button ("I followed ✅"). Outcome `gate_pending`.
- F-006.3 On button tap: fetch the commenter's follow status. Following: send the DM text and link button, outcome `unlocked`. Not following: send "not seeing a follow yet" with the same button, increment `gate_checks`.
- F-006.4 After 3 failed checks, stop replying to that event's button; outcome `gate_exhausted`.
- F-006.5 If follow status cannot be read, the link is NOT sent (fail closed); event marked with reason `follow_status_unavailable` and an alert is raised once per day.
- F-006.6 Any Meta API error sets outcome `failed` with Meta's error code and message saved.

### F-007 Public reply (MVP)
- F-007.1 When the rule has public reply on, after the DM step succeeds, post one reply under the comment using a random variant.
- F-007.2 The same variant is not used twice in a row on the same post when the rule has 2+ variants.
- F-007.3 A failed public reply does not change the DM outcome; it is logged separately.

### F-008 Dedup and Meta limits (MVP)
- F-008.1 A comment id is processed at most once, even if Meta delivers the webhook multiple times or concurrently.
- F-008.2 A commenter gets at most one DM per rule; later matching comments are logged `skipped_duplicate`. A `failed` attempt does not count: the next matching comment from that commenter tries again.
- F-008.3 If 750 private replies have been sent in the last 60 minutes, new matches are logged `skipped_rate_limit` and an alert is raised.

### F-009 Event log and per-post stats (MVP)
As the owner, I see which video performs, who commented and when, and what worked.
- F-009.1 Each matched comment is an event with: post, comment id, commenter username and IG-scoped id, comment text, comment time, outcome, failure reason, DM time, unlock time, first click time.
- F-009.2 Posts page shows per post: matched comments, DMs delivered (`sent` + `unlocked`), gate pending, gate exhausted, failed, skipped, unique clicks, click rate.
- F-009.3 Post detail page lists events newest first with username, time (owner's timezone), outcome and reason; filter by outcome.
- F-009.4 Dashboard home shows the same totals across all posts for last 7 / 30 days.

### F-010 Tracked links (MVP)
- F-010.1 Each event gets a unique, unguessable short code; the DM button opens `/r/<code>`.
- F-010.2 `/r/<code>` records the click and redirects (302) to the rule's resource URL; unknown codes show a 404 page.
- F-010.3 Unique clicks count once per event; repeat clicks are stored but not double-counted.

### F-011 Token health (MVP)
- F-011.1 A daily cron refreshes the token when it is at least 24h old; new expiry is stored.
- F-011.2 The cron endpoint rejects requests without `CRON_SECRET`.
- F-011.3 Dashboard shows a banner when the token expires within 7 days or the last refresh failed.
- F-011.4 Dashboard shows a banner when active rules exist and no webhook arrived in 3 days.

### F-012 Alerts and PWA push (v1)
- F-012.1 Dashboard is an installable PWA (manifest, icons, service worker).
- F-012.2 Owner can enable push from Settings; the subscription is stored; a "send test" button works.
- F-012.3 Push is sent for: token expiring within 7 days or refresh failed (daily cron), no webhooks in 3 days (daily cron), DM failures (max 1 push per error type per hour), rate limit hit.
- F-012.4 Every alert also appears in an Alerts list in the dashboard with read / unread.

### F-013 MCP analytics server (v1)
As the owner, I ask Claude how my reels perform.
- F-013.1 Remote MCP endpoint at `/api/mcp` (Streamable HTTP), auth by bearer token from `MCP_TOKEN`; wrong or missing token returns 401.
- F-013.2 Tools are read-only: `list_posts`, `post_stats(post_id?, days?)`, `recent_events(post_id, outcome?, limit<=50)`, `failure_breakdown(days?)`, `top_posts(metric, days?)`.
- F-013.3 Results are aggregates by default; `recent_events` returns usernames and times; comment text is truncated to 140 chars and wrapped in an "untrusted user content" marker.
- F-013.4 No tool can write, delete, send messages or reveal tokens or env values.

### F-014 Self-host readiness (v1)
- F-014.1 README covers: Meta app setup, Supabase schema install, env vars, Vercel deploy, webhook config, connecting the account, MCP in Claude.
- F-014.1a README's first step tells self-hosters to turn on 2FA for Vercel, GitHub, Supabase and Meta, because those accounts hold every secret.
- F-014.2 Nothing personal (ids, emails, tokens, domains) is in the repo; all comes from env or the database.
- F-014.3 One SQL migration set creates all tables in its own schema (plus one cluster-level role `autoreply_app`) and works on a fresh or shared Supabase project.

### F-015 Rule helpers (v1)
- F-015.1 Duplicate an existing rule onto another post.
- F-015.2 "New posts without a rule" highlight on the dashboard home.

### Later
| ID | Feature |
|---|---|
| F-016 | AI auto-replies to DMs |
| F-017 | Reel insights (reach, views) in MCP for hook vs conversion analysis |
| F-018 | "Connect with Instagram" OAuth button instead of pasting a token |
| F-019 | Retry `skipped_rate_limit` events within the 7-day window |
| F-020 | Data retention setting (purge comment text after N days) |
| F-021 | Passkey (Face ID / Touch ID) as an optional second factor |

## 2. Scope tiers
- **MVP:** SP-001 to SP-003, F-001 to F-011
- **v1:** F-012 to F-015
- **Later:** F-016 to F-021
- **Cut list:** visual flow builder (overkill), other platforms (Instagram only), multi-account or SaaS (needs Advanced Access + Business Verification), polling (owner decision: CPU and complexity), broadcasts and drip sequences (not the core loop), dashboard charts (Claude via MCP does analysis).

## 3. Non-functional
| Area | Requirement |
|---|---|
| Security | Signature check on every webhook POST; owner-only session; RLS on every table with no anon or authenticated policies; server connects as a dedicated Postgres role scoped to schema `autoreply`, never the `service_role` key; Instagram token encrypted with `TOKEN_ENCRYPTION_KEY`; MCP and cron secrets compared in constant time |
| Performance | Webhook 200 in under 5s (target p95 under 1s); DM sent within 10s of the comment for 95%+ (brief S1) |
| Cost | Fits free tiers: Vercel Hobby, Supabase Free; no polling; cron at most daily; no paid APIs |
| Data | Stores commenter username, IG-scoped id and comment text only; no profile photos stored; raw webhook log kept 30 days |
| Isolation | All tables live in a dedicated Postgres schema, so an existing, shared Supabase project is untouched |
| Accessibility | Per `02-design.md` |
| Time | Stored in UTC, shown in owner timezone (`OWNER_TIMEZONE`, default `Asia/Singapore`) |

## 4. Data model sketch (schema `autoreply`)
| Table | Key columns |
|---|---|
| `ig_account` | id, ig_user_id, username, access_token_enc, token_expires_at, last_refresh_at, last_refresh_error, webhook_last_seen_at |
| `rules` | id, media_id (unique), media_caption, media_permalink, media_thumbnail_url, media_type, keywords[], match_mode, regex, dm_text, button_label, resource_url, follow_required, gate_text, public_reply_enabled, public_replies[], last_public_reply_idx, active, deleted_at |
| `events` | id, rule_id, media_id, comment_id (unique), commenter_igsid, commenter_username, comment_text, commented_at, outcome, failure_reason, meta_error, dm_sent_at, gate_checks, unlocked_at, link_code (unique), public_reply_status |
| `clicks` | id, event_id, clicked_at |
| `webhook_log` | id, received_at, field, payload jsonb |
| `alerts` | id, type, message, created_at, read_at, pushed_at |
| `push_subscriptions` | id, endpoint (unique), p256dh, auth, created_at |
| `login_attempts` | id, attempted_at, ip_hash, success |

Outcomes: `processing` (transient, while a comment is being handled), `sent`, `gate_pending`, `unlocked`, `gate_exhausted`, `failed`, `skipped_duplicate`, `skipped_rate_limit`, `skipped_expired`. Delivered = `sent` + `unlocked`.

## 5. Key flow
```mermaid
flowchart TD
  A[Comment webhook] --> B{Signature valid?}
  B -- no --> X[403]
  B -- yes --> C[Store raw, 200]
  C --> D{Own comment?}
  D -- yes --> Z[Ignore]
  D -- no --> E{Active rule on this post?}
  E -- no --> Z
  E -- yes --> F{Matches rule?}
  F -- no --> Z
  F -- yes --> G{New comment id and first DM for this commenter?}
  G -- no --> S[Log skipped_duplicate]
  G -- yes --> H{Follow required?}
  H -- no --> I[Private reply: text + link button] --> J[sent]
  H -- yes --> K[Private reply: gate text + I followed button] --> L[gate_pending]
  L --> M[Button tap webhook] --> N{Follows?}
  N -- yes --> O[DM text + link button] --> P[unlocked]
  N -- no --> Q{3 checks used?}
  Q -- no --> R[Not yet + button again] --> L
  Q -- yes --> T[gate_exhausted]
  J & K --> U[Public reply if enabled, after the first DM]
```

## 6. Out of scope
Anything in the cut list; editing or deleting comments; DMing anyone who did not comment; analytics beyond this app's own events (until F-017).

## 7. Clarifications (Step 4 gate, D-033)
These refine the criteria above; where they conflict, this section wins.
| ID | Refines | Clarification |
|---|---|---|
| CL-001 | F-004.4 | Normalisation before matching: lowercase, trim, collapse runs of whitespace to one space, and ignore whitespace between text and emoji (`balloon 🎈` equals `balloon🎈`) |
| CL-002 | F-006.4 | The 3rd failed check sends a final message ("no worries, no more checks for this one") and sets `gate_exhausted`; any later tap gets no reply, even if they now follow |
| CL-003 | F-006.5 | If follow status cannot be read (Meta error or field missing): no link, outcome stays `gate_pending` with reason `follow_status_unavailable`, the attempt does not count toward the 3 checks, a tap later retries; at most 1 alert per 24 hours |
| CL-004 | F-006.3 | Postbacks: a repeated postback (same message id) is processed once; a postback from anyone other than the event's commenter is ignored; a tap after `unlocked` sends nothing |
| CL-005 | F-008.2 | Only `processing`, `sent`, `gate_pending`, `unlocked`, `gate_exhausted` use up the commenter's one DM; `failed`, `skipped_rate_limit`, `skipped_expired` do not |
| CL-006 | F-008.1 | Events in `processing` for more than 10 minutes are set to `failed` with reason `stuck_processing` by the daily cron |
| CL-007 | F-008.3 | The 750/hour count includes private replies only (first DMs); unlock DMs are not counted; the rate-limit alert fires at most once per hour |
| CL-008 | F-004.3, F-004.7 | After a rule is deleted, a new rule can be created on that post (uniqueness applies to non-deleted rules) |
| CL-009 | F-010.2 | A code whose rule is paused still redirects to the rule's current resource URL; a code whose rule is deleted shows the 404 page; requests from known link-preview bots (Meta/Instagram crawlers) redirect but are not recorded as clicks |
| CL-010 | F-009.2 | Click rate with 0 delivered shows "n/a" (never NaN, Infinity or 0%) |
| CL-011 | F-015.2 | "New post without a rule" = one of the latest 25 media, posted in the last 14 days, with no non-deleted rule |
| CL-012 | F-011.4 | If no webhook has ever arrived and at least one active rule exists, the webhook banner shows immediately with setup wording |
| CL-013 | F-013.2 | `limit` above 50 is capped to 50, not rejected |
| CL-014 | F-001.1f | Sign-out clears the cookie on that device only; README documents rotating `SESSION_SECRET` to sign out everywhere |
| CL-015 | Security | Constant-time comparisons are verified by code review in des-build's verifier checklist, not by timing tests |

## 8. Owner change requests (2026-12-06, D-037 to D-041)
| ID | Change |
|---|---|
| F-009.5 | Home analytics as charts: funnel (matched, delivered, clicked) and outcome donut; stat numbers stay as labels. SVG, design tokens, no chart library |
| F-009.6 | Post detail: daily line chart since the post was published (comments matched, delivered, unique clicks) replaces the 7/30 toggle there; stat totals are lifetime |
| F-004.8 | Required fields marked with a red asterisk next to the label (no "(required)" text); errors still shown on submit |
| F-004.9 | Rule editor shows a live "will match / won't match" preview for the current keywords and match mode, generated by the real matcher from sample variants (case, punctuation, emoji, surrounding words, plural, typo) |
| F-022 | Draft rules: a rule may be created without a post, with an attach phrase (default: first keyword). When a comment arrives on a post with no rule, the app fetches that post's caption; the oldest active draft created before the post was published whose attach phrase appears in the caption (normalized, case-insensitive) is attached to that post and the comment is processed. Drafts are listed on the posts page and can be deleted |
| F-013 (revised) | MCP read + write with ONE bearer token (`MCP_TOKEN`), owner choice D-037. Tools: list_posts, post_stats, recent_events, failure_breakdown, top_posts, list_rules, create_rule (for a post or as a draft), update_rule, pause_rule, resume_rule, delete_rule, test_keyword. No tool can send DMs, post replies, or reveal tokens/env. Comment text in results stays truncated and marked untrusted |

