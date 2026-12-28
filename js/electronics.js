// Pickups, controls, output jacks, pickguard and the rear control cover.
import * as THREE from 'three';
import { SECTIONS, WOODS, opt } from './data.js';
import { bake } from './bake.js';
import { woodMaterial } from './woods.js';
import { bodyMaterials } from './finish.js';
import { metal, plastic, cavity } from './materials.js';
import { slab, rect, circle, slot, box, lathe, knurled, place, batch } from './parts.js';
const looks = SECTIONS.filter(([t]) => /body|finish/i.test(t)).flatMap(([, gs]) => gs.map(g => g.id));      // the rear cover can match the body
export const deps = [...new Set(['shape', 'strings', 'config', 'scaleType', 'multi', 'fixed', 'perp', 'radius', 'frets', 'wire', 'gauge', 'edges', 'edgeW', 'config2', 'bridgePu', 'neckPu', 'puColor', 'puTint', 'poles', 'mount', 'controls', 'switch', 'mini', 'knob', 'jack', 'hw', 'bridge', 'cover', 'guard', ...looks])];
const { PI, sin, cos, sqrt, hypot, abs, min, max } = Math, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- helpers ----
const bright = s => metal(s.hw, /chrome|nickel/.test(s.hw) ? 'polished' : 'satin');
const at = (M, x = 0, y = 0, z = 0, o) => M.clone().multiply(place(x, y, z, o));
const turn = (p, q) => q.map(([x, y]) => [p.x + x * cos(p.angle) - y * sin(p.angle), p.Y + x * sin(p.angle) + y * cos(p.angle)]);
const remap = (g, f) => { const { position: p, normal: n, uv } = g.attributes; for (let i = 0; i < p.count; i++) uv.setXY(i, ...f(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i))); return g; };
const drape = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + f(p.getX(i), p.getY(i))); return g; };
const inset = (q, d) => q.map(([x, y], i) => { const [a, b] = q.at(i - 1), [c, e] = q[(i + 1) % q.length], l = hypot(c - a, e - b); return [x - (e - b) / l * d, y + (c - a) / l * d]; });
// Frame on a surface z = f(x, Y): z outwards (side -1: the back of the body), x at angle a
function seat(f, x, Y, a = 0, side = 1, lift = 0) {
  const z = V(f(x - 5, Y) - f(x + 5, Y), f(x, Y - 5) - f(x, Y + 5), 10).normalize().multiplyScalar(side), u = V(cos(a), sin(a), 0).projectOnPlane(z).normalize();
  return new THREE.Matrix4().makeBasis(u, z.clone().cross(u), z).setPosition(V(x, Y, f(x, Y)).addScaledVector(z, lift));
}
function hull(q) {
  q = [...q].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = q => { const h = []; for (const p of q) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) <= (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0])) h.pop(); h.push(p); } return h.slice(0, -1); };
  return [...half(q), ...half([...q].reverse())];
}
// Smooth outline around circles [[x, y, r]...], pulled in where ok(x, y) fails. Star-shaped about c
function blob(circles, c, ok, N, K) {
  const H = hull(circles.flatMap(([x, y, r]) => circle(r, x, y, 24))), dir = i => [cos(i / N * TAU), sin(i / N * TAU)];
  const r = Array.from({ length: N }, (_, i) => { const [u, v] = dir(i); let t = min(...H.map(([x, y], j) => { const [X, Y] = H[(j + 1) % H.length], a = Y - y, b = x - X, d = a * u + b * v; return d > 1e-9 ? (a * (x - c[0]) + b * (y - c[1])) / d : 1e9; })); while (t > 4 && !ok(c[0] + t * u, c[1] + t * v)) t -= .75; return t; });
  const around = (q, f) => q.map((_, i) => f(Array.from({ length: 2 * K + 1 }, (_, j) => q[(i + j - K + N) % N])));             // local minimum, then mean: never beyond the limits
  return around(around(r, w => min(...w)), w => w.reduce((a, b) => a + b) / w.length).map((t, i) => { const [u, v] = dir(i); return [c[0] + t * u, c[1] + t * v]; });
}

// ---- own textures ----
const cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const NOISE = `
  vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), u = p - i; u = u * u * (3. - 2. * u); return mix(mix(h2(i).x, h2(i + vec2(1., 0.)).x, u.x), mix(h2(i + vec2(0., 1.)).x, h2(i + 1.).x, u.x), u.y); }
  float fbm(vec2 p){ return (vn(p) * 8. + vn(p * 2.03 + 3.1) * 4. + vn(p * 4.1 + 7.7) * 2. + vn(p * 8.3 + 1.9)) / 15.; }`;
