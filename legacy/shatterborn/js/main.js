import { GAME } from './config.js';
import { GameState } from './core/GameState.js';
import { SaveManager } from './core/SaveManager.js';
import { createSystems } from './systems/GameSystems.js';
import { BootScene } from './scenes/BootScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { UIScene } from './scenes/UIScene.js';

const gameState = new GameState();
const saveManager = new SaveManager(gameState);
saveManager.load();
const systems = createSystems(gameState);

// Offline rewards from hero DPS before lastSaveAt is overwritten
const offlineReward = systems.offline.claim(
  systems.heroes.totalDps(systems.bonuses().heroMult),
  systems.bonuses().offlineMult,
);
systems.familiars.tryUnlockByStage();
systems.achievements.checkAll();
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
  fps: { target: 60, min: 30 },
  callbacks: {
    preBoot: (game) => {
      game.registry.set('gameState', gameState);
      game.registry.set('saveManager', saveManager);
      game.registry.set('systems', systems);
      game.registry.set('audio', systems.audio);
      if (offlineReward) game.registry.set('offlineReward', offlineReward);
    },
  },
};

const game = new Phaser.Game(config);
window.Shatterborn = { game, gameState, saveManager, systems };

document.addEventListener('touchmove', (e) => {
  if (e.target.closest('#game-container')) e.preventDefault();
}, { passive: false });

window.addEventListener('beforeunload', () => saveManager.save());

export { game, gameState, saveManager, systems };
