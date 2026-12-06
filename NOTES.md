# NOTES — Catatan Teknis & Asumsi

Dokumen ini mencatat semua keputusan dan asumsi yang diambil saat
mengimplementasikan `TUNAS_PHASER3_SPEC.md`.

---

## Asumsi yang Diambil

### 1. Resolusi: 960×540
Sesuai spec §6. Dipilih karena:
- Upscale **2× tepat** ke 1920×1080 (resolusi PC paling umum) → pixel art tajam.
- Upscale **4× tepat** ke 3840×2160 (4K).
- `Phaser.Scale.FIT` + `autoCenter: CENTER_BOTH` membuat aman di layar kecil.
- `pixelArt: true` + `roundPixels: true` + CSS `image-rendering: pixelated`.

### 2. Aset latar 128×128 digambar dengan skala 2× (ART_SCALE)
Aset latar asli 128 px terlalu besar untuk kanvas 960×540 (hanya 7,5 gambar per
layar). Dengan skala 2×, satu gambar = 256 px → 3,75 per layar, proporsinya
lebih enak untuk platformer. Nilai ada di `src/config.js` → `ART_SCALE`.

### 2b. Level dibangun dari grid tile 30 px
Level **tidak** lagi disusun dari koordinat platform manual, tapi dari ASCII
grid 32×18 dengan `TILE = 30` (`960 / 30 = 32`, `540 / 30 = 18`). Satu tile
pas 30 px, dan permukaan tanah jatuh **tepat** di baris 16 (`GROUND_Y = 480`).

Karakter grid di `src/data/levels.js`:

| Karakter | Arti |
|---|---|
| `#` | Tanah dengan permukaan berumput (baris paling atas tanah) |
| `=` | Isi tanah polos (di bawah `#`) |
| `-` | Platform kayu (hanya permukaan atas yang padat) |
| `.` | Kosong |

Konsekuensi yang harus dijaga: **setiap level harus solvable di grid ini**.
`validate-levels.mjs` melakukan BFS di atas permukaan tile memakai fisika
`STATS` yang sebenarnya, jadi level yang mustahil ketahuan sebelum dimainkan.

### 2c. Kenapa `TILE = 30`, bukan 32 atau 16
- `32` px → 30 × 16,875 baris; permukaan tanah tidak jatuh di angka bulat.
- `16` px → sprite Araksa (32×48) jadi 3 tile tinggi, terlalu kecil di layar.
- `30` px → 32 × 18 tepat, `GROUND_Y = 480` bulat, dan tileset Kenney 18 px
  hanya perlu diskalakan 1,667× (masih tajam dengan `pixelArt: true`).

Efek samping: karena tile asli 18 px, **semua** tekstur platform diskalakan.
Meregangkan satu tile 18 px menjadi 90 px (3,33×) membuat peti kayu terlihat
gepeng, jadi `BootScene.makePlatformTextures()` menyusun N salinan tile
berdampingan di kanvas selebar platform dan langsung menggambarnya pada ukuran
final (`TILE` px per tile). Hasilnya `plat_crumble_N`, `plat_mover_N`,
`plat_wood_N` — tidak ada peregangan sama sekali.

### 2d. Trik menghilangkan "grid" pada tileset Kenney
Setiap tile Kenney punya garis tepi biru-gelap (`0x434A5F`) selebar **2 px** di
keempat sisi. Saat tile disusun berdampingan, garis-garis itu membentuk grid
yang jelas terlihat — bug visual yang baru ketahuan dari pemeriksaan tangkapan
layar, bukan dari kode.

Solusinya `BootScene.makeCleanTileset()`: potong 2 px dari tiap sisi setiap
tile, lalu regangkan bagian dalam (14 px) ke ukuran penuh (18 px). Tekstur
hasilnya disimpan sebagai `kenney_clean` dan dipakai untuk tanah & platform
kayu. Untuk **peti/papan** justru dipakai tilesheet asli, karena bingkai gelap
itu bagian dari desain petinya.

### 2e. Pack Kenney tidak punya tile duri
"Pixel Platformer: Farm Expansion" tidak menyediakan tile duri. Tile 104–107
hanya ranting kering yang tidak terbaca sebagai bahaya. Karena aturan melarang
menambah art baru, duri tetap digambar sebagai placeholder `Graphics`
(`tex_spike`) dan tidak diambil dari tileset.

### 3. Stage 2 memakai aset background stage 1
Folder `assets/background/stage-2` tidak ada di aset yang diberikan. Stage 2 memakai
`langit1` / `daratan1`, dengan dekorasi berbeda agar tidak terasa sama.

### 4. Nilai STATS dinaikkan dari draft spec
Draft spec: `default jump -380`, `A -430`, `B -340`.

Hasil pengukuran dengan gravitasi 1400: tinggi lompat hanya **48 / 63 / 39 px**.
Tinggi badan pemain 42 px, jadi Tunas B **tidak bisa melompati badannya sendiri**
— semua level menjadi mustahil.

Spec §4.3 sendiri menyatakan nilai itu *"tebakan awal dan harus mudah diubah
untuk tuning"*. Nilai final:

```js
default: { speed: 225, jump: -560, witherTime: 30 }
A:       { speed: 285, jump: -620, witherTime: 18 }
B:       { speed: 190, jump: -510, witherTime: 45 }
```

Hasil ukur: tinggi lompat **107 / 132 / 89 px**, jarak datar **176 / 246 / 132 px**.
Trade-off tetap sama: A lincah tapi cepat layu, B lambat tapi tahan lama.

Verifikasi otomatis ada di `validate-levels.mjs` (jalankan `node validate-levels.mjs`).

### 5. Placeholder karakter dibuat via `Graphics`
Sesuai spec §2 & §6, dan sesuai keputusan bersama: aset yang **tidak ada
filenya** dibuat sebagai placeholder Graphics. Aset yang **ada filenya**
(latar, pohon, rumah, tali, kayu) langsung dipakai.

Folder `assets/characters/tiny-rpg` tidak dipakai karena isinya prajurit
dan orc — tidak cocok untuk cerita anak bernama Rara dan dua tunas.

### 6. Timer layu tidak aktif di level jurang (2-2)
Level 2-2 adalah jurang pengorbanan. Kalau timer layu aktif, pemain bisa mati
karena timer sebelum sempat jatuh ke jurang, sehingga sistem pengorbanan tidak
terpicu. Karena itu `wither: false` di level tersebut.

### 7. Araksa memakai statistik `default`, bukan tunas
Sesuai spec §4.3: stage 1 dan awal stage 2 dimainkan sebagai Araksa dengan
statistik `default`. Tunas baru aktif setelah pengorbanan (`GameState.chosen`).

Pemain mengendalikan **Araksa** (MC), bukan tunas. Tunas A dan B mengikutinya
sebagai sprite kecil (A di kiri, B di kanan, mengambang naik-turun). Statistik
`speed`/`jump`/`witherTime` dari `STATS` diterapkan ke Araksa sesuai tunas yang
masih dibawa: `default` saat membawa keduanya, lalu `A` atau `B` setelah salah
satu dikorbankan. Ini yang membuat "rasa" bermain berubah setelah pilihan —
bukan sekadar ganti sprite.

