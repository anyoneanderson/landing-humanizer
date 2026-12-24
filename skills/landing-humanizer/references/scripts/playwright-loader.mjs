#!/usr/bin/env node
// playwright-loader.mjs
// Shared Playwright resolver for landing-humanizer browser scripts.
// Resolves Playwright without adding node_modules to target repositories.

import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const PLAYWRIGHT_MISSING_EXIT_CODE = 3;

export const PLAYWRIGHT_MISSING_MESSAGE =
  'Playwright not found; install it in ~/Library/Caches/humanizer-playwright (npm --prefix ~/Library/Caches/humanizer-playwright install playwright && npx --prefix ~/Library/Caches/humanizer-playwright playwright install chromium) or set NODE_PATH.';

function candidatePaths() {
  const home = homedir();
  const list = [];

  if (process.env.NODE_PATH) {
    for (const raw of process.env.NODE_PATH.split(delimiter)) {
      const trimmed = raw.trim();
      if (trimmed) list.push(join(resolve(trimmed), 'playwright'));
    }
  }

  if (process.env.HUMANIZER_PLAYWRIGHT_NO_FALLBACK !== '1') {
    list.push(
      join(home, 'Library/Caches/humanizer-playwright/node_modules/playwright'),
      join(home, '.cache/humanizer-playwright/node_modules/playwright'),
    );
    const skillsDir = join(home, '.agents/skills');
    if (existsSync(skillsDir)) {
      try {
        for (const entry of readdirSync(skillsDir)) {
          list.push(
            join(skillsDir, entry, 'pipeline/node_modules/playwright'),
            join(skillsDir, entry, 'node_modules/playwright'),
          );
        }
      } catch {}
    }
  }

  return [...new Set(list)];
}

function hasUsableBrowser(mod) {
  const pw = mod?.chromium ? mod : mod?.default?.chromium ? mod.default : null;
  if (!pw) return null;
  try {
    if (typeof pw.chromium.executablePath === 'function') {
      const exe = pw.chromium.executablePath();
      if (exe && !existsSync(exe)) return null;
    }
  } catch {}
  return pw;
}

async function tryImportCandidate(req, specOrPath, isFilesystemPath = false) {
  if (isFilesystemPath && !existsSync(specOrPath)) return null;
  try {
    const pw = hasUsableBrowser(req(specOrPath));
    if (pw) return pw;
  } catch {
    // Fall back to ESM dynamic import below.
  }
  if (isFilesystemPath) {
    for (const entry of ['index.mjs', 'index.js']) {
      const full = join(specOrPath, entry);
      if (!existsSync(full)) continue;
      try {
        const pw = hasUsableBrowser(await import(pathToFileURL(full).href));
        if (pw) return pw;
      } catch {
        // Continue trying next candidate.
      }
    }
  }
  return null;
}

export async function loadPlaywright({ exitOnMissing = true } = {}) {
  const req = createRequire(import.meta.url);

  if (process.env.HUMANIZER_PLAYWRIGHT_NO_FALLBACK !== '1') {
    const local = await tryImportCandidate(req, 'playwright', false);
    if (local) return local;
  }

  for (const candidate of candidatePaths()) {
    const loaded = await tryImportCandidate(req, candidate, true);
    if (loaded) return loaded;
  }

  if (exitOnMissing) {
    console.error(PLAYWRIGHT_MISSING_MESSAGE);
    process.exit(PLAYWRIGHT_MISSING_EXIT_CODE);
  }
  return null;
}

export async function loadChromium(opts) {
  const pw = await loadPlaywright(opts);
  return pw ? pw.chromium : null;
}
