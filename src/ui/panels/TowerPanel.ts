import { BALANCE } from '../../config/balance';
import {
  TOWER_DISTINCT_FLOORS,
  TOWER_FINALES,
  TOWER_FLOORS,
  TOWER_MODE_DEFS,
  towerFloorDef,
  type TowerFinaleDef,
  type TowerMode,
} from '../../content/tower';
import { getItemBase } from '../../content/equipment';
import { getMonsterDef } from '../../content/monsters';
import { getTitleDef } from '../../content/titles';
import { getExclusiveCosmetic } from '../../content/cosmetics';
import { REALMS } from '../../content/realms';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';

interface ModeRefs {
  root: El;
  status: El;
  bar: El;
  barFill: El;
  record: El;
  bonus: El;
  next: El;
  floorLabel: El;
  prev: HTMLButtonElement;
  more: HTMLButtonElement;
  start: HTMLButtonElement;
  leave: HTMLButtonElement;
}

const PERCENT = (v: number) => `${Math.round(v * 1000) / 10}%`;

/** The Tower: a hundred floors per mode, one enemy each, climbed with your main Guardian. */
export class TowerPanel {
  readonly el: El;
  private controller: GameController;
  private cards = new Map<TowerMode, ModeRefs>();
  private selected: Record<TowerMode, number> = { normal: 1, hard: 1, mythic: 1 };
  private lastNext: Record<TowerMode, number> = { normal: 0, hard: 0, mythic: 0 };
  private lastResult: El;
  /** Weekly race note on the Mythic card. */
  private raceLine: El = h('p', { class: 'trial-reward tower-race', 'data-testid': 'tower-race-mythic' });

  constructor(controller: GameController) {
    this.controller = controller;
    this.lastResult = h('p', { class: 'trial-last', 'data-testid': 'tower-last' });

    const list = h('div', { class: 'trial-list', 'data-testid': 'tower-list' });
    for (const def of TOWER_MODE_DEFS) {
      const refs = this.makeCard(def.id, def.name, def.summary);
      this.cards.set(def.id, refs);
      list.append(refs.root);
    }

    this.el = h('div', { class: 'trials-panel tower-panel', 'data-testid': 'tower-panel' }, [
      h('p', { class: 'panel-intro', 'data-testid': 'tower-summary' }, [
        'Climb the Tower with your Guardian, companions and abilities. Each floor is one enemy against the clock. First clears grant a permanent damage bonus; Realm Crystals only drop on every tenth floor and the finales. Your main run is paused while you climb and picks up where you left it.',
      ]),
      list,
      h('section', { class: 'journal-section' }, [h('h3', {}, ['Last climb']), this.lastResult]),
      h('section', { class: 'journal-section' }, [h('h3', {}, ['Who waits on each floor']), this.makeGuide()]),
    ]);
  }

  private makeGuide(): El {
    const rows: El[] = [];
    for (let i = 0; i < REALMS.length; i++) {
      const from = i * 6 + 1;
      rows.push(h('li', {}, [`Floors ${from}-${from + 5}: ${REALMS[i].name}. Five regulars, then ${getMonsterDef(REALMS[i].boss).name}.`]));
    }
    rows.push(h('li', {}, [`Floors ${TOWER_DISTINCT_FLOORS + 1}-${TOWER_FLOORS - 1}: the climb runs through the same enemies again, much stronger.`]));
    rows.push(h('li', {}, [`Floor ${TOWER_FLOORS}: a special boss fight. ${TOWER_FINALES.normal.name} in Normal, ${TOWER_FINALES.hard.name} in Hard, ${TOWER_FINALES.mythic.name} in Mythic.`]));
    return h('ul', { class: 'rebirth-list', 'data-testid': 'tower-guide' }, rows);
  }