### 8. Jembatan memakai body statis
`Bridge` membuat `Zone` dengan static body setinggi 16 px yang permukaan
atasnya **tepat** di `GROUND_Y`, supaya pemain tidak tersandung saat menyeberang.

#### 8a. Popup kanvas penyusunan (BridgeBuildScene)
Jembatan **tidak** langsung jadi. Setelah tunas korban terbang ke tengah
jurang, muncul popup kanvas (`BridgeBuildScene`):

1. Kanvas berisi 6 celah bergaris putus-putus.
2. Di bawahnya ada tumpukan 6 papan kayu yang bisa **di-drag**.
3. Pemain menyeret papan ke celah (snap radius 52 px); kalau dilepas di luar
   celah, papan kembali ke tumpukan.
4. `Space` = pasang satu papan berikutnya (jalur alternatif tanpa mouse).
5. Setelah 6/6 terpasang, popup berkilat lalu menutup, dan **baru** jembatan
   dibuat di level lewat `LevelScene.onBridgeAssembled()`.

Alasan desain: jembatan adalah hasil tunas yang dikorbankan, jadi pemain
menyusunnya sendiri — bukan transisi otomatis. Skrip uji memakai
`BridgeBuildScene.completeAll()` supaya tidak perlu meniru drag mouse.

#### 8b. Visual jembatan disusun di `<canvas>`
Visualnya digambar ke `<canvas>`, bukan tumpukan sprite: papan kayu tile 62/63
berdampingan selebar jurang, ditambah garis sambungan, paku, tebal papan,
tiang penyangga, tiang ujung, dan rail warna tunas. Hasil canvas didaftarkan
sebagai satu tekstur `bridge_<lebar>_<warna>` (mis. `bridge_540_2f6b2f`).

Animasi "dipasang" memakai `setCrop` yang dibuka kiri ke kanan (680 ms) plus
garis terang di ujung depan. Tekstur dibuang di `destroyBridge()` supaya tidak
menumpuk saat level diulang.

Versi lama memakai `c_kayu3` (crop `kayu3.png`) yang ternyata gambar
**tumpukan log**, bukan papan — hasilnya terlihat seperti onggokan kayu.

### 9. NPC Nita memakai aset `assets/npc/`
Nita di level 1-1 tidak lagi placeholder kotak abu-abu. Tiga file 32×32
(`pixel frame 1..3.png`) digabung `BootScene.makeNpcSheet()` menjadi
spritesheet `npc_nita` (96×32), lalu dianimasikan sebagai `npc_idle`
(5 fps, loop). Dialog tidak lagi memakai potret — hanya panel dan teks.
File `pixel tes.png` (3200×3200) hanya referensi dan tidak di-bundle.

### 10. Monster Mushroom — mati hanya kalau diinjak

Monster adalah objek baru `src/objects/Monster.js`, muncul di **semua layar
kecuali 2-2** (seluruh tengahnya jurang, tidak ada tanah untuk berpijak).
Aturan mainnya:

| Kontak | Akibat |
|---|---|
| Pemain jatuh menimpa kepala monster | Monster mati (animasi `mush_die`), pemain terpantul `PHYSICS.stompBounce` = 300 px/s |
| Pemain menyentuh dari samping / bawah | Pemain mati, sama seperti kena duri (`killPlayer('monster')`) |

**Ukuran: monster setinggi pemain.** Sprite aslinya 80×64 px per frame, tapi
gambar jamurnya hanya menempati 30×35 px di dasar frame (banyak ruang kosong).
Dengan `MUSH_SCALE = 1.2` gambar terlihat jadi **36×42 px** — tinggi persis
sama dengan Araksa (27×42 px). Body fisika 28×34 px diletakkan mengikuti
`MUSH_CONTENT` (kotak isi gambar), bukan frame 80×64.

> Versi pertama memakai skala 0,5 → gambar hanya 15×17,5 px (sepertiga MC),
> sementara body-nya 30×24 px alias **dua kali lebih lebar dari gambarnya**.
> Akibatnya pemain bisa mati padahal secara visual belum menyentuh monster.
> Sekarang body selalu lebih kecil dari gambar.

Membedakan "injak" dari "tabrak" tanpa callback fisika terpisah:

```js
const falling = player.body.velocity.y > 30;
const feetAboveHead = player.body.bottom <= this.body.top + 12;
return falling && feetAboveHead;
```

Toleransi 12 px dipakai karena saat overlap terdeteksi body sudah saling
menembus sedikit. Kalau pemain berjalan mendatar, `velocity.y` mendekati 0
sehingga otomatis dihitung tabrak.

**Kenapa patroli memakai batas kolom, bukan deteksi tepi fisika.** Rentang
dari data level (`range` dalam tile) dirapatkan lagi ke tepi platform
sebenarnya dengan membaca grid tile di baris monster itu. Posisi juga
di-`Clamp` tiap frame karena fisika bisa mendorong sedikit keluar batas.
`range: 1` berarti monster **penjaga diam** (`guarding`) — tanpa penanda itu
arahnya berbalik tiap frame dan sprite berkedip kiri-kanan.

**Penempatan tidak boleh di jalur pendaratan.** Ini pelajaran paling mahal
dari pengujian bot:

| Layar | Salah | Akibat | Benar |
|---|---|---|---|
| 2-3 | c6 | 13 kematian / 5 sesi — pemain mendarat dari lompatan panjang lalu langsung menabrak | c8 |
| 3-3 | c27 | 17 kematian — mendarat dari papan bergerak tepat di depan monster | c28 |
| 3-4 | c25 | 3 kematian — sama, papan bergerak | c26 |

Cara memastikannya: bandingkan jumlah kematian bot **dengan** dan **tanpa**
monster di layar yang sama. Kalau angkanya jauh berbeda, monster itu yang
salah tempat — bukan botnya. Contoh terukur di 2-3: 13 kematian dengan
monster vs 0 tanpa monster, lalu 0 vs 0 setelah digeser.

`validate-levels.mjs` memeriksa 6 hal untuk setiap monster: hanya di layar
yang diizinkan, berdiri di tile padat, minimal 2 tile dari spawn, rentang
patroli di dalam platform, tidak menutupi zona goal, dan tidak bertabrakan
dengan rute papan bergerak. Pemeriksaan struktural itu **tidak cukup** —
jarak ke titik pendaratan hanya ketahuan dari menjalankan bot.

Aset memakai varian *without VFX* (80×64 per frame) dan dimuat langsung lewat
`load.spritesheet` — tidak digabung ke canvas seperti Araksa, karena tiap
animasi sudah punya jumlah frame berbeda (Idle 7, Run 8, Die 15). Paket
mentahnya tidak di-commit (lihat `CREDITS.md`).

---

### 11. Gerbang tujuan dibuat berlapis supaya jelas terlihat

