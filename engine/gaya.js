// gaya.js — video looks for motion-3D aan, applied on the GPU after the 3D scene is drawn, so the same story, camera
// and characters can be shown in many visual styles. The style names follow the Lemo-Opuscar style library
// (github.com/lemomo-ai/lemo-opuscar, by Lemomo / LemoLab); the looks here are our own approximations written for
// this engine (no Lemo-Opuscar code or docs are copied): a 3D cartoon seen through each style's colour, line, print,
// screen or film treatment, plus a little of its motion (held frames, jitter, flicker).
import { THREE } from './core.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const V3 = (h) => new THREE.Color(h);
// parameters (all optional): sat con bri sepia tint/tintAmt post pal(3 colours)/palAmt edge/edgeCol lineOnly paperCol paper
// half halfCell hatch dith grain scan vign pix chroma blur tilt wob flick frame jitter glow invert thermal step(frame hold fps)
const P = {
  asli: {},
  // Edit & Documentary
  'caption-news': { con: 1.1, sat: 1.05, vign: 0.3 }, newsreel: { sat: 0, sepia: 0.5, grain: 0.3, flick: 0.18, frame: 0.6, jitter: 0.6, step: 16 },
  countdown: { con: 1.25, chroma: 1.2, vign: 0.3 }, 'city-symphony': { sat: 0, con: 1.35, grain: 0.18, step: 18 },
  'visual-investigation': { sat: 0.55, tint: '#4fa6c9', tintAmt: 0.15, scan: 0.12, vign: 0.45 }, 'kino-montage': { pal: ['#141010', '#c8261e', '#efe4cc'], palAmt: 1, post: 3, con: 1.4, grain: 0.15 },
  telestrator: { sat: 1.1, con: 1.1, edge: 0.35, edgeCol: '#ffe14d' }, 'news-package': { sat: 1.12, con: 1.1, bri: 0.03, vign: 0.2 },
  // Painting & Illustration
  'crayon-book': { paper: 0.55, paperCol: '#fbf3df', wob: 0.6, post: 6, hatch: 0.3, sat: 1.15, step: 12 }, watercolor: { wob: 1, blur: 0.7, edge: 0.3, edgeCol: '#3a3040', paper: 0.6, paperCol: '#fbf6ea', post: 8, sat: 1.1 },
  impasto: { post: 6, sat: 1.35, con: 1.15, grain: 0.22, wob: 0.35 }, 'urban-sketch': { edge: 1, edgeCol: '#2a2420', paper: 0.6, paperCol: '#f6efe0', sat: 0.75, hatch: 0.25 },
  'colored-pencil': { hatch: 0.55, paper: 0.5, paperCol: '#fbf6ea', sat: 0.95, edge: 0.4, edgeCol: '#5a4a3a' },
  // Sketch & Board
  'one-line': { lineOnly: 1, edgeCol: '#1b1b1e', paperCol: '#f7f4ec', step: 12 }, whiteboard: { lineOnly: 1, edgeCol: '#1f3a8a', paperCol: '#fbfbf8', palAmt: 0.15 },
  chalkboard: { lineOnly: 1, edgeCol: '#f4f1ea', paperCol: '#21412f', grain: 0.25 }, sketchnote: { lineOnly: 0.8, edgeCol: '#1b1b1e', paperCol: '#fbf8f0', post: 4, sat: 0.9 },
  'stick-explainer': { lineOnly: 1, edgeCol: '#111111', paperCol: '#ffffff', step: 10 }, 'ipad-sketch': { edge: 0.85, edgeCol: '#222', paper: 0.3, paperCol: '#ffffff', sat: 0.85 },
  'marker-paper': { post: 5, edge: 0.7, edgeCol: '#151515', paper: 0.45, paperCol: '#fffdf6', sat: 1.2 },
  // Traditional Crafts
  'ink-wash': { sat: 0, blur: 0.45, edge: 0.55, edgeCol: '#141414', paper: 0.6, paperCol: '#f1ead8', post: 5 }, 'shadow-puppet': { pal: ['#120c08', '#a8401a', '#f2b45a'], palAmt: 1, post: 2, con: 2, vign: 0.5, step: 12 },
  ukiyoe: { post: 6, edge: 0.75, edgeCol: '#2a2420', paper: 0.5, paperCol: '#efe2c4', sat: 0.8, pal: ['#1f3550', '#b5482a', '#efe2c4'], palAmt: 0.35 },
  'papercut-red': { pal: ['#b0141c', '#d8262e', '#f6ead2'], palAmt: 1, post: 2, step: 10 }, 'paper-lantern': { pal: ['#2a0f05', '#d8641c', '#ffd68a'], palAmt: 0.85, post: 3, vign: 0.7, glow: 0.3 },
  // Print & Printmaking
  'stained-glass': { post: 5, edge: 1.4, edgeCol: '#0c0c0c', sat: 1.6, con: 1.1 }, 'gilded-illumination': { pal: ['#3a1c0c', '#c9921e', '#f6e6b8'], palAmt: 0.6, paper: 0.4, paperCol: '#f2e2b8', edge: 0.5, edgeCol: '#5a3010' },
  risograph: { half: 0.6, halfCell: 6, pal: ['#2c4bd6', '#ff5a8a', '#fbf4e4'], palAmt: 0.9, post: 3, grain: 0.3, chroma: 2 }, 'halftone-dossier': { half: 1, halfCell: 5, sat: 0, paper: 0.45, paperCol: '#efe8d6' },
  woodcut: { dith: 1, pal: ['#1a1410', '#1a1410', '#f2e8d2'], post: 2, edge: 0.6, edgeCol: '#1a1410' }, engraving: { hatch: 1, sat: 0, paper: 0.4, paperCol: '#f0e9d8' },
  'silkscreen-poster': { post: 4, sat: 1.35, pal: ['#1f3a5a', '#e46a3a', '#f4e6c8'], palAmt: 0.55, grain: 0.22 }, 'printed-long-take': { hatch: 1, invert: 1, sat: 0 },
  // Graphic & Type
  'pop-art': { half: 0.7, halfCell: 7, post: 4, sat: 1.7, edge: 0.9, edgeCol: '#0a0a0a' }, 'vintage-collage': { sepia: 0.65, paper: 0.5, paperCol: '#eadfc6', grain: 0.3, edge: 0.3 },
  'swiss-motion': { post: 3, pal: ['#111111', '#e3262e', '#f4f4f2'], palAmt: 0.85, con: 1.3 }, 'spy-titles': { pal: ['#130c06', '#e2701c', '#f6d48a'], palAmt: 1, post: 2 },
  'art-deco': { pal: ['#0f0f12', '#c9a24a', '#f2e4c0'], palAmt: 0.85, post: 4, edge: 0.45, edgeCol: '#c9a24a' },
  // Line Diagrams
  'pictogram-motion': { post: 3, pal: ['#16325c', '#3a8fd1', '#f4f6f8'], palAmt: 0.8, sat: 0.8 }, 'bauhaus-shapes': { post: 3, pal: ['#1a1a1a', '#e3262e', '#f2c94c'], palAmt: 0.6, sat: 1.2 },
  'flat-space-explainer': { post: 5, sat: 1.25, con: 1.05 }, 'text-flash-cuts': { con: 1.6, sat: 0, flick: 0.2, step: 12 }, 'silhouette-rhythm': { pal: ['#0a0a0a', '#0a0a0a', '#ffb03a'], palAmt: 1, post: 2, con: 1.6 },
  blueprint: { lineOnly: 1, edgeCol: '#eaf4ff', paperCol: '#1d4f91', grid: 1 }, 'iso-infographic': { post: 5, sat: 1.1, edge: 0.35, edgeCol: '#24324a' },
  teardown: { lineOnly: 1, edgeCol: '#1b2a3a', paperCol: '#f4f6f8', palAmt: 0.2 }, 'hardcore-info': { lineOnly: 1, edgeCol: '#111', paperCol: '#ffffff' },
  'precise-mechanism': { post: 4, edge: 0.65, edgeCol: '#1b1b1e', sat: 1.2 }, 'instruction-manual': { lineOnly: 1, edgeCol: '#222', paperCol: '#f2ecd8' },
  'pen-plotter': { lineOnly: 1, edgeCol: '#2340a8', paperCol: '#fbfaf5', hatch: 0.3 }, 'assembly-line-diagram': { lineOnly: 0.85, edgeCol: '#16325c', paperCol: '#f6f8fb', post: 4 },
  // Cartoons
  'rubber-hose': { sat: 0, sepia: 0.3, grain: 0.32, edge: 0.65, edgeCol: '#111', flick: 0.18, frame: 0.45, jitter: 0.4, step: 12 }, 'cel-anime-80s': { post: 6, edge: 0.6, edgeCol: '#2a1a2a', sat: 1.2, grain: 0.15, chroma: 1, step: 12 },
  'scifi-toon': { post: 5, sat: 1.3, edge: 0.55, edgeCol: '#0f1a24', tint: '#3fd0c9', tintAmt: 0.12 }, 'midcentury-toon': { post: 5, pal: ['#2a3a4a', '#e0884a', '#f4e6c8'], palAmt: 0.45, paper: 0.3, paperCol: '#f4ecd8', step: 12 },
  'comic-history': { half: 0.4, halfCell: 6, edge: 0.85, edgeCol: '#111', post: 5, sat: 1.1 }, 'manga-panels': { sat: 0, half: 0.5, halfCell: 5, edge: 0.95, edgeCol: '#0a0a0a', post: 3, frame: 0.25 },
  // Games
  'pixel-rpg': { pix: 6, post: 6, sat: 1.25, step: 12 }, 'hd-2d': { pix: 3, tilt: 1, sat: 1.25, glow: 0.25, vign: 0.35 }, microgame: { pix: 8, post: 4, sat: 1.55, con: 1.2, step: 10 },
  'game-show': { sat: 1.45, con: 1.2, vign: 0.3, glow: 0.3 },
  // Film & Tape
  'silent-film': { sat: 0, grain: 0.42, flick: 0.32, frame: 0.65, vign: 0.6, jitter: 0.8, step: 16 }, backrooms: { sat: 0.6, tint: '#e9d46a', tintAmt: 0.25, grain: 0.35, chroma: 1.5, scan: 0.2, blur: 0.2, vign: 0.4 },
  'scratch-film': { grain: 0.5, frame: 0.35, sepia: 0.25, flick: 0.25, scratch: 1, jitter: 0.5 }, 'double-exposure': { blur: 0.3, bri: 0.1, sat: 0.55, ghost: 1 },
  // Screens & Interfaces
  'ascii-crt': { pix: 6, pal: ['#021204', '#2bd65a', '#bfffcf'], palAmt: 1, post: 4, scan: 0.6, glow: 0.4, chroma: 0.6 }, 'dark-keynote': { con: 1.3, bri: -0.15, sat: 0.85, vign: 0.65 },
  'living-screencast': { sat: 1.1, con: 1.05 }, 'hologram-hud': { pal: ['#02121c', '#28c8ff', '#d8fbff'], palAmt: 0.9, glowEdge: 0.6, edgeCol: '#5ae0ff', scan: 0.4, chroma: 1, grid: 0.5 },
  'desktop-flythrough': { tilt: 0.6, sat: 1.1 }, spreadsheet: { pix: 10, post: 3, pal: ['#1d6b3a', '#7fc48f', '#ffffff'], palAmt: 0.8, grid: 1 },
  // Light & Lines
  'one-bit-dither': { dith: 1, pal: ['#101010', '#101010', '#f4f1ea'] }, 'circuit-board': { glowEdge: 0.85, edgeCol: '#33ff88', pal: ['#02140a', '#0a3a1e', '#33ff88'], palAmt: 0.6 },
  'firefly-pointillism': { half: 1, halfCell: 6, invert: 0, pal: ['#05070f', '#ffb84a', '#fff1c0'], palAmt: 0.9, glow: 0.5 }, 'flow-field': { glowEdge: 0.65, edgeCol: '#8fd0ff', blur: 0.3, wob: 0.6 },
  'oscilloscope-math': { glowEdge: 1, edgeCol: '#33ff66', scan: 0.4, grid: 0.6 }, 'neon-tubes': { glowEdge: 1, edgeCol: '#ff4fd8', glow: 0.6, chroma: 1.2 },
  // 3D & Miniature
  'brick-toy': { pix: 5, post: 5, sat: 1.35, con: 1.1, step: 12 }, 'paper-popup': { paper: 0.4, paperCol: '#fbf6ea', post: 6, edge: 0.45, edgeCol: '#3a2a20', step: 12 },
  'tilt-shift': { tilt: 1, sat: 1.4, con: 1.1, step: 15 }, 'lowpoly-island': { post: 5, sat: 1.25 }, 'glass-product': { con: 1.2, bri: 0.05, sat: 0.9, vign: 0.4 },
  'memphis-diorama': { post: 5, pal: ['#2a2a5a', '#ff6b9a', '#ffe14d'], palAmt: 0.35, sat: 1.35 }, 'isometric-picture-book': { post: 6, paper: 0.3, paperCol: '#fbf6ea', sat: 1.12 },
  'crayon-world': { hatch: 0.3, paper: 0.3, paperCol: '#fbf3df', wob: 0.35, sat: 1.25, step: 12 },
  // Instruments & Evidence
  'satellite-briefing': { sat: 0.3, tint: '#6ad08a', tintAmt: 0.2, scan: 0.2, grid: 0.6, vign: 0.3 }, 'briefing-board': { paper: 0.3, paperCol: '#efe6d2', sepia: 0.3 },
  'lidar-survey': { glowEdge: 0.75, edgeCol: '#4fe0ff', dith: 0.4, pal: ['#02060c', '#0a2a3a', '#4fe0ff'], palAmt: 0.7 }, microscope: { vign: 1.4, blur: 0.25, tint: '#d8f0ff', tintAmt: 0.15, circle: 1 },
  'archive-lighttable': { bri: 0.15, sepia: 0.25, vign: 0.25, frame: 0.3 }, 'security-xray': { invert: 1, pal: ['#081830', '#3a8fd1', '#ffb84a'], palAmt: 0.75 },
  'dark-documentary': { sat: 0.4, con: 1.2, tint: '#4fd08a', tintAmt: 0.15, scan: 0.2, vign: 0.5 }, 'thermal-camera': { thermal: 1, scan: 0.1 },
  // Data & Maps
  dataviz: { post: 5, sat: 0.9 }, 'white-model': { sat: 0, bri: 0.25, con: 0.8, edge: 0.35, edgeCol: '#8a8f96' }, 'data-physical': { post: 6, sat: 1.12 },
  'transit-map': { post: 3, edge: 0.75, edgeCol: '#111', sat: 1.4 }, 'map-explainer': { post: 5, tint: '#8fd0ff', tintAmt: 0.1 }, 'pip-simulation': { post: 4, glow: 0.4, sat: 1.45 },
};
export const GAYA = [
  ['asli', 'Asli (3D kartun)', 'Asli'],
  ...[['Edit & Dokumenter', 'caption-news:Caption News,newsreel:Newsreel 1920-an,countdown:Countdown Split-screen,city-symphony:City Symphony,visual-investigation:Investigasi Visual,kino-montage:Montase Konstruktivis,telestrator:Telestrator Olahraga,news-package:Paket Berita TV'],
  ['Lukisan & Ilustrasi', 'crayon-book:Buku Krayon,watercolor:Cat Air,impasto:Lukisan Minyak Impasto,urban-sketch:Sketsa Pena & Cat,colored-pencil:Pensil Warna'],
  ['Sketsa & Papan', 'one-line:Satu Garis,whiteboard:Papan Tulis Putih,chalkboard:Papan Kapur,sketchnote:Sketchnote,stick-explainer:Stick-figure,ipad-sketch:Sketsa Tablet,marker-paper:Spidol di Kertas'],
  ['Kerajinan Tradisional', 'ink-wash:Lukisan Tinta,shadow-puppet:Wayang Bayangan,ukiyoe:Ukiyo-e,papercut-red:Kertas Gunting Merah,paper-lantern:Lampion Kertas'],
  ['Cetak & Grafis Cetak', 'stained-glass:Kaca Patri,gilded-illumination:Iluminasi Emas,risograph:Risograf,halftone-dossier:Halftone Dosir,woodcut:Cetak Kayu,engraving:Gravir Tembaga,silkscreen-poster:Poster Sablon,printed-long-take:Scratchboard'],
  ['Grafis & Tipografi', 'pop-art:Pop Art,vintage-collage:Kolase Vintage,swiss-motion:Swiss Motion,spy-titles:Judul Film Mata-mata 60-an,art-deco:Art Deco'],
  ['Diagram Garis', 'pictogram-motion:Piktogram,bauhaus-shapes:Bentuk Bauhaus,flat-space-explainer:Penjelas Datar,text-flash-cuts:Potongan Kilat,silhouette-rhythm:Siluet Ritmis,blueprint:Cetak Biru,iso-infographic:Infografis Isometrik,teardown:Bongkar Komponen,hardcore-info:Potongan Garis,precise-mechanism:Mekanisme Berwarna,instruction-manual:Buku Petunjuk,pen-plotter:Pen Plotter,assembly-line-diagram:Diagram Lini Rakit'],
  ['Kartun', 'rubber-hose:Kartun 1930-an,cel-anime-80s:Anime Cel 80-an,scifi-toon:Kartun Sci-fi,midcentury-toon:Kartun Mid-century,comic-history:Komik Sejarah,manga-panels:Panel Manga'],
  ['Game', 'pixel-rpg:RPG Piksel 16-bit,hd-2d:Piksel 2.5D,microgame:Microgame,game-show:Acara Kuis'],
  ['Film & Pita', 'silent-film:Film Bisu,backrooms:Found Footage,scratch-film:Film Tergores,double-exposure:Eksposur Ganda'],
  ['Layar & Antarmuka', 'ascii-crt:Terminal CRT,dark-keynote:Keynote Gelap,living-screencast:Screencast,hologram-hud:Hologram HUD,desktop-flythrough:Terbang di Meja,spreadsheet:Spreadsheet'],
  ['Cahaya & Garis', 'one-bit-dither:Dither 1-bit,circuit-board:Papan Sirkuit,firefly-pointillism:Titik Kunang-kunang,flow-field:Garis Angin,oscilloscope-math:Osiloskop,neon-tubes:Tabung Neon'],
  ['3D & Miniatur', 'brick-toy:Mainan Balok,paper-popup:Buku Pop-up,tilt-shift:Miniatur Tilt-shift,lowpoly-island:Pulau Low-poly,glass-product:Render Kaca,memphis-diorama:Diorama Memphis,isometric-picture-book:Buku Isometrik,crayon-world:Dunia Krayon 3D'],
  ['Instrumen & Bukti', 'satellite-briefing:Citra Satelit,briefing-board:Papan Briefing,lidar-survey:Survei LiDAR,microscope:Mikroskop,archive-lighttable:Meja Arsip,security-xray:X-ray Keamanan,dark-documentary:Dokumenter Radar,thermal-camera:Kamera Termal'],
  ['Data & Peta', 'dataviz:Data Storytelling,white-model:Maket Putih,data-physical:Data Fisik,transit-map:Peta Transit,map-explainer:Peta 3D,pip-simulation:Simulasi Blob'],
  ].flatMap(([kat, list]) => list.split(',').map(x => { const [id, nama] = x.split(':'); return [id, nama, kat]; })),
];
export const gayaOf = (id) => P[id] || {};

