// rumah.js — homes and charming buildings for motion-3D aan
// One facade builder makes every house: plaster, stone, brick or half-timber walls with stains, tiled gable or hip
// roofs, framed windows with curtains and shutters, balconies with flower boxes, awnings, shopfronts with a lit
// interior, outdoor stairs, vines climbing the walls, chimneys. With it: a white ivy cottage by a stream, a stone and
// timber tower house, a fairy house in a tree stump, a modern house with a gate, a corner café with an outside stair,
// a courtyard of coloured houses, a bookshop under a tree, a flower-covered seaside café, a stone alley down to the
// sea and a house on stilts over the water. The actors stand around the origin, facing the buildings behind them.
import { THREE, M, mesh, group, rng, noise1 } from './core.js';
import { pohon, semak, rumput, petakBunga, bunga, lawn, hills, gunung, air, jalanBatu, bangku, kupu, stoneTex, lawnTex } from './alam.js';
import { roti, croissant } from './makanan.js';

const TAU = Math.PI * 2;
const flat = (w) => (w && Array.isArray(w[0]) ? w.flat() : w);
const TX = new Map();
function tx(key, w, h, draw, o = {}) {
  if (TX.has(key)) return TX.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 4; TX.set(key, t); return t;
}
const rep = (t, x, y) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(x, y); return c; };
const glowT = () => tx('glowR', 64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }, { clamp: true });
function glow(root, p, col, s, op = 0.6) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT(), color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(...p); sp.scale.setScalar(s); root.add(sp); return sp; }

// ---------- wall, roof and ground textures (each a little weathered) ----------
const plester = (col) => tx('pl:' + col, 256, 256, (g, w, h) => {
  g.fillStyle = col; g.fillRect(0, 0, w, h); const r = rng(col.length * 7);
  for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, rr = 10 + r() * 40, c = g.createRadialGradient(x, y, 0, x, y, rr); c.addColorStop(0, `rgba(${r() < 0.5 ? '90,80,70' : '255,255,250'},${0.04 + r() * 0.05})`); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 6; i++) { const x = r() * w; const c = g.createLinearGradient(0, h * 0.6, 0, h); c.addColorStop(0, 'rgba(80,70,60,0)'); c.addColorStop(1, 'rgba(80,70,60,0.12)'); g.fillStyle = c; g.fillRect(x, h * 0.6, 3 + r() * 6, h * 0.4); }   // rain streaks
});
const batuT = (col) => tx('bt:' + col, 256, 256, (g, w, h) => {
  g.fillStyle = '#8a8478'; g.fillRect(0, 0, w, h); const r = rng(5); const base = new THREE.Color(col);
  for (let y = 0; y < h; y += 22) { let x = -r() * 30; while (x < w) { const sw = 24 + r() * 34, c = base.clone().offsetHSL(0, 0, (r() - 0.5) * 0.12); g.fillStyle = '#' + c.getHexString(); g.beginPath(); g.roundRect(x + 2, y + 2, sw - 3, 19, 5); g.fill(); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 3, y + 3, sw - 6, 4); x += sw; } }
});
const bataT = () => tx('bata', 256, 256, (g, w, h) => { g.fillStyle = '#d8cfc0'; g.fillRect(0, 0, w, h); const r = rng(8); for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * -16; x < w; x += 32) { g.fillStyle = `hsl(${18 + r() * 14},${35 + r() * 15}%,${45 + r() * 14}%)`; g.fillRect(x + 1, y + 1, 30, 14); } });
const gentengT = (col) => tx('gt:' + col, 256, 256, (g, w, h) => {
  const base = new THREE.Color(col); g.fillStyle = '#' + base.clone().multiplyScalar(0.6).getHexString(); g.fillRect(0, 0, w, h); const r = rng(3);
  for (let y = h; y > -20; y -= 18) for (let x = ((y / 18) % 2) * 12; x < w + 24; x += 24) { const c = base.clone().offsetHSL(0, 0, (r() - 0.5) * 0.1); const gr = g.createLinearGradient(x - 12, 0, x + 12, 0); gr.addColorStop(0, '#' + c.clone().multiplyScalar(0.75).getHexString()); gr.addColorStop(0.5, '#' + c.getHexString()); gr.addColorStop(1, '#' + c.clone().multiplyScalar(0.7).getHexString()); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 11.5, 14, 0, Math.PI, 0); g.lineTo(x + 11.5, y + 4); g.lineTo(x - 11.5, y + 4); g.fill(); }
});
const kayuT = (col) => tx('ky:' + col, 128, 256, (g, w, h) => { const b = new THREE.Color(col); g.fillStyle = col; g.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 60; i++) { g.strokeStyle = '#' + b.clone().offsetHSL(0, 0, (r() - 0.5) * 0.15).getHexString(); g.lineWidth = 1 + r() * 2; g.beginPath(); const x = r() * w; g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 10, h / 3, x + (r() - 0.5) * 10, h * 2 / 3, x + (r() - 0.5) * 8, h); g.stroke(); } for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, 0, 2, h); } });
const pavingT = (col = '#cfc8bc') => tx('pv:' + col, 256, 256, (g, w, h) => { g.fillStyle = '#8a8478'; g.fillRect(0, 0, w, h); const r = rng(2), b = new THREE.Color(col); for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * -24; x < w; x += 48) { g.fillStyle = '#' + b.clone().offsetHSL(0, 0, (r() - 0.5) * 0.1).getHexString(); g.fillRect(x + 1.5, y + 1.5, 45, 29); } });
const flagT = () => tx('flag', 256, 256, (g, w, h) => { g.fillStyle = '#7a7468'; g.fillRect(0, 0, w, h); const r = rng(11); for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h; g.fillStyle = `hsl(35,${6 + r() * 8}%,${62 + r() * 16}%)`; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + r() * 0.4, d = 18 + r() * 18; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); } });

// what is seen through a window: a warm room, shelves, a lamp, or books / jars for a shop
const kamarT = (kind) => tx('room:' + kind, 128, 128, (g, w, h) => {
  const r = rng(kind.length + 3); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, kind === 'gelap' ? '#2a3444' : '#f2d8a8'); gr.addColorStop(1, kind === 'gelap' ? '#1a2230' : '#b8845a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (kind === 'buku' || kind === 'toko') for (let y = 20; y < h; y += 22) { g.fillStyle = '#6a4428'; g.fillRect(0, y + 16, w, 4); for (let x = 2; x < w - 4; ) { const bw = 3 + r() * 6; g.fillStyle = kind === 'buku' ? `hsl(${r() * 360},${40 + r() * 30}%,${35 + r() * 30}%)` : ['#e8d8b8', '#b8d8e8', '#f2c94c', '#c86a4a', '#ffffff'][Math.floor(r() * 5)]; if (kind === 'buku') g.fillRect(x, y + 2 + r() * 4, bw, 14); else { g.beginPath(); g.roundRect(x, y + 4, bw + 3, 12, 2); g.fill(); } x += bw + (kind === 'buku' ? 1 : 4); } }
  else if (kind !== 'gelap') { g.fillStyle = 'rgba(255,240,200,0.9)'; g.beginPath(); g.arc(w * 0.6, 22, 10, 0, TAU); g.fill(); g.fillStyle = '#8a5a3a'; g.fillRect(10, 80, 50, 30); g.fillStyle = '#5a3a28'; g.fillRect(70, 50, 30, 60); }
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(40, 0); g.lineTo(0, 60); g.fill();
});

// ---------- small props ----------
export function pot(root, x, y, z, s = 1, col = '#b8603a', fl = null, seed = 1) {
  const g = group(root, [x, y, z]); g.scale.setScalar(s);
  mesh(new THREE.LatheGeometry([[0.01, 0], [0.16, 0], [0.2, 0.3], [0.23, 0.32], [0.23, 0.36]].map(([a, b]) => new THREE.Vector2(a, b)), 14), M(col, { roughness: 0.85 }), g);
  semak(g, 0, 0, 0.42, { seed, bunga: fl ? 'kecil' : null, warna: fl || undefined, dense: 1.3 }).position.y = 0.3;
  return g;
}
function sepeda(root, x, z, yaw, col = '#2a3a4a') {
  const g = group(root, [x, 0, z]); g.rotation.y = yaw; const m = M(col, { metalness: 0.5, roughness: 0.4 }), tyre = M('#1a1a1a', { roughness: 0.8 });
  for (const sx of [-0.52, 0.52]) { mesh(new THREE.TorusGeometry(0.33, 0.025, 6, 28), tyre, g, [sx, 0.35, 0]); for (let k = 0; k < 8; k++) mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.64, 3), M('#aaa'), g, [sx, 0.35, 0], [0, 0, k / 8 * Math.PI]); }
  const bar = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); const c = mesh(new THREE.CylinderGeometry(0.018, 0.018, d.length(), 6), m, g); c.position.copy(A.clone().add(B).multiplyScalar(0.5)); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  bar([-0.52, 0.35, 0], [-0.05, 0.38, 0]); bar([-0.05, 0.38, 0], [0.38, 0.75, 0]); bar([-0.52, 0.35, 0], [-0.15, 0.78, 0]); bar([-0.05, 0.38, 0], [-0.15, 0.78, 0]); bar([-0.15, 0.78, 0], [0.38, 0.75, 0]); bar([0.52, 0.35, 0], [0.38, 0.75, 0]); bar([0.38, 0.75, 0], [0.34, 0.9, 0]);
  mesh(new THREE.BoxGeometry(0.22, 0.04, 0.1), M('#3a2a20'), g, [-0.17, 0.82, 0]); mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), m, g, [0.34, 0.92, 0], [Math.PI / 2, 0, 0]);
  mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.16, 12, 1, true), M('#b8905a', { side: THREE.DoubleSide, roughness: 0.9 }), g, [0.5, 0.86, 0]);
  return g;
}
function papanKapur(root, x, z, yaw, lines) {
  const g = group(root, [x, 0, z]); g.rotation.y = yaw; const t = tx('chalk:' + lines.join('|'), 128, 192, (c, w, h) => { c.fillStyle = '#23302a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f0e4'; c.textAlign = 'center'; c.font = 'bold 20px serif'; c.fillText(lines[0], w / 2, 34); c.font = '14px serif'; lines.slice(1).forEach((l, i) => c.fillText(l, w / 2, 66 + i * 24)); c.strokeStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.moveTo(20, 44); c.lineTo(w - 20, 44); c.stroke(); });
  const wood = M('#7a5434'); for (const s of [-1, 1]) { const p = group(g, [0, 0, 0]); p.rotation.x = s * 0.18; mesh(new THREE.BoxGeometry(0.6, 0.9, 0.03), wood, p, [0, 0.45, s * 0.03]); mesh(new THREE.PlaneGeometry(0.52, 0.8), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), p, [0, 0.47, s * 0.05], [0, s > 0 ? 0 : Math.PI, 0], [1, 1, 1], false); }
  return g;
}
function cangkirTeh(root, p) { const g = group(root, p); mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.07, 14), M('#5a6a5a', { roughness: 0.5 }), g, [0, 0.035, 0]); mesh(new THREE.CircleGeometry(0.036, 14), M('#7a9a3a', { roughness: 0.2 }), g, [0, 0.066, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], false); return g; }
function kucing(root, x, y, z, yaw, col = '#e8a060') {
  const g = group(root, [x, y, z]); g.rotation.y = yaw; const f = M(col, { roughness: 0.9 }), w = M('#f8f4ec', { roughness: 0.9 });
  mesh(new THREE.SphereGeometry(0.12, 12, 10), w, g, [0, 0.13, 0], [0, 0, 0], [0.9, 1.1, 1.2]); mesh(new THREE.SphereGeometry(0.085, 12, 10), w, g, [0, 0.3, 0.06]); mesh(new THREE.SphereGeometry(0.06, 10, 8), f, g, [0, 0.33, 0.04]);
  for (const s of [-1, 1]) { mesh(new THREE.ConeGeometry(0.03, 0.07, 6), f, g, [s * 0.045, 0.39, 0.05]); mesh(new THREE.SphereGeometry(0.01, 6, 4), M('#1a2a1a'), g, [s * 0.03, 0.31, 0.135]); }
  mesh(new THREE.CapsuleGeometry(0.02, 0.22, 3, 6), f, g, [0, 0.12, -0.16], [-1.2, 0, 0]); return g;
}
function mejaKafe(root, x, z, col = '#f2d14a', chairs = 2, seed = 1) {
  const g = group(root, [x, 0, z]); mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 20), M(col, { roughness: 0.5 }), g, [0, 0.74, 0]); mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), M('#5a5a5a', { metalness: 0.6 }), g, [0, 0.37, 0]); mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.02, 14), M('#5a5a5a'), g, [0, 0.01, 0]);
  mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.08, 12), M('#ffffff'), g, [0.1, 0.8, 0.05]); mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 10), M('#f0f0f0', { transparent: true, opacity: 0.6 }), g, [-0.12, 0.81, -0.05]);
  for (let i = 0; i < chairs; i++) { const a = i / chairs * TAU + seed, c = group(g, [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62]); c.rotation.y = -a - Math.PI / 2; const cm = M(col, { roughness: 0.6 }); mesh(new THREE.BoxGeometry(0.4, 0.03, 0.4), cm, c, [0, 0.45, 0]); for (let k = 0; k < 5; k++) mesh(new THREE.BoxGeometry(0.04, 0.4, 0.02), cm, c, [-0.16 + k * 0.08, 0.68, -0.19]); for (const [a2, b2] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 5), M('#555'), c, [a2, 0.22, b2]); }
  return g;
}
function payung(root, x, z, col = '#f4f0e8') { const g = group(root, [x, 0, z]); mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), M('#8a6a4a'), g, [0, 1.2, 0]); const c = new THREE.ConeGeometry(1.4, 0.5, 12, 1, true); mesh(c, M(col, { side: THREE.DoubleSide, roughness: 0.9 }), g, [0, 2.35, 0]); for (let i = 0; i < 12; i++) mesh(new THREE.CircleGeometry(0.18, 6, Math.PI, Math.PI), M(col, { side: THREE.DoubleSide }), g, [Math.cos(i / 12 * TAU) * 1.38, 2.1, Math.sin(i / 12 * TAU) * 1.38], [0, -i / 12 * TAU + Math.PI / 2, 0]); return g; }
function lampuDinding(root, p, lit) { const g = group(root, p); mesh(new THREE.BoxGeometry(0.04, 0.04, 0.3), M('#1a1a1a'), g, [0, 0, 0.15]); mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.2, 6), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffc060', emissiveIntensity: lit ? 2 : 0.3 }), g, [0, -0.08, 0.3]); mesh(new THREE.ConeGeometry(0.12, 0.1, 6), M('#1a1a1a'), g, [0, 0.06, 0.3]); if (lit) glow(g, [0, -0.08, 0.32], '#ffc060', 1.4, 0.7); return g; }
function tiangListrik(root, x, z, h = 9) { const g = group(root, [x, 0, z]); mesh(new THREE.CylinderGeometry(0.12, 0.16, h, 10), M('#b8b4ac', { roughness: 0.8 }), g, [0, h / 2, 0]); mesh(new THREE.BoxGeometry(1.6, 0.1, 0.1), M('#4a4a4a'), g, [0, h - 0.6, 0]); for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 6), M('#e8e8e8'), g, [s * 0.6, h - 0.5, 0]); return g; }
function kabel(root, a, b, sag = 1) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2), new THREE.Vector3(...b)]); mesh(new THREE.TubeGeometry(c, 16, 0.012, 4), M('#1a1a1a'), root, [0, 0, 0], [0, 0, 0], [1, 1, 1], false); }

