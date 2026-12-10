// rakit-data.js — buildings the engine assembles itself from the story's words (no three.js here)
// When a story names a building the library does not have ("kafe kayu dua lantai warna hijau di tepi danau dengan
// balkon penuh bunga"), parseRakit reads the kind, floors, colour, material, roof, surroundings and extras out of the
// text, and the 'rakit' place builds exactly that. Six well-loved charming buildings get their own place as well.
export const RAKIT_LOKASI = {
  rakit: { label: 'Bangunan rakitan dari cerita', set: 'rakit', sit: false, isi: 'bangunan yang dirakit sendiri dari kata-kata cerita: jenisnya (rumah, kafe, toko, vila, penginapan, studio, galeri...), jumlah lantai, warna, bahan kayu/batu/bata/kaca, bentuk atap, balkon, bunga, tanaman rambat, tangga, pagar, lampu, dan alam sekitarnya (laut, gunung, hutan, danau, sawah, kota, salju)' },
  kabinsegitiga: { label: 'Kabin segitiga di hutan pinus', set: 'kabinsegitiga', sit: false, isi: 'kabin kayu berbentuk segitiga (A-frame) beratap hitam dengan dinding kaca besar menyala hangat, dek kayu dengan kursi dan api unggun kecil, hutan pinus, pegunungan, kabut tipis' },
  rumahkaca: { label: 'Kafe rumah kaca penuh tanaman', set: 'rumahkaca', sit: false, isi: 'kafe di dalam rumah kaca berangka besi hitam, penuh tanaman gantung, pohon dalam pot, bunga, meja kayu, lampu bohlam bergantungan, lantai ubin' },
  mercusuar: { label: 'Mercusuar dan pondok tepi tebing', set: 'mercusuar', sit: false, isi: 'mercusuar putih bergaris merah di ujung tebing berumput, pondok penjaga beratap merah, pagar kayu, jalan setapak, laut biru dan ombak, camar, perahu' },
  villabali: { label: 'Vila tropis dengan kolam renang', set: 'villabali', sit: false, isi: 'vila tropis beratap ilalang/jerami tinggi, kolam renang biru jernih, kursi berjemur, payung, pohon kelapa dan kamboja, patung batu, gazebo, sawah terasering di kejauhan' },
  hanok: { label: 'Kafe rumah tradisional Korea (hanok)', set: 'hanok', sit: false, isi: 'kafe bergaya rumah tradisional Korea: atap genteng abu melengkung, tiang kayu, jendela kertas berkisi, halaman batu dengan pohon maple, lampion, dinding batu rendah, guci tanah liat' },
  tokoroti: { label: 'Toko roti ala Paris', set: 'tokoroti', sit: false, isi: 'toko roti mungil ala Paris dengan etalase penuh roti dan kue, kanopi bergaris, papan nama emas BOULANGERIE, sepeda dengan keranjang bunga, meja bistro, lampu jalan antik, balkon besi berbunga' },
};
export const RAKIT_KATA = [
  [/kabin (segitiga|kayu)|a-?frame|pondok (di )?hutan pinus/, 'kabinsegitiga'],
  [/rumah kaca|green ?house|kafe tanaman|kebun dalam ruang/, 'rumahkaca'],
  [/mercusuar|menara (suar|lampu laut)/, 'mercusuar'],
  [/\bvila\b|\bvilla\b|resort tropis/, 'villabali'],
  [/hanok|rumah (tradisional )?korea|kafe korea|ala korea/, 'hanok'],
  [/toko roti (ala |gaya |di )?(paris|prancis|perancis)|boulangerie|roti prancis|ala paris|kota paris|bakery paris/, 'tokoroti'],
];
// building nouns that make it worth assembling a building rather than taking the nearest place
const BANGUNAN = /\b(rumah|kafe|cafe|kedai|toko|warung|vila|villa|penginapan|hotel|losmen|studio|galeri|perpustakaan|kantor|klinik|pondok|kabin|gubuk|menara|kastil|istana|gereja|kapel|kuil|masjid|sekolah|asrama|apartemen|ruko|bangunan|gedung)\b/;
export const wantsRakit = (t) => BANGUNAN.test(t);
// worth assembling: a building noun plus at least two things that describe it
const CIRI = [/\d+\s*(lantai|tingkat)|(satu|dua|tiga|empat|lima)\s*(lantai|tingkat)|bertingkat/, /(warna|cat|bercat|dinding)\s+\w+/, /kayu|\bbatu\b|\bbata\b|kaca/, /balkon|beranda/, /atap\s+\w+/, /rambat|ivy|menjalar/, /tepi (laut|pantai|danau|sungai)|di (atas )?(bukit|gunung)|di (tengah )?hutan|bersalju|tepi sawah|di (pinggir|tepi) (jalan|kota)/, /kanopi|tenda|awning/, /cerobong|perapian/];
export const rakitWorthy = (t) => BANGUNAN.test(t) ? CIRI.filter(re => re.test(t)).length : 0;

