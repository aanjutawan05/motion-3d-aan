// hantu-data.js — names, descriptions and trigger words of the ghosts (no three.js, so the script tools can use it)
export const HANTU = {
  pocong: { label: 'Pocong', desc: 'mayat terbungkus kain kafan, melompat-lompat', mode: 'hop' },
  kuntilanak: { label: 'Kuntilanak', desc: 'perempuan bergaun putih lusuh, rambut hitam panjang, melayang', mode: 'float' },
  genderuwo: { label: 'Genderuwo', desc: 'makhluk besar berbulu hitam, mata menyala, sarung kotak-kotak', mode: 'walk' },
  wewe: { label: 'Wewe Gombel', desc: 'nenek berambut kusut, baju compang-camping, menggendong bayi', mode: 'walk' },
  tuyul: { label: 'Tuyul', desc: 'anak kecil botak bertelinga runcing, membawa karung uang', mode: 'run' },
  leak: { label: 'Leak', desc: 'kepala nenek melayang bermahkota, rambut liar, sulur merah menjuntai', mode: 'fly' },
  sundelbolong: { label: 'Sundel Bolong', desc: 'perempuan bergaun putih dengan luka berlubang di punggung', mode: 'float' },
  nyiroro: { label: 'Nyi Roro Kidul', desc: 'ratu laut selatan, kebaya hijau, mahkota emas', mode: 'glide' },
  rangda: { label: 'Rangda', desc: 'ratu ilmu hitam Bali, topeng bertaring, lidah panjang, rambut putih lebat', mode: 'walk' },
  banaspati: { label: 'Banaspati', desc: 'hantu api berbentuk tengkorak menyala', mode: 'fly' },
  hantubanyu: { label: 'Hantu Banyu', desc: 'perempuan pucat basah kuyup dari air, rambut basah', mode: 'float' },
  penunggupohon: { label: 'Penunggu Pohon', desc: 'sosok tinggi kurus pucat, rambut kusut, jari panjang', mode: 'walk' },
};
// words in a line that name a ghost (and which design to use)
export const HANTU_WORDS = [
  [/pocong/, 'pocong'], [/kuntilanak|kunti\b|mbak kunti/, 'kuntilanak'], [/genderuwo|gondoruwo/, 'genderuwo'], [/wewe/, 'wewe'], [/tuyul/, 'tuyul'],
  [/\bleak\b|kepala terbang|kepala melayang/, 'leak'], [/sundel/, 'sundelbolong'], [/roro kidul|ratu laut|nyi roro|ratu pantai selatan/, 'nyiroro'], [/rangda/, 'rangda'],
  [/banaspati|bola api|hantu api/, 'banaspati'], [/hantu (air|danau|sungai|banyu)|dari dalam air/, 'hantubanyu'], [/penunggu pohon|pohon beringin|penunggu/, 'penunggupohon'],
  [/hantu|setan|makhluk|siluman|jin\b|iblis|arwah|penampakan/, 'kuntilanak'],
];
export function hantuOf(text) { const t = String(text || '').toLowerCase(); for (const [re, k] of HANTU_WORDS) if (re.test(t)) return k; return ''; }

