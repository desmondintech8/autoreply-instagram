Status: Locked (2026-11-28)

# 00 Brief: autoreply-instagram

## One-line pitch
A self-hosted, $0, open-source ManyChat for Instagram: someone comments a keyword on a specific reel, they get a DM with the resource (optionally only if they follow you), and every attempt is logged so you can see which reel performs, from a small dashboard or by asking Claude through MCP.

## Problem and who has it
- Creators use comment-to-DM ("comment BALLOON and I'll DM you the guide") to grow and capture leads.
- ManyChat Free caps at 25 active contacts a month; paid plans start around $14/mo and grow with every viral reel.
- Closed tools keep your data; you can't easily ask "which reel converted best?" in your own words.
- First user: the maintainer's own creator account. Later: any creator who self-hosts the repo.

## Users and roles
| Role | Who | Access |
|---|---|---|
| Owner | One person per deployment | Full dashboard, settings, MCP token |
| Commenter | Any Instagram user commenting on the owner's posts | No app access; interacts only via IG comments and DMs |
| MCP client | Claude (or any MCP client) using the owner's token | Read-only analytics |

Single-tenant by design: one deployment serves one Instagram professional account. Nothing personal lives in code; it lives in env vars and the database, so the repo can go public.

## Core loop
1. Owner posts a reel on Instagram.
2. In the dashboard, owner picks that reel and sets: keyword rule (contains, whole word or regex), DM message, resource link, follow required yes/no.
3. A user comments on that reel.
4. If the comment matches that reel's rule (and only that reel's), the app DMs them. With follow gate on: "follow me, then tap the button" and it re-checks before sending the link.
5. Owner checks per-reel results (who, when, sent, gated, failed, clicked) in the dashboard or by asking Claude.

## Success (measurable)
- S1: 95%+ of matched comments get a DM within 10 seconds (excluding Meta outages).
- S2: 0 DMs triggered by a keyword that belongs to a different reel.
- S3: 0 duplicate DMs for the same comment.
- S4: 100% of matched comments logged with reel, username, timestamp, outcome and failure reason.
- S5: $0 per month running cost at single-creator volume.
- S6 (v1): a developer can self-host from the README in about an hour.

## Non-goals and cut list
| Item | Tier | Why |
|---|---|---|
| AI auto-replies in DMs | Later | Deferred until the core loop works |
| Multiple IG accounts / SaaS for other people | Later | Needs Meta Advanced Access and Business Verification |
| Story replies, DM-keyword triggers, broadcasts, drip sequences | Later | Not in the core loop |
| Visual flow builder | Cut | Overkill for keyword to DM |
| Facebook, WhatsApp, TikTok | Cut | Instagram only |
| Unofficial or scraping APIs | Cut | Account ban risk; official Meta API only |

## Risks and open questions
| ID | Risk | Impact | Mitigation |
|---|---|---|---|
| R-001 | Meta's webhook docs say comment webhooks need the app set to Live and Advanced Access, while the App Review page says own-account apps only need Standard Access. Unclear which wins. | High | Spike on day 1 with a real comment. No polling fallback (owner decision). If the spike fails, stop and decide with the owner |
| R-002 | Follow status (`is_user_follow_business`) needs messaging consent; a comment alone is not enough | High | DM with a button; check follow status after the tap. Spike to confirm the tap grants consent; fallback: ask them to reply "done" |
| R-003 | Advanced Access needs Business Verification with registered company documents | High if R-001 fails | Out of scope for now; part of the R-001 stop-and-decide |
| R-004 | Long-lived token expires after 60 days, failing silently | High | Daily refresh job plus failure alert |
| R-005 | Vercel Hobby is non-commercial only | Medium | Fine for free lead magnets; revisit before client or paid use |
| R-006 | Supabase project may be shared with other apps | Low | Dedicated Postgres schema, no cross-project tables |
| R-007 | Comment text from strangers can carry prompt injection into Claude via MCP | Medium | MCP returns aggregates; raw text is limited and marked as untrusted |
| R-008 | Secrets leaking when the repo goes public | High | Env vars only, `.env.example` names only, hooks block `.env*` edits |
| R-009 | Meta limits: 750 private replies/hour, one private reply per comment, within 7 days, 24h messaging window | Low | Queue overflow, log as skipped with reason |

Resolved at gate:
- OQ-1: Business Verification is out of scope for now.
- OQ-2: Yes, post a public reply, picked at random from a few variants.
- OQ-3: Alerts in the dashboard, which is an installable PWA with web push. No polling, minimal CPU.

## Constraints
- Budget: $0/month.
- Hosting: Vercel Hobby.
- Must use: Next.js (App Router), TypeScript, Tailwind, Supabase (works inside an existing project via a separate schema), an MCP server for analytics.
- Instagram: official Instagram API with Instagram Login.
- Design: default theme defined in `02-design.md`, re-skinnable.
- Repo: GitHub `autoreply-instagram`, private now, open-source later with a setup README.
- Deadline: none set.
