// latar.js — every style except "Asli (3D kartun)" draws the place in its own way, not with the 3D cartoon sets.
// The story's location keeps its meaning (street/city, nature, beach, rice fields, inside a room), but it is built
// from that style's own kind of shapes: a voxel world, a faceted low-poly land, a stick-figure drawing on paper, a
// flat diagram, a wayang screen with its lamp, a pop-up paper theatre, an anime street with poles and big clouds,
// a bouncing rubber-hose cartoon land, a white architect's model, a clay diorama on a table, a storybook land.
// The realistic styles (news, old film, evidence, Horor POV 3D, Malam Lentera) keep the real-shaped places.
import { THREE, RoundedBoxGeometry, M, rng, noise1, clamp, ease } from './core.js';
import { familyOf } from './tokoh-gaya.js';
import { styleGroup, lookOf } from './karakter-gaya.js';

const KOTA = 0, ALAM = 1, PANTAI = 2, SAWAH = 3, DALAM = 4;
const SET_KIND = {
  taman: ALAM, kemah: ALAM, lapangan: ALAM, padepokan: ALAM, bromo: ALAM, lembahanai: ALAM, bukitnobita: ALAM, hutangelap: ALAM, batangarau: ALAM, kuburan: ALAM, kampung: ALAM, borobudur: ALAM, prambanan: ALAM, bawahlaut: PANTAI,
  pantai: PANTAI, pantaipadang: PANTAI, airmanis: PANTAI, pasumpahan: PANTAI, carocok: PANTAI, mandeh: PANTAI, sitinurbaya: PANTAI, kolamrenang: PANTAI,
  sawah: SAWAH, joglo: SAWAH,
  dapur: DALAM, perpustakaan: DALAM, klinik: DALAM, warung: DALAM, rumah: DALAM, kamar: DALAM, kafe: DALAM, kelas: DALAM, kantor: DALAM, minimarket: DALAM,
  rumahmakan: DALAM, miepedas: DALAM, mallindoor: DALAM, rumahangkerdalam: DALAM, rstua: DALAM, sekolahmalam: DALAM, gudangtua: DALAM, barbershop: DALAM, gym: DALAM,
  bioskop: DALAM, studiokonten: DALAM, bank: DALAM, tokokue: DALAM, kantin: DALAM, masjiddalam: DALAM,
};
export const kindOf = (set) => SET_KIND[set] ?? KOTA;
export { LATAR_TXT } from './tokoh-gaya.js';

// ---- colours per family (day); night darkens the sky ----
const PAL = {
  voxel: { sky: '#7ec8ff', ground: '#5aa84a', ground2: '#4e9a40', sand: '#e8d48a', sea: '#2f7fd0', wall: '#c9a27a', floor: '#9a6a44', bld: ['#c9c1b4', '#b48a6a', '#9aa6b4', '#d8b46a'], leaf: '#3f8a32', trunk: '#6a4a2a', roof: '#a0402a' },
  lowpoly: { sky: '#a9d8ee', ground: '#8cc06a', sand: '#efd8a0', sea: '#3a9ad0', wall: '#e6d8c4', floor: '#b08a62', bld: ['#e8dccc', '#d4a07a', '#a8b8c8', '#f0c890'], leaf: '#4a9a50', trunk: '#7a5236', roof: '#c8583a' },
  garis: { sky: '#ffffff', ground: '#ffffff', sand: '#ffffff', sea: '#ffffff', wall: '#ffffff', floor: '#ffffff', bld: ['#ffffff'], leaf: '#ffffff', trunk: '#ffffff', roof: '#ffffff' },
  ikon: { sky: '#eef2f6', ground: '#dfe6ee', sand: '#efe6d0', sea: '#9fc4e8', wall: '#e6ecf2', floor: '#d4dce6', bld: ['#3a8fd1', '#6aaee0', '#16325c', '#9fc4e8'], leaf: '#4fb07a', trunk: '#7a8a9a', roof: '#e3262e' },
  anime: { sky: '#5aa8f0', ground: '#9a9890', ground2: '#6fae5a', sand: '#f2dca8', sea: '#2a8ad8', wall: '#f2ead8', floor: '#c8a87a', bld: ['#f0e8da', '#d8d0c4', '#e8c8a0', '#c4d0d8'], leaf: '#3f9a4a', trunk: '#5a4030', roof: '#3a4a6a' },
  karet: { sky: '#e8e4d8', ground: '#a8a498', sand: '#d8d0b8', sea: '#7a8a9a', wall: '#d8d0c0', floor: '#8a7a6a', bld: ['#c8c0b0', '#a89888', '#e0d8c8'], leaf: '#5a6a5a', trunk: '#3a3028', roof: '#4a3a30' },
  maneken: { sky: '#f2f2ee', ground: '#f4f4f0', sand: '#f4f4f0', sea: '#e4e8ec', wall: '#f6f6f2', floor: '#ecebe6', bld: ['#ffffff', '#f2f2ee', '#e8e8e2'], leaf: '#f0f0ea', trunk: '#e0e0da', roof: '#ffffff' },
  liat: { sky: '#cfe6f2', ground: '#7fbf5a', sand: '#f0d290', sea: '#4aa0d8', wall: '#f0c8a0', floor: '#c08a5a', bld: ['#f2b8a0', '#a8d0e8', '#f8e08a', '#c8a8e0'], leaf: '#58b048', trunk: '#8a5a32', roof: '#d8503a' },
  dongeng: { sky: '#bfe3f7', ground: '#9fd27a', sand: '#f6e2a8', sea: '#6ab8e8', wall: '#fbe8c8', floor: '#d8a878', bld: ['#fbd8c0', '#f8eaa0', '#c8e0f0', '#f0c0d0'], leaf: '#6abf5a', trunk: '#9a6a40', roof: '#e0604a' },
  kertas: { sky: '#cfe2ea', ground: '#c8d89a', sand: '#efdcae', sea: '#6aa2c8', wall: '#efe2c8', floor: '#c8a47a', bld: ['#e4cfa8', '#c88a6a', '#8aa8b8', '#e8b85a'], leaf: '#6a9a5a', trunk: '#7a5a3a', roof: '#b8483a' },
  wayang: { sky: '#120a06', ground: '#1c120a' },
};

