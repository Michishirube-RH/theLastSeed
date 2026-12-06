// ===========================================================================
// story.js — semua teks cerita di satu tempat, supaya mudah diedit manusia.
// ===========================================================================

export const STORY = {
  title: 'TUNAS',
  subtitle: 'Kalah untuk Menang',

  intro: [
    'Dunia kami layu pelan-pelan.',
    'Sungai kering, pohon-pohon menghitam, dan tidak ada yang tahu kenapa.',
    'Lalu aku menemukan dua tunas kecil.',
    'Mereka bisa bergerak, dan mereka harapan terakhir kita.',
    'Semua bermula dari satu titik di puncak sana. Kami harus ke sana.',
  ],

  /**
   * Adegan Kakek di 1-1. Baris terakhir diucapkan Araksa
   * (lihat KakekScene.advance()).
   */
  kakek: [
    'Araksa. Dunia kita sedang membusuk, dan aku sudah terlalu tua untuk mendaki.',
    'Bawa dua biji ini. Mereka bukan benda biasa.',
    'Mereka hidup. Dan mereka akan menuntunmu ke titik pembusukan.',
    'Aku akan menjaganya. Sampai di puncak.',
  ],

  stage1End: [
    'Dua tunas, satu perjalanan.',
    'Kami berangkat bersama.',
  ],

  fall: 'Jurangnya terlalu lebar. Kami gagal. Dan sekarang aku harus memilih.',

  choose: 'Salah satu dari mereka menjadi jembatan, supaya yang lain bisa terus berjalan.',

  stage3Start: [
    'Tinggal satu.',
    'Aku akan menjaganya sampai akhir.',
  ],

  ending: 'Kadang kita harus kehilangan segalanya, supaya sesuatu yang baru bisa tumbuh.',

  closing: 'Terima kasih, Tunas.',

  endingA: [
    'Yang lincah memilih berhenti,',
    'supaya yang lain bisa berlari lebih jauh.',
  ],

  endingB: [
    'Yang paling sabar menunggu paling lama,',
    'lalu melepas semuanya juga.',
  ],

  respawnLines: ['Belum. Coba lagi.', 'Masih bertahan.', 'Satu langkah lagi.'],

  /** Nama layar, dipakai di HUD. */
  levelTitles: {
    '1-1': 'Langkah Pertama',
    '1-2': 'Jangan Tersentuh',
    '1-3': 'Lompatan Jauh',
    '2-1': 'Tanah yang Retak',
    '2-2': 'Jurang',
    '2-3': 'Menyeberang',
    '3-1': 'Tepi',
    '3-2': 'Naik',
    '3-3': 'Tembok',
    '3-4': 'Titik Pembusukan',
  },

  hints: {
    '1-1': 'Panah / A D untuk bergerak  •  Spasi untuk melompat',
    '1-2': 'Duri dan jurang membuatmu kembali ke awal layar',
    '1-3': 'Tahan tombol lompat untuk melompat lebih tinggi',
    '2-1': 'Naik pelan-pelan. Jangan menyentuh duri di bawah',
    '2-2': 'Sebuah jurang. Tidak ada jalan lain.',
    '2-3': 'Peti kayu akan runtuh setelah dipijak — jangan berlama-lama',
    '3-1': 'Setiap tunas punya jalannya sendiri',
    '3-2': 'Naik tangga platform. Duri di lantai menghukum kalau jatuh',
    '3-3': 'Peti runtuh dan papan bergerak. Pilih jalurmu',
    '3-4': 'Semua yang kau pelajari, di satu layar terakhir',
  },
};

/** Ambil satu baris teks respawn secara acak. */
export function randomRespawnLine() {
  const a = STORY.respawnLines;
  return a[Math.floor(Math.random() * a.length)];
}
