#!/usr/bin/env node
// build-pages.mjs
// Builds the static GitHub Pages catalog of landing-humanizer into _site/.
//
//   _site/index.html            catalog top: the 101 spatial, visual and choreography parts grouped
//                               by their 8 categories, then the 9 complete showcases; 5-axis hashtag
//                               filter (multi-select) and 10-token switcher
//   _site/catalog-overlay.js    compact bar in a Shadow DOM on every page: back to the catalog,
//                               token switcher (?token=), previous / next page, part jump list;
//                               #H01 scrolls to [data-part="H01"]
//   _site/parts/*.html          the 8 parts catalogs, unchanged except for the injected overlay
//   _site/showcases/*.html      the 9 showcases, same injection
//   _site/assets/*              copied from references/assets/ so ../assets/<name> keeps working
//   _site/videos/*              copied from references/videos/ so ../videos/<name> keeps working
//   _site/thumbs/*              copied from references/thumbs/ for top-page preview cards
//   _site/trials/*.html         optional model-comparison trials: every *.html in the trials directory
//                               (and its assets/ folder) copied as is, with only a small "back to the
//                               catalog" link injected; the top page then opens with a section that pairs
//                               trials/NN-*.html with showcases/NN-*.html. Trials are built only when
//                               --trials <dir> or LH_TRIALS_DIR names a directory; with neither, the
//                               build outputs the single catalog. --no-trials overrides both. When the
//                               directory is missing or holds no *.html, the section is left out.
//
// Pages listed in catalog.json but not present yet are shown as "not merged yet" on the
// top page and skipped, so the build never fails on a partial checkout; rerun it after
// the pages land. All links are relative, so the site works under a project subpath.
//
// Usage: node scripts/build-pages.mjs [--out <dir>] [--trials <dir> | --no-trials]
// Uses Node.js standard modules only.

import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REFS = join(REPO_ROOT, 'skills/landing-humanizer/references');
const outArg = process.argv.indexOf('--out');
const OUT = resolve(REPO_ROOT, outArg > -1 ? process.argv[outArg + 1] : '_site');
const trialsArg = process.argv.indexOf('--trials');
const trialsSource = trialsArg > -1 ? process.argv[trialsArg + 1] : process.env.LH_TRIALS_DIR;
const TRIALS_DIR = process.argv.includes('--no-trials') || !trialsSource ? '' : resolve(REPO_ROOT, trialsSource);

const catalog = JSON.parse(readFileSync(join(REFS, 'catalog.json'), 'utf8'));

// Returns the TOKENS region of a token file (markers included) and a few colors for swatches.
export function tokenInfo(id) {
  const css = readFileSync(join(REFS, 'tokens', `${id}.css`), 'utf8');
  const m = /\/\* TOKENS:BEGIN [\w-]+ \*\/[\s\S]*?\/\* TOKENS:END \*\//.exec(css);
  if (!m) throw new Error(`tokens/${id}.css has no TOKENS region`);
  const root = /:root\s*\{[\s\S]*?\}/.exec(m[0].replace(/\/\*[\s\S]*?\*\//g, ''))[0];
  const get = (name) => (new RegExp(`${name}\\s*:\\s*([^;]+);`).exec(root) || [])[1]?.trim();
  return { root, bg: get('--lp-bg'), ink: get('--lp-ink'), accent: get('--brand-accent'), alt: get('--lp-bg-alt') };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function pageList() {
  const pages = [];
  for (const g of catalog.partFiles) {
    pages.push({ path: g.file, code: `${g.parts[0]}–${g.parts[g.parts.length - 1]}`, label: g.ja, kind: 'parts', parts: g.parts, present: existsSync(join(REFS, g.file)) });
  }
  for (const s of catalog.showcases) {
    pages.push({ path: s.file, code: s.id, label: s.ja, kind: 'showcase', parts: s.parts, present: existsSync(join(REFS, s.file)) });
  }
  return pages;
}

const unesc = (s) => String(s).replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[e]));

// Lists the comparison trials: top-level *.html files of TRIALS_DIR, numbered by a leading "NN-".
// Any read error drops the file instead of failing the build.
function trialList() {
  if (!TRIALS_DIR || !existsSync(TRIALS_DIR)) return [];
  let files = [];
  try {
    files = readdirSync(TRIALS_DIR).filter((f) => /\.html?$/i.test(f) && !f.startsWith('.') && statSync(join(TRIALS_DIR, f)).isFile()).sort();
  } catch (_) {
    return [];
  }
  const trials = [];
  for (const file of files) {
    let html = '';
    try { html = readFileSync(join(TRIALS_DIR, file), 'utf8'); } catch (_) { continue; }
    const title = unesc((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] || '').replace(/<[^>]*>/g, '').trim()) || file;
    trials.push({ file, html, title, num: /^(\d{2})[-_]/.exec(file)?.[1] || '' });
  }
  return trials;
}