// vines: leafy masses climbing up and hanging down a wall (local x along the wall, wall face at z = 0)
function rambat(g, x0, x1, y0, y1, n, seed, o = {}) {
  const r = rng(seed); for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + Math.pow(r(), o.top ? 0.4 : 1) * (y1 - y0); const s = semak(g, x, 0.12, 0.35 + r() * 0.35, { seed: seed * 7 + i, bunga: o.bunga && r() < 0.6 ? 'kecil' : null, warna: o.warna, dense: 1.2 }); s.position.y = y; s.scale.z *= 0.45; }
}
// thatch: dried grass in long strands; glass curtain wall: tinted panes with sky streaks and slim black mullions
const jeramiT = () => tx('jerami', 128, 128, (c, w, h) => { c.fillStyle = '#a8864e'; c.fillRect(0, 0, w, h); const rr = rng(9); for (let i = 0; i < 900; i++) { const x = rr() * w, y = rr() * h; c.strokeStyle = `rgba(${rr() < 0.5 ? '60,40,20' : '220,190,130'},${0.3 + rr() * 0.4})`; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rr() - 0.5) * 2, y + 6 + rr() * 8); c.stroke(); } for (let y = 0; y < h; y += 32) { c.fillStyle = 'rgba(50,32,14,.35)'; c.fillRect(0, y + 28, w, 4); } });
const kacaT = () => tx('kaca', 256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2e4a60'); g.addColorStop(0.5, '#6a90aa'); g.addColorStop(1, '#3a5a72'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = -2; i < 6; i++) { c.beginPath(); c.moveTo(i * 64, h); c.lineTo(i * 64 + 40, h); c.lineTo(i * 64 + 140, 0); c.lineTo(i * 64 + 100, 0); c.fill(); } c.fillStyle = '#1c2226'; for (let k = 0; k <= 4; k++) { c.fillRect(k * 64 - 3, 0, 6, h); c.fillRect(0, k * 64 - 3, w, 6); } });
function fasadT(o) { return o.dinding === 'kaca' ? kacaT() : o.dinding === 'batu' ? batuT(o.col || '#c8c0b0') : o.dinding === 'bata' ? bataT() : plester(o.col || '#f2ece0'); }

// ---------- the facade builder: a house with its front at local z = +d/2 ----------
export function bangunan(root, x, z, yaw, o = {}) {
  const g = group(root, [x, o.y || 0, z]); g.rotation.y = yaw; const r = rng(o.seed || 1);
  const W = o.w || 6, D = o.d || 6, F = o.lantai || 2, FH = o.fh || 3, H = F * FH, lit = !!o.lit;
  const wallM = o.dinding === 'kaca' ? new THREE.MeshStandardMaterial({ map: rep(fasadT(o), W / 4, H / 4), roughness: 0.15, metalness: 0.1, color: lit ? '#3e5068' : '#ffffff', envMapIntensity: lit ? 0.2 : 1, emissive: lit ? '#ffb070' : '#000000', emissiveMap: lit ? rep(kamarT('kamar'), W / 2, H / 2) : null, emissiveIntensity: lit ? 0.2 : 0 }) : new THREE.MeshStandardMaterial({ map: rep(fasadT(o), W / 4, H / 4), roughness: 0.92 });
  mesh(new THREE.BoxGeometry(W, H, D), wallM, g, [0, H / 2, 0]);
  if (o.alas) mesh(new THREE.BoxGeometry(W + 0.08, Math.min(FH, o.alas), D + 0.08), new THREE.MeshStandardMaterial({ map: rep(batuT('#b8b0a0'), W / 3, 1), roughness: 0.95 }), g, [0, Math.min(FH, o.alas) / 2, 0]);
  const trim = M(o.trim || '#ffffff', { roughness: 0.6 });
  for (let f = 1; f < F; f++) mesh(new THREE.BoxGeometry(W + 0.12, 0.14, D + 0.12), trim, g, [0, f * FH, 0]);
  if (o.timber) {   // half-timbering on the upper floors
    const tm = M(o.timber, { roughness: 0.8 }); for (let f = o.alas ? 1 : 0; f < F; f++) { for (let k = 0; k <= Math.round(W / 1.2); k++) mesh(new THREE.BoxGeometry(0.14, FH, 0.06), tm, g, [-W / 2 + k * W / Math.round(W / 1.2), f * FH + FH / 2, D / 2 + 0.03]); for (let k = 0; k < Math.round(W / 1.2); k += 2) { const xx = -W / 2 + (k + 0.5) * W / Math.round(W / 1.2); mesh(new THREE.BoxGeometry(0.12, FH * 1.1, 0.05), tm, g, [xx, f * FH + FH / 2, D / 2 + 0.035], [0, 0, 0.55 * (k % 4 ? 1 : -1)]); } mesh(new THREE.BoxGeometry(W, 0.16, 0.07), tm, g, [0, f * FH + 0.08, D / 2 + 0.035]); }
  }
  // roof
  const roofC = o.atapCol || '#b85a3a', RT = o.atap || 'pelana', oh = 0.45;
  const roofM = new THREE.MeshStandardMaterial({ map: o.jerami ? rep(jeramiT(), W / 1.6, 3) : rep(gentengT(roofC), W / 2.2, 2.2), roughness: o.jerami ? 1 : 0.75, side: THREE.DoubleSide }), rt = o.jerami ? 0.4 : 0.12;
  if (RT === 'pelana') {   // gable: ridge along x
    const rh = o.atapH || D * 0.42, sl = Math.hypot(D / 2 + oh, rh);
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(W + oh * 2, rt, sl), roofM, g, [0, H + rh / 2, s * (D / 4 + oh / 2)], [s * Math.atan2(rh, D / 2 + oh), 0, 0]); if (o.salju) mesh(new THREE.BoxGeometry(W + oh * 2 + 0.06, 0.16, sl * 0.97), M('#f6f9fd', { roughness: 0.9 }), g, [0, H + rh / 2 + rt / 2 + 0.1, s * (D / 4 + oh / 2)], [s * Math.atan2(rh, D / 2 + oh), 0, 0]); }
    const tri = new THREE.Shape(); tri.moveTo(-D / 2, 0); tri.lineTo(D / 2, 0); tri.lineTo(0, rh); tri.lineTo(-D / 2, 0); for (const s of [-1, 1]) mesh(new THREE.ShapeGeometry(tri), new THREE.MeshStandardMaterial({ map: rep(fasadT(o), D / 4, rh / 4), side: THREE.DoubleSide }), g, [s * W / 2, H, 0], [0, s * Math.PI / 2, 0]);
  } else if (RT === 'gable-depan') {   // gable facing the street: ridge along z, triangle on the facade
    const rh = o.atapH || W * 0.55, sl = Math.hypot(W / 2 + oh, rh);
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(sl, rt, D + oh * 2), roofM, g, [s * (W / 4 + oh / 2), H + rh / 2, 0], [0, 0, -s * Math.atan2(rh, W / 2 + oh)]); if (o.salju) mesh(new THREE.BoxGeometry(sl * 0.97, 0.16, D + oh * 2 + 0.06), M('#f6f9fd', { roughness: 0.9 }), g, [s * (W / 4 + oh / 2), H + rh / 2 + rt / 2 + 0.1, 0], [0, 0, -s * Math.atan2(rh, W / 2 + oh)]); }
    const tri = new THREE.Shape(); tri.moveTo(-W / 2, 0); tri.lineTo(W / 2, 0); tri.lineTo(0, rh); tri.lineTo(-W / 2, 0); for (const s of [-1, 1]) mesh(new THREE.ShapeGeometry(tri), new THREE.MeshStandardMaterial({ map: rep(fasadT(o), W / 4, rh / 4), side: THREE.DoubleSide }), g, [0, H, s * D / 2], [0, s > 0 ? 0 : Math.PI, 0]);
    if (o.jendelaBulat) { mesh(new THREE.TorusGeometry(0.35, 0.07, 8, 20), trim, g, [0, H + rh * 0.4, D / 2 + 0.05]); mesh(new THREE.CircleGeometry(0.33, 20), new THREE.MeshStandardMaterial({ map: kamarT('gelap'), roughness: 0.1 }), g, [0, H + rh * 0.4, D / 2 + 0.03], [0, 0, 0], [1, 1, 1], false); }
  } else if (RT === 'limas') { const c = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1); c.rotateY(Math.PI / 4); mesh(c, roofM, g, [0, H + (o.atapH || 1.6) / 2, 0], [0, 0, 0], [(W + oh * 2) * 0.71, o.atapH || 1.6, (D + oh * 2) * 0.71]); }
  else if (RT === 'runcing') { const c = new THREE.ConeGeometry(Math.max(W, D) * 0.62, o.atapH || 5, 4); c.rotateY(Math.PI / 4); mesh(c, roofM, g, [0, H + (o.atapH || 5) / 2, 0]); }
  else { mesh(new THREE.BoxGeometry(W + 0.2, 0.3, D + 0.2), trim, g, [0, H + 0.15, 0]); if (o.salju) mesh(new THREE.BoxGeometry(W, 0.18, D), M('#f6f9fd', { roughness: 0.9 }), g, [0, H + 0.39, 0]); }
  if (o.salju && (RT === 'limas' || RT === 'runcing')) { const ah = o.atapH || (RT === 'runcing' ? 5 : 1.6), c = new THREE.ConeGeometry(1, 1, 4); c.rotateY(Math.PI / 4); const k = 0.45, base = RT === 'runcing' ? Math.max(W, D) * 0.62 : (W + oh * 2) * 0.71; mesh(c, M('#f6f9fd', { roughness: 0.9 }), g, [0, H + ah * (1 - k / 2) + 0.06, 0], [0, 0, 0], [base * k * 1.04, ah * k, (RT === 'runcing' ? base : (D + oh * 2) * 0.71) * k * 1.04]); }
  if (o.cerobong) mesh(new THREE.BoxGeometry(0.6, 2.2, 0.6), new THREE.MeshStandardMaterial({ map: bataT() }), g, [W * 0.28, H + 1.2, -D * 0.15]);
  // windows: frame, glass showing a room, curtains, sill, optional shutters and a flower box
  const glassFor = (k) => new THREE.MeshStandardMaterial({ map: kamarT(k), emissive: lit ? '#ffffff' : '#000', emissiveMap: lit ? kamarT(k) : null, emissiveIntensity: lit ? 0.9 : 0, roughness: 0.08, metalness: 0.1 });
  const frameM = M(o.kusen || '#6a4428', { roughness: 0.6 });
  const jendela = (wx, wy, ww = 1, wh = 1.3, kind = 'kamar') => {
    mesh(new THREE.PlaneGeometry(ww, wh), glassFor(kind), g, [wx, wy, D / 2 + 0.02], [0, 0, 0], [1, 1, 1], false);
    for (const [px, py, sw, sh] of [[0, wh / 2, ww + 0.12, 0.08], [0, -wh / 2, ww + 0.2, 0.1], [-ww / 2, 0, 0.08, wh], [ww / 2, 0, 0.08, wh], [0, 0, 0.05, wh], [0, wh * 0.15, ww, 0.04]]) mesh(new THREE.BoxGeometry(sw, sh, 0.08), frameM, g, [wx + px, wy + py, D / 2 + 0.05]);
    if (o.tirai !== false) for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(ww * 0.26, wh * 0.9), new THREE.MeshStandardMaterial({ color: o.tirai || '#f8f0e4', transparent: true, opacity: 0.85, side: THREE.DoubleSide, emissive: lit ? '#ffd8a0' : '#000', emissiveIntensity: lit ? 0.4 : 0 }), g, [wx + s * ww * 0.36, wy, D / 2 + 0.03], [0, 0, 0], [1, 1, 1], false);
    if (o.jendelaDaun) for (const s of [-1, 1]) { const sh = group(g, [wx + s * (ww / 2 + 0.05), wy, D / 2 + 0.06]); sh.rotation.y = s * -0.35; mesh(new THREE.BoxGeometry(ww * 0.5, wh + 0.05, 0.04), new THREE.MeshStandardMaterial({ map: rep(kayuT(o.jendelaDaun), 1, 1), roughness: 0.6 }), sh, [s * ww * 0.25, 0, 0]); }
    if (o.potJendela && r() < o.potJendela) { const b = group(g, [wx, wy - wh / 2 - 0.1, D / 2 + 0.22]); mesh(new THREE.BoxGeometry(ww + 0.1, 0.22, 0.3), M(o.potCol || '#a85a3a'), b); bunga(b, { n: 36, at: (rr) => [(rr() - 0.5) * ww, 0.14 + rr() * 0.12, (rr() - 0.5) * 0.2], jenis: 'kecil', warna: flat(o.bungaJendela) || ['#ff8ab8', '#ffffff', '#ff5a6a'], stem: false, seed: Math.round(wx * 7 + wy) }); semak(b, 0, 0, 0.3, { seed: Math.round(wx * 3 + wy) }).position.y = 0.1; }
  };
  const nW = o.jendela || Math.max(1, Math.floor(W / 2.2));
  for (let f = 0; f < F; f++) for (let k = 0; k < nW; k++) { const wx = -W / 2 + (k + 0.5) * W / nW, wy = f * FH + FH * 0.55; if (f === 0 && o.toko) continue; if (f === 0 && Math.abs(wx - (o.pintuX ?? -W / 2 + W / nW / 2)) < 0.8) continue; jendela(wx, wy, o.jw || 1, o.jh || 1.3, o.isiJendela || 'kamar'); }
  // door
  const px = o.pintuX ?? (o.toko ? W / 2 - 0.9 : -W / 2 + W / nW / 2), pc = o.pintu || '#6a4428';
  mesh(new THREE.BoxGeometry(1.0, 2.1, 0.08), new THREE.MeshStandardMaterial({ map: rep(kayuT(pc), 1, 1), roughness: 0.6 }), g, [px, 1.05 + (o.lantaiDasar || 0), D / 2 + 0.04]);
  mesh(new THREE.PlaneGeometry(0.5, 0.7), glassFor('kamar'), g, [px, 1.5 + (o.lantaiDasar || 0), D / 2 + 0.09], [0, 0, 0], [1, 1, 1], false);
  mesh(new THREE.SphereGeometry(0.035, 8, 6), M('#d8b060', { metalness: 0.8 }), g, [px + 0.38, 1.0 + (o.lantaiDasar || 0), D / 2 + 0.1]);
  for (const [a, b, c2] of [[0, 2.15, 1.2], [-0.55, 1.05, 0.1], [0.55, 1.05, 0.1]]) mesh(new THREE.BoxGeometry(c2, a === 0 ? 0.1 : 2.2, 0.1), trim, g, [px + a, b + (o.lantaiDasar || 0), D / 2 + 0.05]);
  lampuDinding(g, [px + 0.85, 2.3 + (o.lantaiDasar || 0), D / 2], lit);
  // shopfront: big glass with shelves behind, a sign above, an awning
  if (o.toko) {
    const tw = W - 2.2, tx0 = -W / 2 + tw / 2 + 0.3; mesh(new THREE.PlaneGeometry(tw, 2), new THREE.MeshStandardMaterial({ map: rep(kamarT(o.toko), tw / 1.4, 1.4), emissive: '#ffffff', emissiveMap: rep(kamarT(o.toko), tw / 1.4, 1.4), emissiveIntensity: lit ? 0.9 : 0.35, roughness: 0.05, metalness: 0.15 }), g, [tx0, 1.4, D / 2 + 0.02], [0, 0, 0], [1, 1, 1], false);
    const fc = M(o.tokoCol || '#3a6a4a', { roughness: 0.5 }); for (let k = 0; k <= 3; k++) mesh(new THREE.BoxGeometry(0.1, 2.2, 0.12), fc, g, [tx0 - tw / 2 + k * tw / 3, 1.4, D / 2 + 0.06]); mesh(new THREE.BoxGeometry(tw + 0.2, 0.12, 0.12), fc, g, [tx0, 2.45, D / 2 + 0.06]); mesh(new THREE.BoxGeometry(tw + 0.2, 0.4, 0.14), fc, g, [tx0, 0.2, D / 2 + 0.07]);
    if (o.papan) { const st = tx('sign:' + o.papan + o.tokoCol, 512, 96, (c, w, h) => { c.fillStyle = o.papanBg || '#f4ecd8'; c.fillRect(0, 0, w, h); c.fillStyle = o.tokoCol || '#3a6a4a'; c.font = 'bold 54px Georgia, serif'; c.textAlign = 'center'; c.fillText(o.papan, w / 2, 68); }, { clamp: true }); mesh(new THREE.PlaneGeometry(W - 0.6, 0.6), new THREE.MeshStandardMaterial({ map: st, emissive: lit ? '#ffffff' : '#000', emissiveMap: lit ? st : null, emissiveIntensity: 0.5 }), g, [0, 2.9, D / 2 + 0.06], [0, 0, 0], [1, 1, 1], false); }
    if (o.lit) glow(g, [tx0, 1.4, D / 2 + 0.6], '#ffc070', 5, 0.35);
  }
  if (o.kanopi) {   // a sloped cloth awning, striped or plain, scalloped edge
    const kc = o.kanopi, aw = (o.toko ? W - 0.4 : 2.4), stripe = tx('awn:' + kc.join(), 128, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = kc[i % kc.length]; c.fillRect(i * 16, 0, 16, h); } });
    const am = new THREE.MeshStandardMaterial({ map: rep(stripe, aw / 1.6, 1), side: THREE.DoubleSide, roughness: 0.85 });
    mesh(new THREE.PlaneGeometry(aw, 1.4), am, g, [o.toko ? 0 : px, 2.95, D / 2 + 0.6], [-1.0, 0, 0]);
    for (let i = 0; i < Math.round(aw / 0.4); i++) mesh(new THREE.CircleGeometry(0.2, 8, Math.PI, Math.PI), M(kc[i % kc.length], { side: THREE.DoubleSide }), g, [(o.toko ? 0 : px) - aw / 2 + 0.2 + i * 0.4, 2.37, D / 2 + 1.17]);
  }
  if (o.atapKecil) { const c = new THREE.BoxGeometry(1.8, 0.08, 1); mesh(c, new THREE.MeshStandardMaterial({ map: rep(gentengT(o.atapCol || '#b85a3a'), 1, 0.6) }), g, [px, 2.55 + (o.lantaiDasar || 0), D / 2 + 0.45], [0.35, 0, 0]); for (const s of [-0.8, 0.8]) mesh(new THREE.BoxGeometry(0.06, 0.06, 0.6), frameM, g, [px + s, 2.35 + (o.lantaiDasar || 0), D / 2 + 0.3], [-0.6, 0, 0]); }
  // balconies
  for (const f of o.balkon || []) {
    const by = f * FH, bw = o.balkonW || W * 0.6, bx = o.balkonX || 0, bz = D / 2 + 0.55;
    mesh(new THREE.BoxGeometry(bw, 0.14, 1.1), new THREE.MeshStandardMaterial({ map: rep(o.balkonKayu ? kayuT('#8a5a34') : plester('#f0ece4'), bw / 2, 0.5) }), g, [bx, by, bz]);
    const rail = M(o.pagarBalkon || '#2a2a2a', { metalness: o.balkonKayu ? 0 : 0.5, roughness: 0.5 });
    mesh(new THREE.BoxGeometry(bw, 0.05, 0.05), rail, g, [bx, by + 0.95, bz + 0.52]); for (let k = 0; k <= bw / 0.14; k++) mesh(new THREE.BoxGeometry(0.025, 0.9, 0.025), rail, g, [bx - bw / 2 + k * 0.14, by + 0.5, bz + 0.52]);
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(0.05, 0.05, 1.05), rail, g, [bx + s * bw / 2, by + 0.95, bz]); }
    if (o.bungaBalkon) { const b = group(g, [bx, by + 0.95, bz + 0.55]); mesh(new THREE.BoxGeometry(bw * 0.9, 0.2, 0.25), M('#a85a3a'), b); bunga(b, { n: Math.round(bw * 30), at: (rr) => [(rr() - 0.5) * bw * 0.9, 0.14 + rr() * 0.18, (rr() - 0.5) * 0.25], jenis: 'kecil', warna: flat(o.bungaBalkon), stem: false, seed: f + 3 }); for (let k = 0; k < Math.round(bw / 0.8); k++) semak(b, -bw / 2 + 0.4 + k * 0.8, 0, 0.32, { seed: k + f * 5 }).position.y = 0.1; }
    for (let k = 0; k < 3; k++) pot(g, bx - bw / 2 + 0.4 + k * 0.5, by + 0.07, bz - 0.2, 0.7, '#b8603a', k % 2 ? ['#ff8ab8', '#ffffff'] : null, k + f);
    mesh(new THREE.BoxGeometry(1.1, 2.1, 0.06), glassFor('kamar'), g, [bx, by + 1.1, D / 2 + 0.02]);
  }
  // an outside stair along the facade up to a first-floor door
  if (o.tangga) {
    const side = o.tangga, n = Math.round(FH / 0.2), sm = new THREE.MeshStandardMaterial({ map: rep(o.tanggaBatu ? batuT('#e8e4dc') : plester('#ece8e0'), 0.5, 0.2), roughness: 0.85 }), rail = M(o.pagarTangga || '#2a2a2a', { metalness: 0.5 });
    for (let k = 0; k < n; k++) { const sx = side * (W / 2 - 0.4 - k * (W - 1.6) / n), sy = (k + 1) * FH / n; mesh(new THREE.BoxGeometry((W - 1.6) / n + 0.02, sy, 1.1), sm, g, [sx, sy / 2, D / 2 + 0.6]); }
    const a0 = new THREE.Vector3(side * (W / 2 - 0.4), 1, D / 2 + 1.12), a1 = new THREE.Vector3(side * (-W / 2 + 1.2), FH + 1, D / 2 + 1.12); const L = a0.distanceTo(a1); const hr = mesh(new THREE.CylinderGeometry(0.03, 0.03, L, 6), rail, g); hr.position.copy(a0.clone().add(a1).multiplyScalar(0.5)); hr.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a1.clone().sub(a0).normalize());
    for (let k = 0; k <= 8; k++) { const p = a0.clone().lerp(a1, k / 8); mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 4), rail, g, [p.x, p.y - 0.5, p.z]); }
    mesh(new THREE.BoxGeometry(1.6, 0.15, 1.2), sm, g, [side * (-W / 2 + 0.8), FH, D / 2 + 0.6]);
    mesh(new THREE.BoxGeometry(0.95, 2.05, 0.08), new THREE.MeshStandardMaterial({ map: rep(kayuT(o.pintu2 || pc), 1, 1) }), g, [side * (-W / 2 + 0.8), FH + 1.05, D / 2 + 0.04]);
    for (let k = 0; k < Math.floor(n / 2); k += 2) pot(g, side * (W / 2 - 0.4 - k * 2 * (W - 1.6) / n), (k * 2 + 1) * FH / n + 0.02, D / 2 + 0.95, 0.7, ['#b8603a', '#4a8ab8', '#e8e0d0'][k % 3], k % 4 ? null : ['#ff6a8a', '#ffffff'], k + 30);
  }
  if (o.rambat) rambat(g, -W / 2 + 0.1, o.rambatX ?? -W / 2 + W * 0.45, 0.4, H + 0.3, o.rambat, o.seed || 3, { bunga: !!o.bungaRambat, warna: flat(o.bungaRambat), top: true });
  if (o.rambatAtap) for (let i = 0; i < o.rambatAtap; i++) { const s = semak(g, (r() - 0.5) * W, D / 4 + r() * D / 4, 0.5 + r() * 0.4, { seed: i + 77, bunga: o.bungaRambat && r() < 0.5 ? 'kecil' : null, warna: flat(o.bungaRambat) }); s.position.y = H + 0.3 + r() * 0.6; }
  return g;
}

