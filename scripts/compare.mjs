// Side-by-side visual comparison of the React app against the original
// Framer export, at every breakpoint.
//
// Needs both servers running:
//   node scripts/serve-original.mjs     # :4180  the untouched mirror
//   npm run preview                     # :4173  the built React app
//
//   node scripts/compare.mjs [outDir] [route ...]
//
// Writes `<viewport>_<route>__orig.png` / `__react.png` pairs so the two can
// be flipped between. Each page is scrolled all the way down and back up
// before capture, so scroll-triggered reveals have fired on both sides and
// the screenshots compare settled states rather than mid-animation ones.
import { chromium } from 'playwright';
import fs from 'fs';

const REACT = 'http://localhost:4173';
const ORIGINAL = 'http://localhost:4180/shinta.framer.media';

// React route -> original mirror file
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

const outDir = process.argv[2] || '.compare-output';
// Routes are passed as bare slugs ("home", "blog", "projects/bima") rather
// than paths — a leading "/" gets rewritten to a Windows path by Git Bash's
// argument mangling before node ever sees it.
const toRoute = (arg) => (arg === 'home' ? '/' : `/${arg.replace(/^\/+/, '')}`);
const routes = process.argv.length > 3 ? process.argv.slice(3).map(toRoute) : Object.keys(ROUTE_FILE);
fs.mkdirSync(outDir, { recursive: true });

async function capture(page, url, file) {
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1200);
  // Walk the whole page so scroll-triggered reveals fire, then return to top.
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(70);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1400);
  await page.screenshot({ path: file, fullPage: true });
  return height;
}

const browser = await chromium.launch();
for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  const page = await browser.newPage({ viewport: vp });
  for (const route of routes) {
    const slug = route === '/' ? 'home' : route.replace(/\//g, '_').slice(1);
    const oh = await capture(page, ORIGINAL + ROUTE_FILE[route], `${outDir}/${vpName}_${slug}__orig.png`);
    const rh = await capture(page, REACT + route, `${outDir}/${vpName}_${slug}__react.png`);
    const delta = rh - oh;
    const flag = Math.abs(delta) > Math.max(200, oh * 0.04) ? '  <-- HEIGHT MISMATCH' : '';
    console.log(`${vpName.padEnd(7)} ${route.padEnd(38)} orig=${String(oh).padStart(6)}  react=${String(rh).padStart(6)}  Δ=${String(delta).padStart(6)}${flag}`);
  }
  await page.close();
}
await browser.close();
console.log(`\nPairs written to ${outDir}/`);