// The only change made to a trial page: a fixed "back to the catalog" link in its own Shadow DOM.
// It goes before the closing </body> (or </html>) only when nothing but whitespace or comments
// follows that tag, so a "</body>" inside a script string is never touched; otherwise it is appended.
const TRIAL_BAR = `<script data-catalog-trial-bar>(function(){try{var mount=function(){if(document.getElementById("catalog-trial-host"))return;var host=document.createElement("div");host.id="catalog-trial-host";host.setAttribute("data-demo-controls","1");var root=host.attachShadow({mode:"open"});root.innerHTML='<style>:host{all:initial}a{position:fixed;left:12px;bottom:12px;z-index:2147483000;display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border:1px solid #334155;border-radius:999px;background:rgba(15,23,42,.92);color:#e2e8f0;font:500 12px/1 -apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif;text-decoration:none;box-shadow:0 6px 20px rgba(15,23,42,.3)}a:hover{background:#1e293b;color:#fff}a:focus-visible{outline:2px solid #93c5fd;outline-offset:2px}svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}</style><a href="../index.html#trials" title="カタログの一覧に戻る"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>比較試作・カタログへ</a>';(document.body||document.documentElement).appendChild(host)};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount()}catch(e){}})();</script>`;

export function injectTrial(html) {
  const lastIndex = (re) => {
    let last = -1;
    for (const m of html.matchAll(re)) last = m.index;
    return last;
  };
  const tails = [
    [/<\/body\s*>/gi, /^(?:\s|<!--[\s\S]*?-->|<\/body\s*>|<\/html\s*>)*$/i],
    [/<\/html\s*>/gi, /^(?:\s|<!--[\s\S]*?-->|<\/html\s*>)*$/i],
  ];
  for (const [tag, rest] of tails) {
    const i = lastIndex(tag);
    if (i > -1 && rest.test(html.slice(i))) return `${html.slice(0, i)}${TRIAL_BAR}\n${html.slice(i)}`;
  }
  return `${html}\n${TRIAL_BAR}\n`;
}

// Top-page section that pairs each trial with the showcase of the same number (01-03 always listed).
function trialsSection(trials, pages) {
  if (!trials.length) return '';
  const showcaseOf = new Map(catalog.showcases.map((c) => [c.id, c]));
  const present = new Set(pages.filter((p) => p.present).map((p) => p.path));
  const nums = [...new Set(['01', '02', '03', ...trials.map((t) => t.num).filter(Boolean)])].sort();
  const rows = [
    ...nums.map((n) => ({ num: n, trials: trials.filter((t) => t.num === n), showcase: showcaseOf.get(n) })),
    ...(trials.some((t) => !t.num) ? [{ num: '', trials: trials.filter((t) => !t.num), showcase: null }] : []),
  ];
  const cards = rows.map((r) => {
    const trialLinks = r.trials.length
      ? r.trials.map((t) => `<a class="pair-link" href="trials/${esc(encodeURIComponent(t.file))}"><span class="pair-who">GPT-6.3-Astra 試作</span><span class="pair-title">${esc(t.title)}</span></a>`).join('')
      : '<div class="pair-link is-missing"><span class="pair-who">GPT-6.3-Astra 試作</span><span class="pair-title">まだありません</span></div>';
    const s = r.showcase;
    const showcaseLink = !s ? ''
      : present.has(s.file)
        ? `<a class="pair-link" href="${esc(s.file)}"><span class="pair-who">Opus 改修版</span><span class="pair-title">${esc(s.ja)}</span></a>`
        : `<div class="pair-link is-missing"><span class="pair-who">Opus 改修版</span><span class="pair-title">まだ合流していません</span></div>`;
    return `<div class="card pair"><div class="card-head"><span class="code">${esc(r.num || '—')}</span><span class="pair-subject">${esc(s ? s.subject : '番号のない試作')}</span></div><div class="pair-links">${trialLinks}${showcaseLink}</div></div>`;
  }).join('');
  return `<section class="trials" id="trials" aria-labelledby="trials-h">
    <h2 id="trials-h">モデル比較試作（GPT-6.3-Astra ゼロベース生成 vs Opus 改修版）</h2>
    <p class="trials-note">同じ題材を、別モデルがゼロから組んだ試作と、このカタログの完成見本で並べて開けます。</p>
    <div class="grid trials-grid">${cards}</div>
  </section>`;
}

