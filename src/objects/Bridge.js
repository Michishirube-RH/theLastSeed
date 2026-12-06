import Phaser from 'phaser';
import { DEPTH, COLORS } from '../config.js';
import {
  TILE,
  TILES,
  TILESET_CLEAN_KEY,
  SRC_TILE,
  SHEET_COLS,
} from '../data/tileset.js';

/**
 * Bridge — jembatan hasil pengorbanan.
 *
 * CARA MENGGAMBAR (revisi): seluruh jembatan disusun di atas <canvas> dulu —
 * papan kayu Kenney digambar berdampingan, ditambah tebal papan, tiang
 * penyangga, dan rail berwarna tunas — lalu hasilnya didaftarkan sebagai SATU
 * tekstur. Jadi jembatan = satu gambar utuh, bukan tumpukan sprite kayu yang
 * diulang-ulang (versi lama memakai `c_kayu3`, yang sebenarnya gambar
 * TUMPUKAN LOG, sehingga terlihat seperti onggokan kayu, bukan jembatan).
 *
 * Animasi "dibangun" juga tidak lagi fade-in per anak: crop tekstur dibuka
 * dari kiri ke kanan, jadi terlihat papannya benar-benar terpasang satu per
 * satu.
 *
 * CATATAN WARNA: tint di Phaser bersifat MULTIPLIKASI. Men-tint kayu cokelat
 * dengan hijau menghasilkan hijau gelap yang tenggelam di atas jurang hitam.
 * Karena itu papan dibiarkan warna kayu asli (tetap terang & terbaca), dan
 * identitas tunas ditandai oleh rail berwarna di permukaan pijak.
 *
 * Permukaan pijak tepat di `y` (sama dengan permukaan tanah), supaya pemain
 * tidak tersandung saat menyeberang.
 */

/** Tinggi tekstur jembatan (papan 30 + tebal & tiang 14). */
const BRIDGE_H = 44;

/** Warna bagian bawah papan (tebal papan & tiang). */
const WOOD_DARK = '#5a3418';
const WOOD_POST = '#7a4a28';

