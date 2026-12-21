# AGENTS.md

autoreply-instagram: self-hosted, $0, open-source ManyChat for Instagram (comment a keyword on a post, get a DM, optional follow gate, per-post stats, MCP analytics).

## Read before working
1. `planning/progress.md`
2. Newest file in `planning/handoffs/`
3. The planning doc for your task: `01-prd.md` (what), `02-design.md` (look), `03-tech-stack.md` (how), `04-test-spec.md` (done means these pass), `decisions.md` (why)

## Commands
| Task | Command |
|---|---|
| Install | `npm install` (once: `npx playwright install --with-deps chromium`) |
| Dev | `npm run dev` |
| Lint / format | `npm run lint` / `npm run format` (Biome) |
| Typecheck | `npm run typecheck` |
| Unit tests | `npm test` |
| Integration tests | `npm run test:integration` (needs `TEST_DATABASE_URL`, local Docker Postgres) |
| E2E / browser | `npm run test:e2e` |
| Build | `npm run build` |
| Secrets | `npm run setup` (fills `.env.local`), or `npm run gen-secrets`, `npm run hash-password`, `npm run vapid` |
| DB | `npm run db:setup` (migrate + app role + `DATABASE_URL`), `npm run db:generate`, `npm run db:migrate` |

## Repo map
| Path | Purpose |
|---|---|
| `src/app/(public)/sign-in/` | Owner sign-in |
| `src/app/(dashboard)/` | Owner pages: home, posts, post detail, rule editor, alerts, settings |
| `src/app/api/webhook/` | Meta webhook (GET verify, POST signed events) |
| `src/app/api/cron/daily/` | Token refresh and health checks (once a day) |
| `src/app/api/mcp/` | Read-only MCP endpoint (v1) |
| `src/app/r/[code]/` | Tracked link click log + redirect |
| `src/theme/` | `tokens.ts` (only place colours live), `fonts.ts` |
| `src/lib/` | `env`, `db`, `auth`, `crypto`, `meta`, `rules`, `pipeline`, `alerts`, `mcp` |
| `db/migrations/` | Plain SQL migrations for schema `autoreply` |
| `tests/` | `unit/`, `integration/`, `e2e/`, `fixtures/meta/`, `msw/`, `fake-meta/` |
| `planning/` | Locked planning docs |

## Hard rules
- Phase 0 first: SP-001 to SP-003 (PRD section 0) must pass before feature work. If SP-001 fails, stop and ask the owner. Never add polling (D-005).
- Never call the real Meta API or the shared Supabase project from tests. Use the Meta fake, MSW and `TEST_DATABASE_URL`.
- All tables live in Postgres schema `autoreply`; connect as role `autoreply_app` via the pooler. Never use or require the Supabase `service_role` key or supabase-js for data (D-024).
- Webhook: verify `X-Hub-Signature-256` over the raw bytes before parsing; insert the event (dedup) before returning 200; Meta calls run in `after()`.
- A keyword only fires on its own post (D-003). One DM per commenter per rule; `failed` does not count (D-011). Follow gate fails closed (F-006.5).
- Regex rules use re2js only, never native `RegExp` on user patterns (D-027).
- Local `.env.local` may be read and edited by agents for setup (D-032), but it is never committed. Secrets: never log, return or render tokens, hashes or env values in app output. Instagram token stored encrypted. No personal data (ids, emails, domains) in code; everything comes from env or DB.
- Colours only in `src/theme/tokens.ts`; no hex literals elsewhere in `src/`. Icons only from `@phosphor-icons/react`; `lucide-react` is banned.
- Cron schedules at most daily (Vercel Hobby). Stay inside free tiers.
- No em dashes in docs or UI copy.
- Never edit `planning/04-test-spec.md` expected results; propose changes to the owner instead. Locked docs change only via `planning/decisions.md`.

## Comment policy
> Comments only point to other files or docs, e.g. `See planning/decisions.md#D-004` or `See src/lib/auth.ts`. No comments that justify a choice, claim correctness, or describe expected behaviour. The reviewer must judge code against the docs without the builder's framing.

## Git workflow (D-031)
- `main` = production (Vercel deploys it). `preview` = integration branch.
- Task branches `task/<phase>-<task-id>` off `preview`; one commit per task; merge into `preview` as tasks pass.
- Merge `preview` into `main` and push in batches (end of a phase or a meaningful set of features), not per task, to keep Vercel deploys few. Pushing to `main` directly is allowed (solo project).
- Vercel builds only `main` (`git.deploymentEnabled` in `vercel.json`), so pushing other branches never triggers a deploy.
- Never commit `.env*` except `.env.example` (a hook blocks it). Never force-push.

## Definition of done
- `npm run lint`, `npm run typecheck`, `npm test` (and integration/e2e where the task touches them) and `npm run build` all green.
- Every mapped T-xxx in `planning/04-test-spec.md` ticked.
- Blind verifier PASS (des-build), with screenshots for UI changes.
- `planning/progress.md` updated.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
