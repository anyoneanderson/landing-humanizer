# Art Direction for Japanese Landing Pages

These are the rules an agent follows when choosing, generating or placing photographs and video in a landing page mock.
Section 1 picks the visual carrier from the hashtags, sections 2 to 5 set how each image is framed, lit and kept free of text, section 6 covers image generation and its fallbacks, section 7 covers video, and section 8 is the checklist to run before presenting the mock.
Markup rules for images (`width`, `height`, `alt`, scrims, placeholder bans) are in `landing-rules.md` section 6.

## 1. Choose the Visual Carrier

### 1.1 Start from the `visual` Axis

The `visual` tag in `<meta name="lh-hashtags">` decides what carries the page. Choose it before writing any section.

| Tag | Carrier | Minimum on the page |
| --- | --- | --- |
| `#ui-diagram-led` | Product UI coded in HTML/CSS (`[data-ui-preview]`) and inline SVG diagrams (`H07`, `U01`, `U02`) | A coded UI or diagram in the hero; photos optional |
| `#photo-heavy` | Real photographs carrying 40% or more of the visual weight | 2 or more `<img>`, one of them in or next to the hero |
| `#sizzle-mood` | Atmospheric photographs in a wide, macro and medium rhythm (`V01`, `V03`) | 2 or more `<img>`, at least two camera distances |
| `#video-loop` | A muted ambient loop with a pause control (`H04`) | One `<video>` with `poster` |
| `#typography-led` | Large type, hairline grids and geometric rhythm | No photo required; do not add a stock photo to fill space |

### 1.2 Let the Other Axes Change the Situation

- `purpose` sets what the visual lets the reader verify. Whether that is the object in use, people at work or the work product is chosen from the page's claim, as in section 1.3.
- `domain` tells you which stock clichés readers already know (section 1.3).
- `tone` sets light and finish. `#editorial-mincho` and `#natural-warm` take warm, soft light and matte surfaces; `#dark-precision` takes low-key light with one source; `#sharp-grid` takes architectural lines and frontal compositions; `#clean-gothic` takes neutral daylight.

### 1.3 Decide the Subject and Medium from the Page's Claim

Do not pick the subject or the medium (real photography, 3D or CG, a generated space, typography, diagrams, coded HTML UI) from the industry tag. Read the copy core in part 5 of the brief, the brand to become in part 4 and what to take from the reference sites, then work out for yourself the material that shows this page's claim. Two pages in the same industry with different claims get different subjects and media.

Develop the idea in this order: from the offer, decide the stance to convey; widen it by association, including metaphors from culture, other industries and history; settle on a concrete scene and subject (what, where, at which moment); and finally divide the work between picture and words. Do not start drawing abstract lines or planes before the scene can be put into words.

The table below is not a shooting recipe per industry. It lists the stock clichés that appear when nothing is thought through, and prescribes no replacement subject.

| Tag | Stock clichés to avoid |
| --- | --- |
| `#physical-product` | Product floating on a white void, studio packshots only |
| `#hospitality-space` | Guests posing to the camera, wide-angle distortion of rooms |
| `#recruit` | Anyone looking into the lens, staged high-fives, group shots in a row |
| `#clinic-local` | Patients' faces, medical procedures, stethoscope close-ups |
| `#ai-saas`, `#btob` | People pointing at screens, glowing holograms, robots shaking hands |
| `#consulting-firm`, `#corporate` | Handshakes, chess pieces, arrows on charts |
| `#btoc` | Exaggerated smiles, thumbs up |

Do not use server racks, data center aisles, glowing circuit boards or streams of green characters on any `#ai-saas`, `#btob`, `#consulting-firm`, `#corporate` or `#brand-site` page, unless the page sells the data center business itself. For industries the table does not list, still avoid photos that could sit on any company's page (handshakes, group shots looking into the lens).

When a reference site serves as the model for visuals, do not judge it by its first screen alone; look through to the lower sections. Check the area photos and diagrams take there and how the presentation shifts from section to section (alternating edge bleeds, a staggered two-column pair, a call to action that hands over a printed catalog), and separate what to borrow from what to skip (`page-brief.md` section 2.1).

