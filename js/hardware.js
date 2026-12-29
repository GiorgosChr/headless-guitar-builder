// Bridges, string locks, strings, strap buttons and neck bolts.
import * as THREE from 'three';
import { bake } from './bake.js';
import { bodySurface } from './surface.js';
import { woodMaterial } from './woods.js';
import { metal, plastic, cavity } from './materials.js';
import { slab, rect, circle, slot, box, lathe, knurled, tube, bend, spring, loft, warp, place, batch, rounded, remap, refine, drill, inside } from './parts.js';
import { bodyMaterials } from './finish.js';
export const deps = ['shape', 'edges', 'strings', 'scaleType', 'multi', 'fixed', 'frets', 'nut', 'tip', 'joint', 'truss', 'hw', 'bridge', 'hpiece', 'tremCover'];
const { PI, sin, cos, sqrt, abs, min, max, hypot } = Math, UP = PI / 2, TAIL = { rx: UP }, NOSE = { rx: -UP };   // turn a part's +Z axis to -Y or +Y
const lerp = (a, b, t) => a + (b - a) * t, clamp = v => min(1, max(0, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)), end = (y, a, b) => sqrt(1 - clamp((y - a) / (b - a)) ** 2);   // 1 up to a, then a quarter circle down to 0 at b
const mirrorX = p => [...p, ...p.map(([x, y, r]) => [-x, y, r]).reverse()], notch = (x, y, r = 2.9) => steps(0, -PI, 8).map(a => [x + r * cos(a), y + r * sin(a)]);
const hexagon = r => steps(0, 5, 5).map(i => [r * cos(i * PI / 3), r * sin(i * PI / 3)]), disc = r => lathe([[r, 0], [0, 0]], 24), rod = (r, len) => lathe([[0, 0], [r, 0], [r, len], [0, len]], 24);
// Side view [[y, z, r]...] extruded over the width w
const profile = (outline, w, o) => slab(outline, w, o).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).setPosition(-w / 2, 0, 0));
const finish = hw => /chrome|nickel|gold/.test(hw) ? 'polished' : 'satin';

// ---- strings ----
let windings;                                                                                 // one texture tile = 8 wraps, v counts wraps
const wound = () => windings ||= (() => {
  const b = bake({ region: [0, 0, 1, 8], ppm: 128, wrap: THREE.RepeatWrapping, frag: 'void bake(vec2 p){ float t = fract(p.y) * 2. - 1., c = sqrt(max(0., 1. - t * t)); outColor = vec3(.62, .59, .54) * mix(.25, 1., smoothstep(0., .6, c)); outNormal = normalize(vec3(0., t * .95, max(c, .32))) * .5 + .5; outOrm = vec3(1., .36, 1.); }' });
  for (const t of [b.color, b.normal, b.orm]) t.repeat.set(1, 1 / 8);
  return new THREE.MeshPhysicalMaterial({ name: 'wound string', map: b.color, normalMap: b.normal, roughnessMap: b.orm, roughness: 1, metalness: 1 });
})();
let bare; const plain = () => bare ||= metal('steel', 'polished').clone();                     // its own copy: strings take no ambient occlusion
function addString(b, t, path) {
  const g = tube(bend(path, 1.6, 5), t.d / 2, 10);
  if (t.wound) { const uv = g.attributes.uv, wrap = max(.18, t.d * .36); for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) / wrap); }
  b.add(t.wound ? wound() : plain(), g);
}