const WARNA = { merah: '#c8483a', 'merah muda': '#f2b8c0', pink: '#f2b8c0', biru: '#8ab8e0', 'biru muda': '#a8d4e8', hijau: '#9cc8a0', 'hijau tua': '#4a7a5a', kuning: '#f2dc8a', oranye: '#f0a868', jingga: '#f0a868', ungu: '#b8a0d8', putih: '#f6f2ea', krem: '#efe2c8', abu: '#a8a8a8', 'abu-abu': '#a8a8a8', hitam: '#3a3a3e', cokelat: '#9a6a48', coklat: '#9a6a48', tosca: '#6ac0b8', toska: '#6ac0b8', emas: '#e0c070' };
const JENIS = [['kafe', /kafe|cafe|kedai kopi|coffee/], ['toko', /toko|warung|butik|minimarket/], ['vila', /vila|villa|resort/], ['penginapan', /penginapan|hotel|losmen|homestay/], ['studio', /studio|galeri|sanggar/], ['perpustakaan', /perpustakaan|taman baca/], ['menara', /menara|kastil|istana/], ['pondok', /pondok|kabin|gubuk/], ['rumah', /rumah|bangunan|gedung/]];
const ANGKA = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5 };
// read the building out of the text
export function parseRakit(text) {
  const t = String(text || '').toLowerCase(), o = { jenis: 'rumah' };
  for (const [k, re] of JENIS) if (re.test(t)) { o.jenis = k; break; }
  const lt = t.match(/(\d|satu|dua|tiga|empat|lima)\s*(lantai|tingkat)/); o.lantai = lt ? Math.min(5, ANGKA[lt[1]] || +lt[1]) : /bertingkat/.test(t) ? 2 : o.jenis === 'menara' ? 4 : o.jenis === 'pondok' ? 1 : 2;
  const warna = Object.keys(WARNA).sort((a, b) => b.length - a.length).find(w => new RegExp(`(warna|cat|dinding|bercat)\\s+(\\w+\\s+)?${w}|${w}\\s+(cerah|pastel)|\\b(rumah|kafe|toko|vila|pondok|bangunan|gedung)\\s+(\\w+\\s+)?${w}\\b`).test(t));
  o.warna = warna ? WARNA[warna] : null; o.warnaNama = warna || '';
  o.bahan = /kayu/.test(t) ? 'kayu' : /\bbatu\b/.test(t) ? 'batu' : /\bbata\b/.test(t) ? 'bata' : /kaca/.test(t) ? 'kaca' : 'plester';
  o.atap = /atap datar|rooftop|atap beton/.test(t) ? 'datar' : /runcing|lancip|kerucut/.test(t) ? 'runcing' : /limas/.test(t) ? 'limas' : /jerami|ilalang|rumbia/.test(t) ? 'jerami' : o.jenis === 'menara' ? 'runcing' : 'pelana';
  o.atapCol = /atap (warna )?(biru)/.test(t) ? '#4a6a9a' : /atap (warna )?(hijau)/.test(t) ? '#4a7a5a' : /atap (warna )?(hitam|gelap)/.test(t) ? '#3a3a40' : /atap (warna )?(abu)/.test(t) ? '#6a6a70' : '#b85a3a';
  o.balkon = /balkon|beranda atas|teras atas/.test(t); o.bunga = /bunga|mawar|kembang|\btaman\b/.test(t); o.rambat = /rambat|merambat|ivy|tanaman menjalar|sulur/.test(t);
  o.tangga = /tangga luar|tangga batu|tangga di luar/.test(t); o.pagar = /pagar|gerbang/.test(t); o.lampu = /lampu|lampion|lentera|bohlam/.test(t);
  o.kanopi = /kanopi|tenda|awning|terpal/.test(t) || o.jenis === 'kafe' || o.jenis === 'toko'; o.meja = /meja|kursi|duduk|ngopi|minum/.test(t) || o.jenis === 'kafe';
  o.kolam = /kolam/.test(t); o.sepeda = /sepeda/.test(t); o.kucing = /kucing/.test(t); o.cerobong = /cerobong|perapian/.test(t);
  o.alam = /\b(laut|pantai|ombak)\b/.test(t) ? 'laut' : /\b(danau|telaga)\b/.test(t) ? 'danau' : /salju/.test(t) ? 'salju' : /\b(gunung|bukit|lembah)\b/.test(t) ? 'gunung' : /\bhutan\b|pinus/.test(t) ? 'hutan' : /\b(sawah|desa|kampung)\b/.test(t) ? 'sawah' : /\b(sungai|kali)\b/.test(t) ? 'sungai' : /\bkota\b|jalan raya|trotoar|pinggir jalan/.test(t) ? 'kota' : 'taman';
  o.isi = /buku/.test(t) ? 'buku' : '';
  const nm = t.match(/(?:bernama|namanya|papan(?: nama)?)\s+["“']?([a-z0-9 ]{3,18})["”']?/); o.nama = nm ? nm[1].trim().toUpperCase() : '';
  return o;
}
