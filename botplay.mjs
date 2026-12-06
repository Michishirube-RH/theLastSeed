// Bot v5 — mengirim event keyboard SUNGGUHAN ke Phaser, tapi dijalankan
// DI DALAM halaman pada ~60fps.
//
// Kenapa: bot v3/v4 memakai Playwright untuk memutuskan lompat. Tiap keputusan
// butuh ~100ms bolak-balik, dan pada kecepatan 225px/s itu berarti pemain
// sudah bergerak ~22px sebelum bot bereaksi — cukup untuk melewati tepi
// platform. Itu keterbatasan BOT, bukan level.
//
// Bot ini mengirim KeyboardEvent asli ke window (jalur input yang sama dengan
// keyboard fisik: Phaser KeyboardPlugin mendengarkan window), jadi fisika,
// coyote time, dan jump buffer tetap diuji apa adanya.
import { chromium } from 'playwright';

const URL = 'http://127.0.0.1:5175/';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const errs = [];
p.on('pageerror', (e) => errs.push('ERR: ' + e.message));
p.on('console', (m) => m.type() === 'error' && errs.push('CERR: ' + m.text()));

await p.goto(URL, { waitUntil: 'networkidle' });
await p.waitForTimeout(2200);
await p.keyboard.press('Enter');
await p.waitForTimeout(1000);

// Tutup overlay cerita.
for (let i = 0; i < 16; i++) {
  const k = await p.evaluate(() =>
    window.__game.scene.scenes.filter((s) => s.scene.isActive()).map((s) => s.scene.key)
  );
  if (k.includes('Kakek')) {
    await p.evaluate(() => {
      const s = window.__game.scene.getScene('Kakek');
      // Scene bisa sudah "aktif" tapi create() belum selesai (box/camera belum
      // ada). Lewati saja; loop di luar akan mencoba lagi.
      if (!s || !s.box || !s.cameras || !s.cameras.main) return;
      if (s.done) return;
      s.phase = 'seeds';
      s.box.hide();
      s.finishSequence();
    });
    await p.waitForTimeout(700);
  } else if (k.includes('Story')) {
    await p.evaluate(() => {
      const s = window.__game.scene.getScene('Story');
      if (!s || !s.lines) return;
      s.lineIndex = s.lines.length;
      s.finish();
    });
    await p.waitForTimeout(520);
  } else break;
}

