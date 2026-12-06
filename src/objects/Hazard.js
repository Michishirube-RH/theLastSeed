import Phaser from 'phaser';
import { DEPTH } from '../config.js';

/**
 * Hazard — duri. Kontak = mati.
 * Static body kecil di dasar segitiga supaya tidak terlalu kejam.
 */
export default class Hazard extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, scale = 1) {
    super(scene, x, y, 'tex_spike');
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    this.setOrigin(0.5, 1);
    this.setScale(scale);
    this.setDepth(DEPTH.hazard);

    // Body lebih kecil & lebih rendah dari visual: pemain tidak mati
    // hanya karena menyentuh ujung duri.
    const bw = 12 * scale;
    const bh = 10 * scale;
    this.body.setSize(bw, bh);
    this.body.setOffset((this.width - bw / scale) / 2, this.height - bh / scale);
    this.body.updateFromGameObject();
  }
}
