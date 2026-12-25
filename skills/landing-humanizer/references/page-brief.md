# Page Brief: Lock the Script in `BRIEF.md` Before Any Markup

This reference is what the agent follows in Step 1 of `SKILL.md`, before it picks a token set, a hero or a single part, and when it hands the script to a copywriter and a designer.
Section 1 says why the script comes first, section 2 how to read the material, ask only the gaps, fill the rest as a director, get the plan approved and pick one of three design options on the review board HTML, section 3 gives the `BRIEF.md` template, section 4 the rules for turning the script into HTML, and section 5 how the director, the copywriter (`copywriting-humanizer`) and the designer split the work.

## 1. Why the Script Comes Before the HTML

A landing page, service site, brand site or recruitment page is the order in which a reader becomes convinced, from opening the page to pressing the primary action. That order is the editorial script. The parts are only how each step of it is shown.

When the agent starts from hashtags and the parts index without a script, it fills a 9-part puzzle: it stuffs case studies into a room-spec gallery, shows customer voices twice, and covers a development process with an architecture band of type. Every one of those choices passes the part-level rules and still reads as a generated page.

- The user never names part IDs (`H16`, `V09`) or token sets. The 101 parts and 10 token sets are the agent's internal dictionary of forms and anti-slop limits.
- When the repository holds a `PRODUCT.md` (the standing record of the business, its readers, its positioning and the evidence at hand), read it as the reference for facts. Carry over objective facts such as patents, careers, measured figures and confidentiality limits, and never invent a setting that conflicts with them. Policies that overlap with this renewal's request, such as the old tagline, worldview, colors or calls to action, give way to the new request (section 2.1). Write only the strategy and chapters of this one page into `BRIEF.md`.
- The sources of truth are the Markdown files `PRODUCT.md` (standing facts) and `BRIEF.md` (this plan). The review board HTML shown to the user (`<name>.review.html`) is rebuilt from them with `build-brief-review.mjs` every time; never edit that HTML by hand (section 2.4).
- Save `BRIEF.md` beside the output HTML, or at the path the user names.

## 2. Read, Ask Only the Gaps, Then Fill as Director

### 2.1 Read Everything at Hand Before Asking

Read every source before the first question: `PRODUCT.md`, any planning `.md`, sales material or interview notes the user passed, the URL of the site being renewed, and any reference sites the user named by URL or by brand ("like Apple's site").

- **Old site URL**: take only facts that can be cited (year founded, business lines, clients, history, figures already published). Do not carry over its look, colors or layout. When two sources disagree on a year or a figure, record both in section 6 of `BRIEF.md` instead of choosing one.
- **Existing `PRODUCT.md` in a renewal**: treat it like the old site URL. Carry over only objective facts such as patents, careers, measured figures and confidentiality limits, and let the new request override policies that overlap with it, such as the old tagline, worldview, colors and calls to action ("free 60-minute consultation"). Confirm any conflict with the user, and do not pass a `PRODUCT.md` that still holds the old policies to `--product` as it is; add `--product-facts-only` so the board's fact panel shows only its business, credential and constraint facts.
- **Reference sites**: when a browser or a page-fetch tool is available in the session, open the real page and record more than its colors: what the first screen shows, the ratio of space to information, whether photos, screens or type carry the page, and where the primary action sits. Do not stop at one 1440x900 first-screen capture: scroll from top to bottom and capture the lower sections too, unless the user scoped the site to its hero. In the lower sections, record the area visuals take against text, how the rhythm shifts from section to section (alternating edge bleeds, then a staggered two-column pair, then a call to action built on a printed catalog, for example), how the header logo behaves (placed once in the header, or revealed on scroll), and what to borrow and what to skip. Record apart whether the user means to borrow the look (colors, space, type) or the way the brand stands (how it presents its business or work, how it earns trust or gets asked for by name). When capturing a reference site with a `<video>` hero in a headless browser, launch installed Chrome (`channel: "chrome"`) where available so H.264 video frames do not capture black. Without such a tool, work from what the user said about the site and mark the entry `[Proposed]`.
- **Choosing references**: the director draws on reference sites, and on a UI catalog when one is connected, from each chapter's purpose, in this order: the chapter's purpose, which visual expression helps the reader judge, the actual screens and motion seen in the built-in parts, reference sites and UI catalogs, what to adopt and why it changes for this company, and whether to use an existing part, a modified one or a `Custom` section. Designer subagents do no outside search; they receive only the structural notes and screenshots their own option needs.
- **Depth of each reference**: record it as "search only" (titles and descriptions), "composition checked" (a still preview seen) or "motion checked" (actually played or operated). Do not require a source for every chapter; add only the references actually adopted, briefly, at the end of an option's intent or the director's recommendation on the board (`#2 | reference link | the large-and-small composition, changed to one main case and two supporting ones`). Sum up unconnected, unread and rejected references in one phrase, and do not add motion to a scene that suits stillness just because the reference moves.

### 2.2 Ask Only What Changes the Result

Do not send a blank twenty-question form. Ask one round with AskUserQuestion, three or four questions at most, and only about items the material does not settle. Give every question options written for the user's industry plus `"Choose for me" / "おまかせ"`, which lets the agent write a proposal.

Ask in this priority order and skip any item the material already answers:

