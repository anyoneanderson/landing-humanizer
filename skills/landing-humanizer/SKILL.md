---
name: landing-humanizer
description: |
  Design and build a Japanese landing page, brand site, corporate site, service site,
  event page or recruitment page without AI slop — or audit and de-slop an existing live
  URL, staging preview or Next.js, React, Astro or Tailwind route. Lock BRIEF.md, map
  chapters onto 101 spatial, visual and choreography parts, apply 1 of 10 measured token
  sets, pass static + rendered browser checks with FAIL 0, and port or polish routes
  without breaking links or forms.

  English triggers: "make a landing page", "build an LP", "redesign our corporate/brand site", "implement this LP in Next.js/Astro", "detect and fix AI slop on this page/URL", "de-slop /services"
  日本語トリガー: 「LP のモックを作って」「LP を作って」「コーポレートサイトをリニューアル」「採用ページを作って」「Next.js/Astro で LP を実装」「このページのAI臭さを検出して修正して」「既存ページ・URLのスロップを診断・修正」
license: MIT
---

# landing-humanizer — Japanese landing pages without AI slop

Produce one self-contained HTML file per requested page on `full` builds and renewals, build or rebuild a lower page of an established site directly from catalog parts in `subpage` mode, or diagnose and surgically de-slop an existing live URL or `.tsx`/`.astro` route in `audit` / `polish` mode (`references/unslop-audit.md`). On `full` builds, read the material, ask only what it leaves open and lock the script in `BRIEF.md`; then map its chapters onto parts or custom sections, make the visuals, apply one token set, and pass `references/scripts/landing-humanizer-check.mjs` with FAIL 0. Never skip this skill because the target repository uses Next.js, React, Astro, Vue or Tailwind CSS: on `full` builds and renewals always lock `BRIEF.md` and approve the single-file HTML with FAIL 0 first, then port with `references/framework-porting.md`; on lower pages of an established site or existing routes, run `references/unslop-audit.md` (`subpage`, `polish` or `audit`). The user never names part IDs or token sets; they are the agent's internal dictionary.

## Language Rules

1. **Auto-detect input language** → output in the same language
2. Japanese input → Japanese output, use `references/*.ja.md`
3. English input → English output, use `references/*.md`
4. Explicit override takes priority (e.g., "in English", "日本語で")

The language rules above govern conversation and reports. Copy inside the mock is Japanese unless the user asks for another language, because the rules and the checker target Japanese pages.

`<skill-dir>` below means the directory that contains this `SKILL.md`.

## Files

| Path | Use |
| --- | --- |
| [references/page-brief.md](references/page-brief.md) | Reading the material, the interview, director fill-ins, the `BRIEF.md` template and the rules against puzzle-stuffing |
| `references/catalog.json` | Machine-readable hashtags (5 axes, 29 tags), token sets, 46 assets, 8 part files, 101 parts and 9 showcases |
| [references/parts-index.md](references/parts-index.md) | Index of all 101 parts with intent and hashtags, the 9 showcases and composition rules |
| [references/landing-rules.md](references/landing-rules.md) | Text budget, copy, composition, typesetting, color, motion, media, modern HTML/CSS/JS and the 34-rule map |
| [references/art-direction.md](references/art-direction.md) | The 46 bundled photos, spatial masks, camera-distance rhythm, image generation and fallbacks |
| [references/framework-porting.md](references/framework-porting.md) | Porting an approved HTML page (or `subpage` catalog sections) to Next.js, Astro, React and Tailwind without token drift |
| [references/unslop-audit.md](references/unslop-audit.md) | Auditing, de-slopping and building lower pages on existing live URLs and Next.js / Astro / React routes (`audit`, `polish`, `subpage` and `full` triage) |
| `references/tokens/*.css` | The 10 token sets below; each defines the same 54 custom properties |
| `references/parts/*.html` | The 8 parts catalogs; each part is a `<section data-part="<ID>" id="<ID>">` |
| `references/showcases/*.html` | 9 complete pages, each with a different hero silhouette |
| `references/assets/*` | 46 text-free photographs (PNG and JPEG) referenced as `../assets/<name>` |
| `references/scripts/build-brief-review.mjs` | Builds the review board HTML (`<name>.review.html`): 01 plan and 02 story summarized from `BRIEF.md`, `PRODUCT.md` and `BRIEF.board.json`, 03 design options side by side, 04 final check; per-block notes and exports (template `brief-review-template.html`) |
| `references/scripts/landing-humanizer-check.mjs` | Static HTML / JSX / Astro / CSS Module / Tailwind checker (plus `--render`); must exit 0 before you present |
| `references/scripts/snapshot-url.mjs` | Snapshots a live or local URL into self-contained HTML plus 1440px and 390px baseline screenshots |
| `references/scripts/render-check.mjs` | Headless browser layout, contrast, focus, tap-target, `--contact-sheet` and `--motion-strip` checker |
| `references/scripts/wiring-check.mjs` | Extracts and compares links, form / `register()` field names, `data-testid` hooks and before/after boards |
| `references/scripts/tests/run_tests.sh` | Contract tests for tokens, catalog, parts, showcases and checker rules |

Required reading by mode (`.ja.md` versions for Japanese): in `audit`, `polish` and `subpage` read `references/unslop-audit.md` first; in `polish`, `subpage` and `full` always read `references/landing-rules.md` in full before editing or writing any markup or CSS; in `subpage` and `full` always read `references/parts-index.md` and the target `references/parts/*.html` files before mapping or coding sections; in `full` also read `references/page-brief.md` before Step 1 and `references/art-direction.md` before making or choosing any photo or video.

### Token Sets

| File | Character | Default for |
| --- | --- | --- |
| `jp-saas-crisp.css` | White, vivid blue `#0B5FFF`, Plus Jakarta Sans with Noto Sans JP | `parts/01`, `parts/06`, `parts/07`, showcase `01` |
| `linear-obsidian.css` | Obsidian dark `#08090A`, 1px hairlines, lavender `#5E6AD2` | `parts/08`, showcases `02`, `08` |
| `stripe-slate.css` | Cool slate white, indigo `#4F46E5`, crisp 4px to 14px corners | `parts/04`, showcase `07` |
| `editorial-mincho.css` | Warm paper, Cormorant Garamond and Shippori Mincho display, oxblood `#8C3B2B` | showcase `04` |
| `sanu-earth.css` | Linen `#F2EEE4`, charcoal ink, terracotta `#D9532F` | `parts/02`, showcase `05` |
| `corporate-navy.css` | White and navy `#1E40AF`, 2px to 6px corners | `parts/05` |
| `recruit-vivid.css` | High-jump display type, clear blue `#096FC8` | showcase `03` |
| `clinic-gentle.css` | Zen Maru Gothic, mint white, calm green `#277363`, soft corners | clinics and salons |
| `architect-mono.css` | Space Grotesk, monochrome 0px grid, one signal red | `parts/03`, showcases `06`, `09` |
| `emerald-cloud.css` | Deep pine dark `#0A0E0D`, emerald `#10B981` | data and developer platforms |

