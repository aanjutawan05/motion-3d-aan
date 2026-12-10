// nyata.js — a real-looking human for the motion-3D aan rig: adult proportions, a sculpted face with real eyes
// that turn to look, painted skin, hair grown strand-clump by strand-clump (two-block, comma, side part, curtain,
// long layers, bob, ponytail, buns), a draped hijab, and clothes cut like the reference sheets (oversized hoodie and
// sweatshirt, shirt, cardigan, jacket, coat, varsity, crop, dress; wide cargo, wide jeans, trousers, skirt, shorts),
// with fabric folds, rib cuffs, seams, pockets, jointed fingers and chunky sneakers.
// Everything hangs on the same rig as the cartoon body (pelvis, chest, neck, head, arms, legs), so walking,
// gestures, holding things, blinking, looking, brows and the talking mouth keep working.
import { THREE, M, rng } from './core.js';

const TAU = Math.PI * 2;
const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const g2 = (x) => Math.exp(-x * x);
const UA = 0.28, FA = 0.26, L1 = 0.44, L2 = 0.44;

// ---------------------------------------------------------------- geometry helpers
// a skin of rings stacked along y: ring {y, rx, rz, cx, cz}; angle 0 is the front (+z), growing toward +x
function loft(rings, o = {}) {
  const n = o.n || 24, a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, closed = a1 - a0 > TAU - 1e-6, cols = n + 1;
  const pos = [], uv = [], idx = [];
  rings.forEach((R, i) => {
    const v = i / (rings.length - 1);
    for (let j = 0; j <= n; j++) {
      const u = j / n, a = a0 + (a1 - a0) * u, f = o.fold ? o.fold(u, v, a, R, i) : 0, s = 1 + f;
      pos.push((R.cx || 0) + Math.sin(a) * R.rx * s, R.y + (o.dy ? o.dy(u, v, a, R, i) : 0), (R.cz || 0) + Math.cos(a) * R.rz * s);
      uv.push(u * (o.ur || 1), v * (o.vr || 1));
    }
  });
  const down = rings.length > 1 && rings[1].y < rings[0].y;
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * cols + j, b = a + cols; if (down) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const cap = (ri, top) => {
    const R = rings[ri], c = pos.length / 3; pos.push(R.cx || 0, R.y + (top ? 1 : -1) * (o.capH || 0), R.cz || 0); uv.push(0.5, top ? 1 : 0);
    const first = (top === down) ? true : false;
    for (let j = 0; j < n; j++) { const a = ri * cols + j; if (first) idx.push(c, a + 1, a); else idx.push(c, a, a + 1); }
  };
  if (o.capTop) cap(0, rings[0].y > rings[rings.length - 1].y);
  if (o.capBot) cap(rings.length - 1, rings[rings.length - 1].y > rings[0].y);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  if (closed) { const nr = g.attributes.normal; for (let i = 0; i < rings.length; i++) { const a = i * cols, b = a + n; const x = nr.getX(a) + nr.getX(b), y = nr.getY(a) + nr.getY(b), z = nr.getZ(a) + nr.getZ(b), l = Math.hypot(x, y, z) || 1; nr.setXYZ(a, x / l, y / l, z / l); nr.setXYZ(b, x / l, y / l, z / l); } }
  return g;
}
// rings for a limb hanging from its joint: list of [t (0..1 of len), r, rzK]
const limb = (len, prof, o = {}) => prof.map(([t, r, k = 1, cz = 0]) => ({ y: (o.y0 || 0) - t * len, rx: r * (o.wx || 1), rz: r * k, cz }));

// a soft cloth wrinkle field: horizontal compression folds and long vertical drapes
const wrinkle = (seed, hor, ver, band) => { const r = rng(seed); const ph = Array.from({ length: 6 }, () => r() * TAU); return (u, v, a) => {
  let f = 0;
  if (ver) f += ver * (Math.sin(a * 5 + ph[0]) * 0.5 + Math.sin(a * 9 + ph[1] + v * 3) * 0.35 + Math.sin(a * 14 + ph[2]) * 0.15) * (band ? band(v) : 1);
  if (hor) f += hor * Math.sin(v * 38 + Math.sin(a * 2 + ph[3]) * 2.2 + ph[4]) * Math.max(0, Math.sin(a * 3 + ph[5] + v * 6)) * (band ? band(v) : 1);
  return f;
}; };

// ---------------------------------------------------------------- textures
const TEX = new Map();
function canvasTex(key, w, h, draw, o = {}) {
  if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); if (!o.data) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (/^(face|iris|skin):/.test(key)) t.userData.keep = true; TEX.set(key, t); return t;
}
// woven patterns for tops: flannel plaid, sweater stripes (UV u runs round the body, v along it)
function patTex(kind, c1, c2) {
  return canvasTex(`pat:${kind}:${c1}:${c2}`, 128, 128, (x, w, h) => {
    const a = new THREE.Color(c1), b = new THREE.Color(c2 || '#1b1b1e');
    x.fillStyle = '#' + a.getHexString(); x.fillRect(0, 0, w, h);
    if (kind === 'tiedye') {   // spiral tie-dye: soft bands of the two colours and a third mixed hue swirling from the middle
      const c3 = a.clone().lerp(b, 0.5).offsetHSL(0.12, 0.1, 0.05), cols = [a, c3, b, c3];
      for (let i = 0; i < 4000; i++) { const t = i / 4000, ang = t * 38, rad = t * 92; const c = cols[Math.floor(t * 18) % 4];
        x.fillStyle = `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},0.35)`; x.beginPath(); x.arc(64 + Math.cos(ang) * rad, 64 + Math.sin(ang) * rad, 7 + t * 9, 0, 6.3); x.fill(); }
    } else if (kind === 'stripe') { x.fillStyle = '#' + b.getHexString(); for (let y = 0; y < h; y += 32) x.fillRect(0, y, w, 12); }
    else {   // plaid: two crossing bands of the second colour, thin light lines
      x.globalAlpha = 0.55; x.fillStyle = '#' + b.getHexString(); x.fillRect(0, 40, w, 44); x.fillRect(40, 0, 44, h);
      x.globalAlpha = 0.35; x.fillStyle = '#' + b.clone().multiplyScalar(0.6).getHexString(); x.fillRect(40, 40, 44, 44);
      x.globalAlpha = 0.6; x.fillStyle = '#f2efe8'; x.fillRect(0, 100, w, 3); x.fillRect(100, 0, 3, h); x.globalAlpha = 1;
    }
  });
}
const fabricBump = (kind) => canvasTex('fab:' + kind, 128, 128, (x, w, h) => {
  x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); const r = rng(kind.length * 7 + 3);
  if (kind === 'knit') { for (let i = 0; i < w; i += 4) { x.fillStyle = i % 8 ? '#5a5a5a' : '#a8a8a8'; x.fillRect(i, 0, 2, h); } for (let y = 0; y < h; y += 3) { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, y, w, 1); } }
  else if (kind === 'denim') { for (let i = -h; i < w; i += 3) { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(i, h); x.lineTo(i + h, 0); x.stroke(); } }
  else if (kind === 'rib') { for (let i = 0; i < w; i += 6) { const g = x.createLinearGradient(i, 0, i + 6, 0); g.addColorStop(0, '#404040'); g.addColorStop(0.5, '#c8c8c8'); g.addColorStop(1, '#404040'); x.fillStyle = g; x.fillRect(i, 0, 6, h); } }
  else if (kind === 'cord') { for (let i = 0; i < w; i += 8) { const g = x.createLinearGradient(i, 0, i + 8, 0); g.addColorStop(0, '#505050'); g.addColorStop(0.5, '#b0b0b0'); g.addColorStop(1, '#505050'); x.fillStyle = g; x.fillRect(i, 0, 8, h); } }
  for (let i = 0; i < 1800; i++) { const v = 100 + r() * 60; x.fillStyle = `rgba(${v},${v},${v},.35)`; x.fillRect(r() * w, r() * h, 1, 1); }
}, { data: true });
// colour variation for denim (faded thighs) and a fine noise for cotton
const denimMap = (col) => canvasTex('denim:' + col, 256, 256, (x, w, h) => {
  const c = new THREE.Color(col); x.fillStyle = '#' + c.getHexString(); x.fillRect(0, 0, w, h);
  const r = rng(11); const lite = c.clone().lerp(new THREE.Color('#dfe6f0'), 0.22);
  for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? `rgba(${lite.r * 255 | 0},${lite.g * 255 | 0},${lite.b * 255 | 0},.25)` : 'rgba(0,0,20,.12)'; x.fillRect(r() * w, r() * h, 2, 1); }
});
function cloth(col, kind = 'cotton', o = {}) {
  const k = { cotton: { r: 0.88, b: 0.0018, rep: [10, 10] }, knit: { r: 0.95, b: 0.003, rep: [14, 10] }, denim: { r: 0.9, b: 0.0025, rep: [12, 14] }, rib: { r: 0.95, b: 0.004, rep: [30, 3] }, nylon: { r: 0.55, b: 0.001, rep: [10, 10] }, wool: { r: 0.97, b: 0.002, rep: [10, 10] }, silk: { r: 0.6, b: 0.0008, rep: [10, 10] }, leather: { r: 0.45, b: 0.0006, rep: [6, 6] } }[kind] || { r: 0.85, b: 0.002, rep: [10, 10] };
  const bump = fabricBump(kind === 'denim' ? 'denim' : kind === 'knit' || kind === 'wool' ? 'knit' : kind === 'rib' ? 'rib' : 'cotton').clone(); bump.needsUpdate = true; bump.repeat.set(...(o.rep || k.rep));
  const m = new THREE.MeshPhysicalMaterial({ color: kind === 'denim' ? '#ffffff' : col, roughness: k.r, metalness: 0, bumpMap: bump, bumpScale: k.b * 4, sheen: kind === 'silk' || kind === 'nylon' ? 0.6 : 0.35, sheenRoughness: 0.8, sheenColor: new THREE.Color(col).lerp(new THREE.Color('#ffffff'), 0.4), side: o.side || THREE.FrontSide });
  if (kind === 'denim') { const map = denimMap(col).clone(); map.needsUpdate = true; map.repeat.set(2, 2); m.map = map; }
  m.userData.cloth = true; return m;
}

