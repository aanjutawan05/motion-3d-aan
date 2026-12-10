# motion-3D aan — mesin animasi 3D cartoon (render di Claude)

Mesin animasi 3D berbasis three.js yang dirender headless (Chrome + SwiftShader) menjadi MP4 9:16.
Satu video = satu file naskah JSON di `scripts/`.

## Setup (sekali per sesi)
```
unzip motion-3D-aan.zip -d /home/claude/engine && cd /home/claude/engine
npm i three@0.170.0          # jika node_modules belum ada
pip install playwright scipy numpy --break-system-packages   # biasanya sudah ada
```

## Alur kerja
1. Tulis naskah `scripts/<id>.json` (format di bawah).
2. `python3 tools/prepare.py scripts/<id>.json`: suara dialog, lip-sync, dan subtitle.
3. `python3 tools/render.py scripts/<id>.json --stills 1,5,9 --res 540x960`: cek frame dulu.
4. `python3 tools/render.py scripts/<id>.json --video --chunk 10 --workers 2`: render per potongan. Potongan yang sudah ada dilewati, jadi bisa dilanjutkan. Batasi tiap perintah dengan `timeout 590`, lalu ulangi sampai semua potongan selesai.
5. `python3 tools/render.py scripts/<id>.json --meta --res 270x480 --fast`, lalu `python3 tools/mix.py scripts/<id>.json` menghasilkan `build/<id>/<title>.mp4`.

Kecepatan di workspace (2 CPU, tanpa GPU), dengan bloom dan DOF: sekitar 1,5 detik per frame per worker. Dengan 2 worker, 1 menit video butuh sekitar 22 menit render. Pakai `--fast` (tanpa DOF/bloom) atau `"fps": 24` untuk mempercepat.

## Suara ElevenLabs: satu file untuk seluruh naskah
Pengguna cukup membuat **satu file audio** berisi semua dialog berurutan sesuai naskah (misalnya mode Dialogue atau Studio di ElevenLabs, multi-voice). Jeda antarkalimat minimal sekitar 0,3 detik.
- Simpan file ke `voices/` lalu isi `"audio": {"dialogueTrack": "voices/ep01.mp3"}`. Opsional: `trackStart` (detik dialog pertama mulai).
- `tools/prepare.py` memecah file menjadi N baris sesuai jumlah `say` (memakai N−1 jeda terpanjang). Setiap baris diberi audio dan durasi aslinya, lalu **seluruh timeline dan shot digeser otomatis** mengikuti jadwal suara. Durasi video ikut menyesuaikan, dan naskah asli disimpan sebagai `<id>.orig.json`. Prepare bisa dijalankan ulang; ia selalu bekerja dari file `.orig`.
- Jumlah kalimat di audio harus sama dengan jumlah `say` di naskah. Kalau tidak cocok, prepare berhenti dengan pesan.
- Alternatif: satu file per kalimat lewat `"audio"` di setiap `say`.

## Format naskah
```json
{
  "id": "ep01", "title": "Judul", "duration": 30, "fps": 30,
  "world": { "set": "city", "time": "morning|noon|sunset|night", "curbZ": 30, "extras": 8,
             "signalGreenAt": 27,
             "props": [ {"type":"kiosk","pos":[1.75,0,9],"label":"KOPI"}, {"type":"cat","pos":[0.75,0,11.6],"yaw":-150},
                        {"type":"bench","pos":[-2,0,13],"yaw":90}, {"type":"table","pos":[..]}, {"type":"car","pos":[..],"color":"#.."}, {"type":"tree","pos":[..]} ] },
  "fx": { "bloom": true, "dof": true },
  "cast": {
    "raka": { "preset": "hero", "start": [0,0,0], "yaw": 0, "headphonesOn": true,
              "outfit": { "top": {"color": "#..."} }, "mood": "neutral", "voice": {"pitch": 1.0} },
    "sari": { "preset": "girl", "start": [1,0,10], "yaw": -100 }
  },
  "timeline": [ { "t": 0, "who": "raka", "do": "walk", "path": [[0,0,4],[0.3,0,9]] }, ... ],
  "shots": [ { "t": 0, "cam": "crane", "subject": "raka" }, ... ],
  "audio": { "music": "warm|upbeat|sad|tense|dreamy|none", "bpm": 96, "ambience": "city|night|none", "subtitles": true }
}
```
Koordinat: meter. Trotoar utama x −2.7…2.7 (karakter jalan ke arah +z). Toko di x < −3, jalan raya x 2.9…11, persimpangan dan zebra cross di z = curbZ … curbZ+8, gedung tinggi di belakangnya. `yaw` dalam derajat (0 = menghadap +z).