On brand, corporate, studio, hospitality and showcase pages, do not prepare only the hero image and leave chapter 2 onward to text or CLI boxes. Prepare images or diagrams for three to five lower spots too, such as works plates, service spreads and a call to action that hands over a catalog or report. Never present a generated atmospheric or symbolic image as a real client photo or as the result of a case.

When options compare a brand or corporate worldview, before lining up three safe landscapes of one world, consider at least once a collision of two different worlds: the brand's spirit, craft or physicality and its frontier or future domain together in one live-action frame (a craftsman striking an anvil in orbit, for example). Shoot it deadpan, check what each element tells the reader, and replace it when it is contrived—reject surreal literal collages that lack physical or narrative continuity (such as pasting a dry rock garden into low Earth orbit). The stronger the visual surprise, the quieter the words (silence, the company name or one plain line).

### 1.4 Four Visual Media, Domain Fidelity and Trademark Safety

Assign each visual slot deliberately across four distinct media rather than defaulting intangible tech, advisory or OSS chapters to dark metallic or stone still-life photographs three chapters in a row:

1. **Photography**: real supplied portraits or places, face-free hands on domain hardware, or tangible deliverables.
2. **Structural SVG / architecture diagram**: protocol flows, boundary topologies and system architecture plates built with token colors.
3. **Editorial illustration or deadpan studio graphic sculpture**: conceptual plates or tactile studio objects with dry editorial wit.
4. **Live coded UI window (`[data-ui-preview]`)**: real interactive command output, contract checks or working logs in HTML and CSS.

Keep every slot honest to the client's actual domain with four checks:

- **No sample-asset motif mimicry (cover-the-heading test)**: never imitate bundled showcase sample objects (machined aluminum lens barrels, wood joinery scale models, pottery, stone halls) for unrelated industries such as software advisory or SaaS. Cover the heading on each visual and verify that the medium and subject clearly belong to the client's domain.
- **No AI-generated stock businesspeople or meeting snapshots**: human faces are allowed only in real supplied portraits. Never generate generic businesspeople talking around a laptop in a conference room for intangible B2B services (workshops, technical advisory, engineering); express those chapters with structural diagrams, editorial illustrations, face-free hands on hardware or deadpan studio objects.
- **Specialist diagram vs. deadpan studio wit**: deep specialist technical domains (for example, `DID/VC` protocols) persuade technical buyers best with straight, authoritative architecture plates, whereas familiar B2B categories (security audit, ATS, anti-slop OSS) benefit from deadpan studio sculptures with sharp wit instead of cliché padlocks or generic dashboard cards.
- **Trademark safety for third-party tool services**: never render unauthorized official logos or wordmarks of third-party products inside generated visuals; evoke the ecosystem with brand-adjacent color accents, universal domain symbols (`>_`) and original form.

### 1.5 Interactive Coded SVG Figures

When a hero or lower chapter carries an interactive structural `<svg>` figure or choreography plate instead of a static illustration, engineer its pointer geometry and frame loop so it feels like a calibrated instrument:

- **Hit-test against static rest coordinates:** Compute pointer hover and selection against each node's untransformed rest bounding box or SVG coordinate math rather than CSS `:hover` on elements that translate or scale, eliminating hover-edge oscillation flicker.
- **Two distinct motion clocks:** Separate discrete state switches (`700ms cubic-bezier(0.32, 0.72, 0, 1)` for active node, tab or layer transitions) from continuous pointer tracking (a damped spring for subtle parallax or cursor-following indicators).
- **Single offscreen-sleeping `requestAnimationFrame` loop:** Drive continuous figure motion from one shared `requestAnimationFrame` loop per figure that pauses automatically via `IntersectionObserver` whenever the `<svg>` leaves the viewport, and snaps straight to rest coordinates without animation under `prefers-reduced-motion: reduce`.
- **Motion-strip verification:** Inspect multi-frame choreography (`X01`–`X09` and interactive SVG figures) across time slices with `node <skill-dir>/references/scripts/render-check.mjs <url-or-html> --motion-strip .lh-work/motion.png`.

