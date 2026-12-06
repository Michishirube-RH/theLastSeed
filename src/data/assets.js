// ===========================================================================
// assets.js — daftar isi semua visual.
//
// ATURAN GANTI ASET:
//   Ada file PNG  -> tambahkan baris di IMAGES (otomatis dipakai)
//   Tidak ada     -> dibiarkan, BootScene membuat placeholder via Graphics
//
// Gambar di-import lewat `new URL(..., import.meta.url)` supaya Vite
// memasukkannya ke dalam bundel. Dengan vite-plugin-singlefile, semuanya
// di-inline jadi data URI sehingga build bisa dibuka lewat file://.
//
// ============================ KREDIT ASET ==================================
// Tileset  : Kenney "Pixel Platformer: Farm Expansion" — CC0 (kenney.nl)
//            file: tilemap_packed.png
// Karakter : sprite Araksa dari folder assets/characters/araksa/
//            (10 frame: idle 3, jalan 4, lompat 3)
//            Arah kiri dibuat dengan flip horizontal — tidak ada file terpisah.
// NPC      : karakter Kakek dari folder assets/npc/ (3 frame idle 32x32).
// Monster  : MonoPixelArt "Forest Monsters" — Mushroom (3 spritesheet 80x64).
//            Lisensi custom: boleh dipakai & dimodifikasi, TIDAK boleh dijual
//            ulang / didistribusikan ulang sebagai paket aset. Lihat CREDITS.md.
// Latar    : PNG pihak ketiga yang sudah ada di proyek (lihat CREDITS.md)
// ===========================================================================

const img = (name) => new URL(`../../assets/game/${name}`, import.meta.url).href;
const mon = (name) => new URL(`../../assets/monsters/mushroom/${name}`, import.meta.url).href;

/** File gambar yang BENAR-BENAR ada. */
export const IMAGES = {
  // --- Tileset Kenney (CC0) ---
  kenney: img('tilemap_packed.png'),

  // --- Sprite Araksa (assets/game/araksa/, hanya arah KANAN; kiri = flip) ---
  araksa_idle_0: img('araksa/idle_0.png'),
  araksa_idle_1: img('araksa/idle_1.png'),
  araksa_idle_2: img('araksa/idle_2.png'),
  araksa_walk_0: img('araksa/walk_0.png'),
  araksa_walk_1: img('araksa/walk_1.png'),
  araksa_walk_2: img('araksa/walk_2.png'),
  araksa_walk_3: img('araksa/walk_3.png'),
  araksa_jump_0: img('araksa/jump_0.png'),
  araksa_jump_1: img('araksa/jump_1.png'),
  araksa_jump_2: img('araksa/jump_2.png'),

  // --- NPC Kakek (assets/npc/, 3 frame idle 32x32) ---
  // URL ditulis literal (bukan lewat helper) supaya `pixel tes.png` yang besar
  // tidak ikut di-glob dan ter-bundle.
  npc_idle_0: new URL('../../assets/npc/pixel frame 1.png', import.meta.url).href,
  npc_idle_1: new URL('../../assets/npc/pixel frame 2.png', import.meta.url).href,
  npc_idle_2: new URL('../../assets/npc/pixel frame 3.png', import.meta.url).href,

  // --- Latar ---
  langit1: img('langit1.png'),
  langit3: img('langit3.png'),

  // --- Tanah / daratan ---
  daratan1: img('daratan1.png'),
  daratan3: img('daratan3.png'),
  daratanKanan3: img('daratan_kanan3.png'),

  // --- Dekorasi stage 1 ---
  pohon1: img('pohon1.png'),
  pohon2: img('pohon2.png'),
  pohon3: img('pohon3.png'),
  rumah: img('rumah.png'),

  // --- Dekorasi stage 3 ---
  pohonBesar3: img('pohon_besar3.png'),
  tali3: img('tali3.png'),
  kayu3: img('kayu3.png'),

  // --- Monster: Mushroom (MonoPixelArt "Forest Monsters", 80x64 per frame) ---
  // Varian "without VFX" dipakai karena efek putihnya sudah ditangani game.
  mush_idle: mon('Mushroom-Idle.png'),
  mush_run: mon('Mushroom-Run.png'),
  mush_die: mon('Mushroom-Die.png'),
};

/**
 * Potongan (crop) dari file di atas.
 * Banyak PNG berupa tile 128x128 dengan objek kecil di tengah + ruang kosong.
 * Crop ke kotak isinya supaya bisa diletakkan tepat di atas garis tanah.
 */
