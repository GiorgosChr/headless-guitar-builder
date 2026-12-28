// Bridges, headpieces, tuners, strings, strap buttons and neck bolts.
import * as THREE from 'three';
import { bake } from './bake.js';
import { bodySurface } from './surface.js';
import { woodMaterial } from './woods.js';
import { metal, plastic, cavity } from './materials.js';
import { slab, rect, circle, slot, box, lathe, knurled, tube, bend, spring, loft, warp, place, batch, headMatrix } from './parts.js';
export const deps = ['shape', 'edges', 'strings', 'config', 'scaleType', 'multi', 'perp', 'fixed', 'radius', 'frets', 'wire', 'gauge', 'nut', 'tip', 'head', 'joint', 'hw', 'bridge', 'hpiece', 'tuners', 'buttons', 'tremCover', 'strap'];
const { PI, sin, cos, sqrt, abs, min, max, hypot } = Math, UP = PI / 2, TAIL = { rx: UP }, NOSE = { rx: -UP };   // turn a part's +Z axis to -Y or +Y
const lerp = (a, b, t) => a + (b - a) * t, clamp = v => min(1, max(0, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)), end = (y, a, b) => sqrt(1 - clamp((y - a) / (b - a)) ** 2);   // 1 up to a, then a quarter circle down to 0 at b
const mirrorX = p => [...p, ...p.map(([x, y, r]) => [-x, y, r]).reverse()], notch = (x, y, r = 2.9) => steps(0, -PI, 8).map(a => [x + r * cos(a), y + r * sin(a)]);
const disc = r => lathe([[r, 0], [0, 0]], 24), rod = (r, len) => lathe([[0, 0], [r, 0], [r, len], [0, len]], 24);
// Side view [[y, z, r]...] extruded over the width w
const profile = (outline, w, o) => slab(outline, w, o).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).setPosition(-w / 2, 0, 0));
const finish = hw => hw === 'chrome' || hw === 'nickel' ? 'polished' : 'satin';

// ---- strings ----
let windings;                                                                                 // one texture tile = 8 wraps, v counts wraps
const wound = () => windings ||= (() => {
  const b = bake({ region: [0, 0, 1, 8], ppm: 128, wrap: THREE.RepeatWrapping, frag: 'void bake(vec2 p){ float t = fract(p.y) * 2. - 1., c = sqrt(max(0., 1. - t * t)); outColor = vec3(.62, .59, .54) * mix(.25, 1., smoothstep(0., .6, c)); outNormal = normalize(vec3(0., t * .95, max(c, .32))) * .5 + .5; outOrm = vec3(1., .36, 1.); }' });
  for (const t of [b.color, b.normal, b.orm]) t.repeat.set(1, 1 / 8);
  return new THREE.MeshPhysicalMaterial({ name: 'wound string', map: b.color, normalMap: b.normal, roughnessMap: b.orm, roughness: 1, metalness: 1 });
})();
function addString(b, t, path) {
  const g = tube(bend(path, 1.6, 5), t.d / 2, 10);
  if (t.wound) { const uv = g.attributes.uv, wrap = max(.18, t.d * .36); for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) / wrap); }
  b.add(t.wound ? wound() : metal('steel', 'polished'), g);
}

// ---- shared bridge parts. Origin on the body under the saddle line, +y to the nut ----
function context(s, L, surf) {
  const P = L.strings.map(t => ({ x: t.saddle[0], y: t.saddle[1], zc: t.saddle[2], top: t.saddle[2] - t.d / 2, d: t.d })), X = P.at(-1).x, fan = (P.at(-1).y - P[0].y) / (2 * X);
  return { s, L, surf, P, X, fan, bridge: L.bridge, low: min(...P.map(p => p.top)), body: metal(s.hw, finish(s.hw)), bright: metal(s.hw, 'polished'), steel: metal('steel', 'polished'), ferrules: [],
    wide: (y = 0, z = 0) => { const m = new THREE.Matrix4().makeTranslation(0, y, z); m.elements[1] = fan; return m; },         // sheared along the fan, for parts under all strings
    at: (x, y, z, o) => place(x, y + fan * x, z, o) };
}
const unit = (p, z0 = 0) => (x, y, z, o) => place(p.x + x, p.y + y, z0 + z, o);
const path = (p, ...q) => [[p.x, p.y, p.zc], [p.x, p.y - .9, p.zc - .25], ...q.map(([y, z, x = 0]) => [p.x + x, p.y + y, z])];
// Block saddle with a V mouth between two height screws. top: string height, low: underside, foot: where the screws stand, end: rear corner radius
function blockSaddle(b, at, mat, C, p, { w = 9.7, back = -16.4, top, low, foot, end: r = .8, slotEnd = -13 }) {
  const h = w / 2, m = max(.95, p.d / 2 + .2), g = max(1.5, m + .1), f = 2.8, sx = h - 1.8;
  b.add(mat, slab([[h, back, r], [h, f, .9], [-h, f, .9], [-h, back, r]], top - .45 - low, { bevel: [.35, 0], holes: [slot(g * 2, 0, slotEnd, 0, -1 - g)] }), at(0, 0, low));
  b.add(mat, slab(mirrorX([[h, back, r], [h, f, .9], [m + .9, f, .4], [m, -.2, .8], [g, -2.4, 1], [g, slotEnd], [g * .7, slotEnd - g * .7], [.01, slotEnd - g]]), 1.6, { bevel: [0, .4] }), at(0, 0, top - .45));
  b.add(mat, tube([[-m - .3, 0, 0], [m + .3, 0, 0]], .9, 14), at(0, 0, top - .9));              // rounded witness edge under the string
  for (const x of [-sx, sx]) { b.screw(C.steel, at(x, .3, top + 1.4), 1.3, 'hex', 'set', .25); b.add(C.steel, lathe([[0, foot], [.9, foot], [1.25, foot + .5], [1.25, low + .5]], 16), at(x, .3, 0)); }
}
// Intonation screw and spring between saddle (y0) and wall (y1); with a wall thickness t the Phillips head shows behind it
function intonation(b, C, at, y0, y1, z, t = 0, x = 0) {
  b.add(C.steel, rod(1.25, y0 - y1 + 1.5), at(x, y0 + 1.5, z, TAIL)); b.add(C.steel, spring(2.1, .55, y0 - y1, max(4, (y0 - y1) * .75)), at(x, y0, z, TAIL));
  if (t) b.screw(C.steel, at(x, y1 - t - 1.7, z, TAIL), 2.9, 'phillips', 'button', 1.6);
}
// Milled one-piece body: floor and side rails rising to a solid block (or thin wall) behind the window, open towards the pickups
function milledBody(b, C, { X, front, window, back, floor, H, lift = 0, lip = 3.8, ramp = 15, t = 2.7, inner = 2.6, side = [[X, back, 2.4], [X, front, 1]] }) {
  const xi = side.at(-1)[0] - t, u = mirrorX([...side, [xi, front, .6], [xi, window, inner]]), rise = y => lerp(lip, H, clamp((front - y) / ramp));
  const fine = u.flatMap((p, i) => { const q = u[(i + 1) % u.length], k = abs(q[1] - p[1]) > 6 ? 12 : 1; return steps(0, 1, k).slice(0, k).map((f, j) => [lerp(p[0], q[0], f), lerp(p[1], q[1], f), j ? 0 : p[2]]); });   // extra points so that the top follows the ramp
  b.add(C.body, warp(slab(fine, H, { bevel: [.3, .9], corner: .95, seg: 4 }), (x, y, z) => [x, y, z <= floor ? z : floor + (z - floor) * (rise(y) - floor) / (H - floor)]), C.wide(0, lift));
  b.add(C.body, slab(rect(2 * xi + 1.2, front - window + 3, .3, 0, (front + window - 3) / 2), floor, { bevel: [.3, .5], corner: .5 }), C.wide(0, lift));
}
// Knurled tuning knob behind a unit, axis at height z
function tuner(b, C, at, y, z, r, len, o) { b.add(C.body, knurled(r, len, o), at(0, y, z, TAIL)); b.screw(C.body, at(0, y - len - .25, z, TAIL), r * .6, 'hex', 'set', .25); }

