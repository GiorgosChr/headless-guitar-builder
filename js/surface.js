// Body surface: heights of the top and back at (x, Y), and the rails (outline frame + edge widths) the mesh is built on.
// The facets (forearm, belly, heel) were measured on the real guitars.
import { BODY_T } from './layout.js';
export const EDGE_WIDTH = { standard: 3, beveled: 9, rounded: 8, sculpted: 18 };        // mm from the outline to where the top edge treatment ends
export const TOP_DROP = { standard: 3, beveled: 4.8, rounded: 8, sculpted: 6.5 };               // depth of the edge treatment at the outline
const BACK_EDGE = { standard: [3, 3], beveled: [4, 4], rounded: [8, 8], sculpted: [13, 7.5] };   // same for the back: [width, depth]
const HEEL = { 'set-neck': 21, 'neck-through': 30 };                                     // depth of the scoop at a glued neck joint

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };      // C2 smooth step
const ramp = (u, k) => u <= -k ? 0 : u >= k ? u : (u + k) ** 3 * (3 * k - u) / (16 * k ** 3);      // max(u, 0) with its corner rounded over ±k (C2)
const cap = (v, m, k) => m - ramp(m - v, k);                                             // min(v, m), rounded

// Edge cross-section in mm, from the wall inwards: [distance, depth below the surface, normal towards the middle, normal outwards from the surface]
function profile(edges, w, a) {
  const P = [];
  if (edges === 'beveled') {                                                             // flat chamfer, corners softened with radii r (at the wall) and R (at the surface)
    const al = Math.atan2(a, w), r = .9, R = 2.4, k = r * Math.tan((Math.PI / 2 - al) / 2), K = R * Math.tan(al / 2);
    for (let i = 0; i <= 6; i++) { const t = i / 6 * (Math.PI / 2 - al); P.push([r - r * Math.cos(t), a + k - r * Math.sin(t), -Math.cos(t), Math.sin(t)]); }
    for (let i = 0; i <= 6; i++) { const t = al * (1 - i / 6); P.push([w + K - R * Math.sin(t), R - R * Math.cos(t), -Math.sin(t), Math.cos(t)]); }
    return P;
  }
  const n = edges === 'sculpted' ? 2.35 : 2, N = Math.max(8, Math.round(w * .9));        // quarter superellipse
  for (let i = 0; i <= N; i++) {
    const t = i / N * Math.PI / 2, c = Math.cos(t) ** (2 / n), q = Math.sin(t) ** (2 / n), gx = c ** (n - 1) / w, gz = q ** (n - 1) / a, l = Math.hypot(gx, gz);
    P.push([w * (1 - c), a * (1 - q), -gx / l, gz / l]);
  }
  return P;
}

