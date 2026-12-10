// kendaraan.js — detailed vehicles (cars, taxi, police, pickup, van/angkot, ambulance, bus, truck, fire truck,
// tram/train, scooter, bicycle, becak, boats, plane, helicopter).
// Every builder makes the vehicle along +Z (front at +Z), wheels on y=0, and returns a group with
// userData = { roda: [wheel groups, spin on x], atap: roof height, panjang: length }.
import { THREE, RoundedBoxGeometry, M, mesh, group, canvasTex } from './core.js';

const PI = Math.PI, V2 = (x, y) => new THREE.Vector2(x, y);
const _c = new Map();
const mc = (k, f) => { if (!_c.has(k)) _c.set(k, f()); return _c.get(k); };

// ---------- materials ----------
export const cat = (c, o = {}) => mc('cat' + c + JSON.stringify(o), () => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.34, metalness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.18 }, o)));
const doff = (c) => mc('doff' + c, () => M(c, { roughness: 0.85 }));
const krom = () => mc('krom', () => M('#d9dce0', { roughness: 0.18, metalness: 0.95 }));
const besi = () => mc('besi', () => M('#5d6168', { roughness: 0.5, metalness: 0.7 }));
const karet = () => mc('karet', () => M('#17171a', { roughness: 0.92 }));
const plastik = () => mc('plastik', () => M('#202226', { roughness: 0.65 }));
const rongga = () => mc('rongga', () => M('#0d0e10', { roughness: 1 }));
const kaca = () => mc('kaca', () => new THREE.MeshPhysicalMaterial({ color: '#1a2633', roughness: 0.04, metalness: 0.55, clearcoat: 1, envMapIntensity: 1.4 }));
const kacaBening = () => mc('kacaB', () => new THREE.MeshPhysicalMaterial({ color: '#9fc4d8', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
const lampu = (c = '#fff6dc', k = 0.9) => mc('lampu' + c + k, () => M(c, { emissive: c, emissiveIntensity: k, roughness: 0.2 }));
const kayu = (c = '#8b5a3c') => mc('kayu' + c, () => new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + (i % 5) * 0.02})`; g.fillRect(0, (i * 37) % h, w, 1 + (i % 3)); } for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * 32, w, 2); } }), roughness: 0.8 }));
const teksMat = (key, w, h, draw, basic = false) => mc('tx' + key, () => { const t = canvasTex(w, h, draw); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return basic ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }); });

// ---------- primitives ----------
const bx = (p, w, h, d, m, pos, rot = [0, 0, 0], r = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d), m, p, pos, rot);
const cy = (p, r1, r2, h, m, pos, rot = [0, 0, 0], seg = 16) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m, p, pos, rot);
const bola = (p, r, m, pos, s = [1, 1, 1]) => mesh(new THREE.SphereGeometry(r, 14, 10), m, p, pos, [0, 0, 0], s);
const _up = new THREE.Vector3(0, 1, 0);
export function tabung(p, a, b, r, m, seg = 8) { // cylinder from point a to point b
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const o = mesh(new THREE.CylinderGeometry(r, r, L, seg), m, p, [0, 0, 0]); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(_up, d.normalize()); return o;
}
// plane facing an outward normal n=[nz,ny] in the (z,y) side plane, centred at c=[z,y]
function panel(p, w, h, m, x, c, n) { const o = mesh(new THREE.PlaneGeometry(w, h), m, p, [x, c[1], c[0]], [Math.atan2(-n[1], n[0]), 0, 0], [1, 1, 1], false); return o; }
function sisi(p, shape2d, x, m) { // flat polygon on the side face (+x or -x), points [[z,y]...]
  const s = new THREE.Shape(shape2d.map(([z, y]) => V2(z, y))); const o = mesh(new THREE.ShapeGeometry(s), m, p, [x, 0, 0], [0, x > 0 ? PI / 2 : -PI / 2, 0], [1, 1, 1], false);
  if (x > 0) o.scale.x = -1; o.material.side = THREE.DoubleSide; return o;
}

// side-profile body: pts = silhouette from the front-bottom, over the top, to the rear-bottom ([z,y]);
// the bottom edge is generated with wheel arches at wheel z positions.
function badan(p, pts, W, m, o = {}) {
  const { yb = 0.3, roda = [], rr = 0.34, bev = 0.05 } = o;
  const s = new THREE.Shape(); const z0 = pts[pts.length - 1][0], z1 = pts[0][0];
  s.moveTo(z0, yb);
  for (const zw of [...roda].sort((a, b) => a - b)) { const ra = rr * 1.18; s.lineTo(zw - ra, yb); s.lineTo(zw - ra, Math.max(yb, rr)); s.absarc(zw, rr, ra, PI, 0, true); s.lineTo(zw + ra, yb); }
  s.lineTo(z1, yb); for (const q of pts) q.length === 4 ? s.quadraticCurveTo(q[0], q[1], q[2], q[3]) : s.lineTo(q[0], q[1]);
  s.lineTo(z0, yb);
  const g = new THREE.ExtrudeGeometry(s, { depth: W - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -(W - 2 * bev) / 2); g.rotateY(-PI / 2); g.computeVertexNormals();
  const b = mesh(g, m, p); b.scale.x = -1; // rotateY(-PI/2) mirrors handedness: flip back
  // dark wheel wells
  for (const zw of roda) cy(p, rr * 1.16, rr * 1.16, W - 0.12, rongga(), [0, rr, zw], [0, 0, PI / 2], 18);
  return b;
}

// ---------- wheels ----------
const geoBan = (r, w) => mc(`ban${r}_${w}`, () => { const ri = r * 0.64; const pts = [V2(ri, -w / 2), V2(r * 0.9, -w / 2), V2(r * 0.985, -w * 0.38), V2(r, -w * 0.15), V2(r, w * 0.15), V2(r * 0.985, w * 0.38), V2(r * 0.9, w / 2), V2(ri, w / 2)]; return new THREE.LatheGeometry(pts, 28); });
export function roda(p, x, z, r, w, o = {}) {
  const R = group(p, [x, o.y ?? r, z]); const sd = Math.sign(x) || 1;
  mesh(geoBan(r, w), karet(), R, [0, 0, 0], [0, 0, PI / 2]);
  cy(R, r * 0.64, r * 0.64, w * 0.82, o.velg ? cat(o.velg, { metalness: 0.6 }) : besi(), [0, 0, 0], [0, 0, PI / 2], 20);
  const f = group(R, [sd * w * 0.42, 0, 0]); const vm = o.velg ? cat(o.velg, { metalness: 0.6 }) : krom();
  mesh(new THREE.TorusGeometry(r * 0.6, r * 0.045, 6, 24), vm, f, [0, 0, 0], [0, PI / 2, 0]);
  const n = o.jari ?? 6; for (let i = 0; i < n; i++) { const a = group(f); a.rotation.x = (i / n) * PI * 2; bx(a, 0.03, r * 0.46, r * 0.13, vm, [0, r * 0.33, 0]); }
  cy(f, r * 0.17, r * 0.2, 0.05, vm, [0, 0, 0], [0, 0, PI / 2], 12); cy(f, r * 0.07, r * 0.07, 0.07, besi(), [sd * 0.01, 0, 0], [0, 0, PI / 2], 8);
  (p.userData.roda ||= []).push(R); return R;
}
// spoked thin wheel (bicycle / becak / motorbike)
export function rodaJari(p, z, r, o = {}) {
  const R = group(p, [o.x || 0, o.y ?? r, z]);
  mesh(new THREE.TorusGeometry(r - 0.025, 0.028, 8, 32), karet(), R, [0, 0, 0], [0, PI / 2, 0]);
  mesh(new THREE.TorusGeometry(r - 0.06, 0.012, 6, 32), o.velg ? cat(o.velg) : krom(), R, [0, 0, 0], [0, PI / 2, 0]);
  const n = o.jari ?? 18; const sm = mc('jari', () => M('#cfd3d8', { metalness: 0.9, roughness: 0.3 }));
  for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, sx = (i % 2 ? 1 : -1) * 0.025; tabung(R, [sx, 0, 0], [0, Math.cos(a) * (r - 0.06), Math.sin(a) * (r - 0.06)], 0.004, sm, 4); }
  cy(R, 0.03, 0.03, 0.09, krom(), [0, 0, 0], [0, 0, PI / 2], 10);
  (p.userData.roda ||= []).push(R); return R;
}

// ---------- shared details ----------
function plat(p, pos, teks = 'BA 3D AAN', rotY = 0) {
  const m = teksMat('plat' + teks, 256, 64, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#111'; g.font = 'bold 38px sans-serif'; g.textAlign = 'center'; g.fillText(teks, w / 2, 46); });
  return mesh(new THREE.PlaneGeometry(0.52, 0.13), m, p, pos, [0, rotY, 0], [1, 1, 1], false);
}
function kaca3(p, W, a, b, inset = 0.14, m = kaca()) { // glass plane on the slope a->b ([z,y]), outward normal pointing up/out
  const dz = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dz, dy); let n = [dy / L, -dz / L]; if (n[1] < 0 || (Math.abs(n[1]) < 0.05 && n[0] * (a[0] + b[0]) < 0)) n = [-n[0], -n[1]];
  return panel(p, W - inset * 2, L - 0.1, m, 0, [(a[0] + b[0]) / 2 + n[0] * 0.075, (a[1] + b[1]) / 2 + n[1] * 0.075], n);
}
function cermin(p, x, y, z) { const sd = Math.sign(x); tabung(p, [sd * (Math.abs(x) - 0.12), y - 0.04, z], [x, y, z - 0.04], 0.018, plastik()); bx(p, 0.06, 0.13, 0.2, plastik(), [x + sd * 0.03, y + 0.02, z - 0.05], [0, -sd * 0.25, 0], 0.03); }
function gagang(p, x, y, z) { bx(p, 0.03, 0.035, 0.16, krom(), [x, y, z], [0, 0, 0], 0.012); }
function garis(p, x, pts, t = 0.012) { for (let i = 0; i < pts.length - 1; i++) { const [z1, y1] = pts[i], [z2, y2] = pts[i + 1]; const L = Math.hypot(z2 - z1, y2 - y1); bx(p, 0.006, L, t, rongga(), [x, (y1 + y2) / 2, (z1 + z2) / 2], [Math.atan2(z2 - z1, y2 - y1), 0, 0]); } }
function lampuDepan(p, x, y, z, w = 0.34, h = 0.16, c = '#fff6dc') { const g = group(p, [x, y, z]); bx(g, w + 0.03, h + 0.03, 0.06, plastik(), [0, 0, -0.02], [0, 0, 0], 0.03); bx(g, w, h, 0.05, lampu(c, 1.1), [0, 0, 0.01], [0, 0, 0], 0.03); bola(g, h * 0.32, krom(), [w * 0.2, 0, 0.02]); return g; }
function lampuBelakang(p, x, y, z, w = 0.3, h = 0.16) { const g = group(p, [x, y, z]); bx(g, w, h, 0.05, lampu('#ff2a2a', 0.8), [0, 0, 0], [0, 0, 0], 0.025); bx(g, w * 0.35, h * 0.9, 0.052, lampu('#ffa22a', 0.5), [-Math.sign(x) * w * 0.3, 0, 0.001], [0, 0, 0], 0.02); return g; }
function gril(p, y, z, w, h) { const g = group(p, [0, y, z]); bx(g, w, h, 0.06, rongga(), [0, 0, 0], [0, 0, 0], 0.03); for (let i = 0; i < 4; i++) bx(g, w * 0.94, 0.018, 0.02, krom(), [0, -h / 2 + (i + 0.5) * h / 4, 0.03]); bx(g, w + 0.04, h + 0.04, 0.03, krom(), [0, 0, -0.01], [0, 0, 0], 0.02); return g; }
function penumpang(p, pos, seed = 0) { // a seated passenger silhouette (bus/tram interiors)
  const cols = ['#c0392b', '#2f5d82', '#e9b44c', '#6b8f5a', '#f4f1ea', '#8a4f7d', '#3b3b3b']; const g = group(p, pos);
  bx(g, 0.36, 0.5, 0.24, doff(cols[seed % 7]), [0, 0.28, 0], [0, 0, 0], 0.1); bola(g, 0.11, doff(['#f1c9a5', '#d9a47c', '#a86d48'][seed % 3]), [0, 0.63, 0]); bola(g, 0.115, doff(['#1b1b1e', '#3b2618', '#2b2b2b'][seed % 3]), [0, 0.67, -0.02], [1, 0.8, 1]); return g;
}

// =====================================================================================
// CARS
// =====================================================================================
const BENTUK = {
  sedan: { L: 4.5, W: 1.78, r: 0.33, rz: [1.42, -1.38], pts: [[2.25, 0.42], [2.3, 0.62, 2.22, 0.76], [1.15, 0.9], [0.32, 1.38], [-0.88, 1.4], [-1.6, 0.99], [-2.12, 0.96], [-2.3, 0.78, -2.27, 0.42]], gh: [[1.1, 0.93], [0.36, 1.33], [-0.86, 1.35], [-1.52, 1.0]] },
  hatch: { L: 3.9, W: 1.72, r: 0.31, rz: [1.25, -1.2], pts: [[1.95, 0.42], [2.0, 0.62, 1.92, 0.76], [1.05, 0.92], [0.25, 1.42], [-1.45, 1.44], [-1.88, 1.0], [-1.98, 0.8, -1.95, 0.42]], gh: [[1.0, 0.95], [0.3, 1.38], [-1.38, 1.4], [-1.78, 1.0]] },
  suv: { L: 4.6, W: 1.86, r: 0.38, rz: [1.45, -1.45], pts: [[2.3, 0.5], [2.35, 0.8, 2.25, 0.98], [1.2, 1.08], [0.55, 1.68], [-2.05, 1.72], [-2.28, 1.1], [-2.32, 0.6, -2.3, 0.5]], gh: [[1.15, 1.12], [0.6, 1.62], [-1.98, 1.66], [-2.18, 1.12]], yb: 0.4 },
  van: { L: 4.3, W: 1.7, r: 0.33, rz: [1.35, -1.35], pts: [[2.15, 0.42], [2.2, 0.9], [2.0, 1.05], [1.75, 1.85], [1.5, 1.98], [-2.05, 1.98], [-2.15, 1.85], [-2.17, 0.42]], gh: [[1.95, 1.12], [1.72, 1.82], [-1.98, 1.85], [-2.05, 1.12]] },
};
export function mobil(p, o = {}) {
  const jenis = BENTUK[o.jenis] ? o.jenis : 'sedan'; const B = BENTUK[jenis]; const g = group(p); g.userData.roda = [];
  const warna = o.warna || '#2f5d82', m = cat(warna); const W = B.W, yb = B.yb || 0.3, hw = W / 2;
  badan(g, B.pts.map(q => q.slice()), W, m, { yb, roda: B.rz, rr: B.r });
  // glass: windscreen, rear, side windows with a B-pillar
  const [bf, tf, tr, br] = B.gh; kaca3(g, W, bf, tf); kaca3(g, W, br, tr);
  const roofY = (z) => tf[1] + (tr[1] - tf[1]) * (tf[0] - z) / (tf[0] - tr[0]), beltY = (z) => bf[1] + (br[1] - bf[1]) * (bf[0] - z) / (bf[0] - br[0]);
  const zp = jenis === 'van' ? [0.9, -0.4] : [(tf[0] + tr[0]) / 2 - 0.05];
  const win = (za, zb) => { const pts = []; const i = 0.07; const z1 = Math.min(za, bf[0] - i * 2), z2 = Math.max(zb, br[0] + i * 2);
    const topF = Math.min(z1, tf[0]), topR = Math.max(z2, tr[0]);
    pts.push([z1, beltY(z1) + i]); if (z1 > tf[0]) pts.push([tf[0] - 0.02, roofY(tf[0]) - i]); else pts.push([z1, roofY(z1) - i]);
    if (z2 < tr[0]) pts.push([tr[0] + 0.02, roofY(tr[0]) - i]); else pts.push([z2, roofY(z2) - i]); pts.push([z2, beltY(z2) + i]);
    if (z1 > tf[0]) { const k = (z1 - tf[0]) / (bf[0] - tf[0]); pts[1] = [tf[0] + (bf[0] - tf[0]) * Math.min(k, 0.08), roofY(tf[0]) - i]; pts.splice(1, 0, [z1 - 0.02, beltY(z1) + i + 0.02]); }
    if (z2 < tr[0]) { pts.splice(pts.length - 1, 0, [z2 + 0.02, beltY(z2) + i + 0.02]); }
    return pts.map(([z, y]) => [z, y]); };
  const segs = []; let za = bf[0]; for (const z of zp) { segs.push([za, z + 0.06]); za = z - 0.06; } segs.push([za, br[0]]);
  for (const sd of [-1, 1]) for (const [a, b] of segs) sisi(g, clipWin(B.gh, a, b), sd * (hw + 0.006), kaca());
  // door seams, handles, mirrors
  for (const sd of [-1, 1]) { const x = sd * (hw + 0.004); const zs = jenis === 'van' ? [1.0, -0.45] : [bf[0] + 0.02, zp[0], jenis === 'hatch' ? -1.0 : -1.15];
    for (const z of zs) garis(g, x, [[z, yb + 0.12], [z, beltY(Math.min(z, bf[0])) + 0.02]]); garis(g, x, [[zs[0], yb + 0.12], [zs[zs.length - 1], yb + 0.12]]);
    for (const z of zs.slice(0, -1)) gagang(g, x + sd * 0.01, beltY(z) - 0.08, z - 0.22); cermin(g, sd * (hw + 0.14), bf[1] + 0.05, bf[0] - 0.12); }
  // front & rear details
  const zf = B.pts[0][0] + 0.06, zr = B.pts[B.pts.length - 1][0] - 0.06, yl = jenis === 'van' ? 0.78 : (B.pts[1][1] + yb) / 2 + 0.12;
  for (const sd of [-1, 1]) { lampuDepan(g, sd * (hw - 0.32), yl + (jenis === 'van' ? 0 : 0.06), zf - 0.03, 0.36, 0.15); lampuBelakang(g, sd * (hw - 0.22), yl + 0.12, zr + 0.01).rotation.y = PI; }
  gril(g, yl - 0.04, zf - 0.01, W * 0.38, 0.16);
  bx(g, W + 0.08, 0.16, 0.18, plastik(), [0, yb + 0.1, zf - 0.07], [0, 0, 0], 0.07); bx(g, W + 0.08, 0.16, 0.18, plastik(), [0, yb + 0.1, zr + 0.07], [0, 0, 0], 0.07);
  plat(g, [0, yb + 0.12, zf + 0.025], o.plat); plat(g, [0, yb + 0.32, zr - 0.012], o.plat, PI);
  cy(g, 0.035, 0.035, 0.18, krom(), [hw - 0.4, yb + 0.02, zr - 0.04], [PI / 2, 0, 0], 10);
  // wipers + antenna
  for (const sd of [-1, 1]) tabung(g, [sd * 0.05, bf[1] + 0.07, bf[0] - 0.03], [sd * 0.05 - 0.45, bf[1] + 0.12, bf[0] - 0.12], 0.008, plastik(), 4);
  const top = Math.max(tf[1], tr[1]) + 0.06; tabung(g, [0.3, top, tr[0] + 0.15], [0.32, top + 0.25, tr[0] + 0.05], 0.006, plastik(), 4);
  for (const zw of B.rz) for (const sd of [-1, 1]) roda(g, sd * (hw - 0.13), zw, B.r, 0.24, { velg: o.velg });
  g.userData.atap = top; g.userData.panjang = B.L; g.userData.lebar = W;
  if (o.lampuMalam !== false) { /* emissive lamps already glow at night */ }
  return g;
}
// clip the greenhouse quad (bf,tf,tr,br) to z in [b,a] and inset a little: a side-window polygon
function clipWin(gh, a, b, ins = 0.07) {
  let poly = gh.map(q => q.slice()); const clip = (pl, keep, zc) => { const out = []; for (let i = 0; i < pl.length; i++) { const P = pl[i], Q = pl[(i + 1) % pl.length]; const pin = keep(P[0]), qin = keep(Q[0]); if (pin) out.push(P); if (pin !== qin) { const t = (zc - P[0]) / (Q[0] - P[0]); out.push([zc, P[1] + (Q[1] - P[1]) * t]); } } return out; };
  poly = clip(poly, z => z <= a, a); poly = clip(poly, z => z >= b, b);
  const cz = poly.reduce((s, q) => s + q[0], 0) / poly.length, cyy = poly.reduce((s, q) => s + q[1], 0) / poly.length;
  return poly.map(([z, y]) => { const dz = z - cz, dy = y - cyy, L = Math.hypot(dz, dy) || 1; return [z - dz / L * ins, y - dy / L * ins]; });
}
export function taksi(p, o = {}) { const g = mobil(p, Object.assign({ warna: '#3a8fd1', plat: 'BA 1 TX' }, o)); const t = g.userData.atap;
  const m = teksMat('taksi', 128, 48, (c, w, h) => { c.fillStyle = '#f7f4e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b3b6b'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.fillText('TAKSI', w / 2, 36); }, true);
  const s = group(g, [0, t + 0.09, -0.3]); bx(s, 0.62, 0.18, 0.24, M('#f7f4e8'), [0, 0, 0], [0, 0, 0], 0.05); for (const sd of [-1, 1]) mesh(new THREE.PlaneGeometry(0.56, 0.15), m, s, [0, 0, sd * 0.125], [0, sd > 0 ? 0 : PI, 0], [1, 1, 1], false); return g; }
export function polisi(p, o = {}, dyn) { const g = mobil(p, Object.assign({ warna: '#f4f4f2', plat: 'POLRI 3D' }, o)); const W = g.userData.lebar;
  for (const sd of [-1, 1]) { sisi(g, [[1.9, 0.62], [-2.1, 0.62], [-2.1, 0.74], [1.9, 0.74]], sd * (W / 2 + 0.007), cat('#1b1b1e')); sisi(g, [[1.9, 0.56], [-2.1, 0.56], [-2.1, 0.6], [1.9, 0.6]], sd * (W / 2 + 0.007), cat('#2a5bd7')); }
  const t = g.userData.atap; const lb = group(g, [0, t + 0.05, -0.2]); bx(lb, 1.1, 0.08, 0.26, plastik(), [0, 0, 0], [0, 0, 0], 0.03);
  const L = [bx(lb, 0.48, 0.12, 0.24, lampu('#3b7bff', 1.6), [0.27, 0.08, 0], [0, 0, 0], 0.04), bx(lb, 0.48, 0.12, 0.24, lampu('#ff3b3b', 1.6), [-0.27, 0.08, 0], [0, 0, 0], 0.04)];
  dyn && dyn.push((tt) => { const on = Math.floor(tt * 5) % 2; L[0].visible = !!on; L[1].visible = !on; }); return g; }

// pickup: cab + open bed
export function pickup(p, o = {}) {
  const g = group(p); g.userData.roda = []; const W = 1.8, hw = W / 2, m = cat(o.warna || '#7a8a5a'), yb = 0.36, r = 0.36;
  badan(g, [[2.45, 0.48], [2.5, 0.8, 2.4, 0.98], [1.45, 1.06], [0.95, 1.66], [-0.05, 1.68], [-0.18, 1.06], [-2.35, 1.06], [-2.45, 0.9], [-2.45, 0.48]], W, m, { yb, roda: [1.55, -1.5], rr: r });
  kaca3(g, W, [1.42, 1.1], [0.97, 1.62]); kaca3(g, W, [-0.12, 1.1], [-0.08, 1.62], 0.2);
  for (const sd of [-1, 1]) { sisi(g, clipWin([[1.42, 1.1], [0.97, 1.62], [-0.05, 1.64], [-0.13, 1.1]], 1.42, -0.15), sd * (hw + 0.006), kaca()); garis(g, sd * (hw + 0.004), [[1.4, 0.5], [1.4, 1.08]]); garis(g, sd * (hw + 0.004), [[-0.15, 0.5], [-0.15, 1.08]]); gagang(g, sd * (hw + 0.07), 0.98, 0.05); cermin(g, sd * (hw + 0.14), 1.16, 1.3); }
  const bed = group(g, [0, 1.06, -1.25]); bx(bed, W - 0.16, 0.05, 2.1, kayu('#6b5a44'), [0, -0.02, 0]); // bed floor + wall caps
  for (const sd of [-1, 1]) bx(bed, 0.06, 0.06, 2.2, krom(), [sd * (hw - 0.02), 0.03, 0]); bx(bed, W - 0.1, 0.05, 0.06, krom(), [0, 0.03, -1.08]);
  if (o.muatan !== false) for (let i = 0; i < 4; i++) bx(bed, 0.46, 0.38, 0.46, M(['#c9a27a', '#b88f63'][i % 2], { roughness: 0.9 }), [-0.45 + (i % 2) * 0.62, 0.2 + (i > 1 ? 0.38 : 0), -0.4 + (i % 2) * 0.3], [0, i * 0.2, 0], 0.02);
  for (const sd of [-1, 1]) { lampuDepan(g, sd * (hw - 0.32), 0.86, 2.47, 0.36, 0.16); lampuBelakang(g, sd * (hw - 0.08), 0.86, -2.49, 0.12, 0.34).rotation.y = PI; }
  gril(g, 0.8, 2.49, 0.7, 0.2); bx(g, W + 0.1, 0.16, 0.2, krom(), [0, yb + 0.1, 2.48], [0, 0, 0], 0.07); bx(g, W + 0.06, 0.14, 0.16, plastik(), [0, yb + 0.08, -2.5], [0, 0, 0], 0.06);
  plat(g, [0, yb + 0.12, 2.6]); plat(g, [0, yb + 0.3, -2.52], undefined, PI);
  for (const zw of [1.55, -1.5]) for (const sd of [-1, 1]) roda(g, sd * (hw - 0.14), zw, r, 0.26);
  g.userData.atap = 1.72; g.userData.panjang = 4.9; g.userData.lebar = W; return g;
}

// angkot (minivan with loud livery, stickers, open side door, benches)
export function angkot(p, o = {}, dyn) {
  const g = mobil(p, { jenis: 'van', warna: o.warna || '#e8577a', plat: o.plat || 'BA 7 AK', velg: '#e9e9ee' }); const W = g.userData.lebar, hw = W / 2;
  const nm = o.teks || 'PADANG ★ BOSS';
  const stk = teksMat('angkot' + nm + (o.warna || ''), 512, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = 'italic bold 54px sans-serif'; c.textAlign = 'center'; c.lineWidth = 8; c.strokeStyle = '#1b1b1e'; c.strokeText(nm, w / 2, 66); c.fillStyle = '#ffffff'; c.fillText(nm, w / 2, 66); });
  stk.transparent = true;
  for (const sd of [-1, 1]) { const s = mesh(new THREE.PlaneGeometry(2.9, 0.54), stk, g, [sd * (hw + 0.009), 0.72, -0.4], [0, sd * PI / 2, 0], [1, 1, 1], false); if (sd < 0) s.scale.x = 1; sisi(g, [[2.1, 0.98], [-2.1, 0.98], [-2.1, 1.04], [2.1, 1.04]], sd * (hw + 0.008), M('#ffffff')); }
  // roof rack with a spoiler + chase lights
  const t = g.userData.atap; for (const sd of [-1, 1]) bx(g, 0.04, 0.05, 3.2, krom(), [sd * 0.62, t + 0.04, -0.3]); bx(g, 1.4, 0.07, 0.4, plastik(), [0, t + 0.08, -1.8], [-0.15, 0, 0], 0.03);
  const L = []; for (let i = 0; i < 7; i++) L.push(bola(g, 0.045, lampu(['#ff3a3a', '#3affff', '#ffd23a'][i % 3], 1.5), [-0.6 + i * 0.2, t - 0.12, 1.55]));
  // interior benches seen through the open side door
  for (const sd of [-1, 1]) bx(g, 0.36, 0.42, 2.0, doff('#5a2a2a'), [sd * 0.55, 0.62, -0.9], [0, 0, 0], 0.05);
  // destination board
  const jm = teksMat('jur' + (o.jurusan || ''), 256, 48, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23a'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText(o.jurusan || 'PASAR RAYA', w / 2, 35); }, true);
  mesh(new THREE.PlaneGeometry(0.9, 0.17), jm, g, [0, 1.78, 1.82], [-0.4, 0, 0], [1, 1, 1], false);
  dyn && dyn.push((tt) => L.forEach((l, i) => l.visible = Math.sin(tt * 8 + i) > 0)); return g;
}

// ambulance (high-roof van)
export function ambulans(p, o = {}, dyn) {
  const g = group(p); g.userData.roda = []; const W = 1.95, hw = W / 2, m = cat('#f6f6f4'), r = 0.37;
  badan(g, [[2.6, 0.45], [2.65, 0.85, 2.55, 1.0], [1.85, 1.12], [1.35, 1.8], [1.1, 2.45], [-2.45, 2.45], [-2.55, 2.3], [-2.55, 0.45]], W, m, { yb: 0.38, roda: [1.7, -1.6], rr: r });
  kaca3(g, W, [1.83, 1.16], [1.37, 1.76]);
  for (const sd of [-1, 1]) { const x = sd * (hw + 0.007); sisi(g, clipWin([[1.83, 1.16], [1.37, 1.76], [0.75, 1.78], [0.75, 1.16]], 1.83, 0.75), x, kaca()); sisi(g, [[0.2, 1.4], [-0.9, 1.4], [-0.9, 1.9], [0.2, 1.9]], x, kaca());
    sisi(g, [[2.6, 0.95], [-2.55, 0.95], [-2.55, 1.15], [2.6, 1.15]], x, cat('#e3262e')); sisi(g, [[2.6, 0.86], [-2.55, 0.86], [-2.55, 0.92], [2.6, 0.92]], x, cat('#f28c1b'));
    const cr = group(g, [x + sd * 0.002, 1.95, -1.5]); cr.rotation.y = sd * PI / 2; mesh(new THREE.PlaneGeometry(0.5, 0.14), cat('#e3262e'), cr, [0, 0, 0], [0, 0, 0], [1, 1, 1], false); mesh(new THREE.PlaneGeometry(0.14, 0.5), cat('#e3262e'), cr, [0, 0, 0.001], [0, 0, 0], [1, 1, 1], false);
    garis(g, x, [[1.82, 0.5], [1.82, 1.2]]); garis(g, x, [[0.72, 0.5], [0.72, 1.8]]); gagang(g, x + sd * 0.01, 1.08, 0.95); cermin(g, sd * (hw + 0.15), 1.25, 1.65); }
  const tx = teksMat('amb', 256, 48, (c, w, h) => { c.fillStyle = '#f6f6f4'; c.fillRect(0, 0, w, h); c.fillStyle = '#e3262e'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText('AMBULANS', w / 2, 38); });
  mesh(new THREE.PlaneGeometry(0.9, 0.17), tx, g, [0, 1.06, 2.6], [-0.05, 0, 0], [1, 1, 1], false);
  for (const sd of [-1, 1]) { lampuDepan(g, sd * (hw - 0.3), 0.82, 2.62, 0.34, 0.16); lampuBelakang(g, sd * (hw - 0.08), 1.0, -2.61, 0.12, 0.5).rotation.y = PI; }
  gril(g, 0.72, 2.64, 0.7, 0.18); bx(g, W + 0.08, 0.16, 0.18, plastik(), [0, 0.48, 2.62], [0, 0, 0], 0.06); bx(g, W + 0.08, 0.16, 0.2, plastik(), [0, 0.48, -2.62], [0, 0, 0], 0.06);
  bx(g, 0.012, 1.7, 0.02, rongga(), [0, 1.4, -2.655]); plat(g, [0, 0.5, 2.73]);
  const lb = group(g, [0, 2.53, 0.9]); bx(lb, 1.3, 0.08, 0.3, plastik(), [0, 0, 0], [0, 0, 0], 0.03);
  const L = [bx(lb, 0.58, 0.14, 0.28, lampu('#ff2a2a', 1.6), [-0.32, 0.1, 0], [0, 0, 0], 0.05), bx(lb, 0.58, 0.14, 0.28, lampu('#2a6aff', 1.6), [0.32, 0.1, 0], [0, 0, 0], 0.05)];
  for (const sd of [-1, 1]) bx(g, 0.12, 0.08, 0.1, lampu('#ff2a2a', 1.4), [sd * 0.8, 2.48, -2.5]);
  for (const zw of [1.7, -1.6]) for (const sd of [-1, 1]) roda(g, sd * (hw - 0.14), zw, r, 0.26);
  dyn && dyn.push((t) => { const on = Math.sin(t * 12) > 0; L[0].visible = on; L[1].visible = !on; });
  g.userData.atap = 2.6; g.userData.panjang = 5.2; g.userData.lebar = W; return g;
}

// =====================================================================================
// BUS & TRAM — real window openings, lit interior with seats and passengers
// =====================================================================================
function kabin(g, o) { // box body with open window band; o: L,W,yb,y1 (window bottom),y2 (window top),H, cols, warna (lower), warna2 (upper), jendela count, pintu z list (+x side)
  const { L, W, yb, y1, y2, H, n, pintu = [], r = 0.12 } = o; const hw = W / 2; const mLow = cat(o.warna), mUp = cat(o.warna2 || o.warna), mRoof = cat(o.atap || o.warna2 || o.warna);
  bx(g, W, y1 - yb, L, mLow, [0, (y1 + yb) / 2, 0], [0, 0, 0], r); bx(g, W, H - y2, L, mUp, [0, (H + y2) / 2, 0], [0, 0, 0], r);
  bx(g, W - 0.1, 0.06, L - 0.3, mRoof, [0, H + 0.02, 0], [0, 0, 0], 0.03);
  // window pillars (both sides) + ends
  const zs = []; const step = (L - 0.5) / n; for (let i = 0; i <= n; i++) zs.push(-L / 2 + 0.25 + i * step);
  for (const sd of [-1, 1]) for (const z of zs) bx(g, 0.1, y2 - y1, 0.12, mUp, [sd * (hw - 0.05), (y1 + y2) / 2, z]);
  for (const sd of [-1, 1]) bx(g, W, y2 - y1, 0.14, mUp, [0, (y1 + y2) / 2, sd * (L / 2 - 0.07)]);
  for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { const zc = (zs[i] + zs[i + 1]) / 2; mesh(new THREE.PlaneGeometry(step - 0.12, y2 - y1 - 0.04), kacaBening(), g, [sd * (hw - 0.02), (y1 + y2) / 2, zc], [0, sd * PI / 2, 0], [1, 1, 1], false);
    bx(g, 0.03, 0.03, step - 0.1, krom(), [sd * (hw - 0.01), y1 + 0.3 * (y2 - y1), zc]); }
  // interior: floor, ceiling glow, seats, passengers
  bx(g, W - 0.2, 0.04, L - 0.3, doff('#4a4a4e'), [0, y1 - 0.55, 0]);
  mesh(new THREE.PlaneGeometry(0.25, L - 1), lampu('#fff1cf', 0.9), g, [0, H - 0.02 - 0.01, 0], [PI / 2, 0, 0], [1, 1, 1], false);
  let k = 0; for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { const zc = (zs[i] + zs[i + 1]) / 2; if (pintu.some(pz => Math.abs(pz - zc) < step * 0.6) && sd > 0) continue;
    bx(g, 0.45, 0.08, 0.45, doff(o.kursi || '#7a2a2a'), [sd * (hw - 0.45), y1 - 0.45, zc]); bx(g, 0.45, 0.5, 0.08, doff(o.kursi || '#7a2a2a'), [sd * (hw - 0.45), y1 - 0.2, zc - 0.2]);
    if ((i * 7 + (sd > 0 ? 3 : 0) + (o.seed || 0)) % 3 !== 0) penumpang(g, [sd * (hw - 0.45), y1 - 0.45, zc], k++ + (o.seed || 0)); }
  return zs;
}
export function bus(p, o = {}) {
  const g = group(p); g.userData.roda = []; const L = o.panjang || 10.8, W = 2.5, hw = W / 2, H = 3.15, y1 = 1.45, y2 = 2.6, r = 0.5;
  const warna = o.warna || '#f2efe6', w2 = o.warna2 || warna;
  // a lower skirt with wheel arches
  badan(g, [[L / 2, 0.55], [L / 2, y1 + 0.05], [-L / 2, y1 + 0.05], [-L / 2, 0.55]], W, cat(warna), { yb: 0.45, roda: [L / 2 - 2.2, -L / 2 + 2.6], rr: r, bev: 0.06 });
  const pintu = [L / 2 - 1.0, 0]; kabin(g, { L, W, yb: y1 - 0.05, y1, y2, H, n: 8, warna, warna2: w2, atap: o.atap, pintu, seed: o.seed });
  // big curved windscreen + destination board
  const fz = L / 2 + 0.06; mesh(new THREE.PlaneGeometry(W - 0.2, 1.25), kacaBening(), g, [0, 2.0, fz], [-0.04, 0, 0], [1, 1, 1], false);
  bx(g, W - 0.05, 0.12, 0.08, plastik(), [0, 1.4, fz - 0.02]);
  const dm = teksMat('bus' + (o.jurusan || ''), 512, 64, (c, w, h) => { c.fillStyle = '#121212'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffb000'; c.font = 'bold 44px monospace'; c.textAlign = 'center'; c.fillText(o.jurusan || '12  TERMINAL', w / 2, 47); }, true);
  mesh(new THREE.PlaneGeometry(1.9, 0.26), dm, g, [0, 2.86, fz + 0.01], [0, 0, 0], [1, 1, 1], false);
  // doors on the curb (+x) side: glass leaves with frames
  for (const z of pintu) { const d = group(g, [hw + 0.01, 0, z]); for (const s of [-1, 1]) { mesh(new THREE.PlaneGeometry(0.5, 2.1), kacaBening(), d, [0.01, 1.55, s * 0.27], [0, PI / 2, 0], [1, 1, 1], false); bx(d, 0.04, 2.15, 0.04, plastik(), [0.02, 1.55, s * 0.53]); } bx(d, 0.05, 2.2, 0.03, plastik(), [0.02, 1.55, 0]); bx(d, 0.05, 0.05, 1.1, plastik(), [0.02, 2.62, 0]); }
  // face: lamps, grille, bumper, mirrors on arms, wipers
  for (const sd of [-1, 1]) { lampuDepan(g, sd * (hw - 0.35), 0.95, fz, 0.42, 0.18); lampuBelakang(g, sd * (hw - 0.2), 1.0, -fz, 0.22, 0.45).rotation.y = PI;
    tabung(g, [sd * (hw - 0.1), 2.3, fz - 0.2], [sd * (hw + 0.25), 2.55, fz + 0.15], 0.02, plastik()); bx(g, 0.08, 0.35, 0.18, plastik(), [sd * (hw + 0.27), 2.35, fz + 0.18], [0, 0, 0], 0.03);
    tabung(g, [sd * 0.1, 1.42, fz + 0.03], [sd * 0.1 - sd * 0.8, 2.0, fz + 0.03], 0.012, plastik(), 4); }
  gril(g, 0.95, fz, 0.9, 0.3); bx(g, W + 0.04, 0.3, 0.2, plastik(), [0, 0.6, fz - 0.02], [0, 0, 0], 0.08); bx(g, W + 0.04, 0.3, 0.2, plastik(), [0, 0.6, -fz + 0.02], [0, 0, 0], 0.08);
  plat(g, [0, 0.62, fz + 0.09]); plat(g, [0, 0.95, -fz - 0.012], undefined, PI);
  // livery stripes and roof A/C unit
  for (const sd of [-1, 1]) { sisi(g, [[L / 2, 1.0], [-L / 2, 1.0], [-L / 2, 1.18], [L / 2, 1.18]], sd * (hw + 0.01), cat(o.strip || '#c8202e')); sisi(g, [[L / 2, 1.22], [-L / 2, 1.22], [-L / 2, 1.28], [L / 2, 1.28]], sd * (hw + 0.01), cat(o.strip2 || '#2f5d82')); }
  bx(g, 1.6, 0.25, 2.4, M('#e4e6ea', { roughness: 0.5 }), [0, H + 0.15, -1.0], [0, 0, 0], 0.1); for (let i = 0; i < 2; i++) cy(g, 0.3, 0.3, 0.04, rongga(), [0, H + 0.28, -1.5 + i], [0, 0, 0], 16);
  if (o.teks) { const tm = teksMat('bt' + o.teks, 512, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = 'bold 46px sans-serif'; c.textAlign = 'center'; c.fillText(o.teks, w / 2, 48); }); tm.transparent = true; for (const sd of [-1, 1]) mesh(new THREE.PlaneGeometry(4.5, 0.55), tm, g, [sd * (hw + 0.011), 0.75, -0.5], [0, sd * PI / 2, 0], [1, 1, 1], false); }
  for (const zw of [L / 2 - 2.2, -L / 2 + 2.6]) for (const sd of [-1, 1]) roda(g, sd * (hw - 0.2), zw, r, 0.3, { jari: 8 });
  g.userData.atap = H + 0.3; g.userData.panjang = L; g.userData.lebar = W; return g;
}

// tram / commuter train car (two-tone, pantograph, bogies, gangways)
function gerbong(p, z, o, depan, belakang) {
  const g = group(p, [0, 0, z]); const L = o.L, W = 2.45, hw = W / 2, yb = 0.78, y1 = 1.55, y2 = 2.55, H = 3.2;
  const lower = o.warna || '#2f7a5a', upper = o.warna2 || '#efe2bf';
  bx(g, W, y1 - yb, L, cat(lower), [0, (y1 + yb) / 2, 0], [0, 0, 0], 0.1);
  kabin(g, { L, W, yb: y1, y1, y2, H, n: 6, warna: upper, warna2: upper, atap: '#9aa0a6', pintu: [L / 2 - 1.7, -L / 2 + 1.7], kursi: '#2f5d82', seed: o.seed });
  bx(g, W + 0.012, 0.1, L - 0.1, cat(lower), [0, y2 + 0.2, 0]); // upper colour band
  bx(g, W - 0.6, 0.14, L - 0.8, M('#8c9298', { roughness: 0.6, metalness: 0.4 }), [0, H + 0.1, 0], [0, 0, 0], 0.05); // roof walkway
  // doors (+x side) with windows
  for (const dz of [L / 2 - 1.7, -L / 2 + 1.7]) for (const sd of [-1, 1]) { const d = group(g, [sd * (hw + 0.005), 0, dz]); bx(d, 0.02, 1.9, 1.15, cat(lower), [0, 1.65, 0]); bx(d, 0.025, 1.0, 0.95, cat(upper), [0, 2.05, 0]);
    for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(0.36, 0.7), kacaBening(), d, [sd * 0.02, 2.1, s * 0.24], [0, sd * PI / 2, 0], [1, 1, 1], false); bx(d, 0.03, 1.9, 0.02, rongga(), [sd * 0.01, 1.65, 0]); }
  // ends: windscreen cab or gangway
  for (const e of [1, -1]) { const ez = e * L / 2; const cab = (e > 0 && depan) || (e < 0 && belakang);
    if (cab) { const f = group(g, [0, 0, ez]); if (e < 0) f.rotation.y = PI;
      bx(f, W - 0.1, y1 - yb, 0.3, cat(lower), [0, (y1 + yb) / 2, 0.1], [0, 0, 0], 0.12); bx(f, W - 0.1, H - y2 + 0.05, 0.3, cat(upper), [0, (H + y2) / 2, 0.08], [0, 0, 0], 0.12);
      for (const sd of [-1, 1]) bx(f, 0.16, y2 - y1, 0.26, cat(upper), [sd * (hw - 0.13), (y1 + y2) / 2, 0.1]); bx(f, 0.12, y2 - y1, 0.24, cat(upper), [-0.45, (y1 + y2) / 2, 0.12]);
      mesh(new THREE.PlaneGeometry(W - 0.4, y2 - y1 - 0.05), kacaBening(), f, [0, (y1 + y2) / 2, 0.2], [-0.06, 0, 0], [1, 1, 1], false);
      for (const sd of [-1, 1]) { lampuDepan(f, sd * 0.32, 1.12, 0.26, 0.2, 0.2); bx(f, 0.12, 0.08, 0.04, lampu('#ff5a2a', 0.7), [sd * 0.85, 1.2, 0.26]); }
      const dm = teksMat('trem' + (o.tujuan || ''), 256, 48, (c, w, h) => { c.fillStyle = '#141414'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff9a1a'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText(o.tujuan || 'PANTAI', w / 2, 35); }, true);
      mesh(new THREE.PlaneGeometry(0.7, 0.16), dm, f, [0.35, 2.75, 0.24], [0, 0, 0], [1, 1, 1], false);
      const nm = teksMat('no' + (o.nomor || '305'), 128, 48, (c, w, h) => { c.fillStyle = upper; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1b1e'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.fillText(o.nomor || '305', w / 2, 36); });
      mesh(new THREE.PlaneGeometry(0.3, 0.11), nm, f, [-0.55, 1.35, 0.26], [0, 0, 0], [1, 1, 1], false);
      bx(f, 1.6, 0.18, 0.3, plastik(), [0, 0.72, 0.18], [0, 0, 0], 0.05); bx(f, 0.25, 0.2, 0.3, besi(), [0, 0.65, 0.38]); // anticlimber + coupler
      tabung(f, [0.2, y1 + 0.02, 0.25], [-0.5, y2 - 0.1, 0.24], 0.012, plastik(), 4);
    } else { bx(g, 1.3, 2.1, 0.4, M('#2a2a2c', { roughness: 0.9 }), [0, 1.85, ez + e * 0.15], [0, 0, 0], 0.08); for (let i = 0; i < 6; i++) bx(g, 1.34, 2.14, 0.03, rongga(), [0, 1.85, ez + e * (0.02 + i * 0.06)]); } }
  // bogies + skirt equipment
  for (const bz of [L / 2 - 2.0, -L / 2 + 2.0]) { const b = group(g, [0, 0, bz]); for (const sd of [-1, 1]) { bx(b, 0.12, 0.3, 2.2, besi(), [sd * 0.82, 0.55, 0], [0, 0, 0], 0.04); for (const wz of [-0.75, 0.75]) cy(b, 0.1, 0.1, 0.18, besi(), [sd * 0.82, 0.78, wz], [0, 0, 0], 10); bx(b, 0.14, 0.12, 0.12, rongga(), [sd * 0.92, 0.5, 0]); }
    bx(b, 1.6, 0.14, 0.3, besi(), [0, 0.62, 0]); for (const wz of [-0.75, 0.75]) { cy(b, 0.06, 0.06, 1.5, besi(), [0, 0.42, wz], [0, 0, PI / 2], 8); for (const sd of [-1, 1]) roda(b, sd * 0.72, wz, 0.42, 0.12, { jari: 0 }); } (g.userData.roda ||= []).push(...b.userData.roda); }
  for (let i = 0; i < 3; i++) bx(g, 0.8, 0.4, 0.9, M('#3a3c40', { roughness: 0.7 }), [i % 2 ? 0.4 : -0.3, 0.6, -1 + i * 1.0], [0, 0, 0], 0.04);
  // roof gear: pantograph (single-arm, two-stage), resistor box, A/C
  if (o.panto !== false) { const pg = group(g, [0, H + 0.18, L / 2 - 2.6]); bx(pg, 1.2, 0.08, 1.0, besi(), [0, 0, 0]); for (const sd of [-1, 1]) for (const zz of [-0.4, 0.4]) cy(pg, 0.05, 0.07, 0.18, M('#c74b2b', { roughness: 0.6 }), [sd * 0.5, -0.06, zz], [0, 0, 0], 8);
    const pm = mc('panto', () => M('#7a7f86', { metalness: 0.7, roughness: 0.4 }));
    tabung(pg, [-0.3, 0.05, -0.3], [0, 0.85, 0.5], 0.035, pm); tabung(pg, [0.3, 0.05, -0.3], [0, 0.85, 0.5], 0.035, pm); tabung(pg, [0, 0.85, 0.5], [0, 1.6, -0.2], 0.03, pm);
    bx(pg, 1.5, 0.05, 0.12, krom(), [0, 1.62, -0.2]); for (const sd of [-1, 1]) tabung(pg, [sd * 0.75, 1.62, -0.2], [sd * 0.95, 1.5, -0.2], 0.02, krom(), 6); }
  bx(g, 1.4, 0.3, 1.6, M('#b7bcc2', { roughness: 0.5, metalness: 0.3 }), [0, H + 0.2, -L / 2 + 2.8], [0, 0, 0], 0.08); for (let i = 0; i < 5; i++) bx(g, 1.42, 0.02, 0.05, rongga(), [0, H + 0.36, -L / 2 + 2.2 + i * 0.3]);
  bx(g, 1.0, 0.22, 0.7, M('#3e4246', { roughness: 0.6 }), [0, H + 0.16, 0.4], [0, 0, 0], 0.05);
  return g;
}
export function kereta(p, o = {}) {
  const g = group(p); g.userData.roda = []; const n = o.gerbong || 2, L = o.L || 11; const gap = 0.6;
  for (let i = 0; i < n; i++) { const z = -i * (L + gap); const c = gerbong(g, z, Object.assign({ L, seed: i * 5, nomor: o.nomor || String(305 + i) }, o), i === 0, i === n - 1); g.userData.roda.push(...(c.userData.roda || [])); }
  g.userData.atap = 3.4; g.userData.panjang = n * (L + gap); return g;
}
// rails: ballast, sleepers, two rails; centred, along z
export function rel(p, panjang = 60, pos = [0, 0, 0], rotY = 0) {
  const g = group(p, pos); g.rotation.y = rotY; const bal = mc('ballast', () => new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#6f6a63'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = ['#57524c', '#8a847b', '#4a4641', '#9b958b'][i % 4]; c.fillRect((i * 53) % w, (i * 29 + i * i) % h, 3, 2); } }), roughness: 1 }));
  bal.map.repeat.set(2, panjang / 3); const bm = mesh(new THREE.BoxGeometry(3.4, 0.2, panjang), bal, g, [0, 0.1, 0]); bm.castShadow = false;
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.12, 0.24), M('#6b6560', { roughness: 0.9 }), Math.floor(panjang / 0.65)); const d = new THREE.Object3D();
  for (let i = 0; i < sl.count; i++) { d.position.set(0, 0.24, -panjang / 2 + i * 0.65 + 0.3); d.updateMatrix(); sl.setMatrixAt(i, d.matrix); } sl.receiveShadow = true; g.add(sl);
  for (const sd of [-1, 1]) { bx(g, 0.08, 0.14, panjang, M('#8f9296', { metalness: 0.85, roughness: 0.35 }), [sd * 0.72, 0.36, 0]); bx(g, 0.16, 0.04, panjang, besi(), [sd * 0.72, 0.31, 0]); }
  return g;
}

// trucks
export function truk(p, o = {}) {
  const g = group(p); g.userData.roda = []; const W = 2.3, hw = W / 2, r = 0.48, m = cat(o.warna || '#c0392b');
  // cab-over cab
  const cab = group(g, [0, 0, 2.6]); badan(cab, [[1.1, 0.75], [1.15, 1.4], [1.05, 2.7, 0.75, 2.85], [-1.0, 2.85], [-1.05, 0.75]], W, m, { yb: 0.75, roda: [], rr: r });
  mesh(new THREE.PlaneGeometry(W - 0.25, 0.95), kaca(), cab, [0, 2.15, 1.13], [-0.05, 0, 0], [1, 1, 1], false);
  for (const sd of [-1, 1]) { sisi(cab, [[0.95, 1.75], [0.95, 2.6], [0.05, 2.62], [0.05, 1.75]], sd * (hw + 0.006), kaca()); garis(cab, sd * (hw + 0.004), [[1.0, 0.85], [1.0, 2.65]]); garis(cab, sd * (hw + 0.004), [[-0.05, 0.85], [-0.05, 2.65]]); gagang(cab, sd * (hw + 0.07), 1.6, 0.15);
    bx(cab, 0.06, 0.06, 0.4, plastik(), [sd * (hw + 0.15), 0.95, 0.5]); tabung(cab, [sd * hw, 2.3, 0.95], [sd * (hw + 0.3), 2.4, 1.1], 0.02, plastik()); bx(cab, 0.06, 0.45, 0.2, plastik(), [sd * (hw + 0.33), 2.25, 1.1], [0, 0, 0], 0.03);
    lampuDepan(cab, sd * (hw - 0.3), 1.05, 1.13, 0.36, 0.2); }
  gril(cab, 1.45, 1.17, 1.2, 0.35); bx(cab, W + 0.1, 0.25, 0.22, plastik(), [0, 0.85, 1.15], [0, 0, 0], 0.06); plat(cab, [0, 0.85, 1.27]);
  bx(cab, W - 0.4, 0.06, 0.2, plastik(), [0, 2.92, 0.6]); // sun visor
  // chassis, fuel tank, mudflaps
  bx(g, 1.1, 0.25, 7.6, besi(), [0, 0.72, -0.9]); cy(g, 0.26, 0.26, 0.9, krom(), [hw - 0.35, 0.65, 0.7], [PI / 2, 0, 0], 16);
  // cargo: wooden slat body or closed box
  const kg = group(g, [0, 0.9, -2.1]);
  if (o.muatan === 'box') { bx(kg, W + 0.1, 2.4, 5.4, M(o.warnaBox || '#ecebe6', { roughness: 0.6 }), [0, 1.3, 0], [0, 0, 0], 0.05); for (let i = 0; i < 10; i++) for (const sd of [-1, 1]) bx(kg, 0.02, 2.3, 0.04, M('#cfcfca'), [sd * (hw + 0.008), 1.3, -2.5 + i * 0.55]); }
  else { bx(kg, W + 0.1, 0.12, 5.4, kayu('#7a5236'), [0, 0.06, 0]); for (const sd of [-1, 1]) { bx(kg, 0.08, 1.2, 5.4, kayu('#c98a3c'), [sd * (hw + 0.02), 0.72, 0]); for (let i = 0; i < 6; i++) bx(kg, 0.11, 1.24, 0.1, kayu('#6b4226'), [sd * (hw + 0.03), 0.72, -2.6 + i * 1.04]); }
    bx(kg, W + 0.1, 1.2, 0.08, kayu('#c98a3c'), [0, 0.72, -2.68]); bx(kg, W + 0.1, 1.2, 0.08, kayu('#c98a3c'), [0, 0.72, 2.68]);
    if (o.muatan !== false) { const sm = M('#4a6b8a', { roughness: 0.95 }); mesh(new THREE.SphereGeometry(1, 12, 8), sm, kg, [0, 1.3, -0.2], [0, 0, 0], [1.05, 0.5, 2.5]); for (let i = 0; i < 4; i++) bx(kg, W + 0.2, 0.03, 0.03, M('#c8b98a'), [0, 1.62, -1.8 + i * 1.2]); } }
  for (const sd of [-1, 1]) { lampuBelakang(g, sd * (hw - 0.2), 0.9, -4.85, 0.24, 0.14).rotation.y = PI; bx(g, 0.45, 0.5, 0.02, karet(), [sd * (hw - 0.3), 0.45, -4.3]); }
  for (const sd of [-1, 1]) { roda(g, sd * (hw - 0.17), 2.75, r, 0.3); for (const zw of [-2.4, -3.45]) { roda(g, sd * (hw - 0.17), zw, r, 0.28); roda(g, sd * (hw - 0.47), zw, r, 0.28); } }
  for (const zw of [2.75]) cy(g, r * 1.18, r * 1.18, W - 0.1, rongga(), [0, r, zw], [0, 0, PI / 2], 16);
  g.userData.atap = 2.95; g.userData.panjang = 9.6; g.userData.lebar = W; return g;
}
export function damkar(p, o = {}, dyn) {
  const g = truk(p, { warna: '#c8202e', muatan: 'box', warnaBox: '#c8202e' }); const W = g.userData.lebar;
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) bx(g, 0.02, 0.9, 1.1, krom(), [sd * (W / 2 + 0.08), 2.0, -0.5 - i * 1.25], [0, 0, 0], 0.02);
  const ld = group(g, [0, 3.42, -2.1]); for (const sd of [-1, 1]) bx(ld, 0.06, 0.08, 6.2, krom(), [sd * 0.35, 0, 0]); for (let i = 0; i < 18; i++) bx(ld, 0.7, 0.04, 0.04, krom(), [0, 0, -3 + i * 0.35]);
  cy(g, 0.35, 0.35, 0.8, M('#f2c94c'), [0, 0.95, -4.55], [0, 0, PI / 2], 16);
  const lb = group(g, [0, 3.05, 2.4]); const L = [bx(lb, 0.8, 0.15, 0.25, lampu('#ff2a2a', 1.6), [-0.45, 0, 0], [0, 0, 0], 0.05), bx(lb, 0.8, 0.15, 0.25, lampu('#ff2a2a', 1.6), [0.45, 0, 0], [0, 0, 0], 0.05)];
  dyn && dyn.push((t) => { const on = Math.sin(t * 10) > 0; L[0].visible = on; L[1].visible = !on; }); return g;
}

// =====================================================================================
// TWO / THREE WHEELERS
// =====================================================================================
export function motor(p, o = {}) { // automatic scooter
  const g = group(p); g.userData.roda = []; const m = cat(o.warna || '#c0392b'), r = 0.27;
  for (const z of [0.66, -0.62]) { const R = group(g, [0, r, z]); mesh(geoBan(r, 0.11), karet(), R, [0, 0, 0], [0, 0, PI / 2]); cy(R, r * 0.64, r * 0.64, 0.09, besi(), [0, 0, 0], [0, 0, PI / 2], 18);
    for (let i = 0; i < 5; i++) { const a = group(R); a.rotation.x = i * PI * 0.4; bx(a, 0.04, r * 0.55, 0.035, krom(), [0, r * 0.3, 0]); } cy(R, 0.13, 0.13, 0.012, krom(), [0.055, 0, 0], [0, 0, PI / 2], 16); g.userData.roda.push(R); }
  // front: fork, fender, legshield, apron with lamp, handlebar
  for (const sd of [-1, 1]) tabung(g, [sd * 0.08, r, 0.66], [sd * 0.06, 0.82, 0.5], 0.025, krom());
  mesh(new THREE.TorusGeometry(r + 0.04, 0.05, 6, 16, PI * 0.8), m, g, [0, r, 0.66], [0, PI / 2, PI * 0.15]);
  const ls = group(g, [0, 0.72, 0.46]); ls.rotation.x = -0.25; bx(ls, 0.5, 0.75, 0.16, m, [0, 0, 0], [0, 0, 0], 0.07); bx(ls, 0.44, 0.65, 0.05, doff('#1e1e22'), [0, 0, -0.08], [0, 0, 0], 0.02);
  bx(g, 0.32, 0.06, 0.55, doff('#1e1e22'), [0, 0.32, 0.1], [0, 0, 0], 0.02); // floorboard
  const hb = group(g, [0, 1.08, 0.5]); bx(hb, 0.4, 0.14, 0.2, m, [0, 0, 0], [0, 0, 0], 0.06); bx(hb, 0.22, 0.12, 0.06, lampu('#fff6dc', 1.1), [0, 0.0, 0.1], [0, 0, 0], 0.04); bx(hb, 0.12, 0.05, 0.06, doff('#1e1e22'), [0, 0.08, -0.03]);
  for (const sd of [-1, 1]) { tabung(hb, [sd * 0.18, 0.02, 0], [sd * 0.36, 0.02, -0.03], 0.018, plastik()); tabung(hb, [sd * 0.36, 0.02, -0.03], [sd * 0.44, 0.02, -0.04], 0.022, karet()); tabung(hb, [sd * 0.16, 0.06, 0], [sd * 0.24, 0.32, -0.02], 0.008, krom(), 4); bx(hb, 0.13, 0.08, 0.02, krom(), [sd * 0.25, 0.35, -0.02], [0, 0, 0], 0.02); bx(hb, 0.06, 0.04, 0.03, lampu('#ffa22a', 0.7), [sd * 0.17, -0.04, 0.1]); }
  // body cowl, seat, grab rail, taillight, exhaust, plate
  mesh(new THREE.SphereGeometry(0.3, 18, 12), m, g, [0, 0.55, -0.35], [0, 0, 0], [0.75, 0.75, 1.65]); bx(g, 0.3, 0.12, 0.66, doff('#141416'), [0, 0.85, -0.28], [0.04, 0, 0], 0.06);
  tabung(g, [-0.13, 0.86, -0.62], [0.13, 0.86, -0.62], 0.018, krom()); bx(g, 0.2, 0.06, 0.05, lampu('#ff2a2a', 0.8), [0, 0.68, -0.82], [0, 0, 0], 0.02);
  cy(g, 0.06, 0.07, 0.45, krom(), [0.17, 0.38, -0.5], [PI / 2 - 0.15, 0, 0], 12); bx(g, 0.1, 0.12, 0.3, besi(), [0.12, 0.3, -0.3]); plat(g, [0, 0.55, -0.86], o.plat || 'BA 4 MT', PI).scale.set(0.5, 0.6, 1);
  bx(g, 0.03, 0.25, 0.03, besi(), [-0.12, 0.13, -0.15], [0.5, 0, 0.3]); // side stand
  g.userData.atap = 1.2; g.userData.panjang = 1.8; return g;
}
export function sepeda(p, o = {}) { // step-through city bike with basket and rack
  const g = group(p); g.userData.roda = []; const fm = cat(o.warna || '#2f5d82', { metalness: 0.5 }), r = 0.34;
  rodaJari(g, 0.55, r); rodaJari(g, -0.5, r);
  const BB = [0, 0.3, -0.02], HT = [0, 0.85, 0.42], HTb = [0, 0.7, 0.45], ST = [0, 0.82, -0.18], RA = [0, r, -0.5], FA = [0, r, 0.55];
  tabung(g, HTb, [0, 0.42, 0.2], 0.022, fm); tabung(g, [0, 0.42, 0.2], BB, 0.022, fm); tabung(g, BB, ST, 0.02, fm); tabung(g, HT, HTb, 0.024, fm);
  for (const sd of [-1, 1]) { tabung(g, [sd * 0.05, BB[1], BB[2]], [sd * 0.06, RA[1], RA[2]], 0.012, fm); tabung(g, [sd * 0.02, ST[1] - 0.08, ST[2]], [sd * 0.06, RA[1], RA[2]], 0.011, fm); tabung(g, [sd * 0.02, HTb[1], HTb[2]], [sd * 0.05, FA[1], FA[2]], 0.014, fm); }
  // saddle, seat post, handlebar (swept back), grips
  tabung(g, ST, [0, 0.98, -0.22], 0.014, krom()); bx(g, 0.16, 0.07, 0.26, doff('#3a2418'), [0, 1.02, -0.22], [0, 0, 0], 0.035);
  tabung(g, HT, [0, 1.02, 0.4], 0.014, krom()); tabung(g, [-0.26, 1.02, 0.28], [0.26, 1.02, 0.28], 0.012, krom()); for (const sd of [-1, 1]) { tabung(g, [sd * 0.26, 1.02, 0.28], [sd * 0.26, 1.02, 0.4], 0.012, krom()); tabung(g, [sd * 0.24, 1.02, 0.18], [sd * 0.26, 1.02, 0.28], 0.018, doff('#3a2418')); }
  tabung(g, [0, 1.02, 0.4], [0, 1.02, 0.28], 0.014, krom());
  // basket (wire), rack, fenders, chainring + guard, pedals, kickstand, lamp, bell
  const bk = group(g, [0, 0.92, 0.66]); const wm = krom(); for (let i = 0; i < 4; i++) { const y = i * 0.07; bx(bk, 0.36, 0.008, 0.008, wm, [0, y, 0.13]); bx(bk, 0.36, 0.008, 0.008, wm, [0, y, -0.13]); for (const sd of [-1, 1]) bx(bk, 0.008, 0.008, 0.26, wm, [sd * 0.18, y, 0]); }
  for (let i = 0; i < 7; i++) { bx(bk, 0.006, 0.21, 0.006, wm, [-0.18 + i * 0.06, 0.1, 0.13]); bx(bk, 0.006, 0.21, 0.006, wm, [-0.18 + i * 0.06, 0.1, -0.13]); } bx(bk, 0.36, 0.01, 0.26, wm, [0, 0, 0]);
  if (o.isi !== false) { bola(bk, 0.08, doff('#f2c94c'), [-0.06, 0.12, 0]); bx(bk, 0.14, 0.18, 0.1, doff('#c8202e'), [0.08, 0.12, 0.02], [0, 0.3, 0], 0.02); tabung(bk, [0.05, 0.15, -0.02], [0.1, 0.38, -0.05], 0.025, doff('#6b8f5a')); }
  const rk = group(g, [0, 0.72, -0.48]); bx(rk, 0.22, 0.012, 0.36, krom(), [0, 0, 0]); for (const sd of [-1, 1]) tabung(rk, [sd * 0.1, 0, 0.15], [sd * 0.06, -0.38, -0.02], 0.008, krom(), 4);
  for (const [z, a0] of [[0.55, 0.15], [-0.5, 1.6]]) mesh(new THREE.TorusGeometry(r + 0.04, 0.03, 4, 16, PI * 0.9), fm, g, [0, r, z], [0, PI / 2, a0], [1, 1, 1.4]);
  const cr = group(g, [0.07, BB[1], BB[2]]); cy(cr, 0.1, 0.1, 0.01, krom(), [0, 0, 0], [0, 0, PI / 2], 20); bx(cr, 0.02, 0.18, 0.58, cat(o.warna || '#2f5d82'), [0.025, -0.02, -0.25], [0, 0, 0], 0.01);
  for (const sd of [-1, 1]) { tabung(g, [sd * 0.07, BB[1], BB[2]], [sd * 0.1, BB[1] - sd * 0.14, BB[2] + sd * 0.04], 0.012, krom(), 6); bx(g, 0.1, 0.02, 0.06, plastik(), [sd * 0.16, BB[1] - sd * 0.14, BB[2] + sd * 0.04]); }
  tabung(g, [-0.06, BB[1], BB[2] - 0.1], [-0.18, 0.02, -0.25], 0.01, krom(), 4);
  cy(g, 0.04, 0.035, 0.06, lampu('#fff6dc', 1.0), [0, 0.88, 0.5], [PI / 2, 0, 0], 12); cy(g, 0.025, 0.025, 0.02, krom(), [0.18, 1.04, 0.3], [0, 0, 0], 12);
  g.userData.atap = 1.1; g.userData.panjang = 1.8; return g;
}
export function becak(p, o = {}) { // Indonesian becak: passenger seat in front, rider behind
  const g = group(p); g.userData.roda = []; const m = cat(o.warna || '#c0392b'), r = 0.32;
  for (const sd of [-1, 1]) rodaJari(g, 0.55, r, { x: sd * 0.55 }); rodaJari(g, -0.85, 0.34);
  // passenger body: seat tub with a painted panel
  const tub = group(g, [0, 0, 0.55]); bx(tub, 1.04, 0.45, 0.75, m, [0, 0.72, 0], [0, 0, 0], 0.08); bx(tub, 0.9, 0.12, 0.55, doff('#8a1f1f'), [0, 0.98, -0.02], [0, 0, 0], 0.05);
  bx(tub, 1.04, 0.7, 0.1, m, [0, 1.25, -0.36], [-0.15, 0, 0], 0.04); bx(tub, 0.9, 0.55, 0.06, doff('#8a1f1f'), [0, 1.25, -0.3], [-0.15, 0, 0], 0.03);
  for (const sd of [-1, 1]) bx(tub, 0.08, 0.25, 0.7, m, [sd * 0.52, 1.08, 0], [0, 0, 0], 0.03);
  const pm = teksMat('becak', 256, 128, (c, w, h) => { c.fillStyle = '#f2c94c'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f7a5a'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(30 + i * 50, 70, 18, 0, 7); c.fill(); } c.fillStyle = '#c8202e'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(30 + i * 50, 66, 9, 0, 7); c.fill(); } c.strokeStyle = '#1b1b1e'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); });
  for (const sd of [-1, 1]) mesh(new THREE.PlaneGeometry(0.6, 0.3), pm, tub, [sd * 0.525, 0.72, 0], [0, sd * PI / 2, 0], [1, 1, 1], false);
  bx(tub, 0.9, 0.04, 0.35, besi(), [0, 0.42, 0.42]); // footrest
  // folding canopy: ribs + cloth
  const kn = group(tub, [0, 1.35, -0.3]); const cm = mc('kanopi' + (o.kanopi || ''), () => M(o.kanopi || '#1e3a5a', { side: THREE.DoubleSide, roughness: 0.9 }));
  mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.08, 16, 1, true, -PI / 2, PI * 0.62), cm, kn, [0, 0, 0.12], [0, 0, PI / 2]);
  for (let i = 0; i < 3; i++) mesh(new THREE.TorusGeometry(0.555, 0.012, 4, 16, PI * 0.62), krom(), kn, [0, 0, 0.12], [0, PI / 2, -PI / 2 + i * 0.6]);
  // rear frame to the rider, saddle, handlebar, mudguard
  tabung(g, [0, 0.55, 0.2], [0, 0.55, -0.85], 0.03, besi()); tabung(g, [0, 0.55, -0.4], [0, 1.0, -0.55], 0.025, besi()); tabung(g, [0, 1.0, -0.55], [0, 0.34, -0.85], 0.022, besi());
  bx(g, 0.16, 0.06, 0.24, doff('#1b1b1e'), [0, 1.04, -0.58], [0, 0, 0], 0.03); tabung(g, [-0.25, 1.15, 0.1], [0.25, 1.15, 0.1], 0.016, krom()); tabung(g, [0, 1.15, 0.1], [0, 0.98, -0.12], 0.016, krom());
  for (const sd of [-1, 1]) mesh(new THREE.TorusGeometry(r + 0.04, 0.025, 4, 12, PI * 0.7), m, g, [sd * 0.55, r, 0.55], [0, PI / 2, PI * 0.15]);
  cy(g, 0.08, 0.08, 0.02, krom(), [0.05, 0.36, -0.68], [0, 0, PI / 2], 14);
  g.userData.atap = 1.95; g.userData.panjang = 2.4; return g;
}

// =====================================================================================
// WATER & AIR
// =====================================================================================
// V-hull from a plan outline (half-width w(z)), deck at y=h, keel at 0
function lambung(p, L, W, H, m, o = {}) {
  const n = 24, segs = 10, pos = [], idx = []; const half = (t) => { const z = t; const f = z > 0 ? Math.cos(Math.min(1, z / (L / 2)) * PI / 2) ** (o.haluan || 0.6) : 1 - (Math.max(0, -z - L * 0.35) / (L * 0.15)) * (o.buritan ?? 0.25); return W / 2 * Math.max(0.02, f); };
  for (let i = 0; i <= n; i++) { const z = -L / 2 + (i / n) * L; const hw = half(z); const sheer = (o.lengkung || 0.15) * ((2 * z / L) ** 2) * H;
    for (let j = 0; j <= segs; j++) { const a = -PI / 2 + (j / segs) * PI; const vee = Math.pow(Math.abs(Math.sin(a)), 0.7); const x = Math.sin(a) * hw; const y = H + sheer - (1 - vee) * 0 - Math.cos(a) * (H + sheer) * (o.v ?? 1); pos.push(x, Math.max(0, y), z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + segs + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const hm = m.clone ? m.clone() : m; hm.side = THREE.DoubleSide; const h = mesh(geo, hm, p);
  // deck cap
  const s = new THREE.Shape(); for (let i = 0; i <= n; i++) { const z = -L / 2 + (i / n) * L; const x = half(z) - 0.02; i ? s.lineTo(x, -z) : s.moveTo(x, -z); } for (let i = n; i >= 0; i--) { const z = -L / 2 + (i / n) * L; s.lineTo(-(half(z) - 0.02), -z); }
  const dg = new THREE.ShapeGeometry(s); dg.rotateX(-PI / 2); const d = mesh(dg, o.dek || kayu('#a97c52'), p, [0, H * 0.92, 0]);
  return { half, h };
}
export function perahu(p, o = {}) { // colourful wooden fishing boat with outriggers
  const g = group(p); const L = 5, W = 1.1; lambung(g, L, W, 0.55, cat(o.warna || '#2f8f5a'), { haluan: 0.8, buritan: 0.5, lengkung: 0.3 });
  for (const sd of [-1, 1]) { bx(g, 0.04, 0.08, L * 0.9, cat('#f2c94c'), [sd * (W / 2 - 0.03), 0.52, 0]); bx(g, 0.04, 0.05, L * 0.85, cat('#c8202e'), [sd * (W / 2 - 0.02), 0.42, 0]); }
  for (const z of [-1.1, 1.1]) { tabung(g, [-1.6, 0.62, z], [1.6, 0.62, z], 0.035, kayu('#6b4a32')); for (const sd of [-1, 1]) tabung(g, [sd * 1.6, 0.62, z], [sd * 1.7, 0.2, z], 0.03, kayu('#6b4a32')); }
  for (const sd of [-1, 1]) { const f = mesh(new THREE.CapsuleGeometry(0.07, 3.4, 4, 8), M('#e9e1d3', { roughness: 0.8 }), g, [sd * 1.7, 0.18, 0], [PI / 2, 0, 0]); f.castShadow = false; }
  for (let i = 0; i < 3; i++) bx(g, W * 0.8, 0.04, 0.22, kayu('#8b5a3c'), [0, 0.45, -1 + i]);
  bx(g, 0.25, 0.3, 0.4, M('#3a3a3e', { roughness: 0.6 }), [0, 0.6, -2.1], [0, 0, 0], 0.04); tabung(g, [0, 0.5, -2.25], [0, -0.1, -2.6], 0.02, besi());
  g.userData.panjang = L; return g;
}
export function speedboat(p, o = {}) {
  const g = group(p); const L = 5.2, W = 1.9; lambung(g, L, W, 0.8, cat('#f6f6f4'), { haluan: 0.45, buritan: 0.05, lengkung: 0.1, dek: doff('#e9e1d3') });
  for (const sd of [-1, 1]) { bx(g, 0.03, 0.1, L * 0.7, cat(o.warna || '#c8202e'), [sd * (W / 2 - 0.02), 0.55, -0.3]); }
  const ws = group(g, [0, 0.8, 0.5]); mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.42, 16, 1, true, -PI / 2.2, PI / 1.1), kacaBening(), ws, [0, 0.2, -0.4], [0, PI, 0]);
  bx(g, 1.4, 0.35, 0.5, doff('#2a3a4a'), [0, 0.95, -0.3], [0, 0, 0], 0.08); bx(g, 1.5, 0.3, 0.5, doff('#2a3a4a'), [0, 0.95, -1.6], [0, 0, 0], 0.08);
  cy(g, 0.12, 0.12, 0.04, plastik(), [0.35, 1.15, 0.0], [0.9, 0, 0], 16); const mo = group(g, [0, 0.6, -L / 2 - 0.1]); bx(mo, 0.45, 0.6, 0.45, M('#1b1b1e', { roughness: 0.4, metalness: 0.3 }), [0, 0.2, 0], [0, 0, 0], 0.1); bx(mo, 0.12, 0.8, 0.2, besi(), [0, -0.4, 0]);
  for (let i = 0; i < 10; i++) { const z = -2 + i * 0.4; for (const sd of [-1, 1]) cy(g, 0.012, 0.012, 0.25, krom(), [sd * (W / 2 - 0.12) * Math.min(1, (L / 2 - z) / 1.4), 0.95, z], [0, 0, 0], 6); }
  g.userData.panjang = L; return g;
}
export function jetski(p, o = {}) { const g = group(p); lambung(g, 2.6, 0.95, 0.5, cat(o.warna || '#f2c94c'), { haluan: 0.4, buritan: 0.1, dek: doff('#1b1b1e') }); bx(g, 0.4, 0.22, 0.95, doff('#1b1b1e'), [0, 0.6, -0.35], [0, 0, 0], 0.1); const hb = group(g, [0, 0.85, 0.45]); bx(hb, 0.25, 0.25, 0.25, cat(o.warna || '#f2c94c'), [0, -0.1, 0], [0.3, 0, 0], 0.06); tabung(hb, [-0.35, 0.05, -0.05], [0.35, 0.05, -0.05], 0.02, plastik()); return g; }
export function ferry(p, o = {}) {
  const g = group(p); const L = 26, W = 6.2; lambung(g, L, W, 2.4, cat('#f6f6f4'), { haluan: 0.5, buritan: 0.05, lengkung: 0.12, dek: doff('#9aa0a6') });
  for (const sd of [-1, 1]) { bx(g, 0.05, 0.7, L * 0.82, cat(o.warna || '#2f5d82'), [sd * (W / 2 - 0.05), 0.75, -0.8]); for (let i = 0; i < 16; i++) cy(g, 0.12, 0.12, 0.05, rongga(), [sd * (W / 2 - 0.04), 1.6, -10 + i * 1.3], [0, 0, PI / 2], 10); }
  const sup = group(g, [0, 2.3, -2]); bx(sup, W - 1.0, 2.2, 15, M('#f6f6f4', { roughness: 0.5 }), [0, 1.1, 0], [0, 0, 0], 0.15); for (const sd of [-1, 1]) for (let i = 0; i < 12; i++) mesh(new THREE.PlaneGeometry(0.9, 0.8), kaca(), sup, [sd * ((W - 1) / 2 + 0.01), 1.3, -6.5 + i * 1.15], [0, sd * PI / 2, 0], [1, 1, 1], false);
  bx(sup, W - 1.6, 1.8, 6, M('#f6f6f4', { roughness: 0.5 }), [0, 3.1, -2.5], [0, 0, 0], 0.15); mesh(new THREE.PlaneGeometry(W - 1.8, 0.7), kaca(), sup, [0, 3.4, 0.51], [0, 0, 0], [1, 1, 1], false);
  for (const sd of [-1, 1]) { bx(sup, 0.05, 1.0, 14.6, krom(), [sd * ((W - 1) / 2 + 0.3), 2.7, 0]); for (let i = 0; i < 3; i++) { const lb = group(sup, [sd * ((W - 1) / 2 + 0.5), 2.0, -5 + i * 3]); mesh(new THREE.CapsuleGeometry(0.4, 1.6, 4, 10), cat('#f28c1b'), lb, [0, 0, 0], [PI / 2, 0, 0]); } }
  cy(sup, 0.7, 0.8, 2.6, cat(o.cerobong || '#c8202e'), [0, 5.0, -4.5], [0, 0, 0], 16); cy(sup, 0.72, 0.72, 0.4, rongga(), [0, 6.2, -4.5], [0, 0, 0], 16);
  tabung(sup, [0, 4, -1.5], [0, 7.5, -1.5], 0.06, krom()); g.userData.panjang = L; return g;
}
export function pesawat(p, o = {}) {
  const g = group(p); const w = cat('#f4f4f2'), L = 18, R = 1.0;
  const prof = []; for (let i = 0; i <= 30; i++) { const t = i / 30; const z = -L / 2 + t * L; let r = R; if (t > 0.86) r = R * Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)); if (t < 0.28) r = R * (0.25 + 0.75 * Math.sin((t / 0.28) * PI / 2)); prof.push(V2(Math.max(0.001, r), z)); }
  const fus = mesh(new THREE.LatheGeometry(prof, 24), w, g, [0, 0, 0], [PI / 2, 0, 0]); fus.scale.set(1, 1, 1);
  for (let i = 0; i < 22; i++) for (const sd of [-1, 1]) bx(g, 0.02, 0.22, 0.16, rongga(), [sd * (R - 0.01), 0.25, -5.5 + i * 0.55]);
  mesh(new THREE.SphereGeometry(0.5, 12, 8, 0, PI * 2, 0, PI / 2), kaca(), g, [0, 0.3, 7.7], [0.9, 0, 0], [1.4, 0.6, 1]);
  for (const sd of [-1, 1]) { const s = new THREE.Shape([V2(0, 1.6), V2(0, -1.4), V2(sd * 8.5, -3.2), V2(sd * 8.5, -2.2)]); const wg = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 }); mesh(wg, w, g, [0, -0.45, 0.5], [PI / 2, 0, 0]).position.y = -0.35;
    const en = group(g, [sd * 3.4, -0.9, 1.6]); mesh(new THREE.LatheGeometry([V2(0.42, -1.2), V2(0.55, -0.7), V2(0.58, 0.6), V2(0.5, 1.0), V2(0.42, 1.0)], 18), M('#cfd2d6', { metalness: 0.6, roughness: 0.3 }), en, [0, 0, 0], [PI / 2, 0, 0]); cy(en, 0.45, 0.45, 0.05, rongga(), [0, 0, 1.0], [PI / 2, 0, 0], 18);
    bx(g, 0.08, 0.9, 0.5, cat(o.warna || '#c8202e'), [sd * 8.55, 0.05, -2.6], [0, 0, sd * 0.15]);
    const hs = new THREE.Shape([V2(0, 0.6), V2(0, -0.7), V2(sd * 3.2, -1.4), V2(sd * 3.2, -0.8)]); mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.1, bevelEnabled: false }), w, g, [0, 0.4, -7.6], [PI / 2, 0, 0]); }
  const fin = new THREE.Shape([V2(0, 0), V2(2.6, 0), V2(1.2, 3.4), V2(0.2, 3.4)]); const fm = mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.14, bevelEnabled: false }), cat(o.warna || '#c8202e'), g, [-0.07, 0.6, -6.2], [0, -PI / 2, 0]);
  for (const sd of [-1, 1]) bx(g, 0.01, 0.18, L * 0.7, cat(o.warna || '#c8202e'), [sd * (R + 0.001), -0.05, 0.5]);
  g.userData.panjang = L; return g;
}
export function helikopter(p, o = {}) {
  const g = group(p); const m = cat(o.warna || '#2f5d82');
  mesh(new THREE.SphereGeometry(1.1, 20, 14), m, g, [0, 0, -0.2], [0, 0, 0], [0.95, 0.85, 1.55]); mesh(new THREE.SphereGeometry(0.98, 18, 12, 0, PI * 2, 0, PI / 2), kaca(), g, [0, 0.05, 0.75], [1.2, 0, 0], [0.9, 0.9, 0.9]);
  mesh(new THREE.LatheGeometry([V2(0.36, 0), V2(0.28, 1.6), V2(0.14, 3.6), V2(0.12, 3.8)], 14), m, g, [0, 0.25, -1.6], [-PI / 2, 0, 0]);
  const tf = new THREE.Shape([V2(0, 0), V2(0.7, 0), V2(0.9, 1.1), V2(0.5, 1.1)]); mesh(new THREE.ExtrudeGeometry(tf, { depth: 0.06, bevelEnabled: false }), m, g, [-0.03, 0.2, -5.2], [0, -PI / 2, 0]);
  bx(g, 1.4, 0.05, 0.4, m, [0, 0.3, -4.9]); const tr = group(g, [0.18, 0.95, -5.0]); for (let i = 0; i < 2; i++) bx(tr, 0.02, 1.1, 0.12, plastik(), [0, 0, 0], [i * PI / 2, 0, 0]);
  bx(g, 0.9, 0.4, 1.4, m, [0, 0.95, -0.6], [0, 0, 0], 0.15); cy(g, 0.08, 0.08, 0.5, besi(), [0, 1.3, -0.3], [0, 0, 0], 10);
  for (const sd of [-1, 1]) { tabung(g, [sd * 0.75, -1.25, -1.2], [sd * 0.75, -1.25, 1.1], 0.05, besi()); tabung(g, [sd * 0.75, -1.25, 1.1], [sd * 0.75, -1.1, 1.35], 0.05, besi()); for (const z of [-0.7, 0.5]) tabung(g, [sd * 0.75, -1.25, z], [sd * 0.4, -0.7, z], 0.04, besi()); }
  const rot = group(g, [0, 1.55, -0.3]); for (let i = 0; i < 4; i++) { const pv = group(rot); pv.rotation.y = i * PI / 2; bx(pv, 0.26, 0.03, 4.0, plastik(), [0, 0, 2.0], [0, 0, 0.05]); } cy(rot, 0.18, 0.18, 0.15, besi(), [0, 0, 0], [0, 0, 0], 12);
  g.userData.rotor = rot; g.userData.ekor = tr; g.userData.panjang = 6; return g;
}

// helper: spin wheels from a speed (m/s)
export function putarRoda(g, jarak) { for (const R of g.userData.roda || []) { const r = R.children[0]?.geometry?.parameters?.points?.[2]?.x || 0.34; R.rotation.x = jarak / Math.max(0.1, r); } }