// ---- tremolo parts ----
function posts(b, C, z, pts) { for (const [x, y] of pts) { b.add(C.bright, lathe([[0, -8], [3.4, -8], [3.4, z - 4.2], [2.5, z - 3.8], [2.5, z - 2.4]], 32), C.at(x, y, 0)); b.screw(C.bright, C.at(x, y, z), 4.2, 'hex', 'button'); } }
function arm(b, C, x, y, z) {
  const Y = y + C.fan * x, p = bend([[x, Y, z], [x, Y, z + 17, 9], [x + 8, Y + 92, z + 25, 170], [x + 1, Y + 140, z + 23]], 9, 16), a = p.at(-1), q = p.at(-2), l = hypot(...a.map((v, i) => v - q[i])), u = a.map((v, i) => (v - q[i]) / l);
  b.add(C.body, lathe([[0, -1], [5.6, -1], [5.6, 3.6], [4.6, 4.8], [3.4, 5], [3.4, 4], [0, 4]], 40), place(x, Y, z)); b.add(C.bright, lathe([[2.5, 3.9], [3.2, 3.9], [3.2, 6.2], [2.5, 6.4]], 32), place(x, Y, z));
  b.add(C.bright, tube(p, 2.6, 20)); b.add(plastic(C.s.hw === 'white' ? '#e9e7e1' : '#141416', { gloss: .7 }), tube([-5, -4.4, -2, 4, 7, 8.4, 9.2, 9.6].map(k => a.map((v, i) => v + u[i] * k)), 3.35, 20, { taper: t => t < .04 ? .85 : end(t, .7, 1.001) }));
}
const sustain = (b, C, y, z) => b.add(metal('brass', 'brushed'), slab(rect(2 * C.X + 7, 11, 1.5, 0, y), z + 35.5, { bevel: .6 }), C.wide(0, -35.5));
// Rear of the body: cover plate, or the open cavity with springs and claw
const COVER = { y: 36, h: 104, half: X => X + 9 };
function tremBack(b, C) {
  const z = C.surf.back(0, COVER.y), w = COVER.half(C.X), id = C.s.tremCover;
  if (id !== 'none') {
    b.add(id === 'black' ? plastic('#101012', { gloss: .45 }) : woodMaterial(id), slab(rect(2 * w - .6, COVER.h - .6, 3.7, 0, COVER.y), 2, { bevel: [.35, 0] }), place(0, 0, z));
    for (const x of [-1, 1]) for (const y of [-1, 0, 1]) b.screw(metal(C.s.hw, 'satin'), place(x * (w - 4.2), COVER.y + y * (COVER.h / 2 - 4.5), z - .15, { rx: PI }), 1.9, 'phillips', 'csk', .15); return;
  }
  const zs = z + 8.5; b.add(metal('nickel', 'brushed'), slab([[-27, 62, 1.5], [27, 62, 1.5], [27, 76, 3], [-27, 76, 3]], 1.6, { bevel: .4 }), place(0, 0, zs - .8));
  for (const x of [-16, 0, 16]) { b.add(C.steel, spring(3.6, 1, 48, 40, 12), place(x, 6, zs, NOSE)); b.add(C.steel, tube(bend([[x, -5, zs], [x, 5.4, zs], [x, 6.5, zs + 3.4]], 1.5), .5, 8)); b.add(C.steel, tube(bend([[x, 53.6, zs + 3.4], [x, 55, zs], [x, 65, zs], [x, 65.5, zs + 2.4]], 1.5), .5, 8)); }
  for (const x of [-18, 18]) { b.add(C.steel, rod(1.9, 14), place(x, 74, zs, NOSE)); b.screw(C.steel, place(x, 73.6, zs, TAIL), 3.6, 'phillips', 'button'); }
}