// ---- shared bridge parts. Origin on the body under the saddle line, +y to the nut ----
const INTONATION = [0, 1, 2, .8, 1.7, 2.7, 3.1, 3.4, 3.7];                                       // mm behind the scale length, from the highest string down
function context(s, L, surf) {
  const P = L.strings.map((t, i) => ({ x: t.saddle[0], y: t.saddle[1], back: INTONATION[L.n - 1 - i], zc: t.saddle[2], top: t.saddle[2] - t.d / 2, d: t.d })), fan = L.g.slope;
  return { s, L, surf, P, X: P.at(-1).x, Y: -L.g.dy, fan, bridge: L.bridge, body: metal(s.hw, finish(s.hw)), bright: metal(s.hw, 'polished'), steel: metal('steel', 'polished'), black: metal('black', 'satin'),
    wide: (y = 0, z = 0) => { const m = new THREE.Matrix4().makeTranslation(0, y - L.g.dy, z); m.elements[1] = fan; return m; },         // sheared along the fan, for parts under all strings
    at: (x, y, z, o) => place(x, y - L.g.dy + fan * x, z, o) };
}
const unit = (p, z0 = 0) => (x, y, z, o) => place(p.x + x, p.y + y, z0 + z, o);
const path = (p, ...q) => [[p.x, p.y, p.zc], ...q.map(([y, z, x = 0]) => [p.x + x, p.y + y, z])];
const thread = (r, len, pitch = .5) => { const n = max(2, Math.round(len / pitch)); return lathe([[0, 0], ...steps(0, 2 * n, 2 * n).map(i => [i % 2 ? r : r * .82, i / (2 * n) * len]), [0, len]], 14, .02); };
// Hipshot parts below use the maker's drawings: Solo 4HS, fixed bridge 4H600, tremolo 4HV060
// Knob behind a unit: collar and diamond knurl, 9.9 mm across, 21.2 mm long, axis at height z. Black on every finish
function hipKnob(b, C, at, y, z) {
  b.add(C.black, lathe([[0, 0], [3.9, 0], [3.9, 1], [4.3, 1.2], [4.3, 3.6], [0, 3.6]], 40, .25), at(0, y, z, TAIL)); b.add(C.black, knurled(4.95, 17.6, { pitch: 1.05, depth: .3, ends: .9 }), at(0, y - 3.6, z, TAIL));
}
// Saddle with its front edge under the string's break point: V mouth, long slot, two height screws standing on the floor. It leans so that its rear stays on the intonation screw at height axis, with the spring behind it up to the wall
function hipSaddle(b, C, p, { w, len, r, slotW, slotEnd, floor, axis, wall, dx = 0, turns }) {
  const H = 4.7, top = p.top + 1.2, y0 = p.y - p.back, lean = Math.asin((top - H / 2 - axis) / len), M = place(p.x, y0, top, { rx: lean }), at = (x, y, z, o) => M.clone().multiply(place(x, y, z, o));
  const h = w / 2, g = slotW / 2, m = max(.75, p.d / 2 + .15), mat = /chrome|nickel/.test(C.s.hw) ? metal('steel', 'satin') : C.body, rear = y0 - len * cos(lean);
  b.add(mat, slab([[h, -len, r], [h, 0, .8], [-h, 0, .8], [-h, -len, r]], H - 1.5, { bevel: [.35, 0], holes: [slot(slotW, 0, slotEnd, 0, -1.7 - g)] }), at(0, 0, -H));
  b.add(mat, slab(mirrorX([[h, -len, r], [h, 0, .8], [m + 1, 0, .3], [m, -1.5, .6], [m + .1, -2.6, .5], [g, -4.4, .8], [g, slotEnd], [g * .7, slotEnd - g * .7], [.01, slotEnd - g]]), 1.5, { bevel: [0, .45] }), at(0, 0, -1.5));
  b.add(mat, tube([[-m - .2, 0, 0], [m + .2, 0, 0]], .9, 12), at(0, -.95, -2.1));
  for (const x of [1.95 - h, h - 1.95]) { b.screw(C.s.hw === 'black' ? C.black : C.steel, at(x, -2.45, .24), 1.25, 'hex', 'set', .24); b.add(C.steel, thread(1.25, top - H - floor + .6), at(x, -2.45, -(top - floor) / cos(lean))); }
  b.add(C.steel, thread(1.35, rear - wall + 2), place(p.x + dx, rear + 1.8, axis, TAIL)); b.add(C.steel, spring(2.3, .62, rear - wall, turns), place(p.x + dx, rear, axis, TAIL));
}
// Milled one-piece body: floor and side rails rising to a solid block (or thin wall) behind the window, open towards the pickups
function milledBody(b, C, { X, front, window, back, floor, H, lift = 0, lip, ramp, t, base }) {
  const xi = X - t, u = mirrorX([[X, back, 2.8], [X, front, 1.8], [xi, front, .6], [xi, window, 1.4]]), rise = y => lerp(lip, H, clamp((front - y) / ramp));
  const fine = u.flatMap((p, i) => { const q = u[(i + 1) % u.length], k = abs(q[1] - p[1]) > 6 ? 12 : 1; return steps(0, 1, k).slice(0, k).map((f, j) => [lerp(p[0], q[0], f), lerp(p[1], q[1], f), j ? 0 : p[2]]); });   // extra points so that the top follows the ramp
  b.add(C.body, warp(slab(fine, H, { bevel: [.3, 1.1], corner: 1.15, seg: 5 }), (x, y, z) => [x, y, z <= floor ? z : floor + (z - floor) * (rise(y) - floor) / (H - floor)]), C.wide(0, lift));
  b.add(C.body, slab(base ? mirrorX([[xi + .6, window - 3, .3], ...base]) : rect(2 * xi + 1.2, front - window + 3, .3, 0, (front + window - 3) / 2), floor, { bevel: [.3, .5], corner: .5 }), C.wide(0, lift));
}

