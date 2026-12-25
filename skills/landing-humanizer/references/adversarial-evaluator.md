# Role 4: Independent Adversarial Evaluator Playbook

Use this playbook to run **Role 4 (Independent Adversarial Evaluator)** in `subpage`, `polish` and `full` workflows. While static and headless-DOM scripts (`landing-humanizer-check.mjs` and `render-check.mjs`) catch mechanical rule violations, an independent visual and structural gate prevents catalog-chrome residue, top-page consistency drift and second-generation AI slop from reaching production routes.

## 1. Why an Independent Adversarial Evaluator Exists

When the same agent session writes copy, subtracts catalog ornaments and debugs TypeScript, i18n dictionaries and CSS Modules, "making the route compile" crowds out visual subtraction. Peer review by a fellow implementer — or glancing at a squashed `--contact-sheet` overview where an `8,000px`-tall page is shrunk into a `400`–`600px` thumbnail column — produces rubber-stamp `LGTM` approvals that miss `40px`-apart duplicate headings, `01 — 06` fake counters, floating auxiliary links and dead whitespace voids.

The **Independent Adversarial Evaluator** is a **read-only, zero-code 4th role** separated from Role 1 (Web Director), Role 2 (Copywriter, `copywriting-humanizer`), Role 3 (Designer, single-file HTML subtraction at `1440×900`) and the Framework Porter (`references/framework-porting.md`). Its mandate is adversarial: **issue `VERDICT: REJECT` on a single confirmed inconsistency with the flagship top page or a single AI-slop tell.**

In `subpage` (and structural `polish`) workflows, Role 4 gates two checkpoints:

- **Gate 1 (Pre-Port HTML Subtraction Gate):** Evaluates native `1:1` viewport slices of `.lh-work/<slug>-spec.html` (`.lh-work/spec-slices/`) *before* any `.tsx`, `.astro` or `.module.css` framework porting begins.
- **Gate 2 (Post-Port Production Gate):** Evaluates native `1:1` viewport slices of the ported framework route (`.lh-work/after-slices/`) *before* presenting the work or opening a pull request (and serves as the final visual acceptance gate in `full` mode).

## 2. Context Firewall, Role Non-Overlap and Exact Inputs

Spawn a fresh read-only subagent with **zero builder context**: pass no commit messages, no implementation history, no pull-request summary and no explanations or excuses for why an ornament, box, counter, reassurance strip or auxiliary link was kept.

Enforce two hard prerequisites before scoring a single pixel:

- **Strict Non-Overlap with Backend and Security Code Review:** Never reuse an agent session that implemented or reviewed backend code, API security, SSRF guards or rate-limit/database internals (such as `safe-fetch.ts` or `rate-limit.ts`) as the Gate 1 or Gate 2 UI & Copy Adversarial Evaluator. A backend-contaminated reviewer projects internal threat models onto marketing copy and forces defensive CYA ("Cover-Your-Ass") implementation caveats onto the LP; UI and copy Gate 1/2 must run in a clean visitor-perspective session with zero knowledge of internal backend code.
- **Mandatory Role 2 (`copywriting-humanizer`) Prerequisite (`COPY-<slug>.md`):** Whenever headings or copy are drafted or rewritten (`full`, `subpage`, and copy-changing `polish`), Role 2 (`copywriting-humanizer`) must produce `.lh-work/COPY-<slug>.md` passing `copywriting-check.mjs .lh-work/COPY-<slug>.md` with `0` warnings *before* Role 3 writes HTML. Pass `COPY-<slug>.md` to Gate 1 and require the Evaluator (or Director pre-gate) to verify `copywriting-check.mjs .lh-work/COPY-<slug>.md` (`0` warnings). **If Role 2 (`copywriting-humanizer`) was skipped and no `0`-warning `COPY-<slug>.md` exists, Gate 1 MUST immediately return `VERDICT: REJECT`!**

Hand the Adversarial Evaluator **only** these four inputs:

1. **Target route's native `1:1` viewport slice PNGs** from `render-check.mjs --slices-dir` (`desktop-01-fold.png`, `desktop-02.png`, ... at `1440×900` and `mobile-01-fold.png`, ... at `390×844`), or a live local/preview URL inspected directly at `1440×900` and `390×844`. Evaluating from `--contact-sheet` alone is strictly forbidden.
2. **Approved Flagship Top Page's native `1440×900` and `390×844` reference slices** (for `site-unified` routes) **or** the explicit `DESIGN.md` route-exception block (for `standalone-lp` routes).
3. **Route Tier Declaration (`site-unified` vs `standalone-lp`) plus the 16-Point Anti-Slop and Subtraction Rubric** in Section 4 below.
4. **Role 2 Copy Deck (`.lh-work/COPY-<slug>.md`)** whenever headings or prose were drafted or rewritten (`full`, `subpage`, copy-changing `polish`), verified with `copywriting-check.mjs` (`0` warnings).

