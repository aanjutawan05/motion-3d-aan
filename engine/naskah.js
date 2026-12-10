import { HANTU, hantuOf } from './hantu-data.js';
import { FANTASI_LOKASI, FANTASI_KATA } from './fantasi-data.js';
import { RUMAH_LOKASI, RUMAH_KATA } from './rumah-data.js';
import { RAKIT_LOKASI, RAKIT_KATA, rakitWorthy, parseRakit } from './rakit-data.js';
import { PETA_LOKASI } from './peta-data.js';
export { HANTU };
// naskah.js — one story script -> timed scenes -> motion-3D aan engine scripts, plus voice text and audio split
export const MOODS = ['neutral', 'happy', 'laugh', 'surprised', 'sad', 'angry', 'thinking', 'shy', 'awe', 'determined', 'worried', 'smirk', 'sleepy', 'love', 'confused', 'scared', 'proud', 'disgust', 'cry', 'excited', 'bored'];
export const AKSI = { telepon: 'menelepon', main_hp: 'main HP', selfie: 'selfie', baca_buku: 'membaca buku', minum: 'minum', makan_es: 'makan es krim', bawa_kotak: 'membawa kotak', bawa_payung: 'memegang payung', bawa_bunga: 'membawa bunga', main_gitar: 'main gitar', tepuk_tangan: 'tepuk tangan', joget: 'joget', lompat: 'melompat senang',
  uang: 'memegang/memberi uang', surat: 'membaca surat/kertas', bawa_tas: 'menenteng tas', bawa_map: 'membawa map dokumen', sapu: 'menyapu', kamera: 'memotret dengan kamera', mic: 'memegang mikrofon (presenter/reporter)',
  peluk: 'memeluk / berpelukan', salaman: 'bersalaman / jabat tangan', hormat: 'memberi hormat', berdoa: 'berdoa / menengadahkan tangan', facepalm: 'menepuk jidat (facepalm)', menangis: 'menangis menutup wajah', garuk_kepala: 'menggaruk kepala (bingung)', gemetar: 'gemetar ketakutan memeluk diri', dorong: 'mendorong sesuatu', menulis: 'menulis di buku catatan', mengetik: 'mengetik di laptop', makan: 'makan dengan sendok dan piring', masak: 'memasak dengan spatula', angkat_barbel: 'angkat barbel / olahraga beban', menguap: 'menguap sambil meregangkan tangan', angkat_tangan: 'mengangkat tangan (bertanya/izin)', olahraga: 'senam / olahraga lompat bintang' };
export const NAIK = { sepeda: 'naik sepeda', motor: 'naik motor', skuter: 'naik skuter listrik', skateboard: 'naik skateboard' };
// ADEGAN: physical actions that move the body or the scene, played out on the line that mentions them
export const ADEGAN = { rem_blong: 'rem blong: kendaraan melaju kencang tak terkendali lalu menabrak/terguncang', tabrakan: 'menabrak / tertabrak', ngebut: 'ngebut dengan kendaraan', jatuh: 'jatuh / terpeleset', lari: 'berlari', kejar: 'tokoh lain mengejar pembicara', jalan_bareng: 'berjalan bersama', pergi: 'berjalan pergi', mendekat: 'berjalan mendekati lawan bicara', jongkok: 'jongkok / sembunyi', tunjuk: 'menunjuk sesuatu', kaget: 'kaget terlonjak', jalan: 'berjalan beberapa langkah sambil bercerita',
  berkelahi: 'bertarung: kuda-kuda, saling pukul dan tangkis', pukul: 'memukul lawan', tendang: 'menendang lawan', tangkis: 'menangkis serangan', menghindar: 'menghindar/mengelak serangan', kena_pukul: 'terkena pukulan' };
