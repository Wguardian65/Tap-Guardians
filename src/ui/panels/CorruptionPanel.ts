import { blightAt, blightOf, corruptedRealmStart, corruptionTier, romanTier, sealId, type Blight } from '../../content/corruption';
import { REALMS } from '../../content/realms';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';
import { realmBackdropUrl } from '../monsterPortrait';

interface RowRefs {
  root: El;
  blight: El;
  summary: El;
  seal: El;
  stage: El;
}

const pct = (x: number) => `${Math.round((x - 1) * 100)}%`;

/**
 * Corruption: the endgame past the last realm. Shows the tier and Blight being fought, the Seals earned and
 * their bonus, and every realm's Blight and Seal for one tier (the player can step between tiers they reached).
 */
export class CorruptionPanel {
  readonly el: El;
  private readonly controller: GameController;
  private readonly lead: El;
  private readonly current: El;
  private readonly currentName: El;
  private readonly currentSummary: El;
  private readonly sealsLine: El;
  private readonly tierLabel: El;
  private readonly prev: HTMLButtonElement;
  private readonly next: HTMLButtonElement;
  private readonly list: El;
  private readonly rows: RowRefs[] = [];
  /** The tier the realm list shows; follows the player's tier until they step to another. */
  private shownTier = 0;
  private pinned = false;

  constructor(controller: GameController) {
    this.controller = controller;
    const cfg = controller.main.cfg;
    const loop = REALMS.length * cfg.stage.stagesPerRealm;
    this.lead = h('p', { class: 'setting-hint corruption-lead' }, [
      `After stage ${loop.toLocaleString('en-US')} the realms return Corrupted. Each loop is a new Corruption tier, and every corrupted realm carries a Blight that changes how it plays. Beat a corrupted realm's Realm Guardian to earn its Seal for that tier: each Seal multiplies your damage in the realms by ×${cfg.corruption.sealDamage}. Corrupted Realm Guardians also pay extra Realm Crystals, and corrupted kills count double in the Bestiary.`,
    ]);
    this.currentName = h('strong', { class: 'corruption-now__name' });
    this.currentSummary = h('span', { class: 'corruption-now__summary' });
    this.current = h('div', { class: 'corruption-now', 'data-testid': 'corruption-now' }, [
      h('img', { class: 'corruption-now__art', src: `${import.meta.env.BASE_URL}assets/ui/menu-corruption.webp`, alt: '', draggable: 'false' }),
      this.currentName,
      this.currentSummary,
    ]);
    this.sealsLine = h('p', { class: 'panel-intro corruption-seals', 'data-testid': 'corruption-seals' });
    this.tierLabel = h('span', { class: 'corruption-tier__label', 'data-testid': 'corruption-tier' });
    this.prev = h('button', { type: 'button', class: 'text-btn corruption-tier__step', 'aria-label': 'Previous tier' }, ['‹']);
    this.next = h('button', { type: 'button', class: 'text-btn corruption-tier__step', 'aria-label': 'Next tier' }, ['›']);
    this.prev.addEventListener('click', () => this.step(-1));
    this.next.addEventListener('click', () => this.step(1));
    this.list = h('div', { class: 'corruption-list' });
    for (const realm of REALMS) {
      const blight = h('strong', { class: 'corruption-row__blight' });
      const summary = h('span', { class: 'corruption-row__summary' });
      const seal = h('span', { class: 'corruption-row__seal' });
      const stage = h('span', { class: 'corruption-row__stage' });
      const head = h('div', { class: 'corruption-row__head' }, [h('span', { class: 'corruption-row__realm' }, [realm.name]), stage, seal]);
      head.style.backgroundImage = `linear-gradient(90deg, rgba(20, 8, 28, 0.94), rgba(40, 10, 46, 0.6)), url("${realmBackdropUrl(realm.id)}")`;
      const root = h('div', { class: 'corruption-row', 'data-testid': `corruption-row-${realm.id}` }, [head, h('div', { class: 'corruption-row__body' }, [blight, summary])]);
      this.rows.push({ root, blight, summary, seal, stage });
      this.list.append(root);
    }
    this.el = h('div', { class: 'corruption-panel', 'data-testid': 'corruption-panel' }, [
      this.sealsLine,
      this.current,
      this.lead,
      h('div', { class: 'corruption-tier' }, [this.prev, this.tierLabel, this.next]),
      this.list,
    ]);
  }

