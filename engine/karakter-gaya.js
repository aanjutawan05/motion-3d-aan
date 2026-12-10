// karakter-gaya.js — every video style has its own way of drawing the characters (not a filter on top):
// proportions (head, eyes, height, limbs), the material they are made of (real skin, clay, plastic toy, cel paint,
// ink line, flat print, paper cut-out, leather puppet, voxel/low-poly, hologram), outline, colours and shape motion.
// The look is applied when a character is (re)built, so switching style rebuilds the cast in that style.
import { THREE } from './core.js';
import { buildFamily, familyOf, FAMILY_TXT, LATAR_TXT } from './tokoh-gaya.js';

export const LOOK_T = { value: 0 };   // shared clock for "boiling" lines and wobble

// shade: real | clay | plastic | toon | flat | unlit | silhouette | ink | holo   (default: keep the 3D cartoon material)
// head eye h: proportion multipliers; thin: limb thickness; flat: depth (paper cut-out); snap: vertex grid in metres
// (blocky voxel / low-poly); wob: hand-drawn boil; line/lineCol: outline; pal/palAmt, mono, sat, col: colours
const CAT = {
  berita: { shade: 'real', head: 0.9, eye: 0.8, h: 1.03 },
  lukisan: { shade: 'toon', steps: 4, wob: 0.6 },
  sketsa: { shade: 'ink', line: 1.4, wob: 0.3 },
  cetak: { shade: 'toon', steps: 2 },
  garis: { shade: 'unlit', head: 1.2, eye: 0.7 },
  kartun: { shade: 'toon', steps: 2, line: 1.5, lineCol: '#141014' },
  game: { shade: 'flat', snap: 0.05, head: 1.3, h: 0.86 },
  layar: { shade: 'plastic' },
  miniatur: { shade: 'plastic', head: 1.3, h: 0.88 },
  real: { shade: 'real', head: 0.88, eye: 0.72, h: 1.04 },
};
const L = (cat, o = {}) => Object.assign({}, CAT[cat] || {}, o);
export const LOOKS = {
  asli: null,
  // Berita & dokumenter: manusia nyata
  'berita-teks': L('berita', { sat: 0.95 }), 'warta-lawas': L('berita', { mono: 1, shade: 'clay' }), 'hitung-mundur': L('berita', { shade: 'toon', steps: 3, line: 1.2, lineCol: '#111', sat: 1.3 }),
  'kota-monokrom': L('berita', { mono: 1 }), investigasi: L('berita', { pal: ['#0d2230', '#4fa6c9', '#e6f2f7'], palAmt: 0.4 }),
  'montase-merah': L('berita', { shade: 'unlit', pal: ['#141010', '#c8261e', '#efe4cc'], palAmt: 1, line: 1.5, lineCol: '#141010' }),
  analisis: L('berita', { shade: 'toon', steps: 3, line: 1, lineCol: '#ffe14d' }), siaran: L('berita', { shade: 'plastic', head: 0.95, sat: 1.12 }),
  // Lukisan: dicat
  krayon: L('lukisan', { steps: 3, wob: 1, line: 1.4, lineCol: '#3a2a20', sat: 1.2, head: 1.15 }), 'cat-air': L('lukisan', { steps: 5, wob: 0.8, sat: 0.85, line: 0.6, lineCol: '#3a3040', lift: 0.15 }),
  'cat-minyak': L('lukisan', { shade: 'clay', wob: 0.5, sat: 1.35 }), 'sketsa-kota': { shade: 'ink', paper: '#f6efe0', lineCol: '#2a2420', line: 1.2, tintAmt: 0.35, wob: 0.3 },
  'pensil-warna': L('lukisan', { steps: 3, sat: 0.9, line: 1, lineCol: '#5a4a3a', wob: 0.4 }),
  // Sketsa & papan: digambar dengan garis
  'garis-tunggal': L('sketsa', { paper: '#f7f4ec', lineCol: '#1b1b1e', head: 1.1 }), 'papan-putih': L('sketsa', { paper: '#fbfbf8', lineCol: '#1f3a8a', head: 1.25, eye: 1.2 }),
  'papan-kapur': L('sketsa', { paper: '#21412f', lineCol: '#f4f1ea' }), 'catatan-gambar': { shade: 'toon', steps: 2, line: 1.6, lineCol: '#1b1b1e', head: 1.3, eye: 1.2 },
  coretan: L('sketsa', { paper: '#ffffff', lineCol: '#111111', wob: 1.2, head: 1.35, thin: 0.5 }), 'sketsa-digital': { shade: 'toon', steps: 3, line: 1, lineCol: '#222222', sat: 0.85 },
  spidol: { shade: 'toon', steps: 2, line: 2, lineCol: '#151515', sat: 1.25, head: 1.15 },
  // Tradisi & kerajinan
  tinta: L('sketsa', { paper: '#f1ead8', lineCol: '#141414', line: 1.8, wob: 0.4 }),
  wayang: { shade: 'silhouette', col: '#3a1c0c', flat: 0.1, h: 1.08, thin: 0.7, head: 0.9, line: 1, lineCol: '#c9921e' },
  'cetak-jepang': { shade: 'toon', steps: 2, line: 1.4, lineCol: '#2a2420', pal: ['#1f3550', '#b5482a', '#efe2c4'], palAmt: 0.5 },
  'gunting-merah': { shade: 'silhouette', col: '#c41a22', flat: 0.1, head: 1.1 },
  lampion: { shade: 'toon', steps: 2, pal: ['#2a0f05', '#d8641c', '#ffd68a'], palAmt: 0.6, glow: 0.45 },
  // Cetak
  'kaca-patri': { shade: 'unlit', line: 2.2, lineCol: '#0c0c0c', sat: 1.6, glow: 0.2 },
  'naskah-emas': L('cetak', { steps: 3, pal: ['#3a1c0c', '#c9921e', '#f6e6b8'], palAmt: 0.7, line: 1, lineCol: '#5a3010' }),
  duawarna: { shade: 'unlit', pal: ['#2c4bd6', '#ff5a8a', '#fbf4e4'], palAmt: 1 }, raster: L('cetak', { steps: 3, mono: 1 }),
  'cukil-kayu': L('cetak', { mono: 1, line: 2, lineCol: '#1a1410', snap: 0.03 }), gravir: L('cetak', { steps: 4, mono: 1, line: 0.8, lineCol: '#1a1a1a' }),
  sablon: { shade: 'unlit', pal: ['#1f3a5a', '#e46a3a', '#f4e6c8'], palAmt: 0.8 }, 'gores-putih': L('sketsa', { paper: '#0a0a0a', lineCol: '#f4f4f4' }),
  // Poster & grafis
  pop: { shade: 'toon', steps: 2, line: 2, lineCol: '#0a0a0a', sat: 1.7 }, kolase: { shade: 'unlit', flat: 0.15, sat: 0.8, line: 1.6, lineCol: '#ffffff' },
  'grafis-tegas': { shade: 'unlit', pal: ['#111111', '#e3262e', '#f4f4f2'], palAmt: 1, line: 1.4, lineCol: '#111111' },
  'judul-jadul': { shade: 'toon', steps: 2, pal: ['#130c06', '#e2701c', '#f6d48a'], palAmt: 0.9, head: 0.95, h: 1.05 },
  'deco-emas': { shade: 'plastic', metal: 0.7, pal: ['#0f0f12', '#c9a24a', '#f2e4c0'], palAmt: 0.8, h: 1.1, thin: 0.85 },
  // Garis & diagram: orang ikon
  'ikon-biru': L('garis', { pal: ['#16325c', '#3a8fd1', '#f4f6f8'], palAmt: 1, eye: 0.55 }), 'warna-primer': L('garis', { pal: ['#1a1a1a', '#e3262e', '#f2c94c'], palAmt: 0.8, line: 1.2, lineCol: '#1a1a1a' }),
  'flat-cerah': L('garis', { sat: 1.25, eye: 1 }), 'kilat-kontras': { shade: 'toon', steps: 2, mono: 1 },
  'siluet-senja': { shade: 'silhouette', col: '#0a0a0a' }, 'cetak-biru': L('sketsa', { paper: '#1d4f91', lineCol: '#eaf4ff', wire: 1, wob: 0 }),
  infografis: L('garis', { sat: 1.1, line: 0.8, lineCol: '#24324a' }), 'gambar-teknik': L('sketsa', { paper: '#f4f6f8', lineCol: '#1b2a3a', wire: 1, wob: 0 }),
  'garis-hp': L('sketsa', { paper: '#ffffff', lineCol: '#111111', wob: 0 }), mekanik: { shade: 'flat', snap: 0.025, line: 1, lineCol: '#1b1b1e', metal: 0.45 },
  'buku-panduan': L('sketsa', { paper: '#f2ecd8', lineCol: '#222222', head: 1.2, eye: 0.7, wob: 0 }), 'pena-biru': L('sketsa', { paper: '#fbfaf5', lineCol: '#2340a8', wob: 0.5 }),
  diagram: L('garis', { pal: ['#16325c', '#6a8fc0', '#f6f8fb'], palAmt: 1, head: 1.15, eye: 0.6 }),
  // Kartun
  'kartun-klasik': L('kartun', { mono: 1, line: 2, eye: 1.5, head: 1.3, thin: 0.6 }), 'anime-retro': L('kartun', { line: 1, lineCol: '#2a1a2a', eye: 1.45, h: 1.06, thin: 0.85 }),
  'kartun-angkasa': L('kartun', { steps: 3, line: 1.2, sat: 1.3, head: 1.25 }), 'kartun-vintage': L('kartun', { steps: 3, pal: ['#2a3a4a', '#e0884a', '#f4e6c8'], palAmt: 0.5, line: 1, head: 1.2 }),
  komik: L('kartun', { line: 2, lineCol: '#111111', sat: 1.1 }), manga: L('kartun', { mono: 1, line: 1.8, eye: 1.5 }),
  // Game: kotak-kotak
  piksel: L('game', { snap: 0.06, sat: 1.25, head: 1.35, h: 0.85 }), 'piksel-halus': L('game', { snap: 0.035, sat: 1.2, head: 1.2, h: 0.92 }),
  'piksel-besar': L('game', { snap: 0.09, sat: 1.5, head: 1.45, h: 0.8 }), 'acara-tv': { shade: 'plastic', sat: 1.45, head: 1.25, eye: 1.2 },
  // Film lama: manusia nyata hitam putih
  'film-bisu': L('real', { mono: 1 }), 'rekaman-misteri': L('real', { sat: 0.6 }), 'film-gores': L('real', { shade: 'clay', sat: 0.7 }), 'bayangan-ganda': L('real', { opacity: 0.7 }),
  // Layar & teknologi
  'monitor-hijau': { shade: 'holo', col: '#2bd65a', snap: 0.04 }, 'presentasi-gelap': L('layar', { sat: 0.85 }), 'layar-bersih': { shade: 'unlit', sat: 1.1, head: 1.15 },
  hologram: { shade: 'holo', col: '#28c8ff', wire: 1 }, 'fokus-tengah': L('miniatur', { sat: 1.2 }), 'kotak-hijau': { shade: 'flat', snap: 0.08, pal: ['#1d6b3a', '#7fc48f', '#ffffff'], palAmt: 0.8 },
  // Cahaya & neon
  'titik-hp': { shade: 'toon', steps: 2, mono: 1, line: 1, lineCol: '#101010' }, sirkuit: { shade: 'holo', col: '#33ff88', wire: 1 },
  'titik-cahaya': { shade: 'holo', col: '#ffb84a' }, 'garis-angin': { shade: 'holo', col: '#8fd0ff', wob: 1 },
  gelombang: { shade: 'holo', col: '#33ff66', wire: 1, wob: 0.6 }, neon: { shade: 'silhouette', col: '#140a1a', line: 2, lineCol: '#ff4fd8' },
  // Miniatur 3D: mainan
  balok: L('miniatur', { snap: 0.05, sat: 1.35, head: 1.35, h: 0.85 }), 'kertas-timbul': { shade: 'clay', flat: 0.35, line: 0.8, lineCol: '#3a2a20' },
  miniatur: L('miniatur', { sat: 1.4 }), lowpoly: { shade: 'flat', snap: 0.045, sat: 1.2 }, 'studio-bening': L('real', { shade: 'plastic', sat: 0.9 }),
  pastel: { shade: 'toon', steps: 3, pal: ['#2a2a5a', '#ff6b9a', '#ffe14d'], palAmt: 0.45, head: 1.35, eye: 1.3 },
  'buku-bergambar': { shade: 'toon', steps: 3, head: 1.4, eye: 1.3, h: 0.85, line: 0.8, lineCol: '#3a2a20' }, 'dunia-krayon': { shade: 'clay', wob: 0.6, head: 1.45, h: 0.82, sat: 1.25 },
  // Alat & bukti
  satelit: { shade: 'unlit', sat: 0.3, pal: ['#0a1a10', '#6ad08a', '#e0ffe8'], palAmt: 0.3 }, 'papan-arsip': L('real', { shade: 'clay', sat: 0.6 }),
  'pindai-laser': { shade: 'holo', col: '#4fe0ff', wire: 1, snap: 0.02 }, 'lensa-bulat': L('real', { head: 1.05 }), 'foto-arsip': L('real', { sat: 0.7 }),
  'sinar-x': { shade: 'holo', col: '#9fd0ff', opacity: 0.35 }, 'dok-malam': L('real', { sat: 0.4 }), 'kamera-panas': { shade: 'unlit', col: '#fff2c0' },
  // Data & peta
  'data-rapi': L('garis', { eye: 0.6 }), maket: { shade: 'clay', col: '#f2f2ee', head: 0.95 }, 'warna-lembut': { shade: 'toon', steps: 4, sat: 0.9 },
  'peta-jalur': L('garis', { line: 1.2, lineCol: '#111111', sat: 1.4, head: 1.3 }), 'peta-biru': L('garis', { pal: ['#0f2a4a', '#5a9ad6', '#eaf4ff'], palAmt: 0.9 }), simulasi: { shade: 'plastic', sat: 1.45 },
  // Malam Lentera (cel): the real shapes, one flat colour each, cel bands, ink outline
  'cel-lentera': { shade: 'toon', steps: 3, head: 0.92, eye: 0.85, h: 1.03, line: 1.3, lineCol: '#120c16' }, 'cel-pasar': { shade: 'toon', steps: 3, head: 0.92, eye: 0.85, h: 1.03, line: 1.3, lineCol: '#160c10', sat: 1.1 },
  'cel-bulan': { shade: 'toon', steps: 2, head: 0.92, eye: 0.85, h: 1.03, line: 1.3, lineCol: '#0c1020' }, 'cel-kabut': { shade: 'toon', steps: 3, head: 0.92, eye: 0.85, h: 1.03, line: 1.1, lineCol: '#141428', sat: 0.95 },
  // Horor POV 3D: manusia nyata
  'pov-ikut': L('real'), 'pov-senja': L('real'), 'pov-malam': L('real', { sat: 0.85 }), 'pov-pagi': L('real'), 'nyata-senja': L('real'), 'nyata-malam': L('real', { sat: 0.85 }),
};
// short description of how the characters look in a style (shown in the UI)
const SHADE_TXT = { real: 'manusia nyata', clay: 'tanah liat', plastic: 'mainan plastik', toon: 'cat kartun', flat: 'balok low-poly', unlit: 'cetak datar', silhouette: 'siluet/potongan', ink: 'garis tinta', holo: 'hologram cahaya' };
export function lookText(id) {
  const k = LOOKS[id]; if (!k) return 'Tokoh dari Galeri tokoh (3D kartun asli).';
  const p = [SHADE_TXT[k.shade] || 'kartun 3D'];
  if (k.flat) p.push('pipih seperti potongan kertas'); if (k.snap) p.push(k.snap >= 0.05 ? 'kotak-kotak besar' : 'sudut-sudut tajam'); if (k.wob) p.push('garis bergetar seperti digambar tangan');
  if (k.line) p.push('garis tepi'); if ((k.head || 1) >= 1.25) p.push('kepala besar'); else if ((k.head || 1) < 0.95) p.push('proporsi manusia dewasa');
  if ((k.eye || 1) >= 1.3) p.push('mata besar'); else if ((k.eye || 1) <= 0.7) p.push('mata kecil sederhana'); if (k.thin && k.thin < 0.8) p.push('tangan-kaki ramping'); if (k.mono) p.push('hitam putih'); else if (k.pal) p.push('warna mengikuti palet gaya');
  const f = familyOf(id); return 'Tokoh gaya ini: ' + (f ? FAMILY_TXT[f] + ' — ' : '') + p.join(', ') + '. Latar: ' + (LATAR_TXT[f] || 'tempat berbentuk nyata') + '.';
}
// spec for a character in a style: the cast's own spec, tagged with the look (re-dresses when the style changes)
export function withLook(spec, id) {
  const k = LOOKS[id]; if (!k) return spec.look ? Object.assign({}, spec, { look: undefined }) : spec;
  const o = Object.assign({}, spec, { look: id }); if (k.shade && k.shade !== 'real') o.strands = false; return o;
}

