# Release notes: MVP (2026-12-06)

Mode: pure building (D-035). Gate per task: lint + typecheck + build, all green on `preview`. No automated tests, no blind verifier, nothing exercised against a real database or Meta yet.

## Built
| Feature | What |
|---|---|
| F-001 | Username + scrypt-hash login, per-IP lockout + global slow-down, 30-day signed cookie, setup-error screen, sign-out, proxy redirect |
| F-002 | Settings: paste token, validate, subscribe webhooks, encrypted storage, replace with confirm, token health, webhook URL panel |
| F-003 | Webhook GET verify, POST signature over raw bytes, raw log, last-seen |
| F-004 | Posts list (latest 25), rule editor (4 match modes, re2js regex, chips, defaults, test box), one live rule per post, pause/delete |
| F-005 to F-008 | Comment pipeline: own-post scoping, own-comment skip, `processing` insert before 200, dedup, 750/h limit, DM with link or gate button, random public reply, failures + throttled alerts |
| F-006.3 to F-006.5 | Follow-gate postbacks: unlock, 3 checks then final message, fail closed when status unavailable |
| F-009 | Home totals (7/30 days), per-post stats on posts list, post detail with event list, outcome filter, pagination |
| F-010 | `/r/<code>` tracked links, preview bots not counted, 404 page |
| F-011 | Daily cron: token refresh, stuck `processing` cleanup, alerts, 30-day log purge; banners for token and webhook health |
| Also | Alerts page (mark read), spike CLI (`npm run spike`) for SP-001 to SP-003 |

## Not done yet
- Spikes SP-001 to SP-003 (owner, real account).
- Tests: `04-test-spec.md` is unticked (D-035).
- v1: PWA push (F-012.1 to F-012.3), MCP (F-013), README / self-host guide (F-014), rule helpers (F-015).

## Known gaps and weakest parts
- Migrations never applied to a real Postgres (sandbox had no Docker daemon). First `npm run db:migrate` on Supabase is the real check.
- Meta comment webhooks carry no timestamp, so `skipped_expired` rarely triggers.
- `/r/<code>` 404 renders by fetching an internal page; works but is unusual.
- Alerts page: no day groups; detail sheet, public-reply column and filter counts missing on post detail.
- Mobile top bar shows app name, no back caret on nested pages.
- Sign-in tagline "comment a keyword, get a dm" is placeholder copy.

## Next steps
1. Supabase: run migrations, set the `autoreply_app` password, build `DATABASE_URL`.
2. Vercel: import repo, set env vars, deploy `main`.
3. Meta app + spikes. 4. Testing pass. 5. v1 features.
