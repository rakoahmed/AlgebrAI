// The block kit: every interactive piece on the site is built from these.

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter((k) => k != null && k !== false));
  return el;
}

export function s(tag, props = {}, ...kids) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v != null) el.setAttribute(k, v);
  }
  el.append(...kids.flat(Infinity).filter((k) => k != null && k !== false));
  return el;
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const minus = (v) => String(v).replace('-', '−');

// Text with a lone x set the way maths books set it
export function eq(text) {
  return String(text).split(/((?<![a-z])x(?![a-z]))/i).map((t) => (t === 'x' ? h('span', { class: 'x', text: 'x' }) : t));
}

export function rod(n, label = n) {
  return h('span', { class: 'rod', 'data-n': n, style: `--n:${n}` }, label === '' ? '' : String(label));
}

// A number as rods: tens first, then what is left
export function rods(n, labels = true) {
  const parts = [...Array(Math.floor(n / 10)).fill(10), ...(n % 10 ? [n % 10] : [])];
  return h('span', { class: 'rods' }, parts.map((p) => rod(p, labels ? p : '')));
}

// Size one unit so that `units` of them fit across the element
export function fit(el, units, max = 44) {
  const set = () => {
    const n = typeof units === 'function' ? units() : units;
    const w = el.clientWidth;
    if (!w) return;
    el.unit = Math.min(max, (w - 2) / n);
    el.style.setProperty('--u', `${el.unit}px`);
    el.querySelectorAll('.rod').forEach((r) => r.style.setProperty('--u', `${el.unit}px`));
  };
  new ResizeObserver(set).observe(el);
  set();
  return set;
}

export function stepper({ value, min, max, label, onchange }) {
  let v = value;
  const out = h('output', { text: v });
  const bump = (d) => {
    const n = clamp(v + d, min, max);
    if (n === v) return;
    v = n; out.textContent = v; onchange(v);
  };
  return h('div', { class: 'stepper', role: 'group', 'aria-label': label },
    h('span', { text: label }),
    h('button', { type: 'button', 'aria-label': `${label}: one less`, onclick: () => bump(-1), text: '−' }),
    out,
    h('button', { type: 'button', 'aria-label': `${label}: one more`, onclick: () => bump(1), text: '+' }));
}

export const say = (el, text, kind = '') => { el.className = `say ${kind}`; el.replaceChildren(...eq(text)); };
export const button = (text, onclick, alt) => h('button', { class: `btn${alt ? ' alt' : ''}`, type: 'button', onclick, text });
export const status = () => h('p', { class: 'say', role: 'status' });
const sentence = (text = '') => h('div', { class: 'sentence', text });
const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
const focus = (el) => el.focus({ preventScroll: true });

