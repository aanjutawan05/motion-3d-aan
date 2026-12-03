// character.js — modular stylized 3D character: body, face, hair, outfit, accessories, pose
import { THREE, RoundedBoxGeometry, M, mesh, group, triOutline, rng, V, clamp, lerp, smooth, ease, qE, solveTwoBone, setWorldQuat, canvasTex } from './core.js';

export const L1 = 0.44, L2 = 0.44, ANK = 0.075, UA = 0.28, FA = 0.26, STEP = 0.36;

export const PRESETS = {
  // karakter utama (sesuai lembar referensi)
  hero: {
    name: 'Raka', body: 'male', height: 1.0, skin: '#f2c6a6', eyes: '#4a2a17', voice: { pitch: 1.0 },
    hair: { style: 'messy', color: '#17110f' },
    top: { type: 'hoodie', color: '#b81e2a', color2: '#ecebe8', inner: '#1b1b1e', logo: true },
    bottom: { type: 'cargo', color: '#1f1f24', strap: '#b81e2a' },
    shoes: { color: '#f4f3f0', accent: '#b81e2a' },
    acc: ['headphones', 'backpack', 'watch'],
  },
  girl: {
    name: 'Sari', body: 'female', height: 0.95, skin: '#ecbf9c', eyes: '#3b2416', voice: { pitch: 1.55 },
    hair: { style: 'long', color: '#2b1912' },
    top: { type: 'cardigan', color: '#e9b44c', inner: '#f6f1e7' },
    bottom: { type: 'skirt', color: '#3d4f6e' },
    shoes: { color: '#f6f2ec', accent: '#3d4f6e' },
    acc: ['shoulderbag', 'earrings'],
  },
  friend: {
    name: 'Bima', body: 'male', height: 1.03, skin: '#c98e68', eyes: '#2c1a10', voice: { pitch: 0.8 },
    hair: { style: 'short', color: '#121010' },
    top: { type: 'jacket', color: '#4a6c94', inner: '#f2f0ea' },
    bottom: { type: 'jeans', color: '#2f3c58' },
    shoes: { color: '#2a2a2e', accent: '#e9e5dd' },
    acc: ['glasses', 'watch'],
  },
  // from the reference sheets
  naldo: { name: 'Naldo', body: 'male', height: 1.04, skin: '#f0c8aa', eyes: '#4a2a17', voice: { pitch: 0.95 }, hair: { style: 'sidepart', color: '#2a1d17' }, top: { type: 'coat', color: '#d9cbbb', inner: '#1b1b1e', collar: 'turtle' }, bottom: { type: 'pants', color: '#1f1f24' }, shoes: { color: '#f2f2f0', accent: '#cfcfd4' }, acc: ['glasses', 'watch', 'shoulderbag'], bagColor: '#1b1b1e' },
  jefri: { name: 'Jefri', body: 'male', height: 1.03, skin: '#efc6a6', eyes: '#3b2416', voice: { pitch: 1.0 }, hair: { style: 'messy', color: '#2a1d17' }, top: { type: 'varsity', color: '#9e1b2a', color2: '#ece7df', inner: '#1b1b1e' }, bottom: { type: 'cargo', color: '#1f1f24' }, shoes: { color: '#f4f3f0', accent: '#b81e2a' }, acc: ['headband', 'backpack', 'watch', 'necklace', 'bandaid'], accColor: '#b81e2a' },
  kelvin: { name: 'Kelvin', body: 'male', height: 1.02, skin: '#f2c9aa', eyes: '#3b2416', voice: { pitch: 1.05 }, hair: { style: 'wavyshort', color: '#3a2a22' }, top: { type: 'varsity', color: '#3a73c4', color2: '#eef0f4', inner: '#e8e8ec', letter: 'K' }, bottom: { type: 'cargo', color: '#2a2a30' }, shoes: { color: '#f4f6fa', accent: '#3a73c4' }, acc: ['headphones', 'backpack', 'watch', 'necklace'] },
  shen: { name: 'Shen', body: 'male', height: 1.03, skin: '#efc6a6', eyes: '#2c1a10', voice: { pitch: 0.85 }, hair: { style: 'sidepart', color: '#1a1420', color2: '#6b2fa0' }, top: { type: 'jacket', color: '#1b1b1e', inner: '#1b1b1e', color2: '#6b2fa0' }, bottom: { type: 'cargo', color: '#1b1b1e' }, shoes: { type: 'boots', color: '#1b1b1e', accent: '#6b2fa0' }, acc: ['sunglasses', 'earrings', 'necklace', 'chain', 'gloves', 'watch'] },
  linda: { name: 'Linda', body: 'female', height: 0.94, skin: '#f2cbb0', eyes: '#3b2416', voice: { pitch: 1.6 }, hair: { style: 'ponytail', color: '#2a1d17' }, top: { type: 'hoodie', color: '#e86f9b', color2: '#f7c2d6', inner: '#f6f3ee' }, bottom: { type: 'cargo', color: '#efece6' }, shoes: { color: '#f6f3ee', accent: '#e86f9b' }, acc: ['bow', 'earrings', 'backpack'], accColor: '#e86f9b' },
  naumi: { name: 'Naumi', body: 'female', height: 0.96, skin: '#f2cbb0', eyes: '#3b2416', voice: { pitch: 1.45 }, hair: { style: 'halfbun', color: '#2a1d17' }, top: { type: 'gown', color: '#7a1f2b', color2: '#efe4d6', trim: '#d9b14a' }, bottom: { type: 'pants', color: '#1b1b1e' }, shoes: { type: 'boots', color: '#1b1b1e' }, acc: ['hairpin', 'earrings', 'gloves'] },
  jini: { name: 'Jini', body: 'female', height: 0.95, skin: '#f2cbb0', eyes: '#5a3a7a', voice: { pitch: 1.55 }, hair: { style: 'twinbun', color: '#24182a', color2: '#7a3fb0' }, top: { type: 'crop', color: '#1b1b1e', color2: '#7a3fb0', inner: '#1b1b1e' }, bottom: { type: 'cargo', color: '#1b1b1e', strap: '#7a3fb0' }, shoes: { type: 'boots', color: '#1b1b1e', accent: '#7a3fb0' }, acc: ['choker', 'earrings', 'chain', 'gloves', 'bow'], accColor: '#7a3fb0' },
  xinbu: { name: 'Xinbu', body: 'female', height: 0.95, skin: '#f4cfb6', eyes: '#3b2416', voice: { pitch: 1.5 }, hair: { style: 'wavy', color: '#2a1d17' }, top: { type: 'gown', color: '#c9a6e0', color2: '#f2ecf7', trim: '#d9b14a', sleeves: true }, bottom: { type: 'pants', color: '#e9e1f0' }, shoes: { type: 'boots', color: '#efe8f4' }, acc: ['hairflower', 'earrings', 'necklace'], accColor: '#d9a6e6' },
  ivana: { name: 'Ivana', body: 'female', height: 0.98, skin: '#f0c8b0', eyes: '#5a1f1f', voice: { pitch: 1.35 }, hair: { style: 'wavy', color: '#1e1418', color2: '#a3162b' }, top: { type: 'gown', color: '#1b1418', color2: '#a3162b', trim: '#d9b14a', sleeves: true }, bottom: { type: 'pants', color: '#1b1b1e' }, shoes: { type: 'boots', color: '#1b1b1e' }, acc: ['crown', 'earrings', 'necklace'] },
  // more everyday looks
  aisyah: { name: 'Aisyah', body: 'female', height: 0.94, skin: '#e9bf9c', eyes: '#3b2416', voice: { pitch: 1.55 }, hair: { style: 'hijab', color: '#5aa6b0', color2: '#3f8a94' }, top: { type: 'cardigan', color: '#f2ead8', inner: '#5aa6b0' }, bottom: { type: 'skirt', color: '#3d4f6e' }, shoes: { color: '#f6f2ec', accent: '#5aa6b0' }, acc: ['shoulderbag', 'watch'], bagColor: '#c9a27a' },
  ibu: { name: 'Bu Ratna', body: 'female', height: 0.93, skin: '#d9a07c', eyes: '#2c1a10', voice: { pitch: 1.3 }, hair: { style: 'hijab', color: '#7a2a3a', color2: '#5a1f2b' }, top: { type: 'shirt', color: '#c9a27a' }, bottom: { type: 'skirt', color: '#3a2a20' }, shoes: { color: '#3b2a20', accent: '#3b2a20' }, acc: ['glasses', 'shoulderbag'], bagColor: '#6b4a32' },
  nadia: { name: 'Nadia', body: 'female', height: 0.93, skin: '#f0c4a4', eyes: '#3b2416', voice: { pitch: 1.65 }, hair: { style: 'bob', color: '#3a2418' }, top: { type: 'tshirt', color: '#f2c94c' }, bottom: { type: 'jeans', color: '#3d5a8a' }, shoes: { color: '#ffffff', accent: '#f2c94c' }, acc: ['earrings', 'watch'] },
  dimas: { name: 'Dimas', body: 'male', height: 1.0, skin: '#c98e68', eyes: '#2c1a10', voice: { pitch: 0.9 }, hair: { style: 'curly', color: '#141010' }, top: { type: 'shirt', color: '#6b8f5a' }, bottom: { type: 'jeans', color: '#2f3c58' }, shoes: { color: '#2a2a2e', accent: '#e9e5dd' }, acc: ['watch'] },
  bayu: { name: 'Bayu', body: 'male', height: 1.02, skin: '#b77a58', eyes: '#2c1a10', voice: { pitch: 0.85 }, hair: { style: 'buzz', color: '#121010' }, top: { type: 'tshirt', color: '#2a2a2e' }, bottom: { type: 'shorts', color: '#5a6f52' }, shoes: { color: '#f4f3f0', accent: '#2a2a2e' }, acc: ['cap'], capColor: '#c0392b' },
  elder: {
    name: 'Pak Darto', body: 'male', height: 0.97, skin: '#d7a07c', eyes: '#2c1a10', voice: { pitch: 0.7 },
    hair: { style: 'short', color: '#9a9a9a' },
    top: { type: 'shirt', color: '#6f8f6a' },
    bottom: { type: 'pants', color: '#4a4036' },
    shoes: { color: '#3b2a20', accent: '#3b2a20' },
    acc: ['glasses', 'cap'],
  },
};

export function mergeSpec(base, over) {
  const out = JSON.parse(JSON.stringify(base));
  for (const k in (over || {})) {
    if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && out[k] && typeof out[k] === 'object') out[k] = Object.assign(out[k], over[k]);
    else out[k] = JSON.parse(JSON.stringify(over[k]));
  }
  return out;
}

const glow = (c) => new THREE.MeshBasicMaterial({ color: c });

export class Character {
  constructor(scene, spec, id) {
    this.scene = scene; this.id = id; this.parts = [];
    this.root = group(scene);
    this.pelvis = group(this.root, [0, 0.93, 0]);
    this.chest = group(this.pelvis, [0, 0.1, 0]);
    this.neck = group(this.chest, [0, 0.36, 0]);
    this.head = group(this.neck, [0, 0.165, 0.01]);
    this.hpNeck = group(this.chest, [0, 0.355, 0.035]); this.hpNeck.rotation.set(-1.95, 0, 0);
    this.hpHead = group(this.head, [0, 0.005, -0.005]);
    this.arms = []; this.legs = [];
    for (const sx of [1, -1]) {
      const sh = group(this.chest, [sx * 0.2, 0.29, -0.01]); const up = group(sh); const lo = group(up, [0, -UA, 0]); const hand = group(lo, [0, -FA, 0]);
      this.arms.push({ sx, sh, up, lo, hand });
      const hip = group(this.pelvis, [sx * 0.085, -0.02, 0]); const th = group(hip); const sn = group(th, [0, -L1, 0]); const ft = group(sn, [0, -L2, 0]);
      this.legs.push({ sx, hip, th, sn, ft });
    }
    this.strapAnch = [group(this.chest, [0.118, 0.12, 0.185]), group(this.chest, [-0.118, 0.12, 0.185])];
    this.chin = group(this.head, [0, -0.13, 0.14]);
    this.dress(spec);
  }

