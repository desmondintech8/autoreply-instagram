Status: Locked (2026-11-28)

# 03 Tech stack: autoreply-instagram

Sources: `00-brief.md` (Locked), `01-prd.md` (Locked). Versions checked 2026-11-28 against the npm registry (`registry.npmjs.org/<pkg>/latest`) and vendor docs; see Sources at the end.

## 1. Overview

One Next.js App Router app, deployed to Vercel Hobby (Fluid compute, Node.js runtime, one region set next to the Supabase project). One Postgres schema `autoreply` in the existing shared Supabase project. No workers, no queues, no polling. The only scheduled job is one daily cron.

```mermaid
flowchart LR
  IG[Meta / Instagram] -- POST comments, messages, postbacks --> WH["/api/webhook<br/>GET verify, POST signed events"]
  WH -- after(): private reply, public reply, follow check --> IG
  U[Commenter taps DM button] --> R["/r/[code]<br/>log click, 302"]
  CRON[Vercel cron, daily] --> C["/api/cron/daily<br/>token refresh, health alerts, purge"]
  CL[Claude / MCP client] -- Bearer MCP_TOKEN --> M["/api/mcp<br/>Streamable HTTP, read-only"]
  O[Owner browser / PWA] --> D["Dashboard: /, /posts, /posts/[mediaId], /alerts, /settings<br/>/sign-in, manifest, /sw.js"]
  WH & R & C & M & D --> DB[(Supabase Postgres<br/>schema autoreply)]
  C & WH -- web-push --> O
```

Public routes (F-001.3): webhook, `/r/[code]`, `/api/mcp` (own token), `/api/cron/daily` (own secret), `/sign-in`, `/manifest.webmanifest`, `/sw.js`, icons. Everything else requires the owner session.

## 2. Layers