// ---- shape factories: the same "box / ball / cone / post" means something different in each family ----
const SHAPES = {
  voxel: { box: (w, h, d) => new THREE.BoxGeometry(w, h, d), ball: (r) => new THREE.BoxGeometry(r * 1.7, r * 1.7, r * 1.7), cone: (r, h) => new THREE.BoxGeometry(r * 1.4, h, r * 1.4), post: (r, h) => new THREE.BoxGeometry(r * 2, h, r * 2) },
  lowpoly: { box: (w, h, d) => new THREE.BoxGeometry(w, h, d), ball: (r) => new THREE.IcosahedronGeometry(r, 0), cone: (r, h) => new THREE.ConeGeometry(r, h, 5), post: (r, h) => new THREE.CylinderGeometry(r * 0.8, r, h, 5) },
  liat: { box: (w, h, d) => new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.22), ball: (r) => new THREE.SphereGeometry(r, 11, 8), cone: (r, h) => { const g = new THREE.SphereGeometry(r, 11, 8); g.scale(1, h / (2 * r), 1); return g; }, post: (r, h) => new THREE.CapsuleGeometry(r * 1.3, Math.max(0.01, h - r * 2.6), 4, 8) },
  ikon: { box: (w, h, d) => new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.12), ball: (r) => new THREE.SphereGeometry(r, 24, 16), cone: (r, h) => new THREE.ConeGeometry(r, h, 24), post: (r, h) => new THREE.CylinderGeometry(r, r, h, 16) },
  dflt: { box: (w, h, d) => new THREE.BoxGeometry(w, h, d), ball: (r) => new THREE.SphereGeometry(r, 20, 14), cone: (r, h) => new THREE.ConeGeometry(r, h, 18), post: (r, h) => new THREE.CylinderGeometry(r, r, h, 12) },
};

