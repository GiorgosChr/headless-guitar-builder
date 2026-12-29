// Body finish as baked textures. Two passes per face: the bare wood (cached), then everything that is sprayed on it.
import * as THREE from 'three';
import { opt } from './data.js';
import { FRAME, BODY_T } from './layout.js';
import { bake, lru, getBakeRenderer } from './bake.js';
import { WOOD_GLSL, woodUniforms, woodMaterial } from './woods.js';
import * as surface from './surface.js';

const MODES = ['natural', 'trans', 'burst', 'fade', 'denim', 'onyx', 'solid', 'metal', 'sparkle', 'shift', 'crackle', 'swirl', 'camo', 'acrylic', 'splat', 'carbon'];
const TEXTURED = ['metal', 'sparkle', 'shift', 'crackle', 'acrylic', 'splat', 'carbon'], FACES = ['top', 'back', 'side'];
const CALI = ['none', 'california', 'reverse-california', 'summer-california', 'summer-reverse-california'], EDGE = ['none', 'black-burst', 'translucent-black-burst', 'reverse-translucent-black-burst', 'white-burst', 'honey-burst'];
const PPM = matchMedia('(pointer: coarse)').matches ? 4.5 : 7, frame = new THREE.Vector4(FRAME.x0, FRAME.y0, FRAME.w, FRAME.h), BLACK = '#0d0d0f', WHITE = '#e6e8e8';
const lin = h => new THREE.Color(h), flat = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); flat.needsUpdate = true;

// { mode, c, ...flags } of the chosen finish
function lookOf(s) {
  if (s.finish === 'natural') return { mode: 'natural', c: [] };
  if (s.finish === 'custom') return { mode: { translucent: 'trans', solid: 'solid', metallic: 'metal' }[s.customKind], c: [s.customColor] };
  const o = opt(s, s.finish); return { ...o, mode: o.mode || s.finish };
}

// ---- body outline: rim texture (at equal steps along the edge: x, Y, how far the facets lower the top there, width of the edge treatment) and a field over FRAME: R signed distance to the edge, G the same without creases (bursts), B position along the rim ----
const FIELD = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { line: { value: null }, frame: { value: frame }, len: { value: 1 } }, vertexShader: 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  // G is an inverse-power mean over the whole edge: equal to the distance next to a straight edge, smooth everywhere else
  fragmentShader: `precision highp sampler2D; in vec2 vUv; out vec4 o; uniform sampler2D line; uniform vec4 frame; uniform float len;
    void main(){ vec2 p = frame.xy + vUv * frame.zw; int n = textureSize(line, 0).x; float d = 1e9, s = 0., u = 0., st = len / float(n); bool inside = false; vec2 a = texelFetch(line, ivec2(n - 1, 0), 0).xy;
      for (int i = 0; i < n; i++) { vec2 b = texelFetch(line, ivec2(i, 0), 0).xy, e = b - a, w = p - a; float t = clamp(dot(w, e) / dot(e, e), 0., 1.), q = dot(w - e * t, w - e * t); if (q < d) { d = q; u = (float(i) - 1. + t) * st; } vec2 m = p - (a + b) * .5; float k = dot(m, m) + .01; s += st / (k * k); if ((a.y > p.y) != (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside; a = b; }
      d = sqrt(d) * (inside ? 1. : -1.); o = vec4(d, mix(d, pow(s * .63662, -1. / 3.), smoothstep(2., 7., d)), u, 1.); }` });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), FIELD), stage = new THREE.Scene().add(quad), eye = new THREE.Camera(), shapes = lru(3);