// ---- headless bridges. Each returns the string path from the saddle on, for string p ----
function hipshotSolo(b, C) {
  const deck = min(8, max(5, C.low - 5.4)), axis = 5.2, w = 5.05, back = -30;
  for (const p of C.P) {
    const at = unit(p);
    b.add(C.body, slab(mirrorX([[w, 3], [w, 10.5, 1], [4.4, 13.2, 2], [2.6, 15.4, 2], [.01, 16.2]]), 3, { bevel: [.2, .45], corner: .2 }), at(0, 0, 0)); b.screw(C.steel, at(0, 10.6, 4.1), 2.6, 'hex', 'button', 1.1);
    b.add(C.body, slab([[w, back, .6], [w, 5.2, .6], [-w, 5.2, .6], [-w, back, .6]], deck, { bevel: [.2, .5], corner: .5, holes: [slot(3.3, 0, back + 3.6, 0, -13)] }), at(0, 0, 0)); b.add(cavity(), box(4.4, 17, .4, .1), at(0, -20, deck - 3.2));
    b.add(C.steel, rod(3.5, .6), at(0, -21.4, deck)); b.screw(C.steel, at(0, -21.4, deck + 2.5), 2.5, 'hex', 'cap', 1.9);
    blockSaddle(b, at, C.bright, C, p, { w: 9.5, top: p.top, low: max(deck + .25, p.top - 5.4), foot: deck });
    b.add(C.steel, rod(3.3, 1.9), at(0, back + .1, axis, TAIL)); tuner(b, C, at, back - 1.6, axis, 4.75, 15.5);
  }
  return p => path(p, [-6.6, deck - 1]);
}
function hipshotOnePiece(b, C) {
  const trem = C.bridge.arm, lift = trem ? 1.6 : 0, X = C.X + 8.2, H = C.low - .9 - lift, floor = 2.8, window = -21, back = -37;
  milledBody(b, C, { X, front: 11.5, window, back, floor, H, lift });
  if (trem) {
    const c = X + 5.4, wing = [[X - 1, -18, .5], [X + 5, -15.5, 5], [X + 11, -8, 4], [X + 11, 5, 2], [X + 9.6, 8.5, 1], ...notch(c, 8.5), [X - 1, 8.5, .5]];
    for (const s of [-1, 1]) b.add(C.body, slab(wing.map(([x, y, r]) => [s * x, y, r]), 7.2, { bevel: [.3, 1.5], corner: 1.6, seg: 5 }), C.wide(0, lift));
    posts(b, C, lift + 9.4, [[-c, 8.5], [c, 8.5]]); arm(b, C, X + 5.4, -5, lift + 6.6); sustain(b, C, -7, lift);
  } else for (const x of [6.4 - X, X - 6.4]) b.screw(C.steel, C.at(x, 8.2, floor + .9), 2.1, 'hex', 'button', .9);
  for (const p of C.P) {
    const at = unit(p, lift), top = p.top - lift, low = max(floor + .8, top - 6.4);
    blockSaddle(b, at, C.body, C, p, { top, low, foot: floor }); intonation(b, C, at, -16.4, window, (top + low) / 2 - .4, 0, -2.2);
    b.add(C.steel, rod(3.2, 1.6), at(0, back + .4, 5.4, TAIL)); tuner(b, C, at, back - 1.1, 5.4, 4.75, 16.5);
    if (trem) { b.add(C.body, rod(1.4, 4), at(0, back - 17.4, 5.4, TAIL)); b.screw(C.body, at(0, back - 22.6, 5.4, TAIL), 2.4, 'hex', 'button', 1.2); }
  }
  return p => path(p, [-11, lift + 4.4, .4], [window - 1, lift + 4.8, 1.9]);
}
// Cross-section of a round-topped housing with a slot. W: half width, H: height, g: half slot width
function arch(W, H, g, floor) {
  const R = H * .62, lo = H - R, r = min(.35, g), G = min(g + r, W * .97), a = Math.acos(G / W), zt = lo + R * sin(a), q = [[W, 0, 1, 0]];
  for (const t of steps(0, a, 10)) { const x = cos(t) / W, z = sin(t) / R, l = hypot(x, z); q.push([W * cos(t), lo + R * sin(t), x / l, z / l]); }
  for (const t of steps(UP, PI, 3)) q.push([G + r * cos(t), zt - r + r * sin(t), cos(t), sin(t)]);
  const f = min(floor, zt - r); q.push([G - r, f, -1, 0], [G - r, f, 0, 1]); return [...q, ...q.map(([x, z, i, j]) => [-x, z, -i, j]).reverse()];
}
function egs(b, C) {
  const arc = C.bridge.egs === 2, trem = C.bridge.arm, lift = trem ? 1.2 : 0, X = C.X, W = arc ? 4.9 : 4.45, nose = arc ? 5.1 : 6, tail = arc ? -34 : -36, foot = arc ? 2.4 : 1.2, z0 = lift + foot, axis = 4.9;
  if (trem) {                                                                                   // plate with a wing on each side: post and stop screw (bass), post and arm (treble)
    b.add(C.body, slab([[-X - 16.5, -33, 5], [-X - 6, -34, 4], [-X - 5.6, -23, 1.5], [X + 5.6, -23, 1.5], [X + 6, -34, 4], [X + 20.5, -31, 6], [X + 21, 9, 5], [X + 14, 13, 4], [-X - 9, 13, 4], [-X - 16.5, 9, 5]], foot, { bevel: [.2, .7], corner: .8 }), C.wide(0, lift));
    b.add(C.body, slab([[-X - 15.2, -31.5, 3.5], [-X - 6.8, -32, 2.5], [-X - 6.8, -1.5, 2.5], [-X - 15.2, -1.5, 2.5]], 1.4, { bevel: [0, .6], corner: .7 }), C.wide(0, z0)); b.add(C.body, slab([[X + 7, -32, 2.5], [X + 19, -29.5, 4], [X + 19, 1, 3], [X + 7, 1, 2.5]], 1.4, { bevel: [0, .6], corner: .7 }), C.wide(0, z0));
    b.add(C.bright, slab(slot(7, -X - 11, -11, -X - 11, -5), .9, { bevel: [0, .3], corner: .4 }), C.wide(0, z0 + 1.4)); b.screw(C.bright, C.at(-X - 11, -8, z0 + 3.4), 2.5, 'phillips', 'button', 1.1);
    posts(b, C, z0 + 1.9, [[-X - 11, 5], [X + 12.5, 6.8]]); arm(b, C, X + 13, -6, z0 + 2); sustain(b, C, -7, lift);
  } else if (arc) b.add(C.body, slab([[-X - 15, -29, 4.5], [X + 5.6, -29, 2.5], [X + 5.6, 9.5, 4], [-X - 15, 9.5, 4.5]], foot, { bevel: [.2, .6], corner: .7 }), C.wide());
  else b.add(C.body, slab(rect(10.4, 46, 3, -X - 10.4, -11.8), 3.4, { bevel: [.2, .8], corner: .9 }), place(0, C.P[0].y, 0));
  const edge = y => .4 * (1 - end(-y, -tail - .4, -tail)), w = y => max(.002, W * end(y, nose - (arc ? W : 3.2), nose) - edge(y));
  const ys = arc ? [tail, tail + .05, tail + .15, tail + .4, -27, ...steps(-24.3, -22.8, 8), -20, -17, -14, -11, -8, ...steps(-6.4, -2.4, 12), -1, ...steps(-.2, 3.8, 14), ...steps(3.9, nose, 8)] : [tail, tail + .05, tail + .15, tail + .4, -28, ...steps(-21.6, -19, 10), -17, -14, -11.5, -9, -7.5, ...steps(-6.6, -2, 14), -1, 0, ...steps(.8, 3.4, 12), ...steps(3.5, nose, 8)];
  for (const p of C.P) {
    const at = unit(p, z0), top = p.top - z0, m = max(1.1, p.d / 2 + .2), h = y => (arc ? lerp(9.6, top - .7, ss(-22, -3, y)) : lerp(9.6, top - 1.2, ss(-11, -1, y))) - edge(y) - 1.3 * (1 - end(y, nose - 2.5, nose));
    const g = arc ? y => max(4 * end(abs(y + 1.3), 1.1, 5.1), y < 0 ? max(1.5, m + .15) * end(-y, 22.8, 24.3) : 0) : y => (2.65 - .95 * Math.exp(-(((y + 4.3) / 1.1) ** 2))) * end(y, .8, 3.4) * end(-y, 19, 21.6);
    b.add(C.body, loft(ys, y => arch(w(y), h(y), g(y), 2.2)), at(0, 0, 0)); b.add(cavity(), slab(slot(arc ? 3 : 5.2, 0, -20.6, 0, 0), .15, { bevel: 0 }), at(0, 0, 2.15));
    if (arc) {                                                                                  // turret saddle: string groove opening to the tail, contact ridge in the middle
      const oval = slot(7.6, 0, -2.4, 0, -.2, 14), half = oval.filter(([x, y]) => x > m + max(0, -y) * .28);
      b.add(C.steel, slab(oval, top - 5.7, { bevel: 0 }), at(0, 0, 1.5)); for (const s of [-1, 1]) b.add(C.steel, slab(half.map(([x, y]) => [s * x, y]), 5.3, { bevel: [0, .7], corner: .3 }), at(0, 0, top - 4.2));
      b.add(C.steel, box(2 * m + .8, 2.2, 3.8, .3), at(0, -.3, top - 2.4)); b.add(C.steel, tube([[-m - .3, 0, 0], [m + .3, 0, 0]], .8, 12), at(0, 0, top - .8));
      b.screw(C.body, at(2.7, -9.8, h(-9.8) + .8), 1.8, 'hex', 'cap', .8); b.screw(C.steel, at(-3.1, -8.6, h(-8.6) - .5, { ry: -.6 }), 1.1, 'hex', 'set', .3);
    } else {                                                                                    // grooved roller in a waisted slot, anchor screw behind it
      b.add(C.body, slab(mirrorX([[W + .3, tail + 1, 1], [W + .3, nose - 2.4, 2], [2.6, nose + 1.5, 2]]), foot, { bevel: [.1, .35] }), place(p.x, p.y, 0));
      b.add(C.steel, lathe([[0, -2.5], [1.6, -2.5], [2.45, -1.5], [2.45, -.8], [1.75, 0], [2.45, .8], [2.45, 1.5], [1.6, 2.5], [0, 2.5]], 28, .3), at(0, 0, top - 1.75, { ry: UP })); b.add(C.body, box(4, 2.6, top - 3.4, .3), at(0, 0, (top - 3.4) / 2)); b.screw(C.steel, at(0, -12.6, 5), 1.7, 'hex', 'cap');
    }
    const k = tail - (arc ? 3.3 : .1); b.add(C.body, rod(3.8, tail - k + .4), at(0, tail + .2, axis, TAIL)); b.add(arc ? C.steel : plastic('#e6e5e0', { gloss: .4 }), rod(4.6, .9), at(0, k, axis, TAIL));
    tuner(b, C, at, k - .9, axis, arc ? 4.8 : 4.5, 14.8, { type: 'straight', pitch: arc ? .7 : 1.3, depth: arc ? .18 : .3, ends: .6 });
  }
  return p => path(p, [arc ? -22.4 : -19.6, z0 + 5], [-26, z0 + 4.6]);
}
function vega(b, C) {
  const lift = 1.6, t = 2.8, z = lift + t, X = C.X + 8, c = X + 5.2;
  b.add(C.body, slab(mirrorX([[X, -33.6, 3], [X, -9, 3], [X + 10.5, -5, 4], [X + 10.5, 9.5, 2], ...notch(c, 9.5), [X + 1, 9.5, .5]]), t, { bevel: [.2, .8], corner: .9 }), C.wide(0, lift)); b.add(C.body, slab(rect(2 * X - 1, 10.4, 2.4, 0, -28.4), 8.2, { bevel: [0, 2.2], corner: 2.4, seg: 6 }), C.wide(0, z));
  for (const p of C.P) {
    const at = unit(p), low = p.top - 5.6; blockSaddle(b, at, C.bright, C, p, { w: 9.3, back: -15.4, end: 2.4, slotEnd: -11.6, top: p.top, low, foot: z }); intonation(b, C, at, -15.4, -23.2, p.top - 3.4, 0, -2);
    b.add(C.steel, rod(3.4, 1.3), at(0, -33.5, z + 3.9, TAIL)); tuner(b, C, at, -34.7, z + 3.9, 4.5, 12.5, { type: 'straight', pitch: 1.1, depth: .28 });
  }
  posts(b, C, z + 2.4, [[-c, 9.5], [c, 9.5]]); arm(b, C, X + 5.2, -.5, z - .4); sustain(b, C, -7, lift);
  return p => path(p, [-10, z + 1.6, .4], [-23.6, z + 3, 1.8]);
}

