// Activities that only appear inside lessons.
import { button, eq, fit, h, rods, say, status } from './kit.js';

const start = (el) => { el.style.justifySelf = 'start'; return el; };
const over = (a, b) => {
  const [p, q] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
  return p.left < q.right && p.right > q.left && p.top < q.bottom && p.bottom > q.top;
};

// A block you can drag onto a target, or tap to send there
function movable(n, target, accept) {
  const r = h('button', { class: 'rod', type: 'button', 'data-n': n, style: `--n:${n}`, 'aria-label': `Block of ${n}`, text: n });
  let from = null, moved = false;
  const send = () => { if (accept(n)) { target.append(r); r.disabled = true; } };
  r.addEventListener('pointerdown', (e) => {
    if (r.disabled) return;
    from = [e.clientX, e.clientY]; moved = false;
    r.setPointerCapture(e.pointerId);
    r.classList.add('dragging');
  });
  r.addEventListener('pointermove', (e) => {
    if (!from) return;
    const [dx, dy] = [e.clientX - from[0], e.clientY - from[1]];
    if (Math.hypot(dx, dy) > 5) moved = true;
    r.style.transform = `translate(${dx}px, ${dy}px)`;
    target.classList.toggle('over', over(r, target));
  });
  const end = () => {
    if (!from) return;
    from = null;
    const hit = moved && over(r, target);
    r.classList.remove('dragging');
    target.classList.remove('over');
    r.style.transform = '';
    if (hit) send();
  };
  r.addEventListener('pointerup', end);
  r.addEventListener('pointercancel', end);
  r.addEventListener('click', () => { if (!moved && !r.disabled) send(); moved = false; });
  return r;
}

// Put two blocks end to end, then find the single block that matches
export function join(el, done) {
  const rounds = [[3, 2], [4, 3], [6, 4]];
  let i = 0;
  const load = () => {
    const [a, b] = rounds[i];
    const text = h('div', { class: 'sentence', text: `${a} + ${b} = ?` });
    const pile = h('div', { class: 'pile' });
    const tray = h('div', { class: 'tray' });
    const match = h('div', { class: 'tray', hidden: true });
    const msg = status();
    let inTray = 0;
    el.replaceChildren(text, tray, match, pile, msg);
    say(msg, 'Drag both blocks into the tray, or tap them.');
    fit(tray, 11, 46);
    const size = () => pile.querySelectorAll('.rod').forEach((r) => r.style.setProperty('--u', `${tray.unit}px`));

    const offer = () => {
      say(msg, 'They sit end to end. Which single block is the same length?');
      match.hidden = false;
      const sizes = [a + b, a + b - 1, a + b === 10 ? a + b - 2 : a + b + 1].sort((x, y) => x - y);
      pile.replaceChildren(...sizes.map((n) => movable(n, match, () => {
        if (n !== a + b) { say(msg, n < a + b ? `${n} is too short. Try another.` : `${n} is too long. Try another.`, 'no'); return false; }
        text.textContent = `${a} + ${b} = ${a + b}`;
        say(msg, `${a} and ${b} together are as long as ${a + b}.`, 'ok');
        i++;
        setTimeout(() => {
          pile.replaceChildren(...(i < rounds.length ? [button('Next pair', load)] : []));
          if (i === rounds.length) done();
        });
        return true;
      })));
      size();
    };
    pile.append(...[a, b].map((n) => movable(n, tray, () => { if (++inTray === 2) setTimeout(offer, 300); return true; })));
    size();
  };
  load();
}

// Tap pieces off a rod
export function takeAway(el, done) {
  const rounds = [[8, 5], [10, 4], [9, 6]];
  let i = 0;
  const load = () => {
    const [n, take] = rounds[i];
    let gone = 0;
    const text = h('div', { class: 'sentence', text: `${n} − ${take} = ?` });
    const msg = status();
    const left = h('div', { class: 'model', style: '--rod-h:52px' });
    const pick = (e) => {
      if (gone >= take) return;
      e.currentTarget.dataset.gone = '';
      e.currentTarget.disabled = true;
      if (++gone < take) { say(msg, `${gone} gone. Take ${take - gone} more.`); return; }
      cells.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      text.textContent = `${n} − ${take} = ${n - take}`;
      say(msg, `${n - take} left.`, 'ok');
      left.append(rods(n - take));
      fit(left, 10, 55);
      if (++i < rounds.length) el.append(start(button('Next one', load)));
      else done();
    };
    const cells = h('div', { class: 'cells' }, Array.from({ length: n }, (_, k) => h('button', {
      type: 'button', 'aria-label': `Take away piece ${k + 1}`, style: `background:var(--r${n})`, onclick: pick,
    })));
    say(msg, `Here are ${n}. Tap ${take} of them to take them away.`);
    el.replaceChildren(text, cells, left, msg);
  };
  load();
}

