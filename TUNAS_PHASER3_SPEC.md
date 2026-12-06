# TUNAS: Game Spec untuk Phaser 3

> Dokumen ini adalah instruksi lengkap untuk AI coding agent. Bangun game sesuai dokumen ini, kerjakan bertahap sesuai urutan di bagian "Urutan Pengerjaan", dan jangan menambah fitur di luar scope.

## 1. Konteks

- **Event:** Gamitech Game Jam 2026 (48 jam, daring, tingkat nasional).
- **Tema:** "Lose to Win". Subjudul: *Kalah, gagal, atau berkorban bukanlah akhir dari segalanya.*
- **Deadline submission:** Minggu, 6 Desember 2026. Waktu sangat terbatas, jadi **scope kecil dan stabil lebih penting daripada fitur banyak**.
- **Genre:** 2D side-view platformer ala Celeste (kontrol presisi, level per layar, respawn instan).
- **Engine:** Phaser 3 (versi 3.80 atau lebih baru), JavaScript atau TypeScript.
- **Target build:** versi browser (WebGL) yang bisa dibuka langsung, dikemas jadi `.zip` siap main.

## 2. Aturan Kompetisi yang WAJIB Dipatuhi

- AI **hanya** untuk coding dan debugging.
- **Dilarang** aset hasil generative AI untuk: visual, model 3D, musik, SFX.
- Aset publik non-AI boleh, **wajib ada atribusi kredit** (buat file `CREDITS.md` dan layar credits di game).
- Tidak ada konten SARA, kebencian, pornografi, atau kekerasan ekstrem.
- Karya harus dibuat dalam 48 jam, tidak boleh memakai proyek lama.
- Catatan: panitia menyatakan naskah (teks cerita) boleh dibuat dengan AI. Simpan bukti tertulisnya.

**Konsekuensi untuk agent:** semua grafis awal memakai **placeholder** (kotak/bentuk sederhana yang digambar lewat kode `Graphics`), dan semua slot audio dibuat sebagai fungsi yang aman jika file audio belum ada. Jangan membuat atau mengunduh aset dari generator AI. Manusia yang akan mengganti placeholder dengan aset gratis (misalnya Kenney, OpenGameArt) beserta kredit.

## 3. Konsep Game

**Premis:** Dunia layu karena pembusukan yang berasal dari satu titik di puncak gunung. Seorang anak bernama **Rara** menemukan dua tumbuhan kecil yang bisa bergerak, **Tunas A** dan **Tunas B**, harapan terakhir dunia. Mereka mendaki menuju titik pembusukan.

**Inti "Lose to Win":** Di stage 2 pemain **jatuh ke jurang** (kegagalan). Dari kegagalan itu pemain harus **mengorbankan salah satu tunas** menjadi jembatan. Tunas yang tersisa menyeberang dan menjadi satu-satunya yang dimainkan sampai akhir. Di akhir game, tunas yang tersisa pun **mengorbankan dirinya**, ditanam sebagai biji, dan dunia hijau lagi. Kehilangan adalah cara untuk menang.

**Dua tunas (trade-off, tidak ada yang lebih baik):**

| | Tunas A (lincah) | Tunas B (tahan lama) |
|---|---|---|
| Kecepatan | tinggi | sedang |
| Tinggi lompat | tinggi | rendah |
| Timer layu | pendek | panjang |

## 4. Mekanik

### 4.1 Kontrol
- Panah kiri/kanan atau A/D: bergerak.
- Spasi, panah atas, atau W: lompat.
- R: respawn manual (opsional).
- Dukung keyboard saja. Sentuh/gamepad tidak perlu.

### 4.2 Fisika dan "game feel" (wajib, ini 30% penilaian)
Gunakan Arcade Physics. Implementasikan semuanya:
- **Coyote time:** 100 ms setelah meninggalkan tepi, masih bisa lompat.
- **Jump buffer:** 120 ms, tombol lompat yang ditekan sedikit sebelum mendarat tetap dihitung.
- **Variable jump height:** saat tombol lompat dilepas ketika masih naik, kecepatan vertikal dikali 0.45.
- **Respawn instan:** mati lalu kembali ke awal layar kurang dari 0.3 detik, tanpa layar loading.
- Gravitasi sekitar 1400, kecepatan jatuh maksimum sekitar 700.
- Akselerasi horizontal singkat (bukan instan) supaya terasa halus, tapi tetap responsif.

### 4.3 Nilai statistik tunas (letakkan di satu file konfigurasi `config.js`)

```js
export const STATS = {
  default: { speed: 220, jump: -380, witherTime: 30 }, // stage 1 dan awal stage 2
  A:       { speed: 270, jump: -430, witherTime: 18 }, // lincah, cepat layu
  B:       { speed: 190, jump: -340, witherTime: 45 }, // tahan lama, kurang lincah
};
```
Nilai ini adalah tebakan awal dan harus mudah diubah untuk tuning.

