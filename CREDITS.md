# KREDIT / CREDITS

**TUNAS — Kalah untuk Menang**
Gamitech Game Jam 2026

---

## Pernyataan Kepatuhan

- **Tidak ada aset hasil generative AI** di dalam game ini. Tidak ada gambar,
  model 3D, musik, maupun SFX yang dibuat oleh generator AI.
- AI hanya dipakai sebagai alat bantu **coding dan debugging** (sesuai aturan
  kompetisi).
- Seluruh teks cerita ditulis untuk keperluan game ini. Panitia menyatakan
  naskah boleh dibuat dengan bantuan AI; bukti tertulis disimpan oleh tim.
- Semua aset pihak ketiga yang dipakai tercantum di bawah ini beserta
  atribusinya.

---

## Aset Visual — Tile Level (pixel art)

| Keterangan | Nilai |
|---|---|
| Nama aset | Pixel Platformer: Farm Expansion (versi 1.0) |
| Pembuat | Kenney (www.kenney.nl) |
| Sumber | https://kenney.nl/assets/pixel-platformer-farm-expansion |
| Lisensi | **CC0 1.0 Universal** (public domain — boleh komersial, kredit tidak wajib) |
| File yang dipakai | `assets/kenney/Tilemap/tilemap_packed.png` → `assets/game/tilemap_packed.png` |

Dipakai untuk seluruh tile level: tanah berumput, isi tanah, papan platform,
peti runtuh, papan bergerak, pagar, dan semak. Spesifikasi: tile 18×18 px,
grid 16×7 = 112 tile, versi *packed* tanpa jarak antar tile.

Tilemap yang sama juga menjadi **sumber seluruh dekorasi panggung**
(`prop_greenhouse`, `prop_hay`, `prop_trellis`, `prop_pumpkin`, `prop_lantern`,
`prop_sunflower`, `prop_shovel`, `prop_watercan`, `prop_bucket`, `prop_pot`,
`prop_vine`, `prop_bush`, `prop_plants`, `prop_drygrass`, `prop_crate`,
`prop_sack`, `prop_branch`, `prop_deadtree`, dan lainnya). Prop-prop itu tidak
memakai gambar baru: masing-masing disusun dari beberapa tile 18 px yang
direkatkan di `BootScene.makePropTextures()`, jadi tidak ada berkas aset
tambahan dan tidak ada art yang dibuat dengan AI.

> Aset ini **CC0**, jadi tidak ada kewajiban atribusi. Kredit tetap dicantumkan
> sebagai bentuk terima kasih, sesuai permintaan penulis aset.

---

## Aset Visual — Karakter Araksa

| Keterangan | Nilai |
|---|---|
| Nama aset | `assets/characters/araksa/` — karakter pemain (idle, walk, jump) |
| Pembuat | Tim Tunas (aset internal, dibuat untuk proyek ini) |
| Sumber | Tidak dipublikasikan — berkas asli proyek |
| Lisensi | Hak milik tim Tunas; dipakai di dalam game ini |
| File yang dipakai | 10 frame PNG di `assets/characters/araksa/` → digabung jadi spritesheet `araksa` (320×48) saat boot |

Frame `Kanan/` dipakai sebagai sumber; `Kiri/` tidak di-bundle karena hanya
cermin piksel dari `Kanan/` (dibalik lewat `setFlipX`).

> ✅ Tidak ada aset pihak ketiga pada bagian ini, jadi tidak ada kewajiban
> atribusi eksternal. Kalau ternyata sumbernya pihak ketiga, ganti baris
> Pembuat/Sumber/Lisensi di atas sebelum submission.

---

## Aset Visual — NPC Kakek

| Keterangan | Nilai |
|---|---|
| Nama aset | `assets/npc/` — karakter NPC Kakek (idle 3 frame) |
| Pembuat | Tim Tunas (aset internal, dibuat untuk proyek ini) |
| Sumber | Tidak dipublikasikan — berkas asli proyek |
| Lisensi | Hak milik tim Tunas; dipakai di dalam game ini |
| File yang dipakai | `pixel frame 1.png`, `pixel frame 2.png`, `pixel frame 3.png` (32×32) → digabung jadi spritesheet `npc_kakek` (96×32) saat boot |

`pixel tes.png` (3200×3200) hanya referensi/ekspor besar dan **tidak** ikut
build. Sprite ini dipakai sebagai Kakek di level 1-1 dan sebagai potret dialog.

> ✅ Tidak ada aset pihak ketiga pada bagian ini, jadi tidak ada kewajiban
> atribusi eksternal. Kalau ternyata sumbernya pihak ketiga, ganti baris
> Pembuat/Sumber/Lisensi di atas sebelum submission.

---

## Aset Visual — Latar (pixel art)

