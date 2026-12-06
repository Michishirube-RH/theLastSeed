// ===========================================================================
// levels.js — 10 layar permainan sebagai data.
//
// SATU layar = SATU tantangan. LevelScene generik membaca data ini.
// JANGAN membuat satu scene per layar.
//
// ---------------------------------------------------------------------------
// FORMAT
// ---------------------------------------------------------------------------
//   id, stage    : pengenal & nomor stage (1..3, menentukan background)
//   name, hint   : label HUD & kunci teks petunjuk di story.js
//   tiles        : grid 18 baris x 32 kolom (TILE = 30px)
//                  '#' tanah permukaan (berumput)   '=' tanah polos
//                  '-' platform kayu                '.' kosong
//   spawn / goal : koordinat GRID { c: kolom, r: baris }
//                  r = 16 berarti kaki di y = 480 (permukaan tanah)
//   hazards      : duri { c, r } — duri berdiri di ATAS baris r
//   monsters     : monster Mushroom { c, r, range, speed } — dibunuh HANYA
//                  dengan diinjak dari atas; kena samping = mati.
//                  `range` = lebar patroli dalam TILE, `speed` = px/detik.
//   crumbles     : platform runtuh { c0, c1, r }
//   movers       : platform bergerak { c0, c1, r, axis, dist, speed }
//   decor        : dekorasi belakang (tidak menabrak)
//   npc          : tokoh non-pemain (Kakek)
//   pit          : jurang pengorbanan (jatuh -> ChoiceScene)
//   bridgeSpan   : [kolomKiri, kolomKanan] titik jembatan
//   dual         : layar punya jalur ganda untuk tunas A dan B
//
// ---------------------------------------------------------------------------
// BATAS LOMPAT (TILE = 30px, gravitasi 1400)
// ---------------------------------------------------------------------------
//   Tunas default : naik maks 2 tile (60px),  celah aman 4 tile (120px)
//   Tunas A       : naik maks 3 tile (90px),  celah aman 6 tile (180px)
//   Tunas B       : naik maks 2 tile (60px),  celah aman 3 tile ( 90px)
//
// Stage 1 & 2 sebelum pengorbanan memakai statistik default. Setelah itu
// statistik tunas yang tersisa dipakai, jadi semua celah <= 3 tile dan
// tanjakan <= 2 tile supaya tunas B juga bisa lewat.
//
// Layar bertanda `dual` menyediakan dua jalur:
//   Jalur A (r13) : platform kayu, celah 4-5 tile, tanjakan 3 tile.
//   Jalur B (r16) : pilar pendek di dasar jurang, celah 1-2 tile.
// Jarak vertikal 3 tile (90px) dipilih sengaja: tinggi badan pemain 30px,
// jadi kepala tunas B tidak pernah membentur platform jalur A.
// ===========================================================================

const COLS = 32;
const ROWS = 18;

/** Ubah 18 string ASCII menjadi grid 2 dimensi (validasi lebar tiap baris). */
function rows(list) {
  if (list.length !== ROWS) {
    throw new Error(`tiles harus ${ROWS} baris, dapat ${list.length}`);
  }
  return list.map((s, i) => {
    if (s.length !== COLS) {
      throw new Error(`baris ${i} harus ${COLS} kolom, dapat ${s.length}`);
    }
    return s.split('');
  });
}

