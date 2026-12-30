// Neck: shaft, fretboard, frets, inlays, nut and the headless tip.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { opt } from './data.js';
import { fillet } from './head.js';
import { woodMaterial } from './woods.js';
import { paintMaterial } from './finish.js';
import { wornPart } from './relic.js';
import { metal, plastic, cavity } from './materials.js';
import { bake } from './bake.js';
import { mesh, screw, refine, drill } from './parts.js';
export const deps = ['shape', 'strings', 'scaleType', 'multi', 'fixed', 'joint', 'neck', 'profile', 'neckFin', 'tip', 'hpiece', 'overlay', 'headFin', 'truss', 'topType', 'top', 'body', 'board', 'treat', 'frets', 'radius', 'bridge', 'inlay', 'inlayMat', 'side', 'boardBind', 'scallop', 'nut',
  'finish', 'trans', 'burst', 'solid', 'metal', 'sparkle', 'special', 'customColor', 'customKind', 'crack', 'under', 'coat', 'relic'];   // the last ones for painted necks and heads

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const range = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), mix = (p, q, t) => p.map((v, i) => lerp(v, q[i], t));
const JOINT = 4;                                                           // z of the glue joint between fretboard and neck

// ---- surfaces ----
function geometry(pos, nor, idx) {
  const g = new THREE.BufferGeometry(), uv = new Float32Array(pos.length / 3 * 2), turned = v => smooth(.55, .95, Math.abs(v)); for (let i = 0; i < uv.length / 2; i++) { const [x, y, z] = pos.slice(i * 3, i * 3 + 3), nx = nor[i * 3] || 0, ny = nor[i * 3 + 1] || 0; uv[i * 2] = x + Math.sign(nx) * turned(nx) * (JOINT - z); uv[i * 2 + 1] = y - 12 * turned(ny) * (JOINT - z); }      // the sides unfold, so their grain runs lengthwise; the ends show short end grain
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// Smooth surface through rows of points [x, y, z] or [x, y, z, nx, ny, nz]; missing normals come from the neighbours. Faces row direction x column direction, or the other way when flipped.
function sheet(rows, flip) {
  const nv = rows.length, nu = rows[0].length, pos = [], nor = [], idx = [], f = flip ? -1 : 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const p = rows[j][i]; pos.push(p[0], p[1], p[2]);
    if (p.length > 3) nor.push(p[3], p[4], p[5]);
    else {
      const a = rows[j][Math.min(i + 1, nu - 1)], b = rows[j][Math.max(i - 1, 0)], c = rows[Math.min(j + 1, nv - 1)][i], d = rows[Math.max(j - 1, 0)][i], ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = f / (Math.hypot(x, y, z) || 1); nor.push(x * l, y * l, z * l);
    }
    if (i < nu - 1 && j < nv - 1) { const k = j * nu + i; flip ? idx.push(k, k + nu, k + 1, k + 1, k + nu, k + nu + 1) : idx.push(k, k + 1, k + nu, k + 1, k + nu + 1, k + nu); }
  }
  return geometry(pos, nor, idx);
}
// Flat polygon through 3D points with normal n
function cap(points, n) {
  const [i, j] = Math.abs(n[2]) > .7 ? [0, 1] : Math.abs(n[0]) > .7 ? [1, 2] : [0, 2], tri = THREE.ShapeUtils.triangulateShape(points.map(p => new THREE.Vector2(p[i], p[j])), []), idx = [];
  for (const [a, b, c] of tri) {
    const [p, q, r] = [points[a], points[b], points[c]], u = q.map((v, i) => v - p[i]), v = r.map((v, i) => v - p[i]), d = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
    d > 0 ? idx.push(a, b, c) : idx.push(a, c, b);
  }
  return geometry(points.flatMap(p => p.slice(0, 3)), points.flatMap(() => n), idx);
}

// ---- shaft and head ----
const WALL = 5, ARC = 9, FLAT = 60;
// Exponents of a superellipse, next to the crest and on the far side of it: the higher, the flatter the back and the fuller the shoulder
const ROUND = { 'rounded-c': [2.25, 2.25], 'rounded-d': [3.4, 3.4], 'asymmetric-c': [2.6, 1.6] };
// Cross-section from the bass edge round the back to the treble edge: [x, depth below the joint]. k: 0 at the nut .. 1 at the body
// sq: 0 for the playing profile .. 1 for the square heel; the facets slide out to the corners
// EndurNeck, asymmetric C and asymmetric V share one slope: the crest m runs from the bass side at the nut to the treble side at the body. The shapes differ: a flat for the thumb, its far edge a little lower; a round belly; a ridge
export function profile(kind, hw, D, k, sq = 0) {
  const round = ROUND[kind], v = kind === 'asymmetric-v', m = kind.startsWith('rounded') ? 0 : hw * lerp(-.24, .2, k), o = 1 - sq, pins = f => [lerp(m - f * hw, 2 - hw, sq), lerp(m + f * hw, hw - 2, sq)];
  if (round) {
    const c = [lerp(...round, k), lerp(round[1], round[0], k)].map(p => lerp(2 / p, .12, sq)), x = m * o;
    return { flat: pins(m ? .5 : .66), p: range(100, 0, Math.PI).map(a => { const q = Math.cos(a), far = +(q < 0); return [x + (far ? hw - x : -hw - x) * Math.abs(q) ** c[far], D * Math.abs(Math.sin(a)) ** c[far]]; }) };
  }
  const at = pins(v ? .1 : .36), c = lerp(2.8, D - 2, sq), r = lerp(v ? 5 : 3, 1.5, sq), R = lerp(v ? 8 : 3.6, 1.5, sq), z = v ? [k - 1, k - 1] : [1.1 * k, 1.1 * (1 - k)];
  return { flat: v ? pins(.5) : at, p: fillet([[-hw, 0, 0], [-hw, c, r], [at[0], D - o * z[0], R], [at[1], D - o * z[1], R], [hw, c, r], [hw, 0, 0]], 4) };
}
// Picture of a profile for the option panel: cut across at the nut, with a dashed line where it differs at the body
export function sectionSwatch({ id }) {
  const c = Object.assign(document.createElement('canvas'), { width: 168, height: 112 }), g = c.getContext('2d'), w = 25, line = k => { g.beginPath(); for (const [x, d] of profile(id, w, 16, k).p) g.lineTo(x, d); }; g.translate(84, 42); g.scale(2.9, 2.9);
  g.fillStyle = '#dcb67f'; line(0); g.fill(); if (!id.startsWith('rounded')) { g.lineWidth = .7; g.setLineDash([2, 1.6]); g.strokeStyle = '#a0a2a8'; line(1); g.stroke(); }
  g.fillStyle = '#6b4632'; g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w, -5); g.quadraticCurveTo(0, -7.6, w, -5); g.lineTo(w, 0); g.fill(); return c;
}
const lengths = p => p.reduce((a, q, i) => (a.push(i ? a[i - 1] + Math.hypot(...q.slice(0, 3).map((v, k) => v - p[i - 1][k])) : 0), a), []);
// Points of a profile that go with the points of the section of the head: corner to corner, evenly in between. l: lengths along that section
function resample({ p, flat }, l) {
  const own = lengths(p), total = own.at(-1), at = x => { const i = Math.max(1, p.findIndex(q => q[0] >= x)); return lerp(own[i - 1], own[i], clamp((x - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1), 0, 1)); }, c = WALL + (ARC + 1 >> 1), a = l[c], b = l.at(-1 - c), A = at(flat[0]), B = at(flat[1]);
  let i = 0; return l.map(v => { const t = v <= a ? v / a * A : v <= b ? A + (v - a) / (b - a) * (B - A) : B + (v - b) / (l.at(-1) - b) * (total - B); while (i < p.length - 2 && own[i + 1] < t) i++; return mix(p[i], p[i + 1], clamp((t - own[i]) / (own[i + 1] - own[i] || 1), 0, 1)); });
}
// Side of a flat plate at outline point p: from the top edge down the wall and round the back edge, with normals
const side = (p, n, zt, zb, r) => [...range(WALL - 1, 0, (WALL - 1) / WALL).map(t => [p[0], p[1], lerp(zt, zb + r, t), n[0], n[1], 0]),
  ...range(ARC, 0, Math.PI / 2).map(a => { const c = Math.cos(a), o = r * (1 - c); return [p[0] - n[0] * o, p[1] - n[1] * o, zb + r - r * Math.sin(a), n[0] * c, n[1] * c, -Math.sin(a)]; })];
