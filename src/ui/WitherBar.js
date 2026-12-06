import Phaser from 'phaser';
import { GAME_W, DEPTH, COLORS } from '../config.js';

/**
 * WitherBar — bar timer layu di kiri atas.
 * Menipis = makin merah & berkedip. Hanya tampil kalau level memakai timer.
 */
export default class WitherBar {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;

    const x = 22;
    const y = 22;
    const w = 190;
    const h = 14;

    this.container = scene.add.container(x, y).setDepth(DEPTH.ui).setScrollFactor(0);

    this.bg = scene.add
      .rectangle(0, 0, w, h, 0x1b1208, 0.72)
      .setOrigin(0, 0.5)
      .setStrokeStyle(2, 0x8f563b);
    this.fill = scene.add.rectangle(2, 0, w - 4, h - 4, COLORS.tunasA).setOrigin(0, 0.5);
    this.label = scene.add
      .text(0, -16, 'DAYA TUNAS', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#eec39a',
      })
      .setOrigin(0, 0.5);

    this.container.add([this.bg, this.fill, this.label]);
    this.width = w - 4;
  }

  setVisible(v) {
    this.container.setVisible(v);
    return this;
  }

  update() {
    if (!this.player || !this.player.active) return;
    const r = this.player.witherRatio;
    this.fill.width = Math.max(0, this.width * r);

    // Warna: hijau -> kuning -> merah
    let color;
    if (r > 0.5) {
      color = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(0xf2c14e),
        Phaser.Display.Color.ValueToColor(COLORS.tunasA),
        100,
        ((r - 0.5) / 0.5) * 100
      );
    } else {
      color = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(0xd64545),
        Phaser.Display.Color.ValueToColor(0xf2c14e),
        100,
        (r / 0.5) * 100
      );
    }
    this.fill.setFillStyle(Phaser.Display.Color.GetColor(color.r, color.g, color.b));

    // Berkedip saat kritis.
    if (r < 0.22) {
      const t = this.scene.time.now;
      this.container.setAlpha(Math.sin(t / 90) > 0 ? 1 : 0.45);
    } else {
      this.container.setAlpha(1);
    }
  }

  destroy() {
    this.container.destroy();
  }
}