1. **Reader, arrival temperature and offer.** Who arrives and from where: comparing vendors from a search ad, interested after an article or social post, or searching the company by name after a referral. What actually happens after pressing the primary action (the real sales conversation or procedure that follows), with no duration, perk or delivery date the material does not state, and what lighter secondary path serves readers who are not ready yet.
2. **The strength, its mechanism and the last-minute hesitation.** What the reader would do instead (renew, handle it internally or wait), what would change their mind and what makes that possible. The one worry that stops a reader right before applying ("it looks expensive", "our floor staff will not use it", "they will turn us away without a spec"). When the material at hand (`PRODUCT.md`, the old site) does not show what the customer pays for (what is entrusted to whom, and for what outcome) and the answer would change the pitch, confirm that too within this same round.
3. **Evidence, disclosure and page depth.** Which figures, client names and cases may appear (one client's floor before and after), how to show prices (stated, a range, or not public), and how deep the page goes: a short brand page or teaser of four or five sections, or a full page of seven to ten or more sections that convinces readers who are comparing.
4. **Atmosphere and the three axes.** How this brand addresses this reader; companies or brands to learn from, in any industry, and what draws the user to each: the look (colors, space, type), or how they present their business or work and earn trust or get asked for by name; expressions to avoid; and where the page sits on three axes. **Density**: space and atmosphere, or comparison material, screens and figures. **Lead**: the faces and warmth of the people, or the composure of a product, a building or a mechanism. **Energy**: a venture's bold, high-jump layout, or calm and weight. When the material or earlier answers already cover this, do not ask again; ask in this round only about gaps that would change the page structure.

On a page that carries a brand (`#brand-site`, `#corporate`), keep apart the reason a buyer chooses the company in a deal (strengths of function and team), what the brand believes and where its name or activity comes from (spirit and symbol; delivery means, implementation speed or client benefits do not belong in Brand Belief), and the air and sense of era the first glance should give. When the material does not show the origin or belief, ask it in the first question round, before asking for reference URLs.

Add no question for the impression the reader should leave with or for the visual-vs-verbal division. The director decides both from the material and the answers above (arrival temperature, what is entrusted to whom, the evidence and page depth, the reference brands and the axes) and writes them into `BRIEF.md`.

### 2.3 Fill the Vague Parts and Pass the Agreement Gate

Write `BRIEF.md` with a marker on every item:

- `[Confirmed]`: settled by the user or the material, with its source written as `[Confirmed: PRODUCT.md]` or `(Source: old site)` so it never blends into the claim itself (`PRODUCT.md`, old site, user direction, answer to question 2).
- `[Proposed]`: left to the agent or left vague. Write a concrete proposal as the production director would, not a blank or "to be decided".
- `[Synthetic: replace with real data before launch]`: a provisional company name, figure or quote placed only to build a new mock. List every one in section 3 of `BRIEF.md`.

Statements from interviews, a verification repository or casual conversation are not cleared for the page by a `[Confirmed]` marker alone. Sort them on these planes:

- **Certainty**: a checked fact (`[Confirmed]`) or a guess.
- **What may be published**: hiding a company name does not make a predecessor's evaluation, internal history or non-public procurement terms publishable, nor does leaving a narrow domain noun (`公文書`, a distinct municipal form name) that still identifies an anonymized client; generalize it to the technical layer (`閉域ローカルLLMと組織文書RAG`). Never write literal forbidden words, confidential client names or internal codenames inside `BRIEF.md` section 5 or inside `BRIEF.board.json` constraint or avoid fields (`brand.avoid`, `story[].must`, `decisions`), because `build-brief-review.mjs` renders those fields onto `BRIEF.review.html`; phrase every restriction generically by category instead ("no client-identifying municipal form names"). When the user approves listing pre-release first-party deliverables (upcoming OSS or skills), record their exact pre-release badge and what text comes off at release in section 3, and lock that user-approved scope in section 5 so a copywriter's trimming note does not collapse them. Raw information heard only for verification goes into neither section 5 of `BRIEF.md` nor the review board; the disclosure line in section 3 names only the kind of information kept for verification, never its content.
- **Value on this page**: lead with it, restate it in a more dignified general form as a side detail, leave it to a lower page, or drop it.

When a verification repository or the material contradicts a premise of the request (the request says rebuild, but it is actually a new launch, for example), do not pick one side: write both in section 6 of `BRIEF.md` and in `decisions` of `BRIEF.board.json`.

When `PRODUCT.md` for a real company says that figures or voices not at hand must not be made, write no fictional result figures or customer quotes. Build the page from the mechanism, the team setup and published facts.

When marking items, keep to these rules:

- Do not paste the user's casual chat phrases or metaphors ("change course", "show the real thing") into `[Confirmed]` copy. Translate them into what the reader does and can decide, and when the fact holds, cite the original remark as the source of the `[Confirmed]` item.
- A `[Proposed]` or open item from sections 1 to 4 keeps its marker when copied into the section 5 table or a diagram; it is never promoted to `[Confirmed]`.
- Do not mix the working vocabulary of one client's case (its form names or process names) into the explanation of the service as a whole.

### 2.4 Approve the Plan and Pick One of Three Designs on the Review Board HTML

Do not hand the user the raw `BRIEF.md`. Every check with the user happens on the review board HTML (`<name>.review.html`), one page that follows the project from plan to finished page. The board has four steps, "01 Plan", "02 Story", "03 Design choice" and "04 Final check", and the same file is rebuilt at each step.

```bash
node <skill-dir>/references/scripts/build-brief-review.mjs --brief BRIEF.md [--product PRODUCT.md] \
  [--digest BRIEF.board.json] [--stage plan|design|final] \
  [--option A:<direction>:<intent>:preview-a.html]... [--final-mock index.html] [--prev-review <the returned file>]
```

The board never pastes the script text. It summarizes it as a one-sentence core value, short cards, before-and-after pairs of the change for the customer, the position to reach with the density, lead and energy axes, screenshots of the reference sites, the decisions still needed, and a story map of each chapter's question and answer; the full source text is folded away. The director writes that summary into `BRIEF.board.json` beside `BRIEF.md` in the shape below (any omitted key falls back to the first sentence in `BRIEF.md`). Part IDs, token set names, local paths and non-public sections of `PRODUCT.md` never appear on the board. The user adds notes per block and returns a change request or an approval as a JSON or Markdown file.

```json
{
  "pitch": "One sentence: whose problem this page solves and with what offer",
  "snapshot": [{ "label": "Primary reader", "summary": "Short summary", "kinds": ["confirmed"] }],
  "shifts": [{ "before": "Frustration today", "after": "Change with this offer" }],
  "brand": {
    "current": "Recognition and arrival today", "target": "Position to reach", "tone": "Voice",
    "avoid": ["Expressions to avoid"],
    "axes": {
      "density": { "pos": 1, "text": "0=space/worldview .. 4=comparison/numbers" },
      "lead": { "pos": 3, "text": "0=people/warmth .. 4=product/building/mechanism" },
      "energy": { "pos": 3, "text": "0=bold/high-jump .. 4=calm/weight" }
    },
    "references": [{ "name": "Reference", "url": "https://example.com", "image": "ref-1.png", "borrow": "What to take", "adapt": "What not to copy" }]
  },
  "decisions": [{ "id": "dec-1", "topic": "Open decision (set [] when all items are settled)", "impactOptions": ["Option A and its page impact", "Option B and its page impact"] }],
  "flow": { "nodes": ["Arrival", "Page role", "Next action"], "pages": [{ "name": "Page", "role": "Role", "inflow": "Arrival", "next": "Next" }] },
  "storyIntro": "Short narrative from arrival to conviction",
  "story": [{ "n": 1, "role": "Chapter role", "question": "Reader question", "answer": "One-line answer", "draftHeading": "Draft heading", "must": ["Must-keep rule"], "open": ["To confirm"] }],
  "design": { "comparisonMode": "design", "recommendation": "Recommended option and why", "videoPlan": { "duration": "6s", "summary": "Cuts and camera work for a 5-8s production film (not displayed)", "storyboardSrc": "storyboard.html" }, "sharedCopySummary": "Shared copy note", "options": [{ "id": "A", "title": "Direction", "intent": "Intent", "src": "preview-a.html", "adoptedReferences": ["#2 | reference link | what was adopted and what changed"] }] },
  "final": { "selectedOption": "A", "summary": "Reflection summary", "src": "index.html" },
  "errata": ["A factual correction found after approval"]
}
```

When the user brings up issues on a related page during the interview, keep each build to one self-contained HTML file per page: map all pages and transitions in `flow.pages`, focus on the primary page first, and add a `decisions` item with `impactOptions` so the user can choose whether to stop at the primary page or build the companion page HTML next.

Production runs in six steps.

1. Plan approval (first check): the director reads `PRODUCT.md`, the material and the reference sites, and attaches a screenshot of each reference's first screen when a browser is available. It asks only the three or four missing questions and writes `BRIEF.md`. Section 5 names no part ID yet; it holds each chapter's purpose, question, primary point and must-keep conditions. The director adds `BRIEF.board.json`, builds the board with `--stage plan` and gets 01 and 02 approved at once. No design option or screen wireframe is made at this step.
2. Shared copy: after approval, a copywriter subagent without history (`copywriting-humanizer`) writes the copy for every chapter. The director checks that each primary point survives and that no price or contract term absent from the material is promised, and fixes the copy all options will share.
3. Three options: from the offer, the readers and the position to reach, the director sets three directions that differ in a meaningful way, as options A, B and C, designed for this project rather than reused templates, and within the material at hand and the confirmed facts. It starts one Designer Mode session without history per option, all at the same time, and gives each only the approved script, the fixed copy, the material, the call-to-action and price conditions, the list of file paths for the official logo and real material supplied or collected, and its own direction (part and token assignment included). Never drop the official logo path from the handover. No session sees the other options. Each builds only the header (optional), the hero and chapter 2, runs `landing-humanizer-check.mjs --partial-preview` until FAIL 0 and returns. It changes no copy and starts no other session.
4. Design choice (second check): when any Pass-1 option proposes a video hero (in either `design` or `concept` comparison), generate the zero-credit moving storyboard (`build-video-storyboard.mjs`) right at this `design` comparison stage and link it via `videoPlan.storyboardSrc` in `BRIEF.board.json` so the reviewer sees actual motion and camera timing before picking an option (do not postpone the storyboard until after option selection). The director rebuilds the board with `--stage design` and the three option files. The user compares A, B and C at the same width and position, desktop (1440px) and phone (390px), and exports the chosen option (or a request for new directions), the elements to keep and the changes.
5. Full build: the director resumes the designer session that built the chosen option and has it build the remaining chapters from the shared copy, keeping the approved hero and chapter 2. When the host cannot resume a session, it hands the chosen HTML, the material, the handling of type, space and photos, the reason for the choice and the requested changes to a new Designer Mode session. On a brand, corporate, studio or hospitality page, it does not stop at the hero image: it also prepares images or diagrams for three to five lower spots, such as works plates, service spreads and a call to action that hands over a catalog or report (`art-direction.md` section 1.3). The final check is the normal `landing-humanizer-check.mjs` without `--partial-preview`, until FAIL 0.
6. Inspection and final check: the director checks the plan, the copy and the handling of open items at 1440px and 390px (section 5.1) and runs the Independent Adversarial Evaluator (`references/adversarial-evaluator.md`) against native `1:1` `--slices-dir` PNG slices until `VERDICT: PASS`, then rebuilds the board with `--stage final` and the finished page for the final check.

Choose how the three options compare for each project and record it in `design.comparisonMode` of `BRIEF.board.json` (or `--comparison-mode`):

- For a project whose worldview and angle are already settled, or an acquisition landing page, use the design comparison (`design`): as in the steps above, lock the shared copy for every chapter, then build the header, hero and chapter 2 of each option.
- For a project that is still looking for the brand's worldview or the hero's angle, use the concept comparison (`concept`). Without adding human approval gates, replace steps 2, 3 and 5 with two passes:
  - Setting the options: in a brand or corporate comparison, excluding direct-response acquisition pages, do not line up three safe landscapes of a single world. The director explores internally, at least once, a deadpan collision of two different worlds: the brand's spirit, craft or physicality and its frontier or future domain together in one live-action frame. Check what each element tells the reader and replace it when it is contrived. The stronger the visual surprise, the quieter the words (silence, the company name or one plain line). When a hero stands in for a future production film, add a non-display note of camera work and cuts for a 5-8 second film, write it in `videoPlan` of `BRIEF.board.json`, section 6 of `BRIEF.md` and the step 5 handover, and generate the zero-credit moving storyboard (`build-video-storyboard.mjs`) linked in `videoPlan.storyboardSrc` for the Pass-1 `--stage design` board before option selection.
  - First pass (three options): the director sets each option's concrete scene (what, where, at which moment, and what the reader should feel) and how chapter 2 is shown, and hands them to the copywriter at once. The copywriter returns per-option draft copy for chapters 1 and 2 (including words inside diagrams; a zero-character option is allowed when the conditions permit) and a non-display material memo labeled `素材メモ（非掲載）` for chapters 3 onward (facts to keep, disclosure scope and required conditions only). The memo fixes no character boxes such as "four items of 60 characters". The draft copy is split into one file per option (`COPY-pass1-A.md`, `COPY-pass1-B.md`, `COPY-pass1-C.md`) holding only the shared rules and that option's chapter 1 and 2 copy and diagram words, and each designer receives only its own. Cross-option editorial notes and the memo for chapters 3 onward stay with the director, and no designer sees another option. Align the exact figure in a diagram (`970件`) with the rounded figure in prose (`約1,000件`; never `1,000件超` for 970), including the aggregation definition, in the first pass. Each designer builds chapters 1 and 2 from its own scene's still image, composition and draft copy. The director critiques the rendered screens at 1440px and 390px, controls included, has them fixed when needed, and then presents them on the board with the recommended option, the reason and the adopted references.
  - Second pass (finishing every chapter after the choice): when the user picks an option, its designer tells the director briefly what chapters 3 onward leave to diagrams, area-contrast blocks or live artifact windows and every slot where words are needed, always including UI control `aria-label`s (such as pause toggles) and meaningful image `alt` descriptions. The director hands that slot list and a factual one-line summary of each entry point or linked Issue/service to the copywriter, who finishes the display copy, diagram labels and accessible names for chapters 3 onward while keeping fixed user-decided inclusion scope intact, and the chosen designer builds every chapter. A diagram and the list right under it never make the reader read the same content twice, and no diagram label absent from the copy or raw URL path decoration such as `/contact` is added.

When approval or a choice arrives by word of mouth, sync the board with `--plan-approved` (treat the current plan revision as approved) or `--selected-option <A|B|C>` (treat that option as chosen). When a factual error turns up after approval, do not rewrite the approved plan fields; add the correction to `errata` in `BRIEF.board.json`. Adding `design`, `final`, `errata` or `videoPlan` never changes the plan approval mark (`planRev`).

- When a change request comes back, the director applies the notes to `BRIEF.md` (to `PRODUCT.md` for standing facts, to `BRIEF.board.json` for the summary) and rebuilds the board with `--prev-review <the returned file>`. The earlier notes stay beside their blocks as notes on the older revision. Changing a source or the step changes the revision id (`rev-`), so an approval of an earlier revision never carries over to the new one.
- Approval of the plan and story happens once, on the board; do not ask for a second approval of the `BRIEF.md` text and the HTML. The copy and the options come from the `BRIEF.md` of the approved revision. When moving to `--stage design`, leave the approved `BRIEF.md` and the plan fields of `BRIEF.board.json` unchanged so `planRev` and the approved badge hold; pass the approved file via `--prev-review` (which carries `decisionChoices` onto the board) and state the chosen `decisionChoices` in the handovers to the copywriter and designers.
- When an approved `BRIEF.md` is handed over, skip the plan check and start from step 2. When the user asks for one mock from an approved script whose design direction is already decided, build no options; one Designer Mode session builds every chapter.
- When the user said from the start to build without questions ("build it to the end without asking"), skip the questions, the waits and the three options, and build one option to the end. Still write `BRIEF.md` with its `[Proposed]` entries and the board, and list the board path and the `[Proposed]` and `[Synthetic]` entries in the final message.
- Where Node.js is unavailable, show `BRIEF.md` itself, wait for approval or corrections, and show the three option files side by side.

## 3. The `BRIEF.md` Template

Copy the template below. It holds only the six parts that shape the page. Budget, schedule, DNS and notification addresses belong to project management, not to the brief.

```markdown
# BRIEF: <page name>

Output: <path of the HTML file>
Sources read: <PRODUCT.md, files, old site URL, reference URLs>

## 1. Reader, arrival temperature and offer
- Primary reader and the situation just before opening the page:
- Arrival path and temperature (search ad / article or social / referral or name search):
- Impression the reader should leave with (not literal headline copy on screen, but what the whole page makes them feel):
- Primary action and the real conversation or procedure that follows (no duration or perk the material lacks):
- Secondary action and its concrete offer:

## 2. Strength, mechanism and last-minute hesitation
- What the customer pays for (what is entrusted to whom, and for what outcome):
- Current alternative and why this reader would choose the offer (if relevant):
- The mechanism or team setup that makes it true:
- One client's floor before and after:
- Hesitations right before applying (2-3) and where the page answers each:

## 3. Facts, evidence and disclosure
- Figures allowed on the page and their sources:
- Clients and cases allowed on the page:
- Price display (stated / range / not public):
- Official logo and real photos at hand, with file paths:
- Page depth, and what the page deliberately leaves out:
- Externally publishable scope vs. verification-only background kept off the page:
- Pre-release first-party deliverables allowed on the page (notation and text removed at release):
- Synthetic items list, or scope where no invented figures are allowed:

## 4. Atmosphere, benchmarks and the three axes
- Brand to become, and today's recognition and arrival (reuse section 1; facts `[Confirmed]`, guesses `[Proposed]`):
- Why buyers choose the company in a deal, what the brand believes and where its name or activity comes from, and the air and sense of era for the first glance (kept apart):
- First impression, reader takeaway, and visual-vs-verbal division (let film, photo or logo speak, pair navigation headings with real works, or answer immediately with copy and numbers):
- Old site URL and the facts carried over:
- Reference companies or brands and what to take from each (the look, or how they present work and earn trust):
- What not to copy as is, and how to adapt it to this company's different footing (recognition, whether photos alone show the work):
- Voice for this reader, an approved example if available, and expressions to avoid:
- Density (space and atmosphere <-> comparison and figures):
- Lead (people and warmth <-> product, building or mechanism):
- Energy (bold, high jump <-> calm and weight):
- Opening intro, scroll choreography and film plan (none / opening shutter `X01` / blur-dissolve calligraphy hero `X02` / dual-video stage `X09`, plus 1-2 lower-chapter turns or Living Stills `X03`–`X08` and `video-humanizer` `S01`–`S14`):
- Token set, `--brand-*` overrides and hero composition:

## 5. Conviction ladder and section script
### Site role and flow
- Arrival -> role of this page -> next step (a single landing page has only this line):
- For several pages only, one line per page (page name, role, arrival, next step):

### Reader psychology and page story
<who arrives with what experience and expectation, in what order their questions are answered, and what they can decide at the end, written as prose>

### Chapters
| # | Role of the chapter | Question or hesitation it resolves | Concrete content and the core of the copy | Presentation and frame limits (parts are chosen with the design options) |
| --- | --- | --- | --- | --- |
| 1 | | | | |

## 6. Open items and conflicts between sources
- 
- Conflicts between verification material and the premise of the request (rebuild or new launch, for example):
- Production film note (only when a stand-in still holds the hero; cuts and camera work for 5-8 seconds, not displayed):
```

Section 4 sets where the brand wants to stand against where it stands now. Write who the company wants to be recognized as, and who actually arrives today, reusing section 1: whether readers already search the name, or mostly meet the company for the first time through published articles, search or referrals. Do not settle recognition or traffic by guesswork; mark facts `[Confirmed]` and hypotheses `[Proposed]`. For each reference, write what to borrow (the look, or a way of building trust such as letting readers meet the people through their work) and what not to copy as is because the footing differs. A reference trusted on its name alone can show less than a company readers do not know yet, and a product whose work shows in photos is presented differently from an intangible or technical service that readers can judge only through published output or changes in real projects. In the visual-vs-verbal item, write whether the impression from section 1 comes from film, photos or the logo, from navigation headings and real works, or from copy and numbers (section 4.2).

In section 5, write the site role and flow before the table. For a site of several pages, list each page's role, arrival and next step on one line each as a sitemap (`- Top: shows the company as a whole / name search and referrals / Service details`). For a single landing page, build no page hierarchy; write only the one line of arrival, this page's role and next step. Then write the reader psychology as prose: who arrives with what experience and expectation, in what order their questions are answered, and what they can decide at the end. Order the chapters by that story.

Fill the section 5 table in the order the reader's conviction moves forward, one step per row, from the first screen to the primary action. In the fourth column, write the facts the reader takes away as `Primary point: ...`, add `Support: ...` when there are supporting facts, and add `Fixed wording: ...` only when a line must not change. Write `Draft heading: ...` when the board's story map should show a heading; a draft heading is a provisional line the copywriter may rewrite, kept apart from `Fixed wording`. Put anything still to be checked under `To confirm: ...`. A script written before these labels, with facts only, stays valid. This column sorts the facts to convey; it does not tell the copywriter to pack the whole description into one large heading (`h2`). The last column names no part ID yet; it gives a one-line description of how the section is shown, its length limits and whether body prose is allowed, and the small frames available beside the heading, such as short items, comparison pairs or steps ("heading + four short step items, no body paragraph"), so the copywriter does not have to push every explanation into the `h2` (section 5.2). Parts and token sets are assigned per design direction when the three options are built (section 2.4).

The last column also gives each chapter's copy role as `Copy role: No tagline`, `Copy role: Navigation heading` or `Copy role: Persuasive heading`. A script that writes it in the fourth column is read as well. An older script without it chooses by the chapter's purpose. Section 5.2 defines each role.

On a page that carries a company's or person's brand, the opening depends on its copy role. When copy states the opening claim (`Persuasive heading`), do not list services in the primary point of chapter 1; narrow it to the one reason or stance for asking this company or person, and let chapter 2 show what the judgment rests on and how it is made. Even with three axes of judgment, do not ask for all of them in the heading; place them in the items and proof that support it. When film, photos or the logo carry the first impression (`No tagline`), do not force a tagline into the opening; the following chapters show who can be asked for what through `Navigation heading` chapters with concrete work and facts.

When building the chapter table, do not size chapters by how long a story was or the order in which cases came up in the interview. Close the material once, state what the reader should judge on this page, and select only publishable material that changes that judgment. Ask of each chapter which of the reader's questions would stay unanswered without it, and cut a chapter that has no answer. Do not write an abstract chapter that merely announces in advance the impression the reader would take from another chapter (the founder's profile or the cases), such as "Our philosophy". When the copywriter returns a non-display note proposing to merge, omit or reduce a chapter to zero characters, compare it with the alternatives and adjust the chapters before locking them.

