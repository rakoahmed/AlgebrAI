import {
  addColumns, arrayBuilder, button, choices, columns, eq, h, longDivision, measure, mulColumns, numberLine, quiz, share, subColumns,
} from './kit.js';
import { checker, join, takeAway, timesTable } from './activities.js';
import { scaleBox } from './scale.js';

const root = document.getElementById('lesson');
const { slug } = root.dataset;
const store = `algebrai:${document.body.dataset.user}:${slug}`;
const finished = new Set(JSON.parse(localStorage.getItem(store) || '[]'));

const q = (text, a, ...hints) => ({ q: text, a, hints });
const five = (...items) => (el, done) => quiz(el, items, { done });
const work = (...specs) => (el, done) => columns(el, specs, { done });
const hops = (mode, a, b) => (el, done) => numberLine(el, { mode, a, b, need: 2, done });
const HELP = 'Take a hint if you need one.';

// [what this shows, how to mount it], in the order of the titles in src/content.py
const lessons = {
  addition: [
    ['Adding puts two lengths end to end.', join],
    ['Adding moves you forward. Do two different sums.', hops('add', 5, 3)],
    ['Bigger numbers go in columns. Fill in each box.', work(addColumns(23, 45), addColumns(52, 36))],
    [HELP, five(
      q('5 + 3', 8, 'Start with 5 and count up 3 more.', '5, then 6, 7, 8.'),
      q('12 + 7', 19, 'Think of 12 as 10 + 2.', '10 + 2 + 7 is 10 + 9.'),
      q('25 + 18', 43, 'Add the tens, 20 + 10. Then the ones, 5 + 8.', '30 + 13.'),
      q('47 + 36', 83, 'The ones make 13. Write 3 and carry 1.', 'Tens: 1 + 4 + 3 = 8.'),
      q('99 + 1', 100, 'What comes right after 99?', 'It has three digits.'))],
    ['When the ones make 10 or more, a ten moves to the next column.', work(addColumns(27, 38), addColumns(37, 28))],
  ],
  subtraction: [
    ['Subtracting takes part of an amount away.', takeAway],
    ['Subtracting moves you backward. Do two different ones.', hops('sub', 12, 4)],
    ['Line up the places and work right to left.', work(subColumns(58, 23), subColumns(79, 46))],
    [HELP, five(
      q('9 − 4', 5, 'Start at 9 and count back 4.', '8, 7, 6, 5.'),
      q('15 − 8', 7, 'What do you add to 8 to get 15?', '8 + 2 is 10, and 5 more is 15.'),
      q('42 − 15', 27, '2 is less than 5, so borrow a ten.', '12 − 5 = 7, then 3 − 1 = 2.'),
      q('63 − 28', 35, 'Borrow a ten for the ones.', '13 − 8 = 5, then 5 − 2 = 3.'),
      q('100 − 1', 99, 'What comes right before 100?', 'It has two digits.'))],
    ['When the top digit is too small, borrow a ten from the next column.', work(subColumns(52, 28), subColumns(73, 29))],
  ],
  multiplication: [
    ['Multiplying stacks equal rows.', (el, done) => arrayBuilder(el, { rows: 2, cols: 5, target: 24, need: 3, done })],
    ['Multiplying is making the same hop again and again. Do two.', hops('mul', 4, 3)],
    ['Multiply the ones, then the tens.', work(mulColumns(24, 3), mulColumns(36, 4))],
    [HELP, five(
      q('6 × 3', 18, 'Think 6 + 6 + 6.', 'Count by sixes: 6, 12, 18.'),
      q('7 × 8', 56, 'Start from 7 × 10 = 70.', 'Take away 7 × 2 = 14.'),
      q('12 × 5', 60, 'Split 12 into 10 and 2.', '10 × 5 = 50 and 2 × 5 = 10.'),
      q('9 × 9', 81, 'Start from 9 × 10 = 90.', 'Take away one 9.'),
      q('11 × 11', 121, 'Split one 11 into 10 and 1.', '110 + 11.'))],
    ['Every number in the table is a rectangle. Find the ones you are asked for.', timesTable],
  ],
  division: [
    ['Dividing shares an amount equally.', (el, done) => share(el, { done })],
    ['Dividing is also taking away the same amount until nothing is left. Do two.', hops('div', 15, 3)],
    ['Divide, multiply, subtract, bring down.', work(longDivision(84, 6), longDivision(72, 3))],
    [HELP, five(
      q('20 ÷ 4', 5, 'How many fours are in 20?', '4 times what makes 20?'),
      q('56 ÷ 8', 7, '8 times what makes 56?', 'Count by eights: 8, 16, 24, 32, 40, 48, 56.'),
      q('45 ÷ 9', 5, '9 times what makes 45?', '9 × 10 = 90, and 45 is half of that.'),
      q('72 ÷ 9', 8, 'Think of the 9 times table.', '9 × 9 = 81, and 72 is one 9 less.'),
      q('100 ÷ 10', 10, 'How many tens are in 100?', '10 × 10 = 100.'))],
    ['Some lengths do not fit exactly. The gap is the remainder.', (el, done) => measure(el, { tasks: [[12, 3], [13, 3], [17, 5]], done })],
  ],
  equations: [
    ['An equation is a level scale. What you do to one side, do to the other.', (el, done) => {
      const puzzles = [{ a: 1, b: 3, x: 5 }, { a: 1, b: 5, x: 2 }];
      scaleBox(el, { puzzles, loop: false, done: (i) => i === puzzles.length - 1 && done() });
    }],
    ['Every operation has one that undoes it.', (el, done) => choices(el, [
      { q: 'x + 5 = 12', ask: 'What undoes adding 5?', options: ['+ 5', '− 5', '÷ 5'], answer: '− 5', right: 'Subtract 5 from both sides: x = 7.' },
      { q: 'x − 3 = 10', ask: 'What undoes subtracting 3?', options: ['− 3', '× 3', '+ 3'], answer: '+ 3', right: 'Add 3 to both sides: x = 13.' },
      { q: '3x = 18', ask: 'What undoes multiplying by 3?', options: ['÷ 3', '− 3', '× 3'], answer: '÷ 3', right: 'Divide both sides by 3: x = 6.' },
      { q: 'x ÷ 4 = 5', ask: 'What undoes dividing by 4?', options: ['÷ 4', '+ 4', '× 4'], answer: '× 4', right: 'Multiply both sides by 4: x = 20.' },
      { q: '2x + 3 = 11', ask: 'Two things were done to x. Which do you undo first?', options: ['÷ 2', '− 3'], answer: '− 3', right: 'Undo the last thing first, which leaves 2x = 8.', wrong: 'The 3 was added last, so it comes off first.' },
    ], { done })],
    ['One step gets x alone.', five(
      q('x + 5 = 12', 7, 'Subtract 5 from both sides.', 'What is 12 − 5?'),
      q('x − 3 = 10', 13, 'Add 3 to both sides.', 'What is 10 + 3?'),
      q('3x = 18', 6, 'Divide both sides by 3.', 'What is 18 ÷ 3?'),
      q('x ÷ 4 = 5', 20, 'Multiply both sides by 4.', 'What is 5 × 4?'),
      q('x + 9 = 15', 6, 'What do you add to 9 to get 15?', 'What is 15 − 9?'))],
    ['Undo the adding or subtracting first, then the multiplying.', five(
      q('2x + 3 = 11', 4, 'Subtract 3 from both sides.', '2x = 8. Now divide by 2.'),
      q('3x − 2 = 13', 5, 'Add 2 to both sides.', '3x = 15. Now divide by 3.'),
      q('4x + 5 = 21', 4, 'Subtract 5 from both sides.', '4x = 16. Now divide by 4.'),
      q('5x − 10 = 15', 5, 'Add 10 to both sides.', '5x = 25. Now divide by 5.'),
      q('6x + 3 = 27', 4, 'Subtract 3 from both sides.', '6x = 24. Now divide by 6.'))],
    ['Put your answer back in and see if both sides agree.', checker],
  ],
}[slug];

const tabs = [...document.querySelectorAll('[data-step]')];
const stage = document.getElementById('stage');
const finish = document.getElementById('finish');
let at = 0;

const mark = () => {
  tabs.forEach((t, i) => {
    t.toggleAttribute('data-done', finished.has(i));
    if (i === at) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current');
  });
  finish.hidden = finished.size < tabs.length;
};

function open(i) {
  at = i;
  const [intro, mount] = lessons[i];
  const body = h('div', { class: 'mount' });
  const foot = h('footer', { class: 'row' });
  stage.replaceChildren(h('header', {}, h('h2', { text: tabs[i].textContent }), h('p', {}, eq(intro))), body, foot);
  mark();
  mount(body, () => {
    finished.add(i);
    localStorage.setItem(store, JSON.stringify([...finished]));
    if (at !== i) return;
    mark();
    if (i < tabs.length - 1) {
      foot.replaceChildren(button(`Next: ${tabs[i + 1].textContent}`, () => { open(i + 1); root.scrollIntoView({ block: 'start', behavior: 'smooth' }); }));
    } else if (!finish.hidden) finish.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}
tabs.forEach((t, i) => t.addEventListener('click', () => open(i)));
open(Math.max(0, tabs.findIndex((_, i) => !finished.has(i))));