// ---------------------------------------------------------------- the face
// unit-sphere front point -> canvas pixel in SphereGeometry's uv
const uvPx = (x, y, W, H, back = false) => { const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)) * (back ? -1 : 1); const phi = Math.atan2(z, -x); return [((phi + TAU) % TAU) / TAU * W, Math.acos(Math.max(-1, Math.min(1, y))) / Math.PI * H]; };
function faceTexture(skin, fem, lip, seed, beard) {
  return canvasTex(`face:${skin}:${fem}:${lip}:${beard}`, 1024, 512, (x, W, H) => {
    const base = new THREE.Color(skin); x.fillStyle = '#' + base.getHexString(); x.fillRect(0, 0, W, H);
    const r = rng(seed);
    const dot = (ux, uy, rad, col, a) => { const [px, py] = uvPx(ux, uy, W, H); const R = rad * W / TAU; const g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); x.fillStyle = g; x.beginPath(); x.ellipse(px, py, R, R, 0, 0, TAU); x.fill(); };
    // warm and cool zones of real skin: cheeks and nose warmer, forehead lighter, jaw slightly cooler
    for (const sx of [-1, 1]) dot(sx * 0.42, -0.28, 0.3, 'rgba(225,110,100,A)', fem ? 0.28 : 0.16);
    dot(0, -0.26, 0.1, 'rgba(215,105,95,A)', 0.15);
    dot(0, 0.45, 0.45, 'rgba(255,240,225,A)', 0.12);
    for (const sx of [-1, 1]) { dot(sx * 0.4, -0.15, 0.1, 'rgba(120,70,70,A)', 0.1); dot(sx * 0.41, 0.03, 0.12, 'rgba(110,60,50,A)', 0.14); }   // under-eye and lid crease
    if (beard) { dot(0, -0.76, 0.4, 'rgba(70,70,80,A)', 0.1); for (const sx of [-1, 1]) dot(sx * 0.5, -0.6, 0.3, 'rgba(70,70,80,A)', 0.08); dot(0, -0.41, 0.14, 'rgba(70,70,80,A)', 0.08); }
    // nostrils
    for (const sx of [-1, 1]) { const [px, py] = uvPx(sx * 0.07, -0.335, W, H); x.fillStyle = 'rgba(70,30,25,.35)'; x.filter = 'blur(1.5px)'; x.beginPath(); x.ellipse(px, py, 4, 2.4, sx * 0.4, 0, TAU); x.fill(); x.filter = 'none'; }
    // lips
    const L = new THREE.Color(lip), lc = `rgba(${L.r * 255 | 0},${L.g * 255 | 0},${L.b * 255 | 0},`;
    const path = (pts) => { x.beginPath(); pts.forEach(([ux, uy], i) => { const [px, py] = uvPx(ux, uy, W, H); i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath(); };
    const w = fem ? 0.3 : 0.31, top = [], bot = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24 * 2 - 1, ax = Math.abs(t); top.push([t * w, -0.498 + (0.06 - 0.06 * ax * ax) * (fem ? 1.15 : 0.85) - 0.012 * g2(t / 0.12) * 1]); }
    for (let i = 24; i >= 0; i--) { const t = i / 24 * 2 - 1, ax = Math.abs(t); bot.push([t * w, -0.502 - (0.085 - 0.085 * Math.pow(ax, 1.6)) * (fem ? 1.15 : 0.85)]); }
    x.filter = 'blur(2px)'; path(top.concat([[w, -0.5], [-w, -0.5]].reverse())); x.fillStyle = lc + (fem ? '.85)' : '.55)'); x.fill();
    path([[-w, -0.5]].concat(bot).concat([[w, -0.5]])); x.fillStyle = lc + (fem ? '.8)' : '.5)'); x.fill(); x.filter = 'none';
    { const [ax, ay] = uvPx(-w, -0.501, W, H), [bx, by] = uvPx(w, -0.501, W, H), [mx, my] = uvPx(0, -0.506, W, H); x.strokeStyle = 'rgba(70,25,25,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo(mx, my + 2, bx, by); x.stroke(); }
    // pores, freckles and fine mottling
    for (let i = 0; i < 26000; i++) { const v = r(); x.fillStyle = v < 0.5 ? 'rgba(120,60,50,.05)' : 'rgba(255,235,220,.05)'; x.fillRect(r() * W, r() * H, 1 + (r() < 0.2), 1); }
  });
}
const bodySkinTex = (skin) => canvasTex('skin:' + skin, 256, 256, (x, W, H) => {
  x.fillStyle = skin; x.fillRect(0, 0, W, H); const r = rng(5);
  for (let i = 0; i < 6000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(120,60,50,.05)' : 'rgba(255,235,220,.05)'; x.fillRect(r() * W, r() * H, 2, 2); }
});
const irisTex = (col) => canvasTex('iris:' + col, 512, 256, (x, W, H) => {
  x.fillStyle = '#f4efe9'; x.fillRect(0, 0, W, H);
  const cx = W * 0.25, cy = H / 2, R = 0.47 / TAU * W;   // the iris covers ~27 degrees of the eyeball
  const g0 = x.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 2.6); g0.addColorStop(0, 'rgba(255,255,255,0)'); g0.addColorStop(1, 'rgba(210,150,140,.35)'); x.fillStyle = g0; x.fillRect(0, 0, W, H);
  const c = new THREE.Color(col), lite = c.clone().lerp(new THREE.Color('#c08a52'), 0.45), dark = c.clone().multiplyScalar(0.45);
  const g = x.createRadialGradient(cx, cy, R * 0.2, cx, cy, R); g.addColorStop(0, '#' + lite.getHexString()); g.addColorStop(0.7, '#' + c.getHexString()); g.addColorStop(1, '#' + dark.getHexString());
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
  const r = rng(9); x.strokeStyle = 'rgba(30,15,5,.35)'; x.lineWidth = 1.2; for (let i = 0; i < 90; i++) { const a = r() * TAU; x.beginPath(); x.moveTo(cx + Math.cos(a) * R * 0.38, cy + Math.sin(a) * R * 0.38); x.lineTo(cx + Math.cos(a + 0.05) * R * 0.95, cy + Math.sin(a + 0.05) * R * 0.95); x.stroke(); }
  x.strokeStyle = 'rgba(10,5,2,.8)'; x.lineWidth = R * 0.12; x.beginPath(); x.arc(cx, cy, R * 0.95, 0, TAU); x.stroke();
  x.fillStyle = '#060404'; x.beginPath(); x.arc(cx, cy, R * 0.36, 0, TAU); x.fill();
});

// unit-sphere head -> sculpted head (metres), head centre at the origin
function sculpt(p, fem, jawK) {
  let { x, y, z } = p; const ax = Math.abs(x);
  let sx = fem ? 0.073 : 0.076, sy = fem ? 0.11 : 0.114, szF = fem ? 0.094 : 0.097, szB = (fem ? 0.098 : 0.102);
  let sz = z > 0 ? szF : szB;
  // the jaw narrows toward the chin (squarer on men); the nape narrows into the neck
  const jl = sm((-y - 0.1) / 0.9), front = sm(z * 2 + 0.3);
  const narrow = (fem ? 0.2 : 0.12) * jawK * jl + (fem ? 0.3 : 0.26) * jl * jl * jl;
  if (y < 0) { sy *= 0.93; }
  x *= 1 - narrow * (0.55 + 0.45 * front) - (1 - front) * jl * 0.12;
  if (z < 0) z *= 1 - jl * 0.35;
  // cheekbones, temples, a flatter face plane
  x *= 1 + 0.045 * g2((y + 0.12) / 0.22) * front - 0.035 * g2((y - 0.3) / 0.16) * sm(z * 3 - 1.2);
  if (z > 0) z *= 1 - 0.22 * x * x;
  let dz = 0;
  if (z > 0) {
    dz -= 0.05 * g2((ax - 0.4) / 0.17) * g2((y + 0.04) / 0.13);                       // eye sockets
    dz += 0.035 * g2((ax - 0.33) / 0.28) * g2((y - 0.15) / 0.07) * (fem ? 0.6 : 1);      // brow ridge
    // the nose: a bridge from between the eyes down to a rounded tip, with wings
    const nb = sm((0.08 - y) / 0.4), nw = 0.07 + 0.09 * nb;
    if (y < 0.12 && y > -0.42) dz += (0.03 + (fem ? 0.17 : 0.2) * nb) * g2(x / nw) * (y < -0.3 ? g2((y + 0.3) / 0.06) : 1);
    dz += 0.05 * g2((ax - 0.12) / 0.05) * g2((y + 0.32) / 0.05);                       // nostril wings
    dz += 0.05 * g2(x / 0.32) * g2((y + 0.5) / 0.075) - 0.015 * g2(x / 0.3) * g2((y + 0.505) / 0.015);   // lips and their parting
    dz -= 0.015 * g2(x / 0.05) * g2((y + 0.41) / 0.05);                                 // philtrum
    dz += (fem ? 0.04 : 0.06) * g2(x / 0.3) * g2((y + 0.84) / 0.12);                   // chin
    dz -= 0.03 * g2(x / 0.5) * g2((y + 0.65) / 0.06);                                    // the dip under the lower lip
  }
  return new THREE.Vector3(x * sx, y * sy, (z + dz) * sz);
}

// ---------------------------------------------------------------- hair
// a head-shaped collider (a little larger than the skull) and the torso under it, in head space
// fine strands painted along every clump: many thin light and dark lines, so a close-up reads as hair, not as plates
let STRAND = null;
function strandTex() {
  if (STRAND) return STRAND; const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'), r = rng(41);
  g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 150; i++) { const x = r() * 128, v = 150 + Math.floor(r() * 105); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 0.6 + r() * 1.4; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 4, 20, x + (r() - 0.5) * 4, 44, x + (r() - 0.5) * 3, 64); g.stroke(); }
  for (let i = 0; i < 40; i++) { const x = r() * 128; g.strokeStyle = 'rgba(40,40,40,0.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 3, 64); g.stroke(); }
  STRAND = new THREE.CanvasTexture(c); STRAND.wrapS = STRAND.wrapT = THREE.RepeatWrapping; STRAND.anisotropy = 8; return STRAND;
}
// the newer cuts (realistic model, nyata.js) drawn with the nearest cartoon cut on the other models
export const HAIR_ALIAS = { twoblock: 'messy', comma: 'messy', middle: 'sidepart', curtain: 'sidepart', frenchcrop: 'short', highfade: 'buzz', slick: 'short', longm: 'wavyshort', mash: 'messy', wolf: 'wavyshort', shag: 'wavyshort', quiff: 'sidepart', pompadour: 'sidepart', wetlook: 'sidepart', broflow: 'wavyshort', surfer: 'wavyshort', fringe: 'messy', wavylayer: 'wavyshort', perm: 'curly', layer: 'long', butterfly: 'long', feather: 'wavy', faceframe: 'long', curtainbangs: 'long', ucut: 'long', lob: 'bob', volwave: 'wavy', curlyf: 'wavy', shagf: 'wavy', bobbangs: 'bob', stackedbob: 'bob', sleek: 'long', straight: 'long', highpony: 'ponytail', lowpony: 'ponytail', sidepony: 'ponytail', messypony: 'ponytail', bubblepony: 'ponytail', braid: 'ponytail', lowbun: 'bun', topknot: 'bun', messybun: 'bun', halfpony: 'halfbun' };
// men's cuts from the reference sheets: side length, top length, how the front falls, nape length, texture
export const MEN = {
  middle: { side: 0.03, top: 0.11, fr: 'curtain', frEnd: 0.0, jit: 0.1 },
  curtain: { side: 0.04, top: 0.13, fr: 'curtain', frEnd: -0.01, jit: 0.1, wave: 0.003 },
  frenchcrop: { side: 0.012, top: 0.06, fr: 'crop', frEnd: 0.065, jit: 0.35, fade: 0.3 },
  highfade: { side: 0.004, top: 0.05, fr: 'spiky', jit: 0.35, fade: 0.5 },
  longm: { side: 0.15, top: 0.17, fr: 'curtain', frEnd: -0.07, nape: 0.1, napeEnd: -0.21, jit: 0.12, wave: 0.004 },
  mash: { side: 0.07, top: 0.13, fr: 'forward', frEnd: 0.016, nape: 0.02, napeEnd: -0.1, jit: 0.08 },
  wolf: { side: 0.07, top: 0.12, fr: 'forward', frEnd: 0.02, nape: 0.12, napeEnd: -0.21, jit: 0.35, wave: 0.004 },
  shag: { side: 0.09, top: 0.12, fr: 'forward', frEnd: 0.014, nape: 0.08, napeEnd: -0.17, jit: 0.45, wave: 0.006 },
  quiff: { side: 0.02, top: 0.12, fr: 'up', jit: 0.2, lift: 0.032, fade: 0.2 },
  pompadour: { side: 0.015, top: 0.14, fr: 'up', jit: 0.06, lift: 0.042, fade: 0.25 },
  wetlook: { side: 0.03, top: 0.13, fr: 'back', jit: 0.12, wave: 0.006, lift: 0.006 },
  broflow: { side: 0.12, top: 0.16, fr: 'back', nape: 0.06, napeEnd: -0.17, jit: 0.1, wave: 0.004, lift: 0.01 },
  surfer: { side: 0.13, top: 0.16, fr: 'side', frEnd: -0.045, nape: 0.06, napeEnd: -0.18, jit: 0.25, wave: 0.009 },
  fringe: { side: 0.04, top: 0.11, fr: 'forward', frEnd: 0.012, jit: 0.12 },
  wavylayer: { side: 0.08, top: 0.13, fr: 'curtain', frEnd: -0.025, nape: 0.05, napeEnd: -0.14, jit: 0.3, wave: 0.01 },
  perm: { side: 0.06, top: 0.08, fr: 'forward', frEnd: 0.02, jit: 0.6, wave: 0.018, curl: 0.3, lift: 0.01 },
};
// women's cuts from the reference sheets (open hair): where the ends fall, layering, face-framing pieces, bangs, waves
export const WOM = {
  layer: { end: -0.5, face: 0.12, tiers: [0.34, 0.17], flick: 0.5, wave: 0.003 },                 // clear steps: crown short, middle, long
  butterfly: { end: -0.52, face: 0.16, crown: 0.4, flick: 0.8, bangs: 'curtain', wave: 0.004 },  // short bouncy top layer flicked out over a long base
  feather: { end: -0.46, layers: 0.12, face: 0.2, flick: 0.9, wave: 0.008, bangs: 'curtain', sweep: true },  // ends flipped out, face pieces swept back
  faceframe: { end: -0.5, face: 0, frame: 0.45, wave: 0.002, jit: 0.03 },                            // long straight, front pieces cut in steps from the cheek
  curtainbangs: { end: -0.5, face: 0.04, bangs: 'curtain', wide: true, wave: 0.001, jit: 0.03 },   // long straight with big parted bangs to the cheekbones
  ucut: { end: -0.36, U: 0.3, face: 0.06, wave: 0.002, jit: 0.03 },                                   // back cut in a deep U: middle longest
  lob: { end: -0.25, back: 0.02, face: 0.02, jit: 0.03 },
  volwave: { end: -0.44, layers: 0.1, wave: 0.014, face: 0.12 },
  curlyf: { end: -0.36, layers: 0.1, wave: 0.015, face: 0.1, jit: 0.2 },
  shagf: { end: -0.3, layers: 0.16, face: 0.14, bangs: 'wispy', wave: 0.006, jit: 0.15 },
  bobbangs: { end: -0.085, back: 0.0, bangs: 'blunt', short: true },
  stackedbob: { end: -0.12, back: -0.07, face: -0.03, bangs: 'side', short: true },
  sleek: { end: -0.56, back: 0.05, face: 0.05, jit: 0.02 },
};
// tied hair: where it is tied (head space) and how the tail falls; buns: where the knot sits and how big
const TIES = { ponytail: [0, 0.035, -0.118], highpony: [0, 0.1, -0.088], lowpony: [0, -0.06, -0.1], sidepony: [0.07, -0.05, -0.075], messypony: [0, 0.04, -0.118], bubblepony: [0, 0.035, -0.118], braid: [0, -0.055, -0.105] };
const BUNS = { bun: [[0, 0.05, -0.122], 0.03], lowbun: [[0, -0.045, -0.112], 0.034], topknot: [[0, 0.122, -0.03], 0.034], messybun: [[0, 0.07, -0.115], 0.036] };
function hairGeo(style, fem, seed, col, skin) {
  const C = new THREE.Vector3(0, 0.006, -0.004), R = new THREE.Vector3(fem ? 0.079 : 0.082, fem ? 0.12 : 0.124, fem ? 0.102 : 0.106);
  const r = rng(seed);
  const onE = (d, k = 1) => new THREE.Vector3(C.x + d.x * R.x * k, C.y + d.y * R.y * k, C.z + d.z * R.z * k);
  const push = (p, k = 1.02) => { const q = new THREE.Vector3((p.x - C.x) / R.x, (p.y - C.y) / R.y, (p.z - C.z) / R.z); const l = q.length(); if (l < k) { q.multiplyScalar(k / l); p.set(C.x + q.x * R.x, C.y + q.y * R.y, C.z + q.z * R.z); return q.normalize(); } return null; };
  const body = (p) => {   // shoulders and back under long hair (neutral pose)
    const BC = new THREE.Vector3(0, -0.36, -0.005), BR = new THREE.Vector3(0.235, 0.24, p.z > -0.005 ? 0.2 : 0.158);   // front deeper: chest and loose clothes
    const q = new THREE.Vector3((p.x - BC.x) / BR.x, (p.y - BC.y) / BR.y, (p.z - BC.z) / BR.z), l = q.length();
    if (l < 1.04) { q.multiplyScalar(1.04 / l); p.set(BC.x + q.x * BR.x, BC.y + q.y * BR.y, BC.z + q.z * BR.z); }
    const nc = Math.hypot(p.x / 0.07, (p.z + 0.01) / 0.07); if (p.y < -0.05 && p.y > -0.2 && nc < 1.1) { p.x *= 1.1 / nc; p.z = (p.z + 0.01) * 1.1 / nc - 0.01; }
  };
  // where hair grows: above the forehead, temples and ears, down to the nape
  const grows = (d) => {
    const az = Math.atan2(d.x, d.z), el = Math.asin(d.y), a = Math.abs(az);
    const line = a < 0.5 ? 0.52 - a * 0.1 : a < 1.25 ? 0.47 - (a - 0.5) * 0.25 : a < 2.0 ? 0.28 - (a - 1.25) * 0.75 : -0.28 - (a - 2.0) * 0.35;
    if (a > 1.22 && a < 1.72 && el < 0.24) return false;   // keep the ears clear (only the ear itself: behind it the hair covers the scalp)
    return el > line;
  };
  const S = style;
  const strands = [];
  const fib = (n) => { const out = []; for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, rr = Math.sqrt(1 - y * y), t = i * 2.39996; const d = new THREE.Vector3(Math.sin(t) * rr, y, Math.cos(t) * rr); if (grows(d)) out.push(d); } return out; };
  const tie = TIES[S] ? new THREE.Vector3(...TIES[S]) : null;
  const bunPt = BUNS[S] ? new THREE.Vector3(...BUNS[S][0]) : null, bunR = BUNS[S]?.[1] || 0.03;   // cepol: everything pulled back into one knot
  const buns = bunPt ? [bunPt.clone().add(bunPt.clone().sub(C).normalize().multiplyScalar(bunR))] : S === 'halfbun' ? [new THREE.Vector3(0, 0.095, -0.1)] : S === 'twinbun' ? [new THREE.Vector3(-0.075, 0.11, -0.035), new THREE.Vector3(0.075, 0.11, -0.035)] : [];
  const W = WOM[S]; const longS = ['long', 'wavy', 'straight', 'halfbun', 'twinbun', 'halfpony'].includes(S) || !!W;
  const tie2 = S === 'halfpony' ? new THREE.Vector3(0, 0.075, -0.108) : null;   // half-up: only the top is tied
  const roots = fib(longS || S === 'bob' ? 1700 : 2400);   // short cuts: more, finer clumps so a close-up reads as hair, not scales
  const partX = S === 'sidepart' ? -0.32 : (longS || S === 'bob' || S === 'middle') ? 0.02 : null;
  for (const d of roots) {
    const top = sm((d.y - 0.28) / 0.25), frontness = sm(d.z * 2), back = sm(-d.z * 2 - 0.3), side = Math.sign(d.x) || 1;
    const P = { L: 0.08, w: 0.024, grav: 0.3, stiff: 0.45, init: new THREE.Vector3(0, 0, 1), wave: 0, curl: 0, endY: -9, att: null, jit: 0.12, lift: 0 };
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    if (S === 'buzz') Object.assign(P, { L: 0.01, w: 0.016, grav: 0.2, init: V3(0, -1, -0.3), jit: 0.3 });
    else if (MEN[S]) {
      const m = MEN[S], isSide = (1 - top) > 0.55 && !(frontness > 0.5 && d.y > 0.36);
      if (isSide) {
        if (m.fade && d.y < m.fade - 0.12) continue;   // faded sides: bare scalp shading (the cap) instead of strands
        const nb = back > 0.4 ? (m.nape || 0) : 0, L0 = m.side + nb;
        Object.assign(P, { L: L0, w: 0.022, grav: L0 > 0.06 ? 0.9 : 0.4, init: V3(0, -1, back > 0.5 ? -0.25 : 0.15), jit: Math.min(m.jit, 0.3), wave: m.wave || 0 });
        if (L0 > 0.06) P.endY = (nb ? m.napeEnd : -0.09) - r() * 0.02;
      } else {
        const toBack = d.z < -0.3;
        Object.assign(P, { L: m.top + r() * 0.02, w: 0.027, grav: 0.3, jit: m.jit, wave: m.wave || 0, curl: m.curl || 0, lift: m.lift ? m.lift * (0.4 + frontness) : 0.004 });
        if (toBack) { P.init = V3(d.x * 0.4, -0.6, -1); if (m.nape) { P.L += m.nape * 0.6; P.grav = 0.8; P.endY = m.napeEnd; } if (m.fr === 'up' || m.fr === 'back') P.init = V3(d.x * 0.3, -0.3, -1); }
        else if (m.fr === 'forward' || m.fr === 'crop') { P.init = V3(d.x * 0.25, 0, 1); P.flow = (q) => q.z > 0.045 ? V3(q.x * 4, -1, 0.25) : V3(q.x * 3, -0.1, 1); P.endY = m.frEnd + r() * 0.012; if (m.fr === 'crop') P.L *= 0.8; }
        else if (m.fr === 'curtain' || m.fr === 'side') {
          const px = m.fr === 'side' ? -0.3 : 0.02, sd = d.x < px ? -1 : 1;
          P.init = V3(sd * 0.6, 0.1, 1); P.flow = (q) => q.z > 0.035 ? V3(sd * 2.4, -1, -0.1) : V3(sd * 0.7, 0, 1); P.endY = m.frEnd + r() * 0.015; P.lift = Math.max(P.lift, 0.008 * frontness);
        }
        else if (m.fr === 'up') { P.init = V3(d.x * 0.15, 0.25, -1); P.grav = 0.05; P.stiff = 0.6; }
        else if (m.fr === 'back') { P.init = V3(d.x * 0.25, 0, -1); P.grav = 0.2; }
        else if (m.fr === 'spiky') { P.init = V3(d.x * 0.3, 0.5, 0.8); P.grav = 0.1; P.stiff = 0.55; P.lift = 0.008; P.L *= 0.85 + frontness * 0.3; }
      }
    }
    else if (longS || S === 'bob') {
      const face = sm(d.z * 2.5 - 0.7);
      P.init = V3(side * (0.9 - face * 0.3), -0.35, face * 0.3); P.grav = 1.1; P.stiff = 0.35; P.w = 0.03; P.jit = 0.06;
      P.L = S === 'bob' ? 0.24 : 0.56 + r() * 0.06 + back * 0.05;
      P.endY = S === 'bob' ? -0.075 - r() * 0.01 : -0.5 - back * 0.1 + face * (0.18 + r() * 0.1);
      if (S === 'wavy') P.wave = 0.01; else if (S !== 'bob') P.wave = 0.002;
      if (S === 'bob' && d.z > 0.5 && Math.abs(d.x) < 0.42 && d.y > 0.4) { P.init = V3(d.x * 0.3, -0.1, 1); P.endY = 0.032 + r() * 0.008; P.grav = 0.5; P.L = 0.16; }   // bangs
      if (W) {
        const lay = W.layers ? r() * W.layers : 0, fc = (W.face ?? 0.18) * face;
        P.endY = W.end - back * (W.back ?? 0.1) + fc + lay + (W.short ? -r() * 0.01 : r() * 0.03);
        if (W.tiers) P.endY += d.y > 0.62 ? W.tiers[0] : d.y > 0.38 ? W.tiers[1] : 0;                 // stepped layers by root height
        if (W.crown && d.y > 0.55) { P.endY = W.end + W.crown + r() * 0.04; P.flick = W.flick; }      // butterfly top layer
        else if (W.flick && !W.crown) P.flick = W.flick * (0.6 + r() * 0.5);
        if (W.U) P.endY = W.end - W.U * Math.max(0, -d.z) * (1 - Math.min(1, Math.abs(d.x) * 1.4)) + r() * 0.015;   // U shape at the back
        if (W.frame && d.z > 0.25) { const fr = Math.min(1, (d.z - 0.25) / 0.6); P.endY = W.end + W.frame * fr * (0.7 + Math.min(1, Math.abs(d.x) * 2) * 0.3) + r() * 0.02; P.init = V3(side * 0.5, -0.5, 0.6); }
        if (W.sweep && d.z > 0.35 && Math.abs(d.x) > 0.3) { const sd = Math.sign(d.x); P.flow = (q) => V3(sd * 0.9, -0.6, -0.8); }
        P.L = Math.max(0.2, -P.endY + 0.22) + r() * 0.04; P.wave = W.wave || 0; P.jit = W.jit ?? 0.06;
        const bz = d.z > 0.5 && d.y > 0.4, bx = Math.abs(d.x);
        if (W.bangs === 'blunt' && bz && bx < 0.5) { P.init = V3(d.x * 0.3, -0.1, 1); P.endY = 0.03 + r() * 0.006; P.grav = 0.5; P.L = 0.17; }
        else if (W.bangs === 'wispy' && bz && bx < 0.45) { P.init = V3(d.x * 0.5, -0.1, 1); P.endY = 0.02 + r() * 0.02; P.grav = 0.5; P.L = 0.17; P.w *= 0.7; }
        else if (W.bangs === 'curtain' && bz && bx < (W.wide ? 0.62 : 0.5)) { const sd = d.x < 0.02 ? -1 : 1; P.init = V3(sd * 0.6, 0.1, 1); P.flow = (q) => q.z > 0.035 ? V3(sd * 2.2, -1, -0.1) : V3(sd * 0.7, 0, 1); P.endY = (W.wide ? -0.07 : -0.04) - r() * 0.03; P.grav = 0.6; P.L = W.wide ? 0.3 : 0.24; P.flick = 0; }
        else if (W.bangs === 'side' && bz && bx < 0.55) { P.init = V3(1, -0.2, 0.8); P.endY = 0.0 - r() * 0.02; P.grav = 0.5; P.L = 0.2; }
        else if (W.short && d.z < 0.3) P.endY = Math.max(P.endY, W.end + (W.back || 0) * 1.0);
      }
      if (tie2 && d.y > 0.4) { P.att = tie2; P.L = 0.22; P.endY = -9; P.grav = 0; P.init = tie2.clone().sub(onE(d)).normalize(); }
      if ((S === 'halfbun' || S === 'twinbun') && d.y > 0.42) { const b = buns.length > 1 ? buns[d.x < 0 ? 0 : 1] : buns[0]; P.att = b; P.L = 0.22; P.endY = -9; P.grav = 0; }
    } else if (tie || bunPt) {
      const t0 = tie || bunPt; Object.assign(P, { att: t0, L: 0.26, w: 0.026, grav: 0, stiff: 0.3, jit: 0.03, init: t0.clone().sub(onE(d)).normalize() });
    } else if (S === 'sidepart' || S === 'slick') {
      const isSide = (1 - top) > 0.6 && !(frontness > 0.6 && d.y > 0.38);
      if (isSide) Object.assign(P, { L: 0.025, w: 0.02, grav: 0.4, init: V3(0, -1, -0.4), jit: 0.08 });
      else if (S === 'slick') Object.assign(P, { L: 0.12, w: 0.026, grav: 0.15, init: V3(d.x * 0.2, 0, -1), lift: frontness * 0.012, jit: 0.05 });
      else { const right = d.x < partX; Object.assign(P, { L: 0.1 + frontness * 0.03, w: 0.027, grav: 0.25, init: right ? V3(-1, 0, 0.55 * frontness) : V3(1, 0, 0.1), lift: frontness * (right ? 0.014 : 0.006), jit: 0.08 }); }
    } else if (S === 'curly') {
      Object.assign(P, { L: 0.05 + r() * 0.03, w: 0.022, grav: 0.1, stiff: 0.25, wave: 0.02, jit: 0.7, init: V3(r() - 0.5, -0.3, r() - 0.5), lift: 0.008 });
    } else {
      // Korean two-block / comma / messy: a long fringe brushed forward over the forehead, short tapered sides
      const isSide = (1 - top) > 0.55 && !(frontness > 0.5 && d.y > 0.36);
      if (isSide) Object.assign(P, { L: back > 0.5 ? 0.035 : 0.022, w: 0.02, grav: 0.4, init: V3(0, -1, back > 0.5 ? -0.2 : 0.2), jit: 0.1 });
      else {
        const toBack = d.z < -0.3;
        P.init = toBack ? V3(d.x * 0.4, -0.6, -1) : V3(d.x * 0.25, 0, 1); if (!toBack) P.flow = (q) => q.z > 0.045 ? new THREE.Vector3(q.x * 4, -1, 0.25) : new THREE.Vector3(q.x * 3, -0.1, 1); P.L = toBack ? 0.08 : 0.1 + frontness * 0.03 + r() * 0.02; P.grav = toBack ? 0.6 : 0.35; P.w = 0.028; P.stiff = 0.45;
        P.endY = toBack ? -9 : 0.028 + r() * 0.012; P.curl = !toBack && S !== 'short' ? 0.45 : 0;
        P.jit = S === 'messy' ? 0.5 : S === 'wavyshort' ? 0.3 : 0.12; P.lift = S === 'messy' ? 0.01 : 0.004;
        if (S === 'wavyshort') P.wave = 0.008;
        if (S === 'short') { P.L *= 0.6; P.init = V3(d.x * 0.2, 0.4, toBack ? -1 : 0.3); P.endY = -9; }
      }
    }
    P.init.x += (r() - 0.5) * P.jit; P.init.y += (r() - 0.5) * P.jit * 0.5; P.init.z += (r() - 0.5) * P.jit; P.init.normalize();
    P.w *= (longS || S === 'bob' ? 0.9 : 0.66) * (0.85 + r() * 0.3);
    strands.push({ root: onE(d, 0.99), d, P, ph: r() * TAU, tint: 0.93 + r() * 0.12 });
  }
  // a ponytail and buns: their own clumps
  const extra = [];
  const tails = []; if (tie && S !== 'braid') tails.push([tie, S === 'highpony' ? 0.4 : S === 'lowpony' ? 0.3 : 0.32, S === 'sidepony' ? new THREE.Vector3(0.6, -0.4, 0.7) : null, S === 'messypony' ? 0.012 : 0.006]);
  if (tie2) tails.push([tie2, 0.24, null, 0.004]);
  for (const [tp, tl, tdir, tw] of tails) for (let i = 0; i < 90; i++) { const a = r() * TAU, rr = r() * 0.018; extra.push({ root: tp.clone().add(new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr, -0.004)), P: { L: tl + r() * 0.08, w: 0.022, grav: 1, stiff: 0.5, init: (tdir ? tdir.clone().add(new THREE.Vector3(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2)) : new THREE.Vector3(Math.cos(a) * 0.3, -0.3, -0.8)).normalize(), wave: tw, jit: 0, endY: -9, curl: 0, lift: 0 }, ph: r() * TAU, tint: 0.88 + r() * 0.2, free: true }); }
  for (const b of buns) for (let i = 0; i < 70; i++) { const a = r() * TAU, e = (r() - 0.5) * 2.4; const o = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); extra.push({ root: b.clone().addScaledVector(o, bunR), bun: b, br: bunR, P: { L: S === 'messybun' ? 0.11 : 0.09, w: 0.02, grav: 0, stiff: 0.2, init: new THREE.Vector3(-Math.sin(a), 0.2, Math.cos(a)).normalize(), wave: 0, jit: 0, endY: -9, curl: 0, lift: 0 }, ph: r() * TAU, tint: 0.9 + r() * 0.15, free: true }); }

  // grow every clump along the scalp: it follows its flow over the head (projected on the surface), sits on a
  // layer a little above the clumps under it, and once past the head falls with gravity over the shoulders
  const pos = [], nor = [], colA = [], idx = [], uvA = []; const base = new THREE.Color(col), tipC = base.clone().lerp(new THREE.Color('#a07a5a'), 0.06), rootC = base.clone().multiplyScalar(0.78);
  const RS = 5, tmp = new THREE.Vector3(), Nn = new THREE.Vector3(), Bn = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
  const nrm = (p) => new THREE.Vector3((p.x - C.x) / (R.x * R.x), (p.y - C.y) / (R.y * R.y), (p.z - C.z) / (R.z * R.z)).normalize();
  const tang = (v, n) => v.clone().addScaledVector(n, -v.dot(n));
  for (const s of strands.concat(extra)) {
    const P = s.P, SEG = P.L > 0.2 ? 18 : P.L > 0.06 ? 9 : 5, step = P.L / SEG;
    const layer = s.free ? 1 : 1.035 + (s.d ? sm((s.d.y + 0.2) / 1.2) * 0.05 : 0) + (P.lift || 0) * 2;
    let p = s.root.clone(), nr0 = s.free ? P.init.clone() : nrm(p);
    let d = s.free ? P.init.clone() : tang(P.init, nr0).normalize(); if (!s.free && d.lengthSq() < 1e-6) d.copy(tang(DOWN, nr0)).normalize();
    if (!s.free) d.addScaledVector(nr0, (P.lift || 0) * 15 + 0.15).normalize();   // a little lift off the scalp at the root
    const pts = [p.clone()];
    for (let k = 1; k <= SEG; k++) {
      const t = k / SEG; const below = p.y < C.y - R.y * 0.55;
      let want;
      if (s.free) { want = d.clone(); want.y -= P.grav * 0.25; }
      else {
        const n = nrm(p); const flow = P.flow ? P.flow(p, t) : P.init;
        want = below ? flow.clone().multiplyScalar(0.2).add(DOWN.clone().multiplyScalar(1 + P.grav)) : tang(flow.clone().addScaledVector(DOWN, P.grav * t), n).addScaledVector(n, 0.04);
      }
      if (P.att) { tmp.copy(P.att).sub(p); if (tmp.length() < 0.012) break; want.addScaledVector(tmp.normalize(), 2.5); }
      if (s.bun) { tmp.copy(p).sub(s.bun); const out = tmp.length() - (s.br || 0.03); want.addScaledVector(tmp.normalize(), -out * 30); }
      if (P.wave) { const pr = new THREE.Vector3(-d.z, 0, d.x).normalize(); want.addScaledVector(pr, Math.sin(t * 9 + s.ph) * P.wave * 40); }
      if (P.curl && t > 0.55) { const n = nrm(p); want.addScaledVector(n, -P.curl * (t - 0.55) * 5); }
      if (P.flick && p.y < P.endY + 0.07) { tmp.set(p.x - C.x, 0, p.z - C.z).normalize(); want.addScaledVector(tmp, P.flick * 0.55); want.y += P.flick * 0.2; }   // ends flipped outward
      d.lerp(want.normalize(), 1 - P.stiff).normalize();
      p = p.clone().addScaledVector(d, step);
      if (!s.bun && !s.free) { const n = push(p, layer); if (n) { const dn = d.dot(n); if (dn < 0) d.addScaledVector(n, -dn).normalize(); } }
      if (P.L > 0.2 || s.free) body(p);
      pts.push(p);
      if (p.y < P.endY) break;
    }
    if (pts.length < 3) continue;
    const n0 = pos.length / 3, m = pts.length;
    for (let k = 0; k < m; k++) {
      const t = k / (m - 1), P0 = pts[Math.max(0, k - 1)], P1 = pts[Math.min(m - 1, k + 1)];
      const T = P1.clone().sub(P0).normalize(); Nn.copy(pts[k]).sub(C).normalize(); Nn.addScaledVector(T, -Nn.dot(T)).normalize(); Bn.crossVectors(T, Nn).normalize();
      const w = P.w * (1 - Math.pow(t, 1.6) * 0.88) * (0.85 + 0.3 * Math.sin(t * 3.1)), th = w * 0.38;
      const cc = rootC.clone().lerp(base, Math.min(1, t * 2.5)).lerp(tipC, Math.max(0, t - 0.5)).multiplyScalar(s.tint);
      for (let j = 0; j < RS; j++) { const a = j / RS * TAU, ca = Math.cos(a), sa = Math.sin(a); tmp.copy(pts[k]).addScaledVector(Bn, ca * w).addScaledVector(Nn, sa * th); pos.push(tmp.x, tmp.y, tmp.z); const nn = Bn.clone().multiplyScalar(ca * 0.3).addScaledVector(Nn, sa * 0.5 + 1).normalize(); nor.push(nn.x, nn.y, nn.z); uvA.push(j / RS * 2 + s.ph * 0.3, t * 1.5); colA.push(cc.r, cc.g, cc.b); }
    }
    for (let k = 0; k < m - 1; k++) for (let j = 0; j < RS; j++) { const a = n0 + k * RS + j, b = n0 + k * RS + (j + 1) % RS, c2 = a + RS, d2 = b + RS; idx.push(a, c2, b, b, c2, d2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2)); g.setIndex(idx);
  // the scalp under the clumps, in hair colour
  const cap = new THREE.SphereGeometry(1, 48, 36); const cp = cap.attributes.position; const keep = [];
  for (let i = 0; i < cp.count; i++) { const d = new THREE.Vector3(cp.getX(i), cp.getY(i), cp.getZ(i)); keep.push(grows(d)); const q = onE(d, 0.975); cp.setXYZ(i, q.x, q.y, q.z); }
  const fd = MEN[S]?.fade;
  if (fd) {   // fade: skin shows through, darkening to the hair colour higher up
    const cA = [], sk = new THREE.Color(skin || '#e0b090').lerp(new THREE.Color(col), 0.22), hc = new THREE.Color(col).multiplyScalar(0.85), tc = new THREE.Color();
    for (let i = 0; i < cp.count; i++) { const y = (cp.getY(i) - C.y) / R.y; tc.copy(sk).lerp(hc, sm((y - (fd - 0.25)) / 0.3)); cA.push(tc.r, tc.g, tc.b); }
    cap.setAttribute('color', new THREE.Float32BufferAttribute(cA, 3)); cap.userData.fade = true;
  }
  const ci = cap.index.array, ni = []; for (let i = 0; i < ci.length; i += 3) if (keep[ci[i]] && keep[ci[i + 1]] && keep[ci[i + 2]]) ni.push(ci[i], ci[i + 1], ci[i + 2]); cap.setIndex(ni); cap.computeVertexNormals();
  return { strands: g, cap };
}

