#!/usr/bin/env node
// wiring-check.mjs
// Extracts and compares functional page wiring (links, form actions & field names,
// data-testid attributes, and h1/h2 headings) across HTML mocks and JSX/TSX/Astro components
// to prevent regressions during landing page redesigns or component ports.
//
// Subcommands:
//   node wiring-check.mjs extract <target> [--out <wiring.json>]
//   node wiring-check.mjs compare --before <before.json> --after <target> [--allow-drop <substr>...] [--compare-html <compare.html>] [--before-shot <path>] [--after-shot <path>] [--json]

import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const USAGE = `Usage:
  node wiring-check.mjs extract <target1> [target2 ...] [--out <wiring.json>]
  node wiring-check.mjs compare --before <before.json> --after <target1> [target2 ...] [--allow-drop <substr>...] [--compare-html <compare.html>] [--before-shot <path>] [--after-shot <path>] [--json]

Targets:
  <target> may be an .html, .tsx, .ts, .jsx, .astro, or .vue file, or a directory containing them.
  Multiple targets are merged into a single wiring set (for example, shared chrome + route folder).
  In compare mode, --after may accept multiple paths and/or be repeated, or point to an extracted .json file.

Options (extract):
  --out <path>           Write extracted wiring JSON to <path> (prints to stdout if omitted).

Options (compare):
  --before <json>        Baseline wiring JSON created by "extract".
  --after <target...>    Redesigned file(s), component director(ies), or wiring JSON.
  --allow-drop <substr>  Permit dropping wiring items containing <substr> (repeatable).
  --compare-html <path>  Write a self-contained HTML wiring + screenshot comparison board.
  --before-shot <path>   Optional before-state PNG screenshot to embed in --compare-html.
  --after-shot <path>    Optional after-state PNG screenshot to embed in --compare-html.
  --json                 Print comparison result as JSON.
  -h, --help             Show this help.

Examples:
  node wiring-check.mjs extract components/site-chrome app/[locale]/services --out before.json
  node wiring-check.mjs compare --before before.json --after components/site-chrome app/[locale]/services --compare-html compare.html

Exit codes: 0 = PASS, 1 = FAIL (missing wiring), 2 = usage or read error.`;

const SUPPORTED_EXTS = new Set(['.html', '.htm', '.tsx', '.ts', '.jsx', '.astro', '.vue']);
const SKIP_DIRS = new Set(['node_modules', '.git', '.next', '.nuxt', '.astro', 'dist', 'build', 'out', '_site', 'coverage', '.turbo']);