| Layer | Choice | Version | Why (PRD) | Rejected alternatives |
|---|---|---|---|---|
| Runtime | Node.js LTS "Lithium" | 26.x (`engines: "26.x"`; latest 26.13.1) | Vercel default and LTS; every dep below supports it | 24.x: fine but older; 22.x: maintenance LTS |
| Framework | Next.js App Router | 16.4.6 | Brief constraint; `after()` for F-003.3; route handlers for webhook, cron, MCP, `/r` | Pages Router: no `after()` ergonomics; separate API server: second deploy |
| UI runtime | React / React DOM | 19.3.1 | Next 16 peer | none |
| Language | TypeScript (native `tsc`) | 7.0.2 | Next 16 type-checks via the project `tsc` CLI, so TS 7 works with no config | 6.0.3: only needed if a tool requires the TS JS API (fallback in section 10) |
| Styling | Tailwind CSS + `@tailwindcss/postcss` | 4.3.5 | Brief constraint; design per `02-design.md` | CSS modules: slower to build with shadcn |
| Components | shadcn/ui CLI | 4.23.1 (`components.json` `iconLibrary: "phosphor"`) | Owned component source, accessible primitives | MUI, Chakra: heavy, theming fights the brand |
| Icons | `@phosphor-icons/react` | 2.1.10 | Owner constraint; use `@phosphor-icons/react/ssr` in Server Components, add to `optimizePackageImports` | Lucide: owner said no |
| DB driver | `pg` (node-postgres) | 8.23.1 | `attachDatabasePool` from `@vercel/functions` explicitly supports `pg` (idle clients released before Fluid suspends); unnamed prepared statements only, fine with Supavisor transaction mode | `postgres` (postgres.js) 4.1.1: works with `prepare: false` but not listed for `attachDatabasePool`; `@supabase/supabase-js` 2.119.2: see section 4 |
| ORM / SQL | Drizzle ORM + drizzle-kit | 0.45.4 / 0.31.11 | Typed queries over `pgSchema('autoreply')`; real transactions and `ON CONFLICT` for F-008.1 / F-008.2; `drizzle-kit generate` writes plain SQL files (F-014.3) | Drizzle 1.0 (rc only); Prisma: binary engine, own migration format; Kysely: no migration generator |
| Vercel helpers | `@vercel/functions` | 3.12.0 | `attachDatabasePool`, `ipAddress()` for F-001.1d | hand-parsed headers only |
| Validation | zod | 4.6.7 | Env (F-001.1b), forms (F-004.2), webhook payloads (F-003), MCP inputs (F-013.2); mcp-handler needs zod ^4.2 | valibot: second schema lib alongside the MCP SDK's zod |
| Session | jose (HS256 JWS in cookie) | 6.2.18 | F-001.1e: signed, not secret payload; zero deps; validates `exp`/`iat`; runs in `proxy.ts` and route handlers | iron-session 9.1.1: encrypts (not needed), own cookie API; hand-rolled HMAC: easy to get expiry/encoding/compare wrong |
| Password hash | `node:crypto` scrypt | built in | F-001.1: no dependency, constant-time compare with `timingSafeEqual` | bcrypt/argon2: native addons, bad fit for serverless |
| Token encryption | `node:crypto` AES-256-GCM | built in | F-002.3 | libsodium: extra dep for one call |
| Regex engine | re2js (pure JS RE2 port) | 2.10.0 | F-004.5: linear time, no catastrophic backtracking; zero deps, no install scripts; same engine runs in the browser for the "test a comment" box (F-004.6) | `re2` (node-re2) 1.27.2: native C++ addon, needs a prebuilt binary matching Vercel's runtime and npm `allowScripts`; `re2-wasm` 1.0.2: last published 2021 |
| MCP server | `mcp-handler` + `@modelcontextprotocol/server` | 2.4.0 / 2.4.0 | F-013.1: Vercel-maintained Next.js route adapter, Streamable HTTP only, stateless (MCP spec 2026-07-28, legacy clients via SDK fallback), no Redis; `withMcpAuth` returns 401 | `@modelcontextprotocol/sdk` 1.32.2 + mcp-handler 1.x: older v1 line; raw SDK transport: more glue for the same result |
| PWA | Manual `app/manifest.ts` + `public/sw.js` | n/a (Next built-in) | F-012.1: Next docs' own approach; SW only handles `push` and `notificationclick` | Serwist (`@serwist/next` 9.6.0): offline caching we do not need, extra build plugin and a separate Turbopack package |
| Web push | web-push (VAPID) | 4.0.0 | F-012.2 / F-012.3 | Firebase Cloud Messaging: extra account and SDK; paid push services |
| Lint + format | Biome | 2.6.9 | One tool for lint and format; does not load the TypeScript JS API, so it works with TS 7; domains for Next, React, Drizzle, Playwright, Tailwind | ESLint 10.16.0 + `eslint-config-next` 16.4.6: typescript-eslint still needs the TS 6 API (Next docs require an npm alias with TS 7), plus Prettier for formatting |
| Unit / integration tests | Vitest (+ `@vitest/coverage-v8`) | 5.1.2 | Matcher, crypto, signature, session, pipeline, SQL against real Postgres | Jest: slower TS setup |
| HTTP mocking | MSW (`msw/node` `setupServer`) | 3.0.8 | Mock `graph.instagram.com` in Vitest without stubbing `fetch` | nock: http-module level, weaker with native fetch |
| E2E / browser | Playwright (`@playwright/test`) | 1.65.1 | Sign-in, rule form, posts, alerts, PWA manifest; Next 16 lists it as optional peer | Cypress: heavier, worse multi-tab |
| Script runner | tsx | 4.23.15 | `npm run hash-password` and other `scripts/*.ts` share `src/lib` code with path aliases | Node native type stripping: no path aliases, needs `.ts` import extensions |
| Server boundary | `server-only` | 0.0.1 | Build error if crypto/DB modules leak into client bundles | none |
| Package manager | npm | bundled with Node 26 | PRD names `npm run hash-password`; nothing extra for self-hosters; Vercel detects `package-lock.json` | pnpm: faster, but one more tool for a single-app repo |
| Hosting | Vercel Hobby | n/a | Brief constraint, S5 | Netlify, Cloudflare: not the owner's stack |
| Database | Supabase Free, existing project | n/a | Brief constraint, R-006 | new project: 2 active free projects max |
| Instagram API | Instagram API with Instagram Login, `graph.instagram.com` | `GRAPH_API_VERSION = "v26.0"` in `src/lib/meta/version.ts` | F-002, F-003, F-006, F-007; v26.0 is the latest Graph version (released 2026-07-29) | Facebook Login for Business (`graph.facebook.com`): needs a linked Page |

