// TEMPORARY diagnostic — compares the box geometry of a container's children
// between the original mirror and the React app to locate layout divergence.
//   node scripts/_diffsections.mjs <route-slug> <width> "<container selector>"
import { chromium } from 'playwright';

const slug = process.argv[2] || 'home';
const width = Number(process.argv[3] || 390);
const selector = process.argv[4] || 'main';

const FILE = { home: '/index.html', blog: '/blog.html', contact: '/contact.html', 'about-us': '/about-us.html', projects: '/projects.html' };
const reactUrl = `http://localhost:4173${slug === 'home' ? '/' : '/' + slug}`;
const origUrl = `http://localhost:4180/shinta.framer.media${FILE[slug]}`;

const browser = await chromium.launch();

async function boxes(url) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1500);
  const out = await page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return null;
    return [...root.children].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        cls: (el.className || '').toString().split(' ').filter((c) => c.startsWith('framer-')).slice(0, 2).join(' '),
        name: el.getAttribute('data-framer-name') || '',
        top: Math.round(r.top + window.scrollY),
        h: Math.round(r.height),
      };
    });
  }, selector);
  await page.close();
  return out;
}

const [o, r] = await Promise.all([boxes(origUrl), boxes(reactUrl)]);
if (!o || !r) {
  console.log('selector not found:', { orig: !!o, react: !!r });
} else {
  console.log(`${selector} children @${width}px — orig=${o.length} react=${r.length}\n`);
  console.log('  #  name/class                              origH   reactH      Δ');
  const n = Math.max(o.length, r.length);
  for (let i = 0; i < n; i++) {
    const a = o[i];
    const b = r[i];
    const label = (a?.name || a?.cls || b?.name || b?.cls || '?').slice(0, 38);
    const ah = a ? a.h : 0;
    const bh = b ? b.h : 0;
    const d = bh - ah;
    const flag = Math.abs(d) > 8 ? ' <--' : '';
    console.log(`  ${String(i).padStart(2)}  ${label.padEnd(38)} ${String(ah).padStart(6)}  ${String(bh).padStart(6)} ${String(d).padStart(6)}${flag}`);
  }
}
await browser.close();
