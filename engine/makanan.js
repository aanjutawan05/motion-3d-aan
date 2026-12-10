// makanan.js — food that does not look flat
// Every food gets a painted texture (pores, speckles, grains, char marks, crumbs) and a matching bump map, and a
// slightly irregular shape: oranges with dimpled skin, glossy tomatoes, speckled apples, curved chillies, eggs, rice
// grains, fried rice with bits of egg and spring onion, meatballs in clear broth with noodles, charred satay on sticks,
// layered martabak, golden fried tofu, bread with a crust. Builders here are used by the market, the night fair, the
// food carts and the props.
import { THREE, mesh, group, rng } from './core.js';

const TAU = Math.PI * 2;
const CACHE = new Map();
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function texPair(key, w, h, draw) {
  if (CACHE.has(key)) return CACHE.get(key);
  const bumpC = document.createElement('canvas'); bumpC.width = w; bumpC.height = h; const bg = bumpC.getContext('2d'); bg.fillStyle = '#808080'; bg.fillRect(0, 0, w, h);
  const colC = canvas(w, h, (g) => draw(g, bg, w, h));
  const map = new THREE.CanvasTexture(colC); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(bumpC); bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  const v = { map, bump }; CACHE.set(key, v); return v;
}
const C = (c) => new THREE.Color(c);
const hx = (c) => '#' + c.getHexString();
const dots = (g, w, h, n, col, r0, r1, rr) => { for (let i = 0; i < n; i++) { g.fillStyle = typeof col === 'function' ? col(rr) : col; g.beginPath(); g.arc(rr() * w, rr() * h, r0 + rr() * (r1 - r0), 0, TAU); g.fill(); } };

