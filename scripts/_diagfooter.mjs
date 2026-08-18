import { chromium } from 'playwright';
const REACT = 'http://localhost:4173';
const ORIGINAL = 'http://localhost:4180/shinta.framer.media';
const vpName = process.argv[2] || 'desktop';
const route = process.argv[3] ? `/${process.argv[3].replace(/^\/+/, '')}` : '/about-us';
const file = route === '/' ? '/index.html' : `${route}.html`;
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, tablet: { width: 900, height: 1112 }, mobile: { width: 390, height: 844 } };

const PROBE = () => {
  const footer = document.querySelector('footer');
  if (!footer) return { error: 'no footer', body: document.body.innerHTML.slice(0,200) };
  const out = [];
  const dump = (el, depth) => {
    const r = el.getBoundingClientRect();
    const name = el.getAttribute('data-framer-name');
    const cls = (el.className||'').toString().split(/\s+/).filter(c=>/^framer-/.test(c)).join('.');
    if (r.height>0 || r.width>0) out.push({depth, tag: el.tagName, name, cls, h: Math.round(r.height), w: Math.round(r.width)});
    if (depth < 3) for (const c of el.children) dump(c, depth+1);
  };
  dump(footer, 0);
  return { out, footerH: Math.round(footer.getBoundingClientRect().height) };
};

const PROBE_DEEP = () => {
  const footer = document.querySelector('footer');
  const target = [...footer.querySelectorAll('[data-framer-name]')].find(e => e.getAttribute('data-framer-name') === 'Logo & newsletter');
  if (!target) return { error: 'not found' };
  const out = [];
  const dump = (el, depth) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const cls = (el.className||'').toString().split(/\s+/).filter(c=>/^framer-/.test(c)).join('.');
    const name = el.getAttribute('data-framer-name');
    const tag = el.tagName;
    out.push({depth, tag, cls, name, w: Math.round(r.width), h: Math.round(r.height), font: cs.fontSize, lh: cs.lineHeight, pad: cs.padding, gap: cs.gap, disp: cs.display, fd: cs.flexDirection});
    for (const c of el.children) dump(c, depth+1);
  };
  dump(target, 0);
  return { out };
};

async function measure(page, url) {
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1200);
  return page.evaluate(PROBE);
}

const vp = VIEWPORTS[vpName];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: vp });
const o = await measure(page, ORIGINAL + file);
const r = await measure(page, REACT + route);

async function measureDeep(page, url) {
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1200);
  return page.evaluate(PROBE_DEEP);
}
const od = await measureDeep(page, ORIGINAL + file);
const rd = await measureDeep(page, REACT + route);
await browser.close();
console.log(`orig footer H=${o.footerH}  react footer H=${r.footerH}`);
const n = Math.max(o.out?.length||0, r.out?.length||0);
for (let i=0;i<n;i++){
  const a=o.out?.[i], b=r.out?.[i];
  const label = a? `${'  '.repeat(a.depth)}${a.name||a.cls||a.tag}` : '(missing)';
  const d = a&&b? b.h-a.h : null;
  console.log(`${label.padEnd(40)} orig=${String(a?a.h:'-').padStart(5)} react=${String(b?b.h:'-').padStart(5)} ${d && Math.abs(d)>2?'<<< Δ'+d:''}`);
}

console.log('\n=== Logo & newsletter deep dive ===');
const nd = Math.max(od.out?.length||0, rd.out?.length||0);
for (let i=0;i<nd;i++){
  const a=od.out?.[i], b=rd.out?.[i];
  const label = a? `${'  '.repeat(a.depth)}${a.tag}.${a.cls} ${a.name?'['+a.name+']':''}` : '(missing)';
  console.log(label);
  console.log(`   orig : w=${a?.w} h=${a?.h} font=${a?.font} lh=${a?.lh} pad=${a?.pad} gap=${a?.gap} disp=${a?.disp} fd=${a?.fd}`);
  console.log(`   react: w=${b?.w} h=${b?.h} font=${b?.font} lh=${b?.lh} pad=${b?.pad} gap=${b?.gap} disp=${b?.disp} fd=${b?.fd}`);
}
