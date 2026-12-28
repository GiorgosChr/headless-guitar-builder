// Page: option panel, camera buttons, history, front/back stills and the build sheet.
import { SECTIONS, GROUPS, WOODS, visible, defaults, normalise, encode, decode, specs, opt, slug } from './data.js';
import { createViewer } from './scene.js';
import { createGuitar } from './guitar.js';
import { loadWoods, woodSwatch } from './woods.js';

const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
GROUPS.find(g => g.id === 'hw').hint ||= 'Applies to the bridge, headpiece or tuners, knobs, jack, screws and strap buttons.';
let S = decode(location.hash), viewer, guitar, L;

// ---- messages ----
let gone;
function say(text, action) { clearTimeout(gone); $('#status').replaceChildren(el('span', { textContent: text }), ...(action ? [el('button', { type: 'button', textContent: action[0], onclick: () => { action[1](); $('#status').replaceChildren(); } })] : [])); gone = setTimeout(() => $('#status').replaceChildren(), action ? 9000 : 4000); }

// ---- history: every change is one browser history entry, so undo is simply "back" ----
let index = history.state?.i ?? 0, last = index, saved = encode(S), timer;
const url = () => location.pathname + location.search + (encode(S) && '#' + encode(S));
function commit() { clearTimeout(timer); if (encode(S) === saved) return; saved = encode(S); history.pushState({ i: last = ++index }, '', url()); arrows(); }
function arrows() { $('#undo').disabled = !index; $('#redo').disabled = index >= last; }
history.replaceState({ i: index }, '', url());
addEventListener('popstate', e => { if (e.state) index = e.state.i; else history.replaceState({ i: last = ++index }, ''); S = decode(location.hash); saved = encode(S); arrows(); sync(); draw(); });
$('#undo').onclick = () => { commit(); history.back(); };
$('#redo').onclick = () => history.forward();
$('#reset').onclick = () => { commit(); S = defaults(); sync(); draw(); if (encode(S) !== saved) { commit(); say('Build reset', ['Undo', () => history.back()]); } };

function set(change, id) { S = normalise({ ...S, ...change }); sync(); draw(); look(id); clearTimeout(timer); timer = setTimeout(commit, 350); }

// ---- option panel: built once, then only updated ----
// options named in each section header; of alternatives (a|b) the first that applies
const HEADS = { Model: ['shape', 'strings', 'multi|fixed'], Body: ['body', 'top'], Finish: ['trans|burst|solid|metal|sparkle|special|customColor|finish', 'edge'], Neck: ['neck'], Fretboard: ['board'], 'Pickups & electronics': ['config2', 'bridgePu'], Hardware: ['hw', 'bridge'], 'Setup & extras': ['gauge', 'tuning'] };
const TYPE = { trans: 'trans', burst: 'burst', metal: 'metal', hw: 'metal', sparkle: 'sparkle', flake: 'sparkle' };
const swatchType = (g, o) => o.id === 'none' ? 'no' : o.rainbow ? 'rainbow' : /coil|cover/.test(o.pk) ? o.pk : /fade|shift|denim|onyx|acrylic/.test(o.mode) ? o.mode : o.mode ? 'multi' : TYPE[g.id] || 'plain';
const swatch = o => { const i = el('i'); o.c.forEach((c, k) => i.style.setProperty('--c' + (k || ''), c)); return i; };
const nameOf = g => g.ui === 'range' ? S[g.id] + ' mm' : g.ui === 'color' ? S[g.id] : opt(S, g.id).name;

let words = [];
const hit = text => words.every(w => text.toLowerCase().includes(w));
// The single change that makes `test` pass: {} if it already does, null if there is none. Lets a search offer options that don't apply yet.
function unlock(test) {
  if (!test || test(S)) return {};
  for (const g of GROUPS) for (const o of g.opts || []) if ((!o.when || o.when(S)) && test({ ...S, [g.id]: o.id })) return { [g.id]: o.id };
  return null;
}
const says = change => Object.entries(change).map(([k, v]) => { const g = GROUPS.find(g => g.id === k); return `Also sets ${g.label.toLowerCase()} to ${g.opts.find(o => o.id === v).name}.`; }).join(' ');

