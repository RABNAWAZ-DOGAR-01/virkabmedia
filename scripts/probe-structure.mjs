import { loadDom } from './lib.mjs';

const doc = loadDom('./shinta.framer.media/index.html');
const root = doc.querySelector('[data-framer-root]');
const outer = root.parentElement;

console.log('=== children of the outer .framer-eSUjv wrapper ===');
for (const child of outer.children) {
  const cls = child.className || '(no class)';
  const id = child.id ? `#${child.id}` : '';
  const firstEl = child.firstElementChild;
  let inner = '';
  if (firstEl) {
    inner = ` -> <${firstEl.tagName.toLowerCase()} class="${firstEl.className}" name="${firstEl.getAttribute('data-framer-name') || ''}">`;
    const deeper = firstEl.firstElementChild;
    if (deeper) inner += ` -> <${deeper.tagName.toLowerCase()} class="${(deeper.className || '').slice(0, 60)}" name="${deeper.getAttribute('data-framer-name') || ''}">`;
  }
  console.log(`<${child.tagName.toLowerCase()}${id} class="${cls}" style="${child.getAttribute('style') || ''}">${inner}`);
}
