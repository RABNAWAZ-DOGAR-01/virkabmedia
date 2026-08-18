import { JSDOM } from 'jsdom';
import fs from 'fs';
import path from 'path';

// ---------- attribute name mapping ----------
const ATTR_MAP = {
  class: 'className',
  for: 'htmlFor',
  tabindex: 'tabIndex',
  readonly: 'readOnly',
  maxlength: 'maxLength',
  minlength: 'minLength',
  autofocus: 'autoFocus',
  autocomplete: 'autoComplete',
  autoplay: 'autoPlay',
  crossorigin: 'crossOrigin',
  contenteditable: 'contentEditable',
  srcset: 'srcSet',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
  frameborder: 'frameBorder',
  allowfullscreen: 'allowFullScreen',
  novalidate: 'noValidate',
  enctype: 'encType',
  formaction: 'formAction',
  spellcheck: 'spellCheck',
  playsinline: 'playsInline',
  itemscope: 'itemScope',
  itemprop: 'itemProp',
  itemtype: 'itemType',
  usemap: 'useMap',
  accesskey: 'accessKey',
  xmlns: 'xmlns',
};

const BOOLEAN_ATTRS = new Set([
  'disabled', 'checked', 'required', 'multiple', 'selected', 'readOnly',
  'autoFocus', 'autoPlay', 'controls', 'loop', 'muted', 'hidden', 'default',
  'open', 'reversed', 'itemScope', 'allowFullScreen', 'noValidate',
]);

function mapAttrName(name) {
  if (name.startsWith('data-') || name.startsWith('aria-')) return name;
  if (ATTR_MAP[name]) return ATTR_MAP[name];
  if (name.includes(':')) {
    // xlink:href -> xlinkHref, xml:lang -> xmlLang
    const [ns, rest] = name.split(':');
    return ns + rest[0].toUpperCase() + rest.slice(1);
  }
  if (name.includes('-')) {
    return name.split('-').map((p, i) => (i === 0 ? p : p[0].toUpperCase() + p.slice(1))).join('');
  }
  return name;
}

// ---------- style string -> object literal text ----------
export function styleToObjectLiteral(styleStr) {
  const entries = [];
  styleStr.split(';').forEach((decl) => {
    const idx = decl.indexOf(':');
    if (idx === -1) return;
    let prop = decl.slice(0, idx).trim();
    let value = decl.slice(idx + 1).trim();
    if (!prop || !value) return;
    let key;
    if (prop.startsWith('--')) {
      key = prop; // keep custom property literally
    } else if (prop.startsWith('-webkit-')) {
      key = 'Webkit' + camelCase(prop.slice(8));
    } else if (prop.startsWith('-moz-')) {
      key = 'Moz' + camelCase(prop.slice(5));
    } else if (prop.startsWith('-ms-')) {
      key = 'ms' + camelCase(prop.slice(4));
    } else {
      key = prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    }
    entries.push(`${JSON.stringify(key)}: ${JSON.stringify(value)}`);
  });
  return `{${entries.join(', ')}}`;
}

function camelCase(str) {
  return str.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
}

// ---------- appear-animation neutralization ----------
// Framer SSR renders every "appear"/hover-reveal element in its
// pre-animation state (opacity: 0(.001) with a transform offset) and
// relies on the Framer/Motion JS runtime — running client-side, keyed off
// `data-framer-appear-id` and IntersectionObserver — to animate each one
// to its resting state. This app doesn't ship that runtime.
//
// An earlier version of this function force-settled every such element to
// `opacity:1;transform:none` at generation time, on the theory that
// "nothing invisible or offset" beats a missing animation. In practice
// that's wrong for BOTH cases it collapses together:
//   - Scroll-reveal elements (the vast majority — cards, images, section
//     headings) were meant to fade/scale *into* that resting state once
//     scrolled into view; forcing it permanently skips the animation
//     entirely instead of restoring it.
//   - Hover-only reveals (e.g. the desktop nav links' glow-pill swap) were
//     never meant to be visible at rest at all — forcing them to
//     opacity:1 makes a hover-only element permanently visible, which
//     reads as a rendering artifact (a stray blurred white smear behind
//     nav text).
// The original per-element opacity/transform values are exactly the
// information a reveal system needs and can't be reconstructed once
// discarded, so this now preserves them untouched and pushes the
// visibility decision to runtime (see src/hooks/useScrollReveal.js and
// useAmbientMotion.js's hover-glow CSS), matching every other
// runtime-only Framer behaviour this app restores via a hook rather than
// by baking a guess into the generated markup.
export function neutralizeAppearStyle(styleStr) {
  return styleStr;
}

