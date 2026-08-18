// Compares the height of each top-level <section>/main child between the
// original mirror and the React app, so layout drift can be attributed to a
// specific section instead of just a whole-page height delta.
import { chromium } from 'playwright';

const REACT = 'http://localhost:4173';
const ORIGINAL = 'http://localhost:4180/shinta.framer.media';

const ROUTE_FILE = {
  '/': '/index.html',
  '/about-us': '/about-us.html',
  '/projects': '/projects.html',
  '/blog': '/blog.html',
  '/contact': '/contact.html',
  '/projects/bima': '/projects/bima.html',
  '/blog/why-good-copywriting-matters': '/blog/why-good-copywriting-matters.html',
  '/legal/privacy-policy': '/legal/privacy-policy.html',
};

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 900, height: 1112 },
  mobile: { width: 390, height: 844 },
};

// Identify sections by their data-framer-name (stable across the conversion),
// falling back to the first framer-* class.
const PROBE = () => {
  const out = [];
  const main = document.querySelector('main') || document.body;
  const walk = (el, depth) => {
    for (const c of el.children) {
      const r = c.getBoundingClientRect();
      const name = c.getAttribute('data-framer-name');
      const cls = (c.className || '').toString().split(/\s+/).find((x) => /^framer-[a-z0-9]+$/i.test(x)) || '';
      if (r.height > 0) out.push({ depth, name: name || cls || c.tagName, h: Math.round(r.height), w: Math.round(r.width), top: Math.round(r.top + window.scrollY) });
      if (depth < 1) walk(c, depth + 1);
    }
  };
  walk(main, 0);
  return out;
};

async function measure(page, url) {
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(800);
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(60);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1000);
  return page.evaluate(PROBE);
}

const vpName = process.argv[2] || 'mobile';
const routeArg = process.argv[3];
const vp = VIEWPORTS[vpName];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: vp });

for (const [route, file] of Object.entries(ROUTE_FILE)) {
  if (routeArg && route !== (routeArg === 'home' ? '/' : `/${routeArg}`)) continue;
  const o = await measure(page, ORIGINAL + file);
  const r = await measure(page, REACT + route);
  console.log(`\n=== ${vpName} ${route} ===`);
  const n = Math.max(o.length, r.length);
  for (let i = 0; i < n; i++) {
    const a = o[i];
    const b = r[i];
    const nameA = a ? `${'  '.repeat(a.depth)}${a.name}` : '—';
    const nameB = b ? b.name : '—';
    const d = a && b ? b.h - a.h : null;
    const flag = d !== null && Math.abs(d) > 8 ? `   <<< Δ${d}` : '';
    const mismatch = a && b && a.name !== b.name ? '  !!NAME' : '';
    console.log(`${nameA.padEnd(34)} orig=${String(a ? a.h : '-').padStart(6)} react=${String(b ? b.h : '-').padStart(6)}${flag}${mismatch}${a && b && a.name !== b.name ? ` (react:${nameB})` : ''}`);
  }
}
await browser.close();