### Parts Catalogs

Each part is copied as its `<section data-part="<ID>">`, the CSS under its ID comment and its script under the same comment.

| File | Parts |
| --- | --- |
| `references/parts/01-heroes.html` | `H01`–`H20` hero compositions: color-field knockout poster, 50:50 edge split, Swiss geometric canvas, inset frame, whitespace collage, diagonal clip, centered rising window, bottom stencil, giant display overlap, corner-pinned grid, vertical Mincho, device stickers, two-tone block, event venue bar, arch portrait with a record card, floor-level photo with a tilted plate, moiré poster with a ticket strip, scene-still stand-in film stage, scene-switcher cinema with a one-line English statement, sharp-frame editorial bento |
| `references/parts/02-visual-spreads.html` | `V01`–`V16` photo spreads: staggered pair, scroll curtain, sticky crossfade, hover-row swap, horizontal rail, magazine mosaic, text-path seal, cinematic interlude, tabbed gallery, parallax overlap, taped work snapshot, whole-to-macro loupe, alternating vertical-spine edge bleeds, stacked frameless lookbook, opposite-drifting uneven rails, staggered outer-spine two-card pair |
| `references/parts/03-editorial-type.html` | `T01`–`T11` type, turns and standalone chapter heads: manifesto, poster numerals, vertical against horizontal, color inversion, angled and wave dividers, SVG logo marquee, knockout highlight, three airy numerals, centered English chapter head, hairline-ruled split chapter head, hairline noun chapter head |
| `references/parts/04-product-and-proof.html` | `U01`–`U15` product and proof: hotspot pins, three-node SVG flow, before/after toggle, sticky card stack, one-line CLI, portrait voice, emblem logo wall, one-line comparison matrix, offline-to-HQ sync tablet, API contract diff check, priority bento, claim beside a live log window, proportional before/after scale, works bento with stepped corner cutouts, folder-tab business rail with vertical titles |
| `references/parts/05-schedules-and-lists.html` | `S01`–`S09` lists: five-column timetable, square speaker portraits, one-line roles index, dot hours table, map with four access rows, FAQ accordion, personal agenda with `.ics` export, role rows handing the role to an interview dialog, monochrome principal portrait with a hairline record |
| `references/parts/06-conversion-and-shell.html` | `C01`–`C11` conversion and shell: inline booking bar, D2C purchase, two-tier pricing, three-field form, closing band, sticky header and one-row footer, an angled-monograph request spread with understated 20px type, frosted-glass header floating over the first visual, inverted architectural footer with left void and 3-column sitemap, oversized wordmark colophon footer, 3-zone header with a 2-column hover/focus live-preview mega-menu |
| `references/parts/07-cta-and-marks.html` | `A01`–`A06` signature CTAs and `M01`–`M04` marks: raised keycap with a condition chip, keycap with a sub-pill, double-ring medallion, notched photo corner, full-row hairline link, perforated ticket, rosette stamp, craft seal, state pill, vertical edge note |
| `references/parts/08-choreography.html` | `X01`–`X09` opening intro, video-coupled calligraphy, sticky parallax and dual-video stage: split-shutter opening intro, dual video + gradient calligraphy catch with optical blur-dissolve, motionless sans + frame-breaking handwritten word, baseline line riser + horizontal tape-wipe, framed Living-Still break expanding to full bleed, 50/50 sticky media stage & focus index, counter-phase scatter with Living-Still video slots, polygon shard windows sharing one blob video, entry-to-idle dual-video stage + curtain-pull sticky footer |

### Showcases

| File | Hero | Parts |
| --- | --- | --- |
| `references/showcases/01-saas-kiroku.html` | Arch-masked operator portrait with a live record card | `C06 H15 A02 M03 U09 C03 C05` |
| `references/showcases/02-tech-split-architecture.html` | 50:50 studio photo and dark slab | `C06 H02 T01 V04 U02 U05 T04 C04` |
| `references/showcases/03-recruit-aoba.html` | Floor-level photo with a tilted label plate | `C06 H16 V11 T05 U06 S08 A03` |
| `references/showcases/04-craft-vertical-editorial.html` | Macro photo with vertical Mincho | `C06 H11 V02 V01 V07 C02` |
| `references/showcases/05-hospitality-retreat.html` | Inset-frame video with an 18-char title | `C06 H04 C01 V02 V01 V09 S05` |
| `references/showcases/06-conference-event.html` | Venue photo with a framed date and venue bar | `C06 H14 S02 S01 V01 S05 C03 S06` |
| `references/showcases/07-print-shift.html` | Moiré display type with a perforated ticket strip | `C06 H17 T01 S07 A06` |
| `references/showcases/08-brand-studio-agency.html` | Scene-switcher cinema with a one-line English statement | `C06 H19 U14 V13 S09 C07 C10` |
| `references/showcases/09-luxury-editorial-showcase.html` | Sharp-frame photo bento under a frosted-glass header | `C08 H20 V14 V13 V16 V15 C07 C09` |

## Text Budget: Never Pad Short Prompts

When the request gives only a few facts, never fill the gaps with invented words: no caption above or below a heading, no two- or three-sentence explanation, no check-mark reassurance list under a button, and no note under a block. Visuals, space and type carry the meaning. The page grows taller only by the number of real content units the user supplied (rooms, speakers, cases, features, photo cuts), never by longer text.

| Page type | Example | Hero budget | Elsewhere |
| --- | --- | --- | --- |
| Mood (`#sizzle-mood`, `#video-loop`) | showcases `04`, `05` | 50 chars or fewer, no button (booking sits in the header and the part below) | No `。`, no `.eyebrow`, no `<figcaption>` sentences, short poetic phrases beside photos |
| Information (all other pages) | showcases `01`, `06` | 120 visible chars or fewer, UI mockup text included; no `<table>` or `<dl>`; at most 2 buttons | Narrative `<p>` of two short sentences at most and about 8 `。` per page, or twice the non-hero sections up to 14 when there are five or more (above that up to 20 is a WARN, more fails); one-line figures, table cells and tab labels |

## Roles: Web Director and Web Designer

This skill runs in one of two roles; details are in `page-brief.md` section 5.

- **Web Director (default)**: the main session. It runs Steps 1 and 2, gets the plan and story approved on the review board HTML, has a fresh subagent write the chapter copy with `copywriting-humanizer`, has three fresh Designer Mode subagents build design options A, B and C (hero and chapter 2), lets the user pick one on the board, optionally delegates custom hero or product motion (`entry.mp4` + `idle.mp4` + `poster.jpg`) to a fresh Video Creator subagent with `video-humanizer` when installed, resumes the chosen designer to build every chapter, inspects the rendered page and presents it.
- **Web Designer (Designer Mode)**: entered only when a director's handover says Designer Mode and supplies an approved `BRIEF.md`, the chapter copy and the output path. Skip Step 1 and the delegation in Step 2 item 9, follow the direction, parts and token set the handover names, run Steps 3 and 4 and the checker of Step 5, and return the HTML path and the checker result to the director. For a design option build only the header (optional), the hero and chapter 2 and check with `--partial-preview`; when resumed after the user chose your option, keep the approved hero and chapter 2, build the remaining chapters and check without it.
- **No re-delegation loop**: in Designer Mode never ask the user anything and never start a copywriter or another designer subagent, even where this file says to delegate. Without an approved brief or chapter copy, write no copy of your own; return the request to the director, naming what is missing.