function overlaySource(tokens, pages) {
  const tokenCss = Object.fromEntries(tokens.map((t) => [t.id, t.info.root]));
  const data = {
    tokens: tokens.map((t) => ({ id: t.id, label: `${t.id}（${t.ja}）` })),
    pages: pages.filter((p) => p.present).map(({ path, code, label, kind }) => ({ path, code, label, kind })),
    parts: Object.fromEntries(catalog.parts.map((b) => [b.id, b.ja])),
    partsOf: Object.fromEntries(pages.map((p) => [p.path, p.parts])),
  };
  return `/* landing-humanizer catalog overlay (generated by scripts/build-pages.mjs) */
(() => {
  "use strict";
  const TOKEN_CSS = ${JSON.stringify(tokenCss, null, 2)};
  const DATA = ${JSON.stringify(data, null, 2)};

  const BASE = String(window.__CATALOG_BASE__ || "..").replace(/\\/+$/, "");
  const params = new URLSearchParams(location.search);
  const requested = params.get("token") || "";
  const token = Object.prototype.hasOwnProperty.call(TOKEN_CSS, requested) ? requested : "";

  // 1. Token override: a <style> appended to <head> wins over the page's own :root block.
  if (token) {
    const style = document.createElement("style");
    style.id = "catalog-token-override";
    style.textContent = "/* catalog token: " + token + " */\\n" + TOKEN_CSS[token];
    document.head.appendChild(style);
    document.documentElement.setAttribute("data-catalog-token", token);
  }
  document.documentElement.style.removeProperty("visibility");

  // 2. Compact bar in an open Shadow DOM, marked as a demo control so the page checker ignores it.
  const current = location.pathname.split("/").filter(Boolean).slice(-2).join("/");
  const index = DATA.pages.findIndex((p) => p.path === current);
  const page = DATA.pages[index];
  const withToken = (p, hash) => BASE + "/" + p + (token ? "?token=" + encodeURIComponent(token) : "") + (hash ? "#" + hash : "");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const prev = index > 0 ? DATA.pages[index - 1] : null;
  const next = index >= 0 && index < DATA.pages.length - 1 ? DATA.pages[index + 1] : null;
  const partIds = page && DATA.partsOf[page.path] ? DATA.partsOf[page.path] : [];

  const host = document.createElement("div");
  host.id = "catalog-overlay-host";
  host.setAttribute("data-demo-controls", "1");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = \`
    <style>
      :host { all: initial; }
      .bar {
        position: fixed; left: 50%; bottom: 12px; transform: translateX(-50%); z-index: 2147483000;
        display: flex; align-items: center; gap: 6px; max-width: calc(100vw - 24px); flex-wrap: wrap;
        padding: 6px; border: 1px solid #334155; border-radius: 10px;
        background: rgba(15, 23, 42, 0.94); color: #e2e8f0;
        box-shadow: 0 8px 28px rgba(15, 23, 42, 0.32);
        font: 500 12px/1.3 -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", sans-serif;
      }
      .bar.is-top { top: 12px; bottom: auto; }
      a, button, select {
        height: 28px; display: inline-flex; align-items: center; gap: 4px; padding: 0 9px;
        border: 1px solid #334155; border-radius: 6px; background: #1e293b; color: #e2e8f0;
        font: inherit; text-decoration: none; cursor: pointer;
      }
      a:hover, button:hover, select:hover { background: #273449; color: #fff; }
      a:focus-visible, button:focus-visible, select:focus-visible { outline: 2px solid #93c5fd; outline-offset: 1px; }
      a[aria-disabled="true"] { opacity: 0.4; pointer-events: none; }
      select { max-width: 230px; }
      .code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #93c5fd; padding: 0 4px; white-space: nowrap; }
      .label { max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #cbd5e1; }
      svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
      @media (max-width: 640px) { .label { display: none; } select { max-width: 150px; } }
    </style>
    <nav class="bar" id="bar" aria-label="landing-humanizer カタログ">
      <a href="\${esc(BASE + "/index.html" + (token ? "?token=" + encodeURIComponent(token) : ""))}" title="カタログの一覧に戻る">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18M3 6h18M3 18h18"/></svg>カタログ
      </a>
      <a id="prev" href="\${prev ? esc(withToken(prev.path)) : "#"}" aria-disabled="\${prev ? "false" : "true"}" aria-label="前のページ" title="\${prev ? esc(prev.label) : ""}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
      </a>
      <span class="code">\${esc(page ? page.code : current)}</span>
      <span class="label">\${esc(page ? page.label : "")}</span>
      <a id="next" href="\${next ? esc(withToken(next.path)) : "#"}" aria-disabled="\${next ? "false" : "true"}" aria-label="次のページ" title="\${next ? esc(next.label) : ""}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
      </a>
      \${partIds.length ? \`<select id="jump" aria-label="パーツへ移動"><option value="">パーツへ移動</option>\${partIds.map((id) => \`<option value="\${id}">\${id} \${esc(DATA.parts[id] || "")}</option>\`).join("")}</select>\` : ""}
      <select id="tok" aria-label="トークン系統">
        <option value="">トークン: ファイルの既定値</option>
        \${DATA.tokens.map((t) => \`<option value="\${esc(t.id)}">\${esc(t.label)}</option>\`).join("")}
      </select>
      <button type="button" id="move" aria-label="バーを上下に移動" title="バーを上下に移動">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5"/></svg>
      </button>
    </nav>
  \`;

  const bar = root.getElementById("bar");
  const tok = root.getElementById("tok");
  tok.value = token;
  tok.addEventListener("change", () => {
    const q = new URLSearchParams(location.search);
    if (tok.value) q.set("token", tok.value); else q.delete("token");
    const qs = q.toString();
    location.href = location.pathname + (qs ? "?" + qs : "") + location.hash;
  });
  try { if (sessionStorage.getItem("lh_overlay_top") === "1") bar.classList.add("is-top"); } catch (_) {}
  root.getElementById("move").addEventListener("click", () => {
    const top = bar.classList.toggle("is-top");
    try { sessionStorage.setItem("lh_overlay_top", top ? "1" : "0"); } catch (_) {}
  });

  // Part jump: #H01 scrolls to [data-part="H01"] (or #H01, or a legacy [data-block]).
  const scrollToBlock = (id) => {
    const el = document.querySelector('[data-part="' + id + '"]') || document.getElementById(id) || document.querySelector('[data-block="' + id + '"]');
    if (el) el.scrollIntoView({ block: "start" });
  };
  const jump = root.getElementById("jump");
  if (jump) {
    jump.addEventListener("change", () => {
      if (!jump.value) return;
      history.replaceState(null, "", "#" + jump.value);
      scrollToBlock(jump.value);
    });
  }
  const fromHash = () => { if (/^#[A-Za-z][A-Za-z0-9_-]{1,20}$/.test(location.hash)) scrollToBlock(location.hash.slice(1)); };
  window.addEventListener("hashchange", fromHash);

  const mount = () => {
    if (!host.isConnected) document.body.appendChild(host);
    fromHash();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
`;
}

