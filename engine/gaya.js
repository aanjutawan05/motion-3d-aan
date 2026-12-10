// gaya.js — video looks for motion-3D aan, applied on the GPU after the 3D scene is drawn, so the same story, camera
// and characters can be shown in many visual styles (paint, sketch, print, poster, screen, old film, neon, miniature...),
// each with a little motion of its own (held frames, jitter, flicker). Separately, a "gerak" (motion) choice changes
// how the picture moves: smooth, stop-motion, choppy animation, handheld shake, old film, breathing zoom or dreamy wobble.
import { THREE } from './core.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const V3 = (h) => new THREE.Color(h);
// parameters (all optional): sat con bri sepia tint/tintAmt post pal(3 colours)/palAmt edge/edgeCol lineOnly paperCol paper
// half halfCell hatch dith grain scan vign pix chroma blur tilt wob flick frame jitter glow invert thermal step(frame hold fps)
const P = {
  asli: {},
  // Berita & dokumenter
  'berita-teks': { con: 1.1, sat: 1.05, vign: 0.3 }, 'warta-lawas': { sat: 0, sepia: 0.5, grain: 0.3, flick: 0.18, frame: 0.6, jitter: 0.6, step: 16 },
  'hitung-mundur': { con: 1.25, chroma: 1.2, vign: 0.3 }, 'kota-monokrom': { sat: 0, con: 1.35, grain: 0.18, step: 18 },
  'investigasi': { sat: 0.55, tint: '#4fa6c9', tintAmt: 0.15, scan: 0.12, vign: 0.45 }, 'montase-merah': { pal: ['#141010', '#c8261e', '#efe4cc'], palAmt: 1, post: 3, con: 1.4, grain: 0.15 },
  'analisis': { sat: 1.1, con: 1.1, edge: 0.35, edgeCol: '#ffe14d' }, 'siaran': { sat: 1.12, con: 1.1, bri: 0.03, vign: 0.2 },
  // Lukisan
  'krayon': { paper: 0.55, paperCol: '#fbf3df', wob: 0.6, post: 6, hatch: 0.3, sat: 1.15, step: 12 }, 'cat-air': { wob: 1, blur: 0.7, edge: 0.3, edgeCol: '#3a3040', paper: 0.6, paperCol: '#fbf6ea', post: 8, sat: 1.1 },
  'cat-minyak': { post: 6, sat: 1.35, con: 1.15, grain: 0.22, wob: 0.35 }, 'sketsa-kota': { edge: 1, edgeCol: '#2a2420', paper: 0.6, paperCol: '#f6efe0', sat: 0.75, hatch: 0.25 },
  'pensil-warna': { hatch: 0.55, paper: 0.5, paperCol: '#fbf6ea', sat: 0.95, edge: 0.4, edgeCol: '#5a4a3a' },
  // Sketsa & papan
  'garis-tunggal': { lineOnly: 1, edgeCol: '#1b1b1e', paperCol: '#f7f4ec', step: 12 }, 'papan-putih': { lineOnly: 1, edgeCol: '#1f3a8a', paperCol: '#fbfbf8', palAmt: 0.15 },
  'papan-kapur': { lineOnly: 1, edgeCol: '#f4f1ea', paperCol: '#21412f', grain: 0.25 }, 'catatan-gambar': { lineOnly: 0.8, edgeCol: '#1b1b1e', paperCol: '#fbf8f0', post: 4, sat: 0.9 },
  'coretan': { lineOnly: 1, edgeCol: '#111111', paperCol: '#ffffff', step: 10 }, 'sketsa-digital': { edge: 0.85, edgeCol: '#222', paper: 0.3, paperCol: '#ffffff', sat: 0.85 },
  'spidol': { post: 5, edge: 0.7, edgeCol: '#151515', paper: 0.45, paperCol: '#fffdf6', sat: 1.2 },
  // Tradisi
  'tinta': { sat: 0, blur: 0.45, edge: 0.55, edgeCol: '#141414', paper: 0.6, paperCol: '#f1ead8', post: 5 }, 'wayang': { pal: ['#120c08', '#a8401a', '#f2b45a'], palAmt: 0.5, post: 6, con: 1.35, sat: 1.3, vign: 0.55, step: 12, grain: 0.08 },
  'cetak-jepang': { post: 6, edge: 0.75, edgeCol: '#2a2420', paper: 0.5, paperCol: '#efe2c4', sat: 0.8, pal: ['#1f3550', '#b5482a', '#efe2c4'], palAmt: 0.35 },
  'gunting-merah': { pal: ['#b0141c', '#d8262e', '#f6ead2'], palAmt: 1, post: 2, step: 10 }, 'lampion': { pal: ['#2a0f05', '#d8641c', '#ffd68a'], palAmt: 0.85, post: 3, vign: 0.7, glow: 0.3 },
  // Cetak
  'kaca-patri': { post: 5, edge: 1.4, edgeCol: '#0c0c0c', sat: 1.6, con: 1.1 }, 'naskah-emas': { pal: ['#3a1c0c', '#c9921e', '#f6e6b8'], palAmt: 0.6, paper: 0.4, paperCol: '#f2e2b8', edge: 0.5, edgeCol: '#5a3010' },
  'duawarna': { half: 0.6, halfCell: 6, pal: ['#2c4bd6', '#ff5a8a', '#fbf4e4'], palAmt: 0.9, post: 3, grain: 0.3, chroma: 2 }, 'raster': { half: 1, halfCell: 5, sat: 0, paper: 0.45, paperCol: '#efe8d6' },
  'cukil-kayu': { dith: 1, pal: ['#1a1410', '#1a1410', '#f2e8d2'], post: 2, edge: 0.6, edgeCol: '#1a1410' }, 'gravir': { hatch: 1, sat: 0, paper: 0.4, paperCol: '#f0e9d8' },
  'sablon': { post: 4, sat: 1.35, pal: ['#1f3a5a', '#e46a3a', '#f4e6c8'], palAmt: 0.55, grain: 0.22 }, 'gores-putih': { hatch: 1, invert: 1, sat: 0 },
  // Poster
  'pop': { half: 0.7, halfCell: 7, post: 4, sat: 1.7, edge: 0.9, edgeCol: '#0a0a0a' }, 'kolase': { sepia: 0.65, paper: 0.5, paperCol: '#eadfc6', grain: 0.3, edge: 0.3 },
  'grafis-tegas': { post: 3, pal: ['#111111', '#e3262e', '#f4f4f2'], palAmt: 0.85, con: 1.3 }, 'judul-jadul': { pal: ['#130c06', '#e2701c', '#f6d48a'], palAmt: 1, post: 2 },
  'deco-emas': { pal: ['#0f0f12', '#c9a24a', '#f2e4c0'], palAmt: 0.85, post: 4, edge: 0.45, edgeCol: '#c9a24a' },
  // Garis & diagram
  'ikon-biru': { post: 3, pal: ['#16325c', '#3a8fd1', '#f4f6f8'], palAmt: 0.8, sat: 0.8 }, 'warna-primer': { post: 3, pal: ['#1a1a1a', '#e3262e', '#f2c94c'], palAmt: 0.6, sat: 1.2 },
  'flat-cerah': { post: 5, sat: 1.25, con: 1.05 }, 'kilat-kontras': { con: 1.6, sat: 0, flick: 0.2, step: 12 }, 'siluet-senja': { pal: ['#0a0a0a', '#0a0a0a', '#ffb03a'], palAmt: 1, post: 2, con: 1.6 },
  'cetak-biru': { lineOnly: 1, edgeCol: '#eaf4ff', paperCol: '#1d4f91', grid: 1 }, 'infografis': { post: 5, sat: 1.1, edge: 0.35, edgeCol: '#24324a' },
  'gambar-teknik': { lineOnly: 1, edgeCol: '#1b2a3a', paperCol: '#f4f6f8', palAmt: 0.2 }, 'garis-hp': { lineOnly: 1, edgeCol: '#111', paperCol: '#ffffff' },
  'mekanik': { post: 4, edge: 0.65, edgeCol: '#1b1b1e', sat: 1.2 }, 'buku-panduan': { lineOnly: 1, edgeCol: '#222', paperCol: '#f2ecd8' },
  'pena-biru': { lineOnly: 1, edgeCol: '#2340a8', paperCol: '#fbfaf5', hatch: 0.3 }, 'diagram': { lineOnly: 0.85, edgeCol: '#16325c', paperCol: '#f6f8fb', post: 4 },
  // Kartun
  'kartun-klasik': { sat: 0, sepia: 0.3, grain: 0.32, edge: 0.65, edgeCol: '#111', flick: 0.18, frame: 0.45, jitter: 0.4, step: 12 }, 'anime-retro': { post: 6, edge: 0.6, edgeCol: '#2a1a2a', sat: 1.2, grain: 0.15, chroma: 1, step: 12 },
  'kartun-angkasa': { post: 5, sat: 1.3, edge: 0.55, edgeCol: '#0f1a24', tint: '#3fd0c9', tintAmt: 0.12 }, 'kartun-vintage': { post: 5, pal: ['#2a3a4a', '#e0884a', '#f4e6c8'], palAmt: 0.45, paper: 0.3, paperCol: '#f4ecd8', step: 12 },
  'komik': { half: 0.4, halfCell: 6, edge: 0.85, edgeCol: '#111', post: 5, sat: 1.1 }, 'manga': { sat: 0, half: 0.5, halfCell: 5, edge: 0.95, edgeCol: '#0a0a0a', post: 3, frame: 0.25 },
  // Game
  'piksel': { pix: 6, post: 6, sat: 1.25, step: 12 }, 'piksel-halus': { pix: 3, tilt: 1, sat: 1.25, glow: 0.25, vign: 0.35 }, 'piksel-besar': { pix: 8, post: 4, sat: 1.55, con: 1.2, step: 10 },
  'acara-tv': { sat: 1.45, con: 1.2, vign: 0.3, glow: 0.3 },
  // Film lama
  'film-bisu': { sat: 0, grain: 0.42, flick: 0.32, frame: 0.65, vign: 0.6, jitter: 0.8, step: 16 }, 'rekaman-misteri': { sat: 0.6, tint: '#e9d46a', tintAmt: 0.25, grain: 0.35, chroma: 1.5, scan: 0.2, blur: 0.2, vign: 0.4 },
  'film-gores': { grain: 0.5, frame: 0.35, sepia: 0.25, flick: 0.25, scratch: 1, jitter: 0.5 }, 'bayangan-ganda': { blur: 0.3, bri: 0.1, sat: 0.55, ghost: 1 },
  // Layar
  'monitor-hijau': { pix: 6, pal: ['#021204', '#2bd65a', '#bfffcf'], palAmt: 1, post: 4, scan: 0.6, glow: 0.4, chroma: 0.6 }, 'presentasi-gelap': { con: 1.3, bri: -0.15, sat: 0.85, vign: 0.65 },
  'layar-bersih': { sat: 1.1, con: 1.05 }, 'hologram': { pal: ['#02121c', '#28c8ff', '#d8fbff'], palAmt: 0.9, glowEdge: 0.6, edgeCol: '#5ae0ff', scan: 0.4, chroma: 1, grid: 0.5 },
  'fokus-tengah': { tilt: 0.6, sat: 1.1 }, 'kotak-hijau': { pix: 10, post: 3, pal: ['#1d6b3a', '#7fc48f', '#ffffff'], palAmt: 0.8, grid: 1 },
  // Cahaya
  'titik-hp': { dith: 1, pal: ['#101010', '#101010', '#f4f1ea'] }, 'sirkuit': { glowEdge: 0.85, edgeCol: '#33ff88', pal: ['#02140a', '#0a3a1e', '#33ff88'], palAmt: 0.6 },
  'titik-cahaya': { half: 1, halfCell: 6, invert: 0, pal: ['#05070f', '#ffb84a', '#fff1c0'], palAmt: 0.9, glow: 0.5 }, 'garis-angin': { glowEdge: 0.65, edgeCol: '#8fd0ff', blur: 0.3, wob: 0.6 },
  'gelombang': { glowEdge: 1, edgeCol: '#33ff66', scan: 0.4, grid: 0.6 }, 'neon': { glowEdge: 1, edgeCol: '#ff4fd8', glow: 0.6, chroma: 1.2 },
  // Miniatur
  'balok': { pix: 5, post: 5, sat: 1.35, con: 1.1, step: 12 }, 'kertas-timbul': { paper: 0.4, paperCol: '#fbf6ea', post: 6, edge: 0.45, edgeCol: '#3a2a20', step: 12 },
  'miniatur': { tilt: 1, sat: 1.4, con: 1.1, step: 15 }, 'lowpoly': { post: 5, sat: 1.25 }, 'studio-bening': { con: 1.2, bri: 0.05, sat: 0.9, vign: 0.4 },
  'pastel': { post: 5, pal: ['#2a2a5a', '#ff6b9a', '#ffe14d'], palAmt: 0.35, sat: 1.35 }, 'buku-bergambar': { post: 6, paper: 0.3, paperCol: '#fbf6ea', sat: 1.12 },
  'dunia-krayon': { hatch: 0.3, paper: 0.3, paperCol: '#fbf3df', wob: 0.35, sat: 1.25, step: 12 },
  // Alat & bukti
  'satelit': { sat: 0.3, tint: '#6ad08a', tintAmt: 0.2, scan: 0.2, grid: 0.6, vign: 0.3 }, 'papan-arsip': { paper: 0.3, paperCol: '#efe6d2', sepia: 0.3 },
  'pindai-laser': { glowEdge: 0.75, edgeCol: '#4fe0ff', dith: 0.4, pal: ['#02060c', '#0a2a3a', '#4fe0ff'], palAmt: 0.7 }, 'lensa-bulat': { vign: 1.4, blur: 0.25, tint: '#d8f0ff', tintAmt: 0.15, circle: 1 },
  'foto-arsip': { bri: 0.15, sepia: 0.25, vign: 0.25, frame: 0.3 }, 'sinar-x': { invert: 1, pal: ['#081830', '#3a8fd1', '#ffb84a'], palAmt: 0.75 },
  'dok-malam': { sat: 0.4, con: 1.2, tint: '#4fd08a', tintAmt: 0.15, scan: 0.2, vign: 0.5 }, 'kamera-panas': { thermal: 1, scan: 0.1 },
  // Data & peta
  'data-rapi': { post: 5, sat: 0.9 }, 'maket': { sat: 0, bri: 0.25, con: 0.8, edge: 0.35, edgeCol: '#8a8f96' }, 'warna-lembut': { post: 6, sat: 1.12 },
  // Horor POV 3D (real: sky preset from pov3d.js, pov: first-person camera, ripple: red force ripple on scares)
  'pov-ikut': { real: 'ikut', pov: 1, ripple: 1, sat: 0.86, con: 1.08, vign: 0.38, grain: 0.07 }, 'pov-senja': { real: 'senja', pov: 1, ripple: 1, sat: 0.84, con: 1.1, vign: 0.42, grain: 0.07 },
  'pov-malam': { real: 'malam', pov: 1, ripple: 1, sat: 0.7, con: 1.12, vign: 0.5, grain: 0.09 }, 'pov-pagi': { real: 'pagi', pov: 1, ripple: 1, sat: 0.8, con: 1.05, vign: 0.32, grain: 0.06 },
  'nyata-senja': { real: 'senja', ripple: 1, sat: 0.88, con: 1.08, vign: 0.35, grain: 0.06 }, 'nyata-malam': { real: 'malam', ripple: 1, sat: 0.72, con: 1.1, vign: 0.45, grain: 0.08 },
  // Malam Lentera (cel): night, lanterns, moon, banded light, ink lines, haze/beams/steam (scene work in cel.js)
  'cel-lentera': { cel: 'lentera', edge: 0.7, edgeCol: '#120c16', sat: 1.08, glow: 0.35, vign: 0.3 }, 'cel-pasar': { cel: 'pasar', edge: 0.65, edgeCol: '#160c10', sat: 1.15, glow: 0.4, vign: 0.25 },
  'cel-bulan': { cel: 'bulan', edge: 0.7, edgeCol: '#0c1020', sat: 0.95, glow: 0.3, vign: 0.35 }, 'cel-kabut': { cel: 'kabut', edge: 0.55, edgeCol: '#141428', sat: 0.95, glow: 0.4, vign: 0.35, blur: 0.15 },
  'peta-jalur': { post: 3, edge: 0.75, edgeCol: '#111', sat: 1.4 }, 'peta-biru': { post: 5, tint: '#8fd0ff', tintAmt: 0.1 }, 'simulasi': { post: 4, glow: 0.4, sat: 1.45 },
};
export const GAYA = [
  ['asli', 'Asli (3D kartun)', 'Asli'],
  ...[['Berita & Dokumenter', 'berita-teks:Berita Teks,warta-lawas:Warta Hitam Putih,hitung-mundur:Hitung Mundur,kota-monokrom:Kota Monokrom,investigasi:Investigasi Biru,montase-merah:Montase Merah Hitam,analisis:Garis Analisis,siaran:Siaran Berita'],
  ['Lukisan', 'krayon:Krayon Dongeng,cat-air:Cat Air,cat-minyak:Cat Minyak Tebal,sketsa-kota:Sketsa Kota,pensil-warna:Pensil Warna'],
  ['Sketsa & Papan', 'garis-tunggal:Garis Tunggal,papan-putih:Papan Putih,papan-kapur:Papan Kapur,catatan-gambar:Catatan Bergambar,coretan:Coretan Hitam,sketsa-digital:Sketsa Digital,spidol:Spidol'],
  ['Tradisi & Kerajinan', 'tinta:Tinta Cina,wayang:Wayang Kulit,cetak-jepang:Cetak Jepang Klasik,gunting-merah:Guntingan Kertas Merah,lampion:Lampion'],
  ['Cetak', 'kaca-patri:Kaca Patri,naskah-emas:Naskah Emas,duawarna:Cetak Dua Warna,raster:Titik Raster,cukil-kayu:Cukil Kayu,gravir:Gravir,sablon:Poster Sablon,gores-putih:Gores Putih'],
  ['Poster & Grafis', 'pop:Pop Art,kolase:Kolase Lawas,grafis-tegas:Grafis Tegas,judul-jadul:Judul Film Jadul,deco-emas:Deco Emas'],
  ['Garis & Diagram', 'ikon-biru:Ikon Biru,warna-primer:Warna Primer,flat-cerah:Flat Cerah,kilat-kontras:Kilat Kontras,siluet-senja:Siluet Senja,cetak-biru:Cetak Biru,infografis:Infografis,gambar-teknik:Gambar Teknik,garis-hp:Garis Hitam Putih,mekanik:Mekanik Warna,buku-panduan:Buku Panduan,pena-biru:Pena Biru,diagram:Diagram Pabrik'],
  ['Kartun', 'kartun-klasik:Kartun Klasik,anime-retro:Anime Retro,kartun-angkasa:Kartun Luar Angkasa,kartun-vintage:Kartun Vintage,komik:Komik,manga:Manga Hitam Putih'],
  ['Game', 'piksel:Piksel Petualangan,piksel-halus:Piksel Halus,piksel-besar:Piksel Besar,acara-tv:Acara TV Meriah'],
  ['Film Lama', 'film-bisu:Film Bisu,rekaman-misteri:Rekaman Misterius,film-gores:Film Tergores,bayangan-ganda:Bayangan Ganda'],
  ['Layar & Teknologi', 'monitor-hijau:Monitor Hijau,presentasi-gelap:Presentasi Gelap,layar-bersih:Layar Bersih,hologram:Hologram,fokus-tengah:Fokus Tengah,kotak-hijau:Kotak Hijau'],
  ['Cahaya & Neon', 'titik-hp:Titik Hitam Putih,sirkuit:Sirkuit,titik-cahaya:Titik Cahaya,garis-angin:Garis Angin,gelombang:Gelombang Hijau,neon:Neon'],
  ['Miniatur 3D', 'balok:Balok Mainan,kertas-timbul:Kertas Timbul,miniatur:Miniatur,lowpoly:Low Poly,studio-bening:Studio Bening,pastel:Pastel 80-an,buku-bergambar:Buku Bergambar,dunia-krayon:Dunia Krayon'],
  ['Alat & Bukti', 'satelit:Citra Satelit,papan-arsip:Papan Arsip,pindai-laser:Pindai Laser,lensa-bulat:Lensa Bulat,foto-arsip:Foto Arsip,sinar-x:Sinar X,dok-malam:Dokumenter Malam,kamera-panas:Kamera Panas'],
  ['Horor POV 3D', 'pov-ikut:POV Horor (ikut waktu cerita),pov-senja:POV Horor Senja,pov-malam:POV Horor Malam,pov-pagi:POV Pagi Mencekam,nyata-senja:Sinematik Nyata Senja,nyata-malam:Sinematik Nyata Malam'],
  ['Malam Lentera (cel)', 'cel-lentera:Malam Lentera,cel-pasar:Pasar Malam Beruap,cel-bulan:Cahaya Bulan,cel-kabut:Kabut Lentera'],
  ['Data & Peta', 'data-rapi:Data Rapi,maket:Maket Putih,warna-lembut:Warna Lembut,peta-jalur:Peta Jalur,peta-biru:Peta Biru,simulasi:Simulasi Cerah'],
  ].flatMap(([kat, list]) => list.split(',').map(x => { const [id, nama] = x.split(':'); return [id, nama, kat]; })),
];
export const gayaOf = (id) => P[id] || {};
// the Horor POV 3D looks also change the 3D scene (sky, sun, materials, camera): see pov3d.js
export const realOf = (id) => (P[id] && P[id].real) ? P[id] : null;
export const REAL_IDS = Object.keys(P).filter(k => P[k].real);
// the Malam Lentera (cel) looks light the whole scene at night: see cel.js
export const celOf = (id) => (P[id] && P[id].cel) ? P[id] : null;
export const CEL_IDS = Object.keys(P).filter(k => P[k].cel);
// motion: how the picture moves, on top of any look
export const GERAK = { ikut: 'Ikut gaya', halus: 'Halus (normal)', stopmotion: 'Stop-motion (12 fps)', patah: 'Animasi patah-patah (8 fps)', goyang: 'Kamera goyang', film: 'Film lawas', napas: 'Zoom pelan (napas)', mimpi: 'Mimpi bergelombang' };
const MOVE = { halus: { step: 0, jitter: 0, wob: 0, flick: 0 }, stopmotion: { step: 12 }, patah: { step: 8, jitter: 0.3 }, goyang: { jitter: 1.4 }, film: { step: 16, jitter: 0.8, flick: 0.25, grain: 0.25 }, napas: { zoom: 1 }, mimpi: { wob: 1.3, blur: 0.25 } };
const withMove = (id, g) => Object.assign({}, P[id] || {}, MOVE[g] || {});

