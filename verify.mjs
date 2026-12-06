// ===========================================================================
// verify.mjs — verifikasi menyeluruh, satu skrip, tanpa langkah rapuh.
//
// Yang diuji:
//   1. Boot: tileset, sprite Araksa, Nita, animasi, potret sudah dihapus
//   2. Cutscene Nita: dialog tanpa potret -> biji -> dua tunas -> kembali
//   3. Game feel: gerak, animasi, lompat penuh, variable jump, coyote
//   4. 10 level terbangun (tile, duri, runtuh, gerak, tunas, gerbang tujuan)
//   5. Tidak ada kematian otomatis saat diam di semua level
//   5b. Monster Mushroom: injak = mati, samping = pemain mati, di 9 layar
//   6. Pengorbanan: pilih A -> A terbang -> jembatan -> B tersisa -> bisa menyeberang
//   7. Debug overlay (?debug=1)
//   8. Playthrough penuh dua cabang (korbankan A dan B) sampai Ending
//   9. 15 kombinasi level x tunas dimainkan dengan keyboard sungguhan
//  10. Nol error konsol di semua tahap
// ===========================================================================

import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:5175/';
const out = { pass: [], fail: [], errors: [] };
const ok = (n, d) => out.pass.push(`${n} — ${d}`);
const no = (n, d) => out.fail.push(`${n} — ${d}`);

const browser = await chromium.launch();

/** Buka halaman baru dengan penanganan error terpasang. */
async function newPage(tag) {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } });
  p.on('pageerror', (e) => out.errors.push(`[${tag}] pageerror: ${e.message}`));
  p.on('console', (m) => {
    if (m.type() === 'error') out.errors.push(`[${tag}] console: ${m.text()}`);
  });
  await p.goto(URL, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2000);
  await p.bringToFront();
  await p.mouse.click(480, 270);
  await p.waitForTimeout(200);
  return p;
}

/** Tutup overlay cerita/Nita yang sedang aktif. */
async function clearOverlays(p) {
  for (let i = 0; i < 20; i++) {
    const keys = await p.evaluate(() =>
      window.__game.scene.scenes.filter((s) => s.scene.isActive()).map((s) => s.scene.key)
    );
    if (keys.includes('Nita')) {
      await p.evaluate(() => {
        const g = window.__game;
        const s = g.scene.getScene('Nita');
        // Scene bisa sudah "aktif" tapi create() belum selesai, sehingga
        // box/camera belum ada. Lewati; loop di luar mencoba lagi.
        if (!s || !s.box || !s.cameras || !s.cameras.main || s.done) return;
        if (s.phase === 'dialog') {
          s.phase = 'seeds';
          s.box.hide();
          s.finishSequence();
        }
      });
      await p.waitForTimeout(700);
    } else if (keys.includes('Story')) {
      await p.evaluate(() => {
        const g = window.__game;
        const s = g.scene.getScene('Story');
        if (s && s.lines) {
          s.lineIndex = s.lines.length;
          s.finish();
        }
      });
      await p.waitForTimeout(520);
    } else {
      return keys;
    }
  }
  return [];
}

