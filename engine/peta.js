// peta.js — builds a real street from the map as a cartoon set
// Data comes from peta-data.js (OpenStreetMap features in metres) and the look from the AI's eight layers:
//  1 model     which details and props to build, how detailed the near buildings are
//  2 warna     wall, roof, road, pavement, grass and accent colours
//  3 tekstur   plaster / brick / stone / wood / glass walls, asphalt / paving / dirt roads, how worn everything is
//  4 shading   cartoon, soft or realistic surfaces, how glossy (wet roads in the rain)
//  5 cahaya    time of day, street lamps, lit windows
//  6 kabut     fog density and colour
//  7 suasana   weather, how busy the street is, wind
//  8 akhir     colour grade, vignette, contrast and glow, drawn after everything else
// The actors stand on the pavement at the origin with the road in front (+z) and the buildings behind them (-z).
import { THREE, M, mesh, group, rng, canvasTex } from './core.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { pohon, semak, air, bangku, lawnTex, stoneTex } from './alam.js';
import { bangunan, pot } from './rumah.js';
import { buildCar } from './world.js';
import { tataLetak, cen, normArahan } from './peta-data.js';

export const PETA_INFO = { peta: { sit: false } };
const TX = new Map();
const tx = (key, w, h, draw) => { if (!TX.has(key)) { const t = canvasTex(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TX.set(key, t); } return TX.get(key); };
const rep = (t, x, y) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(x, y); return c; };
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };

