// Contract tests for the landing-humanizer skill, run by run_tests.sh in one Node.js process.
//
//   1. Token sets: 10 files, each wrapping exactly the 54 canonical custom properties
//      in /* TOKENS:BEGIN <id> */ ... /* TOKENS:END */.
//   2. catalog.json (landing-humanizer/catalog@2): the hashtag axes equal the checker's
//      vocabulary; the 8 part files, 94 parts and 9 showcases match the fixed contract
//      (file, categoryId, defaultToken, part IDs, hashtags), and the 46 assets (PNG and JPEG)
//      exist with the width and height that catalog.json records.
//   3. Checker rules: every one of the 34 rules fires on a synthetic fixture (FAIL or WARN),
//      exemptions and clean fixtures give FAIL 0 / WARN 0, --allow waives, CLI exit codes,
//      BRIEF.md markers and memos left on the page FAIL and as-of notes WARN, a <canvas> hero counts,
//      and the three copy roles pass: a logo-only hero without a scrim, plain navigation headings, and an
//      acquisition page whose long Japanese h1 still needs phrase wrapping; production directions in text,
//      alt or aria-label FAIL. Round 8 ceiling release: a page may define its own hex palette as custom
//      properties, a 3-stop UI demonstration @keyframes may travel further, light prose overruns and 〜初 WARN,
//      a <div class="hero"> counts as the hero, and three ruled text-list sections in a row FAIL.
//   4. Pages: every present parts catalog and showcase passes FAIL 0 / WARN 0 under all
//      10 token sets (parts catalogs with --catalog-part), inlines its default token set,
//      carries the contract lh-hashtags and marks every part with [data-part="<ID>"].
//      When no page exists yet, the matrix is skipped with a warning; once any page
//      exists, every listed page is required. REQUIRE_PAGES=1 requires them from the start.
//      ONLY_PAGES="03-editorial-type,04-product-and-proof" checks only those pages (file
//      names without .html; a showcase may also be named by its id such as 05) and skips the rest.
//   5. Documentation: English/Japanese heading parity (landing-rules, art-direction, parts-index,
//      page-brief), the parts index lists every part, and SKILL.md names every token set,
//      part file, showcase and rule ID and points to page-brief.md and BRIEF.md; SKILL.md and
//      page-brief name copywriting-humanizer, forbid Designer Mode re-delegation and give the fallback.
//      Round 8: PRODUCT.md facts versus renewal policies, the sorting of interview material, the design and
//      concept comparisons with two passes, reference depth, Custom heroes and the dropped ceilings.
//   8. Review board: build-brief-review.mjs turns BRIEF.md (and PRODUCT.md, BRIEF.board.json) into a
//      self-contained four-step board (plan, story, design choice, final) with summaries instead of
//      pasted text and no wireframe, keeps local paths, part IDs, token names and non-public PRODUCT.md
//      sections out, shows design options A/B/C, exports the chosen option, reads older scripts, and
//      resets an approval when --prev-review names an older revision or stage. Section 3 also covers
//      the checker's --partial-preview for design option mocks. Round 8: old and new synthetic-line headings,
//      negated values not counted, option paths resolved beside the brief, --plan-approved,
//      --selected-option, --comparison-mode concept with a recommendation and adopted references.
//      Round 9: errata and the video cut plan on the board, planRev unchanged by design, final, errata and
//      videoPlan, --product-facts-only, eager reference thumbnails.
//
// Usage: node run_tests.mjs   (normally through run_tests.sh)

import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TESTS_DIR = dirname(fileURLToPath(import.meta.url));
const REFS = resolve(TESTS_DIR, '../..');
const SKILL_DIR = resolve(REFS, '..');
const CHECKER = join(REFS, 'scripts/landing-humanizer-check.mjs');
const WIRING_SCRIPT = join(REFS, 'scripts/wiring-check.mjs');
const RENDER_SCRIPT = join(REFS, 'scripts/render-check.mjs');
const SNAPSHOT_SCRIPT = join(REFS, 'scripts/snapshot-url.mjs');
const { checkHtml, checkComponent, checkStylesheet, summarize, HASHTAG_AXES, RULES } = await import(CHECKER);

const REQUIRE_PAGES = process.env.REQUIRE_PAGES === '1';
const ONLY_PAGES = (process.env.ONLY_PAGES || '').split(',').map((x) => x.trim()).filter(Boolean);
const CANONICAL_PROPS = `--lp-font-display --lp-font-sans --lp-font-mono --lp-text-xs --lp-text-sm --lp-text-base
--lp-text-lg --lp-text-xl --lp-text-2xl --lp-text-3xl --lp-text-hero --lp-leading-display --lp-leading-heading
--lp-leading-body --lp-tracking-display --lp-tracking-body --lp-weight-display --lp-bg --lp-bg-alt --lp-surface
--lp-surface-elevated --lp-hero-scrim --lp-glass-bg --lp-ink --lp-ink-secondary --lp-ink-muted --lp-ink-on-accent
--lp-ink-on-media --lp-border --lp-border-strong --lp-hairline --brand-accent --brand-accent-hover
--brand-accent-subtle --brand-secondary --lp-ok --lp-ok-subtle --lp-warn --lp-warn-subtle --lp-badge-bg
--lp-focus-ring --lp-container --lp-section-py --lp-grid-gap --lp-radius-sm --lp-radius-md --lp-radius-lg
--lp-radius-pill --lp-shadow-sm --lp-shadow-elevated --lp-ease-ui --lp-ease-reveal --lp-dur-ui --lp-dur-reveal`.split(/\s+/);
const ASSETS = ['cabin-bedroom-morning.png', 'cabin-hearth-dining.png', 'cabin-hero-poster.png', 'cabin-sauna-interior.png',
  'cabin-stream-plunge.png', 'cabin-terrace-dusk.png', 'clinic-consultation-room.png', 'clinic-sunlit-waiting.png',
  'conf-foyer-expo.png', 'conf-hero-hall.png', 'conf-spk-hasegawa.png', 'conf-spk-lund.png', 'conf-spk-miyashita.png',
  'conf-spk-murase.png', 'conf-spk-onodera.png', 'conf-spk-raman.png', 'corp-boardroom-minimal.png',
  'corp-timber-architecture.png', 'd2c-detail-ceramic.png', 'd2c-hero-pour.png', 'd2c-scene-morning.png',
  'recruit-amr-robot-floor.png', 'recruit-candid-discussion.png', 'recruit-hands-prototype.png',
  'recruit-pm-interview.png', 'recruit-rooftop-portrait.png', 'recruit-studio-whiteboard.png',
  'saas-backoffice-team.png', 'saas-tablet-hand-closeup.png', 'saas-warehouse-tablet.png',
  'bath.jpg', 'clay.jpg', 'floor.jpg', 'hardware.jpg', 'inn.jpg', 'kiroku.jpg', 'lab.jpg', 'meal.jpg', 'tea.jpg', 'wheel.jpg',
  'monograph.jpg', 'observatory.jpg', 'orbit-anvil.jpg', 'principal.jpg', 'prototype.jpg', 'titanium-hall.jpg'];
const range = (prefix, n) => Array.from({ length: n }, (_, i) => `${prefix}${String(i + 1).padStart(2, '0')}`);
// The fixed contract between catalog.json and the pages (v4 merge contract, section 2).
const PART_FILES = [
  ['parts/01-heroes.html', 'heroes', 'jp-saas-crisp', range('H', 20), '#lp #brand-site #photo-heavy #immersive-hero #high-jump'],
  ['parts/02-visual-spreads.html', 'visual-spreads', 'sanu-earth', range('V', 16), '#brand-site #photo-heavy #sizzle-mood #scroll-choreography #natural-warm'],
  ['parts/03-editorial-type.html', 'editorial-type', 'architect-mono', range('T', 11), '#corporate #brand-site #typography-led #scroll-choreography #sharp-grid'],
  ['parts/04-product-and-proof.html', 'product-and-proof', 'stripe-slate', range('U', 15), '#lp #service-site #btob #ai-saas #ui-diagram-led #interactive-ui #clean-gothic'],
  ['parts/05-schedules-and-lists.html', 'schedules-and-lists', 'corporate-navy', range('S', 9), '#service-site #event-campaign #recruit #clinic-local #subtle-motion #clean-gothic'],
  ['parts/06-conversion-and-shell.html', 'conversion-and-shell', 'jp-saas-crisp', range('C', 11), '#lp #ec-d2c #hospitality-space #interactive-ui #clean-gothic'],
  ['parts/07-cta-and-marks.html', 'cta-and-marks', 'jp-saas-crisp', [...range('A', 6), ...range('M', 4)], '#lp #brand-site #event-campaign #subtle-motion #high-jump'],
  ['parts/08-choreography.html', 'choreography', 'linear-obsidian', range('X', 9), '#brand-site #service-site #btob #photo-heavy #video-loop #scroll-choreography #immersive-hero #dark-precision'],
];
const SHOWCASES = [
  ['01', 'showcases/01-saas-kiroku.html', 'jp-saas-crisp', 'C06 H15 A02 M03 U09 C03 C05', '#lp #btob #ai-saas #ui-diagram-led #interactive-ui #clean-gothic'],
  ['02', 'showcases/02-tech-split-architecture.html', 'linear-obsidian', 'C06 H02 T01 V04 U02 U05 T04 C04', '#service-site #corporate #btob #ai-saas #consulting-firm #photo-heavy #interactive-ui #dark-precision #sharp-grid'],
  ['03', 'showcases/03-recruit-aoba.html', 'recruit-vivid', 'C06 H16 V11 T05 U06 S08 A03', '#recruit #btob #physical-product #photo-heavy #interactive-ui #high-jump'],
  ['04', 'showcases/04-craft-vertical-editorial.html', 'editorial-mincho', 'C06 H11 V02 V01 V07 C02', '#brand-site #ec-d2c #btoc #physical-product #sizzle-mood #scroll-choreography #editorial-mincho'],
  ['05', 'showcases/05-hospitality-retreat.html', 'sanu-earth', 'C06 H04 C01 V02 V01 V09 S05', '#brand-site #btoc #hospitality-space #video-loop #immersive-hero #natural-warm'],
  ['06', 'showcases/06-conference-event.html', 'architect-mono', 'C06 H14 S02 S01 V01 S05 C03 S06', '#event-campaign #btob #ai-saas #photo-heavy #scroll-choreography #sharp-grid'],
  ['07', 'showcases/07-print-shift.html', 'stripe-slate', 'C06 H17 T01 S07 A06', '#event-campaign #btoc #physical-product #typography-led #interactive-ui #high-jump'],
  ['08', 'showcases/08-brand-studio-agency.html', 'linear-obsidian', 'C06 H19 U14 V13 S09 C07 C10', '#brand-site #corporate #btob #consulting-firm #photo-heavy #video-loop #immersive-hero #dark-precision #sharp-grid'],
  ['09', 'showcases/09-luxury-editorial-showcase.html', 'architect-mono', 'C08 H20 V14 V13 V16 V15 C07 C09', '#brand-site #btoc #hospitality-space #photo-heavy #scroll-choreography #sharp-grid'],
];

let passed = 0;
let failed = 0;
let skipped = 0;
const pass = (label) => { console.log(`PASS  ${label}`); passed++; };
const fail = (label, detail) => {
  console.error(`FAIL  ${label}`);
  if (detail) console.error(String(detail).split('\n').map((l) => `      ${l}`).join('\n'));
  failed++;
};
const skip = (label) => { console.log(`SKIP  ${label}`); skipped++; };
const expect = (cond, label, detail) => (cond ? pass(label) : fail(label, detail));
const section = (title) => console.log(`\n${title}`);
const read = (p) => readFileSync(p, 'utf8');
const sameSet = (a, b) => a.length === b.length && [...a].sort().join('\n') === [...b].sort().join('\n');
// Width and height from a PNG IHDR chunk or a JPEG SOF0-SOF3 marker; null for anything else.
function imageSize(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker === 0xff) { i++; continue; }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
    if (marker === 0xda) return null;
    i += 2 + len;
  }
  return null;
}
const report = (list) => list.map((f) => `${f.severity} ${f.rule} (line ${f.line}): ${f.message}`).join('\n');

// ---------------------------------------------------------------------------
section('# 1. Token sets define exactly the 54 canonical custom properties');
// ---------------------------------------------------------------------------
expect(CANONICAL_PROPS.length === 54 && new Set(CANONICAL_PROPS).size === 54, 'canonical property list has 54 unique names');
const catalog = JSON.parse(read(join(REFS, 'catalog.json')));
const tokenIds = catalog.tokens.map((t) => t.id);
const tokenFiles = readdirSync(join(REFS, 'tokens')).filter((f) => f.endsWith('.css'));
expect(sameSet(tokenFiles, tokenIds.map((id) => `${id}.css`)), `tokens/ holds exactly the ${tokenIds.length} sets listed in catalog.json`,
  `on disk: ${tokenFiles.join(' ')}`);
expect(tokenIds.length === 10, 'catalog.json lists 10 token sets');
const tokenRegion = {};
for (const id of tokenIds) {
  const file = join(REFS, 'tokens', `${id}.css`);
  if (!existsSync(file)) { fail(`tokens/${id}.css exists`); continue; }
  const css = read(file);
  const m = new RegExp(`/\\* TOKENS:BEGIN ${id} \\*/[\\s\\S]*?/\\* TOKENS:END \\*/`).exec(css);
  if (!m) { fail(`tokens/${id}.css wraps :root in TOKENS:BEGIN ${id} / TOKENS:END`); continue; }
  tokenRegion[id] = m[0];
  const props = [...m[0].replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--[\w-]+)\s*:/g)].map((x) => x[1]);
  const missing = CANONICAL_PROPS.filter((p) => !props.includes(p));
  const extra = props.filter((p) => !CANONICAL_PROPS.includes(p));
  const dupes = props.filter((p, i) => props.indexOf(p) !== i);
  expect(!missing.length && !extra.length && !dupes.length && props.length === 54,
    `tokens/${id}.css defines the 54 canonical properties`, `missing: ${missing} extra: ${extra} duplicate: ${dupes}`);
}

// ---------------------------------------------------------------------------
section('# 2. catalog.json is consistent');
// ---------------------------------------------------------------------------
const known = new Map();
for (const axis of catalog.axes) for (const t of axis.tags) known.set(t.tag, axis.id);
expect(sameSet(catalog.axes.map((a) => a.id), Object.keys(HASHTAG_AXES)), 'catalog axes are purpose, domain, visual, motion, tone');
for (const axis of catalog.axes) {
  expect(sameSet(axis.tags.map((t) => t.tag), HASHTAG_AXES[axis.id] || []), `axis ${axis.id} matches the checker vocabulary (${axis.tags.length} tags)`);
}
console.log(`      (${known.size} hashtags across ${catalog.axes.length} axes)`);
const coversAxes = (tags) => Object.keys(HASHTAG_AXES).every((a) => tags.some((t) => known.get(t) === a));
expect(catalog.schema === 'landing-humanizer/catalog@2', 'catalog.json schema is landing-humanizer/catalog@2', catalog.schema);
expect(!('archetypes' in catalog) && !('blocks' in catalog) && !('blockFiles' in catalog), 'catalog.json no longer lists archetypes, blocks or blockFiles');
const partIds = catalog.parts.map((p) => p.id);
const allPartIds = PART_FILES.flatMap((f) => f[3]);
expect(partIds.join() === allPartIds.join(), `catalog.json lists the ${allPartIds.length} parts H01-H20, V01-V16, T01-T11, U01-U15, S01-S09, C01-C11, A01-A06, M01-M04, X01-X09 in order`, partIds.join(' '));
expect(new Set(catalog.parts.map((p) => p.slug)).size === catalog.parts.length && catalog.parts.every((p) => /^[a-z0-9-]+$/.test(p.slug)), 'part slugs are unique kebab-case');
expect(catalog.partFiles.length === PART_FILES.length, `catalog.json lists ${PART_FILES.length} part files`);
PART_FILES.forEach(([file, categoryId, token, ids, tags], i) => {
  const g = catalog.partFiles[i] || {};
  const problems = [];
  if (g.file !== file) problems.push(`file ${g.file}`);
  if (g.categoryId !== categoryId) problems.push(`categoryId ${g.categoryId}`);
  if (g.defaultToken !== token) problems.push(`defaultToken ${g.defaultToken}`);
  if ((g.parts || []).join() !== ids.join()) problems.push(`parts ${g.parts}`);
  if ((g.hashtags || []).join(' ') !== tags) problems.push(`hashtags ${(g.hashtags || []).join(' ')}`);
  if (!g.ja || !g.en) problems.push('missing ja or en');
  expect(!problems.length, `part file ${file} matches the contract`, problems.join('; '));
});
const fileOfPart = new Map(PART_FILES.flatMap(([file, cat, , ids]) => ids.map((id) => [id, [file, cat]])));
for (const p of catalog.parts) {
  const problems = [];
  const [file, cat] = fileOfPart.get(p.id) || [];
  if (p.file !== file || p.category !== cat) problems.push(`file ${p.file} / category ${p.category}`);
  const unknown = (p.hashtags || []).filter((t) => !known.has(t));
  if (!p.hashtags?.length || unknown.length) problems.push(`hashtags ${p.hashtags}`);
  const badAssets = (p.assets || []).filter((x) => !ASSETS.includes(x));
  if (!Array.isArray(p.assets) || badAssets.length) problems.push(`unknown assets ${badAssets}`);
  if (!p.ja || !p.en || !p.intentJa || !p.intentEn) problems.push('missing ja, en, intentJa or intentEn');
  expect(!problems.length, `part ${p.id} (${p.slug}) metadata is valid`, problems.join('; '));
}
expect(catalog.showcases.length === SHOWCASES.length, `catalog.json lists ${SHOWCASES.length} showcases`);
SHOWCASES.forEach(([id, file, token, parts, tags], i) => {
  const c = catalog.showcases[i] || {};
  const problems = [];
  if (c.id !== id || c.file !== file) problems.push(`id ${c.id} file ${c.file}`);
  if (c.defaultToken !== token) problems.push(`defaultToken ${c.defaultToken}`);
  if ((c.parts || []).join(' ') !== parts) problems.push(`parts ${(c.parts || []).join(' ')}`);
  if ((c.hashtags || []).join(' ') !== tags) problems.push(`hashtags ${(c.hashtags || []).join(' ')}`);
  if (!coversAxes(c.hashtags || [])) problems.push('hashtags do not cover all 5 axes');
  const badAssets = (c.assets || []).filter((x) => !ASSETS.includes(x));
  if (badAssets.length) problems.push(`unknown assets ${badAssets}`);
  if (!c.ja || !c.en || !c.subject || !c.compositionJa || !c.compositionEn) problems.push('missing ja, en, subject or composition');
  expect(!problems.length, `showcase ${id} matches the contract`, problems.join('; '));
});
{
  const onDisk = existsSync(join(REFS, 'assets')) ? readdirSync(join(REFS, 'assets')).filter((f) => !f.startsWith('.')) : [];
  expect(sameSet(onDisk, ASSETS), `references/assets/ holds exactly the ${ASSETS.length} canonical assets`,
    `missing: ${ASSETS.filter((x) => !onDisk.includes(x)).join(' ')} extra: ${onDisk.filter((x) => !ASSETS.includes(x)).join(' ')}`);
  const listed = (catalog.assets || []).map((a) => a.file);
  expect(sameSet(listed, ASSETS) && listed.length === ASSETS.length, `catalog.json assets lists the ${ASSETS.length} canonical assets once each`,
    `missing: ${ASSETS.filter((x) => !listed.includes(x)).join(' ')} extra: ${listed.filter((x) => !ASSETS.includes(x)).join(' ')}`);
  const badSize = (catalog.assets || []).filter((a) => {
    const file = join(REFS, 'assets', a.file);
    if (!existsSync(file)) return false;
    const size = imageSize(readFileSync(file));
    return !size || size.width !== a.width || size.height !== a.height
      || !['wide', 'medium', 'macro'].includes(a.distance) || !a.en;
  }).map((a) => a.file);
  expect(!badSize.length, 'catalog.json assets record each image\'s real width and height, a camera distance and a subject', badSize.join(' '));
  const gone = ['archetypes', 'blocks'].filter((d) => existsSync(join(REFS, d)));
  expect(!gone.length, 'the v1/v2 archetypes/ and blocks/ directories are removed', gone.join(' '));
}
for (const t of catalog.tokens) {
  const problems = [];
  if (t.file !== `tokens/${t.id}.css`) problems.push(`file ${t.file}`);
  if (!['light', 'dark'].includes(t.polarity)) problems.push(`polarity ${t.polarity}`);
  if (!(t.tone || []).every((x) => known.get(x) === 'tone')) problems.push(`tone ${t.tone}`);
  expect(!problems.length, `token ${t.id} metadata is valid`, problems.join('; '));
}

