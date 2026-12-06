import Phaser from 'phaser';
import { DEPTH, TUNAS_COLORS } from '../config.js';

/**
 * Companion — tunas kecil yang melayang mengikuti Araksa.
 *
 * KONSEP: pemain mengendalikan Araksa. Tunas A dan B hanya pengikut visual,
 * TIDAK punya body fisika (tidak menabrak apa pun, tidak memicu duri).
 * Statistik gerak tetap milik Araksa, diambil dari STATS sesuai tunas yang
 * masih dibawa.
 *
 * Posisi: A di kiri Araksa, B di kanan, sedikit melayang naik-turun dengan
 * fase berbeda supaya terlihat hidup.
 */
export default class Companion extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   * @param {'A'|'B'} kind
   * @param {number} side  -1 = kiri, +1 = kanan
   */
  constructor(scene, kind, side) {
    super(scene, 0, 0);
    scene.add.existing(this);
    this.setDepth(DEPTH.player - 1);

    this.kind = kind;
    this.side = side;
    this.phase = side < 0 ? 0 : Math.PI; // fase beda -> tidak bergerak serempak
    this.alive = true;

    const texKey = `tex_tunas${kind}`;
    this.sprite = scene.textures.exists(texKey)
      ? scene.add.image(0, 0, texKey).setOrigin(0.5, 1).setScale(0.62)
      : scene.add.rectangle(0, 0, 14, 20, kind === 'A' ? TUNAS_COLORS.A.body : TUNAS_COLORS.B.body);
    this.add(this.sprite);
  }

  /**
   * Ikuti Araksa. Dipanggil tiap frame.
   * @param {Phaser.GameObjects.Sprite} player
   * @param {number} time waktu scene (ms), untuk animasi melayang
   */
  follow(player, time) {
    if (!this.alive) return;
    const bob = Math.sin(time / 380 + this.phase) * 3;
    const offsetX = 20 * this.side;
    const offsetY = -30 + bob;
    // hadap searah Araksa
    this.x = player.x + offsetX;
    this.y = player.y + offsetY;
    this.sprite.setFlipX(player.flipX);
  }

  /** Tunas yang dikorbankan: terbang ke target lalu hilang. */
  flyAway(targetX, targetY, onDone) {
    if (!this.alive) return;
    this.alive = false;
    this.scene.tweens.add({
      targets: this,
      x: targetX,
      y: targetY,
      duration: 780,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.scene.tweens.add({
          targets: this,
          alpha: 0,
          scale: 0.2,
          duration: 320,
          onComplete: () => {
            this.setVisible(false);
            onDone && onDone();
          },
        });
      },
    });
  }

  destroyCompanion() {
    this.alive = false;
    this.destroy();
  }
}
