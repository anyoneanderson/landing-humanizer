#!/usr/bin/env node
// landing-humanizer-check.mjs
// Static anti-slop checker for single-file HTML landing page mocks.
// Usage: node landing-humanizer-check.mjs [--json] [--allow <rule-id[,rule-id...]>] [--catalog-part] [--partial-preview] <file.html> [...]
// Exit codes: 0 = no FAIL (WARN may remain), 1 = at least one FAIL, 2 = usage or read error.
// The last line is always: LANDING_HUMANIZER_CHECK_SUMMARY<TAB><PASS|FAIL><TAB>fail=<n><TAB>warn=<n><TAB>files=<n>
// With --partial-preview the status reads "PASS (partial-preview)" or "FAIL (partial-preview)".
// Uses Node.js standard modules only. Importing this file does not run the CLI;
// tests call checkHtml(html, options) directly.

import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

// ---------------------------------------------------------------------------
// Shared vocabulary
// ---------------------------------------------------------------------------

export const HASHTAG_AXES = {
  purpose: ['#lp', '#service-site', '#brand-site', '#corporate', '#recruit', '#ec-d2c', '#event-campaign'],
  domain: ['#btob', '#btoc', '#ai-saas', '#consulting-firm', '#hospitality-space', '#physical-product', '#clinic-local'],
  visual: ['#ui-diagram-led', '#photo-heavy', '#sizzle-mood', '#video-loop', '#typography-led'],
  motion: ['#subtle-motion', '#interactive-ui', '#scroll-choreography', '#immersive-hero'],
  tone: ['#clean-gothic', '#editorial-mincho', '#dark-precision', '#natural-warm', '#sharp-grid', '#high-jump'],
};

export const RULES = [
  'hardcoded-hex-outside-tokens',
  'missing-hashtag-meta',
  'stacked-three-card-grids',
  'abstract-hero-no-visual',
  'ai-poem-headline',
  'neon-purple-gradient-slop',
  'infinite-cta-pulse',
  'excessive-reveal-motion',
  'missing-japanese-heading-wrap',
  'ungrounded-hype-statistic',
  'fake-avatar-testimonial',
  'placeholder-image-service',
  'photo-tag-without-media',
  'video-missing-poster-or-attrs',
  'image-missing-dimensions-or-alt',
  'hero-media-without-scrim',
  'dishonest-comparison-table',
  'emoji-as-feature-icon',
  'cliche-dummy-copy',
  'arrow-glyph-in-cta',
  'section-footnote-disclaimer',
  'eyebrow-heading-caption-sandwich',
  'hero-copy-and-assure-clutter',
  'prose-paragraph-overbudget',
  'metric-bottom-caption',
  'stacked-two-line-row-cell',
  'plain-text-ticker-strip',
  'under-hero-kpi-stamp',
  'table-heavy-page-ratio',
  'rounded-single-side-accent-border',
  'wide-japanese-letter-spacing',
  'misused-aria-or-custom-modal',
  'repeated-hairline-row-sections',
  'footer-address-or-tagline-slop',
];

// ---------------------------------------------------------------------------
// Line lookup, HTML tree builder and CSS parser
// ---------------------------------------------------------------------------

function makeLineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr',
]);
const RAW_TEXT_TAGS = new Set(['script', 'style', 'textarea', 'title']);
// Tags whose open element is implicitly closed by a following sibling of these tags.
const IMPLIED_END = {
  li: new Set(['li']),
  dt: new Set(['dt', 'dd']),
  dd: new Set(['dt', 'dd']),
  p: new Set(['p', 'div', 'section', 'ul', 'ol', 'table', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'pre', 'form', 'header', 'footer', 'aside', 'nav']),
  tr: new Set(['tr']),
  td: new Set(['td', 'th', 'tr']),
  th: new Set(['td', 'th', 'tr']),
  option: new Set(['option']),
};

function decodeEntities(s) {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&rarr;|&longrightarrow;/g, '→')
    .replace(/&rArr;/g, '⇒')
    .replace(/&nearr;/g, '↗')
    .replace(/&searr;/g, '↘')
    .replace(/&darr;/g, '↓')
    .replace(/&uarr;/g, '↑')
    .replace(/&raquo;/g, '»')
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, '&');
}

function parseAttributes(src) {
  const attrs = {};
  const re = /([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(src))) {
    const name = m[1].toLowerCase();
    const value = m[2] ?? m[3] ?? m[4] ?? '';
    if (!(name in attrs)) attrs[name] = decodeEntities(value);
  }
  return attrs;
}

function parseHtml(html, lineOf) {
  const root = { type: 'element', tag: '#root', attrs: {}, children: [], parent: null, line: 1 };
  const stack = [root];
  const styles = []; // { text, offset, inDemo }
  const top = () => stack[stack.length - 1];
  let i = 0;

  const pushText = (text, offset) => {
    if (!text) return;
    top().children.push({ type: 'text', text: decodeEntities(text), parent: top(), line: lineOf(offset) });
  };

  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      pushText(html.slice(i), i);
      break;
    }
    if (lt > i) pushText(html.slice(i, lt), i);

    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4);
      i = end === -1 ? html.length : end + 3;
      continue;
    }
    if (html[lt + 1] === '!' || html[lt + 1] === '?') {
      const end = html.indexOf('>', lt);
      i = end === -1 ? html.length : end + 1;
      continue;
    }
    if (html[lt + 1] === '/') {
      const end = html.indexOf('>', lt);
      const name = html.slice(lt + 2, end === -1 ? html.length : end).trim().toLowerCase();
      i = end === -1 ? html.length : end + 1;
      for (let s = stack.length - 1; s > 0; s--) {
        if (stack[s].tag === name) {
          stack.length = s;
          break;
        }
      }
      continue;
    }

    const tagMatch = /^<([a-zA-Z][a-zA-Z0-9-]*)/.exec(html.slice(lt, lt + 64));
    if (!tagMatch) {
      pushText('<', lt);
      i = lt + 1;
      continue;
    }
    // Find the end of the start tag while respecting quoted attribute values.
    let j = lt + tagMatch[0].length;
    let quote = null;
    for (; j < html.length; j++) {
      const ch = html[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '>') break;
    }
    const tag = tagMatch[1].toLowerCase();
    const rawAttrs = html.slice(lt + tagMatch[0].length, j);
    const selfClosing = /\/\s*$/.test(rawAttrs);
    const el = {
      type: 'element',
      tag,
      attrs: parseAttributes(rawAttrs.replace(/\/\s*$/, '')),
      children: [],
      parent: null,
      line: lineOf(lt),
    };
    i = j + 1;

    const implied = IMPLIED_END[top().tag];
    if (implied && implied.has(tag)) stack.pop();
    el.parent = top();
    top().children.push(el);

    if (RAW_TEXT_TAGS.has(tag)) {
      const closeRe = new RegExp(`</${tag}\\s*>`, 'ig');
      closeRe.lastIndex = i;
      const cm = closeRe.exec(html);
      const end = cm ? cm.index : html.length;
      const content = html.slice(i, end);
      if (tag === 'style') styles.push({ text: content, offset: i, el });
      else if (tag === 'textarea' || tag === 'title') pushRawText(el, content, i);
      el.rawText = content;
      i = cm ? cm.index + cm[0].length : html.length;
      continue;
    }
    if (!VOID_TAGS.has(tag) && !selfClosing) stack.push(el);
  }

  function pushRawText(el, content, offset) {
    el.children.push({ type: 'text', text: decodeEntities(content), parent: el, line: lineOf(offset) });
  }

  return { root, styles };
}

function* walk(node) {
  yield node;
  if (node.children) for (const child of node.children) yield* walk(child);
}

const elementChildren = (el) => el.children.filter((c) => c.type === 'element');
const classList = (el) => (el.attrs.class || '').split(/\s+/).filter(Boolean);

function textOf(node) {
  if (node.type === 'text') return node.text;
  if (node.type !== 'element' || node.tag === 'script' || node.tag === 'style') return '';
  return node.children.map(textOf).join('');
}
const squash = (s) => s.replace(/\s+/g, ' ').trim();

function isDemoControls(el) {
  return el.attrs.id === 'demo-controls' || 'data-demo-controls' in el.attrs;
}
function insideDemo(node) {
  for (let n = node.type === 'text' ? node.parent : node; n; n = n.parent) {
    if (n.type === 'element' && isDemoControls(n)) return true;
  }
  return false;
}
function closest(node, pred) {
  for (let n = node.type === 'text' ? node.parent : node; n; n = n.parent) {
    if (n.type === 'element' && pred(n)) return n;
  }
  return null;
}

// Returns [{ selector, decls: [{ prop, value, important, offset }], offset, atRule }]
function parseCss(css, baseOffset) {
  // Blank out comments while keeping offsets stable.
  const text = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const rules = [];

  function parseBlock(start, end, atRule) {
    let i = start;
    while (i < end) {
      while (i < end && /\s/.test(text[i])) i++;
      if (i >= end) break;
      const brace = text.indexOf('{', i);
      const semi = text.indexOf(';', i);
      if (brace === -1 || brace >= end) break;
      if (text[i] === '@' && semi !== -1 && semi < brace) {
        i = semi + 1; // @import / @charset
        continue;
      }
      const prelude = text.slice(i, brace).trim();
      const close = matchBrace(brace, end);
      if (prelude.startsWith('@')) {
        const name = prelude.slice(1).split(/[\s(]/)[0].toLowerCase();
        if (['media', 'supports', 'layer', 'container', 'scope', 'document'].includes(name)) {
          parseBlock(brace + 1, close, prelude);
        }
        // @keyframes, @font-face, @page and others are ignored.
      } else {
        rules.push({
          selector: prelude.replace(/\s+/g, ' '),
          decls: parseDecls(text.slice(brace + 1, close), baseOffset + brace + 1),
          offset: baseOffset + i,
          atRule,
        });
      }
      i = close + 1;
    }
  }

  function matchBrace(open, end) {
    let depth = 0;
    let quote = null;
    for (let k = open; k < end; k++) {
      const ch = text[k];
      if (quote) {
        if (ch === quote && text[k - 1] !== '\\') quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) return k;
      }
    }
    return end;
  }

  parseBlock(0, text.length, null);
  return rules;
}

function parseDecls(body, baseOffset) {
  const decls = [];
  let start = 0;
  let depth = 0;
  let quote = null;
  const flush = (end) => {
    const chunk = body.slice(start, end);
    const colon = chunk.indexOf(':');
    if (colon > 0) {
      const prop = chunk.slice(0, colon).trim().toLowerCase();
      let value = chunk.slice(colon + 1).trim();
      const important = /!\s*important\s*$/i.test(value);
      value = value.replace(/!\s*important\s*$/i, '').trim();
      const lead = chunk.length - chunk.trimStart().length;
      if (prop && /^[-a-z]+$/.test(prop)) decls.push({ prop, value, important, offset: baseOffset + start + lead });
    }
    start = end + 1;
  };
  for (let k = 0; k < body.length; k++) {
    const ch = body[k];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ';' && depth === 0) flush(k);
  }
  flush(body.length);
  return decls;
}


function splitTopLevel(value, sep) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let k = 0; k < value.length; k++) {
    if (value[k] === '(') depth++;
    else if (value[k] === ')') depth--;
    else if (value[k] === sep && depth === 0) {
      out.push(value.slice(start, k));
      start = k + 1;
    }
  }
  out.push(value.slice(start));
  return out.map((s) => s.trim()).filter(Boolean);
}


// ---------------------------------------------------------------------------
// Document model shared by the rules
// ---------------------------------------------------------------------------

const DEMO_SELECTOR_RE = /#demo-controls\b|\[data-demo-controls\]|\.demo-controls\b|\.demo-[\w-]+/;
const selectorIsDemoOnly = (selector) => selector.split(',').every((s) => DEMO_SELECTOR_RE.test(s));
const HEX_RE = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![-\w])/g;
const TOKEN_REGION_RE = /\/\*\s*TOKENS:BEGIN[\s\S]*?\/\*\s*TOKENS:END\s*\*\//g;
const blank = (s) => s.replace(/[^\n]/g, ' ');
const stripCssComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, blank);
const elements = (root) => [...walk(root)].filter((n) => n.type === 'element');
const hasClass = (el, name) => classList(el).includes(name);
const excerptOf = (s, max = 100) => {
  const t = squash(s);
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

function isBrandLogo(node) {
  return !!closest(node, (n) => n.tag === 'svg' && 'data-brand-logo' in n.attrs);
}

// Last compound of one selector, without trailing pseudo-classes and pseudo-elements.
function lastCompound(selector) {
  const parts = selector.trim().split(/\s*[\s>+~]\s*/).filter(Boolean);
  return (parts.pop() || '').replace(/::?[\w-]+(\([^)]*\))?/g, '');
}