// --- skins ---
function kulit(col, kind) {
  return texPair('k:' + kind + col, 128, 128, (g, b, w, h) => {
    const base = C(col), rr = rng(col.length * 13 + kind.length);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, hx(base.clone().offsetHSL(0, 0.02, 0.06))); gr.addColorStop(1, hx(base.clone().offsetHSL(0, 0, -0.08))); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const x = rr() * w, y = rr() * h, r = 6 + rr() * 18, c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, hx(base.clone().offsetHSL((rr() - 0.5) * 0.03, 0, (rr() - 0.5) * 0.14)) + '66'); c.addColorStop(1, hx(base) + '00'); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); }
    if (kind === 'jeruk') { dots(g, w, h, 900, 'rgba(0,0,0,0.10)', 0.4, 1.1, rr); dots(b, w, h, 1400, '#4a4a4a', 0.5, 1.3, rr); }
    else if (kind === 'apel') { dots(g, w, h, 160, 'rgba(255,240,190,0.45)', 0.4, 0.9, rr); for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(255,220,120,0.10)'; g.lineWidth = 2; const x = rr() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rr() - 0.5) * 20, h); g.stroke(); } dots(b, w, h, 200, '#909090', 0.5, 1, rr); }
    else if (kind === 'tomat' || kind === 'cabai' || kind === 'terong') { dots(b, w, h, 80, '#868686', 1, 3, rr); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(rr() * w, 0, 4 + rr() * 8, h); } }
    else if (kind === 'telur') { dots(g, w, h, 300, 'rgba(120,80,40,0.10)', 0.4, 1.4, rr); dots(b, w, h, 900, '#787878', 0.3, 0.9, rr); }
    else if (kind === 'sayur') { for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(230,255,200,0.35)'; g.lineWidth = 1 + rr() * 2; const x = rr() * w; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + (rr() - 0.5) * 30, h / 2, x + (rr() - 0.5) * 40, 0); g.stroke(); b.strokeStyle = '#a0a0a0'; b.lineWidth = 2; b.beginPath(); b.moveTo(x, h); b.lineTo(x + (rr() - 0.5) * 40, 0); b.stroke(); } dots(b, w, h, 400, '#6a6a6a', 1, 3, rr); }
    else if (kind === 'pisang') { for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(80,60,20,0.25)'; g.fillRect(i * w / 5, 0, 1.5, h); b.fillStyle = '#a8a8a8'; b.fillRect(i * w / 5, 0, 2, h); } dots(g, w, h, 40, 'rgba(70,40,10,0.5)', 0.6, 2, rr); }
    else dots(b, w, h, 600, '#707070', 0.5, 1.4, rr);
  });
}
const MATS = new Map();
export function matKulit(col, kind = 'buah') {
  const key = kind + col; if (MATS.has(key)) return MATS.get(key);
  const t = kulit(col, kind), gloss = { tomat: 0.22, cabai: 0.2, terong: 0.18, apel: 0.32, jeruk: 0.5, telur: 0.6, sayur: 0.55, pisang: 0.5 }[kind] ?? 0.45;
  const m = new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bump, bumpScale: kind === 'jeruk' ? 1.6 : 0.8, roughness: gloss, metalness: 0 });
  MATS.set(key, m); return m;
}
// guess what a coloured pile in a market is
export function jenisDariWarna(col) {
  const c = C(col), hsl = {}; c.getHSL(hsl);
  if (hsl.l > 0.82) return 'telur';
  if (hsl.h < 0.03 || hsl.h > 0.95) return hsl.l < 0.42 ? 'cabai' : 'tomat';
  if (hsl.h < 0.11) return 'jeruk';
  if (hsl.h < 0.17) return hsl.s > 0.7 ? 'pisang' : 'jeruk';
  if (hsl.h < 0.45) return hsl.h < 0.24 ? 'jeruk' : 'sayur';
  if (hsl.h > 0.75) return 'terong';
  return 'apel';
}
// fruit-shaped geometry: lumps, dimples, a stem dent, a lobed tomato, an egg
const GEOS = new Map();
export function geoBuah(kind) {
  if (GEOS.has(kind)) return GEOS.get(kind);
  let g;
  if (kind === 'telur') { g = new THREE.SphereGeometry(1, 16, 12); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y * 1.28); const k = 1 - y * 0.12; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
  else if (kind === 'cabai') { g = new THREE.CapsuleGeometry(0.28, 2.2, 4, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), u = (y + 1.4) / 2.8, k = 0.25 + 0.75 * Math.sin(Math.min(1, u * 1.4) * Math.PI / 2); p.setX(i, p.getX(i) * k + Math.pow(1 - u, 2) * 0.6); p.setZ(i, p.getZ(i) * k); } g.rotateZ(Math.PI / 2); }
  else if (kind === 'pisang') { g = new THREE.CylinderGeometry(0.32, 0.25, 3, 5, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), u = y / 1.5; const k = 1 - u * u * 0.6; p.setX(i, p.getX(i) * k - u * u * 0.8); p.setZ(i, p.getZ(i) * k); } g.rotateZ(Math.PI / 2); }
  else if (kind === 'terong') { g = new THREE.SphereGeometry(1, 16, 12); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 0.75 + 0.25 * (1 - y); p.setY(i, y * 1.9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.rotateZ(Math.PI / 2); }
  else {
    g = new THREE.SphereGeometry(1, 20, 14); const p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x); let k = 1;
      if (kind === 'tomat') { k = 1 + 0.05 * Math.cos(a * 5) * (1 - Math.abs(v.y)); v.y *= 0.82; }
      if (kind === 'apel') { k = 1 + 0.03 * Math.cos(a * 5); v.y *= 0.92; if (v.y > 0.75) v.y -= (v.y - 0.75) * 1.4; if (v.y < -0.8) v.y += (-0.8 - v.y) * 0.8; }
      if (kind === 'jeruk') { k = 1 + 0.015 * Math.sin(a * 13 + v.y * 9); v.y *= 0.96; }
      if (kind === 'sayur') { k = 1 + 0.08 * Math.sin(a * 7 + v.y * 5) + 0.05 * Math.sin(a * 13); }
      v.x *= k; v.z *= k; p.setXYZ(i, v.x, v.y, v.z); }
  }
  g.computeVertexNormals(); GEOS.set(kind, g); return g;
}
// one piece of fruit with its stem (radius r)
export function buah(parent, kind, col, pos, r = 0.05, rot = [0, 0, 0]) {
  const m = mesh(geoBuah(kind), matKulit(col, kind), parent, pos, rot, [r, r, r]);
  if (kind === 'tomat' || kind === 'apel' || kind === 'jeruk' || kind === 'terong') { const st = mesh(STEM_G, STEM_M, m, kind === 'terong' ? [1.8, 0, 0] : [0, kind === 'apel' ? 0.7 : 0.82, 0], kind === 'terong' ? [0, 0, -Math.PI / 2] : [0, 0, 0], [1, 1, 1], false); st.scale.setScalar(kind === 'terong' ? 2 : 1); }
  return m;
}
const STEM_G = new THREE.CylinderGeometry(0.06, 0.1, 0.35, 5); STEM_G.translate(0, 0.17, 0);
const STEM_M = new THREE.MeshStandardMaterial({ color: '#4a6a2a', roughness: 0.8 });

