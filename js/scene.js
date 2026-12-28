// Studio: renderer, lighting, camera, mouse spin and stills.
// const viewer = await createViewer(canvas)   throws a readable Error when WebGL2 is missing
//   setGuitar(root, L)                  show a model (again after every rebuild) and keep it framed
//   view(name, { animate = true })      hero | front | back | bass | treble | body | bridge | head | heel | jack
//   zoomLevel, setZoom(level)           0 = whole guitar, 1 = closest (a few cm of it), even steps
//   zoomBy(factor)                      1.3 = closer, 1 / 1.3 = further, towards the middle of the canvas
//   onzoom = level => {}                the level changed, whoever changed it
//   setCamera({ az, el, dist, target }) jump: degrees (az 90 = treble side, 180 = back), mm
//   capture({ view | az, el, width, height, background, ortho, samples })   canvas with a finished still; background: css colour or null for transparent
//   photo(progress => {})               ray-trace the current view until something moves (progress null = over); photoBlob() saves it, endPhoto() leaves it
//   setBackground('light' | 'dark')     backdrop behind the guitar
//   invalidate()                        something changed: draw again (stops by itself once the picture has settled)
//   render()                            draw a finished frame now (blocking; tests)
//   resize()                            runs by itself when the canvas changes size
//   onError = message => {}             the graphics context was lost
//   dispose()
// Mouse: drag spins, wheel zooms towards the pointer, right/middle/shift drag pans, double click resets. Touch: drag, pinch. Keys: arrows, + -, 0.
import * as THREE from 'three';
import { setBakeRenderer } from './bake.js';

const RAD = Math.PI / 180, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const EXPOSURE = 1.78, AMBIENT = .45, TRACED = 1.78; export const ROOM = 1600;   // ROOM: distance of the softboxes from the guitar, mm

// ---- Lighting ----
// Softboxes: az/el in degrees seen from the guitar (the camera is at az 0), w/h in mm, L radiance (1 = lit white paper), key: share of the direct, shadow-casting light.
export const BOXES = [
  { az: -48, el: 34, w: 1000, h: 1300, L: 6, key: 1.7 },
  { az: 64, el: 6, w: 420, h: 1900, L: 3.6, key: .35 },
  { az: -112, el: 8, w: 260, h: 1900, L: 6 },
  { az: 128, el: 12, w: 300, h: 1900, L: 6 },
  { az: 0, el: 86, w: 1800, h: 700, L: 3 },
];
export const dirOf = (az, el, out = new THREE.Vector3()) => out.set(Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), Math.cos(az * RAD) * Math.cos(el * RAD));
function studioEnvironment(renderer) {
  const s = new THREE.Scene(), glsl = (fragmentShader, uniforms = {}, side = THREE.DoubleSide) => new THREE.ShaderMaterial({ side, uniforms, vertexShader: 'varying vec2 vUv; varying vec3 vDir; void main(){ vUv = uv; vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; varying vec3 vDir;' + fragmentShader });
  // room: pale floor, dark ceiling, a dim wide glow behind the camera so gloss black still shows its surface
  s.add(new THREE.Mesh(new THREE.SphereGeometry(4000, 64, 32), glsl('void main(){ vec3 d = normalize(vDir); float floorLight = smoothstep(.05, -.7, d.y); float front = smoothstep(.2, 1., d.z); float v = mix(.055, .3, floorLight) + front * .06 * smoothstep(-.6, .3, d.y) * smoothstep(.95, .2, d.y); gl_FragColor = vec4(vec3(v), 1.); }', {}, THREE.BackSide)));
  for (const b of BOXES) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.h), glsl('uniform float L; void main(){ vec2 p = abs(vUv - .5) * 2.; float edge = smoothstep(1., .45, p.x) * smoothstep(1., .75, p.y); gl_FragColor = vec4(vec3(L * edge * mix(.55, 1.15, exp(-dot(p, p) * 1.1))), 1.); }', { L: { value: b.L } })); Object.assign(m.material, { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });   // adds to the room, so its soft edge fades into it
    m.position.copy(dirOf(b.az, b.el)).multiplyScalar(ROOM); m.lookAt(0, 0, 0); s.add(m);
  }
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0, 10, 9000, { size: 512 }).texture; s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
}

const CURVE = `float x = min( c.r, min( c.g, c.b ) ); c -= x < .024 ? x - 20.8333 * x * x : .012; float p = max( c.r, max( c.g, c.b ) );
	if ( p > .84 ) { float n = 1. - .0256 / ( p - .68 ); c = mix( c * n / p, vec3( n ), 1. - 1. / ( .15 * ( p - n ) + 1. ) ); }`;