// ---- tremolo parts ----
// Pivot studs in their bushings: grooved neck, hex recess, top at height z
function posts(b, C, z, pts) { for (const [x, y] of pts) { b.add(C.black, lathe([[5.4, -1], [5.4, .5], [4.6, .6], [4.6, 1.2], [3, 2.6], [3, z - 4.2], [4.5, z - 3], [4.5, z - .7]], 40, .2), C.at(x, y, 0)); b.screw(C.black, C.at(x, y, z), 4.5, 'hex', 'cap', 3); } }
// Bent arm from its hole at (x, y, z): points are mm from there
function arm(b, C, x, y, z, r, pts, tip) {
  const o = [x, y + C.Y + C.fan * x, z], p = bend([[0, 0, -4], ...pts].map(([a, c, e, q]) => [o[0] + a, o[1] + c, o[2] + e, q]), 9, 14), a = p.at(-1).slice(0, 3), q = p.at(-2), l = hypot(...a.map((v, i) => v - q[i])), u = a.map((v, i) => (v - q[i]) / l);
  b.add(C.body, tube([...p, ...[.5, .85, 1].map(k => a.map((v, i) => v + u[i] * k * .8))], r, 20, { taper: t => t > .985 ? 1 - .25 * ((t - .985) / .015) ** 2 : 1 }));
  if (tip) b.add(plastic(C.s.hw === 'white' ? '#e9e7e1' : '#141416', { gloss: .7 }), tube([-5, -4.4, -2, 4, 7, 8.4, 9.2, 9.6].map(k => a.map((v, i) => v + u[i] * k)), r + .8, 20, { taper: t => t < .04 ? .85 : end(t, .7, 1.001) }));
}
// Sustain block: 12.7 mm thick at the plate, thinner at the bottom, 38.9 mm deep
const sustain = (b, C, y, z) => b.add(C.black, profile([[y - 12.7, z, .3], [y, z, .3], [y, z - 38.9, .8], [y - 7.4, z - 38.9, .8], [y - 12.7, z - 17.8, 1]], 2 * C.X + 7, { bevel: .6 }), C.wide());
// Rear of the body: cover plate, or the open cavity with springs and claw
const well = L => { const X = L.bridge.saddles.at(-1)[0], w = X + 9, y1 = 78 - L.g.dy, low = x => -24 - L.g.dy + L.g.slope * x; return { X, w, y: (low(0) + y1) / 2, y1, low, plate: (i, r) => [[i - w, low(-w) + i, r], [w - i, low(w) + i, r], [w - i, y1 - i, r], [i - w, y1 - i, r]] }; };      // its lower edge follows a fanned bridge
function tremBack(b, C) {
  const COVER = well(C.L), z = C.surf.back(0, COVER.y), w = COVER.w, id = C.s.tremCover;
  if (id !== 'none') {
    const F = C.L.FRAME, own = id === 'match-body', plate = slab(COVER.plate(.3, 3.7), 2, { bevel: [own ? .15 : .35, 0] });      // cut from the body: its wood and finish run on
    b.add(own ? bodyMaterials(C.s, C.L).back : id === 'black' ? plastic('#101012', { gloss: .45 }) : woodMaterial(id), own ? remap(plate, (x, y) => [(x - F.x0) / F.w, (y - F.y0) / F.h]) : plate, place(0, 0, z));
    for (const x of [-1, 1]) for (const y of [-1, 0, 1]) b.screw(metal(C.s.hw, 'satin'), place(x * (w - 4.2), [COVER.low(x * w) + 4.5, (COVER.low(x * w) + COVER.y1) / 2, COVER.y1 - 4.5][y + 1], z - .15, { rx: PI }), 1.9, 'phillips', 'csk', .15); return;
  }
  const zs = z + 8.5, y1 = COVER.y1 - 8, y2 = C.Y - 7.8;                                       // claw, front of the sustain block
  b.add(metal('nickel', 'brushed'), slab([[-27, y1 - 14, 1.5], [27, y1 - 14, 1.5], [27, y1, 3], [-27, y1, 3]], 1.6, { bevel: .4 }), place(0, 0, zs - .8));
  for (const x of [-16, 0, 16]) {
    const y = y2 + C.fan * x, l = y1 - 21 - y - 3; b.add(C.steel, spring(3.6, 1, l, Math.round(l / 1.2), 12), place(x, y + 3, zs, NOSE));
    b.add(C.steel, tube([[x, y - 3, zs], [x, y + 4, zs]], .5, 8)); b.add(C.steel, tube(bend([[x, y1 - 22, zs + 3.4], [x, y1 - 20, zs], [x, y1 - 11, zs], [x, y1 - 10.5, zs + 2.4]], 1.5), .5, 8));
  }
  for (const x of [-18, 18]) { b.add(C.steel, rod(1.9, 14), place(x, y1 - 2, zs, NOSE)); b.screw(C.steel, place(x, y1 - 2.4, zs, TAIL), 3.6, 'phillips', 'button'); }
}

