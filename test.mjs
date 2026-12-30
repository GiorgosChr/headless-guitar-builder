// node test.mjs
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
registerHooks({ resolve: (name, context, next) => name === 'three' ? { url: new URL('vendor/three/three.module.js', import.meta.url).href, shortCircuit: true } : name.startsWith('three/addons/') ? { url: new URL('vendor/three/addons/' + name.slice(13), import.meta.url).href, shortCircuit: true } : next(name, context) });
globalThis.matchMedia = () => ({ matches: false });
const D = await import('./js/data.js'), { layout } = await import('./js/layout.js'), hardware = await import('./js/hardware.js'), { bodySurface } = await import('./js/surface.js'), electronics = await import('./js/electronics.js'), { rounded } = await import('./js/parts.js'), neck = await import('./js/neck.js'), { LEVELS, CRACKED } = await import('./js/relic.js');

// ---- options and links ----
const d = D.defaults();
assert.deepEqual(D.normalise({}), d, 'defaults must be valid');
assert.equal(new Set(D.GROUPS.map(g => g.id)).size, D.GROUPS.length, 'group ids unique');
for (const g of D.GROUPS.filter(g => g.opts)) {
  assert.equal(new Set(g.opts.map(o => o.id)).size, g.opts.length, 'duplicate option in ' + g.id);
  for (const o of g.opts) {
    if (g.ui === 'swatch' && o.id !== 'none') assert(o.c?.length || o.wood, `${g.id}/${o.id} has no colour`);
    const s = D.normalise({ [g.id]: o.id }); assert.deepEqual(D.decode('#' + D.encode(s)), s, `round trip ${g.id}/${o.id}`);
    const L = layout(s); for (const t of L.strings) assert(t.saddle.concat(t.nut).every(Number.isFinite), `layout ${g.id}/${o.id}`);
  }
}
assert.deepEqual(D.decode('#body=nope&edgeW=999&customColor=red&zzz=1'), d, 'bad links fall back');
assert.equal(D.encode(D.decode('')), '', 'the starting build is a valid link, in the order encode writes');
assert.deepEqual(D.decode('#top=koa&body=walnut&neck=wenge&board=ziricote&overlay=neck&wire=gold&binding=flamed-koa'), d, 'links with removed woods, bindings and fret colours still open');

assert(rounded([[0, 0], [9, 0], [9, 0], [9, 9], [0, 9], [0, 0]]).every(q => Number.isFinite(q.x + q.y + q.nx + q.ny)), 'outlines with a point given twice');

// ---- relic and cracked finish ----
assert.deepEqual(D.GROUPS.find(g => g.id === 'relic').opts.map(o => o.id).filter(id => id !== CRACKED), LEVELS, 'levels of data.js and relic.js');
assert.equal(D.normalise({ relic: CRACKED }).relic, CRACKED); assert.equal(D.normalise({ relic: CRACKED, coat: 'satin-matte' }).relic, 'none', 'only gloss lacquer cracks');
for (const [o, ...want] of [[{ finish: 'solid', crack: 'all' }, true, true], [{ finish: 'solid', crack: 'front' }, true, false], [{ finish: 'metal', crack: 'back' }, false, true], [{ finish: 'trans', crack: 'all' }, false, false], [{ finish: 'custom', customKind: 'translucent', crack: 'all' }, false, false]]) assert.deepEqual([false, true].map(rear => D.cracked(D.normalise(o), rear)), want, 'only opaque colours crack: ' + JSON.stringify(o));

