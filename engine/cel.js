// cel.js — "Malam Lentera (cel)" looks for motion-3D aan. Six rules, applied to the whole scene while the style is on:
//  1 MODEL       the real shapes (characters keep real proportions, see karakter-gaya.js)
//  2 BASE COLOUR one flat colour per material (textures averaged into one colour)
//  3 LIGHTING    night: moon, paper lanterns, street lamps
//  4 CEL SHADING light snapped into bands
//  5 INK LINES   drawn outlines (characters: ink hull; scene: edge pass in gaya.js)
//  6 ATMOSPHERE  haze, light beams, steam
import { THREE, V, canvasTex } from './core.js';

export const CEL = {
  lentera: { lanterns: 8, lamps: 2, steam: 2, haze: 0.028, moon: 0.7, beams: 1 },
  pasar: { lanterns: 14, lamps: 2, steam: 5, haze: 0.032, moon: 0.5, beams: 1 },
  bulan: { lanterns: 3, lamps: 1, steam: 1, haze: 0.022, moon: 1.2, beams: 1.5 },
  kabut: { lanterns: 7, lamps: 2, steam: 3, haze: 0.055, moon: 0.6, beams: 1.7 },
};
const CU = { value: 0 };
function avgMapColor(map) {
  try { const img = map?.image; if (!img || !img.width) return null; const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 4, 4); const d = g.getImageData(0, 0, 4, 4).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < 64; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; } return new THREE.Color(r / 4080, gg / 4080, b / 4080).convertSRGBToLinear(); } catch (e) { return null; }
}
// 2 + 4: flat base colour and banded light, injected into the material's own shader (celAmt 0 = off)
function celMaterial(m) {
  if (!m || m.userData.cel || m.isShaderMaterial || m.isMeshBasicMaterial || m.isMeshToonMaterial || m.isSpriteMaterial || m.isPointsMaterial || m.isLineBasicMaterial || m.isShadowMaterial) return;
  if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return;
  m.userData.cel = true;
  const flat = m.color ? m.color.clone() : new THREE.Color(1, 1, 1); const a = m.map ? avgMapColor(m.map) : null; if (a) flat.multiply(a);
  const FU = { value: flat };
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    sh.uniforms.celAmt = CU; sh.uniforms.celFlat = FU;
    sh.fragmentShader = 'uniform float celAmt; uniform vec3 celFlat;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n  if (celAmt > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, celFlat, celAmt);')
      .replace('#include <opaque_fragment>', `if (celAmt > 0.0) { vec3 cb = max(diffuseColor.rgb, vec3(0.02)); vec3 rr = outgoingLight / cb; float lv = max(rr.r, max(rr.g, rr.b));
    float q = lv < 0.05 ? 0.025 : lv < 0.3 ? 0.16 : lv < 0.85 ? 0.55 : lv < 1.7 ? 1.05 : 1.7;
    outgoingLight = mix(outgoingLight, outgoingLight * (q / max(lv, 1e-3)), celAmt); }
  #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (prevKey ? prevKey() : '') + '|cel';
  m.needsUpdate = true;
}

let TEX = null;
function tex() {
  if (TEX) return TEX;
  const radial = (stops) => canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  TEX = {
    halo: radial([[0, 'rgba(255,200,120,0.9)'], [0.35, 'rgba(255,160,70,0.35)'], [1, 'rgba(255,140,60,0)']]),
    moon: radial([[0, 'rgba(245,248,255,1)'], [0.42, 'rgba(235,240,255,1)'], [0.48, 'rgba(180,200,255,0.35)'], [1, 'rgba(150,170,255,0)']]),
    steam: radial([[0, 'rgba(235,238,245,0.85)'], [0.5, 'rgba(225,230,240,0.35)'], [1, 'rgba(220,225,235,0)']]),
    beam: canvasTex(4, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,210,150,0.0)'); gr.addColorStop(0.08, 'rgba(255,210,150,0.9)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }),
  };
  return TEX;
}

export function makeCel({ scene, light, centers, groundAt }) {
  let on = null, saved = null, G = null, puffs = [], swing = [], beams = [], moonDir = V(-0.45, 0.62, -0.64).normalize();
  function build(P) {
    if (G) { scene.remove(G); G.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); }
    G = new THREE.Group(); G.userData.noCel = true; scene.add(G); puffs = []; swing = []; beams = [];
    const T = tex();
    // path through the places the cast stands: lanterns hang along it, lamps stand beside it
    const pts = centers().filter(Boolean); const c = pts.reduce((a, p) => a.add(p), V()).multiplyScalar(1 / Math.max(1, pts.length));
    let a = pts[0] || c.clone().add(V(-4, 0, 0)), b = pts[pts.length - 1] || c.clone().add(V(4, 0, 0));
    if (a.distanceTo(b) < 6) { a = c.clone().add(V(-5, 0, 0)); b = c.clone().add(V(5, 0, 0)); }
    const dir = b.clone().sub(a).setY(0).normalize(), side = V(-dir.z, 0, dir.x), len = a.distanceTo(b) + 6;
    const start = a.clone().addScaledVector(dir, -3);
    const paper = new THREE.MeshBasicMaterial({ color: '#ffb35a' }), cap = new THREE.MeshBasicMaterial({ color: '#2a1408' }), red = new THREE.MeshBasicMaterial({ color: '#ff7a3a' });
    const beamMat = new THREE.MeshBasicMaterial({ map: T.beam, transparent: true, opacity: 0.11 * P.beams, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const lights = [];
    for (let i = 0; i < P.lanterns; i++) {
      const u = (i + 0.5) / P.lanterns, s = i % 2 ? 1 : -1;
      const p = start.clone().addScaledVector(dir, u * len).addScaledVector(side, s * (2.2 + (i % 3) * 0.3)); const gy = groundAt ? groundAt(p.x, p.z) : 0;
      const L = new THREE.Group(); L.position.set(p.x, gy + 2.55 + (i % 2) * 0.25, p.z); G.add(L); swing.push([L, i * 1.7]);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), i % 4 === 3 ? red : paper); body.scale.set(1, 1.25, 1); L.add(body);
      for (const y of [0.25, -0.25]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12), cap); k.position.y = y; L.add(k); }
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 4), cap); str.position.y = 0.55; L.add(str);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.halo, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(1.5); L.add(halo);
      lights.push(L);
    }
    for (let i = 0; i < P.lamps; i++) {
      const p = c.clone().addScaledVector(dir, (i ? 1 : -1) * 4.5).addScaledVector(side, (i ? -1 : 1) * 3.2); const gy = groundAt ? groundAt(p.x, p.z) : 0;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 8), cap); post.position.set(p.x, gy + 1.8, p.z); G.add(post);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.34), new THREE.MeshBasicMaterial({ color: '#ffe2a8' })); head.position.set(p.x, gy + 3.65, p.z); G.add(head);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 1.5, 3.5, 24, 1, true), beamMat.clone()); beam.position.set(p.x, gy + 1.85, p.z); G.add(beam); beams.push([beam, beamMat.opacity, 1.5]);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.halo, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(2.2); halo.position.copy(head.position); G.add(halo);
      const pl = new THREE.PointLight('#ffd9a0', 16, 13, 1.6); pl.position.set(p.x, gy + 3.4, p.z); G.add(pl);
    }
    // three warm lights for the lanterns nearest the middle (more would slow phones down)
    lights.map(L => [L, L.position.distanceTo(c)]).sort((x, y) => x[1] - y[1]).slice(0, 3).forEach(([L]) => { const pl = new THREE.PointLight('#ffad5a', 7, 8, 1.6); pl.position.copy(L.position).add(V(0, -0.2, 0)); G.add(pl);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.9, 2.3, 20, 1, true), beamMat.clone()); beam.position.copy(L.position).add(V(0, -1.25, 0)); G.add(beam); beams.push([beam, beamMat.opacity, 0.9]); });
    // moon, and moonbeams slanting through the haze
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.moon, transparent: true, depthWrite: false, fog: false })); moon.scale.setScalar(34); moon.position.copy(c).addScaledVector(moonDir, 260); G.add(moon); G.userData.moon = moon;
    const mb = new THREE.MeshBasicMaterial({ color: '#9fb6ff', transparent: true, opacity: 0.045 * P.beams, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (let i = 0; i < 4; i++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.1 + i * 0.4, 40), mb); pl.position.copy(c).addScaledVector(side, (i - 1.5) * 3.5).add(V(0, 0, 0)).addScaledVector(moonDir, 20); pl.lookAt(pl.position.clone().add(side)); pl.quaternion.multiply(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(0, moonDir.y, -Math.hypot(moonDir.x, moonDir.z)).normalize())); G.add(pl); }
    // steam: puffs rising from a few spots near the cast (stalls, drains, warm food)
    const sm = new THREE.SpriteMaterial({ map: T.steam, transparent: true, opacity: 0.3, depthWrite: false });
    for (let s = 0; s < P.steam; s++) {
      const p = start.clone().addScaledVector(dir, (s + 0.7) / (P.steam + 0.4) * len).addScaledVector(side, (s % 2 ? 1 : -1) * 1.6); const gy = groundAt ? groundAt(p.x, p.z) : 0;
      for (let i = 0; i < 12; i++) { const m = new THREE.Sprite(sm.clone()); G.add(m); puffs.push({ m, base: V(p.x, gy + 0.35, p.z), ph: i / 12, seed: s * 7 + i }); }
    }
  }
  function enable(P) {
    if (!saved) {
      const u = light.sky.material.uniforms;
      saved = { hemi: light.hemi.intensity, hemiC: light.hemi.color.clone(), hemiG: light.hemi.groundColor.clone(), fill: light.fill.intensity, rim: light.rim.intensity, sunI: light.sun.intensity, sunC: light.sun.color.clone(),
        fog: scene.fog, envI: scene.environmentIntensity, sky: { top: u.top.value.clone(), mid: u.mid.value.clone(), hor: u.hor.value.clone(), night: u.night.value, sunDir: u.sunDir.value.clone() },
        clouds: scene.children.filter(o => o.isSprite && o.position.length() > 200).map(c => [c, c.visible]) };
    }
    const u = light.sky.material.uniforms; u.top.value.set(0.01, 0.015, 0.05); u.mid.value.set(0.03, 0.045, 0.12); u.hor.value.set(0.1, 0.1, 0.18); u.night.value = 1; u.sunDir.value.copy(moonDir);
    light.sky.visible = true; for (const [cl] of saved.clouds) cl.visible = false;
    light.hemi.intensity = 0.35; light.hemi.color.set('#3a4f8f'); light.hemi.groundColor.set('#1a1410'); light.fill.intensity = 0; light.rim.intensity = 0;
    light.sun.intensity = P.moon * 1.4; light.sun.color.set('#a9bcff');
    scene.fog = new THREE.FogExp2(new THREE.Color('#1a2140'), P.haze); scene.environmentIntensity = 0.12;
    build(P); G.visible = true; CU.value = 1; on = { P };
  }
  function disable() {
    if (!on) return; on = null; CU.value = 0; if (G) G.visible = false;
    if (saved) {
      const u = light.sky.material.uniforms; u.top.value.copy(saved.sky.top); u.mid.value.copy(saved.sky.mid); u.hor.value.copy(saved.sky.hor); u.night.value = saved.sky.night; u.sunDir.value.copy(saved.sky.sunDir);
      for (const [cl, v] of saved.clouds) cl.visible = v;
      light.hemi.intensity = saved.hemi; light.hemi.color.copy(saved.hemiC); light.hemi.groundColor.copy(saved.hemiG); light.fill.intensity = saved.fill; light.rim.intensity = saved.rim;
      light.sun.intensity = saved.sunI; light.sun.color.copy(saved.sunC); scene.fog = saved.fog; scene.environmentIntensity = saved.envI;
    }
  }
  function frame(t, focus, camPos) {
    if (!on) return;
    scene.traverse(o => { if (o.userData.noCel) return; if (o.isMesh) { const m = o.material; if (Array.isArray(m)) m.forEach(celMaterial); else celMaterial(m); } });
    light.sun.position.copy(focus).addScaledVector(moonDir, 80); light.sun.target.position.copy(focus);
    for (const [L, ph] of swing) { L.rotation.z = Math.sin(t * 1.3 + ph) * 0.06; L.rotation.x = Math.cos(t * 1.1 + ph) * 0.04; }
    for (const p of puffs) { const k = (t * 0.22 + p.ph) % 1; p.m.position.copy(p.base).add(V(Math.sin(p.seed + t * 0.7) * 0.25 * k, k * 2.4, Math.cos(p.seed * 1.3 + t * 0.6) * 0.2 * k)); p.m.scale.setScalar(0.35 + k * 1.3); p.m.material.opacity = Math.sin(Math.PI * k) * 0.26 * (camPos ? Math.min(1, Math.max(0, (p.m.position.distanceTo(camPos) - 1.6) / 2.5)) : 1); }
    // a beam or steam right in front of the lens would wash the whole frame out: fade them near the camera
    if (camPos) for (const [bm, op, r] of beams) { const d = Math.hypot(camPos.x - bm.position.x, camPos.z - bm.position.z); bm.material.opacity = op * Math.min(1, Math.max(0, (d - r - 0.6) / 3)); }
    if (G?.userData.moon && camPos) G.userData.moon.position.copy(camPos).addScaledVector(moonDir, 260);
  }
  function dispose() { disable(); if (G) { scene.remove(G); G.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); G = null; } }
  return { enable, disable, frame, dispose, get on() { return on; } };
}
