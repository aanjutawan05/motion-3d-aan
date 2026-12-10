#!/usr/bin/env node
// tools/naskah.mjs — turn a simple story script (scenes, places, dialogue) into one render script per scene,
// using the same rules as the 3D Cartoon Aanjutawan website: places change with the story, actions in the words are
// acted out (riding, running, fighting, phone calls...), calm cinematic cameras without cranes, events and moods.
//
//   node tools/naskah.mjs naskah/ep01.json            -> scripts/ep01-01.json, scripts/ep01-02.json, ...
//
// Input (JSON):
// { "id": "ep01", "judul": "Judul", "narasi": false, "vo": false,
//   "cast": [ { "id": "raka", "name": "Raka", "preset": "hero", "outfit": {} }, { "id": "sari", "name": "Sari", "preset": "linda" } ],
//   "scenes": [ { "judul": "Pagi", "spot": "pantaipadang", "pose": "berdiri|duduk|datang", "waktu": "morning|noon|sunset|night",
//                 "musik": "warm|upbeat|sad|tense|dreamy", "suasana": "cerah", "props": ["payung"], "naik": "",
//                 "tokoh": ["Raka", "Sari"],
//                 "lines": [ ["Raka", "happy", "", "Remnya blong!", ""], ["Sari", "surprised", "telepon", "Halo, bengkel?", "petir"] ] } ] }
// Each line: [name, emotion, gesture/action, sentence, event]; gesture and event may be "" (they are inferred from the words).
// "narasi": true makes a one-narrator script; with "vo": true the narrator is a voice-over (no lip-sync, the character acts).
// A line spoken by "Narator" is a voice-over inside any script (mixed with dialogue): ["Narator","happy","masak","Sari mulai memasak.","","","Sari"]
// (the 7th field names who acts it out). Dialogue is for films; explainers, news, tutorials and stories are narrated.
import fs from 'fs';
import path from 'path';
import * as N from '../engine/naskah.js';
import { isiArah } from '../engine/arahan.js';

const file = process.argv[2];
if (!file) { console.error('pakai: node tools/naskah.mjs naskah/<id>.json'); process.exit(1); }
const src = JSON.parse(fs.readFileSync(file, 'utf8'));
const id = src.id || path.basename(file, '.json');
// "gaya" (a video style id from engine/gaya.js) fills empty music, time and weather with that style's choices
const n = N.normalize({ judul: src.judul || id, cast: src.cast, scenes: src.gaya ? isiArah(src.scenes, src.gaya) : src.scenes, narasi: !!src.narasi, vo: !!src.vo });
const specs = Object.fromEntries(src.cast.map(c => [c.id, { preset: c.preset || 'hero', outfit: c.outfit || {} }]));
const segs = N.buildSegments(n, N.estimateTiming(n), specs);
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'scripts');
const out = [];
segs.forEach((g, i) => {
  const S = { ...g.script, id: `${id}-${String(i + 1).padStart(2, '0')}` }; if (src.gaya) S.gaya = src.gaya;
  delete S._lip;
  const p = path.join(root, S.id + '.json'); fs.writeFileSync(p, JSON.stringify(S, null, 1));
  out.push({ script: 'scripts/' + S.id + '.json', durasi: S.duration, lokasi: S.world.set, kalimat: S.timeline.filter(e => e.do === 'say').length });
});
console.log(JSON.stringify({ judul: n.judul, adegan: out.length, total_detik: +segs.reduce((a, g) => a + g.dur, 0).toFixed(1), scripts: out }, null, 1));
console.log('\nLanjut: untuk tiap script jalankan prepare.py, render.py (stills dulu), lalu mix.py; gabungkan MP4 per adegan dengan ffmpeg concat.');