Gerbang versi pertama cuma kotak isi ber-alpha 0.14 dengan garis tepi 2 px.
Di antara papan kayu dan pohon mati, pemain tidak bisa menemukannya —
laporan yang masuk: "perbagus gerbangnya, seperti cahaya atau apapun, sehingga
jelas di mata". Gerbang sekarang disusun tujuh lapis, dari yang paling jauh
terbaca sampai yang paling dekat:

| Lapis | Bentuk | Fungsi |
|---|---|---|
| 1. Berkas cahaya | Trapesium yang memudar ke atas (`tex_goal_beam`) | Terlihat dari seberang layar |
| 2. Halo | Kotak emas berdenyut di belakang gerbang | Menarik perhatian di antara dekor |
| 3. Isi gerbang | Kotak cahaya berdenyut | Terbaca sebagai "pintu", bukan noda |
| 4. Bingkai lengkung | `strokeRoundedRect` sudut atas dibulatkan selebar gerbang | Memberi bentuk gapura |
| 5. Pendar lantai | Elips emas di kaki gerbang | Menyambung gerbang ke tanah |
| 6. Titik cahaya | Partikel `tex_mote` naik dari dalam gerbang | Gerbang terasa hidup |
| 7. Label | Teks "TUJUAN" naik-turun di atas gerbang | Tidak perlu ditebak |

Semua digambar prosedural, tanpa aset baru, dan ukurannya mengikuti `goal`
tiap level — gerbang 2×3 dan 2×2 sama-sama pas. Bingkai sengaja berada di
`DEPTH.player + 1` supaya Araksa terlihat **masuk ke dalam** lengkung gerbang,
bukan menutupi gerbangnya.

**Dua kesalahan yang ditemukan saat mengerjakannya:**

| Masalah | Penyebab | Perbaikan |
|---|---|---|
| Berkas cahaya bergaris-garis horizontal | Digambar sebagai 22 pita `fillRect` bertumpuk; tepi tiap pita terlihat | Gradasi di-*bake* sekali ke canvas (`tex_goal_beam`), lalu dipakai sebagai satu gambar |
| Berkas menutupi judul level di kanan atas | Berkas menjulang sampai `y = 0`, sedangkan judul HUD ada di `y ≈ 22` dan warnanya juga krem terang | Berkas berhenti di `baseY - 46`; `verify.mjs` memeriksa `beamTop >= 46` di semua level |

Titik cahaya memakai tekstur `tex_mote` (gradient radial 16×16), bukan
`tex_dust` yang kotak 3×3 — kalau diperbesar, kotak itu terlihat seperti
piksel kasar.

---

## Cara Mengganti Placeholder dengan Aset Asli

Desain sengaja dibuat agar penggantian aset **hanya menyentuh satu file**.

### Mengganti sprite tunas / Rara / duri / biji

1. Taruh file PNG di `assets/game/`, misalnya `tunas_a.png`.
2. Daftarkan di `src/data/assets.js` pada objek `IMAGES`:
   ```js
   export const IMAGES = {
     // ...
     tex_tunasA: img('tunas_a.png'),
   };
   ```
3. Selesai. `BootScene` akan memakai file itu, dan **melewati** pembuatan
   placeholder untuk key yang sudah ada.

> Catatan: `BootScene` membuat placeholder **hanya jika** teksturnya belum ada,
> jadi cukup menambahkan baris di `IMAGES` — tidak perlu mengubah kode lain.
> Ukuran body fisika di `Player.js` mungkin perlu disesuaikan kalau sprite baru
> jauh lebih besar/kecil.

### Mengganti audio

Semua slot audio terdaftar di `SOUNDS` pada `src/data/assets.js`. Cukup ganti
satu baris di sana — tidak perlu menyentuh `AudioManager` atau scene mana pun:

```js
export const SOUNDS = {
  jump: new URL('../../assets/sound/sounds/jump.wav', import.meta.url).href,
  // ...
};
```

Yang perlu diketahui:

- **Decode ditunda sampai interaksi pertama.** Browser memblokir `AudioContext`
  sebelum ada klik/tombol, jadi `register()` hanya menyimpan URL. Jangan pindahkan
  decode ke `register()` — dulu itu menyebabkan semua berkas hilang percuma.
- **Semua SFX dinormalkan ke peak 1,0** saat decode. Jadi berkas pengganti tidak
  perlu volume yang sama dengan yang lama; cukup ganti filenya.
- **Volume per slot** diatur lewat tabel `SFX_VOLUME` dan `BGM_VOLUME` di
  `AudioManager.js`.
- **Musik di-loop otomatis** (`loop = true`). Kalau berkas musik pengganti punya
  sambungan loop yang kasar, tambahkan namanya ke penanganan `makeSeamlessLoop()`
  di `AudioManager.js` — atau biarkan, dan akan terdengar "klik" tiap putaran.
- Kalau berkas gagal dimuat, `AudioManager` memakai bunyi osilator cadangan
  sehingga game tetap bersuara dan tidak pernah crash.

Tombol **M** mematikan/menyalakan suara; statusnya disimpan di `localStorage`
(`tunas.muted`).

---

## Struktur Proyek

```
tunas/
  index.html
  package.json
  vite.config.js             # build satu-file (vite-plugin-singlefile)
  CREDITS.md
  NOTES.md
  validate-levels.mjs        # validator: BFS solvability + keamanan spawn
  src/
    assets/                  # latar PNG + tilemap_packed.png + araksa/*.png
    main.js                  # konfigurasi Phaser.Game
    config.js                # GAME_W/H, PHYSICS, STATS, COLORS, DEPTH
    GameState.js             # chosen, sacrificed, levelIndex, deaths
    data/
      assets.js              # IMAGES, CROPS, ARAKSA_SHEET/ORDER, ANIMS, MUSH
      tileset.js             # TILE, indeks tile Kenney, pickTile, colToX/rowToY
      levels.js              # 10 layar sebagai grid ASCII 32x18 + metadata
      story.js               # semua teks cerita
    objects/
      Player.js              # coyote, buffer, variable jump, timer layu
      Hazard.js              # duri
      Monster.js             # Mushroom: patroli, injak = mati, samping = mati
      Bridge.js              # jembatan hasil pengorbanan
      CrumblePlatform.js     # peti runtuh (<= 20 baris logika)
      MovingPlatform.js      # papan bergerak + carry pemain (<= 20 baris)
      Companion.js           # tunas A & B yang mengikuti Araksa
    scenes/
      BootScene.js           # preload, clean tileset, platform tex, placeholder
      MenuScene.js           # judul, MULAI, KREDIT
      StoryScene.js          # teks cerita antar-stage
      LevelScene.js          # SATU scene generik untuk semua layar
                             #   + export buildLevel(scene, levelIndex)
      NitaScene.js          # dialog Nita -> biji jatuh -> tunas tumbuh
      ChoiceScene.js         # layar pilihan pengorbanan
      BridgeBuildScene.js    # popup kanvas: susun 6 papan jadi jembatan
      EndingScene.js         # biji -> pohon -> dunia hijau -> kredit
    ui/
      AudioManager.js        # audio aman (tidak pernah error)
      audioInstance.js       # instance tunggal (hindari circular import)
      DialogueBox.js         # panel dialog + word-wrap (tanpa potret)
      WitherBar.js           # bar timer layu
```

