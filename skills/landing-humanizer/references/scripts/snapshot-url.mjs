#!/usr/bin/env node
// snapshot-url.mjs
// Renders a live or localhost URL in headless Chromium, scrolls through lazy sections,
// inlines accessible CSSOM rules, resolves responsive <img src>, strips <script> tags
// for clean offline static analysis, and optionally saves desktop/mobile full-page PNGs.
//
// Usage:
//   node snapshot-url.mjs <url> <out.html> [--screenshot <out-1440.png>] [--mobile-screenshot <out-390.png>]
// Exit codes:
//   0 = snapshot saved
//   2 = usage error, SSRF safety block, or navigation/write error
//   3 = Playwright unavailable

import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadChromium } from './playwright-loader.mjs';

const USAGE = `Usage: node snapshot-url.mjs <url> <out.html> [--screenshot <out-1440.png>] [--mobile-screenshot <out-390.png>]

Options:
  --screenshot <path>         Save a 1440x900 full-page PNG screenshot.
  --mobile-screenshot <path>  Save a 390x844 full-page PNG screenshot.
  -h, --help                  Show this help.

SSRF Policy:
  Allows http://localhost*, http://127.0.0.1*, http://[::1]*, and public http(s):// hosts.
  Rejects file:, data:, javascript:, and link-local / cloud metadata endpoints (exit 2).`;

const BLOCKED_METADATA_HOSTS = new Set([
  '100.100.100.200',
  'metadata.google.internal',
  'metadata',
  'metadata.azure.com',
  'instance-data',
  '0.0.0.0',
  '::',
]);

export function validateSnapshotUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, reason: 'URL is empty.' };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: `Invalid URL: ${rawUrl}` };
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== 'http:' && protocol !== 'https:') {
    return { ok: false, reason: `Blocked URL scheme "${protocol}" (only http: and https: are allowed).` };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) {
    return { ok: false, reason: `Missing hostname in URL: ${rawUrl}` };
  }

  // Explicitly allow local development loopback addresses.
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === '::1' ||
    host === '0:0:0:0:0:0:0:1' ||
    /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)
  ) {
    return { ok: true, url: parsed.href };
  }

  // Reject cloud metadata & link-local endpoints (IPv4, IPv6, IPv6-mapped IPv4).
  if (
    BLOCKED_METADATA_HOSTS.has(host) ||
    host.endsWith('.metadata.google.internal') ||
    /^169\.254\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^fe[89ab][0-9a-f]:/i.test(host) ||
    /^::ffff:(?:169\.254\.|a9fe:|100\.100\.100\.200|6464:64c8|0\.0\.0\.0|0:0)/i.test(host)
  ) {
    return { ok: false, reason: `Blocked link-local or cloud metadata host "${parsed.hostname}".` };
  }

  return { ok: true, url: parsed.href };
}

export function parseArgs(argv) {
  const opts = { url: null, outHtml: null, screenshot: null, mobileScreenshot: null, help: false };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--screenshot') {
      const val = argv[++i];
      if (!val || val.startsWith('-')) throw new Error('--screenshot requires an output file path.');
      opts.screenshot = val;
    } else if (arg.startsWith('--screenshot=')) {
      opts.screenshot = arg.slice('--screenshot='.length);
      if (!opts.screenshot) throw new Error('--screenshot requires an output file path.');
    } else if (arg === '--mobile-screenshot') {
      const val = argv[++i];
      if (!val || val.startsWith('-')) throw new Error('--mobile-screenshot requires an output file path.');
      opts.mobileScreenshot = val;
    } else if (arg.startsWith('--mobile-screenshot=')) {
      opts.mobileScreenshot = arg.slice('--mobile-screenshot='.length);
      if (!opts.mobileScreenshot) throw new Error('--mobile-screenshot requires an output file path.');
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  if (!opts.help) {
    if (positional.length !== 2) {
      throw new Error('Expected <url> and <out.html> positional arguments.');
    }
    [opts.url, opts.outHtml] = positional;
  }
  return opts;
}

async function scrollPageBounded(page, maxDurationMs = 7500) {
  await page.evaluate(async (budgetMs) => {
    const started = Date.now();
    const step = 480;
    const delay = (ms) => new Promise((r) => setTimeout(r, ms));
    let y = 0;
    while (Date.now() - started < budgetMs) {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (y >= maxScroll) break;
      y = Math.min(maxScroll, y + step);
      window.scrollTo({ top: y, behavior: 'instant' });
      await delay(110);
    }
    await delay(180);
    window.scrollTo({ top: 0, behavior: 'instant' });
    await delay(160);
  }, maxDurationMs);
}

