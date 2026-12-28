// Headless tips and headstocks: outlines and tuner posts, in the frame of layout.js. No three.js here: the Node test loads this file.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// Open polyline through [x, y, r]: every corner becomes a circular arc of radius r (mm), reduced where the edges are too short
export function fillet(p, step = 6) {
  const n = p.length, cut = p.map(() => 0), half = p.map(() => 0), len = (i, j) => Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]);
  for (let i = 1; i < n - 1; i++) {
    const a = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]), b = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]);
    half[i] = Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 2; cut[i] = p[i][2] * Math.tan(Math.abs(half[i]));
  }
  const k = p.map((_, i) => i && i < n - 1 ? Math.min(1, len(i - 1, i) / (cut[i - 1] + cut[i] || 1), len(i, i + 1) / (cut[i] + cut[i + 1] || 1)) : 1), out = [p[0].slice(0, 2)];
  for (let i = 1; i < n - 1; i++) {
    const t = cut[i] * k[i], [x, y] = p[i], u = len(i - 1, i), v = len(i, i + 1), a = [x + (p[i - 1][0] - x) * t / u, y + (p[i - 1][1] - y) * t / u];
    if (t < 1e-3) { out.push([x, y]); continue; }
    const dir = [(x - a[0]) / t, (y - a[1]) / t], h = half[i], R = t / Math.tan(Math.abs(h)), s = Math.sign(h), m = Math.max(2, Math.ceil(Math.abs(h) * 360 / Math.PI / step));
    for (let j = 0; j <= m; j++) { const f = 2 * Math.abs(h) * j / m, c = R * Math.sin(f), d = s * R * (1 - Math.cos(f)); out.push([a[0] + dir[0] * c - dir[1] * d, a[1] + dir[1] * c + dir[0] * d]); }
  }
  out.push(p[n - 1].slice(0, 2)); return out.filter((q, i) => !i || Math.hypot(q[0] - out[i - 1][0], q[1] - out[i - 1][1]) > 1e-6);
}
// Same line with a point at least every `max` mm
const dense = (p, max = 1.5) => p.flatMap((a, i) => { const b = p[i + 1]; if (!b) return [a]; const m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / max)); return Array.from({ length: m }, (_, j) => [a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m]); });