Aset gambar ada di `assets/` (bukan `src/`): `game/` (latar + tileset Kenney),
`npc/` (Nita), `characters/araksa/` (Araksa), `monsters/mushroom/` (3 sprite
monster), `kenney/` (tilemap asli), `background/` (arsip).

### Kenapa gambar ada di `assets/game/` bukan `public/`

Gambar di-import lewat `new URL('../../assets/game/x.png', import.meta.url)` sehingga
Vite memasukkannya ke bundel. Dengan `vite-plugin-singlefile` +
`assetsInlineLimit` besar, semuanya jadi data URI di dalam **satu file
`dist/index.html`**.

Ini penting: kalau memakai `<script type="module">` + file `.js` terpisah,
membuka `index.html` lewat `file://` akan **diblokir CORS** oleh browser
(`Cross origin requests are only supported for protocol schemes...`).
Dengan satu file inline, game bisa dibuka cukup dengan klik dua kali.

### Kenapa recolor, bukan `setTint`, untuk dunia yang pulih

`setTint` di Phaser bersifat **perkalian warna**, jadi hanya bisa menggelapkan.
Men-tint langit cokelat dengan hijau menghasilkan cokelat gelap, bukan hijau.
Karena itu `BootScene.makeHealedTextures()` mengubah piksel per channel:
luminance dipertahankan, lalu dipetakan ke palet hijau. Hasilnya benar-benar
hijau. Tekstur `*_healed` dipakai di `EndingScene.healWorld()`.

---

## Game Feel yang Diimplementasikan

Semua di `src/objects/Player.js` dan `src/config.js` → `PHYSICS`:

| Fitur | Nilai | Lokasi |
|---|---|---|
| Gravitasi | 1400 | `PHYSICS.gravity` |
| Kecepatan jatuh maks | 700 | `PHYSICS.maxFall` |
| Coyote time | 100 ms | `PHYSICS.coyoteMs` |
| Jump buffer | 120 ms | `PHYSICS.jumpBufferMs` |
| Variable jump | × 0.45 | `PHYSICS.jumpCutMul` |
| Akselerasi tanah | 2600 px/s² | `PHYSICS.accelGround` |
| Akselerasi udara | 2100 px/s² | `PHYSICS.accelAir` |
| Deselerasi tanah | 3200 px/s² | `PHYSICS.decelGround` |
| Respawn instan | ~70 ms + shake 120 ms | `LevelScene.handleDeath` |

Tambahan *juice* (tidak melanggar larangan mekanik baru):
squash & stretch saat lompat/mendarat, getar kamera saat mati, partikel daun
saat ending, bar layu berkedip saat kritis.

---

## Kendali

| Tombol | Fungsi |
|---|---|
| Panah Kiri / `A` | Bergerak kiri |
| Panah Kanan / `D` | Bergerak kanan |
| Spasi / Panah Atas / `W` | Lompat (tahan = lebih tinggi) |
| `R` | Respawn manual |
| `F` | Layar penuh (fullscreen) |
| Spasi / klik | Lanjut teks cerita |
| `A` / `B` atau klik | Pilih tunas yang dikorbankan |

Monster Mushroom tidak punya tombol khusus: cukup **loncat dan mendarat di
atasnya** untuk membunuhnya. Menyentuhnya dari samping atau dari bawah sama
berbahayanya dengan duri.

### Overlay debug lompat (`?debug=1`)
Tambahkan `?debug=1` di URL (mis. `http://127.0.0.1:5175/?debug=1`) untuk
menampilkan kotak jangkauan lompat di sekitar Araksa: tinggi naik dan jarak
datar yang mungkin dicapai dengan `STATS` yang sedang aktif, plus label
`naik=… (nT) celah=… (nT)` di kiri bawah. Hanya muncul dengan parameter itu —
di build final tidak ada apa pun yang tampil.

Berguna saat menaruh platform: kalau kotak hijau tidak menyentuh platform
berikutnya, level itu mustahil.

---

## Catatan Tema "Lose to Win"

Inti tema diwujudkan secara struktural, bukan hanya naratif:

1. **Stage 2 layar 2 (2-2) mustahil dilompati.** Pemain *harus* gagal.
   Ini dibuktikan otomatis oleh `validate-levels.mjs`, yang menandai level
   `pit` sebagai "JATUH (sesuai desain)".
2. **Kegagalan itu membuka mekanik baru** (jembatan), bukan menghukum pemain.
3. **Pilihan bersifat permanen** dan tidak ada yang lebih baik: A cepat tapi
   cepat layu, B tahan lama tapi lambat.
4. **Stage 3 memakai satu set layar yang sama** untuk kedua pilihan, dengan
   jalur alternatif (tangga batu) supaya Tunas B yang lompatnya rendah tetap
   bisa menamatkan.
5. **Ending mengulang pola yang sama**: tunas terakhir mengorbankan dirinya
   supaya dunia bisa tumbuh.

---

## Desain 10 Layar

Batas lompat yang dipatuhi (dihitung dari `STATS` + gravitasi 1400, dinyatakan
dalam tile 30 px):

| Tunas | Naik maks | Celah datar maks | Speed | Timer layu |
|---|---|---|---|---|
| default (bawa A+B) | 3,7 T | 6,0 T | 225 | 30 s |
| A | 4,6 T | 8,4 T | 285 | 18 s |
| B | 3,1 T | 4,6 T | 190 | 45 s |

Batas desain yang dipakai sengaja lebih konservatif dari kemampuan asli, supaya
level tetap enak dimainkan (tidak menuntut lompatan sempurna):

- `default`: naik ≤ 2 T, celah ≤ 4 T
- `A`: naik ≤ 3 T, celah ≤ 6 T
- `B`: naik ≤ 2 T, celah ≤ 3 T

| Layar | Ide utama | Rintangan yang dipakai | Jalur ganda |
|---|---|---|---|
| 1-1 | Tanah datar untuk mengajarkan jalan & lompat | 13 papan bertangga, **1 monster** (setelah Nita) | Tidak |
| 1-2 | **Panjat sawah terbuka**: naik 4 tingkat lalu turun ke goal | 2 papan, 3 duri, **1 monster** | **Ya** (jalur bawah) |
| 1-3 | Lompatan lebih jauh, ritme tiga platform | 14 papan bertangga, 1 duri, **1 monster** | Tidak |
| 2-1 | Mendaki tiga tingkat; duri menghukum jatuh | 7 papan bertingkat, 3 duri, **2 monster** | Tidak |
| 2-2 | **Jurang mustahil** — pengorbanan dipaksa | Jurang 18 tile (tanpa platform), tanpa monster | Tidak |
| 2-3 | Menyeberang lewat peti yang runtuh | 4 papan, peti runtuh ×2, tanpa tanah di tengah, **2 monster** | Tidak |
| 3-1 | Dua jalur: lompat tinggi vs jalur bawah | 15 papan, pilar, papan bergerak, **2 monster** | **Ya** |
| 3-2 | Tangga naik bertingkat dengan duri di lantai | 5 papan bertingkat, 3 duri, **2 monster** | **Ya** |
| 3-3 | Kombinasi peti runtuh + papan bergerak | 6 papan, peti runtuh ×2, papan bergerak, **2 monster** | **Ya** |
| 3-4 | Menuju titik pembusukan (ending) | 5 papan, peti runtuh, papan bergerak, **1 monster** | **Ya** |