// ---------------------------------------------------------------- the builder
export function buildNyata(ch, spec, MK = {}) {
  const fem = spec.body === 'female', top = spec.top || {}, bot = spec.bottom || {}, hs = spec.hair || {}, shoes = spec.shoes || {};
  const seed = (ch.id || 'x').split('').reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7);
  const wide = MK.wide || 1, shK = MK.shoulder || 1, kid = MK.kid || 0;
  const A = (geo, mat, parent, p, r, s) => ch.add(geo, mat, parent, p || [0, 0, 0], r || [0, 0, 0], s || [1, 1, 1]);
  const G = (parent, p) => { const g = new THREE.Group(); g.position.set(...(p || [0, 0, 0])); parent.add(g); ch.parts.push(g); return g; };
  // ---- joints moved to real adult proportions ----
  ch.neck.position.set(0, 0.43, 0); ch.head.position.set(0, 0.13, 0.014);
  const shX = (fem ? 0.175 : 0.195) * shK * (wide > 1 ? 1 + (wide - 1) * 0.5 : 1);
  ch.arms.forEach(a => a.sh.position.set(a.sx * shX, 0.355, -0.005));
  ch.legs.forEach(l => l.hip.position.set(l.sx * (fem ? 0.09 : 0.085) * (wide > 1 ? 1 + (wide - 1) * 0.6 : 1), -0.03, 0));
  ch.hpNeck.position.set(0, 0.43, 0.02); ch.hpK = 0.56;
  ch.strapAnch[0].position.set(0.11, 0.3, 0.14); ch.strapAnch[1].position.set(-0.11, 0.3, 0.14);
  ch.chin.position.set(0, -0.105, 0.085);
  // ---- materials ----
  const skinCol = spec.skin || '#e0b090';
  const skin = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: bodySkinTex(skinCol), roughness: 0.5, sheen: 0.45, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff9a86') });
  ch.mats = { skin };
  const lipCol = fem ? '#c25a5e' : new THREE.Color(skinCol).lerp(new THREE.Color('#a84a48'), 0.55).getStyle();
  const faceMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: faceTexture(skinCol, fem, lipCol, seed & 255, !fem && !kid && spec.beard !== false), roughness: 0.48, sheen: 0.45, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff9a86') });
  const tt = top.type || 'tshirt', bt = bot.type || 'jeans';
  const knitTop = ['hoodie', 'cardigan', 'varsity', 'crop', 'sweater'].includes(tt), denimTop = tt === 'jacket' && new THREE.Color(top.color || '#000').b > new THREE.Color(top.color || '#000').r + 0.05;
  const PAT = top.pattern || (tt === 'flannel' ? 'plaid' : null);
  const pat = (m) => { if (PAT) { const t = patTex(PAT, top.color || '#8a8a8a', top.color2 || (PAT === 'plaid' ? '#1b1b1e' : '#e8e4dc')).clone(); t.needsUpdate = true; t.repeat.set(PAT === 'stripe' ? 1 : PAT === 'tiedye' ? 2 : 9, PAT === 'stripe' ? 5 : PAT === 'tiedye' ? 2 : 8); m.map = t; m.color.set('#ffffff'); } return m; };
  const mTop = pat(cloth(top.color || '#8a8a8a', tt === 'cardigan' || tt === 'sweater' ? 'knit' : denimTop ? 'denim' : tt === 'coat' ? 'wool' : tt === 'gown' ? 'silk' : 'cotton'));
  const mTop2 = cloth(top.color2 || top.color || '#dddddd', tt === 'varsity' ? 'leather' : 'cotton');
  const mIn = cloth(top.inner || '#f2f0ea', 'cotton');
  const mBot = cloth(bot.color || '#333338', bt === 'jeans' ? 'denim' : bt === 'skirt' ? 'cotton' : 'cotton', bt === 'skirt' ? { side: THREE.DoubleSide } : {});
  const mRibTop = cloth(top.color || '#8a8a8a', 'rib');
  const isDress = tt === 'dress' || tt === 'gown', open = ['jacket', 'cardigan', 'coat', 'varsity', 'flannel'].includes(tt) && !top.closed;
  const over = ['hoodie', 'varsity', 'jacket', 'coat', 'sweater', 'flannel'].includes(tt) || (tt === 'tshirt' && !fem) || top.fit === 'over' ? 1 : 0;   // the oversized street look (less bulk under a hijab, so the drape lies over it)
  const bare = bt === 'skirt' || isDress || bt === 'shorts';

  // ---- the body under the clothes (only shows at the neck, a crop top, rolled sleeves and bare legs) ----
  const W = wide;
  const bodyR = fem
    ? [[0.44, 0.05, 0.05], [0.41, 0.09, 0.065], [0.385, 0.14, 0.085], [0.355, 0.168, 0.095], [0.3, 0.165, 0.1], [0.22, 0.155, 0.12, 0.02], [0.15, 0.14, 0.11, 0.01], [0.06, 0.122, 0.092], [0.0, 0.124, 0.092], [-0.08, 0.15, 0.1], [-0.15, 0.168, 0.108]]
    : [[0.44, 0.058, 0.056], [0.41, 0.1, 0.07], [0.385, 0.16, 0.09], [0.355, 0.19, 0.103], [0.3, 0.188, 0.112], [0.22, 0.178, 0.118, 0.006], [0.13, 0.163, 0.113], [0.04, 0.148, 0.103], [-0.05, 0.152, 0.104], [-0.15, 0.162, 0.108]];
  const ringsOf = (prof, ease, o = {}) => prof.map(([y, rx, rz, cz = 0]) => ({ y, rx: (rx * W + ease) * (o.kx || 1), rz: (rz * (W > 1 ? 1 + (W - 1) * 0.8 : 1) + ease) * (o.kz || 1), cz: cz + (W > 1.2 && y < 0.15 && y > -0.1 ? (W - 1) * 0.06 : 0) }));
  A(loft(ringsOf(bodyR, -0.004), { n: 28, capBot: true }), skin, ch.chest);
  // neck
  A(loft(limb(0.2, [[0, fem ? 0.048 : 0.056, 0.95], [0.5, fem ? 0.043 : 0.05, 0.95], [1, fem ? 0.042 : 0.049, 0.92]], { y0: 0.17 }), { n: 18 }), skin, ch.neck);
  if (!fem) A(new THREE.SphereGeometry(0.008, 10, 8), skin, ch.neck, [0, 0.03, 0.045], [0, 0, 0], [1, 1.5, 0.6]);   // the Adam's apple

  // ---- the top ----
  const hemY = tt === 'crop' ? 0.07 : over ? -0.22 : tt === 'shirt' ? -0.21 : -0.19;
  let torsoMesh = null;
  const torsoProf = (ease, hem, oversize) => {
    const p = bodyR.filter(r => r[0] > hem + 0.02).map(([y, rx, rz, cz = 0]) => {
      let ex = ease, ez = ease;
      const o = +oversize || 0; if (o) { ex += (0.03 + (y < 0.35 ? 0.012 : 0)) * o; ez += 0.03 * o; if (y > 0.33 && y < 0.37) ex += 0.025 * o; }
      if (fem && y < 0.2 && y > -0.05 && o) { ex += 0.03 * o; }   // a loose top does not pull in at the waist
      return [y, rx + ex, rz + ez, cz];
    });
    const last = p[p.length - 1]; p.push([hem + 0.03, last[1] * 1.0, last[2], 0]); p.push([hem, last[1] * (oversize ? 0.95 : 1), last[2] * (oversize ? 0.95 : 1), 0]);
    return p;
  };
  const fold0 = wrinkle(seed + 1, over ? 0.018 : 0.008, over ? 0.02 : 0.01, (v) => sm((v - 0.35) * 3)), fold = (u, v, a) => { const f = fold0(u, v, a); return v > 0.7 ? Math.abs(f) : f; };   // the hem only folds outward, so trousers never show through it
  if (tt === 'crop') A(loft(ringsOf([[0.12, fem ? 0.13 : 0.15, 0.095], [0.0, fem ? 0.125 : 0.148, 0.093], [-0.1, fem ? 0.16 : 0.155, 0.104]], -0.002), { n: 24 }), skin, ch.chest);
  if (open) {
    // an open front: the inner tee shows between the panels
    torsoMesh = A(loft(ringsOf(torsoProf(0.006, hemY + 0.02, false), 0), { n: 28, fold: wrinkle(seed + 5, 0.004, 0.006) }), mIn, ch.chest);
    const gap = tt === 'coat' ? 0.34 : 0.26;
    A(loft(ringsOf(torsoProf(0.018, hemY, over), 0), { n: 30, a0: gap, a1: TAU - gap, fold, ur: 1 }), pat(cloth(top.color || '#888', tt === 'cardigan' ? 'knit' : denimTop ? 'denim' : tt === 'coat' ? 'wool' : tt === 'varsity' ? 'wool' : 'cotton', { side: THREE.DoubleSide })), ch.chest);
    // lapels / placket edges
    for (const sx of [-1, 1]) {
      const edge = new THREE.Group(); ch.chest.add(edge); ch.parts.push(edge);
      const lap = tt === 'coat' || tt === 'jacket';
      const pts = []; for (let i = 0; i <= 10; i++) { const y = 0.4 - i / 10 * (0.4 - hemY); const R = bodyR.reduce((a, b) => Math.abs(b[0] - y) < Math.abs(a[0] - y) ? b : a); const rz = R[2] * W + 0.018 + (over ? 0.03 : 0) + (R[3] || 0); const rx = R[1] * W + 0.018 + (over ? 0.03 : 0); const a = gap + (y > 0.28 && lap ? (y - 0.28) * 2.2 : 0); pts.push(new THREE.Vector3(sx * Math.sin(a) * rx, y, Math.cos(a) * rz + 0.003)); }
      const curve = new THREE.CatmullRomCurve3(pts); A(new THREE.TubeGeometry(curve, 24, tt === 'cardigan' ? 0.007 : 0.005, 6), tt === 'varsity' ? mRibTop : mTop, edge);
      if (lap) { const lp = new THREE.Shape(); lp.moveTo(0, 0); lp.lineTo(0.045, -0.02); lp.lineTo(0.03, -0.11); lp.lineTo(0, -0.14); const lg = new THREE.ShapeGeometry(lp); A(lg, cloth(top.color || '#888', denimTop ? 'denim' : 'cotton', { side: THREE.DoubleSide }), ch.chest, [sx * 0.06, 0.41, (fem ? 0.1 : 0.112) + (over ? 0.03 : 0)], [-0.12, sx > 0 ? -0.5 : Math.PI + 0.5, 0], [sx > 0 ? 1 : 1, 1, 1]); }
    }
    if (tt === 'cardigan' || tt === 'varsity') for (let i = 0; i < 5; i++) { const y = 0.33 - i * ((0.33 - hemY - 0.03) / 4); const R = bodyR.reduce((a, b) => Math.abs(b[0] - y) < Math.abs(a[0] - y) ? b : a); A(new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 12), new THREE.MeshStandardMaterial({ color: tt === 'varsity' ? '#e8e2d6' : '#efe6d4', roughness: 0.35 }), ch.chest, [Math.sin(gap) * (R[1] * W + 0.02 + (over ? 0.03 : 0)), y, Math.cos(gap) * (R[2] * W + 0.02 + (over ? 0.03 : 0)) + (R[3] || 0) + 0.004], [Math.PI / 2, 0, 0]); }
    if (tt === 'jacket' && denimTop) for (const sx of [-1, 1]) A(new THREE.BoxGeometry(0.06, 0.045, 0.006), mTop, ch.chest, [sx * 0.085, 0.24, (fem ? 0.135 : 0.14) + (over ? 0.03 : 0)], [-0.1, sx * 0.25, 0]);   // chest pockets
  } else {
    torsoMesh = A(loft(ringsOf(torsoProf(tt === 'shirt' ? 0.012 : 0.01, hemY, over), 0), { n: 30, fold }), isDress ? mTop : mTop, ch.chest);
  }
  // hems, collars, details
  const hemR = ringsOf(torsoProf(0.01, hemY, over), 0).pop();
  if (['hoodie', 'varsity', 'crop'].includes(tt) || (over && tt !== 'tshirt' && tt !== 'coat' && tt !== 'jacket' && tt !== 'flannel')) A(loft([{ y: hemY + 0.045, rx: hemR.rx * 0.97, rz: hemR.rz * 0.97 }, { y: hemY, rx: hemR.rx * 0.93, rz: hemR.rz * 0.93 }], { n: 30, capBot: false }), tt === 'varsity' ? cloth(top.color2 || '#eee', 'rib') : mRibTop, ch.chest, [0, 0.0, 0]);
  if (over && ['shirt', 'tshirt', 'sweater', 'flannel', 'jacket', 'coat'].includes(tt) && !isDress)   // a clean hem band over the fold ends, so the bottoms never poke through
    A(loft([{ y: hemY + 0.05, rx: hemR.rx + 0.006, rz: hemR.rz + 0.006 }, { y: hemY + 0.02, rx: hemR.rx + 0.032, rz: hemR.rz + 0.03 }, { y: hemY - 0.004, rx: hemR.rx + 0.035, rz: hemR.rz + 0.032 }], { n: 36, capBot: false, ...(open ? { a0: 0.3, a1: TAU - 0.3 } : {}) }), open ? cloth(top.color || '#888', 'cotton', { side: THREE.DoubleSide }) : mTop, ch.chest);
  if (tt === 'tshirt' || tt === 'sweater' || isDress || tt === 'crop') A(new THREE.TorusGeometry(fem ? 0.066 : 0.072, 0.008, 8, 28), tt === 'tshirt' ? mRibTop : mTop, ch.chest, [0, 0.415, 0.012], [Math.PI / 2 - 0.25, 0, 0], [1.05, 1, 1]);
  if (tt === 'shirt' || tt === 'coat' || tt === 'flannel') {   // a shirt collar standing round the neck and folding over, a button placket
    const col = tt === 'coat' ? mIn : mTop;
    A(loft([{ y: 0.47, rx: 0.068, rz: 0.066 }, { y: 0.43, rx: 0.07, rz: 0.068 }], { n: 24, a0: 0.25, a1: TAU - 0.25 }), cloth(tt === 'coat' ? top.inner || '#eee' : top.color || '#eee', 'cotton', { side: THREE.DoubleSide }), ch.chest);
    for (const sx of [-1, 1]) { const c = new THREE.Shape(); c.moveTo(0, 0); c.lineTo(0.05, -0.012); c.lineTo(0.035, -0.06); c.lineTo(0, -0.02); A(new THREE.ShapeGeometry(c), cloth(tt === 'coat' ? top.inner || '#eee' : top.color || '#eee', 'cotton', { side: THREE.DoubleSide }), ch.chest, [sx * 0.012, 0.455, 0.07], [-0.35, sx > 0 ? -0.35 : Math.PI + 0.35, 0]); }
    if (tt === 'shirt') for (let i = 0; i < 6; i++) { const y = 0.37 - i * 0.085; if (y < hemY + 0.03) break; const R = bodyR.reduce((a, b) => Math.abs(b[0] - y) < Math.abs(a[0] - y) ? b : a); const z = R[2] * W + 0.016 + (R[3] || 0) + 0.002; A(new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 12), new THREE.MeshStandardMaterial({ color: '#f4f0e8', roughness: 0.3 }), ch.chest, [0, y, z], [Math.PI / 2, 0, 0]); }
    if (tt === 'shirt') { const pts = []; for (let i = 0; i <= 12; i++) { const y = 0.41 - i / 12 * (0.41 - hemY); const R = bodyR.reduce((a, b) => Math.abs(b[0] - y) < Math.abs(a[0] - y) ? b : a); pts.push(new THREE.Vector3(0.012, y, R[2] * W + 0.014 + (R[3] || 0))); } A(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.003, 5), mTop, ch.chest); }
  }
  if (tt === 'hoodie') {
    // the hood lies bunched behind the neck; drawstrings and a kangaroo pocket in front
    const hood = loft([{ y: 0.5, rx: 0.1, rz: 0.11, cz: -0.04 }, { y: 0.46, rx: 0.12, rz: 0.12, cz: -0.035 }, { y: 0.41, rx: 0.13, rz: 0.115, cz: -0.03 }, { y: 0.38, rx: 0.12, rz: 0.1, cz: -0.025 }], { n: 26, a0: 0.75, a1: TAU - 0.75, fold: wrinkle(seed + 9, 0.03, 0.04) });
    A(hood, cloth(top.color || '#888', 'cotton', { side: THREE.DoubleSide }), ch.chest);
    A(new THREE.TorusGeometry(0.084, 0.014, 8, 28, Math.PI * 1.1), mTop, ch.chest, [0, 0.43, 0.01], [Math.PI / 2 - 0.3, 0, Math.PI * 0.95 / 2 + Math.PI / 2 - 0.05], [1.1, 1, 1]);
    for (const sx of [-1, 1]) { A(new THREE.CylinderGeometry(0.003, 0.003, 0.16, 6), cloth(top.color2 || '#f0f0f0', 'cotton'), ch.chest, [sx * 0.03, 0.34, 0.115 + (over ? 0.03 : 0)], [0.12, 0, sx * 0.05]); A(new THREE.CylinderGeometry(0.0045, 0.0035, 0.014, 8), new THREE.MeshStandardMaterial({ color: '#d8d8d8', metalness: 0.6, roughness: 0.3 }), ch.chest, [sx * 0.033, 0.258, 0.125 + (over ? 0.03 : 0)]); }
    const pk = new THREE.Shape(); pk.moveTo(-0.11, 0); pk.lineTo(0.11, 0); pk.lineTo(0.085, 0.13); pk.lineTo(-0.085, 0.13); pk.closePath();
    A(new THREE.ExtrudeGeometry(pk, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.006, bevelSegments: 2 }), mTop, ch.chest, [0, hemY + 0.05, (fem ? 0.118 : 0.122) + 0.03], [-0.04, 0, 0]);
  }
  if (tt === 'varsity' && top.letter) { const tx = canvasTex('letter:' + top.letter + top.color2, 64, 64, (x) => { x.fillStyle = top.color2 || '#eee'; x.font = 'bold 54px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(top.letter, 32, 34); }); A(new THREE.PlaneGeometry(0.06, 0.06), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.8 }), ch.chest, [-0.09, 0.27, (fem ? 0.135 : 0.145) + 0.032], [0, -0.3, 0]); }
  if (top.logo && tt === 'hoodie') { const tx = canvasTex('logo:' + (top.color2 || ''), 128, 64, (x) => { x.fillStyle = top.color2 || '#f0f0f0'; x.font = 'bold 30px Arial'; x.textAlign = 'center'; x.fillText('AAN', 64, 42); }); A(new THREE.PlaneGeometry(0.1, 0.05), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.9 }), ch.chest, [0, 0.26, (fem ? 0.135 : 0.135) + 0.032 + 0.003], [-0.1, 0, 0]); }
  if (top.print && ['tshirt', 'sweater', 'hoodie'].includes(tt)) {   // a printed word or a picture on the chest (CHICAGO, BROOKLYN, a band tee)
    const pr = String(top.print).slice(0, 14), pc = top.printColor || (new THREE.Color(top.color || '#888').getHSL({}).l > 0.5 ? '#1b1b1e' : '#f2efe8');
    const tx = canvasTex('print:' + pr + pc, 256, 128, (x, w, h) => { x.fillStyle = pc; x.textAlign = 'center';
      if (pr === '*') { x.fillStyle = '#3a6a8a'; x.fillRect(64, 8, 128, 112); x.fillStyle = '#e8b04a'; x.beginPath(); x.arc(128, 52, 30, 0, TAU); x.fill(); x.fillStyle = '#c44a4a'; x.fillRect(84, 84, 88, 26); }
      else { x.font = `bold ${pr.length > 8 ? 34 : 48}px Georgia`; x.fillText(pr.toUpperCase(), w / 2, 60); x.font = '18px Arial'; x.fillText('EST. 1998', w / 2, 96); } });
    A(new THREE.PlaneGeometry(0.23, 0.115), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.9 }), ch.chest, [0, 0.21, (fem ? 0.135 : 0.135) + 0.032 + (over ? 0.03 : 0) + 0.004], [-0.08, 0, 0]);
  }
  ch.torso = torsoMesh; ch.torsoBase = [1, 1, 1];

  // ---- the pelvis: trousers top, or a skirt / dress / gown / long coat ----
  const pelR = [[0.1, fem ? 0.128 : 0.15, fem ? 0.095 : 0.104], [0.02, fem ? 0.16 : 0.158, fem ? 0.11 : 0.108], [-0.06, fem ? 0.172 : 0.162, fem ? 0.118 : 0.112], [-0.12, fem ? 0.15 : 0.14, 0.1], [-0.16, 0.09, 0.075]].map(([y, rx, rz]) => ({ y, rx: rx * W, rz: rz * (W > 1 ? 1 + (W - 1) * 0.8 : 1) }));
  const baggy = bt === 'wide' ? 1.35 : bt === 'cargo' ? 1 : bt === 'jeans' ? 0.7 : bt === 'pants' ? 0.35 : bt === 'shorts' ? 0.6 : 0;
  if (!isDress && bt !== 'skirt') {
    A(loft(pelR.map(r => { return { y: r.y, rx: r.rx + 0.012 + baggy * 0.012, rz: r.rz + 0.012 + baggy * 0.01 }; }), { n: 28, capBot: true, fold: wrinkle(seed + 3, 0.01, 0.006) }), mBot, ch.pelvis);
    if (bt !== 'cargo') A(new THREE.TorusGeometry(1, 0.012, 6, 32), bt === 'jeans' ? mBot : cloth('#2a2220', 'leather'), ch.pelvis, [0, 0.085, 0], [Math.PI / 2, 0, 0], [pelR[0].rx + 0.016 + baggy * 0.012, pelR[0].rz + 0.016 + baggy * 0.01, 1]);
    if (bt === 'jeans' || bt === 'pants') A(new THREE.BoxGeometry(0.02, 0.016, 0.004), new THREE.MeshStandardMaterial({ color: '#b0a080', metalness: 0.8, roughness: 0.3 }), ch.pelvis, [0, 0.086, pelR[0].rz + 0.03]);
    if (bot.strap) { A(new THREE.BoxGeometry(0.028, 0.22, 0.004), cloth(bot.strap, 'nylon'), ch.pelvis, [0.07, -0.04, pelR[1].rz + 0.026], [0.04, 0, 0.1]); }
  } else {
    // skirt: A-line (pleated when knit-free), or the skirt of a dress; a gown or long dress reaches the ankles
    const len = tt === 'gown' ? 0.86 : bot.long || (spec.hair?.style === 'hijab') ? 0.78 : isDress ? 0.5 : 0.5, flare = tt === 'gown' ? 0.32 : len > 0.6 ? 0.2 : 0.17;
    const rings = []; for (let i = 0; i <= 10; i++) { const t = i / 10; const tf = Math.max(0, t - 0.22) / 0.78; rings.push({ y: 0.1 - t * (len + 0.1), rx: (fem ? 0.135 : 0.15) * W + 0.008 + tf * flare * 1.1, rz: (fem ? 0.1 : 0.11) + 0.016 + tf * flare * 1.15 }); }   // stays under the top's hem, then flares
    const pleat = !isDress && !bot.plain && (len < 0.6 || bot.pleat); const r0 = rng(seed + 7);
    const fl = (u, v, a) => ((pleat ? Math.abs(Math.sin(a * 13)) * 0.06 * sm(v * 3) : 0) + (Math.sin(a * 6 + r0() * 0) * 0.04 + Math.sin(a * 11 + 1.3) * 0.02) * sm(v * 2 - 0.2)) * sm((v - 0.2) * 4);
    A(loft(rings, { n: 64, fold: fl }), isDress ? cloth(top.color || '#888', tt === 'gown' ? 'silk' : 'cotton', { side: THREE.DoubleSide }) : mBot, ch.pelvis);
    if (tt === 'gown' && top.color2) A(loft(rings.map(r => ({ y: r.y + 0.02, rx: r.rx * 1.05, rz: r.rz * 1.05 })), { n: 48, a0: 0.5, a1: TAU - 0.5, fold: fl }), new THREE.MeshPhysicalMaterial({ color: top.color2, roughness: 0.4, transparent: true, opacity: 0.5, side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color('#ffffff') }), ch.pelvis);
    if (tt === 'gown' && top.trim) A(new THREE.TorusGeometry(1, 0.008, 6, 32), new THREE.MeshStandardMaterial({ color: top.trim, metalness: 0.7, roughness: 0.3 }), ch.pelvis, [0, 0.09, 0], [Math.PI / 2, 0, 0], [rings[0].rx + 0.005, rings[0].rz + 0.005, 1]);
  }
  if (tt === 'coat') {   // the long skirt of the coat, open in front
    const rings = []; for (let i = 0; i <= 8; i++) { const t = i / 8; const sw = bt === 'skirt' || isDress ? 0.12 : 0; rings.push({ y: 0.0 - t * 0.55, rx: (fem ? 0.165 : 0.18) * W + 0.035 + t * (0.1 + sw), rz: (fem ? 0.12 : 0.125) + 0.05 + t * (0.12 + sw) }); }   // wider over a skirt so the skirt never pokes through
    A(loft(rings, { n: 40, a0: 0.42, a1: TAU - 0.42, fold: wrinkle(seed + 4, 0, 0.03) }), cloth(top.color || '#ccc', 'wool', { side: THREE.DoubleSide }), ch.pelvis);
  }

  // ---- legs ----
  const sk = fem ? 0.93 : 1;
  ch.legs.forEach(L => {
    const sx = L.sx;
    const thigh = limb(L1, [[0, 0.088 * sk], [0.15, 0.084 * sk], [0.55, 0.068 * sk], [0.9, 0.054 * sk], [1.0, 0.052 * sk]]);
    const calf = limb(L2, [[0, 0.052 * sk], [0.12, 0.054 * sk], [0.3, 0.058 * sk, 1.05, -0.006], [0.6, 0.045 * sk], [0.9, 0.034 * sk], [1.0, 0.033 * sk]]);
    if (bare || bt === 'shorts') { const under = bt !== 'shorts'; if (!under) { A(loft(thigh.map(r => ({ ...r, rx: r.rx * W, rz: r.rz * W })), { n: 20 }), skin, L.th); A(new THREE.SphereGeometry(0.052 * sk, 14, 10), skin, L.sn); } A(loft(under ? calf.filter((r, i) => i > 0 && r.y < -0.06) : calf, { n: 20 }), skin, L.sn); }
    if (!bare || bt === 'shorts') {
      // trouser legs: baggy cargo and wide jeans hang straight and break over the shoe; folds gather at knee and hem
      const tw = 0.092 + baggy * 0.018, kw = 0.075 + baggy * 0.03, hw = 0.062 + baggy * 0.042;
      const len1 = bt === 'shorts' ? 0.26 : L1;
      const th = limb(len1, [[0, tw * W], [0.4, (tw - 0.006) * W], [1.0, Math.max(kw, (tw - 0.012)) * (bt === 'shorts' ? 1.05 : 1) * Math.max(1, W * 0.9)]]);
      A(loft(th, { n: 26, fold: wrinkle(seed + sx * 13, 0.02 * baggy, 0.03 * baggy, (v) => sm(v * 2 - 0.4)) }), mBot, L.th);
      if (bt !== 'shorts') {
        A(new THREE.SphereGeometry(kw * Math.max(1, W * 0.9), 18, 12), mBot, L.sn);
        const hemY = L2 + 0.045;   // the hem breaks over the shoe
        const sh = limb(hemY, [[0, kw * Math.max(1, W * 0.9)], [0.5, (kw + hw) / 2], [0.88, hw], [1.0, hw * 1.03]]);
        A(loft(sh, { n: 26, fold: wrinkle(seed + sx * 17, 0.03 * baggy, 0.035 * baggy + 0.01, (v) => 0.4 + sm(v * 3 - 1.6)) }), mBot, L.sn);
        if (bt === 'cargo') {   // side cargo pockets with flaps, and the ankle cuff gather
          const pk = new THREE.Group(); L.th.add(pk); ch.parts.push(pk); pk.position.set(sx * (tw + 0.004), -L1 * 0.6, 0.0); pk.rotation.y = sx * Math.PI / 2;
          A(new THREE.BoxGeometry(0.1, 0.12, 0.02), mBot, pk, [0, 0, 0.004]); A(new THREE.BoxGeometry(0.106, 0.035, 0.024), mBot, pk, [0, 0.055, 0.006]);
          A(new THREE.TorusGeometry(hw * 0.92, 0.008, 6, 20), mBot, L.sn, [0, -hemY + 0.02, 0], [Math.PI / 2, 0, 0]);
        }
        if (bot.cuff) A(loft(limb(0.04, [[0, hw * 1.08], [1, hw * 1.08]], { y0: -hemY + 0.075 }), { n: 22 }), mBot, L.sn);   // rolled-up hem
        if (bot.stripe) { const st = []; for (let i = 0; i <= 6; i++) st.push(new THREE.Vector3(sx * ((kw + (hw - kw) * i / 6) + 0.002), -i / 6 * hemY, 0)); A(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(st), 8, 0.006, 4), cloth(bot.stripe, 'cotton'), L.sn); }
        if (bt === 'jeans') { const seam = []; for (let i = 0; i <= 6; i++) seam.push(new THREE.Vector3(sx * ((kw + (hw - kw) * i / 6) + 0.001), -i / 6 * hemY, 0)); A(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seam), 8, 0.0022, 4), cloth('#c8a050', 'cotton'), L.sn); }
      }
    }
    // shoe (and a sock when the legs are bare)
    if (bare) A(loft(limb(0.07, [[0, 0.036], [1, 0.035]], { y0: -L2 + 0.065 }), { n: 16 }), cloth('#f4f2ee', 'rib'), L.sn);
    buildShoe(ch, L.ft, shoes, fem, A, sx);
  });

  // ---- arms and hands ----
  const sleeve = ['hoodie', 'jacket', 'cardigan', 'shirt', 'coat', 'varsity', 'crop', 'sweater', 'flannel'].includes(tt) || (tt === 'gown' && top.sleeves) || top.sleeves === 'long';
  const ak = fem ? 0.88 : 1;
  ch.arms.forEach(Ar => {
    const sx = Ar.sx;
    const upper = limb(UA, [[0, 0.05 * ak], [0.12, 0.052 * ak], [0.4, 0.047 * ak, 1.05], [0.85, 0.038 * ak], [1, 0.036 * ak]]);
    const fore = limb(FA, [[0, 0.037 * ak], [0.12, 0.042 * ak, 0.95], [0.45, 0.036 * ak, 0.85], [0.92, 0.026 * ak, 0.7], [1, 0.025 * ak, 0.7]]);
    A(new THREE.SphereGeometry(0.052 * ak, 16, 12), skin, Ar.sh, [0, -0.012, 0], [0, 0, 0], [1, 1, 1.05]);
    A(loft(upper, { n: 18 }), skin, Ar.up); A(new THREE.SphereGeometry(0.036 * ak, 12, 10), skin, Ar.lo); A(loft(fore, { n: 18 }), skin, Ar.lo);
    const mS = tt === 'varsity' ? mTop2 : tt === 'gown' ? new THREE.MeshPhysicalMaterial({ color: top.color2 || top.color, transparent: true, opacity: 0.75, roughness: 0.5, sheen: 1 }) : mTop;
    const ov = +over;
    // the shoulder of the garment
    const ovS = spec.hair?.style === 'hijab' ? 0 : ov; A(new THREE.SphereGeometry(0.066 * ak + ovS * 0.018, 18, 14), mS, Ar.sh, [sx * -0.008, -0.012 - ovS * 0.02, 0], [0, 0, 0], [1, 1.05, 1.1]);
    if (sleeve) {
      const r1 = (0.064 + ov * 0.016) * ak, r2 = (0.055 + ov * 0.016) * ak, r3 = (0.05 + ov * 0.012) * ak;
      A(loft(limb(UA, [[0, r1], [0.5, (r1 + r2) / 2], [1, r2]], { y0: -ov * 0.02 }), { n: 22, fold: wrinkle(seed + sx * 3, 0.04 * (0.5 + ov), 0.02, (v) => sm(v * 2.5 - 1.4)) }), mS, Ar.up);
      A(new THREE.SphereGeometry(r2, 16, 12), mS, Ar.lo);
      const cuffY = FA - 0.035;
      A(loft(limb(cuffY, [[0, r2], [0.5, r3 + 0.004], [0.85, r3], [1, r3 * 0.9]]), { n: 22, fold: wrinkle(seed + sx * 5, 0.05 * (0.5 + ov), 0.015, (v) => sm(v * 3 - 1.8) + sm(1 - v * 3)) }), tt === 'hoodie' ? mS : mS, Ar.lo);
      const cuff = tt === 'hoodie' || tt === 'varsity' || tt === 'crop' || over ? mRibTop : tt === 'shirt' ? mTop : mS;
      A(loft(limb(0.045, [[0, r3 * 0.88], [1, r3 * 0.72]], { y0: -cuffY + 0.008 }), { n: 18 }), tt === 'varsity' ? cloth(top.color || '#888', 'rib') : cuff, Ar.lo);
      if (top.sleeveStripe) {   // track-jacket stripes down the outside of the sleeve
        const sm2 = new THREE.MeshStandardMaterial({ color: top.sleeveStripe === true ? '#f2efe8' : top.sleeveStripe, roughness: 0.7 });
        for (const o of [-0.012, 0.012]) { A(new THREE.BoxGeometry(0.008, UA * 0.96, 0.009), sm2, Ar.up, [sx * ((r1 + r2) / 2 + 0.001), -UA / 2, o], [0, 0, 0]); A(new THREE.BoxGeometry(0.008, cuffY * 0.95, 0.009), sm2, Ar.lo, [sx * ((r2 + r3) / 2 + 0.003), -cuffY / 2, o], [0, 0, 0]); }
      }
    } else {
      // short sleeves (a loose tee reaches the elbow on the oversized fit)
      const len = over ? 0.2 : 0.14, r1 = (0.068 + ov * 0.016) * ak;
      A(loft(limb(len, [[0, r1], [0.6, r1 - 0.004], [1, r1 - 0.002]], { y0: -ov * 0.015 }), { n: 22, fold: wrinkle(seed + sx * 7, 0.02, 0.02) }), mS, Ar.up);
    }
    buildHand(Ar.hand, skin, sx, fem, A, G);
  });

  // ---- head and face ----
  buildHead(ch, spec, fem, faceMat, skin, A, G, seed, Object.assign({}, MK, { loose: over }));
  return { head: 1, eye: 1 };
}