export default class Bridge extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x1  tepi kiri jurang
   * @param {number} x2  tepi kanan jurang
   * @param {number} y   permukaan pijak jembatan (= permukaan tanah)
   * @param {'A'|'B'} kind
   */
  constructor(scene, x1, x2, y, kind) {
    super(scene, 0, 0);
    scene.add.existing(this);
    this.setDepth(DEPTH.bridge);

    this.x1 = x1;
    this.x2 = x2;
    // PENTING: jangan pakai `this.y` — itu properti posisi Container dan akan
    // menggeser seluruh isi container. Simpan di nama lain.
    this.bridgeY = y;

    const accent = kind === 'A' ? COLORS.tunasA : COLORS.tunasB;
    const accentHex = `#${accent.toString(16).padStart(6, '0')}`;

    // --- Susun jembatan di canvas, lalu jadikan satu tekstur ---
    this.textureKey = this.makeCanvasTexture(accentHex);
    this.image = scene.add
      .image(x1, y, this.textureKey)
      .setOrigin(0, 0)
      .setDepth(DEPTH.bridge);
    this.add(this.image);

    // --- Body statis untuk dipijak ---
    // Pusat body 8px di bawah permukaan, tinggi 16px => atas body = y.
    this.zone = scene.add.zone((x1 + x2) / 2, y + 8, x2 - x1, 16).setOrigin(0.5, 0.5);
    scene.physics.add.existing(this.zone, true);
    this.zone.body.updateFromGameObject();
  }

  /**
   * Gambar seluruh jembatan ke <canvas> dan daftarkan sebagai tekstur.
   *
   * Susunan (koordinat canvas, y=0 adalah permukaan pijak):
   *   y  0..2   rail warna tunas (penanda siapa yang dikorbankan)
   *   y  3..30  papan kayu Kenney, satu tile per 30 px kolom
   *   y 30..36  tebal papan (bayangan bawah)
   *   y 36..44  tiang penyangga tiap 4 tile
   *
   * @param {string} accentHex warna rail (#rrggbb)
   * @returns {string} key tekstur
   */
  makeCanvasTexture(accentHex) {
    const scene = this.scene;
    const width = Math.max(TILE, Math.round(this.x2 - this.x1));
    const cols = Math.max(1, Math.round(width / TILE));

    const canvas = document.createElement('canvas');
    canvas.width = cols * TILE;
    canvas.height = BRIDGE_H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const sheet =
      scene.textures.exists(TILESET_CLEAN_KEY) &&
      scene.textures.get(TILESET_CLEAN_KEY).getSourceImage();

    // --- 1. Papan kayu: satu tile Kenney per kolom, warnanya divariasikan ---
    for (let c = 0; c < cols; c++) {
      const frame = TILES.platform[c % TILES.platform.length];
      if (sheet) {
        const sx = (frame % SHEET_COLS) * SRC_TILE;
        const sy = Math.floor(frame / SHEET_COLS) * SRC_TILE;
        ctx.drawImage(sheet, sx, sy, SRC_TILE, SRC_TILE, c * TILE, 0, TILE, TILE);
      } else {
        // Cadangan kalau tileset gagal dimuat: papan polos.
        ctx.fillStyle = '#a9683c';
        ctx.fillRect(c * TILE, 0, TILE, TILE);
      }
    }

    // --- 1b. Garis sambungan antar papan + paku di tiap ujung papan ---
    // Tanpa ini, papan-papan menyatu jadi satu pita oranye panjang.
    ctx.fillStyle = 'rgba(58, 32, 12, 0.55)';
    for (let c = 1; c < cols; c++) ctx.fillRect(c * TILE - 1, 2, 2, TILE - 2);
    ctx.fillStyle = 'rgba(255, 240, 200, 0.5)';
    for (let c = 0; c < cols; c++) {
      ctx.fillRect(c * TILE + 4, TILE - 8, 2, 2);
      ctx.fillRect(c * TILE + TILE - 6, TILE - 8, 2, 2);
    }

    // --- 2. Tebal papan di bawah permukaan ---
    ctx.fillStyle = WOOD_DARK;
    ctx.fillRect(0, TILE - 2, cols * TILE, 8);

    // --- 3. Tiang penyangga tiap 4 tile ---
    ctx.fillStyle = WOOD_POST;
    for (let c = 1; c < cols; c += 4) {
      ctx.fillRect(c * TILE - 2, TILE + 2, 4, BRIDGE_H - TILE - 2);
    }
    // Tiang di kedua ujung supaya jembatan terlihat menapak.
    ctx.fillRect(2, TILE + 2, 4, BRIDGE_H - TILE - 2);
    ctx.fillRect(cols * TILE - 6, TILE + 2, 4, BRIDGE_H - TILE - 2);

    // --- 4. Rail warna tunas + kilau tipis di permukaan pijak ---
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, cols * TILE, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(0, 0, cols * TILE, 1);

    // --- 4b. Tiang & ikatan di kedua ujung jembatan ---
    // Tiang tegak, bukan tali miring: garis miring terlihat seperti tongkat
    // mencuat ke bawah, bukan pengikat.
    for (const endX of [0, cols * TILE]) {
      const px = endX === 0 ? 1 : endX - 7;
      ctx.fillStyle = '#c98a4b';
      ctx.fillRect(px, 2, 6, TILE - 2);
      ctx.fillStyle = 'rgba(58, 32, 12, 0.55)';
      ctx.fillRect(px + 4, 2, 2, TILE - 2);
    }

    // --- 5. Daftarkan sebagai tekstur (buang dulu kalau sudah ada) ---
    // Key memuat warna rail supaya jembatan A dan B tidak saling menimpa.
    const key = `bridge_${canvas.width}_${accentHex.replace('#', '')}`;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, canvas);

    this.textureWidth = canvas.width;
    this.textureHeight = canvas.height;
    return key;
  }

  /**
   * Animasi dibangun: crop tekstur dibuka dari kiri ke kanan, jadi papan
   * terlihat terpasang bertahap (bukan fade-in serentak).
   */
  playBuild(onDone) {
    const W = this.textureWidth;
    const H = this.textureHeight;

    // Ujung depan: garis terang yang bergerak mengikuti papan terakhir.
    const spark = this.scene.add
      .rectangle(this.x1, this.bridgeY - 2, 3, H + 4, 0xfff3d0, 0.85)
      .setOrigin(0, 0)
      .setDepth(DEPTH.bridge + 1);
    this.add(spark);

    this.image.setCrop(0, 0, 1, H);

    this.scene.tweens.addCounter({
      from: 0,
      to: W,
      duration: 680,
      ease: 'Quad.easeOut',
      onUpdate: (tw) => {
        const v = Math.max(1, Math.round(tw.getValue()));
        this.image.setCrop(0, 0, v, H);
        spark.x = this.x1 + v - 3;
        spark.setAlpha(0.85 * (1 - v / W) + 0.15);
      },
      onComplete: () => {
        this.image.setCrop();
        this.scene.tweens.add({
          targets: spark,
          alpha: 0,
          duration: 180,
          onComplete: () => spark.destroy(),
        });
        if (onDone) onDone();
      },
    });
  }

  /** Hancurkan body & visual. */
  destroyBridge() {
    if (this.zone) {
      this.zone.body && this.scene.physics.world.remove(this.zone.body);
      this.zone.destroy();
      this.zone = null;
    }
    // Tekstur canvas khusus jembatan ini ikut dibuang supaya tidak menumpuk.
    if (this.textureKey && this.scene.textures.exists(this.textureKey)) {
      this.scene.textures.remove(this.textureKey);
    }
    this.destroy();
  }
}
