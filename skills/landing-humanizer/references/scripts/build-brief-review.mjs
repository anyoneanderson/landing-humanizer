#!/usr/bin/env node
// Build the review board HTML (<name>.review.html) from BRIEF.md, an optional PRODUCT.md and an
// optional visual digest (BRIEF.board.json).
//
// The Markdown files stay the source of truth. The page does not copy them: it shows a one-line
// pitch, short cards, before-and-after pairs, a story map and decision cards, and folds the full
// source text away. Token set names, part IDs and local absolute paths never reach the page, and
// from PRODUCT.md only the sections about the business, the readers, the evidence and the brand
// are read. One page follows the project through four steps: 01 plan, 02 story, 03 design choice
// (options A/B/C side by side as real HTML mocks) and 04 final check. The reviewer comments on
// each block and exports a change request or an approval (with the chosen option) as JSON and
// Markdown. The revision id is computed from the extracted data and the stage, so an approval
// counts only for the exact revision it was given to; --prev-review carries the earlier comments.
//
// Usage:
//   node build-brief-review.mjs --brief BRIEF.md [--product PRODUCT.md] [--digest BRIEF.board.json]
//        [--stage plan|design|final] [--option A:title[:intent]:preview-a.html]...
//        [--final-mock index.html] [--prev-review BRIEF.review.json|md] [--out BRIEF.review.html]
//        [--comparison-mode concept|design] [--plan-approved] [--selected-option A|B|C]
//        [--product-facts-only]
// --product-facts-only: in a renewal whose PRODUCT.md is out of date, read only its objective
// facts (business, readers, credentials, constraints) and drop its worldview, tagline, color and
// call-to-action policies. BRIEF.board.json may also carry `errata` (facts clarified after an
// approval) and `videoPlan` (or `design.videoPlan`, a 5-8 s production video cut note); neither
// changes planRev.
// Exit codes: 0 written, 2 wrong arguments or unreadable input.
// Node.js 18 or later; no npm packages.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const TEMPLATE_PATH = join(HERE, 'brief-review-template.html');
export const REVIEW_FORMAT = 'landing-humanizer/brief-review@2';
// ---------------------------------------------------------------------------
// Text cleaning
// ---------------------------------------------------------------------------

// Absolute local paths. Only the last path segment survives, and nothing at all when the match
// would expose a user directory name (/Users/alice, C:\Users\alice).
const ABS_PATH_RE = /(?:file:\/\/|(?<![\w.:/~\\]))(?:\/(?:Users|home|private|tmp|var|root|Volumes|mnt|opt|srv)\/[\w.\-/@%+~]*|[A-Za-z]:\\[\w.\-\\@%+~]*|~\/[\w.\-/@%+~]*)/g;
const USER_ROOTS = new Set(['users', 'home']);

