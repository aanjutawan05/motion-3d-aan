// tokoh-gaya.js — the characters of every style except "Asli (3D kartun)" are built by that style's own skill.
// The gallery characters (Raka, Naldo, Jefri, ...) are only for Asli. In any other style the story's roles keep
// their identity (name, body, clothes colours, hair colour) but are rebuilt from scratch as that style's own kind
// of figure: a real adult human, a stick figure, a pictogram, a voxel toy, a low-poly figure, a wayang puppet,
// a paper doll, an anime figure, a rubber-hose cartoon, an artist's mannequin, a clay figure or a storybook child.
// The bodies hang on the same rig (pelvis, chest, neck, head, arms, legs), so every motion, gesture and
// face animation (blinks, look, brows, smile, talking mouth) keeps working.
import { THREE, RoundedBoxGeometry, M, group } from './core.js';
import { GAYA } from './gaya.js';

// ---- which family each style draws ----
const BY_CAT = {
  'Berita & Dokumenter': 'manusia', 'Lukisan': 'dongeng', 'Sketsa & Papan': 'garis', 'Tradisi & Kerajinan': 'kertas',
  'Cetak': 'kertas', 'Poster & Grafis': 'kertas', 'Garis & Diagram': 'ikon', 'Kartun': 'anime', 'Game': 'voxel',
  'Film Lama': 'manusia', 'Layar & Teknologi': 'maneken', 'Cahaya & Neon': 'maneken', 'Miniatur 3D': 'liat',
  'Alat & Bukti': 'manusia', 'Horor POV 3D': 'manusia', 'Malam Lentera (cel)': 'manusia', 'Data & Peta': 'ikon',
};
const BY_ID = {
  'sketsa-kota': 'manusia', 'cat-minyak': 'liat',
  'catatan-gambar': 'dongeng', 'spidol': 'dongeng', 'sketsa-digital': 'anime',
  tinta: 'garis', wayang: 'wayang', 'gunting-merah': 'wayang', lampion: 'kertas',
  'kaca-patri': 'lowpoly', 'naskah-emas': 'dongeng', raster: 'manusia', 'cukil-kayu': 'lowpoly', gravir: 'manusia', 'gores-putih': 'garis',
  pop: 'anime', 'judul-jadul': 'karet', 'deco-emas': 'maneken',
  'kilat-kontras': 'manusia', 'siluet-senja': 'wayang', 'cetak-biru': 'maneken', 'gambar-teknik': 'maneken', 'garis-hp': 'garis', mekanik: 'lowpoly', 'pena-biru': 'garis',
  'kartun-klasik': 'karet', 'kartun-vintage': 'karet',
  'piksel-halus': 'lowpoly', 'acara-tv': 'karet',
  'presentasi-gelap': 'manusia', 'layar-bersih': 'ikon', 'fokus-tengah': 'liat', 'kotak-hijau': 'voxel', 'monitor-hijau': 'voxel',
  'titik-hp': 'manusia', neon: 'garis',
  balok: 'voxel', 'kertas-timbul': 'kertas', lowpoly: 'lowpoly', 'studio-bening': 'manusia', pastel: 'anime', 'buku-bergambar': 'dongeng',
  satelit: 'ikon', 'pindai-laser': 'maneken', 'sinar-x': 'maneken', 'kamera-panas': 'maneken',
  maket: 'maneken', simulasi: 'liat',
};
const CAT_OF = Object.fromEntries(GAYA.map(([id, , kat]) => [id, kat]));
export function familyOf(id) { if (!id || id === 'asli') return null; return BY_ID[id] || BY_CAT[CAT_OF[id]] || 'manusia'; }
export const FAMILY_TXT = {
  manusia: 'manusia sungguhan (proporsi dewasa, wajah realistis)', garis: 'orang lidi (garis tangan)', ikon: 'orang ikon/piktogram tanpa wajah',
  voxel: 'tokoh balok voxel', lowpoly: 'tokoh low-poly bersudut', wayang: 'boneka wayang pipih bertangkai', kertas: 'boneka kertas berpaku sendi',
  anime: 'tokoh anime (mata besar, rambut runcing)', karet: 'kartun karet klasik (tangan selang, sarung tangan)', maneken: 'maneken kayu tanpa wajah',
  liat: 'tokoh tanah liat (mata melotot, gempal)', dongeng: 'anak buku cerita (kepala bulat, badan kerucut)',
};

export const LATAR_TXT = {
  voxel: 'dunia balok voxel', lowpoly: 'daratan low-poly bersudut', garis: 'gambar garis di atas kertas', ikon: 'diagram datar berpetak',
  wayang: 'kelir wayang dengan lampu blencong', kertas: 'panggung kertas berlapis (pop-up)', anime: 'jalan anime dengan tiang listrik dan awan besar',
  karet: 'negeri kartun karet yang ikut bergoyang', maneken: 'maket arsitek putih di studio', liat: 'diorama tanah liat di atas meja', dongeng: 'negeri buku cerita',
};

// ---- helpers ----
const LONG = new Set(['long', 'ponytail', 'bob', 'wavy', 'halfbun', 'twinbun', 'curly']);
function info(spec) {
  const top = spec.top || {}, bot = spec.bottom || {}, hs = spec.hair || {};
  const fem = spec.body === 'female', st = hs.style || (fem ? 'long' : 'short');
  return {
    fem, top, bot, st, hijab: st === 'hijab', bald: st === 'buzz', long: LONG.has(st) && st !== 'curly' || (st === 'curly' && fem),
    skirt: bot.type === 'skirt' || top.type === 'dress' || top.type === 'gown', shorts: bot.type === 'shorts',
    sleeves: ['hoodie', 'jacket', 'cardigan', 'shirt', 'coat', 'varsity', 'crop'].includes(top.type),
    cTop: top.color || '#7a8aa0', cTop2: top.color2 || top.color || '#9aa', cBot: bot.color || '#3a3a44', cHair: hs.color || '#1b1410',
    cSkin: spec.skin || '#d9a27a', cShoe: (spec.shoes || {}).color || '#2a2420', cEye: spec.eyes || '#3a2414',
  };
}
function kit(ch) {
  const mats = new Map();
  const C = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, M(c, Object.assign({ roughness: 0.75 }, o))); return mats.get(k); };
  const A = (geo, mat, parent, p, r, s) => ch.add(geo, mat, parent, p || [0, 0, 0], r || [0, 0, 0], s || [1, 1, 1]);
  const L = (geo, parent, p, r, s) => { const m = A(geo, LINE, parent, p, r, s); m.userData.lineArt = true; m.castShadow = false; return m; };
  const G = (parent, p) => { const g = group(parent, p || [0, 0, 0]); ch.parts.push(g); return g; };
  return { C, A, L, G };
}
const LINE = new THREE.MeshBasicMaterial({ color: '#151515' });   // replaced by the style's line colour in applyLook
// a limb segment hanging down from its joint, length len
const seg = (r, len, rs = 8) => new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 4, rs);
const cyl = (r1, r2, len, rs = 10) => new THREE.CylinderGeometry(r1, r2, len, rs);
const UA = 0.28, FA = 0.26, L1 = 0.44, L2 = 0.44;