### Set lokasi lain (`engine/sets.js`)
`"world": {"set": "<set>", "time": "...", "seats": [[x,0,z],[x,0,z]], "pair": [[x,0,z],[x,0,z]], "sceneProps": ["kue","balon"]}`
- Luar ruangan: `taman`, `pantai`, `halte`, `pasar`, `stasiun`, `rooftop`, `sawah`, `lapangan`, `kemah` (bisa duduk di batang kayu). Dalam ruangan (lantai y=0, dinding menghadap ke dalam, kamera dijepit di dalam ruangan): `rumah`, `kamar`, `dapur`, `kafe`, `warung`, `minimarket`, `perpustakaan`, `klinik`, `kelas`, `kantor`.
- `seats`: posisi dua tokoh yang duduk; kursi otomatis diletakkan di bawahnya (pakai aksi `sit` dari t = -1).
- `sceneProps` (maks 5, juga bisa di set `city`): bunga, kue, balon, gitar, laptop, buku, sepeda, payung, kado, belanja, bola, koper, kucing, anjing, sandal, tanaman, lampu, meja, lilin, api_unggun, tenda, piano, kipas, akuarium, kardus, motor, gerobak, boneka, tv, lampion, angkot (angkot Padang), sate_padang.

### Lokasi ikonik Indonesia (`engine/nusantara.js`)
`"world": {"set": "<lokasi>", "time": "...", "seats": [...]}`: Padang: pantaipadang, sitinurbaya, masjidraya, alhakim, airmanis (Batu Malin Kundang), batangarau, mandeh, pasumpahan, rumahmakan (bisa duduk), pasarraya, mall, mallindoor (dalam mal), miepedas (resto mi pedas, bisa duduk), kantorgubernur, balaikota, perkantoran, unand (kampus), bandara, lembahanai, bukitnobita, carocok. Lainnya: monas, kotatua, gedungsate, malioboro, tugujogja, borobudur, prambanan, bromo, joglo, angkringan (bisa duduk), jamgadang, rumahgadang, danautoba, ampera, pura, pasarterapung, toraja, komodo, rajaampat, honai. Tokoh berdiri dekat titik (0,0,0); ikon tempat ada di sisi +x. Untuk shot pembuka yang memperlihatkan ikonnya, pakai `custom` dengan `tgt` ke arah ikon dan `free: true`.

### Aksi dan kendaraan
- `{"do": "ride", "vehicle": "sepeda|motor|skuter|skateboard", "path": [[x,0,z]], "dur": 20}`: tokoh mengendarai kendaraan sepanjang `path` (tanpa `path` = duduk/berdiri diam di atas kendaraan). Kaki mengayuh atau bertumpu, tangan memegang setang.
- `{"do": "hold", "item": "...", "dur": 3}`: telepon, main_hp, selfie, baca_buku, minum, makan_es, bawa_kotak, bawa_payung, bawa_bunga, main_gitar, tepuk_tangan, joget, lompat.
- Properti kendaraan (`sceneProps`): darat mobil, taksi, pickup, ambulans, bus, truk, becak, kereta, motor, sepeda, angkot; laut perahu, speedboat, jetski, ferry, pinisi; udara pesawat, helikopter, balon_udara, drone. Kendaraan besar ditaruh jauh di belakang tokoh, kendaraan udara di langit.

### Suasana dan kejadian (`engine/suasana.js`)
`"world": {..., "atmos": {"suasana": "hujan", "inside": false, "center": [x,z], "events": [{"t": 4.2, "k": "petir"}]}}`
- `suasana`: cerah, mendung, gerimis, hujan, badai, kabut, salju, daun, kelopak, kunang, pesta, romantis, seram. Cuaca berpartikel hanya di luar ruangan (`inside: false`); di dalam ruangan suasana mengatur cahaya dan kabut.
- `events` (detik dalam naskah): petir, kembang_api, konfeti, lampu_padam, hujan_mulai, angin, gempa, kilau. Ditaruh otomatis di sekitar `pair`; benda tinggi di belakang tokoh.

