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
import { h, icon, setClass, setText, type El } from '../dom';
import { monsterPortrait, realmBackdropUrl, setMonsterPortrait } from '../monsterPortrait';
import { artOrSvg, loadPaintedArt, onPaintedArtReady } from '../paintedArt';
import { towerCrownSvg, towerModeSvg } from '../paintedIcons';

/** "37/100", or for the endless Mythic Tower past its finale "142 · endless". */
function bestLabel(mode: TowerMode, best: number): string {
  return mode === 'mythic' && best >= TOWER_FLOORS ? `${best} · endless` : `${best}/${TOWER_FLOORS}`;
}

const PERCENT = (v: number) => `${Math.round(v * 1000) / 10}%`;

/** Colour of each mode's tile and spire. */
const MODE_THEME: Record<TowerMode, string> = { normal: 'tower-theme--normal', hard: 'tower-theme--hard', mythic: 'tower-theme--mythic' };

interface Hooks {
  /** Opens the weekly race standings. */
  openRace: () => void;
  /** Called when a climb starts, so the page can make way for the battle. */
  onClimb: () => void;
}

/**
 * The Tower page: pick Normal, Hard or Mythic, see the enemy waiting on the chosen floor against its
 * realm, slide to any floor up to the next uncleared one, and climb. A spire on the side shows how far
 * each tower has been conquered. Rules, the floor 100 boss and the floor guide fold away below.
 */
export class TowerPanel {
  readonly el: El;
  private readonly controller: GameController;
  private readonly hooks: Hooks;
  private mode: TowerMode = 'normal';
  private modeChosen = false;
  private selected: Record<TowerMode, number> = { normal: 1, hard: 1, mythic: 1 };
  private lastNext: Record<TowerMode, number> = { normal: 0, hard: 0, mythic: 0 };

  private readonly tiles = new Map<TowerMode, { root: HTMLButtonElement; progress: El; fill: El; lock: El; art: El }>();
  private readonly crown: El;
  private readonly hero: El;
  private readonly spireFloors: El[] = [];
  private readonly spire: El;
  private readonly portrait: El;
  private readonly enemyName: El;
  private readonly enemyRealm: El;
  private readonly badges: El;
  private readonly floorBig: El;
  private readonly status: El;
  private readonly slider: HTMLInputElement;
  private readonly prev: HTMLButtonElement;
  private readonly more: HTMLButtonElement;
  private readonly toNext: HTMLButtonElement;
  private readonly toFirst: HTMLButtonElement;
  private readonly start: HTMLButtonElement;
  private readonly leave: HTMLButtonElement;
  private readonly chips: { best: El; bonus: El; climbs: El; kills: El };
  private readonly race: El;
  private readonly raceText: El;
  private readonly lastResult: El;
  private readonly details: El;
  private detailsFor: TowerMode | null = null;
  private heroKey = '';

