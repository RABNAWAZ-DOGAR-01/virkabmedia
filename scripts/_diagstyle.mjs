// Deep-dive: for a given data-framer-name path, dump computed styles of that
// element and its text-bearing descendants on both the original and React
// pages, to find exactly which CSS property diverges.
import { chromium } from 'playwright';

const REACT = 'http://localhost:4173';
const ORIGINAL = 'http://localhost:4180/shinta.framer.media';

const ROUTE_FILE = {
  '/': '/index.html',
  '/about-us': '/about-us.html',
};

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 900, height: 1112 },
  mobile: { width: 390, height: 844 },
};

const vpName = process.argv[2] || 'mobile';
const route = process.argv[3] === 'about-us' ? '/about-us' : '/';
const sectionName = process.argv[4] || 'Our mission';

const PROBE = (sectionName) => {
  const main = document.querySelector('main') || document.body;
  const section = [...main.querySelectorAll('[data-framer-name]')].find((e) => e.getAttribute('data-framer-name') === sectionName);
  if (!section) return { error: 'not found', names: [...main.querySelectorAll('[data-framer-name]')].map(e=>e.getAttribute('data-framer-name')).slice(0,40) };
  const out = [];
  const dump = (el, depth) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const cls = (el.className || '').toString().split(/\s+/).filter(c=>/^framer-/.test(c)).join('.');
    const text = el.childNodes.length && el.childNodes[0].nodeType === 3 ? el.childNodes[0].textContent.trim().slice(0, 30) : '';
    out.push({
      depth, tag: el.tagName, cls, text,
      w: Math.round(r.width), h: Math.round(r.height),
      fontSize: cs.fontSize, lineHeight: cs.lineHeight, padding: cs.padding,
      display: cs.display, flexDirection: cs.flexDirection, gap: cs.gap,
      whiteSpace: cs.whiteSpace,
    });
    for (const c of el.children) dump(c, depth + 1);
  };
  dump(section, 0);
  return { out };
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
  return page.evaluate(PROBE, sectionName);
}

const vp = VIEWPORTS[vpName];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: vp });
const o = await measure(page, ORIGINAL + ROUTE_FILE[route]);
const r = await measure(page, REACT + route);
await browser.close();

if (o.error) { console.log('ORIG not found. Available names:', o.names); }
if (r.error) { console.log('REACT not found. Available names:', r.names); }
if (o.error || r.error) process.exit(1);

const n = Math.max(o.out.length, r.out.length);
console.log(`=== ${vpName} ${route} "${sectionName}" ===`);
for (let i = 0; i < n; i++) {
  const a = o.out[i], b = r.out[i];
  const label = a ? `${'  '.repeat(a.depth)}${a.tag}.${a.cls} "${a.text}"` : '(missing in orig)';
  console.log(label);
  console.log(`   orig : w=${a?.w} h=${a?.h} font=${a?.fontSize} lh=${a?.lineHeight} pad=${a?.padding} disp=${a?.display} ws=${a?.whiteSpace}`);
  console.log(`   react: w=${b?.w} h=${b?.h} font=${b?.fontSize} lh=${b?.lineHeight} pad=${b?.padding} disp=${b?.display} ws=${b?.whiteSpace}`);
}