// ---- jointed fingers in a relaxed curl, thumb forward; the palm faces the body
function buildHand(hand, skin, sx, fem, A, G) {
  const k = fem ? 0.9 : 1;
  const palm = loft(limb(0.085 * k, [[0, 0.02 * k, 1.6], [0.3, 0.023 * k, 1.85], [0.8, 0.023 * k, 2.0], [1, 0.02 * k, 1.9]]), { n: 16, capBot: true });
  A(palm, skin, hand, [0, 0, 0.004], [0, 0, 0], [0.62, 1, 1]);
  const fingers = [[0.026, 0.044, 0.0075], [0.009, 0.05, 0.0078], [-0.009, 0.047, 0.0074], [-0.025, 0.038, 0.0066]];
  fingers.forEach(([z, len, r], i) => {
    let p = G(hand, [sx * -0.002, -0.083 * k, z * k + 0.004]); p.rotation.x = 0.06 * (i - 1.5); p.rotation.z = sx * 0.12;
    const segs = [0.45, 0.32, 0.23];
    segs.forEach((f, j) => {
      const l = len * f * k, rr = r * k * (1 - j * 0.12);
      A(new THREE.CapsuleGeometry(rr, Math.max(0.001, l - rr), 4, 8), skin, p, [0, -l / 2, 0]);
      if (j < 2) { const q = G(p, [0, -l, 0]); q.rotation.z = sx * (0.28 + j * 0.12 + i * 0.03); p = q; }
      else A(new THREE.SphereGeometry(rr * 0.7, 8, 6), new THREE.MeshStandardMaterial({ color: '#e8c8c0', roughness: 0.3 }), p, [sx * 0.002, -l + rr * 0.8, 0], [0, 0, 0], [0.5, 1, 1]);   // a fingernail
    });
  });
  // the thumb comes out of the palm's front edge
  let t = G(hand, [sx * -0.006, -0.025 * k, 0.03 * k]); t.rotation.set(0.6, 0, sx * 0.5);
  A(new THREE.CapsuleGeometry(0.0095 * k, 0.028 * k, 4, 8), skin, t, [0, -0.02 * k, 0]);
  t = G(t, [0, -0.038 * k, 0]); t.rotation.set(0.25, 0, sx * 0.3);
  A(new THREE.CapsuleGeometry(0.0085 * k, 0.02 * k, 4, 8), skin, t, [0, -0.014 * k, 0]);
}

