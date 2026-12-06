import Phaser from 'phaser';
import { DEPTH } from '../config.js';
import { TILE, colToX, rowToY } from '../data/tileset.js';
import { MUSH, MUSH_SCALE, MUSH_CONTENT } from '../data/assets.js';

/** Toleransi injak (px dunia). Body sudah saling menembus saat overlap terdeteksi. */
const STOMP_TOL = 12;

/**
 * Monster — Mushroom yang berpatroli di tanah.
 *
 * ATURAN MAIN (sesuai permintaan):
 *   - Satu-satunya cara membunuh: DIIJAK dari atas.
 *   - Kena dari samping / bawah = pemain mati seperti kena duri.
 *
 * Cara membedakan "injak" dari "tabrak" tanpa physics callback yang rumit:
 *   pemain dianggap menginjak kalau (a) sedang jatuh, dan (b) kaki pemain
 *   masih di ATAS kepala monster saat kontak terjadi. Kalau pemain berjalan
 *   mendatar, kaki pemain ada di bawah kepala monster -> dihitung tabrak.
 *
 * Patroli memakai batas kolom (bukan deteksi tepi fisika) supaya monster
 * tidak pernah jatuh ke jurang: rentangnya ditentukan data level.
 */
export default class Monster extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} col    kolom tempat monster mulai
   * @param {number} row    baris tanah tempat monster berdiri (kaki di baris ini)
   * @param {number} range  lebar patroli dalam TILE (1 = diam di tempat)
   * @param {number} speed  px/detik
   * @param {string[]} [grid] grid tile level, untuk deteksi tepi platform
   */
  constructor(scene, col, row, range = 2, speed = 34, grid = null) {
    const x = colToX(col) + TILE / 2;
    // rowToY(row) = permukaan atas baris itu. Gambar jamur menempel di dasar
    // frame (MUSH_CONTENT), jadi origin (0.5, 1) menaruh kakinya tepat di
    // permukaan tanah.
    const y = rowToY(row);

    super(scene, x, y, MUSH.run);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 1);
    this.setScale(MUSH_SCALE);
    this.setDepth(DEPTH.hazard);

    // Body fisika mengikuti GAMBAR, bukan frame 80x64 yang banyak ruang kosong.
    // Ukuran di dunia: 28x34 px (gambar terlihat 36x42 px), jadi pemain baru
    // mati kalau benar-benar bersentuhan — dulu body 30x24 px padahal gambar
    // hanya 15x17,5 px, sehingga pemain mati sebelum terlihat menyentuh.
    const bw = 28;
    const bh = 34;
    const fw = bw / MUSH_SCALE; // ukuran body dalam koordinat frame
    const fh = bh / MUSH_SCALE;
    this.body.setSize(fw, fh);
    this.body.setOffset(
      MUSH_CONTENT.x + (MUSH_CONTENT.w - fw) / 2,
      MUSH_CONTENT.y + (MUSH_CONTENT.h - fh) // rata bawah dengan gambar
    );
    this.body.setCollideWorldBounds(false);
    this.body.setAllowGravity(true);

    this.speed = speed;
    this.dir = 1;
    this.alive = true;
    this.dying = false;
    this.homeX = x;

    // Batas patroli dalam piksel dunia. Rentang dari data level dirapatkan
    // lagi ke tepi platform sebenarnya (grid), supaya monster tidak berjalan
    // melewati ujung platform lalu jatuh ke jurang.
    let lo = col - Math.max(0, range - 1) / 2;
    let hi = col + Math.max(0, range - 1) / 2;
    if (grid && grid[row]) {
      const solid = (c) => c >= 0 && c < grid[row].length && '#=-'.includes(grid[row][c]);
      let left = col;
      while (solid(left - 1)) left--;
      let right = col;
      while (solid(right + 1)) right++;
      lo = Math.max(lo, left);
      hi = Math.min(hi, right);
    }
    this.minX = colToX(lo) + TILE / 2;
    this.maxX = colToX(hi) + TILE / 2;
    if (this.maxX < this.minX) this.maxX = this.minX;

    // Rentang sangat sempit (mis. `range: 1`) berarti monster ini penjaga
    // diam, bukan patroli. Tanpa penanda ini, step() akan membalik arah tiap
    // frame dan sprite-nya berkedip kiri-kanan.
    this.guarding = this.maxX - this.minX < 2;

    this.play(this.guarding ? 'mush_idle' : 'mush_run');
  }

  /** Dipanggil tiap frame oleh LevelScene. */
  step() {
    if (!this.alive || this.dying) return;
    if (!this.body) return;

    if (this.guarding) {
      this.body.velocity.x = 0;
      return;
    }

    // Berbalik kalau sudah menyentuh ujung rentang (dicek SEBELUM bergerak,
    // supaya posisi tidak pernah melewati batas).
    if (this.dir > 0 && this.x >= this.maxX) {
      this.dir = -1;
    } else if (this.dir < 0 && this.x <= this.minX) {
      this.dir = 1;
    }

    // Jaga posisi tetap di dalam rentang (fisika bisa mendorong sedikit).
    this.x = Phaser.Math.Clamp(this.x, this.minX, this.maxX);

    this.body.velocity.x = this.dir * this.speed;
    this.setFlipX(this.dir < 0);
  }

  /**
   * Cek apakah kontak ini adalah injakan dari atas.
   *
   * @param {Phaser.Physics.Arcade.Sprite} player
   * @returns {boolean}
   */
  isStompedBy(player) {
    if (!this.alive || this.dying || !player.body) return false;

    const falling = player.body.velocity.y > 30;
    // Toleransi: saat overlap terdeteksi, body sudah saling menembus sedikit,
    // jadi perbandingan "kaki di atas kepala" perlu kelonggaran.
    const feetAboveHead = player.body.bottom <= this.body.top + STOMP_TOL;

    return falling && feetAboveHead;
  }

  /** Monster diinjak: mainkan animasi mati lalu hilang. */
  stomp() {
    if (this.dying) return;
    this.dying = true;
    this.alive = false;

    this.body.enable = false;
    this.body.velocity.set(0, 0);
    this.setVelocity(0, 0);

    // Sedikit terpencet ke bawah supaya terasa "kena injak".
    this.scene.tweens.add({
      targets: this,
      scaleY: MUSH_SCALE * 0.8,
      duration: 90,
      yoyo: true,
    });

    this.play('mush_die');
    this.once('animationcomplete', () => {
      this.scene.tweens.add({
        targets: this,
        alpha: 0,
        duration: 180,
        onComplete: () => this.destroy(),
      });
    });
  }

  /** Bersihkan diri (dipakai saat level di-restart). */
  destroyMonster() {
    this.alive = false;
    this.dying = true;
    if (this.body) this.body.enable = false;
    this.destroy();
  }
}