// ---- Shading model (global tweaks to three's chunks) ----
// The softboxes light the guitar twice: as an image in the environment map (reflections) and as shadow-casting lights (diffuse).
function patchChunks(centre) {
  const C = THREE.ShaderChunk, swap = (n, a, b) => { if (!C[n].includes(a)) throw new Error(`three.js changed its ${n} chunk`); C[n] = C[n].replace(a, b); };
  if (C.studio) return; C.studio = '1';
  // the part of the environment's diffuse light that the direct lights already provide is removed here
  swap('envmap_physical_pars_fragment', 'return PI * envMapColor.rgb * envMapIntensity;', `return ${(Math.PI * AMBIENT).toFixed(4)} * envMapColor.rgb * envMapIntensity;`);
  // reflections of a room at a finite distance: highlights slide and stretch over flat gloss surfaces instead of switching on everywhere at once
  swap('envmap_physical_pars_fragment', 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', `reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec3 roomPos = ( ( vec4( - vViewPosition, 1. ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz - vec3( 0., ${centre.toFixed(1)}, 0. );
			float roomB = dot( roomPos, reflectVec ); reflectVec = normalize( roomPos + reflectVec * ( sqrt( max( roomB * roomB - dot( roomPos, roomPos ) + ${(ROOM * ROOM).toFixed(1)}, 0. ) ) - roomB ) );`);
  // a point-like highlight would sit on top of each softbox reflection
  swap('lights_physical_pars_fragment', 'clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );', '');
  swap('lights_physical_pars_fragment', 'reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;', '');
  // tone map every sample before it is averaged, so bright metal edges stay smooth. Curve of Khronos PBR Neutral (keeps base colours, only compresses highlights), started later so that white paint stays white
C.tonemapping_fragment = `{ vec3 c = gl_FragColor.rgb * ${EXPOSURE.toFixed(4)}; ${CURVE} gl_FragColor.rgb = c; }`;
}
const ao = { map: { value: null }, centre: { value: 0 } };
// Ambient occlusion only dims ambient light and reflections. The depth test keeps it from leaking across edges.
function receiveAO(shader) {
  shader.uniforms.studioAO = ao.map; shader.uniforms.studioCentre = ao.centre;
  shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_pars_fragment>', `#include <aomap_pars_fragment>
uniform sampler2D studioAO; uniform float studioCentre;
float screenOcclusion(){ ivec2 p = ivec2( gl_FragCoord.xy ), m = textureSize( studioAO, 0 ) - 1; float z = vViewPosition.z - studioCentre, s = 0., w = 0.;
  for ( int i = 0; i < 5; i ++ ) { ivec2 o = i == 0 ? ivec2( 0 ) : i == 1 ? ivec2( 1, 0 ) : i == 2 ? ivec2( - 1, 0 ) : i == 3 ? ivec2( 0, 1 ) : ivec2( 0, - 1 ); vec2 t = texelFetch( studioAO, clamp( p + o, ivec2( 0 ), m ), 0 ).rg; float k = exp( - abs( t.g - z ) * .8 ) * ( i == 0 ? 2. : 1. ); s += t.r * k; w += k; }
  return w > .02 ? s / w : 1.; }`)
    .replace('#include <aomap_fragment>', `float ambientOcclusion = screenOcclusion();
#ifdef USE_AOMAP
	ambientOcclusion *= ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
#endif
	reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	float studioNV = saturate( dot( geometryNormal, geometryViewDir ) );
	reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( computeSpecularOcclusion( studioNV, ambientOcclusion, material.roughness ), material.specularColorBlended );
#ifdef USE_CLEARCOAT
	clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
#endif`);
}

// ---- Drawing: geometry pass -> occlusion -> beauty -> running average -> screen ----
const geoMaterial = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `#include <common>
varying vec3 vN; void main(){
#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <project_vertex>
vN = transformedNormal; }`, fragmentShader: 'varying vec3 vN; void main(){ gl_FragColor = vec4(normalize(vN) * (gl_FrontFacing ? 1. : -1.), 1.); }' });
// Ground-truth ambient occlusion (horizon search in screen space, distances in mm)
const AO_GLSL = `uniform sampler2D tDepth, tNormal; uniform mat4 invProj; uniform vec4 proj; uniform vec2 size; uniform float centre, seed; uniform int slices, steps; varying vec2 vUv;
const float R = 55.;
vec3 posAt(vec2 uv){ vec4 p = invProj * vec4(vec3(uv, texture2D(tDepth, uv).r) * 2. - 1., 1.); return p.xyz / p.w; }
void main(){
  float d0 = texture2D(tDepth, vUv).r; if (d0 >= 1.) { gl_FragColor = vec4(1., 1e4, 0., 1.); return; }
  vec3 P = posAt(vUv), N = normalize(texture2D(tNormal, vUv).xyz), V = proj.w > .5 ? vec3(0., 0., 1.) : normalize(-P);
  vec2 q = gl_FragCoord.xy + seed * 5.588238; float n1 = fract(52.9829189 * fract(dot(q, vec2(.06711056, .00583715)))), n2 = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453);
  float pr = clamp(R * proj.x / (proj.w > .5 ? 1. : -P.z), 2., size.y * .35), vis = 0.;   // search radius in pixels
  P += N * .04;
  for (int s = 0; s < slices; s++) {
    float a = 3.14159265 * (float(s) + n1) / float(slices); vec3 D = vec3(cos(a), sin(a), 0.), O = D - dot(D, V) * V, X = normalize(cross(D, V)), pn = N - X * dot(N, X);
    float pl = length(pn), cn = clamp(dot(pn, V) / max(pl, 1e-4), -1., 1.), n = sign(dot(O, pn)) * acos(cn); vec2 h;
    for (int e = 0; e < 2; e++) {
      float sg = e == 0 ? -1. : 1., low = cos(n + sg * 1.5707963), c = low;
      for (int k = 0; k < steps; k++) {
        float t = (float(k) + n2) / float(steps); t = t * t * pr + 1.; vec2 uv = vUv + sg * D.xy * t / size; if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) break;
        vec3 w = posAt(uv) - P; float l = length(w); c = max(c, mix(low, dot(w, V) / l, clamp(1.6 - 1.6 * l / R, 0., 1.)));
      }
      h[e] = n + clamp(sg * acos(clamp(c, -1., 1.)) - n, -1.5707963, 1.5707963);
    }
    vis += pl * .25 * (2. * cn + 2. * (h.x + h.y) * sin(n) - cos(2. * h.x - n) - cos(2. * h.y - n));
  }
  gl_FragColor = vec4(clamp(vis / float(slices), 0., 1.), -P.z - centre, 0., 1.);
}`;
const BLUR_GLSL = `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(tDiffuse, 0) - 1; vec2 c = texelFetch(tDiffuse, p, 0).rg; float s = 0., w = 0.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 t = texelFetch(tDiffuse, clamp(p + ivec2(i, j), ivec2(0), m), 0).rg; float k = exp(-abs(t.g - c.g) * 1.2); s += t.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0., 1.); }`;
// To the screen: optional backdrop, sRGB, and a little noise so the dark gradients don't band. Output is premultiplied, or straight alpha for stills.
const OUT_GLSL = `uniform sampler2D tDiffuse; uniform vec4 inner, outer; uniform vec2 size; uniform float straight, exposure; varying vec2 vUv;
vec3 encode(vec3 l){ return mix(l * 12.92, 1.055 * pow(max(l, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, l)); }
void main(){ vec4 c = texture2D(tDiffuse, vUv); c.a = clamp(c.a, 0., 1.); vec3 l = c.a > 0. ? c.rgb / c.a : vec3(0.);
  if (exposure > 0.) { vec3 c = l * exposure; ${CURVE} l = c; }     // only traced pictures arrive without it
  l = encode(clamp(l, 0., 1.));
  vec4 b = mix(inner, outer, smoothstep(.1, 1.05, length((vUv - vec2(.5, .54)) * vec2(size.x / size.y, 1.) * 1.35)));
  float a = c.a + b.a * (1. - c.a), n = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
  vec3 p = l * c.a + b.rgb * b.a * (1. - c.a) + n * a; gl_FragColor = vec4(straight > .5 && a > 0. ? p / a : p, a); }`;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

