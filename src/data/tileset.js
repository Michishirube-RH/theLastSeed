// ===========================================================================
// tileset.js — satu tempat untuk semua hal "tile".
//
// ======================= KREDIT ASET (untuk CREDITS.md) ====================
// Tileset : Kenney "Pixel Platformer: Farm Expansion" (1.0)
// Pembuat : Kenney (www.kenney.nl)
// Lisensi : Creative Commons Zero (CC0) — boleh komersial, kredit tidak wajib
// Sumber  : https://kenney.nl/assets/pixel-platformer-farm-expansion
// File    : assets/kenney/Tilemap/tilemap_packed.png -> assets/game/tilemap_packed.png
//
// Spesifikasi tilesheet (dari assets/kenney/Tilesheet.txt):
//   ukuran tile   : 18 x 18 px
//   grid          : 16 kolom x 7 baris = 112 tile
//   versi "packed" tanpa jarak antar tile (288 x 126 px)  <-- yang dipakai
//
// Nomor tile yang DIPAKAI proyek ini (indeks = baris * 16 + kolom):
//   Tanah permukaan (berumput): 0, 1, 2, 3      (baris 0)
//   Isi tanah (polos)         : 32, 33, 34, 35  (baris 2)
//                              48, 49, 50, 51  (baris 3)
//   Platform kayu             : 62, 63
//   Platform runtuh (peti)    : 12, 13
//   Platform bergerak (papan) : 60, 61
//   Dekorasi pagar            : 38, 39, 40, 41
//   Dekorasi semak            : 54, 55
//
// CATATAN: tile 16-19 TERLIHAT seperti isi tanah, tapi masih ada garis rumput
// di atasnya. Untuk isi tanah gunakan baris 2-3 (32-35, 48-51) yang benar-benar
// polos — kalau tidak, setiap tile di bawah permukaan akan punya garis rumput.
//
// CATATAN PENTING: pack ini TIDAK punya tile duri. Tile 104-107 hanya
// ranting kering yang tidak terbaca sebagai bahaya, jadi duri tetap digambar
// sebagai placeholder Graphics di BootScene (lihat makeSpikeTexture).
// ===========================================================================

/** Ukuran tile di layar (px). */
export const TILE = 30;

/** Ukuran tile asli di tilesheet Kenney (px). */
export const SRC_TILE = 18;

/** Skala gambar tile: 18 -> 30 px. */
export const TILE_SCALE = TILE / SRC_TILE;

/**
 * Tebal bingkai gelap pada SETIAP tile Kenney (px, di tilesheet asli).
 *
 * Kenney menggambar garis tepi biru-gelap (0x434A5F) 2px di keempat sisi tiap
 * tile. Kalau tile disusun berdampingan, garis-garis itu membentuk GRID yang
 * terlihat jelas di gameplay (bug visual yang ditemukan saat pemeriksaan
 * tangkapan layar). Solusinya: potong 2px dari tiap sisi, lalu regangkan
 * bagian dalam tile ke ukuran penuh — hasilnya menyatu mulus.
 */
export const TILE_INSET = 2;

/** Nama tekstur tilesheet (dimuat di BootScene). */
export const TILESET_KEY = 'kenney';

/** Nama tekstur tilesheet yang sudah dibersihkan dari bingkai. */
export const TILESET_CLEAN_KEY = 'kenney_clean';

/** Jumlah kolom pada tilesheet. Dipakai untuk menghitung indeks. */
export const SHEET_COLS = 16;

/** Lebar & tinggi layar dalam satuan tile. 960/30 = 32, 540/30 = 18. */
export const COLS = 32;
export const ROWS = 18;

/** Baris tempat permukaan tanah berada (480 / 30 = 16). */
export const GROUND_ROW = 16;

/** Kumpulan indeks tile per peran. */
export const TILES = {
  groundTop: [0, 1, 2, 3],
  groundFill: [32, 33, 34, 35, 48, 49, 50, 51],
  platform: [62, 63],
  crumble: [12, 13],
  mover: [60, 61],
  fence: [38, 39, 40, 41],
  bush: [54, 55],
};

/**
 * Pilih indeks tile secara deterministik dari sebuah posisi grid.
 * Deterministik = tampilan level selalu sama setiap kali dimuat
 * (Math.random() akan membuat tile "berkedip" tiap restart).
 *
 * @param {number[]} list daftar indeks yang boleh dipakai
 * @param {number} col kolom grid
 * @param {number} row baris grid
 */
export function pickTile(list, col, row) {
  // Hash sederhana dari posisi -> stabil, tapi tetap terlihat bervariasi.
  const h = (col * 73856093) ^ (row * 19349663);
  return list[Math.abs(h) % list.length];
}

/** Konversi kolom/baris grid ke piksel (pojok kiri-atas tile). */
export const colToX = (col) => col * TILE;
export const rowToY = (row) => row * TILE;