  /** Highest tier the player has reached (0 before Corruption). */
  private reachedTier(): number {
    return corruptionTier(this.controller.main.state.highestStage, this.controller.main.cfg);
  }

  private step(delta: number): void {
    const max = Math.max(1, this.reachedTier() + 1);
    this.shownTier = Math.min(max, Math.max(1, this.shownTier + delta));
    this.pinned = true;
    this.update();
  }

  onOpen(): void {
    this.pinned = false;
    this.update();
  }

  headline(): string {
    const state = this.controller.main.state;
    const reached = this.reachedTier();
    if (reached <= 0) return `Unlocks at stage ${(REALMS.length * this.controller.main.cfg.stage.stagesPerRealm + 1).toLocaleString('en-US')}`;
    return `Tier ${romanTier(reached)} · ${state.corruptionSeals.length} Seal${state.corruptionSeals.length === 1 ? '' : 's'}`;
  }

  update(): void {
    const main = this.controller.main;
    const state = main.state;
    const cfg = main.cfg;
    const reached = this.reachedTier();
    const tierNow = corruptionTier(state.stage, cfg);
    if (!this.pinned) this.shownTier = Math.max(1, tierNow || reached);
    const seals = state.corruptionSeals.length;
    setText(
      this.sealsLine,
      seals > 0 ? `${seals} Seal${seals === 1 ? '' : 's'} · +${pct(main.sealDamage)} damage in the realms` : 'No Seals yet',
    );
    const blight: Blight | null = tierNow > 0 ? blightAt(state.stage, cfg) : null;
    this.current.hidden = false;
    setClass(this.current, 'corruption-now--calm', !blight);
    if (blight) {
      setText(this.currentName, `Now: Corruption ${romanTier(tierNow)} · ${blight.name}`);
      setText(this.currentSummary, blight.summary);
    } else if (reached > 0) {
      setText(this.currentName, 'Not in a corrupted realm right now');
      setText(this.currentSummary, `Climb past stage ${(REALMS.length * cfg.stage.stagesPerRealm).toLocaleString('en-US')} again to return.`);
    } else {
      setText(this.currentName, `Corruption begins at stage ${(REALMS.length * cfg.stage.stagesPerRealm + 1).toLocaleString('en-US')}`);
      setText(this.currentSummary, `Your best is stage ${state.highestStage.toLocaleString('en-US')}.`);
    }
    const t = this.shownTier;
    const earnedThisTier = REALMS.filter((r) => state.corruptionSeals.includes(sealId(t, r.id))).length;
    setText(this.tierLabel, `Corruption ${romanTier(t)} · ${earnedThisTier}/${REALMS.length} Seals`);
    this.prev.disabled = t <= 1;
    this.next.disabled = t >= Math.max(1, reached + 1);
    REALMS.forEach((realm, i) => {
      const row = this.rows[i]!;
      const b = blightOf(i, t)!;
      const start = corruptedRealmStart(i, t, cfg);
      const here = tierNow === t && blight !== null && Math.floor((state.stage - 1) / cfg.stage.stagesPerRealm) % REALMS.length === i;
      const sealed = state.corruptionSeals.includes(sealId(t, realm.id));
      setText(row.blight, b.name);
      setText(row.summary, b.summary);
      setText(row.stage, `Stages ${start.toLocaleString('en-US')}–${(start + cfg.stage.stagesPerRealm - 1).toLocaleString('en-US')}`);
      setText(row.seal, sealed ? 'Sealed' : 'No Seal');
      setClass(row.root, 'corruption-row--sealed', sealed);
      setClass(row.root, 'corruption-row--here', here);
    });
  }
}