const baked = (name, region, ppm, frag, { wrap, uniforms, ...o } = {}) => once(name, () => {
  const b = bake({ region, ppm, frag: NOISE + frag, wrap, uniforms }), [x, y, w, h] = region;
  for (const t of [b.color, b.normal, b.orm]) { t.repeat.set(1 / w, 1 / h); t.offset.set(-x / w, -y / h); }
  return new THREE.MeshPhysicalMaterial({ name, map: b.color, normalMap: b.normal, roughnessMap: b.orm, metalnessMap: b.orm, roughness: 1, metalness: 1, ...o });
});
const SHELLS = { pearloid: [0, [20, -60, 170, 260], 8], tortoise: [1, [20, -60, 170, 260], 8], abalone: [2, [-9, -9, 18, 18], 48], pearl: [3, [-9, -9, 18, 18], 48] };
const shell = kind => baked(kind, SHELLS[kind][1], SHELLS[kind][2], `
  uniform int mode;
  void bake(vec2 p){
    if (mode == 0) {
      vec2 q = p / 7.5 + .45 * vec2(fbm(p / 8.), fbm(p / 8. + 9.)), i = floor(q), f = q - i, id = i; float d1 = 9., d2 = 9.;
      for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y); float d = length(g + h2(i + g) - f); if (d < d1) { d2 = d1; d1 = d; id = i + g; } else d2 = min(d2, d); }
      vec2 r = h2(id + 17.); float a = r.x * 6.283, flow = .5 + .5 * sin(dot(p, vec2(cos(a), sin(a))) * 2.6 + 7. * fbm(p * .5 + r * 9.));
      float v = mix(.55, .9, clamp(.15 + .6 * r.y + .35 * flow, 0., 1.)) * mix(.84, 1., smoothstep(0., .08, d2 - d1));
      outColor = pow(v * vec3(1., 1.005, .985), vec3(2.2)); outNormal = normalize(vec3((r - .5) * .3 + (flow - .5) * .08, 1.)) * .5 + .5; outOrm = vec3(1., .32, .3);
    } else if (mode == 1) {
      vec2 w = p + 11. * vec2(fbm(p / 13.), fbm(p / 13. + 9.)); float a = fbm(w / 12.), b = fbm(w / 6. + 4.);
      outColor = mix(mix(vec3(.3, .03, .012), vec3(.56, .13, .03), smoothstep(.4, .7, b)), vec3(.014, .005, .004), smoothstep(.44, .58, a)); outOrm = vec3(1., .35, 0.);
    } else {
      vec2 w = p + 2.4 * vec2(fbm(p / 3.2), fbm(p / 3.2 + 5.)); float t = w.x * .5 + w.y * .22 + 2.6 * fbm(w / 2.8), n = fbm(w * 1.1 + 3.); vec3 hue = .5 + .5 * cos(6.28318 * (t * .6 + vec3(.05, .38, .62)));
      float vein = smoothstep(.0, .13, abs(fract(t * .9 + n) - .5));
      outColor = mode == 2 ? mix(vec3(.03, .2, .22), hue * vec3(.5, .72, .68), .7) * (.35 + 1.1 * n) * mix(.22, 1., vein) : vec3(.72, .71, .66) * (.78 + .4 * n) + (hue - .5) * vec3(.07, .06, .08);
      outNormal = normalize(vec3(sin(t * 9.) * .12, cos(t * 7. + n * 6.) * .12, 1.)) * .5 + .5; outOrm = vec3(1., .3, mode == 2 ? .45 : .25);
    }
  }`, { uniforms: { mode: SHELLS[kind][0] }, clearcoat: 1, clearcoatRoughness: .04 });