export function sanitizePaths(value) {
  return String(value ?? '').replace(ABS_PATH_RE, (match) => {
    const body = match.replace(/^file:\/\//, '');
    if (/[\\/]$/.test(body)) return '';
    const parts = body.split(/[\\/]/).filter(Boolean).filter((p) => !/^[A-Za-z]:$/.test(p));
    const minimum = USER_ROOTS.has((parts[0] || '').toLowerCase()) ? 3 : 2;
    return parts.length >= minimum ? parts[parts.length - 1] : '';
  });
}

// Internal references that must not reach a page shared with the client.
const INTERNAL_REF_RE = /(?:\b(?:Issue|issue|PR|Pull Request)\s*#\s*\d+|(?<![\w&#])#\d{2,}\b|(?<![\w/])\.(?:agents|claude|codex|gemini|git|github|cursor)\/[\w.\-/@]*)/g;

// Drop every sentence that carries an internal reference, so no half sentence such as
// "see  for details" is left behind; other sentences stay as written.
const INTERNAL_TEST_RE = new RegExp(INTERNAL_REF_RE.source);
export function stripInternalRefs(value) {
  return String(value ?? '')
    .split(/(?<=[。．！？!?])/)
    .filter((sentence) => !INTERNAL_TEST_RE.test(sentence))
    .join('')
    .replace(INTERNAL_REF_RE, '')
    .replace(/[（(]\s*[、,;；]?\s*[)）]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

const IMAGE_MD_RE = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const IMAGE_PATH_RE = /(?:^|[\s(（「:：`'"\[])((?:\.{1,2}\/)?[\w\-./]+\.(?:png|jpe?g|webp|gif|avif))(?=$|[\s)）」、。,`'"\]])/gi;

function cleanInline(value) {
  return sanitizePaths(value)
    .replace(IMAGE_MD_RE, '')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '$1 ($2)')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

// ---------------------------------------------------------------------------
// Markers: [確定] / [Confirmed], [補完案] / [Proposed], [仮置き...] / [Synthetic...],
// [要確認...] / [未決...] / [Open...]
// ---------------------------------------------------------------------------

const TAG_RE = /\[(確定|Confirmed|補完案|Proposed|仮置き|Synthetic|要確認|未決|Open|To confirm)(?:\s*[:：]\s*([^\]]*))?\]/gi;
const KIND_OF = {
  確定: 'confirmed', confirmed: 'confirmed',
  補完案: 'proposed', proposed: 'proposed',
  仮置き: 'synthetic', synthetic: 'synthetic',
  要確認: 'open', 未決: 'open', open: 'open', 'to confirm': 'open',
};
const kindOf = (word) => KIND_OF[word] || KIND_OF[String(word).toLowerCase()] || 'none';
const OPEN_LABEL_RE = /^(要確認|未決|To confirm|Open)$/i;
const SOURCE_RE = /[（(]\s*(?:出典|根拠|Source|source)\s*[:：]\s*([^）)]+)[）)]/;

// Split one value into marker segments. A value that starts with a marker and holds several is
// split at each marker; any other value keeps one segment with the first marker as its kind.
function segmentsOf(value) {
  const text = String(value ?? '');
  const tags = [...text.matchAll(TAG_RE)];
  if (tags.length > 1 && tags[0].index === 0) {
    return tags.map((tag, i) => ({
      tag,
      body: text.slice(tag.index, i + 1 < tags.length ? tags[i + 1].index : text.length),
    })).map(({ tag, body }) => describeSegment(body, [tag]));
  }
  return [describeSegment(text, tags)];
}

function describeSegment(body, tags) {
  const first = tags[0];
  const kind = first ? kindOf(first[1]) : 'none';
  let note = first && first[2] ? cleanInline(first[2]) : '';
  let text = body.replace(TAG_RE, ' ');
  let source = '';
  const src = SOURCE_RE.exec(text);
  if (src) {
    source = cleanInline(src[1]);
    text = text.replace(SOURCE_RE, ' ');
  }
  if (!source && kind === 'confirmed' && note) {
    source = note;
    note = '';
  }
  return {
    kind,
    kinds: [...new Set(tags.map((t) => kindOf(t[1])))],
    note,
    source,
    text: cleanInline(text).replace(/^[、,。:：\s]+/, ''),
  };
}

// ---------------------------------------------------------------------------
// Markdown structure
// ---------------------------------------------------------------------------

function splitMarkdown(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n');
  let title = '';
  const preamble = [];
  const sections = [];
  let current = null;
  let fence = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    const target = current ? current.lines : preamble;
    if (fence) { target.push(line); continue; }
    let m;
    if (!title && !current && (m = /^#\s+(.+?)\s*#*\s*$/.exec(line))) { title = m[1]; continue; }
    if ((m = /^##\s+(.+?)\s*#*\s*$/.exec(line))) {
      current = { heading: m[1], lines: [] };
      sections.push(current);
      continue;
    }
    target.push(line);
  }
  return { title, preamble, sections };
}

// List items ("- label: text", "- label | text", "- [確定] text") and plain lines, with indented
// sub-items kept as children.
function parseItems(lines) {
  const raw = [];
  let current = null;
  for (const line of lines) {
    if (/^\s*$/.test(line)) { current = null; continue; }
    if (/^\s*\|/.test(line) || /^#{3,}\s/.test(line)) { current = null; continue; }
    const m = /^(\s*)(?:[-*+]|\d+[.)])\s+(.*)$/.exec(line);
    if (m) {
      const indent = m[1].replace(/\t/g, '  ').length;
      if (indent >= 2 && current) { current.children.push(m[2]); continue; }
      current = { line: m[2], children: [] };
      raw.push(current);
      continue;
    }
    if (current && /^\s{2,}\S/.test(line)) { current.line += ` ${line.trim()}`; continue; }
    current = { line: line.trim(), children: [] };
    raw.push(current);
  }
  return raw.map(({ line, children }) => toItem(line, children));
}

const SYNTH_LABEL_TAG_RE = /^`?\[(?:仮置き|Synthetic)[^\]]*\]`?\s*(?:の一覧|(?:items?|entries|list)(?![A-Za-z]))/i;
// A value under the synthetic-items label that says no invented figure is made is not a synthetic entry.
const NO_SYNTH_RE = /^(?:なし|無し|特になし|該当なし|ありません|ない|None|N\/A|Nothing)(?:[。.、,\s]|$)|作らない|作成しない|使わない|置かない|No invented|no (?:synthetic|invented|made-up)|none (?:invented|planned)/i;

function toItem(line, children = []) {
  let label = '';
  let body = line.trim();
  let m;
  // An older template line "[仮置き] の一覧...:" / "[Synthetic] items...:" starts with the marker word as
  // part of its label, not as a value marker. No \b after Japanese: \b only sees ASCII word characters.
  const startsWithValueTag = /^`?\[/.test(body) && !SYNTH_LABEL_TAG_RE.test(body);
  if (!startsWithValueTag) {
    if ((m = /^([^|｜[\]]{1,60}?)\s*[|｜]\s*(.*)$/.exec(body))) {
      label = m[1];
      body = m[2];
    } else if ((m = /^([^:：]{1,160}?|[^:：]{161,240}?[)）])\s*(?::(?=\s|$)|：)\s*(.*)$/.exec(body)) && !/https?$/i.test(m[1])) {
      // A template label may run past 160 chars when it ends with its bracketed writing guide.
      label = m[1];
      body = m[2];
    }
  }
  label = cleanInline(label).replace(/\s+/g, ' ');
  const synthLabel = /(?:仮置き|Synthetic)/i.test(label);
  // The old template label carries the marker word in brackets; the card shows the words alone.
  if (SYNTH_LABEL_TAG_RE.test(label)) label = label.replace(TAG_RE, (m, w) => w).replace(/`/g, '').replace(/(仮置き)\s+(?=の)/, '$1').trim();
  const segments = segmentsOf(body);
  const kids = children.map((c) => toItem(c));
  const first = segments[0];
  let kind = first.kind;
  if (kind === 'none' && OPEN_LABEL_RE.test(label) && first.text) kind = 'open';
  if (kind === 'none' && synthLabel && first.text && !NO_SYNTH_RE.test(first.text)) {
    kind = 'synthetic';
    first.kind = 'synthetic';
    first.kinds = ['synthetic'];
  }
  return {
    label,
    text: segments.map((s) => s.text).filter(Boolean).join('\n'),
    kind,
    kinds: [...new Set(segments.flatMap((s) => s.kinds))],
    note: first.note,
    source: first.source,
    segments,
    children: kids,
    images: collectImages(`${line}\n${children.join('\n')}`),
  };
}

function collectImages(value) {
  const found = [];
  for (const m of String(value).matchAll(IMAGE_MD_RE)) found.push({ alt: m[1], path: m[2] });
  for (const m of String(value).matchAll(IMAGE_PATH_RE)) found.push({ alt: '', path: m[1] });
  return found.filter((f) => !/^[a-z]+:/i.test(f.path) && !isAbsolute(f.path) && !f.path.startsWith('~'));
}

const findItem = (items, re) => items.find((it) => re.test(it.label)) || null;

// ---------------------------------------------------------------------------
// Section classification
// ---------------------------------------------------------------------------

const SECTION_KEYS = [
  [1, /読み手|流入|Reader|arrival/i],
  [2, /強み|対価|ためらい|Strength|pays for|hesitation/i],
  [3, /事実|証拠|公開|Facts|evidence|disclosure/i],
  [4, /世界観|参考|対立軸|ブランド|認知|話し方|Atmosphere|benchmark|axes|Brand/i],
  [5, /納得|章立て|章|Conviction|section script|chapters?/i],
  [6, /未決|食い違い|Open items|conflicts?/i],
];
const LEGACY_CHAPTER_LABEL_RE = /^(読者の疑問|見出し案|意図|見せ方|Reader question|Draft heading|Intent|Presentation)$/i;

function classify(section) {
  const items = parseItems(section.lines);
  if (items.filter((it) => LEGACY_CHAPTER_LABEL_RE.test(it.label)).length >= 2) return { kind: 'chapter', items };
  const num = /^(\d)\.\s/.exec(section.heading);
  if (num && +num[1] >= 1 && +num[1] <= 6) return { kind: +num[1], items };
  for (const [n, re] of SECTION_KEYS) if (re.test(section.heading)) return { kind: n, items };
  return { kind: 0, items };
}

const headingText = (heading) => cleanInline(heading.replace(/^\d+\.?\s*/, ''));

// ---------------------------------------------------------------------------
// Section 5: site flow, reader story and the chapter table
// ---------------------------------------------------------------------------

const ARROW_SPLIT = /\s*(?:→|->|⇒|➡)\s*/;
const ARROW_TEST = /→|->|⇒|➡/;
const FLOW_HEAD_RE = /サイト全体|導線|Site role|flow/i;
const STORY_HEAD_RE = /心理|ストーリー|story|psychology/i;

function parseScriptSection(lines) {
  const blocks = [{ heading: '', lines: [] }];
  for (const line of lines) {
    const m = /^###\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) blocks.push({ heading: m[1], lines: [] });
    else blocks[blocks.length - 1].lines.push(line);
  }
  const flowItems = [];
  const storyLines = [];
  const tableLines = [];
  const notes = [];
  for (const block of blocks) {
    const kind = FLOW_HEAD_RE.test(block.heading) ? 'flow' : STORY_HEAD_RE.test(block.heading) ? 'story' : 'other';
    for (const line of block.lines) if (/^\s*\|/.test(line)) tableLines.push(line);
    const rest = block.lines.filter((l) => !/^\s*\|/.test(l));
    if (kind === 'flow') { flowItems.push(...flatten(parseItems(rest))); continue; }
    if (kind === 'story') { storyLines.push(...rest); continue; }
    for (const item of parseItems(rest)) {
      if (/サイト全体の役割と導線|Site role and flow/i.test(item.label)) flowItems.push(...flatten([item]));
      else if (/ページの心理の流れ|Reader psychology/i.test(item.label)) storyLines.push(item.text, ...item.children.map((c) => c.text));
      else notes.push(item);
    }
  }
  return { flowItems, storyLines, tableLines, notes };
}

const flatten = (items) => items.flatMap((it) => [it, ...flatten(it.children)]);

const stripFieldLabel = (value) => value.replace(/^(役割|流入|次の行き先|次|Role|Arrival|Next)\s*[:：]?\s*/i, '').trim();

// Guide lines of the template itself ("複数ページのときだけ…") are not pages.
const TEMPLATE_GUIDE_RE = /複数ページ|several pages|multi-page/i;

function parseFlow(items) {
  const chains = [];
  const pages = [];
  for (const item of items) {
    const body = item.text;
    if (body && ARROW_TEST.test(body)) {
      chains.push(body.split(ARROW_SPLIT).map((s) => s.trim()).filter(Boolean));
      continue;
    }
    if (!item.text || !item.label || TEMPLATE_GUIDE_RE.test(item.label)) continue;
    const fields = item.text.split(/\s*／\s*|\s+\/\s+/).map((s) => s.trim()).filter(Boolean);
    pages.push({
      name: item.label,
      role: stripFieldLabel(fields[0] || ''),
      inflow: stripFieldLabel(fields[1] || ''),
      next: stripFieldLabel(fields[2] || ''),
      kind: item.kind,
    });
  }
  return { chains, pages };
}

function splitRow(line) {
  let s = line.trim();
  if (!s.startsWith('|')) return [];
  s = s.replace(/^\|/, '').replace(/\|\s*$/, '');
  return s.split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, '|').trim());
}

const CONTENT_FIELD = {
  主訴求: 'primary', 'primary point': 'primary',
  補足: 'support', support: 'support',
  見出し仮案: 'draftHeading', 'draft heading': 'draftHeading',
  固定文言: 'fixedWording', 'fixed wording': 'fixedWording',
  要確認: 'toConfirm', 'to confirm': 'toConfirm',
  言葉の役割: 'copyRole', 'copy role': 'copyRole',
};
const CONTENT_LABEL_RE = /(?<![[［])(主訴求|補足|見出し仮案|固定文言|要確認|言葉の役割|Primary point|Support|Draft heading|Fixed wording|To confirm|Copy role)\s*(?:[:：]|は[、，,])\s*/gi;
// The copy role of a chapter, written in the fifth column (or the fourth): no tagline, navigation heading or persuasive heading.
const COPY_ROLE_RE = /(?:言葉の役割|Copy role)\s*[:：]\s*([^、,。\n|]+)/i;

function parseContentCell(cell) {
  const value = String(cell ?? '').replace(/<br\s*\/?>/gi, '\n');
  const fields = {};
  const matches = [...value.matchAll(CONTENT_LABEL_RE)];
  const push = (field, text) => {
    const trimmed = text.trim().replace(/^[、,。]\s*/, '');
    if (!trimmed) return;
    (fields[field] ||= []).push(trimmed);
  };
  if (!matches.length) push('plain', value);
  else {
    push('plain', value.slice(0, matches[0].index));
    matches.forEach((m, i) => {
      const field = CONTENT_FIELD[m[1]] || CONTENT_FIELD[m[1].toLowerCase()];
      push(field, value.slice(m.index + m[0].length, i + 1 < matches.length ? matches[i + 1].index : value.length));
    });
  }
  const out = {};
  for (const [field, parts] of Object.entries(fields)) {
    const segs = parts.flatMap((p) => segmentsOf(p));
    out[field] = {
      text: segs.map((s) => s.text).filter(Boolean).join('\n'),
      kinds: [...new Set(segs.flatMap((s) => s.kinds))],
      notes: segs.map((s) => s.note).filter(Boolean),
    };
  }
  return out;
}


function parseChapterTable(tableLines) {
  const rows = tableLines.map(splitRow).filter((r) => r.length);
  if (!rows.length) return [];
  const header = rows[0];
  const col = (re, fallback) => {
    const i = header.findIndex((h) => re.test(h));
    return i >= 0 ? i : fallback;
  };
  const iRole = col(/役割|^Role|Role of/i, 1);
  const iQuestion = col(/疑問|ためらい|Question|hesitation/i, 2);
  const iContent = col(/中身|コピー|核|Content|copy/i, 3);
  const iPresentation = col(/見せ方|パーツ|枠|Presentation|part|frame/i, 4);
  const body = rows.slice(1).filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c)));
  return body
    .filter((r) => r.some((c, i) => i !== 0 && c.trim()))
    .map((r) => ({
      role: cleanInline(r[iRole] || ''),
      question: cleanInline(r[iQuestion] || ''),
      contentCell: r[iContent] || '',
      presentation: r[iPresentation] || '',
    }));
}

// Older script form: one "## 01 <role>" heading per chapter with "- label | text" lines.
function legacyChapter(section, items) {
  const take = (re) => items.filter((it) => re.test(it.label)).map((it) => it.text).filter(Boolean);
  const listOf = (re) => items.filter((it) => re.test(it.label)).map((it) => ({ label: it.label, text: it.text }));
  const pairs = listOf(/^(比較|Compare)$/i);
  const contentCell = [
    ...take(/^(意図|Intent)$/i).map((t) => `主訴求: ${t}`),
    ...take(/^(見出し案|Draft heading)$/i).map((t) => `見出し仮案: ${t}`),
    ...take(/^(固定文言|Fixed wording)$/i).map((t) => `固定文言: ${t}`),
    ...take(/^(要確認|To confirm)$/i).map((t) => `要確認: ${t}`),
  ].join('\n');
  return {
    role: headingText(section.heading),
    question: take(/^(読者の疑問|Reader question)$/i).join('\n'),
    contentCell,
    presentation: take(/^(見せ方|Presentation)$/i).join('\n'),
    compare: pairs.map((p) => {
      const [before, after] = p.text.split(ARROW_SPLIT);
      return { before: (before || '').trim(), after: (after || '').trim() };
    }).filter((p) => p.before && p.after),
  };
}

// ---------------------------------------------------------------------------
// PRODUCT.md: keep only the sections a planning review needs
// ---------------------------------------------------------------------------

const PRODUCT_KEEP = [
  ['readers', /Users|Audience|Customers?|読み手|発注者|顧客|利用者|求めていること/i],
  ['purpose', /Product Purpose|Purpose|目的|事業の概要/i],
  ['positioning', /Positioning|立ち位置|強み|Strengths?/i],
  ['proof', /Conversion|proof|証拠|どこまで言えるか|言える範囲|根拠|Evidence/i],
  ['brand', /Brand Personality|Brand|ブランド|話し方|Voice/i],
  ['anti', /Anti-references|避けたい|Avoid/i],
  ['principles', /Design Principles|原則|Principles/i],
];
const PRODUCT_DROP_RE = /非公開|内部|社外秘|機密|Internal|Private|Confidential|メモ|Notes?\b|TODO|Issues?\b|運用|進行|Backlog|Roadmap/i;
const PRODUCT_LINE_DROP_RE = /非公開|社外秘|機密|confidential|do not share|internal only/i;

// In PRODUCT.md a sentence that points at a local file is a working note, not a premise.
const ABS_TEST_RE = new RegExp(ABS_PATH_RE.source);
const dropPathSentences = (line) => String(line)
  .split(/(?<=[。．！？!?])/)
  .filter((sentence) => !ABS_TEST_RE.test(sentence))
  .join('');

const PRODUCT_JA_TITLES = {
  readers: '想定する読み手',
  purpose: '事業・ページの目的',
  positioning: '立ち位置・強み',
  proof: '導線と証拠の前提',
  brand: 'ブランドの姿勢',
  anti: '避ける表現',
  principles: '設計原則',
};

// --product-facts-only: sections and lines that set a policy (worldview, tagline, colors, calls to
// action, voice, design principles) give way to the renewal request; facts stay.
const PRODUCT_POLICY_KEYS = new Set(['brand', 'anti', 'principles']);
const PRODUCT_POLICY_HEADING_RE = /世界観|キャッチ|タグライン|スローガン|コピー|配色|カラー|色彩|基調色|差し色|CTA|行動喚起|トーン|話し方|デザイン|ビジュアル|Worldview|Tagline|Slogan|Catch\s*phrase|Copy|Colou?rs?|Palette|Calls? to action|Tone|Voice|Design|Visual/i;
const PRODUCT_POLICY_ITEM_RE = /^\s*(?:[-*+]\s*)?(?:\*\*)?(?:世界観|キャッチ(?:コピー)?|タグライン|スローガン|メインコピー|配色|色|カラー|基調色|差し色|CTA|主導線|ボタン(?:の)?文言|行動喚起|トーン|話し方|Worldview|Tagline|Slogan|Catch\s*phrase|Colou?rs?|Palette|Accent|Calls? to action|Primary action|Tone|Voice)(?![A-Za-z])/i;
const isPolicyItem = (it) => PRODUCT_POLICY_ITEM_RE.test(it.label || '') || PRODUCT_POLICY_ITEM_RE.test(it.text || '');

export function extractProduct(productText, lang = 'ja', { factsOnly = false } = {}) {
  if (!productText || !String(productText).trim()) return null;
  const { title, preamble, sections } = splitMarkdown(productText);
  const clean = (line) => stripInternalRefs(cleanInline(dropPathSentences(line)));
  const intro = preamble
    .map((l) => l.trim())
    .filter((l) => l && !/^#/.test(l) && !PRODUCT_LINE_DROP_RE.test(l))
    .filter((l) => !factsOnly || !PRODUCT_POLICY_ITEM_RE.test(l))
    .map(clean)
    .filter(Boolean)
    .slice(0, 4);
  const kept = [];
  for (const section of sections) {
    if (PRODUCT_DROP_RE.test(section.heading)) continue;
    const match = PRODUCT_KEEP.find(([, re]) => re.test(section.heading));
    if (!match) continue;
    if (factsOnly && (PRODUCT_POLICY_KEYS.has(match[0]) || PRODUCT_POLICY_HEADING_RE.test(section.heading))) continue;
    const items = parseItems(section.lines.filter((l) => !PRODUCT_LINE_DROP_RE.test(l)).map(dropPathSentences))
      .map((it) => ({
        label: stripInternalRefs(it.label),
        text: stripInternalRefs(it.text),
        kind: it.kind,
        children: it.children.map((c) => stripInternalRefs(c.text)).filter(Boolean),
      }))
      .filter((it) => it.text || it.label)
      .filter((it) => !factsOnly || !isPolicyItem(it));
    const rawHeading = clean(section.heading);
    const localizedTitle = lang === 'ja' && !/[ぁ-んァ-ヶ一-龠]/.test(rawHeading)
      ? (PRODUCT_JA_TITLES[match[0]] || rawHeading)
      : rawHeading;
    if (items.length) kept.push({ key: match[0], title: localizedTitle, items });
  }
  return { title: clean(title), intro, sections: kept, ...(factsOnly ? { factsOnly: true } : {}) };
}

// ---------------------------------------------------------------------------
// Internal identifiers: token set names and part IDs never reach the reviewer
// ---------------------------------------------------------------------------

const TOKEN_WORDS = {
  'jp-saas-crisp': ['白地に鮮やかな青の明快な基調', 'crisp white with vivid blue'],
  'linear-obsidian': ['黒に近い濃色と細い罫線の精密な基調', 'near-black dark with fine hairlines'],
  'stripe-slate': ['青みの白に藍色を差す端正な基調', 'cool slate white with indigo'],
  'editorial-mincho': ['温かい紙色と明朝見出しの編集的な基調', 'warm paper with serif display type'],
  'sanu-earth': ['生成りの地に土の赤を差す自然な基調', 'linen and terracotta, natural and warm'],
  'corporate-navy': ['ネイビー×白の誠実な基調', 'navy and white, steady and formal'],
  'recruit-vivid': ['大きな見出しと澄んだ青の勢いある基調', 'large display type with clear blue'],
  'clinic-gentle': ['ミントがかった白と穏やかな緑のやさしい基調', 'mint white with calm green'],
  'architect-mono': ['モノクロの格子に赤を一点差す基調', 'monochrome grid with one signal red'],
  'emerald-cloud': ['深い緑の濃色にエメラルドを差す基調', 'deep pine dark with emerald'],
};
const PART_WORDS = {
  H: ['ヒーローの構図', 'hero layout'],
  V: ['写真の見せ方', 'photo spread'],
  T: ['文字組で見せる場面', 'type-led scene'],
  U: ['製品と実績の見せ方', 'product and proof display'],
  S: ['日程・人・一覧の見せ方', 'schedule, people or list layout'],
  C: ['申し込みとページの枠', 'sign-up or page frame'],
  A: ['特徴的な導線', 'distinctive call to action'],
  M: ['印の見せ方', 'mark'],
  X: ['画面演出の仕掛け', 'screen choreography'],
};
const VIDEO_WORDS = ['映像演出の型', 'film shot style'];
const TOKEN_ID_SRC = Object.keys(TOKEN_WORDS).map((k) => k.replace(/-/g, '\\-')).join('|');
const TOKEN_ID_RE = new RegExp(`#?\\b(${TOKEN_ID_SRC})(?:\\.css)?\\b`, 'g');
const VIDEO_STYLE_ID_RE = /\b(?:V-S\d{2}|S1[0-4])\b(?:\s*(?:の)?型|\s+styles?\b)?/gi;
const VIDEO_PLAN_S_RE = /\bS\d{2}\b(?:\s*(?:の)?型|\s+styles?\b)?/g;
const PART_ONE_SRC = '\\b(?:V-)?[HVTUSCAMX]\\d{2}\\b';
const PART_ID_RE = new RegExp('\\b[HVTUSCAMX]\\d{2}\\b', 'g');
const ID_LIST_SRC = `(?:${PART_ONE_SRC}|#?\\b(?:${TOKEN_ID_SRC})(?:\\.css)?\\b|Custom|data-part|トークン|Tokens?)`;
// "(H08)", "（V03、U02）", "(tokens: corporate-navy)": the whole bracket goes.
const ID_PAREN_RE = new RegExp(`\\s*[（(]\\s*${ID_LIST_SRC}(?:\\s*(?:[:：、,／/・]|または|or|and|と)\\s*${ID_LIST_SRC})*\\s*[)）]`, 'g');
const ID_LABEL_RE = /(?:^|(?<=[\s、,。]))(?:トークン|Tokens?|data-part)\s*[:：]\s*/g;

export function sanitizeInternal(value, lang = 'ja', { video = false } = {}) {
  const li = lang === 'ja' ? 0 : 1;
  let s = String(value ?? '');
  if (!s) return s;
  s = s.replace(ID_PAREN_RE, '');
  s = s.replace(ID_LABEL_RE, '');
  s = s.replace(TOKEN_ID_RE, (_, id) => TOKEN_WORDS[id][li]);
  s = s.replace(VIDEO_STYLE_ID_RE, () => VIDEO_WORDS[li]);
  if (video) s = s.replace(VIDEO_PLAN_S_RE, () => VIDEO_WORDS[li]);
  s = s.replace(PART_ID_RE, (id) => PART_WORDS[id[0]][li]);
  // "ヒーローの構図 または ヒーローの構図" after the replacement reads as one choice.
  for (const word of [...Object.values(PART_WORDS), VIDEO_WORDS].map((w) => w[li])) {
    const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    s = s.replace(new RegExp(`${esc}(?:\\s*(?:または|or|、|,|／|/|と)\\s*${esc})+`, 'g'), word);
  }
  return s.replace(/\bCustom\b[、,]?\s*/g, '').replace(/[ \t]{2,}/g, ' ').replace(/^[、,\s]+|[、,\s]+$/g, '').trim();
}

// Deep copy with every string passed through sanitizeInternal and sanitizePaths, except the keys
// that hold identifiers, revision ids or relative file references.
const KEEP_KEYS = new Set(['id', 'targetId', 'src', 'storyboardSrc', 'href', 'image', 'url', 'rev', 'planRev', 'format', 'slug', 'stage', 'status', 'statusKind', 'kind', 'kinds', 'mode', 'decision', 'selectedOption', 'reviewedAt', 'at', 'matchedBy', 'source']);
function scrubDeep(value, lang, key = '', inVideo = false) {
  const video = inVideo || key === 'videoPlan';
  if (typeof value === 'string') return KEEP_KEYS.has(key) ? value : sanitizeInternal(sanitizePaths(value), lang, { video });
  if (Array.isArray(value)) return value.map((v) => scrubDeep(v, lang, key === 'kinds' ? 'kinds' : '', video));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = scrubDeep(v, lang, k, video);
    return out;
  }
  return value;
}

// ---------------------------------------------------------------------------
// Summaries: the card shows one sentence or a short phrase; the full text folds away
// ---------------------------------------------------------------------------

export function summarize(value, lang = 'ja', max = lang === 'ja' ? 80 : 140) {
  const text = String(value ?? '').replace(/\s*\n+\s*/g, lang === 'ja' ? '' : ' ').trim();
  if (!text) return '';
  const first = (lang === 'ja' ? text.split(/(?<=[。！？])/)[0] : text.split(/(?<=[.!?])\s/)[0]).trim();
  const candidate = first.length <= max ? first : first;
  if (candidate.length <= max) return candidate.replace(/[。.]$/, '');
  const cut = candidate.slice(0, max - 1);
  const stops = lang === 'ja' ? ['、', '，', '・', '／', ' '] : [', ', '; ', ' '];
  let at = -1;
  for (const stop of stops) at = Math.max(at, cut.lastIndexOf(stop));
  const body = at >= Math.floor(max * 0.55) ? cut.slice(0, at) : cut;
  return `${body.replace(/[、,;\s]+$/, '')}…`;
}

// { text, raw, kinds }: raw stays only when the card text is shorter than the source.
function card(value, lang, extra = {}) {
  if (!value) return null;
  const rawText = typeof value === 'string' ? value : value.text || '';
  if (!rawText.trim()) return null;
  const kinds = typeof value === 'string' ? [] : (value.kinds && value.kinds.length ? value.kinds : [value.kind]).filter((k) => k && k !== 'none');
  const text = summarize(rawText, lang);
  const raw = [rawText.trim(), value.source ? `(${lang === 'ja' ? '出典' : 'Source'}: ${value.source})` : '', value.note || ''].filter(Boolean).join('\n');
  return { text, raw: raw !== text ? raw : '', kinds, ...extra };
}

// ---------------------------------------------------------------------------
// Previous review (JSON, or the Markdown this page exports)
// ---------------------------------------------------------------------------

const normDecision = (value) => {
  const v = String(value ?? '').toLowerCase();
  if (/^approved$|承認|採用/.test(v)) return 'approved';
  if (/changes?_requested|修正依頼|changes requested|再提案/.test(v)) return 'changes_requested';
  return '';
};
const REV_RE = /^rev-[0-9a-f]{8}$/;
const STAGES = ['plan', 'design', 'final'];
const shortText = (value, n) => sanitizePaths(String(value ?? '')).slice(0, n);

const OPTION_CHOICE_RE = /^[A-Za-z](?:\+[A-Za-z])*$/;
function normalizeReview(obj) {
  if (!obj || typeof obj !== 'object') return null;
  const comments = Array.isArray(obj.comments) ? obj.comments : [];
  const approval = (a) => (a && REV_RE.test(a.planRev) ? { rev: REV_RE.test(a.rev) ? a.rev : '', planRev: a.planRev, at: shortText(a.at, 40) } : null);
  const choice = (c) => (c && OPTION_CHOICE_RE.test(c.option || '') ? { option: c.option.toUpperCase(), keepElements: shortText(c.keepElements, 4000), at: shortText(c.at, 40), rev: REV_RE.test(c.rev) ? c.rev : '' } : null);
  const option = String(obj.selectedOption ?? '').trim();
  return {
    rev: REV_RE.test(obj.rev) ? obj.rev : '',
    planRev: REV_RE.test(obj.planRev) ? obj.planRev : '',
    stage: STAGES.includes(obj.stage) ? obj.stage : '',
    decision: normDecision(obj.decision),
    reviewedAt: typeof obj.reviewedAt === 'string' ? obj.reviewedAt.slice(0, 40) : '',
    overallNote: shortText(obj.overallNote || '', 8000),
    selectedOption: OPTION_CHOICE_RE.test(option) ? option.toUpperCase() : /^none$/i.test(option) ? 'none' : '',
    keepElements: shortText(obj.keepElements || '', 4000),
    decisionChoices: (Array.isArray(obj.decisionChoices) ? obj.decisionChoices : [])
      .filter((c) => c && c.id && c.choice)
      .map((c) => ({ id: String(c.id).replace(/[^\w-]/g, '').slice(0, 64), topic: shortText(c.topic || '', 300), choice: shortText(c.choice, 1000) })),
    planApproval: approval(obj.planApproval),
    designChoice: choice(obj.designChoice),
    comments: comments
      .filter((c) => c && typeof c.comment === 'string' && c.comment.trim())
      .map((c) => ({
        targetId: String(c.targetId || '').replace(/[^\w-]/g, '').slice(0, 64),
        sectionTitle: shortText(c.sectionTitle || '', 200),
        comment: shortText(c.comment, 8000),
      })),
  };
}

export function parsePrevReview(text) {
  const value = String(text ?? '').trim();
  if (!value) return null;
  const attempts = [
    () => (value.startsWith('{') ? JSON.parse(value) : null),
    () => {
      const m = /<!--\s*brief-review-data\s*([\s\S]*?)-->/.exec(value);
      return m ? JSON.parse(m[1]) : null;
    },
    () => {
      const m = /```json\s*([\s\S]*?)```/.exec(value);
      return m ? JSON.parse(m[1]) : null;
    },
  ];
  for (const attempt of attempts) {
    try {
      const obj = attempt();
      if (obj) return normalizeReview(obj);
    } catch { /* try the next form */ }
  }
  // Readable Markdown without the data comment.
  const rev = (/\b(rev-[0-9a-f]{8})\b/.exec(value) || [])[1] || '';
  const decision = normDecision((/(?:decision|判定)\s*[:：]\s*([^\n]+)/i.exec(value) || [])[1] || '');
  const stage = ((/(?:stage|段階)\s*[:：][^\n]*?\b(plan|design|final)\b/i.exec(value) || [])[1] || '').toLowerCase();
  const selectedOption = ((/(?:selectedOption|採用案|Selected option)\s*[:：]\s*([A-Za-z]|none)\b/i.exec(value) || [])[1] || '');
  const comments = [];
  const re = /^###\s+(.+?)\s*[（(]`?([\w-]+)`?[)）]\s*$/gm;
  const heads = [...value.matchAll(re)];
  heads.forEach((m, i) => {
    const end = i + 1 < heads.length ? heads[i + 1].index : value.length;
    const body = value.slice(m.index + m[0].length, end).split(/\n(?=##\s|<!--)/)[0].trim();
    if (body) comments.push({ targetId: m[2], sectionTitle: m[1], comment: body });
  });
  return normalizeReview({ rev, decision, stage, selectedOption, comments });
}

// ---------------------------------------------------------------------------
// Digest (BRIEF.board.json) and design options
// ---------------------------------------------------------------------------

export function parseDigest(text) {
  const value = String(text ?? '').trim();
  if (!value) return null;
  const obj = JSON.parse(value);
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('the digest must be a JSON object');
  return obj;
}

// "A:タイトル:狙い:preview-a.html" or "A:タイトル:preview-a.html".
export function parseOptionArg(value) {
  const parts = String(value ?? '').split(':');
  if (parts.length < 3) throw new Error(`--option needs id:title[:intent]:file, got "${value}"`);
  const id = parts.shift().trim().toUpperCase();
  const src = parts.pop().trim();
  if (!/^[A-Z]$/.test(id)) throw new Error(`--option id must be one letter, got "${id}"`);
  const [title, ...intent] = parts;
  return { id, title: title.trim(), intent: intent.join(':').trim(), src };
}

const asList = (value) => (Array.isArray(value) ? value : value ? [value] : []);
const str = (value) => (typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '');

// Real paths on both sides, so /var and /private/var (or another symlink) give a clean relative link.
const real = (p) => {
  try { return realpathSync(p); } catch { return existsSync(dirname(p)) && dirname(p) !== p ? join(real(dirname(p)), basename(p)) : p; }
};

function fileRef(src, baseDir, outDir) {
  const s = str(src);
  if (!s || /^(?:https?|data|javascript):/i.test(s)) return /^https?:/i.test(s) ? { src: s, exists: true } : null;
  const abs = real(resolve(baseDir, s.replace(/^file:\/\//, '')));
  const rel = relative(outDir, abs).split(sep).join('/') || basename(abs);
  return { src: rel, exists: existsSync(abs) };
}

// A mock path is tried against each base in order (the working directory or the digest folder first,
// then the board's folder, then the brief's folder); the first base where the file exists wins. When
// none has it, the first base is kept and a warning names the missing file.
function locateRef(src, bases, outDir, warnings, what) {
  const tried = [...new Set(bases.filter(Boolean))];
  let ref = null;
  for (const base of tried) {
    ref = fileRef(src, base, outDir);
    if (!ref || ref.exists) return ref;
  }
  ref = fileRef(src, tried[0] || process.cwd(), outDir);
  if (ref && !ref.exists && warnings) warnings.push(`warning: ${what} not found: ${sanitizePaths(str(src))} (looked in the working directory, the board folder and the brief folder)`);
  return ref;
}

const COMPARISON_MODES = ['concept', 'design'];
function recommendationOf(value) {
  if (!value) return null;
  const obj = typeof value === 'object' && !Array.isArray(value) ? value : { reason: str(value) };
  const reason = str(obj.reason) || str(obj.text) || str(obj.summary);
  let option = str(obj.option || obj.id).toUpperCase();
  if (!/^[A-Z]$/.test(option)) option = ((/(?:^|[^A-Za-z])([A-Z])\s*案|Option\s+([A-Z])\b/.exec(reason) || []).slice(1).find(Boolean) || '');
  return option || reason ? { option, reason } : null;
}
// errata: facts clarified after an approval, as strings or { text, at } objects.
function errataOf(value) {
  return asList(value).map((e) => {
    if (typeof e === 'string') return str(e) ? { text: str(e), at: '' } : null;
    if (!e || typeof e !== 'object') return null;
    const text = str(e.text) || str(e.fact) || str(e.note) || str(e.summary);
    return text ? { text, at: str(e.at) || str(e.date) } : null;
  }).filter(Boolean).slice(0, 20);
}
// videoPlan: the 5-8 s production video cut note, as a string, a list of cuts or { duration, summary, cuts, storyboardSrc }.
function videoPlanOf(value, { bases = [], outDir = '', warnings = null } = {}) {
  if (!value) return null;
  if (typeof value === 'string') return str(value) ? { duration: '', summary: str(value), cuts: [] } : null;
  if (Array.isArray(value)) {
    const cuts = value.map((c) => (typeof c === 'string' ? str(c) : str(c?.text) || str(c?.shot))).filter(Boolean).slice(0, 12);
    return cuts.length ? { duration: '', summary: '', cuts } : null;
  }
  if (typeof value !== 'object') return null;
  const cuts = asList(value.cuts || value.shots).map((c) => (typeof c === 'string' ? str(c) : str(c?.text) || str(c?.shot))).filter(Boolean).slice(0, 12);
  const summary = str(value.summary) || str(value.camera) || str(value.note) || str(value.text);
  const duration = str(value.duration) || str(value.length);
  const sbRaw = str(value.storyboardSrc || value.storyboard);
  const sbRef = sbRaw && outDir ? locateRef(sbRaw, bases, outDir, warnings, 'video storyboard') : (sbRaw ? { src: sbRaw, exists: true } : null);
  return summary || cuts.length || sbRef ? {
    duration,
    summary,
    cuts,
    ...(sbRef ? { storyboardSrc: sbRef.src } : {}),
  } : null;
}
function adoptedRefsOf(value) {
  return asList(value).map((r) => {
    if (typeof r === 'string') return str(r) ? { text: str(r), url: '', depth: '' } : null;
    if (!r || typeof r !== 'object') return null;
    const name = str(r.name) || str(r.title);
    const change = str(r.change) || str(r.note) || str(r.adapt) || str(r.reason) || str(r.text);
    const text = [name, change].filter(Boolean).join('｜');
    const url = /^https?:\/\//i.test(str(r.url)) ? str(r.url) : '';
    return text || url ? { text: text || url, url, depth: str(r.depth) } : null;
  }).filter(Boolean).slice(0, 6);
}

const clampAxis = (n) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(4, Math.round(n))) : null);

// ---------------------------------------------------------------------------
// Extraction from BRIEF.md
// ---------------------------------------------------------------------------

const axisPosition = (text, leftRe, rightRe) => {
  if (!text) return null;
  const left = (text.match(leftRe) || []).length;
  const right = (text.match(rightRe) || []).length;
  if (!left && !right) return null;
  const strong = /強く|はっきり|大きく|strongly|clearly/i.test(text);
  if (left && !right) return strong ? 0 : 1;
  if (right && !left) return strong ? 4 : 3;
  return 2;
};

const chapterRefs = (text) => {
  const refs = new Set();
  for (const m of String(text).matchAll(/第\s*(\d+)\s*章|(\d+)\s*章|#\s*(\d+)|[Cc]hapter\s*(\d+)/g)) {
    refs.add(+(m[1] || m[2] || m[3] || m[4]));
  }
  return [...refs];
};

const bigrams = (s) => {
  const t = String(s).replace(/[\s、。,.「」（）()]/g, '');
  const out = new Set();
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2));
  return out;
};
const similarity = (a, b) => {
  const x = bigrams(a);
  const y = bigrams(b);
  if (!x.size || !y.size) return 0;
  let shared = 0;
  for (const g of x) if (y.has(g)) shared++;
  return shared / Math.min(x.size, y.size);
};

function splitHesitations(item) {
  if (!item) return [];
  if (item.children.length) return item.children.map((c) => (c.label ? `${c.label}：${c.text}` : c.text)).filter(Boolean);
  const quoted = [...item.text.matchAll(/「([^」]+)」[^「]*/g)].map((m) => m[0].trim());
  if (quoted.length >= 2) return quoted;
  return item.text.split(/\s*[／;；]\s*|\n/).map((s) => s.trim()).filter(Boolean);
}

function resolverFor(baseDir, outDir) {
  if (!baseDir) return () => null;
  return (img) => {
    const abs = real(resolve(baseDir, img.path));
    if (!existsSync(abs)) return null;
    const rel = relative(outDir, abs).split(sep).join('/');
    if (rel.startsWith('..') && rel.split('/').filter((p) => p === '..').length > 2) return null;
    return { alt: img.alt, src: rel };
  };
}

export function defaultOutPath(briefPath) {
  const ext = extname(briefPath);
  return `${ext ? briefPath.slice(0, -ext.length) : briefPath}.review.html`;
}

const pick = (item) => (item && (item.text || item.children.length)
  ? { label: item.label, text: item.text || item.children.map((c) => c.text).join('\n'), kind: item.kind, kinds: item.kinds, source: item.source, note: item.note, images: item.images || [] }
  : null);

function buildChapters(rows) {
  return rows.map((row, index) => {
    const content = parseContentCell(row.contentCell);
    const kinds = new Set(Object.values(content).flatMap((f) => f.kinds));
    for (const m of [...`${row.question}\n${row.presentation}`.matchAll(TAG_RE)]) kinds.add(kindOf(m[1]));
    if (content.toConfirm?.text) kinds.add('open');
    return {
      n: index + 1,
      id: `chapter-${index + 1}`,
      role: row.role.replace(TAG_RE, '').trim(),
      question: row.question.replace(TAG_RE, '').trim(),
      content,
      presentation: cleanInline(row.presentation).replace(TAG_RE, '').trim(),
      compare: row.compare || [],
      kinds: [...kinds].filter((k) => k !== 'none'),
    };
  });
}

// Pairs written as "A → B", "A／B" or "導入前: A 導入後: B".
function pairsOf(text) {
  const out = [];
  const value = String(text || '');
  const ba = /(?:導入前|Before)\s*[:：は]\s*(.+?)\s*[。、,;]?\s*(?:導入後|After)\s*[:：は]\s*(.+)$/is.exec(value);
  if (ba) return [{ before: ba[1].trim(), after: ba[2].trim().replace(/[。.]$/, '') }];
  for (const chunk of value.split(/\n|(?:[①-⑨])\s*|[；;]/)) {
    const m = /^(.{4,80}?)\s*(?:→|->|⇒|➡|／)\s*(.{4,90})$/.exec(chunk.trim());
    if (m) out.push({ before: m[1].trim(), after: m[2].trim().replace(/[。.]$/, '') });
  }
  return out;
}

function extractBrief({ briefText, resolveImage }) {
  const md = splitMarkdown(briefText);
  const lang = /[ぁ-んァ-ヶ一-龠]/.test(`${md.title}${md.sections.map((s) => s.heading).join('')}${briefText.slice(0, 400)}`) ? 'ja' : 'en';
  const meta = { output: '', sources: '' };
  const leadLines = [];
  for (const line of md.preamble) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let m;
    if ((m = /^(?:出力先|Output)\s*[:：]\s*(.*)$/i.exec(trimmed))) meta.output = cleanInline(m[1]);
    else if ((m = /^(?:読んだ資料|Sources read|Sources)\s*[:：]\s*(.*)$/i.exec(trimmed))) meta.sources = cleanInline(m[1]);
    else if (/^(?:参考画像|Reference images?)\s*[:：]/i.test(trimmed)) continue;
    else leadLines.push(cleanInline(trimmed.replace(/^[-*]\s+/, '')));
  }
  const title = cleanInline(md.title.replace(/^BRIEF\s*[:：]\s*/i, '')) || (lang === 'ja' ? '無題の企画' : 'Untitled plan');

  const bySection = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  const sectionTitles = {};
  const others = [];
  const legacyRows = [];
  let script = { flowItems: [], storyLines: [], tableLines: [], notes: [] };
  for (const section of md.sections) {
    const { kind, items } = classify(section);
    if (kind === 'chapter') { legacyRows.push(legacyChapter(section, items)); continue; }
    if (kind === 5) {
      script = parseScriptSection(section.lines);
      sectionTitles[5] = headingText(section.heading);
      continue;
    }
    if (kind >= 1 && kind <= 6) {
      bySection[kind].push(...items);
      sectionTitles[kind] ||= headingText(section.heading);
    } else {
      others.push({ title: headingText(section.heading), items });
    }
  }
  const s1 = bySection[1];
  const s2 = bySection[2];
  const s4 = bySection[4];
  const firstUnlabeled = (items) => items.find((it) => !it.label && it.text) || null;
  const summary = {
    payingFor: pick(findItem(s2, /対価|pays for/i) || (s2.some((it) => it.label) ? null : firstUnlabeled(s2))),
    takeaway: pick(findItem(s1, /読後|残したい認識|残る一行|10\s*秒|come away|left after|takeaway|leave the reader|Impression the reader|leave with/i)),
    primaryAction: pick(findItem(s1, /主導線|Primary action/i)),
    secondaryAction: pick(findItem(s1, /副導線|Secondary action/i)),
    reader: pick(findItem(s1, /一次の読み手|Primary reader/i) || firstUnlabeled(s1)),
    arrival: pick(findItem(s1, /流入|Arrival/i)),
  };
  const rows = script.tableLines.length ? parseChapterTable(script.tableLines) : legacyRows;
  const chapters = buildChapters(rows);
  const hesitationItem = findItem(s2, /ためらい|hesitation/i);
  const hesitations = splitHesitations(hesitationItem).map((text) => {
    let refs = chapterRefs(text).filter((n) => n >= 1 && n <= chapters.length);
    let matchedBy = refs.length ? 'reference' : '';
    if (!refs.length && chapters.length) {
      const scored = chapters.map((c) => [c.n, similarity(text, `${c.question} ${c.role}`)]).sort((a, b) => b[1] - a[1]);
      if (scored[0][1] >= 0.34) { refs = [scored[0][0]]; matchedBy = 'similar'; }
    }
    return { text, chapters: refs, matchedBy };
  });
  const competition = {
    alternative: pick(findItem(s2, /今の選択肢|alternative/i)),
    mechanism: pick(findItem(s2, /仕組み|体制|mechanism|team setup/i)),
    beforeAfter: pick(findItem(s2, /導入前|before and after/i)),
    hesitations,
  };
  const axisText = (re) => findItem(s4, re)?.text || '';
  const densityText = axisText(/^密度|Density/i);
  const leadText = axisText(/^主役|^Lead/i);
  const energyText = axisText(/^勢い|^Energy/i);
  const referencesItem = findItem(s4, /参考にする|Reference/i);
  const brand = {
    target: pick(findItem(s4, /目指すブランド|ブランド像|Brand to become/i) || (s4.some((it) => it.label) ? null : firstUnlabeled(s4))),
    current: summary.arrival,
    references: referencesItem ? (referencesItem.children.length ? referencesItem.children : [referencesItem]) : [],
    notCopy: pick(findItem(s4, /真似しない|not to copy/i)),
    voice: pick(findItem(s4, /話し方|Voice/i)),
    division: pick(findItem(s4, /視覚と言葉の分担|第一印象|visual-vs-verbal|First impression/i)),
    axes: {
      density: { text: densityText, pos: axisPosition(densityText, /余白|世界観|静け|space|atmosphere|airy/gi, /比較|数字|画面|情報量|材料|comparison|figures|screens|dense/gi) },
      lead: { text: leadText, pos: axisPosition(leadText, /人物|人と|顔|体温|people|faces|warmth/gi, /製品|建築|仕組み|画面|product|building|mechanism/gi) },
      energy: { text: energyText, pos: axisPosition(energyText, /大胆|ジャンプ率|ベンチャー|bold|high[- ]jump|venture/gi, /落ち着|重み|静か|calm|weight|quiet/gi) },
    },
    images: [...s4.flatMap((it) => it.images), ...bySection[3].flatMap((it) => it.images)].map(resolveImage).filter(Boolean),
  };
  const parsedFlow = parseFlow(script.flowItems);
  let flow;
  if (parsedFlow.pages.length >= 2) flow = { mode: 'multi', pages: parsedFlow.pages, nodes: [], derived: false };
  else if (parsedFlow.chains.length) flow = { mode: 'single', pages: [], nodes: parsedFlow.chains[0], derived: false };
  else flow = { mode: 'single', pages: [], nodes: [summary.arrival?.text || '', summary.takeaway?.text || title, summary.primaryAction?.text || ''], derived: true };

  const paragraphs = [];
  let buffer = [];
  for (const line of script.storyLines) {
    const trimmed = String(line ?? '').trim().replace(/^[-*]\s+/, '');
    if (!trimmed) { if (buffer.length) paragraphs.push(buffer.join(lang === 'ja' ? '' : ' ')); buffer = []; continue; }
    buffer.push(cleanInline(trimmed));
  }
  if (buffer.length) paragraphs.push(buffer.join(lang === 'ja' ? '' : ' '));
  const storyText = paragraphs.filter((p) => p && !/^<.*>$/.test(p)).join('\n');

  // Ledger: every statement with its marker, so open items can be pulled out as decisions.
  const ledger = [];
  const addEntries = (n, items, sectionTitle) => {
    for (const it of flatten(items)) {
      const segs = it.segments || [{ kind: it.kind, text: it.text, note: it.note, source: it.source }];
      for (const seg of segs) {
        if (!seg.text) continue;
        let kind = seg.kind;
        if (kind === 'none' && OPEN_LABEL_RE.test(it.label)) kind = 'open';
        if (kind === 'none' && n === 6 && !/^(?:なし|無し|特になし|該当なし|解決済み|確定済み|決定済み|None|N\/A|Resolved|Settled)(?:[。.、,：:\s]|$)/i.test(`${it.label || ''} ${seg.text}`)) kind = 'open';
        ledger.push({ section: n, sectionTitle, label: it.label, kind, text: seg.text, source: seg.source || '', note: seg.note || '' });
      }
    }
  };
  for (const n of [1, 2, 3, 4]) addEntries(n, bySection[n], sectionTitles[n] || '');
  for (const ch of chapters) {
    for (const [field, value] of Object.entries(ch.content)) {
      const kinds = value.kinds.filter((k) => k !== 'none');
      if (!kinds.length && field !== 'toConfirm') continue;
      ledger.push({ section: 5, sectionTitle: sectionTitles[5] || '', chapter: ch.n, field, label: ch.role, kind: kinds[0] || 'open', text: value.text, source: '', note: value.notes.join(' ') });
    }
  }
  addEntries(6, bySection[6], sectionTitles[6] || '');
  for (const other of others) addEntries(0, other.items, other.title);
  const counts = { confirmed: 0, proposed: 0, synthetic: 0, open: 0, none: 0 };
  for (const entry of ledger) counts[entry.kind] = (counts[entry.kind] || 0) + 1;

  return { lang, title, lead: leadLines.join('\n'), meta, sectionTitles, summary, competition, brand, flow, storyText, chapters, ledger, counts };
}

// ---------------------------------------------------------------------------
// Board: the summarized, visual data the review page shows
// ---------------------------------------------------------------------------

const JA = (lang, ja, en) => (lang === 'ja' ? ja : en);
const FIELD_NAMES = {
  primary: ['主訴求', 'Primary point'], support: ['補足', 'Support'], draftHeading: ['見出し仮案', 'Draft heading'],
  fixedWording: ['固定文言', 'Fixed wording'], toConfirm: ['要確認', 'To confirm'], copyRole: ['言葉の役割', 'Copy role'], plain: ['記載内容', 'Content'],
};
// Template labels carry writing guidance in brackets; the card keeps the label alone.
const plainLabel = (label) => String(label || '').replace(/\s*[（(][^）)]*(?:[）)]|$)/g, '').trim();

function autoBoard(ex, product, lang) {
  const s = ex.summary;
  const productText = (re) => {
    const it = product?.sections.flatMap((x) => x.items).find((p) => re.test(p.label));
    return it ? { text: it.text || it.children.join('\n'), kind: it.kind, source: 'PRODUCT.md' } : null;
  };
  const reader = s.reader || productText(/読み手|発注者|Users?|Audience|Reader/i);
  const snapshot = [
    reader && card(reader, lang, { label: JA(lang, '想定する読み手', 'Who reads it') }),
    s.payingFor && card(s.payingFor, lang, { label: JA(lang, '対価を払う対象', 'What they pay for') }),
    s.primaryAction && card(s.primaryAction, lang, { label: JA(lang, '主導線のゴール', 'Where the page leads') }),
    ex.brand.division && card(ex.brand.division, lang, { label: JA(lang, '視覚と言葉の分担', 'Visual and verbal division') }),
  ].filter(Boolean);

  const shifts = [];
  const ba = ex.competition.beforeAfter;
  for (const p of pairsOf(ba?.text)) shifts.push(p);
  for (const ch of ex.chapters) for (const p of ch.compare) shifts.push(p);
  if (!shifts.length) for (const ch of ex.chapters) for (const p of pairsOf(ch.content.support?.text || ch.content.plain?.text)) shifts.push(p);
  if (!shifts.length) {
    const before = productText(/悩み|不満|困り|pain|frustration/i)?.text || ex.competition.alternative?.text;
    const after = s.payingFor?.text || s.takeaway?.text;
    if (before && after) shifts.push({ before, after });
  }

  const refs = ex.brand.references.map((it) => {
    const line = `${it.label ? `${it.label}: ` : ''}${it.text}`;
    const url = (/(https?:\/\/[^\s)）]+)/.exec(line) || [])[1] || '';
    const name = (it.label || it.text.split(/[:：、,（(]/)[0]).replace(/\(https?:[^)]+\)/, '').trim();
    const body = it.label ? it.text : it.text.slice(name.length).replace(/^[:：、,\s]+/, '');
    const [borrow, adapt] = body.replace(/\(https?:[^)]+\)/g, '').split(/\s*(?:ただし|真似しない|使わない点|Do not copy|but not)\s*[:：]?\s*/i);
    return { name: summarize(name, lang, 40), url, image: '', borrow: summarize(borrow || '', lang, 90), adapt: summarize(adapt || '', lang, 90), images: it.images };
  });

  const avoid = ex.brand.notCopy?.text
    ? ex.brand.notCopy.text.split(/[、,／/。\n]/).map((x) => x.trim()).filter((x) => x.length >= 2).slice(0, 4).map((x) => summarize(x, lang, 40))
    : [];

  return {
    pitch: card(ex.lead ? { text: ex.lead } : s.takeaway || s.payingFor, lang),
    snapshot,
    shifts: shifts.slice(0, 4).map((p) => ({ before: summarize(p.before, lang, 60), after: summarize(p.after, lang, 60) })),
    brand: {
      current: card(ex.brand.current, lang),
      target: card(ex.brand.target, lang),
      tone: card(ex.brand.voice, lang),
      avoid,
      axes: Object.fromEntries(Object.entries(ex.brand.axes).map(([k, v]) => [k, { pos: v.pos, text: summarize(v.text, lang, 60) }])),
      references: refs,
    },
    flow: ex.flow.mode === 'multi'
      ? { mode: 'multi', nodes: [], pages: ex.flow.pages.map((p) => ({ name: p.name, role: summarize(p.role, lang, 50), inflow: summarize(p.inflow, lang, 50), next: p.next })), derived: false }
      : { mode: 'single', nodes: ex.flow.nodes.map((n) => summarize(n, lang, 50)), pages: [], derived: ex.flow.derived },
    storyIntro: card(ex.storyText, lang),
    story: ex.chapters.map((ch) => {
      const c = ch.content;
      const answer = c.primary?.text || c.plain?.text || c.support?.text || '';
      const must = [];
      const roleMatch = COPY_ROLE_RE.exec(ch.presentation);
      const copyRole = (roleMatch ? roleMatch[1] : c.copyRole?.text || '').trim();
      if (copyRole) must.push(`${JA(lang, '言葉の役割', 'Copy role')}: ${summarize(copyRole, lang, 40)}`);
      if (c.fixedWording?.text) must.push(`${JA(lang, '固定文言', 'Fixed wording')}「${summarize(c.fixedWording.text, lang, 40)}」`);
      // Part IDs and token names are the designer's business; only the plain conditions stay.
      const pres = sanitizeInternal(ch.presentation.replace(COPY_ROLE_RE, '').replace(ID_PAREN_RE, '').replace(PART_ID_RE, '').replace(TOKEN_ID_RE, '').replace(/\bCustom\b/g, ''), lang);
      if (pres) must.push(...pres.split(/[、,]/).map((x) => x.trim()).filter((x) => x.length >= 2).slice(0, 2).map((x) => summarize(x, lang, 40)));
      const open = c.toConfirm?.text ? [summarize(c.toConfirm.text, lang, 50)] : [];
      const hes = ex.competition.hesitations.filter((hz) => hz.chapters.includes(ch.n)).map((hz) => summarize(hz.text.replace(/は第\s*\d+\s*章で解く.*$/, ''), lang, 50));
      return {
        n: ch.n,
        id: ch.id,
        role: summarize(ch.role, lang, 40),
        question: summarize(ch.question, lang, 60),
        answer: summarize(answer, lang, 70),
        draftHeading: c.draftHeading?.text ? summarize(c.draftHeading.text, lang, 60) : '',
        copyRole,
        must,
        open,
        hesitations: hes,
        kinds: ch.kinds,
        raw: Object.entries(c).map(([k, v]) => `${FIELD_NAMES[k]?.[lang === 'ja' ? 0 : 1] || k}: ${v.text}`).join('\n'),
      };
    }),
  };
}