function decodeHtmlEntities(str) {
  return String(str)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function replaceTemplatePlaceholders(str) {
  // Replace ${expr} (including single-level nested braces) and pre-encoded $%7Bexpr%7D with :param
  // BEFORE URL parsing/encoding so <a>, <Link>, and { href: ... } never diverge.
  return str
    .replace(/\$\{(?:[^{}]|\{[^{}]*\})+\}/g, ':param')
    .replace(/\$%7[bB][^%]+%7[dD]/g, ':param');
}

export function normalizeHref(raw) {
  if (typeof raw !== 'string') return null;
  const decoded = replaceTemplatePlaceholders(decodeHtmlEntities(raw).trim());
  if (!decoded || decoded === '#' || decoded === '#demo-controls' || decoded === ':param') return null;
  if (/^javascript:/i.test(decoded)) return null;

  // Normalize trailing slash on pathnames longer than "/" while preserving query/hash.
  const qIdx = decoded.search(/[?#]/);
  const pathPart = qIdx === -1 ? decoded : decoded.slice(0, qIdx);
  const suffix = qIdx === -1 ? '' : decoded.slice(qIdx);

  if (/^https?:\/\//i.test(pathPart)) {
    try {
      const u = new URL(decoded);
      if (u.pathname.length > 1 && u.pathname.endsWith('/')) {
        u.pathname = u.pathname.replace(/\/+$/, '');
      }
      return u.href.endsWith('/') && u.pathname === '/' && !decoded.endsWith('/') && !u.search && !u.hash
        ? u.href.slice(0, -1)
        : u.href;
    } catch {
      return decoded;
    }
  }

  const cleanPath = pathPart.length > 1 ? pathPart.replace(/\/+$/, '') : pathPart;
  return `${cleanPath}${suffix}`;
}

function normalizeAction(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = decodeHtmlEntities(raw).trim();
  if (!trimmed || trimmed === '#') return null;
  return normalizeHref(trimmed) ?? trimmed;
}

// Strip JS/TS/JSX comments without corrupting URLs inside string literals.
function stripCodeComments(code) {
  let out = '';
  let i = 0;
  let quote = null;
  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < code.length) {
        out += code[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      out += ch;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      const end = code.indexOf('*/', i + 2);
      i = end === -1 ? code.length : end + 2;
      out += ' ';
      continue;
    }
    if (ch === '/' && next === '/') {
      const nl = code.indexOf('\n', i + 2);
      if (nl === -1) break;
      out += '\n';
      i = nl + 1;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

// Remove #demo-controls / [data-demo-controls] subtrees, comments, <script>, and <style> from HTML.
function cleanHtmlForWiring(html) {
  let cleaned = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, ' ');

  // Remove <details|div|aside|section id="demo-controls" | data-demo-controls>...</tag> blocks.
  const demoRe = /<([a-zA-Z][\w-]*)\b[^>]*(?:\bid\s*=\s*["']demo-controls["']|\bdata-demo-controls\b)[^>]*>/gi;
  let match;
  while ((match = demoRe.exec(cleaned))) {
    const tag = match[1].toLowerCase();
    const openRe = new RegExp(`<${tag}\\b[^>]*>`, 'gi');
    const closeRe = new RegExp(`</${tag}\\s*>`, 'gi');
    let depth = 1;
    let cursor = match.index + match[0].length;
    while (depth > 0 && cursor < cleaned.length) {
      openRe.lastIndex = cursor;
      closeRe.lastIndex = cursor;
      const nextOpen = openRe.exec(cleaned);
      const nextClose = closeRe.exec(cleaned);
      if (!nextClose) {
        cursor = cleaned.length;
        break;
      }
      if (nextOpen && nextOpen.index < nextClose.index && !/\/\s*>$/.test(nextOpen[0])) {
        depth++;
        cursor = nextOpen.index + nextOpen[0].length;
      } else {
        depth--;
        cursor = nextClose.index + nextClose[0].length;
      }
    }
    cleaned = `${cleaned.slice(0, match.index)} ${cleaned.slice(cursor)}`;
    demoRe.lastIndex = 0;
  }
  return cleaned;
}

// Scan opening tags while respecting quoted strings and JSX {...} braces.
function scanOpeningTags(source) {
  const tags = [];
  let i = 0;
  while (i < source.length) {
    const lt = source.indexOf('<', i);
    if (lt === -1) break;
    const after = source.slice(lt, lt + 48);
    const m = /^<([A-Za-z][A-Za-z0-9._:-]*)(?=[\s/>])/.exec(after);
    if (!m) {
      i = lt + 1;
      continue;
    }
    const tagName = m[1];
    let j = lt + m[0].length;
    let quote = null;
    let braceDepth = 0;
    while (j < source.length) {
      const ch = source[j];
      if (quote) {
        if (ch === '\\') {
          j += 2;
          continue;
        }
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch;
      } else if (ch === '{') {
        braceDepth++;
      } else if (ch === '}') {
        if (braceDepth > 0) braceDepth--;
      } else if (ch === '>' && braceDepth === 0) {
        break;
      }
      j++;
    }
    if (j >= source.length) break;
    const attrText = source.slice(lt + m[0].length, j);
    tags.push({ tagName, attrText, start: lt, end: j + 1 });
    i = j + 1;
  }
  return tags;
}

function readAttrValue(attrText, attrName) {
  const escaped = attrName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Supports attr="val", attr='val', attr={"val"}, attr={'val'}, attr={`val`}, attr=val
  const re = new RegExp(
    `(?:^|[\\s])${escaped}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|\\{\\s*(?:"([^"]*)"|'([^']*)'|\`([^\`]*)\`)\\s*\\}|([^\\s>{}"'\`]+))`,
    'i',
  );
  const m = re.exec(attrText);
  if (!m) return null;
  const val = m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5] ?? m[6] ?? null;
  return val !== null ? decodeHtmlEntities(val).trim() : null;
}

function cleanHeadingInner(inner) {
  let out = '';
  let i = 0;
  while (i < inner.length) {
    const ch = inner[i];
    if (ch === '{') {
      // Scan balanced JSX expression { ... }, respecting nested braces and quotes.
      let depth = 1;
      let j = i + 1;
      let quote = null;
      while (j < inner.length && depth > 0) {
        const c = inner[j];
        if (quote) {
          if (c === '\\') { j += 2; continue; }
          if (c === quote) quote = null;
        } else if (c === '"' || c === "'" || c === '`') {
          quote = c;
        } else if (c === '{') {
          depth++;
        } else if (c === '}') {
          depth--;
        }
        j++;
      }
      const expr = inner.slice(i + 1, j - 1).trim();
      const strLit = /^(?:"([^"]*)"|'([^']*)'|`([^`$`]*)`)$/.exec(expr);
      if (strLit) {
        out += strLit[1] ?? strLit[2] ?? strLit[3] ?? '';
      } else {
        out += ' ';
      }
      i = j;
      continue;
    }
    if (ch === '<') {
      // Skip inner HTML/JSX tag markup (<span className="ib">, <br />, </span>) while respecting quotes/braces.
      let j = i + 1;
      let quote = null;
      let brace = 0;
      while (j < inner.length) {
        const c = inner[j];
        if (quote) {
          if (c === '\\') { j += 2; continue; }
          if (c === quote) quote = null;
        } else if (c === '"' || c === "'" || c === '`') {
          quote = c;
        } else if (c === '{') {
          brace++;
        } else if (c === '}') {
          if (brace > 0) brace--;
        } else if (c === '>' && brace === 0) {
          j++;
          break;
        }
        j++;
      }
      out += ' ';
      i = j;
      continue;
    }
    out += ch;
    i++;
  }
  return decodeHtmlEntities(out).replace(/\s+/g, ' ').trim();
}

function extractHeadings(source) {
  const headings = [];
  for (const open of scanOpeningTags(source)) {
    const tagLower = open.tagName.toLowerCase();
    if (tagLower !== 'h1' && tagLower !== 'h2') continue;
    if (/\/\s*$/.test(open.attrText)) continue;

    // Scan forward to matching </h1|h2> while respecting quoted strings and JSX {...} blocks.
    let k = open.end;
    let quote = null;
    let braceDepth = 0;
    let closeStart = -1;
    while (k < source.length) {
      const ch = source[k];
      if (quote) {
        if (ch === '\\') { k += 2; continue; }
        if (ch === quote) quote = null;
        k++;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch;
        k++;
        continue;
      }
      if (ch === '{') {
        braceDepth++;
        k++;
        continue;
      }
      if (ch === '}') {
        if (braceDepth > 0) braceDepth--;
        k++;
        continue;
      }
      if (braceDepth === 0 && ch === '<' && source[k + 1] === '/') {
        const cm = new RegExp(`^</\\s*${tagLower}\\s*>`, 'i').exec(source.slice(k, k + 16));
        if (cm) {
          closeStart = k;
          break;
        }
      }
      k++;
    }
    if (closeStart === -1) continue;
    const text = cleanHeadingInner(source.slice(open.end, closeStart));
    if (text && !/\.map\s*\(|=>|[{}]/.test(text)) {
      headings.push(text);
    }
  }
  return headings;
}

function extractFromSingleFile(filePath, bucket) {
  const ext = extname(filePath).toLowerCase();
  const raw = readFileSync(filePath, 'utf8');
  let markup = raw;
  let scriptScan = '';
  const isPureTs = ext === '.ts';

  if (ext === '.html' || ext === '.htm') {
    markup = cleanHtmlForWiring(raw);
  } else if (ext === '.astro') {
    // Split Astro frontmatter --- ... --- from template markup.
    const fm = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
    if (fm) {
      scriptScan = stripCodeComments(fm[1]);
      markup = stripCodeComments(fm[2]);
    } else {
      markup = stripCodeComments(raw);
    }
  } else if (isPureTs) {
    markup = '';
    scriptScan = stripCodeComments(raw);
  } else {
    markup = stripCodeComments(raw);
    scriptScan = markup;
  }

  if (!isPureTs) {
    for (const { tagName, attrText } of scanOpeningTags(markup)) {
      const lower = tagName.toLowerCase();

      const testId = readAttrValue(attrText, 'data-testid');
      if (testId) bucket.testIds.add(testId);

      if (lower === 'a' || tagName === 'Link' || lower.endsWith('link')) {
        if (lower === 'link' && tagName === 'link') {
          // HTML <link rel="stylesheet"> in <head> is not a user navigation link.
        } else {
          const href = normalizeHref(readAttrValue(attrText, 'href'));
          if (href) bucket.links.add(href);
        }
      }

      if (lower === 'form' || tagName === 'Form') {
        const action = normalizeAction(readAttrValue(attrText, 'action'));
        if (action) bucket.formActions.add(action);
      }

      if (['input', 'select', 'textarea', 'button'].includes(lower) || ['Input', 'Select', 'Textarea', 'Field', 'Controller'].includes(tagName)) {
        const name = readAttrValue(attrText, 'name');
        if (name) bucket.formFields.add(name);
      }
    }
  }

  const codeToScan = `${scriptScan}\n${ext === '.html' || ext === '.htm' || isPureTs ? '' : markup}`;
  if (ext !== '.html' && ext !== '.htm') {
    // Object-literal navigation links: { label: '...', href: '#domains' } or { href: `/media/${slug}` }
    const objHrefRe = /\bhref\s*:\s*(?:"([^"]+)"|'([^']+)'|`([^`]+)`)/g;
    let hm;
    while ((hm = objHrefRe.exec(codeToScan))) {
      const href = normalizeHref(hm[1] ?? hm[2] ?? hm[3] ?? '');
      if (href) bucket.links.add(href);
    }

    // Programmatic form submission endpoints: fetch('/api/contact', ...)
    const fetchRe = /\bfetch\(\s*(?:"(\/api\/[^"]+)"|'(\/api\/[^']+)'|`(\/api\/[^`]+)`)/g;
    let fm;
    while ((fm = fetchRe.exec(codeToScan))) {
      const action = normalizeAction(fm[1] ?? fm[2] ?? fm[3] ?? '');
      if (action) bucket.formActions.add(action);
    }
  }

  // React Hook Form register('fieldName') / register("fieldName") / register(`fieldName`)
  const regRe = /\bregister\(\s*(?:"([^"]+)"|'([^']+)'|`([^`$]+)`)/g;
  let rm;
  while ((rm = regRe.exec(codeToScan))) {
    const field = (rm[1] ?? rm[2] ?? rm[3] ?? '').trim();
    if (field) bucket.formFields.add(field);
  }

  if (!isPureTs) {
    for (const h of extractHeadings(markup)) {
      bucket.headings.push(h);
    }
  }
}

function collectTargetFiles(targetPath) {
  const abs = resolve(targetPath);
  if (!existsSync(abs)) {
    throw new Error(`Target does not exist: ${abs}`);
  }
  const st = statSync(abs);
  if (st.isFile()) return [abs];
  if (!st.isDirectory()) throw new Error(`Unsupported target type: ${abs}`);

  const files = [];
  const walkDir = (dir) => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name.startsWith('.') && entry.name !== '.well-known') {
        if (SKIP_DIRS.has(entry.name)) continue;
      }
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        walkDir(join(dir, entry.name));
      } else if (entry.isFile() && !entry.name.endsWith('.d.ts') && SUPPORTED_EXTS.has(extname(entry.name).toLowerCase())) {
        files.push(join(dir, entry.name));
      }
    }
  };
  walkDir(abs);
  return files;
}

