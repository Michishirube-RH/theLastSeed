import Phaser from 'phaser';
import { DEPTH } from '../config.js';

/**
 * CrumblePlatform — peti yang runtuh 0,4 detik setelah dipijak, lalu kembali
 * 2 detik kemudian.
 *
 * Tekstur yang dipakai sudah berukuran tepat (dibuat di BootScene:
 * plat_crumble_1..3), jadi TIDAK ada peregangan — kalau diregangkan,
 * peti kayunya jadi gepeng dan tidak terbaca.
 *
 * `homeY` menyimpan posisi pusat awal supaya peti kembali ke tempat yang tepat.
 */
export default class CrumblePlatform extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y, w, h, texKey) {
    super(scene, x + w / 2, y + h / 2, texKey || '__DEFAULT');
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.platform);
    if (this.width !== w || this.height !== h) this.setDisplaySize(w, h);
    this.body.setSize(w, h);
    this.body.updateFromGameObject();
    this.homeY = this.y;
    this.state = 'idle';
  }

  /** Mulai runtuh. Dipanggil saat pemain menginjak. */
  trigger() {
    if (this.state !== 'idle') return;
    this.state = 'shaking';
    this.scene.tweens.add({
      targets: this, x: this.x + 3, duration: 50, yoyo: true, repeat: 5,
      onComplete: () => this.fall(),
    });
  }

  fall() {
    this.state = 'gone';
    this.body.enable = false;
    this.scene.tweens.add({
      targets: this, y: this.homeY + 260, alpha: 0, angle: 18,
      duration: 380, ease: 'Quad.easeIn',
      onComplete: () => this.scene.time.delayedCall(2000, () => this.restore()),
    });
  }

  restore() {
    this.setAngle(0).setAlpha(0);
    this.y = this.homeY;
    this.body.enable = true;
    this.body.updateFromGameObject();
    this.scene.tweens.add({ targets: this, alpha: 1, duration: 220 });
    this.state = 'idle';
  }
}