// ---------- Pasang utilitas bot di dalam halaman ----------
await p.evaluate(() => {
  const KEY = {
    right: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
    space: { key: ' ', code: 'Space', keyCode: 32 },
  };
  window.__key = (name, down) => {
    const k = KEY[name];
    window.dispatchEvent(
      new KeyboardEvent(down ? 'keydown' : 'keyup', {
        key: k.key,
        code: k.code,
        keyCode: k.keyCode,
        which: k.keyCode,
        bubbles: true,
      })
    );
  };

  /** Mulai level dari kondisi bersih. */
  window.__start = (name, tunas) => {
    const g = window.__game;
    window.__state.storySeen = { kakek: true, story1End: true, stage3Start: true, ending: true };
    window.__state.chosen = tunas;
    window.__state.sacrificed = tunas ? (tunas === 'A' ? 'B' : 'A') : null;
    window.__state.bridgeBuilt = true;
    for (const key of ['Ending', 'Story', 'Kakek', 'Choice']) {
      if (g.scene.isActive(key) || g.scene.isPaused(key)) g.scene.stop(key);
    }
    g.scene.stop('Level');
    g.scene.start('Level', { levelName: name });
  };

  /**
   * Satu langkah bot. Dipanggil tiap frame.
   * Mengembalikan status untuk dilaporkan ke Node.
   */
  window.__step = (name) => {
    const g = window.__game;
    const active = g.scene.scenes.filter((s) => s.scene.isActive()).map((s) => s.scene.key);
    const lv = g.scene.getScene('Level');
    const pl = lv && lv.player;

    // Catat lokasi tiap kematian (untuk diagnosa: kolom mana yang mematikan).
    if (window.__deaths === undefined) window.__deaths = [];
    if (window.__lastDeaths === undefined) window.__lastDeaths = window.__state.deaths;
    if (window.__state.deaths > window.__lastDeaths) {
      window.__deaths.push({
        col: Math.floor((window.__lastX || 0) / 30),
        x: window.__lastX || 0,
        y: window.__lastY || 0,
      });
      window.__lastDeaths = window.__state.deaths;
    }
    if (pl) {
      window.__lastX = Math.round(pl.x);
      window.__lastY = Math.round(pl.y);
    }

    const st = {
      active,
      level: lv ? lv.levelName : null,
      x: pl && pl.body ? Math.round(pl.x) : 0,
      y: pl && pl.body ? Math.round(pl.y) : 0,
      deaths: window.__state.deaths,
    };

    if (!pl || !pl.body || !lv.level) return st;

    const TILE = 30;
    const grid = lv.level.tiles;

    // Platform runtuh & papan bergerak TIDAK ada di grid, jadi harus
    // ditambahkan manual — kalau tidak, bot menganggap celah di bawahnya
    // sebagai jurang dan melompat buta (penyebab 3-1/3-3 gagal dengan B).
    const extra = [];
    for (const cr of lv.level.crumbles || []) {
      extra.push({ c0: cr.c0, c1: cr.c1, r: cr.r });
    }
    for (const mv of lv.level.movers || []) {
      // Posisi kolom mengikuti papan yang bergerak.
      const obj = (lv.movers || []).find((m) => m.axis === mv.axis && Math.abs(m.homeX - (mv.c0 * TILE + (mv.c1 - mv.c0 + 1) * TILE / 2)) < 1)
        || (lv.movers || [])[0];
      const cx = obj ? obj.x : mv.c0 * TILE;
      const c0 = Math.round((cx - obj.displayWidth / 2) / TILE);
      const c1 = Math.round((cx + obj.displayWidth / 2) / TILE) - 1;
      extra.push({ c0, c1, r: mv.r });
    }

    const solid = (c, r) => {
      if (r < 0 || r >= 18 || c < 0 || c >= 32) return false;
      const ch = grid[r][c];
      if (ch === '#' || ch === '=' || ch === '-') return true;
      // Platform dinamis: anggap padat hanya di barisnya.
      for (const e of extra) if (r === e.r && c >= e.c0 && c <= e.c1) return true;
      return false;
    };

    // -----------------------------------------------------------------
    // Permukaan pendaratan (untuk perencana lompat).
    // Satu run horizontal per baris; hanya sisi ATAS yang dihitung.
    // Baris 17 dilewati: itu isi tanah/dasar jurang, bukan tempat mendarat.
    // -----------------------------------------------------------------
    const surfaces = [];
    for (let r = 0; r < 17; r++) {
      for (let c = 0; c < 32; c++) {
        const ch = grid[r][c];
        const isSolid = ch === '#' || ch === '=' || ch === '-';
        if (!isSolid) continue;
        if (r > 0) {
          const up = grid[r - 1][c];
          if (up === '#' || up === '=' || up === '-') continue; // bukan sisi atas
        }
        let c2 = c;
        while (c2 + 1 < 32) {
          const nx = grid[r][c2 + 1];
          const upx = r > 0 ? grid[r - 1][c2 + 1] : '.';
          if (!(nx === '#' || nx === '=' || nx === '-')) break;
          if (upx === '#' || upx === '=' || upx === '-') break;
          c2++;
        }
        surfaces.push({ x0: c * TILE, x1: (c2 + 1) * TILE, y: r * TILE });
        c = c2;
      }
    }
    for (const e of extra) {
      surfaces.push({ x0: e.c0 * TILE, x1: (e.c1 + 1) * TILE, y: e.r * TILE });
    }

    /**
     * Simulasi satu lompatan dengan fisika yang sama dengan Player.js.
     * Mengembalikan permukaan pertama yang dipijak (atau null).
     */
    window.__simJump = (player, surfs, hold) => {
      const G = 1400;
      const DT = 1 / 60;
      const speed = player.stats.speed;
      const jumpV = -Math.abs(player.stats.jump);
      let x = player.x;
      let y = player.y;
      let vy = jumpV;
      let released = false;
      for (let t = 0; t < 1.6; t += DT) {
        if (!released && t * 1000 >= hold) {
          released = true;
          if (vy < 0) vy *= 0.45; // variable jump (sama dengan Player.js)
        }
        const prevY = y;
        x += speed * DT;
        vy = Math.min(vy + G * DT, 700);
        y += vy * DT;
        if (vy > 0) {
          for (const s of surfs) {
            if (x >= s.x0 - 2 && x <= s.x1 + 2 && prevY <= s.y + 1.5 && y >= s.y - 1.5) {
              return { hit: s, x, y: s.y };
            }
          }
        }
        if (y > 620) break;
      }
      return null;
    };

    /**
     * Pilih lama menahan spasi agar mendarat di platform berikutnya.
     *
     * Heuristik "lebar celah" saja tidak cukup untuk platform yang naik /
     * turun 1 tile: bot bisa melompat penuh lalu melewati platform kecil.
     * Di sini lompatan disimulasikan, lalu diambil hold terkecil yang
     * mendarat di permukaan berikutnya. Kalau hold lama sudah mendarat di
     * permukaan itu, tidak ada yang diubah (level lama tetap aman).
     */
    window.__planHold = (player, surfs, oldHold) => {
      const sx = player.x;
      const sy = player.y;

      // Permukaan berikutnya = yang paling dekat di depan (x0 > posisi kini)
      // DAN masih dalam jangkauan tinggi lompat (bukan balok langit-langit).
      // Permukaan tempat berdiri sekarang dilewati.
      const MAX_RISE = 130;
      let target = null;
      for (const s of surfs) {
        if (s.x0 <= sx + 8) continue;
        if (s.y < sy - MAX_RISE) continue; // terlalu tinggi untuk dijangkau
        if (Math.abs(s.y - sy) < 3 && sx >= s.x0 - 2 && sx <= s.x1 + 2) continue;
        if (!target || s.x0 < target.x0) target = s;
      }
      if (!target) return null;

      // Heuristik lama sudah benar -> jangan diubah.
      const old = window.__simJump(player, surfs, oldHold);
      if (old && old.hit === target) return null;

      let best = null;
      for (let hold = 60; hold <= 340; hold += 20) {
        const sim = window.__simJump(player, surfs, hold);
        if (sim && sim.hit === target && (!best || hold < best.hold)) {
          best = { hold, x: sim.x, y: target.y };
        }
      }
      return best;
    };

    const footRow = Math.round(pl.y / TILE);
    const onFloor = pl.onFloor;

    // --- 1. Jarak ke tepi platform di depan (celah) ---
    // Bot harus melompat dari TEPI platform, bukan dari tengahnya. Versi
    // sebelumnya melompat begitu ada celah dalam 96px — pada platform selebar
    // 90px itu berarti melompat tepat saat mendarat, lalu jatuh ke celah.
    let gapDist = 999;
    let gapStartCol = -1;
    for (let d = 1; d <= 4; d++) {
      const c = Math.floor((pl.x + d * TILE) / TILE);
      if (!solid(c, footRow) && !solid(c, footRow + 1)) {
        // Tepi platform = awal kolom kosong.
        gapDist = c * TILE - pl.x;
        gapStartCol = c;
        break;
      }
    }

    // Lebar celah (tile) -> menentukan kuat lompat. Lompat penuh selalu
    // melewati platform sempit (peti 2 tile di 3-3), jadi untuk celah pendek
    // bot harus menekan spasi sebentar saja (variable jump).
    let gapWidth = 0;
    if (gapStartCol >= 0) {
      let end = gapStartCol;
      while (end < 32 && !solid(end, footRow) && !solid(end, footRow + 1)) end++;
      gapWidth = end - gapStartCol;
    }

    // --- 2. Dinding rendah tepat di depan ---
    const col1 = Math.floor((pl.x + 22) / TILE);
    const wallAhead = solid(col1, footRow - 1);

    // --- 3. Platform di ATAS & di depan (untuk level panjat) ---
    // Jarak pandang 4 tile: kalau lompat terlalu dekat tepi platform, kepala
    // membentur sisi bawahnya lalu pemain jatuh (penyebab 3-2 macet di duri
    // bawah tangga). Lompat lebih awal supaya kaki sudah di atas platform.
    let aboveAhead = false;
    for (let d = 1; d <= 4; d++) {
      const c = Math.floor((pl.x + d * TILE) / TILE);
      for (let r = footRow - 1; r >= footRow - 3; r--) {
        if (solid(c, r) && !solid(c, r - 1)) aboveAhead = true;
      }
    }

    // --- 4. Duri di depan ---
    let spikeDist = 999;
    for (const h of lv.level.hazards || []) {
      const hx = h.c * TILE;
      if (hx > pl.x - 24) spikeDist = Math.min(spikeDist, hx - pl.x);
    }

    // --- 5. Platform runtuh di depan (jangan berhenti di atasnya) ---
    let crumbleAhead = false;
    for (const cr of lv.level.crumbles || []) {
      const x0 = cr.c0 * TILE;
      const x1 = (cr.c1 + 1) * TILE;
      if (x1 > pl.x - 10 && x0 < pl.x + 90) crumbleAhead = true;
    }

    // --- 6. Monster di depan (Mushroom) ---
    // Monster membunuh kalau disentuh dari samping, jadi bot harus melompat
    // saat monster sudah dekat. Kalau ternyata mendarat di atasnya, itu justru
    // stomp yang sah — jadi melompat selalu aman untuk kedua kasus.
    // Ambang 78 px = lebar badan monster (28) + lebar badan pemain (20) +
    // jarak aman; monster setinggi pemain, jadi tidak bisa dilangkahi.
    let monsterDist = 999;
    for (const mon of lv.monsters || []) {
      if (!mon.active || !mon.alive || mon.dying) continue;
      const dx = mon.x - pl.x;
      if (dx < -26) continue; // sudah terlewat
      // Hanya monster yang sebaris dengan kaki pemain (bukan yang di atas).
      if (Math.abs(mon.body.bottom - pl.y) > 34) continue;
      monsterDist = Math.min(monsterDist, dx);
    }

    const wantJump =
      onFloor &&
      (gapDist < 20 || wallAhead || aboveAhead || spikeDist < 60 || crumbleAhead ||
        monsterDist < 78);

    // Tahan lompat sesuai lebar celah, lalu lepas. Ini memakai variable jump
    // yang sama seperti pemain manusia: celah sempit = tap singkat.
    const now = performance.now();
    if (wantJump && now - (window.__lastJump || 0) > 330) {
      let hold = gapWidth <= 1 ? 150 : gapWidth === 2 ? 260 : 300;

      // Monster setinggi pemain: lompat pendek (150 ms) hanya naik ~67 px
      // sementara monster + badan pemain butuh ~76 px, sehingga kaki pemain
      // menyapu badan monster dan mati. Kalau penyebab lompatnya monster,
      // paksa lompat penuh — mendarat di atasnya justru stomp yang sah.
      if (monsterDist < 78) hold = 320;

      let plan = null;

      // Kalau ada permukaan berikutnya yang bisa dihitung, pakai hasil
      // simulasi lintasan supaya tidak melewati platform kecil / naik 1 tile.
      // Hanya aktif untuk 1-2: level lain sudah stabil dengan heuristik lama.
      if (window.__USE_PLAN) {
        plan = window.__planHold(pl, surfaces, hold);
        window.__lastPlan = plan;
        if (plan) hold = plan.hold;
      }

      window.__lastJump = now;
      window.__key('space', true);
      if (window.__TRACE) {
        window.__jumpLog.push({
          x: Math.round(pl.x),
          y: Math.round(pl.y),
          hold,
          plan: plan ? { hold: plan.hold, x: Math.round(plan.x), y: Math.round(plan.y) } : null,
          gap: Math.round(gapDist),
          gapWidth,
        });
      }
      setTimeout(() => window.__key('space', false), hold);
    }

    return st;
  };

  window.__pressRight = (down) => window.__key('right', down);
});