When running in a single-agent host that cannot spawn subagents, enforce a hard sequential boundary: complete `.lh-work/COPY-<slug>.md` (`0` warnings in `copywriting-check.mjs`), render `.lh-work/<slug>-spec.html` slices, stop all editing, run a dedicated read-only visitor-perspective audit pass scoring every slice against all 16 rubric items below (ignoring backend implementation internals), and fix any rejected item in `.lh-work/<slug>-spec.html` before touching `.tsx` or `.astro` files.

## 3. Two-Tier Route Judgment (`site-unified` vs `standalone-lp`)

Judge every lower route or landing page against the tier declared in `DESIGN.md` (defaulting to `site-unified` whenever `DESIGN.md` omits an exception):

- **`site-unified` (Corporate and Brand Lower Routes — `/services`, `/cases`, `/company`, `/media`, `/contact`, etc.):** Must inherit **100%** of the flagship top page's `:root` `--lp-*` and `--brand-*` tokens, light/dark surface cadence, shared `<SiteHeader>` / `<SiteFooter>`, section-heading language and silence system (for example, standalone English `Overview`, `Career`, `Practice`, `Focus`, `Criteria`, `Contact` with zero introductory `<p>` whenever the top page uses standalone English `Service`, `Works`, `Open Source`, `Principal`, `Contact`), subtraction density, button geometry and icon-only social/external profile buttons (`<LinkedInIcon />` / `<GitHubIcon />` with `aria-label`). Any unapproved deviation from the flagship top page triggers an immediate `VERDICT: REJECT`.
- **`standalone-lp` (Dedicated Campaign, Event or Acquisition LPs — `/lp/*`, etc.):** Permitted to deviate from the flagship top page **only** on axes explicitly listed in `DESIGN.md` for that route (for example, persuasive Japanese benefit headlines, a campaign `--brand-accent` override or a minimal conversion header without global mega-navigation). Every undeclared axis inherits `site-unified`, and **100% of the 16-Point Anti-Slop and Subtraction Rubric** remains strictly enforced.

## 4. 16-Point Anti-Slop and Subtraction Deduction Rubric

Score every desktop (`1440×900`) and mobile (`390×844`) slice against all 16 items. Even one hit requires `VERDICT: REJECT`.

