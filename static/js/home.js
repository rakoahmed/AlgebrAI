// The landing page: the scale, a real problem to try, hints, blocks and the tutor's score.
import { h, minus } from './kit.js';
import { mountScale } from './scale.js';

const { demo, nudge, bkt } = JSON.parse(document.getElementById('home-data').textContent);
const $ = (id) => document.getElementById(id);

const hero = $('hero');
mountScale(hero, {
  puzzles: [{ a: 2, b: 3, x: 4 }, { a: 3, b: 2, x: 3 }, { a: 2, b: 5, x: 3 }],
  frame: (o, narrow) => {
    const pitch = hero.querySelector('.pitch').getBoundingClientRect();
    return { top: (narrow ? pitch.bottom + 12 : document.querySelector('.bar').getBoundingClientRect().bottom + 8) - o.top, left: narrow ? 0 : pitch.right - o.left + 10 };
  },
});

// The same update as src/bkt.py, fed the same settings
const update = (p, right) => {
  const post = right
    ? (p * (1 - bkt.slip)) / (p * (1 - bkt.slip) + (1 - p) * bkt.guess)
    : (p * bkt.slip) / (p * bkt.slip + (1 - p) * (1 - bkt.guess));
  const step = post + (1 - post) * bkt.learn - p;
  return Math.min(1, Math.max(0, p + Math.max(-bkt.cap, Math.min(bkt.cap, step))));
};
const pct = (p) => `${Math.round(p * 100)}%`;

if ($('demo')) {
  const NAMES = { add: 'Addition', subtract: 'Subtraction', multiply: 'Multiplication', divide: 'Division', linear_equations: 'Equations' };
  const [card, tiles] = $('demo').children;
  const skills = Object.keys(NAMES).filter((k) => demo[k]).map((id) => ({ id, p: bkt.start, at: 0 }));
  let now = skills[0];
  const draw = () => skills.forEach((s) => {
    s.el.setAttribute('aria-pressed', s === now);
    s.el.querySelector('.fill').style.setProperty('--p', s.p);
    s.el.querySelector('b').textContent = pct(s.p);
  });
  const ask = () => {
    const item = demo[now.id][now.at % demo[now.id].length];
    const msg = h('p', { role: 'status', text: 'Pick an answer.' });
    const next = h('button', { class: 'btn small', type: 'button', text: 'Next problem', hidden: true, onclick: () => { now.at++; ask(); } });
    const box = h('div', { class: 'answers' }, item.options.map((o) => h('label', {}, h('button', { type: 'button', onclick: (e) => {
      const right = Number(o) === Number(item.a);
      box.classList.add('done');
      box.querySelectorAll('button').forEach((b, i) => { b.disabled = true; if (Number(item.options[i]) === Number(item.a)) b.parentElement.classList.add('is-right'); });
      if (!right) e.currentTarget.parentElement.classList.add('is-wrong');
      now.p = update(now.p, right);
      msg.textContent = right ? 'Right.' : minus(item.w);
      next.hidden = false; next.focus({ preventScroll: true });
      draw();
    } }, h('span', { text: minus(o) })))));
    card.replaceChildren(h('p', { class: 'prompt', text: item.q }), box, h('div', { class: 'demo-foot' }, msg, next));
    draw();
  };
  tiles.append(...skills.map((s) => (s.el = h('button', { class: 'tile lit-by', type: 'button', onclick: () => { now = s; ask(); } },
    h('i', { class: 'fill' }), h('span', { text: NAMES[s.id] }), h('b')))));
  ask();
}

if (nudge) {
  const cards = ['First hint', 'Second hint', 'Worked answer'].map((name, i) => h('li', {}, h('b', { text: name }), h('span', { text: nudge.steps[i] })));
  $('reveal').append(...cards);
  let n = 0;
  $('ask').onclick = () => {
    if (n === 3) { n = 0; cards.forEach((c) => c.classList.remove('on')); } else cards[n++].classList.add('on');
    $('ask').textContent = ['Get a hint', 'Get another hint', 'Show the worked answer', 'Hide them again'][n];
  };
}

{ // rows and columns
  const grid = $('grid'), clamp = (v) => Math.min(10, Math.max(1, v));
  const cells = Array.from({ length: 100 }, () => h('i'));
  let r = 4, c = 6;
  grid.append(...cells);
  const paint = () => {
    cells.forEach((el, i) => el.classList.toggle('on', Math.floor(i / 10) < r && i % 10 < c));
    $('product').textContent = `${r} × ${c} = ${r * c}`;
    grid.setAttribute('aria-valuenow', r * c); grid.setAttribute('aria-valuetext', `${r} rows of ${c}, ${r * c} blocks`);
  };
  const at = (e) => { const b = grid.getBoundingClientRect(); r = clamp(Math.ceil(((e.clientY - b.top) / b.height) * 10)); c = clamp(Math.ceil(((e.clientX - b.left) / b.width) * 10)); paint(); };
  grid.addEventListener('pointerdown', (e) => { grid.setPointerCapture(e.pointerId); at(e); });
  grid.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') at(e); });
  grid.addEventListener('keydown', (e) => {
    const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (d) { e.preventDefault(); r = clamp(r + d[0]); c = clamp(c + d[1]); paint(); }
  });
  paint();
}

{ // the tutor's score
  let p = bkt.start;
  const draw = (was) => {
    $('tube').style.setProperty('--p', p); $('sure').textContent = pct(p);
    $('sure-say').textContent = was === undefined ? 'Say a skill starts here. Try a few answers.'
      : p >= bkt.goal ? `Past ${pct(bkt.goal)}. You’re ready to move on.`
      : p >= bkt.opens ? `Past ${pct(bkt.opens)}. This skill now counts toward opening the next one.`
      : p > was ? 'A right answer moves you up.' : 'A wrong answer moves you down. The next right one brings you back.';
  };
  const go = (right) => { const was = p; p = update(p, right); draw(was); };
  $('t-yes').onclick = () => go(true);
  $('t-no').onclick = () => go(false);
  $('t-reset').onclick = () => { p = bkt.start; draw(); };
  draw();
}
