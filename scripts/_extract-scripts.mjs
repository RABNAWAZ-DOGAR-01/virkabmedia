// TEMPORARY diagnostic — dumps every inline <script> from a mirrored page.
import fs from 'fs';
import path from 'path';
import { loadDom } from './lib.mjs';

const file = process.argv[2] || './shinta.framer.media/index.html';
const outDir = process.argv[3];
const doc = loadDom(file);

const scripts = [...doc.querySelectorAll('script')];
console.log(`${scripts.length} <script> tags in ${file}`);
scripts.forEach((s, i) => {
  const src = s.getAttribute('src');
  const len = (s.textContent || '').length;
  console.log(`  [${i}] type=${s.getAttribute('type') || '-'} src=${src ? src.slice(0, 70) : '-'} inlineLen=${len}`);
  if (!src && len && outDir) {
    fs.writeFileSync(path.join(outDir, `script-${i}.js`), s.textContent, 'utf8');
  }
});

// Where do appear ids get referenced outside the element attribute?
const html = fs.readFileSync(file, 'utf8');
for (const id of ['65gs6t', '1pb4hg2', 'ca1k8a']) {
  const occurrences = [...html.matchAll(new RegExp(id, 'g'))].map((m) => m.index);
  console.log(`appear id "${id}" occurs ${occurrences.length}x at`, occurrences.slice(0, 8));
}
