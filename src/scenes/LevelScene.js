import Phaser from 'phaser';
import {
  GAME_W,
  GAME_H,
  GROUND_Y,
  ART_SCALE,
  COLORS,
  DEPTH,
  PHYSICS,
} from '../config.js';
import { LEVELS, levelIndexByName } from '../data/levels.js';
import { STORY, randomRespawnLine } from '../data/story.js';
import {
  TILE,
  TILES,
  TILESET_CLEAN_KEY,
  TILE_SCALE,
  COLS,
  ROWS,
  GROUND_ROW,
  pickTile,
  colToX,
  rowToY,
} from '../data/tileset.js';
import { GameState } from '../GameState.js';
import { NPC_SHEET, MUSH } from '../data/assets.js';
import Player from '../objects/Player.js';
import Hazard from '../objects/Hazard.js';
import Bridge from '../objects/Bridge.js';
import CrumblePlatform from '../objects/CrumblePlatform.js';
import Monster from '../objects/Monster.js';
import MovingPlatform from '../objects/MovingPlatform.js';
import Companion from '../objects/Companion.js';
import WitherBar from '../ui/WitherBar.js';
import { audio } from '../ui/audioInstance.js';

/**
 * Hiasan latar per stage — SELURUHNYA dari tilesheet Kenney (lihat
 * BootScene.makePropTextures untuk daftar teksturnya).
 *
 * Aturan penempatan:
 *   x  = posisi horizontal sebagai pecahan lebar layar (0..1), jadi tetap
 *        proporsional walau ukuran kanvas berubah.
 *   s  = skala gambar (1 = ukuran asli, 1 tile = 30 px).
 *   a  = alpha. Hiasan dibuat sedikit transparan supaya terbaca sebagai
 *        latar, bukan sesuatu yang bisa dipijak.
 *
 * Tidak ada satu pun entri di sini yang punya body fisika. Semua digambar di
 * DEPTH.decorBack, jadi selalu di belakang tanah, papan, pemain, dan monster.
 *
 * Tema mengikuti alur cerita:
 *   Stage 1 (desa & sawah)  — hidup: rumah kaca, jerami, labu, tanaman.
 *   Stage 2 (perjalanan)    — mulai gersang: peti, karung, rumput kering.
 *   Stage 3 (pembusukan)    — mati: pohon mati, ranting, tiang kayu.
 */
const STAGE_DECOR = {
  1: [
    { key: 'prop_greenhouse', x: 0.615, s: 0.9, a: 0.95 }, // rumah kaca desa
    { key: 'prop_hay', x: 0.175, s: 1, a: 0.95 },
    { key: 'prop_haydome', x: 0.315, s: 1, a: 0.95 },
    { key: 'prop_fence', x: 0.435, s: 1, a: 0.95 },
    { key: 'prop_trellis', x: 0.735, s: 1, a: 0.95 },
    { key: 'prop_pumpkin', x: 0.105, s: 1, a: 0.95 },
    { key: 'prop_lantern', x: 0.245, s: 1, a: 0.95 },
    { key: 'prop_sunflower', x: 0.385, s: 1, a: 0.95 },
    { key: 'prop_bush', x: 0.545, s: 1, a: 0.95 },
    { key: 'prop_plants', x: 0.805, s: 1, a: 0.95 },
    { key: 'prop_watercan', x: 0.475, s: 1, a: 0.95 },
    { key: 'prop_vine', x: 0.665, s: 1, a: 0.95 },
  ],
  2: [
    { key: 'prop_haydome', x: 0.155, s: 1, a: 0.9 },
    { key: 'prop_crate', x: 0.265, s: 1, a: 0.95 },
    { key: 'prop_sack', x: 0.345, s: 1, a: 0.95 },
    { key: 'prop_bucket', x: 0.425, s: 1, a: 0.95 },
    { key: 'prop_pot', x: 0.495, s: 1, a: 0.9 },
    { key: 'prop_drygrass', x: 0.575, s: 1, a: 0.95 },
    { key: 'prop_shovel', x: 0.645, s: 1, a: 0.9 },
    { key: 'prop_bush', x: 0.715, s: 1, a: 0.9 },
    { key: 'prop_crate', x: 0.795, s: 1, a: 0.95 },
    { key: 'prop_drygrass', x: 0.855, s: 1, a: 0.95 },
  ],
  3: [
    { key: 'prop_deadtree', x: 0.115, s: 1, a: 0.95 },
    { key: 'prop_branch', x: 0.275, s: 1, a: 0.95 },
    { key: 'prop_drygrass', x: 0.355, s: 1, a: 0.9 },
    { key: 'prop_crate', x: 0.435, s: 1, a: 0.9 },
    { key: 'prop_sack', x: 0.505, s: 1, a: 0.9 },
    { key: 'prop_branch', x: 0.575, s: 1, a: 0.95 },
    { key: 'prop_drygrass', x: 0.645, s: 1, a: 0.9 },
    { key: 'prop_pot', x: 0.705, s: 1, a: 0.85 },
    { key: 'prop_branch', x: 0.775, s: 1, a: 0.95 },
    { key: 'prop_deadtree', x: 0.855, s: 1, a: 0.95 },
  ],
};

/**
 * buildLevel(scene, levelIndex) — entry point publik untuk membangun satu layar.
 *
 * Ini adalah pintu masuk yang diminta deliverable: cukup beri scene dan
 * indeks/nama level, dan seluruh isi layar (tile, fisika, duri, platform
 * runtuh, platform bergerak) dibangun. `LevelScene` memakainya lewat
 * `this.buildLevel(L)` di dalam `create()`.
 *
 * @param {Phaser.Scene} scene  scene tempat level dibangun
 * @param {number|string} levelIndex  indeks 0..9 atau nama seperti '3-1'
 * @returns {object} data level yang dipakai
 */
export function buildLevel(scene, levelIndex = 0) {
  const i =
    typeof levelIndex === 'string'
      ? Math.max(0, levelIndexByName(levelIndex))
      : Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
  const L = LEVELS[i];
  scene.level = L;
  scene.levelIndex = i;
  scene.levelName = L.name;
  scene.buildLevel(L);
  return L;
}

/**
 * LevelScene — SATU scene generik untuk semua layar.
 * Membaca data dari data/levels.js. Jangan membuat satu scene per layar.
 */