// face: eyes inside a scaled inner group so blink (e.scale) and gaze (ir.position) keep working at any eye size
function face(ch, k, o) {
  const h = ch.head, eyes = [];
  for (const sx of [-1, 1]) {
    const e = k.G(h, [sx * o.ex, o.ey, o.ez]); const inner = k.G(e); inner.scale.setScalar(o.es || 1);
    const ir = k.G(inner, [0, 0, 0.016]);
    if (o.eye) o.eye(inner, ir, sx);
    const bA = k.G(h, [0, (o.by ?? o.ey + 0.068) - 0.054, 0]);
    const brow = o.brow ? o.brow(bA, sx) : k.G(bA); brow.position.x = sx * (o.bx ?? o.ex); brow.position.z = o.bz ?? o.ez + 0.02;
    eyes.push({ sx, e, ir, brow });
  }
  ch.eyes = eyes;
  const mA = k.G(h, [0, (o.my ?? -0.083) + 0.083, o.mz ?? 0]);
  ch.smileM = o.smile ? o.smile(mA) : k.G(mA);
  ch.mouthOpen = k.G(mA, [0, -0.085, o.mz ? 0 : 0.138]); if (o.open) o.open(ch.mouthOpen); ch.mouthOpen.scale.y = 0;
  if (o.blush) ch.blush = [-1, 1].map(sx => k.A(new THREE.CircleGeometry(o.blush.r, 16), ch.blushMat, h, [sx * o.blush.x, o.blush.y, o.blush.z], [0, sx * 0.5, 0], [1.3, 0.8, 1]));
}
const smileTorus = (k, mat, r, t) => (mA) => k.A(new THREE.TorusGeometry(r, t, 6, 18, Math.PI), mat, mA, [0, -0.083, 0], [0, 0, Math.PI], [1, 0.5, 1]);
const openMouth = (k, r, z = 0) => (g) => k.A(new THREE.SphereGeometry(r, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), k.C('#3b0f12'), g, [0, 0, z], [0, 0, 0], [1.1, 1.3, 0.5]);

// ================= the families =================
const FAM = {};

// real adult human: small head, almond eyes, nose, lips, ears, tapered torso
FAM.manusia = (ch, k, I) => {
  const skin = k.C(I.cSkin, { roughness: 0.6 }); ch.mats.skin = skin;
  const top = k.C(I.cTop, { roughness: 0.85 }), bot = k.C(I.cBot, { roughness: 0.9 }), hair = k.C(I.cHair, { roughness: 0.5 });
  const h = ch.head; h.position.y = 0.15;
  k.A(new THREE.SphereGeometry(0.105, 28, 20), skin, h, [0, 0.005, 0], [0, 0, 0], [0.86, 1.12, 1]);
  k.A(new THREE.SphereGeometry(0.08, 20, 14), skin, h, [0, -0.052, 0.02], [0, 0, 0], [I.fem ? 0.9 : 1.02, 0.8, 1]);
  k.A(new THREE.CapsuleGeometry(0.012, 0.03, 4, 8), skin, h, [0, -0.012, 0.096], [-0.35, 0, 0]);
  for (const sx of [-1, 1]) k.A(new THREE.SphereGeometry(0.022, 10, 8), skin, h, [sx * 0.09, -0.005, -0.005], [0, 0, 0], [0.45, 1, 0.75]);
  k.A(cyl(I.fem ? 0.04 : 0.047, 0.052, 0.16, 12), skin, ch.neck, [0, 0.04, 0]);
  const eyeW = k.C('#f2eee8', { roughness: 0.3 }), iris = k.C(I.cEye, { roughness: 0.3 }), lid = k.C(I.cSkin, { roughness: 0.6 });
  face(ch, k, { ex: 0.036, ey: 0.014, ez: 0.088, es: 0.42, by: 0.044, bz: 0.1, my: -0.05, mz: 0.097,
    eye: (e, ir, sx) => { k.A(new THREE.SphereGeometry(0.037, 16, 12), eyeW, e, [0, 0, 0], [0, 0, 0], [1.35, 0.8, 0.55]); k.A(new THREE.SphereGeometry(0.026, 14, 10), iris, ir, [0, 0, -0.004], [0, 0, 0], [1, 1, 0.45]); k.A(new THREE.SphereGeometry(0.012, 8, 6), k.C('#0a0706'), ir, [0, 0, 0.002], [0, 0, 0], [1, 1, 0.45]); k.A(new THREE.SphereGeometry(0.04, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.38), lid, e, [0, 0.004, 0], [0.25, 0, 0], [1.4, 1, 0.66]); },
    brow: (bA, sx) => k.A(new RoundedBoxGeometry(0.03, 0.006, 0.008, 2, 0.003), hair, bA, [0, 0.054, 0], [0, 0, 0]),
    smile: (mA) => k.A(new THREE.TorusGeometry(0.017, 0.004, 6, 16, Math.PI), k.C(I.fem ? '#a8474c' : '#8a4a44'), mA, [0, -0.083, 0], [0, 0, Math.PI], [1, 0.5, 1]),
    open: openMouth(k, 0.015) });
  // hair
  if (I.hijab) { k.A(new THREE.SphereGeometry(0.122, 22, 16), hair, h, [0, 0.012, -0.012], [0, 0, 0], [0.92, 1.13, 1.04]); k.A(cyl(0.09, 0.16, 0.2, 18), hair, h, [0, -0.13, -0.01]); }
  else if (!I.bald) {
    k.A(new THREE.SphereGeometry(0.112, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, h, [0, 0.012, -0.012], [-0.32, 0, 0], [0.93, I.long ? 1.12 : 1.02, 1.04]);
    if (I.long) k.A(new THREE.CapsuleGeometry(0.085, 0.16, 6, 14), hair, h, [0, -0.07, -0.05], [0, 0, 0], [1.05, 1, 0.55]);
  } else k.A(new THREE.SphereGeometry(0.108, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), k.C(I.cHair, { roughness: 0.9 }), h, [0, 0.012, -0.006], [-0.2, 0, 0], [0.9, 1, 1.02]);
  // torso: chest wider than waist
  ch.torso = k.A(new THREE.CapsuleGeometry(0.12, 0.14, 6, 18), top, ch.chest, [0, 0.19, 0]); ch.torsoBase = I.fem ? [1.12, 1, 0.68] : [1.38, 1, 0.66]; ch.torso.scale.set(...ch.torsoBase);
  k.A(new THREE.CapsuleGeometry(0.11, 0.08, 6, 16), top, ch.chest, [0, 0.02, 0], [0, 0, 0], [I.fem ? 0.95 : 1.1, 1, 0.7]);
  k.A(new THREE.CapsuleGeometry(0.13, 0.04, 6, 16), I.skirt && I.top.type !== 'gown' && I.bot.type !== 'skirt' ? top : bot, ch.pelvis, [0, 0, 0], [0, 0, 0], [I.fem ? 1.2 : 1.1, 1, 0.75]);
  if (I.skirt) k.A(cyl(0.15, I.top.type === 'gown' ? 0.36 : 0.25, I.top.type === 'gown' ? 0.86 : 0.42, 20), I.top.type === 'dress' || I.top.type === 'gown' ? top : bot, ch.pelvis, [0, I.top.type === 'gown' ? -0.42 : -0.2, 0], [0, 0, 0], [1, 1, 0.8]);
  ch.arms.forEach(a => {
    a.sh.position.x = a.sx * (I.fem ? 0.165 : 0.195);
    k.A(new THREE.SphereGeometry(I.fem ? 0.05 : 0.058, 12, 10), top, a.sh, [0, -0.01, 0]);
    k.A(seg(I.fem ? 0.04 : 0.048, UA), top, a.up, [0, -UA / 2, 0]);
    k.A(seg(I.fem ? 0.034 : 0.04, FA), I.sleeves ? top : skin, a.lo, [0, -FA / 2, 0]);
    k.A(new THREE.SphereGeometry(0.038, 12, 10), skin, a.hand, [0, -0.04, 0.005], [0, 0, 0], [0.7, 1.25, 0.45]);
    k.A(new THREE.CapsuleGeometry(0.011, 0.03, 4, 6), skin, a.hand, [a.sx * -0.022, -0.03, 0.02], [0.5, 0, a.sx * 0.5]);
  });
  ch.legs.forEach(l => {
    l.hip.position.x = l.sx * (I.fem ? 0.08 : 0.088);
    const legBare = I.skirt || I.shorts;
    k.A(seg(I.fem ? 0.068 : 0.074, L1), I.skirt ? skin : bot, l.th, [0, -L1 / 2, 0]);
    k.A(seg(I.fem ? 0.05 : 0.056, L2), legBare ? skin : bot, l.sn, [0, -L2 / 2, 0]);
    k.A(new RoundedBoxGeometry(0.085, 0.06, 0.24, 2, 0.025), k.C(I.cShoe, { roughness: 0.5 }), l.ft, [0, -0.04, 0.05]);
  });
  return { head: 1, eye: 1, h: 1.04 };
};

// stick figure: everything is a drawn line, the head an empty circle
FAM.garis = (ch, k, I) => {
  const paper = k.C('#ffffff'); const h = ch.head; h.position.y = 0.2;
  k.A(new THREE.CylinderGeometry(0.13, 0.13, 0.01, 32), paper, h, [0, 0, 0], [Math.PI / 2, 0, 0]);
  k.L(new THREE.TorusGeometry(0.13, 0.011, 6, 40), h, [0, 0, 0.006]);
  face(ch, k, { ex: 0.045, ey: 0.015, ez: 0.008, es: 1, by: 0.075, bz: 0.012, my: -0.05, mz: 0.012,
    eye: (e, ir) => { k.L(new THREE.SphereGeometry(0.013, 10, 8), ir, [0, 0, -0.012], [0, 0, 0], [1, 1.2, 0.5]); },
    brow: (bA) => k.L(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 5), bA, [0, 0.054, 0], [0, 0, Math.PI / 2]),
    smile: (mA) => { const m = k.L(new THREE.TorusGeometry(0.035, 0.005, 5, 16, Math.PI), mA, [0, -0.083, 0], [0, 0, Math.PI], [1, 0.5, 1]); return m; },
    open: (g) => k.L(new THREE.TorusGeometry(0.018, 0.004, 5, 16), g, [0, 0, 0], [0, 0, 0], [1, 1.2, 1]) });
  // hair as a few drawn strokes
  if (I.hijab) k.L(new THREE.TorusGeometry(0.15, 0.009, 5, 30, Math.PI * 1.25), h, [0, -0.01, 0.006], [0, 0, -Math.PI * 0.125]);
  else if (!I.bald) {
    for (let i = 0; i < 5; i++) { const a = 0.75 + i * 0.4; k.L(new THREE.CylinderGeometry(0.005, 0.005, 0.06, 4), h, [Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.006], [0, 0, a - Math.PI / 2]); }
    if (I.long) for (const sx of [-1, 1]) k.L(new THREE.CylinderGeometry(0.005, 0.005, 0.22, 4), h, [sx * 0.135, -0.1, 0.006], [0, 0, sx * 0.08]);
  }
  ch.torso = k.L(new THREE.CylinderGeometry(0.011, 0.011, 0.56, 6), ch.chest, [0, 0.17, 0]); ch.torsoBase = [1, 1, 1];
  if (I.skirt) k.L(new THREE.ConeGeometry(0.16, 0.3, 3, 1, true), ch.pelvis, [0, -0.08, 0], [0, Math.PI / 2, 0]);
  ch.arms.forEach(a => {
    a.sh.position.x = a.sx * 0.02; a.sh.position.y = 0.3;
    k.L(new THREE.CylinderGeometry(0.01, 0.01, UA, 5), a.up, [0, -UA / 2, 0]); k.L(new THREE.CylinderGeometry(0.01, 0.01, FA, 5), a.lo, [0, -FA / 2, 0]);
    k.L(new THREE.SphereGeometry(0.014, 8, 6), a.lo); k.L(new THREE.SphereGeometry(0.02, 8, 6), a.hand, [0, -0.01, 0]);
  });
  ch.legs.forEach(l => {
    l.hip.position.x = l.sx * 0.012;
    k.L(new THREE.CylinderGeometry(0.011, 0.011, L1, 5), l.th, [0, -L1 / 2, 0]); k.L(new THREE.CylinderGeometry(0.011, 0.011, L2, 5), l.sn, [0, -L2 / 2, 0]);
    k.L(new THREE.SphereGeometry(0.014, 8, 6), l.sn); k.L(new THREE.CylinderGeometry(0.011, 0.011, 0.1, 5), l.ft, [0, -0.055, 0.04], [Math.PI / 2, 0, 0]);
  });
  return { head: 1, eye: 1, h: 0.98 };
};

