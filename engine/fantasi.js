// fantasi.js — fantasy worlds and the night fair for motion-3D aan
// Painted sky domes (night with moon and stars, a swirling brush-stroke sky, a bright cloud sky), fireflies, glowing
// mushrooms, little fairies on shimmering wings, waterfalls, castles and domed palaces, floating islands, a dragon,
// a sky whale, a portal, lantern-lit stone alleys, boats on a river city, a walled old town, and a full night fair
// (ferris wheel, carousel, roller coaster, striped tents, balloons, food stalls, bulbs everywhere).
// The actors stand around the origin; everything keeps a clear ring of about 3.5 m around them.
import { THREE, M, mesh, group, rng, noise1 } from './core.js';
import { pohon, semak, rumput, petakBunga, bunga, lawn, hills, gunung, air, teratai, jalanBatu, bangku, kupu, kelopakJatuh, stoneTex } from './alam.js';

const TAU = Math.PI * 2;
const TX = new Map();
function tx(key, w, h, draw, o = {}) {
  if (TX.has(key)) return TX.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 4; TX.set(key, t); return t;
}
const glowTex = () => tx('glow', 64, 64, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }, { clamp: true });
const addMat = (col, op = 1) => new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
function glow(root, p, col, size, op = 1) { const s = new THREE.Sprite(addMat(col, op)); s.position.set(...p); s.scale.setScalar(size); root.add(s); return s; }
const E = (col, k = 1.6) => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: k, roughness: 0.5 });

