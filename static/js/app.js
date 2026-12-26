// Behaviour every page shares.
import { h } from './kit.js';

document.addEventListener('click', (e) => e.target.closest('[data-close]')?.parentElement.remove());

// Our own message under a field, in place of the browser's bubble
const complain = (form) => {
  form.querySelectorAll('.oops').forEach((e) => e.remove());
  form.querySelectorAll('[aria-invalid]').forEach((e) => { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); });
  const bad = [...form.elements].filter((e) => e.willValidate && !e.checkValidity());
  const asked = new Set();
  bad.forEach((el, i) => {
    if (asked.has(el.name)) return;
    asked.add(el.name);
    const v = el.validity;
    const text = v.customError ? el.validationMessage : el.type === 'radio' ? 'Pick an answer first.' : el.type === 'file' ? 'Choose a CSV file first.'
      : v.rangeOverflow || v.rangeUnderflow || v.badInput ? `Use a number from ${el.min} to ${el.max}.` : 'Fill this in to continue.';
    const note = h('p', { class: 'oops', id: `oops-${i}`, role: 'alert', text });
    (el.closest('.field, fieldset, .drop') ?? el).after(note);
    el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', note.id);
  });
  bad[0]?.focus();
  return bad.length > 0;
};
document.querySelectorAll('form.form').forEach((f) => { f.noValidate = true; });
document.addEventListener('input', (e) => {
  const f = e.target.closest?.('form.form');
  if (f?.querySelector('.oops')) { e.target.removeAttribute('aria-invalid'); document.getElementById(e.target.getAttribute('aria-describedby'))?.remove(); }
});

// Ask before deleting
const ask = (question) => new Promise((done) => {
  const box = h('dialog', { class: 'ask-first', 'aria-label': question },
    h('form', { method: 'dialog' }, h('h2', { text: question }), h('p', { text: 'You can’t undo this.' }),
      h('div', { class: 'row' }, h('button', { class: 'btn danger', value: 'yes', text: 'Delete' }), h('button', { class: 'btn alt', value: 'no', autofocus: true, text: 'Keep it' }))));
  box.addEventListener('close', () => { done(box.returnValue === 'yes'); box.remove(); });
  box.addEventListener('click', (e) => { if (e.target === box) box.close('no'); });
  document.body.append(box);
  box.showModal();
});
document.addEventListener('submit', async (e) => {
  const form = e.target;
  if (form.matches('form.form') && complain(form)) { e.preventDefault(); e.stopPropagation(); return; }
  if (!form.dataset?.confirm) return;
  e.preventDefault();
  if (await ask(form.dataset.confirm)) form.submit();
}, true);

// Small pop-ups close when you click away or press Escape
document.addEventListener('click', (e) => document.querySelectorAll('details.pop[open]').forEach((d) => { if (!d.contains(e.target)) d.open = false; }));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('details.pop[open]').forEach((d) => { d.open = false; d.querySelector('summary').focus(); }); });

// File picker shows what you chose
document.querySelectorAll('.drop input').forEach((el) => {
  const [title, line] = [el.nextElementSibling, el.nextElementSibling.nextElementSibling];
  ['dragenter', 'dragover'].forEach((t) => el.addEventListener(t, () => el.parentElement.classList.add('over')));
  ['dragleave', 'drop'].forEach((t) => el.addEventListener(t, () => el.parentElement.classList.remove('over')));
  el.addEventListener('change', () => { if (el.files[0]) { title.textContent = el.files[0].name; line.textContent = 'Click to choose a different file'; } });
});

// Sign up: catch a mistyped password before it reaches the server
const signup = document.querySelector('[data-signup]');
if (signup) {
  const { password: a, password2: b } = signup.elements;
  const check = () => b.setCustomValidity(b.value && a.value !== b.value ? 'The two passwords do not match.' : '');
  a.addEventListener('input', check);
  b.addEventListener('input', check);
}

// Sign-in pages have the scale to play with, where there is room for it
const beside = document.querySelector('[data-scale]');
if (beside && matchMedia('(min-width: 981px)').matches) {
  import('./scale.js').then(({ scaleBox }) => scaleBox(beside, { puzzles: [{ a: 2, b: 1, x: 3 }, { a: 1, b: 4, x: 5 }, { a: 3, b: 2, x: 2 }] }));
}

// Glass tabs: one highlight glides to the link under the pointer
const mouse = (e) => e.pointerType !== 'touch';
const light = (el, e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`); };
document.querySelectorAll('.glass').forEach((nav) => {
  const pane = h('i', { class: 'pane', 'aria-hidden': 'true' });
  nav.prepend(pane);
  nav.addEventListener('pointermove', (e) => {
    const a = mouse(e) && e.target.closest('a, button');
    if (!a) return;
    const box = a.getBoundingClientRect();
    pane.style.cssText = `--x:${a.offsetLeft}px;--w:${a.offsetWidth}px;top:${a.offsetTop}px;height:${a.offsetHeight}px;--mx:${e.clientX - box.left}px;--my:${e.clientY - box.top}px`;
    if (!nav.classList.contains('lit')) { void pane.offsetWidth; nav.classList.add('lit'); requestAnimationFrame(() => nav.classList.add('slide')); }
  });
  nav.addEventListener('pointerleave', () => nav.classList.remove('lit', 'slide'));
});
// The same light on anything you press
document.addEventListener('pointermove', (e) => {
  const el = mouse(e) && e.target.closest?.('.btn, .acts button, .lit-by, .answers label');
  if (el) light(el.matches('label') ? el.querySelector('span') : el, e);
}, { passive: true });

// Filter a table by any text in the row, including raw skill tags
document.querySelectorAll('[data-filter]').forEach((input) => {
  const rows = [...document.querySelectorAll(`${input.dataset.filter} tbody tr`)];
  const text = rows.map((r) => `${r.textContent} ${r.querySelector('[data-tags]')?.dataset.tags ?? ''}`.toLowerCase());
  const count = document.getElementById(`${input.id}-count`);
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    let n = 0;
    rows.forEach((r, i) => { r.hidden = !text[i].includes(q); n += !r.hidden; });
    count.textContent = `${n} problem${n === 1 ? '' : 's'}`;
  });
});

// Lessons index: how far this student got on this device
document.querySelectorAll('[data-lesson]').forEach((el) => {
  const done = JSON.parse(localStorage.getItem(`algebrai:${document.body.dataset.user}:${el.dataset.lesson}`) || '[]').length;
  if (done) el.textContent = done === 5 ? 'Lesson finished' : `${done} of 5 done`;
  el.parentElement.querySelectorAll('.bead i').forEach((b, i) => b.classList.toggle('on', i < done));
});
