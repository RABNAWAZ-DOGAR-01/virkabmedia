import { chromium } from 'playwright';
const ORIGINAL = 'http://localhost:4180/shinta.framer.media';
const ROUTE_FILE = { '/': '/index.html', '/contact': '/contact.html' };
const VIEWPORTS = { mobile: { width: 390, height: 844 } };

const OVERFLOW_PROBE = () => {
  const docW = document.documentElement.clientWidth;
  const bad = [];
  for (const el of document.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const right = r.right + window.scrollX;
    const left = r.left + window.scrollX;
    if (right > docW + 1 || left < -1) {
      bad.push({ tag: el.tagName, cls: (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').toString().slice(0, 90), left: Math.round(left), right: Math.round(right), w: Math.round(r.width) });
    }
  }
  const seen = new Set();
  return bad.filter((b) => { const k = `${b.left}|${b.right}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 15);
};

const browser = await chromium.launch();
for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  const page = await browser.newPage({ viewport: vp });
  for (const [route, file] of Object.entries(ROUTE_FILE)) {
    await page.goto(ORIGINAL + file, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(1200);
    const ovf = await page.evaluate(OVERFLOW_PROBE);
    console.log(`\n${vpName} ${route} (ORIGINAL) overflow:`);
    for (const b of ovf) console.log(`  ${b.tag}.${b.cls} L=${b.left} R=${b.right} W=${b.w}`);
  }
  await page.close();
}
await browser.close();