const agedNickel = () => baked('aged nickel', [0, 0, 120, 60], 20, 'void bake(vec2 p){ float a = fbm(p / 9.), b = fbm(p * vec2(.25, 5.)), c = fbm(p / 2.2 + 40.), wear = smoothstep(.4, .66, a * .7 + c * .3); outColor = mix(vec3(.6, .54, .45), vec3(.4, .35, .27), wear) * (.88 + .22 * b); outNormal = normalize(vec3(0., (b - .5) * .09, 1.)) * .5 + .5; outOrm = vec3(1., .3 + .16 * wear + .1 * b, 1.); }', { wrap: THREE.MirroredRepeatWrapping });
const tape = () => baked('coil tape', [0, 0, 4, 4], 48, 'void bake(vec2 p){ vec2 g = floor(p / .4), f = fract(p / .4) - .5; outNormal = normalize(vec3(mod(g.x + g.y, 2.) > .5 ? vec2(f.x, 0.) : vec2(0., f.y), .9)) * .5 + .5; outColor = vec3(.016) * (1.3 - dot(f, f)); outOrm = vec3(1., .72, 0.); }', { wrap: THREE.RepeatWrapping });
const led = () => once('led', () => new THREE.MeshPhysicalMaterial({ name: 'led', color: '#400a06', emissive: '#ff2a14', emissiveIntensity: 2.4, roughness: .4 }));

