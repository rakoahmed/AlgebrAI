// The 3D balance scale: a·x + b = c, solved by lifting blocks off both sides.
// Buttons under it do everything the pointer can, and it still works without WebGL.
import * as THREE from '../vendor/three.min.js';
import { h } from './kit.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FACE = 'Parkinsans, system-ui, sans-serif';

/* stage: positioned box holding a canvas, .eq, .acts and .tip.
   frame(): { top, left } edges in px the scale has to stay clear of. */
export async function mountScale(stage, { puzzles, frame = () => ({ top: 16, left: 0 }), loop = true, done } = {}) {
  const [canvas, eq, acts, tip] = ['canvas', '.eq', '.acts', '.tip'].map((q) => stage.querySelector(q));
  await document.fonts.load(`800 100px ${FACE}`).catch(() => {});

  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { canvas.hidden = true; }
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  if (renderer) {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.VSMShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new THREE.RoomEnvironment(), 0.03).texture;
    scene.environmentIntensity = 0.55;
  }
  const sun = new THREE.DirectionalLight('#fff3e6', 2.6);
  sun.position.set(-5, 11, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -4 });
  sun.shadow.radius = 14; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const fill = new THREE.DirectionalLight('#fff', 1.5); fill.position.set(2, 3, 12);
  scene.add(sun, fill);

  const gloss = (color, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2, ...more });
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  const curve = (pts) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 72);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#7d1444', opacity: 0.26 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* the scale */
  const white = gloss('#ffffff'), red = gloss('#f2382c');
  scene.add(mesh(curve([[0.001, 0], [1.25, 0], [1.32, 0.08], [1.3, 0.26], [1.1, 0.36], [0.5, 0.52], [0.3, 0.9], [0.24, 1.6], [0.22, 2.2], [0.001, 2.2]]), red));
  const beam = new THREE.Group(); beam.position.y = 2.3; scene.add(beam);
  beam.add(mesh(new THREE.RoundedBoxGeometry(6.4, 0.26, 0.5, 6, 0.13), white));
  const hub = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.62, 56), red); hub.rotation.x = Math.PI / 2; beam.add(hub);
  const dish = curve([[0.001, 0], [1.5, 0], [1.72, 0.07], [1.8, 0.2], [1.76, 0.24], [1.66, 0.14], [1.46, 0.09], [0.001, 0.09]]);
  const pans = [-1, 1].map((side) => {
    const g = new THREE.Group(); g.position.x = side * 2.95; beam.add(g);
    g.add(mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.42, 32), red, 0, 0.26), mesh(dish, white, 0, 0.45));
    const load = new THREE.Group(); load.position.y = 0.55; g.add(load); g.load = load;
    return g;
  });

  /* the blocks */
  const face = (text, bg, fg) => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
    g.fillStyle = fg; g.font = `800 190px ${FACE}`; g.textAlign = 'center';
    const m = g.measureText(text); g.fillText(text, 128, 128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const X = 1.12, U = 0.56;
  const xGeo = new THREE.RoundedBoxGeometry(X, X, X, 6, 0.17), uGeo = new THREE.RoundedBoxGeometry(U, U, U, 5, 0.1);
  const skin = {
    x: gloss('#ffffff', { map: face('x', '#2440e0', '#ffffff') }),
    u: gloss('#ffffff', { map: face('1', '#ffcb12', '#4a0c2b') }),
    g: gloss('#ffffff', { map: face('1', '#12b374', '#ffffff') }),
  };

  let at = 0, xs, left, right, blocks = [], solved = false, held = null, hover = null;
  const P = () => puzzles[at];
  const spots = { 1: [[0, -0.2]], 2: [[-0.62, -0.3], [0.62, -0.3]], 3: [[-0.62, 0.35], [0.62, 0.35], [0, -0.75]] };
  function slot(b) {
    const peers = blocks.filter((o) => o.side === b.side && o.kind === b.kind && !o.gone), i = peers.indexOf(b), row = U + 0.04;
    if (b.kind === 'x') { const [x, z] = spots[peers.length][i]; return [x, X / 2, z]; }
    if (b.side === 0) return [(i - (peers.length - 1) / 2) * row, U / 2, 0.98];
    const lay = Math.floor(i / 6), j = i % 6;
    return [((j % 3) - 1) * row + (lay % 2) * 0.05, U / 2 + lay * (U + 0.01), (j < 3 ? 0.5 : -0.5) * row + 0.1];
  }
  function add(kind, side, wait) {
    const m = mesh(kind === 'x' ? xGeo : uGeo, skin[kind]);
    const b = { m, kind, side, wait, v: new THREE.Vector3(), spin: 0, gone: false };
    m.userData.b = b; blocks.push(b); pans[side].load.add(m);
    const p = slot(b); m.position.set(p[0], calm ? p[1] : 7 + Math.random() * 2, p[2]);
    m.rotation.y = (Math.random() - 0.5) * 0.28; m.visible = calm || !wait;
  }
  function start() {
    blocks.forEach((b) => b.m.removeFromParent()); blocks = []; solved = false;
    const { a, b, x } = P(); xs = a; left = b; right = a * x + b;
    let d = 0.15; const next = () => (d += 0.055);
    for (let i = 0; i < a; i++) add('x', 0, next());
    for (let i = 0; i < b; i++) add('u', 0, next());
    for (let i = 0; i < right; i++) add('u', 1, next());
    say();
  }
  function fly(b, vx, vy = 7 + Math.random() * 2) {
    b.gone = true; scene.attach(b.m); b.v.set(vx ?? (b.side ? 1 : -1) * (2 + Math.random() * 2), vy, 1.5); b.spin = 5;
  }
  function lift(b, vx) {
    if (!b || b.gone || solved || b.kind !== 'u') return;
    if (b.side) right--; else left--;
    fly(b, vx || (b.side ? 2.4 : -1.4), 8.5);
    say();
  }
  const top = (side) => blocks.filter((b) => b.side === side && b.kind === 'u' && !b.gone).at(-1);
  function finish() { // one x is left holding x blocks, so open it
    const { x } = P(); solved = true;
    blocks.filter((b) => !b.gone && b.kind === 'x').slice(1).forEach((b) => fly(b));
    blocks.filter((b) => !b.gone && b.side === 1).slice(x).forEach((b) => fly(b));
    xs = 1; right = x;
    setTimeout(() => {
      const box = blocks.find((b) => b.kind === 'x' && !b.gone); if (box) fly(box);
      for (let i = 0; i < x; i++) add('g', 0, 0.05 * i + 0.01);
    }, calm ? 0 : 700);
    say();
    done?.(at);
  }

  const press = (text, fn, cls) => h('button', { type: 'button', text, onclick: fn, class: cls });
  const both = press('Take 1 off both sides', () => { lift(top(0), -2.4); lift(top(1), 2.4); });
  const share = press('', finish, 'go');
  const again = press('Start over', start);
  const more = press('Try another', () => { at = (at + 1) % puzzles.length; start(); }, 'go');
  acts.append(both, share, again, more);
  function say() {
    const { a, x } = P(), l = xs * x + left, level = l === right;
    if (!solved && a === 1 && !left && level) { finish(); return; }
    eq.replaceChildren(h('b', { text: xs === 1 ? 'x' : `${xs}x` }), `${left ? ` + ${left}` : ''} ${level ? '=' : l > right ? '>' : '<'} ${right}`);
    const ready = !solved && !left && level;
    share.textContent = `Split into ${a} equal groups`;
    both.disabled = !left || !right; both.hidden = solved || ready; share.hidden = !ready; again.hidden = solved;
    more.hidden = !solved || (!loop && at === puzzles.length - 1);
    tip.textContent = solved ? (a > 1 ? `Each x was hiding ${x} blocks.` : `The x was hiding ${x} blocks.`)
      : !level ? `Not level. Take ${Math.abs(l - right)} off the ${l > right ? 'left' : 'right'} side too.`
      : left ? 'Tap or drag a yellow block to lift it off.' : `Only x is left on this side. Split both sides into ${a}.`;
  }
  start();
  if (!renderer) return;

  /* pointer */
  const ray = new THREE.Raycaster(), spot = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3();
  const aim = (e) => { const r = canvas.getBoundingClientRect(); spot.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(spot, cam); };
  const under = (e) => { aim(e); return ray.intersectObjects(blocks.filter((b) => !b.gone).map((b) => b.m))[0]?.object.userData.b; };
  canvas.addEventListener('pointermove', (e) => {
    if (held) {
      aim(e); if (ray.ray.intersectPlane(plane, hit)) held.to = held.b.m.parent.worldToLocal(hit.clone());
      held.far = Math.max(held.far, Math.hypot(e.clientX - held.x, e.clientY - held.y)); return;
    }
    const b = under(e); hover = b?.kind === 'u' && !solved ? b : null; canvas.style.cursor = hover ? 'grab' : '';
  });
  canvas.addEventListener('pointerdown', (e) => {
    const b = under(e); if (!b || b.kind !== 'u' || solved) return;
    canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
    plane.setFromNormalAndCoplanarPoint(cam.getWorldDirection(new THREE.Vector3()).negate(), b.m.getWorldPosition(new THREE.Vector3()));
    held = { b, x: e.clientX, y: e.clientY, far: 0, to: null };
  });
  const drop = (e) => {
    if (!held) return;
    const { b, far, to } = held; held = null; canvas.style.cursor = '';
    if (e.type === 'pointercancel') return;
    const p = slot(b);
    if (far < 6 || (to && Math.hypot(to.x - p[0], to.y - p[1]) > 1)) lift(b, to ? Math.sign(to.x - p[0]) * 2.5 : 0);
  };
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);

  /* fit the scale into the room above the equation, centred on it */
  const corner = new THREE.Vector3();
  const outline = (w, H) => {
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const px = [], py = [];
    for (const p of [[-4.8, 2.9, 0], [4.8, 2.9, 0], [-4.4, 4.6, 0], [4.4, 4.6, 0], [0, 0, 1.35], [-1.35, 0, 0], [1.35, 0, 0]]) { corner.set(...p).project(cam); px.push((corner.x + 1) * w / 2); py.push((1 - corner.y) * H / 2); }
    return { l: Math.min(...px), r: Math.max(...px), t: Math.min(...py), b: Math.max(...py) };
  };
  function size() {
    const w = stage.clientWidth, H = stage.clientHeight; if (!w || !H) return;
    const o = stage.getBoundingClientRect(), e = eq.getBoundingClientRect(), narrow = innerWidth < 860;
    const mid = e.left - o.left + e.width / 2, base = e.top - o.top - (narrow ? 14 : 28), f = frame(o, narrow);
    const room = 2 * Math.min(w - mid - 14, mid - f.left - 14);
    renderer.setSize(w, H, false); cam.aspect = w / H; cam.clearViewOffset();
    let dist = 20, box;
    for (let i = 0; i < 5; i++) {
      cam.position.set(0, dist * 0.3 + 1.5, dist * 0.95); cam.lookAt(0, 2.2, 0); box = outline(w, H);
      if (i < 4) dist *= Math.max((box.r - box.l) / room, (box.b - box.t) / Math.max(80, base - f.top));
    }
    const down = narrow ? base - box.b : (base + f.top) / 2 - (box.t + box.b) / 2;
    cam.setViewOffset(w, H, (box.l + box.r) / 2 - mid, -down, w, H); cam.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(stage); size();

  let angle = 0, speed = 0, last = performance.now(), seen = true;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(stage);
  renderer.setAnimationLoop((t) => {
    if (!canvas.isConnected) { renderer.setAnimationLoop(null); renderer.dispose(); return; }
    const dt = Math.min(0.033, (t - last) / 1000); last = t;
    if (!seen) return;
    const settling = solved || blocks.some((b) => b.wait > 0);
    const want = settling ? 0 : Math.max(-0.24, Math.min(0.24, (P().x * xs + left - right) * 0.07));
    speed += ((want - angle) * 70 - speed * 7) * dt; angle = calm ? want : angle + speed * dt;
    beam.rotation.z = angle; pans.forEach((p) => { p.rotation.z = -angle; });
    for (const b of blocks) {
      const { m } = b;
      if (b.wait > 0) { b.wait -= dt; if (b.wait > 0) continue; m.visible = true; }
      if (b.gone) {
        if (calm) { m.visible = false; continue; }
        b.v.y -= 20 * dt; m.position.addScaledVector(b.v, dt); m.rotation.x += b.spin * dt; m.rotation.z += b.spin * 0.6 * dt;
        if (m.position.y < -6) m.visible = false;
        continue;
      }
      const mine = held?.b === b, p = mine && held.to ? held.to.toArray() : slot(b);
      if (calm) { m.position.set(...p); continue; }
      if (hover === b && !held) p[1] += 0.14;
      const k = mine ? 420 : 190, c = mine ? 34 : 17;
      ['x', 'y', 'z'].forEach((ax, i) => { b.v[ax] += ((p[i] - m.position[ax]) * k - b.v[ax] * c) * dt; m.position[ax] += b.v[ax] * dt; });
    }
    renderer.render(scene, cam);
  });
}

// The scale in its own box, for lessons, concepts and the sign-in pages
export function scaleBox(root, options) {
  const box = h('div', { class: 'scalebox' }, h('canvas', { 'aria-hidden': 'true' }),
    h('div', { class: 'desk' }, h('div', { class: 'eq', role: 'status' }), h('div', { class: 'acts' }), h('p', { class: 'tip' })));
  root.append(box);
  return mountScale(box, options);
}