async function serializeCleanSnapshot(page) {
  return page.evaluate(() => {
    const clone = document.documentElement.cloneNode(true);
    const toAbs = (raw) => {
      if (!raw) return raw;
      const trimmed = raw.trim();
      if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:') || trimmed.startsWith('#')) {
        return trimmed;
      }
      try {
        return new URL(trimmed, document.baseURI).href;
      } catch {
        return trimmed;
      }
    };

    // Resolve live <img currentSrc> onto cloned <img> nodes.
    const liveImgs = [...document.querySelectorAll('img')];
    const clonedImgs = [...clone.querySelectorAll('img')];
    for (let i = 0; i < Math.min(liveImgs.length, clonedImgs.length); i++) {
      const chosen = liveImgs[i].currentSrc || liveImgs[i].getAttribute('src') || '';
      if (chosen) clonedImgs[i].setAttribute('src', toAbs(chosen));
      if (clonedImgs[i].hasAttribute('srcset')) {
        const srcset = clonedImgs[i].getAttribute('srcset') || '';
        const resolvedSet = srcset
          .split(',')
          .map((part) => {
            const tokens = part.trim().split(/\s+/);
            if (!tokens[0]) return '';
            tokens[0] = toAbs(tokens[0]);
            return tokens.join(' ');
          })
          .filter(Boolean)
          .join(', ');
        if (resolvedSet) clonedImgs[i].setAttribute('srcset', resolvedSet);
      }
    }

    // Resolve <video poster/src> and <source src> to absolute URLs.
    for (const el of clone.querySelectorAll('video[poster], video[src], source[src]')) {
      if (el.hasAttribute('poster')) el.setAttribute('poster', toAbs(el.getAttribute('poster')));
      if (el.hasAttribute('src')) el.setAttribute('src', toAbs(el.getAttribute('src')));
    }

    // Collect accessible CSS rules from external <link> sheets, CSSOM-injected <style> tags, and adoptedStyleSheets.
    const cssChunks = [];
    const inlinedLinkHrefs = new Set();
    const sheets = [
      ...Array.from(document.styleSheets || []),
      ...Array.from(document.adoptedStyleSheets || []),
    ];

    for (const sheet of sheets) {
      const owner = sheet.ownerNode;
      const isNonEmptyInlineStyle =
        owner && owner.nodeName === 'STYLE' && (owner.textContent || '').trim().length > 0;
      if (isNonEmptyInlineStyle) continue;
      try {
        const rules = sheet.cssRules;
        if (!rules || !rules.length) continue;
        const text = Array.from(rules).map((r) => r.cssText).join('\n');
        if (text.trim()) {
          cssChunks.push(text);
          if (owner && owner.nodeName === 'LINK' && owner.getAttribute('href')) {
            inlinedLinkHrefs.add(owner.getAttribute('href'));
          }
        }
      } catch {
        // Cross-origin stylesheet without CORS headers; keep original <link> tag.
      }
    }

    // Remove <link rel="stylesheet"> tags whose rules were already inlined, and resolve remaining <link href>.
    for (const link of [...clone.querySelectorAll('link')]) {
      const rel = (link.getAttribute('rel') || '').toLowerCase();
      const asAttr = (link.getAttribute('as') || '').toLowerCase();
      const href = link.getAttribute('href') || '';
      if (rel === 'modulepreload' || (rel === 'preload' && asAttr === 'script')) {
        link.remove();
        continue;
      }
      if (rel.split(/\s+/).includes('stylesheet') && inlinedLinkHrefs.has(href)) {
        link.remove();
        continue;
      }
      if (href) link.setAttribute('href', toAbs(href));
    }

    if (cssChunks.length > 0) {
      const head = clone.querySelector('head') || clone;
      const styleEl = document.createElement('style');
      styleEl.setAttribute('data-snapshotted-css', 'true');
      styleEl.textContent = `\n${cssChunks.join('\n\n')}\n`;
      head.appendChild(styleEl);
    }

    // Strip all <script> tags so offline static analysis inspects DOM + CSS without runtime chunk errors.
    for (const script of [...clone.querySelectorAll('script')]) {
      script.remove();
    }

    return `<!doctype html>\n${clone.outerHTML}\n`;
  });
}

export async function snapshotUrl({ url, outHtml, screenshot = null, mobileScreenshot = null }) {
  const check = validateSnapshotUrl(url);
  if (!check.ok) {
    const err = new Error(`SSRF guard rejected URL: ${check.reason}`);
    err.exitCode = 2;
    throw err;
  }

  const chromium = await loadChromium();
  const browser = await chromium.launch({ headless: true });
  let ssrfRedirectReason = null;

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    // Enforce SSRF policy on every navigation redirect and subresource request.
    await page.route('**/*', async (route) => {
      const reqUrl = route.request().url();
      if (reqUrl.startsWith('data:') || reqUrl.startsWith('blob:')) {
        await route.continue();
        return;
      }
      const verdict = validateSnapshotUrl(reqUrl);
      if (!verdict.ok) {
        if (route.request().isNavigationRequest() && route.request().frame() === page.mainFrame()) {
          ssrfRedirectReason = verdict.reason;
        }
        await route.abort('accessdenied');
        return;
      }
      await route.continue();
    });

    await page.goto(check.url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    if (ssrfRedirectReason) {
      const err = new Error(`SSRF guard blocked navigation redirect: ${ssrfRedirectReason}`);
      err.exitCode = 2;
      throw err;
    }
    await page.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
    await page.waitForLoadState('networkidle', { timeout: 2500 }).catch(() => {});

    // Final post-navigation URL check.
    const finalCheck = validateSnapshotUrl(page.url());
    if (!finalCheck.ok) {
      const err = new Error(`SSRF guard rejected final page URL: ${finalCheck.reason}`);
      err.exitCode = 2;
      throw err;
    }

    await scrollPageBounded(page, 7500);
    await page.waitForLoadState('networkidle', { timeout: 1500 }).catch(() => {});

    if (screenshot) {
      const shotPath = resolve(screenshot);
      mkdirSync(dirname(shotPath), { recursive: true });
      await page.screenshot({ path: shotPath, fullPage: true });
    }

    const html = await serializeCleanSnapshot(page);
    const outPath = resolve(outHtml);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, html, 'utf8');

    if (mobileScreenshot) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(250);
      const mobilePath = resolve(mobileScreenshot);
      mkdirSync(dirname(mobilePath), { recursive: true });
      await page.screenshot({ path: mobilePath, fullPage: true });
    }

    return { url: page.url(), outHtml: outPath };
  } finally {
    await browser.close();
  }
}

export async function main(argv = process.argv.slice(2)) {
  let opts;
  try {
    opts = parseArgs(argv);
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
    const res = await snapshotUrl(opts);
    console.log(`SNAPSHOT_URL_OK\t${res.url}\t${res.outHtml}`);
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
