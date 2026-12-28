// Every shared position, in mm. Seen from the front of a right-handed guitar:
// X bass (-) to treble (+), Y up towards the nut (0 = mean saddle line), Z towards the viewer (0 = flat body top).
import { opt, geometry, BRIDGES } from './data.js';
import { SHAPES } from './shapes.js';
import { headLayout } from './head.js';
export const BODY_T = 42, BOARD_Z = 10, BOARD_T = 6;                  // body thickness, fretboard surface height, fretboard thickness
export const FRAME = { x0: -190, y0: -125, w: 380, h: 460 };          // region covered by the planar body textures
export const INCH = 25.4;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// Closed body outline [[x, Y]...], about 1 mm apart, widened slightly for more strings
export function bodyOutline(shape, n) {
  const a = SHAPES[shape], e = (n - 6) * 5.25, P = [], out = [];
  for (let i = 0; i < a.length; i += 2) P.push([a[i] * (1 + .012 * (n - 6)) + Math.sign(a[i]) * e * ss(0, 24, Math.abs(a[i])) * .85, -a[i + 1]]);
  P.forEach((q, i) => {
    const p = P.at(i - 1), r = P[(i + 1) % P.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], k = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
    for (let j = 0; j < 4; j++) { const t = j / 4, v = 1 - t; out.push([v * v * m[0] + 2 * v * t * q[0] + t * t * k[0], v * v * m[1] + 2 * v * t * q[1] + t * t * k[1]]); }
  });
  return out;
}

const GAUGES = { '9-42': [42, 32, 24, 16, 11, 9], '10-46': [46, 36, 26, 17, 13, 10], '10-52': [52, 42, 30, 17, 13, 10], '11-56': [56, 44, 32, 18, 14, 11], '12-53': [53, 42, 32, 24, 16, 12], '13-72': [72, 56, 42, 26, 17, 13], '10-62': [46, 36, 26, 17, 13, 10], '10-74': [46, 36, 26, 17, 13, 10] };

