import Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, DEPTH, ART_SCALE } from '../config.js';
import { STORY } from '../data/story.js';
import { GameState } from '../GameState.js';
import { audio } from '../ui/audioInstance.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    // PENTING: instance scene Phaser dipakai ulang, bukan dibuat baru.
    // Tanpa reset di sini, `starting` masih true dari permainan sebelumnya
    // sehingga tombol MULAI / ENTER / SPASI mati total setelah pemain kembali
    // ke menu (mis. lewat "MAIN LAGI" di layar ending) — satu-satunya jalan
    // keluar adalah refresh halaman.
    this.starting = false;
    this.creditsBox = null;

    // Musik menu (ambient). Kalau buffer belum siap karena pemain belum
    // menyentuh apa pun, playBgm() menyimpannya dan memulainya otomatis
    // setelah decode selesai — jadi menu tidak hening selamanya.
    audio.playBgm('bgm_calm');

    this.cameras.main.setBackgroundColor(COLORS.skyTop);

    // Latar: langit stage 1, diskalakan SERAGAM (x dan y sama) lalu diulang
    // horizontal. Versi lama memakai skala (8, 4.4) sehingga gambar 128x128
    // melar 1.82x ke samping — awan terlihat gepeng memanjang.
    if (this.textures.exists('langit1')) {
      const src = this.textures.get('langit1').getSourceImage();
      const s = GAME_H / src.height; // 540/128 -> menutup tinggi layar penuh
      const tw = src.width * s;
      for (let x = 0; x < GAME_W + tw; x += tw) {
        this.add.image(x, 0, 'langit1').setOrigin(0, 0).setScale(s);
      }
    }

    // Siluet pohon & rumah di bawah.
    const baseY = GAME_H - 40;
    const decor = [
      { tex: 'c_pohon2', x: 110 },
      { tex: 'c_rumah', x: 300 },
      { tex: 'c_pohon1', x: 470 },
      { tex: 'c_pohon3', x: 600 },
      { tex: 'c_pohonBesar3', x: 820 },
    ];
    for (const d of decor) {
      if (!this.textures.exists(d.tex)) continue;
      this.add.image(d.x, baseY, d.tex).setOrigin(0.5, 1).setTint(0x6b5040).setAlpha(0.85);
    }

    // Tanah bawah.
    if (this.textures.exists('ground_strip')) {
      const src = this.textures.get('ground_strip').getSourceImage();
      const tw = src.width * ART_SCALE;
      for (let x = 0; x < GAME_W + tw; x += tw) {
        this.add.image(x, baseY, 'ground_strip').setOrigin(0, 0).setScale(ART_SCALE).setTint(0x7a5a44);
      }
    }

    // --- Judul ---
    const title = this.add
      .text(GAME_W / 2, 150, STORY.title, {
        fontFamily: 'monospace',
        fontSize: '88px',
        color: '#f2c14e',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setShadow(0, 6, '#2b1a08', 0, true, true);
    title.setAlpha(0);
    title.setY(170);
    this.tweens.add({ targets: title, alpha: 1, y: 150, duration: 700, ease: 'Quad.easeOut' });

    // Subtitle: dulu hanya teks #eec39a di atas langit terang — kontrasnya
    // 1.2:1, praktis tidak terbaca. Sekarang diberi pita gelap tipis + garis
    // emas supaya terbaca tanpa menyaingi judul.
    const sub = this.add
      .text(GAME_W / 2, 216, STORY.subtitle, {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#fff0d6',
        letterSpacing: 4,
      })
      .setOrigin(0.5)
      .setDepth(6);
    this.add
      .rectangle(GAME_W / 2, 216, sub.width + 40, sub.height + 14, 0x3b2415, 0.55)
      .setOrigin(0.5)
      .setDepth(5)
      .setStrokeStyle(1, 0xf2c14e, 0.35);

    // --- Tombol ---
    this.makeButton(GAME_W / 2, 320, 'MULAI', () => this.startGame());
    this.makeButton(GAME_W / 2, 386, 'KREDIT', () => this.showCredits());

    // Petunjuk kontrol: dulu 12px alpha 0.6 dan tidak menyebut tombol R
    // (ulang level) yang sebenarnya aktif di dalam game.
    this.add
      .text(GAME_W / 2, GAME_H - 28, 'A D / Panah = jalan  •  Spasi = lompat  •  R = ulang  •  F = layar penuh  •  M = suara', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ffeedd',
        backgroundColor: '#2b1a0899',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(6);

    // Tunas kecil menghias judul.
    if (this.textures.exists('tex_tunasA')) {
      const a = this.add.image(GAME_W / 2 - 250, 320, 'tex_tunasA').setScale(1.6);
      const b = this.add.image(GAME_W / 2 + 250, 320, 'tex_tunasB').setScale(1.6);
      this.tweens.add({
        targets: [a, b],
        y: '+=8',
        duration: 1400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    this.input.keyboard.on('keydown-ENTER', () => this.startGame());
    this.input.keyboard.on('keydown-SPACE', () => this.startGame());

    this.cameras.main.fadeIn(300, 26, 18, 8);
  }

  makeButton(x, y, label, onClick) {
    const w = 240;
    const h = 46;
    const c = this.add.container(x, y);

    const bg = this.add
      .rectangle(0, 0, w, h, 0x1b1208, 0.85)
      .setStrokeStyle(2, COLORS.uiAccent, 0.8);
    const t = this.add
      .text(0, 0, label, {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#f2e0c0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    c.add([bg, t]);
    c.setSize(w, h);

    // PENTING: Phaser menormalkan titik pointer dengan displayOrigin container
    // (w/2, h/2) SEBELUM menguji hitArea. Jadi rect-nya harus mulai dari (0,0),
    // bukan (-w/2, -h/2). Kalau pakai (-w/2, -h/2), area klik ikut bergeser
    // separuh tombol ke kiri-atas sehingga hover baru terasa saat kursor sudah
    // masuk ke separuh kiri tombol (terlihat seperti delay).
    c.setInteractive(new Phaser.Geom.Rectangle(0, 0, w, h), Phaser.Geom.Rectangle.Contains);

    c.on('pointerover', () => {
      bg.setFillStyle(COLORS.uiAccent, 0.22);
      t.setColor('#ffffff');
      this.input.setDefaultCursor('pointer');
    });
    c.on('pointerout', () => {
      bg.setFillStyle(0x1b1208, 0.85);
      t.setColor('#f2e0c0');
      this.input.setDefaultCursor('default');
    });
    c.on('pointerdown', () => {
      audio.unlock();
      audio.play('click');
      onClick();
    });

    return c;
  }

  showCredits() {
    if (this.creditsBox) return;
    const box = this.add.container(GAME_W / 2, GAME_H / 2).setDepth(DEPTH.overlay);
    const bg = this.add
      .rectangle(0, 0, GAME_W - 160, 400, 0x0d0904, 0.95)
      .setStrokeStyle(2, COLORS.uiAccent, 0.7);
    const txt = this.add
      .text(
        0,
        0,
        [
          'KREDIT',
          '',
          'Game & kode: dibuat untuk Gamitech Game Jam 2026',
          'Cerita & desain: tim Tunas',
          '',
          'Tile level: Kenney "Pixel Platformer: Farm Expansion"',
          '  www.kenney.nl  —  lisensi CC0 (public domain)',
          '',
          'Karakter Araksa & Kakek: aset tim Tunas',
          'Latar: aset tim Tunas',
          'Potret Araksa: placeholder, digambar lewat kode',
          'Musik: Tallbeard Studios / Abstraction — CC0 1.0',
          'Efek suara: sumber belum terdokumentasi (TODO)',
          '',
          'Tidak ada aset hasil generative AI.',
          'Detail lengkap: CREDITS.md',
          '',
          '[ klik atau tekan tombol apa saja untuk menutup ]',
        ].join('\n'),
        {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#f2e0c0',
          align: 'center',
          lineSpacing: 6,
        }
      )
      .setOrigin(0.5);
    box.add([bg, txt]);
    box.setAlpha(0);
    this.tweens.add({ targets: box, alpha: 1, duration: 200 });
    this.creditsBox = box;

    // Tutup kredit. Listener keyboard dilepas manual supaya tidak menumpuk
    // tiap kali layar kredit dibuka.
    const close = () => {
      this.input.keyboard.off('keydown', onKey);
      if (!this.creditsBox) return;
      this.creditsBox.destroy();
      this.creditsBox = null;
    };
    const onKey = () => close();
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerdown', close);
    this.input.keyboard.on('keydown', onKey);
  }

  startGame() {
    if (this.starting) return;
    // Selama layar KREDIT terbuka, tombol MULAI / ENTER / SPASI tidak boleh
    // menembus: dulu menekan Spasi untuk menutup kredit justru langsung
    // melempar pemain ke adegan cerita.
    if (this.creditsBox) return;
    this.starting = true;
    audio.unlock();
    GameState.reset();
    this.cameras.main.fadeOut(300, 26, 18, 8);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('Story', { lines: STORY.intro, next: { type: 'level', levelName: '1-1' } });
    });
  }
}