const levels = process.env.ONLY
  ? [process.env.ONLY]
  : ['1-1', '1-2', '1-3', '2-1', '2-3', '3-1', '3-2', '3-3', '3-4'];

async function playLevel(name, tunas) {
  await p.evaluate(({ n, t }) => window.__start(n, t), { n: name, t: tunas });
  await p.waitForTimeout(900);

  const startDeaths = await p.evaluate(() => window.__state.deaths);

  // Jalankan loop di dalam halaman: 60fps, tanpa latensi jaringan.
  const result = await p.evaluate(
    async ({ n, trace }) => {
      window.__TRACE = trace;
      // Perencana lintasan hanya untuk 1-2 (platform beda tinggi).
      // Level lain sudah stabil dengan heuristik lama; 3-2 gagal karena
      // alasan lain (duri di bawah platform panjang), bukan soal hold.
      window.__USE_PLAN = n === '1-2';
      window.__jumpLog = [];
      window.__deaths = [];
      window.__lastDeaths = window.__state.deaths;
      window.__pressRight(true);
      let maxX = 0;
      let reason = '';

      for (let i = 0; i < 900; i++) {
        const st = window.__step(n);
        maxX = Math.max(maxX, st.x);

        if (st.active.includes('Ending')) {
          reason = 'ENDING';
          break;
        }
        if (st.active.includes('Story') || st.active.includes('Kakek')) {
          const g = window.__game;
          if (g.scene.isActive('Story')) {
            const x = g.scene.getScene('Story');
            if (x && x.lines) {
              x.lineIndex = x.lines.length;
              x.finish();
            }
          }
          if (g.scene.isActive('Kakek')) {
            const x = g.scene.getScene('Kakek');
            // Scene bisa aktif tapi create() belum selesai (box/camera belum ada).
            if (x && x.box && x.cameras && x.cameras.main && !x.done) {
              x.phase = 'seeds';
              x.box.hide();
              x.finishSequence();
            }
          }
          await new Promise((r) => setTimeout(r, 260));
          continue;
        }
        if (st.level && st.level !== n) {
          reason = st.level;
          break;
        }
        await new Promise((r) => setTimeout(r, 16));
      }

      window.__pressRight(false);
      return { reason, maxX, trace: window.__jumpLog, deathsAt: window.__deaths };
    },
    { n: name, trace: !!process.env.TRACE }
  );

  const endDeaths = await p.evaluate(() => window.__state.deaths);
  return {
    name,
    tunas,
    reached: !!result.reason,
    reason: result.reason,
    maxX: result.maxX,
    deaths: endDeaths - startDeaths,
    deathsAt: result.deathsAt || [],
    trace: result.trace,
  };
}

