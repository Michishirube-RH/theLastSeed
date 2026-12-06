// ===========================================================================
// AudioManager.js — pembungkus audio yang TIDAK PERNAH melempar error.
//
// Sembilan slot:
//   SFX   : jump, land, death, sacrifice, grow, click, coin
//   Musik : bgm_level (ceria), bgm_calm (ambient)
//
// Alur kerja:
//   1. register() hanya MENYIMPAN URL. Belum decode apa pun.
//   2. unlock() dipanggil pada interaksi pertama pengguna (aturan autoplay
//      browser). Di sinilah AudioContext dibuat DAN semua file di-decode.
//   3. play() / playBgm() memakai buffer hasil decode. Kalau decode gagal,
//      synth() dipakai sebagai cadangan supaya game tetap bersuara.
//
// Kenapa decode ditunda sampai unlock():
//   Membuat AudioContext sebelum ada gesture pengguna menghasilkan context
//   berstatus "suspended", dan decodeAudioData di context itu ikut tertahan.
//   Versi lama file ini memanggil register() sebelum gesture, lalu membuang
//   hasilnya karena this.ctx masih null — akibatnya semua file hilang percuma.
//   Sekarang URL disimpan dulu, decode menyusul saat context benar-benar siap.
// ===========================================================================

/** Semua slot yang dikenal. */
const SLOTS = [
  'jump',
  'land',
  'death',
  'sacrifice',
  'grow',
  'click',
  'coin',
  'bgm_level',
  'bgm_calm',
];

/** Slot yang diperlakukan sebagai musik (di-loop), bukan efek sekali bunyi. */
const BGM_SLOTS = new Set(['bgm_level', 'bgm_calm']);

/** Volume master. Semua SFX dinormalkan ke peak 1.0, jadi angka ini = peak. */
const MASTER_VOLUME = 0.22;

/** Kunci localStorage untuk status bisu. */
const MUTE_KEY = 'tunas.muted';

/** Panjang crossfade sambungan loop (detik). Lihat makeSeamlessLoop(). */
const LOOP_FADE = 0.5;

/** Panjang fade saat ganti/hentikan musik (detik). */
const BGM_FADE = 0.4;

/**
 * Volume per slot musik.
 *
 * File musik tidak dinormalkan (peak aslinya sudah ~1.0 dan dinamikanya
 * penting), jadi volume di sini yang menurunkan musik ke bawah efek suara.
 */
const BGM_VOLUME = { bgm_level: 0.5, bgm_calm: 0.42 };

/**
 * Volume per slot efek suara.
 *
 * Semua buffer SFX sudah dinormalkan ke peak 1.0 oleh normalize(), jadi angka
 * ini murni keputusan artistik: seberapa menonjol suara itu di dalam campuran.
 */
const SFX_VOLUME = {
  jump: 0.55,
  land: 0.5,
  death: 0.7,
  sacrifice: 0.75,
  grow: 0.7,
  click: 0.4,
  coin: 0.6,
};

export default class AudioManager {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.enabled = true;
    this.master = null;

    /** URL yang didaftarkan, menunggu di-decode saat unlock(). */
    this.urls = {};
    /** AudioBuffer hasil decode, diindeks per nama slot. */
    this.buffers = {};
    /** Waktu bunyi terakhir per slot (anti tumpuk). */
    this.lastPlay = {};

    /** Status bisu, dibaca dari localStorage sejak awal. */
    this.muted = this.readMuted();

    /** Musik yang sedang berbunyi. */
    this.bgmSource = null;
    this.bgmName = null;
    this.bgmGain = null;

    /** Musik yang diminta sebelum buffer siap (mis. Menu sebelum diklik). */
    this.pendingBgm = null;

