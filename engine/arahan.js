// arahan.js — how a video is TOLD (bentuk) and how it should LOOK and SOUND (arahan gaya).
// Shared by the website (prompts for the AI writer) and tools/naskah.mjs, so a story is never forced into dialogue:
// dialogue is for films (short film, drama); explainers, news, tutorials, stories and social content are narrated or
// presented, with the characters acting out what is said. Every video style brings its own places, light, weather,
// music, sound effects, props, camera and the voice of its narrator.
import { GAYA } from './gaya.js';
import { NARATOR } from './naskah.js';

// ---------- bentuk: the way the story is delivered ----------
export const BENTUK = {
  dialog: {
    label: 'Dialog (film)', ket: 'Tokoh saling bicara, seperti film atau short film.',
    aturan: 'BENTUK: DIALOG FILM. Cerita disampaikan lewat percakapan antar tokoh yang natural dan bergantian, ditunjukkan lewat adegan, bukan dijelaskan. Tanpa narator.',
  },
  campur: {
    label: 'Narator + dialog', ket: 'Pencerita membawakan kisah, tokoh sesekali bicara di momen penting.',
    aturan: `BENTUK: NARATOR + DIALOG. Pencerita ("Narator") membawakan alur: membuka, menjelaskan perpindahan waktu/tempat, perasaan tokoh, dan menutup. Tokoh hanya bicara di momen penting (sekitar 30–45% kalimat), sisanya narasi. Saat Narator bicara, tokoh di layar memerankan apa yang diceritakan.`,
  },
  narasi: {
    label: 'Narasi / penjelasan', ket: 'Narator menjelaskan ide, tokoh memperagakan. Tanpa obrolan.',
    aturan: `BENTUK: NARASI PENJELASAN. Hampir semua kalimat milik "Narator" yang menjelaskan ide/topik dengan gaya video ini, runtut dan mudah dipahami (pembuka yang memancing, poin demi poin dengan contoh, penutup yang membekas). Tokoh TIDAK mengobrol; mereka memperagakan apa yang dijelaskan (aksi, ekspresi, properti). Tokoh boleh bicara singkat paling banyak 1 dari 6 kalimat bila benar-benar perlu (misalnya seruan "Aduh!" atau satu kalimat contoh).`,
  },
  presenter: {
    label: 'Presenter ke kamera', ket: 'Satu tokoh bicara langsung ke penonton, seperti kreator konten.',
    aturan: `BENTUK: PRESENTER. Tokoh utama bicara LANGSUNG ke penonton/kamera seperti kreator konten atau guru: hook kuat di kalimat pertama, poin-poin jelas, contoh nyata, ajakan di akhir. Tokoh lain hanya muncul untuk memperagakan, hampir tidak bicara. Jangan jadikan obrolan dua orang.`,
  },
  kata: {
    label: 'Kata-kata (tanpa dialog)', ket: 'Hanya untaian kata: galau, renungan, inspirasi, kata bijak, motivasi. Tokoh memperagakan tanpa bicara.',
    aturan: `BENTUK: STORY KATA-KATA. Video berisi untaian kata-kata (quote) yang menyentuh, seperti video galau, renungan, inspirasi, kata-kata bijak, atau motivasi. SEMUA kalimat milik "Narator" (tulisan di layar/suara hati), TIDAK ADA dialog dan tokoh TIDAK PERNAH bicara. Kalimat pendek, puitis, dan bermakna (5–14 kata), satu gagasan per kalimat, mengalir dari pembuka yang menyentuh, isi, sampai penutup yang membekas. Tokoh hanya MEMPERAGAKAN perasaan kata-kata itu dengan ekspresi dan gerak pelan (berjalan sendiri, menatap langit, duduk termenung, menghela napas, tersenyum kecil, menunduk, memeluk diri, menatap hujan/laut/senja). Pilih lokasi yang sunyi dan berperasaan (tepi pantai, taman sore, jalan basah, jendela kamar, rooftop malam, bukit, danau), waktu senja/sore/malam, suasana gerimis/hujan/kabut/bintang bila cocok, musik sendu/lofi/epik sesuai isi.`,
  },
  berita: {
    label: 'Berita', ket: 'Pembawa berita membuka, reporter/saksi di lokasi, narasi fakta.',
    aturan: `BENTUK: BERITA. Tokoh utama adalah pembawa berita yang membuka dengan judul berita ke kamera. Lalu narasi reporter ("Narator") menjelaskan fakta (apa, siapa, di mana, kapan, mengapa) sementara tokoh memerankan kejadiannya, diselingi 1–2 kutipan singkat saksi/narasumber. Nada netral dan padat, ditutup ringkasan.`,
  },
};
// mode (website "Mode video") and story type → the most fitting bentuk
const MODE_BENTUK = { katakata: 'kata', pov: 'campur', storytelling: 'campur', shortfilm: 'dialog', sinematik: 'campur', drama: 'dialog', berita: 'berita', ilustrasi: 'narasi', kontenai: 'presenter', diy: 'narasi' };
const JENIS_KATA = /galau|renungan|kata.?kata|kata bijak|quotes?|puisi|motivasi singkat/i;
const JENIS_NARASI = /edukasi|tips|kesehatan|parenting|sejarah|iklan|motivasi|inspiratif|religi|islami|kuliner|traveling|bisnis|usaha/i;
const JENIS_CAMPUR = /dongeng|fabel|masalah|misteri|petualangan/i;
const JENIS_DIALOG = /komedi|romantis|drama|prank|sekolah|kampus|kantor|persahabatan|aksi|superhero|sci-fi|kriminal|thriller|horor|musikal|olahraga|sindiran|rumah tangga/i;
export function bentukOf(mode, jenis, gaya) {
  if (MODE_BENTUK[mode]) return MODE_BENTUK[mode];
  if (JENIS_KATA.test(jenis || '')) return 'kata';
  const kat = katOf(gaya);
  if (kat && ARAH[kat]?.bentuk && !JENIS_DIALOG.test(jenis || '')) return ARAH[kat].bentuk;
  if (JENIS_NARASI.test(jenis || '')) return 'narasi';
  if (JENIS_CAMPUR.test(jenis || '')) return 'campur';
  return 'dialog';
}

