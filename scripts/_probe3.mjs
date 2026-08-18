// TEMPORARY diagnostic — compares visible text of a section between sites.
import { chromium } from 'playwright';

const sel = process.argv[2] || 'section[data-framer-name="Our mission"]';
const width = Number(process.argv[3] || 390);
const browser = await chromium.launch();

async function look(url) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1600);
  const out = await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const variants = [...el.querySelectorAll('.ssr-variant')].map((v) => ({
      cls: v.className,
      visible: v.offsetParent !== null || getComputedStyle(v).display !== 'none',
      display: getComputedStyle(v).display,
      text: (v.textContent || '').trim().slice(0, 45),
    }));
    return { text: el.innerText.replace(/\s+/g, ' ').trim().slice(0, 300), variants };
  }, s => s, sel).catch(() => null);
  await page.close();
  return out;
}

async function look2(url) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1600);
  const out = await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const variants = [...el.querySelectorAll('.ssr-variant')].map((v) => ({
      cls: v.className,
      display: getComputedStyle(v).display,
      text: (v.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40),
    }));
    return { text: el.innerText.replace(/\s+/g, ' ').trim().slice(0, 320), variants };
  }, sel);
  await page.close();
  return out;
}

const o = await look2(`http://localhost:4180/shinta.framer.media/index.html`);
const r = await look2(`http://localhost:4173/`);
console.log('=== ORIGINAL ===');
console.log('text:', o?.text);
console.log('ssr-variants:', o?.variants.length);
o?.variants.forEach((v) => console.log(`   [${v.display}] "${v.cls}" :: ${v.text}`));
console.log('\n=== REACT ===');
console.log('text:', r?.text);
console.log('ssr-variants:', r?.variants.length);
r?.variants.forEach((v) => console.log(`   [${v.display}] "${v.cls}" :: ${v.text}`));
await browser.close();
