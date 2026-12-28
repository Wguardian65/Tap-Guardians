import { VAULT_SETS } from '../../content/vaultPrizes';
import { STARTER_PACK_STAGE, STORE_PRODUCTS } from '../../content/storeProducts';
import { restoreButton, storeCard, type StoreCard } from '../storeUi';
import { EXCLUSIVE_COSMETICS, SLASH_TRAILS, type ExclusiveCosmeticDef, type SlashTrailDef } from '../../content/cosmetics';
import { CRYSTAL_OFFERS, type CrystalOfferDef } from '../../content/crystalShop';
import { CHEST_TIERS } from '../../content/chests';
import { VAULT_GUARDIANS } from '../../content/characters';
import { activeSeason, nextSeason, SEASONS, type SeasonDef } from '../../content/seasons';
import { formatDay, formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import {
  loadPaintedFxDom,
  paintedCosmeticPreviewUrl,
  paintedTrailPreviewUrl,
} from '../../rendering/art/paintedFx';
import { h, icon, setClass, setText, type El } from '../dom';
import { guardianArt } from '../VaultOverlay';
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


type ShopTab = 'offers' | 'exchange' | 'vault' | 'looks' | 'exclusive';

const TAB_LABEL: Record<ShopTab, string> = { offers: 'Offers', exchange: 'Exchange', vault: 'Vault', looks: 'Looks', exclusive: 'Exclusive' };

const NO_CRYSTALS = 'Not enough Realm Crystals.';

/** A price button: crystal icon and the cost, with the cost in its own span so it can change. */
function priceButton(testId: string, name: string, price: number): { btn: HTMLButtonElement; cost: El } {
  const cost = h('span', { class: 'shop-price-num' });
  setText(cost, String(price));
  const btn = h('button', { class: 'companion-action shop-price', type: 'button', 'data-testid': testId }, [icon('crystal', 'icon shop-price-icon'), cost]) as HTMLButtonElement;
  btn.setAttribute('aria-label', `Buy ${name} for ${price} Realm Crystals`);
  return { btn, cost };
}

/**
 * The Shop, in tabs: Offers (iPhone app only), the Realm Exchange (useful crystal spends), the Relic Vault entrance,
 * Looks (slash trails) and Exclusive cosmetics (earned, never sold). A wallet bar on top shows Realm Crystals and
 * Vault Sigils.
 */
export class ShopPanel {
  readonly el: El;
  private controller: GameController;
  private crystals: El;
  private sigils: El;
  private season: El;
  private vaultCount: El;
  private readonly vaultPeek = h('div', { class: 'shop-vault-peek', 'aria-hidden': 'true' });
  private exclusiveCount: El;
  private exclusiveList: El;
  private offerRows = new Map<string, OfferRefs>();
  private rows = new Map<string, TrailRefs>();
  private exclusiveRows = new Map<string, ExclusiveRefs>();
  private offerCards: { card: StoreCard; product: string }[] = [];
  private onEnterVault: () => void;
  private tab: ShopTab;
  private readonly tabs = new Map<ShopTab, HTMLButtonElement>();
  private readonly sections = new Map<ShopTab, El>();

  constructor(controller: GameController, onEnterVault: () => void = () => {}) {
    this.controller = controller;
    this.onEnterVault = onEnterVault;
    void loadPaintedArt();
    void loadPaintedFxDom().then(() => this.update());
    onPaintedArtReady(() => this.update());
    this.crystals = h('span', { class: 'shop-wallet-num', 'data-testid': 'crystal-balance' });
    this.sigils = h('span', { class: 'shop-wallet-num', 'data-testid': 'sigil-balance' });
    this.season = h('div', { class: 'season-banner shop-season', 'data-testid': 'season-banner' });
    this.vaultCount = h('span', { class: 'trail-price', 'data-testid': 'vault-set-count' });
    this.exclusiveCount = h('p', { class: 'shop-intro', 'data-testid': 'exclusive-count' });

    const exchange = h('div', { class: 'trail-list shop-list', 'data-testid': 'crystal-exchange' });
    for (const def of CRYSTAL_OFFERS) {
      const refs = this.makeOfferRow(def);
      this.offerRows.set(def.id, refs);
      exchange.append(refs.root);
    }

    const list = h('div', { class: 'trail-list shop-list', 'data-testid': 'trail-list' });
    for (const def of SLASH_TRAILS) {
      const refs = this.makeRow(def);
      this.rows.set(def.id, refs);
      list.append(refs.root);
    }
    this.exclusiveList = h('div', { class: 'trail-list shop-list', 'data-testid': 'exclusive-list' });
    for (const def of EXCLUSIVE_COSMETICS) {
      const refs = this.makeExclusiveRow(def);
      this.exclusiveRows.set(def.id, refs);
      this.exclusiveList.append(refs.root);
    }

    const enterVault = h('button', { class: 'buy-btn buy-btn--ready vault-enter-btn', type: 'button', 'data-testid': 'enter-vault' }, ['Enter the Vault']) as HTMLButtonElement;
    enterVault.addEventListener('click', () => this.onEnterVault());
    const vaultHero = h('article', { class: 'shop-vault-hero', 'data-testid': 'relic-vault' }, [
      h('img', { class: 'shop-vault-art', src: `${import.meta.env.BASE_URL}assets/ui/relic-vault-door-cut.webp`, alt: '', loading: 'lazy', decoding: 'async' }),
      h('div', { class: 'shop-vault-body' }, [
        h('div', { class: 'shop-vault-title' }, [h('h3', {}, ['Relic Vault']), h('span', { class: 'set-badge' }, ['Above Divine'])]),
        h('p', { class: 'shop-intro' }, [
          'Guardians found nowhere else, plus the auras, slash trails and weapons of 20 Vault sets. Complete a set for +2.5% damage.',
        ]),
        this.vaultCount,
        enterVault,
      ]),
      // A look at who lives inside.
      this.vaultPeek,
    ]);

    // Real-money offers: in the iPhone app only (controller.store), never on the web.
    if (controller.store) {
      const toast = (message: string, tone: 'good' | 'warn'): void => controller.events.emit('toast', { message, tone });
      const sim = (): GameController['main'] => controller.main;
      const starterLock = (): string | null =>
        sim().starterPackOffered() || sim().state.purchases.starter ? null : `Unlocks at stage ${STARTER_PACK_STAGE}`;
      this.offerCards = [
        { product: 'starter_pack', card: storeCard(controller, 'starter_pack', toast, () => sim().state.purchases.starter, starterLock) },
        { product: 'supporter_pack', card: storeCard(controller, 'supporter_pack', toast, () => sim().state.purchases.supporter) },
        // The same Sigil packs as in the Relic Vault, so they can be found from the Shop too.
        ...STORE_PRODUCTS.filter((p) => p.kind === 'sigils').map((p) => ({ product: p.id, card: storeCard(controller, p.id, toast) })),
      ];
      controller.store.onChange(() => this.update());
      this.sections.set(
        'offers',
        h('section', { class: 'equip-section shop-section', 'data-shop-section': 'offers' }, [
          h('p', { class: 'shop-intro' }, ['Paid with your Apple Account. One-time packs stay with your account and come back with Restore purchases. Vault Sigils spin the Relic Vault.']),
          h('div', { class: 'trail-list shop-list', 'data-testid': 'store-offers' }, this.offerCards.map((o) => o.card.el)),
          restoreButton(controller, toast),
        ]),
      );
    }
    this.sections.set(
      'exchange',
      h('section', { class: 'equip-section shop-section', 'data-shop-section': 'exchange' }, [
        h('p', { class: 'shop-intro' }, ['Realm Crystals stay through Rebirth. Spend them on keys, energy, mana, loot and stage skips.']),
        exchange,
      ]),
    );
    this.sections.set('vault', h('section', { class: 'equip-section shop-section', 'data-shop-section': 'vault' }, [vaultHero]));
    this.sections.set(
      'looks',
      h('section', { class: 'equip-section shop-section', 'data-shop-section': 'looks' }, [
        h('p', { class: 'shop-intro' }, ["Slash trails change how your Guardian's strikes look. Looks only: no combat numbers."]),
        list,
      ]),
    );
    this.sections.set(
      'exclusive',
      h('section', { class: 'equip-section shop-section', 'data-shop-section': 'exclusive' }, [this.exclusiveCount, this.exclusiveList]),
    );

    const tabBar = h('div', { class: 'equip-tabs shop-tabs', role: 'tablist', 'aria-label': 'Shop sections' });
    for (const id of this.sections.keys()) {
      const tab = h('button', { class: 'equip-tab', type: 'button', role: 'tab', 'data-shop-tab': id, 'data-testid': `shop-tab-${id}` }, [TAB_LABEL[id]]) as HTMLButtonElement;
      tab.addEventListener('click', () => {
        this.showTab(id);
        this.controller.audio.play('ui');
      });
      this.tabs.set(id, tab);
      tabBar.append(tab);
    }

    const wallet = h('div', { class: 'shop-wallet', 'data-testid': 'shop-wallet' }, [
      h('span', { class: 'shop-wallet-pill', title: 'Realm Crystals' }, [icon('crystal', 'icon shop-wallet-icon'), this.crystals, h('small', {}, ['Crystals'])]),
      h('span', { class: 'shop-wallet-pill', title: 'Vault Sigils' }, [
        h('img', { class: 'shop-wallet-icon', src: `${import.meta.env.BASE_URL}assets/ui/sigil.webp`, alt: '', decoding: 'async' }),
        this.sigils,
        h('small', {}, ['Sigils']),
      ]),
    ]);

    this.tab = controller.store ? 'offers' : 'exchange';
    this.el = h('div', { class: 'shop-panel', 'data-testid': 'shop-panel' }, [tabBar, wallet, this.season, ...this.sections.values()]);
    this.showTab(this.tab);
  }

  /** Shows one section of the Shop. */
  showTab(tab: ShopTab): void {
    if (!this.sections.has(tab)) tab = 'exchange';
    this.tab = tab;
    for (const [id, btn] of this.tabs) {
      btn.setAttribute('aria-selected', String(id === tab));
      btn.classList.toggle('equip-tab--active', id === tab);
    }
    for (const [id, section] of this.sections) section.hidden = id !== tab;
    if (tab === 'vault' && !this.vaultPeek.childElementCount) {
      // Drawn on the first look only: each painting is a download.
      const best = VAULT_GUARDIANS.filter((g) => g.unlock.kind === 'vault' && g.unlock.rarity === 'absolute').slice(0, 4);
      this.vaultPeek.replaceChildren(...best.map((def) => h('figure', {}, [guardianArt(def, 'shop-vault-peek__art', 150, 200, true), h('figcaption', {}, [def.name])])));
    }
  }

  private makeOfferRow(def: CrystalOfferDef): OfferRefs {
    const price = h('span', { class: 'trail-price', 'data-testid': `offer-price-${def.id}` });
    const { btn: buy } = priceButton(`buy-offer-${def.id}`, def.name, def.cost);
    buy.addEventListener('click', () => {
      this.controller.buyCrystalOffer(def.id);
      this.update();
    });
    const badge = h('span', { class: 'trail-swatch offer-swatch', 'aria-hidden': 'true' }, [icon('crystal', 'icon')]);
    const root = h('article', { class: 'companion-card trail-card shop-row', 'data-offer': def.id }, [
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
    const { btn: buy } = priceButton(`buy-trail-${def.id}`, def.name, def.cost);
    const equip = h('button', { class: 'companion-action', type: 'button', 'data-testid': `equip-trail-${def.id}` }, ['Equip']) as HTMLButtonElement;
    buy.addEventListener('click', () => {
      this.controller.buySlashTrail(def.id);
      this.update();
    });
    equip.addEventListener('click', () => {
      this.controller.equipSlashTrail(def.id);
      this.update();
    });
    const root = h('article', { class: 'companion-card trail-card shop-row', 'data-trail': def.id }, [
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
    const root = h('article', { class: 'companion-card trail-card shop-row', 'data-exclusive': def.id }, [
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
      // The Starter Pack is always listed; before its stage it shows greyed out with the stage it unlocks at.
      o.card.update();
    }
    const c = this.controller;
    const state = c.sim.state;
    const now = Date.now();
    const owned = state.cosmetics.owned;
    const equippedTrail = state.cosmetics.equippedTrail;
    const live = activeSeason(now);

    setText(this.crystals, formatNumber(state.realmCrystals));
    setText(this.sigils, formatNumber(state.vaultSigils));
    const vaultOwned = VAULT_GUARDIANS.filter((g) => state.cosmetics.guardians?.includes(g.id)).length;
    setText(this.vaultCount, `${vaultOwned} of ${VAULT_GUARDIANS.length} Vault Guardians · ${this.controller.sim.vaultSetBonus().sets} of ${VAULT_SETS.length} sets complete`);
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
      // "Not enough crystals" is plain from the greyed price; other reasons are worth saying.
      setText(refs.price, lock && lock !== NO_CRYSTALS ? lock : detail);
      setClass(refs.price, 'shop-note--warn', !!lock && lock !== NO_CRYSTALS);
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

      const from = def.vault ? 'Relic Vault' : def.packOnly ? 'Starter Pack' : null;
      // Equipped / Owned is plain from the button; only say where a Vault or pack trail came from.
      if (isOwned) setText(refs.price, from ? `From the ${from}` : '');
      else if (def.reward) setText(refs.price, `${season?.name ?? 'Seasonal'} reward · not sold`);
      else if (seasonClosed) setText(refs.price, `Sold only during ${season!.name}`);
      else setText(refs.price, '');
      // Vault trails are listed once won; until then the Vault shows them.
      refs.root.style.display = (def.vault || def.packOnly) && !isOwned ? 'none' : '';
      // One button at a time: the price until bought (unless it is a reward), then Equip.
      refs.buy.style.display = isOwned || def.reward ? 'none' : '';
      refs.buy.disabled = seasonClosed || !canAfford;
      refs.equip.style.display = isOwned ? '' : 'none';
      setText(refs.equip, isEquipped ? 'Equipped' : 'Equip');
      refs.equip.disabled = isEquipped;
      setClass(refs.root, 'trail-card--equipped', isEquipped);
      setClass(refs.root, 'shop-row--locked', !isOwned && (!!def.reward || seasonClosed));
    }

    let earnedCount = 0;
    let listed = 0;
    const earnedRows: El[] = [];
    const lockedRows: El[] = [];
    for (const def of EXCLUSIVE_COSMETICS) {
      const refs = this.exclusiveRows.get(def.id);
      if (!refs) continue;
      this.fillExclusiveSwatch(refs.swatch, def);
      const earned = state.cosmetics.exclusive?.includes(def.id) ?? false;
      const worn = state.cosmetics[def.kind] === def.id;
      setText(refs.status, !earned ? def.source : worn ? 'Worn' : 'Earned');
      refs.root.style.display = (def.vault || def.packOnly) && !earned ? 'none' : '';
      setText(refs.action, worn ? 'Take off' : 'Wear');
      refs.action.style.display = earned ? '' : 'none';
      setClass(refs.root, 'trail-card--equipped', worn);
      setClass(refs.root, 'shop-row--locked', !earned);
      if (earned) earnedCount++;
      if (!(def.vault || def.packOnly) || earned) listed++;
      (earned ? earnedRows : lockedRows).push(refs.root);
    }
    setText(this.exclusiveCount, `${earnedCount} of ${listed} earned. Won in the Tower, the Arena, raids and seasonal events. Never sold.`);
    // Earned first, then the ones still to win; only reorder when the order changed.
    const order = [...earnedRows, ...lockedRows];
    if (order.some((el, i) => this.exclusiveList.children[i] !== el)) this.exclusiveList.replaceChildren(...order);
  }

  private updateSeason(now: number, live: SeasonDef | null): void {
    if (live) {
      setText(this.season, `${live.name} is on until ${formatDay(live.endsOn)}.`);
      setClass(this.season, 'season-banner--live', true);
      return;
    }
    setClass(this.season, 'season-banner--live', false);
    const upcoming = nextSeason(now);
    if (upcoming) {
      const days = Math.max(1, Math.ceil((Date.parse(`${upcoming.startsOn}T00:00:00Z`) - now) / DAY_MS));
      setText(this.season, `${upcoming.name} starts ${formatDay(upcoming.startsOn)} (in ${days} day${days === 1 ? '' : 's'}).`);
      return;
    }
    setText(this.season, 'No seasonal event is running right now.');
  }
}
