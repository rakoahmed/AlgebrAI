// Draws a practice problem in blocks. Red is a ten, yellow is ones, blue is what you don't know.
import { eq, fit, h } from './kit.js';

const split = (n) => [...Array(Math.floor(n / 10)).fill(10), ...(n % 10 ? [n % 10] : [])];
const range = (n) => Array.from({ length: n }, (_, i) => i);

// A run of blocks with its size underneath
const run = (size, blocks, label) => h('div', { class: 'run', style: `width:calc(${size} * var(--u))` },
  h('div', { class: 'rods' }, blocks), h('span', { class: 'cap' }, h('span', {}, eq(label))));
const known = (n) => run(n, split(n).map((p) => h('span', { class: 'rod', 'data-n': p, style: `--n:${p}` })), n);
const hidden = (n, each, text, label) => run(n * each, range(n).map((i) => h('span', { class: 'rod unknown', style: `--n:${each}` }, text(i))), label);
const row = (...runs) => h('div', { class: 'row-of' }, runs);

// a × b as a rectangle, cut into tens and ones along both sides
function area(a, b) {
  const across = split(Math.max(a, b)), down = split(Math.min(a, b));
  const cells = down.flatMap((r) => [h('b', { text: r }), ...across.map((c) => h('i', { class: r === 10 || c === 10 ? 'ten' : '', style: `--c:${c};--r:${r}` }))]);
  return h('div', { class: 'area', style: `grid-template-columns:max-content ${across.map((c) => `${c}fr`).join(' ')};grid-template-rows:${down.map((r) => `${r}fr`).join(' ')} auto` },
    cells, h('span'), across.map((c) => h('b', { text: c })));
}

export function picture(el, prompt) {
  const p = prompt.replace(/^(Compute|Solve:)\s*/i, '').replace(/−/g, '-').trim();
  const whole = (x) => Number.isInteger(x) && x > 0;
  const xs = (n, x) => hidden(n, x, () => eq('x'), n === 1 ? 'x' : `${n}x`);
  let m, width;

  if ((m = p.match(/^(\d+)\s*([+\-×÷])\s*(\d+)$/))) {
    const [a, op, b] = [Number(m[1]), m[2], Number(m[3])];
    if (op === '×') { if (a < 2 || b < 2) return; el.append(area(a, b)); el.hidden = false; return; }
    if (op === '+') { width = a + b; el.append(row(known(a), known(b))); }
    else if (op === '-' && a > b) { width = a; el.append(row(known(a)), row(known(b), hidden(1, a - b, () => '?', 'left'))); }
    else if (op === '÷' && a % b === 0) { width = a; el.append(row(known(a)), row(hidden(b, a / b, (i) => (i ? '' : '?'), `${b} equal parts`))); }
    else return;
  } else if ((m = p.match(/^(\d*)x(?:\s*([+-])\s*(\d+))?\s*=\s*(\d+)$/))) {
    const [a, b, c, less] = [Number(m[1] || 1), Number(m[3] || 0), Number(m[4]), m[2] === '-'];
    const x = (c + (less ? b : -b)) / a;
    if (!whole(x)) return;
    width = less ? c + b : c;
    el.append(row(xs(a, x), !less && b ? known(b) : null), row(known(c), less ? known(b) : null));
  } else if ((m = p.match(/^(\d+)x\s*\+\s*(\d+)\s*=\s*(\d+)x\s*\+\s*(\d+)$/))) {
    const [a, b, c, d] = m.slice(1).map(Number), x = (d - b) / (a - c);
    if (!whole(x)) return;
    width = a * x + b;
    el.append(row(xs(a, x), known(b)), row(xs(c, x), known(d)));
  } else return;
  // Count single units only while they are big enough to count
  el.classList.toggle('coarse', width > 20);
  el.hidden = false;
  fit(el, width, 44);
}