Jumlah papan di tabel ini hanya yang **bisa dipijak**. Papan bertangga itulah
yang membuat layar tidak terasa kosong tanpa mengubah jalur tempur.

Catatan: 2-3 dan seluruh stage 3 dimainkan **setelah** pengorbanan, jadi celah
di sana dibatasi ≤ 3 tile supaya Tunas B (lompat paling rendah) tetap bisa
menamatkan. Layar stage 3 punya dua jalur sehingga A dan B sama-sama sampai.

### Revisi kepadatan — layar tidak lagi terasa kosong

Umpan balik pertama saat playtest: layar terasa kosong, langitnya terlalu luas
dibanding papan yang bisa dipijak. Karena itu seluruh 9 layar yang bisa
dimainkan diisi ulang (2-2 **tidak** disentuh, lihat catatan di bawah).

Kepadatan dihitung sebagai `jumlah sel #/=/− ÷ (32 × 18)`:

| Layar | Sebelum | Padat pertama | **Sekarang** | Sel ditambah |
|---|---|---|---|---|
| 1-1 | 11,1% | 17,2% | **20,1%** | +52 |
| 1-2 | 7,8% | 12,7% | **9,2%** | +8 |
| 1-3 | 5,4% | 11,6% | **13,0%** | +44 |
| 2-1 | 13,9% | 19,4% | **16,0%** | +12 |
| 2-2 | 4,9% | 4,9% | **4,9%** | 0 (sengaja) |
| 2-3 | 8,0% | 15,6% | **10,8%** | +16 |
| 3-1 | 10,6% | 16,0% | **18,9%** | +48 |
| 3-2 | 14,6% | 18,8% | **14,6%** | 0 |
| 3-3 | 8,7% | 14,1% | **10,8%** | +12 |
| 3-4 | 5,9% | 11,5% | **8,0%** | +12 |

Rata-rata naik dari 9,1% ke 12,6% (tanpa 2-2: 9,5% → 13,5%).

> **Kenapa "Padat pertama" lebih tinggi dari "Sekarang"?** Angka 15,4% itu
> menipu: 45 papan di 5 layar ternyata **tidak bisa dipijak sama sekali**
> (lihat bagian berikutnya). Yang dihitung sekarang hanya papan yang benar-benar
> terjangkau. Jumlah tile yang **bisa dipijak** justru naik: 678 → 727 (+49).
> Kepadatan yang lebih rendah dengan papan yang bisa dipijak lebih baik daripada
> kepadatan tinggi berisi hiasan mengambang.

**2-2 tetap 4,9%.** Layar itu adalah jurang pengorbanan: pemain **harus** jatuh.
Menambah papan di sana akan memberi jalan menyeberang dan membatalkan inti
mekanik "lose to win", jadi layar itu dibiarkan kosong dengan sengaja.

#### Aturan penempatan papan tambahan

Papan baru tidak boleh sekadar "diisi ke ruang kosong". Yang dipakai adalah
aturan yang dihitung dari fisika, bukan tebakan:

```
Pemain berdiri di permukaan S:  kaki 30·rS,  kepala 30·rS−30
Lompat penuh menaikkan kepala 112 px  →  puncak kepala 30·rS−142
Papan P di baris rP menempati pita [30·rP, 30·rP+15]

Kepala membentur P kalau  30·rP+15 > 30·rS−142  DAN  30·rP+15 < 30·rS−30
                          →  rP ∈ { rS−5, rS−4, rS−3, rS−2 }
                          (ditambah rP = rS−1, papan menutup ruang berdiri)
```

Artinya: **papan hanya bisa dipanjat dari samping.** Pemain yang melompat
tepat di bawah papan selalu membentur sisi bawahnya lebih dulu, karena kepala
hanya 30 px di atas kaki sedangkan papan cuma 15 px tebal. Papan yang berada
1–5 baris di atas sebuah permukaan **dengan kolom bertumpuk** memotong lompatan.

Karena itu papan tambahan hanya diletakkan:

1. **≥ 6 baris di atas permukaan mana pun** (180 px, jauh di atas jangkauan
   kepala 112 px) — aman, hanya jadi "langit-langit tinggi";
2. **atau bergeser kolom** sehingga tidak bertumpuk dengan permukaan di
   bawahnya — dipanjat diagonal dari samping.

Bentuk yang dipakai karena itu adalah **tangga diagonal**: tiap undakan naik
2 baris (60 px < 112 px, jadi terjangkau) dan bergeser tepat selebar papan
(4 kolom), sehingga tidak ada kolom yang bertumpuk antar undakan.

> Derivation di atas menjelaskan **kenapa** papan bertumpuk harus dihindari,
> tapi batas "≥ 6 baris" ternyata terlalu longgar untuk pemain, bukan untuk
> lompatan. Yang menentukan bukan hanya kepala membentur papan, tapi apakah
> **monster setinggi 42 px masih bisa dilompati**. Papan 3 baris di atas
> permukaan (`rS−3`) menyisakan 91 px — cukup. Papan `rS−2` hanya 61 px, dan
> itu sudah membuat pemain terjebak di depan monster. Batas yang benar-benar
> dipakai ada di tabel aturan di bawah.

Batas lain yang dipegang:

- tidak menimpa tile lama (jalur lama utuh 100%);
- tidak di 2 kolom sekitar titik spawn;
- tidak di zona goal (kotak goal menjulang ke atas);
- tidak di kolom peti runtuh / papan bergerak (mekanik tidak boleh dilewati);
- di atas kolom jurang hanya boleh baris ≤ 10, supaya papan tidak jadi
  jembatan gratis yang melewati jurang / peti runtuh;
- celah ≥ 1 kolom dari papan lain di baris yang sama, supaya papan tidak
  menyatu jadi satu platform panjang yang mengubah bentuk level.

#### Cacat yang baru ketahuan: 45 papan tidak bisa dipijak

Revisi padat pertama **lolos semua uji yang ada saat itu** — `validate-levels`
PASS, `verify.mjs` 48/48, `botplay` 15/15 — tapi tetap cacat. Penyebabnya
validator lama mengabaikan **tinggi badan pemain**: ia menganggap papan bisa
dipijak asal selisih barisnya di bawah batas lompatan.

Kenyataannya papan di baris 3–10 dengan tanah di baris 16 mustahil dijangkau
karena tidak ada undakan perantara. Hasil audit dengan model sadar head-bonk:

| Layar | Papan tak terjangkau | Tile |
|---|---|---|
| 1-1 | 9 dari 9 | 28 |
| 1-3 | 12 dari 12 | 41 |
| 2-3 | 10 dari 10 | 38 |
| 3-2 | 6 dari 6 | 22 |
| 3-4 | 8 dari 8 | 30 |