/* ---- Number line. mode: add, sub, mul, div ---- */
export function numberLine(root, { mode, a, b, need = 1, done }) {
  const W = 760, P = 28, Y = 128;
  let runs = 0, at, hops, svg, X;
  let groups = mode === 'div' ? a / b : a;
  const holder = h('div');
  const text = sentence();
  const msg = status();
  const plan = () => ({
    add: { from: a, by: 1, times: b, end: a + b, q: `${a} + ${b}`, r: a + b, go: `Start at ${a}. Hop forward ${b} times.` },
    sub: { from: a, by: -1, times: b, end: a, q: `${a} − ${b}`, r: a - b, go: `Start at ${a}. Hop back ${b} times.` },
    mul: { from: 0, by: b, times: a, end: a * b, q: `${a} × ${b}`, r: a * b, go: `Start at 0. Make ${a} hops of ${b}.` },
    div: { from: a, by: -b, times: a / b, end: a, q: `${a} ÷ ${b}`, r: a / b, go: `Start at ${a}. Hop back ${b} at a time until you reach 0.` },
  }[mode]);

  const reset = () => {
    const p = plan();
    const max = Math.max(10, p.end + (mode === 'add' ? 2 : 0));
    const every = max > 60 ? 10 : max > 24 ? 5 : 1;
    X = (v) => P + (v / max) * (W - 2 * P);
    svg = s('svg', { class: 'nline', viewBox: `0 0 ${W} 172`, role: 'img', 'aria-label': `Number line from 0 to ${max}` },
      s('line', { class: 'axis', x1: P, x2: W - P, y1: Y, y2: Y }));
    for (let v = 0; v <= max; v++) {
      const big = v % every === 0;
      svg.append(s('line', { class: 'axis', x1: X(v), x2: X(v), y1: Y - (big ? 8 : 4), y2: Y + (big ? 8 : 4) }));
      if (big) svg.append(s('text', { x: X(v), y: Y + 30 }, String(v)));
    }
    svg.append(s('circle', { class: 'dot', cx: X(p.from), cy: Y, r: 9, fill: 'var(--ink)' }));
    holder.replaceChildren(svg);
    at = p.from; hops = 0;
    text.textContent = `${p.q} = ?`;
    one.disabled = all.disabled = false;
    say(msg, p.go);
  };
  const hop = () => {
    const p = plan();
    if (hops >= p.times) return;
    const to = at + p.by, x1 = X(at), x2 = X(to);
    const top = Y - clamp(Math.abs(x2 - x1) * 0.9, 22, 96);
    const dot = svg.querySelector('.dot');
    svg.insertBefore(s('path', { class: 'hop', pathLength: 1, d: `M${x1} ${Y - 8} Q${(x1 + x2) / 2} ${top - 18} ${x2} ${Y - 8}` }), dot);
    at = to; hops++;
    dot.setAttribute('cx', X(at));
    if (hops < p.times) {
      say(msg, mode === 'div' ? `${hops} hop${hops > 1 ? 's' : ''} so far. ${at} left.` : `${hops} of ${p.times}. You are at ${at}.`);
      return;
    }
    text.textContent = `${p.q} = ${p.r}`;
    one.disabled = all.disabled = true;
    runs++;
    const landed = mode === 'div' ? `${hops} hop${hops > 1 ? 's' : ''} of ${b} to reach 0, so ${b} goes into ${a} ${hops} time${hops > 1 ? 's' : ''}.` : `You landed on ${at}.`;
    say(msg, runs < need ? `${landed} Change the numbers and try another.` : landed, 'ok');
    if (runs >= need) done?.();
  };
  const one = button('Hop', hop);
  const all = button('Hop to the end', () => { while (hops < plan().times) hop(); }, true);
  const [names, first, second] = {
    add: [['Start', 'Add'], [0, 20], [1, 10]], sub: [['Start', 'Take away'], [5, 20], [1, 5]],
    mul: [['Hops', 'Size'], [1, 10], [1, 10]], div: [['Groups', 'Size'], [1, 8], [2, 10]],
  }[mode];
  root.append(text, holder, h('div', { class: 'row' },
    stepper({ label: names[0], value: groups, min: first[0], max: first[1], onchange: (v) => { groups = v; a = mode === 'div' ? v * b : v; reset(); } }),
    stepper({ label: names[1], value: b, min: second[0], max: second[1], onchange: (v) => { b = v; if (mode === 'div') a = groups * v; reset(); } }),
    one, all), msg);
  reset();
}

/* ---- Array: drag the corner ---- */
export function arrayBuilder(root, { rows = 3, cols = 4, target, need = 3, done } = {}) {
  let r = rows, c = cols;
  const found = new Set();
  const text = h('div', { class: 'sentence', role: 'status' });
  const lines = h('div', { class: 'arr-rows' });
  const grip = h('button', { class: 'grip', type: 'button', 'aria-label': 'Resize the array with the arrow keys' });
  const grid = h('div', { class: 'arr' }, lines, grip);
  const box = h('div', { class: 'arrbox' }, grid);
  const list = h('div', { class: 'found' });
  const msg = status();
  const unit = () => Math.min(38, (box.clientWidth - (box.clientWidth > 500 ? 80 : 58)) / 10.2);

  const draw = () => {
    lines.replaceChildren(...Array.from({ length: r }, () => rod(c, '')));
    grid.style.setProperty('--u', `${unit()}px`);
    lines.querySelectorAll('.rod').forEach((el) => el.style.setProperty('--u', `${unit()}px`));
    text.textContent = `${r} × ${c} = ${r * c}`;
  };
  const settle = () => {
    const key = `${r} × ${c}`;
    if (!target || r * c !== target || found.has(key)) return;
    found.add(key);
    list.append(h('span', { text: key }));
    if (found.size >= need) { say(msg, `${found.size} rectangles, all ${target}.`, 'ok'); done?.(); }
    else say(msg, `That makes ${target}. Find ${need - found.size} more.`, 'ok');
  };
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    focus(grip);
    grip.setPointerCapture(e.pointerId);
    const o = grid.getBoundingClientRect(), u = unit();
    const move = (ev) => {
      const nc = clamp(Math.round((ev.clientX - o.left - 8) / u), 1, 10);
      const nr = clamp(Math.round((ev.clientY - o.top - 8) / (u + 3)), 1, 10);
      if (nc !== c || nr !== r) { c = nc; r = nr; draw(); }
    };
    const stop = () => { grip.removeEventListener('pointermove', move); settle(); };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', stop, { once: true });
  });
  grip.addEventListener('keydown', (e) => {
    const d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
    if (!d) return;
    e.preventDefault();
    r = clamp(r + d[0], 1, 10); c = clamp(c + d[1], 1, 10);
    draw(); settle();
  });
  root.append(text, target ? msg : h('p', { text: 'Drag the corner to change the rows and columns.' }), ...(target ? [list] : []), box);
  if (target) say(msg, `Drag the corner. Make ${target} in ${need} different ways.`);
  new ResizeObserver(draw).observe(box);
  draw();
}

