import Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, DEPTH } from '../config.js';

/**
 * DialogueBox — kotak dialog di bawah layar, tanpa potret.
 *
 * Sengaja tanpa gambar karakter: versi sebelumnya menampilkan kotak potret
 * berisi siluet placeholder yang justru terlihat seperti gambar rusak. Teks
 * saja lebih bersih dan tidak menuntut aset potret yang belum ada.
 *
 * Pemakaian:
 *   const box = new DialogueBox(scene);
 *   box.show('Nama', 'Teks...');
 */
export default class DialogueBox extends Phaser.GameObjects.Container {
  constructor(scene) {
    super(scene, 0, 0);
    scene.add.existing(this);
    this.setDepth(DEPTH.overlay);

    const h = 132;
    const y0 = GAME_H - h;

    // Panel
    this.panel = scene.add
      .rectangle(0, y0, GAME_W, h, 0x0d0904, 0.9)
      .setOrigin(0, 0)
      .setStrokeStyle(2, COLORS.uiAccent, 0.6);
    this.add(this.panel);

    // Teks dimulai dekat tepi kiri panel; tidak ada potret yang memakan ruang.
    const px = 30;
    const py = y0 + 18;

    // Nama pembicara
    this.nameText = scene.add.text(px, py, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#f2c14e',
      fontStyle: 'bold',
    });
    this.add(this.nameText);

    // Isi dialog
    this.bodyText = scene.add.text(px, py + 24, '', {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#f2e0c0',
      wordWrap: { width: GAME_W - px * 2 },
      lineSpacing: 6,
    });
    this.add(this.bodyText);

    this.setVisible(false);
  }

  /**
   * @param {string} speaker
   * @param {string} text
   */
  show(speaker, text) {
    this.setVisible(true);
    this.nameText.setText(speaker || '');
    this.bodyText.setText(text || '');
    return this;
  }

  hide() {
    this.setVisible(false);
    return this;
  }

  destroyBox() {
    this.destroy();
  }
}