## Execution Flow

Route the request to the lightest fitting mode first (`references/unslop-audit.md` section 1):
- **`audit`**: Read-only `file:line` + `--render` contact-sheet diagnosis and recommended mode; stop with zero churn if static + `--render` checks return 0 findings.
- **`polish`**: Surgical in-place token, surface and slop cleanup on an existing URL or `.tsx`/`.astro` route when section layouts already hold, preserving links, forms and site `--lp-*` tokens (`unslop-audit.md`).
- **`subpage`**: Rebuilding or adding a lower page (`/services`, `/cases`, `/company`, `/media`, `/contact`, etc.) on a site whose brand tokens (`globals.css` `:root` `--lp-*` / `DESIGN.md`) and shared chrome (`C08`/`C11` header, `C09`/`C10` footer) are already established: (1) skip the 4-question brand interview, 3-option A/B/C comparison board and video storyboard, locking immediately to the top page's `:root` `--lp-*` tokens and shared header/footer; (2) before writing any JSX/CSS, read `references/parts-index.md` + matching `references/parts/*.html` files, output a 1-screen chapter mapping table (`Chapter -> Adopted Catalog Part ID e.g. T10, V13, V16, U14, S09, C07 -> Spatial Skeleton -> Visual Medium`), and carry `data-part="<ID>"` onto ported `<section>` elements with measured CSS geometries in colocated CSS Modules (`.module.css`) or Astro `<style>` (freehand summary boxes, 3-card grids and decorative icon rails are forbidden); (3) verify with `landing-humanizer-check.mjs --follow-imports` (scanning `.tsx` and `.module.css`/`.css`), `wiring-check.mjs` and `render-check.mjs --contact-sheet` at `1440×900` and `390×844`.
- **`full`**: Greenfield page or full brand/top-page renewal (Steps 1–5 below: `BRIEF.md` -> 3-option A/B/C HTML comparison -> full HTML -> framework port via `framework-porting.md`).

### Step 1: Read Context, Interview Gaps and Lock `BRIEF.md`

The Web Director runs this step; Designer Mode skips it. When an approved `BRIEF.md` is handed over, reuse it without a new interview.

1. Before asking anything, read `PRODUCT.md` if the repository has one (keep its objective facts such as patents, careers, measured figures and confidentiality limits; in a renewal the new request overrides its old tagline, worldview, colors and calls to action, so confirm conflicts and never pass an outdated one to `--product` as is), any `.md`, sales material or notes the user passed, the old site URL and the reference sites. From an old site take only citable facts, never its look. From a reference site, when a browser or page-fetch tool is available, record what the first screen shows, the space-to-information ratio, which of photos, screens or type leads, and where the primary action sits; scroll it from top to bottom instead of stopping at one 1440x900 first screen (unless the user scoped it to the hero) and record the lower sections' visual-to-text area, the rhythm shifts between sections, how the header logo behaves and what to borrow or skip; and note apart whether the user borrows its look or the way it presents its work and earns trust (`page-brief.md` section 2.1). Pass an outdated `PRODUCT.md` with `--product-facts-only`. On a brand or corporate page keep apart why buyers choose the company, what the brand believes and where its name comes from, and the air the first glance should give, and ask the origin in the first round when the material does not show it. When verification material contradicts a premise of the request (rebuild or new launch), write both in part 6 and in `decisions`.
2. Ask one round with AskUserQuestion about only what the material leaves open, three or four questions at most, each with industry-specific options plus `"Choose for me" / "おまかせ"`. In priority order: the reader's arrival temperature and what actually follows each action (never invent a duration, perk or delivery date the material lacks); what the reader would otherwise do, the reason to choose this offer, its mechanism and any hesitation; the evidence allowed, price display and page depth; brand voice for this reader, reference companies or brands in any industry and whether their look or the way they present work and earn trust draws the user, and the three axes (density, lead, energy) (`page-brief.md` section 2.2). Skip what the material or earlier answers cover. When the material does not show what the customer pays for (what is entrusted to whom, for what outcome) and that changes the pitch, confirm it in the same round.
3. Write `BRIEF.md` beside the output from the six-part template in `page-brief.md` section 3. Mark settled items `[Confirmed]` / `[確定]` with their source, write a concrete director's proposal for vague or delegated items marked `[Proposed]` / `[補完案]`, and list provisional names, figures and quotes as `[Synthetic]` / `[仮置き]`. Sort interview and verification material by certainty, by what may be published (a hidden company name does not clear a predecessor's evaluation, internal history or non-public terms; verification-only background reaches neither part 5 nor the board, and part 3 names only its kind) and by its value on this page (lead, restate as a side detail, leave to a lower page, or drop) (`page-brief.md` section 2.3). When a real company's `PRODUCT.md` forbids invented figures or voices, build from mechanism, team and published facts only. Use sections 2 and 4 for the alternative and voice when relevant. In section 4, set the brand to become against today's recognition and arrival (facts `[Confirmed]`, guesses `[Proposed]`), and for each reference write what to take and what to adapt because this company's footing differs. Do not turn planning assumptions into public comparisons. Section 1 records the impression the reader should leave with, not headline copy for the screen, and section 4 decides from it the visual-vs-verbal division by the page's purpose and arrival, not by the company or industry (`page-brief.md` section 4.2). On a brand page whose opening is a `Persuasive heading`, narrow chapter 1's primary point to the one reason or stance to ask this company or person and let chapter 2 carry what the judgment rests on; when the logo, film or photos carry the opening (`No tagline`), show who can be asked for what in the following `Navigation heading` chapters. Translate the user's casual chat phrases into what the reader does and decides instead of pasting them as `[Confirmed]` copy, never promote a `[Proposed]` or open item to `[Confirmed]` when copying it into part 5, and keep one client's working vocabulary out of the service-wide explanation. Size the chapters by what the reader should judge, not by interview order or story length: close the material, keep only publishable facts that change that judgment, ask of each chapter which question would stay open without it, and write no abstract chapter that announces an impression another chapter already gives. Before the section 5 table, write the site role and flow (for a single landing page one line of arrival, this page's role and next step, with no page hierarchy; for a site one line per page) and the reader psychology as prose (who arrives with what expectation, in what order their questions are answered, what they can decide), and order the chapters by that story. In the section 5 table, the content column sorts the facts the reader takes away into `Primary point: ...` and, when needed, `Support: ...` (plus `Fixed wording: ...` only for lines that must stay verbatim, `Draft heading: ...` for a provisional heading the copywriter may rewrite, and `To confirm: ...`; an unlabeled facts-only row stays valid); it is not a sentence to pack whole into one `h2`. The last column names no part ID yet (parts and tokens are assigned per design option in Step 2) and holds the chapter's copy role (`Copy role: No tagline` / `Navigation heading` / `Persuasive heading`, also read from the fourth column) and its frame limits ("no body text", "up to four one-line items", "65 chars or fewer besides UI text") and the small frames beside the heading ("heading + four short step items, no body paragraph").
4. Build the review board HTML and show it instead of the raw brief, then wait for approval of 01 plan and 02 story or a change request before Step 2 (`page-brief.md` section 2.4). Write `BRIEF.board.json` beside the brief with the one-sentence pitch, short cards, before-and-after shifts, brand position, axes, references (screenshots when a browser is available), decisions and the per-chapter story; without it the script takes the first sentence of each item. Make no design option or wireframe at this step:

   ```bash
   node <skill-dir>/references/scripts/build-brief-review.mjs --brief BRIEF.md [--product PRODUCT.md] [--digest BRIEF.board.json] --stage plan [--prev-review BRIEF.review.json]
   ```

   On a change request, apply the notes to `BRIEF.md` (or `PRODUCT.md`, or the digest) and rebuild with `--prev-review <returned file>`; an approval counts only for the revision id it names, and the id changes with the sources and the stage. When approval or a choice arrives by word of mouth, rebuild with `--plan-approved` or `--selected-option <A|B|C>`. Add a factual correction found after approval to `errata` in the digest instead of rewriting the approved plan; `design`, `final`, `errata` and `videoPlan` never change `planRev`. Ask for approval once, never again for the brief text, and reuse an approved `BRIEF.md` without a review. Only when the user said from the start to build without questions, skip the questions, the waits and the three options, still write the board, build one option straight through and list its path and the `[Proposed]` and `[Synthetic]` entries in the final message.