// ---- headed bridges ----
const through = (C, p, y) => C.ferrules.push([p.x, p.y + y]);
function hipshotFixed(b, C) {
  const X = C.X + 10.4, back = -30, floor = 3.2;
  milledBody(b, C, { X, side: [[X, back, 8], [X, -9, 5], [X - 2.3, -4, 5], [X - 2.3, 8.5, 1.4]], front: 8.5, window: back + 3, back, floor, H: 10.3, lip: 5, ramp: 5, t: 3, inner: 5.4 });
  for (const p of C.P) { const at = unit(p); blockSaddle(b, at, C.body, C, p, { w: 10.1, back: -18, end: 4.7, slotEnd: -12.6, top: p.top, low: p.top - 6.4, foot: floor }); intonation(b, C, at, -18, back + 3, 6.5, 3); b.add(cavity(), disc(1.9), at(0, -10.6, floor + .03)); through(C, p, -10.6); }
  for (const s of [-1, 1]) b.screw(C.steel, C.at(s * (C.P[1].x + C.P[2].x) / 2, -22.6, floor + .15), 2.6, 'phillips', 'csk', .15);
  return p => path(p, [-10, floor + 1], [-10.4, floor - 2]);
}
function hipshotSoloHeaded(b, C) {
  for (const p of C.P) {
    const at = unit(p), w = 5.05;
    b.add(C.body, slab(mirrorX([[w, -32, 1], [w, 9.6, 2], [4.2, 12.4, 2], [2.4, 14.2, 2], [.01, 14.8]]), 3, { bevel: [.2, .6] }), at(0, 0, 0)); b.screw(C.steel, at(0, 9.4, 3.15), 2.8, 'phillips', 'csk', .15);
    b.add(C.body, slab([[4.9, 0], [4.9, 6], ...steps(.2, PI - .2, 14).map(a => [4.9 * cos(a), 6 + 4.9 * sin(a)]), [-4.9, 6], [-4.9, 0]], 3, { bevel: .5, corner: .5 }), at(0, -29, 0, TAIL));
    blockSaddle(b, at, C.body, C, p, { w: 9.8, back: -17.2, end: .7, top: p.top, low: p.top - 6.6, foot: 3 }); intonation(b, C, at, -17.2, -29, 6.4, 3); b.add(cavity(), disc(1.9), at(0, -10.4, 3.03)); through(C, p, -10.4);
  }
  return p => path(p, [-9.8, 4], [-10.2, 1]);
}
function twoPost(b, C) {
  const hip = C.s.bridge.startsWith('hipshot'), lift = 2.2, z = lift + 2.8, X = C.X + 6.2, back = -27, c = X - 2.6;
  b.add(C.bright, slab([[-X, back, 2], [X, back, 2], [X + .6, -13, 2], [X + 11, -12, 5.5], [X + 11, 1, 5.5], [X + 1.6, 3.5, 2], [X + 1.4, 8.6, .8], ...notch(c, 8.6), [c - 4, 8.6, .4], [4 - c, 8.6, .4], ...notch(-c, 8.6), [-X - 1.4, 8.6, .8], [-X - 1.4, 3.5, 2]], 2.8, { bevel: [.2, .6], corner: .7 }), C.wide(0, lift));
  if (hip) for (const s of [-1, 1]) b.add(C.bright, slab(rect(2, 22, .8, s * (X - 1), -15.6), 6, { bevel: [0, .7], corner: .8 }), C.wide(0, z));
  b.add(C.bright, slab(rect(2 * X, 2.6, .8, 0, back + 1.3), hip ? 6.4 : 7.4, { bevel: [0, .8], corner: .9 }), C.wide(0, z));
  for (const p of C.P) { const at = unit(p); blockSaddle(b, at, C.bright, C, p, { w: 10, back: -16, end: hip ? 4.6 : .7, slotEnd: hip ? -11 : -12.4, top: p.top, low: p.top - 5.6, foot: z }); intonation(b, C, at, -16, back + 2.6, z + 3.4, 2.6); }
  posts(b, C, z + 2.4, [[-c, 8.6], [c, 8.6]]); arm(b, C, X + 5.6, -5.5, z); sustain(b, C, -8, lift);
  return p => path(p, [-9, z + 1], [-9.4, z - 2]);
}
function floyd(b, C) {
  const lift = 2.2, z = lift + 2.8, X = C.X + 6, c = X + 5.5;
  b.add(C.body, slab([[-X, -25, 3], [X, -25, 3], [X + 3, -14, 3], [X + 13, -12, 5], [X + 13, 1, 4], [X + 9.4, 4, 2], [X + 9.4, 8.4, .8], ...notch(c, 8.4), [X, 8.4, .5], [-X, 8.4, .5], ...notch(-c, 8.4), [-X - 9.4, 8.4, .8], [-X - 9.4, 0, 4], [-X - 3, -12, 5]], 2.8, { bevel: [.2, .7], corner: .8 }), C.wide(0, lift));
  b.add(C.body, profile([[-21, z - 1], [-23.4, 13, 3], [-30.6, 17.6, 1], [-32.4, 15.4, 1], [-26.6, 11.4, 3], [-25, z - 1]], 2 * X, { bevel: .5, corner: .6 }), C.wide());
  for (const p of C.P) {
    const at = unit(p), t = p.top;
    b.add(C.bright, profile([[2.9, z + .3, .4], [2.9, t - 2.4, 1.6], [.5, t, .9], [-.5, t, .9], [-5.4, t - 2.6, .6], [-5.4, t - 6, .3], [-13.4, t - 6, .3], [-13.4, t - 3.4, .8], [-19.6, t - 4.6, 1.4], [-19.6, z + .3, .4]].reverse(), 10.1, { bevel: .35, corner: .35 }), at(0, 0, 0));
    for (const s of [-1, 1]) b.add(C.bright, profile([[-13.6, t - 6.4], [-5.2, t - 6.4], [-5.2, t - 2.9, .5], [-13.6, t - 3.6, .5]], 1.9, { bevel: .2 }), at(s * 4.05, 0, 0));
    b.add(C.steel, box(5.8, 4.2, 4.2, .4), at(0, -8, t - 4)); b.add(C.steel, box(5.8, 3.2, 4.2, .4), at(0, -11.8, t - 4.2));
    b.screw(C.steel, at(0, 1.7, t - 1.1, { rx: -.75 }), 1.4, 'hex', 'button', .7);                 // intonation screw at the nose
    b.add(C.steel, rod(1.9, 15), at(0, -19.5, z + 3, TAIL)); b.screw(C.bright, at(0, -36.4, z + 3, TAIL), 3, 'hex', 'cap');
    b.add(C.steel, rod(1.7, 9), at(0, -24.6, 9.6, { rx: .5 })); b.add(C.bright, knurled(4.3, 7.4, { pitch: .9, depth: .25 }), at(0, -28.2, 17.2, { rx: .5 }));
  }
  posts(b, C, z + 2.4, [[-c, 8.4], [c, 8.4]]); arm(b, C, X + 7.4, -5.5, z); sustain(b, C, -7, lift);
  return p => path(p, [-7.4, p.top - 3.6]);
}
function evertune(b, C) {
  const X = C.X + 9.5, back = -46, cover = C.s.hw === 'gold' ? metal('black') : C.body;
  b.add(cover, profile([[6, 0], [6, 4.2, 1.2], [-18.6, 4.2, .4], [-20.2, 11, 1.4], [back + 4, 11, 4], [back, 7, 2], [back, 0]].reverse(), 2 * X, { bevel: .9, corner: .5 }), C.wide());
  for (const s of [-1, 1]) b.add(cover, profile([[6, 4], [6, 6.6, 1.5], [-16, 11, 6], [-21, 11, .5], [-21, 4]].reverse(), 2.6, { bevel: .5 }), new THREE.Matrix4().multiplyMatrices(C.wide(), place(s * (X - 1.3), 0, 0)));
  for (const p of C.P) { const at = unit(p); blockSaddle(b, at, C.bright, C, p, { w: 8.6, back: -17.6, end: 3.4, slotEnd: -12.8, top: p.top, low: p.top - 6, foot: 4.2 }); b.screw(C.steel, at(0, -25.4, 11.5), 2, 'hex', 'set', .5); b.screw(cover, at(0, -39.4, 11.35), 1.5, 'hex', 'set', .35); }
  for (const s of [-1, 1]) for (const y of [-24.6, -39.6]) b.screw(cover, C.at(s * (X - 3.6), y, 11.4), 1.6, 'phillips', 'button', .4);
  return p => path(p, [-8, 5.4], [-15, 5]);
}
function tuneOMatic(b, C) {
  const X = C.X + 10.6, H = 8.4, z = C.low - 1.5 - H, stop = C.bridge.tom === 2, tailY = x => max(...C.L.outline.filter(q => abs(q[0] - x) < 4 && q[1] < 0).map(q => q[1]));
  b.add(C.bright, slab(rect(2 * X + 11, 11.4, 5.6), H, { bevel: [.5, 1], corner: 1.1, seg: 4 }), C.wide(0, z));
  for (const s of [-1, 1]) {
    b.screw(C.bright, C.at(s * X, 0, z + H + .5), 3.6, 'slot', 'cap', .5); b.add(C.bright, knurled(8.4, 2.8, { type: 'straight', pitch: .9, depth: .3, ends: .5 }), C.at(s * X, 0, z - 3)); b.add(C.bright, lathe([[3.7, -2], [3.7, z]], 28), C.at(s * X, 0, 0)); b.add(C.bright, lathe([[0, 0], [6, 0], [6, .8], [3.7, 1.1]], 32), C.at(s * X, 0, 0));
    if (stop) { b.screw(C.bright, C.at(s * (X + 4.4), -21, 13.4), 5, 'slot', 'cap', .8); b.add(C.bright, lathe([[0, 0], [6.4, 0], [6.4, 1], [4, 1.4], [4, 6]], 32), C.at(s * (X + 4.4), -21, 0)); }
  }
  if (stop) b.add(C.bright, slab(rect(2 * X + 18, 13, 6.2, 0, -21), 9.4, { bevel: [2.6, 3.4], corner: 3.6, seg: 6 }), C.wide(0, 3.2));
  const holes = C.P.map(p => max(p.y - 17, tailY(p.x) + 6) - p.y);
  C.P.forEach((p, i) => {
    const at = unit(p), t = p.top, g = max(.9, p.d / 2 + .1);
    b.add(C.bright, profile([[-4.2, z + 3, .3], [4.2, z + 3, .3], [4.2, t - 2.6, .4], [.5, t + .5, .4], [-.5, t + .5, .4], [-4.2, t - 2.6, .4]], 7.4, { bevel: .3 }), at(0, 0, 0)); b.add(cavity(), box(g * 2, 1.6, .5, .1), at(0, 0, t + .32)); b.screw(C.steel, at(0, 6.7, z + 5, NOSE), 1.7, 'slot', 'button', .9);
    if (stop) b.add(cavity(), disc(2), at(0, -14.4, 7.6, NOSE)); else { b.add(C.bright, lathe([[3.6, 0], [3.6, .7], [2.9, 1], [1.7, 1], [1.7, -1]], 28), at(0, holes[i], 0)); b.add(cavity(), disc(1.7), at(0, holes[i], .2)); through(C, p, holes[i]); }
  });
  return p => stop ? path(p, [-14, 7.6], [-18, 7.6]) : path(p, [holes[C.P.indexOf(p)], 1.4], [holes[C.P.indexOf(p)] - .2, -2]);
}
const BUILD = {
  'hipshot-solo-headless-individual-bridges': hipshotSolo, 'hipshot-headless-fixed-one-piece': hipshotOnePiece, 'hipshot-headless-tremolo': hipshotOnePiece, 'egs-rev7-style-individual': egs, 'egs-arc-style-individual': egs, 'egs-arc-tilt-style-tremolo': egs, 'vega-vt1-ultra-trem-headless': vega,
  'hipshot-fixed-bridge': hipshotFixed, 'hipshot-solo-single-string-headed': hipshotSoloHeaded, 'hipshot-kiesel-tremolo': twoPost, 'gotoh-510-tremolo': twoPost, 'original-floyd-rose-tremolo': floyd, evertune, 'tune-o-matic-string-thru': tuneOMatic, 'tune-o-matic-stop-tailpiece': tuneOMatic,
};