const FIGHT = new Set(['berkelahi', 'pukul', 'tendang', 'tangkis', 'menghindar', 'kena_pukul']);
export const GEST = ['shrug', 'nod', 'shake', 'think', 'cheer', 'hips', 'crossArms', 'laugh', 'breath', 'tilt', 'lookUp', 'bow', 'straps', 'wave', ...Object.keys(AKSI), ...Object.keys(ADEGAN)];
const INSIDE = ['dalamkereta', 'dalambus', 'dalammobil', 'rumah', 'kamar', 'kafe', 'kelas', 'kantor', 'dapur', 'perpustakaan', 'klinik', 'minimarket', 'warung', 'rumahmakan', 'mallindoor', 'miepedas', 'rumahangkerdalam', 'rstua', 'sekolahmalam', 'gudangtua', 'barbershop', 'gym', 'bioskop', 'studiokonten', 'bank', 'tokokue', 'kantin', 'masjiddalam'];
// what the words of a line say should be seen on screen (Indonesian, casual spellings included)
const RULE_G = [
  [/rem\w*\s*(nya\s*)?blong|blong\s*rem|gak bisa nge?rem|nggak bisa nge?rem|tidak bisa (di)?rem|gak bisa berhenti|nggak bisa berhenti|tidak bisa berhenti/, 'rem_blong'],
  [/nabrak|menabrak|ketabrak|tertabrak|tabrakan|kecelakaan|nyeruduk/, 'tabrakan'],
  [/ngebut|kebut|tancap gas|gas pol|balapan|kencang banget/, 'ngebut'],
  [/kena (pukul|tonjok|tendang|hajar)|dipukul|ditonjok|ditendang|dihajar|aduh sakit/, 'kena_pukul'],
  [/berantem|berkelahi|duel|tarung|bertarung|ayo lawan|lawan aku|silat|karate|kungfu|bela diri/, 'berkelahi'],
  [/tendang|nendang/, 'tendang'],
  [/pukul|tonjok|hajar|bogem|tinju|jotos|rasakan ini/, 'pukul'],
  [/tangkis|menangkis/, 'tangkis'],
  [/menghindar|hindari|mengelak|\belak\b|meleset/, 'menghindar'],
  [/jatuh|terjatuh|kepeleset|terpeleset|tersandung|kesandung|nyungsep|terguling/, 'jatuh'],
  [/kejar|ngejar|mengejar|tangkap dia/, 'kejar'],
  [/\blari\b|berlari|kabur|lari!|ayo cepat|buruan|cepetan|lariii/, 'lari'],
  [/ayo jalan|yuk jalan|jalan bareng|kita jalan|ikut aku|ayo ikut|ayo ke sana|yuk ke sana/, 'jalan_bareng'],
  [/aku pergi|aku pamit|pamit dulu|pergi dulu|duluan ya|dadah|sampai jumpa|selamat tinggal/, 'pergi'],
  [/sini deh|mendekat|kemari|sini dong|aku samperin|nggak apa-apa\?|gak apa-apa\?|gak papa\?|kamu baik-baik saja|kamu terluka/, 'mendekat'],
  [/sembunyi|ngumpet|jongkok|tiarap|merunduk/, 'jongkok'],
  [/peluk|berpelukan|dipeluk|pelukan/, 'peluk'],
  [/salaman|jabat tangan|bersalaman|senang berkenalan|kenalin|perkenalkan/, 'salaman'],
  [/siap,? (pak|komandan|bu)|hormat grak|lapor,? komandan/, 'hormat'],
  [/berdoa|\bdoa\b|ya allah|amin\b|aamiin|bismillah/, 'berdoa'],
  [/aduh lupa|bodohnya aku|kok bisa lupa|ya ampun lupa|tepok jidat|tepuk jidat/, 'facepalm'],
  [/nangis|menangis|hiks|huhu|sedih banget|air mata/, 'menangis'],
  [/garuk|pusing nih|aduh gimana ini|bingung banget/, 'garuk_kepala'],
  [/gemetar|merinding|takut banget|aku takut|seram banget|ada hantu/, 'gemetar'],
  [/dorong|mogok|ayo bantu dorong/, 'dorong'],
  [/menulis|nulis|catat|mencatat|\bPR\b|tugas sekolah/, 'menulis'],
  [/laptop|mengetik|ngetik|kerjain tugas|deadline|lembur|coding/, 'mengetik'],
  [/\bmakan\b|makan dulu|lapar|laper|enak banget makanannya|nasi/, 'makan'],
  [/masak|memasak|goreng|tumis/, 'masak'],
  [/angkat beban|barbel|nge-?gym|fitness|otot/, 'angkat_barbel'],
  [/menguap|hoahm|hoam|baru bangun/, 'menguap'],
  [/permisi,? (bu|pak)|saya mau tanya|boleh tanya|izin bertanya|angkat tangan/, 'angkat_tangan'],
  [/olahraga|senam|pemanasan|lompat bintang|biar sehat/, 'olahraga'],
  [/halo\b.*\?|\bhalo\b|telepon|nelpon|menelepon|ditelepon|angkat telp|lagi telp/, 'telepon'],
  [/selfie|swafoto|foto bareng|foto dulu|jepret|cekrek/, 'selfie'],
  [/\bchat\b|whatsapp|\bwa\b|\bhp\b|ponsel|handphone|notif|scroll|lihat story|pesan masuk|sms/, 'main_hp'],
  [/\buang\b|duit|bayar|kembalian|ongkos|gaji|rupiah/, 'uang'],
  [/surat|undangan|kertas ini|pengumuman/, 'surat'],
  [/dokumen|berkas|map\b|laporan|proposal/, 'bawa_map'],
  [/menyapu|nyapu|sapu\b|bersih-bersih/, 'sapu'],
  [/memotret|potret|kamera|fotografer/, 'kamera'],
  [/mikrofon|\bmic\b|pemirsa|penonton sekalian|reporter|melaporkan langsung/, 'mic'],
  [/\btas\b|tasku|tasmu|belanjaan/, 'bawa_tas'],
  [/membaca|baca buku|bacaan|novel|\bbuku\b/, 'baca_buku'],
  [/es krim/, 'makan_es'],
  [/\bminum|ngopi|haus|seruput|kopinya enak|teh hangat/, 'minum'],
  [/paket|kardus|\bkotak\b|bawain|angkat ini|berat banget|barang bawaan/, 'bawa_kotak'],
  [/payung/, 'bawa_payung'],
  [/bunga/, 'bawa_bunga'],
  [/gitar|bernyanyi|nyanyi/, 'main_gitar'],
  [/tepuk tangan|bravo|selamat ya|keren banget|hebat banget/, 'tepuk_tangan'],
  [/joget|menari|\bnari\b|goyang|dansa/, 'joget'],
  [/lompat|horee|\bhore\b|yeay|asyik|asik!/, 'lompat'],
  [/lihat itu|lihat sana|tuh lihat|itu dia|di sana tuh|lihat deh/, 'tunjuk'],
  [/astaga|ya ampun|\bhah[!?]|kaget|copot jantung|mengagetkan/, 'kaget'],
  [/langit|bintang|bulan purnama|pesawat|helikopter|di atas sana/, 'lookUp'],
  [/^\s*(halo|hai|hei|woi|assalamualaikum)\b/, 'wave'],
  [/hmm|mikir|gimana ya|bingung|kayaknya sih/, 'think'],
  [/entahlah|nggak tahu|gak tau|ga tau|terserah/, 'shrug'],
];
const RULE_E = [[/ngantuk|mengantuk|tidur dulu|capek banget/, 'sleepy'], [/sayang kamu|cinta|naksir|deg-degan/, 'love'], [/bingung|maksudnya apa|kok gitu\?/, 'confused'], [/takut|seram|hantu|merinding/, 'scared'], [/bangga|berhasil!|juara|menang!/, 'proud'], [/jijik|iyuh|bau banget|kotor banget/, 'disgust'], [/menangis|hiks|huhu|nangis/, 'cry'], [/yeay|seru banget|asyik|nggak sabar|gak sabar/, 'excited'], [/bosan|bosen|membosankan/, 'bored'], [/rasakan ini|hajar|lawan aku|berani|kurang ajar/, 'angry'], [/haha|wkwk|hehe|lucu banget/, 'laugh'], [/marah|kesal|sebel|kurang ajar/, 'angry'], [/nangis|menangis|hiks|sedih/, 'sad'], [/tolong|bahaya|awas|gawat|takut|panik|rem\w*\s*(nya\s*)?blong/, 'worried'], [/astaga|waduh|ya ampun|hah[!?]|loh\b|kok bisa/, 'surprised'], [/wah keren|indah banget|cantik banget|luar biasa/, 'awe']];
const RULE_K = [[/petir|geledek|gledek|guntur/, 'petir'], [/mati lampu|lampu padam|listrik padam|gelap gulita/, 'lampu_padam'], [/gempa/, 'gempa'], [/kembang api/, 'kembang_api'], [/hujan turun|mulai hujan|gerimis nih|hujan deras/, 'hujan_mulai'], [/angin kencang|anginnya kencang/, 'angin'], [/konfeti|surprise!|kejutan!/, 'konfeti']];
const MOVE = new Set(['rem_blong', 'tabrakan', 'ngebut', 'jatuh', 'lari', 'kejar', 'jalan_bareng', 'pergi', 'mendekat', 'jongkok', 'kaget', 'jalan', ...FIGHT]);
const RIDE_G = new Set(['rem_blong', 'tabrakan', 'ngebut']);
export function inferLine(text) {
  const t = ' ' + String(text || '').toLowerCase() + ' ';
  const gr = RULE_G.find(([r]) => r.test(t)); const g = gr?.[1] || '', e = RULE_E.find(([r]) => r.test(t))?.[1] || '', k = RULE_K.find(([r]) => r.test(t))?.[1] || '';
  let at = null; if (gr) { const m = t.match(gr[0]); if (m && m.index != null) { const all = Math.max(1, syl(t)); at = Math.min(0.92, syl(t.slice(0, m.index)) / all); } }
  // whose action is it? "awas, ada motor ngebut di belakangmu" is someone else's: the speaker points and warns instead of riding
  let gg = g;
  if (g && MOVE.has(g) && at != null) { const m = t.match(gr[0]); const clause = t.slice(0, m.index).split(/[.!?,;]/).pop(); const self = /\b(aku|saya|gue|gw|kita|kami)\b|\bku\w/.test(clause), other = /\b(kamu|kau|dia|mereka|orang|ada|motor|mobil|truk|bus|kucing|anjing|hantu|itu|si \w+)\b/.test(clause) || /\bawas\b/.test(t);
    if (other && !self) gg = /awas|lihat|tuh|itu/.test(t) ? 'tunjuk' : 'kaget'; }
  const v = /sepeda|gowes/.test(t) ? 'sepeda' : /skuter/.test(t) ? 'skuter' : /skate/.test(t) ? 'skateboard' : /motor|bonceng|ojek/.test(t) ? 'motor' : '';
  return { gesture: gg, emo: e, kejadian: k, naik: gg === g ? v : '', at };
}
export const LOKASI = {
  'jalan-kios': { label: 'Trotoar depan kios kopi', set: 'city', A: [0.35, 0, 9.15], sit: false, isi: 'trotoar kota, kios kopi kecil bertulisan KOPI, kucing oranye, bangku, mobil lewat, gedung tinggi' },
  'jalan-toko': { label: 'Depan deretan toko', set: 'city', A: [-1.7, 0, 19.5], sit: false, isi: 'trotoar di depan deretan toko berkanopi warna-warni, pejalan kaki lewat' },
  'jalan-zebra': { label: 'Dekat zebra cross', set: 'city', A: [0.4, 0, 26.8], sit: false, isi: 'ujung trotoar dekat zebra cross dan lampu lalu lintas, jalan raya ramai' },
  taman: { label: 'Taman kota', set: 'taman', sit: false, isi: 'rumput hijau, jalan setapak, air mancur, pohon rindang, petak bunga, bangku taman, ayunan, sepeda, anjing, layang-layang, orang jogging' },
  pantai: { label: 'Pantai', set: 'pantai', sit: false, isi: 'pasir, ombak, pohon kelapa, payung pantai merah, kursi santai, istana pasir, papan selancar, perahu layar di laut, kerang' },
  rumah: { label: 'Ruang tamu rumah', set: 'rumah', sit: true, isi: 'sofa biru, kursi empuk, meja kecil dengan teh/kopi, TV, rak buku, jendela bertirai, lukisan, lampu berdiri, tanaman, meja makan dengan buah, jam dinding, kucing oranye' },
  kamar: { label: 'Kamar tidur', set: 'kamar', sit: true, isi: 'kasur dengan selimut biru, meja belajar dengan komputer, lemari, jendela, poster, karpet, gitar, tumpukan buku, bola, rak buku kecil' },
  kafe: { label: 'Kafe', set: 'kafe', sit: true, isi: 'meja bar barista dengan mesin kopi, papan menu (kopi susu, americano, teh tarik, roti bakar), meja bundar, cangkir, lampu gantung, etalase kue, barista, pengunjung lain dengan laptop' },
  kelas: { label: 'Ruang kelas', set: 'kelas', sit: true, isi: 'papan tulis bertulisan "Tugas: bab 3", meja dan kursi siswa, meja guru, jendela besar, globe, jam dinding, siswa lain' },
  kantor: { label: 'Kantor', set: 'kantor', sit: true, isi: 'meja kerja dengan komputer, papan grafik "Target Q4", jendela kaca besar, printer, dispenser air, rekan kerja, tanaman' },
  dapur: { label: 'Dapur rumah', set: 'dapur', sit: true, isi: 'lemari dapur hijau, kompor dengan panci merah, kulkas, wastafel, toples bumbu, buah, jam dinding, meja makan kecil' },
  perpustakaan: { label: 'Perpustakaan', set: 'perpustakaan', sit: true, isi: 'rak buku tinggi penuh buku warna-warni, tulisan HARAP TENANG, meja baca, meja pustakawan dengan petugas, lampu baca' },
  klinik: { label: 'Klinik / ruang periksa', set: 'klinik', sit: true, isi: 'ranjang periksa, tirai hijau, tiang infus, lemari obat, poster Jaga Sehat, meja dokter, kursi tunggu' },
  minimarket: { label: 'Minimarket', set: 'minimarket', sit: false, isi: 'rak penuh makanan ringan, kulkas minuman berpintu kaca, kasir dengan petugas, papan MINIMARKET 24, keranjang belanja merah' },
  warung: { label: 'Warung makan', set: 'warung', sit: true, isi: 'etalase lauk (ayam, tempe, sayur), spanduk WARUNG BU SRI, meja kayu panjang, piring nasi, kerupuk dalam toples, ibu penjual' },
  pasar: { label: 'Pasar tradisional', set: 'pasar', sit: false, isi: 'lapak beratap terpal warna-warni, tumpukan sayur dan buah, keranjang kayu, pedagang dan pembeli, lampu lapak' },
  stasiun: { label: 'Stasiun kereta', set: 'stasiun', sit: false, isi: 'peron beratap biru, garis kuning, rel, kereta putih-merah yang datang dan pergi, papan STASIUN KOTA, jam besar, bangku tunggu' },
  rooftop: { label: 'Atap gedung (rooftop)', set: 'rooftop', sit: false, isi: 'atap gedung tinggi dengan pagar tembok, tandon air biru, lampu hias, pot tanaman, pemandangan gedung kota di bawah' },
  sawah: { label: 'Sawah di desa', set: 'sawah', sit: false, isi: 'petak sawah hijau berair, jalan tanah, gubuk bambu, orang-orangan sawah, pohon kelapa, gunung di kejauhan, petani' },
  lapangan: { label: 'Lapangan sekolah', set: 'lapangan', sit: false, isi: 'lapangan bola rumput, gawang, gedung SMA NUSANTARA, tiang bendera merah putih, tribun, siswa main bola' },
  kemah: { label: 'Perkemahan di hutan', set: 'kemah', sit: true, isi: 'hutan pinus, tenda oranye, api unggun menyala, batang kayu untuk duduk, tas ransel, termos' },
  monas: { look: [26, 42, 6], lookDist: 16, label: 'Monas, Jakarta', set: 'monas', sit: false, isi: 'plaza luas, Tugu Monas putih menjulang dengan api emas di puncak, pohon rindang, pengunjung, penjual' },
  kotatua: { look: [22, 8, 4], lookDist: 9, label: 'Kota Tua, Jakarta', set: 'kotatua', sit: false, isi: 'alun-alun Fatahillah, gedung museum kolonial putih beratap merah dengan menara jam, sepeda onthel warna-warni sewaan dengan topi' },
  gedungsate: { look: [26, 11, 2], lookDist: 10, label: 'Gedung Sate, Bandung', set: 'gedungsate', sit: false, isi: 'taman rumput depan Gedung Sate yang putih dengan atap bertingkat dan tusuk sate di puncak, pohon, jalan setapak' },
  malioboro: { look: [2, 3.5, -4], lookDist: 6, label: 'Jalan Malioboro, Jogja', set: 'malioboro', sit: false, isi: 'trotoar ramai, toko batik, bakpia, oleh-oleh, papan nama JL. MALIOBORO hijau, becak, lampu jalan hijau, pejalan kaki' },
  tugujogja: { look: [14, 8, 14], lookDist: 8, label: 'Tugu Jogja', set: 'tugujogja', sit: false, isi: 'Tugu Pal Putih di tengah perempatan, jalan raya, bangunan sekitar, lampu jalan' },
  borobudur: { look: [30, 9, 4], lookDist: 12, label: 'Candi Borobudur', set: 'borobudur', sit: false, isi: 'candi batu bertingkat dengan stupa-stupa, stupa besar di puncak, bukit hijau, pohon kelapa, wisatawan' },
  prambanan: { look: [28, 13, 4], lookDist: 12, label: 'Candi Prambanan', set: 'prambanan', sit: false, isi: 'candi-candi Hindu runcing menjulang dari batu, rumput hijau, pegunungan di kejauhan' },
  bromo: { look: [40, 16, 0], lookDist: 14, label: 'Gunung Bromo', set: 'bromo', sit: false, isi: 'lautan pasir, kawah Bromo berasap, Gunung Batok bergaris, jip wisata, udara dingin' },
  joglo: { look: [0, 5.5, -4], lookDist: 4, label: 'Pendopo joglo Jawa', set: 'joglo', sit: false, isi: 'pendopo kayu beratap joglo bertingkat, tiang-tiang saka, gamelan dan gong, halaman berpaving' },
  angkringan: { look: [1.6, 1.4, -1.6], lookDist: 3, label: 'Angkringan malam', set: 'angkringan', sit: true, isi: 'gerobak angkringan dengan lampu teplok, ceret wedang, nasi kucing dan gorengan, tikar, bangku kayu, jalan raya' },
  pantaipadang: { look: [14, 2, 4.8], lookDist: 6, lookSide: 2.5, label: 'Pantai Padang (Taplau)', set: 'pantaipadang', sit: false, isi: 'pantai kota Padang, tulisan besar PADANG warna-warni, Monumen Merpati Perdamaian, lapak jagung bakar, kelapa mudo, pisang bakar, payung pantai, laut lepas, sunset' },
  sitinurbaya: { look: [26, 7, 22], lookDist: 10, label: 'Jembatan Siti Nurbaya, Padang', set: 'sitinurbaya', sit: false, isi: 'tepi Sungai Batang Arau, Jembatan Siti Nurbaya berlampu warna-warni, Gunung Padang, kapal kayu berlabuh, penjual jagung bakar malam' },
  masjidraya: { look: [26, 21, 2], lookDist: 12, label: 'Masjid Raya Sumatera Barat', set: 'masjidraya', sit: false, isi: 'masjid besar putih tanpa kubah dengan atap bergonjong melengkung di empat sudut, pelataran luas, pohon, jamaah' },
  alhakim: { look: [24, 9, 0], lookDist: 10, label: 'Masjid Al-Hakim, Padang', set: 'alhakim', sit: false, isi: 'masjid putih berkubah dengan empat menara di tepi pantai, pohon kelapa, laut, angin pantai' },
  airmanis: { look: [14, 2.4, 4], lookDist: 6, lookSide: 3, label: 'Pantai Air Manis & Batu Malin Kundang', set: 'airmanis', sit: false, isi: 'pantai pasir, Batu Malin Kundang yang bersujud, batu-batu bekas kapal, Pulau Pisang Kecil, perbukitan hijau, legenda anak durhaka' },
  batangarau: { look: [14, 5, -6], lookDist: 8, label: 'Kota Tua Padang (Batang Arau)', set: 'batangarau', sit: false, isi: 'deretan gudang tua kolonial, kelenteng merah dengan lampion, tepi Sungai Batang Arau, perahu, lampu jalan antik' },
  mandeh: { look: [40, -38, 6], lookDist: 8, lookBack: 2, lookSide: 0.6, lookH: 6, label: 'Puncak Mandeh', set: 'mandeh', sit: false, isi: 'puncak bukit dengan dek kayu dan papan PUNCAK MANDEH, pemandangan teluk biru toska dengan pulau-pulau hijau di bawah' },
  bawahlaut: { label: 'Bawah laut (terumbu karang)', set: 'bawahlaut', sit: false, isi: 'dasar laut berpasir dengan cahaya matahari menembus air, terumbu karang warna-warni, rumput laut bergoyang, kawanan ikan, penyu, ubur-ubur, lumba-lumba, gelembung udara; para tokoh menyelam memakai masker dan tabung' },
  pasumpahan: { look: [14, 0, 12], lookDist: 6, lookSide: 2.5, label: 'Pulau Pasumpahan', set: 'pasumpahan', sit: false, isi: 'pulau pasir putih, air laut toska jernih, pohon kelapa, hammock, perahu wisata, snorkeling' },
  rumahmakan: { look: [0, 1.6, -4.6], lookDist: 4, label: 'Rumah makan Padang', set: 'rumahmakan', sit: true, isi: 'etalase kaca dengan piring bertumpuk (rendang, gulai, balado, daun ubi, ayam pop, dendeng), atap bagonjong, meja makan penuh hidangan, pelayan' },
  pasarraya: { look: [22, 8, -2], lookDist: 10, label: 'Pasar Raya Padang', set: 'pasarraya', sit: false, isi: 'gedung Pasar Raya beratap gonjong, lapak buah dan cabai, angkot Padang berwarna mencolok dengan lampu dan stiker, keramaian' },
  mall: { look: [24, 9, 0], lookDist: 10, label: 'Mal besar (ala Transmart Padang)', set: 'mall', sit: false, isi: 'gedung mal besar berkaca dengan papan MALL, spanduk diskon, bioskop, food court, arena bermain, parkiran penuh mobil, angkot lewat, pengunjung' },
  mallindoor: { look: [0, 3.5, -5.8], lookDist: 5, label: 'Dalam mal', set: 'mallindoor', sit: false, isi: 'atrium mal terang, toko fashion, sepatu, gadget, kopi, buku dan mainan, eskalator, lantai dua berpagar kaca, air mancur kecil, pengunjung' },
  miepedas: { look: [0, 2.2, -5.4], lookDist: 5, label: 'Resto mi pedas (ala Mie Gacoan)', set: 'miepedas', sit: true, isi: 'resto mi pedas kekinian, antrean di kasir, papan menu mi level 0-8, dimsum, es teh, meja kayu, mangkuk mi merah pedas, lampu gantung' },
  kantorgubernur: { look: [26, 9, 2], lookDist: 10, label: 'Kantor Gubernur Sumatera Barat', set: 'kantorgubernur', sit: false, isi: 'gedung kantor pemerintahan putih beratap bagonjong, tiang bendera merah putih dan bendera daerah berkibar, taman rumput, pegawai' },
  balaikota: { look: [26, 10, 2], lookDist: 10, label: 'Balai Kota Padang', set: 'balaikota', sit: false, isi: 'gedung balai kota merah ala rumah gadang dengan atap gonjong, air mancur, pelataran berpaving, pohon, warga' },
  perkantoran: { look: [22, 18, -2], lookDist: 10, label: 'Kawasan perkantoran Padang', set: 'perkantoran', sit: false, isi: 'gedung kaca bertingkat, gedung kantor beratap gonjong, papan MENARA PERKANTORAN, jalan raya, karyawan berjalan, mobil parkir' },
  unand: { look: [26, 10, 2], lookDist: 10, label: 'Kampus universitas di Padang', set: 'unand', sit: false, isi: 'gedung kampus beratap gonjong, gerbang kampus, mahasiswa, motor parkir, pohon rindang, perbukitan' },
  bandara: { look: [40, 4, -4], lookDist: 10, label: 'Bandara Internasional Minangkabau', set: 'bandara', sit: false, isi: 'terminal bandara beratap gonjong, pesawat lepas landas, koper penumpang, pohon kelapa, penumpang' },
  lembahanai: { look: [22, 12, 4], lookDist: 8, label: 'Air terjun Lembah Anai', set: 'lembahanai', sit: false, isi: 'air terjun tinggi di tebing hijau tepi jalan, kolam dan percikan air, rumah gadang tempat singgah, wisatawan berfoto' },
  bukitnobita: { look: [9, 4, 2], lookDist: 6, lookSide: 2.5, label: 'Bukit Nobita', set: 'bukitnobita', sit: false, isi: 'bukit rumput hijau dengan satu pohon rindang dan ayunan, bunga liar, pemandangan laut biru' },
  carocok: { look: [3, 1.5, 14], lookDist: 8, lookSide: 3, label: 'Pantai Carocok Painan', set: 'carocok', sit: false, isi: 'pantai pasir, jembatan merah panjang ke pulau kecil, perahu nelayan, bukit hijau, pohon kelapa' },
  istiqlal: { look: [22, 12, 2], lookDist: 10, label: 'Masjid Istiqlal, Jakarta', set: 'istiqlal', sit: false, isi: 'masjid putih raksasa berkubah besar, satu menara tinggi, pelataran luas, selasar bertiang, jamaah' },
  bundaranhi: { look: [20, 14, 2], lookDist: 10, label: 'Bundaran HI, Jakarta', set: 'bundaranhi', sit: false, isi: 'bundaran dengan kolam air mancur, tugu dengan patung sepasang tokoh melambai, gedung-gedung kaca tinggi, jalan raya melingkar' },
  lawangsewu: { look: [18, 7, 2], lookDist: 10, label: 'Lawang Sewu, Semarang', set: 'lawangsewu', sit: false, isi: 'gedung kolonial panjang berpintu lengkung sangat banyak, dua menara berkubah, halaman, pohon' },
  tanahlot: { look: [16, 7, 16], lookDist: 9, label: 'Tanah Lot, Bali', set: 'tanahlot', sit: false, isi: 'pura bertingkat di atas batu karang di tengah laut, ombak berbuih, pantai berbatu, pohon kelapa, wisatawan' },
  kawahijen: { look: [30, 0, 2], lookDist: 8, lookH: 3.5, label: 'Kawah Ijen, Banyuwangi', set: 'kawahijen', sit: false, isi: 'kawah gunung berapi dengan danau toska, asap belerang mengepul, api biru (paling terlihat malam), bongkahan belerang kuning, bebatuan abu-abu' },
  kelimutu: { look: [34, 0, -2], lookDist: 7, lookH: 4, label: 'Danau Kelimutu, Flores', set: 'kelimutu', sit: false, isi: 'tiga danau kawah berbeda warna (toska, hijau tua, hitam) di puncak gunung, dek pandang kayu, perbukitan' },
  suramadu: { look: [18, 12, 30], lookDist: 9, label: 'Jembatan Suramadu', set: 'suramadu', sit: false, isi: 'jembatan panjang di atas laut dengan dua menara tinggi dan kabel-kabel, mobil melintas, tepi pantai berpaving' },
  keraton: { look: [16, 5, 2], lookDist: 9, label: 'Keraton Yogyakarta', set: 'keraton', sit: false, isi: 'pendopo keraton beratap joglo bertiang hijau, halaman pasir putih, gapura putih, abdi dalem berblangkon berjaga, pohon beringin' },
  telukbayur: { look: [24, 8, 4], lookDist: 10, label: 'Pelabuhan Teluk Bayur, Padang', set: 'telukbayur', sit: false, isi: 'dermaga pelabuhan besar, tumpukan peti kemas warna-warni, derek raksasa, kapal kargo bersandar, laut, perbukitan hijau, pekerja pelabuhan' },
  adityawarman: { look: [20, 6, 1], lookDist: 9, label: 'Museum Adityawarman, Padang', set: 'adityawarman', sit: false, isi: 'museum berbentuk rumah gadang besar beratap gonjong dengan ukiran, dua rangkiang (lumbung padi), halaman rumput, jalan setapak, pengunjung' },
  tugugempa: { look: [16, 9, 2], lookDist: 9, label: 'Tugu peringatan gempa, Padang', set: 'tugugempa', sit: false, isi: 'tugu putih tinggi peringatan gempa 30 September 2009 dengan prasasti, taman bunga, lampu taman, pengunjung, pohon' },
  klenteng: { look: [16, 5, 2], lookDist: 8, label: 'Klenteng di Kampung Pondok, Padang', set: 'klenteng', sit: false, isi: 'klenteng merah beratap hijau melengkung, lampion merah bergoyang, tungku hio berasap, patung singa penjaga, kawasan Pecinan kota tua' },
  gor: { look: [22, 4, 2], lookDist: 10, lookBack: 8, label: 'Gelanggang olahraga (GOR) Padang', set: 'gor', sit: false, isi: 'tribun stadion biru-putih, lintasan lari merah, menara lampu sorot, papan GELANGGANG OLAHRAGA, orang berolahraga' },
  imambonjol: { look: [16, 6, 2], lookDist: 8, label: 'Taman Imam Bonjol, Padang', set: 'imambonjol', sit: false, isi: 'taman kota dengan patung pahlawan menunggang kuda di atas tugu, air mancur, lapangan rumput, pohon rindang, warga bersantai' },
  haltetranspadang: { look: [11, 2.4, 2], lookDist: 6, lookSide: 3, label: 'Halte Trans Padang', set: 'haltetranspadang', sit: false, isi: 'halte bus Trans Padang yang tinggi dengan atap biru dan dinding kaca, peta rute, bangku, penumpang menunggu, bus Trans Padang biru datang, berhenti, lalu berangkat' },
  danaukembar: { look: [42, -6, 0], lookDist: 6, lookH: 4, label: 'Panorama Danau Kembar, Alahan Panjang', set: 'danaukembar', sit: false, isi: 'dek kayu pandang di puncak bukit, di bawahnya dua danau kembar (Danau Diatas dan Danau Dibawah) dikelilingi perbukitan, kabut tipis, Gunung Talang berasap di kejauhan' },
  danaudiatas: { look: [28, 1, 0], lookDist: 8, label: 'Danau Diatas, Alahan Panjang', set: 'danaudiatas', sit: false, isi: 'tepi danau dengan dermaga kayu, perahu bebek angsa warna-warni, perahu nelayan, ladang bawang di lereng bukit, Gunung Talang, udara sejuk berkabut' },
  ladangbawang: { look: [14, 3, -14], lookDist: 8, label: 'Ladang sayur Alahan Panjang', set: 'ladangbawang', sit: false, isi: 'ladang bertingkat penuh bawang merah, kol dan kentang, pondok petani, keranjang hasil panen, petani bekerja, Gunung Talang' },
  kebunteh: { look: [8, 4, -16], lookDist: 8, label: 'Kebun teh di dataran tinggi Solok', set: 'kebunteh', sit: false, isi: 'barisan semak teh hijau melengkung di lereng bukit, pemetik teh bertopi caping dengan keranjang, jalan setapak, kabut, perbukitan' },
  jamgadang: { look: [16, 15, 3], lookDist: 10, label: 'Jam Gadang, Bukittinggi', set: 'jamgadang', sit: false, isi: 'menara Jam Gadang putih dengan atap bagonjong, taman bunga, bukit hijau, pengunjung' },
  rumahgadang: { look: [14, 7, 2], lookDist: 9, label: 'Rumah Gadang, Sumatra Barat', set: 'rumahgadang', sit: false, isi: 'rumah adat Minang merah dengan atap bergonjong runcing, rangkiang (lumbung), bukit, pohon kelapa' },
  danautoba: { look: [55, 3, -4], lookDist: 7, label: 'Danau Toba', set: 'danautoba', sit: false, isi: 'tepi danau luas, Pulau Samosir di tengah, perbukitan, rumah bolon Batak, perahu kayu' },
  ampera: { look: [40, 26, -22], lookDist: 14, label: 'Jembatan Ampera, Palembang', set: 'ampera', sit: false, isi: 'tepi Sungai Musi, jembatan Ampera merah dengan dua menara, perahu ketek lewat, lampu taman' },
  pura: { look: [9, 6, 0], lookDist: 8, label: 'Pura di Bali', set: 'pura', sit: false, isi: 'gerbang candi bentar, meru beratap tumpang, pohon kamboja berbunga putih, canang sari, payung upacara' },
  pasarterapung: { look: [6, 0.6, -2], lookDist: 5, label: 'Pasar terapung, Banjarmasin', set: 'pasarterapung', sit: false, isi: 'dermaga kayu, sungai cokelat, jukung penuh buah dan sayur, pedagang bertanggui, rumah panggung di tepi sungai' },
  toraja: { look: [14, 5, 2], lookDist: 8, label: 'Tana Toraja', set: 'toraja', sit: false, isi: 'rumah tongkonan beratap perahu melengkung, lumbung padi, tanduk kerbau, perbukitan hijau' },
  komodo: { look: [5, 0.6, 3.2], lookDist: 4, lookSide: 4.5, label: 'Pulau Komodo', set: 'komodo', sit: false, isi: 'sabana kering, komodo yang berjalan dan menjulurkan lidah, bukit, laut biru, papan Taman Nasional Komodo' },
  rajaampat: { look: [26, 3, 12], lookDist: 7, label: 'Raja Ampat, Papua', set: 'rajaampat', sit: false, isi: 'dermaga kayu di atas laut toska jernih, pulau-pulau karst hijau, pondok, perahu' },
  honai: { look: [12, 2.5, 2], lookDist: 7, label: 'Honai di Lembah Baliem, Papua', set: 'honai', sit: false, isi: 'rumah honai bulat beratap jerami, pagar kayu, api kecil, pegunungan tinggi berhutan' },
  bengkel: { label: 'Bengkel motor', set: 'bengkel', sit: false, isi: 'bengkel motor beratap dengan papan BENGKEL MOTOR, motor di atas lift, papan perkakas, tumpukan ban, drum oli, kompresor, papan TAMBAL BAN, toko sparepart di sebelah, motor lewat di jalan' },
  spbu: { label: 'Pom bensin (SPBU)', set: 'spbu', sit: false, isi: 'SPBU 24 jam dengan kanopi hijau-putih, tiga pompa bensin, papan harga BBM, minimarket kecil, mobil dan motor sedang mengisi bensin, petugas' },
  rumahsakit: { label: 'Rumah sakit', set: 'rumahsakit', sit: false, isi: 'gedung rumah sakit 4 lantai dengan papan RUMAH SAKIT UMUM, pintu IGD 24 JAM beratap, salib hijau, ambulans dengan sirene, bangku tunggu, perawat lewat, pohon' },
  gang: { label: 'Gang perumahan', set: 'gang', sit: false, isi: 'gang sempit di antara deretan rumah warna-warni, pagar besi, pot tanaman, jemuran baju, motor parkir, tiang dan kabel listrik, kucing, anak kecil lewat' },
  ruko: { label: 'Deretan ruko', set: 'ruko', sit: false, isi: 'deretan ruko 3 lantai: APOTEK, FOTOKOPI, TOKO EMAS, LAUNDRY, BAKSO, CELULER, kanopi warna-warni, balkon, motor berjajar parkir, gerobak jualan, bus dan mobil lewat' },
  jembatan: { label: 'Jembatan sungai', set: 'jembatan', sit: false, isi: 'jembatan merah di atas sungai yang mengalir, perahu lewat di bawah, lampu jembatan, pohon di tepi sungai, gedung di kejauhan, pesepeda lewat' },
  padepokan: { label: 'Padepokan silat', set: 'padepokan', sit: false, isi: 'pendopo kayu tempat latihan bela diri dengan matras biru dan lingkaran arena, spanduk PERGURUAN SILAT, rak senjata tongkat, bedug, boneka latihan, obor; cocok untuk adegan bertarung' },
  // alam (alam.js): tempat alam yang hidup
  kebunbunga: { label: 'Kebun bunga dengan gazebo', set: 'kebunbunga', sit: false, isi: 'kebun bunga luas: rumput hijau, jalan batu melengkung, petak tulip, mawar, peony dan lupin warna-warni, gazebo putih, air mancur, lengkung mawar, bangku taman, pohon rindang' },
  hutan: { label: 'Hutan pagi bercahaya', set: 'hutan', sit: false, isi: 'hutan hijau pagi hari: pohon-pohon tinggi berbatang besar, sinar matahari menembus dedaunan, jalan rumput di antara hamparan tulip dan bunga liar, semak hijau' },
  tepisungai: { label: 'Tepi sungai jernih', set: 'tepisungai', sit: false, isi: 'tepi sungai jernih berwarna toska, batu-batu sungai, semak bunga merah muda, pohon rindang menjuntai, rumput tinggi, gunung di kejauhan' },
  kolam: { label: 'Tepi kolam / danau taman', set: 'kolam', sit: false, isi: 'tepi kolam yang tenang, rumput hijau landai, bebek putih, bunga daffodil kuning, pohon besar melengkung di atas air' },
  padangbunga: { label: 'Perbukitan berbunga', set: 'padangbunga', sit: false, isi: 'jalan rumput di antara hamparan bunga lupin, peony, lavender dan bunga kuning, bukit-bukit hijau bergelombang, pohon cemara, pagar kayu, pegunungan biru di kejauhan' },
  ayunan: { label: 'Pohon sakura dan ayunan', set: 'ayunan', sit: false, isi: 'halaman dengan pohon besar berbunga merah muda dan ayunan kayu, rumput hijau, petak bunga warna-warni, kupu-kupu, pondok kecil, kelopak bunga berjatuhan' },
  // horor
  kuburan: { label: 'Kuburan / TPU (horor)', set: 'kuburan', sit: false, isi: 'pemakaman tua: deretan batu nisan dan nisan kayu, pohon mati tanpa daun, burung gagak, cungkup makam, tembok dan gerbang besi TPU, lilin dan lentera; paling seram saat malam' },
  hutangelap: { label: 'Hutan gelap (horor)', set: 'hutangelap', sit: false, isi: 'hutan lebat yang gelap, jalan setapak tanah, batang pohon tumbang, jamur bercahaya hijau, mata kuning menyala di antara pohon' },
  rumahangker: { label: 'Rumah angker (luar)', set: 'rumahangker', sit: false, isi: 'rumah kayu tua 2 lantai yang rusak, jendela gelap dan satu jendela menyala, pagar reyot, sumur tua, pohon mati dengan ayunan yang bergoyang sendiri' },
  rumahangkerdalam: { label: 'Rumah angker (dalam)', set: 'rumahangkerdalam', sit: true, isi: 'ruang tamu tua berdebu: sofa ditutup kain putih, jam kakek berdentang, lukisan tua, cermin bulat, sarang laba-laba, lilin menyala di meja' },
  rstua: { label: 'Bangsal rumah sakit tua (horor)', set: 'rstua', sit: false, isi: 'bangsal rumah sakit tua BANGSAL 13: ranjang besi berderet, tirai hijau pudar, kursi roda, noda di dinding, lampu neon berkedip' },
  sekolahmalam: { label: 'Kelas sekolah malam hari (horor)', set: 'sekolahmalam', sit: true, isi: 'ruang kelas kosong malam hari, meja kursi berantakan, papan tulis bertulisan JANGAN MENOLEH, lampu berkedip, jendela gelap' },
  gudangtua: { label: 'Gudang tua (horor)', set: 'gudangtua', sit: false, isi: 'gudang tua berdebu: tumpukan peti kayu, rantai bergantung, perabot ditutup kain, boneka seram di atas kotak, satu bohlam redup' },
  // tempat sehari-hari
  barbershop: { label: 'Barbershop / salon', set: 'barbershop', sit: true, isi: 'barbershop: kursi cukur merah, cermin besar, lampu, tiang barber berputar merah-biru-putih, poster gaya rambut' },
  gym: { label: 'Gym / tempat fitness', set: 'gym', sit: false, isi: 'gym: treadmill, rak dumbel, bench press dengan barbel, cermin besar, matras biru, papan FIT GYM' },
  bioskop: { label: 'Bioskop', set: 'bioskop', sit: true, isi: 'ruang bioskop gelap: layar besar bercahaya, deretan kursi merah bertingkat, lampu kecil di lorong' },
  kolamrenang: { label: 'Kolam renang', set: 'kolamrenang', sit: false, isi: 'kolam renang biru beriak dengan tali lintasan merah-putih, papan loncat, kursi santai, payung, tangga kolam' },
  // pasar malam and the fantasy worlds: fantasi.js
  studiokonten: { label: 'Studio konten / podcast', set: 'studiokonten', sit: true, isi: 'studio konten kreator: ring light, kamera di tripod, mikrofon, lampu LED ungu-biru, tanda LIVE menyala, sofa' },
  bank: { label: 'Bank', set: 'bank', sit: false, isi: 'kantor bank: meja teller dengan kaca, petugas teller, antrean bertali merah, mesin ATM, papan BANK NUSANTARA' },
  kantorpolisi: { label: 'Kantor polisi', set: 'kantorpolisi', sit: false, isi: 'gedung kantor POLISI, mobil patroli dengan lampu sirene berkedip merah-biru, tiang bendera merah putih, polisi berjaga' },
  posdamkar: { label: 'Pos pemadam kebakaran', set: 'posdamkar', sit: false, isi: 'pos PEMADAM KEBAKARAN merah dengan garasi, mobil damkar merah dengan tangga dan sirene, helm pemadam, hidran merah, menara latihan' },
  terminal: { label: 'Terminal bus', set: 'terminal', sit: false, isi: 'TERMINAL BUS ANTARKOTA: kanopi biru, bangku tunggu, bus PADANG - JAKARTA dan BUKITTINGGI parkir, bus lain lewat, LOKET TIKET, penumpang' },
  lapanganbasket: { label: 'Lapangan basket', set: 'lapanganbasket', sit: false, isi: 'lapangan basket oranye dengan garis putih, dua ring basket, bola, pagar kawat, pemain lain' },
  kampung: { label: 'Kampung / desa', set: 'kampung', sit: false, isi: 'kampung desa: rumah panggung kayu beratap merah dengan tangga, pohon pisang, sumur timba, ayam, pagar kayu, warga lewat' },
  tokokue: { label: 'Toko kue / bakery', set: 'tokokue', sit: true, isi: 'toko kue: etalase kaca penuh kue warna-warni, oven menyala, papan TOKO KUE MANIS, meja kecil untuk makan' },
  kantin: { label: 'Kantin sekolah / kantor', set: 'kantin', sit: true, isi: 'kantin: lapak BAKSO, NASI GORENG, ES TEH, meja panjang dan bangku, orang sedang makan' },
  masjiddalam: { label: 'Dalam masjid', set: 'masjiddalam', sit: true, isi: 'ruang dalam masjid: karpet hijau bermotif sajadah, mihrab, mimbar kayu, jendela tinggi, lampu gantung emas' },
  dalamkereta: { label: 'Dalam kereta / trem', set: 'dalamkereta', sit: true, P: [[-1.15, 0, -1.4], [1.15, 0, -0.6]], lim: [[-1.0, 1.0], [-5, 5]], noCrowd: true, isi: 'di dalam gerbong trem hijau-krem yang sedang berjalan: bangku panjang biru di bawah jendela, pegangan tangan bergantung, iklan di atas jendela, penumpang lain, pemandangan laut dan rumah lewat di jendela' },
  dalambus: { label: 'Dalam bus', set: 'dalambus', sit: true, duduk: true, P: [[-0.94, 0, 1.45], [-0.5, 0, 1.45]], yaw: 0, noFace: true, lim: [[-1.0, 1.0], [-4, 4]], noCrowd: true, isi: 'di dalam bus kota yang berjalan: kursi merah berbaris, gorden merah, sopir di depan, penumpang lain, jalan kota lewat di jendela' },
  dalammobil: { label: 'Dalam mobil', set: 'dalammobil', sit: true, duduk: true, P: [[-0.38, 0, -0.05], [0.38, 0, -0.05]], yaw: 0, noFace: true, lim: [[-0.5, 0.5], [-0.3, 0.3]], noCrowd: true, isi: 'di dalam mobil yang sedang melaju: sopir memegang setir, penumpang di sebelahnya, dasbor, jalan dan rumah lewat di jendela' },
  halte: { label: 'Halte bus', set: 'halte', sit: false, isi: 'halte beratap biru dengan bangku, rambu BUS HALTE, jalan raya, bus kuning yang datang dan pergi, mobil lewat, pohon, gedung' },
  ...FANTASI_LOKASI,
  ...RUMAH_LOKASI, ...RAKIT_LOKASI, ...PETA_LOKASI,
};
export const PROP_LIST = { bunga: 'vas bunga', kue: 'kue ulang tahun dengan lilin', balon: 'balon warna-warni', gitar: 'gitar', laptop: 'laptop', buku: 'tumpukan buku', sepeda: 'sepeda', payung: 'payung', kado: 'kotak kado', belanja: 'tas belanja', bola: 'bola', koper: 'koper', kucing: 'kucing', anjing: 'anjing', sandal: 'sandal', tanaman: 'tanaman pot', lampu: 'lampu berdiri', meja: 'meja kecil dengan cangkir', lilin: 'lilin menyala', api_unggun: 'api unggun', tenda: 'tenda', piano: 'piano', kipas: 'kipas angin berputar', akuarium: 'akuarium ikan', kardus: 'tumpukan kardus pindahan', motor: 'motor', gerobak: 'gerobak jualan', boneka: 'boneka beruang', tv: 'televisi', lampion: 'lampion merah', angkot: 'angkot Padang yang mencolok', sate_padang: 'gerobak Sate Padang berasap', mobil: 'mobil (darat)', taksi: 'taksi (darat)', pickup: 'mobil pickup (darat)', ambulans: 'ambulans dengan sirene (darat)', bus: 'bus (darat)', truk: 'truk (darat)', becak: 'becak (darat)', kereta: 'kereta api (darat, cocok di stasiun)', perahu: 'perahu kayu (laut)', speedboat: 'speedboat (laut)', jetski: 'jetski (laut)', ferry: 'kapal ferry (laut)', pinisi: 'kapal pinisi (laut)', gedung_kaca: 'gedung pencakar langit kaca (latar)', apartemen: 'gedung apartemen dengan balkon (latar)', rumah_genteng: 'rumah bergenteng merah dengan pagar (latar)', masjid_kubah: 'masjid berkubah hijau dengan menara (latar)', menara_air: 'menara air (latar)', sekolah: 'gedung sekolah dengan bendera (latar)', pabrik: 'pabrik dengan cerobong berasap (latar)', burung: 'kawanan burung terbang (langit)', layangan: 'layang-layang di langit', awan: 'awan bergerak (langit)', kupu: 'kupu-kupu beterbangan', ayam: 'ayam mematuk (darat)', kambing: 'kambing (darat)', sapi: 'sapi (darat)', monyet: 'monyet melompat (darat)', kuda: 'kuda (darat)', bebek: 'bebek berenang (air)', ikan: 'ikan melompat (air)', lumba: 'lumba-lumba melompat (laut)', penyu: 'penyu (pantai/laut)', kapal_layar: 'kapal layar (laut)', transpadang: 'bus kota Trans Padang (darat, transportasi umum Padang)', bendi: 'bendi/kereta kuda tradisional (darat)', kasir: 'meja kasir dengan mesin kasir', etalase: 'etalase kaca berisi dagangan', tong_sampah: 'tong sampah organik/anorganik', lampu_lalu_lintas: 'lampu lalu lintas yang berganti warna', bendera: 'bendera merah putih berkibar', tikar: 'tikar piknik dengan bekal', kursi_roda: 'kursi roda', tabung_gas: 'tabung gas melon', papan_tulis: 'papan tulis putih', rak_buku: 'rak buku penuh buku', kulkas: 'kulkas', pesawat: 'pesawat terbang melintas (udara)', helikopter: 'helikopter melayang (udara)', balon_udara: 'balon udara (udara)', drone: 'drone (udara)', hantu: 'hantu kain putih melayang (horor, lucu-seram)', pocong: 'pocong kartun melompat-lompat (horor)', kuntilanak: 'kuntilanak berbaju putih rambut panjang melayang (horor)', nisan: 'batu nisan', pohon_mati: 'pohon mati tanpa daun (horor)', peti_mati: 'peti mati kayu', labu: 'labu menyala (horor)', jaring_laba: 'sarang laba-laba besar dengan laba-laba', kelelawar: 'kawanan kelelawar terbang berputar (langit malam)', gagak: 'burung gagak bermata merah', boneka_seram: 'boneka seram yang kepalanya menoleh sendiri', lentera: 'lentera menyala', rantai: 'rantai bergantung bergoyang', tengkorak: 'tengkorak', sumur: 'sumur tua', bianglala: 'bianglala berputar penuh lampu (latar)', ring_light: 'ring light konten kreator', kamera_tripod: 'kamera di tripod', mobil_polisi: 'mobil polisi dengan sirene berkedip', mobil_damkar: 'mobil pemadam kebakaran', meja_operasi: 'meja operasi dengan lampu', dumbel: 'dumbel', papan_skor: 'papan skor pertandingan' };
export const SUASANA = { horor: 'horor: sangat gelap, kabut tebal, lampu berkedip, arwah putih samar melintas (cocok malam)', horor_merah: 'horor bulan merah: langit dan kabut kemerahan, bulan merah besar (malam)', mencekam: 'mencekam: redup kebiruan, angin dingin, daun kering beterbangan', cerah: 'cerah biasa', mendung: 'mendung, cahaya redup', gerimis: 'gerimis', hujan: 'hujan', badai: 'badai dengan petir sesekali', kabut: 'berkabut', salju: 'salju turun (fantasi)', daun: 'daun berguguran', kelopak: 'kelopak bunga berjatuhan', kunang: 'kunang-kunang (cocok malam)', pesta: 'lampu hias dan bendera pesta', romantis: 'cahaya merah muda lembut', seram: 'gelap, kabut, cahaya kehijauan', pelangi: 'pelangi di langit (luar ruangan)', bintang: 'langit penuh bintang dan bintang jatuh (malam)', gelembung: 'gelembung sabun beterbangan', debu: 'udara berdebu kecokelatan', emas: 'cahaya keemasan hangat (golden hour)', mistis: 'kabut ungu dan cahaya ajaib' };
export const KEJADIAN = { hantu_hilang: 'hantu menghilang', petir: 'petir menyambar', kembang_api: 'kembang api di langit', konfeti: 'konfeti berhamburan', lampu_padam: 'lampu padam sebentar', hujan_mulai: 'hujan mulai turun', angin: 'angin kencang menerbangkan daun', gempa: 'guncangan/gempa', kilau: 'kilau ajaib', hantu_lewat: 'sosok hantu putih melintas cepat di belakang', lampu_kedip: 'lampu berkedip-kedip seram', bayangan: 'bayangan hitam tinggi muncul sebentar di kejauhan', jeritan: 'kilatan kaget (layar bergetar dan menggelap sesaat)' };
export const SPOTS = LOKASI;
export const POSE = { berdiri: 'berdiri', duduk: 'duduk', datang: 'datang' };
export const TIMES = { morning: 'Pagi', noon: 'Siang', afternoon: 'Sore', sunset: 'Senja', night: 'Malam' };
export const MUSIC = ['warm', 'upbeat', 'sad', 'tense', 'dreamy', 'romantis', 'komedi', 'epik', 'horor', 'lofi', 'tradisional'];
export const INTRO = 5.5;           // establishing seconds before the first line
const OFF = [0.6, 0, 1.0];          // partner offset (verified framing from the reference video)
const EMO_EL = { happy: '[cheerfully]', laugh: '[laughs]', surprised: '[surprised]', sad: '[sad]', angry: '[angry]', thinking: '[thoughtfully]', shy: '[shyly]', awe: '[amazed]', determined: '[confidently]', worried: '[nervously]', smirk: '[playfully]', neutral: '', sleepy: '[sleepily]', love: '[lovingly]', confused: '[confused]', scared: '[scared]', proud: '[proudly]', disgust: '[disgusted]', cry: '[crying]', excited: '[excitedly]', bored: '[bored]' };
const EMO_ID = { happy: 'senang', laugh: 'tertawa', surprised: 'kaget', sad: 'sedih', angry: 'marah', thinking: 'berpikir', shy: 'malu', awe: 'kagum', determined: 'yakin', worried: 'cemas', smirk: 'iseng', neutral: 'santai', sleepy: 'ngantuk', love: 'jatuh cinta', confused: 'bingung', scared: 'takut', proud: 'bangga', disgust: 'jijik', cry: 'menangis', excited: 'bersemangat', bored: 'bosan' };
const ID_EMO = Object.fromEntries(Object.entries(EMO_ID).map(([k, v]) => [v, k]));
const EMOTIONAL = new Set(['sad', 'surprised', 'shy', 'angry', 'awe', 'laugh', 'worried', 'love', 'scared', 'cry', 'disgust', 'excited']);

