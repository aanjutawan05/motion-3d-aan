// rumah-data.js — names, descriptions and trigger words of the homes and charming buildings (no three.js here)
export const RUMAH_LOKASI = {
  pondokputih: { label: 'Pondok putih berbunga tepi sungai', set: 'pondokputih', sit: false, isi: 'pondok putih dua lantai berjendela kayu dirambati bunga ungu, balkon kayu berbunga, cerobong, pohon besar, jalan batu, sungai kecil dengan jembatan kayu, petak bunga biru dan putih, kupu-kupu' },
  rumahkayu: { label: 'Rumah batu dan kayu bermenara', set: 'rumahkayu', sit: false, isi: 'rumah tiga lantai dasar batu dengan rangka kayu cokelat dan atap genteng merah curam, menara kecil beratap runcing, cerobong, jendela menyala, kolam batu, jalan batu, hutan pinus' },
  rumahperi: { label: 'Rumah tunggul pohon peri', set: 'rumahperi', sit: false, isi: 'rumah mungil di dalam tunggul pohon besar beratap daun, pintu bundar hijau toska, jendela bulat menyala, lampion kecil, pot bunga, tangga batu, semak berbunga, kupu-kupu' },
  rumahmodern: { label: 'Rumah modern berpagar', set: 'rumahmodern', sit: false, isi: 'rumah modern dua lantai krem beratap limas abu, balkon, pagar besi hitam dengan pilar bata dan lampu, gerbang, halaman berpaving, taman bunga oranye dan ungu, pohon, rumah tetangga' },
  kafesudut: { label: 'Kafe sudut bertangga luar', set: 'kafesudut', sit: false, isi: 'kafe sudut putih berbingkai hijau KAFE SENJA dengan balkon penuh bunga, tangga luar, tanaman rambat, papan menu kapur, kursi putih, meja kafe, kucing oranye, toko roti di sebelah, tiang dan kabel listrik' },
  lorongwarna: { label: 'Rumah warna-warni ala Mediterania', set: 'lorongwarna', sit: false, isi: 'pelataran berpaving di antara rumah warna-warni biru, kuning, merah muda dengan daun jendela, tangga batu luar berpagar biru, pot bunga berjajar, sepeda, payung dan meja kecil, tanaman rambat' },
  tokobuku: { label: 'Toko buku berkanopi hijau', set: 'tokobuku', sit: false, isi: 'toko buku Toko Buku Teduh dengan kanopi hijau, etalase penuh buku menyala, rak buku di trotoar, papan kapur BUKA, pot tanaman, pohon, toko kopi di sebelah, tiang listrik' },
  kafelaut: { label: 'Kafe bunga tepi laut', set: 'kafelaut', sit: false, isi: 'teras kafe putih di atas tebing tepi laut biru, dinding dan balkon dipenuhi bunga putih dan kuning, meja kuning, payung putih, tangga putih, perahu, pulau, burung camar' },
  lorongpantai: { label: 'Gang batu menuju laut', set: 'lorongpantai', sit: false, isi: 'gang berlantai batu menurun dengan anak tangga menuju laut biru, rumah batu dan plester putih di kiri kanan dengan daun jendela, tanaman rambat, pot bunga, lampu dinding' },
  kedaijepang: { label: 'Kedai kopi gaya Jepang di bawah pohon', set: 'kedaijepang', sit: false, isi: 'kedai kopi kayu kecil gaya Jepang beratap genteng gelap di bawah pohon besar, tirai noren biru di pintu, jendela kisi kayu menyala, lampion kertas, papan kapur menu, bangku kayu dengan teh, pot bambu, pohon maple merah dan sakura, batu pijakan, kucing hitam' },
  rumahdermaga: { label: 'Rumah panggung di atas laut', set: 'rumahdermaga', sit: false, isi: 'rumah putih di atas tiang kayu di laut jernih kehijauan, dek kayu dengan pagar, tangga turun ke air, kursi rotan bulat, meja, balkon bunga merah, batu karang, bukit di kejauhan' },
};
export const RUMAH_KATA = [
  [/rumah (pohon )?peri|rumah jamur|rumah tunggul|rumah kurcaci|pintu bundar/, 'rumahperi'],
  [/rumah panggung (di atas|atas|tepi) (laut|air)|rumah (di atas|atas) (laut|air)|rumah apung|vila (di atas )?laut|dermaga rumah/, 'rumahdermaga'],
  [/kafe (tepi|pinggir) (laut|pantai)|kafe pantai|kafe bunga|teras (tepi )?laut/, 'kafelaut'],
  [/gang (ke|menuju) (laut|pantai)|lorong (ke|menuju)? ?(laut|pantai)|desa tepi laut|tangga ke laut/, 'lorongpantai'],
  [/kedai (kopi )?jepang|kafe jepang|gaya jepang|ala jepang|noren|kedai teh|matcha/, 'kedaijepang'],
  [/toko buku|bookstore/, 'tokobuku'],
  [/kafe sudut|depan kafe|teras kafe|luar kafe|balkon kafe/, 'kafesudut'],
  [/rumah warna.?warni|mediterania|santorini|rumah eropa/, 'lorongwarna'],
  [/rumah (kayu )?bermenara|rumah batu|rumah kuno|rumah tua eropa|rumah dongeng/, 'rumahkayu'],
  [/pondok putih|rumah putih|cottage|rumah desa|rumah nenek|rumah di desa|rumah bunga/, 'pondokputih'],
  [/depan rumah|halaman rumah|rumah modern|rumah minimalis|pagar rumah|gerbang rumah|perumahan|rumah baru/, 'rumahmodern'],
];