// Hides the page only while a ?token= override is pending, so the default palette never flashes.
const HEAD_BOOT = '<script>(function(){if(/[?&]token=/.test(location.search)){var d=document.documentElement;d.style.visibility="hidden";setTimeout(function(){d.style.removeProperty("visibility")},1500)}})();</script>';

function injectPage(html) {
  if (!/<\/head>/i.test(html) || !/<\/body>/i.test(html)) throw new Error('page has no </head> or </body>');
  const icon = /<link[^>]+rel=["']?(?:shortcut )?icon/i.test(html) ? '' : '<link rel="icon" href="data:,">';
  return html
    .replace(/<\/head>/i, `${icon}${HEAD_BOOT}\n</head>`)
    .replace(/<\/body>(?![\s\S]*<\/body>)/i, '<script>window.__CATALOG_BASE__ = "..";</script><script src="../catalog-overlay.js"></script>\n</body>');
}

function findThumb(thumbsSet, keys) {
  for (const k of keys) {
    for (const ext of ['jpg', 'webp', 'png', 'jpeg']) {
      if (thumbsSet.has(`${k}.${ext}`)) return `thumbs/${k}.${ext}`;
    }
  }
  return '';
}

function indexHtml(tokens, pages, trials = [], thumbsSet = new Set()) {
  const present = new Set(pages.filter((p) => p.present).map((p) => p.path));
  const data = {
    axes: catalog.axes.map((a) => ({ id: a.id, ja: a.ja, tags: a.tags.map((t) => ({ tag: t.tag, ja: t.ja })) })),
    tokens: tokens.map((t) => ({ id: t.id, ja: t.ja, polarity: t.polarity, bg: t.info.bg, ink: t.info.ink, accent: t.info.accent, alt: t.info.alt })),
    groups: catalog.partFiles.map((g) => ({ id: g.categoryId, ja: g.ja, file: g.file, token: g.defaultToken })),
    items: [
      ...catalog.parts.map((b) => ({
        kind: 'part', group: b.category, code: b.id, title: b.ja, sub: b.intentJa, tags: b.hashtags, token: '',
        path: b.file, hash: b.id, present: present.has(b.file), slug: b.slug,
        thumb: findThumb(thumbsSet, [b.id, `part-${b.id}`]),
      })),
      ...catalog.showcases.map((a) => ({
        kind: 'showcase', code: a.id, title: a.ja, sub: a.subject, tags: a.hashtags, token: a.defaultToken,
        path: a.file, hash: '', present: present.has(a.file), parts: a.parts,
        thumb: findThumb(thumbsSet, [`showcase-${a.id}`, a.id]),
      })),
    ],
  };
  const tagAxis = Object.fromEntries(catalog.axes.flatMap((a) => a.tags.map((t) => [t.tag, a.id])));
  data.tagAxis = tagAxis;
  const missing = pages.filter((p) => !p.present).length;
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>landing-humanizer カタログ</title>
<link rel="icon" href="data:,">
<style>
  :root {
    --bg: #F7F8FA; --surface: #FFFFFF; --ink: #111827; --ink-2: #4B5563; --ink-3: #6B7280;
    --line: #E5E7EB; --line-2: #D1D5DB; --accent: #1D4ED8; --accent-subtle: #EFF6FF; --on-accent: #FFFFFF;
  }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #0B0D10; --surface: #12151A; --ink: #F3F4F6; --ink-2: #C2C7D0; --ink-3: #8B93A1;
      --line: #232832; --line-2: #313847; --accent: #93B4FF; --accent-subtle: rgba(147, 180, 255, 0.12); --on-accent: #0B0D10; }
  }
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink);
    font: 400 15px/1.7 -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", sans-serif; }
  .wrap { max-width: 1240px; margin: 0 auto; padding: 40px 16px 80px; }
  header h1 { margin: 0; font-size: 26px; line-height: 1.3; font-weight: 650; word-break: auto-phrase; text-wrap: balance; }
  header p { margin: 8px 0 0; color: var(--ink-2); max-width: 760px; }
  .header-links { margin-top: 12px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; font-size: 13px; color: var(--ink-3); }
  .header-links a { color: var(--ink-2); text-decoration: none; border-bottom: 1px solid var(--line-2); padding-bottom: 1px; }
  .header-links a:hover { color: var(--accent); border-bottom-color: var(--accent); }
  .header-links .sep { color: var(--line-2); user-select: none; }
  .controls { margin-top: 28px; border-top: 1px solid var(--line); }
  .axis { display: grid; grid-template-columns: 132px 1fr; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--line); }
  .axis-name { font-size: 13px; color: var(--ink-3); padding-top: 4px; }
  .axis-name code { display: block; font-size: 12px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { height: 30px; padding: 0 11px; border: 1px solid var(--line-2); border-radius: 999px; background: var(--surface);
    color: var(--ink-2); font: inherit; font-size: 13px; cursor: pointer; }
  .chip:hover { border-color: var(--ink-3); color: var(--ink); }
  .chip[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
  .chip:focus-visible, select:focus-visible, button:focus-visible, a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 14px 0; }
  .toolbar label { font-size: 13px; color: var(--ink-3); }
  .toolbar select { max-width: 100%; min-width: 0; height: 32px; padding: 0 8px; border: 1px solid var(--line-2); border-radius: 6px; background: var(--surface); color: var(--ink); font: inherit; font-size: 13px; }
  .toolbar .count { margin-left: auto; font-size: 13px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
  .reset { height: 32px; padding: 0 10px; border: 1px solid var(--line-2); border-radius: 6px; background: var(--surface); color: var(--ink-2); font: inherit; font-size: 13px; cursor: pointer; }
  h2 { font-size: 20px; font-weight: 650; margin: 36px 0 4px; }
  h3 { font-size: 15px; font-weight: 650; margin: 22px 0 10px; color: var(--ink-2); display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; }
  h3 a { font-size: 12px; font-weight: 500; color: var(--accent); }
  .grid.is-parts { grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 14px; }
  .card { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid var(--line); border-radius: 10px;
    background: var(--surface); color: inherit; text-decoration: none; min-height: 100%; overflow: hidden; }
  a.card:hover { border-color: var(--ink-3); }
  .thumb { margin: -12px -12px 4px; aspect-ratio: 16 / 10; background: var(--bg); border-bottom: 1px solid var(--line); overflow: hidden; }
  .thumb img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top center; transition: transform 220ms ease; }
  a.card:hover .thumb img { transform: scale(1.02); }
  .card.is-missing { opacity: 0.55; }
  .card-head { display: flex; align-items: center; gap: 8px; }
  .code { font: 600 12px/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--accent); }
  .title { font-weight: 650; font-size: 15px; line-height: 1.45; }
  .sub { font-size: 13px; color: var(--ink-2); line-height: 1.6; }
  .swatch { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--ink-3); white-space: nowrap; }
  .swatch i { display: inline-block; width: 30px; height: 16px; border-radius: 4px; border: 1px solid var(--line-2); }
  .tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: auto; }
  .tag { font-size: 12px; color: var(--ink-3); border: 1px solid var(--line); border-radius: 4px; padding: 0 6px; }
  .tag.is-hit { color: var(--accent); border-color: var(--accent); background: var(--accent-subtle); }
  .state { font-size: 12px; color: var(--ink-3); }
  .empty { padding: 28px 0; color: var(--ink-3); }
  footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid var(--line); font-size: 13px; color: var(--ink-3); }
  .trials { margin-top: 28px; padding: 18px; border: 1px solid var(--line-2); border-radius: 12px; background: var(--surface); }
  .trials h2 { margin: 0; font-size: 18px; }
  .trials-note { margin: 6px 0 14px; font-size: 13px; color: var(--ink-2); }
  .pair { background: var(--bg); }
  .pair-subject { font-size: 13px; color: var(--ink-2); line-height: 1.5; }
  .pair-links { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; }
  .pair-link { display: grid; gap: 2px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); color: inherit; text-decoration: none; min-width: 0; }
  a.pair-link:hover { border-color: var(--accent); }
  .pair-link.is-missing { opacity: 0.55; }
  .pair-who { font: 600 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--accent); }
  .pair-title { font-size: 13px; line-height: 1.5; overflow-wrap: anywhere; }
  @media (max-width: 640px) { .axis { grid-template-columns: 1fr; gap: 6px; } .toolbar .count { margin-left: 0; width: 100%; } }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>landing-humanizer カタログ</h1>
    <p>空間・視覚・演出パーツ ${catalog.parts.length} 種と組み上げ完成見本 ${catalog.showcases.length} 種を、5 軸のハッシュタグで絞り込み、${tokens.length} 系統のトークンで見比べられます。同じ軸の中で複数選ぶとどれかに当てはまるもの、軸をまたいで選ぶとすべてに当てはまるものを表示します。</p>
    <nav class="header-links" aria-label="関連リンク">
      <a href="https://github.com/anyoneanderson/landing-humanizer">GitHub リポジトリ</a>
      <span class="sep" aria-hidden="true">/</span>
      <span>姉妹カタログ:</span>
      <a href="https://anyoneanderson.github.io/dashboard-humanizer/">dashboard-humanizer</a>
      <a href="https://anyoneanderson.github.io/video-humanizer/">video-humanizer</a>
    </nav>
  </header>
  ${trialsSection(trials, pages)}
  <section class="controls" aria-label="絞り込み" id="axes"></section>
  <div class="toolbar">
    <label for="token">トークン</label>
    <select id="token"><option value="">各ページの既定値</option></select>
    <button type="button" class="reset" id="reset">絞り込みを解除</button>
    <span class="count" id="count" aria-live="polite"></span>
  </div>
  <h2>空間・視覚パーツ ${catalog.parts.length} 種（${catalog.partFiles.length} 分類）</h2>
  <div id="parts"></div>
  <h2>組み上げ完成見本 ${catalog.showcases.length} 種</h2>
  <div class="grid" id="showcases"></div>
  <footer>${missing ? `${missing} 件のページはまだ合流していないため、一覧にだけ表示しています。` : '全ページを収録しています。'}各ページ下部のバーから、トークンの切り替えと前後のページへの移動ができます。</footer>