### 4.4 Timer layu
- Bar layu menurun terus selama bermain (detik, sesuai `witherTime`).
- Bar habis = mati = respawn instan di awal layar, bar penuh lagi.
- Warna bar atau sprite tunas makin pucat saat bar menipis.
- Reset ke penuh setiap pindah layar atau checkpoint.

### 4.5 Bahaya
- **Jurang:** jatuh melewati batas bawah layar = mati (kecuali jurang pengorbanan di stage 2, lihat 5.2).
- **Duri:** kontak = mati.
- Tidak ada monster di versi inti. Monster sederhana (patroli) hanya jika semua yang lain sudah selesai.

### 4.6 Sistem pengorbanan (fitur inti)
Di stage 2, jurang besar yang tidak bisa dilompati:
1. Pemain jatuh ke jurang pertama kali. Game **membeku** (input mati).
2. Muncul **layar pilihan**: dua kartu, Tunas A dan Tunas B, masing-masing menampilkan ikon/bar singkat untuk kecepatan, lompat, dan lamanya timer.
3. Pemain memilih tunas yang **dikorbankan**.
4. Animasi singkat (sekitar 1 detik): tunas yang dikorbankan berubah menjadi **jembatan** di atas jurang.
5. Tunas yang **tersisa** menjadi tunas aktif (`GameState.chosen`). Pemain respawn di tepi jurang dan menyeberang.
6. Pilihan ini **permanen** sampai akhir game. Hanya tunas terpilih yang dimainkan.

Jembatan memakai sprite yang sama untuk kedua pilihan, hanya beda warna.

## 5. Struktur Level

Semua level berupa **layar tunggal kecil** (satu layar satu tantangan), bukan level panjang. Gunakan tilemap yang didefinisikan lewat array di kode atau JSON sederhana, jangan memakai tool eksternal yang rumit.

### 5.1 Stage 1 (tutorial, 3 layar)
- Layar 1: jalan datar dan satu lompatan kecil (ajarkan lompat).
- Layar 2: lompat antar platform, ada duri (ajarkan bahaya dan respawn).
- Layar 3: lompat lebih jauh (ajarkan variable jump dan coyote time).
- Di akhir stage 1: Rara mendapat **dua tunas** (teks cerita singkat).
- Memakai statistik `default`.

### 5.2 Stage 2 (pengorbanan, 3 layar)
- Layar 1: platform dan duri, pemanasan.
- Layar 2: **jurang besar**. Pemain jatuh, memicu sistem pengorbanan (4.6). Jembatan muncul, pemain menyeberang.
- Layar 3: lanjut setelah jembatan, tantangan pertama dengan tunas terpilih.

### 5.3 Stage 3 (tantangan akhir, 4 layar)
- **Satu set layar yang sama untuk kedua pilihan.** Bedanya hanya nilai statistik tunas.
- Desain supaya **kedua tunas bisa menamatkannya**, tapi terasa berbeda:
  - Tunas A harus cepat (timer pendek), ada bagian lompatan jauh yang dibantu lompat tinggi.
  - Tunas B punya waktu panjang, tapi ada bagian yang butuh jalur memutar karena lompatnya rendah. Sediakan **jalur alternatif** di 1 atau 2 layar yang bisa dilewati tunas B.
- Layar terakhir mengarah ke titik pembusukan.

### 5.4 Ending
- Tunas yang tersisa mengorbankan dirinya: berubah menjadi **biji** dan ditanam di titik pembusukan.
- Animasi: biji tumbuh menjadi pohon besar, latar berubah dari abu/cokelat menjadi hijau (tween warna atau pergantian background), partikel daun.
- Teks ending, lalu layar credits dan tombol "Main Lagi".
- Ending bisa sedikit berbeda teksnya antara pilihan A dan B (bonus, jika waktu cukup).

## 6. Arsitektur Kode

Gunakan **Vite + Phaser 3** (build statis, `base: './'` supaya bisa dibuka dari folder mana pun).

```
tunas/
  index.html
  package.json
  vite.config.js
  CREDITS.md
  src/
    main.js            // konfigurasi Phaser.Game
    config.js          // STATS, konstanta fisika, ukuran layar
    GameState.js       // chosen ("A" | "B" | null), progres stage
    scenes/
      BootScene.js     // preload (placeholder dibuat lewat Graphics)
      MenuScene.js     // judul, tombol Mulai
      StoryScene.js    // teks pendek antar-stage
      LevelScene.js    // satu scene generik, memuat data layar
      ChoiceScene.js   // layar pilihan pengorbanan (overlay)
      EndingScene.js   // ending dan credits
    objects/
      Player.js        // fisika, coyote, buffer, variable jump, timer layu
      Hazard.js        // duri
      Bridge.js        // jembatan hasil pengorbanan
    data/
      levels.js        // array layar (tile map sederhana, spawn, goal)
      story.js         // semua teks cerita di satu tempat
    ui/
      WitherBar.js
```

