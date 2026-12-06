# AI log

Where the AI went wrong and how it was corrected.

| Date | Phase | What the AI did | What was wrong | How it was corrected |
|---|---|---|---|---|
| 2026-11-28 | Research (pre-planning chat) | Said Standard Access is enough for own-account comment-to-DM, with no caveat | Meta's webhook docs say `comments` webhooks need the app in Live mode and Advanced Access; the App Review page says own-account apps need only Standard Access. The docs conflict | Raised with owner at the brief gate; logged as R-001; SP-001 spike decides before any feature work |
| 2026-11-28 | Brief | Proposed polling every 1 to 2 min as the R-001 fallback | Owner does not want polling; also Vercel Hobby cron runs at most daily, so polling would need an outside scheduler | Polling removed (D-005); a failed SP-001 means stop and decide with owner |
| 2026-11-28 | PRD | Drafted F-001 as an email magic link via Supabase Auth | Supabase default SMTP allows 2 emails/hour to team addresses only, shared across the owner's projects; bad for self-hosters | Replaced with env username + scrypt hash login (D-012, D-013) |
| 2026-11-28 | Design draft | Chose a bottom nav on mobile and a mint PWA theme colour | Owner prefers a hamburger menu on top | Navy top app bar + drawer, navy theme colour (D-019, D-020) |
| 2026-11-28 | Design and stack drafts | Design said ESLint blocks Lucide and the stack used `/api/webhooks/instagram` without a `src/theme/` folder | Contradicted the stack (Biome) and the PRD route naming | Aligned: Biome `noRestrictedImports`, route `/api/webhook`, `src/theme/` in the repo map |
| 2026-11-28 | Guardrails | Proposed denying all `.env*` access and pushes to `main` (des-plan defaults) | Too strict for a solo project; slows setup | Owner chose: env files editable but never committed, `main` pushes allowed in batches (D-031, D-032) |
| 2026-12-06 | Build P0 | Builders ran builds against a symlinked node_modules (Turbopack failed) and the DB client created its pool at import time (build without env would fail) | Environment setup and eager init | Each worktree now gets its own npm ci; DB client made lazy by orchestrator |
| 2026-12-06 | Build P0-T04 | DB enum match_mode omitted whole_word | F-004.2 lists four match modes | Orchestrator added whole_word and migration 0002 |
| 2026-12-06 | Build verification | Builders shipped without tests (D-035); smoke run + blind reviews found: drizzle migrate failed on fresh DB, click subquery bound to clicks.id (267% rate), postback mid not deduped, delivered DM could flip to failed, swallowed ingest errors, http links accepted, false refresh alert, lockout sliding window and burst race, posts table overflow | Missing runtime checks; spec details missed | Fix rounds FX-1 to FX-4 by builders; smoke re-run passed all steps |
| 2026-12-06 | Change requests N-1 to N-4 | MCP untrusted wrapper not escaped (breakout), preview list dominated by first keyword, mixed camel/snake case in MCP, missing caption on rule-less post | Gaps found by smoke run | FX-5 fixed all |