function digestBoard(digest, lang, refBase, outDir) {
  if (!digest) return {};
  const d = digest;
  const out = {};
  if (str(d.pitch)) out.pitch = { text: str(d.pitch), raw: '', kinds: [] };
  const snap = asList(d.snapshot || d.Snapshot).filter((x) => x && (str(x.summary) || str(x.text)));
  if (snap.length) out.snapshot = snap.map((x) => ({ label: str(x.label), text: str(x.summary) || str(x.text), raw: str(x.raw), kinds: asList(x.kinds).filter((k) => typeof k === 'string') }));
  const shifts = asList(d.shifts).filter((x) => x && str(x.before) && str(x.after));
  if (shifts.length) out.shifts = shifts.map((x) => ({ before: str(x.before), after: str(x.after) }));
  if (d.brand && typeof d.brand === 'object') {
    const b = d.brand;
    const brand = {};
    if (str(b.current)) brand.current = { text: str(b.current), raw: '', kinds: [] };
    if (str(b.target)) brand.target = { text: str(b.target), raw: '', kinds: [] };
    if (str(b.toneSummary) || str(b.tone)) brand.tone = { text: str(b.toneSummary) || str(b.tone), raw: '', kinds: [] };
    if (asList(b.avoid).length) brand.avoid = asList(b.avoid).map(str).filter(Boolean);
    if (b.axes && typeof b.axes === 'object') {
      brand.axes = {};
      for (const key of ['density', 'lead', 'energy']) {
        const v = b.axes[key];
        if (v === undefined) continue;
        brand.axes[key] = typeof v === 'object' && v ? { pos: clampAxis(v.pos ?? v.value), text: str(v.text) } : { pos: clampAxis(v), text: '' };
      }
    }
    const refs = asList(b.references).filter((r) => r && (str(r.name) || str(r.url)));
    if (refs.length) {
      brand.references = refs.map((r) => {
        const img = str(r.image) ? fileRef(r.image, refBase, outDir) : null;
        return {
          name: str(r.name) || str(r.url),
          url: /^https?:\/\//i.test(str(r.url)) ? str(r.url) : '',
          image: img && img.exists ? img.src : '',
          borrow: str(r.borrow),
          adapt: str(r.adapt),
        };
      });
    }
    out.brand = brand;
  }
  if (Array.isArray(d.decisions)) {
    const decisions = d.decisions.filter((x) => x && str(x.topic));
    out.decisions = decisions.map((x, i) => ({
      id: str(x.id).replace(/[^\w-]/g, '').slice(0, 64) || `dec-${i + 1}`,
      topic: str(x.topic),
      status: str(x.status) || 'open',
      impactOptions: asList(x.impactOptions).map(str).filter(Boolean).slice(0, 4),
      raw: str(x.detail) || str(x.raw),
    }));
  } else if (d.decisions) {
    const decisions = asList(d.decisions).filter((x) => x && str(x.topic));
    if (decisions.length) {
      out.decisions = decisions.map((x, i) => ({
        id: str(x.id).replace(/[^\w-]/g, '').slice(0, 64) || `dec-${i + 1}`,
        topic: str(x.topic),
        status: str(x.status) || 'open',
        impactOptions: asList(x.impactOptions).map(str).filter(Boolean).slice(0, 4),
        raw: str(x.detail) || str(x.raw),
      }));
    }
  }
  if (d.flow && typeof d.flow === 'object') {
    const pages = asList(d.flow.pages).filter((p) => p && str(p.name));
    out.flow = pages.length >= 2
      ? { mode: 'multi', nodes: [], pages: pages.map((p) => ({ name: str(p.name), role: str(p.role), inflow: str(p.inflow), next: str(p.next) })), derived: false }
      : { mode: 'single', nodes: asList(d.flow.nodes).map(str).filter(Boolean), pages: [], derived: false };
  }
  const story = asList(d.story).filter((x) => x && (str(x.question) || str(x.answer)));
  if (story.length) {
    out.story = story.map((x, i) => {
      const n = Number.isInteger(x.n) && x.n > 0 ? x.n : i + 1;
      return {
        n,
        id: `chapter-${n}`,
        role: str(x.role) || str(x.title),
        question: str(x.question),
        answer: str(x.answer),
        draftHeading: str(x.draftHeading),
        must: asList(x.must).map(str).filter(Boolean),
        open: asList(x.open).map(str).filter(Boolean),
        hesitations: [],
        kinds: [],
        raw: '',
      };
    });
  }
  if (str(d.storyIntro)) out.storyIntro = { text: str(d.storyIntro), raw: '', kinds: [] };
  return out;
}

