// Pickups, controls, output jacks, pickguard and the rear control cover.
import * as THREE from 'three';
import { WOODS, opt } from './data.js';
import { bake } from './bake.js';
import { fillet } from './head.js';
import { woodMaterial } from './woods.js';
import { bodyMaterials, FINISH_KEYS } from './finish.js';      // the rear cover can match the body
import { metal, plastic, cavity } from './materials.js';
import { slab, rect, circle, slot, box, lathe, knurled, spring, loft, place, batch, remap } from './parts.js';
export const deps = [...new Set([...FINISH_KEYS, 'frets', 'pu', 'puCover', 'puLay', 'puColor', 'puTint', 'poles', 'mount', 'controls', 'knob', 'switch', 'tipCol', 'mini', 'jack', 'hw', 'cover', 'guard'])];
const { PI, sin, cos, sqrt, hypot, abs, min, max } = Math, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- helpers ----
const bright = s => metal(s.hw, /chrome|nickel/.test(s.hw) ? 'polished' : 'satin');
const at = (M, x = 0, y = 0, z = 0, o) => M.clone().multiply(place(x, y, z, o));
const turn = (p, q) => q.map(([x, y]) => [p.x + x * cos(p.angle) - y * sin(p.angle), p.Y + x * sin(p.angle) + y * cos(p.angle)]);
const within = (q, x, y) => q.reduce((c, [a, b], i) => { const [d, e] = q.at(i - 1); return b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a ? !c : c; }, false);
const grow = (q, d) => q.map((p, i) => { const n = (u, v) => { const l = hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[1] - u[1]) / l, (u[0] - v[0]) / l]; }, a = n(q.at(i - 1), p), c = n(p, q[(i + 1) % q.length]), k = max(.4, 1 + a[0] * c[0] + a[1] * c[1]); return [p[0] + d * (a[0] + c[0]) / k, p[1] + d * (a[1] + c[1]) / k]; });
// Frame on a surface z = f(x, Y): z outwards (side -1: the back of the body), x at angle a
function seat(f, x, Y, a = 0, side = 1, lift = 0) {
  const z = V(f(x - 5, Y) - f(x + 5, Y), f(x, Y - 5) - f(x, Y + 5), 10).normalize().multiplyScalar(side), u = V(cos(a), sin(a), 0).projectOnPlane(z).normalize();
  return new THREE.Matrix4().makeBasis(u, z.clone().cross(u), z).setPosition(V(x, Y, f(x, Y)).addScaledVector(z, lift));
}
// Lays a flat plate on the surface z = f(x, Y). Edges longer than `step` are halved first, so that the middle follows too
function drape(g, f, step = 10) {
  const a = ['position', 'normal', 'uv'].map(k => [g.attributes[k].itemSize, [...g.attributes[k].array]]), [p, n] = [a[0][1], a[1][1]]; let idx = [...g.index.array];
  for (let from = 0; from !== p.length / 3;) {
    from = p.length / 3; const mid = new Map(), out = [], half = (i, j) => {
      if (hypot(p[3 * i] - p[3 * j], p[3 * i + 1] - p[3 * j + 1]) <= step) return [];
      const k = min(i, j) * 1e6 + max(i, j); if (!mid.has(k)) { mid.set(k, p.length / 3); for (const [c, v] of a) for (let q = 0; q < c; q++) v.push((v[i * c + q] + v[j * c + q]) / 2); } return [mid.get(k)];
    };
    for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = idx.slice(i, i + 3), q = [a, ...half(a, b), b, ...half(b, c), c, ...half(c, a)], s = q.findIndex(v => v >= from), m = q.length; if (s < 0) out.push(a, b, c); else for (let k = 1; k < m - 1; k++) out.push(q[s], q[(s + k) % m], q[(s + k + 1) % m]); }
    idx = out;
  }
  for (let i = 0; i < p.length; i += 3) { const [x, y] = [p[i], p[i + 1]], z = f(x, y); n[i] -= n[i + 2] * (f(x + .5, y) - z) * 2; n[i + 1] -= n[i + 2] * (f(x, y + .5) - z) * 2; p[i + 2] += z; }
  const r = new THREE.BufferGeometry().setIndex(idx); ['position', 'normal', 'uv'].forEach((k, i) => r.setAttribute(k, new THREE.Float32BufferAttribute(a[i][1], a[i][0]))); return r;
}
// Oval-head Phillips screw standing in its countersink on the surface of M
function oval(b, mat, M, r, rz = 0) { b.add(cavity(), lathe([[r + .22, .02], [r - .4, .02]], 40), M); b.screw(mat, at(M, 0, 0, r * .42, { rz }), r, 'phillips', 'button', r * .42); }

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
const SHELLS = { pearloid: [0, [20, -60, 170, 260], 6], tortoise: [1, [20, -60, 170, 260], 8], abalone: [2, [-9, -9, 18, 18], 48], pearl: [3, [-9, -9, 18, 18], 48] };
const shell = kind => baked(kind, SHELLS[kind][1], SHELLS[kind][2], `
  uniform int mode;
  void bake(vec2 p){
    if (mode == 0) {
      vec2 q = p / vec2(7.5, 5.5) + .9 * vec2(fbm(p / 9.), fbm(p / 9. + 9.)), i = floor(q), f = q - i, tilt = vec2(0.); float v = 0., sum = 0.;      // overlapping flakes, each a soft ramp in its own direction
      for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), c = h2(i + g), d = g + c - f, r = h2(i + g + 17.); float a = r.x * 6.283, w = exp(-11. * dot(d, d)); v += w * (r.y + 1.1 * dot(d, vec2(cos(a), sin(a)))); tilt += w * (r - .5); sum += w; }
      v = v / sum + .5 * (fbm(q * vec2(5., 1.6)) - .5);
      outColor = pow(mix(.7, .97, smoothstep(-.1, 1.05, v)) * vec3(1., 1.002, .985), vec3(2.2)); outNormal = normalize(vec3(tilt / sum * .22, 1.)) * .5 + .5; outOrm = vec3(1., .3, .12);
    } else if (mode == 1) {
      vec2 w = p + 11. * vec2(fbm(p / 13.), fbm(p / 13. + 9.)); float a = fbm(w / 12.), b = fbm(w / 6. + 4.);
      outColor = mix(mix(vec3(.3, .03, .012), vec3(.56, .13, .03), smoothstep(.4, .7, b)), vec3(.014, .005, .004), smoothstep(.44, .58, a)); outOrm = vec3(1., .35, 0.);
    } else {
      vec2 w = p + 3. * vec2(fbm(p / 3.4), fbm(p / 3.4 + 5.)); float t = w.x * .34 + w.y * .16 + 2.2 * fbm(w / 3.4), n = fbm(w * 1.1 + 3.), k = fract(t * 1.7 + n * 1.3); vec3 hue = .5 + .5 * cos(6.28318 * (t * .45 + .8 * n + vec3(.05, .38, .62)));
      float vein = smoothstep(0., .08, k) * smoothstep(1., .82, k);
      outColor = mode == 2 ? mix(vec3(.02, .16, .15), hue * hue * vec3(.34, .5, .46), .5) * (.3 + 1.3 * n * n + .5 * k) * mix(.2, 1., vein) : vec3(.72, .71, .66) * (.78 + .4 * n) + (hue - .5) * vec3(.07, .06, .08);
      outNormal = normalize(vec3(sin(t * 9.) * .12, cos(t * 7. + n * 6.) * .12, 1.)) * .5 + .5; outOrm = vec3(1., .3, mode == 2 ? .45 : .25);
    }
  }`, { uniforms: { mode: SHELLS[kind][0] }, clearcoat: 1, clearcoatRoughness: .04 });