const flat = o => { const c = el('canvas', { width: 3, height: 2 }), g = c.getContext('2d'); g.fillStyle = WOODS[o.wood || o.id].a; g.fillRect(0, 0, 3, 2); return c; };   // without WebGL
const thumbs = new Map(), lazy = new IntersectionObserver(es => es.forEach(async ({ isIntersecting, target: c }) => {
  if (!isIntersecting) return; lazy.unobserve(c);
  const o = c.option, k = JSON.stringify([o.wood || o.id, o.stripes]); if (!thumbs.has(k)) thumbs.set(k, (async () => woodSwatch(o))().catch(() => flat(o)));
  const src = await thumbs.get(k); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0);
}), { rootMargin: '300px' });
let thumbsReady; const woodsLoaded = new Promise(r => { thumbsReady = r; });

const groups = SECTIONS.flatMap(([title, gs]) => gs.map(g => {
  const id = 'o-' + g.id, now = el('b'), peek = el('em'), note = el('small', { hidden: true }), rows = [];
  let input, body;
  if (g.opts && g.ui !== 'select') {
    const named = g.ui === 'swatch' && g.opts.length < 8;
    body = el('div', { className: `opts ${g.ui} ${named ? 'named' : ''}` }, ...g.opts.map(o => {
      const i = el('input', { type: 'radio', name: g.id, value: o.id, onchange: () => pick(g, o) }), l = el('label', {}, i);
      if (g.ui === 'swatch' && !o.wood) { l.className = swatchType(g, o); l.append(swatch(o)); if (named) l.append(el('span', { textContent: o.name })); else i.ariaLabel = o.name; }
      else if (g.ui === 'chips') { if (o.c?.length) l.append(swatch(o)); l.append(o.name); }
      else {
        const c = el('canvas', { width: 3, height: 2, option: o }); if (o.id === 'none') c.className = 'none'; else woodsLoaded.then(() => lazy.observe(c)); l.append(c);
        if (g.ui === 'swatch') { l.className = 'veneer'; i.ariaLabel = o.name; } else l.append(el('span', { textContent: o.name }));
      }
      rows.push({ o, i, l }); return l;
    }));
    if (g.ui === 'swatch') {
      const show = e => { const r = rows.find(r => r.l.contains(e.target)); peek.textContent = r && !r.i.checked ? r.o.name : ''; };
      body.onpointerover = body.onfocusin = show; body.onpointerleave = () => { peek.textContent = ''; };
    }
  } else {
    if (g.ui === 'select') input = el('select', { onchange: () => pick(g, { id: input.value }) }, ...g.opts.map(o => el('option', { value: o.id, textContent: o.name })));
    else input = el('input', { type: g.ui, ...(g.ui === 'range' ? { min: g.min, max: g.max } : {}), oninput: () => pick(g, { id: g.ui === 'range' ? +input.value : input.value }) });
    input.id = id; body = input;
  }
  const label = input ? el('label', { htmlFor: id, textContent: g.label }) : el('span', { textContent: g.label });
  const head = el(input ? 'div' : 'legend', { className: 'name' }, label, ...(g.ui === 'chips' || g.ui === 'select' ? [] : [now, peek]));
  const box = el(input ? 'div' : 'fieldset', { className: 'group' }, head, body, note);
  return { g, title, box, sync() {
    const whole = hit(`${title} ${g.label}`), need = visible(g, S) ? {} : words.length ? unlock(g.when) : null; let any = whole;
    for (const { o, i, l } of rows) { const extra = need && (o.when ? words.length ? unlock(o.when) : o.when(S) ? {} : null : {}); i.checked = visible(g, S) && S[g.id] === o.id; l.hidden = !extra || !(whole || hit(`${g.label} ${o.name}`)); any ||= !l.hidden; }
    if (g.ui === 'select') any ||= g.opts.some(o => hit(`${g.label} ${o.name}`));
    if (input) input.value = S[g.id];
    now.textContent = nameOf(g); if (peek.textContent === now.textContent) peek.textContent = ''; note.textContent = need && Object.keys(need).length ? says(need) : g.hint || ''; note.hidden = !note.textContent; box.hidden = !need || !any;
  } };
}));
const pick = (g, o) => set({ ...unlock(g.when), ...unlock(o.when), [g.id]: o.id }, g.id);