function buildDesign({ digest, options, finalMock, refBase, outDir, briefDir, comparisonMode, warnings }) {
  const dd = digest?.design && typeof digest.design === 'object' ? digest.design : {};
  const fromDigest = asList(dd.options).filter((o) => o && /^[A-Za-z]$/.test(str(o.id)))
    .map((o) => ({ id: str(o.id).toUpperCase(), title: str(o.title), intent: str(o.intent), src: str(o.src), base: refBase, adoptedReferences: o.adoptedReferences }));
  const fromCli = asList(options).map((o) => ({ ...o, base: process.cwd() }));
  const byId = new Map();
  for (const o of [...fromDigest, ...fromCli]) byId.set(o.id, { ...(byId.get(o.id) || {}), ...o });
  const list = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)).slice(0, 4).map((o) => {
    const ref = o.src ? locateRef(o.src, [o.base, outDir, briefDir], outDir, warnings, `option ${o.id} mock`) : null;
    const adopted = adoptedRefsOf(o.adoptedReferences);
    return { id: o.id, title: o.title, intent: o.intent, src: ref ? ref.src : '', exists: Boolean(ref && ref.exists), ...(adopted.length ? { adoptedReferences: adopted } : {}) };
  });
  const fd = digest?.final && typeof digest.final === 'object' ? digest.final : {};
  const finalRef = finalMock ? locateRef(finalMock, [process.cwd(), outDir, briefDir], outDir, warnings, 'final mock')
    : str(fd.src) ? locateRef(fd.src, [refBase, outDir, briefDir], outDir, warnings, 'final mock') : null;
  // Comparison mode: "design" (one shared copy, different presentation) is the default and adds no key,
  // so a board built without it keeps its revision; "concept" splits the opening scene and draft copy.
  const mode = COMPARISON_MODES.includes(comparisonMode) ? comparisonMode : COMPARISON_MODES.includes(str(dd.comparisonMode)) ? str(dd.comparisonMode) : '';
  const recommendation = recommendationOf(dd.recommendation);
  return {
    design: { sharedCopySummary: str(dd.sharedCopySummary), options: list, ...(mode ? { comparisonMode: mode } : {}), ...(recommendation ? { recommendation } : {}) },
    final: {
      selectedOption: OPTION_CHOICE_RE.test(str(fd.selectedOption)) ? str(fd.selectedOption).toUpperCase() : '',
      summary: str(fd.summary),
      src: finalRef ? finalRef.src : '',
      exists: Boolean(finalRef && finalRef.exists),
    },
  };
}