// ---------- textures (3 tekstur, with wear from tekstur.kotor) ----------
function grime(g, w, h, k, seed) { if (k <= 0) return; const r = rng(seed); for (let i = 0; i < 60 * k; i++) { const x = r() * w, y = r() * h, s = 6 + r() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(40,32,24,${0.18 * k})`); gr.addColorStop(1, 'rgba(40,32,24,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); } for (let i = 0; i < 14 * k; i++) { g.fillStyle = `rgba(50,40,30,${0.12 * k})`; g.fillRect(r() * w, 0, 1 + r() * 3, h * (0.2 + r() * 0.5)); } }
const jalanT = (jenis, col, k) => tx(`jl:${jenis}:${col}:${k}`, 256, 256, (g, w, h) => {
  const r = rng(7); g.fillStyle = col; g.fillRect(0, 0, w, h);
  if (jenis === 'paving' || jenis === 'batu') { const s = jenis === 'batu' ? 22 : 32; for (let y = 0; y < h; y += s / 2) for (let x = (y / (s / 2)) % 2 ? -s / 2 : 0; x < w; x += s) { g.fillStyle = shade(col, 0.88 + r() * 0.24); g.fillRect(x + 1, y + 1, s - 2, s / 2 - 2); } }
  else if (jenis === 'tanah') { for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${90 + r() * 60},${70 + r() * 40},${40 + r() * 30},0.35)`; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); } }
  else { for (let i = 0; i < 4000; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } if (jenis === 'beton') { g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); } }
  grime(g, w, h, k, 11);
});
const trotoarT = (jenis, col, k) => tx(`tr:${jenis}:${col}:${k}`, 256, 256, (g, w, h) => {
  const r = rng(3); g.fillStyle = shade(col, 0.8); g.fillRect(0, 0, w, h); const s = jenis === 'ubin' ? 64 : jenis === 'batu' ? 28 : 42;
  for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = shade(col, 0.92 + r() * 0.16); g.fillRect(x + 2, y + 2, s - 4, s - 4); }
  grime(g, w, h, k * 0.8, 5);
});
// a wall with windows: one floor per tile; lit windows glow from an emissive copy
const dindingT = (jenis, col, k, lit) => tx(`dd:${jenis}:${col}:${k}:${lit}`, 256, 256, (g, w, h) => {
  const r = rng(jenis.length * 13 + col.length); g.fillStyle = col; g.fillRect(0, 0, w, h);
  if (jenis === 'bata') { for (let y = 0; y < h; y += 12) for (let x = (y / 12) % 2 ? -12 : 0; x < w; x += 24) { g.fillStyle = shade(col, 0.82 + r() * 0.25); g.fillRect(x + 1, y + 1, 22, 10); } }
  if (jenis === 'batu') { for (let i = 0; i < 90; i++) { g.fillStyle = shade(col, 0.8 + r() * 0.3); g.fillRect(r() * w, r() * h, 18 + r() * 26, 12 + r() * 14); } }
  if (jenis === 'kayu') { for (let x = 0; x < w; x += 16) { g.fillStyle = shade(col, 0.85 + r() * 0.2); g.fillRect(x, 0, 15, h); } }
  // two windows per tile (a tile = 3.2 m of wall)
  for (const wx of [0.18, 0.62]) {
    const x = wx * w, y = h * 0.28, ww = w * 0.22, wh = h * 0.4, on = lit && r() < 0.55;
    if (jenis === 'kaca') continue;
    g.fillStyle = shade(col, 0.7); g.fillRect(x - 4, y - 4, ww + 8, wh + 8);
    const gr = g.createLinearGradient(x, y, x + ww, y + wh); gr.addColorStop(0, on ? '#ffd890' : '#5f7d96'); gr.addColorStop(1, on ? '#f2a650' : '#9fc0d6'); g.fillStyle = gr; g.fillRect(x, y, ww, wh);
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(x + ww / 2 - 2, y, 4, wh); g.fillRect(x, y + wh * 0.45, ww, 4);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x - 6, y + wh + 4, ww + 12, 6);
  }
  if (jenis === 'kaca') { g.fillStyle = '#41627c'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, h); gr.addColorStop(0, lit && r() < 0.6 ? '#ffcf80' : '#7aa4c0'); gr.addColorStop(1, '#2e4a60'); g.fillStyle = gr; g.fillRect(x + 2, 2, 28, h - 4); } }
  g.fillStyle = shade(col, 0.75); g.fillRect(0, h - 6, w, 6);
  grime(g, w, h, k, col.length);
});
const glowT = () => tx('glow', 64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.3, 'rgba(255,200,120,0.5)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

// ---------- geometry helpers ----------
// a flat ribbon along a polyline, UV v running along its length (metres / 8)
function pita(pts, w, y) {
  const pos = [], uv = [], idx = []; let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const nx = -dz * w / 2, nz = dx * w / 2;
    if (i) acc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    pos.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz); uv.push(0, acc / 8, 1, acc / 8);
    if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // make sure normals face up whatever the winding
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}
function bentuk(pts) { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1]))); return s; }
function luas(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
// oriented box of a footprint: the axis of its longest edge
function kotak(pts) {
  let best = 0, ang = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > best) { best = L; ang = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
  const c = Math.cos(ang), s = Math.sin(ang); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
  for (const p of pts) { const a = p[0] * c + p[1] * s, b = -p[0] * s + p[1] * c; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
  const am = (a0 + a1) / 2, bm = (b0 + b1) / 2;
  return { x: am * c - bm * s, z: am * s + bm * c, ang, L: a1 - a0, D: b1 - b0, fill: Math.abs(luas(pts)) / Math.max(1, (a1 - a0) * (b1 - b0)) };
}
function dekat(px, pz, roads) { let best = null; for (const r of roads) for (let i = 0; i + 1 < r.p.length; i++) { const [ax, az] = r.p[i], [bx, bz] = r.p[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)), x = ax + dx * u, z = az + dz * u, d = Math.hypot(px - x, pz - z); if (!best || d < best.d) best = { d, x, z, ang: Math.atan2(dz, dx), r }; } return best; }

// ---------- 8 akhir: the colour grade drawn last ----------
const GRADE = { hangat: [1.06, 1.0, 0.9], dingin: [0.9, 0.98, 1.08], netral: [1, 1, 1], pastel: [1.04, 1.0, 1.04], sinematik: [0.96, 1.0, 1.04] };
export function makeGradePass(ak) {
  const tint = GRADE[ak.grading] || GRADE.netral;
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tint: { value: new THREE.Vector3(...tint) }, vig: { value: ak.vignette }, con: { value: ak.kontras }, sat: { value: ak.grading === 'pastel' ? 0.82 : ak.grading === 'sinematik' ? 0.88 : 1.04 }, lift: { value: ak.grading === 'pastel' ? 0.06 : ak.grading === 'sinematik' ? 0.0 : 0.01 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 tint; uniform float vig, con, sat, lift; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 x = c.rgb * tint; float l = dot(x, vec3(0.299,0.587,0.114));
      x = mix(vec3(l), x, sat); x = (x - 0.5) * con + 0.5; x = x * (1.0 - lift) + lift;
      vec2 d = vUv - 0.5; d.x *= 0.75; x *= 1.0 - vig * smoothstep(0.25, 0.75, length(d) * 1.4);
      gl_FragColor = vec4(clamp(x, 0.0, 1.0), c.a); }`,
  });
}

// ---------- the build ----------
export function buildPeta(scene, cfg = {}) {
  const P0 = cfg.peta || {}, d0 = P0.d || { roads: [], bld: [], area: [], river: [], trees: [], poi: [] };
  const A = normArahan(P0.a, cfg.time), time = cfg.time || A.cahaya.waktu, night = time === 'night', lit = night || time === 'sunset';
  let nTree = 0;
  const root = group(scene), dyn = [], r = rng(Math.round((P0.lat || 1) * 1e4 + (P0.lon || 1) * 1e3));
  // move the map so the actors' pavement is at the origin, the road runs along x, the buildings are behind them
  const L = tataLetak(d0), rot = -L.ang + (L.side > 0 ? Math.PI : 0), cr = Math.cos(rot), sr = Math.sin(rot);
  const T = (p) => { const x = p[0] - L.x, z = p[1] - L.z; return [x * cr - z * sr, x * sr + z * cr]; };
  const D = { roads: d0.roads.map(o => ({ ...o, p: o.p.map(T) })), bld: d0.bld.map(o => ({ ...o, p: o.p.map(T) })), area: d0.area.map(o => ({ ...o, p: o.p.map(T) })), river: d0.river.map(o => ({ ...o, p: o.p.map(T) })), trees: d0.trees.map(T), poi: d0.poi.map(o => { const [x, z] = T([o.x, o.z]); return { ...o, x, z }; }) };
  const R = (P0.d?.R || 150) * 1.15;
  // the camera's room: half a disc in front of the actors and a strip along the near pavement
  const kamera = (x, z) => z > -1.2 && Math.hypot(x, z) < 16;
  const wet = ['hujan', 'gerimis'].includes(A.suasana.cuaca), kilap = wet ? 0.85 : A.shading.kilap, kotor = A.tekstur.kotor;
  const rough = (base) => Math.max(0.08, base - kilap * 0.55), cartoon = A.shading.gaya === 'kartun', realistic = A.shading.gaya === 'realistis';
  const mat = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0, envMapIntensity: cartoon ? 0.15 : realistic ? 0.7 : 0.4 }, o));

  // 2/3 the ground: pavement-coloured earth, grass where the map says so
  const groundM = mat({ map: rep(lawnTex(), R / 5, R / 5), color: new THREE.Color(A.warna.rumput).lerp(new THREE.Color('#c8b48a'), 0.45), roughness: 1 });
  mesh(new THREE.PlaneGeometry(R * 2.4, R * 2.4), groundM, root, [0, 0, 0], [-Math.PI / 2, 0, 0]).receiveShadow = true;
  const lawnM = mat({ map: rep(lawnTex(), 1, 1), color: A.warna.rumput, roughness: 1 });
  for (const a of D.area) {
    if (a.p.length < 3) continue;
    const g = new THREE.ShapeGeometry(bentuk(a.p)); g.rotateX(-Math.PI / 2);
    const uvs = g.attributes.uv, ps = g.attributes.position; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, ps.getX(i) / 6, ps.getZ(i) / 6);
    if (a.k === 'air') { dyn.push(air(root, g, { color: '#3aa0b8', opacity: 0.92, y: 0.03, rep: 20, flow: 0.2, clear: true })); continue; }
    const m = a.k === 'taman' || a.k === 'rumput' || a.k === 'hutan' || a.k === 'sawah' ? (a.k === 'sawah' ? mat({ map: lawnTex(), color: '#9ccf5a' }) : lawnM)
      : a.k === 'pasir' ? mat({ color: '#e8d6a8' }) : mat({ map: rep(trotoarT(a.k === 'parkir' ? 'beton' : 'batu', a.k === 'parkir' ? '#9a9a9e' : A.warna.trotoar, kotor), 1, 1), roughness: rough(0.9) });
    mesh(g, m, root, [0, a.k === 'parkir' || a.k === 'plaza' ? 0.035 : 0.025, 0]).receiveShadow = true;
    if ((a.k === 'taman' || a.k === 'hutan') && A.model.props.includes('pohon')) { const c = cen(a.p); const n = a.k === 'hutan' ? 5 : 2; for (let i = 0; i < n; i++) { const x = c[0] + (r() - 0.5) * 10, z = c[1] + (r() - 0.5) * 10; if (!kamera(x, z) && Math.hypot(x, z) < 90) treeAt(x, z); } }
  }
  // rivers
  for (const rv of D.river) if (rv.p.length > 1) dyn.push(air(root, pita(rv.p, rv.w, 0.02), { color: '#3a9ab0', opacity: 0.92, y: 0.02, rep: 6, flow: 0.4, clear: true }));

  // 2/3 roads: pavement ribbon, then the carriageway, then markings
  const roadM = mat({ map: rep(jalanT(A.tekstur.jalan, A.warna.jalan, kotor), 1, 1), roughness: rough(A.tekstur.jalan === 'aspal' ? 0.75 : 0.9), polygonOffset: true, polygonOffsetFactor: -2 });
  const walkM = mat({ map: rep(trotoarT(A.tekstur.trotoar, A.warna.trotoar, kotor), 1, 1), roughness: rough(0.9), polygonOffset: true, polygonOffsetFactor: -1 });
  const lineM = new THREE.MeshStandardMaterial({ color: '#f4f2ea', roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4 });
  const kecil = (k) => ['footway', 'path', 'steps', 'cycleway', 'track'].includes(k);
  for (const rd of D.roads) {
    if (rd.p.length < 2) continue;
    if (kecil(rd.k)) { mesh(pita(rd.p, Math.max(1.6, rd.w), 0.05), walkM, root).receiveShadow = true; continue; }
    if (rd.k !== 'pedestrian' && rd.k !== 'service') mesh(pita(rd.p, rd.w + (['primary', 'secondary', 'trunk'].includes(rd.k) ? 7 : 4.4), 0.055), walkM, root).receiveShadow = true;
    const rm = mesh(pita(rd.p, rd.w, 0.06), rd.k === 'pedestrian' ? walkM : roadM, root); rm.receiveShadow = true;
    // dashed centre line on two-way roads wide enough for it
    if (rd.w >= 6 && !rd.one && rd.k !== 'pedestrian') {
      let acc = 0; for (let i = 0; i + 1 < rd.p.length; i++) { const [ax, az] = rd.p[i], [bx, bz] = rd.p[i + 1], dx = bx - ax, dz = bz - az, Ls = Math.hypot(dx, dz); for (let s = (3 - acc % 6 + 6) % 6; s < Ls; s += 6) { const x = ax + dx * s / Ls, z = az + dz * s / Ls; if (Math.hypot(x, z) > 110) continue; mesh(new THREE.PlaneGeometry(3, 0.15), lineM, root, [x, 0.065, z], [-Math.PI / 2, 0, -Math.atan2(dz, dx)], [1, 1, 1], false); } acc += Ls; }
    }
  }
  // a zebra crossing on the road in front of the actors
  const front = dekat(0, 2, D.roads.filter(x => !kecil(x.k)));
  if (front && front.d < front.r.w + 6) { const ax = Math.cos(front.ang), az = Math.sin(front.ang); for (let k = -3; k <= 3; k++) { const cx = front.x + ax * (-7) + (-az) * k * 0.9 * (front.r.w / 7), cz = front.z + az * (-7) + ax * k * 0.9 * (front.r.w / 7); mesh(new THREE.PlaneGeometry(2.6, 0.5), lineM, root, [cx, 0.066, cz], [-Math.PI / 2, 0, -front.ang], [1, 1, 1], false); } }

  // 1/2/3/5 buildings: near ones with the facade builder, far ones as extruded footprints with window tiles
  const dekatR = A.model.detail === 'tinggi' ? 55 : A.model.detail === 'rendah' ? 30 : 42;
  const pal = (arr, i) => arr[i % arr.length];
  const jenisDinding = (b, i) => { if (b.m === 'brick') return 'bata'; if (b.m === 'stone') return 'batu'; if (b.m === 'wood') return 'kayu'; if (b.m === 'glass') return 'kaca'; const t = A.tekstur.dinding; if (t !== 'campur') return b.lv >= 6 && t === 'plester' ? 'kaca' : t; return b.lv >= 7 ? 'kaca' : ['plester', 'plester', 'bata', 'plester', 'kayu'][i % 5]; };
  const colOf = (b, i) => (/^#[0-9a-f]{6}$/i.test(b.c) ? b.c : pal(A.warna.dinding, i * 7 + Math.round(Math.abs(b.p[0][0]))));
  const roofOf = (b, i) => (/^#[0-9a-f]{6}$/i.test(b.rc) ? b.rc : pal(A.warna.atap, i));
  const lampMs = new Map();
  let nNear = 0; const ST = globalThis.__peta = { cam: 0, far: 0, near: 0, ext: 0, list: [] };
  D.bld.forEach((b, i) => {
    if (b.p.length < 3) return; const c = cen(b.p), dist = Math.hypot(c[0], c[1]);
    if (dist > R) { ST.far++; return; } if (b.p.some(p => kamera(p[0], p[1]))) { ST.cam++; return; }
    if (dist < 30) ST.list.push([c[0].toFixed(1), c[1].toFixed(1), b.k]);
    const lv = Math.max(1, Math.min(30, Math.round(b.lv || 2))), FH = 3.2, H = b.h || lv * FH, col = colOf(b, i), jd = jenisDinding(b, i), K = kotak(b.p);
    const near = dist < dekatR && K.fill > 0.72 && K.L > 3 && K.D > 3 && K.L < 40 && lv <= 6 && nNear < (A.model.detail === 'tinggi' ? 26 : 16);
    if (near) {
      nNear++; ST.near++;
      // front toward the nearest road
      const nr = dekat(K.x, K.z, D.roads.filter(x => !kecil(x.k))); let yaw = K.ang, w = K.L, dd = K.D;
      if (nr) { const want = Math.atan2(nr.x - K.x, nr.z - K.z); const cands = [0, 1, 2, 3].map(q => -K.ang + q * Math.PI / 2); yaw = cands.reduce((a, q) => (Math.abs(Math.atan2(Math.sin(q - want), Math.cos(q - want))) < Math.abs(Math.atan2(Math.sin(a - want), Math.cos(a - want))) ? q : a)); const q = Math.round((yaw + K.ang) / (Math.PI / 2)); if (Math.abs(q) % 2 === 1) { w = K.D; dd = K.L; } }
      const toko = b.k === 'toko' ? ['kafe', 'toko', 'roti'][i % 3] : null;
      bangunan(root, K.x, K.z, yaw, { w: Math.max(4, w - 0.2), d: Math.max(4, dd - 0.2), lantai: Math.min(6, lv), col, dinding: jd === 'campur' ? 'plester' : jd, atap: lv >= 4 || b.r === 'flat' ? 'datar' : b.r === 'hipped' ? 'limas' : 'pelana', atapCol: roofOf(b, i), kusen: shade(col, 0.6), pintu: A.warna.aksen, toko, tokoCol: A.warna.aksen, papan: toko && b.n ? b.n.slice(0, 16) : null, kanopi: toko ? [A.warna.aksen, '#f6f2ea'] : null, potJendela: A.model.props.includes('pot_bunga') ? 1 : 0, lit: A.cahaya.jendelaMenyala, seed: i + 1 });
      return;
    }
    ST.ext++; const wall = dindingT(jd === 'campur' ? 'plester' : jd, col, kotor, A.cahaya.jendelaMenyala);
    let mm = lampMs.get(wall.uuid + roofOf(b, i));
    if (!mm) { const wm = mat({ map: rep(wall, 1 / 6.4, 1 / FH), roughness: rough(jd === 'kaca' ? 0.2 : 0.85), metalness: jd === 'kaca' ? 0.2 : 0, emissive: A.cahaya.jendelaMenyala ? '#ffffff' : '#000000', emissiveMap: A.cahaya.jendelaMenyala ? rep(wall, 1 / 6.4, 1 / FH) : null, emissiveIntensity: A.cahaya.jendelaMenyala ? 0.35 : 0 }); mm = [mat({ color: roofOf(b, i), roughness: 0.9 }), wm]; lampMs.set(wall.uuid + roofOf(b, i), mm); }
    const g = new THREE.ExtrudeGeometry(bentuk(b.p), { depth: H, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mm); m.castShadow = dist < 70; m.receiveShadow = true; root.add(m);
    // a pitched cap on low far houses so the skyline is not all boxes
    if (lv <= 2 && b.k === 'rumah' && K.fill > 0.7 && K.L < 25) { const rh = Math.min(K.L, K.D) * 0.35, rg = new THREE.ConeGeometry(Math.hypot(K.L, K.D) / 2 * 1.02, rh, 4, 1); rg.rotateY(Math.PI / 4); rg.scale(K.L / Math.hypot(K.L, K.D) * 1.414, 1, K.D / Math.hypot(K.L, K.D) * 1.414); mesh(rg, mm[0], root, [K.x, H + rh / 2, K.z], [0, -K.ang, 0]); }
  });

  // 1 props along the roads near the actors
  const props = new Set(A.model.props), lampu = [];
  const sepanjang = (step, maxD, f) => { for (const rd of D.roads) { if (kecil(rd.k) || rd.k === 'pedestrian') continue; let acc = r() * step; for (let i = 0; i + 1 < rd.p.length; i++) { const [ax, az] = rd.p[i], [bx, bz] = rd.p[i + 1], dx = bx - ax, dz = bz - az, Ls = Math.hypot(dx, dz) || 1; for (; acc < Ls; acc += step) { const x = ax + dx * acc / Ls, z = az + dz * acc / Ls; if (Math.hypot(x, z) < maxD) f(x, z, -dz / Ls, dx / Ls, Math.atan2(dz, dx), rd); } acc -= Ls; } } };
  function treeAt(x, z) { if (nTree++ > (A.model.detail === 'tinggi' ? 40 : 24)) return; pohon(root, x, z, 1 + r() * 0.5, r() < 0.2 ? 'cemara' : 'rindang', Math.round(r() * 99)); }
  if (props.has('pohon')) { for (const t of D.trees) if (!kamera(t[0], t[1]) && Math.hypot(t[0], t[1]) < 80) treeAt(t[0], t[1]); if (D.trees.length < 6) sepanjang(16, 60, (x, z, nx, nz, a, rd) => { for (const s of [1, -1]) { const px = x + nx * s * (rd.w / 2 + 1.6), pz = z + nz * s * (rd.w / 2 + 1.6); if (!kamera(px, pz) && r() < 0.6) treeAt(px, pz); } }); }
  const lampuM = M('#3a3f46', { metalness: 0.5, roughness: 0.4 }), bohlam = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffd890', emissiveIntensity: A.cahaya.lampuJalan ? 3 : 0.2 });
  if (props.has('lampu_jalan') || A.cahaya.lampuJalan) sepanjang(22, 75, (x, z, nx, nz, a, rd) => {
    const s = (Math.round(x * 7 + z * 3) % 2) ? 1 : -1, px = x + nx * s * (rd.w / 2 + 0.6), pz = z + nz * s * (rd.w / 2 + 0.6); if (kamera(px, pz) && Math.hypot(px, pz) < 4) return;
    const g = group(root, [px, 0, pz]); mesh(new THREE.CylinderGeometry(0.06, 0.09, 5.6, 8), lampuM, g, [0, 2.8, 0]); const arm = mesh(new THREE.BoxGeometry(1.2, 0.07, 0.07), lampuM, g, [0, 5.55, 0]); arm.rotation.y = Math.atan2(nz * s, -nx * s) + Math.PI; const hx = -nx * s * 0.55, hz = -nz * s * 0.55; mesh(new THREE.BoxGeometry(0.5, 0.12, 0.28), lampuM, g, [hx, 5.5, hz]); mesh(new THREE.BoxGeometry(0.44, 0.04, 0.22), bohlam, g, [hx, 5.43, hz], [0, 0, 0], [1, 1, 1], false);
    lampu.push([px + hx, 5.4, pz + hz]);
  });
  if (A.cahaya.lampuJalan) { lampu.sort((a, b) => Math.hypot(a[0], a[2]) - Math.hypot(b[0], b[2])).forEach((p, k) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT(), color: '#ffd8a0', transparent: true, opacity: 0.8, depthWrite: false, fog: false })); sp.position.set(...p); sp.scale.set(2.2, 2.2, 1); root.add(sp); if (k < 5) { const pl = new THREE.PointLight('#ffc878', 9, 18, 2); pl.position.set(p[0], p[1] - 0.3, p[2]); root.add(pl); } }); }
  if (props.has('mobil_parkir')) { const cols = ['#c8463a', '#e8e8ea', '#2a3a4a', '#3a6aa8', '#e8c84a', '#9aa0a8']; let n = 0; sepanjang(11, 55, (x, z, nx, nz, a, rd) => { if (n > 7 || rd.w < 6 || r() < 0.45) return; const s = r() < 0.5 ? 1 : -1, px = x + nx * s * (rd.w / 2 - 1.1), pz = z + nz * s * (rd.w / 2 - 1.1); if (Math.hypot(px, pz) < 7) return; const c = buildCar(root, cols[n++ % cols.length]); c.position.set(px, 0.06, pz); c.rotation.y = -a + Math.PI / 2; }); }
  if (props.has('motor')) { let n = 0; sepanjang(9, 40, (x, z, nx, nz, a, rd) => { if (n > 5 || r() < 0.5) return; const s = r() < 0.5 ? 1 : -1, px = x + nx * s * (rd.w / 2 + 1.2), pz = z + nz * s * (rd.w / 2 + 1.2); if (Math.hypot(px, pz) < 5) return; n++; const g = group(root, [px, 0.06, pz]); g.rotation.y = -a; mesh(new THREE.BoxGeometry(1.5, 0.35, 0.3), M(['#c83a3a', '#2a2a30', '#3a6aa8'][n % 3], { roughness: 0.4 }), g, [0, 0.55, 0]); for (const wx of [-0.6, 0.6]) mesh(new THREE.TorusGeometry(0.26, 0.07, 8, 16), M('#1b1b1e'), g, [wx, 0.3, 0]); mesh(new THREE.BoxGeometry(0.5, 0.12, 0.28), M('#1b1b1e'), g, [-0.2, 0.78, 0]); }); }
  if (props.has('bangku')) { let n = 0; sepanjang(30, 45, (x, z, nx, nz, a, rd) => { if (n++ > 3) return; const px = x + nx * (rd.w / 2 + 1.8), pz = z + nz * (rd.w / 2 + 1.8); if (Math.hypot(px, pz) > 4 && !(Math.abs(px) < 2.5 && Math.abs(pz) < 2.5)) bangku(root, px, pz, -a); }); }
  if (props.has('pot_bunga')) for (let k = 0; k < 6; k++) { const x = -9 + k * 3.6, z = -2.6; if (Math.abs(x) > 2) pot(root, x, 0.06, z, 1.1, ['#b8603a', '#4a8ab8', '#e8e0d0'][k % 3], [['#ff6a8a', '#ffd84a', '#ffffff'][k % 3]], k + 4); }
  if (props.has('pedagang')) { const g = group(root, [5.5, 0.06, -1.6]); mesh(new THREE.BoxGeometry(1.8, 0.9, 0.8), M('#d8a048'), g, [0, 0.75, 0]); for (const [wx, wz] of [[-0.7, 0.45], [0.7, 0.45]]) mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 16), M('#2a2a30'), g, [wx, 0.3, wz]); mesh(new THREE.BoxGeometry(2, 0.06, 1), M(A.warna.aksen), g, [0, 2.1, 0]); for (const sx of [-0.9, 0.9]) mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), M('#8a8a8a'), g, [sx, 1.45, 0]); }
  if (props.has('tiang_listrik')) sepanjang(30, 70, (x, z, nx, nz, a, rd) => { const px = x - nx * (rd.w / 2 + 0.4), pz = z - nz * (rd.w / 2 + 0.4); if (Math.hypot(px, pz) < 5) return; mesh(new THREE.CylinderGeometry(0.1, 0.14, 8.5, 8), M('#a8a49c'), root, [px, 4.25, pz]); });
  // a few low bushes along the near pavement edge soften the hard line between road and walls
  if (A.model.detail !== 'rendah') for (let k = 0; k < 8; k++) { const x = -22 + k * 6 + r() * 2, z = -2.4 - r() * 0.6; if (Math.abs(x) > 3 && !D.bld.some(b => Math.abs(cen(b.p)[0] - x) < 1 && Math.abs(cen(b.p)[1] - z) < 1)) semak(root, x, z, 0.6 + r() * 0.3, { seed: k + 3 }); }

  // 6 fog and 5 light strength; 8 grade (the player adds the pass)
  if (scene.fog) { const f = A.kabut.kepadatan; scene.fog.near = 70 - f * 62; scene.fog.far = 280 - f * 245; if (A.kabut.warna) scene.fog.color.set(A.kabut.warna); else if (f > 0.5) scene.fog.color.lerp(new THREE.Color('#c9cfd6'), f - 0.3); }
  return {
    CURB: -1e9, ROADW: 0, cat: null, bounds: 60, groundAt: () => 0.06,
    exposure: ({ hangat: 1.02, dingin: 0.97, netral: 1, pastel: 1.06, sinematik: 0.94 }[A.akhir.grading] || 1) * (night ? 0.8 : 1),
    bloom: A.akhir.bloom, akhir: A.akhir, arahan: A, letak: L,
    update(t) { dyn.forEach(f => f(t)); },
  };
}