Type packages: `@types/node` 26.6.11, `@types/react` 19.3.3, `@types/pg` 8.23.1, `@types/web-push` 3.6.4.

## 3. Repo structure

| Path | Purpose |
|---|---|
| `src/app/(public)/sign-in/` | Sign-in page and server action (F-001) |
| `src/app/(dashboard)/` | Owner pages: home (F-009.4, F-015.2), `posts/`, `posts/[mediaId]/`, `alerts/`, `settings/`; layout re-checks the session |
| `src/app/api/webhook/route.ts` | GET verify, POST signed events (F-003) |
| `src/app/api/cron/daily/route.ts` | Token refresh, health checks, purge (F-011, F-012.3) |
| `src/app/api/mcp/route.ts` | MCP endpoint (F-013) |
| `src/app/r/[code]/route.ts` | Click log and 302 (F-010) |
| `src/app/manifest.ts` | PWA manifest (F-012.1) |
| `src/proxy.ts` | Optimistic session check and redirect for dashboard paths (real check repeated in each page/action) |
| `src/theme/` | `tokens.ts` (every colour and motion token, single re-skin file, see 02-design CT-00), `fonts.ts` (next/font) |
| `src/components/ui/` | shadcn components (generated, owned) |
| `src/components/` | App components |
| `src/lib/env.ts` | zod env schema, parsed once, setup errors name the variable (F-001.1b) |
| `src/lib/db/` | `client.ts` (pool), `schema.ts` (Drizzle tables in `pgSchema('autoreply')`), `queries/` |
| `src/lib/auth/` | `password.ts` (scrypt), `session.ts` (jose), `lockout.ts` (F-001.1d) |
| `src/lib/crypto/` | `token-cipher.ts` (AES-GCM), `safe-equal.ts`, `ip-hash.ts` |
| `src/lib/meta/` | `version.ts` (pinned version), `client.ts` (typed Graph calls), `signature.ts`, `payloads.ts` (zod) |
| `src/lib/rules/` | `normalize.ts`, `matcher.ts` (contains, whole_word, exact, regex via re2js) |
| `src/lib/pipeline/` | `on-comment.ts`, `on-postback.ts`, `public-reply.ts`, `limits.ts` (F-005 to F-008) |
| `src/lib/alerts/` | Alert rows and web-push sender (F-012) |
| `src/lib/mcp/` | Tool definitions and read-only queries (F-013) |
| `public/sw.js`, `public/icons/` | Service worker (push only) and PWA icons |
| `db/migrations/` | Plain SQL migrations (drizzle-kit output plus hand-written security migration) and `meta/` journal |
| `scripts/` | `hash-password.ts`, `gen-secrets.ts` |
| `tests/unit/`, `tests/integration/`, `tests/e2e/` | Vitest unit, Vitest against Postgres, Playwright |
| `tests/fixtures/meta/` | Recorded webhook payloads and Graph responses (anonymised) |
| `tests/msw/` | MSW handlers for Graph API |
| `tests/fake-meta/` | Tiny `node:http` fake Graph server for e2e (Next runs in its own process, so MSW in the test process cannot reach it) |
| Root | `next.config.ts`, `vercel.json` (cron, region, `git.deploymentEnabled` so only `main` deploys, D-031), `drizzle.config.ts`, `biome.json`, `vitest.config.ts`, `playwright.config.ts`, `.env.example`, `components.json` |
| `planning/` | These docs |

## 4. Data access and migrations

### Decision: Drizzle over `pg`, through the Supavisor transaction pooler. The `autoreply` schema is NOT exposed in the Data API.

| Option | Verdict |
|---|---|
| supabase-js with `db: { schema: 'autoreply' }` | Rejected. Supabase docs require adding the schema to "Exposed schemas" and granting it to `anon`, `authenticated` and `service_role`. That puts the schema on the shared project's public REST surface (guarded only by RLS), needs the project-wide `service_role` key in this app (which also reaches other apps' tables in a shared project), and PostgREST has no multi-statement transactions for F-008.1 / F-008.2 / F-006.4. |
| Drizzle + `pg` via Supavisor transaction mode (port 6543) | Chosen. Server-only, real transactions, `ON CONFLICT`, typed. Supabase recommends transaction mode for serverless. |

