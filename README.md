# theLastSeed (TUNAS)

Game platformer 2D berbasis **Phaser 3** tentang tunas terakhir di dunia yang
mengering. Dibuat untuk Gamitech Game Jam 2026.

- Build akhir berupa **satu file HTML** (`dist/index.html`) yang bisa dibuka
  langsung lewat `file://` (klik dua kali), tanpa server.
- Semua aset dunia memakai tileset Kenney *Pixel Platformer: Farm Expansion*
  (CC0). Daftar lengkap ada di [`CREDITS.md`](CREDITS.md).

---

## 1. Prasyarat

| Kebutuhan | Versi | Catatan |
|---|---|---|
| Node.js | 18 atau lebih baru | Vite 5 tidak jalan di Node lama |
| npm | ikut Node | dipakai untuk install & build |
| Chromium (Playwright) | opsional | hanya untuk skrip uji otomatis |

Cek versi:

```bash
node -v
npm -v
```

## 2. Instalasi

```bash
npm install
```

Kalau ingin menjalankan skrip uji (`verify.mjs`, `botplay.mjs`), pasang browser
Playwright sekali saja:

```bash
npx playwright install chromium
```

## 3. Menjalankan saat pengembangan

```bash
npm run dev
```

Lalu buka **http://127.0.0.1:5175/**.

> Port 5175 sudah jadi bawaan di `vite.config.js` (dengan `strictPort`), supaya
> `npm run dev` biasa langsung cocok dengan URL yang dipakai `verify.mjs` dan
> `botplay.mjs`. Kalau port itu sedang dipakai proses lain, Vite akan berhenti
> dengan pesan jelas — matikan proses tersebut dulu.

## 4. Build

```bash
npm run build
```

Hasilnya:

```
dist/index.html   <- satu file, semua JS + gambar sudah di-inline
```

Buka `dist/index.html` dengan klik dua kali. Tidak perlu server dan tidak perlu
`npm run preview`.

Zip siap kumpul: `TUNAS.zip` (berisi `index.html`, `NOTES.md`, `CREDITS.md`).

## 5. Kontrol

| Aksi | Tombol |
|---|---|
| Jalan kiri / kanan | `A` / `D` atau `←` / `→` |
| Lompat (tahan untuk lebih tinggi) | `W`, `↑`, atau `Space` |
| Ulang level | `R` |
| Lanjut dialog / cerita | `Space`, `Enter`, `E`, atau klik |
| Pilih tunas (A/B) | `A` / `B` atau `←` / `→` |
| Susun jembatan (popup kanvas) | Drag papan dengan mouse, atau `Space` untuk pasang cepat |
| Mulai game dari menu | `Enter` atau `Space` |

## 6. Skrip uji

| Perintah | Yang diperiksa | Butuh dev server? |
|---|---|---|
| `node validate-levels.mjs` | Semua level bisa diselesaikan, tidak ada duri di titik spawn, dan **semua papan bisa dipijak** (BFS sadar head-bonk) | Tidak |
| `node verify.mjs` | 68 cek: boot, tileset, sprite, 10 level, gerbang tujuan (7 lapisan + label, berkas cahaya tidak menutupi HUD), fisika, UI, menu, kanvas jembatan, ending (MC tidak tertutup pohon), audio (9 slot, loop BGM, tombol M), dialog tanpa potret | **Ya** (port 5175) |
| `node botplay.mjs` | Bot keyboard memainkan 15 sesi (semua level & tunas) | **Ya** (port 5175) |

Contoh menjalankan satu level saja (PowerShell):

```powershell
$env:ONLY='1-2'; node botplay.mjs
```

Lihat log lompatan bot (debug):

```powershell
$env:TRACE='1'; $env:ONLY='1-2'; node botplay.mjs
```

Hasil yang diharapkan:

- `validate-levels.mjs` → `✅ SEMUA LAYAR LOLOS` dan `✅ Semua N permukaan pijak bisa dijangkau dari spawn`
- `verify.mjs` → `PASS 54  FAIL 0  ERR 0`
- `botplay.mjs` → semua baris `LOLOS`, `ERRORS: 0`