// ---- bridges. Each returns the string path from the saddle on, for string p ----
function hipshotSolo(b, C) {
  const H = 6.3, w = 5.2, ref = 4.5, back = ref - 47.5, wall = back + 4.3, screws = [[0, ref, 2.1], [-2.9, ref - 40.1, 1.75], [2.9, ref - 40.1, 1.75]], round = steps(0, UP, 10).map(a => [w * cos(a), ref - 1.9 + w * sin(a)]);
  const plan = mirrorX([[w, back + .4, .4], ...round.slice(0, -1), [.01, ref + 3.3]]);
  for (const p of C.P) {
    const at = unit(p);
    b.add(C.body, slab(plan, H - 1.6, { bevel: [.25, 0] }), at(0, 0, 0));
    b.add(C.body, slab(plan, 1.6, { bevel: [0, .45], corner: .5, holes: [...screws.map(([x, y, r]) => circle(r, x, y, 24)), slot(3.6, 0, ref - 26.5, 0, ref - 13.9), slot(1.8, -2.86, ref - 10.4, -2.86, ref - 2.4), slot(2.8, 2.8, ref - 9.9, 2.8, ref - 2.9)] }), at(0, 0, H - 1.6));
    b.add(cavity(), slab(slot(3.7, 0, ref - 26.5, 0, ref - 13.9), .06, { bevel: 0 }), at(0, 0, H - 1.6));
    for (const [x, y, r] of screws) b.screw(C.body, at(x, y, H - .55, { rz: p.x + y }), r - .04, 'phillips', 'csk', 1);
    b.add(C.body, slab([[-w, 0, .3], [w, 0, .3], [w, 13.8, 3.7], [-w, 13.8, 3.7]], 4.3, { bevel: .4 }), at(0, wall, 0, TAIL));
    hipSaddle(b, C, p, { w: 9.5, len: 20.9, r: 4.4, slotW: 4.6, slotEnd: -14.6, floor: H - 1.6, axis: 9.9, wall: p.y + wall, turns: 14 }); hipKnob(b, C, at, back, 2.55);
  }
  return p => path(p, [-p.back - .9, p.zc - .1], [-p.back - 11.5, H - 1]);
}
const SADDLE = { w: 9.9, len: 20.1, r: 1.3, slotW: 3.5, slotEnd: -14.8, dx: -2.5, turns: 11 };
function hipshotFixed(b, C) {
  const X = C.X + 8.45, window = -31.4;
  milledBody(b, C, { X, front: 5.5, window, back: -54.6, floor: 3, H: 12.7, lip: 7.4, ramp: 36, t: 3.1 });
  for (const p of C.P) { const at = unit(p); hipSaddle(b, C, p, { ...SADDLE, floor: 3, axis: 8.7, wall: p.y + window }); b.add(cavity(), slab(slot(7.6, 0, -34, 0, -26.8), .06, { bevel: 0 }), at(0, 0, 3)); hipKnob(b, C, at, -54.6, 2.55); }
  return p => path(p, [-p.back - .9, p.zc - .1], [-p.back - 22, 6.4, .7], [-32, 4.4, 1.2]);
}
function hipshotTremolo(b, C) {
  const lift = 1, X = C.X + 10.1, window = -30.1, back = -50.2, post = C.X + 2.1;
  milledBody(b, C, { X, front: 2.2, window, back, floor: 3, H: 12.7, lift, lip: 7, ramp: 32, t: 4.4, base: [[X - 3.8, 2.2, .3], [post + 5.2, 2.2, .3], [post + 5.2, 3.2, .3], [post - 5.1, 3.2, .3], [post - 5.1, 7, .8]] });
  b.add(C.body, slab([[X - 1, -30.5, .3], [X + 5.4, -28.1, 4], [X + 10.8, -24.6, 3], [X + 10.8, -11, 4], [X + 5.4, -6.1, 8], [X - 1, 2, 1]], 7.6, { bevel: [.3, 1.1], corner: 1.2, seg: 4 }), C.wide(0, lift));
  b.add(C.black, slab(rect(2 * X - 2, 41, 2, 0, back + 21.5), 6.4, { bevel: .3 }), C.wide(0, lift - 6.4)); sustain(b, C, -7.8, lift);
  posts(b, C, 8.6, [[-post, 6.4], [post, 7.2]]); arm(b, C, X + 1.5, -14.1, lift + 7.4, 2.9, [[0, 0, 19, 8], [7, 58, 21, 16], [-3, 104, 15]]); b.add(C.bright, lathe([[3, 0], [4.2, 0], [4.2, .9], [3, 1]], 32, .2), C.at(X + 1.5, -14.1, lift + 7.5));
  for (const p of C.P) { const at = unit(p, lift); hipSaddle(b, C, p, { ...SADDLE, floor: 3 + lift, axis: 8.7 + lift, wall: p.y + window }); b.add(cavity(), slab(slot(7.6, 0, -32.6, 0, -25.6), .06, { bevel: 0 }), at(0, 0, 3)); hipKnob(b, C, at, back, -3.4); }
  return p => path(p, [-p.back - .9, p.zc - .1], [-p.back - 22, 7, .7], [-31, 5, 1.2]);
}
// Cross-section of a round-topped housing with a slot. W: half width, H: height, g: half slot width
function arch(W, H, g, floor) {
  const R = H * .62, lo = H - R, r = min(.35, g), G = min(g + r, W * .97), a = Math.acos(G / W), zt = lo + R * sin(a), q = [[W, 0, 1, 0]];
  for (const t of steps(0, a, 10)) { const x = cos(t) / W, z = sin(t) / R, l = hypot(x, z); q.push([W * cos(t), lo + R * sin(t), x / l, z / l]); }
  for (const t of steps(UP, PI, 3)) q.push([G + r * cos(t), zt - r + r * sin(t), cos(t), sin(t)]);
  const f = min(floor, zt - r); q.push([G - r, f, -1, 0], [G - r, f, 0, 1]); return [...q, ...q.map(([x, z, i, j]) => [-x, z, -i, j]).reverse()];
}
// Polished pebble saddle of the Arc units: flat-topped dome of half width a and half length c with a round hole, a slit for the string in front of it and a V behind it
function pebble(a, c, H) {
  const n = 2.3, m = 3, k = 10, y1 = .5, R = 1.65, ys = [...steps(-c, -1.3, 10), ...steps(-1.12, 2.1, 16), 2.2, ...steps(2.5, c, 7)];
  return loft(ys, y => {
    const A = a * max(.02, 1 - abs(y / c) ** n) ** (1 / n), B = H * max(.02, 1 - abs(y / c) ** m) ** (1 / m), hole = sqrt(max(0, R * R - (y - y1) ** 2)), s = min(A * .93, max(hole, y > y1 ? .55 : .35 + max(0, -1.1 - y) * .27));
    const th = Math.acos(min(1, s / A) ** (m / 2)), zf = min(B * sin(th) ** (2 / m) - .01, hole > .3 ? H - 2.4 : H - 1.1);
    const q = steps(0, th, k).map(t => { const u = cos(t) ** (2 / m), v = sin(t) ** (2 / m), x = u ** (m - 1) / A, z = v ** (m - 1) / B, l = hypot(x, z); return [A * u, B * v, x / l, z / l]; });
    const r = [...q, [s, q.at(-1)[1], -1, 0], [s, zf, -1, 0], [s, zf, 0, 1]]; return [...r, ...r.map(([x, z, i, j]) => [-x, z, -i, j]).reverse()];
  });
}
// Measured on photos of the real units. Rev7: hexagonal steel saddle in a long waisted slot. Arc: pebble saddle, round pocket, narrow slot
function egs(b, C) {
  const arc = C.bridge.egs === 2, trem = C.bridge.arm, lift = trem ? -1 : 0, X = C.X, W = arc ? 4.95 : 4.6, nose = arc ? 4.7 : 5.2, tail = arc ? -37.6 : -43.9, foot = arc ? 2.4 : 1.2, z0 = lift + foot, axis = 4.9;
  if (trem) {                                                                                   // plate, with a block on each side: stop plate (bass), arm (treble)
    b.add(C.body, slab([[-X - 20, -36, 5], [-X - 5.8, -36, 1.5], [-X - 5.8, -28, 1.5], [X + 5.8, -28, 1.5], [X + 5.8, -31, 1.5], [X + 19, -31, 5], [X + 19, 9, 5], [X + 13, 13, 4], [-X - 12, 13, 4], [-X - 20, 8.5, 5]], foot + 2, { bevel: [.2, .6], corner: .7 }), C.wide(0, lift - 2));
    b.add(C.body, slab([[-X - 19.2, -35.2, 5], [-X - 6.6, -35.2, 1.5], [-X - 6.6, .5, 2.5], [-X - 19.2, .5, 2.5]], 4.6, { bevel: [0, 1.5], corner: 1.6, seg: 5 }), C.wide(0, z0)); b.add(C.body, slab([[X + 6.4, -30.2, 2.5], [X + 18.4, -30.2, 5], [X + 18.4, 1.5, 3.5], [X + 6.4, 1.5, 2.5]], 3.4, { bevel: [0, 1], corner: 1.1, seg: 4 }), C.wide(0, z0));
    b.add(C.bright, slab(slot(9, -X - 13, -10.5, -X - 13, 0, 14), 1.3, { bevel: [0, .4], corner: .5 }), C.wide(0, z0 + 4.5)); b.screw(C.black, C.at(-X - 13, -5.2, z0 + 6.3), 3, 'phillips', 'button', .9);
    posts(b, C, z0 + 3.4, [[-X - 13.5, 7.8], [X + 10.5, 8]]); arm(b, C, X + 12.4, -20, z0 + 3, 2.7, [[0, 0, 7.5, 4], [12.5, 5, 10.5, 9], [9, 78, 19, 40], [-3, 136, 16]]); b.add(C.body, lathe([[6.6, 0], [6.6, 3.4], [5.8, 4.3], [4.6, 4.3], [4.2, 3.4], [3.6, 3.2], [3.6, 5.6], [2.7, 6]], 44, .3), C.at(X + 12.4, -20, z0 + 3.3));
    b.add(C.black, slab(rect(2 * X + 10, 12.7, 1, 0, -14.2), 6, { bevel: .2 }), C.wide(0, lift - 7)); sustain(b, C, -7.8, lift);
  } else {
    const at = unit(C.P[0]); b.add(C.body, arc ? slab([[-17, -34, 4], [-4, -34, 1], [-4, 10, 1], [-17, 10, 4]], 3.6, { bevel: [.2, .7], corner: .8 }) : slab([[-14, -41, 3.5], [-4, -41, 1], [-4, 9, 3], [-14, 9, 3.5]], 4, { bevel: [.2, 1], corner: 1.1, seg: 4 }), at(0, 0, 0));
    if (arc && abs(C.fan) < .02) b.add(C.body, slab([[X + 5.6, -33, .5], [X + 5.6, 10, 3], [-X - 6, 10, .5], [-X - 6, -33, .5]], foot, { bevel: [.1, .5], corner: .5 }), C.wide());
    else for (const p of C.P) b.add(C.body, arc ? slab([[5.25, -33, .5], [5.25, 9, 4], [-5.25, 9, 2], [-5.25, -33, .5]], foot, { bevel: [.1, .5], corner: .5 }) : slab([[3.7, -30, .5], [3.7, 9.4, 3.4], [-3.7, 9.4, 3.4], [-3.7, -30, .5]], 5.4, { bevel: [.1, 2.2], corner: 2.3, seg: 5 }), place(p.x, p.y, 0));
  }
  const edge = y => .45 * (1 - end(-y, -tail - .45, -tail)), w = y => max(.002, W * end(y, nose - (arc ? W : 2.2), nose) - edge(y)), pocket = y => sqrt(max(0, 2.6 ** 2 - (y + 9.5) ** 2));
  const ys = arc ? [tail, tail + .06, tail + .18, tail + .45, -30, ...steps(-22.9, -21.2, 8), -18, -15, -12.5, ...steps(-12.1, -6.9, 16), -6.85, -5.9, ...steps(-5.3, 3.9, 20), ...steps(4, nose, 6)] : [tail, tail + .06, tail + .18, tail + .45, -30, ...steps(-23.5, -20.8, 10), -18, -14.5, -11.5, -9, -7.8, ...steps(-7, -2.2, 16), -1, 0, ...steps(.8, 3.4, 12), ...steps(3.5, nose, 8)];
  for (const p of C.P) {
    const at = unit(p, z0), top = p.top - z0, m = max(1.1, p.d / 2 + .2), front = arc ? top - 2.5 : top + .7, h = y => lerp(9.7, front, arc ? ss(-20, -5, y) : ss(-20, -4, y)) - edge(y) - 1.6 * (1 - end(y, nose - 2.8, nose));
    const g = arc ? y => max(3.9 * end(abs(y + .7), .4, 4.6), pocket(y), y < -9.3 ? 1.65 * end(-y, 21.2, 22.9) : 0) : y => (2.75 - 1.05 * Math.exp(-(((y + 4.6) / 1.1) ** 2))) * end(y, .8, 3.4) * end(-y, 20.8, 23.5);
    b.add(C.body, loft(ys, y => arch(w(y), h(y), g(y), 2.2)), at(0, 0, 0)); b.add(cavity(), slab(slot(arc ? 3.2 : 5.4, 0, arc ? -21.2 : -20.8, 0, 0), .12, { bevel: 0 }), at(0, 0, 2.16));
    if (arc) {
      b.add(C.steel, pebble(4.1, 4.7, 4.1), at(0, -.7, top - 3.75)); b.add(C.steel, slab(slot(7.6, 0, -1.9, 0, .5, 14), top - 5.5, { bevel: 0 }), at(0, 0, 1.6));
      b.screw(C.black, at(-3.2, -6.7, h(-6.7) - .42, { ry: -.5 }), 1.5, 'hex', 'set', .05); b.add(cavity(), lathe([[1.85, 0], [1.5, .01]], 32), at(-3.2, -6.7, h(-6.7) - .4, { ry: -.5 })); b.add(cavity(), slab(circle(2.55, 0, -9.5, 28), .1, { bevel: 0 }), at(0, 0, h(-9.5) - 4)); b.screw(C.steel, at(-.45, -9.5, h(-9.5) - 2.3), 1.65, 'hex', 'cap', 2);
    } else {
      b.add(metal('steel', 'satin'), slab(hexagon(2.5), 4.9, { bevel: .5, corner: .35 }), at(-2.45, -.2, top - 2.05, { ry: UP })); b.add(C.body, box(4.6, 3, top - 4, .3), at(0, 0, (top - 4) / 2));
      b.screw(C.steel, at(-2.15, -14.6, h(-14.6) - 1.9), 1.4, 'hex', 'set', .6);
    }
    const k = tail - (arc ? 3.2 : .15); b.add(C.body, rod(arc ? 3.7 : 4.1, tail - k + .4), at(0, tail + .2, axis, TAIL)); b.add(plastic('#a9adb0', { gloss: .5 }), rod(arc ? 4.45 : 4.6, .6), at(0, k, axis, TAIL));
    const K = (y, r, l, o) => b.add(C.body, knurled(r, l, { type: 'straight', ends: .5, ...o }), at(0, k - .6 - y, axis, TAIL));
    if (arc) { K(0, 4.75, 3.1, { pitch: 1.15, depth: .22 }); b.add(C.body, rod(4.3, .7), at(0, k - 3.8, axis, TAIL)); K(3.4, 4.85, 12.4, { pitch: 1.15, depth: .3 }); } else K(0, 4.75, 16.4, { pitch: .8, depth: .16 });
    b.add(cavity(), disc(3.1), at(0, k - .6 - (arc ? 15.8 : 16.4) - .03, axis, TAIL)); b.add(C.body, lathe([[4.3, -.2], [4.3, .1], [3.1, .1], [3, -.4]], 40, .1), at(0, k - .6 - (arc ? 15.8 : 16.4), axis, TAIL));
  }
  return p => path(p, [-2.4, p.zc - .5], [arc ? -23 : -24.5, z0 + 4.4]);
}
const BUILD = {
  'hipshot-solo-individual-bridges': hipshotSolo, 'hipshot-fixed-one-piece': hipshotFixed, 'hipshot-tremolo': hipshotTremolo, 'egs-rev7-style-individual': egs, 'egs-arc-style-individual': egs, 'egs-arc-tilt-style-tremolo': egs,
};

