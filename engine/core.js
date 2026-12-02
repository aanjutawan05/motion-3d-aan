// core.js — shared utilities, renderer, post-processing
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export { THREE, RoundedBoxGeometry };

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const ease = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const win = (t, a, b) => smooth((t - a) / (b - a));
export const pulse = (t, a, b, c, d) => win(t, a, b) * (1 - win(t, c, d));
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const deg = (d) => d * Math.PI / 180;
export function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) { const [t0, v0] = keys[i], [t1, v1] = keys[i + 1]; if (t <= t1) return lerp(v0, v1, smooth((t - t0) / Math.max(1e-6, t1 - t0))); }
  return keys[keys.length - 1][1];
}
export const angLerp = (a, b, t) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * t; };
export const qE = (x, y, z, o = 'XYZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o));
// cheap value noise for handheld camera
export function noise1(x, seed = 0) { const i = Math.floor(x), f = x - i; const h = (n) => { const s = Math.sin((n + seed * 57.1) * 127.1) * 43758.5453; return s - Math.floor(s); }; const u = f * f * (3 - 2 * f); return lerp(h(i), h(i + 1), u) * 2 - 1; }

export const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7, metalness: 0 }, o));
export function mesh(geo, mat, parent, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p); m.rotation.set(...r); m.scale.set(...s);
  m.castShadow = shadow; m.receiveShadow = shadow;
  parent.add(m); return m;
}
export function group(parent, p = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...p); if (parent) parent.add(g); return g; }
export function triOutline(size, w) {
  const s = new THREE.Shape(); s.moveTo(0, size); s.lineTo(-size * 0.87, -size * 0.5); s.lineTo(size * 0.87, -size * 0.5); s.closePath();
  const h = new THREE.Path(); const k = size - w * 2; h.moveTo(0, k); h.lineTo(k * 0.87, -k * 0.5); h.lineTo(-k * 0.87, -k * 0.5); h.closePath(); s.holes.push(h);
  return new THREE.ShapeGeometry(s);
}
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }

// IK: two-bone (upper -> lower), rest axis -Y
const _m = new THREE.Matrix4();
export function solveTwoBone(upper, lower, a, b, targetW, poleW) {
  const parent = upper.parent; parent.updateMatrixWorld(true);
  const inv = _m.copy(parent.matrixWorld).invert();
  const T = targetW.clone().applyMatrix4(inv), P = poleW.clone().applyMatrix4(inv);
  const S = upper.position.clone();
  const d = T.clone().sub(S); let dist = d.length();
  const dn = d.clone().normalize();
  dist = clamp(dist, 0.02, a + b - 1e-4);
  const Tc = S.clone().add(dn.clone().multiplyScalar(dist));
  const pv = P.clone().sub(S); pv.sub(dn.clone().multiplyScalar(pv.dot(dn))).normalize();
  const A = Math.acos(clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1));
  const upDir = dn.clone().multiplyScalar(Math.cos(A)).add(pv.clone().multiplyScalar(Math.sin(A))).normalize();
  const E = S.clone().add(upDir.clone().multiplyScalar(a));
  const loDir = Tc.clone().sub(E).normalize();
  let n = new THREE.Vector3().crossVectors(upDir, loDir);
  if (n.lengthSq() < 1e-8) n.crossVectors(upDir, pv);
  n.normalize();
  const y = upDir.clone().negate(); const z = new THREE.Vector3().crossVectors(n, y).normalize(); const x = new THREE.Vector3().crossVectors(y, z).normalize();
  upper.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  const ll = loDir.clone().applyQuaternion(upper.quaternion.clone().invert());
  lower.quaternion.setFromAxisAngle(V(1, 0, 0), Math.atan2(-ll.z, -ll.y));
}
export function setWorldQuat(obj, qW) {
  obj.parent.updateMatrixWorld(true);
  const pq = new THREE.Quaternion(); obj.parent.getWorldQuaternion(pq);
  obj.quaternion.copy(pq.invert().multiply(qW));
}

// renderer + composer
export function makeRenderer(W, H, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = opts.exposure ?? 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);
  return renderer;
}
export function makeEnv(renderer, scene, intensity = 0.35) {
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = intensity;
}
export function makeComposer(renderer, scene, camera, W, H, fx = {}) {
  const comp = new EffectComposer(renderer);
  comp.setPixelRatio(1); comp.setSize(W, H);
  comp.addPass(new RenderPass(scene, camera));
  let bokeh = null;
  if (fx.dof !== false) { bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.0025, maxblur: 0.006 }); comp.addPass(bokeh); }
  if (fx.bloom !== false) comp.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), fx.bloomStrength ?? 0.28, 0.5, 0.86));
  comp.addPass(new OutputPass());
  return { comp, bokeh };
}