`verify.mjs` juga menulis ringkasan ke `verify-result.json`.

## 7. Struktur proyek

```
.
├─ index.html               # entry Vite (dev)
├─ vite.config.js           # build single-file (vite-plugin-singlefile)
├─ package.json
├─ src/
│  ├─ main.js               # konfigurasi Phaser & daftar scene
│  ├─ config.js             # GAME_W/H, PHYSICS, STATS, COLORS, DEPTH
│  ├─ GameState.js          # state antar-scene (tunas, cerita, pilihan)
│  ├─ data/
│  │  ├─ levels.js          # grid 10 level (32×18), spawn, goal, duri
│  │  ├─ tileset.js         # katalog tile Kenney + kredit aset
│  │  ├─ assets.js          # daftar gambar, crop, & audio (SOUNDS)
│  │  └─ story.js           # teks cerita
│  ├─ objects/              # Player, Hazard, Bridge, platform, Companion
│  ├─ scenes/               # Boot, Menu, Level, Story, Nita, BridgeBuild, Choice, Ending
│  └─ ui/                   # DialogueBox, WitherBar, AudioManager
├─ assets/                  # SEMUA aset di satu tempat
│  ├─ game/                 # file yang di-import build (gambar + araksa/)
│  ├─ npc/                  # karakter Nita (3 frame idle 32x32)
│  ├─ monsters/             # mushroom/ (sprite monster, dipotong saat boot)
│  ├─ kenney/               # tileset sumber Kenney (CC0)
│  ├─ sound/                # musik (music/, backsound/) & SFX (sounds/) — lihat CREDITS.md
│  ├─ background/           # latar lama: stage-1/, stage-3/ (tidak dipakai)
│  └─ characters/           # aksara: araksa/, tiny-rpg/ (tidak dipakai)
├─ dist/index.html          # hasil build (tidak di-commit)
├─ TUNAS.zip                # paket build siap kumpul
├─ validate-levels.mjs
├─ verify.mjs
├─ botplay.mjs
├─ NOTES.md                 # catatan desain & revisi level
└─ CREDITS.md               # daftar aset & lisensi
```

## 8. Menambah / mengubah level

Level disimpan sebagai grid teks 32 kolom × 18 baris di `src/data/levels.js`:

| Karakter | Arti |
|---|---|
| `#` | tanah permukaan (rumput) |
| `=` | isi tanah |
| `-` | platform kayu (bisa dipijak) |
| `.` | kosong |

`spawn`, `goal`, dan `hazards` (`{ c, r }`) ditulis terpisah di objek level.
Setelah mengubah level, selalu jalankan:

```bash
node validate-levels.mjs
```

## 9. Aset & lisensi

- **Tileset**: Kenney — *Pixel Platformer: Farm Expansion* (CC0).
  Nomor tile yang dipakai didokumentasikan di komentar `src/data/tileset.js`
  dan `src/scenes/BootScene.js`.
- **Karakter & latar lain**: lihat [`CREDITS.md`](CREDITS.md).
- Tidak ada aset hasil AI generatif.

## 10. Masalah umum

| Gejala | Penyebab & solusi |
|---|---|
| Layar putih saat buka `index.html` | Itu `index.html` root (butuh Vite). Pakai `dist/index.html` hasil `npm run build` |
| `verify`/`botplay` gagal connect | Dev server belum jalan. Jalankan `npm run dev` (port 5175 sudah bawaan) |
| `Executable doesn't exist` (Playwright) | Belum install browser: `npx playwright install chromium` |
| Perubahan level tidak terlihat | Build belum diperbarui: `npm run build`, lalu buka ulang `dist/index.html` |
| Suara tidak keluar | Browser memblokir audio sebelum interaksi pertama; klik/tekan tombol dulu |
| Suara tetap tidak keluar | Mungkin sedang bisu — tekan **M**, atau cek `localStorage` kunci `tunas.muted` |
| Musik putus/berhenti saat tab tidak aktif | Normal pada sebagian browser; musik di-loop lewat WebAudio, bukan `<audio>`, jadi tidak ikut di-throttle |