/* ---- How many blocks of one length fit along another ---- */
export function measure(root, { tasks, free, done }) {
  let i = 0, laid = 0;
  let [n, d] = tasks[0];
  const text = sentence();
  const area = h('div', { class: 'groups' });
  const msg = status();
  const lay = button('', () => { laid++; draw(); });
  const next = button('Next one', () => { i++; [n, d] = tasks[i]; laid = 0; draw(); }, true);
  const draw = () => {
    const q = Math.floor(n / d), left = n % d, full = laid === q;
    area.replaceChildren(
      h('div', {}, [...rods(n).children]),
      h('div', {}, Array.from({ length: laid }, () => rod(d)), full && left ? h('span', { class: 'rod unknown', style: `--n:${left}` }, h('b', { text: left })) : null));
    area.refit?.();
    lay.textContent = `Lay a ${d} block`;
    lay.disabled = full;
    text.textContent = full ? `${n} ÷ ${d} = ${q}${left ? ` remainder ${left}` : ''}` : `${n} ÷ ${d} = ?`;
    const last = i === tasks.length - 1;
    next.hidden = !full || last;
    if (!full) { say(msg, laid ? `${laid} laid. There is room for more.` : `See how many ${d} blocks fit along ${n}.`); return; }
    say(msg, left ? `${q} fit. The gap is ${left}, too short for another ${d}, so ${left} is the remainder.` : `${q} fit with no gap, so there is no remainder.`, 'ok');
    if (last) done?.();
  };
  root.append(text, area, h('div', { class: 'row' },
    free ? [
      stepper({ label: 'Length', value: n, min: 10, max: 30, onchange: (v) => { n = v; laid = 0; draw(); } }),
      stepper({ label: 'Block', value: d, min: 2, max: 10, onchange: (v) => { d = v; laid = 0; draw(); } }),
    ] : null, lay, next), msg);
  draw();
  area.refit = fit(area, () => Math.max(n, 12), 42);
}

/* ---- Deal a total into equal groups ---- */
export function share(root, { done }) {
  let n = 12, g = 3, each = 0;
  const seen = new Set();
  const text = sentence();
  const left = h('div', { class: 'groups' });
  const out = h('div', { class: 'groups' });
  const msg = status();
  const deal = button('', () => { each++; draw(); });
  const draw = () => {
    const rest = n - each * g, full = rest < g;
    left.replaceChildren(h('div', {}, [...rods(rest).children]));
    out.replaceChildren(...Array.from({ length: g }, () => h('div', {}, [...rods(each).children])));
    [left, out].forEach((el) => el.refit?.());
    deal.textContent = `Deal 1 to each of ${g}`;
    deal.disabled = full;
    text.textContent = full ? `${n} ÷ ${g} = ${each}${rest ? ` remainder ${rest}` : ''}` : `${n} ÷ ${g} = ?`;
    if (!full) { say(msg, each ? `Each group has ${each}. ${rest} still to deal.` : `Share ${n} between ${g} groups.`); return; }
    seen.add(rest ? 'rem' : 'even');
    const got = `Each group gets ${each}, with ${rest || 'none'} left over.`;
    if (seen.size === 2) { say(msg, `${got} You have now seen both kinds.`, 'ok'); done?.(); }
    else say(msg, `${got} ${rest ? 'Now find one that shares evenly.' : 'Now change the numbers to get one that does leave some over.'}`, 'ok');
  };
  root.append(text, h('p', { text: 'Still to deal' }), left, h('p', { text: 'Groups' }), out, h('div', { class: 'row' },
    stepper({ label: 'Total', value: n, min: 4, max: 24, onchange: (v) => { n = v; each = 0; draw(); } }),
    stepper({ label: 'Groups', value: g, min: 2, max: 6, onchange: (v) => { g = v; each = 0; draw(); } }), deal), msg);
  draw();
  [left, out].forEach((el) => { el.refit = fit(el, 24, 30); });
}