// ---- pickups. Local frame: x along the pickup, y to the neck, z = 0 at its top face ----
function pickup(s, L, p) {
  const id = p.role === 'bridge' ? s.bridgePu : s.neckPu, kind = /p90/.test(id) ? 'p90' : /single|gales|twin-blade|mini-humbucker/.test(id) ? 'single' : p.kind, { pk } = opt(s, 'puColor'), span = (L.n - 1) * 10.3;
  const sealed = s.poles === 'none-sealed-cover' || kind !== 'p90' && /fishman|emg|focus|sustaniac|polarity/.test(id), open = kind === 'humbucker' && !sealed && /coil|wood/.test(pk);
  const [len, wid, r] = open ? [span + 17, 34.9, 8.7] : { humbucker: [span + 18.8, 38.6, 2.4], single: [span + 18.7, 17.6, 8.6], p90: [span + 33.2, 34.5, 5.5] }[kind];
  return { ...p, kind, pk, sealed, open, len, wid, r, span, twin: /twin-blade|mini-humbucker/.test(id), screw: /kiesel/.test(id) ? 'torx' : /nazgul|juggernaut/.test(id) ? 'hex' : 'slot' };
}
// Cavity: tight around the pickup, with a well for the mounting screw at each end
function well({ kind, len, wid, r }) {
  const a = len / 2 + 1.2, b = wid / 2 + 1.2; if (kind === 'p90') return rect(a * 2, b * 2, r + 1.2); if (kind === 'single') return slot(b * 2, b - a - 8, 0, a + 8 - b, 0, 18);
  const q = rect(a * 2, b * 2, r + 1.2), k = q.length / 4, ear = e => Array.from({ length: 19 }, (_, i) => { const t = (i / 18 - .5) * 2.92; return [e * (a - .9 + 8.3 * cos(t)), e * 8.3 * sin(t)]; });
  return [...q.slice(0, k), ...ear(1), ...q.slice(k, 3 * k), ...ear(-1), ...q.slice(3 * k)];
}
// Plane through the undersides of the outer strings, lowered by gap
function under(L, p, gap) {
  const [a, z] = [L.strings[0], L.strings.at(-1)], low = (t, Y) => t.at(Y)[2] - t.d / 2, xa = a.at(p.Y)[0], k = (low(z, p.Y) - low(a, p.Y)) / (z.at(p.Y)[0] - xa), v = (low(z, p.Y + 10) - low(z, p.Y - 10)) / 20;
  return (x, Y) => low(a, p.Y) + (x - xa) * k + (Y - p.Y) * v - gap;
}
// Positions under the strings along a row at distance c from the pickup's centre line
const poleX = (L, p, c) => L.strings.map(t => { let x = 0; for (let i = 0; i < 3; i++) x = (t.at(p.Y + x * sin(p.angle) + c * cos(p.angle))[0] - p.x + c * sin(p.angle)) / cos(p.angle); return x; });
function skins(s) {
  const o = opt(s, 'puColor');
  if (o.pk === 'wood') { const m = woodMaterial(o.wood, { region: [-36, -68, 72, 136], finish: 'oil', ppm: 12, tint: opt(s, 'puTint').c?.[0] }); return () => m; }
  return { cover: () => /nickel/.test(o.id) ? agedNickel() : metal(/black|chrome|gold/.exec(o.id)[0], 'brushed'), paint: () => plastic(o.c[0], { gloss: .6, coat: 1 }), coil: i => plastic(o.c[i], { gloss: .52 }) }[o.pk];
}
function addPickup(b, s, L, p, surf) {
  const M = seat(under(L, p, p.role === 'neck' ? 3 : 2.4), p.x, p.Y, p.angle), skin = skins(s), hw = metal(s.hw, 'polished'), black = plastic('#121214', { gloss: .5 });
  const shape = (g, d, i = 0, y = 0) => b.add(skin(i), p.pk === 'wood' ? remap(g, (x, v, z, nx, ny) => [v + y + ny * (d - z), x + nx * (d - z)]) : g, at(M, 0, y, -d));     // wood grain runs along the pickup
  if (p.open) {
    const w = 17.3, h = (p.len - w) / 2, coil = w => slot(w, -h, 0, h, 0, 22);
    for (const [i, e] of [[0, 1], [1, -1]]) {
      shape(slab(coil(w), 1.9, { bevel: [.3, .6], seg: 4 }), 1.9, i, e * 8.78);
      b.add(tape(), slab(coil(w - 2.4), 6.5, { bevel: 0 }), at(M, 0, e * 8.78, -8.4)); b.add(black, slab(coil(w), 1.4, { bevel: .3 }), at(M, 0, e * 8.78, -9.8));
    }
    b.add(metal('nickel', 'brushed'), slab(rect(p.len + .6, 36, 4), 1.1, { bevel: .2 }), at(M, 0, 0, -10.9));
  } else {
    shape(slab(rect(p.len, p.wid, p.r), 15, { bevel: [0, { humbucker: p.sealed ? .8 : 1.3, single: 1.3, p90: 2.2 }[p.kind]], seg: 5 }), 15);
    if (p.sealed && p.kind === 'humbucker' && p.pk === 'coil') b.add(s.puColor === 'black-coils' ? metal('black', 'brushed') : skin(0), slab(rect(p.len - 2.6, p.wid - 2.6, 1.3), .5, { bevel: [0, .18] }), at(M, 0, 0, -.28));
  }
  const dark = (r, x, y) => b.add(cavity(), lathe([[r, .03], [0, .03]], 28), at(M, x, y));
  if (!p.sealed) {
    const rail = s.poles === 'blades' || p.twin, outer = p.role === 'bridge' ? -1 : 1, plated = { black: metal('black'), gold: metal('gold', 'polished') }[s.poles];
    const rows = p.kind === 'humbucker' ? p.open || rail ? [[outer * 8.78, 1], [outer * -8.78, 0]] : [[outer * 9.6, 1]] : p.twin ? [[4.2, 0], [-4.2, 0]] : [[0, p.kind === 'p90']];
    for (const [c, threaded] of rows) if (rail) b.add(plated || metal('steel'), slab(rect(p.span + 6, 1.8, .85), 2.4, { bevel: [0, .45] }), at(M, 0, c, -1.8));
      else poleX(L, p, c).forEach((x, i) => {
        if (!threaded) return b.add(plated || metal('steel'), lathe([[2.42, -1.5], [2.42, .42], [0, .52]], 32, .35), at(M, x, c));
        dark(2.95, x, c); b.screw(plated || metal('nickel', 'polished'), at(M, x, c, { slot: .95, torx: .4, hex: .5 }[p.screw], { rz: i * 2.4 }), 2.45, p.screw, p.screw === 'slot' ? 'button' : 'cap');
      });
  }
  if (p.kind === 'p90') { const q = poleX(L, p, 0); for (const i of [1, L.n - 3]) { const x = (q[i] + q[i + 1]) / 2; dark(2.6, x, 0); b.screw(hw, at(M, x, 0, .08), 2.1, 'phillips', 'csk'); } }
  if (s.mount !== 'direct-mount') {
    const h = p.role === 'neck' ? 4.5 : 6.5, w = p.len + 18, d = p.wid + 6.2, R = seat(surf.top, p.x, p.Y, p.angle);
    b.add(plastic(opt(s, 'mount').c[0], { gloss: .55 }), slab(rect(w, d, 4.5), h, { bevel: [0, 1], holes: [rect(p.len + 1.6, p.wid + 1.6, p.r + .8)], seg: 4 }), R);
    for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0]]) if (y || p.kind !== 'single') b.screw(hw, at(R, x * (w / 2 - 4), y * (d / 2 - 3.6), h + .1, { rz: x + y }), y ? 1.6 : 1.9, 'phillips', 'csk');
  } else if (p.kind !== 'p90') for (const e of [-1, 1]) {
    b.add(p.open || p.pk === 'cover' ? metal('nickel', 'brushed') : black, slab(rect(12, 13, 2.5), 1, { bevel: .15 }), at(M, e * (p.len / 2 + 2.6), 0, -19)); b.screw(hw, at(M, e * (p.len / 2 + 4.4), 0, -16.4, { rz: e }), 2.4, 'phillips');
  }
}

