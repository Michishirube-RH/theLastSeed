import Phaser from 'phaser';
import { DEPTH } from '../config.js';

/**
 * MovingPlatform — papan dengan rute lurus (kiri-kanan atau naik-turun),
 * kecepatan tetap, dan membawa pemain yang berdiri di atasnya.
 *
 * Kenapa perlu carry(): Arcade Physics tidak memindahkan pemain saat platform
 * digerakkan manual, jadi tiap frame selisih posisi platform ditambahkan ke
 * posisi pemain.
 *
 * CATATAN: tekstur plat_mover_N dibuat di BootScene dengan ukuran PERSIS
 * w x h, jadi setDisplaySize hanya dipakai sebagai jaring pengaman kalau
 * teksturnya tidak ada (fallback __DEFAULT berukuran 1x1).
 *
 * Perbandingan memakai displayWidth/displayHeight, BUKAN width/height, supaya
 * tetap benar meskipun tekstur fallback dipakai.
 */
export default class MovingPlatform extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y, w, h, texKey, opts = {}) {
    super(scene, x + w / 2, y + h / 2, texKey || '__DEFAULT');
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.platform);
    if (this.width !== w || this.height !== h) this.setDisplaySize(w, h);
    this.body.setSize(w, h);
    this.body.updateFromGameObject();
    this.axis = opts.axis === 'y' ? 'y' : 'x';
    this.dist = opts.dist ?? 60;
    this.speed = opts.speed ?? 40;
    this.homeX = this.x;
    this.homeY = this.y;
    this.dir = 1;
    this.prevX = this.x;
    this.prevY = this.y;
  }

  /** Simpan posisi sebelum bergerak; dipanggil LevelScene sebelum step(). */
  markPrev() {
    this.prevX = this.x;
    this.prevY = this.y;
  }

  /** Maju satu langkah, berbalik di ujung rute. */
  step(dt) {
    const key = this.axis === 'x' ? 'x' : 'y';
    const home = this.axis === 'x' ? this.homeX : this.homeY;
    this[key] += this.speed * dt * this.dir;
    if (this[key] > home + this.dist) { this[key] = home + this.dist; this.dir = -1; }
    else if (this[key] < home - this.dist) { this[key] = home - this.dist; this.dir = 1; }
    this.body.updateFromGameObject();
  }

  /** Geser pemain sebesar delta platform, hanya kalau ia berdiri di atasnya. */
  carry(player) {
    if (!player || !player.body || !player.body.enable) return;
    const top = this.y - this.displayHeight / 2;
    const onTop =
      player.body.blocked.down &&
      Math.abs(player.body.bottom - top) < 12 &&
      player.x > this.x - this.displayWidth / 2 - 6 &&
      player.x < this.x + this.displayWidth / 2 + 6;
    if (!onTop) return;
    player.x += this.x - this.prevX;
    player.y += this.y - this.prevY;
  }
}
