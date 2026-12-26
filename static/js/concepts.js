import { arrayBuilder, h, measure, numberLine } from './kit.js';
import { scaleBox } from './scale.js';

const toys = {
  addition: (el) => numberLine(el, { mode: 'add', a: 6, b: 5 }),
  subtraction: (el) => numberLine(el, { mode: 'sub', a: 13, b: 5 }),
  multiplication: (el) => arrayBuilder(el, { rows: 4, cols: 6 }),
  division: (el) => measure(el, { tasks: [[13, 4]], free: true }),
  equations: (el) => scaleBox(el, { puzzles: [{ a: 1, b: 3, x: 5 }, { a: 2, b: 3, x: 4 }, { a: 3, b: 2, x: 3 }] }),
};
document.querySelectorAll('[data-toy]').forEach((el) => toys[el.dataset.toy](el));

// Videos load only when asked for
document.querySelectorAll('.video button').forEach((b) => b.addEventListener('click', () => {
  const box = b.parentElement;
  box.replaceChildren(h('iframe', {
    src: `https://www.youtube-nocookie.com/embed/${box.dataset.video}?autoplay=1`,
    title: b.getAttribute('aria-label').replace('Play the ', ''), allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: true,
  }));
}));

// Mark the section being read
const links = [...document.querySelectorAll('.ref > .glass a')];
const mark = (id) => links.forEach((a) => (a.hash === `#${id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
const seen = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && mark(e.target.id)), { rootMargin: '-20% 0px -70%' });
document.querySelectorAll('.entry').forEach((el) => seen.observe(el));
mark(location.hash.slice(1) || 'addition');
