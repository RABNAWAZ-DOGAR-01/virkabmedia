// Console-error/warning smoke test across every route at three viewport
// widths. Requires `npm run preview` (or `npm run dev`) running separately
// first; point BASE_URL at it if it's not on the default preview port.
import { chromium } from 'playwright';
import fs from 'fs';
import manifest from '../src/generated/manifest.json' with { type: 'json' };

const OUT_DIR = process.argv[2] || '.verify-output';
const BASE = process.env.BASE_URL || 'http://localhost:4173';
const routes = [...manifest.map((p) => p.route).filter(Boolean), '/nonexistent-route'];
const viewports = { desktop: { width: 1440, height: 900 }, tablet: { width: 834, height: 1112 }, mobile: { width: 390, height: 844 } };

fs.mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch();
const allIssues = {};

for (const [vpName, vp] of Object.entries(viewports)) {
  const page = await browser.newPage({ viewport: vp });
  const consoleIssues = [];
  page.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type())) consoleIssues.push(`[${msg.type()}] ${msg.text()}`);
  });
  page.on('pageerror', (err) => consoleIssues.push(`[pageerror] ${err.message}`));
  page.on('requestfailed', (req) => consoleIssues.push(`[requestfailed] ${req.url()} ${req.failure()?.errorText}`));

  for (const route of routes) {
    consoleIssues.length = 0;
    await page.goto(BASE + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const safeName = route === '/' ? 'home' : route.replace(/\//g, '_').slice(1);
    await page.screenshot({ path: `${OUT_DIR}/${vpName}_${safeName}.png`, fullPage: true });
    if (consoleIssues.length) allIssues[`${vpName} ${route}`] = [...consoleIssues];
  }
  await page.close();
}

await browser.close();
fs.writeFileSync(`${OUT_DIR}/issues.json`, JSON.stringify(allIssues, null, 2));
const issueCount = Object.keys(allIssues).length;
console.log(`Checked ${routes.length} routes x ${Object.keys(viewports).length} viewports. Screenshots + issues.json written to ${OUT_DIR}/`);
console.log(issueCount ? `${issueCount} page/viewport combo(s) had console errors/warnings — see issues.json` : 'No console errors or warnings found.');
if (issueCount) process.exitCode = 1;