export function extractWiring(targetInput) {
  const rawList = Array.isArray(targetInput) ? targetInput : [targetInput];
  if (!rawList.length) {
    throw new Error('extractWiring requires at least one target path.');
  }

  if (rawList.length === 1) {
    const absSingle = resolve(rawList[0]);
    if (existsSync(absSingle) && statSync(absSingle).isFile() && extname(absSingle).toLowerCase() === '.json') {
      const parsed = JSON.parse(readFileSync(absSingle, 'utf8'));
      return normalizeWiringObject(parsed, absSingle);
    }
  }

  const bucket = {
    links: new Set(),
    formActions: new Set(),
    formFields: new Set(),
    testIds: new Set(),
    headings: [],
  };
  const absTargets = [];
  const allFiles = [];
  const seenFiles = new Set();

  for (const item of rawList) {
    const abs = resolve(item);
    absTargets.push(abs);
    if (existsSync(abs) && statSync(abs).isFile() && extname(abs).toLowerCase() === '.json') {
      const norm = normalizeWiringObject(JSON.parse(readFileSync(abs, 'utf8')), abs);
      for (const f of norm.files) {
        if (!seenFiles.has(f)) {
          seenFiles.add(f);
          allFiles.push(f);
        }
      }
      for (const l of norm.links) bucket.links.add(l);
      for (const a of norm.forms.actions) bucket.formActions.add(a);
      for (const fl of norm.forms.fields) bucket.formFields.add(fl);
      for (const id of norm.testIds) bucket.testIds.add(id);
      for (const h of norm.headings) bucket.headings.push(h);
      continue;
    }

    for (const f of collectTargetFiles(abs)) {
      if (seenFiles.has(f)) continue;
      seenFiles.add(f);
      allFiles.push(f);
      extractFromSingleFile(f, bucket);
    }
  }

  const seenHeadings = new Set();
  const uniqueHeadings = [];
  for (const h of bucket.headings) {
    if (!seenHeadings.has(h)) {
      seenHeadings.add(h);
      uniqueHeadings.push(h);
    }
  }

  return {
    schema: 'landing-humanizer/wiring@1',
    target: absTargets.length === 1 ? absTargets[0] : absTargets.join(', '),
    files: allFiles,
    links: [...bucket.links].sort(),
    forms: {
      actions: [...bucket.formActions].sort(),
      fields: [...bucket.formFields].sort(),
    },
    testIds: [...bucket.testIds].sort(),
    headings: uniqueHeadings,
  };
}