const agedNickel = () => baked('aged nickel', [0, 0, 120, 60], 20, 'void bake(vec2 p){ float a = fbm(p / vec2(26., 11.)), b = fbm(p * vec2(.12, 7.)), c = fbm(p * vec2(.4, 2.) + 40.), haze = smoothstep(.3, .75, a); outColor = mix(vec3(.62, .57, .49), vec3(.5, .45, .37), haze) * (.9 + .2 * b); outNormal = normalize(vec3(0., (b - .5) * .12, 1.)) * .5 + .5; outOrm = vec3(1., .26 + .12 * haze + .1 * b + .06 * c, 1.); }', { wrap: THREE.MirroredRepeatWrapping });
// Ribbed cloth tape: fine ribs across the band
const tape = () => baked('coil tape', [0, 0, 6, 3], 40, 'void bake(vec2 p){ float r = p.x * 6.28318 / .3, k = .8 + .4 * h2(vec2(floor(p.x / .3), 3.)).x; outNormal = normalize(vec3(sin(r) * .55 * k, sin(p.y * 6.28318 / .5) * .12, 1.)) * .5 + .5; outColor = vec3(.013) * (.6 + .4 * cos(r)) * k; outOrm = vec3(1., .55, 0.); }', { wrap: THREE.RepeatWrapping });
// Satin cover with fine machined lines along the pickup
const lined = color => baked('lined ' + color, [0, 0, 2.48, 2.48], 52, 'void bake(vec2 p){ float t = p.y / .62 * 6.28318, c = cos(t); outColor = vec3(1. - .55 * smoothstep(.2, 1., c)); outNormal = normalize(vec3(0., sin(t) * .3, 1.)) * .5 + .5; outOrm = vec3(1., .4 + .15 * c, 0.); }', { wrap: THREE.RepeatWrapping, color });
const led = () => once('led', () => new THREE.MeshPhysicalMaterial({ name: 'led', color: '#400a06', emissive: '#ff2a14', emissiveIntensity: 2.4, roughness: .4 }));

