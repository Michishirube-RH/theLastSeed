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
| File yang dipakai | `kenney/Tilemap/tilemap_packed.png` → `src/assets/tilemap_packed.png` |

Dipakai untuk seluruh tile level: tanah berumput, isi tanah, papan platform,
peti runtuh, papan bergerak, pagar, dan semak. Spesifikasi: tile 18×18 px,
grid 16×7 = 112 tile, versi *packed* tanpa jarak antar tile.

> Aset ini **CC0**, jadi tidak ada kewajiban atribusi. Kredit tetap dicantumkan
> sebagai bentuk terima kasih, sesuai permintaan penulis aset.

---

## Aset Visual — Karakter Araksa

| Keterangan | Nilai |
|---|---|
| Nama aset | `mc/` — karakter pemain (idle, walk, jump) |
| Pembuat | `[TODO: isi nama pembuat]` |
| Sumber | `[TODO: isi URL sumber]` |
| Lisensi | `[TODO: isi jenis lisensi, mis. CC0 / CC-BY 4.0]` |
| File yang dipakai | 10 frame PNG di `mc/` → digabung jadi spritesheet `araksa` (320×48) saat boot |

Frame `Kanan/` dipakai sebagai sumber; `Kiri/` tidak di-bundle karena hanya
cermin piksel dari `Kanan/` (dibalik lewat `setFlipX`).

> ⚠️ **Wajib dilengkapi sebelum submission.** Ganti ketiga baris `[TODO]` di
> atas. Kalau lisensinya CC-BY, atribusinya sudah tampil di layar kredit dalam
> game (tombol **KREDIT** di menu utama).

---

## Aset Visual — Latar (pixel art)

| File | Keterangan |
|---|---|
| `langit1.png`, `langit3.png` | Langit & gunung |
| `daratan1.png`, `daratan3.png`, `daratan_kanan3.png` | Tanah / tepi jurang |
| `pohon1.png`, `pohon2.png`, `pohon3.png`, `pohon_besar3.png` | Pohon |
| `rumah.png` | Rumah |
| `tali3.png`, `kayu3.png` | Tali & gelondong kayu (bahan jembatan) |

**Pembuat:** `[TODO: isi nama pembuat]`
**Sumber:** `[TODO: isi URL sumber]`
**Lisensi:** `[TODO: isi jenis lisensi, mis. CC0 / CC-BY 4.0]`

> ⚠️ **Wajib dilengkapi sebelum submission.** Ganti ketiga baris `[TODO]` di
> atas dengan data yang benar. Kalau lisensinya CC-BY, cantumkan juga di
> layar kredit dalam game (sudah tersedia lewat tombol **KREDIT** di menu
> utama dan teks kecil di layar ending).

---

## Aset Visual — Placeholder (digambar lewat kode)

Bagian ini **bukan aset pihak ketiga**: semuanya digambar secara prosedural
dengan Phaser `Graphics` / canvas di `src/scenes/BootScene.js`.

| Objek | Cara dibuat | Status |
|---|---|---|
| Kakek | Kotak abu-abu berlabel "Kakek" | Placeholder |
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
| Phaser | 3.80+ | MIT | https://phaser.io |
| Vite | 5.x | MIT | https://vitejs.dev |

---

## Aset Tidak Terpakai

Folder berikut **tidak dipakai** di dalam game dan tidak di-bundle ke build:

- `Tiny RPG Character Asset Pack 01 v2.0 -Free Soldier&Orc` — hanya referensi.
- `mc/Visual novel/` — 5 potret 500×500 + 1 GIF 884 KB. **Belum dipakai**
  karena lisensinya belum dikonfirmasi bebas dari generative AI. Potret Araksa
  di dialog masih placeholder sampai status lisensinya jelas.