### Step 2: Map the Section Script to Tokens, Hero and Parts (No Puzzle-Stuffing)

1. Fix one tag per axis from `catalog.json` `axes` (`purpose`, `domain`, `visual`, `motion`, `tone`) from parts 1 and 4 of the brief. Add a second tag on an axis only when the page really mixes two (for example `#btob #ai-saas`). Record them in one line, for example `Hashtags: #lp #btob #ai-saas #photo-heavy #interactive-ui #clean-gothic`.
2. Pick one hero from `H01`–`H20`, or build a `Custom` hero for the scene (or open on the work itself without one), by the arrival temperature, main material and energy in the brief, not by the literal industry tag. A service page that shows its engineers or floor with a venture's energy may use `H08` or `H16`; cold readers comparing vendors from a search ad never get a buttonless quiet hero (`H02`, `H04`, `H11`).
3. For each chapter of the conviction ladder (part 5 of the brief), in reading order, take a part from `V`, `T`, `U`, `S`, `C`, `A`, `M` and `X` only when its structure fits (use at most one opening/hero stage `X01`, `X02` or `X09`, and at most one or two lower scroll/living-still turns `X03`–`X08` across the page). Parts are not 1-chapter-1-part silos—compose along 3 axes (`spatial skeleton` such as `H18`, `V16` or `U14` × `choreography` `X01`–`X09` adapted in stroke and typeface to the brand's tone × `visual medium`: photo, structural SVG diagram, editorial illustration or live UI) and swap sample payloads inside skeletons (`V16` is a staggered outer-spine frame, not a chat-bubble part). A chapter with no fitting part becomes `Custom`: its own `<section>` built with `--lp-*` and `--brand-*` variables under the 34 rules, never a part made for another use (no case studies in the room-spec gallery `V09`, no development process on the type band `T04`). The hero and the middle chapters that decide the judgment may be `Custom` from the start, drawn from references or forms specific to the offer; build working blocks (pricing, FAQ, comparison, job lists, photo spreads, bento) from a part's skeleton, changing proportions and elements, and drop `data-part` after a major rework (always when sentences are added to a heading-only part). Never repeat a role (a case gallery and a separate customer-voice section) or add chapters to use more parts. Before mapping, test each pair of neighboring chapters: the next one must answer the question the reader has right after the previous one, the hero's claim above all; reorder when a chapter leaves that question hanging (`page-brief.md` sections 3 and 4.1). Let part 4's purpose shape the order and what each chapter shows: tie any people to their concrete work and evidence of how they work (no people or case chapter is required on every page), state the whole value on the first screen of a comparison or acquisition page (a brand, world or works page may leave the first screen to its first impression and let the whole page carry the grounds), show the work and its grounds in the middle, and keep the chapters before applying on the next step rather than detailed specifications.
4. Order the chapters by the story's cause and effect, never by part letter: two `V` or two `U` parts may sit side by side. Do not repeat the same visual skeleton back to back (two `<table>` sections, two card grids of the same shape, two type-only bands), never put a ruled row of four or more figures right under the hero, and keep table and list parts (`U08`, `S01`, `S04`, `S05`, `S06`, and any section made mainly of `<table>`, `<dl>` or `<details>`) at one third of the sections or fewer.
5. Choose the CTA anatomy once: at most one signature form from `A01`–`A06` for the primary action, matched to the tone, and a smaller sub-pill or hairline link for the secondary path. Never set two buttons of equal size and weight side by side in the hero. Quiet craft and editorial heroes stay button-free (`landing-rules.md` section 2.6). Keep the sculpted hook (mask, tilt, pattern or giant type) in the hero; below it, vary the rhythm with generated visuals, an area-contrast bento (`U11`), a live artifact window (`U12`), a proportional contrast (`U13`), stepped-cutout works (`U14`), alternating spine bleeds (`V13`), a light-dark turn (`T04`) and contrast in display type instead of runs of hairline lists, and use at most one mark from `M01`–`M04` (`landing-rules.md` sections 2.2 and 2.7).
6. Tokens: start from the closest showcase's or part file's default set; switch when the tone tag or the brand calls for it (`parts-index.md` section 5). If the user names a brand color, override only `--brand-accent`, `--brand-accent-hover`, `--brand-accent-subtle` and `--brand-secondary`.
7. External references: the director chooses them per chapter, in this order: the chapter's purpose, which visual helps the reader judge, the actual screens and motion in the built-in parts, reference sites and any connected UI catalog, what to adopt and why it changes here, then an existing part, a modified one or `Custom`. Take structure, never styles. Designer subagents do no outside search and get only the structural notes and screenshots their option needs. Record each reference's depth (search only, composition checked, motion checked) and add only adopted ones to the option's intent or the recommendation on the board (`page-brief.md` section 2.1). If no such tool is connected, skip the catalog without asking.
8. Copy the ladder into the plan table you show in the final message:

   | # | Chapter | Part | Content | Visual |
   | --- | --- | --- | --- | --- |
   | 1 | First screen | `H16` | 24-char headline, one button | Floor photo |
   | 2 | Weekly prototype review | `Custom` | Four weeks on one rail | Coded timeline |

9. Delegate the copy and the markup. When the host can start subagents and `copywriting-humanizer` is installed, always split the three roles:
   - Start a fresh subagent that inherits no conversation history as the copywriter. Hand it `BRIEF.md` (and `PRODUCT.md` and `COPY.md` when present; neither is required) and have it use the intent of parts 4 and 5, including the reader psychology, to choose the evidence and how concrete the wording is, and `copywriting-humanizer` to return, per chapter `#`, the heading, items or body, button labels or an explicit "no body text", with editorial notes, deletion proposals and open questions kept apart from the page copy. It keeps `[Confirmed]` facts and fixed wording, may rewrite a draft heading, returns `[Proposed]` and open items as notes rather than claims, gives guidance sections (team, process, price, contact) plain headings, writes each chapter for its copy role (no words added to a `No tagline` chapter, plain `Navigation heading` labels, `Persuasive heading` only where the brief asks for it), never questions the user and sends gaps back to you. A copy role that contradicts fixed wording, or a `No tagline` or `Navigation heading` chapter without enough visuals or proof, comes back to you instead of being filled with an unfounded tagline.
   - When the copywriter's notes report a jump in the chapter order or structure, fix part 5 of `BRIEF.md` before going on.
   - Check that each primary point survives and that no price or contract term absent from the material is promised; in the design comparison this copy is shared by every option.
   - Pick the comparison mode (`page-brief.md` section 2.4). `design`, for a settled worldview or an acquisition page, shares the locked copy. `concept`, when the worldview or the hero's angle is still open, runs two passes without extra approvals; on a brand or corporate page (not a direct-response page) explore at least once a deadpan collision of two worlds, the brand's spirit or craft and its frontier domain in one live-action frame, keep its words quieter the stronger the picture, and when a still stands in for a future film add a 5-8 second cut and camera note (`videoPlan`, part 6, the build handover) that is never displayed—plus, for any video-hero option in Pass 1 (`--stage design`), generate the zero-credit moving storyboard (`build-video-storyboard.mjs`) and link `videoPlan.storyboardSrc` so the reviewer sees actual motion before picking an option: first the director sets each option's concrete scene and chapter 2 treatment, the copywriter returns per-option drafts for chapters 1 and 2 and a non-display `素材メモ（非掲載）` for the rest, split into one pass-1 file per option (`COPY-pass1-A.md`, `B`, `C`) that holds only the shared rules and that option's chapter 1-2 copy and diagram words (cross-option notes and the memo stay with you; no option sees another, and an exact diagram figure such as `970件` matches the rounded prose `約1,000件`, never `1,000件超`, under one aggregation definition), the designers build from scene stills, and the director critiques them at 1440px and 390px and recommends one with reasons and adopted references (`--comparison-mode concept`); after the choice, the chosen designer says what chapters 3 onward leave to diagrams, bento or live windows, the copywriter finishes that copy and diagram labels, and the designer builds every chapter, adding no label or raw URL path absent from the copy.
   - Set three directions A, B and C for this project that differ in a meaningful way (not reused templates), within the material and the confirmed facts, each with its own hero, parts and token set. Start one fresh designer subagent per direction at the same time: tell it to run this skill in Designer Mode with the approved `BRIEF.md`, the shared copy, the material, the call-to-action and price conditions, the file paths of the supplied or collected official logo and real material, only its own direction and an output path, to use parts 4 and 5 to decide whether the people, the actual work or the evidence leads visually and in what priority, and to build only the header (optional), the hero and chapter 2 and pass `landing-humanizer-check.mjs --partial-preview` with FAIL 0. No option sees another.
   - Rebuild the board with `--stage design --option A:<direction>:<intent>:preview-a.html` (one per option, or `design.options` in the digest) and wait for the user's choice, the elements to keep and the changes. Then resume the designer session of the chosen option to build the remaining chapters from the shared copy, keeping the approved hero and chapter 2; when the host cannot resume a session, hand the chosen HTML, the material, the handling of type, space and photos, the reason and the changes to a new Designer Mode subagent. On "none of them", set new directions and repeat.
   - Build one option only, with one Designer Mode subagent, when the user asked to build without questions or the approved brief already fixes the design direction and asks for a single mock.
   - Fallback when `copywriting-humanizer` is not installed: write the chapter copy yourself from `BRIEF.md` and `landing-rules.md` in the same per-chapter form, then still hand the markup to a Designer Mode subagent when subagents are available.
   - Fallback when subagents are unavailable: write the chapter copy in this session (following `copywriting-humanizer` if installed, otherwise as above), build the three options one after another changing only the direction, run Steps 3 to 5 yourself and say in one line of the final message that the roles ran in one session.

### Step 3: Make the Visuals

1. Follow `art-direction.md`: decide the subject and medium from the page's claim, not from the industry tag, moving from the offer and stance through associations (culture, other industries, history) to a concrete scene (what, where, at which moment) and the picture-word split (section 1.3). A film hero without a video file gets a still of that scene, as a stand-in film stage (`H18`, or the scene switcher `H19`) when needed, never geometric lines on a dark `<canvas>` or `<svg>`. If the host agent can generate images in this session, generate every photo the plan needs as a text-free image with the prompt template in section 6, matching the part's mask (portrait, 16:9, square, macro) and save it beside the mock. On brand, corporate, studio, hospitality and showcase pages, also generate three to five visuals or diagrams for lower chapters (works plates, service spreads, a printed catalog or report CTA), never the hero alone, and never present a generated atmospheric image as a real client photo or case result (section 1.3).
2. When this agent cannot generate images but a local image-capable CLI or tool is available, hand it the section 6.2 prompt first (section 6.1). Otherwise reuse a bundled asset from `references/assets/` whose situation fits, ask the user for their own photos, or move the plan to parts that carry the page with type, SVG or coded UI (`T`, `U02`, `U03`, `H03`, `H10`).
3. Never bake text, logos or badges into images, and never use placeholder image services or avatar generators.
4. Use a supplied or collected official logo and designated photos as they are: put the logo in the header and footer as `<img data-brand-logo>` or its own SVG and tune legibility, size and spacing. Draw a new `<svg data-brand-logo>` only for a fictional mock that has no official logo. A low-resolution horizontal PNG logo appears once, in the header; repeat a logo in a hero only as a crisp vector or high-resolution emblem centered on purpose (`landing-rules.md` section 1.5).

### Step 4: Build the Single HTML File

1. Start from the showcase closest to the plan, or from an empty shell copied from any parts catalog's `<head>`, and place each planned part in order: its `<section data-part="<ID>">`, the CSS under its ID comment and its script. Replace the catalog part's sample copy, photos and proportions within `landing-rules.md`, but place the approved chapter copy as given; keep `data-part` on each adopted section and put it on nothing else, `Custom` sections and heavily reworked parts included.
   Add no explanatory `<p>` under the headings of an adopted part whose original has none (`T01`–`T11`, `A01`–`A05`, `C04`, `C05`, `C07`–`C11`, `V12`–`V16`, `U14`, `U15`, `S09`, `X01`–`X09`); put the meaning in the heading or in another chapter.
   Place the approved copy as given: no `<p>` in a chapter marked "no body text" and no reworded headings. Production directions in the copy such as `キャッチなし（ロゴと映像のみ）`, `本文なし`, `素材メモ（非掲載）`, `演出メモ`, `Direction note:`, `COPY-pass1-A` or `No tagline (...)` are not displayed: keep them out of the HTML text, image `alt` and `aria-label`, and place only the brand, work, product and control names given. Keep a price or eligibility condition that misleads when missing (「手配料0円、運賃と迎車料金は別」) in the same visible range as the figure, not only in a closed FAQ. If it does not fit the chosen part, widen the frame with another part or a `Custom` section instead of cutting the condition; if the length itself must change, return that chapter `#` to the director.
2. Replace everything from `/* TOKENS:BEGIN` through `/* TOKENS:END */` with the chosen token file's region, then override only the brand knobs (`--brand-accent*`, `--brand-secondary`). Do not rename or drop any variable, redefine `--lp-bg` or `--lp-ink` outside the token block, override `body` background with an unmeasured custom surface, bypass `var(--lp-font-*)` with raw `font-family` stacks, or omit catalog `[data-part]` blocks (`>= 2` on a full page shell, `>= 1` on a partial preview).
3. Set `<meta name="lh-hashtags" content="...">` to the tags from Step 2 and mark the hero with `data-hero`.
4. Style new elements and every `Custom` section only with `--lp-*` and `--brand-*` custom properties. Write hex only in the token region, inside `<svg data-brand-logo>` (a new one only when there is no official logo, Step 3) or as custom property declarations in `<style>` (a dedicated palette such as `--ink-sepia: #3B2A1E;`), never in ordinary CSS values, `style` attributes, other SVG color attributes or scripts. Size full-bleed heroes with `min-height: max(620px, 100svh); min-height: max(620px, 100dvh)` (no `820px`–`900px` cap so the bottom edge never leaks the next section), and at 390px (`<= 640px`) stretch card, section and Contact CTAs to `width: 100%; min-height: 48px` (icon buttons `>= 44px`).
5. Copy: realistic fictional Japanese companies and products, headings written for each chapter's copy role (a `Persuasive heading` says who gains what or pairs one stance line with film, never a list of services; on a Japanese brand, corporate or studio hero it may be one English `<h1>` of three to seven words with no translation subtitle, Japanese from chapter 2 on except standalone 1-2 word English `Navigation heading` `<h2>` labels such as `Service`, `Works`, `Open Source`, `Principal` or `Contact` with zero introductory `<p>` (`T09`–`T11`); no heading restates the picture's motifs as a metaphor or patches a mismatched picture with words such as 「AIと」; a `Navigation heading` stays a plain label such as `Products` or 「代表者紹介」 with no explanatory lead `<p>` above items; a `No tagline` chapter lets the logo and media speak), usually no line under the hero headline, measured figures on one line (`転記工数 −62%`) without notes, narrative paragraphs of two short sentences at most, about 8 sentences ending in `。` per page, or twice the non-hero sections up to 14 on a longer page (a WARN up to 20, a FAIL beyond; keep needed sentences instead of cutting full stops into noun fragments) outside headings, `<figcaption>`, `<details>`, quotes and the footer, and no line saying the page is a mock (`landing-rules.md` sections 1, 2 and 9).
6. Typesetting: when an `h1` or `h2` holds 8 or more Japanese characters, keep `word-break: auto-phrase` with `text-wrap: balance` on headings, or `<span class="ib">` phrase chunks in the `h1`; a logo-only `h1` or short navigation labels need none (`landing-rules.md` section 3).
7. Motion: UI transitions 160 to 240ms, scroll reveals of 16px or less (looping UI demonstrations of three or more steps are exempt), a `@media (prefers-reduced-motion: reduce)` rule, no infinite animation on CTAs, marquees that pause on hover, and a pause control for any video (`landing-rules.md` section 5). A pointer-reactive `<canvas>` shows the offer's mechanism or a real operation, never line-art decoration standing in for a film (`art-direction.md` section 7).
8. Icons and CTAs: inline SVG or Lucide (`<i data-lucide="name">`) for domain UI icons; never emoji. CTA and link labels use plain destination or action words alone (do not append text arrows and do not replace them with decorative arrow icons such as `<ArrowRight>`, `<ArrowUpRight>`, `data-lucide="arrow-*"`, pill-with-white-arrow-disc or hairline-circle-arrow clichés), and do not overuse hard offset `box-shadow` across buttons.
9. Put every mock-only switch inside `<details id="demo-controls" data-demo-controls>`, fixed at the bottom right. Nothing mock-only appears in the page itself.
10. Keep the file self-contained: inline CSS and JavaScript, Google Fonts `<link>` with OS fallbacks, opens with a double-click, and no horizontal scroll at 1440px or 390px.

