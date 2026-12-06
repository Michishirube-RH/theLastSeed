// ===========================================================================
// config.js — semua angka yang perlu di-tuning ada di sini.
// Ubah nilai di file ini saja, jangan sebar angka ajaib di scene.
// ===========================================================================

/** Ukuran kanvas internal. 960x540 = 16:9, upscale 2x pas ke 1920x1080. */
export const GAME_W = 960;
export const GAME_H = 540;

/** Garis permukaan tanah (y). Semua level memakai garis ini. */
export const GROUND_Y = 480;

/** Skala gambar latar (pixel art 128x128 digambar 2x). */
export const ART_SCALE = 2;

/** Fisika & game feel. */
export const PHYSICS = {
  gravity: 1400,
  maxFall: 700,

  // Akselerasi horizontal (px/detik^2) — tidak instan supaya terasa halus.
  accelGround: 2600,
  accelAir: 2100,
  decelGround: 3200,
  decelAir: 900,

  // Jendela toleransi (milidetik).
  coyoteMs: 100,
  jumpBufferMs: 120,

  // Variable jump height: lepas tombol saat masih naik.
  jumpCutMul: 0.45,

  // Pantulan setelah menginjak monster (px/detik). Cukup kecil supaya pemain
  // tidak terlempar ke duri di atasnya, tapi cukup terasa sebagai konfirmasi.
  stompBounce: 300,
};

/**
 * Statistik tunas.
 *
 * CATATAN TUNING: nilai jump di draft spec (-380 / -430 / -340) hanya
 * menghasilkan lompatan 48/63/39 px, lebih pendek dari tinggi badan pemain
 * (42 px) — tidak bisa dipakai. Spec menyebut angka itu "tebakan awal dan
 * harus mudah diubah untuk tuning", jadi di sini sudah dinaikkan ke rentang
 * yang terasa enak dimainkan, dengan trade-off yang tetap sama:
 *   A = lompat tinggi + cepat, tapi cepat layu
 *   B = lompat rendah + lambat, tapi tahan lama
 */
export const STATS = {
  // stage 1 dan awal stage 2 (Araksa membawa dua tunas)
  default: { speed: 225, jump: -560, witherTime: 30 },
  // Tunas A — lincah, cepat layu
  A: { speed: 285, jump: -620, witherTime: 18 },
  // Tunas B — tahan lama, kurang lincah
  B: { speed: 190, jump: -510, witherTime: 45 },
};

/** Palet warna. Diambil dari aset pixel art yang ada. */
export const COLORS = {
  sky: 0xe0af86,
  skyTop: 0xe0af86,
  mountainLight: 0xb2795b,
  mountainDark: 0x8a5742,
  groundDark: 0x4d2a00,
  grass: 0xeec39a,
  dirt: 0x8f563b,
  dirtDark: 0x663931,

  tunasA: 0x8ee06a,
  tunasB: 0x2f6b2f,
  tunasALeaf: 0xb8f08a,
  tunasBLeaf: 0x4e9440,

  // --- Araksa (pemain) ---
  araksaSkin: 0xe8c39e,
  araksaCloth: 0xc2452f,
  araksaHair: 0x3a2318,

  spike: 0xd9d3c5,
  spikeDark: 0x8c8579,

  seed: 0x6b4a2f,
  uiPanel: 0x1b1208,
  uiAccent: 0xf2c14e,

  // Dunia pulih (ending)
  healedSky: 0x9fd8b8,
  healedGrass: 0x6fc46f,
  healedLeaf: 0x3f9e52,
};

/** Warna tunas berdasarkan kunci. */
export const TUNAS_COLORS = {
  A: { body: COLORS.tunasA, leaf: COLORS.tunasALeaf, label: 'Tunas A' },
  B: { body: COLORS.tunasB, leaf: COLORS.tunasBLeaf, label: 'Tunas B' },
};

export const DEPTH = {
  sky: -100,
  mountain: -90,
  decorBack: -80,
  ground: -10,
  platform: -9,
  hazard: 5,
  bridge: 6,
  player: 10,
  particle: 12,
  ui: 1000,
  overlay: 2000,
};
