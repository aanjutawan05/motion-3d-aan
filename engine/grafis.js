// grafis.js — motion graphics drawn over the 3D picture (2D canvas), in the look of the video's style:
// an opening title, a kinetic title for every scene, a news lower-third and ticker, numbered step badges for
// explainers and tutorials, comic-burst titles for cartoon and game styles. One painter for preview, recording and MP4.
// kind: 'judul' | 'berita' | 'langkah' | 'komik'   (from arahan.js: arahOf(gaya).mgKind, or the bentuk)

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeBack = (t) => { t = clamp(t, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
// in-hold-out envelope: 0 → 1 during [a, a+i], 1 until b-o, → 0 at b
const env = (t, a, b, i = 0.35, o = 0.35) => t < a || t > b ? 0 : Math.min(easeOut((t - a) / i), easeOut((b - t) / o));
const rr = (cx, x, y, w, h, r) => { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); };
const FONT = (w, px) => `${w} ${Math.round(px)}px Montserrat, "Archivo Black", Inter, sans-serif`;
function fit(cx, text, maxW, w, px) { let p = px; cx.font = FONT(w, p); while (cx.measureText(text).width > maxW && p > 10) { p -= 1; cx.font = FONT(w, p); } return p; }

// scenes: [{ start, dur, judul, tempat }]; opt: { kind, judulVideo, warna, letterbox }
export function paintGrafis(cx, W, H, t, scenes, opt = {}) {
  if (!scenes?.length) return;
  const k = W / 540, kind = opt.kind || 'judul', acc = opt.warna || '#e3262e', top = (opt.letterbox ? H * 0.075 : 0);
  cx.save(); cx.textBaseline = 'middle';
  // ---- opening title (first 2.6 s) ----
  const a0 = env(t, 0.15, 2.6, 0.45, 0.5);
  if (a0 > 0 && opt.judulVideo) {
    const y = H * 0.36, s = 0.9 + 0.1 * easeBack((t - 0.15) / 0.6);
    cx.globalAlpha = a0; cx.translate(W / 2, y); cx.scale(s, s);
    const px = fit(cx, opt.judulVideo.toUpperCase(), W * 0.82, 900, 46 * k);
    const tw = cx.measureText(opt.judulVideo.toUpperCase()).width;
    if (kind === 'komik') { star(cx, 0, 0, tw * 0.62 + 40 * k, px * 1.6, 14, '#ffd23a', '#111', 4 * k); }
    else { const bw = (tw + 44 * k) * easeOut((t - 0.15) / 0.5); cx.fillStyle = kind === 'berita' ? '#0f1b3d' : 'rgba(10,10,14,.72)'; rr(cx, -bw / 2, -px * 0.85, bw, px * 1.7, 10 * k); cx.fill(); cx.fillStyle = acc; cx.fillRect(-bw / 2, px * 0.85 - 5 * k, bw, 5 * k); }
    cx.fillStyle = kind === 'komik' ? '#111' : '#fff'; cx.textAlign = 'center'; cx.fillText(opt.judulVideo.toUpperCase(), 0, 2 * k);
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1;
  }
  // ---- per scene ----
  scenes.forEach((sc, i) => {
    const lt = t - sc.start; if (lt < 0 || lt > sc.dur) return;
    const first = i === 0, a = first ? env(lt, 2.7, 5.6, 0.4, 0.45) : env(lt, 0.35, 3.4, 0.4, 0.45);
    const u = first ? (lt - 2.7) / 0.6 : (lt - 0.35) / 0.6;
    if (kind === 'berita') {
      // lower third for the whole scene + a ticker along the bottom
      const b = env(lt, 0.5, sc.dur - 0.2, 0.5, 0.3); if (b <= 0) return;
      const y = H * 0.83, x = 18 * k, w = W - 36 * k, slide = (1 - easeOut((lt - 0.5) / 0.5)) * -W;
      cx.globalAlpha = b; cx.translate(slide, 0);
      cx.fillStyle = acc; rr(cx, x, y, 92 * k, 26 * k, 4 * k); cx.fill(); cx.fillStyle = '#fff'; cx.font = FONT(900, 13 * k); cx.textAlign = 'center'; cx.fillText('LANGSUNG', x + 46 * k, y + 13 * k);
      cx.fillStyle = 'rgba(255,255,255,.95)'; cx.fillRect(x, y + 28 * k, w, 34 * k);
      cx.fillStyle = '#0f1b3d'; cx.textAlign = 'left'; const p1 = fit(cx, sc.judul, w - 20 * k, 900, 19 * k); cx.fillText(sc.judul, x + 10 * k, y + 45 * k);
      if (sc.tempat) { cx.fillStyle = '#0f1b3d'; cx.fillRect(x, y + 62 * k, w * 0.62, 22 * k); cx.fillStyle = '#fff'; cx.font = FONT(700, 12 * k); cx.fillText('📍 ' + sc.tempat, x + 10 * k, y + 73 * k); }
      cx.setTransform(1, 0, 0, 1, 0, 0);
      const ty = H - 26 * k; cx.fillStyle = 'rgba(15,27,61,.92)'; cx.fillRect(0, ty, W, 26 * k); cx.fillStyle = acc; cx.fillRect(0, ty, 70 * k, 26 * k);
      cx.fillStyle = '#fff'; cx.font = FONT(900, 12 * k); cx.textAlign = 'center'; cx.fillText('INFO', 35 * k, ty + 13 * k);
      cx.save(); cx.beginPath(); cx.rect(72 * k, ty, W, 26 * k); cx.clip(); cx.textAlign = 'left'; cx.font = FONT(700, 12 * k);
      const txt = (opt.judulVideo ? opt.judulVideo + '  •  ' : '') + scenes.map(s => s.judul).join('  •  ') + '  •  ', tw = cx.measureText(txt).width, off = (t * 55 * k) % tw;
      for (let x2 = 80 * k - off; x2 < W; x2 += tw) cx.fillText(txt, x2, ty + 13 * k); cx.restore();
      cx.globalAlpha = 1; return;
    }
    if (a <= 0) return;
    cx.globalAlpha = a;
    if (kind === 'langkah') {
      // a numbered badge pops in, the step title writes on beside it, then an underline draws itself
      const y = top + H * 0.13, x = 26 * k, R = 30 * k, s = easeBack(u);
      cx.save(); cx.translate(x + R, y); cx.scale(s, s); cx.fillStyle = acc; cx.beginPath(); cx.arc(0, 0, R, 0, 7); cx.fill(); cx.lineWidth = 4 * k; cx.strokeStyle = '#fff'; cx.stroke();
      cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.font = FONT(900, 30 * k); cx.fillText(String(i + 1), 0, 2 * k); cx.restore();
      const tx = x + R * 2 + 14 * k, maxW = W - tx - 20 * k; cx.textAlign = 'left'; const px = fit(cx, sc.judul, maxW, 900, 24 * k);
      const n = Math.ceil(sc.judul.length * clamp((u - 0.2) / 0.8, 0, 1)), shown = sc.judul.slice(0, n);
      cx.lineWidth = 6 * k; cx.strokeStyle = 'rgba(0,0,0,.55)'; cx.lineJoin = 'round'; cx.strokeText(shown, tx, y - 4 * k); cx.fillStyle = '#fff'; cx.fillText(shown, tx, y - 4 * k);
      const uw = Math.min(maxW, cx.measureText(sc.judul).width) * clamp((u - 0.6) / 0.6, 0, 1); cx.strokeStyle = acc; cx.lineWidth = 5 * k; cx.lineCap = 'round'; cx.beginPath();
      for (let q = 0; q <= 20; q++) { const xx = tx + uw * q / 20, yy = y + px * 0.55 + Math.sin(q * 0.9) * 2 * k; q ? cx.lineTo(xx, yy) : cx.moveTo(xx, yy); } cx.stroke();
      if (sc.tempat) { cx.font = FONT(700, 13 * k); cx.fillStyle = '#fff'; cx.strokeStyle = 'rgba(0,0,0,.5)'; cx.lineWidth = 4 * k; cx.strokeText(sc.tempat, tx, y + px * 0.55 + 18 * k); cx.fillText(sc.tempat, tx, y + px * 0.55 + 18 * k); }
    } else if (kind === 'komik') {
      const y = top + H * 0.14, s = easeBack(u), rot = -0.06;
      cx.save(); cx.translate(W / 2, y); cx.rotate(rot); cx.scale(s, s); const px = fit(cx, sc.judul.toUpperCase(), W * 0.7, 900, 30 * k), tw = cx.measureText(sc.judul.toUpperCase()).width;
      star(cx, 0, 0, tw * 0.6 + 34 * k, px * 1.5, 12, '#ffd23a', '#111', 4 * k);
      cx.fillStyle = '#111'; cx.textAlign = 'center'; cx.fillText(sc.judul.toUpperCase(), 0, 2 * k); cx.restore();
      if (sc.tempat) { cx.font = FONT(800, 14 * k); const w2 = cx.measureText(sc.tempat).width + 22 * k; cx.fillStyle = '#111'; rr(cx, W / 2 - w2 / 2, y + 44 * k, w2, 26 * k, 13 * k); cx.fill(); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.fillText(sc.tempat, W / 2, y + 57 * k); }
    } else {
      // kinetic scene title: an accent bar wipes in, the title slides up out of a mask, the place follows
      const x = 22 * k, y = top + H * 0.1, bw = 6 * k, h = 58 * k, wipe = easeOut(u);
      cx.fillStyle = acc; cx.fillRect(x, y, bw, h * wipe);
      cx.save(); cx.beginPath(); cx.rect(x + bw + 6 * k, y - 4 * k, W, h + 8 * k); cx.clip();
      cx.textAlign = 'left'; const px = fit(cx, sc.judul, W - x - 40 * k, 900, 26 * k), dy = (1 - easeOut((u - 0.1) / 0.7)) * h;
      cx.shadowColor = 'rgba(0,0,0,.55)'; cx.shadowBlur = 8 * k; cx.fillStyle = '#fff'; cx.fillText(sc.judul, x + bw + 12 * k, y + px * 0.6 + dy);
      if (sc.tempat) { cx.font = FONT(700, 14 * k); cx.fillStyle = 'rgba(255,255,255,.9)'; cx.fillText(sc.tempat.toUpperCase(), x + bw + 12 * k, y + px * 0.6 + 26 * k + dy * 1.3); }
      cx.restore();
    }
    cx.globalAlpha = 1;
  });
  cx.restore();
}
function star(cx, x, y, rx, ry, n, fill, line, lw) {
  cx.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? 0.72 : 1; const px = x + Math.cos(a) * rx * r, py = y + Math.sin(a) * ry * r; i ? cx.lineTo(px, py) : cx.moveTo(px, py); }
  cx.closePath(); cx.fillStyle = fill; cx.fill(); cx.lineWidth = lw; cx.strokeStyle = line; cx.stroke();
}