// the line format for the AI, per bentuk ("Narator" is a speaker of its own; its lines are a voice-over)
export function formatBaris(bentuk, castNames) {
  const nm = castNames.length ? castNames.join('", "') : 'Raka';
  const lamp = 'Kolom ke-6 opsional "lampiran": bila kalimat menyebut berita, data, angka, langkah, benda, atau tempat yang tidak terlihat di layar, isi "tv|emoji|judul maks 6 kata" atau "papan|emoji|judul maks 6 kata" (contoh "papan|💡|3 cara hemat listrik"); selain itu "".';
  if (bentuk === 'dialog') return `Setiap kalimat ditulis sebagai array ringkas ["Nama tokoh","emo","gesture","kalimat","kejadian"]. Kolom pertama WAJIB nama tokoh persis seperti di daftar ("${nm}"), dialog bergantian sesuai cerita. gesture dan kejadian boleh "". ${lamp} Paling banyak 1 dari 3 kalimat.`;
  return `Setiap kalimat ditulis sebagai array ringkas ["Pembicara","emo","gesture","kalimat","kejadian","lampiran","pelaku"]. Pembicara = "Narator" untuk narasi/penjelasan (suara latar, tidak tampil di layar), atau nama tokoh persis ("${nm}") bila tokoh itu sendiri yang bicara. Untuk kalimat Narator: emo dan gesture adalah ekspresi dan aksi TOKOH yang memperagakan isi kalimat, dan kolom ke-7 "pelaku" = nama tokoh yang memperagakannya. gesture WAJIB diisi untuk kalimat Narator bila ada aksi yang cocok (jalan, tunjuk, masak, mengetik, telepon, menulis, berdoa, garuk_kepala, dan lainnya). kejadian boleh "". ${lamp} Untuk penjelasan, langkah, angka, atau data, pakai lampiran sekitar 1 dari 2 kalimat.`;
}

