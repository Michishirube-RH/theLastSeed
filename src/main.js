import Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, DEPTH, PHYSICS } from './config.js';
import { SOUNDS } from './data/assets.js';
import BootScene from './scenes/BootScene.js';
import MenuScene from './scenes/MenuScene.js';
import StoryScene from './scenes/StoryScene.js';
import KakekScene from './scenes/KakekScene.js';
import BridgeBuildScene from './scenes/BridgeBuildScene.js';
import LevelScene from './scenes/LevelScene.js';
import ChoiceScene from './scenes/ChoiceScene.js';
import EndingScene from './scenes/EndingScene.js';
import { audio } from './ui/audioInstance.js';
import { GameState } from './GameState.js';

// Satu instance audio dipakai bersama semua scene (lihat ui/audioInstance.js).
export { audio };

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_W,
  height: GAME_H,
  backgroundColor: COLORS.skyTop,
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: PHYSICS.gravity },
      debug: false,
      fixedStep: true,
    },
  },
  scene: [
    BootScene,
    MenuScene,
    StoryScene,
    KakekScene,
    LevelScene,
    BridgeBuildScene,
    ChoiceScene,
    EndingScene,
  ],
};

const game = new Phaser.Game(config);

// Untuk keperluan pengujian otomatis (tidak memengaruhi gameplay).
window.__game = game;
window.__state = GameState;
// Instance audio yang SAMA dengan yang dipakai scene. Tanpa ini, verify.mjs
// yang meng-import ulang modul akan mendapat instance baru (modul terpisah),
// sehingga statusnya selalu tampak kosong.
window.__audio = audio;

// Tombol F = fullscreen (nyaman untuk PC).
window.addEventListener('keydown', (e) => {
  if (e.key === 'f' || e.key === 'F') {
    if (game.scale.isFullscreen) game.scale.stopFullscreen();
    else game.scale.startFullscreen();
  }
});

// --- Audio ---------------------------------------------------------------
// Semua file suara didaftarkan lebih dulu. register() hanya menyimpan URL;
// decode sebenarnya baru terjadi saat interaksi pertama (lihat unlock() di
// bawah) karena browser memblokir AudioContext sebelum ada gesture pengguna.
audio.registerAll(SOUNDS);

// Buka kunci audio pada interaksi pertama, lalu mulai musik yang tertunda
// (mis. bgm_calm yang sudah diminta MenuScene sebelum pemain menyentuh apa pun).
['pointerdown', 'keydown'].forEach((ev) =>
  window.addEventListener(
    ev,
    () => {
      audio.unlock();
      const pending = audio.pendingBgm;
      if (pending) audio.playBgm(pending);
    },
    { once: true }
  )
);

/**
 * Toast kecil di tengah-atas layar: "SUARA: MATI / NYALA".
 *
 * Dipasang di scene yang sedang aktif supaya ikut hilang saat pindah scene.
 * Kalau tidak ada scene aktif (mis. saat transisi), toast dilewati saja —
 * status bisu tetap tersimpan, jadi tidak ada informasi yang hilang.
 */
function showAudioToast(muted) {
  try {
    const scene = game.scene.getScenes(true)[0];
    if (!scene || !scene.add || !scene.scene.isActive()) return;

    const label = muted ? 'SUARA: MATI' : 'SUARA: NYALA';
    const t = scene.add
      .text(GAME_W / 2, 64, label, {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: muted ? '#ff9a8a' : '#b8f08a',
        backgroundColor: '#0d0904cc',
        padding: { x: 14, y: 7 },
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay + 10)
      .setScrollFactor(0);

    scene.tweens.add({
      targets: t,
      alpha: 0,
      delay: 900,
      duration: 300,
      onComplete: () => t.destroy(),
    });
  } catch {
    /* toast hanya hiasan — jangan sampai mengganggu permainan */
  }
}

// Tombol M = matikan/nyalakan suara. Pilihan disimpan di localStorage.
window.addEventListener('keydown', (e) => {
  if (e.key !== 'm' && e.key !== 'M') return;
  if (e.repeat) return;
  showAudioToast(audio.toggleMute());
});

export default game;