export const LEVELS = [
  {
    id: '1-1', stage: 1, name: '1-1', hint: '1-1',
    next: '1-2',
    note: 'Intro desa: datar, Kakek di tengah, tanpa bahaya.',
    spawn: { c: 3, r: 16 },
    goal: { c: 29, r: 13, w: 2, h: 3 },
    tiles: rows([
      '................................', // 0
      '................................', // 1
      '................................', // 2
      '................................', // 3
      '................................', // 4
      '................................', // 5
      '................................', // 6
      '........----...----.............', // 7
      '................................', // 8
      '.....----..----...----..........', // 9
      '......----...----...----.---....', // 10
      '................................', // 11
      '................................', // 12
      '................................', // 13
      '................................', // 14
      '................................', // 15
      '################################', // 16
      '================================', // 17
    ]),
    decor: [
      { tex: 'c_rumah', c: 7, r: 16 },
      { tex: 'c_pohon2', c: 21, r: 16 },
      { tex: 'c_pohon1', c: 27, r: 16 },
    ],
    // Satu monster pengenalan, sengaja SETELAH Kakek (c16) dan jauh dari goal
    // (c29-30). Tanah 1-1 seluruhnya padat, jadi tidak ada risiko jatuh.
    monsters: [
      { c: 23, r: 16, range: 3, speed: 30 },
    ],
    npc: { type: 'kakek', c: 16, r: 16 },
    onEnter: 'kakek',
  },
  {
    // REVISI 1-2 — "Panjat Sawah" (layout bertingkat, ruang terbuka).
    //
    // Dinding, balok langit-langit, dan tiang gantung lama dihapus: itu balok
    // hias yang tidak pernah dipijak. Yang tersisa hanya papan yang benar-benar
    // dipakai untuk bermain, jadi layar terasa terbuka.
    //
    // Jalur memanjat (naik-turun, bukan jalan datar):
    //   tanah -> A (r15) -> B (r13) -> C (r11) -> D (r9) -> E (r12) -> tanah.
    // Tiap lompatan naik <= 2 tile dan celah <= 2 tile (di bawah batas
    // default 3,7 tile naik / 6 tile celah).
    // Duri: tepi tanah awal (c6) dan dasar jurang (c24-25). Tidak ada mekanik
    // baru.
    id: '1-2', stage: 1, name: '1-2', hint: '1-2',
    next: '1-3',
    note: 'Sawah terbuka: panjat papan bertingkat, duri di tepi & dasar jurang.',
    spawn: { c: 2, r: 16 },
    goal: { c: 28, r: 13, w: 2, h: 3 },
    tiles: rows([
      '................................', // 0
      '................................', // 1
      '................................', // 2
      '.............----.----..........', // 3
      '................................', // 4
      '.........----.........----......', // 5
      '................................', // 6
      '.....----.................----..', // 7
      '................................', // 8
      '.----.............###...........', // 9
      '................................', // 10
      '...............##...............', // 11
      '......................##........', // 12
      '...........###....##............', // 13
      '................................', // 14
      '........##..###.................', // 15
      '#######...................######', // 16
      '=======.................========', // 17
    ]),
    hazards: [
      { c: 6, r: 16 },  // tepi tanah awal (sebelum lompat pertama)
      { c: 24, r: 17 }, // deret duri di dasar jurang terakhir
      { c: 25, r: 17 },
    ],
    // Monster Mushroom: berpatroli di tanah, dibunuh HANYA dengan diinjak.
    //
    // Monster di papan D (r9) DIHAPUS: papan itu dipanjat dari bawah, dan
    // monster setinggi pemain tidak mungkin diinjak dari bawah — kepala Araksa
    // membentur badannya sebelum sempat mendarat. Papannya juga hanya 90 px,
    // tidak cukup untuk melompati. Jadi monster ditaruh di tanah lapang yang
    // didekati dari samping.
    monsters: [
      { c: 26, r: 16, range: 2, speed: 34 }, // tanah akhir, sebelum goal c28-29
    ],
    backdrop: 'farm', // latar 100% tile Kenney (lihat LevelScene.buildFarmBackdrop)
    decor: [
      // Pohon PNG lama sengaja tidak dipakai di 1-2; pohon mati Kenney sudah
      // menjadi bagian dari backdrop.
    ],
  },
  {
    id: '1-3', stage: 1, name: '1-3', hint: '1-3',
    next: '2-1',
    note: 'Celah 3 tile berulang: variable jump + coyote time.',
    spawn: { c: 1, r: 16 },
    goal: { c: 29, r: 13, w: 2, h: 3 },
    tiles: rows([
      '................................', // 0
      '................................', // 1
      '................................', // 2
      '.......---.........---..........', // 3
      '................................', // 4
      '..........---...---.............', // 5
      '................................', // 6
      '......---............---........', // 7
      '................................', // 8
      '......---....---................', // 9
      '---.---.............---.---.....', // 10
      '................................', // 11
      '................................', // 12
      '................................', // 13
      '................................', // 14
      '........---...---...---.........', // 15
      '#####.....................######', // 16
      '=====.....................======', // 17
    ]),
    hazards: [
      { c: 27, r: 16 },
    ],
    // Tanah 1-3 hanya di c0-4 (kiri) dan c26-31 (kanan). Tanah kanan sudah
    // dipakai duri c27 + goal c29-30, jadi monster ditaruh di tanah kiri yang
    // lapang. c4 berjarak 3 tile dari spawn c1 — di atas batas aman 2 tile.
    monsters: [
      { c: 4, r: 16, range: 2, speed: 30 },
    ],
    decor: [
      { tex: 'c_pohon2', c: 30, r: 16 },
    ],
  },
  {
    id: '2-1', stage: 2, name: '2-1', hint: '2-1',
    next: '2-2',
    note: 'Platform bertingkat naik 2 tile per undakan, duri di bawah.',
    spawn: { c: 2, r: 16 },
    goal: { c: 28, r: 7, w: 2, h: 3 },
    tiles: rows([
      '................................', // 0
      '................................', // 1
      '................................', // 2
      '............----....----........', // 3
      '................................', // 4
      '...................----.........', // 5
      '................................', // 6
      '...............----....----.....', // 7
      '................................', // 8
      '...----....----.................', // 9
      '.......----..........----..----.', // 10
      '................................', // 11
      '...............----.............', // 12
      '................................', // 13
      '.........----...................', // 14
      '................................', // 15
      '################################', // 16
      '================================', // 17
    ]),
    hazards: [
      { c: 14, r: 16 },
      { c: 20, r: 16 },
      { c: 26, r: 16 },
    ],
    // Dua monster di tanah, di sela-sela duri c14/c20/c26. Patroli sengaja
    // tidak menyentuh duri maupun goal (c28-29).
    monsters: [
      { c: 6, r: 16, range: 3, speed: 32 },
      { c: 23, r: 16, range: 2, speed: 32 },
    ],
    decor: [
      { tex: 'c_pohon1', c: 4, r: 16 },
      { tex: 'c_rumah', c: 24, r: 16 },
    ],
    onEnter: 'story1End',
  },
  {
    id: '2-2', stage: 2, name: '2-2', hint: '2-2',
    next: '2-3',
    note: 'Jurang 18 tile: mustahil dilompati. Jatuh -> pengorbanan.',
    spawn: { c: 2, r: 16 },
    goal: { c: 28, r: 13, w: 2, h: 3 },
    tiles: rows([
      '................................', // 0
      '................................', // 1
      '................................', // 2
      '................................', // 3
      '................................', // 4
      '................................', // 5
      '................................', // 6
      '................................', // 7
      '................................', // 8
      '................................', // 9
      '................................', // 10
      '................................', // 11
      '................................', // 12
      '................................', // 13
      '................................', // 14
      '................................', // 15
      '#######..................#######', // 16
      '=======..................=======', // 17
    ]),
    pit: true,
    bridgeSpan: [7, 25],
    wither: false,
  },
  {
    id: '2-3', stage: 2, name: '2-3', hint: '2-3',
    next: '3-1',
    note: 'Setelah jembatan: platform runtuh pertama, celah 1 tile.',
    spawn: { c: 2, r: 16 },
    goal: { c: 28, r: 13, w: 2, h: 3 },
    tiles: rows([
      '................................', // 0
      '................................', // 1
      '................................', // 2
      '.............----...............', // 3
      '................................', // 4
      '........----.....----...........', // 5
      '................................', // 6
      '............----........----....', // 7
      '....................----........', // 8
      '......----........----..........', // 9
      '..----............----.----.....', // 10
      '................................', // 11
      '................................', // 12
      '................................', // 13
      '................................', // 14
      '................................', // 15
      '#########.........##############', // 16
      '=========.........==============', // 17
    ]),
    crumbles: [
      { c0: 10, c1: 12, r: 16 },
      { c0: 14, c1: 16, r: 16 },
    ],
    // Monster di tanah solid: c8 (kiri, jauh dari spawn c2 dan dari celah peti
    // runtuh c10-16) dan c21 (kanan, setelah semua peti runtuh).
    //
    // c6 TERLALU DEKAT ke celah: pemain mendarat dari lompatan panjang lalu
    // langsung menabrak monster yang sedang berjalan ke arahnya (terukur 13
    // kematian dalam 5 sesi bot vs 0 tanpa monster). c8 memberi jarak aman.
    monsters: [
      { c: 8, r: 16, range: 2, speed: 32 },
      { c: 21, r: 16, range: 3, speed: 32 },
    ],
    decor: [
      { tex: 'c_pohon1', c: 4, r: 16 },
    ],
  },
  {
    id: '3-1', stage: 3, name: '3-1', hint: '3-1',
    next: '3-2',
    note: 'Platform bergerak. Atas (r13) untuk A, pilar bawah untuk B.',
    spawn: { c: 2, r: 16 },
    goal: { c: 29, r: 13, w: 2, h: 3 },
    tiles: rows([
      '................................', // 0
      '................................', // 1
      '................................', // 2
      '.........----.....----..........', // 3
      '................................', // 4
      '................----............', // 5
      '................................', // 6
      '............----....----........', // 7
      '................................', // 8
      '......----......................', // 9
      '..----...................---....', // 10
      '................................', // 11
      '................................', // 12
      '........----.....---....----....', // 13
      '................................', // 14
      '................................', // 15
      '######======.==..===....=====###', // 16
      '============.==..===....========', // 17
    ]),
    movers: [
      { c0: 21, c1: 22, r: 16, axis: 'x', dist: 2, speed: 40 },
    ],
    // Monster di tanah kiri (c8) dan kanan (c26). Kanan sengaja c26: rute
    // papan bergerak c21-22 mencapai x=750, sedangkan patroli c26 mulai di
    // x=780 — jadi pemain yang masih berdiri di papan tidak tersentuh.
    monsters: [
      { c: 8, r: 16, range: 3, speed: 32 },
      { c: 26, r: 16, range: 2, speed: 34 },
    ],
    decor: [
      { tex: 'c_pohonBesar3', c: 4, r: 16 },
      { tex: 'c_tali3', c: 28, r: 16 },
    ],
    onEnter: 'stage3Start',
    dual: true,
  },
  {
    id: '3-2', stage: 3, name: '3-2', hint: '3-2',
    next: '3-3',
    note: 'Pendakian tangga 5 undakan; duri di lantai menghukum jatuh.',
    spawn: { c: 2, r: 16 },
    goal: { c: 27, r: 9, w: 2, h: 2 },
    tiles: rows([
      '................................', // 0
      '................................', // 1
      '................................', // 2
      '................................', // 3
      '................................', // 4
      '...................----.........', // 5
      '................................', // 6
      '...............----....----.....', // 7
      '................................', // 8
      '..----.....----.................', // 9
      '.......----.....................', // 10
      '..........................----..', // 11
      '.....................----.......', // 12
      '................----............', // 13
      '...........----.................', // 14
      '......----......................', // 15
      '################################', // 16
      '================================', // 17
    ]),
    hazards: [
      { c: 8, r: 16 },
      { c: 16, r: 16 },
      { c: 24, r: 16 },
    ],
    // Monster di sela duri: c5 (antara spawn c2 dan duri c8) dan c12 (antara
    // duri c8 dan c16). Patroli 2-3 tile, tidak menyentuh duri mana pun.
    monsters: [
      { c: 5, r: 16, range: 3, speed: 32 },
      { c: 12, r: 16, range: 3, speed: 32 },
    ],
    decor: [
      { tex: 'c_pohonBesar3', c: 3, r: 16 },
      { tex: 'c_kayu3', c: 30, r: 16 },
    ],
  },
  {
    id: '3-3', stage: 3, name: '3-3', hint: '3-3',
    next: '3-4',
    note: 'Gabungan runtuh + bergerak. Jalur ganda seperti 3-1.',
    spawn: { c: 2, r: 16 },
    goal: { c: 29, r: 13, w: 2, h: 3 },
    tiles: rows([
      '................................', // 0
      '................................', // 1
      '................................', // 2
      '.........----.....----..........', // 3
      '................................', // 4
      '................----............', // 5
      '................................', // 6
      '............----....----........', // 7
      '................................', // 8
      '......----......................', // 9
      '..----...................---....', // 10
      '................................', // 11
      '................................', // 12
      '........----.....--.....----....', // 13
      '................................', // 14
      '................................', // 15
      '######======............=====###', // 16
      '============............========', // 17
    ]),
    crumbles: [
      { c0: 13, c1: 14, r: 16 },
      { c0: 17, c1: 18, r: 16 },
    ],
    movers: [
      { c0: 20, c1: 22, r: 16, axis: 'x', dist: 2, speed: 45 },
    ],
    // Monster di tanah solid kiri (c7) & kanan (c28).
    //
    // c27 TERLALU DEKAT dengan tempat mendarat dari papan bergerak c20-22:
    // pemain melompat dari papan lalu mendarat tepat di depan monster yang
    // berjalan ke arahnya (terukur 17 kematian di kolom 26). c28 memberi
    // ruang pendaratan, dan masih 1 tile dari goal c29-30.
    monsters: [
      { c: 7, r: 16, range: 3, speed: 30 },
      { c: 28, r: 16, range: 1, speed: 34 },
    ],
    decor: [
      { tex: 'c_pohonBesar3', c: 30, r: 16 },
    ],
    dual: true,
  },
  {
    id: '3-4', stage: 3, name: '3-4', hint: '3-4',
    next: null,
    note: 'Campuran semua rintangan, ditutup platform datar untuk ending.',
    spawn: { c: 1, r: 16 },
    goal: { c: 27, r: 13, w: 2, h: 3 },
    tiles: rows([
      '................................', // 0
      '................................', // 1
      '................................', // 2
      '........----....----............', // 3
      '................................', // 4
      '...................---..........', // 5
      '................................', // 6
      '...............----.............', // 7
      '................................', // 8
      '...........----.........--......', // 9
      '----.......----.---.............', // 10
      '................................', // 11
      '................................', // 12
      '................................', // 13
      '................................', // 14
      '...........----.----............', // 15
      '#####...................########', // 16
      '=====...................========', // 17
    ]),
    crumbles: [
      { c0: 7, c1: 9, r: 16 },
    ],
    movers: [
      { c0: 20, c1: 22, r: 16, axis: 'x', dist: 1, speed: 35 },
    ],
    // Monster di tanah kanan, sebelum goal c27-28.
    //
    // c25 TERLALU DEKAT dengan tempat mendarat dari papan bergerak c20-22
    // (rute sampai x=720): pemain mendarat lalu langsung menabrak monster
    // (terukur 3 kematian di kolom 24). c26 memberi ruang pendaratan.
    monsters: [
      { c: 26, r: 16, range: 1, speed: 34 },
    ],
    decor: [
      { tex: 'c_pohonBesar3', c: 26, r: 16 },
      { tex: 'c_tali3', c: 5, r: 16 },
    ],
    onEnter: 'ending',
  },
];

/** Cari indeks level berdasarkan nama. */
export function levelIndexByName(name) {
  return LEVELS.findIndex((l) => l.name === name);
}

/** Ambil level berdasarkan nama (null kalau tidak ada). */
export function levelByName(name) {
  return LEVELS.find((l) => l.name === name) || null;
}