export const CROPS = {
  // Strip permukaan tanah (bagian berwarna dari tile daratan), skala 2x.
  ground_strip: { src: 'daratan1', x: 0, y: 97, w: 128, h: 31, scale: 2 },
  // Strip tipis untuk platform gantung.
  ground_ledge: { src: 'daratan1', x: 0, y: 97, w: 128, h: 20, scale: 2 },
  // Tepi jurang (dipakai kalau segment cukup lebar).
  ground_edge_left: { src: 'daratan3', x: 0, y: 97, w: 128, h: 31, scale: 2 },
  ground_edge_right: { src: 'daratan_kanan3', x: 0, y: 97, w: 128, h: 31, scale: 2 },

  // Dekorasi, di-crop ke kotak isinya.
  c_pohon1: { src: 'pohon1', x: 18, y: 58, w: 37, h: 46, scale: 2 },
  c_pohon2: { src: 'pohon2', x: 0, y: 28, w: 128, h: 77, scale: 2 },
  c_pohon3: { src: 'pohon3', x: 76, y: 60, w: 21, h: 38, scale: 2 },
  c_rumah: { src: 'rumah', x: 47, y: 60, w: 47, h: 40, scale: 2 },
  c_pohonBesar3: { src: 'pohonBesar3', x: 5, y: 26, w: 65, h: 80, scale: 2 },
  c_tali3: { src: 'tali3', x: 57, y: 81, w: 25, h: 19, scale: 2 },
  c_kayu3: { src: 'kayu3', x: 24, y: 83, w: 34, h: 18, scale: 2 },
};

/**
 * Susunan frame pada spritesheet Araksa yang dibuat saat boot.
 *
 * Sepuluh file PNG digabung menjadi SATU tekstur ('araksa') oleh BootScene,
 * lalu dianimasikan dengan nomor frame. Ini lebih kokoh daripada menganimasikan
 * 10 tekstur terpisah, karena Phaser hanya perlu satu sumber frame.
 *
 * Urutan (indeks 0..9):
 *   0,1,2  = diam (idle)
 *   3,4,5,6 = jalan (walk)
 *   7,8,9  = lompat (jump)
 */
export const ARAKSA_SHEET = 'araksa';
export const ARAKSA_FRAME_W = 32;
export const ARAKSA_FRAME_H = 48;

/** Urutan file sumber, sesuai indeks frame di atas. */
export const ARAKSA_ORDER = [
  'araksa_idle_0',
  'araksa_idle_1',
  'araksa_idle_2',
  'araksa_walk_0',
  'araksa_walk_1',
  'araksa_walk_2',
  'araksa_walk_3',
  'araksa_jump_0',
  'araksa_jump_1',
  'araksa_jump_2',
];

/** Indeks frame per pose. */
export const ARAKSA_FRAMES = {
  idle: [0, 1, 2],
  walk: [3, 4, 5, 6],
  jumpUp: 7,
  jumpPeak: 8,
  jumpDown: 9,
};

/**
 * NPC Kakek — 3 file 32x32 di assets/npc/ digabung jadi SATU spritesheet
 * horizontal ('npc_kakek') oleh BootScene, lalu dianimasikan sebagai idle.
 */
export const NPC_SHEET = 'npc_kakek';
export const NPC_FRAME_W = 32;
export const NPC_FRAME_H = 32;
export const NPC_ORDER = ['npc_idle_0', 'npc_idle_1', 'npc_idle_2'];
export const NPC_IDLE_FRAMES = [0, 1, 2];

/**
 * Animasi Araksa. Semua memakai frame arah KANAN; arah kiri dicapai dengan
 * setFlipX(true) di Player, jadi tidak perlu animasi terpisah.
 */
export const ANIMS = {
  araksa_idle: {
    key: ARAKSA_SHEET,
    frames: ARAKSA_FRAMES.idle,
    frameRate: 7,
    repeat: -1,
  },
  araksa_walk: {
    key: ARAKSA_SHEET,
    frames: ARAKSA_FRAMES.walk,
    frameRate: 11,
    repeat: -1,
  },
  araksa_jump: {
    key: ARAKSA_SHEET,
    frames: [ARAKSA_FRAMES.jumpUp, ARAKSA_FRAMES.jumpPeak, ARAKSA_FRAMES.jumpDown],
    frameRate: 10,
    repeat: 0,
  },
  npc_idle: {
    key: NPC_SHEET,
    frames: NPC_IDLE_FRAMES,
    frameRate: 5,
    repeat: -1,
  },
};