### Roles and RLS
- Migration creates role `autoreply_app` (`LOGIN NOINHERIT`, no password in the repo). Operator sets the password once in the SQL editor: `alter role autoreply_app password '...'`.
- `autoreply_app` gets `USAGE` on schema `autoreply` and `SELECT, INSERT, UPDATE, DELETE` on its tables and sequences only. It has no rights in `public` or any other schema of the shared project.
- Every table: `enable row level security`. Policies exist only `TO autoreply_app USING (true) WITH CHECK (true)`. No policies for `anon` or `authenticated`; `revoke all on schema autoreply from public, anon, authenticated` (wrapped in a `DO` block that skips roles that do not exist, so the same SQL runs on plain Postgres in CI).
- A CI integration test asserts: every table in `autoreply` has `relrowsecurity = true`, and no policy targets `anon`, `authenticated` or `public`.

### Connection handling (serverless, Fluid compute)
- `DATABASE_URL` = transaction pooler, user `autoreply_app.<project-ref>`, port 6543, `sslmode=require`.
- One module-level `pg.Pool` per instance (`globalThis` cache for dev HMR), `max: 5`, `idleTimeoutMillis: 5000`, `connectionTimeoutMillis: 5000`, `query_timeout: 10000`, then `attachDatabasePool(pool)`.
- Never call Drizzle `.prepare('name')` (named prepared statements break in transaction mode). Parameterised queries use unnamed statements, which are fine.
- Free (Nano) limits: 60 direct connections, 200 pooler clients, shared with any other apps in the project. `max: 5` per instance keeps this app far below.
- Vercel function region set in `vercel.json` to the region closest to the Supabase project (Hobby allows one region).

### Concurrency patterns (F-008)
- F-008.1: the webhook inserts the event row synchronously before returning 200: `insert ... on conflict (comment_id) do nothing returning id`. Only the request that inserted continues in `after()`.
- F-008.2: partial unique index `events (rule_id, commenter_igsid) where outcome not like 'skipped_%'`; a conflict means the row is re-inserted as `skipped_duplicate`.
- F-006.4 gate checks: `select ... for update` on the event row inside a transaction, so two fast taps cannot both send.
- F-008.3: `count(*) where dm_sent_at > now() - interval '60 minutes'` on an index.

### Migrations
- Source of truth: `src/lib/db/schema.ts`. `npm run db:generate` (drizzle-kit generate) writes numbered plain SQL to `db/migrations/`. Security (role, grants, RLS, policies) lives in a hand-written custom migration (`drizzle-kit generate --custom`).
- `drizzle.config.ts`: `migrations: { schema: 'autoreply', table: '__migrations' }`, so even the journal stays inside the schema (default would create a `drizzle` schema in the shared project).
- Apply: `npm run db:migrate` with `DATABASE_MIGRATION_URL` (session pooler 5432 or direct, as `postgres`, because it creates the role). This variable is never set in Vercel.
- Self-hosters without Node can paste the files in order into the Supabase SQL editor on a fresh install; README warns not to mix this with `db:migrate` later (journal would be empty).
- Only object outside the schema: the cluster-level role `autoreply_app`.

## 5. Security implementation notes