const panes = SECTIONS.map(([title]) => {
  const sum = el('span'), d = el('details', { id: 's-' + slug(title), open: title === 'Model' }, el('summary', {}, el('h2', { textContent: title }), sum), ...groups.filter(p => p.title === title).map(p => p.box));
  const tab = el('button', { type: 'button', textContent: title.split(' & ')[0], onclick: () => { d.open = true; d.scrollIntoView(); d.firstChild.focus({ preventScroll: true }); } });
  $('#sections').append(d); $('#nav div').append(tab);
  return { d, tab, sync() { d.hidden = !groups.some(p => p.title === title && !p.box.hidden); tab.disabled = d.hidden; sum.textContent = HEADS[title].map(ids => ids.split('|').map(id => GROUPS.find(g => g.id === id)).find(g => visible(g, S))).filter(g => g && S[g.id] !== 'none').map(g => nameOf(g).replace(/ \(.*/, '') + (g.id === 'strings' ? '-string' : '')).join(', '); } };
});
function spy() {
  const y = $('#nav').getBoundingClientRect().bottom + 16, on = panes.findLast(p => !p.d.hidden && p.d.getBoundingClientRect().top <= y) || panes[0];
  for (const p of panes) if ((p === on) !== p.tab.hasAttribute('aria-current')) if (p === on) { p.tab.setAttribute('aria-current', 'true'); $('#nav div').scrollLeft = p.tab.offsetLeft - 60; } else p.tab.removeAttribute('aria-current');
}
addEventListener('scroll', spy, { passive: true });

let opened;                                                         // sections open before a search
$('#find').oninput = e => {
  words = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); opened ||= panes.filter(p => p.d.open); sync();
  for (const p of panes) p.d.open = words.length ? !p.d.hidden : opened.includes(p);
  if (words.length) $('#panel').scrollIntoView({ behavior: 'instant' }); else opened = null;
  $('#none').hidden = panes.some(p => !p.d.hidden);
};
$('#panel').onsubmit = e => e.preventDefault();

function sync() {
  groups.forEach(p => p.sync()); panes.forEach(p => p.sync()); spy();
  $('#specs').replaceChildren(...specs(S).map(([t, rows]) => el('section', {}, el('h3', { textContent: t }), el('dl', {}, ...rows.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))))));
}

// ---- 3D view ----
const VIEWS = [['front', 'Front'], ['back', 'Back'], ['hero', 'Angled'], ['bass', 'Bass side'], ['treble', 'Treble side'], ['body', 'Body'], ['bridge', 'Bridge'], ['head', 'Head'], ['heel', 'Neck joint']];
const go = id => viewer?.view(guitar?.root.matrixWorld.determinant() < 0 && { bass: 'treble', treble: 'bass' }[id] || id);   // mirrored when left-handed
$('#views').append(...VIEWS.map(([id, name]) => el('button', { type: 'button', textContent: name, onclick: () => go(id) })));
for (const b of $$('#stills button')) b.onclick = () => go(b.dataset.view);
// Ray-traced photo of the current view. Anything that moves or changes the guitar ends it.
const photoBar = on => { $('#photo').hidden = !on; $('#views').hidden = on; };
$('#views').append(el('button', { type: 'button', id: 'snap', textContent: 'Photo', title: 'Ray-trace this view for the most realistic picture', onclick: () => {
  photoBar(true); $('#hint').className = 'done'; $('#traced').removeAttribute('value'); $('#keep').disabled = true; $('#photo label').textContent = 'Ray tracing';
  viewer.photo(p => { photoBar(p !== null); if (p !== null) { $('#traced').value = p; $('#keep').disabled = false; if (p === 1) $('#photo label').textContent = 'Photo ready'; } }).catch(e => { console.error(e); viewer.endPhoto(); photoBar(false); say("Couldn't ray-trace this view."); });
} }));
$('#leave').onclick = () => { viewer.endPhoto(); photoBar(false); };
$('#keep').onclick = async () => save(await viewer.photoBlob(), file('png'));