// ---------------------------------------------------------------------------
section('# 3. Checker rules fire on synthetic fixtures and spare clean ones');
// ---------------------------------------------------------------------------
const OK_TAGS = '#lp #btob #ai-saas #ui-diagram-led #subtle-motion #clean-gothic';
const OK_HERO = `<section data-hero class="hero">
  <h1><span class="ib">現場帳票を</span><span class="ib">クラウドで回す</span></h1>
  <p class="hero__lead">紙の点検表を、製造ラインの班長がタブレットで記録できる形にします。</p>
  <div data-ui-preview class="preview"><p>点検表 A-12 ライン 3</p></div>
</section>`;
function page({ tags = OK_TAGS, meta = true, lang = 'ja', css = '', wrapCss = true, tokens = '', hero = OK_HERO, body = '' } = {}) {
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<title>fixture</title>
${meta ? `<meta name="lh-hashtags" content="${tags}">` : ''}
<style>
/* TOKENS:BEGIN jp-saas-crisp */
:root { --lp-bg: #FFFFFF; --lp-ink: #151B3C; --brand-accent: #0B5FFF; ${tokens} }
/* TOKENS:END */
body { background: var(--lp-bg); color: var(--lp-ink); }
${wrapCss ? 'h1, h2 { word-break: auto-phrase; text-wrap: balance; }' : ''}
${css}
</style>
</head>
<body>
<main>
${hero}
${body}
</main>
</body>
</html>
`;
}

const IMG = (src, extra = '') => `<img src="${src}" alt="朝の作業台" width="1200" height="900"${extra}>`;
const SECTION3 = (cls = 'cards') => `<section><h2>特長</h2><div class="${cls}"><article>記録</article><article>承認</article><article>集計</article></div></section>`;

const POSITIVE = [
  ['hardcoded-hex-outside-tokens', 'hex in a <style> rule', page({ css: '.btn { background: #0B5FFF; }' })],
  ['hardcoded-hex-outside-tokens', 'hex in a style attribute', page({ body: '<p style="color: #333">注記</p>' })],
  ['hardcoded-hex-outside-tokens', 'hex in an SVG fill attribute', page({ body: '<svg data-diagram viewBox="0 0 320 120"><rect width="40" height="40" fill="#0B5FFF"/></svg>' })],
  ['hardcoded-hex-outside-tokens', 'hex string in a <script>', page({ body: '<script>document.body.style.background = "#F5F3EE";</script>' })],
  ['missing-hashtag-meta', 'no lh-hashtags meta', page({ meta: false })],
  ['missing-hashtag-meta', 'tone axis missing', page({ tags: '#lp #btob #ai-saas #ui-diagram-led #subtle-motion' })],
  ['missing-hashtag-meta', 'unknown tag', page({ tags: `${OK_TAGS} #saas` })],
  ['stacked-three-card-grids', 'adjacent repeat(3, 1fr) sections', page({ css: '.cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }', body: SECTION3() + SECTION3() })],
  ['stacked-three-card-grids', 'adjacent grid-3 class sections', page({ body: SECTION3('grid grid-3') + SECTION3('cards-3') })],
  ['stacked-three-card-grids', 'adjacent 1fr 1fr 1fr sections', page({ css: '.cards { grid-template-columns: 1fr 1fr 1fr; }', body: SECTION3() + SECTION3() })],
  ['stacked-three-card-grids', '3-column rule inside a desktop range query (width >= 1024px)', page({ css: '@media (width >= 1024px) { .cards { grid-template-columns: repeat(3, 1fr); } }', body: SECTION3() + SECTION3() })],
  ['stacked-three-card-grids', '3-column rule inside (min-width: 1024px)', page({ css: '@media (min-width: 1024px) { .cards { grid-template-columns: repeat(3, 1fr); } }', body: SECTION3() + SECTION3() })],
  ['stacked-three-card-grids', '3-column rule inside a range whose upper bound is above the desktop (width <= 1600px)', page({ css: '@media (width <= 1600px) { .cards { grid-template-columns: repeat(3, 1fr); } }', body: SECTION3() + SECTION3() })],
  ['rounded-single-side-accent-border', 'rounded callout with a 4px left bar', page({ css: '.note { border-radius: 12px; border-left: 4px solid var(--brand-accent); }', body: '<section><h2>申し込みの前に</h2><div class="note">締め切りは毎月20日です</div></section>' })],
  ['rounded-single-side-accent-border', 'rounded card with a logical inline-start bar from longhands', page({ css: '.card { border-radius: 8px; border-inline-start-width: 3px; border-inline-start-style: solid; }', body: '<section><h2>導入の流れ</h2><article class="card">初回の打ち合わせ</article></section>' })],
  ['wide-japanese-letter-spacing', 'a 10-char Japanese line at 0.2em', page({ css: '.place { letter-spacing: 0.2em; }', body: '<section><p class="place">八ヶ岳の森に建つ四棟の宿</p></section>' })],
  ['wide-japanese-letter-spacing', '3px tracking inherited from a parent', page({ css: '.band { letter-spacing: 3px; }', body: '<section class="band"><h2>川俣渓谷の朝の霧と水音</h2></section>' })],
  ['misused-aria-or-custom-modal', 'aria-labelledby pointing to a missing id', page({ body: '<section aria-labelledby="price-title"><h2 id="plan-title">料金</h2></section>' })],
  ['misused-aria-or-custom-modal', '<label for> pointing to a missing id', page({ body: '<section><form><label for="mail">メールアドレス</label><input id="email" type="email"></form></section>' })],
  ['misused-aria-or-custom-modal', 'aria-describedby with one missing id among two', page({ body: '<section><p id="hint">半角で入力</p><input aria-label="電話番号" aria-describedby="hint err"></section>' })],
  ['abstract-hero-no-visual', 'text-only hero', page({ hero: '<section class="hero"><h1><span class="ib">帳票を</span>クラウドへ</h1><p>班長の記録を一元化します。</p><button type="button"><svg viewBox="0 0 24 24" width="16" height="16"></svg>資料請求</button></section>' })],
  ['ai-poem-headline', '次世代の in h1', page({ hero: OK_HERO.replace('現場帳票を', '次世代の現場帳票を') })],
  ['ai-poem-headline', 'English cliché in .hero__lead', page({ hero: OK_HERO.replace('紙の点検表を', 'Supercharge your 点検表') })],
  ['neon-purple-gradient-slop', 'background-clip: text', page({ css: '.title { background: var(--brand-accent); -webkit-background-clip: text; background-clip: text; color: transparent; }' })],
  ['neon-purple-gradient-slop', 'purple-pink gradient through var()', page({ tokens: '--fx-a: #8B5CF6; --fx-b: #EC4899;', css: '.band { background: linear-gradient(90deg, var(--fx-a), var(--fx-b)); }' })],
  ['infinite-cta-pulse', 'pulse on .btn-primary', page({ css: '.btn-primary { animation: pulse 2s ease-in-out infinite; } @keyframes pulse { 50% { opacity: .7; } } @media (prefers-reduced-motion: reduce) { * { animation: none; } }' })],
  ['excessive-reveal-motion', 'translateY(40px) reveal', page({ css: '.reveal { opacity: 0; transform: translateY(40px); transition: transform 600ms; } @media (prefers-reduced-motion: reduce) { .reveal { transform: none; } }' })],
  ['excessive-reveal-motion', 'keyframes without reduced-motion', page({ css: '@keyframes rise { from { transform: translateY(12px); } } .fade { animation: rise 600ms; }' })],
  ['excessive-reveal-motion', 'JS reveal with 48px travel', page({ body: '<script>el.animate([{ transform: "translateY(48px)" }, { transform: "none" }], 600);</script>' })],
  ['missing-japanese-heading-wrap', 'no auto-phrase, balance or span.ib', page({ wrapCss: false, hero: OK_HERO.replace(/<span class="ib">|<\/span>/g, '') })],
  ['ungrounded-hype-statistic', '10,000社以上', page({ body: '<section><h2>導入実績</h2><p>導入企業 10,000社以上</p></section>' })],
  ['ungrounded-hype-statistic', '99.9% even with a .metric-note', page({ body: '<section><h2>稼働率</h2><p>稼働率 99.9%</p><small class="metric-note">2026年4月〜10月の月次平均</small></section>' })],
  ['ungrounded-hype-statistic', 'No.1 even with [data-metric-note]', page({ body: '<section><h2>評価</h2><p data-metric-note="2026年 調査">顧客満足度 No.1</p></section>' })],
  ['ungrounded-hype-statistic', '国内最大級 and 満足度98%', page({ body: '<section><h2>実績</h2><p>国内最大級の導入数</p><p>満足度98%</p></section>' })],
  ['fake-avatar-testimonial', 'pravatar.cc avatar', page({ body: `<section><h2>お客様の声</h2>${IMG('https://i.pravatar.cc/80').replace('1200', '80').replace('900', '80')}<p>記録の手戻りが減った。</p></section>` })],
  ['placeholder-image-service', 'placehold.co image', page({ body: `<section>${IMG('https://placehold.co/600x400')}</section>` })],
  ['placeholder-image-service', 'empty src', page({ body: `<section>${IMG('')}</section>` })],
  ['photo-tag-without-media', '#photo-heavy with one <img>', page({ tags: '#service-site #btoc #clinic-local #photo-heavy #subtle-motion #natural-warm', hero: `<section data-hero><h1><span class="ib">けやき通り</span>内科</h1>${IMG('../assets/clinic-sunlit-waiting.png')}</section>` })],
  ['photo-tag-without-media', '#video-loop without <video>', page({ tags: '#brand-site #btoc #hospitality-space #video-loop #immersive-hero #natural-warm', hero: `<section data-hero><h1>渓谷のキャビン</h1>${IMG('../assets/cabin-hero-poster.png')}</section>` })],
  ['video-missing-poster-or-attrs', 'video without playsinline and pause control', page({ body: '<section><video autoplay muted loop poster="../assets/cabin-hero-poster.png" width="1280" height="720"></video></section>' })],
  ['image-missing-dimensions-or-alt', 'img without width and height', page({ body: '<section><img src="../assets/d2c-scene-morning.png" alt="朝の台所"></section>' })],
  ['image-missing-dimensions-or-alt', 'img without alt', page({ body: '<section><img src="../assets/d2c-scene-morning.png" width="1200" height="900"></section>' })],
  ['hero-media-without-scrim', 'bleed hero without scrim', page({ hero: `<section data-hero data-hero-media="bleed">${IMG('../assets/d2c-hero-pour.png')}<h1><span class="ib">湯を注ぐ</span>朝</h1></section>` })],
  ['dishonest-comparison-table', 'competitor column of bare ×', page({ body: `<section><h2>比較</h2><table data-comparison><thead><tr><th>項目</th><th>Kiroku Cloud</th><th>他社</th></tr></thead><tbody>
<tr><th>オフライン記録</th><td>対応</td><td>×</td></tr><tr><th>帳票の版管理</th><td>対応</td><td>×</td></tr><tr><th>承認経路</th><td>3 段まで</td><td>✕</td></tr></tbody></table></section>` })],
  ['emoji-as-feature-icon', '✨ in a heading', page({ body: '<section><h2>✨ 特長</h2></section>' })],
  ['emoji-as-feature-icon', '🚀 in a feature card', page({ body: '<section><div class="feature-card"><span>🚀</span><h3>すぐ始められる</h3></div></section>' })],
  ['cliche-dummy-copy', '山田太郎', page({ body: '<section><p>担当：山田太郎</p></section>' })],
  ['cliche-dummy-copy', 'Lorem ipsum in a placeholder attribute', page({ body: '<section><input type="text" placeholder="Lorem ipsum dolor" aria-label="会社名"></section>' })],
  ['arrow-glyph-in-cta', '→ in a CTA link', page({ body: '<section><a class="btn btn--primary" href="#form">資料を請求する →</a></section>' })],
  ['arrow-glyph-in-cta', '-> in a button', page({ body: '<section><button type="button">Get started -></button></section>' })],
  ['arrow-glyph-in-cta', '↗ in a CTA link', page({ body: '<section><a class="cta-link" href="#guide">設計の進め方を読む ↗</a></section>' })],
  ['arrow-glyph-in-cta', '↓ in a download button', page({ body: '<section><button type="button">資料をダウンロード ↓</button></section>' })],
  ['section-footnote-disclaimer', '.metric-note under a figure', page({ body: '<section><h2>導入効果</h2><p>転記工数 −62%</p><small class="metric-note">導入42拠点の中央値</small></section>' })],
  ['section-footnote-disclaimer', '[data-metric-note] attribute', page({ body: '<section><h2>導入効果</h2><p data-metric-note="2026年 実測">転記工数 −62%</p></section>' })],
  ['section-footnote-disclaimer', '.form-legal and .field__hint in a form', page({ body: '<section><h2>資料請求</h2><form><label>会社名<input type="text"></label><span class="field__hint">正式名称で入力</span><p class="form-legal">送信により規約に同意したものとみなします</p></form></section>' })],
  ['section-footnote-disclaimer', '<figcaption> with two sentences', page({ body: `<section><figure>${IMG('../assets/d2c-scene-morning.png')}<figcaption>朝の台所。湯を注ぐところ。</figcaption></figure></section>` })],
  ['section-footnote-disclaimer', '<figcaption> starting with ※', page({ body: `<section><figure>${IMG('../assets/d2c-scene-morning.png')}<figcaption>※写真はイメージ</figcaption></figure></section>` })],
  ['section-footnote-disclaimer', 'meta excuse 「この画面だけで動くデモ」', page({ body: '<section><h2>申込</h2><p>この画面だけで動くデモです</p></section>' })],
  ['section-footnote-disclaimer', 'meta excuse 「架空のイベント」 split by <br>', page({ body: '<footer><p>架空の<br>イベントのため実際の申込はできません</p></footer>' })],
  ['section-footnote-disclaimer', '<figcaption> over 28 chars', page({ body: `<section><figure>${IMG('../assets/d2c-scene-morning.png')}<figcaption>美濃の窯元で焼いた土鍋を使って朝の台所で湯を注いでいるところを撮影した写真</figcaption></figure></section>` })],
  ['eyebrow-heading-caption-sandwich', '.eyebrow above an h2', page({ body: '<section><p class="eyebrow">FEATURES</p><h2>現場で使う4つの画面</h2></section>' })],
  ['eyebrow-heading-caption-sandwich', '.sec__lead under an h2', page({ body: '<section><h2>料金プラン</h2><div class="sec__lead">人数に合わせて選べます</div></section>' })],
  ['eyebrow-heading-caption-sandwich', '<p> inside .section-head', page({ body: '<section><div class="section-head"><h2>料金プラン</h2><p>人数に合わせて選べます</p></div></section>' })],
  ['eyebrow-heading-caption-sandwich', 'a short label, an h2 and an explanatory <p>', page({ body: '<section><span>PRICING</span><h2>料金プラン</h2><p>人数に合わせて選べます。</p><div class="plans">ライト</div></section>' })],
  ['eyebrow-heading-caption-sandwich', 'h2 followed by a <p> with three sentences', page({ body: '<section><h2>料金プラン</h2><p>人数で選べます。途中で変えられます。解約もできます。</p><div class="plans">ライト</div></section>' })],
  ['eyebrow-heading-caption-sandwich', 'h2 followed by a <p> over 75 chars', page({ body: `<section><h2>料金プラン</h2><p>${'人数と拠点の数に合わせて選べる'.repeat(6)}</p><div class="plans">ライト</div></section>` })],
  ['eyebrow-heading-caption-sandwich', '3 sections that repeat a centered h2 and a centered <p>', page({ css: '.c { text-align: center; }', body: '<section class="c"><h2>記録</h2><p>圏外でも書ける</p></section><section class="c"><h2>承認</h2><p>その場で回せる</p></section><section class="c"><h2>集計</h2><p>朝に揃う</p></section>' })],
  ['eyebrow-heading-caption-sandwich', 'an unsolicited <p> under the heading of A03', page({ body: '<section data-part="A03"><h2>応募の前に話す</h2><p>まずは気軽に話してみませんか</p><a class="btn" href="#a">カジュアル面談</a></section>' })],
  ['eyebrow-heading-caption-sandwich', 'a condition <p> under the heading of C07', page({ body: '<section data-part="C07"><h2>資料請求でいまなら冊子を無料でお届けします。</h2><p>冊子は無料、見学の日程は同封の案内から選べます</p><a class="btn" href="#C07">さらに詳しく</a></section>' })],
  ['eyebrow-heading-caption-sandwich', 'a subtitle <p> under a work title of U14', page({ body: '<section data-part="U14"><h2>Works</h2><article><h3>検査ラインの光学モジュール</h3><p>冊子は無料、見学の日程は同封の案内から選べます</p></article></section>' })],
  ['eyebrow-heading-caption-sandwich', 'an unsolicited <p> under the heading of T05', page({ body: '<section data-part="T05"><h2>現場から、本社へ</h2><p>拠点の記録が朝に揃う</p></section>' })],
  ['eyebrow-heading-caption-sandwich', 'an unsolicited <p> beside the form of C04', page({ body: '<section data-part="C04"><h2>初回技術相談 60分</h2><p>オンライン、または丸の内で</p><form><label>会社名<input type="text"></label><button type="submit">相談を予約する</button></form></section>' })],
  ['hero-copy-and-assure-clutter', '.hero__assure under the buttons', page({ hero: OK_HERO.replace('</section>', '<ul class="hero__assure"><li>30日間無料</li></ul></section>') })],
  ['hero-copy-and-assure-clutter', 'hero list with Lucide check icons', page({ hero: OK_HERO.replace('</section>', '<ul class="perks"><li><i data-lucide="check"></i>カード登録不要</li><li><i data-lucide="check"></i>即日開始</li></ul></section>') })],
  ['hero-copy-and-assure-clutter', 'hero list with ✓ glyphs', page({ hero: OK_HERO.replace('</section>', '<ul><li>✓ カード登録不要</li></ul></section>') })],
  ['hero-copy-and-assure-clutter', 'hero <p> with two sentences', page({ hero: OK_HERO.replace('記録できる形にします。', '記録できる形にします。電波がなくても書けます。') })],
  ['hero-copy-and-assure-clutter', 'hero <p> over 45 chars', page({ hero: OK_HERO.replace('記録できる形にします。', '冷凍庫や屋外ヤードの中でも電波を気にせず記録できる形にします') })],
  ['hero-copy-and-assure-clutter', 'hero over 120 chars', page({ hero: OK_HERO.replace('<div data-ui-preview', `<p>${'点検表と日報と不具合報告'.repeat(4)}</p><p>${'冷凍倉庫と屋外ヤードと工場'.repeat(3)}</p><div data-ui-preview`) })],
  ['hero-copy-and-assure-clutter', 'hero over 120 chars counting [data-ui-preview] mockup text', page({ hero: OK_HERO.replace('<p>点検表 A-12 ライン 3</p>', `<ul>${'<li>点検表 A-12 ライン 3 稼働中</li>'.repeat(6)}</ul>`) })],
  ['hero-copy-and-assure-clutter', '<table> inside the hero', page({ hero: OK_HERO.replace('</section>', '<table><tr><th>拠点</th><td>218</td></tr></table></section>') })],
  ['hero-copy-and-assure-clutter', '<dl> summary box inside the hero', page({ hero: OK_HERO.replace('</section>', '<dl><dt>募集中の職種</dt><dd>5</dd></dl></section>') })],
  ['hero-copy-and-assure-clutter', 'GPS coordinate garnish in the hero', page({ hero: OK_HERO.replace('</section>', '<p class="coord">35.64N / 139.75E</p></section>') })],
  ['hero-copy-and-assure-clutter', 'three buttons in the hero', page({ hero: OK_HERO.replace('</section>', '<a class="btn" href="#a">資料</a><a class="btn" href="#b">相談</a><a class="btn" href="#c">体験</a></section>') })],
  ['hero-copy-and-assure-clutter', 'the second [data-hero] of a parts catalog with --catalog-part', page({ meta: false, body: '<section data-hero data-part="H02"><h1>二つ目</h1><table><tr><td>1</td></tr></table></section>' }), { catalogPart: true }],
  ['hero-copy-and-assure-clutter', '#video-loop hero with a .btn', page({ tags: '#brand-site #btoc #hospitality-space #video-loop #immersive-hero #natural-warm',
    hero: '<section data-hero data-hero-media="bleed"><video autoplay muted loop playsinline poster="../assets/cabin-hero-poster.png" width="1280" height="720"></video><div class="hero__scrim" aria-hidden="true"></div><h1><span class="ib">渓谷の</span>キャビン</h1><a class="btn btn--primary" href="#reserve">予約する</a><button type="button" data-video-toggle aria-label="背景動画を一時停止"></button></section>' })],
  ['hero-copy-and-assure-clutter', '#sizzle-mood hero over 50 chars', page({ tags: '#ec-d2c #btoc #physical-product #sizzle-mood #subtle-motion #editorial-mincho',
    hero: `<section data-hero>${IMG('../assets/d2c-hero-pour.png')}<h1><span class="ib">蒸らしの三十秒を、</span>土の厚みで保つ</h1><p>美濃焼の土鍋で炊く朝ごはん、毎朝の一杯を丁寧に、家族の食卓に土の温度を</p></section>`, body: `<section>${IMG('../assets/d2c-detail-ceramic.png')}</section>` })],
  ['prose-paragraph-overbudget', '<p> with three sentences', page({ body: '<section><h2>特長</h2><div class="row"><p>紙を取り込めます。手順は変わりません。朝に揃います。</p></div></section>' })],
  ['prose-paragraph-overbudget', '<li> with two sentences', page({ body: '<section><h2>特長</h2><ul><li>紙を取り込めます。手順は変わりません。</li></ul></section>' })],
  ['prose-paragraph-overbudget', '<p> over 80 chars', page({ body: `<section><h2>特長</h2><div class="row"><p>${'帳票の写真から入力画面を作り現場の班長が'.repeat(5)}</p></div></section>` })],
  ['prose-paragraph-overbudget', 'nine sentences across the page', page({ body: '<section><h2>特長</h2><div class="row"><p>紙を取り込めます。手順は変わりません。</p><p>電波がなくても書けます。本社に届きます。</p><p>承認を回せます。差し戻せます。</p><p>朝に集計できます。月末が楽になります。</p><p>導入は1日です。</p></div></section>' })],
  ['prose-paragraph-overbudget', '<blockquote> over 75 chars', page({ body: `<section><h2>導入事例</h2><blockquote>${'点検表の転記がなくなり月末の集計作業が'.repeat(5)}<cite>品質保証部</cite></blockquote></section>` })],
  ['metric-bottom-caption', '.metric with a .metric__label under the value', page({ body: '<section><h2>導入効果</h2><div class="metrics"><div class="metric"><div class="metric__value">−62%</div><p class="metric__label">転記と集計の時間</p></div></div></section>' })],
  ['metric-bottom-caption', '.stat with two stacked <p>', page({ body: '<section><h2>規模</h2><div class="stat"><p>218</p><p>稼働拠点</p></div></section>' })],
  ['metric-bottom-caption', 'L11 item with a <small> caption', page({ body: '<section data-block="L11"><ul><li><strong>−62%</strong><small>転記工数</small></li></ul></section>' })],
  ['stacked-two-line-row-cell', 'table cell with a second <p>', page({ body: '<section><h2>比較</h2><table><tr><th>記録</th><td>記入できる<p>あとで転記が必要</p></td></tr></table></section>' })],
  ['stacked-two-line-row-cell', 'table cell with <br>', page({ body: '<section><h2>料金</h2><table><tr><th>初期費用</th><td>0円<br>月額は別途</td></tr></table></section>' })],
  ['stacked-two-line-row-cell', 'table cell with a block <small>', page({ css: '.price small { display: block; }', body: '<section><h2>料金</h2><table><tr><th>ライト</th><td class="price">¥1,980<small>1人あたり月額</small></td></tr></table></section>' })],
  ['stacked-two-line-row-cell', 'tab button with a label and a description', page({ body: '<section><h2>現場で使う4つの画面</h2><div role="tablist"><button type="button" role="tab"><strong>点検表</strong><span>基準値を外れたら赤くなる</span></button></div></section>' })],
  ['plain-text-ticker-strip', 'flex row of 4 plain technology names', page({ css: '.stack { display: flex; gap: 24px; }', body: '<section><h2>対応形式</h2><ul class="stack"><li>OpenAPI 3.1</li><li>gRPC</li><li>GraphQL</li><li>AsyncAPI</li></ul></section>' })],
  ['plain-text-ticker-strip', '4-column grid of numbered plain labels', page({ css: '.steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }', body: '<section><div class="steps"><span>01 権限設計</span><span>02 技術負債</span><span>03 移行計画</span><span>04 運用設計</span></div></section>' })],
  ['plain-text-ticker-strip', 'auto-fit grid of plain sponsor names', page({ css: '.sponsors { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); }', body: '<section><ul class="sponsors"><li>汐見台精機</li><li>aoba/robotics</li><li>Kanade Automation</li><li>千田ヶ丘電装</li></ul></section>' })],
  ['under-hero-kpi-stamp', '4 ruled number cells right under the hero', page({ css: '.kpi { display: grid; grid-template-columns: repeat(4, 1fr); } .kpi > div { border-left: 1px solid var(--lp-ink); }', body: '<section><div class="kpi"><div>定員 1,200名</div><div>講演 34</div><div>展示 16社</div><div>2トラック</div></div></section>' })],
  ['under-hero-kpi-stamp', 'hairline-gap grid of 4 figures under the hero', page({ css: '.band { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; background: var(--lp-ink); }', body: '<section><dl class="band"><div><dt>拠点</dt><dd>218</dd></div><div><dt>国</dt><dd>3</dd></div><div><dt>年</dt><dd>12</dd></div><div><dt>人</dt><dd>40</dd></div></dl></section>' })],
  ['table-heavy-page-ratio', '3 of 5 sections are a table, a dl and an FAQ', page({ body: '<section><h2>料金</h2><table><tr><th>ライト</th><td>月980円</td></tr><tr><th>標準</th><td>月1,480円</td></tr></table></section><section><h2>会社</h2><dl><dt>所在地</dt><dd>横浜市中区海岸通</dd><dt>設立</dt><dd>2014年</dd></dl></section><section><h2>質問</h2><details><summary>試用はできますか</summary><p>2週間使えます。</p></details></section><section><h2>写真</h2></section>' })],
  ['stacked-two-line-row-cell', 'timetable title with the speaker nested inside', page({ body: '<section><h2>タイムテーブル</h2><ol class="tt"><li><span class="tt__time">10:00</span><span class="tt__title">止められないラインの設計<span class="tt__who">長谷川 友紀子</span></span></li></ol></section>' })],
  ['repeated-hairline-row-sections', 'three ruled text-list sections in a row', page({ css: 'li.rule-row { border-top: 1px solid var(--lp-ink); }',
    body: ['方針', '体制', '進め方'].map((h) => `<section><h2>${h}</h2><ul class="rows"><li class="rule-row">要件を一緒に決める</li><li class="rule-row">週に一度見直す</li></ul></section>`).join('') })],
  ['footer-address-or-tagline-slop', '<address> inside <footer>', page({ body: '<footer><a class="brand" href="#top">鏡設計室</a><address>東京都千代田区丸の内 2-2-1</address></footer>' })],
  ['footer-address-or-tagline-slop', 'postal code or street address inside <footer>', page({ body: '<footer><ul><li><a href="#top">会社概要</a></li></ul><small>© 2027 Atelier　東京都港区南青山3-4-5</small></footer>' })],
  ['footer-address-or-tagline-slop', 'company tagline or blurb under the brand name in <footer>', page({ body: '<footer><div><a class="brand" href="#top">鏡設計室</a><p>静かな設計と確かな実装で企業の基盤を支えます。</p></div><ul><li><a href="#top">作品</a></li></ul></footer>' })],
];

const firedRules = new Set();
for (const [rule, label, html, opts] of POSITIVE) {
  const list = checkHtml(html, opts);
  const hit = list.some((f) => f.rule === rule && ['FAIL', 'WARN'].includes(f.severity));
  if (hit) firedRules.add(rule);
  expect(hit, `${rule} fires on ${label}`, report(list) || '(no findings)');
}
const silent = RULES.filter((r) => !firedRules.has(r));
expect(RULES.length === 34 && !silent.length, 'all 34 rules have at least one firing fixture', `never fired: ${silent}`);

// Severity of rules 30-32: WARN for style findings, FAIL only for a reference to a missing id.
const severityOf = (rule, html) => checkHtml(html).filter((f) => f.rule === rule).map((f) => f.severity);
for (const [rule, label, html, want] of [
  ['rounded-single-side-accent-border', 'one-side bar on a rounded box', page({ css: '.note { border-radius: 12px; border-left: 4px solid var(--brand-accent); }', body: '<section><div class="note">締め切りは毎月20日です</div></section>' }), 'WARN'],
  ['wide-japanese-letter-spacing', 'wide horizontal Japanese', page({ css: '.place { letter-spacing: 0.2em; }', body: '<section><p class="place">八ヶ岳の森に建つ四棟の宿</p></section>' }), 'WARN'],
  ['misused-aria-or-custom-modal', 'a role word in the <nav> name', page({ body: '<header><nav aria-label="メインナビゲーション"><a href="#a">料金</a></nav></header>' }), 'WARN'],
  ['misused-aria-or-custom-modal', 'an English role word in the <nav> name', page({ body: '<header><nav aria-label="Main navigation"><a href="#a">Pricing</a></nav></header>' }), 'WARN'],
  ['misused-aria-or-custom-modal', 'a <div role="dialog"> modal', page({ body: '<section><div role="dialog" aria-modal="true" aria-label="予約の確認"><button type="button">閉じる</button></div></section>' }), 'WARN'],
  ['misused-aria-or-custom-modal', 'a broken aria-labelledby', page({ body: '<section aria-labelledby="nowhere"><h2>料金</h2></section>' }), 'FAIL'],
]) {
  const got = severityOf(rule, html);
  expect(got.length > 0 && got.every((x) => x === want), `${rule} reports ${want} for ${label}`, got.join(' ') || '(no findings)');
}

const NEGATIVE = [
  ['the base fixture page', page()],
  ['a C04 form with an empty <p role="status" aria-live="polite"> result line, a hidden done message and the catalog .part-id', page({ body: '<section data-part="C04"><p class="part-id"><code>C04</code>3欄のフォーム</p><h2>初回技術相談 60分</h2><form><label>会社名<input type="text"></label><p role="status" aria-live="polite"></p><button type="submit">相談を予約する</button></form><div hidden><p>受け付けました</p></div></section>' })],
  ['a <p> inside a <blockquote> of T01 and a <p> in a part outside the caption-free list (U06)', page({ body: '<section data-part="T01"><h2>止める順番まで図面に書く</h2><blockquote><p>週に一度、画面で合意する</p></blockquote></section><section data-part="U06"><h2>導入した現場</h2><p>班長の記録が朝に揃った</p></section>' })],
  ['hex inside TOKENS, CSS comments, an #id selector, an <svg data-brand-logo> and text such as #1024', page({
    css: '/* palette note: #0B5FFF */ #cafe { color: var(--lp-ink); }',
    body: '<section><p>チケット #1024 と #lp タグ</p><button type="button" class="provider"><svg data-brand-logo="google" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M0 0h24v24H0z"/></svg>Google でログイン</button></section>',
  })],
  ['one 3-column section next to a 2-column section, and a mobile-only 3-column rule', page({
    css: '.cards { grid-template-columns: repeat(3, 1fr); } .split { grid-template-columns: 5fr 7fr; } @media (max-width: 720px) { .split { grid-template-columns: repeat(3, 1fr); } }',
    body: SECTION3() + '<section><div class="split"><p>左</p><p>右</p></div></section>' + SECTION3(),
  })],
  ['a #typography-led page with a text-only hero', page({ tags: '#service-site #btob #consulting-firm #typography-led #subtle-motion #sharp-grid', hero: '<section class="hero"><h1><span class="ib">基幹刷新の</span>技術顧問</h1></section>' })],
  ['a hero whose visual is a wide diagram svg', page({ hero: '<section class="hero"><h1><span class="ib">検証を</span>自動化</h1><svg viewBox="0 0 480 240" role="img" aria-label="構成図"><rect width="40" height="40" fill="var(--brand-accent)"/></svg></section>' })],
  ['measured figures written on one baseline without notes (−62%, 218拠点, 1,200名, 12分, 1,240社)', page({ body: '<section data-block="L11"><ul class="metrics"><li>転記工数 <strong>−62%</strong></li><li>稼働 <strong>218拠点</strong></li></ul></section><section><div class="scale__item"><p class="scale__value"><span class="scale__prefix">定員</span>1,200<small>名</small></p></div><div class="metric"><span class="metric__value">12分</span></div><p>導入 1,240社</p></section>' })],
  ['product data inside [data-ui-preview] (99.2%, 2-line cells, sentences)', page({ body: '<section><h2>稼働状況</h2><div data-ui-preview><table><tr><td>A-12<br>ライン 3</td><td>稼働率 99.2%</td></tr></table><p>点検を記録しました。基準値内です。</p></div></section>' })],
  ['a short poetic phrase after an h2 (no 。, 45 chars or fewer) and an eyebrow inside the hero', page({
    hero: OK_HERO.replace('<h1>', '<p class="eyebrow">現場帳票クラウド</p><h1>'),
    body: '<section class="spread"><h2>森に離れて建つ四つの棟</h2><p class="poetic">二・四ヘクタールの針葉樹林に、窓の向きをずらした四棟のみ<br>デッキに届くのは沢の水音と風の音だけ</p></section>' })],
  ['human narrative copy: a two-sentence <p> after an h2, a one-sentence <figcaption>, a sentence in an <h1> and 8 sentences in body <p>', page({
    hero: OK_HERO.replace('クラウドで回す', 'クラウドで回す。'),
    body: `<section><h2>コードも、ねじ一本も、同じチームで。</h2><p>曲がり角で、いつも同じ一台が止まる。ログで分からなければ倉庫へ行きます。</p><figure>${IMG('../assets/d2c-scene-morning.png')}<figcaption>動きが気になったら、すぐ隣の作業台へ。</figcaption></figure></section><section><div class="row"><p>機体も群制御も自社開発です。</p><p>入社後は厚木ラボで機体を一台立ち上げます。倉庫で気づいたことが最初の改善になります。</p><p>品川と厚木を行き来します。</p></div></section>` })],
  ['a site header nav overlaid inside the hero is not counted as hero copy', page({
    hero: OK_HERO.replace('<h1>', `<header class="nav"><nav><a href="#a">仕事を知る</a><a href="#b">ラボの1日</a><a href="#c">募集職種</a><a href="#d">${'カジュアル面談を申し込む'.repeat(4)}</a></nav></header><h1>`) })],
  ['2 sections with a centered h2 and a centered <p>', page({ css: '.c { text-align: center; }', body: '<section class="c"><h2>記録</h2><p>圏外でも書ける</p></section><section class="c"><h2>承認</h2><p>その場で回せる</p></section><section><h2>集計</h2><p>朝に揃う</p></section>' })],
  ['up-arrow and down-arrow glyphs outside CTAs (a sort label and a list)', page({ body: '<section><p>新しい順 ↓</p><span>前年比 ↑</span></section>' })],
  ['a short photo label in <figcaption>, a one-line tab with a count chip and a timetable row with separate columns', page({
    body: `<section><figure>${IMG('../assets/d2c-scene-morning.png')}<figcaption>土岐の窯元</figcaption></figure><div role="tablist"><button type="button" role="tab"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"></svg>点検表</button><button type="button" role="tab">製造<small>14社</small></button></div><ol class="tt"><li><span class="tt__time">10:00</span><span class="tt__title">止められないラインの設計</span><span class="tt__who">長谷川 友紀子</span></li></ol><table><tr><th>初期費用</th><td>0円</td><td>¥1,980<small>税込</small></td></tr></table></section>` })],
  ['FAQ answers, a one-sentence quote and the footer may use 。', page({ body: '<section><h2>よくある質問</h2><details><summary>領収書</summary><p>購入完了メールから発行できます。宛名も変えられます。</p></details><blockquote>転記の作業が月46時間から11時間に減りました。<cite>品質保証部 課長</cite></blockquote></section><footer><p>本ページの内容は予告なく変更します。価格は税込です。</p></footer>' })],
  ['a quiet #video-loop hero with a pause toggle and 18 chars', page({ tags: '#brand-site #btoc #hospitality-space #video-loop #immersive-hero #natural-warm',
    hero: '<section data-hero data-hero-media="bleed"><video autoplay muted loop playsinline poster="../assets/cabin-hero-poster.png" width="1280" height="720"></video><div class="hero__scrim" aria-hidden="true"></div><h1><span class="ib">八ヶ岳・川俣渓谷</span><span class="ib">四棟だけの森とサウナ</span></h1><button type="button" class="hero__toggle" data-video-toggle aria-label="背景の動きを一時停止"></button></section>' })],
  ['a comparison table that explains each gap', page({ body: '<section><table data-comparison><tr><th>項目</th><th>従来の紙運用</th></tr><tr><td>記録</td><td>× 転記が月 40 時間</td></tr><tr><td>承認</td><td>押印の回覧で 3 日</td></tr><tr><td>集計</td><td>× 月末に手集計</td></tr></table></section>' })],
  ['16px reveal with reduced motion, a 2px hover lift and a spinner inside a button', page({ css: '.reveal { opacity: 0; transform: translateY(16px); transition: transform 600ms var(--lp-ease-reveal); } .btn:hover { transform: translateY(-2px); } .btn .spinner { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(1turn); } } @media (prefers-reduced-motion: reduce) { .reveal { transform: none; transition: none; } }' })],
  ['emoji, arrows and dummy-free demo copy inside #demo-controls', page({ body: '<details id="demo-controls" data-demo-controls><summary>モック操作</summary><button type="button">✨ 状態を切り替え →</button></details>' })],
  ['a complete video hero with poster, pause control and scrim', page({
    tags: '#brand-site #btoc #hospitality-space #video-loop #immersive-hero #natural-warm',
    hero: '<section data-hero data-hero-media="bleed"><video autoplay muted loop playsinline poster="../assets/cabin-hero-poster.png" width="1280" height="720"></video><div class="hero__scrim" aria-hidden="true"></div><h1><span class="ib">渓谷の</span>キャビン</h1><button type="button" data-video-toggle aria-label="背景動画を一時停止">一時停止</button></section>',
  })],
  ['a #photo-heavy page with two sized photos', page({
    tags: '#service-site #btoc #clinic-local #photo-heavy #subtle-motion #natural-warm',
    hero: `<section data-hero><h1><span class="ib">けやき通り</span>内科</h1>${IMG('../assets/clinic-sunlit-waiting.png')}</section>`,
    body: `<section>${IMG('../assets/recruit-hands-prototype.png')}</section>`,
  })],
  ['clean architectural void and giant wordmark colophon footers without address or tagline filler', page({
    body: '<footer data-part="C09"><div class="void"><a class="brand" href="#top">ATELIER</a></div><nav><ul><li><a href="#top">館内</a></li><li><a href="#top">資料請求</a></li></ul></nav><small>© 2027 Atelier</small><div aria-hidden="true">ATELIER</div></footer>',
  })],
  ['a CTA with a domain Lucide icon and an icon-only arrow link with aria-label', page({ body: '<section><a class="btn btn--primary" href="#form"><i data-lucide="download"></i>資料を請求する</a><a class="icon-btn" href="#detail" aria-label="詳細を開く"><i data-lucide="arrow-up-right"></i></a></section>' })],
  ['a logo row with 16px+ SVG marks, a row of 28px+ numerals and a header nav of 4 links', page({
    css: '.logos, .nums, .nav { display: flex; gap: 24px; } .nums b { font-size: clamp(40px, 5vw, 64px); }',
    body: '<header><ul class="nav"><li>機能</li><li>料金</li><li>事例</li><li>会社</li></ul></header><section><ul class="logos">' + '<li><svg data-brand-logo viewBox="0 0 36 36" width="36" height="36"></svg>汐見台精機</li>'.repeat(4) + '</ul><ul class="nums"><li><b>14</b>件</li><li><b>62</b>%</li><li><b>7</b>年</li><li><b>3</b>拠点</li></ul></section>' })],
  ['5-column timetable rows and roles rows in a vertical list (one record per row)', page({
    css: '.tt li { display: grid; grid-template-columns: 4em 6em 1fr 10em 5em; } .roles a { display: grid; grid-template-columns: 1fr auto auto auto; }',
    body: '<section><ol class="tt"><li><time>10:00</time><span>Keynote</span><span>止まらない工場</span><span>長谷川 透</span><span>Hall A</span></li><li><time>11:10</time><span>Track 1</span><span>型を揃える</span><span>Erik Lund</span><span>Hall A</span></li></ol><ul class="roles"><li><a href="#r"><span>SRE</span><span>リモート可</span><span>基盤</span><span>正社員</span></a></li><li><a href="#r"><span>PdM</span><span>東京</span><span>企画</span><span>正社員</span></a></li></ul></section>' })],
  ['a booking bar with form controls under the hero and 3 airy figures', page({
    css: '.bar { display: grid; grid-template-columns: repeat(4, 1fr); } .bar > div { border-left: 1px solid var(--lp-ink); } .figs { display: flex; }',
    body: '<section><form class="bar"><div>泊数 <select aria-label="泊数"><option>2</option></select></div><div>人数 2</div><div>1棟 48,000円</div><div>4棟</div></form></section><section><ul class="figs"><li>定員 1,200名</li><li>全 34講演</li><li>展示 16社</li></ul></section>' })],
  ['2 utility sections out of 5', page({ body: '<section><h2>写真</h2><p>森の四棟</p></section><section><h2>質問</h2><details><summary>試用はできますか</summary><p>2週間使えます。</p></details></section><section><h2>会社</h2><dl><dt>所在地</dt><dd>横浜市中区海岸通</dd></dl></section><section><h2>締め</h2></section>' })],
  ['3-column rules only inside mobile range queries: (width <= 760px), (width < 48em), (760px >= width) and (600px <= width <= 900px)', page({
    css: '@media (width <= 760px) { .a { grid-template-columns: repeat(3, 1fr); } } @media (width < 48em) { .b { grid-template-columns: repeat(3, 1fr); } } @media (760px >= width) { .c { grid-template-columns: repeat(3, 1fr); } } @media (width >= 600px) and (width <= 900px) { .d { grid-template-columns: repeat(3, 1fr); } }',
    body: SECTION3('a') + SECTION3('b') + SECTION3('c') + SECTION3('d'),
  })],
  ['side bars that are not rounded accent boxes: a full hairline frame, a dashed edge, a square divider, a quote, a selected tab and a ::before bar', page({
    css: '.frame { border-radius: 12px; border: 1px solid var(--lp-ink); } .perf { border-radius: 12px; border-left: 4px dashed var(--lp-ink); } .rule { border-radius: 0; border-left: 4px solid var(--lp-ink); } blockquote { border-radius: 8px; border-left: 4px solid var(--lp-ink); } .tab { border-radius: 8px; border-bottom: 3px solid var(--lp-ink); } .pin { border-radius: 8px; } .pin::before { border-left: 4px solid var(--lp-ink); } .thin { border-radius: 8px; border-left: 2px solid var(--lp-ink); }',
    body: '<section><h2>確認</h2><div class="frame">枠</div><div class="perf">切り取り線</div><div class="rule">区切り</div><blockquote>朝に揃う</blockquote><div role="tablist"><button type="button" role="tab" class="tab" aria-selected="true">点検表</button></div><div class="pin">印</div><div class="thin">細い線</div></section>',
  })],
  ['wide tracking kept for vertical Mincho, a 5-char brand, a Latin wordmark, SVG text and 0.08em body text', page({
    css: '.vt { writing-mode: vertical-rl; letter-spacing: 0.3em; } .brand { letter-spacing: 0.3em; } .wordmark { letter-spacing: 0.28em; } .ring text { letter-spacing: 0.2em; } .body { letter-spacing: 0.08em; }',
    body: '<section><h2 class="vt">土岐の窯でひとつずつ挽く器</h2><p class="brand">白樺設計室</p><a class="wordmark" href="#top">MIZUHO CABIN</a><svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><text>美濃焼の窯元から届く器</text></svg><p class="body">紙の点検表を班長がタブレットで記録します</p></section>',
  })],
  ['valid ARIA references, a <nav> named by its content, a native <dialog> and a hand-built modal inside [data-ui-preview]', page({
    body: '<header><nav aria-label="主要なページ"><a href="#a">料金</a></nav></header><section aria-labelledby="plan-title"><h2 id="plan-title">料金</h2><form><label for="mail">メール</label><input id="mail" type="email" aria-describedby="mail-hint"><p id="mail-hint">会社のアドレス</p></form><dialog id="confirm" aria-labelledby="confirm-title"><h3 id="confirm-title">予約の確認</h3></dialog><div data-ui-preview><div role="dialog" aria-label="設定">画面</div></div></section>',
  })],
  ['an English page without Japanese heading wrapping', page({ lang: 'en', wrapCss: false, hero: OK_HERO.replace(/<span class="ib">|<\/span>/g, '') })],
];
for (const [label, html] of NEGATIVE) {
  const list = checkHtml(html);
  const s = summarize(list);
  expect(s.fail === 0 && s.warn === 0, `clean: ${label}`, report(list));
}
{
  const list = checkHtml(page({ meta: false }), { catalogBlock: true });
  expect(summarize(list).fail === 0, 'clean: --catalog-block (alias of --catalog-part) makes the hashtag meta optional', report(list));
  const partial = checkHtml(page({ tags: '#corporate #brand-site #typography-led #scroll-choreography #sharp-grid' }), { catalogPart: true });
  expect(summarize(partial).fail === 0, 'clean: a parts catalog may tag only some axes', report(partial));
  const noHero = page({ meta: false, hero: `<header class="cat-head"><p>landing-humanizer パーツ 5／6</p></header><section><h2>タイムテーブル</h2><p>${'時刻と演題と登壇者と会場'.repeat(12)}</p></section>` });
  const nh = checkHtml(noHero, { catalogPart: true }).filter((f) => f.rule === 'hero-copy-and-assure-clutter');
  expect(!nh.length, 'clean: --catalog-part treats a file without [data-hero] as having no hero', report(nh));
  const stamp = page({ meta: false, css: '.kpi { display: grid; grid-template-columns: repeat(4, 1fr); } .kpi > div { border-left: 1px solid var(--lp-ink); }', body: '<section><div class="kpi"><div>拠点 218</div><div>国 3</div><div>年 12</div><div>人 40</div></div></section><section><table><tr><td>表</td></tr></table></section><section><dl><dt>a</dt><dd>b</dd></dl></section><section><details><summary>q</summary>a</details></section>' });
  const pageOnly = checkHtml(stamp, { catalogPart: true }).filter((f) => ['under-hero-kpi-stamp', 'table-heavy-page-ratio'].includes(f.rule));
  expect(!pageOnly.length, 'clean: --catalog-part skips the page-level rules 28 and 29', report(pageOnly));
  const waived = checkHtml(page({ css: '.cards { grid-template-columns: repeat(3, 1fr); }', body: SECTION3() + SECTION3() }), { allow: ['stacked-three-card-grids'] });
  const s = summarize(waived);
  expect(s.fail === 0 && s.waived >= 1 && waived.every((f) => f.severity === 'WAIV'), '--allow stacked-three-card-grids waives the finding (WAIV)', report(waived));
}

// CLI contract: exit codes, summary line, JSON, multiple files.
const work = mkdtempSync(join(tmpdir(), 'landing-humanizer-tests-'));
process.on('exit', () => rmSync(work, { recursive: true, force: true }));
const cli = (...args) => spawnSync(process.execPath, [CHECKER, ...args], { encoding: 'utf8' });
const cleanFile = join(work, 'clean.html');
const dirtyFile = join(work, 'dirty.html');
writeFileSync(cleanFile, page());
writeFileSync(dirtyFile, page({ body: '<section><h2>✨ 特長</h2></section>' }));
{
  const r = cli(cleanFile);
  expect(r.status === 0 && /^FAIL 0 \/ WARN 0$/m.test(r.stdout) && /^LANDING_HUMANIZER_CHECK_SUMMARY\tPASS\tfail=0\twarn=0\tfiles=1$/m.test(r.stdout),
    'CLI: clean file exits 0 with FAIL 0 / WARN 0 and a PASS summary line', r.stdout + r.stderr);
  const d = cli(cleanFile, dirtyFile);
  expect(d.status === 1 && /^LANDING_HUMANIZER_CHECK_SUMMARY\tFAIL\tfail=1\twarn=0\tfiles=2$/m.test(d.stdout),
    'CLI: two files, one dirty, exit 1 with fail=1 files=2', d.stdout + d.stderr);
  const a = cli('--allow', 'emoji-as-feature-icon', dirtyFile);
  expect(a.status === 0 && /^WAIV emoji-as-feature-icon /m.test(a.stdout) && /^FAIL 0 \/ WARN 0 \/ WAIV 1$/m.test(a.stdout),
    'CLI: --allow prints WAIV and exits 0', a.stdout + a.stderr);
  const j = cli('--json', dirtyFile);
  let parsed = null;
  try { parsed = JSON.parse(j.stdout); } catch { /* reported below */ }
  expect(j.status === 1 && parsed?.summary?.fail === 1 && parsed.files?.[0]?.findings?.[0]?.rule === 'emoji-as-feature-icon',
    'CLI: --json prints parseable JSON with the summary and findings', j.stdout + j.stderr);
  const missing = cli(join(work, 'missing.html'));
  expect(missing.status === 2, 'CLI: an unreadable file exits 2', missing.stdout + missing.stderr);
  const badAllow = cli('--allow', 'no-such-rule', cleanFile);
  expect(badAllow.status === 2, 'CLI: an unknown --allow rule ID exits 2', badAllow.stdout + badAllow.stderr);
  const none = cli();
  expect(none.status === 2, 'CLI: no file argument exits 2', none.stdout + none.stderr);

  // --partial-preview: a design option mock (header, hero, chapter 2) skips only table-heavy-page-ratio.
  const tableMock = page({ body: '<section><h2>料金</h2><table><tr><th>ライト</th><td>月980円</td></tr><tr><th>標準</th><td>月1,480円</td></tr></table></section><section><h2>会社</h2><dl><dt>所在地</dt><dd>横浜市中区海岸通</dd><dt>設立</dt><dd>2014年</dd></dl></section><section><h2>質問</h2><details><summary>試用はできますか</summary><p>2週間使えます。</p></details></section><section><h2>写真</h2></section>' });
  const full = checkHtml(tableMock).map((f) => f.rule);
  const partial = checkHtml(tableMock, { partialPreview: true }).map((f) => f.rule);
  expect(full.includes('table-heavy-page-ratio') && !partial.includes('table-heavy-page-ratio')
    && JSON.stringify(full.filter((r) => r !== 'table-heavy-page-ratio')) === JSON.stringify(partial),
    'checkHtml partialPreview skips table-heavy-page-ratio only; the normal check still reports it', `${full} | ${partial}`);
  const dirtyPartial = checkHtml(page({ body: '<section><h2>✨ 特長</h2></section>' }), { partialPreview: true });
  expect(dirtyPartial.some((f) => f.rule === 'emoji-as-feature-icon' && f.severity === 'FAIL'), 'the other rules still FAIL under --partial-preview');
  const tableFile = join(work, 'table-mock.html');
  writeFileSync(tableFile, tableMock);
  const pNormal = cli(tableFile);
  const pPartial = cli('--partial-preview', tableFile);
  const pClean = cli('--partial-preview', cleanFile);
  const pJson = cli('--json', '--partial-preview', cleanFile);
  expect(pNormal.status === 1 && /table-heavy-page-ratio/.test(pNormal.stdout) && pPartial.status === 0 && !/table-heavy-page-ratio/.test(pPartial.stdout)
    && /^LANDING_HUMANIZER_CHECK_SUMMARY\tPASS \(partial-preview\)\tfail=0\twarn=0\tfiles=1$/m.test(pClean.stdout)
    && JSON.parse(pJson.stdout).summary.partialPreview === true,
    'CLI: --partial-preview exempts the table ratio, marks the summary as PASS (partial-preview), and the normal run still fails', pNormal.stdout + pPartial.stdout + pClean.stdout);

  // section-footnote-disclaimer also catches BRIEF.md markers and memos (FAIL) and as-of notes (WARN).
  const memoRules = (body) => checkHtml(page({ body })).filter((f) => f.rule === 'section-footnote-disclaimer');
  for (const [label, body] of [
    ['[確定]', '<section><h2>実績</h2><ul><li>[確定] 技術記事 81本</li></ul></section>'],
    ['[確定:', '<section><h2>実績</h2><ul><li>導入 12社 [確定: 営業資料]</li></ul></section>'],
    ['[補完案]', '<section><h2>進め方</h2><ul><li>週1回の確認 [補完案]</li></ul></section>'],
    ['[仮置き', '<section><h2>料金</h2><ul><li>月額 30万円[仮置き]</li></ul></section>'],
    ['[要確認]', '<section><h2>体制</h2><ul><li>専任 2名 [要確認]</li></ul></section>'],
    ['[Confirmed]', '<section><h2>実績</h2><ul><li>[Confirmed] 81 articles</li></ul></section>'],
    ['[Proposed]', '<section><h2>進め方</h2><ul><li>週1回の確認 [Proposed]</li></ul></section>'],
    ['[Synthetic', '<section><h2>声</h2><ul><li>[Synthetic quote] 現場が楽になった</li></ul></section>'],
    ['（出典：…）', '<section><h2>実績</h2><ul><li>技術記事 81本（出典：公開ブログ）</li></ul></section>'],
    ['(Source: …)', '<section><h2>実績</h2><ul><li>81 articles (Source: company blog)</li></ul></section>'],
    ['2026年12月確認', '<section><h2>実績</h2><ul><li>技術記事 81本 2026年12月確認</li></ul></section>'],
    ['a marker split by <strong>', '<section><h2>実績</h2><ul><li>[<strong>確定</strong>] 技術記事 81本</li></ul></section>'],
  ]) {
    const got = memoRules(body);
    expect(got.length === 1 && got[0].severity === 'FAIL' && /Script memo/.test(got[0].message), `section-footnote-disclaimer FAILs a script memo left on the page: ${label}`, JSON.stringify(got));
  }
  const memoClean = memoRules('<section><h2>点検</h2><ul><li>扉の開閉 <span class="pill">要確認</span></li><li>確認日 2026年12月</li></ul></section>'
    + '<!-- [確定] 営業資料 2026年12月確認 --><script>const note = "[補完案]（出典：資料）";</script>'
    + '<details id="demo-controls" data-demo-controls><summary>表示切替</summary><p>[仮置き] 料金</p></details>');
  expect(memoClean.length === 0, 'section-footnote-disclaimer spares a bare 要確認 status, comments, scripts and #demo-controls', JSON.stringify(memoClean));
  const asOf = memoRules('<section><h2>実績</h2><ul><li>技術記事 81本（2026年12月時点）</li><li>拠点 4か所 (令和8年現在)</li></ul></section>');
  expect(asOf.length === 2 && asOf.every((f) => f.severity === 'WARN' && /As-of note/.test(f.message)),
    'section-footnote-disclaimer WARNs a parenthesised as-of note (2026年12月時点, 令和8年現在)', JSON.stringify(asOf));
  const asOfSkip = memoRules('<section><h2>実績</h2><details><summary>集計の基準</summary><p>記事数（2026年12月時点）</p></details>'
    + '<p><time datetime="2026-12">（2026年12月時点）</time></p><div data-ui-preview><p>売上（2026年12月現在）</p></div></section>'
    + '<footer><p>掲載情報（2026年12月時点）</p></footer>');
  expect(asOfSkip.length === 0, 'the as-of WARN skips <details>, <time>, [data-ui-preview] and <footer>', JSON.stringify(asOfSkip));
  const asOfFile = join(work, 'as-of.html');
  writeFileSync(asOfFile, page({ body: '<section><h2>実績</h2><ul><li>技術記事 81本（2026年12月時点）</li></ul></section>' }));
  const asOfCli = cli(asOfFile);
  expect(asOfCli.status === 0 && /^WARN section-footnote-disclaimer /m.test(asOfCli.stdout) && /^FAIL 0 \/ WARN 1$/m.test(asOfCli.stdout),
    'CLI: an as-of note alone is a WARN and exits 0', asOfCli.stdout + asOfCli.stderr);

  // A hero without a video file may carry an interactive <canvas> instead of a still poster.
  const canvasHero = checkHtml(page({ tags: '#brand-site #btob #ui-diagram-led #immersive-hero #dark-precision',
    hero: '<section data-hero class="hero"><canvas data-hero-field width="1440" height="900" aria-hidden="true"></canvas><h1><span class="ib">判断の速さを</span><span class="ib">設計する</span></h1></section>' }));
  expect(!canvasHero.some((f) => f.rule === 'abstract-hero-no-visual'), 'abstract-hero-no-visual accepts a <canvas> hero', JSON.stringify(canvasHero.map((f) => f.rule)));

  // Copy roles. 1: a logo-only hero (No tagline) over full-bleed film, no scrim, no phrase wrapping, the logo repeated in the header.
  const brief = (rows) => rows.map((f) => `${f.severity} ${f.rule} ${f.message}`).join('\n');
  const LOGO = (cls = '') => `<img data-brand-logo${cls} src="assets/logo.svg" alt="SUSgallery" width="240" height="60">`;
  const filmHero = (inner) => `<section data-hero class="hero">
  <div class="hero__media" data-hero-media="bleed"><video autoplay muted loop playsinline poster="assets/polish.jpg" src="assets/polish.mp4" aria-hidden="true"></video></div>
  ${inner}
  <button type="button" data-video-toggle aria-label="動画を一時停止"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg></button>
</section>`;
  const PRODUCTS = `<section><h2>Products</h2><ul class="products">
  <li><img src="assets/tumbler.jpg" alt="真空断熱の二重構造のタンブラー" width="600" height="600"><span>Tumbler 300</span></li>
  <li><img src="assets/mug.jpg" alt="艶消しの表面のマグカップ" width="600" height="600"><span>Mug 350</span></li>
</ul></section>`;
  const logoPage = (inner, extra = '') => page({ wrapCss: false, tags: '#brand-site #btoc #physical-product #video-loop #subtle-motion #sharp-grid',
    hero: `<header class="site">${LOGO()}<nav aria-label="メイン"><a href="#products">Products</a></nav></header>\n${filmHero(inner)}`,
    body: PRODUCTS + extra });
  const logoOnly = checkHtml(logoPage(`<h1 class="hero__logo">${LOGO()}</h1>`));
  expect(logoOnly.length === 0, 'copy role No tagline: a logo-only hero over full-bleed film, with no scrim and no phrase wrapping, passes FAIL 0 / WARN 0', brief(logoOnly));
  const textOnFilm = checkHtml(logoPage('<h1>湯を注ぐ朝</h1>'));
  expect(textOnFilm.filter((f) => f.rule === 'hero-media-without-scrim').length === 1 && textOnFilm.length === 1,
    'hero-media-without-scrim still FAILs text copy laid on full-bleed film without a scrim', brief(textOnFilm));
  for (const [label, extra] of [
    ['言葉の役割: キャッチなし in the body', '<section><h2>Story</h2><p>言葉の役割: キャッチなし</p></section>'],
    ['キャッチなし（ロゴのみ） in the body', '<section><h2>Story</h2><p>キャッチなし（ロゴのみ）</p></section>'],
    ['No tagline (...) in the body', '<section><h2>Story</h2><p>No tagline (logo and film only)</p></section>'],
    ['キャッチなし in an image alt', '<section><h2>Story</h2><img src="assets/hands.jpg" alt="キャッチなし（ロゴと映像のみ）" width="800" height="600"></section>'],
    ['Copy role: in an aria-label', '<section aria-label="Copy role: No tagline"><h2>Story</h2></section>'],
    ['素材メモ（非掲載） in the body', '<section><h2>Story</h2><p>素材メモ（非掲載）: 創業年と工房の所在地</p></section>'],
    ['素材メモ: in an image alt', '<section><h2>Story</h2><img src="assets/hands.jpg" alt="素材メモ: 研磨の工程" width="800" height="600"></section>'],
    ['COPY-pass1-B in the body', '<section><h2>Story</h2><p>COPY-pass1-B 第2章の仮コピー</p></section>'],
    ['演出メモ in the body', '<section><h2>Story</h2><p>演出メモ: 刃先の光で切り替える</p></section>'],
    ['Direction note: in the body', '<section><h2>Story</h2><p>Direction note: cut on the blade glint</p></section>'],
    ['COPY-pass1-A in an image alt', '<section><h2>Story</h2><img src="assets/hands.jpg" alt="COPY-pass1-A の場面" width="800" height="600"></section>'],
    ['演出メモ in an aria-label', '<section aria-label="演出メモ 刃先の光"><h2>Story</h2></section>'],
    ['Direction note: in an image alt', '<section><h2>Story</h2><img src="assets/hands.jpg" alt="Direction note: slow push-in" width="800" height="600"></section>'],
  ]) {
    const got = checkHtml(logoPage(`<h1 class="hero__logo">${LOGO()}</h1>`, extra)).filter((f) => f.rule === 'section-footnote-disclaimer');
    expect(got.length === 1 && got[0].severity === 'FAIL', `section-footnote-disclaimer FAILs a production direction left on the page: ${label}`, brief(got));
  }
  const natural = checkHtml(logoPage(`<h1 class="hero__logo">${LOGO()}</h1>`, '<section><h2>Story</h2><p>職人が一点ずつ磨く</p><img src="assets/hands.jpg" alt="鏡面に磨く職人の手元" width="800" height="600"></section>'));
  expect(natural.length === 0, 'a natural caption and alt next to the logo-only hero stay clean', brief(natural));

  // 2: plain navigation headings with photos and concrete facts (Navigation heading).
  const navPage = checkHtml(page({ wrapCss: false, tags: '#corporate #btob #consulting-firm #photo-heavy #subtle-motion #editorial-mincho',
    hero: `<section data-hero class="hero"><h1>みなと設計室</h1>${IMG('assets/office.jpg')}</section>`,
    body: `<section><h2>代表者紹介</h2>${IMG('assets/portrait.jpg').replace('朝の作業台', '図面を確かめる代表')}<p>港区の倉庫を事務所に改装して12年</p></section>
<section><h2>支援事例</h2><ul><li>物流倉庫の改修 2025年竣工</li><li>保育園の増築 2024年竣工</li></ul></section>
<section><h2>WORKS</h2>${IMG('assets/work-1.jpg').replace('朝の作業台', '木の梁を見せた保育園の遊戯室')}${IMG('assets/work-2.jpg').replace('朝の作業台', '天窓から光が落ちる倉庫の事務所')}</section>` }));
  expect(navPage.length === 0, 'copy role Navigation heading: 代表者紹介, 支援事例 and WORKS with photos and facts pass FAIL 0 / WARN 0 without phrase wrapping', brief(navPage));

  // 3: an acquisition page (Persuasive heading) with a long Japanese h1, two actions, an honest comparison and conditions beside the price.
  const lpHero = (h1) => `<section data-hero class="hero">
  <h1>${h1}</h1>
  <div data-ui-preview class="preview"><p>点検表 A-12 ライン 3</p></div>
  <a class="btn btn-primary" href="#apply">導入相談を申し込む</a><a class="btn" href="#doc">資料を受け取る</a>
</section>`;
  const LP_BODY = `<section><h2>いまの方法との違い</h2><table data-comparison><tr><th></th><th>紙の点検表</th><th>このサービス</th></tr><tr><th>集計</th><td>月末に事務所で転記</td><td>記録した日に集計</td></tr></table></section>
<section><h2>料金</h2><ul class="price"><li>月額 3万円</li><li>10拠点まで、初期設定費は別</li></ul></section>
<section id="apply"><h2>導入相談</h2><form><label for="mail">メールアドレス</label><input id="mail" type="email"><button type="submit">相談を申し込む</button></form></section>`;
  const LONG_H1 = '<span class="ib">紙の点検表を、</span><span class="ib">その日のうちに</span><span class="ib">集計できる帳票へ</span>';
  const lpOk = checkHtml(page({ hero: lpHero(LONG_H1.replace(/<span class="ib">|<\/span>/g, '')), body: LP_BODY }));
  expect(lpOk.length === 0, 'copy role Persuasive heading: an acquisition page with phrase-wrapped long h1, two actions, an honest comparison and conditions beside the price passes FAIL 0 / WARN 0', brief(lpOk));
  const lpIb = checkHtml(page({ wrapCss: false, css: '.ib { display: inline-block; }', hero: lpHero(LONG_H1), body: LP_BODY }));
  expect(lpIb.length === 0, 'the same acquisition page passes with .ib phrase chunks when .ib { display: inline-block } is defined', brief(lpIb));
  const lpIbUnstyled = checkHtml(page({ wrapCss: false, hero: lpHero(LONG_H1), body: LP_BODY }));
  expect(lpIbUnstyled.length === 1 && lpIbUnstyled[0].rule === 'missing-japanese-heading-wrap' && lpIbUnstyled[0].severity === 'FAIL',
    'missing-japanese-heading-wrap FAILs <span class="ib"> when .ib has no display: inline-block CSS rule', brief(lpIbUnstyled));
  const lpNoWrap = checkHtml(page({ wrapCss: false, hero: lpHero(LONG_H1.replace(/<span class="ib">|<\/span>/g, '')), body: LP_BODY }));
  expect(lpNoWrap.length === 1 && lpNoWrap[0].rule === 'missing-japanese-heading-wrap', 'missing-japanese-heading-wrap still FAILs a long Japanese h1 without phrase wrapping', brief(lpNoWrap));
  const lpPoem = checkHtml(page({ hero: lpHero('次世代の点検プラットフォームでビジネスを加速'), body: LP_BODY }));
  expect(lpPoem.some((f) => f.rule === 'ai-poem-headline'), 'ai-poem-headline still FAILs 次世代の on an acquisition page', brief(lpPoem));
}

// Round 8: the expression ceiling is lifted for finished pages, and a run of ruled text lists FAILs.
{
  const brief = (list) => list.map((f) => `${f.severity} ${f.rule}: ${f.message}`).join(' | ') || '(no findings)';
  const CRAFT_TAGS = '#brand-site #btoc #physical-product #photo-heavy #interactive-ui #natural-warm';
  const CRAFT_CSS = `:root { --sumi: #1c1a17; --kinari: #f3ede1; --bengara: #8a3b2a; }
.craft { background: var(--kinari); color: var(--sumi); }
.stamp { color: var(--bengara); animation: press 2.4s ease-in-out infinite; }
@keyframes press { 0% { transform: translateY(0); } 45% { transform: translateY(-36px); } 100% { transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) { .stamp { animation: none; } }`;
  const CRAFT_HERO = `<div class="hero"><h1>手で削る、百年の木型</h1>${IMG('assets/kigata.jpg').replace('朝の作業台', '木型を削る職人の手元')}</div>`;
  const CRAFT_BODY = `<section class="craft"><h2>工房の仕事</h2>${IMG('assets/sakura.jpg').replace('朝の作業台', '三年寝かせた桜の板')}<p>桜の木を三年寝かせます。図面は使いません。型ごとに刃を研ぎ直します。</p></section>
<section><h2>沿革</h2><p>1972年に世界初の樹脂木型を開発</p></section>
<section><h2>型押しの実演</h2><div data-ui-preview class="press"><span class="stamp">押印</span><p>型 No.12 杉</p></div></section>`;
  const craft = (over = {}) => page({ tags: CRAFT_TAGS, css: CRAFT_CSS + (over.css || ''), hero: CRAFT_HERO, body: CRAFT_BODY + (over.body || '') });
  const ok = checkHtml(craft());
  const warnRules = ok.filter((f) => f.severity === 'WARN').map((f) => f.rule).sort();
  expect(!ok.some((f) => f.severity === 'FAIL') && warnRules.join() === 'prose-paragraph-overbudget,ungrounded-hype-statistic',
    'a craft brand page with a :root hex palette, a 3-stop stamp demo, <div class="hero">, a 3-sentence <p> and 世界初 in its history gives FAIL 0 and only the two expected WARNs', brief(ok));
  for (const [label, over, rule] of [
    ['a raw hex on .btn', { css: '.btn { background: #123456; }' }, 'hardcoded-hex-outside-tokens'],
    ['a 40px .reveal travel', { css: '.reveal { opacity: 0; transform: translateY(40px); transition: transform 600ms; }' }, 'excessive-reveal-motion'],
    ['No.1 in the copy', { body: '<section><h2>評価</h2><p>木型の満足度 No.1</p></section>' }, 'ungrounded-hype-statistic'],
    ['three ruled text-list sections in a row (descendant selector .rows li)', { css: '.rows li { border-bottom: 1px solid var(--lp-ink); }',
      body: ['方針', '体制', '進め方'].map((h) => `<section><h2>${h}</h2><ul class="rows"><li>要件を一緒に決める</li><li>週に一度見直す</li></ul></section>`).join('') }, 'repeated-hairline-row-sections'],
  ]) {
    const got = checkHtml(craft(over));
    expect(got.some((f) => f.rule === rule && f.severity === 'FAIL'), `the same craft page still FAILs ${rule} for ${label}`, brief(got));
  }
  const drawerScoped = checkHtml(craft({ css: '.drawer li { border-bottom: 1px solid var(--lp-ink); }',
    body: ['方針', '体制', '進め方'].map((h) => `<section><h2>${h}</h2><ul><li>要件を一緒に決める</li><li>週に一度見直す</li></ul></section>`).join('') }));
  expect(!drawerScoped.some((f) => f.rule === 'repeated-hairline-row-sections'),
    'repeated-hairline-row-sections checks ancestor compounds so .drawer li borders do not spill onto plain lists', brief(drawerScoped));

  // Custom property palettes: allowed on a finished page, still a FAIL in a parts catalog.
  const palette = page({ css: ':root { --sumi: #1c1a17; } .scope { --line: #c8bfae; border-top: 1px solid var(--line); }' });
  expect(!checkHtml(palette).some((f) => f.rule === 'hardcoded-hex-outside-tokens'), 'hex inside custom property declarations (:root and a scope) passes on a finished page', brief(checkHtml(palette)));
  expect(checkHtml(palette, { catalogPart: true }).some((f) => f.rule === 'hardcoded-hex-outside-tokens' && f.severity === 'FAIL'),
    'the same custom property hex still FAILs with --catalog-part', brief(checkHtml(palette, { catalogPart: true })));
  const mixed = checkHtml(page({ css: '.card { --line: #c8bfae; color: #123456; }' })).filter((f) => f.rule === 'hardcoded-hex-outside-tokens');
  expect(mixed.length === 1 && mixed[0].excerpt.includes('#123456'), 'a plain property hex next to a custom property hex still FAILs once', brief(mixed));

  // Motion: only a reveal or a two-stop entrance keeps the 16px budget.
  const RM = '@media (prefers-reduced-motion: reduce) { * { animation: none; } }';
  for (const [label, css, want] of [
    ['a 3-stop looping UI demonstration', '@keyframes hold { 0% { transform: translateY(0); } 50% { transform: translateY(-40px); } 100% { transform: translateY(0); } } [data-ui-preview] .card { animation: hold 3s infinite; }', 0],
    ['a two-stop entrance @keyframes', '@keyframes rise { from { transform: translateY(40px); } to { transform: none; } } .fade { animation: rise 600ms; }', 1],
    ['a 3-stop @keyframes used by .reveal', '@keyframes pop { 0% { transform: translateY(40px); } 60% { transform: translateY(-4px); } 100% { transform: none; } } .reveal { animation: pop 600ms; }', 1],
  ]) {
    const got = checkHtml(page({ css: css + RM })).filter((f) => f.rule === 'excessive-reveal-motion' && f.severity === 'FAIL');
    expect(got.length === want, `excessive-reveal-motion ${want ? 'FAILs' : 'spares'} ${label}`, brief(got));
  }

  // Prose: a small overrun WARNs, heavy prose FAILs.
  const sev = (html) => checkHtml(html).filter((f) => f.rule === 'prose-paragraph-overbudget').map((f) => f.severity).join(' ');
  const inSection = (inner) => page({ body: `<section><h2>特長</h2><div class="row">${inner}</div></section>` });
  for (const [label, inner, want] of [
    ['<p> with three sentences', '<p>紙を取り込めます。手順は変わりません。朝に揃います。</p>', 'WARN'],
    ['<p> of 100 chars', `<p>${'帳票の写真から入力画面を作り現場の班長が'.repeat(5)}</p>`, 'WARN'],
    ['<p> with four sentences', '<p>紙を取り込めます。手順は変わりません。朝に揃います。月末が楽です。</p>', 'FAIL'],
    ['<p> of 180 chars', `<p>${'帳票の写真から入力画面を作り現場の班長が'.repeat(9)}</p>`, 'FAIL'],
    ['<li> with two sentences', '<ul><li>紙を取り込めます。手順は変わりません。</li></ul>', 'WARN'],
    ['<li> with three sentences', '<ul><li>紙を取り込めます。手順は変わりません。朝に揃います。</li></ul>', 'FAIL'],
  ]) expect(sev(inSection(inner)) === want, `prose-paragraph-overbudget reports ${want} for ${label}`, sev(inSection(inner)) || '(none)');
  const sentences = (n) => Array.from({ length: n }, (_, i) => `<p>手順${i + 1}を確かめます。</p>`).join('');
  expect(sev(inSection(sentences(12))) === 'WARN', 'prose-paragraph-overbudget WARNs 12 sentences across the page', sev(inSection(sentences(12))));
  expect(sev(inSection(sentences(21))) === 'FAIL', 'prose-paragraph-overbudget FAILs 21 sentences across the page', sev(inSection(sentences(21))));
  // The page-level WARN limit follows the chapter count: min(14, max(8, 2 x top-level non-hero sections)).
  const chapters = (n, total) => page({ body: Array.from({ length: n }, (_, i) => {
    const share = Math.floor(total / n) + (i < total % n ? 1 : 0);
    return `<section><h2>第${i + 1}章</h2>${Array.from({ length: share }, (_, j) => `<p>手順${i + 1}-${j + 1}を確かめます。</p>`).join('')}</section>`;
  }).join('') });
  expect(sev(chapters(7, 12)) === '', 'prose-paragraph-overbudget spares 12 sentences on a page with 7 chapters below the hero (limit 14)', sev(chapters(7, 12)) || '(none)');
  expect(sev(chapters(3, 12)) === 'WARN', 'prose-paragraph-overbudget WARNs 12 sentences on a page with 3 chapters below the hero (limit 8)', sev(chapters(3, 12)) || '(none)');
  expect(sev(chapters(7, 15)) === 'WARN', 'prose-paragraph-overbudget caps the limit at 14 even with 7 chapters', sev(chapters(7, 15)) || '(none)');
  expect(sev(chapters(7, 21)) === 'FAIL', 'prose-paragraph-overbudget FAILs 21 sentences on a 7-chapter page', sev(chapters(7, 21)) || '(none)');
  const nested = page({ body: `<section><h2>第1章</h2>${Array.from({ length: 6 }, (_, i) => `<section><h3>項${i + 1}</h3></section>`).join('')}${sentences(12)}</section>` });
  expect(sev(nested) === 'WARN', 'prose-paragraph-overbudget counts only top-level sections, not sections nested in a chapter', sev(nested) || '(none)');
  const bqSev = (text) => sev(page({ body: `<section><h2>導入事例</h2><blockquote>${text}<cite>品質保証部</cite></blockquote></section>` }));
  expect(bqSev(`${'点検表の転記がなくなり月末の'.repeat(6)}`) === 'WARN', 'prose-paragraph-overbudget WARNs a <blockquote> of 84 chars', bqSev(`${'点検表の転記がなくなり月末の'.repeat(6)}`));
  expect(bqSev(`${'点検表の転記がなくなり月末の'.repeat(10)}`) === 'FAIL', 'prose-paragraph-overbudget FAILs a <blockquote> over 120 chars', bqSev(`${'点検表の転記がなくなり月末の'.repeat(10)}`));

  // Hype: 〜初 WARNs, superlatives still FAIL.
  const hype = (text) => checkHtml(page({ body: `<section><h2>沿革</h2><p>${text}</p></section>` })).filter((f) => f.rule === 'ungrounded-hype-statistic').map((f) => f.severity).join(' ');
  for (const [text, want] of [['1972年に世界初の樹脂木型を開発', 'WARN'], ['業界初の自動検品', 'WARN'], ['国内最大級の工房', 'FAIL'], ['日本最大級の窯', 'FAIL']]) {
    expect(hype(text) === want, `ungrounded-hype-statistic reports ${want} for 「${text}」`, hype(text) || '(none)');
  }

  // Hero: a <header class="hero"> before the first <section> is the hero, not chapter 2.
  const classedHero = checkHtml(page({ hero: `<header class="hero"><h1>現場帳票</h1>${IMG('assets/ledger.jpg')}</header>`, body: '<section><h2>特長</h2><p>紙を取り込めます</p></section>' }));
  expect(!classedHero.some((f) => f.rule === 'abstract-hero-no-visual'), 'abstract-hero-no-visual reads a <header class="hero"> with a photo as the hero instead of the next <section>', brief(classedHero));
  const bareHero = checkHtml(page({ hero: '<div class="hero"><h1>現場帳票</h1></div>', body: `<section><h2>特長</h2>${IMG('assets/ledger.jpg')}</section>` }));
  expect(bareHero.some((f) => f.rule === 'abstract-hero-no-visual'), 'abstract-hero-no-visual FAILs a <div class="hero"> with only an h1 even when chapter 2 has a photo', brief(bareHero));
  const notHero = checkHtml(page({ hero: '<div class="hero-note"><h1>現場帳票</h1></div>', body: `<section><h2>特長</h2>${IMG('assets/ledger.jpg')}</section>` }));
  expect(!notHero.some((f) => f.rule === 'abstract-hero-no-visual'), 'a class that only contains the word hero (hero-note) is not the hero', brief(notHero));

  // repeated-hairline-row-sections: a visual, a table or a form inside the run breaks it; catalogs and partial previews are exempt.
  const ROW = (h) => `<section><h2>${h}</h2><ul class="rows"><li class="rule-row">要件を一緒に決める</li><li class="rule-row">週に一度見直す</li></ul></section>`;
  const hairline = (middle) => page({ css: 'li.rule-row { border-top: 1px solid var(--lp-ink); }', body: ROW('方針') + middle + ROW('進め方') });
  const hits = (html, opts) => checkHtml(html, opts).filter((f) => f.rule === 'repeated-hairline-row-sections');
  expect(hits(hairline(ROW('体制'))).length === 1 && hits(hairline(ROW('体制')))[0].severity === 'FAIL', 'repeated-hairline-row-sections FAILs once for three ruled text-list sections', brief(hits(hairline(ROW('体制')))));
  for (const [label, middle] of [
    ['a photo', `<section><h2>体制</h2>${IMG('assets/team.jpg')}<ul class="rows"><li class="rule-row">要件を決める</li><li class="rule-row">見直す</li></ul></section>`],
    ['a table', '<section><h2>体制</h2><table><tr><th>役割</th><td>設計</td></tr></table></section>'],
    ['a [data-ui-preview]', '<section><h2>体制</h2><div data-ui-preview><ul class="rows"><li class="rule-row">ログ 1</li><li class="rule-row">ログ 2</li></ul></div></section>'],
    ['a section without rules', '<section><h2>体制</h2><ul><li>要件を決める</li><li>見直す</li></ul></section>'],
  ]) expect(!hits(hairline(middle)).length, `repeated-hairline-row-sections spares the run broken by ${label}`, brief(hits(hairline(middle))));
  expect(!hits(hairline(ROW('体制')), { catalogPart: true }).length, 'repeated-hairline-row-sections is skipped with --catalog-part', '');
  expect(!hits(hairline(ROW('体制')), { partialPreview: true }).length, 'repeated-hairline-row-sections is skipped with --partial-preview', '');
  const borderBottom = page({ css: '.rows article { border-bottom: 1px solid var(--lp-ink); }', body: ['方針', '体制', '進め方'].map((h) => `<section><h2>${h}</h2><div class="rows"><article>要件を決める</article><article>見直す</article></div></section>`).join('') });
  expect(hits(borderBottom).length === 1, 'repeated-hairline-row-sections also reads <article> rows ruled with border-bottom', brief(hits(borderBottom)));
}

// ---------------------------------------------------------------------------
section('# 4. Parts catalogs and showcases pass under all 10 token sets');
// ---------------------------------------------------------------------------
function swapTokens(html, region) {
  const begin = html.indexOf('/* TOKENS:BEGIN');
  const endMarker = '/* TOKENS:END */';
  const end = html.indexOf(endMarker, begin);
  if (begin < 0 || end < 0) return null;
  return html.slice(0, begin) + region + html.slice(end + endMarker.length);
}
const base = (rel) => rel.replace(/^.*\/|\.html$/g, '');
const pages = [
  ...PART_FILES.map(([rel, , token, ids, tags]) => ({ kind: 'parts', rel, token, ids, tags, keys: [base(rel)] })),
  ...SHOWCASES.map(([id, rel, token, parts, tags]) => ({ kind: 'showcase', rel, token, ids: [...new Set(parts.split(' '))], tags, keys: [base(rel), id] })),
];
if (ONLY_PAGES.length) {
  const unknownKeys = ONLY_PAGES.filter((k) => !pages.some((p) => p.keys.includes(k)));
  expect(!unknownKeys.length, `ONLY_PAGES=${ONLY_PAGES.join(',')} names known part files or showcases`, `unknown: ${unknownKeys.join(' ')}`);
  for (const p of pages.filter((x) => !x.keys.some((k) => ONLY_PAGES.includes(k)))) skip(`${p.rel} (not in ONLY_PAGES)`);
  pages.splice(0, pages.length, ...pages.filter((x) => x.keys.some((k) => ONLY_PAGES.includes(k))));
}
const present = pages.filter((p) => existsSync(join(REFS, p.rel)));
const strict = REQUIRE_PAGES || ONLY_PAGES.length > 0 || present.length > 0;
if (!present.length && !REQUIRE_PAGES) {
  console.log(`WARN  no parts catalog or showcase exists yet; the ${pages.length * tokenIds.length}-run matrix is skipped`);
  skip(`${pages.length} pages x ${tokenIds.length} token sets`);
}
for (const p of pages.filter((x) => !present.includes(x))) {
  if (strict) fail(`${p.rel} exists`, REQUIRE_PAGES ? 'REQUIRE_PAGES=1' : 'other pages are present, so every listed page is required');
}
const assetsDir = join(REFS, 'assets');
for (const p of present) {
  const html = read(join(REFS, p.rel));
  const beginId = /\/\* TOKENS:BEGIN ([\w-]+) \*\//.exec(html)?.[1];
  expect(!!beginId && html.includes('/* TOKENS:END */'), `${p.rel} has TOKENS:BEGIN <id> and TOKENS:END markers`);
  expect(beginId === p.token, `${p.rel} inlines its default token set ${p.token}`, `found ${beginId}`);
  const metaTags = (/<meta\s+name="lh-hashtags"\s+content="([^"]*)"/.exec(html)?.[1] || '').trim();
  expect(metaTags === p.tags, `${p.rel} lh-hashtags match the contract exactly`, `page: ${metaTags}\ncontract: ${p.tags}`);
  const counts = p.ids.map((id) => [id, (html.match(new RegExp(`data-part="${id}"`, 'g')) || []).length]);
  if (p.kind === 'parts') {
    const bad = counts.filter(([, n]) => n !== 1).map(([id, n]) => `${id}:${n}`);
    expect(!bad.length, `${p.rel} marks each of ${p.ids[0]}-${p.ids[p.ids.length - 1]} with [data-part] exactly once`, bad.join(' '));
    const noId = p.ids.filter((id) => !new RegExp(`<[a-z]+[^>]*\\bid="${id}"`).test(html));
    expect(!noId.length, `${p.rel} gives each part section id="<ID>"`, noId.join(' '));
  } else {
    const bad = counts.filter(([, n]) => n < 1).map(([id]) => id);
    expect(!bad.length, `${p.rel} marks its adopted parts ${p.ids.join(' ')} with [data-part]`, `missing: ${bad.join(' ')}`);
  }
  const refs = [...html.matchAll(/\.\.\/assets\/([\w.-]+)/g)].map((x) => x[1]);
  const unknownAssets = [...new Set(refs.filter((x) => !ASSETS.includes(x)))];
  expect(!unknownAssets.length, `${p.rel} references only the ${ASSETS.length} canonical assets`, unknownAssets.join(' '));
  if (existsSync(assetsDir)) {
    const absent = [...new Set(refs.filter((x) => ASSETS.includes(x) && !existsSync(join(assetsDir, x))))];
    expect(!absent.length, `${p.rel} assets exist in references/assets/`, absent.join(' '));
  }
  for (const id of tokenIds) {
    const swapped = beginId ? swapTokens(html, tokenRegion[id] || '') : null;
    if (!swapped || !swapped.includes('</html>')) { fail(`${p.rel} with ${id} (token swap lost part of the page)`); continue; }
    const list = checkHtml(swapped, { catalogPart: p.kind === 'parts' });
    const s = summarize(list);
    expect(s.fail === 0 && s.warn === 0, `${p.rel} is clean with ${id}`, report(list));
  }
}