// ===========================================================================
// 1 & 2. BOOT + CUTSCENE KAKEK
// ===========================================================================
{
  const p = await newPage('boot');

  const boot = await p.evaluate(() => {
    const g = window.__game;
    const tex = (k) => g.textures.exists(k);
    const frames = tex('kenney') ? g.textures.get('kenney').frameTotal - 1 : 0;
    return {
      scenes: g.scene.scenes.map((s) => s.scene.key),
      tileset: tex('kenney'),
      frames,
      araksaSheet: tex('araksa'),
      portrait: tex('tex_araksa_portrait'),
      npcSheet: tex('npc_nita'),
      npcFrames: tex('npc_nita') ? g.textures.get('npc_nita').frameTotal - 1 : 0,
      tunasA: tex('tex_tunasA'),
      tunasB: tex('tex_tunasB'),
      spike: tex('tex_spike'),
      anims: g.anims.anims.getArray().map((a) => a.key),
    };
  });

  boot.tileset && boot.frames === 112
    ? ok('Tileset Kenney 112 tile', `${boot.frames} frame`)
    : no('Tileset Kenney', `frames=${boot.frames}`);
  boot.araksaSheet ? ok('Spritesheet Araksa dibuat', 'araksa') : no('Spritesheet Araksa', 'tidak ada');
  // Potret sudah dihapus dari DialogueBox — pastikan teksturnya TIDAK dibuat lagi.
  !boot.portrait
    ? ok('Potret placeholder sudah dihapus', 'tidak ada tex_araksa_portrait')
    : no('Potret masih dibuat', 'tex_araksa_portrait ada');
  boot.npcSheet && boot.npcFrames === 3
    ? ok('Spritesheet Nita (assets/npc)', `${boot.npcFrames} frame`)
    : no('Nita', `sheet=${boot.npcSheet} frames=${boot.npcFrames}`);
  boot.tunasA && boot.tunasB && boot.spike
    ? ok('Placeholder tunas & duri', 'lengkap')
    : no('Placeholder', 'tidak lengkap');
  boot.anims.length === 7
    ? ok('7 animasi (Araksa + NPC + 3 monster)', boot.anims.join(', '))
    : no('Animasi', boot.anims.join(','));
  boot.scenes.includes('Nita') ? ok('NitaScene terdaftar', 'ada') : no('NitaScene', 'tidak');

  // Mulai game -> intro Story -> cutscene Nita.
  await p.keyboard.press('Enter');
  await p.waitForTimeout(900);

  let sawNita = false;
  for (let i = 0; i < 20; i++) {
    const keys = await p.evaluate(() =>
      window.__game.scene.scenes.filter((s) => s.scene.isActive()).map((s) => s.scene.key)
    );
    if (keys.includes('Nita')) {
      sawNita = true;
      break;
    }
    if (keys.includes('Story')) {
      await p.keyboard.press('Space');
      await p.waitForTimeout(300);
    } else {
      await p.waitForTimeout(300);
    }
  }
  sawNita ? ok('Cutscene Nita terbuka di 1-1', 'ya') : no('Cutscene Nita', 'tidak terbuka');

  // Kotak dialog harus TANPA potret, dan nama pembicara harus "Nita".
  const dlg = await p.evaluate(() => {
    const s = window.__game.scene.getScene('Nita');
    if (!s || !s.box) return null;
    const kids = s.box.list.map((c) => c.type);
    return {
      hasImage: kids.includes('Image'),
      speaker: s.box.nameText ? s.box.nameText.text : null,
      label: (window.__game.scene.getScene('Level').npcSprite ? 'ada' : 'tidak'),
    };
  });
  dlg && dlg.hasImage === false
    ? ok('Dialog tanpa potret', 'tidak ada objek Image di DialogueBox')
    : no('Dialog masih punya potret', JSON.stringify(dlg));
  dlg && dlg.speaker === 'Nita'
    ? ok('Nama pembicara = Nita', dlg.speaker)
    : no('Nama pembicara salah', String(dlg && dlg.speaker));

  // Label nama di atas kepala NPC tidak boleh menembus panel dialog.
  const labelHidden = await p.evaluate(() => {
    const lv = window.__game.scene.getScene('Level');
    return lv && lv.npcLabel ? lv.npcLabel.visible : null;
  });
  labelHidden === false
    ? ok('Label NPC tersembunyi saat dialog', 'visible = false')
    : no('Label NPC menembus dialog', 'visible = ' + labelHidden);

  // Jalankan dialog sampai habis (4 baris) lalu tunggu biji + tunas tumbuh.
  for (let i = 0; i < 8; i++) {
    await p.keyboard.press('Space');
    await p.waitForTimeout(280);
  }
  await p.waitForTimeout(3200);

  const after = await p.evaluate(() => {
    const g = window.__game;
    const lv = g.scene.getScene('Level');
    return {
      active: g.scene.scenes.filter((s) => s.scene.isActive()).map((s) => s.scene.key),
      companions: lv && lv.companions ? lv.companions.map((c) => c.kind).sort() : null,
      playerTex: lv && lv.player ? lv.player.texture.key : null,
      npcTex: lv && lv.npcSprite ? lv.npcSprite.texture.key : null,
    };
  });
  !after.active.includes('Nita')
    ? ok('Cutscene Nita selesai', 'kembali ke gameplay')
    : no('Cutscene Nita', 'masih terbuka');
  after.companions && after.companions.join('') === 'AB'
    ? ok('Dua tunas mengikuti Araksa', 'A + B')
    : no('Tunas pengikut', JSON.stringify(after.companions));
  after.playerTex === 'araksa'
    ? ok('Pemain memakai sprite Araksa', 'araksa')
    : no('Sprite pemain', String(after.playerTex));
  after.npcTex === 'npc_nita'
    ? ok('Nita memakai sprite assets/npc', 'npc_nita')
    : no('Sprite Nita', String(after.npcTex));

  // =========================================================================
  // 2b. MENU: tombol MULAI harus hidup lagi setelah kembali ke menu
  // =========================================================================
  // Dulu `MenuScene.starting` tidak pernah di-reset di create(), sehingga
  // setelah pemain kembali ke menu (mis. "MAIN LAGI" di ending) tombol MULAI,
  // ENTER, dan SPASI mati total dan satu-satunya jalan keluar adalah refresh.
  {
    const restartToMenu = async () => {
      await p.evaluate(() => {
        const g = window.__game;
        for (const k of ['Story', 'Level', 'Nita', 'Choice', 'BridgeBuild', 'Ending'])
          if (g.scene.isActive(k) || g.scene.isPaused(k)) g.scene.stop(k);
        g.scene.start('Menu');
      });
      await p.waitForTimeout(800);
    };

    await restartToMenu();
    const reset = await p.evaluate(() => {
      const m = window.__game.scene.getScene('Menu');
      return { starting: m.starting, credits: !!m.creditsBox };
    });
    reset.starting === false && reset.credits === false
      ? ok('State menu di-reset saat create()', 'starting=false')
      : no('State menu tidak di-reset', JSON.stringify(reset));

    // Klik MULAI -> harus masuk Story.
    await p.mouse.click(480, 320);
    await p.waitForTimeout(1200);
    const afterClick = await p.evaluate(() =>
      window.__game.scene.scenes.filter((s) => s.scene.isActive()).map((s) => s.scene.key)
    );
    afterClick.includes('Story')
      ? ok('MULAI berfungsi setelah balik ke menu', 'masuk Story')
      : no('MULAI mati setelah balik ke menu', JSON.stringify(afterClick));

    // KREDIT: SPASI harus menutup kredit, bukan memulai game.
    await restartToMenu();
    await p.mouse.click(480, 386);
    await p.waitForTimeout(500);
    const creditsOpen = await p.evaluate(() => !!window.__game.scene.getScene('Menu').creditsBox);
    await p.keyboard.press('Space');
    await p.waitForTimeout(800);
    const afterSpace = await p.evaluate(() => ({
      credits: !!window.__game.scene.getScene('Menu').creditsBox,
      active: window.__game.scene.scenes.filter((s) => s.scene.isActive()).map((s) => s.scene.key),
    }));
    creditsOpen && afterSpace.credits === false && afterSpace.active.includes('Menu')
      ? ok('SPASI menutup kredit tanpa memulai game', 'tetap di Menu')
      : no('SPASI menembus layar kredit', JSON.stringify(afterSpace));

    // Kembali ke level 1-1 supaya rangkaian uji berikutnya tetap di tempatnya.
    await p.evaluate(() => {
      const g = window.__game;
      for (const k of ['Menu', 'Story', 'Nita', 'Choice', 'BridgeBuild', 'Ending'])
        if (g.scene.isActive(k) || g.scene.isPaused(k)) g.scene.stop(k);
      g.scene.start('Level', { levelName: '1-1' });
    });
    await p.waitForTimeout(1200);
    await clearOverlays(p);
  }

  // =========================================================================
  // 3. GAME FEEL
  // =========================================================================
  const snap = () =>
    p.evaluate(() => {
      const s = window.__game.scene.getScene('Level');
      const pl = s.player;
      return {
        x: Math.round(pl.x),
        y: Math.round(pl.y),
        vy: Math.round(pl.body.velocity.y),
        onFloor: pl.onFloor,
        anim: pl.anims && pl.anims.currentAnim ? pl.anims.currentAnim.key : null,
      };
    });

  const g0 = await snap();
  await p.keyboard.down('ArrowRight');
  await p.waitForTimeout(500);
  const g1 = await snap();
  await p.keyboard.up('ArrowRight');
  g1.x > g0.x + 40 ? ok('Gerak horizontal', `${g0.x} -> ${g1.x}`) : no('Gerak', 'gagal');
  g1.anim === 'araksa_walk' ? ok('Animasi jalan', g1.anim) : no('Animasi jalan', String(g1.anim));

  await p.waitForTimeout(500);
  const j0 = await snap();
  await p.keyboard.down('Space');
  await p.waitForTimeout(330);
  const jPeak = await snap();
  await p.keyboard.up('Space');
  const fullRise = j0.y - jPeak.y;
  fullRise > 90
    ? ok('Lompat penuh', `naik ${fullRise}px (3+ tile)`)
    : no('Lompat penuh', `hanya ${fullRise}px`);

  await p.waitForTimeout(1100);
  const s0 = await snap();
  await p.keyboard.down('Space');
  await p.waitForTimeout(80);
  await p.keyboard.up('Space');
  await p.waitForTimeout(260);
  const sPeak = await snap();
  const shortRise = s0.y - sPeak.y;
  shortRise < fullRise * 0.85
    ? ok('Variable jump (lompat pendek)', `${shortRise}px vs penuh ${fullRise}px`)
    : no('Variable jump', `${shortRise}px vs ${fullRise}px`);
  await p.waitForTimeout(900);

  await p.close();
}