export function makeLatar({ scene, worldObjs, setId, time, centers, groundAt }) {
  const kind = kindOf(setId), night = time === 'night', dusk = time === 'sunset' || time === 'evening', sore = time === 'afternoon' || time === 'sore', pagi = time === 'morning';
  const awanCol = night ? '#4a5578' : dusk ? '#ffb48a' : sore ? '#fff0d0' : pagi ? '#fff6ec' : '#ffffff';   // painted clouds take the hour's colour too
  const built = new Map();   // style id -> group
  let active = null, activeId = '', saved = null;
  const tmp = new THREE.Vector3();

  function area() {
    const P = (centers() || []).filter(Boolean); const C = new THREE.Vector3(); if (!P.length) return { C, R: 3 };
    P.forEach(p => C.add(p)); C.divideScalar(P.length); C.y = 0; let R = 1.5; P.forEach(p => { R = Math.max(R, Math.hypot(p.x - C.x, p.z - C.z)); }); return { C, R: Math.min(R + 1.2, 14) };
  }

  function build(id) {
    const fam = familyOf(id), k = lookOf(id) || {}; const pal = PAL[fam] || PAL.dongeng; const S = SHAPES[fam] || SHAPES.dflt;
    const root = new THREE.Group(); root.name = 'latar:' + id; const parts = [];
    const { C, R } = area(); const gy = groundAt ? groundAt(C.x, C.z) : 0; root.position.set(C.x, gy, C.z);
    const r = rng(1000 + (setId || 'kota').length * 31 + kind);
    const mats = new Map(); const mat = (c, o = {}) => { const key = c + JSON.stringify(o); if (!mats.has(key)) mats.set(key, M(c, Object.assign({ roughness: 0.85, flatShading: fam === 'lowpoly' }, o))); return mats.get(key); };
    const add = (geo, c, p, rot, sc, parent = root, o) => { const m = new THREE.Mesh(geo, typeof c === 'string' ? mat(c, o) : c); m.position.set(...p); if (rot) m.rotation.set(...rot); if (sc) m.scale.set(...sc); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    const pick = (a) => a[Math.floor(r() * a.length) % a.length];
    const bob = []; const facing = []; let update = null; let wy = null;
    const bg = k.paper || (k.shade === 'holo' ? '#03070d' : k.shade === 'silhouette' && fam !== 'wayang' ? '#0a0610' : pal.sky);
    const skyCol = new THREE.Color(bg); if (!k.paper && k.shade !== 'holo') { if (night) skyCol.multiplyScalar(0.22).lerp(new THREE.Color('#0c1430'), 0.5); else if (dusk) skyCol.lerp(new THREE.Color('#f0a070'), 0.35); else if (sore) skyCol.lerp(new THREE.Color('#f6d29a'), 0.18); else if (pagi) skyCol.lerp(new THREE.Color('#ffe4c8'), 0.12); }
    const ring = (n, r1, r2, fn, skip = 0) => { for (let i = 0; i < n; i++) { const a = (i + r() * 0.6) / n * Math.PI * 2 + skip; const d = r1 + r() * (r2 - r1); fn(Math.sin(a) * d, Math.cos(a) * d, a, i); } };

    // ---------- generic pieces, drawn with the family's shapes ----------
    const building = (x, z, w, d, h, c) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z); root.add(g);
      add(S.box(w, h, d), c, [0, h / 2, 0], null, null, g);
      const win = fam === 'garis' ? null : mat(night ? '#ffd98a' : fam === 'maneken' ? '#e4e4de' : '#3a4a5a', night ? { emissive: '#ffb84a', emissiveIntensity: 0.8 } : {});
      const cols = Math.max(1, Math.floor(w / 1.3)), rows = Math.max(1, Math.floor((h - 1) / 1.7));
      for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) { const m = add(new THREE.BoxGeometry(0.55, 0.75, 0.06), win || mat('#ffffff'), [(a - (cols - 1) / 2) * 1.3, 1.3 + b * 1.7, d / 2 + 0.03], null, null, g); if (fam === 'garis') m.userData.lineArt = true; m.castShadow = false; }
      if (fam === 'dongeng' || fam === 'karet' || fam === 'liat' || fam === 'voxel' && h < 5) { const rf = add(fam === 'voxel' ? S.box(w + 0.3, 0.6, d + 0.3) : new THREE.ConeGeometry(Math.max(w, d) * 0.75, h * 0.45, 4), pal.roof, [0, h + (fam === 'voxel' ? 0.3 : h * 0.22), 0], [0, Math.PI / 4, 0], fam === 'voxel' ? null : [w / Math.max(w, d), 1, d / Math.max(w, d)], g); bob.push(rf); }
      if (fam === 'karet') bob.push(g);
      return g;
    };
    const tree = (x, z, h) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      if (fam === 'dongeng' || fam === 'karet') { add(S.post(0.06, h * 0.7), pal.trunk, [0, h * 0.35, 0], null, null, g); add(S.ball(h * 0.28), pal.leaf, [0, h * 0.8, 0], null, null, g); }
      else if (fam === 'lowpoly') { add(S.post(0.12, h * 0.4), pal.trunk, [0, h * 0.2, 0], null, null, g); add(S.cone(h * 0.3, h * 0.8), pal.leaf, [0, h * 0.75, 0], null, null, g); }
      else if (fam === 'anime') { add(S.post(0.12, h * 0.5), pal.trunk, [0, h * 0.25, 0], null, null, g); for (let i = 0; i < 5; i++) add(S.ball(h * (0.18 + r() * 0.08)), pal.leaf, [(r() - 0.5) * h * 0.4, h * (0.6 + r() * 0.3), (r() - 0.5) * h * 0.4], null, null, g); }
      else { add(S.post(0.12, h * 0.55), pal.trunk, [0, h * 0.27, 0], null, null, g); add(S.ball(h * 0.3), pal.leaf, [0, h * 0.72, 0], null, null, g); }
      bob.push(g); return g;
    };
    const palm = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.z = (r() - 0.5) * 0.3; root.add(g); add(S.post(0.1, h), pal.trunk, [0, h / 2, 0], null, null, g); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(S.ball(0.5), pal.leaf, [Math.sin(a) * 0.7, h - 0.1, Math.cos(a) * 0.7], [0, a, 0], [0.6, 0.18, 1.8], g); } bob.push(g); };
    const hill = (x, z, rr, h, c) => add(S.ball(rr), c || pal.leaf, [x, 0, z], null, [1, h / rr, 1]);
    const lamp = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); add(S.post(0.06, 4), '#4a4e56', [0, 2, 0], null, null, g); add(S.ball(0.22), night ? mat('#ffe2a8', { emissive: '#ffcf7a', emissiveIntensity: 1.5 }) : '#e8e8e0', [0, 4.1, 0], null, null, g); };
    const house = (x, z, w) => building(x, z, w, w * 0.8, w * 0.7, pick(pal.bld));

    // ---------- the ground ----------
    const groundCol = kind === PANTAI ? pal.sand : kind === SAWAH ? (fam === 'garis' ? pal.ground : '#b8c85a') : kind === DALAM ? pal.floor : kind === KOTA ? (pal.ground2 && fam === 'anime' ? pal.ground : fam === 'voxel' ? '#9a9a96' : pal.ground) : (pal.ground2 || pal.ground);
    if (fam === 'voxel') {
      const n = 40, geo = new THREE.BoxGeometry(1, 1, 1), im = new THREE.InstancedMesh(geo, mat(groundCol), n * n), m4 = new THREE.Matrix4(), col = new THREE.Color();
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i - n / 2 + 0.5, z = j - n / 2 + 0.5, h = Math.hypot(x, z) > R + 6 ? Math.floor(r() * 2) * 0.5 : 0; m4.makeTranslation(x, -0.5 + h, z); im.setMatrixAt(i * n + j, m4); im.setColorAt(i * n + j, col.set(groundCol).multiplyScalar(0.9 + ((i + j) % 2) * 0.1 + r() * 0.05)); }
      im.receiveShadow = true; root.add(im); add(new THREE.CylinderGeometry(160, 160, 0.2, 8), groundCol, [0, -0.6, 0]).userData.noLine = true;
    } else if (fam === 'lowpoly') {
      const g = new THREE.PlaneGeometry(140, 140, 46, 46); g.rotateX(-Math.PI / 2); const pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), d = Math.hypot(x, z); pa.setY(i, d < R + 3 ? -0.02 : (r() * 0.6 + Math.max(0, d - R - 3) * 0.06) * (kind === PANTAI && z < -R - 3 ? 0 : 1)); }
      g.computeVertexNormals(); add(g, groundCol, [0, 0, 0]);
    } else if (fam === 'liat') {
      add(new THREE.CylinderGeometry(R + 11, R + 11.5, 0.8, 40), groundCol, [0, -0.4, 0]).userData.noLine = true;
      add(new THREE.CylinderGeometry(R + 13, R + 13, 0.5, 40), '#8a5a32', [0, -1.05, 0], null, null, root, { roughness: 0.6 });   // the table under the diorama
    } else if (fam !== 'wayang' && fam !== 'kertas') {
      add(new THREE.CircleGeometry(170, 48), groundCol, [0, -0.005, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
    }
    if (fam === 'ikon') { const gh = new THREE.GridHelper(60, 30, new THREE.Color('#b8c4d2'), new THREE.Color('#c8d2de')); gh.position.y = 0.01; root.add(gh); }
    if (fam === 'maneken') { const gh = new THREE.GridHelper(80, 80, new THREE.Color('#d8d8d2'), new THREE.Color('#e2e2dc')); gh.position.y = 0.01; root.add(gh); }
    if (fam === 'garis') { const hz = add(new THREE.TorusGeometry(R + 18, 0.05, 4, 90), '#000', [0, 0.02, 0], [Math.PI / 2, 0, 0]); hz.userData.lineArt = true; }

    // ---------- the place, in this family's shapes ----------
    const r1 = R + 3.5, r2 = R + 20;
    if (fam === 'wayang') buildKelir(); else if (fam === 'kertas') buildPaper(); else if (kind === DALAM) {
      const RW = Math.max(R + 2.2, 4.2), H = 3.2, wc = pal.wall;
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const w = add(S.box(RW * 2, H, 0.2), wc, [Math.sin(a) * RW, H / 2, Math.cos(a) * RW], [0, a, 0]); w.userData.wall = a; }
      add(S.box(1.6, 1.2, 0.08), night ? mat('#1c2a4a') : mat('#a8d8f0'), [0, 1.7, -RW + 0.12]);
      add(S.box(1.0, 2.1, 0.08), pal.trunk, [RW - 0.12, 1.05, 0.8], [0, -Math.PI / 2, 0]);
      add(S.box(1.4, 1.8, 0.45), pick(pal.bld), [-RW + 0.35, 0.9, -1.2], [0, Math.PI / 2, 0]);
      add(S.box(1.2, 0.8, 0.5), pick(pal.bld), [1.6, 0.4, -RW + 0.4]);
      // closed ceiling, with the lamp hanging from it on a cord and a ceiling rose
      const ceM = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.ceil || wc).lerp(new THREE.Color('#ffffff'), 0.35).multiplyScalar(night ? 0.55 : 0.95) }); const ce = add(S.box(RW * 2 + 0.2, 0.16, RW * 2 + 0.2), ceM, [0, H + 0.08, 0]); ce.userData.keepMat = true; ce.castShadow = false; ce.receiveShadow = false;
      add(S.post(0.12, 0.05), '#d8d2c4', [0, H - 0.025, 0]).castShadow = false;
      add(S.post(0.012, 0.55), '#3a3a3a', [0, H - 0.3, 0]).castShadow = false;
      add(S.ball(0.25), mat('#fff2c8', { emissive: '#ffd890', emissiveIntensity: 0.9 }), [0, H - 0.75, 0]).castShadow = false;
    } else {
      if (kind === KOTA) { ring(8, r1 + 4, r1 + 11, (x, z) => building(x, z, 3 + r() * 3, 3 + r() * 3, 3.5 + r() * 6, pick(pal.bld))); ring(18, r2 + 6, r2 + 45, (x, z) => building(x, z, 5 + r() * 6, 4 + r() * 4, 10 + r() * 26, pick(pal.bld)), 0.13); ring(8, r1, r1 + 2, (x, z) => tree(x, z, 2.4 + r() * 1.5), 0.2); ring(6, r1 - 0.5, r1 + 0.5, (x, z) => lamp(x, z), 0.5); }
      if (kind === ALAM) { ring(22, r1, r2, (x, z) => tree(x, z, 2.5 + r() * 3)); ring(7, r2, r2 + 25, (x, z) => hill(x, z, 8 + r() * 10, 4 + r() * 8)); ring(2, r1 + 3, r1 + 6, (x, z) => house(x, z, 3 + r() * 1.5), 1); }
      if (kind === PANTAI) {
        add(new THREE.PlaneGeometry(400, 200), mat(pal.sea, { roughness: 0.3 }), [0, -0.02, -R - 104], [-Math.PI / 2, 0, 0]).castShadow = false;
        for (let i = 0; i < 8; i++) palm(-14 + i * 4 + r() * 2, R + 3 + r() * 8, 3.5 + r() * 2);
        ring(4, r2, r2 + 10, (x, z) => { if (z > 0) hill(x, z, 8 + r() * 8, 5 + r() * 6); });
      }
      if (kind === SAWAH) {
        for (let i = -8; i <= 8; i++) { if (Math.abs(i) < 2) continue; add(S.box(60, 0.35, 0.35), '#7aa83a', [0, 0.17, i * 1.6]).userData.noLine = true; }
        ring(6, r2 + 4, r2 + 30, (x, z) => hill(x, z, 12 + r() * 10, 10 + r() * 10, fam === 'garis' ? null : '#6a8a5a'));
        ring(3, r1 + 4, r1 + 8, (x, z) => house(x, z, 2.6)); ring(6, r1, r2, (x, z) => tree(x, z, 3 + r() * 2), 0.4);
      }
      // a painted sky dome: the hour's gradient with soft brushed clouds, so painted styles get a real sky, not a flat colour
      if (fam !== 'maneken' && fam !== 'wayang' && k.shade !== 'holo' && k.shade !== 'silhouette') {
        const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c2 = cv.getContext('2d');
        const hourTop = night ? '#0e1838' : dusk ? '#5a6ab0' : sore ? '#6a9ad0' : pagi ? '#7ab0e4' : '#5a9ae0', hourLow = night ? '#2a3260' : dusk ? '#ffa070' : sore ? '#ffe0a8' : pagi ? '#ffe8d0' : '#cfe6f6';
        const tone = (h, f) => '#' + new THREE.Color(bg).lerp(new THREE.Color(h), f).getHexString();
        const mix = k.paper ? 0.72 : 0.8, top = tone(hourTop, mix + 0.08), low = tone(hourLow, mix);
        const gr = c2.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(0.55, tone(hourTop, mix * 0.7)); gr.addColorStop(0.88, low); gr.addColorStop(1, low); c2.fillStyle = gr; c2.fillRect(0, 0, 1024, 512);
        if (dusk) { const sg = c2.createRadialGradient(300, 450, 10, 300, 450, 300); sg.addColorStop(0, 'rgba(255,214,140,.85)'); sg.addColorStop(1, 'rgba(255,170,110,0)'); c2.fillStyle = sg; c2.fillRect(0, 0, 1024, 512); }
        if (night) for (let i = 0; i < 260; i++) { c2.fillStyle = `rgba(255,250,230,${0.3 + r() * 0.7})`; const z = r() * 1.6 + 0.4; c2.fillRect(r() * 1024, r() * 400, z, z); }
        const ac = new THREE.Color(awanCol), shade = '#' + ac.clone().multiplyScalar(night ? 0.7 : 0.82).lerp(new THREE.Color(top), 0.25).getHexString();
        for (let i = 0; i < (night ? 7 : 16); i++) {   // each cloud: a darker belly, then many soft dabs of light on top
          const cx0 = r() * 1024, cy0 = 270 + r() * 170, w = (70 + r() * 120) * (1.3 - (cy0 - 270) / 400);
          for (const [col, dy, al] of [[shade, 8, 0.55], ['#' + ac.getHexString(), -4, 0.7]]) for (let j = 0; j < 14; j++) {
            const x = cx0 + (r() - 0.5) * w, y = cy0 + dy + (r() - 0.5) * w * 0.18 - Math.max(0, 1 - Math.abs(x - cx0) / w * 2) * 14, rr = 10 + r() * w * 0.22;
            for (const xo of [-1024, 0, 1024]) { const g2 = c2.createRadialGradient(x + xo, y, 1, x + xo, y, rr); g2.addColorStop(0, col); g2.addColorStop(1, col + '00'); c2.globalAlpha = al; c2.fillStyle = g2; c2.beginPath(); c2.ellipse(x + xo, y, rr * 1.5, rr, 0, 0, Math.PI * 2); c2.fill(); }
          }
          c2.globalAlpha = 1;
        }
        if (k.paper) { c2.globalAlpha = 0.08; for (let i = 0; i < 900; i++) { c2.strokeStyle = r() < 0.5 ? '#ffffff' : '#000000'; c2.beginPath(); const x = r() * 1024, y = r() * 512; c2.moveTo(x, y); c2.lineTo(x + 6 + r() * 10, y - 3 - r() * 4); c2.stroke(); } c2.globalAlpha = 1; }   // crayon/paper grain
        const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide, fog: false, depthWrite: false }));
        dome.renderOrder = -10; dome.userData.noLine = true; dome.userData.keepMat = true; dome.castShadow = dome.receiveShadow = false; root.add(dome);
        skyCol.set(low);
      }
      // sky pieces: clouds (and the storybook sun)
      if (fam !== 'maneken' && k.shade !== 'holo') ring(night ? 4 : fam === 'anime' ? 7 : 5, 60, 90, (x, z) => { const g = new THREE.Group(); g.position.set(x, 26 + r() * 14, z); root.add(g); const n = fam === 'anime' ? 7 : 4; for (let i = 0; i < n; i++) { const m = add(S.ball(3 + r() * 3), awanCol, [(r() - 0.5) * 10, r() * 3 + (fam === 'anime' ? i * 0.6 : 0), (r() - 0.5) * 4], null, null, g); m.castShadow = false; m.userData.noLine = true; } });
      if ((fam === 'dongeng' || fam === 'karet') && !night) { const s = add(S.ball(5), mat('#ffd84a', { emissive: '#ffb830', emissiveIntensity: 0.6 }), [40, 45, -70]); s.castShadow = false; bob.push(s); }
      if (fam === 'anime' && kind !== PANTAI) {   // utility poles and sagging wires
        const poles = []; for (let i = 0; i < 6; i++) { const x = -20 + i * 8, z = -(R + 3); const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); add(S.post(0.13, 8), '#6a6a6a', [0, 4, 0], null, null, g); add(S.box(1.6, 0.12, 0.12), '#5a5a5a', [0, 7.5, 0], null, null, g); poles.push(x); }
        for (let i = 0; i < 5; i++) for (const dx of [-0.7, 0.7]) { const w = add(new THREE.CylinderGeometry(0.015, 0.015, 8, 4), '#2a2a2a', [poles[i] + 4 + dx * 0, 7.45, -(R + 3) + dx * 0.05], [0, 0, Math.PI / 2]); w.position.x = poles[i] + 4; w.position.z = -(R + 3); w.position.y = 7.4 - (dx > 0 ? 0.15 : 0); w.castShadow = false; }
      }
    }

    // ---------- wayang: a lit kelir (screen) that always stands behind the figures, lamp, banana-log stage ----------
    function buildKelir() {
      const scr = new THREE.Group(); root.add(scr); facing.push({ g: scr, d: R * 0.6 + 3 });
      const id2 = id; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
      if (id2 === 'siluet-senja') { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#5a2a6a'); g.addColorStop(0.45, '#ff8a4a'); g.addColorStop(1, '#ffd890'); x.fillStyle = g; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fff2c0'; x.beginPath(); x.arc(256, 170, 34, 0, 7); x.fill(); }
      else if (id2 === 'gunting-merah') { x.fillStyle = '#f6efe2'; x.fillRect(0, 0, 512, 256); }
      else { const g = x.createRadialGradient(256, 110, 10, 256, 128, 300); g.addColorStop(0, '#fff0c0'); g.addColorStop(0.45, '#f0b860'); g.addColorStop(1, '#5a2a0c'); x.fillStyle = g; x.fillRect(0, 0, 512, 256); }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const cloth = add(new THREE.PlaneGeometry(64, 26), new THREE.MeshBasicMaterial({ map: tex, fog: false }), [0, 13, 0], null, null, scr); cloth.userData.keepMat = true; cloth.castShadow = false; cloth.receiveShadow = false;
      const fr = add(new THREE.BoxGeometry(66, 1, 0.3), '#2a160a', [0, 24.3, 0.1], null, null, scr); fr.userData.keepMat = true;
      // carved shapes of the place, pressed against the screen
      const ink = '#1a0e06', flat = (shape, px, py, s = 1) => { const m = add(new THREE.ShapeGeometry(shape), ink, [px, py, 0.05], null, [s, s, 1], scr); m.castShadow = false; return m; };
      const gunungan = new THREE.Shape(); gunungan.moveTo(0, 0); gunungan.quadraticCurveTo(-2.2, 2.4, 0, 6.5); gunungan.quadraticCurveTo(2.2, 2.4, 0, 0);
      flat(gunungan, -9, 0.2, 1.1); flat(gunungan, 9, 0.2, 1.1);
      const items = kind === KOTA ? 'bbbbtbb' : kind === PANTAI ? 'pphpp' : kind === SAWAH ? 'hhrhh' : kind === DALAM ? 'w' : 'ttbhtt';
      [...items].forEach((ch, i) => {
        let px = -24 + (i + 0.5) * (48 / items.length) + (r() - 0.5) * 2; if (ch !== 'w' && Math.abs(px) < 6) px = (px < 0 ? -1 : 1) * (6 + r() * 2);   // the middle of the screen stays clear for the figures
        if (ch === 'b') { const w = 2 + r() * 2, h = 3 + r() * 5, s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h); s.lineTo(0, h + w * 0.5); s.lineTo(w / 2, h); s.lineTo(w / 2, 0); flat(s, px, 0.2); }
        if (ch === 't' || ch === 'p') { const s = new THREE.Shape(); s.absarc(0, 0, 1.4, 0, Math.PI * 2); flat(s, px, ch === 'p' ? 5 : 3.6, ch === 'p' ? 0.8 : 1); const tr = new THREE.Shape(); tr.moveTo(-0.15, 0); tr.lineTo(0.15, 0); tr.lineTo(0.08, ch === 'p' ? 5 : 3); tr.lineTo(-0.08, ch === 'p' ? 5 : 3); flat(tr, px, 0.2); }
        if (ch === 'h') { const s = new THREE.Shape(); s.absarc(0, 0, 6, 0, Math.PI); flat(s, px, 0.2, 0.7); }
        if (ch === 'r') { const s = new THREE.Shape(); s.moveTo(-2, 0); s.lineTo(-2, 1.6); s.lineTo(0, 3); s.lineTo(2, 1.6); s.lineTo(2, 0); flat(s, px, 0.2); }
        if (ch === 'w') { const s = new THREE.Shape(); s.moveTo(-26, 0); s.lineTo(26, 0); s.lineTo(26, 9); s.lineTo(-26, 9); s.lineTo(-26, 0); const h1 = new THREE.Path(); h1.moveTo(-3, 3); h1.lineTo(3, 3); h1.lineTo(3, 7); h1.lineTo(-3, 7); s.holes.push(h1); flat(s, 0, 0.2); }
      });
      // the banana-log stage the puppets stand on, and the blencong lamp
      add(new THREE.CylinderGeometry(0.22, 0.22, 30, 12), '#6a7a3a', [0, 0.2, 1.6], [0, 0, Math.PI / 2], null, scr).userData.keepMat = true;
      const lampM = new THREE.MeshBasicMaterial({ color: '#ffd27a' }); const lp = add(new THREE.SphereGeometry(0.3, 12, 10), lampM, [0, 4.6, R * 0.6 + 2], null, null, scr); lp.userData.keepMat = true; lp.castShadow = false;
      const pl = new THREE.PointLight('#ffb050', 30, 30, 1.6); pl.position.set(0, 4.4, R * 0.6 + 1.5); scr.add(pl);
      // the blencong flame sits between the dalang and the puppets: it throws their carved shadows, bigger and soft, onto the kelir
      const catcher = add(new THREE.PlaneGeometry(64, 26), new THREE.ShadowMaterial({ color: id2 === 'gunting-merah' ? '#4a0804' : '#140600', opacity: id2 === 'siluet-senja' ? 0.6 : 0.78 }), [0, 13, 0.12], null, null, scr);
      catcher.castShadow = false; catcher.receiveShadow = true; catcher.userData.keepMat = true;
      const spot = new THREE.SpotLight('#ffbf6a', 2.4, 0, 1.1, 0.75, 0); spot.castShadow = true; spot.shadow.mapSize.set(512, 512); spot.shadow.bias = -0.002; spot.shadow.normalBias = 0.01; spot.shadow.camera.near = 0.3; spot.shadow.camera.far = 90;
      root.add(spot); root.add(spot.target);
      // the gunungan (kayon): opens the scene by twirling aside, closes it by sweeping back in
      const kayon = new THREE.Group(); root.add(kayon); kayon.visible = false;
      const kg = new THREE.PlaneGeometry(0.62, 1); kg.translate(0, 0.5, 0);
      const km = new THREE.Mesh(kg, new THREE.MeshStandardMaterial({ map: kayonTex(id2), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.1 })); km.castShadow = true; km.userData.keepMat = true; kayon.add(km);
      const kr = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.5, 6), M('#3a2410')); kr.position.y = -0.24; kr.userData.keepMat = true; kayon.add(kr);
      wy = { spot, cloth, pl, kayon, base: 2.4 };
      const fl = add(new THREE.CircleGeometry(170, 32), new THREE.MeshBasicMaterial({ color: id2 === 'siluet-senja' ? '#f0c070' : id2 === 'gunting-merah' ? '#e8dcc8' : '#a85a20' }), [0, -0.01, 0], [-Math.PI / 2, 0, 0]); fl.userData.keepMat = true; fl.castShadow = false;   // a light floor so the figures read as shadows
    }

    // ---------- paper doll: a pop-up theatre of flat cut layers that always faces the camera ----------
    function buildPaper() {
      const th = new THREE.Group(); root.add(th); facing.push({ g: th, d: 0 });
      const card = (shape, c, z, px, py, s = 1) => { const m = add(new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false }), c, [px, py, z], null, [s, s, 1], th, { roughness: 1 }); m.userData.noLine = true; return m; };
      const rect = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0); return s; };
      const dome = (rr) => { const s = new THREE.Shape(); s.absarc(0, 0, rr, 0, Math.PI); s.lineTo(-rr, 0); return s; };
      const Z = -(R * 0.6 + 3);
      card(rect(90, 40), night ? '#1c2440' : pal.sky, Z - 9, 0, -1);
      if (!night) { const sun = new THREE.Shape(); sun.absarc(0, 0, 2.2, 0, Math.PI * 2); card(sun, '#f2c84a', Z - 8.8, 12, 15); }
      for (let i = 0; i < 6; i++) card(dome(8 + r() * 8), i % 2 ? pal.leaf : '#8aaa6a', Z - 7 + i * 0.1, -36 + i * 14 + r() * 4, -0.5);
      if (kind === PANTAI) card(rect(90, 3), pal.sea, Z - 4, 0, -0.5);
      const items = kind === KOTA ? 9 : kind === DALAM ? 0 : 6;
      for (let i = 0; i < items; i++) {
        let px = -26 + i * (52 / Math.max(1, items - 1)) + (r() - 0.5) * 2; const z = Z - 2.5 + (i % 3) * 0.6; if (Math.abs(px) < 4.5) px = (px < 0 ? -1 : 1) * (4.5 + r() * 1.5);
        if (kind === KOTA || (kind === SAWAH && i % 2)) { const w = 2.4 + r() * 2, h = kind === KOTA ? 4 + r() * 7 : 2.2; card(rect(w, h), pick(pal.bld), z, px, 0); const roof = new THREE.Shape(); roof.moveTo(-w / 2 - 0.3, 0); roof.lineTo(w / 2 + 0.3, 0); roof.lineTo(0, w * 0.45); card(roof, pal.roof, z + 0.07, px, h); for (let a = 0; a < Math.floor(h / 1.6); a++) card(rect(0.6, 0.7), night ? '#ffd98a' : '#3a4a5a', z + 0.08, px, 0.8 + a * 1.6); }
        else { card(rect(0.3, 2.6), pal.trunk, z, px, 0); const cr = new THREE.Shape(); cr.absarc(0, 0, kind === PANTAI ? 1.1 : 1.5, 0, Math.PI * 2); card(cr, pal.leaf, z + 0.07, px, kind === PANTAI ? 3 : 2.8); }
      }
      if (kind === DALAM) { card(rect(40, 9), pal.wall, Z + 0.5, 0, 0); card(rect(5, 3.5), night ? '#1c2a4a' : '#a8d8f0', Z + 0.58, -3, 3); card(rect(2.2, 4.2), pal.trunk, Z + 0.58, 5, 0); for (let i = 0; i < 9; i++) card(rect(0.25, 9), '#e6d2b0', Z + 0.56, -18 + i * 4.5, 0); }
      // scalloped grass strip in front of the back layers, and the paper floor
      if (kind !== DALAM) { const gr = new THREE.Shape(); gr.moveTo(-45, 0); for (let i = 0; i <= 60; i++) gr.lineTo(-45 + i * 1.5, i % 2 ? 0.9 : 0.4); gr.lineTo(45, 0); card(gr, kind === PANTAI ? pal.sand : '#6a9a4a', Z + 1, 0, -0.1); }
      add(new THREE.CircleGeometry(170, 32), kind === PANTAI ? pal.sand : kind === DALAM ? pal.floor : pal.ground, [0, -0.005, 0], [-Math.PI / 2, 0, 0], null, root, { roughness: 1 }).castShadow = false;
      if (id === 'lampion') for (let i = 0; i < 7; i++) { const l = add(new THREE.SphereGeometry(0.35, 14, 10), mat('#d8301c', { emissive: '#ff6a2a', emissiveIntensity: night ? 1.4 : 0.5 }), [-9 + i * 3, 3.6 + (i % 2) * 0.4, Z + 2], [0, 0, 0], [1, 1.2, 1], th); l.castShadow = false; l.userData.keepMat = true; }
    }

    styleGroup(root, id, parts);
    root.traverse(o => { if (o.isMesh && (o.userData.lineArt || o.userData.ink)) o.castShadow = false; });
    root.userData = { skyCol, fog: k.shade === 'holo' ? '#03070d' : skyCol.getStyle(), bob, facing, C, R, wy };
    root.visible = false; scene.add(root);
    return root;
  }

  function enable(id) {
    if (id === activeId) return; disable();
    let g = built.get(id); if (!g) { g = build(id); built.set(id, g); }
    saved = { bg: scene.background, fog: scene.fog ? { c: scene.fog.color.clone(), n: scene.fog.near, f: scene.fog.far } : null, vis: worldObjs.map(o => o.visible) };
    worldObjs.forEach(o => { o.visible = false; });
    scene.background = g.userData.skyCol.clone();
    // aerial perspective: things further away fade into the sky colour, so the place reads in layers (near, middle, far)
    // instead of one flat backdrop; paper and line styles keep their clean page
    if (scene.fog) { const fam = familyOf(id), flatPage = fam === 'garis' || fam === 'kertas' || fam === 'wayang'; scene.fog.color.set(g.userData.fog); scene.fog.near = flatPage ? 40 : g.userData.R + 6; scene.fog.far = flatPage ? 220 : fam === 'liat' ? 70 : g.userData.R + 85; }
    g.visible = true; active = g; activeId = id;
    if (g.userData.wy) { saved.suns = []; scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) { saved.suns.push(o); o.castShadow = false; } }); }
  }
  function disable() {
    if (!active) return; active.visible = false; (saved.suns || []).forEach(o => { o.castShadow = true; });
    worldObjs.forEach((o, i) => { o.visible = saved.vis[i]; });
    scene.background = saved.bg; if (scene.fog && saved.fog) { scene.fog.color.copy(saved.fog.c); scene.fog.near = saved.fog.n; scene.fog.far = saved.fog.f; }
    active = null; activeId = ''; saved = null;
  }
  // per frame: backdrops face the camera, cartoon lands bounce
  const fwd = new THREE.Vector3();
  function frame(t, camera, dur = 0) {
    if (!active) return; const U = active.userData; const camPos = camera.position;
    camera.getWorldDirection(fwd); fwd.y = 0; if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1); fwd.normalize();
    const along = Math.max(2, (U.C.x - camPos.x) * fwd.x + (U.C.z - camPos.z) * fwd.z);   // the plane of the action, seen from the camera
    for (const f of U.facing) { const a = Math.atan2(-fwd.x, -fwd.z); f.g.rotation.y = a; f.g.position.set(camPos.x + fwd.x * (along + f.d) - active.position.x, 0, camPos.z + fwd.z * (along + f.d) - active.position.z); }
    if (U.wy) wayangFrame(U.wy, t, camera, fwd, along, dur);
    if (familyOf(activeId) === 'karet') U.bob.forEach((o, i) => { const b = Math.abs(Math.sin(t * 4 + i * 0.7)); o.scale.y = 0.92 + b * 0.12; o.scale.x = o.scale.z = 1.04 - b * 0.06; });
  }
  // wayang: the flame flickers and sways (so do the shadows), the gunungan opens and closes the scene
  const right = new THREE.Vector3(), d3 = new THREE.Vector3();
  function wayangFrame(W, t, camera, fwd, along, dur) {
    const cp = camera.position, o = active.position;
    const f = 1 + 0.1 * noise1(t * 5.5, 3) + 0.05 * noise1(t * 15, 4);
    right.set(-fwd.z, 0, fwd.x);
    const L = Math.max(1.2, along * 0.3);
    W.spot.position.set(cp.x + fwd.x * L + right.x * 0.35 - o.x + noise1(t * 1.4, 5) * 0.03, 0.45 + noise1(t * 1.1, 6) * 0.025, cp.z + fwd.z * L + right.z * 0.35 - o.z + noise1(t * 1.7, 7) * 0.03);
    W.spot.target.position.set(0, 0.8, 0);
    W.spot.intensity = W.base * f; W.pl.intensity = 30 * f; W.cloth.material.color.setScalar(0.86 + 0.14 * f);
    // gunungan
    let off = null;
    if (t < 1.25) { const u = ease((t - 0.3) / 0.9); off = { x: u * 1.3, r: -u * 0.8, q: 1 - u }; }
    else if (dur >= 4 && t > dur - 0.95) { const v = ease((t - (dur - 0.95)) / 0.75); off = { x: -(1 - v) * 1.3, r: (1 - v) * 0.8, q: v }; }
    const K = W.kayon; K.visible = !!off; if (!off) return;
    camera.getWorldDirection(d3); const dist = Math.max(1.1, along * 0.55), h = 2 * dist * Math.tan(camera.fov * Math.PI / 360) * 0.94;
    K.position.copy(cp).addScaledVector(d3, dist).sub(o); K.quaternion.copy(camera.quaternion); K.scale.setScalar(h);
    K.translateY(-h * 0.5); K.translateX(off.x * h * 0.62);
    K.rotateZ(off.r + off.q * Math.sin(t * 9) * 0.05);   // the dalang's hand quivers the kayon while it stands
  }

  // a stool in the style's own shapes under anyone who sits (the 3D cartoon chairs are hidden with the set)
  const seats = new Map();
  function seat(id, ch, w) {
    let s = seats.get(id);
    if (!active) { if (s) s.visible = false; return; }
    if (!s || s.userData.forId !== activeId) {
      if (s) { s.parent?.remove(s); }
      const fam = familyOf(activeId), S = SHAPES[fam] || SHAPES.dflt, pal = PAL[fam] || PAL.dongeng;
      s = new THREE.Group(); const m = new THREE.Mesh(fam === 'wayang' ? new THREE.BoxGeometry(0.4, 0.44, 0.4) : S.box(0.42, 0.44, 0.42), M(pal.trunk || '#7a5236', { roughness: 0.8 })); m.position.y = 0.22; m.castShadow = m.receiveShadow = true; s.add(m);
      styleGroup(s, activeId); s.userData.forId = activeId; scene.add(s); seats.set(id, s);
    }
    s.visible = w > 0.3; if (!s.visible) return;
    s.position.copy(ch.root.position); s.rotation.y = ch.root.rotation.y; s.translateZ(-0.12);
  }
  function dispose() { disable(); for (const g of built.values()) scene.remove(g); for (const s of seats.values()) scene.remove(s); }
  return { enable, disable, frame, seat, dispose, get id() { return activeId; } };
}

