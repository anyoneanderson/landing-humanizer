# landing-humanizer

English | [日本語](README.ja.md) | [Live Catalog (GitHub Pages)](https://anyoneanderson.github.io/landing-humanizer/)

An agent skill for designing, building, auditing, and porting Japanese landing pages, corporate sites, brand sites, event pages, and recruitment pages without AI slop — working across Claude Code, Codex CLI, Google Antigravity (`agy`), and Cursor.

## Highlights

- **101 Measured Parts + 9 Complete Showcases + 10 Token Sets**: Heroes (`H01`–`H20`), visual spreads (`V01`–`V16`), editorial typography (`T01`–`T11`), product proof (`U01`–`U15`), schedules & lists (`S01`–`S09`), headers, CTAs & footers (`C01`–`C11`), accents (`A01`–`A06`, `M01`–`M04`), and interactive choreography (`X01`–`X09`), all driven by 54 shared `--lp-*` CSS custom properties.
- **Four Execution Modes (`full` / `subpage` / `polish` / `audit`)**:
  - `full`: Production brief (`BRIEF.md`) + interactive review board (`BRIEF.review.html`), multi-role subagent division (Web Director, Copywriter, 3 parallel Designer options A/B/C, Video Creator), and Stage-2 porting to Next.js / Astro / React.
  - `subpage`: Lower-page builder that locks to an established site's `:root` `--lp-*` tokens and shared chrome while composing chapters from the 101 catalog parts.
  - `polish` / `audit`: In-place de-slopping and diagnosis for live URLs (`snapshot-url.mjs`) and existing `.tsx` / `.astro` / `.module.css` routes.
- **Static + Real-Browser Verification (`FAIL 0`)**:
  - `landing-humanizer-check.mjs`: 34-rule static checker for HTML, `.tsx` / `.jsx` / `.astro` / `.vue` Tailwind components, and `.module.css` stylesheets (supporting `--follow-imports`).
  - `render-check.mjs`: Headless Chromium checks at `1440×900` and `390×844` (horizontal overflow, white-on-light SVG logo contrast, 10-Tab `:focus-visible`, mobile tap targets, `--contact-sheet`, and `--motion-strip`).
  - `wiring-check.mjs`: Preserves links, form fields (`register()`), and `data-testid` hooks across redesigns and framework ports.

## Installation

```bash
npx skills add anyoneanderson/landing-humanizer -g -y
```

Companion skills in the **humanizer** series:
- `dashboard-humanizer`: `npx skills add anyoneanderson/dashboard-humanizer -g -y`
- `video-humanizer`: `npx skills add anyoneanderson/video-humanizer -g -y`
- `ja-humanizer` / `copywriting-humanizer`: `npx skills add anyoneanderson/agent-skills -g -y`

## License

MIT