// ---- pickups. Local frame: x along the pickup, y to the neck, z = 0 at its top face ----
const ROW = 8.85;                                              // from the middle of a humbucker to its rows of poles
function pickup(s, L, p) {
  const twin = p.kind === 'humbucker', open = twin && s.pu === 'passive-humbuckers' && s.puCover !== 'covered', span = (L.n - 1) * 10.3, [len, wid, r] = open ? [span + 17.4, 35.1, 3.2] : twin ? [span + 18.8, 38.2, 3.2] : [span + 18.6, 17.8, 8.9];
  return { ...p, twin, open, sealed: twin && s.pu !== 'passive-humbuckers', span, len, wid, r, pk: opt(s, 'puColor').pk };
}
// Cavity: tight around the pickup, with a round well for the mounting screw at each end when there is no bezel to hold it
function well(s, { twin, len, wid, r }) {
  const a = len / 2 + 1.2, b = wid / 2 + 1.2, q = rect(a * 2, b * 2, r + 1.2); if (s.mount !== 'direct-mount') return q; if (!twin) return slot(b * 2, b - a - 8, 0, a + 8 - b, 0, 18);
  const k = q.length / 4, ear = e => Array.from({ length: 19 }, (_, i) => { const t = (i / 18 - .5) * 2.92; return [e * (a - .9 + 8.3 * cos(t)), e * 8.3 * sin(t)]; });
  return [...q.slice(0, k), ...ear(1), ...q.slice(k, 3 * k), ...ear(-1), ...q.slice(3 * k)];
}
const bezel = p => rect(p.len + 18, p.wid + 6.2, 4.5);
// Plane through the undersides of the outer strings, lowered by gap
function under(L, p, gap) {
  const [a, z] = [L.strings[0], L.strings.at(-1)], low = (t, Y) => t.at(Y)[2] - t.d / 2, xa = a.at(p.Y)[0], k = (low(z, p.Y) - low(a, p.Y)) / (z.at(p.Y)[0] - xa), v = (low(z, p.Y + 10) - low(z, p.Y - 10)) / 20;
  return (x, Y) => low(a, p.Y) + (x - xa) * k + (Y - p.Y) * v - gap;
}
// Positions under the strings along a row at distance c from the pickup's centre line
const poleX = (L, p, c) => L.strings.map(t => { let x = 0; for (let i = 0; i < 3; i++) x = (t.at(p.Y + x * sin(p.angle) + c * cos(p.angle))[0] - p.x + c * sin(p.angle)) / cos(p.angle); return x; });
// Material of a cover (or of bobbin i)
function skins(s, p) {
  const o = opt(s, 'puColor'), gloss = p.open ? .86 : p.sealed ? .5 : .62;
  if (o.pk === 'wood') { const m = woodMaterial(o.wood, { region: [-36, -68, 72, 136], finish: 'oil', ppm: 12, tint: opt(s, 'puTint').c?.[0] }); return () => m; }
  return { cover: () => /nickel/.test(o.id) ? agedNickel() : metal(/black|chrome|gold/.exec(o.id)[0], 'brushed'), paint: () => plastic(o.c[0], { gloss: .6, coat: 1 }), coil: i => plastic(o.c[i], { gloss, coat: p.sealed ? .35 : 0 }) }[o.pk];
}
// Domed pole screw, slotted right across: one half of the head, the other is the same turned round
const poleHalf = () => once('pole', () => {
  const R = 2.42, g = .42, z = (x, y) => .28 + .6 * sqrt(1 - .92 * (x * x + y * y) / (R * R));
  return loft([0, .25, .5, .7, .85, .95, 1].map(t => g + (R - g) * t), y => { const X = sqrt(max(1e-6, R * R - y * y)); return [[X, -.6, 1, 0], [X, z(X, y), 1, 0], ...Array.from({ length: 11 }, (_, i) => { const x = X * cos(i / 10 * PI); return [x, z(x, y), .55 * x / (R * R) / ((z(x, y) - .28) / .6), 1]; }), [-X, z(X, y), -1, 0], [-X, -.6, -1, 0]]; });
});
function poleScrew(b, mat, M) { for (const rz of [0, PI]) b.add(mat, poleHalf(), at(M, 0, 0, 0, { rz })); b.add(mat, lathe([[2.3, -.12], [0, -.12]], 24), M); }
// Engraved line of the slotted cover: straight, a smooth step up, straight again
function stepLine(len, w = .45) {
  const p = fillet([[2.6 - .42 * len, -7.8, 0], [-5.5, -7.8, 7], [3, 7.8, 7], [.4 * len, 7.8, 0]], 8), side = e => p.map(([x, y], i) => { const a = p[max(0, i - 1)], c = p[min(p.length - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]); return [x + e * w * (c[1] - a[1]) / l, y - e * w * (c[0] - a[0]) / l]; });
  return [...side(1), ...side(-1).reverse()];
}
function addPickup(b, s, L, p, surf) {
  const { len, wid, span, twin, open, sealed } = p, M = seat(under(L, p, p.role === 'neck' ? 3.3 : 2.8), p.x, p.Y, p.angle), skin = skins(s, p), hw = metal(s.hw, 'polished'), black = plastic('#101012', { gloss: .7 }), nickel = metal('nickel', 'brushed');
  const shape = (g, d, i = 0, y = 0) => b.add(skin(i), p.pk === 'wood' ? remap(g, (x, v, z, nx, ny) => [v + y + ny * (d - z), x + nx * (d - z)]) : g, at(M, 0, y, -d));     // wood grain runs along the pickup
  const dark = (r, x, y) => b.add(cavity(), lathe([[r, .02], [0, .02]], 24), at(M, x, y)), outer = p.role === 'bridge' ? -1 : 1, rail = s.poles === 'blades', plate = { black: metal('black', 'polished'), gold: metal('gold', 'polished') }[s.poles];
  if (open) {                                                  // two bobbins, one band of cloth tape around both, steel base
    const coil = w => slot(w, -span / 2, 0, span / 2, 0, 22);
    for (const e of [1, -1]) { const c = e * ROW, i = +(e === outer), x = poleX(L, p, c); shape(slab(coil(17.4), 1.7, { bevel: [.5, .7], seg: 4 }), 1.7, i, c); shape(slab(coil(17.4), 1.6, { bevel: .5 }), 9.4, i, c); b.add(cavity(), slab(coil(15), 6.3, { bevel: 0 }), at(M, 0, c, -7.9)); if (!rail) for (const k of [0, L.n - 2]) dark(.6, (x[k] + x[k + 1]) / 2, c); }
    b.add(tape(), slab(rect(len - 1.4, wid - 1.4, 8), 6.2, { bevel: 0, holes: [rect(len - 2.6, wid - 2.6, 7.4)] }), at(M, 0, 0, -7.85)); b.add(black, slab(rect(len - 9, 30, 1), 3.6, { bevel: .2 }), at(M, 0, 0, -13)); b.add(nickel, slab(rect(len + .5, 36.8, 3.2), 1, { bevel: .2 }), at(M, 0, 0, -13.9));
  } else if (sealed && s.pu === 'fishman-style') {             // satin lined plate on a gloss housing
    const o = opt(s, 'puColor'), line = [stepLine(len), circle(1.3, -.42 * len, -7.8)], top = o.pk === 'coil' ? lined(o.id === 'black' ? '#1d1d20' : o.c[0]) : skin(0), g = slab(rect(len - 1.5, wid - 1.5, 2.5), .55, { bevel: [0, .14], holes: line });
    b.add(o.pk === 'wood' || o.id === 'black' ? black : skin(0), slab(rect(len, wid, 3.2), 14.55, { bevel: [0, .7], seg: 4 }), at(M, 0, 0, -15)); if (o.pk === 'wood') shape(g, .55); else b.add(top, g, at(M, 0, 0, -.55));
  } else shape(slab(rect(len, wid, p.r), 15, { bevel: [0, sealed ? 1.9 : twin ? 1.6 : 1.4], seg: 6 }), 15);
  if (!sealed) for (const [c, threaded] of !twin ? rail ? [[4.3, 0], [-4.3, 0]] : [[0, 0]] : open || rail ? [[outer * ROW, 1], [-outer * ROW, 0]] : [[outer * ROW, 1]]) {
    if (rail) b.add(plate || metal('steel', 'satin'), slab(rect(span + 6, twin ? 2.6 : 1.8, .9), 2.2, { bevel: [0, .5] }), at(M, 0, c, -1.6));
    else poleX(L, p, c).forEach((x, i) => {
      if (threaded) { dark(2.75, x, c); return poleScrew(b, plate || metal('nickel', 'polished'), at(M, x, c, -.05, { rz: i * 2.4 })); }
      const h = twin ? .15 : [.5, .7, 1, 1.05, .45, .6][(i + 12 - L.n) % 6]; dark(2.62, x, c); b.add(plate || metal(twin ? 'nickel' : 'steel', twin ? 'brushed' : 'satin'), remap(lathe([[2.4, -1], [2.4, h], [0, h + .04]], 32, .22), (u, v) => twin ? [Math.atan2(v, u) * 2, hypot(u, v)] : [u + x, v]), at(M, x, c));
    });
  }
  if (s.mount !== 'direct-mount') {
    const h = p.role === 'neck' ? 4.5 : 6.5, w = len + 18, d = wid + 6.2, R = seat(surf.top, p.x, p.Y, p.angle);
    b.add(plastic(opt(s, 'mount').c[0], { gloss: .6 }), slab(bezel(p), h, { bevel: [0, 1], holes: [rect(len + 1.6, wid + 1.6, p.r + .8)], seg: 4 }), R);
    for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0]]) if (y || twin) oval(b, hw, at(R, x * (w / 2 - 4), y * (d / 2 - 3.6), h), y ? 1.6 : 1.9, x + y);
  } else for (const e of [-1, 1]) {                            // feet bent down from the base (single coils: a fibre plate), with the mounting screw and its spring
    const x = e * (len / 2 + 4.4), foot = open || twin && p.pk === 'cover' ? nickel : black;
    b.add(foot, slab([[-2, -6.4], [5, -6.4, 1.5], [8, -4, 1.5], [8, 4, 1.5], [5, 6.4, 1.5], [-2, 6.4]].map(([x, y, r]) => [len / 2 + x, y, r]), .9, { bevel: .15 }), at(M, 0, 0, -20, { rz: e < 0 ? PI : 0 })); if (twin) b.add(foot, box(.9, 12.8, 6.2, .3), at(M, e * (len / 2 - .2), 0, -16.9));
    b.screw(hw, at(M, x, 0, -17.6, { rz: e }), 2.4, 'phillips'); b.add(metal('steel'), spring(2.9, .6, 7, 4, 10), at(M, x, 0, -27));
  }
}

