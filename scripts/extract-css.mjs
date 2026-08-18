import postcss from 'postcss';
import fs from 'fs';
import { loadDom, extractCssBlocks } from './lib.mjs';
import { pages, notFoundPage } from './pages.mjs';

// Dedupes across pages while keeping each page's own node tree (and
// therefore its internal cascade order) otherwise untouched. An earlier
// version of this script merged same-selector @media blocks from different
// parts of the document into one shared bucket, which silently reordered
// rules relative to their non-@media siblings and broke real responsive
// overrides. Filtering in place avoided that — but a later revision of
// *that* fix kept only the FIRST occurrence of an exact-duplicate rule,
// which introduces the same class of bug from the other direction: Framer
// repeats a shared style preset's full responsive rule set (base + tablet
// + mobile) at every usage site in the document, and when a later repeat
// happens to fall after some *other* unscoped rule for the same selector,
// that later repeat — not the first one — is what actually wins the
// cascade for every element using the preset (CSS resolves same-specificity
// ties by final document position). Dropping every repeat but the first
// silently discards that position and can leave the unscoped rule as the
// last (and therefore winning) declaration, so a mobile/tablet override
// never applies. Keeping the LAST occurrence instead preserves the exact
// same winner the original stylesheet produced.
function sigOf(node, mediaPath) {
  if (node.type === 'rule') {
    const decls = node.nodes.map((d) => (d.type === 'decl' ? `${d.prop}:${d.value}${d.important ? '!important' : ''}` : d.toString())).join(';');
    return `${mediaPath}||${node.selector}{${decls}}`;
  }
  return `${mediaPath}||${node.toString()}`;
}

function indexLeaves(nodes, mediaPath, counter, lastIndexOf) {
  for (const node of nodes) {
    if (node.type === 'atrule') {
      indexLeaves(node.nodes || [], `${mediaPath}>@${node.name} ${node.params}`, counter, lastIndexOf);
    } else {
      lastIndexOf.set(sigOf(node, mediaPath), counter.i++);
    }
  }
}

// Rebuilds a filtered copy of `nodes`, keeping a leaf only if this is its
// last occurrence (per `lastIndexOf`, computed by `indexLeaves` first) and
// dropping any @media wrapper left with no surviving children.
function filterLast(nodes, mediaPath, counter, lastIndexOf) {
  const kept = [];
  for (const node of nodes) {
    if (node.type === 'atrule') {
      const childNodes = filterLast(node.nodes || [], `${mediaPath}>@${node.name} ${node.params}`, counter, lastIndexOf);
      if (childNodes.length) {
        const clone = node.clone({ nodes: [] });
        clone.append(childNodes);
        kept.push(clone);
      }
    } else {
      const isLast = counter.i++ === lastIndexOf.get(sigOf(node, mediaPath));
      if (isLast) kept.push(node);
    }
  }
  return kept;
}

const allFiles = [...pages.map((p) => p.file), notFoundPage.file];
const output = postcss.root();
let fontCss = '';
// Each page mints its own set of `hidden-<hash>` breakpoint classes (a few
// hashes are shared site-wide chrome like nav/footer, but most are unique
// per page/route) — taking only the first page's breakpoint block, like
// this used to, left every other page's responsive show/hide rules
// (`ssr-variant` alternates such as a "Live preview" button per
// breakpoint) without a matching `display:none` rule, so every variant
// rendered at once. Every page's block is deduped and concatenated instead.
// (These rules are simple standalone `display:none` toggles, not repeated
// responsive variants of a shared preset, so first-occurrence dedup is safe
// here — unlike the main component CSS below.)
const breakpointRoot = postcss.root();
const seenBreakpoint = new Set();
function keepFirstSeen(node, mediaPath) {
  const sig = sigOf(node, mediaPath);
  if (seenBreakpoint.has(sig)) return false;
  seenBreakpoint.add(sig);
  return true;
}

// Every page's main-content CSS is collected first (across all pages, in
// order) before any filtering, so "last occurrence" is computed relative to
// the final single concatenated stylesheet every route actually shares.
const mainByFile = [];
for (const file of allFiles) {
  const doc = loadDom(file);
  const blocks = extractCssBlocks(doc);
  if (blocks.main) {
    const parsed = postcss.parse(blocks.main);
    mainByFile.push(parsed.nodes.filter((n) => n.type !== 'comment').map((n) => n.clone()));
  } else {
    mainByFile.push([]);
  }
  if (!fontCss && blocks.font) fontCss = blocks.font;
  if (blocks.breakpoint) {
    const parsedBp = postcss.parse(blocks.breakpoint);
    for (const origChild of parsedBp.nodes) {
      const child = origChild.clone();
      if (keepFirstSeen(child, '~bp~')) breakpointRoot.append(child);
    }
  }
}

const lastIndexOf = new Map();
const indexCounter = { i: 0 };
for (const nodes of mainByFile) indexLeaves(nodes, '', indexCounter, lastIndexOf);

const filterCounter = { i: 0 };
for (const nodes of mainByFile) {
  const kept = filterLast(nodes, '', filterCounter, lastIndexOf);
  output.append(kept);
}
const breakpointCss = breakpointRoot.toString();

const componentsCss = output.toString();

// Framer normally toggles a literal ".hover" class via its JS runtime to
// drive hover micro-interactions (see rules like `.framer-x.hover .y`).
// Without that runtime those rules would never match. We don't have that
// runtime, so instead we mirror every such rule onto the real CSS :hover
// pseudo-class, which restores the same hover interactions from a plain
// mouseover with no JS of our own.
const hoverRules = postcss.parse(componentsCss).nodes.filter(
  (n) => n.type === 'rule' && /\.hover(?=[.\s,:>+~])/.test(n.selector),
);
const hoverFallback = postcss.root();
for (const rule of hoverRules) {
  const clone = rule.clone();
  clone.selector = clone.selector
    .split(',')
    .map((s) => s.replace(/\.hover(?=[.\s,:>+~]|$)/g, ':hover'))
    .join(',');
  hoverFallback.append(clone);
}

fs.mkdirSync('src/styles', { recursive: true });
fs.writeFileSync('src/styles/framer-components.css', componentsCss, 'utf8');
fs.writeFileSync('src/styles/framer-fonts.css', fontCss, 'utf8');
fs.writeFileSync('src/styles/framer-breakpoints.css', breakpointCss, 'utf8');
fs.writeFileSync('src/styles/framer-hover-fallback.css', hoverFallback.toString(), 'utf8');

console.log('framer-components.css', componentsCss.length, 'chars');
console.log('framer-fonts.css', fontCss.length, 'chars');
console.log('framer-breakpoints.css', breakpointCss.length, 'chars');
console.log('framer-hover-fallback.css', hoverRules.length, 'rules mirrored onto :hover');