// ---- headpieces and tuners. Both return the string path up to the nut, for string t ----
function headpiece(b, s, L) {
  const half = L.nut.half - .3, k = (L.nut.treble - L.nut.bass) / (2 * L.nut.half), Y0 = (L.nut.treble + L.nut.bass) / 2, z0 = 3, mat = metal(s.hw, finish(s.hw)), steel = metal('steel', 'polished'), xs = L.strings.map(t => t.nut[0]), zs = max(...L.strings.map(t => t.nut[2])), from = 9;
  const at = (x, y, z, o) => place(x, Y0 + k * x + y, z, o), wide = z => { const m = new THREE.Matrix4().makeTranslation(0, Y0, z); m.elements[1] = k; return m; }, bar = (x0, x1, y0, y1, r = .4) => [[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]];
  let to = from + 15;
  if (s.hpiece === 'hipshot-headpiece') {                                                       // strings run in open grooves under one clamping screw each
    const top = zs + 1.4, d = 2.8, cut = [-half, ...L.strings.flatMap((t, i) => { const g = max(.9, t.d / 2 + .25); return [xs[i] - g, xs[i] + g]; }), half];
    b.add(mat, slab(bar(-half, half, from, to, 1), top - d - z0, { bevel: 0 }), wide(z0)); b.add(mat, slab(bar(-half, half, to - 1.6, to), d, { bevel: [0, .35] }), wide(top - d));
    for (let i = 0; i < cut.length; i += 2) b.add(mat, slab(bar(cut[i], cut[i + 1], from, to - 1.5), d, { bevel: [0, .35] }), wide(top - d));
    for (const x of xs) b.screw(steel, at(x, to - 4.8, top + .9), 2.7, 'hex', 'set', .9);
  } else if (s.hpiece === 'egs-style-string-locks') {                                           // two staggered rows of set screws, castellated far edge
    to = from + 18; const top = zs + 3, far = i => i % 2 === 0, w = [-half, ...xs, half];
    b.add(mat, slab(bar(-half, half, from, to - 2, 1.6), top - z0, { bevel: [.2, .8], corner: .9 }), wide(z0));
    for (let i = 0; i <= xs.length; i++) { const a = w[i] + (i ? 1.5 : 0), c = w[i + 1] - (i < xs.length ? 1.5 : 0); if (c - a > .8) b.add(mat, slab(bar(a, c, to - 3, to, .5), top - z0 - 1, { bevel: [.2, .4], corner: .45 }), wide(z0)); }
    xs.forEach((x, i) => { b.screw(steel, at(x, far(i) ? from + 11.4 : from + 4.4, top + .9), 3.1, 'hex', 'set', .9); if (i) { const m = (x + xs[i - 1]) / 2, e = far(i) ? 1.9 : -1.9; b.add(cavity(), slab([[m - e - .2, from + 1], [m - e + .2, from + 1], [m + e + .2, to - 3.2], [m + e - .2, to - 3.2]], .06, { bevel: 0, corner: 0 }), wide(top)); } });
  } else for (const x of xs) { const w = 3.2, top = zs + 2.4; b.add(mat, slab(mirrorX([[w, 0, .6], [w, 12.6, 1.4], [1.8, 15, 1.4]]), top - z0, { bevel: [.2, .6], corner: .65 }), at(x, from, z0)); b.screw(steel, at(x, from + 9.8, top + .8), 2.4, 'hex', 'set', .8); }
  if (s.hpiece !== 'hipshot-headpiece') for (const t of L.strings) b.add(cavity(), disc(t.d / 2 + .5), at(t.nut[0], from - .04, t.nut[2] - .3, TAIL));
  return t => { const [x, y, z] = t.nut; return [[x, Y0 + k * x + to + 1.6 + t.i % 3 * .25, z - .5], [x, Y0 + k * x + from, z - .3]]; };
}
function tuners(b, s, L) {
  const M = headMatrix(L), inv = M.clone().invert(), z0 = L.head.faceZ, back = z0 - L.head.thickness, lock = s.tuners === 'locking', mat = metal(s.hw, finish(s.hw)), steel = metal('steel', 'polished');
  const button = { 'white-pearloid': plastic('#ebe7dc', { gloss: .8, coat: .6 }), 'black-synthetic': plastic('#131315', { gloss: .75 }) }[s.buttons] || metal(s.hw, 'polished');
  for (const q of L.head.posts) {
    const k = q.side < 0 ? -1 : 1, turned = M.clone().multiply(place(q.x, q.Y, 0, { rz: q.angle })), at = (x, y, z, o) => turned.clone().multiply(place(x, y, z, o));
    b.add(mat, lathe([[0, 0], [6.8, 0], [6.8, .9], [0, .9]], 40), at(0, 0, z0)); b.add(mat, slab(circle(5.7, 0, 0, 6), 2.6, { bevel: [0, .7], corner: .6 }), at(0, 0, z0 + .9));
    b.add(mat, lathe([[3, 0], [3, 4], [2.5, 5.2], [2.5, 8.6], [3, 9.8], [3, 11.6], [2.2, 12.2], [0, 12.2]], 32, .3), at(0, 0, z0 + 3));
    b.add(mat, slab(rect(14.4, 18.6, 5, k * 1.4, 0), 9, { bevel: [1.7, .2], corner: 1.8, seg: 5 }), at(0, 0, back - 9));
    if (lock) b.add(mat, knurled(6, 4.4, { type: 'straight', pitch: 1.1, depth: .25, ends: .7 }), at(0, 0, back - 13.2)); else b.screw(steel, at(k * 1.4, 0, back - 9.5, { rx: PI }), 1.8, 'phillips', 'button', .5);
    b.add(mat, lathe([[0, 0], [3.6, 0], [3.6, 2], [2.3, 2.8], [2.3, 9]], 28), at(k * 8, 0, back - 4.8, { ry: k * UP })); b.add(button, slab(rect(10.6, 17.4, 5, k * 20.6, 0), 6.8, { bevel: 2.4, corner: 4.6, seg: 6 }), at(0, 0, back - 8.2));
  }
  return t => {
    const q = L.head.posts[t.i], k = q.side < 0 ? -1 : 1, N = new THREE.Vector3(...t.nut).applyMatrix4(inv), R = 2.5 + t.d / 2, dx = q.x - N.x, dy = q.Y - N.y, a0 = Math.atan2(dy, dx) + k * (Math.asin(R / hypot(dx, dy)) + UP), turns = lock ? .75 : 2.3;
    const wrap = steps(0, turns * 2 * PI, Math.ceil(turns * 18)).map(a => [q.x + R * cos(a0 - k * a), q.Y + R * sin(a0 - k * a), z0 + 10.6 - a / (2 * PI) * t.d * 1.06]);
    return [[q.x, q.Y, wrap.at(-1)[2]], ...wrap.reverse()].map(p => new THREE.Vector3(...p).applyMatrix4(M).toArray());
  };
}