// ---- controls ----
const domed = (r, t, up = .05) => remap(lathe([[r, t], [0, t + up]], 64), (x, y) => [x, y]);
function knob(b, s, M, spin, { r = 9.5, z0 = .8, h = 15.6 } = {}) {
  const k = s.knob, t = z0 + h, m = at(M, 0, 0, 0, { rz: spin }), hw = bright(s), mark = (mat, r0, z0, r1, z1) => { const d = .42 * (r1 - r0); b.add(mat, slab(slot(.65, 0, -d, 0, d), .2, { bevel: [0, .05] }), at(m, 0, (r0 + r1) / 2, (z0 + z1) / 2 - .14, { rx: Math.atan2(z1 - z0, r1 - r0) })); };      // indicator line, laid on the slope between two points of the top
  if (z0 < 2) b.add(metal('steel'), lathe([[7, 0], [7, .5], [3, .6], [3, z0 + .4]], 40), m);
  if (/metal/.test(k)) {
    const inlay = /abalone/.test(k) ? 'abalone' : /pearl/.test(k) && 'pearl';
    b.add(hw, knurled(r, h, { pitch: 1.15, depth: .33, ends: .55 }), at(m, 0, 0, z0));
    if (inlay) { b.add(hw, lathe([[r - .7, t - .1], [r - .8, t + .12], [r - 1.7, t + .12], [r - 1.75, t - .1]], 64, .08), m); b.add(shell(inlay), domed(r - 1.75, t + .03, .12), m); } else { b.add(metal(s.hw, 'brushed'), domed(r - .6, t + .02), m); mark(plastic(s.hw === 'black' ? '#d9d7d0' : '#141416'), r * .52, t + .08, r * .88, t + .06); }
  } else if (/plastic/.test(k)) {
    const m1 = plastic(opt(s, 'knob').c[0], { gloss: .78 });
    b.add(m1, lathe([[2, z0], [r - .2, z0], [r + .35, z0 + .5], [r + .35, z0 + 1.4], [r - .3, z0 + 2]], 64), m); b.add(m1, knurled(r, h - 4.2, { type: 'straight', pitch: 1.35, depth: .4, ends: .4 }), at(m, 0, 0, z0 + 1.6));
    b.add(m1, lathe([[r - .4, t - 2.9], [r - .1, t - 2.5], [r - .4, t - 1.3], [r - 1.6, t - .35], [r * .5, t + .1], [0, t + .25]], 64, .3), m); mark(plastic(k === 'black-plastic' ? '#eeece4' : '#17171a'), r * .5, t + .12, r - 1.6, t - .33);
  } else {
    const wood = woodMaterial(k === 'ebony' ? k : Object.keys(WOODS).find(w => /tamarind/.test(w)), { region: [-28, -28, 56, 56], finish: 'satin', ppm: 22 });
    b.add(wood, remap(lathe([[2, z0], [r - 1, z0], [r - .1, z0 + .9], [r + .1, z0 + 3], [r - .1, t - 3], [r - .7, t - 1.2], [r - 2.4, t - .1], [r * .4, t + .35], [0, t + .45]], 64, .5), (x, y, z, nx, ny) => [x + nx * (t - z), y + ny * (t - z)]), m); mark(plastic('#eeece4'), r * .4, t + .37, r - 2.4, t - .08);
  }
}
const arc = (x, y, r, a, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + r * cos(t), y + r * sin(t)]; });
const hexagon = r => Array.from({ length: 6 }, (_, i) => [r * cos(i * PI / 3), r * sin(i * PI / 3)]);
const blade = L => /5-way/.test(L.switch.type) && (L.switch.type === '5-way-blade' ? 1 : .8), along = w => ({ ...w, angle: w.angle + PI / 2 });      // size of the blade selector; its long axis as x, towards the neck
const SCREWS = 20.65, LEAN = .52;                              // half the distance between its screws; the lever stands in its last position
function addSwitch(b, s, L, M) {
  const hw = metal(s.hw, 'polished'), steel = metal('steel', 'polished'), tip = opt(s, 'tipCol').c[0] ? plastic(opt(s, 'tipCol').c[0], { gloss: .8 }) : bright(s), k = blade(L);
  if (!k) {                                                    // toggle: washer, knurled nut, threaded bushing, bat lever with a cap that widens upwards
    const B = at(M, 0, 0, 3.4, { ry: .3 });
    b.add(hw, lathe([[9.6, 0], [9.6, .8], [5, .8]], 56, .3), M); b.add(hw, knurled(7.6, 2.8, { type: 'straight', pitch: .9, depth: .25, ends: .35 }), at(M, 0, 0, .8)); b.add(hw, lathe([[5.7, 3.4], [5.7, 4.2], [5.2, 4.7], [3.7, 4.7], [2.6, 3.2]], 40), M);
    b.add(hw, lathe([[2, -1], [1.6, 9]], 24), B); b.add(tip, lathe([[1.6, 6.4], [3.2, 6.4, .6], ...arc(1.1, 18.2, 3.65, -.14, PI / 2), [0, 21.95]], 40, .1), B); return;
  }
  const B = at(M, 0, 0, -18, { ry: LEAN }), zs = [8, 21.2, 21.8, 22.6, 23.4, 24, 32], strip = [1, -1].flatMap(e => zs.map(z => [.55 * k * (1 - cos(PI * min(1, max(0, (z - 21.2) / 2.8)))) + e * .5, z]).sort((p, q) => e * (p[1] - q[1])));      // a steel strip with a small sideways bend above the slot
  for (const x of [-SCREWS, SCREWS]) oval(b, hw, at(M, x), 3.1 * k, x);
  b.add(steel, slab(strip, 5 * k, { bevel: .2, corner: .2 }), B.clone().multiply(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)).setPosition(-2.5 * k, 0, 0)));
  b.add(tip, lathe([[1.4, .6], ...arc(1.35, 3.05, 3.05, -PI / 2, .2), ...arc(0, 12.5, 2.5, .2, PI / 2)].map(q => q.map(v => v * k)), 40, .1), at(B, 0, 1.1 * k, 25.5));
}
function addMini(b, s, M, i) {
  const hw = metal(s.hw, 'polished');
  if (s.mini === 'kill') { b.add(hw, lathe([[8.4, 0], [8.4, 1.3], [7.7, 2.2], [6.7, 2.2], [6.5, 1.5]], 56, .3), M); b.add(led(), lathe([[6.55, 1.6], [5.25, 1.9]], 56), M); b.add(hw, lathe([[5.3, 1.2], [5.3, 2.9], [4.7, 3.3], [2.5, 3.05], [0, 2.95]], 56, .3), M); return; }
  b.add(hw, lathe([[5.6, 0], [5.6, .5], [3, .5]], 36), M); b.add(hw, slab(hexagon(4.6), 2, { bevel: [.1, .35], corner: .4, holes: [circle(2.8)] }), at(M, 0, 0, .5));
  b.add(hw, lathe([[2.95, .5], [2.95, 3.1], [2.65, 3.35], [2.95, 3.6], [2.65, 3.85], [2.95, 4.1], [2.6, 4.6], [1.7, 4.6], [1.5, 3.6]], 32, .06), M); b.add(hw, lathe([[1.15, -1], [1.3, 3], [1.9, 7.5], [1.75, 9.6], [0, 10.3]], 24, .5), at(M, 0, 0, 4, { ry: i % 2 ? -.24 : .24 }));
}