function plateSection(e, zb, r) {
  const b = side(e.B, e.nB, e.zB, zb, r), t = side(e.T, e.nT, e.zT, zb, r).reverse(), p = b.at(-1), q = t[0];
  return [...b, ...range(FLAT, 0, 1).slice(1, -1).map(k => [...mix(p.slice(0, 3), q.slice(0, 3), k), 0, 0, -1]), ...t];
}

const ROD = 4.1, rodZ = ({ head }) => head.style === 'short' ? head.face - .6 : -3.8;      // access hole in the head, as on the real one: radius, and height of its middle. The LowPro has a notch for it in its foot
const tipY = (L, x) => Math.max(...L.head.outline.slice(1).map((q, i) => { const p = L.head.outline[i]; return (p[0] - x) * (q[0] - x) <= 0 ? lerp(p[1], q[1], (x - p[0]) / (q[0] - p[0] || 1)) : -Infinity; }));      // where the head ends at x
const LID = .5;                                                            // edge radius of the bare wood on top of the wave
// Flat plate from z0 to z1 with softened upper edges. line: [{ p, n: outward normal, r: largest radius }]
const lid = (line, z0, z1, R) => {
  const rows = line.map(({ p, n, r: most = R }) => { const r = Math.min(R, most); return [[p[0], p[1], z0, n[0], n[1], 0], ...range(6, 0, Math.PI / 2).map(k => { const c = Math.cos(k), o = r * (1 - c); return [p[0] - n[0] * o, p[1] - n[1] * o, z1 - r + r * Math.sin(k), n[0] * c, n[1] * c, Math.sin(k)]; })]; });
  return mergeGeometries([sheet(rows), cap(rows.map(r => r.at(-1).slice(0, 3)), [0, 0, 1])]);
};
function shaftAndHead(s, L, surf) {
  const { nut, head } = L, w = nut.half, out = head.outline, slope = head.k, wave = head.style === 'wave', ky = head.style === 'kyber', short = head.style === 'short', o = ky || short ? head.base - nut.Y : 0, joinY = wave ? head.join : short ? head.length : 7.5 + o, startY = wave || short ? Infinity : ky ? o - 5 : 0;      // startY: where the outline of the head begins
  // outline with outward normals, local height above the nut and an edge radius that never exceeds the corner radius
  const zb = wave ? -14.8 : -11.5, R = wave ? 1.2 : 2.8, pts = out.map((p, i) => {
    const a = out[Math.max(i - 1, 0)], b = out[Math.min(i + 1, out.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]), (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1]));
    const y = p[1] - nut.Y - slope * p[0]; return { p, n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], y, r: Math.min(R, turn < 0 ? .85 * l / 2 / -turn : R) };
  });
  for (const o of [pts, [...pts].reverse()]) o.forEach((q, i) => { const a = o[i - 1]; if (a) q.r = Math.min(q.r, a.r + .4 * Math.hypot(q.p[0] - a.p[0], q.p[1] - a.p[1])); });
  // top of the walls: the wave is flat on top, with a slab of other wood on it. The Mini Kyber has 1 mm of veneer from the headpiece on
  const TOP = JOINT, wallTop = q => wave ? TOP - (q.y < joinY - .01 ? 0 : LID) : ky && q.y >= o ? head.face - 1 : JOINT;
  // body edge where the neck enters it
  const inBody = L.outline.filter(p => Math.abs(p[0]) < L.halfAt(230) + 1 && p[1] > L.end), Yb = Math.max(...inBody.map(p => p[1])), through = s.joint === 'neck-through';
  const yEnd = L.endAt(0) - nut.Y, yb = Yb - nut.Y, endSlope = L.endAt(1) - L.endAt(0), D12 = nut.Y - L.fretAt(12, 0);
  // neck-through: the neck wood follows the carved heel up to a paint line between the two cutaways, where the body gets wider than the neck
  const half = L.halfAt(230), wider = sg => 1 + Math.max(...L.outline.filter(p => p[1] > 190 && sg * p[0] > L.halfAt(p[1]) - .3 && sg * p[0] < half + 3).map(p => p[1])), lineB = through && wider(-1), lineT = through && wider(1), line = (lineB + lineT) / 2 - nut.Y;
  const heel = through ? { a: yb + 78, b: yb + 3, z: -12, r: 8 } : { a: yb + 18, b: yb - 2, z: -16, c: yb - 6, d: yb - 72 };          // measured: the back flares just before the body, the facets fade out beside it
  const edge = (y, sgn) => {                                               // outline point at local height y
    const Y0 = nut.Y + y, k = y > startY ? slope : slope * smooth(-120, -25, y) + endSlope * smooth(yEnd + 60, yEnd + 4, y) + (through ? (lineT - lineB) / 2 / half * smooth(line + 75, line + 2, y) * smooth(line - 60, line - 1, y) : 0); let Y = Y0 + k * sgn * w; Y = Y0 + k * sgn * L.halfAt(Y); const h = L.halfAt(Math.min(Y, sgn < 0 ? nut.bass : nut.treble));
    if (y <= startY) return { p: [sgn * h, Y], n: [sgn, 0], y };
    const o = sgn < 0 ? pts : [...pts].reverse(), i = Math.max(1, o.findIndex(q => q.y >= y)), a = o[i - 1], b = o[i], t = clamp((y - a.y) / (b.y - a.y || 1), 0, 1), f = smooth(startY, startY + 4, y), n = mix(a.n, b.n, t), l = Math.hypot(...n), p = mix(a.p, b.p, t);
    return { p: [lerp(sgn * h, p[0], f), p[1]], n: n.map(v => v / l), y, i, r: lerp(a.r, b.r, t) };
  };
  const ys = [yEnd, yEnd + 1.5, ...range(Math.max(2, Math.round(((through ? line - .2 : heel.d) - yEnd) / 9)), yEnd + 6, through ? line - .2 : heel.d).slice(0, through ? undefined : -1), ...(through ? [line] : []), ...range(44, through ? line + .1 : heel.d, heel.a).slice(0, -1), ...range(34, heel.a, -34).slice(0, -1), ...(ky || short ? [...range(30, -34, o - .01), ...range(9, o + .01, joinY - (short ? .6 : 0)), ...(short ? range(5, 0, Math.PI / 2).slice(1).map(a => joinY - .6 * (1 - Math.sin(a))) : [])] : wave ? [...range(8, -34, joinY - 19).slice(0, -1), ...range(28, joinY - 19, joinY - 3.2).slice(0, -1), ...range(12, 0, Math.PI / 2).map(a => joinY - 3.2 * Math.cos(a))] : range(38, -34, joinY))];
  // The wave starts with a crease that leans back. Below it a round cutter has scooped out the shaft: the flat of its back widens in two arcs to the corners of the head
  const LEAN = 2.4, start = i => ({ p: pts.at(i).p, n: [i ? 1 : -1, 0], y: joinY, i: 1, r: R }), lean = p => [p[0], p[1] + LEAN * clamp((TOP - p[2]) / (TOP - zb), 0, 1), ...p.slice(2)];
  let fr, crease; const last = wave ? { b: start(0), t: start(-1) } : { b: edge(joinY, -1), t: edge(joinY, 1) }, topAt = wallTop;
  const section = (b, t, z, r) => plateSection({ B: b.p, T: t.p, nB: b.n, nT: t.n, zB: topAt(b), zT: topAt(t) }, z, r);
  { const c = section(last.b, last.t, zb, R); fr = lengths(c); if (wave) crease = c.map(lean); }
  // short: the neck keeps its shape to the end, with a ledge cut into it for the headpiece and its last edge eased
  const ledge = (r, y) => {
    const i = r.findIndex(p => p[2] < head.face), j = r.findLastIndex(p => p[2] < head.face), at = (a, b) => mix(r[a], r[b], (head.face - r[a][2]) / (r[b][2] - r[a][2])), e = .6 - Math.sqrt(Math.max(0, .36 - Math.max(0, y - joinY + .6) ** 2));
    return r.map((p, k) => k < i ? at(i - 1, i) : k > j ? at(j + 1, j) : p).map(([x, Y, z]) => { const l = Math.hypot(x, z + 3); return [x - e * x / l, Y, z - e * (z + 3) / l]; });
  };
  const rows = ys.map(y => {
    const b = edge(y, -1), t = edge(y, 1), m = wave || short ? 0 : smooth(o - (ky ? 8 : 16), o + 6.5, y), h = smooth(heel.a, heel.b, y), plateRow = m > 0 && section(b, t, zb, R);
    if (m === 1) return plateRow;
    const hw = (t.p[0] - b.p[0]) / 2, D0 = 15 + 1.3 * -y / D12, D = through ? D0 : lerp(D0, JOINT - heel.z, clamp((heel.a - y) / (heel.a - heel.b), 0, 1) ** 2), zB = topAt(b), zT = topAt(t);
    const heelRow = through && h > 0 && section(b, t, heel.z, heel.r);
    const row = resample(profile(s.profile, hw, D, clamp(y / (yb + 20), 0, 1), through ? 0 : smooth(heel.c, heel.d, y)), fr).map(([x, d], i) => {
      const u = (x / hw + 1) / 2; let p = [lerp(b.p[0], t.p[0], u), lerp(b.p[1], t.p[1], u), lerp(lerp(zB, zT, u), JOINT - D, d / D)];
      if (heelRow) { const [X, Y, z] = heelRow[i]; p = mix(p, [X, Y, JOINT + (z - JOINT) * (JOINT - surf.facet(X, Y) + (y < line - .1 ? -3 : .3)) / (JOINT - heel.z)], h); }
      if (wave && joinY - y < 19) {
        const c = crease[i], v = clamp((TOP - c[2]) / (TOP - zb), 0, 1), s = joinY - y, t = clamp(1 - s / lerp(3.2, 19, v ** .8), 0, 1), x = lerp(p[0], c[0], 1 - Math.sqrt(1 - t * t));
        return [x, nut.Y + y + slope * x + LEAN * v * clamp(1 - s / 19, 0, 1) ** 2, lerp(p[2], c[2], clamp(1 - s / 19, 0, 1) ** 2)];
      }
      return m > 0 ? mix(p, plateRow[i].slice(0, 3), m) : p;
    });
    return short && y > o ? ledge(row, y) : row;
  });
  const nEnd = [endSlope, -1, 0].map(v => v / Math.hypot(1, endSlope));
  const shaft = sheet(rows, true), { uv } = shaft.attributes; rows.forEach((r, j) => { const l = lengths(r), a = r.findIndex(p => p[0] > -16.5), b = r.findLastIndex(p => p[0] < 16.5); r.forEach((p, i) => uv.setXY(j * r.length + i, i < a ? r[a][0] + l[i] - l[a] : i > b ? r[b][0] + l[i] - l[b] : p[0], p[1])); });      // straight laminations in the middle, and the grain goes round the sides without a break
  const geo = [shaft, cap(rows[0].map(p => p.slice(0, 3)), nEnd)]; let ring, wall, bore = null;
  if (short) {                                                             // end grain, and the ledge as far as the hole for the truss rod leaves it
    wall = cap(rows.at(-1).map(p => p.slice(0, 3)), [-slope, 1, 0].map(v => v / Math.hypot(1, slope)));
    const at = (r, x) => [x, r[0][1] + slope * (x - r[0][0]), r[0][2]];
    for (const q of s.truss === 'head' ? [r => [r[0], at(r, -ROD)], r => [at(r, ROD), r.at(-1)]] : [r => [r[0], r.at(-1)]]) geo.push(sheet(rows.filter((_, i) => ys[i] > o).map(q)));
  } else {                                                                 // head: wall and rounded back edge along the outline, flat back
    ring = [{ p: last.b.p, n: last.b.n, y: joinY, r: R }, ...pts.slice(last.b.i, pts.length - last.t.i).filter(q => !wave || q.y > joinY + LEAN + .3), { p: last.t.p, n: last.t.n, y: joinY, r: R }];
    for (const o of [ring, [...ring].reverse()]) o.forEach((q, i) => { const a = o[i - 1]; if (a) o[i] = Object.assign(q, { r: Math.min(q.r, a.r + .4 * Math.hypot(q.p[0] - a.p[0], q.p[1] - a.p[1])) }); });
    const walls = ring.map((q, i) => { const c = side(q.p, q.n, wallTop(q), zb, q.r); return wave && i % (ring.length - 1) === 0 ? c.map(lean) : c; }), seam = rows.at(-1).slice(WALL + ARC + 1, -(WALL + ARC + 1)).reverse(), back = [...walls.map(r => r.at(-1)), ...seam].map(p => p.slice(0, 3));
    geo.push(cap(back, [0, 0, -1])); wall = sheet(walls, true);
    walls.forEach((c, j) => { const l = lengths(c), x = ring[j].n[0], t = Math.sign(x) * smooth(.55, .95, Math.abs(x)); c.forEach((_, i) => wall.attributes.uv.setX(j * c.length + i, c.at(-1)[0] + t * (l.at(-1) - l[i]))); });      // the grain of the sides runs on from the shaft
  }
  if (s.truss === 'head') {                                                 // access to the truss rod: a round hole in the end of the head, plain wood at the rim, dark further in
    const r = ROD, z = rodZ(L), tip = x => tipY(L, x), ring = (d, n = 40) => range(n, 0, 2 * Math.PI).map(a => { const c = Math.cos(a), e = Math.sin(a); return [r * c, tip(r * c) - d, z + r * e, -c, 0, -e]; });
    wall = drill(refine(wall, (p, q) => { const l = Math.hypot(...p.map((v, i) => v - q[i])); return l > .5 && Math.hypot((p[0] + q[0]) / 2, (p[2] + q[2]) / 2 - z) < r + l / 2 + .4; }), (x, y, h) => { const d = Math.hypot(x, h - z), k = r / (d || 1); return d < r ? [x * k, tip(x * k), z + (h - z) * k] : null; });
    geo.push(sheet([ring(0), ring(1.3)], true)); bore = sheet([ring(1.3), ring(14)], true);
  }
  geo.push(wall);
  // tops: of the bare wood, of the slab lying on it, or of the thin veneer of the Mini Kyber
  let face = null;
  if (wave) {
    geo.push(lid(ring, TOP - LID, TOP, LID)); geo.push(sheet(rows.filter((_, i) => ys[i] > joinY - 3.21).map(r => [r[0], r.at(-1)])));
    face = lid(head.slab.map((p, i, a) => { const q = a[i - 1] || p, r = a[i + 1] || p, l = Math.hypot(r[0] - q[0], r[1] - q[1]); return { p, n: [-(r[1] - q[1]) / l, (r[0] - q[0]) / l] }; }), JOINT, head.face, .35);
  } else if (ky) {                                                         // starts at the loft rows beside the nut
    const sideRows = ys.filter(y => y > o && y < joinY); face = lid([...sideRows.map(y => edge(y, -1)), ...ring, ...sideRows.reverse().map(y => edge(y, 1))], head.face - 1, head.face, .55);
  }
  return { wood: mergeGeometries(geo), face, bore };
}