After filling the table, read it from the top and test each pair of neighbors: does the next chapter answer the question the reader most wants answered right after finishing the previous one, the hero's claim above all? When a chapter leaves that question hanging and an unrelated menu, list or figure highlight sits in between, reorder the chapters.

## 4. Rules for Turning the Script into HTML

### 4.1 The Script Leads; the Catalog Follows

Do not add chapters to use more parts, and never repeat a role (a case gallery and, further down, a separate customer-voice section). The page is as long as the script is deep: four to six sections for a short teaser or an event, seven to eleven for the main page of a SaaS product, a development studio or a recruitment campaign.

No chapter order is shared by every page. The order comes from the nature of the product and the chain of questions its reader asks.

- A product sold as a change from the usual way of working, such as a development studio that shows working software every week so the client can change direction with the market instead of a fixed-price waterfall contract, makes the reader ask how it differs from what they do now the moment they read the hero's claim. Answer that right below the hero, then show the concrete workflow, results and voices, the time and contract steps to start, the price and the application.
- An everyday tool whose use is obvious at a glance, such as a ride-hailing app called with one swipe, needs no long comparison with the old way and no onboarding steps. Show the main function and what the reader gains, then where it works and how to start.
- Spaces, crafts, events and recruitment pages follow the order in which a reader in front of that product would naturally check things.