### Step 5: Check, Fix and Present

1. Run the static checker (and `render-check.mjs --contact-sheet` / `--render` when a browser runtime is available; add `--motion-strip` when `X01`–`X09` or interactive SVG motion is used) on the output:

   ```bash
   node <skill-dir>/references/scripts/landing-humanizer-check.mjs <output.html-or-route> [--follow-imports] [--render] [--settle-ms <ms>]
   ```

   - Exit 0: FAIL 0. Clear any WARN the same way unless the user asked for that pattern, then continue to item 3.
   - Exit 1: at least one FAIL. Go to item 2.
   - Exit 2: wrong arguments or unreadable file. Fix the command and rerun.
   - `--catalog-part` (alias `--catalog-block`) is only for files under `references/parts/`.
   - `--partial-preview` is only for the design option mocks (header, hero and chapter 2): it skips `table-heavy-page-ratio` and prints `PASS (partial-preview)`. Never use it on the finished page.
2. For each FAIL, open the reported line, fix the cause with the table below, and rerun until exit 0. Fix the markup; do not move page content into `#demo-controls` to hide it. In Designer Mode, fix what a wider frame, another part or a `Custom` section can fix yourself; when only cutting or rewording the approved copy would clear a FAIL, leave the copy unchanged and return that chapter `#` and the FAIL line to the director.

   | Rule ID | Fix |
   | --- | --- |
   | `hardcoded-hex-outside-tokens` | Replace raw hex or raw `font-family` with `--lp-*` / `--brand-*` variables; keep `body` on `var(--lp-bg)` without redefining `--lp-bg` / `--lp-ink`, and adopt catalog `[data-part]` blocks (`>= 2` on a full page, `>= 1` on `--partial-preview`) |
   | `missing-hashtag-meta` | Add `<meta name="lh-hashtags">` with one known tag from each of the five axes |
   | `stacked-three-card-grids` | Turn one of the two sections into a different part (`V06` mosaic, `U04` stack, `T02` numerals) |
   | `abstract-hero-no-visual` | Put a photo, video, diagram SVG or coded UI in the hero, or tag the page `#typography-led` |
   | `ai-poem-headline` | Delete the stock phrase and write for the chapter's copy role: a persuasive heading says who gains what with a concrete noun and verb, a navigation heading stays a plain label, a no-tagline chapter adds no words |
   | `neon-purple-gradient-slop` | Use a solid `--lp-ink` or `--brand-accent`; keep gradients only in the token scrim |
   | `infinite-cta-pulse` | Remove the animation; let contrast and placement carry the CTA |
   | `excessive-reveal-motion` | Cut scroll-reveal travel to 16px or less and add the reduced-motion rule; UI demonstrations of three or more steps are exempt |
   | `missing-japanese-heading-wrap` | On a page with an `h1` or `h2` of 8 or more Japanese characters, add `word-break: auto-phrase` and `text-wrap: balance`, or `<span class="ib">` chunks in the `h1` |
   | `ungrounded-hype-statistic` | Delete the superlative (`No.1`, `99.9%`, `国内最大級`, `10,000社以上`) or replace it with a measured figure; a note does not excuse it. A first-ever claim (`業界初`, `世界初`) is a WARN kept only with a published fact and source |
   | `fake-avatar-testimonial` | Use a company emblem, initials or an art-directed portrait instead of an avatar service |
   | `placeholder-image-service` | Generate or supply a real text-free photo, or reuse a bundled asset |
   | `photo-tag-without-media` | Add the photos or the `<video>` the tag promises, or change the `visual` tag |
   | `video-missing-poster-or-attrs` | Add `muted`, `playsinline`, `poster` and a `data-video-toggle` pause button |
   | `image-missing-dimensions-or-alt` | Add `width`, `height` and a descriptive Japanese `alt` |
   | `hero-media-without-scrim` | Add a `.hero__scrim` or `[data-hero-scrim]` layer using `--lp-hero-scrim` under the text copy; a hero with only the logo and a pause control needs none |
   | `dishonest-comparison-table` | Replace bare `×` cells with what the alternative actually does |
   | `emoji-as-feature-icon` | Replace the emoji with an SVG icon or plain words |
   | `cliche-dummy-copy` | Write realistic fictional names and real sentences |
   | `arrow-glyph-in-cta` | Use plain destination or action words alone (do not replace text arrows with decorative arrow icons such as `<ArrowRight>`, `<ArrowUpRight>`, `lucide-arrow-*` or `data-lucide="arrow-*"`; icon-only buttons with `aria-label` remain allowed) |
   | `section-footnote-disclaimer` | Delete `BRIEF.md` markers and memos left on the page or in `alt` and `aria-label` (`[確定]`, `[Proposed]`, 「（出典：…）」, 「2026年12月確認」, `言葉の役割:`, 「キャッチなし（…）」, `素材メモ（非掲載）`, `演出メモ`, `COPY-pass1-A`, `No tagline`); an as-of note such as 「（2026年12月時点）」 is a WARN to delete unless the user asked for the base date. Delete parenthetical remaining-count clutter inside action buttons (`さらに表示（残り 64 件）` -> plain `"さらに表示"`, count once in the list header), `.metric-note`, `[data-metric-note]`, `.table-foot`, `.tickets-note`, `.plan-notes`, `.form-legal`, `.field__hint`, explanatory `<figcaption>` and mock disclaimers (「作例です」「架空のイベント」); keep a price or eligibility condition that misleads when missing in the same visible range (an open one-line item or the unit of the price block) and move only supplementary explanation into a closed FAQ answer |
   | `eyebrow-heading-caption-sandwich` | Delete `.eyebrow`, `.kicker`, `.sec__label`, `.sec__lead` and duplicate summary callout boxes that restate 2+ numeric/ratio figures (`1/3`, `1/2`, `−62%`) right above a metric strip or `<dl>`; keep either a label or one short narrative line with the `h2`, not both, drop explanatory `<p>` under `#brand-site` / `#corporate` navigation `h2`s or bare `Contact` CTA bands, and delete any `<p>` added inside caption-free parts `T01`–`T11`, `A01`–`A05`, `C04`, `C05`, `C07`–`C11`, `V12`–`V16`, `U14`, `U15`, `S09`, `X01`–`X09` |
   | `hero-copy-and-assure-clutter` | Cut the hero to 120 visible chars including any UI mockup, move `<table>` and `<dl>` below the hero, keep 2 buttons at most and delete check-mark lists; in a mood hero keep 50 chars and no button |
   | `prose-paragraph-overbudget` | Cut each `<p>` toward two short sentences and the page toward 8 (beyond is a WARN; four sentences or 160 chars in a `<p>`, or over 20 on the page, fail); move needed explanation into `<details>` |
   | `metric-bottom-caption` | Write label and value on one baseline (`稼働 218拠点`) instead of a caption under the number |
   | `stacked-two-line-row-cell` | Keep table cells, tab labels and timetable titles on one line; give speakers and details their own column |
   | `plain-text-ticker-strip` | Delete the row of short plain labels, or turn it into an SVG emblem wall (`U07`), a logo marquee (`T06`) or up to 3 large numerals (`T08`) |
   | `under-hero-kpi-stamp` | Delete the ruled figure strip under the hero; move up to 3 figures into open space further down (`T08`) |
   | `table-heavy-page-ratio` | Replace table, `<dl>` or FAQ sections with photo, type or diagram parts until they are 40% of the sections or fewer |
   | `rounded-single-side-accent-border` | Delete non-`blockquote` AI summary callout boxes combining a `2px`–`8px` solid `border-left` / `border-inline-start` with a background fill (FAIL), or drop the one-side bar on a rounded box (WARN); use a `<blockquote>`, a full `1px` hairline frame or plain layout |
   | `wide-japanese-letter-spacing` (WARN) | Set horizontal Japanese to 0.02–0.08em; keep wide tracking for vertical text and short Latin wordmarks |
   | `misused-aria-or-custom-modal` | Point `aria-labelledby`, `aria-describedby` and `<label for>` at real ids (FAIL); drop role words from `<nav>` names and use `<dialog>` with `showModal()` instead of `role="dialog"` (WARN) |
   | `repeated-hairline-row-sections` | Break three or more sections in a row made only of ruled text rows with a bento (`U11`), a live window (`U12`), a proportional contrast (`U13`), photos, a diagram or a light-dark turn |
   | `footer-address-or-tagline-slop` | Delete street `<address>` blocks, postal codes and company blurb sentences under the footer brand name; use a clean non-slop footer (`C06`, `C08`–`C10`) and move venue access to `<main>` (`S05`) only when the brief needs it |