// --- cooked food textures ---
const FOOD = {
  nasi: (g, b, w, h, rr) => { g.fillStyle = '#f2ede0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = rr() * w, y = rr() * h, a = rr() * Math.PI; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `hsl(40,${15 + rr() * 15}%,${86 + rr() * 12}%)`; g.beginPath(); g.ellipse(0, 0, 3.2, 1.3, 0, 0, TAU); g.fill(); g.restore(); b.save(); b.translate(x, y); b.rotate(a); b.fillStyle = '#c8c8c8'; b.beginPath(); b.ellipse(0, 0, 3.2, 1.3, 0, 0, TAU); b.fill(); b.restore(); } },
  nasigoreng: (g, b, w, h, rr) => { g.fillStyle = '#c8873a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = rr() * w, y = rr() * h, a = rr() * Math.PI; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `hsl(${28 + rr() * 10},${55 + rr() * 20}%,${38 + rr() * 26}%)`; g.beginPath(); g.ellipse(0, 0, 3.2, 1.4, 0, 0, TAU); g.fill(); g.restore(); b.fillStyle = '#bbb'; b.beginPath(); b.ellipse(x, y, 3, 1.4, a, 0, TAU); b.fill(); } dots(g, w, h, 40, () => ['#f4d24a', '#fff2b0'][Math.floor(rr() * 2)], 2, 4, rr); dots(g, w, h, 50, () => ['#4a9a3a', '#7ac04a'][Math.floor(rr() * 2)], 1, 2.5, rr); dots(g, w, h, 25, '#c8402a', 1, 2.2, rr); },
  sate: (g, b, w, h, rr) => { g.fillStyle = '#7a3a18'; g.fillRect(0, 0, w, h); for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(${rr() < 0.4 ? '20,10,5' : '170,90,40'},${0.2 + rr() * 0.4})`; g.beginPath(); g.arc(rr() * w, rr() * h, 1 + rr() * 5, 0, TAU); g.fill(); } for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(15,8,4,0.55)'; g.fillRect(x, 0, 4, h); b.fillStyle = '#505050'; b.fillRect(x, 0, 4, h); } g.fillStyle = 'rgba(255,200,120,0.18)'; for (let i = 0; i < 40; i++) g.fillRect(rr() * w, rr() * h, 2, 1); dots(b, w, h, 300, '#a8a8a8', 1, 3, rr); },
  bakso: (g, b, w, h, rr) => { g.fillStyle = '#a8907a'; g.fillRect(0, 0, w, h); dots(g, w, h, 500, () => `rgba(${rr() < 0.5 ? '120,95,75' : '200,180,160'},0.6)`, 0.6, 2, rr); dots(b, w, h, 900, () => (rr() < 0.5 ? '#606060' : '#a0a0a0'), 0.6, 2, rr); },
  roti: (g, b, w, h, rr) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9a5a24'); gr.addColorStop(0.5, '#c8843a'); gr.addColorStop(1, '#d8a058'); g.fillStyle = gr; g.fillRect(0, 0, w, h); dots(g, w, h, 300, 'rgba(90,45,15,0.3)', 1, 4, rr); dots(b, w, h, 500, '#5a5a5a', 1, 3, rr); },
  martabak: (g, b, w, h, rr) => { g.fillStyle = '#e8b45a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { const x = rr() * w, y = rr() * h, r = 3 + rr() * 10, c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, 'rgba(150,80,20,0.55)'); c.addColorStop(1, 'rgba(150,80,20,0)'); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); } dots(b, w, h, 400, '#666', 1, 4, rr); },
  tahu: (g, b, w, h, rr) => { g.fillStyle = '#d8a040'; g.fillRect(0, 0, w, h); dots(g, w, h, 600, () => `rgba(${rr() < 0.5 ? '160,100,30' : '250,210,120'},0.5)`, 0.6, 2.4, rr); dots(b, w, h, 1200, () => (rr() < 0.5 ? '#555' : '#aaa'), 0.6, 2.2, rr); },
  kerupuk: (g, b, w, h, rr) => { g.fillStyle = '#f4ead0'; g.fillRect(0, 0, w, h); dots(g, w, h, 300, 'rgba(200,170,110,0.4)', 1, 4, rr); dots(b, w, h, 300, '#ddd', 2, 6, rr); dots(b, w, h, 300, '#444', 1, 3, rr); },
  jagung: (g, b, w, h, rr) => { g.fillStyle = '#8a5a10'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 4; x < w; x += 8) { g.fillStyle = `hsl(${42 + rr() * 6},${80 + rr() * 15}%,${45 + rr() * 18}%)`; g.beginPath(); g.ellipse(x + 4, y + 4, 3.6, 3.4, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(60,20,0,0.5)'; g.beginPath(); g.arc(x + 4 + (rr() - 0.5) * 3, y + 4 + (rr() - 0.5) * 3, 1, 0, TAU); g.fill(); b.fillStyle = '#e0e0e0'; b.beginPath(); b.arc(x + 4, y + 4, 3.4, 0, TAU); b.fill(); } },
  mie: (g, b, w, h, rr) => { g.fillStyle = '#d8b060'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.strokeStyle = `hsl(42,${60 + rr() * 20}%,${55 + rr() * 20}%)`; g.lineWidth = 2; g.beginPath(); let x = rr() * w, y = rr() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rr() - 0.5) * 40; y += (rr() - 0.5) * 40; g.quadraticCurveTo(x + 10, y - 10, x, y); } g.stroke(); b.strokeStyle = '#ccc'; b.lineWidth = 2; b.stroke(); } },
  gulali: (g, b, w, h, rr) => { g.fillStyle = '#ffb8d8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.strokeStyle = `rgba(255,${200 + rr() * 55},${230 + rr() * 25},0.5)`; g.lineWidth = 1; g.beginPath(); const x = rr() * w, y = rr() * h; g.arc(x, y, 3 + rr() * 8, rr() * 6, rr() * 6 + 2); g.stroke(); } dots(b, w, h, 800, () => (rr() < 0.5 ? '#606060' : '#b0b0b0'), 1, 3, rr); },
};
export function matMasakan(kind, o = {}) {
  const key = 'f:' + kind; let t = CACHE.get(key);
  if (!t) { const rr = rng(kind.length * 17); t = texPair(key, 256, 256, (g, b, w, h) => FOOD[kind](g, b, w, h, rr)); }
  const mk = 'm:' + kind + (o.rep || 1); if (MATS.has(mk)) return MATS.get(mk);
  const map = t.map.clone(), bump = t.bump.clone(); map.needsUpdate = bump.needsUpdate = true; map.repeat.setScalar(o.rep || 1); bump.repeat.setScalar(o.rep || 1);
  const m = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: o.bump ?? 1.2, roughness: { sate: 0.45, martabak: 0.5, roti: 0.7, nasi: 0.8, mie: 0.45, gulali: 0.9 }[kind] ?? 0.6 });
  MATS.set(mk, m); return m;
}
// a lumpy heap (rice, fried rice) on a plate
function gundukan(r, h, seed) { const g = new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2); const p = g.attributes.position, rr = rng(seed); const ph = [rr() * 6, rr() * 6]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x); const k = 1 + 0.08 * Math.sin(a * 5 + ph[0]) + 0.05 * Math.sin(a * 11 + y * 6 + ph[1]); p.setXYZ(i, x * r * k, y * h * (0.9 + 0.1 * Math.sin(a * 3)), z * r * k); } g.computeVertexNormals(); return g; }
const PIRING_M = new THREE.MeshStandardMaterial({ color: '#f8f6f0', roughness: 0.25 });
export function piring(parent, pos, r = 0.13) { const pts = [[0, 0], [r * 0.6, 0], [r * 0.65, 0.008], [r * 0.95, 0.022], [r, 0.026], [r * 0.97, 0.028], [r * 0.6, 0.012], [0, 0.012]].map(([a, b]) => new THREE.Vector2(a, b)); return mesh(new THREE.LatheGeometry(pts, 28), PIRING_M, parent, pos); }
export function nasiGorengPiring(parent, pos, r = 0.13, seed = 1) {
  const g = group(parent, pos); piring(g, [0, 0, 0], r);
  mesh(gundukan(r * 0.62, r * 0.42, seed), matMasakan('nasigoreng', { rep: 1.5 }), g, [0, 0.012, 0]);
  const egg = mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.32, 0.008, 20), new THREE.MeshStandardMaterial({ color: '#fbf6e8', roughness: 0.4 }), g, [r * 0.15, r * 0.43, 0.01], [0.2, 0, 0.1]); mesh(new THREE.SphereGeometry(r * 0.12, 14, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f2a81c', roughness: 0.2 }), egg, [0, 0.003, 0]);
  for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(r * 0.35, 0.006, r * 0.12), new THREE.MeshStandardMaterial({ color: '#5aa04a' }), g, [-r * 0.7, 0.03, -r * 0.2 + i * r * 0.15], [0, i * 0.3, 0.2]);
  for (let i = 0; i < 4; i++) mesh(new THREE.CircleGeometry(r * 0.13, 10), new THREE.MeshStandardMaterial({ color: '#e8402a', side: THREE.DoubleSide }), g, [-r * 0.55 + i * 0.012, 0.03 + i * 0.002, r * 0.55], [-1.4, 0, 0], [1, 1, 1], false);
  mesh(new THREE.CircleGeometry(r * 0.35, 18), matMasakan('kerupuk'), g, [r * 0.55, 0.06, -r * 0.4], [-0.6, 0.4, 0], [1, 1, 1], false);
  return g;
}
export function nasiPutih(parent, pos, r = 0.13, seed = 2) { const g = group(parent, pos); piring(g, [0, 0, 0], r); mesh(gundukan(r * 0.55, r * 0.5, seed), matMasakan('nasi', { rep: 1.4 }), g, [0, 0.012, 0]); return g; }
export function mangkukBakso(parent, pos, r = 0.11, seed = 3) {
  const g = group(parent, pos); const rr = rng(seed);
  const pts = [[0, 0], [r * 0.5, 0], [r * 0.55, 0.01], [r * 0.9, r * 0.45], [r, r * 0.72], [r * 0.95, r * 0.74], [r * 0.86, r * 0.48], [r * 0.45, r * 0.08], [0, r * 0.08]].map(([a, b]) => new THREE.Vector2(a, b)); mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshStandardMaterial({ color: '#f8f4ea', roughness: 0.2 }), g);
  mesh(new THREE.TorusGeometry(r * 0.97, 0.004, 6, 32), new THREE.MeshStandardMaterial({ color: '#c8402a' }), g, [0, r * 0.7, 0], [Math.PI / 2, 0, 0]);
  mesh(new THREE.CircleGeometry(r * 0.9, 28), new THREE.MeshPhysicalMaterial({ color: '#c89a5a', roughness: 0.05, transmission: 0.2, transparent: true, opacity: 0.88, clearcoat: 1 }), g, [0, r * 0.58, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], false);
  mesh(new THREE.TorusGeometry(r * 0.35, r * 0.12, 8, 20), matMasakan('mie', { rep: 0.6 }), g, [-r * 0.2, r * 0.55, r * 0.1], [Math.PI / 2, 0, 0], [1, 1, 0.5]);
  const bm = matMasakan('bakso'); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; buahLike(g, bm, [Math.cos(a) * r * 0.42, r * 0.6, Math.sin(a) * r * 0.42], r * 0.25, rr); }
  for (let i = 0; i < 10; i++) mesh(new THREE.CircleGeometry(r * 0.05, 6), new THREE.MeshStandardMaterial({ color: i % 2 ? '#4a9a3a' : '#e8d8a0', side: THREE.DoubleSide }), g, [(rr() - 0.5) * r * 1.2, r * 0.6 + 0.002, (rr() - 0.5) * r * 1.2], [-Math.PI / 2, 0, 0], [1, 1, 1], false);
  return g;
}
function buahLike(g, m, p, s, rr) { return mesh(lumpy(1, 0.07, rr() * 20), m, g, p, [0, 0, 0], [s, s, s]); }
// a smooth sphere with lumps that keep the surface closed (noise from the position, so seam vertices move together)
function lumpy(r, amt, seed) { const g = new THREE.SphereGeometry(r, 18, 12), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const n = Math.sin(v.x * 7 + seed) * Math.sin(v.y * 6 + seed * 1.7) * Math.sin(v.z * 8 + seed * 0.6) + 0.5 * Math.sin(v.x * 15 + v.z * 11 + seed); v.multiplyScalar(r * (1 + amt * n)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
const TUSUK_M = new THREE.MeshStandardMaterial({ color: '#d8b888', roughness: 0.9 });
export function tusukSate(parent, pos, rot = [0, 0, 0], n = 4, s = 1) {
  const g = group(parent, pos); g.rotation.set(...rot); g.scale.setScalar(s); mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.3, 4), TUSUK_M, g, [0, 0, 0], [0, 0, Math.PI / 2]);
  const sm = matMasakan('sate'), rr = rng(Math.round(pos[0] * 100 + pos[2] * 37));
  for (let k = 0; k < n; k++) { const geo = lumpy(0.018, 0.28, k * 3 + rr() * 9); geo.scale(1.25, 1, 1); geo.computeVertexNormals(); mesh(geo, sm, g, [-0.07 + k * 0.034, 0, 0], [rr() * 3, rr() * 3, rr() * 3]); }
  return g;
}
export function piringSate(parent, pos, n = 5) { const g = group(parent, pos); piring(g, [0, 0, 0], 0.14); for (let i = 0; i < n; i++) tusukSate(g, [0, 0.03 + (i % 2) * 0.012, -0.06 + i * 0.03], [0, 0.1 * (i - 2), 0], 4); mesh(new THREE.CircleGeometry(0.05, 18), new THREE.MeshStandardMaterial({ color: '#8a4a1a', roughness: 0.3 }), g, [0.07, 0.03, 0.06], [-Math.PI / 2, 0, 0], [1, 1, 1], false); return g; }
export function martabak(parent, pos, r = 0.14) { const g = group(parent, pos); mesh(new THREE.BoxGeometry(r * 1.6, 0.012, r * 1.6), new THREE.MeshStandardMaterial({ color: '#f4efe0', roughness: 0.9 }), g, [0, 0.006, 0]); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const b = mesh(new RoundedSlab(r * 0.7, 0.04, r * 0.45), matMasakan('martabak', { rep: 0.6 }), g, [-r * 0.36 + i * r * 0.72, 0.035, -r * 0.48 + j * r * 0.48]); b.rotation.y = (i + j) * 0.02; } return g; }
class RoundedSlab extends THREE.BoxGeometry { constructor(w, h, d) { super(w, h, d, 4, 2, 4); const p = this.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const x = p.getX(i) / (w / 2), z = p.getZ(i) / (d / 2); p.setY(i, y - (x * x * x * x + z * z * z * z) * h * 0.25); } } this.computeVertexNormals(); } }
export function tahuGoreng(parent, pos, n = 6) { const g = group(parent, pos); const m = matMasakan('tahu', { rep: 0.4 }); const rr = rng(n * 7); for (let i = 0; i < n; i++) { const s = 0.03 + rr() * 0.006; const b = mesh(new RoundedSlab(s * 1.4, s, s * 1.4), m, g, [(i % 3 - 1) * 0.05, Math.floor(i / 3) * 0.03 + 0.015, ((i * 5) % 3 - 1) * 0.04]); b.rotation.set(rr() * 0.3, rr() * 3, rr() * 0.3); } return g; }
export function roti(parent, pos, s = 1) { const g = group(parent, pos); const geo = new THREE.SphereGeometry(0.06, 18, 12); geo.scale(1.6, 0.75, 1); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.03) p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 60) * 0.004); geo.computeVertexNormals(); mesh(geo, matMasakan('roti', { rep: 1 }), g, [0, 0.03, 0], [0, 0, 0], [s, s, s]); return g; }
export function jagungBakar(parent, pos, rot = [0, 0, 0]) { const g = group(parent, pos); g.rotation.set(...rot); mesh(new THREE.CapsuleGeometry(0.03, 0.16, 6, 14), matMasakan('jagung', { rep: 1, bump: 2 }), g, [0, 0, 0], [0, 0, Math.PI / 2]); mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 4), TUSUK_M, g, [0.15, 0, 0], [0, 0, Math.PI / 2]); return g; }
export function gulali(parent, pos) { const g = group(parent, pos); mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.3, 4), TUSUK_M, g, [0, 0.15, 0]); const geo = lumpy(0.1, 0.14, 5); geo.scale(1, 1.15, 1); mesh(geo, matMasakan('gulali', { bump: 2 }), g, [0, 0.38, 0]); return g; }

// --- Padang dishes, noodles, cakes and pastries for the restaurant, kitchen, cafe and bakery ---
const LAUK_T = {
  rendang: ['#4a2210', '#6a3418', '#2a1208'], gulai: ['#e8a83a', '#f2c45a', '#c8802a'], balado: ['#c8281a', '#e8482a', '#8a1a10'],
  daunubi: ['#2a5a1a', '#3e7a2a', '#1a4012'], ayampop: ['#f0dcc0', '#e8c8a0', '#fff0dc'], dendeng: ['#3a1a10', '#5a2a18', '#8a3a20'],
  krim: ['#fff4ec', '#ffe8f0', '#f8dce4'], cokelat: ['#4a2818', '#5a3020', '#2a1408'], kuahmerah: ['#b8301a', '#d8482a', '#f07a3a'],
};
function lukTex(kind) {
  const [a, b, c] = LAUK_T[kind]; const rr = rng(kind.length * 5);
  return texPair('l:' + kind, 128, 128, (g, bm, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); dots(g, w, h, 300, () => (rr() < 0.5 ? b : c), 1, 6, rr); dots(g, w, h, 80, 'rgba(255,240,200,0.25)', 0.5, 1.5, rr); dots(bm, w, h, 500, () => (rr() < 0.5 ? '#555' : '#bbb'), 1, 5, rr); });
}
export function matLauk(kind) { const k = 'ml:' + kind; if (MATS.has(k)) return MATS.get(k); const t = lukTex(kind); const m = new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 1.5, roughness: kind === 'gulai' || kind === 'balado' || kind === 'kuahmerah' ? 0.25 : 0.6 }); MATS.set(k, m); return m; }
// a plate (or a stack of small plates) piled with one Padang dish
export function laukPiring(parent, pos, kind, r = 0.13, seed = 1) {
  const g = group(parent, pos), rr = rng(seed * 13 + kind.length); piring(g, [0, 0, 0], r); const m = matLauk(kind);
  if (kind === 'gulai' || kind === 'balado') mesh(new THREE.CircleGeometry(r * 0.78, 24), m, g, [0, 0.014, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], false);
  const n = kind === 'daunubi' ? 1 : 6 + Math.floor(rr() * 3);
  if (kind === 'daunubi') mesh(gundukan(r * 0.6, r * 0.35, seed), m, g, [0, 0.012, 0]);
  else for (let i = 0; i < n; i++) { const a = i / n * TAU + rr(), d = rr() * r * 0.45, s = r * (kind === 'dendeng' ? 0.28 : 0.2) * (0.8 + rr() * 0.4); const c = mesh(lumpy(1, 0.25, i + seed), kind === 'balado' && i % 2 ? M_TELUR : m, g, [Math.cos(a) * d, 0.02 + s * 0.4 + (i > 4 ? s * 0.6 : 0), Math.sin(a) * d], [rr() * 3, rr() * 3, 0], [s, s * (kind === 'dendeng' ? 0.25 : 0.7), s * 0.9]); c.castShadow = true; }
  return g;
}
const M_TELUR = new THREE.MeshStandardMaterial({ color: '#f4ece0', roughness: 0.35 });
// noodles in a spicy red broth
export function mangkukMie(parent, pos, r = 0.11, seed = 4) {
  const g = mangkukBakso(parent, pos, r, seed); const broth = g.children.find(c => c.material && c.material.transmission !== undefined && c.geometry.type === 'CircleGeometry'); if (broth) broth.material = new THREE.MeshPhysicalMaterial({ color: '#c8401a', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.92 });
  return g;
}
// a fruit bowl: real fruit shapes and skins
export function mangkukBuah(parent, pos, r = 0.16, seed = 2) {
  const g = group(parent, pos), rr = rng(seed); const pts = [[0, 0], [r * 0.4, 0], [r * 0.9, r * 0.35], [r, r * 0.45], [r * 0.95, r * 0.46], [r * 0.85, r * 0.37], [r * 0.38, r * 0.06], [0, r * 0.06]].map(([a, b]) => new THREE.Vector2(a, b)); mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshStandardMaterial({ color: '#e8dcc8', roughness: 0.3 }), g);
  const kinds = [['apel', '#c8281a'], ['jeruk', '#f08a1c'], ['apel', '#9ac03a'], ['jeruk', '#f2a82a'], ['tomat', '#d83a2a']];
  for (let i = 0; i < 7; i++) { const [k, c] = kinds[i % kinds.length], a = i / 6 * TAU, d = i < 6 ? r * 0.5 : 0; buah(g, k, c, [Math.cos(a) * d, r * 0.38 + (i < 6 ? 0 : r * 0.3), Math.sin(a) * d], r * 0.3, [rr(), rr() * 3, rr()]); }
  const bn = group(g, [0, r * 0.75, 0]); bn.rotation.set(0.3, 0.5, 0.2); for (let i = 0; i < 3; i++) buah(bn, 'pisang', '#f2d03a', [0, i * 0.012, (i - 1) * 0.03], 0.045, [0, (i - 1) * 0.15, 0]);
  return g;
}
// a layered cake with piped cream, strawberries, candles optional
export function kueTart(parent, pos, r = 0.16, o = {}) {
  const g = group(parent, pos); mesh(new THREE.CylinderGeometry(r * 1.25, r * 1.25, 0.01, 28), new THREE.MeshStandardMaterial({ color: '#f8f6f0', roughness: 0.3 }), g, [0, 0.005, 0]);
  const body = matLauk(o.rasa || 'krim'), h = r * 0.9; mesh(new THREE.CylinderGeometry(r, r, h, 32), body, g, [0, 0.01 + h / 2, 0]);
  if (o.lapis !== false) mesh(new THREE.CylinderGeometry(r * 1.005, r * 1.005, h * 0.12, 32, 1, true), matLauk(o.rasa === 'cokelat' ? 'krim' : 'cokelat'), g, [0, 0.01 + h * 0.5, 0]);
  const cream = new THREE.MeshStandardMaterial({ color: o.krim || '#fff8f0', roughness: 0.55 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; const c = mesh(new THREE.ConeGeometry(r * 0.09, r * 0.16, 7), cream, g, [Math.cos(a) * r * 0.85, 0.01 + h + r * 0.06, Math.sin(a) * r * 0.85]); c.rotation.y = a * 3; mesh(new THREE.SphereGeometry(r * 0.08, 8, 6), cream, g, [Math.cos(a) * r * 1.0, 0.02, Math.sin(a) * r * 1.0]); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.2; buah(g, 'tomat', '#d8202a', [Math.cos(a) * r * 0.5, 0.01 + h + r * 0.1, Math.sin(a) * r * 0.5], r * 0.1); }
  return g;
}
export function cupcake(parent, pos, s = 1, col = '#ffc8d8') { const g = group(parent, pos); g.scale.setScalar(s); mesh(new THREE.CylinderGeometry(0.035, 0.026, 0.04, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#e8c8a0', side: THREE.DoubleSide, roughness: 0.8 }), g, [0, 0.02, 0]); const top = lumpy(0.038, 0.12, 3); top.scale(1, 0.8, 1); mesh(top, new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 }), g, [0, 0.05, 0]); buah(g, 'tomat', '#d8202a', [0, 0.085, 0], 0.01); return g; }
export function croissant(parent, pos, rotY = 0) { const g = group(parent, pos); g.rotation.y = rotY; const geo = new THREE.TorusGeometry(0.05, 0.022, 10, 18, Math.PI * 1.1); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)); const k = 0.55 + 0.45 * Math.sin(Math.max(0, Math.min(Math.PI, a + 0.05))) + 0.08 * Math.sin(a * 14); p.setZ(i, p.getZ(i) * k); } geo.computeVertexNormals(); mesh(geo, matMasakan('roti', { rep: 0.5 }), g, [0, 0.02, 0], [Math.PI / 2, 0, 0]); return g; }
export function cangkirKopi(parent, pos) { const g = group(parent, pos); mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.008, 20), PIRING_M, g, [0, 0.004, 0]); mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.06, 18, 1, true), new THREE.MeshStandardMaterial({ color: '#f8f6f0', roughness: 0.25, side: THREE.DoubleSide }), g, [0, 0.038, 0]); mesh(new THREE.CircleGeometry(0.038, 18), new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.15 }), g, [0, 0.062, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], false); mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 12), PIRING_M, g, [0.045, 0.04, 0]); return g; }
