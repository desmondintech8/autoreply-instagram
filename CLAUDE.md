@AGENTS.md

## Claude Code specifics
- Build with the `des-build` skill (plan mode build order, parallel builders in worktrees, blind verifier with browser screenshots).
- When a session gets long or a phase ends, run `des-handoff` and write to `planning/handoffs/`.
- Orchestrator runs on the strongest available model.
- Hooks in `.claude/settings.json`: block committing `.env*` files, block test-spec edits other than Status ticks, lint each edited file with Biome, run unit tests on stop, print `planning/progress.md` on session start. `rm -rf` and force-push are denied.