// Resamples the outline (denser in tight curves) and finds, for every point, the largest circle that fits inside the body there
function frame(outline) {
  const m = outline.length, th = new Float64Array(m), st = [0], turn = new Float64Array(m), at = i => outline[(i + m) % m];
  for (let i = 0; i < m; i++) { const a = at(i - 2), b = at(i + 2); th[i] = Math.atan2(b[1] - a[1], b[0] - a[0]); st.push(st[i] + Math.hypot(at(i + 1)[0] - at(i)[0], at(i + 1)[1] - at(i)[1])); }
  for (let i = 1; i < m; i++) th[i] += Math.round((th[i - 1] - th[i]) / (2 * Math.PI)) * 2 * Math.PI;
  const len = st[m], total = 2 * Math.PI, ext = i => th[(i + m) % m] + total * Math.floor(i / m), h = len / m;
  for (let i = 0; i < m; i++) { let a = 0; for (let k = 1; k <= 4; k++) a += ext(i + k) - ext(i - k); turn[i] = Math.abs(a) / (20 * h); }     // curvature
  const dens = new Float64Array(m + 1); for (let i = 0; i < m; i++) { let g = 0; for (let k = -3; k <= 3; k++) g = Math.max(g, turn[(i + k + m) % m]); dens[i + 1] = dens[i] + (st[i + 1] - st[i]) * clamp(g / .06, 1 / 1.7, 1 / .3); }
  const M = Math.ceil(dens[m]), F = { m: M, len, x: [], y: [], nx: [], ny: [], s: [], rho: [] };
  for (let k = 0, i = 0; k < M; k++) {
    const v = k * dens[m] / M; while (dens[i + 1] <= v) i++;
    const f = (v - dens[i]) / (dens[i + 1] - dens[i]), a = at(i), b = at(i + 1), t = (ext(i - 1) + 2 * ext(i) + ext(i + 1)) / 4 * (1 - f) + (ext(i) + 2 * ext(i + 1) + ext(i + 2)) / 4 * f;
    F.x.push(a[0] + (b[0] - a[0]) * f); F.y.push(a[1] + (b[1] - a[1]) * f); F.nx.push(-Math.sin(t)); F.ny.push(Math.cos(t)); F.s.push(st[i] + (st[i + 1] - st[i]) * f);
  }
  for (let i = 0; i < M; i++) {
    let k = 0; for (let j = 0; j < M; j++) { const vx = F.x[j] - F.x[i], vy = F.y[j] - F.y[i], q = vx * vx + vy * vy; if (q > .5) k = Math.max(k, (vx * F.nx[i] + vy * F.ny[i]) / q); }
    F.rho.push(1 / Math.max(2 * k, 1e-3));
  }
  return F;
}
// Lower envelope along the outline, then smoothed over about `r` mm, so edge widths change gradually
function ease(F, a, r) {
  const near = (i, f) => { for (const d of [-1, 1]) for (let k = d > 0 ? 1 : 0; k < F.m; k++) { const j = ((i + d * k) % F.m + F.m) % F.m, g = Math.abs(F.s[j] - F.s[i]), q = Math.min(g, F.len - g); if (q > 2.4 * r) break; f(j, q); } };
  const low = a.map((_, i) => { let v = a[i]; near(i, (j, q) => { if (q < r) v = Math.min(v, a[j]); }); return v; });
  return low.map((_, i) => { let v = 0, w = 0; near(i, (j, q) => { const k = Math.exp(-2 * q * q / (r * r)) * (Math.abs(F.s[(j + 1) % F.m] - F.s[j]) % (F.len / 2)); v += k * low[j]; w += k; }); return v / w; });
}