function autoDecisions(ex, lang) {
  const seen = new Set();
  const out = [];
  for (const e of ex.ledger) {
    if (e.kind !== 'open') continue;
    const key = e.text.replace(/\s+/g, '');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: `dec-${out.length + 1}`,
      topic: summarize(e.text, lang, 60),
      status: 'open',
      impactOptions: [],
      raw: [e.text, e.note].filter(Boolean).join('\n'),
      where: e.chapter ? JA(lang, `第${e.chapter}章`, `Chapter ${e.chapter}`) : e.section ? JA(lang, `第${e.section}節`, `Section ${e.section}`) : '',
    });
  }
  return out;
}

function premisesOf(ex, lang) {
  const groups = { confirmed: [], proposed: [], synthetic: [] };
  for (const e of ex.ledger) {
    if (!groups[e.kind]) continue;
    groups[e.kind].push({ label: summarize(plainLabel(e.label), lang, 40), text: summarize(e.text, lang, 90), raw: e.text.length > 90 ? e.text : '', source: e.source || '', where: e.chapter ? JA(lang, `第${e.chapter}章`, `Chapter ${e.chapter}`) : e.section ? JA(lang, `第${e.section}節`, `Section ${e.section}`) : '' });
  }
  return groups;
}

const hash8 = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 8);

