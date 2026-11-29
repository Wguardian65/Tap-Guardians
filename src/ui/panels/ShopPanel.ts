import { EXCLUSIVE_COSMETICS, SLASH_TRAILS, type ExclusiveCosmeticDef, type SlashTrailDef } from '../../content/cosmetics';
import { activeSeason, nextSeason, SEASONS, type SeasonDef } from '../../content/seasons';
import { TOWER_FLOORS, getTowerModeDef } from '../../content/tower';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';

const DAY_MS = 86_400_000;

interface TrailRefs {
  root: El;
  price: El;
  buy: HTMLButtonElement;
  equip: HTMLButtonElement;
}

interface ExclusiveRefs {
  root: El;
  status: El;
  action: HTMLButtonElement;
}

function hex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

function seasonFor(id: string | null): SeasonDef | undefined {
  return SEASONS.find((s) => s.id === id);
}

const EXCLUSIVE_SOURCE = `${getTowerModeDef('hard')?.name ?? 'the Hard Tower'}, floor ${TOWER_FLOORS}`;

/** Cosmetic slash trails bought with Realm Crystals, plus finale rewards. Nothing sold here changes combat numbers. */
export class ShopPanel {
  readonly el: El;
  private controller: GameController;
  private crystals: El;
  private season: El;
  private rows = new Map<string, TrailRefs>();
  private exclusiveRows = new Map<string, ExclusiveRefs>();

  constructor(controller: GameController) {
    this.controller = controller;
    this.crystals = h('p', { class: 'collection-count', 'data-testid': 'crystal-balance' });
    this.season = h('div', { class: 'season-banner', 'data-testid': 'season-banner' });
    const list = h('div', { class: 'trail-list', 'data-testid': 'trail-list' });
    for (const def of SLASH_TRAILS) {
      const refs = this.makeRow(def);
      this.rows.set(def.id, refs);
      list.append(refs.root);
    }
    const exclusive = h('div', { class: 'trail-list', 'data-testid': 'exclusive-list' });
    for (const def of EXCLUSIVE_COSMETICS) {
      const refs = this.makeExclusiveRow(def);
      this.exclusiveRows.set(def.id, refs);
      exclusive.append(refs.root);
    }
    this.el = h('div', { class: 'shop-panel', 'data-testid': 'shop-panel' }, [
      h('p', { class: 'panel-intro' }, [
        "Cosmetics only. Trails change how your Guardian's slash looks. Nothing here changes damage, and no real money is taken.",
      ]),
      this.crystals,
      this.season,
      h('h3', { class: 'shop-heading' }, ['Slash trails']),
      list,
      h('h3', { class: 'shop-heading' }, ['Exclusive']),
      h('p', { class: 'panel-intro' }, [`Earned on the first clear of ${EXCLUSIVE_SOURCE}. Never sold.`]),
      exclusive,
    ]);
  }

  private makeRow(def: SlashTrailDef): TrailRefs {
    const swatch = h('span', { class: 'trail-swatch', 'aria-hidden': 'true' });
    swatch.style.setProperty('--trail-color', hex(def.color));
    const price = h('span', { class: 'trail-price', 'data-testid': `trail-price-${def.id}` });
    const buy = h('button', { class: 'companion-action', type: 'button', 'data-testid': `buy-trail-${def.id}` }, ['Buy']) as HTMLButtonElement;
    const equip = h('button', { class: 'companion-action', type: 'button', 'data-testid': `equip-trail-${def.id}` }, ['Equip']) as HTMLButtonElement;
    buy.addEventListener('click', () => {
      this.controller.buySlashTrail(def.id);
      this.update();
    });
    equip.addEventListener('click', () => {
      this.controller.equipSlashTrail(def.id);
      this.update();
    });
    const root = h('article', { class: 'companion-card trail-card', 'data-trail': def.id }, [
      swatch,
      h('div', { class: 'companion-body' }, [
        h('div', { class: 'companion-head' }, [h('h3', {}, [def.name])]),
        h('p', { class: 'companion-lore' }, [def.description]),
        h('div', { class: 'task-meta' }, [price]),
      ]),
      h('div', { class: 'trail-actions' }, [buy, equip]),
    ]);
    return { root, price, buy, equip };
  }

