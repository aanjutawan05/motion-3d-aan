// wayang-kulit.js — a proper flat wayang kulit puppet: carved, painted leather parts (canvas textures with punched
// holes) hung on the same 3D rig, so every gesture, walk and nod the director gives still plays. Each frame the
// puppet is turned to show its profile to the camera, pressed flat, and its arms are folded into the picture plane.
import { THREE, noise1 } from './core.js';

const ink = '#2a1206', gold = '#d6a12c', gold2 = '#f3cf6a', dark = '#1a0c04';
const shade = (hex, f) => { const c = new THREE.Color(hex); if (f > 0) c.lerp(new THREE.Color('#fff'), f); else c.multiplyScalar(1 + f); return '#' + c.getHexString(); };

// one carved part: draw(ctx) paints it facing LEFT (left of the canvas = the puppet's front)
function part(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.lineJoin = x.lineCap = 'round'; draw(x, w, h);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = document.createElement('canvas'); m.width = w; m.height = h; const y = m.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff'; y.fillRect(0, 0, w, h);
  const mask = new THREE.CanvasTexture(m);
  return { map, mask };
}
// punch rows of small holes (tatahan) inside the current path
function punch(x, path, step = 9, r = 2.2, rows) {
  x.save(); path(); x.clip(); x.globalCompositeOperation = 'destination-out';
  const W = x.canvas.width, H = x.canvas.height;
  for (let j = 0, yy = step / 2; yy < H; yy += step * 0.85, j++) {
    if (rows && !rows(yy)) continue;
    for (let xx = (j % 2) * step / 2; xx < W; xx += step) { x.beginPath(); x.ellipse(xx, yy, r * 1.3, r * 0.8, 0.6, 0, 7); x.fill(); }
  }
  x.restore();
}
const stroke = (x, w = 3, c = ink) => { x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
const fill = (x, c) => { x.fillStyle = c; x.fill(); };
// gold band with a dotted edge
function band(x, path, w) { x.save(); path(); fill(x, gold); stroke(x, 2.5); x.restore(); }
// parang: diagonal batik bands
function parang(x, W, H, base, line) {
  x.fillStyle = base; x.fillRect(0, 0, W, H); x.strokeStyle = line; x.lineWidth = 6;
  for (let i = -H; i < W + H; i += 26) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H * 0.8, H); x.stroke(); }
  x.fillStyle = shade(line, 0.2); for (let i = -H; i < W + H; i += 26) for (let j = 0; j < H; j += 22) { x.beginPath(); x.arc(i + j * 0.8 + 10, j, 3.2, 0, 7); x.fill(); }
}