## 2. Camera-Distance Rhythm

### 2.1 Alternate Wide, Macro and Medium

Change the camera distance from one image to the next so the page reads like an edited story.

- Wide (引き, 16:9): the whole place or scene, used for the hero or a full-width band.
- Macro (寄り, 1:1): texture, hands or one detail, used as a square inset.
- Medium scene (中景, 3:4 or 4:3): the object or person in context.

Do not place three medium shots of similar framing in a row. `V01` pairs a wide cut with a close-up at different heights, and `V06` mixes one large lead tile with two different companions.

### 2.2 Bundled Assets

The skill ships forty-six text-free photographs in `../assets/` (thirty PNG and sixteen JPEG). Reference them with relative paths and their exact `width` and `height`.

| File | Size | Ratio | Distance | Situation |
| --- | --- | --- | --- | --- |
| `d2c-hero-pour.png` | 1280x720 | 16:9 | Wide | Morning light, hot water poured over a dark Mino-ware dripper on oak, calm space on the left 40% |
| `d2c-detail-ceramic.png` | 800x800 | 1:1 | Macro | Dark handmade glaze with fine water droplets |
| `d2c-scene-morning.png` | 1200x900 | 4:3 | Medium | Wooden kitchen counter, ceramic cup, linen and coffee beans in window light |
| `cabin-hero-poster.png` | 1280x720 | 16:9 | Wide | Charred-cedar cabin in a misty forest at dawn, warm window glow, dark forest on the left third |
| `cabin-sauna-interior.png` | 1200x900 | 4:3 | Medium | Hinoki private sauna facing a mossy stream through frameless glass |
| `cabin-terrace-dusk.png` | 900x1200 | 3:4 | Medium | Deck lounge chair and lantern glow over twilight pines |
| `recruit-candid-discussion.png` | 1280x720 | 16:9 | Wide | Two robotics engineers talking over a laptop and whiteboard, not looking at the camera |
| `recruit-hands-prototype.png` | 1200x900 | 4:3 | Macro | Hands calibrating a sensor module on a clean workbench |
| `clinic-sunlit-waiting.png` | 1280x720 | 16:9 | Wide | Sunlit clinic waiting room with ash-wood seating and greenery |
| `cabin-stream-plunge.png` | 900x1200 | 3:4 | Medium | Clear mountain stream reached by the steps from the sauna deck |
| `cabin-hearth-dining.png` | 1200x900 | 4:3 | Macro | Hearth fire with highland vegetables and venison for dinner |
| `cabin-bedroom-morning.png` | 1280x720 | 16:9 | Wide | Linen bedroom with a large window facing the misty morning forest |
| `conf-hero-hall.png` | 1280x720 | 16:9 | Wide | Full conference main hall under stage lighting |
| `conf-foyer-expo.png` | 1280x720 | 16:9 | Medium | Hardware demos and conversations in the foyer exhibition |
| `conf-spk-*.png` (6 files) | 640x640 | 1:1 | Medium | Portraits of the six fictional speakers in `S02` and showcase 06 |
| `saas-warehouse-tablet.png` | 1280x720 | 16:9 | Wide | Sunlit logistics center, a team lead holding an industrial tablet between racks |
| `corp-timber-architecture.png` | 900x1200 | 3:4 | Medium | Cedar timber lattice meeting architectural concrete |
| `corp-boardroom-minimal.png` | 1280x720 | 16:9 | Wide | Minimal design studio with an oak table in sheer daylight |
| `recruit-studio-whiteboard.png` | 1280x720 | 16:9 | Wide | Three engineers and designers working around a birch studio table |
| `recruit-rooftop-portrait.png` | 900x1200 | 3:4 | Medium | Environmental portrait of an engineer on a sunlit office terrace |
| `clinic-consultation-room.png` | 1200x900 | 4:3 | Medium | Calm consultation room with an ash-wood desk and a stethoscope |
| `saas-tablet-hand-closeup.png` | 1200x900 | 4:3 | Macro | Over-the-shoulder close-up of a rugged tablet showing a temperature curve in a stainless cold-storage room |
| `saas-backoffice-team.png` | 1280x720 | 16:9 | Medium | Two office staff talking over a laptop at an oak desk in a sunlit glass office |
| `recruit-amr-robot-floor.png` | 1280x720 | 16:9 | Wide | Robotics lab floor, an engineer crouching beside a low AMR rover with a wired laptop |
| `recruit-pm-interview.png` | 900x1200 | 3:4 | Medium | Natural-light portrait of a robotics project manager in a concrete studio, lab benches out of focus |
| `bath.jpg` | 1122x1402 | 4:5 | Medium | Quiet coastal hinoki bath overlooking calm morning water |
| `clay.jpg` | 1122x1402 | 4:5 | Macro | Stoneware vessel rim showing iron glaze grains in raking light |
| `floor.jpg` | 1672x941 | 16:9 | Wide | Two engineers crouching on a warehouse floor beside an autonomous mobile robot |
| `hardware.jpg` | 1122x1402 | 4:5 | Macro | Close-up hands adjusting wheel drive bolts and wiring harness on a robot chassis |
| `inn.jpg` | 1672x941 | 16:9 | Wide | Seaside timber window framing quiet horizon light at dusk |
| `kiroku.jpg` | 1122x1402 | 4:5 | Medium | Cold-storage warehouse operator entering inspection checks on a tablet |
| `lab.jpg` | 1536x1024 | 3:2 | Medium | Robotics engineers talking around a prototype test bench in sunlit lab |
| `meal.jpg` | 1122x1402 | 4:5 | Macro | Seasonal coastal dinner plated on handmade stoneware |
| `tea.jpg` | 1536x1024 | 3:2 | Medium | Hand-thrown ceramic tea bowl on tatami overlooking a quiet sea |
| `wheel.jpg` | 1536x1024 | 3:2 | Medium | Potter shaping wet clay on a kick wheel in studio light |
| `monograph.jpg` | 1248x832 | 3:2 | Macro | Open hardcover architectural monograph on pale limestone in morning sunlight |
| `principal.jpg` | 864x1152 | 3:4 | Medium | Monochrome portrait of a director beside a sunlit concrete window |
| `observatory.jpg` | 1344x756 | 16:9 | Wide | Twilight basalt and glass research pavilion beside a still reflection pool |
| `orbit-anvil.jpg` | 1344x756 | 16:9 | Medium | Craftsman in an unmarked white EVA suit forging steel on an anvil in low Earth orbit |
| `titanium-hall.jpg` | 1248x832 | 3:2 | Wide | Faceted brushed-titanium and dark travertine lobby with linear light |
| `prototype.jpg` | 1248x832 | 3:2 | Macro | Machined aluminum optical module beside a hinoki wood structural scale model |

