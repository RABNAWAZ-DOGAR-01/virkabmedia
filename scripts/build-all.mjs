import fs from 'fs';
import path from 'path';
import { loadDom, nodeToJsx, usedImages } from './lib.mjs';
import { pages, notFoundPage } from './pages.mjs';

function writeComponent(el, outFile, componentName) {
  const jsx = nodeToJsx(el);
  const body = `// AUTO-GENERATED from the original Framer export — regenerate via scripts/build-all.mjs, do not hand-edit.\nexport default function ${componentName}() {\n  return (\n    ${jsx}\n  );\n}\n`;
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, body, 'utf8');
  return jsx.length;
}

// --- Shared chrome (nav + footer), sourced once from the home page ---
const homeDoc = loadDom(pages[0].file);
writeComponent(homeDoc.querySelector("nav[data-framer-name='Desktop']"), 'src/generated/NavDesktop.jsx', 'NavDesktop');
writeComponent(homeDoc.querySelector("nav[data-framer-name='Phone']"), 'src/generated/NavPhone.jsx', 'NavPhone');
const footers = homeDoc.querySelectorAll("footer[data-framer-name='Footer']");
writeComponent(footers[0], 'src/generated/FooterDesktop.jsx', 'FooterDesktop');
writeComponent(footers[1], 'src/generated/FooterPhone.jsx', 'FooterPhone');
console.log('wrote nav + footer chrome');

// --- Per-page main content, plus the icon sprite every page carries ---
// Framer resolves icons (arrows, socials, UI glyphs) against a per-page
// `#svg-templates` sprite sheet of `<svg id="…">` definitions, referenced
// elsewhere in that page's markup via `<use href="#…">`. Each page only
// ships the subset of icons it actually uses, so the union across every
// page is collected here (deduped by id) into one sprite every route can
// draw from — otherwise a page reusing an icon id defined only on another
// page would render an empty glyph.
const manifest = [];
const iconDefs = new Map();
let notFoundRootClass = '';
for (const p of [...pages, { ...notFoundPage, route: null }]) {
  const doc = loadDom(p.file);
  const main = doc.querySelector("main[data-framer-name='Main']");
  if (!main) {
    console.error('MISSING main for', p.file);
    continue;
  }
  const title = doc.querySelector('title')?.textContent || 'Shinta';
  const description = doc.querySelector('meta[name=description]')?.getAttribute('content') || '';
  const outFile = `src/generated/pages/${p.name}Content.jsx`;
  const len = writeComponent(main, outFile, `${p.name}Content`);
  // Framer scopes every page's component CSS under that page's own
  // `[data-framer-root]` class list (e.g. `.framer-V7F88 .framer-18yvwic{…}`)
  // — it's a different class per page/route, not a single shared one. main
  // is rendered standalone here, so each page's own root class list rides
  // along in the manifest and gets re-applied as an ancestor wrapper (see
  // Page.jsx); otherwise every page's rules but the one whose class got
  // hardcoded would simply never match anything.
  const rootClass = doc.querySelector('[data-framer-root]')?.className || '';
  // The 404 page is rendered via App.jsx's catch-all route, not a manifest
  // entry with a real path — leaving it out here avoids an unroutable
  // `route: null` entry alongside the real routes.
  if (p.route) manifest.push({ route: p.route, name: p.name, title, description, rootClass, file: `./generated/pages/${p.name}Content.jsx` });
  else notFoundRootClass = rootClass;
  console.log('wrote', outFile, len, 'chars');

  const spriteContainer = doc.getElementById('svg-templates');
  if (spriteContainer) {
    for (const el of spriteContainer.children) {
      if (el.tagName.toLowerCase() === 'svg' && el.id && !iconDefs.has(el.id)) {
        iconDefs.set(el.id, nodeToJsx(el, { rewriteImages: false }));
      }
    }
  }
}

fs.writeFileSync('src/generated/manifest.json', JSON.stringify(manifest, null, 2), 'utf8');
fs.writeFileSync('src/generated/notFoundMeta.json', JSON.stringify({ rootClass: notFoundRootClass }, null, 2), 'utf8');

const spriteJsx = [...iconDefs.values()].join('\n    ');
fs.writeFileSync(
  'src/generated/IconSprite.jsx',
  `// AUTO-GENERATED from the original Framer export — regenerate via scripts/build-all.mjs, do not hand-edit.\n` +
  `// Visually-hidden sprite sheet; render once so every page's <use href="#…"> icons resolve.\n` +
  `export default function IconSprite() {\n  return (\n    <div id="svg-templates" style={{ position: 'absolute', overflow: 'hidden', bottom: 0, left: 0, width: 0, height: 0, zIndex: 0, contain: 'strict' }} aria-hidden="true">\n    ${spriteJsx}\n    </div>\n  );\n}\n`,
  'utf8',
);
console.log('wrote IconSprite.jsx with', iconDefs.size, 'unique icons');

// --- Copy every referenced image from the mirrored framerusercontent.com folder ---
// Plus the two head icons (favicon + apple-touch-icon), which live outside any
// <main>/<nav>/<footer> element the JSX walker visits.
usedImages.add('ocZx1fZVRNfygIeYTbGhL94tU.png');
usedImages.add('1qQIJeP2A8Vsp2sDcPONAhv7a4.png');
usedImages.add('coxQ8PcmIiNjz4jsGum1gSLeT0A.jpg');

const srcDir = './framerusercontent.com/images';
const destDir = 'public/images';
fs.mkdirSync(destDir, { recursive: true });
let copied = 0;
let missing = [];
for (const file of usedImages) {
  const from = path.join(srcDir, file);
  const to = path.join(destDir, file);
  if (fs.existsSync(from)) {
    fs.copyFileSync(from, to);
    copied++;
  } else {
    missing.push(file);
  }
}
console.log(`copied ${copied}/${usedImages.size} images`);
if (missing.length) {
  console.log('MISSING (not found in mirror):', missing.length);
  missing.forEach((m) => console.log('  ', m));
}
