// ===========================================================================
// AudioManager.js — pembungkus audio yang TIDAK PERNAH melempar error.
//
// Semua slot disiapkan: jump, land, death, sacrifice, grow, bgm_calm.
// Kalau file audio belum ada, game tetap jalan tanpa suara (tidak crash).
//
// Suara saat ini dihasilkan dari osilator WebAudio (placeholder prosedural).
// Ini bukan aset hasil generator AI — ini kode. Ganti dengan file .ogg/.mp3
// kapan saja lewat register().
// ===========================================================================

const SLOTS = ['jump', 'land', 'death', 'sacrifice', 'grow', 'bgm_calm'];

export default class AudioManager {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.enabled = true;
    this.master = null;
    this.buffers = {};
    this.lastPlay = {};
  }

  /** Dipanggil pada input pertama pengguna (aturan autoplay browser). */
  unlock() {
    if (this.unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        this.enabled = false;
        return;
      }
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
      this.unlocked = true;
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch {
      this.enabled = false;
    }
  }

  /** Daftarkan file audio asli (opsional). Aman kalau file tidak ada. */
  register(name, url) {
    if (!SLOTS.includes(name)) return;
    try {
      fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((buf) => {
          if (!buf || !this.ctx) return;
          return this.ctx.decodeAudioData(buf).then((decoded) => {
            this.buffers[name] = decoded;
          });
        })
        .catch(() => {});
    } catch {
      /* diam saja */
    }
  }

  /**
   * Bunyikan sebuah slot.
   * Kalau ada buffer asli -> pakai itu. Kalau tidak -> fallback prosedural.
   */
  play(name, opts = {}) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;

    // Cegah suara menumpuk terlalu rapat.
    const now = this.ctx.currentTime;
    const gap = opts.gap ?? 0.03;
    if (this.lastPlay[name] && now - this.lastPlay[name] < gap) return;
    this.lastPlay[name] = now;

    const buf = this.buffers[name];
    if (buf) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const g = this.ctx.createGain();
        g.gain.value = opts.volume ?? 1;
        src.connect(g).connect(this.master);
        src.start();
        return;
      } catch {
        /* jatuh ke fallback */
      }
    }
    this.synth(name);
  }

  /** Placeholder prosedural sederhana per slot. */
  synth(name) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;

    const tone = (freq, dur, type = 'square', vol = 0.5, slideTo = null) => {
      try {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g).connect(this.master);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      } catch {
        /* diam */
      }
    };

    switch (name) {
      case 'jump':
        tone(430, 0.13, 'square', 0.28, 720);
        break;
      case 'land':
        tone(150, 0.07, 'triangle', 0.2, 90);
        break;
      case 'death':
        tone(320, 0.22, 'sawtooth', 0.2, 70);
        break;
      case 'sacrifice':
        tone(300, 0.5, 'sine', 0.24, 120);
        setTimeout(() => tone(200, 0.6, 'sine', 0.18, 90), 120);
        break;
      case 'grow':
        tone(330, 0.4, 'sine', 0.2, 660);
        setTimeout(() => tone(495, 0.6, 'sine', 0.18, 880), 200);
        break;
      case 'bgm_calm':
        tone(220, 1.2, 'sine', 0.08);
        break;
      default:
        break;
    }
  }

  /** Musik latar sederhana: hanya dipanggil kalau file tersedia. */
  playBgm(name = 'bgm_calm') {
    if (!this.buffers[name]) return;
    this.play(name, { gap: 1 });
  }
}
