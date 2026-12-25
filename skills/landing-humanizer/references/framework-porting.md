# Porting an Approved Landing Page HTML to Next.js, Astro, React and Tailwind CSS

`landing-humanizer` runs its `full` greenfield and top-page renewal pipeline — `BRIEF.md`, 3-option comparison, full-page assembly and 34-rule static check (`landing-humanizer-check.mjs` exit 0) — on zero-dependency single-file HTML first, even when the target repository is built with Next.js, Astro, React, Vue or Tailwind CSS. (For rebuilding or adding lower pages on a site whose top page already locked `:root` `--lp-*` tokens and shared header/footer, use **`subpage` mode** in `references/unslop-audit.md`, which builds and subtracts a single-file `.lh-work/<slug>-spec.html` cleared by Role 4 Adversarial Evaluator before porting; for surgical cleanup of an existing route whose section layouts already hold, use **`polish` mode** in `references/unslop-audit.md`.) Once the final HTML page (`index.html` in `full` mode or Gate-1-cleared `.lh-work/<slug>-spec.html` in `subpage` mode) is approved, follow this guide to port sections 1:1 into the production framework without rounding away measured tokens, breaking unmigrated routes or regressing into template slop.

## 1. Two-Stage Rule on `full` Builds and the `subpage` Shortcut for Lower Pages

1. **Never skip this skill on a `full` build or renewal because the repository uses a framework.** Writing JSX and Tailwind utility classes directly from a prompt without locking `BRIEF.md` or mapping onto catalog parts activates memorized SaaS landing-page boilerplate (`max-w-7xl grid-cols-3 rounded-2xl shadow-lg bg-gradient-to-r py-20`) and invents second-generation slop (`border-left` callout boxes, `<ArrowUpRight />` on every link, duplicate metric summaries).
2. **Stage 1 (`full` HTML Design & Verification Workspace):** On greenfield pages and brand/top-page renewals, create an isolated work directory outside the app router (for example `.lh-work/output/` or `mocks/`) for `BRIEF.md`, `BRIEF.review.html`, Pass-1 `preview-a/b/c.html` and Pass-2 `index.html`. When replacing an existing production route, record its current link, form and test-hook contract first with `node <skill-dir>/references/scripts/wiring-check.mjs extract <route-dir> --out .lh-work/before-wiring.json`. Pass `landing-humanizer-check.mjs` (and `video-humanizer-check.mjs` when video is used) with `FAIL 0` and obtain user sign-off on the rendered 1440px and 390px page.
3. **Stage 2 (1:1 Framework Port from Approved HTML — `index.html` or `subpage` `.lh-work/<slug>-spec.html`):** Treat the approved single-file HTML as the exact visual specification and port its tokens, section structures, media and interactions 1:1 into the framework routes without inventing copy or chrome. On **lower pages of an already-established site (`subpage` mode, `references/unslop-audit.md` section 1)** — where `globals.css` `:root` `--lp-*` tokens, `<SiteHeader>` (`C08`/`C11`) and `<SiteFooter>` (`C09`/`C10`) already exist — skip Stage 1's 4-question interview, A/B/C board and video storyboard, preserve role separation (`Web Director` Catalog Part Mapping Table -> `Copywriter` `COPY-<slug>.md` -> `Designer` single-file `.lh-work/<slug>-spec.html` subtraction at `1440×900` -> `Role 4: Adversarial Evaluator` Gate 1 `VERDICT: PASS` in `references/adversarial-evaluator.md`), and then port each adopted `<section data-part="<ID>">` 1:1 with colocated CSS Modules (`*.module.css`) or Astro `<style>` rules below.

### `DESIGN.md` Route Tier Contract (`site-unified` vs `standalone-lp`)

Declare route tiers once in the repository's `DESIGN.md` so multi-page Next.js and Astro projects keep corporate routes unified with the flagship top page while isolating intentional campaign LP exceptions:

```markdown
## Route Tiers (`landing-humanizer`)
- Flagship reference: `/` (slices: `.lh-work/top-slices/`, tokens: `app/globals.css` `:root` `--lp-*`)
- `site-unified` (default — 100% top-page inheritance): `/services`, `/cases`, `/company`, `/media`, `/contact`
  - Heading language & silence: standalone English `<h2>` (`Overview`, `Career`, `Practice`, `Contact`), zero subtitle `<p>`
  - External/social controls: shared icon-only `<LinkedInIcon />` / `<GitHubIcon />` (`aria-label`, zero visible text)
- `standalone-lp` (explicit exceptions only; 15-point anti-slop rubric still 100% enforced):
  - `/lp/enterprise-audit`: Japanese persuasive `<h1>`/`<h2>` allowed; minimal LP header (no mega-nav); `--brand-accent: #B91C1C`
```

## 2. Token Wiring and Staged Tailwind / shadcn Coexistence

1. **Put only `:root` `--lp-*` and `--brand-*` custom properties in `globals.css`.** Copy the `:root { ... }` block (`TOKENS:BEGIN` through `TOKENS:END`, including `--brand-*` overrides and surface polarity variables) verbatim into `app/globals.css` or `src/styles/global.css`. Never dump the HTML mock's global `body`, `h1, h2, h3`, `ul, ol`, `.container` or `*` `prefers-reduced-motion` reset selectors into `globals.css` during a staged multi-page migration: doing so breaks unmigrated lower pages and collides with Tailwind's `1400px` `.container` utility. Scope page-level typography, container width and reduced-motion rules to a page wrapper class (`.lpRoot`) or chapter CSS Modules.
2. **Guard hairline borders against shadcn/ui `@layer base` (`html.dark` coexistence).** Repositories using Tailwind v3/v4 with shadcn/ui typically declare `@layer base { * { @apply border-border; } }` alongside `html.dark` theme variables. Inside CSS Modules, always declare `border-color: var(--lp-border)` explicitly (or include `var(--lp-border)` in the `border` / `border-top` / `border-bottom` shorthand) so global `@layer base` rules cannot overwrite `1px` hairlines. Do not approximate `--lp-*` colors, hairlines or `clamp()` fluid type scales with default Tailwind grays or spacing steps.

### Fonts (`next/font` on `<html>` or Astro Font Links)

Attach `next/font` `${font.variable}` classes directly to `<html>` (`<html lang={locale} className={`${displayFont.variable} ${sansFont.variable} ${monoFont.variable}`}>`), never to `<body>`. Because `--lp-font-display: var(--font-...)` is declared on `:root` (`<html>`), attaching `${font.variable}` only on `<body>` leaves `var(--font-...)` unresolved at `:root` scope and falls back to system fonts.

### Tailwind CSS v4 (`@theme`) and v3 (`tailwind.config`)

```css
/* globals.css — only :root --lp-* custom properties + @theme mapping; no global tag or .container resets */
@theme inline {
  --color-lp-bg: var(--lp-bg);
  --color-lp-bg-alt: var(--lp-bg-alt);
  --color-lp-surface: var(--lp-surface);
  --color-lp-surface-elevated: var(--lp-surface-elevated);
  --color-lp-ink: var(--lp-ink);
  --color-lp-ink-secondary: var(--lp-ink-secondary);
  --color-lp-border: var(--lp-border);
  --color-brand-accent: var(--brand-accent);
  --font-display: var(--lp-font-display);
  --font-sans: var(--lp-font-sans);
  --font-mono: var(--lp-font-mono);
}
```

In Tailwind v3, map the same `var(--lp-*)` references under `theme.extend.colors` and `theme.extend.fontFamily` in `tailwind.config.{js,ts}`.

## 3. Section Component Split and Editorial CSS Preservation

1. **Split by chapter and `[data-part]` boundary.** Extract one component per chapter (`SiteHeader`, `HeroSection`, `ServicesSection`, `WorksSection`, `OpenSourceSection`, `PrincipalSection`, `ContactSection`, `SiteFooter`) and move repeated factual entries (works cases, timeline rows, FAQ items) into typed data arrays only when every card genuinely shares the same structure.
2. **Preserve editorial CSS geometries in scoped stylesheets.** Multi-axis compositions — vertical outer spines with edge bleed (`V13`, `V16`), L-notched bento shelves (`U14`), frosted or hover-preview mega-headers (`C08`, `C11`), scroll/typography choreography (`X01`–`X09`) and light-dark surface inversions — lose their proportions when flattened into 25-class Tailwind approximations.
   - **Astro:** Keep each part's CSS inside the `.astro` component's scoped `<style>` block consuming `var(--lp-*)`.
   - **Next.js / React:** Keep each part's structural CSS in a colocated CSS Module (`HeroSection.module.css`, `ServicesSection.module.css`) backed by `var(--lp-*)`, using Tailwind utilities only for outer layout wiring and token-mapped helpers. In Tailwind CSS v3 projects without `tailwindcss/nesting` enabled in PostCSS, write flat `.card:hover` selectors inside `.module.css` instead of native `&` nesting to avoid PostCSS build warnings.

## 4. Direct Radix Primitives, Video Playback Contracts and Shared Multi-Route Header

1. **Bind directly to `@radix-ui/*` primitives instead of `components/ui/*` shadcn wrappers.** Wire case-study modals, mega-dropdown menus, `[data-ui-preview]` tab switchers and FAQ disclosures directly onto `@radix-ui/react-dialog`, `@radix-ui/react-navigation-menu`, `@radix-ui/react-tabs` and `@radix-ui/react-accordion` styled with your CSS Modules (`var(--lp-*)`). Skip `components/ui/dialog.tsx` and similar shadcn wrapper components: they inject hardcoded `p-6`, `rounded-lg`, conflicting overlay animations and duplicate `×` close buttons that break editorial dossier layouts, hover-bridge geometry (`12px` transparent `::before`) and the `250ms` hover/click guard.
2. **Inherit the approved `<video>` playback contract verbatim.** Do not hardcode `loop` onto every hero `<video>`. Inspect the approved mock and preserve its exact playback mode:
   - **Continuous ambient loop (`H04`, `X05`, `X07`, etc.):** Keep `autoplay muted loop playsinline preload="metadata" poster="..."` with `[data-video-toggle]` pause/play.
   - **One-shot cinema (`S10` aperture passthrough, `X09` entry-to-idle, etc.):** Omit `loop` when the mock omits it so the film plays once and freezes cleanly on its tail frame, use `preload="auto"` so playback begins without buffering stutter, support replay/pause via `[data-video-toggle]` (`aria-pressed` / `aria-label`), and hold the static `poster` under `prefers-reduced-motion: reduce`.
3. **Adapt a single-page floating header (`C08` / `C11`) into a multi-route shared `<SiteHeader>`.**
   - Apply the negative hero-overlap margin (`margin-bottom: calc(var(--hdr-h) * -1)`) **only** on full-bleed hero routes (such as `/`), and switch to standard `position: sticky; top: 0` layout flow on lower pages (`/services`, `/cases`, `/contact`).
   - Resolve the initial light or dark header polarity prop on the server (SSR) from the route's top surface so light-ground lower pages never flash unreadable white nav text before hydration.
   - Scope scroll-polarity `IntersectionObserver` / hit-testing strictly to `main [data-surface]` — never document-wide `[data-surface]` — so scrolling a dark `<footer>` (`data-surface="dark"`) into the viewport never flips the top header on a light lower page.
4. **Disable viewport prefetching on `<Link>` targets scheduled for a later PR or Issue.** In Next.js App Router, `<Link>` prefetches its destination RSC payload as soon as the link enters the viewport, firing `404 (Not Found)` network and console errors when that lower route has not shipped yet. Add `prefetch={false}` to any `<Link>` pointing to an unbuilt route until the route lands, then remove `prefetch={false}` once the route exists.

## 5. Multi-Locale (`i18n`) Integration

When porting into a localized repository (`next-intl`, Astro i18n routing or dictionary-driven locales):

- **Preserve rich inline phrase chunks in message dictionaries.** Structure `messages/ja.json` and `messages/en.json` so rich formatting hooks (`t.rich(...)` for `<span className="ib">` Japanese phrase breaks and `<code>` inline tokens) survive translation cleanly rather than collapsing headings into plain strings.
- **Scope `word-break: auto-phrase` strictly to `:lang(ja)`.** Declare `word-break: auto-phrase` inside `:lang(ja)` selectors (`:lang(ja) .heading { word-break: auto-phrase; text-wrap: balance; }`) while keeping `text-wrap: balance` for Latin locales so English headings never wrap at awkward mid-phrase boundaries.
- **Verify English text expansion at `1440px` and `390px`.** English labels and sentences often run 25–40% wider than Japanese; check mega-menus, keycap CTAs, bento shelves (`U14`) and `1px` ledger cells in `/en` at both desktop and mobile widths to confirm zero wrapping collisions or clipped buttons.

## 6. Anti-Regression Rules and Asset Mapping

1. **Map every mock asset to exact `public/` paths.** Copy every image, video and `poster.jpg` referenced by the approved HTML into `public/` (or `src/assets/`) and verify each path: include both dark-surface and light-surface brand logo variants for polarity-switching headers, apply `filter: brightness(0)` (or dark-ink SVG fills) to white-fill client/supporter SVG logos placed on light sections so they never vanish, and pass exact pixel `width`, `height` and descriptive `alt` text to `next/image` or `astro:assets` `<Image />` (omitting `priority` on off-screen lower sections).
2. **Keep banned slop out of JSX, CSS Modules and Astro components.** Do not insert introductory `<p>` blurbs under navigation or Contact `<h2>` headings or duplicate summary boxes repeating figures right above `<dl>` / metric strips (`eyebrow-heading-caption-sandwich`), do not build non-`blockquote` `border-left` + background callout boxes in `.module.css` or Tailwind (`rounded-single-side-accent-border`), do not attach `<ArrowRight />` / `<ArrowUpRight />` to text-bearing links or buttons (`arrow-glyph-in-cta`), do not stuff parenthetical remaining counts (`さらに表示（残り {remaining} 件）`) into load-more buttons (`section-footnote-disclaimer`), do not add street addresses or company taglines to the footer (`footer-address-or-tagline-slop`), do not cap full-bleed heroes at `820px`–`900px` (`min-height: max(620px, 100svh); min-height: max(620px, 100dvh);`), keep `min-width: 0` on CSS Grid children inside `[data-ui-preview]`, stretch mobile (`width <= 640px`) card/section CTAs to `width: 100%; min-height: 48px` (icon controls `>= 44px`), and remove `#demo-controls` and temporary `.lh-work/` artifacts before opening a PR unless the repository tracks `mocks/`.

## 7. Wiring Diff and Browser Parity Verification (1440px and 390px)

Start the framework dev or preview server and run mechanical source, wiring and browser checks before opening a pull request:

```bash
node <skill-dir>/references/scripts/landing-humanizer-check.mjs --follow-imports <route-dir>
node <skill-dir>/references/scripts/render-check.mjs <dev-url> \
  [--settle-ms 2800] \
  --contact-sheet .lh-work/after-sheet.png \
  --slices-dir .lh-work/after-slices
node <skill-dir>/references/scripts/wiring-check.mjs compare \
  --before .lh-work/before-wiring.json \
  --after <chrome-dir> <route-dir> \
  --compare-html .lh-work/compare.html
```

Hand `.lh-work/after-slices/` (native `1:1` `1440×900` and `390×844` slices, never `--contact-sheet` alone) to **Role 4: Independent Adversarial Evaluator** (`references/adversarial-evaluator.md`, Gate 2) and require `VERDICT: PASS` alongside these parity checks:

- Surface polarity, `1px` hairlines (`border-color: var(--lp-border)`), font resolution on `:root`, section padding (including fixed-header anchor offsets on dark/light alternating sections) and logo contrast match the approved `index.html` across every locale.
- Zero lost links, form field `name` / `register()` bindings or `data-testid` attributes when replacing an existing route, zero horizontal overflow (`documentElement.scrollWidth <= innerWidth`), zero broken media and zero console or hydration errors at `1440px` and `390px`.
- Interactive states (mega-dropdown hover/focus, direct Radix `<Dialog>` open/ESC close, UI tabs, one-shot or looping video replay/pause button) work by pointer and keyboard.
