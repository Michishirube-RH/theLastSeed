import Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, DEPTH, ART_SCALE } from '../config.js';
import DialogueBox from '../ui/DialogueBox.js';
import { audio } from '../ui/audioInstance.js';

/**
 * StoryScene — teks cerita pendek antar-stage.
 * Memakai DialogueBox (kotak dialog + potret) supaya konsisten dengan
 * adegan Kakek di level 1-1.
 *
 * Baris muncul satu per satu, bisa di-skip dengan Spasi / klik.
 */
export default class StoryScene extends Phaser.Scene {
  constructor() {
    super('Story');
  }

  init(data) {
    this.lines = data.lines || [];
    this.next = data.next || { type: 'resume' };
    this.speaker = data.speaker || 'Araksa';
    this.portrait = data.portrait === undefined ? 'tex_araksa_portrait' : data.portrait;
    this.lineIndex = 0;
    this.done = false;
  }

  create() {
    // Musik ambient untuk adegan cerita.
    audio.playBgm('bgm_calm');

    // Kalau Story dijalankan sendirian (intro dari menu), tidak ada scene lain
    // di belakangnya — tanpa latar, layar jadi cokelat kosong. Kalau Story
    // menumpang di atas Level yang di-pause, latar level dibiarkan terlihat.
    const level = this.scene.get('Level');
    const hasLevelBehind = level && level.scene.isActive() === false && level.scene.isPaused();

    if (!hasLevelBehind) {
      const skyKey = this.textures.exists('langit1') ? 'langit1' : null;
      if (skyKey) {
        const sky = this.add
          .image(0, 0, skyKey)
          .setOrigin(0, 0)
          .setScale(ART_SCALE * 4, ART_SCALE * 2.2)
          .setDepth(DEPTH.sky);
        for (let x = sky.displayWidth; x < GAME_W + sky.displayWidth; x += sky.displayWidth) {
          this.add
            .image(x, 0, skyKey)
            .setOrigin(0, 0)
            .setScale(ART_SCALE * 4, ART_SCALE * 2.2)
            .setDepth(DEPTH.sky);
        }
      }
    }

    // Latar gelap setengah transparan (overlay di atas scene lain).
    this.add
      .rectangle(0, 0, GAME_W, GAME_H, 0x0d0904, 0.72)
      .setOrigin(0, 0)
      .setDepth(DEPTH.overlay - 1);

    this.box = new DialogueBox(this);

    this.hint = this.add
      .text(GAME_W / 2, GAME_H - 152, 'klik / spasi untuk lanjut', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#eec39a',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 1)
      .setAlpha(0);
    this.tweens.add({
      targets: this.hint,
      alpha: { from: 0.3, to: 0.85 },
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    this.showNextLine();

    this.input.on('pointerdown', () => this.advance());
    this.input.keyboard.on('keydown-SPACE', () => this.advance());
    this.input.keyboard.on('keydown-ENTER', () => this.advance());
    this.input.keyboard.on('keydown-E', () => this.advance());
  }

  showNextLine() {
    if (this.lineIndex >= this.lines.length) {
      this.finish();
      return;
    }
    const line = this.lines[this.lineIndex];
    this.box.show(this.speaker, line, { portrait: this.portrait });
    this.lineIndex++;

    // Auto lanjut kalau pemain diam (tidak menghalangi gameplay).
    if (this.autoTimer) this.autoTimer.remove();
    this.autoTimer = this.time.delayedCall(2800, () => this.advance());
  }

  advance() {
    if (this.done) return;
    if (this.autoTimer) {
      this.autoTimer.remove();
      this.autoTimer = null;
    }
    if (this.lineIndex < this.lines.length) {
      this.showNextLine();
    } else {
      this.finish();
    }
  }

  finish() {
    if (this.done) return;
    this.done = true;
    if (this.autoTimer) this.autoTimer.remove();

    this.cameras.main.fadeOut(240, 13, 9, 4);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const n = this.next;
      if (n.type === 'resume') {
        const key = this.scene.get('Level');
        this.scene.resume('Level');
        this.scene.stop();
        if (key && key.events) key.events.emit('story-closed');
      } else if (n.type === 'level') {
        this.scene.stop('Level');
        this.scene.start('Level', { levelName: n.levelName });
      } else if (n.type === 'menu') {
        this.scene.start('Menu');
      } else {
        this.scene.stop();
      }
    });
  }
}
