# Auditing and De-Slopping Existing URLs and Framework Routes

Use this workflow when a request points `landing-humanizer` at an existing live URL, a staging preview, a local dev URL or an existing Next.js, Astro or React route (for example, `https://example.com/services` or `src/app/services/page.tsx`) to diagnose or remove AI-generated layout, typography, color and motion tells.

## 1. Four Entry Modes (`audit`, `polish`, `subpage`, `full`) and Triage Gate

Choose the lightest mode that resolves what is actually needed on the target page:

- **`audit` (read-only diagnosis):** Inspect the route source (including imported `.module.css` / `.css` files) and rendered page without modifying project files. Report concrete `file:line` static findings, real-browser layout and contrast defects at `1440×900` and `390×844`, the generated contact-sheet path (`.lh-work/before-sheet.png`), and a recommendation naming the lightest mode (`polish`, `subpage` or `full`) needed to fix them.
- **`polish` (surgical in-place token, surface and slop cleanup):** Edit the existing route (or a working copy of the snapshotted HTML when no repository exists) directly when the page's section layouts, reading order and confirmed business facts already hold up. Always read `references/landing-rules.md` in full before editing ( plus `references/parts-index.md` and target `references/parts/*.html` whenever swapping a chapter skeleton), and strip surface and second-generation slop in place while preserving every existing route link, form input name and confirmed fact.
- **`subpage` (catalog-backed lower page on an established brand site):** Rebuild an existing lower route or add a new lower page (`/services`, `/cases`, `/company`, `/media`, `/contact`, etc.) on a site whose top page already locked `:root` `--lp-*` tokens (`globals.css` / `DESIGN.md`), shared `<SiteHeader>` (`C08` or `C11`), shared `<SiteFooter>` (`C09` or `C10`) and brand direction. Running `full` (`BRIEF.md` interview + 3-option A/B/C comparison board + moving storyboard) on every lower page is unnecessarily heavy, whereas running freehand `polish` on a sparse legacy lower page invites improvised JSX summary boxes and 3-card grids instead of the 101 measured catalog parts. Reading `references/landing-rules.md`, `references/parts-index.md` and the target `references/parts/*.html` files in full is mandatory in `subpage` mode just as on `full` builds.
- **`full` (greenfield or full brand/top-page renewal pipeline):** Run the complete `SKILL.md` flow (`BRIEF.md` -> review board -> 3-option A/B/C HTML comparison -> full single-file HTML passing `FAIL 0` -> framework port via `references/framework-porting.md`) when building a greenfield landing page or rebuilding a site's top-page story, offer framing and visual identity from the ground up.

### Subpage Mode Workflow (Established Brand Sites)

When building or rebuilding a lower page in `subpage` mode, execute all three steps in order:

1. **Skip top-page ceremony and lock to the site shell immediately.** Skip the 4-question brand interview, the 3-option A/B/C comparison board and the video storyboard. Bind directly to the top page's established `:root` `--lp-*` / `--brand-*` tokens in `globals.css` and wrap the route in the shared `<SiteHeader>` (`C08` / `C11`, in sticky lower-page flow without negative hero overlap) and `<SiteFooter>` (`C09` / `C10`). When replacing an existing lower route, extract its pre-edit link, form and test-hook contract first with `wiring-check.mjs extract`.
2. **Read `references/landing-rules.md`, `references/parts-index.md` and target `references/parts/*.html`, then output a mandatory Catalog Part Mapping Table before writing any JSX or CSS.** Inspect the actual HTML and CSS of each candidate catalog part first, then present a 1-screen chapter mapping table:

   | Chapter | Adopted Catalog Part ID | Spatial Skeleton | Visual Medium |
   | --- | --- | --- | --- |
   | Page head | `T10` | Hairline-ruled split chapter head (standalone, zero lead `<p>`) | Display typography |
   | Featured case studies | `U14` | Stepped corner-cutout bento with icon-only `.u14__go` (`aria-label`) | Product UI / photography |
   | Domain architecture | `V13` / `V16` | Outer vertical-spine bleed / staggered asymmetric pair | Structural SVG diagram |
   | Company record / timeline | `S09` | Hairline `<dl>` ledger (one concise phrase per `<dd>`, no duplicate summary box above) | Typography & monochrome portrait |
   | Closing inquiry | `C07` | Angled monograph / direct inquiry spread | Catalog plate / action link |

   Carry `data-part="<ID>"` onto each ported `<section>` element and keep its measured CSS geometry inside a colocated CSS Module (`*.module.css`) or scoped Astro `<style>` consuming `var(--lp-*)`. Freehand invented summary callout boxes (`border-left` + background fill), stacked 3-card grids, gratuitous `<ArrowUpRight />` / `<ArrowRight />` icons on text buttons and decorative icon rails are forbidden.
