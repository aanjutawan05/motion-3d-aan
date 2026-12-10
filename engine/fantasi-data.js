// fantasi-data.js — names, descriptions and trigger words of the night fair and the fantasy worlds (no three.js here,
// so the script reader can load it on its own)
export const FANTASI_LOKASI = {
  pasarmalam: { label: 'Pasar malam / karnaval', set: 'pasarmalam', sit: false, waktu: ['night', 'sunset'], isi: 'pasar malam meriah: bianglala besar penuh lampu, komidi putar kuda berlampu, roller coaster, tenda sirkus bergaris, lapak jajanan beratap merah (GULALI, SOSIS BAKAR, JAGUNG, MARTABAK), untaian lampu, balon warna-warni, pengunjung ramai' },
  lembahperi: { label: 'Lembah peri bercahaya (fantasi)', set: 'lembahperi', sit: false, waktu: ['night'], isi: 'dunia fantasi: air terjun berkilau di tengah hutan biru malam, kolam bercahaya dengan teratai, jamur raksasa yang menyala, kunang-kunang emas, peri-peri kecil bersayap terbang berkilau, bunga ungu dan merah muda' },
  rumahpohon: { label: 'Hutan ajaib dan rumah pohon (fantasi)', set: 'rumahpohon', sit: false, waktu: ['night'], isi: 'hutan ajaib malam bulan purnama: pohon raksasa dengan rumah berjendela menyala dan lentera, jembatan kayu di atas sungai kecil, air terjun, rusa, kelinci, jamur besar, peri dan kunang-kunang' },
  istanadanau: { label: 'Istana tepi danau malam (fantasi)', set: 'istanadanau', sit: false, waktu: ['night', 'sunset'], isi: 'teras istana berpagar batu putih di tepi danau malam: istana berkubah bercahaya di seberang, jembatan lengkung, lampu taman, bunga wisteria ungu, angsa, perahu, kupu-kupu bercahaya, bulan purnama' },
  kastilawan: { label: 'Kastil putih tepi laut (fantasi)', set: 'kastilawan', sit: false, waktu: ['noon', 'morning'], isi: 'balkon putih penuh bunga mawar putih dan biru menghadap teluk biru jernih, kastil putih bermenara runcing di atas tebing dengan air terjun, perahu layar, burung camar, awan putih besar' },
  kotasungai: { label: 'Kota sungai bercahaya (fantasi)', set: 'kotasungai', sit: false, waktu: ['night'], isi: 'sungai tenang malam berbintang, kuil putih di puncak bukit, rumah-rumah bercahaya di tebing, perahu kayu berlentera dan tukang dayung, bulan purnama' },
  tanggalentera: { label: 'Lorong tangga lentera (fantasi)', set: 'tanggalentera', sit: false, waktu: ['night', 'sunset'], isi: 'gang tangga batu di antara rumah batu biru, jendela menyala, pintu kayu, lampu dinding, pot bunga merah dan putih, untaian lampu, awan besar dan bintang' },
  pondokbintang: { label: 'Pondok di bawah langit berpusar (fantasi)', set: 'pondokbintang', sit: false, waktu: ['night'], isi: 'pondok batu berjendela hangat di bawah langit malam berpusar seperti lukisan cat minyak, bulan sabit, pohon sakura besar dengan kelopak beterbangan, jalan batu, hamparan bunga lavender dan aster' },
  kotabenteng: { label: 'Kota benteng kuno (fantasi)', set: 'kotabenteng', sit: false, waktu: ['night', 'sunset'], isi: 'jembatan batu menuju kota bertembok dengan menara-menara, katedral dan kastil di bukit, bendera dan panji, lampu jalan, sungai, rumah-rumah kayu berlampu, warga berjalan' },
  negerinaga: { label: 'Negeri naga dan pulau melayang (fantasi)', set: 'negerinaga', sit: false, waktu: ['noon', 'morning', 'sunset'], isi: 'tebing di atas lembah fantasi: pulau-pulau melayang dengan air terjun, kastil emas, gerbang portal bercahaya biru, naga merah terbang, paus langit bercahaya, pegunungan bersalju, pelangi, jamur ungu menyala' },
};
export const FANTASI_KATA = [
  [/komidi putar|bianglala|roller ?coaster|karnaval|taman bermain|festival|pasar malam|wahana/, 'pasarmalam'],
  [/\bperi\b|lembah ajaib|air terjun ajaib|negeri dongeng/, 'lembahperi'], [/rumah pohon|hutan ajaib|hutan sihir/, 'rumahpohon'],
  [/istana|kerajaan|pangeran|putri raja|kereta kencana|pesta dansa/, 'istanadanau'], [/kastil|menara putih|kota putih/, 'kastilawan'],
  [/\bnaga\b|pulau melayang|portal|dunia fantasi|penyihir|sihir|ksatria naga/, 'negerinaga'], [/kuil|perahu lentera|kota sungai/, 'kotasungai'],
  [/tangga batu|lorong lentera|gang tangga/, 'tanggalentera'], [/langit berpusar|lukisan|pondok kecil|malam berbintang/, 'pondokbintang'],
  [/benteng|abad pertengahan|kota tua bertembok|kesatria/, 'kotabenteng'],
];

