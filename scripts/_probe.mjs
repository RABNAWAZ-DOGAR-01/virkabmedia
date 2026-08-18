// TEMPORARY diagnostic — inspects the original mirror at runtime.
import { chromium } from 'playwright';

const URL = process.argv[2] || 'http://localhost:4180/shinta.framer.media/index.html';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const failed = [];
page.on('requestfailed', (r) => failed.push(r.url().slice(0, 100)));
await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(2500);

const hydrated = await page.evaluate(() => ({
  scripts: [...document.querySelectorAll('script[src]')].length,
  hasFramerRuntime: !!window.__framer_events || !!document.querySelector('[data-framer-hydrated]') || !!window.__framer_importFromPackage,
  bodyHeight: document.body.scrollHeight,
}));
console.log('hydration:', JSON.stringify(hydrated));
console.log('failed requests:', failed.length, failed.slice(0, 6));

// --- Footer transform at top vs after scrolling to bottom ---
const footerAt = async (y) => {
  await page.evaluate((yy) => window.scrollTo(0, yy), y);
  await page.waitForTimeout(900);
  return page.evaluate(() => {
    const f = document.querySelector('footer.framer-hyu1hp');
    const cs = getComputedStyle(f);
    const r = f.getBoundingClientRect();
    return { transform: cs.transform, opacity: cs.opacity, position: cs.position, top: Math.round(r.top), height: Math.round(r.height) };
  });
};
console.log('footer @top   :', JSON.stringify(await footerAt(0)));
console.log('footer @bottom:', JSON.stringify(await footerAt(999999)));

// --- Appear-animation elements: state before/after entering the viewport ---
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(600);
const appear = await page.evaluate(() => {
  const els = [...document.querySelectorAll('[data-framer-appear-id]')];
  return {
    count: els.length,
    sample: els.slice(0, 6).map((el) => {
      const cs = getComputedStyle(el);
      return {
        id: el.getAttribute('data-framer-appear-id'),
        name: el.getAttribute('data-framer-name'),
        opacity: cs.opacity,
        transform: cs.transform.slice(0, 60),
        transition: cs.transition.slice(0, 80),
      };
    }),
  };
});
console.log('appear elements:', JSON.stringify(appear, null, 1));

// --- Does the page define appear animations inline anywhere? ---
const inlineDefs = await page.evaluate(() => {
  const out = [];
  for (const s of document.querySelectorAll('script')) {
    const t = s.textContent || '';
    if (/appear|__framer/i.test(t)) out.push({ type: s.type || 'text/javascript', len: t.length, head: t.slice(0, 220) });
  }
  return out;
});
console.log('inline scripts mentioning appear/__framer:', JSON.stringify(inlineDefs, null, 1).slice(0, 2000));

// --- Sticky / scroll-pinned sections ---
const sticky = await page.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'sticky' || cs.position === 'fixed') {
      out.push({
        tag: el.tagName,
        cls: (el.className || '').toString().slice(0, 50),
        name: el.getAttribute('data-framer-name'),
        position: cs.position,
        top: cs.top,
        zIndex: cs.zIndex,
      });
    }
  }
  return out.slice(0, 20);
});
console.log('sticky/fixed elements:', JSON.stringify(sticky, null, 1));

await browser.close();
