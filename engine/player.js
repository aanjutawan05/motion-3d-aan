// player.js — mount the motion-3D aan engine in a page and play a script object live
import { THREE, makeRenderer, makeEnv, makeComposer, clamp, V } from './core.js';
import { Character, PRESETS, mergeSpec } from './character.js';
import { buildLighting, buildCity, LIGHTING } from './world.js';
import { Director } from './director.js';
import { buildSet, SET_INFO, addSceneProps } from './sets.js';
import { addAtmosphere } from './suasana.js';
import { buildNusantara, NUSANTARA_INFO } from './nusantara.js';
import { buildDalam, DALAM_INFO } from './dalam.js';
import { buildExtra, EXTRA_INFO } from './tambahan.js';
import { buildAlam, ALAM_INFO, windTick } from './alam.js';
import { buildFantasi, FANTASI_INFO } from './fantasi.js';
import { buildRumah, RUMAH_INFO } from './rumah.js';
import { buildPeta, PETA_INFO, makeGradePass } from './peta.js';
import { makeAwan } from './awan.js';
import { addGhosts, setHairTime } from './hantu.js';
import { makeStylePass, holdT, realOf, celOf } from './gaya.js';
import { makeCel, CEL } from './cel.js';
import { makeReal3D, skyFor } from './pov3d.js';
import { withLook, LOOK_T } from './karakter-gaya.js';
import { makeLatar, ownLatar } from './latar.js';
import { familyOf } from './tokoh-gaya.js';
import { hiasMalam } from './malam.js';