// ---- output jacks ----
const onBack = s => /back/.test(s.jack);
// 1/4" jack from outside: washer, hex nut, threaded bushing, dark hole
function socket(b, mat, M) {
  b.add(mat, lathe([[7.9, 0], [7.9, .7], [4.6, .7]], 40), M); b.add(mat, slab(hexagon(7.3), 2.3, { bevel: [.1, .4], corner: .5, holes: [circle(4.5)] }), at(M, 0, 0, .7, { rz: .2 }));
  b.add(metal('steel', 'polished'), lathe([[4.6, .7], [4.6, 3.3], [4.3, 3.55], [4.6, 3.8], [4.3, 4.05], [4.6, 4.3], [4.2, 4.7], [3.4, 4.7], [3.2, 4.4], [3.2, .2]], 40, .06), M); b.add(cavity(), lathe([[3.25, .8], [0, .8]], 28), M);
}
function cup(b, mat, M, rise, depth) { b.add(mat, lathe([[12.3, 0], [12.3, rise * .55], [11.2, rise], [9.4, rise], [8.9, rise - .5], [8.9, -depth], [0, -depth]], 64, .45), M); socket(b, mat, at(M, 0, 0, -depth)); }
// Pressed teardrop plate for the back: a straight leaning wall with the jack, and a trough that rises from there to the narrow end (+x), where the plug leaves
const JACK = { x0: -8.8, x1: 30, end: 5.5, taper: .119, tilt: .57, top: 1.2 };
// Height of the pressing at (x, y), 0 on the flat, and d: the distance inwards from the outline of the trough's mouth. The corners at the wall have a radius of 2 at every depth
function pressed(x, y) {
  const { x0, x1, end, taper, tilt } = JACK, { tan, exp, atan } = Math, t = x1 - end - x, v = abs(y), c = sqrt(1 - taper * taper), side = end - (t * c + v * taper > 0 ? v * c - t * taper : hypot(t, v)), wall = x - x0, a = .14, b = tan(tilt);      // a, b: how far side and wall come in per mm of depth
  const A = 2 - side, B = 2 - wall, p = max(0, A), q = max(0, B), l = hypot(p, q), d = max(2, min(side, wall)) - l, f = l ? l / (a * p + b * q) : 1 / (side < wall ? a : b), h = a * A + b * B, g = a * a + b * b;
  let D = max(0, min(side / a, wall / b)); if (d > 0 && A + a * D > 0 && B + b * D > 0) D = (sqrt(max(0, h * h - g * (A * A + B * B - 4))) - h) / g;
  const soft = (r, z) => r * (1 - exp(z / r)), roll = (d, r, m) => { const T = r * tan(atan(m) / 2); return d <= -T ? 0 : d < T / hypot(m, 1) ? sqrt(r * r - (d + T) ** 2) - r : -d * m; };      // from the flat over a radius r into a slope m
  const across = (z, r) => { r = soft(r, z); const l = hypot(a, 1), o = r * l - (z + r) * a; return side >= o ? z : side > o - r / l ? z + r - sqrt(r * r - (o - side) ** 2) : -max(0, side) / a; };      // down the side and round a corner of radius r to a floor at height z
  const blend = (a, b, r) => { const m = max(a, b), k = soft(r, m) + 1e-6; return m + max(0, k - abs(a - b)) ** 2 / (4 * k); }, rim = roll(d, 1.4, f), floor = roll(x1 - x, 8, b);      // blend: smooth maximum
  return { d, z: max(rim, blend(blend(across(floor, 5), -D, 4) + rim + f * max(0, d), floor, .6)) };
}
// Outline of the plate, 88 mm long (a sine series through the half widths of the real one), and for each of its points the one of the mouth in front of it, seen from inside the trough
const jackLines = () => once('jack plate', () => {
  const P = Array.from({ length: 200 }, (_, i) => { const a = i / 200 * TAU; return [-44 * cos(a), -[15.87, 2.03, .56, .33].reduce((w, b, k) => w + b * sin((k + 1) * a), 0)]; }), cx = 7;
  return { P, Q: P.map(([x, y]) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; pressed(cx + (x - cx) * m, y * m).d > 0 ? a = m : b = m; } return [cx + (x - cx) * a, y * a]; }) };
});
const jackPlate = () => once('jack plate mesh', () => {
  const { P, Q } = jackLines(), { x0, x1, end, top } = JACK, n = P.length, inner = grow(Q, -.4), out = grow(P, 1), rim = Array.from({ length: 7 }, (_, i) => i * PI / 12);
  const flat = q => q.map(([x, y]) => { const f = (x, y) => pressed(x, y).z, z = f(x, y), l = [z - f(x + .01, y), z - f(x, y + .01)]; return [x, y, top + z, l[0] * 100, l[1] * 100, 1]; });
  const rows = [...[1, .75, .57, .45, .37, .3, .24, .18, .12, .06].map(k => flat(inner.map(([x, y]) => [x + (min(x1 - end, max(x0 + 11, x)) - x) * k, y * (1 - k)]))), ...[-.4, -.17, 0, .15, .35, .6, .9, 1.25, 2.2].map(d => flat(grow(Q, d))), flat(P.map((p, i) => [(p[0] + Q[i][0]) / 2, (p[1] + Q[i][1]) / 2])),
    ...rim.map(a => grow(P, sin(a) - 1).map(([x, y], i) => [x, y, top - 1 + cos(a), (out[i][0] - P[i][0]) * sin(a), (out[i][1] - P[i][1]) * sin(a), cos(a)])), P.map(([x, y], i) => [x, y, -.3, out[i][0] - x, out[i][1] - y, 0])];
  const pos = rows.flatMap(r => r.flatMap(v => v.slice(0, 3))), nor = rows.flatMap(r => r.flatMap(v => { const l = hypot(v[3], v[4], v[5]); return [v[3] / l, v[4] / l, v[5] / l]; })), idx = []; for (let j = 1; j < rows.length; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a - n, a, b, a - n, b, b - n); }
  const g = new THREE.BufferGeometry().setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(rows.flatMap(r => r.flatMap(v => [v[0], v[1]])), 2)); return g;
});
function addJackPlate(b, s, M) {
  const { x0, top, tilt } = JACK, mat = metal(s.hw, 'polished'); b.add(mat, jackPlate(), M);
  socket(b, mat, at(at(M, x0 + 10.2 * sin(tilt), 0, top - 10.2 * cos(tilt), { ry: PI / 2 - tilt }), 0, 0, -.75, { rz: -.17 })); for (const x of [-36.5, 38.5]) oval(b, mat, at(M, x, 0, top), 2.6, x);
}
function addJack(b, s, L, surf) {
  if (onBack(s)) return addJackPlate(b, s, seat(surf.back, L.backJack.x, L.backJack.Y, L.backJack.angle, -1));
  if (s.jack === 'front-flush') return cup(b, bright(s), seat(surf.top, L.jack.x, L.jack.Y, .4), 1, 8);
  const o = L.outline, n = o.length, d = p => hypot(p[0] - L.jack.x + 12, p[1] + 14), i = o.reduce((a, p, j) => d(p) < d(o[a]) ? j : a, 0), a = o[(i - 5 + n) % n], c = o[(i + 5) % n], T = V(c[0] - a[0], c[1] - a[1], 0).normalize(), out = V(T.y, -T.x, 0);
  cup(b, bright(s), new THREE.Matrix4().makeBasis(T, out.clone().cross(T), out).setPosition(...o[i], -L.BODY_T / 2), 2.6, -.4);
}