// ---------- the parts ----------
function headTex(I) {
  const skin = I.face, hair = '#120a06';
  return part(256, 320, (x) => {
    // gelung: the hair knot behind, with a curled tail (supit urang)
    x.beginPath(); x.ellipse(176, 150, 50, 58, 0, 0, 7); fill(x, hair); stroke(x, 3);
    x.beginPath(); x.moveTo(196, 110); x.bezierCurveTo(250, 80, 252, 20, 214, 22); x.bezierCurveTo(236, 44, 226, 80, 190, 96); x.closePath(); fill(x, hair); stroke(x, 3);
    if (I.fem) { x.beginPath(); x.ellipse(206, 196, 30, 42, 0.3, 0, 7); fill(x, hair); stroke(x, 3); }
    // face in profile: long fine nose, small chin (alusan)
    const facePath = () => { x.beginPath(); x.moveTo(104, 104); x.quadraticCurveTo(92, 130, 88, 150); x.quadraticCurveTo(60, 168, 30, 186); x.quadraticCurveTo(58, 190, 78, 190); x.quadraticCurveTo(74, 198, 80, 204); x.quadraticCurveTo(76, 214, 90, 220); x.quadraticCurveTo(112, 236, 134, 238); x.lineTo(140, 318); x.lineTo(186, 318); x.quadraticCurveTo(178, 250, 190, 200); x.quadraticCurveTo(200, 140, 150, 104); x.closePath(); };
    facePath(); fill(x, skin); stroke(x, 3.5);
    // eye: the narrow rice-grain eye (gabahan)
    x.beginPath(); x.moveTo(92, 160); x.quadraticCurveTo(108, 150, 126, 158); x.quadraticCurveTo(108, 164, 92, 160); fill(x, '#fbf2dc'); stroke(x, 2);
    x.beginPath(); x.arc(106, 158, 3.4, 0, 7); fill(x, dark);
    x.beginPath(); x.moveTo(88, 146); x.quadraticCurveTo(108, 136, 132, 146); stroke(x, 3);   // brow
    x.beginPath(); x.moveTo(80, 197); x.quadraticCurveTo(88, 199, 94, 196); stroke(x, 2, '#7a1c0c');   // lips
    x.beginPath(); x.moveTo(98, 186); x.quadraticCurveTo(102, 210, 116, 222); stroke(x, 1.6, shade(skin, -0.35));   // cheek line
    // jamang + makutha: the carved gold crown
    const crown = () => { x.beginPath(); x.moveTo(98, 116); x.lineTo(104, 74); x.quadraticCurveTo(120, 30, 150, 12); x.quadraticCurveTo(172, 34, 186, 64); x.quadraticCurveTo(202, 92, 196, 122); x.quadraticCurveTo(150, 104, 98, 116); x.closePath(); };
    if (!I.fem) { crown(); fill(x, gold); stroke(x, 3); punch(x, crown, 10, 2.4, (yy) => yy > 30 && yy < 108); x.beginPath(); x.moveTo(104, 96); x.quadraticCurveTo(150, 82, 192, 100); stroke(x, 2.5); x.beginPath(); x.arc(150, 34, 7, 0, 7); fill(x, '#b2241a'); stroke(x, 2); }
    else { x.beginPath(); x.moveTo(100, 112); x.quadraticCurveTo(150, 92, 196, 116); x.lineTo(194, 126); x.quadraticCurveTo(150, 104, 102, 122); x.closePath(); fill(x, gold); stroke(x, 2.5); }
    // sumping: the leaf ear ornament
    const sump = () => { x.beginPath(); x.moveTo(160, 176); x.quadraticCurveTo(206, 150, 226, 186); x.quadraticCurveTo(200, 196, 214, 234); x.quadraticCurveTo(170, 216, 160, 176); x.closePath(); };
    sump(); fill(x, gold); stroke(x, 2.5); punch(x, sump, 9, 2, null);
    x.beginPath(); x.arc(160, 186, 8, 0, 7); fill(x, gold2); stroke(x, 2);
  });
}
function torsoTex(I) {
  const skin = I.body;
  return part(256, 320, (x) => {
    const body = () => { x.beginPath(); x.moveTo(110, 6); x.quadraticCurveTo(80, 40, 74, 92); x.quadraticCurveTo(66, 150, 96, 210); x.quadraticCurveTo(106, 260, 98, 318); x.lineTo(184, 318); x.quadraticCurveTo(176, 250, 186, 190); x.quadraticCurveTo(200, 110, 170, 6); x.closePath(); };
    body(); fill(x, skin); stroke(x, 3.5);
    x.beginPath(); x.moveTo(84, 120); x.quadraticCurveTo(104, 136, 128, 126); stroke(x, 1.8, shade(skin, -0.35));   // chest line
    if (I.fem) { x.save(); body(); x.clip(); x.fillStyle = I.top; x.fillRect(0, 112, 256, 120); x.strokeStyle = gold; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 116); x.lineTo(256, 116); x.moveTo(0, 228); x.lineTo(256, 228); x.stroke(); x.restore(); body(); stroke(x, 3.5); }
    else { x.save(); body(); x.clip(); x.strokeStyle = I.top; x.lineWidth = 26; x.beginPath(); x.moveTo(170, 20); x.lineTo(80, 230); x.stroke(); x.strokeStyle = gold; x.lineWidth = 3; x.beginPath(); x.moveTo(181, 22); x.lineTo(91, 232); x.moveTo(159, 18); x.lineTo(69, 228); x.stroke(); x.restore(); }
    // kalung ulur: the crescent necklace, carved
    const neck = () => { x.beginPath(); x.moveTo(92, 34); x.quadraticCurveTo(120, 110, 178, 40); x.quadraticCurveTo(166, 70, 140, 82); x.quadraticCurveTo(104, 84, 92, 34); x.closePath(); };
    neck(); fill(x, gold); stroke(x, 2.5); punch(x, neck, 8, 1.8, null);
    x.beginPath(); x.arc(122, 86, 7, 0, 7); fill(x, '#b2241a'); stroke(x, 2);
    // sabuk: the belt at the waist
    x.save(); body(); x.clip(); x.fillStyle = gold; x.fillRect(0, 268, 256, 26); x.restore(); body(); stroke(x, 3.5);
    x.beginPath(); x.moveTo(90, 268); x.lineTo(190, 268); x.moveTo(90, 294); x.lineTo(190, 294); stroke(x, 2.5);
  });
}
function kainTex(I) {
  return part(320, 384, (x) => {
    // the wrapped kain flares back into a long pointed tail (the court dodot), with a hanging front panel (uncal)
    const kain = () => { x.beginPath(); x.moveTo(112, 4); x.lineTo(196, 4); x.quadraticCurveTo(226, 120, 300, 300); x.quadraticCurveTo(306, 330, 286, 340); x.quadraticCurveTo(210, 300, 170, 330); x.lineTo(176, 382); x.lineTo(118, 382); x.quadraticCurveTo(96, 300, 82, 230); x.quadraticCurveTo(92, 100, 112, 4); x.closePath(); };
    x.save(); kain(); x.clip(); parang(x, 320, 384, I.bot, shade(I.bot, 0.45)); x.restore();
    kain(); stroke(x, 4);
    // gold border of the tail with punched holes
    const edge = () => { x.beginPath(); x.moveTo(206, 40); x.quadraticCurveTo(234, 150, 300, 300); x.quadraticCurveTo(306, 330, 286, 340); x.quadraticCurveTo(250, 316, 226, 318); x.quadraticCurveTo(250, 290, 264, 290); x.quadraticCurveTo(214, 160, 198, 40); x.closePath(); };
    edge(); fill(x, gold); stroke(x, 2.5); punch(x, edge, 8, 1.8, null);
    // uncal: the front hanging ornament
    const unc = () => { x.beginPath(); x.moveTo(100, 20); x.quadraticCurveTo(70, 120, 80, 200); x.quadraticCurveTo(96, 240, 112, 200); x.quadraticCurveTo(122, 120, 128, 20); x.closePath(); };
    unc(); fill(x, I.top); stroke(x, 3); x.beginPath(); x.moveTo(94, 40); x.quadraticCurveTo(84, 120, 92, 190); stroke(x, 3, gold);
    x.beginPath(); x.moveTo(110, 40); x.quadraticCurveTo(104, 120, 104, 196); stroke(x, 3, gold);
    x.beginPath(); x.arc(96, 214, 10, 0, 7); fill(x, gold); stroke(x, 2);
    // gold hem
    x.beginPath(); x.moveTo(118, 368); x.lineTo(176, 368); stroke(x, 8, gold);
  });
}
// a slender limb piece with a carved gold cuff at the top
function limbTex(skin, cuff, len, fem) {
  return part(48, 256, (x, W, H) => {
    x.beginPath(); x.moveTo(10, 4); x.quadraticCurveTo(4, H / 2, 14, H - 4); x.lineTo(34, H - 4); x.quadraticCurveTo(42, H / 2, 38, 4); x.closePath(); fill(x, skin); stroke(x, 3);
    if (cuff) { const c = () => { x.beginPath(); x.moveTo(4, cuff[0]); x.lineTo(44, cuff[0] - 8); x.lineTo(44, cuff[1]); x.lineTo(4, cuff[1] + 6); x.closePath(); }; c(); fill(x, gold); stroke(x, 2); punch(x, c, 7, 1.6, null); }
  });
}
function handTex(skin) {
  return part(96, 128, (x) => {
    // long fingers curling forward (the puppet's front is to the left)
    x.beginPath(); x.moveTo(40, 4); x.lineTo(62, 4); x.quadraticCurveTo(66, 40, 54, 64); x.quadraticCurveTo(40, 96, 14, 118); x.quadraticCurveTo(8, 112, 20, 100); x.quadraticCurveTo(30, 80, 34, 60); x.quadraticCurveTo(30, 30, 40, 4); x.closePath(); fill(x, skin); stroke(x, 3);
    x.beginPath(); x.moveTo(52, 70); x.quadraticCurveTo(64, 92, 48, 108); stroke(x, 2.5);   // thumb
    x.beginPath(); x.moveTo(36, 12); x.lineTo(64, 10); stroke(x, 6, gold);   // gelang
  });
}
function footTex(skin) {
  return part(128, 48, (x) => {
    x.beginPath(); x.moveTo(84, 4); x.lineTo(110, 4); x.quadraticCurveTo(118, 30, 108, 42); x.lineTo(10, 42); x.quadraticCurveTo(0, 36, 14, 30); x.quadraticCurveTo(60, 26, 84, 4); x.closePath(); fill(x, skin); stroke(x, 3);
    x.beginPath(); x.moveTo(82, 10); x.lineTo(112, 10); stroke(x, 6, gold);   // binggel: anklet
  });
}