### Karakter (`preset` + `outfit` untuk mengganti apa saja)
- Preset: `hero` (karakter utama sesuai referensi), `girl`, `friend`, `elder`, dari lembar referensi: `naldo`, `jefri`, `kelvin`, `shen`, `linda`, `naumi`, `jini`, `xinbu`, `ivana`; lainnya: `aisyah` dan `ibu` (berhijab), `nadia`, `dimas`, `bayu`.
- `body`: male/female · `height` · `skin` · `eyes`
- `hair`: `{style: messy|short|sidepart|wavyshort|curly|buzz|long|wavy|ponytail|bun|halfbun|twinbun|bob|hijab, color, color2}` (`color2` = helai warna; untuk `hijab`, `color` adalah warna hijab)
- `top`: `{type: hoodie|tshirt|jacket|varsity|coat|crop|cardigan|shirt|dress|gown, color, color2, inner, logo, collar: turtle, letter, trim, sleeves}`
- `bottom`: `{type: cargo|jeans|pants|shorts|skirt, color, strap}`
- `shoes`: `{type: sneakers|boots, color, accent}`
- `acc`: [headphones, backpack, watch, glasses, sunglasses, cap, beanie, headband, bow, hairflower, hairpin, crown, scarf, earrings, necklace, choker, chain, gloves, bandaid, shoulderbag], ditambah `capColor`, `beanieColor`, `scarfColor`, `bagColor`, `accColor`.
- Cara jalan: tumit menapak lalu ujung kaki mendorong, lutut lentur, pinggul naik-turun dan berayun, bahu berlawanan arah, siku menekuk saat berayun.

### Aksi timeline (`who`, `t`, `do`)
- `walk`/`run`: `to` atau `path`, `speed`. Kaki menapak otomatis dan badan berbelok mengikuti jalur.
- `face` / `turn`: `target`: id karakter | `camera` | `cat` | [x,y,z]. `turn` memakai `yaw` (derajat).
- `lookAt`: `target`, `dur`
- `say`: `text`, `dur`, `audio` (opsional, file wav/mp3 dari ElevenLabs atau sejenisnya), `to`, `still`, `gesture` (0–1). Tanpa `audio`, suara dibuat otomatis berupa ocehan lucu yang mengikuti suku kata.
- `mood`: `mood` (neutral, happy, laugh, surprised, sad, angry, thinking, shy, awe, determined, worried, smirk) atau `face` {smile, open, brow, squint, wide, blush, angry, sad}, `dur`
- `wave` (`hand` L/R) · `point` (`hand`, `target`) · `gesture` `name`: shrug, nod, shake, think, cheer, hips, crossArms, laugh, breath, tilt, lookUp, bow, straps
- `crouch` / `sit` (`dur`) · `headphones` (`on` true/false) · `groove` (`dur`)
- `outfit`: `set` {top/bottom/acc/...}, `fx`: "spin" untuk efek putar
- `sfx` (tanpa `who`): `name` meow|purr|whoosh|click|chime|swish|pop|horn|birds|sparkle, `gain`, `pan`
- `catBlink` (tanpa `who`)

### Shot kamera (cut keras di setiap `t`; `blend` detik untuk transisi halus)
`crane`, `wide`, `full`, `medium`/`track`, `closeup`, `extreme`, `feet`, `feetToFace`, `orbit` (a0, a1), `lookUp`, `twoShot` (a, b, angle, side, zoom), `ots` (from, to, side, shoulder), `custom` (keys [{t,pos,tgt,fov}]).
Parameter umum: `subject`, `angle` (derajat relatif arah hadap subjek; 0 = depan), `dist`, `height`, `fov`, `push`, `arc`, `rise`, `handheld`, `dof`, `offset`, `lookOffset`, `free` (bebas dari batas jalan).

## Pelajaran framing 9:16
- Two-shot vertikal butuh posisi miring: `angle` −45 dan jarak antartokoh sekitar 1,1 m.
- Kamera otomatis dijepit di x −2.75…12.5 supaya tidak masuk ke dalam gedung.
- Cek penghalang (kios, tokoh lain, pohon) dengan `--stills` sebelum render penuh. Kalau terhalang, ubah `angle` kamera.
- Rambut `messy` otomatis dirapikan saat memakai cap atau beanie.

