// alam.js — living plants and nature places for motion-3D aan
// Trees grow real branches (tapered, bark-textured) and carry leaf clusters drawn on cards that flutter in the wind;
// bushes, grass tufts and flower beds (tulip, rose, daisy, lupin, lavender, peony, daffodil) are instanced so a garden
// can hold thousands of blooms. Nature sets: flower garden with gazebo, sunlit forest, riverside, duck pond,
// rolling hills with a flower border, and a blossom tree with a swing.
import { THREE, M, mesh, group, rng, noise1 } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const WIND = { value: 0 };
const TEX = new Map();
function tex(key, w, h, draw, o = {}) {
  if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (!o.data) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 4; TEX.set(key, t); return t;
}
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

// ---------- textures ----------
// a cluster of leaves on a transparent card: each leaf has a light and a dark half and a midrib
function leafCard(kind) {
  return tex('leaf:' + kind, 256, 256, (x, W, H) => {
    const r = rng(kind.length * 7 + 3);
    const P = {
      daun: { n: 26, len: [34, 54], wid: 0.42, h: [88, 112], s: [38, 60], l: [24, 44] },
      semak: { n: 46, len: [18, 30], wid: 0.5, h: [86, 120], s: [35, 55], l: [22, 40] },
      jarum: { n: 0 }, rumput: { n: 0 },
      sakura: { n: 10, len: [26, 40], wid: 0.45, h: [90, 110], s: [30, 50], l: [28, 42] },
      tulip: { n: 7, len: [70, 110], wid: 0.22, h: [95, 115], s: [30, 45], l: [30, 44] },
    }[kind];
    for (let i = 0; i < (P.n || 0); i++) {
      const cx = W / 2 + (r() - 0.5) * W * 0.72, cy = H / 2 + (r() - 0.5) * H * 0.72;
      const len = P.len[0] + r() * (P.len[1] - P.len[0]), wd = len * P.wid, a = r() * TAU;
      const hh = P.h[0] + r() * (P.h[1] - P.h[0]), ss = P.s[0] + r() * (P.s[1] - P.s[0]), ll = P.l[0] + r() * (P.l[1] - P.l[0]);
      x.save(); x.translate(cx, cy); x.rotate(a);
      for (const side of [-1, 1]) {
        x.beginPath(); x.moveTo(-len / 2, 0); x.quadraticCurveTo(0, side * wd, len / 2, 0); x.closePath();
        x.fillStyle = hsl(hh, ss, ll + (side > 0 ? 7 : 0)); x.fill();
      }
      x.strokeStyle = hsl(hh, ss - 10, ll + 16, 0.7); x.lineWidth = 1.2; x.beginPath(); x.moveTo(-len / 2, 0); x.lineTo(len / 2, 0); x.stroke();
      x.strokeStyle = hsl(hh, ss - 10, ll + 12, 0.3); x.lineWidth = 0.7;
      for (let k = 1; k < 5; k++) { const u = -len / 2 + k * len / 5; for (const side of [-1, 1]) { x.beginPath(); x.moveTo(u, 0); x.lineTo(u + len * 0.12, side * wd * 0.42); x.stroke(); } }
      x.restore();
    }
    if (kind === 'sakura') {   // blossoms: five notched petals, pale centres
      for (let i = 0; i < 150; i++) {
        const cx = 20 + r() * (W - 40), cy = 20 + r() * (H - 40), R = 4 + r() * 4, l = 78 + r() * 14;
        for (let p = 0; p < 5; p++) { const a = p / 5 * TAU + r(); x.beginPath(); x.ellipse(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55, R * 0.55, R * 0.38, a, 0, TAU); x.fillStyle = hsl(340 + r() * 12, 70 + r() * 20, l - p * 1.5); x.fill(); }
        x.fillStyle = hsl(330, 60, 55); x.beginPath(); x.arc(cx, cy, R * 0.18, 0, TAU); x.fill();
      }
    }
    if (kind === 'jarum') {   // pine needles: fans of thin dark strokes along twigs
      for (let i = 0; i < 18; i++) {
        const cx = 20 + r() * (W - 40), cy = 20 + r() * (H - 40), a = r() * TAU, L = 50 + r() * 50;
        const dx = Math.cos(a), dy = Math.sin(a);
        x.strokeStyle = hsl(30, 30, 22); x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + dx * L, cy + dy * L); x.stroke();
        for (let k = 0; k < 26; k++) { const u = k / 26 * L, px = cx + dx * u, py = cy + dy * u; for (const s of [-1, 1]) { const b = a + s * (0.7 + r() * 0.3); x.strokeStyle = hsl(120 + r() * 30, 35 + r() * 20, 16 + r() * 16); x.lineWidth = 1.3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * 16, py + Math.sin(b) * 16); x.stroke(); } }
      }
    }
    if (kind === 'rumput') {   // a tuft of blades from the bottom edge
      for (let i = 0; i < 70; i++) {
        const bx = W * 0.15 + r() * W * 0.7, bh = H * (0.45 + r() * 0.55), lean = (r() - 0.5) * W * 0.5, w0 = 2 + r() * 3;
        x.beginPath(); x.moveTo(bx - w0, H); x.quadraticCurveTo(bx + lean * 0.3, H - bh * 0.6, bx + lean, H - bh); x.quadraticCurveTo(bx + lean * 0.3 + w0, H - bh * 0.6, bx + w0, H); x.closePath();
        x.fillStyle = hsl(78 + r() * 34, 40 + r() * 25, 22 + r() * 22); x.fill();
      }
    }
  });
}
// tree bark: vertical ridges and fissures with lichen dots (repeats around the branch)
const barkTex = (c = 'coklat') => tex('bark:' + c, 256, 512, (x, W, H) => {
  const r = rng(11), base = c === 'abu' ? [30, 10, 34] : c === 'merah' ? [16, 30, 26] : [24, 24, 24];
  x.fillStyle = hsl(base[0], base[1], base[2]); x.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) { const px = r() * W, w = 2 + r() * 7; x.fillStyle = hsl(base[0], base[1], base[2] + (r() - 0.6) * 18, 0.7); let y = 0; x.beginPath(); x.moveTo(px, 0); while (y < H) { y += 20 + r() * 40; x.lineTo(px + (r() - 0.5) * 6, y); } x.lineWidth = w; x.strokeStyle = x.fillStyle; x.stroke(); }
  for (let i = 0; i < 90; i++) { x.fillStyle = hsl(base[0], base[1], 8, 0.6); x.fillRect(r() * W, r() * H, 1.5 + r() * 2, 10 + r() * 40); }
  for (let i = 0; i < 70; i++) { x.fillStyle = hsl(80 + r() * 30, 25, 45, 0.25); x.beginPath(); x.arc(r() * W, r() * H, 2 + r() * 6, 0, TAU); x.fill(); }
});
const lawnTex = () => tex('lawn', 512, 512, (x, W, H) => {
  const r = rng(5); x.fillStyle = hsl(92, 45, 34); x.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { x.fillStyle = hsl(80 + r() * 30, 40 + r() * 25, 24 + r() * 24, 0.8); const px = r() * W, py = r() * H; x.fillRect(px, py, 1.2, 3 + r() * 5); }
});
const soilTex = () => tex('soil', 256, 256, (x, W, H) => { const r = rng(8); x.fillStyle = '#4a3828'; x.fillRect(0, 0, W, H); for (let i = 0; i < 2400; i++) { x.fillStyle = hsl(25 + r() * 15, 25 + r() * 15, 14 + r() * 20); x.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3); } });
const stoneTex = () => tex('stone', 256, 256, (x, W, H) => { const r = rng(9); x.fillStyle = '#b9b2a4'; x.fillRect(0, 0, W, H); for (let i = 0; i < 3000; i++) { x.fillStyle = hsl(35 + r() * 20, 8 + r() * 10, 50 + r() * 30, 0.6); x.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); } });
const gravelTex = () => tex('gravel', 256, 256, (x, W, H) => { const r = rng(10); x.fillStyle = '#9b9286'; x.fillRect(0, 0, W, H); for (let i = 0; i < 1400; i++) { x.fillStyle = hsl(30, 6 + r() * 10, 35 + r() * 40); x.beginPath(); x.arc(r() * W, r() * H, 1 + r() * 3, 0, TAU); x.fill(); } });
const waterNormal = () => tex('waterN', 256, 256, (x, W, H) => {
  const id = x.createImageData(W, H); const h = (i, j) => Math.sin(i * 0.11 + Math.sin(j * 0.07) * 2) + Math.sin(j * 0.13 + Math.sin(i * 0.05) * 3) * 0.7 + Math.sin((i + j) * 0.21) * 0.3;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const dx = h(i + 1, j) - h(i - 1, j), dy = h(i, j + 1) - h(i, j - 1), k = (j * W + i) * 4; id.data[k] = 128 + dx * 50; id.data[k + 1] = 128 + dy * 50; id.data[k + 2] = 255; id.data[k + 3] = 255; }
  x.putImageData(id, 0, 0);
}, { data: true });
const daisyTex = () => tex('daisy', 128, 128, (x, W, H) => {
  const cx = W / 2, cy = H / 2;
  for (let p = 0; p < 18; p++) { const a = p / 18 * TAU; x.save(); x.translate(cx, cy); x.rotate(a); x.beginPath(); x.ellipse(32, 0, 28, 7, 0, 0, TAU); x.fillStyle = p % 2 ? '#ffffff' : '#f3f1ec'; x.fill(); x.strokeStyle = 'rgba(0,0,0,.08)'; x.stroke(); x.restore(); }
  const g = x.createRadialGradient(cx, cy, 2, cx, cy, 16); g.addColorStop(0, '#e8a010'); g.addColorStop(1, '#f6cf2a'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 15, 0, TAU); x.fill();
}, { clamp: true });
const floretTex = () => tex('floret', 64, 128, (x, W, H) => { const r = rng(4); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { const v = 55 + r() * 45; x.fillStyle = `rgb(${v * 2.4},${v * 2.4},${v * 2.4})`; x.beginPath(); x.arc(r() * W, r() * H, 3 + r() * 3, 0, TAU); x.fill(); } });
const roseTex = () => tex('rose', 128, 128, (x, W, H) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); for (let i = 0; i < 14; i++) { x.strokeStyle = `rgba(0,0,0,${0.12 + i * 0.012})`; x.lineWidth = 2; x.beginPath(); x.arc(W / 2 + Math.sin(i) * 4, H / 2 + Math.cos(i) * 4, 4 + i * 4, i, i + 4.2); x.stroke(); } });