function normalizeWiringObject(obj, label = '') {
  return {
    schema: obj?.schema || 'landing-humanizer/wiring@1',
    target: obj?.target || label,
    files: Array.isArray(obj?.files) ? obj.files : [],
    links: [...new Set((obj?.links || []).map(normalizeHref).filter(Boolean))].sort(),
    forms: {
      actions: [...new Set((obj?.forms?.actions || []).map(normalizeAction).filter(Boolean))].sort(),
      fields: [...new Set((obj?.forms?.fields || []).map((s) => String(s).trim()).filter(Boolean))].sort(),
    },
    testIds: [...new Set((obj?.testIds || []).map((s) => String(s).trim()).filter(Boolean))].sort(),
    headings: Array.isArray(obj?.headings) ? obj.headings : [],
  };
}

export function compareWiring(beforeRaw, afterRaw, { allowDrops = [] } = {}) {
  const before = normalizeWiringObject(beforeRaw);
  const after = normalizeWiringObject(afterRaw);

  const categories = [
    ['links', 'Link href', before.links, after.links],
    ['formActions', 'Form action', before.forms.actions, after.forms.actions],
    ['formFields', 'Form field name', before.forms.fields, after.forms.fields],
    ['testIds', 'data-testid', before.testIds, after.testIds],
  ];

  const missing = [];
  const waived = [];
  const retained = [];
  const added = [];
  const byCategory = {};

  for (const [key, label, bList, aList] of categories) {
    const aSet = new Set(aList);
    const bSet = new Set(bList);
    const cat = { label, retained: [], waived: [], missing: [], added: [] };
    for (const item of bList) {
      if (aSet.has(item)) {
        cat.retained.push(item);
        retained.push({ category: key, label, value: item });
      } else if (allowDrops.some((sub) => sub && item.includes(sub))) {
        cat.waived.push(item);
        waived.push({ category: key, label, value: item });
      } else {
        cat.missing.push(item);
        missing.push({ category: key, label, value: item });
      }
    }
    for (const item of aList) {
      if (!bSet.has(item)) {
        cat.added.push(item);
        added.push({ category: key, label, value: item });
      }
    }
    byCategory[key] = cat;
  }

  return {
    status: missing.length === 0 ? 'PASS' : 'FAIL',
    summary: {
      missing: missing.length,
      retained: retained.length,
      waived: waived.length,
      added: added.length,
    },
    allowDrops,
    missing,
    waived,
    retained,
    added,
    categories: byCategory,
    headings: {
      before: before.headings,
      after: after.headings,
    },
    beforeTarget: before.target,
    afterTarget: after.target,
  };
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function imageDataUri(shotPath) {
  if (!shotPath) return null;
  const abs = resolve(shotPath);
  if (!existsSync(abs)) return null;
  const ext = extname(abs).toLowerCase();
  const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';
  return `data:${mime};base64,${readFileSync(abs).toString('base64')}`;
}

export function buildCompareHtml(result, { beforeShot = null, afterShot = null } = {}) {
  const beforeUri = imageDataUri(beforeShot);
  const afterUri = imageDataUri(afterShot);
  const isPass = result.status === 'PASS';

  const renderBadgeList = (items, cls, tag) =>
    items.map((v) => `<li><span class="pill ${cls}">${tag}</span><code>${escapeHtml(v)}</code></li>`).join('');

  const catBlocks = Object.values(result.categories)
    .map((cat) => {
      const rows = [
        renderBadgeList(cat.missing, 'pill--fail', 'MISSING'),
        renderBadgeList(cat.waived, 'pill--waiv', 'ALLOWED DROP'),
        renderBadgeList(cat.retained, 'pill--pass', 'RETAINED'),
        renderBadgeList(cat.added, 'pill--add', 'ADDED'),
      ].join('');
      return `<section class="card">
        <h2>${escapeHtml(cat.label)}</h2>
        ${rows ? `<ul class="items">${rows}</ul>` : '<p class="empty">No items recorded</p>'}
      </section>`;
    })
    .join('\n');

  const shotsHtml =
    beforeUri || afterUri
      ? `<section class="shots">
          <div class="shot-col">
            <h2>Before</h2>
            ${beforeUri ? `<img src="${beforeUri}" alt="Before screenshot">` : '<p class="empty">No before screenshot provided</p>'}
          </div>
          <div class="shot-col">
            <h2>After</h2>
            ${afterUri ? `<img src="${afterUri}" alt="After screenshot">` : '<p class="empty">No after screenshot provided</p>'}
          </div>
        </section>`
      : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Wiring Regression Report — ${result.status}</title>
<style>
  :root {
    --bg: #f4f5f7;
    --surface: #ffffff;
    --ink: #141821;
    --muted: #5b6375;
    --border: #dce0e8;
    --pass-bg: #e7f6ed;
    --pass-ink: #116336;
    --fail-bg: #fdebec;
    --fail-ink: #a61b29;
    --waiv-bg: #fef4df;
    --waiv-ink: #8a5300;
    --add-bg: #e9f0ff;
    --add-ink: #1849a9;
  }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 32px; background: var(--bg); color: var(--ink); font: 14px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 24px; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin-bottom: 24px; }
  h1 { margin: 0; font-size: 20px; }
  h2 { margin: 0 0 12px; font-size: 15px; }
  .status { font-weight: 700; padding: 6px 14px; border-radius: 999px; font-size: 13px; letter-spacing: 0.04em; }
  .status--pass { background: var(--pass-bg); color: var(--pass-ink); }
  .status--fail { background: var(--fail-bg); color: var(--fail-ink); }
  .counts { display: flex; gap: 18px; color: var(--muted); font-size: 13px; }
  .shots { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
  .shot-col { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 16px; }
  .shot-col img { width: 100%; height: auto; display: block; border: 1px solid var(--border); border-radius: 4px; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-bottom: 24px; }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 18px; }
  .items { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .items li { display: flex; align-items: center; gap: 10px; font-size: 13px; word-break: break-all; }
  .pill { flex: none; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 4px; }
  .pill--pass { background: var(--pass-bg); color: var(--pass-ink); }
  .pill--fail { background: var(--fail-bg); color: var(--fail-ink); }
  .pill--waiv { background: var(--waiv-bg); color: var(--waiv-ink); }
  .pill--add { background: var(--add-bg); color: var(--add-ink); }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; }
  .empty { margin: 0; color: var(--muted); font-size: 13px; }
  .headings { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .headings ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; }
</style>
</head>
<body>
  <header>
    <div>
      <h1>Wiring Retention Check</h1>
      <div class="counts">
        <span>Retained: <strong>${result.summary.retained}</strong></span>
        <span>Missing: <strong>${result.summary.missing}</strong></span>
        <span>Allowed drops: <strong>${result.summary.waived}</strong></span>
        <span>Added: <strong>${result.summary.added}</strong></span>
      </div>
    </div>
    <span class="status ${isPass ? 'status--pass' : 'status--fail'}">${result.status}</span>
  </header>
  ${shotsHtml}
  <div class="grid">
    ${catBlocks}
  </div>
  <div class="headings">
    <section class="card">
      <h2>Before Headings (h1 / h2)</h2>
      ${result.headings.before.length ? `<ul>${result.headings.before.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>` : '<p class="empty">None</p>'}
    </section>
    <section class="card">
      <h2>After Headings (h1 / h2)</h2>
      ${result.headings.after.length ? `<ul>${result.headings.after.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>` : '<p class="empty">None</p>'}
    </section>
  </div>
</body>
</html>
`;
}

function parseCliArgs(argv) {
  if (!argv.length || argv[0] === '-h' || argv[0] === '--help') {
    return { help: true };
  }
  const sub = argv[0];
  if (sub === 'extract') {
    const targets = [];
    let out = null;
    for (let i = 1; i < argv.length; i++) {
      const a = argv[i];
      if (a === '-h' || a === '--help') return { help: true };
      if (a === '--out') {
        out = argv[++i];
        if (!out || out.startsWith('-')) throw new Error('--out requires a file path.');
      } else if (a.startsWith('--out=')) {
        out = a.slice('--out='.length);
      } else if (a.startsWith('-')) {
        throw new Error(`Unknown option for extract: ${a}`);
      } else {
        targets.push(a);
      }
    }
    if (!targets.length) throw new Error('extract requires at least one <target> file or directory.');
    return { sub: 'extract', targets, out };
  }

  if (sub === 'compare') {
    const opts = {
      sub: 'compare',
      before: null,
      after: [],
      allowDrops: [],
      compareHtml: null,
      beforeShot: null,
      afterShot: null,
      json: false,
    };
    const takeVal = (flag, i) => {
      const val = argv[i];
      if (!val || val.startsWith('-')) throw new Error(`${flag} requires a value.`);
      return val;
    };
    for (let i = 1; i < argv.length; i++) {
      const a = argv[i];
      if (a === '-h' || a === '--help') return { help: true };
      if (a === '--json') opts.json = true;
      else if (a === '--before') opts.before = takeVal('--before', ++i);
      else if (a.startsWith('--before=')) opts.before = a.slice('--before='.length);
      else if (a === '--after') {
        opts.after.push(takeVal('--after', ++i));
        while (i + 1 < argv.length && !argv[i + 1].startsWith('-')) {
          opts.after.push(argv[++i]);
        }
      } else if (a.startsWith('--after=')) {
        const val = a.slice('--after='.length);
        if (!val) throw new Error('--after requires a value.');
        opts.after.push(val);
      } else if (a === '--allow-drop') opts.allowDrops.push(takeVal('--allow-drop', ++i));
      else if (a.startsWith('--allow-drop=')) opts.allowDrops.push(a.slice('--allow-drop='.length));
      else if (a === '--compare-html') opts.compareHtml = takeVal('--compare-html', ++i);
      else if (a.startsWith('--compare-html=')) opts.compareHtml = a.slice('--compare-html='.length);
      else if (a === '--before-shot') opts.beforeShot = takeVal('--before-shot', ++i);
      else if (a.startsWith('--before-shot=')) opts.beforeShot = a.slice('--before-shot='.length);
      else if (a === '--after-shot') opts.afterShot = takeVal('--after-shot', ++i);
      else if (a.startsWith('--after-shot=')) opts.afterShot = a.slice('--after-shot='.length);
      else throw new Error(`Unknown option for compare: ${a}`);
    }
    if (!opts.before || !opts.after.length) {
      throw new Error('compare requires both --before <before.json> and --after <target...>.');
    }
    return opts;
  }

  throw new Error(`Unknown subcommand "${sub}". Expected "extract" or "compare".`);
}

export function main(argv = process.argv.slice(2)) {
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
    if (opts.sub === 'extract') {
      const data = extractWiring(opts.targets);
      const serialized = `${JSON.stringify(data, null, 2)}\n`;
      if (opts.out) {
        const outPath = resolve(opts.out);
        mkdirSync(dirname(outPath), { recursive: true });
        writeFileSync(outPath, serialized, 'utf8');
        console.log(
          `WIRING_EXTRACT_OK\t${outPath}\tlinks=${data.links.length}\tactions=${data.forms.actions.length}\tfields=${data.forms.fields.length}\ttestIds=${data.testIds.length}`,
        );
      } else {
        process.stdout.write(serialized);
      }
      return;
    }

    const beforePath = resolve(opts.before);
    const beforeData = JSON.parse(readFileSync(beforePath, 'utf8'));
    const afterData = extractWiring(opts.after);
    const result = compareWiring(beforeData, afterData, { allowDrops: opts.allowDrops });

    if (opts.compareHtml) {
      const htmlPath = resolve(opts.compareHtml);
      mkdirSync(dirname(htmlPath), { recursive: true });
      writeFileSync(
        htmlPath,
        buildCompareHtml(result, { beforeShot: opts.beforeShot, afterShot: opts.afterShot }),
        'utf8',
      );
    }

    if (opts.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      for (const m of result.missing) {
        console.log(`FAIL missing ${m.label}: ${m.value}`);
      }
      for (const w of result.waived) {
        console.log(`WAIV allowed-drop ${w.label}: ${w.value}`);
      }
      console.log(
        `WIRING_CHECK_SUMMARY\t${result.status}\tmissing=${result.summary.missing}\tretained=${result.summary.retained}\twaived=${result.summary.waived}`,
      );
    }

    process.exitCode = result.status === 'PASS' ? 0 : 1;
  } catch (err) {
    console.error(err.message);
    process.exitCode = 2;
  }
}

const invokedPath = (() => {
  try { return process.argv[1] ? pathToFileURL(realpathSync(process.argv[1])).href : ''; } catch { return ''; }
})();
if (invokedPath === import.meta.url) {
  main();
}
