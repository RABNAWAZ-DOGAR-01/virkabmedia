// Reverse-engineers the live Framer runtime's continuous animations by
// sampling relevant DOM/CSS properties at several points in time.
import { chromium } from 'playwright';
const ORIGINAL = 'http://localhost:4180/shinta.framer.media';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(ORIGINAL + '/index.html', { waitUntil: 'load' });
await page.waitForTimeout(500);

console.log('=== Hero textPath startOffset over time ===');
for (let i = 0; i < 5; i++) {
  const v = await page.evaluate(() => {
    const tp = document.querySelector('textPath');
    return tp ? tp.getAttribute('startOffset') : null;
  });
  console.log(`t=${i * 400}ms  startOffset=${v}`);
  await page.waitForTimeout(400);
}

console.log('\n=== Logos ticker <ul> transform over time ===');
for (let i = 0; i < 5; i++) {
  const v = await page.evaluate(() => {
    const ul = document.querySelector('.ticker-item')?.closest('ul');
    return ul ? getComputedStyle(ul).transform : null;
  });
  console.log(`t=${i * 400}ms  transform=${v}`);
  await page.waitForTimeout(400);
}

console.log('\n=== ticker <ul> item count (for duplication/seamless loop) ===');
const itemCount = await page.evaluate(() => document.querySelectorAll('.ticker-item').length);
console.log('ticker-item count:', itemCount);

await browser.close();
