import Phaser from 'phaser';
import { PHYSICS, STATS, DEPTH } from '../config.js';
import { ARAKSA_SHEET, ARAKSA_FRAMES } from '../data/assets.js';
import { audio } from '../ui/audioInstance.js';

/**
 * Player — ARAKSA, anak yang mengendalikan dua tunas.
 *
 * KONSEP (revisi): pemain SELALU Araksa. Statistik gerak diambil dari STATS
 * sesuai tunas yang masih dibawa:
 *   membawa dua tunas / belum memilih -> STATS.default
 *   setelah satu dikorbankan          -> STATS[chosen] ('A' atau 'B')
 * Jadi `kind` di sini berarti "tunas yang masih dibawa", bukan wujud pemain.
 *
 * Bertanggung jawab penuh atas "game feel":
 *  - coyote time 100 ms
 *  - jump buffer 120 ms
 *  - variable jump height (lepas -> vy * 0.45)
 *  - akselerasi horizontal halus (tidak instan)
 *  - timer layu (milik tunas, bukan Araksa)
 *
 * Tidak memakai input global; scene memanggil setInput() tiap frame.
 */
export default class Player extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {'A'|'B'|null} kind  tunas yang masih dibawa (null = dua-duanya)
   */
  constructor(scene, x, y, kind = null) {
    super(scene, x, y, ARAKSA_SHEET, ARAKSA_FRAMES.idle[0]);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.kind = kind; // 'A' | 'B' | null  (tunas yang tersisa)
    this.stats = kind ? STATS[kind] : STATS.default;

    this.setDepth(DEPTH.player);
    this.setCollideWorldBounds(false);
    this.setOrigin(0.5, 1);

    // Body fisika lebih kecil dari sprite supaya terasa adil.
    // Sprite 32x48, body 20x30 di kaki. Nilai ini TIDAK diubah dari versi
    // sebelumnya karena STATS sudah dituning terhadap ukuran body ini.
    const bw = 20;
    const bh = 30;
    this.body.setSize(bw, bh);
    this.body.setOffset((this.width - bw) / 2, this.height - bh);
    this.body.setMaxVelocity(9999, PHYSICS.maxFall);
    this.body.setDragX(0);

    // --- State game feel ---
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.isJumping = false;
    this.wasOnFloor = false;
    this.facing = 1;

    // --- Timer layu (milik tunas) ---
    this.witherMax = this.stats.witherTime * 1000;
    this.wither = this.witherMax;
    this.withering = true;

    // --- Input (diisi tiap frame oleh scene) ---
    this.controls = { left: false, right: false, jumpDown: false, jumpJustDown: false };

    // --- Efek visual ---
    this.squashTween = null;
    this.baseScaleX = 1;
    this.baseScaleY = 1;
    this.currentAnim = '';

    this.playAnim('araksa_idle');

    this.on('destroy', () => {
      if (this.squashTween) this.squashTween.stop();
    });
  }

  /** Ganti animasi hanya kalau berbeda (hindari restart animasi tiap frame). */
  playAnim(key) {
    if (this.currentAnim === key) return;
    if (!this.scene.anims.exists(key)) return;
    this.currentAnim = key;
    this.play(key, true);
  }

  /** Hentikan animasi supaya setFrame() tidak ditimpa animasi berjalan. */
  stopAnim() {
    if (this.currentAnim === '') return;
    this.anims.stop();
    this.currentAnim = '';
  }

  /** Dipanggil scene tiap frame dengan kondisi tombol saat ini. */
  setInput({ left, right, jumpDown, jumpJustDown }) {
    this.controls.left = left;
    this.controls.right = right;
    this.controls.jumpDown = jumpDown;
    this.controls.jumpJustDown = jumpJustDown;
  }

  /** Reset timer layu ke penuh. */
  refillWither() {
    this.wither = this.witherMax;
  }

  /** Bagian timer layu (0..1), untuk WitherBar. */
  get witherRatio() {
    return Phaser.Math.Clamp(this.wither / this.witherMax, 0, 1);
  }

  /** Apakah pemain saat ini menyentuh tanah / platform. */
  get onFloor() {
    // Body bisa nonaktif sesaat saat respawn / pengorbanan. Tanpa penjagaan
    // ini, pemanggilan onFloor() akan error "Cannot read properties of
    // undefined (reading 'blocked')".
    if (!this.body) return false;
    return this.body.blocked.down || this.body.touching.down;
  }

  /** Matikan pemain (dipanggil scene saat duri / jurang / timer habis). */
  kill(reason = 'hazard') {
    if (!this.active || this.isDead) return;
    this.isDead = true;
    audio.play('death');
    this.scene.events.emit('player-died', reason, this);
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (this.isDead) return;

    const dt = delta / 1000;
    const onFloor = this.onFloor;
    const stats = this.stats;

    // ================= TIMER LAYU =================
    if (this.withering) {
      this.wither -= delta;
      if (this.wither <= 0) {
        this.wither = 0;
        this.kill('wither');
        return;
      }
    }

    // ================= COYOTE TIME =================
    if (onFloor) {
      this.coyoteTimer = PHYSICS.coyoteMs;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer -= delta;
    }

    // ================= JUMP BUFFER =================
    if (this.controls.jumpJustDown) {
      this.jumpBufferTimer = PHYSICS.jumpBufferMs;
    } else if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= delta;
    }

    // ================= HORIZONTAL =================
    let dir = 0;
    if (this.controls.left) dir -= 1;
    if (this.controls.right) dir += 1;

    const targetVx = dir * stats.speed;
    const accel = onFloor
      ? dir !== 0
        ? PHYSICS.accelGround
        : PHYSICS.decelGround
      : dir !== 0
        ? PHYSICS.accelAir
        : PHYSICS.decelAir;

    // Mendekati targetVx dengan akselerasi terbatas -> gerak halus tapi responsif.
    const dv = targetVx - this.body.velocity.x;
    const step = accel * dt;
    if (Math.abs(dv) <= step) this.body.velocity.x = targetVx;
    else this.body.velocity.x += Math.sign(dv) * step;

    // Arah hadap
    if (dir !== 0) {
      this.facing = dir;
      this.setFlipX(dir < 0);
    }

    // ================= LOMPAT =================
    const canJump = this.coyoteTimer > 0;
    if (this.jumpBufferTimer > 0 && canJump) {
      this.body.velocity.y = stats.jump;
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      this.isJumping = true;
      audio.play('jump');
      this.doSquash(0.82, 1.18, 90);
    }

    // Variable jump height: lepas tombol saat masih naik -> potong kecepatan.
    if (this.isJumping && !this.controls.jumpDown && this.body.velocity.y < 0) {
      this.body.velocity.y *= PHYSICS.jumpCutMul;
      this.isJumping = false;
    }
    if (this.body.velocity.y >= 0) this.isJumping = false;

    // ================= ANIMASI =================
    if (!onFloor) {
      // Satu pose lompat, dipilih sesuai fase gerak:
      //   naik  -> jumpUp, puncak -> jumpPeak, turun -> jumpDown
      this.stopAnim();
      const vy = this.body.velocity.y;
      const frame = vy < -120 ? ARAKSA_FRAMES.jumpUp : vy > 120 ? ARAKSA_FRAMES.jumpDown : ARAKSA_FRAMES.jumpPeak;
      this.setFrame(frame);
    } else if (Math.abs(this.body.velocity.x) > 20) {
      this.playAnim('araksa_walk');
    } else {
      this.playAnim('araksa_idle');
    }

    // ================= MENDARAT =================
    if (onFloor && !this.wasOnFloor) {
      if (this.fallSpeedOnLand > 120) {
        const impact = Phaser.Math.Clamp(this.fallSpeedOnLand / 700, 0.2, 1);
        // Slot 'land' memakai explosion.wav (tidak ada file khusus mendarat).
        // Diputar lebih cepat + volume kecil supaya terdengar seperti hentakan
        // ringan, bukan ledakan. rateJitter mencegah bunyi terdengar identik
        // saat pemain mendarat berkali-kali.
        audio.play('land', {
          rate: 1.9 + impact * 0.5,
          rateJitter: 0.08,
          volume: 0.18 + impact * 0.22,
          gap: 0.05,
        });
        this.doSquash(1 + 0.22 * impact, 1 - 0.22 * impact, 110);
        this.scene.events.emit('player-land', impact, this);
      }
    }
    this.fallSpeedOnLand = this.body.velocity.y;
    this.wasOnFloor = onFloor;

    // Jatuh melewati batas bawah layar = mati (kecuali scene menangani jurang).
    if (this.y > this.scene.groundKillY && !this.isDead) {
      this.kill('fall');
    }
  }

  /** Squash & stretch singkat. */
  doSquash(sx, sy, dur) {
    if (this.squashTween) this.squashTween.stop();
    this.setScale(this.baseScaleX * sx, this.baseScaleY * sy);
    this.squashTween = this.scene.tweens.add({
      targets: this,
      scaleX: this.baseScaleX,
      scaleY: this.baseScaleY,
      duration: dur,
      ease: 'Quad.easeOut',
    });
  }

  /** Getaran kecil saat tunas hampir layu. */
  startWitherShake() {
    this.scene.tweens.add({
      targets: this,
      alpha: 0.55,
      duration: 260,
      yoyo: true,
      repeat: -1,
    });
  }
}