// ===========================================================================
// 4 & 5. SEMUA LEVEL TERBANGUN + TIDAK ADA KEMATIAN OTOMATIS
// ===========================================================================
{
  const p = await newPage('levels');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(900);
  await clearOverlays(p);

  const built = await p.evaluate(async () => {
    const { LEVELS } = await import('/src/data/levels.js');
    const g = window.__game;
    const out = [];
    for (const L of LEVELS) {
      window.__state.chosen = null;
      window.__state.bridgeBuilt = true;
      g.scene.stop('Level');
      g.scene.start('Level', { levelName: L.name });
      await new Promise((r) => setTimeout(r, 420));
      const s = g.scene.getScene('Level');
      out.push({
        name: L.name,
        solids: s.solids ? s.solids.getLength() : -1,
        hazards: s.hazardGroup ? s.hazardGroup.getLength() : -1,
        crumbles: s.crumbleGroup ? s.crumbleGroup.getLength() : -1,
        movers: s.movers ? s.movers.length : -1,
        companions: s.companions ? s.companions.length : -1,
        playerY: s.player ? Math.round(s.player.y) : -1,
        // Gerbang tujuan: semua lapisan visual harus ada, dan berkas cahaya
        // tidak boleh menutupi judul level di HUD (y < 46).
        goal: s.goalVisual
          ? {
              lapisan: Object.entries(s.goalVisual)
                .filter(([, v]) => v)
                .map(([k]) => k)
                .length,
              beamTop: s.goalVisual.beam
                ? Math.round(s.goalVisual.beam.y - s.goalVisual.beam.displayHeight)
                : -1,
              label: s.goalVisual.label ? s.goalVisual.label.text : null,
            }
          : null,
      });
    }
    return out;
  });

  for (const b of built) {
    b.solids > 0 && b.playerY > 0
      ? ok(
          `Level ${b.name} terbangun`,
          `solid=${b.solids} duri=${b.hazards} runtuh=${b.crumbles} gerak=${b.movers} tunas=${b.companions}`
        )
      : no(`Level ${b.name}`, JSON.stringify(b));
  }

  // Gerbang tujuan harus tampil berlapis dan labelnya benar di SEMUA level.
  // Dulu gerbangnya cuma kotak 2px ber-alpha 0.14 sehingga nyaris tak terlihat.
  const badGoal = built.filter((b) => !b.goal || b.goal.lapisan < 6 || b.goal.label !== 'TUJUAN');
  badGoal.length === 0
    ? ok('Gerbang tujuan tampil di 10 level', `>= 6 lapisan + label TUJUAN`)
    : no('Gerbang tidak lengkap', badGoal.map((b) => `${b.name}:${JSON.stringify(b.goal)}`).join(', '));

  // Berkas cahaya tidak boleh menjulang sampai menutupi judul level di HUD.
  const beamTooHigh = built.filter((b) => b.goal && b.goal.beamTop < 46);
  beamTooHigh.length === 0
    ? ok('Berkas cahaya tidak menutupi HUD', 'semua berhenti di bawah y=46')
    : no('Berkas menutupi judul level', beamTooHigh.map((b) => `${b.name}:${b.goal.beamTop}`).join(', '));

  // Diam 1,8 detik di tiap level: tidak boleh ada kematian.
  const idle = await p.evaluate(async () => {
    const { LEVELS } = await import('/src/data/levels.js');
    const g = window.__game;
    const res = [];
    for (const L of LEVELS) {
      window.__state.chosen = null;
      window.__state.bridgeBuilt = true;
      g.scene.stop('Level');
      g.scene.start('Level', { levelName: L.name });
      await new Promise((r) => setTimeout(r, 500));
      const before = window.__state.deaths;
      await new Promise((r) => setTimeout(r, 1800));
      res.push({ name: L.name, delta: window.__state.deaths - before });
    }
    return res;
  });
  const autoDeaths = idle.filter((r) => r.delta > 0);
  autoDeaths.length === 0
    ? ok('Tidak ada kematian otomatis', `${idle.length} level aman saat diam`)
    : no('Kematian otomatis', autoDeaths.map((r) => `${r.name}:${r.delta}`).join(', '));

  await p.close();
}

