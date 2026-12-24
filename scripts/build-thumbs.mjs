#!/usr/bin/env node
// build-thumbs.mjs
// Renders 16:10 visual thumbnails (640x400 JPEG) for every showcase and every [data-part]
// listed in catalog.json into skills/landing-humanizer/references/thumbs/, then re-runs build-pages.mjs.
//
// Usage:
//   node scripts/build-thumbs.mjs

import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadChromium } from '../skills/landing-humanizer/references/scripts/playwright-loader.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REFS = join(REPO_ROOT, 'skills/landing-humanizer/references');
const SITE_DIR = join(REPO_ROOT, '_site');
const THUMBS_DIR = join(REFS, 'thumbs');
const chromium = await loadChromium();

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.mp4': 'video/mp4',
};

execFileSync(process.execPath, [join(REPO_ROOT, 'scripts/build-pages.mjs'), '--no-trials'], { stdio: 'inherit' });
mkdirSync(THUMBS_DIR, { recursive: true });
const catalog = JSON.parse(readFileSync(join(REFS, 'catalog.json'), 'utf8'));

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const target = resolve(SITE_DIR, '.' + normalize(decodeURIComponent(url.pathname)));
  if (!target.startsWith(SITE_DIR) || !existsSync(target) || !statSync(target).isFile()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { 'content-type': MIME[extname(target).toLowerCase()] || 'application/octet-stream' });
  res.end(readFileSync(target));
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();

  const hideOverlay = async (padParts = false) => {
    await page.addStyleTag({
      content: `#catalog-overlay-host,[data-demo-controls]{display:none!important}${
        padParts ? 'body{padding-bottom:960px!important}[data-part]{margin-bottom:920px!important}.part-id{display:none!important}' : ''
      }`,
    });
    await page.evaluate(async () => {
      for (const el of document.querySelectorAll('.reveal,.reveal-photo,[data-reveal]')) {
        el.classList.add('is-in', 'is-visible', 'in-view');
        el.style.opacity = '1';
        el.style.transform = 'none';
      }
      for (const img of document.querySelectorAll('img[loading="lazy"]')) {
        img.loading = 'eager';
      }
      await Promise.all(
        [...document.querySelectorAll('img')].map((img) =>
          img.complete ? Promise.resolve() : img.decode().catch(() => {})
        )
      );
    });
  };

  let count = 0;
  for (const s of catalog.showcases) {
    if (!existsSync(join(SITE_DIR, s.file))) continue;
    await page.goto(`${base}/${s.file}`, { waitUntil: 'load', timeout: 10000 });
    await hideOverlay();
    await page.waitForTimeout(250);
    const jpg = join(THUMBS_DIR, `showcase-${s.id}.jpg`);
    await page.screenshot({ path: jpg, type: 'jpeg', quality: 82 });
    execFileSync('sips', ['-z', '400', '640', jpg], { stdio: 'ignore' });
    count++;
  }

  for (const pf of catalog.partFiles) {
    if (!existsSync(join(SITE_DIR, pf.file))) continue;
    await page.goto(`${base}/${pf.file}`, { waitUntil: 'load', timeout: 15000 });
    await hideOverlay(true);
    await page.waitForTimeout(250);
    for (const id of pf.parts) {
      const loc = page.locator(`[data-part="${id}"], #${id}`).first();
      if (!(await loc.count())) continue;
      await loc.evaluate((el) => {
        const y = Math.max(0, Math.round(window.scrollY + el.getBoundingClientRect().top));
        window.scrollTo(0, y);
      });
      await page.waitForTimeout(180);
      const jpg = join(THUMBS_DIR, `${id}.jpg`);
      await page.screenshot({ path: jpg, type: 'jpeg', quality: 82 });
      execFileSync('sips', ['-z', '400', '640', jpg], { stdio: 'ignore' });
      count++;
    }
  }
  console.log(`build-thumbs: captured ${count} thumbnails -> ${THUMBS_DIR}`);
} finally {
  await browser.close();
  server.close();
}

execFileSync(process.execPath, [join(REPO_ROOT, 'scripts/build-pages.mjs')], { stdio: 'inherit' });
