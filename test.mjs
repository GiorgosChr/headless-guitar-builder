// node test.mjs
import assert from 'node:assert/strict';
import * as D from './js/data.js';
import { layout } from './js/layout.js';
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
// bad links fall back; headless bridges never survive a switch to headed
assert.deepEqual(D.decode('#body=nope&edgeW=999&customColor=red&zzz=1'), d);
assert(!/headless/.test(D.normalise({ config: 'headed' }).bridge));
// real scale lengths, square perpendicular fret, 12th fret halfway
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, `${a} != ${b}`);
const L = layout(D.normalise({ multi: '27-25.5', perp: '9' })), n = L.n - 1;
near(L.strings[0].nut[1] - L.strings[0].saddle[1], 27 * 25.4); near(L.strings[n].nut[1] - L.strings[n].saddle[1], 25.5 * 25.4);
near(L.fretAt(9, -20), L.fretAt(9, 20)); near(L.fretAt(12, L.strings[0].at(L.strings[0].nut[1] - 13.5 * 25.4)[0]), L.strings[0].nut[1] - 13.5 * 25.4);
const F = layout(D.normalise({ scaleType: 'fixed', fixed: '25.5' })); near(F.fretAt(0, -20), F.fretAt(0, 20)); near(F.strings[0].saddle[1], 0);
console.log('ok');
