import Phaser from 'phaser';
import { GAME_W, GAME_H, GROUND_Y, COLORS, DEPTH, ART_SCALE } from '../config.js';
import { STORY } from '../data/story.js';
import { GameState } from '../GameState.js';
import { audio } from '../ui/audioInstance.js';

/**
 * EndingScene
 * Tunas yang tersisa mengorbankan diri: menjadi biji, ditanam,
 * tumbuh jadi pohon besar, dan dunia berubah hijau.
 */
export default class EndingScene extends Phaser.Scene {
  constructor() {
    super('Ending');
  }

  create() {
    this.phase = 'seed';
    // Ending memakai musik ceria — dunia sudah pulih, jadi nada semangat
    // terasa sebagai ganjaran setelah seluruh perjalanan.
    audio.playBgm('bgm_level');

    this.cameras.main.setBackgroundColor(COLORS.skyTop);

    // ---- Latar: langit layu ----
    this.skyLayers = [];
    if (this.textures.exists('langit3')) {
      const probe = this.add.image(0, 0, 'langit3').setOrigin(0, 0).setScale(ART_SCALE * 4, ART_SCALE * 2.2);
      const sw = probe.displayWidth;
      probe.destroy();
      // Ulangi tepat selebar gambar (bukan angka tetap) supaya tidak ada seam.
      for (let x = 0; x < GAME_W + sw; x += sw) {
        this.skyLayers.push(
          this.add.image(x, 0, 'langit3').setOrigin(0, 0).setScale(ART_SCALE * 4, ART_SCALE * 2.2)
        );
      }
    }

    // ---- Tanah ----
    const ground = [];
    if (this.textures.exists('ground_strip')) {
      const src = this.textures.get('ground_strip').getSourceImage();
      const tw = src.width * ART_SCALE;
      for (let x = 0; x < GAME_W + tw; x += tw) {
        ground.push(
          this.add.image(x, GROUND_Y, 'ground_strip').setOrigin(0, 0).setScale(ART_SCALE)
        );
      }
    }
    this.groundLayers = ground;

    // ---- Pohon-pohon layu di latar ----
    this.deadTrees = [];
    const spots = [90, 210, 780, 890];
    spots.forEach((x, i) => {
      const key = this.textures.exists('pohonBesar3_healed_c')
        ? 'pohonBesar3_healed_c'
        : this.textures.exists('c_pohonBesar3')
          ? 'c_pohonBesar3'
          : null;
      if (!key) return;
      // Dimulai dari versi layu (kalau ada), nanti diganti versi hijau.
      const deadKey = this.textures.exists('c_pohonBesar3') ? 'c_pohonBesar3' : key;
      const t = this.add
        .image(x, GROUND_Y, deadKey)
        .setOrigin(0.5, 1)
        .setAlpha(0.8)
        .setScale(1 - i * 0.06)
        // Pohon latar harus di belakang karakter, bukan hanya "kebetulan dibuat
        // lebih dulu". Tanpa depth eksplisit urutannya rapuh.
        .setDepth(DEPTH.player - 5);
      this.deadTrees.push(t);
    });

    // ---- Araksa berdiri di samping titik tanam ----
    const cx = GAME_W / 2;
    const kind = GameState.chosen || 'A';
    const texKey = `tex_tunas${kind}`;

    // Araksa: pakai spritesheet kalau ada, kalau tidak kotak.
    // Depth dinaikkan ke DEPTH.player supaya pohon yang tumbuh belakangan
    // TIDAK PERNAH menutupi karakter utama (lihat growTree/stepAside).
    const araksaOk = this.textures.exists('araksa');
    this.araksa = araksaOk
      ? this.add.sprite(cx - 78, GROUND_Y, 'araksa', 0).setOrigin(0.5, 1).setScale(1.7)
      : this.add.rectangle(cx - 78, GROUND_Y - 35, 30, 50, COLORS.araksaCloth);
    this.araksa.setDepth(DEPTH.player);

    // ---- Tunas terakhir berdiri di tengah ----
    this.tunas = this.textures.exists(texKey)
      ? this.add.image(cx, GROUND_Y, texKey).setOrigin(0.5, 1).setScale(2.2)
      : this.add.rectangle(cx, GROUND_Y - 40, 40, 60, kind === 'A' ? COLORS.tunasA : COLORS.tunasB);
    this.tunas.setDepth(DEPTH.player);

    this.tweens.add({
      targets: this.tunas,
      y: GROUND_Y - 6,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // ---- Teks ending ----
    // Panel gelap tipis supaya teks terbaca di atas langit terang.
    this.textBg = this.add
      .rectangle(GAME_W / 2, 128, GAME_W - 140, 92, 0x0d0904, 0.42)
      .setDepth(DEPTH.ui - 1)
      .setAlpha(0);

    this.textLine = this.add
      .text(GAME_W / 2, 128, STORY.ending, {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#f2e0c0',
        align: 'center',
        wordWrap: { width: GAME_W - 220 },
        lineSpacing: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.ui)
      .setAlpha(0);
    this.textLine.setShadow(0, 2, '#0d0904', 6, true, true);

    this.time.delayedCall(600, () => {
      this.tweens.add({ targets: [this.textLine, this.textBg], alpha: 1, duration: 900 });
    });

    // ---- Mulai urutan pengorbanan ----
    this.time.delayedCall(2400, () => this.sacrificeSequence());
  }

  /** Tunas berubah jadi biji, ditanam Araksa, lalu tumbuh. */
  sacrificeSequence() {
    const cx = GAME_W / 2;

    // 1) Tunas memudar & menyusut jadi biji.
    this.tweens.killTweensOf(this.tunas);
    this.tweens.add({
      targets: this.tunas,
      scale: 0.1,
      alpha: 0,
      y: GROUND_Y - 4,
      duration: 900,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.tunas.destroy();
        // Araksa melangkah mendekat untuk menanam.
        this.walkToPlant(cx);
      },
    });

    // Teks ending memudar saat biji muncul.
    this.tweens.add({ targets: [this.textLine, this.textBg], alpha: 0, duration: 700, delay: 400 });
  }

  /** Araksa berjalan sedikit ke tengah, lalu menanam biji. */
  walkToPlant(cx) {
    if (!this.araksa) {
      this.plantSeed(cx);
      return;
    }
    // Kalau sprite asli tersedia, mainkan animasi jalan sebentar.
    if (this.anims.exists('araksa_walk') && this.araksa.anims) {
      this.araksa.play('araksa_walk');
      this.araksa.setFlipX(false);
    }
    this.tweens.add({
      targets: this.araksa,
      x: cx - 26,
      duration: 620,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        if (this.anims.exists('araksa_idle') && this.araksa.anims) {
          this.araksa.play('araksa_idle');
        }
        // Berjongkok sebentar seolah menanam.
        this.tweens.add({
          targets: this.araksa,
          scaleY: this.araksa.scaleY * 0.88,
          duration: 200,
          yoyo: true,
          onComplete: () => this.plantSeed(cx),
        });
      },
    });
  }

  plantSeed(cx) {
    audio.play('grow');

    const seed = this.textures.exists('tex_seed')
      ? this.add.image(cx, GROUND_Y - 10, 'tex_seed').setScale(2)
      : this.add.circle(cx, GROUND_Y - 10, 10, COLORS.seed);

    seed.setAlpha(0);
    this.tweens.add({
      targets: seed,
      alpha: 1,
      y: GROUND_Y - 4,
      duration: 400,
      ease: 'Bounce.easeOut',
      onComplete: () => {
        // 2) Biji tenggelam ke tanah.
        this.tweens.add({
          targets: seed,
          y: GROUND_Y + 6,
          alpha: 0,
          duration: 500,
          delay: 300,
          onComplete: () => {
            seed.destroy();
            this.growTree(cx);
          },
        });
      },
    });
  }

  growTree(cx) {
    // 3) Pohon besar tumbuh dari titik tanam.
    const treeKey = this.textures.exists('c_pohonBesar3') ? 'c_pohonBesar3' : null;

    // Araksa melangkah menyingkir dulu supaya tidak berdiri di dalam batang.
    this.stepAside();

    if (treeKey) {
      const tree = this.add
        .image(cx, GROUND_Y, treeKey)
        .setOrigin(0.5, 1)
        .setScale(0.05)
        // Pohon tumbuh SETELAH Araksa dibuat. Tanpa depth eksplisit, Phaser
        // menggambar berdasarkan urutan pembuatan, jadi pohon menutupi
        // karakter utama. Ditaruh di bawah DEPTH.player supaya Araksa selalu
        // terlihat, tapi tetap di atas tanah (depth 0).
        .setDepth(DEPTH.player - 3);

      this.tweens.add({
        targets: tree,
        scale: 1.9,
        duration: 1800,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.healWorld(tree);
        },
      });
    } else {
      // Fallback tanpa aset: pohon dari bentuk sederhana.
      // Depth sama seperti cabang beraset, supaya Araksa tetap terlihat.
      const trunk = this.add
        .rectangle(cx, GROUND_Y, 20, 10, 0x6b4a2f)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.player - 3);
      const crown = this.add
        .circle(cx, GROUND_Y - 60, 30, COLORS.healedLeaf)
        .setDepth(DEPTH.player - 3);
      crown.setScale(0);
      this.tweens.add({
        targets: trunk,
        height: 120,
        duration: 1200,
        ease: 'Quad.easeOut',
      });
      this.tweens.add({
        targets: crown,
        scale: 2.6,
        duration: 1600,
        delay: 400,
        ease: 'Back.easeOut',
        onComplete: () => this.healWorld(null),
      });
    }
  }

  /**
   * Araksa melangkah menyingkir dari titik tanam.
   *
   * Tanpa ini, Araksa (yang berjalan ke cx-26 untuk menanam) berdiri tepat di
   * dalam batang pohon yang tumbuh di cx. Lebar batang pada skala 1,9 adalah
   * 123 px, jadi separuhnya 62 px — Araksa di cx-26 masih masuk ke dalamnya.
   * Tajuknya bahkan selebar 222 px (cx-110 .. cx+112).
   *
   * Araksa dipindah ke cx-140: sisi kanannya (cx-140+27 = cx-113) masih di
   * luar tepi kiri tajuk (cx-110), jadi seluruh badan karakter terlihat.
   */
  stepAside() {
    if (!this.araksa) return;
    this.tweens.add({
      targets: this.araksa,
      x: GAME_W / 2 - 140,
      duration: 700,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        if (this.anims.exists('araksa_idle') && this.araksa.anims) {
          this.araksa.play('araksa_idle');
        }
      },
    });
  }

  /** 4) Dunia berubah hijau + partikel daun. */
  healWorld(tree) {
    this.cameras.main.flash(600, 200, 240, 200, false);

    // Ganti tekstur langit & tanah dengan versi hijau yang sudah disiapkan
    // di BootScene (recolor per piksel, bukan tint).
    this.skyLayers.forEach((s) => {
      if (this.textures.exists('langit3_healed')) {
        s.setTexture('langit3_healed');
      }
    });
    this.groundLayers.forEach((g) => {
      if (this.textures.exists('ground_strip_healed')) {
        g.setTexture('ground_strip_healed');
      }
    });

    // Pohon-pohon mati di latar ikut menghijau.
    this.deadTrees.forEach((t, i) => {
      this.time.delayedCall(i * 160, () => {
        if (this.textures.exists('pohonBesar3_healed_c')) {
          t.setTexture('pohonBesar3_healed_c');
        }
      });
    });

    // Pohon utama yang baru tumbuh juga ikut menghijau.
    if (tree) {
      this.time.delayedCall(300, () => {
        if (this.textures.exists('pohonBesar3_healed_c')) {
          tree.setTexture('pohonBesar3_healed_c');
          tree.setScale(1.9);
        }
        this.growCanopy(tree.x, tree.y - tree.displayHeight * 0.72);
      });
    }

    this.emitLeaves();

    // 5) Teks penutup + kredit.
    this.time.delayedCall(1600, () => this.showClosing());
  }

  /**
   * Kanopi daun untuk pohon ending.
   * Aset pohon yang tersedia adalah pohon MATI tanpa daun, jadi kanopi
   * ditambahkan secara prosedural supaya ending terasa "hidup kembali".
   */
  growCanopy(cx, cy) {
    const blobs = [
      { x: 0, y: 0, r: 74 },
      { x: -58, y: 16, r: 52 },
      { x: 58, y: 14, r: 54 },
      { x: -28, y: -42, r: 48 },
      { x: 34, y: -44, r: 46 },
      { x: 0, y: -72, r: 40 },
    ];
    const shades = [0x3f9e52, 0x4fb463, 0x63c274, 0x7ed189];

    blobs.forEach((b, i) => {
      const c = this.add
        .circle(cx + b.x, cy + b.y, b.r, shades[i % shades.length])
        // Sama seperti pohon: di bawah pemain, supaya Araksa tidak tertelan
        // tajuk saat berdiri di dekat pohon.
        .setDepth(DEPTH.player - 3)
        .setScale(0);
      this.tweens.add({
        targets: c,
        scale: 1,
        duration: 900,
        delay: 120 + i * 110,
        ease: 'Back.easeOut',
      });
    });
  }

  /** Partikel daun jatuh. */
  emitLeaves() {
    const hasLeaf = this.textures.exists('tex_leaf');
    const emitter = this.add.particles(0, -20, hasLeaf ? 'tex_leaf' : 'tex_dust', {
      x: { min: 0, max: GAME_W },
      y: -20,
      lifespan: 6000,
      speedY: { min: 40, max: 110 },
      speedX: { min: -40, max: 40 },
      scale: { min: 0.6, max: 1.8 },
      alpha: { start: 0.9, end: 0 },
      rotate: { min: 0, max: 360 },
      frequency: 90,
      quantity: 1,
      tint: [0x6fc46f, 0x9fd8b8, 0x3f9e52, 0xb8f08a],
    });
    emitter.setDepth(DEPTH.particle);
    this.leafEmitter = emitter;
  }

  showClosing() {
    const kind = GameState.chosen || 'A';
    const extra = kind === 'A' ? STORY.endingA : STORY.endingB;

    const lines = [...extra, '', STORY.closing];

    // Ditempatkan di ATAS pohon, bukan di tengah layar: tajuk pohon menempati
    // y 259-439, sementara teks di GAME_H/2-30 membentang y 180-300 sehingga
    // baris terakhirnya tertimpa daun. y = 168 menaruh seluruh teks di atas
    // tajuk, dengan jarak aman ~10 px.
    const txt = this.add
      .text(GAME_W / 2, 168, lines.join('\n'), {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#ffffff',
        align: 'center',
        lineSpacing: 10,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay)
      .setAlpha(0);
    txt.setShadow(0, 3, '#14301a', 8, true, true);
    this.tweens.add({ targets: txt, alpha: 1, duration: 1200 });

    this.time.delayedCall(3200, () => this.showEndButtons());
  }

  showEndButtons() {
    const y = GAME_H - 78;

    const btn = this.add
      .text(GAME_W / 2, y, 'MAIN LAGI', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#14301a',
        backgroundColor: '#f2c14e',
        padding: { x: 22, y: 10 },
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay)
      .setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setScale(1.06));
    btn.on('pointerout', () => btn.setScale(1));
    btn.on('pointerdown', () => {
      audio.play('click');
      GameState.reset();
      this.scene.start('Menu');
    });

    // Kredit kecil di bawah.
    this.add
      .text(
        GAME_W / 2,
        GAME_H - 26,
        'The Last Seed — Gamitech Game Jam 2026  •  aset latar oleh kontributor pihak ketiga (lihat CREDITS.md)',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#14301a',
        }
      )
      .setOrigin(0.5)
      .setAlpha(0.75)
      .setDepth(DEPTH.overlay);

    this.input.keyboard.once('keydown-ENTER', () => {
      GameState.reset();
      this.scene.start('Menu');
    });
  }
}
