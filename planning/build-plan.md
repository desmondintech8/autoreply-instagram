# Build plan

Mode (owner, 2026-12-06, D-035): **pure building**. No test writing, no test runs, no blind verifier for now. Each task's gate is `npm run lint && npm run typecheck && npm run build`. `04-test-spec.md` stays as the checklist for a later testing pass.

Scope: MVP (F-001 to F-011 + CL-001 to CL-015). v1 (F-012 to F-015) planned after MVP ships.

## Phases
| Phase | Demoable result |
|---|---|
| P0 Foundation + spike harness | App deploys to Vercel; webhook receives and logs signed Meta events; spike script can send a private reply with buttons and read follow status |
| **Spike gate** | Owner runs SP-001 to SP-003 on the real account. SP-001 fail = stop (D-005) |
| P1 Auth + shell + connect | Owner signs in, sees the dashboard shell (navy side nav / top bar + drawer), connects the Instagram token |
| P2 Rules | Owner picks a post, sets keywords, DM, link, follow gate, public replies; "test a comment" box works |
| P3 Pipeline | Real comment triggers DM (with or without follow gate), public reply, tracked link, dedup, limits; daily cron keeps token alive |
| P4 Stats | Home totals, per-post stats, event list with outcome filter, warning banners |
| Release | Merge `preview` to `main`, PR, Vercel deploy |

## Task cards

### P0-T01  Project scaffold
Feature: none (base)     Owns: package.json, lockfile, next.config.ts, tsconfig.json, biome.json, components.json, vercel.json, drizzle.config.ts, postcss config, src/app/layout.tsx (bare), src/app/page.tsx (placeholder)
Reads: 03-tech-stack.md sections 2, 3, 7, 8; AGENTS.md
Notes: Next 16 + React 19 + TS + Tailwind 4 + shadcn (`iconLibrary: phosphor`), Biome (`noRestrictedImports` for `lucide-react`), npm scripts from AGENTS.md (`test` = `vitest run --passWithNoTests`), `vercel.json` with daily cron and `git.deploymentEnabled` main only.
Depends: none     Verify: lint, typecheck, build     UI: no

