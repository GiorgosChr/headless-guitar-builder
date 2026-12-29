// Builds every option on both body shapes and reports errors, broken geometry and options nobody can reach.
// node .claude/skills/look/sweep.mjs [group ids, e.g. top finish neck]   no ids: everything
import { harness, finish } from './lib.mjs';
const only = process.argv.slice(2), N = 4, t0 = Date.now();
const all = await Promise.all(Array.from({ length: N }, async (_, w) => {
  const p = await harness(); let now = ''; await p.exposeFunction('mark', s => { now = s; }); const errors = []; p.on('pageerror', e => errors.push(now + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(now + ': ' + m.text().slice(0, 300)); });
  const r = await p.evaluate(async ([w, N, only]) => {
    const { GROUPS, normalise, visible, optsFor, defaults } = data, out = { n: 0, bad: [], slow: [] }, all = GROUPS.filter(g => g.opts), choices = all.flatMap(g => g.opts.map(o => ({ [g.id]: o.id }))), chips = all.filter(g => g.ui === 'chips').flatMap(g => g.opts.map(o => ({ [g.id]: o.id }))), worked = [{}];
    const unknown = only.filter(id => !GROUPS.some(g => g.id === id)); if (unknown.length) throw Error('no such group: ' + unknown);
    // a state in which the option can be chosen, changing one or two other options if it has to
    const reach = (g, o, shape) => {
      const at = more => { const s = normalise({ ...defaults(), shape, ...more, [g.id]: o.id }); return s[g.id] === o.id && visible(g, s) && optsFor(g, s).includes(o) && s; };
      for (const more of worked) { const s = at(more); if (s) return s; }
      for (const a of choices) { const s = at(a); if (s) { worked.push(a); return s; } }
      for (const a of chips) for (const b of chips) { const s = at({ ...a, ...b }); if (s) { worked.push({ ...a, ...b }); return s; } }
    };
    const jobs = all.filter(g => !only.length || only.includes(g.id)).flatMap(g => g.opts.flatMap(o => ['boden', 'salen'].map(shape => [g, o, shape])));
    for (const [k, [g, o, shape]] of jobs.entries()) {
      if (k % N !== w) continue; const name = `${g.id}=${o.id} (${shape})`, s = reach(g, o, shape); if (!s) { out.bad.push(name + ' cannot be reached'); continue; }
      await mark(name); const t = performance.now();
      try { viewer.setGuitar(guitar.root, guitar.update(s)); viewer.render(1); guitar.root.traverse(m => { const a = m.geometry?.attributes.position.array; if (a) for (let i = 0; i < a.length; i += 31) if (!Number.isFinite(a[i])) { out.bad.push(`${name} broken geometry in ${m.material.name}`); break; } }); } catch (e) { out.bad.push(`${name} ${e.message}`); }
      const ms = performance.now() - t; if (ms > 1500) out.slow.push(`${name} ${Math.round(ms)} ms`); if (++out.n % 8 === 0) await new Promise(r => setTimeout(r));
    }
    return out;
  }, [w, N, only]);
  return { ...r, errors };
}));
await finish(); const list = k => [...new Set(all.flatMap(r => r[k]))], bad = [...list('bad'), ...list('errors')];
console.log(all.reduce((t, r) => t + r.n, 0), 'builds in', Math.round((Date.now() - t0) / 1000), 's'); if (list('slow').length) console.log('slow:', list('slow').slice(0, 10).join('; ')); console.log(bad.length ? 'PROBLEMS\n' + bad.slice(0, 40).join('\n') : 'all ok'); process.exitCode = +!!bad.length;