  private makeCard(mode: TowerMode, name: string, summary: string): ModeRefs {
    const tw = BALANCE.tower;
    const status = h('p', { class: 'trial-status', 'data-testid': `tower-status-${mode}` });
    const record = h('p', { class: 'trial-record', 'data-testid': `tower-record-${mode}` });
    const bonus = h('p', { class: 'trial-reward', 'data-testid': `tower-bonus-${mode}` });
    const next = h('p', { class: 'trial-reward', 'data-testid': `tower-next-${mode}` });
    const barFill = h('div', { class: 'tower-bar-fill' });
    const bar = h('div', { class: 'tower-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(TOWER_FLOORS) }, [barFill]);
    const finale = TOWER_FINALES[mode];
    const rules = [
      `Time per floor: ${tw.floorSeconds}s, ${tw.bossSeconds}s on realm boss floors and ${finale.seconds}s on floor ${TOWER_FLOORS}.`,
      tw.crystalsPerFloor[mode] > 0
        ? `First clear of a floor: ${tw.crystalsPerFloor[mode]} Realm Crystals (${tw.milestoneCrystals[mode]} on every tenth floor), plus a chest key.`
        : `First clear of a floor: a chest key. Realm Crystals only on every tenth floor (${tw.milestoneCrystals[mode]}).`,
      `Every floor cleared adds ${PERCENT(tw.damagePerFloor[mode])} permanent all damage.`,
      finaleRewardLine(finale),
      'Run out of time and the climb ends. You can start again from your next floor.',
    ];
    const prev = h('button', { class: 'tower-step', type: 'button', 'aria-label': 'Lower floor', 'data-testid': `tower-prev-${mode}` }, ['‹']) as HTMLButtonElement;
    const more = h('button', { class: 'tower-step', type: 'button', 'aria-label': 'Higher floor', 'data-testid': `tower-more-${mode}` }, ['›']) as HTMLButtonElement;
    const floorLabel = h('span', { class: 'tower-floor', 'data-testid': `tower-floor-${mode}` });
    const start = h('button', { class: 'companion-action', type: 'button', 'data-testid': `tower-start-${mode}` }, ['Climb']) as HTMLButtonElement;
    const leave = h('button', { class: 'companion-action', type: 'button', 'data-testid': `tower-leave-${mode}` }, ['Leave tower']) as HTMLButtonElement;

    prev.addEventListener('click', () => {
      this.selected[mode] = Math.max(1, this.selected[mode] - 1);
      this.update();
    });
    more.addEventListener('click', () => {
      this.selected[mode] = Math.min(this.controller.sim.towerNextFloor(mode), this.selected[mode] + 1);
      this.update();
    });
    start.addEventListener('click', () => {
      if (this.controller.startTower(mode, this.selected[mode])) this.controller.audio.play('realm');
      this.update();
    });
    leave.addEventListener('click', () => {
      this.controller.leaveTower();
      this.update();
    });

    const root = h('article', { class: 'trial-card tower-card', 'data-tower': mode }, [
      h('div', { class: 'companion-head' }, [h('h3', {}, [name])]),
      h('p', { class: 'companion-lore' }, [summary]),
      status,
      bar,
      record,
      bonus,
      this.makeFinale(mode),
      h('ul', { class: 'rebirth-list' }, rules.map((line) => h('li', {}, [line]))),
      next,
      ...(mode === 'mythic' ? [this.raceLine] : []),
      h('div', { class: 'tower-picker' }, [prev, floorLabel, more]),
      h('div', { class: 'trial-actions' }, [start, leave]),
    ]);
    return { root, status, bar, barFill, record, bonus, next, floorLabel, prev, more, start, leave };
  }

  private makeFinale(mode: TowerMode): El {
    const f = TOWER_FINALES[mode];
    const fight = f.fight;
    if (!fight) {
      return h('div', { class: 'tower-finale', 'data-testid': `tower-finale-${mode}` }, [
        h('h4', {}, [`Floor ${TOWER_FLOORS}: ${f.name}`]),
        h('p', { class: 'trial-status' }, [`${f.title}. ${f.lore}`]),
        h('p', { class: 'trial-status' }, ['Its powers have not been revealed yet.']),
      ]);
    }
    const phases = fight.phases.map((p, i) => {
      const from = Math.round(p.startsAt * 100);
      const to = Math.round((fight.phases[i + 1]?.startsAt ?? 0) * 100);
      return `${p.name} (${from}–${to}% HP): ${p.description}`;
    });
    const abilities = fight.abilities.map((a) => `${a.name}: ${a.description}`);
    return h('div', { class: 'tower-finale', 'data-testid': `tower-finale-${mode}` }, [
      h('h4', {}, [`Floor ${TOWER_FLOORS}: ${f.name}`]),
      h('p', { class: 'trial-status', 'data-testid': `tower-difficulty-${mode}` }, [`Difficulty: ${f.difficulty}. ${f.title}. ${f.lore}`]),
      h('h5', {}, ['Phases']),
      h('ul', { class: 'rebirth-list' }, phases.map((line) => h('li', {}, [line]))),
      h('h5', {}, ['Abilities']),
      h('ul', { class: 'rebirth-list' }, [...abilities, `${fight.lastStand.name}: ${fight.lastStand.description}`].map((line) => h('li', {}, [line]))),
    ]);
  }

  private updateRace(): void {
    const community = this.controller.community;
    let text: string;
    if (!community) text = 'Weekly Tower race: needs online accounts.';
    else if (!community.signedIn) text = 'Weekly Tower race: sign in with Google to take part (Settings).';
    else {
      const best = community.raceBestThisWeek();
      text = `Weekly Tower race: climbs started from floor 1 count. Your best this week: ${best > 0 ? `floor ${best}` : 'no climb yet'}. Standings: Leaderboard, Tower race.`;
    }
    setText(this.raceLine, text);
  }

  update(): void {
    const c = this.controller;
    const sim = c.sim;
    const state = sim.state;
    const active = state.tower;

    this.updateRace();
    for (const def of TOWER_MODE_DEFS) {
      const refs = this.cards.get(def.id);
      if (!refs) continue;
      const mode = def.id;
      const record = state.towers[mode];
      const isActive = active?.mode === mode;
      const lock = sim.towerLockReason(mode);
      const nextFloor = sim.towerNextFloor(mode);

      if (this.lastNext[mode] !== nextFloor) {
        this.selected[mode] = nextFloor;
        this.lastNext[mode] = nextFloor;
      }
      this.selected[mode] = Math.max(1, Math.min(nextFloor, this.selected[mode]));
      const floor = this.selected[mode];
      const floorDef = towerFloorDef(mode, floor);
      const monster = floorDef.finale ? TOWER_FINALES[mode].name : getMonsterDef(floorDef.monsterId).name;
      const realm = REALMS.find((r) => r.id === floorDef.realmId);

      setClass(refs.root, 'trial-card--active', isActive);
      if (isActive && active) {
        setText(refs.status, `Climbing: floor ${active.floor} of ${TOWER_FLOORS}. ${active.newFloors} new floor${active.newFloors === 1 ? '' : 's'} cleared so far.`);
      } else if (active) {
        setText(refs.status, `The ${TOWER_MODE_DEFS.find((m) => m.id === active.mode)?.name ?? 'Tower'} is being climbed. Leave it first.`);
      } else if (lock) {
        setText(refs.status, `Locked. ${lock}`);
      } else if (record.best >= TOWER_FLOORS) {
        setText(refs.status, `Conquered. The ${TOWER_FINALES[mode].name} has fallen.`);
      } else {
        setText(refs.status, record.best > 0 ? `Floor ${record.best} cleared. Floor ${nextFloor} is next.` : 'Ready. Floor 1 is next.');
      }
      refs.barFill.style.transform = `scaleX(${record.best / TOWER_FLOORS})`;
      refs.bar.setAttribute('aria-valuenow', String(record.best));
      setText(refs.record, `Best floor ${record.best} of ${TOWER_FLOORS}. ${record.clears} boss defeat${record.clears === 1 ? '' : 's'}, ${formatNumber(record.attempts)} climb${record.attempts === 1 ? '' : 's'}.`);
      setText(refs.bonus, `Permanent bonus: +${PERCENT(sim.towerDamageBonus(mode))} all damage (up to +${PERCENT(TOWER_FLOORS * BALANCE.tower.damagePerFloor[mode])}).`);
      setText(refs.next, `Starting on floor ${floor}: ${monster}${realm ? ` of ${realm.name}` : ''}${floorDef.boss ? ' (boss)' : ''}. ${sim.towerFloorSeconds(mode, floor)}s on the clock.`);
      setText(refs.floorLabel, `Floor ${floor}`);
      refs.prev.disabled = !!lock || active !== null || floor <= 1;
      refs.more.disabled = !!lock || active !== null || floor >= nextFloor;
      refs.start.disabled = !!lock || active !== null;
      refs.leave.disabled = !isActive;
    }

    const last = state.lastTower;
    if (last) {
      const name = TOWER_MODE_DEFS.find((m) => m.id === last.mode)?.name ?? 'Tower';
      const how = last.reason === 'cleared' ? 'You reached the top' : last.reason === 'left' ? 'You left early' : 'Time ran out';
      setText(
        this.lastResult,
        `${how}. ${name}, floor ${last.floor}: ${last.newFloors} new floor${last.newFloors === 1 ? '' : 's'} cleared, ${last.crystals} Realm Crystals earned.`,
      );
    } else {
      setText(this.lastResult, 'No climb finished yet.');
    }
  }
}

function finaleRewardLine(f: TowerFinaleDef): string {
  const r = f.rewards;
  const parts = [`${r.crystals} Realm Crystals`];
  if (r.keys > 0) parts.push(`${r.keys} chest ${r.keys === 1 ? 'key' : 'keys'}`);
  if (r.artifact) parts.push(getItemBase(r.artifact.baseId)?.name ?? 'an artifact');
  if (r.title) parts.push(`the title ${getTitleDef(r.title)?.name ?? r.title}`);
  for (const id of r.cosmetics) parts.push(getExclusiveCosmetic(id)?.name ?? id);
  return `First defeat of ${f.name}: ${parts.join(', ')}.`;
}