// ---- rear control cover: let into the flat seat that surface.js keeps for it, its screws countersunk just below its surface ----
const GAP = .1;                                                // around the cover; the body rounds the rim of its holes by another .45
function addCover(b, s, L, surf) {
  const { x0, y0, w, h } = L.FRAME, { outline, screws } = L.cover, own = s.cover === 'match-body', r = 2.3;
  const mat = own ? bodyMaterials(s, L).back : s.cover === 'black' ? plastic('#131315', { gloss: .42 }) : woodMaterial(s.cover, { region: [20, -70, 180, 210], finish: 'satin', ppm: 8 }), g = slab(outline, 2, { bevel: [.15, 0], holes: screws.map(([x, Y]) => circle(r + .1, x, Y, 32)) });
  b.add(mat, own ? remap(g, (x, y) => [(x - x0) / w, (y - y0) / h]) : g, place(0, 0, -L.BODY_T)); screws.forEach(([x, Y], i) => b.screw(metal(s.hw, 'satin'), seat(surf.back, x, Y, i, -1, -.12), r, 'phillips', 'csk', 1));
}

// ---- pickguard ----
const PLIES = { 'black-multi-layer': ['#101012', '#e9e7e0', '#101012'], 'black-satin': ['#1b1b1e', '#1b1b1e', '#1b1b1e'], white: ['#f2f0ea', '#17171a', '#f2f0ea'], 'white-pearloid': ['#f2f0ea', '#17171a', 'pearloid'], cream: ['#ead9ae', '#17171a', '#ead9ae'], 'red-tortoise': ['#17171a', '#f2f0ea', 'tortoise'], 'mirror-gold': ['gold', 'gold', 'gold'] }, GUARD = 2.3;
function hull(q) {
  q = [...q].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = q => { const h = []; for (const p of q) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) <= (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0])) h.pop(); h.push(p); } return h.slice(0, -1); };
  return [...half(q), ...half([...q].reverse())];
}
// Outline a without the part inside outline c (both counter-clockwise, c crosses a twice)
function bite(a, c) {
  const X = a.flatMap((p, i) => { const q = a[(i + 1) % a.length], ex = q[0] - p[0], ey = q[1] - p[1]; return c.flatMap((r, j) => { const s = c[(j + 1) % c.length], fx = s[0] - r[0], fy = s[1] - r[1], d = ex * fy - ey * fx, u = ((r[0] - p[0]) * fy - (r[1] - p[1]) * fx) / d, v = ((r[0] - p[0]) * ey - (r[1] - p[1]) * ex) / d; return u >= 0 && u < 1 && v >= 0 && v < 1 ? [{ i, j, u: i + u, p: [p[0] + ex * u, p[1] + ey * u] }] : []; }); }).sort((p, q) => p.u - q.u);
  if (X.length !== 2) return a;
  const [m, n] = X, next = m.i === n.i ? n.p : a[(m.i + 1) % a.length], [enter, leave] = within(c, (m.p[0] + next[0]) / 2, (m.p[1] + next[1]) / 2) ? [m, n] : [n, m], run = (q, i, j) => { const r = []; do { i = (i + 1) % q.length; r.push(q[i]); } while (i !== j); return r; };
  return [leave.p, ...run(a, leave.i, enter.i), enter.p, ...run(c, leave.j, enter.j).reverse()];
}
const near = (q, x, y) => min(...q.map(([a, b], i) => { const [c, d] = q[(i + 1) % q.length], u = c - a, v = d - b, t = min(1, max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); return hypot(x - a - t * u, y - b - t * v); }));
// Pickguard: taut around its corners, the selector and the switches, cut back around the pickups. A knob that would touch it stands on it
function guard(s, L, surf, pickups) {
  const e = (L.n - 6) * 5.3, k = L.halfAt(L.end) + 5, p = pickups.at(-1), inside = (x, Y, r) => { while (surf.dist(x, Y) < r + 8) Y -= 1; return [x, Y, r]; };
  const C = [inside(k, L.endAt(k) + 2, 3), inside(72 + e, 140, 11), [L.strings.at(-1).at(80)[0] + 6, p.Y, 3], ...(L.switch.type === 'none' ? [[86 + e, 58, 11]] : turn(along(L.switch), blade(L) ? [[-SCREWS, 0], [SCREWS, 0]] : [[0, 0]]).map(q => [...q, blade(L) ? 10.5 : 16])), ...L.minis.map(m => [m.x, m.Y, 11])], on = [];
  let o; for (let n = -1; n !== C.length;) { n = C.length; o = hull(C.flatMap(([x, y, r]) => circle(min(r, max(11, surf.dist(x, y) - 5)), x, y, 40))); for (const q of L.knobs) if (!on.includes(q) && (within(o, q.x, q.Y) || near(o, q.x, q.Y) < 12)) { on.push(q); C.push([q.x, q.Y, 14]); } }
  const f = surf.dist, keep = (x, y) => { const d = max(0, 3 - f(x, y)); return [x + d * (f(x + .5, y) - f(x - .5, y)), y + d * (f(x, y + .5) - f(x, y - .5))]; };      // 3 mm inside the edge of the body, also where that is hollow
  o = o.flatMap(([x, y], i) => { const [u, v] = o[(i + 1) % o.length], n = Math.ceil(hypot(u - x, v - y) / 5); return Array.from({ length: n }, (_, j) => keep(x + (u - x) * j / n, y + (v - y) * j / n)); });
  return { on, line: grow(o, -5.5), outline: pickups.reduce((o, p) => bite(o, grow(turn(p, s.mount === 'direct-mount' ? well(s, p) : bezel(p)), 1)), o) };
}
function addGuard(b, s, L, surf, { outline, line, on }) {
  const k = blade(L), holes = k ? [turn(along(L.switch), slot(2.2, -13.6 * k, 0, 13.6 * k, 0))] : [], used = [...on.map(q => [q.x, q.Y, 14]), ...(k ? turn(along(L.switch), [-SCREWS, 0, SCREWS].map(x => [x, 0])).map(q => [...q, 9]) : [])];
  PLIES[s.guard].forEach((c, j) => b.add(c === 'gold' ? metal('gold', 'polished') : c[0] === '#' ? plastic(c, { gloss: s.guard === 'black-satin' ? .4 : .8 }) : shell(c), drape(slab(grow(outline, j * -.55), .8, { bevel: [0, .5], holes }), surf.top), place(0, 0, j * .75)));
  for (let i = 0; i < 9; i++) { const [x, y] = line[Math.round((i + .3) * line.length / 9) % line.length]; if (within(outline, x, y) && near(outline, x, y) > 4.5 && used.every(q => hypot(q[0] - x, q[1] - y) > q[2])) oval(b, metal(s.hw, 'polished'), seat(surf.top, x, y, i, 1, GUARD), 2, i); }
}