// pictogram: one colour, floating round head, no face, rounded limbs
FAM.ikon = (ch, k, I) => {
  const c = k.C(I.cTop, { roughness: 0.6 }); ch.mats.skin = null; const h = ch.head; h.position.y = 0.21;
  k.A(new THREE.SphereGeometry(0.125, 28, 20), c, h, [0, 0, 0]);
  face(ch, k, { ex: 0.05, ey: 0, ez: 0.1 });
  if (I.fem) k.A(cyl(0.12, 0.27, 0.55, 24), c, ch.chest, [0, 0.03, 0], [0, 0, 0], [1, 1, 0.6]);
  ch.torso = k.A(new RoundedBoxGeometry(0.34, 0.4, 0.17, 3, 0.07), c, ch.chest, [0, 0.13, 0]); ch.torsoBase = [I.fem ? 0.85 : 1, 1, 1]; ch.torso.scale.set(...ch.torsoBase);
  k.A(new RoundedBoxGeometry(0.28, 0.16, 0.16, 3, 0.06), c, ch.pelvis, [0, 0.0, 0]);
  ch.arms.forEach(a => { a.sh.position.x = a.sx * 0.215; k.A(new THREE.SphereGeometry(0.055, 12, 10), c, a.sh); k.A(seg(0.052, UA), c, a.up, [0, -UA / 2, 0]); k.A(seg(0.048, FA + 0.05), c, a.lo, [0, -FA / 2 - 0.02, 0]); });
  ch.legs.forEach(l => { l.hip.position.x = l.sx * 0.075; k.A(seg(0.068, L1), c, l.th, [0, -L1 / 2, 0]); k.A(seg(0.064, L2 + 0.05), c, l.sn, [0, -L2 / 2 - 0.03, 0]); k.A(new RoundedBoxGeometry(0.12, 0.05, 0.17, 2, 0.022), c, l.ft, [0, -0.045, 0.03]); });
  return { head: 1, eye: 1, h: 1 };
};

// voxel toy: cube head, square eyes, box limbs, layered box hair
FAM.voxel = (ch, k, I) => {
  const skin = k.C(I.cSkin); ch.mats.skin = skin; const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const top = k.C(I.cTop), top2 = k.C(I.cTop2), bot = k.C(I.cBot), hair = k.C(I.cHair), shoe = k.C(I.cShoe);
  const h = ch.head; h.position.y = 0.2;
  k.A(B(0.3, 0.3, 0.3), skin, h, [0, 0, 0]);
  face(ch, k, { ex: 0.065, ey: 0.0, ez: 0.15, es: 1, by: 0.05, bz: 0.152, my: -0.075, mz: 0.152,
    eye: (e, ir) => { k.A(B(0.06, 0.045, 0.01), k.C('#ffffff'), e, [0, 0, 0]); k.A(B(0.03, 0.045, 0.012), k.C(I.cEye), ir, [0, 0, -0.012]); },
    brow: (bA) => k.A(B(0.06, 0.015, 0.01), hair, bA, [0, 0.054, 0]),
    smile: (mA) => k.A(B(0.07, 0.015, 0.01), k.C('#6a2a2a'), mA, [0, -0.083, 0]),
    open: (g) => k.A(B(0.06, 0.03, 0.01), k.C('#2a0a0a'), g, [0, 0, 0.002]) });
  if (I.hijab) { k.A(B(0.33, 0.33, 0.33), hair, h, [0, 0.03, -0.02]); k.A(B(0.25, 0.22, 0.02), skin, h, [0, -0.02, 0.155]); }
  else if (!I.bald) { k.A(B(0.32, 0.08, 0.32), hair, h, [0, 0.13, 0]); k.A(B(0.32, I.long ? 0.42 : 0.25, 0.06), hair, h, [0, I.long ? -0.06 : 0.03, -0.14]); for (const sx of [-1, 1]) k.A(B(0.03, I.long ? 0.34 : 0.12, 0.3), hair, h, [sx * 0.155, I.long ? -0.03 : 0.07, 0]); k.A(B(0.32, 0.05, 0.03), hair, h, [0, 0.105, 0.15]); }
  ch.torso = k.A(B(0.36, 0.42, 0.2), top, ch.chest, [0, 0.14, 0]); ch.torsoBase = [I.fem ? 0.88 : 1, 1, 1]; ch.torso.scale.set(...ch.torsoBase);
  k.A(B(0.34, 0.16, 0.19), I.skirt ? top : bot, ch.pelvis, [0, 0, 0]);
  if (I.skirt) k.A(B(0.36, 0.3, 0.22), I.top.type === 'dress' || I.top.type === 'gown' ? top : bot, ch.pelvis, [0, -0.18, 0]);
  ch.arms.forEach(a => { a.sh.position.x = a.sx * 0.235; k.A(B(0.11, UA + 0.06, 0.11), top2, a.up, [0, -UA / 2 + 0.03, 0]); k.A(B(0.1, FA, 0.1), I.sleeves ? top2 : skin, a.lo, [0, -FA / 2, 0]); k.A(B(0.1, 0.08, 0.1), skin, a.hand, [0, -0.03, 0]); });
  ch.legs.forEach(l => { l.hip.position.x = l.sx * 0.085; k.A(B(0.15, L1, 0.15), I.skirt ? skin : bot, l.th, [0, -L1 / 2, 0]); k.A(B(0.14, L2, 0.14), I.skirt || I.shorts ? skin : bot, l.sn, [0, -L2 / 2, 0]); k.A(B(0.15, 0.08, 0.22), shoe, l.ft, [0, -0.035, 0.03]); });
  return { head: 1, eye: 1, h: 0.96 };
};