## Naskah cerita → naskah render (otomatis)
Cara paling mudah: tulis naskah cerita sederhana di `naskah/<id>.json` (lihat `naskah/contoh.json`), lalu
```
node tools/naskah.mjs naskah/<id>.json
```
Hasilnya satu `scripts/<id>-NN.json` per adegan, memakai aturan yang sama dengan website 3D Cartoon Aanjutawan
(`engine/naskah.js`): lokasi berganti mengikuti cerita, aksi yang disebut di kalimat diperankan (naik motor, rem blong,
lari, kejar, jatuh, bertarung, menelepon, selfie, pegang uang/surat/mikrofon …), kejadian (petir, hujan, kembang api,
gempa …), suasana, properti, kamera sinematik tenang tanpa crane. Lalu tiap adegan: `prepare.py` → `render.py` → `mix.py`,
dan gabungkan dengan ffmpeg concat.

- Lokasi (`spot`, 81): kota, taman, pantai, rumah, kamar, kafe, kelas, kantor, dapur, perpustakaan, klinik, minimarket,
  warung, pasar, stasiun, rooftop, sawah, lapangan, kemah, bengkel, spbu, rumahsakit, gang, ruko, jembatan, padepokan,
  halte; ikon Indonesia (monas, kotatua, gedungsate, malioboro, tugujogja, borobudur, prambanan, bromo, joglo, angkringan,
  jamgadang, rumahgadang, danautoba, ampera, pura, pasarterapung, toraja, komodo, rajaampat, honai); Padang (pantaipadang,
  sitinurbaya, masjidraya, alhakim, airmanis, batangarau, mandeh, pasumpahan, rumahmakan, pasarraya, mall, mallindoor,
  miepedas, kantorgubernur, balaikota, perkantoran, unand, bandara, lembahanai, bukitnobita, carocok, telukbayur,
  adityawarman, tugugempa, klenteng, gor, imambonjol, haltetranspadang); Alahan Panjang (danaukembar, danaudiatas,
  ladangbawang, kebunteh). Daftar lengkap dan isinya: `LOKASI` di `engine/naskah.js`.
- Aksi pegang benda (`AKSI`), adegan fisik (`ADEGAN`, termasuk berkelahi/pukul/tendang/tangkis/menghindar/kena_pukul),
  kendaraan (`NAIK`), properti (`PROP_LIST`, 62 termasuk bus Trans Padang dan bendi), `SUASANA`, `KEJADIAN`: lihat `engine/naskah.js`.
- Gerak bertarung tokoh (gesture): `kuda`, `pukul`, `tendang`, `tangkis`, `kena`, `hindar`.
- Narator per kalimat (bisa dicampur dialog): pembicara `"Narator"` adalah suara latar; tokoh yang disebut (atau kolom ke-7 "pelaku") memperagakan kalimatnya tanpa gerak bibir. `engine/arahan.js` memilih cara bercerita (dialog hanya untuk film/drama; penjelasan, berita, tutorial, dan cerita dibawakan narator/presenter) dan arahan per gaya (lokasi, cahaya, suasana, musik, nada narator, motion graphic). `engine/grafis.js` menggambar motion graphic di atas video (judul pembuka, judul adegan kinetik, lower-third berita dan ticker, kartu langkah bernomor, judul komik).
- Narasi: `"narasi": true` (satu narator bicara ke kamera) atau tambah `"vo": true` (suara latar: tokoh beraksi tanpa gerak bibir).
- `engine/naskah.js` juga berisi pencocokan suara ke naskah: `splitVoice(env, hop, N, texts)` memotong rekaman sesuai panjang
  tiap kalimat (bukan hanya jeda terpanjang), `alignWords(texts, words)` mencocokkan hasil pengenal suara (Whisper) kata per kata,
  dan `wordTimes()` untuk subtitle per kata.
- `engine/bunyi.js` (dipakai website): musik latar prosedural per suasana adegan (mengecil saat bicara), suasana tempat dan
  efek suara mengikuti kejadian di timeline. `engine/player.js`: memutar satu naskah render langsung di halaman web.