3. Read the mock once more for what the checker cannot see: the hero silhouette differs from a centered or 2-column default, the first viewport makes the single goal clear on a comparison or acquisition page and leaves the intended first impression on a brand page, no two neighboring sections repeat the same visual skeleton, each chapter answers the question the previous one raised, photos follow the camera-distance rhythm, accent fills stay rare, and `:focus-visible` is visible on every control.
4. Director inspection: after the designer returns FAIL 0, the Web Director opens the page at 1440px and 390px when a browser is available and checks horizontal scroll, broken layout, full-bleed hero bottom-edge fit (filling the first viewport without leaking the next section at 390px) and 390px CTAs (`width: 100%; min-height: 48px`), on a comparison or acquisition page whether the first screen shows what the customer pays for and why to choose it, on a brand, world, people or works page the first impression on the rendered screen (including the contrast of a logo or control placed without a scrim), whether a reader arriving the expected way can tell across the whole page what concrete work they can ask for, from whom, and why this person or company (evidence of how they work), whether price and eligibility conditions are visible, whether a provisional price or unconfirmed condition reads as confirmed, whether a supplied official logo or photo was swapped for a self-drawn SVG or other material, whether an official or supporter SVG logo keeps old-background colors (`fill="white"`) and vanishes into the new background, whether diagram text overflows its frame, shows labels or raw URL paths absent from the copy or repeats the list below it, whether the sections below the hero run on as ruled lists or text boxes without a visual highlight, whether a heading breaks mid-word at 390px, whether any `h2`/`h3` or comparison or step item reads like a long explanatory paragraph, and whether the controls work. Send layout fixes, including a missing small frame, to the designer and wording fixes, including an overlong heading or item, to the copywriter, for the affected chapter only, and repeat until the page holds. When rewording cannot close a gap because material is missing or a chapter is absent, take it back yourself and rebuild from `BRIEF.md`, asking the user when needed, instead of sending it to the copywriter.
5. Rebuild the board with `--stage final --final-mock <output.html>` for the final check, then present the file path, the `BRIEF.md` path and the board and, in a few lines: the hashtags, the plan table from Step 2, the token set and knob overrides, how the media was made (generated, bundled or supplied), and the checker result (`FAIL 0 / WARN n`).
6. Framework port (when inside a Next.js, Astro, React or Vue repository and building a real route, or when asked to port): after user approval on the final HTML (`FAIL 0`), follow `references/framework-porting.md` (or `.ja.md`) — put only `:root` `--lp-*` tokens in `globals.css` (with `next/font` variables on `<html>`), keep editorial part geometries in scoped CSS / CSS Modules rather than lossy utility approximations, bind directly to headless primitives and preserve the mock's `<video>` loop/one-shot contract (using `prefetch={false}` on `<Link>` targets for unbuilt routes), and verify parity with `landing-humanizer-check.mjs --follow-imports`, `render-check.mjs --contact-sheet` (with `--settle-ms` when hero reveals are delayed) and `wiring-check.mjs compare` at 1440px and 390px.