/**
 * Monster Mushroom — 3 spritesheet terpisah (80x64 per frame).
 *
 * Kenapa dipisah, bukan digabung seperti Araksa: tiap file sudah punya jumlah
 * frame berbeda (idle 7, run 8, die 15) dan semuanya 80 px lebar, jadi bisa
 * langsung dimuat sebagai spritesheet tanpa digambar ulang ke canvas.
 */
export const MUSH = {
  idle: 'mush_idle',
  run: 'mush_run',
  die: 'mush_die',
};
export const MUSH_FRAME_W = 80;
export const MUSH_FRAME_H = 64;

/**
 * Kotak isi di dalam frame 80x64 — piksel yang benar-benar terlihat.
 *
 * Frame-nya banyak ruang kosong: gambar jamur hanya menempati 30x35 px di
 * bagian bawah. Angka ini diukur dari `Mushroom-Run.png` (x 24..53, y 29..63).
 * Dipakai Monster untuk menaruh body fisika tepat di gambar, bukan di frame.
 */
export const MUSH_CONTENT = { x: 24, y: 29, w: 30, h: 35 };

/**
 * Skala tampilan: 80x64 -> 96x77 px, dengan gambar terlihat 36x42 px.
 *
 * Araksa terlihat 27x42 px (frame 32x48), jadi tinggi monster sekarang SAMA
 * dengan pemain. Sebelumnya 0,5 -> gambar hanya 15x17,5 px alias sepertiga MC.
 */
export const MUSH_SCALE = 1.2;

export const MUSH_ANIMS = {
  mush_idle: { key: MUSH.idle, frameRate: 6, repeat: -1 },
  mush_run: { key: MUSH.run, frameRate: 10, repeat: -1 },
  mush_die: { key: MUSH.die, frameRate: 12, repeat: 0 },
};

/**
 * File AUDIO yang BENAR-BENAR ada.
 *
 * Semua URL ditulis literal (bukan lewat helper) karena satu nama file
 * mengandung spasi — `Sketchbook 2025-12-11_VERSE.ogg`. Kalau memakai helper
 * berbasis template string, karakter spasi bisa ter-encode ganda dan Vite
 * gagal menemukan filenya.
 *
 * Dengan vite-plugin-singlefile + assetsInlineLimit 100 MB, semua file ini
 * di-inline jadi data URI, jadi build tetap berbunyi walau dibuka lewat
 * file:// (tidak ada permintaan jaringan sama sekali).
 *
 * Kredit lengkap ada di CREDITS.md. Ringkasnya:
 *   - 2 track musik : Tallbeard Studios / Abstraction — CC0 1.0
 *   - 6 efek suara  : [TODO] sumber belum terdokumentasi
 */
export const SOUNDS = {
  // --- Efek suara (assets/sound/sounds/) ---
  jump: new URL('../../assets/sound/sounds/jump.wav', import.meta.url).href,
  land: new URL('../../assets/sound/sounds/explosion.wav', import.meta.url).href,
  death: new URL('../../assets/sound/sounds/hurt.wav', import.meta.url).href,
  sacrifice: new URL('../../assets/sound/sounds/explosion.wav', import.meta.url).href,
  grow: new URL('../../assets/sound/sounds/power_up.wav', import.meta.url).href,
  click: new URL('../../assets/sound/sounds/tap.wav', import.meta.url).href,
  coin: new URL('../../assets/sound/sounds/coin.wav', import.meta.url).href,

  // --- Musik latar (loop) ---
  // Ceria/bersemangat: dipakai di level, jembatan, dan ending.
  bgm_level: new URL('../../assets/sound/music/time_for_adventure.mp3', import.meta.url).href,
  // Ambient/tenang: dipakai di menu, cerita, Kakek, dan layar pilihan.
  bgm_calm: new URL(
    '../../assets/sound/backsound/Sketchbook 2025-12-11_VERSE.ogg',
    import.meta.url
  ).href,
};

/**
 * Slot yang BELUM punya file. BootScene menggambar placeholder-nya
 * memakai Phaser Graphics, lalu didaftarkan sebagai texture.
 *
 * Kalau nanti Anda punya file, tambahkan key yang sama di IMAGES di atas;
 * BootScene akan memakai file itu dan melewati placeholder.
 */
export const PLACEHOLDERS = [
  'tex_tunasA',
  'tex_tunasB',
  'tex_spike',
  'tex_seed',
  'tex_araksa_portrait',
];