// ---------- materials ----------
const MAT = new Map();
function leafMat(kind) {
  const k = 'leaf:' + kind; if (MAT.has(k)) return MAT.get(k);
  const m = new THREE.MeshStandardMaterial({ map: leafCard(kind), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.72, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = WIND;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #else
        vec3 ip = vec3(0.0);
      #endif
      float ph = ip.x * 1.7 + ip.z * 1.3 + ip.y * 0.9;
      transformed += vec3(sin(uWind * 2.1 + ph) * 0.05, sin(uWind * 3.3 + ph * 1.4) * 0.03, cos(uWind * 1.8 + ph) * 0.05) * (0.4 + uv.y);`);
  };
  m.customProgramCacheKey = () => 'leafwind';
  MAT.set(k, m); return m;
}
const barkMat = (c) => MAT.get('bark:' + c) || (MAT.set('bark:' + c, new THREE.MeshStandardMaterial({ map: barkTex(c), bumpMap: barkTex(c), bumpScale: 2.5, roughness: 0.95, color: '#ffffff' })), MAT.get('bark:' + c));

// a tapered branch along a curve: TubeGeometry rings pulled in toward the centre line
function branchGeo(pts, r0, r1, radial = 7) {
  const curve = new THREE.CatmullRomCurve3(pts), seg = Math.max(3, pts.length * 3);
  const g = new THREE.TubeGeometry(curve, seg, 1, radial, false), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, c = curve.getPointAt(u), rr = r0 + (r1 - r0) * Math.pow(u, 0.8);
    for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; const v = new THREE.Vector3().fromBufferAttribute(p, k).sub(c); const flare = u < 0.06 && r0 > 0.12 ? 1 + (0.06 - u) * 8 * (0.5 + 0.5 * Math.sin(j * 2.3)) : 1; v.multiplyScalar(rr * flare); p.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z); uv.setXY(k, j / radial * Math.max(1, Math.round(rr * 18)), u * curve.getLength() * 1.4); }
  }
  g.computeVertexNormals(); return g;
}

// ---------- trees ----------
// species: rindang (broad shade tree), sakura (blossom), pinus (conifer), cemara (tall cypress), willow (weeping)
const TREES = new Map();
function treeTemplate(kind, seed) {
  const key = kind + ':' + seed; if (TREES.has(key)) return TREES.get(key);
  const r = rng(seed * 31 + kind.length), g = new THREE.Group(), geos = [], leaves = [];
  const leafKind = kind === 'sakura' ? 'sakura' : kind === 'pinus' || kind === 'cemara' ? 'jarum' : 'daun';
  const up = new THREE.Vector3(0, 1, 0);
  // grow(base, dir, len, r0, depth)
  const grow = (base, dir, len, r0, depth, maxD) => {
    const pts = [base.clone()]; let p = base.clone(), d = dir.clone();
    const n = 4;
    for (let i = 1; i <= n; i++) {
      d.add(new THREE.Vector3((r() - 0.5) * 0.35, kind === 'willow' && depth > 1 ? -0.12 * i : 0.05, (r() - 0.5) * 0.35)).normalize();
      if (kind === 'sakura' && depth > 0) d.y *= 0.8;
      p = p.clone().addScaledVector(d, len / n); pts.push(p);
    }
    const r1 = depth >= maxD ? r0 * 0.25 : r0 * 0.55;
    geos.push(branchGeo(pts, r0, r1, depth === 0 ? 10 : depth === 1 ? 7 : 5));
    if (depth >= maxD) { leaves.push(p.clone()); leaves.push(pts[2].clone()); return; }
    const kids = depth === 0 ? (kind === 'sakura' ? 4 : 3 + Math.floor(r() * 2)) : 2 + Math.floor(r() * 2);
    for (let k = 0; k < kids; k++) {
      const at = depth === 0 ? 0.55 + 0.4 * (k / kids) + r() * 0.08 : 0.5 + r() * 0.5;
      const bi = Math.min(pts.length - 1, Math.round(at * (pts.length - 1)));
      const az = (k / kids) * TAU + r() * 0.9, tilt = kind === 'sakura' ? 0.85 + r() * 0.3 : kind === 'willow' ? 0.7 : 0.45 + r() * 0.35;
      const nd = new THREE.Vector3(Math.sin(az) * Math.sin(tilt), Math.cos(tilt), Math.cos(az) * Math.sin(tilt)).lerp(d, 0.25).normalize();
      grow(pts[bi], nd, len * (0.62 + r() * 0.2), r1 * (0.8 + r() * 0.2), depth + 1, maxD);
    }
  };
  let H = 1, crown = null;
  if (kind === 'pinus' || kind === 'cemara') {
    H = kind === 'pinus' ? 9 + r() * 3 : 7 + r() * 2;
    geos.push(branchGeo([new THREE.Vector3(0, 0, 0), new THREE.Vector3((r() - 0.5) * 0.2, H * 0.5, 0), new THREE.Vector3((r() - 0.5) * 0.3, H, 0)], kind === 'pinus' ? 0.26 : 0.18, 0.03, 9));
    // whorls of short drooping branches, wide at the bottom
    const n0 = kind === 'pinus' ? 14 : 18;
    for (let i = 0; i < n0; i++) {
      const y = H * (0.28 + 0.72 * i / n0), w = (kind === 'pinus' ? 2.3 : 1.0) * (1 - i / n0) + 0.25;
      for (let k = 0; k < 5; k++) { const a = r() * TAU, e = new THREE.Vector3(Math.cos(a) * w, y - w * 0.35, Math.sin(a) * w); geos.push(branchGeo([new THREE.Vector3(0, y, 0), new THREE.Vector3(Math.cos(a) * w * 0.5, y - w * 0.1, Math.sin(a) * w * 0.5), e], 0.05, 0.015, 4)); leaves.push(e); leaves.push(new THREE.Vector3(Math.cos(a) * w * 0.55, y - w * 0.15, Math.sin(a) * w * 0.55)); }
    }
  } else {
    const trunkH = kind === 'sakura' ? 1.7 : kind === 'willow' ? 2.4 : 2.6 + r() * 0.8;
    const lean = new THREE.Vector3((r() - 0.5) * 0.25, 1, (r() - 0.5) * 0.25).normalize();
    grow(new THREE.Vector3(0, -0.1, 0), lean, trunkH, kind === 'sakura' ? 0.34 : 0.28, 0, 3);
    H = trunkH * 2.6;
  }
  const wood = new THREE.Mesh(mergeGeometries(geos), barkMat(kind === 'sakura' ? 'abu' : kind === 'pinus' ? 'merah' : 'coklat'));
  wood.castShadow = true; wood.receiveShadow = true; g.add(wood); geos.forEach(x => x.dispose());
  // leaf cards: around each twig tip, plus fill of the crown
  const box = new THREE.Box3(); leaves.forEach(p => box.expandByPoint(p)); const ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  const per = kind === 'pinus' || kind === 'cemara' ? 6 : kind === 'sakura' ? 24 : kind === 'willow' ? 12 : 13;
  const N = leaves.length * per, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), leafMat(leafKind), N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new THREE.Vector3(), col = new THREE.Color();
  let n = 0;
  for (const tp of leaves) for (let k = 0; k < per; k++) {
    const spread = kind === 'pinus' || kind === 'cemara' ? 0.5 : kind === 'sakura' ? 0.95 : 0.85;
    const p = tp.clone().add(new THREE.Vector3((r() - 0.5) * 2 * spread, (r() - 0.5) * spread * (kind === 'willow' ? 2.6 : 1.4) - (kind === 'willow' ? 0.8 : 0), (r() - 0.5) * 2 * spread));
    const out = p.clone().sub(ctr); out.y *= 0.6;
    e.set(-Math.PI / 2 + (r() - 0.5) * 1.6, Math.atan2(out.x, out.z) + (r() - 0.5) * 1.2, (r() - 0.5) * 1.2); q.setFromEuler(e);
    const sc = (kind === 'willow' ? 1.0 : kind === 'pinus' ? 1.35 : kind === 'sakura' ? 0.85 : 1.3) * (0.75 + r() * 0.5); s3.set(sc, kind === 'willow' ? sc * 1.8 : sc, sc);
    m4.compose(p, q, s3); im.setMatrixAt(n, m4);
    // outer leaves catch the sun: lighter and yellower, inner ones darker
    const outK = Math.min(1, out.length() / Math.max(0.5, sz.length() * 0.4));
    if (kind === 'sakura') col.setHSL(0.95 + r() * 0.03, 0.55, 0.78 + r() * 0.1).multiplyScalar(1.0);
    else col.setRGB(0.75 + outK * 0.35 + r() * 0.1, 0.78 + outK * 0.3 + r() * 0.08, 0.6 + outK * 0.2);
    im.setColorAt(n, col); n++;
  }
  im.count = n; im.castShadow = true; im.receiveShadow = true; g.add(im);
  const T = { g, H }; TREES.set(key, T); return T;
}
// place a tree: a clone that shares geometry and materials with its template
export function pohon(root, x, z, s = 1, kind = 'rindang', seed = 1, y = 0) {
  const T = treeTemplate(kind, (seed % 5) + 1);
  const g = T.g.clone(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = seed * 1.7; root.add(g);
  g.userData.sway = seed; return g;
}

// ---------- bushes, hedges, grass ----------
export function semak(root, x, z, s = 1, o = {}) {
  const r = rng(o.seed || Math.round(x * 13 + z * 7)), g = group(root, [x, o.y || 0, z]);
  const N = Math.round(70 * s * s * (o.dense || 1)), im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), leafMat('semak'), N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(), base = new THREE.Color(o.tint || '#ffffff');
  const W = o.w || 1, Hh = o.h || 0.8;
  for (let i = 0; i < N; i++) {
    const a = r() * TAU, u = Math.pow(r(), 0.35), el = r() * Math.PI / 2;
    const p = new THREE.Vector3(Math.cos(a) * Math.cos(el) * u * W * 0.6 * s, Math.sin(el) * u * Hh * s + 0.12 * s, Math.sin(a) * Math.cos(el) * u * (o.d || W) * 0.6 * s);
    e.set(r() * TAU, r() * TAU, r() * TAU); q.setFromEuler(e); const sc = (0.35 + r() * 0.3) * s;
    m4.compose(p, q, new THREE.Vector3(sc, sc, sc)); im.setMatrixAt(i, m4);
    const lk = 0.75 + u * 0.4; col.setRGB(lk, lk, lk * 0.92).multiply(base); im.setColorAt(i, col);
  }
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  if (o.bunga) bunga(g, { n: Math.round(N * 0.5), at: () => { const a = r() * TAU, el = 0.15 + r() * 1.3; return [Math.cos(a) * Math.cos(el) * W * 0.62 * s, Math.sin(el) * Hh * s + 0.14 * s, Math.sin(a) * Math.cos(el) * (o.d || W) * 0.62 * s]; }, jenis: o.bunga, warna: o.warna, stem: false, seed: o.seed });
  return g;
}
// a clipped hedge: a box of leaf cards
export function pagarSemak(root, x, z, len, rotY = 0, h = 0.9) {
  const g = group(root, [x, 0, z]); g.rotation.y = rotY;
  for (let i = 0; i < Math.ceil(len / 1.1); i++) semak(g, -len / 2 + 0.55 + i * 1.1, 0, 1, { w: 1.2, d: 0.7, h, dense: 1.4, seed: i + 50, tint: '#d8e8c8' });
  return g;
}
// grass tufts scattered by a sampler (area around the actors gets the most)
export function rumput(root, n, at, o = {}) {
  const r = rng(o.seed || 7), geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
  const crossed = mergeGeometries([geo, geo.clone().rotateY(Math.PI / 2)]);
  const im = new THREE.InstancedMesh(crossed, leafMat('rumput'), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  let k = 0;
  for (let i = 0; i < n; i++) { const p = at(r); if (!p) continue; q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.2, r() * TAU, (r() - 0.5) * 0.2)); const s = (o.h || 0.32) * (0.6 + r() * 0.8); m4.compose(new THREE.Vector3(p[0], p[1] || 0, p[2]), q, new THREE.Vector3(s * 1.2, s, s * 1.2)); im.setMatrixAt(k, m4); const l = (o.light || 1.15) * (0.85 + r() * 0.3); im.setColorAt(k, col.setRGB(l, l * 1.02, l * 0.85)); k++; }
  im.count = k; im.receiveShadow = true; root.add(im); return im;
}

// ---------- flowers ----------
// heads: tulip cup, rose (layered ball), daisy (flat card), lupin / lavender spikes, peony puff, daffodil
const HEAD = {};
const headGeo = (j) => HEAD[j] || (HEAD[j] = (() => {
  if (j === 'tulip') { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(0.001 + Math.sin(t * Math.PI * 0.92) * 0.032 * (1 - t * 0.18), t * 0.075)); } const g = new THREE.LatheGeometry(pts, 12); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.05) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, y + Math.max(0, Math.cos(a * 3)) * 0.012); } } g.computeVertexNormals(); return g; }
  if (j === 'mawar') { const g = new THREE.IcosahedronGeometry(0.038, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x) * 5 + v.y * 60; v.multiplyScalar(1 + Math.sin(a) * 0.08); v.y *= 0.78; p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
  if (j === 'peony') { const g = new THREE.IcosahedronGeometry(0.06, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(1 + noise1(v.x * 80 + v.z * 50, 3) * 0.14); v.y *= 0.8; p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
  if (j === 'daisy' || j === 'daffodil') { const g = new THREE.CircleGeometry(0.045, 12); g.rotateX(-Math.PI / 2); return g; }
  if (j === 'lupin') { const g = new THREE.ConeGeometry(0.04, 0.36, 8, 4); g.translate(0, 0.18, 0); return g; }
  if (j === 'lavender') { const g = new THREE.ConeGeometry(0.018, 0.2, 6, 2); g.translate(0, 0.1, 0); return g; }
  if (j === 'kecil') { const g = new THREE.IcosahedronGeometry(0.022, 1); g.scale(1, 0.7, 1); return g; }
  return new THREE.SphereGeometry(0.03, 8, 6);
})());
const headMat = (j) => {
  const k = 'head:' + j; if (MAT.has(k)) return MAT.get(k);
  const o = { roughness: 0.55, metalness: 0 };
  if (j === 'daisy' || j === 'daffodil') Object.assign(o, { map: daisyTex(), alphaTest: 0.3, side: THREE.DoubleSide });
  if (j === 'lupin' || j === 'lavender') Object.assign(o, { map: floretTex(), bumpMap: floretTex(), bumpScale: 3, roughness: 0.8 });
  if (j === 'mawar' || j === 'peony') Object.assign(o, { map: roseTex(), roughness: 0.6 });
  if (j === 'tulip') Object.assign(o, { side: THREE.DoubleSide, roughness: 0.45 });
  const m = new THREE.MeshStandardMaterial(o);
  if (j !== 'daisy' && j !== 'daffodil') { m.emissive = new THREE.Color('#000000'); }
  MAT.set(k, m); return m;
};
const PAL = {
  tulip: ['#f6a6b8', '#ef7f9a', '#e83f5b', '#f6e05a', '#c34da8', '#ffffff', '#ff9a6a', '#f8c0c8'],
  mawar: ['#c8102e', '#e94d6a', '#f7a8b8', '#fff4ec', '#f9c49a', '#d6336c'],
  daisy: ['#ffffff', '#fffaf0'], daffodil: ['#f7d21f', '#ffe14a'],
  lupin: ['#c2187a', '#e85d9f', '#7a3fb0', '#5a2d91', '#f2a1c2'], lavender: ['#8a6bc9', '#a58ad8', '#6f52b5'],
  peony: ['#f4a5c0', '#f8c3d3', '#e86a9a', '#fde1ea'], kecil: ['#8fb3ff', '#ffffff', '#ff8a5a', '#ffd23f', '#e94d8a', '#b07ad6'],
};
// bunga(root, { n, at: () => [x,y,z], jenis, warna, h, stem, seed })
export function bunga(root, o) {
  const r = rng((o.seed || 3) + 101), j = o.jenis || 'tulip', n = o.n || 60, pal = (o.warna || PAL[j] || PAL.kecil).map(c => new THREE.Color(c));
  const stemH = o.h || ({ tulip: 0.42, mawar: 0.5, daisy: 0.38, daffodil: 0.36, lupin: 0.55, lavender: 0.45, peony: 0.5, kecil: 0.22 }[j] || 0.35);
  const heads = new THREE.InstancedMesh(headGeo(j), headMat(j), n);
  const stems = o.stem === false ? null : new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004, 0.006, 1, 4).translate(0, 0.5, 0), M('#4f7a2e', { roughness: 0.8 }), n);
  const lv = o.stem === false ? null : new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), leafMat(j === 'tulip' || j === 'daffodil' ? 'tulip' : 'semak'), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const p = o.at(r), h = stemH * (0.75 + r() * 0.5), lx = (r() - 0.5) * 0.12, lz = (r() - 0.5) * 0.12;
    const top = new THREE.Vector3(p[0] + lx * h, (p[1] || 0) + (o.stem === false ? 0 : h), p[2] + lz * h);
    if (stems) { q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(lx, 1, lz).normalize()); m4.compose(new THREE.Vector3(p[0], p[1] || 0, p[2]), q, new THREE.Vector3(1, h, 1)); stems.setMatrixAt(i, m4); }
    if (lv) { e.set((r() - 0.5) * 0.5, r() * TAU, 0); q.setFromEuler(e); const ls = j === 'tulip' || j === 'daffodil' ? h * 0.7 : h * 0.5; m4.compose(new THREE.Vector3(p[0], p[1] || 0, p[2]), q, new THREE.Vector3(ls * 0.8, ls, ls)); lv.setMatrixAt(i, m4); const l = 0.8 + r() * 0.3; lv.setColorAt(i, col.setRGB(l, l, l)); }
    e.set(j === 'daisy' || j === 'daffodil' ? (r() - 0.5) * 0.9 + 0.3 : (r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3); q.setFromEuler(e);
    const hs = (o.size || 1) * (0.8 + r() * 0.45); m4.compose(top, q, new THREE.Vector3(hs, hs, hs)); heads.setMatrixAt(i, m4);
    col.copy(pal[Math.floor(r() * pal.length)]); const v = 0.88 + r() * 0.2; col.multiplyScalar(v); heads.setColorAt(i, col);
  }
  heads.castShadow = true; root.add(heads); if (stems) root.add(stems); if (lv) { lv.castShadow = true; root.add(lv); }
  // daffodils get a trumpet in the middle
  if (j === 'daffodil') { const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.01, 0.03, 8), M('#f2a81a', { roughness: 0.6 }), n); const tm = new THREE.Matrix4(); for (let i = 0; i < n; i++) { heads.getMatrixAt(i, tm); tr.setMatrixAt(i, tm.multiply(new THREE.Matrix4().makeTranslation(0, 0.015, 0))); } root.add(tr); }
  return heads;
}
// a flower bed: soil patch, a band of foliage and a mix of blooms (inside a polygon given by a test function)
export function petakBunga(root, cx, cz, w, d, jenis = ['tulip'], o = {}) {
  const g = group(root, [cx, 0, cz]); g.rotation.y = o.rot || 0; const r = rng(o.seed || 9);
  const ell = o.ellipse !== false;
  const inside = (x, z) => ell ? (x * x) / (w * w / 4) + (z * z) / (d * d / 4) < 1 : Math.abs(x) < w / 2 && Math.abs(z) < d / 2;
  const at = () => { for (let k = 0; k < 20; k++) { const x = (r() - 0.5) * w, z = (r() - 0.5) * d; if (inside(x, z)) return [x, 0.04, z]; } return [0, 0.04, 0]; };
  if (o.soil !== false) { const sg = ell ? new THREE.CircleGeometry(0.5, 32).scale(w, d, 1) : new THREE.PlaneGeometry(w, d); const s = mesh(sg, new THREE.MeshStandardMaterial({ map: soilTex(), roughness: 1 }), g, [0, 0.012, 0], [-Math.PI / 2, 0, 0]); s.castShadow = false; s.receiveShadow = true; }
  const area = w * d * (ell ? 0.785 : 1), dens = o.dens || 40;
  // low foliage under the flowers
  rumput(g, Math.round(area * 10), (rr) => at(), { h: 0.22, seed: (o.seed || 9) + 4 });
  jenis.forEach((j, i) => bunga(g, { n: Math.round(area * dens / jenis.length), at, jenis: j, warna: o.warna?.[i], seed: (o.seed || 9) + i * 13, size: o.size }));
  if (o.edge) { const n = Math.round((w + d) * 3.2); for (let i = 0; i < n; i++) { const a = i / n * TAU; const st = mesh(new THREE.DodecahedronGeometry(0.09, 0), new THREE.MeshStandardMaterial({ map: stoneTex(), roughness: 0.9, color: '#d8d2c6' }), g, [Math.cos(a) * w / 2, 0.04, Math.sin(a) * d / 2], [r(), r(), r()], [1.3, 0.6, 1]); st.castShadow = false; } }
  return g;
}

// ---------- ground, water, hills, sky things ----------
function lawn(root, size = 140, tint = '#ffffff') {
  const t = lawnTex(); t.repeat.set(size / 3, size / 3);
  const m = mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: 0.95 }), root, [0, 0, 0], [-Math.PI / 2, 0, 0]); m.castShadow = false; m.receiveShadow = true; return m;
}
// rolling ground: flat in the middle where people stand, hills further out
function hills(root, size, amp, tint, o = {}) {
  const g = new THREE.PlaneGeometry(size, size, o.seg || 120, o.seg || 120); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, flat = o.flat || 14;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); const k = Math.max(0, Math.min(1, (d - flat) / (size * 0.25))); p.setY(i, (noise1(x * 0.03, 2) * noise1(z * 0.025, 5) * 2 + noise1((x + z) * 0.05, 9) * 0.6) * amp * k * k + (o.bowl ? k * k * amp * 0.5 : 0) - (o.carve ? o.carve(x, z) : 0)); }
  g.computeVertexNormals(); const t = lawnTex(); t.repeat.set(size / 3, size / 3);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, color: tint || '#ffffff', roughness: 0.95 })); m.receiveShadow = true; root.add(m);
  return (x, z) => { const d = Math.hypot(x, z), k = Math.max(0, Math.min(1, (d - flat) / (size * 0.25))); return (noise1(x * 0.03, 2) * noise1(z * 0.025, 5) * 2 + noise1((x + z) * 0.05, 9) * 0.6) * amp * k * k + (o.bowl ? k * k * amp * 0.5 : 0) - (o.carve ? o.carve(x, z) : 0); };
}
// far mountains: a jagged ring, hazy blue toward the horizon
function gunung(root, R, H, col = '#7f97a8', seed = 3) {
  const n = 160, pos = [], idx = [];
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, h = H * (0.45 + 0.55 * Math.abs(noise1(i * 0.09, seed)) + 0.25 * noise1(i * 0.35, seed + 2)); pos.push(Math.cos(a) * R, -2, Math.sin(a) * R, Math.cos(a) * R, h, Math.sin(a) * R); }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: 1, side: THREE.DoubleSide, emissive: new THREE.Color('#a8c0d8'), emissiveIntensity: 0.22, fog: false })); m.castShadow = false; m.receiveShadow = false; root.add(m); return m;
}
// water: dark glossy surface with moving ripples over a visible bed
function air(root, geo, o = {}) {
  const n = waterNormal(); n.repeat.set(o.rep || 6, o.rep || 6);
  const m = new THREE.MeshPhysicalMaterial({ color: o.color || '#2d5a4c', roughness: o.clear ? 0.02 : 0.06, ior: 1.33, specularIntensity: o.clear ? 1 : 0.5, metalness: 0.05, normalMap: n, normalScale: new THREE.Vector2(o.clear ? 0.16 : 0.35, o.clear ? 0.16 : 0.35), transparent: true, depthWrite: !o.clear, opacity: o.opacity ?? 0.86, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4 });
  const w = new THREE.Mesh(geo, m); w.position.y = o.y ?? 0.02; w.receiveShadow = true; w.castShadow = false; root.add(w);
  return (t) => { n.offset.set(t * 0.012 * (o.flow || 1), t * 0.03 * (o.flow || 0.4)); };
}
// water lilies: round pads with a notch, a few pale flowers, bobbing gently
function teratai(root, dyn, cx, cz, rx, rz, y, n, r, o = {}) {
  const pad = new THREE.CircleGeometry(0.32, 18, 0.25, TAU - 0.5); pad.rotateX(-Math.PI / 2);
  const pm = new THREE.MeshStandardMaterial({ color: o.pad || '#4f8a3c', roughness: 0.55, side: THREE.DoubleSide });
  const fm = new THREE.MeshStandardMaterial({ color: o.flower || '#fbe6ee', roughness: 0.5, emissive: o.glow || '#000000', emissiveIntensity: o.glow ? 1.4 : 0 });
  const items = [];
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = 0.35 + r() * 0.55, g = group(root, [cx + Math.cos(a) * rx * d, y, cz + Math.sin(a) * rz * d]);
    const k = 2 + Math.floor(r() * 4); for (let j = 0; j < k; j++) { const p = mesh(pad, pm, g, [(r() - 0.5) * 1.2, 0.005 * j, (r() - 0.5) * 1.2], [0, r() * TAU, 0], [0.6 + r() * 0.8, 1, 0.6 + r() * 0.8], false); p.receiveShadow = true; }
    if (i % 2 === 0 || o.glow) { const f = group(g, [(r() - 0.5) * 0.6, 0.03, (r() - 0.5) * 0.6]); for (let j = 0; j < 8; j++) { const pt = mesh(new THREE.SphereGeometry(0.06, 8, 6), fm, f, [Math.cos(j / 8 * TAU) * 0.06, 0.05, Math.sin(j / 8 * TAU) * 0.06], [Math.cos(j / 8 * TAU) * 0.6, 0, -Math.sin(j / 8 * TAU) * 0.6], [0.6, 0.5, 1.6], false); pt.rotation.y = -j / 8 * TAU; } mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: '#f5c542', emissive: o.glow ? '#ffb030' : '#000', emissiveIntensity: o.glow ? 2 : 0 }), f, [0, 0.07, 0]); }
    items.push(g);
  }
  dyn.push((t) => items.forEach((g, i) => { g.position.y = y + Math.sin(t * 0.9 + i) * 0.01; g.rotation.y = Math.sin(t * 0.2 + i) * 0.1; }));
  return items;
}
// stepping stones / flagstone path along a polyline
function jalanBatu(root, pts, w = 1.2, o = {}) {
  const r = rng(o.seed || 12), curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))), L = curve.getLength(), n = Math.round(L / (o.gap || 0.62));
  const mat = new THREE.MeshStandardMaterial({ map: stoneTex(), color: o.color || '#e2dccf', roughness: 0.9 });
  const geo = new THREE.CylinderGeometry(1, 1, 1, 7); const im = new THREE.InstancedMesh(geo, mat, n * (o.rows || 1)); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, p = curve.getPointAt(u), tg = curve.getTangentAt(u), side = new THREE.Vector3(-tg.z, 0, tg.x);
    for (let j = 0; j < (o.rows || 1); j++) { const off = (o.rows || 1) > 1 ? (j / ((o.rows || 1) - 1) - 0.5) * w * 0.8 : (r() - 0.5) * 0.2; q.setFromEuler(new THREE.Euler(0, r() * TAU, 0)); m4.compose(p.clone().addScaledVector(side, off).setY(0.02), q, new THREE.Vector3((o.rows ? w / (o.rows * 2.1) : w * 0.42) * (0.85 + r() * 0.3), 0.05, (o.rows ? 0.26 : w * 0.34) * (0.85 + r() * 0.3))); im.setMatrixAt(k++, m4); }
  }
  im.count = k; im.receiveShadow = true; root.add(im);
  if (o.gravel) { const gv = gravelTex(); gv.repeat.set(1, L / 2); const pg = new THREE.TubeGeometry(curve, Math.round(L * 2), 1, 2, false); }
  return curve;
}
function bangku(root, x, z, yaw, col = '#ffffff') {
  const g = group(root, [x, 0, z]); g.rotation.y = yaw; const m = M(col, { roughness: 0.55 });
  for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(1.5, 0.04, 0.09), m, g, [0, 0.45, -0.16 + i * 0.1]);
  for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.04, 0.5, 0.04), m, g, [-0.65 + i * 0.43, 0.72, -0.22]);
  mesh(new THREE.BoxGeometry(1.55, 0.05, 0.05), m, g, [0, 0.98, -0.22]);
  for (const sx of [-0.68, 0.68]) for (const sz of [-0.18, 0.15]) mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), m, g, [sx, 0.22, sz]);
  return g;
}
function gazebo(root, x, z, s = 1, yaw = 0) {
  const g = group(root, [x, 0, z]); g.scale.setScalar(s); g.rotation.y = yaw; const w = M('#f4f2ec', { roughness: 0.5 });
  mesh(new THREE.CylinderGeometry(2.2, 2.3, 0.35, 8), M('#d8d2c4', { roughness: 0.8 }), g, [0, 0.17, 0]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.PI / 8; mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.5, 10), w, g, [Math.cos(a) * 2, 1.6, Math.sin(a) * 2]); if (i !== 2) { const b = a + Math.PI / 8; const rail = group(g, [Math.cos(b) * 1.95, 0.75, Math.sin(b) * 1.95]); rail.rotation.y = -b + Math.PI / 2; mesh(new THREE.BoxGeometry(1.5, 0.05, 0.06), w, rail, [0, 0.4, 0]); for (let k = 0; k < 7; k++) mesh(new THREE.BoxGeometry(0.03, 0.4, 0.03), w, rail, [-0.66 + k * 0.22, 0.2, 0]); } }
  const roof = mesh(new THREE.ConeGeometry(2.7, 1.5, 8), M('#8f8a82', { roughness: 0.7 }), g, [0, 3.6, 0], [0, Math.PI / 8, 0]);
  mesh(new THREE.CylinderGeometry(2.55, 2.55, 0.18, 8), w, g, [0, 2.88, 0], [0, Math.PI / 8, 0]);
  mesh(new THREE.SphereGeometry(0.14, 12, 8), w, g, [0, 4.4, 0]); return g;
}
function airMancur(root, x, z, dyn, s = 1) {
  const f = group(root, [x, 0, z]); f.scale.setScalar(s); const st = new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#e6e0d4', roughness: 0.8 });
  mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.45, 40), st, f, [0, 0.22, 0]);
  const wv = air(f, new THREE.CircleGeometry(1.4, 40).rotateX(-Math.PI / 2), { y: 0.4, color: '#4f8fa0', rep: 2, opacity: 0.9 }); dyn.push(wv);
  mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.2, 16), st, f, [0, 0.9, 0]); mesh(new THREE.CylinderGeometry(0.6, 0.35, 0.16, 28), st, f, [0, 1.5, 0]); mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.5, 12), st, f, [0, 1.8, 0]); mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.1, 20), st, f, [0, 2.05, 0]);
  const dm = new THREE.MeshStandardMaterial({ color: '#d8f0ff', transparent: true, opacity: 0.6, roughness: 0.05 }), drops = [];
  for (let i = 0; i < 40; i++) drops.push(mesh(new THREE.SphereGeometry(0.025, 6, 4), dm, f, [0, 0, 0], [0, 0, 0], [1, 1.6, 1], false));
  dyn.push((t) => drops.forEach((d, i) => { const lvl = i % 2, u = (t * 0.8 + i / drops.length) % 1, a = i * 0.47; const R0 = lvl ? 0.3 : 0.6, y0 = lvl ? 2.1 : 1.55; d.position.set(Math.sin(a) * (R0 + u * 0.5), y0 + u * 0.15 - u * u * (lvl ? 0.6 : 1.1), Math.cos(a) * (R0 + u * 0.5)); }));
}
// arch over a path, wrapped in climbing roses
function lengkungMawar(root, x, z, yaw, dyn) {
  const g = group(root, [x, 0, z]); g.rotation.y = yaw; const w = M('#2e3a2e', { roughness: 0.6, metalness: 0.4 });
  for (const zz of [-0.5, 0.5]) { const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI; pts.push(new THREE.Vector3(Math.cos(a) * 1.1, i === 0 || i === 16 ? 0 : 1.9 + Math.sin(a) * 0.9, zz)); } pts[0].y = 0; pts[16].y = 0; const c = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; c.push(new THREE.Vector3(Math.cos(a) * 1.1, a < 0.01 || a > Math.PI - 0.01 ? 0 : Math.min(1, Math.sin(a) * 6) * 1.9 + Math.sin(a) * 0.9, zz)); } mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 40, 0.03, 6), w, g); }
  const r = rng(3); const at = () => { const a = r() * Math.PI; return [Math.cos(a) * (1.1 + (r() - 0.5) * 0.2), Math.min(1, Math.sin(a) * 6) * 1.9 + Math.sin(a) * 0.9 + (r() - 0.5) * 0.3, (r() - 0.5) * 1.2]; };
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), leafMat('semak'), 160); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 160; i++) { const p = at(); q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)); m4.compose(new THREE.Vector3(...p), q, new THREE.Vector3(0.4, 0.4, 0.4)); leaves.setMatrixAt(i, m4); }
  g.add(leaves); bunga(g, { n: 120, at, jenis: 'mawar', warna: ['#fff4ec', '#f7c8d0', '#f4a5b8'], stem: false, seed: 4 });
}
function ayunan(root, x, y, z, yaw, dyn) {
  const g = group(root, [x, y, z]); g.rotation.y = yaw; const rope = M('#5a4a3a', { roughness: 0.9 });
  const sw = group(g, [0, 0, 0]);
  for (const sx of [-0.32, 0.32]) mesh(new THREE.CylinderGeometry(0.012, 0.012, y - 0.55, 6), rope, sw, [sx, -(y - 0.55) / 2, 0]);
  mesh(new THREE.BoxGeometry(0.78, 0.05, 0.3), M('#8a6a4a', { roughness: 0.8 }), sw, [0, -(y - 0.55), 0]);
  dyn.push((t) => { sw.rotation.x = Math.sin(t * 1.3) * 0.12; });
}
function bebek(root, x, z, yaw, dyn, i = 0) {
  const g = group(root, [x, 0, z]); g.rotation.y = yaw; const w = M('#f6f4ee', { roughness: 0.6 });
  const body = mesh(new THREE.SphereGeometry(0.18, 16, 12), w, g, [0, 0.17, 0], [0, 0, 0], [1, 0.75, 1.5]);
  const neck = group(g, [0, 0.24, 0.17]); mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.2, 10), w, neck, [0, 0.08, 0.02], [0.3, 0, 0]);
  const head = group(neck, [0, 0.2, 0.05]); mesh(new THREE.SphereGeometry(0.07, 14, 10), w, head, [0, 0, 0], [0, 0, 0], [0.9, 1, 1.15]);
  mesh(new THREE.ConeGeometry(0.03, 0.1, 8), M('#f39a1e', { roughness: 0.5 }), head, [0, -0.015, 0.1], [Math.PI / 2, 0, 0], [1.2, 1, 0.5]);
  for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(0.01, 6, 6), M('#111'), head, [sx * 0.045, 0.02, 0.05]);
  mesh(new THREE.ConeGeometry(0.07, 0.14, 8), w, g, [0, 0.22, -0.26], [-2.2, 0, 0]);
  const resting = i % 3 === 2; if (resting) { neck.rotation.x = -0.9; body.position.y = 0.12; } else for (const sx of [-0.06, 0.06]) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), M('#f39a1e'), g, [sx, 0.04, 0]);
  dyn.push((t) => { head.rotation.y = Math.sin(t * 0.7 + i * 2) * 0.5; if (!resting) neck.rotation.x = Math.max(0, Math.sin(t * 0.5 + i)) * 0.8; });
}
function kupu(root, dyn, n, cx, cz, R, cols = ['#7fb8ff', '#f2a54a', '#2b2b2b', '#ffffff']) {
  const r = rng(77);
  for (let i = 0; i < n; i++) {
    const g = group(root, [cx, 1, cz]), m = new THREE.MeshStandardMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide, roughness: 0.5, emissive: cols[i % cols.length], emissiveIntensity: 0.15 });
    const wing = (s) => { const w = group(g, [0, 0, 0]); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.06 * s, 0.07, 0.12 * s, 0.05, 0.1 * s, -0.01); sh.bezierCurveTo(0.09 * s, -0.06, 0.03 * s, -0.06, 0, 0); mesh(new THREE.ShapeGeometry(sh), m, w, [0, 0, 0], [-Math.PI / 2, 0, 0]); return w; };
    const L = wing(-1), Rr = wing(1); const ph = r() * 10, rr = Math.max(2.6, R * (0.5 + r() * 0.7)), h0 = 0.4 + r() * 0.9;
    dyn.push((t) => { const a = t * 0.35 + ph; g.position.set(cx + Math.cos(a) * rr + Math.sin(t * 1.3 + ph) * 0.4, h0 + Math.sin(t * 2.1 + ph) * 0.25, cz + Math.sin(a * 1.3) * rr); g.rotation.y = -a; const f = Math.sin(t * 22 + ph) * 1.1; L.rotation.z = f; Rr.rotation.z = -f; });
  }
}
function pondok(root, x, z, yaw, s = 1) {
  const g = group(root, [x, 0, z]); g.rotation.y = yaw; g.scale.setScalar(s);
  mesh(new THREE.BoxGeometry(5, 2.8, 4), M('#d9c9a8', { roughness: 0.9 }), g, [0, 1.4, 0]);
  const roof = new THREE.CylinderGeometry(0.01, 3.4, 2, 4, 1); roof.rotateY(Math.PI / 4); mesh(roof, M('#6e5a48', { roughness: 0.85 }), g, [0, 3.8, 0], [0, 0, 0], [1.1, 1, 0.9]);
  for (const sx of [-1.4, 1.4]) { mesh(new THREE.BoxGeometry(0.9, 1, 0.05), M('#2a3036', { roughness: 0.2, metalness: 0.3 }), g, [sx, 1.6, 2.01]); mesh(new THREE.BoxGeometry(1, 1.1, 0.04), M('#f4f0e8'), g, [sx, 1.6, 2.0]); }
  mesh(new THREE.BoxGeometry(0.9, 1.9, 0.06), M('#6b4a32'), g, [0, 0.95, 2.02]);
}
function pagarKayu(root, x0, z0, x1, z1) {
  const g = group(root); const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 2), wm = M('#a48a6c', { roughness: 0.9 });
  const a = Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i <= n; i++) { const u = i / n; mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), wm, g, [x0 + (x1 - x0) * u, 0.55, z0 + (z1 - z0) * u]); }
  for (const h of [0.45, 0.9]) mesh(new THREE.BoxGeometry(len, 0.1, 0.05), wm, g, [(x0 + x1) / 2, h, (z0 + z1) / 2], [0, -a, 0]);
}
// shafts of sun through the leaves
function sinarMatahari(root, dyn, list) {
  const m = new THREE.MeshBasicMaterial({ color: '#fff2c8', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  list.forEach(([x, z, w], i) => { const b = mesh(new THREE.CylinderGeometry(w * 0.4, w, 22, 12, 1, true), m, root, [x, 11, z], [0.35, 0, -0.25], [1, 1, 1], false); b.castShadow = false; dyn.push((t) => { b.material.opacity = 0.055 + 0.02 * Math.sin(t * 0.4 + i); }); });
}
// petals drifting down from a blossom tree
function kelopakJatuh(root, dyn, cx, cz, R, H, col = '#f7b8cc') {
  const n = 90, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.035, 0.025), new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.6 }), n), r = rng(13), seeds = Array.from({ length: n }, () => [r(), r(), r(), r()]);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  dyn.push((t) => { for (let i = 0; i < n; i++) { const [a, b, c, d] = seeds[i]; const u = (t * 0.06 + a) % 1; e.set(t * 3 + d * 9, t * 2 + c * 9, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(cx + (b - 0.5) * R * 2 + Math.sin(t + i) * 0.4 + u * 1.5, H * (1 - u), cz + (c - 0.5) * R * 2 + Math.cos(t * 0.8 + i) * 0.4), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; });
  root.add(im);
}

// ---------- the nature places ----------
export const ALAM_INFO = {
  kebunbunga: { sit: false }, hutan: { sit: false }, tepisungai: { sit: false }, kolam: { sit: false }, padangbunga: { sit: false }, ayunan: { sit: false },
};
export const ALAM_LOKASI = {
  kebunbunga: { label: 'Kebun bunga dengan gazebo', set: 'kebunbunga', sit: false, isi: 'kebun bunga luas: rumput hijau, jalan batu melengkung, petak tulip, mawar, peony dan lupin warna-warni, gazebo putih, air mancur, lengkung mawar, bangku taman, pohon rindang' },
  hutan: { label: 'Hutan pagi bercahaya', set: 'hutan', sit: false, isi: 'hutan hijau pagi hari: pohon-pohon tinggi berbatang besar, sinar matahari menembus dedaunan, jalan rumput di antara hamparan tulip dan bunga liar, semak hijau' },
  tepisungai: { label: 'Tepi sungai jernih', set: 'tepisungai', sit: false, isi: 'tepi sungai jernih berwarna toska, batu-batu sungai, semak bunga merah muda, pohon rindang menjuntai, rumput tinggi, gunung di kejauhan' },
  kolam: { label: 'Tepi kolam / danau taman', set: 'kolam', sit: false, isi: 'tepi kolam yang tenang memantulkan pepohonan, rumput hijau landai, bebek putih, bunga daffodil kuning, pohon besar melengkung di atas air' },
  padangbunga: { label: 'Perbukitan berbunga', set: 'padangbunga', sit: false, isi: 'jalan rumput di antara hamparan bunga lupin, peony, lavender dan bunga kuning, bukit-bukit hijau bergelombang, pohon cemara, pagar kayu, pegunungan biru di kejauhan' },
  ayunan: { label: 'Pohon sakura dan ayunan', set: 'ayunan', sit: false, isi: 'pohon besar berbunga merah muda dengan ayunan kayu, rumput hijau, petak bunga warna-warni, kupu-kupu, pondok kecil di belakang, kelopak bunga berjatuhan' },
};

export function buildAlam(scene, cfg = {}) {
  const kind = cfg.set, root = group(scene), dyn = [], r = rng(kind.length * 17);
  let groundAt = () => 0;
  const clear = (x, z, R = 3.2) => Math.hypot(x + 0.3, z + 0.1) > R;   // the actors stand around the origin
  const ring = (n, R0, R1, f) => { for (let i = 0; i < n; i++) { const a = r() * TAU, R = R0 + r() * (R1 - R0); f(Math.cos(a) * R, Math.sin(a) * R, i); } };
  const scatterGrass = (n, R, avoid) => rumput(root, n, (rr) => { const a = rr() * TAU, d = Math.sqrt(rr()) * R; const x = Math.cos(a) * d, z = Math.sin(a) * d; return avoid && avoid(x, z) ? null : [x, groundAt(x, z), z]; }, { h: 0.13, seed: 21 });

  if (kind === 'kebunbunga') {
    lawn(root, 160, '#f0ffe0'); gunung(root, 120, 14, '#4f6f5e');
    const path = jalanBatu(root, [[-14, 10], [-6, 4], [-1.2, 1.6], [2, -2], [5, -7], [6, -14]], 1.5, { rows: 3, seed: 2 });
    jalanBatu(root, [[2, -2], [8, 0], [14, -1]], 1.2, { rows: 2, seed: 5 });
    gazebo(root, -8.5, -7, 1, 0.4); airMancur(root, 7.2, 4.2, dyn, 1);
    lengkungMawar(root, 4.6, -6.2, 0.55, dyn);
    petakBunga(root, 7.2, 4.2, 5.4, 5.4, ['peony', 'lavender', 'kecil'], { seed: 3, dens: 30, soil: true });
    petakBunga(root, -4.5, -2.5, 4.2, 2.4, ['tulip', 'mawar'], { seed: 5, dens: 55, edge: true });
    petakBunga(root, 3.4, 3.6, 3.2, 1.8, ['mawar', 'kecil'], { seed: 7, dens: 50, edge: true, rot: 0.4 });
    petakBunga(root, -3.5, 5.5, 5, 2.4, ['tulip', 'daisy', 'lupin'], { seed: 9, dens: 45, rot: -0.3 });
    petakBunga(root, 9, -6, 6, 3, ['lupin', 'peony', 'lavender'], { seed: 11, dens: 35 });
    petakBunga(root, -11, 3, 6, 3.5, ['mawar', 'peony', 'kecil'], { seed: 13, dens: 35, rot: 0.6 });
    petakBunga(root, -1, -8, 5, 2.5, ['tulip', 'daffodil', 'kecil'], { seed: 15, dens: 40 });
    bangku(root, -3.1, 1.5, 1.9); bangku(root, 3.8, -0.9, -1.3, '#f4f2ec');
    ring(14, 13, 26, (x, z, i) => pohon(root, x, z, 0.9 + r() * 0.5, i % 4 === 0 ? 'pinus' : 'rindang', i));
    ring(26, 9, 16, (x, z, i) => semak(root, x, z, 1 + r() * 0.8, { seed: i + 3, bunga: i % 3 === 0 ? 'mawar' : i % 3 === 1 ? 'kecil' : null, warna: i % 2 ? ['#f7a8b8', '#ffffff'] : ['#e94d6a', '#c8102e'] }));
    scatterGrass(9000, 12, (x, z) => !clear(x, z, 0.4));
    kupu(root, dyn, 6, 0, 0, 5);
  } else if (kind === 'hutan') {
    lawn(root, 160, '#e6f5c8');
    jalanBatu(root, [[0, 18], [-0.5, 6], [0, 0], [1.5, -8], [0.5, -22]], 2.4, { rows: 1, gap: 9, seed: 3 });
    for (let i = 0; i < 46; i++) { const a = r() * TAU, R = 5 + Math.pow(r(), 0.8) * 30, x = Math.cos(a) * R, z = Math.sin(a) * R; if (Math.abs(x) < 3.5 && Math.abs(z) < 4) continue; pohon(root, x, z, 1.2 + r() * 0.6, i % 5 === 0 ? 'pinus' : 'rindang', i + 2); }
    for (const [x, z, w, d, rot, s] of [[-3.8, 2, 3.5, 6, 0.2, 1], [3.8, -1, 3.2, 7, -0.15, 2], [-4.5, -6, 4, 4, 0.3, 3], [4.5, 6.5, 4, 4, 0, 4], [-6, 9, 4, 3, 0.4, 5], [6, -9, 4.5, 3.5, -0.3, 6]]) petakBunga(root, x, z, w, d, s % 2 ? ['tulip', 'kecil', 'daisy'] : ['tulip', 'lupin', 'kecil'], { seed: s * 7, dens: 45, rot, soil: false });
    ring(40, 6, 22, (x, z, i) => semak(root, x, z, 1 + r() * 1.2, { seed: i + 9, bunga: i % 4 === 0 ? 'kecil' : null, warna: ['#c34da8', '#e94d8a', '#ffffff'] }));
    scatterGrass(10500, 14, (x, z) => Math.abs(x) < 1.1 && Math.abs(z) < 1.5);
    sinarMatahari(root, dyn, [[-3, -6, 1.4], [2, -3, 1.0], [5, 2, 1.6], [-6, 4, 1.2], [0, -12, 2]]);
    kupu(root, dyn, 4, 0, 0, 4, ['#ffffff', '#f2d14a', '#7fb8ff']);
  } else if (kind === 'tepisungai') {
    // the river runs along x behind the actors (z = -5), a far bank beyond it, mountains rising behind
    const rz = (x) => -6 + Math.sin(x * 0.08) * 1.4, carve = (x, z) => { const d = Math.abs(z - rz(x)); return d < 3.6 ? 0.8 * Math.min(1, (3.6 - d) / 0.7) : 0; };
    const g = hills(root, 160, 9, '#e8f5d0', { flat: 10, carve, seg: 260 });
    groundAt = (x, z) => g(x, z);
    const rv = new THREE.PlaneGeometry(200, 6.2, 80, 4); rv.rotateX(-Math.PI / 2); const rp = rv.attributes.position; for (let i = 0; i < rp.count; i++) rp.setZ(i, rp.getZ(i) - 6 + Math.sin(rp.getX(i) * 0.08) * 1.4); rv.computeVertexNormals();
    
    const cut = mesh(new THREE.BoxGeometry(200, 0.6, 6.4), M('#6b5a44', { roughness: 1 }), root, [0, -0.3, -6], [0, 0, 0], [1, 1, 1], false);
    cut.visible = false;
    dyn.push(air(root, rv, { color: '#3fa89c', opacity: 0.78, y: -0.32, rep: 14, flow: 2.5 }));
    // the bank: a stone lip so the water sits below the grass
    for (let i = 0; i < 80; i++) { const x = -40 + i, z = -2.9 + Math.sin(x * 0.08) * 1.4 + (r() - 0.5) * 0.3; mesh(new THREE.DodecahedronGeometry(0.25 + r() * 0.35, 0), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#a8a090', roughness: 0.9 }), root, [x, -0.35, z - 0.2], [r(), r(), r()], [1.4, 0.7, 1]); }
    for (let i = 0; i < 80; i++) { const x = -40 + i, z = -9.1 + Math.sin(x * 0.08) * 1.4 + (r() - 0.5) * 0.3; mesh(new THREE.DodecahedronGeometry(0.3 + r() * 0.3, 0), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#9a9484', roughness: 0.9 }), root, [x, -0.35, z + 0.2], [r(), r(), r()], [1.4, 0.7, 1]); }
    // a sunken strip of ground cut under the river so the lawn does not show through
    const hole = new THREE.PlaneGeometry(200, 6.6, 80, 2); hole.rotateX(-Math.PI / 2); const hp = hole.attributes.position; for (let i = 0; i < hp.count; i++) hp.setZ(i, hp.getZ(i) - 6 + Math.sin(hp.getX(i) * 0.08) * 1.4);
    
    gunung(root, 110, 26, '#5f7f78', 5);
    for (const [x, z, k, s] of [[-5.5, -1.6, 'willow', 1.3], [6.5, -1.8, 'rindang', 1.3], [-12, -11.5, 'rindang', 1.4], [3, -12.5, 'willow', 1.4], [12, -12, 'pinus', 1.2], [-9, 6, 'rindang', 1.2], [9, 7, 'rindang', 1.1], [-20, 3, 'pinus', 1.3], [18, -1, 'rindang', 1.3]]) pohon(root, x, z, s, k, Math.round(x * 3 + z));
    for (let i = 0; i < 16; i++) { const x = -18 + i * 2.4 + (r() - 0.5), z = -1.7 + Math.sin(x * 0.08) * 1.4; if (Math.abs(x) < 2.5) continue; semak(root, x, z, 1 + r() * 0.6, { seed: i + 30, bunga: 'kecil', warna: ['#d6336c', '#e94d8a', '#c2187a', '#f7a8b8'], dense: 1.4 }); }
    for (let i = 0; i < 12; i++) { const x = -16 + i * 3 + r(), z = -10.4 + Math.sin(x * 0.08) * 1.4; semak(root, x, z, 1.2 + r() * 0.8, { seed: i + 60, bunga: i % 2 ? 'kecil' : null, warna: ['#d6336c', '#ff8a5a', '#f2a1c2'] }); }
    rumput(root, 700, (rr) => { const x = (rr() - 0.5) * 40, z = -2.1 + Math.sin(x * 0.08) * 1.4 + (rr() - 0.5) * 0.8; return Math.abs(x) < 3 ? null : [x, 0, z]; }, { h: 0.45, seed: 5 });
    scatterGrass(7800, 12, (x, z) => z < -2.4 + Math.sin(x * 0.08) * 1.4);
    kupu(root, dyn, 3, 0, 0, 4);
  } else if (kind === 'kolam') {
    const pondC = [1, -10.5], inPond = (x, z) => ((x - pondC[0]) / 13) ** 2 + ((z - pondC[1]) / 7) ** 2;
    const g = hills(root, 160, 5, '#eaffcc', { flat: 12, seg: 220, carve: (x, z) => { const e = inPond(x, z); return e < 1.15 ? 0.7 * Math.min(1, (1.15 - e) / 0.2) : 0; } });
    const pond = new THREE.CircleGeometry(1, 64); pond.rotateX(-Math.PI / 2); pond.scale(13.6, 1, 7.4);
    groundAt = g;
    
    const lw = mesh(pond.clone().scale(1.02, 1, 1.04), new THREE.MeshStandardMaterial({ color: '#59783e', roughness: 1 }), root, [pondC[0], -0.02, pondC[1]], [0, 0, 0], [1, 1, 1], false); lw.visible = false;
    const bedT = stoneTex(); const bed = mesh(pond.clone().scale(1.04, 1, 1.06), new THREE.MeshStandardMaterial({ map: bedT, color: '#b9a888', roughness: 1 }), root, [pondC[0], -0.72, pondC[1]], [0, 0, 0], [1, 1, 1], false); bed.receiveShadow = true;
    const wv = air(root, pond.clone(), { color: '#6fb3c2', opacity: 0.62, y: -0.06, rep: 5, flow: 0.4, clear: true }); dyn.push(wv);
    root.children[root.children.length - 1].position.set(pondC[0], -0.3, pondC[1]);
    teratai(root, dyn, pondC[0], pondC[1], 12, 6.4, -0.29, 14, r);
    for (let i = 0; i < 46; i++) { const a = r() * TAU, x = pondC[0] + Math.cos(a) * 13.4 * (1 + r() * 0.06), z = pondC[1] + Math.sin(a) * 7.3 * (1 + r() * 0.06); if (z > -4.2 && Math.abs(x) < 4) continue; mesh(new THREE.DodecahedronGeometry(0.2 + r() * 0.35, 1), new THREE.MeshStandardMaterial({ map: stoneTex(), color: '#a39b8c', roughness: 0.9 }), root, [x, -0.25, z], [r(), r(), r()], [1.4, 0.6, 1.1]); }
    rumput(root, 600, (rr) => { const a = rr() * TAU, x = pondC[0] + Math.cos(a) * 12.8, z = pondC[1] + Math.sin(a) * 6.9; return z > -5 ? null : [x, -0.3, z]; }, { h: 0.7, seed: 31 });
    // bank edge: slight dark lip of earth
    
    pohon(root, 4.2, -3.2, 1.5, 'willow', 4); pohon(root, -6.5, -2.5, 1.4, 'rindang', 3);
    for (const [x, z, k, s] of [[-14, -18, 'rindang', 1.6], [-4, -21, 'rindang', 1.7], [9, -20, 'pinus', 1.4], [18, -14, 'rindang', 1.5], [-18, -6, 'rindang', 1.4], [14, 4, 'rindang', 1.3], [-12, 8, 'pinus', 1.2], [3, 12, 'rindang', 1.3]]) pohon(root, x, z, s, k, Math.round(x - z));
    petakBunga(root, 5.2, -2, 4.5, 1.4, ['daffodil'], { seed: 4, dens: 70, soil: false, rot: -0.2 });
    petakBunga(root, -7, 1, 3, 1.4, ['daffodil', 'kecil'], { seed: 6, dens: 50, soil: false });
    ring(18, 14, 24, (x, z, i) => semak(root, x, z, 1.3 + r(), { seed: i + 40 }));
    for (let i = 0; i < 6; i++) bebek(root, -2.5 + i * 0.9 + (r() - 0.5) * 0.5, -2.8 + (r() - 0.5) * 1.2, r() * 6, dyn, i);
    // two ducks swimming
    for (let i = 0; i < 2; i++) { const d = group(root, [0, -0.08, 0]); bebek(d, 0, 0, 0, dyn, i + 10); dyn.push((t) => { const a = t * 0.12 + i * 3; d.position.set(pondC[0] + Math.cos(a) * 7, -0.36, pondC[1] + Math.sin(a) * 3.2); d.rotation.y = -a; }); }
    scatterGrass(9000, 12, (x, z) => groundAt(x, z) < -0.1);
    kupu(root, dyn, 3, 0, 0, 4, ['#ffffff', '#f2d14a']);
  } else if (kind === 'padangbunga') {
    const g = hills(root, 240, 22, '#e2f0c0', { flat: 14, bowl: true }); groundAt = g;
    gunung(root, 150, 40, '#6a86a0', 7); gunung(root, 115, 22, '#4f7458', 11);
    // grass path running away from the camera, flower borders both sides
    const pathM = mesh(new THREE.PlaneGeometry(2.2, 40), new THREE.MeshStandardMaterial({ map: lawnTex(), color: '#cfe8a8', roughness: 0.95 }), root, [0, 0.01, -8], [-Math.PI / 2, 0, -0.12]); pathM.receiveShadow = true;
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) { const z = 4 - i * 4.5, x = side * 2.6 + side * i * 0.08 - z * 0.12 * -1; petakBunga(root, x, z, 2.6, 4.2, i % 3 === 0 ? ['lupin', 'peony'] : i % 3 === 1 ? ['lavender', 'kecil', 'lupin'] : ['peony', 'daisy', 'kecil'], { seed: i * 5 + (side > 0 ? 3 : 0), dens: 55, soil: false, ellipse: false, warna: i % 3 === 0 ? [null, ['#f4a5c0', '#f8c3d3']] : undefined }); }
    for (const [x, z, s] of [[6, -3, 1.6], [-6.5, -5, 1.8], [7, -12, 2.2], [-7, -15, 2]]) semak(root, x, z, s, { seed: Math.round(x * 3 + 50), bunga: 'kecil', warna: ['#f7d21f', '#ffe14a', '#c2187a'], dense: 1.3 });
    pagarKayu(root, -9, 2, -6, -14);
    for (const [x, z, k, s] of [[-14, -10, 'cemara', 1.6], [-16, -30, 'pinus', 1.8], [12, -26, 'cemara', 1.5], [20, -40, 'pinus', 1.8], [-24, -44, 'rindang', 2], [26, -12, 'rindang', 1.6], [-30, -16, 'cemara', 1.6], [6, -46, 'rindang', 2]]) pohon(root, x, z, s, k, Math.round(x + z), g(x, z));
    scatterGrass(9000, 13, (x, z) => Math.abs(x + z * 0.12) < 1.1);
  } else {   // ayunan: blossom tree with a swing
    lawn(root, 160, '#f2ffdc'); gunung(root, 120, 10, '#5a7a66');
    const T = pohon(root, -3.4, -2.2, 1.55, 'sakura', 2);
    ayunan(root, -1.2, 3.55, -1.9, 0.2, dyn);
    kelopakJatuh(root, dyn, -2.5, -1.8, 3.5, 4.5);
    pohon(root, 7, -9, 1.3, 'sakura', 4); pohon(root, -10, -10, 1.2, 'rindang', 5); pohon(root, 12, 2, 1.3, 'rindang', 7); pohon(root, -12, 4, 1.1, 'sakura', 3);
    pondok(root, 3.5, -13, -0.3, 1); pagarKayu(root, -6, -9.5, 8, -11);
    petakBunga(root, 3.5, 2.8, 5, 1.8, ['lupin', 'mawar', 'kecil'], { seed: 3, dens: 50, soil: false, rot: 0.3 });
    petakBunga(root, -4, 4.5, 5, 1.6, ['kecil', 'daisy', 'mawar'], { seed: 6, dens: 55, soil: false, rot: -0.2 });
    petakBunga(root, 2, -8, 8, 2, ['peony', 'lavender', 'mawar'], { seed: 8, dens: 40, soil: false });
    ring(16, 10, 18, (x, z, i) => semak(root, x, z, 1.2 + r() * 0.6, { seed: i + 20, bunga: i % 2 ? 'peony' : 'kecil', warna: ['#c38ad8', '#e94d8a', '#f8c3d3'] }));
    scatterGrass(9000, 12, (x, z) => !clear(x, z, 0.2));
    kupu(root, dyn, 6, -0.5, 0, 4, ['#7fb8ff', '#8fc8ff', '#2b2b2b', '#f2a54a']);
  }
  return { CURB: -1e9, ROADW: 0, cat: null, bounds: 0, groundAt, update(t) { WIND.value = t; dyn.forEach(f => f(t)); } };
}
// for other places: let their trees and gardens share the wind
export const windTick = (t) => { WIND.value = t; };
// shared with fantasi.js (fantasy worlds and the night fair)
export { lawn, hills, gunung, air, teratai, jalanBatu, bangku, kupu, kelopakJatuh, stoneTex, lawnTex, leafMat };