export const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '') || 'tokoh';
export const syl = (t) => (String(t).toLowerCase().match(/[aiueo]+/g) || []).length;
export const estDur = (t) => Math.min(9, Math.max(1.0, syl(t) * 0.19 + 0.45));
const r2 = (x) => +x.toFixed(2);

// ---------- clean data from Claude / editor ----------
// lampiran: a small TV / board inset that illustrates what a line explains ("tv|🌊|Banjir rendam Padang")
const LAMP_RE = /^\s*(tv|papan|layar|berita)\s*\|/i;
export function lampOf(v) {
  if (!v) return null;
  if (typeof v === 'object') { const j = String(v.judul || v.title || v.teks || v.text || '').trim(); return j ? { jenis: /papan|board/i.test(v.jenis || v.type || '') ? 'papan' : 'tv', ikon: String(v.ikon || v.icon || v.emoji || '').trim().slice(0, 8), judul: j.slice(0, 60) } : null; }
  const f = String(v).split('|').map(x => x.trim()); if (f.length < 2) return null;
  let jenis = 'tv'; if (LAMP_RE.test(f[0] + '|')) jenis = /papan/i.test(f.shift()) ? 'papan' : 'tv';
  const ikon = f.length > 1 ? f.shift() : ''; const judul = f.join(' ').trim();
  return judul ? { jenis, ikon: ikon.slice(0, 8), judul: judul.slice(0, 60) } : null;
}
// Lines may come back from an AI as arrays, objects with Indonesian or English keys, or "Nama: kalimat" strings.
const pick = (o, keys) => { for (const k of keys) if (o[k] != null && o[k] !== '') return o[k]; };
function lineOf(l) {
  if (l == null) return null;
  if (typeof l === 'string') { const m = l.match(/^\s*([^:]{1,30}):\s*(.+)$/); return m ? { who: m[1], text: m[2], act: (m[1].match(/\(([^)]+)\)/) || [])[1] || '' } : null; }
  if (Array.isArray(l)) {
    const v = l.map(x => x == null ? '' : String(x));
    const isEmo = (x) => MOODS.includes(x) || ID_EMO[x], isG = (x) => GEST.includes(x), isK = (x) => KEJADIAN[x];
    const obj = l.slice(1).find(x => x && typeof x === 'object'); const isL = (x) => LAMP_RE.test(x) || (x.split('|').length === 3 && x.length < 80);
    const rest = v.slice(1).filter(x => x !== '[object Object]'); const text = rest.filter(x => !isEmo(x) && !isG(x) && !isK(x) && !isL(x)).sort((a, b) => b.length - a.length)[0] || '';
    // a short extra field after the sentence names who acts a narrated line (["Narator","happy","","kalimat","","","Raka"])
    const act = (v[0].match(/\(([^)]+)\)/) || [])[1] || rest.find(x => x && x !== text && x.length <= 24 && !isEmo(x) && !isG(x) && !isK(x) && !isL(x) && !/\s.*\s/.test(x)) || '';
    return { who: v[0], text, emo: rest.find(isEmo) || '', gesture: rest.find(isG) || '', kejadian: rest.find(isK) || '', lamp: obj || rest.find(isL) || '', act };
  }
  return { who: pick(l, ['who', 'id', 'id_tokoh', 'tokoh', 'nama', 'name', 'speaker', 'karakter', 'character', 'pembicara']), text: pick(l, ['text', 'kalimat', 'dialog', 'dialogue', 'line', 'teks', 'ucapan', 'isi']), emo: pick(l, ['emo', 'emosi', 'emotion', 'mood', 'ekspresi']), gesture: pick(l, ['gesture', 'aksi', 'gerak', 'action', 'gerakan']), kejadian: pick(l, ['kejadian', 'event', 'peristiwa']), lamp: pick(l, ['lamp', 'lampiran', 'ilustrasi', 'inset']), act: pick(l, ['act', 'pelaku', 'peraga', 'diperankan', 'actor']) };
}
// The narrator is not a character on screen: a voice that tells or explains while the characters act it out.
// Lines spoken by "Narator" (or pencerita, dalang, suara latar ...) keep who = NARATOR and carry vo: true.

