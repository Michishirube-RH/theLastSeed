import Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, ART_SCALE } from '../config.js';
import {
  IMAGES,
  CROPS,
  ANIMS,
  ARAKSA_SHEET,
  ARAKSA_ORDER,
  ARAKSA_FRAME_W,
  ARAKSA_FRAME_H,
  NPC_SHEET,
  NPC_ORDER,
  NPC_FRAME_W,
  NPC_FRAME_H,
  MUSH,
  MUSH_FRAME_W,
  MUSH_FRAME_H,
  MUSH_ANIMS,
} from '../data/assets.js';
import {
  TILESET_KEY,
  TILESET_CLEAN_KEY,
  SRC_TILE,
  TILE,
  TILE_INSET,
  SHEET_COLS,
  TILES,
} from '../data/tileset.js';

/** Ambil warna dari gradient (array [r,g,b]) berdasarkan posisi 0..1. */
function sampleGradient(stops, t) {
  const p = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1);
  const i = Math.floor(p);
  const f = p - i;
  const a = stops[i];
  const b = stops[i + 1] || stops[i];
  return [
    Math.round(a[0] + (b[0] - a[0]) * f),
    Math.round(a[1] + (b[1] - a[1]) * f),
    Math.round(a[2] + (b[2] - a[2]) * f),
  ];
}

/**
 * BootScene
 * - Memuat semua file PNG yang ada.
 * - Membuat tekstur crop (potongan) dari tile 128x128.
 * - Membuat placeholder Graphics untuk aset yang belum ada.
 * - Kalau sebuah file gagal dimuat, game TETAP jalan (fallback kotak warna).
 */

