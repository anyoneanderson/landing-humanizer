#!/usr/bin/env node
// render-check.mjs
// Headless Chromium visual & layout checker for landing-humanizer HTML mocks and live URLs.
// Audits runtime errors, horizontal overflow / clipped UI preview controls, hero fold bleed,
// invisible logos / low-contrast headings on solid backgrounds, focus-visible rings, and
// mobile tap targets at 1440x900 and 390x844, plus optional composite contact-sheet and
// 4x4 motion-strip PNG generation (zero native C++ dependencies).
//
// Usage:
//   node render-check.mjs <html-file-or-url> [--contact-sheet <out.png>] [--motion-strip <out.png>] [--json] [--allow <rule-id[,rule-id...]>]

import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, unlinkSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadChromium } from './playwright-loader.mjs';
import { validateSnapshotUrl } from './snapshot-url.mjs';

export const RENDER_RULES = [
  'render-page-error',
  'render-horizontal-overflow',
  'render-hero-fold-bleed',
  'render-invisible-logo-or-text',
  'render-focus-visible-missing',
  'render-mobile-tap-target',
  'render-duplicate-adjacent-copy',
  'render-hero-reassurance-clutter',
];

const USAGE = `Usage: node render-check.mjs <html-file-or-url> [--settle-ms <ms>] [--contact-sheet <out.png>] [--slices-dir <dir>] [--motion-strip <out.png>] [--json] [--allow <rule-id[,rule-id...]>]

Options:
  --settle-ms <ms>           Wait <ms> (0..15000) after load before screenshots and layout/contrast checks.
  --contact-sheet <out.png>  Render a 2-column desktop/mobile fold + full-page composite sheet.
  --slices-dir <dir>         Save native 1:1 viewport slices (desktop-01-fold.png..1440x900, mobile-01-fold.png..390x844).
  --motion-strip <out.png>   Render a 4x4 chronophotography strip across 0..900ms and [data-choreo].
  --allow <ids>              Waive listed render rule IDs (comma-separated, repeatable).
  --json                     Print findings as JSON.
  -h, --help                 Show this help.

Exit codes: 0 = FAIL 0 (WARN may remain), 1 = FAIL >= 1, 2 = usage or read error, 3 = Playwright missing.`;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function chooseServerRoot(htmlFile) {
  const htmlDir = dirname(htmlFile);
  let best = htmlDir;
  let cur = htmlDir;
  for (let depth = 0; depth < 4; depth++) {
    if (
      existsSync(join(cur, 'assets')) ||
      existsSync(join(cur, 'BRIEF.md')) ||
      existsSync(join(cur, 'catalog.json')) ||
      existsSync(join(cur, 'package.json')) ||
      existsSync(join(cur, '.git'))
    ) {
      best = cur;
      if (existsSync(join(cur, '.git')) || existsSync(join(cur, 'package.json'))) break;
    }
    const parent = dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return best;
}

function isInsideDir(candidate, dir) {
  return candidate === dir || candidate.startsWith(`${dir}${sep}`);
}

async function startLocalFileServer(htmlFile) {
  const absHtml = resolve(htmlFile);
  if (!existsSync(absHtml) || !statSync(absHtml).isFile()) {
    const err = new Error(`HTML file not found: ${absHtml}`);
    err.exitCode = 2;
    throw err;
  }
  const htmlDir = dirname(absHtml);
  const parentDir = dirname(htmlDir);
  const rootDir = chooseServerRoot(absHtml);

  const server = createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const decodedPath = decodeURIComponent(reqUrl.pathname);
      const relReq = decodedPath.replace(/^\/+/, '');

      const candidates = [
        resolve(rootDir, relReq),
        resolve(htmlDir, relReq),
        resolve(parentDir, relReq),
      ];
      const allowedRoots = [rootDir, htmlDir, parentDir];

      let chosen = null;
      for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i];
        if (!isInsideDir(c, allowedRoots[i])) continue;
        if (existsSync(c) && statSync(c).isFile()) {
          chosen = c;
          break;
        }
      }

      if (!chosen) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }

      const ext = extname(chosen).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': mime,
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(readFileSync(chosen));
    } catch {
      res.writeHead(500);
      res.end('Internal server error');
    }
  });

  await new Promise((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(0, '127.0.0.1', resolveListen);
  });

  const addr = server.address();
  const relHtml = relative(rootDir, absHtml).split(sep).map(encodeURIComponent).join('/');
  return {
    url: `http://127.0.0.1:${addr.port}/${relHtml}`,
    close: () => new Promise((r) => server.close(() => r())),
  };
}

function isIgnorableConsoleError(text, locUrl = '') {
  const combined = `${text} ${locUrl}`.toLowerCase();
  if (/fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net|\.woff2?\b|\.ttf\b|\.otf\b/.test(combined)) {
    return true;
  }
  if (/favicon\.ico/.test(combined) && /404|not found|err_/.test(combined)) {
    return true;
  }
  return false;
}

