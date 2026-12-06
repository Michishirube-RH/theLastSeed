// ===========================================================================
// validate-levels.mjs — buktikan setiap layar bisa diselesaikan.
//
// Simulasi memakai fisika yang sama dengan game (gravitasi 1400, dt 1/60)
// dan STATS yang sama dari config.js.
//
// Aturan yang diperiksa:
//   1. Stage 1 & 2 sebelum pengorbanan  -> harus lolos dengan tunas DEFAULT
//   2. Stage 2 setelah jembatan (2-3)   -> harus lolos dengan A DAN B
//   3. Stage 3                          -> harus lolos dengan A DAN B
//   4. Layar jurang (2-2)               -> harus TIDAK bisa dilompati
//
// Cara pakai: node validate-levels.mjs
// ===========================================================================

import { LEVELS } from './src/data/levels.js';
import { STATS, PHYSICS } from './src/config.js';
import { TILE, ROWS, COLS } from './src/data/tileset.js';

const G = PHYSICS.gravity;
const DT = 1 / 60;
const BODY_W = 20;

/** Tinggi lompat maksimum & jarak datar, dihitung dari STATS. */
function jumpCaps(stats) {
  const v = Math.abs(stats.jump);
  const tUp = v / G;
  return {
    rise: (v * v) / (2 * G),
    dist: stats.speed * tUp * 2,
  };
}

const CAPS = {
  default: jumpCaps(STATS.default),
  A: jumpCaps(STATS.A),
  B: jumpCaps(STATS.B),
};

/**
 * Apakah dari permukaan A bisa mencapai permukaan B?
 * dx = celah horizontal yang harus dilewati (dikurangi lebar badan).
 * rise = selisih tinggi (positif = B lebih tinggi dari A).
 */
function reachable(a, b, stats) {
  const caps = jumpCaps(stats);

  // Tumpang tindih horizontal -> bisa jalan kaki.
  const overlap = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  if (overlap > 0) {
    const rise = a.y - b.y;
    if (rise <= 0) return true; // turun / sama rata
    return rise <= caps.rise;
  }

  // Ada celah.
  const dx = b.x0 > a.x1 ? b.x0 - a.x1 : a.x0 - b.x1;
  const gap = Math.max(0, dx - BODY_W);
  const rise = a.y - b.y;

  if (rise > caps.rise) return false; // terlalu tinggi
  if (gap > caps.dist) return false; // terlalu jauh

  // Cek gabungan: pada ketinggian `rise` di atas titik awal, apakah masih
  // punya sisa jarak horizontal? Pakai persamaan gerak.
  const v = Math.abs(stats.jump);
  // waktu saat mencapai ketinggian rise (akar persamaan y = v t - 0.5 g t^2)
  const disc = v * v - 2 * G * rise;
  if (disc < 0) return false;
  const tMax = (v + Math.sqrt(disc)) / G; // waktu terjauh pada ketinggian itu
  const maxDist = stats.speed * tMax;
  return gap <= maxDist;
}

