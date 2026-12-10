# Web kartun.aanjutawan.pro

Cadangan file halaman yang terpasang di situs:

- `index.html`: studio (dashboard baru, sapaan nama akun). Di server dilayani lewat `gate.php` untuk akun yang sudah disetujui.
- `shim.js`: penghubung AI (Gemini ⇄ Groq pindah otomatis, coba ulang saat AI penuh).
- `login.html`: halaman depan/login dengan harga, fitur, dan video promo.

File engine 3D ada di folder `engine/` (di server: `e41/`, versi yang sudah diperkecil; folder dinaikkan tiap kali engine berubah supaya browser tidak memakai file lama).

## Agar website cepat

- File di `engine/` adalah sumber yang bisa diedit. Yang diunggah ke server adalah versi yang diperkecil (minify), satu file per file:
  `npx esbuild@0.24.0 engine/NAMA.js --minify --format=esm --target=es2022 --outfile=eNN/NAMA.js`
- `index.html` memuat semua file engine sekaligus lewat `<link rel="modulepreload">` (letaknya harus sesudah `importmap`). Tiap kali folder engine dinaikkan, ganti juga nama folder di daftar itu dan kunci cache foto tokoh `snap-eNN:`.
- Menu tampil dulu; video contoh 3D dibangun sesaat sesudahnya. Foto tokoh disimpan di browser (localStorage), jadi kunjungan berikutnya tidak perlu merender ulang.
- Jangan membersihkan seluruh cache hosting sesudah tiap upload: itu juga mengosongkan CDN dan membuat semua file lambat lagi. Folder engine yang baru sudah cukup.