3. **Verify static code + stylesheets, wiring and rendered viewports.** Run `landing-humanizer-check.mjs --follow-imports <route-dir>` (which scans both `.tsx`/`.astro` components and imported `.module.css`/`.css` stylesheets), `wiring-check.mjs compare` (when replacing an existing route) and `render-check.mjs --contact-sheet` at `1440×900` and `390×844` until `FAIL 0`.

### No-Slop Guard

If both static analysis (`landing-humanizer-check.mjs`, including `--render` / `render-check.mjs`) return zero findings and visual inspection confirms clean hierarchy, pacing and contrast at `1440px` and `390px`, stop immediately without churning code. Report that the page passes and offer at most two or three optional micro-refinements.

## 2. Mapping a Live URL to a Local Route and Baseline Capture

1. **Locate matching route files when inside a repository.** Map the URL pathname (such as `/services` from `https://example.com/services` or `http://localhost:3000/services`) to its route entry and imported section components (`src/app/**/services/**`, `app/**/services/**`, `src/pages/services.*`, `src/components/**`).
2. **Capture the rendered DOM snapshot and baseline viewports.** Whether working inside a repository or against an external URL with no local source tree, capture a self-contained HTML snapshot plus desktop and mobile baseline screenshots in `.lh-work/`:

   ```bash
   node <skill-dir>/references/scripts/snapshot-url.mjs <url> .lh-work/snapshot.html \
     --screenshot .lh-work/before-1440.png \
     --mobile-screenshot .lh-work/before-390.png
   ```

   When no local repository exists for the target URL, copy `.lh-work/snapshot.html` to a working HTML file (for example `.lh-work/polished.html`) and perform `polish` edits directly on that single-file HTML.
3. **Extract the pre-edit wiring contract.** Record every existing hyperlink target (including `{ href: '...' }` nav arrays), `<form>` action / `fetch('/api/...')` endpoint and field `name` (including `register("...")` bindings in React Hook Form), `data-testid` hook and static heading outline before touching markup. When shared header/footer chrome lives outside the route folder, pass every relevant path together:

   ```bash
   node <skill-dir>/references/scripts/wiring-check.mjs extract <chrome-dir> <page-dir> \
     --out .lh-work/before-wiring.json
   ```

## 3. Three-Layer Mechanical Slop Detection

Run all three layers so neither JSX/Tailwind source smells nor computed browser layout failures escape diagnosis:

1. **Direct JSX, Astro, CSS Module and Tailwind source scan:**

   ```bash
   node <skill-dir>/references/scripts/landing-humanizer-check.mjs --follow-imports <route-dir-or-tsx>
   ```

   When a parent route folder contains child routes outside your scope (for example `app/cases/` holding `cases/[slug]/`), pass the specific entry file (`app/cases/page.tsx --follow-imports`) instead of the parent directory so only that route and its imported components/stylesheets are audited. Pass `--follow-imports` (or pass a directory or `.module.css` / `.css` file directly) so imported shared CTAs, section components and colocated `.module.css` / `.css` stylesheets are scanned alongside `.tsx` / `.jsx` / `.astro` / `.vue` (skipping `TOKENS:BEGIN...TOKENS:END` `:root` blocks, `node_modules` and `.next`). Detects first- and second-generation slop: purple/indigo neon gradients (including arbitrary hex stops like `to-[#7D4AEA]`), `animate-pulse` CTAs, `transition-all` + `hover:scale` / `group-hover:scale` bounce utilities, arbitrary off-grid Tailwind pixel offsets (`mt-[13px]`), nested border-radius mismatches, three-tier `uppercase tracking-widest` eyebrow + `h2` + `p` sandwiches, stacked `grid-cols-3` card sections, emoji feature icons, text arrows (`→`) AND gratuitous arrow icon components/SVGs (`<ArrowRight />`, `<ArrowUpRight />`, `<MoveRight />`, `lucide-arrow-*`, `data-lucide="arrow-*"`) on text-bearing buttons and links (`arrow-glyph-in-cta`), non-`blockquote` left-border summary callout boxes combining `2px`–`8px` solid `border-left` / `border-inline-start` with a background fill in `.module.css`, `<style>` or Tailwind `border-l-*` + `bg-*` (`rounded-single-side-accent-border`), duplicate summary callout boxes restating 2+ numeric/ratio figures (`1/3`, `1/2`, `−62%`) right above a `<dl>` or metric strip (`eyebrow-heading-caption-sandwich`), parenthetical remaining-count clutter stuffed inside action buttons such as `さらに表示（残り {remaining} 件）` or `Load more ({count} remaining)` (`section-footnote-disclaimer`), ungrounded hype statistics and street addresses in footers.
2. **Snapshotted DOM and stylesheet check:**

   ```bash
   node <skill-dir>/references/scripts/landing-humanizer-check.mjs .lh-work/snapshot.html
   ```

   Evaluates the assembled page across component boundaries, catching page-wide prose overruns, table-heavy section ratios, missing Japanese phrase wrapping, hero character clutter and consecutive hairline-only list sections.
3. **Real-browser render check (`1440×900` and `390×844`):**

   ```bash
   node <skill-dir>/references/scripts/render-check.mjs <url-or-html> \
     [--settle-ms 2800] \
     --contact-sheet .lh-work/before-sheet.png
   ```

   Renders the live URL or snapshot in headless Chromium at desktop and mobile viewports (pass `--settle-ms <ms>` when a delayed one-shot video-hero reveal settles after load) to flag exact failing 404/network resource URLs, horizontal scroll overflow, clipped grid buttons inside code/UI previews, next-section slivers leaking into full-bleed hero folds, white-fill SVG logos disappearing on light backgrounds, missing `:focus-visible` outlines and mobile tap targets smaller than `44×44px`.

## 4. Locking to the Site's Existing Token Foundation

A polished lower page (`/services`, `/cases`, `/company`, `/contact`) must look like part of the same publication as the site's top page:

1. **Inherit established `--lp-*` tokens and shell components.** When `app/globals.css`, `src/styles/global.css`, `design.md` or an already-migrated top page defines `:root` `--lp-*` and `--brand-*` custom properties, reuse that exact token block, font variable binding, shared `<SiteHeader>` (`C08` or `C11`) and `<SiteFooter>` (`C09` or `C10`). Never introduce a second token set or page-local hex palette on a lower route.
2. **Extract real brand values when `--lp-*` tokens do not exist yet.** If the entire repository predates `landing-humanizer`, inspect the live computed styles and CSS files to read the actual brand accent hex, surface polarity and font families — never guess brand colors or typefaces from model memory. Map those extracted values onto the closest measured token file in `references/tokens/*.css`, overriding only the four `--brand-*` knobs.

## 5. De-Slopping Patterns in React, Next.js and Astro Routes

Apply targeted structural and styling fixes inside the route's components and scoped stylesheets:

- **Replace stacked `grid-cols-3` icon-box sections with catalog spatial skeletons:** Rebuild repetitive 3-column card grids as chapter CSS Modules (`*.module.css`) or scoped Astro `<style>` blocks backed by `var(--lp-*)`, choosing skeletons that fit the content — alternating vertical-spine edge bleeds (`V13`), outer-spine staggered pairs (`V16`), area-contrast or notched bentos (`U11`, `U14`), simultaneous proportional proof bars (`U13`) or clean schedules, ledgers and FAQs (`S01`–`S09`).
- **Remove heading sandwiches, navigation blurbs and duplicate metric summary callouts:** Delete `.eyebrow` / `uppercase tracking-widest` kicker badges, introductory `<p>` paragraphs beneath navigation and Contact `<h2>` headings (`T09`–`T11`), non-`blockquote` `border-left` + background summary callout boxes (`rounded-single-side-accent-border`), and introductory `<p>` / `<div>` callouts that restate numeric/ratio figures (`1/3`, `1/2`, `−62%`) already displayed in the `<dl>` or metric strip immediately below (`eyebrow-heading-caption-sandwich`).
- **Keep action labels free of arrow icons and parenthetical remaining counts:** Use plain destination or action words alone on text-bearing links and buttons — never replace `→` with decorative arrow icons (`<ArrowRight />`, `<ArrowUpRight />`, `<MoveRight />` or `data-lucide="arrow-*"`; arrow icons are reserved strictly for icon-only buttons with `aria-label` and zero visible text, such as `U14`'s `.u14__go`) — and keep load-more buttons to the plain verb (`さらに表示`) while displaying total/shown counts once in the list header rather than `さらに表示（残り {remaining} 件）` (`section-footnote-disclaimer`).
- **Clean up color, radii and motion utilities:** Strip purple/cyan text and background gradients plus colored glow shadows in favor of solid `--lp-ink`, `--lp-surface` and `1px` `--lp-border` hairlines. Align nested border radii to `inner = max(4px, outer - padding)`. Replace `transition-all` and hover-scale bounces with explicit property lists (`transition-[color,background-color,border-color,opacity,transform]`) on `--lp-ease-ui` (`160ms`–`240ms`).
- **Harden grid containment and mobile tap targets:** Add `min-width: 0` to CSS Grid children wrapping `[data-ui-preview]` or nowrap command rows so right-edge buttons never clip, and stretch mobile (`width <= 640px`) card, section and Contact CTAs to `width: 100%; min-height: 48px` (icon controls `>= 44px`).

## 6. Post-Fix Verification, Wiring Diff and Cold Visual Critique

Before presenting `polish` changes or opening a pull request, run all four verification steps:

1. **Static source re-check:** Run `node <skill-dir>/references/scripts/landing-humanizer-check.mjs --follow-imports <route-dir>` (or `.lh-work/polished.html`) until `FAIL 0`.
2. **Rendered browser and motion re-check:** Run `node <skill-dir>/references/scripts/render-check.mjs <dev-url-or-html> [--settle-ms <ms>] --contact-sheet .lh-work/after-sheet.png` (adding `--settle-ms <ms>` for delayed video-hero reveals, plus `--motion-strip .lh-work/motion.png` whenever scroll or opening choreography `X01`–`X09` or interactive SVG motion is present) and confirm zero 404 resource errors, layout, contrast or focus regressions at `1440px` and `390px`.
3. **Wiring regression diff and before/after visual board:** Verify across both shared chrome and page directories that zero links, form inputs, `fetch('/api/...')` actions, `register()` bindings or test hooks were dropped during de-slopping:

   ```bash
   node <skill-dir>/references/scripts/wiring-check.mjs compare \
     --before .lh-work/before-wiring.json \
     --after <chrome-dir> <page-dir> \
     --compare-html .lh-work/compare.html \
     --before-shot .lh-work/before-1440.png \
     --after-shot .lh-work/after-1440.png
   ```

4. **Cold-context visual critique:** When the host can spawn subagents, hand `.lh-work/after-sheet.png` (and `.lh-work/compare.html` screenshots) to a fresh read-only subagent with no builder context or rationalizations for a single-round reader check on visual hierarchy, domain fit, logo legibility and mobile rhythm before presenting the finished work.
