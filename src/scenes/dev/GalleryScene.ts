import Phaser from 'phaser';
import { getMonsterDef } from '../../content/monsters';
import { RANDOM_SPECIAL_KINDS, getSpecialDef, specialArtDef } from '../../content/specials';
import type { MonsterDef } from '../../content/types';
import type { RigBlueprint } from '../../rendering/rig/types';
import { REALMS } from '../../content/realms';
import { CHARACTERS, getCharacter } from '../../content/characters';
import { GuardianActor } from '../../rendering/actors/GuardianActor';
import { MonsterActor } from '../../rendering/actors/MonsterActor';
import { fxTextures } from '../../rendering/art/fxTextures';
import { guardianBlueprint } from '../../rendering/art/guardianArt';
import { COMPANIONS, companionArtDef } from '../../content/companions';
import { SPRITE_COMPANION_IDS, companionBlueprint, preloadCompanionSprites, registerLoadedCompanionSprites } from '../../rendering/art/companions/sprites';
import { SPRITE_FAMILIAR_IDS, familiarBlueprint, preloadFamiliarSprites, registerLoadedFamiliarSprites } from '../../rendering/art/familiars/sprites';
import { FAMILIARS, familiarArtDef } from '../../content/familiars';
import { preloadMonsterSprites, registerLoadedMonsterSprites } from '../../rendering/art/monsters/sprites';
import { ensureTexture } from '../../rendering/rig/Rig';

/**
 * Development-only art review: `?gallery=<realmIndex>` shows every monster of a realm, animated,
 * next to the Guardian for scale. Tap a monster to play its hit reaction. Not included in builds.
 */
export class GalleryScene extends Phaser.Scene {
  private actors: MonsterActor[] = [];
  private guardian!: GuardianActor;

  constructor() {
    super('gallery');
  }

  preload(): void {
    preloadMonsterSprites(this);
    preloadCompanionSprites(this);
    preloadFamiliarSprites(this);
  }

  create(): void {
    registerLoadedMonsterSprites(this);
    registerLoadedCompanionSprites(this);
    registerLoadedFamiliarSprites(this);
    for (const t of fxTextures()) ensureTexture(this, t);
    for (const t of guardianBlueprint().textures) ensureTexture(this, t);
    const rs = this.registry.get('renderScale') as number;
    this.cameras.main.setOrigin(0, 0).setZoom(rs).setBackgroundColor('#1a1426');
    const params = new URLSearchParams(location.search);
    if (params.get('gallery') === 'companions') {
      this.showCompanions(rs);
      return;
    }
    if (params.get('gallery') === 'familiars') {
      this.showFamiliars(rs);
      return;
    }
    const mimic = params.get('gallery') === 'mimic';
    const specials = params.get('gallery') === 'special';
    const realm = REALMS[Math.max(0, Math.min(REALMS.length - 1, Number(params.get('gallery')) || 0))];
    const mimicDef = getSpecialDef('mimicChest');
    const defs: MonsterDef[] = specials
      ? RANDOM_SPECIAL_KINDS.flatMap((k) => {
          const sd = getSpecialDef(k);
          return sd ? [{ ...specialArtDef(getMonsterDef(REALMS[0].monsters[0]), sd), name: sd.name }] : [];
        })
      : mimic && mimicDef
        ? REALMS.map((r) => ({ ...specialArtDef(getMonsterDef(r.monsters[0]), mimicDef), name: `${r.name} Mimic` }))
        : [...realm.monsters, realm.boss].map((id) => getMonsterDef(id));
    const w = 720;
    const h = this.scale.height / rs;
    this.add.text(20, 16, `${specials ? 'Special Monsters' : mimic ? 'Mimic Chests' : realm.name} — monster art gallery`, { fontFamily: 'Cinzel', fontSize: '26px', color: '#ffe39a' }).setResolution(rs);
    const cols = 2;
    const rows = Math.ceil(defs.length / cols);
    const cellW = w / cols;
    const cellH = (h - 70) / rows;
    defs.forEach((def, i) => {
      const cx = cellW * (i % cols) + cellW / 2;
      const ground = 70 + cellH * (Math.floor(i / cols) + 1) - 30;
      const a = new MonsterActor(this, def, i, cx, ground);
      a.fit(cellH - 50, cellW - 20);
      a.enter(0.01, def.isBoss);
      this.actors.push(a);
      this.add
        .text(cx, ground + 6, def.isBoss ? `${def.name} (boss)` : def.name, { fontFamily: 'Lilita One', fontSize: '20px', color: '#ffffff' })
        .setOrigin(0.5, 0)
        .setResolution(rs);
    });
    this.guardian = new GuardianActor(this, cellW * 0.22, 70 + cellH - 30, getCharacter(new URLSearchParams(location.search).get('hero')) ?? CHARACTERS[0]);
    this.guardian.setDepth(40);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      for (const a of this.actors) if (a.contains(p.worldX, p.worldY)) a.hit(Math.random() < 0.3);
      this.guardian.attack(false);
    });
  }

  private showCompanions(rs: number): void {
    const list = COMPANIONS.filter((c) => SPRITE_COMPANION_IDS.includes(c.id)).map((c) => ({ id: c.id, name: c.name, def: companionArtDef(c), painted: companionBlueprint(c.id) }));
    this.layoutRigGrid(rs, 'Companions — painted rig gallery', list);
  }

  private showFamiliars(rs: number): void {
    const list = FAMILIARS.filter((f) => SPRITE_FAMILIAR_IDS.includes(f.id)).map((f) => ({ id: f.id, name: f.name, def: familiarArtDef(f), painted: familiarBlueprint(f.id) }));
    this.layoutRigGrid(rs, 'Familiars — painted rig gallery', list);
  }

  private layoutRigGrid(rs: number, heading: string, list: { id: string; name: string; def: MonsterDef; painted: RigBlueprint | null }[]): void {
    this.add.text(20, 16, heading, { fontFamily: 'Cinzel', fontSize: '26px', color: '#ffe39a' }).setResolution(rs);
    const cols = 3;
    const rows = Math.ceil(list.length / cols);
    const cellW = 720 / cols;
    const cellH = (this.scale.height / rs - 70) / rows;
    list.forEach((c, i) => {
      const cx = cellW * (i % cols) + cellW / 2;
      const ground = 70 + cellH * (Math.floor(i / cols) + 1) - 34;
      const a = new MonsterActor(this, c.def, i, cx, ground, c.painted ? { blueprint: c.painted, artDir: 1 as const, baseScale: 1 } : {});
      a.fit(cellH - 50, cellW - 20);
      a.enter(0.01, false);
      this.actors.push(a);
      this.add.text(cx, ground + 8, c.name, { fontFamily: 'Lilita One', fontSize: '17px', color: '#ffffff' }).setOrigin(0.5, 0).setResolution(rs);
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      for (const a of this.actors) if (a.contains(p.worldX, p.worldY)) a.hit(false);
    });
  }

  update(_t: number, delta: number): void {
    const dt = delta / 1000;
    for (const a of this.actors) a.update(dt);
    this.guardian?.update(dt);
  }
}