export function build(s, L, surf) {
  const b = batch(), pickups = L.pickups.map(p => pickup(s, L, p)), G = s.guard === 'none' ? null : guard(s, L, surf, pickups), on = (q, a, lift = G && GUARD) => seat(surf.top, q.x, q.Y, a, 1, lift || 0);
  for (const p of pickups) addPickup(b, s, L, p, surf);
  if (G) addGuard(b, s, L, surf, G);
  L.knobs.forEach((k, i) => { const M = on(k, 0, G?.on.includes(k) && GUARD), spin = [-.7, .5, 2.2, -1.9][i]; if (s.controls === '2s' && i) { knob(b, s, M, spin, { r: 9.7, h: 6.4 }); knob(b, s, M, spin + 1, { r: 6.4, z0: 8.1, h: 9.4 }); } else knob(b, s, M, spin); });
  if (L.switch.type !== 'none') addSwitch(b, s, L, on(L.switch, L.switch.angle + PI / 2));
  L.minis.forEach((m, i) => addMini(b, s, on(m, L.switch.angle + PI / 2), i));
  addJack(b, s, L, surf); addCover(b, s, L, surf);
  return b.into(new THREE.Group());
}
// Holes the body needs
export function routes(s, L) {
  const out = L.pickups.map(p => ({ side: 'top', outline: turn(p, well(s, pickup(s, L, p))), depth: 18 })), k = blade(L);
  if (k) out.push({ side: 'top', outline: turn(along(L.switch), slot(1.5, -13.2 * k, 0, 13.2 * k, 0)), depth: 14 });
  if (s.jack === 'front-flush') out.push({ side: 'top', outline: circle(10, L.jack.x, L.jack.Y, 40), depth: 14 });
  if (onBack(s)) out.push({ side: 'back', outline: turn(L.backJack, grow(jackLines().Q, .9)), depth: 18.5 });
  out.push({ side: 'back', outline: grow(L.cover.outline, GAP), depth: 2 });
  return out;
}