Let the purpose sorted in section 4, the path from today's arriving reader to someone who accepts the brand the company aims to be and asks for the work, shape the chapter order and what each chapter shows. When people lead a chapter, tie each face and profile to the concrete work that person does and to evidence of how they work, such as published output or changes in a project; a face and a career summary alone prove nothing. This does not add a people or case chapter to every page. Keep each chapter's level of detail in its place: the first screen sticks to either the whole value or the first impression according to the page's purpose (section 4.2), the middle chapters show the concrete work and its grounds, and the chapters right before applying focus on the one step to take instead of returning to detailed specifications.

Decide the hero copy (including the choice to place none) and the visual or spatial staging from the same planning intent. Do not lay down a background that merely looks right for the industry; let the visual staging show the structure or change that the opening claim describes. How to choose the subject and medium is in `art-direction.md` section 1.3. Develop the visual in this order: the offer, the stance to convey, associations including metaphors from culture, other industries and history, a concrete scene and subject (what, where, at which moment), then the division between picture and words. When a hero for a film renewal or a worldview has no video file yet, do not draw only geometric lines, orbits, wave lines or a perspective grid on a dark background with `<canvas>` or `<svg>` in place of the film. Put a still image at the center (a generated image, a supplied photo or a tangible object) that tells each option's scene apart even with the motion and text stopped, and build it as a stand-in film stage (`H18`, or `H19` that switches scenes, and the like) when needed. Carry the lower-section observations of the references (section 2.1), the area visuals take against text and how the rhythm shifts between sections, into the chapter plan as well.