### 2.3 Spatial Masks

Each hero and spread crops its photo into a fixed shape. Decide the mask before choosing or generating the photo, and keep the subject inside the area the mask leaves visible.

| Mask | Parts | Photo to use | Keep clear |
| --- | --- | --- | --- |
| Full bleed with a corner vignette | `H04`, `H08`, `H11`, `H14`, `V08` | Wide 16:9, or a macro for `H11` | The corner or band where the type sits (35–45% of the width) |
| Inset frame (14px viewport inset, 18px corners) | `H04` | Wide 16:9 | The bottom-left corner for a two-line title |
| 50:50 edge split | `H02`, `T03` | Medium 3:4 at full height | Nothing; the type sits on the solid half |
| Diagonal `clip-path` window | `H06` | Wide 16:9 with the subject in the middle third | The cut corner opposite the copy |
| Circle with a text-path ring | `V07` | Macro 1:1, subject centered | The outer 12% under the ring |
| Curtain slit opening to full frame | `V02` | Wide or macro whose center works alone as a narrow strip | The center column |
| Square or 4:5 portrait | `S02`, `U06`, `H01` | Medium portrait, eyes in the upper third | The top edge above the head |
| Collage tiles of different sizes | `H05`, `V06`, `V10` | A mix of wide, macro and medium cuts | The center, where the statement or the lead tile sits |
| Product photo pins | `U01` | Wide 16:9 with three readable spots | The bottom strip under the image for the callout |
| Arch-topped portrait with an overlapping card | `H15` | Medium 4:5, the person in the lower two thirds | The bottom corner the record card overlaps |
| Floor-level full bleed under a tilted plate | `H16` | Wide 16:9 shot from knee height | The band the white label plate crosses |
| Taped snapshot tilted 2 to 3 degrees | `V11` | Macro 4:5 of hands at work | The top edge under the tape |
| Photo corner notched for a button | `A04` | Wide 16:9 with a calm bottom-right corner | The bottom-right 30% |
| Vertical place-and-time note outside the edge | `M04` | Medium 4:5 | Nothing inside the photo; the note sits outside |

