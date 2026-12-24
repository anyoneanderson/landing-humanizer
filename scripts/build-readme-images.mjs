#!/usr/bin/env node
// build-readme-images.mjs
// Renders the README showcase images into docs/images/ with headless Chrome at 2x:
//
//   hero-before-after.png   1440x780  typical AI-generated LP slop vs 02-tech-split-architecture
//   tokens-showcase.png     1440x860  01-saas-kiroku under 4 token sets (2x2)
//   showcases-showcase.png  1440x860  showcases 01, 04, 06 and 09 (2x2)
//
// Each panel is a token-swapped copy of a showcase with overlay/demo controls hidden,
// served over a temporary loopback HTTP server so ../assets/*, ../videos/*, and Google Fonts
// resolve cleanly without broken images, then framed and captured with Chrome --screenshot.
//
// Usage: node scripts/build-readme-images.mjs [--chrome <path>]
// Environment: CHROME_BIN overrides the Chrome executable.

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tokenInfo } from './build-pages.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REFS = join(REPO_ROOT, 'skills/landing-humanizer/references');
const OUT_DIR = join(REPO_ROOT, 'docs/images');
const chromeArg = process.argv.indexOf('--chrome');
const CHROME = chromeArg > -1 ? process.argv[chromeArg + 1]
  : process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const PAGE_W = 1440;

const EXTRA_FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Noto+Sans+JP:wght@400;500;700;800&family=Noto+Serif+JP:wght@500;600&family=Plus+Jakarta+Sans:wght@500;700;800&family=Shippori+Mincho:wght@500;600&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">`;

const HIDE_DEMO = `<style id="capture-hide">
  #catalog-overlay-host, #demo-controls, [data-demo-controls], #preview-catalog-host { display: none !important; }
  .reveal, .reveal-photo, [data-reveal] { opacity: 1 !important; transform: none !important; transition: none !important; }
  .v14-frame--wide { clip-path: none !important; }
  html, body { scrollbar-width: none; }
  ::-webkit-scrollbar { display: none; }
</style>`;

const FRAME_CSS = `
  * { box-sizing: border-box; }
  html, body { margin: 0; }
  body {
    width: var(--w); height: var(--h); overflow: hidden; padding: 20px;
    background: #E9ECF1; color: #1F2937;
    font: 500 14px/1.4 "Inter", "Noto Sans JP", -apple-system, "Hiragino Sans", sans-serif;
  }
  .grid { display: grid; gap: 16px; height: 100%; }
  .cell { display: flex; flex-direction: column; gap: 8px; min-height: 0; }
  .label { display: flex; align-items: baseline; gap: 10px; height: 20px; white-space: nowrap; overflow: hidden; }
  .label b { font-weight: 600; color: #111827; }
  .label span { color: #6B7280; font-weight: 400; overflow: hidden; text-overflow: ellipsis; }
  .label .tag { font: 600 12px/1 ui-monospace, "SF Mono", Menlo, monospace; padding: 4px 7px; border-radius: 4px; flex: none; }
  .tag--before { background: #FEE2E2; color: #991B1B; }
  .tag--after { background: #DBEAFE; color: #1E40AF; }
  .tag--code { background: #E0E7FF; color: #1E3A8A; }
  .viewport { position: relative; flex: 1; min-height: 0; overflow: hidden; border: 1px solid #CBD2DC; border-radius: 8px; background: #fff; }
  .viewport iframe { position: absolute; top: 0; left: 0; border: 0; transform-origin: 0 0; }
`;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
};

function sh(cmd, args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) reject(new Error(`${cmd} exited ${code}\n${stderr}`));
      else resolvePromise();
    });
  });
}