// ---- fretboard ----
// Local surface of the board, scallops included
function boardSurface(s, L) {
  if (s.scallop !== 'yes') return L.boardZ;
  return (x, Y) => {
    let f = 1; while (f <= L.frets && L.fretAt(f, x) > Y) f++; if (f > L.frets || L.fretAt(0, x) < Y) return L.boardZ(x, Y);
    const a = L.fretAt(f, x), h = L.fretAt(f - 1, x) - a, m = 1.7 / h, t = clamp(((Y - a) / h - m) / (1 - 2 * m), 0, 1); return L.boardZ(x, Y) - Math.min(1.7, h * .09) * (1 - Math.abs(2 * t - 1) ** 2.4);
  };
}
function boardParts(s, L, topZ) {
  const N = L.frets, { nut, head } = L, scallop = s.scallop === 'yes', bound = s.boardBind !== 'none', bw = 1.6, roll = .9, tail = { flush: x => L.fretAt(0, x) + head.length, kyber: () => head.base, short: x => L.fretAt(0, x) + head.base - nut.Y, wave: x => L.fretAt(0, x) + head.step }[head.style], soft = head.style === 'wave' ? Math.min(2.3, head.step - 4.6) : 0;      // soft: rounded edge where it drops
  // cross lines: q in 0..N follows the frets, N..N+1 the end of the board, 0..-1 from the nut to the end of the wood behind it
  const line = q => q < 0 ? x => lerp(L.fretAt(0, x), tail(x), -q) : q <= N ? x => L.fretAt(q, x) : x => lerp(L.fretAt(N, x), L.endAt(x), q - N);
  const row = (q, drop = 0) => {
    const Y = line(q), half = y => L.halfAt(Math.min(y, nut.Y)), end = sg => half(Y(sg * half(Y(0)))), hb = end(-1), ht = end(1), at = (x, dz) => [x, Y(x), topZ(x, Math.min(Y(x), L.fretAt(0, x))) - drop - dz], sideAt = (sg, h) => [[sg * h, Y(sg * h), JOINT], [sg * h, Y(sg * h), lerp(JOINT, at(sg * h, roll)[2], .5)], ...range(6, 0, Math.PI / 2).map(a => at(sg * (h - roll * (1 - Math.cos(a))), roll * (1 - Math.sin(a))))];
    const a = -hb + (bound ? bw : roll), b = ht - (bound ? bw : roll); return { bass: [...sideAt(-1, hb), ...(bound ? [at(-hb + bw, 0)] : [])], top: range(26, a, b).map(x => at(x, 0)), treble: [...(bound ? [at(ht - bw, 0)] : []), ...sideAt(1, ht).reverse()] };
  };
  const per = scallop ? 16 : 2, qs = [...(bound ? [N + .7] : [N + 1, N + .98]), ...range(N * per, N, 0), ...range(6, 0, soft ? soft / head.step - 1 : -.985).slice(1)], qe = [N + 1, N + .98, N + .7];
  const rows = qs.map(q => row(q, q === N + 1 ? .12 : 0)); rows.push(...(soft ? range(6, 0, Math.PI / 2).slice(1).map(a => row(soft / head.step * (1 - Math.sin(a)) - 1, soft * (1 - Math.cos(a)))) : [row(-1, .4)]));
  const out = { board: [], binding: [], tail: [] }, cut = head.style === 'flush' ? qs.indexOf(0) : rows.length - 1,      // cut: a flush head gets its own face from the nut on
    endRows = qe.map(q => row(q, q === N + 1 ? .12 : 0)), join = r => [...r.bass, ...r.top.slice(1, -1), ...r.treble];
  for (const [to, r] of [[out.board, rows.slice(0, cut + 1)], [out.tail, rows.slice(cut)]]) if (r.length > 1) to.push(sheet(r.map(bound ? q => q.top : join)));
  if (bound) { for (const k of ['bass', 'treble']) out.binding.push(sheet([...endRows.slice(0, 2), ...rows].map(r => r[k]))); out.binding.push(sheet(endRows.map(r => r.top))); }
  out.board.push(sheet([endRows[0], ...rows].map(r => [r.bass[0], r.treble.at(-1)].map(p => [...p, 0, 0, -1])), true));   // underside, seen past the rounded shaft
  const e = L.endAt(1) - L.endAt(0), capOf = (r, n) => { const p = join(r); return cap(p, n); };
  (bound ? out.binding : out.board).push(capOf(endRows[0], [e, -1, 0].map(v => v / Math.hypot(1, e)))); (head.style === 'flush' ? out.tail : out.board).push(capOf(rows.at(-1), [-head.k, 1, 0].map(v => v / Math.hypot(1, head.k))));
  if (out.tail.length) out.head = mergeGeometries(out.tail);
  // glue line and the filled ends of the fret slots
  const strip = (sg, Ys, z0, z1) => sheet(Ys.map(Y => { const x = sg * (L.halfAt(Y) + .012); return [[x, Y, z0], [x, Y, z1]]; }), sg < 0), dark = [];
  for (const sg of [-1, 1]) {
    dark.push(strip(sg, range(8, L.endAt(sg * L.halfAt(L.end)) + .1, tail(sg * nut.half) - .1), JOINT - .05, JOINT + .06));
    if (!bound) for (let f = 1; f <= N; f++) { const Y = L.fretAt(f, sg * L.halfAt(L.fretAt(f, 0))), z = topZ(sg * L.halfAt(Y), Y); dark.push(strip(sg, [Y - .27, Y + .27], z - 2.5, z - roll)); }
  }
  out.dark = dark; return out;
}

