// Ad-hoc diagnostic: loads every route in the React app at 3 viewports and
// reports console errors, failed requests, horizontal overflow, and the
// widest offending elements. Compares page height against the original.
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

const OVERFLOW_PROBE = () => {
  const docW = document.documentElement.clientWidth;
  const bad = [];
  for (const el of document.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const right = r.right + window.scrollX;
    const left = r.left + window.scrollX;
    if (right > docW + 1 || left < -1) {
      bad.push({
        tag: el.tagName,
        cls: (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').toString().slice(0, 90),
        left: Math.round(left),
        right: Math.round(right),
        w: Math.round(r.width),
      });
    }
  }
  // keep only the outermost offenders (dedupe by rounded geometry)
  const seen = new Set();
  return bad.filter((b) => {
    const k = `${b.left}|${b.right}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 12);
};

async function load(page, url) {
  const issues = [];
  const onConsole = (m) => { if (['error', 'warning'].includes(m.type())) issues.push(`[${m.type()}] ${m.text().slice(0, 200)}`); };
  const onErr = (e) => issues.push(`[pageerror] ${e.message.slice(0, 200)}`);
  const onFail = (r) => issues.push(`[requestfailed] ${r.url().slice(0, 140)}`);
  page.on('console', onConsole);
  page.on('pageerror', onErr);
  page.on('requestfailed', onFail);
  await page.goto(url, { waitUntil: 'load', timeout: 60000 }).catch((e) => issues.push(`[goto] ${e.message.slice(0, 120)}`));
  await page.waitForTimeout(800);
  const scanH = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < scanH; y += 600) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(60);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1000);
  const info = await page.evaluate(() => ({
    scrollH: document.documentElement.scrollHeight,
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  }));
  const overflow = await page.evaluate(OVERFLOW_PROBE);
  page.off('console', onConsole);
  page.off('pageerror', onErr);
  page.off('requestfailed', onFail);
  return { issues, info, overflow };
}

const browser = await chromium.launch();
const only = process.argv[2];
for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  if (only && only !== vpName) continue;
  const page = await browser.newPage({ viewport: vp });
  for (const [route, file] of Object.entries(ROUTE_FILE)) {
    const r = await load(page, REACT + route);
    const o = await load(page, ORIGINAL + file);
    const dh = r.info.scrollH - o.info.scrollH;
    const flag = Math.abs(dh) > Math.max(200, o.info.scrollH * 0.05) ? ' <-- HEIGHT' : '';
    const ovf = r.info.scrollW > r.info.clientW ? ` <-- H-OVERFLOW ${r.info.scrollW}>${r.info.clientW}` : '';
    console.log(`\n${vpName} ${route}  react=${r.info.scrollH} orig=${o.info.scrollH} Δ=${dh}${flag}${ovf}`);
    if (r.issues.length) console.log('  console:', [...new Set(r.issues)].slice(0, 6).join('\n            '));
    if (r.overflow.length) {
      console.log('  overflowing els:');
      for (const b of r.overflow) console.log(`    ${b.tag}.${b.cls} L=${b.left} R=${b.right} W=${b.w}`);
    }
  }
  await page.close();
}
await browser.close();