// low-poly: faceted solids, few sides, triangle nose
FAM.lowpoly = (ch, k, I) => {
  const skin = k.C(I.cSkin); ch.mats.skin = skin; const top = k.C(I.cTop), bot = k.C(I.cBot), hair = k.C(I.cHair), shoe = k.C(I.cShoe);
  const h = ch.head; h.position.y = 0.17;
  k.A(new THREE.IcosahedronGeometry(0.135, 0), skin, h, [0, 0, 0], [0, 0, 0], [0.95, 1.12, 1]);
  k.A(new THREE.TetrahedronGeometry(0.03, 0), skin, h, [0, -0.02, 0.125], [0.6, 0.78, 0]);
  face(ch, k, { ex: 0.05, ey: 0.01, ez: 0.105, es: 0.7, by: 0.06, bz: 0.125, my: -0.07, mz: 0.112,
    eye: (e, ir) => { k.A(new THREE.OctahedronGeometry(0.03, 0), k.C('#f4f0e8'), e, [0, 0, 0], [0, 0, 0], [1.2, 0.8, 0.4]); k.A(new THREE.OctahedronGeometry(0.018, 0), k.C('#14100c'), ir, [0, 0, -0.006], [0, 0, 0], [1, 1, 0.4]); },
    brow: (bA) => k.A(new THREE.BoxGeometry(0.05, 0.012, 0.012), hair, bA, [0, 0.054, 0]),
    smile: (mA) => k.A(new THREE.TorusGeometry(0.025, 0.006, 3, 5, Math.PI), k.C('#6a2a2a'), mA, [0, -0.083, 0], [0, 0, Math.PI], [1, 0.5, 1]),
    open: openMouth(k, 0.02) });
  if (I.hijab) k.A(new THREE.DodecahedronGeometry(0.16, 0), hair, h, [0, 0.0, -0.03], [0, 0, 0], [0.95, 1.15, 1]);
  else if (!I.bald) { k.A(new THREE.IcosahedronGeometry(0.145, 0), hair, h, [0, 0.06, -0.035], [0.3, 0, 0], [1, 0.8, 1.02]); if (I.long) k.A(new THREE.ConeGeometry(0.13, 0.3, 5), hair, h, [0, -0.08, -0.07], [Math.PI, 0, 0], [1, 1, 0.6]); }
  k.A(cyl(0.045, 0.05, 0.14, 5), skin, ch.neck, [0, 0.04, 0]);
  ch.torso = k.A(cyl(0.19, 0.14, 0.44, 5), top, ch.chest, [0, 0.15, 0]); ch.torsoBase = [I.fem ? 0.88 : 1, 1, 0.68]; ch.torso.scale.set(...ch.torsoBase);
  k.A(cyl(0.14, 0.15, 0.18, 5), bot, ch.pelvis, [0, -0.01, 0], [0, 0, 0], [I.fem ? 1.05 : 1, 1, 0.75]);
  if (I.skirt) k.A(cyl(0.15, 0.27, 0.42, 6), I.top.type === 'dress' || I.top.type === 'gown' ? top : bot, ch.pelvis, [0, -0.2, 0], [0, 0, 0], [1, 1, 0.8]);
  ch.arms.forEach(a => { a.sh.position.x = a.sx * 0.2; k.A(cyl(0.055, 0.045, UA, 5), top, a.up, [0, -UA / 2, 0]); k.A(cyl(0.045, 0.035, FA, 5), I.sleeves ? top : skin, a.lo, [0, -FA / 2, 0]); k.A(new THREE.OctahedronGeometry(0.045, 0), skin, a.hand, [0, -0.04, 0], [0, 0, 0], [0.8, 1.1, 0.6]); });
  ch.legs.forEach(l => { l.hip.position.x = l.sx * 0.085; k.A(cyl(0.085, 0.065, L1, 5), I.skirt ? skin : bot, l.th, [0, -L1 / 2, 0]); k.A(cyl(0.065, 0.05, L2, 5), I.skirt || I.shorts ? skin : bot, l.sn, [0, -L2 / 2, 0]); k.A(new THREE.BoxGeometry(0.1, 0.07, 0.22), shoe, l.ft, [0, -0.035, 0.04]); });
  return { head: 1, eye: 1, h: 1 };
};