</div>
<script>
(() => {
  "use strict";
  const DATA = ${JSON.stringify(data)};
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const params = new URLSearchParams(location.search);
  const selected = new Map(DATA.axes.map((a) => [a.id, new Set()]));
  for (const t of (params.get("tags") || "").split(",").filter(Boolean)) {
    const axis = DATA.tagAxis["#" + t.replace(/^#/, "")];
    if (axis) selected.get(axis).add("#" + t.replace(/^#/, ""));
  }
  const tokenSel = document.getElementById("token");
  for (const t of DATA.tokens) tokenSel.insertAdjacentHTML("beforeend", '<option value="' + esc(t.id) + '">' + esc(t.id + "（" + t.ja + "）") + "</option>");
  tokenSel.value = DATA.tokens.some((t) => t.id === params.get("token")) ? params.get("token") : "";

  const axesEl = document.getElementById("axes");
  axesEl.innerHTML = DATA.axes.map((a) => '<div class="axis"><div class="axis-name">' + esc(a.ja) + "<code>" + esc(a.id) + '</code></div><div class="chips" role="group" aria-label="' + esc(a.ja) + '">'
    + a.tags.map((t) => '<button type="button" class="chip" data-axis="' + esc(a.id) + '" data-tag="' + esc(t.tag) + '" title="' + esc(t.ja) + '" aria-pressed="false">' + esc(t.tag) + "</button>").join("")
    + "</div></div>").join("");

  // Showcases must match every axis with a selection; parts without tags on an axis stay neutral on it.
  function matches(item) {
    for (const [axis, tags] of selected) {
      if (!tags.size) continue;
      const own = item.tags.filter((t) => DATA.tagAxis[t] === axis);
      if (item.kind === "part" && !own.length) continue;
      if (!own.some((t) => tags.has(t))) return false;
    }
    return true;
  }
  function swatch(id) {
    const t = DATA.tokens.find((x) => x.id === id);
    if (!t) return "";
    return '<span class="swatch" title="' + esc(t.ja) + '"><i style="background: linear-gradient(90deg, ' + t.bg + " 0 50%, " + t.accent + ' 50% 100%)"></i>' + esc(t.id) + "</span>";
  }
  function card(item) {
    const token = tokenSel.value || item.token;
    const allSelected = new Set([...selected.values()].flatMap((s) => [...s]));
    const tags = item.tags.map((t) => '<span class="tag' + (allSelected.has(t) ? " is-hit" : "") + '">' + esc(t) + "</span>").join("");
    const href = item.path + (tokenSel.value ? "?token=" + encodeURIComponent(tokenSel.value) : "") + (item.hash ? "#" + item.hash : "");
    const thumbHtml = item.thumb ? '<div class="thumb"><img src="' + esc(item.thumb) + '" loading="lazy" decoding="async" alt=""></div>' : "";
    const inner = thumbHtml
      + '<div class="card-head"><span class="code">' + esc(item.code) + "</span>" + (item.kind === "showcase" ? swatch(token) : "") + "</div>"
      + '<div class="title">' + esc(item.title) + "</div>"
      + '<div class="sub">' + esc(item.sub) + "</div>"
      + (item.present ? "" : '<div class="state">まだ合流していません</div>')
      + '<div class="tags">' + tags + "</div>";
    return item.present ? '<a class="card" href="' + esc(href) + '">' + inner + "</a>" : '<div class="card is-missing">' + inner + "</div>";
  }
  function render() {
    for (const btn of axesEl.querySelectorAll(".chip")) btn.setAttribute("aria-pressed", String(selected.get(btn.dataset.axis).has(btn.dataset.tag)));
    const shown = DATA.items.filter(matches);
    const empty = '<p class="empty">条件に当てはまるものはありません。</p>';
    const parts = shown.filter((i) => i.kind === "part");
    const groups = DATA.groups.map((g) => {
      const list = parts.filter((i) => i.group === g.id);
      if (!list.length) return "";
      const href = g.file + (tokenSel.value ? "?token=" + encodeURIComponent(tokenSel.value) : "");
      return '<h3>' + esc(g.ja) + '（' + list.length + '）<a href="' + esc(href) + '">' + esc(g.file) + ' を開く</a></h3>'
        + '<div class="grid is-parts">' + list.map(card).join("") + "</div>";
    }).join("");
    document.getElementById("parts").innerHTML = groups || empty;
    const cases = shown.filter((i) => i.kind === "showcase");
    document.getElementById("showcases").innerHTML = cases.length ? cases.map(card).join("") : empty;
    document.getElementById("count").textContent = "パーツ " + parts.length + " 種・完成見本 " + cases.length + " 種";
    const q = new URLSearchParams();
    const tags = [...selected.values()].flatMap((s) => [...s]).map((t) => t.slice(1));
    if (tags.length) q.set("tags", tags.join(","));
    if (tokenSel.value) q.set("token", tokenSel.value);
    history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : ""));
  }
  axesEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    const set = selected.get(btn.dataset.axis);
    if (set.has(btn.dataset.tag)) set.delete(btn.dataset.tag); else set.add(btn.dataset.tag);
    render();
  });
  tokenSel.addEventListener("change", render);
  document.getElementById("reset").addEventListener("click", () => { for (const s of selected.values()) s.clear(); render(); });
  render();
})();
</script>
</body>
</html>
`;
}

function build() {
  const tokens = catalog.tokens.map((t) => ({ ...t, info: tokenInfo(t.id) }));
  const pages = pageList();
  mkdirSync(OUT, { recursive: true });
  for (const managed of ['parts', 'showcases', 'assets', 'videos', 'thumbs', 'trials', 'index.html', 'catalog-overlay.js', '.nojekyll']) {
    rmSync(join(OUT, managed), { recursive: true, force: true });
  }
  mkdirSync(join(OUT, 'parts'), { recursive: true });
  mkdirSync(join(OUT, 'showcases'), { recursive: true });
  writeFileSync(join(OUT, '.nojekyll'), '');

  const listed = new Set(pages.map((p) => p.path));
  for (const dir of ['parts', 'showcases']) {
    if (!existsSync(join(REFS, dir))) continue;
    for (const f of readdirSync(join(REFS, dir)).filter((x) => x.endsWith('.html'))) {
      if (!listed.has(`${dir}/${f}`)) throw new Error(`${dir}/${f} is not listed in catalog.json`);
    }
  }
  let written = 0;
  for (const p of pages.filter((x) => x.present)) {
    const html = readFileSync(join(REFS, p.path), 'utf8');
    const lost = p.parts.filter((id) => !html.includes(`data-part="${id}"`));
    if (lost.length) console.warn(`build-pages: ${p.path} has no [data-part] for ${lost.join(', ')}`);
    writeFileSync(join(OUT, p.path), injectPage(html));
    written++;
  }
  let assets = 0;
  const assetsDir = join(REFS, 'assets');
  if (existsSync(assetsDir)) {
    mkdirSync(join(OUT, 'assets'), { recursive: true });
    for (const f of readdirSync(assetsDir)) {
      if (f.startsWith('.')) continue;
      copyFileSync(join(assetsDir, f), join(OUT, 'assets', f));
      assets++;
    }
  }
  const videosDir = join(REFS, 'videos');
  if (existsSync(videosDir)) {
    mkdirSync(join(OUT, 'videos'), { recursive: true });
    for (const f of readdirSync(videosDir)) {
      if (f.startsWith('.')) continue;
      copyFileSync(join(videosDir, f), join(OUT, 'videos', f));
    }
  }
  const trials = trialList();
  let trialAssets = 0;
  if (trials.length) {
    mkdirSync(join(OUT, 'trials'), { recursive: true });
    for (const t of trials) writeFileSync(join(OUT, 'trials', t.file), injectTrial(t.html));
    const trialAssetsDir = join(TRIALS_DIR, 'assets');
    if (existsSync(trialAssetsDir)) {
      try {
        cpSync(trialAssetsDir, join(OUT, 'trials', 'assets'), { recursive: true, filter: (src) => !basename(src).startsWith('.') });
        trialAssets = readdirSync(join(OUT, 'trials', 'assets')).length;
      } catch (e) {
        console.warn(`build-pages: could not copy trial assets (${e.message}); the trial pages are copied without them`);
      }
    }
  }
  const thumbsSet = new Set();
  const thumbsDir = join(REFS, 'thumbs');
  if (existsSync(thumbsDir)) {
    mkdirSync(join(OUT, 'thumbs'), { recursive: true });
    for (const f of readdirSync(thumbsDir)) {
      if (f.startsWith('.') || !/\.(jpg|jpeg|png|webp)$/i.test(f)) continue;
      copyFileSync(join(thumbsDir, f), join(OUT, 'thumbs', f));
      thumbsSet.add(f);
    }
  }
  writeFileSync(join(OUT, 'catalog-overlay.js'), overlaySource(tokens, pages));
  writeFileSync(join(OUT, 'index.html'), indexHtml(tokens, pages, trials, thumbsSet));
  const missing = pages.filter((p) => !p.present).map((p) => p.path);
  console.log(`build-pages: wrote ${written} of ${pages.length} pages, ${assets} assets, ${thumbsSet.size} thumbs, ${tokens.length} token sets -> ${OUT}`);
  console.log(trials.length
    ? `build-pages: copied ${trials.length} comparison trials and ${trialAssets} trial assets from ${TRIALS_DIR} -> trials/`
    : 'build-pages: no comparison trials found; the trials section is left out');
  if (missing.length) console.log(`build-pages: not present yet (listed on the top page only): ${missing.join(', ')}`);
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) build();
