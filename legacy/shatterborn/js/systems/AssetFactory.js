import { COLORS } from '../config.js';
import { themeBackgroundKey } from '../data/themes.js';

/** Texture keys used by battle / UI. */
export const ASSET_MANIFEST = {
  backgrounds: [
    { key: 'bg-arena', path: 'assets/backgrounds/bg-arena.jpg' },
    { key: 'bg-frost', path: 'assets/backgrounds/bg-frost.jpg' },
    { key: 'bg-infernal', path: 'assets/backgrounds/bg-infernal.jpg' },
    { key: 'bg-cursed', path: 'assets/backgrounds/bg-cursed.jpg' },
    { key: 'bg-toxic', path: 'assets/backgrounds/bg-toxic.jpg' },
    { key: 'bg-ruins', path: 'assets/backgrounds/bg-ruins.jpg' },
    { key: 'bg-celestial', path: 'assets/backgrounds/bg-celestial.jpg' },
    { key: 'bg-throne', path: 'assets/backgrounds/bg-throne.jpg' },
    { key: 'bg-castle', path: 'assets/backgrounds/bg-castle.jpg' },
    { key: 'bg-swamp', path: 'assets/backgrounds/bg-swamp.jpg' },
  ],
  sprites: [
    { key: 'player', path: 'assets/characters/player.png' },
    { key: 'monster-crawler', path: 'assets/monsters/crawler_v3.png' },
    { key: 'monster-wolf', path: 'assets/monsters/wolf_v3.png' },
    { key: 'monster-slime', path: 'assets/monsters/slime_v3.png' },
    { key: 'monster-spider', path: 'assets/monsters/spider_v3.png' },
    { key: 'monster-stalker', path: 'assets/monsters/stalker_v3.png' },
    { key: 'monster-skeleton', path: 'assets/monsters/skeleton_v3.png' },
    { key: 'monster-frost_wolf', path: 'assets/monsters/frost_wolf_v3.png' },
    { key: 'monster-ash_imp', path: 'assets/monsters/ash_imp_v3.png' },
    { key: 'boss-crystal', path: 'assets/bosses/crystal-titan_v3.png' },
    { key: 'hero-aldric', path: 'assets/heroes/aldric.png' },
    { key: 'hero-nyx', path: 'assets/heroes/nyx.png' },
    { key: 'hero-seraphina', path: 'assets/heroes/seraphina.png' },
    { key: 'hero-morvain', path: 'assets/heroes/morvain.png' },
    { key: 'hero-kaelen', path: 'assets/heroes/kaelen.png' },
    { key: 'hero-aurelia', path: 'assets/heroes/aurelia.png' },
    { key: 'hero-draven', path: 'assets/heroes/draven.png' },
    { key: 'hero-eryndor', path: 'assets/heroes/eryndor.png' },
    { key: 'slash', path: 'assets/effects/slash.png' },
    { key: 'ui-coin', path: 'assets/ui/coin.png' },
    { key: 'ui-panel', path: 'assets/ui/panel.png' },
    { key: 'weapon-sword', path: 'assets/weapons/sword.png' },
    { key: 'weapon-greatsword', path: 'assets/weapons/greatsword.png' },
    { key: 'weapon-daggers', path: 'assets/weapons/daggers.png' },
    { key: 'weapon-staff', path: 'assets/weapons/staff.png' },
    { key: 'weapon-scythe', path: 'assets/weapons/scythe.png' },
    { key: 'weapon-bow', path: 'assets/weapons/bow.png' },
    { key: 'weapon-warhammer', path: 'assets/weapons/warhammer.png' },
    { key: 'weapon-gauntlets', path: 'assets/weapons/gauntlets.png' },
    { key: 'weapon-grimoire', path: 'assets/weapons/grimoire.png' },
    { key: 'weapon-chainblade', path: 'assets/weapons/chainblade.png' },
    { key: 'weapon-voidblade', path: 'assets/weapons/voidblade.png' },
    { key: 'item-helmet', path: 'assets/items/helmet.png' },
    { key: 'item-chestplate', path: 'assets/items/chestplate.png' },
    { key: 'item-gloves', path: 'assets/items/gloves.png' },
    { key: 'item-boots', path: 'assets/items/boots.png' },
    { key: 'item-ring', path: 'assets/items/ring.png' },
    { key: 'item-amulet', path: 'assets/items/amulet.png' },
    { key: 'item-artifact', path: 'assets/items/artifact.png' },
    { key: 'item-relic', path: 'assets/items/relic.png' },
    { key: 'nav-battle', path: 'assets/ui/nav-battle.png' },
    { key: 'nav-heroes', path: 'assets/ui/nav-heroes.png' },
    { key: 'nav-relics', path: 'assets/ui/nav-relics.png' },
    { key: 'nav-skills', path: 'assets/ui/nav-skills.png' },
    { key: 'nav-more', path: 'assets/ui/nav-more.png' },
  ],
};