// ---------------------------------------------------------------------------
section('# 5. Bilingual references, the parts index and SKILL.md');
// ---------------------------------------------------------------------------
function headingCount(text) {
  let fence = null;
  let n = 0;
  for (const line of text.split('\n')) {
    const f = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (f) {
      if (!fence) fence = f[1][0];
      else if (f[1][0] === fence) fence = null;
      continue;
    }
    if (!fence && /^#{1,6} /.test(line)) n++;
  }
  return n;
}
for (const base of ['landing-rules', 'art-direction', 'parts-index', 'page-brief', 'framework-porting', 'unslop-audit', 'adversarial-evaluator']) {
  const en = join(REFS, `${base}.md`);
  const ja = join(REFS, `${base}.ja.md`);
  if (!existsSync(en) || !existsSync(ja) || !read(en).trim() || !read(ja).trim()) {
    fail(`${base}.md and ${base}.ja.md both exist and are not empty`);
    continue;
  }
  const a = headingCount(read(en));
  const b = headingCount(read(ja));
  expect(a === b && a > 0, `${base}.md and ${base}.ja.md have the same heading count (${a} / ${b})`);
}
for (const doc of ['landing-rules.md', 'landing-rules.ja.md']) {
  const file = join(REFS, doc);
  if (!existsSync(file)) continue;
  const text = read(file);
  const absent = RULES.filter((r) => !text.includes(`\`${r}\``));
  expect(!absent.length, `${doc} names all ${RULES.length} rule IDs`, `missing: ${absent.join(' ')}`);
}
for (const index of ['parts-index.md', 'parts-index.ja.md']) {
  const file = join(REFS, index);
  if (!existsSync(file)) continue;
  const text = read(file);
  const absent = [
    ...catalog.parts.filter((b) => !text.includes(b.id) || !text.includes(b.slug)).map((b) => `${b.id}:${b.slug}`),
    ...catalog.partFiles.filter((g) => !text.includes(base(g.file))).map((g) => g.file),
    ...catalog.showcases.filter((c) => !text.includes(base(c.file))).map((c) => c.file),
    ...tokenIds.filter((id) => !text.includes(id)),
  ];
  expect(!absent.length, `${index} lists all ${catalog.parts.length} parts, ${catalog.partFiles.length} part files, ${catalog.showcases.length} showcases and 10 token sets`, `missing: ${absent.join(' ')}`);
}
const skillPath = join(SKILL_DIR, 'SKILL.md');
if (!existsSync(skillPath)) {
  fail('SKILL.md exists');
} else {
  const skill = read(skillPath);
  const lines = skill.split('\n').length - (skill.endsWith('\n') ? 1 : 0);
  expect(lines <= 300, `SKILL.md is 300 lines or fewer (${lines})`);
  const absent = [
    ...RULES.filter((r) => !skill.includes(`\`${r}\``)),
    ...catalog.partFiles.filter((g) => !skill.includes(g.file)).map((g) => g.file),
    ...catalog.showcases.filter((c) => !skill.includes(c.file)).map((c) => c.file),
    ...tokenIds.filter((id) => !skill.includes(`${id}.css`)).map((id) => `${id}.css`),
  ];
  expect(!absent.length, 'SKILL.md names every rule ID, part file, showcase and token set', `missing: ${absent.join(' ')}`);
  expect(/## Language Rules/.test(skill), 'SKILL.md has a Language Rules section');
  expect(skill.includes('references/page-brief.md') && skill.includes('BRIEF.md'), 'SKILL.md points to references/page-brief.md and the BRIEF.md script');
  expect(/--allow/.test(skill) && /first (check|run|turn)/i.test(skill), 'SKILL.md forbids self-applying --allow on the first check');
  const vendor = /mcp__\w+|Context7|DALL[-·]?E|Midjourney|Imagen|Firefly|nano[- ]banana|gpt-image/i.exec(skill);
  expect(!vendor, 'SKILL.md names no MCP server or vendor image tool', vendor?.[0]);
}

// Round 8 (moving past the averaged AI page): PRODUCT.md keeps facts but yields old policies in a
// renewal, interview material is sorted by certainty, publishability and value, the two comparison
// modes with two passes, recorded reference depth, the positioning of the parts catalog, and the
// director's new inspection items. The stale "quiet below the hero" and "never contradict" rules are gone.
for (const [doc, checks, stale] of [
  ['SKILL.md', [
    [/`H01`–`H20`, or build a `Custom` hero for the scene/, 'opens the hero to Custom'],
    [/in a renewal the new request overrides its old tagline, worldview, colors and calls to action/, 'lets the renewal request override old policies'],
    [/by certainty, by what may be published[\s\S]*by its value on this page/, 'sorts interview material on three planes'],
    [/which question would stay open without it/, 'tests each chapter by the question it answers'],
    [/`design`, for a settled worldview[\s\S]*`concept`, when the worldview[\s\S]*runs two passes/, 'defines the design and concept comparisons'],
    [/search only, composition checked, motion checked/, 'records reference depth'],
    [/custom property declarations in `<style>`/, 'allows a palette as custom properties'],
    [/`U11`[\s\S]*`U12`[\s\S]*`U13`/, 'names the new product and proof parts'],
    [/`fill="white"`/, 'inspects logos left in old-background colors'],
  ], /source of truth; never contradict it|keep the sections below quiet|pick a hero composition from `H01`–`H17`/],
  ['references/page-brief.md', [
    [/- Externally publishable scope vs\. verification-only background kept off the page:/, 'adds the disclosure line to the template'],
    [/- Synthetic items list, or scope where no invented figures are allowed:/, 'renames the synthetic line without a marker'],
    [/\*\*Certainty\*\*[\s\S]*\*\*What may be published\*\*[\s\S]*\*\*Value on this page\*\*/, 'sorts interview material on three planes'],
    [/\*\*Existing `PRODUCT\.md` in a renewal\*\*/, 'treats a renewal PRODUCT.md like the old site'],
    [/design comparison \(`design`\)[\s\S]*concept comparison \(`concept`\)[\s\S]*First pass[\s\S]*Second pass/, 'defines the comparison modes and passes'],
    [/`--plan-approved`[\s\S]*`--selected-option <A\|B\|C>`/, 'syncs verbal approval to the board'],
    [/"search only"[\s\S]*"composition checked"[\s\S]*"motion checked"/, 'records reference depth'],
    [/which of the reader's questions would stay unanswered without it/, 'tests each chapter by the question it answers'],
    [/`素材メモ（非掲載）`/, 'names the non-display material memo'],
  ], /Do not contradict it|- Synthetic entries, or the line/],
  ['references/page-brief.ja.md', [
    [/- 対外公開してよい範囲と、確認専用で画面に出さない背景情報:/, 'adds the disclosure line to the template'],
    [/- 仮置きの一覧、または架空の数字を作らない範囲:/, 'renames the synthetic line without a marker'],
    [/事実の確度では[\s\S]*対外公開してよい範囲では[\s\S]*このページに載せる価値では/, 'sorts interview material on three planes'],
    [/リニューアルの案件で既存のリポジトリに `PRODUCT\.md` があるときも、旧サイトの URL と同じに扱う/, 'treats a renewal PRODUCT.md like the old site'],
    [/見た目比較（`design`）[\s\S]*コンセプト比較（`concept`）[\s\S]*第1パス[\s\S]*第2パス/, 'defines the comparison modes and passes'],
    [/`--plan-approved`[\s\S]*`--selected-option <A\|B\|C>`/, 'syncs verbal approval to the board'],
    [/「検索のみ」[\s\S]*「構図確認」[\s\S]*「動作確認」/, 'records reference depth'],
    [/この章を抜くと読み手のどの疑問が解けないまま残るか/, 'tests each chapter by the question it answers'],
    [/`素材メモ（非掲載）`/, 'names the non-display material memo'],
  ], /矛盾する設定を作らない|- \[仮置き\] の一覧/],
  ['references/landing-rules.md', [
    [/`H01`–`H20`, `Custom`/, 'opens the hero row to Custom'],
    [/custom property declarations inside `<style>`/, 'allows a palette as custom properties'],
    [/three or more steps[\s\S]*is exempt/, 'exempts looping UI demonstrations from the travel limit'],
    [/`世界初`, `日本初`, `国内初` and `業界初` are a WARN/, 'downgrades first-ever claims to WARN'],
  ], /Below the hero, build sections with photographs, hairlines, type and real UI/],
  ['references/landing-rules.ja.md', [
    [/`H01`〜`H20`、`Custom`/, 'opens the hero row to Custom'],
    [/CSS 変数の宣言/, 'allows a palette as custom properties'],
    [/3段以上で往復する UI の実演[\s\S]*対象外/, 'exempts looping UI demonstrations from the travel limit'],
    [/`世界初`、`日本初`、`国内初`、`業界初` は WARN/, 'downgrades first-ever claims to WARN'],
  ], /ヒーローより下のセクションは、写真、細い罫線、文字組、実物の UI で組む/],
  ['references/parts-index.md', [
    [/`H01`–`H20`, or build a `Custom` one/, 'opens the hero to Custom'],
  ], /keep sections quiet with photographs, hairlines and type/],
  ['references/parts-index.ja.md', [
    [/`H01`〜`H20` から1つだけ選ぶか、場面に合わせた `Custom` で組みます/, 'opens the hero to Custom'],
  ], /ヒーローより下は写真、細い罫線、文字組だけで組みます/],
  ['references/art-direction.md', [
    [/An official logo or a supporter's SVG logo does not keep colors made for the old site's background/, 'checks logo colors on the new background'],
  ], /changes smoothly with pointer movement/],
  ['references/art-direction.ja.md', [
    [/旧サイトの背景を前提にした色（`fill="white"` など）のまま/, 'checks logo colors on the new background'],
  ], /視差、光の向き、線や面の流れが滑らかに変わる/],
]) {
  const file = join(SKILL_DIR, doc);
  if (!existsSync(file)) { fail(`${doc} exists`); continue; }
  const text = read(file);
  for (const [re, label] of checks) expect(re.test(text), `${doc} ${label}`);
  const hit = stale.exec(text);
  expect(!hit, `${doc} drops the Round 7 ceilings (quiet below the hero, never contradict PRODUCT.md, line-art canvas)`, hit?.[0]);
}
for (const doc of ['references/page-brief.md', 'references/page-brief.ja.md']) {
  const text = read(join(SKILL_DIR, doc));
  expect(/fill="white"/.test(text) && /\/contact/.test(text), `${doc} inspects logo colors and diagram labels with raw URL paths`);
}

// Round 9 (brand and editorial pages): reference sites are read top to bottom, lower chapters get
// generated visuals, brand pages separate deal reasons, belief and first-glance air, the concept
// comparison weighs a two-world collision with a non-display film note, a one-line English hero
// is allowed without a translation subtitle, low-res logos stay once in the header, and pass-1 copy
// files are isolated per option with aligned figures.
for (const [doc, checks] of [
  ['SKILL.md', [
    [/scroll it from top to bottom instead of stopping at one 1440x900 first screen/, 'reads references top to bottom'],
    [/three to five visuals or diagrams for lower chapters/, 'generates visuals for lower chapters'],
    [/local image-capable CLI or tool/, 'delegates image generation to a local tool'],
    [/deadpan collision of two worlds/, 'explores a two-world collision'],
    [/one English `<h1>` of three to seven words with no translation subtitle/, 'allows a one-line English hero'],
    [/`COPY-pass1-A\.md`[\s\S]*`970件`[\s\S]*`約1,000件`/, 'isolates pass-1 copy and aligns figures'],
    [/`--product-facts-only`/, 'passes an outdated PRODUCT.md as facts only'],
    [/`errata`[\s\S]*never change `planRev`/, 'keeps planRev across errata and videoPlan'],
  ]],
  ['references/page-brief.md', [
    [/scroll from top to bottom and capture the lower sections too/, 'reads references top to bottom'],
    [/what the brand believes and where its name or activity comes from/, 'separates the three brand layers'],
    [/deadpan collision of two different worlds/, 'explores a two-world collision'],
    [/`videoPlan`/, 'records the production film note'],
    [/`COPY-pass1-A\.md`, `COPY-pass1-B\.md`, `COPY-pass1-C\.md`/, 'isolates pass-1 copy per option'],
    [/never `1,000件超` for 970/, 'aligns diagram and prose figures'],
    [/one English line of three to seven words, with no Japanese translation subtitle/, 'allows a one-line English hero'],
  ]],
  ['references/page-brief.ja.md', [
    [/上から下までスクロールして下層の区画も撮る/, 'reads references top to bottom'],
    [/ブランドが信じていることと社名や活動の由来/, 'separates the three brand layers'],
    [/異質な2世界の衝突案/, 'explores a two-world collision'],
    [/`videoPlan`/, 'records the production film note'],
    [/`COPY-pass1-A\.md`、`COPY-pass1-B\.md`、`COPY-pass1-C\.md`/, 'isolates pass-1 copy per option'],
    [/970件を `1,000件超` とは書かない/, 'aligns diagram and prose figures'],
    [/3〜7語の英語1行/, 'allows a one-line English hero'],
  ]],
  ['references/landing-rules.md', [
    [/one English `<h1>` of three to seven words/, 'allows a one-line English hero'],
    [/ask what would be lost that the picture cannot show if the heading were removed/, 'tests the picture-word division'],
    [/low-resolution horizontal PNG, keep it once at the top left of the header/, 'guards against a duplicated low-res logo'],
  ]],
  ['references/landing-rules.ja.md', [
    [/3〜7語の英語1行の `<h1>`/, 'allows a one-line English hero'],
    [/見出しを外すと画からは分からない何が失われるか/, 'tests the picture-word division'],
    [/解像度の低い横長の PNG なら、ヘッダーの左上に1回だけ置き/, 'guards against a duplicated low-res logo'],
  ]],
  ['references/art-direction.md', [
    [/three to five lower spots/, 'generates visuals for lower sections'],
    [/local image-capable CLI or tool/, 'delegates image generation to a local tool'],
    [/5-8 second film/, 'adds a production film note'],
  ]],
  ['references/art-direction.ja.md', [
    [/下層の3〜5か所にも画像か図を用意する/, 'generates visuals for lower sections'],
    [/画像を生成できるローカルの CLI やツール/, 'delegates image generation to a local tool'],
    [/5〜8秒の制作映像/, 'adds a production film note'],
  ]],
]) {
  const file = join(SKILL_DIR, doc);
  if (!existsSync(file)) { fail(`${doc} exists`); continue; }
  const text = read(file);
  for (const [re, label] of checks) expect(re.test(text), `${doc} ${label} (Round 9)`);
}

// Three-role workflow with copywriting-humanizer: SKILL.md and both page-brief files name the
// copywriter skill, forbid Designer Mode from interviewing or delegating again, and describe the
// single-session fallback.
for (const [doc, noLoop, fallback] of [
  ['SKILL.md', /no re-delegation loop/i, /fallback when subagents are unavailable/i],
  ['references/page-brief.md', /re-delegation loop/i, /fallback when the host cannot start subagents/i],
  ['references/page-brief.ja.md', /再委任が循環するのを防ぐ/, /サブエージェントを起動できないとき[\s\S]*単独/],
]) {
  const file = join(SKILL_DIR, doc);
  if (!existsSync(file)) { fail(`${doc} exists`); continue; }
  const text = read(file);
  expect(text.includes('copywriting-humanizer'), `${doc} hands the chapter copy to copywriting-humanizer`);
  expect(text.includes('Designer Mode') && noLoop.test(text), `${doc} forbids Designer Mode from re-delegating (no re-delegation loop)`);
  expect(fallback.test(text), `${doc} describes the single-session fallback without subagents or copywriting-humanizer`);
}

// Story order: the part-letter adjacency rule is gone (it pushed unrelated parts between chapters
// that belong together); the docs forbid repeated visual skeletons instead, and page-brief
// states the neighboring-chapter test and that no chapter order is fixed.
for (const doc of ['SKILL.md', 'references/parts-index.md', 'references/parts-index.ja.md', 'references/landing-rules.md', 'references/landing-rules.ja.md']) {
  const file = join(SKILL_DIR, doc);
  if (!existsSync(file)) continue;
  const text = read(file);
  const stale = /same family next to each other|同じ系統のパーツを隣り合わせ/.exec(text);
  expect(!stale, `${doc} no longer forbids neighboring parts of the same letter`, stale?.[0]);
  expect(/visual skeleton|視覚の骨格/.test(text), `${doc} forbids repeating the same visual skeleton back to back`);
}
for (const [doc, order, neighbors] of [
  ['references/page-brief.md', /No chapter order is shared by every page/, /test each pair of neighbors/],
  ['references/page-brief.ja.md', /共通する章の順番はない/, /隣り合う章を一組ずつ確かめる/],
]) {
  const file = join(SKILL_DIR, doc);
  if (!existsSync(file)) continue;
  const text = read(file);
  expect(order.test(text) && neighbors.test(text), `${doc} derives chapter order from the product and the reader's questions and tests neighboring chapters`);
}

// What the customer pays for, primary point versus support in the section 5 content column (a
// sorting of facts, not a heading to paste whole; unlabeled rows stay valid), small frames beside
// the heading in the part column, and the director's check for headings or items grown into paragraphs.
for (const [doc, checks] of [
  ['SKILL.md', [
    [/what the customer pays for \(what is entrusted to whom, for what outcome\)/, 'asks what the customer pays for when the material leaves it open'],
    [/`Primary point: \.\.\.`[\s\S]*`Support: \.\.\.`/, 'splits the content column into primary point and support'],
    [/unlabeled facts-only row stays valid/, 'keeps unlabeled scripts valid'],
    [/not a sentence to pack whole into one `h2`/, 'says the content column is not a heading to pack whole'],
    [/small frames beside the heading/, 'passes the small frames beside the heading'],
    [/`h2`\/`h3` or comparison or step item reads like a long explanatory paragraph/, 'inspects headings and items for paragraph length'],
  ]],
  ['references/page-brief.md', [
    [/- What the customer pays for \(what is entrusted to whom, and for what outcome\):/, 'adds what the customer pays for to the template'],
    [/does not show what the customer pays for[\s\S]*same round/, 'asks what the customer pays for only when the material leaves it open'],
    [/`Primary point: \.\.\.`[\s\S]*`Support: \.\.\.`/, 'splits the content column into primary point and support'],
    [/A script written before these labels, with facts only, stays valid/, 'keeps unlabeled scripts valid'],
    [/does not tell the copywriter to pack the whole description into one large heading/, 'says the content column is not a heading to pack whole'],
    [/heading \+ four short step items, no body paragraph/, 'passes the small frames beside the heading'],
    [/reads like a long explanatory paragraph/, 'inspects headings and items for paragraph length'],
  ]],
  ['references/page-brief.ja.md', [
    [/- 顧客が対価を払う対象（何を誰に任せるか、何を得るためか）:/, 'adds what the customer pays for to the template'],
    [/顧客が何に対価を払うのか[\s\S]*判別できず[\s\S]*同じ回の質問で確かめる/, 'asks what the customer pays for only when the material leaves it open'],
    [/`主訴求: \.\.\.`[\s\S]*`補足: \.\.\.`/, 'splits the content column into primary point and support'],
    [/区分を付けずに事実だけを書いた従来の台本も、そのまま使える/, 'keeps unlabeled scripts valid'],
    [/丸ごと1つの大見出し（`h2` など）に詰め込めという指示ではない/, 'says the content column is not a heading to pack whole'],
    [/見出しのそばに短い項目、比べる2つの項目、手順のような小さな枠/, 'passes the small frames beside the heading'],
    [/長い説明の段落のように見えていないか/, 'inspects headings and items for paragraph length'],
  ]],
]) {
  const file = join(SKILL_DIR, doc);
  if (!existsSync(file)) { fail(`${doc} exists`); continue; }
  const text = read(file);
  for (const [re, label] of checks) expect(re.test(text), `${doc} ${label}`);
}

// Brand position: references are read for their look or for the way the brand stands; section 4
// sets the brand to become against today's recognition and arrival and what not to copy as is;
// people are tied to their work and evidence without a mandatory people chapter; both subagents
// get the intent of sections 4 and 5; missing material goes back to the director, not the copywriter.
for (const [doc, checks] of [
  ['SKILL.md', [
    [/borrows its look or the way it presents its work and earns trust/, 'separates borrowing the look from borrowing the way the brand stands'],
    [/brand to become against today's recognition and arrival/, 'sets the brand to become against today\'s recognition'],
    [/what to adapt because this company's footing differs/, 'records what not to copy from a reference'],
    [/tie any people to their concrete work and evidence of how they work \(no people or case chapter is required on every page\)/, 'ties people to work and evidence without a mandatory chapter'],
    [/use parts 4 and 5 to decide whether the people, the actual work or the evidence leads visually/, 'hands the intent of parts 4 and 5 to the designer'],
    [/what concrete work they can ask for, from whom, and why this person or company/, 'inspects whether the reader can tell what to ask for and why'],
    [/material is missing or a chapter is absent, take it back yourself and rebuild from `BRIEF\.md`/, 'makes the director take back missing material'],
  ]],
  ['references/page-brief.md', [
    [/the look \(colors, space, type\), or how they present their business or work and earn trust/, 'separates borrowing the look from borrowing the way the brand stands'],
    [/- Brand to become, and today's recognition and arrival/, 'adds the brand to become and today\'s recognition to the template'],
    [/- What not to copy as is, and how to adapt it to this company's different footing/, 'adds what not to copy to the template'],
    [/Do not settle recognition or traffic by guesswork; mark facts `\[Confirmed\]` and hypotheses `\[Proposed\]`/, 'separates facts from hypotheses about recognition'],
    [/a face and a career summary alone prove nothing\. This does not add a people or case chapter to every page/, 'ties people to work and evidence without a mandatory chapter'],
    [/Share the intent of sections 4 and 5 with both subagents/, 'hands the intent of sections 4 and 5 to both subagents'],
    [/why to ask this person or company \(evidence of how they work\)/, 'inspects whether the reader can tell what to ask for and why'],
    [/the director takes it back instead of returning it to the copywriter and rebuilds from `BRIEF\.md`/, 'makes the director take back missing material'],
  ]],
  ['references/page-brief.ja.md', [
    [/配色や余白のような外観か、事業や作品の見せ方、信頼や指名の得方か/, 'separates borrowing the look from borrowing the way the brand stands'],
    [/- 目指すブランド像と、いまの認知と流入/, 'adds the brand to become and today\'s recognition to the template'],
    [/- そのまま真似しない点と、自社の前提の違い/, 'adds what not to copy to the template'],
    [/知名度や流入を推測で決めず、事実には `\[確定\]`、仮説には `\[補完案\]` を付けて分ける/, 'separates facts from hypotheses about recognition'],
    [/顔と略歴だけで終わらせず[\s\S]*人物や実績の章は、すべてのページに足すものではない/, 'ties people to work and evidence without a mandatory chapter'],
    [/4 節と 5 節の意図は、コピーライターとデザイナーの両方に渡す/, 'hands the intent of sections 4 and 5 to both subagents'],
    [/どんな具体的な仕事を誰に頼めるか、なぜその人やその会社に頼むのか/, 'inspects whether the reader can tell what to ask for and why'],
    [/ディレクター自身が引き取って `BRIEF\.md` から立て直す/, 'makes the director take back missing material'],
  ]],
]) {
  const file = join(SKILL_DIR, doc);
  if (!existsSync(file)) { fail(`${doc} exists`); continue; }
  const text = read(file);
  for (const [re, label] of checks) expect(re.test(text), `${doc} ${label}`);
}

// Planning review flow and the four script guards: the docs build the review from the Markdown
// sources, approve once and reset with --prev-review; the takeaway is not a headline, no invented
// duration or perk, markers are not promoted, the story and site flow come before the table, and
// draft headings stay apart from fixed wording.
for (const [doc, checks] of [
  ['SKILL.md', [
    [/references\/scripts\/build-brief-review\.mjs/, 'lists build-brief-review.mjs in the Files table'],
    [/--prev-review <returned file>[\s\S]*approval counts only for the revision id it names/, 'rebuilds with --prev-review and limits an approval to its revision'],
    [/Ask for approval once, never again for the brief text/, 'asks for approval once'],
    [/never invent a duration, perk or delivery date/, 'forbids invented durations and perks'],
    [/the impression the reader should leave with, not headline copy for the screen/, 'keeps the takeaway apart from on-screen headline copy'],
    [/never promote a `\[Proposed\]` or open item to `\[Confirmed\]`/, 'keeps markers when copying into part 5'],
    [/reader psychology as prose[\s\S]*order the chapters by that story/, 'writes the reader story before the chapter table'],
    [/single landing page one line of arrival, this page's role and next step, with no page hierarchy/, 'builds no page hierarchy for a single landing page'],
    [/`Draft heading: \.\.\.` for a provisional heading the copywriter may rewrite/, 'separates draft headings from fixed wording'],
  ]],
  ['references/page-brief.md', [
    [/### 2\.4 Approve the Plan and Pick One of Three Designs on the Review Board HTML/, 'has the review board section'],
    [/build-brief-review\.mjs --brief BRIEF\.md/, 'gives the build command'],
    [/Approval of the plan and story happens once, on the board; do not ask for a second approval/, 'asks for approval once'],
    [/an approval of an earlier revision never carries over/, 'resets an older approval'],
    [/- Impression the reader should leave with \(not literal headline copy on screen, but what the whole page makes them feel\):/, 'replaces the ten-second line in the template'],
    [/- Primary action and the real conversation or procedure that follows \(no duration or perk the material lacks\):/, 'drops the who-how-long-what prompt'],
    [/never promoted to `\[Confirmed\]`/, 'keeps markers when copying into section 5'],
    [/casual chat phrases or metaphors/, 'translates casual chat phrases'],
    [/### Site role and flow[\s\S]*### Reader psychology and page story[\s\S]*### Chapters/, 'puts the flow and the story before the chapter table'],
    [/For a single landing page, build no page hierarchy/, 'builds no page hierarchy for a single landing page'],
    [/a draft heading is a provisional line the copywriter may rewrite, kept apart from `Fixed wording`/, 'separates draft headings from fixed wording'],
    [/plain headings, not coined compressed phrases/, 'keeps guidance headings plain'],
  ]],
  ['references/page-brief.ja.md', [
    [/### 2\.4 進行ボード HTML で企画を承認し、デザインを3案から選ぶ/, 'has the review board section'],
    [/build-brief-review\.mjs --brief BRIEF\.md/, 'gives the build command'],
    [/企画とストーリーの承認はこのボードでの1回とし、`BRIEF\.md` の本文と HTML で二重に承認を求めない/, 'asks for approval once'],
    [/前の版の承認は新しい版に引き継がれない/, 'resets an older approval'],
    [/- 読後に読み手が抱く感想（画面に直書きする見出しではなく、ページ全体から感じ取る印象）:/, 'replaces the ten-second line in the template'],
    [/- 主導線と、押したあとに進む実際の商談や手続き（資料にない時間や特典を作らない）:/, 'drops the who-how-long-what prompt'],
    [/写しても印を残し、`\[確定\]` に格上げしない/, 'keeps markers when copying into section 5'],
    [/口語や比喩[\s\S]*そのまま `\[確定\]` の掲載文にしない/, 'translates casual chat phrases'],
    [/### サイト全体の役割と導線[\s\S]*### ページの心理の流れ[\s\S]*### 章立て/, 'puts the flow and the story before the chapter table'],
    [/単一の LP では、ページの階層を作らずに/, 'builds no page hierarchy for a single landing page'],
    [/見出し仮案は、コピーライターが本執筆で書き換えてよい仮の案であり、`固定文言` とは別に扱う/, 'separates draft headings from fixed wording'],
    [/見出しを造語に縮めず平易な日本語にする/, 'keeps guidance headings plain'],
  ]],
]) {
  const file = join(SKILL_DIR, doc);
  if (!existsSync(file)) { fail(`${doc} exists`); continue; }
  const text = read(file);
  for (const [re, label] of checks) expect(re.test(text), `${doc} ${label}`);
  const stale = /10秒後に読み手に残る一行|The one line left after 10 seconds|誰と、何分、何が手に入るか|who, how long, what they get/.exec(text);
  expect(!stale, `${doc} no longer asks for a ten-second headline or a who-how-long offer`, stale?.[0]);
}

// Review board and the three design options: the plan step makes no wireframe and fixes no part ID,
// three Designer Mode sessions build the hero and chapter 2 under --partial-preview, the user picks
// on the board, the chosen session is resumed (or handed over), and the short paths remain.
for (const [doc, checks] of [
  ['SKILL.md', [
    [/--digest BRIEF\.board\.json\] --stage plan/, 'builds the plan board with the digest'],
    [/Make no design option or wireframe at this step/, 'makes no wireframe at the plan step'],
    [/names no part ID yet \(parts and tokens are assigned per design option/, 'fixes no part ID in the plan'],
    [/three directions A, B and C for this project that differ in a meaningful way \(not reused templates\)/, 'sets three project-specific directions'],
    [/build only the header \(optional\), the hero and chapter 2 and pass `landing-humanizer-check\.mjs --partial-preview` with FAIL 0/, 'has each option pass --partial-preview'],
    [/--stage design --option A:/, 'rebuilds the board for the design choice'],
    [/resume the designer session of the chosen option[\s\S]*cannot resume a session, hand the chosen HTML/, 'resumes the chosen designer or hands it over'],
    [/Never use it on the finished page/, 'keeps --partial-preview off the finished page'],
    [/--stage final --final-mock/, 'rebuilds the board for the final check'],
    [/Build one option only, with one Designer Mode subagent, when the user asked to build without questions or the approved brief already fixes the design direction/, 'keeps the short paths'],
  ]],
  ['references/page-brief.md', [
    [/"01 Plan", "02 Story", "03 Design choice" and "04 Final check"/, 'names the four steps'],
    [/never pastes the script text/, 'summarizes instead of pasting the script'],
    [/Part IDs, token set names, local paths and non-public sections of `PRODUCT\.md` never appear on the board/, 'keeps internal identifiers off the board'],
    [/No design option or screen wireframe is made at this step/, 'makes no wireframe at the plan step'],
    [/`landing-humanizer-check\.mjs --partial-preview` until FAIL 0/, 'has each option pass --partial-preview'],
    [/No session sees the other options/, 'keeps the options independent'],
    [/resumes the designer session that built the chosen option/, 'resumes the chosen designer'],
    [/normal `landing-humanizer-check\.mjs` without `--partial-preview`/, 'checks the finished page without --partial-preview'],
    [/build no options; one Designer Mode session builds every chapter/, 'keeps the short path for a decided direction'],
  ]],
  ['references/page-brief.ja.md', [
    [/「01 企画・戦略」「02 ストーリー」「03 デザイン選択」「04 最終確認」/, 'names the four steps'],
    [/ボードには台本の文章を貼り付けない/, 'summarizes instead of pasting the script'],
    [/パーツの ID、トークンの名前、ローカルのパス、`PRODUCT\.md` の非公開の節はボードに出さない/, 'keeps internal identifiers off the board'],
    [/デザイン案も画面のワイヤーも作らない/, 'makes no wireframe at the plan step'],
    [/`landing-humanizer-check\.mjs --partial-preview` で FAIL 0/, 'has each option pass --partial-preview'],
    [/他の案は見せない/, 'keeps the options independent'],
    [/採用した案を作ったデザイナーのセッションを再開し/, 'resumes the chosen designer'],
    [/`--partial-preview` を付けない通常の `landing-humanizer-check\.mjs`/, 'checks the finished page without --partial-preview'],
    [/3案を作らず、1つの `Designer Mode` セッションで全章を組む/, 'keeps the short path for a decided direction'],
  ]],
]) {
  const file = join(SKILL_DIR, doc);
  if (!existsSync(file)) { fail(`${doc} exists`); continue; }
  const text = read(file);
  for (const [re, label] of checks) expect(re.test(text), `${doc} ${label}`);
  const stale = /planning review HTML|mini wireframes|企画提案書|簡易な画面ワイヤー|data-part or Custom|data-part か Custom/.exec(text);
  expect(!stale, `${doc} no longer describes the four-tab planning review with wireframes`, stale?.[0]);
}

// Field feedback: official logos stay, headings follow each chapter's copy role, subjects come from the claim,
// heroes without a video file stay interactive, and script memos never reach the page.
for (const [doc, checks] of [
  ['SKILL.md', [
    [/Draw a new `<svg data-brand-logo>` only for a fictional mock that has no official logo/, 'keeps official logos'],
    [/file paths of the supplied or collected official logo and real material/, 'hands logo and material paths to each designer'],
    [/whether a supplied official logo or photo was swapped for a self-drawn SVG/, 'inspects logo swaps'],
    [/decide the subject and medium from the page's claim, not from the industry tag/, 'chooses the subject from the claim'],
    [/a `Persuasive heading` says who gains what or pairs one stance line with film, never a list of services[\s\S]*usually no line under the hero headline/, 'covers brand-top headlines and the hero subtitle'],
    [/A film hero without a video file gets a still of that scene, as a stand-in film stage \(`H18`, or the scene switcher `H19`\) when needed, never geometric lines on a dark `<canvas>` or `<svg>`/, 'replaces the line-art canvas with a scene still (H18)'],
    [/Delete `BRIEF\.md` markers and memos left on the page[\s\S]*is a WARN/, 'lists the script-memo FAIL and the as-of WARN'],
  ]],
  ['references/landing-rules.md', [
    [/Never write a summary headline that lists services/, 'bans service-list headlines on brand tops'],
    [/Consider no line under the hero headline first/, 'makes no subtitle the first choice'],
    [/Do not draw a new geometric mark in `<svg data-brand-logo>` or swap in other material/, 'keeps official logos'],
    [/do not draw only geometric lines, orbits, wave lines or a perspective grid on a dark background in `<canvas>` or `<svg>` in place of the film[\s\S]*stand-in film stage \(`H18`\)/, 'replaces the line-art canvas with a scene still (H18)'],
    [/Do not copy `BRIEF\.md` markers and check memos onto the page[\s\S]*is a WARN/, 'documents the script-memo FAIL and the as-of WARN'],
  ]],
  ['references/landing-rules.ja.md', [
    [/業務の名前を並べた要約の見出し/, 'bans service-list headlines on brand tops'],
    [/ヒーローの見出しの下には、1 行を置かない形をまず考える/, 'makes no subtitle the first choice'],
    [/幾何学的なマークを `<svg data-brand-logo>` で新しく描いたり、別の素材に替えたりしない/, 'keeps official logos'],
    [/暗い背景に幾何学の線、軌道、波線、透視のグリッドだけを `<canvas>` や `<svg>` で描いて映像の代わりにしない[\s\S]*仮映像の舞台（`H18`）/, 'replaces the line-art canvas with a scene still (H18)'],
    [/`BRIEF\.md` の印と確認のメモをページに写さない[\s\S]*WARN になる/, 'documents the script-memo FAIL and the as-of WARN'],
  ]],
  ['references/art-direction.md', [
    [/### 1\.3 Decide the Subject and Medium from the Page's Claim/, 'decides the subject from the claim'],
    [/prescribes no replacement subject/, 'prescribes no fixed motif'],
    [/server racks, data center aisles, glowing circuit boards or streams of green characters/, 'bans server-room clichés'],
    [/Develop the idea in this order[\s\S]*concrete scene and subject \(what, where, at which moment\)[\s\S]*never as line-art decoration/, 'develops a concrete scene and bans line-art stand-ins'],
    [/Draw a new inline `<svg data-brand-logo>` only for a fictional mock that has no official logo/, 'keeps official logos'],
  ]],
  ['references/art-direction.ja.md', [
    [/### 1\.3 被写体と表現の手法は、ページの主張から決める/, 'decides the subject from the claim'],
    [/代わりに撮るものは決めない/, 'prescribes no fixed motif'],
    [/サーバーラック、データセンターの通路、光る基板、流れる緑の文字列/, 'bans server-room clichés'],
    [/発想は次の順に進める[\s\S]*具体的な場面と被写体（何が、どこで、何をしている瞬間か）[\s\S]*線画の飾りではなく/, 'develops a concrete scene and bans line-art stand-ins'],
    [/インラインの `<svg data-brand-logo>` を新しく描いてよいのは、公式のロゴがない架空のモックだけ/, 'keeps official logos'],
  ]],
  ['references/page-brief.md', [
    [/list of file paths for the official logo and real material supplied or collected[\s\S]*Never drop the official logo path/, 'hands logo and material paths to each designer'],
    [/whether a supplied or collected official logo or photo has been replaced/, 'inspects logo swaps'],
    [/narrow it to the one reason or stance for asking this company or person/, 'narrows chapter 1 on brand pages'],
    [/Decide the hero copy \(including the choice to place none\) and the visual or spatial staging from the same planning intent/, 'ties hero copy to the visual'],
  ]],
  ['references/page-brief.ja.md', [
    [/支給または取得済みの公式ロゴと実素材のファイルのパス一覧[\s\S]*公式ロゴのパスを引き継ぎから落とさない/, 'hands logo and material paths to each designer'],
    [/支給または取得済みの公式ロゴや写真が、自作の SVG や別の素材に替わっていないか/, 'inspects logo swaps'],
    [/この会社や人に頼む意味か姿勢を一つに絞り/, 'narrows chapter 1 on brand pages'],
    [/ヒーローの文言（文言を置かない場合も含む）と、映像や空間の演出は、同じ企画の意図から決める/, 'ties hero copy to the visual'],
  ]],
]) {
  const file = join(SKILL_DIR, doc);
  if (!existsSync(file)) { fail(`${doc} exists`); continue; }
  const text = read(file);
  for (const [re, label] of checks) expect(re.test(text), `${doc} ${label}`);
  const stale = /Situation Recipes per Domain|業種ごとの場面の作り方|a warehouse aisle, a control room|倉庫の通路、監視室|no illustration, no 3D render|monolith|モノリス|天体/.exec(text);
  expect(!stale, `${doc} prescribes no fixed subject or motif`, stale?.[0]);
}

// Copy roles: the page's purpose and arrival decide the visual-vs-verbal division, chapters carry one of
// three copy roles, real-page pairs separate observation from hypothesis, deliberate logo repeats are kept,
// inspection depends on the page's purpose, and production directions never reach the page.
for (const [doc, checks] of [
  ['SKILL.md', [
    [/impression the reader should leave with[\s\S]*visual-vs-verbal division by the page's purpose and arrival/, 'decides the division by the page purpose'],
    [/`Copy role: No tagline` \/ `Navigation heading` \/ `Persuasive heading`, also read from the fourth column/, 'names the three copy roles'],
    [/Production directions in the copy such as `キャッチなし（ロゴと映像のみ）`, `本文なし`, `素材メモ（非掲載）`, `演出メモ`, `Direction note:`, `COPY-pass1-A` or `No tagline \(\.\.\.\)` are not displayed: keep them out of the HTML text, image `alt` and `aria-label`/, 'keeps production directions off the page'],
    [/on a comparison or acquisition page whether the first screen shows what the customer pays for[\s\S]*on a brand, world, people or works page the first impression on the rendered screen/, 'inspects by page purpose'],
    [/a hero with only the logo and a pause control needs none/, 'spares a logo-only hero the scrim'],
  ]],
  ['references/page-brief.md', [
    [/- First impression, reader takeaway, and visual-vs-verbal division \(let film, photo or logo speak, pair navigation headings with real works, or answer immediately with copy and numbers\):/, 'adds the division item to section 4'],
    [/### 4\.2 Let the Page's Purpose and Arrival Decide the Visual-vs-Verbal Division/, 'adds the purpose-led division section'],
    [/\| Industry \| Film, photos or the logo speak \(observed\) \| Copy and numbers answer at once \(observed\) \| Hypothesis \|/, 'separates observation from hypothesis'],
    [/`Copy role: No tagline`:[\s\S]*`Copy role: Navigation heading`:[\s\S]*`Copy role: Persuasive heading`:/, 'defines the three copy roles'],
    [/The blank of a `No tagline` chapter is deliberate/, 'keeps deliberate blanks'],
    [/When a copy role contradicts `Fixed wording`, delete neither; return only that chapter `#` to the director/, 'returns contradictions to the director'],
    [/on a page built for comparison or acquisition, whether the first screen shows what the customer pays for[\s\S]*on a page led by the brand, its world, people or works, the first impression/, 'inspects by page purpose'],
    [/never put them in the HTML text, an image `alt` or an `aria-label`/, 'keeps production directions off the page'],
  ]],
  ['references/page-brief.ja.md', [
    [/- 第一印象・読後の感想と、視覚と言葉の分担（映像・写真・ロゴに語らせるか、案内見出しと実物で見せるか、言葉と数値で即答するか）:/, 'adds the division item to section 4'],
    [/### 4\.2 視覚と言葉の分担は、ページの目的と流入で決める/, 'adds the purpose-led division section'],
    [/\| 業種 \| 映像、写真、ロゴに語らせる側（観察） \| 言葉と数値で即答する側（観察） \| 見立て（仮説） \|/, 'separates observation from hypothesis'],
    [/`言葉の役割: キャッチなし`:[\s\S]*`言葉の役割: 案内見出し`:[\s\S]*`言葉の役割: 訴求見出し`:/, 'defines the three copy roles'],
    [/`キャッチなし` の章の空欄は、意図して空けた欄である/, 'keeps deliberate blanks'],
    [/言葉の役割が `固定文言` と食い違うときは、どちらかを勝手に消さず、その章の `#` だけをディレクターの判断に戻す/, 'returns contradictions to the director'],
    [/比較や獲得を狙うページでは、最初の画面で[\s\S]*ブランド、世界観、人物や作品を主役にするページでは、最初の画面の第一印象を実画面で確かめる/, 'inspects by page purpose'],
    [/HTML の本文にも画像の `alt` にも `aria-label` にも入れず/, 'keeps production directions off the page'],
  ]],
  ['references/landing-rules.md', [
    [/### 1\.1 Write Each Heading for Its Copy Role/, 'writes headings by copy role'],
    [/a deliberate spatial repeat and does not count as duplication/, 'keeps a deliberate logo repeat'],
    [/zero chars of text copy, with only the logo and film or photos, also fits/, 'allows a zero-copy mood hero'],
    [/This applies to a page with an `h1` or `h2` that holds 8 or more Japanese characters/, 'limits phrase wrapping to long headings'],
    [/A hero that carries no text copy, only the brand logo \(`\[data-brand-logo\]`\) and the video pause control/, 'spares a logo-only hero the scrim'],
  ]],
  ['references/landing-rules.ja.md', [
    [/### 1\.1 見出しは、章の言葉の役割に合わせて書く/, 'writes headings by copy role'],
    [/空間の意図による再掲であり、重複に数えない/, 'keeps a deliberate logo repeat'],
    [/文字のコピーを 0 字にして、ロゴと映像や写真だけで見せてもよい/, 'allows a zero-copy mood hero'],
    [/この指定が要るのは、日本語の文字が 8 字以上ある `h1` か `h2` を持つページである/, 'limits phrase wrapping to long headings'],
    [/文字のコピーを置かず、ブランドのロゴ（`\[data-brand-logo\]`）と動画の一時停止の操作（`\[data-video-toggle\]`）だけを重ねるヒーローには/, 'spares a logo-only hero the scrim'],
  ]],
  ['references/art-direction.md', [
    [/When the client's official brand film itself opens on the logo/, 'keeps an official film that opens on the logo'],
    [/only the brand logo \(`\[data-brand-logo\]`\) and the pause control \(`\[data-video-toggle\]`\), gets no full-frame scrim/, 'spares a logo-only hero the scrim'],
  ]],
  ['references/art-direction.ja.md', [
    [/依頼主の公式ブランド映像がロゴから始まる場合/, 'keeps an official film that opens on the logo'],
    [/だけを映像や写真に重ねるヒーローでは、全面の幕を敷かない/, 'spares a logo-only hero the scrim'],
  ]],
]) {
  const file = join(SKILL_DIR, doc);
  if (!existsSync(file)) { fail(`${doc} exists`); continue; }
  const text = read(file);
  for (const [re, label] of checks) expect(re.test(text), `${doc} ${label}`);
  const stale = /one way of thinking instead of a list of three services|narrow it to the one reason to ask|この会社や人に頼む意味を一つに絞る|What the reader should come away believing|読後に読み手に残したい認識|on a brand top page state one way of thinking|ブランドのトップでは考え方を一つ言い切る/.exec(text);
  expect(!stale, `${doc} drops the single brand-top rule`, stale?.[0]);
}

// 7. Static catalog build script produces valid inline JS in index.html and catalog-overlay.js
const buildScript = join(SKILL_DIR, '../../scripts/build-pages.mjs');
if (existsSync(buildScript)) {
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { execFileSync } = await import('node:child_process');
  const tmpOut = mkdtempSync(join(tmpdir(), 'lh-build-test-'));
  try {
    const envNoTrials = { ...process.env };
    delete envNoTrials.LH_TRIALS_DIR;
    execFileSync(process.execPath, [buildScript, '--out', tmpOut], { stdio: 'pipe', env: envNoTrials });
    const builtIndex = read(join(tmpOut, 'index.html'));
    const idxScript = builtIndex.split('<script>')[1]?.split('</script>')[0] || '';
    let idxErr = '';
    try { new Function(idxScript); } catch (e) { idxErr = String(e); }
    expect(!idxErr && idxScript.length > 100, 'build-pages.mjs index.html inline script has valid JS syntax', idxErr);
    const overlayJs = read(join(tmpOut, 'catalog-overlay.js'));
    let ovErr = '';
    try { new Function(overlayJs); } catch (e) { ovErr = String(e); }
    expect(!ovErr && overlayJs.length > 100, 'build-pages.mjs catalog-overlay.js has valid JS syntax', ovErr);
    expect(!builtIndex.includes('id="trials"') && !existsSync(join(tmpOut, 'trials')), 'build-pages.mjs without --trials or LH_TRIALS_DIR builds the single catalog with no trials section');

    // Comparison trials: a page without </body>, a "</body>" inside a script string, no token markers.
    const trialsDir = join(tmpOut, '..', `${tmpOut.split(/[\\/]/).pop()}-trials`);
    const trialOut = `${tmpOut}-with-trials`;
    try {
      const { mkdirSync } = await import('node:fs');
      mkdirSync(join(trialsDir, 'assets'), { recursive: true });
      const trialPage = '<!doctype html><html lang="ja"><meta charset="utf-8"><title>試作 &amp; 比較</title>'
        + '<p>trial</p><script>const doc = "<html><body>x</body></html>";</script></html>\n';
      writeFileSync(join(trialsDir, '01-sample.html'), trialPage);
      writeFileSync(join(trialsDir, 'loose.html'), '<p>no html element at all</p>');
      writeFileSync(join(trialsDir, 'assets', 'photo.jpg'), 'x');
      execFileSync(process.execPath, [buildScript, '--out', trialOut, '--trials', trialsDir], { stdio: 'pipe' });
      const copied = read(join(trialOut, 'trials', '01-sample.html'));
      const bar = copied.indexOf('<script data-catalog-trial-bar>');
      expect(bar > copied.indexOf('const doc = "<html><body>x</body></html>";</script>') && copied.trimEnd().endsWith('</html>'),
        'build-pages.mjs injects the trial back link before the final </html>, leaving script strings untouched');
      expect(read(join(trialOut, 'trials', 'loose.html')).includes('data-catalog-trial-bar'), 'build-pages.mjs appends the back link to a trial page without </body> or </html>');
      expect(existsSync(join(trialOut, 'trials', 'assets', 'photo.jpg')), 'build-pages.mjs copies the trial assets/ folder');
      const idx = read(join(trialOut, 'index.html'));
      expect(idx.includes('id="trials"') && idx.includes('href="trials/01-sample.html"') && idx.includes('試作 &amp; 比較'),
        'build-pages.mjs lists the trials at the top of index.html, paired by number');
      const idxScript2 = idx.split('<script>')[1]?.split('</script>')[0] || '';
      let err2 = '';
      try { new Function(idxScript2); } catch (e) { err2 = String(e); }
      expect(!err2, 'build-pages.mjs index.html with trials still has valid inline JS', err2);
      execFileSync(process.execPath, [buildScript, '--out', trialOut, '--trials', join(trialsDir, 'absent')], { stdio: 'pipe' });
      expect(!read(join(trialOut, 'index.html')).includes('id="trials"'), 'build-pages.mjs leaves the trials section out when the trials directory is missing');
      execFileSync(process.execPath, [buildScript, '--out', trialOut, '--no-trials'], { stdio: 'pipe', env: { ...process.env, LH_TRIALS_DIR: trialsDir } });
      expect(!read(join(trialOut, 'index.html')).includes('id="trials"'), 'build-pages.mjs --no-trials overrides LH_TRIALS_DIR');
    } catch (e) {
      fail('build-pages.mjs handles comparison trials', String(e.stderr || e));
    } finally {
      rmSync(trialsDir, { recursive: true, force: true });
      rmSync(trialOut, { recursive: true, force: true });
    }
  } finally {
    rmSync(tmpOut, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
section('# 8. Review board HTML (build-brief-review.mjs) and --partial-preview');
// ---------------------------------------------------------------------------
{
  const BUILDER = join(REFS, 'scripts/build-brief-review.mjs');
  const TEMPLATE = join(REFS, 'scripts/brief-review-template.html');
  if (!existsSync(BUILDER) || !existsSync(TEMPLATE)) {
    fail('build-brief-review.mjs and brief-review-template.html exist');
  } else {
    const { buildBriefReviewHtml, buildBriefReviewData, parsePrevReview, parseOptionArg } = await import(BUILDER);
    const dataOf = (html) => JSON.parse(/<script type="application\/json" id="brief-review-data">([\s\S]*?)<\/script>/.exec(html)[1]);
    const BRIEF = `# BRIEF: 現場点検アプリの導入相談ページ

出力先: /Users/alice/work/mocks/index.html
読んだ資料: PRODUCT.md、/Users/alice/work/notes/hearing.md

## 1. 読み手、流入の温度、申し込みで得られるもの
- 一次の読み手と、ページを開く直前の状況: [確定] 紙の点検表を使う設備管理会社の課長（出典: ヒアリングのメモ）
- 流入経路と温度（検索広告／記事や SNS／紹介や社名検索）: [補完案] 検索広告から複数社を比べに来る
- 読後に読み手に残したい認識（完成見出しの固定文言ではない）: [確定] 点検した日のうちに記録が事務所で見られる
- 主導線と、押したあとに進む実際の商談や手続き（資料にない時間や特典を作らない）: [確定] 導入相談の申し込み。担当者から日程の連絡が来る
- 副導線と、その具体的な中身: [補完案] 点検表の見本を受け取る

## 2. 打ち出す強み、成り立つ仕組み、申し込む直前のためらい
- 顧客が対価を払う対象（何を誰に任せるか、何を得るためか）: [確定] 点検記録の集計と共有を任せ、事務所の転記作業をなくす
- 1社分の、導入前と導入後の現場の様子: [仮置き: 公開前に実データへ差替] 転記に毎日2時間かかっていた事務所が当日中に集計を終える
- 申し込む直前のためらい（2〜3個）と、ページのどこで解くか:
  - 「今の様式を作り直すのが大変そう」は第2章で解く
  - 「費用が読めない」は第3章で解く

## 3. 手元の事実と証拠、公開してよい範囲
- 出してよい数字と出典: [要確認] 導入社数は公開の可否を確認中

## 4. 目指す世界観、参考にするサイト、三つの対立軸
- 目指すブランド像と、いまの認知と流入（1 節を使う。事実は [確定]、推測は [補完案]）: [補完案] 点検の現場を知る会社として名指しで相談される
- 密度（余白と世界観か、比較と数字か）: [補完案] 比較と数字寄り

## 5. 納得の階段と章立て
### サイト全体の役割と導線
- 流入 → このページの役割 → 次の行き先（単一 LP はこの1行だけにする）: 検索広告 → 紙の点検表を画面にできると分かる → 導入相談の申し込み

### ページの心理の流れ
転記に追われてきた課長が検索広告から来て、今の様式のまま始められると分かり、費用の目安で予算に照らせると判断する。

### 章立て
| 順 | 章の役割 | 解く疑問やためらい | 載せる中身とコピーの核 | 見せ方とパーツ（data-part か Custom） |
| --- | --- | --- | --- | --- |
| 1 | 最初の画面 | 何をしてくれるのか | 主訴求: 点検した日のうちに記録が事務所で見られる<br>見出し仮案: 紙の点検表が／その日にデータになる | H15、見出しとボタン1つ、本文なし |
| 2 | 今の様式のまま始められる | 様式を作り直すのが大変そう | 主訴求: 紙の様式を取り込んで画面を作る<br>補足: [補完案] 取り込みは導入支援の担当が行う | Custom、見出しと短い対比の項目2列 |
| 3 | 料金の目安 | 費用が読めない | 主訴求: 月額の目安と適用条件<br>固定文言: 初期費用は様式の数で決まります<br>要確認: 最低契約期間 | C03 |

## 6. 未決事項と、資料の間の食い違い
- [要確認] 導入社数の公開可否
`;
    const PRODUCT = `# 点検記録サービス
設備点検の記録を紙から画面に移すサービス。社内の進め方は Issue #42 を参照。

## Users
- 読み手 | 設備管理会社の課長
- いまの悩み | 点検のたびに転記に追われる
- 期待する関係 | 様式を変えずに始めたい

## Positioning
- 強み | 紙の様式をそのまま画面にする。詳細は /Users/alice/secret/plan.md と .agents/notes/x.md にある。

## 内部メモ（非公開）
- 値引きの上限 | 30%まで。ALICE-SECRET-TOKEN
`;
    const INTERNAL_RE = /\b[HVTUSCAMX]\d{2}\b|jp-saas-crisp|linear-obsidian|stripe-slate|editorial-mincho|sanu-earth|corporate-navy|recruit-vivid|clinic-gentle|architect-mono|emerald-cloud|\bCustom\b/;
    const dataText = (html) => /<script type="application\/json" id="brief-review-data">([\s\S]*?)<\/script>/.exec(html)[1];
    let html = '';
    let data = null;
    try {
      html = buildBriefReviewHtml({ briefText: BRIEF, productText: PRODUCT, briefPath: 'BRIEF.md' });
      data = dataOf(html);
    } catch (e) {
      fail('build-brief-review.mjs builds the review board from the standard six-part BRIEF.md with PRODUCT.md', String(e.stack || e));
    }
    if (data) {
      const B = data.board;
      const views = ['plan', 'story', 'design', 'final'].filter((p) => html.includes(`role="tabpanel" id="view-${p}"`));
      expect(views.length === 4 && /id="stepper"/.test(html) && ['plan', 'story', 'design', 'final'].every((p) => html.includes(`id="step-${p}"`)),
        'build-brief-review.mjs writes one board with the four-step stepper (plan, story, design, final)');
      expect(!/class="wf|\.wf[-_ {]|wireframe\(/.test(html), 'the board has no grey wireframe (.wf) at all');
      expect(!/<script[^>]+src=|<link[^>]+rel="stylesheet"|@import/i.test(html), 'the review board HTML is self-contained (no external script or stylesheet)');
      const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
      let syntax = '';
      try { scripts.forEach((s) => new Function(s)); } catch (e) { syntax = String(e); }
      expect(scripts.length === 1 && !syntax, 'the review board inline script parses', syntax);
      expect(/^rev-[0-9a-f]{8}$/.test(data.rev) && /^rev-[0-9a-f]{8}$/.test(data.planRev) && html.includes(`data-rev="${data.rev}"`) && html.includes('data-stage="plan"')
        && data.stage === 'plan' && data.status === 'pending_review',
        'the board carries rev and planRev ids, starts at the plan stage and unapproved', `${data.rev} ${data.stage} ${data.status}`);
      expect(/<dialog id="note-dialog"/.test(html) && /localStorage/.test(html) && html.includes('changes_requested') && html.includes("'approved'")
        && html.includes('decisionChoices') && html.includes('selectedOption') && html.includes('keepElements'),
        'the board has the note dialog, browser storage, separate change-request and approval exports, and exports decision choices, the selected option and the elements to keep');
      const leaks = ['/Users/', 'alice', 'secret', 'ALICE-SECRET-TOKEN', '値引き', 'Issue #42', '.agents/', '内部メモ'].filter((s) => html.includes(s));
      const internal = INTERNAL_RE.exec(dataText(html));
      expect(!leaks.length && !internal && data.meta.output === 'index.html' && B.product?.sections.length === 2,
        'local paths, internal references, non-public PRODUCT.md sections, part IDs and token names stay out of the board', `leaked: ${leaks.join(' ')} ${internal?.[0] || ''}`);
      expect(B.pitch?.text === '点検した日のうちに記録が事務所で見られる' && B.snapshot.length === 3
        && B.snapshot[1].text === '点検記録の集計と共有を任せ、事務所の転記作業をなくす' && B.snapshot[1].kinds.includes('confirmed')
        && B.snapshot[2].text === '導入相談の申し込み' && /日程の連絡/.test(B.snapshot[2].raw),
        'without a digest the pitch and the three cards take the first sentence and fold the rest away', JSON.stringify(B.snapshot));
      const st = B.story;
      expect(st.length === 3 && st[0].question === '何をしてくれるのか' && st[0].answer === '点検した日のうちに記録が事務所で見られる'
        && st[0].draftHeading === '紙の点検表が／その日にデータになる' && st[2].must.some((m) => m.includes('初期費用は様式の数で決まります')) && st[2].open[0] === '最低契約期間',
        'the story map gives each chapter its question, answer, draft heading apart from fixed wording, and open items', JSON.stringify(st));
      expect(st[1].hesitations.length === 1 && st[2].hesitations.length === 1 && st[1].kinds.includes('proposed'),
        'each last-minute hesitation sits on the chapter that answers it, and a [Proposed] item keeps its marker in section 5', JSON.stringify(st.map((c) => [c.hesitations, c.kinds])));
      expect(B.decisions.length >= 2 && B.decisions.every((d) => d.status === 'open') && B.decisions.some((d) => d.topic === '最低契約期間')
        && B.premises.confirmed.length === 4 && B.premises.proposed.length >= 4 && B.premises.synthetic.length === 1,
        'only open items become decision cards; confirmed, proposed and synthetic items fold into premises', JSON.stringify({ d: B.decisions.length, p: Object.fromEntries(Object.entries(B.premises).map(([k, v]) => [k, v.length])) }));
      expect(B.flow.mode === 'single' && B.flow.pages.length === 0 && B.flow.nodes.length === 3 && !B.flow.derived && B.storyIntro?.text,
        'a single landing page gets one three-node flow and its story, with no site hierarchy', JSON.stringify(B.flow));
      expect(B.shifts.length === 1 && B.shifts[0].before === '点検のたびに転記に追われる', 'without a digest the change for the customer pairs the frustration with what the customer pays for', JSON.stringify(B.shifts));
      expect(html.includes('raw-ref') && /3案試作|three options/.test(html), 'the template folds source text in raw-ref details and offers the plan approval that leads to the three options');

      // A long item is cut to one short card line; the full text stays folded.
      const longBrief = BRIEF.replace('[確定] 点検記録の集計と共有を任せ、事務所の転記作業をなくす',
        '[確定] 点検記録の集計と共有を任せ、事務所の転記作業をなくし、現場の担当者が紙の点検表を持ち帰って事務所の端末に打ち直すための残業と、月末にまとめて表計算に貼り付け直すための確認作業と、取引先へ報告書を送る前の二重の読み合わせをなくし、点検した日のうちに記録と写真が事務所と取引先の両方で見られる状態にする');
      const longData = buildBriefReviewData({ briefText: longBrief, briefPath: 'BRIEF.md' });
      const pays = longData.board.snapshot.find((c) => /対価/.test(c.label));
      expect(pays && pays.text.length <= 80 && pays.text.endsWith('…') && pays.raw.length > 120, 'a long BRIEF.md item becomes a card of 80 characters or fewer with the full text folded away', JSON.stringify(pays));

      // Digest: the director's summary overrides the automatic one, and internal IDs are rewritten.
      const dir = mkdtempSync(join(tmpdir(), 'lh-board-'));
      try {
        mkdirSync(join(dir, 'shots'));
        writeFileSync(join(dir, 'shots', 'ref.png'), 'png');
        for (const id of ['a', 'b', 'c']) writeFileSync(join(dir, `preview-${id}.html`), `<!doctype html><title>${id}</title>`);
        writeFileSync(join(dir, 'BRIEF.md'), BRIEF);
        const digest = {
          pitch: '紙の点検表を使う設備管理会社へ、点検した日のうちに記録が見られる仕組みを届ける（H08）',
          Snapshot: [{ label: '想定する読み手', summary: '転記に追われる設備管理会社の課長' }],
          shifts: [{ before: '点検後に毎日転記する', after: '点検した日に共有される' }],
          brand: {
            current: '比較中の来訪が中心', target: '現場を知る会社として名指しされる', toneSummary: '短く誇張しない（トークン: corporate-navy）',
            avoid: ['未確認の数字'], axes: { density: 3, lead: 1, energy: 9 },
            references: [{ name: '参考サイトA', url: 'https://example.com/', image: 'shots/ref.png', borrow: '冒頭で頼める仕事を示す。H08 または H16 の構図', adapt: 'linear-obsidian の暗さは使わない' }],
          },
          decisions: [{ id: 'dec-pricing', topic: '最低契約期間', impactOptions: ['個別見積もりとして載せる', '料金章を保留する'] }],
          story: [{ n: 1, role: '最初の画面', question: '何をしてくれるのか？', answer: '点検した日のうちに記録が見られる', must: ['V09 の写真枠は使わない'] }],
          design: { sharedCopySummary: '全案とも同じ原稿', options: [{ id: 'A', title: '人物と対話', intent: '体温を出す', src: 'preview-a.html' }] },
        };
        writeFileSync(join(dir, 'BRIEF.board.json'), JSON.stringify(digest));
        const out = join(dir, 'BRIEF.review.html');
        const dHtml = buildBriefReviewHtml({ briefText: BRIEF, digest, stage: 'plan', briefPath: join(dir, 'BRIEF.md'), digestPath: join(dir, 'BRIEF.board.json'), outPath: out });
        const d = dataOf(dHtml);
        const ref = d.board.brand.references[0];
        expect(d.board.pitch.text.startsWith('紙の点検表を使う') && !/H08/.test(d.board.pitch.text) && d.board.snapshot[0].text === '転記に追われる設備管理会社の課長'
          && d.board.shifts[0].after === '点検した日に共有される' && d.board.decisions[0].impactOptions.length === 2 && d.board.brand.axes.energy.pos === 4,
          'a BRIEF.board.json digest supplies the pitch, cards, shifts, decision options and axes (clamped to 0-4)', JSON.stringify(d.board).slice(0, 400));
        expect(!INTERNAL_RE.exec(dataText(dHtml)) && /ヒーローの構図/.test(ref.borrow) && !/ヒーローの構図 または/.test(ref.borrow) && /濃色/.test(ref.adapt) && !/トークン/.test(d.board.brand.tone.text),
          'token names and part IDs written in the digest become plain descriptions or disappear', JSON.stringify({ ref, tone: d.board.brand.tone }));
        expect(ref.image === 'shots/ref.png' && ref.url === 'https://example.com/' && !dHtml.includes(dir),
          'a reference screenshot is linked relative to the board, and no absolute path is embedded', JSON.stringify(ref));

        // Design stage: options as real mocks; the rev changes with the stage, the planRev does not.
        const opts = ['A:人物と対話を主役にした相談型:打ち合わせの体温を出す:preview-a.html', 'B:書体と余白のスタジオ型:preview-b.html', 'C:実画面が主役のプロダクト型:記録が画面に変わる:preview-c.html'].map(parseOptionArg);
        const cwd = process.cwd();
        process.chdir(dir);
        let des;
        try {
          des = buildBriefReviewData({ briefText: BRIEF, digest, stage: 'design', options: opts, briefPath: join(dir, 'BRIEF.md'), digestPath: join(dir, 'BRIEF.board.json'), outPath: out });
        } finally { process.chdir(cwd); }
        const plan = buildBriefReviewData({ briefText: BRIEF, digest, stage: 'plan', briefPath: join(dir, 'BRIEF.md'), digestPath: join(dir, 'BRIEF.board.json'), outPath: out });
        const o = des.board.design.options;
        expect(o.length === 3 && o.map((x) => x.id).join('') === 'ABC' && o[0].src === 'preview-a.html' && o.every((x) => x.exists) && o[1].intent === '' && o[1].title === '書体と余白のスタジオ型'
          && des.targets.some((x) => x.id === 'option-B') && des.targets.some((x) => x.id === 'design-choice'),
          'design options A/B/C come from --option (overriding the digest), link their mocks and get comment targets', JSON.stringify(o));
        expect(des.stage === 'design' && des.rev !== plan.rev && des.planRev === plan.planRev, 'moving to the design stage changes rev but keeps planRev', `${plan.rev} ${des.rev} ${plan.planRev} ${des.planRev}`);

        // Plan approval carried into the design stage; a design approval with the chosen option.
        const planApproval = JSON.stringify({ rev: plan.rev, planRev: plan.planRev, stage: 'plan', decision: 'approved', reviewedAt: '2026-01-01T00:00:00Z', decisionChoices: [{ id: 'dec-pricing', topic: '最低契約期間', choice: '個別見積もりとして載せる' }], comments: [] });
        const des2 = buildBriefReviewData({ briefText: BRIEF, digest, stage: 'design', options: opts, prevReviewText: planApproval, briefPath: join(dir, 'BRIEF.md'), outPath: out, digestPath: join(dir, 'BRIEF.board.json') });
        expect(des2.planApproval?.planRev === plan.planRev && !des2.planChanged && des2.status === 'pending_review' && des2.prev.decisionChoices[0].choice === '個別見積もりとして載せる',
          'a plan approval is carried into the design stage, which still waits for its own choice', JSON.stringify({ a: des2.planApproval, s: des2.status }));
        const changed = buildBriefReviewData({ briefText: BRIEF.replace('費用が読めない', '費用の総額が読めない'), digest, stage: 'design', options: opts, prevReviewText: planApproval, briefPath: join(dir, 'BRIEF.md'), outPath: out, digestPath: join(dir, 'BRIEF.board.json') });
        expect(!changed.planApproval && changed.planChanged, 'when the plan changes after approval, the design board warns that 01 and 02 need another look');
        const pick = JSON.stringify({ rev: des2.rev, planRev: des2.planRev, stage: 'design', decision: 'approved', selectedOption: 'B', keepElements: 'A案の人物写真', planApproval: des2.planApproval, comments: [{ targetId: 'design-choice', sectionTitle: 'デザインへの修正指示', comment: '見出しを小さく' }] });
        const des3 = buildBriefReviewData({ briefText: BRIEF, digest, stage: 'design', options: opts, prevReviewText: pick, briefPath: join(dir, 'BRIEF.md'), outPath: out, digestPath: join(dir, 'BRIEF.board.json') });
        expect(des3.status === 'approved' && des3.designChoice?.option === 'B' && des3.designChoice.keepElements === 'A案の人物写真', 'a design choice of the same revision is shown as approved with the selected option and the elements to keep', JSON.stringify(des3.designChoice));
        writeFileSync(join(dir, 'index.html'), '<!doctype html><title>final</title>');
        const fin = buildBriefReviewData({ briefText: BRIEF, digest, stage: 'final', options: opts, finalMock: join(dir, 'index.html'), prevReviewText: pick, briefPath: join(dir, 'BRIEF.md'), outPath: out, digestPath: join(dir, 'BRIEF.board.json') });
        expect(fin.stage === 'final' && fin.board.final.src === 'index.html' && fin.board.final.exists && fin.designChoice?.option === 'B' && fin.status === 'pending_review' && fin.planApproval,
          'the final stage links the finished page, carries the chosen option and the plan approval, and waits for the final approval', JSON.stringify(fin.board.final));
        const pickMd = `# 制作レビュー\n\n- 版: ${des2.rev}\n- 段階: design\n- 判定: 承認 (approved)\n- 採用案: B\n\n## 項目ごとの赤入れ\n\n### B案 (\`option-B\`)\n\n余白を少し詰める\n`;
        const parsedPick = parsePrevReview(pickMd);
        expect(parsedPick?.stage === 'design' && parsedPick.selectedOption === 'B' && parsedPick.decision === 'approved' && parsedPick.comments[0]?.targetId === 'option-B',
          'a readable review.md of the design stage is accepted with its stage, option and notes', JSON.stringify(parsedPick));

        // CLI: --digest, --stage, --option, --final-mock; default output; exit 2 on bad input.
        const cliOk = spawnSync(process.execPath, [BUILDER, '--brief', 'BRIEF.md', '--digest', 'BRIEF.board.json', '--stage', 'design', '--option', 'A:人物:preview-a.html', '--option', 'B:書体:余白:preview-b.html'], { encoding: 'utf8', cwd: dir });
        const cliData = existsSync(out) ? dataOf(readFileSync(out, 'utf8')) : null;
        expect(cliOk.status === 0 && /brief-review: wrote BRIEF\.review\.html \(rev-[0-9a-f]{8}, design, pending_review\)/.test(cliOk.stdout) && cliData?.board.design.options.length === 2,
          'build-brief-review.mjs CLI reads --digest, --stage and repeated --option and writes <brief>.review.html', cliOk.stdout + cliOk.stderr);
        const badStage = spawnSync(process.execPath, [BUILDER, '--brief', 'BRIEF.md', '--stage', 'wire'], { encoding: 'utf8', cwd: dir });
        const badOption = spawnSync(process.execPath, [BUILDER, '--brief', 'BRIEF.md', '--option', 'preview-a.html'], { encoding: 'utf8', cwd: dir });
        const noBrief = spawnSync(process.execPath, [BUILDER], { encoding: 'utf8' });
        expect(badStage.status === 2 && badOption.status === 2 && noBrief.status === 2 && /--brief/.test(noBrief.stderr), 'build-brief-review.mjs CLI exits 2 on a bad --stage, a malformed --option or a missing --brief');
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }

      // --prev-review round trip on the plan stage: an approval of an older revision never carries over.
      const prevJson = JSON.stringify({
        format: 'landing-humanizer/brief-review@2', rev: data.rev, planRev: data.planRev, stage: 'plan', decision: 'approved', reviewedAt: '2026-01-01T00:00:00Z', overallNote: '全体はこの方向で',
        comments: [
          { targetId: 'chapter-2', sectionTitle: '第2章', comment: '対比の左側を具体的に書く' },
          { targetId: 'retired-block', sectionTitle: '旧版だけの項目', comment: '旧版にだけあった赤入れ' },
        ],
      });
      const same = buildBriefReviewData({ briefText: BRIEF, productText: PRODUCT, prevReviewText: prevJson, briefPath: 'BRIEF.md' });
      expect(same.rev === data.rev && same.status === 'approved', 'an approval of the same revision is shown as approved');
      const edited = BRIEF.replace('取り込みは導入支援の担当が行う', '取り込みは導入支援の担当が行い、様式の写真を送るだけで済む');
      const v2html = buildBriefReviewHtml({ briefText: edited, productText: PRODUCT, prevReviewText: prevJson, briefPath: 'BRIEF.md' });
      const v2 = dataOf(v2html);
      expect(v2.rev !== data.rev && v2.status === 'pending_review' && v2.statusKind === 'revised' && v2html.includes('data-status="pending_review"'),
        'after one edit the revision changes and the old approval resets to pending_review', `${v2.rev} ${v2.status}`);
      expect(v2.prev?.rev === data.rev && v2html.includes('対比の左側を具体的に書く') && v2html.includes('旧版にだけあった赤入れ') && v2.targets.some((x) => x.id === 'chapter-2'),
        'the previous comments are kept in the new board as notes on the older revision');
      const md = `# 企画レビュー\n\n- 版: ${data.rev}\n- 判定: 承認 (approved)\n\n## 項目ごとの赤入れ\n\n### 第2章 今の様式のまま始められる (\`chapter-2\`)\n\n対比の左側を具体的に書く\n`;
      const fromMd = parsePrevReview(md);
      const v2md = buildBriefReviewData({ briefText: edited, productText: PRODUCT, prevReviewText: md, briefPath: 'BRIEF.md' });
      expect(fromMd?.decision === 'approved' && fromMd.comments[0]?.targetId === 'chapter-2' && v2md.status === 'pending_review' && v2md.prev.comments.length === 1,
        'a readable review.md is accepted as --prev-review and resets an old approval too', JSON.stringify(fromMd));
      const withData = `${md}\n<!-- brief-review-data\n${JSON.stringify({ rev: data.rev, decision: 'changes_requested', comments: [{ targetId: 'pitch', sectionTitle: 'コアバリュー', comment: '出典--確認' }] }).replace(/--/g, '-\\u002d')}\n-->\n`;
      const parsed = parsePrevReview(withData);
      expect(parsed?.decision === 'changes_requested' && parsed.comments[0].comment === '出典--確認', 'the data comment of an exported review.md takes precedence over the readable part');
    }

    // Older scripts: no flow, no story, no content labels; or one "## 01" heading per chapter.
    const SHORT = `# 月額制の受託開発
## 1. 読み手・流入・オファー
[確定] 新規事業のシステムを発注する事業責任者。比較中。
## 2. 何に対価を払うか
[確定] 仕様が固まる前から月額制のチームに開発を頼める。
## 5. 対象の章
| # | 役割 | 疑問 | コピーの核 | 枠 |
|---|---|---|---|---|
| 1 | 開発の頼み方を示す | 仕様が決まらなくても進められるのか | 開発中の画面を毎週確認できる | H08、見出し1本 |
## 6. 未決
[要確認] 契約範囲と費用条件
`;
    const LEGACY = `# 月額定額のシステム開発
外注先を見直す発注者に伝える。

## 01 提供する価値
- 読者の疑問 | 何を頼める会社か？
- 見出し案 | 事業の成長を支える開発
- 意図 | 何のために、どんな契約で頼めるか
- 見せ方 | 相談の場面を大きく見せる

## 02 従来の外注との違い
- 読者の疑問 | 今の外注先と何が違う？
- 比較 | 仕様を発注側だけで決める → 開発チームも機能を提案
- 意図 | 発注者の不満と頼み方の違いを対応させる
- 要確認 | 機能提案の担当と契約範囲
`;
    for (const [name, text, check] of [
      ['a short script without flow, story or content labels', SHORT, (d) => d.board.story.length === 1 && d.board.story[0].answer === '開発中の画面を毎週確認できる' && d.board.flow.derived && d.board.flow.mode === 'single' && !d.board.storyIntro && d.board.decisions.length === 1 && d.board.story[0].must.every((m) => !/H08/.test(m))],
      ['the older per-chapter heading script', LEGACY, (d) => d.board.story.length === 2 && d.board.shifts[0]?.after === '開発チームも機能を提案' && d.board.story[0].draftHeading && d.board.decisions.length === 1 && d.board.pitch?.text === '外注先を見直す発注者に伝える'],
    ]) {
      try {
        const d = dataOf(buildBriefReviewHtml({ briefText: text }));
        expect(check(d), `build-brief-review.mjs reads ${name}`, JSON.stringify({ story: d.board.story, flow: d.board.flow, shifts: d.board.shifts }).slice(0, 600));
      } catch (e) {
        fail(`build-brief-review.mjs reads ${name}`, String(e.stack || e));
      }
    }

    // A multi-page site lists each page with its role, arrival and next step.
    const MULTI = BRIEF.replace(/### サイト全体の役割と導線\n[^\n]+\n/, `### サイト全体の役割と導線
- トップ: 会社の全体像を示す／社名検索と紹介／サービス詳細
- サービス詳細: 頼める仕事と料金を示す／検索広告とトップ／導入相談
`);
    const multi = buildBriefReviewData({ briefText: MULTI });
    expect(multi.board.flow.mode === 'multi' && multi.board.flow.pages.length === 2 && multi.board.flow.pages[1].next === '導入相談', 'a multi-page brief lists each page with its role, arrival and next step', JSON.stringify(multi.board.flow));

    // New template: the reader's impression, the visual-vs-verbal division and copy roles in column 5 or 4.
    const roleBrief = `# BRIEF: 研磨の工房のブランドトップ

## 1. 読み手、流入の温度、申し込みで得られるもの
- 一次の読み手と、ページを開く直前の状況: [確定] 贈り物を探して社名で検索した人
- 読後に読み手が抱く感想（画面に直書きする見出しではなく、ページ全体から感じ取る印象）: [補完案] 手で磨いた高級な工芸品だ
- 主導線と、押したあとに進む実際の商談や手続き（資料にない時間や特典を作らない）: [確定] 公式の通販で選ぶ

## 4. 目指す世界観、参考にするサイト、三つの対立軸
- 目指すブランド像と、いまの認知と流入（1 節を使う。事実は [確定]、推測は [補完案]）: [補完案] 指名で選ばれる工房
- 第一印象・読後の感想と、視覚と言葉の分担（映像・写真・ロゴに語らせるか、案内見出しと実物で見せるか、言葉と数値で即答するか）: [補完案] 冒頭はロゴと職人の映像に語らせ、製品は写真と品種名で見せる

## 5. 納得の階段と章立て
### 章立て
| 順 | 章の役割 | 解く疑問やためらい | 載せる中身とコピーの核 | 見せ方と枠の条件（パーツは試作の段で決める） |
| --- | --- | --- | --- | --- |
| 1 | 第一印象 | どんな工房か | 主訴求: 職人が一点ずつ磨く | 言葉の役割: キャッチなし、ロゴと研磨の映像 |
| 2 | 製品一覧 | 何を買えるか | 主訴求: タンブラーとマグ<br>言葉の役割: 案内見出し | 写真と品種名だけ |
| 3 | 通販への案内 | どこで買えるか | 主訴求: 公式の通販 | Copy role: Persuasive heading, one line |
`;
    const rb = buildBriefReviewData({ briefText: roleBrief, briefPath: 'BRIEF.md' }).board;
    const division = rb.snapshot.find((c) => c.label === '視覚と言葉の分担');
    expect(/手で磨いた高級な工芸品だ/.test(rb.pitch?.text || '') && division && /ロゴと職人の映像/.test(division.text),
      'build-brief-review.mjs reads the new section 1 impression and the section 4 visual-vs-verbal division', JSON.stringify({ pitch: rb.pitch, snapshot: rb.snapshot }));
    const [c1, c2, c3] = rb.story;
    expect(c1.must[0] === '言葉の役割: キャッチなし' && c1.copyRole === 'キャッチなし' && c1.answer === '職人が一点ずつ磨く'
      && c2.must[0] === '言葉の役割: 案内見出し' && c2.answer === 'タンブラーとマグ' && !/言葉の役割/.test(c2.answer)
      && c3.copyRole === 'Persuasive heading' && c3.must[0] === '言葉の役割: Persuasive heading' && c3.must.filter((x) => /Persuasive/.test(x)).length === 1,
      'build-brief-review.mjs reads the copy role from column 5 or column 4 into the story without mixing it into the primary point', JSON.stringify(rb.story.map((c) => ({ must: c.must, answer: c.answer, role: c.copyRole }))));
    const enBrief = `# BRIEF: Polishing studio

## 1. Reader, arrival temperature and offer
- Primary reader and the situation just before opening the page: [Confirmed] gift buyers searching the name
- Impression the reader should leave with (not literal headline copy on screen, but what the whole page makes them feel): [Proposed] a hand-polished craft object
- Primary action and the real conversation or procedure that follows (no duration or perk the material lacks): [Confirmed] buy at the official shop

## 4. Atmosphere, benchmarks and the three axes
- First impression, reader takeaway, and visual-vs-verbal division (let film, photo or logo speak, pair navigation headings with real works, or answer immediately with copy and numbers): [Proposed] the logo and film speak first

## 5. Conviction ladder and section script
### Chapters
| # | Role of the chapter | Question or hesitation it resolves | Concrete content and the core of the copy | Presentation and frame limits (parts are chosen with the design options) |
| --- | --- | --- | --- | --- |
| 1 | First impression | What studio is this | Primary point: hand-polished one by one | Copy role: No tagline, logo and film |
`;
    const eb = buildBriefReviewData({ briefText: enBrief, briefPath: 'BRIEF.md' }).board;
    expect(/hand-polished craft object/.test(eb.pitch?.text || '') && eb.snapshot.some((c) => c.label === 'Visual and verbal division' && /logo and film/.test(c.text))
      && eb.story[0].must[0] === 'Copy role: No tagline' && eb.story[0].answer === 'hand-polished one by one',
      'build-brief-review.mjs reads the English impression, division and copy role labels', JSON.stringify({ pitch: eb.pitch, snapshot: eb.snapshot, story: eb.story }));
  }
}

// Round 8 review board: the synthetic-items label, mock paths from another working directory,
// spoken approvals synced from the CLI, concept comparison with the director's pick, and the template.
{
  const BUILDER8 = join(REFS, 'scripts/build-brief-review.mjs');
  const TEMPLATE8 = join(REFS, 'scripts/brief-review-template.html');
  if (existsSync(BUILDER8) && existsSync(TEMPLATE8)) {
    const { buildBriefReviewData, buildBriefReviewHtml } = await import(BUILDER8);
    const dataOf8 = (html) => JSON.parse(/<script type="application\/json" id="brief-review-data">([\s\S]*?)<\/script>/.exec(html)[1]);
    const synthOf = (line) => buildBriefReviewData({ briefText: `# BRIEF: 試験\n\n## 3. 手元の事実と証拠、公開してよい範囲\n${line}\n`, briefPath: 'BRIEF.md' });
    const oldJa = synthOf('- [仮置き] の一覧、または架空の数字を作らない範囲: [確定] 架空の数字は作らない');
    expect(oldJa.counts.synthetic === 0 && oldJa.board.counts.synthetic === 0 && !oldJa.board.premises.synthetic.length && !/\[仮置き\]/.test(oldJa.ledger[0]?.label || ''),
      'the old template label "[仮置き] の一覧...:" with the value "[確定] 架空の数字は作らない" counts no synthetic entry', JSON.stringify(oldJa.ledger));
    const negations = [
      '- [仮置き] の一覧、または架空の数字を作らない範囲: 架空の数字は一切作成しない',
      '- 仮置きの一覧、または架空の数字を作らない範囲: なし',
      '- [Synthetic] items, or the line no invented figure may cross: [Confirmed] No invented figures',
      '- Synthetic items list, or scope where no invented figures are allowed: None'].map((l) => synthOf(l).counts.synthetic);
    const realOnes = [
      '- 仮置きの一覧、または架空の数字を作らない範囲: 導入社数 120 社（見本）',
      '- [仮置き] の一覧、または架空の数字を作らない範囲: [仮置き: 公開前に差替] 導入社数 120 社',
      '- Synthetic items list, or scope where no invented figures are allowed: a quote from a sample studio'].map((l) => synthOf(l).counts.synthetic);
    expect(negations.every((n) => n === 0) && realOnes.every((n) => n === 1),
      'the new Japanese and English synthetic-items labels count a listed item, and a "none / no invented figures" value counts nothing', JSON.stringify({ negations, realOnes }));

    const root = mkdtempSync(join(tmpdir(), 'lh-board8-'));
    try {
      const job = join(root, 'job');
      mkdirSync(job);
      const brief8 = `# BRIEF: 研ぎ工房の紹介ページ

## 1. 読み手、流入の温度、申し込みで得られるもの
- 一次の読み手と、ページを開く直前の状況: [確定] 包丁の研ぎ直しを探す料理人

## 3. 手元の事実と証拠、公開してよい範囲
- 仮置きの一覧、または架空の数字を作らない範囲: 架空の数字は作らない

## 5. 納得の階段と章立て
### 章立て
| 順 | 章の役割 | 解く疑問やためらい | 載せる中身とコピーの核 | 見せ方とフレームの制約 |
| --- | --- | --- | --- | --- |
| 1 | 最初の画面 | どんな工房か | 主訴求: 一本ずつ手で研ぐ | 言葉の役割: キャッチなし |
`;
      writeFileSync(join(job, 'BRIEF.md'), brief8);
      for (const id of ['a', 'b', 'c']) writeFileSync(join(job, `preview-${id}.html`), `<!doctype html><title>${id}</title>`);
      writeFileSync(join(job, 'index.html'), '<!doctype html><title>final</title>');
      const digest8 = { design: {
        comparisonMode: 'concept',
        recommendation: { option: 'B', reason: '砥石に向かう手元の場面が、一本ずつ研ぐ仕事をいちばん短く伝える' },
        options: [
          { id: 'A', title: '工房の朝', intent: '開店前の作業台', src: 'preview-a.html' },
          { id: 'B', title: '砥石と手元', intent: '刃を当てる瞬間', src: 'preview-b.html', adoptedReferences: [{ name: '参考リンク', url: 'https://example.com/', depth: '構図確認', change: '大小で主従を表す構図を、主事例1件と補足2件に変更' }] },
          { id: 'C', title: '研ぎ上がり', intent: '光る刃先', src: 'preview-c.html' }] } };
      writeFileSync(join(job, 'BRIEF.board.json'), JSON.stringify(digest8));
      const cli = (args) => spawnSync(process.execPath, [BUILDER8, ...args], { encoding: 'utf8', cwd: root });
      const outFile = join(job, 'BRIEF.review.html');

      const other = cli(['--brief', 'job/BRIEF.md', '--stage', 'design', '--option', 'A:題:preview-a.html', '--final-mock', 'index.html']);
      const od = existsSync(outFile) ? dataOf8(readFileSync(outFile, 'utf8')) : null;
      expect(other.status === 0 && !other.stderr && od?.board.design.options[0]?.src === 'preview-a.html' && od.board.design.options[0].exists && od.board.final.src === 'index.html' && od.board.final.exists,
        'run from another working directory, --option A:題:preview-a.html and --final-mock resolve the files beside BRIEF.md', other.stderr + JSON.stringify(od?.board.design));
      rmSync(outFile, { force: true });
      const missing = cli(['--brief', 'job/BRIEF.md', '--stage', 'design', '--option', 'A:題:no-such-mock.html']);
      expect(missing.status === 0 && /not found: no-such-mock\.html/.test(missing.stderr) && existsSync(outFile),
        'a mock found in no folder still writes the board (exit 0) and warns on stderr', missing.stderr);

      const planned = cli(['--brief', 'job/BRIEF.md', '--stage', 'plan', '--plan-approved']);
      const pd = dataOf8(readFileSync(outFile, 'utf8'));
      expect(planned.status === 0 && pd.status === 'approved' && pd.planApproval?.planRev === pd.planRev && /, plan, approved\)/.test(planned.stdout),
        '--plan-approved records the current planRev as approved on the plan board', planned.stdout + JSON.stringify(pd.planApproval));

      const chosen = cli(['--brief', 'job/BRIEF.md', '--digest', 'job/BRIEF.board.json', '--stage', 'design', '--plan-approved', '--selected-option', 'c', '--comparison-mode', 'concept']);
      const cd = dataOf8(readFileSync(outFile, 'utf8'));
      const optB = cd.board.design.options.find((o) => o.id === 'B');
      expect(chosen.status === 0 && cd.status === 'approved' && cd.designChoice?.option === 'C' && cd.planApproval?.planRev === cd.planRev,
        '--selected-option C on the design stage records option C as chosen, and --plan-approved carries the plan approval', chosen.stderr + JSON.stringify({ c: cd.designChoice, a: cd.planApproval }));
      expect(cd.board.design.comparisonMode === 'concept' && cd.board.design.recommendation?.option === 'B' && /砥石に向かう手元/.test(cd.board.design.recommendation.reason)
        && optB?.adoptedReferences?.[0]?.url === 'https://example.com/' && /主事例1件と補足2件/.test(optB.adoptedReferences[0].text) && optB.adoptedReferences[0].depth === '構図確認',
        'concept comparison carries the comparison mode, the director\'s pick with its reason and the references each option adopted', JSON.stringify(cd.board.design));

      const viaDigest = buildBriefReviewData({ briefText: brief8, digest: { design: { comparisonMode: 'design', options: digest8.design.options } }, stage: 'design', briefPath: join(job, 'BRIEF.md'), outPath: outFile, comparisonMode: 'concept' });
      const plain = buildBriefReviewData({ briefText: brief8, digest: { design: { options: digest8.design.options.map(({ adoptedReferences, ...o }) => o) } }, stage: 'design', briefPath: join(job, 'BRIEF.md'), outPath: outFile });
      expect(viaDigest.board.design.comparisonMode === 'concept' && !('comparisonMode' in plain.board.design) && !('recommendation' in plain.board.design) && plain.board.design.options.every((o) => !('adoptedReferences' in o)) && plain.status === 'pending_review' && !plain.designChoice,
        '--comparison-mode overrides the digest, and a board without the new fields keeps the earlier design data unchanged', JSON.stringify(plain.board.design));

      const planPick = cli(['--brief', 'job/BRIEF.md', '--stage', 'plan', '--selected-option', 'B']);
      const badMode = cli(['--brief', 'job/BRIEF.md', '--comparison-mode', 'mood']);
      const badPick = cli(['--brief', 'job/BRIEF.md', '--selected-option', 'B2']);
      expect(planPick.status === 0 && /ignored on the plan stage/.test(planPick.stderr) && badMode.status === 2 && badPick.status === 2,
        '--selected-option on the plan stage only warns; a bad --comparison-mode or --selected-option exits 2', [planPick.stderr, badMode.stderr, badPick.stderr].join(' | '));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }

    const tpl = readFileSync(TEMPLATE8, 'utf8');
    expect(/\.axis__name\s*\{[^}]*white-space:\s*nowrap[^}]*flex-shrink:\s*0/.test(tpl),
      'the review template keeps the axis names (密度, 主役, 勢い) on one line with nowrap and flex-shrink: 0');
    expect(tpl.includes('コピーした内容をそのままチャットへ貼るか、保存したファイルを添付してください') && tpl.includes('Paste the copied text straight into the chat, or attach the saved file')
      && /onclick: exportAs\('copy'\), 'data-export': 'copy'/.test(tpl) && /class: cls, type: 'button', onclick: exportAs\('copy'\)/.test(tpl),
      'the export dialog gives the copy button the primary style and tells the reviewer to paste the copy or attach the saved file (ja and en)');
    expect(tpl.includes('各案で冒頭の場面と仮コピーを分け、下層の事実と条件は共通にしています') && tpl.includes("v_design_sub: '同じ原稿のまま、見せ方と世界観だけが違う試作を見比べる'")
      && /comparisonMode\) === 'concept'/.test(tpl),
      'the template switches the 03 design explanation to the concept wording only in concept mode and keeps the shared-copy wording by default');
  } else {
    skip('Round 8 review board tests (build-brief-review.mjs not present)');
  }
}

// Round 9 review board: errata and the production video cut plan on the board, planRev unchanged by
// material added after the plan, --product-facts-only for an outdated PRODUCT.md, eager reference thumbnails.
{
  const BUILDER9 = join(REFS, 'scripts/build-brief-review.mjs');
  const TEMPLATE9 = join(REFS, 'scripts/brief-review-template.html');
  if (existsSync(BUILDER9) && existsSync(TEMPLATE9)) {
    const { buildBriefReviewData, buildBriefReviewHtml } = await import(BUILDER9);
    const dataOf9 = (html) => JSON.parse(/<script type="application\/json" id="brief-review-data">([\s\S]*?)<\/script>/.exec(html)[1]);
    const brief9 = `# BRIEF: 制御基板の設計室

## 1. 読み手、流入の温度、申し込みで得られるもの
- 一次の読み手と、ページを開く直前の状況: [確定] 量産前の試作を任せる先を探す開発責任者

## 5. 納得の階段と章立て
### 章立て
| 順 | 章の役割 | 解く疑問やためらい | 載せる中身とコピーの核 | 見せ方とフレームの制約 |
| --- | --- | --- | --- | --- |
| 1 | 最初の画面 | どんな設計室か | 主訴求: 設計から実装まで一人が見る | 言葉の役割: 訴求見出し |
`;
    const root = mkdtempSync(join(tmpdir(), 'lh-board9-'));
    try {
      writeFileSync(join(root, 'preview-a.html'), '<!doctype html><title>a</title>');
      writeFileSync(join(root, 'index.html'), '<!doctype html><title>final</title>');
      const at = (digest, stage = 'plan', extra = {}) => buildBriefReviewData({ briefText: brief9, digest, stage, briefPath: join(root, 'BRIEF.md'), outPath: join(root, 'BRIEF.review.html'), ...extra });
      const base = at({});
      const withDesign = at({ design: { options: [{ id: 'A', title: '観測所', intent: '夕暮れの研究棟', src: 'preview-a.html' }] } }, 'design');
      const withFinal = at({ design: { options: [{ id: 'A', title: '観測所', src: 'preview-a.html' }] }, final: { selectedOption: 'A', src: 'index.html', summary: '全章へ展開' } }, 'final');
      const errata = ['2027年3月: 量産実績は「1,000件超」ではなく「約1,000件（970件）」', { text: '特許は出願中1件（登録済みではない）', at: '2027-03-04' }];
      const videoPlan = { duration: '6秒', summary: '研究棟の水盤から宇宙の作業台へ切り替える', cuts: ['0-3秒 水盤に映る研究棟へゆっくり寄る', '3-6秒 無重力の作業台で火花が上がる'] };
      const withErrata = at({ errata });
      const withVideo = at({ videoPlan });
      const withDesignVideo = at({ design: { videoPlan: '三つのカットを6秒でつなぐ' } });
      const all = at({ errata, videoPlan, design: { options: [{ id: 'A', title: '観測所', src: 'preview-a.html' }] }, final: { src: 'index.html' } }, 'final');
      const plans = [withDesign, withFinal, withErrata, withVideo, withDesignVideo, all].map((d) => d.planRev);
      expect(plans.every((r) => r === base.planRev), 'planRev stays the same when design, final, errata and videoPlan are added to BRIEF.board.json', JSON.stringify([base.planRev, ...plans]));
      expect(withErrata.rev !== base.rev && withVideo.rev !== base.rev, 'rev still changes when errata or a video plan is added, so the current stage is approved again', `${base.rev} ${withErrata.rev} ${withVideo.rev}`);
      expect(withErrata.board.errata.length === 2 && withErrata.board.errata[1].at === '2027-03-04' && /約1,000件（970件）/.test(withErrata.board.errata[0].text)
        && withVideo.board.videoPlan?.duration === '6秒' && withVideo.board.videoPlan.cuts.length === 2 && withDesignVideo.board.videoPlan?.summary === '三つのカットを6秒でつなぐ'
        && Array.isArray(base.board.errata) && !base.board.errata.length && base.board.videoPlan === null,
        'errata (strings or { text, at }) and videoPlan (top level or design.videoPlan) reach the board, and stay empty when absent', JSON.stringify([withErrata.board.errata, withVideo.board.videoPlan, withDesignVideo.board.videoPlan]));
      const leaky = at({ errata: ['H19 と linear-obsidian を /Users/alice/work/BRIEF.md で直した'], videoPlan: { summary: 'V13 の背表紙から寄る', cuts: ['/Users/alice/clip.mov を参考に寄る'] } });
      const leakText = JSON.stringify([leaky.board.errata, leaky.board.videoPlan]);
      expect(!/H19|V13|linear-obsidian|\/Users\/alice/.test(leakText) && /ヒーローの構図/.test(leakText),
        'errata and videoPlan pass through the same scrub as the rest of the board (no part IDs, token names or local paths)', leakText);
      const html9 = buildBriefReviewHtml({ briefText: brief9, digest: { errata, videoPlan, design: { options: [{ id: 'A', title: '観測所', src: 'preview-a.html' }] } }, stage: 'design', briefPath: join(root, 'BRIEF.md'), outPath: join(root, 'BRIEF.review.html') });
      const d9 = dataOf9(html9);
      expect(d9.board.errata.length === 2 && d9.board.videoPlan?.cuts.length === 2 && /'data-errata'/.test(html9) && /'data-video-plan'/.test(html9)
        && html9.includes('承認後に直した事実') && html9.includes('Production video cut plan'),
        'the built board embeds errata and the video plan and the template renders both (ja and en labels)', JSON.stringify(d9.board.videoPlan));
      expect(!/loading:\s*'lazy'/.test(html9) && !/loading="lazy"/.test(html9) && /class: 'ref__shot'[^\n]*h\('img', \{ src: r\.image/.test(html9),
        'reference thumbnails in the built board load eagerly (no loading="lazy"), so a full-page screenshot shows every row', '');

      const PRODUCT9 = `# 制御基板の設計室

組み込み制御と基板設計を一人で受ける設計室。
キャッチ: 静かに動き続ける仕組みを

## Users
- 量産前の試作を任せる先を探す開発責任者

## Positioning
- 設計から実装まで同じ担当が見る
- キャッチ: 旧サイトの合言葉「つなぐ技術」

## Conversion and proof
- 実績: 制御基板の設計 約1,000件
- CTA: 「まずは無料相談」ボタンを右上に固定

## Brand Personality
- 世界観は深い紺と金で格調高く

## Design Principles
- 写真は使わずアイコンで見せる
`;
      const full = buildBriefReviewData({ briefText: brief9, productText: PRODUCT9, briefPath: join(root, 'BRIEF.md') });
      const facts = buildBriefReviewData({ briefText: brief9, productText: PRODUCT9, briefPath: join(root, 'BRIEF.md'), productFactsOnly: true });
      const flat = (d) => JSON.stringify(d.product);
      expect(/格調高く/.test(flat(full)) && /アイコンで見せる/.test(flat(full)) && /まずは無料相談/.test(flat(full)) && /つなぐ技術/.test(flat(full)),
        'without --product-facts-only the PRODUCT.md worldview, design principles, CTA and tagline lines stay on the board', flat(full));
      expect(!/格調高く|アイコンで見せる|まずは無料相談|つなぐ技術|静かに動き続ける/.test(flat(facts))
        && /開発責任者/.test(flat(facts)) && /同じ担当が見る/.test(flat(facts)) && /約1,000件/.test(flat(facts)) && /一人で受ける設計室/.test(flat(facts)) && facts.product.factsOnly === true,
        '--product-facts-only keeps the readers, positioning facts and credentials and drops the worldview, tagline, color, CTA and design-principle policies', flat(facts));
      expect(full.planRev !== facts.planRev, 'reading only the facts of PRODUCT.md is a different plan, so planRev changes', `${full.planRev} ${facts.planRev}`);
      writeFileSync(join(root, 'BRIEF.md'), brief9);
      writeFileSync(join(root, 'PRODUCT.md'), PRODUCT9);
      const run = spawnSync(process.execPath, [BUILDER9, '--brief', 'BRIEF.md', '--product', 'PRODUCT.md', '--product-facts-only'], { encoding: 'utf8', cwd: root });
      const cliData = run.status === 0 ? dataOf9(readFileSync(join(root, 'BRIEF.review.html'), 'utf8')) : null;
      const help = spawnSync(process.execPath, [BUILDER9, '--help'], { encoding: 'utf8' });
      expect(run.status === 0 && cliData && !/格調高く|まずは無料相談/.test(JSON.stringify(cliData.board.product)) && /約1,000件/.test(JSON.stringify(cliData.board.product)) && /--product-facts-only/.test(help.stdout),
        'the --product-facts-only CLI flag reaches the board and is listed in --help', run.stderr + help.stdout);

      // Round 10: videoPlan S01-S14 do not scrub to schedule/list words, explicit decisions: [] stays empty,
      // storyboardSrc links cleanly, hybrid A+C selection works, and outer board uses neutral studio grey.
      writeFileSync(join(root, 'storyboard.html'), '<!doctype html><title>sb</title>');
      const r10 = buildBriefReviewHtml({
        briefText: brief9 + '\n## 6. 未決事項と、資料の間の食い違い\n- [要確認] 契約期間の表記\n',
        digest: {
          decisions: [],
          videoPlan: { duration: '6秒', summary: 'S04 型の定点ループから S14 の90度ロールを比較する', cuts: ['S01 の静中動を水盤に適用'], storyboardSrc: 'storyboard.html' },
          design: { options: [{ id: 'A', title: '案A', src: 'preview-a.html' }, { id: 'C', title: '案C', src: 'preview-a.html' }] },
          final: { selectedOption: 'A+C', src: 'index.html' },
        },
        stage: 'final',
        selectedOption: 'A+C',
        briefPath: join(root, 'BRIEF.md'),
        outPath: join(root, 'BRIEF.review.html'),
      });
      const d10 = dataOf9(r10);
      const vpText = JSON.stringify(d10.board.videoPlan);
      expect(Array.isArray(d10.board.decisions) && d10.board.decisions.length === 0,
        'an explicit "decisions": [] in BRIEF.board.json stays empty instead of falling back to section 6 open items', JSON.stringify(d10.board.decisions));
      expect(!/日程・人・一覧の見せ方|S04|S14|S01/.test(vpText) && /映像演出の型/.test(vpText) && d10.board.videoPlan.storyboardSrc === 'storyboard.html' && /data-storyboard-link/.test(r10),
        'videoPlan S01-S14 style IDs map to film shot descriptions (never schedule/list parts) and storyboardSrc renders a link', vpText);
      expect(d10.designChoice?.option === 'A+C' && d10.board.final.selectedOption === 'A+C' && /--paper:\s*#eceef1/i.test(r10),
        'hybrid --selected-option A+C works and the review board outer frame uses neutral studio grey #eceef1', JSON.stringify(d10.designChoice));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  } else {
    skip('Round 9 review board tests (build-brief-review.mjs not present)');
  }
}

// Round 10 checker guardrails: T09-T11 caption-free parts, brand/corporate navigation heading + <p> slop,
// raw font-family & token surface hijack bans, full-page [data-part] backbone requirement, and #video-loop stand-in preview.
{
  const t09Bad = checkHtml(page({ body: '<section data-part="T09"><h2>Services</h2><p>代表が一気通貫で担う3領域</p></section>' }));
  expect(t09Bad.some((f) => f.rule === 'eyebrow-heading-caption-sandwich' && f.severity === 'FAIL'),
    'T09-T11 are registered in CAPTION_FREE_PARTS and reject unsolicited <p>', report(t09Bad));
  const navSlop = checkHtml(page({
    tags: '#brand-site #btob #consulting-firm #photo-heavy #subtle-motion #sharp-grid',
    hero: `<section data-hero><h1>鏡設計室</h1>${IMG('../assets/observatory.jpg')}</section>`,
    body: `<section><div><h2>取り組み</h2><p>設計から実装まで一気通貫で引き受ける3つの領域です。</p></div><div><article>${IMG('../assets/prototype.jpg')}<h3>基盤設計</h3></article></div></section>`,
  }));
  expect(navSlop.some((f) => f.rule === 'eyebrow-heading-caption-sandwich' && f.severity === 'FAIL'),
    'a #brand-site / #corporate navigation heading (取り組み / Services) followed by an introductory <p> above items FAILs', report(navSlop));
  const navClean = checkHtml(page({
    tags: '#brand-site #btob #consulting-firm #photo-heavy #subtle-motion #sharp-grid',
    hero: `<section data-hero data-part="H19"><h1>Engineering from still water</h1>${IMG('../assets/observatory.jpg')}</section>`,
    body: `<section data-part="T09"><h2>Services</h2></section><section><div><article>${IMG('../assets/prototype.jpg')}<h3>基盤設計</h3></article></div></section>`,
  }));
  expect(!navClean.some((f) => f.severity === 'FAIL'),
    'standalone T09 English chapter heading without <p> passes cleanly', report(navClean));
  const rawFont = checkHtml(page({ css: '.title { font-family: Arial, "Hiragino Mincho ProN", serif; }' }));
  expect(rawFont.some((f) => f.rule === 'hardcoded-hex-outside-tokens' && /font-family/.test(f.message)),
    'raw font-family outside :root bypassing var(--lp-font-*) FAILs', report(rawFont));
  const surfaceHijack = checkHtml(page({ css: ':root { --brand-paper: #f6f3ec; } body { background: var(--brand-paper); }' }));
  expect(surfaceHijack.some((f) => f.rule === 'hardcoded-hex-outside-tokens' && /--lp-bg/.test(f.message)),
    'hijacking body background with an unmeasured custom palette variable FAILs', report(surfaceHijack));
  const zeroPartShell = checkHtml(page({
    body: '<header><a href="#top">ATELIER</a></header><section><h2>Works</h2></section><footer><small>© 2027 Atelier</small></footer>',
  }));
  expect(zeroPartShell.some((f) => f.rule === 'hardcoded-hex-outside-tokens' && /adopts 0 catalog \[data-part\]/.test(f.message)),
    'a full page shell (<header> + <footer>) with 0 catalog [data-part] blocks FAILs', report(zeroPartShell));
  const standinPreview = checkHtml(page({
    tags: '#brand-site #corporate #btob #video-loop #immersive-hero #dark-precision',
    hero: `<section data-hero><h1>Quiet systems</h1>${IMG('../assets/observatory.jpg')}</section>`,
  }), { partialPreview: true });
  expect(!standinPreview.some((f) => f.rule === 'photo-tag-without-media'),
    '#video-loop with a stand-in still passes under --partial-preview during Pass-1 concept comparison', report(standinPreview));
  const contactSlop = checkHtml(page({
    tags: '#brand-site #corporate #btob #photo-heavy #subtle-motion #sharp-grid',
    hero: `<section data-hero data-part="H19"><h1>Engineering from still water</h1>${IMG('../assets/observatory.jpg')}</section>`,
    body: `<section data-part="T09"><h2>Works</h2></section><section>${IMG('../assets/prototype.jpg')}</section><section id="contact"><h2>Contact</h2><p>技術顧問や開発についてご相談を受け付けています。</p><a href="/contact">お問い合わせへ</a></section>`,
  }));
  expect(contactSlop.some((f) => f.rule === 'eyebrow-heading-caption-sandwich' && f.severity === 'FAIL'),
    'Contact h2 followed by an explanatory <p> and a link CTA FAILs eyebrow-heading-caption-sandwich', report(contactSlop));
  const wrappedContactSlop = checkHtml(page({
    body: '<section id="contact"><div class="sec-head"><h2>Contact</h2></div><p>技術顧問や開発についてご相談を受け付けています。</p><a href="/contact">お問い合わせへ</a></section>',
  }));
  expect(wrappedContactSlop.some((f) => f.rule === 'eyebrow-heading-caption-sandwich' && f.severity === 'FAIL'),
    'wrapped <div class="sec-head"><h2>Contact</h2></div> followed by <p> and link CTA FAILs on any page', report(wrappedContactSlop));
  const contactClean = checkHtml(page({
    body: '<section id="contact"><h2>Contact</h2><a href="/contact">お問い合わせへ</a></section>',
  }));
  expect(!contactClean.some((f) => f.severity === 'FAIL') && !contactClean.some((f) => f.severity === 'WARN'),
    '<section id="contact"><h2>Contact</h2><a href="/contact">お問い合わせへ</a></section> PASSes cleanly', report(contactClean));
  const c11Bad = checkHtml(page({ body: '<header data-part="C11"><a href="#top">ATELIER</a><p>余計な説明文</p></header>' }));
  expect(c11Bad.some((f) => f.rule === 'eyebrow-heading-caption-sandwich' && f.severity === 'FAIL'),
    'C11 is registered as a valid caption-free part and rejects unsolicited <p>', report(c11Bad));
}

// ---------------------------------------------------------------------------
section('# 9. Round 11: .ib CSS rule enforcement, TSX/Astro Tailwind scanner, wiring-check, render-check, and snapshot-url');
// ---------------------------------------------------------------------------
{
  // 9a. .ib loophole check (both CSS rule and inline style, on h1 and h2)
  const ibInlineOk = checkHtml(page({
    wrapCss: false,
    hero: '<section data-hero><h1><span class="ib" style="display: inline-block">紙の点検表を、</span><span class="ib" style="display: inline-block">クラウドで回す</span></h1><div data-ui-preview><p>A-12</p></div></section>',
  }));
  expect(ibInlineOk.length === 0, '.ib with inline style="display: inline-block" passes missing-japanese-heading-wrap', report(ibInlineOk));

  const ibFakeCss = checkHtml(page({
    wrapCss: false,
    css: '.ib { display: inline; color: var(--lp-ink); }',
    hero: '<section data-hero><h1><span class="ib">紙の点検表を、</span><span class="ib">クラウドで回す</span></h1><div data-ui-preview><p>A-12</p></div></section>',
  }));
  expect(ibFakeCss.some((f) => f.rule === 'missing-japanese-heading-wrap' && f.severity === 'FAIL'),
    '.ib { display: inline } (not inline-block/inline-flex) FAILs missing-japanese-heading-wrap', report(ibFakeCss));

  const ibH2Unstyled = checkHtml(page({
    wrapCss: false,
    hero: `<section data-hero><h1>ATELIER</h1>${IMG('../assets/observatory.jpg')}</section>`,
    body: `<section><h2><span class="ib">量産前の制御基板を、</span><span class="ib">設計から試作まで</span></h2>${IMG('../assets/prototype.jpg')}</section>`,
  }));
  expect(ibH2Unstyled.some((f) => f.rule === 'missing-japanese-heading-wrap' && f.severity === 'FAIL'),
    'long Japanese h2 using unstyled <span class="ib"> without auto-phrase/balance FAILs missing-japanese-heading-wrap', report(ibH2Unstyled));

  // 9b. Direct .tsx / .astro / directory Tailwind + JSX slop scanner
  const slopTsx = `
import React, { useState } from 'react';
import Link from 'next/link';

export function SlopLandingPage() {
  const [tab] = useState<string>('overview');
  return (
    <div className="min-h-screen bg-[#0f172a] p-[13px]" data-tab={tab}>
      <section data-hero className="py-20 bg-gradient-to-r from-purple-600 via-violet-500 to-fuchsia-500 shadow-purple-500/30">
        <h1 className="bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
          ✨ 導入企業 10,000社以上・満足度 No.1
        </h1>
        <Button className="animate-pulse px-6 py-3">無料で試す</Button>
        <Link href="/signup" className="ml-4">今すぐ始める →</Link>
      </section>

      <section className="py-16">
        <span className="text-xs uppercase tracking-widest text-slate-400">FEATURES</span>
        <h2>選ばれる理由</h2>
        <p>あらゆる業務を効率化します。</p>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="rounded-2xl p-6 transition-all hover:scale-105 border-l-4 border-indigo-500">
            <div className="rounded-2xl bg-slate-800 p-4">稼働率 99.9%</div>
          </div>
        </div>
      </section>

      <section className="py-16">
        <h2>導入ステップ</h2>
        <div className="grid lg:grid-cols-3 gap-6">
          <div>Step 1</div><div>Step 2</div><div>Step 3</div>
        </div>
      </section>

      <section id="contact" className="py-16">
        <h2>Contact</h2>
        <p>お気軽にお問い合わせください。</p>
        <Link href="/contact">お問い合わせフォームへ</Link>
      </section>

      <Footer className="py-12">
        <p>〒100-0005 東京都千代田区丸の内1-1-1</p>
      </Footer>
    </div>
  );
}
`;
  const slopFindings = checkComponent(slopTsx, { filePath: 'app/page.tsx' });
  const slopRulesBySev = (sev) => new Set(slopFindings.filter((f) => f.severity === sev).map((f) => f.rule));
  const failSet = slopRulesBySev('FAIL');
  const warnSet = slopRulesBySev('WARN');
  for (const mustFail of [
    'neon-purple-gradient-slop',
    'infinite-cta-pulse',
    'eyebrow-heading-caption-sandwich',
    'arrow-glyph-in-cta',
    'stacked-three-card-grids',
    'emoji-as-feature-icon',
    'ungrounded-hype-statistic',
    'footer-address-or-tagline-slop',
  ]) {
    expect(failSet.has(mustFail), `.tsx scanner reports FAIL for ${mustFail}`, report(slopFindings));
  }
  for (const mustWarn of [
    'hardcoded-hex-outside-tokens',
    'rounded-single-side-accent-border',
    'excessive-reveal-motion',
  ]) {
    expect(warnSet.has(mustWarn), `.tsx scanner reports WARN for ${mustWarn}`, report(slopFindings));
  }
  expect(
    slopFindings.filter((f) => f.rule === 'eyebrow-heading-caption-sandwich' && f.severity === 'FAIL').length >= 2,
    '.tsx scanner catches BOTH the uppercase+tracking 3-tier sandwich AND Contact h2+<p>+Link',
    report(slopFindings),
  );

  const cleanTsx = `
import React, { useState } from 'react';
import Link from 'next/link';

export function CleanLandingSection() {
  const [selected, setSelected] = useState<string>('line-a');
  return (
    <main className="bg-lp-bg text-lp-ink">
      <section data-hero className="py-24 border-b border-lp-border">
        <div className="max-w-5xl mx-auto px-6">
          <div className="inline-flex items-center gap-2 text-sm text-lp-ink-secondary">
            <span className="w-2 h-2 rounded-full bg-lp-ok animate-ping" aria-hidden="true" />
            <span>厚木ラボ 稼働中 ({selected})</span>
          </div>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight">
            紙の点検表を、その日のうちに集計できる帳票へ
          </h1>
          <div className="mt-8 flex gap-4">
            <Link
              href="/request"
              onClick={() => setSelected('apply')}
              className="inline-flex items-center px-5 py-3 rounded-lg bg-brand-accent text-lp-ink-on-accent transition-colors"
            >
              導入相談を申し込む
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20 border-b border-lp-border">
        <div className="max-w-5xl mx-auto px-6 grid md:grid-cols-2 gap-8">
          <article className="rounded-2xl p-6 border border-lp-border bg-lp-surface">
            <div className="rounded-lg p-4 bg-lp-bg-alt">転記工数 −62%</div>
          </article>
          <article className="rounded-2xl p-6 border border-lp-border bg-lp-surface">
            <h2 className="text-xl font-semibold">冷凍庫の中でもオフライン記録</h2>
          </article>
        </div>
      </section>

      <section id="pricing" className="py-20 border-b border-lp-border">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-2xl font-semibold">料金プラン</h2>
          <div className="mt-8 grid md:grid-cols-3 gap-6">
            <div>ライト</div><div>標準</div><div>拠点無制限</div>
          </div>
        </div>
      </section>

      <footer className="py-12 border-t border-lp-border">
        <div className="max-w-5xl mx-auto px-6 flex justify-between">
          <span>Kiroku Cloud</span>
          <small>© 2027 Kiroku</small>
        </div>
      </footer>
    </main>
  );
}
`;
  const cleanFindings = checkComponent(cleanTsx, { filePath: 'app/CleanSection.tsx' });
  const cleanSum = summarize(cleanFindings);
  expect(cleanSum.fail === 0 && cleanSum.warn === 0, 'clean token-mapped .tsx component passes with FAIL 0 / WARN 0', report(cleanFindings));

  const r11Dir = mkdtempSync(join(tmpdir(), 'lh-r11-'));
  try {
    const compDir = join(r11Dir, 'components');
    mkdirSync(compDir, { recursive: true });
    const cleanTsxPath = join(compDir, 'Clean.tsx');
    const slopTsxPath = join(compDir, 'Slop.tsx');
    writeFileSync(cleanTsxPath, cleanTsx);
    const cleanCliRes = cli(cleanTsxPath);
    expect(
      cleanCliRes.status === 0 && /FAIL 0 \/ WARN 0/.test(cleanCliRes.stdout),
      'CLI: landing-humanizer-check.mjs passes clean .tsx component with exit 0',
      cleanCliRes.stdout + cleanCliRes.stderr,
    );
    writeFileSync(slopTsxPath, slopTsx);
    const dirCliRes = cli(compDir);
    expect(
      dirCliRes.status === 1 && /Slop\.tsx:\d+/.test(dirCliRes.stdout) && /files=2/.test(dirCliRes.stdout),
      'CLI: landing-humanizer-check.mjs scans component directory and prints file:line diagnostics',
      dirCliRes.stdout + dirCliRes.stderr,
    );

    // 9c. wiring-check.mjs extract & compare
    const { extractWiring, compareWiring } = await import(WIRING_SCRIPT);
    const beforeHtmlPath = join(r11Dir, 'before.html');
    const afterDir = join(r11Dir, 'after-app');
    mkdirSync(afterDir, { recursive: true });
    writeFileSync(
      beforeHtmlPath,
      `<!doctype html><html lang="ja"><body>
        <header><a href="/pricing/">料金</a><a href="/contact" data-testid="nav-contact">相談</a><a href="#">空</a></header>
        <details id="demo-controls"><a href="/internal-demo-only">demo</a></details>
        <main>
          <h1>旧サイトの見出し</h1>
          <form action="/api/lead/" data-testid="lead-form">
            <input name="company" type="text">
            <input name="email" type="email">
          </form>
          <a href="/legacy-pdf">旧パンフレット</a>
        </main>
      </body></html>`,
    );
    const wiringJsonPath = join(r11Dir, 'wiring.before.json');
    const extCli = spawnSync(process.execPath, [WIRING_SCRIPT, 'extract', beforeHtmlPath, '--out', wiringJsonPath], { encoding: 'utf8' });
    const extractedBefore = extractWiring(beforeHtmlPath);
    expect(
      extCli.status === 0 &&
        existsSync(wiringJsonPath) &&
        extractedBefore.links.join(',') === '/contact,/legacy-pdf,/pricing' &&
        extractedBefore.forms.actions.join(',') === '/api/lead' &&
        extractedBefore.forms.fields.join(',') === 'company,email' &&
        extractedBefore.testIds.join(',') === 'lead-form,nav-contact',
      'wiring-check extract normalizes trailing slashes, skips # and #demo-controls, and records links, form actions/fields, testIds, headings',
      JSON.stringify(extractedBefore),
    );

    // After directory missing /legacy-pdf, email field, and lead-form testId
    writeFileSync(
      join(afterDir, 'Page.tsx'),
      `import Link from 'next/link';
      export default function Page({ register }) {
        return (
          <main>
            <h1>新しい見出し</h1>
            <Link href="/pricing">料金プラン</Link>
            <Link href="/contact" data-testid="nav-contact">お問い合わせ</Link>
            <form action="/api/lead">
              <input {...register('company')} />
            </form>
          </main>
        );
      }`,
    );
    const cmpFailCli = spawnSync(
      process.execPath,
      [WIRING_SCRIPT, 'compare', '--before', wiringJsonPath, '--after', afterDir],
      { encoding: 'utf8' },
    );
    expect(
      cmpFailCli.status === 1 &&
        /missing Link href: \/legacy-pdf/.test(cmpFailCli.stdout) &&
        /missing Form field name: email/.test(cmpFailCli.stdout) &&
        /missing data-testid: lead-form/.test(cmpFailCli.stdout),
      'wiring-check compare exits 1 and lists dropped href, form field name, and data-testid',
      cmpFailCli.stdout + cmpFailCli.stderr,
    );

    // Restore email (via register("email")) and data-testid="lead-form", and waive /legacy-pdf via --allow-drop
    writeFileSync(
      join(afterDir, 'Page.tsx'),
      `import Link from 'next/link';
      export default function Page({ register }) {
        return (
          <main>
            <h1>新しい見出し</h1>
            <Link href="/pricing">料金プラン</Link>
            <Link href="/contact" data-testid="nav-contact">お問い合わせ</Link>
            <form action="/api/lead" data-testid="lead-form">
              <input {...register('company')} />
              <input {...register("email")} />
            </form>
          </main>
        );
      }`,
    );
    const compareHtmlPath = join(r11Dir, 'wiring.compare.html');
    const sampleAsset = join(REFS, 'assets/observatory.jpg');
    const cmpPassCli = spawnSync(
      process.execPath,
      [
        WIRING_SCRIPT,
        'compare',
        '--before',
        wiringJsonPath,
        '--after',
        afterDir,
        '--allow-drop',
        'legacy-pdf',
        '--compare-html',
        compareHtmlPath,
        '--before-shot',
        sampleAsset,
        '--after-shot',
        sampleAsset,
      ],
      { encoding: 'utf8' },
    );
    const compareBoardHtml = existsSync(compareHtmlPath) ? readFileSync(compareHtmlPath, 'utf8') : '';
    expect(
      cmpPassCli.status === 0 &&
        /WIRING_CHECK_SUMMARY\tPASS\tmissing=0\tretained=7\twaived=1/.test(cmpPassCli.stdout) &&
        compareBoardHtml.includes('ALLOWED DROP') &&
        compareBoardHtml.includes('data:image/jpeg;base64,'),
      'wiring-check compare passes with register("email") + --allow-drop and writes self-contained compare.html',
      cmpPassCli.stdout + cmpPassCli.stderr,
    );

    // 9d. playwright-loader missing Playwright exit code 3 test
    const missingPwRun = spawnSync(
      process.execPath,
      [RENDER_SCRIPT, cleanFile],
      {
        encoding: 'utf8',
        env: { ...process.env, NODE_PATH: '', HUMANIZER_PLAYWRIGHT_NO_FALLBACK: '1' },
      },
    );
    expect(
      missingPwRun.status === 3 && missingPwRun.stderr.trim().split('\n').length === 1 && /NODE_PATH/.test(missingPwRun.stderr),
      'playwright-loader exits with code 3 and a 1-line install/NODE_PATH message when Playwright is unavailable',
      `status=${missingPwRun.status} stderr=${missingPwRun.stderr}`,
    );

    // 9e. render-check.mjs & landing-humanizer-check.mjs --render
    const pwProbe = spawnSync(
      process.execPath,
      ['-e', `import(${JSON.stringify(join(REFS, 'scripts/playwright-loader.mjs'))}).then(m => m.loadChromium()).then(() => process.exit(0)).catch(() => process.exit(3))`],
      { encoding: 'utf8' },
    );
    const hasPlaywright = pwProbe.status === 0;
    const whiteLogoSvgPath = join(r11Dir, 'white-logo.svg');
    writeFileSync(
      whiteLogoSvgPath,
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 40" width="160" height="40"><rect x="8" y="8" width="144" height="24" fill="#ffffff"/></svg>',
    );
    const darkLogoSvgPath = join(r11Dir, 'dark-logo.svg');
    writeFileSync(
      darkLogoSvgPath,
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 40" width="160" height="40"><rect x="8" y="8" width="144" height="24" fill="#151b3c"/></svg>',
    );

    if (!hasPlaywright) {
      skip('render-check.mjs browser rule matrix (Playwright not installed on this runner)');
    } else {
      const { renderCheck } = await import(RENDER_SCRIPT);

    const dirtyRenderHtml = join(r11Dir, 'dirty-render.html');
    writeFileSync(
      dirtyRenderHtml,
      `<!doctype html>
      <html lang="ja">
      <head>
        <meta charset="utf-8">
        <meta name="lh-hashtags" content="${OK_TAGS}">
        <style>
          /* TOKENS:BEGIN jp-saas-crisp */
          :root { --lp-bg: #ffffff; --lp-ink: #151b3c; --brand-accent: #0b5fff; }
          /* TOKENS:END */
          * { box-sizing: border-box; }
          body { margin: 0; background: var(--lp-bg); color: var(--lp-ink); }
          h1, h2 { word-break: auto-phrase; text-wrap: balance; }
          header { padding: 16px; background: var(--lp-bg); }
          a:focus, a:focus-visible, button:focus, button:focus-visible { outline: none; box-shadow: none; }
          .hero { height: 84vh; width: 100%; background: var(--lp-bg); padding: 24px; }
          .faint { color: var(--lp-bg); }
          .wide-bar { width: 2200px; height: 24px; }
          .tiny-icon { width: 24px; height: 24px; padding: 0; }
        </style>
      </head>
      <body>
        <header data-part="C11">
          <img data-brand-logo src="white-logo.svg" alt="White Corp" width="160" height="40">
          <nav><a href="#s1">機能</a><a href="#s2">料金</a><a href="#s3">導入</a></nav>
        </header>
        <main>
          <section data-hero data-part="H01" class="hero">
            <h1 class="faint">白背景に溶けて読めない見出しです</h1>
            <div data-ui-preview><div class="wide-bar">点検表 A-12</div></div>
            <button type="button" class="tiny-icon" aria-label="メニュー"></button>
          </section>
          <section id="s1" style="height: 600px"><h2>次章</h2></section>
        </main>
        <script>throw new Error("boom-render-fixture");</script>
      </body>
      </html>`,
    );

    const dirtyRenderRes = await renderCheck(dirtyRenderHtml);
    const dirtyRenderRules = new Set(dirtyRenderRes.findings.map((f) => f.rule));
    for (const expectedRule of [
      'render-page-error',
      'render-horizontal-overflow',
      'render-hero-fold-bleed',
      'render-invisible-logo-or-text',
      'render-focus-visible-missing',
      'render-mobile-tap-target',
    ]) {
      expect(dirtyRenderRules.has(expectedRule), `render-check fires ${expectedRule} on defective render fixture`, JSON.stringify(dirtyRenderRes.findings));
    }

    const cleanRenderHtml = join(r11Dir, 'clean-render.html');
    writeFileSync(
      cleanRenderHtml,
      `<!doctype html>
      <html lang="ja">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="lh-hashtags" content="${OK_TAGS}">
        <style>
          /* TOKENS:BEGIN jp-saas-crisp */
          :root { --lp-bg: #ffffff; --lp-ink: #151b3c; --brand-accent: #0b5fff; --lp-ink-on-accent: #ffffff; --lp-border: #dce1ec; --lp-font-sans: sans-serif; }
          /* TOKENS:END */
          * { box-sizing: border-box; }
          body { margin: 0; background: var(--lp-bg); color: var(--lp-ink); font-family: var(--lp-font-sans); }
          h1, h2 { word-break: auto-phrase; text-wrap: balance; }
          header { display: flex; align-items: center; justify-content: space-between; padding: 16px 24px; border-bottom: 1px solid var(--lp-border); }
          nav { display: flex; gap: 16px; }
          a:focus-visible, button:focus-visible { outline: 2px solid var(--brand-accent); outline-offset: 2px; }
          .hero { min-height: 100svh; padding: 64px 24px; display: flex; flex-direction: column; justify-content: center; gap: 20px; }
          .btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 10px 20px; background: var(--brand-accent); color: var(--lp-ink-on-accent); text-decoration: none; border-radius: 6px; width: fit-content; }
          .preview { padding: 16px; border: 1px solid var(--lp-border); border-radius: 8px; max-width: 100%; }
          @keyframes fadeUp { from { opacity: 0.4; transform: translateY(8px); } to { opacity: 1; transform: none; } }
          .anim { animation: fadeUp 600ms ease-out both; }
          @media (prefers-reduced-motion: reduce) { .anim { animation: none; } }
        </style>
      </head>
      <body>
        <header data-part="C11">
          <img data-brand-logo src="dark-logo.svg" alt="Kiroku" width="160" height="40">
          <nav aria-label="主要"><a href="#features">機能</a><a href="#apply">導入相談</a></nav>
        </header>
        <main>
          <section data-hero data-part="H01" class="hero">
            <h1 class="anim">現場帳票をクラウドで回す</h1>
            <p>紙の点検表を班長がタブレットで記録できる形にします。</p>
            <a class="btn" href="#apply">導入相談を申し込む</a>
            <div data-ui-preview class="preview"><p>点検表 A-12 ライン 3</p></div>
          </section>
          <section id="features" data-part="T01" style="padding: 64px 24px">
            <h2>止める順番まで図面に書く</h2>
          </section>
        </main>
        <footer data-part="C06" style="padding: 24px; border-top: 1px solid var(--lp-border)">
          <small>© 2027 Kiroku</small>
        </footer>
      </body>
      </html>`,
    );

    const contactPng = join(r11Dir, 'contact-sheet.png');
    const motionPng = join(r11Dir, 'motion-strip.png');
    const cleanRenderCli = cli('--render', '--contact-sheet', contactPng, '--motion-strip', motionPng, cleanRenderHtml);
    const contactDims = existsSync(contactPng) ? imageSize(readFileSync(contactPng)) : null;
    const motionDims = existsSync(motionPng) ? imageSize(readFileSync(motionPng)) : null;
    expect(
      cleanRenderCli.status === 0 &&
        /FAIL 0 \/ WARN 0/.test(cleanRenderCli.stdout) &&
        contactDims?.width === 1560 &&
        motionDims?.width === 1600,
      'landing-humanizer-check.mjs --render passes clean fixture with FAIL 0 / WARN 0 and writes contact-sheet & motion-strip PNGs',
      `${cleanRenderCli.stdout}\n${cleanRenderCli.stderr}\ncontact=${JSON.stringify(contactDims)} motion=${JSON.stringify(motionDims)}`,
    );

    const dirtyDelegated = cli('--json', '--render', dirtyRenderHtml);
    const dirtyDelegatedJson = JSON.parse(dirtyDelegated.stdout);
      expect(
        dirtyDelegated.status === 1 &&
          dirtyDelegatedJson.summary.render === true &&
          dirtyDelegatedJson.files[0].findings.some((f) => f.rule === 'render-invisible-logo-or-text'),
        'landing-humanizer-check.mjs --render --json merges browser render FAILs and exits 1',
        dirtyDelegated.stdout,
      );
    }

    // 9f. snapshot-url.mjs SSRF safety guard + local HTTP snapshot
    for (const blockedUrl of [
      'http://169.254.169.254/latest/meta-data/',
      'http://100.100.100.200/latest/meta-data/',
      'http://metadata.google.internal/computeMetadata/v1/',
      'file:///etc/passwd',
      'data:text/html,<h1>x</h1>',
      'javascript:alert(1)',
    ]) {
      const ssrfRun = spawnSync(
        process.execPath,
        [SNAPSHOT_SCRIPT, blockedUrl, join(r11Dir, 'blocked.html')],
        { encoding: 'utf8' },
      );
      expect(ssrfRun.status === 2, `snapshot-url.mjs SSRF guard blocks ${blockedUrl} with exit code 2`, ssrfRun.stderr);
    }

    // Start ephemeral local HTTP server with external stylesheet, relative image, and runtime <script>
    if (!hasPlaywright) {
      skip('snapshot-url.mjs live DOM/CSSOM capture (Playwright not installed on this runner)');
    } else {
    const snapServer = createServer((req, res) => {
      if (req.url === '/ext.css') {
        res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
        res.end('h1, h2 { word-break: auto-phrase; text-wrap: balance; } .ext-marker { display: flex; }');
        return;
      }
      if (req.url === '/logo.svg') {
        res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
        res.end(readFileSync(darkLogoSvgPath));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html>
        <html lang="ja">
        <head>
          <meta charset="utf-8">
          <meta name="lh-hashtags" content="${OK_TAGS}">
          <link rel="stylesheet" href="/ext.css">
          <style>
            /* TOKENS:BEGIN jp-saas-crisp */
            :root { --lp-bg: #ffffff; --lp-ink: #151b3c; --brand-accent: #0b5fff; }
            /* TOKENS:END */
            body { background: var(--lp-bg); color: var(--lp-ink); }
          </style>
        </head>
        <body>
          <header data-part="C11"><img data-brand-logo src="/logo.svg" alt="Kiroku" width="160" height="40"></header>
          <main>
            <section data-hero data-part="H01">
              <h1>現場帳票をクラウドで回す</h1>
              <div data-ui-preview><p>点検表 A-12</p></div>
            </section>
          </main>
          <footer data-part="C06"><small>© 2027 Kiroku</small></footer>
          <script>document.body.setAttribute('data-hydrated', 'yes');</script>
        </body>
        </html>`);
    });
    await new Promise((res) => snapServer.listen(0, '127.0.0.1', res));
    try {
      const snapPort = snapServer.address().port;
      const snapHtmlOut = join(r11Dir, 'snap.html');
      const snap1440 = join(r11Dir, 'snap-1440.png');
      const snap390 = join(r11Dir, 'snap-390.png');
      const snapRun = await new Promise((resolveRun) => {
        const child = spawn(
          process.execPath,
          [
            SNAPSHOT_SCRIPT,
            `http://127.0.0.1:${snapPort}/`,
            snapHtmlOut,
            '--screenshot',
            snap1440,
            '--mobile-screenshot',
            snap390,
          ],
          { stdio: ['ignore', 'pipe', 'pipe'] },
        );
        let stdout = '';
        let stderr = '';
        child.stdout.on('data', (d) => { stdout += d.toString(); });
        child.stderr.on('data', (d) => { stderr += d.toString(); });
        child.on('close', (status) => resolveRun({ status, stdout, stderr }));
      });
      const savedHtml = existsSync(snapHtmlOut) ? readFileSync(snapHtmlOut, 'utf8') : '';
      const d1440 = existsSync(snap1440) ? imageSize(readFileSync(snap1440)) : null;
      const d390 = existsSync(snap390) ? imageSize(readFileSync(snap390)) : null;
      const staticOnSnap = checkHtml(savedHtml);
      expect(
        snapRun.status === 0 &&
          savedHtml.includes('data-snapshotted-css="true"') &&
          savedHtml.includes('.ext-marker') &&
          savedHtml.includes('data-hydrated="yes"') &&
          savedHtml.includes(`http://127.0.0.1:${snapPort}/logo.svg`) &&
          !/<script\b/i.test(savedHtml) &&
          d1440?.width === 1440 &&
          d390?.width === 390 &&
          summarize(staticOnSnap).fail === 0,
        'snapshot-url.mjs captures hydrated DOM, inlines CSSOM rules, resolves relative <img src>, strips <script> tags, saves 1440/390 PNGs, and passes static checkHtml',
        `${snapRun.stdout}\n${snapRun.stderr}\n${report(staticOnSnap)}`,
      );
    } finally {
      await new Promise((res) => snapServer.close(() => res()));
    }
    }
  } finally {
    rmSync(r11Dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
section('# 10. Round 12 dogfooding refinements (ZenchainWeb Reports #2 & #3)');
// ---------------------------------------------------------------------------
{
  // 10a. Arbitrary hex purple gradient HSL detection in .tsx (neon-purple-gradient-slop FAIL)
  const arbPurpleTsx = `
    export function HeroBand() {
      return (
        <section className="bg-gradient-to-r from-[#2563EB] to-[#7D4AEA] p-8">
          <div className="bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] p-4">Card</div>
        </section>
      );
    }
  `;
  const arbPurpleFindings = checkComponent(arbPurpleTsx, { filePath: 'HeroBand.tsx' });
  expect(
    arbPurpleFindings.filter((f) => f.rule === 'neon-purple-gradient-slop' && f.severity === 'FAIL').length >= 2,
    'from-[#2563EB] to-[#7D4AEA] and #6366F1/#8B5CF6 fire FAIL neon-purple-gradient-slop in .tsx',
    report(arbPurpleFindings),
  );

  // Pure blue arbitrary hex without purple hue stays WARN hardcoded-hex-outside-tokens, NOT neon-purple-gradient-slop
  const pureBlueTsx = `<section className="bg-gradient-to-r from-[#0B5FFF] to-[#2563EB] p-8">Blue</section>`;
  const pureBlueFindings = checkComponent(pureBlueTsx, { filePath: 'BlueBand.tsx' });
  expect(
    !pureBlueFindings.some((f) => f.rule === 'neon-purple-gradient-slop') &&
      pureBlueFindings.some((f) => f.rule === 'hardcoded-hex-outside-tokens' && f.severity === 'WARN'),
    'non-purple arbitrary hex gradient (#0B5FFF -> #2563EB) does not false-positive neon-purple-gradient-slop',
    report(pureBlueFindings),
  );

  // 10b. Split parent/child group + transition-all + group-hover:scale-* / group-hover:-translate-y-*
  const splitGroupScaleTsx = `
    export function WorksGrid() {
      return (
        <article className="group rounded-xl border border-lp-border transition-all p-6">
          <div className="overflow-hidden rounded-md">
            <img src="/work.jpg" alt="事例" className="w-full group-hover:scale-105" />
          </div>
        </article>
      );
    }
  `;
  const splitScaleFindings = checkComponent(splitGroupScaleTsx, { filePath: 'WorksGrid.tsx' });
  expect(
    splitScaleFindings.some((f) => f.rule === 'excessive-reveal-motion'),
    'parent "group transition-all" + child "group-hover:scale-105" fires excessive-reveal-motion in .tsx',
    report(splitScaleFindings),
  );

  const splitGroupAllSubtleTsx = `
    export function CardWithGroupAll() {
      return (
        <article className="group transition-all">
          <img src="/work.jpg" alt="事例" className="transition-transform group-hover:scale-[1.02]" />
        </article>
      );
    }
  `;
  expect(
    checkComponent(splitGroupAllSubtleTsx, { filePath: 'CardWithGroupAll.tsx' }).some((f) => f.rule === 'excessive-reveal-motion'),
    'parent "group transition-all" paired with child "group-hover:scale-[1.02]" still flags transition-all on group card',
  );

  const splitGroupLiftFailTsx = `
    export function CardWithLift() {
      return (
        <article className="group transition-all">
          <div className="group-hover:-translate-y-8">跳ねる</div>
        </article>
      );
    }
  `;
  expect(
    checkComponent(splitGroupLiftFailTsx, { filePath: 'CardWithLift.tsx' }).some(
      (f) => f.rule === 'excessive-reveal-motion' && f.severity === 'FAIL',
    ),
    'parent "group transition-all" paired with child "group-hover:-translate-y-8" fires FAIL excessive-reveal-motion',
  );

  const subtleScopedGroupTsx = `
    export function CleanEditorialCard() {
      return (
        <article className="group border border-lp-border transition-colors">
          <img src="/work.jpg" alt="事例" className="transition-transform duration-200 group-hover:scale-[1.02]" />
        </article>
      );
    }
  `;
  const subtleCleanRes = checkComponent(subtleScopedGroupTsx, { filePath: 'CleanEditorialCard.tsx' });
  expect(
    summarize(subtleCleanRes).fail === 0 && summarize(subtleCleanRes).warn === 0,
    'subtle group-hover:scale-[1.02] with transition-transform (no transition-all) passes with FAIL 0 / WARN 0',
    report(subtleCleanRes),
  );

  // 10c. HTML vs TSX parity on <span aria-hidden="true">→</span> inside any <a>/<Link>/<button>
  const htmlSpanArrow = checkHtml(
    page({
      body: '<section><a href="/contact" class="c07__link">お問い合わせ <span aria-hidden="true">→</span></a></section>',
    }),
  );
  const tsxSpanArrow = checkComponent(
    `import Link from 'next/link';
     export function Cta() {
       return <Link href="/contact" className="c07__link">お問い合わせ <span aria-hidden="true">→</span></Link>;
     }`,
    { filePath: 'Cta.tsx' },
  );
  expect(
    htmlSpanArrow.some((f) => f.rule === 'arrow-glyph-in-cta' && f.severity === 'FAIL') &&
      tsxSpanArrow.some((f) => f.rule === 'arrow-glyph-in-cta' && f.severity === 'FAIL'),
    'HTML <a> and TSX <Link> have 100% parity: <span aria-hidden="true">→</span> FAILs arrow-glyph-in-cta in both even without .btn/.cta class',
    `HTML: ${report(htmlSpanArrow)}\nTSX: ${report(tsxSpanArrow)}`,
  );

  const htmlSvgChevron = checkHtml(
    page({
      body: '<section data-part="C06"><a href="/contact" class="c07__link">お問い合わせ<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor"/></svg></a></section><footer data-part="C06"><small>© 2027 Kiroku</small></footer>',
    }),
  );
  const tsxSvgChevron = checkComponent(
    `import Link from 'next/link';
     export function CtaClean() {
       return (
         <Link href="/contact">
           お問い合わせ
           <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 3l5 5-5 5" /></svg>
         </Link>
       );
     }`,
    { filePath: 'CtaClean.tsx' },
  );
  expect(
    !htmlSvgChevron.some((f) => f.rule === 'arrow-glyph-in-cta') &&
      !tsxSvgChevron.some((f) => f.rule === 'arrow-glyph-in-cta'),
    'inline <svg aria-hidden="true"> chevron passes arrow-glyph-in-cta in both HTML and TSX',
  );

  const r12Dir = mkdtempSync(join(tmpdir(), 'lh-r12-'));
  try {
    // 10d. --follow-imports local & @/ alias component resolution
    const projRoot = join(r12Dir, 'web');
    const routeDir = join(projRoot, 'src/app/services');
    const sharedDir = join(projRoot, 'src/app/_components');
    const aliasCompDir = join(projRoot, 'src/components');
    const nmPkgDir = join(projRoot, 'node_modules/fake-ui');
    mkdirSync(routeDir, { recursive: true });
    mkdirSync(sharedDir, { recursive: true });
    mkdirSync(aliasCompDir, { recursive: true });
    mkdirSync(nmPkgDir, { recursive: true });

    writeFileSync(join(projRoot, 'package.json'), JSON.stringify({ name: 'sample-fixture', private: true }));
    writeFileSync(
      join(projRoot, 'tsconfig.json'),
      `{
        // JSONC comment in tsconfig
        "compilerOptions": {
          "baseUrl": ".",
          "paths": {
            "@/*": ["./src/*"],
          }
        }
      }`,
    );
    writeFileSync(
      join(nmPkgDir, 'index.tsx'),
      `export function IgnoredPkg() { return <div className="from-purple-500 to-fuchsia-500">nm</div>; }`,
    );
    writeFileSync(
      join(sharedDir, 'shared-cta.tsx'),
      `export function SharedCta() {
        return (
          <section className="bg-gradient-to-r from-[#2563EB] to-[#7D4AEA] p-8">
            <a href="/contact">相談する</a>
          </section>
        );
      }`,
    );
    writeFileSync(
      join(aliasCompDir, 'CleanBadge.tsx'),
      `import { SharedCta } from '../app/_components/shared-cta';
       export function CleanBadge() { return <span className="text-lp-ink"><SharedCta /></span>; }`,
    );
    const servicePagePath = join(routeDir, 'page.tsx');
    writeFileSync(
      servicePagePath,
      `import { IgnoredPkg } from 'fake-ui';
       import { SharedCta } from '../_components/shared-cta';
       import { CleanBadge } from '@/components/CleanBadge';
       export default function ServicesPage() {
         return <main className="bg-lp-bg text-lp-ink"><IgnoredPkg /><CleanBadge /><SharedCta /></main>;
       }`,
    );

    const withoutFollow = cli(servicePagePath);
    const withFollow = cli('--follow-imports', '--json', servicePagePath);
    const withFollowJson = JSON.parse(withFollow.stdout);
    expect(
      withoutFollow.status === 0 &&
        withFollow.status === 1 &&
        withFollowJson.summary.files === 3 &&
        withFollowJson.files.some(
          (f) => f.file.endsWith('shared-cta.tsx') && f.findings.some((x) => x.rule === 'neon-purple-gradient-slop' && x.severity === 'FAIL'),
        ) &&
        !withFollowJson.files.some((f) => f.file.includes('node_modules')),
      '--follow-imports resolves ../_components/shared-cta.tsx and @/components/* (deduplicated, skipping node_modules) and catches purple gradient FAIL',
      withFollow.stdout + withFollow.stderr,
    );

    // 10e. wiring-check.mjs multi-path extract/--after, { href: '#domains' }, fetch('/api/contact'), ${slug} parity, and {items.map(...)} heading exclusion
    const { extractWiring, compareWiring } = await import(WIRING_SCRIPT);
    const beforeMultiDir = join(r12Dir, 'before-site');
    const afterChromeDir = join(r12Dir, 'after-chrome');
    const afterPageDir = join(r12Dir, 'after-page');
    mkdirSync(beforeMultiDir, { recursive: true });
    mkdirSync(afterChromeDir, { recursive: true });
    mkdirSync(afterPageDir, { recursive: true });

    writeFileSync(
      join(beforeMultiDir, 'LegacyPage.tsx'),
      `export default function LegacyPage({ items, slug, t }) {
        return (
          <div>
            <header>
              <a href="#domains">事業領域</a>
              <a href="/company">会社情報</a>
            </header>
            <main>
              <h1>{items.map((line, i) => (<span key={i}>{line}</span>))}</h1>
              <h2>{t('services.heading')}</h2>
              <h2>支援実績</h2>
              <a href={\`/media/\${slug}\`}>記事詳細</a>
              <a href={\`https://note.com/zenchain/\${slug}\`}>外部ノート</a>
              <form action="/api/contact" data-testid="contact-form">
                <input name="email" />
              </form>
            </main>
          </div>
        );
      }`,
    );

    const beforeMultiJson = join(r12Dir, 'before-multi.json');
    const extBeforeMulti = spawnSync(
      process.execPath,
      [WIRING_SCRIPT, 'extract', beforeMultiDir, '--out', beforeMultiJson],
      { encoding: 'utf8' },
    );
    const beforeMultiData = JSON.parse(readFileSync(beforeMultiJson, 'utf8'));
    expect(
      extBeforeMulti.status === 0 &&
        beforeMultiData.headings.join('|') === '支援実績' &&
        !beforeMultiData.headings.some((h) => /\.map|=>|\{/.test(h)) &&
        beforeMultiData.links.includes('/media/:param') &&
        beforeMultiData.links.includes('https://note.com/zenchain/:param'),
      'wiring-check excludes {items.map(...)} and dynamic t(...) JS code from headings and normalizes ${slug} to :param before URL encoding',
      JSON.stringify(beforeMultiData),
    );

    writeFileSync(
      join(afterChromeDir, 'nav-data.ts'),
      `export const NAV_ITEMS = [
        { label: 'Domains', href: '#domains' },
        { label: 'Company', href: '/company/' },
      ];`,
    );
    writeFileSync(
      join(afterPageDir, 'Page.tsx'),
      `import Link from 'next/link';
       export default function RedesignedPage({ post, register }) {
         async function onSubmit(data) {
           await fetch('/api/contact', { method: 'POST', body: JSON.stringify(data) });
         }
         return (
           <main>
             <h2>支援実績</h2>
             <Link href={\`/media/\${post.slug}\`}>記事詳細</Link>
             <Link href={\`https://note.com/zenchain/\${post.slug}/\`}>外部ノート</Link>
             <form onSubmit={onSubmit} data-testid="contact-form">
               <input {...register('email')} />
             </form>
           </main>
         );
       }`,
    );

    const multiExtJson = join(r12Dir, 'after-multi.json');
    const multiExtCli = spawnSync(
      process.execPath,
      [WIRING_SCRIPT, 'extract', afterChromeDir, afterPageDir, '--out', multiExtJson],
      { encoding: 'utf8' },
    );
    const cmpMultiCli = spawnSync(
      process.execPath,
      [WIRING_SCRIPT, 'compare', '--before', beforeMultiJson, '--after', afterChromeDir, afterPageDir],
      { encoding: 'utf8' },
    );
    expect(
      multiExtCli.status === 0 &&
        cmpMultiCli.status === 0 &&
        /WIRING_CHECK_SUMMARY\tPASS\tmissing=0\tretained=7/.test(cmpMultiCli.stdout),
      'wiring-check multi-path extract & --after <chrome-dir> <page-dir> matches { href: "#domains" }, fetch("/api/contact"), and <Link href={`/media/${post.slug}`}> against <a> baseline',
      `${multiExtCli.stdout}\n${cmpMultiCli.stdout}\n${cmpMultiCli.stderr}`,
    );

    // 10f. render-check.mjs exact 404 failing resource URL & --settle-ms forwarding
    const pwProbe10 = spawnSync(
      process.execPath,
      ['-e', `import(${JSON.stringify(join(REFS, 'scripts/playwright-loader.mjs'))}).then(m => m.loadChromium()).then(() => process.exit(0)).catch(() => process.exit(3))`],
      { encoding: 'utf8' },
    );
    if (pwProbe10.status !== 0) {
      skip('render-check 404 URL & --settle-ms browser checks (Playwright not installed on this runner)');
    } else {
    const { renderCheck } = await import(RENDER_SCRIPT);
    const r12Server = createServer((req, res) => {
      if (req.url?.startsWith('/security-diagnosis')) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      if (req.url === '/delayed-hero') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html>
          <html lang="en">
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <style>
              body { margin: 0; background: #08090a; color: #f5f7fa; font-family: sans-serif; }
              a:focus-visible { outline: 2px solid #5e6ad2; }
              .hero { min-height: 100svh; padding: 64px; }
              /* Starts invisible on dark bg (#0a0b0c on #08090a -> contrast ~1.02:1, opacity 0.6 -> FAIL without settle) */
              #hero-title { color: #0a0b0c; opacity: 0.6; }
              #hero-title.settled { color: #ffffff; opacity: 1; }
            </style>
          </head>
          <body>
            <main>
              <section data-hero class="hero">
                <h1 id="hero-title">The Visionary.</h1>
                <nav><a href="#s1">Works</a><a href="#s2">Contact</a></nav>
              </section>
            </main>
            <script>
              setTimeout(() => {
                document.getElementById('hero-title').classList.add('settled');
              }, 850);
            </script>
          </body>
          </html>`);
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html>
        <html lang="ja">
        <head><meta charset="utf-8"></head>
        <body>
          <h1>RSC Prefetch 404 Fixture</h1>
          <script>fetch('/security-diagnosis?_rsc=abc123');</script>
        </body>
        </html>`);
    });

    await new Promise((res) => r12Server.listen(0, '127.0.0.1', res));
    try {
      const port = r12Server.address().port;
      const r404 = await renderCheck(`http://127.0.0.1:${port}/`);
      const errFinding = r404.findings.find((f) => f.rule === 'render-page-error');
      expect(
        !!errFinding &&
          errFinding.severity === 'FAIL' &&
          /404/.test(errFinding.message) &&
          errFinding.message.includes(`http://127.0.0.1:${port}/security-diagnosis?_rsc=abc123`),
        'render-check reports exact 404 failing resource URL (e.g. /security-diagnosis?_rsc=...) in render-page-error',
        JSON.stringify(r404.findings),
      );

      // Without --settle-ms, delayed hero title (850ms > 500ms networkidle) is caught in low-contrast mid-reveal state;
      // with --settle-ms 550 forwarded through landing-humanizer-check.mjs --render, it settles and passes!
      const unsettled = await renderCheck(`http://127.0.0.1:${port}/delayed-hero`, { settleMs: 0 });
      const settled = await new Promise((resolveRun) => {
        const child = spawn(
          process.execPath,
          [CHECKER, '--render', '--settle-ms', '550', '--json', `http://127.0.0.1:${port}/delayed-hero`],
          { stdio: ['ignore', 'pipe', 'pipe'] },
        );
        let stdout = '';
        let stderr = '';
        child.stdout.on('data', (d) => { stdout += d.toString(); });
        child.stderr.on('data', (d) => { stderr += d.toString(); });
        child.on('close', (status) => resolveRun({ status, stdout, stderr }));
      });
      const settledJson = JSON.parse(settled.stdout);
      expect(
        unsettled.findings.some((f) => f.rule === 'render-invisible-logo-or-text') &&
          settled.status === 0 &&
          settledJson.summary.fail === 0,
        'landing-humanizer-check.mjs --render --settle-ms forwards settle wait to render-check so delayed hero titles reach settled contrast',
        `unsettled=${JSON.stringify(unsettled.findings)}\nsettled=${settled.stdout}\nstderr=${settled.stderr}`,
      );
    } finally {
      await new Promise((res) => r12Server.close(() => res()));
    }
    }
  } finally {
    rmSync(r12Dir, { recursive: true, force: true });
  }

  // 10g. Docs coverage checks for framework-porting.{md,ja.md} and unslop-audit.{md,ja.md}
  for (const doc of ['references/framework-porting.md', 'references/framework-porting.ja.md']) {
    const text = read(join(SKILL_DIR, doc));
    expect(/prefetch=\{false\}/.test(text), `${doc} documents Next.js App Router prefetch={false} for unbuilt routes`);
  }
  for (const doc of ['references/unslop-audit.md', 'references/unslop-audit.ja.md']) {
    const text = read(join(SKILL_DIR, doc));
    expect(
      /--follow-imports/.test(text) && /--settle-ms/.test(text) && /--after <chrome-dir> <page-dir>/.test(text),
      `${doc} documents --follow-imports, --settle-ms, and multi-path wiring-check --after`,
    );
  }
}

// ---------------------------------------------------------------------------
section('# 11. Round 13: subpage mode, CSS Module scanning, and 4 second-generation anti-slop rules (ZenchainWeb Report #5)');
// ---------------------------------------------------------------------------
{
  // 11a. Pattern A: Gratuitous arrow icon components / SVGs on text links & buttons vs icon-only controls
  const arrowLinkFailTsx = `
    import Link from 'next/link';
    import { ArrowUpRight, ArrowRight } from 'lucide-react';
    export function CaseLink({ t }) {
      return (
        <div>
          <Link href="/cases/foo">詳細を見る <ArrowUpRight size={16} /></Link>
          <button type="button">{t('cases.more')} <ArrowRight size={16} /></button>
        </div>
      );
    }
  `;
  const arrowLinkFailRes = checkComponent(arrowLinkFailTsx, { filePath: 'CaseLink.tsx' });
  expect(
    arrowLinkFailRes.filter((f) => f.rule === 'arrow-glyph-in-cta' && f.severity === 'FAIL').length === 2 &&
      arrowLinkFailRes.every((f) => /use plain destination or action words alone \(do not replace with decorative arrow icons/.test(f.message)),
    '<Link>詳細を見る <ArrowUpRight /></Link> and <button>{t(...)} <ArrowRight /></button> FAIL arrow-glyph-in-cta with explicit non-arrow-replacement guidance',
    report(arrowLinkFailRes),
  );

  const arrowIconOnlyPassTsx = `
    import { ArrowUpRight } from 'lucide-react';
    export function IconOnlyButton() {
      return <button type="button" aria-label="詳細を開く"><ArrowUpRight size={16} /></button>;
    }
  `;
  const arrowIconOnlyRes = checkComponent(arrowIconOnlyPassTsx, { filePath: 'IconOnlyButton.tsx' });
  expect(
    summarize(arrowIconOnlyRes).fail === 0 && summarize(arrowIconOnlyRes).warn === 0,
    'icon-only <button aria-label="詳細を開く"><ArrowUpRight size={16} /></button> PASSes with FAIL 0 / WARN 0',
    report(arrowIconOnlyRes),
  );

  const htmlLucideArrowFail = checkHtml(
    page({
      body: '<section><a class="btn" href="#cases">すべての事例を見る<i data-lucide="arrow-right"></i></a></section>',
    }),
  );
  expect(
    htmlLucideArrowFail.some((f) => f.rule === 'arrow-glyph-in-cta' && f.severity === 'FAIL'),
    'HTML text-bearing <a> with <i data-lucide="arrow-right"> FAILs arrow-glyph-in-cta',
    report(htmlLucideArrowFail),
  );

  // 11b. Pattern B & CSS Module scanning via --follow-imports + Tailwind + blockquote exemption
  const twCalloutFailTsx = `
    export function SummaryCallout() {
      return <div className="border-l-2 border-zinc-900 bg-zinc-50 p-4">導入後3か月で定着</div>;
    }
  `;
  const twCalloutFailRes = checkComponent(twCalloutFailTsx, { filePath: 'SummaryCallout.tsx' });
  expect(
    twCalloutFailRes.some((f) => f.rule === 'rounded-single-side-accent-border' && f.severity === 'FAIL'),
    'Tailwind <div className="border-l-2 border-zinc-900 bg-zinc-50 p-4"> FAILs rounded-single-side-accent-border',
    report(twCalloutFailRes),
  );

  const twBlockquotePassTsx = `
    export function RealQuote() {
      return <blockquote className="border-l-2 border-lp-ink bg-lp-bg-alt p-4">現場の承認がその日のうちに終わるようになりました。</blockquote>;
    }
  `;
  const twBqRes = checkComponent(twBlockquotePassTsx, { filePath: 'RealQuote.tsx' });
  expect(
    summarize(twBqRes).fail === 0 && summarize(twBqRes).warn === 0,
    '<blockquote className="border-l-2 ... bg-lp-bg-alt p-4"> PASSes rounded-single-side-accent-border',
    report(twBqRes),
  );

  const htmlCalloutZeroRadius = checkHtml(
    page({
      css: '.leadHighlight { border-left: 2px solid var(--lp-ink); background: var(--lp-bg-alt); padding: 16px; }',
      body: '<section><h2>概要</h2><div class="leadHighlight">基幹刷新の要点を整理</div></section>',
    }),
  );
  expect(
    htmlCalloutZeroRadius.some((f) => f.rule === 'rounded-single-side-accent-border' && f.severity === 'FAIL'),
    'HTML 0px-radius .leadHighlight { border-left: 2px solid; background: var(--lp-bg-alt) } FAILs rounded-single-side-accent-border',
    report(htmlCalloutZeroRadius),
  );

  const r13Dir = mkdtempSync(join(tmpdir(), 'lh-r13-'));
  try {
    const casesDir = join(r13Dir, 'src/app/cases');
    mkdirSync(casesDir, { recursive: true });
    writeFileSync(join(r13Dir, 'package.json'), JSON.stringify({ name: 'r13-fixture', private: true }));
    writeFileSync(
      join(r13Dir, 'src/app/globals.css'),
      `/* TOKENS:BEGIN architect-mono */
       :root { --lp-bg: #ffffff; --lp-bg-alt: #f4f4f5; --lp-ink: #09090b; --lp-border: #e4e4e7; }
       /* TOKENS:END */`,
    );
    const modCssPath = join(casesDir, 'cases.module.css');
    writeFileSync(
      modCssPath,
      `.leadHighlight {
         border-left: 2px solid var(--lp-ink);
         background: var(--lp-bg-alt);
         padding: 16px;
       }
       .quoteBox {
         border-left: 2px solid var(--lp-ink);
         background: var(--lp-bg-alt);
         padding: 16px;
       }`,
    );
    const casesTsxPath = join(casesDir, 'page.tsx');
    writeFileSync(
      casesTsxPath,
      `import '../globals.css';
       import styles from './cases.module.css';
       export default function CasesPage() {
         return (
           <main>
             <div className={styles.leadHighlight}>要点の囲み</div>
             <blockquote className={styles.quoteBox}>顧客の言葉</blockquote>
           </main>
         );
       }`,
    );

    const followCssRun = cli('--follow-imports', '--json', casesTsxPath);
    const followCssJson = JSON.parse(followCssRun.stdout);
    const modEntry = followCssJson.files.find((f) => f.file.endsWith('cases.module.css'));
    const globalsEntry = followCssJson.files.find((f) => f.file.endsWith('globals.css'));
    expect(
      followCssRun.status === 1 &&
        !!modEntry &&
        modEntry.findings.length === 1 &&
        modEntry.findings[0].rule === 'rounded-single-side-accent-border' &&
        modEntry.findings[0].severity === 'FAIL' &&
        /leadHighlight/.test(modEntry.findings[0].message) &&
        !!globalsEntry &&
        globalsEntry.findings.length === 0,
      '--follow-imports scans imported .module.css and globals.css: FAILs .leadHighlight on <div>, spares .quoteBox used only on <blockquote>, and skips TOKENS:BEGIN...TOKENS:END',
      followCssRun.stdout + followCssRun.stderr,
    );

    const directCssRes = checkStylesheet('.callout { border-inline-start: 3px solid var(--lp-ink); background-color: var(--lp-surface); padding: 12px; }', {
      filePath: 'services.css',
    });
    expect(
      directCssRes.some((f) => f.rule === 'rounded-single-side-accent-border' && f.severity === 'FAIL'),
      'checkStylesheet directly catches border-inline-start + background-color in .css',
      report(directCssRes),
    );
  } finally {
    rmSync(r13Dir, { recursive: true, force: true });
  }

  // 11c. Pattern C: Duplicate summary callout box restating 2+ adjacent metric / <dl> figures
  const dupSummaryTsx = `
    export function CaseOutcome() {
      return (
        <section>
          <h2>支援成果</h2>
          <div className="summary">開発リソース 1/3・開発期間 1/2 に圧縮</div>
          <dl>
            <div><dt>開発リソース</dt><dd>1/3</dd></div>
            <div><dt>開発期間</dt><dd>1/2</dd></div>
          </dl>
        </section>
      );
    }
  `;
  const dupSummaryTsxRes = checkComponent(dupSummaryTsx, { filePath: 'CaseOutcome.tsx' });
  expect(
    dupSummaryTsxRes.some(
      (f) =>
        f.rule === 'eyebrow-heading-caption-sandwich' &&
        f.severity === 'FAIL' &&
        f.message.includes('1/3') &&
        f.message.includes('1/2'),
    ),
    'TSX summary box repeating 1/3 and 1/2 immediately above <dl> FAILs eyebrow-heading-caption-sandwich',
    report(dupSummaryTsxRes),
  );

  const dupSummaryHtmlRes = checkHtml(
    page({
      body: '<section><h2>導入成果</h2><p>開発リソース 1/3、開発期間 1/2 で移行</p><dl><div><dt>開発リソース</dt><dd>1/3</dd></div><div><dt>開発期間</dt><dd>1/2</dd></div></dl></section>',
    }),
  );
  expect(
    dupSummaryHtmlRes.some((f) => f.rule === 'eyebrow-heading-caption-sandwich' && f.severity === 'FAIL' && /1\/3/.test(f.message)),
    'HTML summary <p> repeating 1/3 and 1/2 immediately above <dl> FAILs eyebrow-heading-caption-sandwich',
    report(dupSummaryHtmlRes),
  );

  // 11d. Pattern D: Parenthetical remaining-count clutter inside action buttons
  const remainingBtnTsx = `
    export function LoadMoreControls({ remaining, count }) {
      return (
        <div>
          <button type="button">さらに表示（残り {remaining} 件）</button>
          <button type="button">さらに表示（残り 64 件）</button>
          <Button>Load more ({count} remaining)</Button>
        </div>
      );
    }
  `;
  const remainingBtnTsxRes = checkComponent(remainingBtnTsx, { filePath: 'LoadMoreControls.tsx' });
  expect(
    remainingBtnTsxRes.filter((f) => f.rule === 'section-footnote-disclaimer' && f.severity === 'FAIL').length === 3,
    '<button>さらに表示（残り {remaining} 件）</button>, <button>さらに表示（残り 64 件）</button>, and Load more ({count} remaining) FAIL section-footnote-disclaimer',
    report(remainingBtnTsxRes),
  );

  const plainLoadMoreTsxRes = checkComponent('<button type="button">さらに表示</button>', { filePath: 'PlainMore.tsx' });
  expect(
    summarize(plainLoadMoreTsxRes).fail === 0 && summarize(plainLoadMoreTsxRes).warn === 0,
    'plain <button>さらに表示</button> PASSes cleanly',
    report(plainLoadMoreTsxRes),
  );

  const remainingBtnHtmlRes = checkHtml(
    page({
      body: '<section><h2>記事一覧</h2><button type="button">もっと見る (残り64件)</button></section>',
    }),
  );
  expect(
    remainingBtnHtmlRes.some((f) => f.rule === 'section-footnote-disclaimer' && f.severity === 'FAIL'),
    'HTML <button>もっと見る (残り64件)</button> FAILs section-footnote-disclaimer',
    report(remainingBtnHtmlRes),
  );

  // 11e. subpage mode documentation in SKILL.md, unslop-audit.{md,ja.md}, and framework-porting.{md,ja.md}
  for (const doc of [
    'SKILL.md',
    'references/unslop-audit.md',
    'references/unslop-audit.ja.md',
    'references/framework-porting.md',
    'references/framework-porting.ja.md',
  ]) {
    const text = read(join(SKILL_DIR, doc));
    expect(
      /`subpage`/.test(text) && /data-part/.test(text) && /\.module\.css/.test(text),
      `${doc} documents subpage mode, mandatory data-part catalog mapping, and .module.css scanning`,
    );
  }
  for (const [doc, rulesRef, partsRef] of [
    ['SKILL.md', /references\/landing-rules\.md/, /references\/parts-index\.md[\s\S]*references\/parts\/\*\.html/],
    ['references/unslop-audit.md', /references\/landing-rules\.md/, /references\/parts-index\.md[\s\S]*references\/parts\/\*\.html/],
    ['references/unslop-audit.ja.md', /references\/landing-rules\.ja\.md/, /references\/parts-index\.ja\.md[\s\S]*references\/parts\/\*\.html/],
  ]) {
    const text = read(join(SKILL_DIR, doc));
    expect(
      rulesRef.test(text) && partsRef.test(text),
      `${doc} requires landing-rules in polish/subpage and parts-index + parts/*.html in subpage/full`,
    );
  }
  for (const doc of ['SKILL.md', 'references/landing-rules.md', 'references/landing-rules.ja.md', 'references/scripts/landing-humanizer-check.mjs']) {
    const text = read(join(SKILL_DIR, doc));
    expect(
      !/use plain words or (?:a Lucide icon|an icon component)/i.test(text),
      `${doc} never tells builders to replace text arrows with a Lucide/arrow icon component`,
    );
  }
}

// ---------------------------------------------------------------------------
section('# 12. Round 14: subpage anti-escape guards (ZenchainWeb Reports #8 & #8b)');
// ---------------------------------------------------------------------------
{
  expect(RULES.length === 34, 'RULES stays at exact canonical length 34');

  // 12a. Opening <h1> / first-fold in-page #anchor TOC / index directory ban (HTML + TSX)
  const htmlOpeningTocRes = checkHtml(
    page({
      hero: `<section data-part="T10">
        <h1>技術スタック</h1>
        <div data-ui-preview><p>Stack Overview</p></div>
        <nav aria-label="目次">
          <ul>
            <li><a href="#tech-group-1">AI基盤</a></li>
            <li><a href="#tech-group-2">ブロックチェーン</a></li>
            <li><a href="#tech-group-3">クラウドインフラ</a></li>
          </ul>
        </nav>
      </section>`,
    }),
  );
  expect(
    htmlOpeningTocRes.some((f) => f.rule === 'hero-copy-and-assure-clutter' && f.severity === 'FAIL' && /#anchor TOC\/index list/.test(f.message)),
    'HTML opening <h1> <section> with <nav><ul> 3+ #anchor links FAILs hero-copy-and-assure-clutter',
    report(htmlOpeningTocRes),
  );

  const tsxMappedTemplateTocRes = checkComponent(
    `export function TechStackHead({ groups }: { groups: string[] }) {
       return (
         <section data-part="T10">
           <h1>Tech Stack</h1>
           <nav aria-label="カテゴリ一覧">
             <ul>
               {groups.map((g, idx) => (
                 <li key={g}>
                   <a href={\`#tech-group-\${idx + 1}\`}>{g}</a>
                 </li>
               ))}
             </ul>
           </nav>
         </section>
       );
     }`,
    { filePath: 'TechStackHead.tsx' },
  );
  expect(
    tsxMappedTemplateTocRes.some((f) => f.rule === 'hero-copy-and-assure-clutter' && f.severity === 'FAIL'),
    'TSX opening <h1> <section> with <nav><ul>{groups.map(... <a href={`#tech-group-...`}>)} FAILs hero-copy-and-assure-clutter',
    report(tsxMappedTemplateTocRes),
  );

  const tsxJumpEntriesTocRes = checkComponent(
    `export function CasesOpening({ items }: { items: { id: string; shortTitle: string }[] }) {
       const jumpEntries = [
         { href: \`#case-flagship\`, label: 'DID / VC' },
         ...items.map((item) => ({ href: \`#case-\${item.id}\`, label: item.shortTitle })),
       ];
       return (
         <section data-part="H02">
           <h1>Works</h1>
           <nav aria-label="事例一覧">
             <ol>
               {jumpEntries.map((entry) => (
                 <li key={entry.href}>
                   <a href={entry.href}>{entry.label}</a>
                 </li>
               ))}
             </ol>
           </nav>
         </section>
       );
     }`,
    { filePath: 'CasesOpening.tsx' },
  );
  expect(
    tsxJumpEntriesTocRes.some((f) => f.rule === 'hero-copy-and-assure-clutter' && f.severity === 'FAIL'),
    'TSX opening <h1> <section> with jumpEntries (#case-...) mapped inside <nav><ol> FAILs hero-copy-and-assure-clutter',
    report(tsxJumpEntriesTocRes),
  );

  // Exemptions for 12a: 09-luxury-editorial-showcase.html (H20 bento links not in nav/ul/ol) and <article> sidebar <aside> TOC
  const showcase09Html = read(join(REFS, 'showcases/09-luxury-editorial-showcase.html'));
  const showcase09Res = checkHtml(showcase09Html);
  expect(
    summarize(showcase09Res).fail === 0 && summarize(showcase09Res).warn === 0,
    '09-luxury-editorial-showcase.html (H20 bento links outside nav/ul/ol) remains PASS (FAIL 0 / WARN 0)',
    report(showcase09Res),
  );

  const asideArticleTocHtmlRes = checkHtml(
    page({
      hero: `<section>
        <article>
          <h1><span class="ib">分散ID基盤の</span><span class="ib">設計指針</span></h1>
          <div data-ui-preview><p>DID / VC Architecture</p></div>
        </article>
        <aside>
          <nav aria-label="記事目次">
            <ul>
              <li><a href="#sec-1">鍵管理</a></li>
              <li><a href="#sec-2">失効リスト</a></li>
              <li><a href="#sec-3">検証フロー</a></li>
            </ul>
          </nav>
        </aside>
      </section>`,
    }),
  );
  const asideArticleTocTsxRes = checkComponent(
    `export function ArticleWithSidebar({ toc }: { toc: string[] }) {
       return (
         <section>
           <article><h1>DID/VC 実装第5回</h1></article>
           <aside>
             <nav aria-label="記事目次">
               <ul>
                 {toc.map((id) => (<li key={id}><a href={\`#\${id}\`}>{id}</a></li>))}
               </ul>
             </nav>
           </aside>
         </section>
       );
     }`,
    { filePath: 'ArticleWithSidebar.tsx' },
  );
  expect(
    !asideArticleTocHtmlRes.some((f) => f.rule === 'hero-copy-and-assure-clutter') &&
      summarize(asideArticleTocTsxRes).fail === 0,
    'article sidebar <aside><nav><ul> #anchor TOC remains PASS in both HTML and TSX',
    `HTML: ${report(asideArticleTocHtmlRes)}\nTSX: ${report(asideArticleTocTsxRes)}`,
  );

  // 12b. Gratuitous 01 / 02 / 03 zero-padded numbering on unordered items -> FAIL repeated-hairline-row-sections
  const padStartUlTsxRes = checkComponent(
    `const EXPERTISE_KEYS = ['cto', 'ai', 'blockchain', 'product'] as const;
     export function ExpertiseSection() {
       return (
         <section data-part="T11">
           <h2>Practice</h2>
           <ul>
             {EXPERTISE_KEYS.map((key, idx) => (
               <li key={key}>
                 <span>{String(idx + 1).padStart(2, '0')}</span>
                 <span>{key}</span>
               </li>
             ))}
           </ul>
         </section>
       );
     }`,
    { filePath: 'ExpertiseSection.tsx' },
  );
  expect(
    padStartUlTsxRes.some((f) => f.rule === 'repeated-hairline-row-sections' && f.severity === 'FAIL' && /01\/02\/03/.test(f.message)),
    'TSX String(idx + 1).padStart(2, "0") inside unordered <ul> FAILs repeated-hairline-row-sections',
    report(padStartUlTsxRes),
  );

  const formatNumHelperTsxRes = checkComponent(
    `function formatNum(index: number): string {
       return String(index + 1).padStart(2, '0');
     }
     export function TechGroups({ groups }: { groups: { title: string }[] }) {
       return (
         <section>
           <h2>Core Stack</h2>
           <div>
             {groups.map((group, idx) => (
               <article key={group.title}>
                 <span>{formatNum(idx)}</span>
                 <h3>{group.title}</h3>
               </article>
             ))}
           </div>
         </section>
       );
     }`,
    { filePath: 'TechGroups.tsx' },
  );
  expect(
    formatNumHelperTsxRes.some((f) => f.rule === 'repeated-hairline-row-sections' && f.severity === 'FAIL'),
    'TSX formatNum(idx) helper inside non-<ol> container FAILs repeated-hairline-row-sections',
    report(formatNumHelperTsxRes),
  );

  const focusAreasDlTsxRes = checkComponent(
    `const FOCUS_AREAS = [
       { id: 'da', num: '01', title: 'デジタルアセット' },
       { id: 'ai', num: '02', title: 'AIインフラ' },
       { id: 'ad', num: '03', title: '自動運転' },
     ] as const;
     export function FocusSection() {
       return (
         <section>
           <h2>Focus</h2>
           <dl>
             {FOCUS_AREAS.map((area) => (
               <div key={area.id}>
                 <dt><span>{area.num}</span><span>{area.title}</span></dt>
                 <dd>長期保有</dd>
               </div>
             ))}
           </dl>
         </section>
       );
     }`,
    { filePath: 'FocusSection.tsx' },
  );
  expect(
    focusAreasDlTsxRes.some((f) => f.rule === 'repeated-hairline-row-sections' && f.severity === 'FAIL'),
    'TSX FOCUS_AREAS = [{ num: "01" }, ...] rendered inside <dl> FAILs repeated-hairline-row-sections',
    report(focusAreasDlTsxRes),
  );

  const staticHtmlZeroPadUlRes = checkHtml(
    page({
      body: `<section>
        <h2>専門領域</h2>
        <ul>
          <li><span>01</span>技術顧問・CTO支援</li>
          <li><span>02</span>生成AI基盤の設計</li>
          <li><span>03</span>分散ID・暗号証明</li>
        </ul>
      </section>`,
    }),
  );
  expect(
    staticHtmlZeroPadUlRes.some((f) => f.rule === 'repeated-hairline-row-sections' && f.severity === 'FAIL' && /01\/02\/03/.test(f.message)),
    'static HTML <ul><li><span>01</span>...<span>02</span>...<span>03</span> FAILs repeated-hairline-row-sections',
    report(staticHtmlZeroPadUlRes),
  );

  // Exemptions for 12b: <ol> steps (02-tech-split-architecture.html & TSX <ol>), interactive tabs (aria-pressed), and <h2>導入の流れ</h2>
  const showcase02Html = read(join(REFS, 'showcases/02-tech-split-architecture.html'));
  const showcase02Res = checkHtml(showcase02Html);
  expect(
    summarize(showcase02Res).fail === 0 && summarize(showcase02Res).warn === 0,
    '02-tech-split-architecture.html (<ol> rules/steps and aria-pressed V04 switcher) remains PASS (FAIL 0 / WARN 0)',
    report(showcase02Res),
  );

  const exemptZeroPadTsxRes = checkComponent(
    `export function LegitNumberedSections({ steps, tabs, active }: { steps: string[]; tabs: string[]; active: number }) {
       return (
         <main>
           <section>
             <h2>原則</h2>
             <ol>
               {steps.map((s, idx) => (
                 <li key={s}><span>{String(idx + 1).padStart(2, '0')}</span><span>{s}</span></li>
               ))}
             </ol>
           </section>
           <section>
             <h2>領域切替</h2>
             <ul>
               {tabs.map((tab, idx) => (
                 <li key={tab}>
                   <button type="button" aria-pressed={active === idx}>
                     <span>{String(idx + 1).padStart(2, '0')}</span><span>{tab}</span>
                   </button>
                 </li>
               ))}
             </ul>
           </section>
           <section>
             <h2>導入の流れ</h2>
             <ul>
               {steps.map((s, idx) => (
                 <li key={s}><span>{String(idx + 1).padStart(2, '0')}</span><span>{s}</span></li>
               ))}
             </ul>
           </section>
         </main>
       );
     }`,
    { filePath: 'LegitNumberedSections.tsx' },
  );
  expect(
    summarize(exemptZeroPadTsxRes).fail === 0 && summarize(exemptZeroPadTsxRes).warn === 0,
    '<ol> lists, aria-pressed interactive tabs, and <h2>導入の流れ</h2> step sections remain PASS (FAIL 0 / WARN 0)',
    report(exemptZeroPadTsxRes),
  );

  // 12c. TSX multi-section <dl> / S09 / T11 ruled-row monotony vs spatially varied TSX subpage
  const monotonousSubpageTsxRes = checkComponent(
    `import Image from 'next/image';
     import Link from 'next/link';
     export function MonotonousCompanyPage() {
       return (
         <main>
           <section data-part="T10">
             <h1>Overview</h1>
             <dl>
               <div><dt>社名</dt><dd>合同会社みなと設計</dd></div>
               <div><dt>代表</dt><dd>須永 圭太</dd></div>
             </dl>
           </section>
           <section data-part="S09">
             <h2>Career</h2>
             <Image src="/portrait.jpg" alt="代表肖像" width={600} height={750} />
             <dl>
               <div><dt>2024</dt><dd>みなと設計 設立</dd></div>
               <div><dt>2019</dt><dd>基盤アーキテクト</dd></div>
             </dl>
           </section>
           <section data-part="T11">
             <h2>Practice</h2>
             <ul className="divide-y">
               <li>技術顧問</li>
               <li>アーキテクチャ監査</li>
             </ul>
           </section>
           <section data-part="C05">
             <h2>技術相談を申し込む</h2>
             <Link href="/contact">相談する</Link>
           </section>
         </main>
       );
     }`,
    { filePath: 'MonotonousCompanyPage.tsx' },
  );
  expect(
    monotonousSubpageTsxRes.some((f) => f.rule === 'table-heavy-page-ratio' && f.severity === 'FAIL') &&
      monotonousSubpageTsxRes.some((f) => f.rule === 'repeated-hairline-row-sections' && f.severity === 'FAIL'),
    'TSX T10 (<dl>) -> S09 (<dl>) -> T11 (<ul>) -> C05 FAILs both table-heavy-page-ratio and repeated-hairline-row-sections',
    report(monotonousSubpageTsxRes),
  );

  const variedSubpageTsxRes = checkComponent(
    `import Image from 'next/image';
     import Link from 'next/link';
     export function VariedCompanyPage() {
       return (
         <main>
           <section data-part="H02">
             <div><h1>Company</h1></div>
             <Image src="/studio.jpg" alt="設計室の作業風景" width={1200} height={900} />
           </section>
           <section data-part="U14">
             <h2>Works</h2>
             <div>
               <article><Image src="/w1.jpg" alt="事例1" width={800} height={600} /><h3>分散認証基盤</h3></article>
               <article><Image src="/w2.jpg" alt="事例2" width={800} height={600} /><h3>決済API刷新</h3></article>
             </div>
           </section>
           <section data-part="V16">
             <h2>Practice</h2>
             <div>
               <article><h3>アーキテクチャ設計</h3></article>
               <article><h3>技術デューデリジェンス</h3></article>
             </div>
           </section>
           <section data-part="S09">
             <h2>Overview</h2>
             <Image src="/portrait.jpg" alt="代表肖像" width={600} height={750} />
             <dl>
               <div><dt>社名</dt><dd>合同会社みなと設計</dd></div>
               <div><dt>代表</dt><dd>須永 圭太</dd></div>
             </dl>
           </section>
           <section data-part="C05">
             <h2>技術相談を申し込む</h2>
             <Link href="/contact">相談する</Link>
           </section>
         </main>
       );
     }`,
    { filePath: 'VariedCompanyPage.tsx' },
  );
  expect(
    summarize(variedSubpageTsxRes).fail === 0 && summarize(variedSubpageTsxRes).warn === 0,
    'spatially varied TSX subpage (H02 -> U14 -> V16 -> S09 (<dl>) -> C05) PASSes with FAIL 0 / WARN 0',
    report(variedSubpageTsxRes),
  );

  // 12d. Co-located layout.tsx auto-inclusion when running page.tsx --follow-imports (while excluding child subroutes)
  const r14Dir = mkdtempSync(join(tmpdir(), 'lh-r14-'));
  try {
    const svcDir = join(r14Dir, 'app/services');
    const childDir = join(svcDir, 'detail');
    mkdirSync(childDir, { recursive: true });
    writeFileSync(join(r14Dir, 'package.json'), JSON.stringify({ name: 'r14-layout-fixture', private: true }));
    writeFileSync(
      join(svcDir, 'page.tsx'),
      `export default function ServicesPage() {
         return <main><section data-part="H02"><h1>Services</h1></section></main>;
       }`,
    );
    writeFileSync(
      join(svcDir, 'layout.tsx'),
      `export default function ServicesLayout({ children }: { children: React.ReactNode }) {
         return (
           <div>
             <div className="border-l-2 border-zinc-900 bg-zinc-50 p-4">共通レイアウトの要約枠</div>
             {children}
           </div>
         );
       }`,
    );
    writeFileSync(
      join(childDir, 'page.tsx'),
      `export default function ChildDetailPage() {
         return <section><h2>🚀 子ルート</h2></section>;
       }`,
    );

    const layoutFollowRun = cli('--follow-imports', '--json', join(svcDir, 'page.tsx'));
    const layoutFollowJson = JSON.parse(layoutFollowRun.stdout);
    expect(
      layoutFollowRun.status === 1 &&
        layoutFollowJson.files.some(
          (f) =>
            f.file.endsWith('app/services/layout.tsx') &&
            f.findings.some((x) => x.rule === 'rounded-single-side-accent-border' && x.severity === 'FAIL'),
        ) &&
        !layoutFollowJson.files.some((f) => f.file.includes('detail/page.tsx')),
      'page.tsx --follow-imports automatically includes colocated sibling layout.tsx while still excluding child subroutes',
      layoutFollowRun.stdout + layoutFollowRun.stderr,
    );
  } finally {
    rmSync(r14Dir, { recursive: true, force: true });
  }

  // 12e. Documentation coverage for Round 14 subpage invariants and anti-escape prohibitions
  for (const doc of ['references/unslop-audit.md', 'references/unslop-audit.ja.md']) {
    const text = read(join(SKILL_DIR, doc));
    expect(
      /layout\.tsx/.test(text) &&
        /LinkedInIcon/.test(text) &&
        /Overview/.test(text) &&
        /01 \/ 02 \/ 03/.test(text) &&
        /#anchor/.test(text),
      `${doc} documents colocated layout.tsx inclusion, top-page heading-language & social-icon invariants, and 4 anti-escape prohibitions`,
    );
  }
  for (const doc of ['references/parts-index.md', 'references/parts-index.ja.md']) {
    const text = read(join(SKILL_DIR, doc));
    expect(
      /#anchor/.test(text) && /01 \/ 02 \/ 03/.test(text),
      `${doc} clarifies T10/T11/S09 constraints against #anchor TOCs, unordered 01/02/03 prefixes, and multi-S09 ledgers`,
    );
  }
}

// ---------------------------------------------------------------------------
section('# 13. Round 15: --slices-dir 1:1 viewport slices, rendered duplicate/counter checks, and subtraction gate (Report #9)');
// ---------------------------------------------------------------------------
{
  expect(RULES.length === 34, 'RULES remains exact length 34 in Round 15');

  // 13a. Static checkComponent: cross-section {content.flagship.title} echo + non-carousel opening count chrome
  const pr295LikeTsx = `
    import Image from 'next/image';
    import Link from 'next/link';
    export function CasesSubpage({ content, tCases, tWorks }: any) {
      return (
        <main>
          <section data-part="H02">
            <div>
              <div>
                <span className="h02-count">{content.casesCountLabel}</span>
                <Link href="/services">{tCases('services')}</Link>
              </div>
              <h1>{tCases('indexTitle')}</h1>
            </div>
            <div>
              <Image src="/work.jpg" width={1200} height={800} alt="図版" />
              <div>
                <a href={\`#case-\${content.flagship.id}\`}>{content.flagship.title}</a>
              </div>
            </div>
          </section>
          <section id={\`case-\${content.flagship.id}\`} data-part="T04">
            <h2 id="case-didvc-title">{content.flagship.title}</h2>
            <Link href="/cases/did-vc">{tWorks('primaryCta')}</Link>
          </section>
        </main>
      );
    }
  `;
  const pr295LikeRes = checkComponent(pr295LikeTsx, { filePath: 'CasesSubpage.tsx' });
  expect(
    pr295LikeRes.some(
      (f) => f.rule === 'hero-copy-and-assure-clutter' && f.severity === 'FAIL' && /count\/range badge above <h1>/.test(f.message),
    ) &&
      pr295LikeRes.some(
        (f) =>
          f.rule === 'eyebrow-heading-caption-sandwich' &&
          f.severity === 'FAIL' &&
          /\{content\.flagship\.title\}/.test(f.message),
      ),
    'checkComponent catches decorative count badge above <h1> (hero-copy-and-assure-clutter) and cross-section {content.flagship.title} echo (eyebrow-heading-caption-sandwich)',
    report(pr295LikeRes),
  );

  // Static HTML check: fake 01 — 06 counter in non-carousel opening <h1> section & cross-section caption -> <h2> echo
  const htmlCounterAndEchoRes = checkHtml(
    page({
      hero: `<section data-part="H02">
        <span>01 — 06</span>
        <h1><span class="ib">支援事例の</span><span class="ib">一覧と記録</span></h1>
        <figure>
          ${IMG('../assets/corp-boardroom-minimal.png')}
          <figcaption>DID/VC認証基盤の開発再建</figcaption>
        </figure>
      </section>`,
      body: `<section data-part="T04">
        <h2>DID/VC認証基盤の開発再建</h2>
      </section>`,
    }),
  );
  expect(
    htmlCounterAndEchoRes.some(
      (f) => f.rule === 'hero-copy-and-assure-clutter' && f.severity === 'FAIL' && /01 — 06/.test(f.message),
    ) &&
      htmlCounterAndEchoRes.some(
        (f) =>
          f.rule === 'eyebrow-heading-caption-sandwich' &&
          f.severity === 'FAIL' &&
          /DID\/VC認証基盤の開発再建/.test(f.message),
      ),
    'checkHtml catches non-carousel "01 — 06" opening counter and cross-section <figcaption> -> <h2> title echo',
    report(htmlCounterAndEchoRes),
  );

  // 13b. Real-browser --slices-dir 1:1 PNG slice dimensions & render-duplicate-adjacent-copy checks
  const pwProbe13 = spawnSync(
    process.execPath,
    ['-e', `import(${JSON.stringify(join(REFS, 'scripts/playwright-loader.mjs'))}).then(m => m.loadChromium()).then(() => process.exit(0)).catch(() => process.exit(3))`],
    { encoding: 'utf8' },
  );
  if (pwProbe13.status !== 0) {
    skip('--slices-dir & render-duplicate-adjacent-copy browser checks (Playwright not installed on this runner)');
  } else {
    const { renderCheck } = await import(RENDER_SCRIPT);
    const r15Dir = mkdtempSync(join(tmpdir(), 'lh-r15-'));
    try {
      const slicesOutDir = join(r15Dir, 'slices');
      mkdirSync(slicesOutDir, { recursive: true });
      // Plant a stale slice file from a previous taller run to verify cleanup
      writeFileSync(join(slicesOutDir, 'desktop-99.png'), 'stale');

      const tallSlopHtmlPath = join(r15Dir, 'tall-slop.html');
      writeFileSync(
        tallSlopHtmlPath,
        `<!doctype html>
        <html lang="ja">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <meta name="lh-hashtags" content="${OK_TAGS}">
          <style>
            /* TOKENS:BEGIN jp-saas-crisp */
            :root { --lp-bg: #FFFFFF; --lp-ink: #151B3C; --lp-border: #E5E7EB; --brand-accent: #0B5FFF; --lp-font-display: sans-serif; --lp-font-sans: sans-serif; --lp-font-mono: monospace; }
            /* TOKENS:END */
            body { margin: 0; background: var(--lp-bg); color: var(--lp-ink); font-family: var(--lp-font-sans); }
            a:focus-visible { outline: 2px solid var(--brand-accent); }
            h1, h2 { word-break: auto-phrase; text-wrap: balance; margin: 0; }
            .s1 { min-height: 920px; display: flex; flex-direction: column; justify-content: space-between; padding: 32px; box-sizing: border-box; border-bottom: 1px solid var(--lp-border); }
            .plate-bar { display: flex; justify-content: space-between; padding-top: 16px; }
            .s2 { min-height: 1100px; padding: 40px 32px; box-sizing: border-box; }
          </style>
        </head>
        <body>
          <header data-part="C06"><a href="#top">Kiroku</a></header>
          <main id="top">
            <section class="s1" data-part="H02">
              <div>
                <span>01 — 06</span>
                <h1><span class="ib">支援事例の</span><span class="ib">一覧と記録</span></h1>
              </div>
              <div data-ui-preview><p>Preview Stage</p></div>
              <div class="plate-bar">
                <a href="#case-didvc">DID/VC認証基盤の開発再建</a>
              </div>
            </section>
            <section id="case-didvc" class="s2" data-part="T04">
              <h2>DID/VC認証基盤の開発再建</h2>
            </section>
          </main>
          <footer data-part="C06"><small>© 2027 Kiroku</small></footer>
        </body>
        </html>`,
      );

      const sliceRes = await renderCheck(tallSlopHtmlPath, { slicesDir: slicesOutDir });
      const dFoldPath = join(slicesOutDir, 'desktop-01-fold.png');
      const d02Path = join(slicesOutDir, 'desktop-02.png');
      const mFoldPath = join(slicesOutDir, 'mobile-01-fold.png');
      const dFoldSize = existsSync(dFoldPath) ? imageSize(readFileSync(dFoldPath)) : null;
      const d02Size = existsSync(d02Path) ? imageSize(readFileSync(d02Path)) : null;
      const mFoldSize = existsSync(mFoldPath) ? imageSize(readFileSync(mFoldPath)) : null;
      const dupFindings = sliceRes.findings.filter((f) => f.rule === 'render-duplicate-adjacent-copy' && f.severity === 'FAIL');

      expect(
        !existsSync(join(slicesOutDir, 'desktop-99.png')) &&
          Array.isArray(sliceRes.slices) &&
          sliceRes.slices.includes(dFoldPath) &&
          sliceRes.slices.includes(d02Path) &&
          sliceRes.slices.includes(mFoldPath) &&
          dFoldSize?.width === 1440 &&
          dFoldSize?.height === 900 &&
          d02Size?.width === 1440 &&
          d02Size?.height === 900 &&
          mFoldSize?.width === 390 &&
          mFoldSize?.height === 844,
        '--slices-dir cleans stale PNGs and writes native 1:1 desktop-01-fold.png (1440x900), desktop-02.png (1440x900), and mobile-01-fold.png (390x844)',
        JSON.stringify({ dFoldSize, d02Size, mFoldSize, slices: sliceRes.slices }),
      );

      expect(
        dupFindings.length === 2 &&
          dupFindings.some((f) => /repeated \d+px above <h2>/.test(f.message)) &&
          dupFindings.some((f) => /01 — 06/.test(f.message)),
        'render-duplicate-adjacent-copy FAILs both 40px-apart plate caption echoing next <h2> and non-carousel "01 — 06" opening counter',
        JSON.stringify(sliceRes.findings, null, 2),
      );

      // Verify landing-humanizer-check.mjs --slices-dir forwards to render-check and prints RENDER_SLICES_DIR
      const forwardedSlicesDir = join(r15Dir, 'cli-slices');
      const cliSlicesRun = cli('--slices-dir', forwardedSlicesDir, '--allow', 'render-duplicate-adjacent-copy,eyebrow-heading-caption-sandwich,hero-copy-and-assure-clutter', tallSlopHtmlPath);
      expect(
        cliSlicesRun.status === 0 &&
          /RENDER_SLICES_DIR\t/.test(cliSlicesRun.stdout) &&
          existsSync(join(forwardedSlicesDir, 'desktop-01-fold.png')) &&
          existsSync(join(forwardedSlicesDir, 'mobile-01-fold.png')),
        'landing-humanizer-check.mjs --slices-dir implies --render, writes 1:1 slices, and prints RENDER_SLICES_DIR',
        cliSlicesRun.stdout + cliSlicesRun.stderr,
      );
    } finally {
      rmSync(r15Dir, { recursive: true, force: true });
    }
  }

  // 13c. Documentation checks for --slices-dir and Catalog Demo Chrome Subtraction Gate
  for (const doc of ['SKILL.md', 'references/unslop-audit.md', 'references/unslop-audit.ja.md']) {
    const text = read(join(SKILL_DIR, doc));
    expect(
      /--slices-dir/.test(text) && /(?:<slug>-spec|subpage-mock)\.html/.test(text),
      `${doc} documents --slices-dir native 1:1 slice inspection and the subpage subtraction gate`,
    );
  }
}

// ---------------------------------------------------------------------------
section('# 14. Round 16: 4-role subpage separation, HTML subtraction spec, DESIGN.md route tiers & Adversarial Evaluator (Report #10)');
// ---------------------------------------------------------------------------
{
  const rubricIds = [
    'R01-heading-sandwich',
    'R02-fold-toc-counter',
    'R03-adjacent-echo',
    'R04-unordered-index',
    'R05-grid-or-row-escape',
    'R06-callout-dup-metric',
    'R07-cta-arrow-clutter',
    'R08-neon-glow-hex',
    'R09-voids-grid-radii',
    'R10-tier-drift',
    'R11-ja-typesetting',
    'R12-stock-media-mimic',
    'R13-logo-contrast',
    'R14-clip-and-bounce',
    'R15-mobile-fold-cta',
  ];

  for (const doc of ['references/adversarial-evaluator.md', 'references/adversarial-evaluator.ja.md']) {
    const file = join(SKILL_DIR, doc);
    expect(existsSync(file), `${doc} exists`);
    if (!existsSync(file)) continue;
    const text = read(file);
    const missingRubric = rubricIds.filter((id) => !text.includes(`\`${id}\``));
    expect(
      missingRubric.length === 0,
      `${doc} defines all 15 Adversarial Evaluator deduction rubric items (R01..R15)`,
      `missing: ${missingRubric.join(', ')}`,
    );
    expect(
      /site-unified/.test(text) &&
        /standalone-lp/.test(text) &&
        /DESIGN\.md/.test(text) &&
        /--slices-dir/.test(text) &&
        /--contact-sheet/.test(text) &&
        /\.lh-work\/<slug>-spec\.html/.test(text) &&
        /VERDICT: PASS/.test(text) &&
        /VERDICT: REJECT/.test(text),
      `${doc} documents context firewall, site-unified vs standalone-lp tiers, .lh-work/<slug>-spec.html Gate 1/2, and VERDICT: PASS | REJECT`,
    );
  }

  for (const [doc, evalRef] of [
    ['references/unslop-audit.md', /adversarial-evaluator\.md/],
    ['references/unslop-audit.ja.md', /adversarial-evaluator\.ja\.md/],
  ]) {
    const text = read(join(SKILL_DIR, doc));
    expect(
      /site-unified/.test(text) &&
        /standalone-lp/.test(text) &&
        /COPY-<slug>\.md/.test(text) &&
        /\.lh-work\/<slug>-spec\.html/.test(text) &&
        /\.lh-work\/spec-slices/.test(text) &&
        /\.lh-work\/after-slices/.test(text) &&
        /VERDICT: PASS/.test(text) &&
        evalRef.test(text),
      `${doc} documents site-unified/standalone-lp tiers, 4-role subpage pipeline (.lh-work/<slug>-spec.html before framework port), and Adversarial Evaluator gates`,
    );
  }

  for (const [doc, evalRef] of [
    ['references/framework-porting.md', /adversarial-evaluator\.md/],
    ['references/framework-porting.ja.md', /adversarial-evaluator\.ja\.md/],
  ]) {
    const text = read(join(SKILL_DIR, doc));
    expect(
      /DESIGN\.md/.test(text) &&
        /site-unified/.test(text) &&
        /standalone-lp/.test(text) &&
        /\.lh-work\/<slug>-spec\.html/.test(text) &&
        /VERDICT: PASS/.test(text) &&
        evalRef.test(text),
      `${doc} documents DESIGN.md Route Tier Contract (site-unified vs standalone-lp), .lh-work/<slug>-spec.html 1:1 port, and Adversarial Evaluator Gate 2`,
    );
  }

  for (const [doc, evalRef] of [
    ['SKILL.md', /references\/adversarial-evaluator\.md/],
    ['references/page-brief.md', /references\/adversarial-evaluator\.md/],
    ['references/page-brief.ja.md', /references\/adversarial-evaluator\.ja\.md/],
  ]) {
    const text = read(join(SKILL_DIR, doc));
    expect(
      evalRef.test(text) && /site-unified/.test(text) && /standalone-lp/.test(text) && /VERDICT: PASS/.test(text),
      `${doc} wires Role 4 Independent Adversarial Evaluator and site-unified/standalone-lp route tiers`,
    );
  }
}

// ---------------------------------------------------------------------------
section('# 15. Round 17: Hero <form>/CTA reassurance clutter, CYA implementation excuses & Role 2/4 isolation (Report #13)');
// ---------------------------------------------------------------------------
{
  expect(RULES.length === 34, 'RULES remains exact length 34 in Round 17');

  // 15a. HTML single-line reassurance / micro-trust bar under hero <form> or CTA -> FAIL hero-copy-and-assure-clutter
  const htmlHeroFormReassureRes = checkHtml(
    page({
      hero: `<section data-hero data-part="H03">
        <h1><span class="ib">外部公開面の</span><span class="ib">設定リスクを点検</span></h1>
        <form action="/diagnose">
          <label for="domain-in" class="sr-only">対象ドメイン</label>
          <input id="domain-in" name="domain" type="text" placeholder="example.jp">
          <button type="submit">診断する</button>
        </form>
        <div class="diag-meta-bar">
          <span id="diag-safety-note">登録不要・受動確認のみ・結果非保存</span> · <a href="#methodology">確認範囲と安全性</a>
        </div>
        <div data-ui-preview><p>TLS 1.3 / SPF / DMARC</p></div>
      </section>`,
      body: '<section data-part="C05"><h2>詳細レポートを相談する</h2><a class="btn" href="#top">相談する</a></section>',
    }),
  );
  expect(
    htmlHeroFormReassureRes.some(
      (f) =>
        f.rule === 'hero-copy-and-assure-clutter' &&
        f.severity === 'FAIL' &&
        /Reassurance\/disclaimer microcopy strip under hero form or CTA/.test(f.message),
    ),
    'HTML hero <form> followed by 1-line reassurance strip (登録不要・受動確認のみ・結果非保存 · 確認範囲と安全性) FAILs hero-copy-and-assure-clutter',
    report(htmlHeroFormReassureRes),
  );

  const htmlCleanHeroFormRes = checkHtml(
    page({
      hero: `<section data-hero data-part="H03">
        <h1><span class="ib">外部公開面の</span><span class="ib">設定リスクを点検</span></h1>
        <form action="/diagnose">
          <label for="domain-clean" class="sr-only">対象ドメイン</label>
          <input id="domain-clean" name="domain" type="text" placeholder="example.jp">
          <button type="submit">診断する</button>
        </form>
        <div data-ui-preview><p>TLS 1.3 / SPF / DMARC</p></div>
      </section>`,
      body: '<section data-part="C05"><h2>詳細レポートを相談する</h2><a class="btn" href="#top">相談する</a></section>',
    }),
  );
  expect(
    summarize(htmlCleanHeroFormRes).fail === 0 && summarize(htmlCleanHeroFormRes).warn === 0,
    'HTML hero <form> with clean empty air beneath it PASSes with FAIL 0 / WARN 0',
    report(htmlCleanHeroFormRes),
  );

  // 15b. TSX single-line reassurance bar (literal text AND i18n-wrapped diag-safety-note / hero.safetyNote) -> FAIL hero-copy-and-assure-clutter
  const tsxI18nReassureRes = checkComponent(
    `export function DiagnosisHero({ t, styles }: any) {
       return (
         <section data-hero data-part="H03">
           <h1>{t('hero.title')}</h1>
           <form>
             <input name="domain" aria-describedby="diag-err" />
             <button type="submit">{t('hero.submit')}</button>
           </form>
           <div className={styles.diagMetaBar}>
             <span id="diag-safety-note">{t('hero.safetyNote')}</span> · <a href="#methodology">{t('hero.safetyLink')}</a>
           </div>
         </section>
       );
     }`,
    { filePath: 'diagnosis-client.tsx' },
  );
  expect(
    tsxI18nReassureRes.some(
      (f) =>
        f.rule === 'hero-copy-and-assure-clutter' &&
        f.severity === 'FAIL' &&
        /Reassurance\/safety microcopy bar placed right under the hero form\/CTA/.test(f.message),
    ),
    'TSX i18n reassurance bar (<span id="diag-safety-note">{t("hero.safetyNote")}</span> · <a href="#methodology">) after <form> FAILs hero-copy-and-assure-clutter',
    report(tsxI18nReassureRes),
  );

  const tsxLiteralReassureRes = checkComponent(
    `export function LiteralReassureHero() {
       return (
         <section data-hero>
           <h1>公開設定を点検</h1>
           <form>
             <input name="domain" />
             <button type="submit">診断する</button>
           </form>
           <p>登録不要・受動確認のみ・結果非保存</p>
         </section>
       );
     }`,
    { filePath: 'LiteralReassureHero.tsx' },
  );
  expect(
    tsxLiteralReassureRes.some((f) => f.rule === 'hero-copy-and-assure-clutter' && f.severity === 'FAIL'),
    'TSX literal reassurance line beneath hero <form> FAILs hero-copy-and-assure-clutter',
    report(tsxLiteralReassureRes),
  );

  const tsxCleanFormHeroRes = checkComponent(
    `export function CleanDiagnosisHero({ t, err }: any) {
       return (
         <section data-hero data-part="H03">
           <h1>{t('hero.title')}</h1>
           <form>
             <input name="domain" />
             <button type="submit">{t('hero.submit')}</button>
           </form>
           {err ? <p role="alert">{err}</p> : null}
         </section>
       );
     }`,
    { filePath: 'CleanDiagnosisHero.tsx' },
  );
  expect(
    summarize(tsxCleanFormHeroRes).fail === 0 && summarize(tsxCleanFormHeroRes).warn === 0,
    'TSX hero <form> with clean empty air (and optional role="alert" validation state) PASSes with FAIL 0 / WARN 0',
    report(tsxCleanFormHeroRes),
  );

  // 15c. Defensive CYA implementation-excuse prose -> FAIL section-footnote-disclaimer (with /privacy exemption)
  const htmlCyaRateLimitRes = checkHtml(
    page({
      body: `<section data-part="S06">
        <h2>確認方式</h2>
        <details>
          <summary>通信範囲</summary>
          <p>DNS照会、TLS接続、決められたパスへのGETで確認します。回数制限のため、接続元IPに基づく識別子、対象ドメイン、アクセス時刻をインスタンスのメモリ内で管理します。</p>
        </details>
      </section>`,
    }),
  );
  expect(
    htmlCyaRateLimitRes.some(
      (f) =>
        f.rule === 'section-footnote-disclaimer' &&
        f.severity === 'FAIL' &&
        /Defensive CYA implementation disclaimer in LP prose/.test(f.message),
    ),
    'HTML LP with backend CYA implementation excuse (回数制限のため、接続元IPに基づく識別子…メモリ内で管理 / DNS照会、TLS接続、決められたパスへのGET) FAILs section-footnote-disclaimer',
    report(htmlCyaRateLimitRes),
  );

  const tsxCyaExcuseRes = checkComponent(
    `export function MethodologySection() {
       return (
         <section id="methodology">
           <h2>Methodology</h2>
           <p>回数制限のため、接続元IPに基づく識別子、対象ドメイン、アクセス時刻をインスタンスのメモリ内で管理します。</p>
           <p>For rate-limiting, an identifier derived from the source IP is kept in instance memory.</p>
         </section>
       );
     }`,
    { filePath: 'MethodologySection.tsx' },
  );
  expect(
    tsxCyaExcuseRes.filter((f) => f.rule === 'section-footnote-disclaimer' && f.severity === 'FAIL').length >= 2,
    'TSX LP with Japanese and English rate-limit memory-map CYA excuses FAILs section-footnote-disclaimer',
    report(tsxCyaExcuseRes),
  );

  const htmlPrivacyExemptRes = checkHtml(
    page({
      hero: `<section data-hero data-part="H03">
        <h1><span class="ib">プライバシー</span><span class="ib">ポリシー</span></h1>
        <div data-ui-preview><p>改定日 2026-12-01</p></div>
      </section>`,
      body: `<section data-part="S06">
        <h2>ログの取り扱い</h2>
        <details>
          <summary>診断機能の通信ログ</summary>
          <p>回数制限のため、接続元IPに基づく識別子、対象ドメイン、アクセス時刻をインスタンスのメモリ内で管理します。</p>
        </details>
      </section>`,
    }),
  );
  const tsxPrivacyExemptRes = checkComponent(
    `export default function PrivacyPolicyPage() {
       return (
         <main>
           <h1>プライバシーポリシー</h1>
           <p>回数制限のため、接続元IPに基づく識別子、対象ドメイン、アクセス時刻をインスタンスのメモリ内で管理します。</p>
         </main>
       );
     }`,
    { filePath: 'app/privacy/page.tsx' },
  );
  expect(
    !htmlPrivacyExemptRes.some((f) => f.rule === 'section-footnote-disclaimer') &&
      summarize(tsxPrivacyExemptRes).fail === 0,
    'Privacy Policy page (<h1>プライバシーポリシー</h1> / app/privacy/page.tsx) is exempt from CYA section-footnote-disclaimer',
    `HTML: ${report(htmlPrivacyExemptRes)}\nTSX: ${report(tsxPrivacyExemptRes)}`,
  );

  // 15d. render-check.mjs catches rendered reassurance microcopy below a hero <form> and spares showcases 01..09
  const pwProbe15 = spawnSync(
    process.execPath,
    ['-e', `import(${JSON.stringify(join(REFS, 'scripts/playwright-loader.mjs'))}).then(m => m.loadChromium()).then(() => process.exit(0)).catch(() => process.exit(3))`],
    { encoding: 'utf8' },
  );
  if (pwProbe15.status !== 0) {
    skip('render-hero-reassurance-clutter browser check (Playwright not installed on this runner)');
  } else {
    const { renderCheck } = await import(RENDER_SCRIPT);
    const r17Dir = mkdtempSync(join(tmpdir(), 'lh-r17-'));
    try {
      const reassureHtmlPath = join(r17Dir, 'hero-reassure.html');
      writeFileSync(
        reassureHtmlPath,
        `<!doctype html>
        <html lang="ja">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <meta name="lh-hashtags" content="${OK_TAGS}">
          <style>
            /* TOKENS:BEGIN jp-saas-crisp */
            :root { --lp-bg: #FFFFFF; --lp-ink: #151B3C; --lp-border: #E5E7EB; --brand-accent: #0B5FFF; --lp-font-display: sans-serif; --lp-font-sans: sans-serif; --lp-font-mono: monospace; }
            /* TOKENS:END */
            body { margin: 0; background: var(--lp-bg); color: var(--lp-ink); font-family: var(--lp-font-sans); }
            a:focus-visible, button:focus-visible, input:focus-visible { outline: 2px solid var(--brand-accent); }
            .hero { padding: 72px 48px; }
            form { display: flex; gap: 12px; max-width: 520px; margin-top: 24px; }
            input { flex: 1; min-height: 48px; padding: 0 14px; border: 1px solid var(--lp-border); }
            button { min-height: 48px; padding: 0 24px; background: var(--lp-ink); color: var(--lp-bg); border: 0; }
            .meta { margin-top: 12px; font-size: 13px; }
          </style>
        </head>
        <body>
          <header data-part="C06"><a href="#top">ZenDiag</a></header>
          <main id="top">
            <section class="hero" data-hero data-part="H03">
              <h1>公開設定の診断</h1>
              <form action="#methodology">
                <input type="text" name="domain" aria-label="対象ドメイン" value="example.jp">
                <button type="submit">診断する</button>
              </form>
              <div class="meta"><span>登録不要・受動確認のみ・結果非保存</span> · <a href="#methodology">確認範囲と安全性</a></div>
            </section>
            <section id="methodology" data-part="C05" style="padding:48px">
              <h2>個別診断を相談する</h2>
              <a href="#top" style="display:inline-flex;align-items:center;min-height:48px;padding:0 20px;border:1px solid var(--lp-ink)">相談する</a>
            </section>
          </main>
          <footer data-part="C06"><small>© 2027 ZenDiag</small></footer>
        </body>
        </html>`,
      );
      const r17Render = await renderCheck(reassureHtmlPath);
      expect(
        r17Render.findings.some(
          (f) =>
            f.rule === 'render-hero-reassurance-clutter' &&
            f.severity === 'FAIL' &&
            /sits beneath the hero form\/CTA/.test(f.message),
        ),
        'render-check.mjs FAILs render-hero-reassurance-clutter when reassurance microcopy sits beneath a hero <form>',
        JSON.stringify(r17Render.findings, null, 2),
      );
    } finally {
      rmSync(r17Dir, { recursive: true, force: true });
    }
  }

  // 15e. Documentation & 16-Point Rubric checks (R16-cya-and-coined-copy, backend reviewer non-overlap, copywriting-check.mjs Gate 1)
  for (const doc of ['references/adversarial-evaluator.md', 'references/adversarial-evaluator.ja.md']) {
    const text = read(join(SKILL_DIR, doc));
    expect(
      text.includes('`R16-cya-and-coined-copy`') &&
        /copywriting-check\.mjs/.test(text) &&
        /COPY-<slug>\.md/.test(text) &&
        /safe-fetch\.ts/.test(text) &&
        /UpGuard WebScan/.test(text),
      `${doc} documents R16-cya-and-coined-copy, backend-reviewer non-overlap, copywriting-check.mjs Gate 1 requirement, and empty air under hero forms`,
    );
  }
  for (const doc of ['SKILL.md', 'references/unslop-audit.md', 'references/unslop-audit.ja.md']) {
    const text = read(join(SKILL_DIR, doc));
    expect(
      /copywriting-check\.mjs/.test(text) && /COPY-<slug>\.md/.test(text) && /\/privacy/.test(text),
      `${doc} enforces Role 2 COPY-<slug>.md + copywriting-check.mjs before Role 3 HTML and routes legal data-handling caveats to /privacy`,
    );
  }
}

console.log(`\nNODE_RESULT ${passed} ${failed} ${skipped}`);