| Area | Implementation |
|---|---|
| Webhook signature (F-003.2) | Read `await request.arrayBuffer()` once. Header `x-hub-signature-256` must match `^sha256=[0-9a-f]{64}$`. Compute HMAC-SHA256 over the raw bytes with `META_APP_SECRET`; compare with `crypto.timingSafeEqual` on equal-length buffers. Only after that: `JSON.parse` of the same bytes, then zod. Missing or bad signature: 403, nothing stored. |
| Verify handshake (F-003.1) | `hub.mode === 'subscribe'` and `safeEqual(hub.verify_token, META_VERIFY_TOKEN)`, echo `hub.challenge` as text/plain. |
| Constant-time compares | `safeEqual(a, b)`: SHA-256 both strings, then `timingSafeEqual` (no length leak, no throw). Used for verify token, `CRON_SECRET` (`Authorization: Bearer`, sent by Vercel), `MCP_TOKEN`, `OWNER_USERNAME`. |
| Password (F-001.1, F-001.1a) | scrypt N=2^17, r=8, p=1, 16-byte salt, 32-byte key, `maxmem` 256 MiB. Format `scrypt:17:8:1:<salt b64url>:<hash b64url>` (no `$`, because Next's `.env` loader expands `$VAR`). scrypt always runs, even for a wrong username, so timing does not reveal which field was wrong. `hash-password` refuses under 16 chars. |
| Lockout (F-001.1d) | `login_attempts` rows with `ip_hash`; checks done in SQL before scrypt. Rows older than 30 days purged by cron. |
| IP hashing | IP from `ipAddress(request)` (`@vercel/functions`) or Vercel-set `x-real-ip` in server actions. Stored as HMAC-SHA256(`IP_HASH_SALT`, ip), hex, first 32 chars. Raw IPs never stored or logged. |
| Session cookie (F-001.1e) | jose HS256 JWS, key = `SESSION_SECRET` (min 32 chars). Payload `{ sub: 'owner', ver, iat, exp }`, `ver` = first 16 bytes of HMAC(`SESSION_SECRET`, `OWNER_USERNAME` + `OWNER_PASSWORD_HASH`), so changing either invalidates sessions. Cookie `__Host-session` (prod) or `session` (local http): `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`. Sign-out (POST) deletes it. |
| CSRF | Server Actions' built-in Origin check plus SameSite=Lax; mutating route handlers check `Origin` equals `APP_URL`. |
| Token encryption (F-002.3) | AES-256-GCM, key = base64 `TOKEN_ENCRYPTION_KEY` (must decode to 32 bytes), random 12-byte IV, 16-byte tag, AAD `autoreply:ig_token:v1`. Stored as `v1.<iv>.<tag>.<ciphertext>` (base64url). Decryption only in `server-only` modules. UI shows last 4 chars. Rotating the key = re-paste the token. |
| Tracked links (F-010) | Code = 16 random bytes, base64url (22 chars). `/r/[code]` checks the format before any DB query. Resource URLs must be `https:` (zod) at save time, so the redirect is never open. |
| MCP (F-013) | `withMcpAuth(handler, verify, { required: true })`, `verify` uses `safeEqual` against `MCP_TOKEN`. Tools only run read-only queries; comment text truncated to 140 chars and wrapped in an untrusted-content marker (R-007). |
| Secrets in logs | Logger redacts tokens, cookies, `Authorization`; Meta errors stored without the request URL (the token is a query param on some Graph calls). |
| Headers | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`; `/sw.js` served `no-cache`. |
| Test-only override | `META_API_BASE_URL` lets e2e point at the fake Graph server; `env.ts` refuses to start if it is set while `VERCEL_ENV=production`. |

## 6. Free-tier budget check

Assumption (single-creator volume): 30 active rules, 3,000 comments/month on posts with rules, 1,500 matched, half follow-gated. Viral case: 20,000 comments in one week.

| Resource | Limit (Hobby / Free) | Expected per month | Viral week | Verdict |
|---|---|---|---|---|
| Function invocations | 1,000,000 | ~15k (about 6 per matched comment: comment webhook, DM echo(s), postback, own public-reply webhook, click; plus dashboard, MCP, cron) | ~120k | OK |
| Active CPU | 4 h | ~15 min (webhook ~50 ms CPU; I/O wait not counted; scrypt ~0.5 s per login) | ~2 h | OK, watch in viral weeks |
| Provisioned memory | 360 GB-h | ~20 GB-h (2 GB x ~2 s per DM flow, less with Fluid sharing) | ~130 GB-h | OK |
| Function duration | 300 s max | Webhook `maxDuration = 60`; cron `maxDuration = 120` | same | OK |
| Request body | 4.5 MB | Meta batches up to 1,000 updates; typical payload a few KB | same | OK |
| Cron jobs | Once per day, within the hour | 1 job (`/api/cron/daily`) | 1 | OK |
| Image optimization | 5K transformations | 0 (IG thumbnails rendered unoptimized) | 0 | OK |
| Runtime logs | 1 hour retention | n/a | n/a | Rely on `webhook_log` and `events.failure_reason` |
| Supabase DB size | 500 MB, shared with other apps in the project | ~2 MB/month events; `webhook_log` steady ~20 MB at 30-day retention; under 50 MB after a year | +~10 MB | OK; check the other apps' current usage |
| Supabase egress | 5 GB | under 100 MB | under 300 MB | OK |
| Pooler clients | 200 (shared) | max 5 per instance | a few instances | OK |
| Supabase pause | After 1 week inactivity | Daily cron and webhooks query the DB | n/a | OK (see section 10) |
| Meta private replies | 750/hour (R-009) | far below | possible at peak | F-008.3 logs `skipped_rate_limit` |

## 7. Commands (npm)

| Command | Runs |
|---|---|
| `npm install` | Install deps (no install scripts needed) |
| `npx playwright install --with-deps chromium` | One-time browser download for e2e |
| `npm run dev` | `next dev` (add `--experimental-https` to test push locally) |
| `npm run lint` | `biome check .` |
| `npm run format` | `biome format --write .` |
| `npm run typecheck` | `next typegen && tsc --noEmit` |
| `npm test` | `vitest run --project unit` |
| `npm run test:integration` | `vitest run --project integration` (needs `TEST_DATABASE_URL`) |
| `npm run test:e2e` | `playwright test` (builds and starts Next with the fake Graph server and a test DB) |
| `npm run build` | `next build` |
| `npm run hash-password` | `tsx scripts/hash-password.ts` (prompts, min 16 chars, prints `OWNER_PASSWORD_HASH`) |
| `npm run gen-secrets` | `tsx scripts/gen-secrets.ts` (prints random values for `SESSION_SECRET`, `TOKEN_ENCRYPTION_KEY`, `CRON_SECRET`, `MCP_TOKEN`, `IP_HASH_SALT`, `META_VERIFY_TOKEN`) |
| `npm run vapid` | `web-push generate-vapid-keys` |
| `npm run db:generate` | `drizzle-kit generate` |
| `npm run db:migrate` | `drizzle-kit migrate` (uses `DATABASE_MIGRATION_URL`) |

## 8. Env vars

`.env.example` lists names only. All are server-only (no `NEXT_PUBLIC_`); the VAPID public key reaches the client as a prop from a Server Component, so changing it needs no rebuild.

| Name | Required | Used by | Notes |
|---|---|---|---|
| `APP_URL` | Yes | Tracked links, Origin check, VAPID subject default, README webhook URL | `https://...`, no trailing slash |
| `DATABASE_URL` | Yes | App DB pool | Supavisor transaction pooler 6543, user `autoreply_app.<ref>` |
| `DATABASE_MIGRATION_URL` | Migrate only | `npm run db:migrate` | Session pooler or direct, as `postgres`. Never set in Vercel |
| `META_APP_ID` | No (MVP) | Settings display; F-018 OAuth later | Kept for completeness |
| `META_APP_SECRET` | Yes | Webhook signature | Mark Sensitive. Which secret (Meta app vs Instagram app) see section 10 |
| `META_VERIFY_TOKEN` | Yes | Webhook GET verify | Random, set the same value in the Meta dashboard |
| `OWNER_USERNAME` | Yes | Sign-in | Mark Sensitive |
| `OWNER_PASSWORD_HASH` | Yes | Sign-in, session `ver` | From `npm run hash-password`. Mark Sensitive |
| `SESSION_SECRET` | Yes | Session signing | Min 32 chars. Mark Sensitive |
| `TOKEN_ENCRYPTION_KEY` | Yes | AES-256-GCM | Base64 of 32 random bytes. Mark Sensitive |
| `IP_HASH_SALT` | Yes | Login attempt IP hashing | Min 32 chars |
| `CRON_SECRET` | Yes | `/api/cron/daily` | Vercel sends it as `Authorization: Bearer`. Letters and digits only |
| `OWNER_TIMEZONE` | No | Display | IANA name, default `Asia/Singapore`; validated with `Intl.supportedValuesOf('timeZone')` |
| `MCP_TOKEN` | v1 | `/api/mcp` | Min 32 chars; endpoint returns 401 for all calls if unset |
| `VAPID_PUBLIC_KEY` | v1 | Push subscribe (client), web-push | From `npm run vapid` |
| `VAPID_PRIVATE_KEY` | v1 | web-push | Mark Sensitive |
| `VAPID_SUBJECT` | No | web-push | `mailto:` or `https:` URL; default `APP_URL` |
| `META_API_BASE_URL` | No (tests only) | Graph client | Default `https://graph.instagram.com`; rejected in production |
| `TEST_DATABASE_URL` | Tests only | Integration and e2e | Local throwaway Postgres |

Not env: `GRAPH_API_VERSION` (code constant). Vercel provides `VERCEL_ENV`.

## 9. Local development

- Tunnel for Meta webhooks (Meta needs public HTTPS):
  - Preferred: ngrok free plan, which includes one fixed dev domain (`*.ngrok-free.app`), so the Meta callback URL is set once. Its browser warning page does not apply to webhooks. Free limits: 20,000 requests and 1 GB per month, plenty for dev.
  - No-account option: `cloudflared tunnel --url http://localhost:3000` (random `*.trycloudflare.com` URL each run, so the Meta callback URL must be updated each session; testing only).
- Set `APP_URL` to the tunnel URL so tracked links and the Origin check work.
- Accounts: the owner's Instagram professional account (public, required for comment webhooks) plus a second personal Instagram account that comments and taps buttons. Both need roles on the Meta app while it uses Standard Access (Standard Access is for people with roles on the app). Exact role setup and Live-mode behaviour are what SP-001 tests.
- Replay without Meta: `tests/fixtures/meta/*.json` plus a script that signs a fixture with `META_APP_SECRET` and POSTs it to the local webhook.
- Local DB: a throwaway Postgres in Docker (same major version as the Supabase project) for `TEST_DATABASE_URL`; run `npm run db:migrate` against it. Never run tests against the shared project.
- Push locally: `next dev --experimental-https`; iOS needs the PWA installed to the home screen (iOS 16.4+).
- Cron locally: call `/api/cron/daily` with the bearer header (Vercel does not run crons in dev or on previews).

## 10. Open technical questions and risks

| ID | Item | Impact | Plan |
|---|---|---|---|
| T-01 | Which secret signs Instagram Login webhooks: the Meta app secret or the separate Instagram app secret shown in the Instagram product settings. Docs fetched say "App Secret" without naming which. | High (every webhook 403) | Check in SP-001: try both against a real payload; README names the right one |
| T-02 | Supavisor login with a custom role (`autoreply_app.<ref>`) is not shown explicitly in Supabase docs | Medium | Verify on day 1. Fallback: connect as `postgres` through the pooler (owner bypasses RLS) and accept wider privileges, documented |
| T-03 | `after()` work is killed at `maxDuration` and not retried; Meta will not redeliver after our 200 | Medium | Event row inserted before the 200 with transient state; daily cron marks rows stuck over 10 minutes as `failed` / `processing_interrupted` and raises one alert |
| T-04 | TS 7 has no JS API; any tool that imports `typescript` breaks | Low | Biome avoids it. If something needs it, use the Next-documented alias `typescript: npm:@typescript/typescript6@6.0.2` plus `@typescript/native: npm:typescript@7.0.2` |
| T-05 | Vercel calls Cron Jobs "legacy" and plans to migrate them to Schedules (Hobby Schedules allow every 15 min with 15-min jitter) | Low | Keep one daily `vercel.json` cron (owner rule); revisit if Vercel forces migration |
| T-06 | MCP auth: a static bearer works in clients that accept custom headers (e.g. Claude Code). claude.ai web custom connectors may expect OAuth and RFC 9728 metadata, which we do not serve | Medium for "ask Claude" in the web app | Verify with the owner's client of choice in v1; OAuth is out of scope |
| T-07 | MCP SDK v2 and spec 2026-07-28 are recent | Low | mcp-handler serves older clients via the SDK's stateless fallback; pin exact versions |
| T-08 | `graph.instagram.com/v26.0` assumed valid for Instagram Login (Meta's webhook page examples still show v24.0) | Low | One constant; verify on day 1. v25.0 expires 2028-07-29, v26.0 expiry TBD |
| T-09 | Instagram CDN thumbnail URLs are signed and expire, so stored `media_thumbnail_url` goes stale | Low | Posts page refetches media (F-004.1 already does); stored URL is a cache only |
| T-10 | Shared Supabase Free project: 500 MB and 5 GB egress shared with other apps in the project; pause after 1 week inactivity (unclear if pooler queries count) | Medium | Daily cron touches the DB; check other apps' usage in a shared project before launch |
| T-11 | Token refresh endpoint and rules (`/refresh_access_token`, `grant_type=ig_refresh_token`, token at least 24h old, 60-day lifetime) taken from the PRD; Meta's reference page could not be fetched here | Low | Confirm during F-011 build |
| T-12 | Vercel Hobby is non-commercial (R-005) | Medium | Unchanged from brief |

## PRD conflicts and additions (resolved at gate 2026-11-28)
1. Dedicated Postgres role `autoreply_app`, never the `service_role` key: approved; PRD Security row amended.
2. Role is cluster-level, tables and journal stay in schema `autoreply`: approved; F-014.3 amended.
3. Transient `processing` outcome: approved; PRD outcome list amended.
4. A `failed` DM does NOT use up the commenter's one DM; a later matching comment retries: owner decision; the dedup index covers only `sent`, `gate_pending`, `unlocked`, `gate_exhausted`, `processing`. F-008.2 amended.

## Sources
- npm registry, checked 2026-11-28: next, react, react-dom, typescript, @typescript/typescript6, tailwindcss, @tailwindcss/postcss, shadcn, @phosphor-icons/react, pg, postgres, drizzle-orm, drizzle-kit, @supabase/supabase-js, @vercel/functions, zod, jose, iron-session, re2js, re2, re2-wasm, mcp-handler, @modelcontextprotocol/server, @modelcontextprotocol/sdk, web-push, @serwist/next, @biomejs/biome, eslint, eslint-config-next, vitest, @vitest/coverage-v8, msw, @playwright/test, tsx, server-only, @types/*. URL pattern `https://www.npmjs.com/package/<name>`. shadcn `iconLibrary: "phosphor"` confirmed in the shadcn 4.23.1 package source.
- Node.js releases: https://nodejs.org/en/about/previous-releases
- Vercel Node versions: https://vercel.com/docs/functions/runtimes/node-js/node-js-versions
- Vercel limits: https://vercel.com/docs/limits , https://vercel.com/docs/functions/limitations , https://vercel.com/docs/limits/fair-use-guidelines
- Vercel cron: https://vercel.com/docs/cron-jobs/usage-and-pricing , https://vercel.com/docs/cron-jobs/manage-cron-jobs ; Schedules: https://vercel.com/docs/schedules/limits
- `@vercel/functions`: https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package
- Next.js `after()`: https://nextjs.org/docs/app/api-reference/functions/after
- Next.js TypeScript 7: https://nextjs.org/docs/app/api-reference/config/typescript , https://nextjs.org/docs/app/api-reference/config/next-config-js/useTypeScriptCli
- Next.js ESLint (and `next lint` removal): https://nextjs.org/docs/app/api-reference/config/eslint
- Next.js PWA guide: https://nextjs.org/docs/app/guides/progressive-web-apps
- TypeScript 7.0 announcement: https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
- Biome domains: https://biomejs.dev/linter/domains/
- Supabase pricing: https://supabase.com/pricing ; compute limits: https://supabase.com/docs/guides/platform/compute-and-disk
- Supabase connections: https://supabase.com/docs/guides/database/connecting-to-postgres ; custom schemas: https://supabase.com/docs/guides/api/using-custom-schemas ; roles: https://supabase.com/docs/guides/database/postgres/roles
- Drizzle + Supabase: https://orm.drizzle.team/docs/connect-supabase ; config: https://orm.drizzle.team/docs/drizzle-config-file
- re2js: https://github.com/le0pard/re2js ; node-re2: https://github.com/uhop/node-re2
- mcp-handler: https://github.com/vercel/mcp-handler ; auth: https://github.com/vercel/mcp-handler/blob/main/docs/AUTHORIZATION.md
- Phosphor React: https://github.com/phosphor-icons/react
- Graph API versions: https://developers.facebook.com/docs/graph-api/changelog/versions
- Instagram Platform overview: https://developers.facebook.com/docs/instagram-platform/overview ; webhooks: https://developers.facebook.com/docs/instagram-platform/webhooks ; private replies: https://developers.facebook.com/docs/instagram-platform/private-replies
- ngrok free limits: https://ngrok.com/docs/pricing-limits/free-plan-limits ; Cloudflare quick tunnels: https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/trycloudflare/