Spend the shaped mask in the hero. Below the hero, keep photographs rectangular or in plain spreads, and use at most one of the shaped treatments `V11`, `A04` and `M04` on the page.

## 3. Leave Negative Space for Text

- When a headline sits on a photo, the side where the headline sits holds a calm area of 35–45% of the frame width: sky, wall, out-of-focus forest or table surface.
- The scrim darkens from the text side toward the subject. Text on the left uses `linear-gradient(90deg, …)` that is darkest at the left edge; text at the bottom uses a gradient that is darkest at the bottom. Set the gradient in `--lp-hero-scrim` inside the token block.
- Text on media uses `--lp-ink-on-media`. Check legibility over the brightest part of the calm area, not the average.
- When choosing or generating a photo, decide the text side first and state it in the prompt (section 6.2).
- In a `#sizzle-mood` or `#video-loop` hero, the photo or video is the message. Put only a place name and one heading on it (50 chars or fewer), no button, no price and no badge; booking and purchase go to the header and the section right below. Leave the frame open around the heading instead of filling it.
- A hero that puts no text copy on the film or photo, only the brand logo (`[data-brand-logo]`) and the pause control (`[data-video-toggle]`), gets no full-frame scrim. Check on the rendered screen that the logo and the control keep enough contrast with the background to read (`landing-rules.md` section 6.2).
- In a mood hero, do not lay a full-frame scrim over the photo. Use a low-opacity vignette that darkens only the corner where the heading sits, so the rest of the frame keeps its own light. The `H04` hero of showcase 05 draws `--lp-hero-scrim` at `opacity: 0.7` through a radial mask anchored at the bottom left (`radial-gradient(ellipse 58% 52% at 0% 100%, …)`).
- Do not put a `<figcaption>` or any explanation under a photo. A photo that needs a sentence to be understood is the wrong photo; choose another cut. If a label is unavoidable, keep it to 28 chars or fewer without `。` (checker rule `section-footnote-disclaimer`).

## 4. Match Color Temperature to the Token Set

| Token sets | Light |
| --- | --- |
| `editorial-mincho`, `sanu-earth`, `clinic-gentle` | Warm morning or dusk light, soft shadows, matte wood, linen and stone |
| `jp-saas-crisp`, `stripe-slate`, `corporate-navy`, `recruit-vivid` | Neutral daylight, clean whites, little color cast |
| `linear-obsidian`, `emerald-cloud` | Low-key, one directional source, deep shadows; no neon, no colored rim light |
| `architect-mono` | Monochrome or strongly desaturated, hard light and architectural lines |

A photo that fights the token set (a cool blue office on `sanu-earth`) looks pasted in. Replace it rather than color-correcting it with CSS filters.

## 5. Keep Text Out of Images

Do not bake text, logos, badges, ribbons, price tags, UI labels or watermarks into a raster image. All typography lives in HTML and CSS, so it stays selectable, translatable and on-token. This includes screenshots: rebuild product UI in HTML (`[data-ui-preview]`) instead of placing a picture of a screen.

Every image prompt contains the phrase "no text, no letters, no logos, no watermark".

