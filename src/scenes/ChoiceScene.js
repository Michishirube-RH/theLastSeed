import Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, DEPTH, STATS } from '../config.js';
import { STORY } from '../data/story.js';
import { GameState } from '../GameState.js';
import { audio } from '../ui/audioInstance.js';

/**
 * ChoiceScene — layar pilihan pengorbanan (overlay).
 *
 * Menampilkan dua kartu: Tunas A dan Tunas B, masing-masing dengan
 * bar singkat kecepatan / lompat / lama timer.
 * Pemain memilih mana yang DIKORBANKAN; yang tersisa menjadi tunas aktif.
 */
export default class ChoiceScene extends Phaser.Scene {
  constructor() {
    super('Choice');
  }

  create() {
    this.chosen = false;

    // Musik ambient menemanin layar pilihan.
    audio.playBgm('bgm_calm');

    // Latar gelap.
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x0d0904, 0.9).setOrigin(0, 0).setDepth(DEPTH.overlay);

    this.add
      .text(GAME_W / 2, 74, 'PILIH YANG DIKORBANKAN', {
        fontFamily: 'monospace',
        fontSize: '26px',
        color: '#f2c14e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 1);

    this.add
      .text(GAME_W / 2, 112, STORY.choose, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#eec39a',
        align: 'center',
        wordWrap: { width: GAME_W - 200 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 1);

    this.cards = [];
    this.cards.push(this.makeCard('A', GAME_W / 2 - 175, 310));
    this.cards.push(this.makeCard('B', GAME_W / 2 + 175, 310));

    this.add
      .text(GAME_W / 2, GAME_H - 44, 'Klik kartu atau tekan  A / B  pada keyboard', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#eec39a',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 1)
      .setAlpha(0.75);

    this.input.keyboard.on('keydown-A', () => this.pick('A'));
    this.input.keyboard.on('keydown-B', () => this.pick('B'));
    this.input.keyboard.on('keydown-LEFT', () => this.pick('A'));
    this.input.keyboard.on('keydown-RIGHT', () => this.pick('B'));

    this.cameras.main.fadeIn(220, 13, 9, 4);
  }

  /** Bangun satu kartu pilihan. */
  makeCard(kind, x, y) {
    const w = 300;
    const h = 340;
    const stats = STATS[kind];
    const c = this.add.container(x, y).setDepth(DEPTH.overlay + 1);

    const bg = this.add
      .rectangle(0, 0, w, h, 0x1b1208, 0.94)
      .setStrokeStyle(3, COLORS.uiAccent, 0.55);

    const texKey = `tex_tunas${kind}`;
    const icon = this.textures.exists(texKey)
      ? this.add.image(0, -104, texKey).setScale(2.6)
      : this.add.rectangle(0, -104, 40, 56, kind === 'A' ? COLORS.tunasA : COLORS.tunasB);

    const name = this.add
      .text(0, -52, kind === 'A' ? 'TUNAS A' : 'TUNAS B', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#f2e0c0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const tag = this.add
      .text(0, -26, kind === 'A' ? 'lincah' : 'tahan lama', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#eec39a',
      })
      .setOrigin(0.5);

    // Bar statistik (dinormalisasi ke nilai maksimum antar kedua tunas).
    const rows = [
      { label: 'KECEPATAN', val: stats.speed, max: 280, color: 0x6fc4f2 },
      { label: 'LOMPAT', val: Math.abs(stats.jump), max: 440, color: 0x8ee06a },
      { label: 'DAYA TAHAN', val: stats.witherTime, max: 46, color: 0xf2c14e },
    ];

    const items = [bg, icon, name, tag];
    rows.forEach((r, i) => {
      const ry = 6 + i * 42;
      const label = this.add
        .text(-120, ry, r.label, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#eec39a',
        })
        .setOrigin(0, 0.5);
      const track = this.add.rectangle(-120, ry + 15, 240, 8, 0x3a2a18).setOrigin(0, 0.5);
      const ratio = Phaser.Math.Clamp(r.val / r.max, 0.06, 1);
      const fill = this.add.rectangle(-120, ry + 15, 240 * ratio, 8, r.color).setOrigin(0, 0.5);
      items.push(label, track, fill);
    });

    // Tombol diletakkan di bawah semua bar (tidak menimpa).
    const btn = this.add
      .text(0, 128, 'KORBANKAN', {
        fontFamily: 'monospace',
        fontSize: '15px',
        color: '#1b1208',
        backgroundColor: '#f2c14e',
        padding: { x: 16, y: 7 },
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    items.push(btn);

    c.add(items);
    c.setSize(w, h);

    // Rect hitArea mulai dari (0,0) karena Phaser sudah menambahkan
    // displayOrigin (w/2, h/2) ke titik pointer. Lihat catatan di MenuScene.
    c.setInteractive(new Phaser.Geom.Rectangle(0, 0, w, h), Phaser.Geom.Rectangle.Contains);

    c.on('pointerover', () => {
      bg.setStrokeStyle(3, COLORS.uiAccent, 1);
      c.setScale(1.03);
      this.input.setDefaultCursor('pointer');
    });
    c.on('pointerout', () => {
      bg.setStrokeStyle(3, COLORS.uiAccent, 0.55);
      c.setScale(1);
      this.input.setDefaultCursor('default');
    });
    c.on('pointerdown', () => {
      audio.play('click');
      this.pick(kind);
    });

    return c;
  }

  pick(sacrificedKind) {
    if (this.chosen) return;
    this.chosen = true;

    const remaining = sacrificedKind === 'A' ? 'B' : 'A';
    GameState.sacrificed = sacrificedKind;
    GameState.chosen = remaining;

    audio.play('sacrifice');
    audio.play('coin');

    // Sorot kartu yang dipilih, pudarkan yang lain.
    this.cards.forEach((card, i) => {
      const isSacrificed = (i === 0 && sacrificedKind === 'A') || (i === 1 && sacrificedKind === 'B');
      this.tweens.add({
        targets: card,
        alpha: isSacrificed ? 0.25 : 1,
        scale: isSacrificed ? 0.92 : 1.06,
        duration: 260,
      });
    });

    // Konfirmasi singkat, lalu kembali ke level.
    const msg = this.add
      .text(GAME_W / 2, GAME_H - 90, '', {
        fontFamily: 'monospace',
        fontSize: '15px',
        color: '#f2e0c0',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 2)
      .setAlpha(0);

    msg.setText(
      `Tunas ${sacrificedKind} menjadi jembatan.\nTunas ${remaining} berjalan terus.`
    );
    this.tweens.add({ targets: msg, alpha: 1, duration: 300 });

    this.time.delayedCall(1500, () => {
      const level = this.scene.get('Level');
      this.scene.stop();
      if (level && level.scene.isPaused()) {
        level.scene.resume();
      }
      if (level && level.onSacrificeChosen) {
        level.onSacrificeChosen();
      }
    });
  }
}