// wayang puppet: tall slender, crown, slit eyes, long arms with control rods, flared kain, central gapit rod
FAM.wayang = (ch, k, I) => {
  const skin = k.C(I.cSkin); ch.mats.skin = skin; const top = k.C(I.cTop), bot = k.C(I.cBot), gold = k.C('#c9921e', { metalness: 0.5, roughness: 0.4 }), horn = k.C('#3a2410');
  const h = ch.head; h.position.y = 0.17;
  k.A(new THREE.SphereGeometry(0.1, 20, 14), skin, h, [0, 0, 0], [0, 0, 0], [0.78, 1.2, 0.9]);
  k.A(new THREE.ConeGeometry(0.025, 0.09, 8), skin, h, [0, -0.02, 0.09], [1.9, 0, 0]);
  k.A(new THREE.ConeGeometry(0.095, I.fem ? 0.16 : 0.24, 12), gold, h, [0, 0.17, -0.01]);
  k.A(new THREE.TorusGeometry(0.085, 0.012, 6, 20), gold, h, [0, 0.07, 0], [Math.PI / 2, 0, 0]);
  if (I.fem || I.long || I.hijab) k.A(new THREE.SphereGeometry(0.06, 12, 10), k.C(I.cHair), h, [0, 0.02, -0.1]);
  face(ch, k, { ex: 0.035, ey: 0.02, ez: 0.072, es: 0.55, by: 0.052, bz: 0.085, my: -0.06, mz: 0.06,
    eye: (e, ir) => { k.A(new THREE.SphereGeometry(0.04, 12, 8), k.C('#f4e8c8'), e, [0, 0, 0], [0, 0, 0.3], [1.5, 0.45, 0.5]); k.A(new THREE.SphereGeometry(0.018, 8, 6), k.C('#140c06'), ir, [0, 0, -0.004], [0, 0, 0], [1, 1, 0.4]); },
    brow: (bA, sx) => k.A(new THREE.BoxGeometry(0.035, 0.006, 0.006), horn, bA, [0, 0.054, 0], [0, 0, sx * 0.25]),
    smile: smileTorus(k, k.C('#6a1a10'), 0.02, 0.004), open: openMouth(k, 0.014) });
  ch.torso = k.A(cyl(0.12, 0.07, 0.42, 14), top, ch.chest, [0, 0.16, 0]); ch.torsoBase = [I.fem ? 0.85 : 1, 1, 0.6]; ch.torso.scale.set(...ch.torsoBase);
  k.A(new THREE.TorusGeometry(0.1, 0.018, 6, 20), gold, ch.chest, [0, 0.34, 0], [Math.PI / 2, 0, 0], [1, 0.6, 1]);
  k.A(new THREE.TorusGeometry(0.085, 0.015, 6, 18), gold, ch.chest, [0, -0.04, 0], [Math.PI / 2, 0, 0], [1, 0.6, 1]);
  k.A(cyl(0.1, 0.28, 0.72, 16), bot, ch.pelvis, [0, -0.34, 0], [0, 0, 0], [1, 1, 0.55]);
  for (let i = 0; i < 3; i++) k.A(new THREE.TorusGeometry(0.14 + i * 0.05, 0.008, 4, 24), gold, ch.pelvis, [0, -0.12 - i * 0.2, 0], [Math.PI / 2, 0, 0], [1, 0.55, 1]);
  k.A(cyl(0.008, 0.008, 1.9, 6), horn, ch.pelvis, [0, -0.15, -0.06]);   // gapit: the central rod
  ch.arms.forEach(a => {
    a.sh.position.x = a.sx * 0.15; k.A(new THREE.SphereGeometry(0.035, 10, 8), gold, a.sh);
    k.A(seg(0.025, UA + 0.04), skin, a.up, [0, -UA / 2, 0]); k.A(seg(0.022, FA + 0.04), skin, a.lo, [0, -FA / 2, 0]);
    k.A(new THREE.TorusGeometry(0.03, 0.007, 4, 12), gold, a.lo, [0, -0.02, 0], [Math.PI / 2, 0, 0]);
    k.A(new THREE.SphereGeometry(0.03, 8, 6), skin, a.hand, [0, -0.03, 0], [0, 0, 0], [0.6, 1.4, 0.5]);
    k.A(cyl(0.005, 0.005, 0.55, 5), horn, a.hand, [0, -0.3, 0]);   // tuding: the hand rods
  });
  ch.legs.forEach(l => { l.hip.position.x = l.sx * 0.06; k.A(seg(0.035, L1), skin, l.th, [0, -L1 / 2, 0]); k.A(seg(0.03, L2), skin, l.sn, [0, -L2 / 2, 0]); k.A(new THREE.ConeGeometry(0.04, 0.14, 6), skin, l.ft, [0, -0.04, 0.05], [Math.PI / 2, 0, 0], [1, 1, 0.5]); });
  return { head: 1, eye: 1, h: 1.08 };
};

// paper doll: flat discs and rectangles, split-pin brads at every joint
FAM.kertas = (ch, k, I) => {
  const skin = k.C(I.cSkin, { roughness: 1 }); ch.mats.skin = skin; const top = k.C(I.cTop, { roughness: 1 }), bot = k.C(I.cBot, { roughness: 1 }), hair = k.C(I.cHair, { roughness: 1 }), pin = k.C('#c9a24a', { metalness: 0.6, roughness: 0.4 });
  const T = 0.02, disc = (r) => new THREE.CylinderGeometry(r, r, T, 28), card = (w, hh) => new THREE.BoxGeometry(w, hh, T);
  const brad = (p, pos) => k.A(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 12), pin, p, pos || [0, 0, 0.02], [Math.PI / 2, 0, 0]);
  const h = ch.head; h.position.y = 0.19;
  if (!I.bald) k.A(disc(I.hijab ? 0.17 : 0.155), hair, h, [0, I.hijab ? -0.01 : 0.025, -0.012], [Math.PI / 2, 0, 0], I.long || I.hijab ? [1, 1, 1.5] : [1, 1, 1]);
  k.A(disc(0.135), skin, h, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 1.12]);
  if (!I.bald && !I.hijab) k.A(new RoundedBoxGeometry(0.24, 0.07, T, 2, 0.008), hair, h, [0, 0.105, 0.014]);
  face(ch, k, { ex: 0.045, ey: -0.005, ez: 0.012, es: 0.75, by: 0.05, bz: 0.024, my: -0.065, mz: 0.016,
    eye: (e, ir) => { k.A(new THREE.CylinderGeometry(0.026, 0.026, 0.004, 16), k.C('#ffffff', { roughness: 1 }), e, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 1.2]); k.A(new THREE.CylinderGeometry(0.016, 0.016, 0.004, 14), k.C('#151515', { roughness: 1 }), ir, [0, 0, -0.012], [Math.PI / 2, 0, 0]); },
    brow: (bA) => k.A(new THREE.BoxGeometry(0.04, 0.008, 0.004), hair, bA, [0, 0.054, 0]),
    smile: smileTorus(k, k.C('#a83a3a', { roughness: 1 }), 0.03, 0.006), open: openMouth(k, 0.02),
    blush: { r: 0.02, x: 0.07, y: -0.04, z: 0.016 } });
  if (I.skirt || I.fem) { ch.torso = k.A(new THREE.CylinderGeometry(0.11, 0.2, 0.46, 4), top, ch.chest, [0, 0.12, 0], [0, Math.PI / 4, 0]); ch.torsoBase = [1, 1, 0.09]; }
  else { ch.torso = k.A(card(0.32, 0.44), top, ch.chest, [0, 0.14, 0]); ch.torsoBase = [1, 1, 1]; }
  ch.torso.scale.set(...ch.torsoBase);
  k.A(card(0.28, 0.16), I.skirt && I.bot.type !== 'skirt' ? top : bot, ch.pelvis, [0, 0, -0.005]);
  if (I.skirt) k.A(new THREE.CylinderGeometry(0.15, 0.27, 0.38, 4), I.top.type === 'dress' || I.top.type === 'gown' ? top : bot, ch.pelvis, [0, -0.2, 0.004], [0, Math.PI / 4, 0], [1, 1, 0.09]);
  ch.arms.forEach(a => {
    a.sh.position.x = a.sx * 0.2; a.sh.position.z = 0.02;
    k.A(card(0.075, UA + 0.06), top, a.up, [0, -UA / 2, 0]); brad(a.up, [0, 0, 0.015]);
    k.A(card(0.065, FA + 0.04), I.sleeves ? top : skin, a.lo, [0, -FA / 2, 0.004]); brad(a.lo, [0, 0, 0.018]);
    k.A(disc(0.045), skin, a.hand, [0, -0.03, 0.006], [Math.PI / 2, 0, 0]);
  });
  ch.legs.forEach(l => {
    l.hip.position.x = l.sx * 0.075;
    k.A(card(0.1, L1 + 0.05), I.skirt ? skin : bot, l.th, [0, -L1 / 2, 0.002]); brad(l.th, [0, -0.02, 0.016]);
    k.A(card(0.085, L2 + 0.04), I.skirt || I.shorts ? skin : bot, l.sn, [0, -L2 / 2, 0.006]); brad(l.sn, [0, 0, 0.02]);
    k.A(new THREE.BoxGeometry(0.1, 0.06, 0.18), k.C(I.cShoe, { roughness: 1 }), l.ft, [0, -0.04, 0.05]);
  });
  return { head: 1, eye: 1, h: 0.96 };
};