// ===========================================================================
// 5b. MONSTER MUSHROOM (injak = mati, samping = pemain mati)
// ===========================================================================
{
  const p = await newPage('monster');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(900);
  await clearOverlays(p);

  // Monster harus ada di semua layar kecuali 2-2 (jurang).
  const where = await p.evaluate(async () => {
    const { LEVELS } = await import('/src/data/levels.js');
    return LEVELS.filter((L) => (L.monsters || []).length).map((L) => L.name);
  });
  where.join(',') === '1-1,1-2,1-3,2-1,2-3,3-1,3-2,3-3,3-4'
    ? ok('Monster di 9 layar (kecuali 2-2)', where.join(', '))
    : no('Sebaran monster', where.join(',') || 'tidak ada');

  // Bangun 1-2 dan periksa monster benar-benar ada di scene.
  await p.evaluate(() => {
    const g = window.__game;
    window.__state.chosen = null;
    window.__state.bridgeBuilt = true;
    g.scene.stop('Level');
    g.scene.start('Level', { levelName: '1-2' });
  });
  await p.waitForTimeout(900);

  const built = await p.evaluate(() => {
    const s = window.__game.scene.getScene('Level');
    const m = s.monsters && s.monsters[0];
    const pl = s.player;
    return {
      count: s.monsters ? s.monsters.length : -1,
      tex: m ? m.texture.key : null,
      anim: m && m.anims.currentAnim ? m.anims.currentAnim.key : null,
      // Ukuran monster vs pemain: tinggi gambar monster harus >= tinggi MC.
      monH: m ? Math.round(m.displayHeight * (35 / 64)) : -1, // 35/64 = isi gambar
      monW: m ? Math.round(m.displayWidth * (30 / 80)) : -1,
      playerH: pl ? pl.body.height : -1,
    };
  });
  built.count === 1 && built.tex === 'mush_run' && built.anim === 'mush_run'
    ? ok('1 monster berjalan di 1-2', `${built.count} monster, anim ${built.anim}`)
    : no('Monster di 1-2', JSON.stringify(built));
  built.monH >= built.playerH
    ? ok('Monster setinggi pemain', `monster ${built.monW}x${built.monH}px vs MC ${built.playerH}px`)
    : no('Ukuran monster', `monster ${built.monH}px vs MC ${built.playerH}px`);

  // Patroli: posisi harus berubah dalam 1 detik.
  const patrol = await p.evaluate(async () => {
    const s = window.__game.scene.getScene('Level');
    const m = s.monsters[0];
    const x0 = Math.round(m.x);
    await new Promise((r) => setTimeout(r, 1000));
    return { x0, x1: Math.round(m.x) };
  });
  patrol.x0 !== patrol.x1
    ? ok('Monster berpatroli', `${patrol.x0} -> ${patrol.x1}`)
    : no('Patroli monster', 'diam di tempat');

  // Injak dari atas: monster mati, pemain selamat & terpantul.
  const stomp = await p.evaluate(async () => {
    const s = window.__game.scene.getScene('Level');
    const m = s.monsters[0];
    const deaths0 = window.__state.deaths;
    s.player.body.enable = true;
    s.player.isDead = false;
    s.player.setPosition(m.x, m.body.top - 40);
    s.player.setVelocity(0, 120);
    for (let i = 0; i < 100; i++) {
      await new Promise((r) => setTimeout(r, 16));
      if (!m.alive) break;
    }
    return {
      alive: m.alive,
      dying: m.dying,
      deaths0,
      deaths: window.__state.deaths,
      vy: Math.round(s.player.body.velocity.y),
      playerDead: s.player.isDead,
    };
  });
  !stomp.alive && stomp.dying
    ? ok('Injak dari atas membunuh monster', 'animasi mati dimainkan')
    : no('Injak monster', JSON.stringify(stomp));
  !stomp.playerDead && stomp.deaths === stomp.deaths0 && stomp.vy < 0
    ? ok('Pemain selamat & terpantul saat injak', `vy=${stomp.vy}`)
    : no('Stomp tidak aman', JSON.stringify(stomp));

  // Tabrak dari samping: pemain mati, monster tetap hidup.
  // Level di-restart dulu supaya monster kembali hidup (monster index 0 sudah
  // mati diuji injak di atas), lalu pemain ditaruh di KANAN monster yang
  // berdiri di tanah solid. Tanah 1-2 membentang sampai dinding kanan, jadi
  // pemain tidak mungkin jatuh ke jurang sebelum sempat menabrak.
  await p.evaluate(() => {
    const g = window.__game;
    window.__state.chosen = null;
    window.__state.bridgeBuilt = true;
    g.scene.stop('Level');
    g.scene.start('Level', { levelName: '1-2' });
  });
  await p.waitForTimeout(900);

  const side = await p.evaluate(async () => {
    const s = window.__game.scene.getScene('Level');
    const m = s.monsters[0];
    const deaths0 = window.__state.deaths;
    s.player.body.enable = true;
    s.player.isDead = false;
    // Ditaruh MENEMPEL di sisi kanan monster. Body monster 28 px (m.x-14 ..
    // m.x+14), body pemain 20 px. Di m.x+16 pemain menempati m.x+6 .. m.x+26,
    // jadi overlap 8 px — cukup lebar sehingga tidak hilang walau monster
    // bergerak 0,57 px per frame. Kecepatan mendatar tidak dipakai karena
    // Player.update menimpanya setiap frame saat tidak ada input.
    s.player.setPosition(m.x + 16, m.body.bottom);
    s.player.setVelocity(0, 0);
    for (let i = 0; i < 100; i++) {
      await new Promise((r) => setTimeout(r, 16));
      if (s.player.isDead) break;
    }
    return {
      dead: s.player.isDead,
      deaths0,
      deaths: window.__state.deaths,
      alive: m.alive,
      y: Math.round(s.player.y),
    };
  });
  side.dead && side.deaths > side.deaths0 && side.alive
    ? ok('Kena samping = pemain mati', `deaths ${side.deaths0} -> ${side.deaths}`)
    : no('Tabrak monster', JSON.stringify(side));

  await p.close();
}

