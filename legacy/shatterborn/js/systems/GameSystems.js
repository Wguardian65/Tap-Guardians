import { HeroSystem } from './HeroSystem.js';
import { EquipmentSystem } from './EquipmentSystem.js';
import { SkillSystem } from './SkillSystem.js';
import { RebirthSystem } from './RebirthSystem.js';
import { OfflineSystem } from './OfflineSystem.js';
import { AchievementSystem } from './AchievementSystem.js';
import { FamiliarSystem } from './FamiliarSystem.js';
import { BestiarySystem } from './BestiarySystem.js';
import { UpgradeSystem } from './UpgradeSystem.js';
import { StageSystem } from './StageSystem.js';
import { CombatSystem } from './CombatSystem.js';
import { MonsterSystem } from './MonsterSystem.js';
import { AudioSystem } from './AudioSystem.js';
import { computeBonuses } from './Bonuses.js';

/** Bundle of systems shared across scenes. */
export function createSystems(state) {
  const skills = new SkillSystem(state);
  const heroes = new HeroSystem(state);
  const equipment = new EquipmentSystem(state);
  const rebirth = new RebirthSystem(state);
  const offline = new OfflineSystem(state);
  const achievements = new AchievementSystem(state);
  const familiars = new FamiliarSystem(state);
  const bestiary = new BestiarySystem(state);
  const upgrades = new UpgradeSystem(state);
  const stages = new StageSystem(state);
  const combat = new CombatSystem(state, skills);
  const monsters = new MonsterSystem(state);
  const audio = new AudioSystem(state);

  return {
    skills, heroes, equipment, rebirth, offline, achievements,
    familiars, bestiary, upgrades, stages, combat, monsters, audio,
    bonuses: (buffs) => computeBonuses(state, buffs || skills.activeBuffMap()),
  };
}