// Does element `el` match a simple compound such as `div.card.is-open#x[data-y]`?
function matchesCompound(el, compound) {
  if (!compound) return false;
  const tag = /^[a-zA-Z][\w-]*/.exec(compound);
  if (tag && tag[0].toLowerCase() !== el.tag) return false;
  for (const m of compound.matchAll(/\.([\w-]+)/g)) if (!hasClass(el, m[1])) return false;
  const id = /#([\w-]+)/.exec(compound);
  if (id && el.attrs.id !== id[1]) return false;
  for (const m of compound.matchAll(/\[([\w-]+)(?:[~|^$*]?=["']?([^"'\]]*)["']?)?\]/g)) {
    if (!(m[1].toLowerCase() in el.attrs)) return false;
    if (m[2] !== undefined && m[2] !== '' && el.attrs[m[1].toLowerCase()] !== m[2]) return false;
  }
  return !!(tag || /[.#[]/.test(compound));
}

function buildModel(html, opts) {
  const lineOf = makeLineIndex(html);
  const dom = parseHtml(html, lineOf);
  const all = elements(dom.root);
  const styleBlocks = dom.styles.map((st) => {
    const withoutTokens = st.text.replace(TOKEN_REGION_RE, blank);
    return {
      ...st,
      demo: insideDemo(st.el),
      brandLogo: isBrandLogo(st.el),
      withoutTokens,
      code: stripCssComments(withoutTokens),
      full: stripCssComments(st.text),
    };
  });
  const rules = [];
  for (const sb of styleBlocks) {
    for (const r of parseCss(sb.text, sb.offset)) {
      rules.push({ ...r, demo: sb.demo || selectorIsDemoOnly(r.selector), line: lineOf(r.offset) });
    }
  }
  const inlineStyles = all.filter((el) => el.attrs.style).map((el) => ({ el, value: el.attrs.style, demo: insideDemo(el) }));
  const scripts = all.filter((el) => el.tag === 'script' && el.rawText).map((el) => ({ el, text: el.rawText, offset: null }));
  const vars = new Map();
  for (const r of rules) for (const d of r.decls) if (d.prop.startsWith('--')) vars.set(d.prop, d.value);
  const resolveVars = (value, depth = 0) => {
    if (depth > 8 || !value.includes('var(')) return value;
    let changed = false;
    const next = value.replace(
      /var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/g,
      (full, name, fallback) => {
        if (vars.has(name)) {
          changed = true;
          return vars.get(name);
        }
        if (fallback !== undefined) {
          changed = true;
          return fallback;
        }
        return full;
      },
    );
    return changed ? resolveVars(next, depth + 1) : next;
  };
  const metaTag = all.find((el) => el.tag === 'meta' && (el.attrs.name || '').toLowerCase() === 'lh-hashtags');
  const hashtags = metaTag ? (metaTag.attrs.content || '').split(/\s+/).filter(Boolean) : null;
  const htmlEl = all.find((el) => el.tag === 'html');
  const body = all.find((el) => el.tag === 'body') || dom.root;
  const allCssText = [...styleBlocks.map((s) => s.full), ...inlineStyles.map((s) => s.value)].join('\n');
  return { html, opts, lineOf, dom, all, body, styleBlocks, rules, inlineStyles, scripts, resolveVars, metaTag, hashtags, htmlEl, allCssText };
}

// Visible text nodes outside script/style/head and outside #demo-controls.
function* visibleTexts(m, { includeDemo = false } = {}) {
  for (const node of walk(m.body)) {
    if (node.type !== 'text' || !node.text.trim()) continue;
    if (closest(node, (n) => ['script', 'style', 'head', 'title', 'template'].includes(n.tag))) continue;
    if (!includeDemo && insideDemo(node)) continue;
    yield node;
  }
}

// ---------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------

let findings = [];
function report(rule, line, message, excerpt, severity = 'FAIL') {
  findings.push({ rule, severity, line: line || 1, message, excerpt: excerpt ? excerptOf(excerpt) : undefined });
}
const warn = (rule, line, message, excerpt) => report(rule, line, message, excerpt, 'WARN');

// True when a media query prelude only matches viewports narrower than a 1440px desktop:
// any max-width query (as before), or a Media Queries Level 4 range with an upper bound under
// 1200px such as (width <= 760px), (width < 48em), (760px >= width) or
// (600px <= width <= 900px). Lower bounds alone, such as (min-width: 1024px) or
// (width >= 1024px), keep the rule on desktop.
const RANGE_UPPER_RES = [
  /\bwidth\s*<(=?)\s*(\d+(?:\.\d+)?)(px|em|rem)\b/g,
  /(\d+(?:\.\d+)?)(px|em|rem)\s*>(=?)\s*width\b/g,
];
function isMobileOnlyMedia(atRule) {
  if (!atRule || !/^@media\b/i.test(atRule)) return false;
  const q = atRule.toLowerCase();
  if (/max-width/.test(q)) return true;
  const toPx = (n, unit) => Number(n) * (unit === 'px' ? 1 : 16);
  const uppers = [];
  for (const x of q.matchAll(RANGE_UPPER_RES[0])) uppers.push(toPx(x[2], x[3]));
  for (const x of q.matchAll(RANGE_UPPER_RES[1])) uppers.push(toPx(x[1], x[2]));
  return uppers.length > 0 && Math.min(...uppers) < 1200;
}

// 1. hardcoded-hex-outside-tokens
const CUSTOM_PROP_DECL_RE = /^\s*--[\w-]+\s*:[^;{}]*$/;
const VALID_PART_RE = /^(?:H(?:0[1-9]|1\d|20)|V(?:0[1-9]|1[0-6])|T(?:0[1-9]|1[01])|U(?:0[1-9]|1[0-5])|S0[1-9]|C(?:0[1-9]|1[01])|A0[1-6]|M0[1-4]|X0[1-9])$/;
const LOCKED_SURFACE_PROPS = new Set(['--lp-bg', '--lp-bg-alt', '--lp-surface', '--lp-surface-elevated', '--lp-ink', '--lp-ink-secondary', '--lp-font-display', '--lp-font-sans', '--lp-font-mono']);
const FONT_KEYWORD_RE = /^(?:inherit|initial|unset|revert|revert-layer)$/i;
function checkHex(m) {
  const seen = new Set();
  const hit = (line, hex, where) => {
    const key = `${line}:${hex}`;
    if (seen.has(key)) return;
    seen.add(key);
    report('hardcoded-hex-outside-tokens', line, `Raw color ${hex} in ${where}; use a --lp-* or --brand-* custom property`, hex);
  };
  const hasTokenBlock = m.styleBlocks.some((sb) => /\/\*\s*TOKENS:BEGIN\b/.test(sb.text));
  const rawVars = new Map();
  for (const r of m.rules) for (const d of r.decls) if (d.prop.startsWith('--')) rawVars.set(d.prop, d.value);
  for (const sb of m.styleBlocks) {
    if (sb.brandLogo) continue;
    if (!m.opts.catalog && !sb.demo) {
      for (const tm of sb.text.matchAll(TOKEN_REGION_RE)) {
        const trules = parseCss(tm[0], sb.offset + tm.index);
        if (trules.length > 1) {
          report('hardcoded-hex-outside-tokens', m.lineOf(trules[1].offset), 'Extra rule block inside TOKENS:BEGIN...TOKENS:END hijacks the measured token set; keep the single canonical :root block and override only --brand-accent* / --brand-secondary');
        }
        const seenProps = new Set();
        for (const tr of trules) {
          for (const td of tr.decls) {
            if (LOCKED_SURFACE_PROPS.has(td.prop) && seenProps.has(td.prop)) {
              report('hardcoded-hex-outside-tokens', m.lineOf(td.offset), `Duplicate ${td.prop} inside TOKENS:BEGIN...TOKENS:END hijacks the measured token set`, `${td.prop}: ${td.value}`);
            }
            seenProps.add(td.prop);
          }
        }
      }
    }
    const code = sb.code;
    for (const x of code.matchAll(HEX_RE)) {
      if (code[x.index - 1] === '&') continue;
      // Value context only: the next structural character is ';' or '}', not '{' (which would make it a selector).
      const rest = code.slice(x.index);
      const next = /[{};]/.exec(rest);
      if (next && next[0] === '{') continue;
      // A page (not a parts catalog) may define its own palette as custom properties:
      // --sumi: #1c1a17; inside :root or any scope. Plain properties still fail.
      if (!m.opts.catalog && CUSTOM_PROP_DECL_RE.test(code.slice(Math.max(code.lastIndexOf('{', x.index), code.lastIndexOf(';', x.index)) + 1, x.index))) continue;
      hit(m.lineOf(sb.offset + x.index), x[0], '<style>');
    }
    if (sb.demo) continue;
    for (const r of parseCss(sb.withoutTokens, sb.offset)) {
      if (selectorIsDemoOnly(r.selector)) continue;
      const sels = r.selector.split(',').map((s) => s.trim());
      const onRoot = sels.some((s) => s === ':root' || s === 'html' || s === 'body');
      const onBody = sels.some((s) => s === 'body');
      for (const d of r.decls) {
        const line = m.lineOf(d.offset);
        if ((d.prop === 'font-family' || d.prop === 'font') && !d.value.includes('var(--') && !FONT_KEYWORD_RE.test(d.value.trim())) {
          report('hardcoded-hex-outside-tokens', line, `Raw ${d.prop} "${d.value}" bypasses token typefaces; reference var(--lp-font-display), var(--lp-font-sans) or var(--lp-font-mono)`, `${d.prop}: ${d.value}`);
        }
        if (hasTokenBlock && onRoot && LOCKED_SURFACE_PROPS.has(d.prop)) {
          report('hardcoded-hex-outside-tokens', line, `Redefining ${d.prop} outside TOKENS:BEGIN...TOKENS:END hijacks the measured token set; pick a matching token set or override only --brand-accent* / --brand-secondary`, `${d.prop}: ${d.value}`);
        }
        if (hasTokenBlock && !m.opts.catalog && onBody && (d.prop === 'background' || d.prop === 'background-color')) {
          const vm = /^var\(\s*(--[\w-]+)\s*\)$/.exec(d.value.trim());
          if (vm && !vm[1].startsWith('--lp-')) {
            const def = rawVars.get(vm[1]) || '';
            if (!def.includes('var(--lp-')) {
              report('hardcoded-hex-outside-tokens', line, `body ${d.prop}: ${d.value} replaces --lp-bg with an unmeasured custom surface; keep body on var(--lp-bg) and choose a matching token set (such as editorial-mincho or sanu-earth)`, `${d.prop}: ${d.value}`);
            }
          }
        }
      }
    }
  }
  for (const { el, value, demo } of m.inlineStyles) {
    if (isBrandLogo(el)) continue;
    for (const x of value.matchAll(HEX_RE)) hit(el.line, x[0], 'a style attribute');
    if (!demo) {
      for (const d of parseDecls(value, 0)) {
        if ((d.prop === 'font-family' || d.prop === 'font') && !d.value.includes('var(--') && !FONT_KEYWORD_RE.test(d.value.trim())) {
          report('hardcoded-hex-outside-tokens', el.line, `Raw ${d.prop} in style attribute bypasses token typefaces; use var(--lp-font-*)`, `${d.prop}: ${d.value}`);
        }
      }
    }
  }
  const COLOR_ATTRS = ['fill', 'stroke', 'stop-color', 'flood-color', 'lighting-color', 'color', 'bgcolor'];
  for (const el of m.all) {
    if (isBrandLogo(el)) continue;
    for (const a of COLOR_ATTRS) {
      if (el.attrs[a] === undefined) continue;
      for (const x of el.attrs[a].matchAll(HEX_RE)) hit(el.line, x[0], `a ${a}= attribute`);
    }
  }
  for (const s of m.scripts) {
    const text = s.text;
    for (const x of text.matchAll(HEX_RE)) {
      const before = text[x.index - 1] || '';
      const after = text[x.index + x[0].length] || '';
      if (/['"`(,:\s]/.test(before) && /['"`);,\s]/.test(after) && !/&/.test(before)) {
        const lines = text.slice(0, x.index).split('\n').length - 1;
        hit(s.el.line + lines, x[0], '<script>');
      }
    }
  }
  if (!m.opts.catalog) {
    const partEls = m.all.filter((el) => 'data-part' in el.attrs && !insideDemo(el));
    for (const el of partEls) {
      const id = (el.attrs['data-part'] || '').trim();
      if (!VALID_PART_RE.test(id)) {
        report('hardcoded-hex-outside-tokens', el.line, `Unknown data-part="${id}"; keep data-part only on sections adopted from the 101 catalog parts and omit data-part on Custom sections`, `data-part="${id}"`);
      }
    }
    const validParts = partEls.filter((el) => VALID_PART_RE.test((el.attrs['data-part'] || '').trim()));
    const hasSiteHeader = m.all.some((el) => el.tag === 'header' && !insideDemo(el)
      && !closest(el.parent, (n) => ['article', 'blockquote', 'dialog'].includes(n.tag) || isUiPreview(n)));
    const hasSiteFooter = m.all.some((el) => el.tag === 'footer' && !isNonSiteFooter(el));
    if (!m.opts.partial && hasSiteHeader && hasSiteFooter && validParts.length < 2) {
      report('hardcoded-hex-outside-tokens', 1, `Full page shell (<header> + <footer>) adopts ${validParts.length} catalog [data-part] block(s); adopt at least 2 catalog [data-part] parts for shell and working blocks and reserve Custom for showpiece chapters`);
    } else if (m.opts.partial && hasSiteHeader && topLevelSections(m).length >= 2 && validParts.length < 1) {
      report('hardcoded-hex-outside-tokens', 1, 'Design-option preview adopts 0 catalog [data-part] sections; adopt at least 1 catalog [data-part] (header shell, hero or chapter 2) instead of writing the entire preview from scratch');
    }
  }
}

// 2. missing-hashtag-meta
function checkHashtags(m) {
  const known = new Map();
  for (const [axis, tags] of Object.entries(HASHTAG_AXES)) for (const t of tags) known.set(t, axis);
  if (!m.metaTag) {
    if (!m.opts.catalog) report('missing-hashtag-meta', 1, 'No <meta name="lh-hashtags" content="..."> with one tag from each of purpose, domain, visual, motion and tone');
    return;
  }
  const unknown = m.hashtags.filter((t) => !known.has(t));
  if (unknown.length) report('missing-hashtag-meta', m.metaTag.line, `Unknown hashtag(s): ${unknown.join(' ')}`, m.metaTag.attrs.content);
  const covered = new Set(m.hashtags.filter((t) => known.has(t)).map((t) => known.get(t)));
  // A parts catalog spans several sites, so it only needs known tags; a page needs every axis.
  const missingAxes = m.opts.catalog ? [] : Object.keys(HASHTAG_AXES).filter((a) => !covered.has(a));
  if (missingAxes.length) report('missing-hashtag-meta', m.metaTag.line, `lh-hashtags has no tag for axis: ${missingAxes.join(', ')}`, m.metaTag.attrs.content);
}

// 3. stacked-three-card-grids
const THREE_CLASS_RE = /(^|\s)(grid-3|cols-3|three-col|cards-3)(\s|$)/;
function isThreeEqualColumns(value) {
  const v = value.trim().toLowerCase();
  if (/^repeat\(\s*3\s*,/.test(v)) return true;
  const cols = splitTopLevel(v.replace(/\s+/g, ' '), ' ');
  return cols.length === 3 && cols.every((c) => c === cols[0]);
}
function checkStackedGrids(m) {
  const compounds = [];
  for (const r of m.rules) {
    if (r.demo || isMobileOnlyMedia(r.atRule)) continue;
    if (!r.decls.some((d) => d.prop === 'grid-template-columns' && isThreeEqualColumns(m.resolveVars(d.value)))) continue;
    for (const sel of r.selector.split(',')) compounds.push(lastCompound(sel));
  }
  const isThreeCol = (el) => THREE_CLASS_RE.test(el.attrs.class || '')
    || /grid-template-columns\s*:\s*repeat\(\s*3\s*,/i.test(el.attrs.style || '')
    || compounds.some((c) => matchesCompound(el, c));
  const topSections = m.all.filter((el) => el.tag === 'section' && !insideDemo(el)
    && !closest(el.parent, (n) => n.tag === 'section'));
  const flags = topSections.map((sec) => [...walk(sec)].some((n) => n.type === 'element' && isThreeCol(n)));
  for (let i = 1; i < topSections.length; i++) {
    if (flags[i] && flags[i - 1]) {
      report('stacked-three-card-grids', topSections[i].line,
        'Two adjacent sections both use a 3-equal-column grid; change one to a 5:7 split, alternating rows, a table or a metric strip',
        `<section${topSections[i].attrs.class ? ` class="${topSections[i].attrs.class}"` : ''}>`);
    }
  }
}

// 4. abstract-hero-no-visual
function svgIsVisual(el) {
  if ('data-diagram' in el.attrs || 'data-chart' in el.attrs) return true;
  if (closest(el.parent, (n) => ['nav', 'button', 'a'].includes(n.tag))) return false;
  const vb = (el.attrs.viewbox || '').trim().split(/[\s,]+/).map(Number);
  return vb.length === 4 && vb[2] >= 120;
}
const hasHeroVisual = (el) => [...walk(el)].some((n) => n.type === 'element' && (
  ['img', 'picture', 'video', 'canvas'].includes(n.tag)
  || 'data-ui-preview' in n.attrs
  || (n.tag === 'svg' && svgIsVisual(n))));
// A page without [data-hero] uses a <header class="hero"> or <div class="hero"> placed before the
// first <section> when it holds an <h1> or a visual; otherwise its first <section>.
function pageHero(m) {
  const marked = m.all.find((el) => 'data-hero' in el.attrs && !insideDemo(el));
  if (marked) return marked;
  const firstSection = m.all.find((el) => el.tag === 'section' && !insideDemo(el));
  const limit = firstSection ? m.all.indexOf(firstSection) : m.all.length;
  const classed = m.all.slice(0, limit).find((el) => ['header', 'div'].includes(el.tag) && hasClass(el, 'hero') && !insideDemo(el)
    && (hasHeroVisual(el) || [...walk(el)].some((n) => n.type === 'element' && n.tag === 'h1')));
  return classed || firstSection;
}
// Top-level sections: <section> elements outside UI demos and not nested in another <section>.
// A hero section carries [data-hero] or contains (or is) the page hero found by pageHero.
function topLevelSections(m) {
  return m.all.filter((el) => el.tag === 'section' && !insideDemo(el) && !closest(el.parent, (n) => n.tag === 'section'));
}
const isHeroSection = (sec, hero) => 'data-hero' in sec.attrs || (!!hero && !!closest(hero, (n) => n === sec));
const nonHeroSectionsOf = (m) => { const hero = pageHero(m); return topLevelSections(m).filter((sec) => !isHeroSection(sec, hero)); };
function checkHeroVisual(m) {
  if (m.opts.catalog) return;
  if ((m.hashtags || []).includes('#typography-led')) return;
  const hero = pageHero(m);
  if (!hero) return;
  const visual = hasHeroVisual(hero);
  if (!visual) {
    report('abstract-hero-no-visual', hero.line,
      'The hero has no real visual (img, picture, video, canvas, diagram svg or [data-ui-preview]); add product UI, a diagram or art-directed photography, or tag the page #typography-led',
      `<${hero.tag}${hero.attrs.class ? ` class="${hero.attrs.class}"` : ''}>`);
  }
}

// 5. ai-poem-headline
const POEM_PHRASES = ['次世代の', 'を再定義', 'ビジネスを加速', 'シームレスな体験', '革新的なソリューション', '未来を切り拓く',
  '無限の可能性', '圧倒的な効率', 'Revolutionize', 'Unleash the power', 'Supercharge your', 'Seamless experience', 'Next-generation platform'];
function checkPoem(m) {
  for (const el of m.all) {
    if (!['h1', 'h2'].includes(el.tag) && !hasClass(el, 'hero__lead')) continue;
    if (insideDemo(el)) continue;
    const text = squash(textOf(el));
    const hit = POEM_PHRASES.find((p) => text.toLowerCase().includes(p.toLowerCase()));
    if (hit) report('ai-poem-headline', el.line, `Cliché AI marketing phrase 「${hit}」; say who it is for and what concretely changes`, text);
  }
}

// 6. neon-purple-gradient-slop
const NEON_HEX = ['#7c3aed', '#8b5cf6', '#a855f7', '#ec4899', '#d946ef'];
function checkNeon(m) {
  const lineOfCss = (sb, idx) => m.lineOf(sb.offset + idx);
  for (const sb of m.styleBlocks) {
    for (const x of sb.full.matchAll(/(-webkit-)?background-clip\s*:\s*text/gi)) {
      report('neon-purple-gradient-slop', lineOfCss(sb, x.index), 'Gradient text via background-clip: text; use a solid --lp-ink or --brand-accent color', x[0]);
    }
  }
  for (const { el, value } of m.inlineStyles) {
    if (/background-clip\s*:\s*text/i.test(value)) report('neon-purple-gradient-slop', el.line, 'Gradient text via background-clip: text', value);
  }
  const values = [];
  for (const r of m.rules) for (const d of r.decls) values.push({ line: d.line ?? m.lineOf(d.offset), value: m.resolveVars(d.value) });
  for (const { el, value } of m.inlineStyles) values.push({ line: el.line, value: m.resolveVars(value) });
  for (const { line, value } of values) {
    for (const g of value.matchAll(/(?:repeating-)?(?:linear|radial|conic)-gradient\(/gi)) {
      const args = value.slice(g.index).toLowerCase();
      const hit = NEON_HEX.find((h) => new RegExp(`${h}(?![0-9a-f])`).test(args));
      if (hit) {
        report('neon-purple-gradient-slop', line, `Neon purple/pink gradient stop ${hit}; use a flat token surface or the token scrim`, value);
        break;
      }
    }
  }
}

// 7. infinite-cta-pulse
const CTA_COMPOUND_RE = /(^|[^\w-])button(?![\w-])|\.[\w-]*(btn|cta|button)[\w-]*/i;
const SPINNER_RE = /\b(spin|spinner|rotate|loading|loader)\b/i;
function checkCtaPulse(m) {
  for (const r of m.rules) {
    if (r.demo) continue;
    if (!r.selector.split(',').some((s) => CTA_COMPOUND_RE.test(lastCompound(s)))) continue;
    const anim = r.decls.filter((d) => d.prop === 'animation' || d.prop === 'animation-iteration-count' || d.prop === 'animation-name');
    if (!anim.some((d) => /\binfinite\b/i.test(d.value))) continue;
    const names = anim.map((d) => d.value).join(' ');
    if (SPINNER_RE.test(names)) continue;
    report('infinite-cta-pulse', r.line, 'Infinite animation on a button or CTA; let the CTA stay still and rely on contrast and placement', `${r.selector} { ${names} }`);
  }
}

// 8. excessive-reveal-motion
// Scroll reveals (.reveal, [data-reveal], a two-stop entrance @keyframes, a JS .animate entrance)
// keep the 16px travel budget. A @keyframes with three or more stops (0% 45% 100%) that no reveal
// selector uses is a looping UI demonstration, such as a card held up or a stamp pressed, and is exempt.
const REVEAL_SELECTOR_RE = /reveal/i;
function keyframeBlocks(text) {
  const out = [];
  for (const x of text.matchAll(/@(?:-webkit-)?keyframes\s+([\w-]+)\s*\{/gi)) {
    let depth = 1;
    let i = x.index + x[0].length;
    for (; i < text.length && depth; i++) {
      if (text[i] === '{') depth++;
      else if (text[i] === '}') depth--;
    }
    const body = text.slice(x.index + x[0].length, i);
    const stops = new Set();
    for (const y of body.matchAll(/(?:^|[{}])\s*([^{}]+?)\s*\{/g)) {
      for (const sel of y[1].split(',')) stops.add(sel.trim().toLowerCase());
    }
    out.push({ name: x[1], start: x.index, end: i, stops: stops.size });
  }
  return out;
}
function checkRevealMotion(m) {
  const sources = [
    ...m.styleBlocks.map((sb) => ({ text: sb.code, line: (i) => m.lineOf(sb.offset + i) })),
    ...m.inlineStyles.map(({ el, value }) => ({ text: value, line: () => el.line })),
    ...m.scripts.map((s) => ({ text: s.text, line: (i) => s.el.line + s.text.slice(0, i).split('\n').length - 1 })),
  ];
  const TRANSLATE_RES = [
    /translateY\(\s*(-?\d+(?:\.\d+)?)px\s*\)/gi,
    /translate3d\(\s*[^,()]+,\s*(-?\d+(?:\.\d+)?)px/gi,
    /translate\(\s*[^,()]+,\s*(-?\d+(?:\.\d+)?)px\s*\)/gi,
    /\btranslate\s*:\s*[-\w.%]+\s+(-?\d+(?:\.\d+)?)px/gi,
  ];
  const revealAnimations = new Set();
  for (const r of m.rules) {
    if (!REVEAL_SELECTOR_RE.test(r.selector)) continue;
    for (const d of r.decls) if (/^animation(-name)?$/.test(d.prop)) for (const w of d.value.split(/[\s,]+/)) revealAnimations.add(w);
  }
  for (const src of sources) {
    const demoRanges = keyframeBlocks(src.text).filter((k) => k.stops >= 3 && !revealAnimations.has(k.name));
    for (const re of TRANSLATE_RES) {
      for (const x of src.text.matchAll(re)) {
        if (demoRanges.some((k) => x.index > k.start && x.index < k.end)) continue;
        if (Math.abs(Number(x[1])) >= 28) {
          report('excessive-reveal-motion', src.line(x.index), `Reveal travel of ${Math.abs(Number(x[1]))}px; keep vertical reveal movement at 16px or less`, x[0]);
        }
      }
    }
  }
  const css = m.styleBlocks.map((sb) => sb.code).join('\n');
  const hasKeyframes = /@keyframes\s/i.test(css);
  const hasReveal = m.rules.some((r) => /reveal/i.test(r.selector) && r.decls.some((d) => /^(transition|animation)/.test(d.prop)));
  const hasReduce = /@media[^{]*prefers-reduced-motion\s*:\s*reduce/i.test(css);
  if ((hasKeyframes || hasReveal) && !hasReduce) {
    const first = m.styleBlocks.find((sb) => /@keyframes\s|reveal/i.test(sb.code));
    report('excessive-reveal-motion', first ? m.lineOf(first.offset) : 1,
      'Animations or reveal transitions without @media (prefers-reduced-motion: reduce); add a reduced-motion rule that removes transforms and transitions');
  }
}

// 9. missing-japanese-heading-wrap
// A page whose h1 and h2 are a logo image or short labels (Products, 代表者紹介, 宿泊する) has nothing to break.
// When <span class="ib"> is used without word-break: auto-phrase / text-wrap: balance, .ib must actually define
// display: inline-block (or inline-flex) in CSS or inline style; bare unstyled <span class="ib"> does nothing.
const HEADING_JA_RE = /[ぁ-んァ-ヶ一-龠々ー]/g;
const HEADING_WRAP_MIN = 8;
function hasInlineBlockRuleForIb(m) {
  return m.rules.some((r) => !r.demo
    && r.selector.split(',').some((s) => /\.ib(?![\w-])/.test(lastCompound(s)))
    && r.decls.some((d) => d.prop === 'display' && /^inline-(?:block|flex)\b/i.test(m.resolveVars(d.value).trim())));
}
function headingHasStyledIb(m, headingEl, ibDefinedInCss) {
  const spans = [...walk(headingEl)].filter((n) => n.type === 'element' && n.tag === 'span' && hasClass(n, 'ib'));
  if (!spans.length) return false;
  if (ibDefinedInCss) return true;
  return spans.every((n) => /(?:^|;)\s*display\s*:\s*inline-(?:block|flex)\b/i.test(n.attrs.style || ''));
}
function checkHeadingWrap(m) {
  const lang = (m.htmlEl?.attrs.lang || '').toLowerCase();
  if (!lang.startsWith('ja')) return;
  const longHeadings = m.all.filter((el) => (el.tag === 'h1' || el.tag === 'h2') && !insideDemo(el)
    && (textWithout(el, isAriaHidden).match(HEADING_JA_RE) || []).length >= HEADING_WRAP_MIN);
  if (!longHeadings.length) return;
  if (/auto-phrase/i.test(m.allCssText) || /text-wrap(?:-style)?\s*:\s*(balance|pretty)/i.test(m.allCssText)) return;
  const ibDefinedInCss = hasInlineBlockRuleForIb(m);
  const h1s = m.all.filter((el) => el.tag === 'h1' && !insideDemo(el));
  const longH1s = h1s.filter((h) => longHeadings.includes(h));
  const targetsToCheck = longH1s.length ? longH1s : longHeadings;
  if (targetsToCheck.every((h) => headingHasStyledIb(m, h, ibDefinedInCss))) return;
  const anyUnstyledIb = longHeadings.some((h) =>
    [...walk(h)].some((n) => n.type === 'element' && n.tag === 'span' && hasClass(n, 'ib')) && !headingHasStyledIb(m, h, ibDefinedInCss));
  report('missing-japanese-heading-wrap', targetsToCheck[0]?.line || h1s[0]?.line || longHeadings[0].line,
    anyUnstyledIb
      ? '<span class="ib"> in a Japanese heading has no .ib { display: inline-block } rule; define .ib { display: inline-block } or add word-break: auto-phrase with text-wrap: balance'
      : 'Japanese headings can orphan particles; add word-break: auto-phrase with text-wrap: balance, or wrap h1 phrases in <span class="ib"> with .ib { display: inline-block }');
}

// 10. ungrounded-hype-statistic
// Superlative claims fail whether or not a note sits next to them. Measured figures such as
// −62%, 218拠点 or 1,200名 pass without a note. Data inside [data-ui-preview], <pre> and <code> is product UI, not a claim.
const HYPE_RES = [
  /(?<![\d.])99(?:\.\d+)?\s*[%％]/,
  /(?<![A-Za-z])No\.?\s?1(?![\d.])/i,
  /ナンバーワン|ナンバー1|圧倒的\s*(?:No|ナンバー|シェア)/i,
  /(?:国内|業界|日本|世界)(?:最大|最高|最速)級?/,
  /\d{1,3}(?:,\d{3})+\s*社(?:以上|突破|超)|\d+(?:\.\d+)?\s*万社/,
  /満足度\s*[:：]?\s*9\d/,
];
// 世界初, 日本初, 国内初 and 業界初 can be a published historical fact, so they only WARN.
const FIRST_CLAIM_RE = /(?:業界|国内|日本|世界)初/;
function checkHype(m) {
  const seen = new Set();
  for (const node of visibleTexts(m)) {
    if (closest(node, (n) => 'data-ui-preview' in n.attrs || n.tag === 'pre' || n.tag === 'code')) continue;
    const first = FIRST_CLAIM_RE.exec(node.text);
    if (first && !seen.has(`${node.line}:${first[0]}`)) {
      seen.add(`${node.line}:${first[0]}`);
      warn('ungrounded-hype-statistic', node.line, `First-ever claim 「${first[0]}」; keep it only with a published, objective fact or source such as a company history, otherwise delete it`, node.text);
    }
    for (const re of HYPE_RES) {
      const x = re.exec(node.text);
      if (!x || seen.has(`${node.line}:${x[0]}`)) continue;
      seen.add(`${node.line}:${x[0]}`);
      report('ungrounded-hype-statistic', node.line, `Superlative claim 「${x[0]}」; delete it or replace it with a measured figure such as 転記工数 −62% (a note does not excuse it)`, node.text);
    }
  }
}

// 11 and 12. external image hosts
const AVATAR_HOST_RE = /pravatar\.cc|randomuser\.me|ui-avatars\.com|(?:images\.)?unsplash\.com|thispersondoesnotexist\.com/i;
const PLACEHOLDER_HOST_RE = /via\.placeholder\.com|placehold\.co|placehold\.it|placeholder\.com|picsum\.photos|dummyimage\.com|placekitten\.com|fakeimg\.pl|loremflickr\.com/i;
function checkImageHosts(m) {
  const scan = (text, line, label) => {
    const a = AVATAR_HOST_RE.exec(text);
    if (a) report('fake-avatar-testimonial', line, `External stock or generated avatar image (${a[0]}); use a real customer logo, initials or an art-directed photo`, label);
    const p = PLACEHOLDER_HOST_RE.exec(text);
    if (p) report('placeholder-image-service', line, `Placeholder image service (${p[0]}); generate or supply a real text-free photo`, label);
  };
  for (const el of m.all) {
    for (const [name, value] of Object.entries(el.attrs)) {
      if (/^(src|srcset|href|poster|style|data-src|data-srcset|content)$/.test(name) && value) scan(value, el.line, `${name}="${value}"`);
    }
    if (el.tag === 'img') {
      const src = el.attrs.src;
      if (src === undefined || src.trim() === '' || src.trim() === '#') {
        report('placeholder-image-service', el.line, '<img> with an empty src; point it at a real asset', `<img src="${src ?? ''}">`);
      }
    }
  }
  for (const sb of m.styleBlocks) {
    for (const x of sb.code.matchAll(/url\(([^)]*)\)/gi)) scan(x[1], m.lineOf(sb.offset + x.index), x[0]);
  }
}

// 13. photo-tag-without-media
function checkPhotoTags(m) {
  const tags = m.hashtags || [];
  const imgs = m.all.filter((el) => el.tag === 'img' && !insideDemo(el)).length;
  const videos = m.all.filter((el) => el.tag === 'video' && !insideDemo(el)).length;
  const line = m.metaTag?.line || 1;
  for (const t of ['#photo-heavy', '#sizzle-mood']) {
    if (tags.includes(t) && imgs < 2) report('photo-tag-without-media', line, `${t} needs at least 2 <img> photographs (found ${imgs})`);
  }
  if (tags.includes('#video-loop') && videos === 0) {
    const hero = pageHero(m);
    const standin = m.opts.partial || (hero && ('data-standin-film' in hero.attrs
      || ['H18', 'H19'].includes(hero.attrs['data-part'])
      || [...walk(hero)].some((n) => n.type === 'element' && 'data-standin-film' in n.attrs)));
    if (!standin) report('photo-tag-without-media', line, '#video-loop needs a <video> element (or --partial-preview / H18 / [data-standin-film] during concept preview)');
  }
}

// 14. video-missing-poster-or-attrs
function checkVideo(m) {
  const videos = m.all.filter((el) => el.tag === 'video');
  for (const v of videos) {
    const missing = ['muted', 'playsinline', 'poster'].filter((a) => !(a in v.attrs));
    if (missing.length) report('video-missing-poster-or-attrs', v.line, `<video> lacks ${missing.join(', ')}`, `<video ${Object.keys(v.attrs).join(' ')}>`);
  }
  if (!videos.length) return;
  const toggle = m.all.some((el) => 'data-video-toggle' in el.attrs
    || (el.tag === 'button' && /一時停止|停止|pause/i.test(el.attrs['aria-label'] || '')));
  if (!toggle) report('video-missing-poster-or-attrs', videos[0].line, 'Page with <video> has no pause control ([data-video-toggle] or a button with aria-label 一時停止 / pause)');
}

// 15. image-missing-dimensions-or-alt
function checkImgAttrs(m) {
  for (const el of m.all) {
    if (el.tag !== 'img') continue;
    const missing = ['alt', 'width', 'height'].filter((a) => !(a in el.attrs) || (a !== 'alt' && !String(el.attrs[a]).trim()));
    if (missing.length) report('image-missing-dimensions-or-alt', el.line, `<img> lacks ${missing.join(', ')}; every image needs alt and explicit width and height`, `<img src="${el.attrs.src || ''}">`);
  }
}

// 16. hero-media-without-scrim
// Only text copy needs the scrim. A logo ([data-brand-logo]) or a pause control ([data-video-toggle]) alone
// on the media keeps the film's own color; the header, nav, screen-reader text and SVG titles do not count.
const SCRIM_SKIP = (n) => ['header', 'nav'].includes(n.tag) || 'data-brand-logo' in n.attrs || 'data-video-toggle' in n.attrs
  || hasClass(n, 'sr-only') || isAriaHidden(n) || isDemoControls(n)
  || (['title', 'desc'].includes(n.tag) && !!closest(n.parent, (p) => p.tag === 'svg'));
function checkScrim(m) {
  for (const el of m.all) {
    if ((el.attrs['data-hero-media'] || '') !== 'bleed') continue;
    const nodes = [...walk(el)].filter((n) => n.type === 'element');
    if (!nodes.some((n) => ['img', 'video', 'picture'].includes(n.tag))) continue;
    const hero = closest(el, (n) => 'data-hero' in n.attrs) || closest(el, (n) => n.tag === 'section') || el;
    if ([el, hero].some((scope) => [...walk(scope)].some((n) => n.type === 'element' && (hasClass(n, 'hero__scrim') || 'data-hero-scrim' in n.attrs)))) continue;
    if (!squash(textWithout(hero, SCRIM_SKIP))) continue;
    report('hero-media-without-scrim', el.line, 'Full-bleed hero media carries text without a .hero__scrim or [data-hero-scrim] layer', `<${el.tag} data-hero-media="bleed">`);
  }
}

// 17. dishonest-comparison-table
const BARE_CROSS = new Set(['×', '✕', '✖', '✗', '✘', 'x', 'X', '×︎']);
function checkComparison(m) {
  for (const table of m.all.filter((el) => el.tag === 'table')) {
    if (!('data-comparison' in table.attrs) && !/他社|従来/.test(textOf(table))) continue;
    const rows = [...walk(table)].filter((n) => n.type === 'element' && n.tag === 'tr');
    const grid = rows.map((tr) => elementChildren(tr).filter((c) => c.tag === 'td' || c.tag === 'th')
      .map((c) => BARE_CROSS.has(squash(textOf(c)))));
    const rowHit = grid.findIndex((cells) => cells.filter(Boolean).length >= 3);
    const width = Math.max(0, ...grid.map((r) => r.length));
    let colHit = -1;
    for (let j = 0; j < width && colHit < 0; j++) if (grid.filter((r) => r[j]).length >= 3) colHit = j;
    if (rowHit >= 0 || colHit >= 0) {
      report('dishonest-comparison-table', rowHit >= 0 ? rows[rowHit].line : table.line,
        'Comparison table marks 3 or more cells with a bare ×; write what the alternative does instead (「月次の手作業で対応」「要個別見積」)');
    }
  }
}

// 18. emoji-as-feature-icon
const EMOJI_RE = /\p{Emoji_Presentation}|\p{Extended_Pictographic}️|[✨⚡⭐]/u;
function checkEmoji(m) {
  for (const node of visibleTexts(m)) {
    if (closest(node, (n) => n.tag === 'pre' || n.tag === 'code')) continue;
    const x = EMOJI_RE.exec(node.text);
    if (x) report('emoji-as-feature-icon', node.line, `Decorative emoji 「${x[0]}」; use a Lucide icon, an inline diagram or plain text`, node.text);
  }
}

// 19. cliche-dummy-copy
const DUMMY_RE = /lorem ipsum|サンプル株式会社|株式会社サンプル|山田\s?太郎|鈴木\s?花子|[〇○]{2}株式会社|株式会社[〇○]{2}|テキストが入ります|ここに説明文|ダミーテキスト/i;
function checkDummy(m) {
  const seen = new Set();
  const hit = (line, text) => {
    const x = DUMMY_RE.exec(text);
    if (!x || seen.has(`${line}:${x[0]}`)) return;
    seen.add(`${line}:${x[0]}`);
    report('cliche-dummy-copy', line, `Placeholder copy 「${x[0]}」; write realistic fictional names and real sentences`, text);
  };
  for (const node of visibleTexts(m, { includeDemo: true })) hit(node.line, node.text);
  for (const el of m.all) {
    for (const a of ['alt', 'placeholder', 'title', 'value', 'aria-label', 'content']) if (el.attrs[a]) hit(el.line, el.attrs[a]);
  }
}

// 20. arrow-glyph-in-cta
const CTA_CLASS_RE = /(^|[\s_-])(btn|cta|button)(?=$|[\s_-])/i;
const ARROW_RE = /→|->|⇒|≫|➔|➜|⟶|»|↗|↘|↓|↑/;
const LUCIDE_ARROW_NAME_RE = /^(?:arrow-(?:up-)?right|move-(?:up-)?right|chevrons-right)$/i;
const LUCIDE_ARROW_CLASS_RE = /\b(?:lucide-(?:arrow-(?:up-)?right|move-(?:up-)?right|chevrons-right)|fa-arrow-(?:up-)?right|bi-arrow-(?:up-)?right)\b/i;
const JSX_ARROW_ICON_TAG_RE = /^(?:Lucide|Icon|Fi|Hi|HiOutline|Tb|Ri)?(?:Arrow(?:Up)?Right|Move(?:Up)?Right|ChevronsRight)(?:Icon)?$/;
const SVG_DIAG_UP_RIGHT_LINE_RE = /\bx1\s*=\s*["']?[5-8](?:\.\d+)?["']?[^>]*\by1\s*=\s*["']?1[6-9](?:\.\d+)?["']?[^>]*\bx2\s*=\s*["']?1[6-9](?:\.\d+)?["']?[^>]*\by2\s*=\s*["']?[5-8](?:\.\d+)?["']?/i;
const SVG_DIAG_UP_RIGHT_PATH_RE = /M\s*[5-8](?:\.\d+)?[\s,]+1[6-9](?:\.\d+)?\s*(?:L\s*)?1[6-9](?:\.\d+)?[\s,]+[5-8](?:\.\d+)?\b/i;

function isScreenReaderOnly(el) {
  return hasClass(el, 'sr-only') || hasClass(el, 'visually-hidden');
}

function findGratuitousArrowIcon(ctaEl) {
  for (const n of walk(ctaEl)) {
    if (n === ctaEl || n.type !== 'element') continue;
    if (n.rawTag && JSX_ARROW_ICON_TAG_RE.test(n.rawTag)) return `<${n.rawTag}>`;
    const lucideName = (n.attrs['data-lucide'] || '').trim();
    if (lucideName && LUCIDE_ARROW_NAME_RE.test(lucideName)) return `data-lucide="${lucideName}"`;
    const clsMatch = LUCIDE_ARROW_CLASS_RE.exec(n.attrs.class || '');
    if (clsMatch) return `.${clsMatch[0]}`;
    if (n.tag === 'svg' && !('data-brand-logo' in n.attrs)) {
      for (const sub of walk(n)) {
        if (sub.type !== 'element') continue;
        if (sub.tag === 'path' && SVG_DIAG_UP_RIGHT_PATH_RE.test(sub.attrs.d || '')) return 'diagonal ↗ <svg>';
        if (sub.tag === 'line') {
          const rawLine = `x1="${sub.attrs.x1 || ''}" y1="${sub.attrs.y1 || ''}" x2="${sub.attrs.x2 || ''}" y2="${sub.attrs.y2 || ''}"`;
          if (SVG_DIAG_UP_RIGHT_LINE_RE.test(rawLine)) return 'diagonal ↗ <svg>';
        }
      }
    }
  }
  return null;
}

function checkArrows(m) {
  for (const el of m.all) {
    const isCta = el.tag === 'button' || el.tag === 'a' || el.attrs.role === 'button'
      || (el.tag === 'input' && /^(submit|button)$/i.test(el.attrs.type || ''));
    if (!isCta || insideDemo(el)) continue;
    const text = el.tag === 'input' ? (el.attrs.value || '') : textOf(el);
    const x = ARROW_RE.exec(text);
    if (x) {
      report('arrow-glyph-in-cta', el.line, `Arrow glyph 「${x[0]}」 in a CTA label; use plain destination or action words alone (do not replace with decorative arrow icons)`, text);
      continue;
    }
    if (el.tag !== 'input') {
      const visibleLabel = squash(textWithout(el, (n) => n.tag === 'svg' || isScreenReaderOnly(n)));
      if (visibleLabel) {
        const iconHit = findGratuitousArrowIcon(el);
        if (iconHit) {
          report('arrow-glyph-in-cta', el.line, `Gratuitous arrow icon (${iconHit}) inside a text-bearing <${el.tag}>; use plain destination or action words alone (do not replace with decorative arrow icons; icon-only controls with aria-label remain allowed)`, visibleLabel);
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Rules 21-26: text density (keep every section at the subtracted level)
// ---------------------------------------------------------------------------

const charCount = (s) => [...s.replace(/\s+/g, '')].length;
const periodCount = (s) => (s.match(/。/g) || []).length;
// A short phrase is measured without its 、 and ・ marks.
const phraseCount = (s) => [...s.replace(/[\s、・，,]+/g, '')].length;
const isUiPreview = (n) => 'data-ui-preview' in n.attrs;
const isAriaHidden = (n) => n.attrs['aria-hidden'] === 'true';
const outsideScope = (el) => insideDemo(el) || !!closest(el, isUiPreview);

// Text of `node` without the subtrees for which skip(element) is true.
function textWithout(node, skip) {
  if (node.type === 'text') return node.text;
  if (node.type !== 'element' || ['script', 'style', 'template', 'noscript'].includes(node.tag) || skip(node)) return '';
  return node.children.map((c) => textWithout(c, skip)).join('');
}

// Heroes checked by rule 23. A parts catalog checks every [data-hero] and has no hero without one;
// a page uses its first [data-hero], else a <header>/<div class="hero"> before the first <section>, else that <section>.
function heroesOf(m) {
  const marked = m.all.filter((el) => 'data-hero' in el.attrs && !insideDemo(el)
    && !closest(el.parent, (n) => 'data-hero' in n.attrs));
  if (m.opts.catalog) return marked;
  const hero = pageHero(m);
  return hero ? [hero] : [];
}

// 21. section-footnote-disclaimer
const FOOTNOTE_CLASSES = ['metric-note', 'table-foot', 'tickets-note', 'plan-notes', 'form-legal', 'field__hint'];
// Lines that apologise for the page being a mock. A finished page never says it is a demo.
const META_EXCUSE_RE = /この画面だけで動くデモ|作例です|デモ用の宛先|架空のイベント|実際の応募はできません|実際の申込はできません|画像はイメージです/;
const FIGCAPTION_LIMIT = 28;
// Working notes copied from BRIEF.md: status markers and source or check-date memos. They never belong on the page.
const SCRIPT_MEMO_RE = /[\[［](?:確定|補完案|要確認|Confirmed|Proposed|To confirm)\s*[\]］:：]|[\[［](?:仮置き|Synthetic)|[（(]\s*出典\s*[:：][^）)]+[）)]|\(\s*Source\s*:\s*[^)]+\)|20\d{2}年\d{1,2}月(?:\d{1,2}日)?確認|(?:言葉の役割|Copy role)\s*[:：]|キャッチなし\s*[（(]|No tagline\s*[（(]|素材メモ\s*[（(:：]|COPY-pass1-[A-Z]|演出メモ|Direction note\s*:/;
// Production directions from the copy (キャッチなし（ロゴのみ）, No tagline (...), 素材メモ（非掲載）) must not reach alt or aria-label either.
const ATTR_MEMO_RE = /キャッチなし|No tagline|素材メモ|言葉の役割\s*[:：]|Copy role\s*[:：]|COPY-pass1-[A-Z]|演出メモ|Direction note\s*:/i;
// A parenthesised as-of note such as 「（2026年12月時点）」 after a figure. WARN: keep it only when the user asked for a stated base date.
const AS_OF_NOTE_RE = /[（(]\s*(?:20\d{2}|令和\d+)年(?:\d{1,2}月)?(?:\d{1,2}日)?(?:時点|現在)\s*[）)]/;
const AS_OF_SKIP = (n) => ['details', 'footer', 'time'].includes(n.tag) || isUiPreview(n) || isDemoControls(n);
// Action button labels stuffed with parenthetical remaining counts: e.g. さらに表示（残り {remaining} 件） / もっと見る (残り64件) / Load more ({count} remaining)
const ACTION_REMAINING_COUNT_RE = /(?:さらに表示|もっと見る|一覧を見る|すべて表示|続きを読む|読み込む|表示する|Load\s+more|Show\s+more|View\s+more|See\s+more)\s*[（(][^）)]*(?:残り|あと|全\s*(?:\d+|\$?\{[^}]+\})|(?:\d+|\$?\{[^}]+\})\s*件|remaining\b|left\b|items\b)[^）)]*[）)]/i;
// Defensive CYA ("Cover-Your-Ass") backend implementation / rate-limit memory-map excuses leaked into LP copy
const CYA_EXCUSE_RES = [
  /(?:回数制限|レート制限|レートリミット|悪用防止|乱用防止)のため[^\n。]{0,90}(?:接続元\s*IP|IP\s*アドレス|識別子|メモリ内|インスタンス|保持|管理|記録)/i,
  /(?:DNS\s*照会|TLS\s*接続)[、・,\s]+[^\n。]{0,60}(?:決められたパスへの\s*GET|HTTP\s*(?:GET|HEAD)\s*リクエストのみ)/i,
  /for\s+rate[- ]limiting[^\n.]{0,100}(?:source\s+IP|identifier|in[- ]memory|instance\s+memory)/i,
];
const LEGAL_POLICY_HEADING_RE = /プライバシーポリシー|個人情報保護方針|利用規約|サービス利用規約|Privacy\s+Policy|Terms\s+of\s+(?:Service|Use)\b/i;
const LEGAL_POLICY_PATH_RE = /(?:^|[\\/])(?:privacy(?:-policy)?|terms(?:-of-(?:service|use))?|legal)(?:[\\/]|[-_.]|$)/i;
const CYA_EXCUSE_MESSAGE =
  'Defensive CYA implementation disclaimer in LP prose; delete the over-claim that needed defending (move data-handling specifics to /privacy if legally required)';
function findCyaExcuse(text) {
  const sq = squash(text || '');
  if (!sq) return null;
  for (const re of CYA_EXCUSE_RES) {
    const hit = re.exec(sq);
    if (hit) return hit[0];
  }
  return null;
}
function isLegalPolicyHtml(m) {
  return m.all.some((el) => {
    if (insideDemo(el) || closest(el, isUiPreview)) return false;
    if (el.tag === 'h1' || el.tag === 'title') return LEGAL_POLICY_HEADING_RE.test(squash(textOf(el)));
    if (el.tag === 'main') return LEGAL_POLICY_HEADING_RE.test(el.attrs['aria-label'] || '');
    return false;
  });
}
function checkFootnotes(m) {
  let memo = false;
  for (const node of visibleTexts(m)) {
    const x = SCRIPT_MEMO_RE.exec(node.text);
    if (x) {
      memo = true;
      report('section-footnote-disclaimer', node.line, `Script memo 「${x[0]}」 left on the page; delete the status marker or source note and keep only the copy`, node.text);
    }
    const y = AS_OF_NOTE_RE.exec(node.text);
    if (y && !closest(node, AS_OF_SKIP)) {
      warn('section-footnote-disclaimer', node.line, `As-of note 「${y[0]}」; delete it unless the user asked to state the base date of this figure`, node.text);
    }
  }
  if (!memo) {
    // The marker may be split across inline elements such as <strong>.
    const x = SCRIPT_MEMO_RE.exec([...visibleTexts(m)].map((n) => n.text.replace(/\s+/g, '')).join(''));
    if (x) report('section-footnote-disclaimer', 1, `Script memo 「${x[0]}」 left on the page; delete the status marker or source note and keep only the copy`, x[0]);
  }
  for (const el of m.all) {
    if (insideDemo(el)) continue;
    for (const name of ['alt', 'aria-label']) {
      const value = el.attrs[name];
      if (!value) continue;
      const x = ATTR_MEMO_RE.exec(value) || SCRIPT_MEMO_RE.exec(value);
      if (x) report('section-footnote-disclaimer', el.line, `Script memo 「${x[0]}」 in ${name}; a production direction is not page copy, so name only the brand, work, product or control`, `${name}="${value}"`);
    }
  }
  let excused = false;
  for (const node of visibleTexts(m, { includeDemo: true })) {
    const x = META_EXCUSE_RE.exec(node.text);
    if (!x) continue;
    excused = true;
    report('section-footnote-disclaimer', node.line, `Meta excuse 「${x[0]}」; delete it and let the page read as the finished site`, node.text);
  }
  if (!excused) {
    // The phrase may be split across inline elements such as <br> or <strong>.
    const x = META_EXCUSE_RE.exec([...visibleTexts(m, { includeDemo: true })].map((n) => n.text.replace(/\s+/g, '')).join(''));
    if (x) report('section-footnote-disclaimer', 1, `Meta excuse 「${x[0]}」; delete it and let the page read as the finished site`, x[0]);
  }
  for (const el of m.all) {
    if (insideDemo(el)) continue;
    const cls = FOOTNOTE_CLASSES.find((c) => hasClass(el, c));
    if (cls || 'data-metric-note' in el.attrs) {
      const what = cls ? `.${cls}` : '[data-metric-note]';
      report('section-footnote-disclaimer', el.line, `Small-print note ${what}; delete it and keep the block to its main content (move needed conditions into a closed FAQ answer)`, squash(textOf(el)) || what);
      continue;
    }
    if (el.tag === 'figcaption' && !closest(el, isUiPreview)) {
      // A short label may end with one 。; notes that start with ※ or 注: are small print.
      const text = squash(textOf(el));
      if (/^(※|注[:：])/.test(text) || periodCount(text) > 1 || charCount(text) > FIGCAPTION_LIMIT) {
        report('section-footnote-disclaimer', el.line, `Explanatory <figcaption> (${charCount(text)} chars, ${periodCount(text)} 。); let the photo stand alone or keep one label of ${FIGCAPTION_LIMIT} chars or fewer with at most one 。 and no ※ or 注:`, text);
      }
    }
    const isActionEl = el.tag === 'button' || el.tag === 'a' || el.attrs.role === 'button'
      || (el.tag === 'input' && /^(submit|button)$/i.test(el.attrs.type || ''));
    if (isActionEl && !closest(el, isUiPreview)) {
      const actionLabel = el.tag === 'input' ? squash(el.attrs.value || '') : squash(textOf(el));
      const rc = ACTION_REMAINING_COUNT_RE.exec(actionLabel);
      if (rc) {
        report('section-footnote-disclaimer', el.line, 'Button label stuffs a parenthetical remaining count; keep the button to the plain action ("さらに表示") and show counts only once in the list header', rc[0]);
      }
    }
  }
  if (!m.opts.catalog && !isLegalPolicyHtml(m)) {
    const isCyaSkipped = (n) => ['code', 'pre', 'script', 'style', 'template', 'head', 'title'].includes(n.tag)
      || isUiPreview(n) || isDemoControls(n);
    const cyaTextOf = (el) => squash(textWithout(el, isCyaSkipped));
    for (const el of m.all) {
      if (['#root', 'html', 'head', 'body', 'script', 'style', 'template', 'title'].includes(el.tag)) continue;
      if (closest(el, isCyaSkipped)) continue;
      const hit = findCyaExcuse(cyaTextOf(el));
      if (!hit) continue;
      const childAlsoMatches = elementChildren(el).some(
        (ch) => !closest(ch, isCyaSkipped) && Boolean(findCyaExcuse(cyaTextOf(ch))),
      );
      if (childAlsoMatches) continue;
      report('section-footnote-disclaimer', el.line, CYA_EXCUSE_MESSAGE, hit);
    }
  }
}

// 22. eyebrow-heading-caption-sandwich
const EYEBROW_CLASSES = ['eyebrow', 'kicker', 'sec__label'];
const LEAD_CLASSES = ['sec__lead', 'section-lead'];
const NAV_HEADING_RE = /^(?:Services?|Our Services|Works|Selected Works|Projects|Open Source|OSS|Products|Practice|Capabilities|Offerings|Areas|Domains|Business|Portfolio|Cases|Case Studies|Clients|Facilities|Amenities|Gallery|Journal|Writing|Articles|Insights|Blog|News|Updates|Press|Principal|Founder|Profile|Leadership|Team|People|About|Company|Studio|Overview|Access|Location|FAQ|Pricing|Plans|Contact|Inquiries|Get in Touch|Book a Call|Consultation|Start a Conversation|Entry|取り組み|事業内容|事業紹介|事業領域|サービス|提供サービス|業務内容|領域|支援事例|導入事例|制作実績|実績|事例|作品|作品集|プロダクト|製品|製品一覧|公開OSS|公開ツール|公開ソフトウェア|公開している道具|技術記事|執筆|記事|お知らせ|新着情報|施設案内|館内案内|設備|代表|代表者|代表紹介|代表者紹介|プロフィール|メンバー|チーム|会社概要|事務所概要|アクセス|よくある質問|料金|資料請求|ご相談|お問い合わせ・ご相談|無料相談|ご依頼の入口|ご相談の入口|お問い合わせ)$/i;
const CONTACT_BLURB_HEADING_RE = /^(?:Contact|Inquiries|Get in Touch|お問い合わせ|ご相談の入口|ご依頼の入口)$/i;
const nextElementSibling = (el) => {
  const sibs = elementChildren(el.parent);
  return sibs[sibs.indexOf(el) + 1] || null;
};
function resolvePrecedingH2(sibs, el) {
  const prev = sibs[sibs.indexOf(el) - 1];
  if (!prev) return { h2El: null, above: null };
  if (prev.tag === 'h2') return { h2El: prev, above: sibs[sibs.indexOf(prev) - 1] || null };
  if (['div', 'header'].includes(prev.tag)) {
    const pk = elementChildren(prev);
    if (pk.length >= 1 && pk[pk.length - 1].tag === 'h2'
      && pk.slice(0, -1).every((c) => looksLikeEyebrow(c) || isAriaHidden(c) || c.tag === 'svg')) {
      return {
        h2El: pk[pk.length - 1],
        above: pk.slice(0, -1).find((c) => looksLikeEyebrow(c)) || sibs[sibs.indexOf(prev) - 1] || null,
      };
    }
  }
  return { h2El: null, above: null };
}
function checkSandwich(m) {
  const isBrandOrCorp = !m.opts.catalog && (m.hashtags || []).some((t) => t === '#brand-site' || t === '#corporate');
  for (const el of m.all) {
    if (outsideScope(el)) continue;
    const eyebrow = EYEBROW_CLASSES.find((c) => hasClass(el, c));
    if (eyebrow && !closest(el, (n) => 'data-hero' in n.attrs)) {
      report('eyebrow-heading-caption-sandwich', el.line, `.${eyebrow} above a heading outside the hero; delete it and let the h2 stand alone`, squash(textOf(el)));
      continue;
    }
    const lead = LEAD_CLASSES.find((c) => hasClass(el, c));
    if (lead) {
      report('eyebrow-heading-caption-sandwich', el.line, `.${lead} under a section heading; delete it and go straight from the h2 to cards, photos, UI, a table or a form`, squash(textOf(el)));
      continue;
    }
    if (el.tag !== 'p' || LEAD_CLASSES.some((c) => hasClass(el, c))) continue;
    if (closest(el.parent, (n) => hasClass(n, 'section-head') || hasClass(n, 'sec__head'))) {
      report('eyebrow-heading-caption-sandwich', el.line, 'Caption <p> inside .section-head; keep only the heading', squash(textOf(el)));
      continue;
    }
    const sibs = elementChildren(el.parent);
    const { h2El, above } = resolvePrecedingH2(sibs, el);
    if (h2El) {
      const text = squash(textOf(el));
      if (!text) continue;
      if (above && looksLikeEyebrow(above)) {
        report('eyebrow-heading-caption-sandwich', el.line, `Label, <h2> and explanatory <p> stacked as a three-tier sandwich (「${excerptOf(textOf(above), 24)}」 above the heading); keep the heading and either the label or the sentence, not both`, text);
      } else if (periodCount(text) > SANDWICH_MAX_PERIODS || charCount(text) > SANDWICH_MAX_CHARS) {
        report('eyebrow-heading-caption-sandwich', el.line, `Explanatory <p> right after an <h2> (${charCount(text)} chars, ${periodCount(text)} 。); keep it to ${SANDWICH_MAX_CHARS} chars and ${SANDWICH_MAX_PERIODS} sentences or fewer, or delete it`, text);
      } else if (!m.opts.catalog && !closest(el, (n) => 'data-hero' in n.attrs)) {
        const h2Text = squash(textOf(h2El));
        const sec = closest(el, (n) => n.tag === 'section');
        const isCtaNode = (n) => (n.tag === 'a' && !!n.attrs.href) || n.tag === 'button';
        const hasCtaBelow = sec && [...walk(sec)].some((n) => n.type === 'element' && n !== sec
          && !closest(n, (p) => p === h2El || p === el) && isCtaNode(n));
        const hasForm = sec && [...walk(sec)].some((n) => n.type === 'element' && n.tag === 'form');
        const hasItemsBelow = sec && [...walk(sec)].some((n) => n.type === 'element' && n !== sec
          && (['article', 'ul', 'ol', 'dl', 'table', 'figure', 'form', 'details'].includes(n.tag)
            || isCtaNode(n) || isUiPreview(n)));
        if (isBrandOrCorp && NAV_HEADING_RE.test(h2Text) && hasItemsBelow) {
          report('eyebrow-heading-caption-sandwich', el.line, `Navigation heading 「${h2Text}」 followed by an explanatory <p> on a #brand-site / #corporate page; delete the <p> and let the standalone heading (T09–T11) lead straight into the items`, text);
        } else if (CONTACT_BLURB_HEADING_RE.test(h2Text) && hasCtaBelow && !hasForm) {
          report('eyebrow-heading-caption-sandwich', el.line, `Contact heading 「${h2Text}」 followed by an explanatory <p> and a link/button CTA; state the offer in the heading (C05 / C07) or delete the <p> and lead straight into the action`, text);
        }
      }
    }
  }
  checkCaptionFreeParts(m);
  if (!m.opts.catalog) {
    checkCenteredSandwiches(m);
    checkCrossSectionHeadingEchoHtml(m);
  }
  checkDuplicateMetricSummary(m.all, (line, message, excerpt) => report('eyebrow-heading-caption-sandwich', line, message, excerpt));
}

function checkCrossSectionHeadingEchoHtml(m) {
  const secs = topLevelSections(m);
  for (let i = 0; i + 1 < secs.length; i++) {
    const secA = secs[i];
    const secB = secs[i + 1];
    const tailCaptions = new Set();
    for (const el of walk(secA)) {
      if (el.type !== 'element') continue;
      if (!['a', 'figcaption'].includes(el.tag)) continue;
      if (
        insideDemo(el) ||
        closest(el, (n) => ['header', 'nav', 'footer', 'aside', 'h1', 'h2', 'h3', 'h4'].includes(n.tag) || isUiPreview(n))
      ) {
        continue;
      }
      const t = squash(textOf(el));
      if (charCount(t) >= 8) tailCaptions.add(t);
    }
    if (!tailCaptions.size) continue;
    for (const h of walk(secB)) {
      if (h.type !== 'element' || !['h2', 'h3'].includes(h.tag)) continue;
      if (insideDemo(h) || closest(h, (n) => ['header', 'footer', 'aside'].includes(n.tag) || isUiPreview(n))) continue;
      const hText = squash(textOf(h));
      if (tailCaptions.has(hText)) {
        report(
          'eyebrow-heading-caption-sandwich',
          h.line,
          `Heading 「${hText}」 repeats the exact caption or link text in the preceding section; delete the duplicate plate caption bar`,
          hText,
        );
        break;
      }
    }
  }
}

const METRIC_SUMMARY_TOKEN_RE = /(?<![\d/])(?!19\d\d\/|20\d\d\/)\d{1,3}\s*\/\s*\d{1,4}(?![\d/])|[−+-]?(?!19\d\d年|20\d\d年)\d+(?:,\d{3})*(?:\.\d+)?\s*(?:[%％]|件|名|社|か?月|ヶ月|ヵ月|カ月|週間?|年|日|倍|時間|分|秒|拠点|棟|回|本|万円|億円|円|px|ms)/gi;
const METRIC_STRIP_CLASS_RE = /(?:^|[\s_-])(?:metrics?|stats?|kpis?|numbers?|figures?|scale|results?|outcomes?|impacts?)(?:$|[\s_-]|__)/i;

function extractMetricSummaryTokens(text) {
  const out = [];
  const seen = new Set();
  for (const m of (text || '').matchAll(METRIC_SUMMARY_TOKEN_RE)) {
    const display = m[0].replace(/\s+/g, '');
    const norm = display.replace(/^[+-]/, '').replace(/^−/, '-').toLowerCase();
    if (!seen.has(norm)) {
      seen.add(norm);
      out.push({ norm, display });
    }
  }
  return out;
}

function isMetricSummaryTargetBlock(el, getText) {
  if (el.tag === 'dl') return true;
  if (!['ul', 'ol', 'div'].includes(el.tag)) return false;
  if ([...walk(el)].some((n) => n !== el && n.type === 'element' && ['dl', 'table', 'form', 'article', 'section'].includes(n.tag))) {
    return false;
  }
  const kids = elementChildren(el).filter((c) => !['#fragment', 'script', 'style'].includes(c.tag));
  if (METRIC_STRIP_CLASS_RE.test(el.attrs.class || '') || el.attrs['data-block'] === 'L11') {
    return extractMetricSummaryTokens(getText(el)).length >= 2;
  }
  if (kids.length < 2 || kids.length > 6) return false;
  let withMetric = 0;
  for (const k of kids) {
    const kt = squash(getText(k));
    if (!kt || charCount(kt) > 48) return false;
    if (extractMetricSummaryTokens(kt).length >= 1) withMetric++;
  }
  return withMetric >= 2;
}

function resolvePrecedingSummaryCallout(sibs, idx, getText) {
  const prev = idx > 0 ? sibs[idx - 1] : null;
  if (!prev || ['blockquote', 'dl', 'table', 'ul', 'ol', 'figure', 'form', 'details', 'nav', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(prev.tag)) {
    return null;
  }
  if (isMetricSummaryTargetBlock(prev, getText)) return null;
  if (prev.tag === 'p' || prev.tag === 'aside') return prev;
  if (prev.tag === 'div' || prev.tag === 'header') {
    if ([...walk(prev)].some((n) => n !== prev && n.type === 'element' && ['dl', 'table', 'ul', 'ol', 'form', 'details', 'article'].includes(n.tag))) {
      return null;
    }
    const pk = elementChildren(prev).filter((c) => !['#fragment', 'script', 'style'].includes(c.tag));
    if (pk.some((c) => HEADING_TAGS.includes(c.tag))) {
      const tail = pk[pk.length - 1];
      if (tail && ['p', 'div', 'aside'].includes(tail.tag) && !HEADING_TAGS.includes(tail.tag)) return tail;
      return null;
    }
    if (prev.tag === 'div') return prev;
  }
  return null;
}

function checkDuplicateMetricSummary(allEls, emit, { getText = (n) => squash(textOf(n)) } = {}) {
  const reportedSummaryNodes = new Set();
  for (const el of allEls) {
    if (outsideScope(el) || !el.parent) continue;
    if (!closest(el, (n) => n.tag === 'section' || n.tag === 'article')) continue;
    if (!isMetricSummaryTargetBlock(el, getText)) continue;
    const sibs = elementChildren(el.parent).filter((c) => !['#fragment', 'script', 'style'].includes(c.tag));
    const idx = sibs.indexOf(el);
    const summaryEl = resolvePrecedingSummaryCallout(sibs, idx, getText);
    if (!summaryEl || reportedSummaryNodes.has(summaryEl) || outsideScope(summaryEl)) continue;
    const summaryText = getText(summaryEl);
    const summaryTokens = extractMetricSummaryTokens(summaryText);
    if (summaryTokens.length < 2) continue;
    const metricTokens = extractMetricSummaryTokens(getText(el));
    const metricSet = new Set(metricTokens.map((t) => t.norm));
    const shared = summaryTokens.filter((t) => metricSet.has(t.norm)).map((t) => t.display);
    if (shared.length >= 2) {
      reportedSummaryNodes.add(summaryEl);
      emit(
        summaryEl.line,
        `Summary callout restates figures (${shared.join(', ')}) already shown in the metric/<dl> block right below; delete the duplicate summary box`,
        summaryText,
      );
    }
  }
}

// Catalog parts whose originals stand on a heading, a visual or a form alone. Copying one and adding
// a <p> under its heading is the caption reflex the parts were built without.
const CAPTION_FREE_PARTS = new Set(['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11',
  'A01', 'A02', 'A03', 'A04', 'A05', 'C04', 'C05', 'V12',
  'V13', 'V14', 'V15', 'V16', 'U14', 'U15', 'S09', 'C07', 'C08', 'C09', 'C10', 'C11',
  'X01', 'X02', 'X03', 'X04', 'X05', 'X06', 'X07', 'X08', 'X09']);
const CAPTION_FREE_SKIP_TAGS = ['figcaption', 'details', 'blockquote', 'footer'];
// A form's result line (role="status"/"alert"/"log" or aria-live) and text kept hidden until a
// state change are not captions.
const isStateLine = (n) => ['status', 'alert', 'log'].includes(n.attrs.role) || 'aria-live' in n.attrs;
function checkCaptionFreeParts(m) {
  for (const el of m.all) {
    if (el.tag !== 'p' || outsideScope(el) || hasClass(el, 'part-id') || isStateLine(el)) continue;
    const part = closest(el, (n) => 'data-part' in n.attrs);
    const id = part?.attrs['data-part'];
    if (!CAPTION_FREE_PARTS.has(id)) continue;
    if (closest(el, (n) => isAriaHidden(n) || 'hidden' in n.attrs || CAPTION_FREE_SKIP_TAGS.includes(n.tag))) continue;
    report('eyebrow-heading-caption-sandwich', el.line, `Part ${id} omits prose captions by design; remove the unsolicited <p> inside [data-part="${id}"]`, squash(textOf(el)) || '<p>');
  }
}

// A narrative line after an <h2> without a label above it may run to 75 chars and two sentences.
const SANDWICH_MAX_CHARS = 75;
const SANDWICH_MAX_PERIODS = 2;
const EYEBROW_TAGS = new Set(['p', 'span', 'small', 'div', 'strong', 'em', 'b']);
// A label above a heading: an eyebrow class, or a short text-only line (24 chars or fewer).
function looksLikeEyebrow(el) {
  if (EYEBROW_CLASSES.some((c) => hasClass(el, c))) return true;
  if (!EYEBROW_TAGS.has(el.tag) || isAriaHidden(el)) return false;
  if ([...walk(el)].some((n) => n !== el && n.type === 'element' && !['span', 'em', 'strong', 'b', 'br', 'small'].includes(n.tag))) return false;
  const text = squash(textOf(el));
  return !!text && charCount(text) <= 24 && !periodCount(text);
}

// Is text-align: center applied to el or one of its ancestors up to `stop`?
function centered(m, el, stop) {
  for (let n = el; n && n.type === 'element'; n = n.parent) {
    if (/text-align\s*:\s*center/i.test(n.attrs.style || '')) return true;
    const hit = m.rules.some((r) => !r.demo && r.selector.split(',').some((s) => matchesCompound(n, lastCompound(s)))
      && r.decls.some((d) => d.prop === 'text-align' && /^center\b/.test(d.value.trim())));
    if (hit) return true;
    if (n === stop) break;
  }
  return false;
}

// Three or more top-level sections that repeat a centered <h2> + centered explanatory <p>.
function checkCenteredSandwiches(m) {
  const hits = [];
  for (const sec of m.all) {
    if (sec.tag !== 'section' || outsideScope(sec) || 'data-hero' in sec.attrs) continue;
    if (closest(sec.parent, (n) => n.tag === 'section')) continue;
    const h2 = [...walk(sec)].find((n) => n.type === 'element' && n.tag === 'h2');
    if (!h2) continue;
    const next = nextElementSibling(h2);
    if (!next || next.tag !== 'p' || !squash(textOf(next))) continue;
    if (centered(m, h2, sec) && centered(m, next, sec)) hits.push(sec);
  }
  if (hits.length >= 3) {
    report('eyebrow-heading-caption-sandwich', hits[2].line, `${hits.length} sections repeat a centered <h2> with a centered explanatory <p>; vary the layout or drop the sentence under the heading`, hits.map((s) => squash(textOf([...walk(s)].find((n) => n.type === 'element' && n.tag === 'h2')))).join(' / '));
  }
}

// 23. hero-copy-and-assure-clutter
// Every visible character in the hero counts, product UI mockups included. Only <script>, <style>,
// svg <title>/<desc>, .sr-only, [aria-hidden="true"], #demo-controls and a site <header> or <nav>
// nested inside the hero are left out.
const CHECK_ICON_RE = /(^|[\s#_-])(check|tick)(s|mark|-circle|-circle-2|-square)?($|[\s_-])/i;
const HERO_TEXT_LIMIT = 120;
// A latitude / longitude pair such as 35.64N / 139.75E is corner garnish, not information.
const HERO_GPS_RE = /\b\d{1,2}\.\d+\s*°?\s*[NS]\s*[/,]\s*\d{2,3}\.\d+\s*°?\s*[EW]\b/i;
const HERO_P_MAX_CHARS = 45;
const HASH_ANCHOR_HREF_RE = /^#[A-Za-z0-9][\w-]*$/;
const FAKE_OPENING_RANGE_RE = /^01\s*(?:[—–―-]|\/)\s*0[2-9]$/;
const HERO_REASSURE_RE = /登録不要|アカウント不要|クレカ不要|クレジットカード不要|カード登録不要|カード不要|結果非保存|データ非保存|保存しません|保存されません|受動確認のみ|非侵襲|最短\s*\d+\s*(?:秒|分)で|営業電話なし|いつでも解約|縛りなし|確認範囲と安全性|安全性(?:について|はこちら)|no\s+credit\s+card|no\s+sign[- ]?up|no\s+registration|not\s+stored|passive[- ]only|cancel\s+anytime/gi;
const HERO_I18N_REASSURE_RE = /(?:safety[-_.]?(?:note|link|bar)|hero[-_.]?assure|reassur|trust[-_.]?(?:note|bar|strip)|no[-_.]?(?:credit[-_.]?)?card|disclaimer)/i;
const HERO_REASSURE_MESSAGE =
  'Reassurance/disclaimer microcopy strip under hero form or CTA; delete it and leave clean empty air beneath the primary input/button';
const HERO_I18N_REASSURE_MESSAGE =
  'Reassurance/safety microcopy bar placed right under the hero form/CTA; delete it and leave clean empty air beneath the input/button';
const countHeroReassureMatches = (s) => [...(s || '').matchAll(HERO_REASSURE_RE)].length;
const heroHidden = (n) => isAriaHidden(n) || hasClass(n, 'sr-only') || isDemoControls(n)
  || ((n.tag === 'title' || n.tag === 'desc') && !!closest(n.parent, (p) => p.tag === 'svg'));
const isHeroCta = (el) => !('data-video-toggle' in el.attrs)
  && ((['a', 'button'].includes(el.tag) && CTA_CLASS_RE.test(el.attrs.class || '')) || (el.tag === 'button' && el.attrs.type === 'submit'));
function openingSectionHasCarousel(sec) {
  let switchers = 0;
  for (const n of walk(sec)) {
    if (n.type !== 'element') continue;
    if ((n.attrs['aria-roledescription'] || '').trim().toLowerCase() === 'carousel') return true;
    if ('data-slide' in n.attrs || 'data-carousel' in n.attrs || 'data-scene' in n.attrs || 'data-h19-scene' in n.attrs) {
      return true;
    }
    if ('aria-pressed' in n.attrs || 'aria-selected' in n.attrs || n.attrs.role === 'tab') {
      switchers++;
      if (switchers >= 2) return true;
    }
  }
  return false;
}
function checkOpeningAnchorToc(m) {
  if (m.opts.catalog) return;
  const hero = pageHero(m);
  const openingSections = topLevelSections(m).filter((sec) =>
    isHeroSection(sec, hero)
    || [...walk(sec)].some((n) => n.type === 'element' && n.tag === 'h1' && !insideDemo(n)
      && !closest(n, (a) => a !== sec && (['header', 'aside'].includes(a.tag) || isUiPreview(a)))));
  for (const sec of openingSections) {
    const isExcludedTocAnc = (n) => n !== sec && (['header', 'aside'].includes(n.tag) || isDemoControls(n) || isUiPreview(n));
    const containers = [...walk(sec)].filter((n) =>
      n.type === 'element'
      && ['nav', 'ul', 'ol'].includes(n.tag)
      && !closest(n, isExcludedTocAnc)
      && !closest(n.parent, (p) => p !== sec && ['nav', 'ul', 'ol'].includes(p.tag) && !closest(p, isExcludedTocAnc)));
    for (const c of containers) {
      const jumpLinks = [...walk(c)].filter((n) =>
        n.type === 'element'
        && n.tag === 'a'
        && !closest(n, isExcludedTocAnc)
        && HASH_ANCHOR_HREF_RE.test((n.attrs.href || '').trim()));
      if (jumpLinks.length >= 3) {
        report(
          'hero-copy-and-assure-clutter',
          c.line,
          `Opening <h1> section contains an in-page #anchor TOC/index list (${jumpLinks.length} jump links); delete the first-fold anchor directory and enter the primary chapter content or visual directly`,
          squash(textOf(c)),
        );
        break;
      }
    }
    if (!openingSectionHasCarousel(sec)) {
      for (const el of walk(sec)) {
        if (el.type !== 'element' || el === sec || closest(el, isExcludedTocAnc)) continue;
        if (elementChildren(el).length > 0) continue;
        const txt = squash(textOf(el));
        if (FAKE_OPENING_RANGE_RE.test(txt)) {
          report(
            'hero-copy-and-assure-clutter',
            el.line,
            `Opening <h1> section displays decorative range counter "${txt}" with no interactive carousel; strip leftover catalog counter chrome`,
            txt,
          );
          break;
        }
      }
    }
  }
}
function checkHeroClutter(m) {
  for (const hero of heroesOf(m)) checkOneHero(m, hero);
  checkOpeningAnchorToc(m);
}
function checkOneHero(m, hero) {
  const nodes = [];
  // A site header or nav overlaid on the hero is navigation, not hero copy.
  const hidden = (n) => heroHidden(n) || (n !== hero && (n.tag === 'header' || n.tag === 'nav'));
  (function collect(node) {
    if (node.type !== 'element' || ['script', 'style', 'template'].includes(node.tag) || hidden(node)) return;
    nodes.push(node);
    node.children.forEach(collect);
  })(hero);
  const label = hero.attrs['data-part'] ? ` (${hero.attrs['data-part']})` : '';
  for (const el of nodes) {
    const cls = ['hero__assure', 'hero__deadline'].find((c) => hasClass(el, c));
    if (cls) {
      report('hero-copy-and-assure-clutter', el.line, `.${cls} in the hero${label}; delete the reassurance or deadline line`, squash(textOf(el)));
      continue;
    }
    if (el.tag === 'table' || el.tag === 'dl') {
      report('hero-copy-and-assure-clutter', el.line, `<${el.tag}> inside the hero${label}; move data tables and summary boxes below the first viewport`, squash(textOf(el)));
      continue;
    }
    if (el.tag === 'ul' || el.tag === 'ol') {
      const ticked = [...walk(el)].some((n) => (n.type === 'text' && /[✓✔☑]/.test(n.text))
        || (n.type === 'element' && CHECK_ICON_RE.test([n.attrs.class, n.attrs['data-lucide'], n.attrs.href, n.attrs['xlink:href']].filter(Boolean).join(' '))));
      if (ticked || hasClass(el, 'ticks') || hasClass(el, 'checklist')) {
        report('hero-copy-and-assure-clutter', el.line, `Check-mark reassurance list in the hero${label}; delete it (no card required, free trial and similar lines)`, squash(textOf(el)));
      }
    }
    if (el.tag === 'p') {
      const text = squash(textWithout(el, hidden));
      if (periodCount(text) >= 2 || charCount(text) > HERO_P_MAX_CHARS) {
        report('hero-copy-and-assure-clutter', el.line, `Hero paragraph of ${charCount(text)} chars with ${periodCount(text)} 。${label}; keep one line of ${HERO_P_MAX_CHARS} chars or fewer with at most one 。`, text);
      }
    }
  }
  if (!m.opts.catalog) {
    const isHeroActionAnchor = (n) => !closest(n, isUiPreview)
      && (n.tag === 'form' || isHeroCta(n) || (n.tag === 'input' && /^(submit|button)$/i.test(n.attrs.type || '')));
    const heroActions = nodes.filter(isHeroActionAnchor);
    const reportedReassure = new Set();
    for (let idx = 0; idx < nodes.length; idx++) {
      const el = nodes[idx];
      if (!['p', 'div', 'span', 'small'].includes(el.tag)) continue;
      if (closest(el, isUiPreview) || isStateLine(el) || closest(el, isStateLine)) continue;
      if (closest(el, (n) => ['h1', 'h2', 'button', 'label'].includes(n.tag) || isHeroCta(n))) continue;
      if (closest(el.parent, (p) => reportedReassure.has(p))) continue;
      if ([...walk(el)].some((n) => n !== el && n.type === 'element' && (n.tag === 'h1' || heroActions.includes(n)))) {
        continue;
      }
      const afterFormOrCta = heroActions.some((act) => nodes.indexOf(act) < idx && !closest(el, (anc) => anc === act));
      const reassureTxt = squash(textWithout(el, (n) => hidden(n) || isUiPreview(n)));
      const hits = countHeroReassureMatches(reassureTxt);
      if (hits === 0) continue;
      const hasSepOrHashLink = /[·・|／/]/.test(reassureTxt)
        || [...walk(el)].some((n) => n.type === 'element' && n.tag === 'a' && /^#/.test((n.attrs.href || '').trim()));
      if (hits >= 2 || afterFormOrCta || hasSepOrHashLink) {
        reportedReassure.add(el);
        report('hero-copy-and-assure-clutter', el.line, HERO_REASSURE_MESSAGE, reassureTxt);
      }
    }
  }
  const heroText = squash(textWithout(hero, (n) => n !== hero && hidden(n)));
  const gps = HERO_GPS_RE.exec(heroText);
  if (gps) {
    report('hero-copy-and-assure-clutter', hero.line, `Coordinate garnish "${gps[0]}" in the hero${label}; delete latitude and longitude labels from the first view`, gps[0]);
  }
  const ctas = nodes.filter(isHeroCta);
  if (ctas.length > 2) {
    report('hero-copy-and-assure-clutter', ctas[2].line, `${ctas.length} buttons in the hero${label}; keep at most 2`, ctas.map((c) => squash(textOf(c))).join(' / '));
  }
  const tags = m.hashtags || [];
  const mood = !m.opts.catalog && (tags.includes('#sizzle-mood') || tags.includes('#video-loop'));
  const chars = charCount(textWithout(hero, (n) => n !== hero && hidden(n)));
  if (mood) {
    if (chars > 50) report('hero-copy-and-assure-clutter', hero.line, `A ${tags.includes('#sizzle-mood') ? '#sizzle-mood' : '#video-loop'} hero carries ${chars} chars; keep it at 50 or fewer (place name and one heading)`);
    if (ctas.length) report('hero-copy-and-assure-clutter', ctas[0].line, 'Button inside a mood hero; move booking or purchase to the header and the section below the hero', squash(textOf(ctas[0])));
  } else if (chars > HERO_TEXT_LIMIT) {
    report('hero-copy-and-assure-clutter', hero.line, `The hero${label} carries ${chars} visible chars, UI mockup text included; keep it at ${HERO_TEXT_LIMIT} or fewer (h1, one line, buttons)`);
  }
}

// 24. prose-paragraph-overbudget
// Headings and <figcaption> are display copy, not prose. A body <p> may carry two short sentences;
// <li>, <dd> and <td> stay at one. The page as a whole keeps a small sentence budget.
// Going over by a little WARNs; only heavy prose FAILs:
//   <p>           WARN at 3 sentences or 81-160 chars, FAIL at 4+ sentences or over 160 chars
//   <li>/<dd>/<td> WARN at 2 sentences, FAIL at 3+
//   <blockquote>  WARN at 2 sentences or 76-120 chars, FAIL at 3+ sentences or over 120 chars
//   whole page    WARN above min(14, max(8, 2 x top-level non-hero sections)) sentences ending in 。,
//                 FAIL over 20; a six- or seven-chapter page may carry 12 to 14 sentences
const PROSE_SKIP_TAGS = ['details', 'blockquote', 'footer', 'script', 'style', 'template', 'noscript', 'head', 'title'];
const HEADING_TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
const proseSkipped = (n) => PROSE_SKIP_TAGS.includes(n.tag) || isUiPreview(n) || isDemoControls(n);
const notProse = (n) => proseSkipped(n) || HEADING_TAGS.includes(n.tag) || n.tag === 'figcaption';
const PROSE_TAGS = ['p', 'li', 'dd', 'td'];
const PROSE_P_MAX_PERIODS = 2;
const PROSE_P_MAX_CHARS = 80;
const PROSE_PAGE_MAX_PERIODS = 8;
const PROSE_PAGE_CAP_PERIODS = 14;
const PROSE_P_FAIL_PERIODS = 4;
const PROSE_P_FAIL_CHARS = 160;
const PROSE_ITEM_FAIL_PERIODS = 3;
const PROSE_BQ_FAIL_PERIODS = 3;
const PROSE_BQ_FAIL_CHARS = 120;
const PROSE_PAGE_FAIL_PERIODS = 20;
function checkProse(m) {
  const level = (heavy) => (heavy ? 'FAIL' : 'WARN');
  for (const el of m.all) {
    if (!PROSE_TAGS.includes(el.tag) || closest(el, notProse)) continue;
    if ([...walk(el)].some((n) => n !== el && n.type === 'element' && PROSE_TAGS.includes(n.tag))) continue;
    const text = squash(textOf(el));
    const isP = el.tag === 'p';
    const maxPeriods = isP ? PROSE_P_MAX_PERIODS : 1;
    const periods = periodCount(text);
    if (periods > maxPeriods) {
      report('prose-paragraph-overbudget', el.line, `<${el.tag}> with ${periods} sentences; keep it to ${maxPeriods === 1 ? 'one sentence' : `${maxPeriods} short sentences`} or a noun phrase`, text,
        level(periods >= (isP ? PROSE_P_FAIL_PERIODS : PROSE_ITEM_FAIL_PERIODS) || (isP && charCount(text) > PROSE_P_FAIL_CHARS)));
    } else if (isP && charCount(text) > PROSE_P_MAX_CHARS) {
      report('prose-paragraph-overbudget', el.line, `<p> of ${charCount(text)} chars; keep it to ${PROSE_P_MAX_CHARS} chars or fewer`, text,
        level(charCount(text) > PROSE_P_FAIL_CHARS));
    }
  }
  for (const bq of m.all.filter((el) => el.tag === 'blockquote' && !outsideScope(el))) {
    const text = squash(textWithout(bq, (n) => n.tag === 'cite' || n.tag === 'footer'));
    if (periodCount(text) >= 2 || charCount(text) > 75) {
      report('prose-paragraph-overbudget', bq.line, `<blockquote> of ${charCount(text)} chars and ${periodCount(text)} 。; quote one sentence of 75 chars or fewer`, text,
        level(periodCount(text) >= PROSE_BQ_FAIL_PERIODS || charCount(text) > PROSE_BQ_FAIL_CHARS));
    }
  }
  let total = 0;
  let firstLine = 0;
  for (const node of walk(m.body)) {
    if (node.type !== 'text' || !node.text.includes('。') || closest(node, notProse)) continue;
    total += periodCount(node.text);
    firstLine ||= node.line;
  }
  const periodWarnLimit = Math.min(PROSE_PAGE_CAP_PERIODS, Math.max(PROSE_PAGE_MAX_PERIODS, nonHeroSectionsOf(m).length * 2));
  if (total > periodWarnLimit) {
    report('prose-paragraph-overbudget', firstLine, `${total} sentences end with 。 outside headings, <figcaption>, <details>, <blockquote>, [data-ui-preview] and <footer>; keep it at ${periodWarnLimit} or fewer`,
      undefined, level(total > PROSE_PAGE_FAIL_PERIODS));
  }
}

// 25. metric-bottom-caption
const METRIC_ITEM_CLASSES = ['metric', 'scale__item', 'stat'];
const METRIC_LABEL_RE = /^(metric|metrics|scale|stat|stats|kpi)__(label|caption|desc|note|sub|text)$/;
const BLOCK_TAGS = new Set(['p', 'div', 'dd', 'dt', 'h3', 'h4', 'h5', 'h6', 'figcaption', 'li']);
function metricItems(m) {
  const items = new Set();
  for (const el of m.all) {
    if (outsideScope(el)) continue;
    if (METRIC_ITEM_CLASSES.some((c) => hasClass(el, c))) items.add(el);
    else if (el.attrs['data-block'] === 'L11') {
      for (const n of walk(el)) if (n.type === 'element' && n !== el && (n.tag === 'li' || (n.tag === 'div' && n.parent.tag === 'dl'))) items.add(n);
    }
  }
  return [...items].filter((el) => ![...items].some((o) => o !== el && closest(el.parent, (n) => n === o)));
}
function checkMetricCaption(m) {
  for (const item of metricItems(m)) {
    const nodes = [...walk(item)].filter((n) => n.type === 'element' && !closest(n, isAriaHidden));
    const label = nodes.find((n) => classList(n).some((c) => METRIC_LABEL_RE.test(c)));
    const hasText = (n) => !!squash(textOf(n));
    const leaves = nodes.filter((n) => BLOCK_TAGS.has(n.tag) && hasText(n)
      && !nodes.some((d) => d !== n && BLOCK_TAGS.has(d.tag) && hasText(d) && closest(d.parent, (x) => x === n)));
    const smallChild = elementChildren(item).some((c) => c.tag === 'small' && hasText(c)) && charCount(textOf(item)) > charCount(textOf(elementChildren(item).find((c) => c.tag === 'small')));
    const br = nodes.some((n) => n.tag === 'br');
    if (label || leaves.length >= 2 || smallChild || br) {
      report('metric-bottom-caption', item.line, 'Metric with a caption stacked under the number; write label and value on one baseline (転記工数 −62%)', squash(textOf(item)));
    }
  }
}

// 26. stacked-two-line-row-cell
const SUB_CLASS_RE = /(^|__|-)(who|speaker|sub|meta|note|desc|detail|caption|role|org)$/;
function blockSmall(m, el) {
  if (/display\s*:\s*(block|flex|grid)/i.test(el.attrs.style || '')) return true;
  return m.rules.some((r) => !r.demo && r.selector.split(',').some((s) => matchesCompound(el, lastCompound(s)))
    && r.decls.some((d) => d.prop === 'display' && /^(block|flex|grid)/.test(d.value.trim())));
}
function checkStackedCells(m) {
  for (const el of m.all) {
    if (outsideScope(el)) continue;
    if (el.tag === 'td' || el.tag === 'th') {
      const inner = [...walk(el)].filter((n) => n.type === 'element' && n !== el);
      const hit = inner.find((n) => n.tag === 'p' || n.tag === 'br' || hasClass(n, 'cell-sub') || (n.tag === 'small' && blockSmall(m, n)));
      if (hit) report('stacked-two-line-row-cell', el.line, `Table cell with a second line (<${hit.tag}${hit.attrs.class ? `.${classList(hit).join('.')}` : ''}>); write the cell on one line`, squash(textOf(el)));
      continue;
    }
    if (el.attrs.role === 'tab') {
      // A one-line label may carry an inline count chip such as 製造<small>14社</small>.
      const isBlock = (c) => ['br', 'p', 'div'].includes(c.tag) || (c.tag === 'small' && blockSmall(m, c));
      const isCount = (c) => /^[(（]?[\d,]+\s*\S{0,2}[)）]?$/.test(squash(textOf(c)));
      const kids = elementChildren(el).filter((c) => c.tag !== 'svg' && !isAriaHidden(c) && squash(textOf(c)) && (isBlock(c) || !isCount(c)));
      const loose = el.children.some((c) => c.type === 'text' && c.text.trim());
      const blocks = elementChildren(el).some(isBlock);
      if (kids.length >= 2 || (blocks && kids.length + (loose ? 1 : 0) >= 2)) {
        report('stacked-two-line-row-cell', el.line, 'Tab button with a label and a description; keep one short label (点検表)', squash(textOf(el)));
      }
      continue;
    }
    if (el.tag === 'li' && ['ol', 'ul'].includes(el.parent.tag)) {
      for (const title of [...walk(el)].filter((n) => n.type === 'element' && classList(n).some((c) => /(^|__)title$/.test(c)))) {
        const nested = [...walk(title)].find((n) => n !== title && n.type === 'element'
          && (['p', 'div', 'small', 'br'].includes(n.tag) || classList(n).some((c) => SUB_CLASS_RE.test(c))));
        if (nested) {
          report('stacked-two-line-row-cell', title.line, 'Row title with a speaker or note nested inside it; give that detail its own column in the row', squash(textOf(el)));
          break;
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Rules 27-29: spatial monotony (strips, stamps and table-heavy pages)
// ---------------------------------------------------------------------------

// CSS declarations that apply to `el` on a desktop viewport: rules whose last compound matches it
// (rules inside mobile-only media queries and demo-only rules are ignored), then its style attribute.
// A later declaration of the same property wins and moves to the end of the map, so the map's
// order is the cascade order. With { resting: true }, selectors that target a pseudo-element
// (::before) or an interaction state (:hover, :focus, :checked) are skipped.
const PSEUDO_STATE_RE = /::?(before|after|marker|placeholder|selection|first-letter|first-line|backdrop)\b|:(hover|focus|focus-visible|focus-within|active|checked|disabled|target|visited)\b/;
function declsOf(m, el, { resting = false } = {}) {
  const out = new Map();
  const put = (prop, value) => { out.delete(prop); out.set(prop, value); };
  for (const r of m.rules) {
    if (r.demo || isMobileOnlyMedia(r.atRule)) continue;
    const parts = r.selector.split(',').filter((s) => !resting || !PSEUDO_STATE_RE.test(s.trim().split(/\s*[\s>+~]\s*/).pop() || ''));
    if (!parts.some((s) => matchesCompound(el, lastCompound(s)))) continue;
    for (const d of r.decls) put(d.prop, m.resolveVars(d.value));
  }
  for (const part of (el.attrs.style || '').split(';')) {
    const i = part.indexOf(':');
    if (i > 0) put(part.slice(0, i).trim().toLowerCase(), m.resolveVars(part.slice(i + 1).trim()));
  }
  return out;
}

// Number of columns a container lays its children out in: Infinity for a flex row or an
// auto-fit/auto-fill grid, the track count for a fixed grid, 0 for anything else.
function rowColumns(m, el) {
  const d = declsOf(m, el);
  const display = (d.get('display') || '').trim();
  if (/^(inline-)?flex$/.test(display)) {
    const dir = d.get('flex-direction') || (d.get('flex-flow') || '').split(/\s+/)[0] || 'row';
    return /column/.test(dir) ? 0 : Infinity;
  }
  if (/^(inline-)?grid$/.test(display)) {
    if (/column/.test(d.get('grid-auto-flow') || '')) return Infinity;
    const cols = (d.get('grid-template-columns') || d.get('grid-template') || '').trim().toLowerCase();
    if (!cols || cols === 'none') return 1;
    if (/repeat\(\s*auto-(fit|fill)/.test(cols)) return Infinity;
    let n = 0;
    for (const t of splitTopLevel(cols.replace(/\s+/g, ' '), ' ')) {
      const rep = /^repeat\(\s*(\d+)\s*,/.exec(t);
      n += rep ? Number(rep[1]) : (t.startsWith('[') ? 0 : 1);
    }
    return n;
  }
  return 0;
}

// Largest font size in px a declaration value can reach on a 1440px desktop.
function maxFontPx(value) {
  let max = 0;
  for (const x of (value || '').matchAll(/(-?\d+(?:\.\d+)?)(px|rem|em|vw)/g)) {
    const n = Number(x[1]) * (x[2] === 'px' ? 1 : x[2] === 'vw' ? 14.4 : 16);
    if (n > max) max = n;
  }
  return max;
}

const FORM_TAGS = ['input', 'select', 'textarea', 'button'];
function svgWidth(el) {
  const w = parseFloat(el.attrs.width);
  if (Number.isFinite(w)) return w;
  const vb = (el.attrs.viewbox || '').trim().split(/[\s,]+/).map(Number);
  return vb.length === 4 ? vb[2] : 0;
}
// Does the cell carry something other than plain text: a picture, a 16px+ SVG, a form control
// or a display numeral of 28px or more?
function cellHasSubstance(m, cell) {
  for (const n of walk(cell)) {
    if (n.type !== 'element') continue;
    if (['img', 'picture', 'video', 'canvas', ...FORM_TAGS].includes(n.tag)) return true;
    if (n.tag === 'svg' && svgWidth(n) >= 16) return true;
    if (/\d/.test(textOf(n)) && maxFontPx(declsOf(m, n).get('font-size')) >= 28) return true;
  }
  return false;
}
const ROW_SKIP = (n) => ['nav', 'header', 'footer', 'form', 'table', 'svg'].includes(n.tag) || isUiPreview(n)
  || isDemoControls(n) || isAriaHidden(n) || ['tablist', 'menu', 'menubar', 'navigation'].includes(n.attrs.role);
// One record of a vertical list or a table (a timetable or roles row): its columns are not a strip.
// The record may be the <li> itself or the single row link or wrapper inside it.
const isRecordLi = (m, el) => el.tag === 'li' && ['ol', 'ul'].includes(el.parent.tag)
  && elementChildren(el.parent).filter((c) => c.tag === 'li').length >= 2 && rowColumns(m, el.parent) < 2;
const isRecordRow = (m, el) => el.tag === 'tr' || isRecordLi(m, el)
  || (el.parent?.tag === 'li' && elementChildren(el.parent).length === 1 && isRecordLi(m, el.parent));
const cellsOf = (el) => elementChildren(el).filter((c) => !['script', 'template', 'style'].includes(c.tag) && !isAriaHidden(c));

// 27. plain-text-ticker-strip
function checkTickerStrips(m) {
  for (const el of m.all) {
    const cells = cellsOf(el);
    if (cells.length < 4 || closest(el, ROW_SKIP) || isRecordRow(m, el)) continue;
    if (rowColumns(m, el) < 4) continue;
    const texts = cells.map((c) => charCount(squash(textOf(c))));
    if (texts.some((n) => n === 0 || n > 24)) continue;
    if (cells.some((c) => cellHasSubstance(m, c))) continue;
    report('plain-text-ticker-strip', el.line,
      `${cells.length} short plain-text cells laid out in one row; delete the strip, or give each item a logo SVG, a photo or a large numeral`,
      cells.map((c) => squash(textOf(c))).join(' | '));
  }
}

// 28. under-hero-kpi-stamp
const BORDER_PROPS = /^border(-(left|right|top|bottom|inline-start|inline-end|inline|block-start|block-end|block))?(-width)?$/;
function hasBorder(d) {
  for (const [prop, value] of d) {
    if (!BORDER_PROPS.test(prop)) continue;
    if (/\bnone\b|^\s*0(px)?\s*$/.test(value)) continue;
    if (/\d(\.\d+)?px|thin|hairline/.test(value)) return true;
  }
  return false;
}
function checkUnderHeroStamp(m) {
  if (m.opts.catalog) return;
  const hero = heroesOf(m)[0];
  if (!hero) return;
  const start = m.all.indexOf(hero);
  const next = m.all.slice(start + 1).find((el) => el.tag === 'section' && !insideDemo(el) && !closest(el.parent, (n) => n === hero));
  if (!next) return;
  if ([...walk(next)].some((n) => n.type === 'element' && ['input', 'select', 'textarea'].includes(n.tag))) return;
  for (const el of [next, ...[...walk(next)].filter((n) => n.type === 'element' && n !== next)]) {
    const cells = cellsOf(el);
    if (cells.length < 4 || closest(el, ROW_SKIP)) continue;
    if (!cells.every((c) => /\d/.test(textOf(c)))) continue;
    const d = declsOf(m, el);
    const ruled = cells.some((c) => hasBorder(declsOf(m, c))) || hasBorder(d)
      || /^1px\b/.test((d.get('gap') || d.get('column-gap') || '').trim());
    if (!ruled) continue;
    report('under-hero-kpi-stamp', el.line,
      `${cells.length} ruled number cells right under the hero; delete the strip, or move up to 3 figures into open space further down (T08)`,
      cells.map((c) => squash(textOf(c))).join(' | '));
    return;
  }
}

// 29. table-heavy-page-ratio
const UTILITY_TAGS = ['table', 'dl', 'details'];
function checkTableRatio(m) {
  // A partial preview (header, hero and chapter 2 only) has too few sections for a page ratio.
  if (m.opts.catalog || m.opts.partial) return;
  const sections = m.all.filter((el) => el.tag === 'section' && !insideDemo(el) && !closest(el.parent, (n) => n.tag === 'section'));
  if (sections.length < 4) return;
  const utility = sections.filter((sec) => {
    const total = charCount(textWithout(sec, heroHidden));
    if (!total) return false;
    const inner = [...walk(sec)].filter((n) => n.type === 'element' && UTILITY_TAGS.includes(n.tag)
      && !closest(n.parent, (p) => UTILITY_TAGS.includes(p.tag)));
    const used = inner.reduce((sum, n) => sum + charCount(textWithout(n, heroHidden)), 0);
    return inner.length > 0 && used / total >= 0.5;
  });
  if (utility.length / sections.length > 0.4) {
    report('table-heavy-page-ratio', utility[0].line,
      `${utility.length} of ${sections.length} sections are mainly <table>, <dl> or <details> (over 40%); turn some into photo, type or diagram parts (H, V, T, U01-U07)`,
      utility.map((s) => s.attrs['data-part'] || s.attrs.id || s.attrs.class || 'section').join(', '));
  }
}

// ---------------------------------------------------------------------------
// Rules 30-32: rounded accent borders, wide Japanese tracking, ARIA misuse
// ---------------------------------------------------------------------------

const LOGICAL_SIDE = { top: 'top', right: 'right', bottom: 'bottom', left: 'left',
  'block-start': 'top', 'block-end': 'bottom', 'inline-start': 'left', 'inline-end': 'right' };
const SIDE_GROUPS = { '': ['top', 'right', 'bottom', 'left'], block: ['top', 'bottom'], inline: ['left', 'right'] };
const BORDER_STYLES = /^(none|hidden|solid|dashed|dotted|double|groove|ridge|inset|outset)$/;
function lengthPx(token) {
  const t = (token || '').trim().toLowerCase();
  if (t === 'thin') return 1;
  if (t === 'medium') return 3;
  if (t === 'thick') return 5;
  const x = /^(-?\d*\.?\d+)(px|em|rem)?$/.exec(t);
  if (!x) return null;
  return Number(x[1]) * (!x[2] || x[2] === 'px' ? 1 : 16);
}
// Resolves the four physical sides { width, style } from the cascade-ordered declarations.
function borderSides(d) {
  const sides = Object.fromEntries(['top', 'right', 'bottom', 'left'].map((k) => [k, { width: 3, style: 'none' }]));
  const sidesOf = (name) => (name in SIDE_GROUPS ? SIDE_GROUPS[name] : LOGICAL_SIDE[name] ? [LOGICAL_SIDE[name]] : []);
  const boxValues = (value, targets) => {
    const v = splitTopLevel(value.trim(), ' ');
    if (targets.length === 4) {
      const [t, r = t, b = t, l = r] = v;
      return { top: t, right: r, bottom: b, left: l };
    }
    const [a, b = a] = v;
    return { [targets[0]]: a, [targets[1]]: b };
  };
  for (const [prop, value] of d) {
    const x = /^border(?:-(top|right|bottom|left|block|inline|block-start|block-end|inline-start|inline-end))?(?:-(width|style))?$/.exec(prop);
    if (!x) continue;
    const targets = sidesOf(x[1] || '');
    if (!x[2]) {
      let width = 3;
      let style = 'none';
      for (const tok of splitTopLevel(value.trim(), ' ')) {
        if (BORDER_STYLES.test(tok)) style = tok;
        else if (lengthPx(tok) !== null) width = lengthPx(tok);
      }
      for (const s of targets) sides[s] = { width, style };
    } else if (targets.length > 1) {
      const vals = boxValues(value, targets);
      for (const s of targets) {
        if (x[2] === 'width') sides[s].width = lengthPx(vals[s]) ?? sides[s].width;
        else sides[s].style = (vals[s] || '').trim();
      }
    } else {
      for (const s of targets) {
        if (x[2] === 'width') sides[s].width = lengthPx(value) ?? sides[s].width;
        else sides[s].style = value.trim();
      }
    }
  }
  return sides;
}
function hasRadius(d) {
  let found = false;
  for (const [prop, value] of d) {
    if (!/^border(-[a-z-]+)?-radius$/.test(prop)) continue;
    found = [...value.matchAll(/(\d*\.?\d+)/g)].some((x) => Number(x[1]) > 0);
  }
  return found;
}
const RADIUS_SKIP = (n) => isUiPreview(n) || isDemoControls(n) || n.tag === 'svg';
const isAccentExempt = (el) => el.tag === 'blockquote' || el.attrs.role === 'tab'
  || el.attrs['aria-selected'] === 'true' || 'aria-current' in el.attrs;
const BG_EMPTY_RE = /^(?:transparent|none|initial|inherit|unset|revert|revert-layer|0\s+0|rgba?\([^)]*[/,]\s*0(?:\.0+)?\s*\))$/i;

function hasBackgroundFill(d) {
  let filled = false;
  for (const [prop, value] of d) {
    if (prop !== 'background' && prop !== 'background-color') continue;
    const v = (value || '').trim();
    if (!v || BG_EMPTY_RE.test(v)) filled = false;
    else filled = true;
  }
  return filled;
}

function hasBoxPadding(d) {
  for (const [prop, value] of d) {
    if (!/^padding(?:-(?:top|right|bottom|left|inline|block|inline-start|inline-end|block-start|block-end))?$/.test(prop)) continue;
    if ([...(value || '').matchAll(/(\d*\.?\d+)/g)].some((x) => Number(x[1]) > 0)) return true;
  }
  return false;
}

function leftAccentCalloutWidth(sides) {
  const left = sides.left;
  if (!left || left.style !== 'solid' || left.width < 2 || left.width > 8) return 0;
  const others = [sides.top, sides.right, sides.bottom];
  const othersMax = Math.max(...others.map((s) => (/^(none|hidden)$/.test(s.style) ? 0 : s.width)));
  if (othersMax === 0 || (othersMax <= 1.5 && left.width >= othersMax + 1)) return left.width;
  return 0;
}

// 30. rounded-single-side-accent-border
function checkRoundedAccentBorder(m) {
  for (const el of m.all) {
    if (['html', 'head', 'body', 'style', 'script'].includes(el.tag) || isAccentExempt(el) || isAriaHidden(el) || closest(el, (n) => isAriaHidden(n) || RADIUS_SKIP(n))) continue;
    const d = restingDecls(m, el);
    if (el.tag === 'a' && closest(el, (n) => n.tag === 'nav') && !hasBoxPadding(d)) continue;
    const sides = borderSides(d);
    const leftW = leftAccentCalloutWidth(sides);
    if (leftW > 0 && hasBackgroundFill(d) && squash(textOf(el))) {
      report('rounded-single-side-accent-border', el.line,
        `Non-blockquote box combines a ${leftW}px solid left/inline-start border with a background fill; delete the AI summary callout box or use a <blockquote>, a full 1px hairline frame, or plain layout`,
        `<${el.tag}${el.attrs.class ? ` class="${el.attrs.class}"` : ''}>`);
      continue;
    }
    if (!hasRadius(d)) continue;
    const visible = Object.entries(sides).filter(([, s]) => !/^(none|hidden)$/.test(s.style) && s.width > 0);
    if (visible.length !== 1) continue;
    const [side, s] = visible[0];
    if (s.style !== 'solid' || s.width < 3) continue;
    warn('rounded-single-side-accent-border', el.line,
      `Rounded box with a ${s.width}px solid border on the ${side} side only; drop the side bar, or use a square divider, a full hairline frame or a label instead`,
      `<${el.tag}${el.attrs.class ? ` class="${el.attrs.class}"` : ''}>`);
  }
}

// 31. wide-japanese-letter-spacing
const JA_CHAR_RE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;
const TRACKING_SKIP = (n) => n.tag === 'svg' || 'data-brand-logo' in n.attrs || isUiPreview(n) || isDemoControls(n)
  || ['script', 'style', 'head', 'title', 'template'].includes(n.tag);
const restingCache = new WeakMap();
function restingDecls(m, el) {
  if (!restingCache.has(el)) restingCache.set(el, declsOf(m, el, { resting: true }));
  return restingCache.get(el);
}
function inherited(m, el, prop) {
  for (let n = el; n && n.type === 'element'; n = n.parent) {
    const v = restingDecls(m, n).get(prop);
    if (v !== undefined && !/^(inherit|unset)$/.test(v.trim())) return v;
  }
  return '';
}
function tooWide(value) {
  for (const x of (value || '').toLowerCase().matchAll(/(-?\d*\.?\d+)(em|px|rem)\b/g)) {
    const n = Number(x[1]);
    if ((x[2] === 'em' && n > 0.12) || (x[2] === 'px' && n > 2.5) || (x[2] === 'rem' && n * 16 > 2.5)) return true;
  }
  return false;
}
function checkWideTracking(m) {
  for (const el of m.all) {
    const own = squash(el.children.filter((c) => c.type === 'text').map((c) => c.text).join(''));
    if (!own || !JA_CHAR_RE.test(own) || charCount(own) < 7 || closest(el, TRACKING_SKIP)) continue;
    if (/^vertical-/.test(inherited(m, el, 'writing-mode').trim())) continue;
    const spacing = inherited(m, el, 'letter-spacing');
    if (!tooWide(spacing)) continue;
    warn('wide-japanese-letter-spacing', el.line,
      `Horizontal Japanese text tracked at ${spacing.trim()}; keep body, buttons and labels at 0.02em to 0.08em (wide tracking is for vertical text or short wordmarks)`,
      own);
  }
}

// 32. misused-aria-or-custom-modal
const NAV_ROLE_WORD_RE = /\b(nav|navigation)\b|ナビ(ゲーション)?/i;
function checkAriaMisuse(m) {
  const ids = new Set(m.all.map((el) => el.attrs.id).filter(Boolean));
  for (const el of m.all) {
    for (const attr of ['aria-labelledby', 'aria-describedby']) {
      if (!(attr in el.attrs)) continue;
      const missing = (el.attrs[attr] || '').split(/\s+/).filter((id) => id && !ids.has(id));
      if (missing.length) {
        report('misused-aria-or-custom-modal', el.line, `${attr} points to an id that is not in the page: ${missing.join(' ')}`, `<${el.tag} ${attr}="${el.attrs[attr]}">`);
      }
    }
    if (el.tag === 'label' && (el.attrs.for || '').trim() && !ids.has(el.attrs.for.trim())) {
      report('misused-aria-or-custom-modal', el.line, `<label for="${el.attrs.for}"> points to an id that is not in the page`, squash(textOf(el)));
    }
    if (closest(el, (n) => isUiPreview(n) || isDemoControls(n))) continue;
    if (el.tag === 'nav' && NAV_ROLE_WORD_RE.test(el.attrs['aria-label'] || '')) {
      warn('misused-aria-or-custom-modal', el.line,
        `<nav aria-label="${el.attrs['aria-label']}"> repeats the landmark role, so screen readers say "navigation" twice; drop the label or name only what it lists`,
        `<nav aria-label="${el.attrs['aria-label']}">`);
    }
    if (['dialog', 'alertdialog'].includes(el.attrs.role) && el.tag !== 'dialog') {
      warn('misused-aria-or-custom-modal', el.line,
        `<${el.tag} role="${el.attrs.role}"> builds a modal by hand; use <dialog> with showModal(), which traps focus, closes on Esc and returns focus to the opener`,
        `<${el.tag} role="${el.attrs.role}">`);
    }
  }
}

// 33. repeated-hairline-row-sections
// On a finished page, three or more consecutive top-level <section>s (the hero excluded) that each
// hold no visual (img, picture, video, canvas, [data-ui-preview], an svg 120 wide or more), no
// <form>, <table> or <details>, and at least two rows (<li>, <article> or <div>) ruled with a
// top or bottom border: the page has become one long hairline list.
const HAIRLINE_ROW_TAGS = ['li', 'article', 'div'];
const STEP_SEQUENCE_HEADING_RE = /手順|流れ|ステップ|工程|フェーズ|進め方|導入フロー|相談の流れ|スケジュール|タイムライン|アジェンダ|ランキング|順位|時間割|\b(?:steps?|process|workflow|phases?|timeline|agenda|roadmap|how\s+it\s+works|ranking)\b/i;
const ZERO_PAD_BADGE_RE = /^0[1-9]$/;
const ZERO_PAD_BADGE_TAGS = new Set(['span', 'b', 'strong', 'em', 'small', 'div', 'p', 'i', 'code']);

function isInteractiveTabNode(n) {
  return (
    n.attrs.role === 'tab' ||
    n.attrs.role === 'tablist' ||
    'aria-pressed' in n.attrs ||
    'aria-selected' in n.attrs ||
    'data-tab' in n.attrs
  );
}

function isInteractiveSwitcherScope(container) {
  if (closest(container, (n) => isInteractiveTabNode(n))) return true;
  return [...walk(container)].some((n) => n.type === 'element' && isInteractiveTabNode(n));
}

function hasStepSequenceHeading(scopeEl, getText = (n) => squash(textOf(n))) {
  if (!scopeEl) return false;
  return [...walk(scopeEl)].some(
    (n) => n.type === 'element' && ['h1', 'h2', 'h3'].includes(n.tag) && STEP_SEQUENCE_HEADING_RE.test(getText(n)),
  );
}

function findStandaloneZeroPadBadge(item, getText = (n) => squash(textOf(n))) {
  for (const n of walk(item)) {
    if (n === item || n.type !== 'element') continue;
    if (isDemoControls(n) || isUiPreview(n)) continue;
    let insideNestedList = false;
    for (let p = n.parent; p && p !== item; p = p.parent) {
      if (p.type === 'element' && ['ul', 'ol', 'dl', 'table', 'svg'].includes(p.tag)) {
        insideNestedList = true;
        break;
      }
    }
    if (insideNestedList) continue;
    if (!ZERO_PAD_BADGE_TAGS.has(n.tag)) continue;
    if (elementChildren(n).filter((c) => c.tag !== '#fragment').length > 0) continue;
    const t = getText(n);
    if (ZERO_PAD_BADGE_RE.test(t)) return t;
  }
  return null;
}

function checkStaticUnorderedZeroPadBadges(allEls, emit, { getText = (n) => squash(textOf(n)), reportedScopes = new Set() } = {}) {
  for (const c of allEls) {
    if (!['ul', 'dl', 'div'].includes(c.tag)) continue;
    if (insideDemo(c) || closest(c, isUiPreview)) continue;
    if (c.tag === 'ol' || closest(c, (n) => n.tag === 'ol')) continue;
    if (closest(c, (n) => ['V05', 'U15'].includes((n.attrs['data-part'] || '').trim().toUpperCase()))) continue;
    if (isInteractiveSwitcherScope(c)) continue;
    const sec = closest(c, (n) => n.tag === 'section');
    if (sec && hasStepSequenceHeading(sec, getText)) continue;
    if (!sec && c.parent && hasStepSequenceHeading(c.parent, getText)) continue;

    const kids = elementChildren(c).filter((ch) => ch.tag !== '#fragment');
    let items = [];
    if (c.tag === 'ul') {
      items = kids.filter((ch) => ch.tag === 'li');
    } else if (c.tag === 'dl') {
      const divs = kids.filter((ch) => ch.tag === 'div');
      items = divs.length >= 3 ? divs : kids.filter((ch) => ch.tag === 'dt');
    } else if (c.tag === 'div') {
      if (kids.some((ch) => ch.tag === 'section')) continue;
      items = kids.filter((ch) => ch.tag === 'article' || ch.tag === 'div');
    }
    if (items.length < 3) continue;
    if (
      items.every((it) =>
        [...walk(it)].some(
          (n) => n.type === 'element' && (['img', 'picture', 'video'].includes(n.tag) || n.rawTag === 'Image'),
        ),
      )
    ) {
      continue;
    }

    const badges = items.map((it) => findStandaloneZeroPadBadge(it, getText)).filter(Boolean);
    if (badges.length >= 3 && new Set(badges).size >= 3) {
      const scopeKey = sec || c;
      if (reportedScopes.has(scopeKey)) continue;
      reportedScopes.add(scopeKey);
      emit(
        c.line,
        'Gratuitous 01/02/03 zero-padded numbering on unordered items; drop decorative index numbers unless items are chronological or procedural steps in an <ol>',
        getText(c),
      );
    }
  }
}
function matchesDescendantChain(el, selector) {
  const parts = selector.trim().split(/\s*[\s>+~]\s*/).filter(Boolean)
    .map((p) => p.replace(/::?[\w-]+(\([^)]*\))?/g, '')).filter(Boolean);
  if (!parts.length || !matchesCompound(el, parts.pop())) return false;
  let cur = el.parent;
  while (parts.length) {
    const need = parts.pop();
    while (cur && cur.type === 'element' && !matchesCompound(cur, need)) cur = cur.parent;
    if (!cur || cur.type !== 'element') return false;
    cur = cur.parent;
  }
  return true;
}
function scopedRestingDecls(m, el) {
  const out = new Map();
  const put = (prop, value) => { out.delete(prop); out.set(prop, value); };
  for (const r of m.rules) {
    if (r.demo || isMobileOnlyMedia(r.atRule)) continue;
    const parts = r.selector.split(',').filter((s) => !PSEUDO_STATE_RE.test(s.trim().split(/\s*[\s>+~]\s*/).pop() || ''));
    if (!parts.some((s) => matchesDescendantChain(el, s))) continue;
    for (const d of r.decls) put(d.prop, m.resolveVars(d.value));
  }
  for (const part of (el.attrs.style || '').split(';')) {
    const i = part.indexOf(':');
    if (i > 0) put(part.slice(0, i).trim().toLowerCase(), m.resolveVars(part.slice(i + 1).trim()));
  }
  return out;
}
function hasHorizontalRule(d) {
  const sides = borderSides(d);
  return ['top', 'bottom'].some((k) => sides[k].width > 0 && !['none', 'hidden'].includes(sides[k].style));
}
function isHairlineRowSection(m, sec) {
  let rows = 0;
  for (const n of walk(sec)) {
    if (n.type !== 'element' || insideDemo(n)) continue;
    if (['img', 'picture', 'video', 'canvas', 'form', 'table', 'details'].includes(n.tag) || isUiPreview(n)) return false;
    if (n.tag === 'svg' && svgWidth(n) >= 120) return false;
    if (HAIRLINE_ROW_TAGS.includes(n.tag) && n !== sec && hasHorizontalRule(scopedRestingDecls(m, n))) rows++;
  }
  return rows >= 2;
}
function checkHairlineRows(m) {
  if (m.opts.catalog) return;
  checkStaticUnorderedZeroPadBadges(m.all, (line, message, excerpt) =>
    report('repeated-hairline-row-sections', line, message, excerpt),
  );
  if (m.opts.partial) return;
  const hero = pageHero(m);
  const sections = topLevelSections(m);
  let run = [];
  const flush = () => {
    if (run.length >= 3) {
      report('repeated-hairline-row-sections', run[0].line,
        `${run.length} consecutive sections share the same horizontal hairline list; break the run with a priority bento (U11), a live work window (U12), a proportional contrast (U13), a photo, a diagram or a light-dark change`,
        `<section${run[0].attrs.class ? ` class="${run[0].attrs.class}"` : ''}>`);
    }
    run = [];
  };
  for (const sec of sections) {
    if (!isHeroSection(sec, hero) && isHairlineRowSection(m, sec)) run.push(sec);
    else flush();
  }
  flush();
}

// 34. footer-address-or-tagline-slop
// Site footers hold only the brand mark, navigation or legal links, social icons and copyright (C06, C08-C10).
// Stuffing street addresses (<address>, 〒, 丁目/番地/2-4) or company taglines/blurbs under the brand name to fill
// whitespace is a generator reflex; venue access belongs in a main section (S05) only when the brief asks for it.
const FOOTER_ADDRESS_RE = /〒\s*\d{3}[-ー−]\d{4}|(?:東京都|北海道|(?:京都|大阪)府|[\p{sc=Han}]{2,3}県)[^\n<>]{1,28}(?:\d+\s*[-ー−丁目番地号]|\d+\s*(?:F|階))/u;
const FOOTER_COPYRIGHT_RE = /^(?:©|\(c\)|copyright\b)/i;
const FOOTER_BLURB_CLASS_RE = /(?:^|[\s_-])(?:(?:footer|foot|c\d+)[\w-]*?(?:about|desc|description|tagline|blurb|bio|intro|lead|mission|catch|slogan)|tagline|company-desc)(?=$|[\s_-])/i;
const isFooterBrandLead = (el) => ['a', 'strong', 'b', 'h2', 'h3', 'h4', 'span', 'div'].includes(el.tag)
  && !['nav', 'ul', 'ol'].includes(el.tag)
  && (hasClass(el, 'wordmark') || /(?:brand|logo|name|mark)/i.test(el.attrs.class || '')
    || [...walk(el)].some((n) => n.type === 'element' && ('data-brand-logo' in n.attrs || n.tag === 'svg' || n.tag === 'img'))
    || (['a', 'strong', 'h2', 'h3'].includes(el.tag) && charCount(squash(textOf(el))) <= 28));
const isNonSiteFooter = (foot) => insideDemo(foot)
  || !!closest(foot.parent, (n) => ['blockquote', 'article', 'figcaption'].includes(n.tag) || isUiPreview(n));
function checkFooterSlop(m) {
  const footers = m.all.filter((el) => el.tag === 'footer' && !isNonSiteFooter(el));
  for (const foot of footers) {
    let addressReported = false;
    for (const el of walk(foot)) {
      if (el.type !== 'element' || insideDemo(el) || isAriaHidden(el)) continue;
      if (el.tag === 'address') {
        addressReported = true;
        report('footer-address-or-tagline-slop', el.line,
          'Street <address> inside <footer>; keep the footer to brand, links and copyright (C06, C08–C10), and place venue access in <main> (S05) only when needed',
          squash(textOf(el)) || '<address>');
      }
    }
    if (!addressReported) {
      for (const node of walk(foot)) {
        if (node.type !== 'text' || closest(node, (n) => insideDemo(n) || isAriaHidden(n) || ['script', 'style'].includes(n.tag))) continue;
        const x = FOOTER_ADDRESS_RE.exec(node.text);
        if (x) {
          report('footer-address-or-tagline-slop', node.line,
            `Street address 「${x[0]}」 inside <footer>; leave deliberate empty space instead of filling the footer with an address (C06, C08–C10)`,
            squash(node.text));
          break;
        }
      }
    }
    for (const el of walk(foot)) {
      if (el.type !== 'element' || insideDemo(el) || isAriaHidden(el) || hasClass(el, 'part-id')) continue;
      if (FOOTER_BLURB_CLASS_RE.test(el.attrs.class || '')) {
        const text = squash(textOf(el));
        if (text && !FOOTER_COPYRIGHT_RE.test(text)) {
          report('footer-address-or-tagline-slop', el.line,
            'Company blurb or tagline block inside <footer>; delete filler copy under the brand name and leave clean whitespace (C06, C08–C10)',
            text);
          continue;
        }
      }
      if (!['p', 'div', 'span', 'small'].includes(el.tag) || closest(el, (n) => ['nav', 'ul', 'ol', 'a', 'button'].includes(n.tag))) continue;
      if (elementChildren(el).some((c) => ['nav', 'ul', 'ol', 'div', 'p'].includes(c.tag))) continue;
      const text = squash(textWithout(el, (n) => isAriaHidden(n)));
      if (!text || FOOTER_COPYRIGHT_RE.test(text)) continue;
      const sibs = el.parent ? elementChildren(el.parent) : [];
      const idx = sibs.indexOf(el);
      const prev = idx > 0 ? sibs[idx - 1] : null;
      if (prev && isFooterBrandLead(prev) && !elementChildren(el).some((c) => c.tag === 'a')) {
        report('footer-address-or-tagline-slop', el.line,
          `Company tagline or filler line under the footer brand name (${charCount(text)} chars); delete it and leave empty air (C06, C08–C10)`,
          text);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

const CHECKS = [checkHex, checkHashtags, checkStackedGrids, checkHeroVisual, checkPoem, checkNeon, checkCtaPulse,
  checkRevealMotion, checkHeadingWrap, checkHype, checkImageHosts, checkPhotoTags, checkVideo, checkImgAttrs,
  checkScrim, checkComparison, checkEmoji, checkDummy, checkArrows, checkFootnotes, checkSandwich, checkHeroClutter,
  checkProse, checkMetricCaption, checkStackedCells, checkTickerStrips, checkUnderHeroStamp, checkTableRatio,
  checkRoundedAccentBorder, checkWideTracking, checkAriaMisuse, checkHairlineRows, checkFooterSlop];

// Returns findings [{ rule, severity: 'FAIL' | 'WARN' | 'WAIV', line, message, excerpt }] sorted by line.
// catalogPart and catalogBlock are aliases: the file is a parts catalog (parts/*.html).
// partialPreview: the file is a design-option mock with only the header, hero and chapter 2;
// table-heavy-page-ratio and repeated-hairline-row-sections are skipped and the other 32 rules apply as usual.
export function checkHtml(html, { catalogPart = false, catalogBlock = false, partialPreview = false, allow = [] } = {}) {
  findings = [];
  const model = buildModel(html, { catalog: catalogPart || catalogBlock, partial: partialPreview });
  for (const check of CHECKS) check(model);
  const allowed = new Set(allow);
  const out = findings.map((f) => (allowed.has(f.rule) ? { ...f, severity: 'WAIV' } : f));
  findings = [];
  const ORDER = { FAIL: 0, WARN: 1, WAIV: 2 };
  return out.sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || a.line - b.line);
}

export function summarize(list) {
  return {
    fail: list.filter((f) => f.severity === 'FAIL').length,
    warn: list.filter((f) => f.severity === 'WARN').length,
    waived: list.filter((f) => f.severity === 'WAIV').length,
  };
}

// ---------------------------------------------------------------------------
// Direct .tsx / .jsx / .astro / .vue Tailwind + JSX component anti-slop scanner
// ---------------------------------------------------------------------------

export const RENDER_RULE_IDS = [
  'render-page-error',
  'render-horizontal-overflow',
  'render-hero-fold-bleed',
  'render-invisible-logo-or-text',
  'render-focus-visible-missing',
  'render-mobile-tap-target',
  'render-duplicate-adjacent-copy',
  'render-hero-reassurance-clutter',
];

const COMPONENT_EXTS = new Set(['.tsx', '.jsx', '.astro', '.vue']);
const STYLESHEET_EXTS = new Set(['.css']);
const HTML_EXTS = new Set(['.html', '.htm']);
const SCAN_SKIP_DIRS = new Set([
  'node_modules', '.git', '.next', '.nuxt', '.astro', 'dist', 'build', 'out', '_site', 'coverage', '.turbo',
]);

// Blanks JS/JSX/HTML comments to spaces while preserving every newline offset 1:1.
function blankCodeComments(src) {
  const chars = [...src];
  let i = 0;
  let quote = null;
  const wipe = (from, to) => {
    for (let k = from; k < to; k++) {
      if (chars[k] !== '\n' && chars[k] !== '\r') chars[k] = ' ';
    }
  };
  while (i < chars.length) {
    const ch = chars[i];
    const next = chars[i + 1];
    if (quote) {
      if (ch === '\\' && i + 1 < chars.length) {
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      i++;
      continue;
    }
    if (ch === '<' && src.startsWith('<!--', i)) {
      const end = src.indexOf('-->', i + 4);
      const stop = end === -1 ? chars.length : end + 3;
      wipe(i, stop);
      i = stop;
      continue;
    }
    if (ch === '/' && next === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end === -1 ? chars.length : end + 2;
      wipe(i, stop);
      i = stop;
      continue;
    }
    if (ch === '/' && next === '/') {
      let stop = i + 2;
      while (stop < chars.length && chars[stop] !== '\n') stop++;
      wipe(i, stop);
      i = stop;
      continue;
    }
    i++;
  }
  return chars.join('');
}

function extractStringLiteralsFromExpr(expr) {
  const parts = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      let buf = '';
      while (j < expr.length) {
        if (expr[j] === '\\' && j + 1 < expr.length) {
          buf += expr[j + 1];
          j += 2;
          continue;
        }
        if (expr[j] === ch) break;
        buf += expr[j++];
      }
      parts.push(buf);
      i = j + 1;
      continue;
    }
    if (ch === '`') {
      let j = i + 1;
      let buf = '';
      while (j < expr.length) {
        if (expr[j] === '\\' && j + 1 < expr.length) {
          buf += expr[j + 1];
          j += 2;
          continue;
        }
        if (expr[j] === '$' && expr[j + 1] === '{') {
          buf += ' ';
          j += 2;
          let depth = 1;
          while (j < expr.length && depth > 0) {
            if (expr[j] === '{') depth++;
            else if (expr[j] === '}') depth--;
            j++;
          }
          continue;
        }
        if (expr[j] === '`') break;
        buf += expr[j++];
      }
      if (buf.trim()) parts.push(buf);
      i = j + 1;
      continue;
    }
    i++;
  }
  return parts.join(' ');
}

function parseJsxAttributes(rawAttrs) {
  const attrs = {};
  const classChunks = [];
  let i = 0;
  while (i < rawAttrs.length) {
    while (i < rawAttrs.length && /[\s/]/.test(rawAttrs[i])) i++;
    if (i >= rawAttrs.length) break;

    if (rawAttrs[i] === '{') {
      // Spread attribute {...props}
      let depth = 1;
      i++;
      while (i < rawAttrs.length && depth > 0) {
        if (rawAttrs[i] === '{') depth++;
        else if (rawAttrs[i] === '}') depth--;
        i++;
      }
      continue;
    }

    const nameMatch = /^([A-Za-z_:][-A-Za-z0-9_:.]*)/.exec(rawAttrs.slice(i));
    if (!nameMatch) {
      i++;
      continue;
    }
    const rawName = nameMatch[1];
    const lowerName = rawName.toLowerCase();
    i += rawName.length;
    while (i < rawAttrs.length && /\s/.test(rawAttrs[i])) i++;

    if (rawAttrs[i] !== '=') {
      attrs[lowerName] = '';
      continue;
    }
    i++; // '='
    while (i < rawAttrs.length && /\s/.test(rawAttrs[i])) i++;

    const ch = rawAttrs[i];
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      let val = '';
      while (j < rawAttrs.length) {
        if (rawAttrs[j] === '\\' && j + 1 < rawAttrs.length) {
          val += rawAttrs[j + 1];
          j += 2;
          continue;
        }
        if (rawAttrs[j] === ch) break;
        val += rawAttrs[j++];
      }
      const decoded = decodeEntities(val);
      attrs[lowerName] = decoded;
      if (lowerName === 'class' || lowerName === 'classname') classChunks.push(decoded);
      i = j + 1;
    } else if (ch === '{') {
      let depth = 1;
      let j = i + 1;
      let quote = null;
      while (j < rawAttrs.length && depth > 0) {
        const c = rawAttrs[j];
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
      const expr = rawAttrs.slice(i + 1, j - 1);
      const extracted = extractStringLiteralsFromExpr(expr);
      attrs[lowerName] = extracted;
      if (lowerName === 'class' || lowerName === 'classname') classChunks.push(extracted);
      i = j;
    } else {
      const bare = /^([^\s/>]+)/.exec(rawAttrs.slice(i));
      const val = bare ? bare[1] : '';
      attrs[lowerName] = val;
      i += val.length || 1;
    }
  }
  if (classChunks.length) {
    attrs.class = classChunks.join(' ').replace(/\s+/g, ' ').trim();
  }
  return attrs;
}

function parseJsxTree(code, startOffset, endOffset, lineOf) {
  const root = { type: 'element', tag: '#root', rawTag: '#root', attrs: {}, children: [], parent: null, line: 1 };
  const stack = [root];
  const top = () => stack[stack.length - 1];
  let i = startOffset;
  let exprBraceDepth = 0;
  let exprStart = -1;
  let exprHadJsxElement = false;

  const pushText = (txt, offset) => {
    const clean = decodeEntities(txt);
    if (!clean.trim()) return;
    top().children.push({ type: 'text', text: clean, parent: top(), line: lineOf(offset) });
  };

  while (i < endOffset) {
    const ch = code[i];

    // Inside JSX markup, handle { ... } child expressions so JS operators/identifiers are not treated as prose text,
    // while nested JSX tags and direct {"string"} expressions inside { ... } are still captured.
    if (stack.length > 1 && exprBraceDepth === 0 && ch === '{') {
      const directStr = /^\{\s*(?:"([^"]*)"|'([^']*)'|`([^`$`]*)`)\s*\}/.exec(code.slice(i, Math.min(endOffset, i + 240)));
      if (directStr) {
        pushText(directStr[1] ?? directStr[2] ?? directStr[3] ?? '', i);
        i += directStr[0].length;
        continue;
      }
      exprBraceDepth = 1;
      exprStart = i;
      exprHadJsxElement = false;
      i++;
      continue;
    }

    if (exprBraceDepth > 0) {
      if (ch === '"' || ch === "'" || ch === '`') {
        const q = ch;
        i++;
        while (i < endOffset) {
          if (code[i] === '\\') { i += 2; continue; }
          if (code[i] === q) { i++; break; }
          i++;
        }
        continue;
      }
      if (ch === '{') { exprBraceDepth++; i++; continue; }
      if (ch === '}') {
        exprBraceDepth--;
        if (exprBraceDepth === 0 && exprStart >= 0 && !exprHadJsxElement && stack.length > 1) {
          const rawExpr = code.slice(exprStart, i + 1);
          if (!/^\{\s*(?:null|undefined|false|true)?\s*\}$/.test(rawExpr)) {
            top().children.push({ type: 'expr', raw: rawExpr, children: [], parent: top(), line: lineOf(exprStart) });
          }
        }
        i++;
        continue;
      }
      if (ch !== '<') { i++; continue; }
    }

    if (ch !== '<') {
      const nextSpecial = (() => {
        let k = i;
        while (k < endOffset && code[k] !== '<' && !(stack.length > 1 && code[k] === '{')) k++;
        return k;
      })();
      if (stack.length > 1 && exprBraceDepth === 0) {
        pushText(code.slice(i, nextSpecial), i);
      }
      i = nextSpecial;
      continue;
    }

    // At '<': only skip TypeScript generic type arguments (`useState<string>()`, `Array<Foo>`)
    // when in JS/TS expression context (never on closing tags `</...>` and never in plain JSX text).
    if (
      (stack.length === 1 || exprBraceDepth > 0) &&
      code[i + 1] !== '/' &&
      i > startOffset &&
      /[A-Za-z0-9_$]/.test(code[i - 1])
    ) {
      i++;
      continue;
    }

    // Fragment <> or </>
    if (code.startsWith('<>', i)) {
      const frag = { type: 'element', tag: '#fragment', rawTag: '', attrs: {}, children: [], parent: top(), line: lineOf(i) };
      top().children.push(frag);
      stack.push(frag);
      i += 2;
      continue;
    }
    if (code.startsWith('</>', i)) {
      for (let s = stack.length - 1; s > 0; s--) {
        if (stack[s].tag === '#fragment') { stack.length = s; break; }
      }
      i += 3;
      continue;
    }

    // Closing tag </Tag>
    const closeMatch = /^<\/\s*([A-Za-z][A-Za-z0-9._:-]*)\s*>/.exec(code.slice(i, Math.min(endOffset, i + 80)));
    if (closeMatch) {
      const rawName = closeMatch[1];
      const normName = rawName.toLowerCase();
      const closeEnd = i + closeMatch[0].length;
      for (let s = stack.length - 1; s > 0; s--) {
        if (stack[s].rawTag === rawName || stack[s].tag === normName) {
          for (let k = stack.length - 1; k > s; k--) {
            stack[k].endOffset = i;
          }
          stack[s].endOffset = closeEnd;
          stack.length = s;
          break;
        }
      }
      i = closeEnd;
      continue;
    }

    const openMatch = /^<([A-Za-z][A-Za-z0-9._:-]*)(?=[\s/>])/.exec(code.slice(i, Math.min(endOffset, i + 80)));
    if (!openMatch) {
      i++;
      continue;
    }

    const rawTag = openMatch[1];
    // Reject obvious TypeScript generic arrow params like `<T extends Foo>(x: T) =>`
    const afterTag = code.slice(i + openMatch[0].length, Math.min(endOffset, i + openMatch[0].length + 40));
    if (/^\s+extends\b/.test(afterTag) || /^\s*,\s*[A-Z]\w*\s*>/.test(afterTag)) {
      i++;
      continue;
    }

    let j = i + openMatch[0].length;
    let quote = null;
    let brace = 0;
    let aborted = false;
    while (j < endOffset) {
      const c = code[j];
      if (quote) {
        if (c === '\\') { j += 2; continue; }
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'" || c === '`') {
        quote = c;
      } else if (c === '{') {
        brace++;
      } else if (c === '}') {
        if (brace > 0) brace--;
        else { aborted = true; break; }
      } else if (c === ';' && brace === 0) {
        aborted = true;
        break;
      } else if (c === '>' && brace === 0) {
        break;
      }
      j++;
    }
    if (aborted || j >= endOffset) {
      i++;
      continue;
    }

    const rawAttrs = code.slice(i + openMatch[0].length, j);
    const selfClosing = /\/\s*$/.test(rawAttrs);
    const normTag = rawTag.toLowerCase();
    if (exprBraceDepth > 0) exprHadJsxElement = true;
    const el = {
      type: 'element',
      tag: normTag,
      rawTag,
      rawAttrs,
      attrs: parseJsxAttributes(rawAttrs.replace(/\/\s*$/, '')),
      children: [],
      parent: top(),
      line: lineOf(i),
      startOffset: i,
      endOffset: j + 1,
    };
    top().children.push(el);
    i = j + 1;

    if (normTag === 'style' || normTag === 'script') {
      const closeRe = new RegExp(`</${normTag}\\s*>`, 'ig');
      closeRe.lastIndex = i;
      const cm = closeRe.exec(code);
      i = cm ? cm.index + cm[0].length : endOffset;
      el.endOffset = i;
      continue;
    }

    const isHtmlVoid = rawTag === normTag && VOID_TAGS.has(normTag);
    if (!isHtmlVoid && !selfClosing) {
      stack.push(el);
    }
  }

  for (let s = stack.length - 1; s > 0; s--) {
    if (stack[s].endOffset < endOffset) stack[s].endOffset = endOffset;
  }

  return root;
}

const TW_PURPLE_GRAD_RE = /\b(?:from|via|to)-(?:purple|violet|fuchsia)-\d+(?:\/\d+)?\b/;
const TW_PURPLE_GLOW_RE = /\bshadow-(?:purple|violet|fuchsia|indigo)-(?:400|500|600)\/\d+\b/;
const TW_GRAD_STOP_RE = /\b(?:from|via|to)-(?:[a-z]+-\d+|\[#[0-9a-fA-F]{3,8}\])(?:\b|\/\d+)?|\bbg-(?:gradient|linear)-to-[a-z]+\b/;
const TW_ARB_GRAD_STOP_RE = /\b(?:from|via|to)-\[(#[0-9a-fA-F]{3,8})\](?:\/\d+)?/g;
const TW_ARB_CSS_GRAD_RE = /\bbg-\[(?:repeating-)?(?:linear|radial|conic)-gradient\(([^)\]]+)\)\]/gi;
const TW_PULSE_RE = /\banimate-(?:pulse|ping|bounce)\b/;
const TW_STATUS_DOT_RE = /\b(?:w-(?:1\.5|2|2\.5|3)|h-(?:1\.5|2|2\.5|3)|size-(?:1\.5|2|2\.5|3)|skeleton)\b/i;
const TW_HOVER_SCALE_RE = /\b(?:group(?:\/[\w-]+)?-)?hover:scale-(?:(105|110|125)|\[(\d+(?:\.\d+)?)\])(?=\s|$)/;
const TW_HOVER_LIFT_RE = /\b(?:group(?:\/[\w-]+)?-)?hover:-translate-y-([2-9]|\d\d)\b/;
const TW_GROUP_TOKEN_RE = /\bgroup(?:\/[\w-]+)?(?=\s|$)/;
const TW_GROUP_HOVER_SCALE_RE = /\bgroup(?:\/[\w-]+)?-hover:scale-(?:(105|110|125)|\[(\d+(?:\.\d+)?)\])(?=\s|$)/;
const TW_GROUP_HOVER_LIFT_RE = /\bgroup(?:\/[\w-]+)?-hover:-translate-y-([2-9]|\d\d)\b/;
const TW_SCOPED_TRANSFORM_TRANSITION_RE = /\btransition-(?:transform|\[[^\]]*transform[^\]]*\])(?=\s|$)/;
const TW_ARB_HEX_RE = /\b(?:bg|text|border|from|via|to|fill|stroke|ring|outline|shadow|decoration|accent)-\[(#[0-9a-fA-F]{3,8})\](?:\/\d+)?/;
const TW_ODD_PX_RE = /\b-?(?:m|p|mt|mb|ml|mr|mx|my|pt|pb|pl|pr|px|py|gap|top|left|h|w)-\[(\d*[13579])px\]/;
const TW_LEFT_BAR_RE = /(?:^|\s)(?:(?:sm|md|lg|xl|2xl|dark):)*border-(?:l|s)-(?:([2-8])|\[([2-8](?:\.\d+)?)px\])(?=\s|$)/;
const TW_BG_FILL_RE = /(?:^|\s)(?:(?:sm|md|lg|xl|2xl|dark):)*bg-(?!transparent\b|none\b|clip-|origin-|repeat\b|no-repeat\b|cover\b|contain\b|center\b|top\b|bottom\b|left\b|right\b|fixed\b|local\b|scroll\b)[\w-[\]/#%]+(?=\s|$)/;
const TW_ROUNDED_RE = /\brounded-(lg|xl|2xl|3xl)\b/;
const TW_OUTER_RADIUS_PX = { xl: 12, '2xl': 16, '3xl': 24 };
const TW_ALL_RADIUS_PX = { lg: 8, xl: 12, '2xl': 16, '3xl': 24 };
const TW_PAD_PX = { '4': 16, '5': 20, '6': 24, '8': 32 };
const TW_GRID_3_RE = /(?:^|\s)(?:(?:sm|md|lg|xl|2xl):)?grid-cols-3(?=\s|$)/;
const PRICING_HINT_RE = /pricing|plans?|料金|プラン/i;

function parseHexToRgb(hex) {
  const raw = hex.startsWith('#') ? hex.slice(1) : hex;
  if (raw.length === 3 || raw.length === 4) {
    return [
      parseInt(raw[0] + raw[0], 16),
      parseInt(raw[1] + raw[1], 16),
      parseInt(raw[2] + raw[2], 16),
    ];
  }
  if (raw.length === 6 || raw.length === 8) {
    return [
      parseInt(raw.slice(0, 2), 16),
      parseInt(raw.slice(2, 4), 16),
      parseInt(raw.slice(4, 6), 16),
    ];
  }
  return null;
}

function rgbToHsl([r, g, b]) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { h, s, l };
}

// Detects saturated indigo/violet/purple/magenta gradient stops (e.g. #7D4AEA, #6366F1, #8B5CF6)
// while sparing pure blues (#2563EB = 221deg, #0B5FFF = 219deg) and dark scrims (l < 0.18).
function isPurpleGradientHex(hex) {
  const rgb = parseHexToRgb(hex);
  if (!rgb || rgb.some((v) => Number.isNaN(v))) return false;
  const { h, s, l } = rgbToHsl(rgb);
  return h >= 238 && h <= 332 && s >= 0.35 && l >= 0.18 && l <= 0.86;
}

function parseScaleFactor(match) {
  if (!match) return null;
  const val = match[1] ? Number(match[1]) / 100 : Number(match[2]);
  return Number.isFinite(val) ? val : null;
}

function scanTailwindClassString(cls, line, { isCta = false, isLogo = false, el = null, push }) {
  if (!cls) return;

  // 1. neon-purple-gradient-slop (FAIL)
  let reportedPurpleGrad = false;
  const pg = TW_PURPLE_GRAD_RE.exec(cls);
  if (pg) {
    reportedPurpleGrad = true;
    push('neon-purple-gradient-slop', line, `Purple/violet/fuchsia Tailwind gradient stop "${pg[0]}"; use flat token surfaces (bg-lp-bg, bg-lp-surface) or subtle scrims`, pg[0], 'FAIL');
  }
  for (const arbStop of cls.matchAll(TW_ARB_GRAD_STOP_RE)) {
    if (isPurpleGradientHex(arbStop[1])) {
      reportedPurpleGrad = true;
      push('neon-purple-gradient-slop', line, `Purple/indigo arbitrary hex gradient stop "${arbStop[0]}"; use flat token surfaces (bg-lp-bg, bg-lp-surface) or subtle scrims`, arbStop[0], 'FAIL');
    }
  }
  for (const cssGrad of cls.matchAll(TW_ARB_CSS_GRAD_RE)) {
    for (const hm of cssGrad[1].matchAll(HEX_RE)) {
      if (isPurpleGradientHex(hm[0])) {
        reportedPurpleGrad = true;
        push('neon-purple-gradient-slop', line, `Purple/indigo arbitrary gradient stop "${hm[0]}" in "${cssGrad[0]}"; use flat token surfaces or subtle scrims`, cssGrad[0], 'FAIL');
        break;
      }
    }
  }
  if (/\bbg-(?:gradient|linear)-to-[a-z]+\b/.test(cls) && !reportedPurpleGrad) {
    for (const hm of cls.matchAll(new RegExp(TW_ARB_HEX_RE.source, 'g'))) {
      if (isPurpleGradientHex(hm[1])) {
        reportedPurpleGrad = true;
        push('neon-purple-gradient-slop', line, `Purple/indigo arbitrary hex "${hm[0]}" paired with bg-gradient-to-*; use flat token surfaces`, hm[0], 'FAIL');
      }
    }
  }
  if (!reportedPurpleGrad && /\bbg-clip-text\b/.test(cls) && /\btext-transparent\b/.test(cls) && TW_GRAD_STOP_RE.test(cls)) {
    push('neon-purple-gradient-slop', line, 'Gradient text ("bg-clip-text text-transparent"); use solid text-lp-ink or text-brand-accent', cls, 'FAIL');
  }
  const glow = TW_PURPLE_GLOW_RE.exec(cls);
  if (glow) {
    push('neon-purple-gradient-slop', line, `Neon glow shadow "${glow[0]}"; use measured token shadows or hairline borders`, glow[0], 'FAIL');
  }

  // 2. infinite-cta-pulse (FAIL)
  const pulse = TW_PULSE_RE.exec(cls);
  if (pulse && isCta && !TW_STATUS_DOT_RE.test(cls)) {
    push('infinite-cta-pulse', line, `"${pulse[0]}" on a CTA button or link; keep calls to action still and rely on contrast and placement`, cls, 'FAIL');
  }

  // 3. excessive-reveal-motion (WARN / FAIL)
  if (/\btransition-all\b/.test(cls)) {
    const sc = TW_HOVER_SCALE_RE.exec(cls);
    const lift = TW_HOVER_LIFT_RE.exec(cls);
    const factor = parseScaleFactor(sc);
    if (sc && factor && factor > 1) {
      const sev = factor >= 1.1 ? 'FAIL' : 'WARN';
      push('excessive-reveal-motion', line, `"transition-all" combined with "${sc[0]}"; scope transitions to specific properties and avoid card zoom hover gimmicks`, cls, sev);
    } else if (lift) {
      const sev = Number(lift[1]) >= 7 ? 'FAIL' : 'WARN';
      push('excessive-reveal-motion', line, `"transition-all" combined with "${lift[0]}"; keep hover lift subtle (<= 2px) and scope transition properties`, cls, sev);
    }
  }

  // 4. hardcoded-hex-outside-tokens (WARN)
  if (!isLogo) {
    for (const m of cls.matchAll(new RegExp(TW_ARB_HEX_RE.source, 'g'))) {
      push('hardcoded-hex-outside-tokens', line, `Arbitrary Tailwind hex class "${m[0]}"; bind colors to --lp-* / --brand-* theme tokens (e.g. bg-lp-bg, text-lp-ink)`, m[0], 'WARN');
    }
  }
  for (const m of cls.matchAll(new RegExp(TW_ODD_PX_RE.source, 'g'))) {
    push('hardcoded-hex-outside-tokens', line, `Arbitrary off-grid pixel spacing "${m[0]}"; align spacing and sizes to the 4px/8px token scale`, m[0], 'WARN');
  }

  // 5. rounded-single-side-accent-border (FAIL when combined with background fill; WARN on rounded without fill)
  const isExemptTag = el && (
    el.tag === 'blockquote' ||
    el.rawTag === 'Blockquote' ||
    el.attrs.role === 'tab' ||
    el.attrs['aria-selected'] === 'true' ||
    'aria-current' in el.attrs ||
    closest(el, (n) => isUiPreview(n)) ||
    ((el.tag === 'a' || el.rawTag === 'Link') && closest(el, (n) => n.tag === 'nav') && !/\bp[xytrbl]?-(?:[1-9]|\[\d)/.test(cls))
  );
  if (!isExemptTag && TW_LEFT_BAR_RE.test(cls)) {
    if (TW_BG_FILL_RE.test(cls)) {
      push('rounded-single-side-accent-border', line, 'Non-blockquote callout combines a left accent border ("border-l-*") with a background fill ("bg-*"); delete the AI summary callout box or use a <blockquote>, full 1px border, or plain layout', cls, 'FAIL');
    } else if (TW_ROUNDED_RE.test(cls)) {
      push('rounded-single-side-accent-border', line, 'Left accent border ("border-l-*") combined with rounded corners ("rounded-*"); use a square rule, full 1px border, or plain layout', cls, 'WARN');
    }
  }
}

function jsxTextWithExprs(node, skip = () => false) {
  if (node.type === 'text') return node.text;
  if (node.type === 'expr') return node.raw;
  if (node.type !== 'element' || ['script', 'style', 'template', 'noscript'].includes(node.tag) || skip(node)) return '';
  return node.children.map((c) => jsxTextWithExprs(c, skip)).join('');
}

function isJsxIconOrHiddenNode(el) {
  if (el.tag === 'svg' || isScreenReaderOnly(el)) return true;
  if (el.rawTag && JSX_ARROW_ICON_TAG_RE.test(el.rawTag)) return true;
  if (el.rawTag && /^[A-Z]/.test(el.rawTag) && /(?:Icon|Arrow|Chevron)$/i.test(el.rawTag) && el.children.length === 0) return true;
  const lucide = (el.attrs['data-lucide'] || '').trim();
  if (lucide && el.children.length === 0) return true;
  return false;
}

function isJsxCtaElement(el) {
  return (
    el.tag === 'button' ||
    el.tag === 'a' ||
    el.rawTag === 'Link' ||
    el.rawTag === 'Button' ||
    el.attrs.role === 'button' ||
    (el.tag === 'input' && /^(submit|button)$/i.test(el.attrs.type || ''))
  );
}

function isJsxBrandLogo(node) {
  return !!closest(node, (n) => 'data-brand-logo' in n.attrs);
}

function jsxLooksLikeEyebrow(el) {
  const cls = el.attrs.class || '';
  if (EYEBROW_CLASSES.some((c) => hasClass(el, c))) return true;
  if (/\buppercase\b/.test(cls) && /\btracking-[\w-[\]]+\b/.test(cls)) return true;
  return false;
}

function extractBalancedSlice(code, openIdx, openChar, closeChar, limit = code.length) {
  if (code[openIdx] !== openChar) return '';
  let depth = 1;
  let k = openIdx + 1;
  let quote = null;
  while (k < limit && depth > 0) {
    const ch = code[k];
    if (quote) {
      if (ch === '\\') {
        k += 2;
        continue;
      }
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
    } else if (ch === openChar) {
      depth++;
    } else if (ch === closeChar) {
      depth--;
    }
    k++;
  }
  return code.slice(openIdx, k);
}

function extractJsVarInitializers(code) {
  const out = [];
  const declRe = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)(?:\s*:[^=;\n]+)?\s*=\s*/g;
  let m;
  while ((m = declRe.exec(code))) {
    const name = m[1];
    let k = m.index + m[0].length;
    const stopLimit = Math.min(code.length, k + 8000);
    let depth = 0;
    let quote = null;
    while (k < stopLimit) {
      const ch = code[k];
      if (quote) {
        if (ch === '\\') {
          k += 2;
          continue;
        }
        if (ch === quote) quote = null;
        k++;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch;
        k++;
        continue;
      }
      if (ch === '(' || ch === '[' || ch === '{') {
        depth++;
        k++;
        continue;
      }
      if (ch === ')' || ch === ']' || ch === '}') {
        if (depth > 0) depth--;
        else break;
        k++;
        continue;
      }
      if (depth === 0) {
        if (ch === ';') break;
        if (
          ch === '\n' &&
          /^\s*(?:const|let|var|function|async\s+function|export|import|return|if|for|while|switch|type|interface)\b/.test(
            code.slice(k + 1, Math.min(stopLimit, k + 80)),
          )
        ) {
          break;
        }
      }
      k++;
    }
    out.push({ name, init: code.slice(m.index + m[0].length, k), offset: m.index });
  }
  return out;
}

export function checkComponent(source, { filePath = '<component>', partialPreview = false, allow = [] } = {}) {
  const ext = extname(filePath).toLowerCase();
  const lineOf = makeLineIndex(source);
  const blanked = blankCodeComments(source);

  let templateStart = 0;
  let templateEnd = blanked.length;
  let scriptHelperRegions = [];

  if (ext === '.astro') {
    const fm = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(blanked);
    if (fm) {
      scriptHelperRegions.push({ start: 0, end: fm[0].length });
      templateStart = fm[0].length;
    }
  } else if (ext === '.vue') {
    const tplOpen = /<template\b[^>]*>/i.exec(blanked);
    const tplClose = /<\/template\s*>/i.exec(blanked);
    if (tplOpen && tplClose && tplClose.index > tplOpen.index) {
      templateStart = tplOpen.index + tplOpen[0].length;
      templateEnd = tplClose.index;
    }
    for (const sm of blanked.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
      scriptHelperRegions.push({ start: sm.index, end: sm.index + sm[0].length });
    }
  } else {
    scriptHelperRegions.push({ start: 0, end: blanked.length });
  }

  const root = parseJsxTree(blanked, templateStart, templateEnd, lineOf);
  const all = elements(root).filter((el) => el.tag !== '#root' && el.tag !== '#fragment');
  const localFindings = [];
  const seenKeys = new Set();

  const push = (rule, line, message, excerpt, severity = 'FAIL') => {
    const key = `${rule}|${line}|${message}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    localFindings.push({
      rule,
      severity,
      file: filePath,
      line: line || 1,
      message,
      excerpt: excerpt ? excerptOf(excerpt) : undefined,
    });
  };

  // Scan standalone cva(...) / cn(...) / clsx(...) / twMerge(...) helper definitions outside JSX attributes.
  const helperClassEntries = [];
  const helperRe = /\b(?:([A-Za-z0-9_$]+)\s*=\s*)?(?:cva|cn|clsx|twMerge)\s*\(/g;
  for (const reg of scriptHelperRegions) {
    const slice = blanked.slice(reg.start, reg.end);
    let hm;
    while ((hm = helperRe.exec(slice))) {
      const absIdx = reg.start + hm.index;
      const openParen = blanked.indexOf('(', absIdx);
      if (openParen === -1) continue;
      let depth = 1;
      let j = openParen + 1;
      let quote = null;
      while (j < reg.end && depth > 0) {
        const c = blanked[j];
        if (quote) {
          if (c === '\\') { j += 2; continue; }
          if (c === quote) quote = null;
        } else if (c === '"' || c === "'" || c === '`') {
          quote = c;
        } else if (c === '(') depth++;
        else if (c === ')') depth--;
        j++;
      }
      const callExpr = blanked.slice(openParen + 1, j - 1);
      const cls = extractStringLiteralsFromExpr(callExpr);
      const varName = hm[1] || '';
      const isCtaHelper = /button|btn|cta/i.test(varName);
      const helperLine = lineOf(absIdx);
      helperClassEntries.push({ cls, line: helperLine });
      scanTailwindClassString(cls, helperLine, { isCta: isCtaHelper, isLogo: false, el: null, push });
    }
  }

  const fileHasGroupTransitionAll =
    all.some((el) => !insideDemo(el) && TW_GROUP_TOKEN_RE.test(el.attrs.class || '') && /\btransition-all\b/.test(el.attrs.class || '')) ||
    helperClassEntries.some((h) => TW_GROUP_TOKEN_RE.test(h.cls) && /\btransition-all\b/.test(h.cls));

  for (const h of helperClassEntries) {
    if (/\btransition-all\b/.test(h.cls)) continue;
    const gsc = TW_GROUP_HOVER_SCALE_RE.exec(h.cls);
    const factor = parseScaleFactor(gsc);
    if (gsc && factor && factor > 1) {
      const usesScoped = TW_SCOPED_TRANSFORM_TRANSITION_RE.test(h.cls);
      if (fileHasGroupTransitionAll || factor >= 1.04 || !usesScoped) {
        const sev = factor >= 1.1 ? 'FAIL' : 'WARN';
        push('excessive-reveal-motion', h.line, `Group hover scale "${gsc[0]}" paired with "transition-all" or unscoped/excessive zoom; scope to "transition-transform" with subtle scale-[1.02]/[1.03] at most`, h.cls, sev);
      }
    } else {
      const glift = TW_GROUP_HOVER_LIFT_RE.exec(h.cls);
      if (glift && fileHasGroupTransitionAll) {
        const sev = Number(glift[1]) >= 7 ? 'FAIL' : 'WARN';
        push('excessive-reveal-motion', h.line, `Parent "group" with "transition-all" paired with "${glift[0]}"; keep hover lift subtle (<= 2px) and scope transition properties`, h.cls, sev);
      }
    }
  }

  // Index local JSX variable initializers (arrow icon fragments, #anchor jump lists, zero-padded numbering helpers & arrays).
  const jsxArrowVars = new Map();
  const jsxHashJumpVars = new Set();
  const jsxRangeCounterVars = new Set();
  const zeroPadHelperFns = new Set();
  const zeroPadDataArrays = new Map();

  for (const fnMatch of blanked.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)(?:\s*:\s*[^{]+)?\s*\{/g)) {
    const braceIdx = fnMatch.index + fnMatch[0].length - 1;
    const fnBody = extractBalancedSlice(blanked, braceIdx, '{', '}', Math.min(blanked.length, braceIdx + 1200));
    if (/\.padStart\s*\(\s*2\s*,\s*['"]0['"]\s*\)/.test(fnBody)) {
      zeroPadHelperFns.add(fnMatch[1]);
    }
  }

  for (const { name, init } of extractJsVarInitializers(blanked)) {
    const am = /<\s*((?:Lucide|Icon|Fi|Hi|HiOutline|Tb|Ri)?(?:Arrow(?:Up)?Right|Move(?:Up)?Right|ChevronsRight)(?:Icon)?)\b/.exec(init);
    if (am) jsxArrowVars.set(name, `<${am[1]}>`);

    if (/^['"`]\s*01\s*(?:[—–―-]|\/)\s*0[2-9]\s*['"`]/.test(init.trim())) {
      jsxRangeCounterVars.add(name);
    }

    if (
      /\bhref\s*:\s*(?:`#[A-Za-z0-9_$-]|['"]#[A-Za-z0-9_-])/.test(init) ||
      (init.match(/['"]#[A-Za-z0-9][\w-]*['"]/g) || []).length >= 3
    ) {
      jsxHashJumpVars.add(name);
    }

    if (/(?:=>|\bfunction\b)/.test(init) && /\.padStart\s*\(\s*2\s*,\s*['"]0['"]\s*\)/.test(init)) {
      zeroPadHelperFns.add(name);
    }

    if (init.trimStart().startsWith('[')) {
      const propBuckets = new Map();
      for (const pm of init.matchAll(/\b([A-Za-z_$][\w$]*)\s*:\s*['"](0[1-9])['"]/g)) {
        const prop = pm[1];
        if (!propBuckets.has(prop)) propBuckets.set(prop, []);
        propBuckets.get(prop).push(pm[2]);
      }
      const matchedProps = new Set();
      for (const [prop, vals] of propBuckets.entries()) {
        if (vals.length >= 3 && new Set(vals).size >= 3 && vals.includes('01') && vals.includes('02')) {
          matchedProps.add(prop);
        }
      }
      if (matchedProps.size > 0) {
        zeroPadDataArrays.set(name, matchedProps);
      }
    }
  }

  // Element-level Tailwind + JSX structure checks
  const nonPricingThreeColBlocks = [];

  for (const el of all) {
    if (insideDemo(el)) continue;
    const cls = el.attrs.class || '';
    const inCta = isJsxCtaElement(el) || !!closest(el.parent, (n) => isJsxCtaElement(n));
    const inLogo = isJsxBrandLogo(el);

    scanTailwindClassString(cls, el.line, { isCta: inCta, isLogo: inLogo, el, push });

    // Inline style purple gradient detection
    const styleVal = el.attrs.style || '';
    if (/(?:repeating-)?(?:linear|radial|conic)-gradient\(/i.test(styleVal)) {
      for (const hm of styleVal.matchAll(HEX_RE)) {
        if (isPurpleGradientHex(hm[0])) {
          push('neon-purple-gradient-slop', el.line, `Purple/indigo gradient stop "${hm[0]}" in style prop; use flat token surfaces or subtle scrims`, styleVal, 'FAIL');
          break;
        }
      }
    }

    // Split parent/child group + transition-all + group-hover:scale-* / group-hover:-translate-y-*
    if (!/\btransition-all\b/.test(cls)) {
      const gsc = TW_GROUP_HOVER_SCALE_RE.exec(cls);
      const factor = parseScaleFactor(gsc);
      const groupAnc = closest(el.parent, (n) => TW_GROUP_TOKEN_RE.test(n.attrs.class || ''));
      let ancHasTransitionAll = !groupAnc && fileHasGroupTransitionAll;
      if (groupAnc) {
        for (let cur = el.parent; cur && cur.type === 'element'; cur = cur.parent) {
          if (/\btransition-all\b/.test(cur.attrs.class || '')) {
            ancHasTransitionAll = true;
            break;
          }
          if (cur === groupAnc) break;
        }
      }
      if (gsc && factor && factor > 1) {
        const usesScoped = TW_SCOPED_TRANSFORM_TRANSITION_RE.test(cls);
        if (ancHasTransitionAll) {
          const sev = factor >= 1.1 ? 'FAIL' : 'WARN';
          push('excessive-reveal-motion', el.line, `Parent "group" with "transition-all" paired with child "${gsc[0]}"; remove "transition-all" from the group card and avoid zoom hover gimmicks`, cls, sev);
        } else if (factor >= 1.04) {
          const sev = factor >= 1.1 ? 'FAIL' : 'WARN';
          push('excessive-reveal-motion', el.line, `Excessive card hover zoom "${gsc[0]}"; avoid scale-105+ zoom gimmicks (allow subtle scale-[1.02]/[1.03] only with transition-transform)`, cls, sev);
        } else if (!usesScoped) {
          push('excessive-reveal-motion', el.line, `Subtle "${gsc[0]}" must use "transition-transform" instead of unscoped transitions`, cls, 'WARN');
        }
      } else {
        const glift = TW_GROUP_HOVER_LIFT_RE.exec(cls);
        if (glift && ancHasTransitionAll) {
          const sev = Number(glift[1]) >= 7 ? 'FAIL' : 'WARN';
          push('excessive-reveal-motion', el.line, `Parent "group" with "transition-all" paired with child "${glift[0]}"; keep hover lift subtle (<= 2px) and scope transition properties`, cls, sev);
        }
      }
    }

    // Nested radius mismatch: parent card rounded-(xl|2xl|3xl) + p-(4|5|6|8) with direct child rounded-(2xl|3xl) >= max(4, outer - pad)
    const outerMatch = /\brounded-(xl|2xl|3xl)\b/.exec(cls);
    const padMatch = /\bp-(4|5|6|8)\b/.exec(cls);
    if (outerMatch && padMatch && !closest(el, (n) => isUiPreview(n))) {
      const outerPx = TW_OUTER_RADIUS_PX[outerMatch[1]];
      const padPx = TW_PAD_PX[padMatch[1]];
      const maxInner = Math.max(4, outerPx - padPx);
      for (const child of elementChildren(el)) {
        const cCls = child.attrs.class || '';
        const innerMatch = /\brounded-(xl|2xl|3xl)\b/.exec(cCls);
        if (!innerMatch) continue;
        const innerPx = TW_ALL_RADIUS_PX[innerMatch[1]];
        if (innerPx >= outerPx && innerPx > maxInner && (innerMatch[1] === '2xl' || innerMatch[1] === '3xl' || innerPx >= outerPx)) {
          push(
            'rounded-single-side-accent-border',
            child.line,
            `Nested radius mismatch: parent has "rounded-${outerMatch[1]} p-${padMatch[1]}" (${outerPx}px outer - ${padPx}px pad -> max ${maxInner}px inner), but child uses "rounded-${innerMatch[1]}" (${innerPx}px)`,
            cCls,
            'WARN',
          );
        }
      }
    }

    // Track non-pricing grid-cols-3 sections/containers
    if (TW_GRID_3_RE.test(cls) && !closest(el.parent, (n) => TW_GRID_3_RE.test(n.attrs.class || ''))) {
      const sec = closest(el, (n) => n.tag === 'section') || el.parent || el;
      const secHeading = [...walk(sec)]
        .filter((n) => n.type === 'element' && (n.tag === 'h1' || n.tag === 'h2' || n.tag === 'h3'))
        .map((n) => squash(textOf(n)))
        .join(' ');
      const isPricing =
        PRICING_HINT_RE.test(sec.attrs?.id || '') ||
        PRICING_HINT_RE.test(sec.attrs?.class || '') ||
        PRICING_HINT_RE.test(el.attrs.class || '') ||
        PRICING_HINT_RE.test(secHeading);
      if (!isPricing) {
        nonPricingThreeColBlocks.push({ el, sec });
      }
    }

    // Arrow glyph or gratuitous arrow icon component/SVG in CTA (<a>, <Link>, <button>, <Button>, <input type="submit|button">)
    if (isJsxCtaElement(el)) {
      const label = el.tag === 'input' ? squash(el.attrs.value || '') : squash(textOf(el));
      const fullLabel = el.tag === 'input' ? label : squash(jsxTextWithExprs(el, (n) => n !== el && isJsxIconOrHiddenNode(n)));
      const arrow = ARROW_RE.exec(label) || ARROW_RE.exec(fullLabel);
      const isIconOnlyControl = !label && !fullLabel && Boolean((el.attrs['aria-label'] || '').trim());
      if (arrow) {
        push('arrow-glyph-in-cta', el.line, `Arrow glyph 「${arrow[0]}」 inside <${el.rawTag || el.tag}>; use plain destination or action words alone (do not replace with decorative arrow icons)`, label || fullLabel, 'FAIL');
      } else if (el.tag !== 'input' && !isIconOnlyControl) {
        let iconHit = findGratuitousArrowIcon(el);
        if (!iconHit) {
          for (const n of walk(el)) {
            if (n.type !== 'expr' || !n.raw) continue;
            const inlineTag = /<\s*((?:Lucide|Icon|Fi|Hi|HiOutline|Tb|Ri)?(?:Arrow(?:Up)?Right|Move(?:Up)?Right|ChevronsRight)(?:Icon)?)\b/.exec(n.raw);
            if (inlineTag) { iconHit = `<${inlineTag[1]}>`; break; }
            for (const idm of n.raw.matchAll(/\b([A-Za-z_$][\w$]*)\b/g)) {
              if (jsxArrowVars.has(idm[1])) { iconHit = jsxArrowVars.get(idm[1]); break; }
            }
            if (iconHit) break;
          }
        }
        if (iconHit) {
          push(
            'arrow-glyph-in-cta',
            el.line,
            `Gratuitous arrow icon (${iconHit}) inside a text-bearing <${el.rawTag || el.tag}>; use plain destination or action words alone (do not replace with decorative arrow icons; icon-only controls with aria-label remain allowed)`,
            label || fullLabel || `<${el.rawTag || el.tag}>`,
            'FAIL',
          );
        }
      }

      // Parenthetical remaining-count clutter inside action buttons/links
      if (!closest(el, (n) => isUiPreview(n))) {
        const rawActionText = el.tag === 'input' ? label : squash(jsxTextWithExprs(el, (n) => n !== el && n.tag === 'svg'));
        const rc = ACTION_REMAINING_COUNT_RE.exec(rawActionText) || ACTION_REMAINING_COUNT_RE.exec(label);
        if (rc) {
          push(
            'section-footnote-disclaimer',
            el.line,
            'Button label stuffs a parenthetical remaining count; keep the button to the plain action ("さらに表示") and show counts only once in the list header',
            rc[0],
            'FAIL',
          );
        }
      }
    }

    // Eyebrow-heading-caption sandwich & Contact/Services/Works h2 + <p> + CTA
    if (!closest(el, (n) => isUiPreview(n))) {
      const eyebrowCls = EYEBROW_CLASSES.find((c) => hasClass(el, c));
      if (eyebrowCls && !closest(el, (n) => 'data-hero' in n.attrs)) {
        push('eyebrow-heading-caption-sandwich', el.line, `.${eyebrowCls} above a heading outside the hero; let the heading stand alone`, squash(textOf(el)), 'FAIL');
      }
      const leadCls = LEAD_CLASSES.find((c) => hasClass(el, c));
      if (leadCls) {
        push('eyebrow-heading-caption-sandwich', el.line, `.${leadCls} caption under a heading; go straight from <h2> to content`, squash(textOf(el)), 'FAIL');
      }

      if (el.tag === 'p' && el.parent) {
        const sibs = elementChildren(el.parent).filter((c) => c.tag !== '#fragment');
        const idx = sibs.indexOf(el);
        const prev = idx > 0 ? sibs[idx - 1] : null;
        let h2El = null;
        let aboveEl = null;
        if (prev?.tag === 'h2') {
          h2El = prev;
          aboveEl = idx > 1 ? sibs[idx - 2] : null;
        } else if (prev && ['div', 'header'].includes(prev.tag)) {
          const pk = elementChildren(prev);
          if (pk.length >= 1 && pk[pk.length - 1].tag === 'h2') {
            h2El = pk[pk.length - 1];
            aboveEl = pk.slice(0, -1).find((c) => jsxLooksLikeEyebrow(c)) || (idx > 1 ? sibs[idx - 2] : null);
          }
        }

        if (h2El) {
          const pText = squash(textOf(el));
          const h2Text = squash(textOf(h2El));
          if (aboveEl && jsxLooksLikeEyebrow(aboveEl)) {
            push(
              'eyebrow-heading-caption-sandwich',
              el.line,
              `Eyebrow ("${excerptOf(textOf(aboveEl) || aboveEl.attrs.class || 'uppercase tracking', 28)}"), <h2>, and <p> form a 3-tier AI header sandwich; drop the eyebrow or the caption`,
              pText || h2Text,
              'FAIL',
            );
          } else if (!closest(el, (n) => 'data-hero' in n.attrs)) {
            const scope = closest(el, (n) => n.tag === 'section') || el.parent;
            const hasCtaBelow = scope && [...walk(scope)].some((n) => n.type === 'element' && n !== scope
              && !closest(n, (p) => p === h2El || p === el) && isJsxCtaElement(n));
            const hasForm = scope && [...walk(scope)].some((n) => n.type === 'element' && (n.tag === 'form' || n.rawTag === 'Form'));
            if ((CONTACT_BLURB_HEADING_RE.test(h2Text) || NAV_HEADING_RE.test(h2Text)) && hasCtaBelow && !hasForm) {
              push(
                'eyebrow-heading-caption-sandwich',
                el.line,
                `Heading 「${h2Text}」 followed immediately by an explanatory <p> and a link/button; state the concrete offer in the heading or drop the filler <p>`,
                pText || h2Text,
                'FAIL',
              );
            }
          }
        }
      }
    }
  }

  // Duplicate summary callout box restating adjacent metric strip / <dl> figures
  checkDuplicateMetricSummary(
    all,
    (line, message, excerpt) => push('eyebrow-heading-caption-sandwich', line, message, excerpt, 'FAIL'),
    { getText: (n) => squash(jsxTextWithExprs(n, (x) => x !== n && x.tag === 'svg')) },
  );

  // Scoped <style> blocks inside .astro / .vue components
  if (ext === '.astro' || ext === '.vue') {
    for (const sm of source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)) {
      const bodyOffset = sm.index + sm[0].indexOf('>') + 1;
      const baseLine = lineOf(bodyOffset) - 1;
      const cssFindings = checkStylesheet(sm[1], { filePath, allow: [], baseLine });
      for (const cf of cssFindings) {
        push(cf.rule, cf.line, cf.message, cf.excerpt, cf.severity);
      }
    }
  }

  //Stacked 3-column grids (2+ distinct non-pricing grid-cols-3 containers in same component, even inside one <section>)
  if (nonPricingThreeColBlocks.length >= 2) {
    const second = nonPricingThreeColBlocks[1].el;
    push(
      'stacked-three-card-grids',
      second.line,
      `${nonPricingThreeColBlocks.length} non-pricing "grid-cols-3" blocks in one component; vary spatial rhythm with an asymmetric split, table, or editorial row`,
      second.attrs.class,
      'FAIL',
    );
  }

  // Opening <h1> / hero <section> in-page #anchor TOC / index directory ban
  const jsxOpeningSecs = all.filter(
    (el) =>
      el.tag === 'section' &&
      !insideDemo(el) &&
      ('data-hero' in el.attrs ||
        [...walk(el)].some(
          (n) =>
            n.type === 'element' &&
            n.tag === 'h1' &&
            !insideDemo(n) &&
            !closest(
              n,
              (a) =>
                a !== el &&
                (['header', 'aside'].includes(a.tag) || a.rawTag === 'Header' || a.rawTag === 'Aside' || isUiPreview(a)),
            ),
        )),
  );
  for (const sec of jsxOpeningSecs) {
    const isExcludedTocAnc = (n) =>
      n !== sec &&
      (['header', 'aside'].includes(n.tag) ||
        n.rawTag === 'Header' ||
        n.rawTag === 'Aside' ||
        isDemoControls(n) ||
        isUiPreview(n));
    const tocContainers = [...walk(sec)].filter(
      (n) =>
        n.type === 'element' &&
        ['nav', 'ul', 'ol'].includes(n.tag) &&
        !closest(n, isExcludedTocAnc) &&
        !closest(n.parent, (p) => p !== sec && ['nav', 'ul', 'ol'].includes(p.tag) && !closest(p, isExcludedTocAnc)),
    );
    for (const c of tocContainers) {
      const linkEls = [...walk(c)].filter(
        (n) =>
          n.type === 'element' &&
          (n.tag === 'a' || n.rawTag === 'Link') &&
          !closest(n, isExcludedTocAnc),
      );
      const staticHashLinks = linkEls.filter(
        (aEl) =>
          HASH_ANCHOR_HREF_RE.test((aEl.attrs.href || '').trim()) ||
          /\bhref\s*=\s*\{\s*['"]#[A-Za-z0-9][\w-]*['"]\s*\}/.test(aEl.rawAttrs || ''),
      );
      if (staticHashLinks.length >= 3) {
        push(
          'hero-copy-and-assure-clutter',
          c.line,
          `Opening <h1> section contains an in-page #anchor TOC/index list (${staticHashLinks.length} jump links); delete the first-fold anchor directory and enter the primary chapter content or visual directly`,
          `<${c.rawTag || c.tag}>`,
          'FAIL',
        );
        break;
      }
      const cSlice = blanked.slice(c.startOffset, c.endOffset);
      if (/\.map\s*\(/.test(cSlice)) {
        const usesJumpVar = [...jsxHashJumpVars].some((v) => new RegExp(`\\b${v}\\b`).test(cSlice));
        const hasMappedHashLink = linkEls.some((aEl) => {
          const ra = aEl.rawAttrs || '';
          if (/\bhref\s*=\s*\{[\s\S]*?(?:`#[A-Za-z0-9_$-]|['"]#[A-Za-z0-9_-])/.test(ra)) return true;
          if (usesJumpVar && /\bhref\s*=\s*\{/.test(ra)) return true;
          return false;
        });
        if (hasMappedHashLink) {
          push(
            'hero-copy-and-assure-clutter',
            c.line,
            'Opening <h1> section contains an in-page #anchor TOC/index list; delete the first-fold anchor directory and enter the primary chapter content or visual directly',
            `<${c.rawTag || c.tag}>`,
            'FAIL',
          );
          break;
        }
      }
    }

    // Fake range counter ("01 — 06", "01 / 06", or decorative *Count*/*Range* badge above <h1>) without interactive carousel
    if (!openingSectionHasCarousel(sec)) {
      const h1El = [...walk(sec)].find(
        (n) => n.type === 'element' && n.tag === 'h1' && !insideDemo(n) && !closest(n, isExcludedTocAnc),
      );
      for (const el of walk(sec)) {
        if (el.type !== 'element' || el === sec || closest(el, isExcludedTocAnc)) continue;
        if (closest(el, (n) => n !== sec && n.tag === 'nav')) continue;
        const elemKids = elementChildren(el).filter((c) => c.tag !== '#fragment');
        if (elemKids.length > 0) continue;
        const staticTxt = squash(textOf(el));
        const exprChildren = el.children.filter((c) => c.type === 'expr' && c.raw);
        const exprStrLit = exprChildren.map((c) => extractStringLiteralsFromExpr(c.raw).trim()).find((s) => FAKE_OPENING_RANGE_RE.test(s));
        const usesRangeVar = exprChildren.some((c) =>
          [...jsxRangeCounterVars].some((v) => new RegExp(`\\b${v}\\b`).test(c.raw)),
        );
        if (FAKE_OPENING_RANGE_RE.test(staticTxt) || exprStrLit || usesRangeVar) {
          push(
            'hero-copy-and-assure-clutter',
            el.line,
            `Opening <h1> section displays decorative range counter "${staticTxt || exprStrLit || '01 — 0N'}" with no interactive carousel; strip leftover catalog counter chrome`,
            staticTxt || exprStrLit || `<${el.rawTag || el.tag}>`,
            'FAIL',
          );
          break;
        }
        if (h1El && el.startOffset < h1El.startOffset && ['span', 'small', 'div', 'p', 'b'].includes(el.tag)) {
          const rawA = el.rawAttrs || '';
          const hasCountClass =
            /\b(?:styles|classes|css)\.\w*(?:Count|Range|SlideNum)\b/.test(rawA) ||
            /(?:^|[\s"'`_-])(?:h\d+[-_]?count|hero[-_]?count|range[-_]?count)(?=$|[\s"'`_-])/i.test(rawA);
          const hasCountLabelExpr = exprChildren.some((c) =>
            /\b\w*(?:CountLabel|RangeLabel|SlideCount)\b/i.test(c.raw),
          );
          if (hasCountClass || hasCountLabelExpr) {
            push(
              'hero-copy-and-assure-clutter',
              el.line,
              'Decorative count/range badge above <h1> in a non-carousel opening section; strip catalog counter chrome in subpage mode',
              squash(jsxTextWithExprs(el)) || `<${el.rawTag || el.tag}>`,
              'FAIL',
            );
            break;
          }
        }
      }
    }
  }

  // Single-line hero reassurance / safety micro-trust clutter in JSX ([data-hero] or opening <h1> <section>)
  const jsxHeroScopes = all.filter(
    (el) =>
      !insideDemo(el) &&
      (('data-hero' in el.attrs && !closest(el.parent, (p) => 'data-hero' in p.attrs)) ||
        (el.tag === 'section' &&
          !closest(el.parent, (p) => 'data-hero' in p.attrs) &&
          [...walk(el)].some(
            (n) =>
              n.type === 'element' &&
              n.tag === 'h1' &&
              !insideDemo(n) &&
              !closest(
                n,
                (a) =>
                  a !== el &&
                  (['header', 'aside'].includes(a.tag) || a.rawTag === 'Header' || a.rawTag === 'Aside' || isUiPreview(a)),
              ),
          ))),
  );
  const jsxLiteralTextOf = (node, skip = () => false) => {
    if (node.type === 'text') return node.text;
    if (node.type === 'expr') return extractStringLiteralsFromExpr(node.raw || '');
    if (node.type !== 'element' || ['script', 'style', 'template', 'noscript'].includes(node.tag) || skip(node)) {
      return '';
    }
    return node.children.map((c) => jsxLiteralTextOf(c, skip)).join(' ');
  };
  for (const heroScope of jsxHeroScopes) {
    const isExcludedHeroAnc = (n) =>
      n !== heroScope &&
      (['header', 'nav', 'aside'].includes(n.tag) ||
        ['Header', 'Nav', 'Aside'].includes(n.rawTag) ||
        isDemoControls(n) ||
        isUiPreview(n));
    const formsInHero = [...walk(heroScope)].filter(
      (n) => n.type === 'element' && !closest(n, isExcludedHeroAnc) && (n.tag === 'form' || n.rawTag === 'Form'),
    );
    const ctasInHero = [...walk(heroScope)].filter(
      (n) =>
        n.type === 'element' &&
        !closest(n, isExcludedHeroAnc) &&
        !('data-video-toggle' in n.attrs) &&
        !isInteractiveTabNode(n) &&
        (n.tag === 'button' ||
          n.rawTag === 'Button' ||
          (n.tag === 'input' && /^(submit|button)$/i.test(n.attrs.type || '')) ||
          ((n.tag === 'a' || n.rawTag === 'Link') &&
            (CTA_CLASS_RE.test(n.attrs.class || '') ||
              /\b(?:styles|classes|css)\.\w*(?:btn|cta|button|action|primary|capsule)\b/i.test(n.rawAttrs || '')))),
    );
    const reportedHeroReassure = new Set();
    for (const el of walk(heroScope)) {
      if (el.type !== 'element' || el === heroScope) continue;
      if (!['p', 'div', 'span', 'small', 'ul'].includes(el.tag)) continue;
      if (closest(el, isExcludedHeroAnc) || isStateLine(el) || closest(el, isStateLine)) continue;
      if (
        closest(
          el,
          (n) => ['h1', 'h2', 'button', 'label'].includes(n.tag) || n.rawTag === 'Button' || ctasInHero.includes(n),
        )
      ) {
        continue;
      }
      if (closest(el.parent, (p) => reportedHeroReassure.has(p))) continue;
      if (
        [...walk(el)].some(
          (n) =>
            n !== el &&
            n.type === 'element' &&
            (n.tag === 'h1' || formsInHero.includes(n) || ctasInHero.includes(n)),
        )
      ) {
        continue;
      }

      const isAfterFormOrCta =
        formsInHero.some((f) => el.startOffset >= f.endOffset) ||
        ctasInHero.some((c) => el.startOffset >= c.endOffset && !closest(c, (anc) => anc === el));
      const litTxt = squash(jsxLiteralTextOf(el, (n) => n !== el && (n.tag === 'svg' || isExcludedHeroAnc(n))));
      const hits = countHeroReassureMatches(litTxt);
      const hasSepOrHashLink =
        /[·・|／/]/.test(litTxt) ||
        [...walk(el)].some(
          (n) =>
            n.type === 'element' &&
            (n.tag === 'a' || n.rawTag === 'Link') &&
            (/^#/.test((n.attrs.href || '').trim()) || /\bhref\s*=\s*\{?\s*['"`]#/.test(n.rawAttrs || '')),
        );
      if (hits >= 2 || (hits >= 1 && (isAfterFormOrCta || hasSepOrHashLink))) {
        reportedHeroReassure.add(el);
        push(
          'hero-copy-and-assure-clutter',
          el.line,
          HERO_REASSURE_MESSAGE,
          litTxt || `<${el.rawTag || el.tag}>`,
          'FAIL',
        );
        continue;
      }

      if (isAfterFormOrCta) {
        const wrapsMajorContent = [...walk(el)].some(
          (n) =>
            n !== el &&
            n.type === 'element' &&
            (['section', 'article', 'table', 'dl', 'figure', 'img', 'video', 'canvas'].includes(n.tag) ||
              n.rawTag === 'Image'),
        );
        if (wrapsMajorContent) continue;
        let i18nHit = null;
        for (const n of walk(el)) {
          if (n.type === 'element') {
            const probe = [n.attrs.id, n.attrs.class, n.rawAttrs].filter(Boolean).join(' ');
            const m = HERO_I18N_REASSURE_RE.exec(probe);
            if (m) {
              i18nHit = m[0];
              break;
            }
          } else if (n.type === 'expr' && n.raw) {
            const m = HERO_I18N_REASSURE_RE.exec(n.raw);
            if (m) {
              i18nHit = m[0];
              break;
            }
          }
        }
        if (i18nHit) {
          reportedHeroReassure.add(el);
          push(
            'hero-copy-and-assure-clutter',
            el.line,
            HERO_I18N_REASSURE_MESSAGE,
            squash(jsxTextWithExprs(el, (x) => x !== el && x.tag === 'svg')) || i18nHit,
            'FAIL',
          );
        }
      }
    }
  }

  // Cross-section JSX expression / caption title echo between consecutive top-level <section>s
  const jsxTopSections = all.filter(
    (el) => el.tag === 'section' && !insideDemo(el) && !closest(el.parent, (n) => n.tag === 'section'),
  );
  const extractCleanTitleExprs = (node) => {
    const exprs = [];
    for (const c of walk(node)) {
      if (c.type !== 'expr' || !c.raw) continue;
      const inner = c.raw.replace(/^\{\s*|\s*\}$/g, '').trim();
      if (inner.length >= 6 && /[.(]/.test(inner) && !/[<>]/.test(inner)) {
        exprs.push(inner);
      }
    }
    return exprs;
  };
  for (let idx = 0; idx + 1 < jsxTopSections.length; idx++) {
    const secA = jsxTopSections[idx];
    const secB = jsxTopSections[idx + 1];
    const secAExprs = new Set();
    const secATexts = new Set();
    for (const el of walk(secA)) {
      if (el.type !== 'element') continue;
      if (!(el.tag === 'a' || el.rawTag === 'Link' || ['figcaption', 'p', 'span'].includes(el.tag))) continue;
      if (
        insideDemo(el) ||
        closest(
          el,
          (n) =>
            ['nav', 'header', 'footer', 'aside', 'h1', 'h2', 'h3', 'h4'].includes(n.tag) ||
            n.rawTag === 'Nav' ||
            isUiPreview(n),
        )
      ) {
        continue;
      }
      for (const ex of extractCleanTitleExprs(el)) secAExprs.add(ex);
      if (el.tag === 'a' || el.rawTag === 'Link' || el.tag === 'figcaption') {
        const stTxt = squash(textOf(el));
        if (charCount(stTxt) >= 8) secATexts.add(stTxt);
      }
    }
    if (!secAExprs.size && !secATexts.size) continue;
    for (const h of walk(secB)) {
      if (h.type !== 'element' || !['h2', 'h3'].includes(h.tag)) continue;
      if (insideDemo(h) || closest(h, (n) => ['header', 'footer', 'aside'].includes(n.tag) || isUiPreview(n))) continue;
      const matchedExpr = extractCleanTitleExprs(h).find((ex) => secAExprs.has(ex));
      if (matchedExpr) {
        push(
          'eyebrow-heading-caption-sandwich',
          h.line,
          `Heading {${matchedExpr}} repeats the exact caption/link expression at the bottom of the preceding section; delete the duplicate plate caption bar`,
          `{${matchedExpr}}`,
          'FAIL',
        );
        break;
      }
      const hTxt = squash(textOf(h));
      if (hTxt && secATexts.has(hTxt)) {
        push(
          'eyebrow-heading-caption-sandwich',
          h.line,
          `Heading 「${hTxt}」 repeats the exact caption or link text in the preceding section; delete the duplicate plate caption bar`,
          hTxt,
          'FAIL',
        );
        break;
      }
    }
  }

  // Gratuitous 01/02/03 zero-padded numbering on unordered parallel items (static + dynamic .map)
  const jsxGetText = (n) => squash(jsxTextWithExprs(n, (x) => x !== n && x.tag === 'svg'));
  const reportedZeroPadScopes = new Set();
  checkStaticUnorderedZeroPadBadges(
    all,
    (line, message, excerpt) => push('repeated-hairline-row-sections', line, message, excerpt, 'FAIL'),
    { getText: jsxGetText, reportedScopes: reportedZeroPadScopes },
  );

  const tplSlice = blanked.slice(templateStart, templateEnd);
  for (const mapMatch of tplSlice.matchAll(/(?:([A-Za-z_$][\w$]*)\s*)?\.map\s*\(/g)) {
    const absMapIdx = templateStart + mapMatch.index;
    const openParenIdx = blanked.indexOf('(', absMapIdx);
    if (openParenIdx === -1) continue;
    const mapCallSlice = extractBalancedSlice(blanked, openParenIdx, '(', ')', templateEnd);
    if (!mapCallSlice) continue;

    let container = null;
    for (const el of all) {
      if (el.startOffset < absMapIdx && absMapIdx < el.endOffset) {
        container = el;
      }
    }
    if (!container) continue;
    if (insideDemo(container) || closest(container, isUiPreview)) continue;
    if (container.tag === 'ol' || closest(container, (n) => n.tag === 'ol')) continue;
    if (closest(container, (n) => ['V05', 'U15'].includes((n.attrs['data-part'] || '').trim().toUpperCase()))) continue;
    if (isInteractiveSwitcherScope(container)) continue;

    const sec = closest(container, (n) => n.tag === 'section');
    if (sec && hasStepSequenceHeading(sec, jsxGetText)) continue;
    if (!sec && container.parent && hasStepSequenceHeading(container.parent, jsxGetText)) continue;

    const scopeKey = sec || container;
    if (reportedZeroPadScopes.has(scopeKey)) continue;

    const hasInlinePadStart = /\+\s*1\b[\s\S]{0,80}?\.padStart\s*\(\s*2\s*,\s*['"]0['"]\s*\)/.test(mapCallSlice);
    const callsHelperFn = [...zeroPadHelperFns].some((fn) => new RegExp(`\\b${fn}\\s*\\(`).test(mapCallSlice));
    const recvName = mapMatch[1] || '';
    let rendersZeroPadProp = false;
    if (recvName && zeroPadDataArrays.has(recvName)) {
      const props = zeroPadDataArrays.get(recvName);
      rendersZeroPadProp = [...props].some((p) =>
        new RegExp(`\\.\\s*${p}\\b|\\{\\s*${p}\\s*\\}`).test(mapCallSlice),
      );
    } else {
      for (const [arrName, props] of zeroPadDataArrays.entries()) {
        if (!new RegExp(`\\b${arrName}\\b`).test(mapCallSlice)) continue;
        if ([...props].some((p) => new RegExp(`\\.\\s*${p}\\b|\\{\\s*${p}\\s*\\}`).test(mapCallSlice))) {
          rendersZeroPadProp = true;
          break;
        }
      }
    }

    if (hasInlinePadStart || callsHelperFn || rendersZeroPadProp) {
      reportedZeroPadScopes.add(scopeKey);
      push(
        'repeated-hairline-row-sections',
        lineOf(absMapIdx),
        'Gratuitous 01/02/03 zero-padded numbering on unordered items; drop decorative index numbers unless items are chronological or procedural steps in an <ol>',
        excerptOf(mapCallSlice, 90),
        'FAIL',
      );
    }
  }

  // Page-wide <dl>/<table>/<details> ledger ratio & consecutive ruled-row section monotony in components
  if (!partialPreview) {
    const topSecs = all
      .filter((el) => el.tag === 'section' && !insideDemo(el) && !closest(el.parent, (n) => n.tag === 'section'))
      .map((sec) => {
        const part = (sec.attrs['data-part'] || '').trim().toUpperCase();
        const isHeroOrClosingCta = ('data-hero' in sec.attrs) || /^H\d+$/.test(part) || /^C0[1-7]$/.test(part);
        const utilityRoots = [...walk(sec)].filter(
          (n) =>
            n.type === 'element' &&
            UTILITY_TAGS.includes(n.tag) &&
            !isUiPreview(n) &&
            !closest(n.parent, (p) => UTILITY_TAGS.includes(p.tag)),
        );
        const totalSecChars = charCount(jsxGetText(sec));
        const utilityChars = utilityRoots.reduce((sum, n) => sum + charCount(jsxGetText(n)), 0);
        const utilityShare = totalSecChars > 0 ? utilityChars / totalSecChars : 0;
        const hasRichVisualOrBento =
          /^(?:U0[1-9]|U1[0-4]|V\d+|H\d+)$/.test(part) ||
          [...walk(sec)].some(
            (n) =>
              n.type === 'element' &&
              (['video', 'canvas', 'form'].includes(n.tag) ||
                n.rawTag === 'Form' ||
                isUiPreview(n) ||
                (n.tag === 'svg' &&
                  [...walk(n)].filter(
                    (x) =>
                      x.type === 'element' &&
                      ['rect', 'circle', 'ellipse', 'polygon', 'line', 'path'].includes(x.tag),
                  ).length >= 5)),
          );
        const hasDlOrTable =
          utilityRoots.length > 0 &&
          (/^(?:S0\d|T10|T11)$/.test(part) ||
            (!hasRichVisualOrBento && utilityShare >= 0.45) ||
            utilityShare >= 0.65);
        const hasImgOrPicture = [...walk(sec)].some(
          (n) => n.type === 'element' && (n.tag === 'img' || n.rawTag === 'Image' || n.tag === 'picture'),
        );
        const isRuledRowListSection =
          !isHeroOrClosingCta &&
          (hasDlOrTable ||
            /^(?:S0\d|T10|T11)$/.test(part) ||
            (!hasRichVisualOrBento &&
              !hasImgOrPicture &&
              [...walk(sec)].some(
                (n) =>
                  n.type === 'element' &&
                  n.tag === 'ul' &&
                  (/\b(?:divide-y|border-t|border-b|rows?|lists?|ledgers?|steps?|items?)\b/i.test(n.attrs.class || '') ||
                    /\b(?:styles|classes|css)\.\w*(?:rows?|lists?|ledgers?|steps?|items?)\b/i.test(n.rawAttrs || '')),
              )));
        return { sec, part, isHeroOrClosingCta, hasDlOrTable, hasRichVisualOrBento, isRuledRowListSection };
      });

    if (topSecs.length >= 3) {
      const dlTableSections = topSecs.filter((s) => s.hasDlOrTable);
      if (dlTableSections.length >= 2 && dlTableSections.length / topSecs.length > 0.4) {
        push(
          'table-heavy-page-ratio',
          dlTableSections[1].sec.line,
          `${dlTableSections.length} of ${topSecs.length} sections rely on <dl>/<table>/<details> ledgers (over 40%); keep at most one S09/<dl> ledger per page and compose other chapters with asymmetric spreads (V13/V16), area-contrast bento (U11/U14), or structural SVG diagrams (U01/U02)`,
          dlTableSections.map((s) => s.part || s.sec.attrs.id || 'section').join(', '),
          'FAIL',
        );
      }
    }

    let ruledRun = [];
    const flushRuledRun = () => {
      if (ruledRun.length >= 2 && (ruledRun.length >= 3 || ruledRun.every((r) => !r.hasRichVisualOrBento))) {
        push(
          'repeated-hairline-row-sections',
          ruledRun[1].sec.line,
          `${ruledRun.length} consecutive sections stack horizontal ruled-row lists (T10/T11/S09/<dl>); break the run with an asymmetric 2-column spread (V13/V16), area-contrast bento (U11/U14), or structural diagram`,
          ruledRun.map((s) => s.part || s.sec.attrs.id || 'section').join(' -> '),
          'FAIL',
        );
      }
      ruledRun = [];
    };
    for (const info of topSecs) {
      if (info.isRuledRowListSection) ruledRun.push(info);
      else flushRuledRun();
    }
    flushRuledRun();
  }

  // Visible text checks: emoji-as-feature-icon, ungrounded-hype-statistic, footer-address-or-tagline-slop
  for (const node of walk(root)) {
    if (node.type === 'element' && (node.tag === 'footer' || node.rawTag === 'Footer')) {
      if (closest(node.parent, (n) => ['blockquote', 'article', 'figcaption'].includes(n.tag) || isUiPreview(n))) continue;
      for (const sub of walk(node)) {
        if (sub.type === 'element' && sub.tag === 'address') {
          push('footer-address-or-tagline-slop', sub.line, '<address> inside Footer; keep the footer to brand, links, and copyright', squash(textOf(sub)) || '<address>', 'FAIL');
        } else if (sub.type === 'text') {
          const addr = FOOTER_ADDRESS_RE.exec(sub.text);
          if (addr) {
            push('footer-address-or-tagline-slop', sub.line, `Postal/street address 「${addr[0]}」 inside Footer; keep venue access in main content only when requested`, squash(sub.text), 'FAIL');
          }
        }
      }
    }

    if (node.type !== 'text' || !node.text.trim()) continue;
    if (insideDemo(node) || closest(node, (n) => ['pre', 'code', 'script', 'style'].includes(n.tag))) continue;

    const em = EMOJI_RE.exec(node.text);
    if (em) {
      push('emoji-as-feature-icon', node.line, `Decorative emoji 「${em[0]}」 in JSX; use a Lucide icon, diagram, or plain copy`, node.text, 'FAIL');
    }

    if (!closest(node, (n) => isUiPreview(n))) {
      const firstClaim = FIRST_CLAIM_RE.exec(node.text);
      if (firstClaim) {
        push('ungrounded-hype-statistic', node.line, `First-ever claim 「${firstClaim[0]}」; keep only when backed by an objective historical fact`, node.text, 'WARN');
      }
      for (const re of HYPE_RES) {
        const hm = re.exec(node.text);
        if (hm) {
          push('ungrounded-hype-statistic', node.line, `Superlative hype statistic 「${hm[0]}」; replace with a concrete measured figure`, node.text, 'FAIL');
        }
      }
    }
  }

  // Defensive CYA implementation-excuse prose in JSX elements and component helper constants (exempting legal policy pages)
  const isLegalPolicyComponent =
    LEGAL_POLICY_PATH_RE.test(filePath) ||
    all.some((n) => {
      if (insideDemo(n) || closest(n, isUiPreview)) return false;
      if (n.tag === 'h1' || n.tag === 'title') return LEGAL_POLICY_HEADING_RE.test(jsxGetText(n));
      if (n.tag === 'main') return LEGAL_POLICY_HEADING_RE.test(n.attrs['aria-label'] || '');
      return false;
    });
  if (!isLegalPolicyComponent) {
    const isJsxCyaSkipped = (n) =>
      ['code', 'pre', 'script', 'style', 'template'].includes(n.tag) || isUiPreview(n) || isDemoControls(n);
    const jsxCyaText = (el) => squash(jsxLiteralTextOf(el, isJsxCyaSkipped));
    const reportedCyaRanges = [];
    for (const el of all) {
      if (closest(el, isJsxCyaSkipped)) continue;
      const hit = findCyaExcuse(jsxCyaText(el));
      if (!hit) continue;
      const childAlsoMatches = elementChildren(el).some(
        (ch) => ch.tag !== '#fragment' && !closest(ch, isJsxCyaSkipped) && Boolean(findCyaExcuse(jsxCyaText(ch))),
      );
      if (childAlsoMatches) continue;
      reportedCyaRanges.push([el.startOffset, el.endOffset]);
      push('section-footnote-disclaimer', el.line, CYA_EXCUSE_MESSAGE, hit, 'FAIL');
    }
    for (const { init, offset } of extractJsVarInitializers(blanked)) {
      if (reportedCyaRanges.some(([s, e]) => offset >= s && offset <= e)) continue;
      const hit = findCyaExcuse(extractStringLiteralsFromExpr(init));
      if (hit) {
        push('section-footnote-disclaimer', lineOf(offset), CYA_EXCUSE_MESSAGE, hit, 'FAIL');
      }
    }
  }

  const allowed = new Set(allow);
  const ORDER = { FAIL: 0, WARN: 1, WAIV: 2 };
  return localFindings
    .map((f) => (allowed.has(f.rule) ? { ...f, severity: 'WAIV' } : f))
    .sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || a.line - b.line);
}

const CSS_CALLOUT_EXEMPT_SEL_RE = /\bblockquote\b|\[role=["']?tab["']?\]|\[aria-selected(?:=["']?true["']?)?\]|\[aria-current\b|:(?:hover|focus|focus-visible|focus-within|active|checked)\b|::?(?:before|after|marker|placeholder|selection|backdrop)\b/i;
const CSS_NAV_TOC_LINK_SEL_RE = /(?:\bnav\b|\.[\w-]*toc[\w-]*)\s+(?:>\s*)?a\b|\.[\w-]*toc[\w-]*(?:link|item)\b/i;

function extractBlockquoteOnlyModuleClasses(componentSources) {
  const bqClasses = new Set();
  const nonBqClasses = new Set();
  const modRefRe = /\b(?:styles|classes|css)(?:\.([A-Za-z_$][\w$]*)|\[\s*['"]([\w-]+)['"]\s*\])/g;
  for (const src of componentSources) {
    const blanked = blankCodeComments(src);
    const lineOf = makeLineIndex(src);
    const root = parseJsxTree(blanked, 0, blanked.length, lineOf);
    for (const el of elements(root)) {
      if (el.tag === '#root' || el.tag === '#fragment' || !el.rawAttrs) continue;
      const isBq = el.tag === 'blockquote' || el.rawTag === 'Blockquote';
      for (const m of el.rawAttrs.matchAll(modRefRe)) {
        const clsName = m[1] || m[2];
        if (!clsName) continue;
        if (isBq) bqClasses.add(clsName);
        else nonBqClasses.add(clsName);
      }
    }
  }
  for (const c of nonBqClasses) bqClasses.delete(c);
  return bqClasses;
}

export function checkStylesheet(cssSource, { filePath = '<stylesheet>', allow = [], baseLine = 0, blockquoteOnlyClasses = new Set() } = {}) {
  const lineOfRaw = makeLineIndex(cssSource);
  const lineOf = (offset) => lineOfRaw(offset) + baseLine;
  const withoutTokens = cssSource.replace(TOKEN_REGION_RE, blank);
  const cleanCode = stripCssComments(withoutTokens);
  const parsedRules = parseCss(withoutTokens, 0).map((r) => ({
    ...r,
    demo: selectorIsDemoOnly(r.selector),
    line: lineOf(r.offset),
  }));

  const vars = new Map();
  for (const r of parsedRules) {
    for (const d of r.decls) {
      if (d.prop.startsWith('--')) vars.set(d.prop, d.value);
    }
  }
  const resolveVars = (value, depth = 0) => {
    if (depth > 8 || !value.includes('var(')) return value;
    let changed = false;
    const next = value.replace(
      /var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/g,
      (full, name, fallback) => {
        if (vars.has(name)) {
          changed = true;
          return vars.get(name);
        }
        if (fallback !== undefined) {
          changed = true;
          return fallback;
        }
        return full;
      },
    );
    return changed ? resolveVars(next, depth + 1) : next;
  };

  const localFindings = [];
  const seenKeys = new Set();
  const push = (rule, line, message, excerpt, severity = 'FAIL') => {
    const key = `${rule}|${line}|${message}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    localFindings.push({
      rule,
      severity,
      file: filePath,
      line: line || 1,
      message,
      excerpt: excerpt ? excerptOf(excerpt) : undefined,
    });
  };

  // 1. neon-purple-gradient-slop
  for (const x of cleanCode.matchAll(/(-webkit-)?background-clip\s*:\s*text/gi)) {
    push('neon-purple-gradient-slop', lineOf(x.index), 'Gradient text via background-clip: text; use a solid --lp-ink or --brand-accent color', x[0], 'FAIL');
  }
  for (const r of parsedRules) {
    if (r.demo) continue;
    for (const d of r.decls) {
      const val = resolveVars(d.value);
      for (const g of val.matchAll(/(?:repeating-)?(?:linear|radial|conic)-gradient\(/gi)) {
        const args = val.slice(g.index);
        const neonHit = NEON_HEX.find((h) => new RegExp(`${h}(?![0-9a-f])`, 'i').test(args));
        const purpleHexHit = [...args.matchAll(HEX_RE)].map((m) => m[0]).find((h) => isPurpleGradientHex(h));
        const hit = neonHit || purpleHexHit;
        if (hit) {
          push('neon-purple-gradient-slop', lineOf(d.offset), `Neon purple/indigo gradient stop ${hit}; use a flat token surface or subtle scrim`, val, 'FAIL');
          break;
        }
      }
    }
  }

  // 2. infinite-cta-pulse
  for (const r of parsedRules) {
    if (r.demo) continue;
    if (!r.selector.split(',').some((s) => CTA_COMPOUND_RE.test(lastCompound(s)))) continue;
    const anim = r.decls.filter((d) => d.prop === 'animation' || d.prop === 'animation-iteration-count' || d.prop === 'animation-name');
    if (!anim.some((d) => /\binfinite\b/i.test(d.value))) continue;
    const names = anim.map((d) => d.value).join(' ');
    if (SPINNER_RE.test(names)) continue;
    push('infinite-cta-pulse', r.line, 'Infinite animation on a button or CTA; keep calls to action still and rely on contrast and placement', `${r.selector} { ${names} }`, 'FAIL');
  }

  // 3. excessive-reveal-motion (travel >= 28px in non-3-stop-demo animations/rules)
  const revealAnims = new Set();
  for (const r of parsedRules) {
    if (!REVEAL_SELECTOR_RE.test(r.selector)) continue;
    for (const d of r.decls) {
      if (/^animation(-name)?$/.test(d.prop)) {
        for (const w of d.value.split(/[\s,]+/)) revealAnims.add(w);
      }
    }
  }
  const demoKeyframeRanges = keyframeBlocks(cleanCode).filter((k) => k.stops >= 3 && !revealAnims.has(k.name));
  for (const re of [
    /translateY\(\s*(-?\d+(?:\.\d+)?)px\s*\)/gi,
    /translate3d\(\s*[^,()]+,\s*(-?\d+(?:\.\d+)?)px/gi,
    /translate\(\s*[^,()]+,\s*(-?\d+(?:\.\d+)?)px\s*\)/gi,
    /\btranslate\s*:\s*[-\w.%]+\s+(-?\d+(?:\.\d+)?)px/gi,
  ]) {
    for (const x of cleanCode.matchAll(re)) {
      if (demoKeyframeRanges.some((k) => x.index > k.start && x.index < k.end)) continue;
      if (Math.abs(Number(x[1])) >= 28) {
        push('excessive-reveal-motion', lineOf(x.index), `Reveal travel of ${Math.abs(Number(x[1]))}px; keep vertical reveal movement at 16px or less`, x[0], 'FAIL');
      }
    }
  }

  // 4. rounded-single-side-accent-border (Pattern B: border-left 2..8px solid + background fill -> FAIL; rounded + >= 3px one-side border -> WARN)
  // Merge declarations per resting selector so split rules on the same class in a .module.css still resolve together.
  const selectorBuckets = new Map();
  for (const r of parsedRules) {
    if (r.demo || isMobileOnlyMedia(r.atRule)) continue;
    for (const rawSel of r.selector.split(',')) {
      const sel = rawSel.trim();
      if (!sel || CSS_CALLOUT_EXEMPT_SEL_RE.test(sel)) continue;
      const classNamesInSel = [...sel.matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
      if (classNamesInSel.length > 0 && classNamesInSel.every((c) => blockquoteOnlyClasses.has(c))) continue;
      if (!selectorBuckets.has(sel)) {
        selectorBuckets.set(sel, { decls: new Map(), line: r.line, sel });
      }
      const bucket = selectorBuckets.get(sel);
      for (const d of r.decls) {
        bucket.decls.delete(d.prop);
        bucket.decls.set(d.prop, resolveVars(d.value));
        if (/^border(?:-(?:left|inline-start))?(?:-(?:width|style))?$|^background(?:-color)?$/.test(d.prop)) {
          bucket.line = lineOf(d.offset);
        }
      }
    }
  }

  for (const { decls, line, sel } of selectorBuckets.values()) {
    if (CSS_NAV_TOC_LINK_SEL_RE.test(sel) && !hasBoxPadding(decls)) continue;
    const sides = borderSides(decls);
    const leftW = leftAccentCalloutWidth(sides);
    if (leftW > 0 && hasBackgroundFill(decls)) {
      push(
        'rounded-single-side-accent-border',
        line,
        `Selector "${sel}" combines a ${leftW}px solid left/inline-start border with a background fill; delete the AI summary callout box or style a real <blockquote> / full 1px hairline frame`,
        sel,
        'FAIL',
      );
      continue;
    }
    if (!hasRadius(decls)) continue;
    const visible = Object.entries(sides).filter(([, s]) => !/^(none|hidden)$/.test(s.style) && s.width > 0);
    if (visible.length !== 1) continue;
    const [side, s] = visible[0];
    if (s.style !== 'solid' || s.width < 3) continue;
    push(
      'rounded-single-side-accent-border',
      line,
      `Selector "${sel}" sets a rounded box with a ${s.width}px solid border on the ${side} side only; drop the side bar, or use a square divider, a full hairline frame or a label`,
      sel,
      'WARN',
    );
  }

  const allowed = new Set(allow);
  const ORDER = { FAIL: 0, WARN: 1, WAIV: 2 };
  return localFindings
    .map((f) => (allowed.has(f.rule) ? { ...f, severity: 'WAIV' } : f))
    .sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || a.line - b.line);
}

const IMPORT_TRAVERSAL_EXTS = ['.tsx', '.jsx', '.astro', '.vue', '.ts', '.mts', '.js', '.mjs', '.css'];
const NON_CODE_IMPORT_EXT_RE = /\.(?:scss|sass|less|svg|png|jpe?g|webp|avif|gif|ico|mp4|webm|woff2?|ttf|otf|json|md)$/i;

function safeRealpath(p) {
  try {
    return realpathSync(p);
  } catch {
    return resolve(p);
  }
}

function pathHasSkippedSegment(filePath) {
  return resolve(filePath)
    .split(sep)
    .some((seg) => SCAN_SKIP_DIRS.has(seg));
}

function parseJsoncFile(filePath) {
  try {
    const raw = readFileSync(filePath, 'utf8');
    const withoutComments = blankCodeComments(raw).replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(withoutComments);
  } catch {
    return null;
  }
}

const projectConfigCache = new Map();
function findProjectConfig(startDir) {
  const absStart = resolve(startDir);
  if (projectConfigCache.has(absStart)) return projectConfigCache.get(absStart);

  let pkgDir = null;
  let tsConfigDir = null;
  let baseUrlDir = null;
  let paths = null;

  let cur = absStart;
  while (true) {
    if (!tsConfigDir) {
      for (const cfgName of ['tsconfig.json', 'jsconfig.json']) {
        const cfgPath = join(cur, cfgName);
        if (existsSync(cfgPath) && statSync(cfgPath).isFile()) {
          tsConfigDir = cur;
          const parsed = parseJsoncFile(cfgPath);
          const co = parsed?.compilerOptions || {};
          baseUrlDir = resolve(cur, typeof co.baseUrl === 'string' ? co.baseUrl : '.');
          if (co.paths && typeof co.paths === 'object') {
            paths = co.paths;
          }
          break;
        }
      }
    }
    if (!pkgDir && existsSync(join(cur, 'package.json'))) {
      pkgDir = cur;
    }
    if (tsConfigDir && pkgDir) break;
    const parent = dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }

  const rootDir = tsConfigDir || pkgDir || absStart;
  const info = {
    rootDir,
    baseUrlDir: baseUrlDir || rootDir,
    paths,
  };
  projectConfigCache.set(absStart, info);
  return info;
}

function probeImportCandidate(cand) {
  if (!cand || pathHasSkippedSegment(cand)) return null;

  const checkFile = (f) => {
    if (!existsSync(f)) return null;
    try {
      if (!statSync(f).isFile()) return null;
    } catch {
      return null;
    }
    if (f.endsWith('.d.ts')) return null;
    const real = safeRealpath(f);
    if (pathHasSkippedSegment(real)) return null;
    return f;
  };

  const exact = checkFile(cand);
  if (exact && IMPORT_TRAVERSAL_EXTS.includes(extname(exact).toLowerCase())) return exact;

  for (const ext of IMPORT_TRAVERSAL_EXTS) {
    const hit = checkFile(`${cand}${ext}`);
    if (hit) return hit;
  }

  if (/\.[mc]?jsx?$/i.test(cand)) {
    const stem = cand.replace(/\.[mc]?jsx?$/i, '');
    for (const ext of ['.tsx', '.jsx', '.ts', '.mts']) {
      const hit = checkFile(`${stem}${ext}`);
      if (hit) return hit;
    }
  }

  if (existsSync(cand)) {
    try {
      if (statSync(cand).isDirectory()) {
        for (const ext of IMPORT_TRAVERSAL_EXTS) {
          const hit = checkFile(join(cand, `index${ext}`));
          if (hit) return hit;
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

function resolveLocalImport(specifier, fromFile) {
  if (!specifier || typeof specifier !== 'string') return null;
  const cleanSpec = specifier.trim().split(/[?#]/)[0];
  if (!cleanSpec || /^(?:https?:|data:|node:|virtual:)/i.test(cleanSpec)) return null;
  if (NON_CODE_IMPORT_EXT_RE.test(cleanSpec)) return null;

  const fromDir = dirname(resolve(fromFile));
  const candidates = [];

  if (cleanSpec.startsWith('./') || cleanSpec.startsWith('../')) {
    candidates.push(resolve(fromDir, cleanSpec));
  } else {
    const cfg = findProjectConfig(fromDir);
    if (cfg.paths) {
      for (const [pattern, targets] of Object.entries(cfg.paths)) {
        const list = Array.isArray(targets) ? targets : [targets];
        const starIdx = pattern.indexOf('*');
        if (starIdx !== -1) {
          const pre = pattern.slice(0, starIdx);
          const post = pattern.slice(starIdx + 1);
          if (cleanSpec.startsWith(pre) && cleanSpec.endsWith(post) && cleanSpec.length >= pre.length + post.length) {
            const matched = cleanSpec.slice(pre.length, cleanSpec.length - post.length);
            for (const t of list) {
              if (typeof t === 'string') candidates.push(resolve(cfg.baseUrlDir, t.replace('*', matched)));
            }
          }
        } else if (cleanSpec === pattern) {
          for (const t of list) {
            if (typeof t === 'string') candidates.push(resolve(cfg.baseUrlDir, t));
          }
        }
      }
    }
    if (cleanSpec.startsWith('@/') || cleanSpec.startsWith('~/')) {
      const rest = cleanSpec.slice(2);
      candidates.push(resolve(cfg.rootDir, 'src', rest));
      candidates.push(resolve(cfg.rootDir, rest));
    }
  }

  for (const cand of candidates) {
    const hit = probeImportCandidate(cand);
    if (hit) return hit;
  }
  return null;
}

function extractImportSpecifiers(source, ext) {
  if (ext === '.css') {
    const cleanCss = stripCssComments(source);
    const cssSpecs = new Set();
    for (const m of cleanCss.matchAll(/@import\s+(?:url\(\s*)?['"]([^'"]+)['"]\s*\)?/gi)) {
      cssSpecs.add(m[1]);
    }
    return [...cssSpecs];
  }
  const blanked = blankCodeComments(source);
  const chunks = [];
  if (ext === '.astro') {
    const fm = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(blanked);
    if (fm) chunks.push(fm[1]);
  } else if (ext === '.vue') {
    for (const sm of blanked.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
      chunks.push(sm[1]);
    }
  } else {
    chunks.push(blanked);
  }

  const specs = new Set();
  for (const chunk of chunks) {
    for (const m of chunk.matchAll(/\b(?:import|export)\s+[^;'"]*?\bfrom\s*['"]([^'"]+)['"]/g)) {
      specs.add(m[1]);
    }
    for (const m of chunk.matchAll(/\bimport\s*['"]([^'"]+)['"]/g)) {
      specs.add(m[1]);
    }
    for (const m of chunk.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      specs.add(m[1]);
    }
  }
  for (const sm of blanked.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)) {
    for (const m of sm[1].matchAll(/@import\s+(?:url\(\s*)?['"]([^'"]+)['"]\s*\)?/gi)) {
      specs.add(m[1]);
    }
  }
  return [...specs];
}

function classifyTargetExt(ext) {
  if (COMPONENT_EXTS.has(ext)) return 'component';
  if (STYLESHEET_EXTS.has(ext)) return 'stylesheet';
  return 'html';
}

function expandTargets(rawTargets, { followImports = false } = {}) {
  const expanded = [];
  const seenFiles = new Set();
  const pushFileTarget = (kind, filePath) => {
    const real = safeRealpath(filePath);
    if (seenFiles.has(real)) return false;
    seenFiles.add(real);
    expanded.push({ kind, target: filePath });
    return true;
  };

  const walkDir = (dir) => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (SCAN_SKIP_DIRS.has(entry.name)) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walkDir(full);
      } else if (entry.isFile()) {
        const ext = extname(entry.name).toLowerCase();
        if (COMPONENT_EXTS.has(ext) || STYLESHEET_EXTS.has(ext) || HTML_EXTS.has(ext)) {
          pushFileTarget(classifyTargetExt(ext), full);
        }
      }
    }
  };

  for (const raw of rawTargets) {
    if (/^https?:\/\//i.test(raw)) {
      expanded.push({ kind: 'url', target: raw });
      continue;
    }
    const abs = resolve(raw);
    if (!existsSync(abs)) {
      expanded.push({ kind: 'missing', target: abs });
      continue;
    }
    const st = statSync(abs);
    if (st.isDirectory()) {
      walkDir(abs);
    } else {
      const ext = extname(abs).toLowerCase();
      pushFileTarget(classifyTargetExt(ext), abs);
      if (followImports && /^page\.(?:tsx|jsx)$/i.test(basename(abs))) {
        for (const sibName of ['layout.tsx', 'layout.jsx']) {
          const sibPath = join(dirname(abs), sibName);
          if (existsSync(sibPath) && statSync(sibPath).isFile()) {
            pushFileTarget('component', sibPath);
          }
        }
      }
    }
  }

  if (followImports) {
    const queue = expanded.filter((e) => e.kind === 'component' || e.kind === 'stylesheet').map((e) => e.target);
    const traversed = new Set(queue.map((f) => safeRealpath(f)));
    while (queue.length > 0) {
      const curFile = queue.shift();
      let src;
      try {
        src = readFileSync(curFile, 'utf8');
      } catch {
        continue;
      }
      const curExt = extname(curFile).toLowerCase();
      for (const spec of extractImportSpecifiers(src, curExt)) {
        const resolved = resolveLocalImport(spec, curFile);
        if (!resolved) continue;
        const real = safeRealpath(resolved);
        const rExt = extname(resolved).toLowerCase();
        if (COMPONENT_EXTS.has(rExt) || STYLESHEET_EXTS.has(rExt)) {
          pushFileTarget(classifyTargetExt(rExt), resolved);
        }
        if (!traversed.has(real)) {
          traversed.add(real);
          queue.push(resolved);
        }
      }
    }
  }

  return expanded;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const USAGE = `Usage: node landing-humanizer-check.mjs [--json] [--allow <rule-id[,rule-id...]>] [--catalog-part] [--partial-preview] [--follow-imports] [--render] [--settle-ms <ms>] [--contact-sheet <path>] [--slices-dir <dir>] [--motion-strip <path>] <target> [...]

Targets:
  <file.html>                 Single-file HTML landing page mock (static check; + browser check with --render).
  <file.{tsx,jsx,astro,vue}>  Framework component file (Tailwind + JSX anti-slop scan).
  <file.{module.css,css}>     CSS Module or stylesheet (anti-slop callout, gradient, and motion scan).
  <directory>                 Recursively scans .tsx, .jsx, .astro, .vue, .css, and .html files.
  <http(s)://url>             Live or localhost URL (requires --render).

Options:
  --json                   Print findings as JSON.
  --allow <ids>            Waive the listed rule IDs (comma-separated, repeatable). Waived findings
                           print as WAIV and do not count toward FAIL. Use only when the user
                           explicitly asked for the flagged pattern; never on the first check.
  --catalog-part           Treat HTML files as parts catalogs (parts/*.html). --catalog-block is an alias.
  --partial-preview        Check a design-option mock that holds only the header, hero and chapter 2.
  --follow-imports         Follow static local imports (./, ../, @/, ~/, tsconfig paths) into .tsx/.jsx/.astro/.vue/.css files.
  --render                 Also run headless Chromium render-check.mjs on .html targets or http(s):// URLs.
  --settle-ms <ms>         Wait <ms> (0..15000) after load before browser checks/screenshots (forwarded to render-check.mjs).
  --contact-sheet <path>   Implies --render; writes a 2-column 1440x900 + 390x844 composite PNG.
  --slices-dir <dir>       Implies --render; writes native 1:1 viewport slices (desktop-01-fold.png..1440x900, mobile-01-fold.png..390x844).
  --motion-strip <path>    Implies --render; writes a 4x4 chronophotography strip PNG.
  -h, --help               Show this help.

Exit codes: 0 = FAIL 0 (WARN may remain), 1 = FAIL >= 1, 2 = usage or read error, 3 = Playwright missing.`;

function parseSettleMsValue(raw) {
  if (raw === undefined || raw === null || !/^\d+$/.test(String(raw).trim())) {
    throw new Error('--settle-ms requires an integer between 0 and 15000.');
  }
  return Math.min(15000, Math.max(0, Number(String(raw).trim())));
}

function parseArgs(argv) {
  const opts = {
    json: false,
    catalog: false,
    partial: false,
    followImports: false,
    render: false,
    settleMs: 0,
    contactSheet: null,
    slicesDir: null,
    motionStrip: null,
    files: [],
    allow: new Set(),
  };
  const addAllow = (value) => {
    if (!value || value.startsWith('-')) throw new Error('--allow needs a rule ID list.');
    for (const id of value.split(',').map((s) => s.trim()).filter(Boolean)) {
      if (!RULES.includes(id) && !RENDER_RULE_IDS.includes(id)) {
        throw new Error(`Unknown rule ID for --allow: ${id}`);
      }
      opts.allow.add(id);
    }
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') opts.json = true;
    else if (arg === '--catalog-part' || arg === '--catalog-block') opts.catalog = true;
    else if (arg === '--partial-preview') opts.partial = true;
    else if (arg === '--follow-imports') opts.followImports = true;
    else if (arg === '--render') opts.render = true;
    else if (arg === '--settle-ms') {
      opts.settleMs = parseSettleMsValue(argv[++i]);
    } else if (arg.startsWith('--settle-ms=')) {
      opts.settleMs = parseSettleMsValue(arg.slice('--settle-ms='.length));
    } else if (arg === '--contact-sheet') {
      const val = argv[++i];
      if (!val || val.startsWith('-')) throw new Error('--contact-sheet requires a file path.');
      opts.contactSheet = val;
      opts.render = true;
    } else if (arg.startsWith('--contact-sheet=')) {
      opts.contactSheet = arg.slice('--contact-sheet='.length);
      if (!opts.contactSheet) throw new Error('--contact-sheet requires a file path.');
      opts.render = true;
    } else if (arg === '--slices-dir') {
      const val = argv[++i];
      if (!val || val.startsWith('-')) throw new Error('--slices-dir requires a directory path.');
      opts.slicesDir = val;
      opts.render = true;
    } else if (arg.startsWith('--slices-dir=')) {
      opts.slicesDir = arg.slice('--slices-dir='.length);
      if (!opts.slicesDir) throw new Error('--slices-dir requires a directory path.');
      opts.render = true;
    } else if (arg === '--motion-strip') {
      const val = argv[++i];
      if (!val || val.startsWith('-')) throw new Error('--motion-strip requires a file path.');
      opts.motionStrip = val;
      opts.render = true;
    } else if (arg.startsWith('--motion-strip=')) {
      opts.motionStrip = arg.slice('--motion-strip='.length);
      if (!opts.motionStrip) throw new Error('--motion-strip requires a file path.');
      opts.render = true;
    } else if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '--allow') addAllow(argv[++i]);
    else if (arg.startsWith('--allow=')) addAllow(arg.slice('--allow='.length));
    else if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg}`);
    else opts.files.push(arg);
  }
  return opts;
}

function summaryLine(status, fail, warn, files) {
  return `LANDING_HUMANIZER_CHECK_SUMMARY\t${status}\tfail=${fail}\twarn=${warn}\tfiles=${files}`;
}

export async function main(argv = process.argv.slice(2)) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    console.error(`${err.message}\n\n${USAGE}`);
    console.log(summaryLine('FAIL', 0, 0, 0));
    process.exitCode = 2;
    return;
  }
  if (opts.help) {
    console.log(USAGE);
    return;
  }
  if (!opts.files.length) {
    console.error(USAGE);
    console.log(summaryLine('FAIL', 0, 0, 0));
    process.exitCode = 2;
    return;
  }

  const targets = expandTargets(opts.files, { followImports: opts.followImports });
  const componentSourcesForCss = [];
  for (const entry of targets) {
    if (entry.kind === 'component' && existsSync(entry.target)) {
      try {
        componentSourcesForCss.push(readFileSync(entry.target, 'utf8'));
      } catch {
        // Handled in main loop
      }
    }
  }
  const blockquoteOnlyClasses = extractBlockquoteOnlyModuleClasses(componentSourcesForCss);

  const results = [];
  let readError = false;
  let renderMod = null;
  const allowList = [...opts.allow];
  const ORDER = { FAIL: 0, WARN: 1, WAIV: 2 };

  for (const entry of targets) {
    if (entry.kind === 'missing') {
      console.error(`Cannot read ${entry.target}: ENOENT: no such file or directory`);
      readError = true;
      continue;
    }

    if (entry.kind === 'url') {
      if (!opts.render) {
        console.error(`URL target ${entry.target} requires --render (or snapshot it first with snapshot-url.mjs).`);
        readError = true;
        continue;
      }
      renderMod ||= await import('./render-check.mjs');
      try {
        const rRes = await renderMod.renderCheck(entry.target, {
          contactSheet: opts.contactSheet,
          slicesDir: opts.slicesDir,
          motionStrip: opts.motionStrip,
          settleMs: opts.settleMs,
          allow: allowList.filter((id) => RENDER_RULE_IDS.includes(id)),
        });
        results.push({
          file: entry.target,
          kind: 'url',
          summary: summarize(rRes.findings),
          findings: rRes.findings,
          ...(opts.slicesDir ? { slices: rRes.slices } : {}),
        });
      } catch (err) {
        console.error(`Render check failed for ${entry.target}: ${err.message}`);
        readError = true;
      }
      continue;
    }

    let content;
    try {
      content = readFileSync(entry.target, 'utf8');
    } catch (err) {
      console.error(`Cannot read ${entry.target}: ${err.message}`);
      readError = true;
      continue;
    }

    if (entry.kind === 'component') {
      const list = checkComponent(content, { filePath: entry.target, partialPreview: opts.partial, allow: allowList });
      results.push({ file: entry.target, kind: 'component', summary: summarize(list), findings: list });
      continue;
    }

    if (entry.kind === 'stylesheet') {
      const list = checkStylesheet(content, {
        filePath: entry.target,
        allow: allowList,
        blockquoteOnlyClasses,
      });
      results.push({ file: entry.target, kind: 'stylesheet', summary: summarize(list), findings: list });
      continue;
    }

    // HTML target
    let list = checkHtml(content, {
      catalogPart: opts.catalog,
      partialPreview: opts.partial,
      allow: allowList,
    }).map((f) => ({ file: entry.target, ...f }));

    let renderedSlices = null;
    if (opts.render) {
      renderMod ||= await import('./render-check.mjs');
      try {
        const rRes = await renderMod.renderCheck(entry.target, {
          contactSheet: opts.contactSheet,
          slicesDir: opts.slicesDir,
          motionStrip: opts.motionStrip,
          settleMs: opts.settleMs,
          allow: allowList.filter((id) => RENDER_RULE_IDS.includes(id)),
        });
        renderedSlices = rRes.slices;
        list = [...list, ...rRes.findings.map((f) => ({ file: entry.target, ...f }))].sort(
          (a, b) => ORDER[a.severity] - ORDER[b.severity] || (a.line || 1) - (b.line || 1),
        );
      } catch (err) {
        console.error(`Render check failed for ${entry.target}: ${err.message}`);
        readError = true;
      }
    }

    results.push({
      file: entry.target,
      kind: 'html',
      summary: summarize(list),
      findings: list,
      ...(opts.slicesDir && renderedSlices ? { slices: renderedSlices } : {}),
    });
  }

  const fail = results.reduce((n, r) => n + r.summary.fail, 0);
  const warn = results.reduce((n, r) => n + r.summary.warn, 0);
  const waived = results.reduce((n, r) => n + r.summary.waived, 0);
  if (opts.json) {
    console.log(JSON.stringify({
      summary: {
        status: fail || readError ? 'FAIL' : 'PASS',
        fail,
        warn,
        waived,
        files: results.length,
        partialPreview: opts.partial,
        render: opts.render,
      },
      allow: allowList,
      files: results.map(({ kind, ...rest }) => rest),
    }, null, 2));
  } else {
    for (const r of results) {
      for (const f of r.findings) {
        const loc = r.kind === 'component' || r.kind === 'stylesheet' ? `${r.file}:${f.line}` : `line ${f.line}`;
        console.log(`${f.severity.padEnd(4)} ${f.rule} (${loc}): ${f.message}`);
        if (f.excerpt) console.log(`     ${f.excerpt}`);
      }
      const s = r.summary;
      console.log(`\n${r.file}\nFAIL ${s.fail} / WARN ${s.warn}${s.waived ? ` / WAIV ${s.waived}` : ''}`);
      if (opts.slicesDir && r.slices) {
        console.log(`RENDER_SLICES_DIR\t${resolve(opts.slicesDir)}\tcount=${r.slices.length}`);
      }
    }
  }
  const status = `${fail || readError ? 'FAIL' : 'PASS'}${opts.partial ? ' (partial-preview)' : ''}`;
  if (!opts.json) console.log(summaryLine(status, fail, warn, results.length));
  process.exitCode = readError ? 2 : fail > 0 ? 1 : 0;
}

const invokedPath = (() => {
  try { return process.argv[1] ? pathToFileURL(realpathSync(process.argv[1])).href : ''; } catch { return ''; }
})();
if (invokedPath === import.meta.url) await main();