When the old site or the supplied material has an official logo image (SVG, PNG, WebP) or designated portraits and product photos, use those files. Do not draw a new geometric mark in `<svg data-brand-logo>` or replace them with generated or bundled images. Draw a new inline `<svg data-brand-logo>` only for a fictional mock that has no official logo (`landing-rules.md` section 6.4). Repeat the logo inside a hero with no tagline only when it is a crisp vector or high-resolution emblem centered on purpose. When the official logo is a low-resolution horizontal PNG, place it once, in the header (`landing-rules.md` section 1.5).

## 6. Generating Images

### 6.1 When the Host Can Generate Images

If the host agent has a native image generation capability or an image-generator subagent in this session, generate text-free images with the subject and medium chosen in sections 1.3 and 1.4. Generate one image per slot in the page; do not generate a set and pick at random. When delegating to an image-generator subagent, throttle parallel calls to about two concurrent requests per batch to avoid 503 capacity errors. When the host agent has no image generator but a local image-capable CLI or tool is available in the same environment, hand it the prompt from section 6.2 and let it generate. Go to section 6.4 only when that is not possible either.

### 6.2 Prompt Template

Fill every line. Write the prompt in English or Japanese, whichever the capability handles better.

```text
Subject: <what is in the frame>
Situation: <place, time of day, what is happening>
Camera distance: <wide 16:9 | macro 1:1 | medium 3:4 or 4:3>
Lens feel: <35mm documentary | 50mm natural | 90mm macro>, shallow depth of field where it helps
Light: <direction> light, <warm morning | neutral daylight | low-key single source | monochrome>
Negative space: calm, uncluttered area on the <left | right | top | bottom> <35-45>% for a headline
People: <none | candid, side angle, not looking at the camera, no identifiable faces>
Style: <the medium chosen in section 1.3: real photograph | 3D render | generated spatial scene>, natural color
Exclusions: no text, no letters, no logos, no watermark, no UI, no badges
Aspect ratio: <16:9 | 1:1 | 3:4 | 4:3>
```

### 6.3 Save and Reference the Result

- Save generated images in the project's mock directory (for example `output/assets/` or `mocks/assets/`), named by page and slot, such as `kiroku-hero-warehouse.jpg`. When an image-generator subagent writes `.jpg` files into its artifact directory, copy them into `output/assets/` first and measure each file's actual pixel `width` and `height` before handing paths and dimensions to designers.
- Reference each image with its real pixel `width` and `height` and a descriptive Japanese `alt` that states what is in the frame.
- Open the image before placing it. Regenerate when it contains letters, an unauthorized third-party logo, stock meeting-room businesspeople, a distorted hand or a face looking into the lens.

### 6.4 Fallback Order When Generation Is Not Available

Use the first option that fits:

1. Reuse a bundled asset from `references/assets/` whose situation fits the page (section 2.2).
2. Ask the user for their own photographs, naming the situation and camera distance needed.
3. Change the `visual` tag to `#ui-diagram-led` or `#typography-led` and rebuild the hero with coded UI, an SVG diagram or large type.

Never fill the gap with placeholder image services or avatar generators.

## 7. Video

