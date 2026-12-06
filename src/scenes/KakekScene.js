import Phaser from 'phaser';
import { GAME_W, GAME_H, GROUND_Y, COLORS, DEPTH } from '../config.js';
import DialogueBox from '../ui/DialogueBox.js';
import { STORY } from '../data/story.js';
import { GameState } from '../GameState.js';
import { audio } from '../ui/audioInstance.js';

/**
 * KakekScene — adegan pembuka di 1-1.
 *
 * Urutan:
 *   1. Kakek berdialog dengan Araksa (DialogueBox + potret placeholder).
 *   2. Dua biji jatuh dari tangan Kakek ke tangan Araksa.
 *   3. Biji tumbuh menjadi Tunas A dan Tunas B (animasi ~1,5 detik).
 *   4. Scene ditutup, gameplay dilanjutkan.
 *
 * Scene ini overlay di atas Level (Level di-pause), jadi latar level tetap
 * terlihat dan tidak perlu menggambar ulang dunia.
 */
export default class KakekScene extends Phaser.Scene {
  constructor() {
    super('Kakek');
  }

  init(data) {
    this.next = data.next || { type: 'resume' };
    this.lineIndex = 0;
    this.done = false;
    this.phase = 'dialog';
  }

  create() {
    // Musik ambient, sama seperti menu & cerita.
    audio.playBgm('bgm_calm');

    // Gelap tipis supaya fokus ke dialog, tapi level masih terlihat.
    this.add
      .rectangle(0, 0, GAME_W, GAME_H, 0x0d0904, 0.55)
      .setOrigin(0, 0)
      .setDepth(DEPTH.overlay - 1);

    this.box = new DialogueBox(this);
    this.box.show('Kakek', STORY.kakek[0], { portrait: 'npc_idle_0' });

    this.hint = this.add
      .text(GAME_W / 2, GAME_H - 152, 'klik / spasi untuk lanjut', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#eec39a',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 1)
      .setAlpha(0.7);

    this.input.on('pointerdown', () => this.advance());
    this.input.keyboard.on('keydown-SPACE', () => this.advance());
    this.input.keyboard.on('keydown-ENTER', () => this.advance());
  }

  advance() {
    if (this.done) return;

    if (this.phase === 'dialog') {
      this.lineIndex++;
      if (this.lineIndex < STORY.kakek.length) {
        const line = STORY.kakek[this.lineIndex];
        // Baris terakhir diucapkan Araksa.
        const byAraksa = this.lineIndex === STORY.kakek.length - 1;
        this.box.show(byAraksa ? 'Araksa' : 'Kakek', line, {
          portrait: byAraksa ? 'tex_araksa_portrait' : 'npc_idle_0',
        });
        return;
      }
      // Dialog habis -> mulai adegan biji.
      this.phase = 'seeds';
      this.box.hide();
      if (this.hint) this.hint.setVisible(false);
      this.seedSequence();
    }
  }

  /** Biji jatuh dari Kakek ke tangan Araksa, lalu tumbuh jadi dua tunas. */
  seedSequence() {
    const level = this.scene.get('Level');
    const npc = level && level.npcSprite ? level.npcSprite : null;
    const player = level && level.player ? level.player : null;

    const fromX = npc ? npc.x : GAME_W / 2 - 40;
    const fromY = npc ? npc.y - 30 : GROUND_Y - 30;
    const toX = player ? player.x : GAME_W / 2 + 40;
    const toY = player ? player.y - 26 : GROUND_Y - 26;

    audio.play('grow');

    // Dua biji dengan sedikit jeda supaya terlihat berurutan.
    const seeds = ['A', 'B'];
    seeds.forEach((kind, i) => {
      const seed = this.textures.exists('tex_seed')
        ? this.add.image(fromX, fromY, 'tex_seed').setScale(1.4)
        : this.add.circle(fromX, fromY, 6, COLORS.seed);
      seed.setDepth(DEPTH.overlay + 2).setAlpha(0);

      this.time.delayedCall(i * 180, () => {
        this.tweens.add({
          targets: seed,
          alpha: 1,
          duration: 140,
          onComplete: () => {
            // Busur parabola dari Kakek ke Araksa.
            this.tweens.add({
              targets: seed,
              x: toX + (i === 0 ? -14 : 14),
              y: toY,
              duration: 620,
              ease: 'Sine.easeInOut',
              onComplete: () => {
                this.tweens.add({
                  targets: seed,
                  alpha: 0,
                  scale: 0.4,
                  duration: 220,
                  onComplete: () => seed.destroy(),
                });
                // Tunas tumbuh dari titik itu.
                this.growTunas(kind, toX + (i === 0 ? -14 : 14), toY, i * 220);
              },
            });
          },
        });
      });
    });

    // Setelah kedua tunas tumbuh (1,5 detik), tutup adegan.
    this.time.delayedCall(1500 + 700, () => this.finishSequence());
  }

  /** Animasi tunas tumbuh: muncul dari kecil lalu memantul ke ukuran penuh. */
  growTunas(kind, x, y, delay) {
    const texKey = `tex_tunas${kind}`;
    const obj = this.textures.exists(texKey)
      ? this.add.image(x, y, texKey).setOrigin(0.5, 1)
      : this.add.rectangle(x, y, 18, 24, kind === 'A' ? COLORS.tunasA : COLORS.tunasB);

    obj.setDepth(DEPTH.overlay + 2).setScale(0);

    this.tweens.add({
      targets: obj,
      scale: 1,
      duration: 520,
      delay,
      ease: 'Back.easeOut',
      onComplete: () => {
        // Kilau kecil saat tunas "hidup".
        this.tweens.add({
          targets: obj,
          y: y - 6,
          duration: 420,
          yoyo: true,
          repeat: 1,
          ease: 'Sine.easeInOut',
          onComplete: () => {
            this.tweens.add({ targets: obj, alpha: 0, duration: 260, onComplete: () => obj.destroy() });
          },
        });
      },
    });
  }

  finishSequence() {
    this.done = true;
    GameState.storySeen.kakek = true;

    this.cameras.main.fadeOut(220, 13, 9, 4);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const level = this.scene.get('Level');
      this.scene.resume('Level');
      this.scene.stop();
      if (level && level.events) level.events.emit('kakek-closed');
    });
  }
}