const results = [];
for (const name of levels) {
  const tunas = name === '2-3' || name.startsWith('3-') ? 'A' : null;
  results.push(await playLevel(name, tunas));
}
for (const name of process.env.ONLY ? [] : ['2-3', '3-1', '3-2', '3-3', '3-4']) {
  results.push(await playLevel(name, 'B'));
}

console.log('level | tunas   | hasil            | x maks | mati');
console.log('------|---------|------------------|--------|-----');
let allPass = true;
for (const r of results) {
  if (!r.reached) allPass = false;
  console.log(
    `${r.name.padEnd(5)} | ${String(r.tunas || 'default').padEnd(7)} | ` +
      `${(r.reached ? 'LOLOS -> ' + r.reason : 'GAGAL').padEnd(16)} | ${String(r.maxX).padStart(6)} | ${r.deaths}`
  );
  // Kolom tempat kematian menumpuk -> penanda monster/duri yang terlalu kejam.
  if (r.deaths > 0 && r.deathsAt && r.deathsAt.length) {
    const hist = {};
    for (const d of r.deathsAt) hist[d.col] = (hist[d.col] || 0) + 1;
    const worst = Object.entries(hist).sort((a, b) => b[1] - a[1])[0];
    if (worst && worst[1] >= 3) {
      console.log(`      ! ${worst[1]} kematian di kolom ${worst[0]} (x=${worst[0] * 30})`);
    }
  }
  if (process.env.TRACE && (r.name === process.env.ONLY || r.name === '1-2') && r.trace) {
    console.log('  jump log:');
    for (const j of r.trace.slice(0, 40)) console.log('   ', JSON.stringify(j));
  }
}
console.log(
  allPass
    ? '\n✅ SEMUA LEVEL BISA DIMAINKAN DENGAN KEYBOARD (fisika asli)'
    : '\n❌ ADA LEVEL YANG TIDAK TERSELESAIKAN'
);
console.log('ERRORS:', errs.length);
errs.slice(0, 5).forEach((e) => console.log('  ' + e));
await b.close();