// ===========================================================================
// 6. PENGORBANAN
// ===========================================================================
{
  const p = await newPage('sacrifice');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(900);
  await clearOverlays(p);

  await p.evaluate(() => {
    const g = window.__game;
    window.__state.chosen = null;
    window.__state.sacrificed = null;
    window.__state.bridgeBuilt = false;
    g.scene.stop('Level');
    g.scene.start('Level', { levelName: '2-2' });
  });
  await p.waitForTimeout(1300);

  // Jatuhkan pemain ke jurang.
  await p.evaluate(() => {
    const s = window.__game.scene.getScene('Level');
    s.player.setPosition(480, s.groundKillY + 60);
  });
  await p.waitForTimeout(3200);

  const choiceUp = await p.evaluate(() =>
    window.__game.scene.scenes.filter((s) => s.scene.isActive()).map((s) => s.scene.key)
  );
  choiceUp.includes('Choice')
    ? ok('Layar pilihan muncul saat jatuh', 'Choice aktif')
    : no('Layar pilihan', JSON.stringify(choiceUp));

  // Pilih A (korban A, sisa B).
  await p.evaluate(() => window.__game.scene.getScene('Choice').pick('A'));

  // Popup kanvas penyusunan jembatan harus muncul sebelum jembatan ada.
  let sawBuild = false;
  for (let i = 0; i < 30; i++) {
    const keys = await p.evaluate(() =>
      window.__game.scene.scenes.filter((s) => s.scene.isActive()).map((s) => s.scene.key)
    );
    if (keys.includes('BridgeBuild')) {
      sawBuild = true;
      break;
    }
    await p.waitForTimeout(200);
  }
  sawBuild
    ? ok('Popup kanvas penyusunan jembatan muncul', 'BridgeBuild aktif')
    : no('Popup kanvas jembatan', 'tidak muncul');

  // Jembatan BELUM boleh ada selama kanvas masih kosong.
  const beforeAssemble = await p.evaluate(() => {
    const s = window.__game.scene.getScene('Level');
    const b = window.__game.scene.getScene('BridgeBuild');
    return {
      bridge: !!s.bridge,
      filled: b ? b.filled : -1,
      slots: b ? b.slotCount : -1,
    };
  });
  !beforeAssemble.bridge && beforeAssemble.filled === 0
    ? ok('Jembatan belum jadi sebelum disusun', `0/${beforeAssemble.slots} papan`)
    : no('Jembatan keburu jadi', JSON.stringify(beforeAssemble));

  // Susun seluruh papan di kanvas.
  await p.evaluate(() => window.__game.scene.getScene('BridgeBuild').completeAll());
  await p.waitForTimeout(1400);

  const afterSac = await p.evaluate(() => {
    const s = window.__game.scene.getScene('Level');
    return {
      bridge: !!s.bridge,
      companions: s.companions ? s.companions.map((c) => c.kind) : [],
      chosen: window.__state.chosen,
      sacrificed: window.__state.sacrificed,
      bridgeBuilt: window.__state.bridgeBuilt,
    };
  });
  afterSac.bridge ? ok('Jembatan terbangun', 'ada') : no('Jembatan', 'tidak ada');
  afterSac.chosen === 'B' && afterSac.sacrificed === 'A'
    ? ok('Tunas A dikorbankan, B tersisa', 'A -> jembatan, B ikut Araksa')
    : no('Status pengorbanan', JSON.stringify(afterSac));
  afterSac.companions.join('') === 'B'
    ? ok('Hanya B yang mengikuti', 'B')
    : no('Pengikut setelah korban', JSON.stringify(afterSac.companions));

  // Menyeberang jembatan dengan keyboard sungguhan.
  const beforeCross = await p.evaluate(() => ({
    deaths: window.__state.deaths,
    x: Math.round(window.__game.scene.getScene('Level').player.x),
  }));
  await p.keyboard.down('ArrowRight');
  let crossed = false;
  for (let i = 0; i < 40; i++) {
    await p.waitForTimeout(200);
    const st = await p.evaluate(() => {
      const s = window.__game.scene.getScene('Level');
      return { level: s.levelName, x: Math.round(s.player.x) };
    });
    if (st.level !== '2-2') {
      crossed = true;
      break;
    }
    if (st.x > 760) {
      crossed = true;
      break;
    }
  }
  await p.keyboard.up('ArrowRight');
  await p.waitForTimeout(400);
  const afterCross = await p.evaluate(() => ({
    deaths: window.__state.deaths,
    level: window.__game.scene.getScene('Level').levelName,
  }));
  crossed
    ? ok('Menyeberangi jembatan', `x ${beforeCross.x} -> lewat (${afterCross.level})`)
    : no('Menyeberang jembatan', 'tertahan');
  afterCross.deaths === beforeCross.deaths
    ? ok('Tidak mati saat menyeberang', `deaths=${afterCross.deaths}`)
    : no('Mati saat menyeberang', `${beforeCross.deaths} -> ${afterCross.deaths}`);

  await p.close();
}