// Writes a token-swapped, capture-ready copy of a showcase under work/pages/ and returns its URL path.
function preparePage(work, showcase, token, { heroVhPx = 0, transform = (h) => h } = {}) {
  let html = readFileSync(join(REFS, 'showcases', showcase), 'utf8');
  const begin = html.indexOf('/* TOKENS:BEGIN');
  const endMarker = '/* TOKENS:END */';
  const end = html.indexOf(endMarker, begin);
  if (begin < 0 || end < 0) throw new Error(`${showcase} has no TOKENS region`);
  const replacement = `/* TOKENS:BEGIN ${token} */\n${tokenInfo(token).root}\n/* TOKENS:END */`;
  html = html.slice(0, begin) + replacement + html.slice(end + endMarker.length);
  html = html.replace(/\bloading=["']lazy["']/gi, 'loading="eager"');
  if (heroVhPx > 0) {
    html = html.replace(/\b100(?:s|d)?vh\b/g, `${heroVhPx}px`);
  }
  html = transform(html).replace(/<\/head>/i, `${EXTRA_FONTS}\n${HIDE_DEMO}\n</head>`);
  const name = `${showcase.replace(/\.html$/, '')}--${token}${heroVhPx ? `--vh${heroVhPx}` : ''}.html`;
  mkdirSync(join(work, 'pages'), { recursive: true });
  writeFileSync(join(work, 'pages', name), html);
  return `/pages/${name}`;
}

const panel = ({ src, tag, tagClass = 'tag--code', title, note = '', pageW = PAGE_W }) => `
  <div class="cell" data-src="${src}" data-page-w="${pageW}">
    <div class="label">${tag ? `<span class="tag ${tagClass}">${tag}</span>` : ''}<b>${title}</b>${note ? `<span>${note}</span>` : ''}</div>
    <div class="viewport"><iframe src="${src}" scrolling="no" loading="eager"></iframe></div>
  </div>`;

function compositeHtml({ width, height, columns, rows, panels, template }) {
  const sizeScript = `
    for (const vp of document.querySelectorAll('.viewport')) {
      const f = vp.querySelector('iframe');
      const w = Number(vp.parentElement.dataset.pageW);
      const s = vp.clientWidth / w;
      f.style.width = w + 'px';
      f.style.height = Math.ceil(vp.clientHeight / s) + 'px';
      f.style.transform = 'scale(' + s + ')';
    }`;
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Noto+Sans+JP:wght@400;500;600&display=swap" rel="stylesheet">
<style>:root { --w: ${width}px; --h: ${height}px; } ${FRAME_CSS}
  .grid { grid-template-columns: ${template || `repeat(${columns}, minmax(0, 1fr))`}; grid-template-rows: repeat(${rows}, minmax(0, 1fr)); }
</style></head>
<body><div class="grid">${panels.map(panel).join('')}</div>
<script>${sizeScript}</script>
</body></html>`;
}

async function capture(work, baseUrl, name, html, width, height) {
  writeFileSync(join(work, `${name}.html`), html);
  const out = join(OUT_DIR, `${name}.png`);
  await sh(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--force-device-scale-factor=2',
    `--user-data-dir=${join(work, `chrome-profile-${name}`)}`,
    `--window-size=${width},${height}`, '--virtual-time-budget=3500',
    `--screenshot=${out}`, `${baseUrl}/${name}.html`,
  ]);
  if (!existsSync(out)) throw new Error(`Chrome did not write ${out}`);
  const size = statSync(out).size;
  console.log(`wrote ${out.replace(REPO_ROOT + '/', '')} (${Math.round(size / 1024)} KB)`);
  return size;
}

// Synthetic "Before" landing page displaying every classic AI LP slop pattern the checker blocks:
// neon purple/indigo gradient hero, ✨ eyebrow badge, gradient-text slogan with awkward mid-word
// Japanese line wraps, restating 2-sentence <p> subtitle, dual equal-weight buttons with trailing →,
// ✓ reassurance clutter, 4-cell ruled KPI stamp with ungrounded hype figures, and a 3-column
// symmetric emoji-in-circle card grid with thick border-left: 4px solid #8B5CF6 stripes.
const SLOP_HTML = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><title>NextGen ArchAI — 次世代AI基幹システム刷新プラットフォーム</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;800&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #F8F7FF; color: #1E1B4B; font-family: "Noto Sans JP", sans-serif; }
  header {
    height: 68px; padding: 0 48px; display: flex; align-items: center; justify-content: space-between;
    background: rgba(49, 46, 129, 0.96); color: #fff; border-bottom: 1px solid rgba(167, 139, 250, 0.3);
  }
  .brand { font-weight: 800; font-size: 20px; display: flex; align-items: center; gap: 8px; }
  nav { display: flex; gap: 28px; font-size: 14px; color: #DDD6FE; font-weight: 600; }
  .nav-cta { padding: 10px 20px; border-radius: 999px; background: linear-gradient(90deg, #8B5CF6, #EC4899); color: #fff; font-weight: 700; font-size: 13px; text-decoration: none; box-shadow: 0 0 18px rgba(236, 72, 153, 0.55); }
  .hero {
    padding: 64px 56px 56px; text-align: center; color: #fff;
    background: radial-gradient(circle at 80% 15%, rgba(236, 72, 153, 0.36), transparent 42%),
                linear-gradient(135deg, #312E81 0%, #5B21B6 52%, #7C3AED 100%);
  }
  .eyebrow {
    display: inline-block; padding: 7px 18px; border-radius: 999px;
    background: rgba(255, 255, 255, 0.14); border: 1px solid rgba(196, 181, 253, 0.5);
    color: #F5D0FE; font-size: 13px; font-weight: 800; letter-spacing: 0.08em;
    box-shadow: 0 0 22px rgba(167, 139, 250, 0.45);
  }
  h1 {
    margin: 22px auto 16px; max-width: 730px; font-size: 46px; line-height: 1.28; font-weight: 800;
    word-break: break-all;
  }
  h1 .grad {
    background: linear-gradient(90deg, #F9A8D4 0%, #C4B5FD 50%, #67E8F9 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
  }
  .hero-sub {
    max-width: 720px; margin: 0 auto 30px; font-size: 16px; line-height: 1.8; color: #E0E7FF;
    word-break: break-all;
  }
  .btns { display: flex; justify-content: center; gap: 18px; }
  .btn {
    display: inline-flex; align-items: center; justify-content: center; height: 54px; padding: 0 30px;
    border-radius: 999px; font-weight: 800; font-size: 16px; text-decoration: none;
  }
  .btn-p { background: linear-gradient(90deg, #8B5CF6, #EC4899); color: #fff; box-shadow: 0 10px 28px rgba(236, 72, 153, 0.48); }
  .btn-s { background: rgba(255, 255, 255, 0.14); color: #fff; border: 2px solid rgba(255, 255, 255, 0.55); }
  .perks { margin: 22px 0 0; padding: 0; list-style: none; display: flex; justify-content: center; gap: 26px; font-size: 13px; color: #DDD6FE; font-weight: 700; }
  .kpi-strip {
    display: grid; grid-template-columns: repeat(4, 1fr); background: #fff;
    border-bottom: 1px solid #E5E7EB; box-shadow: 0 8px 24px rgba(124, 58, 237, 0.08);
  }
  .kpi-strip > div { padding: 22px 16px; text-align: center; border-left: 1px solid #EDE9FE; }
  .kpi-strip > div:first-child { border-left: 0; }
  .kpi-v { font-size: 30px; font-weight: 800; background: linear-gradient(90deg, #6D28D9, #DB2777); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .kpi-k { font-size: 12px; color: #6B7280; font-weight: 700; margin-top: 4px; }
  .features { padding: 54px 56px 64px; max-width: 1280px; margin: 0 auto; text-align: center; }
  .sec-badge { display: inline-block; padding: 5px 14px; border-radius: 999px; background: #EDE9FE; color: #6D28D9; font-size: 12px; font-weight: 800; letter-spacing: 0.08em; }
  .features h2 { margin: 12px 0 10px; font-size: 32px; font-weight: 800; color: #1E1B4B; }
  .sec-lead { max-width: 660px; margin: 0 auto 36px; font-size: 15px; line-height: 1.75; color: #6B7280; word-break: break-all; }
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; text-align: left; }
  .card {
    background: #fff; border: 1px solid #E5E7EB; border-left: 4px solid #8B5CF6;
    border-radius: 18px; padding: 26px 24px;
    box-shadow: 0 14px 34px rgba(124, 58, 237, 0.12);
  }
  .icon-ring {
    width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center;
    background: linear-gradient(135deg, #EDE9FE, #FCE7F3); font-size: 24px; margin-bottom: 16px;
  }
  .card h3 { margin: 0 0 10px; font-size: 19px; font-weight: 800; color: #1E1B4B; word-break: break-all; }
  .card p { margin: 0 0 16px; font-size: 14px; line-height: 1.75; color: #6B7280; word-break: break-all; }
  .more { color: #7C3AED; font-size: 14px; font-weight: 800; text-decoration: none; }
</style></head>
<body>
  <header>
    <div class="brand">✨ NextGen ArchAI</div>
    <nav><span>特徴</span><span>導入実績</span><span>料金プラン</span><span>よくある質問</span></nav>
    <a class="nav-cta" href="#">無料相談はこちら →</a>
  </header>
  <section class="hero">
    <span class="eyebrow">✨ NEXT-GEN AI TRANSFORMATION</span>
    <h1>次世代AIとクラウドの力で、<span class="grad">企業の基幹システム刷新</span>を圧倒的に加速します</h1>
    <p class="hero-sub">レガシーシステムからの脱却をAIがトータルサポートします。複雑なAPI連携やマイクロサービス移行もワンストップで実現し、ビジネスの成長を最大化します。</p>
    <div class="btns">
      <a class="btn btn-p" href="#">無料トライアルを始める →</a>
      <a class="btn btn-s" href="#">サービス資料を見る →</a>
    </div>
    <ul class="perks"><li>✓ クレジットカード登録不要</li><li>✓ 最短3分で即日スタート</li><li>✓ 業界シェア No.1 の実績</li></ul>
  </section>
  <div class="kpi-strip">
    <div><div class="kpi-v">10,000社+</div><div class="kpi-k">累計導入企業数</div></div>
    <div><div class="kpi-v">99.9%</div><div class="kpi-k">お客様満足度</div></div>
    <div><div class="kpi-v">85%削減</div><div class="kpi-k">システム移行工数</div></div>
    <div><div class="kpi-v">24/365</div><div class="kpi-k">専任AIサポート体制</div></div>
  </div>
  <section class="features">
    <span class="sec-badge">🚀 WHY CHOOSE US</span>
    <h2>選ばれる3つの理由</h2>
    <p class="sec-lead">当社のプラットフォームが多くのお客様に選ばれている3つのポイントをご紹介します。あらゆる業界のDX推進を強力にバックアップいたします。</p>
    <div class="cards">
      <article class="card">
        <div class="icon-ring">⚡</div>
        <h3>圧倒的なスピードで基幹移行を実現</h3>
        <p>独自のAIエンジンが既存コードを自動解析し、従来比85%以上の圧倒的な工数削減とシームレスなクラウド移行を実現します。</p>
        <a class="more" href="#">詳しく見る →</a>
      </article>
      <article class="card">
        <div class="icon-ring">🔒</div>
        <h3>エンタープライズ級の万全なセキュリティ</h3>
        <p>金融機関レベルの高度な暗号化とゼロトラスト設計を採用しています。大切な基幹データを24時間365日体制で安全に保護します。</p>
        <a class="more" href="#">詳しく見る →</a>
      </article>
      <article class="card">
        <div class="icon-ring">🤝</div>
        <h3>専任コンサルタントの伴走型サポート</h3>
        <p>導入前の要件定義から運用定着まで、経験豊富なスペシャリストが一貫して寄り添い、貴社のビジネス変革を成功へと導きます。</p>
        <a class="more" href="#">詳しく見る →</a>
      </article>
    </div>
  </section>
</body></html>`;

function resolveStatic(work, pathname) {
  const clean = normalize(decodeURIComponent(pathname));
  if (clean.startsWith('/assets/')) {
    const p = resolve(REFS, '.' + clean);
    return p.startsWith(join(REFS, 'assets')) ? p : '';
  }
  if (clean.startsWith('/videos/')) {
    const p = resolve(REFS, '.' + clean);
    return p.startsWith(join(REFS, 'videos')) ? p : '';
  }
  const p = resolve(work, '.' + clean);
  return p.startsWith(work) ? p : '';
}

async function main() {
  if (!existsSync(CHROME)) {
    console.error(`Chrome not found: ${CHROME}\nPass --chrome <path> or set CHROME_BIN.`);
    process.exit(2);
  }
  mkdirSync(OUT_DIR, { recursive: true });
  const work = mkdtempSync(join(tmpdir(), 'lh-readme-images-'));
  mkdirSync(join(work, 'pages'), { recursive: true });

  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const target = resolveStatic(work, url.pathname);
    if (!target || !existsSync(target) || !statSync(target).isFile()) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { 'content-type': MIME[extname(target).toLowerCase()] || 'application/octet-stream' });
    res.end(readFileSync(target));
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  let total = 0;
  try {
    // 1. Hero: before and after for a Japanese B2B core-system modernization landing page.
    writeFileSync(join(work, 'pages/before-slop.html'), SLOP_HTML);
    const after = preparePage(work, '02-tech-split-architecture.html', 'linear-obsidian', { heroVhPx: 700 });
    total += await capture(work, baseUrl, 'hero-before-after', compositeHtml({
      width: 1440, height: 780, columns: 2, rows: 1,
      panels: [
        { src: '/pages/before-slop.html', tag: 'Before', tagClass: 'tag--before', title: 'Typical AI-Generated Slop', note: 'purple gradient · eyebrow sandwich · 3-card stripe grid', pageW: 1440 },
        { src: after, tag: 'After', tagClass: 'tag--after', title: 'landing-humanizer', note: '02-tech-split-architecture · linear-obsidian', pageW: 1440 },
      ],
    }), 1440, 780);

    // 2. One showcase rendered across four contrasting measured --lp-* token sets.
    const tokens = [
      ['jp-saas-crisp', 'Crisp White & Vivid Blue'],
      ['linear-obsidian', 'Obsidian Dark & 1px Hairlines'],
      ['architect-mono', '0px Monochrome Grid'],
      ['editorial-mincho', 'Warm Paper & Mincho Serif'],
    ];
    total += await capture(work, baseUrl, 'tokens-showcase', compositeHtml({
      width: 1440, height: 860, columns: 2, rows: 2,
      panels: tokens.map(([key, note]) => ({
        src: preparePage(work, '01-saas-kiroku.html', key),
        tag: key,
        title: note,
        note: '01-saas-kiroku',
        pageW: 1440,
      })),
    }), 1440, 860);

    // 3. Four contrasting complete showcases.
    const showcases = [
      ['01-saas-kiroku.html', 'jp-saas-crisp', '01', 'B2B SaaS LP', 'arch portrait · live record card · offline sync'],
      ['04-craft-vertical-editorial.html', 'editorial-mincho', '04', 'Craft vertical editorial', 'full-bleed pour · vertical Mincho · craft seal'],
      ['06-conference-event.html', 'architect-mono', '06', 'Monochrome conference', 'venue bar · 5-column timetable · early-bird tiers'],
      ['09-luxury-editorial-showcase.html', 'architect-mono', '09', 'Editorial photo Bento', 'frosted header · 1px sharp Bento · spine bleeds'],
    ];
    total += await capture(work, baseUrl, 'showcases-showcase', compositeHtml({
      width: 1440, height: 860, columns: 2, rows: 2,
      panels: showcases.map(([file, token, code, title, note]) => ({
        src: preparePage(work, file, token),
        tag: code,
        title,
        note,
        pageW: 1440,
      })),
    }), 1440, 860);
  } finally {
    server.close();
    rmSync(work, { recursive: true, force: true });
  }
  console.log(`total ${Math.round(total / 1024)} KB`);
}

main();