const shapeOf = (s, L) => shapes(L.outlineKey + s.edges, () => {
  const { frame: F, rails: { top } } = surface.bodySurface(s, L), widthAt = t => { let j = F.s.findIndex(v => v > t); if (j < 0) j = F.m; const a = F.s[j - 1], f = (t - a) / ((F.s[j] ?? F.len) - a); return top.w[j - 1] + (top.w[j % F.m] - top.w[j - 1]) * f; };
  const P = L.outline, at = [0]; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; at.push(at[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
  const len = at.at(-1), n = Math.round(len / 1.5), a = new Float32Array(n * 4);
  for (let i = 0, j = 0; i < n; i++) { const t = i / n * len; while (at[j + 1] < t) j++; const f = (t - at[j]) / (at[j + 1] - at[j]), p = P[j], q = P[(j + 1) % P.length]; const x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f; a.set([x, y, -top.base(x, y), widthAt(t)], i * 4); }
  const line = new THREE.DataTexture(a, n, 1, THREE.RGBAFormat, THREE.FloatType); line.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(FRAME.w * 1.5, FRAME.h * 1.5, { type: THREE.HalfFloatType, depthBuffer: false }), r = getBakeRenderer(), old = r.getRenderTarget();
  FIELD.uniforms.line.value = line; FIELD.uniforms.len.value = len; r.setRenderTarget(rt); r.render(stage, eye); r.setRenderTarget(old);
  return { len, uniforms: { field: rt.texture, line, len, frame }, dispose() { rt.dispose(); line.dispose(); } };
});

const COMMON = `
const vec3 LUM = vec3(.3, .6, .1);
uniform sampler2D field, line; uniform vec4 frame; uniform int face; uniform float len, bindW, bindH;
vec4 rim(float u){ int n = textureSize(line, 0).x; float x = fract(u) * float(n); int i = int(x) % n; return mix(texelFetch(line, ivec2(i, 0), 0), texelFetch(line, ivec2((i + 1) % n, 0), 0), fract(x)); }
float under = 0.;                                                         // on the sides: mm below the edge of the top, facets included
vec3 onSide(vec2 p, out vec2 T){ float u = p.x / len; T = normalize(rim(u + 1.5 / len).xy - rim(u - 1.5 / len).xy); vec4 r = rim(u); under = ${BODY_T}. - p.y - r.z; return vec3(r.xy, ${BODY_T}. - p.y); }
vec3 edgeAt(vec2 q){ return texture(field, (q - frame.xy) / frame.zw).rgb; }`;

// ---- pass 1: colour (alpha = roughness) and normal of the bare wood ----
const BARE = WOOD_GLSL + COMMON + `
uniform vec3 edges; uniform vec4 stripe[2]; uniform int lay, blank, capped, ash, koa; uniform ivec2 ashOn; uniform float amt, neckHalf, capT;
// How deep the edge treatment (edges: width, depth, exponent; 0 = chamfer) has cut into the top at q. sunk: how far the facet lowers the rim there, fading out inwards
float cutAt(vec2 q, out float sunk){
  float d = edgeAt(q).r; vec4 r = rim(texelFetch(field, ivec2((q - frame.xy) / frame.zw * vec2(textureSize(field, 0))), 0).b / len); float t = clamp(1. - d / r.w, 0., 1.), k = r.w / edges.x, a = edges.y * (edges.z > 2.1 ? sqrt(k) : k);
  sunk = r.z * t; return edges.z == 0. ? a * t : a * (1. - pow(1. - pow(t, edges.z), 1. / edges.z));
}
void bake(vec2 p){
  vec2 q = p, T = vec2(1., 0.); float z = face == 1 ? ${BODY_T}. : 0., cut = 0., sunk = 0., glue = 9., lean = 1., k = 1., r; int slot = 0; vec3 P, c, n;
  if (face == 2) { vec3 o = onSide(p, T); q = o.xy; z = o.z; cut = under; } else if (face == 0) { cut = cutAt(q, sunk); z = cut + sunk; }
  if (capped == 1 && face != 1 && cut < capT) {
    float x = abs(q.x); slot = 1; k = amt; P = vec3(lay == 1 ? vec2(q.x + 85., q.y) : lay == 2 ? vec2(x * .82 + q.y * .57, q.y * .82 - x * .57) : vec2(x, q.y), cut);
    if (lay != 1) { glue = x * 1.6; lean = q.x < 0. ? -1. : 1.; }
  } else if (face == 1 && abs(q.x) < neckHalf) {                  // neck-through: the neck blank runs down the back
    float f = abs(q.x) / neckHalf; slot = 1; P = vec3(q, 0.); glue = (1. - f) * neckHalf;
    for (int i = 0; i < 2; i++) if (stripe[i].y > 0.) { if (f >= stripe[i].x && f < stripe[i].y) slot = i + 2; glue = min(glue, min(stripe[i].x > 0. ? abs(f - stripe[i].x) : 9., abs(f - stripe[i].y)) * neckHalf); }
  } else {
    float x = q.x; if (blank == 0) { glue = abs(x); if (x > 0.) q.y += 260.; x += x < 0. ? 173. : 24.; } else if (blank == 1) x += 40.; else { glue = abs(abs(x) - 48.); x += x < -48. ? 211. : x > 48. ? 331. : 0.; }
    if (neckHalf > 0.) glue = abs(abs(q.x) - neckHalf); P = vec3(x, q.y, z);
  }
  if (koa == 1) { vec3 e = edgeAt(q); if (face == 2 ? cut < bindH : e.r < bindW) { slot = 2; glue = 9.; P = vec3((face == 2 ? 0. : e.r) + 9., face == 2 ? p.x : e.b, cut); } }
  if (capped == 1 && slot < 2 && face != 1) glue = min(glue, abs(cut - capT));                    // glue line under the top
  wood(slot, P, k, c, n, r); n.xy *= lean;
  if (ash > 0 && (slot == 0 ? ashOn.x : slot == 1 ? ashOn.y : 0) == 1) { float l = dot(c, LUM), g = smoothstep(.6, .24, l); c = ash == 1 ? mix(vec3(.34, .29, .235) * (.7 + .5 * l), vec3(.075, .058, .046), g) : ash == 2 ? mix(vec3(.02, .021, .023), vec3(.004), g) : c * vec3(1.05, .9, .68); }
  if (face == 2) { c *= 1. - .24 * T.x * T.x; n = normalize(vec3(dot(n.xy, T), n.x * .4, n.z)); }   // end grain is darker
  outColor = c * (1. - .4 * smoothstep(.17, .05, glue)); outAlpha = r; outNormal = n * .5 + .5;
}`;

// ---- pass 2: stain, California burst, flakes, edge burst, splatter, binding ----
const FINISH = COMMON + `
uniform sampler2D woodC, woodN; uniform vec3 C[4], splatC, flakeC, bindC; uniform int mode, nC, alt, cali, edge, bind, splat, flake; uniform float caliW, edgeW, wet, metalAmt;
vec3 H(vec2 c, float s){ uvec3 v = uvec3(ivec3(ivec2(floor(c)), int(s))) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return vec3(v) * 2.3283064e-10; }
float N(vec2 p, float s){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(H(i, s).x, H(i + vec2(1., 0.), s).x, f.x), mix(H(i + vec2(0., 1.), s).x, H(i + 1., s).x, f.x), f.y); }
float fbm(vec2 p, float s){ return N(p, s) * .55 + N(p * 2.1 + 7., s + 1.) * .28 + N(p * 4.3 + 3., s + 2.) * .17; }
vec4 cell(vec2 p, float s){ vec2 i = floor(p); vec4 r = vec4(9., 9., 0., 0.); for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) { vec2 c = i + vec2(a, b); vec3 h = H(c, s); float d = length(c + h.xy - p); if (d < r.x) r = vec4(d, r.x, h.z, fract(h.x * 57. + h.y * 91.)); else if (d < r.y) r.y = d; } return r; }
vec3 blend(vec3 a, vec3 b, float t){ return exp(mix(log(a + .003), log(b + .003), t)) - .003; }                     // mixes dye concentrations
vec3 tilted(vec2 h, float a){ float r = sqrt(-2. * log(max(h.x, .002))) * a, t = h.y * 6.2832; return normalize(vec3(r * cos(t), r * sin(t), 1.)); }
vec3 hue(float h){ return clamp(abs(fract(h + vec3(0., 2., 1.) / 3.) * 6. - 3.) - 1., 0., 1.); }
// Dye absorbs light on its way in and out of the wood; dark figure drinks more of it
float mean, near;                                                                                       // luminance of the whole board, and of the wood around this point
vec3 stain(vec3 w, vec3 c, float rel, float k){
  float r = min(rel, 1.15); vec3 s = c * pow(clamp(w / vec3(.8, .64, .4), .02, 1.3), vec3(.32)) * pow(clamp(mean / .66, .05, 1.), .35) * pow(vec3(max(r, .05)), vec3(.95, 1.3, 1.4)) * pow(clamp(c / .8, .004, .97), vec3(k * 1.5 * (1. - r))) * mix(1., smoothstep(.66, 1.05, dot(w, LUM) / near), k * .5);          // the last factor is the dark dye left in the figure after sanding back
  return mix(s, w * .9, .4 * smoothstep(.45, .75, dot(c, LUM)));                                                     // pale stains let the wood through
}
// Paint flung from a brush: long thin lines broken into dashes, and droplets
float fling(vec2 p, float s){
  float m = 0.;
  for (int j = 0; j < 34; j++) { float i = float(j); vec3 a = H(vec2(i, 1.), s), b = H(vec2(i, 2.), s); float t = (a.z < .68 ? .9 : -.75) + (b.x - .5) * .9; vec2 e = vec2(cos(t), sin(t)), r = p - vec2(a.x * 360. - 180., a.y * 440. - 110.);
    float x = dot(r, e), y = dot(r, vec2(-e.y, e.x)) + x * x * (b.y - .5) * .0024, l = 110. + 230. * b.z; if (abs(y) > 3. || abs(x) > l) continue; float w = (.2 + 1.5 * b.y * b.y * b.y) * (.25 + 1.3 * N(vec2(x * .16, i), s + 3.)) * smoothstep(l, l * .6, abs(x)) * smoothstep(.16, .3, N(vec2(x * .045, i + 9.), s + 4.)); if (w > .05) m = max(m, smoothstep(w + .1, w - .1, abs(y))); }
  vec4 a = cell(p / 8., s), b = cell(p / 2.8, s + 5.); float g = N(p * .02, s + 6.); if (a.z > .8) m = max(m, smoothstep(.02, -.02, a.x - .03 - .15 * a.w * a.w)); if (b.z > 1.12 - g * .42) m = max(m, smoothstep(.05, -.05, b.x - .08 - .2 * b.w * b.w)); return m;
}
void bake(vec2 p){
  ivec2 px = ivec2(gl_FragCoord.xy); vec4 wc = face == 3 ? vec4(.5) : texelFetch(woodC, px, 0); vec3 w = wc.rgb, up = vec3(0., 0., 1.), n = face == 3 ? up : texelFetch(woodN, px, 0).xyz * 2. - 1., grain = n;
  vec2 q = p, T; float d = 0., db = 0., z = 0., rough = wc.a, metal = 0.;
  if (face == 2) { vec3 o = onSide(p, T); vec2 out2 = vec2(T.y, -T.x); if (edgeAt(o.xy + out2 * 3.).r > 0.) out2 = -out2; z = under; q = o.xy + out2 * z; } else if (face == 3) d = db = 400.; else { vec3 e = edgeAt(p); d = e.r; db = max(e.g, 0.); }
  near = dot(textureLod(woodC, gl_FragCoord.xy / vec2(textureSize(woodC, 0)), 6.5).rgb, LUM); mean = mix(dot(textureLod(woodC, vec2(.5), 99.).rgb, LUM), near, .35); float rel = face == 3 ? 1. : dot(w, LUM) / mean, k = mode == 1 && alt == 1 ? 1.7 : 1.;
  vec3 bare = mix(w * 1.05 + .008, pow(w, vec3(1.1, 1.14, 1.2)) * vec3(.97, .94, .88), wet), col = bare, clear = mix(vec3(dot(bare, LUM)), bare, .74) * mix(1., smoothstep(.1, 1., rel), .5);
  float along = smoothstep(195., -5., q.y + q.x * .12);                                                              // fades: 0 at the neck, 1 at the tail
  if (mode == 1) col = stain(w, C[0], rel, k);
  else if (mode == 2) col = stain(w, db > 40. ? blend(C[1], C[0], smoothstep(40., 92., db)) : blend(C[2], C[1], smoothstep(2., 42., db)), rel, 1.);
  else if (mode == 3) col = blend(alt == 1 ? clear : stain(w, C[0], rel, 1.), stain(w, C[1], rel, 1.), along);
  else if (mode == 4) col = mix(mix(vec3(dot(bare, LUM)), bare, .5) * .92 + .01, C[0] * (.25 + .6 * min(rel, 1.)), smoothstep(1.18, .84, rel) * .95);
  else if (mode == 5) { col = mix(vec3(.007, .007, .008), nC > 1 ? mix(C[0], C[1], along) : C[0], smoothstep(.86, .45, rel)); }
  else if (mode == 6) col = C[0] * (.985 + .03 * fbm(q * .02, 1.));
  else if (mode == 7 || mode == 9) { vec3 h = H(q / .17, 21.); n = tilted(h.xy, .075); col = C[0] * (.86 + .28 * h.z); metal = metalAmt; rough = .36; }
  else if (mode == 8) { vec4 f = cell(q / .62, 22.); float h = fract(f.z * 37. + f.w * 11.); vec3 c = nC > 1 ? mix(C[0], C[1], smoothstep(.35, .65, fbm(q * .012, 2.))) : C[0]; n = tilted(f.zw, .27); col = mix(c, hue(h) * .8 + .08, alt == 1 ? .3 + .35 * f.z : 0.) * (alt == 1 ? .12 + 2. * f.w * f.w * f.w : .45 + 1.1 * f.w); col = mix(c * .35, col, smoothstep(.02, .16, f.y - f.x)); metal = .95; rough = .22; }
  else if (mode == 10) {
    vec2 g = q + 7. * vec2(fbm(q * .09, 3.), fbm(q * .09 + 50., 3.)) + 2.2 * vec2(N(q * .45, 5.), N(q * .45 + 20., 5.)); vec4 a = cell(g / 25., 6.), b = cell(g / 9., 7.); float r = smoothstep(.42, .62, N(q * .016, 8.)), e = min((a.y - a.x) * 25. - 3.2, (b.y - b.x) * 9. - mix(-.4, 1.9, r)), t = clamp((q.y + 90.) / 300., 0., 1.) * float(nC - 2);
    vec3 base = nC > 2 ? mix(C[1 + int(t)], C[min(nC - 1, 2 + int(t))], smoothstep(.3, .7, fract(t))) : C[1]; col = mix(base, C[0], smoothstep(-.12, .12, e)); n = normalize(vec3(-vec2(dFdx(e), dFdy(e)) * exp(-e * e * 9.) * 1.6, 1.)); rough = .45;
  } else if (mode == 11) {
    vec2 g = q * .0085; for (int i = 0; i < 3; i++) g += 1.05 * vec2(N(g * 1.6 + float(i) * 5.2, 9.) - .5, N(g * 1.6 + 31. + float(i) * 3.1, 9.) - .5); float v = (g.x * 1.1 + g.y * .8) * 2.6, f = fract(v), e = fwidth(v) * .8; vec3 l = C[nC - 1];
    #define band(a, b) (smoothstep(a - e, a + e, f) * (1. - smoothstep(b - e, b + e, f)))
    col = mix(C[0], l, band(.5, .555)); col = mix(col, C[1], band(.555, .76)); col = mix(col, l, band(.76, .8)); col = mix(col, C[1], band(.88, .905)); col = mix(col, l, band(.955, .975));
  } else if (mode == 12) { vec2 g = alt == 1 ? floor(q / 4.) * 4. : q; float a = fbm(g * .034, 10.), b = fbm(g * .04 + 40., 10.), e = fbm(g * .05 + 80., 10.); col = b > .56 ? C[2] : a > .5 ? C[1] : e > .62 ? C[3] : C[0]; }
  else if (mode == 13) { vec4 f = cell(q / 15., 11.), g = cell(q / 6. + 9., 12.); n = normalize(tilted(f.zw, .16) + tilted(g.zw, .07)); col = C[0] * (.6 + .5 * f.w + .2 * g.w); col = mix(col, vec3(.85), .3 * smoothstep(.05, 0., f.y - f.x)); metal = .55; rough = .16; }
  else if (mode == 14) { float a = fling(q, 37.); n = up; col = mix(C[0], C[1], a); rough = mix(.5, .3, a); if (nC > 2) col = mix(col, C[2], fling(q + 7., 47.)); }
  else if (mode == 15) { vec2 g = q / 2.1, f = fract(g) - .5; ivec2 i = ivec2(floor(g)); bool warp = ((i.x + i.y) & 3) < 2; float u = warp ? f.x : f.y, v = warp ? f.y : f.x, h = H(vec2(floor((warp ? q.x : q.y) * 7.), warp ? i.y : i.x), 13.).x; vec2 t = vec2(u * .8 + (h - .5) * .2, v * .22); n = normalize(vec3(warp ? t : t.yx, 1.)); col = mix(C[0], C[1], .2 + .5 * h) * (1. - 1.5 * u * u) * (warp ? 1. : .72); metal = .75; rough = .34; }
  if (mode == 6 || mode == 11 || mode == 12) n = up;

  float dust = H(q * 6., 14.).x - .5, a = cali == 0 ? 1. : cali == 1 || cali == 3 ? smoothstep(caliW * 1.12, caliW * .16, db) : smoothstep(caliW * .1, caliW * 1.05, db);
  if (cali > 2) clear = bare * vec3(1.02, .7, .34);                                                                   // summer: amber instead of clear
  if (mode > 0 && mode < 5) col = blend(clear, col, a); else if (cali > 0) { a = clamp(a + dust * .5 * a * (1. - a), 0., 1.); col = mix(clear, col, a); n = normalize(mix(grain, n, a)); metal *= a; }

  if (flake > 0 && face == 0) {                                                                                       // voids in the wood filled with metal flake
    float v = fbm(q * vec2(.021, .012) + 11., 15.) + (N(q * .3, 16.) - .5) * .035 + (1. - rel) * .02, s = flake == 2 ? max(.049 - abs(v - .5), v - .665) : min(.016 - abs(v - .5), (N(q * .02, 17.) - .45) * .1), m = smoothstep(-.003, .003, s); vec4 f = cell(q / .95, 18.);
    col = mix(col * mix(1., .4, smoothstep(-.016, -.002, s)), flakeC * (.35 + 1.4 * f.w), m); n = normalize(mix(n, tilted(f.zw, .32), m)); metal = mix(metal, 1., m); rough = mix(rough, .2, m);
  }
  float t = 1. - exp(-4.5 * exp(-pow(db / (.52 * edgeW), 2.))); t = clamp(t + dust * .3 * t * (1. - t), 0., 1.);
  if (edge == 1 || edge == 4) { col = mix(col, edge == 1 ? vec3(.0045, .0045, .005) : vec3(.8, .81, .8), t); n = normalize(mix(n, up, t)); metal *= 1. - t; rough = mix(rough, .5, t); }
  else if (edge == 2) col *= exp(-3.4 * t); else if (edge == 3) col *= exp(-2.9 * smoothstep(edgeW * .4, edgeW * 2.1, db)); else if (edge == 5) col *= pow(vec3(.86, .4, .08), vec3(t));
  if (splat > 0) { float m = fling(q, 63.); col = mix(col, splatC, m); metal *= 1. - m; if (splat == 2) n = normalize(vec3(mix(n.xy, -vec2(dFdx(m), dFdy(m)) * 1.4, max(m, step(.001, fwidth(m)))), 1.)); else n = normalize(mix(n, up, m)); }
  float b = face == 0 ? d : z, bw = face == 0 ? bindW : bindH;
  if (bind > 0 && face != 1 && face != 3) {
    if (b < bw) { n = bind == 1 ? grain : up; metal = 0.; col = bind == 1 ? bare : bind == 2 ? bindC : bind == 3 ? vec3(mod(floor(b / bw * 5.), 2.) < 1. ? .012 : .78) : mix(hue(.36 + .5 * fbm(q * .16, 19.)), vec3(.62, .72, .68), .62) * (.45 + .7 * fbm(q * .5, 20.)); }
    col *= 1. - .6 * smoothstep(.2, .06, abs(b - bw));
  }
  outColor = col; outNormal = n * .5 + .5; outOrm = vec3(1., rough, metal);
}`;

// ---- options -> uniforms ----
const COATS = { gloss: { clearcoat: 1, clearcoatRoughness: .03 }, satin: { clearcoat: .9, clearcoatRoughness: .37 }, raw: { clearcoat: 0, clearcoatRoughness: .5 }, oil: { clearcoat: .3, clearcoatRoughness: .46 } }, WET = { gloss: 1, satin: .85, raw: .15, oil: .8 };
const coatOf = (s, top) => ({ 'clear-gloss': 'gloss', 'satin-matte': 'satin', 'ultra-thin-raw-tone-satin': 'raw', 'tung-oil': 'oil', 'gloss-top-raw-tone-body': top ? 'gloss' : 'raw', 'gloss-top-tung-oil-body': top ? 'gloss' : 'oil' })[s.coat];
const BIND = { 'natural-top-wood': [1, 3, 0], 'natural-top-wood-on-bevel': [1, 0, 0], 'deep-natural-top-wood': [1, 6, 7], 'multi-layer': [3, 3.4, 6.35], black: [2, 2.2, 6.35, '#121214'], white: [2, 2.2, 6.35, '#e9e8e3'], cream: [2, 2.2, 6.35, '#e4d2a2'], abalone: [4, 3, 0], 'flamed-koa': [1, 3.4, 6.35] };
const colours = F => { const c = F.c.slice(0, 4).map(lin); return { mode: MODES.indexOf(F.mode), C: [0, 1, 2, 3].map(i => c[i] || c[0] || lin('#808080')), nC: c.length, alt: +!!(F.deep || F.rainbow || F.clear || F.digital), metalAmt: /pearl|white/i.test(F.name) ? .5 : F.mode === 'shift' ? .92 : .85 }; };
// The finish of one face (0 top, 1 back, 2 sides), following the rear option
function plan(s, face) {
  let F = lookOf(s), edge = s.edge, cali = F.mode === 'natural' ? 'none' : s.cali; const r = s.rear;
  if (face && r !== 'match-top-with-bursts') {
    cali = edge = 'none'; const paint = h => ({ mode: 'solid', c: [h] });
    if (r === 'natural-clear') F = { mode: 'natural', c: [] }; else if (r === 'black-back-sides') F = paint(BLACK); else if (r === 'white-back-sides') F = paint(WHITE);
    else if (r === 'black-sides-w-black-burst-back') { if (face === 2) F = paint(BLACK); else { F = { mode: 'natural', c: [] }; edge = 'black-burst'; } }
  }
  return { F, cali, edge };
}
const regionOf = (face, g) => face === 2 ? [0, 0, g.len, BODY_T] : [FRAME.x0, FRAME.y0, FRAME.w, FRAME.h];
const bareWoods = lru(5), painted = {}, mats = Object.fromEntries(FACES.map(n => [n, new THREE.MeshPhysicalMaterial({ name: 'finish ' + n })]));
function bareWood(s, L, g, face, F, bindW, bindH) {
  const onyx = F.mode === 'onyx', body = onyx ? 'swamp-ash' : s.body, top = onyx ? 'swamp-ash' : s.top, koa = +(s.binding === 'flamed-koa' && face !== 1), neck = face === 1 && s.joint === 'neck-through' ? opt(s, 'neck') : null, stripes = neck?.stripes || [], capped = +(s.topType !== 'none' && face !== 1);
  const u = { face, bindW, bindH, koa, capped, lay: ['bookmatched', 'single-piece', 'chevron'].indexOf(s.match), blank: ['standard-2-piece', '1-piece', '3-piece'].indexOf(s.pieces), edges: new THREE.Vector3(surface.EDGE_WIDTH[s.edges], surface.TOP_DROP[s.edges], { beveled: 0, sculpted: 2.35 }[s.edges] ?? 2),
    capT: Math.max(s.topType === 'half' ? 6.35 : .6, /natural-top/.test(s.binding) ? Math.max(bindH, surface.TOP_DROP[s.edges]) + .1 : 0),      // a natural binding needs a top that deep
    amt: { standard: .75, '5a': 1.05, '7a': 1.35 }[s.grade], neckHalf: neck ? L.halfAt(0) : 0, ash: onyx ? 0 : ['none', 'antique-ash', 'blacked-out-ash', 'summer-ash'].indexOf(s.ash) };
  const ids = neck ? [body, neck.wood, ...stripes.map(t => t[0])] : [body, top, 'flamed-koa'];
  return bareWoods(JSON.stringify([ids, u, stripes, face === 1 ? '' : L.outlineKey]), () => bake({ region: regionOf(face, g), ppm: PPM, maps: ['color', 'normal'], key: 'bare wood', frag: BARE, uniforms: { ...woodUniforms(ids), ...g.uniforms, ...u, ashOn: new THREE.Vector2(+/ash$/.test(body), +(!neck && /ash$/.test(top))), stripe: [0, 1].map(i => new THREE.Vector4(stripes[i]?.[1] || 0, stripes[i]?.[2] || 0, 0, 0)) } }));
}
function set(m, props) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (!m[k] !== !props[k]) m.needsUpdate = true; const { normalScale, sheenColor, ...rest } = props; m.normalScale.setScalar(normalScale ?? 1); m.sheenColor.set(sheenColor || '#000').multiplyScalar(2); Object.assign(m, rest); }
const surfaceOf = (F, coat, full, b, normalMap) => ({
  map: b.color, normalMap: full ? b.normal : normalMap, roughnessMap: full ? b.orm : null, metalnessMap: full ? b.orm : null, ...COATS[coat],
  roughness: full ? 1 : F.mode === 'solid' ? .55 : coat === 'raw' ? .62 : .42, metalness: full ? 1 : MODES.indexOf(F.mode) < 5 && coat !== 'raw' ? .17 : 0,
  specularIntensity: coat === 'raw' || full ? 1 : .22,                      // wood and pigment lie in the lacquer: only the lacquer itself has a surface against air
  sheen: F.mode === 'shift' ? 1 : 0, sheenRoughness: .55, sheenColor: F.mode === 'shift' ? F.c[1] : null,
});

// State keys the body finish depends on
export const FINISH_KEYS = ['shape', 'strings', 'bridge', 'scaleType', 'multi', 'fixed', 'finish', 'trans', 'burst', 'solid', 'metal', 'sparkle', 'special', 'customColor', 'customKind', 'cali', 'caliW', 'edge', 'edgeW', 'splat', 'splatStyle', 'flake', 'flakeStyle', 'coat', 'rear', 'topType', 'top', 'body', 'grade', 'match', 'pieces', 'ash', 'edges', 'binding', 'joint', 'neck'];
let last;
// The three materials are persistent: calling this again after an option changed updates them in place, no geometry rebuild needed.
// top/back uv: planar 0..1 over FRAME (u = (x - x0) / w, v = (Y - y0) / h, same frame for the back). side uv: u = distance along L.outline 0..1, v = 0 at the back face .. 1 at the top face
export function bodyMaterials(s, L) {
  const key = FINISH_KEYS.map(k => s[k]).join('|'); if (key === last) return mats; last = key;
  const g = shapeOf(s, L), [bind, w = 0, bindH = 0, bindHex] = BIND[s.binding] || [0], bindW = w || surface.EDGE_WIDTH[s.edges];
  FACES.forEach((name, face) => {
    const { F, cali, edge } = plan(s, face), coat = coatOf(s, !face), wood = bareWood(s, L, g, face, F, bindW, bindH), plainRear = face && s.rear !== 'match-top-with-bursts', splat = plainRear || s.splat === 'none' ? 0 : s.splatStyle === 'textured' ? 2 : 1, flake = face || s.flake === 'none' ? 0 : s.flakeStyle === 'artistry' ? 2 : 1, full = TEXTURED.includes(F.mode) || flake > 0 || splat === 2;
    const old = painted[name], b = painted[name] = bake({ region: regionOf(face, g), ppm: PPM, maps: full ? ['color', 'normal', 'orm'] : ['color'], key: 'finish', frag: FINISH, into: old, uniforms: { ...g.uniforms, ...colours(F), face, woodC: wood.color, woodN: wood.normal, cali: CALI.indexOf(cali), edge: EDGE.indexOf(edge), caliW: +s.caliW, edgeW: +s.edgeW, wet: WET[coat], bind, bindW, bindH, bindC: lin(bindHex || '#fff'), splat, splatC: lin(splat ? opt(s, 'splat').c[0] : '#fff'), flake, flakeC: lin(flake ? opt(s, 'flake').c[0] : '#fff') } });
    if (old && old.rt !== b.rt) old.dispose();
    const woody = MODES.indexOf(F.mode) < 6, pores = /ash$|limba|mahogany|walnut|koa|wenge|padouk|oak/.test(face || s.topType === 'none' ? s.body : s.top);
    set(mats[name], { ...surfaceOf(F, coat, full, b, woody || pores ? wood.normal : null), normalScale: full || woody ? 1 : coat === 'gloss' ? .12 : .55 });
  });
  return mats;
}

// Same finish for other painted wooden parts (neck, headstock); uv planar in mm. Cached, never dispose it.
const REGION = [-60, -330, 120, 1300], paints = lru(8);
export function paintMaterial(s, { gloss = true, wood = 'maple', ...cut } = {}) {
  const F = lookOf(s), finish = gloss ? 'gloss' : 'satin';
  if (MODES.indexOf(F.mode) < 5) return woodMaterial(wood, { ...cut, finish, tint: F.c[F.mode === 'burst' ? 1 : 0] });
  return paints(JSON.stringify([F, gloss]), () => {
    const full = TEXTURED.includes(F.mode), m = new THREE.MeshPhysicalMaterial({ name: 'paint' });
    const b = F.mode === 'solid' ? {} : bake({ region: REGION, ppm: 5, maps: full ? ['color', 'normal', 'orm'] : ['color'], key: 'finish', frag: FINISH, uniforms: { ...colours(F), face: 3, frame, len: 1, woodC: flat, woodN: flat, field: flat, line: flat, cali: 0, edge: 0, caliW: 60, edgeW: 30, wet: 1, bind: 0, bindW: 0, bindH: 0, bindC: lin('#fff'), splat: 0, splatC: lin('#fff'), flake: 0, flakeC: lin('#fff') } });
    for (const t of b.rt?.textures || []) { t.repeat.set(1 / REGION[2], 1 / REGION[3]); t.offset.set(-REGION[0] / REGION[2], -REGION[1] / REGION[3]); }
    set(m, { ...surfaceOf(F, finish, full, b, null), map: b.color || null }); if (!b.color) m.color.set(F.c[0]); return { m };
  }).m;
}