// ---- frets ----
function fret(L, f, lift = 0) {
  const { w } = L.wire, h = L.wire.h + lift, c = w * .5, Y0 = L.fretAt(f, 0), k = L.fretAt(f, 1) - Y0, half = L.halfAt(Y0 + k * -L.halfAt(Y0)), X = [-half + .5, L.halfAt(Y0 + k * half) - .5], q = Math.hypot(1, k);
  // rounded ends: the section shrinks like a sphere over the last c mm
  const st = [...range(5, 0, Math.PI / 2).map(a => [X[0] + c * (1 - Math.cos(a)) / q, -Math.cos(a), Math.sin(a)]), ...range(14, X[0] + c / q, X[1] - c / q).slice(1, -1).map(x => [x, 0, 1]), ...range(5, Math.PI / 2, 0).map(a => [X[1] - c * (1 - Math.cos(a)) / q, Math.cos(a), Math.sin(a)])];
  return sheet(st.map(([x, t, e]) => {
    const Y = Y0 + k * x, ux = x / L.radiusAt(Y), uz = Math.sqrt(1 - ux * ux), z = L.boardZ(x, Y) - .03, sx = -k / q, sy = 1 / q;                       // u: up, s: across the fret
    return range(12, 0, Math.PI).map(a => { const co = -Math.cos(a), si = Math.sin(a), A = co * e * w / 2, U = si * e * h; let n = [t / c * sy + co * e / (w / 2) * sx, -t / c * sx + co * e / (w / 2) * sy, 0], v = si * e / h; n = [n[0] + v * ux, n[1], v * uz]; const l = Math.hypot(...n) || 1; return [x + A * sx + U * ux, Y + A * sy, z + U * uz, n[0] / l, n[1] / l, n[2] / l]; });
  }), true);
}

