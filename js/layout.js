// Every shared position, in mm. Seen from the front of a right-handed guitar:
// X bass (-) to treble (+), Y up towards the nut (the saddles sit g.dy below 0), Z towards the viewer (0 = flat body top).
import { opt, geometry } from './data.js';
import { SHAPES } from './shapes.js';
import { headLayout, fillet } from './head.js';
export const BODY_T = 42, BOARD_Z = 10, BOARD_T = 6;                  // body thickness, fretboard surface height, fretboard thickness
export const FRAME = { x0: -190, y0: -125, w: 380, h: 460 };          // region covered by the planar body textures
export const INCH = 25.4;
const WIRE = { w: 2.62, h: 1.22 }, GAUGES = [46, 36, 26, 17, 13, 10], LOW = [59, 74, 90];   // medium jumbo wire, string gauges
const sag = (x, r) => r - Math.sqrt(r * r - x * x), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// Closed body outline [[x, Y]...], about 1 mm apart, widened slightly for more strings. The tail notch is rebuilt between its two walls, both measured on the real
// guitars: its edge follows the line where the tuners start, flat on a fixed scale and slanted on a multiscale. cut: traced points it replaces, r: corner radii
const TAIL = {
  boden: { cut: [234, 296], bass: [[-53.2, -106.5], [-49.7, -95], [-42.9, -70]], treble: [[47.3, -54], [51.6, -65], [54.4, -69.2], [57.4, -71.5], [60.8, -72.1], [64.2, -71.2], [67.2, -69]], r: [13.5, 9] },
  salen: { cut: [199, 254], bass: [[-59, -104.5], [-55.2, -95], [-48.4, -70]], treble: [[42.9, -50], [46.2, -59], [48, -62]], r: [17, 8] },
};
export function bodyOutline(shape, n, tail) {
  const a = SHAPES[shape], T = TAIL[shape], e = (n - 6) * 5.25, wide = ([x, Y]) => [x * (1 + .012 * (n - 6)) + Math.sign(x) * e * ss(0, 24, Math.abs(x)) * .85, Y], out = [];
  const pts = Array.from({ length: a.length / 2 }, (_, i) => wide([a[2 * i], -a[2 * i + 1]])), bass = T.bass.map(wide), treble = T.treble.map(wide);
  const corner = ([x0, y0], [x1, y1], r) => { const m = (x1 - x0) / (y1 - y0), x = (x0 + m * (tail.Y - y0)) / (1 - m * tail.slope); return [x, tail.Y + tail.slope * x, r]; };
  const line = [bass[1], corner(bass[1], bass[2], T.r[0]), corner(treble[0], treble[1], T.r[1]), treble[1]].map(q => q.length < 3 ? [...q, 0] : q);
  const P = [...pts.slice(0, T.cut[0]), bass[0], ...fillet(line, 5), ...treble.slice(2), ...pts.slice(T.cut[1])];
  P.forEach((q, i) => {
    const p = P.at(i - 1), r = P[(i + 1) % P.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], k = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2], c = Math.max(2, Math.ceil(Math.hypot(k[0] - m[0], k[1] - m[1]) / .8));
    for (let j = 0; j < c; j++) { const t = j / c, v = 1 - t; out.push([v * v * m[0] + 2 * v * t * q[0] + t * t * k[0], v * v * m[1] + 2 * v * t * q[1] + t * t * k[1]]); }
  });
  return out;
}

// Rear control cover, measured on the real guitars: corners [x, Y, radius] and screws. It stays where it belongs because the jack sits on the bass side
const COVER = {
  boden: { plate: [[90.7, 96, 14], [52, 96, 14], [52.5, -30, 4], [72, -48, 5], [139, 5.8, 13]], screws: [[57, 82], [123, 26], [57, -19], [81, -33]] },
  salen: { plate: [[86.6, 96.5, 14], [49, 96.5, 14], [49, -26, 4], [69, -45, 5], [133.6, 7.5, 12]], screws: [[53.5, 84], [117.5, 28], [53, -16], [77, -29]] },
};
const CONTROLS = {
  boden: { sw: [95, 56, .46], mini: [68, 62], two: [[75, 4], [126, 9.5]], more: [[69, 3], [98, 6], [127, 9.5], [92, 34]], high: [95, 90] },
  salen: { sw: [85, 62, .5], mini: [64, 44], two: [[63, 12], [115, 12]], more: [[62, 14], [91, 17], [120, 11], [88, 48]], high: [85, 90] },
};

