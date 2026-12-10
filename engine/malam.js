// Malam: the night look from the reference pictures, added to every outdoor place at night:
// a big glowing moon, warm string lights (lampu tali) strung above the characters, red/orange lanterns,
// warm pools of light on the ground and slow fireflies. Indoors (atmos.inside) nothing is added.
import * as THREE from 'three';

const glowTex = (() => { let t; return () => t || (t = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return x; })()); })();
const moonTex = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(110, 110, 10, 128, 128, 120); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(0.85, '#f3ecd2'); gr.addColorStop(1, '#e2d8b8');
  g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(170,160,135,0.35)'; for (const [x, y, r] of [[90, 100, 26], [160, 150, 34], [120, 190, 18], [175, 80, 14], [70, 165, 12]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

const sprite = (tex, color, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(size); return s; };

export function hiasMalam({ scene, world, cfg, light, centers, groundAt }) {
  const root = new THREE.Group(); root.name = 'malam'; scene.add(root);
  const tick = [];
  if ((cfg?.time || 'morning') !== 'night') return { root, exp: 1, update() {} };

  // 1. moon, where the night "sun" (moonlight) comes from, with a soft halo
  const dir = (light?.SUN ? light.SUN.clone() : new THREE.Vector3(0.4, 0.6, -0.6)).normalize();
  if (dir.y < 0.25) dir.y = 0.25; dir.normalize();
  const moonPos = dir.clone().multiplyScalar(420);
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), fog: false, depthWrite: false })); moon.scale.setScalar(34); moon.position.copy(moonPos); moon.renderOrder = -1; root.add(moon);
  const halo = sprite(glowTex(), '#b9c8ff', 150, 0.5); halo.position.copy(moonPos).multiplyScalar(1.01); root.add(halo);
  if (cfg?.atmos?.inside) return { root, exp: 1, update() {} };

  // night mood like the references: deep blue ambience, colour only from the warm lamps
  scene.environmentIntensity = Math.min(scene.environmentIntensity ?? 0.3, 0.1);
  if (light?.fill) { light.fill.color.set('#9fb0ff'); light.fill.intensity = 0.45; }
  if (light?.hemi) light.hemi.intensity = Math.min(light.hemi.intensity, 0.42);
  // whole facades lit with a flat white emissive read as daylight: keep them dim and warm
  scene.traverse(o => { const ms = o.isMesh ? [].concat(o.material) : []; for (const m of ms) if (m && m.emissive && m.map && !m.emissiveMap && m.emissiveIntensity > 0 && m.emissiveIntensity < 0.5 && m.emissive.r > 0.9 && m.emissive.g > 0.9 && m.emissive.b > 0.9) { m.emissive.set('#ffc890'); m.emissiveIntensity = 0.1; } });
  // big pale surfaces (sidewalks, plastered walls, facades) read as daylit under the lamps: darken their colour at night
  const done = new Set();
  scene.traverse(o => { if (!o.isMesh || !o.geometry) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const r = (g.boundingSphere?.radius || 0) * Math.max(o.scale.x, o.scale.y, o.scale.z);
    if (r < 2.5) return; for (const m of [].concat(o.material)) { if (!m || !m.color || done.has(m) || m.isMeshBasicMaterial || m.isSpriteMaterial) continue; done.add(m);
      const hsl = {}; m.color.getHSL(hsl); if (hsl.l > 0.35) m.color.multiplyScalar(hsl.l > 0.7 ? 0.55 : 0.7); } });
  // where the characters are: string lights go above them, not on them
  const pts = (centers?.() || []).filter(p => p && isFinite(p.x));
  const C = pts.length ? pts.reduce((a, p) => a.add(new THREE.Vector3(p.x, 0, p.z)), new THREE.Vector3()).multiplyScalar(1 / pts.length) : new THREE.Vector3();
  let R = 0; for (const p of pts) R = Math.max(R, Math.hypot(p.x - C.x, p.z - C.z));
  const span = Math.min(9, Math.max(5, R * 2 + 4));
  const gy = (x, z) => { try { return groundAt ? groundAt(x, z) || 0 : 0; } catch (e) { return 0; } };

  const poleM = new THREE.MeshStandardMaterial({ color: '#3a2c22', roughness: 0.8 });
  const wireM = new THREE.LineBasicMaterial({ color: '#1c1a18' });
  const COL = ['#ffd27a', '#ffb45a', '#fff0b8', '#ff9f6a', '#ffe08a'];
  const bulbG = new THREE.SphereGeometry(0.055, 8, 6);
  const bulbMs = COL.map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 3.2, roughness: 0.4 }));
  const strand = (a, b, sag, n) => {
    const P = []; for (let i = 0; i <= 24; i++) { const t = i / 24; const p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); P.push(p); }
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(P), wireM));
    const curve = new THREE.CatmullRomCurve3(P); const bulbs = [];
    for (let i = 1; i < n; i++) { const p = curve.getPoint(i / n); const m = new THREE.Mesh(bulbG, bulbMs[i % bulbMs.length]); m.position.copy(p).y -= 0.07; root.add(m); bulbs.push(m);
      const s = sprite(glowTex(), COL[i % COL.length], 0.55, 0.55); s.position.copy(m.position); root.add(s); bulbs.push(s); }
    return { curve, bulbs };
  };
  const pole = (x, z, h) => { const y0 = gy(x, z); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, h, 8), poleM); m.position.set(x, y0 + h / 2, z); m.castShadow = true; root.add(m); return new THREE.Vector3(x, y0 + h - 0.1, z); };

  // 2. two strands crossing above the characters, tied to thin poles
  const H = 3.6, s2 = span / 2;
  const A = pole(C.x - s2, C.z - 1.6, H), B = pole(C.x + s2, C.z - 1.6, H + 0.2);
  const A2 = pole(C.x - s2 + 0.6, C.z + 2.2, H + 0.1), B2 = pole(C.x + s2 - 0.4, C.z + 2.4, H);
  const st = [strand(A, B, 0.55, 18), strand(A2, B2, 0.5, 16), strand(A, B2, 0.7, 20)];

  // 3. paper lanterns hanging from the strands, swaying
  const lanCol = ['#e0342c', '#f08a24', '#e0342c', '#ffcc4d'];
  const lanterns = [];
  st.forEach((s, j) => [0.3, 0.68].forEach((t, k) => {
    const p = s.curve.getPoint(t), col = lanCol[(j * 2 + k) % lanCol.length];
    const piv = new THREE.Group(); piv.position.copy(p); root.add(piv);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.25, 4), poleM); cord.position.y = -0.12; piv.add(cord);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.6, roughness: 0.6 }));
    body.scale.set(1, 1.15, 1); body.position.y = -0.46; piv.add(body);
    for (const y of [-0.22, -0.7]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12), new THREE.MeshStandardMaterial({ color: '#2a1a12' })); cap.position.y = y; piv.add(cap); }
    for (let r = 0; r < 4; r++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.006, 4, 20), new THREE.MeshStandardMaterial({ color: '#5a1a10' })); rib.rotation.y = r * Math.PI / 4; rib.scale.y = 1.15; rib.position.y = -0.46; piv.add(rib); }
    const tas = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.16, 6), new THREE.MeshStandardMaterial({ color: '#ffcc4d' })); tas.position.y = -0.8; piv.add(tas);
    const g = sprite(glowTex(), col, 0.95, 0.35); g.position.y = -0.46; piv.add(g);
    lanterns.push({ piv, ph: j * 1.7 + k * 2.3 });
  }));

  // 4. warm pools of light on the ground (few lights: cheap on phones)
  for (const [p, c, i] of [[st[0].curve.getPoint(0.5), '#ffc27a', 9], [st[1].curve.getPoint(0.45), '#ffb066', 8], [st[2].curve.getPoint(0.5), '#ffd090', 7]]) {
    const L = new THREE.PointLight(c, i, 9, 1.6); L.position.copy(p).y -= 0.3; root.add(L);
  }

  // 5. fireflies / warm specks drifting around
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const NF = 26, fg = new THREE.BufferGeometry(), fp = new Float32Array(NF * 3), seed = [];
  for (let i = 0; i < NF; i++) seed.push([C.x + (rnd() - 0.5) * span * 1.4, 0.6 + rnd() * 2.6, C.z + (rnd() - 0.5) * 7, rnd() * 6.28]);
  fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const ff = new THREE.Points(fg, new THREE.PointsMaterial({ map: glowTex(), color: '#ffe9a0', size: 0.14, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); root.add(ff);

  if (light?.sun) light.sun.intensity = Math.min(light.sun.intensity, 0.4);
  if (light?.rim) light.rim.intensity = Math.min(light.rim.intensity, 0.9);
  return {
    root, exp: 0.45,
    update(t) {
      for (const l of lanterns) { l.piv.rotation.z = Math.sin(t * 1.1 + l.ph) * 0.07; l.piv.rotation.x = Math.sin(t * 0.8 + l.ph * 1.3) * 0.05; }
      st.forEach((s, j) => s.bulbs.forEach((b, i) => { if (b.isSprite) b.material.opacity = 0.42 + 0.18 * Math.sin(t * 2.2 + i * 1.7 + j); }));
      for (let i = 0; i < NF; i++) { const [x, y, z, ph] = seed[i]; fp[i * 3] = x + Math.sin(t * 0.4 + ph) * 0.6; fp[i * 3 + 1] = y + Math.sin(t * 0.7 + ph * 2) * 0.3; fp[i * 3 + 2] = z + Math.cos(t * 0.35 + ph) * 0.6; }
      fg.attributes.position.needsUpdate = true; ff.material.opacity = 0.6 + 0.4 * Math.sin(t * 3);
    },
  };
}