### Do Not

- Do not skip this skill in a Next.js, React, Astro, Vue or Tailwind repository; approve the single-file HTML (`FAIL 0`) in a work folder first, then port it.
- Do not start building before the plan and story are approved on the review board (or the user waived the questions) and the plan table exists, and do not mix token sets.
- Do not default to a 1200px two-column hero with a box on the right followed by a ruled four-cell strip; pick a hero composition from `H01`–`H20` or build a `Custom` one for the scene.
- Do not bake text into images or use placeholder image services, avatar generators or stock photos of people pointing at screens.
- Do not present a mock before the checker exits 0. Never pass `--allow` on the first check of a page, even when the request seems to ask for the flagged pattern.
- Do not pad a short request with captions, explanation paragraphs, reassurance lists, notes, decorative badges or unneeded parts. Add sections only for real content units.
- Do not scatter tiny mono corner labels, years (`2019–`), GPS coordinates or `+` crosshairs in heroes, pair unrelated interior photos with software copy, or place raw human photos inside browser window chrome.
- Do not fold job listings into `<details>` descriptions, hide Before/After behind a toggle, left-align `●`/`ー` matrix cells, shrink form/EC submit buttons below `width: 100%`, or put street addresses in LP footers.
- Do not borrow real client, project or repository names from global user configuration files; invent clean fictional names.