async function activateScrollReveals(page) {
  await page.evaluate(async () => {
    const delay = (ms) => new Promise((r) => setTimeout(r, ms));
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (maxScroll <= 0) return;
    const steps = Math.min(8, Math.ceil(maxScroll / Math.max(1, window.innerHeight)));
    for (let i = 1; i <= steps; i++) {
      window.scrollTo({ top: Math.round((maxScroll * i) / steps), behavior: 'instant' });
      await delay(40);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    await delay(60);
    if (typeof document.getAnimations === 'function') {
      const shortTransitions = document.getAnimations().filter((a) => {
        if (a.playState !== 'running') return false;
        const dur = Number(a.effect?.getComputedTiming?.().duration);
        return Number.isFinite(dur) && dur > 0 && dur <= 1500;
      });
      if (shortTransitions.length > 0) {
        await Promise.race([
          Promise.allSettled(shortTransitions.map((a) => a.finished)),
          delay(300),
        ]);
      }
    }
  });
}

async function inspectViewportDom(page, viewportLabel) {
  return page.evaluate(async (vpLabel) => {
    const out = [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const insideDemo = (el) => !!el.closest('#demo-controls, [data-demo-controls]');
    const isVisible = (el, rect) => {
      if (!el || insideDemo(el)) return false;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.05) return false;
      if (el.classList?.contains('sr-only')) return false;
      const r = rect || el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };

    // 1. Horizontal overflow & [data-ui-preview] control clipping
    const docScrollW = document.documentElement.scrollWidth;
    if (docScrollW > vw + 1) {
      out.push({
        rule: 'render-horizontal-overflow',
        severity: 'FAIL',
        viewport: vpLabel,
        message: `Document horizontal overflow at ${vpLabel}: scrollWidth=${docScrollW}px exceeds viewport=${vw}px.`,
      });
    }

    const previewScopes = [...document.querySelectorAll('[data-ui-preview]')];
    for (const scope of previewScopes) {
      if (insideDemo(scope)) continue;
      const controls = scope.querySelectorAll('button, a, input, select, [role="button"], [role="tab"]');
      let reportedInScope = false;
      for (const ctrl of controls) {
        if (reportedInScope) break;
        if (ctrl.closest('[aria-hidden="true"]')) continue;
        const cRect = ctrl.getBoundingClientRect();
        if (!isVisible(ctrl, cRect)) continue;
        for (let anc = ctrl.parentElement; anc && anc !== document.body; anc = anc.parentElement) {
          const ast = getComputedStyle(anc);
          const ox = ast.overflowX;
          if (ox === 'hidden' || ox === 'clip') {
            const pRect = anc.getBoundingClientRect();
            if (pRect.width > 0 && (cRect.right > pRect.right + 2 || cRect.left < pRect.left - 2)) {
              const label = (ctrl.textContent || ctrl.getAttribute('aria-label') || ctrl.tagName).trim().slice(0, 32);
              out.push({
                rule: 'render-horizontal-overflow',
                severity: 'FAIL',
                viewport: vpLabel,
                message: `Control "${label}" inside [data-ui-preview] is clipped horizontally at ${vpLabel} (childRight=${Math.round(cRect.right)} > containerRight=${Math.round(pRect.right)}).`,
              });
              reportedInScope = true;
              break;
            }
          }
          if (anc === scope) break;
        }
      }
    }

    // 2. Full-bleed [data-hero] fold bleed ([0.78 * vh, 0.96 * vh])
    const hero = document.querySelector('[data-hero]');
    if (hero && !insideDemo(hero)) {
      const hRect = hero.getBoundingClientRect();
      const fullBleed =
        hRect.width >= vw - 4 ||
        hero.getAttribute('data-hero-media') === 'bleed' ||
        !!hero.querySelector('[data-hero-media="bleed"]');
      const hasContentBelow = document.documentElement.scrollHeight > hRect.bottom + 12;
      if (
        fullBleed &&
        hasContentBelow &&
        hRect.height >= 0.78 * vh &&
        hRect.height <= 0.96 * vh &&
        hRect.bottom <= 0.97 * vh
      ) {
        out.push({
          rule: 'render-hero-fold-bleed',
          severity: 'WARN',
          viewport: vpLabel,
          message: `Full-bleed [data-hero] height is ${Math.round(hRect.height)}px (${Math.round((hRect.height / vh) * 100)}% of ${vh}px viewport at ${vpLabel}), leaving a thin sliver of the next section at the bottom of the first view.`,
        });
      }
    }

    // Color & luminance helpers for rule 4 (with 1x1 canvas fallback for oklab/oklch/color())
    let colorProbeCtx = null;
    const parseRgba = (str) => {
      if (!str || str === 'transparent') return [0, 0, 0, 0];
      const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)/i.exec(str);
      if (m) return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
      const srgb = /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/i.exec(str);
      if (srgb) {
        return [
          Number(srgb[1]) * 255,
          Number(srgb[2]) * 255,
          Number(srgb[3]) * 255,
          srgb[4] === undefined ? 1 : Number(srgb[4]),
        ];
      }
      try {
        if (!colorProbeCtx) {
          const cv = document.createElement('canvas');
          cv.width = 1;
          cv.height = 1;
          colorProbeCtx = cv.getContext('2d', { willReadFrequently: true });
        }
        if (colorProbeCtx) {
          colorProbeCtx.clearRect(0, 0, 1, 1);
          colorProbeCtx.fillStyle = 'rgba(0, 0, 0, 0)';
          colorProbeCtx.fillStyle = str;
          colorProbeCtx.fillRect(0, 0, 1, 1);
          const d = colorProbeCtx.getImageData(0, 0, 1, 1).data;
          return [d[0], d[1], d[2], d[3] / 255];
        }
      } catch {
        // Ignore unsupported color strings
      }
      return [0, 0, 0, 0];
    };

    const blendOver = (fg, bg) => {
      const a = fg[3] + bg[3] * (1 - fg[3]);
      if (a <= 0) return [255, 255, 255, 0];
      return [
        (fg[0] * fg[3] + bg[0] * bg[3] * (1 - fg[3])) / a,
        (fg[1] * fg[3] + bg[1] * bg[3] * (1 - fg[3])) / a,
        (fg[2] * fg[3] + bg[2] * bg[3] * (1 - fg[3])) / a,
        a,
      ];
    };

    const relLum = ([r, g, b]) => {
      const lin = (c) => {
        const s = Math.max(0, Math.min(255, c)) / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };

    const contrastRatio = (l1, l2) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

    const effectiveOpacity = (el) => {
      let op = 1;
      for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
        op *= parseFloat(getComputedStyle(n).opacity || '1');
      }
      return op;
    };

    // Determine effective solid painted background behind `el` (returns { solid: false } if over photo/video/gradient).
    const resolveEffectiveBackground = (el, includeSelfBg = false) => {
      const rect = el.getBoundingClientRect();
      const layers = [];
      let opaqueStopNode = null;

      for (let n = includeSelfBg ? el : el.parentElement; n && n.nodeType === 1; n = n.parentElement) {
        const st = getComputedStyle(n);
        if (st.backgroundImage && st.backgroundImage !== 'none') {
          return { solid: false };
        }
        const rgba = parseRgba(st.backgroundColor);
        if (rgba[3] > 0.01) {
          layers.push(rgba);
          if (rgba[3] >= 0.94) {
            opaqueStopNode = n;
            break;
          }
        }
      }

      // Check z-ordered elements behind the center point for overlapping <img/video/canvas/scrim> before opaqueStopNode.
      const cx = Math.max(0, Math.min(vw - 1, rect.left + rect.width / 2));
      const cy = Math.max(0, Math.min(vh - 1, rect.top + rect.height / 2));
      if (rect.top >= 0 && rect.top < vh && rect.left >= 0 && rect.left < vw) {
        const stack = document.elementsFromPoint(cx, cy);
        const selfIdx = stack.findIndex((n) => n === el || el.contains(n));
        const startIdx = selfIdx >= 0 ? selfIdx + 1 : 0;
        for (let i = startIdx; i < stack.length; i++) {
          const hit = stack[i];
          if (opaqueStopNode && (hit === opaqueStopNode || !opaqueStopNode.contains(hit))) break;
          if (hit === el || el.contains(hit)) continue;
          const tag = hit.tagName.toLowerCase();
          if (
            ['img', 'video', 'canvas', 'picture'].includes(tag) ||
            hit.classList?.contains('hero__scrim') ||
            hit.hasAttribute?.('data-hero-scrim')
          ) {
            return { solid: false };
          }
          const hst = getComputedStyle(hit);
          if (hst.backgroundImage && hst.backgroundImage !== 'none') {
            return { solid: false };
          }
          if (!hit.contains(el)) {
            const hRgba = parseRgba(hst.backgroundColor);
            if (hRgba[3] >= 0.94) {
              layers.push(hRgba);
              break;
            }
          }
        }
      }

      let comp = [255, 255, 255, 1];
      for (let i = layers.length - 1; i >= 0; i--) {
        comp = blendOver(layers[i], comp);
      }
      return { solid: true, rgb: comp, lum: relLum(comp) };
    };

    const measureCanvasPixels = (canvas) => {
      try {
        const ctx = canvas.getContext('2d');
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        let sum = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] >= 32) {
            sum += relLum([data[i], data[i + 1], data[i + 2]]);
            count++;
          }
        }
        return count > 0 ? { opaquePixels: count, meanLum: sum / count } : null;
      } catch {
        return null;
      }
    };

    const measureLogoLuminance = async (logoEl) => {
      const rect = logoEl.getBoundingClientRect();
      const w = Math.min(240, Math.max(4, Math.round(rect.width)));
      const h = Math.min(120, Math.max(4, Math.round(rect.height)));
      const st = getComputedStyle(logoEl);
      const filt = st.filter && st.filter !== 'none' ? st.filter : '';

      if (logoEl.tagName.toLowerCase() === 'img') {
        if (!logoEl.complete || logoEl.naturalWidth === 0) return null;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (filt) ctx.filter = filt;
        try {
          ctx.drawImage(logoEl, 0, 0, w, h);
        } catch {
          return null;
        }
        return { ...measureCanvasPixels(canvas), filter: filt };
      }

      if (logoEl.tagName.toLowerCase() === 'svg') {
        const clone = logoEl.cloneNode(true);
        const liveNodes = [logoEl, ...logoEl.querySelectorAll('*')];
        const cloneNodes = [clone, ...clone.querySelectorAll('*')];
        for (let i = 0; i < Math.min(liveNodes.length, cloneNodes.length); i++) {
          const cst = getComputedStyle(liveNodes[i]);
          const inlineParts = [];
          if (cst.fill) inlineParts.push(`fill:${cst.fill}`);
          if (cst.fillOpacity) inlineParts.push(`fill-opacity:${cst.fillOpacity}`);
          if (cst.stroke && cst.stroke !== 'none') {
            inlineParts.push(`stroke:${cst.stroke}`);
            inlineParts.push(`stroke-width:${cst.strokeWidth}`);
          }
          if (cst.opacity && cst.opacity !== '1') inlineParts.push(`opacity:${cst.opacity}`);
          if (cst.color) inlineParts.push(`color:${cst.color}`);
          if (inlineParts.length) cloneNodes[i].setAttribute('style', inlineParts.join(';'));
        }
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('width', String(w));
        clone.setAttribute('height', String(h));

        const xml = new XMLSerializer().serializeToString(clone);
        const img = new Image();
        const loaded = await new Promise((res) => {
          img.onload = () => res(true);
          img.onerror = () => res(false);
          img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
        });
        if (loaded) {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (filt) ctx.filter = filt;
          ctx.drawImage(img, 0, 0, w, h);
          const measured = measureCanvasPixels(canvas);
          if (measured) return { ...measured, filter: filt };
        }
      }
      return null;
    };

    // 3. Invisible logo or low-contrast heading / primary CTA check (run once at desktop or mobile if only visible there)
    const logoCandidates = new Set();
    for (const m of document.querySelectorAll(
      '[data-brand-logo], header img, footer img, [class*="logo"], [class*="client"] img',
    )) {
      const tag = m.tagName.toLowerCase();
      if (tag === 'img' || tag === 'svg') {
        logoCandidates.add(m);
      } else {
        for (const inner of m.querySelectorAll('img, svg')) logoCandidates.add(inner);
      }
    }

    for (const logo of logoCandidates) {
      const rect = logo.getBoundingClientRect();
      if (!isVisible(logo, rect) || effectiveOpacity(logo) < 0.3) continue;
      const bg = resolveEffectiveBackground(logo, false);
      if (!bg.solid) continue;
      const stats = await measureLogoLuminance(logo);
      if (!stats || !stats.opaquePixels) continue;
      const hasDarkeningFilter = /brightness\(\s*0(?:\.0+)?\s*\)|invert\(/i.test(stats.filter || '');
      const ratio = contrastRatio(bg.lum, stats.meanLum);
      if (bg.lum > 0.75 && stats.meanLum > 0.82 && ratio < 1.6 && !hasDarkeningFilter) {
        const desc = logo.getAttribute('alt') || logo.getAttribute('src') || logo.tagName.toLowerCase();
        out.push({
          rule: 'render-invisible-logo-or-text',
          severity: 'FAIL',
          viewport: vpLabel,
          message: `Light/white logo (${desc.slice(0, 48)}) is nearly invisible against a light background at ${vpLabel} (bgLum=${bg.lum.toFixed(2)}, logoLum=${stats.meanLum.toFixed(2)}, contrast=${ratio.toFixed(2)}:1).`,
        });
      }
    }

    if (vpLabel === '1440x900') {
      const textTargets = [
        ...document.querySelectorAll('h1, h2, a[class*="btn"], a[class*="cta"], button[class*="btn"], button[class*="cta"], button[type="submit"]'),
      ];
      for (const el of textTargets) {
        if (insideDemo(el) || el.closest('[data-ui-preview], [aria-hidden="true"]')) continue;
        const rect = el.getBoundingClientRect();
        if (!isVisible(el, rect) || effectiveOpacity(el) < 0.5) continue;
        const text = (el.innerText || '').replace(/\s+/g, ' ').trim();
        if (!text) continue;
        const st = getComputedStyle(el);
        if (st.webkitBackgroundClip === 'text' || st.backgroundClip === 'text') continue;

        const isHeading = el.tagName === 'H1' || el.tagName === 'H2';
        const bg = resolveEffectiveBackground(el, true);
        if (!bg.solid) continue;

        const fgRaw = parseRgba(st.color);
        const fgComp = blendOver(fgRaw, bg.rgb);
        const fgLum = relLum(fgComp);
        const ratio = contrastRatio(fgLum, bg.lum);

        const fontPx = parseFloat(st.fontSize) || 16;
        const weight = parseInt(st.fontWeight, 10) || (st.fontWeight === 'bold' ? 700 : 400);
        const isLargeText = isHeading || fontPx >= 24 || (fontPx >= 18.66 && weight >= 700);
        const minRatio = isLargeText ? 3.0 : 4.5;

        if (ratio < minRatio) {
          out.push({
            rule: 'render-invisible-logo-or-text',
            severity: 'FAIL',
            viewport: vpLabel,
            message: `Low text contrast (${ratio.toFixed(2)}:1 < ${minRatio.toFixed(1)}:1) on <${el.tagName.toLowerCase()}> "${text.slice(0, 36)}" against solid background.`,
          });
        }
      }

      // 3b. Third-generation rendered-DOM anti-slop checks at 1440x900:
      // (i) Adjacent duplicate heading / plate-caption echo within -24..260px above <h2>/<h3>
      const normCopy = (s) => (s || '').replace(/\s+/g, ' ').trim();
      const nonSpaceLen = (s) => [...(s || '').replace(/\s+/g, '')].length;
      const echoCandidates = [
        ...document.querySelectorAll('a, figcaption, p, span, strong, b'),
      ].filter((el) => {
        if (
          insideDemo(el) ||
          el.closest('header, nav, footer, aside, dialog, [data-ui-preview], [aria-hidden="true"]')
        ) {
          return false;
        }
        const r = el.getBoundingClientRect();
        return isVisible(el, r);
      });

      const contentHeadings = [...document.querySelectorAll('h2, h3')].filter((h) => {
        if (
          insideDemo(h) ||
          h.closest('header, footer, aside, dialog, [data-ui-preview], [aria-hidden="true"]')
        ) {
          return false;
        }
        const r = h.getBoundingClientRect();
        return isVisible(h, r);
      });

      for (const h of contentHeadings) {
        const hText = normCopy(h.innerText || h.textContent);
        if (nonSpaceLen(hText) < 6) continue;
        const hRect = h.getBoundingClientRect();
        for (const cand of echoCandidates) {
          if (cand === h || h.contains(cand) || cand.contains(h)) continue;
          if (cand.closest('h1, h2, h3, h4, h5, h6')) continue;
          const cText = normCopy(cand.innerText || cand.textContent);
          if (cText !== hText) continue;
          const cRect = cand.getBoundingClientRect();
          const gapPx = hRect.top - cRect.bottom;
          if (gapPx >= -24 && gapPx <= 260) {
            out.push({
              rule: 'render-duplicate-adjacent-copy',
              severity: 'FAIL',
              viewport: vpLabel,
              message: `Text "${hText}" is repeated ${Math.max(0, Math.round(gapPx))}px above <${h.tagName.toLowerCase()}> (e.g. hero/plate caption echoing the next section's heading); delete the duplicate caption or jump link`,
            });
            break;
          }
        }
      }

      // (ii) Opening-fold fake range counter chrome ("01 — 06", "01 / 06") with no interactive carousel
      const openingSec = [...document.querySelectorAll('section')].find(
        (sec) =>
          !insideDemo(sec) &&
          !sec.hasAttribute('data-ui-preview') &&
          (sec.hasAttribute('data-hero') || !!sec.querySelector('h1')),
      );
      if (openingSec) {
        const hasInteractiveCarousel =
          openingSec.matches('[aria-roledescription="carousel"], [data-slide], [data-carousel]') ||
          !!openingSec.querySelector('[aria-roledescription="carousel"], [data-slide], [data-carousel]') ||
          openingSec.querySelectorAll('[aria-pressed], [role="tab"], [aria-selected]').length >= 2;
        if (!hasInteractiveCarousel) {
          const fakeCounterRe = /^01\s*(?:[—–―-]|\/)\s*0[2-9]$/;
          for (const node of openingSec.querySelectorAll('*')) {
            if (
              insideDemo(node) ||
              node.closest('header, aside, dialog, [data-ui-preview], [aria-hidden="true"]')
            ) {
              continue;
            }
            if (node.children.length > 0) continue;
            const txt = normCopy(node.innerText || node.textContent);
            if (!fakeCounterRe.test(txt)) continue;
            const nRect = node.getBoundingClientRect();
            if (!isVisible(node, nRect)) continue;
            out.push({
              rule: 'render-duplicate-adjacent-copy',
              severity: 'FAIL',
              viewport: vpLabel,
              message: `Opening <h1> section displays decorative range counter "${txt}" with no interactive carousel; strip leftover catalog counter chrome`,
            });
            break;
          }
        }
      }

      // (iii) Single-line reassurance / disclaimer microcopy strip beneath hero <form> or CTA
      const heroScope =
        [...document.querySelectorAll('[data-hero]')].find(
          (el) => !insideDemo(el) && !el.hasAttribute('data-ui-preview'),
        ) || openingSec;
      if (heroScope) {
        const heroReassureRe =
          /登録不要|アカウント不要|クレカ不要|クレジットカード不要|カード登録不要|カード不要|結果非保存|データ非保存|保存しません|保存されません|受動確認のみ|非侵襲|最短\s*\d+\s*(?:秒|分)で|営業電話なし|いつでも解約|縛りなし|確認範囲と安全性|安全性(?:について|はこちら)|no\s+credit\s+card|no\s+sign[- ]?up|no\s+registration|not\s+stored|passive[- ]only|cancel\s+anytime/i;
        const heroActionEls = [
          ...heroScope.querySelectorAll(
            'form, button:not([data-video-toggle]):not([role="tab"]):not([aria-pressed]), input[type="submit"], input[type="button"], a[class*="btn"], a[class*="cta"], a[class*="button"], a[class*="capsule"], a[class*="primary"]',
          ),
        ].filter((el) => {
          if (
            insideDemo(el) ||
            el.closest('header, nav, footer, aside, dialog, [data-ui-preview], [aria-hidden="true"]')
          ) {
            return false;
          }
          const r = el.getBoundingClientRect();
          return isVisible(el, r);
        });
        if (heroActionEls.length > 0) {
          const formEls = heroActionEls.filter((el) => el.tagName === 'FORM');
          const anchorSet = formEls.length > 0 ? formEls : heroActionEls;
          const actionBottom = Math.min(...anchorSet.map((el) => el.getBoundingClientRect().bottom));
          for (const cand of heroScope.querySelectorAll('p, div, span, small, ul, li')) {
            if (
              insideDemo(cand) ||
              cand.closest(
                'header, nav, footer, aside, dialog, [data-ui-preview], [aria-hidden="true"], h1, h2, h3, h4, h5, h6, button, label',
              )
            ) {
              continue;
            }
            if (['status', 'alert', 'log'].includes(cand.getAttribute('role') || '') || cand.hasAttribute('aria-live')) {
              continue;
            }
            if (heroActionEls.some((act) => act !== cand && act.tagName !== 'FORM' && act.contains(cand))) {
              continue;
            }
            if (cand.querySelector('h1, h2, form, input, select, textarea, button')) continue;
            const cRect = cand.getBoundingClientRect();
            if (!isVisible(cand, cRect)) continue;
            if (cRect.top < actionBottom - 4 || cRect.height > 100) continue;
            const txt = normCopy(cand.innerText || cand.textContent);
            if (!txt || !heroReassureRe.test(txt)) continue;
            out.push({
              rule: 'render-hero-reassurance-clutter',
              severity: 'FAIL',
              viewport: vpLabel,
              message: `Reassurance/disclaimer microcopy "${txt.slice(0, 96)}" sits beneath the hero form/CTA; delete it and leave clean empty air below the input/button`,
            });
            break;
          }
        }
      }
    }

    // 4. Mobile tap targets at 390x844
    if (vpLabel === '390x844') {
      const candidates = [
        ...document.querySelectorAll('button, a[href], [role="button"]'),
      ];
      for (const el of candidates) {
        if (insideDemo(el) || el.closest('[data-ui-preview], [aria-hidden="true"]')) continue;
        const rect = el.getBoundingClientRect();
        if (!isVisible(el, rect)) continue;

        const text = (el.innerText || '').replace(/\s+/g, ' ').trim();
        const isButtonTag = el.tagName === 'BUTTON' || el.getAttribute('role') === 'button';
        const isIconOnly = isButtonTag && text.length === 0;

        if (isIconOnly) {
          if (rect.width < 40 || rect.height < 40) {
            const label = el.getAttribute('aria-label') || el.className || el.tagName.toLowerCase();
            out.push({
              rule: 'render-mobile-tap-target',
              severity: 'WARN',
              viewport: vpLabel,
              message: `Icon-only button "${String(label).slice(0, 32)}" measures ${Math.round(rect.width)}x${Math.round(rect.height)}px at 390x844 (keep >= 40x40px).`,
            });
          }
          continue;
        }

        // Standalone section/card CTA links/buttons outside nav/header/footer/tables/tablists
        if (el.closest('header, nav, footer, table, [role="tablist"], details > summary')) continue;
        const cls = typeof el.className === 'string' ? el.className : '';
        const st = getComputedStyle(el);
        const bgRgba = parseRgba(st.backgroundColor);
        const hasBoxChrome =
          bgRgba[3] > 0.05 ||
          parseFloat(st.borderTopWidth) >= 1 ||
          /(?:^|[\s_-])(?:btn|cta|button)(?=$|[\s_-])/i.test(cls);
        if (!isButtonTag && !hasBoxChrome) continue;
        // Skip inline links embedded inside prose sentences.
        const parentTag = el.parentElement?.tagName;
        if (!isButtonTag && ['P', 'LI', 'DD', 'SMALL', 'SPAN'].includes(parentTag) && !/(?:^|[\s_-])(?:btn|cta|button)(?=$|[\s_-])/i.test(cls)) {
          continue;
        }

        if (rect.height < 40) {
          out.push({
            rule: 'render-mobile-tap-target',
            severity: 'WARN',
            viewport: vpLabel,
            message: `CTA "${text.slice(0, 32)}" is ${Math.round(rect.height)}px tall at 390x844 (keep standalone touch targets >= 40px tall).`,
          });
        }
      }
    }

    return out;
  }, viewportLabel);
}