export async function createViewer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('This browser cannot show the 3D guitar: WebGL 2 is not available. Try an up-to-date browser, or turn on hardware acceleration.');
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true }); renderer.autoClear = true; renderer.setClearColor(0, 0); setBakeRenderer(renderer);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 100, 10000), orthoCamera = new THREE.OrthographicCamera(), CENTRE = 270;
  scene.environment = studioEnvironment(renderer); patchChunks(CENTRE);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const lights = BOXES.filter(b => b.key).map(b => {
    const l = new THREE.DirectionalLight('#fff', b.key), c = l.shadow.camera; l.castShadow = true; l.shadow.mapSize.set(2048, 4096); l.shadow.bias = -.0001; c.near = ROOM - 750; c.far = ROOM + 750; scene.add(l, l.target); return { l, c, b, d: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3() };
  });
  // The studio turns with the camera's azimuth, as if the guitar stood on a turntable. The shadow maps cover what is in view, so close-ups get finer shadows.
  const light = (az, x, y, z, w, h) => {
    scene.environmentRotation.y = az * RAD;
    for (const o of lights) { dirOf(o.b.az + az, o.b.el, o.d); o.x.set(0, 1, 0).cross(o.d).normalize(); o.y.crossVectors(o.d, o.x); o.l.target.position.set(x, y, z); Object.assign(o.c, { left: -w, right: w, top: h, bottom: -h }); o.c.updateProjectionMatrix(); o.texel = Math.max(w / 1024, h / 2048); o.l.shadow.normalBias = 1.2 * o.texel; }
  };
  const jitter = (o, x, y) => o.l.position.copy(o.d).multiplyScalar(ROOM).addScaledVector(o.x, x * o.b.w).addScaledVector(o.y, y * o.b.h).add(o.l.target.position);

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene().add(quad), flatCam = new THREE.Camera(); quad.frustumCulled = false;
  const pass = (fragmentShader, uniforms = {}, extra = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader, uniforms: { tDiffuse: { value: null }, ...uniforms }, ...extra });
  const geo = geoMaterial(), aoPass = pass(AO_GLSL, { tDepth: { value: null }, tNormal: { value: null }, invProj: { value: new THREE.Matrix4() }, proj: { value: new THREE.Vector4() }, size: { value: new THREE.Vector2() }, centre: ao.centre, seed: { value: 0 }, slices: { value: 2 }, steps: { value: 6 } }), blurPass = pass(BLUR_GLSL), outPass = pass(OUT_GLSL, { inner: { value: new THREE.Vector4() }, outer: { value: new THREE.Vector4() }, size: { value: new THREE.Vector2() }, straight: { value: 0 }, exposure: { value: 0 } });
  const mixPass = pass('uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tDiffuse, vUv); }', {}, { blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendSrcAlpha: THREE.ConstantAlphaFactor, blendDstAlpha: THREE.OneMinusConstantAlphaFactor });
  const draw = (m, src, target) => { quad.material = m; if (src) m.uniforms.tDiffuse.value = src.texture; renderer.setRenderTarget(target); renderer.render(flat, flatCam); };
  const targets = (w, h, msaa = 4) => {
    const rt = o => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, ...o });
    const t = { w, h, colour: rt({ depthBuffer: true, samples: msaa }), geo: rt({ depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }), ao: rt(), ao2: rt(), sum: rt({ minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }) };
    t.dispose = () => { for (const k of ['colour', 'geo', 'ao', 'ao2', 'sum']) t[k].dispose(); t.geo.depthTexture.dispose(); }; return t;
  };
  // Sample i of a picture. Every sample moves the pixel grid, the light over its softbox and the occlusion noise a little; their average is an antialiased picture with true soft shadows.
  function sample(t, cam, i, live) {
    const jx = i ? halton(i, 2) - .5 : 0, jy = i ? halton(i, 3) - .5 : 0;
    cam.setViewOffset(t.w, t.h, jx * 1.3, jy * 1.3, t.w, t.h);
    lights.forEach((o, k) => { jitter(o, i ? halton(i + 11 * k, 5) - .5 : 0, i ? halton(i + 11 * k, 7) - .5 : 0); o.l.shadow.radius = live ? clamp(2 / o.texel, 1, 12) : 1.5; });
    const hidden = []; scene.traverse(o => { if (o.isMesh && o.visible && o.userData.noAO) { o.visible = false; hidden.push(o); } });
    scene.overrideMaterial = geo; renderer.setRenderTarget(t.geo); renderer.render(scene, cam); scene.overrideMaterial = null; const { triangles, calls } = renderer.info.render; stats = { triangles, calls }; hidden.forEach(o => { o.visible = true; });
    const u = aoPass.uniforms; u.tDepth.value = t.geo.depthTexture; u.tNormal.value = t.geo.texture; u.invProj.value.copy(cam.projectionMatrixInverse); u.size.value.set(t.w, t.h); u.seed.value = i % 64; u.slices.value = live ? 3 : 2; u.steps.value = live ? 6 : 8;
    u.proj.value.set(cam.projectionMatrix.elements[5] * t.h / 2, 0, 0, cam.isOrthographicCamera ? 1 : 0);
    draw(aoPass, null, t.ao); if (live) draw(blurPass, t.ao, t.ao2); ao.map.value = (live ? t.ao2 : t.ao).texture;
    renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(t.colour); renderer.render(scene, cam);
    renderer.setClearAlpha(0); mixPass.blendAlpha = 1 / (i + 1); renderer.autoClear = false; draw(mixPass, t.colour, t.sum); renderer.autoClear = true; cam.clearViewOffset();
  }
  let stats = {};
  const present = (t, target, { inner = [0, 0, 0, 0], outer = inner, straight = 0, exposure = 0 } = {}) => { const u = outPass.uniforms; u.inner.value.fromArray(inner); u.outer.value.fromArray(outer); u.straight.value = straight; u.exposure.value = exposure; u.size.value.set(t.w, t.h); draw(outPass, t.sum, target); Object.assign(renderer.info.render, stats); };
  const prepare = () => scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m.isMeshStandardMaterial && m.onBeforeCompile !== receiveAO) { m.onBeforeCompile = receiveAO; m.needsUpdate = true; } });

  // ---- Camera. `goal` is where it should be; `now` follows like a weight on a spring: that alone gives inertia, smooth zoom and animated views. ----
  // az/el in degrees, x y z = the point looked at (the pivot), far = log of its distance, so equal steps look equal
  const slope = Math.tan(camera.fov / 2 * RAD), calm = matchMedia('(prefers-reduced-motion: reduce)'), NEAREST = Math.log(120), CLEAR = 45;
  let L = { top: 702, bottom: -120, end: 155, nut: { Y: 660 }, head: { length: 42 }, backJack: { x: 82, Y: -4 }, jack: { x: 153, Y: -4 }, s: {} }, side = 1, hull = [];   // stand-ins until setGuitar
  const whole = () => [0, (L.top + L.bottom) / 2, -14, (L.top - L.bottom) * 1.08, 385];
  const VIEWS = {   // az, el, pivot x y z, height and width to fit
    hero: () => [28, 6, ...whole()], front: () => [0, 0, ...whole()], back: () => [180, 0, ...whole()], bass: () => [-90, 0, ...whole()], treble: () => [90, 0, ...whole()],
    body: () => [20, 8, 0, 85, -12, 470, 390], bridge: () => [26, 26, 0, 4, 6, 170, 200], heel: () => [214, -8, 0, 195, -20, 270, 260],
    head: () => [-26, 10, 0, L.nut.Y + L.head.length / 2 - 6, 2, L.head.length + 105, 130],
    jack: () => /back/.test(L.s.jack ?? 'back') ? [138, 14, L.backJack.x - 6, L.backJack.Y, -40, 125, 125] : /side/i.test(L.s.jack) ? [100, 4, L.jack.x, L.jack.Y, -21, 125, 125] : [30, 20, L.jack.x, L.jack.Y, 0, 125, 125],
  };
  const pose = (name, aspect) => { const [az, el, x, y, z, h, w] = (VIEWS[name] || VIEWS.hero)(); return { az: az * side, el, x: x * side, y, z, far: Math.log(Math.max(h, w / aspect) / 2 / slope) }; };
  const now = pose('hero', 1), goal = { ...now }, speed = { az: 0, el: 0, x: 0, y: 0, z: 0, far: 0 }; let named = 'hero', ease = .25, push = 0, seen = 1;   // push: least distance from reach(), seen: distance of the picture on screen
  const jump = () => { Object.assign(now, goal); for (const i in speed) speed[i] = 0; push = 0; };
  const move = (t = .22) => { named = null; ease = calm.matches ? .001 : t; wake(); };
  // How far away the camera must stay when it looks at c: it meets a simple solid (body outline and a box for the neck) from outside and stops short of it, so it never flies through the guitar.
  const gap = (x, y, z) => {
    let inside = false, m = 1e9; for (let i = 0, j = hull.length - 1; i < hull.length; j = i++) { const [ax, ay] = hull[j], [bx, by] = hull[i], ex = bx - ax, ey = by - ay, t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1); m = Math.min(m, Math.hypot(x - ax - ex * t, y - ay - ey * t)); if (ay > y !== by > y && x < ex * (y - ay) / ey + ax) inside = !inside; }
    return Math.min(Math.hypot(inside ? 0 : m, Math.max(z - 18, -46 - z, 0)), Math.hypot(Math.max(Math.abs(x) - 45, 0), Math.max(y - L.top, L.end - y, 0), Math.max(z - 14, -30 - z, 0)));
  };
  const reach = c => { const d = dirOf(c.az, c.el); let t = 1500; for (let i = 0; i < 40 && t > 0; i++) { const g = gap((c.x + d.x * t) * side, c.y + d.y * t, c.z + d.z * t) - CLEAR; if (g < .5) break; t -= g; } return t; };
  const place = (cam, c, least = 0) => {
    const dist = Math.max(Math.exp(c.far), least); dirOf(c.az, c.el, cam.position).multiplyScalar(dist); cam.position.x += c.x; cam.position.y += c.y; cam.position.z += c.z; cam.lookAt(c.x, c.y, c.z);
    cam.near = Math.max(10, dist - 1200); cam.far = dist + 1400; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); ao.centre.value = dist;
    const part = dist * slope * Math.max(1, cam.aspect || 1) * 1.3 + 120, [, y,, h] = whole(); if (part < h / 2) light(c.az, c.x, c.y, c.z, Math.min(part, 260), part); else light(c.az, 0, y, -14, 260, h / 2 + 30); return dist;
  };
  const shift = (right, up) => { const a = goal.az * RAD, e = goal.el * RAD; goal.x = clamp(goal.x + right * Math.cos(a) - up * Math.sin(e) * Math.sin(a), -260, 260); goal.y = clamp(goal.y + up * Math.cos(e), L.bottom - 60, L.top + 60); goal.z = clamp(goal.z - right * Math.sin(a) - up * Math.sin(e) * Math.cos(a), -260, 260); };
  // Zoom towards a point of the canvas (-1..1, default the middle). A new gesture first moves the pivot to the surface under that point, so it stays put and close-ups spin around it.
  const level = () => { const full = pose('hero', camera.aspect).far; return clamp((full - goal.far) / (full - NEAREST), 0, 1); };
  let zoomed = 0, missed = false;
  const zoom = (far, px = 0, py = 0) => {
    const t = performance.now(), full = pose('hero', camera.aspect);
    if (t - zoomed > 250) { const z = depthAt(px, py), d = dirOf(now.az, now.el); missed = !z; if (z) { for (const c of [now, goal]) for (const i of 'xyz') c[i] += d[i] * (seen - z); goal.far += Math.log(z) - now.far; now.far = Math.log(z); } } zoomed = t; if (missed) px = py = 0;      // over the background: zoom on the middle, so the guitar stays in view
    const old = Math.exp(goal.far); goal.far = clamp(typeof far === 'function' ? far(goal.far) : far, NEAREST, full.far); const k = (old - Math.exp(goal.far)) * slope; shift(px * camera.aspect * k, py * k);
    if (k < 0) { const s = THREE.MathUtils.smoothstep(1 - level(), .55, 1); for (const i of 'xyz') goal[i] = lerp(goal[i], full[i], s); } move();   // drifts back to the middle on the way out
  };
  const zoomAt = (f, e) => { const r = canvas.getBoundingClientRect(); zoom(far => far + Math.log(f), (e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };

  // ---- Loop: runs only while something moves or the picture is still refining ----
  const FINISHED = 72; let T, slow, shown, count = 0, last = 0, pending = 0, dirty = true, scale = 1, lag = 16, told = -1, backdrop = {}, lost = false;
  let photo = null;                               // the traced picture on show, if any: whatever moves or changes the guitar ends it
  const wake = () => { photo?.end(); const z = level(); if (Math.abs(z - told) > 1e-4) v.onzoom(told = z); if (!pending && !lost) { last = performance.now(); pending = requestAnimationFrame(tick); } };
  function tick(t) {
    pending = 0; const dt = clamp(t - last, 1, 50) / 1000; last = t; if (!T) return;
    let moving = false; const w = 2 / ease, x = w * dt, decay = 1 / (1 + x + .48 * x * x + .235 * x * x * x);   // critically damped spring
    for (const i in now) { const d = now[i] - goal[i], q = (speed[i] + w * d) * dt, e = i === 'far' ? 2e-4 : i.length > 1 ? .02 : 3.5e-5 * Math.exp(now.far); speed[i] = (speed[i] - w * q) * decay; now[i] = goal[i] + (d + q) * decay; if (Math.abs(d) > e || Math.abs(speed[i]) > e * 10) moving = true; else { now[i] = goal[i]; speed[i] = 0; } }
    const safe = reach(now), was = push; push = safe > push ? safe : lerp(push, safe, 1 - Math.exp(-dt * 6)); if (Math.abs(push - was) > .2 && push > Math.exp(now.far)) moving = true;
    if (dirty) { prepare(); dirty = false; count = 0; }
    if (moving || !count) {
      // too slow to follow the hand: draw smaller while moving, the full picture returns at rest
      lag = lerp(lag, dt * 1000, .15); if (moving && lag > 30 && scale > .5) { scale -= .25; lag = 16; slow?.dispose(); slow = targets(Math.round(T.w * scale), Math.round(T.h * scale)); }
      shown = moving && slow || T; seen = place(camera, now, push); sample(shown, camera, 0, true); present(shown, null, backdrop); count = shown === T ? 1 : 0;
    } else { for (let i = 0, n = dt < .022 ? 4 : 1; i < n && count < FINISHED; i++) sample(T, camera, count++, false); shown = T; if (count > 12) present(T, null, backdrop); }
    if (moving || count < FINISHED) pending = requestAnimationFrame(tick);
  }
  // Distance from the camera to the guitar at a point of the canvas (0 = nothing there), from the last geometry pass
  const pixel = new Uint16Array(4);
  const depthAt = (px, py) => { if (!shown) return 0; renderer.readRenderTargetPixels(shown.ao, clamp((px * .5 + .5) * shown.w | 0, 0, shown.w - 1), clamp((py * .5 + .5) * shown.h | 0, 0, shown.h - 1), 1, 1, pixel); const z = THREE.DataUtils.fromHalfFloat(pixel[1]); return z < 5000 ? z + seen : 0; };

  // ---- Mouse, touch, keyboard ----
  canvas.tabIndex = 0; canvas.style.touchAction = 'none'; canvas.style.cursor = 'grab';
  const held = new Map(), DEG = .36, tilt = d => { goal.el = clamp(goal.el + d, -50, 65); }; let turn = 0, stamp = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); held.set(e.pointerId, e); turn = 0; zoomed = 0; Object.assign(goal, now); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', e => {
    const p = held.get(e.pointerId); if (!p) return; const dx = e.clientX - p.clientX, dy = e.clientY - p.clientY, mm = 2 * Math.exp(goal.far) * slope / canvas.clientHeight; held.set(e.pointerId, e);
    if (held.size > 1) { const q = [...held.values()].find(o => o.pointerId !== e.pointerId), apart = a => Math.hypot(a.clientX - q.clientX, a.clientY - q.clientY); shift(-dx * mm / 2, dy * mm / 2); zoomAt(clamp(apart(p) / Math.max(20, apart(e)), .7, 1.4), { clientX: (e.clientX + q.clientX) / 2, clientY: (e.clientY + q.clientY) / 2 }); }
    else if (e.buttons & 6 || e.shiftKey) { shift(-dx * mm, dy * mm); move(.07); }
    else { goal.az -= dx * DEG; tilt(dy * DEG * .7); turn = lerp(turn, -dx * DEG / Math.max(4, e.timeStamp - stamp), .5); stamp = e.timeStamp; move(.07); }
  });
  const release = e => { if (!held.delete(e.pointerId) || held.size) return; canvas.style.cursor = 'grab'; if (e.timeStamp - stamp < 60 && Math.abs(turn) > .02 && !calm.matches) { goal.az += clamp(turn * 380, -90, 90); move(.6); } };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -140, 140) * (e.ctrlKey ? .008 : .0018)), e); }, { passive: false });
  canvas.addEventListener('dblclick', () => v.view('hero'));
  const KEYS = { ArrowLeft: () => { goal.az += 15; move(); }, ArrowRight: () => { goal.az -= 15; move(); }, ArrowUp: () => { tilt(-8); move(); }, ArrowDown: () => { tilt(8); move(); }, '+': () => v.zoomBy(1.3), '=': () => v.zoomBy(1.3), '-': () => v.zoomBy(1 / 1.3), 0: () => v.view('hero'), Home: () => v.view('hero') };
  canvas.addEventListener('keydown', e => { if (KEYS[e.key] && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); KEYS[e.key](); } });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; cancelAnimationFrame(pending); v.onError('The graphics card stopped drawing this page. Reload to carry on: your build is saved in the address.'); });

  let model; const still = camera.clone();
  const v = {
    renderer, scene, camera, onError: console.error, onzoom() {},
    setGuitar(root, layout) { if (model !== root) { if (model) scene.remove(model); scene.add(model = root); } L = layout; side = root.scale.x < 0 ? -1 : 1; hull = L.outline.filter((_, i) => i % 6 === 0); if (named) v.view(named, { keep: true }); v.invalidate(); },
    view(name, { animate = true, keep = false } = {}) { const p = pose(name, camera.aspect); if (keep) { p.az = goal.az; p.el = goal.el; } p.az += 360 * Math.round((now.az - p.az) / 360); Object.assign(goal, p); if (!animate || calm.matches) jump(); named = name; ease = .4; count = 0; wake(); },
    get zoomLevel() { return level(); },
    setZoom(z) { zoom(() => lerp(pose('hero', camera.aspect).far, NEAREST, clamp(z, 0, 1))); },
    zoomBy(f) { zoom(far => far - Math.log(f)); },
    setCamera({ az = 0, el = 0, dist, target }) { Object.assign(goal, pose('front', camera.aspect), { az, el }, dist && { far: Math.log(dist) }, target && { x: target[0], y: target[1], z: target[2] }); jump(); named = null; count = 0; wake(); },
    setBackground(mode) { backdrop = mode === 'dark' ? { inner: [.235, .243, .259, 1], outer: [.075, .078, .086, 1] } : { inner: [.937, .933, .922, 1], outer: [.768, .761, .745, 1] }; count = 0; wake(); },
    invalidate() { dirty = true; wake(); },
    resize() { const k = Math.min(devicePixelRatio, 2), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k); if (!w || !h || T?.w === w && T?.h === h) return; renderer.setSize(w, h, false); T?.dispose(); slow?.dispose(); slow = null; scale = 1; T = targets(w, h); camera.aspect = w / h; if (named) { v.view(named, { keep: true }); jump(); } count = 0; wake(); },
    render(samples = FINISHED) { prepare(); dirty = false; seen = place(camera, now); shown = T; for (count = 0; count < samples; count++) sample(T, camera, count, false); present(T, null, backdrop); },
    // Ray-traces the current view, finer and finer. onprogress: 0..1, then null once something ends the photo
    async photo(onprogress, samples = 600) {
      const { trace } = await import('./photo.js'); v.render(1); cancelAnimationFrame(pending); pending = 0;
      const k = Math.min(1, Math.sqrt(2.4e6 / (T.w * T.h))), w = Math.round(T.w * k), h = Math.round(T.h * k), me = photo = { end() { photo = null; onprogress(null); }, show: () => present({ w: T.w, h: T.h, sum: { texture: job.texture } }, null, { ...backdrop, exposure: TRACED }) };
      const job = trace({ renderer, scene, camera, lights: lights.map(o => o.l), dist: seen, width: w, height: h, small: matchMedia('(pointer: coarse)').matches });
      let done = 0; (function next() {
        if (photo !== me) return; for (let i = 0; i < 2; i++) job.step();
        if (job.samples >= 1 && (job.samples | 0) > done) { done = job.samples | 0; me.show(); onprogress(Math.min(1, done / samples)); } if (done < samples) requestAnimationFrame(next);
      })();
    },
    get tracing() { return !!photo; },
    endPhoto() { if (photo) wake(); },
    photoBlob() { photo.show(); return new Promise(r => canvas.toBlob(r, 'image/png')); },
    capture({ view = 'front', az, el, width = 700, height = 1600, background = null, ortho = false, samples = 24 } = {}) {
      const c = pose(az === undefined ? view : 'front', width / height), t = targets(width, height, 0), out = new THREE.WebGLRenderTarget(width, height, { depthBuffer: false }); if (az !== undefined) Object.assign(c, { az, el: el || 0 });
      prepare(); let cam = still; cam.aspect = width / height; if (ortho) { const h = Math.exp(c.far) * slope; cam = orthoCamera; Object.assign(cam, { left: -h * width / height, right: h * width / height, top: h, bottom: -h }); }
      place(cam, c); for (let i = 0; i < samples; i++) sample(t, cam, i, false); present(t, out, { straight: 1 });
      const im = new ImageData(width, height); renderer.readRenderTargetPixels(out, 0, 0, width, height, im.data); renderer.setRenderTarget(null); t.dispose(); out.dispose(); count = 0; wake();
      const canvases = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width, height })), [a, b] = canvases.map(x => x.getContext('2d')); a.putImageData(im, 0, 0);
      if (background) { b.fillStyle = background; b.fillRect(0, 0, width, height); } b.setTransform(1, 0, 0, -1, 0, height); b.drawImage(canvases[0], 0, 0); return canvases[1];
    },
    dispose() { cancelAnimationFrame(pending); lost = true; watch.disconnect(); T?.dispose(); slow?.dispose(); renderer.dispose(); },
  };
  const watch = new ResizeObserver(() => v.resize()); watch.observe(canvas); v.resize(); v.view('hero', { animate: false }); return v;
}
