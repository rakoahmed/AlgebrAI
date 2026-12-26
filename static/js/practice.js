import { h, eq, minus } from './kit.js';
import { picture } from './picture.js';

const $ = (id) => document.getElementById(id);
const form = $('answer-form');
const prompt = $('prompt');
const raw = prompt.textContent.trim();

prompt.replaceChildren(...eq(raw.replace(/^(Compute|Solve:)\s*/i, '')));
picture($('model'), raw);

/* choose or type, remembered for next time */
const input = $('answer-text');
const setMode = (mode, grab) => {
  const typing = mode === 'text';
  // A disabled fieldset is not submitted, so only one answer is ever sent
  $('mcq').hidden = $('mcq').disabled = typing;
  $('typed').hidden = $('typed').disabled = !typing;
  $('mode').textContent = typing ? 'Show the choices' : 'Type my answer';
  localStorage.setItem('algebrai:mode', mode);
  if (typing && grab) input.focus({ preventScroll: true });
};
$('mode').addEventListener('click', () => { form.querySelectorAll('.oops').forEach((e) => e.remove()); setMode($('typed').hidden ? 'text' : 'mcq', true); });
setMode(localStorage.getItem('algebrai:mode') === 'text' ? 'text' : 'mcq', matchMedia('(hover: hover)').matches);
$('sign').addEventListener('click', () => {
  input.value = /^[-−]/.test(input.value) ? input.value.slice(1) : `-${input.value}`;
  input.focus();
});

/* two hints, then the worked answer, each kept on screen */
let hints = 0;
$('hint').addEventListener('click', async () => {
  const btn = $('hint');
  btn.disabled = true;
  try {
    const res = await fetch(btn.dataset.url, { method: 'POST', body: new URLSearchParams({ item_id: form.elements.item_id.value, hints_used: hints }) });
    if (!res.ok) throw new Error(res.status);
    const { hint } = await res.json();
    $('hints').append(h('li', {}, h('b', { text: hints < 2 ? `Hint ${hints + 1}` : 'Worked answer' }), eq(hint)));
    hints += 1;
    form.elements.hints_used.value = hints;
    btn.textContent = hints === 1 ? 'Another hint' : 'Show the worked answer';
    btn.hidden = hints > 2;
  } catch {
    $('hints').append(h('li', { text: 'The hint did not load. Check your connection and try again.' }));
  }
  btn.disabled = false;
});

/* check the answer in place */
const started = performance.now();
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  form.elements.time_sec.value = ((performance.now() - started) / 1000).toFixed(1);
  const data = new URLSearchParams(new FormData(form));
  data.set('answer', (data.get('answer') ?? '').replace('−', '-'));
  const send = form.querySelector('[type=submit]');
  send.disabled = true;
  try {
    const res = await fetch(form.action, { method: 'POST', headers: { 'X-Requested-With': 'fetch' }, body: data });
    if (!res.ok || !res.headers.get('content-type')?.includes('json')) throw new Error(res.status);
    show(await res.json());
  } catch {
    send.disabled = false;
    $('verdict').replaceChildren(h('p', { class: 'note error', text: 'Your answer did not go through. Check your connection and try again.' }));
  }
});

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase() || Math.abs(Number(a) - Number(b)) < 0.001;
const tidy = (a) => minus(a.trim() !== '' && Number.isFinite(Number(a)) ? +Number(a).toFixed(3) : a);

function show(r) {
  $('actions').hidden = true;
  input.disabled = $('sign').disabled = true;
  $('mcq').classList.add('done');
  $('mcq').querySelectorAll('input').forEach((el) => {
    if (same(el.value, r.answer)) el.parentElement.classList.add('is-right');
    else if (el.checked) el.parentElement.classList.add('is-wrong');
  });
  const next = h('button', { class: 'btn', type: 'button', text: 'Next problem', onclick: () => location.reload() });
  // Show the working only when it says more than the answer does
  const flat = (t) => t.replace(/[\s.]/g, '').replace(/−/g, '-');
  const obvious = !r.solution || flat(r.solution) === flat(`${raw.replace(/^(Compute|Solve:)\s*/i, '')}=${r.answer}`);
  const line = !r.correct && !obvious ? eq(r.solution) : r.messages[0]?.replace(/ The correct answer is .*$/, '');
  $('verdict').replaceChildren(h('div', { class: `verdict${r.correct ? '' : ' no'}` },
    h('div', {}, h('h2', { text: r.correct ? 'Right' : `The answer is ${tidy(r.answer)}` }), line ? h('p', {}, line) : null), next));
  next.focus({ preventScroll: true });
  $('verdict').scrollIntoView({ block: 'nearest', behavior: 'smooth' });

  for (const [concept, { before, after }] of Object.entries(r.mastery)) {
    const row = document.querySelector(`[data-concept="${CSS.escape(concept)}"]`);
    if (!row) continue;
    row.querySelector('.fill').style.setProperty('--p', after);
    const d = Math.round(after * 100) - Math.round(before * 100);
    const label = row.querySelector('[data-pct]');
    label.textContent = `${Math.round(after * 100)}%`;
    if (d) label.before(h('span', { class: `delta ${d > 0 ? 'up' : 'down'}`, text: `${d > 0 ? '+' : '−'}${Math.abs(d)}`, 'aria-label': `${d > 0 ? 'up' : 'down'} ${Math.abs(d)}` }), ' ');
  }
}

/* time in this sitting, counted only while the page is in view, with a nudge to rest every 20 minutes */
let last = Date.now();
const bank = () => {
  const now = Date.now();
  const spent = Number(sessionStorage.getItem('algebrai:spent') || 0) + (document.hidden ? 0 : Math.min(now - last, 60000));
  last = now;
  sessionStorage.setItem('algebrai:spent', spent);
  return spent;
};
const tick = () => {
  const m = Math.floor(bank() / 60000);
  $('timer').hidden = !m;
  if (m) $('timer').textContent = `${m} minute${m === 1 ? '' : 's'} this sitting.`;
  const block = Math.floor(m / 20);
  if (block <= Number(sessionStorage.getItem('algebrai:rested') || 0)) return;
  sessionStorage.setItem('algebrai:rested', block);
  const toast = h('div', { class: 'toast', role: 'status' },
    h('i', { 'aria-hidden': 'true' }), h('p', {}, h('b', { text: `${m} minutes in` }), 'Rest your eyes for five, then come back.'),
    h('button', { class: 'btn small', type: 'button', text: 'Got it', onclick: () => { toast.classList.add('gone'); setTimeout(() => toast.remove(), 220); } }));
  document.body.append(toast);
};
tick();
setInterval(tick, 15000);
document.addEventListener('visibilitychange', () => { last = Date.now(); });
addEventListener('pagehide', bank);
