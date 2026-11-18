import { GAME } from './config.js';
import { GameState } from './core/GameState.js';
import { SaveManager } from './core/SaveManager.js';
import { BootScene } from './scenes/BootScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { UIScene } from './scenes/UIScene.js';

const gameState = new GameState();
const saveManager = new SaveManager(gameState);
saveManager.load();
saveManager.startAutosave();

const container = document.getElementById('game-container');

const config = {
  type: Phaser.AUTO,
  parent: container,
  backgroundColor: '#16121F',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME.width,
    height: GAME.height,
  },
  render: {
    antialias: true,
    powerPreference: 'high-performance',
  },
  scene: [BootScene, BattleScene, UIScene],
  banner: false,
  audio: {
    noAudio: true,
  },
  callbacks: {
    preBoot: (game) => {
      game.registry.set('gameState', gameState);
      game.registry.set('saveManager', saveManager);
    },
  },
};

const game = new Phaser.Game(config);

// Dev/test access (also handy in the browser console)
window.Shatterborn = { game, gameState, saveManager };

// Prevent pull-to-refresh / page scroll stealing taps on mobile
document.addEventListener('touchmove', (e) => {
  if (e.target.closest('#game-container')) e.preventDefault();
}, { passive: false });

window.addEventListener('beforeunload', () => saveManager.save());

export { game, gameState, saveManager };