// ---- string locks behind the nut. Returns the string path up to the nut, for string t ----
function headpiece(b, s, L) {
  const H = L.head, half = L.nut.half - .3, mat = metal(s.hw, finish(s.hw)), steel = metal('steel', 'polished'), black = metal('black', 'satin'), xs = L.strings.map(t => t.nut[0]), gap = xs[1] - xs[0], zs = max(...L.strings.map(t => t.nut[2])), ky = H.style === 'kyber', hip = s.hpiece === 'hipshot-headpiece', k = H.k;
  // y counts from the front of the lock; at() places a part, wide() shears one that runs under all strings
  const Y0 = H.base, at = (x, y, z, o) => place(x, Y0 + k * x + y, z, o), wide = z => { const m = new THREE.Matrix4().makeTranslation(0, Y0, z); m.elements[1] = k; return m; }, bar = (x0, x1, y0, y1, r = .4) => [[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]];
  const groove = (y0, y1) => { const w = [-half, ...L.strings.flatMap((t, i) => { const g = max(.55, t.d / 2 + .2); return [xs[i] - g, xs[i] + g]; }), half]; return w.flatMap((x, i) => i % 2 ? [] : [[x, w[i + 1], y0, y1]]); };       // the ribs between string grooves
  let to = 15, sink = .5, dip = .3;
  if (ky) {                                                                                      // bevelled block with ringed screws, ball-end holes behind the outer strings, bright bevel at the back
    const z0 = 9, top = zs + 3.4, mid = xs.length / 2 - .5; to = 15.6;
    b.add(mat, profile([[0, z0, 0], [15.6, z0, 0], [15.6, top, .5], [4.9, top, .8], [.2, top - 2.7, .5]], 2 * half, { bevel: .35 }), wide(0));
    b.add(metal('nickel', 'satin'), profile([[15.7, z0, 0], [19, z0, 0], [18.7, top - 1.1, .4], [15.7, top - .1, .3]], 2 * half, { bevel: .2 }), wide(0));
    xs.forEach((x, i) => {
      b.screw(steel, at(x, 7.9, top + .35), 2.4, 'hex', 'set', .35); b.add(cavity(), lathe([[3, 0], [2.4, .02]], 36), at(x, 7.9, top));
      b.add(cavity(), slab(abs(i - mid) >= mid - 1.1 ? circle(2.35, x, 12.5, 28) : bar(x - .55, x + .55, 10.4, 15.6, 0), .03, { bevel: 0 }), wide(top)); b.add(cavity(), slab(bar(x - .5, x + .5, -.05, 2.6, 0), .05, { bevel: 0 }), at(0, 0, 0).setPosition(0, Y0 + k * x, top - 2.75));
    });
  } else if (hip) {                                                                              // Hipshot 4HH600SP: 25.4 mm long, 12.7 mm high, open grooves 5.9 mm above its base, clamping screws 17.5 mm and mounting screws 8.7 mm from the front
    const z0 = zs - 6.5, floor = z0 + 5.9, top = z0 + 12.7; to = 25.4; sink = .4; dip = .2;
    b.add(mat, slab(bar(-half, half, 0, to, 2.4).map((q, i) => i < 2 ? [q[0], q[1], .3] : q), 5.9, { bevel: [.3, 0] }), wide(z0));
    for (const [a, c, y0, y1] of groove(0, to)) b.add(mat, profile([[y0, floor, 0], [y1, floor, 0], [y1, top, 3.6], [y0, top, .4]], c - a, { bevel: .25 }), wide(0).multiply(place((a + c) / 2, 0, 0)));
    for (const x of xs) { b.screw(black, at(x, 17.5, top + .7), 2.55, 'hex', 'set', .7); }
    for (const i of [0, (xs.length >> 1) - 1, xs.length - 2]) { const x = (xs[i] + xs[i + 1]) / 2; b.add(cavity(), slab(circle(min(2.6, gap / 2 - .7), x, 8.7, 32), .04, { bevel: 0 }), wide(top)); b.screw(black, at(x, 8.7, top + .06), min(2.2, gap / 2 - 1), 'phillips', 'csk', .02); }
  } else if (s.hpiece === 'egs-style-string-locks') {                                           // two staggered rows of set screws with a rib tapering away from each, castellated far edge
    to = 18.4; const z0 = H.style === 'wave' ? H.face : 3, top = zs + 2.6, w = [-half, ...xs, half], R = min(3.75, gap / 2 - .1), shiny = metal('nickel', 'satin');
    b.add(mat, slab([[-half + 1.6, .2, 1.4], [half - 1.6, .2, 1.4], [half, 3, 2], [half, 15.6, .8], [-half, 15.6, .8], [-half, 3, 2]], top - z0, { bevel: [.2, 1], corner: .9, seg: 4 }), wide(z0));
    for (let i = 0; i <= xs.length; i++) { const a = w[i] + (i ? 1.5 : 0), c = w[i + 1] - (i < xs.length ? 1.5 : 0); if (c - a > .8) b.add(mat, slab(bar(a, c, 15, to, .5), top - z0 - 1.2, { bevel: [.2, .4], corner: .45 }), wide(z0)); }
    xs.forEach((x, i) => {
      const y = i % 2 ? 4.7 : 11.2, y1 = i % 2 ? 13.9 : 1.9, r = 1.15, f = i % 2 ? 1 : -1, a = Math.asin((R - r) / abs(y1 - y)), arc = (cy, q, from, to) => Array.from({ length: 13 }, (_, j) => { const t = from + (to - from) * j / 12; return [q * cos(t), cy + f * q * sin(t)]; });
      b.add(mat, slab([...arc(y, R, a, -PI - a), ...arc(y1, r, PI - a, a)], .55, { bevel: [0, .4], corner: .4 }), at(x, 0, top - .02)); b.add(cavity(), lathe([[3.05, 0], [2.5, .02]], 40), at(x, y, top + .54)); b.screw(shiny, at(x, y, top + 1), 2.85, 'hex', 'set', .5);
    });
  } else for (const x of xs) { const w = min(3.2, gap / 2 - .25), top = zs + 2.4; b.add(mat, slab(mirrorX([[w, 0, .6], [w, 12.6, 1.4], [1.8, 15, 1.4]]), top - 3, { bevel: [.2, .6], corner: .65 }), at(x, 0, 3)); b.screw(steel, at(x, 9.8, top + .8), 2.4, 'hex', 'set', .8); }
  if (!hip && !ky) for (const t of L.strings) b.add(cavity(), disc(t.d / 2 + .5), at(t.nut[0], -.04, t.nut[2] - .3, TAIL));
  return t => { const [x, , z] = t.nut; return [[x, Y0 + k * x + to + (ky ? -6 : hip ? .6 : 1.6 + t.i % 3 * .25), z - sink], [x, Y0 + k * x, z - dip]]; };
}