// ---------- skies ----------
// an equirectangular painting on a dome: u = around, v = top to horizon (0.5) to below
function langit(root, o = {}) {
  const key = 'sky:' + JSON.stringify(o);
  const t = tx(key, 2048, 1024, (g, W, H) => {
    const r = rng(o.seed || 5), [top, mid, hor] = o.cols || ['#0b1238', '#28357a', '#7a5aa8'];
    const gr = g.createLinearGradient(0, 0, 0, H * 0.52); gr.addColorStop(0, top); gr.addColorStop(0.6, mid); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = hor; g.fillRect(0, H * 0.52, W, H);
    if (o.nebula) for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H * 0.4, rr = 60 + r() * 160, c = g.createRadialGradient(x, y, 0, x, y, rr); c.addColorStop(0, o.nebula[i % o.nebula.length]); c.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.18; g.fillStyle = c; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); g.globalAlpha = 1; }
    if (o.swirl) {   // thick oil-paint strokes following a few vortices
      const vort = [[0.08, 0.36, 1], [0.24, 0.3, -1], [0.42, 0.38, 1], [0.6, 0.32, -1], [0.78, 0.37, 1], [0.93, 0.3, -1]].map(([u, v, s]) => [u * W, v * H, s]);
      const pal = ['#1b2f8f', '#2c4fb8', '#3f6fd6', '#6a9be8', '#9cc6f2', '#cfe3f7', '#5a3fa8', '#24308a', '#f0e6a8'];
      for (let i = 0; i < 26000; i++) {
        let x = r() * W, y = r() * H * 0.5; const c = pal[Math.floor(r() * (i % 9 === 0 ? 9 : 8))]; g.strokeStyle = c; g.lineWidth = 3 + r() * 5; g.globalAlpha = 0.55 + r() * 0.4; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 6; k++) { let ax = 0.6, ay = 0.05; for (const [vx, vy, s] of vort) { const dx = x - vx, dy = (y - vy) * 1.6, d = Math.hypot(dx, dy) + 30, f = 9000 / (d * d) * 40; ax += -dy / d * s * Math.min(4, f); ay += dx / d * s * Math.min(4, f) * 0.6; } const l = Math.hypot(ax, ay); x += ax / l * 5; y += ay / l * 5; g.lineTo(x, y); }
        g.stroke();
      }
      g.globalAlpha = 1;
      for (const [vx, vy] of vort) for (let k = 0; k < 3; k++) { g.strokeStyle = ['#e8f0ff', '#9cc6f2', '#f6e7a0'][k]; g.lineWidth = 6; g.beginPath(); g.ellipse(vx, vy, 40 + k * 22, 24 + k * 14, 0, 0, TAU * 0.8); g.stroke(); }
    }
    if (o.clouds) for (let i = 0; i < (o.clouds.n || 60); i++) {
      const x = r() * W, y = H * (o.clouds.y0 ?? 0.3) + r() * H * (o.clouds.dy ?? 0.18), sx = 50 + r() * 140;
      for (let k = 0; k < 8; k++) { const cx = x + (r() - 0.5) * sx * 1.6, cy = y - r() * sx * 0.4, rr = sx * (0.3 + r() * 0.4), c = g.createRadialGradient(cx, cy - rr * 0.3, 0, cx, cy, rr); c.addColorStop(0, o.clouds.light); c.addColorStop(0.7, o.clouds.dark); c.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = o.clouds.a ?? 0.75; g.fillStyle = c; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
      g.globalAlpha = 1;
    }
    if (o.stars) for (let i = 0; i < o.stars; i++) { const x = r() * W, y = Math.pow(r(), 1.4) * H * 0.48, s = r() < 0.04 ? 2.4 : r() * 1.3 + 0.4; g.fillStyle = `rgba(255,${235 + r() * 20},${200 + r() * 55},${0.5 + r() * 0.5})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); if (s > 2) { g.fillRect(x - 7, y - 0.5, 14, 1); g.fillRect(x - 0.5, y - 7, 1, 14); } }
    if (o.rainbow) { const [u, v] = o.rainbow; ['#ff5a5a', '#ffa64a', '#ffe85a', '#6ade6a', '#5ab0ff', '#8a6aff'].forEach((c, k) => { g.strokeStyle = c; g.globalAlpha = 0.28; g.lineWidth = 9; g.beginPath(); g.arc(u * W, v * H, 260 - k * 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }); g.globalAlpha = 1; }
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: true }));   // writes depth so the physical sky of the realistic style cannot paint over it
  dome.renderOrder = -10; dome.rotation.y = o.rot || 0; root.add(dome);
  if (o.moon) {   // a moon with a halo, in front of the dome
    const [az, el, sz] = o.moon; const p = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(280);
    const mt = tx('moon:' + (o.crescent ? 1 : 0), 256, 256, (g, w, h) => { const c = g.createRadialGradient(w * 0.45, h * 0.45, 4, w / 2, h / 2, w * 0.46); c.addColorStop(0, '#fffbe8'); c.addColorStop(0.8, '#f3dfa0'); c.addColorStop(1, '#e8c878'); g.fillStyle = c; g.beginPath(); g.arc(w / 2, h / 2, w * 0.46, 0, TAU); g.fill(); g.fillStyle = 'rgba(180,150,90,0.25)'; const r = rng(4); for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(w * (0.25 + r() * 0.5), h * (0.25 + r() * 0.5), 6 + r() * 20, 0, TAU); g.fill(); } if (o.crescent) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(w * 0.66, h * 0.4, w * 0.4, 0, TAU); g.fill(); } }, { clamp: true });
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, fog: false, depthWrite: false })); m.position.copy(p); m.scale.setScalar(sz); root.add(m);
    glow(root, p.toArray(), o.moonGlow || '#ffe9b0', sz * 3.2, 0.45);
  }
  return dome;
}
// fireflies / glowing motes drifting around a centre
function kunang(root, dyn, n, cx, cz, R, H, col = '#ffd45a', o = {}) {
  const r = rng(o.seed || 9), pos = new Float32Array(n * 3), seeds = [];
  for (let i = 0; i < n; i++) { let a = r() * TAU, d = (o.min || 2.4) + r() * (R - (o.min || 2.4)); seeds.push([cx + Math.cos(a) * d, (o.y0 || 0.3) + r() * H, cz + Math.sin(a) * d, r() * 10]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ map: glowTex(), color: col, size: o.size || 0.22, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog: false });
  const pts = new THREE.Points(g, m); root.add(pts);
  dyn.push((t) => { for (let i = 0; i < n; i++) { const [x, y, z, p] = seeds[i]; pos[i * 3] = x + Math.sin(t * 0.3 + p) * 0.8; pos[i * 3 + 1] = y + Math.sin(t * 0.5 + p * 2) * 0.4; pos[i * 3 + 2] = z + Math.cos(t * 0.27 + p) * 0.8; } g.attributes.position.needsUpdate = true; m.opacity = 0.75 + Math.sin(t * 3) * 0.1; });
  return pts;
}
// a mushroom: pale stem, domed cap with spots; glowing ones light the ground beneath
function jamur(root, x, z, s, cap = '#7a8fd8', o = {}) {
  const g = group(root, [x, o.y || 0, z]); g.scale.setScalar(s); g.rotation.set((o.tilt || 0), o.yaw || 0, 0);
  const stem = new THREE.LatheGeometry([[0.1, 0], [0.12, 0.05], [0.08, 0.4], [0.07, 0.8], [0.09, 0.95]].map(([a, b]) => new THREE.Vector2(a, b)), 14);
  mesh(stem, new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: 0.7, emissive: o.glow ? '#ffe0a0' : '#000', emissiveIntensity: o.glow ? 0.35 : 0 }), g);
  const cg = new THREE.SphereGeometry(0.5, 24, 12, 0, TAU, 0, Math.PI * 0.45); cg.scale(1, 0.55, 1);
  mesh(cg, new THREE.MeshStandardMaterial({ color: cap, roughness: 0.45, emissive: o.glow ? cap : '#000', emissiveIntensity: o.glow ? 0.55 : 0 }), g, [0, 0.86, 0]);
  mesh(new THREE.CircleGeometry(0.48, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d8c8b0', emissive: o.glow ? '#ffd890' : '#000', emissiveIntensity: o.glow ? 0.8 : 0, side: THREE.DoubleSide }), g, [0, 0.87, 0]);
  const r = rng(Math.round(x * 13 + z * 7)); for (let i = 0; i < 7; i++) { const a = r() * TAU, e = 0.25 + r() * 0.9; mesh(new THREE.SphereGeometry(0.04 + r() * 0.03, 8, 6), new THREE.MeshStandardMaterial({ color: '#f8f4e8', emissive: o.glow ? '#fff4c8' : '#000', emissiveIntensity: o.glow ? 0.8 : 0 }), g, [Math.cos(a) * Math.sin(e) * 0.48, 0.86 + Math.cos(e) * 0.27, Math.sin(a) * Math.sin(e) * 0.48], [0, 0, 0], [1, 0.4, 1]); }
  if (o.glow) glow(g, [0, 0.75, 0], o.glowCol || '#ffd890', 1.6, 0.5);
  return g;
}
// a little fairy: glowing body, four shimmering wings, a sparkle trail; flies a slow loop
const wingTex = () => tx('wing', 128, 128, (g, w, h) => { const c = g.createLinearGradient(0, 0, w, h); c.addColorStop(0, 'rgba(200,240,255,0.85)'); c.addColorStop(0.5, 'rgba(255,220,250,0.55)'); c.addColorStop(1, 'rgba(255,250,200,0.75)'); g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.46, h * 0.3, 0.4, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.5; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(10, h - 20); g.quadraticCurveTo(w * 0.5, h * (0.1 + i * 0.13), w - 8, h * (0.2 + i * 0.1)); g.stroke(); } }, { clamp: true });
function peri(root, dyn, cx, cy, cz, R, i, col = '#ffd890') {
  const g = group(root, [cx, cy, cz]), skin = new THREE.MeshStandardMaterial({ color: '#f6d2b0', emissive: '#ffc890', emissiveIntensity: 0.5, roughness: 0.6 });
  const dress = new THREE.MeshStandardMaterial({ color: ['#ffb8d8', '#b8f0c8', '#fff0a0', '#c8d8ff'][i % 4], emissive: col, emissiveIntensity: 0.4, roughness: 0.6 });
  mesh(new THREE.SphereGeometry(0.035, 12, 10), skin, g, [0, 0.11, 0]); mesh(new THREE.SphereGeometry(0.038, 10, 8, 0, TAU, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: ['#f2d16a', '#5a3a2a', '#1a1414', '#e8a060'][i % 4], roughness: 0.6 }), g, [0, 0.118, -0.004]);
  mesh(new THREE.ConeGeometry(0.04, 0.12, 10), dress, g, [0, 0.03, 0]); for (const sx of [-1, 1]) mesh(new THREE.CapsuleGeometry(0.008, 0.05, 3, 6), skin, g, [sx * 0.016, -0.05, 0]);
  const wm = new THREE.MeshBasicMaterial({ map: wingTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const wings = []; for (const sx of [-1, 1]) for (const up of [1, -1]) { const w = group(g, [0, 0.06, -0.01]); const p = mesh(new THREE.PlaneGeometry(up > 0 ? 0.16 : 0.11, up > 0 ? 0.11 : 0.08), wm, w, [sx * (up > 0 ? 0.08 : 0.055), up > 0 ? 0.035 : -0.025, 0], [0, 0, sx * (up > 0 ? 0.5 : -0.4)], [1, 1, 1], false); if (sx < 0) p.scale.x = -1; w.userData.sx = sx; wings.push(w); }
  glow(g, [0, 0.05, 0], col, 0.7, 0.9);
  const trail = []; for (let k = 0; k < 6; k++) trail.push(glow(root, [0, 0, 0], col, 0.12 - k * 0.012, 0.8 - k * 0.1));
  const r = rng(i * 31 + 7), ph = r() * 10, sp = 0.18 + r() * 0.12;
  const at = (t) => { const a = t * sp + ph; return new THREE.Vector3(cx + Math.cos(a) * R + Math.sin(a * 2.3) * 0.5, cy + Math.sin(a * 1.7) * 0.6, cz + Math.sin(a) * R * 0.7); };
  dyn.push((t) => { const p = at(t), q = at(t + 0.05); g.position.copy(p); g.lookAt(q.x, p.y, q.z); g.rotateY(Math.PI); const f = Math.sin(t * 30 + ph) * 0.7; wings.forEach(w => { w.rotation.y = w.userData.sx * (0.4 + f); }); trail.forEach((s, k) => s.position.copy(at(t - (k + 1) * 0.12)).add(new THREE.Vector3(0, -0.02 * k, 0))); });
  return g;
}
// a waterfall: scrolling white streaks over a cliff, mist at its foot
function airTerjun(root, dyn, x, y0, z, w, h, o = {}) {
  const t = tx('fall', 128, 512, (g, W, H) => { g.fillStyle = 'rgba(180,220,255,0.15)'; g.fillRect(0, 0, W, H); const r = rng(3); for (let i = 0; i < 260; i++) { const xx = r() * W, len = 30 + r() * 120, yy = r() * H; const c = g.createLinearGradient(0, yy, 0, yy + len); c.addColorStop(0, 'rgba(255,255,255,0)'); c.addColorStop(0.5, `rgba(240,250,255,${0.4 + r() * 0.5})`); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(xx, yy, 1 + r() * 3, len); g.fillRect(xx, yy - H, 1 + r() * 3, len); } });
  const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(w / 3, h / 10);
  const m = new THREE.MeshBasicMaterial({ map: tt, color: o.col || '#d8f0ff', transparent: true, opacity: o.op ?? 0.9, depthWrite: false, side: THREE.DoubleSide, fog: o.fog ?? true });
  const geo = new THREE.PlaneGeometry(w, h, 6, 12); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + h / 2) / h; p.setZ(i, Math.pow(1 - v, 2) * w * 0.35); } // curves out at the bottom
  const f = mesh(geo, m, root, [x, y0 + h / 2, z], [0, o.yaw || 0, 0], [1, 1, 1], false); f.castShadow = false;
  const mist = []; for (let i = 0; i < 6; i++) mist.push(glow(root, [x + (i / 5 - 0.5) * w, y0 + 0.4, z + 0.6], o.mist || '#cfe8ff', w * 0.7, 0.25));
  if (o.glowFoot) glow(root, [x, y0 + 0.6, z + 0.5], o.glowFoot, w * 2.4, 0.8);
  dyn.push((t2) => { tt.offset.y = t2 * (o.speed || 0.6); mist.forEach((s, i) => { s.material.opacity = 0.2 + 0.08 * Math.sin(t2 * 1.3 + i); }); });
  return f;
}
// a rock cliff behind a waterfall, lumpy and mossy
const rockTex = (col) => tx('rock:' + col, 256, 256, (g, w, h) => {
  const b = new THREE.Color(col), r = rng(17), hx = (c) => '#' + c.getHexString(); g.fillStyle = col; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; ) { const bh = 6 + r() * 22; g.fillStyle = hx(b.clone().offsetHSL(0, 0, (r() - 0.5) * 0.16)); g.globalAlpha = 0.7; g.fillRect(0, y, w, bh); y += bh; } g.globalAlpha = 1;
  for (let i = 0; i < 120; i++) { const x = r() * w, y = r() * h, rr = 4 + r() * 20, c = g.createRadialGradient(x, y, 0, x, y, rr); c.addColorStop(0, hx(b.clone().offsetHSL(0, 0, (r() - 0.5) * 0.25)) + '88'); c.addColorStop(1, hx(b) + '00'); g.fillStyle = c; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  g.strokeStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 26; i++) { g.lineWidth = 0.6 + r() * 1.6; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 14; y += 6 + r() * 14; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.08})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
});
function tebing(root, x, z, w, h, d, col = '#5a6470', o = {}) {
  const g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / 1.1), Math.ceil(h / 1.1), Math.ceil(d / 1.4)), p = g.attributes.position;
  const fb = (a, b, s) => noise1(a * 0.35 + b * 0.21, s) * 1.0 + noise1(a * 0.9 - b * 0.7, s + 3) * 0.45 + noise1(a * 2.3 + b * 1.9, s + 7) * 0.2;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), u = Y / h + 0.5, taper = 1 - u * 0.12;
    const nx = fb(Y, Z, 3) * 1.4, nz = fb(X, Y, 5) * 1.6, ny = Y > h * 0.45 ? fb(X, Z, 9) * h * 0.1 : 0;
    p.setXYZ(i, X * taper + nx * Math.sign(X || 1) * 0.6, Y + ny, Z * taper + nz * 0.8); }
  g.computeVertexNormals();
  const nrm = g.attributes.normal, cols = new Float32Array(p.count * 3), moss = new THREE.Color(o.moss || '#6a8a4a'), wc = new THREE.Color('#ffffff');
  for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.smoothstep(nrm.getY(i), 0.45, 0.8), c = wc.clone().lerp(moss, k * 0.85); cols.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const t = rockTex(col).clone(); t.needsUpdate = true; t.repeat.set(w / 10, h / 10);
  return mesh(g, new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.95 }), root, [x, h / 2 + (o.y || 0), z], [0, o.yaw || 0, 0]);
}
// windows that glow at night: a texture of arched panes
const winTex = (lit, wallC = '#e8e0d0', emis = false) => tx('win:' + lit + wallC + emis, 128, 256, (g, w, h) => { g.fillStyle = emis ? '#000000' : wallC; g.fillRect(0, 0, w, h); const r = rng(5); g.fillStyle = emis ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0.06)'; for (let i = 0; i < 160; i++) g.fillRect(r() * w, r() * h, 2, 2); for (let y = 24; y < h - 20; y += 52) for (let x = 14; x < w - 20; x += 40) { const on = r() < (lit ? 0.75 : 0.0), warm = r() < 0.5; g.fillStyle = on ? (warm ? '#ffd27a' : '#ffbf60') : (emis ? '#000000' : '#56657a'); g.beginPath(); g.moveTo(x, y + 30); g.lineTo(x, y + 8); g.arc(x + 9, y + 8, 9, Math.PI, 0); g.lineTo(x + 18, y + 30); g.fill(); } });
// a castle or palace: towers with pointed or domed roofs round a keep
function kastil(root, x, y, z, s, o = {}) {
  const g = group(root, [x, y, z]); g.scale.setScalar(s); g.rotation.y = o.yaw || 0; const r = rng(o.seed || 3);
  const wallC = o.wall || '#ece6da', roofC = o.roof || '#5a7ac8', lit = !!o.lit;
  const wt = winTex(lit, wallC), we = winTex(lit, wallC, true); const wallM = (rep) => { const t = wt.clone(), e = we.clone(); t.needsUpdate = e.needsUpdate = true; t.repeat.set(rep[0], rep[1]); e.repeat.set(rep[0], rep[1]); return new THREE.MeshStandardMaterial({ map: t, emissive: lit ? '#ffffff' : '#000', emissiveMap: lit ? e : null, emissiveIntensity: lit ? 1.6 : 0, roughness: 0.85 }); };
  const roofM = new THREE.MeshStandardMaterial({ color: roofC, roughness: 0.4, metalness: o.gold ? 0.6 : 0.1, emissive: o.gold ? '#7a5a20' : '#000', emissiveIntensity: o.gold && lit ? 0.4 : 0 });
  const gold = new THREE.MeshStandardMaterial({ color: '#e8c060', metalness: 0.8, roughness: 0.3, emissive: lit ? '#a07020' : '#000', emissiveIntensity: 0.5 });
  mesh(new THREE.BoxGeometry(10, 6, 6), wallM([3, 1.2]), g, [0, 3, 0]);
  const tower = (tx2, tz, rad, h, dome) => {
    mesh(new THREE.CylinderGeometry(rad, rad * 1.05, h, 18), wallM([Math.max(1, rad * 1.5), h / 5]), g, [tx2, h / 2, tz]);
    mesh(new THREE.CylinderGeometry(rad * 1.15, rad * 1.15, 0.4, 18), wallM([1, 0.1]), g, [tx2, h + 0.2, tz]);
    if (dome) { mesh(new THREE.SphereGeometry(rad * 1.1, 20, 12, 0, TAU, 0, Math.PI / 2).scale(1, 1.3, 1), roofM, g, [tx2, h + 0.4, tz]); mesh(new THREE.ConeGeometry(rad * 0.12, rad * 1.2, 8), gold, g, [tx2, h + 0.4 + rad * 1.5, tz]); }
    else { mesh(new THREE.ConeGeometry(rad * 1.25, rad * 3.2, 18), roofM, g, [tx2, h + 0.4 + rad * 1.6, tz]); mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), gold, g, [tx2, h + 0.4 + rad * 3.2 + 0.4, tz]); }
    if (o.flags && !dome) { const f = mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshStandardMaterial({ color: o.flags, side: THREE.DoubleSide }), g, [tx2 + 0.45, h + 0.4 + rad * 3.2 + 0.7, tz]); }
  };
  const n = o.towers || 9;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.3, d = 4 + r() * 3; tower(Math.cos(a) * d * 1.3, Math.sin(a) * d * 0.7, 0.8 + r() * 0.8, 7 + r() * 9, o.domes && i % 2 === 0); }
  tower(0, -1, 1.6, 16 + (o.tall || 6), o.domes); if (o.domes) { mesh(new THREE.SphereGeometry(3.4, 28, 16, 0, TAU, 0, Math.PI / 2).scale(1, 1.15, 1), roofM, g, [0, 6, 1.5]); mesh(new THREE.ConeGeometry(0.3, 2.5, 8), gold, g, [0, 10.8, 1.5]); }
  for (let i = 0; i < 5; i++) tower(-6 + i * 3, 3.6, 0.5, 4 + r() * 3, false);
  if (lit) glow(g, [0, 6, 6], '#ffcf7a', 26, 0.35);
  return g;
}
// people-free little deer, rabbit, swan
function rusa(root, x, z, yaw, s = 1, o = {}) {
  const g = group(root, [x, o.y || 0, z]); g.rotation.y = yaw; g.scale.setScalar(s); const fur = M(o.col || '#a8693a', { roughness: 0.85 }), pale = M('#f2e2c8', { roughness: 0.85 });
  mesh(new THREE.CapsuleGeometry(0.22, 0.55, 6, 12), fur, g, [0, 0.95, 0], [Math.PI / 2, 0, 0]);
  const nk = group(g, [0, 1.1, 0.38]); nk.rotation.x = -0.5; mesh(new THREE.CapsuleGeometry(0.09, 0.35, 4, 10), fur, nk, [0, 0.2, 0]);
  const hd = group(nk, [0, 0.44, 0.06]); mesh(new THREE.SphereGeometry(0.12, 14, 10), fur, hd, [0, 0, 0], [0, 0, 0], [0.85, 0.9, 1.1]); mesh(new THREE.ConeGeometry(0.07, 0.2, 10), fur, hd, [0, -0.04, 0.16], [Math.PI / 2 + 0.3, 0, 0]); mesh(new THREE.SphereGeometry(0.025, 8, 6), M('#1a1210'), hd, [0, -0.08, 0.25]);
  for (const sx of [-1, 1]) { mesh(new THREE.SphereGeometry(0.022, 8, 6), M('#140c08', { roughness: 0.2 }), hd, [sx * 0.07, 0.02, 0.08]); mesh(new THREE.ConeGeometry(0.04, 0.14, 8), fur, hd, [sx * 0.1, 0.1, -0.02], [0, 0, sx * -1.1], [1, 1, 0.4]); if (o.antler !== false) { const a = group(hd, [sx * 0.05, 0.12, -0.02]); mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.35, 6), pale, a, [sx * 0.05, 0.16, 0], [0, 0, sx * -0.35]); for (let k = 0; k < 3; k++) mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.14, 5), pale, a, [sx * (0.07 + k * 0.03), 0.13 + k * 0.08, 0.03], [0.5, 0, sx * 0.3]); } }
  for (const [lx, lz] of [[-0.12, 0.28], [0.12, 0.28], [-0.12, -0.3], [0.12, -0.3]]) mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.85, 8), fur, g, [lx, 0.43, lz]);
  mesh(new THREE.SphereGeometry(0.07, 8, 6), pale, g, [0, 1.02, -0.5]);
  if (o.spots) { const r = rng(8); for (let i = 0; i < 12; i++) mesh(new THREE.SphereGeometry(0.03, 6, 4), pale, g, [(r() - 0.5) * 0.3, 1.1 + r() * 0.08, (r() - 0.5) * 0.6], [0, 0, 0], [1, 0.3, 1]); }
  return g;
}
function kelinci(root, x, z, yaw, s = 1) {
  const g = group(root, [x, 0, z]); g.rotation.y = yaw; g.scale.setScalar(s); const f = M('#b8a690', { roughness: 0.9 });
  mesh(new THREE.SphereGeometry(0.14, 14, 10), f, g, [0, 0.14, 0], [0, 0, 0], [1, 1.1, 1.3]); mesh(new THREE.SphereGeometry(0.09, 12, 10), f, g, [0, 0.3, 0.12]);
  for (const sx of [-1, 1]) { mesh(new THREE.CapsuleGeometry(0.025, 0.16, 4, 8), f, g, [sx * 0.04, 0.46, 0.1], [-0.2, 0, sx * 0.15]); mesh(new THREE.SphereGeometry(0.015, 6, 6), M('#111'), g, [sx * 0.05, 0.32, 0.19]); }
  mesh(new THREE.SphereGeometry(0.05, 8, 6), M('#f4eee4'), g, [0, 0.16, -0.18]); return g;
}
function angsa(root, dyn, cx, cz, R, y, i) {
  const g = group(root, [cx, y, cz]), w = M('#fbfaf6', { roughness: 0.6 });
  mesh(new THREE.SphereGeometry(0.25, 16, 12), w, g, [0, 0.12, 0], [0, 0, 0], [0.9, 0.6, 1.5]); mesh(new THREE.ConeGeometry(0.12, 0.3, 8), w, g, [0, 0.25, -0.38], [-2, 0, 0]);
  const pts = [[0, 0.15, 0.25], [0, 0.4, 0.33], [0, 0.62, 0.3], [0, 0.7, 0.38]].map(p => new THREE.Vector3(...p)); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.04, 8), w, g);
  mesh(new THREE.SphereGeometry(0.06, 10, 8), w, g, [0, 0.71, 0.4]); mesh(new THREE.ConeGeometry(0.025, 0.1, 8), M('#f08a2a'), g, [0, 0.69, 0.49], [Math.PI / 2, 0, 0]);
  dyn.push((t) => { const a = t * 0.08 + i * 2; g.position.set(cx + Math.cos(a) * R, y + Math.sin(t + i) * 0.01, cz + Math.sin(a) * R * 0.5); g.rotation.y = -a; });
}
// a boat, optionally with a lantern and a rower
function perahu(root, dyn, x, z, yaw, o = {}) {
  const g = group(root, [x, o.y || 0, z]); g.rotation.y = yaw; const wood = M(o.col || '#5a3a24', { roughness: 0.8 });
  const sh = new THREE.Shape(); sh.moveTo(-1.6, 0); sh.quadraticCurveTo(0, -0.9, 1.6, 0); sh.lineTo(-1.6, 0);
  const hull = new THREE.LatheGeometry([[0.01, -0.35], [0.4, -0.3], [0.55, -0.05], [0.58, 0.12]].map(([a, b]) => new THREE.Vector2(a, b)), 16); hull.scale(1, 1, 3.6);
  mesh(hull, wood, g, [0, 0.2, 0]); mesh(new THREE.BoxGeometry(0.9, 0.04, 0.3), M('#8a6040'), g, [0, 0.28, 0.4]);
  if (o.roof) { for (const sx of [-0.45, 0.45]) for (const sz of [-0.8, 0.6]) mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), wood, g, [sx, 0.8, sz]); mesh(new THREE.BoxGeometry(1.2, 0.06, 1.9), M(o.roof, { roughness: 0.8 }), g, [0, 1.38, -0.1]); }
  if (o.lantern) { mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 6), wood, g, [0, 0.9, 1.6]); const l = mesh(new THREE.SphereGeometry(0.1, 10, 8), E('#ffb34a', 2.2), g, [0, 1.55, 1.7]); glow(g, [0, 1.55, 1.7], '#ffb34a', 1.4, 0.8); }
  if (o.rower) { mesh(new THREE.CapsuleGeometry(0.13, 0.4, 4, 8), M(o.rower, { roughness: 0.8 }), g, [0, 0.65, -1.1]); mesh(new THREE.SphereGeometry(0.11, 10, 8), M('#c89070'), g, [0, 1.05, -1.1]); mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.4, 6), wood, g, [0.3, 0.6, -1.1], [0.4, 0, 0.3]); }
  const ph = (x + z) * 0.7; dyn.push((t) => { g.rotation.z = Math.sin(t * 0.9 + ph) * 0.03; g.position.y = (o.y || 0) + Math.sin(t * 1.1 + ph) * 0.03; if (o.drift) { g.position.x = x + Math.sin(t * 0.05 + ph) * o.drift; } });
  return g;
}
// a lamp post with a glowing lantern
function lampu(root, x, z, o = {}) {
  const g = group(root, [x, o.y || 0, z]), iron = M('#22201c', { roughness: 0.5, metalness: 0.5 });
  mesh(new THREE.CylinderGeometry(0.05, 0.08, o.h || 2.6, 8), iron, g, [0, (o.h || 2.6) / 2, 0]);
  const top = (o.h || 2.6); mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 6), E(o.col || '#ffd27a', 2.4), g, [0, top + 0.15, 0]); mesh(new THREE.ConeGeometry(0.2, 0.18, 6), iron, g, [0, top + 0.38, 0]);
  glow(g, [0, top + 0.15, 0], o.col || '#ffc860', 1.8, 0.85);
  if (o.light) { const L = new THREE.PointLight(o.col || '#ffc070', o.light, 9, 2); L.position.set(0, top, 0); g.add(L); }
  return g;
}
// a balustrade along a line
function pagarBatu(root, x0, z0, x1, z1, col = '#efe6d6') {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 0.3), a = Math.atan2(z1 - z0, x1 - x0), m = M(col, { roughness: 0.7 });
  const bal = new THREE.LatheGeometry([[0.05, 0], [0.08, 0.1], [0.05, 0.3], [0.09, 0.5], [0.05, 0.7], [0.07, 0.78]].map(([p, q]) => new THREE.Vector2(p, q)), 10);
  const im = new THREE.InstancedMesh(bal, m, n); const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; m4.makeTranslation(x0 + (x1 - x0) * u, 0.08, z0 + (z1 - z0) * u); im.setMatrixAt(i, m4); } im.castShadow = true; root.add(im);
  mesh(new THREE.BoxGeometry(len, 0.1, 0.3), m, root, [(x0 + x1) / 2, 0.92, (z0 + z1) / 2], [0, -a, 0]); mesh(new THREE.BoxGeometry(len, 0.08, 0.3), m, root, [(x0 + x1) / 2, 0.04, (z0 + z1) / 2], [0, -a, 0]);
}
// a stone town house with lit windows, a wooden door, a balcony and flower pots
function rumahBatu(root, x, z, yaw, w, h, o = {}) {
  const g = group(root, [x, o.y || 0, z]); g.rotation.y = yaw; const r = rng(o.seed || 1), lit = o.lit !== false;
  const wallC = o.wall || ['#c9cdd6', '#d8d2c4', '#b8c4d4', '#e0d6c4'][(o.seed || 0) % 4];
  const st = tx('stoneW:' + wallC, 256, 256, (c, W, H) => { c.fillStyle = wallC; c.fillRect(0, 0, W, H); const rr = rng(4); for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(80,80,90,0.25)'; c.lineWidth = 2; const x2 = rr() * W, y2 = rr() * H; c.strokeRect(x2, y2, 20 + rr() * 30, 12 + rr() * 10); } for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(0,0,0,${rr() * 0.07})`; c.fillRect(rr() * W, rr() * H, 3, 3); } });
  const t = st.clone(); t.needsUpdate = true; t.repeat.set(w / 3, h / 3);
  mesh(new THREE.BoxGeometry(w, h, 4), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }), g, [0, h / 2, -2]);
  const rf = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1); rf.rotateY(Math.PI / 4); mesh(rf, M(o.roof || '#a84a32', { roughness: 0.8 }), g, [0, h + 0.6, -2], [0, 0, 0], [w * 0.78, 1.4, 3.2]);
  const winM = E(lit ? '#ffc86a' : '#3a4656', lit ? 1.3 : 0), frameM = M('#5a3a28');
  const floors = Math.max(1, Math.floor((h - 0.6) / 2.6));
  for (let f = 0; f < floors; f++) for (let k = 0; k < Math.max(1, Math.floor(w / 2.2)); k++) {
    const wx = -w / 2 + 1.1 + k * 2.2, wy = 1.5 + f * 2.6; if (f === 0 && k === 0) continue;
    mesh(new THREE.PlaneGeometry(0.75, 1.1), lit && r() < 0.8 ? winM : M('#3a4656', { roughness: 0.3 }), g, [wx, wy, 0.02], [0, 0, 0], [1, 1, 1], false);
    mesh(new THREE.BoxGeometry(0.9, 0.08, 0.12), frameM, g, [wx, wy - 0.6, 0.06]);
    if (r() < 0.5) { const sh = M(['#3a6a5a', '#4a5a8a', '#8a4a3a'][k % 3]); for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.38, 1.1, 0.04), sh, g, [wx + sx * 0.58, wy, 0.04]); }
    if (r() < 0.6) { const pot = group(g, [wx, wy - 0.58, 0.25]); mesh(new THREE.BoxGeometry(0.8, 0.2, 0.25), M('#8a4a2a'), pot, [0, 0, 0]); bunga(pot, { n: 18, at: (rr) => [(rr() - 0.5) * 0.7, 0.12 + rr() * 0.08, (rr() - 0.5) * 0.15], jenis: 'kecil', warna: [['#ff6a3a', '#e8402a'], ['#ff7ab0', '#ffffff'], ['#f2d14a', '#ff9a3a']][k % 3], stem: false, seed: k + f }); }
  }
  // the door with a warm lamp over it
  const dx = -w / 2 + 1.1; mesh(new THREE.BoxGeometry(1.0, 2.0, 0.08), M(o.door || '#8a3a22', { roughness: 0.7 }), g, [dx, 1.0, 0.04]);
  mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 16, Math.PI), M('#b8b0a0'), g, [dx, 2.0, 0.06]);
  lampu(g, dx + 0.75, 0.25, { h: 2.1, col: '#ffbf60' }).scale.setScalar(0.6);
  if (o.balcony) { const bz = 0.5, by = 2.6 + 0.1; mesh(new THREE.BoxGeometry(1.8, 0.08, 1), M('#3a3430'), g, [w / 2 - 1.4, by, bz]); for (let k = 0; k < 9; k++) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 4), M('#22201c'), g, [w / 2 - 2.2 + k * 0.2, by + 0.35, bz + 0.48]); }
  if (o.vines) { for (let k = 0; k < 10; k++) semak(g, -w / 2 + r() * w, -0.1, 0.35 + r() * 0.3, { seed: k + (o.seed || 0) * 9 }).position.y = 1 + r() * (h - 1.5); }
  return g;
}
// a hanging line of bulbs / lanterns between two points (positions collected for one instanced mesh)
function untai(B, a, b, n, sag = 0.5) { for (let i = 0; i <= n; i++) { const u = i / n; B.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u]); } }
function bulbsOut(root, B, col = '#ffe2a0', size = 0.055) {
  if (!B.length) return; const im = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 8, 6), E(col, 2.6), B.length), m4 = new THREE.Matrix4();
  B.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, m4); }); im.castShadow = false; root.add(im);
  // a soft halo every few bulbs
  B.forEach((p, i) => { if (i % 4 === 0) glow(root, p, col, size * 12, 0.35); });
}
// the night fair rides
function bianglala(root, dyn, x, z, R, yaw, B, o = {}) {
  const g = group(root, [x, 0, z]); g.rotation.y = yaw; const steel = M(o.frame || '#e8e2d8', { roughness: 0.4, metalness: 0.5 });
  const H = R + 1.6;
  for (const sz of [-0.9, 0.9]) for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(0.12, 0.18, H * 1.05, 8), steel, g, [sx * R * 0.28, H / 2, sz], [0, 0, sx * -0.28]);
  const wheel = group(g, [0, H, 0]);
  for (const sz of [-0.55, 0.55]) { mesh(new THREE.TorusGeometry(R, 0.07, 6, 72), steel, wheel, [0, 0, sz]); mesh(new THREE.TorusGeometry(R * 0.55, 0.05, 6, 48), steel, wheel, [0, 0, sz]); }
  const n = o.n || 16; const bulbG = [];
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU; mesh(new THREE.CylinderGeometry(0.025, 0.025, R, 4), steel, wheel, [Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0], [0, 0, a + Math.PI / 2]); }
  for (let i = 0; i < 120; i++) { const a = i / 120 * TAU; bulbG.push([Math.cos(a) * R, Math.sin(a) * R, 0.6]); if (i % 2 === 0) bulbG.push([Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55, 0.6]); }
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU; for (let k = 1; k < 6; k++) if (k % 2) bulbG.push([Math.cos(a) * R * k / 6, Math.sin(a) * R * k / 6, 0.6]); }
  const bim = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), E(o.bulb || '#ffe2a0', 3), bulbG.length), m4 = new THREE.Matrix4(); bulbG.forEach((p, i) => { m4.makeTranslation(...p); bim.setMatrixAt(i, m4); }); wheel.add(bim);
  mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.4, 16), steel, wheel, [0, 0, 0], [Math.PI / 2, 0, 0]); glow(wheel, [0, 0, 0.8], o.hub || '#fff0c0', 3.5, 0.9);
  const cols = ['#e8434f', '#f2c94c', '#3fb0e8', '#5ad16a', '#c86ae8', '#ff8a3a'];
  const cars = []; for (let i = 0; i < n; i++) { const c = group(g, [0, 0, 0]); const cm = new THREE.MeshStandardMaterial({ color: cols[i % 6], emissive: cols[i % 6], emissiveIntensity: 0.55, roughness: 0.5 }); mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.6, 10), cm, c, [0, -0.55, 0]); mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 10), cm, c, [0, 0.05, 0]); mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.34, 10, 1, true), E('#fff0c0', 1.2), c, [0, -0.18, 0]); cars.push([c, i / n * TAU]); }
  dyn.push((t) => { const r = t * (o.speed || 0.08); wheel.rotation.z = r; cars.forEach(([c, a]) => c.position.set(Math.cos(a + r) * R, H + Math.sin(a + r) * R - 0.1, 0)); });
  return g;
}
function komidiPutar(root, dyn, x, z, s, B) {
  const g = group(root, [x, 0, z]); g.scale.setScalar(s); const gold = new THREE.MeshStandardMaterial({ color: '#e8c060', metalness: 0.7, roughness: 0.3, emissive: '#a07020', emissiveIntensity: 0.35 });
  const stripe = tx('stripe:rb', 256, 64, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#c8283c' : '#1e2a6a'; c.fillRect(i * 16, 0, 16, h); } c.fillStyle = '#e8c060'; c.fillRect(0, h - 6, w, 6); });
  const spin = group(g, [0, 0, 0]);
  mesh(new THREE.CylinderGeometry(3.2, 3.3, 0.35, 40), M('#8a5a3a', { roughness: 0.6 }), g, [0, 0.17, 0]); mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.05, 40), M('#d8b890', { roughness: 0.5 }), spin, [0, 0.37, 0]);
  mesh(new THREE.CylinderGeometry(0.5, 0.5, 3.6, 16), new THREE.MeshStandardMaterial({ map: tx('mirror', 64, 64, (c, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#e8d8b0' : '#b8a070'; c.fillRect(i * 8, j * 8, 8, 8); } }), emissive: '#ffcf80', emissiveIntensity: 0.5, metalness: 0.5 }), spin, [0, 2.1, 0]);
  mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.7, 40, 1, true), new THREE.MeshStandardMaterial({ map: stripe, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: stripe, emissiveIntensity: 0.25 }), spin, [0, 3.95, 0]);
  const cone = new THREE.ConeGeometry(3.6, 1.8, 32, 1, true); mesh(cone, new THREE.MeshStandardMaterial({ map: stripe, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: stripe, emissiveIntensity: 0.2 }), spin, [0, 5.2, 0]);
  mesh(new THREE.SphereGeometry(0.25, 12, 8), gold, spin, [0, 6.2, 0]); mesh(new THREE.ConeGeometry(0.12, 0.6, 8), gold, spin, [0, 6.6, 0]);
  const sb = []; for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; sb.push([Math.cos(a) * 3.42, 3.62 + (i % 2) * 0.66, Math.sin(a) * 3.42]); sb.push([Math.cos(a) * 3.0 * (0.5 + (i % 4) * 0.15), 5.95 - (0.5 + (i % 4) * 0.15) * 1.6, Math.sin(a) * 3.0 * (0.5 + (i % 4) * 0.15)]); }
  const bim = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), E('#ffe2a0', 3), sb.length), m4 = new THREE.Matrix4(); sb.forEach((p, i) => { m4.makeTranslation(...p); bim.setMatrixAt(i, m4); }); spin.add(bim);
  const horses = []; const hcols = ['#f4f0ea', '#e8d0b0', '#c8d8f0', '#f0c8d8'];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU, rr = i % 2 ? 2.5 : 1.7, h = group(spin, [Math.cos(a) * rr, 1.2, Math.sin(a) * rr]); h.rotation.y = -a; const hm = M(hcols[i % 4], { roughness: 0.4 });
    mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 6), gold, spin, [Math.cos(a) * rr, 2.1, Math.sin(a) * rr]);
    const b = group(h, [0, 0, 0]); mesh(new THREE.CapsuleGeometry(0.17, 0.45, 6, 10), hm, b, [0, 0, 0], [0, 0, Math.PI / 2]);
    const nk = group(b, [0.3, 0.12, 0]); nk.rotation.z = -0.7; mesh(new THREE.CapsuleGeometry(0.08, 0.28, 4, 8), hm, nk, [0, 0.16, 0]); mesh(new THREE.CapsuleGeometry(0.07, 0.2, 4, 8), hm, nk, [0.08, 0.34, 0], [0, 0, -1.2]);
    mesh(new THREE.BoxGeometry(0.06, 0.32, 0.04), M(['#c8283c', '#e8c060', '#1e2a6a'][i % 3]), nk, [-0.06, 0.2, 0]);
    for (const [lx, ph] of [[0.22, 1.2], [-0.22, -0.6]]) for (const lz of [-0.08, 0.08]) mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.42, 6), hm, b, [lx, -0.28, lz], [0, 0, ph * 0.5]);
    mesh(new THREE.BoxGeometry(0.25, 0.06, 0.3), M('#c8283c', { roughness: 0.5 }), b, [0, 0.17, 0]); mesh(new THREE.CapsuleGeometry(0.04, 0.22, 3, 6), M('#e8c060'), b, [-0.36, 0.02, 0], [0, 0, 0.9]);
    horses.push([b, i]);
  }
  glow(g, [0, 3.5, 0], '#ffcf7a', 12, 0.35);
  dyn.push((t) => { spin.rotation.y = t * 0.35; horses.forEach(([b, i]) => { b.position.y = Math.sin(t * 2.2 + i * 1.3) * 0.25; }); });
  return g;
}
function rollerCoaster(root, dyn, x, z, s, yaw) {
  const g = group(root, [x, 0, z]); g.scale.setScalar(s); g.rotation.y = yaw; const steel = M('#3a3a5a', { roughness: 0.5, metalness: 0.5 });
  const P = [[-14, 3, 0], [-8, 14, -2], [-2, 3, -4], [3, 9, -3], [6, 15, 0], [3, 21, 2], [0, 15, 2.6], [3, 9, 3.4], [9, 4, 4], [14, 9, 2], [16, 4, -3], [10, 2.5, -6], [0, 3, -7], [-10, 2.5, -4]].map(p => new THREE.Vector3(...p));
  const c = new THREE.CatmullRomCurve3(P, true, 'catmullrom', 0.4);
  for (const off of [-0.45, 0.45]) { const pts = c.getSpacedPoints(220).map((p, i, a) => { const tg = c.getTangentAt(i / 220), side = new THREE.Vector3(-tg.z, 0, tg.x).normalize(); return p.clone().addScaledVector(side, off); }); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 300, 0.09, 6, true), steel, g); }
  for (let i = 0; i < 60; i++) { const p = c.getPointAt(i / 60); if (p.y > 1) mesh(new THREE.CylinderGeometry(0.08, 0.1, p.y, 6), steel, g, [p.x, p.y / 2, p.z]); }
  const cars = []; for (let k = 0; k < 4; k++) { const car = group(g); mesh(new THREE.BoxGeometry(1.1, 0.5, 0.9), new THREE.MeshStandardMaterial({ color: ['#e8434f', '#f2c94c', '#3fb0e8', '#5ad16a'][k], emissive: '#ff5a3a', emissiveIntensity: 0.2 }), car, [0, 0.3, 0]); cars.push(car); }
  dyn.push((t) => cars.forEach((car, k) => { const u = ((t * 0.035) - k * 0.008 + 10) % 1, p = c.getPointAt(u), q = c.getPointAt((u + 0.002) % 1); car.position.copy(p); car.lookAt(q); car.rotateY(Math.PI / 2); }));
  return g;
}
function tenda(root, x, z, r, h, cols, o = {}) {
  const g = group(root, [x, 0, z]); const st = tx('stripe:' + cols.join(), 256, 64, (c, w, hh) => { for (let i = 0; i < 16; i++) { c.fillStyle = cols[i % cols.length]; c.fillRect(i * 16, 0, 16, hh); } });
  const lit = !!o.lit; const mat = new THREE.MeshStandardMaterial({ map: st, side: THREE.DoubleSide, roughness: 0.8, emissive: lit ? '#ffffff' : '#000', emissiveMap: lit ? st : null, emissiveIntensity: lit ? 0.25 : 0 });
  mesh(new THREE.CylinderGeometry(r, r, h * 0.45, 24, 1, true), mat, g, [0, h * 0.225, 0]); mesh(new THREE.ConeGeometry(r * 1.12, h * 0.6, 24, 1, true), mat, g, [0, h * 0.75, 0]);
  for (let i = 0; i < 16; i++) mesh(new THREE.CircleGeometry(r * 0.2, 8, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }), g, [Math.cos(i / 16 * TAU) * r * 1.1, h * 0.45, Math.sin(i / 16 * TAU) * r * 1.1], [0, -i / 16 * TAU + Math.PI / 2, 0]);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), M('#ddd'), g, [0, h * 1.05 + 0.5, 0]); mesh(new THREE.PlaneGeometry(0.7, 0.4), M(cols[0], { side: THREE.DoubleSide }), g, [0.35, h * 1.05 + 0.9, 0]);
  if (lit) glow(g, [0, h * 0.3, r], '#ffcf7a', r * 3, 0.35);
  return g;
}
function balon(root, dyn, x, y, z, col, i, o = {}) {
  const g = group(root, [x, y, z]); mesh(new THREE.SphereGeometry(0.28, 14, 12), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.15, clearcoat: 1, emissive: col, emissiveIntensity: o.glow ? 0.6 : 0.08 }), g, [0, 0, 0], [0, 0, 0], [1, 1.18, 1]);
  mesh(new THREE.CylinderGeometry(0.004, 0.004, o.str || 1.4, 4), M('#eee'), g, [0, -0.33 - (o.str || 1.4) / 2, 0]);
  dyn.push((t) => { g.position.y = o.fly ? y + ((t * 0.25 + i * 3) % 30) : y + Math.sin(t * 1.2 + i) * 0.06; g.position.x = x + Math.sin(t * 0.5 + i) * (o.fly ? 1.5 : 0.05); });
  return g;
}
function lapakMalam(root, x, z, yaw, i, B, label) {
  const g = group(root, [x, 0, z]); g.rotation.y = yaw; const c = ['#a8283c', '#c8283c', '#8a1e30', '#b8483c'][i % 4];
  mesh(new THREE.BoxGeometry(2.4, 1.0, 1.0), M(c, { roughness: 0.7 }), g, [0, 0.5, 0]); mesh(new THREE.BoxGeometry(2.5, 0.06, 1.1), M('#e8d8b8'), g, [0, 1.02, 0]);
  for (const sx of [-1.15, 1.15]) for (const sz of [-0.5, 0.5]) mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6), M('#e8e2d8'), g, [sx, 1.15, sz]);
  const roof = new THREE.ConeGeometry(1.95, 0.8, 4, 1, true); roof.rotateY(Math.PI / 4); mesh(roof, M(c, { side: THREE.DoubleSide, roughness: 0.7 }), g, [0, 2.7, 0], [0, 0, 0], [1, 1, 0.62]);
  for (let k = 0; k < 9; k++) mesh(new THREE.CircleGeometry(0.15, 8, Math.PI, Math.PI), M(k % 2 ? '#f4e8c8' : c, { side: THREE.DoubleSide, emissive: '#ffb050', emissiveIntensity: 0.25 }), g, [-1.3 + k * 0.325, 2.3, 0.72]);
  const sg = tx('sign:' + label, 256, 64, (cc, w, h) => { cc.fillStyle = '#2a1a14'; cc.fillRect(0, 0, w, h); cc.fillStyle = '#ffd27a'; cc.font = 'bold 34px sans-serif'; cc.textAlign = 'center'; cc.fillText(label, w / 2, 45); }, { clamp: true });
  mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshStandardMaterial({ map: sg, emissive: '#ffffff', emissiveMap: sg, emissiveIntensity: 1, side: THREE.DoubleSide }), g, [0, 1.85, 0.56], [0, 0, 0], [1, 1, 1], false);
  const Y = 1.05, fg = group(g, [0, Y * (1 - 1.3), 0.2 * (1 - 1.3)]); fg.scale.setScalar(1.3);   // food shown a little larger than life so it reads from the aisle
  if (/SATE|SOSIS/.test(label)) for (let k = 0; k < 9; k++) tusukSate(fg, [-0.8 + k * 0.2, Y + 0.02, 0.2], [0, Math.PI / 2, 0], 4, 1.3);
  else if (/JAGUNG/.test(label)) for (let k = 0; k < 8; k++) jagungBakar(fg, [-0.8 + k * 0.22, Y + 0.035, 0.2], [0, Math.PI / 2, 0]);
  else if (/GULALI/.test(label)) for (let k = 0; k < 4; k++) gulali(fg, [-0.75 + k * 0.5, Y, 0.25]);
  else if (/MARTABAK/.test(label)) for (let k = 0; k < 3; k++) martabak(fg, [-0.7 + k * 0.7, Y, 0.15]);
  else if (/TAHU/.test(label)) for (let k = 0; k < 3; k++) tahuGoreng(fg, [-0.7 + k * 0.7, Y, 0.15], 8);
  else if (/BAKSO/.test(label)) for (let k = 0; k < 4; k++) mangkukBakso(fg, [-0.75 + k * 0.5, Y, 0.15], 0.11, k);
  else if (/KERAK|ES /.test(label)) for (let k = 0; k < 4; k++) nasiGorengPiring(fg, [-0.75 + k * 0.5, Y, 0.15], 0.12, k);
  else if (/POPCORN/.test(label)) for (let k = 0; k < 4; k++) { const b = group(fg, [-0.75 + k * 0.5, Y, 0.15]); mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.22, 12, 1, true), M(k % 2 ? '#e8402a' : '#ffffff', { side: THREE.DoubleSide }), b, [0, 0.11, 0]); roti(b, [0, 0.18, 0], 0.9); }
  else for (let k = 0; k < 5; k++) roti(fg, [-0.9 + k * 0.45, Y, 0.2]);
  untai(B, [-1.2, 2.25, 0.6], [1.2, 2.25, 0.6], 10, 0.05);
  // move the bulb positions into world space
  const m4 = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z); for (let k = B.length - 11; k < B.length; k++) { const v = new THREE.Vector3(...B[k]).applyMatrix4(m4); B[k] = v.toArray(); }
  glow(g, [0, 1.6, 0.8], '#ffb050', 3.5, 0.35);
  return g;
}