// anime: slender, pointed chin, very big shiny eyes, spiky hair
FAM.anime = (ch, k, I) => {
  const skin = k.C(I.cSkin, { roughness: 0.6 }); ch.mats.skin = skin; const top = k.C(I.cTop), top2 = k.C(I.cTop2), bot = k.C(I.cBot), hair = k.C(I.cHair, { roughness: 0.45 }), shoe = k.C(I.cShoe);
  const h = ch.head; h.position.y = 0.17;
  k.A(new THREE.SphereGeometry(0.135, 28, 20), skin, h, [0, 0.02, 0], [0, 0, 0], [0.9, 0.95, 0.95]);
  k.A(new THREE.ConeGeometry(0.1, 0.12, 20), skin, h, [0, -0.1, 0.02], [Math.PI + 0.15, 0, 0], [1, 1, 0.9]);
  k.A(cyl(0.03, 0.035, 0.14, 10), skin, ch.neck, [0, 0.04, 0]);
  const eyeC = new THREE.Color(I.cEye).lerp(new THREE.Color('#3a6ad0'), 0.35);
  face(ch, k, { ex: 0.05, ey: -0.02, ez: 0.105, es: 1, by: 0.045, bz: 0.13, my: -0.085, mz: 0.095,
    eye: (e, ir) => {
      k.A(new THREE.SphereGeometry(0.034, 18, 14), k.C('#ffffff', { roughness: 0.2 }), e, [0, 0, 0], [0, 0, 0], [0.85, 1.4, 0.38]);
      k.A(new THREE.SphereGeometry(0.027, 18, 14), k.C('#' + eyeC.getHexString(), { roughness: 0.2, emissive: '#' + eyeC.getHexString(), emissiveIntensity: 0.25 }), ir, [0, -0.004, -0.004], [0, 0, 0], [0.9, 1.35, 0.3]);
      k.A(new THREE.SphereGeometry(0.012, 12, 10), k.C('#0a0a14'), ir, [0, -0.004, 0.002], [0, 0, 0], [1, 1.3, 0.3]);
      k.A(new THREE.SphereGeometry(0.009, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), ir, [0.008, 0.016, 0.006]);
      k.A(new THREE.SphereGeometry(0.005, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), ir, [-0.008, -0.016, 0.006]);
      k.A(new THREE.TorusGeometry(0.032, 0.006, 5, 16, Math.PI * 0.9), k.C('#14101c'), e, [0, 0.008, 0.006], [0, 0, Math.PI * 0.05], [0.95, 1.5, 1]);
    },
    brow: (bA, sx) => k.A(new THREE.BoxGeometry(0.04, 0.006, 0.006), hair, bA, [0, 0.054, 0], [0, 0, sx * -0.1]),
    smile: smileTorus(k, k.C('#a03a4a'), 0.014, 0.003), open: openMouth(k, 0.014),
    blush: { r: 0.02, x: 0.07, y: -0.055, z: 0.105 } });
  // spiky hair
  if (I.hijab) { k.A(new THREE.SphereGeometry(0.15, 22, 16), hair, h, [0, 0.02, -0.02], [0, 0, 0], [0.98, 1.1, 1]); k.A(cyl(0.1, 0.17, 0.2, 18), hair, h, [0, -0.14, -0.02]); }
  else if (!I.bald) {
    k.A(new THREE.SphereGeometry(0.145, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, h, [0, 0.03, -0.01], [-0.2, 0, 0]);
    for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; k.A(new THREE.ConeGeometry(0.035, 0.12, 6), hair, h, [Math.sin(a) * 0.11, 0.06, 0.1 + Math.cos(a) * 0.01], [2.5, 0, a * 0.8]); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.A(new THREE.ConeGeometry(0.045, 0.16, 6), hair, h, [Math.sin(a) * 0.1, 0.12, -0.02 + Math.cos(a) * 0.08], [Math.cos(a) * -0.7 + (Math.cos(a) > 0.5 ? 0 : 0), 0, Math.sin(a) * -0.9]); }
    if (I.long) { k.A(new THREE.CapsuleGeometry(0.1, 0.32, 6, 14), hair, h, [0, -0.2, -0.08], [0, 0, 0], [1.15, 1, 0.45]); for (const sx of [-1, 1]) k.A(new THREE.CapsuleGeometry(0.03, 0.2, 4, 8), hair, h, [sx * 0.12, -0.12, 0.04]); }
  }
  ch.torso = k.A(new THREE.CapsuleGeometry(0.11, 0.16, 6, 16), top, ch.chest, [0, 0.17, 0]); ch.torsoBase = I.fem ? [1, 1, 0.75] : [1.18, 1, 0.72]; ch.torso.scale.set(...ch.torsoBase);
  k.A(new THREE.TorusGeometry(0.07, 0.015, 6, 16), top2, ch.chest, [0, 0.32, 0.03], [Math.PI / 2 - 0.4, 0, 0]);
  k.A(new THREE.CapsuleGeometry(0.11, 0.04, 6, 16), I.skirt && I.bot.type !== 'skirt' ? top : bot, ch.pelvis, [0, 0, 0], [0, 0, 0], [I.fem ? 1.1 : 1.05, 1, 0.75]);
  if (I.skirt) k.A(cyl(0.13, 0.25, 0.3, 16), I.top.type === 'dress' || I.top.type === 'gown' ? top : bot, ch.pelvis, [0, -0.13, 0], [0, 0, 0], [1, 1, 0.82]);
  ch.arms.forEach(a => { a.sh.position.x = a.sx * (I.fem ? 0.155 : 0.185); k.A(new THREE.SphereGeometry(0.045, 10, 8), top, a.sh); k.A(seg(0.036, UA), top, a.up, [0, -UA / 2, 0]); k.A(seg(0.03, FA), I.sleeves ? top : skin, a.lo, [0, -FA / 2, 0]); k.A(new THREE.SphereGeometry(0.032, 10, 8), skin, a.hand, [0, -0.035, 0], [0, 0, 0], [0.75, 1.2, 0.5]); });
  ch.legs.forEach(l => { l.hip.position.x = l.sx * 0.07; k.A(seg(0.058, L1), I.skirt ? skin : bot, l.th, [0, -L1 / 2, 0]); k.A(seg(0.042, L2), I.skirt || I.shorts ? skin : bot, l.sn, [0, -L2 / 2, 0]); k.A(new RoundedBoxGeometry(0.075, 0.06, 0.2, 2, 0.025), shoe, l.ft, [0, -0.04, 0.04]); });
  return { head: 1.12, eye: 1, h: 1.06 };
};

