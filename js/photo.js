// Ray-traced photo of the current view. Loaded the first time someone asks for one.
import * as THREE from 'three';
import { WebGLPathTracer, PhysicalCamera } from '../vendor/pathtracer/pathtracer.js';
import { BOXES, ROOM, dirOf } from './scene.js';

const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// The room and softboxes of the live view, painted as a panorama
function panorama(W = 1024, H = 512) {
  const data = new Float32Array(W * H * 4), d = new THREE.Vector3(), boxes = BOXES.map(b => { const z = dirOf(b.az, b.el), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(); return { ...b, x, y: z.clone().cross(x), z }; });
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) {
    const a = ((k + .5) / W - .5) * 2 * Math.PI, e = ((j + .5) / H - .5) * Math.PI; d.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
    let v = .055 + .245 * (1 - smooth(-.7, .05, d.y)) + smooth(.2, 1, d.z) * .06 * smooth(-.6, .3, d.y) * (1 - smooth(.2, .95, d.y));
    for (const b of boxes) {
      const c = d.dot(b.z); if (c < .05) continue;
      const x = Math.abs(d.dot(b.x) / c * ROOM / b.w * 2), y = Math.abs(d.dot(b.y) / c * ROOM / b.h * 2); if (x < 1 && y < 1) v += b.L * (1 - smooth(.45, 1, x)) * (1 - smooth(.75, 1, y)) * (.55 + .6 * Math.exp(-1.1 * (x * x + y * y)));
    }
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 1;
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}

let tracer, sky;
// Starts tracing. Returns { step(), done(), samples, texture }: every step adds a tile, done() resolves when the graphics card has caught up
export function trace({ renderer, scene, camera, lights, dist, width, height, small }) {
  sky ||= panorama(); tracer ||= new WebGLPathTracer(renderer);
  Object.assign(tracer, { renderToCanvas: false, synchronizeRenderSize: false, dynamicLowRes: false, rasterizeScene: false, renderDelay: 0, fadeDuration: 0, minSamples: 1, bounces: 7, filterGlossyFactor: .35 });
  tracer.tiles.setScalar(Math.max(2, Math.ceil(Math.sqrt(width * height / 6e5))));   // short steps, whatever the size
  tracer.textureSize.setScalar(small ? 1024 : 2048);
  const cam = new PhysicalCamera(camera.fov, camera.aspect, camera.near, camera.far); cam.position.copy(camera.position); cam.quaternion.copy(camera.quaternion); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  cam.bokehSize = 3500; cam.focusDistance = dist - camera.near;         // a lens opening of 3.5 mm: sharp overall, soft only in close-ups. The tracer measures from the near plane
  const env = scene.environment; scene.environment = sky; lights.forEach(l => { l.visible = false; });
  try { tracer._pathTracer.setSize(width, height); tracer.setScene(scene, cam); } finally { scene.environment = env; lights.forEach(l => { l.visible = true; }); }
  return { step: () => tracer.renderSample(), done: () => renderer.readRenderTargetPixelsAsync(tracer.target, 0, 0, 1, 1, new Float32Array(4)), get samples() { return tracer.samples; }, get texture() { return tracer.target.texture; } };
}