Papan itu memakai tile yang **sama** dengan platform asli, jadi pemain
menganggapnya bisa dipijak dan mencoba melompatinya berulang kali tanpa tahu
sebabnya. Itu lebih buruk daripada layar kosong: kepadatan tinggi yang berbohong.

Perbaikannya bukan menambah papan sampai angkanya naik, tapi **membangun ulang
dari baseline `62afc6a`** yang sudah terbukti 0 papan tak terjangkau, lalu
menambah papan satu per satu dengan syarat: sesudah ditambahkan, tidak ada
papan yang jadi tak terjangkau dan jalur goal tetap terbuka. Jadi setiap papan
yang ada sekarang **dijamin bisa dipijak berdasarkan konstruksi**, bukan klaim.

Alat yang dipakai ada di `validate-levels.mjs` (`reachableSet`): BFS atas
permukaan pijak, memakai fisika asli (`gravity 1400`, `dt 1/60`) dan ketiga
set `STATS`. Dua koreksi dibanding validator lama:

1. Titik lompat harus kolom yang tidak terhalang papan di atasnya
   (baris `rS−5 .. rS−1`) — kalau terhalang, kepala membentur.
2. Pemain boleh **berjalan di sepanjang permukaan lalu melompat dari kolom mana
   pun**, bukan hanya dari ujungnya. Model yang hanya mencoba ujung membuat
   papan yang sebenarnya terjangkau terlihat mustahil (alarm palsu).

Alat itu diverifikasi dengan menjalankannya pada baseline `62afc6a`: hasilnya
0 papan tak terjangkau di semua layar. Jadi kerusakannya memang regresi, bukan
model yang terlalu ketat.

#### Jebakan yang sempat terjadi: "Lompat penuh — hanya 9px"

Versi padat pertama **lolos validator dan 14/15 sesi bot**, tapi
`verify.mjs` menangkap regresi: uji tinggi lompat mengukur kenaikan hanya
9 px. Penyebabnya papan baru di baris 13 di atas tanah — tepat di jalur lari
pertama dari titik spawn. Pemain melompat, kepalanya membentur papan, dan
lompatannya terpotong.

Kegagalan ini **berulang berkali-kali** selama perbaikan keterjangkauan, dan
tiap kali penyebabnya sama: papan rendah menjadi langit-langit. Angka yang
sempat terukur: lompatan 0 px (papan baris 14), 61 px (baris 13), 9 px
(baris 12 di koridor spawn). Botplay juga menangkapnya dari sisi lain —
165 kematian di 7 sesi, karena monster setinggi 42 px tidak bisa dilompati
saat ruang kepala tinggal 45–75 px.

Aturan yang akhirnya ditegakkan, semuanya berasal dari kegagalan nyata:

| Aturan | Alasan |
|---|---|
| Papan baru hanya di baris 4–13 | Baris 14–15 menyisakan 45–61 px ruang kepala, tidak cukup melompati monster |
| ≥ 3 baris di atas permukaan pijak | Baris `rS−2` menyisakan 61 px; `rS−3` menyisakan 91 px |
| Tidak menumpuk 1–3 baris di atas papan lama | Papan lama itu ikut jadi tak terjangkau (kepala membentur papan baru) |
| Tidak di kolom duri ± 2 | Pemain harus **melompati** duri, bukan merunduk di bawah papan |
| Koridor spawn (`spawn−2 .. spawn+12`) bebas papan di baris ≥ 12 | `verify.mjs` menguji lompatan penuh di sini; pemain juga butuh ruang untuk monster pertama |
| Celah ≥ 1 kolom dari papan lain di baris sama | Supaya tidak menyatu jadi dinding/langit-langit panjang |

Pelajaran: **"lolos bot" belum cukup** — bot bisa kebetulan tidak melompat di
titik yang salah, sementara pemain manusia akan melakukannya. Dan **"lolos
validator" juga belum cukup** kalau validatornya tidak memodelkan tinggi badan
pemain.

#### Hasil akhir perbaikan

| Uji | Hasil |
|---|---|
| `validate-levels.mjs` | PASS — 160 permukaan pijak, **semua** terjangkau dari spawn |
| `verify.mjs` | 48 PASS / 0 FAIL / 0 ERR |
| `botplay.mjs` | **15/15 sesi lolos**, 9 kematian total |

3-2 tidak mendapat papan baru: duri di kolom 8/16/24 memblokir semua kandidat
yang sah, dan memaksakan papan di sana justru membuat bot gagal. Layar itu
sudah 14,6% — di atas rata-rata — jadi dibiarkan apa adanya.

### Dekorasi panggung dari tile Kenney

Agar layar tidak hanya padat tapi juga hidup, tiap stage mendapat lapisan
dekorasi di latar (`buildStageDecor`). Semua prop dibuat dari tile
`assets/kenney/Tilemap/tilemap_packed.png` — tidak ada art baru, tidak ada
aset hasil generative AI.

| Stage | Tema | Prop yang dipakai |
|---|---|---|
| 1 | desa & sawah (hidup) | rumah kaca, jerami, jerami kubah, pagar, para-para, labu, lentera, bunga matahari, semak, tanaman, gembor, sulur |
| 2 | perjalanan (mulai gersang) | jerami kubah, peti, karung, ember, pot, rumput kering, sekop, semak |
| 3 | pembusukan (mati) | pohon mati, ranting, rumput kering, peti, karung, pot |

Prop ditata dalam dua lapis: lapis belakang berukuran kecil dan agak pudar
(alpha ~0,55) untuk memberi kedalaman, lapis depan ukuran penuh di garis
tanah. Semuanya **tanpa body fisika** dan diberi `depth: DEPTH.decorBack`,
jadi tidak pernah menghalangi pemain maupun platform.

Layar dengan `backdrop === 'farm'` (1-2) dilewati, karena di sana latar sudah
dibangun penuh dari prop Kenney oleh `buildFarmBackdrop` — kalau ditambah lagi
propnya akan dobel.

Daftar prop yang tersedia ada di `BootScene.makePropTextures()`
(`prop_greenhouse`, `prop_fence`, `prop_hay`, `prop_haydome`, `prop_trellis`,
`prop_pumpkin`, `prop_lantern`, `prop_sunflower`, `prop_shovel`,
`prop_watercan`, `prop_bucket`, `prop_pot`, `prop_vine`, `prop_bush`,
`prop_plants`, `prop_drygrass`, `prop_garden`, `prop_crate`, `prop_sack`,
`prop_branch`, `prop_deadtree`). Menambah prop baru cukup menambah entri di
`makePropTextures()` lalu memakainya di `STAGE_DECOR`.

### Revisi layar 1-2 — "Panjat Sawah" (terbuka)

Versi sebelumnya berupa ruang silo tertutup (dinding tebal, balok langit-langit,
tiang menggantung). Balok-balok itu tidak pernah dipijak, jadi dihapus: layar
kini terbuka dan hanya menampilkan papan yang benar-benar dipakai bermain.