/** Kumpulkan semua permukaan pijak dari grid + crumble + mover. */
function surfacesOf(level) {
  const out = [];
  const grid = level.tiles;

  // Platform kayu '-' (satu tile tebal di permukaan atas baris r).
  for (let r = 0; r < ROWS; r++) {
    let start = -1;
    for (let c = 0; c <= COLS; c++) {
      const isPlat = c < COLS && grid[r][c] === '-';
      if (isPlat && start < 0) start = c;
      if (!isPlat && start >= 0) {
        out.push({ x0: start * TILE, x1: c * TILE, y: r * TILE, kind: 'platform' });
        start = -1;
      }
    }
  }

  // Tanah '#' (permukaan atas baris tempat '#' berada).
  for (let r = 0; r < ROWS; r++) {
    let start = -1;
    for (let c = 0; c <= COLS; c++) {
      const isG = c < COLS && grid[r][c] === '#';
      if (isG && start < 0) start = c;
      if (!isG && start >= 0) {
        out.push({ x0: start * TILE, x1: c * TILE, y: r * TILE, kind: 'ground' });
        start = -1;
      }
    }
  }

  // Pilar '=' yang muncul DI ATAS baris 17 (jalur B di dasar jurang).
  for (let r = 0; r < ROWS - 1; r++) {
    let start = -1;
    for (let c = 0; c <= COLS; c++) {
      const isP = c < COLS && grid[r][c] === '=' && grid[r - 1] && grid[r - 1][c] !== '=';
      if (isP && start < 0) start = c;
      if (!isP && start >= 0) {
        out.push({ x0: start * TILE, x1: c * TILE, y: r * TILE, kind: 'pillar' });
        start = -1;
      }
    }
  }

  // Platform runtuh (bisa dipijak sebelum runtuh).
  for (const cr of level.crumbles || []) {
    out.push({
      x0: cr.c0 * TILE,
      x1: (cr.c1 + 1) * TILE,
      y: cr.r * TILE,
      kind: 'crumble',
    });
  }

  // Platform bergerak: jangkauan terjauhnya di kedua ujung rute.
  for (const mv of level.movers || []) {
    const w = (mv.c1 - mv.c0 + 1) * TILE;
    const base = mv.c0 * TILE;
    const d = mv.dist * TILE;
    if (mv.axis === 'x') {
      out.push({ x0: base - d, x1: base + w + d, y: mv.r * TILE, kind: 'mover' });
    } else {
      out.push({ x0: base, x1: base + w, y: mv.r * TILE - d, kind: 'mover' });
      out.push({ x0: base, x1: base + w, y: mv.r * TILE + d, kind: 'mover' });
    }
  }

  return out.sort((a, b) => a.x0 - b.x0 || a.y - b.y);
}