// ---- chunky sneakers (or boots): a moulded white sole, a padded upper, laces
function buildShoe(ch, ft, s, fem, A, sx) {
  const k = fem ? 0.9 : 1, len = 0.27 * k, col = s.color || '#f2f2f0', acc = s.accent || col;
  const along = (prof, o = {}) => { const g = loft(prof.map(([t, rx, ry, cy]) => ({ y: -0.06 * k + t * len, rx: rx * k, rz: ry * k, cz: -cy * k })), Object.assign({ n: 24, capTop: true, capBot: true }, o)); g.rotateX(-Math.PI / 2); return g; };
  // ankle at the origin: sole bottom at -0.075
  if (s.type === 'loafers') {   // low leather loafers: thin dark sole, a smooth upper cut low at the ankle, a penny strap
    const lm = new THREE.MeshPhysicalMaterial({ color: s.color || '#3b2416', roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3 });
    A(along([[0, 0.036, 0.012, 0.062], [0.12, 0.044, 0.014, 0.061], [0.5, 0.044, 0.013, 0.062], [0.85, 0.04, 0.012, 0.063], [1, 0.024, 0.01, 0.064]]), new THREE.MeshStandardMaterial({ color: '#1a1410', roughness: 0.7 }), ft);
    A(along([[0, 0.034, 0.03, 0.035], [0.12, 0.04, 0.032, 0.03], [0.4, 0.042, 0.03, 0.034], [0.7, 0.04, 0.022, 0.042], [0.9, 0.034, 0.016, 0.046], [1, 0.02, 0.01, 0.05]]), lm, ft);
    A(new THREE.BoxGeometry(0.07 * k, 0.008, 0.016), new THREE.MeshPhysicalMaterial({ color: new THREE.Color(s.color || '#3b2416').multiplyScalar(0.7), roughness: 0.4, clearcoat: 0.5 }), ft, [0, -0.032 * k, 0.07 * k], [-0.35, 0, 0]);
    return;
  }
  if (s.type === 'boots') {
    A(along([[0, 0.04, 0.03, 0.055], [0.15, 0.048, 0.032, 0.053], [0.5, 0.05, 0.03, 0.055], [0.85, 0.046, 0.022, 0.06], [1, 0.03, 0.016, 0.062]]), new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.8 }), ft);
    A(along([[0, 0.042, 0.06, 0.0], [0.15, 0.046, 0.065, -0.005], [0.45, 0.046, 0.045, 0.02], [0.8, 0.042, 0.03, 0.033], [1, 0.024, 0.018, 0.04]]), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.4, clearcoat: 0.4 }), ft);
    A(loft(limb(0.1, [[0, 0.05], [1, 0.047]], { y0: 0.1 }), { n: 18 }), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.45, clearcoat: 0.3 }), ft);
    return;
  }
  A(along([[0, 0.038, 0.02, 0.058], [0.12, 0.05, 0.024, 0.057], [0.5, 0.05, 0.022, 0.058], [0.85, 0.046, 0.02, 0.06], [1, 0.028, 0.014, 0.062]]), new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.75 }), ft);
  const up = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.6, sheen: 0.3, sheenColor: new THREE.Color('#ffffff') });
  A(along([[0, 0.034, 0.045, 0.006], [0.1, 0.042, 0.05, 0.0], [0.35, 0.044, 0.04, 0.012], [0.6, 0.044, 0.028, 0.026], [0.85, 0.04, 0.022, 0.034], [1, 0.022, 0.014, 0.04]]), up, ft);
  // the swoosh-free side stripe and heel tab in the accent colour, the collar pad, laces
  A(along([[0.05, 0.0445, 0.012, 0.03], [0.6, 0.0445, 0.01, 0.034], [0.8, 0.0415, 0.008, 0.036]], { capTop: false, capBot: false, n: 24 }), new THREE.MeshStandardMaterial({ color: acc, roughness: 0.55 }), ft);
  A(new THREE.TorusGeometry(0.036 * k, 0.012 * k, 8, 20), up, ft, [0, 0.01, -0.012], [Math.PI / 2 + 0.25, 0, 0], [1.05, 1.25, 1]);
  const lace = new THREE.MeshStandardMaterial({ color: col === '#ffffff' || col === '#f4f3f0' ? '#f8f8f6' : '#f4f2ee', roughness: 0.8 });
  for (let i = 0; i < 4; i++) A(new THREE.BoxGeometry(0.034 * k, 0.004, 0.007), lace, ft, [0, 0.0 - i * 0.012, 0.03 + i * 0.022], [-0.5, 0, 0]);
}

