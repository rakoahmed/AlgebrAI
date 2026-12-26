import { h, s } from './kit.js';

document.querySelectorAll('time[datetime]').forEach((t) => {
  t.textContent = new Date(t.dateTime).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
});

const root = document.getElementById('strip');
if (root) {
  const data = JSON.parse(document.getElementById('strip-data').textContent);
  // Scale to the 90th percentile so one long pause does not flatten the rest
  const sorted = data.map((d) => d.s).sort((a, b) => a - b);
  const p90 = sorted[Math.floor((sorted.length - 1) * 0.9)] || 10;
  const max = [10, 20, 30, 60, 120, 300, 600, 1800].find((n) => n >= p90) ?? Math.ceil(p90 / 600) * 600;
  const W = 1000, L = 52, H = 110, mid = 122, slot = (W - L) / Math.max(data.length, 12), w = Math.min(24, slot - 4);
  const svg = s('svg', { viewBox: `0 0 ${W} 244`, role: 'group', 'aria-label': 'Time per answer, oldest first' });
  for (const [v, y] of [[max, mid - H], [0, mid], [max, mid + H]]) {
    svg.append(
      s('line', { x1: L, x2: W, y1: y, y2: y, stroke: v ? 'var(--line)' : 'var(--ink)', 'stroke-width': v ? 1 : 2 }),
      s('text', { x: 0, y: y + 5 }, v >= 60 ? `${v / 60} min` : `${v} s`));
  }
  const tip = h('div', { class: 'tip', hidden: true });
  data.forEach((d, i) => {
    const x = L + slot * i + (slot - w) / 2;
    const len = Math.max(4, Math.min(1, d.s / max) * H), r = Math.min(4, len / 2);
    const path = d.ok
      ? `M${x} ${mid - 1}v${r - len}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${len - r}z`
      : `M${x} ${mid + 1}v${len - r}q0 ${r} ${r} ${r}h${w - 2 * r}q${r} 0 ${r} ${-r}v${r - len}z`;
    const text = `${d.q}: ${d.ok ? 'right' : 'wrong'} in ${Math.round(d.s)} s${d.h ? `, ${d.h} hint${d.h > 1 ? 's' : ''}` : ''}`;
    const on = () => {
      const k = svg.getBoundingClientRect().width / W;
      tip.textContent = text; tip.hidden = false;
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.min(root.clientWidth - half, Math.max(half, (x + w / 2) * k))}px`;
      tip.style.top = `${(d.ok ? mid - len : mid) * k}px`;
    };
    const off = () => { tip.hidden = true; };
    svg.append(s('g', { tabindex: 0, role: 'img', 'aria-label': text, onpointerenter: on, onpointerleave: off, onfocus: on, onblur: off },
      s('path', { class: 'm', d: path, fill: d.ok ? 'var(--right)' : 'var(--wrong)' }),
      s('rect', { class: 'hit', x: L + slot * i, y: 0, width: slot, height: 244 })));
  });
  root.append(svg, tip);
}