// ---- nut ----
// Slotted bar along the nut line, from `y0` to `y0 + len` behind it. floor: slot depth below the string, over: how far the bar stands above the slot floor
function slottedBar(L, y0, len, zBase, { drop = 0, over = d => .62 * d + .3 } = {}) {
  const { nut, strings } = L, w = nut.half - .05, fl = strings.map(t => t.nut[2] - t.d / 2 - drop), tops = strings.map((t, i) => fl[i] + over(t.d));
  const xs = [...new Set([...range(54, -w, w), ...[-w + .2, -w + .5, w - .5, w - .2], ...strings.flatMap(t => { const r = t.d / 2 + .04; return [...range(10, 0, Math.PI).map(a => t.nut[0] - Math.cos(a) * r), t.nut[0] - r - .02, t.nut[0] + r + .02]; })])].sort((a, b) => a - b);
  const top = x => { const i = clamp(strings.findIndex(t => t.nut[0] > x), 1, L.n - 1), j = strings.findIndex(t => t.nut[0] > x) < 0 ? L.n - 1 : i, a = strings[j - 1], b = strings[j], t = (x - a.nut[0]) / (b.nut[0] - a.nut[0]); return lerp(tops[j - 1], tops[j], t) - .9 * (1 - Math.sqrt(1 - clamp((Math.abs(x) - w + .9) / .9, 0, 1) ** 2)); };
  const shape = [[0, 1e3], [0, .55], [.1, .2], [.35, .02], [len * .3, 0], [len * .62, .12], [len - .5, .55], [len - .12, .95], [len, 1.4], [len, 1e3]];
  const rows = shape.map(([y, down]) => xs.map(x => {
    let z = down > 99 ? zBase : top(x) - down; if (down < 99) for (let i = 0; i < L.n; i++) { const r = strings[i].d / 2 + .04, dx = Math.abs(x - strings[i].nut[0]); if (dx <= r) z = Math.min(z, fl[i] + r - Math.sqrt(r * r - dx * dx) - .05 * y); }
    return [x, L.fretAt(0, x) + y0 + y, z];
  }));
  const ends = [0, xs.length - 1].map(i => cap(rows.map(r => r[i]), [i ? 1 : -1, 0, 0])); return mergeGeometries([sheet(rows), ...ends]);
}
function nutParts(s, L, add) {
  const base = JOINT + 1;
  if (s.nut === 'zero-fret') { add(fret(L, 0, .3), metal('steel', 'polished')); add(slottedBar(L, 3.1, 3.4, base, { drop: .25, over: d => d + .1 }), plastic('#17171a', { gloss: .45 })); return; }
  add(slottedBar(L, 0, 4.4, base), s.nut === 'brass' ? metal('brass', 'satin') : plastic(opt(s, 'nut').c[0], { gloss: .55 }));
}