export function buildBriefReviewData({ briefText, productText, prevReviewText, digestText, digest, stage, options, finalMock, briefPath, digestPath, outPath, comparisonMode, planApproved, selectedOption, productFactsOnly } = {}) {
  const warnings = [];
  if (typeof briefText !== 'string') throw new TypeError('briefText must be a string');
  const out = resolve(outPath || defaultOutPath(briefPath || 'BRIEF.md'));
  const outDir = real(dirname(out));
  const briefDir = briefPath ? dirname(resolve(briefPath)) : process.cwd();
  const ex = extractBrief({ briefText, resolveImage: resolverFor(briefPath ? briefDir : '', outDir) });
  const lang = ex.lang;
  const product = extractProduct(productText, lang, { factsOnly: Boolean(productFactsOnly) });
  const dg = digest || (digestText ? parseDigest(digestText) : null);
  const refBase = digestPath ? dirname(resolve(digestPath)) : briefDir;

  const auto = autoBoard(ex, product, lang);
  const fromDigest = digestBoard(dg, lang, refBase, outDir);
  const brand = { ...auto.brand, ...(fromDigest.brand || {}) };
  brand.axes = { ...auto.brand.axes, ...(fromDigest.brand?.axes || {}) };
  // Reference images from BRIEF.md: the item's own image, otherwise the shared ones in order.
  if (!fromDigest.brand?.references) {
    const shared = [...ex.brand.images];
    brand.references = auto.brand.references.map((r) => {
      const own = (r.images || []).map(resolverFor(briefPath ? briefDir : '', outDir)).filter(Boolean)[0];
      const img = own || shared.shift();
      const { images, ...rest } = r;
      return { ...rest, image: img ? img.src : '' };
    });
  }
  const decisions = Array.isArray(fromDigest.decisions) ? fromDigest.decisions : autoDecisions(ex, lang);
  const { design, final } = buildDesign({ digest: dg, options, finalMock, refBase, outDir, briefDir: real(briefDir), comparisonMode, warnings });
  const inferredStage = final.src ? 'final' : design.options.length ? 'design' : 'plan';
  const finalStage = STAGES.includes(stage) ? stage : STAGES.includes(str(dg?.stage)) ? str(dg.stage) : inferredStage;

  const board = scrubDeep({
    pitch: fromDigest.pitch || auto.pitch,
    snapshot: fromDigest.snapshot || auto.snapshot,
    shifts: fromDigest.shifts || auto.shifts,
    brand,
    decisions,
    premises: premisesOf(ex, lang),
    flow: fromDigest.flow || auto.flow,
    storyIntro: fromDigest.storyIntro || auto.storyIntro,
    story: fromDigest.story || auto.story,
    arrival: (fromDigest.flow || auto.flow).nodes?.[0] || summarize(ex.summary.arrival?.text, lang, 60),
    action: summarize(ex.summary.primaryAction?.text, lang, 70) || (fromDigest.flow || auto.flow).nodes?.slice(-1)[0] || '',
    counts: ex.counts,
    product: product ? { intro: product.intro.map((x) => summarize(x, lang)), sections: product.sections.map((sec) => ({ title: sec.title, items: sec.items.map((it) => ({ label: it.label, text: summarize([it.text, ...it.children].filter(Boolean).join(' '), lang, 100), kind: it.kind })) })) } : null,
    sources: { digest: Boolean(dg), product: Boolean(product) },
  }, lang);
  board.design = scrubDeep(design, lang);
  board.final = scrubDeep(final, lang);
  const errata = errataOf(dg?.errata);
  const videoPlan = videoPlanOf(dg?.videoPlan || (dg?.design && typeof dg.design === 'object' ? dg.design.videoPlan : null),
    { bases: [refBase, outDir, real(briefDir)], outDir, warnings });
  board.errata = scrubDeep(errata, lang);
  board.videoPlan = videoPlan ? scrubDeep(videoPlan, lang, 'videoPlan', true) : null;

  // planRev covers the plan and the story (the sources and the digest) and never the material added
  // later (design, final, errata, videoPlan), so adding any of them keeps a plan approval valid; rev
  // adds the stage and that later material, so moving to another stage resets the stage approval.
  const { design: _d, final: _f, errata: _e, videoPlan: _v, ...planBoard } = board;
  // design and final stay as null so a board without the new keys keeps its earlier planRev.
  const planRev = `rev-${hash8({ ex, product, board: { ...planBoard, design: null, final: null } })}`;
  const rev = `rev-${hash8({ planRev, stage: finalStage, design: board.design, final: board.final, errata: board.errata, videoPlan: board.videoPlan })}`;

  const prev = parsePrevReview(prevReviewText);
  let status = 'pending_review';
  let statusKind = 'first';
  if (prev) {
    if (prev.rev === rev && prev.decision === 'approved') { status = 'approved'; statusKind = 'approved-same'; }
    else if (prev.rev === rev) statusKind = 'changes-same';
    else statusKind = 'revised';
  }
  let planApproval = null;
  let planChanged = false;
  if (prev) {
    const prevPlanApproved = prev.planApproval
      || ((prev.stage === 'plan' || !prev.stage) && prev.decision === 'approved' && (prev.planRev || prev.rev) ? { rev: prev.rev, planRev: prev.planRev || '', at: prev.reviewedAt } : null);
    if (prevPlanApproved && prevPlanApproved.planRev === planRev) planApproval = prevPlanApproved;
    else if (prevPlanApproved && finalStage !== 'plan') planChanged = true;
  }
  let designChoice = prev?.designChoice || null;
  if (prev && prev.stage === 'design' && prev.decision === 'approved' && OPTION_CHOICE_RE.test(prev.selectedOption)) {
    designChoice = { option: prev.selectedOption, keepElements: prev.keepElements, at: prev.reviewedAt, rev: prev.rev };
  }
  if (board.final.selectedOption && !designChoice) designChoice = { option: board.final.selectedOption, keepElements: '', at: '', rev: '' };

  // Spoken approvals synced from the CLI: --plan-approved marks the current planRev as approved;
  // --selected-option records the chosen option on the design and final stages.
  if (planApproved) {
    planApproval = { rev: finalStage === 'plan' ? rev : (planApproval?.rev || ''), planRev, at: planApproval?.at || '' };
    planChanged = false;
    if (finalStage === 'plan') { status = 'approved'; statusKind = 'approved-same'; }
  }
  const chosen = String(selectedOption ?? '').trim().toUpperCase();
  if (chosen) {
    if (finalStage === 'plan') warnings.push(`warning: --selected-option ${chosen} is ignored on the plan stage`);
    else {
      const partsChosen = chosen.split('+');
      if (board.design.options.length && !partsChosen.every((id) => board.design.options.some((o) => o.id === id))) warnings.push(`warning: --selected-option ${chosen} is not one of the options ${board.design.options.map((o) => o.id).join(', ')}`);
      designChoice = { option: chosen, keepElements: designChoice?.option === chosen ? designChoice.keepElements : '', at: designChoice?.option === chosen ? designChoice.at : '', rev };
      if (finalStage === 'design') { status = 'approved'; statusKind = 'approved-same'; }
    }
  }

  const T = (ja, en) => JA(lang, ja, en);
  const targets = [
    { id: 'pitch', title: T('コアバリューと要点', 'Core value and key points') },
    { id: 'shifts', title: T('顧客の変化', 'The change for the customer') },
    { id: 'brand', title: T('目指す立ち位置と三つの軸', 'Brand position and the three axes') },
    { id: 'references', title: T('参考サイト', 'Reference sites') },
    { id: 'decisions', title: T('決めるべき未決事項', 'Decisions needed') },
    { id: 'premises', title: T('確定済みの前提と補完案', 'Confirmed premises and proposals') },
    ...(product ? [{ id: 'product-premises', title: T('恒久資料から読んだ前提', 'Standing premises from PRODUCT.md') }] : []),
    { id: 'flow-story', title: T('導線と心理の流れ', 'Site flow and reader story') },
    ...board.story.map((c) => ({ id: c.id, title: T(`第${c.n}章 ${c.role}`, `Chapter ${c.n}: ${c.role}`) })),
    ...board.design.options.map((o) => ({ id: `option-${o.id}`, title: T(`${o.id}案 ${o.title}`, `Option ${o.id}: ${o.title}`) })),
    ...(board.design.options.length ? [{ id: 'design-choice', title: T('デザインへの修正指示', 'Changes to the chosen design') }] : []),
    ...(board.final.src ? [{ id: 'final', title: T('完成ページ', 'Finished page') }] : []),
  ];

  const slug = briefPath ? basename(briefPath, extname(briefPath)) : 'BRIEF';
  return {
    format: REVIEW_FORMAT,
    lang,
    title: sanitizeInternal(ex.title, lang),
    lead: sanitizeInternal(ex.lead, lang),
    meta: { output: ex.meta.output ? basename(ex.meta.output) : '', sources: sanitizeInternal(ex.meta.sources, lang) },
    stage: finalStage,
    rev,
    planRev,
    status,
    statusKind,
    planApproval,
    planChanged,
    designChoice,
    prev,
    board,
    targets,
    slug: slug.replace(/[^\w.-]/g, '_') || 'BRIEF',
    briefName: briefPath ? basename(briefPath) : 'BRIEF.md',
    productName: product ? 'PRODUCT.md' : '',
    digestName: dg ? (digestPath ? basename(digestPath) : 'BRIEF.board.json') : '',
    warnings,
    // Extraction kept for scripts that read it; the page embeds only the fields above.
    summary: ex.summary,
    chapters: ex.chapters,
    ledger: ex.ledger,
    counts: ex.counts,
    flow: ex.flow,
    product,
  };
}

