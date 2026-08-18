import { chromium } from 'playwright';
const REACT = 'http://localhost:4173';
const ORIGINAL = 'http://localhost:4180/shinta.framer.media';
const vp = { width: 1440, height: 900 };

const PROBE = () => {
  const footer = document.querySelector('footer');
  const nl = footer.querySelector('.framer-153v9t3');
  if (!nl) return { error: 'not found' };
  const cs = getComputedStyle(nl);
  const rows = [];
  const dumpImmediate = (el, label) => {
    rows.push(`${label}: childElementCount=${el.childElementCount} h=${Math.round(el.getBoundingClientRect().height)}`);
    for (const c of el.children) {
      const r = c.getBoundingClientRect();
      const ccs = getComputedStyle(c);
      rows.push(`   - <${c.tagName}> cls="${(c.className||'').toString().slice(0,60)}" h=${Math.round(r.height)} mt=${ccs.marginTop} mb=${ccs.marginBottom} pt=${ccs.paddingTop} pb=${ccs.paddingBottom} disp=${ccs.display} pos=${ccs.position}`);
    }
  };
  dumpImmediate(nl, 'Newsletter div');
  return {
    padding: cs.padding, boxSizing: cs.boxSizing, height: cs.height, minHeight: cs.minHeight,
    rows,
    outerHTML_len: nl.outerHTML.length,
  };
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: vp });
await page.goto(ORIGINAL + '/about-us.html', { waitUntil: 'load' });
await page.waitForTimeout(1000);
const o = await page.evaluate(PROBE);
await page.goto(REACT + '/about-us', { waitUntil: 'load' });
await page.waitForTimeout(1000);
const r = await page.evaluate(PROBE);
await browser.close();

console.log('=== ORIGINAL ===');
console.log('padding:', o.padding, 'boxSizing', o.boxSizing, 'height', o.height, 'minHeight', o.minHeight);
console.log(o.rows.join('\n'));
console.log('\n=== REACT ===');
console.log('padding:', r.padding, 'boxSizing', r.boxSizing, 'height', r.height, 'minHeight', r.minHeight);
console.log(r.rows.join('\n'));