/* ---- Column working, one box at a time ---- */
export function columns(root, specs, { done } = {}) {
  let i = 0;
  const host = h('div', { class: 'mount' });
  root.append(host);
  const load = () => {
    const { rows, steps, title, end } = specs[i];
    let k = 0;
    const cells = {};
    const grid = h('div', { class: 'col' }, rows.map((row) => h('div', { class: `${row.rule ? 'rule ' : ''}${row.small ? 'small' : ''}` },
      row.cells.map((c) => {
        const el = h('span', { class: 'c' });
        if (typeof c === 'object') { cells[c.id] = el; el.append(h('span', { class: 'wait' })); } else el.textContent = c;
        return el;
      }))));
    const text = sentence(`${title} = ?`);
    const msg = status();
    const next = button('Next one', () => { i++; load(); });
    next.hidden = true;
    host.replaceChildren(text, grid, msg, next);

    const ask = (grab) => {
      const st = steps[k], cell = cells[st.id], want = String(st.want);
      const input = h('input', { inputmode: 'numeric', autocomplete: 'off', maxlength: want.length, 'aria-label': st.say });
      cell.replaceChildren(input);
      say(msg, st.say);
      if (grab) focus(input);
      input.addEventListener('input', () => {
        if (input.value.length < want.length) return;
        if (input.value !== want) {
          shake(cell);
          say(msg, `Not ${input.value}. ${st.say}`, 'no');
          input.select();
          return;
        }
        cell.replaceChildren(want);
        st.also?.forEach(([id, v]) => cells[id].replaceChildren(String(v)));
        if (++k < steps.length) { ask(true); return; }
        text.textContent = `${title} = ${end}`;
        say(msg, `Done. ${title} = ${end}.`, 'ok');
        if (i < specs.length - 1) { next.hidden = false; focus(next); } else done?.();
      });
    };
    ask(false);
  };
  load();
}

const digits = (n) => [Math.floor(n / 10), n % 10];

export function addColumns(a, b) {
  const [at, ao] = digits(a), [bt, bo] = digits(b), ones = ao + bo, carry = ones > 9 ? 1 : 0;
  return {
    title: `${a} + ${b}`, end: a + b,
    rows: [
      { small: true, cells: ['', carry ? { id: 'c' } : '', ''] },
      { cells: ['', at, ao] }, { cells: ['+', bt, bo], rule: true }, { cells: ['', { id: 't' }, { id: 'o' }] },
    ],
    steps: [
      { id: 'o', want: ones % 10, say: carry ? `Ones first. ${ao} + ${bo} makes ${ones}. Write only its ones digit.` : `Ones first. What is ${ao} + ${bo}?` },
      ...(carry ? [{ id: 'c', want: 1, say: `The other part of ${ones} is a ten. Carry it to the top of the tens column. How many tens is that?` }] : []),
      { id: 't', want: at + bt + carry, say: `Now the tens. What is ${carry ? '1 + ' : ''}${at} + ${bt}?` },
    ],
  };
}

export function subColumns(a, b) {
  const [at, ao] = digits(a), [bt, bo] = digits(b), borrow = ao < bo;
  const [t, o] = borrow ? [at - 1, ao + 10] : [at, ao];
  return {
    title: `${a} − ${b}`, end: a - b,
    rows: [
      { small: true, cells: ['', borrow ? { id: 'bt' } : '', borrow ? { id: 'bo' } : ''] },
      { cells: ['', at, ao] }, { cells: ['−', bt, bo], rule: true }, { cells: ['', { id: 't' }, { id: 'o' }] },
    ],
    steps: [
      ...(borrow ? [
        { id: 'bt', want: t, say: `${ao} is less than ${bo}, so borrow a ten. How many of the ${at} tens are left?` },
        { id: 'bo', want: o, say: `That ten joins the ones. What is 10 + ${ao}?` },
      ] : []),
      { id: 'o', want: o - bo, say: `Ones: what is ${o} − ${bo}?` },
      { id: 't', want: t - bt, say: `Tens: what is ${t} − ${bt}?` },
    ],
  };
}