// ---- body hardware ----
// Frame on the back of the body at (x, Y), +Z out of the wood
function onBack(surf, x, Y) { const e = .5, z = surf.back(x, Y), fx = (surf.back(x + e, Y) - z) / e, n = new THREE.Vector3(fx, (surf.back(x, Y + e) - z) / e, -1).normalize(), u = new THREE.Vector3(1, 0, fx).normalize(); return new THREE.Matrix4().makeBasis(u, n.clone().cross(u), n).setPosition(x, Y, z); }
const BOLT = 7.2;      // radius of the recess
function neckBolts(b, C) {
  for (const [x, Y] of C.L.bolts) {
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1)).setPosition(x, Y, C.surf.back(x, Y));      // drilled straight, so the rims show in the sloping heel
    b.add(C.body, lathe([[BOLT + .1, -3.4], [BOLT + .1, -.5], [BOLT - .4, -.1], [5.9, -.4, .3], [5.4, -1.9], [0, -1.9]], 48), m); b.screw(metal(C.s.hw, 'satin'), m.clone().multiply(place(0, 0, .1, { rz: x * 7 })), 5.2, 'phillips', 'button', 2);
  }
}
function strapButtons(b, C) {
  for (const q of C.L.strapButtons) {
    const x = -sin(q.angle), y = cos(q.angle), m = q.back ? onBack(C.surf, q.x, q.Y) : new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(y, -x, 0), new THREE.Vector3(x, y, 0)).setPosition(q.x - x * .8, q.Y - y * .8, -21);
    b.add(plastic('#17171a', { gloss: .05 }), lathe([[0, 0], [7.2, 0], [7.2, 2], [0, 2]], 36, .5), m);
    b.add(C.bright, lathe([[5.8, 2], [5.8, 3], [3.8, 4.8, 1.5], [3.8, 8.6, 1.5], [7, 10.6, .8], [7, 12, .8], [5.6, 13, 1], [0, 13]], 40), m);
    b.screw(C.steel, m.clone().multiply(place(0, 0, 14.2)), 3.4, 'phillips', 'button', 1.2);
  }
}