// ---- colours ----
const _hsl = {};
function recolor(c, k) {
  const col = c.clone();
  if (k.col) return new THREE.Color(k.col);
  if (k.mono) { const l = col.r * 0.2126 + col.g * 0.7152 + col.b * 0.0722; col.setRGB(l, l, l); }
  if (k.sat != null && !k.mono) { col.getHSL(_hsl); col.setHSL(_hsl.h, Math.min(1, _hsl.s * k.sat), _hsl.l); }
  if (k.pal) { const s = col.clone().convertLinearToSRGB(); const t = Math.min(1, Math.max(0, s.r * 0.299 + s.g * 0.587 + s.b * 0.114)); const P = k.pal.map(h => new THREE.Color(h)); const g = t < 0.5 ? P[0].clone().lerp(P[1], t * 2) : P[1].clone().lerp(P[2], t * 2 - 1); col.lerp(g, k.palAmt ?? 1); }
  if (k.lift) col.lerp(new THREE.Color('#ffffff'), k.lift);
  return col;
}
function toonGrad(n) { const d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const v = Math.round(60 + 195 * (n === 1 ? 1 : i / (n - 1))); d.set([v, v, v, 255], i * 4); } const t = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }
const grads = {};
let softGrad = null;
const SOFT_GRAD = () => { if (softGrad) return softGrad; const d = new Uint8Array([150, 150, 150, 255, 205, 205, 205, 255, 255, 255, 255, 255]); softGrad = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); softGrad.minFilter = softGrad.magFilter = THREE.NearestFilter; softGrad.needsUpdate = true; return softGrad; };
// ---- shape motion in the vertex shader: snap to a grid (voxel / low-poly), boil (hand-drawn) ----
function shapeFx(m, k) {
  if (!k.snap && !k.wob) return m;
  const basic = m.isMeshBasicMaterial;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.lT = LOOK_T; sh.uniforms.lSnap = { value: k.snap || 0 }; sh.uniforms.lWob = { value: k.wob || 0 };
    sh.vertexShader = 'uniform float lT, lSnap, lWob;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 lw = modelMatrix * vec4(transformed, 1.0);
      if (lSnap > 0.0) lw.xyz = floor(lw.xyz / lSnap + 0.5) * lSnap;
      if (lWob > 0.0) { float lf = floor(lT * 8.0); vec3 lq = floor(lw.xyz * 40.0) + lf; lw.xyz += (fract(sin(vec3(dot(lq, vec3(12.9, 78.2, 37.7)), dot(lq, vec3(39.3, 11.1, 83.9)), dot(lq, vec3(73.1, 52.7, 9.3)))) * 43758.5) - 0.5) * 0.012 * lWob; }
      gl_Position = projectionMatrix * viewMatrix * lw;
      ${basic ? '' : 'vViewPosition = -(viewMatrix * lw).xyz;'}`);
  };
  m.customProgramCacheKey = () => 'look' + (k.snap || 0) + '|' + (k.wob || 0) + (basic ? 'b' : '');
  return m;
}
function convert(src, k, isSkin) {
  const kk = isSkin && k.pal ? Object.assign({}, k, { palAmt: (k.palAmt ?? 1) * 0.3 }) : k;   // skin keeps most of its own colour
  const c = recolor(src.color || new THREE.Color('#888'), kk), side = src.side;
  let m;
  switch (k.shade) {
    case 'real': m = new THREE.MeshPhysicalMaterial({ color: c, map: src.map || null, side, roughness: isSkin ? 0.58 : Math.max(src.roughness ?? 0.8, 0.78), metalness: Math.min(src.metalness || 0, 0.6), sheen: isSkin ? 0.25 : 0.4, sheenColor: new THREE.Color(isSkin ? '#ff9f8f' : '#ffffff'), sheenRoughness: 0.8, emissive: isSkin ? new THREE.Color('#5a2010') : new THREE.Color(0), emissiveIntensity: isSkin ? 0.04 : 0 }); break;
    case 'clay': m = new THREE.MeshStandardMaterial({ color: c, side, roughness: 1, metalness: 0 }); break;
    case 'plastic': m = new THREE.MeshPhysicalMaterial({ color: c, side, roughness: 0.32, metalness: k.metal || 0, clearcoat: 1, clearcoatRoughness: 0.12 }); break;
    case 'toon': m = new THREE.MeshToonMaterial({ color: c, side, map: src.map || null, gradientMap: grads[k.steps || 3] || (grads[k.steps || 3] = toonGrad(k.steps || 3)) }); if (k.glow) { m.emissive = c.clone(); m.emissiveIntensity = k.glow; } break;
    case 'flat': m = new THREE.MeshStandardMaterial({ color: c, side, roughness: 0.75, metalness: k.metal || 0, flatShading: true }); break;
    // "flat" print/graphic styles keep their bold colours but are no longer dead flat: a soft two-tone light and shadow
    // (cel) gives the forms volume, and a little self-light keeps the colours as saturated as the printed look
    case 'unlit': m = new THREE.MeshToonMaterial({ color: c, side, gradientMap: SOFT_GRAD(), emissive: c.clone().multiplyScalar((k.pal ? 0.5 : 0.28) + (k.glow || 0)) }); break;
    case 'silhouette': m = new THREE.MeshBasicMaterial({ color: new THREE.Color(k.col || '#0a0a0a'), side }); break;
    case 'ink': m = new THREE.MeshBasicMaterial({ color: new THREE.Color(k.paper || '#ffffff').lerp(recolor(src.color || new THREE.Color('#888'), Object.assign({}, k, { col: null })), k.tintAmt || 0), side }); break;
    case 'holo': m = new THREE.MeshBasicMaterial({ color: new THREE.Color(k.col || '#28c8ff'), transparent: true, opacity: k.opacity ?? 0.55, blending: THREE.AdditiveBlending, depthWrite: false, wireframe: !!k.wire, side: THREE.DoubleSide }); break;
    default: m = src.clone(); if (m.color) m.color.copy(c);
  }
  if (!['silhouette', 'ink', 'holo'].includes(k.shade)) { if (src.vertexColors) m.vertexColors = true; if (src.map && !m.map && src.map.userData?.keep) { m.map = src.map; if (m.color) m.color.lerp(new THREE.Color(1, 1, 1), 0.6); } }   // realistic faces, irises and hair keep their painted detail
  if (k.opacity != null && k.shade !== 'holo') { m.transparent = true; m.opacity = k.opacity; m.depthWrite = false; }
  return shapeFx(m, k);
}
const inkMats = new Map();
function inkMat(k) { const key = (k.lineCol || '#141014') + '|' + (k.snap || 0) + '|' + (k.wob || 0); if (!inkMats.has(key)) inkMats.set(key, shapeFx(new THREE.MeshBasicMaterial({ color: new THREE.Color(k.lineCol || '#141014'), side: THREE.BackSide }), k)); return inkMats.get(key); }

const lineMats = new Map();
function lineMat(k) { const c = k.lineCol || (k.shade === 'holo' ? k.col : null) || '#151515'; const key = c + '|' + (k.wob || 0); if (!lineMats.has(key)) lineMats.set(key, shapeFx(new THREE.MeshBasicMaterial({ color: new THREE.Color(c) }), Object.assign({}, k, { snap: 0 }))); return lineMats.get(key); }
// called at the end of Character.dress
export function applyLook(ch, id) {
  const k = LOOKS[id]; if (!k) return;
  buildFamily(ch, id);   // this style's own kind of character (tokoh-gaya.js); the gallery body is only for Asli
  ch.head.scale.multiplyScalar(k.head || 1); ch.eyeK = (ch.eyeK || 1) * (k.eye || 1);
  if (k.h) ch.root.scale.multiplyScalar(k.h);
  if (k.flat) ch.root.scale.z *= k.flat;
  if (k.thin) for (const g of [...ch.arms.flatMap(a => [a.up, a.lo]), ...ch.legs.flatMap(l => [l.th, l.sn])]) for (const m of g.children) if (m.isMesh && m.geometry?.type === 'CapsuleGeometry') { m.scale.x *= k.thin; m.scale.z *= k.thin; }
  const meshes = []; ch.root.traverse(o => { if (o.isMesh) meshes.push(o); }); if (ch.hp) ch.hp.traverse(o => { if (o.isMesh) meshes.push(o); });
  const cache = new Map(), hideSoft = ['silhouette', 'ink', 'holo'].includes(k.shade);
  for (const m of meshes) {
    if (m.userData.lineArt) { m.material = lineMat(k); continue; }
    if (m.userData.keepMat) { if (k.shade === 'silhouette' && id !== 'wayang') m.material = new THREE.MeshBasicMaterial({ color: k.col, alphaMap: m.material.userData.mask, alphaTest: 0.5, side: THREE.DoubleSide }); continue; }   // painted wayang leather keeps its paint; cut-paper and dusk silhouettes keep only the carving
    if (m.userData.ink) { if (k.line) m.material = inkMat(k); else if (k.shade !== 'toon') m.visible = false; continue; }
    const src = m.material; if (!src || Array.isArray(src)) continue;
    if (src.transparent) { if (hideSoft) m.visible = false; continue; }   // blush, tears, glints keep their own animated material
    if (ch.nyata && k.shade === 'real') continue;   // the realistic human is already made of real skin and cloth
    let t = cache.get(src); if (!t) { t = convert(src, k, src === ch.mats?.skin); cache.set(src, t); }
    m.material = t; if (k.shade === 'holo' || k.shade === 'unlit' || k.shade === 'silhouette' || k.shade === 'ink') m.castShadow = k.shade === 'silhouette' || k.shade === 'unlit';
  }
  // outline: an inverted hull in the style's line colour (re-uses toon outlines when the model already has them)
  const hasInk = meshes.some(m => m.userData.ink);
  if ((k.line || k.shade === 'ink') && !hasInk) {
    const w = k.line || 1.4;
    for (const m of meshes) {
      if (m.userData.lineArt || !m.visible || m.material.transparent && k.shade !== 'holo') continue;
      if (m.material.side === THREE.DoubleSide || /Plane|Shape|Lathe|Tube|Ring/.test(m.geometry.type) || m.geometry.parameters?.openEnded || (m.geometry.parameters?.phiLength ?? 7) < 6.2 || (m.geometry.parameters?.thetaLength ?? 4) < 3.1) continue;   // open shells (hair caps, skirts) would show the hull in front
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const r = m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z); if (r < 0.025) continue;
      const o = new THREE.Mesh(m.geometry, inkMat(k)); o.userData.ink = true; o.castShadow = false;
      o.scale.setScalar(1 + Math.min(0.16, 0.019 * w / Math.max(r, 0.02))); m.add(o); ch.parts.push(o);
    }
  }
}

// the same recipe for a style's own background (latar.js): materials and outlines, no proportions
export function styleGroup(root, id, parts) {
  const k = LOOKS[id]; if (!k) return;
  const meshes = []; root.traverse(o => { if (o.isMesh && !o.userData.ink) meshes.push(o); });
  const cache = new Map();
  for (const m of meshes) {
    if (m.userData.keepMat) continue;
    if (m.userData.lineArt) { m.material = lineMat(k); continue; }
    const src = m.material; if (!src || Array.isArray(src) || src.transparent) continue;
    let t = cache.get(src); if (!t) { t = convert(src, k, false); cache.set(src, t); } m.material = t;
  }
  if (k.line || k.shade === 'ink') {
    const w = k.line || 1.4;
    for (const m of meshes) {
      if (m.userData.keepMat || m.userData.lineArt || m.userData.noLine || m.material.transparent && k.shade !== 'holo') continue;
      if (/Plane|Shape|Lathe|Tube|Ring|Circle/.test(m.geometry.type) || m.geometry.parameters?.openEnded) continue;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const r = m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z); if (r < 0.05) continue;
      const o = new THREE.Mesh(m.geometry, inkMat(k)); o.userData.ink = true; o.castShadow = false;
      o.scale.setScalar(1 + Math.min(0.12, 0.03 * w / Math.max(r, 0.05))); m.add(o); if (parts) parts.push(o);
    }
  }
}
export const lookOf = (id) => LOOKS[id] || null;
