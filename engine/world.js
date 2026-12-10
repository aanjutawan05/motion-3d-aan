// world.js — sets (city street), lighting by time of day, props, extras, cat
import { THREE, RoundedBoxGeometry, M, mesh, group, rng, V, clamp, lerp, smooth, canvasTex, triOutline } from './core.js';

export const LIGHTING = {
  morning: { sun: [0.6, 0.3, -0.74], sunColor: '#ffbe78', sunI: 4.2, hemiSky: '#a9c8f0', hemiGround: '#9a7350', hemiI: 0.95, fog: '#f7c48e', sky: [[0.42, 0.64, 0.90], [0.80, 0.83, 0.90], [1.0, 0.78, 0.55]], exposure: 1.0, lit: 0.3 },
  noon: { sun: [0.3, 0.85, -0.4], sunColor: '#fff4e2', sunI: 4.0, hemiSky: '#b9d6ff', hemiGround: '#8f8170', hemiI: 1.1, fog: '#cfe0f2', sky: [[0.30, 0.55, 0.92], [0.62, 0.78, 0.95], [0.85, 0.90, 0.96]], exposure: 0.95, lit: 0.1 },
  sunset: { sun: [-0.7, 0.12, 0.7], sunColor: '#ff9a52', sunI: 4.0, hemiSky: '#8c8fd0', hemiGround: '#a0603a', hemiI: 0.8, fog: '#f39a6a', sky: [[0.28, 0.30, 0.62], [0.85, 0.55, 0.55], [1.0, 0.62, 0.35]], exposure: 1.05, lit: 0.6 },
  night: { sun: [0.4, 0.6, -0.6], sunColor: '#8fa8ff', sunI: 0.7, hemiSky: '#3a4a7a', hemiGround: '#20180f', hemiI: 0.55, fog: '#1c2340', sky: [[0.03, 0.05, 0.14], [0.08, 0.10, 0.25], [0.20, 0.18, 0.30]], exposure: 1.25, lit: 0.85 },
};

export function buildLighting(scene, time = 'morning') {
  const L = LIGHTING[time] || LIGHTING.morning;
  const SUN = V(...L.sun).normalize();
  scene.fog = new THREE.Fog(new THREE.Color(L.fog), 45, time === 'night' ? 160 : 230);
  const hemi = new THREE.HemisphereLight(L.hemiSky, L.hemiGround, L.hemiI); scene.add(hemi);
  const sun = new THREE.DirectionalLight(L.sunColor, L.sunI);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sc.near = 1; sc.far = 160;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(time === 'night' ? '#ffcf9a' : '#ffe7d0', time === 'night' ? 1.2 : 0.85); scene.add(fill); scene.add(fill.target);
  // rim (back) light: a thin bright edge on hair and shoulders separates the characters from the background, so the
  // picture reads in depth instead of flat; colour follows the time of day (warm sun, cool moon)
  const RIM = { morning: ['#ffd9a8', 1.6], noon: ['#fff6e6', 1.2], sunset: ['#ffb070', 2.0], night: ['#8fb4ff', 1.8] }[time] || ['#ffffff', 1.3];
  const rim = new THREE.DirectionalLight(RIM[0], RIM[1]); scene.add(rim); scene.add(rim.target);
  const [top, mid, hor] = L.sky;
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: SUN }, top: { value: new THREE.Vector3(...top) }, mid: { value: new THREE.Vector3(...mid) }, hor: { value: new THREE.Vector3(...hor) }, night: { value: time === 'night' ? 1 : 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 sunDir, top, mid, hor; uniform float night;
      float h21(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){ float h = clamp(vDir.y,0.0,1.0);
      vec3 c = mix(hor, mid, smoothstep(0.0,0.18,h)); c = mix(c, top, smoothstep(0.15,0.7,h));
      float s = max(dot(normalize(vDir), normalize(sunDir)),0.0);
      c += (1.0-night)*(vec3(1.0,0.72,0.4)*pow(s,8.0)*0.55 + vec3(1.0,0.9,0.7)*pow(s,300.0)*3.0);
      c += night*vec3(0.9,0.92,1.0)*pow(s,900.0)*2.0;
      if(night>0.5){ vec3 q = floor(normalize(vDir)*300.0); float st = step(0.9975, h21(q)); c += st*vec3(1.0)*smoothstep(0.1,0.4,h); }
      gl_FragColor = vec4(c,1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyMat); scene.add(sky);
  if (time !== 'night') {
    const cloudTex = canvasTex(256, 128, (g, w, h) => { const r = rng(5); for (let i = 0; i < 40; i++) { const x = 30 + r() * 196, y = 50 + r() * 40, rr = 15 + r() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,244,230,0.7)'); gr.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
    for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: 0.85 })); const a = -1.4 + i * 0.35; s.position.set(Math.sin(a) * 300, 70 + (i % 3) * 25, Math.cos(a) * 300 * (i % 2 ? 1 : -1)); s.scale.set(140, 55, 1); scene.add(s); }
  }
  return {
    L, SUN, sun, fill, rim, sky, hemi,
    update(focus, camPos) {
      sun.position.copy(focus.clone().add(SUN.clone().multiplyScalar(80))); sun.target.position.copy(focus);
      const fd = camPos.clone().sub(focus).setY(0).normalize();
      rim.position.copy(focus.clone().sub(fd.clone().multiplyScalar(8)).add(V(fd.z * 3, 5, -fd.x * 3))); rim.target.position.copy(focus);
      fill.position.copy(focus.clone().add(fd.multiplyScalar(10)).add(V(0, 4, 0))); fill.target.position.copy(focus);
      sky.position.copy(camPos);
    },
  };
}