// ---- truss rod: spoke wheel, 1/2" across, on the end of the rod between the fretboard and the neck pickup ----
const WHEEL = { r: 6.35, len: 7, hole: 1.3, z: -1 }, wheelY = L => L.endAt(0) - abs(L.endAt(1) - L.endAt(0)) * WHEEL.r - .8 - WHEEL.len;      // Y: its end next to the pickup
function trussWheel(b, C) {
  const { r, len, hole, z } = WHEEL, black = metal('black', 'satin'), M = place(0, wheelY(C.L), z, NOSE), add = (mat, g, m) => b.add(mat, g, m ? M.clone().multiply(m) : M);
  const next = (x, y, h) => { const a = Math.round(Math.atan2(y, x) * 4 / PI) * PI / 4; return { a, t: y * cos(a) - x * sin(a), h: h - len / 2 }; }, on = (x, y) => hypot(x, y) > r - .1;      // the nearest of the eight holes
  const g = refine(lathe([[0, 0], [r, 0, .7], [r, len, .7], [0, len]], 64), (p, q) => { const l = hypot(...p.map((v, i) => v - q[i])), m = next(...p.map((v, i) => (v + q[i]) / 2)); return l > .4 && on(...p) && on(...q) && hypot(m.t, m.h) < hole + l / 2 + .3; });
  add(black, drill(g, (x, y, h) => { const n = next(x, y, h), d = hypot(n.t, n.h), k = hole / (d || 1), t = n.t * k, R = sqrt(r * r - t * t); return on(x, y) && d < hole ? [R * cos(n.a) - t * sin(n.a), R * sin(n.a) + t * cos(n.a), len / 2 + n.h * k] : null; }));
  for (let i = 0; i < 8; i++) { const a = i * PI / 4, u = new THREE.Vector3(cos(a), sin(a), 0), v = new THREE.Vector3(-sin(a), cos(a), 0); add(black, inside(lathe([[hole, r - 2.6], [hole, r - .12]], 24)), new THREE.Matrix4().makeBasis(v, new THREE.Vector3(0, 0, 1), u).setPosition(0, 0, len / 2)); }
  add(cavity(), lathe([[r - 2.5, .5], [r - 2.5, len - .5]], 32)); add(C.steel, lathe([[0, -.9], [2.3, -.9, .4], [2.3, .2]], 32)); add(C.steel, lathe([[2.9, len - .2], [2.9, len + 5]], 32));
}

