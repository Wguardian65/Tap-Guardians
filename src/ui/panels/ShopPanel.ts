import { VAULT_SETS } from '../../content/vaultPrizes';
import { restoreButton, storeCard, type StoreCard } from '../storeUi';
import { EXCLUSIVE_COSMETICS, SLASH_TRAILS, type ExclusiveCosmeticDef, type SlashTrailDef } from '../../content/cosmetics';
import { CRYSTAL_OFFERS, type CrystalOfferDef } from '../../content/crystalShop';
import { CHEST_TIERS } from '../../content/chests';
import { VAULT_GUARDIANS } from '../../content/characters';
import { activeSeason, nextSeason, SEASONS, type SeasonDef } from '../../content/seasons';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import {
  loadPaintedFxDom,
  paintedCosmeticPreviewUrl,
  paintedTrailPreviewUrl,
} from '../../rendering/art/paintedFx';
import { h, icon, setClass, setText, type El } from '../dom';
import { fillArtSlot, loadPaintedArt, onPaintedArtReady, paintedUrl } from '../paintedArt';

const DAY_MS = 86_400_000;

interface TrailRefs {
  root: El;
  swatch: El;
  price: El;
  buy: HTMLButtonElement;
  equip: HTMLButtonElement;
}

interface ExclusiveRefs {
  root: El;
  swatch: El;
  status: El;
  action: HTMLButtonElement;
}

interface OfferRefs {
  root: El;
  badge: El;
  price: El;
  buy: HTMLButtonElement;
}

function hex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

function seasonFor(id: string | null): SeasonDef | undefined {
  return SEASONS.find((s) => s.id === id);
}


/** Realm Exchange (useful crystal spends) plus cosmetic Looks and the Relic Vault entrance. */
export class ShopPanel {
  readonly el: El;
  private controller: GameController;
  private crystals: El;
  private season: El;
  private vaultCount: El;
  private offerRows = new Map<string, OfferRefs>();
  private rows = new Map<string, TrailRefs>();
  private exclusiveRows = new Map<string, ExclusiveRefs>();
  private offerCards: { card: StoreCard; product: string }[] = [];
  private onEnterVault: () => void;