// ---- body hardware ----
// Frame on the back of the body at (x, Y), +Z out of the wood
function onBack(surf, x, Y) { const e = .5, z = surf.back(x, Y), fx = (surf.back(x + e, Y) - z) / e, n = new THREE.Vector3(fx, (surf.back(x, Y + e) - z) / e, -1).normalize(), u = new THREE.Vector3(1, 0, fx).normalize(); return new THREE.Matrix4().makeBasis(u, n.clone().cross(u), n).setPosition(x, Y, z); }
const BOLT = 7.8;      // radius of the recess
function neckBolts(b, C) {
  for (const [x, Y] of C.L.bolts) {
    const m = onBack(C.surf, x, Y);
    b.add(C.body, lathe([[BOLT + .1, -3], [BOLT + .1, -.9], [BOLT - .5, -.45], [6.1, -1.7], [5.5, -2.4], [0, -2.4]], 48), m); b.screw(metal(C.s.hw, 'satin'), m.clone().multiply(place(0, 0, .1, { rz: x * 7 })), 5.2, 'phillips', 'button', 2);
  }
}
function strapButtons(b, C) {
  const lock = C.s.strap !== 'standard';
  for (const q of C.L.strapButtons) {
    const x = -sin(q.angle), y = cos(q.angle), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(y, -x, 0), new THREE.Vector3(x, y, 0)).setPosition(q.x - x * .8, q.Y - y * .8, -21);
    b.add(plastic('#17171a', { gloss: .05 }), lathe([[0, 0], [7.2, 0], [7.2, 2], [0, 2]], 36, .5), m);
    b.add(C.bright, lathe(lock ? [[5.4, 2], [5.4, 3], [4.4, 4, .8], [4.4, 8, 1], [7, 9.6, .5], [7, 11.8, .6], [4.2, 12, .4], [4.2, 5], [0, 5]] : [[5.8, 2], [5.8, 3], [3.8, 4.8, 1.5], [3.8, 8.6, 1.5], [7, 10.6, .8], [7, 12, .8], [5.6, 13, 1], [0, 13]], 40), m);
    b.screw(C.steel, m.clone().multiply(place(0, 0, lock ? 6.6 : 14.2)), lock ? 3 : 3.4, 'phillips', 'button', 1.2);
  }
}