// ---------------------------------------------------------------- CITY SET
export function buildCity(scene, cfg = {}) {
  const time = cfg.time || 'morning'; const lit = (LIGHTING[time] || LIGHTING.morning).lit;
  const CURB = cfg.curbZ ?? 30; const ROADW = 8;
  const city = group(scene);
  const box = (w, h, d, mat, x, y, z, shadow = true) => { const m = mesh(new THREE.BoxGeometry(w, h, d), mat, city, [x, y, z]); m.castShadow = shadow; m.receiveShadow = true; return m; };
  const texMat = (tex, rx, ry, o = {}) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return M('#ffffff', Object.assign({ map: t, roughness: 0.8 }, o)); };
  const facadeTex = (base, gt, gb, seed) => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = 26 + i * 128, y = 30 + j * 128, ww = 76, hh = 80;
      const gr = g.createLinearGradient(x, y, x, y + hh); gr.addColorStop(0, gt); gr.addColorStop(1, gb); g.fillStyle = gr; g.fillRect(x, y, ww, hh);
      if (r() < lit) { g.fillStyle = time === 'night' ? 'rgba(255,205,130,0.95)' : 'rgba(255,200,120,0.55)'; g.fillRect(x + 4, y + hh * 0.3, ww - 8, hh * 0.65); }
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + hh, ww, 6); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + ww / 2 - 2, y, 4, hh);
    }
  });
  const nightE = time === 'night' ? { emissive: '#ffffff', emissiveIntensity: 0.35 } : {};
  const facades = [['#e7d3b5', '#a9c7e0', '#5b7290'], ['#d9a77f', '#b8d2e6', '#5e6f86'], ['#c7c9cf', '#9fc1df', '#4f6584'], ['#efe2c9', '#c5dcef', '#6a7f9d'], ['#b98a6e', '#a6c3dc', '#4c5f7c'], ['#dcc39a', '#b6d0e4', '#566c8a']].map((a, i) => facadeTex(...a, i + 2));
  const glassTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9cc6ea'); gr.addColorStop(0.5, '#f3c995'); gr.addColorStop(1, '#6f8fb3'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,50,70,0.55)'; g.lineWidth = 5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); } g.lineWidth = 3; for (let j = 0; j <= 8; j++) { g.beginPath(); g.moveTo(0, j * 32); g.lineTo(w, j * 32); g.stroke(); } if (time === 'night') { const r = rng(4); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) if (r() < 0.5) { g.fillStyle = 'rgba(255,210,140,0.9)'; g.fillRect(i * 64 + 4, j * 32 + 4, 56, 24); } } });
  const tileTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c9b8a2'; g.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 190 + r() * 25; g.fillStyle = `rgb(${v},${v - 14},${v - 32})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } });
  const asphaltTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4a4a50'; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 2500; i++) { const v = 60 + r() * 40; g.fillStyle = `rgba(${v},${v},${v + 5},0.6)`; g.fillRect(r() * w, r() * h, 2, 2); } });

  mesh(new THREE.PlaneGeometry(600, 600), M('#9b8b78'), city, [0, -0.01, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
  box(5.7, 0.12, CURB + 80, texMat(tileTex, 5.7 / 1.2, (CURB + 80) / 1.2, { roughness: 0.5 }), -0.15, 0.06, (CURB - 80) / 2);
  box(0.25, 0.16, CURB + 80, M('#b5aa9c'), 2.75, 0.08, (CURB - 80) / 2);
  box(8.2, 0.04, 400, texMat(asphaltTex, 8, 50, { roughness: 0.75 }), 7.0, 0.02, 0);
  for (let z = -140; z < 140; z += 6) box(0.15, 0.045, 3, M('#f1ead8'), 7.0, 0.025, z, false);
  box(5, 0.12, 400, texMat(tileTex, 4, 330), 13.6, 0.06, 0);
  const csz = CURB + ROADW / 2;
  box(120, 0.05, ROADW, texMat(asphaltTex, 15, 1, { roughness: 0.75 }), 0, 0.03, csz);
  for (let i = -5; i <= 5; i++) box(0.5, 0.055, ROADW * 0.85, M('#f4f1e8', { roughness: 0.6 }), i * 0.9, 0.032, csz, false);
  box(80, 0.11, 6, texMat(tileTex, 66, 5), -37, 0.055, CURB + ROADW + 3);
  box(5.7, 0.12, 6, texMat(tileTex, 5, 5), -0.15, 0.06, CURB + ROADW + 3);

  function building(x, z, w, d, h, tex) {
    const fm = texMat(tex, Math.max(1, w / 3.2), Math.max(1, h / 3.3), nightE), fm2 = texMat(tex, Math.max(1, d / 3.2), Math.max(1, h / 3.3), nightE);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [fm2, fm2, M('#8d7f72'), M('#8d7f72'), fm, fm]);
    b.position.set(x, h / 2 + 0.12, z); b.castShadow = true; b.receiveShadow = true; city.add(b);
    box(w + 0.3, 0.4, d + 0.3, M('#7b6e62'), x, h + 0.32, z);
  }
  function storefront(xFace, z, len, awning) {
    const g = group(city, [xFace, 0.12, z]);
    mesh(new THREE.BoxGeometry(0.1, 2.3, len - 0.8), M('#2f3a44', { roughness: 0.1, metalness: 0.2, emissive: '#ffb468', emissiveIntensity: time === 'night' ? 0.9 : 0.18 }), g, [0.06, 1.35, 0]);
    mesh(new THREE.BoxGeometry(0.2, 0.35, len), M('#555'), g, [0.08, 2.75, 0]);
    const n = Math.floor(len / 0.5);
    for (let i = 0; i < n; i++) mesh(new THREE.BoxGeometry(1.0, 0.05, len / n), M(i % 2 ? '#f3ede2' : awning), g, [0.55, 2.55, -len / 2 + (i + 0.5) * len / n], [0, 0, -0.32]);
    mesh(new RoundedBoxGeometry(0.5, 0.45, 0.5, 2, 0.06), M('#8b5a3c'), g, [0.35, 0.22, len / 2 - 0.6]);
    mesh(new THREE.SphereGeometry(0.33, 10, 8), M('#5f8f3e'), g, [0.35, 0.65, len / 2 - 0.6]);
  }
  const r = rng(11);
  { let z = -90, k = 0; const aw = ['#2f7d6d', '#c0392b', '#2c5aa0', '#d88c2a', '#7a3e8e'];
    while (z < CURB - 0.5) { const w = 6 + r() * 5, len = Math.min(w, CURB - 0.5 - z), h = 9 + r() * 22; building(-10, z + len / 2, 14, len - 0.2, h, facades[k % 6]); storefront(-3.0, z + len / 2, len - 0.6, aw[k % 5]); z += len; k++; }
    z = -100; k = 3; while (z < CURB) { const w = 8 + r() * 6, h = 10 + r() * 28; building(23.1, z + w / 2, 14, w - 0.3, h, facades[k % 6]); z += w; k++; } }
  const tz = CURB + ROADW + 6;
  for (const [x, w, h, dz] of [[-21, 16, 85, 6], [20, 16, 72, 6], [-38, 18, 55, 14], [38, 20, 92, 12], [-8, 10, 20, 26], [7, 9, 16, 28], [0, 14, 26, 90]]) {
    const t = glassTex.clone(); t.needsUpdate = true; t.repeat.set(w / 4, h / 8);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 16), M('#ffffff', Object.assign({ map: t, roughness: 0.55, emissive: time === 'night' ? '#ffffff' : '#f2b46a', emissiveIntensity: time === 'night' ? 0.3 : 0.1 }, time === 'night' ? { emissiveMap: t } : {})));
    b.position.set(x, h / 2, tz + 8 + dz); b.castShadow = true; b.receiveShadow = true; city.add(b);
  }
  for (let i = 0; i < 26; i++) { const x = -140 + i * 11 + r() * 4, h = 30 + r() * 80; const t = glassTex.clone(); t.needsUpdate = true; t.repeat.set(2, h / 10); box(9, h, 9, M('#ffffff', { map: t, roughness: 0.5, emissive: '#f0b070', emissiveIntensity: 0.1 }), x, h / 2, 130 + r() * 60, false); box(9, 30 + r() * 60, 9, M('#b9a48f'), x, 20, -190 - r() * 50, false); }
  const treeGeo = new THREE.SphereGeometry(1, 12, 10);
  const tree = (x, z, s = 1) => { const g = group(city, [x, 0.12, z]); mesh(new THREE.CylinderGeometry(0.09 * s, 0.13 * s, 2.6 * s, 8), M('#6b4a32'), g, [0, 1.3 * s, 0]); const a = M('#6e9a45', { roughness: 0.9 }), b = M('#87ad4f', { roughness: 0.9 }); mesh(treeGeo, a, g, [0, 3.1 * s, 0], [0, 0, 0], [1.3 * s, 1.1 * s, 1.3 * s]); mesh(treeGeo, b, g, [0.6 * s, 2.8 * s, 0.3 * s], [0, 0, 0], [0.8 * s, 0.75 * s, 0.8 * s]); mesh(treeGeo, a, g, [-0.5 * s, 3.4 * s, -0.4 * s], [0, 0, 0], [0.8 * s, 0.7 * s, 0.8 * s]); };
  const clear = (z) => (cfg.props || []).some(p => Math.abs(p.pos[2] - z) < 3.5 && p.pos[0] > 0.5);
  for (let z = -80; z < CURB - 2; z += 8) if (!clear(z + 2)) tree(2.15, z + 2, 0.9 + ((Math.abs(z) * 7) % 3) * 0.08);
  for (let z = -80; z < 90; z += 9) tree(12.2, z, 1.05);
  const lampGlow = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,150,1)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  for (let z = -76; z < CURB; z += 14) { const g = group(city, [2.4, 0.12, z]); mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.6, 8), M('#2d3238', { metalness: 0.5, roughness: 0.4 }), g, [0, 2.3, 0]); mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), M('#2d3238'), g, [-0.4, 4.55, 0]); mesh(new THREE.CylinderGeometry(0.1, 0.22, 0.25, 10), M('#2d3238', { emissive: '#ffd38a', emissiveIntensity: time === 'night' ? 1.5 : 0 }), g, [-0.75, 4.45, 0]); if (time === 'night' || time === 'sunset') { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampGlow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: time === 'night' ? 0.9 : 0.35 })); s.position.set(-0.75, 4.3, 0); s.scale.set(2.2, 2.2, 1); g.add(s); } }
  // ped signals
  const sigs = [];
  for (const x of [2.4, -2.8]) { const g = group(city, [x, 0.12, CURB + ROADW + 0.5]); mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), M('#2d3238'), g, [0, 1.6, 0]); mesh(new RoundedBoxGeometry(0.34, 0.6, 0.22, 2, 0.04), M('#22262b'), g, [0, 2.6, -0.12]); const red = mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: '#ff3a2a' }), g, [0, 2.75, -0.235], [0, Math.PI, 0], [1, 1, 1], false); const grn = mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: '#0f2a18' }), g, [0, 2.45, -0.235], [0, Math.PI, 0], [1, 1, 1], false); sigs.push({ red, grn }); }

  // props
  const dyn = []; let cat = null;
  for (const p of cfg.props || []) {
    const [x, y, z] = p.pos; const yaw = (p.yaw || 0) * Math.PI / 180;
    if (p.type === 'kiosk') {
      const k = group(city, [x, 0.12, z]); k.rotation.y = yaw;
      mesh(new RoundedBoxGeometry(0.95, 1.0, 1.6, 3, 0.06), M('#2f8a7a', { roughness: 0.6 }), k, [0, 0.5, 0]);
      mesh(new THREE.BoxGeometry(1.0, 0.06, 1.7), M('#e9dcc4'), k, [0, 1.03, 0]);
      for (const zz of [-0.75, 0.75]) mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), M('#333'), k, [0, 1.55, zz]);
      for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(1.25, 0.05, 0.32), M(i % 2 ? '#f6efe4' : '#d8433a'), k, [-0.1, 2.08, -0.8 + i * 0.32 + 0.16], [0, 0, 0.22]);
      mesh(new RoundedBoxGeometry(0.3, 0.38, 0.3, 2, 0.04), M('#3c3c40', { metalness: 0.5, roughness: 0.35 }), k, [0.15, 1.25, 0.35]);
      for (let i = 0; i < 3; i++) mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.11, 10), M('#f5efe6'), k, [-0.25, 1.12, -0.4 + i * 0.14]);
      const sign = canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#1f5f55'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe9c2'; g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.label || 'KOPI', w / 2, h / 2 + 3); });
      mesh(new THREE.PlaneGeometry(0.75, 0.28), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.6 }), k, [-0.49, 0.65, 0], [0, -Math.PI / 2, 0]);
      const steamTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
      const st = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false })); k.add(s); st.push(s); }
      dyn.push((t) => st.forEach((s, i) => { const u = ((t * 0.35 + i / 10) % 1); s.position.set(-0.25 + Math.sin(u * 6 + i) * 0.05, 1.2 + u * 0.7, -0.4 + (i % 3) * 0.14); const sc = 0.08 + u * 0.25; s.scale.set(sc, sc, 1); s.material.opacity = 0.45 * Math.sin(Math.PI * u); }));
    } else if (p.type === 'stall') {
      // gerobak nasi goreng: long axis local x, cook side local -z, customer side local +z
      const k = group(city, [x, 0.12, z]); k.rotation.y = yaw;
      const wood = M(p.color || '#c8452f', { roughness: 0.6 }), cream = M('#f2e6cc', { roughness: 0.7 }), dark = M('#2a2a2e', { roughness: 0.5, metalness: 0.4 });
      mesh(new RoundedBoxGeometry(1.6, 0.62, 0.62, 3, 0.04), wood, k, [0, 0.52, 0]);
      mesh(new THREE.BoxGeometry(1.66, 0.05, 0.7), cream, k, [0, 0.855, 0]);
      for (const sx of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 20), dark, k, [sx * 0.45, 0.2, 0.33], [Math.PI / 2, 0, 0]); mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10), M('#bbb', { metalness: 0.7 }), k, [sx * 0.45, 0.2, 0.36], [Math.PI / 2, 0, 0]); }
      // glass case (customer side right half)
      const glass = new THREE.MeshStandardMaterial({ color: '#cfe8f0', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false });
      mesh(new THREE.BoxGeometry(0.7, 0.42, 0.5), glass, k, [0.42, 1.09, 0.02], [0, 0, 0], [1, 1, 1], false);
      for (const xx of [0.07, 0.77]) for (const zz of [-0.23, 0.27]) mesh(new THREE.BoxGeometry(0.025, 0.42, 0.025), cream, k, [xx, 1.09, zz]);
      mesh(new THREE.BoxGeometry(0.74, 0.03, 0.54), cream, k, [0.42, 1.31, 0.02]);
      const foodC = ['#f2c14e', '#e96b3c', '#7fb35a', '#f5efe6', '#d9a067'];
      for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.06, 12, 8), M(foodC[i % 5], { roughness: 0.6 }), k, [0.2 + (i % 3) * 0.2, 0.93, -0.1 + Math.floor(i / 3) * 0.22], [0, 0, 0], [1.3, 0.55, 1.3]);
      // roof + poles
      for (const xx of [-0.76, 0.76]) for (const zz of [0.3]) mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.25, 6), M('#e8e0d2'), k, [xx, 1.5, zz]);
      mesh(new RoundedBoxGeometry(1.8, 0.05, 0.95, 2, 0.02), M('#f6c445', { roughness: 0.7 }), k, [0, 2.14, 0]);
      for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(0.2, 0.12, 0.02), M(i % 2 ? '#f6efe4' : '#d8433a'), k, [-0.8 + i * 0.2, 2.07, 0.48]);
      // sign on customer side
      const sign = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#fff3d6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8452f'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#b8321f'; g.font = 'bold 62px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.label || 'NASI GORENG', w / 2, h / 2 + 3); });
      mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.6 }), k, [0, 0.55, 0.316]);
      mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.6, emissive: '#ffffff', emissiveMap: sign, emissiveIntensity: 0.25 }), k, [0, 1.78, 0.29]);
      // stove + wok on cook side left half
      mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.1, 18), dark, k, [-0.4, 0.93, -0.08]);
      const wokM = M('#26262a', { roughness: 0.35, metalness: 0.7 });
      const wok = group(k, [-0.4, 1.03, -0.08]);
      mesh(new THREE.SphereGeometry(0.22, 26, 12, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), wokM, wok, [0, 0.17, 0]);
      mesh(new THREE.TorusGeometry(0.205, 0.012, 6, 30), wokM, wok, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
      mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 8), M('#5a3a22'), wok, [0, 0.02, -0.32], [Math.PI / 2 - 0.25, 0, 0]);
      const rice = mesh(new THREE.SphereGeometry(0.15, 18, 10), M('#e9b25a', { roughness: 0.7 }), wok, [0, -0.02, 0], [0, 0, 0], [1, 0.3, 1]);
      for (let i = 0; i < 8; i++) mesh(new THREE.SphereGeometry(0.018, 8, 6), M(i % 2 ? '#d64a2f' : '#7fb35a'), rice, [Math.sin(i * 2.3) * 0.1, 0.12, Math.cos(i * 2.3) * 0.1]);
      // plates, bottles
      for (let i = 0; i < 2; i++) mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.025, 18), M('#f7f4ee'), k, [-0.05 + i * 0.02, 0.89 + i * 0.026, 0.18]);
      for (let i = 0; i < 3; i++) mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.18, 10), M(['#3b2013', '#c0392b', '#e9d8a6'][i]), k, [-0.72 + i * 0.08, 0.97, 0.15]);
      // flame + steam
      const fireTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 40, 0, 32, 36, 32); gr.addColorStop(0, 'rgba(255,250,200,1)'); gr.addColorStop(0.35, 'rgba(255,170,40,0.9)'); gr.addColorStop(0.7, 'rgba(240,70,20,0.45)'); gr.addColorStop(1, 'rgba(200,30,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
      const steamTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
      const fl = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); k.add(s); fl.push(s); }
      const st = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false })); k.add(s); st.push(s); }
      const fireLight = new THREE.PointLight('#ff9a3c', 0, 3.5, 2); fireLight.position.set(-0.4, 1.3, -0.1); k.add(fireLight);
      const flares = p.flare || [], tossT = p.toss || [];
      dyn.push((t) => {
        let burst = 0; for (const f of flares) { const d = t - f; if (d > 0 && d < 1.3) burst = Math.max(burst, Math.sin(Math.PI * Math.min(1, d / 1.3)) * (d < 0.15 ? d / 0.15 : 1)); }
        let toss = 0; for (const [a, b] of tossT) if (t > a && t < b) toss = 1;
        const flick = 0.8 + 0.2 * Math.sin(t * 23) * Math.sin(t * 7.3);
        wok.position.y = 1.03 + toss * Math.max(0, Math.sin(t * 9)) * 0.05; wok.rotation.x = toss * Math.sin(t * 9) * 0.12;
        rice.position.y = -0.02 + toss * Math.max(0, Math.sin(t * 9 - 0.6)) * 0.09;
        fl.forEach((s, i) => { const u = ((t * 1.6 + i / fl.length) % 1); const big = burst; const r = 0.16 + big * 0.1; s.position.set(-0.4 + Math.sin(i * 2.1 + t * 3) * r * (1 - u * 0.5), 1.0 + u * (0.12 + big * 0.75), -0.08 + Math.cos(i * 1.7 + t * 2) * r * 0.6); const sc = (0.12 + big * 0.35) * (1 - u * 0.6) * flick; s.scale.set(sc, sc * 1.3, 1); s.material.opacity = (0.3 + big * 0.4) * Math.sin(Math.PI * u); });
        st.forEach((s, i) => { const u = ((t * 0.3 + i / st.length) % 1); s.position.set(-0.4 + Math.sin(u * 5 + i) * 0.08, 1.15 + u * 0.9, -0.08 + Math.cos(i) * 0.06); const sc = 0.1 + u * 0.35; s.scale.set(sc, sc, 1); s.material.opacity = (0.35 + toss * 0.2) * Math.sin(Math.PI * u); });
        fireLight.intensity = 0.5 * flick + burst * 2.2;
      });
    } else if (p.type === 'bench') {
      const g = group(city, [x, 0.12, z]); g.rotation.y = yaw;
      mesh(new THREE.BoxGeometry(1.6, 0.06, 0.45), M('#8b5a3c'), g, [0, 0.45, 0]); mesh(new THREE.BoxGeometry(1.6, 0.4, 0.06), M('#8b5a3c'), g, [0, 0.72, -0.2]);
      for (const xx of [-0.7, 0.7]) mesh(new THREE.BoxGeometry(0.06, 0.45, 0.4), M('#333'), g, [xx, 0.22, 0]);
    } else if (p.type === 'cat') { cat = new Cat(scene, V(x, 0.12, z), yaw); }
    else if (p.type === 'car') { const c = buildCar(city, p.color || '#3a6ea5'); c.position.set(x, 0.04, z); c.rotation.y = yaw; }
    else if (p.type === 'table') { const g = group(city, [x, 0.12, z]); mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 20), M('#e8e0d2'), g, [0, 0.74, 0]); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), M('#333'), g, [0, 0.36, 0]); mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.11, 10), M('#f5efe6'), g, [0.12, 0.82, 0.05]); }
    else if (p.type === 'tree') tree(x, z, p.scale || 1);
  }
  // parked cars
  const carCols = ['#3a6ea5', '#e0d7c6', '#b23a3a', '#2f4f4f', '#d9a441', '#6d6d72'];
  { let i = 0; for (let z = -70; z < CURB - 6; z += 9) { if ((cfg.props || []).some(p => Math.abs(p.pos[2] - z) < 4)) { i++; continue; } const c = buildCar(city, carCols[i % 6]); c.position.set(4.0, 0.04, z); i++; } }
  const moving = [[9.0, 80, -9, 0], [6.2, -80, 10, 3], [9.0, 80, -8.5, 9.5], [6.2, -80, 9, 14]].map(([x, z0, v, t0], i) => ({ car: buildCar(city, carCols[(i + 2) % 6]), x, z0, v, t0 }));
  dyn.push((t) => moving.forEach(m => { const per = 160 / Math.abs(m.v); const u = ((t - m.t0) % per + per) % per; m.car.position.set(m.x, 0.04, m.z0 + m.v * u); m.car.rotation.y = m.v < 0 ? Math.PI : 0; }));
  // extras walking
  const extras = [];
  const defs = cfg.extras ?? 8; const er = rng(21);
  const cols = ['#4f6d8f', '#d9c4a1', '#6b8f5a', '#8a4f7d', '#c46a3c', '#3e5a74', '#e5d8b8', '#a93f3f', '#5a7d9a', '#d98b5f'];
  for (let i = 0; i < defs; i++) {
    const far = i % 3 === 2; const dir = er() < 0.5 ? 1 : -1;
    const x = far ? 13 + er() * 1.5 : (er() < 0.5 ? -2.1 : -1.5) + er() * 0.3;
    extras.push({ P: buildPed(city, cols[i % cols.length], '#2d2d33', ['#d8a582', '#c98e6a', '#e8bfa0', '#b77a58'][i % 4], '#1a1410', 0.95 + er() * 0.08), x, z0: -60 + er() * (CURB + 60), dir, v: 1.0 + er() * 0.35 });
  }
  dyn.push((t) => extras.forEach(e => { const span = CURB + 70; let z = e.z0 + e.dir * e.v * t; z = ((z + 70) % span + span) % span - 70; animPed(e.P, e.x, z, e.dir > 0 ? 0 : Math.PI, z * 2.6 * e.dir, 1); }));
  // birds
  if (time !== 'night') {
    const birdMat = new THREE.MeshBasicMaterial({ color: '#3b2a28', side: THREE.DoubleSide }); const birds = [];
    for (let i = 0; i < 7; i++) { const g = group(scene); const wl = group(g), wr = group(g); mesh(new THREE.PlaneGeometry(0.5, 0.18), birdMat, wl, [0.25, 0, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], false); mesh(new THREE.PlaneGeometry(0.5, 0.18), birdMat, wr, [-0.25, 0, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], false); birds.push({ g, wl, wr, o: i }); }
    dyn.push((t) => birds.forEach(b => { const tt = t % 40; b.g.position.set(-30 + tt * 3.2 + b.o * 2.2, 34 + Math.sin(t * 0.8 + b.o) * 1.5 + (b.o % 2) * 2, 30 + b.o * 1.8 - tt * 1.5); b.g.rotation.y = 1.2; const f = Math.sin((t * 4 + b.o * 3) * 2.2) * 0.7; b.wl.rotation.z = f; b.wr.rotation.z = -f; }));
  }
  return {
    CURB, ROADW, cat, sigs,
    update(t, ctx) {
      dyn.forEach(f => f(t));
      if (cat) cat.pose(t, ctx);
      const green = ctx.signalGreen ? ctx.signalGreen(t) : false;
      sigs.forEach(s => { s.red.material.color.set(green ? '#3a1210' : '#ff3a2a'); s.grn.material.color.set(green ? '#2aff7a' : '#0f2a18'); });
    },
  };
}