// where a scene happens, read from its own words (used when the AI gave no place, or kept a street for a scene
// that clearly happens elsewhere)
const SPOT_WORDS = [
  [/naik (kereta|trem|krl|commuter)|(dalam|di) (kereta|trem|gerbong)/, 'dalamkereta'], [/naik bus|(dalam|di) bus\b|naik angkot/, 'dalambus'], [/naik mobil|(dalam|di) mobil|nyetir|menyetir|mobilnya|naik taksi/, 'dalammobil'],
  [/rumah makan|nasi padang|masakan padang|restoran padang|warung padang|lapau nasi/, 'rumahmakan'], [/(depan|gedung|halaman|parkiran|lobi) rumah sakit|\bigd\b|ambulans/, 'rumahsakit'],
  ...RUMAH_KATA, ...RAKIT_KATA, ...FANTASI_KATA,
  [/toko (kue|roti)|bakery|kue ulang tahun|beli kue/, 'tokokue'],
  [/kebun bunga|taman bunga|bunga-bunga|tulip|mawar|gazebo|petak bunga/, 'kebunbunga'], [/ayunan|sakura|pohon (besar )?berbunga|kupu-kupu/, 'ayunan'],
  [/hutan(?! (gelap|angker|seram))|pepohonan|rimba/, 'hutan'], [/sungai|tepi kali|\bkali\b|aliran air|arus air/, 'tepisungai'], [/kolam(?! renang)|danau|bebek|angsa|telaga/, 'kolam'],
  [/bukit|padang rumput|ladang bunga|pegunungan|lereng|perbukitan/, 'padangbunga'], [/pantai|laut|ombak|pasir/, 'pantai'], [/sawah|petani|padi/, 'sawah'],
  [/kampung|desa|pedesaan/, 'kampung'], [/pasar malam/, 'pasarmalam'], [/pasar/, 'pasar'], [/kelas|guru|murid|pelajaran/, 'kelas'], [/lapangan|upacara|main bola/, 'lapangan'],
  [/kantin/, 'kantin'], [/perpustakaan/, 'perpustakaan'], [/dapur|memasak|masak/, 'dapur'], [/kamar|tempat tidur|kasur/, 'kamar'], [/kafe|ngopi|barista/, 'kafe'],
  [/kantor|rapat|bos/, 'kantor'], [/rumah sakit|klinik|dokter|perawat/, 'klinik'], [/stasiun|kereta/, 'stasiun'], [/terminal|bus antarkota/, 'terminal'], [/halte/, 'halte'],
  [/kemah|api unggun|tenda/, 'kemah'], [/masjid|salat|sholat|mengaji/, 'masjiddalam'], [/mal\b|mall|belanja baju/, 'mallindoor'], [/warung|makan siang/, 'warung'],
  [/bioskop|nonton film/, 'bioskop'], [/kolam renang|berenang/, 'kolamrenang'], [/gym|fitness/, 'gym'], [/rumah|ruang tamu/, 'rumah'], [/taman/, 'taman'],
];
// every outdoor place has an inside the characters can walk into (the next scene happens there)
export const DALAM_DARI = {
  stasiun: 'dalamkereta', halte: 'dalambus', terminal: 'dalambus', haltetranspadang: 'dalambus', bandara: 'dalammobil', spbu: 'minimarket', bengkel: 'dalammobil', 'jalan-zebra': 'dalammobil',
  'jalan-kios': 'kafe', 'jalan-toko': 'minimarket', rumahsakit: 'klinik', pasar: 'warung', pasarraya: 'rumahmakan', pasarmalam: 'warung', angkringan: 'warung', malioboro: 'warung', ruko: 'minimarket', gang: 'rumah', kampung: 'rumah', joglo: 'rumah', rumahgadang: 'rumah',
  rumahangker: 'rumahangkerdalam', kantorpolisi: 'kantor', posdamkar: 'kantor', perkantoran: 'kantor', kantorgubernur: 'kantor', balaikota: 'kantor', unand: 'kelas', lapangan: 'kantin', lapanganbasket: 'kantin', gor: 'gym',
  taman: 'kafe', pantai: 'kafe', pantaipadang: 'kafe', lorongpantai: 'kafe', kotatua: 'kafe', mall: 'mallindoor', rooftop: 'kamar', masjidraya: 'masjiddalam', istiqlal: 'masjiddalam', alhakim: 'masjiddalam', kemah: 'kemah', sawah: 'rumah', kolamrenang: 'gym', sekolahmalam: 'sekolahmalam',
};
export const dalamDari = (k) => { const d = DALAM_DARI[k]; return d && LOKASI[d] && d !== k ? d : null; };
export function spotGuess(txt) {
  const t = String(txt || '').toLowerCase(), trig = SPOT_WORDS.find(([re, k]) => re.test(t) && LOKASI[k])?.[1] || '', sc = rakitWorthy(t);
  // a building described in detail that no place has is assembled from the words; a named charming building keeps its place
  if (sc >= 3 && !RAKIT_LOKASI[trig]) return 'rakit';
  if (sc >= 2 && !RAKIT_LOKASI[trig] && !RUMAH_LOKASI[trig] && !FANTASI_LOKASI[trig]) return 'rakit';
  return trig || closestSpot(t);
}   // a building described in detail that no place has: assemble it
// no trigger word matched: pick the place whose description shares the most scene words with the story (a story about
// "jendela kayu, bunga, sungai kecil dan jembatan" lands at the white cottage, not in a city street)
const STOP = new Set('yang dan di ke dari dengan untuk itu ini ada akan juga atau pada sudah belum saja lagi tidak bukan kami kita kamu aku saya dia mereka sangat sekali seperti dalam luar atas bawah oleh para satu dua tiga kecil besar'.split(' '));
const words = (t) => (t.match(/[a-z]{4,}/g) || []).filter(w => !STOP.has(w));
let SPOT_BAG = null;
function closestSpot(t) {
  const ws = new Set(words(t)); if (ws.size < 3) return '';
  if (!SPOT_BAG) SPOT_BAG = Object.entries(LOKASI).map(([k, L]) => [k, new Set(words(((L.label || '') + ' ' + (L.isi || '')).toLowerCase()))]);
  let best = '', bs = 0; for (const [k, bag] of SPOT_BAG) { let sc = 0; for (const w of ws) if (bag.has(w) || bag.has(w.replace(/(nya|kan|an)$/, ''))) sc++; if (sc > bs) { bs = sc; best = k; } }
  return bs >= 3 ? best : '';
}
// how many other people the story puts around the characters: "orang-orang", "warga", "penonton", "ramai" ...
const CROWD_BIG = /kerumunan|penonton|ramai sekali|banyak orang|semua orang|massa|sorak|berdesakan|orang banyak|keramaian|antrean panjang|orang-orang/;
const CROWD = /warga|ramai|pengunjung|penumpang|jamaah|jemaah|pembeli|pedagang|murid-murid|siswa-siswa|teman-teman|rombongan|tetangga|antre|para |orang lain|mereka semua|anak-anak/;
const BUSY = ['pasar', 'pasarmalam', 'stasiun', 'terminal', 'malioboro', 'mall', 'mallindoor', 'bandara', 'pasarraya', 'monas', 'kotatua', 'lapangan', 'kantin', 'halte'];
export function crowdGuess(txt, spot) { const t = String(txt || '').toLowerCase(); if (CROWD_BIG.test(t)) return 10; if (CROWD.test(t)) return 6; return BUSY.includes(spot) ? 3 : 0; }
export const NARATOR = 'narator';
const NAR_RE = /^(narator|narrator|narasi|pencerita|pendongeng|penutur|pembawa cerita|suara latar|suara narator|voice ?-?over|vo|dalang)$/i;
export const isNarator = (raw) => NAR_RE.test(String(raw ?? '').replace(/\(.*?\)|\[.*?\]/g, '').trim());
// match a speaker written as an id, a name, "Naldo (Pendamping)", "RAKA", "Tokoh 2", "B" ...
function whoOf(raw, cast) {
  if (raw == null) return null;
  const r = String(raw).replace(/\(.*?\)|\[.*?\]/g, '').trim(); const sr = slug(r); if (!sr) return null;
  for (const c of cast) if (c.id === r || slug(c.id) === sr || slug(c.name) === sr) return c.id;
  if (NAR_RE.test(r) || sr === NARATOR) return NARATOR;
  for (const c of cast) { const sn = slug(c.name), si = slug(c.id); if (sr.length >= 3 && (sn.startsWith(sr) || sr.startsWith(sn) || si.startsWith(sr) || sr.startsWith(si))) return c.id; }
  for (const c of cast) { const first = slug(String(c.name).split(/\s+/)[0]); if (first.length >= 3 && sr.includes(first)) return c.id; }
  const num = r.match(/^(?:tokoh|karakter|speaker|pemeran)?\s*(\d+)$/i); if (num && cast[+num[1] - 1]) return cast[+num[1] - 1].id;
  if (/^[a-d]$/i.test(r) && cast[r.toLowerCase().charCodeAt(0) - 97]) return cast[r.toLowerCase().charCodeAt(0) - 97].id;
  return null;
}
export function normalize(n) {
  n.scenes = (n.scenes || []).map((s, i) => {
    const tokoh = (Array.isArray(s.tokoh) ? s.tokoh : String(s.tokoh || '').split(',')).map(x => whoOf(x, n.cast)).filter(x => x && x !== NARATOR).filter((x, k, a) => a.indexOf(x) === k);
    const raw = (Array.isArray(s.lines) ? s.lines : Array.isArray(s.dialog) ? s.dialog : Array.isArray(s.dialogue) ? s.dialogue : []).map(lineOf).filter(l => l && String(l.text || '').trim());
    let prev = null; const pool = tokoh.length ? tokoh : n.cast.slice(0, 2).map(c => c.id);
    const lines = raw.map(l => {
      // unknown speaker: alternate with the previous one instead of piling every line on the first character
      let who = whoOf(l.who, n.cast); if (!who) who = pool.find(x => x !== prev) || pool[0]; if (who !== NARATOR) prev = who;
      const emo = String(l.emo || '').toLowerCase(), g = String(l.gesture || ''), kj = String(l.kejadian || '');
      const out = { who, text: String(l.text).trim(), emo: MOODS.includes(emo) ? emo : (ID_EMO[emo] || 'neutral'), gesture: GEST.includes(g) ? g : '', kejadian: KEJADIAN[kj] ? kj : '' }; const lp = lampOf(l.lamp); if (lp) out.lamp = lp;
      if (who === NARATOR) { out.vo = true; const ac = whoOf(l.act, n.cast); if (ac && ac !== NARATOR) out.act = ac; }
      // what the line says happens must be acted out: a physical action in the words wins over a decorative gesture
      const f = inferLine(out.text);
      if (f.gesture && (MOVE.has(f.gesture) || AKSI[f.gesture] || !out.gesture || !(MOVE.has(out.gesture) || AKSI[out.gesture]))) { out.gesture = f.gesture; if (f.at != null) out.gAt = Math.round(f.at * 100) / 100; }
      // a gesture must fit the feeling: no cheering while sad, no waving in the middle of an argument
      if (['cheer', 'laugh', 'wave'].includes(out.gesture) && ['sad', 'angry', 'cry', 'scared', 'worried'].includes(out.emo)) out.gesture = out.emo === 'angry' ? 'crossArms' : 'breath';
      if (out.gesture === 'baca_buku' && f.gesture !== 'baca_buku') out.gesture = '';
      if (f.emo && (out.emo === 'neutral' || f.emo === 'worried' && RIDE_G.has(out.gesture))) out.emo = f.emo;
      if (f.kejadian && !out.kejadian) out.kejadian = f.kejadian;
      if (RIDE_G.has(out.gesture)) out._naik = f.naik || 'motor';
      else if (f.naik && /naik|bonceng|gowes|ngojek/.test(out.text.toLowerCase())) out._naik = f.naik;
      return out;
    });
    const txt = raw.map(l => String(l.text)).join(' ').toLowerCase() + ' ' + String(s.ringkasan || '').toLowerCase();
    const spot = (() => { const own = spotGuess(txt), k = LOKASI[s.spot] ? s.spot : LOKASI[s.lokasi] ? s.lokasi : ''; return !k ? own || 'taman' : /^jalan-/.test(k) && own && !/jalan|trotoar|kota|toko|zebra/.test(txt) ? own : k; })();
    return {
      judul: s.judul || `Adegan ${i + 1}`,
      spot, ...(spot === 'rakit' ? { rakit: s.rakit && typeof s.rakit === 'object' ? s.rakit : parseRakit(txt + ' ' + String(s.lokasiDesc || s.tempat || '').toLowerCase()) } : {}),
      pose: POSE[s.pose] ? s.pose : 'berdiri',
      suasana: SUASANA[s.suasana] && s.suasana !== 'cerah' ? s.suasana : /badai/.test(txt) ? 'badai' : /kehujanan|hujan deras|hujannya/.test(txt) ? 'hujan' : /gerimis/.test(txt) ? 'gerimis' : 'cerah',
      naik: NAIK[s.naik] ? s.naik : (lines.find(l => l._naik)?._naik || ''),
      props: (Array.isArray(s.props) ? s.props : String(s.props || '').split(',')).map(x => String(x).trim().toLowerCase()).filter(x => PROP_LIST[x]).slice(0, 3),
      waktu: TIMES[s.waktu] ? s.waktu : 'morning',
      musik: MUSIC.includes(s.musik) ? s.musik : 'warm',
      hantu: s.hantu === '-' ? '-' : HANTU[s.hantu] ? s.hantu : (hantuOf(txt) || (Array.isArray(s.props) ? s.props : String(s.props || '').split(',')).map(x => String(x).trim().toLowerCase()).map(x => x === 'hantu' ? 'kuntilanak' : x).find(x => HANTU[x]) || ''),
      ramai: s.ramai !== '' && s.ramai != null && Number.isFinite(+s.ramai) ? Math.max(0, Math.min(12, Math.round(+s.ramai))) : null,
      _txt: txt,
      tokoh, lines,
    };
  }).filter(s => s.lines.length);
  // a real place from the map (studio: Lokasi nyata): every outdoor scene happens there; indoor scenes keep their room
  if (n.peta && n.peta.d) {
    const A = n.peta.a || {}, cu = A.suasana?.cuaca, kr = A.suasana?.keramaian;
    for (const s of n.scenes) {
      if (s.lokasiNyata === false || INSIDE.includes(LOKASI[s.spot]?.set)) continue;
      s.spot = 'peta'; delete s.rakit;
      if (s.suasana === 'cerah' && SUASANA[cu] && cu !== 'cerah') s.suasana = cu;
      if (s.ramai == null && Number.isFinite(+kr)) s.ramai = Math.round(+kr * 10);
    }
  } else for (const s of n.scenes) if (s.spot === 'peta') s.spot = 'taman';
  // a scene shows at most two characters; speakers come first, and a third speaker's lines move into the nearest scene with room
  const onStage = (l) => l.who === NARATOR ? l.act : l.who;
  for (const s of n.scenes) {
    const speakers = [...new Set(s.lines.map(onStage).filter(Boolean))];
    s.tokoh = [...speakers, ...s.tokoh.filter(x => !speakers.includes(x))].slice(0, 2);
    if (speakers.length > 2) { const keep = s.tokoh; s.lines = s.lines.map(l => keep.includes(l.who) ? l : l); s.tokoh = keep; s.extra = speakers.slice(2); }
    if (!s.tokoh.length) s.tokoh = [n.cast[0].id];
  }
  // split a scene with three or more speakers into consecutive scenes of two
  const out = [];
  for (const s of n.scenes) {
    if (!s.extra) { out.push(s); continue; }
    let cur = null;
    for (const l of s.lines) {
      const w = onStage(l);
      if (!w) { if (!cur) { cur = { ...s, extra: undefined, tokoh: s.tokoh.slice(0, 1), lines: [] }; out.push(cur); } cur.lines.push(l); continue; }
      if (!cur || (!cur.tokoh.includes(w) && cur.tokoh.length >= 2)) { cur = { ...s, extra: undefined, judul: cur ? s.judul + ' (lanjutan)' : s.judul, pose: cur ? 'berdiri' : s.pose, naik: cur ? '' : s.naik, tokoh: [w], lines: [] }; out.push(cur); }
      if (!cur.tokoh.includes(w)) cur.tokoh.push(w);
      cur.lines.push(l);
    }
  }
  n.scenes = out.map(({ extra, ...s }) => s);
  for (const s of n.scenes) {
    { const W = LOKASI[s.spot]?.waktu; if (W && !W.includes(s.waktu)) s.waktu = W[0]; }   // a night fair or a moonlit fairy valley keeps its own hour
    if (s.ramai == null) s.ramai = crowdGuess((s._txt || '') + ' ' + s.lines.map(l => l.text).join(' '), s.spot);
    delete s._txt;
    const rl = s.lines.find(l => l._naik);
    if (s.naik) {
      if (rl && RIDE_G.has(rl.gesture) && onStage(rl)) s.tokoh = [onStage(rl), ...s.tokoh.filter(x => x !== onStage(rl))];
      if (s.pose === 'duduk') s.pose = 'berdiri';
      if (INSIDE.includes(LOKASI[s.spot].set)) s.spot = 'jalan-kios';
    }
    // running, falling or walking off cannot be played sitting down: the scene stands
    if (s.pose === 'duduk' && s.lines.some(l => ['lari', 'kejar', 'jalan_bareng', 'pergi', 'mendekat', 'jatuh', 'tabrakan', 'rem_blong', 'ngebut', 'jongkok', 'jalan', ...FIGHT].includes(l.gesture))) s.pose = 'berdiri';
    // nobody rides in this scene: vehicle moves fall back to running / falling
    for (const l of s.lines) { delete l._naik; if (!s.naik && RIDE_G.has(l.gesture)) l.gesture = l.gesture === 'ngebut' ? 'lari' : 'jatuh'; }
    // a narrated line is acted by the character it names, else by whoever acted last, else the scene's first character
    let last = s.tokoh[0];
    for (const l of s.lines) {
      if (l.who !== NARATOR) { last = l.who; continue; }
      if (!l.act || !s.tokoh.includes(l.act)) { const named = n.cast.find(c => s.tokoh.includes(c.id) && new RegExp('\\b' + String(c.name).split(/\s+/)[0].replace(/[.*+?^${}()|[\]\\]/g, '') + '\\b', 'i').test(l.text)); l.act = named ? named.id : last; }
    }
  }
  return n;
}