// ---- the head: sculpted skull and face, eyes that turn, lids, brows, ears, mouth, hair or hijab
function buildHead(ch, spec, fem, faceMat, skin, A, G, seed, MK) {
  const h = ch.head, hs = spec.hair || {}, style = hs.style || (fem ? 'long' : 'messy'), hijab = style === 'hijab';
  const jawK = MK.jaw ?? 1;
  const geo = new THREE.SphereGeometry(1, 112, 84), P = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.set(P.getX(i), P.getY(i), P.getZ(i)); const q = sculpt(v, fem, jawK); P.setXYZ(i, q.x, q.y, q.z); }
  geo.computeVertexNormals();
  A(geo, faceMat, h);
  // the surface point in front of a unit (x, y), for placing eyes, brows and mouth
  const front = (x, y) => sculpt(new THREE.Vector3(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))), fem, jawK);
  // ears
  for (const sx of [-1, 1]) {
    const e = G(h, [sx * (fem ? 0.071 : 0.074), -0.022, -0.016]); e.rotation.set(0, sx * 0.3, sx * 0.05); e.scale.setScalar(0.82);
    A(new THREE.SphereGeometry(0.03, 16, 12), skin, e, [sx * 0.004, 0, 0], [0, 0, 0], [0.3, 1, 0.62]);
    A(new THREE.TorusGeometry(0.019, 0.0045, 6, 16, Math.PI * 1.5), skin, e, [sx * 0.009, 0.003, 0], [0, sx * Math.PI / 2, -Math.PI * 0.25], [1, 1.25, 1]);
    A(new THREE.SphereGeometry(0.011, 10, 8), skin, e, [sx * 0.007, -0.02, 0.003], [0, 0, 0], [0.5, 1, 0.8]);
  }
  // eyes: a real eyeball (iris painted on it) that rotates to look; upper and lower lids; lashes
  const eyeW = irisTex(spec.eyes || '#3b2416');
  const eyeMat = new THREE.MeshPhysicalMaterial({ map: eyeW, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  const lashM = new THREE.MeshStandardMaterial({ color: '#141010', roughness: 0.7 });
  ch.eyes = [];
  const ER = 0.0124, ES = 0.6;
  for (const sx of [-1, 1]) {
    const ux = sx * 0.41, uy = -0.04, fp = front(ux, uy);
    const e = G(h, [fp.x, fp.y + 0.001, fp.z - ER * 0.5]); const inner = G(e); inner.scale.setScalar(ES);
    const ir = G(inner, [0, 0, 0.016]);
    const ball = A(new THREE.SphereGeometry(ER / ES, 28, 20), eyeMat, inner); ball.castShadow = false;
    ball.onBeforeRender = () => { ball.rotation.set(-ir.position.y * 28, ir.position.x * 32, 0); };
    // lids: shells just outside the eyeball, closing with the blink (the eye group squashes)
    const lidU = A(new THREE.SphereGeometry(ER / ES * 1.1, 28, 14, Math.PI * 0.08, Math.PI * 0.84, 0, Math.PI * 0.5), skin, inner, [0, 0.0, 0], [-0.45, 0, 0]); lidU.castShadow = false;
    const lidL = A(new THREE.SphereGeometry(ER / ES * 1.08, 28, 8, Math.PI * 0.1, Math.PI * 0.8, Math.PI * 0.62, Math.PI * 0.38), skin, inner, [0, 0, 0], [0.3, 0, 0]); lidL.castShadow = false;
    // the lash line rides on the edge of the upper lid
    const RL = ER / ES * 1.1, lg = G(lidU, [0, 0, 0]); lg.rotation.y = -0.4 * Math.PI;
    const lash = A(new THREE.TorusGeometry(RL * 1.005, (fem ? 0.0017 : 0.0011) / ES, 5, 28, Math.PI * 0.8), lashM, lg, [0, 0, 0], [Math.PI / 2, 0, 0]); lash.castShadow = false;
    if (fem) { const wing = A(new THREE.ConeGeometry(0.0013 / ES, 0.006 / ES, 4), lashM, lg, [0, 0, 0], [0, 0, 0]); const a = sx > 0 ? 0.02 * Math.PI : 0.78 * Math.PI; wing.position.set(Math.cos(a) * RL, 0.0004 / ES, Math.sin(a) * RL); wing.rotation.set(0, 0, -sx * 1.1); wing.castShadow = false; }
    // brows: tapered hair strokes over the ridge, in a scaled holder so their motion stays face-sized
    const bs = 0.45, bp = front(sx * 0.36, 0.165);
    const bA = G(h, [0, bp.y - 0.054 * bs, 0]); bA.scale.setScalar(bs);
    const brow = G(bA); brow.position.set(bp.x / bs, 0.054, (bp.z + 0.002) / bs);
    const bpts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, x = sx * (0.13 + t * 0.42), y = 0.155 + Math.sin(t * Math.PI * 0.9) * 0.05 - t * 0.03; const q = front(x, y); bpts.push(new THREE.Vector3((q.x - bp.x) / bs, (q.y - bp.y) / bs, (q.z - bp.z + 0.0015) / bs)); }
    const bcol = new THREE.Color(hijab ? '#2a1c14' : hs.color || '#1a1210').lerp(new THREE.Color('#2a1c14'), 0.3);
    const bg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bpts), 16, (fem ? 0.0028 : 0.0042) / bs, 6); const bpos = bg.attributes.position;
    for (let i = 0; i < bpos.count; i++) { const t = Math.floor(i / 7) / 16; const k = 1 - Math.pow(t, 2) * 0.75; const c = bpts[Math.min(8, Math.round(t * 8))]; bpos.setXYZ(i, c.x + (bpos.getX(i) - c.x) * k, c.y + (bpos.getY(i) - c.y) * k, c.z + (bpos.getZ(i) - c.z) * k * 0.4); }
    bg.computeVertexNormals(); A(bg, new THREE.MeshStandardMaterial({ color: bcol, roughness: 0.85 }), brow).castShadow = false;
    ch.eyes.push({ sx, e, ir, brow, lidU, lidL });
  }
  // mouth: the lips are sculpted and painted; the smile line and the open mouth move inside a scaled holder
  const mp = front(0, -0.503), ms = 0.62;
  const mA = G(h, [0, mp.y + 0.083 * ms, mp.z + 0.001]); mA.scale.setScalar(ms);
  ch.smileM = A(new THREE.TorusGeometry(0.034, 0.0022, 5, 20, Math.PI), new THREE.MeshStandardMaterial({ color: '#6a2a2a', roughness: 0.6 }), mA, [0, -0.083, 0], [0, 0, Math.PI], [1, 0.5, 0.3]); ch.smileM.castShadow = false;
  ch.mouthOpen = G(mA, [0, -0.085, -0.002]);
  A(new THREE.SphereGeometry(0.026, 18, 12, 0, TAU, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a0a0c', roughness: 0.8 }), ch.mouthOpen, [0, 0.006, 0], [0, 0, 0], [1.15, 1.3, 0.45]).castShadow = false;
  A(new THREE.BoxGeometry(0.036, 0.007, 0.006), new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.3 }), ch.mouthOpen, [0, 0.002, 0.004]).castShadow = false;
  ch.mouthOpen.scale.y = 0;
  ch.blushMat = new THREE.MeshBasicMaterial({ color: '#ff8a80', transparent: true, opacity: 0, depthWrite: false });
  ch.blush = [-1, 1].map(sx => { const q = front(sx * 0.48, -0.22); return A(new THREE.CircleGeometry(0.014, 16), ch.blushMat, h, [q.x, q.y, q.z + 0.002], [0, sx * 0.6, 0], [1.3, 0.8, 1]); });
  ch.eyeK = 1;
  // hair
  if (hijab) return buildHijab(ch, hs, fem, A, seed, MK.loose);
  const map = { ...Object.fromEntries([...Object.keys(MEN), ...Object.keys(WOM), ...Object.keys(TIES), ...Object.keys(BUNS), 'halfpony'].map(k => [k, k])), bun: 'bun', messy: 'messy', short: 'short', sidepart: 'sidepart', wavyshort: 'wavyshort', curly: 'curly', buzz: 'buzz', long: 'long', ponytail: 'ponytail', bob: 'bob', wavy: 'wavy', halfbun: 'halfbun', twinbun: 'twinbun', slick: 'slick', middle: 'middle', comma: 'comma', twoblock: 'twoblock', straight: 'straight' };
  const st = map[style] || (fem ? 'long' : 'twoblock');
  const lansia = MK.grey;
  const col = lansia ? '#9a9a96' : hs.color || '#17110f';
  const covered = (spec.acc || []).some(a => ['cap', 'beanie', 'helm', 'caping', 'chefhat', 'topi_koboi'].includes(a));
  const { strands, cap } = hairGeo(st, fem, seed & 1023, col, spec.skin);
  const hm = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: strandTex(), bumpMap: strandTex(), bumpScale: 0.6, roughness: 0.42, sheen: 0.35, sheenRoughness: 0.45, sheenColor: new THREE.Color(col).lerp(new THREE.Color('#ffffff'), 0.12), side: THREE.DoubleSide });
  if (!covered || fem) A(strands, hm, h).userData.hair = true;
  A(cap, cap.userData.fade ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }) : new THREE.MeshStandardMaterial({ color: new THREE.Color(col).multiplyScalar(0.85), roughness: 0.6 }), h).userData.hair = true;
  if (st === 'braid' || st === 'bubblepony') {   // a plaited braid down the back / bands on a bubble ponytail
    const bm = new THREE.MeshStandardMaterial({ color: new THREE.Color(col).multiplyScalar(0.92), roughness: 0.5, map: strandTex() });
    if (st === 'braid') for (let k = 0; k < 11; k++) { const y = -0.08 - k * 0.032, z = y > -0.2 ? -0.11 - (-0.08 - y) * 0.3 : -0.148, rr = 0.021 - k * 0.0009;
      for (const sx of [-1, 1]) A(new THREE.SphereGeometry(rr, 12, 8), bm, h, [sx * 0.009, y - (sx > 0 ? 0.016 : 0), z], [0.25, 0, sx * 0.65], [1, 1.6, 0.8]); }
    const band = new THREE.MeshStandardMaterial({ color: '#2a1d18', roughness: 0.6 });
    if (st === 'braid') A(new THREE.TorusGeometry(0.012, 0.004, 6, 14), band, h, [0, -0.43, -0.148], [Math.PI / 2, 0, 0]);
    else for (let k = 0; k < 3; k++) A(new THREE.TorusGeometry(0.026 - k * 0.003, 0.006, 6, 14), band, h, [0, -0.02 - k * 0.08, -0.175 - k * 0.012], [Math.PI / 2 - 0.3, 0, 0]);
  }
  if (hs.color2) { const hl = A(strands.clone(), new THREE.MeshStandardMaterial({ color: hs.color2, roughness: 0.4, transparent: true, opacity: 0.35, depthWrite: false }), h); hl.scale.setScalar(1.002); }
}