Latar layar ini **100% tile Kenney** (tidak memakai PNG langit lama):
rumah kaca (tile 64–71/80–87/96–103), pohon mati (92–95/108–111),
pagar (38–41), dan tanaman layu (104–107) di atas langit polos. Semua dekor
hanya visual — tanpa body fisika, jadi tidak menghalangi platform.

> Revisi lanjutan: bukit tanah berundak yang dulu digambar semi-transparan
> (alpha 0.5/0.6) di garis horizon **dihapus**. Di layar ia terbaca sebagai
> "bayangan" blok di belakang papan. Sisa latar: langit polos + prop solid,
> ditambah satu kotak gelap di bawah `GROUND_Y` supaya jurang tetap terbaca
> sebagai jurang (duri di dasarnya kelihatan).

Urutan pendaratan (grid 32×18, permukaan tanah baris 16):

| Titik | Posisi | Lebar | Celah dari sebelumnya | Beda tinggi |
|---|---|---|---|---|
| Tanah awal | c0–6, r16 | — | — | — |
| A | c8–9, r15 | 2 T | 1 T | naik 1 T |
| A2 (jaring aman) | c12–14, r15 | 3 T | 2 T | turun 0 T |
| B | c11–13, r13 | 3 T | 0 T | naik 2 T |
| C | c15–16, r11 | 2 T | 1 T | naik 2 T |
| D | c18–20, r9 | 3 T | 1 T | naik 2 T |
| F (jalur bawah) | c18–19, r13 | 2 T | 0 T | turun 4 T |
| E | c22–23, r12 | 2 T | 1 T | turun 3 T |
| Tanah akhir | c26–31, r16 | — | 2 T | turun 4 T |

Jalur utama memanjat 4 tingkat (r15 → r13 → r11 → r9) lalu turun ke goal;
A2 dan F memberi jalur bawah/jaring aman kalau pemain meleset. Batas lompat
yang dipakai: **naik ≤ 2 tile, celah ≤ 2 tile** (masih di bawah batas
`default` 3,7 tile naik / 6 tile celah). Duri: satu di tepi tanah awal (c6)
dan sepasang di dasar jurang (c24–25). Tidak ada mekanik baru.

Hasil uji: bot keyboard lolos 1-2 tanpa mati; seluruh 15 sesi bot (semua
tunas) lolos dengan 0 mati dan 0 error.

---

## Bug yang Ditemukan & Diperbaiki

Beberapa bug hanya kelihatan dari tangkapan layar atau dari bot, bukan dari kode.

| Gejala | Penyebab | Perbaikan |
|---|---|---|
| Grid tipis di seluruh dunia | Setiap tile Kenney punya bingkai gelap 2px | `makeCleanTileset()` memotong 2px tiap sisi |
| Peti/papan gepeng | Satu tile 18px diregangkan jadi 90px | Tekstur utuh `plat_*_N` (tile disusun, bukan diregangkan) |
| Layar **hitam total** saat adegan Nita | `LevelScene` mem-pause diri saat fade-in masih berjalan; tween kamera ikut berhenti di alpha 1 | `pauseForOverlay()` memanggil `cameras.main.resetFX()` sebelum pause |
| Dialog Nita tidak terlihat (dunia tetap tampak) | Urutan scene: `Level` ada setelah `Nita`, jadi level menggambar di atasnya | `this.scene.bringToTop('Nita'/'Story'/'Choice')` |
| Story intro dari menu cuma cokelat kosong | Tidak ada scene di belakang `Story` saat dibuka dari menu | `StoryScene` menggambar langit sendiri kalau tidak ada level di belakang |
| Lubang jatuh terlihat seperti langit | Tidak ada latar bawah tanah | Rectangle gelap dari `GROUND_Y` ke bawah |
| Pemain bisa melompat **melewati** gerbang goal lalu terjebak di dinding kanan (3-3) | Zona trigger hanya setinggi gerbang (3 tile) | Zona trigger diperpanjang sampai atas layar |
| Pemain keluar layar dan hilang (2-1) | Tidak ada batas di tepi | Dinding tak terlihat di `x=-8` dan `x=GAME_W+8` |
| Mati berulang di titik spawn (3-3, 3-4) | Duri terlalu dekat spawn | `validate-levels.mjs` memeriksa jarak duri ≥ 2 tile dari spawn |
| `Cannot set properties of undefined (setting 'width')` | Field Player bernama `input` menimpa komponen input Phaser | Diganti `this.controls` |
| Listener `player-died` menumpuk | `scene.restart()` tidak menghapus listener | `events.off('player-died')` sebelum mendaftar ulang |
| Animasi Araksa error | 10 tekstur frame terpisah tidak bisa dianimasikan | Digabung jadi satu spritesheet `araksa` saat boot |
| Hover tombol menu terasa "delay" (baru nyala saat kursor sudah masuk separuh tombol) | Hit area container diberi rect `(-w/2, -h/2, w, h)`, padahal Phaser sudah menambahkan `displayOrigin` (`w/2, h/2`) sebelum menguji — area klik jadi bergeser 120 px ke kiri & 23 px ke atas | Rect hit area dimulai dari `(0, 0, w, h)` di `MenuScene.makeButton` dan `ChoiceScene.makeCard` |
| Tombol **MULAI** mati total setelah pemain kembali ke menu (mis. "MAIN LAGI" di ending) | `MenuScene.starting` di-set `true` di `startGame()` tapi tidak pernah di-reset; instance scene dipakai ulang sehingga menu berikutnya langsung `return` | `this.starting = false` + `this.creditsBox = null` di awal `create()` |
| Menekan **Spasi** di layar KREDIT malah memulai game | `keydown-SPACE`/`keydown-ENTER` didaftarkan global di `create()`, jadi tetap aktif walau kredit menutupi layar | `startGame()` berhenti kalau `this.creditsBox` terbuka; kredit ditutup oleh listener `keydown` sendiri yang dilepas manual (`keyboard.off`) supaya tidak menumpuk |
| Subtitle menu nyaris tak terbaca | Teks `#eec39a` di atas langit `#e0af86` = kontras **1.2:1** | Teks `#fff0d6` + pita gelap `0x3b2415` alpha 0.55 bergaris emas |
| Awan di menu terlihat gepeng memanjang | `langit1` (128×128) di-scale `(8, 4.4)` — melar 1.82× ke samping | Skala seragam `GAME_H / 128`, diulang horizontal |
| Monster di platform D (1-2) berjalan lalu **jatuh** ke jurang | Rentang patroli 3 tile (525–645) lebih lebar dari papan (540–630) | `Monster` membaca grid tile dan merapatkan rentang ke tepi platform sebenarnya |
| Monster terlihat **sepertiga tinggi MC**, tapi pemain mati padahal belum menyentuh | Skala 0,5 → gambar 15×17,5 px, sementara body 30×24 px (2× lebih lebar dari gambar) | `MUSH_SCALE` 1,2 (gambar 36×42 px, setinggi MC) + body 28×34 px mengikuti `MUSH_CONTENT` |
| Bot gagal di 3-3 (16 kematian di x=754) setelah monster ditambahkan | Monster kanan berpatroli sampai x=750, tepat di ujung jangkauan papan bergerak c20-22 — pemain yang masih di papan mati sebelum mendarat | Monster digeser; `validate-levels.mjs` menolak patroli yang menyentuh rute papan bergerak atau zona goal |
| Bot gagal 3-3 (17 kematian di kolom 26) setelah monster diperbesar | Monster c27 terlalu dekat titik pendaratan dari papan bergerak | Digeser ke c28; diverifikasi dengan membandingkan kematian bot dengan vs tanpa monster |
| Monster penjaga `range: 1` berkedip kiri-kanan | `step()` membalik arah tiap frame karena `minX == maxX` | Ditandai `guarding` → animasi `mush_idle` dan kecepatan 0 |
| `finishSequence()` error `Cannot read properties of undefined (reading 'fadeOut')` di skrip uji | Scene `Nita` sudah "aktif" tapi `create()` belum selesai, jadi `cameras.main` belum ada | Skrip uji mengecek `s.box && s.cameras.main && !s.done` sebelum memanggil |
| Layar terasa **kosong**, langit terlalu luas | Desain awal hanya menaruh papan yang benar-benar dipakai; sisanya ruang kosong | Kepadatan dinaikkan ke 8–20% per layar (lihat tabel di atas). 2-2 sengaja tetap 4,9% |
| **45 papan tidak bisa dipijak** di 1-1, 1-3, 2-3, 3-2, 3-4 | Validator lama mengabaikan tinggi badan pemain, jadi papan mustahil tetap "lolos". Papan itu memakai tile yang sama dengan platform asli, sehingga pemain mencoba melompatinya berkali-kali | `validate-levels.mjs` diberi BFS sadar head-bonk; layout dibangun ulang dari baseline `62afc6a` dan tiap papan diuji ulang sebelum diterima |
| Uji `verify.mjs` gagal: **"Lompat penuh — hanya 9px"** | Papan tambahan di baris 13 di atas tanah, tepat di jalur lari pertama dari spawn — kepala pemain membentur papan sehingga lompatannya terpotong | Papan baru dibatasi baris 4–13 dan koridor `spawn−2 .. spawn+12` dibebaskan dari papan baris ≥ 12 |
| Botplay: **165 kematian di 7 sesi** | Papan rendah jadi langit-langit: ruang kepala 45–75 px, monster setinggi 42 px tidak bisa dilompati | Papan baru minimal 3 baris di atas permukaan pijak (91 px) dan tidak boleh di atas kolom duri |
| Bot 1-2 gagal (8 kematian di kolom 23) | Papan baru di atas **jurang**: perencana lompat bot memilihnya sebagai target lalu melompat ke arah yang salah | Papan baru di atas kolom jurang dibatasi baris ≤ 10, jadi di luar jangkauan rencana lompat bot |
| Papan baru menyatu jadi satu platform panjang | Dua papan ditempatkan berdempetan di baris yang sama | Wajib celah ≥ 1 kolom dari papan lain di baris yang sama |
| **Pohon ending menutupi karakter utama** (MC hilang di dalam tajuk) | Pohon tumbuh **setelah** Araksa dibuat, dan semua objek di `EndingScene` memakai depth default `0` — jadi Phaser menggambar pohon di atas MC. Araksa juga berjalan ke `cx−26` untuk menanam, tepat di dalam batang (lebar 123 px) dan tajuk (222 px). Teks penutup ikut tertimpa 41 px | `araksa`/`tunas` diberi `DEPTH.player`; pohon, tajuk, dan pohon latar diberi `DEPTH.player−3/−5`. Araksa melangkah ke `cx−140` setelah menanam (`stepAside`). Teks penutup dipindah ke y=168, di atas tajuk |