// ---- inlays ----
const MARKS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
const NOISE = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
float fb(vec2 p){ return vn(p) * .5 + vn(p * 2.1 + 7.) * .28 + vn(p * 4.3 + 3.) * .15 + vn(p * 9.1) * .07; }
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
`;
const cached = {}, once = (k, f) => cached[k] ||= f();
// Tiling 48 mm texture; field(p) returns the pattern height that also bends the normals
const shell = (name, body, params, ppm = 14) => once(name, () => {
  const b = bake({ region: [0, 0, 48, 48], ppm, wrap: THREE.MirroredRepeatWrapping, frag: NOISE + body }); for (const t of [b.color, b.normal, b.orm]) t.repeat.set(1 / 48, 1 / 48);
  return new THREE.MeshPhysicalMaterial({ name, map: b.color, normalMap: b.normal, roughnessMap: b.orm, metalnessMap: b.orm, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .06, ...(params.iridescence ? { iridescenceThicknessMap: b.orm } : {}), ...params });
});
const BUMP = 'float e = .04, a0 = field(p); vec2 g = vec2(field(p + vec2(e, 0.)) - a0, field(p + vec2(0., e)) - a0) / e;';
const pearl = () => shell('mother of pearl', `
float field(vec2 p){ vec2 q = p * vec2(.09, .17) + 1.5 * fb(p * .08 + 3.); return fb(q); }
void bake(vec2 p){ ${BUMP} float w = .5 + .5 * sin(a0 * 21.), s = .5 + .5 * sin(a0 * 85. + p.y * .6); vec3 c = mix(vec3(.63, .66, .67), vec3(.91, .895, .86), smoothstep(.22, .75, a0) * .7 + .3 * w); c += .04 * cos(6.283 * (a0 * 3.2 + vec3(0., .36, .68))); c *= .965 + .05 * s;
  outColor = lin(c); outNormal = normalize(vec3(-g * .9, 1.)) * .5 + .5; outOrm = vec3(1., .2 + .16 * w, 0.); }`, { iridescence: .28, iridescenceIOR: 1.6, iridescenceThicknessMinimum: 100, iridescenceThicknessMaximum: 1500 });
const abalone = () => shell('abalone', `
float field(vec2 p){ vec2 q = p * vec2(.13, .2) + 2.8 * fb(p * .09 + 11.); return fb(q + 1.9 * fb(q * 1.3 + 5.)); }
void bake(vec2 p){ ${BUMP} float t = a0 * 5.2 + fb(p * .5) * .7, k = fract(t), i = h1(vec2(floor(t), 3.)); vec3 c = .5 + .5 * cos(6.283 * (vec3(.52, .30, .12) + (i * .45 + k * .36) + a0 * .9)); c = mix(c, vec3(.06, .56, .58), .5); c *= .5 + .75 * fb(p * vec2(.8, 1.6));
  float line = smoothstep(.0, .06, k) * smoothstep(1., .9, k); c = mix(vec3(.05, .07, .08), c, line); outColor = lin(clamp(c, 0., 1.)); outNormal = normalize(vec3(-g * 1.4, 1.)) * .5 + .5; outOrm = vec3(1., .24 + .16 * a0, .45); }`, { iridescence: .4, iridescenceIOR: 1.6, iridescenceThicknessMinimum: 100, iridescenceThicknessMaximum: 1500 });
// Every piece of size r round (cx, cy) is cut from its own spot of the 48 mm texture, clear of the mirror seams
const own = (g, cx, cy, r) => { const uv = g.attributes.uv, j = Math.max(0, 22 - r), k = cx * .7 + cy * 1.3; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) - cx + 24 + j * Math.sin(k * 12.9), uv.getY(i) - cy + 24 + j * Math.sin(k * 7.3)); return g; };
const CELL = `vec3 cell(vec2 p){ vec2 i = floor(p); float d = 9., d2 = 9.; vec2 id; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = i + vec2(x, y), o = c + vec2(h1(c), h1(c + 17.)); float l = dot(o - p, o - p); if (l < d) { d2 = d; d = l; id = c; } else d2 = min(d2, l); } return vec3(id, sqrt(d2) - sqrt(d)); }`;
const flake = () => shell('metal flake', `${CELL}
void bake(vec2 p){ vec3 c = cell(p * 3.4); float r = h1(c.xy + 3.), a = 6.283 * h1(c.xy + 9.); outColor = lin(vec3(.86, .63, .22) * (.55 + .7 * r)); outNormal = normalize(vec3(.55 * h1(c.xy + 5.) * vec2(cos(a), sin(a)), 1.)) * .5 + .5; outOrm = vec3(1., .3, .95); }`, {}, 18);
const acrylic = (c, glow = 0) => once('acrylic' + c + glow, () => new THREE.MeshPhysicalMaterial({ name: 'acrylic ' + c, color: c, roughness: glow ? .42 : .16, clearcoat: glow ? .4 : 1, clearcoatRoughness: .05, ...(glow ? { emissive: c, emissiveIntensity: glow } : {}) }));
const inlayMaterial = (id, c) => id === 'mother-of-pearl' ? pearl() : id === 'abalone' ? abalone() : id.startsWith('gold-metal') ? flake() : id === 'mirror-gold' ? metal('gold', 'polished') : acrylic(c, id.startsWith('luminlay') ? .22 : 0);

function inlays(s, L, topZ, add) {
  const kind = s.inlay, mat = opt(s, 'inlayMat'), groups = mat.c.map(() => []), under = [], all = MARKS.filter(f => f <= L.frets), E = .01;
  if (kind.startsWith('none')) return;
  const on = (x, Y, lift) => { const z = topZ(x, Y), a = (topZ(x + E, Y) - z) / E, b = (topZ(x, Y + E) - z) / E, l = Math.hypot(a, b, 1); return [x, Y, z + lift, -a / l, -b / l, 1 / l]; };
  // area between two curves A(t) and B(t), laid on the board, with a hairline of dark filler round it
  const patch = (cx, cy, A, B, i, n = 40, m = 8, r = 3) => { for (const [k, lift, to] of [[1, .035, groups[i % groups.length]], [1 + .08 / r, .015, under]]) to.push(own(sheet(range(n).map(t => { const a = A(t), b = B(t); return range(m).map(u => on(cx + k * lerp(a[0], b[0], u), cy + k * lerp(a[1], b[1], u), lift)); }), sheetFlip(A, B)), cx, cy, r)); };
  const sheetFlip = (A, B) => { const a = A(.4), b = B(.4), c = A(.6), d = B(.6), u = [b[0] - a[0], b[1] - a[1]], v = [(c[0] + d[0] - a[0] - b[0]), (c[1] + d[1] - a[1] - b[1])]; return u[0] * v[1] - u[1] * v[0] < 0; };
  const circle = r => t => [r * Math.cos(t * 2 * Math.PI), r * Math.sin(t * 2 * Math.PI)], poly = p => t => { const k = t * p.length, i = Math.min(p.length - 1, k | 0); return mix(p[i], p[(i + 1) % p.length], k - i); }, zero = () => [0, 0];
  const place = (f, x) => { const a = L.fretAt(f, x), b = L.fretAt(f - 1, x); return { x, y: (a + b) / 2, h: b - a }; }, half = f => L.halfAt(L.fretAt(f - .5, 0));
  const dot = (q, i, r) => patch(q.x, q.y, zero, circle(r), i, 48, 5, r), ring = (q, i, r, th = 1.15) => patch(q.x, q.y, circle(r - th), circle(r), i, 56, 2, r);
  const moon = (q, i, r) => { const a = .72, o = t => { const k = lerp(a, 2 * Math.PI - a, t); return [r * Math.cos(k), r * Math.sin(k)]; }, x = r * Math.cos(a), y = r * Math.sin(a), R = r * .8, d = Math.asin(y / R), c = x - R * Math.cos(d); patch(q.x - r * .1, q.y, o, t => { const k = lerp(d, 2 * Math.PI - d, t); return [c + R * Math.cos(k), R * Math.sin(k)]; }, i, 48, 5, r); };
  const yin = (q, i, r) => { const e = (y, k) => { const o = Math.sqrt(Math.max(0, r * r - y * y)), m = Math.sqrt(Math.max(0, r * r / 4 - (Math.abs(y) - r / 2) ** 2)) * Math.sign(y); return k < 0 ? [-o, m] : [m, o]; }, Yt = t => -r * Math.cos(t * Math.PI);
    patch(q.x, q.y, t => [e(Yt(t), -1)[0], Yt(t)], t => [e(Yt(t), -1)[1], Yt(t)], i, 48, 6, r); blacks.push([q.x, q.y, t => [e(Yt(t), 1)[0], Yt(t)], t => [e(Yt(t), 1)[1], Yt(t)], .025]); const eye = r * .15; dot({ x: q.x, y: q.y - r / 2 }, i, eye); blacks.push([q.x, q.y + r / 2, zero, circle(eye), .045]); };
  const blacks = [];
  if (kind.includes('fret-lines')) for (let f = 1; f <= L.frets; f++) { const a = L.wire.w / 2 + .35, X = half(f) - .1, y0 = L.fretAt(f, 0), k = L.fretAt(f, 1) - y0; if (L.fretAt(f - 1, 0) - y0 > 6) patch(0, y0, t => [lerp(-X, X, t), k * lerp(-X, X, t) + a], t => [lerp(-X, X, t), k * lerp(-X, X, t) + a + 1.5], f - 1, 30, 2, 400); }
  if (kind !== 'acrylic-fret-lines') all.forEach((f, i) => {
    const e = half(f), dbl = f % 12 === 0, sg = f <= 12 ? -1 : 1, near = e - 6.4, stag = (dbl ? [near, near - 9.5] : [near]).map(x => place(f, sg * x)), mid = (dbl ? [-.5, .5] : [0]).map(k => place(f, k * e)), one = place(f, 0), fit = (r, h, k = .5) => Math.min(r, k * (h - L.wire.w - 1.4));
    if (kind === 'staggered-offset-dots' || kind === 'crescent-moon-staggered-dots' && f !== 12) stag.forEach(q => dot(q, i, fit(2, q.h)));
    else if (kind.startsWith('offset-dots')) (dbl ? [near, near - 9.5] : [near]).forEach(x => { const q = place(f, -x); dot(q, i, fit(2, q.h)); });
    else if (/dots$/.test(kind) && !kind.startsWith('crescent')) mid.forEach(q => dot(q, i, fit(3.1, q.h)));
    else if (kind === 'staggered-offset-rings') stag.forEach(q => ring(q, i, fit(3.7, q.h), 1.1));
    else if (kind === 'centre-rings') mid.forEach(q => ring(q, i, fit(5, q.h), 1.35));
    else if (kind === 'blocks') { const X = e * .6, m = Math.max(.2, (L.wire.w / 2 + 1.4) / one.h), edge = k => t => { const x = lerp(-X, X, t); return [x, lerp(L.fretAt(f, x), L.fretAt(f - 1, x), k) - one.y]; }; patch(0, one.y, edge(m), edge(1 - m), i, 26, 3, X); }
    else if (kind === 'diamonds') mid.forEach(q => { const h = fit(7.5, q.h, .46), x = Math.min(4.6, h * .8); patch(q.x, q.y, zero, poly([[0, h], [-x, 0], [0, -h], [x, 0]]), i, 24, 5, x); });
    else if (kind === 'hexagons') mid.forEach(q => { const r = fit(5.6, q.h); patch(q.x, q.y, zero, poly(range(5, 0, 5).map(k => [r * Math.cos(k * Math.PI / 3), r * Math.sin(k * Math.PI / 3)])), i, 36, 5, r); });
    else if (kind.startsWith('crescent')) (kind === 'crescent-moons' ? mid : [one]).forEach(q => moon(q, i, fit(kind === 'crescent-moons' ? 5 : 7, q.h)));
    else if (kind === 'yin-yang') mid.forEach(q => yin(q, i, fit(5.4, q.h)));
    else if (kind.startsWith('neo') && f === 12) ring(one, i, fit(8.4, one.h), 1.5);
  });
  groups.forEach((g, i) => g.length && add(mergeGeometries(g), inlayMaterial(s.inlayMat, mat.c[i]))); if (under.length) add(mergeGeometries(under), plastic('#120e0b', { gloss: .3 }));
  if (blacks.length) add(mergeGeometries(blacks.map(([cx, cy, A, B, lift]) => sheet(range(44).map(t => { const a = A(t), b = B(t); return range(5).map(u => on(cx + lerp(a[0], b[0], u), cy + lerp(a[1], b[1], u), lift)); }), sheetFlip(A, B)))), acrylic('#101012'));
}
function sideDots(s, L, topZ, add) {
  const c = { 'luminlay-green': ['#b4f2a8', .3], 'luminlay-blue': ['#9bd6ff', .3], 'luminlay-orange': ['#ffbd74', .3], white: ['#f4f3ee', 0], black: ['#0c0c0d', 0], 'white-side-bars': ['#f4f3ee', 0] }[s.side], bar = s.side.includes('bars'), g = [], rim = [];
  for (const f of MARKS) if (f <= L.frets) for (const o of f % 12 ? [0] : bar ? [-3.4, 3.4] : [-2.3, 2.3]) {
    const x0 = -L.halfAt(L.fretAt(f - .5, 0)), Y = (L.fretAt(f, x0) + L.fretAt(f - 1, x0)) / 2 + o, a = bar ? 2.6 : 0, r = bar ? .75 : 1.15, z = Math.min((JOINT + L.boardZ(x0, Y) - .9) / 2 + .35, s.radius === '20' ? 99 : topZ(x0, Y) - r - .1);      // below the edge of a scallop as well; at 20" they stay where saved links have them
    for (const [k, d, to] of [[0, .03, g], [.1, .018, rim]]) { const x = -L.halfAt(Y) - d, p = range(31, 0, 2 * Math.PI * 31 / 32).map(t => [x, Y + Math.cos(t) * (r + k) + Math.sign(Math.cos(t)) * a, z + Math.sin(t) * (r + k), -1, 0, 0]); to.push(sheet([p, p.map(() => [x, Y, z, -1, 0, 0])].map(r => [...r, r[0]]), true)); }
  }
  add(mergeGeometries(g), acrylic(...c)); add(mergeGeometries(rim), plastic('#120e0b', { gloss: .3 }));
}
export function build(s, L, surf) {
  const g = new THREE.Group(), add = (o, mat) => g.add(o.isObject3D ? o : mesh(o, mat)), { head } = L, hw = 72, region = [-hw, Math.floor(L.end) - 12, 2 * hw, Math.ceil(L.top - L.end) + 24];
  // relic: the playing hand rubs the lacquer off the middle of the neck, and the edges of the head get knocked
  const onNeck = { region, ppm: 7 }, straight = { ...onNeck, shift: 200 }, wood = opt(s, 'neck'), painted = s.neckFin.startsWith('painted'), finish = { 'raw-satin': 'raw', 'tung-oil': 'oil', 'clear-satin': 'satin', 'clear-gloss': 'gloss' }[s.neckFin], [y0, y1] = [L.fretAt(s.relic === 'heavy' ? 16 : 11, 0), L.fretAt(s.relic === 'heavy' ? 1 : 2.5, 0)], hem = head.outline;
  const neckMat = wornPart(s.relic, painted ? paintMaterial(s, { gloss: /gloss/.test(s.neckFin), rear: true, wood, ...straight }) : woodMaterial(wood, { ...straight, finish }), s.relic !== 'none' && woodMaterial(wood, { ...straight, finish: 'raw' }), onNeck,
    { hem, soft: { raw: 10, oil: 10, satin: 2, gloss: 1.2 }[finish], grime: .2, amber: !painted && /satin|gloss/.test(finish), spots: { medium: [[-1, (y0 + y1) / 2, 19, (y1 - y0) / 2, 0]], heavy: [[0, (y0 + y1) / 2, 52, (y1 - y0) / 2, 0]] }[s.relic] });
  const onBoard = { region: [-44, region[1], 88, Math.ceil(L.nut.Y - L.end) + 92], ppm: 9 }, boardMat = wornPart(s.relic, woodMaterial(opt(s, 'board'), { ...onBoard, finish: 'satin', treat: s.treat }), null, onBoard, { board: L, amber: /maple/.test(s.board) });
  // face of the head: its own veneer, or the wood of the fretboard or of the body top
  const spec = opt(s, { board: 'board', top: s.topType === 'none' ? 'body' : 'top' }[s.overlay] || 'overlay'), cut = { region: [-hw, Math.floor(L.nut.Y) - 14, 2 * hw, Math.ceil(head.length) + 28], ppm: 9 };
  const worn = (m, amber) => wornPart(s.relic, m, s.relic !== 'none' && woodMaterial(spec, { ...cut, finish: 'raw' }), cut, { hem: head.slab || hem, amber });
  const faceMat = s.headFin === 'black' ? worn(plastic('#0c0c0e', { gloss: .6, coat: 1 })) : s.headFin !== 'natural' ? worn(paintMaterial(s, { gloss: /gloss/.test(s.coat), wood: spec, ...cut })) : s.overlay === 'board' ? boardMat : worn(woodMaterial(spec, { ...cut, finish: 'gloss' }), true);
  const topZ = boardSurface(s, L), body = shaftAndHead(s, L, surf), board = boardParts(s, L, topZ), bind = opt(s, 'boardBind');
  add(body.wood, neckMat); if (body.face) add(body.face, faceMat);
  if (body.bore) { const nut = screw(metal('steel', 'polished'), 3.9, 'hex', 'cap'); nut.position.set(0, tipY(L, 0) - 8, rodZ(L)); nut.rotation.x = -Math.PI / 2; add(nut); add(body.bore, cavity()); }
  add(mergeGeometries(board.board), boardMat); if (board.head) add(board.head, faceMat);
  if (board.binding.length) add(mergeGeometries(board.binding), s.boardBind === 'flamed-maple' ? woodMaterial('flamed-maple', { region, finish: 'gloss' }) : plastic(bind.c[0], { gloss: .6 }));
  add(mergeGeometries(board.dark), plastic('#1d140d', { gloss: .2 }));
  add(mergeGeometries(range(L.frets - 1, 1, L.frets).map(f => fret(L, f))), metal('steel', 'polished'));
  nutParts(s, L, add); inlays(s, L, topZ, add); sideDots(s, L, topZ, add);
  return g;
}