export function preloadAssets(scene) {
  for (const a of ASSET_MANIFEST.backgrounds) scene.load.image(a.key, a.path);
  for (const a of ASSET_MANIFEST.sprites) scene.load.image(a.key, a.path);
}

/** Fallback procedural textures if a load fails. */
export function generateFallbackTextures(scene) {
  makeUiBits(scene);
  if (!scene.textures.exists('slash')) makeSlash(scene);
  if (!scene.textures.exists('gold-coin')) {
    // alias
  }
  // Ensure gold-coin exists for particles
  if (!scene.textures.exists('gold-coin')) {
    if (scene.textures.exists('ui-coin')) {
      // particles can use ui-coin
    } else {
      makeCoin(scene);
    }
  }
  if (!scene.textures.exists('bg-forest')) {
    // legacy key used in older code paths
    makeVoidBg(scene, 'bg-forest');
  }
}

function g(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const gfx = scene.make.graphics({ x: 0, y: 0, add: false });
  draw(gfx);
  gfx.generateTexture(key, w, h);
  gfx.destroy();
}

function makeVoidBg(scene, key) {
  g(scene, key, 390, 844, (gfx) => {
    gfx.fillGradientStyle(0x1a0a2e, 0x1a0a2e, 0x07040f, 0x07040f, 1);
    gfx.fillRect(0, 0, 390, 844);
    gfx.fillStyle(0x8247d9, 0.15);
    gfx.fillEllipse(195, 180, 360, 200);
    for (let i = 0; i < 10; i++) {
      const x = 20 + i * 38;
      gfx.fillStyle(0x5a2d9e, 0.7);
      gfx.fillTriangle(x, 560, x + 12, 500, x + 24, 560);
    }
    gfx.fillStyle(0x12081f, 1);
    gfx.fillEllipse(195, 720, 460, 180);
  });
}

function makeUiBits(scene) {
  g(scene, 'panel', 64, 64, (gfx) => {
    gfx.fillStyle(0x14081f, 0.92);
    gfx.fillRoundedRect(0, 0, 64, 64, 10);
    gfx.lineStyle(2, COLORS.aether, 1);
    gfx.strokeRoundedRect(1, 1, 62, 62, 10);
  });
}

function makeCoin(scene) {
  g(scene, 'gold-coin', 32, 32, (gfx) => {
    gfx.fillStyle(COLORS.gold, 1);
    gfx.fillCircle(16, 16, 14);
    gfx.fillStyle(0xb388ff, 1);
    gfx.fillCircle(16, 16, 6);
  });
}

function makeSlash(scene) {
  g(scene, 'slash', 64, 64, (gfx) => {
    gfx.lineStyle(6, 0xe040fb, 1);
    gfx.beginPath();
    gfx.moveTo(8, 48);
    gfx.lineTo(28, 18);
    gfx.lineTo(56, 8);
    gfx.strokePath();
  });
}

export function backgroundKeyForStage(stage) {
  return themeBackgroundKey(stage);
}

export function monsterTextureKey(monster) {
  if (!monster) return 'monster-crawler';
  if (monster.isBoss) return 'boss-crystal';
  const id = monster.id || '';
  const map = {
    void_crawler: 'monster-crawler',
    shadow_wolf: 'monster-wolf',
    toxic_slime: 'monster-slime',
    venom_spider: 'monster-spider',
    nightmare_stalker: 'monster-stalker',
    frost_wolf: 'monster-frost_wolf',
    ash_imp: 'monster-ash_imp',
    skeleton_warrior: 'monster-skeleton',
  };
  return map[id] || `monster-${monster.body || 'crawler'}`;
}

export function weaponTextureKey(type) {
  const t = type || 'sword';
  const key = `weapon-${t}`;
  return key;
}

export function itemTextureKey(item) {
  if (!item) return 'item-relic';
  if (item.slot === 'weapon') return weaponTextureKey(item.type || 'sword');
  const slotKey = `item-${item.slot}`;
  return slotKey;
}
