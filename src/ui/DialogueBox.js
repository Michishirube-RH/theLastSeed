import Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, DEPTH } from '../config.js';

/**
 * DialogueBox — kotak dialog bawah layar dengan potret.
 *
 * Potret memakai tekstur `tex_araksa_portrait` (placeholder Graphics dari
 * BootScene). Folder assets/characters/araksa/Visual novel/ SENGAJA tidak dipakai sebelum lisensi
 * non-AI-nya dipastikan.
 *
 * Pemakaian:
 *   const box = new DialogueBox(scene);
 *   box.show('Nama', 'Teks...', { portrait: 'tex_araksa_portrait' });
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

    // Bingkai potret (kotak). Kalau tekstur tidak ada, tetap kotak kosong.
    const px = 22;
    const py = y0 + 16;
    const ps = 96;
    this.portraitFrame = scene.add
      .rectangle(px, py, ps, ps, 0x1b1208, 0.9)
      .setOrigin(0, 0)
      .setStrokeStyle(2, COLORS.uiAccent, 0.45);
    this.add(this.portraitFrame);

    this.portrait = scene.add
      .image(px + ps / 2, py + ps / 2, 'tex_araksa_portrait')
      .setOrigin(0.5, 0.5)
      .setDisplaySize(ps - 12, ps - 12);
    this.portrait.setVisible(false);
    this.add(this.portrait);

    // Nama pembicara
    this.nameText = scene.add.text(px + ps + 18, py - 2, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#f2c14e',
      fontStyle: 'bold',
    });
    this.add(this.nameText);

    // Isi dialog
    this.bodyText = scene.add.text(px + ps + 18, py + 20, '', {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#f2e0c0',
      wordWrap: { width: GAME_W - (px + ps + 18) - 30 },
      lineSpacing: 6,
    });
    this.add(this.bodyText);

    this.setVisible(false);
  }

  /**
   * @param {string} speaker
   * @param {string} text
   * @param {{portrait?: string|null, instant?: boolean}} opts
   */
  show(speaker, text, opts = {}) {
    this.setVisible(true);
    this.nameText.setText(speaker || '');
    this.bodyText.setText(text || '');

    const key = opts.portrait === undefined ? 'tex_araksa_portrait' : opts.portrait;
    if (key && this.scene.textures.exists(key)) {
      this.portrait.setTexture(key);
      this.portrait.setVisible(true);
      this.portraitFrame.setVisible(true);
    } else {
      this.portrait.setVisible(false);
      this.portraitFrame.setVisible(true);
    }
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