export function build(s, L, surf) {
  const b = batch(), C = context(s, L, surf), after = BUILD[s.bridge](b, C), before = headpiece(b, s, L);
  if (L.bridge.arm) tremBack(b, C);
  neckBolts(b, C);
  strapButtons(b, C);
  if (s.truss === 'wheel') trussWheel(b, C);
  const strings = batch(); for (const t of L.strings) addString(strings, t, [...before(t), t.nut, ...after(C.P[t.i])]);
  const g = strings.into(new THREE.Group()); g.children.forEach(m => { m.userData.noAO = true; });
  return b.into(g);
}
// Holes: neck bolt recesses, rear spring cavity (or just the recess of its cover) and the openings under a tremolo
export function routes(s, L) {
  const { back } = bodySurface(s, L), holes = L.bolts.map(([x, Y]) => ({ side: 'back', name: 'neck bolt', outline: circle(BOLT, x, Y, 40), depth: L.BODY_T + back(x, Y) + 3 }));
  // neck pocket: the body is open beside the neck where the tongue is narrower, so the side of the neck shows
  if (s.joint !== 'neck-through') { const h = Y => L.halfAt(Y), y0 = L.end + 8; holes.push({ side: 'top', painted: true, depth: 16.05, outline: [[1 - h(y0), y0], [h(y0) - 1, y0], [h(189) - 1, 189], [h(189) + 9, 189], [h(230) + 9, 285], [-h(285) - .8, 285], [-h(245) - .8, 244.5], [1 - h(244), 244.5]] }); }
  if (s.truss === 'wheel') { const y0 = wheelY(L) - 1.6, y1 = L.endAt(0) + 2; holes.push({ side: 'top', name: 'truss rod', outline: rect(17, y1 - y0, 3, 0, (y0 + y1) / 2), depth: 13 }); }      // reaches a little under the neck, whose end closes it
  if (!L.bridge.arm) return holes;
  const { X, plate } = well(L), top = (o, depth) => holes.push({ side: 'top', name: 'tremolo', open: true, outline: rounded(o, .3).map(q => [q.x, q.y - L.g.dy + L.g.slope * q.x]), depth });
  holes.push({ side: 'back', name: 'tremolo', outline: rounded(plate(0, 4), .3).map(q => [q.x, q.y]), depth: s.tremCover === 'none' ? 26 : 2.2 }); top(rect(2 * X + 9, 15.5, 2, 0, -13.9), 15);
  if (L.bridge.egs) top([[-X - 24, -39.5, 6], [-X - 7.5, -39.5, 3], [-X - 7.5, -75], [X + 7.5, -75], [X + 7.5, -34.5, 3], [X + 23, -34.5, 6], [X + 23, 13.8, 7], [-X - 24, 13.8, 7]], 6.5); else top([[-X - 11.2, -6], [-X - 11.2, -80], [X + 11.2, -80], [X + 11.2, -6]], 7.6);
  return holes;
}