// ---------- the places ----------
import { tusukSate, jagungBakar, gulali, martabak, tahuGoreng, mangkukBakso, nasiGorengPiring, roti } from './makanan.js';
export const FANTASI_INFO = {
  pasarmalam: { sit: false }, lembahperi: { sit: false }, rumahpohon: { sit: false }, istanadanau: { sit: false }, kastilawan: { sit: false },
  kotasungai: { sit: false }, tanggalentera: { sit: false }, pondokbintang: { sit: false }, kotabenteng: { sit: false }, negerinaga: { sit: false },
};
export function buildFantasi(scene, cfg = {}) {
  const kind = cfg.set, root = group(scene), dyn = [], r = rng(kind.length * 23 + 5), B = [], night = cfg.time === 'night', dusk = cfg.time === 'sunset';
  let groundAt = () => 0;
  const away = (x, z, R = 3.6) => Math.hypot(x, z) > R;
  const fill = (n, R0, R1, f) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = R0 + r() * (R1 - R0); f(Math.cos(a) * d, Math.sin(a) * d, i); } };
  const warm = (p, k = 3, col = '#ffc070', d = 10) => { const L = new THREE.PointLight(col, k, d, 2); L.position.set(...p); root.add(L); };
  const grass = (n, R, avoid, h = 0.14) => rumput(root, n, (rr) => { const a = rr() * TAU, d = Math.sqrt(rr()) * R, x = Math.cos(a) * d, z = Math.sin(a) * d; return avoid && avoid(x, z) ? null : [x, groundAt(x, z), z]; }, { h, seed: 17 });

  if (kind === 'pasarmalam') {
    langit(root, night ? { cols: ['#0a1236', '#1e2a6a', '#4a3a7a'], stars: 1800, moon: [0.5, 0.45, 26], clouds: { n: 30, light: 'rgba(90,100,170,0.8)', dark: 'rgba(40,50,110,0.5)', y0: 0.3, a: 0.6 } } : { cols: ['#3a2a7a', '#a84a7a', '#ff9a5a'], stars: 300, clouds: { n: 40, light: 'rgba(255,140,110,0.9)', dark: 'rgba(160,70,120,0.6)', y0: 0.28, a: 0.8 } });
    const pv = tx('fairground', 256, 256, (c, w, h) => { c.fillStyle = '#6a5a4c'; c.fillRect(0, 0, w, h); const rr = rng(3); for (let i = 0; i < 64; i++) { c.fillStyle = `hsl(28,${10 + rr() * 10}%,${30 + rr() * 14}%)`; c.fillRect((i % 8) * 32 + ((i >> 3) % 2) * 16, (i >> 3) * 32, 30, 30); } });
    pv.repeat.set(40, 40); mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: pv, roughness: 0.6, metalness: 0.1 }), root, [0, 0, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
    bianglala(root, dyn, 7, -18, 9, 0.35, B); bianglala(root, dyn, -26, -34, 6, -0.2, B, { bulb: '#a0e0ff', speed: 0.06 });
    komidiPutar(root, dyn, -9, -10, 1, B); rollerCoaster(root, dyn, 24, -40, 1.3, 0.4);
    tenda(root, -18, -20, 3.2, 7, ['#c8283c', '#f4efe6'], { lit: true }); tenda(root, 16, -6, 2.4, 5, ['#2a5ab0', '#f4efe6'], { lit: true }); tenda(root, -4, -28, 2.6, 6, ['#e8b030', '#c8283c'], { lit: true }); tenda(root, 0, 16, 2.8, 6, ['#3a8a5a', '#f4efe6'], { lit: true });
    const labels = ['GULALI', 'SOSIS BAKAR', 'JAGUNG', 'MARTABAK', 'ES DOGER', 'TAHU BULAT', 'LEMPAR GELANG', 'POPCORN', 'BAKSO', 'KERAK TELOR'];
    // the alley of food stalls the actors stand in, both sides
    for (let i = 0; i < 5; i++) { lapakMalam(root, -4.4, 1.5 - i * 3.2, Math.PI / 2, i, B, labels[i]); lapakMalam(root, 4.4, 1.5 - i * 3.2, -Math.PI / 2, i + 1, B, labels[i + 5]); }
    for (let i = 0; i < 4; i++) { lapakMalam(root, -4.4 - i * 0.1, 6 + i * 3.2, Math.PI / 2, i + 2, B, labels[(i + 3) % 10]); lapakMalam(root, 4.4, 6 + i * 3.2, -Math.PI / 2, i + 3, B, labels[(i + 7) % 10]); }
    for (let i = 0; i < 9; i++) { const z = 14 - i * 3.2; untai(B, [-3.5, 3.4, z], [3.5, 3.4, z - 1.6], 18, 0.6); }
    untai(B, [-3.5, 3.6, 14], [-3.5, 3.6, -14], 50, 0.3); untai(B, [3.5, 3.6, 14], [3.5, 3.6, -14], 50, 0.3);
    // bunting flags over the alley
    const fl = ['#e8434f', '#f2c94c', '#3fb0e8', '#5ad16a', '#c86ae8'];
    for (let i = 0; i < 40; i++) { const u = i / 39, z = 14 - u * 28, y = 4.2 - Math.sin(u * Math.PI * 4) * 0.3; mesh(new THREE.ConeGeometry(0.14, 0.32, 3), M(fl[i % 5], { side: THREE.DoubleSide, emissive: fl[i % 5], emissiveIntensity: 0.2 }), root, [Math.sin(u * 20) * 0.3, y, z], [Math.PI, 0, 0], [1, 1, 0.1], false); }
    const bc = ['#e8434f', '#3fb0e8', '#f2c94c', '#5ad16a', '#ff8ad8'];
    for (let i = 0; i < 9; i++) balon(root, dyn, -6 + (i % 3) * 0.25, 2.6 + (i % 2) * 0.25, -3 + Math.floor(i / 3) * 0.25, bc[i % 5], i, { str: 1.6 });
    for (let i = 0; i < 6; i++) balon(root, dyn, -30 + i * 12, 6, -30 - i * 4, bc[i % 5], i + 10, { fly: true, glow: true });
    for (let i = 0; i < 10; i++) { const x = (i % 2 ? 1 : -1) * 3.6, z = 12 - i * 3; lampu(root, x, z, { h: 3.2, light: i % 3 === 0 && night ? 3 : 0 }); }
    fill(16, 30, 55, (x, z, i) => pohon(root, x, z, 1.4 + r() * 0.5, 'rindang', i + 40));
    warm([0, 3, 2], 6, '#ffb860', 12); warm([0, 3, -6], 5, '#ff9a60', 12); warm([-9, 4, -10], 6, '#ffcf7a', 14);
    kunang(root, dyn, 60, 0, -6, 22, 8, '#ffe2a0', { min: 5, size: 0.18 });
  } else if (kind === 'lembahperi') {
    langit(root, { cols: ['#050a24', '#0e2050', '#1a3a6a'], stars: 1400, nebula: ['rgba(120,90,220,1)', 'rgba(60,140,220,1)'] });
    const g = hills(root, 160, 14, '#5a8a9a', { flat: 9, bowl: true }); groundAt = g;
    tebing(root, 0, -22, 26, 24, 8, '#56647e', { moss: '#3a6a4a' }); tebing(root, -16, -16, 12, 18, 10, '#4c5a74', { yaw: 0.6, moss: '#4a7a5a' }); tebing(root, 16, -16, 12, 20, 10, '#4c5a74', { yaw: -0.6, moss: '#3a6a4a' });
    airTerjun(root, dyn, 0, 0, -17.6, 4.5, 23, { col: '#cfe8ff', glowFoot: '#ffcf7a' }); airTerjun(root, dyn, -6, 6, -17.4, 1.6, 12, { col: '#b8d8ff' });
    const pool = new THREE.CircleGeometry(1, 48); pool.rotateX(-Math.PI / 2); pool.scale(11, 1, 6);
    dyn.push(air(root, pool, { color: '#3ac0c8', opacity: 0.8, y: 0.03, rep: 5, flow: 0.6, clear: true })); root.children[root.children.length - 1].position.set(0, 0.03, -11);
    mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(10.6, 1, 5.8), E('#1a6a8a', 0.5), root, [0, -0.02, -11], [0, 0, 0], [1, 1, 1], false);
    teratai(root, dyn, 0, -11, 9, 4.6, 0.06, 10, r, { pad: '#2a6a5a', flower: '#ffd0e8', glow: '#ff9ad8' });
    for (const [x, z, s, c] of [[-6, -4, 2.2, '#7a8fd8'], [-7.5, -2, 1.3, '#9a7ad8'], [6.5, -5, 2.6, '#6ab0d8'], [8, -2.5, 1.4, '#7a8fd8'], [-4.5, 5, 1.1, '#b87ad8'], [5, 5.5, 1.5, '#6ab0d8'], [-11, -8, 3, '#7a8fd8'], [11, -9, 2.8, '#9a7ad8'], [-3.2, -6.5, 0.7, '#e8a8d8'], [3.4, -6.2, 0.8, '#7ad8d8']]) jamur(root, x, z, s, c, { glow: true, glowCol: '#ffcf8a', y: g(x, z), tilt: (r() - 0.5) * 0.2, yaw: r() * 6 });
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 4.5 + r() * 9, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8; if (z < -5 && Math.abs(x) < 10) continue; jamur(root, x, z, 0.25 + r() * 0.35, ['#f0e0c8', '#e8c890', '#ffd8e8'][i % 3], { glow: i % 2 === 0, y: g(x, z) }); }
    fill(30, 6, 16, (x, z, i) => { if (z < -6 && Math.abs(x) < 12) return; semak(root, x, z, 1 + r() * 1.3, { seed: i + 5, bunga: 'kecil', warna: [['#c86ae8', '#e8a8ff'], ['#ff7ab8', '#ffd0e8'], ['#7ab0ff', '#d0e8ff']][i % 3], dense: 1.3 }).position.y = g(x, z); });
    petakBunga(root, -5, 3, 4, 2.5, ['kecil', 'daisy'], { seed: 3, dens: 40, soil: false, warna: [['#c86ae8', '#ffb8f0'], ['#ffffff', '#ffe8f8']] }); petakBunga(root, 5, 2.5, 4, 2.5, ['kecil', 'peony'], { seed: 5, dens: 40, soil: false });
    fill(20, 18, 36, (x, z, i) => pohon(root, x, z, 1.6 + r() * 0.6, i % 3 ? 'rindang' : 'willow', i + 70, g(x, z)));
    for (let i = 0; i < 7; i++) peri(root, dyn, (r() - 0.5) * 10, 1.4 + r() * 2.5, -4 - r() * 6, 1.5 + r() * 2.5, i, ['#ffd890', '#ffb8f0', '#b8f0ff'][i % 3]);
    kunang(root, dyn, 220, 0, -4, 18, 7, '#ffd45a', { min: 2.6 }); kunang(root, dyn, 80, 0, -10, 12, 12, '#a8e8ff', { seed: 3, size: 0.12 });
    grass(7000, 11, (x, z) => ((x) / 11) ** 2 + ((z + 11) / 6) ** 2 < 1.05, 0.18);
    warm([0, 2.5, 2], 2.5, '#b8d8ff', 10); warm([0, 2, -9], 6, '#ffcf8a', 14); warm([-6, 1.5, -4], 2.5, '#b8a0ff', 8); warm([6.5, 1.5, -5], 2.5, '#a0d8ff', 8);
  } else if (kind === 'rumahpohon') {
    langit(root, { cols: ['#0c0a2a', '#2a2050', '#4a3a6a'], stars: 1600, moon: [-0.45, 0.42, 34] });
    lawn(root, 160, '#5a6a4a');
    // the giant tree with a house in its trunk
    const T = group(root, [9, 0, -9]); const bark = new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: 0.95, map: stoneTex() });
    const trunk = new THREE.CylinderGeometry(2.4, 3.6, 18, 24, 12); const tp = trunk.attributes.position; for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), a = Math.atan2(z, x), k = 1 + 0.12 * Math.sin(a * 7 + y * 0.4) + 0.05 * noise1(y + a * 3, 4); tp.setX(i, x * k + Math.sin(y * 0.15) * 0.6); tp.setZ(i, z * k); } trunk.computeVertexNormals();
    mesh(trunk, bark, T, [0, 9, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; mesh(new THREE.CylinderGeometry(0.2, 0.9, 4, 8), bark, T, [Math.cos(a) * 3.2, 0.8, Math.sin(a) * 3.2], [Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1]); }
    for (const [y, sx] of [[5, 1], [9.5, -1], [13.5, 1]]) { const w = group(T, [sx * 0.3, y, 2.9]); mesh(new THREE.PlaneGeometry(1.1, 1.5), E('#ffc860', 1.6), w, [0, 0, 0.3]); mesh(new THREE.TorusGeometry(0.55, 0.07, 6, 14, Math.PI), M('#3a2a1a'), w, [0, 0.75, 0.32]); mesh(new THREE.BoxGeometry(0.06, 1.5, 0.08), M('#3a2a1a'), w, [0, 0, 0.34]); glow(w, [0, 0, 0.6], '#ffb850', 3, 0.6); }
    mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.2, 24, 1, false, -1, 2), M('#6a4a30'), T, [0, 7.4, 0]); for (let k = 0; k < 10; k++) { const a = -1 + k * 0.22; mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 4), M('#4a3020'), T, [Math.sin(a) * 3.5, 7.8, Math.cos(a) * 3.5]); }
    for (const [x, y, z] of [[-2.6, 7.6, 2.4], [2.8, 11, 1.8], [-1.5, 15, 2.6]]) { const l = mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.35, 8), E('#ffb34a', 2.4), T, [x, y, z]); glow(T, [x, y, z], '#ffb34a', 2, 0.8); }
    for (let i = 0; i < 9; i++) pohon(T, (r() - 0.5) * 8, (r() - 0.5) * 6, 1.6, 'rindang', i + 3, 15 + r() * 3);
    warm([9, 6, -5], 4, '#ffb860', 12);
    // a stream from a small fall, a wooden bridge over it
    const sz = (x) => -6 + Math.sin(x * 0.12) * 1.5; const sg = new THREE.PlaneGeometry(80, 3, 60, 2); sg.rotateX(-Math.PI / 2); const sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, sp.getZ(i) + sz(sp.getX(i))); dyn.push(air(root, sg, { color: '#3a5a7a', opacity: 0.85, y: 0.03, rep: 12, flow: 2 }));
    for (let i = 0; i < 60; i++) { const x = -30 + i, z = sz(x) + (i % 2 ? 1.6 : -1.6); mesh(new THREE.DodecahedronGeometry(0.25 + r() * 0.3, 0), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#6a6a72' }), root, [x, 0.05, z], [r(), r(), r()], [1.3, 0.6, 1]); }
    const br = group(root, [-3, 0, sz(-3)]); br.rotation.y = 0.1; for (let k = 0; k < 14; k++) { const u = k / 13 - 0.5; mesh(new THREE.BoxGeometry(0.28, 0.08, 1.6), M('#7a5434', { roughness: 0.9 }), br, [0, 0.8 - u * u * 2.6, u * 4]); } for (const sx of [-0.8, 0.8]) { const c = new THREE.CatmullRomCurve3([-2, -1, 0, 1, 2].map(z => new THREE.Vector3(sx, 1.6 - (z / 4) ** 2 * 2.6, z))); mesh(new THREE.TubeGeometry(c, 20, 0.05, 6), M('#5a3a24'), br); for (let z = -2; z <= 2; z += 0.8) mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), M('#5a3a24'), br, [sx, 1.2 - (z / 4) ** 2 * 2.6, z]); }
    tebing(root, -14, -14, 10, 7, 6, '#4a4a40'); airTerjun(root, dyn, -14, 0, -10.8, 2.4, 7, { col: '#c8d8f0' });
    rusa(root, -7, -1.5, 0.9, 1.1, { col: '#9a6034' }); rusa(root, -8.5, -2.6, 0.6, 0.85, { col: '#a8703e', antler: false }); rusa(root, -5.6, 3.8, 2.3, 0.6, { col: '#b0703a', antler: false, spots: true });
    kelinci(root, 3, 3.2, -0.6, 1.4); kelinci(root, 4, 4, -1, 1.1);
    for (const [x, z, s] of [[5, 1.5, 1.4], [6.4, 0.6, 0.8], [-4.6, -3.3, 0.6]]) jamur(root, x, z, s, '#b86a5a', { glow: false });
    for (const [x, z] of [[-3.8, 2.2], [3.6, -2.8], [-12, 4], [12, 3]]) lampu(root, x, z, { h: 1.6, col: '#ffbf60', light: 2 });
    fill(30, 14, 40, (x, z, i) => pohon(root, x, z, 1.5 + r() * 0.7, i % 3 ? 'pinus' : 'rindang', i + 20));
    fill(22, 5, 13, (x, z, i) => semak(root, x, z, 0.9 + r(), { seed: i + 30, bunga: 'kecil', warna: [['#c86ae8', '#ffb8f0'], ['#ff9ab8', '#ffffff']][i % 2] }));
    for (let i = 0; i < 4; i++) peri(root, dyn, 3 + (r() - 0.5) * 6, 2 + r() * 3, -3 - r() * 4, 2 + r() * 2, i, ['#ffd890', '#ffb8f0', '#c8ffb8'][i % 3]);
    kunang(root, dyn, 200, 0, -2, 20, 6, '#ffcf5a'); grass(8000, 12, (x, z) => Math.abs(z - sz(x)) < 1.9);
    warm([0, 3, 3], 2.5, '#9ab0ff', 10);
  } else if (kind === 'istanadanau') {
    langit(root, { cols: ['#0a1440', '#2a3a8a', '#7a6aa8'], stars: 1200, moon: [0.35, 0.3, 30], clouds: { n: 26, light: 'rgba(200,190,240,0.9)', dark: 'rgba(80,80,150,0.5)', y0: 0.3, a: 0.7 } });
    // the terrace: pale paving, a balustrade along the lake edge
    const tile = tx('marble', 256, 256, (c, w, h) => { c.fillStyle = '#e8ddd0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.strokeStyle = 'rgba(120,100,90,0.35)'; c.strokeRect(i * 64, j * 64, 64, 64); } const rr = rng(2); for (let i = 0; i < 200; i++) { c.fillStyle = `rgba(160,140,170,${rr() * 0.1})`; c.fillRect(rr() * w, rr() * h, 6, 2); } });
    tile.repeat.set(10, 10); mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: tile, roughness: 0.4 }), root, [0, 0, 8], [-Math.PI / 2, 0, 0]).castShadow = false;
    pagarBatu(root, -20, -6, 20, -6); for (let x = -20; x <= 20; x += 5) mesh(new THREE.BoxGeometry(0.45, 1.1, 0.45), M('#efe6d6'), root, [x, 0.55, -6]);
    const lake = new THREE.PlaneGeometry(400, 300); lake.rotateX(-Math.PI / 2); dyn.push(air(root, lake, { color: '#2a4a9a', opacity: 0.95, y: -1.2, rep: 60, flow: 0.4, clear: true })); root.children[root.children.length - 1].position.set(0, -1.2, -156);
    mesh(new THREE.BoxGeometry(40, 1.3, 0.6), M('#d8cfc0'), root, [0, -0.6, -6.2]);
    kastil(root, 10, 0, -70, 2.2, { domes: true, lit: true, wall: '#f2e8d8', roof: '#3a5ab0', gold: true, towers: 11, seed: 4, yaw: -0.15 });
    mesh(new THREE.CylinderGeometry(60, 60, 2, 32), M('#2a3a30'), root, [10, -1.5, -100]);
    // an arched stone bridge across the water, lit
    const bg = group(root, [-22, -1.2, -38]); bg.rotation.y = 0.5; for (let k = 0; k < 6; k++) { mesh(new THREE.BoxGeometry(1.4, 3.2, 2.4), M('#e8e0d0'), bg, [-15 + k * 6, 1.4, 0]); mesh(new THREE.TorusGeometry(2.3, 0.6, 6, 16, Math.PI), M('#e8e0d0'), bg, [-12 + k * 6, 2.4, 0], [0, 0, 0], [1, 0.6, 2]); } mesh(new THREE.BoxGeometry(36, 0.4, 2.6), M('#e8e0d0'), bg, [0, 3.2, 0]); for (let k = 0; k < 36; k++) B.push(new THREE.Vector3(-18 + k, 3.6, 1.3).applyMatrix4(bg.matrixWorld.compose(bg.position, bg.quaternion, bg.scale)).toArray());
    gunung(root, 230, 30, '#2a3058', 4);
    // wisteria trees over the terrace, lamp posts, flower urns
    for (const [x, z] of [[-6.5, -4.5], [7, -4], [-9, 4], [9.5, 3.5]]) { const p = pohon(root, x, z, 1.4, 'sakura', Math.round(x * 5)); }
    for (let i = 0; i < 10; i++) { const x = (i % 2 ? 1 : -1) * (4 + r() * 6), z = -4 - r() * 1.5; bunga(root, { n: 60, at: (rr) => [x + (rr() - 0.5) * 1.6, 2.2 + rr() * 2.2, z + (rr() - 0.5) * 1.2], jenis: 'lavender', warna: [['#b07ae8', '#d8b0ff']], stem: false, seed: i }); }
    for (const x of [-4.2, 4.2, -12, 12]) lampu(root, x, -5.2, { h: 2.8, light: Math.abs(x) < 5 ? 3 : 0 });
    for (const [x, z] of [[-3.6, -4.6], [3.6, -4.6], [-5, 3], [5, 3]]) { const u = group(root, [x, 0, z]); mesh(new THREE.LatheGeometry([[0.01, 0], [0.3, 0.05], [0.2, 0.3], [0.4, 0.8], [0.45, 0.9]].map(([a, b]) => new THREE.Vector2(a, b)), 16), M('#e8e0d0'), u); bunga(u, { n: 50, at: (rr) => [(rr() - 0.5) * 0.7, 0.95 + rr() * 0.3, (rr() - 0.5) * 0.7], jenis: 'kecil', warna: [['#c86ae8', '#ffffff'], ['#ff9ad8', '#b07ae8']], stem: false, seed: Math.round(x + z) }); }
    petakBunga(root, -8, 0, 4, 2, ['peony', 'kecil'], { seed: 3, dens: 40, warna: [['#ff9ad8', '#ffffff'], ['#c86ae8']] }); petakBunga(root, 8, 0, 4, 2, ['peony', 'lavender'], { seed: 7, dens: 40 });
    for (let i = 0; i < 3; i++) angsa(root, dyn, -6 + i * 5, -18 - i * 4, 3 + i, -1.2, i);
    perahu(root, dyn, 4, -30, 0.6, { y: -1.2, lantern: true, roof: '#f4efe6', drift: 3 });
    const bt = []; for (let i = 0; i < 6; i++) { const b = group(root, [0, 0, 0]); const wm = new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }); for (const sx of [-1, 1]) { const w = mesh(new THREE.CircleGeometry(0.12, 10), wm, b, [sx * 0.1, 0, 0], [0, 0, 0], [1, 1.3, 1], false); w.userData.sx = sx; } glow(b, [0, 0, 0], '#bfe8ff', 0.7, 0.8); const ph = i * 1.7; dyn.push((t) => { b.position.set(Math.sin(t * 0.3 + ph) * 6, 1.5 + Math.sin(t * 0.7 + ph) * 0.8, -3 + Math.cos(t * 0.25 + ph) * 3); b.children.forEach(w => { if (w.userData.sx) w.rotation.y = w.userData.sx * Math.sin(t * 14 + ph) * 0.9; }); }); }
    warm([0, 3, 2], 4, '#ffc880', 12); warm([0, 3, -4], 3, '#ffd090', 10);
    kunang(root, dyn, 70, 0, -4, 16, 5, '#ffe8b0', { min: 3, size: 0.12 });
  } else if (kind === 'kastilawan') {
    langit(root, { cols: ['#3a8ae8', '#7ab8f2', '#d8ecff'], clouds: { n: 70, light: 'rgba(255,255,255,1)', dark: 'rgba(210,225,245,0.8)', y0: 0.22, dy: 0.26, a: 0.9 } });
    const tile = tx('balc', 256, 256, (c, w, h) => { c.fillStyle = '#f4f0ea'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.strokeStyle = 'rgba(160,160,170,0.3)'; c.strokeRect(i * 32, j * 32, 32, 32); } });
    tile.repeat.set(8, 8); mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ map: tile, roughness: 0.5 }), root, [0, 0, 6], [-Math.PI / 2, 0, 0]).castShadow = false;
    pagarBatu(root, -12, -5.5, 12, -5.5, '#f8f6f0'); for (const x of [-12, -6, 0, 6, 12]) mesh(new THREE.BoxGeometry(0.5, 1.15, 0.5), M('#f8f6f0'), root, [x, 0.57, -5.5]);
    mesh(new THREE.BoxGeometry(24, 30, 0.6), M('#e8e2d8'), root, [0, -15.1, -5.8]);
    const sea = new THREE.PlaneGeometry(600, 400); sea.rotateX(-Math.PI / 2); dyn.push(air(root, sea, { color: '#2aa0d8', opacity: 1, y: -14, rep: 120, flow: 0.3, clear: true })); root.children[root.children.length - 1].position.set(0, -14, -200);
    tebing(root, 20, -70, 40, 30, 30, '#b8b0a0', { y: -14, moss: '#7a9a5a' }); kastil(root, 22, 16, -72, 2.4, { wall: '#f6f2ea', roof: '#6a9ae0', towers: 14, seed: 7, tall: 10, flags: '#ffffff' });
    airTerjun(root, dyn, 8, -14, -55, 3, 30, { col: '#ffffff', op: 0.95 }); airTerjun(root, dyn, 14, -14, -54.5, 2.2, 30, { col: '#ffffff', op: 0.9 });
    tebing(root, -40, -90, 50, 22, 30, '#a8a090', { y: -14, moss: '#7a9a5a' }); kastil(root, -40, 8, -95, 1.4, { wall: '#f6f2ea', roof: '#5a8ad8', towers: 8, seed: 9 });
    for (let i = 0; i < 6; i++) pohon(root, 2 + i * 5, -60 + r() * 4, 2, 'cemara', i + 9, 16);
    gunung(root, 240, 40, '#8aa0c0', 6);
    for (let i = 0; i < 5; i++) { const b = perahu(root, dyn, -20 + i * 11, -30 - i * 9, r() * 6, { y: -14, col: '#f4f0ea', drift: 4 }); mesh(new THREE.ConeGeometry(1.2, 3.6, 3), M('#ffffff', { side: THREE.DoubleSide }), b, [0, 2.2, 0], [0, 0, 0], [0.1, 1, 1]); }
    // the balcony itself: a sofa, a little table with tea and a book, hanging lantern, roses everywhere
    const sofa = group(root, [-4.5, 0, 0.5]); sofa.rotation.y = 0.9; mesh(new THREE.BoxGeometry(2, 0.45, 0.9), M('#f4f0ea', { roughness: 0.8 }), sofa, [0, 0.4, 0]); mesh(new THREE.BoxGeometry(2, 0.7, 0.2), M('#f4f0ea'), sofa, [0, 0.8, -0.4]); for (const sx of [-1, 1]) mesh(new THREE.CapsuleGeometry(0.14, 0.7, 4, 8), M('#f4f0ea'), sofa, [sx * 1.0, 0.7, 0], [Math.PI / 2, 0, 0]); for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(0.5, 0.4, 0.15), M('#e8eef8'), sofa, [-0.6 + k * 0.6, 0.85, -0.25], [-0.3, 0, 0]); mesh(new THREE.BoxGeometry(1.2, 0.05, 0.8), M('#b8d0ec', { roughness: 0.95 }), sofa, [0.3, 0.66, 0.1], [0, 0.3, 0]);
    const tb = group(root, [4.2, 0, 1]); mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 24), M('#f8f6f0'), tb, [0, 0.72, 0]); mesh(new THREE.CylinderGeometry(0.04, 0.15, 0.7, 10), M('#f8f6f0'), tb, [0, 0.36, 0]); mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.07, 12), M('#ffffff'), tb, [0.1, 0.78, 0.1]); mesh(new THREE.BoxGeometry(0.3, 0.03, 0.22), M('#f0e8d8'), tb, [-0.15, 0.75, -0.05], [0, 0.4, 0]);
    for (let i = 0; i < 16; i++) { const x = -11 + i * 1.47, z = -5.3; semak(root, x, z, 0.9 + r() * 0.5, { seed: i + 3, bunga: i % 2 ? 'mawar' : 'peony', warna: i % 3 ? ['#ffffff', '#f4f0ea'] : ['#a8c0ec', '#c8d8f4'], dense: 1.4 }).position.y = 0.6; }
    for (const [x, z] of [[-7, 2], [7, 2.5], [-7.5, -3.5], [7.6, -3]]) semak(root, x, z, 1.5, { seed: Math.round(x * 3), bunga: 'mawar', warna: ['#ffffff', '#e8eef8', '#b8cce8'], dense: 1.5 });
    const cur = new THREE.PlaneGeometry(3, 6, 10, 12); const cp = cur.attributes.position; for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 4) * 0.12); const cm = mesh(cur, new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, side: THREE.DoubleSide, roughness: 0.9 }), root, [-8.5, 3, 0], [0, 1.2, 0]); dyn.push((t) => { cm.rotation.z = Math.sin(t * 0.8) * 0.04; });
    const lt = group(root, [-6.5, 3.4, -1]); mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.6, 8, 1, true), new THREE.MeshStandardMaterial({ color: '#f4f0e0', transparent: true, opacity: 0.6, side: THREE.DoubleSide }), lt); mesh(new THREE.ConeGeometry(0.28, 0.3, 8), M('#f4f0ea', { metalness: 0.4 }), lt, [0, 0.45, 0]); mesh(new THREE.CylinderGeometry(0.004, 0.004, 3, 4), M('#ddd'), lt, [0, 1.8, 0]);
    const birds = []; for (let i = 0; i < 9; i++) { const b = group(root); const wm = M('#ffffff', { side: THREE.DoubleSide }); for (const sx of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(0.6, 0.15), wm, b, [sx * 0.3, 0, 0], [0, 0, 0], [1, 1, 1], false); w.userData.sx = sx; } birds.push(b); }
    dyn.push((t) => birds.forEach((b, i) => { const a = t * 0.1 + i; b.position.set(Math.cos(a) * (20 + i * 3), 8 + i * 1.3 + Math.sin(t + i) * 0.5, -30 + Math.sin(a) * 10); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.sx * Math.sin(t * 6 + i) * 0.5; }); }));
    kelopakJatuh(root, dyn, 0, -2, 6, 5, '#ffffff');
  } else if (kind === 'kotasungai') {
    langit(root, { cols: ['#060a24', '#16204a', '#3a4a7a'], stars: 2200, moon: [0.05, 0.62, 18], moonGlow: '#e8f0ff', clouds: { n: 26, light: 'rgba(120,130,170,0.8)', dark: 'rgba(40,50,90,0.5)', y0: 0.3, a: 0.6 } });
    // a stone ghat where the actors stand, river in front of them
    mesh(new THREE.PlaneGeometry(60, 14), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#8a8478', roughness: 0.9 }), root, [0, 0, 5], [-Math.PI / 2, 0, 0]).castShadow = false;
    for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(60, 0.25, 0.5), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#7a7468' }), root, [0, -0.12 - k * 0.25, -2.25 - k * 0.5]);
    const riv = new THREE.PlaneGeometry(500, 300); riv.rotateX(-Math.PI / 2); dyn.push(air(root, riv, { color: '#1a2a5a', opacity: 0.96, y: -1, rep: 80, flow: 0.5, clear: true })); root.children[root.children.length - 1].position.set(0, -1, -152);
    // the far bank: cliffs climbing to a white temple, little houses with warm windows
    tebing(root, 8, -60, 60, 26, 20, '#8a8088', { y: -1, moss: '#3a5a4a' }); tebing(root, -30, -70, 40, 16, 20, '#7a7280', { y: -1, moss: '#3a5a4a' }); tebing(root, 40, -50, 24, 12, 16, '#7a7280', { y: -1, yaw: 0.4, moss: '#3a5a4a' });
    kastil(root, 10, 25, -66, 1.4, { domes: true, lit: true, wall: '#f2eee8', roof: '#f8f4ee', towers: 7, seed: 2, tall: 8 });
    for (let i = 0; i < 40; i++) { const x = -40 + r() * 80, y = -1 + r() * 20, z = -48 - r() * 6 - Math.max(0, y) * 0.3; const h = 2 + r() * 3, w = 2 + r() * 3; const hm = mesh(new THREE.BoxGeometry(w, h, 2), M(['#c8a878', '#b89870', '#d8c098'][i % 3], { roughness: 0.9 }), root, [x, y + h / 2, z]); for (let k = 0; k < 2; k++) if (r() < 0.8) mesh(new THREE.PlaneGeometry(0.5, 0.6), E('#ffb850', 1.8), root, [x - w / 4 + k * w / 2, y + h * 0.55, z + 1.02], [0, 0, 0], [1, 1, 1], false); if (i % 4 === 0) glow(root, [x, y + h / 2, z + 1.5], '#ffb050', 5, 0.35); }
    for (let i = 0; i < 12; i++) pohon(root, -40 + i * 7 + r() * 3, -46 - r() * 5, 1.6, 'rindang', i + 4, 8 + r() * 10);
    // a pavilion on the left of the ghat, boats with lanterns and rowers
    const pv = group(root, [-9, 0, 2]); for (const sx of [-1.5, 1.5]) for (const sz of [-1.5, 1.5]) mesh(new THREE.CylinderGeometry(0.15, 0.15, 3, 10), M('#e8dcc8'), pv, [sx, 1.5, sz]); const pr = new THREE.ConeGeometry(2.8, 1.2, 4); pr.rotateY(Math.PI / 4); mesh(pr, M('#6a4a3a'), pv, [0, 3.6, 0]); glow(pv, [0, 2.5, 0], '#ffb860', 4, 0.5);
    for (let i = 0; i < 8; i++) perahu(root, dyn, -16 + i * 4.6 + r() * 2, -6 - (i % 3) * 6 - r() * 4, (r() - 0.5) * 1.2 + Math.PI / 2, { y: -1, lantern: i % 2 === 0, rower: i % 3 ? '#e8e0d0' : '#8a6a4a', roof: i === 2 ? '#6a4a3a' : null, drift: 1.5 });
    perahu(root, dyn, -6, -2.8, 0.2, { y: -1, rower: '#e8e0d0', lantern: true });
    for (const x of [-5, 5, 12, -14]) lampu(root, x, -1.2, { h: 2.2, col: '#ffb860', light: Math.abs(x) < 6 ? 3 : 0 });
    // lamp reflections on the water
    for (let i = 0; i < 24; i++) { const x = -40 + r() * 80, z = -10 - r() * 40; const s = mesh(new THREE.PlaneGeometry(0.4, 4 + r() * 6), new THREE.MeshBasicMaterial({ color: '#ffb850', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }), root, [x, -0.98, z], [-Math.PI / 2, 0, 0], [1, 1, 1], false); }
    warm([0, 3, 3], 3, '#ffc080', 12); warm([-9, 2.5, 2], 3, '#ffb860', 8);
    kunang(root, dyn, 40, 0, -8, 30, 6, '#ffcf7a', { min: 6, size: 0.15 });
  } else if (kind === 'tanggalentera') {
    langit(root, { cols: ['#0a1640', '#1e3a7a', '#3a5a9a'], stars: 900, clouds: { n: 18, light: 'rgba(240,240,255,0.95)', dark: 'rgba(150,170,210,0.7)', y0: 0.2, dy: 0.2, a: 0.95 } });
    const stoneM = new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#9aa4b8', roughness: 0.9 });
    mesh(new THREE.PlaneGeometry(8, 14), stoneM, root, [0, 0, 3], [-Math.PI / 2, 0, 0]).castShadow = false;
    // the stairway rising away from the actors, with a lantern on every few steps
    for (let k = 0; k < 34; k++) { const z = -3 - k * 0.45, y = k * 0.22; mesh(new THREE.BoxGeometry(3.4, 0.22, 0.48), stoneM, root, [0, y + 0.11, z]); mesh(new THREE.BoxGeometry(3.4, y + 0.01, 0.48), stoneM, root, [0, y / 2, z]); if (k % 5 === 2) for (const sx of [-1.5, 1.5]) { mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22), E('#ffc860', 1.6), root, [sx, y + 0.4, z]); glow(root, [sx, y + 0.45, z], '#ffb850', 1.4, 0.7); } }
    mesh(new THREE.BoxGeometry(5, 0.4, 6), stoneM, root, [0, 7.5, -21]);
    // houses on both sides of the stair, stepping up with it
    for (let k = 0; k < 5; k++) { const y = Math.max(0, k * 1.6 - 1.2), z = 2 - k * 3.8; rumahBatu(root, -4.2, z, Math.PI / 2, 3.6, 7 + (k % 2) * 2, { y, seed: k, balcony: k % 2 === 0, vines: true, wall: ['#b8c4d8', '#c8d0e0', '#a8b8d0'][k % 3] }); rumahBatu(root, 4.2, z - 1, -Math.PI / 2, 3.6, 8 - (k % 2) * 2, { y, seed: k + 5, balcony: k % 2 === 1, vines: true, wall: ['#c8d0e0', '#b0bcd4', '#d0d4e0'][k % 3] }); }
    rumahBatu(root, 0, -26, 0, 8, 10, { y: 7.5, seed: 11, balcony: true, vines: true, wall: '#b8c4d8' });
    // pots of flowers on the steps, string lights criss-crossing overhead, a pole with wires
    for (let k = 0; k < 14; k++) { const sx = k % 2 ? 1.35 : -1.35, kk = 1 + k * 2, z = -3 - kk * 0.45, y = kk * 0.22; const pot = group(root, [sx, y + 0.22, z]); mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 12), M('#b8603a'), pot, [0, 0.18, 0]); bunga(pot, { n: 40, at: (rr) => { const a = rr() * TAU, d = rr() * 0.3; return [Math.cos(a) * d, 0.42 + rr() * 0.25, Math.sin(a) * d]; }, jenis: k % 3 ? 'kecil' : 'peony', warna: [['#ff6a3a', '#e8402a', '#ff8a5a'], ['#ffffff', '#f4f0ea'], ['#7a8ae8', '#b8c8ff']][k % 3], stem: false, seed: k }); semak(pot, 0, 0, 0.45, { seed: k + 40 }).position.y = 0.36; }
    for (let k = 0; k < 7; k++) { const z = 3 - k * 3.2, y = Math.max(0, -(z + 3) * 0.49); untai(B, [-2.4, 4.5 + y, z], [2.4, 4.2 + y, z - 2], 16, 0.5); }
    const pole = group(root, [2.4, 0, -10]); mesh(new THREE.CylinderGeometry(0.1, 0.12, 13, 8), M('#4a3a30'), pole, [0, 6.5 + 2, 0]); mesh(new THREE.BoxGeometry(1.8, 0.1, 0.1), M('#4a3a30'), pole, [0, 14, 0]);
    for (const [a, b] of [[[2.4, 14, -10], [-4, 10, 2]], [[2.4, 14, -10], [-3, 12, -22]], [[2.4, 13.8, -10], [8, 11, 4]]]) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1, (a[2] + b[2]) / 2), new THREE.Vector3(...b)]); mesh(new THREE.TubeGeometry(c, 20, 0.015, 4), M('#1a1a1a'), root); }
    warm([0, 3, 1.5], 4, '#ffb860', 10); warm([0, 5, -8], 4, '#ffb860', 10); warm([-2.5, 2.5, -1], 2, '#ffc070', 6);
  } else if (kind === 'pondokbintang') {
    langit(root, { swirl: true, cols: ['#1a2a8a', '#2c4fb8', '#7a5ab8'], moon: [0.75, 0.5, 30], crescent: true, moonGlow: '#fff2a0', seed: 7 });
    const g = hills(root, 160, 10, '#4a6a5a', { flat: 10, bowl: true }); groundAt = g; gunung(root, 120, 14, '#3a4a8a', 3);
    // the cottage: rough stone, a steep slate roof, chimney with smoke, warm windows
    const C = group(root, [-1, 0, -9]); C.rotation.y = 0.25; const sw = new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#c8c0b8', roughness: 0.95 });
    mesh(new THREE.BoxGeometry(7, 3.4, 4.6), sw, C, [0, 1.7, 0]); const rf = new THREE.CylinderGeometry(0.01, 3.6, 2.8, 4, 1); rf.rotateY(Math.PI / 4); mesh(rf, M('#2a3a7a', { roughness: 0.7 }), C, [0, 4.8, 0], [0, 0, 0], [1.4, 1, 0.95]);
    mesh(new THREE.BoxGeometry(0.9, 2.6, 0.9), sw, C, [-2, 5.4, -0.4]);
    for (const [x, y] of [[-2.2, 1.5], [0.6, 1.5], [2.3, 1.5], [1.4, 4.3]]) { mesh(new THREE.PlaneGeometry(0.8, 0.95), E('#ffc040', 1.8), C, [x, y, 2.31], [0, 0, 0], [1, 1, 1], false); glow(C, [x, y, 2.6], '#ffb030', 2.4, 0.7); for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.32, 0.95, 0.05), M('#3a5ab0'), C, [x + sx * 0.58, y, 2.33]); }
    mesh(new THREE.BoxGeometry(0.9, 1.9, 0.06), M('#2a3a6a'), C, [-0.8, 0.95, 2.32]);
    const smoke = []; for (let k = 0; k < 8; k++) smoke.push(glow(root, [0, 0, 0], '#c8d8ff', 1, 0.25));
    const chim = new THREE.Vector3(-2, 6.8, -0.4).applyMatrix4(new THREE.Matrix4().compose(C.position, C.quaternion, C.scale));
    dyn.push((t) => smoke.forEach((s, k) => { const u = ((t * 0.15 + k / 8) % 1); s.position.set(chim.x + Math.sin(u * 6 + t) * 0.6 * u, chim.y + u * 5, chim.z - u * 1.5); s.scale.setScalar(0.8 + u * 3); s.material.opacity = 0.3 * (1 - u); }));
    warm([-1, 2, -6], 5, '#ffb040', 10);
    pohon(root, 6.5, -6, 2.1, 'sakura', 3); pohon(root, -9, -2, 1.3, 'sakura', 7); kelopakJatuh(root, dyn, 4, -3, 6, 8, '#f7a8c8');
    for (const [x, z] of [[-14, -16], [-17, -12], [14, -20]]) pohon(root, x, z, 1.6, 'cemara', Math.round(x - z), g(x, z));
    jalanBatu(root, [[0.5, 8], [0, 3], [-0.5, -2], [-0.8, -6.3]], 1.6, { rows: 3, seed: 6, color: '#e8c890' });
    petakBunga(root, -5, 2, 4.5, 6, ['lavender', 'lupin', 'kecil'], { seed: 3, dens: 55, soil: false, warna: [['#7a5ae8', '#9a7aff'], ['#5a6ad8', '#8a7ae8'], ['#ff8ab8']] });
    petakBunga(root, 4.5, 2, 4.5, 6, ['daisy', 'kecil', 'peony'], { seed: 6, dens: 55, soil: false, warna: [['#ffffff'], ['#ff9ac8', '#f2d14a'], ['#ff8ab8', '#ffffff']] });
    petakBunga(root, -5, -4.5, 4, 3, ['peony', 'kecil'], { seed: 9, dens: 45, soil: false }); petakBunga(root, 3.6, -4.5, 3.5, 3, ['daisy', 'lavender'], { seed: 11, dens: 45, soil: false });
    fill(20, 8, 16, (x, z, i) => semak(root, x, z, 1 + r() * 0.8, { seed: i + 9, bunga: 'kecil', warna: [['#ff8ab8', '#ffd0e8'], ['#9a7aff', '#c8b0ff']][i % 2] }).position.y = g(x, z));
    grass(7000, 11, (x, z) => Math.abs(x + z * 0.08) < 1.0 && z < 8);
    warm([0, 3, 3], 2.5, '#a8b8ff', 10); kunang(root, dyn, 60, 0, -3, 12, 5, '#fff2a0', { min: 3, size: 0.12 });
  } else if (kind === 'kotabenteng') {
    langit(root, night ? { cols: ['#0c1430', '#26345a', '#4a5a7a'], stars: 600, clouds: { n: 50, light: 'rgba(90,100,130,0.95)', dark: 'rgba(40,50,70,0.8)', y0: 0.2, dy: 0.25, a: 0.85 } } : { cols: ['#2a3a6a', '#a86a6a', '#ffb070'], clouds: { n: 50, light: 'rgba(255,170,120,0.9)', dark: 'rgba(120,80,110,0.7)', y0: 0.2, dy: 0.25, a: 0.85 } });
    const cob = tx('cobble', 256, 256, (c, w, h) => { c.fillStyle = '#5a5248'; c.fillRect(0, 0, w, h); const rr = rng(6); for (let i = 0; i < 260; i++) { c.fillStyle = `hsl(30,${8 + rr() * 8}%,${40 + rr() * 18}%)`; c.beginPath(); c.ellipse(rr() * w, rr() * h, 7 + rr() * 6, 5 + rr() * 4, rr() * 3, 0, TAU); c.fill(); } });
    cob.repeat.set(4, 30); mesh(new THREE.PlaneGeometry(8, 90), new THREE.MeshStandardMaterial({ map: cob, roughness: 0.85 }), root, [0, 0.02, -25], [-Math.PI / 2, 0, 0]).castShadow = false;
    lawn(root, 160, '#4a5a3a');
    // the bridge: parapets with statues and lamps, over the river
    const riv = new THREE.PlaneGeometry(300, 40); riv.rotateX(-Math.PI / 2); dyn.push(air(root, riv, { color: '#2a3a5a', opacity: 0.96, y: -2, rep: 40, flow: 0.5, clear: true })); root.children[root.children.length - 1].position.set(0, -1.8, -30);
    mesh(new THREE.BoxGeometry(300, 2, 40), M('#2a2a28'), root, [0, -3.2, -30]);
    for (const sx of [-4.1, 4.1]) { mesh(new THREE.BoxGeometry(0.4, 1.1, 40), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#8a8070' }), root, [sx, 0.55, -30]); for (let k = 0; k < 5; k++) { const z = -14 - k * 8; mesh(new THREE.BoxGeometry(0.7, 1.4, 0.7), M('#8a8070'), root, [sx, 0.7, z]); mesh(new THREE.CapsuleGeometry(0.22, 0.8, 4, 8), M('#b8b0a0'), root, [sx, 1.9, z]); mesh(new THREE.SphereGeometry(0.17, 10, 8), M('#b8b0a0'), root, [sx, 2.5, z]); lampu(root, sx, z + 4, { h: 3.4, light: k === 0 ? 3 : 0 }); const ban = mesh(new THREE.PlaneGeometry(0.7, 1.8), M(['#8a1e2a', '#1e3a7a', '#c8a030'][k % 3], { side: THREE.DoubleSide, emissive: '#3a1010', emissiveIntensity: 0.4 }), root, [sx * 0.95, 4.2, z + 4], [0, Math.PI / 2, 0]); } }
    for (let k = 0; k < 4; k++) mesh(new THREE.TorusGeometry(3.5, 1.1, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#7a7060' }), root, [0, -2, -16 - k * 8], [0, Math.PI / 2, 0], [1, 0.6, 2.2]);
    mesh(new THREE.BoxGeometry(9, 0.6, 40), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#7a7060' }), root, [0, -0.3, -30]);
    // the walled town: wall with round towers and a gatehouse, houses, cathedral and castle behind
    const wallM = new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#a8988a', roughness: 0.9 });
    mesh(new THREE.BoxGeometry(120, 7, 2), wallM, root, [0, 3.5, -55]); for (let k = 0; k < 40; k++) mesh(new THREE.BoxGeometry(1.2, 1, 2), wallM, root, [-60 + k * 3, 7.5, -55]);
    for (let k = 0; k < 9; k++) { const x = -48 + k * 12; if (Math.abs(x) < 4) continue; mesh(new THREE.CylinderGeometry(2.2, 2.4, 11, 16), wallM, root, [x, 5.5, -55]); mesh(new THREE.ConeGeometry(2.8, 5, 16), M('#3a4050', { roughness: 0.7 }), root, [x, 13.5, -55]); }
    for (const sx of [-4.5, 4.5]) { mesh(new THREE.CylinderGeometry(2.4, 2.6, 13, 16), wallM, root, [sx, 6.5, -55]); mesh(new THREE.ConeGeometry(3, 6, 16), M('#3a4050'), root, [sx, 16, -55]); }
    mesh(new THREE.PlaneGeometry(4, 6), E('#ffb860', 1.2), root, [0, 3, -53.9], [0, 0, 0], [1, 1, 1], false); glow(root, [0, 3, -53], '#ffb860', 8, 0.5);
    for (let i = 0; i < 70; i++) { const x = -50 + r() * 100, z = -60 - r() * 30, h = 4 + r() * 5, w = 3 + r() * 3; mesh(new THREE.BoxGeometry(w, h, 3), new THREE.MeshStandardMaterial({ map: winTex(true, '#d8c8a8'), emissive: '#ffffff', emissiveMap: winTex(true, '#d8c8a8'), emissiveIntensity: night ? 0.7 : 0.3 }), root, [x, h / 2 + (z < -75 ? 4 : 0), z]); const rf = new THREE.ConeGeometry(w * 0.8, 3, 4); rf.rotateY(Math.PI / 4); mesh(rf, M('#4a3a40'), root, [x, h + 1.5 + (z < -75 ? 4 : 0), z], [0, 0, 0], [1, 1, 0.75]); }
    kastil(root, -18, 6, -100, 1.8, { wall: '#c8b898', roof: '#3a4050', towers: 10, seed: 13, lit: true, flags: '#8a1e2a', tall: 8 });
    const cat = group(root, [16, 0, -82]); for (const sx of [-3, 3]) { mesh(new THREE.BoxGeometry(3, 22, 3), wallM, cat, [sx, 11, 0]); mesh(new THREE.ConeGeometry(2.2, 8, 4), M('#4a4048'), cat, [sx, 26, 0], [0, Math.PI / 4, 0]); } mesh(new THREE.BoxGeometry(9, 14, 14), wallM, cat, [0, 7, -6]); mesh(new THREE.CircleGeometry(1.4, 16), E('#ffb860', 1.5), cat, [0, 12, 1.6], [0, 0, 0], [1, 1, 1], false);
    gunung(root, 200, 20, '#2a3040', 9);
    // the near bank: timber-framed houses with shop signs either side of the bridge foot
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const h = rumahBatu(root, sx * (7.5 + k * 0.2), 4 - k * 5, sx > 0 ? -Math.PI / 2 : Math.PI / 2, 4.5, 8 + (k % 2) * 2, { seed: k + (sx > 0 ? 4 : 0), wall: ['#d8c8a8', '#e0d0b0', '#c8b898'][k], roof: '#3a3440', balcony: k === 1 }); }
    fill(14, 12, 30, (x, z, i) => { if (z < -6) return; pohon(root, x, z, 1.3 + r() * 0.4, 'rindang', i + 60); });
    warm([0, 3.5, 2], 4, '#ffb860', 12); warm([0, 3.5, -12], 4, '#ffb860', 12);
  } else {   // negerinaga: a clifftop over a fantasy valley
    langit(root, { cols: ['#2a6ad8', '#6aa8f0', '#d8ecff'], clouds: { n: 80, light: 'rgba(255,255,255,1)', dark: 'rgba(190,210,240,0.8)', y0: 0.2, dy: 0.3, a: 0.92 }, rainbow: [0.55, 0.42] });
    const g = hills(root, 70, 2, '#8aa860', { flat: 6 }); groundAt = g;
    mesh(new THREE.CylinderGeometry(35, 18, 40, 24, 4), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#8a7a60', roughness: 0.95 }), root, [0, -20.5, 0]);
    // the valley far below: lake, forests, mist
    const vg = new THREE.PlaneGeometry(800, 800, 80, 80); vg.rotateX(-Math.PI / 2); const vp = vg.attributes.position; for (let i = 0; i < vp.count; i++) { const x = vp.getX(i), z = vp.getZ(i); vp.setY(i, noise1(x * 0.02, 3) * noise1(z * 0.02, 6) * 30 + noise1((x + z) * 0.05, 2) * 6); } vg.computeVertexNormals();
    mesh(vg, new THREE.MeshStandardMaterial({ color: '#5a8a4a', roughness: 1 }), root, [0, -60, -200]);
    const lk = new THREE.CircleGeometry(60, 40); lk.rotateX(-Math.PI / 2); mesh(lk, new THREE.MeshStandardMaterial({ color: '#3ac8c0', roughness: 0.1, emissive: '#1a6a6a', emissiveIntensity: 0.4 }), root, [20, -48, -170], [0, 0, 0], [1.4, 1, 0.8]);
    for (let i = 0; i < 26; i++) glow(root, [(r() - 0.5) * 400, -40 + r() * 10, -100 - r() * 300], '#ffffff', 40 + r() * 40, 0.45);
    gunung(root, 260, 120, '#c8d4e8', 11); gunung(root, 230, 70, '#8a9ab8', 5);
    // floating islands with waterfalls pouring off them
    const pulau = (x, y, z, s, k) => { const I = group(root, [x, y, z]); I.scale.setScalar(s); const rock = new THREE.ConeGeometry(4, 8, 12, 4); rock.rotateX(Math.PI); const rp = rock.attributes.position; for (let i = 0; i < rp.count; i++) { rp.setX(i, rp.getX(i) * (1 + noise1(i * 0.7, 3) * 0.25)); rp.setZ(i, rp.getZ(i) * (1 + noise1(i * 0.5, 5) * 0.25)); } rock.computeVertexNormals(); mesh(rock, new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#8a7a68' }), I, [0, -4, 0]); mesh(new THREE.CylinderGeometry(4.2, 4, 0.8, 14), M('#7aa850'), I, [0, 0.2, 0]); for (let j = 0; j < 3; j++) pohon(I, (j - 1) * 2, (j % 2 - 0.5) * 2, 1, 'rindang', k * 3 + j, 0.6); airTerjun(I, dyn, 3.5, -10, 1, 1.2, 10, { col: '#ffffff' }); dyn.push((t) => { I.position.y = y + Math.sin(t * 0.3 + k) * 0.8; }); return I; };
    pulau(-40, 10, -90, 1.6, 1); pulau(10, 22, -140, 2, 2); pulau(55, 4, -110, 1.3, 3); pulau(-80, 25, -170, 2.4, 4); pulau(35, 30, -60, 0.8, 5);
    kastil(root, -55, 4, -120, 2.2, { wall: '#e8d8a8', roof: '#c8a040', gold: true, towers: 12, seed: 21, tall: 10 }); mesh(new THREE.CylinderGeometry(22, 8, 30, 12), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#8a7a68' }), root, [-55, -11, -120]); airTerjun(root, dyn, -42, -30, -104, 4, 34, { col: '#ffffff' });
    // the portal: a stone ring with a swirling blue light
    const P = group(root, [26, 0, -38]); P.rotation.y = -0.4; mesh(new THREE.TorusGeometry(5, 1.2, 10, 28), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#7a7a68', roughness: 0.95 }), P, [0, 5.5, 0]); mesh(new THREE.CylinderGeometry(22, 10, 24, 12), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#8a7a68' }), root, [26, -12, -38]);
    const sw = tx('swirlP', 256, 256, (c, w, h) => { const rr = rng(4); for (let i = 0; i < 600; i++) { const a = rr() * TAU, d = rr() * 120; c.strokeStyle = `hsla(${190 + rr() * 30},90%,${55 + rr() * 30}%,0.5)`; c.lineWidth = 2; c.beginPath(); c.arc(128, 128, d, a, a + 0.6); c.stroke(); } }, { clamp: true });
    const disc = mesh(new THREE.CircleGeometry(4.2, 40), new THREE.MeshBasicMaterial({ map: sw, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, color: '#a8e8ff' }), P, [0, 5.5, 0], [0, 0, 0], [1, 1, 1], false); glow(P, [0, 5.5, 0.5], '#6ad8ff', 16, 0.6);
    dyn.push((t) => { disc.rotation.z = -t * 1.2; });
    // the dragon: a scaled body of linked segments, horned head, bat wings; circles over the valley
    const D = group(root); const sc = tx('scales', 128, 128, (c, w, h) => { c.fillStyle = '#8a3a22'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10) for (let x = 0; x < w; x += 12) { c.fillStyle = `rgba(${150 + (x * y) % 60},70,40,0.9)`; c.beginPath(); c.arc(x + (y / 10 % 2) * 6, y, 6, 0, Math.PI); c.fill(); } });
    const dm = new THREE.MeshStandardMaterial({ map: sc, color: '#c8603a', roughness: 0.6 }), dark = M('#5a2214', { roughness: 0.7 }), memb = new THREE.MeshStandardMaterial({ color: '#b8502a', roughness: 0.7, side: THREE.DoubleSide, emissive: '#5a1a08', emissiveIntensity: 0.3 });
    const segs = []; for (let i = 0; i < 16; i++) { const s = mesh(new THREE.SphereGeometry(1, 14, 10), dm, D, [0, 0, 0], [0, 0, 0], [1, 1, 1]); const k = i < 4 ? 0.9 + i * 0.25 : i < 7 ? 1.8 : 1.8 - (i - 6) * 0.17; s.scale.set(k, k * 0.9, 1.4); s.userData.k = k; segs.push(s); if (i > 3 && i < 13) mesh(new THREE.ConeGeometry(0.3, 0.9, 5), dark, s, [0, 0.95, 0]); }
    const head = group(D); mesh(new THREE.SphereGeometry(1, 16, 12), dm, head, [0, 0, 0], [0, 0, 0], [1, 0.85, 1.4]); mesh(new THREE.BoxGeometry(1.2, 0.7, 1.8), dm, head, [0, -0.2, 1.4]); const jaw = mesh(new THREE.BoxGeometry(1.0, 0.3, 1.6), dark, head, [0, -0.65, 1.3]);
    for (const sx of [-1, 1]) { mesh(new THREE.ConeGeometry(0.2, 1.6, 6), M('#e8d8b8'), head, [sx * 0.5, 0.8, -0.6], [-1, 0, sx * 0.3]); mesh(new THREE.SphereGeometry(0.15, 8, 6), E('#ffcf30', 2), head, [sx * 0.55, 0.25, 1.0]); }
    const wing = (sx) => { const w = group(D); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(sx * 3, 3); sh.lineTo(sx * 8, 3.5); sh.lineTo(sx * 12, 1); sh.quadraticCurveTo(sx * 9, -0.5, sx * 8, -2.5); sh.quadraticCurveTo(sx * 6, -1, sx * 5, -3.5); sh.quadraticCurveTo(sx * 3, -1.5, sx * 2, -3.6); sh.quadraticCurveTo(sx * 1, -1.5, 0, -2); sh.lineTo(0, 0); const m = mesh(new THREE.ShapeGeometry(sh), memb, w, [0, 0, 0], [Math.PI / 2, 0, 0]); for (const [a, b] of [[3, 3], [8, 3.5], [12, 1]]) mesh(new THREE.CylinderGeometry(0.1, 0.18, Math.hypot(a, b) * 1, 6), dark, w, [sx * a / 2, 0, -b / 2], [Math.PI / 2, 0, -Math.atan2(sx * a, b) + Math.PI / 2 * 0], [1, 1, 1]); return w; };
    const wL = wing(-1), wR = wing(1);
    const path = (t) => { const a = t * 0.11; return new THREE.Vector3(Math.cos(a) * 42 + 10, 16 + Math.sin(a * 2) * 5, -55 + Math.sin(a) * 22); };
    dyn.push((t) => { for (let i = 0; i < segs.length; i++) segs[i].position.copy(path(t - i * 0.055)); head.position.copy(path(t + 0.06)); head.lookAt(path(t + 0.12)); segs.forEach((s, i) => s.lookAt(path(t - i * 0.055 + 0.03))); const sp = segs[5].position, f = Math.sin(t * 2.4); for (const [w, sx] of [[wL, -1], [wR, 1]]) { w.position.copy(sp); w.quaternion.copy(segs[5].quaternion); w.rotateZ(sx * f * 0.5); } jaw.rotation.x = Math.max(0, Math.sin(t * 0.7)) * 0.3; });
    // a whale of stars drifting through the sky
    const W = group(root, [-30, 40, -90]); const wmat = new THREE.MeshStandardMaterial({ color: '#4a5ac8', emissive: '#3a4ab8', emissiveIntensity: 0.5, roughness: 0.4, transparent: true, opacity: 0.92 });
    mesh(new THREE.SphereGeometry(1, 24, 16), wmat, W, [0, 0, 0], [0, 0, 0], [9, 3.4, 3.6]); mesh(new THREE.ConeGeometry(2.4, 8, 12), wmat, W, [-11, 0.4, 0], [0, 0, Math.PI / 2], [1, 1, 0.4]); for (const sz of [-1, 1]) mesh(new THREE.BoxGeometry(4, 0.3, 1.6), wmat, W, [2, -2, sz * 3], [sz * 0.5, 0, -0.4]); mesh(new THREE.BoxGeometry(1, 0.6, 7), wmat, W, [-15, 0.6, 0]);
    for (let i = 0; i < 40; i++) glow(W, [(r() - 0.5) * 16, (r() - 0.3) * 5, (r() - 0.5) * 6], '#b8e8ff', 0.8 + r(), 0.8);
    dyn.push((t) => { W.position.set(-30 + Math.sin(t * 0.03) * 20, 40 + Math.sin(t * 0.4) * 1.5, -90); W.rotation.z = Math.sin(t * 0.4) * 0.05; });
    // eagles and glowing mushrooms on the clifftop, two horses
    for (let i = 0; i < 4; i++) { const b = group(root); const wm = M(i ? '#5a3a24' : '#c86a2a', { side: THREE.DoubleSide }); mesh(new THREE.CapsuleGeometry(0.25, 0.8, 4, 8), wm, b, [0, 0, 0], [Math.PI / 2, 0, 0]); for (const sx of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(2.4, 0.8), wm, b, [sx * 1.3, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 1], false); w.userData.sx = sx; } dyn.push((t) => { const a = t * 0.15 + i * 1.6; b.position.set(Math.cos(a) * (25 + i * 8), 12 + i * 4, -40 + Math.sin(a) * 15); b.rotation.y = -a; b.children.forEach(w => { if (w.userData.sx) w.rotation.z = w.userData.sx * Math.sin(t * 3 + i) * 0.3; }); }); }
    for (const [x, z, s, c] of [[-6.5, -4, 1.6, '#9a5ae8'], [-8, -1.5, 1, '#c87ae8'], [-5.2, -6, 0.7, '#6ad8e8'], [7.5, 3, 0.9, '#9a5ae8']]) jamur(root, x, z, s, c, { glow: true, glowCol: '#c8a0ff', y: g(x, z) });
    const horse = (x, z, yaw, col) => { const h = rusa(root, x, z, yaw, 1.35, { col, antler: false }); return h; }; horse(5.5, -3.5, -0.4, '#f0ece4'); horse(6.8, -2.2, -0.6, '#6a4a30');
    for (let i = 0; i < 8; i++) { const a = r() * TAU, d = 9 + r() * 6; pohon(root, Math.cos(a) * d, Math.sin(a) * d * 0.7 + 4, 1.2 + r() * 0.4, i % 2 ? 'pinus' : 'cemara', i + 90); }
    fill(16, 5, 11, (x, z, i) => semak(root, x, z, 0.8 + r() * 0.6, { seed: i + 3, bunga: i % 3 ? null : 'kecil', warna: ['#f2d14a', '#ffffff'] }).position.y = g(x, z));
    grass(8000, 10, null, 0.2);
    kunang(root, dyn, 50, 26, -38, 7, 10, '#a8e8ff', { min: 0.5, y0: 1, size: 0.25 });
  }
  bulbsOut(root, B);
  return { CURB: -1e9, ROADW: 0, cat: null, bounds: 0, groundAt, update(t) { dyn.forEach(f => f(t)); } };
}