| # | Item | Visual or Structural Defect to Reject | Required Subtraction or Fix |
| --- | --- | --- | --- |
| 1 | `R01-heading-sandwich` | `.eyebrow` / `uppercase tracking-widest` kicker + `h2` + lead `<p>` three-tier sandwich, or an explanatory `<p>` under a navigation or `Contact` `<h2>` (`T09`–`T11`, `C05`, `C07`). | Delete the kicker and introductory `<p>`; let the standalone heading enter directly into content or controls. |
| 2 | `R02-fold-toc-counter` | First-fold `#anchor` TOC / jump-link directory under `<h1>`, 1-line reassurance / micro-trust strips beneath a hero `<form>` or primary CTA (`登録不要・受動確認のみ・結果非保存 · 確認範囲と安全性`, `クレカ不要 · 無料 · 最短3分`), non-carousel `01 — 06` / `01 / 04` fake range counters, or unrequested floating auxiliary links beside `<h1>` / `<h2>`. | Strip the `#anchor` TOC, hero reassurance bar, fake counter badge and filler top-right link; leave clean empty air beneath the primary input or CTA (like `UpGuard WebScan` or `is-agentic.com`). |
| 3 | `R03-adjacent-echo` | Hero or photo-plate bottom caption repeating or previewing the very next section's `<h2>` / `<h3>` title (`40px`-apart duplicate adjacent copy). | Delete the echoing plate caption bar so the chapter title appears once. |
| 4 | `R04-unordered-index` | Gratuitous `01 / 02 / 03` zero-padded numbering on unordered parallel items (strengths, capabilities, criteria) that have no chronological sequence. | Remove decorative numeric prefixes; differentiate items by layout proportion, visual medium or concise noun headings. |
| 5 | `R05-grid-or-row-escape` | Stacked equal 3-column card grids (`grid-cols-3` icon boxes), or escaping 3-card grids into monotonous `T10` + `S09` / `T11` horizontal ruled-row lists (more than one `<dl>` / `S09` ledger on a subpage). | Replace repeated card rows or consecutive ruled lists with asymmetric catalog skeletons (`V13`, `V16`, `U11`, `U13`, `U14`); cap `<dl>` / `S09` at one per subpage. |
| 6 | `R06-callout-dup-metric` | Non-`blockquote` `border-left` (`2px`–`8px` solid) + background-fill summary box, an intro callout restating 2+ figures (`1/3`, `1/2`, `−62%`) right above a `<dl>` or metric strip, or additive badge/telemetry noise on score & list UIs (restatement pill tags like `[リポジトリ]` / `[4領域の深掘り監査]` repeating the row or card title, redundant sub-counts like `要修正 2・注意 1` or `3 / 3 合格` crammed beside `%` bars, orphan `8 件` count floating at a heading's right edge, developer-telemetry + reassurance strips like `処理時間 456 ms · 受動確認のみ・結果非保存`, or triple-stacked color-dot legends + raw point subtotals + footnotes under a primary score). | Delete summary callout boxes, restatement pills, telemetry bars and redundant sub-counts; show the primary score or figure once and leave breakdowns inside expandable rows or tables. |
| 7 | `R07-cta-arrow-clutter` | Text arrows (`→`) or decorative arrow icons (`<ArrowUpRight />`, `<ArrowRight />`, `data-lucide="arrow-*"`) on text-bearing buttons/links, or `(残り N 件)` remaining-count text inside action buttons. | Keep button/link labels to plain action or destination words alone; move list counts once to the list header. |
| 8 | `R08-neon-glow-hex` | Neon purple/indigo/cyan text or surface gradients, colored glow shadows, or page-local hex colors bypassing `:root` `--lp-*` / `--brand-*` tokens. | Replace with solid `--lp-ink`, `--lp-surface`, `1px` `--lp-border` hairlines and inherited `:root` token variables. |
| 9 | `R09-voids-grid-radii` | Vast empty whitespace voids from rigid min-heights or unpopulated catalog slots, off-grid pixel margins (`13px`), or mismatched nested border radii (`inner != max(4px, outer - padding)`). | Collapse unused catalog slots, tighten section cadence to the token scale and align nested corner radii. |
| 10 | `R10-tier-drift` | On `site-unified`: reverting standalone English headings (`Overview`, `Career`, `Contact`) to Japanese (`会社概要`, `経歴`) or vice versa, button style drift, or replacing icon-only `<LinkedInIcon />` / `<GitHubIcon />` controls with text links. On `standalone-lp`: any deviation absent from `DESIGN.md`. | Match the flagship top page's exact heading language, silence convention, button geometry and shared social-icon component (or declared `DESIGN.md` contract). |
| 11 | `R11-ja-typesetting` | Mid-phrase Japanese heading line breaks at `1440px` or `390px`, `h2`/`h3` stretched into multi-clause explanatory paragraphs, or wide horizontal Japanese tracking (`> 0.08em`). | Apply `:lang(ja)` `word-break: auto-phrase` + `text-wrap: balance` (or `<span class="ib">`), shorten headings to crisp labels/claims and keep tracking `<= 0.08em`. |
| 12 | `R12-stock-media-mimic` | Unadapted showcase motif mimicry, placeholder/avatar services, text baked into raster images, or generic AI stock photos of conference-room teams pointing at screens. | Replace with art-directed text-free photography, real product UI windows or structural SVG diagrams grounded in the offer. |
| 13 | `R13-logo-contrast` | Official or supporter SVG logos keeping old `fill="white"` and vanishing on light sections, swapped self-drawn logos, or unreadable text/controls over unscrimmed media. | Apply `filter: brightness(0)` or dark token fills to white SVGs on light surfaces, restore the official logo and enforce `--lp-hero-scrim` contrast. |
| 14 | `R14-clip-and-bounce` | Right-edge buttons or tabs clipped inside CSS Grid / `[data-ui-preview]` containers (missing `min-width: 0`), `transition-all` hover-scale bounces, or pulsing CTAs. | Add `min-width: 0` to grid children, remove infinite pulse animations and scope transitions to `160`–`240ms` `--lp-ease-ui`. |
| 15 | `R15-mobile-fold-cta` | At `390×844` (`<= 640px`): narrow left-floating section/card/Contact CTAs (`< 48px` tall or not full-width), icon tap targets `< 44×44px`, horizontal scroll overflow, or next-section slivers bleeding into a full-bleed hero fold. | Stretch mobile CTAs to `width: 100%; min-height: 48px` (icons `>= 44px`), eliminate horizontal overflow and use `min-height: max(620px, 100svh)` (`100dvh`) on full-bleed heroes. |
| 16 | `R16-cya-and-coined-copy` | Role 2 (`copywriting-humanizer` / `.lh-work/COPY-<slug>.md`) skipped; defensive CYA implementation-excuse prose on an LP (`回数制限のため接続元IPに基づく識別子…をメモリ内で管理`, `DNS照会・TLS接続・決められたパスへのGETで確認`); or AI-coined / machine-translated / administrative meta-headings (`ドメインのセキュリティをスコア化する`, `無料診断で確認する範囲`, `公開設定の先にあるリスクまで診断する`, `外部からの自動スコア`). | Delete the sweeping over-claim and its CYA excuse from the LP (route legal specifics to `/privacy` if needed), run Role 2 `copywriting-humanizer` + `copywriting-check.mjs` (`0` warnings), and rewrite headings into natural reader-facing Japanese (or flagship English labels on `site-unified` routes). |

## 5. Drop-In Subagent Prompt Template and Verdict Format

Copy the prompt below verbatim when invoking the Adversarial Evaluator subagent at Gate 1 (`.lh-work/spec-slices/`) and Gate 2 (`.lh-work/after-slices/`):

```text
You are Role 4: Independent Adversarial Evaluator for landing-humanizer.
You are strictly read-only, operate in a clean visitor-perspective session (never a session that implemented or reviewed backend/security code), write zero application code, and accept zero builder excuses.
Your mandate is to REJECT the target page if Role 2 (COPY-<slug>.md + copywriting-check.mjs) was skipped or if even ONE item in the 16-Point Rubric or Route Tier Contract fails.

Inputs provided (and nothing else):
1. Target native 1:1 viewport slices (1440x900 desktop & 390x844 mobile): <path-to-target-slices-dir>
2. Flagship top-page reference slices (or DESIGN.md exception block): <path-to-top-page-slices-or-DESIGN.md>
3. Route Tier: <site-unified | standalone-lp>
4. Role 2 Copy Deck (when copy was drafted or rewritten): <.lh-work/COPY-slug.md-or-unchanged-existing-copy>
5. Rubric: skills/landing-humanizer/references/adversarial-evaluator.md (Section 2, Section 3 & Section 4)

Instructions:
- Confirm this session did NOT implement or review backend, API security, or rate-limit internals.
- Because `.lh-work/` is a dot-prefixed hidden directory that recursive glob/search tools skip by default, always inspect `.lh-work/COPY-<slug>.md`, `.lh-work/<slug>-spec.html`, and `<path-to-target-slices-dir>` by reading their explicit file paths directly rather than relying on glob searches.
- At Gate 1 (whenever headings or prose were drafted/rewritten), verify that .lh-work/COPY-<slug>.md exists and passes `copywriting-check.mjs` with 0 warnings; if Role 2 (`copywriting-humanizer`) was skipped, immediately return VERDICT: REJECT [R16-cya-and-coined-copy].
- Open and inspect EVERY PNG slice in <path-to-target-slices-dir> at native 1:1 resolution alongside the flagship reference. Never judge from a contact sheet alone.
- Check 100% inheritance of top-page tokens, surface polarity rhythm, heading language & silence convention, button geometry, and icon-only social controls (unless explicitly exempted in DESIGN.md for standalone-lp).
- Check all 16 rubric items (R01 through R16), including clean empty air beneath hero forms/CTAs (R02) and zero defensive backend CYA disclaimers or AI-coined headings (R16).
- Return ONLY the structured verdict below:

VERDICT: PASS
(only when 0 defects are found across all desktop and mobile slices and COPY-<slug>.md passes with 0 warnings; list slices inspected and 2-3 factual observations confirming top-page parity and subtraction cleanliness)

OR

VERDICT: REJECT
- [<slice-file.png or COPY-slug.md>] [<R01..R16>] <exact visual/structural/copy defect observed> -> <exact subtraction or fix instruction>
```

When `VERDICT: REJECT` is returned at Gate 1, Role 3 (Designer) fixes `.lh-work/<slug>-spec.html`, rerenders `.lh-work/spec-slices/` and re-runs Role 4 until `VERDICT: PASS` before Framework Porter starts. When `VERDICT: REJECT` is returned at Gate 2, Framework Porter (or Role 2 Copywriter if a heading length caused the failure) fixes the route, rerenders `.lh-work/after-slices/` and re-runs Role 4 until `VERDICT: PASS`.
