import Phaser from 'phaser';
import { realmForStage } from '../content/realms';
import type { GameController } from '../game/GameController';
import { fxTextures } from '../rendering/art/fxTextures';
import { guardianBlueprint } from '../rendering/art/guardianArt';
import { ensureGearHdImages, equippedGearIds, preloadGearHd } from '../rendering/art/gearHd';
import { ensureGuardianHdImage, preloadGuardianHd } from '../rendering/art/guardianHd';
import { queuePaintedFx, setLazyPaintedFx } from '../rendering/art/paintedFx';
import { VAULT_SETS } from '../content/vaultPrizes';
import { queueRealmBackdrop } from '../rendering/art/backgrounds';
import { preloadCompanionSprites, registerLoadedCompanionSprites } from '../rendering/art/companions/sprites';
import { preloadMonsterSprites, registerLoadedMonsterSprites } from '../rendering/art/monsters/sprites';
import { ensureTexture } from '../rendering/rig/Rig';

/** Loads the current realm backdrop and generates the procedural texture set before battle starts. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    const controller = this.registry.get('controller') as GameController;
    const realm = realmForStage(controller.sim.state.stage);
    queueRealmBackdrop(this, realm);
    // Only what the first screen needs: this realm's monsters and the companions already recruited. The rest of
    // the companions, the special and seasonal monsters and the gear paintings follow in the background once the
    // battle runs (BattleScene.loadRestInBackground), which takes several megabytes off the first load.
    preloadMonsterSprites(this, realm.id, false);
    const recruited = new Set([...Object.keys(controller.main.state.companions), ...Object.keys(controller.sim.state.companions)]);
    preloadCompanionSprites(this, [...recruited]);
    preloadGuardianHd(this);
    preloadGearHd(this);
    // Optional painted FX / trails / cosmetics / barriers. Listed keys win over procedural bake.
    setLazyPaintedFx(VAULT_SETS.flatMap((set) => [set.aura, set.trail]));
    queuePaintedFx(this);
    void ensureGuardianHdImage();
    void ensureGearHdImages(equippedGearIds(controller.main.state));
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      console.warn('Failed to load', file.key);
    });
  }

  create(): void {
    registerLoadedMonsterSprites(this);
    registerLoadedCompanionSprites(this);
    // ensureTexture skips keys that already exist — painted WebPs loaded above take priority.
    for (const t of fxTextures()) ensureTexture(this, t);
    // Painted gear is already loaded as images; only bake procedural leftovers (attack effects).
    for (const t of guardianBlueprint().textures) ensureTexture(this, t);
    this.scene.start('battle');
  }
}