export function mulColumns(a, b) {
  const [at, ao] = digits(a), ones = ao * b, carry = Math.floor(ones / 10), tens = at * b + carry;
  const sum = `${b} × ${at}${carry ? ` + ${carry}` : ''}`;
  return {
    title: `${a} × ${b}`, end: a * b,
    rows: [
      { small: true, cells: ['', carry ? { id: 'c' } : '', ''] },
      { cells: ['', at, ao] }, { cells: ['×', '', b], rule: true },
      { cells: [tens > 9 ? { id: 'h' } : '', { id: 't' }, { id: 'o' }] },
    ],
    steps: [
      { id: 'o', want: ones % 10, say: carry ? `${b} × ${ao} is ${ones}. Write only its ones digit.` : `What is ${b} × ${ao}?` },
      ...(carry ? [{ id: 'c', want: carry, say: `Carry the tens from ${ones}. How many tens is that?` }] : []),
      { id: 't', want: tens % 10, say: tens > 9 ? `${sum} is ${tens}. Write its ones digit here.` : `What is ${sum}?` },
      ...(tens > 9 ? [{ id: 'h', want: Math.floor(tens / 10), say: `Now write the other digit of ${tens} in front.` }] : []),
    ],
  };
}

export function longDivision(n, d) {
  const [t, o] = digits(n);
  const q1 = Math.floor(t / d), m1 = q1 * d, r1 = t - m1, mid = r1 * 10 + o, q2 = mid / d;
  return {
    title: `${n} ÷ ${d}`, end: n / d,
    rows: [
      { cells: ['', '', { id: 'q1' }, { id: 'q2' }], rule: true },
      { cells: [d, ')', t, o] },
      { cells: ['', '−', { id: 'm1' }, ''], rule: true },
      { cells: ['', '', { id: 'r1' }, { id: 'dn' }] },
      { cells: ['', '−', { id: 'ma' }, { id: 'mb' }], rule: true },
      { cells: ['', '', '', { id: 'z' }] },
    ],
    steps: [
      { id: 'q1', want: q1, say: `How many whole times does ${d} go into ${t}?` },
      { id: 'm1', want: m1, say: `Multiply back. What is ${q1} × ${d}?` },
      { id: 'r1', want: r1, say: `Subtract. What is ${t} − ${m1}?` },
      { id: 'dn', want: o, say: `Bring down the last digit of ${n}.` },
      { id: 'q2', want: q2, say: `How many times does ${d} go into ${mid}?`, also: [['ma', Math.floor(mid / 10)], ['mb', mid % 10]] },
      { id: 'z', want: 0, say: `${q2} × ${d} is ${mid}. What is ${mid} − ${mid}?` },
    ],
  };
}

