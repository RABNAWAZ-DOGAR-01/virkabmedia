// TEMPORARY diagnostic.
import fs from 'fs';
import { loadDom } from './lib.mjs';

const file = './shinta.framer.media/index.html';
const doc = loadDom(file);
const scripts = [...doc.querySelectorAll('script')];

console.log('===== script[6] (framer/appear, 377) =====');
console.log(scripts[6].textContent);
console.log('\n===== script[7] (bootstrap, 788) =====');
console.log(scripts[7].textContent);
console.log('\n===== script[3] (801) =====');
console.log(scripts[3].textContent.slice(0, 800));
console.log('\n===== script[9] (109) =====');
console.log(scripts[9].textContent);

console.log('\n===== opacity:0.001 elements =====');
const all = [...doc.querySelectorAll('[style]')];
const faded = all.filter((el) => /opacity:\s*0\.001/.test(el.getAttribute('style')));
const withId = faded.filter((el) => el.hasAttribute('data-framer-appear-id'));
console.log('elements with opacity:0.001 =', faded.length, '| of those with appear-id =', withId.length);
console.log('sample WITHOUT appear-id:');
faded
  .filter((el) => !el.hasAttribute('data-framer-appear-id'))
  .slice(0, 12)
  .forEach((el) => {
    console.log(`  <${el.tagName.toLowerCase()} class="${(el.className || '').toString().slice(0, 34)}" name="${el.getAttribute('data-framer-name') || ''}" style="${el.getAttribute('style').slice(0, 90)}"`);
  });

console.log('\n===== script[11] framer/handover head =====');
console.log(scripts[11].textContent.slice(0, 1200));