export function buildCar(parent, color) {
  const g = group(parent);
  mesh(new RoundedBoxGeometry(1.8, 0.6, 4.2, 3, 0.18), M(color, { roughness: 0.3, metalness: 0.45 }), g, [0, 0.55, 0]);
  mesh(new RoundedBoxGeometry(1.6, 0.55, 2.2, 3, 0.2), M('#2b3440', { roughness: 0.12, metalness: 0.6 }), g, [0, 1.05, -0.2]);
  for (const [x, z] of [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]]) mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 16), M('#1b1b1e'), g, [x, 0.33, z], [0, 0, Math.PI / 2]);
  mesh(new THREE.BoxGeometry(1.5, 0.12, 0.05), new THREE.MeshBasicMaterial({ color: '#fff4d6' }), g, [0, 0.62, 2.11], [0, 0, 0], [1, 1, 1], false);
  mesh(new THREE.BoxGeometry(1.5, 0.12, 0.05), new THREE.MeshBasicMaterial({ color: '#ff2a2a' }), g, [0, 0.62, -2.11], [0, 0, 0], [1, 1, 1], false);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
export function buildPed(parent, color, pants, skin, hairc, scale) {
  const P = { root: group(parent), scale };
  const body = group(P.root, [0, 0.9 * scale, 0]); P.body = body;
  mesh(new THREE.CapsuleGeometry(0.16 * scale, 0.36 * scale, 6, 10), M(color), body, [0, 0.32 * scale, 0], [0, 0, 0], [1.05, 1, 0.75]);
  mesh(new THREE.SphereGeometry(0.12 * scale, 14, 10), M(skin), body, [0, 0.78 * scale, 0]);
  mesh(new THREE.SphereGeometry(0.125 * scale, 14, 10, 0, Math.PI * 2, 0, 1.7), M(hairc), body, [0, 0.8 * scale, -0.01]);
  P.legs = []; P.arms = [];
  for (const sx of [-1, 1]) {
    const l = group(body, [sx * 0.08 * scale, 0, 0]); mesh(new THREE.CapsuleGeometry(0.065 * scale, 0.72 * scale, 4, 8), M(pants), l, [0, -0.42 * scale, 0]); mesh(new RoundedBoxGeometry(0.1 * scale, 0.07 * scale, 0.24 * scale, 2, 0.02), M('#3a3a3a'), l, [0, -0.86 * scale, 0.04 * scale]); P.legs.push(l);
    const a = group(body, [sx * 0.2 * scale, 0.55 * scale, 0]); mesh(new THREE.CapsuleGeometry(0.05 * scale, 0.5 * scale, 4, 8), M(color), a, [0, -0.3 * scale, 0]); P.arms.push(a);
  }
  P.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return P;
}
export function animPed(P, x, z, yaw, phase, moving = 1) {
  P.root.position.set(x, 0.12, z); P.root.rotation.y = yaw;
  const s = Math.sin(phase) * 0.45 * moving;
  P.legs[0].rotation.x = s; P.legs[1].rotation.x = -s; P.arms[0].rotation.x = -s * 0.8; P.arms[1].rotation.x = s * 0.8;
  P.body.position.y = 0.9 * P.scale + Math.abs(Math.cos(phase)) * 0.03 * moving;
}