Catatan teknis:
- Ukuran game 960x540, `Phaser.Scale.FIT`, `autoCenter: CENTER_BOTH`.
- `LevelScene` satu kelas generik yang membaca data dari `levels.js`. Jangan membuat satu scene per layar.
- Semua teks dibaca dari `story.js` supaya mudah diedit.
- `GameState` berupa objek tunggal (bukan localStorage, jangan bergantung pada penyimpanan browser).
- Audio: buat `AudioManager` kecil yang aman jika file audio tidak ada (tidak error). Slot yang disiapkan: `jump`, `land`, `death`, `sacrifice`, `grow`, `bgm_calm`.
- Placeholder visual: tunas = kotak hijau kecil (A hijau muda, B hijau tua), Rara = kotak kecil berwarna, tanah = kotak cokelat, duri = segitiga.

## 7. Cerita dan Teks (boleh diedit manusia)

Letakkan semua ini di `src/data/story.js`. Teks harus pendek dan tampil 2 sampai 3 detik, tidak mengganggu gameplay.

**Judul:** Tunas, *Kalah untuk Menang*

**Pembuka:**
> Dunia kami layu pelan-pelan. Sungai kering, pohon-pohon menghitam, dan tidak ada yang tahu kenapa.
> Lalu aku menemukan dua tunas kecil. Mereka bisa bergerak, dan mereka harapan terakhir kita.
> Semua bermula dari satu titik di puncak sana. Kami harus ke sana.

**Akhir stage 1:**
> Dua tunas, satu perjalanan. Kami berangkat bersama.

**Saat jatuh ke jurang (stage 2):**
> Jurangnya terlalu lebar. Kami gagal. Dan sekarang aku harus memilih.

**Saat memilih pengorbanan:**
> Salah satu dari mereka menjadi jembatan, supaya yang lain bisa terus berjalan.

**Awal stage 3:**
> Tinggal satu. Aku akan menjaganya sampai akhir.

**Ending (saat biji ditanam, lalu hening saat pohon tumbuh):**
> Kadang kita harus kehilangan segalanya, supaya sesuatu yang baru bisa tumbuh.

**Layar penutup:**
> Terima kasih, Tunas.

**Teks acak saat respawn (opsional):**
- "Belum. Coba lagi."
- "Masih bertahan."
- "Satu langkah lagi."

## 8. Urutan Pengerjaan (kerjakan berurutan, jangan lompat)

Setelah tiap langkah, pastikan game bisa dijalankan tanpa error sebelum lanjut.

1. **Setup:** Vite + Phaser 3, scene kosong yang tampil di browser.
2. **Player:** gerak, lompat, coyote time, jump buffer, variable jump, di satu platform tes.
3. **Respawn dan bahaya:** jurang, duri, respawn instan.
4. **Timer layu:** bar, mati saat habis, nilai dari `STATS`.
5. **LevelScene generik + data layar:** muat layar dari `levels.js`, pindah layar saat mencapai goal.
6. **Stage 1:** 3 layar, teks pembuka dan akhir stage.
7. **Sistem pengorbanan:** jatuh di jurang stage 2, `ChoiceScene`, jembatan, `GameState.chosen`.
8. **Stage 2 dan 3:** semua layar dengan tuning untuk kedua tunas.
9. **Ending:** animasi biji, pohon tumbuh, credits, Main Lagi.
10. **Polish:** transisi layar singkat, partikel sederhana, getar kamera kecil saat mati, menu judul, slot audio.
11. **Build dan test:** `npm run build`, buka hasilnya, test di browser lain, lalu kemas ke `.zip`.

## 9. Kriteria Selesai (checklist)

- [ ] Game bisa dimainkan dari menu sampai ending tanpa crash.
- [ ] Kontrol terasa enak: coyote time, jump buffer, variable jump, respawn instan.
- [ ] Sistem pengorbanan di stage 2 berfungsi dan permanen.
- [ ] Pilihan A dan B **sama-sama bisa menamatkan** stage 3, dengan rasa yang berbeda.
- [ ] Ending berjalan (biji tumbuh jadi pohon, dunia hijau).
- [ ] Tidak ada aset hasil generative AI. Semua aset non-AI punya kredit di `CREDITS.md` dan layar credits.
- [ ] Build statis berjalan dengan membuka `index.html` dari folder hasil build.
- [ ] Sudah dites di minimal dua browser dan satu ukuran layar kecil.
- [ ] Tidak ada error di console saat bermain normal.

## 10. Hal yang JANGAN dilakukan

- Jangan menambah mekanik di luar dokumen ini (dash, wall jump, inventori, skill tree).
- Jangan membuat satu scene per layar.
- Jangan membuat atau memakai gambar, musik, atau SFX hasil generator AI.
- Jangan memakai `localStorage` untuk state penting.
- Jangan membuat aset berukuran besar. Target total build di bawah 20 MB.
- Jangan refactor besar di jam-jam terakhir. Prioritas: stabil, lalu polish.

## 11. Instruksi Pertama untuk Agent

> Baca dokumen ini sampai habis. Kerjakan **langkah 1 dan 2** dari bagian 8 saja terlebih dulu. Setelah berjalan di browser, tunjukkan hasilnya dan tunggu instruksi untuk langkah berikutnya. Jika ada hal yang ambigu, pilih opsi paling sederhana dan catat asumsinya di `NOTES.md`.