Derive the chapter order and presentation from the reader psychology written at the top of section 5. Filling the table or picking parts before writing that story lets the parts decide the order. Share the story with both the copywriter and the designer, and in the inspection check that the reader's questions are answered in that order.

### 4.2 Let the Page's Purpose and Arrival Decide the Visual-vs-Verbal Division

The division between visuals and copy follows the purpose and arrival path of the page, not a fixed label or the industry of the company. One company divides it differently on its corporate top page and on a service site that collects sign-ups, or on a brand top page and a guarantee landing page. World, people or works, experience, problem solving and acquisition are working guides, not types; one page may mix them chapter by chapter.

The table pairs real pages in one industry that divide the work the opposite way. The observation columns hold only what the screen shows; read the last column as an editorial hypothesis, never as proof of the makers' intent or of how readers behave.

| Industry | Film, photos or the logo speak (observed) | Copy and numbers answer at once (observed) | Hypothesis |
| --- | --- | --- | --- |
| Gym | [FLUX CONDITIONINGS](https://www.flux-conditionings.com/): a photo of a person resting by a window and a centered logo; the `h1` is `FLUX` alone and there is no button; lower chapters use navigation headings such as `コンセプト` and `施設案内` | [RIZAP guarantee page](https://www.rizap.jp/lp/guarantee-251101/d): before-and-after photos, badges for the member count and a 30-day full refund guarantee, and an `h1` that states the change | Adding a guarantee or a member count to the first would likely thin the impression its quiet photo builds. Removing the numbers and the guarantee from the second would leave comparing readers looking for a reason to apply |
| Metal craft and cookware | [SUSgallery](https://www.susgallery.jp/): the film opens on a thin white logo on black and moves to a craftsman polishing; no tagline and no button; `Products` shows photos and product names only, and the logo appears in both the header and the film | [Vermicular](https://www.vermicular.jp/): a looping film of the pot, one short line 「手料理と、生きよう。」 and an `ONLINE SHOP` link; repair and support are explained further down | Text laid over the first film would likely cut into the time spent on the craftsman's hands. The second's line is a persuasive heading paired with film that states a stance, without a benefit or a number |
| Food and confectionery | [Toraya](https://www.toraya-group.co.jp/): a photo of one slice of yokan and its wrapping, no opening tagline; lower chapters use navigation headings such as `お知らせ` and `季節のおすすめ` | [PostCoffee](https://postcoffee.co/): an `h1` that names the online shop, with the first trial set and the subscription path at the top | A first-order discount badge would likely break the standing the first builds with the product photo. The second shows first-time readers how to make their first choice before anything else |
| Apparel | [AURALEE](https://auralee.jp/): look photos split in halves, with only the `WOMEN` and `MEN` signs | [FABRIC TOKYO](https://fabric-tokyo.com/): film, a heading saying a made-to-measure order is easy, and a path to choose a style | The first keeps words to signs so the clothes are read. Without its heading, readers new to made-to-measure would struggle to find the entry of the second |
| Architecture | [Schemata Architects](https://schemata.jp/), [SUPPOSE DESIGN OFFICE](https://suppose.jp/): the office name and menu, and `WORKS` with completion photos and project names only; no sales tagline | [Freedom Architects](https://freedom.co.jp/): the cumulative number of houses built, free events, and paths to search by price range or area | In the first, the photos of the works carry the reason to ask for the office by name. The second hands owners comparing firms an entry through numbers and price first |
| B2B SaaS (one company, two purposes) | [SmartHR corporate site](https://smarthr.co.jp/): one mission sentence in open space and no trial button; lower chapters `ミッション`, `サービス` and `採用情報` | [SmartHR service site](https://smarthr.jp/): a heading on the benefit of adopting it, two buttons `資料ダウンロード` and `無料トライアル`, the number of registered companies and product screens | One company divides the work the opposite way on a page for knowing the company and a page for comparing the product. The division belongs to the page's purpose, not to the company |
| Lodging | [Benesse House](https://benesse-artsite.jp/stay/benessehouse/): the `h1` is 「宿泊する」 alone, followed by photos of rooms and the Seto Inland Sea and navigation headings | [Dormy Hotels](https://dormy-hotels.com/): a vacancy search bar across the opening, a photo of an open-air bath and a short tagline | The first builds the impression of the stay with navigation headings and photos. The second hands readers who arrive with dates and party size the search at once |
| Recruitment | [Ryohin Keikaku careers](https://careers.muji.com/jp/): an entrance that shows a stance in one line, 「世界で、成長に挑戦する。」 | [SmartHR careers](https://recruit.smarthr.co.jp/): right under the stance line, the problems the company works on and its `Company Deck` | Both open with one stance line. The difference is how much material for judgment follows right after it |

### 4.3 Choose the Hero by Arrival Temperature, Main Material and Energy

The hashtags in the hero table are common pairings, not industry limits.

- A development studio or a SaaS company that shows its floor or its engineers with a venture's energy may use `H16` (floor-level photo with a tilted plate), `H08` (full-bleed people photo with bottom stencil type), `H01` or `H05`, even though their example tags say `#recruit` or `#brand-site`.
- Readers arriving cold from a search ad to compare vendors do not get a quiet hero without a button (`H02`, `H04`, `H11`).

### 4.4 Build a Custom Section Instead of Forcing a Part

Do not stuff three case studies into the room-spec gallery `V09`, and do not reduce a screen-by-screen agreement process to type on the architecture band `T04`. When a chapter of the script has no fitting part among the 101 (a weekly prototype review cycle, a diagram of contract types and team setup, several workflows of one SaaS product), build that chapter's own `<section>` with `--lp-*` and `--brand-*` variables and under the 34 rules: no equal three-card grids, no hard-coded colors or raw `font-family` bypassing `--lp-font-*`, no caption paragraphs added under headings. Put `data-part` only on sections adopted from the catalog, and keep at least 2 adopted `[data-part]` blocks on a full page (`>= 1` on `--partial-preview`) so working blocks and page shell never drift into a 0-part scratch build.

For the hero and the chapters that decide the reader's judgment in the middle, consider a `Custom` section built from reference sites or forms specific to the offer from the start, not only parts (a page may also open on the work or the subject itself without a hero). For recurring working blocks such as pricing, FAQ, comparison, job lists, photo spreads and area-contrast blocks, start from a part's skeleton, because writing them from scratch tends to produce a bland centered heading, caption and card row. Their proportions and elements may change for the project. After a major rework, remove `data-part` and treat the section as `Custom`; always remove it when the rework adds sentences to a heading-only part (section 4.5).

### 4.5 Add No Caption Paragraph a Part's Original Lacks

`T01`–`T11`, `A01`–`A05`, `C04`, `C05`, `C07`–`C11`, `V12`–`V16`, `U14`, `U15`, `S09` and `X01`–`X09` stand on a heading, a visual or a form alone. When adopting one of them, add no explanatory `<p>` under its `<h2>` or `<h3>`. Put the meaning into the heading's own words, or show it as a diagram, a comparison or an FAQ in a separate chapter. The checker fails a `<p>` added inside these parts as `eyebrow-heading-caption-sandwich`.

## 5. Three-Role Workflow with `copywriting-humanizer`

### 5.1 Who Does What, and No Re-Delegation Loop

Three roles build the page, each with its own context, so the session that picked the parts does not also write the copy, and the session that wrote the copy does not bend the layout around it.

- **Web director**: the main session, running this skill in its default role. It reads the material, interviews, writes `BRIEF.md` and gets it approved on the review board HTML (sections 2 and 3), starts the two subagents below, inspects the rendered page and presents the result. When an approved `BRIEF.md` is handed over, it reuses it without a new interview.
- **Copywriter**: a new subagent that inherits no conversation history and writes the chapter copy with `copywriting-humanizer`. It does not question the user; missing facts and doubts about the chapters go back to the director only.
- **Web designer**: a new subagent without history that runs this skill in Designer Mode. For the three options, one session per option starts at the same time; after the choice, the session of the chosen option resumes and builds every chapter (section 2.4). It prepares the visuals, builds the single HTML file and runs the checker until FAIL 0, then returns the path and the result to the director.
- **Video creator (optional media role)**: when `video-humanizer` is installed and a chapter benefits from Hero Cinema (`S02`, `S04`, `S07`–`S14`, such as contrail-to-logo crystallization or a dual-video arrival hero `X09`) or an inline Living Still (`S01`, `S03`, `S05`, `S06` `<img>` replacements in `V13` / `C07` / `X07`), run a two-pass handover: in Pass 1 (0 video credits, right at the `--stage design` comparison before the user picks an option), build the playable HTML moving storyboard (`build-video-storyboard.mjs`) linked in `videoPlan.storyboardSrc` + concept stills for custom heroes, or the style's `demo.mp4` + keyframe still + 1-line motion delta for Living Stills; in Pass 2 (after approval), generate via Kling's official remote connector (`https://kling.ai/mcp`) or `Veo 3.1`, verify the 12-frame contact sheet, and deliver the Web MP4(s) and `poster.jpg` to the chosen designer.
- **Independent Adversarial Evaluator (Role 4, `references/adversarial-evaluator.md`)**: a context-isolated, read-only, zero-code verifier subagent that receives **zero** builder history or excuses — only native `1:1` viewport slice PNGs from `render-check.mjs --slices-dir` (`1440×900` desktop and `390×844` mobile, never `--contact-sheet` alone), the route tier contract (`site-unified` vs `standalone-lp`), and the 15-Point Anti-Slop and Subtraction Rubric — and gates final visual acceptance (`VERDICT: PASS` | `VERDICT: REJECT`) before `--stage final` presentation or framework porting.

Designer Mode never interviews the user and never starts a copywriter or another designer subagent, even where `SKILL.md` says to delegate. This rule prevents a re-delegation loop in which each designer starts another one.

After the designer returns, the director reads the checker result and, when a browser is available, opens the page at 1440px and 390px and scrolls to the bottom first (and scrolls any review-board preview `<iframe>` into the viewport before shooting it so images inside off-screen frames load) before checking:

- horizontal scroll, broken layout, 390px full-bleed heroes filling the first mobile viewport without leaking the next section at the bottom edge, and 390px card, section and Contact CTAs stretching to `width: 100%; min-height: 48px` (icon buttons `>= 44px`);
- on a page built for comparison or acquisition, whether the first screen shows what the customer pays for and why to choose this offer, and whether the reasons to choose in section 2 survive a scan of headings and labels;
- on a page led by the brand, its world, people or works, the first impression on the rendered screen, including whether a logo or control placed over film or a photo without a scrim keeps enough contrast with the background to read;
- whether a reader arriving the expected way can tell, across the whole page, what concrete work they can ask for and from whom, and why to ask this person or company (evidence of how they work);
- whether the reader's questions are answered in the order of the reader psychology in section 5;
- whether price and eligibility conditions are visible;
- whether a provisional price or an unconfirmed condition reads as a confirmed fact;
- whether a supplied or collected official logo or photo has been replaced by a self-drawn SVG or other material;
- whether a heading breaks in the middle of a word at phone width;
- whether any large heading (`h2`, `h3`) or comparison or step item reads like a long explanatory paragraph;
- whether a supplied official logo or a supporter's SVG logo keeps colors made for the old site's dark or light background (`fill="white"` and the like) and blows out or sinks into a light or dark section (apply `filter: brightness(0)` or a dark token fill on light sections so white-fill SVGs stay legible);
- whether text overflows the frames (`<rect>` and the like) of an inline `<svg>` diagram, whether labels absent from the confirmed copy or raw URL path decoration such as `/contact` appear, and whether the diagram and the list under it make the reader read the same steps twice;
- whether, scrolling below the hero, the same ruled lists or text boxes keep repeating while the brand's visual highlights (scene visuals, area-contrast bento, live artifact windows, proportional contrast, light-dark turns) are missing;
- whether each service entry point, work description and pre-release deliverable matches the factual summary in the source Issues or material;
- whether the controls work.

Layout problems go back to the designer and wording problems to the copywriter, each for the affected chapter only. A heading or item that has grown into a paragraph goes back to the copywriter with its chapter `#`; when the chapter has no small frame to hold the detail, it goes to the designer. When rewording cannot close a gap because material is missing or a chapter is absent from the structure, the director takes it back instead of returning it to the copywriter and rebuilds from `BRIEF.md`, asking the user when needed. The page and `BRIEF.md` are presented only after these checks hold.

### 5.2 Passing Copy and Frame Limits Through Section 5 of `BRIEF.md`

The handover adds no column to the table and no required file. Use existing answers or approved examples. If a choice matters and remains open, fold it into the same interview. Keep assumptions about competitors and tone under `[Proposed]`. A visual reference does not set the voice. Do not infer rank, name a rival in the copy or claim superiority from a planning assumption.

- In the column "Concrete content and the core of the copy", write the facts the reader takes away: `Primary point: ...` for what the chapter must get across, `Support: ...` for supporting facts when there are any, and `Fixed wording: ...` only when a line must stay word for word. A row without these labels still counts as plain facts. The column sorts the facts; it is not a sentence to paste whole into the `h2`.
- `Draft heading: ...` is a provisional line for aligning on the board; the copywriter may rewrite it. Only `Fixed wording` stays word for word.
- `[Proposed]` and open items copied from sections 1 to 4 keep their markers in section 5. The copywriter does not turn a marked item into a definite claim in the copy and returns it as a note instead.
- In the column "Presentation and frame limits" (or the fourth column), give each chapter one of three copy roles.
  - `Copy role: No tagline`: no selling heading and no explanatory paragraph; film, photos, space and the logo speak (a logo and a craftsman's film at the opening, a product list of photos and names only). Keep the product names, work titles, control names (such as pausing the video), required conditions and accessible names (`alt`, `aria-label`) that were specified.
  - `Copy role: Navigation heading`: a plain heading such as 「代表者紹介」, 「支援事例」, `Products`, `WORKS`, `Service`, `Open Source`, 「コンセプト」 or 「料金と契約条件」 (`T09`–`T11` on brand and corporate pages), with no selling line, no heading that compresses several axes and no introductory `<p>` above the items. The facts in the body, the photos and the real work create the impression.
  - `Copy role: Persuasive heading`: on an acquisition page or a chapter of comparison or problem solving, a heading that answers at once whose work changes and how. A short brand or stance line paired with film or space (「手料理と、生きよう。」 or a one-sentence company mission) also belongs here. On a Japanese brand, corporate or studio hero, the company's self-definition or what it changes may stand as one English line of three to seven words, with no Japanese translation subtitle (`landing-rules.md` section 1.1). No chapter is required to carry a benefit or a number.
- The blank of a `No tagline` chapter is deliberate. Neither the copywriter nor the designer fills it with words.
- When a copy role contradicts `Fixed wording`, delete neither; return only that chapter `#` to the director. When visuals or proof are too thin for `No tagline` or `Navigation heading` to work, do not plug the gap with an unfounded tagline; return it to the director as well.
- Guidance sections such as the team, the process, the price or the contact desk get plain headings, not coined compressed phrases ("Price and contract terms", "How a consultation works").
- In the column "Presentation and frame limits", or in the handover message, add the frame limits of that chapter, such as "no body text", "up to four one-line items" or "65 chars or fewer besides UI text", and the small frames beside the heading that can carry the detail, such as "heading + two short contrast items, no body paragraph" or "heading + four short step items, no body paragraph".
- Share the intent of sections 4 and 5 with both subagents, the reader psychology of section 5 included. The copywriter uses it to choose which evidence to cite and how concrete the wording should be; the designer uses it to decide which of the people, the actual work and the evidence leads visually, and in what priority.
- The copywriter keeps the meaning of every `[Confirmed]` fact and every fixed wording verbatim and chooses the angle. For each chapter `#` it returns the page copy: the heading, the items or body, the button labels, or an explicit "no body text". Editorial notes, deletion proposals and unconfirmed points come back separately from the page copy.
- When those notes report a jump in the chapter order or structure, the director fixes the order in section 5 of `BRIEF.md` before handing anything to the designer.
- `COPY.md` (approved lines and preferences) is optional input. Neither `COPY.md` nor an extra user approval of the copy is required.
- A price or eligibility condition that misleads when missing (「手配料0円、運賃と迎車料金は別」) stays in the same visible range as the figure, such as an open one-line item or the unit field of the price block, not only inside a closed FAQ. When it does not fit the chosen part, the designer widens the frame with another part or a `Custom` section instead of cutting the condition. When the length itself must change, the designer returns that chapter `#` to the director instead of cutting it.
- The designer places the copy as given: no `<p>` in a chapter marked "no body text" and no reworded headings. Production directions inside the copy, such as `キャッチなし（ロゴと映像のみ）`, `本文なし`, `No tagline (...)`, `素材メモ（非掲載）`, `演出メモ` / `Direction note:` or file names such as `COPY-pass1-A`, mark what is not displayed; never put them in the HTML text, an image `alt` or an `aria-label`. Place only the brand name, work titles, product names and control names that were specified. Add no diagram label or raw URL path absent from the copy.
- In the design comparison, the three design options share one copy, copy roles included. In the concept comparison, only chapters 1 and 2 carry per-option draft copy, and chapters 3 onward are finished after the choice (section 2.4).

### 5.3 Missing Upstream Material and Hosts That Cannot Delegate

- With `PRODUCT.md` but no `BRIEF.md`, the director writes `BRIEF.md` from it and asks only about what it leaves open. With an approved `BRIEF.md`, the director reuses it. With neither, the director runs sections 2 and 3 in full.
- When Designer Mode receives an unapproved `BRIEF.md` or no chapter copy, it writes no copy of its own and returns the request to the director, naming what is missing.
- When subagents are available but `copywriting-humanizer` is not installed, the director writes the chapter copy from `BRIEF.md` and `landing-rules.md` in the per-chapter form of section 5.2, and still hands the markup to a Designer Mode subagent without history.
- Fallback when the host cannot start subagents: the director writes the chapter copy in the same session, following `copywriting-humanizer` if it is installed and the previous item if not. It builds the three options one after another in the same session, changing only the direction, then builds out the chosen one, checks and inspects the page alone. The final message says in one line that the roles ran in one session.
- When subagents and `copywriting-humanizer` are both available, always split the three roles.