## Error Handling

| Situation | Response |
| --- | --- |
| `node` is not available | Tell the user the checker needs Node.js 18 or later; report that the check was skipped. |
| Image generation is not available or fails | Follow the fallback order in `art-direction.md` section 6.4 and say in one line which path was taken. |
| An external design or component tool fails or returns nothing useful | Continue with the closest built-in set and parts; mention it in one line. |
| Checker exits 1 after three fix rounds | Show the remaining FAIL lines and ask with AskUserQuestion: `"Keep fixing or show the mock with known FAILs?" / "修正を続けますか、既知の FAIL を残したまま見ますか？"` with options `"Keep fixing" / "修正を続ける"` and `"Show as is" / "このまま見る"`. |
| Checker exits 2 | Fix the path or arguments and rerun; do not treat it as a pass. |
| On a follow-up turn, after seeing a clean mock and the explanation once, the user still insists on a flagged pattern | Only then rerun with `--allow <rule-id>` (for example `--allow table-heavy-page-ratio`) and name each `WAIV` rule in the final message. Never on the first check. |
| No output directory exists in the project | Ask once with AskUserQuestion: `"Where should the mock be saved?" / "モックをどこに保存しますか？"` with options `"Create ./mocks/" / "./mocks/ を作る"` and `"Current directory" / "現在のディレクトリ"`. |

## Usage Examples

```text
User: 製造現場の帳票クラウドの LP を作って。無料試用の申し込みが目的。
Agent: (reads PRODUCT.md, asks 3 questions, gets plan and story approved on BRIEF.review.html; a copywriter
        subagent writes the copy, three Designer Mode subagents build options A/B/C, the user picks B and
        the B designer builds every chapter; inspects 1440px and 390px)
       Brief: mocks/BRIEF.md
       Hashtags: #lp #btob #ai-saas #photo-heavy #interactive-ui #clean-gothic
       Plan: C06 → H15 → A02 → M03 → U09 → C03 → C05 (lists 0 of 7)
       Tokens: jp-saas-crisp
       Media: 3 generated warehouse photos, coded product window
       Checker: FAIL 0 / WARN 0 -> mocks/kiroku-cloud-lp.html
```

```text
User: Make a brand page for our mountain sauna cabins with a calm video hero. Build it without asking.
Agent: Brief: mocks/BRIEF.md (5 [Proposed] items listed below)
       Hashtags: #brand-site #btoc #hospitality-space #video-loop #immersive-hero #natural-warm
       Plan: C06 → H04 → C01 → V02 → V01 → V09 → S05 (lists 1 of 7)
       Tokens: sanu-earth
       Media: bundled poster and photos (no generator in this session)
       Checker: FAIL 0 / WARN 0 -> mocks/cabin-brand.html
```

To verify the skill itself after editing tokens, parts, showcases or the checker:

```bash
bash <skill-dir>/references/scripts/tests/run_tests.sh
```