// ---- controls ----
function knob(b, s, M, spin, { r = 9.2, z0 = 1.3, h = 14.4 } = {}) {
  const k = s.knob, t = z0 + h, m = at(M, 0, 0, 0, { rz: spin }), hw = bright(s), dot = (mat, z) => b.add(mat, lathe([[.75, -.5], [.75, .05], [0, .05]], 20), at(m, 0, r * .62, z));
  if (z0 < 2) b.add(metal('steel'), lathe([[7, 0], [7, .6], [3.1, .7], [3.1, z0 + .4]], 40), m);
  if (/metal/.test(k)) {
    const inlay = { 'metal-w-abalone': 'abalone', 'metal-w-white-pearl': 'pearl' }[k];
    b.add(hw, lathe([[2, z0], [r - .8, z0], [r, z0 + .6], [r, z0 + 1.2], [r - .4, z0 + 1.5]], 64), m); b.add(hw, knurled(r, h - 3, { pitch: .92, depth: .27, ends: .3 }), at(m, 0, 0, z0 + 1.2));
    b.add(hw, lathe([[r - .4, t - 2.1], [r, t - 1.8], [r, t - 1], [r - 1, t], ...(inlay ? [[r - 1.9, t + .05], [r - 1.95, t - .3]] : [[r * .55, t + .32], [0, t + .45]])], 64), m);
    if (inlay) b.add(shell(inlay), remap(lathe([[r - 1.95, t - .05], [r * .5, t + .15], [0, t + .2]], 64), (x, y) => [x, y]), m); else dot(s.hw === 'black' ? metal('steel') : cavity(), t + .28);
  } else if (/plastic/.test(k)) {
    const m1 = plastic(opt(s, 'knob').c[0], { gloss: .78 });
    b.add(m1, lathe([[2, z0], [r - .2, z0], [r + .35, z0 + .5], [r + .35, z0 + 1.4], [r - .3, z0 + 2]], 64), m); b.add(m1, knurled(r, h - 4.2, { type: 'straight', pitch: 1.35, depth: .4, ends: .4 }), at(m, 0, 0, z0 + 1.6));
    b.add(m1, lathe([[r - .4, t - 2.9], [r - .1, t - 2.5], [r - .4, t - 1.3], [r - 1.6, t - .35], [r * .5, t + .1], [0, t + .25]], 64, .3), m); dot(plastic(k === 'black-plastic' ? '#eeece4' : '#17171a'), t + .02);
  } else {
    const wood = woodMaterial(k === 'ebony' ? k : Object.keys(WOODS).find(w => /tamarind/.test(w)), { region: [-28, -28, 56, 56], finish: 'satin', ppm: 22 });
    b.add(wood, remap(lathe([[2, z0], [r - 1, z0], [r - .1, z0 + .9], [r + .1, z0 + 3], [r - .1, t - 3], [r - .7, t - 1.2], [r - 2.4, t - .1], [r * .4, t + .35], [0, t + .45]], 64, .5), (x, y, z, nx, ny) => [x + nx * (t - z), y + ny * (t - z)]), m); dot(plastic('#eeece4'), t + .2);
  }
}
const hexagon = r => Array.from({ length: 6 }, (_, i) => [r * cos(i * PI / 3), r * sin(i * PI / 3)]);
// x runs along the slot, towards the neck
function addSwitch(b, s, M) {
  const hw = metal(s.hw, 'polished'), tip = plastic({ 'white-plastic': '#f0eee8', 'cream-plastic': '#ead9ae' }[s.knob] || '#121214', { gloss: .72 });
  if (s.switch === '3-way-toggle') {
    const B = at(M, 0, 0, 3.2, { ry: .3 });
    b.add(hw, lathe([[10, 0], [10, .9], [5, .9]], 56, .3), M); b.add(hw, knurled(7.6, 2.8, { type: 'straight', pitch: .9, depth: .25, ends: .35 }), at(M, 0, 0, .9)); b.add(hw, lathe([[5.6, 3], [5.6, 4.3], [5.1, 4.7], [3.6, 4.7], [2.4, 3.4]], 40), M);
    b.add(hw, lathe([[1.9, 0], [1.9, 10]], 24), B); b.add(tip, lathe([[1.7, 8], [2.9, 8.3], [3.6, 10.5], [3.9, 15], [3.5, 18.6], [2.1, 20.3], [0, 20.8]], 36, .4), B); return;
  }
  const k = s.switch === 'slim-line-5-way' ? .76 : 1, B = at(M, 0, 0, -13, { ry: .5 });
  for (const x of [-20.8, 20.8]) b.screw(hw, at(M, x, 0, .3, { rz: x }), 2.8 * k, 'phillips', 'csk');
  b.add(metal('steel', 'polished'), box(4.2 * k, 1.1 * k, 24, .3), at(B, 0, 0, 12)); b.add(tip, lathe([[1.3, 0], [2.1, .3], [3, 3], [3.25, 6.5], [3, 10], [2, 12], [0, 12.7]].map(([r, z]) => [r * k, z]), 32, .4), at(B, 0, 0, 19.5));
}
function addMini(b, s, M, i) {
  const hw = metal(s.hw, 'polished');
  if (s.mini === 'kill') { b.add(hw, lathe([[8.4, 0], [8.4, 1.3], [7.7, 2.2], [6.7, 2.2], [6.5, 1.5]], 56, .3), M); b.add(led(), lathe([[6.55, 1.6], [5.25, 1.9]], 56), M); b.add(hw, lathe([[5.3, 1.2], [5.3, 2.9], [4.7, 3.3], [2.5, 3.05], [0, 2.95]], 56, .3), M); return; }
  b.add(hw, lathe([[5.6, 0], [5.6, .5], [3, .5]], 36), M); b.add(hw, slab(hexagon(4.6), 2, { bevel: [.1, .35], corner: .4, holes: [circle(2.8)] }), at(M, 0, 0, .5));
  b.add(hw, lathe([[2.95, .5], [2.95, 3.1], [2.65, 3.35], [2.95, 3.6], [2.65, 3.85], [2.95, 4.1], [2.6, 4.6], [1.7, 4.6], [1.5, 3.6]], 32, .06), M); b.add(hw, lathe([[1.15, -1], [1.3, 3], [1.9, 7.5], [1.75, 9.6], [0, 10.3]], 24, .5), at(M, 0, 0, 4, { ry: i % 2 ? -.24 : .24 }));
}

