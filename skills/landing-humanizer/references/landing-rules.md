# Design Rules for Japanese Landing Pages

These are the rules an agent follows when writing a single-file HTML mock of a Japanese landing page, brand site, service site or recruitment page.
The text budget below comes first and overrides everything else. The numbered rules fall into twelve groups: copy (section 1), page composition (section 2), Japanese typesetting (section 3), color and tokens (section 4), motion (section 5), media (section 6), hashtag metadata (section 7), demo isolation (section 8), text density (section 9), spatial variety (section 10), modern HTML, CSS and JavaScript (section 11) and a map of all checker rules (section 12).
Each rule ends with the rule ID that `references/scripts/landing-humanizer-check.mjs` detects. Rules without an ID are not machine-checked; reread the mock yourself before presenting it.
Photo selection, image generation and video direction live in `art-direction.md`.

## Text Budget: Never Pad Short Prompts

This is the first rule and it overrides every other section.

### The Principle

When the request gives only a few facts, do not fill the gaps with invented words. Never add a caption above or below a heading, a two- or three-sentence explanation, a check-mark reassurance list under a button, or a note under a block (`.metric-note`). Keep the text density of every section at the subtracted level of the showcases: no prose, noun phrases only, and photos, type, diagrams and UI carry the meaning. The page grows taller only by the number of real content units the user supplied, such as room types, speakers, case studies, product features or photo cuts.

### Budgets by Page Type

| Page type | Reference page | Hero | Rest of the page |
| --- | --- | --- | --- |
| Mood: `#sizzle-mood` or `#video-loop` | `showcases/05-hospitality-retreat.html` (hero 18 chars) | 50 chars or fewer and no button; zero chars of text copy, with only the logo and film or photos, also fits; booking or purchase sits in the header and the section below | No `。`, no `.eyebrow`, no `.metric-note`, no `<figcaption>`; a poetic phrase of 45 chars or fewer beside a photo; photos with product or work names alone also fit |
| Information: every other page | `showcases/06-conference-event.html` | 120 visible chars or fewer, UI mockup text included; no `<table>` or `<dl>`; 2 buttons at most; a lead `<p>` of 45 chars and one `。` at most | A narrative `<p>` of two short sentences at most; one-line metric strip, one-line table cells, tab labels and timetable rows |

Across the whole page, sentences that end in `。` outside headings, `<figcaption>`, `<details>`, `<blockquote>`, `[data-ui-preview]` and `<footer>` aim at 8 or fewer; on a page with many top-level sections besides the hero, the aim widens to twice that number of sections, up to 14. Above the aim and up to 20 is a WARN, more than 20 fails. Never write a line that apologises for the page being a mock (「この画面だけで動くデモ」「作例です」「架空のイベント」「画像はイメージです」). The checker enforces these budgets through the six rules in section 9 and the hero rule in section 9.3.

## 1. Copy and Wording

### 1.1 Write Each Heading for Its Copy Role

A stock phrase that could sit on any company's page tells the visitor nothing. Do not use the following phrases in `<h1>`, `<h2>` or `.hero__lead`:

`次世代の`, `を再定義`, `ビジネスを加速`, `シームレスな体験`, `革新的なソリューション`, `未来を切り拓く`, `無限の可能性`, `圧倒的な効率`, `Revolutionize`, `Unleash the power`, `Supercharge your`, `Seamless experience`, `Next-generation platform`

| Do not write | Write instead |
| --- | --- |
| 「次世代の帳票プラットフォームで、ビジネスを加速」 | 「紙の点検表を、その日のうちに集計できる帳票へ」 |
| 「シームレスな体験で、未来を切り拓く」 | 「入荷検品の記録が、倉庫と本社で同じ画面に並ぶ」 |
| 「革新的なソリューションで採用を再定義」 | 「ロボットの制御ソフトを、現場で試せるエンジニアを探しています」 |

Not every heading names the reader, the changed work and the result. Write each one for its chapter's copy role (`page-brief.md` section 5.2), choosing by the page's purpose and arrival, not by the tag name:

- A persuasive heading names the reader, the changed work and the result. It is the default for a page that sells one product or service and for chapters of comparison or problem solving. A short brand or stance line paired with film or space also counts. Never write a summary headline that lists services (「AとB、Cに対応」「X・Y・Zを手がける」).
- A navigation heading is a plain label such as 「代表者紹介」, `Products`, `WORKS`, `Service`, `Open Source` or 「料金と契約条件」 (`T09`–`T11` on brand and corporate pages), with no explanatory `<p>` under it; the facts, photos and real work that follow show the substance. Do not rewrite it as a selling line.
- A chapter with no tagline lets the logo, film or photos speak and puts no text copy in the heading. It carries only accessible names, such as the `alt` of the logo image or the `aria-label` of a control.

On a Japanese brand, corporate or studio hero, a persuasive heading may be one English `<h1>` of three to seven words that defines the company or names what it changes. Do not add a Japanese translation subtitle under it, and the clichés such as `Revolutionize` or `Unleash the power` stay banned. From chapter 2 on, return to plain Japanese for items and prose, while `Navigation heading` `<h2>` labels on brand and corporate pages may use standalone 1–2 word English (`Service`, `Works`, `Open Source`, `Principal`, `Contact`) with zero `<p>` below (`T09`–`T11`). When the user sets the language or fixed wording, follow that.

After writing a heading, ask what would be lost that the picture cannot show if the heading were removed. Do not restate what the picture shows (water, a brush, a telescope, an anvil) as a poetic metaphor in English or Japanese. When the picture's sense of era does not fit, do not patch the headline with words such as 「AIと」; rethink the picture. Never ship an option whose own intent admits weak brand presence.

Consider no line under the hero headline first. If you add one, write a natural noun phrase of 30 chars or fewer without `。` that adds the industry or who to ask. Do not pack a person's titles or traits into it (a line that explains two sides in one go, such as 「経営者でありコードも書く代表・氏名」). Show the person's range through the work and evidence in the chapters that follow.

Detected by: `ai-poem-headline`

### 1.2 Use Believable Fictional Companies and People

Placeholder names make the page look like a template. Invent names that fit the industry, such as 「株式会社みなとシステムズ」 or 「けやき通り内科・呼吸器クリニック」. Do not reuse real client or project names from the user's settings files or unrelated local directories.

Do not write `Lorem ipsum`, `サンプル株式会社`, `株式会社サンプル`, `山田太郎`, `鈴木花子`, `〇〇株式会社`, `テキストが入ります` or `ここに説明文`.

Detected by: `cliche-dummy-copy`

### 1.3 Write Measured Figures as One Line Without Notes

