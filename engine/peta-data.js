// peta-data.js — a real place from the map, turned into a cartoon set (no three.js here)
// The customer picks a spot on the map (Google Maps or OpenStreetMap search). peta.php fetches the OpenStreetMap
// features around it (roads, buildings, parks, water, trees, shops), kompres() turns them into small local data in
// metres, and the AI writes an "arahan" in eight layers: model, warna dasar, tekstur, shading, cahaya, kabut,
// suasana and sentuhan akhir. buildPeta (peta.js) builds the street from both.
export const PETA_LOKASI = {
  peta: { label: 'Lokasi nyata dari peta', set: 'peta', sit: false, isi: 'jalan dan bangunan sungguhan dari peta yang dipilih pelanggan: jalan raya dengan marka, trotoar, gedung dan rumah sesuai bentuk dan tingginya, taman, sungai, pohon, lampu jalan, toko dan warung di sekitarnya' },
};
export const PETA_R = { min: 80, def: 150, max: 260 };

// ---------- OpenStreetMap -> local metres ----------
const ROADW = { motorway: 14, trunk: 12, primary: 11, secondary: 9, tertiary: 8, residential: 6, unclassified: 5.5, living_street: 5, service: 4, pedestrian: 5, footway: 2, path: 1.6, cycleway: 2, steps: 2, track: 3 };
const LEVELS = { house: 1.6, detached: 2, residential: 2, apartments: 6, commercial: 3, retail: 2, office: 5, hotel: 6, school: 2, university: 3, hospital: 4, mosque: 2, church: 2, temple: 2, industrial: 1.5, warehouse: 1.2, garage: 1, shed: 1, roof: 1, kiosk: 1, yes: 2 };
export const KIND_BANGUNAN = (t) => {
  const b = t.building || 'yes', a = t.amenity || '', s = t.shop || '';
  if (a === 'place_of_worship') return t.religion === 'muslim' ? 'masjid' : t.religion === 'christian' ? 'gereja' : 'ibadah';
  if (['mosque'].includes(b)) return 'masjid';
  if (['church', 'cathedral', 'chapel'].includes(b)) return 'gereja';
  if (s || ['retail', 'commercial', 'kiosk'].includes(b) || ['cafe', 'restaurant', 'fast_food', 'bank', 'pharmacy'].includes(a)) return 'toko';
  if (['office', 'government'].includes(b) || a === 'townhall') return 'kantor';
  if (['school', 'university', 'college', 'kindergarten'].includes(b) || ['school', 'university', 'college'].includes(a)) return 'sekolah';
  if (['hospital', 'clinic'].includes(b) || ['hospital', 'clinic'].includes(a)) return 'klinik';
  if (['hotel'].includes(b) || t.tourism === 'hotel') return 'hotel';
  if (['apartments', 'dormitory'].includes(b)) return 'apartemen';
  if (['industrial', 'warehouse', 'garage', 'garages', 'shed', 'roof', 'carport'].includes(b)) return 'gudang';
  if (t['tower:type'] || b === 'tower' || a === 'clock') return 'menara';
  return 'rumah';
};