const press = key => $('#canvas').dispatchEvent(new KeyboardEvent('keydown', { key })), level = $('#level');
$('#closer').onclick = () => press('+'); $('#further').onclick = () => press('-'); $('#fit').onclick = () => viewer?.view('hero', { keep: true });
level.oninput = () => viewer.setZoom(level.value / 100);

let queued = 0;
function draw() {
  if (!guitar || queued) return;
  queued = requestAnimationFrame(() => { queued = 0; try { L = guitar.update(S); viewer.setGuitar(guitar.root, L); stills(); } catch (e) { console.error(e); say("Couldn't draw that combination. Undo it or pick another option."); } });
}

// Moves the camera only when the changed part is out of frame or on the far side, and never while the user is steering.
const onBack = test => () => test.test(S.rear) ? 0 : 1;
const LOOK = [   // option groups, view that shows them, side that carries them (1 front, -1 back, 0 either), point to look for
  ['rear cover tremCover neck profile neckFin', 'back', () => -1, () => [0, 120, -20]],
  ['body pieces ash', 'back', () => S.topType === 'none' ? 0 : -1, () => [0, 60, -20]],
  ['joint', 'heel', () => -1, () => [0, 170, -30]],
  ['jack', () => ({ side: 'treble', 'front-flush': 'body' }[S.jack] || (viewer.setZoom ? 'jack' : 'back')), () => ({ side: 0, 'front-flush': 1 }[S.jack] ?? -1), () => S.jack === 'side' || S.jack === 'front-flush' ? [L.jack.x, L.jack.Y, -20] : [L.backJack.x, L.backJack.Y, -42]],
  ['side', 'bass', () => 0, () => [-30, L.end + 120, 8]],
  ['tip head overlay headFin trc hpiece tuners buttons nut', 'head', () => 1, () => [0, L.nut.Y + 12, 8]],
  ['board treat frets wire inlay inlayMat boardBind scallop', 'front', () => 1, () => [0, L.end + 120, 10]],
  ['bridge', 'bridge', () => 1, () => [0, 0, 14]],
  ['config2 bridgePu neckPu puColor puTint poles mount controls switch mini knob guard', 'body', () => 1, () => [30, 70, 5]],
  ['finish trans burst solid metal sparkle special customColor customKind', 'front', onBack(/^match-top/), () => [0, 60, 0]],
  ['cali caliW edge edgeW', 'front', onBack(/with-bursts/), () => [0, 60, 0]],
  ['topType top grade match binding fhole splat splatStyle flake flakeStyle', 'front', () => 1, () => [0, 60, 0]],
];
let steering = false;
function look(id) {
  const rule = LOOK.find(([ids]) => ids.split(' ').includes(id)); if (!rule || !L || steering) return;
  const [, view, side, at] = rule, { camera } = viewer, p = camera.position.clone(), faces = -camera.getWorldDirection(p).z; p.set(...at()).applyMatrix4(guitar.root.matrixWorld).project(camera);
  if (side() * faces < 0 || Math.max(Math.abs(p.x), Math.abs(p.y)) > 1) go(view.call ? view() : view);
}

// Front and back stills: refreshed once changes settle
let settle; const shots = {};
function stills() {
  clearTimeout(settle); settle = setTimeout(async () => {
    if (steering) return stills();
    for (const side of ['front', 'back']) {
      await new Promise(r => setTimeout(r, 40));
      const c = await viewer.capture({ view: side, width: 700, height: 1600, background: null }), blob = await new Promise(r => c.toBlob(r)), old = shots[side]; shots[side] = URL.createObjectURL(blob);
      for (const i of $$(`img[data-side=${side}]`)) { i.src = shots[side]; } if (old) setTimeout(() => URL.revokeObjectURL(old), 1000);
    }
  }, 400);
}