// ---------- editable text form ----------
const nameOf = (n, id) => id === NARATOR ? (n.naratorName || 'Narator') : n.cast.find(c => c.id === id)?.name || id;
export function toText(n) {
  const nm = (id) => nameOf(n, id);
  return n.scenes.map((s, i) => `## ${s.judul} | ${s.spot} | ${s.waktu} | ${s.pose} | ${s.tokoh.map(nm).join(', ')}${' | ' + s.props.join(', ')} | ${s.suasana}${s.naik ? ' | ' + s.naik : ''}${s.hantu && s.hantu !== '-' ? ' | hantu:' + s.hantu : ''}\n` + s.lines.map(l => `${nm(l.who)}: [${EMO_ID[l.emo] || 'santai'}${l.gesture ? ', ' + l.gesture : ''}${l.kejadian ? ', !' + l.kejadian : ''}] ${l.text}${l.lamp ? ` {${l.lamp.jenis}|${l.lamp.ikon}|${l.lamp.judul}}` : ''}`).join('\n')).join('\n\n');
}
export function fromText(txt, n) {
  const scenes = []; let cur = null;
  for (const raw of txt.split('\n')) {
    const ln = raw.trim(); if (!ln) continue;
    if (ln.startsWith('##')) { const f0 = ln.slice(2).split('|').map(x => x.trim()); const hf = f0.find(x => /^hantu\s*:/i.test(x)); const f = f0.filter(x => x !== hf); const [j, spot, waktu] = f; const pose = POSE[f[3]] ? f[3] : 'berdiri'; const tok = POSE[f[3]] ? f[4] : f[3]; const props = (POSE[f[3]] ? f[5] : f[4]) || ''; const suasana = (POSE[f[3]] ? f[6] : f[5]) || 'cerah'; const naik = (POSE[f[3]] ? f[7] : f[6]) || ''; cur = { judul: j, spot, waktu, pose, props, suasana, naik, hantu: hf ? hf.split(':')[1].trim() : undefined, tokoh: (tok || '').split(',').map(x => x.trim()).filter(Boolean), lines: [] }; scenes.push(cur); continue; }
    const m = ln.match(/^([^:]{1,30}):\s*(?:\[([^\]]*)\])?\s*(.+)$/); if (!m) continue;
    if (!cur) { cur = { judul: 'Adegan 1', tokoh: [], lines: [] }; scenes.push(cur); }
    const tags = (m[2] || '').split(',').map(x => x.trim()); const kej = (tags.find(x => x.startsWith('!')) || '').slice(1); const [emo, gesture] = tags.filter(x => !x.startsWith('!'));
    let body = m[3], lamp = ''; const lm = body.match(/\s*\{([^{}]*\|[^{}]*)\}\s*$/); if (lm) { lamp = lm[1]; body = body.slice(0, lm.index); }
    cur.lines.push({ who: m[1].trim(), text: body, lamp, emo: ID_EMO[emo] || emo || 'neutral', gesture: gesture || '', kejadian: kej });
  }
  return normalize({ ...n, scenes });
}

// ---------- voice scripts ----------
export function voiceText(n, kind) {
  const nm = (id) => nameOf(n, id);
  const lines = n.scenes.flatMap(s => s.lines);
  if (kind === 'eleven') return lines.map(l => `${nm(l.who)}: ${EMO_EL[l.emo] ? EMO_EL[l.emo] + ' ' : ''}${l.text}`).join('\n');
  return lines.map(l => `${nm(l.who)}: (${EMO_ID[l.emo]}) ${l.text}`).join('\n');
}
// one character's lines only, in script order, one sentence per paragraph (for one audio file per character)
export function voiceTextFor(n, id, kind) {
  const lines = n.scenes.flatMap(s => s.lines).filter(l => l.who === id);
  return lines.map(l => kind === 'eleven' ? `${EMO_EL[l.emo] ? EMO_EL[l.emo] + ' ' : ''}${l.text}` : `(${EMO_ID[l.emo]}) ${l.text}`).join('\n\n');
}
// everyone who needs a voice, in order of first line (the narrator included when the script has one)
export const speakersOf = (n) => [...new Set(n.scenes.flatMap(s => s.lines.map(l => l.who)))];
export const lineCount = (n) => n.scenes.reduce((a, s) => a + s.lines.length, 0);