async function checkFocusVisible(page) {
  // Snapshot resting focus-indicator styles of focusable controls before tabbing.
  const hasFocusable = await page.evaluate(() => {
    const els = [
      ...document.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary'),
    ].filter((el) => {
      if (el.closest('#demo-controls, [data-demo-controls], [aria-hidden="true"]')) return false;
      const st = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 1 && r.height > 1;
    });
    els.forEach((el, idx) => el.setAttribute('data-lh-focus-probe', String(idx)));
    window.__lhRestingFocus = new Map(
      els.map((el) => {
        const st = getComputedStyle(el);
        return [
          el.getAttribute('data-lh-focus-probe'),
          {
            outlineStyle: st.outlineStyle,
            outlineWidth: st.outlineWidth,
            outlineColor: st.outlineColor,
            boxShadow: st.boxShadow,
            borderColor: st.borderColor,
            backgroundColor: st.backgroundColor,
          },
        ];
      }),
    );
    return els.length;
  });

  if (hasFocusable < 2) {
    await page.evaluate(() => {
      document.querySelectorAll('[data-lh-focus-probe]').forEach((el) => el.removeAttribute('data-lh-focus-probe'));
      delete window.__lhRestingFocus;
    });
    return [];
  }

  // Click top-left neutral corner or reset activeElement to body before pressing Tab.
  await page.evaluate(() => {
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur?.();
    }
  });

  const maxTabs = Math.min(10, hasFocusable);
  const seenIds = new Set();
  let tested = 0;
  let visibleRings = 0;

  for (let i = 0; i < maxTabs; i++) {
    await page.keyboard.press('Tab');
    const probe = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      if (el.closest('#demo-controls, [data-demo-controls]')) return { demo: true };
      const id = el.getAttribute('data-lh-focus-probe');
      const rest = id && window.__lhRestingFocus ? window.__lhRestingFocus.get(id) : null;
      const st = getComputedStyle(el);
      const outlineW = parseFloat(st.outlineWidth) || 0;
      const transparentOutline = /rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0(?:\.0+)?\s*\)|transparent/i.test(st.outlineColor || '');
      const hasOutline = st.outlineStyle !== 'none' && (st.outlineStyle === 'auto' || outlineW >= 1) && !transparentOutline;
      const changedShadow = rest ? st.boxShadow !== rest.boxShadow && st.boxShadow !== 'none' : st.boxShadow !== 'none';
      const changedBorder = rest ? st.borderColor !== rest.borderColor : false;
      const changedBg = rest ? st.backgroundColor !== rest.backgroundColor : false;
      return {
        id: id || `${el.tagName}:${(el.textContent || '').trim().slice(0, 20)}`,
        distinct: hasOutline || changedShadow || changedBorder || changedBg,
      };
    });
    if (!probe || probe.demo || seenIds.has(probe.id)) continue;
    seenIds.add(probe.id);
    tested++;
    if (probe.distinct) visibleRings++;
  }

  await page.evaluate(() => {
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur?.();
    }
    document.querySelectorAll('[data-lh-focus-probe]').forEach((el) => el.removeAttribute('data-lh-focus-probe'));
    delete window.__lhRestingFocus;
  });

  if (tested >= 2 && visibleRings < tested / 2) {
    return [
      {
        rule: 'render-focus-visible-missing',
        severity: 'WARN',
        viewport: '1440x900',
        message: `Only ${visibleRings} of ${tested} tabbed controls showed a distinct :focus-visible outline, box-shadow, or border change.`,
      },
    ];
  }
  return [];
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function renderContactSheetPng(browser, outPath, { targetLabel, status, findings, shots }) {
  const sheetPage = await browser.newPage({ viewport: { width: 1560, height: 960 }, deviceScaleFactor: 1 });
  try {
    const badges = findings.length
      ? findings
          .map(
            (f) =>
              `<div class="finding finding--${f.severity.toLowerCase()}"><span class="sev">${escapeHtml(f.severity)}</span><code>${escapeHtml(f.rule)}</code><span>${escapeHtml(f.message)}</span></div>`,
          )
          .join('')
      : '<div class="finding finding--pass"><span class="sev">PASS</span><span>FAIL 0 / WARN 0 across 1440x900 and 390x844 viewports</span></div>';

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 28px; background: #eceef2; color: #131720; font: 13px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  header { display: flex; align-items: center; justify-content: space-between; background: #fff; border: 1px solid #d5dae2; border-radius: 8px; padding: 14px 20px; margin-bottom: 16px; }
  h1 { margin: 0; font-size: 16px; }
  .badge { font-weight: 700; padding: 4px 12px; border-radius: 999px; font-size: 12px; }
  .badge--pass { background: #e3f5ea; color: #116336; }
  .badge--fail { background: #fde8ea; color: #a61b29; }
  .findings { display: flex; flex-direction: column; gap: 6px; margin-bottom: 18px; }
  .finding { display: flex; align-items: center; gap: 10px; background: #fff; border: 1px solid #d5dae2; border-radius: 6px; padding: 8px 12px; font-size: 12.5px; }
  .finding .sev { font-weight: 700; font-size: 11px; padding: 2px 7px; border-radius: 4px; flex: none; }
  .finding--fail .sev { background: #fde8ea; color: #a61b29; }
  .finding--warn .sev { background: #fef3dc; color: #8a5300; }
  .finding--waiv .sev { background: #eef1f6; color: #4e5668; }
  .finding--pass .sev { background: #e3f5ea; color: #116336; }
  .cols { display: grid; grid-template-columns: 1.55fr 1fr; gap: 20px; align-items: start; }
  .panel { background: #fff; border: 1px solid #d5dae2; border-radius: 8px; padding: 14px; display: flex; flex-direction: column; gap: 14px; }
  .panel h2 { margin: 0; font-size: 13px; color: #4a5264; text-transform: uppercase; letter-spacing: 0.05em; }
  .shot-block span { display: block; font-size: 11.5px; color: #5b6375; margin-bottom: 6px; font-weight: 600; }
  .shot-block img { width: 100%; height: auto; display: block; border: 1px solid #dfe3eb; border-radius: 4px; }
  .mobile-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: start; }
</style>
</head>
<body>
  <header>
    <h1>Render Contact Sheet — ${escapeHtml(targetLabel)}</h1>
    <span class="badge badge--${status === 'PASS' ? 'pass' : 'fail'}">${escapeHtml(status)}</span>
  </header>
  <section class="findings">${badges}</section>
  <div class="cols">
    <section class="panel">
      <h2>Desktop 1440×900</h2>
      <div class="shot-block">
        <span>First View (1440×900)</span>
        <img src="data:image/png;base64,${shots.desktopFold.toString('base64')}" alt="Desktop first view">
      </div>
      <div class="shot-block">
        <span>Full Page (1440px wide${shots.desktopClipped ? ` · top 12000 of ${shots.desktopHeight}px` : ''})</span>
        <img src="data:image/png;base64,${shots.desktopFull.toString('base64')}" alt="Desktop full page">
      </div>${shots.desktopBottom ? `
      <div class="shot-block">
        <span>Bottom CTA &amp; Footer (1440px · y=${shots.desktopHeight - shots.desktopBottomH}..${shots.desktopHeight}px)</span>
        <img src="data:image/png;base64,${shots.desktopBottom.toString('base64')}" alt="Desktop bottom and footer">
      </div>` : ''}
    </section>
    <section class="panel">
      <h2>Mobile 390×844</h2>
      <div class="mobile-pair">
        <div class="shot-block">
          <span>First View (390×844)</span>
          <img src="data:image/png;base64,${shots.mobileFold.toString('base64')}" alt="Mobile first view">
        </div>
        <div class="shot-block">
          <span>Full Page (390px wide${shots.mobileClipped ? ` · top 12000 of ${shots.mobileHeight}px` : ''})</span>
          <img src="data:image/png;base64,${shots.mobileFull.toString('base64')}" alt="Mobile full page">
        </div>
      </div>${shots.mobileBottom ? `
      <div class="shot-block">
        <span>Bottom CTA &amp; Footer (390px · y=${shots.mobileHeight - shots.mobileBottomH}..${shots.mobileHeight}px)</span>
        <img src="data:image/png;base64,${shots.mobileBottom.toString('base64')}" alt="Mobile bottom and footer">
      </div>` : ''}
    </section>
  </div>
</body>
</html>`;

    await sheetPage.setContent(html, { waitUntil: 'load' });
    await sheetPage.evaluate(() => Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => {}))));
    const absOut = resolve(outPath);
    mkdirSync(dirname(absOut), { recursive: true });
    await sheetPage.screenshot({ path: absOut, fullPage: true });
  } finally {
    await sheetPage.close();
  }
}

async function renderMotionStripPng(browser, targetUrl, outPath, targetLabel) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
  });
  const mPage = await context.newPage();
  const frames = [];

  try {
    await mPage.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await mPage.waitForLoadState('load', { timeout: 8000 }).catch(() => {});

    const choreoInfo = await mPage.evaluate(() => {
      const el = document.querySelector('[data-choreo], [data-part^="X"]');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const top = Math.max(0, window.scrollY + r.top - 120);
      const span = Math.max(400, Math.min(2400, r.height));
      return { top, span };
    });

    if (choreoInfo) {
      // 8 entrance frames (0..900ms) + 8 scroll choreography frames across [data-choreo]
      for (let i = 0; i < 8; i++) {
        const t = Math.round((i * 900) / 7);
        await mPage.evaluate((ms) => {
          for (const anim of document.getAnimations()) {
            try { anim.currentTime = ms; } catch {}
          }
        }, t);
        if (i > 0) await mPage.waitForTimeout(45);
        const buf = await mPage.screenshot({ fullPage: false });
        frames.push({ index: i + 1, label: `t=${t}ms · y=0px`, buf });
      }
      for (let i = 0; i < 8; i++) {
        const y = Math.round(choreoInfo.top + (choreoInfo.span * i) / 7);
        await mPage.evaluate((scrollTop) => {
          window.scrollTo({ top: scrollTop, behavior: 'instant' });
          window.dispatchEvent(new Event('scroll'));
        }, y);
        await mPage.waitForTimeout(50);
        const buf = await mPage.screenshot({ fullPage: false });
        frames.push({ index: 9 + i, label: `choreo · y=${y}px`, buf });
      }
    } else {
      // 16 entrance frames across 0ms..900ms
      for (let i = 0; i < 16; i++) {
        const t = Math.round((i * 900) / 15);
        await mPage.evaluate((ms) => {
          for (const anim of document.getAnimations()) {
            try { anim.currentTime = ms; } catch {}
          }
        }, t);
        if (i > 0) await mPage.waitForTimeout(40);
        const buf = await mPage.screenshot({ fullPage: false });
        frames.push({ index: i + 1, label: `t=${t}ms`, buf });
      }
    }
  } finally {
    await context.close();
  }

  const stripPage = await browser.newPage({ viewport: { width: 1600, height: 1080 }, deviceScaleFactor: 1 });
  try {
    const cells = frames
      .map(
        (f) => `<figure class="cell">
          <img src="data:image/png;base64,${f.buf.toString('base64')}" alt="Frame ${f.index}">
          <figcaption><strong>#${String(f.index).padStart(2, '0')}</strong><span>${escapeHtml(f.label)}</span></figcaption>
        </figure>`,
      )
      .join('');

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; background: #12151c; color: #e8ecf4; font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; }
  header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; padding-bottom: 10px; border-bottom: 1px solid #282e3d; }
  h1 { margin: 0; font-size: 14px; font-weight: 600; }
  .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
  .cell { margin: 0; background: #1b202b; border: 1px solid #2c3344; border-radius: 6px; overflow: hidden; }
  .cell img { width: 100%; height: auto; display: block; }
  .cell figcaption { display: flex; justify-content: space-between; padding: 6px 10px; color: #a7b0c3; font-size: 11px; }
  .cell strong { color: #ffffff; }
</style>
</head>
<body>
  <header>
    <h1>Chronophotography Motion Strip (4×4 · 0ms..900ms) — ${escapeHtml(targetLabel)}</h1>
    <span>1440×900 · prefers-reduced-motion: no-preference</span>
  </header>
  <div class="grid">${cells}</div>
</body>
</html>`;

    await stripPage.setContent(html, { waitUntil: 'load' });
    const absOut = resolve(outPath);
    mkdirSync(dirname(absOut), { recursive: true });
    await stripPage.screenshot({ path: absOut, fullPage: true });
  } finally {
    await stripPage.close();
  }
}

async function captureViewportSlices(page, absDir, prefix, vh, maxSlices) {
  const paths = [];
  const maxScroll = await page.evaluate(() =>
    Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
  );
  const stride = Math.max(1, Math.round(vh * 0.85));
  const stops = [0];
  if (maxScroll > 0) {
    for (let idx = 1; idx < maxSlices; idx++) {
      const nextY = Math.min(maxScroll, idx * stride);
      if (nextY > stops[stops.length - 1]) {
        stops.push(nextY);
      }
      if (nextY >= maxScroll) break;
    }
    if (stops.length === maxSlices && stops[stops.length - 1] < maxScroll) {
      stops[stops.length - 1] = maxScroll;
    }
  }
  for (let i = 0; i < stops.length; i++) {
    const y = stops[i];
    await page.evaluate((scrollTop) => {
      window.scrollTo({ top: scrollTop, behavior: 'instant' });
      window.dispatchEvent(new Event('scroll'));
    }, y);
    await page.waitForTimeout(80);
    const num = String(i + 1).padStart(2, '0');
    const fileName = i === 0 ? `${prefix}-${num}-fold.png` : `${prefix}-${num}.png`;
    const outFile = join(absDir, fileName);
    await page.screenshot({ path: outFile, fullPage: false });
    paths.push(outFile);
  }
  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  });
  await page.waitForTimeout(40);
  return paths;
}

export async function renderCheck(
  target,
  { contactSheet = null, motionStrip = null, slicesDir = null, settleMs = 0, allow = [] } = {},
) {
  const settledDelayMs = Number.isFinite(Number(settleMs))
    ? Math.min(15000, Math.max(0, Math.round(Number(settleMs))))
    : 0;
  const isRemoteUrl = /^https?:\/\//i.test(target) || /^[a-z][a-z0-9+.-]*:/i.test(target);
  let serverHandle = null;
  let targetUrl;
  let targetLabel;

  if (isRemoteUrl && !existsSync(target)) {
    const check = validateSnapshotUrl(target);
    if (!check.ok) {
      const err = new Error(`SSRF guard rejected URL: ${check.reason}`);
      err.exitCode = 2;
      throw err;
    }
    targetUrl = check.url;
    targetLabel = check.url;
  } else {
    serverHandle = await startLocalFileServer(target);
    targetUrl = serverHandle.url;
    targetLabel = basename(resolve(target));
  }

  const chromium = await loadChromium();
  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    if (!serverHandle) {
      await page.route('**/*', async (route) => {
        const reqUrl = route.request().url();
        if (reqUrl.startsWith('data:') || reqUrl.startsWith('blob:')) {
          await route.continue();
          return;
        }
        const verdict = validateSnapshotUrl(reqUrl);
        if (!verdict.ok) {
          await route.abort('accessdenied');
          return;
        }
        await route.continue();
      });
    }

    const rawFindings = [];
    const seenRuntimeErrors = new Set();
    const failedUrls = [];
    const failedResourceEntries = [];
    const pendingConsoleErrors = [];

    page.on('response', (res) => {
      const status = res.status();
      if (status < 400) return;
      const url = res.url();
      if (isIgnorableConsoleError(`${status} ${res.statusText()}`, url)) return;
      const label = `${status}${res.statusText() ? ` (${res.statusText()})` : ''} — ${url}`;
      failedUrls.push(`${status} ${url}`);
      failedResourceEntries.push({ kind: 'response', status, statusText: res.statusText() || '', url, label, reported: false });
    });

    page.on('requestfailed', (req) => {
      const url = req.url();
      const errText = req.failure()?.errorText || 'requestfailed';
      if (/ERR_ABORTED/i.test(errText)) return;
      if (isIgnorableConsoleError(errText, url)) return;
      failedUrls.push(`${errText} ${url}`);
      failedResourceEntries.push({ kind: 'requestfailed', status: 0, statusText: errText, url, label: `${errText} — ${url}`, reported: false });
    });

    page.on('pageerror', (err) => {
      const msg = String(err?.message || err).trim();
      if (!seenRuntimeErrors.has(msg)) {
        seenRuntimeErrors.add(msg);
        rawFindings.push({
          rule: 'render-page-error',
          severity: 'FAIL',
          line: 1,
          viewport: 'runtime',
          message: `Uncaught pageerror: ${msg.slice(0, 240)}`,
        });
      }
    });

    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      const locUrl = msg.location()?.url || '';
      if (isIgnorableConsoleError(text, locUrl)) return;
      pendingConsoleErrors.push({ text, locUrl });
    });

    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
    await page.waitForLoadState('networkidle', { timeout: 2000 }).catch(() => {});
    if (settledDelayMs > 0) {
      await page.waitForTimeout(settledDelayMs);
    }
    await activateScrollReveals(page);

    const desktopFindings = await inspectViewportDom(page, '1440x900');
    const focusFindings = await checkFocusVisible(page);
    rawFindings.push(...desktopFindings, ...focusFindings);

    const absSlicesDir = slicesDir ? resolve(slicesDir) : null;
    const writtenSlicePaths = [];
    if (absSlicesDir) {
      mkdirSync(absSlicesDir, { recursive: true });
      for (const entry of readdirSync(absSlicesDir)) {
        if (/^(?:desktop|mobile)-\d+(?:-fold)?\.png$/i.test(entry)) {
          try { unlinkSync(join(absSlicesDir, entry)); } catch {}
        }
      }
    }

    const shots = {};
    if (contactSheet) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      shots.desktopFold = await page.screenshot({ fullPage: false });
      const dHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      shots.desktopHeight = dHeight;
      if (dHeight > 12000) {
        shots.desktopClipped = true;
        shots.desktopFull = await page.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: 1440, height: 12000 } });
        const bH = Math.min(1800, dHeight);
        shots.desktopBottomH = bH;
        shots.desktopBottom = await page.screenshot({ fullPage: true, clip: { x: 0, y: dHeight - bH, width: 1440, height: bH } });
      } else {
        shots.desktopFull = await page.screenshot({ fullPage: true });
      }
    }
    if (absSlicesDir) {
      const dSlices = await captureViewportSlices(page, absSlicesDir, 'desktop', 900, 12);
      writtenSlicePaths.push(...dSlices);
    }

    // Mobile 390x844 evaluation
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(180);
    await activateScrollReveals(page);

    const mobileFindings = await inspectViewportDom(page, '390x844');

    // Reconcile console resource errors with exact failing HTTP response / requestfailed URLs.
    for (const ce of pendingConsoleErrors) {
      const isResourceLoadErr = /failed to load resource/i.test(ce.text);
      if (isResourceLoadErr) {
        let matched = [];
        if (ce.locUrl) {
          matched = failedResourceEntries.filter((e) => e.url === ce.locUrl);
        }
        if (!matched.length) {
          const statusMatch = /\bstatus of (\d{3})\b/i.exec(ce.text);
          if (statusMatch) {
            const code = Number(statusMatch[1]);
            matched = failedResourceEntries.filter((e) => !e.reported && e.status === code);
          }
        }
        if (!matched.length) {
          matched = failedResourceEntries.filter((e) => !e.reported);
        }
        if (matched.length) {
          for (const m of matched) m.reported = true;
          const urlList = [...new Set(matched.map((m) => m.url))];
          const detail = matched[0].status
            ? `${matched[0].status}${matched[0].statusText ? ` (${matched[0].statusText})` : ''} — ${urlList.join(', ')}`
            : `${ce.text} — ${urlList.join(', ')}`;
          const key = `res|${detail}`;
          if (!seenRuntimeErrors.has(key)) {
            seenRuntimeErrors.add(key);
            rawFindings.push({
              rule: 'render-page-error',
              severity: 'FAIL',
              line: 1,
              viewport: 'runtime',
              message: `Console error: ${detail}`,
              excerpt: urlList.join(', '),
            });
          }
          continue;
        }
        if (ce.locUrl) {
          const detail = `${ce.text.slice(0, 200)} — ${ce.locUrl}`;
          if (!seenRuntimeErrors.has(detail)) {
            seenRuntimeErrors.add(detail);
            rawFindings.push({
              rule: 'render-page-error',
              severity: 'FAIL',
              line: 1,
              viewport: 'runtime',
              message: `Console error: ${detail}`,
              excerpt: ce.locUrl,
            });
          }
          continue;
        }
      }

      const key = `${ce.text}|${ce.locUrl}`;
      if (!seenRuntimeErrors.has(key)) {
        seenRuntimeErrors.add(key);
        rawFindings.push({
          rule: 'render-page-error',
          severity: 'FAIL',
          line: 1,
          viewport: 'runtime',
          message: `Console error: ${ce.text.slice(0, 240)}${ce.locUrl && !ce.text.includes(ce.locUrl) ? ` (${ce.locUrl})` : ''}`,
          ...(ce.locUrl ? { excerpt: ce.locUrl } : {}),
        });
      }
    }

    for (const entry of failedResourceEntries) {
      if (entry.reported) continue;
      entry.reported = true;
      const key = `res|${entry.label}`;
      if (!seenRuntimeErrors.has(key)) {
        seenRuntimeErrors.add(key);
        rawFindings.push({
          rule: 'render-page-error',
          severity: 'FAIL',
          line: 1,
          viewport: 'runtime',
          message: `Failed to load resource: ${entry.label}`,
          excerpt: `${entry.status ? `${entry.status} ` : ''}${entry.url}`,
        });
      }
    }

    const seenFindingKeys = new Set();
    const dedupedRaw = [];
    for (const f of [...rawFindings, ...mobileFindings]) {
      if (
        f.viewport === '390x844' &&
        f.rule === 'render-invisible-logo-or-text' &&
        dedupedRaw.some((x) => x.rule === 'render-invisible-logo-or-text')
      ) {
        continue;
      }
      const key = `${f.rule}|${f.viewport || ''}|${f.message}`;
      if (seenFindingKeys.has(key)) continue;
      seenFindingKeys.add(key);
      dedupedRaw.push(f);
    }

    if (contactSheet) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      shots.mobileFold = await page.screenshot({ fullPage: false });
      const mHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      shots.mobileHeight = mHeight;
      if (mHeight > 12000) {
        shots.mobileClipped = true;
        shots.mobileFull = await page.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: 390, height: 12000 } });
        const bH = Math.min(1688, mHeight);
        shots.mobileBottomH = bH;
        shots.mobileBottom = await page.screenshot({ fullPage: true, clip: { x: 0, y: mHeight - bH, width: 390, height: bH } });
      } else {
        shots.mobileFull = await page.screenshot({ fullPage: true });
      }
    }
    if (absSlicesDir) {
      const mSlices = await captureViewportSlices(page, absSlicesDir, 'mobile', 844, 10);
      writtenSlicePaths.push(...mSlices);
    }

    await context.close();

    const allowed = new Set(allow);
    const ORDER = { FAIL: 0, WARN: 1, WAIV: 2 };
    const findings = dedupedRaw
      .map((f) => ({
        line: 1,
        ...f,
        severity: allowed.has(f.rule) ? 'WAIV' : f.severity,
      }))
      .sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);

    const summary = {
      fail: findings.filter((f) => f.severity === 'FAIL').length,
      warn: findings.filter((f) => f.severity === 'WARN').length,
      waived: findings.filter((f) => f.severity === 'WAIV').length,
    };
    const status = summary.fail > 0 ? 'FAIL' : 'PASS';

    if (contactSheet) {
      await renderContactSheetPng(browser, contactSheet, { targetLabel, status, findings, shots });
    }
    if (motionStrip) {
      await renderMotionStripPng(browser, targetUrl, motionStrip, targetLabel);
    }

    return {
      target: serverHandle ? resolve(target) : targetUrl,
      status,
      summary,
      findings,
      slices: writtenSlicePaths,
    };
  } finally {
    await browser.close();
    if (serverHandle) await serverHandle.close();
  }
}

