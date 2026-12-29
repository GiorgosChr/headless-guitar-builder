// Outlines of the headless tips, in the frame of layout.js. No three.js here: the Node test loads this file.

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

// Smooth curve through the points (Catmull-Rom), its ends included
const curve = p => p.slice(1).flatMap((b, i) => { const a = p[i], o = p[i - 1] || a, c = p[i + 2] || b; return [0, .25, .5, .75].map(t => [0, 1].map(k => { const m0 = (b[k] - o[k]) / 2, m1 = (c[k] - a[k]) / 2; return a[k] + t * m0 + t * t * (3 * (b[k] - a[k]) - 2 * m0 - m1) + t ** 3 * (2 * (a[k] - b[k]) + m0 + m1); })); }).concat([p.at(-1)]);

// Mini Kyber style, traced from the real one: mm outside the neck edge and mm behind the string lock, from the bass edge round the horn; the last run gives the way across from the tip to the corner as 0..1
const KYBER = {
  bass: [[0, -5], [.1, 2], [.5, 8.7], [1.6, 13], [4, 17.7], [7.4, 22.5], [10.9, 25.5], [13.1, 27.4]], horn: [[13.1, 27.4], [12.2, 29.8], [10, 35.5], [8.6, 40.7], [8.1, 45], [8.7, 50.2], [10, 55.4], [10.7, 60.6]],
  top: [[0, 60.6], [.11, 53.6], [.182, 48.6], [.265, 43.4], [.35, 38.8], [.463, 33.9], [.578, 30.3], [.689, 27.7], [.804, 25.8], [.917, 24.4], [1, 23.5]], treble: [[7.6, 23.5], [6.3, 19], [4, 15.4], [1.7, 11.2], [.3, 6.2], [0, 1], [0, -5]],
};
function kyber(w) {
  const x0 = -w - 10.7, x1 = w + 7.6, runs = [KYBER.bass.map(([x, y]) => [-w - x, y]), KYBER.horn.map(([x, y]) => [-w - x, y]), KYBER.top.map(([t, y]) => [x0 + (x1 - x0) * t, y]), KYBER.treble.map(([x, y]) => [w + x, y])].map(curve);
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 2.4, line = [];                 // corners get a small radius, with room for it
  runs.forEach((r, i) => { const a = i && r[0], b = i < 3 && r.at(-1); line.push(...r.filter(p => !(a && near(p, a)) && !(b && near(p, b))).map(p => [...p, 0])); if (b) line.push([...b, [1.6, .55, .9][i]]); });
  return line;
}

// Wave at the end of a Strandberg head: [x as part of the half width, mm behind the nut]. Mean of seven necks
const WAVE = [[-1, 40.8], [-.875, 41.5], [-.75, 42], [-.625, 42.3], [-.5, 42.3], [-.375, 41.8], [-.25, 41], [-.125, 39.9], [0, 38.6], [.125, 37.4], [.25, 36.2], [.375, 35.2], [.5, 34.5], [.625, 34.2], [.75, 34.4], [.875, 35], [1, 35.8]];
const FLARE = 2.6, SHORT = 6.7;                                           // the wood is this much wider than the neck beside the nut; the slab on top ends this much before it

// nut: { half, bass: Y, treble: Y, Y }. Outlines run from the bass edge of the neck round the tip to the treble edge. base: Y where the headpiece starts, k: its slope, lock: its length
// short: the neck ends under the LowPro
// wave: join: where the head starts beside the nut, step: where the fretboard drops to the slab, slab: outline of the slab (join and step: mm behind the nut)
export function headLayout(s, n, nut) {
  const w = nut.half, slope = (nut.treble - nut.bass) / (2 * w), low = s.hpiece === 'hipshot-lowpro', style = low ? 'short' : { flush: 'flush', 'mini-kyber-style': 'kyber' }[s.tip] || 'wave', late = s.nut === 'zero-fret' ? 2.6 : 0, lock = low ? 9.5 : 25.4;
  if (style === 'kyber') {                                                 // straight across, whatever the slant of the nut
    const base = Math.max(nut.bass, nut.treble) + (late ? 7.2 : 5), flat = dense(fillet(kyber(w).map(([x, y, r]) => [x, y > 0 ? y + 5 : y, r]), 8));      // 5 mm longer than the real one, whose string lock is shorter
    return { style, outline: flat.map(([x, y]) => [x, base + y]), base, k: 0, lock, length: base - nut.Y + 65 };
  }
  const g = late + 5, at = ([x, y]) => [x, nut.Y + y + slope * x], common = { style, base: nut.Y + late + 5.4, k: slope, lock };      // g: room for the block, which is longer than Strandberg's string locks
  if (style !== 'wave') { const length = low ? late + 5.3 + lock : 31 + g / 2, r = low ? 0 : 2; return { ...common, outline: dense(fillet([[-w, 0, 0], [-w, length, r], [w, length, r], [w, 0, 0]], 8)).map(at), length }; }
  const join = 6.2 + late, end = (half, back, r) => { const c = curve(WAVE.map(([x, y]) => [x * half, y + g - back])); return c.map((p, i) => [...p, i === 0 ? r[0] : i === c.length - 1 ? r[1] : 0]).filter((p, i) => !i || i === c.length - 1 || half - Math.abs(p[0]) > (p[0] < 0 ? 2.2 : .9)); };      // no points inside the rounded corners
  const flat = dense(fillet([[-w - FLARE, join, 0], ...end(w + .2, 0, [2, .6]), [w + FLARE, join, 0]], 8)), slab = dense(fillet([[-w, join - 3, 0], ...end(w, SHORT, [1.3, .5]), [w, join - 3, 0]], 8));
  return { ...common, outline: flat.map(at), slab: slab.map(at), join, step: late + 4.9, length: Math.max(...flat.map(q => q[1])) };
}
