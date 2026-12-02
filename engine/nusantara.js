// nusantara.js — Indonesian landmark and regional sets for motion-3D aan.
// The pair stands near the origin; the landmark sits on the +x side (behind the second
// character in two-shots), local scenery and people fill the other directions. Floors at y=0.
import { THREE, RoundedBoxGeometry, M, mesh, group, rng, canvasTex } from './core.js';
import { buildPed, animPed } from './world.js';

export const NUSANTARA_INFO = {
  monas: {}, kotatua: {}, gedungsate: {}, malioboro: {}, tugujogja: {}, borobudur: {}, prambanan: {}, bromo: {}, joglo: {}, angkringan: { sit: true },
  jamgadang: {}, rumahgadang: {}, danautoba: {}, ampera: {}, pura: {}, pasarterapung: {}, toraja: {}, komodo: {}, rajaampat: {}, honai: {},
};

const box = (p, w, h, d, c, pos, rot = [0, 0, 0], o = {}) => mesh(o.round ? new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.15) : new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? M(c, o) : c, p, pos, rot);
const cyl = (p, r1, r2, h, c, pos, seg = 18, rot = [0, 0, 0]) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), typeof c === 'string' ? M(c) : c, p, pos, rot);
const cone = (p, r, h, c, pos, seg = 16, rot = [0, 0, 0], sc = [1, 1, 1]) => mesh(new THREE.ConeGeometry(r, h, seg), typeof c === 'string' ? M(c) : c, p, pos, rot, sc);
const ball = (p, r, c, pos, sc = [1, 1, 1]) => mesh(new THREE.SphereGeometry(r, 14, 10), typeof c === 'string' ? M(c) : c, p, pos, [0, 0, 0], sc);
const tex = (w, h, draw, rx = 1, ry = 1) => { const t = canvasTex(w, h, draw); t.repeat.set(rx, ry); return t; };
const noise = (base, dots, n = 1600, seed = 3) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); } });
const paving = (c1, c2) => tex(256, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.strokeStyle = c2; g.lineWidth = 3; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 32) % 2 ? 0 : 32; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } });
const label = (text, bg, fg, w = 256) => canvasTex(w, 64, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText(text, W / 2, 44); });
function ground(root, map, c, rep = 30) { const m = mesh(new THREE.PlaneGeometry(200, 200), M(c, { map, roughness: 1 }), root, [0, 0, 0], [-Math.PI / 2, 0, 0]); m.castShadow = false; if (map) map.repeat.set(rep, rep); return m; }
function water(root, c, pos, size, dyn, y = -0.35) { const geo = new THREE.PlaneGeometry(size[0], size[1], 40, 40); const m = mesh(geo, M(c, { roughness: 0.15, metalness: 0.15 }), root, [pos[0], y, pos[1]], [-Math.PI / 2, 0, 0]); m.castShadow = false; const P = geo.attributes.position, base = Float32Array.from(P.array); dyn.push((t) => { for (let i = 0; i < P.count; i++) P.array[i * 3 + 2] = Math.sin(base[i * 3] * 0.35 + t * 1.1) * 0.05 + Math.cos(base[i * 3 + 1] * 0.3 + t * 0.8) * 0.05; P.needsUpdate = true; }); return m; }
function hills(root, cols, R0, n, h0, seed = 1, y = -2) { const r = rng(seed); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 0.3, R = R0 + r() * R0 * 0.4, s = 10 + r() * 14; ball(root, s, cols[i % cols.length], [Math.cos(a) * R, y, Math.sin(a) * R], [1.4, (h0 + r() * h0) / s, 1.1]); } }
function tree(root, x, z, s = 1, c = '#5d9a4a') { const g = group(root, [x, 0, z]); g.scale.setScalar(s); cyl(g, 0.12, 0.18, 2.2, '#6b4a32', [0, 1.1, 0], 8); for (let i = 0; i < 4; i++) ball(g, 0.8, c, [Math.sin(i * 1.7) * 0.5, 2.6 + (i % 2) * 0.5, Math.cos(i * 1.7) * 0.5]); }
function palm(root, x, z, s = 1, lean = 0.15) { const g = group(root, [x, 0, z]); g.scale.setScalar(s); g.rotation.z = lean; for (let i = 0; i < 8; i++) cyl(g, 0.12, 0.14, 0.55, '#9a7a52', [0, 0.28 + i * 0.52, 0], 8); const lm = M('#3f8a45', { side: THREE.DoubleSide }); for (let i = 0; i < 7; i++) { const f = group(g, [0, 4.3, 0]); f.rotation.set(0, i * 0.9, -0.6); box(f, 2.2, 0.03, 0.42, lm, [1.0, 0, 0]); } }
function people(root, spots, dyn, walk) {
  const cols = ['#4f6d8f', '#c46a3c', '#6b8f5a', '#8a4f7d', '#e5d8b8', '#a93f3f', '#3e5a74'];
  spots.forEach(([x, z, y], i) => { const P = buildPed(root, cols[i % 7], '#2d2d33', ['#d8a582', '#c98e6a', '#b77a58'][i % 3], '#1a1410', 0.95); animPed(P, x, z, y, 0, 0); });
  if (walk) { const P = buildPed(root, '#e9b44c', '#2d2d33', '#c98e6a', '#1a1410', 0.95); dyn.push((t) => { const u = ((t * 0.08) % 1) * 2 - 1; animPed(P, walk[0] + u * walk[2], walk[1], walk[2] > 0 ? Math.PI / 2 : -Math.PI / 2, t * 8, 1); }); }
}
function sign(root, text, pos, rotY = 0, bg = '#1e3a5a', fg = '#ffffff', w = 3) { mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: label(text, bg, fg), side: THREE.DoubleSide }), root, pos, [0, rotY, 0], [1, 1, 1], false); }
function stupa(p, x, y, z, s = 1, c = '#8f8a80') { const g = group(p, [x, y, z]); g.scale.setScalar(s); ball(g, 0.5, c, [0, 0.35, 0], [1, 0.9, 1]); cyl(g, 0.1, 0.16, 0.35, c, [0, 0.9, 0], 8); cyl(g, 0.55, 0.55, 0.12, c, [0, 0.04, 0], 16); return g; }
function gonjong(p, w, d, h, c, pos) { // curved horn roof (Minang): two stretched cones on each end + saddle
  const g = group(p, pos); box(g, w * 0.7, h * 0.35, d, c, [0, h * 0.18, 0], [0, 0, 0]);
  for (const s of [-1, 1]) { const horn = cone(g, d * 0.5, w * 0.55, c, [s * w * 0.42, h * 0.55, 0], 10, [0, 0, -s * 1.15], [1, 1, 0.6]); }
  for (const s of [-1, 1]) cone(g, d * 0.4, w * 0.35, c, [s * w * 0.18, h * 0.6, 0], 10, [0, 0, -s * 0.9], [1, 1, 0.55]);
  return g;
}
function boatShape(p, len, c, pos, rotY = 0) { const g = group(p, pos); g.rotation.y = rotY; box(g, len, 0.4, 0.9, c, [0, 0.2, 0], [0, 0, 0], { round: true }); for (const s of [-1, 1]) cone(g, 0.45, 0.7, c, [s * len / 2, 0.3, 0], 4, [0, 0, -s * Math.PI / 2], [1, 1, 0.9]); return g; }