function parseSettleMs(raw) {
  if (raw === undefined || raw === null || !/^\d+$/.test(String(raw).trim())) {
    throw new Error('--settle-ms requires an integer between 0 and 15000.');
  }
  return Math.min(15000, Math.max(0, Number(String(raw).trim())));
}

function parseCliArgs(argv) {
  const opts = {
    target: null,
    contactSheet: null,
    slicesDir: null,
    motionStrip: null,
    settleMs: 0,
    json: false,
    help: false,
    allow: new Set(),
  };
  const addAllow = (val) => {
    if (!val || val.startsWith('-')) throw new Error('--allow requires a rule ID list.');
    for (const id of val.split(',').map((s) => s.trim()).filter(Boolean)) {
      if (!RENDER_RULES.includes(id)) throw new Error(`Unknown render rule ID for --allow: ${id}`);
      opts.allow.add(id);
    }
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--settle-ms') {
      opts.settleMs = parseSettleMs(argv[++i]);
    } else if (a.startsWith('--settle-ms=')) {
      opts.settleMs = parseSettleMs(a.slice('--settle-ms='.length));
    } else if (a === '--contact-sheet') {
      opts.contactSheet = argv[++i];
      if (!opts.contactSheet || opts.contactSheet.startsWith('-')) throw new Error('--contact-sheet requires a PNG path.');
    } else if (a.startsWith('--contact-sheet=')) {
      opts.contactSheet = a.slice('--contact-sheet='.length);
      if (!opts.contactSheet) throw new Error('--contact-sheet requires a PNG path.');
    } else if (a === '--slices-dir') {
      opts.slicesDir = argv[++i];
      if (!opts.slicesDir || opts.slicesDir.startsWith('-')) throw new Error('--slices-dir requires a directory path.');
    } else if (a.startsWith('--slices-dir=')) {
      opts.slicesDir = a.slice('--slices-dir='.length);
      if (!opts.slicesDir) throw new Error('--slices-dir requires a directory path.');
    } else if (a === '--motion-strip') {
      opts.motionStrip = argv[++i];
      if (!opts.motionStrip || opts.motionStrip.startsWith('-')) throw new Error('--motion-strip requires a PNG path.');
    } else if (a.startsWith('--motion-strip=')) {
      opts.motionStrip = a.slice('--motion-strip='.length);
    } else if (a === '--allow') {
      addAllow(argv[++i]);
    } else if (a.startsWith('--allow=')) {
      addAllow(a.slice('--allow='.length));
    } else if (a.startsWith('-')) {
      throw new Error(`Unknown option: ${a}`);
    } else if (!opts.target) {
      opts.target = a;
    } else {
      throw new Error(`Unexpected extra argument: ${a}`);
    }
  }
  if (!opts.help && !opts.target) {
    throw new Error('Expected <html-file-or-url> positional argument.');
  }
  return opts;
}