export function createPlayer(host, S, opts = {}) {
  const RW = opts.w || 540, RH = opts.h || 960;
  const fx = Object.assign({ bloom: true, dof: false }, S.fx || {}, opts.fast ? { dof: false, bloom: false } : {});
  // bloom only at night (lamps, neon): in daylight bright sand, paving and white floors bloomed into a white haze over the whole frame
  if ((S.world?.time || 'morning') !== 'night' && !(S.world?.set === 'peta' && S.world?.peta?.a?.akhir?.bloom)) fx.bloom = false;
  const time = S.world?.time || 'morning';
  // opts.renderer lets many short-lived scenes share one WebGL context (phones allow only a handful)
  const shared = !!opts.renderer;
  const renderer = shared ? opts.renderer : makeRenderer(RW, RH, { exposure: (LIGHTING[time] || LIGHTING.morning).exposure });
  if (shared) { renderer.setSize(RW, RH); renderer.toneMappingExposure = (LIGHTING[time] || LIGHTING.morning).exposure; } else host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, RW / RH, 0.05, 700);
  makeEnv(renderer, scene, fx.env ?? 0.3);
  const light = buildLighting(scene, time);
  const awan = FANTASI_INFO[S.world?.set] ? null : makeAwan(scene, time, light.SUN);   // textured clouds for the hour (fantasy places paint their own sky)
  if (awan) scene.children.filter(o => o.isSprite && o.position.length() > 200).forEach(o => { o.visible = false; o.userData.oldCloud = true; });
  const world = DALAM_INFO[S.world?.set] ? buildDalam(scene, S.world) : PETA_INFO[S.world?.set] ? buildPeta(scene, S.world) : FANTASI_INFO[S.world?.set] ? buildFantasi(scene, S.world) : RUMAH_INFO[S.world?.set] ? buildRumah(scene, S.world) : ALAM_INFO[S.world?.set] ? buildAlam(scene, S.world) : EXTRA_INFO[S.world?.set] ? buildExtra(scene, S.world) : NUSANTARA_INFO[S.world?.set] ? buildNusantara(scene, S.world) : SET_INFO[S.world?.set] ? buildSet(scene, S.world) : buildCity(scene, S.world || {});
  const dir = new Director(S, opts.lip || S._lip || { lines: [] });
  const propsTick = addSceneProps(scene, S.world?.sceneProps, S.world?.pair || [[0, 0, 0]], S.world?.set === 'city' || S.world?.set === 'halte' ? 0.12 : 0, time);
  const worldObjs = scene.children.filter(o => !o.isLight && o.type !== 'Object3D');   // the 3D cartoon place (hidden in styles that draw their own)
  const atm = addAtmosphere(scene, S.world, light);
  if (world.exposure) renderer.toneMappingExposure *= world.exposure;
  const baseExp = renderer.toneMappingExposure;
  const { comp, bokeh } = makeComposer(renderer, scene, camera, RW, RH, fx);
  // optional video style (opts.gaya: a style id, or a function returning one) drawn after tone mapping
  const stylePass = makeStylePass(RW, RH); comp.addPass(stylePass);
  if (world.akhir) comp.addPass(makeGradePass(world.akhir));   // peta: the AI's last layer (grade, vignette, contrast)
  // Horor POV 3D: physical sky + one sun, grime on every material, GTAO, POV camera, red ripple on scares
  const real = makeReal3D({ renderer, scene, camera, comp, light, W: RW, H: RH }); let realKey = '';
  // Malam Lentera (cel): night scene with lanterns, banded light, flat colours, haze, beams and steam
  const celFx = makeCel({ scene, light, centers: () => (dir.ids || []).flatMap(id => { try { const D = S.duration || 30; return [dir.pos(id, 0), dir.pos(id, D / 2), dir.pos(id, D)]; } catch (e) { return []; } }), groundAt: (x, z) => groundAt(x, z) }); let celKey = '';
  const SCARE = ['petir', 'hantu_lewat', 'jeritan', 'gempa', 'bayangan', 'lampu_padam', 'lampu_kedip'];
  const scares = [...(S.world?.atmos?.events || []).filter(e => SCARE.includes(e.k)).map(e => e.t), ...(S.world?.hantu || []).flatMap(h => (h.ev || []).filter(e => e.aksi === 'muncul' || e.aksi === 'kejar').map(e => e.t)), ...(S.timeline || []).filter(e => e.do === 'kaget' || e.do === 'scare' || (e.do === 'emote' && /takut|kaget|teriak/.test(e.emo || e.face || ''))).map(e => e.t)].sort((a, b) => a - b);
  const rippleAge = (t) => { let a = -1; for (const s0 of scares) if (t >= s0 && t < s0 + 1.1) a = (t - s0) / 1.1; return a; };
  const modeNow = () => (typeof opts.mode === 'function' ? opts.mode() : opts.mode) || S.mode3 || '';   // video mode (POV, sinematik, ...)
  const gayaNow = () => (typeof opts.gaya === 'function' ? opts.gaya() : opts.gaya) || 'asli';
  const groundAt = world.groundAt || ((x, z) => { if (z > world.CURB && z < world.CURB + world.ROADW) return 0.055; if (x > 2.88 && x < 11.1) return 0.04; return 0.12; });
  const centersFn = () => (dir.ids || []).flatMap(id => { try { const D = S.duration || 30; return [dir.pos(id, 0), dir.pos(id, D / 2), dir.pos(id, D)]; } catch (e) { return []; } });
  const malam = hiasMalam({ scene, world, cfg: S.world, light, centers: centersFn, groundAt: (x, z) => groundAt(x, z) }); worldObjs.push(malam.root);   // night look: moon, string lights, lanterns
  const latar = makeLatar({ scene, worldObjs, setId: S.world?.set || 'city', time, centers: centersFn, groundAt: (x, z) => groundAt(x, z) }); let latarKey = '';
  const ghosts = addGhosts(scene, S.world?.hantu, dir, world.bounds, groundAt);
  const cast = {};
  for (const id of dir.ids) { const c = S.cast[id]; cast[id] = new Character(scene, mergeSpec(PRESETS[c.preset || 'hero'], c.outfit || c.spec || {}), id); }
  const ctx = {
    catLook: (t) => { const near = dir.ids.map(id => dir.headPos(id, t)).sort((a, b) => a.distanceTo(world.cat?.root.position || V()) - b.distanceTo(world.cat?.root.position || V()))[0]; return near && world.cat && near.distanceTo(world.cat.root.position) < 6 ? near : null; },
    catBlink: (t) => { let w = 0; for (const e of S.timeline || []) if (e.do === 'catBlink') w = Math.max(w, Math.sin(Math.PI * clamp((t - e.t) / 0.8, 0, 1))); return w; },
    signalGreen: (t) => (S.world?.signalGreenAt != null) && t >= S.world.signalGreenAt,
  };
  function renderAt(t0) {
    const g = gayaNow(), gm = typeof opts.gerak === 'function' ? opts.gerak() : opts.gerak, t = holdT(g, t0, gm); stylePass.setGaya(g, t0, gm);
    const rp = realOf(g), rpx = rp || (familyOf(g) === 'manusia' && !celOf(g) ? { real: 'ikut' } : null), rk = rpx ? rpx.real : '';
    if (rk !== realKey) { realKey = rk; if (rpx) real.enable(skyFor(rpx.real, time)); else real.disable(); }   // realistic styles: real sky, one sun, worn materials
    const lk = ownLatar(g) ? g : '';
    if (lk !== latarKey) { latarKey = lk; if (lk) latar.enable(lk); else latar.disable(); }   // every other style builds its own place (latar.js)
    const cp = celOf(g), ck = cp ? cp.cel : '';
    if (ck !== celKey) { celKey = ck; if (cp) celFx.enable(CEL[cp.cel]); else celFx.disable(); }
    const povOn = !!rp?.pov || modeNow() === 'pov';
    if (!povOn) real.showBody();
    stylePass.uniforms.rippleAge.value = rp?.ripple ? rippleAge(t) : -1;
    const bars = { sinematik: 0.11, shortfilm: 0.08, drama: 0.06 }[modeNow()] || 0; stylePass.uniforms.bars.value = bars; if (bars) stylePass.enabled = true;
    LOOK_T.value = t0;
    let cam = dir.camera(t);
    if (opts.camOverride) cam = opts.camOverride(t, cam) || cam;   // test hook: a fixed camera
    if (povOn) { const povId = S.pov && S.cast[S.pov] ? S.pov : dir.ids[0]; if (povId) cam = Object.assign({}, cam, real.pov(dir, cast, povId, t, dir.shotAt(t).sh, groundAt)); }
    if (!povOn && cam.pos.z < world.CURB - 0.3 && !dir.shotAt(t).sh.free) cam.pos.x = clamp(cam.pos.x, -2.75, 12.5);
    if (world.boundsXZ) { cam.pos.x = clamp(cam.pos.x, -world.boundsXZ[0], world.boundsXZ[0]); cam.pos.z = clamp(cam.pos.z, -world.boundsXZ[1], world.boundsXZ[1]); } else if (world.bounds) { cam.pos.x = clamp(cam.pos.x, -world.bounds, world.bounds); cam.pos.z = clamp(cam.pos.z, -world.bounds, world.bounds); }
    const shk = atm.shake(t); if (shk) cam.pos.add(shk);
    camera.position.copy(cam.pos); camera.lookAt(cam.tgt); camera.fov = cam.fov; camera.updateProjectionMatrix();
    latar.frame(t0, camera, S.duration || 30);
    for (const id of dir.ids) {
      const st = dir.charState(id, t, cast[id]);
      st.spec = withLook(st.spec, g);   // characters are drawn in the chosen style's own way
      const key = JSON.stringify(st.spec);
      if (key !== cast[id].specKey) cast[id].dress(st.spec);
      if (world.gear) world.gear(cast[id]);
      st.pos.y = groundAt(st.pos.x, st.pos.z);
      const pa = st.pathAt; st.pathAt = (s) => { const r = pa(s); r.p.y = groundAt(r.p.x, r.p.z); return r; };
      const wy = cast[id].family === 'wayang' && cast[id].flatRig; if (wy) cast[id].unflat();
      cast[id].pose(t, st);
      if (wy) cast[id].flatRig(camera.position, st, t);   // wayang: profile to the camera, pressed flat
      latar.seat(id, cast[id], st.sit || 0);
    }
    world.update(t, ctx); windTick(t); awan?.update(t, camera.position); setHairTime(t); ghosts.update(t); propsTick(t); malam.update(t); atm.update(t); renderer.toneMappingExposure = baseExp * atm.exposure(t) * malam.exp;
    const sh = dir.shotAt(t).sh;
    const focusId = (sh.subject || sh.a || sh.to || dir.ids[0]);
    light.update(dir.pos(focusId, t).setY(1), camera.position);
    real.frame(dir.pos(focusId, t).setY(1));
    celFx.frame(t, dir.pos(focusId, t).setY(1), camera.position);
    if (cp) renderer.toneMappingExposure = (LIGHTING.night?.exposure || baseExp) * atm.exposure(t) * 1.1;
    if (rpx) renderer.toneMappingExposure = baseExp * atm.exposure(t) * malam.exp * skyFor(rpx.real, time).exp;
    if (bokeh) {
      const d = camera.position.distanceTo(cam.tgt);
      bokeh.uniforms.focus.value = d;
      const close = ['closeup', 'extreme', 'ots', 'medium', 'feet', 'feetToFace'].includes(sh.cam);
      bokeh.uniforms.aperture.value = (sh.dof ?? (close ? 0.006 : 0.0012)) / Math.max(0.6, d * 0.5);
      bokeh.uniforms.maxblur.value = close ? 0.008 : 0.003;
    }
    comp.render();
  }
  const lines = (S.timeline || []).filter(e => e.do === 'say').map(e => ({ who: e.by || e.who, t: e.t, dur: e.dur || 2, text: e.text, words: e.words || null, vo: !!e.vo }));
  function dispose() {
    real.dispose(); celFx.dispose(); latar.dispose();
    scene.traverse(o => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { for (const k in x) x[k]?.isTexture && x[k].dispose(); x.dispose(); }); });
    comp.dispose?.(); if (!shared) { renderer.dispose(); renderer.forceContextLoss?.(); renderer.domElement.remove(); } else renderer.renderLists?.dispose();
  }
  return { renderAt, dispose, renderer, canvas: renderer.domElement, duration: S.duration || 30, lines, ghosts, camera, scene, dir, cast };
}