export function buildNusantara(scene, cfg = {}) {
  const kind = cfg.set, time = cfg.time || 'noon', night = time === 'night';
  const root = group(scene); const dyn = []; const seats = cfg.seats || [];
  const lamp = (x, z, h = 3, c = '#2a2a2e') => { cyl(root, 0.05, 0.07, h, c, [x, h / 2, z], 8); ball(root, 0.18, M('#fff3d0', { emissive: '#ffd890', emissiveIntensity: night ? 1.6 : 0.2 }), [x, h + 0.1, z]); if (night) { const L = new THREE.PointLight('#ffd7a0', 3, 9, 2); L.position.set(x, h, z); root.add(L); } };

  if (kind === 'monas') {
    ground(root, paving('#d8d2c4', '#c4bdae'), '#ffffff', 40);
    const g = group(root, [26, 0, 6]);
    box(g, 26, 1.2, 26, '#e9e5dc', [0, 0.6, 0]); box(g, 18, 3.5, 18, '#e9e5dc', [0, 2.9, 0]); box(g, 19, 0.3, 19, '#cfc9bd', [0, 4.7, 0]);
    cyl(g, 1.6, 3.2, 46, '#f2efe8', [0, 27, 0], 4, [0, Math.PI / 4, 0]); box(g, 6, 1.2, 6, '#e9e5dc', [0, 50.4, 0]);
    cyl(g, 1.1, 1.4, 3, '#d4a017', [0, 52.5, 0], 12); cone(g, 1.4, 5, M('#ffcc33', { emissive: '#d4a017', emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.3 }), [0, 56.5, 0], 10);
    for (let i = 0; i < 14; i++) tree(root, -14 + (i % 7) * 4.5, i < 7 ? -10 : 12, 1.1);
    lamp(-3, -3.2); lamp(3, 4); people(root, [[-5, 2, 1], [-6, 3, 2], [5, -5, 0.4], [9, 3, -1]], dyn, [0, -6, 8]);
    sign(root, 'MONAS', [-6, 2.5, -6], 0.6, '#c0392b');
  } else if (kind === 'kotatua') {
    ground(root, paving('#b9a88f', '#a79579'), '#ffffff', 40);
    const b = group(root, [22, 0, 4]); b.rotation.y = -Math.PI / 2;
    box(b, 34, 10, 9, '#f4f1ea', [0, 5, 0]); box(b, 35, 0.6, 9.6, '#e9e2d2', [0, 10.2, 0]); mesh(new THREE.ConeGeometry(25, 4, 4, 1), M('#b5482f'), b, [0, 12.4, 0], [0, Math.PI / 4, 0], [1, 1, 0.27]);
    for (let f = 0; f < 2; f++) for (let i = 0; i < 12; i++) { box(b, 1.2, 2.6, 0.2, '#2f5d3a', [-14.5 + i * 2.65, 2.2 + f * 4.4, 4.55]); box(b, 1.4, 0.2, 0.3, '#e9e2d2', [-14.5 + i * 2.65, 3.6 + f * 4.4, 4.6]); }
    const tw = group(b, [0, 12, 0]); box(tw, 3, 3, 3, '#f4f1ea', [0, 1.5, 0]); cyl(tw, 1.4, 1.6, 2, '#f4f1ea', [0, 4, 0], 8); cone(tw, 1.8, 2.2, '#b5482f', [0, 6.1, 0], 8); cyl(tw, 0.8, 0.8, 0.1, '#ffffff', [0, 1.7, 1.55], 20, [Math.PI / 2, 0, 0]);
    sign(root, 'MUSEUM FATAHILLAH', [17.3, 9.2, 4], -Math.PI / 2, '#3a2a20', '#f2d9a6', 6);
    const cols = ['#e94b3c', '#f2c94c', '#3a8fd1', '#e8577a', '#6b8f5a'];
    for (let i = 0; i < 7; i++) { const g = group(root, [6 + i * 1.1, 0, -3 + (i % 2) * 0.3]); g.rotation.y = 0.2; for (const z of [-0.55, 0.55]) mesh(new THREE.TorusGeometry(0.33, 0.03, 8, 20), M('#1b1b1e'), g, [0, 0.35, z], [0, Math.PI / 2, 0]); box(g, 0.05, 0.05, 1.0, cols[i % 5], [0, 0.62, 0], [0.2, 0, 0]); box(g, 0.05, 0.5, 0.05, cols[i % 5], [0, 0.55, -0.2]); cone(g, 0.3, 0.12, cols[(i + 2) % 5], [0, 1.15, -0.25], 12); }
    lamp(-4, -2, 3.2, '#1b1b1e'); lamp(4, 5, 3.2, '#1b1b1e'); people(root, [[8, -4.2, 0], [12, 2, -1.2], [-6, 4, 2]], dyn, [2, 7, 9]);
  } else if (kind === 'gedungsate') {
    ground(root, noise('#6aa650', ['#5f9a45', '#76b05a'], 2400, 4), '#ffffff', 30);
    const path = mesh(new THREE.PlaneGeometry(40, 3), M('#cfc8b8'), root, [10, 0.01, 0.6], [-Math.PI / 2, 0, 0]); path.castShadow = false;
    const b = group(root, [26, 0, 2]); b.rotation.y = -Math.PI / 2;
    box(b, 40, 8, 10, '#f4f1ea', [0, 4, 0]); for (let i = 0; i < 16; i++) box(b, 1.1, 3, 0.2, '#6b4a32', [-18 + i * 2.4, 3.5, 5.05]);
    box(b, 12, 4, 8, '#f4f1ea', [0, 10, 0]); for (let k = 0; k < 3; k++) mesh(new THREE.ConeGeometry(8 - k * 2.2, 2.2, 4), M('#5a5f66'), b, [0, 12.8 + k * 1.8, 0], [0, Math.PI / 4, 0], [1, 1, 0.75]);
    cyl(b, 0.12, 0.12, 5, '#2a2a2e', [0, 19.5, 0], 8); for (let i = 0; i < 6; i++) ball(b, 0.32, '#3a3d42', [0, 17.8 + i * 0.6, 0], [1, 0.7, 1]);
    for (let i = 0; i < 8; i++) tree(root, 10 + i * 3.2, i % 2 ? -8 : 9, 1.2); people(root, [[6, -3, 0.3], [-5, 3, 2.2]], dyn, [4, 6, 8]); lamp(-3, -3); sign(root, 'GEDUNG SATE', [-7, 1.6, -3], 0.7, '#2f5d3a');
  } else if (kind === 'malioboro') {
    ground(root, paving('#c9c0ae', '#b7ad99'), '#ffffff', 30);
    const road = mesh(new THREE.PlaneGeometry(200, 7), M('#3d3f44'), root, [0, 0.01, 7], [-Math.PI / 2, 0, 0]); road.castShadow = false;
    const r = rng(23); const shopCols = ['#e9b44c', '#e94b3c', '#3a8fd1', '#6b8f5a', '#f2efe8', '#e8577a'];
    for (let i = 0; i < 14; i++) { const x = -26 + i * 4.2; box(root, 4, 6 + r() * 3, 4, shopCols[i % 6], [x, 3.5, -5]); box(root, 4.1, 0.2, 1.6, '#f4f1ea', [x, 3.2, -2.6]); sign(root, ['BATIK', 'BAKPIA', 'OLEH-OLEH', 'KAOS', 'GUDEG', 'KERAJINAN'][i % 6], [x, 4.2, -2.95], 0, '#3a2a20', '#f2d9a6', 3.4); }
    const sg = group(root, [6, 0, 2.6]); cyl(sg, 0.08, 0.08, 3.6, '#2f5d3a', [0, 1.8, 0], 8); mesh(new THREE.PlaneGeometry(2.6, 0.55), new THREE.MeshStandardMaterial({ map: label('JL. MALIOBORO', '#2f5d3a', '#ffffff'), side: THREE.DoubleSide }), sg, [0, 3.4, 0], [0, 0.4, 0], [1, 1, 1], false);
    for (let i = 0; i < 5; i++) lamp(-12 + i * 6, 2.8, 3.4, '#2f5d3a');
    const becak = (x, z, c, yaw) => { const g = group(root, [x, 0, z]); g.rotation.y = yaw; box(g, 1.0, 0.6, 0.8, c, [0, 0.75, 0.3], [0, 0, 0], { round: true }); box(g, 1.0, 0.8, 0.1, c, [0, 1.2, -0.05]); mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.0, 12, 1, true, 0, Math.PI), M('#1e3a5a', { side: THREE.DoubleSide }), g, [0, 1.45, 0.3], [0, 0, Math.PI / 2]); for (const s of [-0.5, 0.5]) mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 16), M('#1b1b1e'), g, [s, 0.3, 0.3], [0, Math.PI / 2, 0]); mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 16), M('#1b1b1e'), g, [0, 0.3, -1.0], [0, Math.PI / 2, 0]); box(g, 0.05, 0.05, 1.1, '#333', [0, 0.6, -0.5]); };
    becak(4, 5.2, '#c0392b', Math.PI / 2); becak(-6, 4.8, '#2f5d82', -Math.PI / 2); becak(10, 4.6, '#e9b44c', Math.PI / 2);
    people(root, [[-3, -1.8, 0.2], [8, -1.6, -0.4], [11, -2, 0], [-8, 1, 1.5]], dyn, [0, 1.5, 12]);
  } else if (kind === 'tugujogja') {
    ground(root, paving('#cfc8b8', '#bcb4a2'), '#ffffff', 30);
    for (const [w, d, x, z] of [[200, 8, 0, 14], [8, 200, 14, 0]]) { const m = mesh(new THREE.PlaneGeometry(w, d), M('#3d3f44'), root, [x, 0.01, z], [-Math.PI / 2, 0, 0]); m.castShadow = false; }
    const t = group(root, [14, 0, 14]); cyl(t, 4.5, 4.5, 0.5, '#e9e5dc', [0, 0.25, 0], 24); box(t, 3, 2, 3, '#f4f1ea', [0, 1.5, 0]); box(t, 3.3, 0.3, 3.3, '#d4a017', [0, 2.6, 0]); cyl(t, 0.9, 1.2, 9, '#f4f1ea', [0, 7.2, 0], 12); for (let i = 0; i < 4; i++) box(t, 0.2, 9, 0.2, '#d4a017', [Math.cos(i * 1.57) * 1.0, 7, Math.sin(i * 1.57) * 1.0]); cone(t, 1.0, 2.2, '#d4a017', [0, 12.8, 0], 12); ball(t, 0.3, '#ffcc33', [0, 14.1, 0]);
    for (let i = 0; i < 6; i++) box(root, 5, 7 + i % 3 * 2, 5, ['#e9d8a6', '#d9c4a1', '#c9a98a'][i % 3], [-14 + i * 6, 4, -8]);
    lamp(-2, -3); lamp(4, 6); people(root, [[-4, 2, 1], [6, -3, 0], [9, 4, -2]], dyn, [0, 9, 10]); sign(root, 'TUGU JOGJA', [-6, 2.2, 3], 1.2, '#3a2a20', '#f2d9a6');
  } else if (kind === 'borobudur') {
    ground(root, noise('#6aa650', ['#5f9a45', '#76b05a'], 2400, 5), '#ffffff', 30);
    const stone = M('#8f8a80', { roughness: 1 });
    const b = group(root, [30, 0, 4]);
    for (let k = 0; k < 6; k++) { const s = 34 - k * 4.4; box(b, s, 2, s, stone, [0, 1 + k * 2, 0]); for (let i = 0; i < 8; i++) for (const sd of [-1, 1]) { stupa(b, -s / 2 + 1 + i * (s - 2) / 7, 2 + k * 2, sd * s / 2 * 0.98, 0.45, '#827d73'); } }
    for (let k = 0; k < 3; k++) { const R = 8 - k * 2.4, n = 16 - k * 4; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; stupa(b, Math.cos(a) * R, 12 + k * 0.8, Math.sin(a) * R, 1.1); } cyl(b, R + 1, R + 1.2, 0.8, stone, [0, 11.6 + k * 0.8, 0], 32); }
    stupa(b, 0, 14.4, 0, 2.6);
    hills(root, ['#4f7a52', '#5f8a5a', '#6b9a66'], 90, 14, 18, 3); for (const [x, z] of [[-6, -6], [-9, 4], [6, -8], [8, 9]]) palm(root, x, z, 1.1);
    people(root, [[8, -2, 1.4], [10, 2.5, 1.8]], dyn, [-2, 5, 8]);
  } else if (kind === 'prambanan') {
    ground(root, noise('#7fb35a', ['#6da34b', '#8cc066'], 2400, 6), '#ffffff', 30);
    const stone = M('#7d776d', { roughness: 1 });
    const temple = (x, z, s) => { const g = group(root, [x, 0, z]); g.scale.setScalar(s); box(g, 8, 2, 8, stone, [0, 1, 0]); box(g, 5.5, 5, 5.5, stone, [0, 4.5, 0]); for (let k = 0; k < 7; k++) { box(g, 5 - k * 0.65, 1.2, 5 - k * 0.65, stone, [0, 7.6 + k * 1.2, 0]); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cone(g, 0.25, 0.7, stone, [a * (2.3 - k * 0.32), 8.5 + k * 1.2, b * (2.3 - k * 0.32)], 6); } cone(g, 0.6, 3, stone, [0, 17, 0], 8); box(g, 1.6, 2.4, 0.4, '#3a362f', [0, 3.2, 2.8]); };
    temple(28, 4, 1.6); temple(24, -12, 1.0); temple(24, 20, 1.0); temple(40, -6, 0.8); temple(40, 14, 0.8);
    hills(root, ['#5f7f8f', '#6f8f9a'], 110, 10, 22, 4); for (let i = 0; i < 6; i++) tree(root, -8 + i * 3, -9, 1.1);
    people(root, [[9, -3, 1.2], [12, 3, 2]], dyn, [0, 6, 8]);
  } else if (kind === 'bromo') {
    ground(root, noise('#8a7f74', ['#7d736a', '#978b7f', '#6f665e'], 3000, 7), '#ffffff', 40);
    const g = group(root, [40, 0, 0]);
    mesh(new THREE.CylinderGeometry(9, 26, 22, 28, 1, true), M('#6f665e', { roughness: 1, side: THREE.DoubleSide }), g, [0, 11, 0]); cyl(g, 9.5, 9.5, 0.6, '#3a332e', [0, 21.8, 0], 28);
    const smoke = []; const sm = M('#e9e6e1', { transparent: true, opacity: 0.55, roughness: 1 }); for (let i = 0; i < 9; i++) smoke.push(ball(g, 4 + i * 0.5, sm, [0, 24, 0]));
    dyn.push((t) => smoke.forEach((s, i) => { const u = (t * 0.06 + i / 9) % 1; s.position.set(Math.sin(i) * 2 + u * 6, 22 + u * 22, Math.cos(i) * 2); s.scale.setScalar(0.6 + u); s.material.opacity = 0.55 * (1 - u); }));
    const batok = group(root, [24, 0, -22]); mesh(new THREE.ConeGeometry(16, 20, 40, 1), M('#5f7a52', { roughness: 1 }), batok, [0, 10, 0]); for (let i = 0; i < 20; i++) box(batok, 0.6, 18, 0.4, '#4f6a46', [Math.cos(i * 0.314) * 8, 9, Math.sin(i * 0.314) * 8], [Math.sin(i * 0.314) * 0.6, 0, -Math.cos(i * 0.314) * 0.6]);
    hills(root, ['#7d736a', '#6f665e', '#8a7f74'], 120, 14, 30, 7);
    const jeep = (x, z, c, y) => { const j = group(root, [x, 0, z]); j.rotation.y = y; box(j, 1.8, 1.1, 3.8, c, [0, 0.95, 0], [0, 0, 0], { round: true }); box(j, 1.7, 0.7, 2, '#2b3440', [0, 1.75, -0.3]); for (const [a, b] of [[-0.85, 1.2], [0.85, 1.2], [-0.85, -1.2], [0.85, -1.2]]) cyl(j, 0.42, 0.42, 0.3, '#1b1b1e', [a, 0.42, b], 14, [0, 0, Math.PI / 2]); };
    jeep(-6, -5, '#c0392b', 0.6); jeep(8, -6, '#f4f1ea', -0.5); jeep(-9, 4, '#3a8fd1', 2.2);
    people(root, [[-5, -2.5, 0.5], [7, -3.5, 0]], dyn, null); sign(root, 'BROMO', [-4, 1.4, 5], 2.4, '#5a3c28', '#f2d9a6', 2);
  } else if (kind === 'joglo') {
    ground(root, paving('#b9a88f', '#a79579'), '#ffffff', 30);
    const j = group(root, [0, 0, 0]); box(j, 14, 0.25, 14, '#8b5a3c', [0, 0.12 - 0.13, 0]);
    for (const x of [-6, -2, 2, 6]) for (const z of [-6, -2, 2, 6]) if (Math.abs(x) === 6 || Math.abs(z) === 6 || (Math.abs(x) === 2 && Math.abs(z) === 2)) cyl(j, 0.18, 0.2, 4.4, '#6b4a32', [x, 2.2, z], 10);
    mesh(new THREE.ConeGeometry(11.5, 3.6, 4), M('#7a4a2a'), j, [0, 6.2, 0], [0, Math.PI / 4, 0]); mesh(new THREE.ConeGeometry(5, 3.5, 4), M('#6b3e22'), j, [0, 9.2, 0], [0, Math.PI / 4, 0]);
    box(j, 4, 0.08, 4, '#c9a24a', [0, 4.4, 0]); for (let i = 0; i < 5; i++) box(j, 0.08, 0.08, 4, '#8b5a3c', [-1.6 + i * 0.8, 4.36, 0]);
    const gm = group(root, [4.2, 0, -3.6]); for (let i = 0; i < 6; i++) { box(gm, 0.9, 0.35, 0.5, '#8b2a1a', [-2 + (i % 3) * 1.1, 0.2, Math.floor(i / 3) * 0.8]); for (let k = 0; k < 2; k++) ball(gm, 0.12, '#c9a24a', [-2.2 + (i % 3) * 1.1 + k * 0.4, 0.42, Math.floor(i / 3) * 0.8], [1, 0.5, 1]); }
    const gong = group(root, [-4.6, 0, -4.8]); box(gong, 0.1, 2, 0.1, '#6b4a32', [-1, 1, 0]); box(gong, 0.1, 2, 0.1, '#6b4a32', [1, 1, 0]); box(gong, 2.2, 0.15, 0.15, '#8b2a1a', [0, 2, 0]); cyl(gong, 0.6, 0.6, 0.15, '#c9a24a', [0, 1.2, 0], 24, [Math.PI / 2, 0, 0]);
    for (const [x, z] of [[-10, -9], [10, -9], [-11, 8], [11, 9]]) tree(root, x, z, 1.3, '#4f8a43');
    const L = new THREE.PointLight('#ffcf8a', night ? 3 : 1, 12, 2); L.position.set(0, 4, 0); root.add(L);
  } else if (kind === 'angkringan') {
    ground(root, paving('#7d7a74', '#6f6c66'), '#ffffff', 30);
    const road = mesh(new THREE.PlaneGeometry(200, 7), M('#34363b'), root, [0, 0.01, 6.5], [-Math.PI / 2, 0, 0]); road.castShadow = false;
    const g = group(root, [1.6, 0, -1.6]); g.rotation.y = -0.6; box(g, 1.8, 0.9, 0.9, '#8b5a3c', [0, 0.6, 0]); box(g, 1.9, 0.05, 1.0, '#c9a27a', [0, 1.08, 0]); for (const a of [-0.85, 0.85]) box(g, 0.05, 0.9, 0.05, '#5a3c28', [a, 1.5, -0.35]); mesh(new THREE.PlaneGeometry(2.4, 1.6), M('#2f5d82', { side: THREE.DoubleSide }), g, [0, 2.0, 0], [-Math.PI / 2 + 0.2, 0, 0]);
    for (let i = 0; i < 3; i++) cyl(g, 0.16, 0.18, 0.3, '#b8b8bd', [-0.6 + i * 0.4, 1.25, -0.1], 14); for (let i = 0; i < 6; i++) box(g, 0.14, 0.06, 0.1, ['#f4f1ea', '#c98e4a'][i % 2], [-0.7 + i * 0.25, 1.13, 0.3]);
    const lampu = ball(g, 0.1, M('#fff3d0', { emissive: '#ffb347', emissiveIntensity: 2 }), [0, 1.75, 0]); const L = new THREE.PointLight('#ffb347', 3.5, 8, 2); L.position.set(0, 1.7, 0); g.add(L); dyn.push((t) => { L.intensity = 3.3 + Math.sin(t * 9) * 0.2; });
    for (const [x, z, y] of [[-3.2, -2.6, 0.3], [3.8, 2.4, -0.5]]) { const m = group(root, [x, 0, z]); m.rotation.y = y; box(m, 2.2, 0.01, 1.6, M('#c9a24a', { map: tex(64, 64, (c, w, h) => { c.fillStyle = '#c9a24a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a98a3a'; for (let i = 0; i < w; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } }) }), [0, 0.01, 0]); cyl(m, 0.08, 0.06, 0.1, '#f4f1ea', [0.4, 0.06, 0.2], 10); }
    for (const p of seats) { const b = group(root, [p[0], 0, p[2]]); box(b, 0.5, 0.05, 0.4, '#8b5a3c', [0, 0.42, 0]); for (const [a, c] of [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]]) box(b, 0.04, 0.42, 0.04, '#5a3c28', [a, 0.21, c]); }
    people(root, [[-3.4, -2.2, 1.2], [3.2, 1.0, -2], [2.4, -2.5, 0.4]], dyn, null); for (let i = 0; i < 4; i++) lamp(-10 + i * 7, 3, 3.6);
    for (let i = 0; i < 6; i++) box(root, 5, 6, 5, ['#c9a98a', '#a9b8c9', '#d9c4a1'][i % 3], [-15 + i * 6, 3, -9]);
  } else if (kind === 'jamgadang') {
    ground(root, paving('#d8d2c4', '#c4bdae'), '#ffffff', 40);
    const g = group(root, [16, 0, 3]); box(g, 7, 1, 7, '#e9e5dc', [0, 0.5, 0]); box(g, 5, 22, 5, '#f4f1ea', [0, 12, 0]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const cg = group(g, [Math.sin(a) * 2.52, 18.5, Math.cos(a) * 2.52]); cg.rotation.y = a; cyl(cg, 1.6, 1.6, 0.1, '#ffffff', [0, 0, 0], 28, [Math.PI / 2, 0, 0]); box(cg, 0.12, 1.1, 0.05, '#1b1b1e', [0, 0.45, 0.08]); box(cg, 0.8, 0.12, 0.05, '#1b1b1e', [0.35, 0, 0.08]); }
    gonjong(g, 8, 6, 4, '#3a3d42', [0, 23, 0]);
    for (let i = 0; i < 10; i++) { const a = i * 0.63; ball(root, 0.5, ['#e8577a', '#f2c94c', '#e94b3c', '#ffffff'][i % 4], [16 + Math.cos(a) * 6, 0.3, 3 + Math.sin(a) * 6], [1.4, 0.6, 1.4]); }
    hills(root, ['#4f7a52', '#5f8a5a'], 80, 12, 24, 9); lamp(-3, -3); lamp(4, 5); people(root, [[6, -3, 0.5], [9, 6, -2], [-5, 3, 2]], dyn, [0, -7, 9]); sign(root, 'BUKITTINGGI', [-6, 1.8, -2], 0.9, '#8b2a1a', '#f2d9a6');
  } else if (kind === 'rumahgadang') {
    ground(root, noise('#7fb35a', ['#6da34b', '#8cc066'], 2400, 10), '#ffffff', 30);
    const h = group(root, [14, 0, 2]); h.rotation.y = -Math.PI / 2;
    for (let i = 0; i < 6; i++) for (const z of [-2.5, 2.5]) cyl(h, 0.2, 0.2, 2.2, '#5a3c28', [-7.5 + i * 3, 1.1, z], 8);
    box(h, 18, 3.2, 6, '#7a2a1a', [0, 3.8, 0]); for (let i = 0; i < 9; i++) box(h, 1.2, 1.4, 0.1, '#e9b44c', [-8 + i * 2, 3.8, 3.05]); box(h, 18.4, 0.4, 6.4, '#c9a24a', [0, 5.6, 0]);
    gonjong(h, 20, 7, 6, '#2b2b2b', [0, 6, 0]); gonjong(h, 9, 5, 4, '#2b2b2b', [0, 9.4, 0]);
    for (let i = 0; i < 2; i++) { const r = group(root, [8 + i * 12, 0, -10]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(r, 0.12, 0.12, 1.8, '#5a3c28', [a, 0.9, b], 6); box(r, 2.4, 2, 2.4, '#7a2a1a', [0, 2.8, 0]); gonjong(r, 4, 2.8, 2.4, '#2b2b2b', [0, 3.8, 0]); }
    hills(root, ['#4f7a52', '#5f8a5a', '#3f6a46'], 70, 12, 30, 10); for (const [x, z] of [[-6, -6], [-8, 5], [5, -9]]) palm(root, x, z, 1); people(root, [[5, -3, 0.2], [-4, 4, 2]], dyn, null);
  } else if (kind === 'danautoba') {
    ground(root, noise('#7fb35a', ['#6da34b', '#8cc066'], 2400, 11), '#ffffff', 30);
    water(root, '#3f7fa8', [60, 0], [100, 200], dyn, -0.3); box(root, 0.5, 0.6, 200, '#8a7f6a', [9.9, -0.1, 0]);
    const isl = group(root, [55, -2, -4]); ball(isl, 18, '#4f7a52', [0, 0, 0], [2.2, 0.55, 1.2]); hills(root, ['#4f7a52', '#5f8a5a', '#6f8f9a'], 110, 12, 30, 11, -3);
    const bolon = group(root, [4, 0, -9]); for (let i = 0; i < 4; i++) for (const z of [-1.2, 1.2]) cyl(bolon, 0.18, 0.18, 1.6, '#5a3c28', [-2.4 + i * 1.6, 0.8, z], 8); box(bolon, 6, 1.8, 3, '#6b3e22', [0, 2.5, 0]); for (let i = 0; i < 5; i++) box(bolon, 0.8, 0.8, 0.05, ['#e94b3c', '#f4f1ea', '#1b1b1e'][i % 3], [-2 + i, 2.5, 1.53]); const roof = group(bolon, [0, 3.4, 0]); for (const s of [-1, 1]) box(roof, 4.5, 0.15, 2.4, '#3a3d42', [s * 1.6, 1.3, 0], [0, 0, s * -0.9]); cone(roof, 0.9, 3.2, '#3a3d42', [-3.6, 2.4, 0], 4, [0, 0, 1.15], [1, 1, 0.7]); cone(roof, 0.9, 3.2, '#3a3d42', [3.6, 2.4, 0], 4, [0, 0, -1.15], [1, 1, 0.7]);
    const boat = boatShape(root, 4, '#c0392b', [16, -0.2, 3], 0.3); dyn.push((t) => { boat.position.y = -0.2 + Math.sin(t * 1.1) * 0.06; boat.rotation.z = Math.sin(t * 0.8) * 0.04; });
    for (const [x, z] of [[-6, -4], [-8, 6], [5, 8]]) tree(root, x, z, 1.2, '#4f8a43'); people(root, [[8, -4, -1.2], [-4, 4, 2]], dyn, null); sign(root, 'DANAU TOBA', [-5, 1.6, -3], 0.8, '#5a3c28', '#f2d9a6');
  } else if (kind === 'ampera') {
    ground(root, paving('#c9c0ae', '#b7ad99'), '#ffffff', 30); water(root, '#6a7f72', [60, 0], [100, 200], dyn, -0.5); box(root, 0.4, 1.0, 200, '#9a958c', [9.9, 0.2, 0]);
    for (let i = 0; i < 20; i++) box(root, 0.08, 1.0, 0.08, '#3a3d42', [9.7, 0.5, -20 + i * 2]);
    const red = M('#c62828', { roughness: 0.5 }); const br = group(root, [40, 0, 0]);
    box(br, 4, 1, 220, red, [0, 9, 0]); for (const z of [-22, 22]) { const tw = group(br, [0, 0, z]); for (const x of [-2.2, 2.2]) box(tw, 1.4, 40, 1.4, red, [x, 20, 0]); box(tw, 6, 1.4, 1.6, red, [0, 39, 0]); box(tw, 6, 1, 1.4, red, [0, 30, 0]); for (let i = 0; i < 4; i++) box(tw, 0.5, 0.5, 0.05, '#ffcc33', [-1.5 + i, 34, 0.75]); } box(br, 1.0, 1.0, 44, red, [-2.2, 38, 0]); box(br, 1.0, 1.0, 44, red, [2.2, 38, 0]);
    for (const z of [-60, -30, 30, 60]) box(br, 3, 9, 3, '#9a958c', [0, 4, z]);
    for (const [x, z, c] of [[18, -8, '#2f5d82'], [26, 10, '#e9b44c']]) { const b = boatShape(root, 5, c, [x, -0.4, z], 0); box(b, 2, 0.9, 0.8, '#f4f1ea', [0, 0.8, 0]); dyn.push((t) => { b.position.y = -0.4 + Math.sin(t + x) * 0.07; b.position.z = z + Math.sin(t * 0.1 + x) * 6; }); }
    for (let i = 0; i < 4; i++) lamp(-6 + i * 5, 8.8, 3.4); people(root, [[-9, -1, 1.5], [-6, 6, 2]], dyn, [-3, 8, 6]); sign(root, 'JEMBATAN AMPERA', [-6, 1.6, -3], 0.8, '#8b1a1a', '#ffffff', 4);
  } else if (kind === 'pura') {
    ground(root, paving('#9a958c', '#86817a'), '#ffffff', 30);
    const stone = M('#6f6a60', { roughness: 1 }), brick = M('#a8553a', { roughness: 1 });
    const gate = group(root, [9, 0, 0]); gate.rotation.y = -Math.PI / 2;
    for (const s of [-1, 1]) { const h = group(gate, [s * 2.4, 0, 0]); for (let k = 0; k < 7; k++) box(h, 3 - k * 0.32, 1.4, 2.2 - k * 0.2, k % 2 ? stone : brick, [s * k * 0.16, 0.7 + k * 1.4, 0]); cone(h, 0.5, 1.4, stone, [s * 1.1, 10.6, 0], 6); }
    for (let i = 0; i < 6; i++) box(gate, 3.2, 0.25, 4, stone, [0, 0.12 + i * 0.25, 2.2 - i * 0.35]);
    const meru = (x, z, n) => { const g = group(root, [x, 0, z]); box(g, 3, 2.2, 3, brick, [0, 1.1, 0]); for (let k = 0; k < n; k++) { mesh(new THREE.ConeGeometry(2.6 - k * 0.22, 0.6, 4), M('#2b2b2b', { roughness: 1 }), g, [0, 2.6 + k * 0.9, 0], [0, Math.PI / 4, 0]); cyl(g, 0.3, 0.3, 0.3, '#6b4a32', [0, 2.95 + k * 0.9, 0], 6); } };
    meru(20, -4, 7); meru(24, 5, 5); meru(16, 8, 3);
    for (const [x, z] of [[-4, -4], [4, 5.5], [-5, 3]]) { const g = group(root, [x, 0, z]); cyl(g, 0.2, 0.3, 2.2, '#6b4a32', [0, 1.1, 0], 8); for (let i = 0; i < 6; i++) ball(g, 0.6, '#4f8a43', [Math.sin(i) * 0.7, 2.6 + (i % 2) * 0.3, Math.cos(i) * 0.7]); for (let i = 0; i < 10; i++) ball(g, 0.09, '#ffffff', [Math.sin(i * 1.9) * 1.0, 2.7 + (i % 3) * 0.3, Math.cos(i * 1.9) * 1.0], [1, 0.5, 1]); }
    for (let i = 0; i < 5; i++) { const c = group(root, [3 + i * 0.5, 0, -1.8]); box(c, 0.3, 0.05, 0.3, '#7fb35a', [0, 0.03, 0]); for (let k = 0; k < 3; k++) ball(c, 0.05, ['#e94b3c', '#f2c94c', '#ffffff'][k], [-0.08 + k * 0.08, 0.08, 0]); }
    const um = group(root, [6, 0, 3.4]); cyl(um, 0.03, 0.03, 3, '#d4a017', [0, 1.5, 0], 6); mesh(new THREE.ConeGeometry(0.9, 0.5, 14, 1, true), M('#f4f1ea', { side: THREE.DoubleSide }), um, [0, 3, 0]);
    for (const [x, z] of [[-8, -6], [-9, 6], [12, -10], [12, 12]]) palm(root, x, z, 1.1); people(root, [[6, -4, -1.2], [-4, 2, 1.7]], dyn, null);
  } else if (kind === 'pasarterapung') {
    box(root, 6, 0.3, 40, M('#8b6a4a', { map: tex(64, 64, (c, w, h) => { c.fillStyle = '#8b6a4a'; c.fillRect(0, 0, w, h); c.fillStyle = '#6b4a32'; for (let i = 0; i < w; i += 8) c.fillRect(i, 0, 1, h); }, 1, 6) }), [-1, -0.15, 0]);
    for (let i = 0; i < 10; i++) for (const x of [-3.8, 1.8]) cyl(root, 0.1, 0.1, 1.6, '#5a3c28', [x, -0.7, -18 + i * 4], 6);
    water(root, '#8a6f4a', [30, 0], [80, 200], dyn, -0.6); water(root, '#8a6f4a', [-34, 0], [60, 200], dyn, -0.6);
    const goods = ['#e94b3c', '#f2c94c', '#7fb35a', '#f08a3c', '#8a4f7d'];
    for (let i = 0; i < 7; i++) { const z0 = -10 + i * 3.4, x0 = 4 + (i % 3) * 3; const b = boatShape(root, 3.6, '#6b4a32', [x0, -0.6, z0], 0.3 + i * 0.2); for (let k = 0; k < 10; k++) ball(b, 0.12, goods[(i + k) % 5], [-1 + (k % 5) * 0.45, 0.5, -0.2 + Math.floor(k / 5) * 0.4]); const P = buildPed(b, ['#e9b44c', '#3a8fd1', '#e8577a'][i % 3], '#2d2d33', '#c98e6a', '#1a1410', 0.9); animPed(P, 1.2, 0, Math.PI / 2, 0, 0); cone(b, 0.45, 0.2, '#d9c49a', [1.2, 1.75, 0], 14); dyn.push((t) => { b.position.y = -0.6 + Math.sin(t * 1.2 + i) * 0.05; b.position.z = z0 + Math.sin(t * 0.15 + i) * 1.5; b.rotation.z = Math.sin(t + i) * 0.03; }); }
    for (let i = 0; i < 6; i++) { const h = group(root, [-12 - (i % 2) * 2, -0.6, -15 + i * 6]); for (const [a, c] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) cyl(h, 0.1, 0.1, 2, '#5a3c28', [a, 0.4, c], 6); box(h, 4, 2.4, 4, ['#e9d8a6', '#b9d6c2', '#f2c7a6'][i % 3], [0, 2.6, 0]); mesh(new THREE.ConeGeometry(3.3, 1.6, 4), M('#8b2a1a'), h, [0, 4.6, 0], [0, Math.PI / 4, 0]); }
    sign(root, 'PASAR TERAPUNG', [-3.6, 2.2, -4], 1.57, '#5a3c28', '#f2d9a6', 3.5);
  } else if (kind === 'toraja') {
    ground(root, noise('#7fb35a', ['#6da34b', '#8cc066'], 2400, 12), '#ffffff', 30);
    const tong = (x, z, s, rice) => { const g = group(root, [x, 0, z]); g.rotation.y = -Math.PI / 2; g.scale.setScalar(s); for (let i = 0; i < 3; i++) for (const zz of [-1.4, 1.4]) cyl(g, 0.2, 0.2, 2, '#3a2a20', [-2 + i * 2, 1, zz], 8); box(g, 6, rice ? 1.5 : 3, 3.2, '#5a2a1a', [0, rice ? 2.8 : 3.5, 0]); for (let i = 0; i < 6; i++) box(g, 0.7, 0.7, 0.05, ['#c0392b', '#f2c94c', '#1b1b1e', '#f4f1ea'][i % 4], [-2.4 + i * 0.95, rice ? 2.8 : 3.6, 1.62]); const roof = new THREE.Shape(); roof.moveTo(-6, 1.6); roof.quadraticCurveTo(0, -0.6, 6, 1.6); roof.lineTo(5.4, 2.2); roof.quadraticCurveTo(0, 0.4, -5.4, 2.2); roof.closePath(); const rg = new THREE.ExtrudeGeometry(roof, { depth: 4.2, bevelEnabled: false }); mesh(rg, M('#3a3d42', { roughness: 1 }), g, [0, rice ? 3.0 : 4.6, -2.1]); if (!rice) cyl(g, 0.18, 0.18, 4, '#3a2a20', [3.4, 3.2, 0], 8); };
    tong(14, 2, 1.3, false); tong(14, -10, 1.1, false); tong(6, -10, 0.8, true); tong(22, 12, 1.1, false);
    for (let i = 0; i < 6; i++) { const g = group(root, [8 + i * 1.2, 2.3, -6.3]); cone(g, 0.18, 0.5, '#e9e5dc', [0, 0, 0], 6, [0, 0, Math.PI / 2]); }
    hills(root, ['#4f7a52', '#5f8a5a', '#3f6a46'], 70, 14, 34, 12); for (const [x, z] of [[-6, -6], [-8, 5], [4, 9]]) tree(root, x, z, 1.3, '#3f7a3a'); people(root, [[5, -3, 0.2], [-4, 4, 2]], dyn, null);
  } else if (kind === 'komodo') {
    ground(root, noise('#c9b27a', ['#b8a06a', '#d4be88', '#9a8a5a'], 3000, 13), '#ffffff', 30);
    water(root, '#2f9fc0', [0, 70], [200, 100], dyn, -0.2); hills(root, ['#b8a06a', '#9aa064', '#a8a070'], 55, 10, 22, 13, -3);
    const kom = (x, z, yaw, ph) => { const g = group(root, [x, 0, z]); g.rotation.y = yaw; const c = M('#5f5a46', { roughness: 0.9 }); ball(g, 0.35, c, [0, 0.35, 0], [1, 0.7, 2.6]); const head = group(g, [0, 0.4, 1.1]); ball(head, 0.2, c, [0, 0, 0.1], [1, 0.75, 1.8]); const tongue = box(head, 0.03, 0.01, 0.25, '#e9b44c', [0, -0.05, 0.5]); const tail = group(g, [0, 0.3, -0.9]); box(tail, 0.18, 0.15, 1.6, c, [0, 0, -0.75], [0, 0, 0], { round: true }); for (const [a, b] of [[-0.3, 0.5], [0.3, 0.5], [-0.3, -0.5], [0.3, -0.5]]) box(g, 0.1, 0.3, 0.12, c, [a, 0.15, b]); dyn.push((t) => { tail.rotation.y = Math.sin(t * 1.2 + ph) * 0.35; head.rotation.y = Math.sin(t * 0.7 + ph) * 0.3; tongue.visible = Math.sin(t * 5 + ph) > 0.4; g.position.x = x + Math.sin(t * 0.08 + ph) * 1.2; }); };
    kom(5, 3.2, -1.9, 0); kom(10, 4, -2.2, 2); kom(-7, -6, 0.8, 4);
    for (const [x, z] of [[-6, 4], [8, -9], [12, 8]]) { const g = group(root, [x, 0, z]); cyl(g, 0.15, 0.2, 2.5, '#6b4a32', [0, 1.25, 0], 8); ball(g, 1.2, '#7a8a4a', [0, 3, 0], [1.4, 0.5, 1.4]); }
    const rangers = group(root, [2, 0, -7]); people(rangers, [[0, 0, 0.5]], dyn, null);
    sign(root, 'TAMAN NASIONAL KOMODO', [-5, 1.8, -3], 0.8, '#2f5d3a', '#ffffff', 5);
  } else if (kind === 'rajaampat') {
    box(root, 4, 0.3, 26, M('#a97c52', { map: tex(64, 64, (c, w, h) => { c.fillStyle = '#a97c52'; c.fillRect(0, 0, w, h); c.fillStyle = '#8b6a4a'; for (let i = 0; i < h; i += 6) c.fillRect(0, i, w, 1); }, 1, 8) }), [0, -0.15, 2]);
    for (let i = 0; i < 9; i++) for (const x of [-1.9, 1.9]) cyl(root, 0.08, 0.08, 2, '#6b4a32', [x, -0.9, -10 + i * 3], 6);
    const sea = water(root, '#2ec4c4', [0, 0], [240, 240], dyn, -0.8); const deep = mesh(new THREE.PlaneGeometry(240, 240), M('#1f8fb0'), root, [0, -2.5, 0], [-Math.PI / 2, 0, 0]); deep.castShadow = false; sea.material.transparent = true; sea.material.opacity = 0.8;
    const r = rng(29); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + r() * 0.2, R = 18 + r() * 30, s = 2 + r() * 4; const g = group(root, [Math.cos(a) * R, -0.8, Math.sin(a) * R]); cyl(g, s * 0.6, s * 0.4, s * 1.2, '#8a8a7a', [0, s * 0.5, 0], 10); ball(g, s, '#3f8a45', [0, s * 1.3, 0], [1, 0.75, 1]); }
    const hut = group(root, [0, 0, 13]); box(hut, 3.4, 0.2, 3.4, '#a97c52', [0, 0, 0]); for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) cyl(hut, 0.08, 0.08, 2.4, '#6b4a32', [a, 1.2, b], 6); mesh(new THREE.ConeGeometry(2.8, 1.6, 4), M('#c9a24a'), hut, [0, 3.2, 0], [0, Math.PI / 4, 0]);
    const boat = boatShape(root, 4.5, '#f4f1ea', [4, -0.7, 4], 0.1); box(boat, 0.1, 0.2, 0.9, '#2f5d82', [0, 0.45, 0]); dyn.push((t) => { boat.position.y = -0.7 + Math.sin(t * 1.3) * 0.06; boat.rotation.z = Math.sin(t) * 0.04; });
    sign(root, 'RAJA AMPAT', [-1.9, 1.3, -4], 1.57, '#2f5d82', '#ffffff', 2.6);
  } else if (kind === 'honai') {
    ground(root, noise('#6f8a4a', ['#5f7a40', '#7f9a55', '#6b5a3c'], 2600, 14), '#ffffff', 30);
    const honai = (x, z, s) => { const g = group(root, [x, 0, z]); g.scale.setScalar(s); cyl(g, 2, 2, 1.8, M('#6b4a32', { map: tex(64, 32, (c, w, h) => { c.fillStyle = '#6b4a32'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a3c28'; for (let i = 0; i < w; i += 4) c.fillRect(i, 0, 1, h); }, 6, 1) }), [0, 0.9, 0], 20); mesh(new THREE.SphereGeometry(2.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('#a98a4a', { roughness: 1 }), g, [0, 1.6, 0], [0, 0, 0], [1, 0.9, 1]); box(g, 0.6, 1.1, 0.1, '#2b1a10', [0, 0.55, 1.98]); };
    honai(12, 2, 1.2); honai(14, -7, 1.0); honai(20, 8, 1.1); honai(6, -10, 0.9);
    for (let i = 0; i < 20; i++) box(root, 0.1, 1.2, 0.1, '#5a3c28', [4 + i * 0.6, 0.6, 12]); box(root, 12, 0.08, 0.08, '#5a3c28', [9.7, 1.0, 12]);
    hills(root, ['#3f5a3a', '#4f6a46', '#5f7a52'], 60, 14, 40, 14); for (let i = 0; i < 6; i++) { const a = i * 1.05; cone(root, 2, 6, '#2f5d3a', [Math.cos(a) * 22, 3, Math.sin(a) * 22], 8); }
    const fire = group(root, [4, 0, 5]); const fl = cone(fire, 0.3, 0.8, new THREE.MeshBasicMaterial({ color: '#ffa23a' }), [0, 0.4, 0], 8); const L = new THREE.PointLight('#ff9a3c', 2.5, 8, 2); L.position.set(0, 0.8, 0); fire.add(L); dyn.push((t) => { fl.scale.y = 1 + Math.sin(t * 13) * 0.25; });
    people(root, [[6, -3, 0.5], [-4, 4, 2]], dyn, null);
  }
  return { CURB: -1e9, ROADW: 0, cat: null, bounds: 0, groundAt: () => 0, update(t) { dyn.forEach(f => f(t)); } };
}