const PAGE_KEYS = ['format', 'lang', 'title', 'lead', 'meta', 'stage', 'rev', 'planRev', 'status', 'statusKind', 'planApproval', 'planChanged', 'designChoice', 'prev', 'board', 'targets', 'slug', 'briefName', 'productName', 'digestName'];
export function pageData(data) {
  return scrubDeep(Object.fromEntries(PAGE_KEYS.map((k) => [k, data[k]])), data.lang);
}

// Inline JSON safely inside <script type="application/json">.
const jsonForScript = (value) => JSON.stringify(value)
  .replace(/</g, '\\u003c')
  .replace(/>/g, '\\u003e')
  .replace(/&/g, '\\u0026')
  .replace(/\u2028/g, '\\u2028')
  .replace(/\u2029/g, '\\u2029');
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function buildBriefReviewHtml(options = {}) {
  const data = buildBriefReviewData(options);
  if (Array.isArray(options.warnings)) options.warnings.push(...data.warnings);
  const template = options.template ?? readFileSync(TEMPLATE_PATH, 'utf8');
  const docTitle = data.lang === 'ja' ? `${data.title}｜制作進行ボード` : `${data.title} | Production review board`;
  return template
    .replace('__LANG__', () => escapeHtml(data.lang))
    .replace('__REV__', () => escapeHtml(data.rev))
    .replace('__STATUS__', () => escapeHtml(data.status))
    .replace('__STAGE__', () => escapeHtml(data.stage))
    .replace('__TITLE__', () => escapeHtml(docTitle))
    .replace('__BRIEF_REVIEW_DATA__', () => jsonForScript(pageData(data)));
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const USAGE = `Usage: node build-brief-review.mjs --brief <BRIEF.md> [--product <PRODUCT.md>]
       [--digest <BRIEF.board.json>] [--stage plan|design|final]
       [--option <A:title[:intent]:preview-a.html>]... [--final-mock <index.html>]
       [--prev-review <BRIEF.review.json|BRIEF.review.md>] [--out <BRIEF.review.html>]
       [--comparison-mode concept|design] [--plan-approved] [--selected-option <A|B|C>]
       [--product-facts-only]   read only the facts from an outdated PRODUCT.md (renewal)`;

function parseArgs(argv) {
  const opts = { options: [] };
  const names = { '--brief': 'brief', '--product': 'product', '--prev-review': 'prevReview', '--out': 'out', '--digest': 'digest', '--stage': 'stage', '--option': 'option', '--final-mock': 'finalMock', '--comparison-mode': 'comparisonMode', '--selected-option': 'selectedOption' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') return { help: true };
    if (arg === '--plan-approved') { opts.planApproved = true; continue; }
    if (arg === '--product-facts-only') { opts.productFactsOnly = true; continue; }
    const [flag, inline] = arg.includes('=') ? arg.split(/=(.*)/s) : [arg, undefined];
    const key = names[flag];
    if (!key) throw new Error(`unknown argument: ${arg}`);
    const value = inline ?? argv[++i];
    if (!value) throw new Error(`${flag} needs a value`);
    if (key === 'option') opts.options.push(parseOptionArg(value));
    else opts[key] = value;
  }
  if (!opts.brief) throw new Error('--brief is required');
  if (opts.stage && !STAGES.includes(opts.stage)) throw new Error('--stage must be plan, design or final');
  if (opts.options.length > 4) throw new Error('--option accepts at most four options');
  if (opts.comparisonMode && !COMPARISON_MODES.includes(opts.comparisonMode)) throw new Error('--comparison-mode must be concept or design');
  if (opts.selectedOption && !OPTION_CHOICE_RE.test(opts.selectedOption)) throw new Error('--selected-option must be an option letter such as A, B, C or hybrid A+C');
  return opts;
}

function main(argv) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    process.stderr.write(`${err.message}\n${USAGE}\n`);
    return 2;
  }
  if (opts.help) { process.stdout.write(`${USAGE}\n`); return 0; }
  const readOrFail = (path, what) => {
    try {
      return readFileSync(path, 'utf8');
    } catch (err) {
      throw new Error(`cannot read ${what}: ${basename(path)} (${err.code || err.message})`);
    }
  };
  try {
    const briefText = readOrFail(opts.brief, '--brief');
    const productText = opts.product ? readOrFail(opts.product, '--product') : '';
    const prevReviewText = opts.prevReview ? readOrFail(opts.prevReview, '--prev-review') : '';
    let digest = null;
    if (opts.digest) {
      try { digest = parseDigest(readOrFail(opts.digest, '--digest')); } catch (err) { throw new Error(`cannot parse --digest: ${basename(opts.digest)} (${err.message})`); }
    }
    const out = opts.out || defaultOutPath(opts.brief);
    const warnings = [];
    const html = buildBriefReviewHtml({
      briefText, productText, prevReviewText, digest, stage: opts.stage, options: opts.options, finalMock: opts.finalMock,
      briefPath: opts.brief, digestPath: opts.digest, outPath: out,
      comparisonMode: opts.comparisonMode, planApproved: opts.planApproved, selectedOption: opts.selectedOption, productFactsOnly: opts.productFactsOnly, warnings,
    });
    for (const w of warnings) process.stderr.write(`${w}\n`);
    writeFileSync(out, html);
    const rev = /data-rev="([^"]+)"/.exec(html)?.[1];
    const status = /data-status="([^"]+)"/.exec(html)?.[1];
    const stage = /data-stage="([^"]+)"/.exec(html)?.[1];
    process.stdout.write(`brief-review: wrote ${out} (${rev}, ${stage}, ${status})\n`);
    return 0;
  } catch (err) {
    process.stderr.write(`${err.message}\n`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}