// rubber-hose cartoon: round head, pie-cut eyes, button nose, bean body, noodle limbs, white gloves, big shoes
FAM.karet = (ch, k, I) => {
  const skin = k.C(I.cSkin, { roughness: 0.5 }); ch.mats.skin = skin; const black = k.C('#151515', { roughness: 0.5 }), white = k.C('#f6f4ee', { roughness: 0.5 });
  const top = k.C(I.cTop, { roughness: 0.5 }), bot = k.C(I.cBot, { roughness: 0.5 }), shoe = k.C(I.cShoe === '#f4f3f0' ? '#5a2a18' : I.cShoe, { roughness: 0.4 });
  const h = ch.head; h.position.y = 0.2;
  k.A(new THREE.SphereGeometry(0.165, 28, 20), skin, h, [0, 0, 0]);
  k.A(new THREE.SphereGeometry(0.026, 12, 10), black, h, [0, -0.02, 0.166], [0, 0, 0], [1.2, 0.9, 1]);
  face(ch, k, { ex: 0.042, ey: 0.035, ez: 0.15, es: 1, by: 0.1, bz: 0.158, my: -0.07, mz: 0.152,
    eye: (e, ir) => { k.A(new THREE.SphereGeometry(0.036, 16, 12), white, e, [0, 0, 0], [0, 0, 0], [0.8, 1.45, 0.4]); k.A(new THREE.SphereGeometry(0.022, 14, 10, 0, Math.PI * 1.7), black, ir, [0, -0.004, -0.004], [0, 0, 0], [0.8, 1.5, 0.4]); },
    brow: (bA) => k.A(new THREE.TorusGeometry(0.02, 0.004, 5, 12, Math.PI), black, bA, [0, 0.054, 0]),
    smile: (mA) => k.A(new THREE.TorusGeometry(0.06, 0.008, 6, 20, Math.PI), black, mA, [0, -0.083, 0], [0, 0, Math.PI], [1, 0.5, 1]),
    open: openMouth(k, 0.04) });
  if (I.fem) { for (const sx of [-1, 1]) k.A(new THREE.ConeGeometry(0.05, 0.1, 10), k.C(I.cTop2 || '#d0283a'), h, [sx * 0.05, 0.17, 0], [0, 0, sx * 1.4]); k.A(new THREE.SphereGeometry(0.025, 10, 8), k.C(I.cTop2 || '#d0283a'), h, [0, 0.17, 0]); for (const sx of [-1, 1]) k.A(new THREE.TorusGeometry(0.012, 0.004, 5, 12, Math.PI), black, h, [sx * 0.042, 0.082, 0.158], [0, 0, 0]); }
  else if (!I.bald) for (let i = 0; i < 3; i++) k.A(new THREE.ConeGeometry(0.018, 0.08, 6), k.C(I.cHair, { roughness: 0.5 }), h, [(i - 1) * 0.03, 0.18, 0], [0, 0, (i - 1) * -0.4]);
  ch.torso = k.A(new THREE.SphereGeometry(0.16, 24, 18), top, ch.chest, [0, 0.12, 0]); ch.torsoBase = [1, 1.25, 0.9]; ch.torso.scale.set(...ch.torsoBase);
  for (let i = 0; i < 2; i++) k.A(new THREE.SphereGeometry(0.022, 10, 8), white, ch.chest, [i ? 0.06 : -0.06, 0.02, 0.15], [0, 0, 0], [1, 1, 0.5]);
  k.A(new THREE.SphereGeometry(0.16, 22, 14, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6), I.skirt && I.bot.type !== 'skirt' ? top : bot, ch.pelvis, [0, 0.08, 0], [0, 0, 0], [1.08, 1, 0.95]);
  if (I.skirt) k.A(cyl(0.14, 0.26, 0.24, 18), I.top.type === 'dress' || I.top.type === 'gown' ? top : bot, ch.pelvis, [0, -0.06, 0], [0, 0, 0], [1, 1, 0.9]);
  ch.arms.forEach(a => {
    a.sh.position.x = a.sx * 0.15; a.sh.position.y = 0.22;
    k.A(cyl(0.024, 0.024, UA, 8), black, a.up, [0, -UA / 2, 0]); k.A(new THREE.SphereGeometry(0.024, 8, 6), black, a.lo); k.A(cyl(0.024, 0.024, FA, 8), black, a.lo, [0, -FA / 2, 0]);
    k.A(new THREE.TorusGeometry(0.035, 0.014, 8, 16), white, a.hand, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
    k.A(new THREE.SphereGeometry(0.055, 14, 12), white, a.hand, [0, -0.05, 0], [0, 0, 0], [1, 1.05, 0.75]);
    k.A(new THREE.CapsuleGeometry(0.018, 0.03, 4, 8), white, a.hand, [a.sx * -0.045, -0.03, 0.01], [0, 0, a.sx * 0.9]);
  });
  ch.legs.forEach(l => {
    l.hip.position.x = l.sx * 0.075;
    k.A(cyl(0.026, 0.026, L1, 8), black, l.th, [0, -L1 / 2, 0]); k.A(new THREE.SphereGeometry(0.026, 8, 6), black, l.sn); k.A(cyl(0.026, 0.026, L2, 8), black, l.sn, [0, -L2 / 2, 0]);
    k.A(new THREE.SphereGeometry(0.075, 18, 12), shoe, l.ft, [0, -0.03, 0.06], [0, 0, 0], [1, 0.65, 1.55]);
  });
  return { head: 1.15, eye: 1, h: 0.92 };
};

// artist's wooden mannequin: egg head with no face, ball joints, tapered segments
FAM.maneken = (ch, k, I) => {
  const w = k.C(I.fem ? '#e2c49a' : '#d4b088', { roughness: 0.55 }), j = k.C(I.fem ? '#cfa878' : '#bf9466', { roughness: 0.5 }); ch.mats.skin = null;
  const ball = (p, r, pos) => k.A(new THREE.SphereGeometry(r, 14, 10), j, p, pos || [0, 0, 0]);
  const h = ch.head; h.position.y = 0.17;
  k.A(new THREE.SphereGeometry(0.1, 24, 18), w, h, [0, 0, 0.01], [0.15, 0, 0], [0.85, 1.25, 1]);
  face(ch, k, { ex: 0.04, ey: 0, ez: 0.08 });
  k.A(cyl(0.032, 0.04, 0.17, 12), w, ch.neck, [0, 0.03, 0]);
  ch.torso = k.A(new THREE.SphereGeometry(0.15, 22, 16), w, ch.chest, [0, 0.2, 0]); ch.torsoBase = I.fem ? [1.05, 1.05, 0.75] : [1.25, 1.05, 0.75]; ch.torso.scale.set(...ch.torsoBase);
  ball(ch.chest, 0.06, [0, 0.0, 0]);
  k.A(new THREE.SphereGeometry(0.13, 20, 14), w, ch.pelvis, [0, -0.02, 0], [0, 0, 0], [I.fem ? 1.3 : 1.2, 0.75, 0.8]);
  ch.arms.forEach(a => { a.sh.position.x = a.sx * (I.fem ? 0.17 : 0.2); ball(a.sh, 0.045); k.A(cyl(0.04, 0.03, UA - 0.06, 12), w, a.up, [0, -UA / 2, 0]); ball(a.lo, 0.032); k.A(cyl(0.032, 0.024, FA - 0.06, 12), w, a.lo, [0, -FA / 2, 0]); ball(a.hand, 0.022); k.A(new RoundedBoxGeometry(0.05, 0.085, 0.025, 2, 0.01), w, a.hand, [0, -0.055, 0]); });
  ch.legs.forEach(l => { l.hip.position.x = l.sx * 0.08; ball(l.th, 0.055); k.A(cyl(0.06, 0.042, L1 - 0.08, 12), w, l.th, [0, -L1 / 2, 0]); ball(l.sn, 0.045); k.A(cyl(0.044, 0.03, L2 - 0.08, 12), w, l.sn, [0, -L2 / 2, 0]); ball(l.ft, 0.03); k.A(new THREE.BoxGeometry(0.07, 0.05, 0.2), w, l.ft, [0, -0.045, 0.045], [0, 0, 0]); });
  return { head: 1, eye: 1, h: 1.02 };
};

// clay figure: chunky, lumpy, googly eyes, big nose, wide mouth, mitten hands
FAM.liat = (ch, k, I) => {
  const skin = k.C(I.cSkin, { roughness: 0.95 }); ch.mats.skin = skin; const top = k.C(I.cTop, { roughness: 0.95 }), bot = k.C(I.cBot, { roughness: 0.95 }), hair = k.C(I.cHair, { roughness: 0.95 }), shoe = k.C(I.cShoe, { roughness: 0.9 });
  const lump = (r, ws = 12, hs = 9) => new THREE.SphereGeometry(r, ws, hs);
  const h = ch.head; h.position.y = 0.19;
  k.A(lump(0.17, 14, 10), skin, h, [0, 0, 0], [0, 0, 0], [1.05, 0.95, 1]);
  k.A(lump(0.045, 10, 8), skin, h, [0, -0.025, 0.165], [0, 0, 0], [1, 0.9, 1]);
  face(ch, k, { ex: 0.058, ey: 0.04, ez: 0.15, es: 1.25, by: 0.105, bz: 0.16, my: -0.085, mz: 0.15,
    eye: (e, ir) => { k.A(lump(0.037, 14, 10), k.C('#fbfaf6', { roughness: 0.4 }), e, [0, 0, 0], [0, 0, 0], [1, 1.05, 0.8]); k.A(lump(0.016, 10, 8), k.C('#101010', { roughness: 0.4 }), ir, [0, 0, 0.006]); },
    brow: (bA, sx) => k.A(new THREE.CapsuleGeometry(0.01, 0.04, 4, 6), hair, bA, [0, 0.054, 0], [0, 0, Math.PI / 2 + sx * 0.1]),
    smile: (mA) => k.A(new THREE.TorusGeometry(0.06, 0.012, 6, 16, Math.PI), k.C('#5a1a1a', { roughness: 0.9 }), mA, [0, -0.083, 0], [0, 0, Math.PI], [1, 0.5, 1]),
    open: openMouth(k, 0.045) });
  if (I.hijab) k.A(lump(0.19, 14, 10), hair, h, [0, 0.02, -0.03], [0, 0, 0], [1, 1, 0.95]);
  else if (!I.bald) { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.A(lump(0.07, 10, 8), hair, h, [Math.sin(a) * 0.09, 0.13, -0.02 + Math.cos(a) * 0.08]); } if (I.long) for (const sx of [-1, 1]) k.A(lump(0.07, 10, 8), hair, h, [sx * 0.15, -0.06, -0.04], [0, 0, 0], [0.8, 1.6, 0.8]); }
  ch.torso = k.A(lump(0.2, 14, 10), top, ch.chest, [0, 0.1, 0]); ch.torsoBase = [1, 1.1, 0.85]; ch.torso.scale.set(...ch.torsoBase);
  k.A(lump(0.18, 14, 10), I.skirt && I.bot.type !== 'skirt' ? top : bot, ch.pelvis, [0, 0.0, 0], [0, 0, 0], [1.05, 0.7, 0.85]);
  if (I.skirt) k.A(cyl(0.17, 0.25, 0.22, 14), I.top.type === 'dress' || I.top.type === 'gown' ? top : bot, ch.pelvis, [0, -0.1, 0], [0, 0, 0], [1, 1, 0.85]);
  ch.arms.forEach(a => { a.sh.position.x = a.sx * 0.2; a.sh.position.y = 0.22; k.A(seg(0.06, UA), top, a.up, [0, -UA / 2, 0]); k.A(seg(0.055, FA), I.sleeves ? top : skin, a.lo, [0, -FA / 2, 0]); k.A(lump(0.06, 10, 8), skin, a.hand, [0, -0.04, 0], [0, 0, 0], [0.9, 1, 0.75]); k.A(lump(0.025, 8, 6), skin, a.hand, [a.sx * -0.05, -0.02, 0.01]); });
  ch.legs.forEach(l => { l.hip.position.x = l.sx * 0.09; k.A(seg(0.08, L1), I.skirt ? skin : bot, l.th, [0, -L1 / 2, 0]); k.A(seg(0.075, L2), I.skirt || I.shorts ? skin : bot, l.sn, [0, -L2 / 2, 0]); k.A(lump(0.075, 12, 8), shoe, l.ft, [0, -0.03, 0.05], [0, 0, 0], [1, 0.6, 1.45]); });
  return { head: 1.1, eye: 1, h: 0.85 };
};