// ---------- timing ----------
export function estimateTiming(n) {
  const out = []; let t = 0;
  const K = n.kata;   // story kata-kata: words stay on screen long enough to be read and felt
  n.scenes.forEach((s, si) => { if (si) t += K ? 1.8 : 1.2; s.lines.forEach(l => { const d = K ? Math.min(12, estDur(l.text) * 1.5 + 1.2) : estDur(l.text); out.push({ t: r2(t), dur: r2(d) }); t += d + (K ? 1.0 : 0.45); }); });
  return out;
}

// split one voice track into N lines at the N-1 longest pauses (same rule as tools/prepare.py)
// ---------- matching a recording to the script ----------
const sylW = (t) => 1 + syl(String(t || '').replace(/\[[^\]]*\]/g, ''));
// Cut a recording of N lines. With the lines' texts, choose the pauses whose cuts give pieces as long as each sentence
// should be (by syllables) while preferring real long pauses; without texts, the N-1 longest pauses.
export function splitVoice(env, hop, N, texts) {
  let peak = 0; for (const v of env) peak = Math.max(peak, v);
  const sorted = [...env].sort((a, b) => a - b); const floor = sorted[Math.floor(sorted.length * 0.1)] || 0;
  const thr = Math.max(peak * 0.06, floor * 2.5, 1e-4);
  const on = env.map(v => v > thr);
  let first = on.indexOf(true), last = on.lastIndexOf(true);
  if (first < 0) return null;
  const gaps = []; let i = first;
  while (i <= last) { if (!on[i]) { let j = i; while (j <= last && !on[j]) j++; gaps.push({ a: i, b: j, len: j - i }); i = j; } else i++; }
  const minGap = Math.round(0.08 / hop);
  const cand = gaps.filter(g => g.len >= minGap);
  let pick;
  if (texts && texts.length === N && N > 1 && cand.length >= N - 1) {
    const w = texts.map(sylW), W = w.reduce((a, b) => a + b, 0);
    // compare speaking time only (pauses left out) with each sentence's syllables
    const onC = new Int32Array(env.length + 1); for (let q = 0; q < env.length; q++) onC[q + 1] = onC[q] + (on[q] ? 1 : 0);
    const speech = onC[last + 1] - onC[first];
    const E = w.map(x => x / W * speech);
    const G = cand.length, cum = [0]; for (let k = 0; k < N; k++) cum.push(cum[k] + E[k]);
    const segCost = (a, b, k) => { const d = onC[b] - onC[a], e = E[k]; const r = (d - e) / (e + 0.3 / hop); return 25 * r * r; };
    const gapGain = (g) => Math.log(1 + g.len * hop / 0.08);
    // D[k][j]: best cost with line k ending at candidate pause j
    const INF = 1e18, D = Array.from({ length: N - 1 }, () => new Float64Array(G).fill(INF)), B = Array.from({ length: N - 1 }, () => new Int32Array(G).fill(-1));
    // keep each cut near where the text says it should fall (the band keeps this fast for long scripts)
    const span = last + 1 - first, band = (k, j) => Math.abs((cand[j].a - first) / span - cum[k + 1] / cum[N]) < 0.25;
    for (let j = 0; j < G; j++) if (band(0, j)) D[0][j] = segCost(first, cand[j].a, 0) - gapGain(cand[j]);
    for (let k = 1; k < N - 1; k++) for (let j = k; j < G; j++) {
      if (!band(k, j)) continue;
      let best = INF, bi = -1; const gj = cand[j];
      for (let q = j - 1; q >= k - 1 && q >= j - 60; q--) { const v = D[k - 1][q]; if (v >= INF) continue; const c = v + segCost(cand[q].b, gj.a, k); if (c < best) { best = c; bi = q; } }
      if (bi >= 0) { D[k][j] = best - gapGain(gj); B[k][j] = bi; }
    }
    let bestJ = -1, best = INF;
    for (let j = N - 2; j < G; j++) { const v = D[N - 2][j]; if (v >= INF) continue; const c = v + segCost(cand[j].b, last + 1, N - 1); if (c < best) { best = c; bestJ = j; } }
    if (bestJ >= 0) { pick = []; let j = bestJ; for (let k = N - 2; k >= 0; k--) { pick.unshift(cand[j]); j = B[k][j]; } }
  }
  if (!pick) pick = cand.slice().sort((x, y) => y.len - x.len).slice(0, N - 1).sort((x, y) => x.a - y.a);
  const segs = []; let st = first;
  for (const g of pick) { segs.push([st, g.a]); st = g.b; }
  segs.push([st, last + 1]);
  // fewer pauses than lines: split the longest segments in proportion
  while (segs.length < N) { let k = 0; segs.forEach((x, q) => { if (x[1] - x[0] > segs[k][1] - segs[k][0]) k = q; }); const [a, b] = segs[k]; const m = Math.round((a + b) / 2); segs.splice(k, 1, [a, m], [m, b]); }
  return { matched: pick.length === N - 1, found: cand.length + 1, lines: segs.map(([a, b]) => ({ t: r2(a * hop), dur: r2((b - a) * hop), env: Array.from(env.slice(a, b), v => r2(Math.min(1, Math.sqrt(v / peak) * 1.25))) })) };
}
// Align words heard in the recording (speech recognition, with times) to the script's lines.
// Returns [{t, dur}] per line, or null when too little matched.
const normW = (w) => String(w).toLowerCase().replace(/[^a-z0-9]/g, '');
function lev(a, b) { if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n); let p = Array.from({ length: n + 1 }, (_, j) => j); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
export function alignWords(texts, words) {
  const S = []; texts.forEach((t, li) => String(t).replace(/\[[^\]]*\]/g, ' ').split(/\s+/).map(normW).filter(Boolean).forEach(w => S.push({ w, li })));
  const T = words.map(x => ({ w: normW(x.word ?? x.text), s: x.start, e: x.end })).filter(x => x.w);
  const n = S.length, m = T.length; if (!n || !m) return null;
  const sub = (a, b) => { if (a === b) return 0; const d = lev(a, b) / Math.max(a.length, b.length); return d <= 0.34 ? 0.35 : d <= 0.5 ? 0.8 : 1.3; };
  const tb = new Uint8Array((n + 1) * (m + 1)); let prev = new Float32Array(m + 1), curr = new Float32Array(m + 1);
  for (let j = 0; j <= m; j++) { prev[j] = j * 0.9; tb[j] = 2; }
  for (let i = 1; i <= n; i++) {
    curr[0] = i; tb[i * (m + 1)] = 1;
    for (let j = 1; j <= m; j++) {
      const d = prev[j - 1] + sub(S[i - 1].w, T[j - 1].w), u = prev[j] + 1, l = curr[j - 1] + 0.9;
      if (d <= u && d <= l) { curr[j] = d; tb[i * (m + 1) + j] = 0; } else if (u <= l) { curr[j] = u; tb[i * (m + 1) + j] = 1; } else { curr[j] = l; tb[i * (m + 1) + j] = 2; }
    }
    [prev, curr] = [curr, prev];
  }
  const hit = new Int32Array(n).fill(-1), good = new Uint8Array(n); let i = n, j = m;
  while (i > 0 || j > 0) { const d = tb[i * (m + 1) + j]; if (i > 0 && j > 0 && d === 0) { hit[i - 1] = j - 1; good[i - 1] = sub(S[i - 1].w, T[j - 1].w) < 1 ? 1 : 0; i--; j--; } else if (i > 0 && (d === 1 || j === 0)) i--; else j--; }
  const L = texts.length, out = Array.from({ length: L }, () => ({ s: Infinity, e: -Infinity, ok: 0, n: 0, w: [] }));
  for (let k = 0; k < n; k++) { const o = out[S[k].li]; o.n++; if (hit[k] >= 0) { const t = T[hit[k]]; if (good[k]) o.ok++; o.s = Math.min(o.s, t.s); o.e = Math.max(o.e, t.e); o.w.push([t.s, t.e]); } else o.w.push(null); }
  const okRatio = out.reduce((a, o) => a + o.ok, 0) / n; if (okRatio < 0.45) return null;
  // lines that were not heard at all: place them in the gap between their neighbours, by syllables
  for (let k = 0; k < L; k++) if (!(out[k].ok && out[k].e > out[k].s)) out[k].s = NaN;
  for (let k = 0; k < L; k++) {
    if (!isNaN(out[k].s)) continue; let a = k; while (a < L && isNaN(out[a].s)) a++;
    const from = k ? out[k - 1].e : (T[0]?.s ?? 0), to = a < L ? out[a].s : (T[m - 1]?.e ?? from + 2);
    const ws = []; for (let q = k; q < a; q++) ws.push(sylW(texts[q])); const W = ws.reduce((x, y) => x + y, 0); let at = from;
    for (let q = k; q < a; q++) { const d = Math.max(0.3, (to - from) * ws[q - k] / W); out[q].s = at; out[q].e = at + d; at += d; }
    k = a - 1;
  }
  for (let k = 1; k < L; k++) if (out[k].s < out[k - 1].e) out[k].s = out[k - 1].e;
  return out.map(o => { const dur = Math.max(0.3, o.e - o.s); return { t: r2(o.s), dur: r2(dur), words: o.w.some(Boolean) ? o.w.map(x => x ? [r2(Math.max(0, x[0] - o.s)), r2(Math.min(dur, x[1] - o.s))] : null) : null }; });
}
// Times of each displayed word of a line, relative to the line's start: from speech recognition when known
// (matched words), otherwise spread by syllables over the line's length. Returns [{w, s, e}].
export function wordTimes(text, dur, known) {
  const toks = String(text || '').replace(/\[[^\]]*\]/g, ' ').split(/\s+/).filter(Boolean);
  const real = toks.map(t => !!normW(t)); const nReal = real.filter(Boolean).length;
  const w = toks.map(t => Math.max(1, syl(t)) + (/[,.!?…]$/.test(t) ? 0.6 : 0)), W = w.reduce((a, b) => a + b, 0) || 1;
  let at = 0; const est = toks.map((t, i) => { const d = dur * w[i] / W; const r = [at, at + d * 0.92]; at += d; return r; });
  let ki = 0; const out = toks.map((t, i) => { let r = est[i]; if (real[i]) { const k = known && known.length === nReal ? known[ki] : null; if (k) r = k; ki++; } return { w: t, s: r[0], e: r[1] }; });
  for (let i = 1; i < out.length; i++) if (out[i].s < out[i - 1].s) out[i].s = out[i - 1].s;
  return out;
}

function synthEnv(text, dur) {
  const n = Math.round(dur * 100), rate = Math.max(2.5, syl(text) / dur); const e = [];
  for (let k = 0; k < n; k++) { const x = k / 100; e.push(r2(Math.min(1, Math.abs(Math.sin(Math.PI * rate * x)) * (0.55 + 0.35 * Math.sin(x * 7.1)) + 0.1))); }
  return e;
}

// ---------- build all segments (one per scene) on a single global clock ----------
// Each scene opens with its own lead-in (arrival or establishing look); the voice track
// is played per scene window [a0, a1], paused during lead-ins, so lines stay in sync.
export function buildSegments(n, timing, castSpecs) {
  const segs = []; let k = 0, G = 0;
  const flat = []; n.scenes.forEach((s, si) => s.lines.forEach((l, li) => flat.push({ si, li, ...timing[k++] })));
  n.scenes.forEach((s, si) => {
    const mine = flat.filter(x => x.si === si);
    const prev = flat.filter(x => x.si === si - 1).pop(), next = flat.find(x => x.si === si + 1);
    const first = mine[0], last = mine[mine.length - 1];
    const a0 = Math.max(prev ? prev.t + prev.dur + 0.05 : 0, first.t - 0.25);
    const a1 = Math.min(next ? next.t - 0.05 : 1e9, last.t + last.dur + 0.3);
    const lead = s.pose === 'datang' ? 4.4 : LOKASI[s.spot]?.look ? 3.2 : si === 0 ? 2.4 : 1.8;
    const dur = r2(lead + (a1 - a0) + 0.9);
    const local = mine.map(x => ({ ...s.lines[x.li], t: r2(lead + x.t - a0), dur: x.dur, env: x.env, words: x.words || null }));
    segs.push({ start: r2(G), dur, lead, a0: r2(a0), a1: r2(a1), script: compileScene(n, s, si, local, dur, castSpecs) });
    G += dur;
  });
  return segs;
}

function yawTo(a, b) { return r2(Math.atan2(b[0] - a[0], b[2] - a[2]) * 180 / Math.PI); }

// how the one who listens reacts to what is said (reading the situation, not a fixed rhythm)
const RE_HI = /\b(halo|hai|hei|assalamu|selamat (pagi|siang|sore|malam)|apa kabar)\b/, RE_BYE = /\b(dadah|sampai jumpa|duluan ya|pamit|daah)\b/, RE_THX = /makasih|terima kasih|thanks/;
const RE_SORRY = /\bmaaf\b|\bmaafin\b/, RE_JOKE = /haha|wkwk|hehe|lucu|bercanda/, RE_SCARE = /hantu|awas|tolong|lihat itu|di belakang|apa itu|siapa itu/;
function react(l, who, other, k, T) {
  const x = ' ' + String(l.text || '').toLowerCase() + ' ', e = l.emo, mid = r2(l.t + l.dur * 0.55), end = r2(l.t + l.dur - 0.2);
  const g = (name, t, dur = 1.2) => T.push({ t, who: other, do: 'gesture', name, dur }), m = (mood, t, dur) => T.push({ t, who: other, do: 'mood', mood, dur: r2(dur) });
  if (RE_SCARE.test(x) || e === 'scared') { m('scared', r2(l.t + 0.3), l.dur + 1.2); g('lookUp', r2(l.t + 0.3), 1.0); return; }
  if (RE_HI.test(x) || RE_BYE.test(x)) { T.push({ t: r2(l.t + 0.6), who: other, do: 'wave', hand: 'R', dur: 1.3 }); m('happy', r2(l.t + 0.4), l.dur + 0.8); return; }
  if (RE_THX.test(x)) { g('nod', mid, 1.0); m('happy', mid, l.dur); return; }
  if (RE_JOKE.test(x) || e === 'laugh') { m('laugh', mid, l.dur * 0.6 + 1); g('laugh', mid, 1.3); return; }
  if (e === 'angry') { m(k % 2 ? 'worried' : 'scared', r2(l.t + 0.4), l.dur + 0.6); g(k % 2 ? 'shrug' : 'breath', mid, 1.2); return; }
  if (e === 'sad' || e === 'cry' || RE_SORRY.test(x)) { m('worried', r2(l.t + 0.4), l.dur + 1); g('tilt', mid, 1.6); return; }
  if (e === 'surprised' || e === 'excited' || /\!\s*$/.test(String(l.text))) { m('surprised', r2(l.t + 0.3), Math.min(2, l.dur)); return; }
  if (/\?\s*$/.test(String(l.text))) { g('think', end, 1.3); return; }   // a question: the other one thinks before answering
  if (e === 'love' || e === 'shy') { m('shy', mid, l.dur); return; }
  if (k % 2 === 1) g('nod', mid, 0.9);   // otherwise an occasional nod that they are listening
}

