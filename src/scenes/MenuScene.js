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

    // --- Judul ("The Last Seed" gaya boba tale, warna tetap) ---
    const title = this.createTitleLogo(GAME_W / 2, 162);
    title.setAlpha(0);
    title.setY(182);
    this.tweens.add({ targets: title, alpha: 1, y: 162, duration: 700, ease: 'Quad.easeOut' });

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

  /**
   * Membuat logo judul dua baris bergaya rounded sticker ("boba tale")
   * dengan palet warna game saat ini (#f2c14e fill, #2b1a08 shadow, outline putih).
   *
   * Dirender dengan supersampling 4x lalu di-downsample ke 1x (rotasi sudah
   * dibakar di kanvas) dan FilterMode.LINEAR supaya tetap anti-aliased halus
   * walau config game memakai `pixelArt: true`.
   */
  createTitleLogo(x, y) {
    const texKey = 'menu_title_logo';
    if (!this.textures.exists(texKey)) {
      const w = 620;
      const h = 230;
      const ss = 4;

      // Gambar di kanvas sementara resolusi 4x, lalu downsample halus ke 1x.
      const hi = document.createElement('canvas');
      hi.width = w * ss;
      hi.height = h * ss;
      const hctx = hi.getContext('2d');
      hctx.scale(ss, ss);
      hctx.translate(w / 2, h / 2);
      hctx.rotate((-2.5 * Math.PI) / 180);

      const fontStack =
        "'Arial Rounded MT Bold', 'Nunito', 'Fredoka', ui-rounded, 'Trebuchet MS', sans-serif";
      const lines = [
        { text: 'The Last', size: 62, y: -44 },
        { text: 'Seed', size: 82, y: 34 },
      ];

      hctx.textAlign = 'center';
      hctx.textBaseline = 'middle';
      hctx.lineJoin = 'round';
      hctx.lineCap = 'round';
      const outlineW = 20;

      // 1) Bayangan jatuh gelap (#2b1a08) di belakang seluruh stiker.
      for (const line of lines) {
        hctx.font = `${line.size}px ${fontStack}`;
        hctx.strokeStyle = '#2b1a08';
        hctx.lineWidth = outlineW;
        hctx.strokeText(line.text, 0, line.y + 6);
        hctx.fillStyle = '#2b1a08';
        hctx.fillText(line.text, 0, line.y + 6);
      }

      // 2) Outline putih tebal di kedua baris agar menyatu rapi seperti stiker.
      for (const line of lines) {
        hctx.font = `${line.size}px ${fontStack}`;
        hctx.strokeStyle = '#ffffff';
        hctx.lineWidth = outlineW;
        hctx.strokeText(line.text, 0, line.y);
      }

      // 3) Isi emas (#f2c14e) sesuai warna judul saat ini, ditambah stroke tipis
      //    membulat agar huruf tampak lebih penuh/bubbly seperti referensi.
      for (const line of lines) {
        hctx.font = `${line.size}px ${fontStack}`;
        hctx.strokeStyle = '#f2c14e';
        hctx.lineWidth = 3;
        hctx.strokeText(line.text, 0, line.y);
        hctx.fillStyle = '#f2c14e';
        hctx.fillText(line.text, 0, line.y);
      }

      const canvasTex = this.textures.createCanvas(texKey, w, h);
      const ctx = canvasTex.getContext();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(hi, 0, 0, w, h);
      canvasTex.refresh();
      canvasTex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }

    return this.add.image(x, y, texKey);
  }

  makeButton(x, y, label, onClick) {
    const w = 240;
    const h = 48;
    const r = 9;
    const lipH = 7;
    const c = this.add.container(x, y);

    const bg = this.add.graphics();
    const drawBg = ({ face, lip, border, pressed }) => {
      bg.clear();
      const offsetY = pressed ? 2 : 0;
      // Lapisan dasar bevel bawah (memberi efek 3D seperti referensi tombol).
      bg.fillStyle(lip, 1);
      bg.fillRoundedRect(-w / 2, -h / 2 + offsetY, w, h - offsetY, r);

      // Permukaan utama tombol di atas bevel bawah.
      const faceH = h - (pressed ? 3 : lipH) - offsetY;
      bg.fillStyle(face, 1);
      bg.fillRoundedRect(-w / 2, -h / 2 + offsetY, w, faceH, {
        tl: r,
        tr: r,
        bl: r - 2,
        br: r - 2,
      });

      // Garis tepi tebal (warna aksen emas saat ini).
      bg.lineStyle(3, border, 1);
      bg.strokeRoundedRect(-w / 2, -h / 2 + offsetY, w, h - offsetY, r);
    };

    const normalStyle = { face: 0x332211, lip: 0x120b04, border: COLORS.uiAccent, pressed: false };
    const hoverStyle = { face: 0x523819, lip: 0x261909, border: 0xffd970, pressed: false };
    const pressStyle = { face: 0x523819, lip: 0x261909, border: 0xffd970, pressed: true };

    drawBg(normalStyle);

    const t = this.add
      .text(0, -lipH / 2 + 1, label, {
        fontFamily: "'Arial Rounded MT Bold', ui-rounded, 'Trebuchet MS', sans-serif",
        fontSize: '20px',
        color: '#f2e0c0',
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

    let isHovered = false;
    c.on('pointerover', () => {
      isHovered = true;
      drawBg(hoverStyle);
      t.setColor('#ffffff');
      t.setY(-lipH / 2 + 1);
      this.input.setDefaultCursor('pointer');
    });
    c.on('pointerout', () => {
      isHovered = false;
      drawBg(normalStyle);
      t.setColor('#f2e0c0');
      t.setY(-lipH / 2 + 1);
      this.input.setDefaultCursor('default');
    });
    c.on('pointerdown', () => {
      drawBg(pressStyle);
      t.setY(-lipH / 2 + 3);
      audio.unlock();
      audio.play('click');
      onClick();
    });
    c.on('pointerup', () => {
      drawBg(isHovered ? hoverStyle : normalStyle);
      t.setY(-lipH / 2 + 1);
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