export function build(s, L, surf) {
  const b = batch(), C = context(s, L, surf), after = BUILD[s.bridge](b, C), before = (L.head.headless ? headpiece : tuners)(b, s, L);
  for (const [x, y] of C.ferrules) { const m = onBack(surf, x, y); b.add(C.bright, lathe([[4.1, -1], [4.1, .4], [3.3, .8], [1.8, .8], [1.8, -.6]], 28), m); b.add(cavity(), disc(1.8), m.clone().multiply(place(0, 0, -.3))); }
  if (L.bridge.arm) tremBack(b, C);
  neckBolts(b, C);
  strapButtons(b, C);
  const strings = batch(); for (const t of L.strings) addString(strings, t, [...before(t), t.nut, ...after(C.P[t.i])]);
  const g = strings.into(new THREE.Group()); g.children.forEach(m => { m.userData.noAO = true; });
  return b.into(g);
}
// Rear spring cavity (or just the recess of its cover) and the opening for the sustain block under the bridge plate
export function routes(s, L) {
  const { back } = bodySurface(s, L), bolts = L.bolts.map(([x, Y]) => ({ side: 'back', outline: circle(BOLT, x, Y, 40), depth: L.BODY_T + back(x, Y) + 3 }));
  if (!L.bridge.arm) return bolts;
  const [a, z] = [L.bridge.saddles[0], L.bridge.saddles.at(-1)], X = z[0], fan = (z[1] - a[1]) / (2 * X);
  return [...bolts, { side: 'back', outline: rect(2 * COVER.half(X), COVER.h, 4, 0, COVER.y), depth: s.tremCover === 'none' ? 26 : 2.2 }, { side: 'top', outline: rect(2 * X + 9, 13, 2, 0, -7).map(([x, y]) => [x, y + fan * x]), depth: 15 }];
}
