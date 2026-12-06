# Folder aset

Semua aset mentah proyek dikumpulkan di sini supaya root proyek bersih.

| Folder | Isi | Dipakai build? |
|---|---|---|
| `game/` | Gambar yang benar-benar di-import game: `tilemap_packed.png`, langit, daratan, pohon, rumah, dan `araksa/` (10 frame) | **Ya** (lewat `src/data/assets.js`) |
| `npc/` | Karakter NPC Kakek: `pixel frame 1..3.png` (3 frame idle 32x32) + `pixel tes.png` (referensi besar) | **Ya** (3 frame; `pixel tes.png` tidak dipakai) |
| `kenney/` | Paket sumber Kenney *Pixel Platformer: Farm Expansion* (CC0) + lisensi | Tidak langsung |
| `background/stage-1/` | Aset latar lama stage 1 (sumber) | Tidak langsung |
| `background/stage-3/` | Aset latar lama stage 3 (sumber) | Tidak langsung |
| `characters/araksa/` | Frame karakter Araksa (Kanan/Kiri/Visual novel) | Hanya `Kanan/` yang disalin ke `game/araksa/` |
| `characters/tiny-rpg/` | Paket karakter Tiny RPG — hanya referensi, tidak dipakai | Tidak |

Catatan:

- Build **tidak** membaca `kenney/`, `background/`, atau `characters/`. Yang
  dibaca hanya `assets/game/` dan 3 frame di `assets/npc/`.
- Kalau menambah gambar baru untuk game, taruh di `assets/game/` lalu daftarkan
  di `src/data/assets.js` (`IMAGES`).
- Lisensi tiap aset ada di [`../CREDITS.md`](../CREDITS.md).