// ---------- image path rewriting ----------
export function rewriteImageUrl(url) {
  if (!url) return url;
  const m = url.match(/framerusercontent\.com\/images\/([^"')\s?]+)/);
  if (m) return `/images/${m[1]}`;
  return url;
}

export const usedImages = new Set();

function rewriteUrlsInText(text) {
  return text.replace(/(?:https?:)?(?:\/\/)?(?:\.\.\/)*framerusercontent\.com\/images\/([^\s"'()?]+)/g, (full, file) => {
    usedImages.add(file);
    return `/images/${file}`;
  });
}

// ---------- JSX serialization ----------
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
// Attributes that carry no meaning once Framer's runtime is gone AND are
// never used as CSS selectors, so removing them can't change rendering.
//
// Be very conservative about adding to this list: many `data-framer-*`
// attributes look like runtime metadata but are actually styling hooks —
// `data-framer-component-type` alone is referenced by ~130 rules in the
// generated CSS (it drives the whole text system: font family/size,
// line-height, text alignment, display). Dropping one of those silently
// changes layout everywhere. Verify with:
//   grep -o '\[data-attr-name' src/styles/framer-components.css | wc -l
// `data-framer-appear-id` has no CSS references but is deliberately kept:
// it's the key the appear-animation runtime matches elements on.
const DROP_ATTRS = new Set([
  'data-code-component-plugin-id',
  'data-framer-preserve-params',
  // Editor-only geometry metadata; also not valid DOM attributes.
  'parentsize',
  '_constraints',
  'rotation',
  'shadows',
]);

let uidCounter = 0;
function nextKey() { return 'k' + (uidCounter++).toString(36); }

// Framer's `srcset`/`sizes` reference multiple resolution variants of the
// same source image. HTTrack only mirrored one variant per image (renamed
// with a disambiguating suffix) and rewrote plain `src`/`href` attributes to
// match it, but left `srcset` URLs unrewritten and unmirrored. Rather than
// serve broken srcset candidates, we drop responsive variants and rely on
// the single already-correct `src`.
const DROP_IMG_ATTRS = new Set(['srcset', 'sizes']);

export function nodeToJsx(node, { rewriteImages = true } = {}) {
  const win = node.ownerDocument.defaultView;
  const out = [];
  serialize(node, out, win, rewriteImages);
  return out.join('');
}

function serialize(node, out, win, rewriteImages) {
  const NODE = win;
  if (node.nodeType === 8) return; // comment: drop (React SSR hydration markers)
  if (node.nodeType === 3) {
    let text = node.textContent;
    if (!text || !text.trim()) {
      if (text) out.push(text.replace(/[{}]/g, (c) => `{'${c}'}`));
      return;
    }
    text = text.replace(/[{}]/g, (c) => `{'${c}'}`);
    out.push(text);
    return;
  }
  if (node.nodeType !== 1) return;

  const isSvg = node.namespaceURI === 'http://www.w3.org/2000/svg';
  let tag = isSvg ? node.tagName : node.tagName.toLowerCase();
  if (tag === '!doctype') return;
  // <use href="#id"> icons resolve against the page's #svg-templates sprite
  // sheet (see extract-icons.mjs) — no need to special-case them here.

  const attrs = [];
  let styleStr = null;
  for (const attr of Array.from(node.attributes)) {
    let name = attr.name;
    let value = attr.value;
    if (DROP_ATTRS.has(name) || DROP_IMG_ATTRS.has(name)) continue;
    if (name === 'style') { styleStr = value; continue; }
    if (rewriteImages) value = rewriteUrlsInText(value);
    if (name === 'xmlns') continue; // implicit in JSX/React SVG
    // React warns if `value` is set on a form field with no `onChange`
    // handler ("you provided a value prop without an onChange handler").
    // These generated form fields are plain static/uncontrolled markup
    // (see useFormEnhancement for how they're wired up), so `value`
    // becomes `defaultValue`, matching the original's uncontrolled intent.
    if (name === 'value' && (tag === 'input' || tag === 'textarea')) name = 'defaultValue';
    const jsxName = mapAttrName(name);
    if (value === '' && BOOLEAN_ATTRS.has(jsxName)) {
      // A real HTML boolean attribute (e.g. `<input required>`): presence
      // alone means true, exactly like the bare-name JSX shorthand.
      attrs.push(jsxName);
    } else if (value === '') {
      // An attribute that's merely empty (`alt=""`, the stray `value` Framer
      // leaves on its form inputs, …) is not boolean — `attr={true}` would
      // literally render the string "true" instead of an empty value.
      attrs.push(`${jsxName}={""}`);
    } else {
      // Use a {"..."} JS-expression string, not a bare "..." literal: JSX's
      // bare-quote attribute form follows HTML rules (no backslash escapes),
      // so any value containing a literal quote would otherwise break parsing.
      attrs.push(`${jsxName}={${JSON.stringify(value)}}`);
    }
  }
  if (styleStr != null) {
    let s = styleStr;
    if (rewriteImages) s = rewriteUrlsInText(s);
    s = neutralizeAppearStyle(s);
    attrs.push(`style={${styleToObjectLiteral(s)}}`);
  }
  const attrStr = attrs.length ? ' ' + attrs.join(' ') : '';

  if (VOID_TAGS.has(tag) && !node.childNodes.length) {
    out.push(`<${tag}${attrStr} />`);
    return;
  }
  if (!node.childNodes.length) {
    out.push(`<${tag}${attrStr} />`);
    return;
  }
  out.push(`<${tag}${attrStr}>`);
  for (const child of Array.from(node.childNodes)) {
    serialize(child, out, win, rewriteImages);
  }
  out.push(`</${tag}>`);
}

export function loadDom(file) {
  const html = fs.readFileSync(file, 'utf8');
  const dom = new JSDOM(html);
  return dom.window.document;
}

export function extractCssBlocks(doc) {
  const result = {};
  for (const style of doc.querySelectorAll('style')) {
    if (style.hasAttribute('data-framer-font-css')) result.font = style.textContent;
    else if (style.hasAttribute('data-framer-breakpoint-css')) result.breakpoint = style.textContent;
    else if (style.hasAttribute('data-framer-css-ssr-minified')) result.main = style.textContent;
  }
  return result;
}
