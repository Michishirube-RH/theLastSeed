import Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, DEPTH } from '../config.js';
import { audio } from '../ui/audioInstance.js';

/**
 * BridgeBuildScene — popup "kanvas" tempat pemain MENYUSUN jembatan.
 *
 * Alur (sesuai permintaan):
 *   1. Setelah tunas dikorbankan, muncul popup kanvas di tengah layar.
 *   2. Pemain men-DRAG papan kayu dari tumpukan di bawah ke celah kosong
 *      di kanvas (snap kalau dilepas dekat celah).
 *   3. Kalau semua celah terisi, kanvas "dikunci", popup menutup, lalu
 *      jembatan muncul di level (lihat LevelScene.onBridgeAssembled).
 *
 * Kenapa popup terpisah, bukan animasi otomatis: pemain harus terlibat
 * menyusun jembatan yang dibuat dari tunas yang ia korbankan — momen ini
 * adalah inti tema "kalah untuk menang", bukan sekadar transisi.
 *
 * Kontrol:
 *   - Drag & drop papan (mouse / sentuh)
 *   - SPACE : pasang satu papan berikutnya (alternatif tanpa mouse)
 */
export default class BridgeBuildScene extends Phaser.Scene {
  constructor() {
    super('BridgeBuild');
  }

  init(data) {
    this.kind = data.kind || 'A';
    this.slotCount = 6;
    this.filled = 0;
    this.done = false;
    this.planks = [];
    this.slots = [];
  }

  create() {
    // Musik gameplay yang sama dengan level di belakangnya — idempoten, jadi
    // tidak diulang dari awal saat popup ini dibuka.
    audio.playBgm('bgm_level');

    const accent = this.kind === 'A' ? COLORS.tunasA : COLORS.tunasB;
    const accentHex = `#${accent.toString(16).padStart(6, '0')}`;

    // --- Latar gelap supaya fokus ke popup ---
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x0d0904, 0.86).setOrigin(0, 0).setDepth(DEPTH.overlay);

    // --- Bingkai popup (ini "kanvas"-nya) ---
    const px = 250;
    const py = 64;
    const pw = GAME_W - px * 2;
    const ph = 392;

    this.add
      .rectangle(px, py, pw, ph, 0x1b1208, 0.97)
      .setOrigin(0, 0)
      .setStrokeStyle(3, COLORS.uiAccent, 0.7)
      .setDepth(DEPTH.overlay + 1);

    // Judul.
    this.add
      .text(GAME_W / 2, py + 26, 'SUSUN JEMBATAN', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#f2c14e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 2);

    this.add
      .text(GAME_W / 2, py + 54, `Dari tunas ${this.kind} yang kau korbankan`, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#eec39a',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 2)
      .setAlpha(0.85);

    // --- Papan kanvas tempat papan disusun ---
    const cvX = px + 34;
    const cvY = py + 82;
    const cvW = pw - 68;
    const cvH = 118;

    this.add
      .rectangle(cvX, cvY, cvW, cvH, 0x2a1d10, 1)
      .setOrigin(0, 0)
      .setStrokeStyle(2, 0x8f563b, 0.9)
      .setDepth(DEPTH.overlay + 2);
    // Sudut kanvas (kesan papan gambar).
    this.add
      .rectangle(cvX, cvY, cvW, cvH, 0x000000, 0)
      .setOrigin(0, 0)
      .setDepth(DEPTH.overlay + 2);

    this.add
      .text(cvX + 8, cvY + 6, 'KANVAS', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#8f563b',
      })
      .setDepth(DEPTH.overlay + 3);

    // --- Celah (slot) di kanvas ---
    const slotW = 58;
    const slotH = 26;
    const gap = 8;
    const totalW = this.slotCount * slotW + (this.slotCount - 1) * gap;
    const startX = GAME_W / 2 - totalW / 2 + slotW / 2;
    const slotY = cvY + cvH / 2;

    for (let i = 0; i < this.slotCount; i++) {
      const sx = startX + i * (slotW + gap);
      const g = this.add.graphics().setDepth(DEPTH.overlay + 3);
      this.drawDashedRect(g, sx - slotW / 2, slotY - slotH / 2, slotW, slotH, 0x8f563b);
      this.slots.push({ x: sx, y: slotY, w: slotW, h: slotH, gfx: g, filled: false });
    }

    // --- Tumpukan kayu di bawah kanvas ---
    const trayY = py + 226;
    this.add
      .text(px + 34, trayY - 24, 'KAYU', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#eec39a',
      })
      .setDepth(DEPTH.overlay + 2)
      .setAlpha(0.8);