// storybook child: big round head, dot eyes, rosy cheeks, cone tunic, thin limbs
FAM.dongeng = (ch, k, I) => {
  const skin = k.C(I.cSkin, { roughness: 0.8 }); ch.mats.skin = skin; const top = k.C(I.cTop, { roughness: 0.85 }), bot = k.C(I.cBot, { roughness: 0.85 }), hair = k.C(I.cHair, { roughness: 0.8 }), shoe = k.C(I.cShoe, { roughness: 0.7 });
  const h = ch.head; h.position.y = 0.19;
  k.A(new THREE.SphereGeometry(0.16, 28, 20), skin, h, [0, 0, 0]);
  k.A(new THREE.SphereGeometry(0.016, 10, 8), k.C(new THREE.Color(I.cSkin).multiplyScalar(0.85).getStyle(), { roughness: 0.8 }), h, [0, -0.025, 0.158]);
  face(ch, k, { ex: 0.055, ey: 0.01, ez: 0.15, es: 0.6, by: 0.065, bz: 0.157, my: -0.07, mz: 0.15,
    eye: (e, ir) => { k.A(new THREE.SphereGeometry(0.03, 12, 10), k.C('#1b1410', { roughness: 0.4 }), ir, [0, 0, -0.016], [0, 0, 0], [1, 1.25, 0.5]); k.A(new THREE.SphereGeometry(0.009, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), ir, [0.01, 0.014, -0.002]); },
    brow: (bA) => k.A(new THREE.TorusGeometry(0.022, 0.0045, 5, 12, Math.PI), hair, bA, [0, 0.045, 0]),
    smile: smileTorus(k, k.C('#8a2a2a'), 0.028, 0.0055), open: openMouth(k, 0.024),
    blush: { r: 0.026, x: 0.095, y: -0.035, z: 0.13 } });
  if (I.hijab) { k.A(new THREE.SphereGeometry(0.175, 24, 18), hair, h, [0, 0.01, -0.025]); k.A(new THREE.ConeGeometry(0.2, 0.25, 22), hair, h, [0, -0.17, -0.02]); }
  else if (!I.bald) {
    k.A(new THREE.SphereGeometry(0.168, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, h, [0, 0.015, -0.01], [-0.25, 0, 0]);
    if (I.fem) for (const sx of [-1, 1]) { k.A(new THREE.SphereGeometry(0.055, 12, 10), hair, h, [sx * 0.17, -0.04, -0.03]); k.A(new THREE.CapsuleGeometry(0.035, 0.12, 4, 8), hair, h, [sx * 0.18, -0.13, -0.03]); }
  }
  ch.torso = k.A(new THREE.ConeGeometry(0.25, 0.62, 24), top, ch.chest, [0, 0.07, 0]); ch.torsoBase = I.fem ? [1.05, 1, 0.8] : [0.85, 1, 0.8]; ch.torso.scale.set(...ch.torsoBase);
  k.A(new THREE.SphereGeometry(0.075, 14, 10), top, ch.chest, [0, 0.33, 0], [0, 0, 0], [1, 0.6, 1]);
  ch.arms.forEach(a => { a.sh.position.x = a.sx * 0.1; a.sh.position.y = 0.3; k.A(seg(0.03, UA), I.sleeves ? top : skin, a.up, [0, -UA / 2, 0]); k.A(seg(0.027, FA), I.sleeves ? top : skin, a.lo, [0, -FA / 2, 0]); k.A(new THREE.SphereGeometry(0.04, 12, 10), skin, a.hand, [0, -0.03, 0]); });
  ch.legs.forEach(l => { l.hip.position.x = l.sx * 0.08; k.A(seg(0.038, L1), I.skirt || I.shorts ? skin : bot, l.th, [0, -L1 / 2, 0]); k.A(seg(0.035, L2), I.skirt || I.shorts ? skin : bot, l.sn, [0, -L2 / 2, 0]); k.A(new THREE.SphereGeometry(0.06, 14, 10), shoe, l.ft, [0, -0.03, 0.04], [0, 0, 0], [1, 0.7, 1.5]); });
  return { head: 1.15, eye: 1, h: 0.9 };
};

// called from applyLook before the style's materials and outlines go on
export function buildFamily(ch, id) {
  const f = familyOf(id); ch.family = f || null; if (!f || !FAM[f]) return;
  for (const o of ch.parts) if (o.isMesh && o.parent) o.parent.remove(o);   // the gallery body is not used in this style
  if (ch.hp) ch.hp.visible = false;
  if (ch.tail) ch.tail = null;
  ch.mats = ch.mats || {};
  const spec = ch.spec, k = kit(ch), I = info(spec);
  const r = FAM[f](ch, k, I);
  ch.head.scale.setScalar(r.head); ch.eyeK = r.eye; ch.bend = 0; ch.model = 'film';
  ch.root.scale.setScalar((spec.height || 1) * r.h);
  ch.root.traverse(o => { if (o.isMesh && !o.userData.lineArt) o.castShadow = true; });
}