const FRAG = `
uniform sampler2D tDiffuse; uniform vec2 res; uniform float time;
uniform float sat, con, bri, sepia, tintAmt, post, palAmt, edge, lineOnly, paper, halftone, halfCell, hatch, dith, grain, scan, vign, pix, chroma, blur, tilt, wob, flick, frame, jitter, glow, glowEdge, invert, thermal, grid, scratch, ghost, circle;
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
  if (jitter > 0.0) uv += (vec2(hash(vec2(floor(time*16.0), 1.0)), hash(vec2(floor(time*16.0), 2.0))) - 0.5) * 0.004 * jitter;
  if (wob > 0.0) uv += wob * vec2(sin(uv.y * 38.0 + time * 1.6), cos(uv.x * 34.0 + time * 1.3)) * 0.0022;
  if (pix > 0.0) uv = (floor(uv * res / pix) + 0.5) * pix / res;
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
  vec2 d = vUv - 0.5;
  if (circle > 0.0) c *= smoothstep(0.48, 0.44, length(d * vec2(res.x / res.y, 1.0)) );
  if (vign > 0.0) c *= 1.0 - vign * smoothstep(0.25, 0.8, length(d * vec2(1.0, 0.75)));
  if (frame > 0.0) { float f = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x) * smoothstep(0.0, 0.025, vUv.y) * smoothstep(1.0, 0.975, vUv.y); c *= mix(1.0, f, frame); }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
const KEYS = ['sat', 'con', 'bri', 'sepia', 'tintAmt', 'post', 'palAmt', 'edge', 'lineOnly', 'paper', 'halftone', 'halfCell', 'hatch', 'dith', 'grain', 'scan', 'vign', 'pix', 'chroma', 'blur', 'tilt', 'wob', 'flick', 'frame', 'jitter', 'glow', 'glowEdge', 'invert', 'thermal', 'grid', 'scratch', 'ghost', 'circle'];
const DEF = { sat: 1, con: 1, halfCell: 6 };
export function makeStylePass(W, H) {
  const uniforms = { tDiffuse: { value: null }, res: { value: new THREE.Vector2(W, H) }, time: { value: 0 }, tint: { value: V3('#ffffff') }, palA: { value: V3('#000000') }, palB: { value: V3('#808080') }, palC: { value: V3('#ffffff') }, edgeCol: { value: V3('#000000') }, paperCol: { value: V3('#ffffff') } };
  for (const k of KEYS) uniforms[k] = { value: DEF[k] ?? 0 };
  const pass = new ShaderPass({ uniforms, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: FRAG });
  let cur = null; const U = pass.uniforms;   // ShaderPass clones the uniforms: set the pass's own copies
  pass.setGaya = (id, t) => {
    const p = P[id] || {}; pass.enabled = !!id && id !== 'asli'; U.time.value = t || 0;
    if (cur === id) return; cur = id;
    for (const k of KEYS) U[k].value = (k === 'halftone' ? p.half : p[k]) ?? DEF[k] ?? 0;
    U.tint.value.set(p.tint || '#ffffff'); U.edgeCol.value.set(p.edgeCol || '#000000'); U.paperCol.value.set(p.paperCol || '#ffffff');
    const pal = p.pal || ['#000000', '#808080', '#ffffff']; U.palA.value.set(pal[0]); U.palB.value.set(pal[1]); U.palC.value.set(pal[2]);
    if (!p.pal && p.dith) { U.palA.value.set('#000000'); U.palC.value.set('#ffffff'); }
  };
  pass.enabled = false;
  return pass;
}
// a style's frame hold ("on twos"): 12 fps for crayon, clay and cartoons, 16 for old film
export const holdT = (id, t) => { const s = P[id]?.step; return s ? Math.floor(t * s) / s : t; };