    const trayW = pw - 68;
    this.add
      .rectangle(px + 34, trayY - 6, trayW, 76, 0x241708, 1)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x5a3418, 1)
      .setDepth(DEPTH.overlay + 2);

    // Papan yang bisa di-drag. Disusun bertumpuk sedikit supaya terlihat
    // seperti tumpukan bahan, bukan deretan tombol.
    const plankW = 58;
    const plankH = 24;
    for (let i = 0; i < this.slotCount; i++) {
      const hx = px + 76 + i * 62;
      const hy = trayY + 16 + (i % 2) * 6;
      const plank = this.add
        .image(hx, hy, 'plat_wood_2')
        .setDisplaySize(plankW, plankH)
        .setDepth(DEPTH.overlay + 4)
        .setInteractive({ useHandCursor: true, draggable: true });

      plank.setData('home', { x: hx, y: hy });
      plank.setData('used', false);
      this.input.setDraggable(plank);
      this.planks.push(plank);
    }

    // --- Progres & petunjuk ---
    this.progressText = this.add
      .text(GAME_W / 2, py + ph - 44, `0 / ${this.slotCount} papan terpasang`, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#f2e0c0',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 2);

    this.add
      .text(GAME_W / 2, py + ph - 22, 'Tarik papan ke celah  •  SPACE = pasang cepat', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#eec39a',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 2)
      .setAlpha(0.7);

    // Garis aksen warna tunas di dasar kanvas (penanda siapa jembatannya).
    this.add
      .rectangle(cvX, cvY + cvH - 3, cvW, 3, accent, 0.9)
      .setOrigin(0, 0)
      .setDepth(DEPTH.overlay + 3);

    this.accentHex = accentHex;
    this.cv = { x: cvX, y: cvY, w: cvW, h: cvH };

    // --- Input drag & drop ---
    this.input.on('dragstart', (pointer, obj) => {
      if (obj.getData('used')) return;
      obj.setDepth(DEPTH.overlay + 8);
      obj.setScale(obj.scaleX * 1.06, obj.scaleY * 1.06);
      this.input.setDefaultCursor('grabbing');
    });

    this.input.on('drag', (pointer, obj, dragX, dragY) => {
      if (obj.getData('used')) return;
      obj.x = dragX;
      obj.y = dragY;
    });

    this.input.on('dragend', (pointer, obj) => {
      if (obj.getData('used')) return;
      obj.setDepth(DEPTH.overlay + 4);
      obj.setDisplaySize(58, 24);
      this.input.setDefaultCursor('default');

      const slot = this.findNearestSlot(obj.x, obj.y);
      if (slot) this.placePlank(obj, slot);
      else this.returnHome(obj);
    });

    this.input.keyboard.on('keydown-SPACE', () => this.autoPlaceOne());

    this.cameras.main.fadeIn(180, 13, 9, 4);
  }

  /** Gambar kotak garis putus-putus (Phaser tidak punya dash bawaan). */
  drawDashedRect(g, x, y, w, h, color) {
    g.lineStyle(2, color, 0.9);
    const dash = 6;
    const gap = 5;
    // horizontal atas & bawah
    for (let px = x; px < x + w; px += dash + gap) {
      const end = Math.min(px + dash, x + w);
      g.lineBetween(px, y, end, y);
      g.lineBetween(px, y + h, end, y + h);
    }
    // vertikal kiri & kanan
    for (let py = y; py < y + h; py += dash + gap) {
      const end = Math.min(py + dash, y + h);
      g.lineBetween(x, py, x, end);
      g.lineBetween(x + w, py, x + w, end);
    }
  }

  /** Cari celah kosong terdekat dalam radius tangkapan. */
  findNearestSlot(x, y) {
    let best = null;
    let bestD = 52; // radius tangkap (px)
    for (const s of this.slots) {
      if (s.filled) continue;
      const d = Phaser.Math.Distance.Between(x, y, s.x, s.y);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  /** Papan masuk celah: snap, tandai terisi, cek selesai. */
  placePlank(plank, slot) {
    slot.filled = true;
    plank.setData('used', true);
    plank.disableInteractive();
    plank.setDepth(DEPTH.overlay + 5);
    plank.setDisplaySize(slot.w, slot.h);

    this.tweens.add({
      targets: plank,
      x: slot.x,
      y: slot.y,
      duration: 120,
      ease: 'Quad.easeOut',
    });

    slot.gfx.clear();
    this.drawDashedRect(slot.gfx, slot.x - slot.w / 2, slot.y - slot.h / 2, slot.w, slot.h, COLORS.tunasA);

    audio.play('land', { rate: 1.5, volume: 0.3, gap: 0.04 });
    this.filled++;
    this.progressText.setText(`${this.filled} / ${this.slotCount} papan terpasang`);

    // Kilap singkat di papan yang baru terpasang.
    const flash = this.add
      .rectangle(slot.x, slot.y, slot.w, slot.h, 0xffffff, 0.5)
      .setDepth(DEPTH.overlay + 6);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 240,
      onComplete: () => flash.destroy(),
    });

    if (this.filled >= this.slotCount) this.time.delayedCall(360, () => this.finish());
  }

  /** Papan dilepas di luar celah: kembali ke tumpukan. */
  returnHome(plank) {
    const home = plank.getData('home');
    this.tweens.add({
      targets: plank,
      x: home.x,
      y: home.y,
      duration: 180,
      ease: 'Quad.easeOut',
    });
  }

  /** Pasang satu papan berikutnya secara otomatis (SPACE). */
  autoPlaceOne() {
    if (this.done) return;
    const slot = this.slots.find((s) => !s.filled);
    const plank = this.planks.find((p) => !p.getData('used'));
    if (!slot || !plank) return;
    this.placePlank(plank, slot);
  }

  /**
   * Isi semua celah sekaligus — dipakai skrip uji otomatis
   * (verify.mjs / botplay) supaya tidak perlu meniru drag mouse.
   */
  completeAll() {
    while (this.filled < this.slotCount) {
      const slot = this.slots.find((s) => !s.filled);
      const plank = this.planks.find((p) => !p.getData('used'));
      if (!slot || !plank) break;
      this.placePlank(plank, slot);
    }
  }

  /** Kanvas selesai: kunci, tutup popup, bangun jembatan di level. */
  finish() {
    if (this.done) return;
    this.done = true;

    this.progressText.setText('JEMBATAN SIAP');

    // Bingkai kanvas berkilat sebagai konfirmasi.
    const frame = this.add
      .rectangle(this.cv.x, this.cv.y, this.cv.w, this.cv.h, 0xffffff, 0.35)
      .setOrigin(0, 0)
      .setDepth(DEPTH.overlay + 7);
    this.tweens.add({
      targets: frame,
      alpha: 0,
      duration: 420,
      onComplete: () => frame.destroy(),
    });

    audio.play('grow');

    this.time.delayedCall(560, () => {
      const level = this.scene.get('Level');
      this.scene.stop();
      if (level) {
        if (level.scene.isPaused()) level.scene.resume();
        if (level.onBridgeAssembled) level.onBridgeAssembled(this.kind);
      }
    });
  }
}