// ---------- arahan gaya: what each family of video styles brings ----------
// spot: places that suit the style (the AI still follows the story); waktu, suasana, musik: preferred defaults;
// cahaya: lighting words for the AI and the engine; sfx: sound effects that fit; nada: the narrator's voice; mg: motion graphics.
export const ARAH = {
  'Asli': { cahaya: 'cahaya film animasi keluarga: matahari hangat sebagai cahaya utama, pantulan langit lembut, cahaya pinggir di rambut', nada: 'hangat dan bersemangat seperti pencerita film animasi', mg: 'judul adegan kinetik, label tempat' },
  'Berita & Dokumenter': { mgKind: 'berita', bentuk: 'berita', spot: ['perkantoran', 'balaikota', 'kantorgubernur', 'kotatua', 'jalan-zebra', 'pasar', 'terminal', 'kantorpolisi'], waktu: ['noon', 'morning'], suasana: ['cerah', 'mendung'], musik: ['tense', 'epik'], sfx: ['whoosh', 'click', 'chime'], cahaya: 'cahaya studio berita: lampu kunci terang dari depan-samping, cahaya pinggir dingin, latar sedikit lebih gelap', nada: 'netral, jelas, berwibawa seperti reporter berita', mg: 'lower-third nama dan lokasi, teks berjalan (ticker), judul berita besar, angka/fakta muncul satu per satu' },
  'Lukisan': { bentuk: 'campur', spot: ['taman', 'sawah', 'danaukembar', 'kebunteh', 'pantai', 'kampung', 'joglo'], waktu: ['sunset', 'morning'], suasana: ['emas', 'kelopak', 'daun'], musik: ['dreamy', 'warm'], sfx: ['birds', 'swish'], cahaya: 'cahaya lembut keemasan, bayangan berwarna, udara berkabut tipis di kejauhan', nada: 'puitis dan tenang seperti membacakan buku cerita', mg: 'judul bergaya kuas, garis cat yang muncul perlahan' },
  'Sketsa & Papan': { mgKind: 'langkah', bentuk: 'narasi', spot: ['kelas', 'studiokonten', 'kantor', 'perpustakaan', 'rumah'], waktu: ['noon', 'morning'], suasana: ['cerah'], musik: ['lofi', 'upbeat'], sfx: ['pop', 'click', 'swish'], cahaya: 'terang merata seperti ruang kelas, bayangan lembut', nada: 'guru yang ramah: jelas, runtut, pakai perumpamaan sederhana', mg: 'kartu langkah bernomor, panah dan lingkaran yang tergambar, kata kunci muncul ditulis tangan' },
  'Tradisi & Kerajinan': { bentuk: 'campur', spot: ['joglo', 'keraton', 'pura', 'rumahgadang', 'borobudur', 'prambanan', 'kampung', 'angkringan'], waktu: ['night', 'sunset'], suasana: ['mistis', 'emas', 'kunang'], musik: ['tradisional'], sfx: ['chime', 'swish'], cahaya: 'cahaya lampu minyak/blencong yang hangat dan bergoyang, bayangan panjang, latar gelap pekat', nada: 'dalang/pencerita tradisi: berwibawa, berirama, sesekali ungkapan Jawa/Melayu ringan', mg: 'judul berornamen, gunungan atau motif batik sebagai transisi' },
  'Cetak': { bentuk: 'campur', spot: ['kotatua', 'pasar', 'stasiun', 'lawangsewu', 'ruko', 'jalan-toko'], waktu: ['noon', 'sunset'], suasana: ['cerah', 'debu'], musik: ['warm', 'epik'], sfx: ['click', 'swish'], cahaya: 'kontras kuat, bayangan tegas, warna cetak yang kaya', nada: 'pencerita sejarah yang mantap', mg: 'judul cetak besar, stempel dan label kertas' },
  'Poster & Grafis': { mgKind: 'komik', bentuk: 'presenter', spot: ['jalan-zebra', 'rooftop', 'mall', 'studiokonten', 'pasarmalam'], waktu: ['noon', 'night'], suasana: ['pesta', 'cerah'], musik: ['upbeat', 'epik'], sfx: ['whoosh', 'pop'], cahaya: 'warna jenuh dan berani, cahaya pinggir kuat agar tokoh menonjol dari latar', nada: 'energik dan percaya diri seperti iklan', mg: 'teks besar menghentak per kata, bentuk geometris bergerak, angka besar' },
  'Garis & Diagram': { mgKind: 'langkah', bentuk: 'narasi', spot: ['kantor', 'kelas', 'studiokonten', 'bengkel', 'perkantoran'], waktu: ['noon'], suasana: ['cerah'], musik: ['lofi', 'upbeat'], sfx: ['click', 'pop'], cahaya: 'terang bersih, bayangan lembut', nada: 'penjelas yang rapi dan logis', mg: 'diagram, garis penunjuk, label bagian, angka langkah' },
  'Kartun': { mgKind: 'komik', bentuk: 'dialog', spot: ['jalan-kios', 'taman', 'kelas', 'kantin', 'rumah', 'pantai'], waktu: ['noon', 'morning'], suasana: ['cerah', 'pelangi'], musik: ['komedi', 'upbeat'], sfx: ['pop', 'whoosh', 'sparkle'], cahaya: 'cerah ceria dengan bayangan kartun tegas', nada: 'ekspresif dan lucu', mg: 'tulisan efek komik (BRAK!, WUSH!), garis gerak, bintang kaget' },
  'Game': { mgKind: 'komik', bentuk: 'presenter', spot: ['studiokonten', 'lapangan', 'lapanganbasket', 'kemah', 'hutangelap'], waktu: ['noon', 'night'], suasana: ['cerah', 'bintang'], musik: ['upbeat', 'epik'], sfx: ['pop', 'sparkle', 'click'], cahaya: 'warna cerah game, cahaya pinggir neon', nada: 'streamer yang seru', mg: 'bar nyawa/skor, teks LEVEL UP, ikon koin' },
  'Film Lama': { bentuk: 'campur', spot: ['kotatua', 'stasiun', 'lawangsewu', 'bioskop', 'jalan-toko', 'gang'], waktu: ['night', 'sunset'], suasana: ['debu', 'kabut', 'gerimis'], musik: ['sad', 'dreamy'], sfx: ['click'], cahaya: 'satu lampu jalan atau jendela sebagai cahaya utama, bayangan dalam, kabut tipis', nada: 'pencerita film lawas yang pelan dan dramatis', mg: 'kartu judul film bisu, bingkai bulat' },
  'Layar & Teknologi': { mgKind: 'langkah', bentuk: 'narasi', spot: ['studiokonten', 'perkantoran', 'kantor', 'rooftop', 'bandara'], waktu: ['night', 'noon'], suasana: ['bintang', 'cerah'], musik: ['epik', 'lofi'], sfx: ['click', 'chime', 'whoosh'], cahaya: 'cahaya layar dingin di wajah, latar gelap dengan titik lampu', nada: 'pembawa acara teknologi yang tajam', mg: 'antarmuka layar, grafik naik, kotak pemindai' },
  'Cahaya & Neon': { bentuk: 'presenter', spot: ['rooftop', 'pasarmalam', 'jalan-zebra', 'mall', 'bioskop'], waktu: ['night'], suasana: ['bintang', 'gerimis', 'pesta'], musik: ['epik', 'lofi'], sfx: ['whoosh', 'sparkle'], cahaya: 'neon magenta dan biru dari samping, pantulan di aspal basah, kabut bercahaya', nada: 'keren dan berirama', mg: 'teks neon berpendar, garis cahaya' },
  'Miniatur 3D': { bentuk: 'campur', spot: ['kampung', 'taman', 'pasar', 'sawah', 'tokokue', 'pantai'], waktu: ['morning', 'noon'], suasana: ['cerah', 'gelembung', 'pelangi'], musik: ['warm', 'upbeat'], sfx: ['pop', 'sparkle', 'birds'], cahaya: 'cahaya studio lembut seperti diorama, bayangan halus, latar kabur (tilt-shift)', nada: 'pendongeng anak yang hangat', mg: 'label mainan, angka balok, judul bulat' },
  'Alat & Bukti': { bentuk: 'narasi', spot: ['kantorpolisi', 'gudangtua', 'gang', 'rumahsakit', 'perkantoran', 'kotatua'], waktu: ['night'], suasana: ['kabut', 'mencekam', 'gerimis'], musik: ['tense'], sfx: ['click', 'whoosh'], cahaya: 'senter dan lampu tunggal, bayangan keras, sudut gelap', nada: 'penyelidik yang pelan, curiga, penuh jeda', mg: 'kotak bukti, garis merah penghubung, stempel RAHASIA, koordinat dan jam' },
  'Horor POV 3D': { bentuk: 'campur', spot: ['kuburan', 'hutangelap', 'rumahangker', 'rumahangkerdalam', 'rstua', 'sekolahmalam', 'gudangtua'], waktu: ['night'], suasana: ['horor', 'mencekam', 'kabut', 'horor_merah'], musik: ['horor'], sfx: ['whoosh'], cahaya: 'gelap pekat, satu sumber cahaya (senter/lampu kedip), kabut tebal, bayangan bergerak', nada: 'berbisik, pelan, menahan napas', mg: 'jam/tanggal rekaman, teks bergetar' },
  'Malam Lentera (cel)': { bentuk: 'campur', spot: ['pasarmalam', 'angkringan', 'jalan-kios', 'klenteng', 'malioboro', 'kampung'], waktu: ['night'], suasana: ['kunang', 'romantis', 'bintang'], musik: ['dreamy', 'romantis', 'lofi'], sfx: ['chime', 'birds'], cahaya: 'lentera jingga hangat melawan malam biru, bayangan cel tegas, uap dan asap tipis', nada: 'lembut, rindu, seperti anime malam', mg: 'judul tulisan tangan berpendar, kelopak dan cahaya melayang' },
  'Data & Peta': { mgKind: 'langkah', bentuk: 'narasi', spot: ['kantor', 'perkantoran', 'balaikota', 'studiokonten', 'bandara'], waktu: ['noon'], suasana: ['cerah'], musik: ['lofi', 'upbeat'], sfx: ['click', 'pop'], cahaya: 'terang merata, bayangan lembut', nada: 'analis yang jelas dan meyakinkan', mg: 'grafik batang/garis yang tumbuh, peta dengan rute, angka besar' },
};
// which motion graphics fit: the style first, then how the story is told (news → news graphics, explainers → steps)
export function mgKindOf(gaya, bentuk, mode) {
  if (mode === 'berita' || bentuk === 'berita') return 'berita';
  if (mode === 'diy' || mode === 'ilustrasi') return 'langkah';
  return arahOf(gaya).mgKind || (bentuk === 'narasi' ? 'langkah' : 'judul');
}
export function katOf(gaya) { const g = GAYA.find(x => x[0] === gaya); return g ? g[2] : 'Asli'; }
export const arahOf = (gaya) => ARAH[katOf(gaya)] || ARAH.Asli;

