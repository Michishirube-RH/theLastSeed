// ===========================================================================
// GameState.js — satu objek tunggal untuk progres permainan.
// Sengaja TIDAK memakai localStorage (lihat spec §10).
// ===========================================================================

import { STATS } from './config.js';

export const GameState = {
  /** 'A' | 'B' | null — tunas yang tersisa dan dimainkan. */
  chosen: null,

  /** 'A' | 'B' | null — tunas yang dikorbankan menjadi jembatan. */
  sacrificed: null,

  /** Indeks level aktif di data/levels.js. */
  levelIndex: 0,

  /** Statistik pemain aktif. */
  get stats() {
    return this.chosen ? STATS[this.chosen] : STATS.default;
  },

  /** Jumlah kematian (dipakai untuk teks respawn & statistik ringan). */
  deaths: 0,

  /** Jembatan di stage 2 sudah dibangun? */
  bridgeBuilt: false,

  /** Cerita yang sudah pernah ditampilkan, supaya tidak muncul dua kali. */
  storySeen: {},

  reset() {
    this.chosen = null;
    this.sacrificed = null;
    this.levelIndex = 0;
    this.deaths = 0;
    this.bridgeBuilt = false;
    this.storySeen = {};
  },
};