export function layout(s) {
  const g = geometry(s), n = g.n, x0 = u => g.stringX(u, g.saddleY(u));
  const Yn = -(g.nutY(0) + g.nutY(1)) / 2;                                // mean nut position
  const halfAt = Y => g.edge(-Y);                                         // half width of the fretboard
  const compound = s.radius.includes('compound'), R1 = parseFloat(s.radius) * INCH, Yend = -g.fretY(g.frets, .5);
  const radiusAt = Y => compound ? (12 + 4 * (Yn - Y) / (Yn - Yend)) * INCH : R1;
  const boardZ = (x, Y) => { const R = radiusAt(Y); return BOARD_Z - (R - Math.sqrt(R * R - x * x)); };
  // Y of fret f at x: frets are straight lines through the outer strings (f = 0 is the nut line)
  const fretAt = (f, x) => { const a = g.fretY(f, 0), b = g.fretY(f, 1), xa = g.stringX(0, a), xb = g.stringX(1, b); return -(a + (b - a) * (x - xa) / (xb - xa)); };
  const wire = /jumbo/.test(s.wire) ? (/medium/.test(s.wire) ? { w: 2.62, h: 1.22 } : { w: 2.79, h: 1.4 }) : { w: 2.03, h: 1.09 };
  const set = GAUGES[(s.gauge.match(/\d+-\d+$/) || ['10-46'])[0]] || GAUGES['10-46'], low = [59, 74, 90];
  const strings = Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1), xn = g.stringX(u, g.nutY(u)), xs = x0(u), yn = -g.nutY(u), ys = -g.saddleY(u), k = n - 6, gauge = i < k ? low[k - 1 - i] : set[i - k], d = gauge * .0254;
    const zn = boardZ(xn, yn) + wire.h + .3 + d / 2, zs = boardZ(xs, ys) + wire.h + 3.4 - u * .6 + d / 2;
    return { i, u, d, wound: i < n - 3, nut: [xn, yn, zn], saddle: [xs, ys, zs], at: Y => { const t = (yn - Y) / (yn - ys); return [xn + (xs - xn) * t, Y, zn + (zs - zn) * t]; } };
  });
  const nut = { half: halfAt(Yn), bass: fretAt(0, -halfAt(Yn)), treble: fretAt(0, halfAt(Yn)), Y: Yn };
  const endAt = x => fretAt(g.frets, x) - 5, end = Math.min(endAt(-halfAt(Yend)), endAt(halfAt(Yend)));   // fretboard end line, and its lowest point
  // pickups: angle follows the fan
  const fan = Math.atan2(fretAt(24, 30) - fretAt(24, -30), 60), H = 'humbucker', kinds = { hh: [H, 0, H], h: [0, 0, H], hsh: [H, 'single', H], hs: ['single', 0, H], hss: ['single', 'single', H], sss: ['single', 'single', 'single'], pp: ['p90', 0, 'p90'], hp: ['p90', 0, H] }[s.config2];
  const Yneck = end - 21, Ybridge = 40, pickups = [['neck', Yneck, .7, 4.75], ['middle', (Yneck + Ybridge) / 2, .62, 5], ['bridge', Ybridge, .55, 5.15]]
    .map(([role, Y, k, sp], i) => kinds[i] && { role, kind: kinds[i], x: 0, Y, angle: fan * k, half: (n - 1) * sp }).filter(Boolean);
  // controls, measured from the real guitars
  const e = (n - 6) * 5.3, k = opt(s, 'controls').k, sal = s.shape === 'salen';
  const two = sal ? [[63, 12], [115, 12]] : [[70, 24], [124, 10]], four = sal ? [[62, 14], [91, 17], [120, 11], [88, 48]] : [[64, 30], [95, 22], [126, 13], [90, 54]];
  const knobs = (k < 0 ? [two[1]] : k <= 2 ? two.slice(0, k) : four.slice(0, k)).map(([x, Y]) => ({ x: x + e, Y }));
  const sw = sal ? { x: 85 + e, Y: k > 3 ? 90 : 62, angle: .5 } : { x: 95 + e, Y: k > 3 ? 90 : 56, angle: .46 };
  const minis = Array.from({ length: opt(s, 'mini').k }, (_, i) => ({ x: (sal ? 64 : 68) + e - i * 5, Y: (sal ? 44 : 62) + i * 18 }));
  const bridge = { ...BRIDGES.find(b => b.id === s.bridge), saddles: strings.map(t => t.saddle), pitch: 10.5 };
  const L = { s, n, g, INCH, BODY_T, BOARD_Z, BOARD_T, FRAME, outline: bodyOutline(s.shape, n), halfAt, radiusAt, boardZ, fretAt, endAt, end, frets: g.frets, wire, strings, nut, fan, pickups, knobs, switch: { type: s.switch, ...sw }, minis, bridge };
  L.head = headLayout(s, n, nut);
  L.strapButtons = sal ? [{ x: -87 - (n - 6) * 5.4, Y: -111, angle: Math.PI - .18 }, { x: -95 - (n - 6) * 5.4, Y: 275, angle: .2 }] : [{ x: -76 - (n - 6) * 5.4, Y: -120, angle: Math.PI - .18 }, { x: -129 - (n - 6) * 5.4, Y: 309, angle: .35 }];
  L.jack = { x: (sal ? 141 : 148) + e, Y: 2 };                              // front jack; the side jack sits on the nearest edge below it
  // Strat-style cup on the back, clear of the pots and the tail edge; angle = long axis from +X, the plug leaves towards +X (the floor)
  L.backJack = { ...(sal ? { x: 72 + e, Y: -18.5, angle: .6 } : { x: 78 + e, Y: -16, angle: .4 }), length: 62, width: 29 };
  // Neck bolts, placed as on the real guitars: four, five from 7 strings up
  const bolt = (u, Y) => [u * halfAt(Y), Y], y0 = clamp(end + 10, 152, 185);
  L.bolts = s.joint !== 'bolt-on' ? [] : n < 7 ? [bolt(.8, y0), bolt(-.52, y0 + 1), bolt(.48, 217), bolt(-.47, 221)] : [bolt(.75, y0), bolt(-.5, y0 + 1), bolt(.45, 211), bolt(-.48, (y0 + 223) / 2), bolt(-.48, 222)];
  L.top = L.nut.Y + L.head.length; L.bottom = Math.min(...L.outline.map(p => p[1]));
  return L;
}