/** BFS dari spawn ke goal. */
function solvable(level, stats) {
  const surf = surfacesOf(level);
  const spawnX = level.spawn.c * TILE + TILE / 2;
  const spawnY = level.spawn.r * TILE;

  // Permukaan tempat spawn berdiri.
  const spawnSurf = surf.filter(
    (s) => spawnX >= s.x0 - TILE && spawnX <= s.x1 + TILE && Math.abs(s.y - spawnY) < 2
  );
  if (!spawnSurf.length) return { ok: false, reason: 'spawn tidak di atas permukaan' };

  const gx0 = level.goal.c * TILE;
  const gx1 = (level.goal.c + level.goal.w) * TILE;
  const gy0 = level.goal.r * TILE;
  const gy1 = (level.goal.r + level.goal.h) * TILE;

  // Goal tercapai kalau ada permukaan yang berada di dalam kotak goal
  // (pemain berdiri di sana dan menyentuh zona).
  const goalSurf = surf.filter((s) => s.x1 > gx0 && s.x0 < gx1 && s.y >= gy0 - 4 && s.y <= gy1 + TILE);

  const visited = new Set();
  const queue = [...spawnSurf];
  spawnSurf.forEach((s) => visited.add(s));

  while (queue.length) {
    const cur = queue.shift();
    for (const next of surf) {
      if (visited.has(next)) continue;
      if (reachable(cur, next, stats)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }

  const reached = goalSurf.some((s) => visited.has(s));
  return { ok: reached, visited: visited.size, total: surf.length };
}

// ---------------------------------------------------------------------------
let allOk = true;
const report = [];

for (const level of LEVELS) {
  // Tentukan tunas mana yang harus bisa menyelesaikan layar ini.
  //   stage 1, 2-1, 2-2  -> default (Araksa masih membawa dua tunas)
  //   2-3 dan seluruh stage 3 -> A dan B (salah satu tersisa)
  const isDefaultStage = level.stage === 1 || level.name === '2-1' || level.name === '2-2';
  const kinds = isDefaultStage ? ['default'] : ['A', 'B'];

  const row = { level: level.name, tunas: kinds.join('/') };

  if (level.pit) {
    // Jurang pengorbanan: MEMANG tidak bisa dilompati.
    const r = solvable(level, STATS.default);
    row.hasil = r.ok ? 'BISA DILOMPATI (salah!)' : 'JATUH (sesuai desain)';
    if (r.ok) allOk = false;
    report.push(row);
    continue;
  }

  const results = kinds.map((k) => ({ k, r: solvable(level, STATS[k]) }));
  const failed = results.filter((x) => !x.r.ok);
  row.hasil = failed.length
    ? `GAGAL: ${failed.map((x) => `${x.k} (${x.r.visited}/${x.r.total})`).join(', ')}`
    : 'OK';
  if (failed.length) allOk = false;
  report.push(row);
}

console.table(report);

// ---------------------------------------------------------------------------
console.log('\nKemampuan lompat (dihitung dari STATS + gravitasi 1400):');
console.log('  tunas    | naik        | jarak datar | speed | timer');
console.log('  ---------|-------------|-------------|-------|------');
for (const k of ['default', 'A', 'B']) {
  const c = CAPS[k];
  const st = STATS[k];
  console.log(
    `  ${k.padEnd(8)} | ${c.rise.toFixed(0).padStart(4)}px ${(c.rise / TILE).toFixed(1).padStart(4)}T | ` +
      `${c.dist.toFixed(0).padStart(5)}px ${(c.dist / TILE).toFixed(1).padStart(4)}T | ` +
      `${String(st.speed).padStart(5)} | ${st.witherTime}s`
  );
}

console.log('\nBatas desain yang dipakai (TILE = 30px):');
console.log('  default : naik <= 2T, celah <= 4T');
console.log('  A       : naik <= 3T, celah <= 6T');
console.log('  B       : naik <= 2T, celah <= 3T');

// ---------------------------------------------------------------------------
// PEMERIKSAAN TAMBAHAN: duri tidak boleh menempel di titik spawn.
//
// Kalau duri terlalu dekat, pemain mati tepat saat respawn dan terjebak dalam
// loop kematian tanpa bisa bergerak. Kejadian nyata: 3-3 dan 3-4 sempat
// seperti ini (24 kematian dalam 2 detik).
// ---------------------------------------------------------------------------
const SPAWN_SAFE_TILES = 2;
const spawnIssues = [];
for (const level of LEVELS) {
  const spawnX = level.spawn.c * TILE + TILE / 2;
  for (const h of level.hazards || []) {
    const hx = h.c * TILE + TILE / 2;
    const dist = Math.abs(hx - spawnX);
    if (dist < SPAWN_SAFE_TILES * TILE) {
      spawnIssues.push(
        `${level.name}: duri di kolom ${h.c} hanya ${dist}px dari spawn (minimal ${SPAWN_SAFE_TILES * TILE}px)`
      );
    }
  }
}

if (spawnIssues.length) {
  console.log('\n❌ DURI TERLALU DEKAT SPAWN:');
  spawnIssues.forEach((s) => console.log('   ' + s));
  allOk = false;
} else {
  console.log('\n✅ Tidak ada duri yang menempel di titik spawn.');
}

// ---------------------------------------------------------------------------
// PEMERIKSAAN MONSTER (Mushroom).
//
//   1. Monster boleh ada di SEMUA layar kecuali 2-2 (seluruh tengahnya jurang,
//      tidak ada tanah untuk berpijak).
//   2. Monster harus berdiri di atas tile padat ('#', '=', '-').
//   3. Monster minimal 2 tile dari spawn, supaya pemain tidak langsung mati
//      begitu respawn (sama seperti aturan duri di atas).
//   4. Rentang patroli tidak boleh melewati tepi platform — kalau tidak,
//      monster berjalan lalu jatuh ke jurang.
//   5. Rentang patroli tidak boleh menutupi zona goal.
//   6. Rentang patroli tidak boleh menyentuh rute papan bergerak.
// ---------------------------------------------------------------------------
const NO_MONSTER_LEVELS = new Set(['2-2']); // jurang pengorbanan
const monsterIssues = [];
let monsterCount = 0;
const monsterLevels = [];

const isSolid = (ch) => ch === '#' || ch === '=' || ch === '-';

for (const level of LEVELS) {
  const list = level.monsters || [];
  if (list.length && NO_MONSTER_LEVELS.has(level.name)) {
    monsterIssues.push(`${level.name}: monster tidak boleh ada di layar jurang ini`);
  }
  if (!list.length) continue;
  monsterLevels.push(level.name);

  const spawnX = level.spawn.c * TILE + TILE / 2;

  for (const m of list) {
    monsterCount++;

    // (2) berdiri di atas tile padat
    const below = level.tiles[m.r] ? level.tiles[m.r][m.c] : undefined;
    if (!isSolid(below)) {
      monsterIssues.push(
        `${level.name}: monster di (c${m.c}, r${m.r}) tidak berdiri di tile padat (dapat '${below}')`
      );
      continue;
    }

    // (3) jarak aman dari spawn
    const mx = m.c * TILE + TILE / 2;
    const dist = Math.abs(mx - spawnX);
    if (dist < SPAWN_SAFE_TILES * TILE) {
      monsterIssues.push(
        `${level.name}: monster di kolom ${m.c} hanya ${dist}px dari spawn (minimal ${SPAWN_SAFE_TILES * TILE}px)`
      );
    }

    // (4) rentang patroli harus di dalam platform yang sama
    const range = m.range ?? 2;
    const half = Math.max(0, range - 1) / 2;
    let lo = m.c - half;
    let hi = m.c + half;
    let left = m.c;
    while (left - 1 >= 0 && isSolid(level.tiles[m.r][left - 1])) left--;
    let right = m.c;
    while (right + 1 < COLS && isSolid(level.tiles[m.r][right + 1])) right++;
    lo = Math.max(lo, left);
    hi = Math.min(hi, right);
    if (hi < m.c || lo > m.c) {
      monsterIssues.push(
        `${level.name}: rentang patroli monster c${m.c} keluar dari platform c${left}-${right}`
      );
    }

    // (5) rentang patroli tidak boleh menutupi zona goal — kalau tidak,
    // pemain bisa mati tepat saat hendak menyentuh goal.
    const pMinX = lo * TILE;
    const pMaxX = (hi + 1) * TILE;
    const gx0 = level.goal.c * TILE;
    const gx1 = (level.goal.c + level.goal.w) * TILE;
    if (pMaxX > gx0 && pMinX < gx1) {
      monsterIssues.push(
        `${level.name}: patroli monster c${m.c} (x ${pMinX}-${pMaxX}) menutupi zona goal (x ${gx0}-${gx1})`
      );
    }

    // (6) rentang patroli tidak boleh menyentuh rute platform bergerak —
    // pemain yang berdiri di papan akan mati sebelum sempat mendarat.
    for (const mv of level.movers || []) {
      if (mv.r !== m.r) continue;
      const w = (mv.c1 - mv.c0 + 1) * TILE;
      const base = mv.c0 * TILE;
      const d = mv.dist * TILE;
      const mMinX = mv.axis === 'x' ? base - d : base;
      const mMaxX = mv.axis === 'x' ? base + w + d : base + w;
      if (pMaxX > mMinX && pMinX < mMaxX) {
        monsterIssues.push(
          `${level.name}: patroli monster c${m.c} (x ${pMinX}-${pMaxX}) bertabrakan dengan rute papan bergerak (x ${mMinX}-${mMaxX})`
        );
      }
    }
  }
}

if (monsterIssues.length) {
  console.log('\n❌ MASALAH MONSTER:');
  monsterIssues.forEach((s) => console.log('   ' + s));
  allOk = false;
} else {
  console.log(
    `\n✅ ${monsterCount} monster valid di ${monsterLevels.length} layar ` +
      `(${monsterLevels.join(', ')}; aman dari spawn, jurang, goal & papan bergerak).`
  );
}

console.log(
  allOk
    ? '\n✅ SEMUA LAYAR LOLOS untuk tunas yang berlaku di stage-nya.'
    : '\n❌ ADA LAYAR YANG TIDAK LOLOS.'
);
process.exit(allOk ? 0 : 1);