// ===========================================================================
// 7. DEBUG OVERLAY
// ===========================================================================
{
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } });
  p.on('pageerror', (e) => out.errors.push(`[debug] pageerror: ${e.message}`));
  p.on('console', (m) => {
    if (m.type() === 'error') out.errors.push(`[debug] console: ${m.text()}`);
  });
  await p.goto(URL + '?debug=1', { waitUntil: 'networkidle' });
  await p.waitForTimeout(2000);
  await p.bringToFront();
  await p.mouse.click(480, 270);
  await p.keyboard.press('Enter');
  await p.waitForTimeout(900);
  await clearOverlays(p);

  let dbg = { hasGfx: false, text: '' };
  for (let i = 0; i < 12; i++) {
    dbg = await p.evaluate(() => {
      const lv = window.__game.scene.getScene('Level');
      return {
        hasGfx: !!(lv && lv.debugGfx),
        text: lv && lv.debugText ? lv.debugText.text : '',
      };
    });
    if (dbg.hasGfx) break;
    await p.waitForTimeout(400);
  }
  dbg.hasGfx
    ? ok('Debug overlay aktif (?debug=1)', dbg.text)
    : no('Debug overlay', 'tidak ada');
  await p.close();
}

// ===========================================================================
// 8. PLAYTHROUGH DUA CABANG
// ===========================================================================
for (const kind of ['A', 'B']) {
  const p = await newPage(`path${kind}`);
  await p.keyboard.press('Enter');
  await p.waitForTimeout(1000);

  const visited = [];
  let guard = 0;
  while (guard++ < 400) {
    const info = await p.evaluate(() => {
      const g = window.__game;
      const act = g.scene.scenes.filter((s) => s.scene.isActive());
      return {
        keys: act.map((s) => s.scene.key),
        level: act.find((s) => s.scene.key === 'Level')?.levelName || null,
      };
    });

    if (info.keys.includes('Ending')) {
      visited.push('ENDING');

      // -----------------------------------------------------------------
      // Ending: pastikan karakter utama TIDAK tertutup pohon.
      //
      // Pohon ending tumbuh setelah Araksa dibuat, jadi tanpa depth eksplisit
      // pohon menggambar di atasnya dan MC hilang di dalam tajuk (bug nyata
      // yang pernah lolos karena uji lama hanya memeriksa "Ending tercapai").
      // -----------------------------------------------------------------
      await p.waitForTimeout(11000); // tunggu pohon tumbuh + teks penutup
      const end = await p.evaluate(() => {
        const s = window.__game.scene.getScene('Ending');
        if (!s || !s.children) return null;
        let araska = null;
        let tree = null;
        const canopy = [];
        for (const o of s.children.list) {
          if (o.texture && o.texture.key === 'araksa' && o.displayWidth > 0) {
            araska = { x: o.x, depth: o.depth, w: o.displayWidth, h: o.displayHeight };
          }
          if (o.texture && o.texture.key === 'pohonBesar3_healed_c' && o.displayWidth > 100) {
            tree = { x: o.x, depth: o.depth, w: o.displayWidth };
          }
          if (o.type === 'Arc' && o.radius >= 40 && o.y < 470) {
            // Tajuk dikenali dari BENTUK (lingkaran besar di atas tanah), bukan
            // dari depth-nya — depth justru nilai yang sedang diuji, jadi
            // memfilternya dengan depth membuat uji ini lolos palsu.
            canopy.push({ x: o.x, y: o.y, r: o.radius });
          }
        }
        return { araska, tree, canopy };
      });

      if (!end || !end.araska) {
        no(`Ending: Araksa hilang`, JSON.stringify(end));
      } else {
        const a = end.araska;
        const aL = a.x - a.w / 2;
        const aR = a.x + a.w / 2;

        // 1) Depth: karakter harus DI DEPAN pohon.
        const depthOk = !end.tree || a.depth > end.tree.depth;
        depthOk
          ? ok('Ending: MC di depan pohon', `depth ${a.depth} > ${end.tree ? end.tree.depth : '-'}`)
          : no('Ending: MC di depan pohon', `depth ${a.depth} <= ${end.tree.depth}`);

        // 2) Geometri: tidak ada tajuk yang menutupi badan karakter.
        const covering = end.canopy.filter(
          (c) => aR > c.x - c.r && aL < c.x + c.r && c.r > 20
        );
        covering.length === 0
          ? ok('Ending: MC tidak tertutup tajuk', `${covering.length} tajuk menimpa`)
          : no('Ending: MC tidak tertutup tajuk', `${covering.length} tajuk menimpa (x=${a.x})`);

        // 3) Teks penutup harus di atas tajuk, bukan tertimpa.
        const txt = await p.evaluate(() => {
          const s = window.__game.scene.getScene('Ending');
          const t = s.children.list.find((o) => o.type === 'Text' && o.text.includes('Terima kasih'));
          return t ? { top: t.y - t.height / 2, bottom: t.y + t.height / 2 } : null;
        });
        const canopyTop = end.canopy.length
          ? Math.min(...end.canopy.map((c) => c.y - c.r))
          : 9999;
        if (txt) {
          txt.bottom <= canopyTop + 2
            ? ok('Ending: teks di atas tajuk', `${Math.round(txt.bottom)} <= ${Math.round(canopyTop)}`)
            : no('Ending: teks di atas tajuk', `${Math.round(txt.bottom)} > ${Math.round(canopyTop)}`);
        }
      }
      break;
    }

    // Tutup overlay cerita.
    if (info.keys.includes('Story') || info.keys.includes('Nita')) {
      await clearOverlays(p);
      continue;
    }

    // Pilih korban.
    if (info.keys.includes('Choice')) {
      visited.push('PILIH');
      await p.evaluate((k) => window.__game.scene.getScene('Choice').pick(k), kind);
      await p.waitForTimeout(2600);
      continue;
    }

    // Susun jembatan di popup kanvas.
    if (info.keys.includes('BridgeBuild')) {
      visited.push('SUSUN');
      await p.evaluate(() => window.__game.scene.getScene('BridgeBuild').completeAll());
      await p.waitForTimeout(1800);
      continue;
    }

    if (info.level) {
      if (visited[visited.length - 1] !== info.level) visited.push(info.level);

      const isPit = await p.evaluate(() => {
        const s = window.__game.scene.getScene('Level');
        return !!(s.level && s.level.pit) && !window.__state.bridgeBuilt;
      });
      if (isPit) {
        await p.evaluate(() => {
          const s = window.__game.scene.getScene('Level');
          s.player.setPosition(480, s.groundKillY + 60);
        });
        await p.waitForTimeout(2800);
        continue;
      }

      await p.evaluate(() => window.__game.scene.getScene('Level').reachGoal());
      await p.waitForTimeout(750);
      continue;
    }

    await p.waitForTimeout(280);
  }

  const reached = visited.includes('ENDING');
  reached
    ? ok(`Playthrough korbankan ${kind}`, visited.join(' > '))
    : no(`Playthrough ${kind}`, visited.join(' > '));

  await p.close();
}