export function layout(s) {
  const g = geometry(s), { n, dy } = g, sal = s.shape === 'salen';
  const Yn = -(g.nutY(0) + g.nutY(1)) / 2;                                // mean nut position
  const halfAt = Y => g.edge(-Y);                                         // half width of the fretboard
  // Fretboard radius: a compound one grows evenly from the nut to the last fret and on to the bridge. Where a round one would leave less than 3.9 mm at the edges, the board gets thicker
  const Yend = -g.fretY(g.frets, .5), { b: r0, t: r1 } = opt(s, 'radius'), radiusAt = Y => INCH * (r0 + (r1 - r0) * (Yn - Y) / (Yn - Yend)), crown = BOARD_Z + Math.max(0, sag(halfAt(Yend), radiusAt(Yend)) - 2.1), boardZ = (x, Y) => crown - sag(x, radiusAt(Y));
  // Y of fret f at x: frets are straight lines through the outer strings (f = 0 is the nut line)
  const fretAt = (f, x) => { const a = g.fretY(f, 0), b = g.fretY(f, 1), xa = g.stringX(0, a), xb = g.stringX(1, b); return -(a + (b - a) * (x - xa) / (xb - xa)); };
  const strings = Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1), xn = g.stringX(u, g.nutY(u)), xs = g.stringX(u, g.saddleY(u)), yn = -g.nutY(u), ys = -g.saddleY(u), k = n - 6, d = (i < k ? LOW[k - 1 - i] : GAUGES[i - k]) * .0254;
    const zn = boardZ(xn, yn) + WIRE.h + .3 + d / 2, zs = boardZ(xs, ys) + WIRE.h + 3.4 - u * .6 + d / 2;
    return { i, u, d, wound: i < n - 3, nut: [xn, yn, zn], saddle: [xs, ys, zs], at: Y => { const t = (yn - Y) / (yn - ys); return [xn + (xs - xn) * t, Y, zn + (zs - zn) * t]; } };
  });
  const nut = { half: halfAt(Yn), bass: fretAt(0, -halfAt(Yn)), treble: fretAt(0, halfAt(Yn)), Y: Yn };
  const endAt = x => fretAt(g.frets, x) - 5, end = Math.min(endAt(-halfAt(Yend)), endAt(halfAt(Yend)));   // fretboard end line, and its lowest point
  // pickups: angle follows the fan, the bridge pickup keeps clear of the bridge
  const fan = Math.atan2(fretAt(24, 30) - fretAt(24, -30), 60), H = 'humbucker', S = 'single', kinds = { hh: [H, 0, H], h: [0, 0, H], hsh: [H, S, H], hs: [S, 0, H], hss: [S, S, H], sss: [S, S, S], ss: [S, 0, S] }[s.puLay];
  const deepH = k => k === H ? 19 : 10.5, reach = (n - 1) * 5.25 + 8, tilt = Math.max(0, g.slope - Math.tan(fan * .55));
  const Ybridge = Math.max(45 - dy, g.bridge.front - dy + deepH(kinds[2]) + 5 + reach * tilt), Yneck = Math.min(end - (kinds[0] === H ? 21 : 13) - (s.truss === 'wheel' ? 13 : 0), kinds[0] === H ? 138 : 148);      // on long scales the neck pickup stays below the cutaways; a wheel on the truss rod needs room
  const pickups = [['neck', Yneck, .7, 4.75], ['middle', (Yneck + (kinds[0] === S ? -10 : -19) + Ybridge + deepH(kinds[2])) / 2, .62, 5], ['bridge', Ybridge, .55, 5.15]]
    .map(([role, Y, k, sp], i) => kinds[i] && { role, kind: kinds[i], x: 0, Y, angle: fan * k, half: (n - 1) * sp }).filter(Boolean);
  // controls
  const e = (n - 6) * 5.3, k = opt(s, 'controls').k, V = COVER[s.shape], C = CONTROLS[s.shape];
  const knobs = (k === 1 ? [C.two[0].map((v, i) => (v + C.two[1][i]) / 2)] : k === 2 ? C.two : C.more.slice(0, k)).map(([x, Y]) => ({ x: x + e, Y })), sw = k > 3 ? C.high : C.sw;
  const minis = Array.from({ length: opt(s, 'mini').k }, (_, i) => ({ x: C.mini[0] + e - i * 5, Y: C.mini[1] + i * 18 }));
  const outline = bodyOutline(s.shape, n, g.tail), at = ([x, Y, r]) => [x + e, Y, r], [p, q] = [V.plate.at(-1), V.plate[0]], mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0];
  const cover = { outline: fillet([mid, ...V.plate, mid].map(at), 4).slice(1), screws: V.screws.map(at) };
  const L = { s, n, g, INCH, BODY_T, BOARD_Z, BOARD_T, FRAME, outline, outlineKey: [s.shape, n, g.tail.Y.toFixed(2), g.slope.toFixed(4)].join(), halfAt, boardZ, fretAt, endAt, end, frets: g.frets, radiusAt, wire: WIRE, strings, nut, fan, pickups, knobs, switch: { type: s.switch, x: sw[0] + e, Y: sw[1], angle: C.sw[2] }, minis, cover, bridge: { ...g.bridge, saddles: strings.map(t => t.saddle), pitch: 10.5 } };
  const xo = strings[0].nut[0], low = Math.min(1.2, sag(xo, radiusAt(Yn)) - sag(xo, 20 * INCH));      // how much lower than on a 20" radius the outer strings lie at the nut
  L.head = headLayout(s, n, nut); L.head.face = Math.max(...strings.map(t => t.nut[2])) - (s.hpiece === 'hipshot-lowpro' ? 11.8 : 6.5) - low;      // height of the wood the headpiece stands on: its grooves are level, so it follows the lowest strings
  L.strapButtons = sal ? [{ x: -87 - (n - 6) * 5.4, Y: -111, angle: Math.PI - .1 }, { x: -106 - (n - 6) * 5.4, Y: 276, angle: 0 }] : [{ x: -76 - (n - 6) * 5.4, Y: -120, angle: Math.PI - .1 }, { x: -131 - (n - 6) * 5.4, Y: 282, back: true }];   // the Boden has its upper one on the back of the horn
  L.jack = { x: (sal ? 141 : 148) + e, Y: 2 };                              // the side jack sits on the nearest edge below this
  // Angled cup on the bass side of the back, where the Kyber has it. angle = long axis from +X, the plug leaves along it: up and towards the tail when the guitar is played
  L.backJack = { x: (sal ? -84 : -82) - (n - 6) * 5.4, Y: -36, angle: .82 + Math.PI, length: 88, width: 31 };
  // Neck bolts, placed as on the real guitars: four, five with 7 strings, six from 8
  const bolt = (u, Y) => [u * halfAt(Y), Y], y0 = clamp(end + 30, 172, 195);
  L.bolts = s.joint !== 'bolt-on' ? [] : [bolt(.66, y0), bolt(-.6, y0), bolt(.36, 228), bolt(-.56, 229.5), ...n > 6 ? [bolt(-.58, (y0 + 229) / 2)] : [], ...n > 7 ? [bolt(.52, (y0 + 229) / 2)] : []];
  L.top = L.nut.Y + L.head.length; L.bottom = Math.min(...L.outline.map(p => p[1]));
  return L;
}