// Hunt for products. The shaded block is the array behind each fact.
export function timesTable(el, done) {
  const hunt = [24, 49, 36, 72];
  const ns = Array.from({ length: 10 }, (_, k) => k + 1);
  let i = 0;
  const msg = status();
  const text = h('div', { class: 'sentence', text: 'Tap any square' });
  const tap = (r, c) => {
    text.textContent = `${r} × ${c} = ${r * c}`;
    table.querySelectorAll('td').forEach((td) => {
      const [y, x] = [Number(td.dataset.r), Number(td.dataset.c)];
      td.className = y === r && x === c ? 'at' : y <= r && x <= c ? 'in' : '';
    });
    if (i >= hunt.length) return;
    if (r * c !== hunt[i]) { say(msg, `That is ${r * c}. You are looking for ${hunt[i]}.`); return; }
    const made = `${r} rows of ${c} make ${r * c}.`;
    if (++i < hunt.length) { say(msg, `${made} Now find ${hunt[i]}.`, 'ok'); return; }
    say(msg, `${made} That is all four.`, 'ok');
    done();
  };
  const table = h('table', { class: 'tt' },
    h('tr', {}, h('th', { text: '×' }), ns.map((c) => h('th', { scope: 'col', text: c }))),
    ns.map((r) => h('tr', {}, h('th', { scope: 'row', text: r }), ns.map((c) => h('td', { 'data-r': r, 'data-c': c },
      h('button', { type: 'button', 'aria-label': `${r} times ${c}`, text: r * c, onclick: () => tap(r, c) }))))));
  say(msg, `Find ${hunt[0]} in the table.`);
  el.append(text, msg, table);
}

// Put an answer back in, work out the left side, then judge it
export function checker(el, done) {
  const rounds = [
    { q: 'x + 3 = 7', sub: '4 + 3', x: 4, left: 7, right: 7 },
    { q: '2x + 3 = 11', sub: '2 × 5 + 3', x: 5, left: 13, right: 11 },
    { q: '3x − 2 = 16', sub: '3 × 6 − 2', x: 6, left: 16, right: 16 },
  ];
  let i = 0;
  const load = () => {
    const r = rounds[i], works = r.left === r.right;
    const msg = status();
    const input = h('input', { class: 'input', inputmode: 'numeric', autocomplete: 'off', 'aria-label': `Value of ${r.sub}` });
    const go = h('button', { class: 'btn', type: 'submit', text: 'Check' });
    const judge = h('div', { class: 'row', hidden: true }, [['It works', true], ['It does not', false]].map(([label, v]) => button(label, () => {
      if (v !== works) { say(msg, `Compare the two sides: ${r.left} and ${r.right}.`, 'no'); return; }
      say(msg, works ? `Both sides are ${r.left}, so x = ${r.x} is correct.` : `${r.left} is not ${r.right}, so x = ${r.x} is wrong.`, 'ok');
      judge.hidden = true;
      if (++i < rounds.length) el.append(start(button('Next one', load)));
      else done();
    }, true)));
    const submit = (e) => {
      e.preventDefault();
      if (!input.value || Number(input.value) !== r.left) { say(msg, `Not yet. Work out ${r.sub} again.`, 'no'); input.select(); return; }
      input.disabled = go.hidden = true;
      judge.hidden = false;
      say(msg, `The left side is ${r.left}. The right side is ${r.right}. Does the answer work?`);
    };
    say(msg, `Someone says x = ${r.x}. Put ${r.x} in place of x and work out the left side.`);
    el.replaceChildren(h('div', { class: 'prompt' }, eq(r.q)), msg, h('form', { class: 'type', onsubmit: submit }, `${r.sub} =`, input, go), judge);
  };
  load();
}