// a short brief for the AI writer: how this style should be told, lit, scored and dressed
export function arahText(gaya, bentuk) {
  const g = GAYA.find(x => x[0] === gaya), A = arahOf(gaya), B = BENTUK[bentuk] || BENTUK.dialog;
  const p = [`GAYA VIDEO: ${g ? g[1] : 'Asli (3D kartun)'}${g && g[2] !== 'Asli' ? ` (kelompok ${g[2]})` : ''}. Semua pilihan harus terasa satu gaya ini.`, B.aturan];
  if (A.nada && bentuk !== 'dialog') p.push(`Suara narator: ${A.nada}.`);
  if (A.spot) p.push(`Lokasi yang paling cocok dengan gaya ini (pakai bila sesuai cerita): ${A.spot.join(', ')}.`);
  if (A.waktu) p.push(`Waktu yang cocok: ${A.waktu.join(' atau ')}.`);
  if (A.suasana) p.push(`Suasana yang cocok: ${A.suasana.join(', ')} (isi kolom suasana tiap adegan, jangan dibiarkan kosong).`);
  if (A.musik) p.push(`Musik yang cocok: ${A.musik.join(' atau ')}.`);
  p.push(`Pencahayaan: ${A.cahaya}. Pilih waktu dan suasana yang menghasilkan cahaya ini.`);
  p.push('Setiap adegan harus terasa hidup dan lengkap: isi 2–4 properti yang cocok dengan tempat dan cerita (bukan kosong), dan beri aksi atau kejadian yang terlihat, bukan hanya berdiri bicara.');
  return p.join('\n');
}
// fill what the writer left empty with the style's defaults (music, time, weather), before N.normalize
export function isiArah(scenes, gaya) {
  const A = arahOf(gaya); let k = 0;
  for (const s of scenes || []) {
    if (!s.musik && A.musik) s.musik = A.musik[k % A.musik.length];
    if (!s.waktu && A.waktu) s.waktu = A.waktu[0];
    if (!s.suasana && A.suasana) s.suasana = A.suasana[k % A.suasana.length];
    k++;
  }
  return scenes;
}
export { NARATOR };
