# AGENTS.md

Guidance for AI coding agents (Claude Code, Codex CLI, Antigravity `agy`, and others) that edit this repository.

## What This Repository Is

`landing-humanizer` is an agent skill (also packaged as a Claude Code plugin) for building single-file HTML mocks of Japanese and English landing pages, brand sites, service sites, and recruitment pages that read as human-designed production sites on the first try.

Every page mock is selected and composed through a **5-axis hashtag taxonomy** (`purpose`, `domain`, `visual`, `motion`, `tone`), starts from **1 of 10 page archetypes**, slots in **section & motion blocks from a catalog of 22**, applies **1 of 10 measured token sets**, follows **art-directed photography & video recipes** (generating real text-free photography via the host agent's native image generator when available), and passes `landing-humanizer-check.mjs` with **FAIL 0** before presentation.

## Layout

| Path | Contents |
| --- | --- |
| `skills/landing-humanizer/SKILL.md` | The skill entry point read by the agent |
| `skills/landing-humanizer/references/catalog.json` | Machine-readable 5-axis hashtag metadata for all archetypes, blocks, and token sets |
| `skills/landing-humanizer/references/*.md` / `*.ja.md` | Page brief (BRIEF.md workflow), landing rules, art-direction recipes, and parts index in English and Japanese |
| `skills/landing-humanizer/references/tokens/*.css` | 10 measured token sets; every set defines the exact same CSS custom properties |
| `skills/landing-humanizer/references/archetypes/*.html` | Tier 1: 10 full-page landing archetypes (`01`–`10`) with 5-axis hashtag metadata |
| `skills/landing-humanizer/references/assets/*` | Art-directed sample photography & poster assets referenced by photo/video archetypes |
| `skills/landing-humanizer/references/blocks/*.html` | Tier 2: 22 section & interactive motion blocks (`L01`–`L22`) |
| `skills/landing-humanizer/references/scripts/landing-humanizer-check.mjs` | Static anti-slop checker (Node.js standard library only) |
| `skills/landing-humanizer/references/scripts/tests/run_tests.sh` | Contract tests for tokens, catalog hashtags, archetypes, blocks, and checker rules |
| `scripts/check-skill-line-budget.sh`, `scripts/check_skill_quality.sh` | Repository-level checks for `SKILL.md` |
| `scripts/build-pages.mjs` | Builds the static GitHub Pages interactive catalog (with 5-axis hashtag filter + 10-token switcher) into `_site/` |
| `scripts/build-readme-images.mjs` | Renders `docs/images/*.png` with headless Chrome |
| `.claude-plugin/` | Claude Code plugin and marketplace manifests |

## Rules for Changes

- Bilingual parity: every `references/<name>.md` has a `references/<name>.ja.md` with matching structure and the same number of Markdown headings.
- `SKILL.md` stays under 500 lines, uses English headings with a `## Language Rules` section, and keeps `# landing-humanizer — <short description>`.
- No hardcoded hex colors in archetypes or blocks outside `/* TOKENS:BEGIN … */` to `/* TOKENS:END */` (except `<svg data-brand-logo>`). Use `--lp-*` and `--brand-*` custom properties so any token swap restyles the entire page cleanly.
- Never bake text, badges, ribbons, or UI labels into raster images. Photography assets must contain zero embedded text; all typography, badges, scrims, and hairlines live in HTML/CSS.
- Every archetype and block catalog file must pass `landing-humanizer-check.mjs` with `FAIL 0 / WARN 0` across all 10 token sets.
- Do not hardcode specific MCP server names or vendor-specific image tool names in `SKILL.md` or `references/*.md`; describe capabilities generically.
- Sample copy uses realistic fictional Japanese companies and products (never real client names or cliché placeholders like `山田太郎` / `サンプル株式会社`).
- Keep the checker and build scripts on the Node.js standard library (zero npm dependencies).

## Commands

```bash
# Contract tests
bash skills/landing-humanizer/references/scripts/tests/run_tests.sh

# SKILL.md budget and quality
bash scripts/check-skill-line-budget.sh
bash scripts/check_skill_quality.sh skills/landing-humanizer/SKILL.md

# Check one landing page mock
node skills/landing-humanizer/references/scripts/landing-humanizer-check.mjs path/to/landing.html

# Build static catalog into _site/
node scripts/build-pages.mjs
```