// ---- output jacks ----
const onBack = s => /back/.test(s.jack), bow = ({ length, width }) => ({ h: length / 2, w: width / 2, R: (length * length + width * width) / (4 * width) });     // jack plate: two arcs of radius R
function plateGap(j, x, y) { const { h, w, R } = bow(j), c = cos(j.angle), s = sin(j.angle), u = abs((x - j.x) * c + (y - j.Y) * s), v = abs((y - j.Y) * c - (x - j.x) * s), d = R - w; return u * d < (v + d) * h ? hypot(u, v + d) - R : hypot(u - h, v); }
// 1/4" jack from outside: washer, hex nut, threaded bushing, dark hole
function socket(b, mat, M) {
  b.add(mat, lathe([[7.9, 0], [7.9, .7], [4.6, .7]], 40), M); b.add(mat, slab(hexagon(7.3), 2.3, { bevel: [.1, .4], corner: .5, holes: [circle(4.5)] }), at(M, 0, 0, .7, { rz: .2 }));
  b.add(metal('steel', 'polished'), lathe([[4.6, .7], [4.6, 3.3], [4.3, 3.55], [4.6, 3.8], [4.3, 4.05], [4.6, 4.3], [4.2, 4.7], [3.4, 4.7], [3.2, 4.4], [3.2, .2]], 40, .06), M); b.add(cavity(), lathe([[3.25, .4], [0, .4]], 28), M);
}
function cup(b, mat, M, rise, depth) { b.add(mat, lathe([[12.3, 0], [12.3, rise * .55], [11.2, rise], [9.4, rise], [8.9, rise - .5], [8.9, -depth], [0, -depth]], 64, .45), M); socket(b, mat, at(M, 0, 0, -depth)); }
// Pressed oval plate with a scoop sloping down to the jack; the plug leaves along +x, TILT above the surface
const TILT = .56, SCOOP = { r: 9, deep: 18.5, x: 1.5 };
function addJackPlate(b, s, j, M) {
  const { w, R } = bow(j), mat = bright(s), { r, deep, x: x0 } = SCOOP, S = sin(TILT), C = cos(TILT), top = 1.15, N = 96, cx = x0 + top * C / S, pos = [], uv = [], idx = []; let m;
  const curve = (a, c, e, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return a.map((v, k) => u * u * v + 2 * u * t * c[k] + t * t * e[k]); });
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, wall = (t, k = 1) => [x0 - k * r * cos(a) * S + t * C, k * r * sin(a), k * r * cos(a) * C + t * S], t1 = (top - r * cos(a) * C) / S, rim = wall(t1), l = hypot(rim[0] - cx, rim[1]), u = (rim[0] - cx) / l, v = rim[1] / l;
    const B = cx * u + abs(v) * (R - w), end = sqrt(B * B - cx * cx - (R - w) ** 2 + R * R) - B, on = (d, z) => [cx + u * d, v * d, z];
    const row = [wall(-deep, 0), wall(-deep, .45), ...curve(wall(-deep, 1 - 1.5 / r), wall(-deep), wall(1.5 - deep), 5), ...curve(wall(t1 - 2), rim, on(l + 2, top), 7), on((l + 1 + end) / 2, top), ...Array.from({ length: 7 }, (_, q) => on(end - 1 + sin(q * PI / 12), top - 1 + cos(q * PI / 12))), on(end, -.3)];
    m = row.length; for (const [j, q] of row.entries()) { pos.push(...q); uv.push(q[0], q[1]); if (j < m - 1) { const a = i * m + j, d = (i + 1) % N * m + j; idx.push(a, d + 1, a + 1, a, d, d + 1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  b.add(mat, g, M); socket(b, mat, at(M, x0 - deep * C, 0, -deep * S, { ry: PI / 2 - TILT }));
  for (const x of [-25.8, 25.8]) b.screw(metal(s.hw, 'polished'), at(M, x, 0, top + .1, { rz: x }), 2.5, 'phillips', 'csk');
}
function addJack(b, s, L, surf) {
  if (onBack(s)) return addJackPlate(b, s, L.backJack, seat(surf.back, L.backJack.x, L.backJack.Y, L.backJack.angle, -1));
  if (s.jack === 'front-flush') return cup(b, bright(s), seat(surf.top, L.jack.x, L.jack.Y, .4), 1, 8);
  const o = L.outline, n = o.length, d = p => hypot(p[0] - L.jack.x + 12, p[1] + 14), i = o.reduce((a, p, j) => d(p) < d(o[a]) ? j : a, 0), a = o[(i - 5 + n) % n], c = o[(i + 5) % n], T = V(c[0] - a[0], c[1] - a[1], 0).normalize(), out = V(T.y, -T.x, 0);
  cup(b, bright(s), new THREE.Matrix4().makeBasis(T, out.clone().cross(T), out).setPosition(...o[i], -L.BODY_T / 2), 2.6, -.4);
}

// ---- plates over the controls ----
const blade = L => /5-way/.test(L.switch.type), along = w => ({ ...w, angle: w.angle + PI / 2 });
const spots = (L, k, sw, mini) => [...L.knobs.map(q => [q.x, q.Y, k]), ...L.minis.map(q => [q.x, q.Y, mini]), ...(L.switch.type === 'none' ? [] : turn(along(L.switch), [[-1, 0], [1, 0]].map(q => [q[0] * (blade(L) ? 23 : 3), 0])).map(q => [...q, sw]))];
const farFrom = (o, x, y, d) => o.every(p => hypot(p[0] - x, p[1] - y) > d);
function controlCover(s, L) {
  const q = spots(L, 16, 11, 11), edge = L.outline.filter(p => p[0] > 20), j = onBack(s) && L.backJack; if (q.length < 2) q[0][2] = 21;
  return blob(q, [0, 1].map(i => q.reduce((a, c) => a + c[i], 0) / q.length), (x, y) => farFrom(edge, x, y, 10) && !(j && plateGap(j, x, y) < 4.5), 150, 4);
}
function addCover(b, s, L, surf) {
  const o = controlCover(s, L), { x0, y0, w, h } = L.FRAME, own = s.cover === 'match-body', q = inset(o, 5.2);
  const mat = own ? bodyMaterials(s, L).back : s.cover === 'black' ? plastic('#121214', { gloss: .4 }) : woodMaterial(s.cover, { region: [20, -70, 180, 210], finish: 'satin', ppm: 8 }), g = drape(slab(o, 2, { bevel: [.35, 0] }), surf.back);
  b.add(mat, own ? remap(g, (x, y) => [(x - x0) / w, (y - y0) / h]) : g);
  for (let i = 0; i < 5; i++) b.screw(metal(s.hw, 'polished'), seat(surf.back, ...q[Math.round((i + .35) * o.length / 5) % o.length], i, -1, .05), 2.2, 'phillips', 'csk');
}
const PLIES = { 'black-multi-layer': ['#101012', '#e9e7e0', '#101012'], 'black-satin': ['#1b1b1e', '#1b1b1e', '#1b1b1e'], white: ['#f2f0ea', '#17171a', '#f2f0ea'], 'white-pearloid': ['#f2f0ea', '#17171a', 'pearloid'], cream: ['#ead9ae', '#17171a', '#ead9ae'], 'red-tortoise': ['#17171a', '#f2f0ea', 'tortoise'], 'mirror-gold': ['gold', 'gold', 'gold'] }, GUARD = 2.3;
function addGuard(b, s, L, surf, pickups) {
  const x0 = max(...pickups.flatMap(p => turn(p, well(p)).map(q => q[0]))) + 2, edge = L.outline.filter(p => p[0] > 20), front = s.jack === 'front-flush';
  const o = blob([[x0 + 10, L.end - 8, 10], [x0 + 10, 26, 10], ...spots(L, 24, 19, 14)], [x0 + 34, 62], (x, y) => x > x0 && farFrom(edge, x, y, 8) && !(front && hypot(x - L.jack.x, y - L.jack.Y) < 15), 240, 5), holes = blade(L) ? [turn(along(L.switch), slot(3, -14, 0, 14, 0))] : [], q = inset(o, 5.2);
  PLIES[s.guard].forEach((c, j) => b.add(c === 'gold' ? metal('gold', 'polished') : c[0] === '#' ? plastic(c, { gloss: s.guard === 'black-satin' ? .4 : .8 }) : shell(c), drape(slab(inset(o, j * .55), .8, { bevel: [0, .5], holes }), surf.top), place(0, 0, j * .75)));
  for (let i = 0; i < 10; i++) { const [x, y] = q[Math.round((i + .5) * o.length / 10) % o.length]; if (L.knobs.every(k => hypot(k.x - x, k.Y - y) > 13)) b.screw(metal(s.hw, 'polished'), seat(surf.top, x, y, i, 1, GUARD + .05), 1.9, 'phillips', 'csk'); }
}

export function build(s, L, surf) {
  const b = batch(), lift = s.guard === 'none' ? 0 : GUARD, pickups = L.pickups.map(p => pickup(s, L, p)), on = (q, a) => seat(surf.top, q.x, q.Y, a, 1, lift);
  for (const p of pickups) addPickup(b, s, L, p, surf);
  if (lift) addGuard(b, s, L, surf, pickups);
  L.knobs.forEach((k, i) => { const M = on(k, 0), spin = [-.7, .5, 2.2, -1.9][i]; if (s.controls === 'vm' && i) { knob(b, s, M, spin, { r: 9.7, h: 6.4 }); knob(b, s, M, spin + 1, { r: 6.4, z0: 8.1, h: 9.4 }); } else knob(b, s, M, spin); });
  if (L.switch.type !== 'none') addSwitch(b, s, on(L.switch, L.switch.angle + PI / 2));
  L.minis.forEach((m, i) => addMini(b, s, on(m, L.switch.angle + PI / 2), i));
  addJack(b, s, L, surf); addCover(b, s, L, surf);
  return b.into(new THREE.Group());
}
// Holes the body needs
export function routes(s, L) {
  const out = L.pickups.map(p => ({ side: 'top', outline: turn(p, well(pickup(s, L, p))), depth: 18 }));
  if (blade(L)) out.push({ side: 'top', outline: turn(along(L.switch), slot(2, -13, 0, 13, 0)), depth: 14 });
  if (s.jack === 'front-flush') out.push({ side: 'top', outline: circle(10, L.jack.x, L.jack.Y, 40), depth: 14 });
  if (onBack(s)) out.push({ side: 'back', outline: turn(L.backJack, rect(40.6, 19.4, 6.5, .65, 0)), depth: 24 });
  out.push({ side: 'back', outline: inset(controlCover(s, L), -.3), depth: 2.2 });
  return out;
}