// people around the characters: groups that chat, people passing by, or an audience watching
const FIG = [
  ['dimas', 'm'], ['nadia', 'f'], ['bayu', 'm'], ['linda', 'f'], ['aisyah', 'f'], ['friend', 'm'], ['ibu', 'f'], ['kelvin', 'm'], ['girl', 'f'], ['naldo', 'm'], ['joni', 'm'], ['dinda', 'f'], ['adit', 'm'], ['ijah', 'f'], ['jefri', 'm'], ['nadia', 'f'],
];
const FIG_TOP = ['#e8e4dc', '#2a2a2e', '#7a8fa8', '#c95a4a', '#6b8f5a', '#e0b84a', '#8a5a9a', '#3a5a8a', '#d98aa0', '#f2efe8', '#5a4a3a', '#2f6b6b'];
const FIG_BOT = ['#2a2d36', '#3a4a6a', '#5a5048', '#1f1f24', '#8a7a66', '#4a5a7a', '#e8e4dc'];
function addCrowd(cast, T, n, ctr, o) {
  const r = (() => { let x = o.seed * 9301 + 49297; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); })();
  const watch = o.watch, ids = [];
  const spotOK = (p) => o.room ? true : Math.hypot(p[0] - ctr[0], p[2] - ctr[2]) > 2.4;
  // behind the characters as the cameras see them: along each shot's line of sight, inside its narrow 9:16 frame
  const V = o.views && o.views.length ? o.views : [{ o: [ctr[0], ctr[2]], v: [0, -1], d: 4 }]; let vi = 0;
  const place = (R0, R1, back) => { for (let k = 0; k < 30; k++) { const R = R0 + r() * (R1 - R0); let p; if (back) { const w = V[(vi++) % V.length], lat = (r() - 0.5) * 2 * 0.16 * (R + w.d); p = o.clampP([w.o[0] + w.v[0] * R - w.v[1] * lat, 0, w.o[1] + w.v[1] * R + w.v[0] * lat]); } else { const a = r() * Math.PI * 2; p = o.clampP([ctr[0] + Math.sin(a) * R, 0, ctr[2] - Math.cos(a) * R]); } if (spotOK(p) && ids.every(id => Math.hypot(cast[id].start[0] - p[0], cast[id].start[2] - p[2]) > 0.8)) return p; } return null; };
  let i = 0, group = [];
  while (i < n) {
    const [preset, sex] = FIG[(o.seed + i * 5) % FIG.length], id = 'figuran' + (i + 1);
    const outfit = { top: { color: FIG_TOP[Math.floor(r() * FIG_TOP.length)] }, bottom: { color: FIG_BOT[Math.floor(r() * FIG_BOT.length)] }, acc: [] };
    const walker = !watch && !o.room && r() < 0.35;
    let start, path = null;
    if (walker) {   // crosses the place behind the characters
      const w = V[(vi++) % V.length], R = 3.5 + r() * 4, dir = r() < 0.5 ? 1 : -1, cx = w.o[0] + w.v[0] * R, cz = w.o[1] + w.v[1] * R, px = -w.v[1], pz = w.v[0], half = 0.25 * (R + w.d) + 2;
      start = o.clampP([cx - px * dir * half, 0, cz - pz * dir * half]); path = [o.clampP([cx + px * dir * half * 1.6, 0, cz + pz * dir * half * 1.6])];
    } else start = o.room ? place(1.6, 2.6, false) : place(watch ? 3.2 : 2.8, watch ? 6 : 7.5, !watch && r() < 0.9);
    if (!start) break;
    cast[id] = { preset, outfit, start, yaw: 0, headphonesOn: false, figuran: true }; ids.push(id);
    if (walker) { T.push({ t: r2(r() * 2), who: id, do: 'walk', path }); }
    else if (watch) { cast[id].yaw = yawTo(start, ctr); T.push({ t: 0.2, who: id, do: 'face', target: o.main[i % o.main.length] }); for (let t = 1.5 + r() * 2; t < o.D - 1; t += 3 + r() * 4) T.push({ t: r2(t), who: id, do: 'gesture', name: r() < 0.5 ? 'cheer' : r() < 0.5 ? 'laugh' : 'nod', dur: 1.4 }); }
    else {
      // small groups of two or three face each other and chat
      group.push(id); if (group.length === 1) group.c = start;
      else { const p = o.clampP([group.c[0] + (r() - 0.5) * 1.6, 0, group.c[2] + (r() - 0.5) * 1.6]); cast[id].start = p; }
      if (group.length >= 2 && (r() < 0.5 || group.length === 3)) { const g = group.slice(); g.forEach((a, k) => { const b = g[(k + 1) % g.length]; cast[a].yaw = yawTo(cast[a].start, cast[b].start); T.push({ t: 0.1, who: a, do: 'face', target: b }); for (let t = 1 + r() * 3; t < o.D - 1; t += 2.5 + r() * 4) T.push({ t: r2(t), who: a, do: 'gesture', name: ['nod', 'laugh', 'think', 'shrug', 'tilt'][Math.floor(r() * 5)], dur: 1.3 }); }); group = []; }
    }
    i++;
  }
  if (group.length === 1) { const a = group[0]; cast[a].yaw = yawTo(cast[a].start, ctr); }
  return ids;
}
export function compileScene(n, s, si, lines, D, castSpecs) {
  const L = LOKASI[s.spot], ids = s.tokoh, two = ids.length === 2;
  // narration: a narrator's line (or every line of a voice-over script, n.vo) never moves anyone's lips; the character
  // it is about acts out what is being told instead
  lines = lines.map(l => l.who === NARATOR ? { ...l, who: ids.includes(l.act) ? l.act : ids[0], vo: true, by: NARATOR } : n.vo ? { ...l, vo: true } : l);
  let nv = 0;
  lines = lines.map(l => !l.vo || l.gesture ? l : { ...l, gesture: (nv++) % 3 === 1 && s.pose !== 'duduk' ? 'jalan' : ['lookUp', 'think', 'tilt', 'breath', 'nod'][nv % 5] });
  // where people may move in this place: rooms keep them off the walls and furniture, alleys and bridges run along z,
  // and around a landmark (always on the +x side) they move away from it instead of into it
  const FLIP = L.look ? -1 : 1, ALONG_Z = ['gang', 'jembatan'].includes(L.set);
  const ROOM = INSIDE.includes(L.set) || ['rumahmakan', 'miepedas', 'mallindoor'].includes(L.set);
  const LIM = L.lim ? L.lim : ROOM ? [[-2.3, 2.3], [-2.3, 2.3]] : L.set === 'gang' ? [[-2.1, 2.1], [-22, 22]] : L.set === 'jembatan' ? [[-1.3, 1.3], [-17, 17]] : L.set === 'padepokan' ? [[-3, 3], [-3, 3]] : L.set === 'haltetranspadang' ? [[-25, 3.6], [-8, 3.8]] : [[-40, 40], [-40, 40]];
  const clampP = (p) => [r2(Math.min(LIM[0][1], Math.max(LIM[0][0], p[0]))), 0, r2(Math.min(LIM[1][1], Math.max(LIM[1][0], p[2])))];
  const city = L.set === 'city';
  const sit = (s.pose === 'duduk' || L.duduk) && L.sit;
  const ride = !sit && s.naik ? s.naik : '';
  const A = city ? L.A : sit ? [-0.39, 0, -0.65] : [-0.3, 0, -0.5];
  const off = sit ? [0.78, 0, 1.3] : ride ? [0.35, 0, 1.5] : OFF;
  const P = L.P ? L.P.map(p => p.slice()) : [A, [A[0] + off[0], 0, A[2] + off[2]]];
  const a = ids[0], b = ids[1];
  const cast = {};
  ids.forEach((id, i) => {
    const c = castSpecs[id];
    cast[id] = { preset: c.preset, outfit: c.outfit, start: P[i], yaw: L.yaw != null ? L.yaw : ride && i === 0 ? 90 * FLIP : two ? yawTo(P[i], P[1 - i]) : (city ? 0 : 35), headphonesOn: false };
  });
  const T = [], shots = [];
  const first = lines[0]?.t ?? 3;
  const HH = 0.1;
  const shot = (o) => shots.push(Object.assign({ handheld: HH, push: 0.05 }, o));
  const inside = !city;
  // opening: an establishing look at the place, or the arrival of the first speaker
  if (ride) {
    // the first character rides in on the vehicle (or sits on it parked) and stays on it while talking
    if (s.pose === 'datang') { cast[a].start = [A[0] - 9 * FLIP, 0, A[2]]; T.push({ t: 0, who: a, do: 'ride', vehicle: ride, path: [A], dur: D + 5 }); shot({ t: 0, cam: 'full', subject: a, angle: 70, dist: 4.2, push: 0.05 }); }
    else { T.push({ t: -1, who: a, do: 'ride', vehicle: ride, dur: D + 5 }); shot({ t: 0, cam: 'wide', subject: a, angle: 60, dist: inside ? 4.0 : 6.5, height: inside ? 1.8 : 2.2, push: 0.16 }); }
    if (two) T.push({ t: 0, who: b, do: 'face', target: a });
  } else if (s.pose === 'datang' && first > 2.6 && !L.duduk) {
    const walker = lines[0]?.who || a;
    const k = ids.indexOf(walker), dest = P[Math.max(0, k)];
    cast[walker].start = ROOM ? [dest[0] - 0.3, 0, Math.max(LIM[1][0], dest[2] - 1.8)] : [dest[0] - 0.4, 0, dest[2] - 3.6]; cast[walker].yaw = 0;
    T.push({ t: 0, who: walker, do: 'walk', path: [dest] });
    if (two) { const other = walker === a ? b : a; T.push({ t: Math.max(0.3, first - 2.4), who: other, do: 'face', target: walker }); T.push({ t: Math.max(0.3, first - 2.0), who: other, do: 'wave', hand: 'R', dur: 1.3 }); T.push({ t: Math.max(0.3, first - 1.2), who: walker, do: 'face', target: other }); }
    else T.push({ t: Math.max(0.3, first - 1.0), who: walker, do: 'face', target: 'camera' });
    shot({ t: 0, cam: 'full', subject: walker, angle: 25, dist: 3.6, push: 0.1 });
  } else {
    if (two && !L.noFace) { T.push({ t: 0, who: a, do: 'face', target: b }); T.push({ t: 0, who: b, do: 'face', target: a }); }
    if (L.look) {
      // establishing shot that frames the place's landmark, with the characters in the foreground
      const C0 = two ? [(P[0][0] + P[1][0]) / 2, (P[0][2] + P[1][2]) / 2] : [P[0][0], P[0][2]];
      let dx = L.look[0] - C0[0], dz = L.look[2] - C0[1]; const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
      const back = L.lookBack ?? Math.min(len * 0.6, 4) + 2.5, h = L.lookH || 1.5, end = Math.max(1.6, (lines[0]?.t ?? 3) + 0.4);
      const sd = L.lookSide || 1.5; const p0 = [r2(C0[0] - dx * back - dz * sd), h, r2(C0[1] - dz * back + dx * sd)], p1 = [r2(p0[0] + dx * 0.9), h + 0.15, r2(p0[2] + dz * 0.9)];
      const tg = [L.look[0], L.look[1] * 0.75, L.look[2]];
      shot({ t: 0, cam: 'custom', handheld: 0.05, keys: [{ t: 0, pos: p0, tgt: tg, fov: 58 }, { t: end, pos: p1, tgt: tg, fov: 54 }], free: true });
    } else shot({ t: 0, cam: 'wide', subject: a, angle: two ? -35 : 20, dist: inside ? 4.0 : 6.5, height: inside ? 1.8 : 2.2, push: 0.16 });
  }
  if (sit) ids.forEach(id => T.push({ t: -1, who: id, do: 'sit', dur: D + 3 }));
  if (n.narasi && !n.vo && !two) T.push({ t: r2(Math.max(0, (lines[0]?.t ?? 1) - 0.8)), who: a, do: 'face', target: 'camera' });   // narrator talks to the viewer
  const side = (who) => who === a ? (ride ? -40 : 30) : -25;
  let lastCut = 0, k = 0, curSubj = null;
  const cur = {}; ids.forEach((id, i) => cur[id] = P[i].slice());
  const xev = [], busy = {};
  const add3 = (p, d) => { const dx = d[0] * FLIP, dz = d[2]; return clampP(ALONG_Z ? [p[0] + dz * 0.3, 0, p[2] + dx] : [p[0] + dx, 0, p[2] + dz]); };
  for (const l of lines) {
    const who = l.who, other = two ? (who === a ? b : a) : null;
    const g = ride && who === a && ['lari', 'kejar', 'jalan_bareng', 'pergi'].includes(l.gesture) ? 'ngebut' : l.gesture, t1 = r2(l.t + (l.gAt != null ? Math.max(0, l.gAt * l.dur - 0.25) : 0)), free = (id) => !(busy[id] > t1);   // the body moves when the word is spoken
    // ---- physical scene actions: the body really does what the line says ----
    let acted = false;
    if (ADEGAN[g] && (!sit || g === 'tunjuk' || g === 'kaget')) {
      const rider = ride ? a : null;
      if (RIDE_G.has(g) && rider) {
        const dist = g === 'ngebut' ? 8 : 10, end = add3(cur[rider], [dist, 0, 0]);
        T.push({ t: r2(t1), who: rider, do: 'ride', vehicle: ride, path: [end], speed: 8.5, dur: D + 5 });
        T.push({ t: r2(t1), who: rider, do: 'mood', mood: g === 'ngebut' ? 'determined' : 'worried', dur: r2(l.dur + 2.5) });
        const arrive = r2(t1 + dist / 8.5 + 0.7);
        shot({ t: r2(t1), cam: 'full', subject: rider, angle: 75, dist: 5.2, height: 1.1, handheld: 0.25, push: 0.02 });
        if (g !== 'ngebut') { xev.push({ t: arrive, k: 'gempa' }); T.push({ t: arrive, who: rider, do: 'mood', mood: 'surprised', dur: 2.2 }); T.push({ t: r2(arrive + 0.1), who: rider, do: 'gesture', name: 'shrug', dur: 1.2 }); shot({ t: arrive, cam: 'medium', subject: rider, angle: -45, dist: 2.4, handheld: 0.6, push: 0.03 }); }
        if (other) { const dest = add3(end, [-1.3, 0, 1.3]); T.push({ t: r2(t1 + 0.5), who: other, do: 'run', path: [dest] }); T.push({ t: r2(t1 + 0.5), who: other, do: 'mood', mood: 'worried', dur: r2(l.dur + 3) }); T.push({ t: r2(arrive + 1.4), who: other, do: 'face', target: rider }); cur[other] = dest; busy[other] = arrive + 1.4; }
        cur[rider] = end; busy[rider] = arrive; lastCut = arrive; curSubj = rider; acted = true;
      } else if ((g === 'lari' || g === 'kejar' || g === 'jalan_bareng' || g === 'pergi') && free(who)) {
        const run = g !== 'jalan_bareng' && g !== 'pergi', dist = run ? 6 : 4, dir = (k % 2 ? -1 : 1);
        const end = add3(cur[who], [dir * dist, 0, run ? 1 : 0.6]);
        T.push({ t: r2(t1 + 0.1), who, do: run ? 'run' : 'walk', path: [end] });
        shot({ t: r2(t1), cam: 'full', subject: who, angle: 70 * dir, dist: run ? 4.6 : 3.6, height: 1.2, handheld: run ? 0.3 : 0.12, push: 0.03 });
        const tt = r2(t1 + 0.1 + dist / (run ? 3 : 1.25) + 0.6);
        if (other && g !== 'pergi') { const dest = add3(end, [-dir * 1.0, 0, 0.9]); T.push(ride && other === a ? { t: r2(t1 + 0.5), who: other, do: 'ride', vehicle: ride, path: [dest], speed: 4, dur: D + 5 } : { t: r2(t1 + (g === 'jalan_bareng' ? 0.1 : 0.5)), who: other, do: run ? 'run' : 'walk', path: [dest] }); T.push({ t: r2(tt + 0.6), who: other, do: 'face', target: who }); cur[other] = dest; busy[other] = tt + 0.6; }
        T.push({ t: r2(tt), who, do: 'face', target: other || 'camera' });
        cur[who] = end; busy[who] = tt; lastCut = t1; curSubj = who; acted = true;
      } else if (g === 'mendekat' && other && free(who)) {
        const o = cur[other], m = cur[who]; const dx = o[0] - m[0], dz = o[2] - m[2], L = Math.hypot(dx, dz) || 1;
        if (L > 1.1) { const end = [r2(o[0] - dx / L * 0.9), 0, r2(o[2] - dz / L * 0.9)]; T.push({ t: r2(t1), who, do: 'walk', path: [end] }); T.push({ t: r2(t1 + L / 1.25 + 0.8), who, do: 'face', target: other }); cur[who] = end; busy[who] = t1 + L / 1.25 + 0.8; }
        acted = true;
      } else if (FIGHT.has(g)) {
        // fight: close the distance, square up, then the move and the opponent's reaction
        const D1 = r2(Math.max(1.4, l.dur + 0.6));
        if (other) {
          const o = cur[other], m = cur[who]; const dx = o[0] - m[0], dz = o[2] - m[2], L = Math.hypot(dx, dz) || 1;
          if (L > 1.4 && free(who)) { const end = [r2(o[0] - dx / L * 1.05), 0, r2(o[2] - dz / L * 1.05)]; T.push({ t: r2(t1 - 0.3), who, do: 'run', path: [end] }); cur[who] = end; busy[who] = t1 + (L - 1.05) / 3 + 0.3; }
          T.push({ t: r2(t1), who, do: 'face', target: other }); T.push({ t: r2(t1), who: other, do: 'face', target: who });
          const st = (id, d0) => T.push({ t: r2(t1 - 0.1), who: id, do: 'gesture', name: 'kuda', dur: d0 });
          const mv = (id, name, at, d0) => T.push({ t: r2(at), who: id, do: 'gesture', name, dur: d0 });
          const hurt = (id, at) => { mv(id, 'kena', at, 0.9); T.push({ t: r2(at), who: id, do: 'mood', mood: 'surprised', dur: 1.2 }); };
          if (g === 'berkelahi') { st(who, D1 + 1); st(other, D1 + 1); mv(who, 'pukul', t1 + 0.3, Math.min(1.6, D1 * 0.5)); mv(other, 'tangkis', t1 + 0.3, Math.min(1.4, D1 * 0.45)); mv(other, 'pukul', t1 + D1 * 0.55, Math.min(1.4, D1 * 0.4)); mv(who, 'hindar', t1 + D1 * 0.55, Math.min(1.2, D1 * 0.4)); }
          else if (g === 'pukul') { st(who, D1); mv(who, 'pukul', t1 + 0.15, Math.min(1.5, D1)); hurt(other, t1 + 0.5); }
          else if (g === 'tendang') { st(who, D1); mv(who, 'tendang', t1 + 0.15, 1.3); hurt(other, t1 + 0.55); xev.push({ t: r2(t1 + 0.55), k: 'gempa' }); }
          else if (g === 'tangkis') { st(who, D1); mv(who, 'tangkis', t1, Math.min(1.8, D1)); mv(other, 'pukul', t1, Math.min(1.6, D1)); }
          else if (g === 'menghindar') { st(who, D1); mv(who, 'hindar', t1 + 0.1, 1.2); mv(other, 'pukul', t1, 1.2); }
          else if (g === 'kena_pukul') { mv(other, 'pukul', t1 - 0.3, 1.0); hurt(who, t1); }
          T.push({ t: r2(t1), who, do: 'mood', mood: g === 'kena_pukul' ? 'sad' : 'angry', dur: r2(D1) });
          shot({ t: r2(t1), cam: 'twoShot', a, b, angle: k % 2 ? -70 : -40, side: 1, handheld: 0.45, push: 0.04 });
        } else { T.push({ t: r2(t1), who, do: 'gesture', name: { berkelahi: 'kuda', pukul: 'pukul', tendang: 'tendang', tangkis: 'tangkis', menghindar: 'hindar', kena_pukul: 'kena' }[g], dur: D1 }); shot({ t: r2(t1), cam: 'full', subject: who, angle: 20, dist: 3.2, handheld: 0.4, push: 0.04 }); }
        lastCut = t1; curSubj = null; acted = true;
      } else if (g === 'jalan' && free(who)) {
        const dir = k % 2 ? -1 : 1, end = add3(cur[who], [dir * 2.6, 0, 0.4]); T.push({ t: r2(t1 + 0.1), who, do: 'walk', path: [end] }); T.push({ t: r2(t1 + 2.9), who, do: 'face', target: other || 'camera' });
        shot({ t: r2(t1), cam: 'full', subject: who, angle: 60 * dir, dist: 3.4, height: 1.2, handheld: 0.12, push: 0.03 }); cur[who] = end; busy[who] = t1 + 2.9; lastCut = t1; curSubj = who; acted = true;
      } else if (g === 'jatuh' || g === 'tabrakan') {
        xev.push({ t: r2(t1 + 0.1), k: 'gempa' });
        T.push({ t: r2(t1 + 0.15), who, do: 'crouch', dur: r2(Math.max(1.8, l.dur + 0.6)) });
        T.push({ t: r2(t1 + 0.1), who, do: 'mood', mood: l.emo === 'neutral' ? 'sad' : l.emo, dur: r2(l.dur + 1) });
        shot({ t: r2(t1), cam: 'full', subject: who, angle: side(who), dist: 2.8, handheld: 0.5, push: 0.05 });
        if (other) { T.push({ t: r2(t1 + 0.3), who: other, do: 'mood', mood: 'surprised', dur: 2 }); }
        lastCut = t1; curSubj = who; acted = true;
      } else if (g === 'jongkok') { T.push({ t: r2(t1), who, do: 'crouch', dur: r2(Math.max(2, l.dur + 0.8)) }); acted = true; }
      else if (g === 'tunjuk') { T.push({ t: r2(t1 + 0.1), who, do: 'point', hand: 'R', dur: Math.min(2.2, l.dur + 0.4) }); acted = true; }
      else if (g === 'kaget') { T.push({ t: r2(t1), who, do: 'hold', item: 'lompat', dur: 0.8 }); T.push({ t: r2(t1), who, do: 'mood', mood: 'surprised', dur: r2(l.dur + 0.6) }); acted = true; }
    }
    T.push(Object.assign({ t: l.t, who, do: 'say', text: l.text, dur: l.dur, words: l.words || null }, l.vo ? { vo: true } : {}, l.by ? { by: l.by } : {}));
    T.push({ t: l.t, who, do: 'mood', mood: l.emo, dur: r2(l.dur + 0.5) });
    if (acted) { /* done above */ }
    else if (AKSI[l.gesture]) { const ta = r2(t1 - 0.2); T.push({ t: ta, who, do: 'hold', item: l.gesture, dur: r2(Math.max(2, l.t + l.dur + 1.0 - ta)) }); const am = { menangis: 'cry', gemetar: 'scared', facepalm: 'worried', menguap: 'sleepy', garuk_kepala: 'confused', berdoa: 'determined', peluk: 'love' }[l.gesture]; if (am && !l.mood) T.push({ t: r2(l.t), who, do: 'mood', mood: am, dur: r2(l.dur + 0.6) }); }
    else if (l.gesture === 'wave') T.push({ t: r2(t1 + 0.15), who, do: 'wave', hand: 'R', dur: 1.4 });
    else if (l.gesture && !ADEGAN[l.gesture] && !(sit && ['hips', 'bow', 'straps'].includes(l.gesture))) T.push({ t: r2(t1 + 0.15), who, do: 'gesture', name: l.gesture, dur: Math.min(2.2, Math.max(1, l.t + l.dur - t1)) });
    if (other && !l.vo) react(l, who, other, k, T);
    const firstLine = k === 0;
    if (acted && lastCut >= l.t - 0.01) { k++; continue; }
    if ((firstLine && first > 1.6) || l.t - lastCut >= 2.8 || (two && curSubj && curSubj !== who && l.t - lastCut >= 1.3)) {
      if (l.vo && two) shot([{ t: l.t, cam: 'twoShot', a, b, angle: -40, side: 1, push: 0.08 }, { t: l.t, cam: 'full', subject: who, angle: side(who) * 1.6, dist: 3.4, push: 0.07 }, { t: l.t, cam: 'wide', subject: who, angle: -30, dist: 5.4, height: 1.9, push: 0.1 }][k % 3]);
      else if (!two && l.vo) shot([{ t: l.t, cam: 'wide', subject: a, angle: 30, dist: 5.6, height: 1.9, push: 0.1 }, { t: l.t, cam: 'full', subject: a, angle: -25, dist: 3.4, push: 0.07 }, { t: l.t, cam: 'full', subject: a, angle: 60, dist: 4.2, height: 1.3, push: 0.06 }][k % 3]);
      else if (!two) shot(EMOTIONAL.has(l.emo) ? { t: l.t, cam: 'closeup', subject: a, angle: 12, dist: 1.25, height: 0.93, push: 0.04 } : k % 3 === 2 ? { t: l.t, cam: 'full', subject: a, angle: 18, dist: 3.0, push: 0.07 } : { t: l.t, cam: 'medium', subject: a, angle: -10, dist: 1.95 });
      else if (firstLine) shot({ t: l.t, cam: 'twoShot', a, b, angle: -45, side: 1, push: 0.07 });
      else if (EMOTIONAL.has(l.emo)) shot({ t: l.t, cam: 'closeup', subject: who, angle: side(who), dist: 1.25, height: 0.93, push: 0.04 });
      else if (l.emo === 'laugh' || l.gesture === 'cheer') shot({ t: l.t, cam: 'twoShot', a, b, angle: -45, side: 1, push: 0.06 });
      else shot([{ t: l.t, cam: 'ots', from: other, to: who, side: who === a ? 1 : -1 }, { t: l.t, cam: 'medium', subject: who, angle: side(who), dist: 2.0 }][k % 2]);
      lastCut = l.t; const sh = shots[shots.length - 1]; curSubj = sh.cam === 'twoShot' ? null : (sh.subject || sh.to || null);
    }
    k++;
  }
  const endT = lines.length ? lines[lines.length - 1].t + lines[lines.length - 1].dur : 2;
  // ---- ghost: appears when a line names it (or when someone is frightened), creeps closer, chases whoever runs ----
  let hantu = null;
  if (s.hantu && HANTU[s.hantu]) {
    const GHOST = /hantu|setan|pocong|kunti|genderuwo|wewe|tuyul|leak|sundel|rangda|banaspati|penunggu|makhluk|siluman|arwah|penampakan|di belakang(mu| kamu)|siapa (itu|di sana)|apa itu|suara apa|ada yang|lihat itu/i;
    const trig = lines.find(l => GHOST.test(l.text) || ['gemetar', 'kaget', 'jongkok', 'lari'].includes(l.gesture) || l.kejadian === 'hantu_lewat' || l.kejadian === 'bayangan') || lines[Math.min(lines.length - 1, Math.floor(lines.length * 0.35))];
    const ta = r2(Math.max(0.3, (trig?.t ?? 1) - 0.5)), victim = trig?.who || a;
    const ev = [{ t: ta, aksi: 'muncul', who: victim }];
    for (const l of lines) {
      if (l.t < ta - 0.6) continue;
      if (['lari', 'kejar', 'pergi', 'jalan_bareng'].includes(l.gesture)) ev.push({ t: r2(l.t + 0.5), aksi: 'kejar', who: l.who, dur: r2(Math.max(3, l.dur + 2.5)) });
      if (/hilang|lenyap|sudah pergi|pergi dia|sudah aman|aman sekarang/i.test(l.text) || l.kejadian === 'hantu_hilang') ev.push({ t: r2(l.t), aksi: 'hilang' });
    }
    // the moment it shows: a scream, a flicker, and a shot that keeps the victim with the space behind them
    xev.push({ t: ta, k: 'lampu_kedip' }); if (!lines.some(l => l.kejadian === 'jeritan')) xev.push({ t: r2(ta + 0.35), k: 'jeritan' });
    T.push({ t: r2(ta + 0.3), who: victim, do: 'mood', mood: 'scared', dur: 3 });
    shot({ t: ta, cam: 'full', subject: victim, angle: 15, dist: 3.9, height: 1.25, handheld: 0.35, push: 0.06 });
    // nobody runs in the script but the ghost came for them: the victim backs away and the ghost follows
    if (!ev.some(e => e.aksi === 'kejar') && D - ta > 4) { const back = add3(cur[victim], [-(two ? 1.6 : 2.2), 0, 0.8]); T.push({ t: r2(ta + 1.6), who: victim, do: 'walk', path: [back] }); ev.push({ t: r2(ta + 1.6), aksi: 'kejar', who: victim, dur: 2.8 }); }
    // once it is out, every cut is wide enough and in front of the subject so the ghost behind them stays in frame
    let alt = 1;
    for (const sh of shots) {
      if (sh.t < ta + 0.05 || sh.cam === 'wide' || sh.cam === 'crane') continue;
      const subj = sh.cam === 'twoShot' ? (sh.a === victim || sh.b === victim ? victim : sh.a) : (sh.subject || sh.to || victim);
      const runs = ev.some(e => e.aksi === 'kejar' && sh.t >= e.t - 1.2 && sh.t <= e.t + (e.dur || 4));
      for (const k0 of Object.keys(sh)) if (k0 !== 't') delete sh[k0];
      Object.assign(sh, { cam: 'full', subject: subj, angle: (runs ? 30 : 22) * (alt = -alt), dist: runs ? 4.8 : 3.9, height: 1.3, handheld: runs ? 0.4 : 0.25, push: 0.05 });
    }
    hantu = [{ jenis: s.hantu, ev }];
  }
  if (D - endT > 1.4) shot(two ? { t: r2(endT + 0.2), cam: 'twoShot', a, b, angle: -45, side: 1, push: 0.12 } : { t: r2(endT + 0.2), cam: 'full', subject: a, angle: 15, dist: 3.2, push: 0.1 });
  if (s.ramai > 0 && !hantu && !L.noCrowd) {
    const watch = /penonton|menonton|sorak|tepuk tangan|pertunjukan|lomba|panggung/.test(lines.map(l => String(l.text)).join(' ').toLowerCase());
    const C0 = two ? [(P[0][0] + P[1][0]) / 2, 0, (P[0][2] + P[1][2]) / 2] : P[0];
    const views = [];
    for (const sh of shots) {
      if (sh.cam === 'twoShot' && sh.a && sh.b && cast[sh.a] && cast[sh.b]) { const A0 = cast[sh.a].start, B0 = cast[sh.b].start; let ax = [B0[0] - A0[0], B0[2] - A0[2]]; const l = Math.hypot(...ax) || 1; ax = [ax[0] / l, ax[1] / l]; const pr = [-ax[1] * (sh.side ?? 1), ax[0] * (sh.side ?? 1)], a = (sh.angle ?? 30) * Math.PI / 180; const d = [pr[0] * Math.cos(a) + ax[0] * Math.sin(a), pr[1] * Math.cos(a) + ax[1] * Math.sin(a)]; views.push({ o: [(A0[0] + B0[0]) / 2, (A0[2] + B0[2]) / 2], v: [-d[0], -d[1]], d: 3.5 }); continue; }
      if (sh.cam === 'ots') { const A0 = cast[sh.from || sh.a]?.start, B0 = cast[sh.to || sh.b]?.start; if (!A0 || !B0) continue; const l = Math.hypot(B0[0] - A0[0], B0[2] - A0[2]) || 1; views.push({ o: [B0[0], B0[2]], v: [(B0[0] - A0[0]) / l, (B0[2] - A0[2]) / l], d: 1.2 }); continue; }
      const sj = sh.subject || sh.a || sh.from; if (!sj || !cast[sj]) continue; if (['lookUp', 'feet', 'feetToFace', 'orbit', 'crane'].includes(sh.cam)) continue;
      const a = ((cast[sj].yaw || 0) + (sh.angle ?? 15)) * Math.PI / 180, st = cast[sj].start; views.push({ o: [st[0], st[2]], v: [-Math.sin(a), -Math.cos(a)], d: sh.dist ?? (sh.cam === 'wide' ? 9 : sh.cam === 'full' ? 3.6 : 1.9) });
    }
    addCrowd(cast, T, Math.min(ROOM ? 3 : 12, s.ramai), C0, { seed: si * 7 + 3, room: ROOM, watch, clampP, D, main: ids, views });
  }
  const lip = { lines: lines.filter(l => !l.vo).map(l => ({ who: l.who, t: l.t, dur: l.dur, env: l.env || synthEnv(l.text, l.dur), gesture: sit ? 0.45 : 0.7 })) };
  const world = city
    ? { set: 'city', time: s.waktu, curbZ: 30, extras: 3, props: [{ type: 'kiosk', pos: [1.75, 0, 9], label: 'KOPI' }, { type: 'cat', pos: [0.75, 0, 11.6], yaw: -150 }, { type: 'bench', pos: [-2, 0, 13], yaw: 90 }] }
    : { set: L.set, time: s.waktu, seats: sit ? P : [], ...(s.rakit ? { rakit: s.rakit } : {}), ...(s.spot === 'peta' && n.peta ? { peta: n.peta } : {}) };
  world.pair = two ? P : [P[0]]; world.sceneProps = (s.props || []).filter(x => !(hantu && ['hantu', 'pocong', 'kuntilanak'].includes(x)));
  if (hantu) world.hantu = hantu;
  const C = two ? [(P[0][0] + P[1][0]) / 2, (P[0][2] + P[1][2]) / 2] : [P[0][0], P[0][2]];
  world.atmos = { suasana: s.suasana || 'cerah', inside: INSIDE.includes(L.set), center: C, seed: si % 3, events: [...lines.filter(l => l.kejadian).map(l => ({ t: l.t, k: l.kejadian })), ...xev] };
  return {
    id: `${slug(n.judul).slice(0, 20)}-${String(si + 1).padStart(2, '0')}`, title: `${n.judul} — ${s.judul}`, duration: D, fps: 30,
    world, fx: { bloom: true, dof: true }, cast, timeline: T.sort((x, y) => x.t - y.t), shots: shots.sort((x, y) => x.t - y.t),
    audio: { music: s.musik, bpm: 92, ambience: city ? (s.waktu === 'night' ? 'night' : 'city') : 'none', subtitles: true }, _lip: lip,
  };
}