// which styles draw their own place (all but Asli and the realistic family)
export const ownLatar = (id) => { const f = familyOf(id); return !!f && f !== 'manusia'; };

// a carved, painted gunungan (kayon): mountain-leaf outline, tree of life, gate, flames, punched holes
function kayonTex(id) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 412; const x = c.getContext('2d');
  const out = () => { x.beginPath(); x.moveTo(30, 404); x.bezierCurveTo(-8, 300, 20, 180, 72, 120); x.bezierCurveTo(100, 84, 118, 40, 128, 6); x.bezierCurveTo(138, 40, 156, 84, 184, 120); x.bezierCurveTo(236, 180, 264, 300, 226, 404); x.closePath(); };
  const red = id === 'gunting-merah' ? '#c8281c' : '#8a1c10', gold = '#e2a83a', dark = '#3a1208';
  out(); const g = x.createLinearGradient(0, 0, 0, 412); g.addColorStop(0, '#d8622a'); g.addColorStop(0.5, red); g.addColorStop(1, dark); x.fillStyle = g; x.fill();
  x.lineWidth = 7; x.strokeStyle = gold; out(); x.stroke(); x.lineWidth = 2; x.strokeStyle = dark; out(); x.stroke();
  // tree of life: trunk and curling branches
  x.strokeStyle = gold; x.lineCap = 'round';
  x.lineWidth = 7; x.beginPath(); x.moveTo(128, 300); x.lineTo(128, 40); x.stroke();
  for (let i = 0; i < 7; i++) { const y = 270 - i * 33, w = 70 - i * 7; x.lineWidth = 4 - i * 0.3; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(128, y); x.quadraticCurveTo(128 + sd * w * 0.7, y - 30, 128 + sd * w, y - 8); x.stroke(); x.beginPath(); x.arc(128 + sd * w, y - 2, 6, 0, 7); x.stroke(); } }
  // gate with a roof, two guardians' clubs, flames at its sides
  x.fillStyle = '#5a2a10'; x.fillRect(92, 322, 72, 82); x.fillStyle = gold; x.fillRect(96, 326, 30, 76); x.fillRect(130, 326, 30, 76);
  x.fillStyle = dark; x.beginPath(); x.moveTo(80, 326); x.lineTo(128, 290); x.lineTo(176, 326); x.fill(); x.strokeStyle = gold; x.lineWidth = 3; x.stroke();
  x.fillStyle = '#2a0c04'; x.fillRect(111, 350, 4, 50); x.fillRect(141, 350, 4, 50);
  x.fillStyle = '#f0b040'; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(128 + sd * 52, 404); x.quadraticCurveTo(128 + sd * 80, 360, 128 + sd * 60, 330); x.quadraticCurveTo(128 + sd * 70, 370, 128 + sd * 42, 404); x.fill(); }
  // tatahan: rows of punched holes that the lamp shines through
  x.save(); out(); x.clip(); x.globalCompositeOperation = 'destination-out';
  for (let y = 30; y < 290; y += 11) for (let xx = 20 + (y % 22 ? 5 : 0); xx < 240; xx += 11) { if (Math.abs(xx - 128) < 9) continue; x.beginPath(); x.arc(xx, y, 2, 0, 7); x.fill(); }
  x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