const FRAG = `
uniform sampler2D tDiffuse; uniform vec2 res; uniform float time; uniform float bars;
uniform float shade, zoom, sat, con, bri, sepia, tintAmt, post, palAmt, edge, lineOnly, paper, halftone, halfCell, hatch, dith, grain, scan, vign, pix, chroma, blur, tilt, wob, flick, frame, jitter, glow, glowEdge, invert, thermal, grid, scratch, ghost, circle, ripple, rippleAge;
uniform vec3 tint, palA, palB, palC, edgeCol, paperCol;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 grad3(float t){ return t < 0.5 ? mix(palA, palB, t * 2.0) : mix(palB, palC, t * 2.0 - 1.0); }
vec3 therm(float t){ vec3 a = vec3(0.02,0.0,0.15), b = vec3(0.45,0.0,0.6), c = vec3(0.95,0.2,0.1), d = vec3(1.0,0.85,0.1), e = vec3(1.0,1.0,0.9);
  return t < 0.25 ? mix(a,b,t*4.0) : t < 0.5 ? mix(b,c,(t-0.25)*4.0) : t < 0.75 ? mix(c,d,(t-0.5)*4.0) : mix(d,e,(t-0.75)*4.0); }
vec3 samp(vec2 uv){ vec3 c = texture2D(tDiffuse, uv).rgb; if (chroma > 0.0) { vec2 o = vec2(chroma / res.x, 0.0); c.r = texture2D(tDiffuse, uv + o).r; c.b = texture2D(tDiffuse, uv - o).b; } return c; }
void main(){
  vec2 uv = vUv;
  if (zoom > 0.0) uv = 0.5 + (uv - 0.5) / (1.0 + zoom * (0.035 + 0.035 * sin(time * 0.45)));
  if (jitter > 0.0) uv += (vec2(hash(vec2(floor(time*16.0), 1.0)), hash(vec2(floor(time*16.0), 2.0))) - 0.5) * 0.004 * jitter;
  if (wob > 0.0) uv += wob * vec2(sin(uv.y * 38.0 + time * 1.6), cos(uv.x * 34.0 + time * 1.3)) * 0.0022;
  if (pix > 0.0) uv = (floor(uv * res / pix) + 0.5) * pix / res;
  float ring = 0.0;
  if (ripple > 0.0 && rippleAge >= 0.0 && rippleAge < 1.0) { vec2 q = (vUv - vec2(0.5, 0.55)) * vec2(res.x / res.y, 1.0); float dd = length(q), rr = rippleAge * 0.95;
    ring = exp(-pow((dd - rr) * 16.0, 2.0)) * (1.0 - rippleAge); uv -= normalize(q + 1e-5) * ring * 0.018 * ripple; }
  vec3 c = samp(uv);
  float br = blur + tilt * smoothstep(0.18, 0.45, abs(uv.y - 0.5));
  if (br > 0.0) { vec3 acc = c; float r = br * 3.0; for (int i = 0; i < 8; i++) { float a = float(i) * 0.785; acc += samp(uv + vec2(cos(a), sin(a)) * r / res); } c = acc / 9.0; }
  if (ghost > 0.0) c = max(c, samp(uv + vec2(0.06, -0.03)) * 0.7);
  // edges (Sobel on brightness)
  float e = 0.0;
  if (edge + lineOnly + glowEdge > 0.0) { vec2 px = 1.2 / res; float tl = lum(samp(uv + px*vec2(-1,1))), t0 = lum(samp(uv + px*vec2(0,1))), tr = lum(samp(uv + px*vec2(1,1))), l = lum(samp(uv + px*vec2(-1,0))), r = lum(samp(uv + px*vec2(1,0))), bl = lum(samp(uv + px*vec2(-1,-1))), b0 = lum(samp(uv + px*vec2(0,-1))), brr = lum(samp(uv + px*vec2(1,-1)));
    float gx = -tl - 2.0*l - bl + tr + 2.0*r + brr, gy = tl + 2.0*t0 + tr - bl - 2.0*b0 - brr; e = smoothstep(0.12, 0.45, length(vec2(gx, gy))); }
  float L = lum(c);
  c = mix(c, vec3(dot(c, vec3(0.393,0.769,0.189)), dot(c, vec3(0.349,0.686,0.168)), dot(c, vec3(0.272,0.534,0.131))), sepia);
  c = mix(vec3(lum(c)), c, sat); c = (c - 0.5) * con + 0.5 + bri; c = mix(c, c * tint * 1.6, tintAmt);
  if (invert > 0.5) { c = 1.0 - c; L = 1.0 - L; }
  if (thermal > 0.0) c = mix(c, therm(clamp(L * 1.1, 0.0, 1.0)), thermal);
  if (palAmt > 0.0) c = mix(c, grad3(clamp(lum(c), 0.0, 1.0)), palAmt);
  if (post > 0.0) c = floor(c * post + 0.5) / post;
  // keep depth: posterizing and palettes flatten light and shadow; give back some of the original shading so faces,
  // folds and distance still read (shade = how much), then a fine paper/film tooth so no area is a dead flat fill
  if (shade > 0.0) { float Lc = lum(c); c *= mix(1.0, clamp((L + 0.06) / (Lc + 0.06), 0.55, 1.6), shade); c += (hash(gl_FragCoord.xy * 0.5 + 3.1) - 0.5) * 0.035 * shade; }
  vec2 fc = gl_FragCoord.xy;
  if (halftone > 0.0) { float ang = 0.785; vec2 q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * fc / halfCell; vec2 cell = fract(q) - 0.5; float rad = sqrt(clamp(1.0 - lum(c), 0.0, 1.0)) * 0.62; float dot_ = 1.0 - smoothstep(rad - 0.08, rad + 0.08, length(cell)); c = mix(c, mix(vec3(1.0, 0.98, 0.94), c * 0.35, dot_), halftone); }
  if (hatch > 0.0) { float h = 1.0; float v = lum(c); if (v < 0.75 && mod(fc.x + fc.y, 7.0) < 1.2) h = 0.25; if (v < 0.5 && mod(fc.x - fc.y, 7.0) < 1.2) h = 0.2; if (v < 0.3 && mod(fc.x, 5.0) < 1.0) h = 0.15; c = mix(c, c * h + (1.0 - h) * 0.0, hatch * 0.8); }
  if (dith > 0.0) { int x = int(mod(fc.x, 4.0)), y = int(mod(fc.y, 4.0)); float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
    float th = 0.0; for (int i = 0; i < 16; i++) if (i == y * 4 + x) th = m[i]; th = (th + 0.5) / 16.0; c = mix(c, lum(c) > th ? palC : palA, dith); }
  if (lineOnly > 0.0) c = mix(c, mix(paperCol, edgeCol, e), lineOnly);
  else if (edge > 0.0) c = mix(c, edgeCol, e * clamp(edge, 0.0, 1.0));
  if (glowEdge > 0.0) c = mix(c, c * 0.12 + edgeCol * e * 1.6, glowEdge);
  if (glow > 0.0) c += glow * pow(max(c - 0.6, 0.0), vec3(1.5)) * 1.5;
  if (paper > 0.0) { float n = hash(floor(fc / 2.0)) * 0.08; c = mix(c, c * paperCol * (1.0 - n) + (1.0 - paperCol) * 0.0, paper * 0.55) + paper * 0.04 * n; }
  if (grid > 0.0) { float gl = step(mod(fc.x, 32.0), 1.0) + step(mod(fc.y, 32.0), 1.0); c = mix(c, edgeCol.r + edgeCol.g + edgeCol.b > 0.1 ? edgeCol : vec3(1.0), gl * 0.18 * grid); }
  if (scan > 0.0) c *= 1.0 - scan * 0.35 * step(1.0, mod(fc.y, 3.0));
  if (grain > 0.0) c += (hash(fc + floor(time * 24.0)) - 0.5) * grain * 0.35;
  if (scratch > 0.0) { float sx = hash(vec2(floor(time * 12.0), 7.0)); if (abs(vUv.x - sx) < 0.0015) c = mix(c, vec3(0.95), 0.6); }
  if (flick > 0.0) c *= 1.0 - flick * 0.25 * hash(vec2(floor(time * 12.0), 3.0));
  if (ring > 0.0) c = mix(c, vec3(0.9, 0.06, 0.05), clamp(ring * 0.42 * ripple, 0.0, 0.6));
  if (ripple > 0.0 && rippleAge >= 0.0 && rippleAge < 1.0) c = mix(c, c * vec3(1.25, 0.55, 0.5), (1.0 - rippleAge) * 0.25 * ripple * smoothstep(0.2, 0.75, length(vUv - 0.5)));
  vec2 d = vUv - 0.5;
  if (circle > 0.0) c *= smoothstep(0.48, 0.44, length(d * vec2(res.x / res.y, 1.0)) );
  if (vign > 0.0) c *= 1.0 - vign * smoothstep(0.25, 0.8, length(d * vec2(1.0, 0.75)));
  if (frame > 0.0) { float f = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x) * smoothstep(0.0, 0.025, vUv.y) * smoothstep(1.0, 0.975, vUv.y); c *= mix(1.0, f, frame); }
  if (bars > 0.0 && (vUv.y < bars || vUv.y > 1.0 - bars)) c = vec3(0.0);   // cinematic letterbox (video mode)
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
const KEYS = ['shade', 'zoom', 'sat', 'con', 'bri', 'sepia', 'tintAmt', 'post', 'palAmt', 'edge', 'lineOnly', 'paper', 'halftone', 'halfCell', 'hatch', 'dith', 'grain', 'scan', 'vign', 'pix', 'chroma', 'blur', 'tilt', 'wob', 'flick', 'frame', 'jitter', 'glow', 'glowEdge', 'invert', 'thermal', 'grid', 'scratch', 'ghost', 'circle', 'ripple'];
const DEF = { sat: 1, con: 1, halfCell: 6 };
export function makeStylePass(W, H) {
  const uniforms = { tDiffuse: { value: null }, res: { value: new THREE.Vector2(W, H) }, time: { value: 0 }, tint: { value: V3('#ffffff') }, palA: { value: V3('#000000') }, palB: { value: V3('#808080') }, palC: { value: V3('#ffffff') }, edgeCol: { value: V3('#000000') }, paperCol: { value: V3('#ffffff') } };
  for (const k of KEYS) uniforms[k] = { value: DEF[k] ?? 0 };
  uniforms.rippleAge = { value: -1 }; uniforms.bars = { value: 0 };
  const pass = new ShaderPass({ uniforms, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: FRAG });
  let cur = null; const U = pass.uniforms;   // ShaderPass clones the uniforms: set the pass's own copies
  pass.setGaya = (id, t, gerak) => {
    const p = withMove(id, gerak), key = id + '|' + (gerak || '');
    pass.enabled = (!!id && id !== 'asli') || ['goyang', 'film', 'napas', 'mimpi', 'patah'].includes(gerak); U.time.value = t || 0;
    if (cur === key) return; cur = key;
    for (const k of KEYS) U[k].value = (k === 'halftone' ? p.half : p[k]) ?? DEF[k] ?? 0;
    // styles that flatten colour (posterize, palette, dither) get some depth back unless they set shade themselves
    if (p.shade == null) U.shade.value = p.lineOnly ? 0 : (p.post || p.palAmt || p.dith) ? 0.45 : 0.15;
    U.tint.value.set(p.tint || '#ffffff'); U.edgeCol.value.set(p.edgeCol || '#000000'); U.paperCol.value.set(p.paperCol || '#ffffff');
    const pal = p.pal || ['#000000', '#808080', '#ffffff']; U.palA.value.set(pal[0]); U.palB.value.set(pal[1]); U.palC.value.set(pal[2]);
    if (!p.pal && p.dith) { U.palA.value.set('#000000'); U.palC.value.set('#ffffff'); }
  };
  pass.enabled = false;
  return pass;
}
// a style's frame hold ("on twos"): 12 fps for crayon, clay and cartoons, 16 for old film
export const holdT = (id, t, gerak) => { const s = withMove(id, gerak).step; return s ? Math.floor(t * s) / s : t; };