  constructor(controller: GameController, hooks: Hooks) {
    this.controller = controller;
    this.hooks = hooks;

    // Mode tiles
    const tileRow = h('div', { class: 'tower-modes', role: 'tablist', 'aria-label': 'Tower' });
    for (const def of TOWER_MODE_DEFS) {
      const fill = h('i', { class: 'tower-mode-fill' });
      const progress = h('span', { class: 'tower-mode-progress' });
      const lock = h('span', { class: 'tower-mode-lock' }, [icon('lock', 'icon icon--sm')]);
      const modeArt = artOrSvg('tower', def.id, towerModeSvg(def.id), 'tower-mode-art');
      const root = h('button', { class: `tower-mode ${MODE_THEME[def.id]}`, type: 'button', role: 'tab', 'data-mode': def.id, 'data-testid': `tower-mode-${def.id}` }, [
        modeArt,
        h('span', { class: 'tower-mode-name' }, [def.name.replace(' Tower', '')]),
        progress,
        h('span', { class: 'tower-mode-bar' }, [fill]),
        lock,
      ]) as HTMLButtonElement;
      root.addEventListener('click', () => this.choose(def.id));
      this.tiles.set(def.id, { root, progress, fill, lock, art: modeArt });
      tileRow.append(root);
    }

    // Spire: one notch per floor, coloured by the realm its enemy comes from.
    this.spire = h('div', { class: 'tower-spire', 'aria-hidden': 'true' });
    for (let f = TOWER_FLOORS; f >= 1; f--) {
      const def = towerFloorDef('normal', f);
      const realm = REALMS.find((r) => r.id === def.realmId);
      const floor = h('i', { class: `spire-floor${def.boss ? ' spire-floor--boss' : ''}${def.finale ? ' spire-floor--finale' : ''}` });
      floor.style.setProperty('--realm', realm?.palette.accent ?? '#c9a5ff');
      this.spireFloors[f] = floor;
      this.spire.append(floor);
    }
    this.crown = artOrSvg('tower', 'crown', towerCrownSvg(), 'spire-crown');

    // Enemy card
    this.portrait = monsterPortrait('corrupted-treant', 'tower-portrait');
    this.floorBig = h('span', { class: 'tower-floor-big', 'data-testid': 'tower-floor' });
    this.enemyName = h('h3', { class: 'tower-enemy-name', 'data-testid': 'tower-enemy' });
    this.enemyRealm = h('p', { class: 'tower-enemy-realm' });
    this.badges = h('div', { class: 'tower-badges' });

    this.hero = h('section', { class: 'tower-hero', 'data-testid': 'tower-hero' }, [
      h('div', { class: 'tower-spire-wrap' }, [this.crown, this.spire]),
      h('div', { class: 'tower-stage' }, [
        this.floorBig,
        this.portrait,
        h('div', { class: 'tower-enemy' }, [this.enemyName, this.enemyRealm, this.badges]),
      ]),
    ]);

    // Floor picker and actions
    this.slider = h('input', { type: 'range', min: '1', max: '1', step: '1', value: '1', class: 'tower-slider', 'aria-label': 'Starting floor', 'data-testid': 'tower-slider' });
    this.prev = h('button', { class: 'tower-step', type: 'button', 'aria-label': 'Lower floor', 'data-testid': 'tower-prev' }, ['−']) as HTMLButtonElement;
    this.more = h('button', { class: 'tower-step', type: 'button', 'aria-label': 'Higher floor', 'data-testid': 'tower-more' }, ['+']) as HTMLButtonElement;
    this.toFirst = h('button', { class: 'tower-chip-btn', type: 'button', 'data-testid': 'tower-to-first' }, ['Floor 1']) as HTMLButtonElement;
    this.toNext = h('button', { class: 'tower-chip-btn', type: 'button', 'data-testid': 'tower-to-next' }, ['Next floor']) as HTMLButtonElement;
    this.start = h('button', { class: 'buy-btn buy-btn--ready tower-climb', type: 'button', 'data-testid': 'tower-start' }, ['Climb']) as HTMLButtonElement;
    this.leave = h('button', { class: 'text-btn text-btn--danger', type: 'button', 'data-testid': 'tower-leave' }, ['Leave tower']) as HTMLButtonElement;
    this.status = h('p', { class: 'tower-status', 'aria-live': 'polite', 'data-testid': 'tower-status' });

    this.slider.addEventListener('input', () => this.pick(Number(this.slider.value)));
    this.prev.addEventListener('click', () => this.pick(this.selected[this.mode] - 1));
    this.more.addEventListener('click', () => this.pick(this.selected[this.mode] + 1));
    this.toFirst.addEventListener('click', () => this.pick(1));
    this.toNext.addEventListener('click', () => this.pick(this.controller.sim.towerNextFloor(this.mode)));
    this.start.addEventListener('click', () => {
      if (this.controller.startTower(this.mode, this.selected[this.mode])) {
        this.controller.audio.play('realm');
        this.hooks.onClimb();
      }
      this.update();
    });
    this.leave.addEventListener('click', () => {
      this.controller.leaveTower();
      this.update();
    });

    // Stats
    const chip = (label: string, testid: string) => {
      const value = h('strong', { 'data-testid': testid });
      return { el: h('div', { class: 'tower-chip' }, [value, h('span', {}, [label])]), value };
    };
    const best = chip('Best floor', 'tower-best');
    const bonus = chip('Damage bonus', 'tower-bonus');
    const climbs = chip('Climbs', 'tower-climbs');
    const kills = chip('Floor 100 wins', 'tower-finale-wins');
    this.chips = { best: best.value, bonus: bonus.value, climbs: climbs.value, kills: kills.value };

    // Weekly race (Mythic)
    this.raceText = h('p', { 'data-testid': 'tower-race-mythic' });
    const raceBtn = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'tower-race-open' }, ['Standings']);
    raceBtn.addEventListener('click', () => this.hooks.openRace());
    this.race = h('section', { class: 'tower-race-card' }, [h('h4', {}, ['Weekly Tower race']), this.raceText, raceBtn]);

    this.lastResult = h('p', { class: 'trial-last', 'data-testid': 'tower-last' });
    this.details = h('div', { class: 'tower-details' });

    void loadPaintedArt();
    onPaintedArtReady(() => this.update());

    this.el = h('div', { class: 'tower-page', 'data-testid': 'tower-panel' }, [
      tileRow,
      this.hero,
      this.status,
      h('div', { class: 'tower-picker' }, [this.prev, this.slider, this.more]),
      h('div', { class: 'tower-quick' }, [this.toFirst, this.toNext]),
      h('div', { class: 'tower-actions' }, [this.start, this.leave]),
      h('div', { class: 'tower-chips' }, [best.el, bonus.el, climbs.el, kills.el]),
      this.race,
      h('section', { class: 'tower-last-card' }, [h('h4', {}, ['Last climb']), this.lastResult]),
      this.details,
    ]);
  }

  /** Short line for the page header. */
  headline(): string {
    const s = this.controller.sim.state;
    if (s.tower) return `Climbing floor ${s.tower.floor}`;
    return `Best ${bestLabel(this.mode, s.towers[this.mode].best)}`;
  }

  private choose(mode: TowerMode): void {
    this.mode = mode;
    this.modeChosen = true;
    this.controller.audio.play('ui');
    this.update();
  }

  private pick(floor: number): void {
    const top = this.controller.sim.towerNextFloor(this.mode);
    this.selected[this.mode] = Math.max(1, Math.min(top, Math.round(floor)));
    this.update();
  }

  /** Opens on the tower being climbed, else the highest one that is open. */
  private defaultMode(): TowerMode {
    const sim = this.controller.sim;
    if (sim.state.tower) return sim.state.tower.mode;
    let best: TowerMode = 'normal';
    for (const def of TOWER_MODE_DEFS) if (!sim.towerLockReason(def.id)) best = def.id;
    return best;
  }

  private renderDetails(mode: TowerMode): void {
    if (this.detailsFor === mode) return;
    this.detailsFor = mode;
    const tw = BALANCE.tower;
    const finale = TOWER_FINALES[mode];
    const rules = [
      `Each floor is one enemy against the clock: ${tw.floorSeconds}s, ${tw.bossSeconds}s on realm boss floors, ${finale.seconds}s on floor ${TOWER_FLOORS}.`,
      tw.crystalsPerFloor[mode] > 0
        ? `First clear of a floor: ${tw.crystalsPerFloor[mode]} Realm Crystals (${tw.milestoneCrystals[mode]} on every tenth floor), plus a chest key.`
        : `Every tenth floor cleared for the first time: ${tw.milestoneCrystals[mode]} Realm Crystal${tw.milestoneCrystals[mode] === 1 ? '' : 's'} and a chest key.`,
      `Every floor cleared adds ${PERCENT(tw.damagePerFloor[mode])} permanent all damage (up to +${PERCENT(TOWER_FLOORS * tw.damagePerFloor[mode])}).`,
      finaleRewardLine(finale),
      'Run out of time and the climb ends. Start again from any floor you have reached. Your main run waits while you climb.',
    ];
    const fight = finale.fight;
    const boss: El[] = [
      h('div', { class: 'tower-boss-head' }, [
        monsterPortrait(finale.monsterId, 'tower-boss-portrait'),
        h('div', {}, [
          h('strong', {}, [finale.name]),
          h('p', { class: 'setting-hint' }, [finale.title]),
          h('span', { class: 'tower-badge tower-badge--danger', 'data-testid': `tower-difficulty-${mode}` }, [finale.difficulty]),
        ]),
      ]),
      h('p', { class: 'companion-lore' }, [finale.lore]),
    ];
    if (fight) {
      boss.push(
        h('h5', {}, ['Phases']),
        h(
          'ul',
          { class: 'rebirth-list' },
          fight.phases.map((p, i) => {
            const from = Math.round(p.startsAt * 100);
            const to = Math.round((fight.phases[i + 1]?.startsAt ?? 0) * 100);
            return h('li', {}, [h('strong', {}, [`${p.name} (${from}–${to}% HP): `]), p.description]);
          }),
        ),
        h('h5', {}, ['Abilities']),
        h(
          'ul',
          { class: 'rebirth-list' },
          [...fight.abilities.map((a) => [a.name, a.description]), [fight.lastStand.name, fight.lastStand.description]].map(([n, d]) =>
            h('li', {}, [h('strong', {}, [`${n}: `]), d!]),
          ),
        ),
      );
    }
    const guide: El[] = REALMS.slice(0, TOWER_DISTINCT_FLOORS / 6).map((realm, i) => {
      const from = i * 6 + 1;
      const thumb = h('span', { class: 'tower-guide-thumb' });
      thumb.style.backgroundImage = `url("${new URL(realmBackdropUrl(realm.id), document.baseURI).href}")`;
      return h('li', { class: 'tower-guide-row' }, [
        thumb,
        h('span', {}, [h('strong', {}, [`Floors ${from}–${from + 5}`]), ` ${realm.name}: five regulars, then ${getMonsterDef(realm.boss).name}.`]),
      ]);
    });
    guide.push(h('li', { class: 'tower-guide-row' }, [h('span', {}, [`Floors ${TOWER_DISTINCT_FLOORS + 1}–${TOWER_FLOORS - 1}: the same enemies again, much stronger. Floor ${TOWER_FLOORS}: ${finale.name}.`])]));
    const fold = (title: string, testid: string, children: El[], open = false) =>
      h('details', { class: 'tower-fold', 'data-testid': testid, ...(open ? { open: '' } : {}) }, [h('summary', {}, [title]), h('div', { class: 'tower-fold-body' }, children)]);
    this.details.replaceChildren(
      fold('How it works', 'tower-rules', [h('ul', { class: 'rebirth-list' }, rules.map((r) => h('li', {}, [r])))]),
      fold(`Floor ${TOWER_FLOORS}: ${finale.name}`, `tower-finale-${mode}`, boss),
      fold('Who waits on each floor', 'tower-guide', [h('ul', { class: 'tower-guide' }, guide)]),
    );
  }

  private updateRace(): void {
    this.race.hidden = this.mode !== 'mythic';
    if (this.race.hidden) return;
    const community = this.controller.community;
    let text: string;
    if (!community) text = 'Needs online accounts.';
    else if (!community.signedIn) text = 'Sign in with Google (Settings) to race other players every week.';
    else {
      const best = community.raceBestThisWeek();
      text = `Start a climb on floor 1: your highest floor this week counts. Your best this week: ${best > 0 ? `floor ${best}` : 'no climb yet'}.`;
    }
    setText(this.raceText, text);
  }

  update(): void {
    const c = this.controller;
    const sim = c.sim;
    const state = sim.state;
    const active = state.tower;
    if (active) this.mode = active.mode;
    else if (!this.modeChosen) this.mode = this.defaultMode();
    const mode = this.mode;

    // Tiles
    for (const def of TOWER_MODE_DEFS) {
      const t = this.tiles.get(def.id)!;
      const best = state.towers[def.id].best;
      const locked = !!sim.towerLockReason(def.id);
      setClass(t.root, 'tower-mode--active', def.id === mode);
      setClass(t.root, 'tower-mode--locked', locked);
      setClass(t.root, 'tower-mode--done', best >= TOWER_FLOORS);
      t.root.setAttribute('aria-selected', String(def.id === mode));
      t.lock.hidden = !locked;
      setText(t.progress, locked ? 'Locked' : bestLabel(def.id, best));
      t.fill.style.transform = `scaleX(${Math.min(1, best / TOWER_FLOORS)})`;
    }

    const record = state.towers[mode];
    const lock = sim.towerLockReason(mode);
    const nextFloor = sim.towerNextFloor(mode);
    if (this.lastNext[mode] !== nextFloor) {
      this.selected[mode] = nextFloor;
      this.lastNext[mode] = nextFloor;
    }
    const floor = active?.mode === mode ? active.floor : Math.max(1, Math.min(nextFloor, this.selected[mode]));
    this.selected[mode] = active?.mode === mode ? this.selected[mode] : floor;
    const floorDef = towerFloorDef(mode, floor);
    const finale = TOWER_FINALES[mode];
    const realm = REALMS.find((r) => r.id === floorDef.realmId);
    const monsterName = floorDef.finale ? finale.name : getMonsterDef(floorDef.monsterId).name;

    // Hero (redrawn only when what it shows changes)
    const key = `${mode}:${floor}:${record.best}`;
    if (key !== this.heroKey) {
      this.heroKey = key;
      this.hero.className = `tower-hero ${MODE_THEME[mode]}${floorDef.finale ? ' tower-hero--finale' : floorDef.boss ? ' tower-hero--boss' : ''}`;
      if (realm) this.hero.style.setProperty('--backdrop', `url("${new URL(realmBackdropUrl(realm.id), document.baseURI).href}")`);
      this.hero.style.setProperty('--accent', realm?.palette.accent ?? '#c9a5ff');
      setMonsterPortrait(this.portrait, floorDef.monsterId);
      this.portrait.setAttribute('aria-label', monsterName);
      setText(this.floorBig, `Floor ${floor}`);
      setText(this.enemyName, monsterName);
      setText(this.enemyRealm, floorDef.finale ? `${finale.title}. ${realm?.name ?? ''}` : realm?.name ?? '');
      const badges: El[] = [];
      if (floorDef.finale) badges.push(h('span', { class: 'tower-badge tower-badge--danger' }, [`Final boss · ${finale.difficulty}`]));
      else if (floorDef.boss) badges.push(h('span', { class: 'tower-badge tower-badge--boss' }, ['Realm boss']));
      if (floorDef.milestone && !floorDef.finale) badges.push(h('span', { class: 'tower-badge tower-badge--reward' }, ['Reward floor']));
      if (floorDef.lap > 0 && !floorDef.finale) badges.push(h('span', { class: 'tower-badge' }, ['Empowered']));
      badges.push(h('span', { class: 'tower-badge' }, [`${sim.towerFloorSeconds(mode, floor)}s`]));
      if (floor <= record.best) badges.push(h('span', { class: 'tower-badge tower-badge--clear' }, ['Cleared']));
      this.badges.replaceChildren(...badges);
      for (let f = 1; f <= TOWER_FLOORS; f++) {
        const el = this.spireFloors[f]!;
        setClass(el, 'spire-floor--cleared', f <= record.best);
        setClass(el, 'spire-floor--selected', f === floor);
      }
      this.spire.parentElement!.className = `tower-spire-wrap ${MODE_THEME[mode]}${record.best >= TOWER_FLOORS ? ' tower-spire-wrap--done' : ''}`;
    }

    // Status
    let status: string;
    if (active?.mode === mode) status = `Climbing now: floor ${active.floor}. ${active.newFloors} new floor${active.newFloors === 1 ? '' : 's'} cleared this climb.`;
    else if (active) status = `The ${TOWER_MODE_DEFS.find((m) => m.id === active.mode)?.name ?? 'Tower'} is being climbed. Leave it first.`;
    else if (lock) status = `Locked. ${lock}`;
    else if (mode === 'mythic' && record.best >= TOWER_FLOORS)
      status = `Endless climb: your best is floor ${record.best}. Floor ${nextFloor} is next. Every 10th floor pays crystals and a key.`;
    else if (record.best >= TOWER_FLOORS) status = `Conquered! ${finale.name} has fallen. Climb again any time.`;
    else status = record.best > 0 ? `Floor ${record.best} cleared. Floor ${nextFloor} is next.` : 'Ready. Floor 1 is next.';
    setText(this.status, status);
    setClass(this.status, 'tower-status--locked', !!lock);

    // Picker
    const idle = !lock && !active;
    this.slider.max = String(nextFloor);
    this.slider.value = String(floor);
    this.slider.disabled = !idle || nextFloor <= 1;
    this.prev.disabled = !idle || floor <= 1;
    this.more.disabled = !idle || floor >= nextFloor;
    this.toFirst.disabled = !idle || floor === 1;
    this.toNext.disabled = !idle || floor === nextFloor;
    setText(this.toNext, nextFloor > 1 ? `Next floor (${nextFloor})` : 'Next floor');
    setText(this.toFirst, mode === 'mythic' ? 'Floor 1 (race)' : 'Floor 1');
    this.start.disabled = !idle;
    this.start.hidden = active?.mode === mode;
    this.leave.hidden = active?.mode !== mode;
    setText(this.start, lock ? 'Locked' : `Climb from floor ${floor}`);

    // Stats
    setText(this.chips.best, bestLabel(mode, record.best));
    setText(this.chips.bonus, `+${PERCENT(sim.towerDamageBonus(mode))}`);
    setText(this.chips.climbs, formatNumber(record.attempts));
    setText(this.chips.kills, String(record.clears));

    this.updateRace();
    this.renderDetails(mode);

    const last = state.lastTower;
    if (last) {
      const name = TOWER_MODE_DEFS.find((m) => m.id === last.mode)?.name ?? 'Tower';
      const how = last.reason === 'cleared' ? 'You reached the top' : last.reason === 'left' ? 'You left early' : 'Time ran out';
      setText(this.lastResult, `${how}. ${name}, floor ${last.floor}: ${last.newFloors} new floor${last.newFloors === 1 ? '' : 's'} cleared, ${last.crystals} Realm Crystal${last.crystals === 1 ? '' : 's'} earned.`);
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