/** Key gambar monster yang harus dimuat sebagai spritesheet, bukan image. */
const MUSH_SET = new Set([MUSH.idle, MUSH.run, MUSH.die]);

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    this.failed = new Set();

    // --- Layar loading sederhana ---
    const cx = GAME_W / 2;
    const cy = GAME_H / 2;
    this.add
      .text(cx, cy - 40, 'The Last Seed', {
        fontFamily: "'Arial Rounded MT Bold', ui-rounded, sans-serif",
        fontSize: '42px',
        color: '#f2c14e',
      })
      .setOrigin(0.5);

    const barW = 260;
    this.add
      .rectangle(cx, cy + 20, barW, 8, 0x4d2a00)
      .setStrokeStyle(1, 0x8f563b);
    const fill = this.add
      .rectangle(cx - barW / 2, cy + 20, 0, 6, 0xf2c14e)
      .setOrigin(0, 0.5);

    this.load.on('progress', (p) => {
      fill.width = barW * p;
    });
    this.load.on('loaderror', (file) => {
      this.failed.add(file.key);
    });

    // Muat semua gambar yang terdaftar (kecuali tileset — dimuat khusus).
    for (const [key, path] of Object.entries(IMAGES)) {
      if (key === TILESET_KEY) continue;
      // Monster Mushroom dimuat sebagai spritesheet (80x64 per frame).
      if (MUSH_SET.has(key)) continue;
      this.load.image(key, path);
    }

    // Monster Mushroom: 3 spritesheet terpisah (idle / run / die).
    for (const key of MUSH_SET) {
      if (!IMAGES[key]) continue;
      this.load.spritesheet(key, IMAGES[key], {
        frameWidth: MUSH_FRAME_W,
        frameHeight: MUSH_FRAME_H,
      });
    }

    // Tileset Kenney: muat sebagai spritesheet 18x18 supaya bisa dipotong
    // per indeks tile (0..111).
    this.load.spritesheet(TILESET_KEY, IMAGES.kenney, {
      frameWidth: SRC_TILE,
      frameHeight: SRC_TILE,
    });
  }

  create() {
    // --- Buat tekstur hasil crop ---
    for (const [key, c] of Object.entries(CROPS)) {
      if (this.textures.exists(c.src)) {
        this.makeCroppedTexture(key, c.src, c.x, c.y, c.w, c.h);
      }
    }

    // --- Animasi Araksa (dari assets/characters/araksa/) ---
    this.makeAraksaSheet();
    // --- Spritesheet NPC Nita (dari assets/npc/) ---
    this.makeNpcSheet();
    this.makeAraksaAnims();
    // --- Animasi monster Mushroom (dari assets/monsters/mushroom/) ---
    this.makeMonsterAnims();

    // --- Tileset tanpa bingkai (supaya tanah tidak bergaris) ---
    this.makeCleanTileset();
    // --- Tekstur platform utuh (tanpa peregangan) ---
    this.makePlatformTextures();
    // --- Prop dekor blok (rumah kaca, pohon mati, pagar, ...) ---
    this.makePropTextures();

    // --- Placeholder: karakter & benda yang belum punya file ---
    this.makeTunasTexture('tex_tunasA', COLORS.tunasA, COLORS.tunasALeaf);
    this.makeTunasTexture('tex_tunasB', COLORS.tunasB, COLORS.tunasBLeaf);
    this.makeSpikeTexture();
    this.makeSeedTexture();
    this.makeParticleTextures();
    this.makeHealedTextures();

    // --- Fallback langit/tanah kalau file gagal dimuat ---
    this.makeFallbackTextures();

    this.scene.start('Menu');
  }

  /**
   * Gabungkan 10 file PNG Araksa menjadi SATU spritesheet horizontal.
   *
   * Kenapa digabung: menganimasikan 10 tekstur terpisah rawan error karena
   * Phaser mengharapkan satu sumber frame. Dengan satu spritesheet, frame
   * cukup dirujuk lewat nomor (0..9).
   */
  makeAraksaSheet() {
    if (!ARAKSA_ORDER.every((k) => this.textures.exists(k))) return;

    const n = ARAKSA_ORDER.length;
    const canvas = document.createElement('canvas');
    canvas.width = ARAKSA_FRAME_W * n;
    canvas.height = ARAKSA_FRAME_H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    ARAKSA_ORDER.forEach((key, i) => {
      const src = this.textures.get(key).getSourceImage();
      ctx.drawImage(src, 0, 0, ARAKSA_FRAME_W, ARAKSA_FRAME_H, i * ARAKSA_FRAME_W, 0, ARAKSA_FRAME_W, ARAKSA_FRAME_H);
    });

    if (this.textures.exists(ARAKSA_SHEET)) this.textures.remove(ARAKSA_SHEET);
    this.textures.addSpriteSheet(ARAKSA_SHEET, canvas, {
      frameWidth: ARAKSA_FRAME_W,
      frameHeight: ARAKSA_FRAME_H,
    });
  }

  /**
   * Gabungkan 3 file PNG NPC (assets/npc/pixel frame 1..3.png) menjadi SATU
   * spritesheet horizontal 'npc_nita' (96x32) untuk animasi idle.
   */
  makeNpcSheet() {
    if (!NPC_ORDER.every((k) => this.textures.exists(k))) return;

    const n = NPC_ORDER.length;
    const canvas = document.createElement('canvas');
    canvas.width = NPC_FRAME_W * n;
    canvas.height = NPC_FRAME_H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    NPC_ORDER.forEach((key, i) => {
      const src = this.textures.get(key).getSourceImage();
      ctx.drawImage(src, 0, 0, NPC_FRAME_W, NPC_FRAME_H, i * NPC_FRAME_W, 0, NPC_FRAME_W, NPC_FRAME_H);
    });

    if (this.textures.exists(NPC_SHEET)) this.textures.remove(NPC_SHEET);
    this.textures.addSpriteSheet(NPC_SHEET, canvas, {
      frameWidth: NPC_FRAME_W,
      frameHeight: NPC_FRAME_H,
    });
  }

  /**
   * Daftarkan animasi Araksa.
   *
   * Semua frame yang dipakai adalah arah KANAN. Arah kiri tidak butuh animasi
   * sendiri karena Player memakai setFlipX(true) — sudah saya verifikasi
   * bahwa frame assets/characters/araksa/Kiri adalah cermin 100% dari
   * assets/characters/araksa/Kanan.
   */
  makeAraksaAnims() {
    for (const [key, def] of Object.entries(ANIMS)) {
      if (!this.textures.exists(def.key)) continue;
      if (this.anims.exists(key)) this.anims.remove(key);
      this.anims.create({
        key,
        frames: def.frames.map((f) => ({ key: def.key, frame: f })),
        frameRate: def.frameRate,
        repeat: def.repeat,
      });
    }
  }

  /**
   * Daftarkan animasi monster Mushroom (idle / run / die).
   *
   * Ketiga spritesheet sudah 80x64 per frame dan dimuat langsung oleh
   * `load.spritesheet`, jadi di sini hanya perlu membuat definisi animasinya.
   */
  makeMonsterAnims() {
    for (const [key, def] of Object.entries(MUSH_ANIMS)) {
      if (!this.textures.exists(def.key)) continue;
      if (this.anims.exists(key)) this.anims.remove(key);
      this.anims.create({
        key,
        frames: this.anims.generateFrameNumbers(def.key, { start: 0 }),
        frameRate: def.frameRate,
        repeat: def.repeat,
      });
    }
  }

  /**
   * Buat ulang tilesheet tanpa bingkai gelap di tiap tile.
   *
   * Kenney menggambar garis tepi 0x434A5F selebar 2px di keempat sisi setiap
   * tile. Saat tile disusun, garis-garis itu membentuk GRID yang jelas terlihat
   * (bug visual yang ditemukan dari pemeriksaan tangkapan layar). Fungsi ini
   * memotong 2px dari tiap sisi lalu meregangkan bagian dalam ke ukuran penuh.
   *
   * Hasil: tekstur TILESET_CLEAN_KEY berisi tile 18x18 yang menyatu mulus.
   */
  makeCleanTileset() {
    if (!this.textures.exists(TILESET_KEY)) return;

    const src = this.textures.get(TILESET_KEY).getSourceImage();
    const inset = TILE_INSET;
    const inner = SRC_TILE - inset * 2; // 14 px
    const cols = SHEET_COLS;
    const rows = Math.floor(src.height / SRC_TILE);

    const canvas = document.createElement('canvas');
    canvas.width = cols * SRC_TILE;
    canvas.height = rows * SRC_TILE;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Ambil bagian dalam tile (tanpa bingkai), lalu gambar ke seluruh
        // kotak tile — bagian tepi ikut teregang sehingga tidak ada celah.
        ctx.drawImage(
          src,
          c * SRC_TILE + inset,
          r * SRC_TILE + inset,
          inner,
          inner,
          c * SRC_TILE,
          r * SRC_TILE,
          SRC_TILE,
          SRC_TILE
        );
      }
    }

    if (this.textures.exists(TILESET_CLEAN_KEY)) this.textures.remove(TILESET_CLEAN_KEY);
    this.textures.addSpriteSheet(TILESET_CLEAN_KEY, canvas, {
      frameWidth: SRC_TILE,
      frameHeight: SRC_TILE,
    });
  }

  /**
   * Buat tekstur platform utuh (bukan tile yang diregangkan).
   *
   * MASALAH: tile Kenney berukuran 18x18. Kalau satu tile dipakai untuk
   * platform selebar 60px lalu di-setDisplaySize(), tile-nya diregangkan 3,3x
   * horizontal sehingga peti kayu terlihat gepeng (bug visual yang ditemukan
   * dari pemeriksaan tangkapan layar). Solusinya: susun beberapa salinan tile
   * berdampingan di atas kanvas selebar platform, jadi tidak ada peregangan.
   *
   * Sumbernya tilesheet ASLI (TILESET_KEY), bukan yang sudah dibersihkan —
   * bingkai gelap pada tile peti/papan justru bagian dari desainnya.
   *
   * Tekstur dibuat LANGSUNG seukuran tampilan (TILE px per tile) supaya body
   * fisika otomatis pas dan tidak perlu setScale/setDisplaySize di LevelScene.
   */
  makePlatformTextures() {
    if (!this.textures.exists(TILESET_KEY)) return;

    const sheet = this.textures.get(TILESET_KEY).getSourceImage();

    /** Salin satu tile dari sheet ke kanvas, berulang sebanyak `n`. */
    const build = (key, frameIndex, n) => {
      const canvas = document.createElement('canvas');
      canvas.width = TILE * n;
      canvas.height = TILE;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const sx = (frameIndex % SHEET_COLS) * SRC_TILE;
      const sy = Math.floor(frameIndex / SHEET_COLS) * SRC_TILE;
      for (let i = 0; i < n; i++) {
        ctx.drawImage(sheet, sx, sy, SRC_TILE, SRC_TILE, i * TILE, 0, TILE, TILE);
      }
      if (this.textures.exists(key)) this.textures.remove(key);
      this.textures.addCanvas(key, canvas);
    };

    // Peti runtuh: 1-3 tile.
    for (let n = 1; n <= 3; n++) build(`plat_crumble_${n}`, TILES.crumble[0], n);
    // Papan bergerak: 1-3 tile.
    for (let n = 1; n <= 3; n++) build(`plat_mover_${n}`, TILES.mover[0], n);
    // Platform kayu: 1-4 tile.
    for (let n = 1; n <= 4; n++) build(`plat_wood_${n}`, TILES.platform[0], n);
  }

  /**
   * Komposisi prop dekor dari tilesheet Kenney (untuk latar sawah).
   *
   * Beberapa dekor di sheet bukan satu tile, melainkan blok tile yang
   * bersambung. Fungsi ini menyalin blok itu menjadi SATU tekstur utuh
   * (skala TILE) supaya bisa ditempatkan sebagai satu gambar.
   *
   * Nomor tile (indeks = baris * 16 + kolom), sumber: assets/kenney/Tilesheet.txt
   * dan daftar peran tile di tileset.js:
   *   Rumah kaca   : 64-71, 80-87, 96-103  (8 x 3 tile, kolom 0-7 baris 4-6)
   *   Pohon mati   : 92-95, 108-111        (4 x 2 tile, kolom 12-15 baris 5-6)
   *   Pagar        : 38-41                 (4 x 1 tile, kolom 6-9 baris 2)
   *   Jerami       : 6-11                  (6 x 1 tile, kolom 6-11 baris 0)
   *   Tanaman layu : 104-107               (4 x 1 tile, kolom 8-11 baris 6)
   *   Tanaman hijau: 56-59                 (4 x 1 tile, kolom 8-11 baris 3)
   */
  makePropTextures() {
    if (!this.textures.exists(TILESET_KEY)) return;

    const sheet = this.textures.get(TILESET_KEY).getSourceImage();

    const build = (key, col0, row0, w, h) => {
      const canvas = document.createElement('canvas');
      canvas.width = w * TILE;
      canvas.height = h * TILE;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          ctx.drawImage(
            sheet,
            (col0 + c) * SRC_TILE,
            (row0 + r) * SRC_TILE,
            SRC_TILE,
            SRC_TILE,
            c * TILE,
            r * TILE,
            TILE,
            TILE
          );
        }
      }
      if (this.textures.exists(key)) this.textures.remove(key);
      this.textures.addCanvas(key, canvas);
    };

    // --- Bangunan & lahan (stage 1: desa & sawah) ---
    build('prop_greenhouse', 0, 4, 8, 3); // 64-71, 80-87, 96-103
    build('prop_fence', 6, 2, 4, 1); // 38-41
    build('prop_hay', 6, 0, 3, 1); // 6-8 (bal jerami)
    build('prop_haydome', 8, 1, 2, 1); // 24-25 (tumpukan jerami)
    build('prop_trellis', 6, 1, 2, 1); // 22-23 (para-para hijau)

    // --- Hasil panen & peralatan (stage 1) ---
    build('prop_pumpkin', 4, 0, 1, 1); // 4
    build('prop_lantern', 5, 0, 1, 1); // 5 (labu bertopi)
    build('prop_sunflower', 4, 1, 1, 1); // 20
    build('prop_shovel', 5, 1, 1, 1); // 21
    build('prop_watercan', 10, 1, 1, 1); // 26
    build('prop_bucket', 11, 1, 1, 1); // 27
    build('prop_pot', 10, 2, 1, 1); // 42 (tanaman di pot)
    build('prop_vine', 4, 2, 1, 1); // 36 (sulur)

    // --- Tanaman (stage 1-2) ---
    build('prop_bush', 6, 3, 2, 1); // 54-55
    build('prop_plants', 8, 3, 2, 1); // 56-57 (tanaman + bunga)
    build('prop_drygrass', 10, 3, 2, 1); // 58-59 (rumput mengering)
    build('prop_garden', 8, 4, 4, 1); // 72-75 (kebun kecil)

    // --- Kering & membusuk (stage 2 akhir, stage 3) ---
    build('prop_crate', 9, 0, 1, 1); // 9 (peti)
    build('prop_sack', 10, 0, 1, 1); // 10 (karung)
    build('prop_branch', 8, 6, 4, 1); // 104-107 (ranting kering)
    build('prop_deadtree', 12, 5, 4, 2); // 92-95, 108-111 (pohon mati)
  }

  /** Potong area dari sebuah tekstur, simpan sebagai tekstur baru. */
  makeCroppedTexture(key, srcKey, x, y, w, h) {
    try {
      const src = this.textures.get(srcKey).getSourceImage();
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(src, x, y, w, h, 0, 0, w, h);
      if (this.textures.exists(key)) this.textures.remove(key);
      this.textures.addCanvas(key, canvas);
    } catch {
      /* diam: tekstur crop opsional */
    }
  }

  /**
   * Tunas: pot kecil + daun. Warna beda untuk A dan B. */
  makeTunasTexture(key, bodyColor, leafColor) {
    const w = 26;
    const h = 36;
    const g = this.add.graphics();
    // batang
    g.fillStyle(bodyColor, 1);
    g.fillRect(11, 12, 4, 22);
    // pot / badan
    g.fillStyle(bodyColor, 1);
    g.fillRoundedRect(4, 20, 18, 14, 4);
    g.fillStyle(0x000000, 0.18);
    g.fillRoundedRect(4, 20, 18, 5, 3);
    // daun
    g.fillStyle(leafColor, 1);
    g.fillEllipse(8, 10, 12, 9);
    g.fillEllipse(18, 10, 12, 9);
    // mata
    g.fillStyle(0x14200f, 1);
    g.fillRect(9, 25, 3, 4);
    g.fillRect(15, 25, 3, 4);
    // kilau
    g.fillStyle(0xffffff, 0.35);
    g.fillRect(7, 22, 3, 3);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  /** Duri: segitiga. */
  makeSpikeTexture() {
    const w = 16;
    const h = 16;
    const g = this.add.graphics();
    g.fillStyle(COLORS.spikeDark, 1);
    g.fillTriangle(0, h, w, h, w / 2, 1);
    g.fillStyle(COLORS.spike, 1);
    g.fillTriangle(2, h - 1, w - 2, h - 1, w / 2, 3);
    g.generateTexture('tex_spike', w, h);
    g.destroy();
  }

  /** Biji (untuk ending). */
  makeSeedTexture() {
    const w = 16;
    const h = 20;
    const g = this.add.graphics();
    g.fillStyle(COLORS.seed, 1);
    g.fillEllipse(w / 2, h / 2, w - 2, h - 2);
    g.fillStyle(0x8f6a45, 1);
    g.fillEllipse(w / 2 - 2, h / 2 - 3, 5, 7);
    g.generateTexture('tex_seed', w, h);
    g.destroy();
  }

  /** Partikel kecil (daun, debu). */
  makeParticleTextures() {
    const leaf = this.add.graphics();
    leaf.fillStyle(COLORS.healedLeaf, 1);
    leaf.fillEllipse(4, 3, 7, 5);
    leaf.generateTexture('tex_leaf', 8, 6);
    leaf.destroy();

    const dust = this.add.graphics();
    dust.fillStyle(0xeec39a, 1);
    dust.fillRect(0, 0, 3, 3);
    dust.generateTexture('tex_dust', 3, 3);
    dust.destroy();

    // Pendar bulat untuk gerbang tujuan. `tex_dust` berbentuk kotak 3x3 dan
    // kalau diperbesar terlihat seperti piksel kasar; titik ini memakai
    // gradient radial supaya tepinya jatuh halus dan terbaca sebagai cahaya.
    const s = 16;
    const canvas = document.createElement('canvas');
    canvas.width = s;
    canvas.height = s;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,243,196,0.85)');
    grad.addColorStop(1, 'rgba(255,243,196,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    if (this.textures.exists('tex_mote')) this.textures.remove('tex_mote');
    this.textures.addCanvas('tex_mote', canvas);

    // Berkas cahaya gerbang tujuan: trapesium yang memudar ke atas.
    //
    // Dulu digambar sebagai tumpukan pita di LevelScene, tapi tepi tiap pita
    // terlihat sebagai garis-garis horizontal. Di sini gradasinya di-bake ke
    // canvas sekali, jadi hasilnya mulus dan bisa dipakai ulang di semua level
    // (tinggal di-scale sesuai lebar gerbangnya).
    const bw = 128;
    const bh = 540;
    const beamCanvas = document.createElement('canvas');
    beamCanvas.width = bw;
    beamCanvas.height = bh;
    const bctx = beamCanvas.getContext('2d');
    const bg = bctx.createLinearGradient(0, 0, 0, bh);
    bg.addColorStop(0, 'rgba(255,243,196,0)'); // atas layar: habis
    bg.addColorStop(0.4, 'rgba(255,243,196,0.07)');
    bg.addColorStop(0.75, 'rgba(255,243,196,0.22)');
    bg.addColorStop(1, 'rgba(255,243,196,0.55)'); // pangkal gerbang: paling terang
    bctx.fillStyle = bg;
    // Trapesium: pangkal selebar kanvas, ujung atas menyempit ke 44%.
    const topHalf = bw * 0.22;
    bctx.beginPath();
    bctx.moveTo(0, bh);
    bctx.lineTo(bw, bh);
    bctx.lineTo(bw / 2 + topHalf, 0);
    bctx.lineTo(bw / 2 - topHalf, 0);
    bctx.closePath();
    bctx.fill();
    if (this.textures.exists('tex_goal_beam')) this.textures.remove('tex_goal_beam');
    this.textures.addCanvas('tex_goal_beam', beamCanvas);
  }

  /**
   * Buat versi "dunia pulih" (hijau) dari tekstur langit & tanah.
   *
   * Kenapa tidak pakai setTint? Tint di Phaser adalah PERKALIAN warna, jadi
   * hanya bisa menggelapkan — tidak bisa mengubah cokelat menjadi hijau.
   * Di sini piksel diubah per-channel: luminance dipertahankan sebagai
   * tingkat kecerahan, lalu dipetakan ke palet hijau. Hasilnya benar-benar
   * hijau, bukan cokelat yang digelapkan.
   */
  makeHealedTextures() {
    const recolor = (srcKey, outKey, stops) => {
      if (!this.textures.exists(srcKey)) return;
      try {
        const src = this.textures.get(srcKey).getSourceImage();
        const canvas = document.createElement('canvas');
        canvas.width = src.width;
        canvas.height = src.height;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(src, 0, 0);
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = img.data;

        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          // Luminance 0..1
          const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
          const c = sampleGradient(stops, lum);
          d[i] = c[0];
          d[i + 1] = c[1];
          d[i + 2] = c[2];
        }
        ctx.putImageData(img, 0, 0);
        if (this.textures.exists(outKey)) this.textures.remove(outKey);
        this.textures.addCanvas(outKey, canvas);
      } catch {
        /* diam */
      }
    };

    // Palet langit pulih: gelap -> biru-hijau, terang -> krem-hijau.
    recolor('langit3', 'langit3_healed', [
      [0x24, 0x4a, 0x38],
      [0x4f, 0x8a, 0x6a],
      [0x8f, 0xc9, 0xa6],
      [0xd6, 0xf0, 0xdc],
    ]);
    recolor('langit1', 'langit1_healed', [
      [0x24, 0x4a, 0x38],
      [0x4f, 0x8a, 0x6a],
      [0x8f, 0xc9, 0xa6],
      [0xd6, 0xf0, 0xdc],
    ]);

    // Palet tanah pulih: cokelat -> hijau rumput.
    recolor('daratan3', 'daratan3_healed', [
      [0x2b, 0x3d, 0x22],
      [0x4e, 0x8f, 0x42],
      [0x8c, 0xc9, 0x5e],
      [0xd9, 0xf0, 0xa8],
    ]);
    recolor('daratan1', 'daratan1_healed', [
      [0x2b, 0x3d, 0x22],
      [0x4e, 0x8f, 0x42],
      [0x8c, 0xc9, 0x5e],
      [0xd9, 0xf0, 0xa8],
    ]);
    recolor('daratanKanan3', 'daratanKanan3_healed', [
      [0x2b, 0x3d, 0x22],
      [0x4e, 0x8f, 0x42],
      [0x8c, 0xc9, 0x5e],
      [0xd9, 0xf0, 0xa8],
    ]);
    recolor('pohonBesar3', 'pohonBesar3_healed', [
      [0x2e, 0x4a, 0x1e],
      [0x3f, 0x7a, 0x35],
      [0x6f, 0xb0, 0x4a],
      [0xb8, 0xe8, 0x7a],
    ]);

    // Crop versi pulih, dipakai di ending.
    for (const [key, src, x, y, w, h] of [
      ['ground_strip_healed', 'daratan1_healed', 0, 97, 128, 31],
      ['ground_ledge_healed', 'daratan1_healed', 0, 97, 128, 20],
      ['pohonBesar3_healed_c', 'pohonBesar3_healed', 5, 26, 65, 80],
    ]) {
      if (this.textures.exists(src)) this.makeCroppedTexture(key, src, x, y, w, h);
    }
  }

  /** Kalau PNG langit/tanah gagal dimuat, buat versi gambar-sendiri. */
  makeFallbackTextures() {    if (!this.textures.exists('langit1')) this.drawFallbackSky('langit1');
    if (!this.textures.exists('langit3')) this.drawFallbackSky('langit3');
    if (!this.textures.exists('daratan1')) this.drawFallbackGround('daratan1');
    if (!this.textures.exists('daratan3')) this.drawFallbackGround('daratan3');
    if (!this.textures.exists('daratan_kanan3')) this.drawFallbackGround('daratan_kanan3');

    // Pastikan tekstur crop penting selalu ada.
    const need = {
      ground_strip: ['daratan1', 0, 97, 128, 31],
      ground_ledge: ['daratan1', 0, 97, 128, 20],
      ground_edge_left: ['daratan3', 0, 97, 128, 31],
      ground_edge_right: ['daratan_kanan3', 0, 97, 128, 31],
    };
    for (const [key, [src, x, y, w, h]] of Object.entries(need)) {
      if (!this.textures.exists(key) && this.textures.exists(src)) {
        this.makeCroppedTexture(key, src, x, y, w, h);
      }
    }
  }

  drawFallbackSky(key) {
    const g = this.add.graphics();
    g.fillStyle(COLORS.skyTop, 1);
    g.fillRect(0, 0, 128, 80);
    g.fillStyle(COLORS.mountainLight, 1);
    g.fillRect(0, 80, 128, 16);
    g.fillStyle(COLORS.mountainDark, 1);
    g.fillRect(0, 96, 128, 14);
    g.fillStyle(COLORS.groundDark, 1);
    g.fillRect(0, 110, 128, 18);
    g.generateTexture(key, 128, 128);
    g.destroy();
  }

  drawFallbackGround(key) {
    const g = this.add.graphics();
    g.fillStyle(COLORS.grass, 1);
    g.fillRect(0, 0, 128, 6);
    g.fillStyle(COLORS.dirt, 1);
    g.fillRect(0, 6, 128, 16);
    g.fillStyle(COLORS.dirtDark, 1);
    g.fillRect(0, 22, 128, 9);
    g.generateTexture(key, 128, 31);
    g.destroy();
  }
}

export { ART_SCALE };
