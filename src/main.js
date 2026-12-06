import Phaser from 'phaser';
import { GAME_W, GAME_H, COLORS, PHYSICS } from './config.js';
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

// Tombol F = fullscreen (nyaman untuk PC).
window.addEventListener('keydown', (e) => {
  if (e.key === 'f' || e.key === 'F') {
    if (game.scale.isFullscreen) game.scale.stopFullscreen();
    else game.scale.startFullscreen();
  }
});

// Buka kunci audio pada interaksi pertama.
['pointerdown', 'keydown'].forEach((ev) =>
  window.addEventListener(ev, () => audio.unlock(), { once: true })
);

export default game;