export function kompres(osm, lat, lon, R = PETA_R.def) {
  const k = 111320, kx = k * Math.cos(lat * Math.PI / 180);
  const P = (g) => [+(((g.lon - lon) * kx).toFixed(2)), +((-(g.lat - lat) * k).toFixed(2))];   // x east, z south (three.js: -z is north)
  const out = { lat, lon, R, roads: [], bld: [], area: [], river: [], trees: [], poi: [] };
  const els = osm?.elements || [];
  for (const e of els) {
    const t = e.tags || {};
    if (e.type === 'node') {
      if (e.lat == null) continue; const p = P(e);
      if (Math.hypot(p[0], p[1]) > R * 1.2) continue;
      if (t.natural === 'tree') out.trees.push(p);
      else if (t.amenity || t.shop || t.highway === 'street_lamp' || t.tourism || t.leisure) out.poi.push({ k: t.amenity || t.shop || (t.highway === 'street_lamp' ? 'lampu' : t.tourism || t.leisure), x: p[0], z: p[1], n: (t.name || '').slice(0, 40) });
      continue;
    }
    if (e.type !== 'way' || !e.geometry?.length) continue;
    const pts = e.geometry.map(P);
    if (!pts.some(p => Math.hypot(p[0], p[1]) < R * 1.3)) continue;
    if (t.highway && ROADW[t.highway] != null && t.area !== 'yes') {
      const lanes = +t.lanes || 0, wt = parseFloat(t.width) || 0;
      out.roads.push({ k: t.highway, w: +(wt || (lanes ? lanes * 3.2 + 1 : ROADW[t.highway])).toFixed(1), p: pts, n: (t.name || '').slice(0, 40), one: t.oneway === 'yes', s: t.surface || '' });
    } else if (t.building || t['building:part']) {
      const lv = parseFloat(t['building:levels']), h = parseFloat(t.height);
      const kind = KIND_BANGUNAN(t);
      out.bld.push({ p: pts.slice(0, -1), lv: lv || (h ? h / 3.2 : LEVELS[t.building] || 2), h: h || 0, k: kind, c: t['building:colour'] || t.colour || '', m: t['building:material'] || '', r: t['roof:shape'] || '', rc: t['roof:colour'] || '', n: (t.name || '').slice(0, 40) });
    } else if (t.waterway && !t.area) {
      out.river.push({ k: t.waterway, w: t.waterway === 'river' ? 14 : t.waterway === 'canal' ? 8 : 3, p: pts });
    } else {
      const a = t.leisure === 'park' || t.leisure === 'garden' ? 'taman' : t.landuse === 'grass' || t.landuse === 'meadow' || t.leisure === 'pitch' || t.landuse === 'recreation_ground' ? 'rumput'
        : t.natural === 'water' || t.landuse === 'reservoir' || t.water ? 'air' : t.landuse === 'forest' || t.natural === 'wood' ? 'hutan'
          : t.amenity === 'parking' ? 'parkir' : t.highway === 'pedestrian' || t.place === 'square' || t.landuse === 'plaza' ? 'plaza'
            : t.landuse === 'farmland' || t.landuse === 'paddy' ? 'sawah' : t.natural === 'sand' || t.natural === 'beach' ? 'pasir' : '';
      if (a) out.area.push({ k: a, p: pts.slice(0, -1), n: (t.name || '').slice(0, 40) });
    }
  }
  return out;
}