A specific measured figure is believable on its own: `転記工数 −62%`, `稼働 218拠点`, `定員 1,200名`, `待ち時間 約12分`. Write the label and the value on one baseline and add no note under it. A note under every number is the filler that section 9.1 forbids.

```html
<li>転記・集計 <strong>−62%</strong></li>
```

### 1.4 Delete Superlatives

`99.9%`, `99%`, `No.1`, `ナンバーワン`, `圧倒的No.1`, `国内最大級`, `日本最大級`, `業界最大級`, `満足度98%` and `10,000社以上` fail whether or not a note sits next to them. `世界初`, `日本初`, `国内初` and `業界初` are a WARN: keep one only with a published objective fact and source, such as the company history, and cut it when it is only a slogan. Replace the others with a smaller, specific measured figure or delete them. Product data inside `[data-ui-preview]` is not a claim and is not checked.

Detected by: `ungrounded-hype-statistic`

### 1.5 Say Each Thing Once in One Scene

Do not restate one fact in other words inside one scene or one decision: three phrasings of open seats in one booking block (「空きあり」「残席あり」「ご予約可能」), or the company name repeated right under a header that already shows it. A repeat that has its own job stays, such as a required condition next to the price or a CTA far down the page that the reader reaches after scrolling. A brand logo set in the center of the hero film or photo, apart from the header logo, is a deliberate spatial repeat and does not count as duplication. That repeat holds only for a crisp vector or high-resolution emblem centered on purpose, or when the header logo is hidden over the hero until the reader scrolls. When the official logo is a low-resolution horizontal PNG, keep it once at the top left of the header and never lay it over the hero where it duplicates and blurs.

### 1.6 Vary the Shape of Headings

Do not set every heading as two beats split by a comma (「〜を、〜。」「〜から、〜」「〜でも、〜」). Within the same character budget, mix in headings said in one breath and headings that end on a noun, such as 「川の音で目覚める四棟だけの森」 or 「作る前に業務の形を図にする」.

## 2. Page Composition and Rhythm

### 2.1 Leave the Three-Card Template

A page made of one 3-equal-column card section after another is the most recognizable generated layout. Use the 3-column card grid at most once in a row of sections. When the next section also lists items, switch to a different part family: a magazine mosaic (`V06`), a sticky card stack (`U04`) or poster numerals with photos (`T02`).

Detected by: `stacked-three-card-grids` (two adjacent top-level `<section>` elements that each use `repeat(3,` or a class such as `grid-3`, `cols-3`, `three-col`, `cards-3`)

### 2.2 Follow a Varied Section Rhythm

Change the shape of each section so the reader feels the page moving forward. The table lists the kinds of sections a page draws from, not a fixed order; the order comes from the script in `BRIEF.md` (`page-brief.md`):

| Order | Section | Parts |
| --- | --- | --- |
| 1 | One hero composition with its own silhouette, a `Custom` hero built for the scene, or no hero at all when the page opens on the work or the subject itself (optionally paired with `X01`, `X02` or `X09`) | `H01`–`H20`, `Custom`, `X01`, `X02`, `X09` |
| 2 | A photo spread, a type turn or standalone chapter head, a product visual, an area-contrast bento, a live artifact window, a proportional contrast or 1–2 scroll/Living-Still turns | `V01`–`V16`, `T01`–`T11`, `U01`–`U07`, `U09`–`U15`, `X03`–`X08` |
| 3 | Proof: a portrait voice, an emblem wall or up to three airy figures | `U06`, `U07`, `T08` |
| 4 | Lists the reader needs: schedule, people, roles, hours, access, FAQ, the principal's record | `S01`–`S09`, `U08` |
| 5 | Conversion: booking, purchase, pricing, form or closing band | `C01`–`C05`, `C07`, `A01`–`A06` |
| 6 | Header and footer | `C06`, `C08`–`C11` |

Order sections by the story's cause and effect, not by part letter, and never repeat the same visual skeleton back to back (two `<table>` sections, two card grids of the same shape, two type-only bands). Keep table and list parts at one third of the sections or fewer, and drop a step when the page has nothing honest to put in it. Do not fill it with generic cards.