### P0-T02  Theme, fonts, UI kit
Feature: 02-design sections 2 to 6     Owns: src/theme/*, src/app/globals.css, src/components/ui/*
Reads: 02-design.md (tokens, type, spacing, components C-01 to C-33, icons)
Depends: P0-T01     UI: yes (component states only)

### P0-T03  Env, crypto, secret scripts
Feature: F-001.1a, F-001.1b, F-002.3, NFR Security     Owns: src/lib/env.ts, src/lib/crypto/*, scripts/hash-password.ts, scripts/gen-secrets.ts
Reads: 01-prd F-001, F-002.3; 03-tech-stack sections 5, 8
Depends: P0-T01     UI: no

### P0-T04  Database schema and migrations
Feature: PRD section 4 data model, CL-005, CL-008, D-024     Owns: src/lib/db/*, db/migrations/*
Reads: 01-prd section 4 and 7; 03-tech-stack section 4; decisions D-024, D-026
Notes: all tables in schema `autoreply`, role `autoreply_app`, RLS on, partial unique indexes (dedup per CL-005, one live rule per post per CL-008).
Depends: P0-T03     UI: no

### P0-T05  Meta client, webhook receiver, spike script
Feature: F-003, SP-001 to SP-003 harness     Owns: src/lib/meta/*, src/app/api/webhook/route.ts, scripts/spike.ts
Reads: 01-prd F-003, section 0; 03-tech-stack section 5; decisions D-026
Notes: webhook verifies signature over raw bytes, stores raw payload in `webhook_log`, updates `webhook_last_seen_at`, returns 200; no pipeline yet. `scripts/spike.ts` sends a private reply with web_url + postback buttons and reads `is_user_follow_business` for SP-002/003.
Depends: P0-T03, P0-T04     UI: no

### P1-T01  Owner auth
Feature: F-001 (all), CL-014     Owns: src/lib/auth/*, src/app/(public)/sign-in/*, src/proxy.ts
Reads: 01-prd F-001; 02-design SCR-01, SCR-02; decisions D-012, D-013
Depends: P0-T02, P0-T03, P0-T04     UI: yes

### P1-T02  Dashboard shell
Feature: 02-design LAY-01 to LAY-05, C-27, C-28     Owns: src/app/(dashboard)/layout.tsx, src/components/nav/*, src/components/banner-slot.tsx, placeholder pages for home, posts, alerts, settings
Reads: 02-design layout and nav sections; decisions D-019, D-020
Depends: P1-T01     UI: yes

### P1-T03  Connect Instagram (settings)
Feature: F-002 (all)     Owns: src/app/(dashboard)/settings/*, src/lib/meta/account.ts
Reads: 01-prd F-002; 02-design settings screen
Depends: P1-T02, P0-T05     UI: yes

### P2-T01  Rule matching library
Feature: F-004.4, F-004.5, CL-001     Owns: src/lib/rules/*
Reads: 01-prd F-004, CL-001; decisions D-027
Depends: P0-T01     UI: no     (can run in P1 batches)

### P2-T02  Posts list and rule editor
Feature: F-004 (all), CL-008, CL-011 (data only)     Owns: src/app/(dashboard)/posts/page.tsx, src/app/(dashboard)/posts/[mediaId]/edit/*, src/components/rules/*, src/lib/db/queries/rules.ts
Reads: 01-prd F-004, CL-008; 02-design SCR-04, SCR-05
Depends: P1-T03, P2-T01     UI: yes

### P3-T01  Comment pipeline
Feature: F-005, F-006.1, F-006.2, F-006.6, F-007, F-008, CL-005, CL-006 (insert side), CL-007     Owns: src/lib/pipeline/on-comment.ts, public-reply.ts, limits.ts, src/lib/db/queries/events.ts
Reads: 01-prd F-005 to F-008, section 5 flow, section 7
Notes: orchestrator wires it into the webhook route after merge (shared file).
Depends: P2-T02     UI: no

### P3-T02  Follow gate postbacks
Feature: F-006.3 to F-006.5, CL-002, CL-003, CL-004     Owns: src/lib/pipeline/on-postback.ts
Depends: P3-T01     UI: no

### P3-T03  Tracked links
Feature: F-010, CL-009     Owns: src/app/r/[code]/*, src/app/not-found or r-specific 404 (SCR-12), src/lib/db/queries/clicks.ts
Depends: P0-T04, P0-T02     UI: yes (404 page)

### P3-T04  Daily cron
Feature: F-011.1, F-011.2, CL-006, webhook_log purge     Owns: src/app/api/cron/daily/route.ts, src/lib/meta/token-refresh.ts, src/lib/alerts/rows.ts
Depends: P0-T05     UI: no

### P4-T01  Home and banners
Feature: F-009.4, F-011.3, F-011.4, CL-012     Owns: src/app/(dashboard)/page.tsx, src/components/stats/*, src/components/banners/*, src/lib/db/queries/stats.ts
Depends: P3-T01, P1-T02     UI: yes

### P4-T02  Per-post stats and event list
Feature: F-009.1 to F-009.3, CL-010     Owns: src/app/(dashboard)/posts/[mediaId]/page.tsx, src/components/events/*
Depends: P4-T01 (shares stats queries)     UI: yes

## Batches (parallel inside a batch, worktree per task)
| Batch | Tasks |
|---|---|
| B1 | P0-T01 |
| B2 | P0-T02, P0-T03, P2-T01 |
| B3 | P0-T04 |
| B4 | P0-T05 |
| Spike gate | Owner deploys `main`, runs SP-001 to SP-003 |
| B5 | P1-T01, P3-T03 |
| B6 | P1-T02, P3-T04 |
| B7 | P1-T03 |
| B8 | P2-T02 |
| B9 | P3-T01 |
| B10 | P3-T02, P4-T01 |
| B11 | P4-T02 |

## Shared files (orchestrator only)
package.json, lockfile, `.env.example`, `vercel.json`, `src/lib/db/schema.ts` after P0-T04, `src/app/api/webhook/route.ts` after P0-T05 (pipeline wiring), AGENTS.md, planning/*.

## Hooks audit
Present: lint on edit, block `.env*` commits, test-spec protection, Stop quick tests, progress on start, deny `rm -rf` and force-push. `main` pushes allowed by owner (D-031). Stop hook passes with no tests because `test` uses `--passWithNoTests`. Nothing missing.
