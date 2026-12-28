import { CHARACTERS, getCharacter } from '../../content/characters';
import { BossOverlay } from './BossOverlay';
import { drawRunCard, shareRunCard } from './runCard';
import { RiftCloudError } from '../../cloud/RiftBoards';
import { getTitleDef } from '../../content/titles';
import {
  CHALLENGES,
  DAILY_ESSENCE,
  HEAT_MODS,
  HEAT_REWARD,
  MUTATORS,
  MUTATOR_ESSENCE,
  codexSets,
  dailyRift,
  getChallenge,
  heatOf,
  isoWeek,
  weeklyMutator,
} from '../../content/rift';
import { BOONS, ESSENCE_UPGRADES, FUSIONS, GUARDIAN_SECOND_PERKS, MASTERY_LEVELS, MASTERY_REWARDS, RIFT_EVENTS, getRiftBoss, masteryLevel, GUARDIAN_PERKS, RIFT, RIFT_BOSSES, RIFT_DOORS, RIFT_BOSS_EVERY, RIFT_SHOP, RIFT_STAGES, essenceUpgradeCost, getBoon, riftBossForStage, type BoonDef, type RiftShopItem } from '../../content/rift';
import { Decimal } from '../../core/bignum';
import { formatDay, formatDuration, formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import type { RiftSimulation } from '../../simulation/RiftSimulation';
import type { RiftRunEnd } from '../../simulation/state';
import { h, icon, setClass, setText, type El } from '../dom';
import { paintGuardian } from '../GuardiansPanel';
import { monsterPortrait } from '../monsterPortrait';
import { artOrSvg, loadPaintedArt, onPaintedArtReady } from '../paintedArt';
import { boonFamilySvg, fusionSvg } from '../paintedIcons';
import { ScreenOverlay } from '../ScreenOverlay';

export interface RiftUIHooks {
  toast(message: string, tone: 'good' | 'warn' | 'info'): void;
  banner(title: string, sub: string, kind: 'boss' | 'realm' | 'stage' | 'fail' | 'special'): void;
}

const RARITY_ORDER = ['legendary', 'rare', 'cursed', 'common'];
const RARITY_LABEL: Record<string, string> = { common: 'Common', rare: 'Rare', legendary: 'Legendary', cursed: 'Cursed' };
const SOURCE_TITLE: Record<string, string> = {
  stage: 'Choose a Boon',
  boss: 'Boss reward: choose a Boon',
  elite: 'Elite reward: choose a Boon',
  shrine: 'Shrine blessing: choose a Boon',
  start: 'Head Start: choose a Boon',
  shop: 'Choose a Boon',
};
type LobbyTab = 'play' | 'daily' | 'challenges' | 'bestiary' | 'codex' | 'boards';

/** Short tags for a run: Heat, the weekly mutator, Daily, challenge. */
export function runTags(r: { mode?: string; heat?: Record<string, number>; mutator?: string; challenge?: string }): string {
  const tags: string[] = [];
  if (r.mode === 'daily') tags.push('Daily');
  if (r.challenge) tags.push(getChallenge(r.challenge)?.name ?? r.challenge);
  const heat = heatOf(r.heat);
  if (heat) tags.push(`Heat ${heat}`);
  if (r.mutator) tags.push(MUTATORS.find((m) => m.id === r.mutator)?.name ?? r.mutator);
  return tags.join(' · ');
}

const END_TITLE: Record<string, string> = { won: 'The Rift is sealed!', timer: 'The stage collapsed', boss: 'Defeated by a Rift Boss', abandoned: 'Run abandoned' };

/**
 * Everything on screen for Rift Runs: the Rift button on the battle screen (locked until the first Rebirth), the
 * Rift lobby, the in-run strip with the collapse timer, Boon picks, the shop, the doors, the Rift Boss overlays and
 * the end-of-run summary. It reads the controller's Rift simulation and sends player commands back to it.
 */
export class RiftUI {
  readonly button: HTMLButtonElement;
  readonly strip: El;
  readonly mechLayer: El;
  readonly stamp: El;
  private readonly overlay = new BossOverlay();
  private readonly ghostText: El;
  private stampTimer = 0;
  readonly choiceModal: El;
  readonly summaryModal: El;
  readonly boonsModal: El;
  readonly lobby: ScreenOverlay;

  private readonly lobbyBody: El;
  private readonly stageText: El;
  private readonly timerFill: El;
  private readonly timerText: El;
  private readonly timerWrap: El;
  private readonly tokens: El;
  private readonly boonsBtn: HTMLButtonElement;
  private readonly choiceDialog: El;
  private readonly summaryDialog: El;
  private readonly boonsList: El;
  private choiceKey = '';
  private banishing = false;
  private pickGuardian: string | null = null;
  private lobbyTab: LobbyTab = 'play';
  private boardKind = 'deep';
  private unsubs: (() => void)[] = [];

  private readonly controller: GameController;
  private readonly hooks: RiftUIHooks;

  constructor(controller: GameController, hooks: RiftUIHooks) {
    this.controller = controller;
    this.hooks = hooks;
    this.button = h('button', { class: 'icon-btn rift-btn', type: 'button', 'data-testid': 'rift-button', 'aria-label': 'Rift Runs', title: 'Rift Runs' }, [
      h('img', { class: 'rift-btn-portal', src: '/assets/ui/rift/portal.webp', alt: '', draggable: 'false' }),
      h('span', { class: 'rift-btn-lock' }, [icon('lock', 'icon')]),
    ]) as HTMLButtonElement;
    this.button.addEventListener('click', () => this.onButton());

    this.stageText = h('span', { class: 'rift-stage', 'data-testid': 'rift-stage' });
    this.timerFill = h('div', { class: 'rift-timer-fill' });
    this.timerText = h('span', { class: 'rift-timer-text', 'data-testid': 'rift-timer' });
    this.timerWrap = h('div', { class: 'rift-timer' }, [h('span', { class: 'rift-timer-label' }, ['Collapse']), h('div', { class: 'rift-timer-track' }, [this.timerFill]), this.timerText]);
    this.tokens = h('span', { class: 'rift-tokens' });
    this.ghostText = h('span', { class: 'rift-ghost', 'data-testid': 'rift-ghost' });
    this.boonsBtn = h('button', { class: 'rift-chip', type: 'button', 'data-testid': 'rift-boons' }, ['Boons']) as HTMLButtonElement;
    const leave = h('button', { class: 'rift-chip rift-chip--leave', type: 'button', 'data-testid': 'rift-leave' }, ['Leave']);
    this.strip = h('div', { class: 'rift-strip hidden', 'data-testid': 'rift-strip' }, [
      h('div', { class: 'rift-strip-row' }, [this.stageText, this.tokens, this.boonsBtn, leave]),
      this.timerWrap,
      this.ghostText,
    ]);
    this.boonsBtn.addEventListener('click', () => this.openBoons());
    leave.addEventListener('click', () => {
      const practice = !!this.rift?.run.practice;
      this.controller.leaveRift();
      if (!practice) this.hooks.toast('Rift run saved. Come back any time from the Rift button.', 'info');
    });

    this.mechLayer = this.overlay.el;
    this.stamp = h('div', { class: 'rift-stamp hidden', 'data-testid': 'rift-stamp', 'aria-live': 'polite' });

    this.choiceDialog = h('div', { class: 'dialog rift-dialog', role: 'dialog', 'aria-modal': 'true' });
    this.choiceModal = h('div', { class: 'modal modal--rift', hidden: '', 'data-testid': 'rift-choice' }, [this.choiceDialog]);
    this.summaryDialog = h('div', { class: 'dialog rift-dialog rift-summary', role: 'dialog', 'aria-modal': 'true' });
    this.summaryModal = h('div', { class: 'modal modal--rift', hidden: '', 'data-testid': 'rift-summary' }, [this.summaryDialog]);
    this.boonsList = h('div', { class: 'rift-boon-list' });
    const boonsClose = h('button', { class: 'text-btn', type: 'button' }, ['Close']);
    this.boonsModal = h('div', { class: 'modal modal--rift', hidden: '', 'data-testid': 'rift-boons-modal' }, [
      h('div', { class: 'dialog rift-dialog', role: 'dialog', 'aria-modal': 'true' }, [
        h('div', { class: 'dialog-head' }, [h('h2', {}, ['Your Boons']), h('span')]),
        h('div', { class: 'dialog-body', 'data-scroll': '' }, [this.boonsList]),
        h('div', { class: 'dialog-actions' }, [boonsClose]),
      ]),
    ]);
    boonsClose.addEventListener('click', () => (this.boonsModal.hidden = true));
    this.boonsModal.addEventListener('click', (e) => {
      if (e.target === this.boonsModal) this.boonsModal.hidden = true;
    });
    for (const el of [this.choiceModal, this.summaryModal, this.boonsModal, this.mechLayer, this.strip]) el.addEventListener('pointerdown', (e) => e.stopPropagation());

    this.lobbyBody = h('div', { class: 'rift-lobby', 'data-testid': 'rift-lobby' });
    this.lobby = new ScreenOverlay({ id: 'rift', title: 'Rift Runs' }, this.lobbyBody, { onOpen: () => this.renderLobby() });

    void loadPaintedArt();
    onPaintedArtReady(() => {
      if (!this.boonsModal.hidden) this.openBoons();
      if (this.lobby.isOpen) this.renderLobby();
    });
  }

  get elements(): El[] {
    return [this.button, this.strip, this.mechLayer, this.stamp, this.lobby.el, this.choiceModal, this.boonsModal, this.summaryModal];
  }

  private get rift(): RiftSimulation | null {
    return this.controller.rift;
  }

  private fmt(v: Decimal | number): string {
    return formatNumber(v, { notation: this.controller.settings.notation });
  }

  // ---------------------------------------------------------------- Mode changes

  /** Called after the controller switches between the main game and the Rift. */
  onModeChanged(): void {
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
    this.choiceKey = '';
    this.banishing = false;
    this.overlay.clear();
    this.hideStamp();
    this.choiceModal.hidden = true;
    this.boonsModal.hidden = true;
    this.lobby.close();
    const rift = this.rift;
    if (!rift) {
      this.summaryModal.hidden = true;
      return;
    }
    const ev = rift.events;
    this.unsubs.push(
      ev.on('riftChoice', () => this.renderChoice(true)),
      ev.on('riftEnded', ({ end }) => this.showSummary(end)),
      ev.on('riftBossBeaten', ({ name, grade }) => this.hooks.banner(`${name} defeated`, `Grade ${grade}`, 'realm')),
      ev.on('riftMech', ({ result }) => this.flashMech(result)),
      ev.on('riftStamp', ({ title, text, kind }) => this.showStamp(title, text, kind)),
      ev.on('monsterSpawned', ({ monster }) => {
        if (monster.riftBoss) {
          const boss = getRiftBoss(monster.riftBoss);
          if (boss) this.hooks.banner(boss.name, boss.howTo, 'boss');
        } else if (monster.elite) this.hooks.banner('Elite', 'A stronger foe. Beat it for a Legendary choice.', 'special');
      }),
    );
    if (rift.run.over) this.showSummary(rift.run.over);
    else this.renderChoice(true);
  }

  // ---------------------------------------------------------------- Rift button and lobby

  private onButton(): void {
    if (!this.controller.riftUnlocked) {
      this.controller.audio.play('denied');
      this.hooks.toast(`The Rift opens after your first Rebirth. Reach stage ${this.controller.main.cfg.rebirth.stage} and Rebirth from the Skills tab.`, 'info');
      return;
    }
    this.controller.audio.play('ui');
    this.lobby.open();
  }

  private renderLobby(): void {
    const c = this.controller;
    const p = c.main.state.riftProfile;
    const saved = c.savedRiftRun();
    const run = saved?.rift && !saved.rift.over ? saved : null;
    if (saved?.rift?.over) c.discardRiftRun();
    this.lobby.setMeta(`${p.essence} Essence`);
    const parts: El[] = [];

    parts.push(
      h('div', { class: 'rift-hero' }, [
        h('img', { class: 'rift-hero-portal', src: '/assets/ui/rift/portal.webp', alt: '', draggable: 'false' }),
        h('div', {}, [
          h('h3', {}, ['Enter the Rift']),
          h('p', { class: this.lobbyTab === 'play' ? '' : 'rift-hero-more' }, [
            `${RIFT_STAGES} stages that get much harder as you go. Pick Boons as you climb, beat a Rift Boss every ${RIFT_BOSS_EVERY} stages, and finish each stage before it collapses. Fail and the run is over. Your main game is not touched.`,
          ]),
        ]),
        h('dl', { class: 'rift-record' }, [
          h('dt', {}, ['Best stage']),
          h('dd', {}, [String(p.bestStage)]),
          h('dt', {}, ['Runs']),
          h('dd', {}, [String(p.runs)]),
          h('dt', {}, ['Wins']),
          h('dd', {}, [String(p.wins)]),
          h('dt', {}, ['Essence']),
          h('dd', { 'data-testid': 'rift-essence' }, [String(p.essence)]),
        ]),
      ]),
    );

    if (run?.rift) {
      const r = run.rift;
      const g = getCharacter(r.guardian);
      const cont = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'rift-continue' }, ['Continue run']);
      const abandon = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'rift-abandon' }, ['Abandon']);
      cont.addEventListener('click', () => {
        this.lobby.close();
        c.enterRift(run);
      });
      let armed = false;
      abandon.addEventListener('click', () => {
        if (!armed) {
          armed = true;
          setText(abandon, 'Tap again to abandon (Essence is still paid)');
          return;
        }
        c.abandonRiftRun();
        this.renderLobby();
      });
      parts.push(
        h('section', { class: 'rift-card rift-card--run' }, [
          h('h4', {}, [r.mode === 'daily' ? 'Daily Rift in progress' : r.challenge ? `${getChallenge(r.challenge)?.name ?? 'Challenge'} in progress` : 'Run in progress']),
          h('p', {}, [`${g?.name ?? 'Guardian'} · stage ${run.stage} of ${RIFT_STAGES} · ${Object.keys(r.boons).length} Boons${runTags(r) ? ` · ${runTags(r)}` : ''}`]),
          h('div', { class: 'rift-actions' }, [abandon, cont]),
        ]),
      );
    }

    const tabs: [LobbyTab, string][] = [
      ['play', 'Play'],
      ['daily', 'Daily'],
      ['challenges', 'Challenges'],
      ['bestiary', 'Bestiary'],
      ['codex', 'Codex'],
      ['boards', 'Boards'],
    ];
    parts.push(
      h(
        'div',
        { class: 'rift-tabs', role: 'tablist' },
        tabs.map(([id, label]) => {
          const b = h('button', { class: `rift-tab${this.lobbyTab === id ? ' rift-tab--on' : ''}`, type: 'button', role: 'tab', 'data-testid': `rift-tab-${id}`, 'aria-selected': String(this.lobbyTab === id) }, [label]);
          b.addEventListener('click', () => {
            this.lobbyTab = id;
            this.renderLobby();
          });
          return b;
        }),
      ),
    );
    const busy = !!run;
    if (this.lobbyTab === 'play') {
      if (!busy) parts.push(this.guardianPicker(), this.heatCard());
      parts.push(this.upgradesCard());
      const history = this.historyCard();
      if (history) parts.push(history);
    } else if (this.lobbyTab === 'daily') parts.push(this.dailyCard(busy));
    else if (this.lobbyTab === 'challenges') parts.push(this.challengesCard(busy));
    else if (this.lobbyTab === 'bestiary') parts.push(this.bossesCard());
    else if (this.lobbyTab === 'codex') parts.push(this.codexCard());
    else parts.push(this.boardsCard());
    this.lobbyBody.replaceChildren(...parts);
  }

  // ---------------------------------------------------------------- Lobby: Heat, Daily, challenges, codex, boards

  private heatCard(): El {
    const c = this.controller;
    const p = c.main.state.riftProfile;
    const mut = weeklyMutator(Date.now());
    const toggle = h('button', { class: `rift-chip${p.mutatorOn ? ' rift-chip--on' : ''}`, type: 'button', 'data-testid': 'rift-mutator' }, [p.mutatorOn ? 'On' : 'Off']);
    toggle.addEventListener('click', () => {
      c.setMutator(!p.mutatorOn);
      this.renderLobby();
    });
    const weekly = h('div', { class: 'rift-mod' }, [
      h('div', {}, [
        h('b', {}, [`This week: ${mut.name}`]),
        h('p', {}, [`${mut.text} +${Math.round(MUTATOR_ESSENCE * 100)}% Essence.${p.weekly.week === isoWeek(Date.now()) && p.weekly.stage ? ` Your best this week: stage ${p.weekly.stage}.` : ''}`]),
      ]),
      toggle,
    ]);
    if (!c.heatUnlocked) {
      return h('section', { class: 'rift-card' }, [
        h('h4', {}, ['Weekly mutator']),
        weekly,
        h('p', { class: 'rift-dim rift-locked' }, ['Heat (harder runs for bigger rewards) opens after your first win at stage 100.']),
      ]);
    }
    const heat = heatOf(p.heatPreset);
    const rows = HEAT_MODS.map((m) => {
      const level = p.heatPreset[m.id] ?? 0;
      const minus = h('button', { class: 'rift-step', type: 'button', 'aria-label': `Lower ${m.name}` }, ['−']);
      const plus = h('button', { class: 'rift-step', type: 'button', 'aria-label': `Raise ${m.name}`, 'data-testid': `rift-heat-${m.id}` }, ['+']);
      if (level <= 0) minus.setAttribute('disabled', '');
      if (level >= m.max) plus.setAttribute('disabled', '');
      minus.addEventListener('click', () => {
        c.setHeat(m.id, level - 1);
        this.renderLobby();
      });
      plus.addEventListener('click', () => {
        c.setHeat(m.id, level + 1);
        this.renderLobby();
      });
      return h('div', { class: 'rift-mod' }, [
        h('div', {}, [h('b', {}, [m.name]), h('span', { class: 'rift-pips' }, [`${level}/${m.max}`]), h('p', {}, [m.text])]),
        h('div', { class: 'rift-stepper' }, [minus, plus]),
      ]);
    });
    return h('section', { class: 'rift-card', 'data-testid': 'rift-heat' }, [
      h('h4', {}, [`Heat ${heat}`, h('span', { class: 'rift-dim' }, [` · best won: ${p.heatBest}`])]),
      h('p', { class: 'rift-dim' }, [`Each Heat adds +${Math.round(HEAT_REWARD.essencePerHeat * 100)}% Essence and +${Math.round(HEAT_REWARD.crystalsPerHeat * 100)}% crystals. Win at Heat 10 for the Heatwalker title.`]),
      ...rows,
      h('h4', { class: 'rift-subhead' }, ['Weekly mutator']),
      weekly,
    ]);
  }

  private dailyCard(busy: boolean): El {
    const c = this.controller;
    const p = c.main.state.riftProfile;
    const today = dailyRift(Date.now());
    const g = getCharacter(today.guardian);
    const done = p.daily.day === today.day;
    const start = h('button', { class: 'buy-btn', type: 'button', 'data-testid': 'rift-daily-start' }, [c.dailyOpen ? 'Start the Daily Rift' : 'Come back tomorrow']);
    if (!c.dailyOpen || busy) start.setAttribute('disabled', '');
    else start.classList.add('buy-btn--ready');
    start.addEventListener('click', () => {
      this.lobby.close();
      if (!c.startDaily()) this.hooks.toast('The Daily Rift could not start.', 'warn');
    });
    const board = h('div', { class: 'rift-board', 'data-testid': 'rift-daily-board' });
    this.loadBoard(board, 'daily', today.day);
    return h('section', { class: 'rift-card', 'data-testid': 'rift-daily' }, [
      h('h4', {}, [`Daily Rift · ${formatDay(today.day)}`]),
      h('p', {}, [
        `Everyone plays the same Rift today: the same Guardian (${g?.name ?? today.guardian}, lent to you if needed), the same Boon offers, doors and events. No Essence upgrades or mastery: pure skill. `,
        h('b', {}, ['One counted attempt a day.']),
        ` +${Math.round(DAILY_ESSENCE * 100)}% Essence.`,
      ]),
      h('p', { class: 'rift-dim' }, [done ? (p.daily.done ? `Today's attempt: stage ${p.daily.stage}.` : 'Today’s attempt is in progress.') : busy ? 'Finish or abandon your current run first.' : 'You have not played today.']),
      h('div', { class: 'rift-actions' }, [start]),
      h('h4', { class: 'rift-subhead' }, ["Today's board"]),
      board,
    ]);
  }

  private challengesCard(busy: boolean): El {
    const c = this.controller;
    const p = c.main.state.riftProfile;
    const guardian = this.pickGuardian ?? c.main.state.cosmetics.character ?? '';
    const rows = CHALLENGES.map((ch) => {
      const open = p.bestStage >= ch.unlock;
      const best = p.challenges[ch.id] ?? 0;
      const won = c.main.state.titles.includes(ch.title);
      const go = h('button', { class: 'buy-btn buy-btn--sm', type: 'button', 'data-testid': `rift-challenge-${ch.id}` }, [open ? 'Start' : `Stage ${ch.unlock}`]);
      if (open && !busy) go.classList.add('buy-btn--ready');
      else go.setAttribute('disabled', '');
      go.addEventListener('click', () => {
        this.lobby.close();
        if (!c.startChallenge(ch.id, guardian)) this.hooks.toast('That challenge could not start.', 'warn');
      });
      return h('div', { class: `rift-mod${open ? '' : ' rift-locked'}` }, [
        h('div', {}, [
          h('b', {}, [ch.name]),
          h('span', { class: 'rift-dim' }, [best ? ` · best stage ${best}` : '']),
          ...(won ? [h('span', { class: 'rift-title-badge' }, [getTitleDef(ch.title)?.name ?? ''])] : []),
          h('p', {}, [open ? ch.text : `Reach stage ${ch.unlock} in the Rift to unlock.`]),
        ]),
        go,
      ]);
    });
    return h('section', { class: 'rift-card', 'data-testid': 'rift-challenges' }, [
      h('h4', {}, ['Challenge runs']),
      h('p', { class: 'rift-dim' }, [
        `Fixed rules, their own boards, and a title for clearing stage 100. They use the Guardian chosen on the Play tab (${getCharacter(guardian)?.name ?? 'none'}).${busy ? ' Finish or abandon your current run first.' : ''}`,
      ]),
      ...rows,
    ]);
  }

  private codexCard(): El {
    const c = this.controller;
    const p = c.main.state.riftProfile;
    const sets = codexSets().map((set) => {
      const found = set.id === 'fusions' ? p.fusions : p.boonsSeen;
      const have = set.ids.filter((id) => found.includes(id)).length;
      const claimed = p.codexClaimed.includes(set.id);
      const names = set.ids.map((id) => {
        const known = found.includes(id);
        const name = set.id === 'fusions' ? FUSIONS.find((f) => f.id === id)?.name : getBoon(id)?.name;
        const rarity = set.id === 'fusions' ? 'fusion' : (getBoon(id)?.rarity ?? 'common');
        const iconSlot =
          set.id === 'fusions'
            ? artOrSvg('rift/fusions', id, fusionSvg(id), 'rift-codex-art')
            : artOrSvg('rift/boon-families', getBoon(id)?.family ?? 'luck', boonFamilySvg(getBoon(id)?.family ?? 'luck'), 'rift-codex-art');
        return h('span', { class: `rift-codex-boon${known ? ` rift-codex-boon--${rarity}` : ' rift-codex-boon--unknown'}`, title: known ? (name ?? id) : 'Not found yet' }, [
          iconSlot,
          known ? (name ?? id) : '???',
        ]);
      });
      const claim = h('button', { class: 'buy-btn buy-btn--sm', type: 'button', 'data-testid': `rift-codex-${set.id}` }, [claimed ? 'Claimed' : `+${set.essence} Essence`]);
      if (claimed || have < set.ids.length) claim.setAttribute('disabled', '');
      else claim.classList.add('buy-btn--ready');
      claim.addEventListener('click', () => {
        if (c.claimCodexSet(set.id)) this.renderLobby();
      });
      return h('div', { class: 'rift-codex-set' }, [
        h('div', { class: 'rift-codex-head' }, [h('b', {}, [set.name]), h('span', { class: 'rift-dim' }, [` ${have}/${set.ids.length}`]), claim]),
        h('div', { class: 'rift-codex-boons' }, names),
      ]);
    });
    const total = BOONS.length + FUSIONS.length;
    const have = p.boonsSeen.filter((id) => getBoon(id)).length + p.fusions.length;
    return h('section', { class: 'rift-card', 'data-testid': 'rift-codex' }, [
      h('h4', {}, [`Boon codex · ${have}/${total}`]),
      h('p', { class: 'rift-dim' }, ['Every Boon you pick and every fusion you make is recorded. Complete a family for Essence.']),
      ...sets,
    ]);
  }

  private boardsCard(): El {
    const kinds: [string, string][] = [
      ['deep', 'Deep Rift'],
      ['heat', 'Heat'],
      ['daily', 'Daily'],
      ...CHALLENGES.map((ch) => [`ch:${ch.id}`, ch.name] as [string, string]),
    ];
    const board = h('div', { class: 'rift-board', 'data-testid': 'rift-board' });
    const pick = h(
      'div',
      { class: 'rift-board-pick' },
      kinds.map(([id, label]) => {
        const b = h('button', { class: `rift-chip${this.boardKind === id ? ' rift-chip--on' : ''}`, type: 'button', 'data-testid': `rift-board-${id}` }, [label]);
        b.addEventListener('click', () => {
          this.boardKind = id;
          this.renderLobby();
        });
        return b;
      }),
    );
    this.loadBoard(board, this.boardKind, null);
    const race = h('div', { class: 'rift-board', 'data-testid': 'rift-guild-race' });
    this.loadGuildRace(race);
    return h('section', { class: 'rift-card' }, [
      h('h4', {}, ['Rift boards']),
      h('p', { class: 'rift-dim' }, [this.controller.riftBoards?.signedIn ? 'Your runs post here as they end.' : 'Sign in and choose a leaderboard name (Ranks) to post your runs.']),
      pick,
      board,
      h('h4', { class: 'rift-subhead' }, ['Guild Rift race (this week)']),
      h('p', { class: 'rift-dim' }, ['Every Rift stage a guild member clears counts for their guild.']),
      race,
    ]);
  }

  private loadBoard(el: El, kind: string, period: string | null): void {
    const boards = this.controller.riftBoards;
    if (!boards) {
      el.replaceChildren(h('p', { class: 'rift-dim' }, ['Boards need an internet connection and cloud saves.']));
      return;
    }
    el.replaceChildren(h('p', { class: 'rift-dim' }, ['Loading…']));
    boards
      .board(kind, period)
      .then((b) => {
        if (!el.isConnected) return;
        if (!b.top.length) {
          el.replaceChildren(h('p', { class: 'rift-dim' }, ['No runs posted yet. Be the first!']));
          return;
        }
        el.replaceChildren(
          ...b.top.map((row) =>
            h('div', { class: `rift-board-row${row.you ? ' rift-board-row--you' : ''}` }, [
              h('span', { class: 'rift-history-rank' }, [`#${row.rank}`]),
              h('div', {}, [
                h('b', {}, [row.name]),
                h('span', { class: 'rift-dim' }, [` · ${getCharacter(row.guardian)?.name ?? row.guardian}`]),
                h('p', {}, [row.build.slice(0, 4).join(', ')]),
              ]),
              h('span', { class: 'rift-board-score' }, [kind === 'heat' ? `Heat ${row.heat} · ${row.stage}` : `Stage ${row.stage}`]),
            ]),
          ),
          ...(b.me && !b.top.some((r) => r.you) ? [h('p', { class: 'rift-dim' }, [`You: #${b.me.rank}, stage ${b.me.stage} (of ${b.players})`])] : []),
        );
      })
      .catch((e: unknown) => {
        if (!el.isConnected) return;
        el.replaceChildren(h('p', { class: 'rift-dim' }, [e instanceof RiftCloudError && e.missing ? 'Rift boards are not switched on yet.' : 'The boards could not load. Try again later.']));
      });
  }

  private loadGuildRace(el: El): void {
    const boards = this.controller.riftBoards;
    if (!boards) {
      el.replaceChildren(h('p', { class: 'rift-dim' }, ['Needs cloud saves.']));
      return;
    }
    el.replaceChildren(h('p', { class: 'rift-dim' }, ['Loading…']));
    boards
      .guildRace()
      .then((race) => {
        if (!el.isConnected) return;
        const rows: El[] = race.top.map((g) =>
          h('div', { class: `rift-board-row${g.yours ? ' rift-board-row--you' : ''}` }, [h('span', { class: 'rift-history-rank' }, [`#${g.rank}`]), h('b', {}, [g.name]), h('span', { class: 'rift-board-score' }, [`${g.stages} stages`])]),
        );
        if (race.mine) {
          rows.push(
            h('p', { class: 'rift-dim' }, [`${race.mine.name}: ${race.mine.stages} stages${race.mine.rank ? `, #${race.mine.rank}` : ''}. ${race.mine.members.map((m) => `${m.name} ${m.stages}`).join(' · ')}`]),
          );
        } else rows.push(h('p', { class: 'rift-dim' }, ['Join a guild (Guilds, in the menu) to race.']));
        el.replaceChildren(...(rows.length ? rows : [h('p', { class: 'rift-dim' }, ['No guild has cleared a Rift stage this week yet.'])]));
      })
      .catch((e: unknown) => {
        if (!el.isConnected) return;
        el.replaceChildren(h('p', { class: 'rift-dim' }, [e instanceof RiftCloudError && e.missing ? 'The guild Rift race is not switched on yet.' : 'The race could not load. Try again later.']));
      });
  }

  private guardianPicker(): El {
    const c = this.controller;
    const owned = CHARACTERS.filter((def) => c.main.ownsGuardian(def.id));
    if (!this.pickGuardian || !owned.some((d) => d.id === this.pickGuardian)) this.pickGuardian = c.main.state.cosmetics.character ?? owned[0]?.id ?? null;
    const detail = h('div', { class: 'rift-perk-detail', 'data-testid': 'rift-perk' });
    const start = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'rift-start' }, ['Enter the Rift']);
    const grid = h('div', { class: 'rift-guardians' });
    const pending: [HTMLCanvasElement, (typeof owned)[number]][] = [];
    const showDetail = () => {
      const id = this.pickGuardian;
      const perk = id ? GUARDIAN_PERKS[id] : undefined;
      const second = id ? GUARDIAN_SECOND_PERKS[id] : undefined;
      const boon = perk ? getBoon(perk.boon) : undefined;
      const boon2 = second ? getBoon(second.boon) : undefined;
      const xp = id ? (c.main.state.riftProfile.mastery[id] ?? 0) : 0;
      const level = masteryLevel(xp);
      const next = MASTERY_LEVELS[level];
      const lines: El[] = [];
      if (perk && boon) lines.push(h('p', {}, [h('b', {}, [perk.name]), `: starts every run with ${boon.name} (${boon.text[0]}).`]));
      if (second && boon2)
        lines.push(h('p', { class: level >= 2 ? '' : 'rift-locked' }, [h('b', {}, [second.name]), level >= 2 ? `: also starts with ${boon2.name}.` : `: unlocks at mastery 2 (${boon2.name}).`]));
      const bar = h('div', { class: 'rift-mastery-bar' }, [h('div', { class: 'rift-mastery-fill', style: `transform:scaleX(${next ? Math.min(1, xp / next) : 1})` })]);
      lines.push(
        h('div', { class: 'rift-mastery', 'data-testid': 'rift-mastery' }, [
          h('span', {}, [`Mastery ${level}/${MASTERY_LEVELS.length}`]),
          bar,
          h('span', { class: 'rift-dim' }, [next ? `${xp}/${next}: ${MASTERY_REWARDS[level]}` : 'Mastered']),
        ]),
      );
      detail.replaceChildren(...lines);
    };
    for (const def of owned) {
      const canvas = h('canvas', { class: 'rift-g-art', width: '96', height: '120', 'aria-hidden': 'true' }) as HTMLCanvasElement;
      pending.push([canvas, def]);
      const perk = GUARDIAN_PERKS[def.id];
      const mastery = masteryLevel(c.main.state.riftProfile.mastery[def.id] ?? 0);
      const btn = h('button', { class: `rift-g${def.id === this.pickGuardian ? ' rift-g--on' : ''}`, type: 'button', 'data-guardian': def.id, 'data-testid': `rift-g-${def.id}` }, [
        canvas,
        ...(mastery > 1 ? [h('span', { class: 'rift-g-mastery' }, [String(mastery)])] : []),
        h('span', { class: 'rift-g-name' }, [def.name]),
        h('span', { class: 'rift-g-perk' }, [perk?.name ?? '']),
      ]);
      btn.addEventListener('click', () => {
        this.pickGuardian = def.id;
        for (const b of grid.querySelectorAll('.rift-g')) setClass(b as El, 'rift-g--on', (b as El).dataset.guardian === def.id);
        showDetail();
      });
      grid.append(btn);
    }
    const paint = (tries: number) => {
      const left = pending.filter(([cv, def]) => cv.isConnected && !paintGuardian(cv, def));
      pending.splice(0, pending.length, ...left);
      if (left.length && tries < 20) window.setTimeout(() => paint(tries + 1), 350);
    };
    window.setTimeout(() => paint(0), 0);
    showDetail();
    start.addEventListener('click', () => {
      if (!this.pickGuardian) return;
      this.lobby.close();
      if (!c.startRift(this.pickGuardian)) this.hooks.toast('The Rift could not open right now. Leave the Tower first.', 'warn');
    });
    return h('section', { class: 'rift-card' }, [
      h('h4', {}, ['Choose your Guardian']),
      h('p', { class: 'rift-dim' }, ['Every Guardian brings a perk: a Boon they always start with. Your levels, gear and companions stay in the main game; each run starts fresh.']),
      grid,
      detail,
      h('div', { class: 'rift-actions' }, [start]),
    ]);
  }

  private upgradesCard(): El {
    const c = this.controller;
    const p = c.main.state.riftProfile;
    const rows = ESSENCE_UPGRADES.map((u) => {
      const level = p.upgrades[u.id] ?? 0;
      const cost = essenceUpgradeCost(u.id, level);
      const buy = h('button', { class: 'buy-btn buy-btn--sm', type: 'button', 'data-testid': `rift-up-${u.id}` }, [cost === null ? 'Max' : `${cost} Essence`]);
      if (cost === null || p.essence < cost) buy.setAttribute('disabled', '');
      else buy.classList.add('buy-btn--ready');
      buy.addEventListener('click', () => {
        if (c.buyRiftUpgrade(u.id)) this.renderLobby();
      });
      return h('div', { class: 'rift-up' }, [
        h('div', {}, [h('b', {}, [u.name]), h('span', { class: 'rift-pips' }, [`${level}/${u.costs.length}`]), h('p', {}, [u.text])]),
        buy,
      ]);
    });
    return h('section', { class: 'rift-card' }, [
      h('h4', {}, ['Essence upgrades']),
      h('p', { class: 'rift-dim' }, ['Essence is earned on every run, win or lose. Upgrades last forever.']),
      ...rows,
    ]);
  }

  private bossesCard(): El {
    const c = this.controller;
    const p = c.main.state.riftProfile;
    const rows: El[] = [];
    for (const base of RIFT_BOSSES) {
      for (const boss of [base, getRiftBoss(`${base.id}-deep`)]) {
        if (!boss) continue;
        const met = boss.id in p.bosses;
        if (boss.stage > RIFT_STAGES && !met) continue;
        const grade = p.bosses[boss.id];
        const hint = p.hints.includes(base.id);
        const practice = h('button', { class: 'rift-chip', type: 'button', 'data-testid': `rift-practice-${boss.id}` }, ['Practice']);
        if (!met) practice.setAttribute('disabled', '');
        practice.addEventListener('click', () => {
          const guardian = this.pickGuardian ?? c.main.state.cosmetics.character;
          if (!guardian) return;
          // A run in progress stays saved; Practice runs beside it and never touches it.
          this.lobby.close();
          if (!c.startPractice(guardian, boss.id)) this.hooks.toast('Practice could not start right now.', 'warn');
        });
        rows.push(
          h('div', { class: `rift-boss${met ? '' : ' rift-boss--hidden'}` }, [
            h('span', { class: 'rift-boss-art' }, [
              monsterPortrait(boss.art, 'rift-boss-portrait'),
              ...(grade ? [h('span', { class: `rift-grade rift-grade--${grade}` }, [grade])] : []),
            ]),
            h('div', { class: 'rift-boss-text' }, [
              h('b', {}, [met ? boss.name : '???']),
              h('span', { class: 'rift-dim' }, [` · stage ${boss.stage}`]),
              h('p', {}, [met ? boss.howTo : `Reach stage ${boss.stage} to meet it.`]),
              ...(met && hint ? [h('p', { class: 'rift-hint' }, [h('b', {}, ['Hint: ']), base.hint])] : met ? [h('p', { class: 'rift-hint rift-hint--locked' }, ['Lose to it once to unlock a hint.'])] : []),
            ]),
            practice,
          ]),
        );
      }
    }
    return h('section', { class: 'rift-card', 'data-testid': 'rift-bestiary' }, [
      h('h4', {}, ['Rift Bestiary']),
      h('p', { class: 'rift-dim' }, ['Every boss has a trick to learn. Practice any boss you have met: no rewards, no fail, just learning.']),
      ...rows,
    ]);
  }

  private historyCard(): El | null {
    const p = this.controller.main.state.riftProfile;
    if (!p.history.length) return null;
    const rows = p.history.map((e, i) =>
      h('div', { class: 'rift-history-row' }, [
        h('span', { class: 'rift-history-rank' }, [`#${i + 1}`]),
        h('div', {}, [
          h('b', {}, [`Stage ${e.stage}`]),
          h('span', { class: 'rift-dim' }, [` · ${getCharacter(e.guardian)?.name ?? e.guardian} · ${formatDuration(e.seconds)}`]),
          h('p', {}, [
            [
              ...e.fusions.map((id) => FUSIONS.find((f) => f.id === id)?.name ?? id),
              ...Object.keys(e.boons)
                .map((id) => getBoon(id))
                .filter((b): b is BoonDef => !!b && b.rarity === 'legendary')
                .map((b) => b.name),
            ]
              .slice(0, 4)
              .join(', ') || `${Object.keys(e.boons).length} Boons`,
          ]),
        ]),
        h('span', { class: 'rift-grades' }, Object.values(e.grades).slice(-5).map((g) => h('span', { class: `rift-grade rift-grade--${g}` }, [g]))),
      ]),
    );
    return h('section', { class: 'rift-card', 'data-testid': 'rift-history' }, [
      h('h4', {}, ['Best runs']),
      h('p', { class: 'rift-dim' }, [`Fusions found: ${p.fusions.length}/${FUSIONS.length}. During a run, the bar under the timer shows how you compare with your best run.`]),
      ...rows,
    ]);
  }

  // ---------------------------------------------------------------- Choices: Boons, shop, doors

  private renderChoice(force = false): void {
    const rift = this.rift;
    const choice = rift?.run.choice ?? null;
    if (!rift || !choice || rift.run.over) {
      this.choiceModal.hidden = true;
      this.choiceKey = '';
      return;
    }
    const key = JSON.stringify(choice) + `|${rift.run.rerolls}|${rift.run.banishes}|${this.banishing}|${rift.state.gold.toString()}`;
    if (!force && key === this.choiceKey) return;
    this.choiceKey = key;
    this.choiceModal.hidden = false;
    if (choice.kind === 'boon') this.renderBoonChoice(rift, choice.options, choice.source);
    else if (choice.kind === 'shop') this.renderShop(rift, choice.offers, choice.discount ?? 1);
    else if (choice.kind === 'doors') this.renderDoors(rift, choice.doors);
    else if (choice.kind === 'event') this.renderEvent(rift, choice.event);
    else this.renderDeep(rift);
  }

  private renderEvent(rift: RiftSimulation, id: string): void {
    const def = RIFT_EVENTS.find((e) => e.id === id);
    if (!def) return;
    const options = def.options.map((o) => {
      const b = h('button', { class: 'rift-event-opt', type: 'button', 'data-testid': `rift-event-${o.id}` }, [h('b', {}, [o.label]), h('span', {}, [o.text])]);
      b.addEventListener('click', () => {
        if (rift.chooseEvent(o.id)) this.controller.audio.play('ui');
        this.renderChoice(true);
      });
      return b;
    });
    this.choiceDialog.replaceChildren(
      h('div', { class: 'dialog-head' }, [h('h2', {}, [def.name]), h('span', { class: 'rift-dim' }, ['Mystery'])]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [h('p', { class: 'rift-event-text' }, [def.text]), h('div', { class: 'rift-event-opts' }, options)]),
    );
  }

  private renderDeep(rift: RiftSimulation): void {
    const seal = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'rift-seal' }, ['Seal the Rift (end as a win)']);
    const deeper = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'rift-deeper' }, ['Go deeper']);
    seal.addEventListener('click', () => rift.chooseDeep(false));
    deeper.addEventListener('click', () => {
      rift.chooseDeep(true);
      this.renderChoice(true);
    });
    this.choiceDialog.replaceChildren(
      h('div', { class: 'dialog-head' }, [h('h2', {}, ['The Rift is sealed… almost']), h('span')]),
      h('div', { class: 'dialog-body' }, [
        h('p', {}, ['You cleared all 100 stages. The win is yours either way.']),
        h('p', { class: 'rift-dim' }, ['Seal it now and bank everything, or step into the Deep Rift: endless stages, every boss remixed and harder, for a high score and more rewards. The run still ends on the first fail.']),
      ]),
      h('div', { class: 'dialog-actions' }, [seal, deeper]),
    );
  }

  private boonCard(rift: RiftSimulation, def: BoonDef, onPick: () => void): El {
    const level = rift.level(def.id);
    const held = Object.keys(rift.run.boons);
    const synergy = (def.synergy ?? []).filter((id) => held.includes(id));
    const fusion = level === 0 ? FUSIONS.find((f) => f.parts.includes(def.id) && held.includes(f.parts[0] === def.id ? f.parts[1] : f.parts[0])) : undefined;
    const known = fusion && this.controller.main.state.riftProfile.fusions.includes(fusion.id);
    const next = def.text[Math.min(level, def.text.length - 1)];
    const familyIcon = fusion
      ? artOrSvg('rift/fusions', fusion.id, fusionSvg(fusion.id), 'boon-card-icon')
      : artOrSvg('rift/boon-families', def.family, boonFamilySvg(def.family), 'boon-card-icon');
    const card = h('button', { class: `boon-card boon-card--${def.rarity}${synergy.length ? ' boon-card--synergy' : ''}`, type: 'button', 'data-boon': def.id, 'data-testid': `boon-${def.id}` }, [
      familyIcon,
      h('span', { class: 'boon-rarity' }, [RARITY_LABEL[def.rarity] + (level > 0 ? ` · Level ${level + 1}` : '')]),
      h('b', { class: 'boon-name' }, [def.name]),
      h('span', { class: 'boon-text' }, [next]),
      ...(fusion ? [h('span', { class: 'boon-fuse' }, [known ? `Fuses into ${fusion.name}` : 'Fuses with a Boon you hold!'])] : synergy.length ? [h('span', { class: 'boon-syn' }, [`Combos with ${synergy.map((id) => getBoon(id)?.name ?? id).join(', ')}`])] : []),
    ]);
    if (fusion) card.classList.add('boon-card--fuse');
    card.addEventListener('click', onPick);
    return card;
  }

  private renderBoonChoice(rift: RiftSimulation, options: string[], source: string): void {
    const cards = options
      .map((id) => getBoon(id))
      .filter((d): d is BoonDef => !!d)
      .map((def) =>
        this.boonCard(rift, def, () => {
          if (this.banishing) {
            this.banishing = false;
            if (rift.banish(def.id)) this.hooks.toast(`${def.name} is banished for this run.`, 'info');
          } else if (rift.chooseBoon(def.id)) this.controller.audio.play('discovery');
          this.renderChoice(true);
        }),
      );
    const reroll = h('button', { class: 'rift-chip', type: 'button', 'data-testid': 'rift-reroll' }, [`Reroll (${rift.run.rerolls})`]);
    const banish = h('button', { class: `rift-chip${this.banishing ? ' rift-chip--armed' : ''}`, type: 'button', 'data-testid': 'rift-banish' }, [
      this.banishing ? 'Tap a Boon to banish it' : `Banish (${rift.run.banishes})`,
    ]);
    if (rift.run.rerolls <= 0 || rift.level('fortunes-favour') > 0) reroll.setAttribute('disabled', '');
    if (rift.run.banishes <= 0 && !this.banishing) banish.setAttribute('disabled', '');
    reroll.addEventListener('click', () => {
      if (rift.reroll()) this.controller.audio.play('ui');
      this.renderChoice(true);
    });
    banish.addEventListener('click', () => {
      this.banishing = !this.banishing;
      this.renderChoice(true);
    });
    this.choiceDialog.replaceChildren(
      h('div', { class: 'dialog-head' }, [h('h2', {}, [SOURCE_TITLE[source] ?? 'Choose a Boon']), h('span', { class: 'rift-dim' }, ['The run waits'])]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [h('div', { class: 'boon-cards' }, cards)]),
      h('div', { class: 'dialog-actions' }, [banish, reroll]),
    );
  }

  private renderShop(rift: RiftSimulation, offers: { item: string; price: string; sold: boolean }[], discount: number): void {
    const rows = offers.map((o, i) => {
      const def = RIFT_SHOP[o.item as RiftShopItem];
      const price = new Decimal(o.price);
      const btn = h('button', { class: 'buy-btn buy-btn--sm', type: 'button', 'data-testid': `rift-buy-${o.item}` }, [o.sold ? 'Sold' : this.fmt(price)]);
      if (o.sold || rift.state.gold.lt(price)) btn.setAttribute('disabled', '');
      else btn.classList.add('buy-btn--ready');
      btn.addEventListener('click', () => {
        if (rift.buy(i)) this.controller.audio.play('ui');
        this.renderChoice(true);
      });
      return h('div', { class: `rift-shop-row${o.sold ? ' rift-shop-row--sold' : ''}` }, [h('div', {}, [h('b', {}, [def?.name ?? o.item]), h('p', {}, [def?.text ?? ''])]), btn]);
    });
    const leave = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'rift-leave-shop' }, ['Continue']);
    leave.addEventListener('click', () => {
      rift.leaveShop();
      this.renderChoice(true);
    });
    this.choiceDialog.replaceChildren(
      h('div', { class: 'dialog-head' }, [h('h2', {}, ['Rift Merchant']), h('span', { class: 'rift-gold' }, [icon('gold', 'icon icon--xs'), this.fmt(rift.state.gold)])]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [
        h('p', { class: 'rift-dim' }, [`Spend this run’s gold. It does not carry over.${discount < 1 ? ` Everything is ${Math.round((1 - discount) * 100)}% off.` : ''}`]),
        ...rows,
      ]),
      h('div', { class: 'dialog-actions' }, [leave]),
    );
  }

  private renderDoors(rift: RiftSimulation, doors: string[]): void {
    const cards = doors.map((kind) => {
      const def = RIFT_DOORS[kind as keyof typeof RIFT_DOORS];
      const card = h('button', { class: `rift-door rift-door--${kind}`, type: 'button', 'data-testid': `rift-door-${kind}` }, [h('span', { class: 'rift-door-arch' }), h('b', {}, [def?.name ?? kind]), h('span', {}, [def?.text ?? ''])]);
      card.addEventListener('click', () => {
        if (rift.chooseDoor(kind)) this.controller.audio.play('ui');
        this.renderChoice(true);
      });
      return card;
    });
    this.choiceDialog.replaceChildren(
      h('div', { class: 'dialog-head' }, [h('h2', {}, ['Choose a path']), h('span', { class: 'rift-dim' }, ['For the next nine stages'])]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [h('div', { class: 'rift-doors' }, cards)]),
    );
  }

  private openBoons(): void {
    const rift = this.rift;
    if (!rift) return;
    const rows = Object.entries(rift.run.boons)
      .map(([id, level]) => ({ def: getBoon(id), level }))
      .filter((x): x is { def: BoonDef; level: number } => !!x.def)
      .sort((a, b) => BOONS.indexOf(a.def) - BOONS.indexOf(b.def))
      .map(({ def, level }) =>
        h('div', { class: `rift-boon-row boon--${def.rarity}${rift.run.cleansed.includes(def.id) ? ' boon--cleansed' : ''}` }, [
          artOrSvg('rift/boon-families', def.family, boonFamilySvg(def.family), 'rift-boon-row-icon'),
          h('div', { class: 'rift-boon-row-body' }, [
            h('b', {}, [def.name]),
            h('span', { class: 'rift-dim' }, [` ${RARITY_LABEL[def.rarity]}${def.maxLevel > 1 ? ` · ${level}/${def.maxLevel}` : ''}`]),
            h('p', {}, [def.text[Math.min(level, def.text.length) - 1] ?? def.text[0]]),
          ]),
        ]),
      );
    const fused = rift.run.fusions
      .map((id) => FUSIONS.find((f) => f.id === id))
      .filter((f): f is (typeof FUSIONS)[number] => !!f)
      .map((f) =>
        h('div', { class: 'rift-boon-row boon--fusion' }, [
          artOrSvg('rift/fusions', f.id, fusionSvg(f.id), 'rift-boon-row-icon rift-boon-row-icon--fusion'),
          h('div', { class: 'rift-boon-row-body' }, [
            h('b', {}, [f.name]),
            h('span', { class: 'rift-dim' }, [` Fusion of ${f.parts.map((p) => getBoon(p)?.name ?? p).join(' + ')}`]),
            h('p', {}, [f.text]),
          ]),
        ]),
      );
    this.boonsList.replaceChildren(...fused, ...(rows.length ? rows : [h('p', { class: 'rift-dim' }, ['No Boons yet.'])]));
    this.boonsModal.hidden = false;
  }

  // ---------------------------------------------------------------- Summary

  private showSummary(end: RiftRunEnd): void {
    const rift = this.rift;
    this.choiceModal.hidden = true;
    this.overlay.clear();
    this.hideStamp();
    const run = rift?.run;
    const again = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'rift-again' }, [end.practice ? 'Practise again' : 'Run again']);
    const back = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'rift-back' }, ['Back to the main game']);
    again.addEventListener('click', () => {
      this.summaryModal.hidden = true;
      this.controller.runRiftAgain();
    });
    back.addEventListener('click', () => {
      this.summaryModal.hidden = true;
      this.controller.leaveRift();
    });
    if (end.practice) {
      this.summaryDialog.replaceChildren(
        h('div', { class: 'dialog-head' }, [h('h2', {}, [end.reason === 'won' ? 'Practice: beaten!' : 'Practice over']), h('span')]),
        h('div', { class: 'dialog-body' }, [
          h('p', {}, [end.reason === 'won' ? `You beat ${end.cause === 'practice' ? 'it' : end.cause}. It counts for nothing, but now you know how.` : 'No harm done: Practice never ends a run or costs anything.']),
          h('p', { class: 'rift-dim' }, [`Time ${formatDuration(run?.seconds ?? 0)}`]),
        ]),
        h('div', { class: 'dialog-actions' }, [back, again]),
      );
      this.summaryModal.hidden = false;
      return;
    }
    const best = this.controller.main.state.riftProfile.history[0];
    const keyNames = ['Wooden', 'Bronze', 'Silver', 'Golden', 'Celestial'];
    const keys = (end.keys ?? []).map((n, tier) => (n > 0 ? `${n} ${keyNames[tier]}` : '')).filter(Boolean);
    const rows: [string, string][] = [
      ['Reached', run?.deep ? `Deep Rift stage ${end.stage}` : `Stage ${end.stage} of ${RIFT_STAGES}`],
      ['Rift Bosses beaten', String(end.bossesBeaten)],
      ['Time', formatDuration(run?.seconds ?? 0)],
      ['Essence earned', `+${end.essence}`],
      ...(run && runTags(run) ? ([['Run', runTags(run)]] as [string, string][]) : []),
      ...(end.crystals > 0 ? ([['Realm Crystals', `+${end.crystals} (to your main game)`]] as [string, string][]) : []),
      ...(keys.length ? ([['Chest keys', `${keys.join(', ')} (to your main game)`]] as [string, string][]) : []),
      ...(best && best.at !== run?.startedAt ? ([['Your best run', `Stage ${best.stage}`]] as [string, string][]) : best ? ([['Your best run', 'This one!']] as [string, string][]) : []),
    ];
    const grades = run
      ? Object.entries(run.grades).map(([id, g]) => h('span', { class: `rift-grade rift-grade--${g}`, title: getRiftBoss(id)?.name ?? id }, [g]))
      : [];
    const boons = run ? Object.keys(run.boons).map((id) => getBoon(id)?.name ?? id) : [];
    const fused = run ? run.fusions.map((id) => FUSIONS.find((f) => f.id === id)?.name ?? id) : [];
    const cause =
      end.reason === 'won'
        ? 'You cleared every stage of the Rift.'
        : end.reason === 'abandoned'
          ? 'You gave up the run. Essence for the stages you cleared is still yours.'
          : end.reason === 'timer'
            ? `Stage ${end.stage} collapsed before it was cleared.`
            : `${end.cause} won the fight.${this.controller.main.state.riftProfile.hints.length ? ' Its hint is now in the Bestiary.' : ''}`;
    const share = h('button', { class: 'rift-chip', type: 'button', 'data-testid': 'rift-share' }, ['Share run card']);
    share.addEventListener('click', () => {
      if (!run) return;
      const canvas = drawRunCard({
        title: end.won && end.reason !== 'won' ? 'Into the Deep Rift' : end.won ? 'The Rift is sealed' : 'Rift run',
        stage: run.deep ? `Deep ${end.stage}` : `Stage ${end.stage}`,
        guardian: getCharacter(run.guardian)?.name ?? run.guardian,
        tags: runTags(run),
        grades: Object.entries(run.grades).map(([id, grade]) => ({ name: getRiftBoss(id)?.name ?? id, grade })),
        fusions: run.fusions.map((id) => FUSIONS.find((f) => f.id === id)?.name ?? id),
        boons: Object.keys(run.boons)
          .map((id) => getBoon(id))
          .filter((b): b is BoonDef => !!b)
          .sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity))
          .map((b) => b.name),
        time: formatDuration(run.seconds),
        date: new Date(run.startedAt).toISOString().slice(0, 10),
      });
      void shareRunCard(canvas).then((how) => {
        if (how === 'downloaded') this.hooks.toast('Run card saved as a picture.', 'good');
        else if (how === 'failed') this.hooks.toast('The run card could not be made on this device.', 'warn');
      });
    });
    this.summaryDialog.replaceChildren(
      h('div', { class: 'dialog-head' }, [h('h2', {}, [end.won && end.reason !== 'won' ? 'The Deep Rift took you' : (END_TITLE[end.reason] ?? 'Run over')]), share]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [
        h('p', { class: 'rift-cause' }, [end.won && end.reason !== 'won' ? `You cleared the Rift, then reached stage ${end.stage} in the Deep Rift.` : cause]),
        h('dl', { class: 'rift-record rift-record--wide' }, rows.flatMap(([k, v]) => [h('dt', {}, [k]), h('dd', {}, [v])])),
        ...(grades.length ? [h('div', { class: 'rift-grades' }, [h('span', { class: 'rift-dim' }, ['Boss grades ']), ...grades])] : []),
        ...(fused.length ? [h('p', { class: 'rift-fused' }, [`Fusions: ${fused.join(', ')}`])] : []),
        ...(boons.length ? [h('p', { class: 'rift-dim' }, [`Boons: ${boons.join(', ')}`])] : []),
      ]),
      h('div', { class: 'dialog-actions' }, [back, again]),
    );
    this.summaryModal.hidden = false;
  }

  // ---------------------------------------------------------------- Per-frame

  frame(): void {
    const c = this.controller;
    const inRift = c.mode === 'rift' && !!this.rift;
    setClass(this.button, 'hidden', inRift);
    setClass(this.button, 'rift-btn--locked', !c.riftUnlocked);
    this.button.setAttribute('aria-label', c.riftUnlocked ? 'Rift Runs' : 'Rift Runs (opens after your first Rebirth)');
    setClass(this.strip, 'hidden', !inRift);
    if (!inRift || !this.rift) {
      setClass(this.mechLayer, 'hidden', true);
      return;
    }
    const rift = this.rift;
    const run = rift.run;
    const s = rift.state;
    const boss = run.practice ? getRiftBoss(run.practice) : riftBossForStage(s.stage);
    const tags = runTags(run);
    const where = run.practice ? 'Practice' : `${tags ? `${tags} · ` : ''}${run.deep ? `Deep Rift · stage ${s.stage}` : `Stage ${Math.min(s.stage, RIFT_STAGES)}/${RIFT_STAGES}`}`;
    setText(this.stageText, `${where}${boss ? ` · ${boss.name}` : ''}`);
    setClass(this.strip, 'rift-strip--jackpot', run.jackpot);
    setText(this.tokens, run.jackpot ? 'Jackpot stage' : `Rerolls ${run.rerolls} · Banish ${run.banishes}${rift.comboCount >= 3 ? ` · Combo ${rift.comboCount}` : ''}`);
    setText(this.boonsBtn, `Boons ${Object.keys(run.boons).length}${run.fusions.length ? ` +${run.fusions.length}` : ''}`);
    // The ghost: how this run compares with your best one at the same stage.
    const best = c.main.state.riftProfile.bestSplits[s.stage - 1];
    const mine = run.splits[s.stage - 1];
    if (!run.practice && best !== undefined && mine !== undefined && s.stage > 1) {
      const delta = mine - best;
      setText(this.ghostText, `Best run: ${delta <= 0 ? `${Math.abs(delta).toFixed(0)}s ahead` : `${delta.toFixed(0)}s behind`}`);
      setClass(this.ghostText, 'ahead', delta <= 0);
    } else setText(this.ghostText, '');
    const bossFight = s.boss.active;
    setClass(this.timerWrap, 'hidden', bossFight || !!run.practice || rift.level('living-clock') > 0);
    if (!bossFight) {
      const frac = run.timerMax > 0 ? run.timer / run.timerMax : 0;
      this.timerFill.style.transform = `scaleX(${Math.max(0, Math.min(1, frac))})`;
      setText(this.timerText, `${Math.max(0, run.timer).toFixed(1)}s${run.potion > 0 ? ` +${Math.ceil(run.potion)}` : ''}`);
      setClass(this.timerWrap, 'urgent', run.timer <= RIFT.urgentSeconds);
    }
    this.renderChoice();
    this.overlay.render(rift);
  }

  private flashMech(result: 'hit' | 'miss' | 'open'): void {
    this.overlay.flash(result);
    this.controller.audio.play(result === 'miss' ? 'denied' : 'ui');
  }

  private showStamp(title: string, text: string, kind: string): void {
    this.stamp.className = `rift-stamp rift-stamp--${kind}`;
    this.stamp.replaceChildren(h('b', {}, [title]), h('span', {}, [text]));
    window.clearTimeout(this.stampTimer);
    this.stampTimer = window.setTimeout(() => this.hideStamp(), kind === 'fusion' ? 3600 : 2600);
    this.controller.audio.play('discovery');
  }

  private hideStamp(): void {
    setClass(this.stamp, 'hidden', true);
  }

}
