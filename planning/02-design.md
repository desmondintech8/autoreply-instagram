Status: Locked (2026-11-28)

# 02 Design: autoreply-instagram

Source: `00-brief.md` (Locked), `01-prd.md` (Locked), the default theme brand guidelines (source of truth for look and feel; re-skin via CT-00). IDs: BP, CT, TY, SPC, RAD, EL, BRK, LAY, SCR, C, IC, CP, A11Y, MO, PWA, OQD.

Scope: light theme only (dark mode is Later, matching the brand doc's "Future"). Phone and desktop are equal priority. Installable PWA. UI kit: shadcn/ui + Tailwind restyled to brand tokens. Icons: Phosphor only (`@phosphor-icons/react`), never Lucide.

## 1. Brand personality applied to a dashboard

| ID | Brand trait | In this dashboard |
|---|---|---|
| BP-01 | Techy but not intimidating | Plain-language outcome labels ("gate pending", not `gate_pending`); raw codes only in detail views, in mono |
| BP-02 | Direct, no fluff | One primary action per view; numbers first, explanations one line max; no charts (Claude via MCP does analysis, per PRD cut list) |
| BP-03 | Casual but credible | Lowercase-friendly microcopy, but errors always say what broke and what to do next |
| BP-04 | Playful, quietly ambitious | Amber used sparingly as the "spark": primary buttons, active nav, focus halo, keyword highlights, one navy highlight card on home |
| BP-05 | Flat and clean | Mint White page, white surfaces, 1px borders, no harsh shadows, no gradients, max 2 colours per component |

## 2. Colour tokens

### 2.1 Single source of truth (re-skin rule)
- CT-00: Every colour value lives in one file: `src/theme/tokens.ts`. Root layout emits it as CSS variables on `:root` (server-rendered `<style>`, no flash). `app/manifest.ts` imports the same file for `theme_color` / `background_color`. Tailwind theme and shadcn components reference only `var(--token)`, never hex.
- Self-hosters re-skin by editing `tokens.ts` only (plus swapping `public/icons/*` and, optionally, `src/theme/fonts.ts` for the typeface, because `next/font` needs literal options).
- Guard: CI grep fails on any hex colour literal in `src/` outside `src/theme/`. Biome `noRestrictedImports` blocks `lucide-react` (lint tool per 03-tech-stack.md).
- README (F-014) documents this as "change the look in one file".

### 2.2 Brand tokens (from the brand doc, names kept)
| ID | Token | Hex | Role |
|---|---|---|---|
| CT-01 | `--color-black` | #131313 | Charcoal Black; reserved for scrim tint, rarely text |
| CT-02 | `--color-amber` | #FFBD59 | Amber Gold; fills with navy text, highlights, focus halo, active indicators. Never text on light, never a large background |
| CT-03 | `--color-navy` | #323B60 | Navy Blue; primary text, side nav, secondary button, highlight card |
| CT-04 | `--color-slate` | #6A7F87 | Slate Blue; icons, input borders, large text only (fails AA for small text) |
| CT-05 | `--color-mint` | #F3F9F9 | Mint White; page background |

### 2.3 Semantic tokens
Contrast ratios computed with the WCAG 2.x relative luminance formula. AA targets: 4.5 normal text, 3.0 large text and non-text UI.

| ID | Token | Hex | Typical background | Ratio | Use |
|---|---|---|---|---|---|
| CT-10 | `--bg` | #F3F9F9 | n/a | n/a | Page background (mint) |
| CT-11 | `--surface` | #FFFFFF | on `--bg` | n/a | Cards, tables, inputs |
| CT-12 | `--surface-raised` | #FFFFFF | on scrim | n/a | Dialogs, sheets, popovers, toasts; separated by `--border-strong` + `--shadow-float` |
| CT-13 | `--surface-muted` | #E6EFF0 | on `--surface` | n/a | Table header, hover rows, skeleton, switch off track |
| CT-14 | `--surface-highlight` | #FFF4DE | on `--surface` | n/a | Amber tint: keyword chips, empty-state icon circle |
| CT-15 | `--border` | #D3E0E2 | `--bg` | 1.27 | Decorative dividers and card edges only (not a state carrier) |
| CT-16 | `--border-strong` | #6A7F87 | `--surface` / `--bg` | 4.20 / 3.95 | Input, select, chip-input, switch-off borders (passes 3:1 non-text) |
| CT-17 | `--text` | #323B60 | `--surface` / `--bg` | 10.88 / 10.22 | All primary text (AAA) |
| CT-18 | `--text-muted` | #56686F | `--surface` / `--bg` / `--surface-muted` | 5.82 / 5.47 / 4.98 | Helper text, captions, table headers. Darkened slate because slate #6A7F87 is 3.95 on mint (fails) |
| CT-19 | `--text-on-navy` | #F3F9F9 | `--color-navy` | 10.22 | Text in side nav and highlight card |
| CT-20 | `--text-on-navy-muted` | #C9D6D8 | `--color-navy` | 7.30 | Secondary text in side nav (slate on navy is 2.59, fails) |
| CT-21 | `--primary` | #FFBD59 | n/a | n/a | Primary button fill, selected segment, active nav item fill |
| CT-22 | `--primary-foreground` | #323B60 | `--primary` | 6.57 | Text and icons on amber |
| CT-23 | `--primary-hover` | #F5AC3D | navy text on it | 5.62 | Primary hover fill |
| CT-24 | `--primary-active` | #EBA02F | navy text on it | 4.97 | Primary pressed fill |
| CT-25 | `--secondary` | #323B60 | amber text on it | 6.57 | Secondary button fill |
| CT-26 | `--secondary-hover` | #283050 | amber text on it | 7.78 | Secondary hover |
| CT-27 | `--secondary-active` | #1F2640 | amber text on it | 8.99 | Secondary pressed |
| CT-28 | `--nav-hover` | #3C4672 | mint / amber text on it | 8.54 / 5.48 | Side nav hover and active item |
| CT-29 | `--ring` | #323B60 | `--bg` / `--surface` | 10.22 / 10.88 | Focus outline on light (carries the contrast) |
| CT-30 | `--ring-halo` | #FFBD59 | inside the ring gap | n/a | Brand halo between element and ring (decorative) |
| CT-31 | `--ring-on-navy` | #FFBD59 | `--color-navy` | 6.57 | Focus outline inside side nav |
| CT-32 | `--success` | #1D6B47 | `--success-tint` / `--surface` / `--bg` | 5.63 / 6.47 / 6.08 | Success text and icons |
| CT-33 | `--success-tint` | #E3F3EA | n/a | n/a | Success badge and banner fill |
| CT-34 | `--warning` | #8A5300 | `--warning-tint` / `--surface` / `--bg` | 5.67 / 6.33 / 5.95 | Warning text and icons |
| CT-35 | `--warning-tint` | #FFF1D6 | n/a | n/a | Warning badge and banner fill |
| CT-36 | `--danger` | #B3261E | `--danger-tint` / `--surface` / `--bg` | 5.55 / 6.54 / 6.14 | Error text, destructive ghost text, destructive fill (white text 6.54) |
| CT-37 | `--danger-tint` | #FCE8E6 | n/a | n/a | Danger badge and banner fill |
| CT-38 | `--danger-hover` | #962018 | white text on it | 8.34 | Destructive button hover |
| CT-39 | `--info` | #2B5C8A | `--info-tint` / `--surface` / `--bg` | 5.95 / 7.00 / 6.58 | Info text and icons |
| CT-40 | `--info-tint` | #E3EEF8 | n/a | n/a | Info badge and banner fill |
| CT-41 | `--neutral` | #4E6068 | `--neutral-tint` / `--surface` | 5.58 / 6.57 | Skipped outcomes, paused, "rule deleted" |
| CT-42 | `--neutral-tint` | #E6EEF0 | n/a | n/a | Neutral badge fill |
| CT-43 | `--scrim` | rgb(50 59 96 / 0.45) | n/a | n/a | Dialog and sheet overlay |
| CT-44 | `--highlight` | #FFBD59 | navy text on it | 6.57 | `<mark>` for matched keyword in comment text and regex test; `::selection` |

Amber rule (CT-02): amber on mint is 1.56 and on white 1.66, so amber is never used for text, icons or thin lines on light surfaces. Amber always pairs with navy text (6.57) or sits next to a navy element that carries the contrast.

### 2.4 Event outcome status (always text + icon, never colour alone)
Badge = tint fill + status fg text + Phosphor icon (regular, 14px). Every fg/tint pair passes AA (>= 5.55).

| ID | Outcome | Label (UI) | Tone | Icon | fg / tint ratio |
|---|---|---|---|---|---|
| CT-50 | `sent` | sent | success | `PaperPlaneTilt` | 5.63 |
| CT-51 | `unlocked` | unlocked | success | `LockKeyOpen` | 5.63 |
| CT-52 | `gate_pending` | gate pending | info | `HourglassMedium` | 5.95 |
| CT-53 | `gate_exhausted` | gate exhausted | warning | `LockKey` | 5.67 |
| CT-54 | `failed` | failed | danger | `XCircle` | 5.55 |
| CT-55 | `skipped_duplicate` | duplicate | neutral | `CopySimple` | 5.58 |
| CT-56 | `skipped_rate_limit` | rate limited | warning | `Gauge` | 5.67 |
| CT-57 | `skipped_expired` | too old | neutral | `ClockCounterClockwise` | 5.58 |
| CT-58 | rule status: active / paused / no rule / rule deleted | active / paused / no rule / rule deleted | success / neutral / neutral (outline) / neutral | `Lightning` / `Pause` / `Circle` / `Trash` | 5.63 / 5.58 / 6.57 on surface / 5.58 |

## 3. Typography

| ID | Item | Spec |
|---|---|---|
| TY-01 | Font | Montserrat via `next/font/google` in `src/theme/fonts.ts`: `Montserrat({ subsets: ['latin'], weight: ['500','600','700'], display: 'swap', variable: '--font-sans' })`. Applied on `<html>`. |
| TY-02 | Mono | System stack `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (no extra font download): regex, link codes, Meta error codes, token last 4, MCP URL |
| TY-03 | Accent fonts | None. Only Montserrat is loaded |
| TY-04 | Weights | 700 headings and stat values; 600 labels, buttons, nav, badges; 500 body and table cells (see OQD-1) |
| TY-05 | Numbers | `font-variant-numeric: tabular-nums` on stats, tables, counters |
| TY-06 | Case | Sentence or lowercase; no all-caps, no uppercase tracking labels (amber does emphasis) |
| TY-07 | Mobile inputs | Input, textarea and select text is 16px below `lg` so iOS does not zoom on focus |

UI type scale (Tailwind `fontSize` tokens; px / line height / weight):

| ID | Token | Size | Line height | Weight | Use |
|---|---|---|---|---|---|
| TY-10 | `display` | 40 mobile, 56 `lg+` | 1.1 | 700 | Sign-in only: product name. Brand display (64 to 80) toned down |
| TY-11 | `display-sub` | 18 | 28 | 600 | Sign-in only: tagline under display |
| TY-12 | `page-title` | 22 mobile, 24 `lg+` | 32 | 700 | One per page (h1) |
| TY-13 | `section-title` | 18 | 26 | 700 | Card and section headings (h2) |
| TY-14 | `card-title` | 16 | 24 | 600 | Sub-headings, dialog titles, empty-state titles (h3) |
| TY-15 | `body` | 14 | 20 | 500 | Default UI text, table cells |
| TY-16 | `body-lg` | 16 | 24 | 500 | Form inputs on mobile, comment text in detail sheet, 404 body |
| TY-17 | `label` | 13 | 18 | 600 | Form labels, table headers, nav labels (brand caption 13) |
| TY-18 | `caption` | 12 | 16 | 600 | Timestamps, helper text, badges, counters (minimum size in the app) |
| TY-19 | `stat` | 28 | 32 | 700 | Stat tile values |
| TY-20 | `button` | 14 | 20 | 600 | All buttons (brand 15px reduced for density; `lg` button on sign-in uses 15) |
| TY-21 | `mono` | 13 | 20 | 500 | Mono content |

Colour: headings and body `--text`; secondary `--text-muted`. Key words may sit on an amber `<mark>` (navy text), never amber text.

## 4. Spacing, radius, elevation, breakpoints, layout

### 4.1 Spacing (8px base, 4px half step for dense UI)
| ID | Token | px | Brand name | Typical use |
|---|---|---|---|---|
| SPC-1 | `space-1` | 4 | half step | Icon to label gap in badges, chip inner gap |
| SPC-2 | `space-2` | 8 | xs | Icon to label in buttons, chip column gap |
| SPC-3 | `space-3` | 12 | | Input padding x, chip row gap, list row gap |
| SPC-4 | `space-4` | 16 | sm | Mobile page margin, card padding mobile, form field gap |
| SPC-6 | `space-6` | 24 | md | Card padding desktop, grid gap, section gap mobile |
| SPC-8 | `space-8` | 32 | | Desktop page padding, section gap desktop |
| SPC-12 | `space-12` | 48 | lg | Empty-state vertical padding, sign-in stack gap |
| SPC-20 | `space-20` | 80 | xl | Sign-in and 404 top offset on desktop only |

Tailwind's default 4px scale already matches; tokens above are the allowed subset.

### 4.2 Radius
| ID | Token | Value | Use |
|---|---|---|---|
| RAD-1 | `--radius-sm` | 4px | Mono code blocks, `<mark>`, thumbnail media-type overlay |
| RAD-2 | `--radius` | 6px | Base: buttons, inputs, select, cards, tables, banners, thumbnails, toasts |
| RAD-3 | `--radius-lg` | 12px | Dialogs, sheets (top corners of mobile bottom sheet) |
| RAD-4 | `--radius-pill` | 9999px | Badges, keyword chips, filter chips, switch, segmented control, unread count |

### 4.3 Elevation (flat)
| ID | Level | Spec | Use |
|---|---|---|---|
| EL-0 | Flat | No shadow, no border | Page, nav backgrounds |
| EL-1 | Bordered | `--surface` + 1px `--border` | Cards, tables, banners, list groups |
| EL-2 | Float | `--surface-raised` + 1px `--border-strong` + `--shadow-float: 0 4px 16px rgb(50 59 96 / 0.08)` | Dialogs, sheets, popovers, select menus, toasts only |

No other shadows. No shadow on hover. Sticky bars get a 1px `--border` edge, not a shadow.

### 4.4 Breakpoints (Tailwind defaults)
| ID | Name | Min width | Layout |
|---|---|---|---|
| BRK-1 | base | 0 | Phone: navy top app bar with hamburger drawer, single column, 16px margins |
| BRK-2 | `sm` | 640 | Stat tiles may go 3-up; dialogs stop being full width |
| BRK-3 | `md` | 768 | Tables replace mobile list rows; still top app bar + drawer |
| BRK-4 | `lg` | 1024 | Side nav appears, top app bar and drawer hidden, rule editor goes 2-column |
| BRK-5 | `xl` | 1280 | Content hits max width; extra space is mint margin |

Also: `@media (pointer: coarse)` raises all control heights to 44px regardless of width (A11Y-04).

### 4.5 Navigation decision
- LAY-01 Decision (owner choice at gate, D-019): mobile (< `lg`) = navy top app bar with a hamburger that opens a navy left drawer; desktop (`lg+`) = left side nav, navy, 240px. No bottom nav. No amber top navbar in the dashboard.
- Why: owner prefers a hamburger on top; navy top bar on phone and navy side nav on desktop read as one system, and the PWA status bar matches (PWA-02).
- Why navy side nav on desktop: (a) tables need vertical space a top bar would take; (b) navy is the brand's "primary dark" for large areas, while the brand doc forbids amber as a large background, and an amber bar on every screen of a daily-use tool would dominate; (c) amber stays special for actions and the active item; (d) scales to future destinations.
- Where the brand's amber navbar is used: only on public pages with no app nav (SCR-12 tracked-link 404), as a slim 56px bar with the app mark. This keeps the brand signature without loading the dashboard with amber.
- LAY-02 Destinations (side nav and drawer, same order): home (`/`), posts (`/posts`), alerts (`/alerts`, with unread count), settings (`/settings`). Sign out: footer of the side nav (desktop) and of the drawer (mobile).
- LAY-03 Mobile top app bar: 56px + top safe area, navy fill, sticky. Left: hamburger `List` (24, mint, `aria-label="open menu"`, `aria-expanded`), replaced by back `CaretLeft` on nested pages (post detail, rule editor). Then page title (`page-title`, mint 700). Right: one icon action (mint). Unread alerts show an amber dot on the hamburger with `aria-label="open menu, 3 unread alerts"`.
- LAY-04 Focus mode: rule editor (SCR-05) on mobile shows a sticky bottom save bar (cancel + save).
- LAY-05 Drawer: navy sheet from the left, 280px (max 85vw), same item styles as the side nav (C-27), mint scrim at 40% over content; closes on item tap, scrim tap, `Esc` and route change; focus trapped while open and returned to the hamburger on close; open/close uses MO tokens and is instant under reduced motion.

### 4.6 Max widths and grids
| ID | Rule |
|---|---|
| LAY-10 | App content column: max 1280px (brand), centred in the area right of the side nav; padding 16 mobile, 24 `md`, 32 `lg+` |
| LAY-11 | Forms (settings sections, rule editor form column): max 720px |
| LAY-12 | Rule editor `lg+`: form column (max 720) + sticky right column 340px (preview + test box), 24 gap |
| LAY-13 | Sign-in card and 404 card: max 400px |
| LAY-14 | Stat tiles: 2-up base, 3-up `sm`, 4-up `lg`, 24 gap (16 on mobile) |
| LAY-15 | Settings `lg+`: in-content section nav 200px left + section content (max 720) |
| LAY-16 | Desktop 12-column grid, 24 gap (brand); mobile 4-column, 16 gap |
| LAY-17 | Safe areas: sticky bottom bars add `env(safe-area-inset-bottom)`; the navy app bar adds `env(safe-area-inset-top)` in standalone mode so the status bar area is navy |

## 5. Screens

Routes: `/sign-in`, `/`, `/posts`, `/posts/[mediaId]`, `/posts/[mediaId]/rule`, `/alerts`, `/settings` (index on mobile, redirects to `/settings/instagram` on `lg+`), `/settings/instagram`, `/settings/token`, `/settings/push`, `/settings/mcp`, `/r/[code]` (404 when unknown). Every dashboard route has `loading.tsx` (skeleton) and `error.tsx` (C-23 error state with retry).

| ID | Screen | Features |
|---|---|---|
| SCR-01 | Sign-in | F-001.1, .1c, .1d, .1e |
| SCR-02 | Sign-in setup error | F-001.1b |
| SCR-03 | Home / overview | F-009.4, F-011.3, F-011.4, F-015.2 |
| SCR-04 | Posts list with per-post stats | F-004.1, F-009.2, F-015.1 |
| SCR-05 | Post rule editor + test a comment | F-004.2 to F-004.7, F-006, F-007, F-015.1 |
| SCR-06 | Post detail event list | F-009.1, F-009.3, F-010.3, F-007.3 |
| SCR-07 | Settings: Instagram connection | F-002 |
| SCR-08 | Settings: token health | F-011 |
| SCR-09 | Settings: push alerts | F-012.1, F-012.2 |
| SCR-10 | Settings: MCP info | F-013 |
| SCR-11 | Alerts list | F-012.3, F-012.4, F-006.5, F-008.3 |
| SCR-12 | Tracked-link 404 (public) | F-010.2 |

### SCR-01 Sign-in
- Purpose: owner-only access.
- Components: app mark (64px), `display` product name, `display-sub` tagline, card (EL-1) with username input, password input (show/hide `Eye`/`EyeSlash`), primary `lg` button "sign in" full width, form-level error.
- States: loading = button spinner "signing in", inputs disabled; wrong credentials = CP-20 inline above button (role=alert), password cleared, focus to password; locked (F-001.1d) = CP-21; slow-down = button stays loading up to 2s (no special copy); success = redirect to `/`.
- Mobile: single column, 16 margins, top offset 48, button 48px tall. Desktop: centred card max 400, top offset 80. No nav.

### SCR-02 Sign-in setup error (state of SCR-01)
- Purpose: tell a self-hoster which env var is missing, never its value.
- Components: same header; danger banner (C-20, role=alert) CP-22 with variable name in mono; list of all failing variables; link "how to set env vars" to README anchor (`ArrowSquareOut`). Form hidden (not just disabled).
- States: no loading (server-rendered); no empty state.
- Mobile/desktop: identical to SCR-01 layout.

### SCR-03 Home / overview
- Purpose: health at a glance plus totals across all posts.
- Components (top to bottom): banners stack (C-20: B-01 to B-04, CP-30 to CP-33); `page-title` "home" + segmented control (C-11) "7 days / 30 days" (URL `?days=7|30`); highlight card (C-12 navy variant) "delivered" (sent + unlocked); stat tiles (C-13): matched, gate pending, gate exhausted, failed, skipped (sub-line: duplicate / rate limited / too old counts), unique clicks, click rate (OQD-2); v1 card "new posts without a rule" (up to 5 list rows with "add rule" ghost button, F-015.2).
- Empty: no account = info empty state CP-01 with "connect instagram" primary; account but no rules = CP-02; rules but no events in range = tiles show 0 plus CP-03 caption under tiles.
- Loading: skeleton tiles (same grid), banner area reserves nothing (banners pop in above; no layout jump below because they render server-side).
- Error: tiles show "n/a" with C-23 inline error card and "try again".
- Mobile: tiles 2-up, highlight card full width first, segmented control full width under title. Desktop: highlight card spans 2 columns of 4, tiles fill the rest.

### SCR-04 Posts list
- Purpose: latest 25 media, which have a rule, and how each performs.
- Components: `page-title` "posts" + ghost icon button "refresh from instagram" (`ArrowsClockwise`); desktop table (C-15) columns: thumbnail (48), caption start (1 line) + type + date, rule status badge (CT-58), matched, delivered, pending, exhausted, failed, skipped, unique clicks, click rate, row menu (`DotsThree`: edit rule, copy rule to another post (v1), view events). Mobile list row (C-16): thumbnail, caption 2 lines, date, rule badge, stat strip "12 matched, 10 delivered, 40% clicks", `CaretRight`.
- Row action: post with rule opens SCR-06; post without rule opens SCR-05 (create).
- Empty: no media returned = CP-04; no account = CP-01.
- Loading: 6 skeleton rows; refresh = icon button spinner, rows stay.
- Error: Instagram fetch failed = danger banner with Meta message (CP-41) above cached rules (rules are stored locally with thumbnail and caption, so the list still renders posts that have rules).
- Mobile vs desktop: list rows below `md`; table `md+` with numeric columns hidden below `lg` except matched, delivered, click rate.

### SCR-05 Post rule editor
- Purpose: create or edit the one rule for a post and check matching before saving.
- Components (form order): post preview (thumbnail 9:16 + caption start + permalink `ArrowSquareOut`); active switch (C-09); keywords chip input (C-07, hidden when match mode is regex); match mode select (C-08) with helper per mode; regex input (mono, shown only for regex, 200 char counter); DM text textarea (C-06, counter); resource URL input (`LinkSimple`); button label input (default "get it"); follow required switch, which reveals gate text textarea (prefilled CP-50) and read-only note of the button text "I followed ✅" and the retry text CP-51; public reply switch, which reveals variant list (1 to 10 inputs, add `Plus` / remove `Trash`, prefilled CP-60 to CP-64); "test a comment" box (C-25): textarea + live result; actions: primary "save rule", ghost "cancel", overflow menu with "copy to another post" (v1, DLG-03) and ghost-destructive "delete rule" (DLG-02).
- Test box runs the same server matcher as the webhook against the current unsaved fields, debounced 300ms.
- Validation (inline, on blur and submit): CP-42 to CP-47. Server rejection of a second rule shows CP-45 with link to the existing rule.
- Empty: new rule = defaults filled, keywords empty with hint "add 1 to 20 keywords".
- Loading: skeleton form; save = button spinner "saving", form inert.
- Error: summary box at top (C-20 danger, role=alert) with links to each invalid field; focus moves to it.
- Unsaved changes: leaving prompts DLG-04.
- Mobile: single column; test box directly after keywords/match mode; sticky save bar (cancel + save) at the bottom. Desktop: 2 columns (LAY-12); right column sticky with post preview and test box; actions in a sticky footer row of the form column.

### SCR-06 Post detail event list
- Purpose: who commented, when, and what happened, newest first.
- Components: header: thumbnail, caption start, rule status badge, keywords summary, primary-less actions: secondary "edit rule" (`PencilSimple`), ghost "copy rule" (v1); per-post stat strip (same metrics as SCR-04); outcome filter (C-26 filter chips, single select, "all" + 8 outcomes each with count, URL `?outcome=`); event table (desktop) columns: @username, comment (1 line, plain text, `dir="auto"`), time, outcome badge, reason, clicks ("clicked" + first click time, or "no click"), public reply ("replied" / "reply failed" / "off"); mobile list row: @username + time, comment 2 lines, outcome badge, reason caption. Row opens event detail sheet (C-21): all F-009.1 fields, gate checks "2 of 3", Meta error code and message in mono, DM / unlock / first click times, IG-scoped id with copy button.
- Deleted rule: header shows "rule deleted" badge, edit actions hidden, events remain (F-004.7).
- Empty: no events = CP-05; filter has none = CP-06 with "show all" ghost button.
- Loading: skeleton header + 8 rows; pagination "load more" (50 per page, cursor) with button spinner.
- Error: C-23 inline with retry.
- Mobile: list rows, filter chips scroll horizontally (scroll snap, fade edge). Desktop: table, filter chips wrap; detail opens as right sheet 420px.

### SCR-07 Settings: Instagram connection
- Purpose: paste and validate a long-lived token; one account only.
- Components: section title; connected state card: `InstagramLogo`, @username, account id (mono), token "ending in ...ab12" (mono, last 4 only), webhook subscription status per field (`comments`, `messages`, `messaging_postbacks`, each text + icon). Form: password-type input "long-lived token" (show/hide), helper with README link, primary "connect" (or "replace token" when connected, which opens DLG-01).
- States: validating = button spinner "checking with meta"; success = toast CP-80 and card updates; Meta error = inline danger under input with Meta's message (CP-40); subscription failure = warning banner listing failed fields with "retry subscribe".
- Empty: not connected = empty state CP-01 above the form.
- Mobile: stacked card then form. Desktop: section nav left (LAY-15).

### SCR-08 Settings: token health
- Purpose: see expiry and refresh history before DMs silently stop.
- Components: definition list card: expires (absolute + "in 41 days"), last refresh (time + success/failed text + icon), last refresh error (mono, danger), webhook last seen (relative + absolute), daily cron note (caption: "refresh runs daily"). Status summary badge: healthy (success) / expiring soon (warning, < 7 days) / refresh failed (danger) / no webhooks in 3 days (warning).
- Empty: no account = CP-01. Loading: skeleton list. Error: C-23.
- Same banners as home appear here too.
- Mobile/desktop: single card, max 720.

### SCR-09 Settings: push alerts
- Purpose: enable web push on this device and test it.
- Components: status row ("on for this device" / "off" with icon); primary "turn on alerts" (requests permission) or ghost "turn off"; secondary "send test" (enabled when on); install hint card when not installed on iOS (CP-08); list of alert types that push (F-012.3) as read-only text.
- States: permission denied = warning inline CP-48 with how to re-enable; unsupported = info CP-07, buttons hidden; sending test = spinner, then toast CP-83.
- Mobile/desktop: single column.

### SCR-10 Settings: MCP info
- Purpose: connect Claude to read-only analytics.
- Components: endpoint URL (mono, read-only input + copy `Copy`); token status text: "MCP_TOKEN is set" (success) or "MCP_TOKEN is not set, MCP is off" (warning); never shows the token value; config snippet code block (mono, `--surface-muted`) with placeholder `<your MCP_TOKEN>` + copy; tools list (5 tools, one-line description each, all marked "read-only" with `Eye`); note on untrusted comment text (F-013.3) in caption.
- States: copy = toast CP-84. No loading beyond page skeleton. No empty state (section always renders).
- Mobile/desktop: single column; code block scrolls horizontally inside its box.

### SCR-11 Alerts list
- Purpose: every alert (push or not) with read / unread.
- Components: `page-title` "alerts" + ghost "mark all read" (`Checks`); list rows: type icon (IC map), message, relative time + absolute in `title`/tooltip, unread = navy 8px dot + 600 weight + sr-only "unread"; tap marks read and, where relevant, links to the fix (settings or post). Grouped by day headers ("today", "yesterday", "26 Nov").
- Empty: CP-09. Loading: 6 skeleton rows. Error: C-23.
- Mobile: full-width rows. Desktop: card list max 720.

### SCR-12 Tracked-link 404 (public)
- Purpose: friendly dead end for unknown `/r/<code>` (F-010.2). Visited by commenters, not the owner.
- Components: slim amber navbar (56px, navy app mark only, brand navbar spec); card max 400: `LinkBreak` icon in highlight circle, title CP-90, body CP-91. No link to the dashboard, no owner details (nothing personal in repo, F-014.2), no nav.
- States: static, HTTP 404, no loading.
- Mobile/desktop: same centred card; desktop top offset 80.

## 6. Components

### 6.1 Global state rules (apply to every interactive component unless overridden)
| State | Rule |
|---|---|
| default | As specified per component |
| hover | Only with `@media (hover: hover)`; colour change only, 120ms (MO-1); no lift, no shadow |
| focus-visible | Ring A11Y-03: `outline: 2px solid var(--ring); outline-offset: 2px; box-shadow: 0 0 0 2px var(--ring-halo)` (amber fills the gap, navy outline outside). Inside side nav: `outline-color: var(--ring-on-navy)`, no halo. Never on mouse focus |
| active | Pressed colour token; no scale transform |
| disabled | `opacity: 0.5`, `cursor: not-allowed`, `aria-disabled` where focus must remain (e.g. explain why via tooltip); contrast exempt per WCAG |
| loading | Leading icon replaced by `CircleNotch` spinning; label changes to progressive verb ("saving"); width locked to avoid jump; `aria-busy="true"`; control not clickable |
| error | `--danger` 1px border (2px on focus), `WarningCircle` + message below in `--danger` caption, `aria-invalid="true"` |

Sizes: controls 40px tall on fine pointer, 44px on coarse pointer. Icon-only buttons are 40 or 44 square.

### 6.2 Component table
| ID | Component | Spec (default) | Hover | Active | Other states and notes |
|---|---|---|---|---|---|
| C-01 | Button primary | `--primary` fill, navy text `button`, radius 6, padding 0 16, optional leading icon 20; sizes sm 32 (fine pointer only), md 40/44, lg 48 (sign-in) | `--primary-hover` | `--primary-active` | One per view. Arrow (`ArrowRight`) only on navigational CTAs ("connect instagram", "open settings"), not on save/destructive |
| C-02 | Button secondary | `--secondary` navy fill, amber text | `--secondary-hover` | `--secondary-active` | Secondary actions next to a primary (edit rule, send test) |
| C-03 | Button ghost | Transparent, navy text, 1px navy border (brand ghost) | `--surface-muted` fill | `--border` fill | Cancel, refresh, mark all read. Variant ghost-destructive: danger text and border, `Trash` icon, hover `--danger-tint` |
| C-04 | Button destructive | `--danger` fill, white text | `--danger-hover` | `--danger-hover` | Only inside confirm dialogs (DLG-01, DLG-02) |
| C-05 | Input | `--surface`, 1px `--border-strong`, radius 6, h 40/44, px 12, `body` (16 on mobile), label above (`label`), helper below (`caption` muted) | border `--text` | n/a | Prefix icon slot; password variant with show/hide icon button; read-only variant `--surface-muted` with copy button; mono variant for regex and URLs |
| C-06 | Textarea | As input, min 3 rows, auto-grow to 8, counter bottom-right `caption` | border `--text` | n/a | Counter turns `--danger` with text "x over" when over limit; `aria-describedby` includes counter |
| C-07 | Keyword chip input | Input box containing chips; chip: pill h 32, `--surface-highlight` fill, navy `label` text, remove `X` 16 with 44x44 hit area (row gap 12); counter "3/20" | border `--text` | chip remove pressed: `--primary` fill | Enter or comma adds; paste splits on comma/newline; Backspace on empty input focuses last chip, second Backspace removes it; duplicates (case-insensitive) rejected with caption "already added"; at 20 the input is disabled with caption "max 20"; error when 0 on save; each chip remove has `aria-label="remove keyword balloon"`; chips list is `role="list"` |
| C-08 | Select (match mode) | shadcn Select, trigger like input with `CaretDown`; menu EL-2, items h 40/44, selected `Check` | trigger border `--text`; item `--surface-muted` | item `--border` | Options: contains / whole word / exact / regex, each with a one-line helper shown under the trigger; keyboard per Radix |
| C-09 | Switch | Track 44x24 pill; off: `--surface-muted` + 1px `--border-strong`, thumb slate; on: navy track, amber thumb; label left, whole row clickable (44 tall) | track border `--text` | n/a | `role="switch"` via Radix; state also in text ("on"/"off" caption) where meaning matters (active, follow required, public reply) |
| C-10 | Card | EL-1, radius 6, padding 16/24, optional header (`section-title`) + actions | n/a (not interactive) | n/a | Clickable cards are avoided; use list rows instead |
| C-11 | Segmented control | Pill container `--surface` + 1px `--border-strong`; options h 36 (44 coarse); selected: `--primary` fill, navy text 700, 1px navy inset border, icon `fill` weight if any | unselected `--surface-muted` | n/a | Radix ToggleGroup single (`role="radiogroup"`), arrow keys move; selection carried by fill + border + weight (not colour alone) |
| C-12 | Highlight card | Navy fill, amber `stat` value, mint `label`, mint caption (brand card) | n/a | n/a | Used once: home "delivered". Max 2 colours on navy (amber + mint) |
| C-13 | Stat tile | EL-1, padding 16, `label` muted, `stat` navy, `caption` muted sub-line | n/a | n/a | Loading: skeleton value; error: "n/a" + tooltip with reason; numbers formatted with thousands separator |
| C-14 | Post thumbnail | Sizes 48 square (lists), 9:16 at 96 wide (editor, detail); radius 6, 1px `--border`, `object-fit: cover`; media type overlay 20px bottom-right: navy 80% circle, white icon 12 (`FilmReel`, `Image`, `Images`) | n/a | n/a | Loading: `--surface-muted` block; error or expired CDN URL: `--surface-muted` with slate `FilmReel`; `alt` = caption start or "reel from 28 Nov" |
| C-15 | Table | EL-1 container, header row `--surface-muted`, header `label` muted, rows 52px, 1px `--border` dividers, numbers right-aligned tabular; sticky header | row `--surface-muted` (when row navigates) | row `--border` | Row navigation via a real link in the first cell, whole row clickable as a convenience; `scope="col"` headers; caption (sr-only) describes the table |
| C-16 | Mobile list row | `--surface`, min 72px, padding 12 16, leading thumbnail or icon, two text lines, trailing badge + `CaretRight`; groups in EL-1 with dividers | `--surface-muted` | `--border` | Whole row is one link (single tab stop); 44+ tall |
| C-17 | Outcome badge | Pill h 24, px 8, icon 14 + `caption` text, tint fill + status fg (CT-50 to CT-58) | n/a | n/a | Never colour only; icon `aria-hidden`; text is the accessible name |
| C-18 | Filter chip | Pill h 32 (44 coarse), 1px `--border-strong`, navy `label` + count in muted | `--surface-muted` | selected: `--primary` fill, navy text, navy 1px border, count navy | Single select group (`role="radiogroup"`); "all" first |
| C-19 | Toast | Sonner, EL-2, radius 6, status icon (status fg) + navy text + optional action; bottom-center above the sticky save bar if present (mobile), bottom-right (desktop) | n/a | n/a | 4s; error toasts 8s with close `X`; `aria-live="polite"` (errors `assertive`); never the only place a form error is shown |
| C-20 | Banner | Full width of content column, tint fill, 4px left bar in status fg, status icon 20, navy `body` text with bold lead, optional link action | link underline thickens | n/a | Variants info / warning / danger / neutral (offline). Not dismissible for token and webhook banners; `role="alert"` for danger, `role="status"` for others |
| C-21 | Sheet (event detail) | EL-2; mobile bottom sheet max 85vh, radius-lg top, drag handle; desktop right sheet 420px | n/a | n/a | Focus trap, Esc closes, focus returns to the row; title = @username |
| C-22 | Dialog | shadcn AlertDialog, EL-2, radius-lg, max 400, title `card-title`, body `body`, actions right (stacked full width on mobile, primary/destructive last) | n/a | n/a | DLG-01 replace token, DLG-02 delete rule, DLG-03 copy rule to post (v1, post picker list + "copy"), DLG-04 discard unsaved changes. Initial focus on the safe action (cancel / keep) |
| C-23 | Empty / error state | Centred, padding 48 24; 64px `--surface-highlight` circle with navy icon 32; `card-title`; `body` muted (max 2 lines); one button | n/a | n/a | Error variant: `--danger-tint` circle with danger `WarningCircle`, "try again" ghost button |
| C-24 | Skeleton | `--surface-muted` blocks, radius 6, matches final layout; pulse opacity 1 to 0.6, 1.2s | n/a | n/a | Static under reduced motion; container `aria-busy="true"` + sr-only "loading" |
| C-25 | Regex / keyword test result | Below test textarea; match: success tint, `CheckCircle`, "match" + the comment with matched part in `<mark>` (amber, navy text); no match: neutral tint, `XCircle`, "no match"; invalid: danger tint, `WarningCircle`, engine error in mono; checking: `CircleNotch` + "checking" | n/a | n/a | `role="status"` `aria-live="polite"`; empty textarea shows caption "type a comment to test" |
| C-26 | Outcome filter | Row of C-18 chips (8 outcomes + all); horizontal scroll on mobile with fade edges | as C-18 | as C-18 | Selection in URL; count per chip |
| C-27 | Side nav (desktop) | Navy, 240px, full height; top: logo slot (app mark 32 + app name mint 700); items h 44: icon 20 + `label` mint (`--text-on-navy`), radius 6 | `--nav-hover` fill | current: `--nav-hover` fill, 3px amber left bar, amber text, icon `fill` weight, `aria-current="page"` | Footer: settings shortcut is in list; "sign out" ghost-on-navy row (`SignOut`), muted `--text-on-navy-muted` caption with app version |
| C-28 | Mobile top app bar + drawer | Navy bar 56px + safe area (LAY-03); drawer per LAY-05 with C-27 item styles; hamburger and back icons 24 mint, 44px hit area | icon button `--nav-hover` fill | current drawer item: `--nav-hover` fill, 3px amber left bar, amber text, icon `fill`, `aria-current="page"`; hamburger shows amber unread dot | Drawer is a `dialog` with `aria-modal`; alerts item shows unread count pill (amber fill, navy `caption` 700) |
| C-29 | Top app bar (mobile) | LAY-03 | n/a | n/a | Back button `aria-label="back"` |
| C-30 | Settings section nav | Mobile: `/settings` index as C-16 rows (instagram, token health, push alerts, mcp, sign out). Desktop: vertical list 200px, current item `--surface` fill + 3px amber left bar + 700 | `--surface-muted` | as current | `aria-current="page"` |
| C-31 | Copy button | Ghost icon button `Copy`, swaps to `Check` for 1.5s + toast CP-84 | as C-03 | as C-03 | `aria-label="copy endpoint url"` (specific per use) |
| C-32 | Definition list | `label` muted term, `body` value, rows separated by `--border` | n/a | n/a | Token health, event detail |
| C-33 | Inline field error | `WarningCircle` 16 + `caption` danger text under the field | n/a | n/a | id referenced by the field's `aria-describedby` |

### 6.3 Icon mapping (Phosphor)
Weights: `regular` by default; `fill` for active / selected states (current nav item, selected segment). Sizes: 14 in badges, 16 inline with `caption`/`body`, 20 in buttons, side nav and drawer, 24 in the top app bar, 32 in empty states. Set defaults via `IconContext.Provider` (client) and import from `@phosphor-icons/react/ssr` in server components. All decorative icons `aria-hidden`; icon-only buttons need `aria-label`. shadcn components ship with Lucide; replace on install: ChevronDown to `CaretDown`, ChevronUp to `CaretUp`, ChevronRight to `CaretRight`, Check to `Check`, X to `X`, Loader2 to `CircleNotch`, Circle to `Circle`, then remove `lucide-react`.

| ID | Where | Phosphor icon |
|---|---|---|
| IC-01 | Nav: home | `House` |
| IC-02 | Nav: posts | `FilmReel` |
| IC-03 | Nav: alerts | `Bell` |
| IC-04 | Nav: settings | `GearSix` |
| IC-04a | Mobile menu open / close | `List` / `X` |
| IC-05 | Sign out / sign in | `SignOut` / `SignIn` |
| IC-06 | Back / row chevron / select | `CaretLeft` / `CaretRight` / `CaretDown` |
| IC-07 | Refresh from Instagram, retry subscribe | `ArrowsClockwise` |
| IC-08 | Row menu | `DotsThree` |
| IC-09 | Edit rule | `PencilSimple` |
| IC-10 | Delete rule, remove variant, rule deleted | `Trash` |
| IC-11 | Copy rule to another post (v1) | `CopySimple` |
| IC-12 | Copy to clipboard / copied | `Copy` / `Check` |
| IC-13 | Add variant, add rule | `Plus` |
| IC-14 | Remove chip, close | `X` |
| IC-15 | Show / hide password or token | `Eye` / `EyeSlash` |
| IC-16 | Resource URL field, tracked link | `LinkSimple` |
| IC-17 | Open on Instagram, README link | `ArrowSquareOut` |
| IC-18 | Navigational CTA arrow | `ArrowRight` |
| IC-19 | Spinner | `CircleNotch` (animated) |
| IC-20 | Media type: reel / image / carousel | `FilmReel` / `Image` / `Images` |
| IC-21 | Instagram connection | `InstagramLogo` |
| IC-22 | Token / token health | `Key` |
| IC-23 | Webhook last seen / webhook quiet | `Broadcast` |
| IC-24 | Push alerts on / off / test | `BellRinging` / `BellSlash` / `PaperPlaneRight` |
| IC-25 | Install hint (iOS) | `DeviceMobile` |
| IC-26 | MCP section, tools read-only | `Plugs` / `Eye` |
| IC-27 | Test a comment box | `ChatCircleText` |
| IC-28 | Follow required | `UserPlus` |
| IC-29 | Public reply | `ChatsCircle` |
| IC-30 | Match mode / regex | `TextAa` / `BracketsCurly` |
| IC-31 | Active rule / paused / no rule | `Lightning` / `Pause` / `Circle` |
| IC-32 | Outcomes | CT-50 to CT-57 (`PaperPlaneTilt`, `LockKeyOpen`, `HourglassMedium`, `LockKey`, `XCircle`, `CopySimple`, `Gauge`, `ClockCounterClockwise`) |
| IC-33 | Clicked / no click | `CursorClick` / `Minus` |
| IC-34 | Status: success / warning / danger / info | `CheckCircle` / `Warning` / `WarningCircle` / `Info` |
| IC-35 | Mark all read | `Checks` |
| IC-36 | Offline | `WifiSlash` |
| IC-37 | Alert types: token expiring, refresh failed, webhook quiet, DM failed, rate limit, follow status unavailable | `Key`, `Key`, `Broadcast`, `XCircle`, `Gauge`, `UserCircleDashed` |
| IC-38 | Empty states: no posts, no events, all clear | `FilmReel`, `ChatCircleDots`, `Confetti` |
| IC-39 | 404 tracked link | `LinkBreak` |
| IC-40 | Filter (if collapsed on narrow screens) | `FunnelSimple` |

### 6.4 Microcopy (voice: casual, lowercase-friendly, short; no all-caps, no exclamation overload)
| ID | Context | Copy |
|---|---|---|
| CP-01 | Empty: no account | "no instagram account yet. connect it to start sending DMs." / button "connect instagram →" |
| CP-02 | Empty: no rules | "no rules yet. pick a reel and give it a keyword." / "go to posts →" |
| CP-03 | Empty: no events in range | "quiet week. no matched comments in the last 7 days." |
| CP-04 | Empty: no posts | "no posts found. post a reel, then hit refresh." |
| CP-05 | Empty: post has no events | "no matches yet. drop the keyword in your caption and they'll show up here." |
| CP-06 | Empty: filter | "nothing with this outcome." / "show all" |
| CP-07 | Push unsupported | "this browser can't do push alerts." |
| CP-08 | iOS install hint | "on iphone, add this app to your home screen first, then turn alerts on." |
| CP-09 | Empty: alerts | "all clear. nothing needs you right now." |
| CP-20 | Wrong sign-in (PRD exact) | "wrong username or password" |
| CP-21 | Locked out | "too many tries. wait 15 minutes, then try again." |
| CP-22 | Setup error | "sign-in is off: `OWNER_PASSWORD_HASH` is missing or malformed. set it in your env vars and redeploy." |
| CP-30 | B-01 token expiring | "**token expires in 5 days.** the daily refresh will keep trying. open settings →" |
| CP-31 | B-02 refresh failed | "**token refresh failed.** meta said: {message}. DMs stop on 3 Dec if this isn't fixed. open settings →" |
| CP-32 | B-03 webhook quiet | "**no webhooks in 3 days** while rules are live. check your meta app is live and subscribed." |
| CP-33 | B-04 offline | "you're offline. changes won't save until you're back." |
| CP-40 | Token rejected | "instagram didn't accept that token. meta said: {message}" |
| CP-41 | Instagram fetch failed | "couldn't load posts from instagram. showing the ones with rules." |
| CP-42 | Keywords missing / max | "add at least 1 keyword" / "max 20 keywords" |
| CP-43 | Regex invalid / too long | "that regex doesn't compile: {error}" / "keep it under 200 characters" |
| CP-44 | URL invalid | "that link doesn't look right. start it with https://" |
| CP-45 | Second rule rejected | "this post already has a rule. edit that one instead →" |
| CP-46 | Required field | "this one's required" |
| CP-47 | Public reply variants | "add at least 1 reply" / "max 10 replies" |
| CP-48 | Push permission denied | "alerts are blocked for this site. allow notifications in your browser settings, then try again." |
| CP-49 | Generic server error | "something broke on our side. try again in a bit." |
| CP-50 | Default gate text | "almost there! follow me first, then tap the button below and i'll send it right over" |
| CP-51 | Not following yet | "hmm, not seeing a follow yet. follow me, then tap the button again 👇" |
| CP-52 | Default DM text | "here you go! tap below to grab it 👇" |
| CP-53 | Default button label | "get it" |
| CP-60 | Public reply variant 1 | "sent! check your DMs 📩" |
| CP-61 | Public reply variant 2 | "just slid into your DMs 👀" |
| CP-62 | Public reply variant 3 | "check your inbox, it's waiting for you ✨" |
| CP-63 | Public reply variant 4 | "done! peek at your DMs" |
| CP-64 | Public reply variant 5 | "on its way to your DMs 🚀" |
| CP-80 | Toast: connected | "connected as @{username}" |
| CP-81 | Toast: rule saved / live / paused | "rule saved" / "rule is live" / "rule paused" |
| CP-82 | Toast: rule deleted | "rule deleted. past events stay in the log." |
| CP-83 | Toast: test push | "test alert sent. check your device." |
| CP-84 | Toast: copied | "copied" |
| CP-85 | Toast: token replaced / rule copied | "token replaced" / "rule copied to the new post" |
| CP-86 | Toast: alerts on | "alerts on for this device" |
| CP-87 | Test box | "type a comment to test" / "match" / "no match" |
| CP-88 | DLG-01 replace token | title "replace the connected token?" body "the current token (ending ...{last4}) stops being used. rules and events stay." actions "keep current" / "replace" |
| CP-89 | DLG-02 delete rule | title "delete this rule?" body "new comments on this post won't get DMs. past events stay, marked rule deleted." actions "keep it" / "delete rule" |
| CP-89a | DLG-04 discard | title "discard changes?" body "you've got unsaved edits on this rule." actions "keep editing" / "discard" |
| CP-90 | 404 title | "this link took a wrong turn" |
| CP-91 | 404 body | "it may be mistyped or no longer active. check the DM for the right link." |

Default texts contain no handle or name so the open-source repo stays generic (F-014.2). The postback button text stays "I followed ✅" per F-006.2.

## 7. Accessibility

| ID | Rule |
|---|---|
| A11Y-01 | Contrast: WCAG 2.2 AA minimum everywhere; body text targets AAA (navy 10.2+). Normal text 4.5, large text (24px, or 18.66px bold) 3.0, non-text UI (input borders, focus ring, meaningful icons, switch and segment state) 3.0. All pairs in section 2 verified. Amber never carries text or meaning on light |
| A11Y-02 | Status never by colour alone: outcome, rule status, banners, test result and token health always pair text + icon |
| A11Y-03 | Focus-visible ring: 2px navy outline (10.2:1 on mint), 2px offset filled with amber halo; amber outline on navy surfaces (6.57:1). Uses `outline` so it survives Windows forced colours; never removed without replacement; visible on every focusable element |
| A11Y-04 | Touch targets: 44x44 minimum on coarse pointer for every control, including chip remove (via hit area), switch rows, filter chips, nav items, table/list rows; 8px minimum between adjacent targets |
| A11Y-05 | Keyboard: "skip to content" link first; logical tab order matching visual order; Esc closes dialogs, sheets, menus; focus trapped in dialogs and returned to the trigger; radio groups (segmented, filter chips) use arrow keys with roving tabindex; chip input keyboard per C-07; no keyboard traps; no hover-only content (tooltips also on focus) |
| A11Y-06 | Landmarks and headings: `<nav aria-label="main">`, `<main id="content">`, one `h1` per page, headings in order; tables use `<th scope>` and sr-only captions |
| A11Y-07 | Badges: visible text is the accessible name; icon `aria-hidden`; abbreviated labels get full `aria-label` (e.g. "outcome: gate exhausted, 3 of 3 follow checks used"); unread dot has sr-only "unread"; nav count `aria-label="alerts, 3 unread"` |
| A11Y-08 | Banners: danger `role="alert"`, warning/info/offline `role="status"`; banner text starts with the problem in bold; action is a real link |
| A11Y-09 | Live regions: toasts polite (errors assertive); test result polite; loading containers `aria-busy`; "load more" announces "50 more events loaded" |
| A11Y-10 | Forms: visible label on every field (no placeholder-only labels); helper and error linked with `aria-describedby`; `aria-invalid` on error; on failed submit, error summary (role=alert) at top with links to fields and focus moved there; errors never only in a toast; required marked in label text ("required") |
| A11Y-11 | Reduced motion: `prefers-reduced-motion: reduce` sets transition durations to 0, disables skeleton pulse and sheet slide (cross-fade 0ms); spinner keeps rotating (essential status) |
| A11Y-12 | Time: stored UTC, shown in `OWNER_TIMEZONE` (default `Asia/Singapore`), not device time. Format: relative under 24h ("12m ago") with absolute in tooltip; absolute otherwise "28 Nov 2026, 14:05"; 24h clock; zone shown once per page in caption (e.g. "times in Asia/Singapore (SGT)") and in table header; always `<time dateTime="ISO">` |
| A11Y-13 | Untrusted content: comment text and usernames rendered as plain text only (no HTML, no autolinks), `dir="auto"` for RTL comments, `lang` not assumed |
| A11Y-14 | Reflow: usable at 320px width and 200% zoom with no horizontal page scroll (tables switch to list rows below `md`; code blocks and filter rows scroll inside their own box) |
| A11Y-15 | `<html lang="en">`; page `<title>` = "{page} · {app name}" |

## 8. Motion

Minimal: motion only confirms a state change, never decorates.

| ID | Token | Value | Use |
|---|---|---|---|
| MO-1 | `--duration-fast` | 120ms | Hover and colour changes, chip add/remove fade, copy icon swap |
| MO-2 | `--duration-base` | 200ms | Dialog and popover fade + 4px translate, toast in/out, switch thumb |
| MO-3 | `--duration-slow` | 280ms | Sheet slide (bottom and right) |
| MO-4 | `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Enter and state changes |
| MO-5 | `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Exit (use 0.75x the enter duration) |
| MO-6 | Skeleton pulse | 1.2s ease-in-out infinite, opacity 1 to 0.6 | Loading |
| MO-7 | Spinner | 0.8s linear infinite rotate | Loading buttons and test box |

Rules: no bounce, no parallax, no scale on press, no page transitions. Use Tailwind `motion-safe:` for anything that moves; global `@media (prefers-reduced-motion: reduce)` sets MO-1 to MO-3 to 0ms and disables MO-6 (A11Y-11). Motion tokens live in `src/theme/tokens.ts` with colours.

## 9. PWA

| ID | Item | Spec |
|---|---|---|
| PWA-01 | Manifest | `app/manifest.ts` reading `src/theme/tokens.ts`: `name` and `short_name` from config (default "autoreply"), `start_url: "/"`, `scope: "/"`, `display: "standalone"`, no orientation lock, `id: "/"` |
| PWA-02 | `theme_color` | #323B60 (navy), same as `<meta name="theme-color">`, so the Android status bar and desktop title bar match the navy top app bar and side nav (OQD-3, owner: navy). `background_color` stays mint for the splash |
| PWA-03 | `background_color` | #F3F9F9 (matches first paint, so the splash screen has no flash) |
| PWA-04 | Master artwork | `public/icons/icon.svg`: app mark: Phosphor `ChatCircleDots` (fill weight, as paths) in amber #FFBD59 on navy #323B60 circle. No effects, no outline, no shadow |
| PWA-05 | Icons `purpose: "any"` | 192x192 and 512x512 PNG: navy circle filling the canvas on transparent, amber glyph centred, about 50% of canvas |
| PWA-06 | Icons `purpose: "maskable"` | 192x192 and 512x512 PNG, separate files: full-bleed navy square (no transparency), amber glyph centred inside the safe zone (circle of radius 40% of the canvas, so keep the D within the central 80%; D cap height about 40% of canvas). Check with a maskable preview tool for circle, squircle and rounded square |
| PWA-07 | Apple | `apple-touch-icon` 180x180 PNG, full-bleed navy square with amber glyph (iOS rounds corners, ignores transparency); `apple-mobile-web-app-capable` yes; status bar style `default` (dark text on mint) |
| PWA-08 | Favicon | `favicon.ico` (16, 32) + `icon.svg`; app mark circle on transparent |
| PWA-09 | Push notification icons | `icon`: 192 "any" PNG; `badge`: 96x96 monochrome white glyph on transparent (Android tints it) |
| PWA-10 | Shortcuts (optional) | "posts" (`/posts`), "alerts" (`/alerts`), each with a 96x96 icon (navy circle, amber Phosphor glyph) |
| PWA-11 | Service worker | Caches app shell and icons only; never caches API responses or event data (owner data stays fresh and private); offline shows banner CP-33 |
| PWA-12 | Re-skin | Self-hosters replace `public/icons/*` (same filenames and sizes) and edit `tokens.ts`; README lists the icon files |

## 10. Open questions for the gate

| ID | Question | Proposed default |
|---|---|---|
| OQD-1 | Body weight | Resolved: 500 for body and table cells, 600 labels and controls (owner) |
| OQD-2 | Click rate denominator | Resolved: unique clicks / delivered (`sent` + `unlocked`) |
| OQD-3 | `theme_color` | Resolved: navy, matching the navy top bar (owner) |
