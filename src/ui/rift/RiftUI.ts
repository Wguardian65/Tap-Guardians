import { CHARACTERS, getCharacter } from '../../content/characters';
import { BOONS, ESSENCE_UPGRADES, GUARDIAN_PERKS, RIFT, RIFT_BOSSES, RIFT_DOORS, RIFT_BOSS_EVERY, RIFT_SHOP, RIFT_STAGES, essenceUpgradeCost, getBoon, riftBossForStage, type BoonDef, type RiftShopItem } from '../../content/rift';
import { Decimal } from '../../core/bignum';
import { formatDuration, formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import type { RiftSimulation } from '../../simulation/RiftSimulation';
import type { RiftRunEnd } from '../../simulation/state';
import { h, icon, setClass, setText, type El } from '../dom';
import { paintGuardian } from '../GuardiansPanel';
import { ScreenOverlay } from '../ScreenOverlay';

export interface RiftUIHooks {
  toast(message: string, tone: 'good' | 'warn' | 'info'): void;
  banner(title: string, sub: string, kind: 'boss' | 'realm' | 'stage' | 'fail' | 'special'): void;
}

const RARITY_LABEL: Record<string, string> = { common: 'Common', rare: 'Rare', legendary: 'Legendary', cursed: 'Cursed' };
const SOURCE_TITLE: Record<string, string> = {
  stage: 'Choose a Boon',
  boss: 'Boss reward: choose a Boon',
  elite: 'Elite reward: choose a Boon',
  shrine: 'Shrine blessing: choose a Boon',
  start: 'Head Start: choose a Boon',
  shop: 'Choose a Boon',
};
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
  private mechKey = '';
  private mechEls: El[] = [];
  private beatRing: El | null = null;
  private unsubs: (() => void)[] = [];

  private readonly controller: GameController;
  private readonly hooks: RiftUIHooks;

  constructor(controller: GameController, hooks: RiftUIHooks) {
    this.controller = controller;
    this.hooks = hooks;
    this.button = h('button', { class: 'icon-btn rift-btn', type: 'button', 'data-testid': 'rift-button', 'aria-label': 'Rift Runs', title: 'Rift Runs' }, [
      h('span', { class: 'rift-btn-portal' }),
      h('span', { class: 'rift-btn-lock' }, [icon('lock', 'icon')]),
    ]) as HTMLButtonElement;
    this.button.addEventListener('click', () => this.onButton());

    this.stageText = h('span', { class: 'rift-stage', 'data-testid': 'rift-stage' });
    this.timerFill = h('div', { class: 'rift-timer-fill' });
    this.timerText = h('span', { class: 'rift-timer-text', 'data-testid': 'rift-timer' });
    this.timerWrap = h('div', { class: 'rift-timer' }, [h('span', { class: 'rift-timer-label' }, ['Collapse']), h('div', { class: 'rift-timer-track' }, [this.timerFill]), this.timerText]);
    this.tokens = h('span', { class: 'rift-tokens' });
    this.boonsBtn = h('button', { class: 'rift-chip', type: 'button', 'data-testid': 'rift-boons' }, ['Boons']) as HTMLButtonElement;
    const leave = h('button', { class: 'rift-chip rift-chip--leave', type: 'button', 'data-testid': 'rift-leave' }, ['Leave']);
    this.strip = h('div', { class: 'rift-strip hidden', 'data-testid': 'rift-strip' }, [
      h('div', { class: 'rift-strip-row' }, [this.stageText, this.tokens, this.boonsBtn, leave]),
      this.timerWrap,
    ]);
    this.boonsBtn.addEventListener('click', () => this.openBoons());
    leave.addEventListener('click', () => {
      this.controller.leaveRift();
      this.hooks.toast('Rift run saved. Come back any time from the Rift button.', 'info');
    });

    this.mechLayer = h('div', { class: 'rift-mech hidden', 'data-testid': 'rift-mech' });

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
  }

  get elements(): El[] {
    return [this.button, this.strip, this.mechLayer, this.lobby.el, this.choiceModal, this.boonsModal, this.summaryModal];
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
    this.mechKey = '';
    this.banishing = false;
    this.mechLayer.replaceChildren();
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
      ev.on('monsterSpawned', ({ monster }) => {
        if (monster.riftBoss) {
          const boss = riftBossForStage(rift.state.stage);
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
        h('div', { class: 'rift-hero-portal' }),
        h('div', {}, [
          h('h3', {}, ['Enter the Rift']),
          h('p', {}, [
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
          h('h4', {}, ['Run in progress']),
          h('p', {}, [`${g?.name ?? 'Guardian'} · stage ${run.stage} of ${RIFT_STAGES} · ${Object.keys(r.boons).length} Boons`]),
          h('div', { class: 'rift-actions' }, [abandon, cont]),
        ]),
      );
    } else {
      parts.push(this.guardianPicker());
    }

    parts.push(this.upgradesCard());
    parts.push(this.bossesCard());
    this.lobbyBody.replaceChildren(...parts);
  }

  private guardianPicker(): El {
    const c = this.controller;
    const owned = CHARACTERS.filter((def) => c.main.ownsGuardian(def.id));
    if (!this.pickGuardian || !owned.some((d) => d.id === this.pickGuardian)) this.pickGuardian = c.main.state.cosmetics.character ?? owned[0]?.id ?? null;
    const detail = h('p', { class: 'rift-perk-detail', 'data-testid': 'rift-perk' });
    const start = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'rift-start' }, ['Enter the Rift']);
    const grid = h('div', { class: 'rift-guardians' });
    const pending: [HTMLCanvasElement, (typeof owned)[number]][] = [];
    const showDetail = () => {
      const perk = this.pickGuardian ? GUARDIAN_PERKS[this.pickGuardian] : undefined;
      const boon = perk ? getBoon(perk.boon) : undefined;
      setText(detail, perk && boon ? `${perk.name}: starts every run with ${boon.name} (${boon.text[0]}).` : '');
    };
    for (const def of owned) {
      const canvas = h('canvas', { class: 'rift-g-art', width: '96', height: '120', 'aria-hidden': 'true' }) as HTMLCanvasElement;
      pending.push([canvas, def]);
      const perk = GUARDIAN_PERKS[def.id];
      const btn = h('button', { class: `rift-g${def.id === this.pickGuardian ? ' rift-g--on' : ''}`, type: 'button', 'data-guardian': def.id, 'data-testid': `rift-g-${def.id}` }, [
        canvas,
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
    const p = this.controller.main.state.riftProfile;
    const seen = new Set<string>();
    const rows: El[] = [];
    for (const boss of RIFT_BOSSES) {
      const met = p.bestStage >= boss.stage || boss.id in p.bosses;
      if (seen.has(boss.name)) continue;
      seen.add(boss.name);
      const grade = p.bosses[boss.id];
      rows.push(
        h('div', { class: `rift-boss${met ? '' : ' rift-boss--hidden'}` }, [
          h('span', { class: `rift-grade${grade ? ` rift-grade--${grade}` : ''}` }, [grade ?? '–']),
          h('div', {}, [h('b', {}, [met ? boss.name : '???']), h('span', { class: 'rift-dim' }, [` · stage ${boss.stage}`]), h('p', {}, [met ? boss.howTo : `Reach stage ${boss.stage} to meet it.`])]),
        ]),
      );
    }
    return h('section', { class: 'rift-card' }, [h('h4', {}, ['Rift Bosses']), h('p', { class: 'rift-dim' }, ['Each one has a trick to learn. Best grade shown.']), ...rows]);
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
    else if (choice.kind === 'shop') this.renderShop(rift, choice.offers);
    else this.renderDoors(rift, choice.doors);
  }

  private boonCard(rift: RiftSimulation, def: BoonDef, onPick: () => void): El {
    const level = rift.level(def.id);
    const held = Object.keys(rift.run.boons);
    const synergy = (def.synergy ?? []).filter((id) => held.includes(id));
    const next = def.text[Math.min(level, def.text.length - 1)];
    const card = h('button', { class: `boon-card boon-card--${def.rarity}${synergy.length ? ' boon-card--synergy' : ''}`, type: 'button', 'data-boon': def.id, 'data-testid': `boon-${def.id}` }, [
      h('span', { class: 'boon-rarity' }, [RARITY_LABEL[def.rarity] + (level > 0 ? ` · Level ${level + 1}` : '')]),
      h('b', { class: 'boon-name' }, [def.name]),
      h('span', { class: 'boon-text' }, [next]),
      ...(synergy.length ? [h('span', { class: 'boon-syn' }, [`Combos with ${synergy.map((id) => getBoon(id)?.name ?? id).join(', ')}`])] : []),
    ]);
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
    if (rift.run.rerolls <= 0) reroll.setAttribute('disabled', '');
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

  private renderShop(rift: RiftSimulation, offers: { item: string; price: string; sold: boolean }[]): void {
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
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [h('p', { class: 'rift-dim' }, ['Spend this run’s gold. It does not carry over.']), ...rows]),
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
          h('b', {}, [def.name]),
          h('span', { class: 'rift-dim' }, [` ${RARITY_LABEL[def.rarity]}${def.maxLevel > 1 ? ` · ${level}/${def.maxLevel}` : ''}`]),
          h('p', {}, [def.text[Math.min(level, def.text.length) - 1] ?? def.text[0]]),
        ]),
      );
    this.boonsList.replaceChildren(...(rows.length ? rows : [h('p', { class: 'rift-dim' }, ['No Boons yet.'])]));
    this.boonsModal.hidden = false;
  }

  // ---------------------------------------------------------------- Summary

  private showSummary(end: RiftRunEnd): void {
    const rift = this.rift;
    this.choiceModal.hidden = true;
    this.mechLayer.replaceChildren();
    setClass(this.mechLayer, 'hidden', true);
    const boons = rift ? Object.keys(rift.run.boons).map((id) => getBoon(id)?.name ?? id) : [];
    const again = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'rift-again' }, ['Run again']);
    const back = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'rift-back' }, ['Back to the main game']);
    again.addEventListener('click', () => {
      this.summaryModal.hidden = true;
      this.controller.runRiftAgain();
    });
    back.addEventListener('click', () => {
      this.summaryModal.hidden = true;
      this.controller.leaveRift();
    });
    const rows: [string, string][] = [
      ['Reached', `Stage ${end.stage} of ${RIFT_STAGES}`],
      ['Rift Bosses beaten', String(end.bossesBeaten)],
      ['Time', formatDuration(rift?.run.seconds ?? 0)],
      ['Essence earned', `+${end.essence}`],
      ...(end.crystals > 0 ? ([['Realm Crystals', `+${end.crystals} (to your main game)`]] as [string, string][]) : []),
    ];
    this.summaryDialog.replaceChildren(
      h('div', { class: 'dialog-head' }, [h('h2', {}, [END_TITLE[end.reason] ?? 'Run over']), h('span')]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [
        h('p', { class: 'rift-cause' }, [end.reason === 'won' ? 'You cleared every stage of the Rift.' : end.reason === 'abandoned' ? 'You gave up the run. Essence for the stages you cleared is still yours.' : end.reason === 'timer' ? `Stage ${end.stage} collapsed before it was cleared.` : `${end.cause} won the fight.`]),
        h('dl', { class: 'rift-record rift-record--wide' }, rows.flatMap(([k, v]) => [h('dt', {}, [k]), h('dd', {}, [v])])),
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
    const boss = riftBossForStage(s.stage);
    setText(this.stageText, `Stage ${Math.min(s.stage, RIFT_STAGES)}/${RIFT_STAGES}${boss ? ` · ${boss.name}` : ''}`);
    setText(this.tokens, `Rerolls ${run.rerolls} · Banish ${run.banishes}`);
    setText(this.boonsBtn, `Boons ${Object.keys(run.boons).length}`);
    const bossFight = s.boss.active;
    setClass(this.timerWrap, 'hidden', bossFight);
    if (!bossFight) {
      const frac = run.timerMax > 0 ? run.timer / run.timerMax : 0;
      this.timerFill.style.transform = `scaleX(${Math.max(0, Math.min(1, frac))})`;
      setText(this.timerText, `${Math.max(0, run.timer).toFixed(1)}s${run.potion > 0 ? ` +${Math.ceil(run.potion)}` : ''}`);
      setClass(this.timerWrap, 'urgent', run.timer <= RIFT.urgentSeconds);
    }
    this.renderChoice();
    this.renderMech(rift);
  }

  private renderMech(rift: RiftSimulation): void {
    const mech = rift.riftMech;
    const m = rift.state.monster;
    const show = !!mech && !!m && mech.uid === m.uid && m.phase === 'alive' && !rift.run.choice && !rift.run.over;
    setClass(this.mechLayer, 'hidden', !show);
    if (!show || !mech) {
      if (this.mechKey) this.mechLayer.replaceChildren();
      this.mechKey = '';
      return;
    }
    if (mech.kind === 'glyph') {
      const key = `glyph-${mech.uid}-${mech.phase}-${mech.glyphs.map((g) => `${g.x.toFixed(3)},${g.y.toFixed(3)}`).join(';')}`;
      if (key !== this.mechKey) {
        this.mechKey = key;
        this.mechEls = mech.glyphs.map((g, i) => {
          const b = h('button', { class: 'rift-glyph', type: 'button', 'data-testid': `rift-glyph-${i}`, style: `left:${g.x * 100}%;top:${g.y * 100}%` }, [String(i + 1)]);
          b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            rift.riftGlyph(i);
          });
          return b;
        });
        const label = h('div', { class: 'rift-mech-label' }, [
          mech.phase === 'show' ? 'Tap the glyphs in order' : mech.phase === 'open' ? 'Guard broken! Attack!' : mech.phase === 'shielded' ? 'Wrong glyph: shielded' : 'Watch for the glyphs…',
        ]);
        this.mechLayer.replaceChildren(label, ...(mech.phase === 'show' ? this.mechEls : []));
        this.mechLayer.dataset.kind = 'glyph';
        this.mechLayer.dataset.phase = mech.phase;
      }
      if (mech.phase === 'show') {
        this.mechEls.forEach((el, i) => setClass(el, 'done', i < mech.next));
        this.mechLayer.style.setProperty('--left', String(Math.max(0, mech.timer / mech.window)));
      }
    } else if (mech.kind === 'twins') {
      const key = `twins-${mech.uid}`;
      if (key !== this.mechKey) {
        this.mechKey = key;
        this.mechEls = [0, 1].map((side) => {
          const b = h('button', { class: `rift-twin rift-twin--${side ? 'right' : 'left'}`, type: 'button', 'data-testid': `rift-twin-${side}`, 'aria-label': side ? 'Right twin' : 'Left twin' }, [h('span', { class: 'rift-twin-face' })]);
          b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            rift.riftTwin(side);
          });
          return b;
        });
        this.mechLayer.replaceChildren(h('div', { class: 'rift-mech-label' }, ['Strike the real twin. The fake flickers.']), ...this.mechEls);
        this.mechLayer.dataset.kind = 'twins';
      }
      const fakeFlicker = rift.run.seconds % mech.flickerEvery < 0.16;
      this.mechEls.forEach((el, side) => {
        setClass(el, 'shuffling', mech.shuffling > 0);
        setClass(el, 'flicker', mech.shuffling <= 0 && side !== mech.real && fakeFlicker);
      });
    } else {
      const key = `storm-${mech.uid}`;
      if (key !== this.mechKey) {
        this.mechKey = key;
        this.beatRing = h('span', { class: 'rift-beat-ring' });
        const b = h('button', { class: 'rift-beat', type: 'button', 'data-testid': 'rift-beat' }, [this.beatRing, h('span', { class: 'rift-beat-core' }, ['STRIKE'])]);
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          rift.riftBeat();
        });
        this.mechEls = [b];
        this.mechLayer.replaceChildren(h('div', { class: 'rift-mech-label' }, ['Strike as the ring closes. Off-beat strikes heal it.']), b);
        this.mechLayer.dataset.kind = 'storm';
      }
      const p = Math.max(0, Math.min(1, rift.beatIn / mech.period));
      this.beatRing?.style.setProperty('--p', p.toFixed(3));
      setClass(this.mechEls[0], 'stunned', mech.stun > 0);
    }
  }

  private flashMech(result: 'hit' | 'miss' | 'open'): void {
    this.mechLayer.classList.remove('flash-hit', 'flash-miss', 'flash-open');
    void this.mechLayer.offsetWidth;
    this.mechLayer.classList.add(`flash-${result}`);
    this.controller.audio.play(result === 'miss' ? 'denied' : 'ui');
  }
}