// nut: { half, bass: Y, treble: Y, Y }. Outlines run from the bass end of the nut round the tip to the treble end.
export function headLayout(s, n, nut) {
  const w = nut.half, slope = (nut.treble - nut.bass) / (2 * w);
  if (s.config === 'headless') {
    // measured from the real necks: a block slightly wider than the neck, ending in a wave
    const a = w + 2.8, b = w + 1.6, flush = s.tip === 'flush';
    const p = flush ? [[-w, 0, 0], [-w, 31, 2], [w, 31, 2], [w, 0, 0]] : [[-w, -5, 0], [-w, -1, 7], [-a, 6, 7],
      ...(s.tip === 'mini-kyber-style' ? [[-b - .4, 33, 14], [-b + 3.5, 46.5, 1.8], [-.34 * w, 39.5, 3], [.12 * w, 42, 3], [.62 * w, 35.5, 5], [b - .4, 41, 1.6]] : [[-b, 44, 2.6], [-.62 * w, 47.4, 15], [.52 * w, 35.8, 17], [b, 41.6, 1.3]]),
      [a, 6, 7], [w, -1, 7], [w, -5, 0]];
    const flat = dense(fillet(p, 8)), at = ([x, y]) => [x, nut.Y + y + slope * x];
    // edge of the fretboard (or overlay) wood inside the raised rim, point for point with the outline
    const inner = flush ? null : flat.map(([x, y]) => at([clamp(y < 20 ? x : x * w / b, -w, w), y - 6.2 * smooth(12, 32, y)]));
    return { headless: true, flush, outline: flat.map(at), inner, posts: [], length: Math.max(...flat.map(q => q[1])), thickness: 20, faceZ: 10, tilt: 0 };
  }
  const xs = i => (w - 3.4) * (2 * i / (n - 1) - 1), posts = []; let p;                 // string positions at the nut
  if (/3-3|v-shaped/.test(s.head)) {
    const m = Math.ceil(n / 2), v = /v-/.test(s.head), X = k => w + 2.4 + (v ? 1.9 : -1.4) * k, Y = k => 31 + 26 * k, a = m - 1, b = n - m - 1, edge = 12.5;
    for (let i = 0; i < n; i++) { const left = i < m, k = left ? i : n - 1 - i; posts.push({ x: (left ? -1 : 1) * X(k), y: Y(k), side: left ? -1 : 1, angle: 0 }); }
    p = [[-w, 0, 0], [-w, 7, 14], [-X(0) - edge, 19, 16], ...(v
      ? [[-X(a) - edge - 1, Y(a) + 8, 10], [-X(a) - 5, Y(a) + 34, 1.6], [-X(a) + 10.5, Y(a) + 9, 16], [1, 47, 7], [X(b) - 10.5, Y(b) + 9, 16], [X(b) + 8, Y(b) + 27, 1.6], [X(b) + edge + 1, Y(b) + 6, 10]]
      : [[-X(a) - edge + .5, Y(a) + 14, 5], [-X(a) + 4, Y(a) + 21, 20], [X(b) - 9, Y(b) + (a > b ? 21 : 9), 22], [X(b) + edge - 1, Y(b) + 17, 2.4]]),
      [X(0) + edge, 19, 16], [w, 7, 14], [w, 0, 0]];
  } else {
    // tuners on the bass side in a line that keeps the strings straight; reverse is the mirror image
    const f = /reverse/.test(s.head) ? -1 : 1, P = k => [f * xs(f > 0 ? k : n - 1 - k) - 3, 31 + 25 * k], [x0, y0] = P(0), [x1, y1] = P(n - 1), l = Math.hypot(x1 - x0, y1 - y0), t = [(x1 - x0) / l, (y1 - y0) / l];
    const from = ([x, y], along, out, r) => [x + t[0] * along - t[1] * out, y + t[1] * along + t[0] * out, r];
    p = [[-w, 0, 0], [-w, 5, 14], from([x0, y0], -13, 12.5, 15), ...(/angled/.test(s.head)
      ? [from([x1, y1], 11, 12, 16), from([x1, y1], 27, 3.5, 5), from([x1, y1], 47, -3, 1.4), from([x1, y1], 17, -9.5, 26), [w + 4, y1 * .55, 160], [w + 13, 33, 1.8], [w + 3, 11, 12]]
      : [from([x1, y1], 19, 12.5, 7), from([x1, y1], 25, 3, 24), from([x1, y1], 9.5, -9, 20), from([x1, y1], 13, -17.5, 1.8), [w + 4.4, y1 * .6, 150], [w + 9, 28, 13]]),
      [w, 5, 14], [w, 0, 0]].map(([x, y, r]) => [f * x, y, r]);
    if (f < 0) p.reverse();
    for (let i = 0; i < n; i++) { const [x, y] = P(f > 0 ? i : n - 1 - i); posts.push({ x: f * x, y, side: -f, angle: -f * Math.atan2(t[0], t[1]) }); }
  }
  // the slant of the nut fades out along the headstock
  const at = ([x, y]) => [x, nut.Y + y + slope * x * (1 - smooth(4, 46, y))], outline = dense(fillet(p)).map(at);
  // posts: { x, Y, side: which edge the button points to, angle: turn of the button axis about the face normal }
  // the headstock leans back by `tilt` about a horizontal axis through (Y = nut.Y, z = faceZ); see headMatrix() in parts.js
  return { headless: false, outline, posts: posts.map(({ x, y, side, angle }) => ({ x, Y: at([x, y])[1], side, angle })), length: Math.max(...outline.map(q => q[1])) - nut.Y, thickness: 15, faceZ: 4, tilt: 8 * Math.PI / 180 };
}