// ---- a draped hijab: a soft hood around the face, falling over the shoulders and chest
function buildHijab(ch, hs, fem, A, seed, loose = 0) {
  const col = hs.color || '#8a7a6a', m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.85, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(col).lerp(new THREE.Color('#ffffff'), 0.4), side: THREE.DoubleSide, bumpMap: fabricBump('cotton'), bumpScale: 0.004 });
  // the hood: rings from the oval face opening back to the nape, hugging the cheeks, wrapping under the chin
  const NA = 72, NS = 26, pos = [], idx = []; const elc = -0.12;
  const edge = (a) => { const az = Math.sin(a) * 0.8, el = elc + (Math.cos(a) > 0 ? Math.cos(a) * 0.66 : Math.cos(a) * 0.98); return new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)); };
  const backDir = new THREE.Vector3(0, 0.1, -1).normalize();
  const place = (d, s, a) => {
    const k = 0.985 + 0.06 * sm(s * 2.5), fold = 1 + 0.035 * Math.sin(a * 7 + d.y * 4) * sm(-d.y - 0.2);
    let X = d.x * 0.084 * k * fold, Y = d.y * 0.126 * k + 0.008, Z = d.z * 0.108 * k * fold - 0.004;
    if (d.y < -0.5) { const t = sm((-d.y - 0.5) / 0.5); X *= 1 - t * 0.28; Z = Z * (1 - t * 0.3) + t * 0.012; Y = -0.055 - t * 0.12; }
    return [X, Y, Z];
  };
  for (let i = 0; i <= NS; i++) { const s = i / NS; for (let j = 0; j <= NA; j++) { const a = j / NA * TAU, e = edge(a); const d = e.clone().lerp(backDir, s).normalize(); if (s > 0 && s < 1) { const t = Math.sin(s * Math.PI); d.addScaledVector(e.clone().add(backDir).normalize(), 0).normalize(); } pos.push(...place(d, s, a)); } }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  A(g, m, ch.head);
  // the rolled edge round the face
  const rim = []; for (let j = 0; j <= NA; j++) { const a = j / NA * TAU; const [X, Y, Z] = place(edge(a), 0, a); rim.push(new THREE.Vector3(X, Y, Z)); }
  A(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 96, 0.0045, 8, true), m, ch.head);
  // the drape over the shoulders and chest (longer in front), with hanging folds
  const rings = []; for (let i = 0; i <= 9; i++) { const t = i / 9; rings.push({ y: 0.5 - t * 0.33, rx: 0.075 + t * (0.17 + loose * 0.02) + (t > 0.5 ? (t - 0.5) * 0.045 : 0), rz: 0.077 + t * (0.125 + loose * 0.045), cz: 0.014 }); }   // loose enough to lie over an oversized sweater or jacket
  A(loft(rings, { n: 56, fold: (u, v, a) => 0.035 * Math.sin(a * 9 + 0.7) * sm(v * 2) + 0.02 * Math.sin(a * 17) * sm(v * 2 - 0.5), dy: (u, v, a) => -(Math.cos(a) * 0.5 + 0.5) * 0.09 * v - Math.abs(Math.sin(a * 3)) * 0.01 * v }), m, ch.chest);
}