// ---- neck profiles: the crest of the last three runs from the bass side at the nut to the treble side at the body, each in its own shape ----
const cut = (id, k) => neck.profile(id, 25, 16, k).p, crest = (id, k) => cut(id, k).reduce((a, b) => b[1] > a[1] + 1e-9 ? b : a)[0], depth = (id, x) => { const p = cut(id, 0), i = p.findIndex(q => q[0] >= x), [a, b] = [p[i - 1], p[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
for (const { id } of D.GROUPS.find(g => g.id === 'profile').opts) id.startsWith('rounded') ? assert(Math.abs(crest(id, 0)) < 1 && Math.abs(crest(id, 1)) < 1, id) : assert(crest(id, 0) < -2 && crest(id, 1) > 2, id + ' does not follow the slope');
for (const [a, b] of [['rounded-c', 'rounded-d'], ['rounded-c', 'asymmetric-c'], ['asymmetric-c', 'endurneck-style-trapezoidal'], ['asymmetric-c', 'asymmetric-v'], ['asymmetric-v', 'endurneck-style-trapezoidal']]) assert(Math.max(...[-20, -15, -10, 0, 10, 15, 20].map(x => Math.abs(depth(a, x) - depth(b, x)))) > 1, `${a} and ${b} look the same`);

// ---- real scale lengths, square 9th fret, 12th fret halfway ----
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, `${a} != ${b}`);
const L = layout(D.normalise({ multi: '27-25.5' })), n = L.n - 1;
near(L.strings[0].nut[1] - L.strings[0].saddle[1], 27 * 25.4); near(L.strings[n].nut[1] - L.strings[n].saddle[1], 25.5 * 25.4);
near(L.fretAt(9, -20), L.fretAt(9, 20)); near(L.fretAt(12, L.strings[0].at(L.strings[0].nut[1] - 13.5 * 25.4)[0]), L.strings[0].nut[1] - 13.5 * 25.4);
const F = layout(D.normalise({ scaleType: 'fixed', fixed: '25.5' })); near(F.fretAt(0, -20), F.fretAt(0, 20)); near(F.strings[0].saddle[1], -F.g.dy);

// ---- a single knob sits midway between volume and tone ----
for (const shape of ['boden', 'salen']) { const at = controls => layout(D.normalise({ shape, controls })).knobs, [v, t] = at('2'), [k, more] = at('1'); assert(!more); near(k.x, (v.x + t.x) / 2); near(k.Y, (v.Y + t.Y) / 2); }

// ---- active and Fishman pickups come only in the sets, kinds and colours their makers sell for that number of strings; another layout turns into the nearest one ----
const sold = [['active-humbuckers', '6', 'hh h hsh>hh hs>hss hss sss ss>sss'], ['fishman-style', '6', 'hh h hsh hs hss sss ss>sss'], ...['7', '8', '9'].flatMap(n => ['active-humbuckers', 'fishman-style'].map(pu => [pu, n, 'hh h hsh>hh hs>hh hss>hh sss>hh ss>hh']))];
for (const [pu, strings, sets] of sold) for (const [puLay, to = puLay] of sets.split(' ').map(x => x.split('>'))) assert.equal(D.normalise({ pu, strings, puLay }).puLay, to, `${strings} strings ${pu} ${puLay}`);
for (const [id, s, want] of [['puSolid', { strings: '7', pu: 'active-humbuckers' }, 'black'], ['puSolid', { strings: '6', pu: 'active-humbuckers', puLay: 'hss' }, 'black white'], ['puSolid', { strings: '8' }, 'black white red brushed-stainless'], ['puSolid', { strings: '9' }, 'black white'], ['fluence', { strings: '7' }, 'modern open-core-classic open-core-modern'], ['rods', { strings: '7', pu: 'single-coils' }, 'magnet-rods'], ['puSingle', { strings: '6', pu: 'single-coils', rods: 'rails' }, 'white parchment cream black'], ['mount', { strings: '8' }, 'direct-mount']]) assert.equal(D.optsFor(D.GROUPS.find(g => g.id === id), D.normalise(s)).map(o => o.id).join(' '), want, id + ' ' + JSON.stringify(s));

// ---- nothing overlaps: everything that sits in or on the body keeps its distance from the rest and from the edge ----
const disc = (x, Y, r) => Array.from({ length: 24 }, (_, i) => [x + r * Math.cos(i * Math.PI / 12), Y + r * Math.sin(i * Math.PI / 12)]);
const dense = o => o.flatMap((p, i) => { const q = o[(i + 1) % o.length], k = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.5) || 1; return Array.from({ length: k }, (_, j) => [p[0] + (q[0] - p[0]) * j / k, p[1] + (q[1] - p[1]) * j / k]); });
const inside = (o, [x, Y]) => { let r = false; o.forEach((a, i) => { const b = o.at(i - 1); if (a[1] > Y !== b[1] > Y && x < (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; }); return r; };
const away = (o, p) => Math.min(...o.map((a, i) => { const b = o[(i + 1) % o.length], u = b[0] - a[0], v = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(p[0] - a[0] - t * u, p[1] - a[1] - t * v); }));
const box = o => { const x = o.map(p => p[0]), y = o.map(p => p[1]); return [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)]; }, apart = (a, b, m) => a[0] > b[1] + m || b[0] > a[1] + m || a[2] > b[3] + m || b[2] > a[3] + m;
const gap = (a, b) => a.some(p => inside(b, p)) || b.some(p => inside(a, p)) ? -1 : Math.min(...a.map(p => away(b, p)));
const problems = new Map(), note = (what, s, v) => { const k = problems.get(what); if (!k || v < k.v) problems.set(what, { v, s }); };
let builds = 0; const edges = new Map(), once = (key, f) => { if (!edges.has(key)) edges.set(key, f()); return edges.get(key); };
export function overlaps(input) {
  const s = D.normalise(input), L = layout(s), cut = [...hardware.routes(s, L), ...electronics.routes(s, L)].map((h, i) => ({ ...h, name: h.name || `${h.side} hole ${i}`, o: dense(h.outline) })), body = L.outline; builds++;
  const X = L.bridge.saddles.at(-1)[0] + 6, plate = dense([[-X, L.g.bridge.front], [X, L.g.bridge.front], [X, L.g.bridge.front - 40], [-X, L.g.bridge.front - 40]].map(([x, y]) => [x, y - L.g.dy + L.g.slope * x]));
  const top = [...cut.filter(h => h.side === 'top' && !h.painted), ...L.knobs.map((k, i) => ({ name: 'knob ' + i, o: disc(k.x, k.Y, 9.6) })), ...L.minis.map((k, i) => ({ name: 'mini switch ' + i, o: disc(k.x, k.Y, 5) })), ...(L.bridge.arm ? [] : [{ name: 'bridge', o: plate }])];
  const back = [...cut.filter(h => h.side === 'back'), ...L.strapButtons.filter(b => b.back).map(b => ({ name: 'strap pin', o: disc(b.x, b.Y, 7) }))];
  for (const a of [...top, ...back]) a.b = box(a.o);
  for (const [side, list, margin] of [['top', top, 1], ['back', back, 1.5]]) list.forEach((a, i) => {
    const e = a.open ? 9 : once(L.outlineKey + a.o.length + a.o[0] + a.o.at(-7), () => a.o.every(p => inside(body, p)) ? Math.min(...a.o.map(p => away(body, p))) : -1); if (e < 1) note(`${side}: ${a.name} at the edge of the body`, s, e);
    for (const b of list.slice(i + 1)) if (a.name !== b.name && !apart(a.b, b.b, margin)) { const v = gap(a.o, b.o); if (v < margin) note(`${side}: ${a.name} and ${b.name}`, s, v); }
  });
}
const ids = id => D.GROUPS.find(g => g.id === id).opts.map(o => o.id), scales = [...ids('fixed').map(fixed => ({ scaleType: 'fixed', fixed })), ...ids('multi').map(multi => ({ scaleType: 'multi', multi }))];
overlaps(D.decode(''));
// fretboard radius: a compound one grows from the nut to the last fret. The strings clear every fret, and the board keeps enough wood at its edges
{ const C = layout(D.normalise({ radius: '10-16' })); near(C.radiusAt(C.nut.Y), 254); near(C.radiusAt(-C.g.fretY(C.frets, .5)), 406.4); }
for (const radius of ids('radius')) for (const strings of ids('strings')) for (const sc of scales) {
  const s = D.normalise({ radius, strings, ...sc }), L = layout(s), at = ' #' + D.encode(s);
  for (const t of L.strings) for (let f = 1; f <= L.frets; f++) { const [x, Y, z] = t.at(-L.g.fretY(f, t.u)); assert(z - t.d / 2 - L.boardZ(x, Y) - L.wire.h > .3, `string ${t.i} too close to fret ${f}${at}`); }
  assert(L.boardZ(L.halfAt(L.end), L.end) - L.BOARD_Z + L.BOARD_T > 3.8, 'fretboard too thin at its edges' + at);
}
// the headpiece stands on wood to its last corner
for (const tip of ids('tip')) for (const strings of ids('strings')) for (const hpiece of ids('hpiece')) for (const nut of ['bone', 'zero-fret']) for (const sc of scales) {
  const s = D.normalise({ tip, strings, hpiece, nut, ...sc }), { head: H, nut: { half } } = layout(s);
  for (const x of [.3 - half, 0, half - .3]) assert(inside(H.slab || H.outline, [x, H.base + H.k * x + H.lock - .2]), 'headpiece over the edge: #' + D.encode(s));
}
// the body covers the end of the neck, whose back lies at z = -16 there (heel in neck.js)
for (const shape of ids('shape')) for (const strings of ids('strings')) for (const joint of ['bolt-on', 'set-neck']) {
  const s = D.normalise({ shape, strings, joint }), L = layout(s), { back } = bodySurface(s, L), half = L.halfAt(230) - 3;
  for (const [x, Y] of L.outline) if (Math.abs(x) < half && Y > L.end + 2) assert(back(x, Y) < -16, 'the neck pokes through the rim of the body: #' + D.encode(s));
}
for (const shape of ids('shape')) for (const strings of ids('strings')) scales.forEach((sc, i) => {
  const pick = (id, k) => { const o = ids(id); return o[(i * k + k) % o.length]; };
  overlaps({ shape, strings, ...sc, bridge: pick('bridge', 1), puLay: pick('puLay', 1), pu: pick('pu', 1), puCover: pick('puCover', 1), fluence: pick('fluence', 1), rods: pick('rods', 1), mount: pick('mount', 1), truss: pick('truss', 1), frets: pick('frets', 1), controls: pick('controls', 1), mini: pick('mini', 1), jack: pick('jack', 1), switch: pick('switch', 1) });
});
for (const shape of ids('shape')) for (const strings of ids('strings')) for (const pu of ids('pu')) for (const puLay of ids('puLay')) for (const truss of ids('truss')) overlaps({ shape, strings, pu, puLay, truss, fluence: ids('fluence')[builds % 4], mount: ids('mount')[builds % 3], controls: '4', mini: 'two' });
if (problems.size) { for (const [k, { v, s }] of problems) console.log(v < 0 ? 'overlap' : v.toFixed(1) + ' mm', k, '#' + D.encode(s)); assert.fail(problems.size + ' overlaps'); }
console.log(`ok, ${builds} builds checked for overlaps`);