    this.decoding = false;
    this.ready = false;
  }

  // -------------------------------------------------------------------------
  // STATUS BISU
  // -------------------------------------------------------------------------

  readMuted() {
    try {
      return window.localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  }

  /**
   * Nyalakan/matikan seluruh suara.
   *
   * Musik TIDAK dihentikan saat bisu — hanya gain master yang diturunkan ke 0.
   * Dengan begitu, saat pemain menekan M lagi, lagu langsung menyambung di
   * posisi yang seharusnya, bukan mengulang dari awal.
   */
  setMuted(value) {
    this.muted = !!value;
    try {
      window.localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      /* localStorage bisa diblokir (mode privat) — abaikan */
    }
    if (this.master && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        const g = this.master.gain;
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(this.muted ? 0 : MASTER_VOLUME, now + 0.15);
      } catch {
        this.master.gain.value = this.muted ? 0 : MASTER_VOLUME;
      }
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  // -------------------------------------------------------------------------
  // PENDAFTARAN & DECODE
  // -------------------------------------------------------------------------

  /** Dipanggil pada input pertama pengguna (aturan autoplay browser). */
  unlock() {
    // PENTING: jangan berhenti hanya karena `unlocked` sudah true.
    // MenuScene memanggil playBgm() saat create(), yaitu SEBELUM ada gesture.
    // Saat itu AudioContext terpaksa dibuat dalam keadaan "suspended" oleh
    // browser. Kalau di sini kita langsung return, context itu tidak pernah
    // di-resume dan seluruh game jadi bisu. Jadi selalu coba resume.
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        try {
          this.ctx.resume();
        } catch {
          /* abaikan */
        }
      }
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        this.enabled = false;
        return;
      }
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : MASTER_VOLUME;
      this.master.connect(this.ctx.destination);
      this.unlocked = true;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      // Decode menyusul; tidak perlu ditunggu.
      this.decodeAll();
    } catch {
      this.enabled = false;
    }
  }

  /**
   * Daftarkan file audio. Hanya menyimpan URL — decode menunggu unlock().
   * Aman dipanggil kapan saja, termasuk sebelum AudioContext ada.
   */
  register(name, url) {
    if (!SLOTS.includes(name) || !url) return;
    this.urls[name] = url;
    // Kalau context sudah siap (mis. register dipanggil setelah interaksi),
    // langsung decode supaya tidak menunggu apa pun.
    if (this.unlocked && this.ctx) this.decodeOne(name, url);
  }

  /** Daftarkan banyak file sekaligus dari objek { slot: url }. */
  registerAll(map) {
    for (const [name, url] of Object.entries(map || {})) this.register(name, url);
  }

  /** Decode semua URL yang terdaftar, lalu jalankan musik yang tertunda. */
  async decodeAll() {
    if (this.decoding || this.ready || !this.ctx) return;
    this.decoding = true;
    const entries = Object.entries(this.urls);
    await Promise.all(entries.map(([name, url]) => this.decodeOne(name, url)));
    this.ready = true;
    this.decoding = false;
    // Musik yang diminta sebelum buffer siap (Menu, Story, dst).
    if (this.pendingBgm) {
      const wanted = this.pendingBgm;
      this.pendingBgm = null;
      this.startBgm(wanted);
    }
  }

  /** Decode satu file. Gagal decode bukan error fatal — slot dibiarkan kosong. */
  async decodeOne(name, url) {
    if (!this.ctx) return;
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const raw = await res.arrayBuffer();
      let buf = await this.ctx.decodeAudioData(raw);
      if (!buf) return;

      if (name === 'bgm_calm') {
        // File ini punya sambungan loop yang kasar (selisih gelombang 0,33 —
        // terdengar sebagai "klik" tiap 21 detik). Diperbaiki saat decode.
        buf = this.makeSeamlessLoop(buf, LOOP_FADE);
      } else if (!BGM_SLOTS.has(name)) {
        // File SFX berasal dari paket berbeda dengan level sangat tidak rata
        // (peak 0,31 sampai 1,00). Disamakan dulu supaya campurannya seimbang.
        buf = this.normalize(buf);
      }
      this.buffers[name] = buf;
    } catch {
      /* biarkan kosong -> synth() jadi cadangan */
    }
  }

  /**
   * Samakan puncak buffer ke 1.0.
   *
   * Tanpa ini, `power_up.wav` (peak 0,31) akan terdengar 3x lebih pelan
   * daripada `coin.wav` (peak 1,00) pada volume yang sama.
   */
  normalize(buf) {
    const channels = buf.numberOfChannels;
    let peak = 0;
    for (let c = 0; c < channels; c++) {
      const data = buf.getChannelData(c);
      for (let i = 0; i < data.length; i++) {
        const v = data[i] < 0 ? -data[i] : data[i];
        if (v > peak) peak = v;
      }
    }
    // Sudah penuh (atau buffer kosong) — tidak perlu disalin.
    if (peak <= 0 || peak >= 0.999) return buf;

    const out = this.ctx.createBuffer(channels, buf.length, buf.sampleRate);
    const gain = 1 / peak;
    for (let c = 0; c < channels; c++) {
      const src = buf.getChannelData(c);
      const dst = out.getChannelData(c);
      for (let i = 0; i < src.length; i++) dst[i] = src[i] * gain;
    }
    return out;
  }

  /**
   * Buat loop tanpa "klik" dengan crossfade destruktif.
   *
   * Cara kerja (F = panjang fade, D = durasi asli, L = D - F):
   *
   *   i <  F : out[i] = orig[i]   * sqrt(i/F)     <- materi awal, menguat
   *                   + orig[i+L] * sqrt(1 - i/F) <- materi akhir, melemah
   *   i >= F : out[i] = orig[i]
   *
   * Hasilnya panjang L, dan sambungan out[L-1] -> out[0] menjadi
   * orig[L-1] -> orig[L] — dua sampel yang memang berurutan di file asli.
   * Jadi tidak ada lompatan gelombang sama sekali.
   *
   * Kurva akar (equal-power), bukan linear, karena materi awal dan akhir tidak
   * saling berkorelasi — campuran linear akan terasa "mengecil" di tengah fade.
   *
   * Keuntungan dibanding fade saat runtime: hanya satu AudioBufferSourceNode
   * dengan loop = true, tanpa timer. Tidak ada risiko meleset saat tab
   * di-background atau frame drop.
   */
  makeSeamlessLoop(buf, fadeSeconds) {
    const sr = buf.sampleRate;
    const channels = buf.numberOfChannels;
    const total = buf.length;
    const F = Math.min(Math.floor(fadeSeconds * sr), Math.floor(total / 4));
    // Terlalu pendek untuk di-crossfade — pakai apa adanya.
    if (F < 64) return buf;

    const L = total - F;
    const out = this.ctx.createBuffer(channels, L, sr);

    for (let c = 0; c < channels; c++) {
      const src = buf.getChannelData(c);
      const dst = out.getChannelData(c);
      for (let i = 0; i < L; i++) dst[i] = src[i];
      for (let i = 0; i < F; i++) {
        const t = i / F;
        dst[i] = src[i] * Math.sqrt(t) + src[i + L] * Math.sqrt(1 - t);
      }
    }
    return out;
  }

  // -------------------------------------------------------------------------
  // EFEK SUARA
  // -------------------------------------------------------------------------

  /**
   * Bunyikan satu slot sekali.
   *
   * opts.volume     : 0..1, menimpa SFX_VOLUME[name]
   * opts.rate       : kecepatan putar (1 = normal)
   * opts.rateJitter : variasi acak +/- nilai ini, mis. 0.08 = +-8%
   * opts.gap        : jarak minimum antar bunyi slot yang sama (detik)
   */
  play(name, opts = {}) {
    if (!this.enabled || this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    // Cegah suara menumpuk terlalu rapat (mis. dua kaki mendarat bersamaan).
    const now = this.ctx.currentTime;
    const gap = opts.gap ?? 0.03;
    if (this.lastPlay[name] && now - this.lastPlay[name] < gap) return;
    this.lastPlay[name] = now;

    const buf = this.buffers[name];
    if (buf) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        let rate = opts.rate ?? 1;
        if (opts.rateJitter) {
          // Sedikit acak supaya pengulangan tidak terdengar seperti mesin.
          rate *= 1 + (Math.random() * 2 - 1) * opts.rateJitter;
        }
        if (rate !== 1) src.playbackRate.value = rate;
        const g = this.ctx.createGain();
        g.gain.value = opts.volume ?? SFX_VOLUME[name] ?? 0.7;
        src.connect(g).connect(this.master);
        src.start();
        return;
      } catch {
        /* jatuh ke fallback */
      }
    }
    this.synth(name);
  }

  // -------------------------------------------------------------------------
  // MUSIK LATAR
  // -------------------------------------------------------------------------

  /**
   * Putar musik latar.
   *
   * Idempoten: kalau track yang sama sudah berbunyi, tidak terjadi apa-apa.
   * Ini penting karena setiap scene memanggilnya di create() tanpa perlu tahu
   * scene mana yang aktif sebelumnya (overlay cerita menumpang di atas level).
   */
  playBgm(name = 'bgm_calm') {
    if (!this.enabled) return;
    if (this.bgmName === name && this.bgmSource) return;

    // JANGAN memanggil unlock() di sini. playBgm() dipanggil dari create()
    // setiap scene, termasuk Menu saat halaman baru dimuat — sebelum ada
    // gesture. Membuat AudioContext saat itu memicu peringatan autoplay
    // browser. Cukup simpan permintaannya; main.js memulai musik ini pada
    // interaksi pertama, dan decodeAll() memulainya lagi kalau buffer belum
    // siap saat itu.
    if (!this.unlocked) {
      this.pendingBgm = name;
      return;
    }

    if (!this.buffers[name]) {
      // Buffer belum siap (decode masih jalan) atau gagal.
      this.pendingBgm = name;
      return;
    }
    this.pendingBgm = null;
    this.startBgm(name);
  }

  /** Mulai satu track, crossfade dari track sebelumnya kalau ada. */
  startBgm(name) {
    if (!this.ctx || !this.master) return;

    // Cadangan kalau satu track gagal decode (mis. OGG tak didukung browser
    // lama): pakai track lain yang tersedia daripada diam total.
    let key = name;
    if (!this.buffers[key]) {
      if (key === 'bgm_calm' && this.buffers.bgm_level) key = 'bgm_level';
      else if (key === 'bgm_level' && this.buffers.bgm_calm) key = 'bgm_calm';
      else return;
    }
    if (this.bgmName === key && this.bgmSource) return;

    const oldSrc = this.bgmSource;
    const oldGain = this.bgmGain;

    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers[key];
      src.loop = true;

      const g = this.ctx.createGain();
      const target = BGM_VOLUME[key] ?? 0.5;
      const now = this.ctx.currentTime;
      // exponentialRamp tidak boleh mulai dari 0 — pakai 0.0001.
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(target, now + BGM_FADE);

      src.connect(g).connect(this.master);
      src.start();

      this.bgmSource = src;
      this.bgmName = key;
      this.bgmGain = g;
    } catch {
      return;
    }

    if (oldSrc && oldGain) {
      try {
        const now = this.ctx.currentTime;
        const og = oldGain.gain;
        og.cancelScheduledValues(now);
        og.setValueAtTime(Math.max(0.0001, og.value), now);
        og.exponentialRampToValueAtTime(0.0001, now + BGM_FADE);
        oldSrc.stop(now + BGM_FADE + 0.05);
      } catch {
        /* sumber lama mungkin sudah berhenti — abaikan */
      }
    }
  }

  /** Hentikan musik latar dengan fade-out. */
  stopBgm(ms = BGM_FADE * 1000) {
    this.pendingBgm = null;
    const src = this.bgmSource;
    const g = this.bgmGain;
    this.bgmSource = null;
    this.bgmName = null;
    this.bgmGain = null;
    if (!src || !this.ctx || !g) return;
    try {
      const now = this.ctx.currentTime;
      const dur = Math.max(0.02, ms / 1000);
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.stop(now + dur + 0.05);
    } catch {
      /* abaikan */
    }
  }

  // -------------------------------------------------------------------------
  // CADANGAN PROSEDURAL
  // -------------------------------------------------------------------------

  /**
   * Bunyi cadangan kalau file tidak ada / gagal decode.
   * Bukan aset: ini murni kode osilator, jadi tidak perlu kredit.
   */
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
      case 'click':
        tone(660, 0.05, 'square', 0.16, 520);
        break;
      case 'coin':
        tone(880, 0.07, 'square', 0.2);
        setTimeout(() => tone(1320, 0.1, 'square', 0.18), 70);
        break;
      default:
        break;
    }
  }

  // -------------------------------------------------------------------------
  // INTROSPEKSI (dipakai verify.mjs)
  // -------------------------------------------------------------------------

  /** Ringkasan keadaan audio — untuk pengujian otomatis. */
  stats() {
    const durations = {};
    for (const [name, buf] of Object.entries(this.buffers)) {
      durations[name] = +buf.duration.toFixed(2);
    }
    return {
      enabled: this.enabled,
      unlocked: this.unlocked,
      ready: this.ready,
      muted: this.muted,
      state: this.ctx ? this.ctx.state : null,
      masterGain: this.master ? +this.master.gain.value.toFixed(3) : null,
      buffers: Object.keys(this.buffers),
      durations,
      bgm: this.bgmName,
      bgmLooping: this.bgmSource ? this.bgmSource.loop : null,
    };
  }
}
