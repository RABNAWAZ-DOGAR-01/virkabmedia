// Finds every element whose resting inline style differs between the
// original mirror (ground truth) and the React app in a way consistent
// with the appear-neutralization bug: original has opacity:0 + a
// transform (a hover-only or interactive-only reveal), but React shows
// opacity:1 (forced permanently visible). Walks both DOM trees in lockstep
// (same structure, same order) rather than matching by id, since none of
// these elements carry stable ids.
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

const PROBE = () => {
  const out = [];
  const main = document.querySelector('main') || document.body;
  const walk = (el, path) => {
    const style = el.getAttribute && el.getAttribute('style');
    if (style && /opacity:\s*0(?![.\d])/.test(style)) {
      const cls = (el.className || '').toString().split(/\s+/).find((c) => /^framer-[a-zA-Z0-9]+$/.test(c)) || '';
      out.push({ path, cls, style });
    }
    let i = 0;
    for (const child of el.children) {
      walk(child, `${path}>${i}`);
      i++;
    }
  };
  walk(main, '');
  return out;
};

async function collect(page, url) {
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1000);
  return page.evaluate(PROBE);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

for (const [route, file] of Object.entries(ROUTE_FILE)) {
  const orig = await collect(page, ORIGINAL + file);
  const origByPath = new Map(orig.map((o) => [o.path, o]));

  await page.goto(REACT + route, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1000);
  const reactState = await page.evaluate(() => {
    const out = [];
    const main = document.querySelector('main') || document.body;
    const walk = (el, path) => {
      const style = el.getAttribute && el.getAttribute('style');
      const cls = (el.className || '').toString().split(/\s+/).find((c) => /^framer-[a-zA-Z0-9]+$/.test(c)) || '';
      out.push({ path, cls, style });
      let i = 0;
      for (const child of el.children) {
        walk(child, `${path}>${i}`);
        i++;
      }
    };
    walk(main, '');
    return out;
  });

  let flagged = 0;
  for (const r of reactState) {
    const o = origByPath.get(r.path);
    if (!o) continue; // orig didn't have opacity:0 here, skip (not this bug)
    if (r.style && /opacity:\s*1(?![.\d])/.test(r.style) && !/opacity:\s*0/.test(r.style)) {
      flagged++;
      if (flagged <= 30) console.log(`${route}  ${r.cls || '(no class)'}\n  orig : ${o.style}\n  react: ${r.style}`);
    }
  }
  if (flagged) console.log(`\n=== ${route}: ${flagged} suspected neutralization-bug elements ===\n`);
}
await browser.close();
