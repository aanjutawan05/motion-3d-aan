// main.js — loads a script, builds the scene, exposes renderAt(t) for the frame renderer
import { THREE, V, makeRenderer, makeEnv, makeComposer, clamp } from './core.js';
import { Character, PRESETS, mergeSpec } from './character.js';
import { buildLighting, buildCity, LIGHTING } from './world.js';
import { Director } from './director.js';
import { buildSet, SET_INFO, addSceneProps } from './sets.js';
import { addAtmosphere } from './suasana.js';
import { buildNusantara, NUSANTARA_INFO } from './nusantara.js';
import { buildExtra, EXTRA_INFO } from './tambahan.js';
import { makeStylePass, holdT } from './gaya.js';
import { addGhosts, setHairTime } from './hantu.js';

const q = new URLSearchParams(location.search);
const RW = +(q.get('w') || 1080), RH = +(q.get('h') || 1920);
const scriptUrl = q.get('script') || 'scripts/demo.json';
const S = await (await fetch(scriptUrl + '?v=' + Date.now())).json();
let lip = { lines: [] };
try { const r = await fetch((q.get('lip') || 'build/' + (S.id || 'demo') + '/lipsync.json') + '?v=' + Date.now()); if (r.ok) lip = await r.json(); } catch (e) { }
const fx = Object.assign({ bloom: true, dof: true }, S.fx || {});
if (q.get('fast')) { fx.dof = false; fx.bloom = false; }
// bloom only at night: in daylight bright sand, paving and white floors bloomed into a white haze
if ((S.world?.time || 'morning') !== 'night') fx.bloom = false;

const time = S.world?.time || 'morning';
const renderer = makeRenderer(RW, RH, { exposure: (LIGHTING[time] || LIGHTING.morning).exposure });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, RW / RH, 0.05, 700);
makeEnv(renderer, scene, fx.env ?? 0.3);
const light = buildLighting(scene, time);
const world = EXTRA_INFO[S.world?.set] ? buildExtra(scene, S.world) : NUSANTARA_INFO[S.world?.set] ? buildNusantara(scene, S.world) : SET_INFO[S.world?.set] ? buildSet(scene, S.world) : buildCity(scene, S.world || {});
const dir = new Director(S, lip);
const propsTick = addSceneProps(scene, S.world?.sceneProps, S.world?.pair || [[0, 0, 0]], S.world?.set === 'city' || S.world?.set === 'halte' ? 0.12 : 0, time);
const atm = addAtmosphere(scene, S.world, light);
const baseExp = renderer.toneMappingExposure;
const { comp, bokeh } = makeComposer(renderer, scene, camera, RW, RH, fx);
// optional video style: "gaya": "watercolor" | "pixel-rpg" | ... (see engine/gaya.js)
const stylePass = makeStylePass(RW, RH); comp.addPass(stylePass);

const groundAt = world.groundAt || ((x, z) => { if (z > world.CURB && z < world.CURB + world.ROADW) return 0.055; if (x > 2.88 && x < 11.1) return 0.04; return 0.12; });
const ghosts = addGhosts(scene, S.world?.hantu, dir, world.bounds, groundAt);
const cast = {};
for (const id of dir.ids) {
  const c = S.cast[id];
  cast[id] = new Character(scene, mergeSpec(PRESETS[c.preset || 'hero'], c.outfit || c.spec || {}), id);
}
const ctx = {
  catLook: (t) => { const near = dir.ids.map(id => dir.headPos(id, t)).sort((a, b) => a.distanceTo(world.cat?.root.position || V()) - b.distanceTo(world.cat?.root.position || V()))[0]; return near && world.cat && near.distanceTo(world.cat.root.position) < 6 ? near : null; },
  catBlink: (t) => { let w = 0; for (const e of S.timeline || []) if (e.do === 'catBlink') w = Math.max(w, Math.sin(Math.PI * clamp((t - e.t) / 0.8, 0, 1))); return w; },
  signalGreen: (t) => (S.world?.signalGreenAt != null) && t >= S.world.signalGreenAt,
};

window.renderAt = function (t0) {
  stylePass.setGaya(S.gaya || 'asli', t0, S.gerak); const t = holdT(S.gaya || 'asli', t0, S.gerak);
  const cam = dir.camera(t);
  if (cam.pos.z < world.CURB - 0.3 && !dir.shotAt(t).sh.free) cam.pos.x = clamp(cam.pos.x, -2.75, 12.5);
  const shk = atm.shake(t); if (shk) cam.pos.add(shk);
  if (world.bounds) { cam.pos.x = clamp(cam.pos.x, -world.bounds, world.bounds); cam.pos.z = clamp(cam.pos.z, -world.bounds, world.bounds); }
  camera.position.copy(cam.pos); camera.lookAt(cam.tgt); camera.fov = cam.fov; camera.updateProjectionMatrix();
  for (const id of dir.ids) {
    const st = dir.charState(id, t, cast[id]);
    const key = JSON.stringify(st.spec);
    if (key !== cast[id].specKey) cast[id].dress(st.spec);
    st.pos.y = groundAt(st.pos.x, st.pos.z);
    const pa = st.pathAt; st.pathAt = (s) => { const r = pa(s); r.p.y = groundAt(r.p.x, r.p.z); return r; };
    cast[id].pose(t, st);
  }
  world.update(t, ctx); setHairTime(t); ghosts.update(t); propsTick(t); atm.update(t); renderer.toneMappingExposure = baseExp * atm.exposure(t);
  const focusId = (dir.shotAt(t).sh.subject || dir.shotAt(t).sh.a || dir.shotAt(t).sh.to || dir.ids[0]);
  const focus = dir.pos(focusId, t).setY(1);
  light.update(focus, camera.position);
  if (bokeh) {
    const d = camera.position.distanceTo(cam.tgt);
    bokeh.uniforms.focus.value = d;
    const sh = dir.shotAt(t).sh; const close = sh.cam === 'closeup' || sh.cam === 'extreme' || sh.cam === 'ots' || sh.cam === 'medium' || sh.cam === 'feet' || sh.cam === 'feetToFace';
    bokeh.uniforms.aperture.value = (sh.dof ?? (close ? 0.006 : 0.0012)) / Math.max(0.6, d * 0.5);
    bokeh.uniforms.maxblur.value = close ? 0.008 : 0.003;
  }
  comp.render();
  return true;
};
window.META = () => ({ duration: S.duration, fps: S.fps || 30, footsteps: dir.footsteps(), lines: dir.lines.map(l => ({ who: l.who, t: l.t, dur: l.dur })) });
window.dbg = (t) => { const c = dir.camera(t); return { cam: c.pos.toArray().map(v => +v.toFixed(2)), tgt: c.tgt.toArray().map(v => +v.toFixed(2)), pos: Object.fromEntries(dir.ids.map(id => [id, dir.pos(id, t).toArray().map(v => +v.toFixed(2))])) }; };
window.READY = true;
