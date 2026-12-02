import { EXCLUSIVE_COSMETICS, SLASH_TRAILS, type ExclusiveCosmeticDef, type SlashTrailDef } from '../../content/cosmetics';
import { CRYSTAL_OFFERS, type CrystalOfferDef } from '../../content/crystalShop';
import { CHEST_TIERS } from '../../content/chests';
import { ITEM_BASES, RARITIES, vaultSets, type SetDef } from '../../content/equipment';
import { SET_PALETTES } from '../../content/gearLooks';
import { formatBonus, STAT_INFO } from '../../content/stats';
import { activeSeason, nextSeason, SEASONS, type SeasonDef } from '../../content/seasons';
import { TOWER_FLOORS, getTowerModeDef } from '../../content/tower';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, icon, setClass, setText, type El } from '../dom';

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

interface OfferRefs {
  root: El;
  price: El;
  buy: HTMLButtonElement;
}

function hex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

function seasonFor(id: string | null): SeasonDef | undefined {
  return SEASONS.find((s) => s.id === id);
}

const EXCLUSIVE_SOURCE = `${getTowerModeDef('hard')?.name ?? 'the Hard Tower'}, floor ${TOWER_FLOORS}`;

/** Realm Exchange (useful crystal spends) plus cosmetic Looks. */
export class ShopPanel {
  readonly el: El;
  private controller: GameController;
  private crystals: El;
  private season: El;
  private offerRows = new Map<string, OfferRefs>();
  private rows = new Map<string, TrailRefs>();
  private exclusiveRows = new Map<string, ExclusiveRefs>();

  constructor(controller: GameController) {
    this.controller = controller;
    this.crystals = h('p', { class: 'collection-count', 'data-testid': 'crystal-balance' });
    this.season = h('div', { class: 'season-banner', 'data-testid': 'season-banner' });

    const exchange = h('div', { class: 'trail-list', 'data-testid': 'crystal-exchange' });
    for (const def of CRYSTAL_OFFERS) {
      const refs = this.makeOfferRow(def);
      this.offerRows.set(def.id, refs);
      exchange.append(refs.root);
    }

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
    const vault = h('div', { class: 'trail-list', 'data-testid': 'relic-vault' });
    for (const set of vaultSets()) vault.append(this.makeVaultRow(set));

    this.el = h('div', { class: 'shop-panel', 'data-testid': 'shop-panel' }, [
      h('p', { class: 'panel-intro' }, [
        'Spend Realm Crystals in the Exchange for keys, arcade energy, mana, loot and stage skips. Looks are cosmetics only — no combat numbers. No real money is taken.',
      ]),
      this.crystals,
      this.season,
      h('h3', { class: 'shop-heading' }, ['Realm Exchange']),
      h('p', { class: 'panel-intro' }, ['Crystals persist through Rebirth. These are the spends that keep them useful every run.']),
      exchange,
      h('h3', { class: 'shop-heading' }, ['Relic Vault']),
      h('p', { class: 'panel-intro' }, [
        'Divine five-piece sets with unique looks. Reserved for future Relic Chests — real-money purchases are not enabled. Pieces never drop from normal loot.',
      ]),
      vault,
      h('h3', { class: 'shop-heading' }, ['Looks']),
      h('p', { class: 'panel-intro' }, ["Slash trails change how your Guardian's attack looks. Optional, not the main sink."]),
      list,
      h('h3', { class: 'shop-heading' }, ['Exclusive']),
      h('p', { class: 'panel-intro' }, [`Earned on the first clear of ${EXCLUSIVE_SOURCE}. Never sold.`]),
      exclusive,
    ]);
  }

  private makeVaultRow(set: SetDef): El {
    const palette = SET_PALETTES[set.id];
    const swatch = h('span', { class: 'trail-swatch vault-swatch', 'aria-hidden': 'true' });
    if (palette) {
      swatch.style.setProperty('--trail-color', palette.glow);
      swatch.style.background = `linear-gradient(135deg, ${palette.primary}, ${palette.secondary} 55%, ${palette.glow})`;
    }
    const pieces = ITEM_BASES.filter((b) => b.setId === set.id);
    const divine = RARITIES.find((r) => r.id === 'divine');
    const bonuses = set.bonuses.map((b) => `${formatBonus(b.stat, b.value)} ${STAT_INFO[b.stat].label}`).join(' · ');
    return h('article', { class: 'companion-card trail-card vault-card', 'data-vault-set': set.id }, [
      swatch,
      h('div', { class: 'companion-body' }, [
        h('div', { class: 'companion-head' }, [
          h('h3', {}, [set.name]),
          h('span', { class: 'set-badge' }, ['Vault']),
        ]),
        h('p', { class: 'companion-lore' }, [set.look ?? set.lore]),
        h('p', { class: 'companion-lore' }, [set.lore]),
        h('div', { class: 'task-meta' }, [
          h('span', { class: 'trail-price' }, [
            `${pieces.length} pieces · ${divine?.label ?? 'Divine'} floor · ${bonuses}`,
          ]),
        ]),
        h('ul', { class: 'vault-pieces' }, pieces.map((p) => h('li', {}, [p.name]))),
      ]),
      h('div', { class: 'trail-actions' }, [
        h('button', { class: 'companion-action', type: 'button', disabled: 'true' }, ['Coming soon']),
      ]),
    ]);
  }

  private makeOfferRow(def: CrystalOfferDef): OfferRefs {
    const price = h('span', { class: 'trail-price', 'data-testid': `offer-price-${def.id}` });
    const buy = h('button', { class: 'companion-action', type: 'button', 'data-testid': `buy-offer-${def.id}` }, ['Buy']) as HTMLButtonElement;
    buy.addEventListener('click', () => {
      this.controller.buyCrystalOffer(def.id);
      this.update();
    });
    const badge = h('span', { class: 'trail-swatch offer-swatch', 'aria-hidden': 'true' }, [icon('crystal', 'icon')]);
    const root = h('article', { class: 'companion-card trail-card', 'data-offer': def.id }, [
      badge,
      h('div', { class: 'companion-body' }, [
        h('div', { class: 'companion-head' }, [h('h3', {}, [def.name])]),
        h('p', { class: 'companion-lore' }, [def.description]),
        h('div', { class: 'task-meta' }, [price]),
      ]),
      h('div', { class: 'trail-actions' }, [buy]),
    ]);
    return { root, price, buy };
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

    for (const def of CRYSTAL_OFFERS) {
      const refs = this.offerRows.get(def.id);
      if (!refs) continue;
      const lock = c.sim.crystalOfferLockReason(def.id);
      const detail =
        def.kind === 'keys' && def.keyTier !== undefined
          ? `${def.keyCount ?? 1}× ${CHEST_TIERS[def.keyTier]?.keyName ?? 'Key'}`
          : def.kind === 'stageSkip'
            ? `Skip ${def.stages} stages`
            : def.kind === 'arcadeEnergy'
              ? 'Full energy'
              : def.kind === 'mana'
                ? 'Full mana'
                : '1 chest pull';
      if (lock) setText(refs.price, `${def.cost} crystals · ${lock}`);
      else setText(refs.price, `${def.cost} crystals · ${detail}`);
      setText(refs.buy, `Buy · ${def.cost}`);
      refs.buy.disabled = lock !== null;
    }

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