let last = {};
export function bodySurface(s, L) {
  const key = [L.outlineKey, s.edges, s.joint, s.jack, JSON.stringify(L.bolts)].join(); if (last.key === key) return last.surf;
  const { n } = L, e = (n - 6) * 5.25 * .85, sculpted = s.edges === 'sculpted', flat = 5.25 * (n - 1) + 22, F = frame(L.outline);
  // Top: flat, with a straight forearm facet on the lower bass side. Sculpted softens it and adds a gentle arch towards the sides
  const soft = sculpted ? 14 : 2.5, armAt = (x, Y) => -.987 * (x + 104 + e) - .159 * (Y - 70);
  const top0 = (x, Y) => {
    const u = sculpted ? Math.max(0, Math.abs(x) - flat) : 0; return -(u * u * u / (u + 40) / 2800) - .16 * ramp(armAt(x, Y), soft) * (1 - ss(95, 150, Y));
  };
  // Back: a crescent-shaped belly facet along the bass side, and the heel. Bolted: a flat facet, tilted 1 in 9 towards the neck and the treble side, with soft walls at both cutaways and a wide roll-over round the tongue.
  // Glued: a scoop from high on the bass side to low on the treble side
  const long = s.joint === 'neck-through', bolted = s.joint === 'bolt-on', half = L.halfAt(230), across = (x, Y) => .492 * x + .873 * Y - 204.5;
  const from = Math.max(long ? -108 : -90, 1 + Math.max(...L.cover.outline.map(p => across(...p)))), to = Math.max(-5, from + 60);     // the control cover needs a flat seat
  const R = s.shape === 'salen' ? 160 : 164, bellyAt = (x, Y) => R - Math.hypot(x + 218 + e, Y - 115), g = L.halfAt(230) - 26.7;
  const corner = (a, b, r) => a > r && b > r ? Math.min(a, b) : r - Math.hypot(Math.max(r - a, 0), Math.max(r - b, 0)), falls = (x, Y) => .573 * x + .819 * (Y - 145);
  const walls = (x, Y) => Math.min(corner(falls(x, Y), x + 58.5 + g, 12), corner(Y - 143.5, .669 * (Y - 148) - .743 * (x - 38 - g), 12));
  const roll = (x, Y) => Y < 150 ? 0 : x > -8 ? (1 - ss(36 + g, 48 + g, x)) * (6 + 3 * ss(168, 210, Y) + 4 * ss(240, 260, Y)) : (1 - ss(40 + g, 56 + g, -x)) * (4.8 + 3 * ss(234, 250, Y) + 5.2 * ss(246, 261, Y));
  const back0 = (x, Y) => {
    const belly = .31 * ramp(bellyAt(x, Y), soft); let scoop;
    if (bolted) { const a = .11 * ramp(falls(x, Y), 3); scoop = Math.max(0, a - ramp(a - .5 * ramp(walls(x, Y), 3), 1.2)); }
    else scoop = HEEL[s.joint] * (1 - ss(half - 14, half + 95, Math.abs(x)) * (long ? .55 : .4)) * ss(from, to, across(x, Y));
    return -BODY_T + Math.cbrt(belly ** 3 + scoop ** 3);
  };
  // lines along the facet edges, where the mesh needs extra points: [x, Y, direction across, how far the slope goes on (the heel's wall)]
  const arc = (x, Y, r, a, b) => { const m = Math.ceil(r * Math.abs(b - a) / 4); return Array.from({ length: m + 1 }, (_, i) => { const t = a + (b - a) * i / m; return [x + r * Math.cos(t), Y + r * Math.sin(t), Math.cos(t), Math.sin(t)]; }); };
  // Along the rounded corner of two lines, each given as u x + v Y = c
  const bend = ([u, v, c], [U, V, C], wall) => Array.from({ length: 19 }, (_, i) => { const q = Math.cos(i * Math.PI / 36), r = Math.sin(i * Math.PI / 36), a = c + 12 - 12 * q, b = C + 12 - 12 * r, d = u * V - v * U, x = q * u + r * U, y = q * v + r * V, l = Math.hypot(x, y); return [(a * V - b * v) / d, (u * b - U * a) / d, x / l, y / l, wall]; });
  const creases = { top: Array.from({ length: 60 }, (_, i) => { const t = i * 4 - 118; return [-104 - e - .159 / .987 * (t - 70), t, .987, .159]; }), back: [...arc(-218 - e, 115, R, -1.15, 1.15), ...bolted ? [...Array.from({ length: 20 + g / 3.3 }, (_, i) => [18 - 3.3 * i, 132.4 + 2.31 * i, .573, .819]), ...bend([.573, .819, 118.76], [1, 0, -58.5 - g], 5), ...Array.from({ length: 44 }, (_, i) => { const y = 201 + .7 * g + (i >> 1) * 2; return i % 2 ? [.206 * (y - 145) - 66.9 - 1.144 * g, y, .98, -.2] : [-58.5 - g, y, 1, 0]; }),      // top and foot of the wall
    ...Array.from({ length: 13 + g / 2 }, (_, i) => [-6 + 2 * i, 143.5, 0, 1, 6]), ...bend([0, 1, 143.5], [-.743, .669, 70.78 - .743 * g], 8), ...Array.from({ length: 10 }, (_, i) => [38 + g + 1.5 * i, 148 + 1.67 * i, -.743, .669, 11])] : []] };
  // Distance from the flat seats that the edge treatment must not reach: the bridge at the tail notch, the control cover, the jack plate and the neck bolts on the back
  const J = s.jack.startsWith('angled') && L.backJack, plate = (x, Y) => {
    if (!J) return Infinity; const c = Math.cos(J.angle), q = Math.sin(J.angle), r = J.width / 2, m = J.length / 2 - r, a = (x - J.x) * c + (Y - J.Y) * q, b = (Y - J.Y) * c - (x - J.x) * q;
    return Math.hypot(a - clamp(a, -m, m), b) - r - 4;
  };
  const cover = (x, Y) => { const C = L.cover.outline; let q = Infinity; C.forEach((a, i) => { const b = C[(i + 1) % C.length], u = b[0] - a[0], v = b[1] - a[1], t = clamp(((x - a[0]) * u + (Y - a[1]) * v) / (u * u + v * v || 1), 0, 1); q = Math.min(q, Math.hypot(x - a[0] - u * t, Y - a[1] - v * t)); }); return q - 1.5; };
  const rail = (w0, a0, base, seat, extra = () => 0) => {
    const more = F.x.map((x, i) => extra(x, F.y[i])), w = ease(F, F.rho.map((r, i) => Math.min(Math.max(w0, more[i]), (more[i] > w0 ? .95 : .82) * r, Math.max(1.5, seat(F.x[i], F.y[i])))), 6).map((v, i) => Math.min(v, .95 * F.rho[i]));
    const room = F.x.map((x, i) => (long && more[i] > w0 ? .64 : bolted ? .4 : .2) * (top0(x, F.y[i]) - back0(x, F.y[i])));
    return { w, a: w.map((v, i) => cap(a0 * (v / w0) ** (sculpted ? .5 : 1), room[i], .4)), w0, a0, base, P: profile(s.edges === 'beveled' && base === back0 ? 'rounded' : s.edges, w0, a0) };
  };
  const [bw, ba] = BACK_EDGE[s.edges], up = rail(EDGE_WIDTH[s.edges], TOP_DROP[s.edges], top0, (x, Y) => Math.abs(x) < flat - 8 && Y < -20 ? 2 : Infinity), down = rail(bw, ba, back0, (x, Y) => Math.min(plate(x, Y), cover(x, Y), ...L.bolts.map(b => Math.hypot(x - b[0], Y - b[1]) - 2.5)), roll);
  // Nearest point of the outline: signed distance (positive inside) and position along the rails
  const nearest = (x, Y) => {
    let b = Infinity, i = 0, f = 0;
    for (let k = 0; k < F.m; k++) { const l = (k + 1) % F.m, ex = F.x[l] - F.x[k], ey = F.y[l] - F.y[k], t = clamp(((x - F.x[k]) * ex + (Y - F.y[k]) * ey) / (ex * ex + ey * ey), 0, 1), dx = x - F.x[k] - ex * t, dy = Y - F.y[k] - ey * t, q = dx * dx + dy * dy; if (q < b) { b = q; i = k; f = t; } }
    const l = (i + 1) % F.m, px = F.x[i] + (F.x[l] - F.x[i]) * f, py = F.y[i] + (F.y[l] - F.y[i]) * f;
    return { i, d: Math.sqrt(b) * Math.sign((x - px) * F.nx[i] + (Y - py) * F.ny[i]), at: a => a[i] + (a[l] - a[i]) * f };
  };
  const drop = (r, x, Y) => {
    const q = nearest(x, Y), d = Math.max(0, q.d) / q.at(r.w) * r.w0, P = r.P; if (d >= P.at(-1)[0]) return 0;
    let j = 1; while (P[j][0] < d) j++; const t = (d - P[j - 1][0]) / (P[j][0] - P[j - 1][0]); return (P[j - 1][1] + (P[j][1] - P[j - 1][1]) * t) / r.a0 * q.at(r.a);
  };
  const surf = { top: (x, Y) => top0(x, Y) - drop(up, x, Y), back: (x, Y) => back0(x, Y) + drop(down, x, Y), facet: back0, dist: (x, Y) => nearest(x, Y).d, near: nearest, key, creases, frame: F, rails: { top: up, back: down } };
  last = { key, surf }; return surf;
}
