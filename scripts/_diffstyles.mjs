// TEMPORARY diagnostic — walks the same subtree on the original mirror and
// the React app and reports the first computed-style differences.
//   node scripts/_diffstyles.mjs <slug> <width> "<selector>" [maxReports]
import { chromium } from 'playwright';

const slug = process.argv[2] || 'home';
const width = Number(process.argv[3] || 390);
const selector = process.argv[4];
const maxReports = Number(process.argv[5] || 12);

const FILE = { home: '/index.html', blog: '/blog.html', contact: '/contact.html', 'about-us': '/about-us.html', projects: '/projects.html' };
const reactUrl = `http://localhost:4173${slug === 'home' ? '/' : '/' + slug}`;
const origUrl = `http://localhost:4180/shinta.framer.media${FILE[slug]}`;

const PROPS = [
  'display', 'position', 'width', 'height', 'minWidth', 'maxWidth', 'flexDirection',
  'flexGrow', 'flexShrink', 'flexBasis', 'alignItems', 'justifyContent', 'gap',
  'padding', 'margin', 'fontSize', 'lineHeight', 'whiteSpace', 'gridTemplateColumns',
  'order', 'overflow', 'transform', 'writingMode', 'wordBreak',
];

const extract = (sel, props) => {
  const root = document.querySelector(sel);
  if (!root) return null;
  // Flatten display:contents wrappers so the original's hydrated tree and the
  // React tree (which keeps every ssr-variant) line up node for node.
  const kids = (el) => {
    const out = [];
    for (const c of el.children) {
      if (getComputedStyle(c).display === 'contents') out.push(...kids(c));
      else out.push(c);
    }
    return out;
  };
  const out = [];
  const walk = (el, path, depth) => {
    if (depth > 7) return;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const style = {};
    for (const p of props) style[p] = cs[p];
    out.push({
      path,
      tag: el.tagName.toLowerCase(),
      cls: (el.className || '').toString().split(' ').filter((c) => c.startsWith('framer-')).slice(0, 2).join(' '),
      name: el.getAttribute('data-framer-name') || '',
      w: Math.round(r.width),
      h: Math.round(r.height),
      style,
    });
    kids(el).forEach((c, i) => walk(c, `${path}/${i}`, depth + 1));
  };
  walk(root, '', 0);
  return out;
};

const browser = await chromium.launch();
async function grab(url) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1600);
  const out = await page.evaluate(([s, p]) => window.__x(s, p), [selector, PROPS]).catch(async () => {
    await page.addScriptTag({ content: `window.__x = ${extract.toString()}` });
    return page.evaluate(([s, p]) => window.__x(s, p), [selector, PROPS]);
  });
  await page.close();
  return out;
}
// addScriptTag path is the reliable one; do it up front.
async function grab2(url) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1600);
  await page.addScriptTag({ content: `window.__x = ${extract.toString()}` });
  const out = await page.evaluate(([s, p]) => window.__x(s, p), [selector, PROPS]);
  await page.close();
  return out;
}

const [o, r] = await Promise.all([grab2(origUrl), grab2(reactUrl)]);
if (!o || !r) {
  console.log('selector not found', { orig: !!o, react: !!r });
} else {
  console.log(`nodes: orig=${o.length} react=${r.length}\n`);
  const byPath = new Map(r.map((n) => [n.path, n]));
  let reports = 0;
  for (const a of o) {
    const b = byPath.get(a.path);
    if (!b) continue;
    const diffs = PROPS.filter((p) => a.style[p] !== b.style[p]);
    const sizeDiff = Math.abs(a.h - b.h) > 6 || Math.abs(a.w - b.w) > 6;
    if (!diffs.length && !sizeDiff) continue;
    if (reports++ >= maxReports) break;
    console.log(`${a.path || '(root)'}  <${a.tag} class="${a.cls}" name="${a.name}">`);
    console.log(`   size  orig ${a.w}x${a.h}   react ${b.w}x${b.h}`);
    for (const p of diffs) console.log(`   ${p}: orig="${a.style[p]}"  react="${b.style[p]}"`);
    console.log();
  }
  if (!reports) console.log('no differences found');
}
await browser.close();