- Use a calm ambient loop of 6–12 seconds: steam, mist, light moving across a wall, water. The loop point is not noticeable.
- The `<video>` element carries `autoplay`, `muted`, `loop`, `playsinline` and a `poster` taken from the same scene, at the same ratio as the video.
- Place a visible pause button with `data-video-toggle` and an `aria-label` that switches between 「動画を一時停止」 and 「動画を再生」.
- Under `prefers-reduced-motion: reduce`, the script does not start the video and the poster stays.
- The video contains no text, logos or captions. Headlines sit in HTML over a scrim (section 3). When the client's official brand film itself opens on the logo (an official film that moves from a logo on black to a craftsman's hands), use that film as it is. Newly generated or mock footage still bakes in no text or logo; overlay them in HTML or SVG.
- For a calm `#sizzle-mood` or `#video-loop` loop whose video file was not supplied, ship the poster image and the markup, and state in the handoff that the video file is still needed.
- When a hero for a film renewal or a worldview has no supplied video file, do not draw only geometric lines, orbits, wave lines or a perspective grid on a dark background in `<canvas>` or `<svg>` code in place of the film. First put at the center a concrete still image (a generated image, a supplied photo or a tangible object) that tells each option's scene apart even with the motion and text stopped, and build it as a stand-in film stage (`H18` and the like) when needed. Keep the stand-in staging restrained, and do not force particles or zooms on every option as a fixed effect. Add a pause control such as `data-video-toggle`, and show a still state under `prefers-reduced-motion: reduce`.
- When a still holds the hero in place of a future production film, attach a non-display note of camera work and cuts for a 5-8 second film (`page-brief.md` section 2.4). When that planned shot uses an optical camera move from `video-humanizer` (`S14` 90-degree roll, `S10` aperture passthrough, `S11` macro pullback), bake its framing geometry into the Pass-1 still prompt up front (a dead-center vanishing point for `S14`, a centered foreground aperture frame for `S10`) so the approved hero composition does not have to be redrawn in Pass 2. To let readers compare several scenes, the scene-switching hero `H19` is also available.
- Use a pointer-reactive `<canvas>` or the like only when it shows the offer's mechanism or the experience of operating the real thing, never as line-art decoration. No neon purple and no meaningless particle swarms.

## 8. Pre-Flight Checklist

- [ ] The `visual` tag matches what is on the page, and the minimum in section 1.1 is met.
- [ ] The subject and medium come from the page's claim and avoid the clichés in section 1.3; nobody looks into the lens on `#recruit` pages, and no patient faces appear on `#clinic-local` pages.
- [ ] Supplied official logos and photos have not been replaced by a self-drawn SVG or other material.
- [ ] An official logo or a supporter's SVG logo does not keep colors made for the old site's background (`fill="white"` and the like) and blow out or sink into the new background.
- [ ] The hero is not geometric lines on a dark background drawn in place of a film; a still image of the scene sits at its center.
- [ ] Text stays inside the frames of each inline `<svg>` diagram, interactive `<svg>` figures hit-test against static rest coordinates on a single `IntersectionObserver`-gated `requestAnimationFrame` loop, and no label absent from the copy or raw URL path decoration appears.
- [ ] Visual slots are deliberately allocated across the four media (photography, structural SVG diagram, editorial illustration / deadpan studio sculpture, live coded UI) rather than repeating dark metallic or stone still-life photos three chapters in a row, and pass the cover-the-heading domain test without mimicking bundled sample motifs (aluminum lens barrels, wood joinery models, pottery, stone halls).
- [ ] No AI-generated businesspeople around a laptop in a conference room appear (human faces come only from real supplied portraits), and no unauthorized third-party official logos appear in generated visuals.
- [ ] On a brand, corporate, studio or hospitality page, three to five spots below the hero also hold images or diagrams, and no generated atmospheric or symbolic image poses as a real client photo or case result.
- [ ] A one-line English hero heading does not restate what the picture shows as a metaphor and has no Japanese translation subtitle.
- [ ] A low-resolution horizontal logo is not placed twice, in the header and the hero.
- [ ] Consecutive photos change camera distance; there are no three similar medium shots in a row.
- [ ] Each photo fits its part's mask in section 2.3 and keeps the subject inside the visible area.
- [ ] Every photo with a headline on it has 35–45% calm area on the text side and a scrim that darkens from that side.
- [ ] A hero with no text copy, only the logo and a pause control on the media, keeps both legible without a full-frame scrim.
- [ ] A mood hero carries 50 chars or fewer, no button and only a low-opacity corner vignette.
- [ ] No photo has a `<figcaption>` or an explanation under it.
- [ ] Light and color temperature match the token set in section 4.
- [ ] No image contains text, letters, logos, badges, UI or watermarks (except a client's official film that opens on its logo).
- [ ] Every `<img>` has real `width`, `height` and a descriptive Japanese `alt`.
- [ ] Bundled assets are referenced by `../assets/<file>` with the sizes from section 2.2.
- [ ] No placeholder image service or avatar generator is used anywhere.
- [ ] The video, if any, is muted, loops in 6–12 seconds, has a same-scene poster and a `data-video-toggle` pause button, and stays still under reduced motion.
