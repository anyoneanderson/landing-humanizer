# landing-humanizer

English | [日本語](README.ja.md) | [Live Interactive Catalog (GitHub Pages)](https://anyoneanderson.github.io/landing-humanizer/)

An agent skill for designing, building, auditing, polishing, and porting Japanese landing pages, corporate sites, brand sites, event pages, and recruitment pages that read as human-designed production sites—blocking delivery until static and headless Chromium checks report `FAIL 0`. Works with Claude Code, Codex CLI, Google Antigravity (`agy`), Cursor, and any agent that reads `SKILL.md`.

Left on its own, a coding agent turns a landing page prompt into unmistakable AI slop: neon purple-to-indigo hero gradients, an eyebrow pill + gradient headline + two-sentence restating subtitle sandwich on every section, a four-cell ruled KPI strip of ungrounded superlatives (`No.1`, `99.9%`, `10,000+ companies`) stamped right below the hero, stacked three-column icon-in-circle card grids with thick `border-left` stripes, gratuitous `<ArrowUpRight />` icons or trailing `→` glyphs on every button, and awkward mid-phrase Japanese line wraps.

`landing-humanizer` replaces generic templates with editorial art direction and mechanical verification. It composes pages from 101 measured spatial, visual, and choreography parts across 8 catalog files, applies 1 of 10 `--lp-*` CSS custom-property token sets measured from production Japanese and global sites, routes work across 4 execution modes (`full`, `subpage`, `polish`, `audit`) from greenfield mocks through Next.js / Astro / React ports and live URL cleanups, and verifies every deliverable with zero-dependency static checks plus headless Chromium layout, contrast, and wiring checks (`FAIL 0`).

![Before and After: Typical AI-generated landing page slop vs landing-humanizer](docs/images/hero-before-after.png)

## Install

Install globally with the `skills` CLI:

```bash
npx skills add anyoneanderson/landing-humanizer -g -y
```

Or install directly as a Claude Code plugin:

```bash
claude plugin install landing-humanizer --marketplace anyoneanderson/landing-humanizer
```

For Codex CLI:

```text
$skill-installer install https://github.com/anyoneanderson/landing-humanizer/tree/main/skills/landing-humanizer
```

## Four Execution Modes & Framework Porting

`SKILL.md` routes every request to the lightest mode that fits the codebase—whether starting a brand-new landing page from sales notes, adding `/services` or `/cases` to an existing Next.js site, or de-slopping a live production URL without breaking forms or links.

| Mode | Target Situation | Workflow & Guardrails |
| --- | --- | --- |
| `full` | Greenfield LP or full brand / top-page renewal | Locks facts and reader psychology in `BRIEF.md` and `BRIEF.review.html`, splits work across Web Director, Copywriter (`copywriting-humanizer`), 3 parallel Designer subagents (options A/B/C), and optional Video Creator (`video-humanizer`), approves single-file HTML at `FAIL 0`, then runs Stage-2 framework porting |
| `subpage` | Lower pages (`/services`, `/cases`, `/company`, `/contact`) on an established site | Locks immediately to the site's existing `:root` `--lp-*` tokens and shared header/footer shell, skips the 4-question interview and 3-option board, maps chapters onto the 101 catalog parts (`data-part="<ID>"`), and preserves measured geometry in CSS Modules (`.module.css`) or Astro `<style>` |
| `polish` | In-place de-slopping of a live URL or existing `.tsx` / `.astro` / `.module.css` route | Snapshots live pages via `snapshot-url.mjs`, removes token drift, side-stripe boxes, eyebrow sandwiches, and arrow clutter while preserving all `href` targets, form/`register()` fields, and `data-testid` hooks via `wiring-check.mjs` |
| `audit` | Read-only diagnosis of a live URL, staging preview, or repository route | Runs `landing-humanizer-check.mjs` (`file:line`) and `render-check.mjs --contact-sheet` at `1440×900` and `390×844`, returning ranked findings and the recommended execution mode with zero file churn |

For production repositories using **Next.js App Router**, **Astro**, **React**, **Vue**, and **Tailwind CSS / CSS Modules**, `references/framework-porting.md` defines a strict Stage-2 porting contract: `:root` `--lp-*` custom properties live once in `globals.css` (bound to `next/font` variables on `<html>`), asymmetric editorial part geometries stay in scoped CSS Modules or Astro `<style>` rather than lossy utility approximations, `<video>` loop and one-shot choreography stay intact, and parity is checked across `landing-humanizer-check.mjs --follow-imports`, `render-check.mjs`, and `wiring-check.mjs compare`.

## 10 Measured Design Token Sets

Every catalog part and showcase references the exact same 54 CSS custom properties (`--lp-*` and `--brand-*`) with zero hardcoded hex colors outside `/* TOKENS:BEGIN … */` to `/* TOKENS:END */` (except `<svg data-brand-logo>`). Client brand colors override only `--brand-accent`, `--brand-accent-hover`, `--brand-accent-subtle`, and `--brand-secondary`, so swapping a token block restyles typography, surfaces, hairlines, corner radii, and scrims across the entire page without breaking contrast.

![Same B2B SaaS showcase rendered across 4 contrasting --lp-* token systems](docs/images/tokens-showcase.png)

| Token File | Polarity | Measured Basis & Character |
| --- | --- | --- |
| `jp-saas-crisp.css` | Light | Yoom / SmartHR-measured: crisp white, vivid blue `#0B5FFF`, Plus Jakarta Sans + Noto Sans JP, `6px / 10px / 16px` radii |
| `linear-obsidian.css` | Dark | Linear-measured: `#08090A` obsidian canvas, `1px` structural hairlines, lavender `#5E6AD2`, zero neon glow |
| `stripe-slate.css` | Light | Stripe Japan-measured: cool slate surfaces, indigo `#4F46E5`, crisp `4px / 8px / 14px` corners |
| `editorial-mincho.css` | Light | Morisawa 2026 & Japanese craft brands: warm paper `#FAF8F5`, Cormorant Garamond + Shippori Mincho display, oxblood `#8C3B2B` |
| `sanu-earth.css` | Light | SANU SHELL / VUILD-measured: linen `#F2EEE4` and charcoal ink `#322E21` paired with terracotta `#D9532F` |
| `corporate-navy.css` | Light | JAFCO & executive advisory sites: trust-first white and navy `#1E40AF`, tight `2px / 4px / 6px` corners |
| `recruit-vivid.css` | Light | Aflac Recruit / Goodpatch-measured: high-jump display typography, clear blue `#096FC8`, energetic spacing |
| `clinic-gentle.css` | Light | Japanese clinics & local hospitality: Zen Maru Gothic rounded display, mint white, calm green `#277363` |
| `architect-mono.css` | Light | JAFCO & Tokyo design/tech conferences: Space Grotesk, `0px` monochrome hairline grid, one signal red `#DC2626` |
| `emerald-cloud.css` | Dark | Supabase & enterprise data cloud LPs: deep pine dark `#0A0E0D`, crisp `1px` borders, emerald `#10B981` |

## 101 Composable Parts & 9 Complete Showcases

Pages are classified along a 5-axis hashtag taxonomy (`purpose`, `domain`, `visual`, `motion`, `tone`) and composed chapter by chapter from 101 `<section data-part="<ID>">` skeletons—avoiding back-to-back skeleton repetition and capping utility tables/lists to at most one third of the page. Browse all 101 parts and 9 complete showcases with multi-axis hashtag filtering and live 10-token switching in the [Interactive GitHub Pages Catalog](https://anyoneanderson.github.io/landing-humanizer/).

![4 complete showcases: B2B SaaS arch portrait, vertical Mincho craft brand, monochrome tech conference, and frosted-header editorial photo Bento](docs/images/showcases-showcase.png)

### Parts Catalogs (`references/parts/`)

| Catalog File | Range | Included Spatial, Visual & Choreography Parts |
| --- | --- | --- |
| `01-heroes.html` | `H01`–`H20` | Color-field knockout poster, 50:50 edge split, Swiss geometric canvas, 14px inset frame, whitespace collage, diagonal clip, rising console window, bottom stencil, giant display overlap, corner-pinned grid, vertical Mincho sizzle, device stickers, two-tone seam block, event venue bar, arch portrait + live record card, floor-level tilted plate, moiré poster + ticket strip, stand-in film stage, scene-switcher cinema, sharp 1px editorial Bento |
| `02-visual-spreads.html` | `V01`–`V16` | Staggered wide/macro pair, scroll curtain slit, chapter photo crossfade, hover-row photo swap, horizontal filmstrip rail, asymmetric magazine mosaic, curved SVG `textPath` seal, full-bleed interlude, tabbed 16:9 gallery, shallow parallax overlap, masking-tape work snapshot, whole-to-macro loupe, alternating vertical-spine edge bleeds, stacked frameless lookbook, opposite-drifting uneven rails, staggered outer-spine soft cards |
| `03-editorial-type.html` | `T01`–`T11` | Manifesto + working rules, poster numerals, vertical-against-horizontal contrast, light-to-dark color inversion, angled & wave turns, SVG logo marquee, knockout highlight, three airy numerals, centered English chapter head, hairline-ruled split chapter head, hairline noun chapter head |
| `04-product-and-proof.html` | `U01`–`U15` | Hotspot UI pins, three-node orthogonal SVG flow, before/after toggle, sticky card stack, one-line CLI diff check, environmental portrait voice, SVG emblem logo wall, honest one-line comparison matrix, offline-to-HQ sync tablet, API contract check, area-contrast priority Bento, claim beside live log window, proportional scale, stepped-cutout works Bento, vertical-title folder-tab rail |
| `05-schedules-and-lists.html` | `S01`–`S09` | Five-column filterable timetable, square speaker portraits, one-line roles index, dot hours table, SVG floor map + four access rows, native `<details>` FAQ, personal agenda builder with `.ics` export, role rows handing selection into `<dialog>`, monochrome principal portrait + hairline record |
| `06-conversion-and-shell.html` | `C01`–`C11` | Inline availability bar, tactile D2C purchase form, two-tier pricing with live range calculator, live-validated consultation form, closing CTA band, sticky header + 3-column footer, angled monograph request spread, frosted-glass floating header, inverted 44%-void architectural sitemap footer, oversized wordmark colophon footer, 3-zone header with live-preview mega-menu |
| `07-cta-and-marks.html` | `A01`–`A06`, `M01`–`M04` | Signature CTAs (raised keycap with condition chip, keycap + quiet sub-pill, double-ring medallion, notched photo corner, full-row hairline link, perforated barcode ticket) and tactile marks (rosette stamp, vertical craft seal, live state pill, vertical edge note) |
| `08-choreography.html` | `X01`–`X09` | Split-shutter opening intro, dual video + optical blur-dissolve calligraphy catch, motionless sans + frame-breaking handwritten stroke, baseline line riser + tape-wipe, framed Living-Still expanding to full bleed, 50:50 sticky media stage & focus index, counter-phase scatter with Living-Still video slots, polygon shard windows sharing one video, entry-to-idle dual-video stage + curtain-pull sticky colophon footer |

### Complete Showcases (`references/showcases/`)

| ID | File | Default Token | Hero & Chapter Composition |
| --- | --- | --- | --- |
| `01` | `01-saas-kiroku.html` | `jp-saas-crisp` | Arch-masked warehouse operator portrait + live inspection card (`C06 H15 A02 M03 U09 C03 C05`) |
| `02` | `02-tech-split-architecture.html` | `linear-obsidian` | 50:50 daylight studio photo & 1px coordinate-grid dark slab (`C06 H02 T01 V04 U02 U05 T04 C04`) |
| `03` | `03-recruit-aoba.html` | `recruit-vivid` | Floor-level robotics lab photo with tilted label plate & role-to-dialog handoff (`C06 H16 V11 T05 U06 S08 A03`) |
| `04` | `04-craft-vertical-editorial.html` | `editorial-mincho` | Full-bleed pour photo with vertical Mincho, scroll curtain & SVG drawing (`C06 H11 V02 V01 V07 C02`) |
| `05` | `05-hospitality-retreat.html` | `sanu-earth` | 14px inset-frame forest cabin visual, inline booking bar & room tabs (`C06 H04 C01 V02 V01 V09 S05`) |
| `06` | `06-conference-event.html` | `architect-mono` | Conference hall photo with framed date/venue bar, speaker grid & 5-column timetable (`C06 H14 S02 S01 V01 S05 C03 S06`) |
| `07` | `07-print-shift.html` | `stripe-slate` | Oversized moiré display type, `.ics` personal agenda builder & perforated ticket (`C06 H17 T01 S07 A06`) |
| `08` | `08-brand-studio-agency.html` | `linear-obsidian` | Scene-switcher cinema with standalone English line, stepped-cutout Works & colophon (`C06 H19 U14 V13 S09 C07 C10`) |
| `09` | `09-luxury-editorial-showcase.html` | `architect-mono` | Frosted header over 1px photo Bento, lookbook, spine bleeds & staggered outer-spine cards (`C08 H20 V14 V13 V16 V15 C07 C09`) |

## Static & Headless Browser Verification

`SKILL.md` blocks delivery until static checks and (when a browser runtime is available) headless Chromium checks report `FAIL 0`.

```bash
# Static check on a single-file HTML mock, JSX/TSX/Astro/Vue component, or CSS Module graph
node skills/landing-humanizer/references/scripts/landing-humanizer-check.mjs path/to/landing.html
node skills/landing-humanizer/references/scripts/landing-humanizer-check.mjs --follow-imports src/app/services/page.tsx

# Headless Chromium layout, contrast, focus-visible, tap-target, contact-sheet & motion-strip checks
node skills/landing-humanizer/references/scripts/render-check.mjs path/to/landing.html \
  --settle-ms 600 --contact-sheet contact-sheet.png --motion-strip motion-strip.png

# Snapshot a live or staging URL for offline audit/polish + preserve links, forms & test hooks
node skills/landing-humanizer/references/scripts/snapshot-url.mjs https://example.com/lp snapshot.html --screenshot before-1440.png
node skills/landing-humanizer/references/scripts/wiring-check.mjs extract src/app/services --out before-wiring.json
node skills/landing-humanizer/references/scripts/wiring-check.mjs compare --before before-wiring.json --after src/app/services
```

| Checker & Scope | Enforced Rules & Guarantees |
| --- | --- |
| Token, Color & Decorative Restraint (`landing-humanizer-check.mjs`) | `hardcoded-hex-outside-tokens` (raw hex, raw `font-family`, or missing `[data-part]` adoption), `missing-hashtag-meta`, `neon-purple-gradient-slop`, `rounded-single-side-accent-border` (non-`blockquote` `border-left` / `border-inline-start` callout stripes across HTML, Tailwind, and `.module.css`), `emoji-as-feature-icon`, `arrow-glyph-in-cta` (text arrows and decorative `<ArrowRight>` / `<ArrowUpRight>` icons) |
| Composition & Section Rhythm (`landing-humanizer-check.mjs`) | `stacked-three-card-grids`, `abstract-hero-no-visual`, `under-hero-kpi-stamp` (4+ ruled figures under the hero), `plain-text-ticker-strip`, `table-heavy-page-ratio` (>40% utility sections), `repeated-hairline-row-sections` (3+ ruled text-list sections in a row), `stacked-two-line-row-cell`, `metric-bottom-caption`, `footer-address-or-tagline-slop` |
| Copy Budget, Typesetting & Credibility (`landing-humanizer-check.mjs`) | `eyebrow-heading-caption-sandwich` (`.eyebrow` + `h2` + `<p>` sandwiches, captions added to caption-free parts, duplicate numeric summary boxes), `hero-copy-and-assure-clutter` (>120 visible hero chars, check-mark lists, >2 hero buttons), `prose-paragraph-overbudget`, `ai-poem-headline`, `ungrounded-hype-statistic`, `dishonest-comparison-table`, `cliche-dummy-copy`, `section-footnote-disclaimer` (leaked `BRIEF.md` markers, notes, and remaining-count button clutter), `missing-japanese-heading-wrap` (`word-break: auto-phrase` + `text-wrap: balance`), `wide-japanese-letter-spacing` |
| Media, Motion & Accessibility (`landing-humanizer-check.mjs`) | `photo-tag-without-media`, `placeholder-image-service`, `fake-avatar-testimonial`, `image-missing-dimensions-or-alt`, `video-missing-poster-or-attrs`, `hero-media-without-scrim`, `infinite-cta-pulse`, `excessive-reveal-motion`, `misused-aria-or-custom-modal` |
| Real-Browser & Functional Wiring (`render-check.mjs`, `wiring-check.mjs`) | At `1440×900` and `390×844`: `render-page-error`, `render-horizontal-overflow`, `render-hero-fold-bleed`, `render-invisible-logo-or-text` (e.g. white-fill SVG logos vanishing on light surfaces), `render-focus-visible-missing` (10-`Tab` ring audit), `render-mobile-tap-target` (`>=44px` controls, full-width mobile CTAs), plus zero dropped `href` links, `<form>` / `register()` field names, or `data-testid` hooks |

## Testing the Skill

Verify all 10 token sets × 8 parts catalogs (101 parts) + 9 showcases, all 34 static rules (HTML, JSX/TSX/Astro, and `.module.css` `--follow-imports`), render/wiring contracts, and bilingual documentation parity:

```bash
bash skills/landing-humanizer/references/scripts/tests/run_tests.sh
```

## Related Skills & License

Part of the **humanizer** series of agent skills:

- [anyoneanderson/dashboard-humanizer](https://github.com/anyoneanderson/dashboard-humanizer) — Japanese admin screens and operational B2B dashboards (12 screen archetypes, 21 section blocks, 11 measured `--ui-*` token sets, and `dashboard-humanizer-check.mjs`).
- [anyoneanderson/video-humanizer](https://github.com/anyoneanderson/video-humanizer) — Hero Cinema and Living-Still web video choreography (`S01`–`S14` specimens, zero-credit moving animatic gate, Kling / Veo prompt skeletons, and media/HTML verification).
- `copywriting-humanizer` and `ja-humanizer` in [anyoneanderson/agent-skills](https://github.com/anyoneanderson/agent-skills) — Japanese and English landing page copywriting (`No tagline` / `Navigation heading` / `Persuasive heading` roles) and tiered removal of AI tells from Japanese technical prose, PR/Issue bodies, specifications, and business mail.

Released under the [MIT License](LICENSE).