// ---------- where the actors stand: on a pavement beside the nearest proper road, road in front, buildings behind ----------
export function tataLetak(d) {
  const good = (r) => !['footway', 'path', 'steps', 'cycleway', 'track', 'service'].includes(r.k);
  const C = d.bld.map(b => cen(b.p));
  // candidates every 4 m along the proper roads within ~45 m of the picked point, both pavements
  let best = null;
  for (const r of d.roads) {
    if (!good(r) && d.roads.some(good)) continue;
    for (let i = 0; i + 1 < r.p.length; i++) {
      const [ax, az] = r.p[i], [bx, bz] = r.p[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, ang = Math.atan2(dz, dx), nx = -dz / L, nz = dx / L;
      for (let s = 0; s <= L; s += 4) {
        const px = ax + dx * s / L, pz = az + dz * s / L, dist = Math.hypot(px, pz); if (dist > 45) continue;
        for (const side of [1, -1]) {
          // walls right behind this pavement: sample points 3-14 m back, 0 and +-4 m sideways, inside a footprint?
          let wall = 0; for (const back of [3, 6, 10, 14]) for (const al of [0, -4, 4]) { const qx = px + nx * side * (r.w / 2 + back) + dx / L * al, qz = pz + nz * side * (r.w / 2 + back) + dz / L * al; if (d.bld.some((b, bi) => Math.abs(C[bi][0] - qx) < 40 && Math.abs(C[bi][1] - qz) < 40 && dalam(qx, qz, b.p))) wall += al === 0 ? (back <= 6 ? 1.6 : 1) : 0.6; }
          const score = Math.min(wall, 7) * 3 - dist * 0.3 + (good(r) ? 4 : 0) + Math.min(r.w, 10) * 0.3;
          if (!best || score > best.score) best = { score, px, pz, ang, side, nx, nz, w: r.w, r };
        }
      }
    }
  }
  if (!best) return { x: 0, z: 0, ang: 0, side: 1, w: 0 };
  const off = best.w / 2 + 1.4;
  return { x: best.px + best.nx * best.side * off, z: best.pz + best.nz * best.side * off, ang: best.ang, side: best.side, w: best.w, name: best.r.n };
}
export function dalam(x, z, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
export const cen = (p) => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; };

// ---------- the eight layers ----------
export const ARAHAN_KOSONG = {
  model: { detail: 'sedang', props: ['lampu_jalan', 'pohon', 'mobil_parkir', 'motor', 'pejalan'] },
  warna: { dinding: ['#f2ece0', '#e8d8c0', '#d8e4ea', '#f0d8c8', '#e6e2d8'], atap: ['#b8583a', '#8a5a44', '#6a6a70'], jalan: '#55565c', trotoar: '#c8c2b8', rumput: '#7cb862', aksen: '#2a7682' },
  tekstur: { dinding: 'plester', jalan: 'aspal', trotoar: 'paving', kotor: 0.25 },
  shading: { gaya: 'lembut', kilap: 0.3 },
  cahaya: { waktu: 'afternoon', lampuJalan: false, jendelaMenyala: false },
  kabut: { kepadatan: 0.1, warna: '' },
  suasana: { cuaca: 'cerah', keramaian: 0.4, angin: 0.3 },
  akhir: { grading: 'hangat', vignette: 0.25, bloom: false, kontras: 1.05 },
};
const pick = (v, list, d) => (list.includes(v) ? v : d);
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(String(v || '').trim()) ? String(v).trim() : d);
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : d; };
export const WAKTU = ['morning', 'noon', 'afternoon', 'sunset', 'night'];
export const CUACA = ['cerah', 'mendung', 'gerimis', 'hujan', 'kabut', 'romantis', 'seram'];
export const PROPS_PETA = ['lampu_jalan', 'pohon', 'mobil_parkir', 'motor', 'pejalan', 'pedagang', 'bangku', 'pot_bunga', 'tiang_listrik', 'papan_nama', 'payung', 'sepeda', 'kucing', 'bendera'];
// AI answers are checked and filled from the defaults, so a half answer still builds
export function normArahan(a, waktuCerita) {
  const D = ARAHAN_KOSONG, o = a && typeof a === 'object' ? a : {};
  const m = o.model || {}, w = o.warna || {}, tx = o.tekstur || {}, sh = o.shading || {}, c = o.cahaya || {}, k = o.kabut || {}, s = o.suasana || {}, ak = o.akhir || {};
  const dinding = (Array.isArray(w.dinding) ? w.dinding : []).map(x => hex(x, '')).filter(Boolean).slice(0, 8);
  const atap = (Array.isArray(w.atap) ? w.atap : []).map(x => hex(x, '')).filter(Boolean).slice(0, 6);
  const waktu = pick(c.waktu, WAKTU, waktuCerita && WAKTU.includes(waktuCerita) ? waktuCerita : D.cahaya.waktu);
  return {
    model: { detail: pick(m.detail, ['rendah', 'sedang', 'tinggi'], D.model.detail), props: (Array.isArray(m.props) ? m.props : D.model.props).filter(x => PROPS_PETA.includes(x)).slice(0, 10) },
    warna: { dinding: dinding.length ? dinding : D.warna.dinding, atap: atap.length ? atap : D.warna.atap, jalan: hex(w.jalan, D.warna.jalan), trotoar: hex(w.trotoar, D.warna.trotoar), rumput: hex(w.rumput, D.warna.rumput), aksen: hex(w.aksen, D.warna.aksen) },
    tekstur: { dinding: pick(tx.dinding, ['plester', 'bata', 'batu', 'kayu', 'kaca', 'campur'], 'campur'), jalan: pick(tx.jalan, ['aspal', 'paving', 'beton', 'tanah', 'batu'], D.tekstur.jalan), trotoar: pick(tx.trotoar, ['paving', 'beton', 'ubin', 'batu'], D.tekstur.trotoar), kotor: num(tx.kotor, 0, 1, D.tekstur.kotor) },
    shading: { gaya: pick(sh.gaya, ['kartun', 'lembut', 'realistis'], D.shading.gaya), kilap: num(sh.kilap, 0, 1, D.shading.kilap) },
    cahaya: { waktu, lampuJalan: c.lampuJalan == null ? ['sunset', 'night'].includes(waktu) : !!c.lampuJalan, jendelaMenyala: c.jendelaMenyala == null ? ['sunset', 'night'].includes(waktu) : !!c.jendelaMenyala },
    kabut: { kepadatan: num(k.kepadatan, 0, 1, D.kabut.kepadatan), warna: hex(k.warna, '') },
    suasana: { cuaca: pick(s.cuaca, CUACA, 'cerah'), keramaian: num(s.keramaian, 0, 1, D.suasana.keramaian), angin: num(s.angin, 0, 1, D.suasana.angin) },
    akhir: { grading: pick(ak.grading, ['hangat', 'dingin', 'netral', 'pastel', 'sinematik'], D.akhir.grading), vignette: num(ak.vignette, 0, 1, D.akhir.vignette), bloom: !!ak.bloom, kontras: num(ak.kontras, 0.8, 1.3, D.akhir.kontras) },
  };
}
// no AI: read the mood out of the story itself
export function arahanDariCerita(text, d) {
  const t = String(text || '').toLowerCase(), o = JSON.parse(JSON.stringify(ARAHAN_KOSONG));
  o.cahaya.waktu = /malam|tengah malam|larut/.test(t) ? 'night' : /senja|sunset|magrib|petang/.test(t) ? 'sunset' : /pagi|subuh|sarapan/.test(t) ? 'morning' : /siang|terik/.test(t) ? 'noon' : 'afternoon';
  o.suasana.cuaca = /hujan deras|kehujanan|hujan/.test(t) ? 'hujan' : /gerimis/.test(t) ? 'gerimis' : /kabut|berkabut/.test(t) ? 'kabut' : /mendung/.test(t) ? 'mendung' : /horor|hantu|seram|angker/.test(t) ? 'seram' : /romantis|kencan|cinta/.test(t) ? 'romantis' : 'cerah';
  o.suasana.keramaian = /sepi|sunyi|lengang/.test(t) ? 0.08 : /ramai|macet|pasar|keramaian/.test(t) ? 0.85 : 0.4;
  if (['hujan', 'gerimis', 'kabut', 'mendung'].includes(o.suasana.cuaca)) { o.akhir.grading = 'dingin'; o.kabut.kepadatan = o.suasana.cuaca === 'kabut' ? 0.8 : 0.45; }
  if (o.suasana.cuaca === 'seram') { o.akhir.grading = 'sinematik'; o.kabut.kepadatan = 0.7; o.akhir.vignette = 0.6; o.suasana.keramaian = 0.05; }
  if (o.suasana.cuaca === 'romantis') { o.akhir.grading = 'pastel'; o.akhir.bloom = true; }
  if (/(pedagang|jualan|kaki lima|gerobak)/.test(t)) o.model.props.push('pedagang');
  if (d && d.trees.length + d.area.filter(a => a.k === 'taman').length > 6) o.model.props.push('bangku', 'pot_bunga');
  return normArahan(o, o.cahaya.waktu);
}
// the request to the AI: the place's facts and the story -> the eight layers as JSON
export function promptArahan(d, cerita, nama) {
  const n = (k) => d.bld.filter(b => b.k === k).length;
  const fakta = [`Nama tempat: ${nama || '(tanpa nama)'}`, `Jalan terdekat: ${[...new Set(d.roads.map(r => r.n).filter(Boolean))].slice(0, 5).join(', ') || '-'}`,
    `Bangunan: ${d.bld.length} (rumah ${n('rumah')}, toko ${n('toko')}, kantor ${n('kantor')}, ibadah ${n('masjid') + n('gereja') + n('ibadah')}, sekolah ${n('sekolah')}), rata-rata ${(d.bld.reduce((s, b) => s + b.lv, 0) / Math.max(1, d.bld.length)).toFixed(1)} lantai`,
    `Taman/rumput: ${d.area.filter(a => ['taman', 'rumput'].includes(a.k)).length}, air/sungai: ${d.area.filter(a => a.k === 'air').length + d.river.length}, pohon tercatat: ${d.trees.length}`,
    `Tempat di sekitar: ${[...new Set(d.poi.map(p => p.n || p.k))].slice(0, 12).join(', ') || '-'}`].join('\n');
  return `Kamu art director film kartun 3D. Pelanggan memilih lokasi nyata dari peta dan menulis cerita. Rancang tampilan tempat ini dalam 8 lapis supaya terasa seperti tempat aslinya tapi tetap kartun yang hangat.

FAKTA TEMPAT (dari OpenStreetMap):
${fakta}

CERITA:
${String(cerita || '').slice(0, 900)}

Balas JSON SAJA (tanpa teks lain) dengan bentuk persis:
{"model":{"detail":"rendah|sedang|tinggi","props":[pilih dari: ${PROPS_PETA.join(', ')}]},
"warna":{"dinding":["#hex",... 3-6 warna cat dinding khas daerah ini],"atap":["#hex",... 2-4],"jalan":"#hex","trotoar":"#hex","rumput":"#hex","aksen":"#hex"},
"tekstur":{"dinding":"plester|bata|batu|kayu|kaca|campur","jalan":"aspal|paving|beton|tanah|batu","trotoar":"paving|beton|ubin|batu","kotor":0..1},
"shading":{"gaya":"kartun|lembut|realistis","kilap":0..1},
"cahaya":{"waktu":"morning|noon|afternoon|sunset|night","lampuJalan":true/false,"jendelaMenyala":true/false},
"kabut":{"kepadatan":0..1,"warna":"#hex"},
"suasana":{"cuaca":"cerah|mendung|gerimis|hujan|kabut|romantis|seram","keramaian":0..1,"angin":0..1},
"akhir":{"grading":"hangat|dingin|netral|pastel|sinematik","vignette":0..1,"bloom":true/false,"kontras":0.8..1.3}}
Sesuaikan waktu, cuaca dan keramaian dengan cerita. Warna dinding dan atap sesuaikan dengan daerahnya (contoh: ruko pecinan, rumah gadang, kampung kota, perumahan modern).`;
}