  private makeExclusiveRow(def: ExclusiveCosmeticDef): ExclusiveRefs {
    const swatch = h('span', { class: 'trail-swatch', 'aria-hidden': 'true' });
    swatch.style.setProperty('--trail-color', hex(def.color));
    const status = h('span', { class: 'trail-price', 'data-testid': `exclusive-status-${def.id}` });
    const action = h('button', { class: 'companion-action', type: 'button', 'data-testid': `exclusive-action-${def.id}` }, ['Wear']) as HTMLButtonElement;
    action.addEventListener('click', () => {
      if (this.controller.sim.state.cosmetics[def.kind] === def.id) this.controller.unequipExclusiveCosmetic(def.kind);
      else this.controller.equipExclusiveCosmetic(def.id);
      this.update();
    });
    const root = h('article', { class: 'companion-card trail-card', 'data-exclusive': def.id }, [
      swatch,
      h('div', { class: 'companion-body' }, [
        h('div', { class: 'companion-head' }, [h('h3', {}, [def.name])]),
        h('p', { class: 'companion-lore' }, [def.description]),
        h('div', { class: 'task-meta' }, [status]),
      ]),
      h('div', { class: 'trail-actions' }, [action]),
    ]);
    return { root, status, action };
  }

  /** A short line for the screen header: the Realm Crystals available to spend. */
  headline(): string {
    const crystals = this.controller.sim.state.realmCrystals;
    return `${formatNumber(crystals)} crystals`;
  }

  update(): void {
    const c = this.controller;
    const state = c.sim.state;
    const now = Date.now();
    const owned = state.cosmetics.owned;
    const equippedTrail = state.cosmetics.equippedTrail;
    const live = activeSeason(now);

    setText(this.crystals, `Realm Crystals: ${formatNumber(state.realmCrystals)}`);
    this.updateSeason(now, live);

    for (const def of SLASH_TRAILS) {
      const refs = this.rows.get(def.id);
      if (!refs) continue;
      const isOwned = owned.includes(def.id);
      const isEquipped = equippedTrail === def.id;
      const season = seasonFor(def.season);
      const seasonClosed = season !== undefined && live?.id !== season.id;
      const canAfford = state.realmCrystals.gte(def.cost);

      if (isEquipped) setText(refs.price, 'Equipped');
      else if (isOwned) setText(refs.price, 'Owned');
      else if (seasonClosed) setText(refs.price, `${def.cost} crystals · sold only during ${season!.name}`);
      else setText(refs.price, `${def.cost} crystals`);

      setText(refs.buy, isOwned ? 'Owned' : `Buy · ${def.cost}`);
      refs.buy.disabled = isOwned || seasonClosed || !canAfford;
      setText(refs.equip, isEquipped ? 'Equipped' : 'Equip');
      refs.equip.disabled = !isOwned || isEquipped;
      setClass(refs.root, 'trail-card--equipped', isEquipped);
    }

    for (const def of EXCLUSIVE_COSMETICS) {
      const refs = this.exclusiveRows.get(def.id);
      if (!refs) continue;
      const earned = state.cosmetics.exclusive?.includes(def.id) ?? false;
      const worn = state.cosmetics[def.kind] === def.id;
      setText(refs.status, !earned ? `Locked · ${EXCLUSIVE_SOURCE}` : worn ? 'Worn' : 'Earned');
      setText(refs.action, worn ? 'Take off' : 'Wear');
      refs.action.disabled = !earned;
      setClass(refs.root, 'trail-card--equipped', worn);
    }
  }

  private updateSeason(now: number, live: SeasonDef | null): void {
    if (live) {
      setText(this.season, `${live.name} is on until ${live.endsOn}. ${live.description}`);
      setClass(this.season, 'season-banner--live', true);
      return;
    }
    setClass(this.season, 'season-banner--live', false);
    const upcoming = nextSeason(now);
    if (upcoming) {
      const days = Math.max(1, Math.ceil((Date.parse(`${upcoming.startsOn}T00:00:00Z`) - now) / DAY_MS));
      setText(this.season, `${upcoming.name} starts ${upcoming.startsOn} (in ${days} day${days === 1 ? '' : 's'}). ${upcoming.description}`);
      return;
    }
    setText(this.season, 'No seasonal event is running right now.');
  }
}
