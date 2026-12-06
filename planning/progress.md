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
| 9 | Claude.ai web connector may need OAuth for MCP | Static token in Claude Code first; revisit in v1 |
