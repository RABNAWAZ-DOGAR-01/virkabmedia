// Scans every visible link/button on a page and checks whether the point
// at its own center actually hit-tests back to itself (or a descendant) —
// catches invisible overlapping elements silently intercepting clicks,
// like the header-container bug found manually.
import { chromium } from 'playwright';

const REACT = 'http://localhost:4173';
const ROUTES = ['/', '/about-us', '/projects', '/blog', '/contact', '/projects/bima', '/blog/why-good-copywriting-matters', '/legal/privacy-policy'];
const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 900, height: 1112 },
  mobile: { width: 390, height: 844 },
};

const PROBE = () => {
  const results = [];
  const clickable = document.querySelectorAll('a, button, [role="button"], input, textarea, [tabindex]');
  for (const el of clickable) {
    if (getComputedStyle(el).pointerEvents === 'none') continue;
    // skip elements inside a closed/hidden interactive panel (pointer-events:none ancestor)
    if (el.closest('[style*="pointer-events: none"]')) continue;
    let ancestorBlocked = false;
    for (let a = el.parentElement; a; a = a.parentElement) {
      if (getComputedStyle(a).pointerEvents === 'none') { ancestorBlocked = true; break; }
    }
    if (ancestorBlocked) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) continue;
    const cx = Math.min(Math.max(r.left + r.width / 2, 0), window.innerWidth - 1);
    const cy = Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1);
    const hit = document.elementFromPoint(cx, cy);
    if (!hit) continue;
    if (hit !== el && !el.contains(hit) && !hit.contains(el)) {
      results.push({
        tag: el.tagName,
        cls: (el.className || '').toString().slice(0, 60),
        text: (el.textContent || '').trim().slice(0, 30),
        blockedByTag: hit.tagName,
        blockedByCls: (hit.className || '').toString().slice(0, 60),
      });
    }
  }
  // dedupe by blocker class (same overlap bug repeats for many elements)
  const seen = new Set();
  return results.filter((r) => {
    const k = r.blockedByCls;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

const browser = await chromium.launch();
for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  const page = await browser.newPage({ viewport: vp });
  for (const route of ROUTES) {
    await page.goto(REACT + route, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(600);
    const issues = await page.evaluate(PROBE);
    if (issues.length) {
      console.log(`\n${vpName} ${route}: ${issues.length} blocked-click issue(s)`);
      for (const i of issues) console.log(`  ${i.tag}.${i.cls} "${i.text}"  <-- blocked by ${i.blockedByTag}.${i.blockedByCls}`);
    }
  }
  await page.close();
}
await browser.close();
console.log('\nDone.');