export class Cat {
  constructor(scene, pos, yaw) {
    const orange = M('#e8893a', { roughness: 0.9 }), cream = M('#fbe3c4', { roughness: 0.9 });
    this.root = group(scene); this.root.position.copy(pos); this.root.rotation.y = yaw; this.base = pos.clone();
    mesh(new THREE.SphereGeometry(0.12, 18, 14), orange, this.root, [0, 0.14, 0], [0.2, 0, 0], [0.85, 1.15, 1.05]);
    mesh(new THREE.SphereGeometry(0.07, 14, 10), cream, this.root, [0, 0.15, 0.08], [0, 0, 0], [0.9, 1.2, 0.6]);
    for (const sx of [-1, 1]) { mesh(new THREE.CapsuleGeometry(0.025, 0.1, 4, 8), orange, this.root, [sx * 0.045, 0.08, 0.09]); mesh(new THREE.SphereGeometry(0.03, 10, 8), cream, this.root, [sx * 0.045, 0.02, 0.11], [0, 0, 0], [1, 0.6, 1.3]); mesh(new THREE.SphereGeometry(0.06, 12, 10), orange, this.root, [sx * 0.07, 0.07, -0.04], [0, 0, 0], [0.8, 0.9, 1.3]); }
    this.head = group(this.root, [0, 0.31, 0.04]);
    mesh(new THREE.SphereGeometry(0.09, 20, 16), orange, this.head, [0, 0, 0], [0, 0, 0], [1.1, 0.95, 1]);
    mesh(new THREE.SphereGeometry(0.045, 14, 10), cream, this.head, [0, -0.03, 0.065], [0, 0, 0], [1.3, 0.8, 0.8]);
    mesh(new THREE.SphereGeometry(0.012, 8, 6), M('#e58c9a'), this.head, [0, -0.012, 0.1]);
    this.ears = [-1, 1].map(sx => { const e = group(this.head, [sx * 0.055, 0.065, 0]); mesh(new THREE.ConeGeometry(0.035, 0.07, 4), orange, e, [0, 0.025, 0], [0, Math.PI / 4, sx * -0.25]); return e; });
    this.eyes = [-1, 1].map(sx => { const e = group(this.head, [sx * 0.038, 0.012, 0.08]); mesh(new THREE.SphereGeometry(0.02, 12, 10), M('#8fd16a', { roughness: 0.2 }), e, [0, 0, 0], [0, 0, 0], [1, 1, 0.6], false); mesh(new THREE.SphereGeometry(0.008, 8, 8), M('#0a0706'), e, [0, 0, 0.01], [0, 0, 0], [0.6, 1.6, 0.5], false); mesh(new THREE.SphereGeometry(0.004, 6, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), e, [0.005, 0.007, 0.012], [0, 0, 0], [1, 1, 1], false); return e; });
    this.tail = []; let p = group(this.root, [0, 0.04, -0.13]); this.tail.push(p);
    for (let i = 0; i < 7; i++) { mesh(new THREE.SphereGeometry(0.025 - i * 0.001, 8, 6), i == 6 ? cream : orange, p, [0, 0.022, 0]); const n = group(p, [0, 0.045, 0]); this.tail.push(n); p = n; }
    this.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  }
  pose(t, ctx) {
    const look = ctx.catLook ? ctx.catLook(t) : null;
    if (look) { const d = look.clone().sub(this.root.position); const a = Math.atan2(d.x, d.z) - this.root.rotation.y; this.head.rotation.y = clamp(((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, -1.2, 1.2); }
    else this.head.rotation.y = Math.sin(t * 0.7) * 0.25;
    const slow = ctx.catBlink ? ctx.catBlink(t) : 0;
    let cb = 0; for (let b = 3.7; b < 2000; b += 6.3) { const d = t - b; if (d < 0) break; if (d < 0.2) cb = Math.sin(Math.PI * d / 0.2); }
    this.eyes.forEach(e => e.scale.y = 1 - 0.92 * Math.max(slow, cb));
    this.tail.forEach((n, i) => { n.rotation.x = (i === 0 ? -0.9 : 0.22); n.rotation.z = Math.sin(t * 1.6 - i * 0.5) * 0.15; });
  }
}