// a carved part as a plane in the rig's side (YZ) plane; (cx, cy) is the joint's spot on the canvas in 0..1
function plane(k, tex, parent, w, h, cx, cy, x = 0) {
  const mat = new THREE.MeshStandardMaterial({ map: tex.map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.62, metalness: 0.05 });
  mat.userData = { mask: tex.mask };
  const g = new THREE.PlaneGeometry(w, h); g.translate((0.5 - cx) * w, (cy - 0.5) * h, 0);
  const m = k.A(g, mat, parent, [x, 0, 0], [0, Math.PI / 2, 0]); m.userData.keepMat = true; m.castShadow = true; return m;   // the blencong throws the carving onto the kelir
}

export function buildWayang(ch, k, I, face) {
  const fc = { fem: I.fem, face: I.fem ? '#e9c27c' : shade(I.cSkin, 0.15), body: shade(I.cSkin, 0.1), top: I.cTop, bot: shade(I.cBot, 0.05) };
  fc.face = fc.body = I.fem ? '#e4b874' : shade(I.cSkin, 0.12);
  ch.mats.skin = k.C(fc.body);
  const h = ch.head; h.position.y = 0.17;
  plane(k, headTex(fc), h, 0.34, 0.425, 150 / 256, 300 / 320, 0.004).position.y = -0.15;
  face(ch, k, { ex: 0.03, ey: 0.02, ez: 0.07, es: 0.01 });   // fixed carved face: the rig's eye/mouth groups stay, empty
  ch.torso = plane(k, torsoTex(fc), ch.chest, 0.36, 0.4, 0.55, 0.92, 0.002); ch.torso.position.y = 0; ch.torsoBase = [1, 1, 1];
  plane(k, kainTex(fc), ch.pelvis, 0.6, 0.72, 0.47, 0.02, 0.003).position.y = 0.06;
  const rod = k.C('#3a2410');
  k.A(new THREE.CylinderGeometry(0.008, 0.006, 1.6, 6), rod, ch.pelvis, [0, -0.35, 0.01]);   // gapit: the central horn rod
  ch.arms.forEach(a => {
    a.sh.position.x = a.sx * 0.03; a.sh.position.y = 0.3;
    plane(k, limbTex(fc.body, [22, 52]), a.up, 0.06, 0.32, 0.5, 0.05, 0);
    plane(k, limbTex(fc.body, [206, 232]), a.lo, 0.055, 0.3, 0.5, 0.04, 0);
    plane(k, handTex(fc.body), a.hand, 0.1, 0.13, 0.53, 0.05, 0);
    k.A(new THREE.CylinderGeometry(0.004, 0.004, 0.6, 5), rod, a.hand, [0, -0.33, 0]);   // tuding: the hand rods
  });
  ch.legs.forEach(l => {
    l.hip.position.x = l.sx * 0.02;
    plane(k, limbTex(fc.body, null), l.th, 0.07, 0.48, 0.5, 0.04, 0);
    plane(k, limbTex(fc.body, null), l.sn, 0.06, 0.48, 0.5, 0.04, 0);
    plane(k, footTex(fc.body), l.ft, 0.2, 0.075, 0.8, 0.1, 0).position.z = 0;
  });
  // every frame: show the profile to the camera, press flat, fold the arms into the picture plane
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), v = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), wp = new THREE.Vector3();
  let side = 0; const rest = new THREE.Quaternion();
  ch.flatRig = (camPos, S = {}, t = 0) => {
    const r = ch.root, yaw = r.rotation.y; r.getWorldPosition(wp);
    const a = Math.atan2(camPos.x - wp.x, camPos.z - wp.z);
    const d = (u) => Math.abs(Math.atan2(Math.sin(u - yaw), Math.cos(u - yaw)));
    const want = d(a + Math.PI / 2) <= d(a - Math.PI / 2) ? 1 : -1;
    if (!side || (want !== side && Math.abs(d(a + Math.PI / 2) - d(a - Math.PI / 2)) > 0.35)) side = want;
    r.rotation.y = a + side * Math.PI / 2;
    const s = r.scale.y; r.scale.set(s * 0.05, s, s);
    ch.head.rotation.y = 0; ch.chest.rotation.y = 0; ch.pelvis.rotation.y = 0;
    for (const A of ch.arms) {
      // where each bone points (in shoulder space), then the same reach turned into the side plane
      const fold = (q) => { v.copy(DOWN).applyQuaternion(q); const sd = Math.hypot(v.x, v.z) * (v.z < -0.08 ? -1 : 1); v.set(0, v.y, sd).normalize(); return new THREE.Quaternion().setFromUnitVectors(DOWN, v); };
      const qUp = A.up.quaternion.clone(), qLo = qUp.clone().multiply(A.lo.quaternion);
      const nUp = fold(qUp), nLo = fold(qLo);
      A.up.quaternion.copy(nUp); A.lo.quaternion.copy(qa.copy(nUp).invert().multiply(nLo));
    }
    // held up by the dalang: a puppet does not step, it glides on its rod with a little hop, leans into the walk,
    // trembles on stressed words and drifts while it waits
    const W = (S.w || 0) * (1 - (S.ride || 0)), sit = S.sit || 0, em = S.emph || 0, sd = ch.id ? ch.id.length * 1.7 : 1;
    for (const l of ch.legs) { l.th.quaternion.slerp(rest, W * 0.85); l.sn.quaternion.slerp(rest, W * 0.85); }
    const ph = (S.s || 0) * 2.4;
    r.position.y += (Math.abs(Math.sin(ph)) * 0.07 * W + noise1(t * 0.45, sd) * 0.012 * (1 - W) + em * 0.018 * Math.abs(Math.sin(t * 11))) * s * (1 - sit);
    ch.pelvis.rotation.x += 0.1 * W + Math.sin(ph * 2) * 0.03 * W + noise1(t * 0.35, sd + 2) * 0.03 * (1 - W) + em * Math.sin(t * 9.5) * 0.04;
    ch.head.rotation.x += em * 0.06 * Math.sin(t * 7.3 + 1);
  };
  ch.unflat = () => { const s = ch.root.scale.y; ch.root.scale.set(s, s, s); };
  return { head: 1, eye: 1, h: 1.08 };
}