---

## Yang Sengaja TIDAK Dibuat

Sesuai spec §10:

- Tidak ada dash, wall jump, inventori, atau skill tree.
- Tidak ada satu scene per layar (`LevelScene` generik + `data/levels.js`).
- Tidak ada aset hasil generative AI.
- Tidak ada `localStorage` untuk state penting (`GameState` objek biasa).

Catatan: **monster akhirnya dibuat** (lihat §10) setelah mekanik inti selesai —
spec membolehkannya sebagai tambahan terakhir. Yang tetap tidak dibuat: boss,
power-up, dan musuh yang menembak.

---

## Perintah

```bash
npm install          # pasang dependensi
npm run dev          # server pengembangan di http://127.0.0.1:5173
npm run build        # build statis ke dist/
npm run preview      # cek hasil build
node validate-levels.mjs   # buktikan semua level bisa diselesaikan A & B
```

Build memakai `base: './'` sehingga `dist/index.html` bisa dibuka langsung
dari folder mana pun.

---

## Checklist Sebelum Submission

- [x] Game bisa dimainkan dari menu sampai ending tanpa crash
- [x] Kontrol terasa enak (coyote 100ms, buffer 120ms, variable jump ×0.45)
- [x] Sistem pengorbanan berfungsi dan permanen
- [x] Pilihan A dan B sama-sama bisa menamatkan stage 3
- [x] Ending berjalan (biji -> pohon -> dunia hijau -> kredit -> Main Lagi)
- [x] Karakter utama tetap terlihat saat pohon ending tumbuh (dijaga `verify.mjs`)
- [x] Tidak ada aset generative AI
- [x] Build statis berjalan dibuka lewat `file://`
- [x] Tidak ada error di console saat bermain normal
- [x] Ukuran build di bawah batas 20 MB
- [ ] **Isi `[TODO]` di `CREDITS.md`** (nama pembuat + URL + lisensi aset karakter & latar, dan 6 file SFX)
- [x] Test di Chrome dan Firefox (keduanya lolos lewat `file://`)
- [x] Test di layar kecil (1366×768 sudah diuji)
- [x] Kemas `dist/index.html` + `CREDITS.md` ke `TUNAS.zip`

---

## Hasil Verifikasi Otomatis

Semua pengujian dijalankan dengan Playwright (Chromium) terhadap build nyata.

| Uji | Hasil |
|---|---|
| Validator level (`validate-levels.mjs`) | 10/10 lolos untuk tunas yang berlaku di stage-nya; 2-2 sengaja "JATUH (sesuai desain)" |
| Keamanan spawn | 0 duri menempel di titik spawn |
| Suite gabungan (`verify.mjs`) | **68 PASS / 0 FAIL / 0 ERR** |
| Bot keyboard (`botplay.mjs`, fisika asli) | **15/15** level×tunas lolos, 0 error |
| Playthrough penuh korbankan A | 1-1 → … → ENDING, tanpa error |
| Playthrough penuh korbankan B | 1-1 → … → ENDING, tanpa error |
| Build lewat HTTP | boot OK |
| Build lewat `file://` | boot OK, bisa dibuka dengan klik dua kali |
| Error console | 0 |

Skrip uji (`verify.mjs`, `botplay.mjs`, `validate-levels.mjs`) **tidak** ikut
dibundel ke `dist/` — hanya alat pengembangan.
