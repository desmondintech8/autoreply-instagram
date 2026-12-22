# Progress

Phase: MVP built on `preview` (2026-12-06, pure build mode D-035). All 16 tasks merged; lint, typecheck, build green. See planning/release-notes.md. Verification (2026-12-06): blind reviews + end-to-end smoke run on real Postgres with a fake Meta API; fixes FX-1 to FX-4 merged; smoke re-run all PASS. Migrations 0000 to 0003. Next: Supabase migrate, Vercel deploy, spikes; 04-test-spec automated tests still not written.

| Doc | Status |
|---|---|
| 00-brief.md | Locked |
| 01-prd.md | Locked, amended (section 7 clarifications CL-001 to CL-015) |
| 02-design.md | Locked |
| 03-tech-stack.md | Locked |
| 04-test-spec.md | Locked: 303 tests (127 integration, 90 browser, 64 e2e, 13 unit, 9 manual) |
| decisions.md | D-001 to D-033 |
| ai-log.md | 6 corrections logged |
| AGENTS.md, CLAUDE.md, .claude/ | Written; hooks smoke-tested |

Scope: MVP = SP-001 to SP-003 + F-001 to F-011 (11 features). v1 = F-012 to F-015. Later = F-016 to F-021.

## UX batch (2026-12-15, branch `task/v1-ux-batch`, merged to `preview`)
Fixes: segmented control no-wrap, add rule button in the rule column, full failure reason plus Meta error on post detail, sign-in tagline. Features: DM preview in the rule editor, setup checklist on Home, start a rule from the last rule or another post's, retry failed and rate-limited DMs within 7 days (F-019), Posts sorting and two-line captions, leads CSV export (`/api/export/leads`), web push and installable PWA plus a post-spike alert at 20 matched comments an hour (F-012). lint, typecheck and build green; checked locally against a fake Meta API. No schema change. Push needs `VAPID_*` env vars (`npm run vapid`). Automated tests still deferred (D-035).

## README and easy setup (2026-12-22, branch `task/v1-readme-setup`)
README.md written (F-014): video slot, features, tech stack, setup in six steps, MCP, contributors, star history. `npm run setup` fills `.env.local` (secrets, password hash, VAPID, timezone); `npm run db:setup` runs migrations, sets the `autoreply_app` password and writes `DATABASE_URL` from one pasted Supabase session pooler string (tested on local Postgres only, not on Supabase yet). `.env.example` commented as required, optional and developer only. Vercel region `sin1`. MCP secret link `/api/mcp/<MCP_TOKEN>` for claude.ai custom connectors (D-042). Public `/privacy` page for Meta Live mode (D-043).

## Caption check (2026-12-22, branch `task/v1-caption-check`, D-044)
"check a caption" box under drafts on the Posts page and MCP tool `check_caption`: paste a planned caption, see which draft auto-attaches, with notes for a match inside a longer word, a paused draft, or a second matching draft. Same matcher as auto-attach (`src/lib/rules/drafts.ts`). Drafts were MCP only at this point; see Draft editor below.

## Draft editor (2026-12-22, branch `task/v1-draft-editor`, D-045)
"new draft rule" button on Posts opens the rule editor in draft mode (caption phrase field plus caption check); drafts list has edit links and a paused badge. Routes `/posts/drafts/new`, `/posts/drafts/<id>/edit`.

## Unified login and follow gate (2026-12-23, branch `task/v1-unified-login`, D-046, D-047)
Works with tokens from Meta's Unified login as well as Instagram Login. Followers Meta can already confirm skip the gate DM. README step 1 and 5 rewritten for new Meta apps. `npm run db:setup` confirmed on a real Supabase project. No schema change.

Spike results with a Unified login token: SP-003 passed (private reply with web_url and postback buttons delivered). SP-002 not passed yet: profile lookup returned error 230 after a button tap and after a typed reply, while no app was subscribed to the account's webhooks; repeat once connected. SP-001 not run yet.

## Next step
1. Owner prepares: Meta developer app, IG account set to Creator/Business and public, a second IG account for commenting, Supabase project access, Vercel account, GitHub private repo `autoreply-instagram`.
2. des-build Phase 0: SP-001 (comment webhook with Standard Access + Live mode), SP-002 (postback grants follow-status consent), SP-003 (button in private reply). If SP-001 fails: stop and ask the owner (no polling, D-005).
3. Also check in Phase 0: which secret signs webhooks (Meta app vs Instagram app secret), Supavisor login with role `autoreply_app`.

## Open questions (non-blocking; builder uses the default, verifier does not assert)
| # | Question | Default |
|---|---|---|
| 1 | CL-002 final "no more checks" message: button? | Text only, no button, no link |
| 2 | CL-003 follow status unreadable: reply to commenter? | Reply "having trouble checking, tap again in a bit" with the same button |
| 3 | CL-007 at the 750 cap: are unlock DMs still sent? | Yes (they are not private replies) |
| 4 | CL-008 new rule after delete: commenter who got a DM under the old rule? | Can get one under the new rule (dedup is per rule) |
| 5 | CL-009 link-preview bot list | `facebookexternalhit`, `Facebot`, `meta-externalagent` user agents |
| 6 | CL-011 14-day window timezone | Owner timezone |
| 7 | CL-012 setup banner wording | Builder proposes, owner reviews in screenshots |
| 8 | CL-006 `stuck_processing` alert | Yes, same as other DM failures (throttled 1/hour) |
| 9 | Claude.ai web connector may need OAuth for MCP | Resolved by D-042: secret link `/api/mcp/<MCP_TOKEN>`; OAuth later |
