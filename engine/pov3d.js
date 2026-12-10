// pov3d.js — "Horor POV 3D" looks for motion-3D aan (zach-3d-films style). Switched on by a video style (gaya.js `real`):
//  01 BAHAN   every lit material gets noise, dirt and roughness variation from its world position (no flat colours)
//  02 CAHAYA  one sun, a physical (Rayleigh/Mie) sky and the sky as the only bounce light; ambient occlusion (GTAO)
//  03 KAMERA  optional first-person POV: eye level 1.6 m, 22 mm lens (36 mm film), walk bob and handheld drift
// It changes the scene in place and puts everything back when another style is chosen.
import { THREE, V, clamp, noise1 } from './core.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

// sky presets: elevation/azimuth of the sun in degrees; sun = light intensity; exp = exposure factor
export const LANGIT = {
  pagi: { elevation: 22, azimuth: 115, turbidity: 6, rayleigh: 1.6, sun: 3.0, col: '#fff0dc', env: 0.9, exp: 0.9, fog: '#c9d3dc' },
  siang: { elevation: 58, azimuth: 160, turbidity: 5, rayleigh: 1.2, sun: 3.2, col: '#fff7ec', env: 0.9, exp: 0.85, fog: '#cdd9e6' },
  sore: { elevation: 24, azimuth: 235, turbidity: 7, rayleigh: 2, sun: 3.1, col: '#ffd8a0', env: 0.95, exp: 0.85, fog: '#d8bc9c' },
  senja: { elevation: 4, azimuth: 200, turbidity: 8, rayleigh: 2.5, sun: 3.2, col: '#ffb070', env: 1.0, exp: 0.75, fog: '#a8826e' },
  malam: { elevation: -5, azimuth: 210, turbidity: 10, rayleigh: 3, sun: 0.45, col: '#8fa4ff', env: 1.4, exp: 0.95, fog: '#10141e', moon: true },
};
const TIME2SKY = { morning: 'pagi', noon: 'siang', afternoon: 'sore', sunset: 'senja', night: 'malam' };
export const skyFor = (real, time) => LANGIT[real === 'ikut' ? (TIME2SKY[time] || 'pagi') : real] || LANGIT.senja;

// ---- 01 BAHAN: grime injected into the material's own shader; amount is a shared uniform, 0 = clean ----
const GU = { value: 0 };
const NOISE = `
varying vec3 vGW; uniform float gAmt;
float gh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float gn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }
float gfbm(vec3 p){ return gn(p) * 0.5 + gn(p * 2.03) * 0.25 + gn(p * 4.11) * 0.15 + gn(p * 9.7) * 0.1; }
`;
function grimeMaterial(m) {
  if (!m || m.userData.g3 || m.isShaderMaterial || m.isMeshBasicMaterial || m.isSpriteMaterial || m.isPointsMaterial || m.isLineBasicMaterial || m.isShadowMaterial) return;
  if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial)) return;
  m.userData.g3 = true;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    sh.uniforms.gAmt = GU;
    sh.vertexShader = 'varying vec3 vGW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
        vGW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
      #else
        vGW = (modelMatrix * vec4(transformed, 1.0)).xyz;
      #endif`);
    sh.fragmentShader = NOISE + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if (gAmt > 0.0) {
        float n = gfbm(vGW * 1.7), sp = gn(vGW * 23.0), st = gn(vec3(vGW.x * 9.0, vGW.y * 0.6, vGW.z * 9.0));
        float low = 1.0 - smoothstep(0.0, 0.9, vGW.y);                       // dirt settles near the ground
        vec3 g = vec3(0.86 + n * 0.22) - max(0.0, n - 0.6) * 0.55 - low * 0.12 * n - smoothstep(0.82, 1.0, sp) * 0.10 - st * 0.05;
        g *= vec3(1.0, 0.985, 0.955);                                         // dirt is warm
        diffuseColor.rgb *= mix(vec3(1.0), clamp(g, 0.0, 1.2), gAmt);
      }`);
    if (sh.fragmentShader.includes('#include <roughnessmap_fragment>'))
      sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      if (gAmt > 0.0) roughnessFactor = clamp(mix(roughnessFactor, roughnessFactor * (0.7 + gfbm(vGW * 3.1 + 7.0) * 0.6) + 0.06, gAmt), 0.04, 1.0);`);
  };
  m.customProgramCacheKey = () => (prevKey ? prevKey() : '') + '|g3';
  m.needsUpdate = true;
}

// ---- 02 CAHAYA: physical sky + one sun, sky as the environment (bounce) ----
const envCache = new Map();
function skyEnv(renderer, P) {
  const key = [P.elevation, P.azimuth, P.turbidity, P.rayleigh].join();
  if (envCache.has(key)) return envCache.get(key);
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - P.elevation), THREE.MathUtils.degToRad(P.azimuth));
  const es = new THREE.Scene(); const s2 = new Sky(); s2.scale.setScalar(20); setSky(s2, P, sunDir); es.add(s2);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: P.moon ? 0x06070a : 0x4a4640 })); gr.rotation.x = -Math.PI / 2; gr.position.y = -0.5; es.add(gr);
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(es, 0.04).texture; pm.dispose();
  const out = { env, sunDir }; envCache.set(key, out); return out;
}
function setSky(s, P, sunDir) {
  const u = s.material.uniforms; u.turbidity.value = P.turbidity; u.rayleigh.value = P.rayleigh; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.86; u.sunPosition.value.copy(sunDir);
}