// ---------- the places ----------
export const RUMAH_INFO = {
  pondokputih: { sit: false }, rumahkayu: { sit: false }, rumahperi: { sit: false }, rumahmodern: { sit: false }, kafesudut: { sit: false },
  lorongwarna: { sit: false }, tokobuku: { sit: false }, kafelaut: { sit: false }, lorongpantai: { sit: false }, rumahdermaga: { sit: false }, kedaijepang: { sit: false },
  kabinsegitiga: { sit: false }, rumahkaca: { sit: false }, mercusuar: { sit: false }, villabali: { sit: false }, hanok: { sit: false }, tokoroti: { sit: false }, rakit: { sit: false },
};

export function buildRumah(scene, cfg = {}) {
  const kind = cfg.set, root = group(scene), dyn = [], r = rng(kind.length * 31), night = cfg.time === 'night', lit = night || cfg.time === 'sunset';
  let groundAt = () => 0;
  const grass = (n, R, avoid, h = 0.14) => rumput(root, n, (rr) => { const a = rr() * TAU, d = Math.sqrt(rr()) * R, x = Math.cos(a) * d, z = Math.sin(a) * d; return avoid && avoid(x, z) ? null : [x, groundAt(x, z), z]; }, { h, seed: 23 });
  const fill = (n, R0, R1, f) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = R0 + r() * (R1 - R0); f(Math.cos(a) * d, Math.sin(a) * d, i); } };
  const warm = (p, k = 3, d = 10) => { if (!lit) return; k *= 0.6; const L = new THREE.PointLight('#ffc070', k, d, 2); L.position.set(...p); root.add(L); };
  const ground = (tex, size, rx, pos = [0, 0, 0], rot = 0) => { const m = mesh(new THREE.PlaneGeometry(size[0], size[1]), new THREE.MeshStandardMaterial({ map: rep(tex, rx[0], rx[1]), roughness: 0.9 }), root, [pos[0], (pos[1] || 0) + 0.01, pos[2]], [-Math.PI / 2, 0, rot]); m.castShadow = false; m.receiveShadow = true; return m; };
  const sea = (y, z0, col = '#2ab0c8') => { const s = new THREE.PlaneGeometry(500, 400); s.rotateX(-Math.PI / 2); dyn.push(air(root, s, { color: col, opacity: 0.95, y, rep: 90, flow: 0.4, clear: true })); root.children[root.children.length - 1].position.set(0, y, z0 - 200); mesh(new THREE.PlaneGeometry(500, 400), M('#1a6a7a'), root, [0, y - 1.5, z0 - 200], [-Math.PI / 2, 0, 0], [1, 1, 1], false); };

  if (kind === 'pondokputih') {
    lawn(root, 160, '#e8ffd0');
    bangunan(root, 0.5, -9, 0, { w: 7, d: 5, lantai: 2, col: '#f6f2ea', atap: 'gable-depan', atapCol: '#7a7068', kusen: '#8a5a34', pintu: '#a86a3a', pintuX: -1.8, balkon: [1], balkonW: 3, balkonX: 1.5, balkonKayu: true, pagarBalkon: '#8a5a34', bungaBalkon: [['#ffb8d0', '#ffffff', '#ff8ab8']], potJendela: 0.8, rambat: 14, rambatX: 0, bungaRambat: [['#9a7ae8', '#b89aff']], rambatAtap: 10, cerobong: true, jendelaBulat: true, lit, seed: 3 });
    bangunan(root, -6.2, -8, 0.15, { w: 4.5, d: 4.5, lantai: 1, fh: 3.2, col: '#f4efe4', atap: 'pelana', atapCol: '#6a6460', timber: '#8a5a34', kusen: '#8a5a34', potJendela: 1, rambatAtap: 8, bungaRambat: [['#9a7ae8', '#c8b0ff']], lit, seed: 5 });
    const st = group(root, [-1.3, 0, -6.2]); for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(1.4, 0.2 * (4 - k), 0.35), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#d8d4c8' }), st, [0, 0.1 * (4 - k), k * 0.35]);
    pohon(root, 2, -16, 3.2, 'rindang', 9);
    jalanBatu(root, [[-1.3, -5.2], [-0.8, -2], [0.5, 1.5], [1.5, 5]], 1.3, { rows: 2, seed: 4 });
    const sz = (x) => 4.5 + Math.sin(x * 0.15) * 0.8; const sg = new THREE.PlaneGeometry(80, 2.6, 60, 2); sg.rotateX(-Math.PI / 2); const sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, sp.getZ(i) + sz(sp.getX(i))); dyn.push(air(root, sg, { color: '#4ab0b8', opacity: 0.85, y: 0.04, rep: 12, flow: 1.5, clear: true }));
    for (let i = 0; i < 50; i++) { const x = -25 + i, zz = sz(x) + (i % 2 ? 1.4 : -1.4); mesh(new THREE.DodecahedronGeometry(0.2 + r() * 0.3, 1), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#8a9080' }), root, [x, 0.02, zz], [r(), r(), r()], [1.3, 0.6, 1]); }
    const br = group(root, [2.4, 0, sz(2.4)]); for (let k = 0; k < 10; k++) { const u = k / 9 - 0.5; mesh(new THREE.BoxGeometry(1.3, 0.07, 0.3), M('#a8784a', { roughness: 0.9 }), br, [0, 0.35 - u * u * 1.2, u * 3]); } for (const sx of [-0.62, 0.62]) for (let z2 = -1.4; z2 <= 1.4; z2 += 0.7) mesh(new THREE.BoxGeometry(0.08, 0.8, 0.08), M('#8a5a34'), br, [sx, 0.7 - (z2 / 3) ** 2 * 1.2, z2]);
    petakBunga(root, -4, -3, 4, 2, ['peony', 'kecil', 'daisy'], { seed: 3, dens: 50, soil: false, warna: [['#7a9ae8', '#a8c0ff'], ['#ffffff'], ['#ffffff', '#f2d14a']] }); petakBunga(root, 4.5, -4, 4, 2, ['kecil', 'lupin', 'daisy'], { seed: 6, dens: 50, soil: false });
    petakBunga(root, -3.6, 2.8, 3, 1.6, ['lupin', 'daffodil'], { seed: 9, dens: 55, soil: false, warna: [['#5a6ad8', '#7a8ae8'], null] });
    for (const [x, z] of [[-2.5, -5.8], [-0.2, -5.6], [3.5, -6], [4.3, -5.8]]) pot(root, x, 0, z, 1, '#c8703a', [['#ff8ab8', '#ffffff']][0], Math.round(x * 5));
    fill(18, 14, 30, (x, z, i) => pohon(root, x, z, 1.3 + r() * 0.5, 'rindang', i + 20));
    grass(9000, 12, (x, z) => Math.abs(z - sz(x)) < 1.5 || (z < -6.2 && Math.abs(x) < 8)); kupu(root, dyn, 5, 0, 0, 4);
    warm([0, 3, -5], 4, 12);
  } else if (kind === 'rumahkayu') {
    lawn(root, 160, '#d8f0b8');
    bangunan(root, -1, -10, 0.1, { w: 7, d: 6, lantai: 3, fh: 2.8, dinding: 'plester', col: '#efe6d4', alas: 2.8, timber: '#5a3a24', atap: 'gable-depan', atapH: 5.5, atapCol: '#b8502e', kusen: '#5a3a24', pintu: '#6a4428', isiJendela: 'kamar', lit: true, cerobong: true, seed: 7 });
    const tw = bangunan(root, 3.8, -8.5, -0.2, { w: 3.6, d: 3.6, lantai: 2, fh: 2.6, col: '#efe6d4', alas: 2.6, timber: '#5a3a24', atap: 'runcing', atapH: 4.5, atapCol: '#b8502e', kusen: '#5a3a24', lit: true, seed: 8 });
    const porch = group(root, [3.8, 0, -6]); mesh(new THREE.BoxGeometry(3.6, 0.4, 1.6), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#b8b0a0' }), porch, [0, 0.2, 0]); for (const s of [-1.6, 1.6]) mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 8), M('#5a3a24'), porch, [s, 1.4, 0.6]);
    jalanBatu(root, [[-0.5, -6.6], [0, -3], [-0.5, 1], [-2, 6]], 1.5, { rows: 3, seed: 2 });
    const pond = new THREE.CircleGeometry(1, 32); pond.rotateX(-Math.PI / 2); pond.scale(3, 1, 1.8); dyn.push(air(root, pond, { color: '#5aa0b8', opacity: 0.8, y: 0.03, rep: 2, flow: 0.4, clear: true })); root.children[root.children.length - 1].position.set(-3.8, 0.03, 3.5);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; mesh(new THREE.DodecahedronGeometry(0.3 + r() * 0.3, 1), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#9a9488' }), root, [-3.8 + Math.cos(a) * 3.1, 0.05, 3.5 + Math.sin(a) * 1.9], [r(), r(), r()], [1.3, 0.6, 1]); }
    for (let i = 0; i < 6; i++) mesh(new THREE.DodecahedronGeometry(0.6 + r() * 0.5, 1), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#a8a498' }), root, [(r() < 0.5 ? -1 : 1) * (5 + r() * 4), 0.2, -2 + r() * 6], [r(), r(), r()], [1.3, 0.8, 1]);
    fill(30, 13, 36, (x, z, i) => pohon(root, x, z, 1.4 + r() * 0.6, i % 3 ? 'rindang' : 'pinus', i + 3));
    fill(16, 6, 12, (x, z, i) => { if (z < -6) return; semak(root, x, z, 1 + r() * 0.5, { seed: i + 3 }); });
    petakBunga(root, 4, 2, 3, 2, ['kecil', 'daisy'], { seed: 4, dens: 40, soil: false, warna: [['#e8402a', '#ff6a4a'], ['#ffffff']] }); petakBunga(root, -5, 0, 3, 2, ['kecil', 'lupin'], { seed: 7, dens: 40, soil: false });
    grass(9000, 12, (x, z) => (((x + 3.8) / 3) ** 2 + ((z - 3.5) / 1.8) ** 2 < 1.1) || z < -7); warm([0, 3, -5], 4, 12);
  } else if (kind === 'rumahperi') {
    lawn(root, 160, '#c8e8a0');
    const H = group(root, [0, 0, -7]); const bark = new THREE.MeshStandardMaterial({ map: rep(kayuT('#8a5a34'), 4, 1), roughness: 0.9 });
    const stump = new THREE.CylinderGeometry(2.6, 3.2, 5, 28, 6); const p = stump.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), zz = p.getZ(i), a = Math.atan2(zz, x), k = 1 + 0.08 * Math.sin(a * 9 + y) + 0.04 * noise1(a * 4 + y, 3); p.setX(i, x * k); p.setZ(i, zz * k); } stump.computeVertexNormals(); mesh(stump, bark, H, [0, 2.5, 0]);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; mesh(new THREE.CylinderGeometry(0.2, 0.7, 2.4, 8), bark, H, [Math.cos(a) * 3.1, 0.4, Math.sin(a) * 3.1], [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2]); }
    // a leafy cone roof made of big leaf cards
    const roof = new THREE.ConeGeometry(3.9, 4.6, 24, 6); mesh(roof, M('#4a8a3a', { roughness: 0.8 }), H, [0, 7.1, 0]); for (let i = 0; i < 90; i++) { const u = r(), a = r() * TAU, rr = 3.9 * (1 - u) + 0.1; semak(H, Math.cos(a) * rr, Math.sin(a) * rr, 0.6 + r() * 0.4, { seed: i + 5 }).position.y = 4.8 + u * 4.4; }
    const doorM = M('#2a8a7a', { roughness: 0.6 }); const dsh = new THREE.Shape(); dsh.moveTo(-0.75, 0); dsh.lineTo(-0.75, 1.4); dsh.absarc(0, 1.4, 0.75, Math.PI, 0, true); dsh.lineTo(0.75, 0); mesh(new THREE.ExtrudeGeometry(dsh, { depth: 0.1, bevelEnabled: false }), doorM, H, [0, 0, 3.12]); mesh(new THREE.TorusGeometry(0.85, 0.12, 8, 24, Math.PI), M('#c8a070'), H, [0, 1.4, 3.18]); mesh(new THREE.SphereGeometry(0.06, 8, 6), M('#d8b060', { metalness: 0.8 }), H, [0.45, 1.0, 3.28]);
    mesh(new THREE.TorusGeometry(0.7, 0.14, 8, 24), M('#c8a070'), H, [0, 3.8, 2.85]); mesh(new THREE.CircleGeometry(0.66, 24), new THREE.MeshStandardMaterial({ map: kamarT('kamar'), emissive: '#ffc070', emissiveIntensity: lit ? 0.9 : 0.25 }), H, [0, 3.8, 2.82], [0, 0, 0], [1, 1, 1], false); for (const a of [0, Math.PI / 2]) mesh(new THREE.BoxGeometry(1.3, 0.08, 0.08), M('#c8a070'), H, [0, 3.8, 2.9], [0, 0, a]);
    for (const s of [-1, 1]) { const w = group(H, [s * 1.8, 1.3, 2.6]); w.rotation.y = s * 0.55; mesh(new THREE.PlaneGeometry(0.6, 0.8), new THREE.MeshStandardMaterial({ map: kamarT('kamar'), emissive: '#ffb050', emissiveIntensity: 1.2 }), w, [0, 0, 0.05], [0, 0, 0], [1, 1, 1], false); mesh(new THREE.TorusGeometry(0.34, 0.06, 6, 16, Math.PI), M('#c8a070'), w, [0, 0.4, 0.07]); glow(w, [0, 0, 0.3], '#ffb050', 1.6, 0.6); }
    for (const [x, y, zz] of [[-2.6, 3, 2.2], [2.7, 2.8, 2], [-1.2, 5, 2.4]]) { mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.25, 8), new THREE.MeshStandardMaterial({ color: '#c8402a', emissive: '#ff8040', emissiveIntensity: 0.8 }), H, [x, y, zz]); glow(H, [x, y, zz], '#ffa050', 1.2, 0.6); }
    for (let i = 0; i < 6; i++) pot(H, -2 + (i % 3) * 2, 2.7 + Math.floor(i / 3) * 0.1, 2.75 - (i % 2) * 0.2, 0.6, '#b8603a', [['#ff6a8a', '#ffb8d0'], ['#ff8a3a', '#ffd04a']][i % 2], i);
    for (let k = 0; k < 7; k++) mesh(new THREE.BoxGeometry(1.6 - k * 0.04, 0.12, 0.5), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#d8c8a8' }), root, [0, 0.06, -3.5 + k * 0.6], [0, (r() - 0.5) * 0.2, 0]);
    pohon(root, -7, -9, 2.4, 'rindang', 4); pohon(root, 7, -8, 2.2, 'rindang', 6);
    fill(26, 10, 30, (x, z, i) => pohon(root, x, z, 1.4 + r() * 0.6, 'rindang', i + 30));
    fill(30, 3.6, 10, (x, z, i) => { if (Math.abs(x) < 1.2 && z < 0) return; semak(root, x, z, 0.8 + r() * 0.8, { seed: i + 9, bunga: 'kecil', warna: [['#ff6a8a', '#ffb8d0'], ['#ff8a3a', '#ffd04a'], ['#ffffff', '#f2d14a']][i % 3], dense: 1.3 }); });
    grass(8000, 11, (x, z) => Math.abs(x) < 1 && z < -1); kupu(root, dyn, 5, 0, -2, 4, ['#ffd04a', '#ff8ab8', '#ffffff']); warm([0, 2, -3], 3, 8);
  } else if (kind === 'rumahmodern') {
    ground(pavingT('#8e8a84'), [40, 12], [10, 3], [0, 0, 3]); lawn(root, 160, '#b8d8a0');
    const yard = ground(pavingT('#b8b0a4'), [10, 6], [3, 2], [0, 0.005, -5]);
    bangunan(root, 0, -11, 0, { w: 10, d: 7, lantai: 2, fh: 3.2, col: '#efe2c8', atap: 'limas', atapH: 2, atapCol: '#4a4e58', kusen: '#8a5a34', pintuX: 0, jendela: 4, jw: 1.4, jh: 1.6, balkon: [1], balkonW: 4.5, balkonX: -2, pagarBalkon: '#2a2a2a', atapKecil: true, lit, tirai: '#f4efe4', seed: 11 });
    for (const x of [-5.5, -1.6, 1.6, 5.5]) { mesh(new THREE.BoxGeometry(0.7, 1.9, 0.7), new THREE.MeshStandardMaterial({ map: rep(bataT(), 0.6, 1.4) }), root, [x, 0.95, -2]); mesh(new THREE.BoxGeometry(0.85, 0.12, 0.85), M('#d8d0c0'), root, [x, 1.96, -2]); lampuDinding(root, [x, 1.6, -1.64], lit); }
    const fence = (x0, x1, gate) => { const n = Math.round((x1 - x0) / 0.14), m = M('#1e2024', { metalness: 0.6, roughness: 0.4 }); for (let k = 0; k <= n; k++) mesh(new THREE.BoxGeometry(0.03, 1.5, 0.03), m, root, [x0 + k * (x1 - x0) / n, 0.85, -2]); for (const y of [0.15, 1.55]) mesh(new THREE.BoxGeometry(x1 - x0, 0.05, 0.05), m, root, [(x0 + x1) / 2, y, -2]); if (!gate) mesh(new THREE.BoxGeometry(x1 - x0, 0.5, 0.25), new THREE.MeshStandardMaterial({ map: rep(bataT(), (x1 - x0) / 2, 0.3) }), root, [(x0 + x1) / 2, 0.25, -2]); };
    fence(-5.15, -1.95, false); fence(1.95, 5.15, false); fence(-1.25, 1.25, true);
    for (const s of [-1, 1]) petakBunga(root, s * 3.6, -2.8, 3, 1, ['kecil', 'peony'], { seed: 3 + s, dens: 50, soil: true, warna: [['#ff7a3a', '#ffa04a'], ['#9a7ae8']] });
    semak(root, -4, -6, 1.2, { seed: 3 }); semak(root, 3.5, -6.5, 1.4, { seed: 5, bunga: 'kecil', warna: ['#ff8ab8'] });
    pohon(root, 7.5, -4, 2.4, 'rindang', 12); pohon(root, -8, -6, 2, 'rindang', 13); pohon(root, -6, 6, 1.6, 'rindang', 14);
    for (let i = 0; i < 3; i++) bangunan(root, -16 + i * 16, 14, Math.PI, { w: 8, d: 6, lantai: 2, col: ['#e8dcc8', '#dce4e8', '#ece4d4'][i], atap: 'limas', atapCol: '#5a5048', lit, seed: 20 + i });
    fill(10, 18, 30, (x, z, i) => pohon(root, x, z, 1.4, 'rindang', i + 40)); warm([0, 3, -3], 3, 10);
  } else if (kind === 'kafesudut') {
    ground(pavingT('#d4ccbc'), [30, 14], [8, 4], [0, 0, 0]); mesh(new THREE.PlaneGeometry(80, 40), M('#4a4c50', { roughness: 0.95 }), root, [0, -0.005, 20], [-Math.PI / 2, 0, 0]).castShadow = false; mesh(new THREE.BoxGeometry(30, 0.15, 0.3), M('#c8c0b0'), root, [0, 0.07, 7]);
    bangunan(root, -0.5, -9, 0, { w: 7, d: 6, lantai: 2, fh: 3.4, col: '#f2eee4', atap: 'gable-depan', atapCol: '#a85a3a', atapH: 2.2, jendelaBulat: true, kusen: '#3a7a5a', pintu: '#4a8a6a', toko: 'toko', tokoCol: '#3a7a5a', papan: 'KAFE SENJA', balkon: [1], balkonW: 5, balkonX: -0.6, pagarBalkon: '#2a2a2a', bungaBalkon: [['#ff8ab8', '#ffffff', '#f2d14a', '#ff6a3a']], tangga: 1, rambat: 18, rambatX: -2.6, lit, seed: 13 });
    papanKapur(root, -2.4, -4.6, 0.2, ['MENU', 'Kopi Susu', 'Teh Melati', 'Roti Bakar']);
    const rc = group(root, [-3.2, 0, -4.8]); rc.rotation.y = 0.5; const wm = M('#f8f6f0'); mesh(new THREE.BoxGeometry(0.6, 0.05, 0.55), wm, rc, [0, 0.45, 0]); for (let k = 0; k < 6; k++) mesh(new THREE.BoxGeometry(0.06, 0.7, 0.03), wm, rc, [-0.25 + k * 0.1, 0.85, -0.26]); for (const s of [-0.28, 0.28]) { mesh(new THREE.TorusGeometry(0.5, 0.025, 4, 16, 1.4), wm, rc, [s, 0.45, 0], [0, Math.PI / 2, Math.PI * 1.27]); mesh(new THREE.BoxGeometry(0.04, 0.04, 0.5), wm, rc, [s, 0.66, 0]); }
    mejaKafe(root, -1.4, -4.9, '#c8a070', 2, 0.5); kucing(root, -0.6, 0.45, -5.0, 0.6);
    mejaKafe(root, 5.5, -5, '#f4f0e4', 2, 1); mejaKafe(root, 6.5, -3, '#f4f0e4', 2, 2);
    bangunan(root, 7.5, -10, -0.05, { w: 6, d: 6, lantai: 3, col: '#efe4d4', atap: 'datar', toko: 'toko', tokoCol: '#c8402a', kanopi: ['#c8402a', '#f4f0e4'], papan: 'ROTI', lit, seed: 14 });
    bangunan(root, -9, -10, 0.05, { w: 6, d: 6, lantai: 3, col: '#e8ecf0', atap: 'datar', jendelaDaun: '#4a6a8a', potJendela: 0.6, lit, seed: 15 });
    pohon(root, 3.6, -5.2, 2.2, 'rindang', 17); for (const [x, z] of [[-3.8, -5.4], [2.6, -5.6], [-4.2, -4.6]]) pot(root, x, 0, z, 1.1, '#c8703a', [['#ff6a8a', '#ffffff']][0], Math.round(x * 3));
    const lp = group(root, [-5, 0, -4.4]); mesh(new THREE.CylinderGeometry(0.06, 0.09, 4, 8), M('#2a2a2a'), lp, [0, 2, 0]); lampuDinding(lp, [0.3, 3.7, 0], lit);
    tiangListrik(root, -6, 6.5); tiangListrik(root, 8, 6.5); kabel(root, [-6, 8.4, 6.5], [8, 8.4, 6.5], 1.2); kabel(root, [-6, 8.6, 6.5], [-0.5, 6, -6], 0.6);
    fill(8, 18, 30, (x, z, i) => pohon(root, x, z, 1.5, 'rindang', i + 50)); warm([0, 3, -5], 4, 10);
  } else if (kind === 'lorongwarna') {
    ground(pavingT('#c8c4bc'), [30, 20], [10, 7], [0, 0, 0]);
    bangunan(root, 0, -9.5, 0, { w: 7, d: 5, lantai: 3, fh: 2.9, col: '#a8d4e8', atap: 'pelana', atapCol: '#b8603a', kusen: '#f4f0e8', pintu: '#2a9ab8', pintu2: '#2a9ab8', jendelaDaun: '#2a9ab8', potJendela: 0.7, tangga: -1, tanggaBatu: true, pagarTangga: '#2a9ab8', cerobong: true, rambat: 10, rambatX: -2, lit, seed: 21 });
    bangunan(root, -7.2, -8.5, 0.1, { w: 6, d: 5, lantai: 3, fh: 2.8, col: '#f2e4c0', atap: 'pelana', atapCol: '#a8503a', jendelaDaun: '#2a8a9a', potJendela: 0.5, rambat: 14, lit, seed: 22 });
    bangunan(root, 7.2, -8.5, -0.1, { w: 6, d: 5, lantai: 3, fh: 2.9, col: '#f2b8c0', atap: 'pelana', atapCol: '#a8503a', jendelaDaun: '#2a7a9a', potJendela: 0.6, lit, seed: 23 });
    bangunan(root, -11, -2, Math.PI / 2, { w: 6, d: 5, lantai: 2, dinding: 'batu', col: '#d8d0c0', atap: 'pelana', atapCol: '#a8503a', jendelaDaun: '#3a8a6a', potJendela: 0.6, lit, seed: 24 });
    bangunan(root, 11, -2, -Math.PI / 2, { w: 6, d: 5, lantai: 2, col: '#f4ecd8', atap: 'pelana', atapCol: '#b8603a', jendelaDaun: '#2a9ab8', lit, seed: 25 });
    sepeda(root, 1.6, -6.3, 0.05); payung(root, -5, -4.5); mejaKafe(root, -5, -4.5, '#f4f0e4', 2, 0.3);
    for (let i = 0; i < 14; i++) pot(root, -6 + r() * 12, 0, -6.2 - r() * 0.6, 0.8 + r() * 0.6, ['#c8703a', '#4a8ab8', '#e8e0d0', '#c8603a'][i % 4], i % 3 ? [['#ff6a8a', '#ffb8d0', '#f2d14a']][0] : null, i);
    for (const [x, z] of [[-4.6, -6.5], [4.8, -6.6], [-9, 1], [9, 1.5]]) semak(root, x, z, 1.5, { seed: Math.round(x * 4), bunga: 'kecil', warna: ['#ff8ab8', '#ffd04a'] });
    for (const [x, c] of [[-1.5, '#f2c94c'], [-0.8, '#e8402a'], [3.8, '#f2c94c']]) mesh(new THREE.BoxGeometry(0.3, 0.4, 0.15), M(c), root, [x, 1.4, -6.95]);
    fill(6, 16, 26, (x, z, i) => pohon(root, x, z, 1.4, 'rindang', i + 60)); warm([0, 3, -5], 4, 10);
  } else if (kind === 'tokobuku') {
    ground(pavingT('#d8d4c8'), [30, 8], [9, 2.4], [0, 0, -2]); mesh(new THREE.PlaneGeometry(80, 40), M('#5a5c60', { roughness: 0.95 }), root, [0, -0.005, 22], [-Math.PI / 2, 0, 0]).castShadow = false; mesh(new THREE.BoxGeometry(30, 0.15, 0.3), M('#c8c0b0'), root, [0, 0.07, 2]);
    bangunan(root, 0, -9, 0, { w: 8, d: 6, lantai: 2, fh: 3.6, col: '#f0ece2', atap: 'datar', toko: 'buku', tokoCol: '#2a5a4a', kanopi: ['#2a5a4a', '#2a5a4a'], kusen: '#2a2a2a', lit, seed: 31 });
    const sg = tx('bukusign', 512, 96, (c, w, h) => { c.fillStyle = '#2a5a4a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4ecd8'; c.font = 'bold 48px Georgia, serif'; c.textAlign = 'center'; c.fillText('Toko Buku Teduh', w / 2, 64); }, { clamp: true }); mesh(new THREE.PlaneGeometry(4.2, 0.7), new THREE.MeshStandardMaterial({ map: sg, side: THREE.DoubleSide }), root, [0, 3.0, -5.1 + 1.1], [-1.0, 0, 0], [1, 1, 1], false);
    for (const [x, z] of [[-2.8, -5.3], [2.6, -5.3]]) { const c = group(root, [x, 0, z]); mesh(new THREE.BoxGeometry(1.4, 0.9, 0.6), M('#8a5a34'), c, [0, 0.45, 0]); for (let k = 0; k < 18; k++) mesh(new THREE.BoxGeometry(0.05 + r() * 0.04, 0.28, 0.2), M('#' + new THREE.Color().setHSL(r(), 0.5, 0.45).getHexString()), c, [-0.6 + k * 0.07, 1.04, -0.1 + (k % 2) * 0.2], [0.4, 0, (r() - 0.5) * 0.2]); }
    papanKapur(root, -4.2, -4.6, 0.3, ['BUKA', 'Buku & Kopi', '10.00 - 19.00']);
    for (const [x, z] of [[3.8, -5.6], [4.4, -5.2], [-3.6, -5.8]]) pot(root, x, 0, z, 1.1, '#e8e0d0', null, Math.round(x * 3));
    pohon(root, 5.2, -4, 2.8, 'rindang', 33); tiangListrik(root, -5.5, -4.2, 10); kabel(root, [-5.5, 9.4, -4.2], [20, 9, -2], 1.5); kabel(root, [-5.5, 9.6, -4.2], [-25, 9, -3], 1.5);
    bangunan(root, -9.5, -9.5, 0.05, { w: 6, d: 6, lantai: 3, col: '#e4e8ec', atap: 'datar', lit, seed: 34 }); bangunan(root, 10, -10, -0.05, { w: 7, d: 6, lantai: 2, col: '#efe4d0', atap: 'pelana', atapCol: '#5a5a62', toko: 'toko', tokoCol: '#8a4a2a', papan: 'KOPI', kanopi: ['#c86a3a', '#f4f0e4'], lit, seed: 35 });
    fill(6, 18, 28, (x, z, i) => pohon(root, x, z, 1.4, 'rindang', i + 70)); warm([0, 3, -4], 4, 10);
  } else if (kind === 'kafelaut') {
    ground(tx('terr', 256, 256, (c, w, h) => { c.fillStyle = '#d8cebe'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.strokeStyle = 'rgba(150,140,120,0.3)'; c.strokeRect(i * 64, j * 64, 64, 64); } }), [14, 30], [4, 8], [-1, 0, 0]);
    sea(-6, -4); mesh(new THREE.BoxGeometry(14, 6, 0.6), plester('#ece4d8') && new THREE.MeshStandardMaterial({ map: rep(plester('#ece4d8'), 3, 1.5) }), root, [-1, -3, -4.3]);
    mesh(new THREE.BoxGeometry(14, 0.9, 0.35), M('#f4efe6'), root, [-1, 0.45, -4.1]);
    bangunan(root, -7.5, -1, Math.PI / 2, { w: 9, d: 4, lantai: 2, fh: 3.2, col: '#f2ede4', atap: 'datar', kusen: '#3a9a8a', pintu: '#3a9a8a', toko: 'toko', tokoCol: '#3a9a8a', balkon: [1], balkonW: 6, bungaBalkon: [['#ffffff', '#f2d14a', '#fff4a0']], rambat: 22, rambatX: 4.5, bungaRambat: [['#ffffff', '#f2d14a']], rambatAtap: 14, lit, seed: 41 });
    // a pergola over the terrace, smothered in white and yellow blossom, and flowers spilling over the parapet
    const pg = group(root, [-1, 0, -3.2]); const wd = M('#f4efe6'); for (const x of [-5, -1.5, 2, 5.5]) mesh(new THREE.BoxGeometry(0.18, 3, 0.18), wd, pg, [x, 1.5, 0]); mesh(new THREE.BoxGeometry(11, 0.16, 0.2), wd, pg, [0.25, 3, 0]); for (let k = 0; k < 9; k++) mesh(new THREE.BoxGeometry(0.1, 0.12, 3), wd, pg, [-5 + k * 1.3, 3.1, 1.4]);
    for (let i = 0; i < 46; i++) { const sb = semak(pg, -5.3 + r() * 11, r() * 2.8, 0.5 + r() * 0.45, { seed: i + 300, bunga: 'kecil', warna: i % 3 ? ['#ffffff', '#fff6d0'] : ['#f2d14a', '#ffe680'], dense: 1.4 }); sb.position.y = i < 30 ? 2.9 + r() * 0.4 : 0.9 + r() * 1.6; if (i >= 30) sb.position.z = -0.3; }
    for (let i = 0; i < 14; i++) semak(root, -7.5 + i, -4.0, 0.7, { seed: i + 400, bunga: 'kecil', warna: ['#ffffff', '#f2d14a', '#ff8ab8'], dense: 1.3, y: 0.9 });
    for (const [x, z] of [[0, -2.2], [2.8, -1.6], [1.5, 1.5]]) mejaKafe(root, x, z, '#f2c94c', 2, x); payung(root, 3.6, -2.6, '#f8f4ec');
    for (let i = 0; i < 6; i++) pot(root, -5.6 + (i % 2) * 0.5, 0, -3 + i * 1.2, 1, '#e8e0d0', i % 2 ? [['#ffffff', '#f2d14a']][0] : null, i);
    for (let k = 0; k < 6; k++) mesh(new THREE.BoxGeometry(2, 0.2 * (k + 1), 0.4), M('#f4efe6'), root, [-4.6, 0.1 * (k + 1), 6 - k * 0.4]);
    for (let i = 0; i < 5; i++) { const b = group(root, [-30 + i * 14, -6, -30 - i * 12]); mesh(new THREE.BoxGeometry(2.6, 0.6, 1), M('#ffffff'), b, [0, 0.3, 0]); mesh(new THREE.BoxGeometry(1.2, 0.5, 0.8), M('#e8eef4'), b, [-0.2, 0.8, 0]); const ph = i; dyn.push((t) => { b.position.y = -6 + Math.sin(t + ph) * 0.05; }); }
    for (const [x, z, s] of [[-40, -80, 6], [30, -120, 9]]) mesh(new THREE.SphereGeometry(s, 16, 10, 0, TAU, 0, Math.PI / 2), M('#5a8a5a'), root, [x, -6, z], [0, 0, 0], [2, 0.4, 1.2]);
    tiangListrik(root, 6, -3.8, 8); kabel(root, [6, 7.4, -3.8], [-6, 7, 2], 1);
    const birds = []; for (let i = 0; i < 5; i++) { const b = group(root); for (const s of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(0.5, 0.12), M('#ffffff', { side: THREE.DoubleSide }), b, [s * 0.25, 0, 0], [0, 0, 0], [1, 1, 1], false); w.userData.s = s; } birds.push(b); } dyn.push((t) => birds.forEach((b, i) => { const a = t * 0.12 + i * 1.3; b.position.set(Math.cos(a) * (14 + i * 3), 6 + i, -18 + Math.sin(a) * 6); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.s * Math.sin(t * 6 + i) * 0.5; }); }));
    warm([0, 3, -1], 4, 10);
  } else if (kind === 'lorongpantai') {
    const fl = flagT(); ground(fl, [7, 30], [5, 20], [0, 0, -3]);
    sea(-5, -18);
    // steps descending toward the sea behind the actors
    for (let k = 0; k < 12; k++) { const z = -5 - k * 0.6, y = -k * 0.4; mesh(new THREE.BoxGeometry(5, 0.4, 0.6), new THREE.MeshStandardMaterial({ map: rep(fl, 1, 0.2) }), root, [0, y - 0.2, z]); mesh(new THREE.BoxGeometry(5, 0.08, 0.1), M('#c86a3a'), root, [0, y + 0.02, z + 0.28]); }
    mesh(new THREE.BoxGeometry(5, 0.3, 6), new THREE.MeshStandardMaterial({ map: rep(fl, 1, 1) }), root, [0, -5, -15]);
    for (let i = 0; i < 4; i++) { const zc = 2 - i * 6.5, yb = Math.min(0, -(-zc - 5) * 0.66); bangunan(root, -5.5, zc, Math.PI / 2, { w: 6, d: 5, lantai: 2 + (i % 2), fh: 3, y: Math.min(0, yb), col: '#efebe4', dinding: i % 2 ? 'batu' : 'plester', atap: 'pelana', atapCol: '#c0603a', kusen: '#8a5a34', pintu: '#a86a3a', atapKecil: i % 2 === 0, jendelaDaun: i % 2 ? '#3aa0a8' : '#8a5a34', potJendela: 0.5, rambat: 12, lit, seed: 50 + i }); bangunan(root, 5.5, zc - 1, -Math.PI / 2, { w: 6, d: 5, lantai: 2 + ((i + 1) % 2), fh: 3, y: Math.min(0, yb), col: '#f4efe6', atap: 'pelana', atapCol: '#c0603a', kusen: '#5a3a24', jendelaDaun: '#3aa0a8', balkon: i === 1 ? [1] : [], potJendela: 0.5, rambat: 8, lit, seed: 60 + i }); }
    for (let i = 0; i < 12; i++) pot(root, (i % 2 ? 1 : -1) * (2.2 + r() * 0.3), Math.min(0, -Math.max(0, -(-4 + i * -1.1) - 5) * 0.66), 3 - i * 1.1, 0.9 + r() * 0.5, '#c8703a', i % 3 ? null : [['#ff6a8a', '#ffffff']][0], i);
    semak(root, -2.4, -1, 1.6, { seed: 4 }); semak(root, 2.6, 1.5, 1.4, { seed: 6 });
    warm([0, 3, -2], 4, 10);
  } else if (kind === 'kedaijepang') {   // a small Japanese-style coffee shop under a big tree
    ground(pavingT('#a8a298'), [40, 16], [12, 5], [0, 0, 0]); lawn(root, 160, '#c8e0b0');
    const K = group(root, [0, 0, -8]); const wood = new THREE.MeshStandardMaterial({ map: rep(kayuT('#6a4a30'), 3, 1), roughness: 0.8 }), dark = M('#2a1e16', { roughness: 0.7 });
    mesh(new THREE.BoxGeometry(7, 0.35, 4.6), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#9a948a' }), K, [0, 0.17, 0]);
    mesh(new THREE.BoxGeometry(6.6, 3.2, 4), new THREE.MeshStandardMaterial({ map: rep(plester('#efe6d6'), 2, 1), roughness: 0.9 }), K, [0, 1.95, -0.2]);
    for (const x of [-3.3, -1.1, 1.1, 3.3]) mesh(new THREE.BoxGeometry(0.18, 3.3, 0.18), dark, K, [x, 1.95, 1.82]); mesh(new THREE.BoxGeometry(6.8, 0.2, 0.2), dark, K, [0, 3.5, 1.82]); mesh(new THREE.BoxGeometry(6.8, 0.14, 0.16), dark, K, [0, 0.45, 1.84]);
    // wooden lattice windows with the warm room behind
    for (const x of [-2.2, 2.2]) { mesh(new THREE.PlaneGeometry(1.9, 1.6), new THREE.MeshStandardMaterial({ map: kamarT('kamar'), emissive: '#ffffff', emissiveMap: kamarT('kamar'), emissiveIntensity: lit ? 0.9 : 0.25, roughness: 0.1 }), K, [x, 1.9, 1.81], [0, 0, 0], [1, 1, 1], false); for (let k = 0; k <= 8; k++) mesh(new THREE.BoxGeometry(0.03, 1.6, 0.04), dark, K, [x - 0.95 + k * 0.2375, 1.9, 1.85]); for (let k = 0; k <= 5; k++) mesh(new THREE.BoxGeometry(1.9, 0.03, 0.04), dark, K, [x, 1.1 + k * 0.32, 1.85]); }
    // the door with a noren curtain split into three
    mesh(new THREE.PlaneGeometry(1.6, 2.4), new THREE.MeshStandardMaterial({ map: kamarT('toko'), emissive: '#ffffff', emissiveMap: kamarT('toko'), emissiveIntensity: lit ? 0.8 : 0.2 }), K, [0, 1.55, 1.8], [0, 0, 0], [1, 1, 1], false);
    const nt = tx('noren', 256, 128, (c, w, h) => { c.fillStyle = '#1e2a44'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4efe4'; c.beginPath(); c.arc(w / 2, h * 0.42, 26, 0, TAU); c.fill(); c.fillStyle = '#1e2a44'; c.font = 'bold 30px serif'; c.textAlign = 'center'; c.fillText('珈', w / 2, h * 0.42 + 11); c.fillStyle = '#f4efe4'; c.font = '18px serif'; c.fillText('KOPI', w / 2, h * 0.88); }, { clamp: true });
    for (let k = 0; k < 3; k++) { const pl = new THREE.PlaneGeometry(0.52, 1.0, 1, 6); const pp = pl.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getY(i) * 3 + k) * 0.02); pl.computeVertexNormals(); const u = pl.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (k + u.getX(i)) / 3); mesh(pl, new THREE.MeshStandardMaterial({ map: nt, side: THREE.DoubleSide, roughness: 0.9 }), K, [-0.54 + k * 0.54, 2.3, 1.95], [0, 0, 0], [1, 1, 1], false); }
    mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.7, 6), M('#8a6a4a'), K, [0, 2.82, 1.95], [0, 0, Math.PI / 2]);
    // deep eaves of dark tiles, curved slightly at the ends
    const roofM = new THREE.MeshStandardMaterial({ map: rep(gentengT('#3a3c42'), 4, 2), roughness: 0.6, side: THREE.DoubleSide });
    for (const sz of [-1, 1]) mesh(new THREE.BoxGeometry(8.2, 0.14, 3.6), roofM, K, [0, 4.15, sz * 1.5 - 0.2], [sz * 0.42, 0, 0]);
    mesh(new THREE.BoxGeometry(8.3, 0.22, 0.25), dark, K, [0, 4.85, -0.2]); for (const sx of [-1, 1]) mesh(new THREE.ConeGeometry(0.12, 0.5, 6), dark, K, [sx * 4.1, 4.95, -0.2], [0, 0, sx * -0.6]);
    mesh(new THREE.BoxGeometry(7.4, 0.1, 1.2), roofM, K, [0, 3.62, 2.35], [0.28, 0, 0]);
    // paper lanterns, a chalkboard, a bench, potted bamboo and maple
    for (const x of [-1.2, 1.2]) { const l = mesh(new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshStandardMaterial({ color: '#f4e8d0', emissive: '#ffb860', emissiveIntensity: lit ? 1.4 : 0.3, roughness: 0.9 }), K, [x, 2.95, 2.2], [0, 0, 0], [1, 1.35, 1]); for (const y of [-0.3, 0.3]) mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12), dark, l, [0, y, 0]); if (lit) glow(K, [x, 2.95, 2.3], '#ffb860', 1.6, 0.6); }
    papanKapur(root, -2.4, -5.0, 0.25, ['KOPI', 'Latte', 'Matcha', 'Dorayaki']);
    const bn = group(root, [2.6, 0, -5.4]); mesh(new THREE.BoxGeometry(1.8, 0.08, 0.45), wood, bn, [0, 0.45, 0]); for (const x of [-0.75, 0.75]) mesh(new THREE.BoxGeometry(0.08, 0.45, 0.4), dark, bn, [x, 0.22, 0]); cangkirTeh(bn, [-0.4, 0.49, 0]);
    for (const [x, z] of [[-3.6, -5.6], [3.9, -5.6]]) { const pt = group(root, [x, 0, z]); mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.5, 14), M('#3a3a3a', { roughness: 0.8 }), pt, [0, 0.25, 0]); for (let k = 0; k < 7; k++) { mesh(new THREE.CylinderGeometry(0.02, 0.025, 2 + r() * 0.8, 6), M('#7a9a3a'), pt, [(r() - 0.5) * 0.3, 1.3, (r() - 0.5) * 0.3], [(r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12]); } semak(pt, 0, 0, 0.6, { seed: x * 7 | 0, y: 1.6, h: 1.4, tint: '#c8e0a0' }); }
    // the big tree shading the shop, a red maple at the side, stepping stones
    pohon(root, -4.8, -9.6, 3.0, 'rindang', 21); pohon(root, 5.6, -7, 1.4, 'sakura', 22);
    const mp = pohon(root, 6.8, -4.5, 1.0, 'rindang', 23); mp.traverse(o => { if (o.isMesh && o.material?.color && o.isInstancedMesh) { o.material = o.material.clone(); o.material.color.set('#e05a2a'); } });
    jalanBatu(root, [[0, -5.4], [0.2, -3], [-0.3, 0], [0.3, 4]], 1.0, { rows: 1, seed: 7, color: '#c8c0b0' });
    for (let i = 0; i < 3; i++) bangunan(root, -16 + i * 16, -14, 0, { w: 9, d: 6, lantai: 2, col: ['#e8e0d0', '#dcd4c4', '#e4dccc'][i], atap: 'pelana', atapCol: '#3a3c42', kusen: '#2a1e16', lit, seed: 80 + i });
    tiangListrik(root, -6, -4.5, 9); kabel(root, [-6, 8.4, -4.5], [14, 8, -5], 1); kabel(root, [-6, 8.6, -4.5], [-24, 8.2, -4], 1);
    kucing(root, 1.6, 0.35, -5.6, 0.4, '#2a2a2a');
    warm([0, 3, -5], 4, 10);
  } else if (kind === 'kabinsegitiga') {   // an A-frame cabin in a pine forest, a big lit glass gable, a deck with a fire
    lawn(root, 160, '#b8d0a0'); gunung(root, 130, 26, '#6a7c8c', 5);
    const K = group(root, [0, 0, -9]); const wood = new THREE.MeshStandardMaterial({ map: rep(kayuT('#8a6040'), 3, 2), roughness: 0.85 }), dark = M('#26221e', { roughness: 0.7 });
    const HW = 3.4, HH = 7, LEN = 7, th = Math.atan2(HW, HH), sl = Math.hypot(HW, HH) + 0.6;
    const roofM = new THREE.MeshStandardMaterial({ map: rep(gentengT('#2c2c30'), 3, 4), roughness: 0.7 });
    for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(0.25, sl, LEN + 0.8), roofM, K, [s * HW / 2, HH / 2 - 0.1, 0], [0, 0, s * th]); mesh(new THREE.BoxGeometry(0.1, sl, LEN + 0.9), wood, K, [s * (HW / 2 - 0.16), HH / 2 - 0.1, 0], [0, 0, s * th]); }
    const tri = new THREE.Shape(); tri.moveTo(-HW, 0); tri.lineTo(HW, 0); tri.lineTo(0, HH); tri.lineTo(-HW, 0);
    mesh(new THREE.ShapeGeometry(tri), new THREE.MeshStandardMaterial({ color: lit ? '#ffcf8a' : '#5a6a78', emissive: '#ffb060', emissiveIntensity: lit ? 1.1 : 0.12, roughness: 0.08, metalness: 0.2 }), K, [0, 0.6, LEN / 2 - 0.2]);
    mesh(new THREE.ShapeGeometry(tri), wood, K, [0, 0.6, -LEN / 2], [0, Math.PI, 0]);
    for (let x = -2.4; x <= 2.41; x += 1.2) { const h = HH * (1 - Math.abs(x) / HW); mesh(new THREE.BoxGeometry(0.09, h, 0.1), dark, K, [x, 0.6 + h / 2, LEN / 2 - 0.15]); }
    for (const y of [2.3, 4.4]) { const w = 2 * HW * (1 - y / HH); mesh(new THREE.BoxGeometry(w, 0.09, 0.1), dark, K, [0, 0.6 + y, LEN / 2 - 0.15]); }
    if (lit) { glow(K, [0, 2.4, LEN / 2 + 0.4], '#ffb060', 7, 0.4); warm([0, 2.5, -9 + LEN / 2 + 1.5], 6, 14); }
    // the deck, steps, two chairs and a small fire bowl
    const dk = group(K, [0, 0, LEN / 2 + 1.6]); mesh(new THREE.BoxGeometry(7.4, 0.2, 3.2), wood, dk, [0, 0.5, 0]); for (const [x, z] of [[-3.5, -1.4], [3.5, -1.4], [-3.5, 1.4], [3.5, 1.4]]) mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), dark, dk, [x, 0.25, z]);
    for (let x = -3.6; x <= 3.61; x += 0.6) if (Math.abs(x) > 0.8) mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), dark, dk, [x, 1.05, 1.55]); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(2.9, 0.07, 0.08), dark, dk, [s * 2.2, 1.5, 1.55]);
    for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(1.5, 0.12, 0.35), wood, dk, [0, 0.36 - k * 0.14, 1.75 + k * 0.32]);
    for (const x of [-2.2, 2.2]) { const ch = group(dk, [x, 0.6, -0.3]); ch.rotation.y = x > 0 ? -0.4 : 0.4; mesh(new THREE.BoxGeometry(0.7, 0.08, 0.7), wood, ch, [0, 0.35, 0]); mesh(new THREE.BoxGeometry(0.7, 0.7, 0.08), wood, ch, [0, 0.7, -0.33], [-0.25, 0, 0]); for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) mesh(new THREE.BoxGeometry(0.06, 0.35, 0.06), dark, ch, [a, 0.17, b]); }
    const fb = group(dk, [0, 0.6, 0.2]); mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.3, 16), M('#3a3a3a', { metalness: 0.6, roughness: 0.5 }), fb, [0, 0.15, 0]);
    const fl = mesh(new THREE.ConeGeometry(0.22, 0.6, 8), new THREE.MeshBasicMaterial({ color: '#ffa040', transparent: true, opacity: 0.85 }), fb, [0, 0.55, 0]); dyn.push((t) => { fl.scale.set(1, 0.8 + Math.sin(t * 13) * 0.15 + Math.sin(t * 7) * 0.1, 1); }); glow(fb, [0, 0.6, 0], '#ff8030', 2.2, 0.7);
    // a dense ring of pines, logs, a soft path
    fill(46, 8.5, 34, (x, z, i) => { if (z - 6 > -4 && Math.abs(x) < 18) return; pohon(root, x, z - 6, 1.6 + r() * 0.9, i % 4 ? 'pinus' : 'cemara', i + 40); });
    for (let i = 0; i < 6; i++) pohon(root, -9 + i * 3.6 + r(), -20 - r() * 4, 2 + r() * 0.6, 'pinus', i + 90);
    const lg = group(root, [3.2, 0, -2.5]); for (let k = 0; k < 3; k++) mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.4, 10), M('#7a5a3a', { roughness: 0.95 }), lg, [0, 0.18 + (k === 2 ? 0.32 : 0), (k - (k === 2 ? 1.5 : 0.5)) * 0.38], [0, 0, Math.PI / 2]);
    jalanBatu(root, [[0, -3.2], [0.4, -1], [-0.3, 2], [0.2, 6]], 1.1, { rows: 1, seed: 12, color: '#b8b0a0' });
    grass(7000, 14, (x, z) => z < -3 && Math.abs(x) < 4.5); kupu(root, dyn, 3, 0, 0, 4);
  } else if (kind === 'rumahkaca') {   // a glasshouse café full of plants, string lights, tables
    ground(pavingT('#c8907a'), [40, 30], [12, 9], [0, 0, -4]); lawn(root, 160, '#d0e8b8');
    const G = group(root, [0, 0, -8.5]), W = 9, D = 6.5, HW = 3.2, RH = 2.2; const iron = M('#1c2024', { roughness: 0.4, metalness: 0.6 }), glass = new THREE.MeshStandardMaterial({ color: '#e4f2ee', transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
    mesh(new THREE.BoxGeometry(W + 0.4, 0.4, D + 0.4), new THREE.MeshStandardMaterial({ map: rep(bataT(), 4, 0.3), roughness: 0.9 }), G, [0, 0.2, 0]);
    for (const [w, p, ry] of [[W, [0, 0.4 + HW / 2, D / 2], 0], [W, [0, 0.4 + HW / 2, -D / 2], 0], [D, [W / 2, 0.4 + HW / 2, 0], Math.PI / 2], [D, [-W / 2, 0.4 + HW / 2, 0], Math.PI / 2]]) mesh(new THREE.PlaneGeometry(w, HW), glass, G, p, [0, ry, 0], [1, 1, 1], false);
    const ang = Math.atan2(RH, D / 2), rl = Math.hypot(RH, D / 2); for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(W, rl), glass, G, [0, 0.4 + HW + RH / 2, s * D / 4], [-Math.PI / 2 + s * ang, 0, 0], [1, 1, 1], false);
    const gab = new THREE.Shape(); gab.moveTo(-D / 2, 0); gab.lineTo(D / 2, 0); gab.lineTo(0, RH); gab.lineTo(-D / 2, 0); for (const s of [-1, 1]) mesh(new THREE.ShapeGeometry(gab), glass, G, [s * W / 2, 0.4 + HW, 0], [0, Math.PI / 2, 0], [1, 1, 1], false);
    for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 8) { for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(0.06, HW, 0.06), iron, G, [x, 0.4 + HW / 2, s * D / 2]); const rf = mesh(new THREE.BoxGeometry(0.06, 0.06, rl), iron, G, [x, 0.4 + HW + RH / 2, s * D / 4]); rf.rotation.x = s * ang; } }
    for (let z = -D / 2; z <= D / 2 + 0.01; z += D / 5) for (const s of [-1, 1]) { const h = z === -D / 2 || z > D / 2 - 0.01 ? HW : HW + RH * (1 - Math.abs(z) / (D / 2)); mesh(new THREE.BoxGeometry(0.06, h, 0.06), iron, G, [s * W / 2, 0.4 + h / 2, z]); }
    for (const y of [0.4 + 1.1, 0.4 + HW]) { mesh(new THREE.BoxGeometry(W, 0.06, 0.06), iron, G, [0, y, D / 2]); mesh(new THREE.BoxGeometry(W, 0.06, 0.06), iron, G, [0, y, -D / 2]); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.06, 0.06, D), iron, G, [s * W / 2, y, 0]); }
    mesh(new THREE.BoxGeometry(W + 0.1, 0.1, 0.1), iron, G, [0, 0.4 + HW + RH, 0]);
    // inside: trees in pots, bushes in flower, hanging plants, café tables under bulbs
    for (const [x, z, s] of [[-3.4, -2, 0.9], [3.4, -1.8, 0.8], [0, -2.4, 0.75]]) { pot(G, x, 0.4, z, 2.2, '#c8703a', null, Math.round(x * 3)); pohon(G, x, z, s * 0.55, 'rindang', Math.round(x * 7 + 50), 0.9); }
    for (let i = 0; i < 16; i++) semak(G, -W / 2 + 0.6 + (i % 8) * 1.1, i < 8 ? -D / 2 + 0.6 : D / 2 - 0.6, 0.55 + r() * 0.3, { seed: i + 60, bunga: i % 3 ? 'kecil' : null, warna: ['#ff8ab8', '#ffffff', '#ffd14a'], dense: 1.3 }).position.y = 0.4;
    for (let i = 0; i < 10; i++) { const x = -W / 2 + 0.9 + i * (W - 1.8) / 9, hz = (i % 2 ? 1 : -1) * 1.2; mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.9, 3), iron, G, [x, 0.4 + HW + 0.2, hz]); const hp = group(G, [x, 0.4 + HW - 0.3, hz]); mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.2, 10), M('#e8e0d0'), hp, [0, 0, 0]); const s = semak(hp, 0, 0, 0.35, { seed: i + 120, dense: 1.6 }); s.scale.y = -1.4; }
    for (const [x, z] of [[-2, 0.6], [1.8, 0.8], [0, 2]]) mejaKafe(G, x, z, '#f4efe4', 2, Math.round(x * 3 + 7)).position.y = 0.4;
    for (let i = 0; i < 18; i++) { const u = i / 17, x = -W / 2 + 0.3 + u * (W - 0.6), y = 0.4 + HW + 0.6 - Math.sin(u * Math.PI) * 0.5; mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffc860', emissiveIntensity: lit ? 2 : 0.6 }), G, [x, y, 0]); if (lit && i % 3 === 0) glow(G, [x, y, 0], '#ffc860', 0.9, 0.5); }
    warm([0, 3, -8.5], 5, 12);
    // the door, a chalkboard, pots along the front, a garden around
    mesh(new THREE.BoxGeometry(1.4, 2.3, 0.08), new THREE.MeshStandardMaterial({ color: '#2a3a2e', roughness: 0.5 }), G, [0, 1.55, D / 2 + 0.02]); mesh(new THREE.PlaneGeometry(1.2, 2.1), glass, G, [0, 1.55, D / 2 + 0.07], [0, 0, 0], [1, 1, 1], false);
    papanKapur(root, -2.2, -4.2, 0.2, ['KAFE', 'Teh bunga', 'Kopi susu', 'Kue lemon']);
    for (let i = 0; i < 8; i++) pot(root, -4.4 + i * 1.25, 0, -4.6 - (i % 2) * 0.3, 1 + (i % 3) * 0.2, ['#c8703a', '#e8e0d0', '#6a8a9a'][i % 3], i % 2 ? ['#ff6a8a', '#ffffff'] : ['#ffd14a'], i + 10);
    petakBunga(root, -6.5, -1.5, 2.4, 4, ['peony', 'kecil', 'daisy'], { seed: 4, dens: 45, soil: true, warna: [['#ffb0c8', '#ff8ab0'], ['#ffffff'], ['#ffffff', '#f2d14a']] }); petakBunga(root, 6.5, -1.5, 2.4, 4, ['lupin', 'kecil'], { seed: 7, dens: 45, soil: true, warna: [['#9a7ae8', '#c8b0ff'], ['#ffd14a']] });
    fill(16, 16, 36, (x, z, i) => z - 4 > -4 && Math.abs(x) < 18 ? 0 : pohon(root, x, z - 4, 1.3 + r() * 0.6, i % 3 ? 'rindang' : 'willow', i + 70)); kupu(root, dyn, 5, 0, -2, 5);
    sepeda(root, 4.2, -3.9, -0.3, '#c8e0d0');
  } else if (kind === 'mercusuar') {   // a red-and-white lighthouse on a grassy cliff, the keeper's cottage, the sea around
    sea(-7, 40, '#2a98c0');
    const cl = new THREE.MeshStandardMaterial({ map: rep(stoneTex(), 6, 2), color: '#8a8478', roughness: 0.95 });
    mesh(new THREE.BoxGeometry(34, 8, 30), cl, root, [0, -4.05, -6]); ground(lawnTex(), [34, 30], [6, 5], [0, 0, -6]);
    for (let i = 0; i < 26; i++) { const a = r() * TAU; mesh(new THREE.DodecahedronGeometry(1.5 + r() * 2.5, 1), cl, root, [Math.cos(a) * (18 + r() * 4), -6.5 + r() * 2, -6 + Math.sin(a) * (16 + r() * 4)], [r(), r(), r()], [1.2, 0.8, 1]); }
    const L = group(root, [-3.5, 0, -11]); const segs = 7, H = 12;
    for (let k = 0; k < segs; k++) { const r0 = 1.7 - k * 0.09, r1 = 1.7 - (k + 1) * 0.09; mesh(new THREE.CylinderGeometry(r1, r0, H / segs, 28), new THREE.MeshStandardMaterial({ map: rep(plester(k % 2 ? '#c8302a' : '#f6f2ea'), 2, 0.5), roughness: 0.8 }), L, [0, H / segs * (k + 0.5), 0]); }
    mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.25, 28), M('#2a2a2e', { metalness: 0.4 }), L, [0, H + 0.1, 0]); for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; mesh(new THREE.BoxGeometry(0.04, 0.8, 0.04), M('#2a2a2e'), L, [Math.cos(a) * 1.85, H + 0.6, Math.sin(a) * 1.85]); } mesh(new THREE.TorusGeometry(1.85, 0.03, 6, 32), M('#2a2a2e'), L, [0, H + 1, 0], [Math.PI / 2, 0, 0]);
    mesh(new THREE.CylinderGeometry(1, 1, 1.6, 16), new THREE.MeshStandardMaterial({ color: '#fff4c0', emissive: '#ffe080', emissiveIntensity: night || lit ? 2 : 0.4, roughness: 0.1, transparent: true, opacity: 0.85 }), L, [0, H + 1.05, 0]);
    mesh(new THREE.ConeGeometry(1.2, 1.2, 16), M('#c8302a', { roughness: 0.5 }), L, [0, H + 2.45, 0]); mesh(new THREE.SphereGeometry(0.15, 8, 6), M('#2a2a2e'), L, [0, H + 3.1, 0]);
    mesh(new THREE.BoxGeometry(1, 2, 0.1), new THREE.MeshStandardMaterial({ map: kayuT('#5a3a2a') }), L, [0, 1, 1.66]); for (const y of [4.5, 8]) mesh(new THREE.BoxGeometry(0.5, 0.7, 0.1), new THREE.MeshStandardMaterial({ map: kamarT('gelap') }), L, [0, y, 1.6 - y * 0.012]);
    if (night || lit) { glow(L, [0, H + 1.05, 0], '#ffe080', 5, 0.8); const bm = group(L, [0, H + 1.05, 0]); const beam = new THREE.ConeGeometry(4, 40, 24, 1, true); beam.rotateZ(Math.PI / 2); beam.translate(20, 0, 0); mesh(beam, new THREE.MeshBasicMaterial({ color: '#fff4c0', transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), bm, [0, 0, 0], [0, 0, 0], [1, 1, 1], false); dyn.push((t) => { bm.rotation.y = t * 0.6; }); }
    bangunan(root, 4.2, -10, -0.15, { w: 6, d: 4.4, lantai: 1, fh: 3, col: '#f6f2ea', atap: 'pelana', atapH: 2, atapCol: '#b8302a', kusen: '#2a4a6a', pintu: '#2a4a6a', cerobong: true, potJendela: 1, lit, seed: 33 });
    for (let x = -6; x <= 9; x += 0.5) { if (Math.abs(x - 1) < 0.8) continue; mesh(new THREE.BoxGeometry(0.08, 0.9, 0.06), M('#f4f0e8'), root, [x, 0.45, -6.6]); } for (const y of [0.35, 0.7]) mesh(new THREE.BoxGeometry(15, 0.06, 0.05), M('#f4f0e8'), root, [1.5, y, -6.65]);
    jalanBatu(root, [[1, -7], [0.6, -4], [-0.4, 0], [0.5, 5]], 1.0, { rows: 1, seed: 21, color: '#d8d0c0' });
    for (let i = 0; i < 3; i++) { const b = group(root, [-20 + i * 16, -7, -38 - i * 10]); mesh(new THREE.BoxGeometry(3.2, 0.6, 1.1), M(['#f4f0e8', '#3a6a9a', '#c8302a'][i]), b, [0, 0.2, 0]); mesh(new THREE.CylinderGeometry(0.04, 0.04, 3, 6), M('#5a4a3a'), b, [0, 1.8, 0]); mesh(new THREE.PlaneGeometry(1.4, 2.2), M('#f4efe4', { side: THREE.DoubleSide }), b, [0.6, 2, 0], [0, Math.PI / 2, 0]); dyn.push((t) => { b.position.y = -7 + Math.sin(t + i) * 0.1; }); }
    for (let i = 0; i < 5; i++) { const bd = group(root, [0, 9 + i, -20]); for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(0.5, 0.1), M('#ffffff', { side: THREE.DoubleSide }), bd, [s * 0.25, 0, 0], [0, 0, s * 0.3]); dyn.push((t) => { const a = t * 0.3 + i * 1.3; bd.position.set(Math.cos(a) * (10 + i * 2), 8 + i * 0.8 + Math.sin(t * 2 + i) * 0.3, -18 + Math.sin(a) * 8); bd.rotation.y = -a; bd.children.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * (0.3 + Math.sin(t * 9 + i) * 0.4); }); }); }
    petakBunga(root, -7, -3, 3, 2, ['kecil', 'daisy'], { seed: 31, dens: 40, soil: false, warna: [['#ffd14a', '#ffffff'], ['#ffffff']] });
    grass(7000, 13, (x, z) => z < -6.4); warm([4.2, 2.5, -7.5], 3, 9);
  } else if (kind === 'villabali') {   // a tropical villa: tall thatched pavilion, a clear pool, loungers, palms, frangipani
    lawn(root, 160, '#a8d090'); for (const [w, d, x, z] of [[22, 3.6, 0, -0.3], [22, 3.6, 0, -8.9], [6.4, 14, -8, -4.6], [6.4, 14, 8, -4.6]]) ground(pavingT('#e4dccc'), [w, d], [w / 2.6, d / 2.6], [x, 0, z]); mesh(new THREE.PlaneGeometry(9, 4), M('#5ac8dc'), root, [0, -0.02, -4.6], [-Math.PI / 2, 0, 0], [1, 1, 1], false);
    const P = group(root, [0, 0, -4.6]); const edge = new THREE.MeshStandardMaterial({ map: rep(batuT('#d8d0c0'), 3, 0.3), roughness: 0.9 }); for (const [w, d, x, z] of [[9.6, 0.4, 0, 2.2], [9.6, 0.4, 0, -2.2], [0.4, 4.8, 4.7, 0], [0.4, 4.8, -4.7, 0]]) mesh(new THREE.BoxGeometry(w, 0.16, d), edge, P, [x, 0.08, z]);
    const wg = new THREE.PlaneGeometry(9, 4, 40, 20); wg.rotateX(-Math.PI / 2); dyn.push(air(P, wg, { color: '#2ac8e0', opacity: 0.9, y: 0.05, rep: 6, flow: 0.25, clear: true }));
    const V = group(root, [0, 0, -11.5]); const tk = M('#5a3a22', { roughness: 0.8 });
    mesh(new THREE.BoxGeometry(9, 0.7, 5.6), new THREE.MeshStandardMaterial({ map: rep(batuT('#a89a88'), 3, 0.5) }), V, [0, 0.35, 0]);
    for (const [x, z] of [[-4.2, 2.5], [4.2, 2.5], [-4.2, -2.5], [4.2, -2.5], [-1.4, 2.5], [1.4, 2.5]]) mesh(new THREE.CylinderGeometry(0.16, 0.18, 3, 10), tk, V, [x, 2.2, z]);
    mesh(new THREE.BoxGeometry(8.6, 2.8, 0.2), new THREE.MeshStandardMaterial({ map: rep(kayuT('#8a6040'), 3, 1) }), V, [0, 2.1, -2.4]); mesh(new THREE.PlaneGeometry(3.2, 2.2), new THREE.MeshStandardMaterial({ map: kamarT('kamar'), emissive: '#ffffff', emissiveMap: kamarT('kamar'), emissiveIntensity: lit ? 0.8 : 0.25 }), V, [0, 1.9, -2.28], [0, 0, 0], [1, 1, 1], false);
    const straw = jeramiT();
    const rf = new THREE.ConeGeometry(1, 1, 4, 3); rf.rotateY(Math.PI / 4); mesh(rf, new THREE.MeshStandardMaterial({ map: rep(straw, 6, 4), roughness: 1 }), V, [0, 3.7 + 2.3, 0], [0, 0, 0], [7.6, 4.6, 5.2]);
    mesh(new THREE.BoxGeometry(10.6, 0.35, 0.35), M('#7a5a32'), V, [0, 3.72, 3.6]); mesh(new THREE.SphereGeometry(0.25, 10, 8), M('#6a4a2a'), V, [0, 8.4, 0]);
    for (const x of [-2.6, 2.6]) { const lc = group(root, [x, 0, -1.9]); lc.rotation.y = Math.PI; mesh(new THREE.BoxGeometry(0.75, 0.12, 1.9), M('#f4efe4'), lc, [0, 0.35, 0]); mesh(new THREE.BoxGeometry(0.75, 0.1, 0.8), M('#f4efe4'), lc, [0, 0.6, 0.95], [-0.6, 0, 0]); for (const [a, b] of [[-0.3, -0.8], [0.3, -0.8], [-0.3, 0.8], [0.3, 0.8]]) mesh(new THREE.BoxGeometry(0.06, 0.3, 0.06), tk, lc, [a, 0.15, b]); mesh(new THREE.BoxGeometry(0.4, 0.06, 0.6), M('#ff9a6a'), lc, [0, 0.43, -0.2]); }
    payung(root, 0, -1.6, '#f4efe4');
    const kelapa = (x, z, h, lean) => { const g = group(root, [x, 0, z]); g.rotation.z = lean; g.rotation.y = r() * TAU; for (let i = 0; i < 9; i++) mesh(new THREE.CylinderGeometry(0.15 - i * 0.006, 0.17 - i * 0.006, h / 9 + 0.02, 10), M('#9a7a52', { roughness: 0.95 }), g, [Math.sin(i * 0.25) * i * 0.03, h / 9 * (i + 0.5), 0]); const top = group(g, [Math.sin(2) * 0.27, h, 0]); for (let k = 0; k < 9; k++) { const lf = new THREE.PlaneGeometry(0.5, 2.8, 1, 8); lf.translate(0, 1.4, 0); const pp = lf.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); pp.setZ(i, -y * y * 0.12); pp.setX(i, pp.getX(i) * Math.sin(Math.PI * y / 2.8 + 0.2)); } lf.computeVertexNormals(); const m = mesh(lf, M('#3f8a3a', { side: THREE.DoubleSide, roughness: 0.8 }), top, [0, 0, 0], [0, k / 9 * TAU, 0]); m.rotation.order = 'YXZ'; m.rotation.x = -1.1 - (k % 2) * 0.25; } for (let k = 0; k < 4; k++) mesh(new THREE.SphereGeometry(0.14, 8, 6), M('#6a7a2a'), top, [Math.cos(k * 1.6) * 0.18, -0.15, Math.sin(k * 1.6) * 0.18]); dyn.push((t) => { top.rotation.z = Math.sin(t * 0.8 + x) * 0.04; }); };
    for (const [x, z, h, l] of [[-6.4, -6, 7, 0.12], [6.2, -7, 8, -0.1], [-8, -12, 9, 0.05], [8.5, -13, 7.5, -0.15], [-11, -3, 6.5, 0.2], [11, -2, 7, -0.18]]) kelapa(x, z, h, l);
    for (const [x, z] of [[-5.4, -2.2], [5.4, -2.4]]) { const f = pohon(root, x, z, 0.75, 'rindang', Math.round(x * 3 + 60)); for (let i = 0; i < 4; i++) semak(root, x + (r() - 0.5) * 1.4, z + (r() - 0.5) * 1.4, 0.4, { seed: i + 7, bunga: 'kecil', warna: ['#ffffff', '#fff2c8', '#ffd8e0'], dense: 1.6 }).position.y = 1.6 + r() * 0.8; }
    const st = group(root, [-3.6, 0, -8.4]); mesh(new THREE.BoxGeometry(0.6, 0.5, 0.6), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#8a8a7a' }), st, [0, 0.25, 0]); mesh(new THREE.CapsuleGeometry(0.22, 0.4, 4, 10), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#7a7a6a' }), st, [0, 0.85, 0]); mesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#7a7a6a' }), st, [0, 1.35, 0]);
    const ub = tx('poleng', 64, 64, (c, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#1a1a1a' : '#f4f0e8'; c.fillRect(i * 16, j * 16, 16, 16); } }); mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.5, 12, 1, true), new THREE.MeshStandardMaterial({ map: ub, side: THREE.DoubleSide }), st, [0, 0.75, 0]);
    for (let k = 0; k < 5; k++) { const y0 = 0.5 + k * 1.2; mesh(new THREE.BoxGeometry(70, 1.2, 8), new THREE.MeshStandardMaterial({ map: rep(lawnTex(), 10, 1), color: k % 2 ? '#cfe8a0' : '#b8d890' }), root, [0, y0 - 1, -26 - k * 8]); }
    fill(14, 30, 50, (x, z, i) => z - 10 > -4 && Math.abs(x) < 24 ? 0 : kelapa(x, z - 10, 6 + r() * 3, (r() - 0.5) * 0.3));
    for (let i = 0; i < 6; i++) { const f = mesh(new THREE.CircleGeometry(0.06, 5), M('#ffffff', { side: THREE.DoubleSide }), root, [-2 + r() * 4, 0.08, -3.2 - r() * 2.6], [-Math.PI / 2, 0, r() * 3]); f.castShadow = false; }
    grass(6000, 16, (x, z) => Math.abs(x) < 11.5 && z > -15 && z < 2); warm([0, 3, -11], 4, 12); kupu(root, dyn, 3, 0, -3, 5);
  } else if (kind === 'hanok') {   // a café in a Korean-style house: curved dark-tile roof, timber posts, paper windows, a stone courtyard
    ground(pavingT('#b8b2a8'), [30, 20], [12, 8], [0, 0, -4]); lawn(root, 160, '#c8dcb0');
    const H = group(root, [0, 0, -9]); const wood = M('#6a4228', { roughness: 0.8 }), pale = new THREE.MeshStandardMaterial({ map: rep(plester('#f2ece0'), 2, 1), roughness: 0.9 });
    mesh(new THREE.BoxGeometry(10, 0.7, 5.4), new THREE.MeshStandardMaterial({ map: rep(batuT('#b8b0a0'), 4, 0.4), roughness: 0.95 }), H, [0, 0.35, 0]);
    mesh(new THREE.BoxGeometry(9, 2.8, 4.2), pale, H, [0, 2.1, -0.2]); for (let x = -4.5; x <= 4.51; x += 1.5) mesh(new THREE.CylinderGeometry(0.13, 0.15, 3, 10), wood, H, [x, 2.2, 1.95]); mesh(new THREE.BoxGeometry(9.4, 0.25, 0.3), wood, H, [0, 3.6, 1.95]);
    mesh(new THREE.BoxGeometry(9.6, 0.12, 1.2), new THREE.MeshStandardMaterial({ map: rep(kayuT('#a87a4a'), 4, 1) }), H, [0, 0.95, 2.4]);
    const paper = tx('hanji', 128, 128, (c, w, h) => { c.fillStyle = '#f8f0dc'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5a3a22'; c.lineWidth = 3; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 16); c.lineTo(w, i * 16); c.stroke(); } c.lineWidth = 6; c.strokeRect(2, 2, w - 4, h - 4); });
    for (const x of [-3.75, -2.25, -0.75, 0.75, 2.25, 3.75]) mesh(new THREE.PlaneGeometry(1.3, 1.9), new THREE.MeshStandardMaterial({ map: paper, emissive: '#ffcf8a', emissiveMap: paper, emissiveIntensity: lit ? 0.9 : 0.15, roughness: 0.9 }), H, [x, 2.05, 1.92], [0, 0, 0], [1, 1, 1], false);
    // the roof: two slopes that lift at the eaves and at the four corners, a white-capped ridge
    const roofM = new THREE.MeshStandardMaterial({ map: rep(gentengT('#4a4c54'), 6, 3), roughness: 0.6, side: THREE.DoubleSide });
    // concave slopes: steep by the ridge, flattening toward the eaves, the eaves and above all the four corners sweeping up
    const prof = (u, e) => 5.6 - 2.7 * (1 - (1 - u) * (1 - u)) + 0.35 * Math.pow(u, 4) + e * u * u * 2.4;
    for (const s of [-1, 1]) { const rg = new THREE.PlaneGeometry(12.4, 4.6, 32, 12); const pp = rg.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), d = pp.getY(i) + 2.3, u = d / 4.6, e = Math.pow(Math.abs(x) / 6.2, 3.2); pp.setXYZ(i, x * (1 + u * 0.04 + e * u * 0.07), prof(u, e), s * (d + e * u * 0.5)); } rg.computeVertexNormals(); mesh(rg, roofM, H, [0, 0, -0.2]); }
    for (const sx of [-1, 1]) { const tri = new THREE.Shape(); tri.moveTo(-2.3, 0); tri.lineTo(2.3, 0); tri.lineTo(0, 1.75); tri.lineTo(-2.3, 0); mesh(new THREE.ShapeGeometry(tri), M('#3a2a1e', { side: THREE.DoubleSide, roughness: 0.8 }), H, [sx * 4.6, 3.75, -0.2], [0, Math.PI / 2, 0]); for (let k = -2; k <= 2; k++) mesh(new THREE.BoxGeometry(0.06, 1.6 - Math.abs(k) * 0.55, 0.06), M('#f2ece0'), H, [sx * 4.62, 3.75 + (1.6 - Math.abs(k) * 0.55) / 2, -0.2 + k * 0.6]); }
    for (let k = 0; k < 40; k++) { const x = -5.8 + k * 0.3; for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 6), M('#f2ece0'), H, [x, prof(1, Math.pow(Math.abs(x) / 6.2, 2.2)) - 0.04, s * (4.6 + Math.pow(Math.abs(x) / 6.2, 2.2) * 0.35) - 0.2], [Math.PI / 2, 0, 0]); }
    mesh(new THREE.BoxGeometry(11, 0.4, 0.5), M('#3a3c42'), H, [0, 5.72, -0.2]); for (const sx of [-1, 1]) { const ce = mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), M('#f4f0e8'), H, [sx * 5.4, 5.95, -0.2]); ce.rotation.z = -sx * 0.35; }
    mesh(new THREE.BoxGeometry(12, 0.1, 0.1), M('#f4f0e8'), H, [0, 3.95, 2.35]);
    const sg = tx('hanokSign', 256, 64, (c, w, h) => { c.fillStyle = '#3a2416'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2e2b8'; c.font = 'bold 34px serif'; c.textAlign = 'center'; c.fillText('카페 · CAFE', w / 2, 44); }, { clamp: true }); mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshStandardMaterial({ map: sg }), H, [0, 3.35, 2.12]);
    for (const x of [-3, 3]) { const lp = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 12), new THREE.MeshStandardMaterial({ color: '#f4e0c0', emissive: '#ffb060', emissiveIntensity: lit ? 1.4 : 0.25 }), H, [x, 3.1, 2.3]); if (lit) glow(H, [x, 3.1, 2.4], '#ffb060', 1.6, 0.6); }
    // a low stone wall with a tiled cap, onggi jars, a red maple, a pine, a stone table
    for (const [x, z, w, ry] of [[-8.5, -4, 9, Math.PI / 2], [8.5, -4, 9, Math.PI / 2]]) { const wl = group(root, [x, 0, z]); wl.rotation.y = ry; mesh(new THREE.BoxGeometry(w, 1.4, 0.5), new THREE.MeshStandardMaterial({ map: rep(batuT('#a89e8e'), w / 2, 0.7) }), wl, [0, 0.7, 0]); mesh(new THREE.BoxGeometry(w + 0.3, 0.12, 0.9), new THREE.MeshStandardMaterial({ map: rep(gentengT('#4a4c54'), w / 2, 0.5) }), wl, [0, 1.5, 0], [0.12, 0, 0]); }
    for (let i = 0; i < 9; i++) { const s = 0.3 + r() * 0.25, x = 5.2 + (i % 3) * 0.75 + r() * 0.2, z = -6.4 + Math.floor(i / 3) * 0.75; const j = new THREE.SphereGeometry(s, 14, 10); j.scale(1, 1.25, 1); mesh(j, M('#5a3020', { roughness: 0.35 }), root, [x, s * 1.2, z]); mesh(new THREE.CylinderGeometry(s * 0.55, s * 0.55, 0.08, 14), M('#4a2818'), root, [x, s * 2.45, z]); }
    const mp = pohon(root, -5.6, -6, 1.3, 'rindang', 33); mp.traverse(o => { if (o.isInstancedMesh && o.material?.color) { o.material = o.material.clone(); o.material.color.set('#d8402a'); } });
    pohon(root, 6.8, -11, 1.8, 'pinus', 34); pohon(root, -7, -13, 2.2, 'rindang', 35);
    const tb = group(root, [-2.6, 0, -4.4]); mesh(new THREE.CylinderGeometry(0.5, 0.4, 0.7, 14), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#a8a090' }), tb, [0, 0.35, 0]); cangkirTeh(tb, [0.1, 0.7, 0]); for (const a of [0, 2.1, 4.2]) mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 10), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#a8a090' }), tb, [Math.cos(a) * 0.9, 0.2, Math.sin(a) * 0.9]);
    jalanBatu(root, [[0, -6.2], [0, -3], [0.3, 0], [0, 5]], 1.2, { rows: 2, seed: 41, color: '#c8c0b0' });
    for (let i = 0; i < 3; i++) bangunan(root, -14 + i * 14, -18, 0, { w: 10, d: 6, lantai: 1, fh: 3.2, col: '#ece6da', atap: 'pelana', atapCol: '#4a4c54', kusen: '#5a3a22', lit, seed: 120 + i });
    kucing(root, 1.2, 0.95, -6.6, 0.4, '#d8d0c0'); warm([0, 2.5, -6.5], 4, 10);
  } else if (kind === 'tokoroti') {   // a little Parisian bakery: green shopfront, gold sign, striped awning, iron balconies, bistro tables
    ground(tx('cobble', 256, 256, (c, w, h) => { c.fillStyle = '#6a6460'; c.fillRect(0, 0, w, h); const rr = rng(5); for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 10; x < w; x += 20) { const v = 120 + rr() * 50; c.fillStyle = `rgb(${v},${v - 6},${v - 14})`; c.beginPath(); c.ellipse(x + 9, y + 8, 9, 7, 0, 0, TAU); c.fill(); } }), [40, 24], [14, 9], [0, 0, -2]);
    const shop = bangunan(root, 0, -7.8, 0, { w: 8, d: 6, lantai: 3, fh: 3.1, col: '#efe6d4', atap: 'limas', atapH: 2.4, atapCol: '#5e646c', kusen: '#f4f0e8', jendelaDaun: '#2f4a3c', potJendela: 1, bungaJendela: [['#ff4a6a', '#ff8aa8']], toko: 'toko', tokoCol: '#1f3d30', papan: 'BOULANGERIE', kanopi: ['#1f3d30', '#f4efe4'], balkon: [1, 2], balkonW: 6, bungaBalkon: [['#ff4a6a', '#ffffff']], pintuX: 2.9, cerobong: true, lit, seed: 51 });
    const disp = group(shop, [-1.3, 0, 3.4]); mesh(new THREE.BoxGeometry(4.6, 0.9, 0.5), M('#1f3d30'), disp, [0, 0.45, 0]); for (let i = 0; i < 12; i++) (i % 3 ? roti : croissant)(disp, [-2 + i * 0.36, 0.92, (i % 2) * 0.12 - 0.06], i % 3 ? 1.3 : i);
    for (let i = 0; i < 2; i++) bangunan(root, (i ? 1 : -1) * 8.6, -8.2, 0, { w: 9, d: 6, lantai: 4, fh: 3, col: ['#e4dccc', '#d8cbb4'][i], atap: 'limas', atapH: 2, atapCol: '#5e646c', kusen: '#f4f0e8', jendelaDaun: ['#5a6a7a', '#7a4a3a'][i], balkon: [1, 2, 3], balkonW: 7, lit, seed: 60 + i });
    mejaKafe(root, -2.6, -3.4, '#c8b88a', 2, 3); mejaKafe(root, 2.4, -3.6, '#c8b88a', 2, 4);
    sepeda(root, 4.4, -4.6, 0.25, '#c8d8c8'); const bk = group(root, [4.95, 0.95, -4.75]); mesh(new THREE.BoxGeometry(0.4, 0.25, 0.3), M('#a8804a', { roughness: 0.9 }), bk); bunga(bk, { n: 30, at: (rr) => [(rr() - 0.5) * 0.35, 0.15 + rr() * 0.12, (rr() - 0.5) * 0.25], jenis: 'kecil', warna: ['#ff6a8a', '#ffffff', '#ffd14a'], stem: false, seed: 5 });
    for (const x of [-5.6, 5.8]) { const lp = group(root, [x, 0, -4.4]); mesh(new THREE.CylinderGeometry(0.07, 0.12, 3.6, 10), M('#1a1e1c', { metalness: 0.6, roughness: 0.4 }), lp, [0, 1.8, 0]); mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.5, 6), new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffc860', emissiveIntensity: lit ? 1.6 : 0.2, transparent: true, opacity: 0.9 }), lp, [0, 3.85, 0]); mesh(new THREE.ConeGeometry(0.3, 0.3, 6), M('#1a1e1c', { metalness: 0.6 }), lp, [0, 4.25, 0]); if (lit) glow(lp, [0, 3.85, 0], '#ffc860', 2, 0.7); }
    papanKapur(root, -4.4, -4.5, 0.2, ['Croissant', 'Baguette', 'Pain au', 'chocolat']);
    for (let i = 0; i < 4; i++) pot(root, -3.8 + i * 0.5, 0, -4.7, 0.9, '#b8603a', i % 2 ? ['#ff4a6a', '#ffffff'] : ['#ffd14a'], i + 70);
    pohon(root, -8, -3, 1.4, 'rindang', 61); kucing(root, 0.9, 0, -4.4, 0.6, '#3a3a3a');
    for (let i = 0; i < 4; i++) bangunan(root, -18 + i * 12, -24, 0, { w: 10, d: 6, lantai: 5, fh: 3, col: '#e0d8c8', atap: 'limas', atapH: 2, atapCol: '#5e646c', lit, seed: 140 + i });
    warm([0, 2.5, -4], 4, 10);
  } else if (kind === 'rakit') {   // a building assembled from the story's words
    const o = cfg.rakit || {}, J = o.jenis || 'rumah', A = o.alam || 'taman', F = Math.max(1, Math.min(5, o.lantai || 2));
    // surroundings first
    if (A === 'kota') { ground(pavingT('#b8b0a4'), [60, 30], [20, 10], [0, 0, -4]); for (let i = 0; i < 2; i++) bangunan(root, (i ? 1 : -1) * 10.5, -9, 0, { w: 9, d: 6, lantai: 3 + i, col: ['#e4dccc', '#d8c8b4'][i], atap: 'datar', kusen: '#4a4a4a', toko: 'toko', tokoCol: ['#3a5a7a', '#7a3a3a'][i], lit, seed: 200 + i }); tiangListrik(root, -6, -4.2, 9); kabel(root, [-6, 8.4, -4.2], [16, 8, -4.6], 1); }
    else if (A === 'salju') { const sn = tx('saljuT', 128, 128, (c, w, h) => { c.fillStyle = '#f2f6fc'; c.fillRect(0, 0, w, h); const rr = rng(3); for (let i = 0; i < 400; i++) { c.fillStyle = rr() < 0.5 ? 'rgba(200,214,235,.5)' : 'rgba(255,255,255,.9)'; c.fillRect(rr() * w, rr() * h, 2, 2); } }); ground(sn, [200, 200], [60, 60], [0, -0.01, 0]); } else lawn(root, 160, A === 'laut' ? '#e8dcc0' : '#c8e0b0');
    if (A === 'laut') sea(-0.8, -15, '#2ab0c8');
    if (A === 'danau' || A === 'sungai') { const wg = A === 'danau' ? new THREE.CircleGeometry(14, 40) : new THREE.PlaneGeometry(90, 5, 30, 2); wg.rotateX(-Math.PI / 2); dyn.push(air(root, wg, { color: '#3a9ab8', opacity: 0.92, y: 0.03, rep: 12, flow: 0.3, clear: true })); root.children[root.children.length - 1].position.set(A === 'danau' ? 15 : 0, 0.03, A === 'danau' ? -6 : 4.5); }
    if (A === 'salju') {   // snow falling softly over the whole place
      const N = 2200, pos = new Float32Array(N * 3), sp = new Float32Array(N); for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * 50; pos[i * 3 + 1] = r() * 16; pos[i * 3 + 2] = (r() - 0.5) * 40 - 4; sp[i] = 0.5 + r() * 0.7; }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const flake = tx('flake', 32, 32, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); });
      const pts = new THREE.Points(sg, new THREE.PointsMaterial({ map: flake, size: 0.13, transparent: true, depthWrite: false, color: '#ffffff' })); pts.frustumCulled = false; root.add(pts); const base = pos.slice();
      dyn.push((t) => { for (let i = 0; i < N; i++) { pos[i * 3 + 1] = ((base[i * 3 + 1] - t * sp[i]) % 16 + 16) % 16; pos[i * 3] = base[i * 3] + Math.sin(t * 0.7 + i) * 0.3; } sg.attributes.position.needsUpdate = true; });
      for (let i = 0; i < 14; i++) { const m = mesh(new THREE.SphereGeometry(0.6 + r() * 0.8, 12, 8), M('#f2f6fc', { roughness: 0.95 }), root, [(r() - 0.5) * 30, -0.3, -4 - r() * 14], [0, 0, 0], [1.6, 0.45, 1.2]); m.castShadow = false; }
    }
    if (A === 'gunung' || A === 'salju' || A === 'danau') gunung(root, 120, A === 'salju' ? 30 : 22, A === 'salju' ? '#c8d4e4' : '#6a8090', 7);
    if (A === 'hutan' || A === 'salju' || A === 'gunung') fill(40, 10, 38, (x, z, i) => { if (z - 6 > -4 && Math.abs(x) < 18) return; pohon(root, x, z - 6, 1.4 + r() * 0.8, i % 3 ? 'pinus' : 'cemara', i + 300); });
    if (A === 'sawah') for (let k = 0; k < 5; k++) mesh(new THREE.BoxGeometry(80, 1, 8), M(k % 2 ? '#9ac860' : '#88b850'), root, [0, k * 1 - 0.6, -24 - k * 8]);
    if (A === 'laut') for (const [x, z] of [[-9, -6], [9, -5], [-12, 0]]) pohon(root, x, z, 1.2, 'rindang', Math.round(x + 400));
    if (A === 'taman' || A === 'sungai' || A === 'danau') fill(16, 12, 34, (x, z, i) => z - 4 > -4 && Math.abs(x) < 18 ? 0 : pohon(root, x, z - 4, 1.2 + r() * 0.7, i % 4 ? 'rindang' : 'sakura', i + 320));
    // the building
    const wood = o.bahan === 'kayu', col = o.warna || (wood ? '#c8a078' : o.bahan === 'kaca' ? '#d8e8ee' : J === 'kafe' ? '#f2e6d0' : '#f4efe6');
    const W = J === 'menara' ? 4.2 : J === 'pondok' ? 5.5 : J === 'vila' || J === 'penginapan' ? 9 : 7.5, shop = J === 'kafe' || J === 'toko' || J === 'perpustakaan' || J === 'studio';
    const sign = o.nama || { kafe: 'KAFE', toko: 'TOKO', perpustakaan: 'PERPUSTAKAAN', studio: 'STUDIO', penginapan: 'PENGINAPAN' }[J] || '';
    const awn = o.kanopi ? [o.warna && o.warnaNama !== 'putih' ? o.warna : '#3a6a5a', '#f4efe4'] : null;
    const bopt = { w: W, d: J === 'menara' ? 4.2 : 5.5, lantai: J === 'pondok' ? 1 : F, fh: 3, col, dinding: o.bahan === 'batu' ? 'batu' : o.bahan === 'bata' ? 'bata' : o.bahan === 'kaca' ? 'kaca' : undefined, timber: wood ? '#5a3a24' : undefined, alas: o.bahan === 'batu' && F > 1 ? 3 : undefined,
      atap: o.atap === 'jerami' ? 'pelana' : o.atap, jerami: o.atap === 'jerami', salju: A === 'salju', atapH: o.atap === 'runcing' ? 4.5 : o.atap === 'jerami' ? 3.2 : undefined, atapCol: o.atap === 'jerami' ? '#a8864e' : o.atapCol, kusen: wood ? '#5a3a24' : '#f4f0e8', jendelaDaun: o.warna ? undefined : '#5a7a6a', potJendela: o.bunga ? 1 : 0, bungaJendela: o.bunga ? [['#ff6a8a', '#ffffff']] : undefined,
      toko: shop ? (J === 'perpustakaan' || o.isi === 'buku' ? 'buku' : 'toko') : undefined, tokoCol: '#2f4a3c', papan: shop || J === 'penginapan' ? sign : undefined, kanopi: awn, isiJendela: J === 'perpustakaan' ? 'buku' : undefined,
      balkon: o.balkon && F > 1 ? Array.from({ length: F - 1 }, (_, i) => i + 1) : undefined, balkonW: W * 0.55, balkonKayu: wood, bungaBalkon: o.bunga ? [['#ff6a8a', '#ffffff', '#ffd14a']] : undefined,
      tangga: o.tangga && F > 1 ? 1 : 0, rambat: o.rambat ? 14 : 0, bungaRambat: o.rambat && o.bunga ? [['#c8a0ff', '#ffffff']] : undefined, cerobong: o.cerobong, pintuX: shop ? W / 2 - 1 : 0, lit, seed: 500 + J.length };
    bangunan(root, 0, -9, 0, bopt);
    if (A === 'laut' || A === 'danau') { const dk = group(root, [0, 0, -5.2]); mesh(new THREE.BoxGeometry(W + 2, 0.15, 2.4), new THREE.MeshStandardMaterial({ map: rep(kayuT('#9a7a5a'), 3, 1) }), dk, [0, 0.08, 0]); }
    // the extras the story asked for
    if (o.meja) { mejaKafe(root, -2.6, -4.2, o.warna || '#f2d14a', 2, 1); mejaKafe(root, 2.6, -4.4, o.warna || '#f2d14a', 2, 2); }
    if (shop || J === 'kafe') papanKapur(root, -W / 2 + 0.2, -5.6, 0.25, sign ? [sign.slice(0, 12), 'Selamat', 'datang'] : ['Selamat', 'datang']);
    if (o.bunga) { petakBunga(root, -5.5, -5, 2.5, 1.6, ['kecil', 'peony'], { seed: 7, dens: 45, soil: true, warna: [['#ff8ab8', '#ffffff'], ['#ff6a8a']] }); petakBunga(root, 5.5, -5, 2.5, 1.6, ['daisy', 'lupin'], { seed: 8, dens: 45, soil: true, warna: [['#ffffff', '#f2d14a'], ['#9a7ae8']] }); for (let i = 0; i < 5; i++) pot(root, -W / 2 + 0.6 + i * (W - 1.2) / 4, 0, -6.1, 1, ['#c8703a', '#e8e0d0'][i % 2], ['#ff6a8a', '#ffffff'], i + 3); }
    if (o.pagar) { for (let x = -8; x <= 8; x += 0.5) { if (Math.abs(x) < 1) continue; mesh(new THREE.BoxGeometry(0.08, 0.9, 0.06), M(wood ? '#8a6a4a' : '#f4f0e8'), root, [x, 0.45, -3.4]); } for (const y of [0.3, 0.7]) mesh(new THREE.BoxGeometry(16, 0.06, 0.05), M(wood ? '#8a6a4a' : '#f4f0e8'), root, [0, y, -3.45]); }
    if (o.lampu) for (let i = 0; i < 16; i++) { const u = i / 15, x = -W / 2 - 1 + u * (W + 2), y = 3.4 - Math.sin(u * Math.PI) * 0.6; mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffc860', emissiveIntensity: lit ? 2 : 0.5 }), root, [x, y, -5.5]); if (lit && i % 3 === 0) glow(root, [x, y, -5.5], '#ffc860', 0.9, 0.5); }
    if (o.kolam) { const wg = new THREE.PlaneGeometry(5, 2.6, 20, 10); wg.rotateX(-Math.PI / 2); dyn.push(air(root, wg, { color: '#2ac8e0', opacity: 0.9, y: 0.04, rep: 4, flow: 0.25, clear: true })); root.children[root.children.length - 1].position.set(5.5, 0.04, -1.5); mesh(new THREE.BoxGeometry(5.4, 0.12, 3), new THREE.MeshStandardMaterial({ map: rep(batuT('#d8d0c0'), 2, 1) }), root, [5.5, -0.02, -1.5]); }
    if (o.sepeda) sepeda(root, 3.6, -5.4, -0.3, o.warna || '#c8e0d0');
    if (o.kucing) kucing(root, 1.4, 0, -5.4, 0.5, '#e8a060');
    if (J === 'menara' || F >= 3) pohon(root, -6.5, -9, 1.6, 'rindang', 601);
    grass(A === 'kota' || A === 'laut' || A === 'salju' ? 0 : 6000, 12, (x, z) => z < -5.6 && Math.abs(x) < W / 2 + 1 || A === 'danau' && Math.hypot(x - 15, z + 6) < 14.5 || A === 'sungai' && Math.abs(z - 4.5) < 3); kupu(root, dyn, A === 'salju' ? 0 : 3, 0, -2, 5);
    warm([0, 2.5, -6], 4, 10);
  } else {   // rumahdermaga: a house on stilts over the water
    sea(-1.2, 14, '#2ac0b8');
    const deck = group(root, [0, 0, 0]); const dw = new THREE.MeshStandardMaterial({ map: rep(kayuT('#9a8068'), 3, 1), roughness: 0.9 });
    mesh(new THREE.BoxGeometry(14, 0.2, 12), dw, deck, [0, -0.1, -2]); for (const [x, z] of [[-6.5, 3.5], [-2, 3.5], [2.5, 3.5], [6.5, 3.5], [6.5, -1], [6.5, -6]]) mesh(new THREE.CylinderGeometry(0.18, 0.2, 4, 8), M('#5a4a3a', { roughness: 0.95 }), deck, [x, -2.2, z]);
    for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(1.2, 0.08, 0.35), dw, deck, [5, -0.4 - k * 0.32, 4.4 + k * 0.38]);
    for (let x = -6.8; x <= 6.8; x += 1.4) { mesh(new THREE.BoxGeometry(0.08, 1, 0.08), M('#7a6a58'), deck, [x, 0.5, 4]); } mesh(new THREE.BoxGeometry(13.6, 0.08, 0.1), M('#7a6a58'), deck, [0, 1, 4]);
    bangunan(root, -0.5, -6, 0, { w: 9, d: 5, lantai: 2, fh: 3, col: '#f4f0e8', atap: 'limas', atapH: 1.6, atapCol: '#5a5a62', kusen: '#c87a8a', pintu: '#c87a8a', isiJendela: 'buku', balkon: [1], balkonW: 4, balkonX: -2, bungaBalkon: [['#ff6a4a', '#ff8a6a']], cerobong: true, lit, seed: 71 });
    for (let i = 0; i < 30; i++) { const s = semak(root, -5.2 + r() * 2.4, -3.4 - r() * 0.6, 0.6 + r() * 0.5, { seed: i + 90, bunga: 'kecil', warna: ['#ff6a4a', '#ff8a6a', '#ff4a5a'], dense: 1.4 }); s.position.y = 0.5 + r() * 6; }
    const ch = group(root, [-3.2, 0, -1.5]); ch.rotation.y = 0.5; mesh(new THREE.SphereGeometry(0.75, 18, 12, 0, TAU, 0, Math.PI * 0.62), M('#b8803a', { side: THREE.DoubleSide, roughness: 0.9, map: rep(kayuT('#b8803a'), 4, 2) }), ch, [0, 0.9, 0], [-1.2, 0, 0]); mesh(new THREE.BoxGeometry(0.9, 0.25, 0.8), M('#f8f4ec'), ch, [0, 0.55, 0.15]); mesh(new THREE.BoxGeometry(0.3, 0.3, 0.1), M('#f0a8b0'), ch, [0.15, 0.85, -0.05]);
    mejaKafe(root, 3.5, -2, '#f8f4ec', 3, 0.4);
    for (const [x, z, s] of [[8, 7, 1.3], [-6, 9, 1.8], [3, 12, 1], [12, -4, 2]]) mesh(new THREE.DodecahedronGeometry(s, 1), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#6a6a5a' }), root, [x, -1.4, z], [r(), r(), r()], [1.3, 0.6, 1]);
    pohon(root, -9, -8, 2.4, 'pinus', 3); mesh(new THREE.BoxGeometry(10, 8, 20), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#6a6a5a' }), root, [-12, -3, -6]);
    for (const [x, z, s] of [[-60, -80, 20], [40, -140, 30], [90, -60, 18]]) mesh(new THREE.SphereGeometry(s, 16, 10, 0, TAU, 0, Math.PI / 2), M('#4a7a6a'), root, [x, -1.2, z], [0, 0, 0], [2.4, 0.7, 1]);
    for (let i = 0; i < 3; i++) pot(root, 5.6, 0, -4 + i * 0.8, 1, '#c8703a', i % 2 ? [['#ff6a8a', '#ffffff']][0] : null, i);
    warm([0, 3, -2], 4, 10);
  }
  return { CURB: -1e9, ROADW: 0, cat: null, bounds: 0, groundAt, update(t) { dyn.forEach(f => f(t)); } };
}