async function boot() {
  const off = text => { $('#loading').className = 'off'; $('#loading').textContent = text; $('#hint').hidden = true; thumbsReady(); for (const b of $$('#views button, #stills button, #zoom button, #png')) b.disabled = true; };
  if (!document.createElement('canvas').getContext('webgl2')) return off("The 3D view needs WebGL 2, which this browser doesn't offer. You can still choose options and save the build sheet.");
  const canvas = $('#canvas'), step = () => { $('#progress').value++; };
  try {
    viewer = await createViewer(canvas); step(); theme(); await loadWoods(); step(); thumbsReady();
    guitar = createGuitar(); L = guitar.update(S); viewer.setGuitar(guitar.root, L); step(); stills();
  } catch (e) { console.error(e); return off("The 3D view couldn't start. Reload to try again. You can still choose options and save the build sheet."); }
  $('#loading').remove();
  for (const [on, off_] of [['pointerdown', 'pointerup'], ['pointerdown', 'pointercancel']]) { canvas.addEventListener(on, () => { steering = true; }); addEventListener(off_, () => { steering = false; }); }
  for (const e of ['pointerdown', 'wheel', 'keydown']) canvas.addEventListener(e, () => $('#hint').classList.add('done'), { once: true, passive: true });
  if (viewer.setZoom) { level.hidden = false; level.value = viewer.zoomLevel * 100; viewer.onzoom = z => { if (!level.matches(':active')) level.value = z * 100; }; }
  viewer.onError = () => say('The 3D view stopped.', ['Reload', () => location.reload()]);
}

// ---- buttons ----
let dark = matchMedia('(prefers-color-scheme: dark)').matches;
function theme() { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; $('#theme').textContent = dark ? 'Light' : 'Dark'; viewer?.setBackground(dark ? 'dark' : 'light'); }
$('#theme').onclick = () => { dark = !dark; theme(); };
$('#link').onclick = () => { commit(); navigator.clipboard.writeText(location.href).then(() => say('Link copied'), () => say('Copy the address from the address bar to share this build')); };
$('#toSheet').onclick = () => $('#sheet').scrollIntoView();
$('#print').onclick = () => print();
const save = (blob, name) => { const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const file = ext => `${S.shape}-${S.strings}-string.${ext}`;
$('#txt').onclick = () => { commit(); save(new Blob([specs(S).map(([t, r]) => `${t}\n${r.map(([a, b]) => `  ${a}: ${b}`).join('\n')}`).join('\n\n') + `\n\n${location.href}\n`], { type: 'text/plain' }), file('txt')); };
$('#png').onclick = async e => { const b = e.target; b.disabled = true; b.textContent = 'Rendering'; await new Promise(r => setTimeout(r, 30)); try { save(await sheet(), file('png')); say('Image saved'); } catch (e) { console.error(e); say("Couldn't save the image"); } b.disabled = false; b.textContent = 'Save image'; };

// One image: front, back and the full spec list
async function sheet() {
  const H = 2800, W = 1200, m = 110, col = 760, c = el('canvas', { width: W * 2 + col * 2 + m * 4, height: H + m * 2 }), g = c.getContext('2d'), rows = specs(S), font = (px, w = 400) => `${w} ${px}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  g.fillStyle = '#e3e3e1'; g.fillRect(0, 0, c.width, c.height);
  for (const [i, view] of ['front', 'back'].entries()) g.drawImage(await viewer.capture({ view, width: W, height: H, background: null }), m + i * W, m, W, H);
  const x0 = m * 2 + W * 2, total = rows.reduce((a, [, r]) => a + 2.4 + r.length, 0), line = Math.min(54, (H - 140) * 2 / (total + 12)), px = line * .52; let x = x0, y = m + 60;
  g.fillStyle = '#1a1b1d'; g.font = font(64, 600); g.fillText('Build sheet', x, y); y += 110; const top = y;
  for (const [t, r] of rows) {
    if (x === x0 && y + (r.length + 1) * line > m + H) { x += col + m; y = top; }
    g.fillStyle = '#1a1b1d'; g.font = font(px * 1.25, 600); g.fillText(t, x, y); g.fillRect(x, y + line * .3, col, 2); y += line * 1.2;
    for (const [a, b] of r) { g.font = font(px); g.fillStyle = '#56585c'; g.fillText(a, x, y, col * .42); g.fillStyle = '#1a1b1d'; g.fillText(b, x + col * .45, y, col * .55); y += line; }
    y += line * 1.2;
  }
  return new Promise(r => c.toBlob(r, 'image/png'));
}

theme(); arrows(); sync();
$('#hint').textContent = matchMedia('(pointer: coarse)').matches ? 'Drag to spin, pinch to zoom' : 'Drag to spin, scroll to zoom';
boot();