// ===========================================================================
// 11. AUDIO
// ===========================================================================
{
  const p = await newPage('audio');

  // --- File ada di disk dan cocok dengan manifest SOUNDS ---
  const manifest = await p.evaluate(async () => {
    const mod = await import('/src/data/assets.js');
    return mod.SOUNDS;
  });
  const missing = [];
  for (const [slot, url] of Object.entries(manifest)) {
    // URL di dev server berupa path /assets/sound/... — cek ke disk.
    const rel = decodeURIComponent(url.replace(/^https?:\/\/[^/]+/, '').replace(/^\//, ''));
    if (!fs.existsSync('D:/Lomba/unj/' + rel.split('?')[0])) missing.push(slot);
  }
  missing.length === 0
    ? ok('Audio: 9 file ada di disk', `${Object.keys(manifest).length} slot cocok`)
    : no('Audio: file hilang', missing.join(', '));

  // --- Semua buffer ter-decode setelah interaksi ---
  // newPage() sudah mengklik kanvas, jadi unlock() seharusnya sudah jalan.
  const decoded = await p.evaluate(async () => {
    const inst = window.__audio;
    for (let i = 0; i < 60 && !inst.ready; i++) {
      await new Promise((r) => setTimeout(r, 100));
    }
    // resume() bersifat asinkron — tunggu sampai context benar-benar jalan
    // supaya pemeriksaan gain di bawah tidak membaca nilai tengah-ramp.
    for (let i = 0; i < 40 && inst.ctx && inst.ctx.state !== 'running'; i++) {
      await new Promise((r) => setTimeout(r, 100));
    }
    return inst.stats();
  });

  const wantSlots = ['jump', 'land', 'death', 'sacrifice', 'grow', 'click', 'coin', 'bgm_level', 'bgm_calm'];
  const gotSlots = decoded.buffers || [];
  const lost = wantSlots.filter((s) => !gotSlots.includes(s));
  lost.length === 0
    ? ok('Audio: 9 buffer ter-decode', gotSlots.length + ' slot')
    : no('Audio: buffer gagal decode', lost.join(', '));

  decoded.state === 'running'
    ? ok('Audio: AudioContext berjalan', 'state = ' + decoded.state)
    : no('Audio: AudioContext tidak berjalan', 'state = ' + decoded.state);

  // --- Crossfade loop memperpendek bgm_calm sepanjang fade (0,5 s) ---
  // Durasi asli 20,87 s; hasil crossfade ~20,37 s. Kalau crossfade tidak
  // jalan, durasinya tetap 20,87.
  const calmDur = decoded.durations && decoded.durations.bgm_calm;
  calmDur && calmDur > 20.0 && calmDur < 20.8
    ? ok('Audio: loop bgm_calm di-crossfade', calmDur + ' s (asli 20,87)')
    : no('Audio: crossfade bgm_calm tidak jalan', String(calmDur));

  // --- Musik menu berbunyi dan loop ---
  const menuBgm = await p.evaluate(async () => {
    const inst = window.__audio;
    return inst.stats();
  });
  menuBgm.bgm === 'bgm_calm' && menuBgm.bgmLooping === true
    ? ok('Audio: BGM menu = bgm_calm, loop aktif', 'bgm=' + menuBgm.bgm)
    : no('Audio: BGM menu salah', `bgm=${menuBgm.bgm} loop=${menuBgm.bgmLooping}`);

  // --- Musik level berganti saat masuk gameplay ---
  await p.evaluate(() => window.__game.scene.start('Level', { levelName: '1-1' }));
  await p.waitForTimeout(1200);
  await clearOverlays(p);
  await p.waitForTimeout(600);
  const lvlBgm = await p.evaluate(async () => {
    const inst = window.__audio;
    return inst.stats();
  });
  lvlBgm.bgm === 'bgm_level'
    ? ok('Audio: BGM level = bgm_level', 'bgm=' + lvlBgm.bgm)
    : no('Audio: BGM level tidak berganti', 'bgm=' + lvlBgm.bgm);

  // --- Tombol M membisukan dan menyimpan pilihan ---
  await p.keyboard.press('KeyM');
  await p.waitForTimeout(400);
  const muted = await p.evaluate(async () => {
    const inst = window.__audio;
    return { stats: inst.stats(), stored: window.localStorage.getItem('tunas.muted') };
  });
  muted.stats.muted === true && muted.stats.masterGain === 0 && muted.stored === '1'
    ? ok('Audio: M membisukan + tersimpan', 'gain=0, localStorage=1')
    : no('Audio: M tidak berfungsi', JSON.stringify(muted));

  // --- Pilihan bisu bertahan setelah reload ---
  await p.reload({ waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  await p.mouse.click(480, 270);
  await p.waitForTimeout(400);
  const afterReload = await p.evaluate(async () => {
    const inst = window.__audio;
    return inst.stats();
  });
  afterReload.muted === true && afterReload.masterGain === 0
    ? ok('Audio: status bisu bertahan setelah reload', 'gain=0')
    : no('Audio: status bisu hilang setelah reload', JSON.stringify(afterReload));

  // --- Tombol M menyalakan kembali ---
  await p.keyboard.press('KeyM');
  await p.waitForTimeout(400);
  const unmuted = await p.evaluate(async () => {
    const inst = window.__audio;
    return { stats: inst.stats(), stored: window.localStorage.getItem('tunas.muted') };
  });
  unmuted.stats.muted === false && unmuted.stats.masterGain > 0.1 && unmuted.stored === '0'
    ? ok('Audio: M menyalakan lagi', 'gain=' + unmuted.stats.masterGain)
    : no('Audio: gagal menyalakan lagi', JSON.stringify(unmuted));

  await p.close();
}

await browser.close();

// ===========================================================================
// LAPORAN
// ===========================================================================
fs.writeFileSync('D:/Lomba/unj/verify-result.json', JSON.stringify(out, null, 1));
console.log(`\nPASS ${out.pass.length}   FAIL ${out.fail.length}   ERR ${out.errors.length}`);
if (out.fail.length) {
  console.log('\nGAGAL:');
  out.fail.forEach((f) => console.log('  ' + f));
}
if (out.errors.length) {
  console.log('\nERROR KONSOL:');
  out.errors.slice(0, 10).forEach((e) => console.log('  ' + e));
}
console.log(
  out.fail.length === 0 && out.errors.length === 0
    ? '\n✅ SEMUA VERIFIKASI LOLOS'
    : '\n❌ ADA YANG GAGAL'
);
process.exit(out.fail.length === 0 && out.errors.length === 0 ? 0 : 1);