The parts catalog is not a set of shapes to fill the page with; it is the base for blocks that easily collapse into bland forms. Parts are never 1-chapter-1-part silos—remix three independent axes: **spatial skeleton** (`H18`, `V16`, `U14`), **typography and scroll choreography** (`X01`–`X09`, adapting stroke and typeface to the brand's tone—for example, `H18` video hero × `X03` frame-breaking accent rendered in editorial serif-italic + a `1px` optical crosshair frame rather than copying casual marker script) and **visual medium** (photography, structural SVG diagram, editorial illustration / deadpan studio sculpture, or live coded UI). Separate each part's spatial skeleton from its catalog sample payload: `V16` is an outer-spine ~180px staggered 2-column asymmetric skeleton (not a "chat-bubble part"), and just like `V13` and `U11`, its card interiors should be replaced with domain-appropriate photos, structural SVG diagrams, UI windows or specs. For the hero and the chapters that decide the reader's judgment in the middle, consider a `Custom` section built from reference sites or forms specific to the offer from the start. Build working blocks such as pricing, FAQ, comparison, job lists, photo spreads and area-contrast blocks from a part's skeleton, changing proportions and elements for the project. A section reworked heavily drops `data-part` and counts as `Custom`; a rework that adds sentences to a heading-only part always drops it.

Below the hero, never run three or more sections in a row that hold no visual (`<img>`, `<picture>`, `<video>`, `<canvas>`, `[data-ui-preview]`, a diagram `<svg>` 120 wide or more), no `<form>`, no `<table>` and no `<details>`, and consist only of rows divided by top or bottom rules. In `.tsx` / `.astro` routes as well, stacking consecutive `T10` / `T11` / `S09` / `<dl>` horizontal ruled-row sections or relying on `<dl>` / `<table>` / `<details>` ledgers across over 40% of sections fails (`repeated-hairline-row-sections`, `table-heavy-page-ratio`), and stamping gratuitous `01 / 02 / 03` zero-padded badges onto unordered items in `<ul>`, `<dl>` or card grids also fails (`repeated-hairline-row-sections`; reserve numbered prefixes for `<ol>` procedural steps or interactive switchers). Break the run with an asymmetric spread (`V13`/`V16`), an area-contrast bento (`U11`/`U14`), a live artifact window (`U12`), a proportional contrast (`U13`), photos, a diagram or a light-dark turn.

### 2.3 Give the Hero a Real Visual

A hero with only a headline, a gradient blob and two buttons says nothing about the product. The first `<section>` (or `[data-hero]`) contains at least one of: `<img>`, `<picture>`, `<video>`, a diagram `<svg>` (`data-diagram` or a `viewBox` at least 120 wide) or a coded product UI marked `data-ui-preview`. Pages tagged `#typography-led` are exempt and carry the hero with type and grid instead.

Detected by: `abstract-hero-no-visual`

### 2.4 Keep Comparison Tables Honest

A table where the competitor column is a row of bare `×` marks reads as propaganda. Write what the alternative actually does, and show at least one row where the product is not the best choice.

| Do not write | Write instead |
| --- | --- |
| 従来の方法: × × × | 従来の方法: 「紙で記入し、翌日に事務所で転記」 |
| 他社: × | 他社: 「CSV 出力のみ。API は上位プランで提供」 |

Detected by: `dishonest-comparison-table` (`[data-comparison]` or tables containing `他社` or `従来` with 3 or more bare `×`/`✕` cells in one row or column)

### 2.5 Write CTAs as Actions and Offer Two Paths

- A CTA or link label uses plain destination or action words alone: 「資料をダウンロード」「無料で試す」「空室を確認する」. Do not append text arrows (`→`, `->`, `⇒`, `≫`, `↗`, `↘`, `↓`, `↑`) and do not replace them with decorative arrow icons (`<ArrowRight>`, `<ArrowUpRight>`, `<MoveRight>`, `<MoveUpRight>`, `<ChevronsRight>`, `lucide-arrow-*`, `data-lucide="arrow-*"`, or diagonal `↗` SVGs) on text-bearing links and buttons. Arrow-only icons remain valid only on icon-only controls with `aria-label` and zero visible text (such as `U14`'s `.u14__go`).
- Offer a primary path for visitors who are ready (申し込み、購入、予約) and a lighter secondary path for those who are not (資料請求、相談、見学). Give the secondary button a 1px border, not a second filled color.
- Repeat the same primary label in the hero and the closing band (`C05`).

Detected by: `arrow-glyph-in-cta`

### 2.6 Choose at Most One Signature CTA

Japanese sites that read as designed do not repeat one flat 44px box for every link. Give the page's primary action one signature form that fits its tone, and keep every other link quieter. The six forms are `A01`–`A06` in `07-cta-and-marks.html`.

| Part | Shape | Fits |
| --- | --- | --- |
| `A01` | A 60px rounded keycap with a small left UI icon and a perched condition chip (`30日間無料`) on the top-right edge (never a right-hand white arrow circle) | SaaS, apps, services |
| `A02` | The `A01` primary button paired with a quiet icon-and-hairline sub-pill 12–14px below (or beside) it for the lighter path | B2B SaaS with a download or a demo |
| `A03` | A 148px circle with two hairline rings, tilted -8deg, carrying a two-line invitation | Recruitment and hospitality closing bands |
| `A04` | A photo whose bottom-right corner is notched out in the page color to seat the button | Inns, venues, brand photography |
| `A05` | A full-width row between two rules: the verb on the left, scope, duration and an inverting action tag on the right | Advisory firms, architecture, corporate |
| `A06` | A ticket with semicircle side notches and a dashed perforation between the date stub and the action | Events and conferences |

- Pick at most one of the six for the page. Repeat that same form in the hero and in the closing band, and use plain links or an `A05` row elsewhere.
- Never put two buttons of the same height and weight side by side in the hero. Differentiate the secondary path by size, weight or form: the `A02` sub-pill, a hairline link or a text link.
- Leave quiet craft and editorial pages (`#sizzle-mood`, `#editorial-mincho`) without a decorated button; a hairline link or the header is enough.
- Pages built only from parts 01–06 may use the four compact classes in `C05` (`.cta-keycap`, `.cta-rosette-badge`, `.cta-corner-medallion`, `.cta-hairline-plate`) under the same rule.
- Do not repeat hard offset drop shadows (`box-shadow: 5px 5px 0 ...`) across buttons or cards. Keep standard CTAs, form submits (`C04`) and two-tone hero actions (`H13`) flat (`box-shadow: none`).
- Avoid gratuitous right-arrow `<svg>` icons, pill-with-inner-white-arrow-disc clichés and hairline-plus-circled-arrow links as well as text arrows; let clean action verbs, left domain icons or inverting spec tags (`募集要項を見る`, `話を聞く`, `PDF を開く`) do the work.

### 2.7 Keep Masks and Tilts in the Hero, and Keep the Rest from Going Flat

A page carries one sculpted hook, and it sits in the hero: an arch-masked photo (`H15`), a tilted label plate (`H16`), a moiré fan with giant type (`H17`) or another hero composition with its own silhouette.

- Do not repeat the hero's mask, tilt or pattern in a body section. Below the hero, still use generated visuals, an area-contrast bento (`U11`), a live artifact window (`U12`), a proportional contrast (`U13`), a light-dark background turn (`T04` and the like) and contrast in display type, so hairline lists do not run on.
- Use at most one mark from `M01`–`M04` on the whole page: one rosette, one seal, one state pill style or one edge note.
- Never put tilted, rotated or masked elements in two sections in a row.
- The closing band reuses the hero's CTA form (placing a secondary pill beside it horizontally rather than stacked below) instead of adding a new one.
- Never scatter tiny uppercase/monospace corner labels, establishment years (`2019–`), GPS coordinates (`35.64N / 139.75E`), corner `+` crosshairs, or duplicate top-right and bottom-left hero CTAs. When a hero shows a brand or studio name, render it as a confident 20–28px lockup with mark, never faded 12–14px text.
- Never pair an unrelated photograph with a technical headline (such as a warm oak room beside API design copy) or stuff a raw human photograph inside 3-dot browser chrome (browser and device frames hold coded HTML/CSS product UI only). Switch to `#ui-diagram-led` or `#typography-led` whenever no photograph truly depicts the subject.
- In lower sections: show before/after bars simultaneously (`U03`) rather than hiding one behind a toggle; render open job roles as flat one-line rows without `<details>` accordions or prose descriptions (`S03`, `S08`); center `●`/`ー` value columns in comparison tables (`U08`); make D2C cart (`C02`) and form submit (`C04`) buttons full-width (`width: 100%`) with generous top breathing room; keep the footer (`C06`, `C08`–`C10`) free of street `<address>` blocks, postal codes, company taglines or redundant contact CTAs, leaving deliberate empty space or an oversized colophon wordmark instead (`footer-address-or-tagline-slop`).

### 2.8 Draw Icons, Not Emoji

Do not use `✨`, `🚀`, `💡`, `🔥`, `⚡`, `🎯`, `💎`, `👋`, `🎉` or `🌟` in headings, navigation, buttons or feature cards. Use Lucide icons or clean inline `<svg>` with one stroke width across the page.

Detected by: `emoji-as-feature-icon`

### 2.9 Use Seals and Date Ornaments Only When They Carry Meaning

A round seal (落款) or a date ornament belongs on the page only when the product gives it a meaning, such as a kiln's real mark on a craft page or the event date on a ticket. Do not add a decorative stamp to `editorial-mincho` or any other token set because the tone feels traditional.

### 2.10 No Left-Border Summary Callout Boxes or Rounded One-Side Bars

Any non-`blockquote` box that combines a `2px`–`8px` solid `border-left` / `border-inline-start` with a background fill (`background` / `background-color` or Tailwind `border-l-*` + `bg-*`) — even at `border-radius: 0` — is a stock AI summary callout box and fails the check. A rounded card (`border-radius > 0`) with a solid border of 3px or more on one side only and no background fill warns. Drop the side bar and background callout box, or use a real `<blockquote>`, a square divider without a background box, a full `1px` hairline frame or a plain label. Quotes (`<blockquote>`), the selected tab (`[role="tab"]`, `aria-selected="true"`) and unpadded current navigation links (`aria-current`) are exempt.

Detected by: `rounded-single-side-accent-border` (FAIL with background fill; WARN on rounded one-side bar without fill)

## 3. Japanese Typesetting

### 3.1 Break Headings at Phrase Boundaries

A large Japanese headline that leaves a single particle or kanji alone on the last line looks unedited. Give headings phrase-aware wrapping, or split the `<h1>` into inline-block phrase chunks.

```css
h1, h2, .hero__lead { word-break: auto-phrase; text-wrap: balance; }
.ib { display: inline-block; }
```

```html
<h1><span class="ib">紙の点検表を、</span><span class="ib">その日のうちに</span><span class="ib">集計できる帳票へ</span></h1>
```

This applies to a page with an `h1` or `h2` that holds 8 or more Japanese characters. A page whose `h1` is only a logo image, or whose headings are only short navigation labels such as `Products` or 「代表者紹介」, needs no `.ib` split.

Detected by: `missing-japanese-heading-wrap`

### 3.2 Set Body Text for Reading and Headings for Jump

- Gothic body text: 15–16px (`--lp-text-base`), line-height 1.75–1.95 (`--lp-leading-body`), tracking 0.02–0.04em (`--lp-tracking-body`).
- Wrap body paragraphs at about 36em so a line holds 30–40 full-width characters.
- Jump ratio: the hero headline is about 2.3–3.6 times the body size. `#high-jump` pages push it to 56–72px against 15–16px body.
- Display line-height stays at 1.1–1.4 (`--lp-leading-display`). Do not set headings at body line-height.
- Use `font-feature-settings: "palt"` on headings only, not on body text.

### 3.3 Use Mincho Only for Display

Mincho (`Shippori Mincho`, `Noto Serif JP`) is for headlines, pull quotes and section numbers. Body text, buttons, forms and tables stay in Gothic (`--lp-font-sans`). Do not mix Mincho headings with Gothic subheadings at the same level.

### 3.4 Keep Horizontal Japanese Tracking Tight

Horizontal Japanese text, including buttons, navigation, `<legend>`, place labels and short descriptions, keeps letter-spacing at 0.02–0.08em. Tracking wider than 0.12em (or 2.5px) on seven or more characters pulls words apart and slows reading. Keep wide tracking for vertical Mincho (`writing-mode: vertical-rl`) and short Latin wordmarks.

Detected by: `wide-japanese-letter-spacing` (WARN)

## 4. Color and Tokens

### 4.1 Reference Every Color Through a Variable

Write colors as `var(--lp-*)` or `var(--brand-*)`. Raw hex values may appear only inside the inlined token block between `/* TOKENS:BEGIN <id> */` and `/* TOKENS:END */`, inside `<svg data-brand-logo>`, or, on a finished page, in CSS custom property declarations inside `<style>` (a dedicated palette such as `--ink-sepia: #3B2A1E;` on `:root` or a section). Never write hex in an ordinary CSS value (`.btn { background: #0B5FFF; }`), a `style` attribute, an SVG color attribute outside the logo or a `<script>`. Parts catalog samples (`--catalog-part`) keep hex inside the token block only. Build tints with `color-mix()` from variables, or write `rgb(r g b / alpha)`.
Draw a new mark in `<svg data-brand-logo>` only for a fictional mock that has no official logo. Section 6.4 covers official logos.

Detected by: `hardcoded-hex-outside-tokens`

### 4.2 Change the Brand Through Four Knobs

To fit a client brand, edit only these values inside the token block and leave the remaining properties as measured:

| Variable | Use |
| --- | --- |
| `--brand-accent` | Primary buttons, links, selected tabs |
| `--brand-accent-hover` | Hover and pressed state, about 10–15% darker on light sets, lighter on dark sets |
| `--brand-accent-subtle` | Selected row, badge and focus backgrounds |
| `--brand-secondary` | Footer, dark bands, secondary emphasis |

Check that `--lp-ink-on-accent` on `--brand-accent` keeps a contrast ratio of 4.5:1 or more. Do not add a second `:root` after `/* TOKENS:END */` that redefines `--lp-bg` or `--lp-ink`, do not override `body` background with an unmeasured custom palette variable instead of `var(--lp-bg)`, do not write raw `font-family` or `font` declarations outside `:root` without `var(--lp-font-*)`, and adopt at least 2 catalog `[data-part]` sections on a full page (`>= 1` on `--partial-preview`).

### 4.3 No Neon Gradients or Gradient Text

Do not use `background-clip: text` gradient headlines, or purple-pink and cyan neon gradients (`#7c3aed`, `#8b5cf6`, `#a855f7`, `#ec4899`, `#d946ef`). Headlines use solid `--lp-ink`; surfaces use `--lp-bg`, `--lp-bg-alt` and photography for depth.

Detected by: `neon-purple-gradient-slop`

## 5. Motion

### 5.1 Keep Durations Short and Distances Small

- UI feedback (hover, tab switch, accordion): 160–240ms with `--lp-ease-ui`.
- Scroll reveal: 500–700ms with `--lp-ease-reveal`, translate 16px or less, opacity from 0 to 1, once per element.
- Never reveal with `translateY(28px)` or more, scale from 0.8, or blur.
- This travel limit applies to scroll reveals (`.reveal`, `[data-reveal]`, two-stop entrance `@keyframes`, entrance moves in JavaScript `.animate`). A UI demonstration that repeats or goes back and forth in three or more steps, such as holding up a card or pressing a stamp (`@keyframes` in `[data-ui-preview]` or a mega menu), is exempt.

Detected by: `excessive-reveal-motion` (`translateY` of 28px or more in a scroll reveal)

### 5.2 Always Provide a Reduced-Motion Rule

Every page with transitions or `@keyframes` contains a reduced-motion rule that shows content at rest.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
  .reveal { opacity: 1; transform: none; }
}
```

Detected by: `excessive-reveal-motion` (keyframes or `.reveal` without the media query)

### 5.3 Do Not Animate CTAs Forever

Do not apply `infinite` `pulse`, `bounce`, `ping`, `wiggle`, `shake` or `glow` animations to `.btn`, `.cta` or `button`. A CTA earns attention through placement, contrast and wording.

Detected by: `infinite-cta-pulse`

### 5.4 Marquees and Video Heroes

- Logo marquees (`T06`) move slowly (one loop in 40 seconds or more), pause on `:hover` and `:focus-within`, and stop under reduced motion.
- A video hero (`H04`) is `muted`, `loop`, `playsinline` and has a `poster`. It has a visible pause button marked `data-video-toggle` with an `aria-label`. Under reduced motion, the script pauses the video and the poster stays.
- When a film-renewal or worldview hero has no video file, do not draw only geometric lines, orbits, wave lines or a perspective grid on a dark background in `<canvas>` or `<svg>` in place of the film. Put a still of each option's scene at the center, build it as a stand-in film stage (`H18`) when needed, add a pause control (such as `data-video-toggle`) and stop it under reduced motion. Use a pointer-reactive `<canvas>` only to show the offer's mechanism or a real operation (`art-direction.md` section 7).

Detected by: `video-missing-poster-or-attrs`

### 5.5 Interactive SVG Figures and Motion Strip Inspection

- **Static-coordinate hit-testing:** In interactive `<svg>` diagrams, evaluate pointer hover and selection against static rest coordinates rather than CSS `:hover` on transformed DOM boxes so nodes never flicker along hover edges.
- **Two motion clocks:** Use `700ms cubic-bezier(0.32, 0.72, 0, 1)` for discrete state switches and a damped spring for continuous pointer tracking, driven from one shared `requestAnimationFrame` loop that sleeps offscreen via `IntersectionObserver` and snaps without motion under `prefers-reduced-motion: reduce`.
- **Choreography inspection:** Verify opening, scroll and SVG choreography (`X01`–`X09` and interactive figures) with `node <skill-dir>/references/scripts/render-check.mjs <url-or-html> --motion-strip .lh-work/motion.png`.

## 6. Media and Images

### 6.1 Give Every Image Dimensions and Alt Text

Every `<img>` carries `width`, `height` and `alt`. Write `alt` in Japanese and describe what is in the frame (「朝の光の中で、美濃焼のドリッパーに湯を注ぐ手元」), not 「画像」 or 「hero」. Decorative images use `alt=""` and still keep `width` and `height`.

Detected by: `image-missing-dimensions-or-alt`

### 6.2 Put a Scrim Under Text on Full-Bleed Media

When text sits on top of a full-bleed photo or video (`[data-hero-media="bleed"]`), place a `.hero__scrim` element (or an element with `data-hero-scrim`) between the media and the text, filled with `var(--lp-hero-scrim)`. Text uses `--lp-ink-on-media`. Direction rules for the scrim are in `art-direction.md` section 3.

A hero that carries no text copy, only the brand logo (`[data-brand-logo]`) and the video pause control (`[data-video-toggle]`), needs no full-frame scrim that would dull the film or photo. Still check on the rendered screen that the logo and the control keep enough contrast with the background to read.

Detected by: `hero-media-without-scrim`

### 6.3 Match the Visual Tag with Real Media

- `#photo-heavy` and `#sizzle-mood` pages contain at least 2 `<img>` elements.
- `#video-loop` pages contain a `<video>` element (during `--partial-preview` concept comparison or on a `[data-standin-film]` / `H18` / `H19` stand-in film stage, the scene still stands in until Pass-2 video replacement).

If the mock has no suitable photos, change the visual tag (`art-direction.md` section 6.4) rather than leaving the tag unsupported.

Detected by: `photo-tag-without-media`

### 6.4 Do Not Use Placeholder Services or Generated Avatars

Do not load images from `via.placeholder.com`, `placehold.co`, `picsum.photos` or `dummyimage.com`, and do not leave `src=""`. Do not put `pravatar.cc`, `randomuser.me`, `ui-avatars.com` or `unsplash.com` portraits in testimonials. Write a testimonial with name, role and company, without a face, or use a company logo drawn as `<svg data-brand-logo>`.

When the old site or the supplied material has an official logo image (SVG, PNG, WebP) or designated portraits and product photos, use those files. Do not draw a new geometric mark in `<svg data-brand-logo>` or swap in other material. Place the official logo in the header and footer as `<img data-brand-logo>` or as the official `<svg>` unchanged, and tune its legibility on dark and light backgrounds, its size and the space around it.

Detected by: `placeholder-image-service`, `fake-avatar-testimonial`

## 7. Hashtag Metadata

Every mock declares its design intent in `<head>`, with at least one tag from each of the five axes and no tags outside `catalog.json`.

```html
<meta name="lh-hashtags" content="#lp #btob #ai-saas #ui-diagram-led #interactive-ui #clean-gothic">
```

| Axis | Tags |
| --- | --- |
| `purpose` | `#lp` `#service-site` `#brand-site` `#corporate` `#recruit` `#ec-d2c` `#event-campaign` |
| `domain` | `#btob` `#btoc` `#ai-saas` `#consulting-firm` `#hospitality-space` `#physical-product` `#clinic-local` |
| `visual` | `#ui-diagram-led` `#photo-heavy` `#sizzle-mood` `#video-loop` `#typography-led` |
| `motion` | `#subtle-motion` `#interactive-ui` `#scroll-choreography` `#immersive-hero` |
| `tone` | `#clean-gothic` `#editorial-mincho` `#dark-precision` `#natural-warm` `#sharp-grid` `#high-jump` |

The tags also switch other checks: `#typography-led` exempts the hero visual rule, and `#photo-heavy`, `#sizzle-mood` and `#video-loop` require media.

Detected by: `missing-hashtag-meta`

## 8. Keep Demo Controls Out of the Page

Switches that exist only to review the mock (token set switching, form error state, billing toggle presets) do not belong in the header, hero or any product section. Gather them in one collapsible panel fixed at the bottom right (`<details id="demo-controls" data-demo-controls>`), closed by default.

```html
<details id="demo-controls" data-demo-controls>
  <summary>モック操作</summary>
  <button type="button" data-demo-token="jp-saas-crisp">配色: jp-saas-crisp</button>
  <button type="button" data-demo-state="form-error">フォームの入力エラー</button>
</details>
```

The inside of this panel is excluded from the emoji check. Do not write 「プレビュー」「デモ用」「モック確認」 anywhere else on the page.

## 9. Text Density

These six rules turn the text budget into checks. `#demo-controls` is outside their scope, and so is `[data-ui-preview]` except in the hero (9.3).

### 9.1 No Footnotes Under Blocks

Small print under a block reads as an excuse. Do not use `[data-metric-note]`, `.metric-note`, `.table-foot`, `.tickets-note`, `.plan-notes`, `.form-legal` or `.field__hint`. A `<figcaption>` outside `[data-ui-preview]` may only be a label of 28 chars or fewer with at most one `。`, and never starts with `※` or `注:`. Keep a price or eligibility condition that misleads when missing in the same visible range as the figure, such as an open one-line item or the unit of the price block, and move only supplementary explanation into a closed FAQ answer.

Do not copy `BRIEF.md` markers and check memos onto the page. Visible status markers such as `[Confirmed]`, `[Proposed]`, `[Synthetic]`, `[確定]`, `[補完案]`, `[仮置き]` or `[要確認]`, parenthesised source notes such as 「（出典：…）」 or `(Source: …)`, and check-date memos such as 「2026年12月確認」 are a FAIL. A parenthesised as-of note after a figure, such as 「（2026年12月時点）」, is a WARN; keep it only when the user decided to state the base date of a statistic or the date a price applies. The as-of check skips `<details>`, `<footer>`, `<time>` and `[data-ui-preview]`.

Never write a line that says the page is a mock: 「この画面だけで動くデモ」「作例です」「デモ用の宛先」「架空のイベント」「実際の応募はできません」「実際の申込はできません」「画像はイメージです」. Also never stuff parenthetical remaining counts into action buttons or links (`さらに表示（残り 64 件）`, `さらに表示（残り {remaining} 件）`, `もっと見る (残り12件)`, `Load more ({count} remaining)`): keep the button to the plain action verb (`さらに表示`) and show item counts once in the list header.

Detected by: `section-footnote-disclaimer`

### 9.2 Go From the Heading Straight to the Content

The eyebrow, heading and caption sandwich repeated on every section is a generator signature. Outside `[data-hero]`, do not put `.eyebrow`, `.kicker` or `.sec__label` above a heading. Do not use `.sec__lead`, `.section-lead` or a `<p>` inside `.section-head`.

- When a short label (24 chars or fewer) sits right above an `<h2>`, put no `<p>` right after that `<h2>`.
- Without a label, a narrative `<p>` right after an `<h2>` holds 75 chars and two `。` at most.
- On a page, do not repeat a centered `<h2>` with a centered `<p>` in three or more sections.
- On a `#brand-site` or `#corporate` page, put no introductory `<p>` right after a navigation `<h2>` (`Service`, `Works`, `Open Source`, `Contact`, `Inquiries`, `Get in Touch`, `Book a Call`, `取り組み`, `支援事例`, `資料請求`, `ご相談`, etc., even when `<h2>` sits inside a `<div>` or `<header>` heading wrapper) above items or a CTA link/button; use a standalone heading (`T09`–`T11`) and go straight to the works, cards or action. On any page, a closing `Contact` / `Inquiries` / `Get in Touch` / `お問い合わせ` `<h2>` followed by an explanatory `<p>` and a single link/button CTA (with no `<form>`) also fails—state the offer in the heading (`C05`, `C07`) or drop the `<p>`.
- Inside an adopted heading-only part (`T01`–`T11`, `A01`–`A05`, `C04`, `C05`, `C07`–`C11`, `V12`–`V16`, `U14`, `U15`, `S09`, `X01`–`X09`), add no `<p>` its catalog original lacks. Only a form's result line (`role="status"`, `role="alert"` or `aria-live`), text kept `hidden` until a state change, and a `<p>` inside `<figcaption>`, `<details>`, `<blockquote>` or `<footer>` are exempt.
- Never place an introductory `<p>` or summary callout `<div>` immediately above a `<dl>` or metric/stat strip when it restates 2 or more numeric or ratio figures (`1/3`, `1/2`, `−62%`, `24件`, etc.) that appear right below it; delete the duplicate summary box and let the metric strip or `<dl>` carry the figures once.

Detected by: `eyebrow-heading-caption-sandwich`

### 9.3 Keep the Hero to a Headline, One Line and Buttons

In the first `[data-hero]` of a page on any tag (or its first `<section>` when no `[data-hero]` exists), and in every `[data-hero]` of a parts catalog, counting every visible character including product UI mockups inside `[data-ui-preview]`, and leaving out only scripts, styles, SVG `<title>` and `<desc>`, `.sr-only`, `aria-hidden="true"` parts, `#demo-controls` and a site `<header>` or `<nav>` nested in the hero:

- Do not use `.hero__assure`, `.hero__deadline` or a list of check icons or `✓`.
- Do not place an in-page `#anchor` TOC or jump-link index directory (`3` or more `#id` jump links inside `<nav>`, `<ul>` or `<ol>`) inside the opening `<h1>` section; enter the primary chapter content or visual directly.
- Do not put a `<table>` or a `<dl>` in the hero; data tables and summary boxes (募集中の職種、選考期間の目安) belong below the first viewport.
- Place 2 buttons at most.
- A `<p>` holds at most one `。` and 45 chars.
- A `#sizzle-mood` or `#video-loop` hero holds 50 chars or fewer and no `.btn` or CTA link. The pause button for the video is not a CTA.
- Any other hero holds 120 chars or fewer, mockup text included.

Detected by: `hero-copy-and-assure-clutter`

### 9.4 No Prose Paragraphs on the Main Screen

Outside headings, `<figcaption>`, `<details>`, `[data-ui-preview]`, `<blockquote>` and `<footer>`, a `<p>` holds at most two `。` and 80 chars, and an `<li>`, `<dd>` or `<td>` holds at most one `。`. A `<blockquote>` quotes one sentence of 75 chars or fewer. Across the page, aim at 8 `。` or fewer, or twice the number of top-level non-hero sections (up to 14) when there are five or more. Beyond that, three sentences or 81 to 160 chars in a `<p>`, two sentences in an `<li>` and the like, two sentences or 76 to 120 chars in a `<blockquote>`, and page sentences above the aim up to 20 are a WARN; four or more sentences or more than 160 chars in a `<p>`, three or more sentences in an `<li>` and the like, and more than 20 sentences on the page fail. Do not flee into noun-ending fragments by deleting full stops; keep the sentences the page needs.

Detected by: `prose-paragraph-overbudget`

### 9.5 Write Each Metric on One Baseline

Do not hang a small gray caption under a number. In `.metric`, `.scale__item`, `.stat` and the items of `[data-block="L11"]`, write the label and the value on one line, as `T08` does:

```html
<div class="scale__item"><p class="scale__value"><span class="scale__prefix">定員</span>1,200<small>名</small></p></div>
```

`.metric__label`, `.scale__label`, a second `<p>`, a `<small>` beside the value or a `<br>` inside the item fails.

Detected by: `metric-bottom-caption`

### 9.6 One Line per Cell, Tab and Row

- A `<td>` or `<th>` holds no `<p>`, `<br>`, `.cell-sub` or block-level `<small>`.
- A `[role="tab"]` button holds one label such as `点検表`; an inline count such as `製造<small>14社</small>` is allowed, a description is not.
- In a timetable or schedule row, do not nest the speaker (`.tt__who`) inside the title (`.tt__title`); give it its own column, as `S01` does.

Detected by: `stacked-two-line-row-cell`

## 10. Spatial Variety

These three rules catch the layouts that make generated pages look alike even after the text is cut: a strip of plain labels, a ruled figure stamp under the hero and a page made of tables.

### 10.1 No Rows of Plain Labels

A row of four or more short plain-text cells (`OpenAPI 3.1 | gRPC | GraphQL | AsyncAPI`, `01 権限設計 | 02 技術負債 | ...`) is filler. A flex row or a grid of four or more columns fails when every cell holds 24 chars or fewer and none has a photo, an SVG of 16px or wider, a form control or a numeral of 28px or larger. Pair company names with SVG emblems (`U07`, `T06`), show steps with large numerals and photos (`T02`), or delete the strip. Rows inside `nav`, `header`, `footer`, forms and tables, tab lists, and one record of a vertical list (a timetable row of `S01`, a roles row of `S03`) are not strips.

Detected by: `plain-text-ticker-strip`

### 10.2 No Figure Stamp Under the Hero

On a page, the section right after the hero must not be four or more ruled cells of figures (`[定員 1,200名 | 全34講演 | 展示16社 | 2トラック]`). A booking bar with form controls (`C01`) is not a stamp. Show figures with `T08`: up to three, in open space, further down the page.

Detected by: `under-hero-kpi-stamp`

### 10.3 Keep Tables and Lists in the Minority

On a page with four or more top-level sections, a section whose text sits mostly in `<table>`, `<dl>` or `<details>` is a utility section. Utility sections stay at 40% of the sections or fewer; plan for one third. Photo, type and diagram parts (`H`, `V`, `T`, `U01`–`U07`) carry the rest.

Detected by: `table-heavy-page-ratio`

## 11. Modern HTML, CSS and JavaScript

### 11.1 Write Current Syntax

- Colors: `rgb(8 9 10 / 0.86)` or `color-mix()`, not the comma form `rgba(8, 9, 10, 0.86)`.
- Media queries: `@media (width <= 760px)` and `@media (width >= 1024px)`, not `max-width` and `min-width`.
- Scroll progress: build it with `animation-timeline: scroll()` before reaching for a scroll listener in JavaScript.
- Values: round durations and scales to plain steps (`0.3s`, `scale(1.08)`); do not write arbitrary decimals such as `0.31s` or `scale(1.078)`.
- Do not add fallback branches for APIs every major browser already supports (`IntersectionObserver`, `<dialog>`, `:focus-visible`, `matchMedia`).

### 11.2 Use Standard Dialogs, Labels and ARIA

- Build a modal with `<dialog>` and `showModal()`, which keeps focus inside and closes on Esc, and return focus to the button that opened it when it closes. Do not put `role="dialog"` on a `<div>`.
- Give every form control a `<label>`, and show the result of an action (sent, added to the cart, an error) in a visible line with `role="status"` or `aria-live`.
- Keep unwired forms honest and layout-stable: when a static mock or prototype `<form>` has no real backend endpoint connected (`data-endpoint=""`), show an honest non-submission status note on submit rather than faking a production `"送信しました"` completion toast, and reserve `min-height: 1lh` on inline field error slots so validation causes zero layout jump.
- `aria-labelledby`, `aria-describedby` and `<label for>` point to an id that exists in the page.
- Do not put the landmark's role in its name: `<nav aria-label="メインナビゲーション">` is read out as navigation twice. Leave a single `<nav>` unnamed; when there are several, name what each one lists (「主要なページ」「サービス」).

Detected by: `misused-aria-or-custom-modal` (FAIL for a reference to a missing id; WARN for a role word in a `<nav>` name or a hand-built modal)

### 11.3 Layout and Mobile Implementation Guards

- **`[data-ui-preview]` inside CSS Grid**: give grid children holding `[data-ui-preview]` or code panels `min-width: 0` so `white-space: nowrap` command rows scroll or truncate inside the frame and never clip right-edge buttons.
- **Light/dark alternating sections under a fixed header (`C08`, `C11`)**: set `scroll-padding-top: 0` on `html` and give each target section `padding-top >= 96px` so `#anchor` jumps align the section surface flush with the top edge and never trap a 72px strip of the previous opposite-color section behind the header. In `C11`, bridge the trigger bar and mega-menu panel with a 12px transparent `::before` layer and guard `click` for 250ms after hover-open so diagonal pointer moves and touch taps never misfire.
- **`U14` card borders and mobile stack**: when `U14` carries a `1px` outer card border, give `.u14__shelf` four-sided padding and `align-items: center`; at `<= 640px`, stack a `4:3` media frame above a full-width shelf and stretch its CTA to full width (`min-height: 48px`).
- **Case-study `<dialog>` modals (`Case Dossier`)**: include a top visual band, a highlight metric, a 4-row `1px` hairline table (`Challenge` / `Redesign` / `Method` / `Outcome`) and a primary link button rather than two sparse prose lines.
- **`C09` footer links and social profiles**: list real lower-page or external destinations in Japanese (do not duplicate in-page `#anchors` and `/routes` bilingually), and render external/SNS profiles as monochrome icon-only buttons (`>= 44px` on mobile).
- **`S09` `<dl>` career and company timelines**: compress each `<dd>` to a single sentence or a noun-ending phrase so rich timelines never breach `<dd>` or page-wide `。` budgets, keep at most one `S09` / `<dl>` ledger per page, and on lower subpages match the flagship top page's heading-language convention (standalone English chapter heads such as `Overview`, `Career`, `Practice`, `Contact` when the top page uses `Service`, `Works`, `Principal`, `Contact`) and its exact icon-only external/social button component (`<LinkedInIcon />` / `<GitHubIcon />` with `aria-label` instead of plain text links).
- **Full-bleed viewport heroes and mobile CTAs**: size full-bleed heroes with `min-height: max(620px, 100svh); min-height: max(620px, 100dvh);` without `820px`–`900px` upper caps so 390px viewports never leak the next section at the bottom edge; at `<= 640px`, stretch card, section and Contact CTAs to `width: 100%; min-height: 48px` (icon buttons `>= 44px`).

## 12. Rule Map

| Rule ID | Why it reads as generated | Fix |
| --- | --- | --- |
| `hardcoded-hex-outside-tokens` | Colors drift from the tokens and the brand cannot be swapped | Write `var(--lp-*)` / `var(--brand-*)`; declare a dedicated palette as CSS custom properties in `<style>` and use the variables as values |
| `missing-hashtag-meta` | Design intent is undeclared, so the checks cannot apply axis rules | Add `lh-hashtags` with one tag from each of the five axes |
| `stacked-three-card-grids` | Repeated 3-card rows are the default generated layout | Switch the second section to rows, a table or a timeline |
| `abstract-hero-no-visual` | Headline plus gradient shows nothing of the product | Pick a hero composition from `H01`–`H20` with a photo, video, diagram `<svg>` or `data-ui-preview` UI |
| `ai-poem-headline` | Stock phrases fit any company | Write for the chapter's copy role: a persuasive heading names the reader, the changed work and the result; a navigation heading stays plain; a no-tagline chapter adds no words |
| `neon-purple-gradient-slop` | Neon gradients and gradient text are a generator signature | Solid ink on token surfaces |
| `infinite-cta-pulse` | Endless pulsing reads as a cheap sales page | Remove the animation; rely on placement and contrast |
| `excessive-reveal-motion` | Large slide-ins look like template demos and ignore the user's setting | Cut scroll-reveal travel to 16px or less and add the reduced-motion query; UI demonstrations of three or more steps are exempt |
| `missing-japanese-heading-wrap` | Orphaned particles show nobody set the type | On a page with an `h1` or `h2` of 8 or more Japanese characters, `word-break: auto-phrase` + `text-wrap: balance`, or `.ib` chunks |
| `ungrounded-hype-statistic` | Superlatives read as invented, with or without a note | Delete them or write a specific measured figure on one line; a "first" claim (`〜初`) is a WARN kept only with a published fact and source |
| `fake-avatar-testimonial` | Stock faces from avatar services are recognizable | Name, role and company without a face, or a logo |
| `placeholder-image-service` | Gray boxes and random photos show an unfinished mock | Use bundled assets, generated photos or the user's photos |
| `photo-tag-without-media` | The declared visual carrier is missing | Add the media or change the `visual` tag |
| `video-missing-poster-or-attrs` | Autoplay with sound or no pause control is hostile | `muted`, `playsinline`, `poster` and a `data-video-toggle` button |
| `image-missing-dimensions-or-alt` | Layout shifts and unreadable images for screen readers | `width`, `height` and a descriptive Japanese `alt` |
| `hero-media-without-scrim` | Text on a busy photo becomes unreadable | Add `.hero__scrim` with `var(--lp-hero-scrim)` under text copy; a logo and a pause control alone need no scrim |
| `dishonest-comparison-table` | Rows of bare `×` read as propaganda | Describe what the alternative does in words |
| `emoji-as-feature-icon` | Emoji feature icons are a generator signature | Lucide or consistent inline `<svg>` icons |
| `cliche-dummy-copy` | Placeholder names and text show a template | Industry-appropriate fictional names and real sentences |
| `arrow-glyph-in-cta` | Arrow glyphs and decorative `<ArrowRight>` / `<ArrowUpRight>` icons on every text button look templated | Use plain destination or action words alone (do not replace with decorative arrow icons; reserve arrow icons for icon-only controls with `aria-label`) |
| `section-footnote-disclaimer` | Small print, mock disclaimers, script memos and parenthetical remaining counts (`さらに表示（残り 64 件）`) read as cluttered or unfinished | Delete the note, disclaimer, script marker or button count suffix (an as-of note is a WARN); show counts once in the list header and keep needed price conditions in the same visible range |
| `eyebrow-heading-caption-sandwich` | Label + heading + caption sandwiches and summary boxes restating figures right above `<dl>` / metric strips are generator signatures | Keep the `h2` clean and delete duplicate introductory summary boxes above metrics |
| `hero-copy-and-assure-clutter` | A crowded hero hides the one thing the page offers | 120 visible chars with mockups, no `<table>` or `<dl>`, 2 buttons at most; 50 chars and no button in mood heroes |
| `prose-paragraph-overbudget` | Explanation paragraphs pad a thin request with invented words | Aim at two short sentences per `<p>` and 8 per page (14 on a page with many sections; beyond is a WARN, extreme prose fails); move explanation into `<details>` |
| `metric-bottom-caption` | A gray caption under every number is template filler | Label and value on one baseline |
| `stacked-two-line-row-cell` | Two-line cells, tabs and rows turn a table into prose | One line each; details get their own column |
| `plain-text-ticker-strip` | A row of plain labels fills space without showing anything | SVG emblems, large numerals with photos, or delete the strip |
| `under-hero-kpi-stamp` | A ruled four-figure strip under every hero is the default generated layout | Up to three figures in open space further down (`T08`) |
| `table-heavy-page-ratio` | A page of tables and FAQs reads as a spec sheet, not a site | Turn utility sections into photo, type or diagram parts |
| `rounded-single-side-accent-border` | A non-`blockquote` box with a `2px`–`8px` solid left bar + background fill (FAIL), or a rounded box with one thick side bar (WARN), is a stock AI callout | Delete the summary callout box, or use a `<blockquote>`, a full `1px` hairline frame or plain layout |
| `wide-japanese-letter-spacing` | Wide tracking on horizontal Japanese pulls words apart | 0.02–0.08em; keep wide tracking for vertical text and short Latin wordmarks |
| `misused-aria-or-custom-modal` | Broken references, role words in names and hand-built modals confuse screen readers | Point references at real ids, drop the role word, use `<dialog>` |
| `repeated-hairline-row-sections` | Three or more ruled text-row sections in a row read as a flat page built only to avoid penalties | Break the run with an area-contrast bento (`U11`), a live artifact window (`U12`), a proportional contrast (`U13`), photos, a diagram or a light-dark turn |
| `footer-address-or-tagline-slop` | Stuffing a street address or a company blurb under the footer logo is a generator reflex to fill whitespace | Keep `<footer>` to brand, links, social icons and copyright (`C06`, `C08`–`C10`); move venue access to `<main>` (`S05`) only when needed |