  // ---------- build / rebuild the look ----------
  add(geo, mat, parent, p, r, s, shadow = true) { const m = mesh(geo, mat, parent, p, r, s, shadow); this.parts.push(m); return m; }
  clear() { for (const m of this.parts) { m.parent && m.parent.remove(m); if (m.geometry) m.geometry.dispose(); } this.parts = []; if (this.hp) { this.scene.remove(this.hp); this.hp = null; } }

  dress(spec) {
    this.clear(); this.spec = spec; this.specKey = JSON.stringify(spec);
    const fem = spec.body === 'female';
    this.root.scale.setScalar(spec.height || 1);
    const shoulderX = fem ? 0.172 : 0.2;
    this.arms.forEach(a => a.sh.position.x = a.sx * shoulderX);
    const skin = M(spec.skin, { roughness: 0.55, emissive: '#5a2a18', emissiveIntensity: 0.1 });
    this.mats = { skin };
    const top = spec.top || {}, bot = spec.bottom || {};
    const cTop = M(top.color || '#888', { roughness: 0.82 }), cTop2 = M(top.color2 || top.color || '#ddd', { roughness: 0.8 }), cIn = M(top.inner || '#222', { roughness: 0.85 });
    const cBot = M(bot.color || '#333', { roughness: 0.88 });
    const B = this;
    const isDress = top.type === 'dress' || top.type === 'gown';
    const isOpen = ['hoodie', 'jacket', 'cardigan', 'coat', 'varsity', 'crop'].includes(top.type);
    // ---- torso ----
    const tw = fem ? 1.02 : 1.18;
    this.torso = this.add(new THREE.CapsuleGeometry(fem ? 0.155 : 0.165, 0.14, 8, 20), top.type === 'tshirt' || top.type === 'shirt' || top.type === 'dress' ? cTop : cTop, this.chest, [0, 0.16, 0], [0, 0, 0], [tw, 1, 0.84]);
    this.torsoBase = [tw, 1, 0.84];
    if (fem) this.add(new THREE.SphereGeometry(0.07, 14, 10), isOpen ? cIn : cTop, this.chest, [0, 0.2, 0.09], [0, 0, 0], [1.9, 0.9, 0.9]);
    if (isOpen) this.add(new THREE.CapsuleGeometry(0.075, 0.25, 6, 14), cIn, this.chest, [0, 0.17, fem ? 0.115 : 0.112], [0, 0, 0], [fem ? 1.1 : 1, 1, 0.45]);
    // hem
    this.add(new THREE.TorusGeometry(fem ? 0.15 : 0.16, 0.035, 8, 24), top.type === 'tshirt' || top.type === 'shirt' ? cTop : cTop, this.chest, [0, -0.05, 0], [Math.PI / 2, 0, 0], [tw, 0.84, 1]);
    if (top.type === 'hoodie') {
      for (const sx of [-1, 1]) this.add(new THREE.SphereGeometry(0.1, 14, 10), cTop2, this.chest, [sx * 0.155, 0.04, 0.02], [0, 0, sx * 0.3], [0.5, 1.0, 1.0]);
      this.add(new THREE.TorusGeometry(0.115, 0.055, 10, 22), cTop, this.chest, [0, 0.36, -0.055], [Math.PI / 2 - 0.35, 0, 0], [1.05, 1, 1]);
    }
    if (top.collar === 'turtle') this.add(new THREE.CylinderGeometry(0.07, 0.08, 0.09, 16), cIn, this.chest, [0, 0.37, 0.005]);
    if (top.type === 'varsity') { for (let i = 0; i < 5; i++) this.add(new THREE.SphereGeometry(0.009, 8, 6), M('#e9e5dc'), this.chest, [0.1, 0.28 - i * 0.07, 0.138]); this.add(new THREE.TorusGeometry(fem ? 0.152 : 0.162, 0.02, 6, 24), cTop2, this.chest, [0, -0.07, 0], [Math.PI / 2, 0, 0], [tw, 0.84, 1]); if (top.letter) { const tx = document.createElement('canvas'); tx.width = tx.height = 64; const c = tx.getContext('2d'); c.fillStyle = top.color2 || '#fff'; c.font = 'bold 54px serif'; c.textAlign = 'center'; c.fillText(top.letter, 32, 52); const t = new THREE.CanvasTexture(tx); t.colorSpace = THREE.SRGBColorSpace; this.add(new THREE.PlaneGeometry(0.07, 0.07), new THREE.MeshBasicMaterial({ map: t, transparent: true }), this.chest, [-0.1, 0.27, 0.142], [0, -0.3, 0], [1, 1, 1], false); } }
    if (top.type === 'coat' || top.type === 'varsity' || top.type === 'crop') { for (const sx of [-1, 1]) this.add(new THREE.BoxGeometry(0.06, top.type === 'crop' ? 0.2 : 0.32, 0.03), cTop, this.chest, [sx * 0.085, top.type === 'crop' ? 0.24 : 0.17, 0.122], [0, sx * 0.35, 0]); this.add(new THREE.TorusGeometry(0.085, 0.028, 8, 20), top.type === 'varsity' ? cTop2 : cTop, this.chest, [0, 0.355, 0.0], [Math.PI / 2 - 0.2, 0, 0], [1.15, 1, 1]); }
    if (top.type === 'coat') { const cm = M(top.color || '#d8cbbb', { roughness: 0.85, side: THREE.DoubleSide }); this.add(new THREE.CylinderGeometry(fem ? 0.17 : 0.185, fem ? 0.26 : 0.27, 0.6, 22, 1, true, 0.45, Math.PI * 2 - 0.9), cm, this.pelvis, [0, -0.22, 0], [0, 0, 0], [1, 1, 0.82]); for (let i = 0; i < 2; i++) this.add(new THREE.SphereGeometry(0.012, 8, 6), M('#3a2a20'), this.chest, [0.07, 0.12 - i * 0.1, 0.14]); }
    if (top.type === 'crop') this.add(new THREE.CylinderGeometry(fem ? 0.13 : 0.15, fem ? 0.14 : 0.16, 0.09, 18), skin, this.chest, [0, -0.04, 0], [0, 0, 0], [tw, 1, 0.84]);
    if (top.type === 'jacket' || top.type === 'cardigan') {
      for (const sx of [-1, 1]) this.add(new THREE.BoxGeometry(0.06, 0.32, 0.03), cTop, this.chest, [sx * 0.085, 0.17, 0.122], [0, sx * 0.35, 0]);
      this.add(new THREE.TorusGeometry(0.085, 0.028, 8, 20), cTop, this.chest, [0, 0.355, 0.0], [Math.PI / 2 - 0.2, 0, 0], [1.15, 1, 1]);
      if (top.type === 'cardigan') for (let i = 0; i < 3; i++) this.add(new THREE.SphereGeometry(0.009, 8, 6), M('#f3ead8'), this.chest, [0.1, 0.25 - i * 0.08, 0.135]);
      if (top.type === 'jacket') for (const sx of [-1, 1]) this.add(new THREE.BoxGeometry(0.07, 0.05, 0.01), cTop, this.chest, [sx * 0.1, 0.25, 0.14]);
    }
    if (top.type === 'shirt') {
      this.add(new THREE.TorusGeometry(0.07, 0.022, 8, 18), cTop, this.chest, [0, 0.355, 0.01], [Math.PI / 2 - 0.25, 0, 0], [1.1, 1, 1]);
      for (let i = 0; i < 4; i++) this.add(new THREE.SphereGeometry(0.008, 8, 6), M('#f3ead8'), this.chest, [0, 0.3 - i * 0.08, 0.14]);
    }
    if ((top.type === 'tshirt' || isDress) && top.collar !== 'turtle') this.add(new THREE.TorusGeometry(0.06, 0.012, 6, 16), skin, this.chest, [0, 0.35, 0.03], [Math.PI / 2 - 0.3, 0, 0], [1, 1, 1]);
    if (top.logo) for (const a of [1]) { /* sleeve logo added with arms */ }
    // neck
    this.add(new THREE.CylinderGeometry(fem ? 0.042 : 0.048, 0.055, 0.12, 12), skin, this.neck, [0, 0.04, 0]);
    // ---- pelvis / bottoms ----
    const hipW = fem ? 1.18 : 1.12;
    const pelvisMat = bot.type === 'skirt' ? M(bot.color) : cBot;
    this.add(new THREE.CapsuleGeometry(0.15, 0.06, 6, 16), isDress ? cTop : pelvisMat, this.pelvis, [0, 0, 0], [0, 0, 0], [hipW, 1, 0.8]);
    if (bot.strap) { this.add(new THREE.BoxGeometry(0.03, 0.2, 0.01), M(bot.strap), this.pelvis, [0.06, -0.06, 0.125], [0.08, 0, 0.05]); this.add(new THREE.BoxGeometry(0.035, 0.035, 0.012), M('#9aa0a8', { metalness: 0.8, roughness: 0.35 }), this.pelvis, [0.06, 0.03, 0.128]); }
    if (top.type === 'gown') {
      const gm = M(top.color || '#7a1f2b', { roughness: 0.8, side: THREE.DoubleSide });
      this.add(new THREE.CylinderGeometry(0.16, 0.42, 0.92, 24, 1, true), gm, this.pelvis, [0, -0.44, 0], [0, 0, 0], [1, 1, 0.85]);
      if (top.color2) this.add(new THREE.CylinderGeometry(0.17, 0.5, 0.86, 24, 1, true, 0.6, Math.PI * 2 - 1.2), M(top.color2, { roughness: 0.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), this.pelvis, [0, -0.4, -0.01], [0, 0, 0], [1, 1, 0.9]);
      if (top.trim) this.add(new THREE.TorusGeometry(0.155, 0.018, 6, 24), M(top.trim, { metalness: 0.6, roughness: 0.35 }), this.pelvis, [0, 0.05, 0], [Math.PI / 2, 0, 0], [1.15, 0.85, 1]);
    } else if (bot.type === 'skirt' || top.type === 'dress') {
      const sk = top.type === 'dress' ? cTop : M(bot.color, { roughness: 0.85 });
      this.add(new THREE.CylinderGeometry(0.16, 0.27, 0.42, 20, 1, true), sk, this.pelvis, [0, -0.2, 0], [0, 0, 0], [1, 1, 0.85]).material.side = THREE.DoubleSide;
    }
    // legs
    const legSkin = bot.type === 'skirt' || isDress;
    this.legs.forEach(L => {
      const sx = L.sx;
      const thMat = legSkin ? skin : cBot;
      const shinMat = legSkin || bot.type === 'shorts' ? skin : cBot;
      this.add(new THREE.CapsuleGeometry(legSkin ? 0.065 : 0.08, L1 - 0.07, 6, 12), thMat, L.th, [0, -L1 / 2, 0]);
      if (bot.type === 'shorts') this.add(new THREE.CylinderGeometry(0.095, 0.1, 0.25, 12), cBot, L.th, [0, -0.1, 0]);
      if (bot.type === 'cargo') this.add(new RoundedBoxGeometry(0.04, 0.12, 0.1, 2, 0.012), cBot, L.th, [sx * 0.08, -L1 * 0.62, 0]);
      this.add(new THREE.CapsuleGeometry(legSkin || bot.type === 'shorts' ? 0.055 : 0.07, L2 - 0.06, 6, 12), shinMat, L.sn, [0, -L2 / 2, 0]);
      if (bot.type === 'cargo') this.add(new THREE.TorusGeometry(0.05, 0.025, 8, 14), cBot, L.sn, [0, -L2 + 0.03, 0], [Math.PI / 2, 0, 0]);
      if (bot.type === 'jeans') this.add(new THREE.TorusGeometry(0.068, 0.012, 6, 14), M('#5b6f96'), L.sn, [0, -L2 + 0.04, 0], [Math.PI / 2, 0, 0]);
      if ((spec.shoes || {}).type === 'boots') { const bm = M(spec.shoes.color || '#1b1b1e', { roughness: 0.5 }); this.add(new THREE.CylinderGeometry(0.075, 0.072, 0.24, 14), bm, L.sn, [0, -L2 + 0.1, 0]); if (spec.shoes.accent) this.add(new THREE.TorusGeometry(0.075, 0.012, 6, 16), M(spec.shoes.accent), L.sn, [0, -L2 + 0.2, 0], [Math.PI / 2, 0, 0]); }
      this.buildShoe(L.ft, spec.shoes || {}, fem);
    });
    // arms
    this.arms.forEach(A => {
      const sx = A.sx;
      const sleeveFull = ['hoodie', 'jacket', 'cardigan', 'shirt', 'coat', 'varsity', 'crop'].includes(top.type) || (top.type === 'gown' && top.sleeves);
      this.add(new THREE.SphereGeometry(fem ? 0.062 : 0.075, 14, 10), top.type === 'varsity' ? cTop2 : cTop, A.sh, [0, -0.01, 0]);
      if (sleeveFull) {
        const upMat = top.type === 'varsity' ? cTop2 : top.type === 'gown' ? M(top.color2 || top.color, { transparent: true, opacity: 0.7, roughness: 0.6 }) : cTop;
        this.add(new THREE.CapsuleGeometry(fem ? 0.052 : 0.063, UA - 0.06, 6, 12), upMat, A.up, [0, -UA / 2, 0]);
        const foreMat = top.type === 'hoodie' || top.type === 'varsity' ? cTop2 : top.type === 'gown' ? upMat : cTop;
        this.add(new THREE.SphereGeometry(fem ? 0.05 : 0.06, 12, 8), foreMat, A.lo);
        this.add(new THREE.CapsuleGeometry(fem ? 0.048 : 0.058, FA - 0.08, 6, 12), foreMat, A.lo, [0, -FA / 2 + 0.01, 0]);
        this.add(new THREE.TorusGeometry(fem ? 0.038 : 0.045, 0.02, 8, 16), top.type === 'varsity' ? cTop : cTop, A.lo, [0, -FA + 0.04, 0], [Math.PI / 2, 0, 0]);
      } else {
        this.add(new THREE.CapsuleGeometry(fem ? 0.042 : 0.05, UA - 0.05, 6, 12), skin, A.up, [0, -UA / 2, 0]);
        this.add(new THREE.CylinderGeometry(fem ? 0.06 : 0.07, fem ? 0.058 : 0.068, 0.12, 12), cTop, A.up, [0, -0.05, 0]);
        this.add(new THREE.SphereGeometry(0.045, 12, 8), skin, A.lo);
        this.add(new THREE.CapsuleGeometry(fem ? 0.038 : 0.045, FA - 0.07, 6, 12), skin, A.lo, [0, -FA / 2 + 0.01, 0]);
      }
      if (top.logo && sx === 1) this.add(triOutline(0.035, 0.009), M('#ecebe8'), A.up, [0.064, -0.1, 0], [0, Math.PI / 2, 0], [1, 1, 1], false);
      this.add(new THREE.SphereGeometry(fem ? 0.044 : 0.05, 14, 10), skin, A.hand, [0, -0.04, 0.005], [0, 0, 0], [0.75, 1.05, 0.55]);
      this.add(new THREE.CapsuleGeometry(0.014, 0.035, 4, 8), skin, A.hand, [0, -0.03, 0.035], [0.6, 0, 0]);
    });
    this.buildHead(spec, skin, fem);
    this.buildAcc(spec, fem);
    this.root.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  }

  buildShoe(ft, s, fem) {
    const w = M(s.color || '#f4f3f0', { roughness: 0.5 }), a = M(s.accent || '#b81e2a', { roughness: 0.6 });
    const k = fem ? 0.88 : 1;
    this.add(new RoundedBoxGeometry(0.115 * k, 0.075, 0.28 * k, 3, 0.035), w, ft, [0, -0.035, 0.055]);
    this.add(new RoundedBoxGeometry(0.12 * k, 0.028, 0.29 * k, 2, 0.012), M('#ecebe8'), ft, [0, -0.064, 0.055]);
    this.add(new THREE.BoxGeometry(0.122 * k, 0.012, 0.2 * k), a, ft, [0, -0.052, 0.05]);
    this.add(new RoundedBoxGeometry(0.118 * k, 0.05, 0.1, 2, 0.02), a, ft, [0, -0.02, -0.03]);
    this.add(new THREE.BoxGeometry(0.06, 0.012, 0.09), M('#ffffff'), ft, [0, 0.005, 0.1], [0.25, 0, 0]);
  }

  buildHead(spec, skin, fem) {
    const h = this.head;
    this.add(new THREE.SphereGeometry(0.155, 32, 24), skin, h, [0, 0, 0], [0, 0, 0], fem ? [0.93, 1.06, 0.97] : [0.96, 1.07, 0.98]);
    for (const sx of [-1, 1]) this.add(new THREE.SphereGeometry(0.035, 12, 10), skin, h, [sx * 0.148, -0.01, -0.005], [0, 0, 0], [0.5, 1, 0.75]);
    this.add(new THREE.SphereGeometry(fem ? 0.016 : 0.02, 12, 10), skin, h, [0, -0.035, 0.155], [0, 0, 0], [0.9, 0.9, 1]);
    const eyeW = M('#fbfaf7', { roughness: 0.2 }), iris = M(spec.eyes || '#4a2a17', { roughness: 0.25 }), pupil = M('#0a0706', { roughness: 0.2 }), hl = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const lash = M('#16100d', { roughness: 0.6 }), browM = M(spec.hair?.color === '#9a9a9a' ? '#777' : '#16100d', { roughness: 0.6 });
    this.eyes = [];
    for (const sx of [-1, 1]) {
      const e = group(h, [sx * 0.056, 0.005, 0.128]); this.parts.push(e);
      this.add(new THREE.SphereGeometry(0.037, 20, 16), eyeW, e, [0, 0, 0], [0, 0, 0], [1, 1.12, 0.55], false);
      const ir = group(e, [0, 0, 0.016]); this.parts.push(ir);
      this.add(new THREE.SphereGeometry(0.026, 18, 14), iris, ir, [0, -0.002, 0], [0, 0, 0], [1, 1.1, 0.45], false);
      this.add(new THREE.SphereGeometry(0.014, 12, 10), pupil, ir, [0, -0.002, 0.006], [0, 0, 0], [1, 1.1, 0.45], false);
      this.add(new THREE.SphereGeometry(0.0075, 8, 6), hl, ir, [0.008, 0.01, 0.012], [0, 0, 0], [1, 1, 1], false);
      this.add(new THREE.SphereGeometry(0.0035, 8, 6), hl, ir, [-0.007, -0.009, 0.012], [0, 0, 0], [1, 1, 1], false);
      this.add(new THREE.TorusGeometry(0.037, fem ? 0.0065 : 0.005, 6, 20, Math.PI * 0.9), lash, e, [0, 0.003, 0.012], [0, 0, Math.PI * 0.05], [1.05, 1.15, 1], false);
      if (fem) this.add(new THREE.ConeGeometry(0.008, 0.022, 5), lash, e, [sx * 0.036, 0.022, 0.01], [0, 0, -sx * 1.0], [1, 1, 0.5], false);
      const brow = this.add(new RoundedBoxGeometry(fem ? 0.055 : 0.062, fem ? 0.011 : 0.016, 0.014, 2, 0.005), browM, h, [sx * 0.06, 0.062, 0.138], [0, 0, 0], [1, 1, 1], false);
      this.eyes.push({ sx, e, ir, brow });
    }
    this.smileM = this.add(new THREE.TorusGeometry(0.03, 0.0055, 8, 20, Math.PI), M(fem ? '#b8434d' : '#7a2b2b', { roughness: 0.5 }), h, [0, -0.083, 0.142], [0, 0, Math.PI], [1, 0.5, 1], false);
    this.mouthOpen = group(h, [0, -0.085, 0.138]); this.parts.push(this.mouthOpen);
    this.add(new THREE.SphereGeometry(0.028, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M('#3b0f12'), this.mouthOpen, [0, 0, 0], [0, 0, 0], [1.1, 1.3, 0.5], false);
    this.add(new THREE.BoxGeometry(0.04, 0.008, 0.01), M('#fffaf2'), this.mouthOpen, [0, -0.004, 0.006], [0, 0, 0], [1, 1, 1], false);
    this.blushMat = new THREE.MeshBasicMaterial({ color: '#ff7b7b', transparent: true, opacity: 0, depthWrite: false });
    this.blush = [-1, 1].map(sx => this.add(new THREE.CircleGeometry(0.022, 16), this.blushMat, h, [sx * 0.088, -0.045, 0.128], [0, sx * 0.55, 0], [1.3, 0.8, 1], false));
    this.buildHair(spec.hair || {}, fem);
  }

  buildHair(hs, fem) {
    const h = this.head; const mat = M(hs.color || '#17110f', { roughness: 0.42 });
    const style = hs.style || 'messy'; const hr = rng(42 + style.length);
    if (style === 'hijab') return this.buildHijab(hs, fem);
    if (style === 'buzz') { this.add(new THREE.SphereGeometry(0.163, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), mat, h, [0, 0.02, -0.01], [0.3, 0, 0], [1, 1, 1.02]); return; }
    const mat2 = hs.color2 ? M(hs.color2, { roughness: 0.42 }) : null;
    const capTilt = ['messy', 'curly', 'sidepart', 'wavyshort'].includes(style) ? -0.12 : 0.42;
    this.add(new THREE.SphereGeometry(0.168, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58), mat, h, [0, 0.03, -0.02], [capTilt, 0, 0], [1.0, style === 'short' ? 1.0 : 1.08, 1.04]);
    this.add(new THREE.SphereGeometry(0.16, 20, 14), mat, h, [0, 0.0, -0.045], [0, 0, 0], [0.98, 1.02, 0.9]);
    const clump = new THREE.SphereGeometry(0.05, 10, 8); clump.scale(0.8, 1.9, 0.55);
    const sphc = new THREE.SphereGeometry(0.055, 10, 8); sphc.scale(1, 1.4, 0.7);
    const covered = (this.spec.acc || []).some(a => ['cap', 'beanie', 'chefhat', 'helm', 'peci', 'blangkon'].includes(a));
    if (style === 'messy' && !covered) {
      for (let i = 0; i < 46; i++) {
        const a = hr() * Math.PI * 2, el = 0.15 + hr() * 1.0;
        const dir = V(Math.sin(a) * Math.sin(el), Math.cos(el), Math.cos(a) * Math.sin(el) - 0.25).normalize();
        if (dir.z > 0.45 && dir.y < 0.75) continue;
        const p = dir.clone().multiplyScalar(0.165).add(V(0, 0.02, -0.01));
        const m = this.add(hr() < 0.5 ? clump.clone() : sphc.clone(), mat, h, [p.x, p.y, p.z]);
        m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().add(V((hr() - 0.5) * 0.9, 0.3, (hr() - 0.5) * 0.6)).normalize());
        m.scale.set(0.9 + hr() * 0.5, 0.8 + hr() * 0.6, 0.7 + hr() * 0.4);
      }
      const fr = [[-0.07, 0.125, 0.115, 0.5, -0.4], [-0.015, 0.135, 0.125, 0.35, 0.15], [0.04, 0.13, 0.12, 0.45, 0.35], [0.09, 0.115, 0.1, 0.6, 0.6], [-0.115, 0.09, 0.085, 0.8, -0.7]];
      for (const [x, y, z, rx, rz] of fr) { const g2 = new THREE.SphereGeometry(0.045, 10, 8); g2.scale(0.9, 1.7, 0.5); this.add(g2, mat, h, [x, y, z], [Math.PI + rx, 0, rz]); }
    } else if (style === 'curly' && !covered) {
      for (let i = 0; i < 70; i++) { const a = hr() * Math.PI * 2, el = 0.1 + hr() * 1.15; const dir = V(Math.sin(a) * Math.sin(el), Math.cos(el), Math.cos(a) * Math.sin(el) - 0.2).normalize(); if (dir.z > 0.5 && dir.y < 0.7) continue; const p = dir.clone().multiplyScalar(0.17).add(V(0, 0.02, -0.01)); this.add(new THREE.SphereGeometry(0.03 + hr() * 0.012, 8, 6), (mat2 && i % 7 === 0) ? mat2 : mat, h, [p.x, p.y, p.z]); }
    } else if ((style === 'sidepart' || style === 'wavyshort') && !covered) {
      // neat swept top with a fringe falling to one side (Naldo / Kelvin)
      const sw = new THREE.SphereGeometry(0.07, 12, 10); sw.scale(1.4, 0.6, 1);
      for (let i = 0; i < 9; i++) { const x = -0.11 + i * 0.028, z = 0.06 + Math.sin(i) * 0.02; this.add(sw.clone(), (mat2 && i % 3 === 0) ? mat2 : mat, h, [x, 0.15 - Math.abs(x) * 0.25, z], [0.35, 0, -0.5 + i * 0.06]); }
      for (let i = 0; i < 4; i++) { const g2 = new THREE.SphereGeometry(0.04, 10, 8); g2.scale(0.9, 1.8, 0.5); this.add(g2, mat, h, [-0.05 + i * 0.045, 0.1 - i * 0.008, 0.125], [Math.PI + 0.5, 0, -0.55 + i * 0.1]); }
      for (let i = 0; i < 22; i++) { const a = -2.4 + i * 0.22; const m = this.add(new THREE.SphereGeometry(0.045, 8, 6), (mat2 && i % 4 === 0) ? mat2 : mat, h, [Math.sin(a) * 0.15, 0.06 + Math.cos(i) * 0.02, Math.cos(a) * 0.15 - 0.03], [0, 0, 0], [1, style === 'wavyshort' ? 1.6 : 1.2, 0.8]); }
    } else if (style === 'short' || (['messy', 'curly', 'sidepart', 'wavyshort'].includes(style) && covered)) {
      for (let i = 0; i < 14; i++) { const a = -1.2 + i * 0.18; const m = this.add(sphc.clone(), mat, h, [Math.sin(a) * 0.12, 0.13 + Math.cos(i) * 0.01, 0.08 + Math.cos(a) * 0.02], [-0.9, 0, a * 0.3], [0.8, 0.6, 0.5]); }
    } else {
      // long / bun / ponytail: smooth top with side part
      const fr = [[-0.06, 0.15, 0.105, 0.9, -0.9], [0.02, 0.16, 0.11, 0.8, 0.6], [0.085, 0.135, 0.1, 0.8, 1.0], [-0.115, 0.1, 0.08, 0.6, -0.5]];
      for (const [x, y, z, rx, rz] of fr) { const g2 = new THREE.SphereGeometry(0.06, 12, 8); g2.scale(1.3, 0.7, 0.45); this.add(g2, mat, h, [x, y, z], [rx * 0.4, 0, rz * 0.4]); }
      if (style === 'bob') { this.add(new THREE.CapsuleGeometry(0.16, 0.06, 8, 16), mat, h, [0, -0.04, -0.03], [0.1, 0, 0], [1.08, 1, 0.92]); for (const sx of [-1, 1]) this.add(new THREE.CapsuleGeometry(0.05, 0.1, 6, 10), mat, h, [sx * 0.135, -0.08, 0.04], [0.1, 0, sx * 0.1], [1, 1, 0.7]); }
      if (['wavy', 'twinbun', 'halfbun'].includes(style)) {
        // long, voluminous wavy hair down the back and over the shoulders (Naumi, Jini, Xinbu, Ivana)
        this.add(new THREE.CapsuleGeometry(0.165, 0.34, 8, 16), mat, h, [0, -0.2, -0.07], [0.12, 0, 0], [1.15, 1, 0.6]);
        for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.32, x = Math.sin(a) * 0.15, z = -0.06 + Math.cos(a) * -0.04; let prev = null; for (let k = 0; k < 5; k++) this.add(new THREE.SphereGeometry(0.045, 10, 8), (mat2 && (i === 2 || i === 6)) ? mat2 : mat, h, [x + Math.sin(k * 1.4 + i) * 0.018, -0.06 - k * 0.075, z - 0.02 + Math.cos(k * 1.4 + i) * 0.012], [0, 0, 0], [1, 1.25, 0.9]); }
        for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) this.add(new THREE.SphereGeometry(0.042, 10, 8), (mat2 && sx > 0) ? mat2 : mat, h, [sx * (0.135 + Math.sin(k * 1.5) * 0.015), -0.08 - k * 0.07, 0.03 - k * 0.012], [0, 0, 0], [1, 1.3, 0.85]);
        if (style === 'twinbun') for (const sx of [-1, 1]) this.add(new THREE.SphereGeometry(0.06, 14, 10), mat, h, [sx * 0.1, 0.16, -0.04]);
        if (style === 'halfbun') { this.add(new THREE.SphereGeometry(0.068, 14, 10), mat, h, [0, 0.17, -0.08]); this.add(new THREE.TorusGeometry(0.05, 0.012, 6, 16), mat, h, [0, 0.21, -0.08], [Math.PI / 2, 0, 0]); }
      }
      if (style === 'long') {
        this.add(new THREE.CapsuleGeometry(0.15, 0.2, 8, 16), mat, h, [0, -0.13, -0.06], [0.12, 0, 0], [1.08, 1, 0.55]);
        for (const sx of [-1, 1]) this.add(new THREE.CapsuleGeometry(0.045, 0.22, 6, 10), mat, h, [sx * 0.135, -0.1, 0.03], [0.05, 0, sx * 0.08], [1, 1, 0.7]);
      }
      if (style === 'bun') this.add(new THREE.SphereGeometry(0.07, 16, 12), mat, h, [0, 0.16, -0.09]);
      if (style === 'ponytail') {
        this.tail = []; let p = group(h, [0, 0.07, -0.16]); this.parts.push(p); this.tail.push(p);
        for (let i = 0; i < 5; i++) { this.add(new THREE.SphereGeometry(0.05 - i * 0.006, 10, 8), mat, p, [0, -0.04, 0], [0, 0, 0], [1, 1.4, 1]); const n = group(p, [0, -0.07, 0]); this.parts.push(n); this.tail.push(n); p = n; }
      }
    }
    for (const sx of [-1, 1]) this.add(new THREE.SphereGeometry(0.03, 10, 8), mat, h, [sx * 0.14, 0.03, 0.04], [0, 0, 0], [0.5, 1.4, 0.8]);
  }

  buildHijab(hs, fem) {
    const h = this.head; const hm = M(hs.color || '#2f5d82', { roughness: 0.9, side: THREE.DoubleSide }); const hm2 = M(hs.color2 || hs.color || '#2f5d82', { roughness: 0.9, side: THREE.DoubleSide });
    this.add(new THREE.SphereGeometry(0.178, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.42), hm, h, [0, 0.01, -0.012], [0.22, 0, 0], [1.02, 1.08, 1.06]);
    this.add(new THREE.SphereGeometry(0.18, 32, 22, Math.PI * 0.5 + 0.95, Math.PI * 2 - 1.9, Math.PI * 0.18, Math.PI * 0.72), hm, h, [0, 0.0, -0.01], [0, 0, 0], [1.04, 1.1, 1.08]);
    this.add(new THREE.TorusGeometry(0.15, 0.018, 8, 28, Math.PI * 1.15), hm2, h, [0, 0.005, 0.03], [0, 0, -Math.PI * 0.075 + Math.PI], [0.92, 1.12, 1]);
    this.add(new THREE.CylinderGeometry(0.12, 0.27, 0.28, 24, 1, true), hm, this.chest, [0, 0.32, 0.0], [0, 0, 0], [1, 1, 0.85]);
    this.add(new THREE.SphereGeometry(0.13, 20, 12), hm, this.neck, [0, 0.03, 0.0], [0, 0, 0], [1, 0.8, 0.95]);
    this.add(new THREE.CylinderGeometry(0.2, 0.26, 0.2, 24, 1, true, Math.PI * 0.6, Math.PI * 0.8), hm2, this.chest, [0, 0.2, 0.0], [0, 0, 0], [1, 1, 0.9]);
  }

  buildAcc(spec, fem) {
    const acc = spec.acc || []; const black = M('#1b1b1e', { roughness: 0.75 }), red = M(spec.top?.color || '#b81e2a');
    this.hasHP = acc.includes('headphones'); this.hasBP = acc.includes('backpack');
    if (this.hasHP) {
      const g = new THREE.Group(); this.hp = g; this.scene.add(g);
      mesh(new THREE.TorusGeometry(0.178, 0.013, 8, 36, Math.PI), black, g, [0, 0, 0], [0, 0, 0], [1, 1.12, 1]);
      g.cups = [];
      for (const sx of [-1, 1]) {
        const c = group(g, [sx * 0.178, -0.01, 0]);
        mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.045, 24), black, c, [0, 0, 0], [0, 0, Math.PI / 2]);
        mesh(new THREE.TorusGeometry(0.05, 0.018, 8, 20), M('#2b2b30', { roughness: 0.9 }), c, [-sx * 0.025, 0, 0], [0, Math.PI / 2, 0]);
        mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.006, 24), M('#26262b', { roughness: 0.3, metalness: 0.3 }), c, [sx * 0.024, 0, 0], [0, 0, Math.PI / 2]);
        mesh(triOutline(0.022, 0.006), glow('#ff3b3b'), c, [sx * 0.028, 0, 0], [0, sx * Math.PI / 2, -Math.PI / 2], [1, 1, 1], false);
        g.cups.push(c);
      }
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    }
    if (this.hasBP) {
      this.add(new RoundedBoxGeometry(0.31, 0.38, 0.14, 3, 0.04), black, this.chest, [0, 0.17, -0.2]);
      this.add(new RoundedBoxGeometry(0.29, 0.14, 0.03, 2, 0.012), M('#2a2a2e'), this.chest, [0, 0.29, -0.268]);
      for (const x of [-0.08, 0.08]) this.add(new THREE.BoxGeometry(0.03, 0.12, 0.012), red, this.chest, [x, 0.12, -0.275]);
      if (spec.top?.logo) this.add(triOutline(0.035, 0.008), glow('#ff3b3b'), this.chest, [0, 0.29, -0.285], [0, Math.PI, 0], [1, 1, 1], false);
      for (const sx of [-1, 1]) {
        this.add(new THREE.BoxGeometry(0.045, 0.02, 0.32), black, this.chest, [sx * 0.11, 0.335, -0.03], [-0.15, 0, 0]);
        this.add(new THREE.BoxGeometry(0.045, 0.3, 0.018), black, this.chest, [sx * 0.115, 0.19, 0.138], [-0.08, 0, sx * 0.05]);
      }
    }
    if (acc.includes('watch')) this.add(new THREE.TorusGeometry(0.04, 0.012, 6, 16), black, this.arms[0].lo, [0, -FA + 0.015, 0], [Math.PI / 2, 0, 0]);
    if (acc.includes('glasses')) {
      const gm = M('#1e1e22', { roughness: 0.3, metalness: 0.4 });
      for (const sx of [-1, 1]) this.add(new THREE.TorusGeometry(0.042, 0.006, 6, 24), gm, this.head, [sx * 0.056, 0.005, 0.15], [0, 0, 0], [1, 0.85, 1], false);
      this.add(new THREE.BoxGeometry(0.03, 0.006, 0.006), gm, this.head, [0, 0.012, 0.152], [0, 0, 0], [1, 1, 1], false);
      for (const sx of [-1, 1]) this.add(new THREE.BoxGeometry(0.006, 0.006, 0.14), gm, this.head, [sx * 0.098, 0.01, 0.08], [0, 0, 0], [1, 1, 1], false);
    }
    if (acc.includes('cap')) {
      const cm = M(spec.capColor || '#2c3e66', { roughness: 0.8 });
      this.add(new THREE.SphereGeometry(0.172, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), cm, this.head, [0, 0.045, -0.01], [-0.08, 0, 0], [1.02, 0.95, 1.05]);
      this.add(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 20, 1, false, -Math.PI / 2, Math.PI), cm, this.head, [0, 0.07, 0.12], [0.18, 0, 0], [1, 1, 1.3]);
    }
    if (acc.includes('beanie')) this.add(new THREE.SphereGeometry(0.175, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), M(spec.beanieColor || '#c0392b', { roughness: 0.95 }), this.head, [0, 0.05, -0.01], [-0.1, 0, 0], [1.02, 1.05, 1.05]);
    if (acc.includes('chefhat')) {
      const wm = M('#fbfaf6', { roughness: 0.85 });
      this.add(new THREE.CylinderGeometry(0.158, 0.162, 0.1, 28, 1, true), wm, this.head, [0, 0.12, -0.02], [-0.08, 0, 0]);
      this.add(new THREE.SphereGeometry(0.17, 24, 16), wm, this.head, [0, 0.24, -0.035], [-0.08, 0, 0], [1.08, 0.72, 1.08]);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; this.add(new THREE.SphereGeometry(0.085, 14, 10), wm, this.head, [Math.sin(a) * 0.1, 0.27, -0.035 + Math.cos(a) * 0.1], [0, 0, 0], [1, 0.85, 1]); }
    }
    if (acc.includes('apron')) {
      const am = M(spec.apronColor || '#f3f1ec', { roughness: 0.9 }), tm = M(spec.apronTrim || '#c0392b', { roughness: 0.8 });
      this.add(new RoundedBoxGeometry(0.25, 0.26, 0.02, 2, 0.008), am, this.chest, [0, 0.14, 0.158], [-0.06, 0, 0]);
      this.add(new RoundedBoxGeometry(0.34, 0.36, 0.02, 2, 0.008), am, this.pelvis, [0, -0.13, 0.165], [0.08, 0, 0]);
      this.add(new THREE.BoxGeometry(0.36, 0.03, 0.022), tm, this.pelvis, [0, 0.03, 0.17]);
      this.add(new THREE.BoxGeometry(0.12, 0.08, 0.024), tm, this.pelvis, [0.06, -0.12, 0.178]);
      for (const sx of [-1, 1]) this.add(new THREE.BoxGeometry(0.018, 0.012, 0.2), am, this.chest, [sx * 0.1, 0.3, 0.07], [-0.5, 0, 0]);
    }
    if (acc.includes('spatula')) {
      const R = this.arms.find(a => a.sx < 0); const sg = group(R.hand, [0, -0.05, 0.02]); sg.rotation.x = 1.25; this.parts.push(sg);
      this.add(new THREE.CylinderGeometry(0.012, 0.014, 0.2, 8), M('#5a3a22', { roughness: 0.7 }), sg, [0, 0.0, 0]);
      this.add(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), M('#b9bcc2', { metalness: 0.8, roughness: 0.3 }), sg, [0, -0.15, 0]);
      this.add(new RoundedBoxGeometry(0.09, 0.07, 0.008, 2, 0.003), M('#c9ccd2', { metalness: 0.85, roughness: 0.25 }), sg, [0, -0.23, 0.0]);
    }
    if (acc.includes('scarf')) this.add(new THREE.TorusGeometry(0.075, 0.035, 8, 20), M(spec.scarfColor || '#d9a441', { roughness: 0.95 }), this.chest, [0, 0.36, 0.01], [Math.PI / 2 - 0.15, 0, 0], [1.2, 1, 1]);
    if (acc.includes('earrings')) for (const sx of [-1, 1]) this.add(new THREE.SphereGeometry(0.008, 8, 6), M('#e5c06a', { metalness: 0.9, roughness: 0.25 }), this.head, [sx * 0.15, -0.045, 0.0]);
    if (acc.includes('necklace')) this.add(new THREE.TorusGeometry(0.065, 0.004, 6, 24), M('#e5c06a', { metalness: 0.9, roughness: 0.25 }), this.chest, [0, 0.34, 0.06], [Math.PI / 2 - 0.5, 0, 0]);
    const ac = M(spec.accColor || '#c0392b', { roughness: 0.6 }), gold = M('#d9b14a', { metalness: 0.85, roughness: 0.3 });
    if (acc.includes('headband')) this.add(new THREE.TorusGeometry(0.163, 0.022, 8, 30), ac, this.head, [0, 0.07, 0.005], [Math.PI / 2 - 0.25, 0, 0], [1.02, 1.08, 1]);
    if (acc.includes('sunglasses')) { const sm = M('#121216', { roughness: 0.15, metalness: 0.5 }); for (const sx of [-1, 1]) this.add(new RoundedBoxGeometry(0.075, 0.045, 0.01, 2, 0.01), sm, this.head, [sx * 0.05, 0.16, 0.1], [-0.9, 0, 0], [1, 1, 1], false); this.add(new THREE.BoxGeometry(0.03, 0.008, 0.008), sm, this.head, [0, 0.165, 0.11], [-0.9, 0, 0], [1, 1, 1], false); }
    if (acc.includes('bow')) { const g = group(this.head, [0, 0.1, -0.15]); this.parts.push(g); for (const sx of [-1, 1]) this.add(new THREE.ConeGeometry(0.045, 0.08, 4), ac, g, [sx * 0.045, 0, 0], [0, 0, sx * Math.PI / 2], [1, 1, 0.4]); this.add(new THREE.SphereGeometry(0.02, 8, 6), ac, g, [0, 0, 0]); }
    if (acc.includes('hairflower')) for (let i = 0; i < 5; i++) { const a = i * 1.256; this.add(new THREE.SphereGeometry(0.022, 8, 6), M(spec.accColor || '#d9a6e6'), this.head, [0.13 + Math.cos(a) * 0.028, 0.1 + Math.sin(a) * 0.028, -0.05], [0, 0, 0], [1, 1, 0.5]); }
    if (acc.includes('hairpin')) { this.add(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6), gold, this.head, [0.11, 0.14, -0.06], [0.2, 0, -0.9]); for (let k = 0; k < 3; k++) this.add(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 6), gold, this.head, [0.15 + k * 0.012, 0.11 - k * 0.012, -0.06]); this.add(new THREE.SphereGeometry(0.025, 10, 8), gold, this.head, [0.1, 0.15, -0.05]); }
    if (acc.includes('crown')) { this.add(new THREE.TorusGeometry(0.1, 0.012, 6, 24), gold, this.head, [0, 0.16, -0.03], [Math.PI / 2 - 0.2, 0, 0]); for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; this.add(new THREE.ConeGeometry(0.014, 0.07, 5), gold, this.head, [Math.sin(a) * 0.1, 0.2 + (i === 3 ? 0.02 : 0), -0.03 + Math.cos(a) * 0.1 - 0.02], [-0.2, 0, 0]); } this.add(new THREE.SphereGeometry(0.014, 8, 6), M('#c0122b', { roughness: 0.2 }), this.head, [0, 0.2, 0.07]); }
    if (acc.includes('choker')) this.add(new THREE.TorusGeometry(0.052, 0.01, 6, 20), M('#1b1b1e'), this.neck, [0, 0.02, 0.005], [Math.PI / 2, 0, 0]);
    if (acc.includes('chain')) this.add(new THREE.TorusGeometry(0.09, 0.005, 6, 20, Math.PI), M('#c9ccd2', { metalness: 0.9, roughness: 0.25 }), this.pelvis, [0.05, -0.08, 0.11], [0, 0, Math.PI], [1, 0.6, 1]);
    if (acc.includes('bandaid')) this.add(new RoundedBoxGeometry(0.04, 0.015, 0.006, 2, 0.003), M('#e9c9a8'), this.head, [-0.075, -0.045, 0.142], [0, -0.35, 0.4], [1, 1, 1], false);
    if (acc.includes('gloves')) for (const A of this.arms) this.add(new THREE.SphereGeometry(0.05, 12, 8), M('#1b1b1e'), A.hand, [0, -0.035, 0.005], [0, 0, 0], [0.8, 1.1, 0.6]);
    if (acc.includes('shoulderbag')) {
      const bm = M(spec.bagColor || '#7a4a2e', { roughness: 0.6 });
      this.add(new RoundedBoxGeometry(0.2, 0.15, 0.06, 2, 0.02), bm, this.pelvis, [-0.19, 0.02, 0.02], [0, 0, 0.05]);
      this.add(new THREE.BoxGeometry(0.025, 0.62, 0.012), bm, this.chest, [0.0, 0.14, 0.145], [0.0, 0, -0.62]);
      this.add(new THREE.BoxGeometry(0.025, 0.62, 0.012), bm, this.chest, [0.0, 0.14, -0.16], [0.0, 0, -0.62]);
    }
    // ---- more head and body accessories ----
    const col = (k, d) => M(spec[k] || d, { roughness: 0.8 });
    if (acc.includes('peci')) { const pm = M(spec.peciColor || '#151518', { roughness: 0.6 }); this.add(new THREE.CylinderGeometry(0.15, 0.162, 0.11, 28), pm, this.head, [0, 0.14, -0.01], [-0.12, 0, 0], [1, 1, 1.08]); this.add(new THREE.CylinderGeometry(0.15, 0.15, 0.006, 28), M('#2a2a30'), this.head, [0, 0.196, -0.018], [-0.12, 0, 0], [1, 1, 1.08], false); }
    if (acc.includes('blangkon')) { const bm2 = M(spec.blangkonColor || '#5a3a1e', { roughness: 0.85, map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#5a3a1e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 2; for (let i = 0; i < w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 8, h); g.stroke(); } }) }); this.add(new THREE.SphereGeometry(0.172, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), bm2, this.head, [0, 0.04, -0.01], [-0.1, 0, 0], [1.04, 0.9, 1.06]); this.add(new THREE.SphereGeometry(0.06, 12, 8), bm2, this.head, [0, 0.02, -0.17]); }
    if (acc.includes('helm')) { const hm = M(spec.helmColor || '#c0392b', { roughness: 0.25, metalness: 0.2 }); this.add(new THREE.SphereGeometry(0.2, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), hm, this.head, [0, 0.02, -0.01], [-0.1, 0, 0], [1, 1, 1.05]); this.add(new THREE.SphereGeometry(0.196, 24, 12, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.32, Math.PI * 0.2), M('#2b3440', { roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.6 }), this.head, [0, 0.02, 0.012], [-0.1, 0, 0], [1, 1, 1.05], false); }
    if (acc.includes('caping')) { const cp = M('#d8b56a', { roughness: 0.9 }); this.add(new THREE.ConeGeometry(0.42, 0.2, 28, 1, true), cp, this.head, [0, 0.24, -0.01], [-0.06, 0, 0]); this.add(new THREE.CylinderGeometry(0.42, 0.42, 0.006, 28, 1, true), M('#b8954a'), this.head, [0, 0.14, -0.01], [-0.06, 0, 0], [1, 1, 1], false); }
    if (acc.includes('topi_koboi')) { const km = M(spec.koboiColor || '#8b5a2b', { roughness: 0.85 }); this.add(new THREE.CylinderGeometry(0.13, 0.155, 0.14, 24), km, this.head, [0, 0.2, -0.01], [-0.08, 0, 0]); this.add(new THREE.TorusGeometry(0.2, 0.05, 8, 28), km, this.head, [0, 0.14, -0.01], [Math.PI / 2 - 0.08, 0, 0], [1, 1, 0.25]); this.add(new THREE.CylinderGeometry(0.135, 0.157, 0.025, 24), M('#2a1a10'), this.head, [0, 0.15, -0.01], [-0.08, 0, 0]); }
    if (acc.includes('masker')) { this.add(new THREE.SphereGeometry(0.168, 24, 12, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.52, Math.PI * 0.24), M(spec.maskerColor || '#9fd3f0', { roughness: 0.9 }), this.head, [0, -0.01, 0.006], [0, 0, 0], [1.02, 1.02, 1.08], false); }
    if (acc.includes('sarung')) { const sm = M(spec.sarungColor || '#2f5d82', { roughness: 0.9, map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = spec.sarungColor || '#2f5d82'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < w; i += 16) { g.fillRect(i, 0, 4, h); g.fillRect(0, i, w, 4); } }) }); this.add(new THREE.CylinderGeometry(0.17, 0.2, 0.42, 20), sm, this.pelvis, [0, -0.12, 0.01]); }
    if (acc.includes('selempang')) this.add(new THREE.BoxGeometry(0.06, 0.66, 0.012), col('selempangColor', '#e3262e'), this.chest, [0, 0.16, 0.142], [0, 0, 0.6]);
    if (acc.includes('rompi')) { const rm = col('rompiColor', '#2f6a3a'); for (const sx of [-1, 1]) this.add(new THREE.BoxGeometry(0.13, 0.4, 0.02), rm, this.chest, [sx * 0.085, 0.16, 0.138], [0, 0, 0]); this.add(new THREE.BoxGeometry(0.32, 0.4, 0.02), rm, this.chest, [0, 0.16, -0.17]); }
    if (acc.includes('tas_pinggang')) { this.add(new RoundedBoxGeometry(0.2, 0.09, 0.07, 2, 0.02), col('tasPinggangColor', '#1b1b1e'), this.pelvis, [0.06, 0.03, 0.15], [0, 0, -0.2]); this.add(new THREE.TorusGeometry(0.17, 0.008, 6, 28), M('#1b1b1e'), this.pelvis, [0, 0.04, 0.01], [Math.PI / 2, 0, 0], [1, 0.75, 1]); }
    if (acc.includes('jubah')) this.add(new THREE.PlaneGeometry(0.42, 0.85), M(spec.jubahColor || '#7a1f2b', { side: THREE.DoubleSide, roughness: 0.8 }), this.chest, [0, -0.08, -0.2], [0.12, 0, 0]);
    if (acc.includes('sayap')) { const wm = M('#ffffff', { side: THREE.DoubleSide, roughness: 0.6, transparent: true, opacity: 0.92 }); for (const sx of [-1, 1]) { const w = group(this.chest, [sx * 0.08, 0.22, -0.2]); w.rotation.set(0.2, sx * 0.5, sx * 0.25); mesh(new THREE.CircleGeometry(0.28, 20, 0, Math.PI * 0.75), wm, w, [sx * 0.12, 0, 0], [0, 0, sx > 0 ? -0.2 : Math.PI + 0.2]); } }
    if (acc.includes('kalung_bunga')) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; this.add(new THREE.SphereGeometry(0.03, 8, 6), M(['#f4f1ea', '#f2c94c', '#e94b3c'][i % 3]), this.chest, [Math.sin(a) * 0.15, 0.31 - (Math.cos(a) * 0.5 + 0.5) * 0.12, Math.cos(a) * 0.12 + 0.02], [0, 0, 0], [1, 1, 1], false); }
  }

  // ---------- vehicles and held items (built once, shown when used) ----------
  vehicleMesh(type) {
    this.veh = this.veh || {}; if (this.veh[type]) return this.veh[type];
    const g = group(this.root); this.veh[type] = g; g.wheels = [];
    const wheel = (z, r, c = '#1b1b1e') => { const w = group(g, [0, r, z]); mesh(new THREE.TorusGeometry(r, r * 0.16, 8, 22), M(c, { roughness: 0.7 }), w, [0, 0, 0], [0, Math.PI / 2, 0]); for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.008, r * 1.9, 0.008), M('#b9bcc2', { metalness: 0.8 }), w, [0, 0, 0], [i * Math.PI / 6, 0, 0]); g.wheels.push({ w, r }); };
    if (type === 'sepeda') {
      const fm = M('#2f86c4', { roughness: 0.4, metalness: 0.3 }); wheel(0.52, 0.32); wheel(-0.5, 0.32);
      mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.95), fm, g, [0, 0.62, 0.02], [Math.PI / 2 - 0.25, 0, 0]); mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62), fm, g, [0, 0.55, -0.22], [0.35, 0, 0]); mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.7), fm, g, [0, 0.62, 0.46], [-0.3, 0, 0]);
      mesh(new RoundedBoxGeometry(0.11, 0.04, 0.24, 2, 0.015), M('#1b1b1e'), g, [0, 0.9, -0.22]); mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5), M('#2a2a2e'), g, [0, 1.0, 0.4], [0, 0, Math.PI / 2]);
      g.crank = group(g, [0, 0.32, 0.0]); mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 16), M('#b9bcc2', { metalness: 0.8 }), g.crank, [0, 0, 0], [0, 0, Math.PI / 2]);
      g.seatY = 0.93; g.seatZ = -0.22; g.grip = [0.24, 1.0, 0.4]; g.pedal = true; g.lean = 0.32;
    } else if (type === 'motor') {
      const bm = M('#c0392b', { roughness: 0.35, metalness: 0.3 }); wheel(0.62, 0.29); wheel(-0.62, 0.29);
      mesh(new RoundedBoxGeometry(0.34, 0.32, 1.0, 3, 0.08), bm, g, [0, 0.52, 0.02]); mesh(new RoundedBoxGeometry(0.3, 0.1, 0.62, 2, 0.04), M('#1b1b1e'), g, [0, 0.74, -0.16]); mesh(new RoundedBoxGeometry(0.3, 0.4, 0.16, 2, 0.05), bm, g, [0, 0.72, 0.5], [-0.35, 0, 0]);
      mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.66), M('#2a2a2e'), g, [0, 0.98, 0.52], [0, 0, Math.PI / 2]); mesh(new THREE.SphereGeometry(0.06, 12, 8), M('#fff3d0', { emissive: '#ffd890', emissiveIntensity: 0.6 }), g, [0, 0.8, 0.64]);
      mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4), M('#b9bcc2', { metalness: 0.8 }), g, [0.14, 0.32, -0.45], [Math.PI / 2, 0, 0]);
      g.seatY = 0.8; g.seatZ = -0.16; g.grip = [0.3, 0.98, 0.5]; g.peg = [0.19, 0.32, 0.04]; g.lean = 0.2;
    } else if (type === 'skuter') {
      wheel(0.42, 0.1, '#2a2a2e'); wheel(-0.36, 0.1, '#2a2a2e'); mesh(new RoundedBoxGeometry(0.14, 0.04, 0.72, 2, 0.015), M('#2a2a2e'), g, [0, 0.14, 0.03]);
      mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.95), M('#c9ccd2', { metalness: 0.7 }), g, [0, 0.6, 0.42], [-0.1, 0, 0]); mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.46), M('#1b1b1e'), g, [0, 1.06, 0.47], [0, 0, Math.PI / 2]);
      g.stand = 0.15; g.grip = [0.22, 1.05, 0.46]; g.lean = 0.08;
    } else {
      mesh(new RoundedBoxGeometry(0.22, 0.03, 0.8, 2, 0.012), M('#e94b3c'), g, [0, 0.1, 0]); for (const z of [-0.28, 0.28]) for (const x of [-0.07, 0.07]) mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), M('#f2f2f0'), g, [x, 0.04, z], [0, 0, Math.PI / 2]);
      g.stand = 0.12; g.lean = 0.12; g.board = true;
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
  }
  itemMesh(item) {
    this.itm = this.itm || {}; if (this.itm[item]) return this.itm[item];
    const R = this.arms.find(a => a.sx < 0).hand, ch = this.chest; let g;
    if (['telepon', 'main_hp', 'selfie'].includes(item)) { g = group(R, [0, -0.06, 0.03]); mesh(new RoundedBoxGeometry(0.045, 0.09, 0.01, 2, 0.005), M('#1b1b1e', { roughness: 0.3 }), g, [0, 0, 0], [0.2, 0, 0]); mesh(new THREE.PlaneGeometry(0.038, 0.078), M('#6fb8e8', { emissive: '#6fb8e8', emissiveIntensity: 0.6 }), g, [0, 0, 0.006], [0.2, 0, 0], [1, 1, 1], false); }
    else if (item === 'uang') { g = group(R, [0, -0.06, 0.04]); for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.12, 0.002, 0.06), M(['#d9534f', '#3a8fd1', '#d9534f'][i]), g, [i * 0.01, i * 0.004, i * 0.006], [0.2, 0.3 * i, 0]); }
    else if (item === 'surat') { g = group(R, [0, -0.05, 0.05]); mesh(new THREE.BoxGeometry(0.15, 0.2, 0.003), M('#fbf8f0'), g, [0, 0.06, 0], [0.4, 0, 0]); for (let i = 0; i < 5; i++) mesh(new THREE.PlaneGeometry(0.11, 0.006), M('#5a5a66'), g, [0, 0.12 - i * 0.025, 0.002], [0.4, 0, 0], [1, 1, 1], false); }
    else if (item === 'bawa_tas') { g = group(R, [0, -0.08, 0]); mesh(new RoundedBoxGeometry(0.28, 0.24, 0.1, 2, 0.02), M('#8b5a3c', { roughness: 0.6 }), g, [0, -0.16, 0]); mesh(new THREE.TorusGeometry(0.06, 0.008, 6, 14, Math.PI), M('#5a3c28'), g, [0, -0.03, 0]); }
    else if (item === 'bawa_map') { g = group(R, [0, -0.05, 0.03]); mesh(new THREE.BoxGeometry(0.24, 0.3, 0.02), M('#2f6a9a'), g, [0.02, 0.02, 0], [0, 0, 0.2]); mesh(new THREE.BoxGeometry(0.22, 0.28, 0.01), M('#fbf8f0'), g, [0.02, 0.03, 0.012], [0, 0, 0.2]); }
    else if (item === 'sapu') { g = group(R, [0, -0.04, 0.02]); mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 6), M('#a0703c'), g, [0, -0.45, 0.12], [0.25, 0, 0]); mesh(new THREE.ConeGeometry(0.12, 0.3, 10), M('#d8b56a'), g, [0, -1.05, 0.28], [0.25, 0, 0]); }
    else if (item === 'kamera') { g = group(R, [0.05, -0.04, 0.06]); mesh(new RoundedBoxGeometry(0.14, 0.09, 0.06, 2, 0.01), M('#1b1b1e', { roughness: 0.35 }), g, [0, 0, 0]); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 16), M('#2a2a2e', { metalness: 0.5, roughness: 0.3 }), g, [0, 0, 0.05], [Math.PI / 2, 0, 0]); }
    else if (item === 'mic') { g = group(R, [0, -0.05, 0.03]); mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.14, 10), M('#1b1b1e'), g, [0, 0.02, 0]); mesh(new THREE.SphereGeometry(0.03, 12, 10), M('#6b6f78', { metalness: 0.6, roughness: 0.4 }), g, [0, 0.1, 0]); }
    else if (item === 'minum') { g = group(R, [0, -0.07, 0.04]); mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 14), M('#f4f1ea'), g, [0, 0, 0]); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 14), M('#6b3a1a'), g, [0, 0.045, 0]); }
    else if (item === 'makan_es') { g = group(R, [0, -0.06, 0.04]); mesh(new THREE.ConeGeometry(0.03, 0.1, 12), M('#d9a45a'), g, [0, 0, 0], [Math.PI, 0, 0]); mesh(new THREE.SphereGeometry(0.035, 12, 8), M('#f6b6c8'), g, [0, 0.06, 0]); }
    else if (item === 'bawa_bunga') { g = group(R, [0, -0.06, 0.05]); mesh(new THREE.ConeGeometry(0.06, 0.2, 10), M('#e9d8c0'), g, [0, 0, 0], [Math.PI, 0, 0]); for (let i = 0; i < 7; i++) mesh(new THREE.SphereGeometry(0.03, 8, 6), M(['#e94b3c', '#f2c94c', '#e8577a', '#ffffff'][i % 4]), g, [Math.sin(i) * 0.04, 0.1 + (i % 2) * 0.02, Math.cos(i) * 0.04]); }
    else if (item === 'baca_buku') { g = group(ch, [0, 0.1, 0.3]); mesh(new THREE.BoxGeometry(0.24, 0.17, 0.02), M('#2f5d82'), g, [0, 0, 0], [-0.7, 0, 0]); mesh(new THREE.BoxGeometry(0.22, 0.155, 0.022), M('#f6f1e6'), g, [0, 0.004, 0.006], [-0.7, 0, 0]); }
    else if (item === 'bawa_kotak') { g = group(ch, [0, -0.02, 0.3]); mesh(new RoundedBoxGeometry(0.34, 0.24, 0.26, 2, 0.01), M('#c9a27a'), g, [0, 0, 0]); mesh(new THREE.BoxGeometry(0.345, 0.03, 0.05), M('#a98a5a'), g, [0, 0.12, 0]); }
    else if (item === 'bawa_payung') { g = group(ch, [-0.14, 0.32, 0.18]); mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.85, 6), M('#2a2a2e'), g, [0, 0.35, 0]); mesh(new THREE.ConeGeometry(0.55, 0.28, 12, 1, true), M('#3a8fd1', { side: THREE.DoubleSide }), g, [0, 0.85, 0]); }
    else if (item === 'main_gitar') { g = group(ch, [0.02, -0.02, 0.2]); g.rotation.set(0, 0, -0.9); mesh(new THREE.SphereGeometry(0.15, 16, 12), M('#c98e4a', { roughness: 0.4 }), g, [0, -0.1, 0], [0, 0, 0], [1, 1.1, 0.35]); mesh(new THREE.SphereGeometry(0.11, 16, 12), M('#c98e4a', { roughness: 0.4 }), g, [0, 0.08, 0], [0, 0, 0], [1, 1, 0.35]); mesh(new THREE.BoxGeometry(0.05, 0.42, 0.025), M('#5a3c28'), g, [0, 0.38, 0]); }
    else g = group(R);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.visible = false; this.itm[item] = g; return g;
  }

  // ---------- pose ----------
  // S: {pos, yaw, s, w, pathAt(s)->{p,dir}, crouch, sit, look, face:{smile,open,brow,squint,wide,blush,angry,sad}, mouth, blink, g:{...}, hpOn, t}
  pose(t, S) {
    const yawQ = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), S.yaw);
    const W = S.w, cyc = S.s / (2 * STEP), ph = cyc * Math.PI * 2;
    const g = S.g || {};
    const sc = this.root.scale.x;
    this.root.position.set(S.pos.x, S.pos.y, S.pos.z);
    this.root.rotation.set(0, S.yaw, 0);
    const bob = Math.cos(ph * 2) * 0.5 + 0.5, breathe = Math.sin(t * 2 * Math.PI / 3.6 + this.id.length);
    const laugh = g.laugh || 0;
    const sit = S.sit || 0;
    // fighting: kuda (stance), pukul (punches), tendang (kick), tangkis (block), kena (hit), hindar (dodge)
    const fK = g.kuda || 0, fP = g.pukul || 0, fT = g.tendang || 0, fB = g.tangkis || 0, fH = g.kena || 0, fD = g.hindar || 0;
    const fight = Math.max(fK, fP, fT, fB, fD * 0.6);
    const kickU = Math.max(0, Math.sin(t * 5.2)), hitW = fH * (0.75 + 0.25 * Math.sin(t * 22)), dodgeS = Math.sin(t * 3.4) >= 0 ? 1 : -1;
    // human gait: body is lowest at heel strike (double support) and highest mid-stance, knees stay soft
    const hb = -Math.cos(ph * 2);
    const RW = S.ride || 0; const VH = RW > 0 ? this.vehicleMesh(S.vehicle) : null;
    if (this.veh) for (const k in this.veh) this.veh[k].visible = RW > 0.02 && k === S.vehicle;
    if (VH) { const rs = S.rideS || 0; VH.wheels.forEach(o => o.w.rotation.x = rs / o.r); if (VH.crank) VH.crank.rotation.x = rs * 1.6; }
    const hipY = 0.915 - 0.008 * W - 0.02 * (0.5 - 0.5 * hb) * W - S.crouch * 0.44 - sit * 0.43 + (1 - W) * 0.01 + Math.abs(Math.sin(t * 12)) * 0.01 * laugh - fight * 0.07 - fD * 0.06 - fH * 0.03;
    this.pelvis.position.set(Math.sin(ph) * 0.03 * W + fD * 0.16 * dodgeS + Math.sin(t * 4) * 0.015 * fK, hipY, -S.crouch * 0.08 - sit * 0.05 + 0.01 * W - hitW * 0.09);
    this.pelvis.rotation.set(-sit * 0.05 + 0.04 * W, Math.sin(ph) * 0.16 * W, -Math.sin(ph) * 0.065 * W);
    if (VH) { const p = this.pelvis.position; if (VH.seatY) { p.y = lerp(p.y, VH.seatY + 0.02, RW); p.z = lerp(p.z, VH.seatZ, RW); } else { p.y = lerp(p.y, 0.9 + VH.stand, RW); p.z = lerp(p.z, -0.05, RW); } }
    if (S.jump) this.root.position.y += S.jump * 0.35 * sc;
    if (S.hold > 0 && S.item === 'joget') { const k = S.hold; this.pelvis.position.x += Math.sin(t * 6) * 0.04 * k; this.pelvis.position.y -= Math.abs(Math.sin(t * 6)) * 0.03 * k; this.pelvis.rotation.y += Math.sin(t * 3) * 0.25 * k; }
    const shrug = g.shrug || 0, talk = g.talk || 0;
    this.chest.rotation.set((VH ? VH.lean * RW : 0) + 0.07 * W + Math.cos(ph * 2) * 0.015 * W + S.crouch * 0.42 - (g.lookUp || 0) * 0.1 - laugh * 0.12 + (g.bow || 0) * 0.5 + talk * Math.sin(t * 3.1) * 0.03, -Math.sin(ph) * 0.24 * W + talk * Math.sin(t * 1.7) * 0.05, Math.sin(ph) * 0.06 * W);
    if (fight || fH || fD) { this.chest.rotation.x += fight * 0.12 - hitW * 0.42 - fT * kickU * 0.3; this.chest.rotation.z += fD * 0.38 * dodgeS; this.chest.rotation.y += fP * Math.sin(t * 9) * 0.22 + fK * 0.25; this.pelvis.rotation.y += fK * 0.35; }
    const breath = (g.breath || 0);
    const [bx, by, bz] = this.torsoBase;
    this.torso.scale.set(bx * (1 + 0.04 * breath), by * (1 + 0.03 * breath + 0.006 * breathe), bz * (1 + 0.05 * breath));
    this.chest.position.y = 0.1 + 0.015 * breath + shrug * 0.02;
    // legs
    this.root.updateMatrixWorld(true);
    const fwd = V(0, 0, 1).applyQuaternion(yawQ);
    this.legs.forEach((L, i) => {
      const off = i === 0 ? 0 : 0.5;
      const p = ((cyc + off) % 1 + 1) % 1;
      const sLand = (Math.floor(cyc + off) - off) * 2 * STEP;
      let fs, lift = 0, pitch = 0;
      // stance: heel strike with toes up, roll flat, then heel rises and toes push off
      if (p < 0.6) { fs = sLand + STEP * 0.6; if (p < 0.08) pitch = lerp(0.32, 0, smooth(p / 0.08)); if (p > 0.4) { pitch = -smooth((p - 0.4) / 0.2) * 0.62; lift = Math.max(0, (p - 0.45) / 0.15) * 0.025; } }
      // swing: knee folds early (foot stays low and trails), then the leg reaches forward and the toes lift for the next heel strike
      else { const u = (p - 0.6) / 0.4; fs = lerp(sLand + STEP * 0.6, sLand + 2.6 * STEP, ease(u)); lift = Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.09 * (1 - 0.4 * u) + 0.025 * (1 - u); pitch = u < 0.35 ? lerp(-0.62, -0.2, u / 0.35) : lerp(-0.2, 0.32, smooth((u - 0.35) / 0.65)); }
      const sx = L.sx;
      let walkPos;
      if (S.pathAt) { const q = S.pathAt(fs); const lat = V(q.dir.z, 0, -q.dir.x); walkPos = q.p.clone().add(lat.multiplyScalar(-sx * 0.1 * sc)); walkPos.y = S.pos.y + (ANK + lift) * sc * (W > 0 ? 1 : 0); }
      const standLocal = V(sx * (0.11 + S.crouch * 0.05 + sit * 0.04 + fight * 0.09), ANK, (sx > 0 ? 0.04 : -0.06) + S.crouch * (sx > 0 ? 0.1 : -0.12) + sit * 0.42 + fight * (sx > 0 ? 0.16 : -0.14)).multiplyScalar(sc);
      const standPos = standLocal.applyQuaternion(yawQ).add(S.pos);
      const fp = walkPos && W > 0.001 ? standPos.clone().lerp(walkPos, W) : standPos;
      if (fT > 0 && sx < 0) fp.lerp(V(-0.06, ANK + 0.62 * kickU, 0.2 + 0.5 * kickU).multiplyScalar(sc).applyQuaternion(yawQ).add(S.pos), fT);
      if (VH && RW > 0) {
        let lf;
        if (VH.pedal) { const a = (S.rideS || 0) * 1.6 + (sx > 0 ? 0 : Math.PI); lf = V(sx * 0.12, 0.32 + Math.cos(a) * 0.16 + ANK, Math.sin(a) * 0.16); }
        else if (VH.peg) lf = V(sx * VH.peg[0], VH.peg[1] + ANK, VH.peg[2]);
        else lf = V(VH.board ? sx * 0.12 : 0.03 * sx, VH.stand + ANK, sx > 0 ? 0.18 : -0.2);
        fp.lerp(lf.multiplyScalar(sc).applyQuaternion(yawQ).add(S.pos), RW);
      }
      if (walkPos && W > 0.001) fp.y = S.pos.y + (ANK + lift * W) * sc;
      const hipW = new THREE.Vector3(); L.hip.getWorldPosition(hipW);
      const pole = hipW.clone().add(fwd.clone().multiplyScalar(1.0)).add(V(sx * 0.12, -0.3, 0).applyQuaternion(yawQ));
      solveTwoBone(L.th, L.sn, L1, L2, fp, pole);
      // correct for root scale: solve in scaled space -> lengths scaled
      const fq = yawQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), pitch * W));
      if (S.crouch > 0 && sx < 0) fq.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.6 * S.crouch));
      setWorldQuat(L.ft, fq);
    });
    // head look
    this.root.updateMatrixWorld(true);
    const headW = new THREE.Vector3(); this.neck.getWorldPosition(headW); headW.y += 0.17 * sc;
    const chestQ = new THREE.Quaternion(); this.chest.getWorldQuaternion(chestQ);
    const look = S.look || headW.clone().add(fwd);
    const dirL = look.clone().sub(headW).applyQuaternion(chestQ.clone().invert());
    const yawH = clamp(Math.atan2(dirL.x, dirL.z), -1.1, 1.1);
    let pitchH = clamp(-Math.atan2(dirL.y, Math.hypot(dirL.x, dirL.z)), -0.9, 0.6);
    if (pitchH > 0) pitchH *= 0.7;
    const nod = (g.nod || 0) * Math.max(0, Math.sin(t * Math.PI * 2 * 1.8)) * 0.16 + (g.groove || 0) * (Math.sin(t * Math.PI * 2 * 1.6) * 0.5 + 0.5) * 0.09 + talk * Math.sin(t * 2.3 + 1) * 0.04;
    const shake = (g.shake || 0) * Math.sin(t * Math.PI * 2 * 2.2) * 0.3;
    const tilt = Math.sin(ph) * 0.03 * W + (g.tilt || 0) * 0.18 + shrug * 0.12 - laugh * 0.0;
    this.neck.rotation.set(pitchH * 0.4 + nod * 0.4 - laugh * 0.2, yawH * 0.4 + shake * 0.4, 0);
    this.head.rotation.set(pitchH * 0.6 + nod - laugh * 0.25, yawH * 0.6 + shake * 0.6, tilt);
    this.face(t, S, look);
    // headphones
    if (this.hp) {
      this.root.updateMatrixWorld(true);
      const k = smooth(S.hpOn || 0);
      const pa = new THREE.Vector3(), qa = new THREE.Quaternion(), pb = new THREE.Vector3(), qb = new THREE.Quaternion();
      this.hpNeck.getWorldPosition(pa); this.hpNeck.getWorldQuaternion(qa); this.hpHead.getWorldPosition(pb); this.hpHead.getWorldQuaternion(qb);
      const pm = pa.clone().lerp(pb, k); pm.add(V(0, Math.sin(Math.PI * k) * 0.08 * sc, 0));
      this.hp.position.copy(pm); this.hp.quaternion.copy(qa.clone().slerp(qb, k)); this.hp.scale.setScalar(sc);
      const spread = 1 + Math.sin(Math.PI * k) * 0.12;
      this.hp.cups[0].position.x = -0.178 * spread; this.hp.cups[1].position.x = 0.178 * spread;
      this.hp.updateMatrixWorld(true);
    }
    // ponytail sway
    if (this.tail) this.tail.forEach((n, i) => { n.rotation.x = 0.25 + Math.sin(t * 3 - i * 0.6) * 0.05 * (1 + W); n.rotation.z = Math.sin(ph * 0.5 - i * 0.5) * 0.08 * W; });
    // held items
    if (this.itm) for (const k in this.itm) this.itm[k].visible = false;
    if (S.hold > 0.25 && S.item) this.itemMesh(S.item).visible = true;
    // arms
    this.arms.forEach((A, i) => {
      const sx = A.sx, side = sx > 0 ? 'L' : 'R';
      const swing = -Math.sin(ph + (sx > 0 ? Math.PI : 0) - 0.25) * 0.5 * W;
      const idle = Math.sin(t * 1.7 + i + this.id.length) * 0.03;
      const tb = talk * (sx < 0 ? 1 : 0.55);
      const beat = Math.max(0, Math.sin(t * 4.2 + i * 1.3)) * tb;
      A.up.quaternion.copy(qE(swing + idle - S.crouch * 0.7 - beat * 0.35 - sit * 0.5, 0, sx * (0.13 + 0.05 * (1 - W) + shrug * 0.15 + laugh * 0.05)));
      A.lo.quaternion.copy(qE(-(0.22 + 0.28 * W + Math.max(0, -swing) * 0.7 + Math.max(0, swing) * 0.1) - S.crouch * 0.5 - tb * 0.9 - beat * 0.5 - shrug * 1.1 - sit * 0.9, sx * shrug * 0.6, 0));
      A.hand.rotation.set(-0.15 - 0.15 * W, sx * 0.25 * W, 0);
      const fk = (wt, qu, ql) => { if (wt > 0) { A.up.quaternion.slerp(qu, wt); A.lo.quaternion.slerp(ql, wt); } };
      // waves (g.waveL / g.waveR)
      fk(g['wave' + side] || 0, qE(-1.35, 0.0, sx * 0.55), qE(-1.5, 0, 0).multiply(qE(0, Math.sin(t * Math.PI * 2 * 2.6) * 0.5, 0)));
      fk(g.cheer || 0, qE(-0.4, 0, sx * 2.5), qE(-0.5 + Math.sin(t * 9) * 0.15, 0, 0));
      // IK gestures
      let ikW = 0, target = null;
      const shW = new THREE.Vector3(); A.sh.getWorldPosition(shW);
      const HI = S.hold > 0 ? S.item : null, HW = S.hold || 0;
      const chW = () => { const c = new THREE.Vector3(); this.chest.getWorldPosition(c); return c; };
      const loc = (x, y, z) => V(x, y, z).multiplyScalar(sc).applyQuaternion(yawQ);
      if (VH && RW > 0 && VH.grip) { ikW = RW; target = V(sx * VH.grip[0], VH.grip[1], VH.grip[2]).multiplyScalar(sc).applyQuaternion(yawQ).add(S.pos); }
      else if (VH && RW > 0 && VH.board) { A.up.quaternion.slerp(qE(-0.2, 0, sx * 1.0), RW); }
      else if (fight > 0 || fH > 0) {
        const chest = chW();
        if (fB > 0.01) { ikW = Math.max(fB, fight); target = chest.add(loc(-sx * 0.05, 0.42, 0.3)); }
        else if (fP > 0.01) {
          // alternating jabs: one arm extends while the other guards the face
          const cyc = t * 9 / (2 * Math.PI), mine = (Math.floor(cyc) % 2 === 0) === (sx < 0), e = mine ? Math.max(0, Math.sin(t * 9)) : 0;
          ikW = Math.max(fP, fight); target = chest.add(loc(sx * (0.1 - 0.12 * e), 0.25 + 0.03 * e, 0.22 + 0.42 * e));
        } else if (fH > 0.01 && fight < 0.2) { ikW = fH; target = chest.add(loc(sx * 0.22, 0.05, 0.25)); }
        else { ikW = fight; target = chest.add(loc(sx * 0.1, 0.26, sx < 0 ? 0.3 : 0.2)); }
      }
      else if (HI && (sx < 0 || ['baca_buku', 'bawa_kotak', 'main_gitar', 'tepuk_tangan', 'joget', 'kamera', 'surat'].includes(HI))) {
        ikW = HW; const hd = new THREE.Vector3(); this.neck.getWorldPosition(hd); hd.y += 0.17 * sc;
        if (HI === 'telepon') target = hd.clone().add(loc(sx * 0.13, -0.02, 0.02));
        else if (HI === 'main_hp') target = chW().add(loc(-0.04, 0.1, 0.3));
        else if (HI === 'selfie') target = chW().add(loc(-0.15, 0.38, 0.48));
        else if (HI === 'minum' || HI === 'makan_es') { const m = Math.max(0, Math.sin(t * 1.6)); target = chW().add(loc(-0.08, 0.08, 0.28)).lerp(hd.clone().add(loc(0, -0.1, 0.12)), m); }
        else if (HI === 'uang') target = chW().add(loc(-0.08, 0.04, 0.4));
        else if (HI === 'surat') target = chW().add(loc(sx * 0.09, 0.1, 0.3));
        else if (HI === 'bawa_tas') target = chW().add(loc(-0.25, -0.4, 0.06));
        else if (HI === 'bawa_map') target = chW().add(loc(-0.1, -0.02, 0.2));
        else if (HI === 'sapu') target = chW().add(loc(-0.1 + Math.sin(t * 4) * 0.06, -0.12, 0.3));
        else if (HI === 'kamera') target = hd.clone().add(loc(sx * 0.06, -0.04, 0.13));
        else if (HI === 'mic') target = hd.clone().add(loc(-0.03, -0.13, 0.12));
        else if (HI === 'bawa_bunga') target = chW().add(loc(-0.06, 0.06, 0.3));
        else if (HI === 'baca_buku') target = chW().add(loc(sx * 0.11, 0.08, 0.3));
        else if (HI === 'bawa_kotak') target = chW().add(loc(sx * 0.17, -0.04, 0.3));
        else if (HI === 'bawa_payung') target = chW().add(loc(-0.14, 0.42, 0.2));
        else if (HI === 'main_gitar') target = sx < 0 ? chW().add(loc(0.02, -0.08 + Math.sin(t * 9) * 0.03, 0.27)) : chW().add(loc(0.3, 0.16, 0.22));
        else if (HI === 'tepuk_tangan') target = chW().add(loc(sx * (0.02 + Math.max(0, Math.sin(t * 9)) * 0.07), 0.08, 0.33));
        else if (HI === 'joget') { A.up.quaternion.slerp(qE(-1.2 - Math.sin(t * 6 + (sx > 0 ? 0 : 3)) * 0.8, 0, sx * 0.6), HW); A.lo.quaternion.slerp(qE(-1.1, 0, 0), HW); ikW = 0; }
        else ikW = 0;
      }
      else if ((g.headphones || 0) > 0 && this.hp) { ikW = g.headphones; const cw = new THREE.Vector3(); this.hp.cups[sx > 0 ? 1 : 0].getWorldPosition(cw); target = cw.add(V(sx * 0.035 * sc, 0, 0).applyQuaternion(this.hp.quaternion)); }
      else if ((g.straps || 0) > 0) { ikW = g.straps; const aw = new THREE.Vector3(); this.strapAnch[sx > 0 ? 0 : 1].getWorldPosition(aw); target = aw.add(V(0, -Math.max(0, Math.sin(t * 10)) * 0.04 * sc, 0)); }
      else if ((g.hips || 0) > 0) { ikW = g.hips; target = new THREE.Vector3(); this.pelvis.getWorldPosition(target); target.add(V(sx * 0.2 * sc, 0.06 * sc, 0.02 * sc).applyQuaternion(yawQ)); }
      else if ((g.crossArms || 0) > 0) { ikW = g.crossArms; target = new THREE.Vector3(); this.chest.getWorldPosition(target); target.add(V(-sx * 0.12 * sc, 0.13 * sc + (sx > 0 ? 0.02 : 0) * sc, 0.2 * sc).applyQuaternion(yawQ)); }
      else if ((g.cook || 0) > 0) { ikW = g.cook; target = new THREE.Vector3(); this.chest.getWorldPosition(target); const cs = sx < 0 ? V(Math.cos(t * 7) * 0.06, -0.02 + Math.sin(t * 14) * 0.02, 0.36 + Math.sin(t * 7) * 0.05) : V(0.13, -0.04 + Math.max(0, Math.sin(t * 5)) * 0.05, 0.3); target.add(cs.multiplyScalar(sc).applyQuaternion(yawQ)); }
      else if ((g.think || 0) > 0 && sx < 0) { ikW = g.think; target = new THREE.Vector3(); this.chin.getWorldPosition(target); target.add(V(0, -0.03 * sc, 0.02 * sc).applyQuaternion(yawQ)); }
      else if ((g['point' + side] || 0) > 0 && S.pointAt) { ikW = g['point' + side]; target = shW.clone().add(S.pointAt.clone().sub(shW).normalize().multiplyScalar(0.52 * sc)); }
      else if ((g['hand' + side] || 0) > 0 && S.handAt) { ikW = g['hand' + side]; target = S.handAt.clone(); }
      if (ikW > 0 && target) {
        const su = A.up.quaternion.clone(), sl = A.lo.quaternion.clone();
        const pole = shW.clone().add(V(sx * 0.5, -0.5, -0.4).applyQuaternion(yawQ));
        solveTwoBone(A.up, A.lo, UA, FA, target, pole);
        const iu = A.up.quaternion.clone(), il = A.lo.quaternion.clone();
        A.up.quaternion.copy(su).slerp(iu, ikW); A.lo.quaternion.copy(sl).slerp(il, ikW);
      }
    });
  }

  face(t, S, look) {
    const f = S.face || {};
    const smile = f.smile ?? 0.3, open = Math.max(f.open || 0, (S.mouth || 0) * 0.95), brow = f.brow || 0, squint = f.squint || 0, wide = f.wide || 0;
    const angry = f.angry || 0, sad = f.sad || 0;
    const lidClose = clamp(Math.max(S.blink || 0, squint * 0.5), 0, 1);
    // tears run down the cheeks while crying
    const tw = f.tears || 0;
    if (tw > 0.02 && !this.tearM) { this.tearM = [-1, 1].map(sx => mesh(new THREE.SphereGeometry(0.014, 10, 8), M('#8fd3ff', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 }), this.head, [sx * 0.058, -0.03, 0.15], [0, 0, 0], [0.8, 1.4, 0.8], false)); }
    if (this.tearM) this.tearM.forEach((m, i) => { const u = ((t * 0.9 + i * 0.5) % 1); m.visible = tw > 0.02; m.position.y = -0.02 - u * 0.09; m.material.opacity = 0.85 * tw * (1 - u * 0.6); });
    this.eyes.forEach(E => {
      E.e.scale.y = clamp(1 - lidClose * 0.92 + wide * 0.12, 0.08, 1.15);
      E.brow.position.y = 0.062 + brow * 0.012 + wide * 0.006 - angry * 0.008;
      E.brow.rotation.z = E.sx * (-0.12 * brow + 0.05) + E.sx * (0.35 * angry - 0.3 * sad);
      E.e.updateMatrixWorld(true);
      const lp = E.e.worldToLocal(look.clone()).normalize();
      E.ir.position.set(clamp(lp.x, -0.6, 0.6) * 0.012, clamp(lp.y, -0.6, 0.6) * 0.01, 0.016);
    });
    const sm = smile - sad * 0.8 - angry * 0.4;
    const lipW = (S.mouth || 0);
    this.smileM.rotation.z = sm >= 0 ? Math.PI : 0;
    this.smileM.position.y = sm >= 0 ? -0.083 + sm * 0.004 : -0.1;
    this.smileM.scale.set(0.85 + Math.abs(sm) * 0.45 - lipW * 0.15, lerp(0.15, 1.0, Math.min(1, Math.abs(sm))) * (1 - open * 0.6), 1);
    this.mouthOpen.scale.set(0.55 + Math.max(0, sm) * 0.5 + lipW * 0.1, open, 1);
    this.mouthOpen.visible = open > 0.03;
    this.blushMat.opacity = (f.blush || 0.1) * 0.45;
  }
}
