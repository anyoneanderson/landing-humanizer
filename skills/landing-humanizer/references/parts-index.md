# Parts Index: 101 Spatial, Visual and Choreography Parts, 9 Showcases and 10 Token Sets

Pages no longer start from an industry template. They start from the section script in `BRIEF.md` (`page-brief.md`), then one hero composition and the body parts mapped onto its chapters. Every part lives in an HTML file under `references/parts/` as `<section data-part="<ID>" id="<ID>">`; copy the section, the CSS under its ID comment and the script under the same comment.

## 1. How to Use This Index

1. Lock `BRIEF.md` with `page-brief.md` first. Its conviction ladder (part 5 of the brief) is the input to this index.
2. Fix the five hashtags from the brief.
3. Pick one hero composition from section 2 by the arrival temperature, main material and energy the brief records. When none fits the scene, build a `Custom` hero from reference sites or forms specific to the offer, or open on the work or the subject itself without a hero.
4. For each chapter of the ladder, in reading order, take a part from section 3 only when its structure fits that chapter. Parts are not rigid 1-chapter-1-part silos—compose along three axes: **spatial skeleton** (`H18`, `V16`, `U14`), **typography and scroll choreography** (`X01`–`X09`, adapting stroke and typeface to the brand's tone—for example, `H18` video hero × `X03` frame-breaking accent rendered in editorial serif-italic + a `1px` optical crosshair frame rather than copying casual marker script) and **visual medium** (photography, structural SVG diagram, editorial illustration / deadpan studio sculpture, or live coded UI). Separate a part's spatial skeleton from its catalog sample payload: `V16` is an outer-spine ~180px staggered 2-column asymmetric skeleton (not a "chat-bubble part"), and its card interiors—like those of `V13` and `U11`—should be swapped for domain-appropriate photos, SVG diagrams, UI windows or specs. When no part fits, build a `Custom` section with `--lp-*` and `--brand-*` variables instead of forcing another part's layout. Check the plan against section 6.
   For the chapters that decide the reader's judgment in the middle, consider a `Custom` section built from outside references or forms specific to the offer from the start. Build working blocks such as pricing, FAQ, comparison, job lists, photo spreads and area-contrast blocks from a part's skeleton, because they turn bland when written from scratch, and change proportions and elements for the project. After a major rework, remove `data-part` and treat the section as `Custom`.
5. Build on the closest showcase in section 4, or place the parts into an empty HTML shell.
6. Pick one token set from section 5 and override only the four `--brand-*` knobs for a brand color.

## 2. Hero Compositions (`01-heroes.html`, `H01`–`H20`)

Default token set: `jp-saas-crisp`. Every composition carries `data-hero`, keeps its visible text, UI mockup text included, at 120 characters or fewer, and holds no `<table>` or `<dl>`.

The hashtags in this table are common pairings, not industry limits. Choose by the arrival temperature, main material and energy (dynamic, composed or quiet) in `BRIEF.md`. A venture's service page that shows its floor or development team with energy may use `H08` or `H16`; a page for cold readers comparing vendors from a search ad does not get a quiet hero without a button (`H02`, `H04`, `H11`).

| ID | Slug | Name | What it shows | Hashtags | Assets |
| --- | --- | --- | --- | --- | --- |
| `H01` | `color-poster-knockout` | Color-field poster with knockout headline | A full-bleed accent surface with a knockout headline plate and an optional portrait cutout | #recruit #photo-heavy #high-jump | `recruit-rooftop-portrait.png` |
| `H02` | `edge-split-slab` | Edge-to-edge 50:50 split | A buttonless 50:50 split: an edge-to-edge architectural interior photograph on the left, a quiet dark slab carrying only a headline about that space on the right | #corporate #photo-heavy #sharp-grid | `corp-boardroom-minimal.png` |
| `H03` | `swiss-geometric-canvas` | Swiss geometric canvas | A one-line title and one pill button above a large canvas of intersecting circles and hairlines | #service-site #typography-led #sharp-grid | — |
| `H04` | `inset-frame-media` | Inset-frame full visual | A full visual inside a 14px viewport frame, a corner vignette, a two-line title and a pause button | #hospitality-space #video-loop #immersive-hero | `cabin-hero-poster.png` |
| `H05` | `whitespace-photo-collage` | Whitespace photo collage | A centered two-line statement surrounded by five photo tiles of different sizes | #brand-site #photo-heavy #natural-warm | `recruit-candid-discussion.png` `d2c-scene-morning.png` `cabin-terrace-dusk.png` `recruit-hands-prototype.png` `corp-boardroom-minimal.png` |
| `H06` | `diagonal-clip-hero` | Diagonal clip-path hero | A slanted clip-path window on a photograph with one line of copy and one button in the opposite corner | #service-site #photo-heavy #high-jump | `recruit-studio-whiteboard.png` |
| `H07` | `centered-rising-window` | Centered headline with a rising window | A centered headline and a flat pair of pill buttons above an HTML-built admin console rising from the bottom edge | #lp #ai-saas #interactive-ui | — |
| `H08` | `fullbleed-bottom-stencil` | Full-bleed photo with bottom stencil type | A full-bleed people photograph with oversized white type spanning the bottom edge | #recruit #photo-heavy #high-jump | `recruit-candid-discussion.png` |
| `H09` | `giant-display-overlap` | Giant display type overlapping a visual | An oversized wordmark layered across a centered visual frame with one Japanese subtitle | #brand-site #typography-led #high-jump | `corp-timber-architecture.png` |
| `H10` | `corner-pinned-grid` | Corner-pinned architectural grid | A 1px square lattice with large grotesque type pinned to the corners | #corporate #typography-led #sharp-grid | — |
| `H11` | `vertical-mincho-sizzle` | Vertical Mincho over a macro photo | A full-bleed macro photograph with vertical Mincho copy and a small craft seal | #ec-d2c #sizzle-mood #editorial-mincho | `d2c-hero-pour.png` |
| `H12` | `device-sticker-collage` | Device frame with stickers | A centered phone frame with three rotated sticker badges and line-art accents around it | #btoc #ui-diagram-led #high-jump | — |
| `H13` | `two-tone-color-block` | Two-tone color block | A tinted top block and a contrasting bottom block with a photograph straddling the seam | #service-site #photo-heavy #clean-gothic | `saas-warehouse-tablet.png` |
| `H14` | `event-venue-bar-hero` | Event hero with a date and venue bar | A venue photograph with a large event title, a framed date and venue bar and one ticket button | #event-campaign #photo-heavy #sharp-grid | `conf-hero-hall.png` |
| `H15` | `arch-portrait-record-card` | Arch-masked portrait with overlapping live record card | An arch-masked operator portrait overlapped by a live inspection record card, paired with a raised keycap CTA and a quiet sub-pill | #lp #btob #ai-saas #photo-heavy | `kiroku.jpg` |
| `H16` | `floor-perspective-skew-band` | Floor-level full-bleed photo with angled label plate | A floor-perspective full-bleed work photograph overlaid with a slightly tilted white label plate and high-jump headline | #recruit #photo-heavy #immersive-hero #high-jump | `floor.jpg` |
| `H17` | `moire-poster-ticket-bar` | Moiré poster display type with barcode ticket strip | Oversized display typography and an inline SVG moiré fan above a date, venue and perforated barcode ticket strip | #event-campaign #typography-led #high-jump | — |
| `H18` | `standin-film-scene-hero` | Scene-still stand-in film stage with letterbox bars | Before the brand film exists, one still of the actual scene (what, where, which moment) sits between letterbox bars with a slow tilt, a pause button, the wordmark and one short line. Suits comparing film-renewal or worldview options; skip it when a comparison-shopping search-ad page must show features and pricing at once | #brand-site #physical-product #video-loop #immersive-hero | `wheel.jpg` |
| `H19` | `scene-switcher-cinema-hero` | Scene-switcher cinema hero with standalone English statement | The wordmark sits once in the header while three round switches and a pause button swap full-bleed scenes, including a two-world collision still, under one standalone 3-7 word English line with no Japanese subtitle and no metaphor that repeats the picture; for brand, studio and corporate tops, not for cold search-ad comparison pages that need pricing or sign-up right away | #brand-site #corporate #photo-heavy #video-loop #immersive-hero | `observatory.jpg` `orbit-anvil.jpg` `cabin-terrace-dusk.png` |
| `H20` | `editorial-bento-hero` | Sharp-frame photo-led editorial Bento hero | A 1px-framed sharp Bento with one large works photo carrying a stepped shelf (category pill, heading, one link), plus a publication card, two photo tiles and one inverted capability line; for design and engineering studios, construction and craft firms or multi-pillar brands showing works and publications above the fold, not when one full-bleed film should carry the first view | #corporate #brand-site #photo-heavy #sharp-grid | `prototype.jpg` `monograph.jpg` `hardware.jpg` `clay.jpg` |

## 3. Body Parts

### 3.1 Photo spreads and visual rhythm (`02-visual-spreads.html`, `V01`–`V16`)

Default token set: `sanu-earth`.

| ID | Slug | Name | What it shows | Hashtags | Assets |
| --- | --- | --- | --- | --- | --- |
| `V01` | `staggered-two-photo-spread` | Staggered two-photo spread | A wide shot and a close-up at different heights with generous space and at most one short phrase | #photo-heavy #sizzle-mood | — |
| `V02` | `scroll-curtain-reveal` | Scroll-linked curtain reveal | A clip-path slit that opens to the full photograph as the reader scrolls | #photo-heavy #scroll-choreography | — |
| `V03` | `sticky-photo-crossfade` | Sticky titles with photo crossfade | Three short chapter titles that crossfade a full-height photograph | #photo-heavy #scroll-choreography | — |
| `V04` | `hover-row-photo-swap` | Index rows that swap a photo | Four one-line index rows; hovering, focusing or tapping a row swaps the large photograph | #photo-heavy #interactive-ui | — |
| `V05` | `horizontal-gallery-rail` | Horizontal gallery rail | A scroll-snap filmstrip of five large photographs with drag and previous/next buttons | #photo-heavy #interactive-ui | — |
| `V06` | `asymmetric-magazine-mosaic` | Asymmetric magazine mosaic | One large 2 by 2 lead tile and two different companion tiles instead of three equal cards | #photo-heavy #brand-site | — |
| `V07` | `curved-textpath-seal` | Curved text-path seal | A circular cropped photograph ringed by SVG textPath lettering with a short headline | #physical-product #editorial-mincho | — |
| `V08` | `fullbleed-cinematic-interlude` | Full-bleed cinematic interlude | An edge-to-edge visual band with one short phrase of 28 characters or fewer | #sizzle-mood #immersive-hero | — |
| `V09` | `tabbed-large-gallery` | Tabbed large gallery | Three pill tabs switch a large 16:9 photograph and a one-line spec below it | #photo-heavy #interactive-ui | — |
| `V10` | `parallax-overlap-collage` | Shallow parallax overlap | A large base photograph and an offset detail photograph that moves up to 22px on scroll | #photo-heavy #scroll-choreography | — |
| `V11` | `masking-tape-work-photo` | Masking-tape pinned work snapshot | A slightly tilted workbench photograph held by a single strip of masking tape beside concise shop-floor copy | #recruit #photo-heavy #natural-warm | `hardware.jpg` |
| `V12` | `macro-glaze-loupe` | Whole-to-macro material loupe switcher | A tactile switcher toggling between the whole vessel view and a raking-light macro close-up of glaze and rim | #ec-d2c #physical-product #photo-heavy #interactive-ui | `tea.jpg` `clay.jpg` |
| `V13` | `alternating-spine-bleed-showcase` | Alternating vertical-spine edge-bleed showcase | Two mirrored blocks of a 40px vertical English spine outside an edge-bled photo, followed by an inward-indented 1080px strip with a line icon, wide-tracked heading, three multi-line facts between four full-height 1px vertical rules starting at heading height and a bottom-right quiet action link, with no caption under any heading; works standalone or paired right before `V16` for horizontal-to-vertical contrast; not without a photo and concrete facts for each domain | #brand-site #service-site #photo-heavy #sharp-grid | `titanium-hall.jpg` `observatory.jpg` |
| `V14` | `stacked-frameless-lookbook` | Stacked full-width photo lookbook with smoked-glass overlay | Two large frames stacked 16px apart with no prose band between them: the first is wordless, the second carries one smoked-glass band holding only a heading and one link; for brands chosen for space and material, not for features that need explaining | #brand-site #hospitality-space #photo-heavy #sizzle-mood | `titanium-hall.jpg` `prototype.jpg` |
| `V15` | `opposite-drift-uneven-rails` | Opposite-drifting uneven-size photo rails flanking a center thesis | A center heading, a button and a pause control only, flanked by two rails drifting up and down, with photo widths, aspect ratios and side offsets varied on purpose; at 768px and below the rails stop and become a static uneven 2 x 2 mosaic; for recruit and corporate pages showing people and things on site | #recruit #corporate #photo-heavy #scroll-choreography | `observatory.jpg` `principal.jpg` `hardware.jpg` `floor.jpg` |
| `V16` | `staggered-outer-spine-pair` | Staggered two-column soft cards with outer vertical spines | An asymmetric spatial skeleton of two rounded cards staggered about 180px with 40px vertical English spines outside each card and an angled pass peeking from the right edge (not a chat-bubble-only part: the catalog sample's request bubbles on the left and bottom-bled photo on the right are replaceable payloads for domain photos, structural SVG diagrams, live UI windows or concise specs, with no caption paragraphs); works standalone or placed right after `V13` (`.v13 + .v16`) for a horizontal-to-vertical rhythm shift | #brand-site #service-site #photo-heavy #interactive-ui | `prototype.jpg` |

### 3.2 Editorial typography and section turns (`03-editorial-type.html`, `T01`–`T11`)

Default token set: `architect-mono`.

| ID | Slug | Name | What it shows | Hashtags | Assets |
| --- | --- | --- | --- | --- | --- |
| `T01` | `oversized-manifesto` | Oversized manifesto | Two or three large lines in deep whitespace, without an eyebrow or a caption | #typography-led #high-jump | — |
| `T02` | `poster-numeral-pair` | Poster numerals with photo pairs | Numerals 01 to 03 at poster size, each paired with a photograph and a short title | #photo-heavy #high-jump | `recruit-hands-prototype.png` `recruit-studio-whiteboard.png` `recruit-candid-discussion.png` |
| `T03` | `vertical-horizontal-contrast` | Vertical and horizontal contrast | A vertical display heading against compact horizontal specs | #editorial-mincho #typography-led | `corp-timber-architecture.png` |
| `T04` | `color-inversion-band` | Color inversion band | A full-bleed band that swaps ink and surface to turn the page instead of a 1px divider | #typography-led #dark-precision | — |
| `T05` | `angled-wave-divider` | Angled or wave divider | A diagonal or soft curve boundary between two contrasting surfaces | #typography-led #natural-warm | — |
| `T06` | `svg-logo-type-marquee` | Two-row counter-scrolling SVG logo marquee | Two counter-scrolling rows of inline SVG emblems and company names that pause on hover and stand still under reduced motion | #scroll-choreography #btob | — |
| `T07` | `knockout-highlight-statement` | Knockout highlight statement | A statement with color plates under the key phrases only | #typography-led #high-jump | — |
| `T08` | `airy-three-numerals` | Up to three airy numerals | Two or three oversized figures with inline units in open space, without boxes or captions | #typography-led #event-campaign | — |
| `T09` | `centered-english-chapter-head` | Centered standalone English chapter heading | A centered 1–2 word standalone English `<h2>` (`Services`, `Open Source`, `Works`) in open vertical space with zero eyebrow and zero explanatory `<p>`, leading straight into the works or spreads below | #brand-site #corporate #typography-led #clean-gothic | — |
| `T10` | `ruled-split-chapter-head` | Hairline-ruled split English chapter heading | A mid-page full-width 1px top hairline with a large left-aligned English `<h2>` and an optional quiet right-aligned cross-route link on the same baseline (omit the right link rather than inventing filler links, and never use `T10` as a subpage `<h1>` `#anchor` TOC), with zero `<p>` | #brand-site #corporate #typography-led #sharp-grid | — |
| `T11` | `hairline-noun-chapter-head` | Short horizontal hairline and restrained noun chapter heading | A 28px horizontal 1px hairline beside a restrained noun `<h2>` (`Open Source`, `Principal`) with zero eyebrow and zero `<p>`; unordered items beneath `T11` must not carry decorative `01 / 02 / 03` prefixes | #brand-site #corporate #consulting-firm #typography-led | — |

### 3.3 Product visuals and proof (`04-product-and-proof.html`, `U01`–`U15`)

Default token set: `stripe-slate`.

| ID | Slug | Name | What it shows | Hashtags | Assets |
| --- | --- | --- | --- | --- | --- |
| `U01` | `hotspot-visual-pins` | Top pill tabs synced with device hotspot pins | Three numbered pill tabs above a wide tablet screen stay synced with hotspot pins on the UI | #photo-heavy #interactive-ui | `recruit-hands-prototype.png` |
| `U02` | `three-node-svg-flow` | Three-node SVG flow | A token-colored SVG diagram of at most three nodes, with no paragraphs | #ui-diagram-led #ai-saas | — |
| `U03` | `before-after-visual-toggle` | Simultaneous before/after bars with volume estimator | Side-by-side before and after time-breakdown bars paired with a daily volume selector that updates monthly hours saved | #ui-diagram-led #interactive-ui | — |
| `U04` | `sticky-card-stack` | Sticky card stack | Three visual feature cards that stack with position: sticky as the reader scrolls | #scroll-choreography #ui-diagram-led | — |
| `U05` | `minimal-cli-snippet` | Minimal CLI snippet | A one-line command with a copy button and at most five lines of colored output | #ai-saas #dark-precision | — |
| `U06` | `portrait-voice-highlight` | Portrait-led voice | A large portrait with a one-line quote and a one-line name and role | #photo-heavy #recruit | `recruit-rooftop-portrait.png` |
| `U07` | `svg-emblem-logo-wall` | SVG emblem logo wall | Six inline SVG brand marks with names, never plain text cells | #btob #clean-gothic | — |
| `U08` | `single-line-comparison-matrix` | One-line comparison matrix | A comparison table of dots, dashes and short words in one-line cells with no footnotes | #btob #sharp-grid | — |
| `U09` | `offline-sync-tablet-demo` | Interactive offline-to-HQ sync tablet demo | A thin-bezel tablet frame where toggling offline/online state demonstrates queued field records syncing live to HQ | #lp #ai-saas #ui-diagram-led #interactive-ui | — |
| `U10` | `contract-diff-live-check` | Interactive API contract diff checker | Toggling a schema field demonstrates which downstream consumer breaks before deployment | #btob #ai-saas #consulting-firm #interactive-ui | — |
| `U11` | `priority-bento-mosaic` | Priority bento: one lead tile at twice the area, a photo tile and two small facts | The one point that matters most gets at least twice the area and a chart; a photo tile and two one-line tiles sit beside it, so lead and support read at a glance. Suits subjects with few photos that would otherwise become equal cards or ruled lists; skip it for a spec list where every item is equal | #service-site #ui-diagram-led #photo-heavy | `kiroku.jpg` |
| `U12` | `live-artifact-split` | Claim beside a live working-log window | A short heading and points on one side; on the other, a window where the real work steps forward line by line (`[data-ui-preview]`, with a pause button), persuading by demonstration rather than adjectives. Skip it when there is no concrete process or screen to show | #lp #ai-saas #ui-diagram-led #interactive-ui | — |
| `U13` | `proportional-scale-contrast` | Before and after drawn as proportional lengths and areas | Durations and headcounts before and after, drawn as bars and tiles in true proportion with one line of fact per case, so several cases never become a text list. Skip it for a qualitative story with no figures or state change | #btob #ui-diagram-led | — |
| `U14` | `stepped-cutout-works-bento` | Ratio-flipping Works Bento with stepped background-color corner cutouts | Under a Works heading, four photo frames in two rows whose ratio flips from 1.55:1 to 1:1.55; a background-colored stepped shelf cuts into the lower-left 78% of each photo and holds only a category pill, the project title and a round detail button, while the right 22% of the photo runs to the bottom edge; no sentence under the title; Turns even intangible B2B, engineering or research cases into a works lookbook when paired with generated plates or schematic art; not without a distinct visual per item | #brand-site #corporate #btob #photo-heavy #sharp-grid | `prototype.jpg` `observatory.jpg` `monograph.jpg` `lab.jpg` |
| `U15` | `folder-tab-tategaki-rail` | Folder-tab notched business cards with vertical spine titles and split nav | Under a bare Business heading, a tall split Prev / Next bar scrolls a snap track of three business cards; each card carries a folder tab (Business 01 to 03), a 4:3 photograph across the left 74% and a vertical Japanese title with a square icon link along the right 26% spine; Suits about three businesses that each have a photograph; not without a photo per business | #corporate #btob #photo-heavy #interactive-ui #sharp-grid | `prototype.jpg` `lab.jpg` `hardware.jpg` |

### 3.4 Schedules, people and lists (`05-schedules-and-lists.html`, `S01`–`S09`)

Default token set: `corporate-navy`.

| ID | Slug | Name | What it shows | Hashtags | Assets |
| --- | --- | --- | --- | --- | --- |
| `S01` | `five-col-timetable` | Five-column timetable | A one-line, five-column timetable with Day 1 and Day 2 tabs | #event-campaign #interactive-ui | — |
| `S02` | `square-portrait-speakers` | Square portrait speakers | Six square portraits, each with a one-line role and company | #event-campaign #photo-heavy | `conf-spk-hasegawa.png` `conf-spk-lund.png` `conf-spk-miyashita.png` `conf-spk-murase.png` `conf-spk-onodera.png` `conf-spk-raman.png` |
| `S03` | `single-line-roles-index` | One-line roles index | Role title, location pill, team pill and a clean action tag on one line, with no descriptions or arrows | #recruit #clean-gothic | — |
| `S04` | `dot-weekly-hours-table` | Weekly hours dot table | A clean dot matrix of weekly opening hours with no disclaimer below | #clinic-local #natural-warm | `clinic-consultation-room.png` |
| `S05` | `map-and-four-row-access` | Map and four-row access | An SVG map with an access list of four rows or fewer | #hospitality-space #clinic-local | — |
| `S06` | `clean-faq-accordion` | Clean FAQ accordion | One-line summaries; sentences live only inside the opened answer | #subtle-motion #clean-gothic | — |
| `S07` | `personal-agenda-ics-builder` | Personal agenda selector with .ics export | A one-line session schedule where readers pick talks into a personal list and download an .ics calendar file | #event-campaign #interactive-ui #sharp-grid | — |
| `S08` | `role-handover-accordion` | Flat one-line roles list with interview dialog handover | Clicking talk on a flat one-line role row carries that role directly into the casual interview dialog without accordion descriptions | #recruit #interactive-ui #clean-gothic | — |
| `S09` | `principal-monochrome-profile` | Quiet monochrome principal portrait with hairline credential ledger | A heading with name and role spans both columns; below it a 3:4 monochrome portrait and four single-line hairline rows of verifiable facts (design and build record, patents, writing, published software) start at the same top edge, followed by one quiet link to published works; no sales line, no long biography, no `01 / 02 / 03` prefixes on unordered rows, and at most one `S09` `<dl>` ledger per page; Suits a studio whose principal designs and builds, or a page where the principal's record decides the request; not with fewer than four verifiable facts | #corporate #brand-site #consulting-firm #photo-heavy #clean-gothic | `principal.jpg` |

### 3.5 Conversion and page shell (`06-conversion-and-shell.html`, `C01`–`C11`)

Default token set: `jp-saas-crisp`.

| ID | Slug | Name | What it shows | Hashtags | Assets |
| --- | --- | --- | --- | --- | --- |
| `C01` | `inline-booking-search-bar` | Inline booking search bar | Date, nights and guests in one row that update the price live | #hospitality-space #interactive-ui | — |
| `C02` | `tactile-d2c-purchase` | Tactile D2C purchase | A product photograph, size and finish selectors that update the price, and one buy button | #ec-d2c #physical-product | `d2c-detail-ceramic.png` |
| `C03` | `compact-two-tier-pricing` | Compact two-tier pricing | Two or three plans with a monthly and annual toggle and at most four one-line specs each | #lp #interactive-ui | — |
| `C04` | `three-field-flat-form` | Three-field flat form | Company, name and email with one button, live validation and an inline completion state | #lp #btob | — |
| `C05` | `minimal-closing-band` | Minimal closing band | One large line and one signature button, then the four signature CTA anatomies | #lp #high-jump | `cabin-bedroom-morning.png` |
| `C06` | `scroll-sticky-header-footer` | Sticky header and single-row clean footer | A minimal sticky header with a compact keycap button, paired with a single-row footer free of street addresses or redundant CTAs | #lp #clean-gothic | — |
| `C07` | `tangible-catalog-gift-cta` | Tangible angled-monograph and understated 20px conversion spread | Inside a 1000px container, a sharp-cornered 3:2 photo of an open booklet angled and cropped off the right edge sits beside a 102px gap, an understated 20px medium-weight three-line heading and one compact pill button, with no condition line under the heading; Suits an offer that can hand over something tangible, such as a booklet, a sample report or a monograph; not when there is nothing to send | #brand-site #btob #hospitality-space #photo-heavy #natural-warm | `monograph.jpg` |
| `C08` | `frosted-glass-header-shell` | Frosted-glass header floating over the first photograph | A 72px translucent header floats over the first photograph with a 56% background tint and blur, no rule and no shadow: a thin-framed monogram and wide-tracked name on the left, text links, a 1px divider and an icon-plus-text member link on the right, closed by a one-row footer; Suits brand and hospitality pages that open on a photo or film; not when the first screen is type on a plain ground with nothing to show through | #brand-site #corporate #hospitality-space #photo-heavy #clean-gothic | `inn.jpg` |
| `C09` | `architectural-void-sitemap-footer` | Inverted architectural footer with left void and 3-column sitemap | An inverted architectural band whose left 44% holds only the top-left brand mark and bottom-left monochrome social icons with deliberate empty space between them (no street address, no company tagline), paired with three clean vertical link columns on the right 56% above a hairline legal row; Suits brand, corporate and hospitality sites with multi-section navigation | #brand-site #corporate #hospitality-space #dark-precision #clean-gothic | — |
| `C10` | `giant-wordmark-colophon-footer` | Minimal hairline bar over an oversized display wordmark colophon | A 1px top hairline with one row of navigation links, legal links and copyright (no street address or company blurb), followed by generous vertical air and an edge-to-edge oversized display wordmark colophon that anchors the close purely with typography; Suits studios, agencies and tech brands | #brand-site #corporate #consulting-firm #typography-led #sharp-grid | — |
| `C11` | `interactive-preview-mega-header` | 3-zone sticky header with 2-column hover/focus live-preview mega-menu | A 3-zone header (brand lockup left, trigger nav center, primary CTA right) opening a 2-column hover/focus live-preview mega-menu: index items on the left swap a caption-free heterogeneous preview stage on the right (photo plate, structural SVG diagram or live coded UI, zero prose captions), bridged by a 12px transparent `::before` hover bridge and a 250ms hover-to-click guard across dark and light token surfaces | #brand-site #service-site #btob #interactive-ui #clean-gothic | — |

### 3.6 Signature CTAs and tactile marks (`07-cta-and-marks.html`, `A01`–`A06`, `M01`–`M04`)

Default token set: `jp-saas-crisp`. Pick at most one A-part for the primary action and reuse it in the hero and the closing band; add at most one M-part to the page (`landing-rules.md` sections 2.6 and 2.7).

| ID | Slug | Name | What it shows | Hashtags | Assets |
| --- | --- | --- | --- | --- | --- |
| `A01` | `raised-keycap-badge-cta` | Raised keycap CTA with perched condition chip | A raised-bezel primary button with a leading device icon and one small condition chip perched on its top-right edge; no arrow disc | #lp #service-site #clean-gothic | — |
| `A02` | `parent-child-cta-pair` | Parent keycap and quiet child sub-pill pair | A primary keycap button paired vertically with a compact secondary pill separated by a 12px gap | #lp #btob #clean-gothic | — |
| `A03` | `tilted-double-ring-medallion` | Double-ring circular medallion CTA | A circular double-ring medallion button carrying a two-line invitation for closing bands or corner booking | #recruit #hospitality-space #high-jump | — |
| `A04` | `photo-corner-cutout-cta` | Notched photo-corner cutout CTA | A background-colored corner notch carved out of a photograph to seat a calm action button | #brand-site #hospitality-space #photo-heavy | `inn.jpg` |
| `A05` | `full-row-hairline-cta` | Full-row hairline link with duration meta | A full-width hairline-bordered link row pairing the action verb with scope/duration metadata and an inverting action tag | #corporate #consulting-firm #sharp-grid | — |
| `A06` | `perforated-ticket-cta` | Perforated stub ticket CTA | A ticket button with semicircular side notches and a dashed perforation line joining date and action | #event-campaign #high-jump | — |
| `M01` | `rotated-rosette-stamp` | Rotated rosette corner stamp | A single rotated SVG rosette stamp highlighting one concrete condition such as no registration required | #lp #event-campaign #high-jump | `wheel.jpg` |
| `M02` | `craft-vermilion-seal` | Single-character craft vermilion seal | A small square craft seal with one or two characters placed quietly beside vertical copy or macro photography | #brand-site #ec-d2c #editorial-mincho | `clay.jpg` |
| `M03` | `live-sync-status-pill` | Dot-and-verb state indicator pill | A compact status pill pairing a colored dot with an explicit storage state verb | #ai-saas #ui-diagram-led #clean-gothic | — |
| `M04` | `vertical-edge-timestamp` | Vertical outer-edge place and time note | A quiet vertical place-and-time marker along the outer edge of a photograph instead of a prose caption | #brand-site #hospitality-space #sizzle-mood | `bath.jpg` |

### 3.7 Opening intro, video-coupled calligraphy, sticky parallax and dual-video stage (`08-choreography.html`, `X01`–`X09`)

Default token set: `linear-obsidian`. Pick at most one opening/hero stage (`X01`, `X02` or `X09`) and at most one or two lower scroll/Living-Still turns (`X03`–`X08`) across a page so stillness and motion contrast cleanly.

| ID | Slug | Name | What it shows | Hashtags | Assets |
| --- | --- | --- | --- | --- | --- |
| `X01` | `split-shutter-opening-intro` | Split-shutter opening curtain intro over Living-Still stage | For 1.4s on the first visit, dark top and bottom shutters hold the wordmark and a 1px horizontal light seam before splitting open onto a Living-Still stage; guarded by `Skip`, `Esc` and instant open under reduced motion | #brand-site #service-site #video-loop #immersive-hero #dark-precision | `observatory.jpg` |
| `X02` | `blur-dissolve-calligraphy-hero` | Dual video and gradient calligraphy stroke hero with scroll optical blur-dissolve | Over a looping backdrop video, a calligraphic SVG catchphrase draws in cyan-indigo gradient and settles to white while scrolling optically melts the video via `blur(28px)` into the next surface without a hard horizontal seam | #brand-site #corporate #video-loop #scroll-choreography #immersive-hero | `tea.jpg` |
| `X03` | `frame-breaking-accent-word` | Motionless geometric sans paired with a frame-breaking live handwritten SVG word | Bold geometric sans (`REWRITE` / `the`) stays motionless on the left while beside it a single accent-colored handwritten SVG word (`Rule!`) draws stroke-by-stroke right through a thin `1px` bounding frame | #brand-site #recruit #typography-led #scroll-choreography #high-jump | — |
| `X04` | `masked-riser-and-tape-wipe` | Baseline-masked staggered line riser with horizontal knockout tape-wipe bands | Display lines rise from `overflow: hidden` baseline masks at a 140ms stagger while inverted statement bands wipe horizontally from left to right via `clip-path` without blur or scale distortion | #brand-site #corporate #typography-led #scroll-choreography | — |
| `X05` | `framed-break-iris-expand` | Scroll-linked framed Living-Still intermission expanding to full bleed | Inside a sticky intermission stage, an inset Living-Still window expands smoothly via `clip-path` into an edge-to-edge full-bleed frame as the reader scrolls | #brand-site #video-loop #scroll-choreography #immersive-hero | `observatory.jpg` |
| `X06` | `sticky-media-focus-index` | 50/50 sticky media wipe stage with focus-attenuated chapter index | A sticky left media stage wipes new plates upward (still, Living Still, and non-looping 5s one-shot resolve) while the right index highlights the centered item at full opacity and dims neighbors to `0.24` | #service-site #btob #video-loop #scroll-choreography #sharp-grid | `titanium-hall.jpg` `monograph.jpg` `d2c-hero-pour.png` |
| `X07` | `counter-parallax-living-scatter` | Counter-phase multi-depth scatter mixing still photos with two Living-Still video slots | Five asymmetric borderless frames drift in opposite vertical directions (`+0.08` / `-0.07`) on scroll while two of the five quietly run locked-tripod Living-Still loops beside three crisp photographs | #brand-site #photo-heavy #video-loop #scroll-choreography | `monograph.jpg` `principal.jpg` `cabin-stream-plunge.png` `prototype.jpg` `inn.jpg` |
| `X08` | `sticky-polygon-shard-windows` | Window-Through-Paper polygon shard slits sharing a single blob video | Three angled polygon `clip-path` windows share a single fetched `blob:` video URL, drifting apart on scroll to reveal one continuous film plane behind the page surface without WebGL | #brand-site #recruit #video-loop #scroll-choreography #sharp-grid | `orbit-anvil.jpg` |
| `X09` | `dual-video-stage-and-curtain-footer` | Entry-to-idle dual-video hero stage with curtain-pull sticky colophon reveal | Layers an entry cut (`entry.mp4`, played once) over a seamless loop (`idle.mp4`) from `video-humanizer`, paired with a `z-index: 2` sheet that lifts like a curtain to reveal a `sticky; bottom: 0` colophon footer | #brand-site #service-site #video-loop #immersive-hero #dark-precision | `orbit-anvil.jpg` `observatory.jpg` |

### 3.8 Compact CTA classes (in `C05`)

`C05` keeps four compact classes for pages built from parts 01–06. They follow the same one-form rule.

| Class | Form | Fits |
| --- | --- | --- |
| `.cta-keycap` | Raised keycap with a leading icon and an optional perched condition chip, plus a 30px hairline micro-pill for the secondary path | SaaS, apps, recruitment, events |
| `.cta-rosette-badge` | Pillow button with a 16-point stamp tilted onto its corner | Apps, events, consumer campaigns |
| `.cta-corner-medallion` | Round seal with a concentric hairline ring, pinned to a photo corner | Hospitality, ryokan, high-end venues |
| `.cta-hairline-plate` | Two-cell hairline plate pairing the action verb with a spec tag that inverts on hover | Architecture, design studios, advisory firms, document links |

## 4. Showcases (`references/showcases/`)

The nine pages have nine different hero silhouettes. Building on the closest one carries over its spacing and rhythm.

| ID | File | Composition | Parts | Token set | Hashtags |
| --- | --- | --- | --- | --- | --- |
| `01` | `01-saas-kiroku.html` | An arch-masked operator portrait overlapped by a live record card, a raised keycap button with a quiet sub-pill, a thin-bezel tablet that syncs offline records to HQ, two plans and a closing band | `C06` `H15` `A02` `M03` `U09` `C03` `C05` | `jp-saas-crisp` | #lp #btob #ai-saas #ui-diagram-led #interactive-ui #clean-gothic |
| `02` | `02-tech-split-architecture.html` | A 50:50 edge-to-edge split of a daylight studio photograph and a dark slab carrying one signature link, a large manifesto, a photo-swapping index, a three-node API diagram with a CLI check, an inverted band and a three-field form | `C06` `H02` `T01` `V04` `U02` `U05` `T04` `C04` | `linear-obsidian` | #service-site #corporate #btob #ai-saas #consulting-firm #photo-heavy #interactive-ui #dark-precision #sharp-grid |
| `03` | `03-recruit-aoba.html` | A floor-level full-bleed photo with a tilted label plate, a masking-tape work snapshot beside a short story, an angled divider, a lab day with one voice, role rows that carry the role into the interview dialog and a double-ring medallion | `C06` `H16` `V11` `T05` `U06` `S08` `A03` | `recruit-vivid` | #recruit #btob #physical-product #photo-heavy #interactive-ui #high-jump |
| `04` | `04-craft-vertical-editorial.html` | A full-bleed pour photograph with vertical Mincho, a scroll curtain reveal, a staggered photo spread, a curved text seal and a tactile purchase block | `C06` `H11` `V02` `V01` `V07` `C02` | `editorial-mincho` | #brand-site #ec-d2c #btoc #physical-product #sizzle-mood #scroll-choreography #editorial-mincho |
| `05` | `05-hospitality-retreat.html` | A framed full visual with an 18-character title and a pause button, a one-row availability bar, staggered photo spreads, a tabbed bedroom gallery and four access rows | `C06` `H04` `C01` `V02` `V01` `V09` `S05` | `sanu-earth` | #brand-site #btoc #hospitality-space #video-loop #immersive-hero #natural-warm |
| `06` | `06-conference-event.html` | A venue photograph with a framed date and venue bar, six square speaker portraits, a five-column timetable, a venue spread with access, ticket tiers and a short FAQ | `C06` `H14` `S02` `S01` `V01` `S05` `C03` `S06` | `architect-mono` | #event-campaign #btob #ai-saas #photo-heavy #scroll-choreography #sharp-grid |
| `07` | `07-print-shift.html` | Oversized display type over an SVG moiré fan with a date, venue and perforated ticket strip, a large-type manifesto, a one-row timetable where readers pick talks and save an .ics file, and a perforated ticket close | `C06` `H17` `T01` `S07` `A06` | `stripe-slate` | #event-campaign #btoc #physical-product #typography-led #interactive-ui #high-jump |
| `08` | `08-brand-studio-agency.html` | A scene-switching full-bleed film with a one-line English self-definition and the logo once in the header, a works bento with stepped cutouts holding only a category pill, a title and a round button, standalone alternating vertical English spines with edge-bled photos, a monochrome principal portrait beside a hairline record, an angled monograph request with an understated 20px three-line heading, and an oversized wordmark colophon footer | `C06` `H19` `U14` `V13` `S09` `C07` `C10` | `linear-obsidian` | #brand-site #corporate #btob #consulting-firm #photo-heavy #video-loop #immersive-hero #dark-precision #sharp-grid |
| `09` | `09-luxury-editorial-showcase.html` | A 72px frosted-glass header floating over a 1px-framed photo Bento hero, a wordless lobby frame over a library-annex frame with one smoked-glass band, `V13` WELLNESS and LIBRARY spine-bleed blocks paired directly with `V16` staggered CONCIERGE and SECURITY outer-spine cards bridged by an angled membership pass, opposite-drifting photo rails around the staff line, an angled lookbook request with an understated 20px three-line heading, and an inverted architectural footer with left void and three sitemap columns | `C08` `H20` `V14` `V13` `V16` `V15` `C07` `C09` | `architect-mono` | #brand-site #btoc #hospitality-space #photo-heavy #scroll-choreography #sharp-grid |

## 5. Token Sets (`references/tokens/`)

| Token set | Ground | Accent | Corners | Suits |
| --- | --- | --- | --- | --- |
| `jp-saas-crisp` | White | Vivid blue | 6 / 10 / 16px | Japanese B2B SaaS |
| `linear-obsidian` | Obsidian dark | Lavender | 6 / 8 / 12px | Developer and AI tools |
| `stripe-slate` | Cool slate white | Indigo | 4 / 8 / 14px | Payments, platforms, reports |
| `editorial-mincho` | Warm paper | Oxblood | 2 / 3 / 6px | Craft brands, editorial pages |
| `sanu-earth` | Linen | Terracotta | 4 / 8 / 14px | Stays, architecture, outdoor |
| `corporate-navy` | White and pale gray | Navy | 2 / 4 / 6px | Advisory firms, corporate trust |
| `recruit-vivid` | White | Clear blue | 6 / 12 / 20px | Recruitment and culture |
| `clinic-gentle` | Mint white | Calm green | 8 / 14 / 22px | Clinics and local stores |
| `architect-mono` | White | Black with signal red | 0px | Conferences, design and architecture |
| `emerald-cloud` | Deep pine dark | Emerald | 6 / 8 / 12px | Data and cloud platforms |

## 6. Section Plan Rules

- Follow the section script in `BRIEF.md`. Do not add chapters to use more parts, and never repeat a role (a case gallery and then a separate customer-voice section).
- Do not pour other information into a part built for a different use (case studies into the room-spec gallery `V09`, a development process into the architecture band `T04`). Build a `Custom` section for that chapter instead.
- Add no `<p>` the original lacks to the heading-only parts `T01`–`T11`, `A01`–`A05`, `C04`, `C05`, `C07`–`C11`, `V12`–`V16`, `U14`, `U15`, `S09` and `X01`–`X09`. The checker fails it as `eyebrow-heading-caption-sandwich`.
- Remix parts across three axes (`spatial skeleton` × `choreography X01–X09` × `visual medium`) and replace sample card interiors (`V16`, `V13`, `U11`) with domain-specific diagrams, photos, editorial illustrations or live UI (`landing-rules.md` sections 2.2 and 11.3).
- Pick exactly one hero from `H01`–`H20`, or build a `Custom` one for the scene. Never default to a two-column hero with a box on the right.
- Order the chapters by the story's cause and effect, not by part letter; two `V` or two `U` parts may sit side by side when the story needs it. Do not repeat the same visual skeleton back to back: two `<table>` sections, two card grids of the same shape or two type-only bands.
- Keep table and list parts (`U08`, `S01`, `S04`, `S05`, `S06` and any section made mainly of `<table>`, `<dl>` or `<details>`) at one third of the sections or fewer. The checker fails a page above 40%.
- Never place a ruled strip of four or more figures right under the hero. Show figures with `T08`: up to three, in open space.
- Never line up four or more short plain labels in a row. Pair company names with SVG emblems in `U07` or `T06`, and show steps with the large numerals and photos of `T02`.
- Give the primary action at most one signature CTA form (section 3.6), and never set two equal buttons side by side in the hero.
- Spend the sculpted hook in the hero: an arch mask, a tilted plate, a moiré fan or giant type. Do not repeat it in body sections. Below the hero, still vary the page with generated visuals, an area-contrast bento (`U11`), a live artifact window (`U12`), a proportional contrast (`U13`), stepped-cutout works (`U14`), alternating spine bleeds (`V13`), a light-dark background turn (`T04` and the like) and contrast in display type, and never run three or more sections made only of ruled text rows (the checker fails them as `repeated-hairline-row-sections`). Allow at most one M-part on the whole page.
- Let the page grow only with the chapters of the script and the real content units the user supplied (rooms, speakers, cases, features, photos).
