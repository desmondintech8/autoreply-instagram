# Decisions

Format: ID, date, context, decision, rejected options, why, affects.

| ID | Date | Context | Decision | Rejected | Why | Affects |
|---|---|---|---|---|---|---|
| D-001 | 2026-11-28 | Where the repo lives | Cloud workspace, GitHub repo `autoreply-instagram`, private now, open-source later | Laptop folder, existing repo | Owner choice; easy to push later | AGENTS.md |
| D-002 | 2026-11-28 | Tenancy | Single-tenant: one deployment per IG professional account; nothing personal in code | Multi-account, SaaS | Open-source self-hosting, Standard Access only | 00-brief Users; F-014 |
| D-003 | 2026-11-28 | Keyword scope | A rule belongs to exactly one post; keywords never fire on other posts | Global keywords | Owner requirement | F-004.3, F-005.1 |
| D-004 | 2026-11-28 | Follow gate style | DM with "I followed" postback button, re-check on tap, max 3 checks, fail closed | Send anyway and tag; send nothing | Follow status needs messaging consent; ManyChat-style UX | F-006 |
| D-005 | 2026-11-28 | Comment delivery if webhooks need Advanced Access | No polling ever; if SP-001 fails, stop and decide with owner | Polling via external scheduler | Owner: CPU and complexity; Vercel Hobby cron is daily only | 00-brief R-001, SP-001 |
| D-006 | 2026-11-28 | Business Verification | Not pursued; stay on Standard Access | Apply for Advanced Access | Needs registered company documents; out of scope for a self-hosted tool | 00-brief R-003 |
| D-007 | 2026-11-28 | Public reply | On per rule, random from 1 to 10 variants, no repeat twice in a row | DM only | Engagement; variants look less spammy | F-007 |
| D-008 | 2026-11-28 | Alerts | Dashboard alerts list plus installable PWA with web push | Telegram bot, email | Free, no extra services, event-driven so near-zero CPU | F-011, F-012 |
| D-009 | 2026-11-28 | MCP tier | MCP analytics in v1, after the MVP loop works | MCP in MVP | Prove comment to DM first | F-013 |
| D-010 | 2026-11-28 | Repeat comments | One DM per commenter per rule; later matches logged `skipped_duplicate` | DM every time | Avoid spam | F-008.2 |
| D-011 | 2026-11-28 | Failed DMs | A `failed` attempt does not use up the commenter's one DM; next matching comment retries | Failed counts as used | Owner choice at Step 3 gate | F-008.2, 03-tech-stack dedup index |
| D-012 | 2026-11-28 | Owner login | `OWNER_USERNAME` + `OWNER_PASSWORD_HASH` (scrypt) env vars marked Sensitive in Vercel; signed 30-day cookie with `SESSION_SECRET`; `npm run hash-password` enforces 16+ chars | Supabase magic link (default SMTP 2 emails/hour, team-only recipients, quota shared with other apps in the project); Google OAuth (Google Cloud setup per self-hoster); plain password in env | Simplest for self-hosters, no email service, hash protects against env exposure | F-001 |
| D-013 | 2026-11-28 | Brute force | Per-IP lockout (5 fails / 15 min) plus global 2s slow-down above 20 fails / 15 min; IPs stored hashed | Single global lockout | A global lockout lets an attacker lock the owner out | F-001.1d |
| D-014 | 2026-11-28 | Second factor | Passkeys as optional Later feature; README pushes 2FA on Vercel, GitHub, Supabase, Meta | 2FA in MVP | Real secrets live in those accounts; keep MVP simple | F-014.1a, F-021 |
| D-015 | 2026-11-28 | Domain | Domain-agnostic via `APP_URL`; default `.vercel.app`, custom domain optional | Hardcoded domain | Audience can self-host with zero domain setup | 03-tech-stack env vars |
| D-016 | 2026-11-28 | Tracked links | Every DM button goes through `/r/<code>` then redirects to the per-rule resource URL (any URL); no per-rule tracking toggle | Raw link option | Click stats per reel; owner confirmed | F-010 |
| D-017 | 2026-11-28 | Theme and devices | Light theme only; phone and desktop equally | Light + dark | Brand defines light only | 02-design |
| D-018 | 2026-11-28 | UI kit and icons | shadcn/ui + Tailwind; Phosphor icons, Lucide blocked by lint | Lucide (shadcn default), plain Tailwind | Owner preference | 02-design 6.3, 03-tech-stack |
| D-019 | 2026-11-28 | Mobile navigation | Navy top app bar with hamburger and navy drawer; navy side nav on desktop; no bottom nav | Bottom nav | Owner preference at Step 3 gate | 02-design LAY-01, LAY-03, LAY-05, C-28 |
| D-020 | 2026-11-28 | PWA theme colour | Navy `#323B60`, matching the top bar | Mint | Owner: match the navbar | 02-design PWA-02 |
| D-021 | 2026-11-28 | Body weight | Montserrat 500 for body and table text, 600 for labels and controls | 600 everywhere | Readability in dense tables | 02-design TY-04 |
| D-022 | 2026-11-28 | Click rate | Unique clicks / delivered (`sent` + `unlocked`) | Unique clicks / matched | Measures resource uptake among people who got it | F-009.2, 02-design OQD-2 |
| D-023 | 2026-11-28 | Single re-skin file | All colour and motion tokens in `src/theme/tokens.ts`; hex literals elsewhere fail CI | Tokens spread across CSS and Tailwind config | Self-hosters re-skin in one place | 02-design CT-00, 03-tech-stack repo map |
| D-024 | 2026-11-28 | Database access | Drizzle over `pg` through Supavisor transaction pooler; dedicated role `autoreply_app`; schema `autoreply` not exposed in the Data API; never the `service_role` key | supabase-js with `db.schema` | Exposure needs anon/authenticated grants and the project-wide service key; no transactions | 03-tech-stack 4, PRD Security row |
| D-025 | 2026-11-28 | Shared Supabase project | Works inside an existing Supabase project, isolated by schema `autoreply` and role | Require a dedicated project | Self-hosters can reuse a project; tiny data volume | F-014.3, 00-brief R-006 |
| D-026 | 2026-11-28 | Event lifecycle | Transient `processing` outcome so the event row is inserted (dedup) before the 200 | Insert after the response | Dedup must hold under concurrent and repeated webhooks | PRD outcomes, F-008.1 |
| D-027 | 2026-11-28 | Regex engine | re2js (pure JS, linear time) | node-re2 (native binaries), re2-wasm (unmaintained since 2021), native RegExp | ReDoS safety on serverless | F-004.5 |
| D-028 | 2026-11-28 | Lint and format | Biome | ESLint + Prettier | typescript-eslint lags TS 7 | 03-tech-stack |
| D-029 | 2026-11-28 | MCP transport | `mcp-handler` + official MCP server package, stateless Streamable HTTP, bearer token | Custom SSE server, Supabase MCP | No Redis, in-app, narrow read-only tools; Supabase MCP not for production data and exposes raw stranger text | F-013 |
| D-030 | 2026-11-28 | Language | TypeScript / Next.js for everything | FastAPI backend, Rust backend | One codebase with shared types, fastest cold start on Vercel; Python only if AI replies become central later | 03-tech-stack |
| D-031 | 2026-11-28 | Branches and deploys | Task branches into `preview`; batch-merge `preview` into `main` occasionally; pushing to `main` allowed; Vercel deploys only `main` | Block pushes to `main`; deploy every branch | Solo project; fewer Vercel builds | AGENTS.md Git workflow, 03-tech-stack vercel.json |
| D-032 | 2026-11-28 | Env file access | Agents may read and edit local `.env*` files to ease setup; committing them is blocked by a hook | Deny all `.env*` access (des-plan default) | Owner: better developer experience | .claude/settings.json, AGENTS.md |
| D-033 | 2026-11-28 | Test-spec ambiguities | Accept 15 clarifications CL-001 to CL-015 (PRD section 7) | Leave ambiguous | Every criterion must be testable; owner accepted all defaults | 01-prd section 7, 04-test-spec |
| D-034 | 2026-11-28 | Public-ready docs | Removed personal details (names, handles, other projects, business status, location-based defaults); `OWNER_TIMEZONE` default is `Asia/Singapore` (owner choice); default app mark is a neutral glyph, not an initial; folder stays `planning/` (des skills read it), user-facing docs go in `docs/` later | Rename to `docs/` | Repo will be public; des-build and des-handoff expect `planning/` | All planning docs |
| D-035 | 2026-12-06 | Build mode | Pure building: no test writing or runs, no blind verifier; task gate = lint + typecheck + build; `04-test-spec.md` kept for a later testing pass | Full des-build with tests and verifier | Owner request: speed first | planning/build-plan.md |
| D-036 | 2026-12-06 | Build order | Foundation first (scaffold, theme, env/crypto, DB, webhook + spike script), then auth/shell/connect, rules, pipeline, stats; build ahead of the spike gate | Wait for spike results after P0 | Owner chose speed; schema and webhook are needed by every later task; rework risk accepted | planning/build-plan.md |