export async function main(argv = process.argv.slice(2)) {
  let opts;
  try {
    opts = parseCliArgs(argv);
  } catch (err) {
    console.error(`${err.message}\n\n${USAGE}`);
    process.exitCode = 2;
    return;
  }
  if (opts.help) {
    console.log(USAGE);
    return;
  }

  try {
    const res = await renderCheck(opts.target, {
      contactSheet: opts.contactSheet,
      slicesDir: opts.slicesDir,
      motionStrip: opts.motionStrip,
      settleMs: opts.settleMs,
      allow: [...opts.allow],
    });
    if (opts.json) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      for (const f of res.findings) {
        console.log(`${f.severity.padEnd(4)} ${f.rule} (${f.viewport || 'render'}): ${f.message}`);
        if (f.excerpt) console.log(`     ${f.excerpt}`);
      }
      const s = res.summary;
      console.log(`\n${res.target}\nFAIL ${s.fail} / WARN ${s.warn}${s.waived ? ` / WAIV ${s.waived}` : ''}`);
      if (opts.slicesDir) {
        console.log(`RENDER_SLICES_DIR\t${resolve(opts.slicesDir)}\tcount=${res.slices.length}`);
      }
      console.log(`RENDER_CHECK_SUMMARY\t${res.status}\tfail=${s.fail}\twarn=${s.warn}`);
    }
    process.exitCode = res.summary.fail > 0 ? 1 : 0;
  } catch (err) {
    console.error(err.message);
    process.exitCode = err.exitCode || 2;
  }
}

const invokedPath = (() => {
  try { return process.argv[1] ? pathToFileURL(realpathSync(process.argv[1])).href : ''; } catch { return ''; }
})();
if (invokedPath === import.meta.url) {
  await main();
}