export default class LevelScene extends Phaser.Scene {
  constructor() {
    super('Level');
  }

  init(data) {
    this.levelName = data.levelName || '1-1';
    this.levelIndex = Math.max(0, levelIndexByName(this.levelName));
    this.level = LEVELS[this.levelIndex];
    this.isRespawning = false;
    this.transitioning = false;
    this.attempts = 0;
    this.groundKillY = GROUND_Y + 90;
  }

  create() {
    const L = this.level;

    // Musik gameplay. Idempoten: saat scene di-restart antar level, track yang
    // sama tidak diulang dari awal sehingga musiknya terasa menyambung.
    audio.playBgm('bgm_level');

    this.cameras.main.setBackgroundColor(COLORS.skyTop);
    this.physics.world.setBounds(0, -400, GAME_W, GROUND_Y + 400);

    this.buildBackground(L);
    this.buildStageDecor(L);
    this.buildLevel(L);
    this.buildDecor(L);
    this.buildGoal(L);

    // --- Jembatan (kalau sudah dibangun) ---
    this.bridge = null;
    if (L.pit && GameState.bridgeBuilt) {
      this.spawnBridge(false);
    }

    // --- Pemain: ARAKSA ---
    this.player = new Player(this, colToX(L.spawn.c) + TILE / 2, rowToY(L.spawn.r), GameState.chosen);
    this.player.withering = L.wither !== false;
    this.player.refillWither();
    this.physics.add.collider(this.player, this.solids);
    this.physics.add.overlap(this.player, this.hazardGroup, () => {
      if (!this.transitioning) this.killPlayer('spike');
    });
    this.physics.add.overlap(this.player, this.goalZone, () => this.reachGoal());

    // --- Monster (Mushroom): hanya bisa dibunuh dengan diinjak dari atas ---
    this.buildMonsters(L);

    // Platform runtuh: pemain mendarat di atasnya -> mulai runtuh.
    if (this.crumbleGroup) {
      this.physics.add.collider(this.player, this.crumbleGroup, (pl, plat) => {
        if (plat.body.velocity.y >= 0) plat.trigger();
      });
    }

    // Platform bergerak: pemain ikut terbawa.
    if (this.moverGroup) {
      this.physics.add.collider(this.player, this.moverGroup);
    }

    // Kalau jembatan sudah ada, pemain juga berdiri di atasnya.
    if (this.bridge) this.physics.add.collider(this.player, this.bridge.zone);

    // --- Tunas pengikut (hanya yang masih dibawa) ---
    this.buildCompanions();

    // --- Nita (kalau level punya NPC) ---
    this.buildNpc(L);

    // --- UI ---
    this.buildHud(L);

    // --- Input ---
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      jumpW: Phaser.Input.Keyboard.KeyCodes.W,
      jumpUp: Phaser.Input.Keyboard.KeyCodes.UP,
      jumpSpace: Phaser.Input.Keyboard.KeyCodes.SPACE,
      restart: Phaser.Input.Keyboard.KeyCodes.R,
    });

    // Event dari Player.
    // PENTING: scene.restart() TIDAK menghapus listener (hanya destroy() yang
    // menghapus). Tanpa off() di sini, listener menumpuk tiap pindah level dan
    // satu kematian akan diproses berkali-kali.
    this.events.off('player-died');
    this.events.on('player-died', (reason) => this.handleDeath(reason));

    // --- Hint singkat di awal ---
    this.showHint(L);

    // --- Overlay debug (hanya kalau ?debug=1) ---
    this.buildDebugOverlay();

    // Fade masuk. Dijalankan SEBELUM handleEnterStory(), karena adegan cerita
    // mem-pause scene ini — kalau fade dimulai setelah pause, tween-nya tidak
    // pernah maju dan layar tertinggal hitam total.
    this.cameras.main.fadeIn(180, 26, 18, 8);

    // --- Cerita saat masuk level ---
    this.handleEnterStory(L);

    // Saat level di-resume setelah adegan cerita, mainkan fade-in lagi supaya
    // peralihannya tidak terasa "patah".
    //
    // PENTING: overlay cerita/Nita memutar bgm_calm (lihat scene-nya). Tanpa
    // mengembalikan bgm_level di sini, seluruh sisa level akan dimainkan dengan
    // musik ambient karena tidak ada yang memulihkannya.
    this.events.off('resume');
    this.events.on('resume', () => {
      this.cameras.main.fadeIn(180, 26, 18, 8);
      audio.playBgm('bgm_level');
      // Label nama NPC muncul lagi setelah overlay dialog ditutup.
      if (this.npcLabel) this.npcLabel.setVisible(true);
    });
  }

  // =====================================================================
  // LATAR
  // =====================================================================

  /** Langit + gunung parallax dari aset. */
  buildBackground(L) {
    // Level dengan `backdrop: 'farm'` memakai latar 100% tile Kenney.
    if (L.backdrop === 'farm') {
      this.buildFarmBackdrop();
      return;
    }

    const skyKey = L.stage === 3 ? 'langit3' : 'langit1';
    if (!this.textures.exists(skyKey)) return;

    // Langit: gambar diperbesar 4x, digambar 3 kali untuk menutup lebar.
    const sky = this.add
      .image(0, 0, skyKey)
      .setOrigin(0, 0)
      .setScale(ART_SCALE * 4, ART_SCALE * 2.2)
      .setDepth(DEPTH.sky)
      .setScrollFactor(0.06);

    // Kalau tekstur lebih kecil dari layar, ulangi.
    const drawW = sky.displayWidth;
    for (let x = drawW; x < GAME_W + drawW; x += drawW) {
      this.add
        .image(x, 0, skyKey)
        .setOrigin(0, 0)
        .setScale(ART_SCALE * 4, ART_SCALE * 2.2)
        .setDepth(DEPTH.sky)
        .setScrollFactor(0.06);
    }

    // Kabut tipis di bawah supaya transisi ke tanah tidak keras.
    this.add
      .rectangle(0, GROUND_Y - 110, GAME_W, 110, COLORS.mountainDark, 0.16)
      .setOrigin(0, 0)
      .setDepth(DEPTH.decorBack)
      .setScrollFactor(0.15);

    // Latar bawah tanah: tanpa ini, lubang jatuh terlihat seperti langit
    // (warna kamera), padahal seharusnya terbaca sebagai jurang gelap.
    this.add
      .rectangle(0, GROUND_Y, GAME_W, GAME_H - GROUND_Y, 0x2b1d12, 1)
      .setOrigin(0, 0)
      .setDepth(DEPTH.sky + 1);
  }

  /**
   * Latar kebun khusus level dengan `backdrop: 'farm'`.
   *
   * Langit PNG lama (langit1) sengaja tidak dipakai di sini: seluruh latar
   * disusun dari tile Kenney — prop sawah (rumah kaca, pohon mati, pagar,
   * tanaman layu) di atas langit polos. Semua murni visual: tidak ada body
   * fisika dan tidak mengubah jalur level.
   *
   * Catatan: bukit tanah berundak yang dulu digambar semi-transparan (alpha
   * 0.5) sudah DIHAPUS. Di layar ia terbaca sebagai "bayangan" blok di balik
   * papan, jadi sekarang latar hanya langit + prop yang solid.
   */
  buildFarmBackdrop() {
    this.cameras.main.setBackgroundColor(COLORS.sky);
    if (!this.textures.exists(TILESET_CLEAN_KEY)) return;

    const baseY = GROUND_Y;

    // Latar bawah tanah: sama seperti level lain, supaya jurang terbaca gelap
    // (bukan langit) dan duri di dasar jurang tetap terlihat.
    this.add
      .rectangle(0, GROUND_Y, GAME_W, GAME_H - GROUND_Y, 0x2b1d12, 1)
      .setOrigin(0, 0)
      .setDepth(DEPTH.sky + 1);

    // Prop sawah (tekstur utuh dari BootScene.makePropTextures).
    const prop = (key, x, alpha = 0.95) => {
      if (!this.textures.exists(key)) return;
      this.add.image(x, baseY, key).setOrigin(0.5, 1).setDepth(DEPTH.decorBack).setAlpha(alpha);
    };
    prop('prop_greenhouse', 690, 0.9); // rumah kaca (area desa Nita)
    prop('prop_deadtree', 60);
    prop('prop_deadtree', 900);
    prop('prop_fence', 480, 0.9);
    prop('prop_branch', 150, 0.9);
    prop('prop_branch', 840, 0.9);
  }

  // =====================================================================
  // LEVEL DARI GRID TILE
  // =====================================================================

  /**
   * buildLevel — membaca grid `tiles` dan membuat:
   *   - visual tile Kenney
   *   - body fisika (satu body per RUN horizontal, bukan per tile,
   *     supaya tidak ada "jahitan" yang membuat pemain tersandung)
   *   - duri, platform runtuh, platform bergerak
   */
  buildLevel(L) {
    this.solids = this.physics.add.staticGroup();
    this.hazardGroup = this.physics.add.staticGroup();
    this.crumbleGroup = this.physics.add.staticGroup();
    this.moverGroup = this.physics.add.staticGroup();
    this.movers = [];

    const hasSheet = this.textures.exists(TILESET_CLEAN_KEY);
    const grid = L.tiles;

    // ---------- 1. Gambar tile + kumpulkan baris solid ----------
    for (let r = 0; r < ROWS; r++) {
      let runStart = -1;
      let runChar = '';

      for (let c = 0; c <= COLS; c++) {
        const ch = c < COLS ? grid[r][c] : '.';
        const solidChar = ch === '#' || ch === '=' ? ch : null;

        // Gambar tile. Platform '-' digambar terpisah (lihat addPlatformRun)
        // supaya memakai tekstur utuh, bukan tile yang diregangkan.
        if (c < COLS && hasSheet && ch !== '-') {
          let frame = -1;
          if (ch === '#') frame = pickTile(TILES.groundTop, c, r);
          else if (ch === '=') frame = pickTile(TILES.groundFill, c, r);
          if (frame >= 0) {
            this.add
              .image(colToX(c), rowToY(r), TILESET_CLEAN_KEY, frame)
              .setOrigin(0, 0)
              .setScale(TILE_SCALE)
              .setDepth(DEPTH.ground);
          }
        }

        // Kelola run horizontal untuk body fisika.
        if (solidChar !== runChar) {
          if (runChar && runStart >= 0) {
            this.addSolidRun(runStart, c - 1, r);
          }
          runStart = solidChar ? c : -1;
          runChar = solidChar || '';
        }
      }
    }

    // Platform '-' juga perlu body (bukan bagian dari run '#'/'=').
    // Sudah ditangani terpisah karena karakter berbeda.
    for (let r = 0; r < ROWS; r++) {
      let start = -1;
      for (let c = 0; c <= COLS; c++) {
        const isPlat = c < COLS && grid[r][c] === '-';
        if (isPlat && start < 0) start = c;
        if (!isPlat && start >= 0) {
          this.addPlatformRun(start, c - 1, r);
          start = -1;
        }
      }
    }

    // ---------- 1b. Dinding tak terlihat di tepi layar ----------
    // Tanpa ini pemain bisa berjalan keluar dari layar dan menghilang
    // (ditemukan saat uji otomatis: 2-1 sempat mencapai x = 1170 pada layar
    // selebar 960px). Dinding hanya 1px di luar tepi, jadi tidak terlihat.
    for (const wx of [-8, GAME_W + 8]) {
      const wall = this.add.zone(wx, GAME_H / 2, 16, GAME_H * 2).setOrigin(0.5, 0.5);
      this.physics.add.existing(wall, true);
      wall.body.updateFromGameObject();
      this.solids.add(wall);
    }

    // ---------- 2. Duri ----------
    for (const h of L.hazards || []) {
      const x = colToX(h.c) + TILE / 2;
      const y = rowToY(h.r);
      // Tiga duri berdempet untuk kesan "deret duri".
      for (let i = -1; i <= 1; i++) {
        const sp = new Hazard(this, x + i * 14, y, 1);
        this.hazardGroup.add(sp);
      }
    }

    // ---------- 3. Platform runtuh ----------
    // Memakai tekstur utuh plat_crumble_N (dibuat di BootScene), jadi peti
    // kayu tidak gepeng. Tinggi 1 tile = tinggi tile asli.
    for (const cr of L.crumbles || []) {
      const n = cr.c1 - cr.c0 + 1;
      const x = colToX(cr.c0);
      const y = rowToY(cr.r);
      const w = n * TILE;
      const h = TILE;
      const key = this.textures.exists(`plat_crumble_${n}`) ? `plat_crumble_${n}` : TILESET_CLEAN_KEY;
      const p = new CrumblePlatform(this, x, y, w, h, key);
      this.crumbleGroup.add(p);
    }

    // ---------- 4. Platform bergerak ----------
    for (const mv of L.movers || []) {
      const n = mv.c1 - mv.c0 + 1;
      const x = colToX(mv.c0);
      const y = rowToY(mv.r);
      const w = n * TILE;
      const h = TILE;
      const key = this.textures.exists(`plat_mover_${n}`) ? `plat_mover_${n}` : TILESET_CLEAN_KEY;
      const p = new MovingPlatform(this, x, y, w, h, key, {
        axis: mv.axis,
        dist: mv.dist * TILE,
        speed: mv.speed,
      });
      this.moverGroup.add(p);
      this.movers.push(p);
    }
  }

  /** Satu body untuk deretan tile solid horizontal (lebih stabil). */
  addSolidRun(c0, c1, r) {
    const x = colToX(c0);
    const w = (c1 - c0 + 1) * TILE;
    const y = rowToY(r);
    const bodyH = TILE;
    const z = this.add.zone(x + w / 2, y + bodyH / 2, w, bodyH).setOrigin(0.5, 0.5);
    this.physics.add.existing(z, true);
    z.body.updateFromGameObject();
    this.solids.add(z);
  }

  /** Body + gambar untuk platform kayu (hanya permukaan atas yang padat). */
  addPlatformRun(c0, c1, r) {
    const x = colToX(c0);
    const n = c1 - c0 + 1;
    const w = n * TILE;
    const y = rowToY(r);

    // Gambar memakai tekstur utuh (plat_wood_N) supaya papan tidak gepeng.
    if (this.textures.exists(`plat_wood_${n}`)) {
      this.add.image(x, y, `plat_wood_${n}`).setOrigin(0, 0).setDepth(DEPTH.platform);
    } else if (this.textures.exists(TILESET_CLEAN_KEY)) {
      for (let c = c0; c <= c1; c++) {
        this.add
          .image(colToX(c), y, TILESET_CLEAN_KEY, pickTile(TILES.platform, c, r))
          .setOrigin(0, 0)
          .setScale(TILE_SCALE)
          .setDepth(DEPTH.platform);
      }
    }

    const h = TILE * 0.5;
    const z = this.add.zone(x + w / 2, y + h / 2, w, h).setOrigin(0.5, 0.5);
    this.physics.add.existing(z, true);
    z.body.updateFromGameObject();
    this.solids.add(z);
  }

  /** Dekorasi belakang. */
  buildDecor(L) {
    for (const d of L.decor || []) {
      if (!this.textures.exists(d.tex)) continue;
      const img = this.add.image(colToX(d.c), rowToY(d.r), d.tex).setOrigin(0.5, 1);
      img.setScale(d.scale ?? 1);
      img.setDepth(DEPTH.decorBack);
      img.setAlpha(0.95);
    }
  }

  /**
   * Hiasan latar per stage dari tilesheet Kenney.
   *
   * Murni visual: tidak ada body fisika, tidak menyentuh grid tile, tidak
   * mengubah jalur. Semua digambar di DEPTH.decorBack sehingga selalu di
   * belakang tanah, papan, pemain, dan monster.
   *
   * Dua lapis supaya layar tidak terasa kosong:
   *   - lapis belakang (kecil, pudar)  -> memberi kedalaman
   *   - lapis depan   (penuh, di tanah) -> mengisi kaki layar
   *
   * Level dengan `backdrop: 'farm'` dilewati karena sudah punya prop sendiri
   * di buildFarmBackdrop(); kalau tidak, hiasannya dobel.
   */
  buildStageDecor(L) {
    if (L.backdrop === 'farm') return;

    const list = STAGE_DECOR[L.stage] || [];
    const baseY = GROUND_Y;

    // Lapis belakang: setiap entri ketiga, diperkecil & dipudarkan.
    list.forEach((d, i) => {
      if (i % 3 !== 1) return;
      if (!this.textures.exists(d.key)) return;
      this.add
        .image(d.x * GAME_W, baseY - 14, d.key)
        .setOrigin(0.5, 1)
        .setScale(d.s * 0.62)
        .setAlpha(d.a * 0.55)
        .setDepth(DEPTH.decorBack - 1);
    });

    // Lapis depan.
    for (const d of list) {
      if (!this.textures.exists(d.key)) continue;
      this.add
        .image(d.x * GAME_W, baseY, d.key)
        .setOrigin(0.5, 1)
        .setScale(d.s)
        .setAlpha(d.a)
        .setDepth(DEPTH.decorBack);
    }
  }

  /** Nita (NPC) — sprite dari assets/npc/ (3 frame idle). */
  buildNpc(L) {
    if (!L.npc) return;
    const x = colToX(L.npc.c) + TILE / 2;
    const y = rowToY(L.npc.r);
    const hasNpcSheet = this.textures.exists(NPC_SHEET);

    if (L.npc.type === 'nita' && hasNpcSheet) {
      this.npcSprite = this.add
        .sprite(x, y, NPC_SHEET, 0)
        .setOrigin(0.5, 1)
        // 1.5x supaya Nita terlihat lebih tinggi daripada Araksa (32x32 -> 48px).
        .setScale(1.5)
        .setDepth(DEPTH.player - 2);
      if (this.anims.exists('npc_idle')) this.npcSprite.play('npc_idle');
    } else {
      // Cadangan kalau file NPC gagal dimuat.
      this.npcSprite = this.add.rectangle(x, y, 30, 44, 0x8a8f96).setOrigin(0.5, 1);
    }

    // Label nama di atas kepala (jarak 16 px supaya tidak menempel ke kepala).
    // Disimpan sebagai properti supaya bisa disembunyikan saat overlay dialog
    // terbuka — kalau tidak, label ini menempel di tepi panel dialog dan
    // terlihat seperti bagian dari kotak dialog itu.
    const labelY = y - this.npcSprite.displayHeight - 16;
    this.npcLabel = this.add
      .text(x, labelY, 'Nita', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#f2e0c0',
        backgroundColor: '#1b1208bb',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.ui);
  }

  /** Dua tunas pengikut (hanya yang masih dibawa Araksa). */
  buildCompanions() {
    this.companions = [];
    const remaining = GameState.chosen; // null = dua-duanya

    if (remaining === null) {
      this.companions.push(new Companion(this, 'A', -1));
      this.companions.push(new Companion(this, 'B', 1));
    } else {
      // Satu tunas tersisa: tetap di sisi aslinya.
      this.companions.push(new Companion(this, remaining, remaining === 'A' ? -1 : 1));
    }

    // Posisikan langsung supaya tidak "meluncur" dari (0,0) di frame pertama.
    for (const c of this.companions) c.follow(this.player, 0);
  }

  /**
   * Area tujuan — gerbang cahaya.
   *
   * Versi lama hanya kotak 2px dengan isi alpha 0.14, jadi di antara papan
   * kayu dan pohon gerbangnya nyaris tidak terlihat (laporan pemain: "kurang
   * jelas di mata"). Sekarang gerbangnya disusun berlapis, dari yang paling
   * jauh terlihat sampai yang paling dekat:
   *
   *   1. Berkas cahaya menjulang ke atas  -> terlihat dari seberang layar
   *   2. Halo emas berdenyut              -> menarik perhatian di antara dekor
   *   3. Isi gerbang yang bersinar        -> terbaca sebagai "pintu"
   *   4. Bingkai lengkung (arch)          -> memberi bentuk gerbang, bukan noda
   *   5. Pendar di lantai                 -> menyambung gerbang ke tanah
   *   6. Titik cahaya yang naik           -> gerbang terasa hidup
   *   7. Label "TUJUAN"                   -> tidak perlu ditebak
   *
   * Semua digambar prosedural (tanpa aset baru) dan ukurannya mengikuti
   * `goal` tiap level, jadi gerbang 2x3 dan 2x2 sama-sama pas.
   */
  buildGoal(L) {
    const g = L.goal;
    const gx = colToX(g.c);
    const gy = rowToY(g.r);
    const gw = g.w * TILE;
    const gh = g.h * TILE;
    const cx = gx + gw / 2;
    const baseY = gy + gh;

    const LIGHT = 0xfff3c4; // putih keemasan: inti cahaya
    const GOLD = COLORS.uiAccent; // emas UI, dipakai konsisten di seluruh game
    const DARK = 0x4a2f14; // garis luar supaya bingkai tetap terbaca

    // --- 1. Berkas cahaya ke atas (trapesium yang memudar) ---
    //
    // Gradasinya sudah di-bake ke tekstur `tex_goal_beam` di BootScene, jadi
    // di sini cukup satu gambar: tanpa garis pita, dan alpha-nya benar-benar
    // habis sebelum menyentuh judul level di kanan atas.
    let beam = null;
    if (this.textures.exists('tex_goal_beam')) {
      const beamW = gw * 1.7;
      // Berkas berhenti di bawah judul level (y≈22) supaya HUD tetap terbaca.
      const beamH = Math.max(80, baseY - 46);
      beam = this.add
        .image(cx, baseY, 'tex_goal_beam')
        .setOrigin(0.5, 1)
        .setDisplaySize(beamW, beamH)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.decorBack);
      this.tweens.add({
        targets: beam,
        alpha: { from: 0.55, to: 0.8 },
        duration: 1900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // --- 2. Halo berdenyut di belakang gerbang ---
    const halo = this.add
      .rectangle(cx, gy + gh / 2, gw * 2.1, gh * 1.25, GOLD, 0.16)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.decorBack + 1);
    this.tweens.add({
      targets: halo,
      alpha: { from: 0.1, to: 0.3 },
      scaleX: { from: 0.92, to: 1.06 },
      scaleY: { from: 0.94, to: 1.04 },
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // --- 3. Isi gerbang: cahaya terang yang berdenyut ---
    const core = this.add
      .rectangle(cx, gy + gh / 2, gw - 8, gh - 8, LIGHT, 0.18)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.decorBack + 2);
    this.tweens.add({
      targets: core,
      alpha: { from: 0.12, to: 0.3 },
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // --- 4. Bingkai lengkung: sudut atas dibulatkan selebar gerbang ---
    const r = gw / 2;
    const radius = { tl: r, tr: r, bl: 5, br: 5 };
    const radiusIn = { tl: Math.max(2, r - 3), tr: Math.max(2, r - 3), bl: 4, br: 4 };
    // Bingkai sengaja DI DEPAN pemain: Araksa terlihat masuk ke dalam lengkung
    // gerbang, bukan menutupi gerbangnya.
    const frame = this.add.graphics().setDepth(DEPTH.player + 1);
    frame.lineStyle(6, DARK, 0.7);
    frame.strokeRoundedRect(gx + 1, gy + 1, gw - 2, gh - 2, radius);
    frame.lineStyle(3, GOLD, 0.95);
    frame.strokeRoundedRect(gx + 1, gy + 1, gw - 2, gh - 2, radius);
    frame.lineStyle(1, LIGHT, 0.9);
    frame.strokeRoundedRect(gx + 3, gy + 3, gw - 6, gh - 6, radiusIn);

    // --- 5. Pendar di lantai gerbang ---
    const floor = this.add
      .ellipse(cx, baseY - 2, gw * 1.5, 16, GOLD, 0.35)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.decorBack + 2);
    this.tweens.add({
      targets: floor,
      scaleX: { from: 0.9, to: 1.08 },
      alpha: { from: 0.22, to: 0.42 },
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // --- 6. Titik cahaya naik dari dalam gerbang ---
    let motes = null;
    if (this.textures.exists('tex_mote')) {
      motes = this.add.particles(cx, baseY - 6, 'tex_mote', {
        x: { min: -gw / 2 + 8, max: gw / 2 - 8 },
        lifespan: { min: 900, max: 1900 },
        speedY: { min: -72, max: -28 },
        speedX: { min: -12, max: 12 },
        scale: { start: 0.55, end: 0 },
        alpha: { start: 0.9, end: 0 },
        frequency: 130,
        quantity: 1,
        tint: [LIGHT, GOLD, 0xffe9a8],
        blendMode: 'ADD',
      });
      motes.setDepth(DEPTH.particle);
    }

    // --- 7. Label "TUJUAN" (naik-turun halus, seperti rambu) ---
    const label = this.add
      .text(cx, gy - 12, 'TUJUAN', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#ffe9a8',
        backgroundColor: '#1b120899',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.ui - 1);
    this.tweens.add({
      targets: label,
      y: gy - 17,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.goalVisual = { beam, halo, core, frame, floor, motes, label };

    // ZONA TRIGGER sengaja LEBIH TINGGI dari gerbangnya, sampai ke atas layar.
    // Kalau hanya setinggi gerbang (3 tile = 90px), pemain bisa melompat
    // MELEWATI gerbang — lalu terjebak di dinding kanan karena sudah melewati
    // zona kemenangan (bug yang ditemukan bot pada 3-3). Dengan zona penuh ke
    // atas, siapa pun yang berada di kolom gerbang otomatis menang.
    const triggerTop = 0;
    const triggerH = gy + gh - triggerTop;
    this.goalZone = this.add.zone(gx + gw / 2, triggerTop + triggerH / 2, gw, triggerH).setOrigin(0.5, 0.5);
    this.physics.add.existing(this.goalZone, true);
    this.goalZone.body.updateFromGameObject();
  }

  // =====================================================================
  // OVERLAY DEBUG (?debug=1)
  // =====================================================================

  /**
   * Menampilkan kotak jangkauan lompat maksimum dari posisi pemain, supaya
   * celah bisa diuji dengan mata. Hanya aktif kalau URL mengandung ?debug=1.
   */
  buildDebugOverlay() {
    const on =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('debug') === '1';
    if (!on) return;

    this.debugGfx = this.add.graphics().setDepth(DEPTH.ui - 1);

    this.debugText = this.add
      .text(12, GAME_H - 26, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#8ee06a',
        backgroundColor: '#0d0904cc',
        padding: { x: 6, y: 3 },
      })
      .setDepth(DEPTH.ui)
      .setScrollFactor(0);
  }

  /** Hitung jangkauan lompat dari STATS (sama seperti di validate-levels.mjs). */
  debugJumpBox(stats) {
    const g = PHYSICS.gravity;
    const v = Math.abs(stats.jump);
    const tUp = v / g;
    const rise = (v * v) / (2 * g);
    const dist = stats.speed * tUp * 2;
    return { rise, dist };
  }

  drawDebug() {
    if (!this.debugGfx || !this.player) return;
    const g = this.debugGfx;
    g.clear();

    const st = this.player.stats;
    const { rise, dist } = this.debugJumpBox(st);
    const x = this.player.x;
    const y = this.player.y;

    // Kotak jangkauan: lebar = jarak datar, tinggi = tinggi maksimum.
    g.lineStyle(1, 0x8ee06a, 0.55);
    g.strokeRect(x - dist / 2, y - rise, dist, rise);

    // Garis bantu tile.
    g.lineStyle(1, 0xffffff, 0.12);
    for (let c = 0; c <= COLS; c++) {
      g.lineBetween(colToX(c), 0, colToX(c), GAME_H);
    }
    for (let r = 0; r <= ROWS; r++) {
      g.lineBetween(0, rowToY(r), GAME_W, rowToY(r));
    }

    this.debugText.setText(
      `tunas=${this.player.kind || 'default'}  naik=${rise.toFixed(0)}px (${(rise / TILE).toFixed(1)} tile)  celah=${dist.toFixed(0)}px (${(dist / TILE).toFixed(1)} tile)`
    );
  }

  // =====================================================================
  // MONSTER (Mushroom)
  // =====================================================================

  /**
   * Buat monster dari data `monsters` di levels.js.
   *
   * Format data: `monsters: [{ c, r, range, speed }]`
   *   c, r  = kolom & baris tanah tempat monster berdiri
   *   range = lebar patroli dalam TILE (opsional, default 2)
   *   speed = px/detik (opsional)
   *
   * Monster hanya menabrak tanah (`solids`), tidak menabrak duri/peti, supaya
   * patrolinya tidak terganggu platform lain.
   */
  buildMonsters(L) {
    this.monsters = [];
    if (!L.monsters || !L.monsters.length) return;
    // Kalau tekstur monster gagal dimuat, jangan bikin apa pun (game tetap jalan).
    if (!this.textures.exists(MUSH.run)) return;

    for (const m of L.monsters) {
      const mon = new Monster(this, m.c, m.r, m.range ?? 2, m.speed ?? 34, L.tiles);
      this.monsters.push(mon);
    }

    this.monsterGroup = this.physics.add.group(this.monsters);
    this.physics.add.collider(this.monsterGroup, this.solids);

    // Overlap dengan pemain: injak dari atas = monster mati, selain itu = mati.
    this.physics.add.overlap(this.player, this.monsterGroup, (pl, mon) => {
      if (this.transitioning || !mon.alive || mon.dying) return;

      if (mon.isStompedBy(pl)) {
        mon.stomp();
        // Pantulan kecil supaya terasa enak dan pemain tidak menempel.
        pl.body.velocity.y = -PHYSICS.stompBounce;
        pl.isJumping = false;
        audio.play('land', { rate: 1.6, volume: 0.32, gap: 0.05 });
      } else {
        this.killPlayer('monster');
      }
    });
  }

  /** HUD: nama layar, hint, bar layu. */
  buildHud(L) {
    const title = STORY.levelTitles[L.name] || '';
    this.add
      .text(GAME_W - 20, 22, `${L.name}  ${title}`, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#eec39a',
      })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.ui)
      .setAlpha(0.85);

    this.witherBar = new WitherBar(this, this.player);
    if (!this.player.withering) this.witherBar.setVisible(false);
  }

  showHint(L) {
    const hint = STORY.hints[L.hint || L.name];
    if (!hint) return;
    const t = this.add
      .text(GAME_W / 2, GAME_H - 42, hint, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#f2e0c0',
        backgroundColor: '#1b1208cc',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.ui)
      .setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 400, delay: 300 });
    this.tweens.add({
      targets: t,
      alpha: 0,
      duration: 600,
      delay: 4200,
      onComplete: () => t.destroy(),
    });
  }

  // =====================================================================
  // JEMBATAN
  // =====================================================================

  spawnBridge(animate = true) {
    if (this.bridge) return;
    // Titik jembatan diambil dari data level (bridgeSpan), bukan ditebak.
    const span = this.level.bridgeSpan;
    const x1 = span ? colToX(span[0]) : colToX(7);
    const x2 = span ? colToX(span[1]) : colToX(25);
    const kind = GameState.sacrificed || GameState.chosen || 'A';

    this.bridge = new Bridge(this, x1, x2, GROUND_Y, kind);

    // PENTING: daftarkan collider DI SINI, bukan hanya di create().
    // Jembatan pada stage 2 dibuat setelah create() (lewat onSacrificeChosen),
    // jadi tanpa baris ini pemain akan menembus jembatan.
    if (this.player) {
      this.bridgeCollider = this.physics.add.collider(this.player, this.bridge.zone);
    }

    if (animate) this.bridge.playBuild();
  }

  // =====================================================================
  // INPUT & UPDATE
  // =====================================================================

  update(time, delta) {
    if (!this.player || !this.player.active) return;

    const dt = delta / 1000;

    // --- Platform bergerak: simpan posisi, gerak, lalu bawa pemain ---
    for (const mv of this.movers) {
      mv.markPrev();
      mv.step(dt);
    }
    for (const mv of this.movers) mv.carry(this.player);

    // --- Tunas pengikut ---
    for (const c of this.companions) c.follow(this.player, time);

    // --- Monster: patroli (tetap jalan walau sedang transisi) ---
    if (this.monsters) for (const m of this.monsters) m.step();

    // --- Debug ---
    this.drawDebug();

    if (this.transitioning) return;

    const k = this.keys;
    const c = this.cursors;

    const left = k.left.isDown || c.left.isDown;
    const right = k.right.isDown || c.right.isDown;
    const jumpDown = k.jumpSpace.isDown || k.jumpW.isDown || c.up.isDown || k.jumpUp.isDown;
    const jumpJustDown =
      Phaser.Input.Keyboard.JustDown(k.jumpSpace) ||
      Phaser.Input.Keyboard.JustDown(k.jumpW) ||
      Phaser.Input.Keyboard.JustDown(c.up) ||
      Phaser.Input.Keyboard.JustDown(k.jumpUp);

    this.player.setInput({ left, right, jumpDown, jumpJustDown });

    // Respawn manual
    if (Phaser.Input.Keyboard.JustDown(k.restart)) {
      this.killPlayer('manual');
    }

    this.witherBar.update();

    // Efek hampir layu (getar halus pada Araksa, bukan perubahan warna).
    if (this.player.withering && this.player.witherRatio < 0.2) {
      if (!this.witherShakeStarted) {
        this.witherShakeStarted = true;
        this.player.startWitherShake();
      }
    } else if (this.witherShakeStarted) {
      this.witherShakeStarted = false;
      this.player.setAlpha(1);
      this.tweens.killTweensOf(this.player);
    }
  }

  // =====================================================================
  // KEMATIAN & RESPAWN
  // =====================================================================

  handleDeath(reason) {
    if (this.transitioning) return;

    // Jurang pengorbanan: bukan kematian biasa.
    if (this.level.pit && !GameState.bridgeBuilt) {
      this.triggerSacrifice();
      return;
    }

    this.deathCount = (this.deathCount || 0) + 1;
    GameState.deaths++;

    // Getar kamera kecil + fade cepat, lalu respawn instan.
    this.cameras.main.shake(120, 0.006);
    this.cameras.main.flash(90, 60, 20, 20, false);

    this.time.delayedCall(70, () => this.respawn());
  }

  killPlayer(reason) {
    if (!this.player || !this.player.active) return;
    if (this.transitioning) return;
    this.player.kill(reason);
  }

  respawn() {
    if (this.transitioning) return;

    const L = this.level;
    this.tweens.killTweensOf(this.player);
    this.player.setAlpha(1);
    this.player.isDead = false;
    this.player.body.enable = true;
    this.player.setPosition(colToX(L.spawn.c) + TILE / 2, rowToY(L.spawn.r));
    this.player.setVelocity(0, 0);
    this.player.coyoteTimer = 0;
    this.player.jumpBufferTimer = 0;
    this.player.isJumping = false;
    this.player.wasOnFloor = false;
    this.player.refillWither();
    this.witherShakeStarted = false;

    // Tunas pengikut ikut kembali ke sisi Araksa.
    for (const c of this.companions) c.follow(this.player, 0);

    // Monster yang masih hidup kembali ke titik patroli semula, supaya pemain
    // tidak dihukum dua kali oleh monster yang sudah berjalan jauh ke arah spawn.
    if (this.monsters) {
      for (const m of this.monsters) {
        if (m.alive && m.homeX !== undefined) {
          m.x = m.homeX;
          m.dir = 1;
        }
      }
    }

    // Teks singkat, tidak mengganggu.
    if (this.deathCount % 2 === 0) {
      if (this.respawnText) {
        this.respawnText.destroy();
        this.respawnText = null;
      }
      const t = this.add
        .text(GAME_W / 2, GAME_H / 2 - 60, randomRespawnLine(), {
          fontFamily: 'monospace',
          fontSize: '15px',
          color: '#eec39a',
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.ui)
        .setAlpha(0);
      this.respawnText = t;
      this.tweens.add({
        targets: t,
        alpha: 0.9,
        duration: 160,
        yoyo: true,
        hold: 700,
        onComplete: () => {
          if (this.respawnText === t) this.respawnText = null;
          t.destroy();
        },
      });
    }
  }

  // =====================================================================
  // PENGORBANAN (stage 2)
  // =====================================================================

  triggerSacrifice() {
    if (this.transitioning) return;
    this.transitioning = true;

    // Bekukan pemain: input mati, fisika berhenti.
    this.player.isDead = true;
    this.player.setVelocity(0, 0);
    this.player.body.enable = false;
    this.player.setVisible(false);

    audio.play('sacrifice');

    this.cameras.main.flash(200, 240, 200, 120, false);

    // Tampilkan teks dulu, lalu layar pilihan.
    this.showCenterText(STORY.fall, 1800, () => {
      this.scene.launch('Choice', { from: this.levelName });
      // ChoiceScene juga harus di atas level (lihat catatan di handleEnterStory).
      this.scene.bringToTop('Choice');
      this.pauseForOverlay();
    });
  }

  showCenterText(text, hold, onDone) {
    const box = this.add.container(GAME_W / 2, GAME_H / 2).setDepth(DEPTH.overlay);
    const bg = this.add.rectangle(0, 0, GAME_W, 120, 0x0d0904, 0.82);
    const t = this.add
      .text(0, 0, text, {
        fontFamily: 'monospace',
        fontSize: '17px',
        color: '#f2e0c0',
        align: 'center',
        wordWrap: { width: GAME_W - 160 },
      })
      .setOrigin(0.5);
    box.add([bg, t]);
    box.setAlpha(0);
    this.tweens.add({
      targets: box,
      alpha: 1,
      duration: 300,
      onComplete: () => {
        this.time.delayedCall(hold, () => {
          this.tweens.add({
            targets: box,
            alpha: 0,
            duration: 260,
            onComplete: () => {
              box.destroy();
              onDone && onDone();
            },
          });
        });
      },
    });
  }

  /**
   * Dipanggil ChoiceScene setelah pemain memilih.
   *
   * Urutan:
   *   1. Tunas yang dipilih TERBANG dari Araksa ke tengah jurang.
   *   2. Popup KANVAS (BridgeBuildScene) muncul — pemain menyusun papannya
   *      sendiri dengan drag & drop.
   *   3. Setelah kanvas penuh, popup menutup dan jembatan muncul di level
   *      (lihat onBridgeAssembled).
   */
  onSacrificeChosen() {
    this.scene.resume();

    const kind = GameState.sacrificed || 'A';
    const span = this.level.bridgeSpan || [7, 25];
    const targetX = colToX((span[0] + span[1]) / 2);
    const targetY = GROUND_Y - 40;

    // Cari tunas yang dikorbankan di antara pengikut.
    const victim = this.companions.find((c) => c.kind === kind);

    // Siapkan pemain di tepi jurang lebih dulu (tapi masih tak terlihat).
    const leftCol = span[0];
    this.player.setPosition(colToX(leftCol) - TILE * 0.9, GROUND_Y);
    this.player.setVelocity(0, 0);

    // Buka popup kanvas penyusunan jembatan.
    const finish = () => {
      this.scene.launch('BridgeBuild', { kind });
      this.scene.bringToTop('BridgeBuild');
      this.pauseForOverlay();
    };

    if (victim) {
      victim.flyAway(targetX, targetY, finish);
    } else {
      finish();
    }
  }

  /**
   * Dipanggil BridgeBuildScene setelah seluruh papan terpasang di kanvas.
   * Baru di sini jembatan benar-benar dibuat di dunia level.
   */
  onBridgeAssembled(kind) {
    this.spawnBridge(true);
    GameState.bridgeBuilt = true;

    const victim = this.companions.find((c) => c.kind === (GameState.sacrificed || kind));

    this.player.setVisible(true);
    this.player.body.enable = true;
    this.player.isDead = false;
    this.player.refillWither();
    this.witherShakeStarted = false;
    this.transitioning = false;

    // Tunas yang tersisa kembali mengikuti Araksa.
    this.companions = this.companions.filter((c) => c !== victim);
    for (const c of this.companions) c.follow(this.player, 0);

    // Tunas yang dikorbankan hilang permanen.
    if (victim) victim.setVisible(false);
  }

  // =====================================================================
  // TUJUAN
  // =====================================================================

  reachGoal() {
    if (this.transitioning) return;
    this.transitioning = true;

    this.player.setVelocity(0, 0);
    audio.play('grow');

    this.cameras.main.fadeOut(220, 26, 18, 8);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const L = this.level;
      GameState.levelIndex = this.levelIndex + 1;

      if (!L.next) {
        this.scene.start('Ending');
        return;
      }

      this.scene.restart({ levelName: L.next });
    });
  }

  // =====================================================================
  // CERITA ANTAR LAYAR
  // =====================================================================

  handleEnterStory(L) {
    const key = L.onEnter;
    if (!key) return;
    if (GameState.storySeen[key]) return;

    if (key === 'ending') {
      // Ending ditangani EndingScene saat mencapai goal.
      return;
    }

    // Adegan Nita di layar pertama: biji -> dua tunas tumbuh.
    if (key === 'nita') {
      GameState.storySeen[key] = true;
      this.scene.launch('Nita', { next: { type: 'resume' } });
      // Level ada SETELAH Nita di daftar scene, jadi tanpa bringToTop adegan
      // ini tergambar di BELAKANG level dan dialognya tidak terlihat sama
      // sekali (depth hanya berlaku di dalam satu scene).
      this.scene.bringToTop('Nita');
      this.pauseForOverlay();
      return;
    }

    if (key === 'story1End') {
      GameState.storySeen[key] = true;
      // Araksa masih membawa dua tunas di titik ini.
      GameState.chosen = null;
      this.scene.launch('Story', {
        lines: STORY.stage1End,
        speaker: 'Araksa',
        next: { type: 'resume' },
      });
      this.scene.bringToTop('Story');
      this.pauseForOverlay();
      return;
    }

    if (key === 'stage3Start') {
      GameState.storySeen[key] = true;
      this.scene.launch('Story', {
        lines: STORY.stage3Start,
        speaker: 'Araksa',
        next: { type: 'resume' },
      });
      this.scene.bringToTop('Story');
      this.pauseForOverlay();
    }
  }

  /**
   * Pause level untuk menampilkan scene overlay (cerita / pilihan).
   *
   * PENTING: fade/flash kamera adalah tween yang ikut berhenti saat scene
   * di-pause. Kalau fade-in masih berjalan (progress 0, tirai hitam alpha 1),
   * layar akan tertinggal HITAM TOTAL di belakang overlay — bug yang membuat
   * adegan Nita tidak terlihat sama sekali. Karena itu semua efek kamera
   * di-reset dulu supaya dunia level benar-benar tampil.
   */
  pauseForOverlay() {
    this.cameras.main.resetFX();
    // Label nama NPC ada di kedalaman UI, jadi bisa menembus panel dialog
    // overlay dan terlihat seperti bagian dari kotak dialog. Sembunyikan
    // selama overlay terbuka.
    if (this.npcLabel) this.npcLabel.setVisible(false);
    this.scene.pause();
  }
}