/* ---- Short quiz with typed answers and hints ---- */
export function quiz(root, items, { done } = {}) {
  let i = 0, first = 0;
  const host = h('div', { class: 'mount' });
  root.append(host);
  const load = () => {
    const it = items[i];
    let tries = 0, hint = 0;
    const input = h('input', { class: 'input', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Your answer' });
    const msg = status();
    const hints = h('ul', { class: 'hints' });
    const check = h('button', { class: 'btn', type: 'submit', text: 'Check' });
    const help = button('Hint', () => {
      hints.append(h('li', {}, eq(it.hints[hint++])));
      help.disabled = hint >= it.hints.length;
    }, true);
    const pic = h('div', { class: 'model' });
    const submit = (e) => {
      e.preventDefault();
      if (input.disabled) { next(); return; }
      const v = input.value.trim().replace('−', '-');
      if (!v || Number.isNaN(Number(v))) { say(msg, 'Type a number first.'); focus(input); return; }
      tries++;
      if (Number(v) !== it.a) { shake(input); say(msg, `Not ${v}. Try again, or take a hint.`, 'no'); input.select(); return; }
      if (tries === 1 && !hint) first++;
      input.disabled = help.hidden = true;
      check.textContent = i < items.length - 1 ? 'Next' : 'See how you did';
      focus(check);
      say(msg, tries === 1 && !hint ? 'Right, first time.' : 'Right.', 'ok');
    };
    host.replaceChildren(h('form', { class: 'mount', onsubmit: submit },
      h('p', { text: `Problem ${i + 1} of ${items.length}` }),
      h('div', { class: 'prompt' }, eq(it.q)), pic,
      h('div', { class: 'type' }, it.q.includes('x') ? eq('x') : null, '=', input),
      hints, h('div', { class: 'row' }, check, help), msg));
    if (!model(pic, it.q)) pic.remove();
    if (i) focus(input);
  };
  const next = () => {
    if (++i < items.length) { load(); return; }
    const bar = h('div', { class: 'model', style: 'width:100%' }, first ? rods(first) : null);
    host.replaceChildren(h('div', { class: 'result' }, sentence(`${first} of ${items.length} right on the first try`), bar,
      button('Do them again', () => { i = first = 0; load(); }, true)));
    fit(bar, 10, 42);
    done?.();
  };
  load();
}

/* ---- Pick the right one of a few ---- */
export function choices(root, rounds, { done } = {}) {
  let i = 0;
  const host = h('div', { class: 'mount' });
  root.append(host);
  const load = () => {
    const r = rounds[i];
    const msg = status();
    const opts = h('div', { class: 'row' }, r.options.map((o) => button(o, (e) => {
      const b = e.currentTarget;
      if (o !== r.answer) { say(msg, r.wrong ?? 'Not that one. Try another.', 'no'); shake(b); return; }
      opts.replaceChildren(h('span', { class: 'btn', text: o }));
      say(msg, r.right, 'ok');
      if (++i < rounds.length) { const n = button('Next', load); n.style.justifySelf = 'start'; host.append(n); focus(n); } else done?.();
    }, true)));
    host.replaceChildren(h('p', { text: `${i + 1} of ${rounds.length}` }), h('div', { class: 'prompt' }, eq(r.q)), h('p', { text: r.ask }), opts, msg);
  };
  load();
}

/* ---- A picture of a problem that does not give the answer away ---- */
export function model(el, prompt) {
  const p = prompt.replace(/^(Compute|Solve:)\s*/i, '').replace(/−/g, '-').trim();
  const cap = (n, text) => h('div', { class: 'cap', style: `width:calc(${n} * var(--u))` }, h('span', { text }));
  // Past 20, unit marks get too fine to read, so show whole tens only
  const flat = (n) => [...rods(n, n <= 20).children].map((r) => { if (n > 20) r.classList.add('block'); return r; });
  const gap = (n, label) => h('span', { class: 'rod unknown', style: `--n:${n}` }, label);
  const xs = (n, x) => Array.from({ length: n }, () => gap(x, eq('x')));
  const line = (...k) => h('div', { class: 'rods' }, k);
  const whole = (x) => Number.isInteger(x) && x > 0;
  let m, width;

  if ((m = p.match(/^(\d+)\s*([+\-×÷])\s*(\d+)$/))) {
    const [a, op, b] = [Number(m[1]), m[2], Number(m[3])];
    if (op === '+') {
      width = a + b;
      el.append(line(flat(a), flat(b)), line(cap(a, a), cap(b, b)));
    } else if (op === '-' && a > b) {
      width = a;
      el.append(line(flat(a)), line(cap(a, a)), line(flat(b), gap(a - b, h('b', { text: '?' }))), line(cap(b, b)));
    } else if (op === '×' && a <= 25 && b <= 30) {
      width = Math.max(b, 12);
      el.classList.add('stacked');
      el.style.setProperty('--rod-h', `${Math.min(26, 200 / a)}px`);
      el.append(...Array.from({ length: a }, () => line([...rods(b, false).children])), h('p', { text: `${a} rows of ${b}` }));
    } else if (op === '÷' && a % b === 0) {
      width = a;
      el.append(line(flat(a)), line(cap(a, a)), line(Array.from({ length: b }, (_, k) => gap(a / b, k ? '' : h('b', { text: '?' })))), h('p', { text: `${a} in ${b} equal parts` }));
    } else return false;
  } else if ((m = p.match(/^(\d*)x(?:\s*([+-])\s*(\d+))?\s*=\s*(\d+)$/))) {
    const [a, b, c, less] = [Number(m[1] || 1), Number(m[3] || 0), Number(m[4]), m[2] === '-'];
    const x = (c + (less ? b : -b)) / a;
    if (!whole(x)) return false;
    width = less ? c + b : c;
    el.append(line(xs(a, x), !less && b ? flat(b) : null), line(flat(c), less ? flat(b) : null));
    if (less) el.append(line(cap(c, c), cap(b, b)));
  } else if ((m = p.match(/^(\d+)x\s*\+\s*(\d+)\s*=\s*(\d+)x\s*\+\s*(\d+)$/))) {
    const [a, b, c, d] = m.slice(1).map(Number);
    const x = (d - b) / (a - c);
    if (!whole(x)) return false;
    width = a * x + b;
    el.append(line(xs(a, x), flat(b)), line(xs(c, x), flat(d)));
  } else return false;
  el.hidden = false;
  fit(el, width, 44);
  return true;
}