  constructor(controller: GameController, onEnterVault: () => void = () => {}) {
    this.controller = controller;
    this.onEnterVault = onEnterVault;
    void loadPaintedArt();
    void loadPaintedFxDom().then(() => this.update());
    onPaintedArtReady(() => this.update());
    this.crystals = h('p', { class: 'collection-count', 'data-testid': 'crystal-balance' });
    this.season = h('div', { class: 'season-banner', 'data-testid': 'season-banner' });
    this.vaultCount = h('span', { class: 'trail-price', 'data-testid': 'vault-set-count' });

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

    const enterVault = h('button', { class: 'companion-action vault-enter-btn', type: 'button', 'data-testid': 'enter-vault' }, ['Enter the Vault']) as HTMLButtonElement;
    enterVault.addEventListener('click', () => this.onEnterVault());
    const vaultHero = h('article', { class: 'companion-card trail-card vault-hero', 'data-testid': 'relic-vault' }, [
      h('span', { class: 'trail-swatch vault-swatch', 'aria-hidden': 'true' }),
      h('div', { class: 'companion-body' }, [
        h('div', { class: 'companion-head' }, [h('h3', {}, ['Relic Vault']), h('span', { class: 'set-badge' }, ['Above Divine'])]),
        h('p', { class: 'companion-lore' }, [
          'A sealed chamber of Guardians found nowhere else, and the auras, slash trails and weapons of 20 Vault sets (complete a set for +2.5% damage). Spin the lock for 1, 3 or 5 pulls with Vault Sigils, the Vault\'s own currency, sold in the iPhone app.',
        ]),
        h('div', { class: 'task-meta' }, [this.vaultCount]),
      ]),
      h('div', { class: 'trail-actions' }, [enterVault]),
    ]);

    // Real-money offers: in the iPhone app only (controller.store), never on the web.
    const offers: El[] = [];
    if (controller.store) {
      const toast = (message: string, tone: 'good' | 'warn'): void => controller.events.emit('toast', { message, tone });
      const sim = (): GameController['main'] => controller.main;
      this.offerCards = [
        { product: 'starter_pack', card: storeCard(controller, 'starter_pack', toast, () => sim().state.purchases.starter) },
        { product: 'supporter_pack', card: storeCard(controller, 'supporter_pack', toast, () => sim().state.purchases.supporter) },
      ];
      controller.store.onChange(() => this.update());
      offers.push(
        h('h3', { class: 'shop-heading' }, ['Offers']),
        h('div', { class: 'trail-list', 'data-testid': 'store-offers' }, this.offerCards.map((o) => o.card.el)),
        restoreButton(controller, toast),
      );
    }

    this.el = h('div', { class: 'shop-panel', 'data-testid': 'shop-panel' }, [
      h('p', { class: 'panel-intro' }, [
        controller.store
          ? 'Spend Realm Crystals in the Exchange for keys, arcade energy, mana, loot and stage skips. Offers and Vault Sigils are paid with your Apple Account.'
          : 'Spend Realm Crystals in the Exchange for keys, arcade energy, mana, loot and stage skips. Looks are cosmetics only — no combat numbers. No real money is taken.',
      ]),
      this.crystals,
      this.season,
      ...offers,
      h('h3', { class: 'shop-heading' }, ['Realm Exchange']),
      h('p', { class: 'panel-intro' }, ['Crystals persist through Rebirth. These are the spends that keep them useful every run.']),
      exchange,
      h('h3', { class: 'shop-heading' }, ['Relic Vault']),
      vaultHero,
      h('h3', { class: 'shop-heading' }, ['Looks']),
      h('p', { class: 'panel-intro' }, ["Slash trails change how your Guardian's attack looks. Optional, not the main sink."]),
      list,
      h('h3', { class: 'shop-heading' }, ['Exclusive']),
      h('p', { class: 'panel-intro' }, ['Earned in the Tower and in seasonal events. Never sold.']),
      exclusive,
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
    return { root, badge, price, buy };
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
    return { root, swatch, price, buy, equip };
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
    return { root, swatch, status, action };
  }

  private fillTrailSwatch(swatch: El, trailId: string, color: number): void {
    const url = paintedTrailPreviewUrl(trailId);
    swatch.style.setProperty('--trail-color', hex(color));
    if (url) {
      swatch.classList.add('is-painted');
      const existing = swatch.firstElementChild;
      if (existing instanceof HTMLImageElement && existing.getAttribute('src') === url) return;
      const img = document.createElement('img');
      img.src = url;
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      swatch.replaceChildren(img);
      return;
    }
    swatch.classList.remove('is-painted');
    swatch.replaceChildren();
  }

  private fillExclusiveSwatch(swatch: El, def: ExclusiveCosmeticDef): void {
    swatch.style.setProperty('--trail-color', hex(def.color));
    if (def.kind === 'heldWeapon') {
      const url = `${import.meta.env.BASE_URL}assets/guardian/hd/gear/${def.id}.png`;
      swatch.classList.add('is-painted');
      const existing = swatch.firstElementChild;
      if (existing instanceof HTMLImageElement && existing.getAttribute('src') === url) return;
      const img = document.createElement('img');
      img.src = url;
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      swatch.replaceChildren(img);
      return;
    }
    if (def.kind === 'profileBorder' && paintedUrl('cosmetics', def.id)) {
      fillArtSlot(swatch, 'cosmetics', def.id, '');
      return;
    }
    const fxUrl = paintedCosmeticPreviewUrl(def.id);
    if (fxUrl) {
      swatch.classList.add('is-painted');
      const existing = swatch.firstElementChild;
      if (existing instanceof HTMLImageElement && existing.getAttribute('src') === fxUrl) return;
      const img = document.createElement('img');
      img.src = fxUrl;
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      swatch.replaceChildren(img);
      return;
    }
    swatch.classList.remove('is-painted');
    swatch.replaceChildren();
  }

  private fillOfferBadge(badge: El, offerId: string): void {
    const crystalSvg = icon('crystal', 'icon').innerHTML;
    fillArtSlot(badge, 'shop', offerId, crystalSvg);
  }

  /** A short line for the screen header: the Realm Crystals available to spend. */
  headline(): string {
    const crystals = this.controller.sim.state.realmCrystals;
    return `${formatNumber(crystals)} crystals`;
  }

  update(): void {
    for (const o of this.offerCards) {
      // The Starter Pack appears from its stage on and stays listed once bought.
      o.card.el.style.display = o.product === 'starter_pack' && !this.controller.main.starterPackOffered() && !this.controller.main.state.purchases.starter ? 'none' : '';
      o.card.update();
    }
    const c = this.controller;
    const state = c.sim.state;
    const now = Date.now();
    const owned = state.cosmetics.owned;
    const equippedTrail = state.cosmetics.equippedTrail;
    const live = activeSeason(now);

    setText(this.crystals, `Realm Crystals: ${formatNumber(state.realmCrystals)}`);
    setText(this.vaultCount, `${VAULT_GUARDIANS.length} Vault Guardians · ${this.controller.sim.state.cosmetics.guardians?.length ?? 0} owned · ${this.controller.sim.vaultSetBonus().sets} of ${VAULT_SETS.length} sets complete`);
    this.updateSeason(now, live);

    for (const def of CRYSTAL_OFFERS) {
      const refs = this.offerRows.get(def.id);
      if (!refs) continue;
      this.fillOfferBadge(refs.badge, def.id);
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
      this.fillTrailSwatch(refs.swatch, def.id, def.color);
      const isOwned = owned.includes(def.id);
      const isEquipped = equippedTrail === def.id;
      const season = seasonFor(def.season);
      const seasonClosed = season !== undefined && live?.id !== season.id;
      const canAfford = state.realmCrystals.gte(def.cost);

      if (isEquipped) setText(refs.price, 'Equipped');
      else if (isOwned) setText(refs.price, 'Owned');
      else if (def.reward) setText(refs.price, `${season?.name ?? 'Seasonal'} reward · not sold`);
      else if (seasonClosed) setText(refs.price, `${def.cost} crystals · sold only during ${season!.name}`);
      else setText(refs.price, `${def.cost} crystals`);

      if (def.vault) setText(refs.price, isEquipped ? 'Equipped · Relic Vault' : 'Relic Vault');
      else if (def.packOnly) setText(refs.price, isEquipped ? 'Equipped · Starter Pack' : 'Starter Pack');
      // Vault trails are listed once won; until then the Vault shows them.
      refs.root.style.display = (def.vault || def.packOnly) && !isOwned ? 'none' : '';
      setText(refs.buy, isOwned ? 'Owned' : def.reward ? 'Reward' : `Buy · ${def.cost}`);
      refs.buy.disabled = isOwned || !!def.reward || seasonClosed || !canAfford;
      setText(refs.equip, isEquipped ? 'Equipped' : 'Equip');
      refs.equip.disabled = !isOwned || isEquipped;
      setClass(refs.root, 'trail-card--equipped', isEquipped);
    }

    for (const def of EXCLUSIVE_COSMETICS) {
      const refs = this.exclusiveRows.get(def.id);
      if (!refs) continue;
      this.fillExclusiveSwatch(refs.swatch, def);
      const earned = state.cosmetics.exclusive?.includes(def.id) ?? false;
      const worn = state.cosmetics[def.kind] === def.id;
      setText(refs.status, !earned ? `Locked · ${def.source}` : worn ? 'Worn' : 'Earned');
      refs.root.style.display = (def.vault || def.packOnly) && !earned ? 'none' : '';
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