| File | Keterangan |
|---|---|
| `langit1.png`, `langit3.png` | Langit & gunung |
| `daratan1.png`, `daratan3.png`, `daratan_kanan3.png` | Tanah / tepi jurang |
| `pohon1.png`, `pohon2.png`, `pohon3.png`, `pohon_besar3.png` | Pohon |
| `rumah.png` | Rumah |
| `tali3.png`, `kayu3.png` | Tali & gelondong kayu (bahan jembatan) |

**Pembuat:** Tim Tunas (aset internal, dibuat untuk proyek ini)
**Sumber:** Tidak dipublikasikan — berkas asli proyek
**Lisensi:** Hak milik tim Tunas; dipakai di dalam game ini

> ✅ Tidak ada aset pihak ketiga pada bagian ini. Kalau ternyata sumbernya
> pihak ketiga, ganti ketiga baris di atas dengan data yang benar. Kalau
> lisensinya CC-BY, cantumkan juga di layar kredit dalam game (sudah tersedia
> lewat tombol **KREDIT** di menu utama dan teks kecil di layar ending).

---

## Aset Visual — Monster (pixel art)

| Keterangan | Nilai |
|---|---|
| Nama aset | Forest Monsters — karakter **Mushroom** (idle / run / die) |
| Pembuat | MonoPixelArt |
| Sumber | https://monopixelart.itch.io/forest-monsters-pixel-art |
| Lisensi | **Custom MonoPixelArt** — boleh dipakai di game komersial, boleh dimodifikasi; **tidak boleh dijual ulang / didistribusikan ulang sebagai paket aset** |
| File yang dipakai | `Mushroom-Idle.png`, `Mushroom-Run.png`, `Mushroom-Die.png` (varian *without VFX*) → `assets/monsters/mushroom/` |
| Spesifikasi | spritesheet 80×64 px per frame; Idle 7 frame, Run 8 frame, Die 15 frame |

Dipasang lewat `load.spritesheet` (bukan digabung ke canvas) karena tiap
animasi sudah punya jumlah frame berbeda. Ditampilkan dengan skala 1,2 →
gambar terlihat **36×42 px**, setinggi Araksa (27×42 px). Kotak isi gambar
(`MUSH_CONTENT`: 30×35 px di dalam frame 80×64) dipakai untuk menaruh body
fisika tepat di gambar, bukan di ruang kosong frame.

Halaman aset mencantumkan label **"No generative AI was used"**, sehingga
memenuhi aturan kompetisi. Sesuai klausa lisensinya, **paket mentahnya tidak
di-commit ke repo** — hanya 3 sprite yang benar-benar dipakai game. Folder
`assets/Forest_Monsters_FREE/` (14 file, termasuk animasi Attack/Stun yang
tidak dipakai) masuk `.gitignore`. Untuk build dari nol, unduh paketnya dari
sumber di atas lalu salin ketiga file ke `assets/monsters/mushroom/`.

---

## Aset Visual — Placeholder (digambar lewat kode)

Bagian ini **bukan aset pihak ketiga**: semuanya digambar secara prosedural
dengan Phaser `Graphics` / canvas di `src/scenes/BootScene.js`.

| Objek | Cara dibuat | Status |
|---|---|---|
| Potret Araksa (dialog) | Kotak berlabel, via `makeAraksaPortrait()` | Placeholder |
| Tunas A, Tunas B (pengikut) | Pot + daun, warna berbeda via `Graphics` | Final (gaya sederhana) |
| Duri | Segitiga via `Graphics` | Placeholder — pack Kenney tidak punya tile duri |
| Biji | Elips via `Graphics` | Final |
| Partikel daun & debu | Bentuk kecil via `Graphics` | Final |

Cara menggantinya dengan aset asli dijelaskan di `NOTES.md`.

---

## Audio

Semua suara dihasilkan **secara prosedural** memakai osilator WebAudio API
di `src/ui/AudioManager.js`. Tidak ada file audio eksternal.

Slot yang disiapkan: `jump`, `land`, `death`, `sacrifice`, `grow`, `bgm_calm`.
Kalau nanti file audio asli ditambahkan, `AudioManager.register()` akan
memakainya otomatis, dan file itu **wajib dicantumkan kreditnya di sini**.

---

## Font

Memakai font monospace bawaan sistem operasi (tidak ada file font eksternal).

---

## Mesin & Pustaka

| Nama | Versi | Lisensi | Sumber |
|---|---|---|---|
| Phaser | 3.90.0 | MIT | https://phaser.io |
| Vite | 5.4.21 | MIT | https://vitejs.dev |

---

## Aset Tidak Terpakai

Folder berikut **tidak dipakai** di dalam game dan tidak di-bundle ke build:

- `assets/characters/tiny-rpg/` — hanya referensi.
- `assets/characters/araksa/Visual novel/` — 5 potret 500×500 + 1 GIF 884 KB. **Belum dipakai**
  karena lisensinya belum dikonfirmasi bebas dari generative AI. Potret Araksa
  di dialog masih placeholder sampai status lisensinya jelas.