// one controller per player
export function makeReal3D({ renderer, scene, camera, comp, light, W, H }) {
  let on = null, saved = null, sky = null, ao = null, hidden = [];
  const clouds = () => scene.children.filter(o => o.isSprite && o.position.length() > 200);
  function enable(P) {
    if (!saved) saved = { env: scene.environment, envI: scene.environmentIntensity, hemi: light.hemi.intensity, fill: light.fill.intensity, rim: light.rim.intensity, sunI: light.sun.intensity, sunC: light.sun.color.clone(), fog: scene.fog?.color.clone(), sky: light.sky.visible, clouds: clouds().map(c => [c, c.visible]), mapSize: light.sun.shadow.mapSize.x };
    const E = skyEnv(renderer, P);
    if (!sky) { sky = new Sky(); sky.scale.setScalar(500); sky.frustumCulled = false; scene.add(sky); }
    setSky(sky, P, E.sunDir); sky.visible = true; light.sky.visible = false;
    for (const [c] of saved.clouds) c.visible = !P.moon && P.elevation > 2;
    scene.environment = E.env; scene.environmentIntensity = P.env;
    light.hemi.intensity = P.moon ? 0.05 : 0; light.fill.intensity = 0; light.rim.intensity = 0;          // no fill lights: sun + sky bounce only
    light.sun.intensity = P.sun; light.sun.color.set(P.col); light.sun.shadow.radius = 3;
    if (scene.fog) scene.fog.color.set(P.fog);
    if (!ao) { ao = new GTAOPass(scene, camera, W, H); ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1.2, scale: 1.2, samples: 12 }); ao.blendIntensity = 1; comp.insertPass(ao, 1); }
    ao.enabled = true; GU.value = 1; on = { P, sunDir: E.sunDir };
  }
  function disable() {
    if (!on) return; on = null; GU.value = 0;
    if (ao) ao.enabled = false; if (sky) sky.visible = false;
    if (saved) {
      scene.environment = saved.env; scene.environmentIntensity = saved.envI; light.hemi.intensity = saved.hemi; light.fill.intensity = saved.fill; light.rim.intensity = saved.rim;
      light.sun.intensity = saved.sunI; light.sun.color.copy(saved.sunC); if (saved.fog) scene.fog.color.copy(saved.fog); light.sky.visible = saved.sky; for (const [c, v] of saved.clouds) c.visible = v;
    }
    showBody();
  }
  // per frame: give new meshes (re-dressed characters, props) their grime; keep the sun on the sky's sun
  function frame(focus) {
    if (!on) return;
    scene.traverse(o => { if (o.isMesh || o.isInstancedMesh) { const m = o.material; if (Array.isArray(m)) m.forEach(grimeMaterial); else grimeMaterial(m); } });
    light.sun.position.copy(focus).addScaledVector(on.sunDir.y > 0.05 ? on.sunDir : V(on.sunDir.x, 0.35, on.sunDir.z).normalize(), 80); light.sun.target.position.copy(focus);
    if (sky) sky.position.copy(camera.position);
  }
  // 03 KAMERA: first person from character `id`
  function pov(dir, cast, id, t, sh, groundAt) {
    const yaw = dir.yaw(id, t), fw = V(Math.sin(yaw), 0, Math.cos(yaw));
    const head = dir.headPos(id, t), p = dir.pos(id, t);
    const g = groundAt(p.x, p.z), eyeH = Math.max(0.5, (head.y - 0.12) * (1.6 / 1.62));
    const v = dir.pos(id, t).distanceTo(dir.pos(id, Math.max(0, t - 0.1))) / 0.1, walk = clamp(v / 1.2, 0, 1);
    const eye = V(p.x, g + eyeH, p.z).addScaledVector(fw, 0.14);
    eye.y += Math.sin(t * Math.PI * 2 * 1.8) * 0.022 * walk; eye.x += noise1(t * 0.6, 3) * 0.012; eye.z += noise1(t * 0.6, 4) * 0.012;
    // what we look at: the shot's subject when it is someone else, else the nearest person, else down the street
    let tgt = null; const sid = sh.subject || sh.a || sh.to || sh.b;
    if (sid && sid !== id && cast[sid]) tgt = dir.headPos(sid, t);
    if (!tgt) { const o = dir.ids.filter(x => x !== id).map(x => dir.headPos(x, t)).filter(q => q.distanceTo(eye) < 7 && q.clone().sub(eye).setY(0).normalize().dot(fw) > -0.2).sort((a, b) => a.distanceTo(eye) - b.distanceTo(eye))[0]; if (o) tgt = o; }
    if (!tgt) tgt = eye.clone().addScaledVector(fw, 8).add(V(0, -0.35, 0));
    tgt.x += noise1(t * 0.45, 7) * 0.05; tgt.y += noise1(t * 0.5, 8) * 0.04 + Math.sin(t * Math.PI * 2 * 0.9) * 0.02 * walk;
    // hide our own body (we are the camera)
    const mine = [cast[id]?.root, cast[id]?.hp].filter(Boolean); for (const o of hidden) if (!mine.includes(o)) o.visible = true; for (const o of mine) o.visible = false; hidden = mine;
    const aspect = W / H, filmH = 36 / Math.max(aspect, 1), fov = THREE.MathUtils.radToDeg(2 * Math.atan(filmH / 2 / 22));
    return { pos: eye, tgt, fov };
  }
  function showBody() { for (const o of hidden) o.visible = true; hidden = []; }
  function dispose() { showBody(); if (ao) { comp.removePass?.(ao); ao.dispose?.(); ao = null; } if (sky) { scene.remove(sky); sky.geometry.dispose(); sky.material.dispose(); sky = null; } }
  return { enable, disable, frame, pov, showBody, dispose, get on() { return on; } };
}
