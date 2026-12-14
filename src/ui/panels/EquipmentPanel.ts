import { CHEST_TIERS } from '../../content/chests';
import { RARITIES, SETS, SLOT_INFO, SLOTS, getItemBase, type Slot } from '../../content/equipment';
import { getGearLook } from '../../content/gearLooks';
import { DEFAULT_CHARACTER, getCharacter } from '../../content/characters';
import { rarityFx } from '../../content/rarityFx';
import { formatBonus, STAT_INFO, type StatKey } from '../../content/stats';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { drawGuardianPortrait, loadoutForGuardian } from '../../rendering/art/guardianArt';
import { ensureGearHdImages, equippedGearIds } from '../../rendering/art/gearHd';
import { gearThumb } from '../gearThumb';
import { chestArt } from '../chestArt';
import { BALANCE } from '../../config/balance';
import { bestUpgrades, CODEX_RARITIES, codexBases, codexBest, codexFoundFor, codexMilestonesReached, codexProgress, isUpgrade, itemName, itemScore, salvageDust, sellValue, upgradeCost } from '../../systems/equipment';
import type { Item, ItemStat } from '../../simulation/state';
import { h, icon, setText, type El } from '../dom';
import type { IconName } from '../icons';

type SortKey = 'newest' | 'rarity' | 'power';
type Section = 'gear' | 'chests' | 'codex';
type PackFilter = 'all' | Slot | 'worn' | 'new';

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'gear', label: 'Gear' },
  { id: 'chests', label: 'Chests' },
  { id: 'codex', label: 'Codex' },
];

const SORTS: Record<SortKey, string> = { newest: 'Newest', rarity: 'Rarity', power: 'Power' };

const SLOT_ORDER: Slot[] = ['weapon', 'helmet', 'armor', 'aura', 'attackEffect'];
const SHORT_SLOT: Record<Slot, string> = { weapon: 'Weapon', helmet: 'Helmet', armor: 'Armor', aura: 'Aura', attackEffect: 'Effect' };
const FILTERS: { id: PackFilter; label: string; icon?: IconName }[] = [
  { id: 'all', label: 'All' },
  ...SLOT_ORDER.map((slot) => ({ id: slot as PackFilter, label: SHORT_SLOT[slot], icon: SLOT_INFO[slot].icon as IconName })),
  { id: 'worn', label: 'Worn' },
  { id: 'new', label: 'New' },
];

/** A colour per stat, for the little gems beside stat lines. */
const STAT_TINT: Partial<Record<StatKey, string>> = {
  tapDamage: '#ff8a4a',
  allDamage: '#ff5e5e',
  critChance: '#ffd34a',
  critDamage: '#ffb02e',
  goldGain: '#f2c84b',
  companionDamage: '#6fd2ff',
  attackSpeed: '#7dffb0',
  manaRegen: '#6aa8ff',
  maxMana: '#8c7dff',
  abilityPower: '#d58bff',
  abilityDuration: '#ff9bf0',
  offlineHours: '#b0c4de',
  startStage: '#c9f07a',
};

/** Name of the item that fills `slot` in set `setId`. */
function setPieceName(setId: string, slot: Slot): string | undefined {
  return codexBases().find((b) => b.setId === setId && b.slot === slot)?.name;
}

function statGem(stat: StatKey): El {
  return h('i', { class: 'stat-gem', style: `--gem: ${STAT_TINT[stat] ?? '#ffe39a'}`, 'aria-hidden': 'true' });
}

function statMap(item: Item | undefined): Map<StatKey, number> {
  const out = new Map<StatKey, number>();
  if (!item) return out;
  for (const st of [item.primary, ...item.secondaries]) out.set(st.stat, (out.get(st.stat) ?? 0) + st.value);
  return out;
}

function signed(stat: ItemStat['stat'], value: number): string {
  if (value === 0) return formatBonus(stat, 0);
  return value > 0 ? formatBonus(stat, value) : `-${formatBonus(stat, -value).slice(1)}`;
}

function describeStat(stat: ItemStat): string {
  return `${formatBonus(stat.stat, stat.value)} ${STAT_INFO[stat.stat].label}`;
}


/**
 * Equipment screen. A showcase card at the top holds the Guardian being played, the gear power of what they wear and
 * every bonus that gear adds. Below it the five gear sockets sit in one row (a green arrow marks a slot with an upgrade
 * waiting in the pack); tapping one shows the worn item and narrows the collection to that slot. The collection is a
 * grid of item tiles; tapping a tile slides up an item card with per-stat comparisons and Equip, Sell and Lock. Gear is
 * numbers only: it never changes how the Guardian looks. Chests are the second section.
 */
export class EquipmentPanel {
  readonly el: El;
  private portrait: HTMLCanvasElement;
  private dollCaption: El;
  private heroTitle: El;
  private heroStats: El;
  private totals: El;
  private slots: El;
  private sheetLayer: El;
  private sheet: El;
  private sets: El;
  private filters: El;
  private sort: HTMLSelectElement;
  private sellBelow: HTMLSelectElement;
  private inventoryHead: El;
  private inventory: El;
  private chests: El;
  private keyStrip: El;
  private lastKey = '';
  private portraitKey = '';
  private filter: PackFilter = 'all';
  /** The item whose card is open: a worn item or one in the pack. */
  private selectedUid: number | null = null;
  /** A slot that just had something equipped, for a one-off glow. */
  private flashSlots = new Set<Slot>();
  private bestBtn: HTMLButtonElement;
  private chestHub: El;
  private loadoutsEl: El;
  private autoToggle: HTMLInputElement;
  private autoRarity: HTMLSelectElement;
  private codexEl: El;
  private codexKey = '';
  /** An item just upgraded, for a one-off glow on its card. */
  private upgradeFlash: number | null = null;
  private sectionTabs = new Map<Section, HTMLButtonElement>();
  private sectionBodies = new Map<Section, El>();
  private setsFold: El;
  private setsSummary: El;
  private controller: GameController;
  private readonly openGuardians: () => void;

  constructor(controller: GameController, openGuardians: () => void) {
    this.controller = controller;
    this.openGuardians = openGuardians;
    this.portrait = h('canvas', { class: 'equip-portrait', width: '240', height: '240', 'aria-hidden': 'true', 'data-testid': 'equip-doll' }) as HTMLCanvasElement;
    // The doll draws the worn gear; the rest of the armoury's paintings load a few seconds after start (GameUI).
    void ensureGearHdImages(equippedGearIds(controller.main.state)).then(() => {
      this.lastKey = '';
      this.update();
    });
    this.dollCaption = h('p', { class: 'equip-hero-name', 'data-testid': 'equip-doll-caption' });
    this.heroTitle = h('p', { class: 'equip-hero-title' });
    this.heroStats = h('div', { class: 'equip-hero-stats' });
    this.totals = h('div', { class: 'equip-totals', 'data-testid': 'equip-totals' });
    const change = h('button', { type: 'button', class: 'equip-change-guardian', 'data-action': 'guardians', 'data-testid': 'equip-change-guardian' }, [
      icon('guardian', 'icon icon--xs'),
      'Change Guardian',
    ]);
    this.bestBtn = h('button', { type: 'button', class: 'equip-best-btn', 'data-action': 'equip-best', 'data-testid': 'equip-best', hidden: '' }) as HTMLButtonElement;
    const heroCard = h('div', { class: 'equip-hero' }, [
      h('div', { class: 'equip-hero-top' }, [
        h('div', { class: 'equip-hero-portrait' }, [h('span', { class: 'equip-hero-rays', 'aria-hidden': 'true' }), h('span', { class: 'equip-hero-ring' }, [this.portrait])]),
        h('div', { class: 'equip-hero-main' }, [this.heroTitle, this.dollCaption, this.heroStats, h('div', { class: 'equip-hero-actions' }, [change, this.bestBtn])]),
      ]),
      this.totals,
    ]);
    this.slots = h('div', { class: 'equip-slots', 'data-testid': 'equip-pins', role: 'tablist', 'aria-label': 'Equipment slots' });
    this.sheet = h('div', { class: 'item-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Item details', 'data-testid': 'equip-detail' });
    this.sheetLayer = h('div', { class: 'item-sheet-layer', hidden: '' }, [
      h('button', { type: 'button', class: 'item-sheet-backdrop', 'data-action': 'close-sheet', 'aria-label': 'Close item details', tabindex: '-1' }),
      this.sheet,
    ]);
    this.sets = h('ul', { class: 'set-list' });
    this.loadoutsEl = h('div', { class: 'loadouts', 'data-testid': 'loadouts' });
    this.autoToggle = h('input', { type: 'checkbox', 'data-testid': 'auto-salvage-toggle' }) as HTMLInputElement;
    this.autoRarity = h('select', { class: 'equip-select', 'aria-label': 'Auto-salvage rarities up to', 'data-testid': 'auto-salvage-rarity' }, RARITIES.slice(0, 4).map((r, i) => h('option', { value: String(i) }, [`Up to ${r.label}`]))) as HTMLSelectElement;
    this.codexEl = h('div', { class: 'codex', 'data-testid': 'codex' });
    this.filters = h('div', { class: 'equip-filters', role: 'radiogroup', 'aria-label': 'Show', 'data-testid': 'equip-filter' });
    this.sort = h('select', { class: 'equip-select', 'aria-label': 'Sort items', 'data-testid': 'equip-sort' }, (Object.keys(SORTS) as SortKey[]).map((k) => h('option', { value: k }, [`Sort: ${SORTS[k]}`])));
    this.sellBelow = h('select', { class: 'equip-select', 'aria-label': 'Salvage or sell rarities up to', 'data-testid': 'sell-below' }, RARITIES.slice(0, 3).map((r, i) => h('option', { value: String(i) }, [`Up to ${r.label}`])));
    this.sellBelow.value = '1';
    this.inventoryHead = h('p', { class: 'inventory-head', 'data-testid': 'inventory-count' });
    this.inventory = h('div', { class: 'item-grid', 'data-testid': 'inventory' });
    this.chests = h('div', { class: 'chest-grid', 'data-testid': 'chests' });
    this.keyStrip = h('div', { class: 'key-strip', 'aria-label': 'Your keys' });
    this.chestHub = h('div', { class: 'chest-hub' });
    for (let i = 0; i < CHEST_TIERS.length; i++) {
      const t = CHEST_TIERS[i];
      this.keyStrip.append(
        h('span', { class: 'key-chip', style: `--chest: ${t.color}`, title: `${t.keyName}s` }, [
          icon('key', 'icon key-chip-icon'),
          h('b', { 'data-key-chip': String(i) }, ['0']),
        ]),
      );
      const odds = t.rarityWeights.reduce((a, b) => a + b, 0);
      const shares = t.rarityWeights.map((w, r) => ({ r, share: w / odds })).filter((x) => x.share > 0);
      const pct = (share: number) => `${(share * 100).toFixed(share < 0.01 ? 1 : 0)}%`;
      this.chests.append(
        h('div', { class: 'chest-card', 'data-chest-card': String(i), 'data-testid': `chest-${t.id}`, style: `--chest: ${t.color}` }, [
          h('div', { class: 'chest-stage' }, [
            h('span', { class: 'chest-pedestal', 'aria-hidden': 'true' }),
            chestArt(t.id, 'chest-art chest-art--card'),
            h('span', { class: 'chest-ready', 'data-chest-ready': String(i) }),
          ]),
          h('div', { class: 'chest-info' }, [
            h('div', { class: 'chest-title' }, [h('span', { class: 'chest-name' }, [t.name]), h('span', { class: 'chest-blurb' }, [t.blurb])]),
            h('div', { class: 'chest-keys' }, [
              icon('key', 'icon chest-key-icon'),
              h('span', { class: 'chest-key-label' }, [`${t.keyName}s`]),
              h('span', { class: 'chest-key-count', 'data-chest-keys': String(i), 'data-testid': `chest-keys-${t.id}` }),
              h('div', { class: 'chest-meter' }, [h('i', { 'data-chest-meter': String(i) })]),
            ]),
            h('div', { class: 'chest-odds', 'data-chest-odds': String(i) }, [
              h(
                'div',
                { class: 'odds-bar', role: 'img', 'aria-label': shares.map((x) => `${RARITIES[x.r].label} ${pct(x.share)}`).join(', ') },
                shares.map((x) => h('i', { style: `width: ${x.share * 100}%; --rarity: ${RARITIES[x.r].color}` })),
              ),
              h('details', { class: 'odds-fold' }, [
                h('summary', {}, [
                  'Drop rates',
                  h('span', { class: 'odds-best', style: `--rarity: ${RARITIES[shares[shares.length - 1].r].color}` }, [
                    `Up to ${RARITIES[shares[shares.length - 1].r].label}`,
                  ]),
                ]),
                h(
                  'div',
                  { class: 'odds-legend' },
                  shares.map((x) => h('span', { style: `--rarity: ${RARITIES[x.r].color}` }, [h('i'), `${RARITIES[x.r].label} `, h('b', {}, [pct(x.share)])])),
                ),
              ]),
            ]),
            h('div', { class: 'chest-pity', 'data-chest-pity': String(i) }, [
              h('span', { class: 'chest-pity-text', 'data-chest-pity-text': String(i) }),
              h('i', { class: 'chest-pity-meter' }, [h('i', { 'data-chest-pity-meter': String(i) })]),
            ]),
            h('div', { class: 'chest-actions' }, [
              h('button', { type: 'button', class: 'chest-btn chest-btn--open', 'data-chest-open': String(i), 'data-testid': `chest-open-${t.id}` }, ['Open']),
              h('button', { type: 'button', class: 'chest-btn chest-btn--all', 'data-chest-all': String(i), 'data-testid': `chest-open-all-${t.id}` }, ['Open all']),
            ]),
          ]),
        ]),
      );
    }

    this.setsSummary = h('summary', { class: 'sets-summary' });
    this.setsFold = h('details', { class: 'sets-fold', 'data-testid': 'sets-fold' }, [this.setsSummary, this.sets]);

    const gear = h('section', { class: 'equip-section', 'data-equip-section': 'gear' }, [
      heroCard,
      h('h3', { class: 'sub-head' }, ['Worn gear']),
      this.slots,
      h('h3', { class: 'sub-head' }, ['Loadouts']),
      this.loadoutsEl,
      this.setsFold,
      h('h3', { class: 'sub-head' }, ['Your collection']),
      this.filters,
      h('div', { class: 'inventory-tools' }, [
        this.sort,
        this.sellBelow,
      ]),
      h('div', { class: 'bulk-tools' }, [
        h('button', { type: 'button', class: 'equip-salvage-btn', 'data-action': 'salvage-bulk', 'data-testid': 'salvage-bulk' }, [h('i', { class: 'dust-gem', 'aria-hidden': 'true' }), 'Salvage unlocked']),
        h('button', { type: 'button', class: 'equip-sell-btn', 'data-action': 'sell-bulk', 'data-testid': 'sell-bulk' }, [icon('gold', 'icon icon--xs'), 'Sell unlocked']),
      ]),
      h('label', { class: 'auto-salvage' }, [
        this.autoToggle,
        h('span', { class: 'auto-salvage-text' }, [h('b', {}, ['Auto-salvage']), ' when a chest will not fit in your pack']),
        this.autoRarity,
      ]),
      this.inventoryHead,
      this.inventory,
      this.sheetLayer,
    ]);
    const chests = h('section', { class: 'equip-section', 'data-equip-section': 'chests' }, [
      h('div', { class: 'chest-intro' }, [
        h('div', { class: 'chest-intro-head' }, [h('span', { class: 'chest-intro-label' }, ['Your keys']), this.keyStrip]),
        this.chestHub,
        h('p', {}, ['Monsters drop keys and bosses drop better ones. Higher chests need more keys and roll rarer gear.']),
      ]),
      this.chests,
    ]);
    const codex = h('section', { class: 'equip-section', 'data-equip-section': 'codex' }, [this.codexEl]);
    this.sectionBodies.set('gear', gear);
    this.sectionBodies.set('chests', chests);
    this.sectionBodies.set('codex', codex);

    const tabs = h('div', { class: 'equip-tabs', role: 'tablist', 'aria-label': 'Equipment sections' });
    for (const def of SECTIONS) {
      const tab = h('button', { class: 'equip-tab', type: 'button', role: 'tab', 'data-equip-tab': def.id, 'data-testid': `equip-tab-${def.id}` }, [def.label]) as HTMLButtonElement;
      this.sectionTabs.set(def.id, tab);
      tabs.append(tab);
    }

    this.el = h('div', { class: 'equipment-panel', 'data-testid': 'equipment-panel' }, [tabs, gear, chests, codex]);
    this.showSection('gear');

    this.el.addEventListener('click', (e) => this.onClick(e));
    this.el.addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Escape' && this.selectedUid !== null) this.closeSheet();
    });
    this.sort.addEventListener('change', () => this.invalidate());
    this.sellBelow.addEventListener('change', () => this.invalidate());
    const autoChanged = () => {
      this.controller.setAutoSalvage({ enabled: this.autoToggle.checked, maxRarity: Number(this.autoRarity.value) });
      this.controller.events.emit('toast', {
        message: this.autoToggle.checked ? `Auto-salvage on: ${RARITIES[Number(this.autoRarity.value)].label} and below, never locked or loadout gear.` : 'Auto-salvage off.',
        tone: 'info',
      });
      this.invalidate();
    };
    this.autoToggle.addEventListener('change', autoChanged);
    this.autoRarity.addEventListener('change', autoChanged);
  }

  private invalidate(): void {
    this.lastKey = '';
  }

  private closeSheet(): void {
    this.selectedUid = null;
    this.invalidate();
    this.update();
  }

  showSection(section: Section): void {
    for (const [id, tab] of this.sectionTabs) {
      tab.setAttribute('aria-selected', String(id === section));
      tab.classList.toggle('equip-tab--active', id === section);
    }
    for (const [id, body] of this.sectionBodies) body.hidden = id !== section;
    if (section !== 'gear') this.selectedUid = null;
  }

  headline(): string {
    const c = this.controller;
    const s = c.sim.state;
    const worn = SLOTS.filter((slot) => s.equipped[slot]).length;
    return `${worn}/5 worn · Pack ${s.inventory.length}/${c.sim.cfg.equipment.inventoryCap} · ${formatNumber(s.gold, { notation: c.settings.notation })} gold`;
  }

  private onClick(e: Event): void {
    const target = e.target as El;
    const tab = target.closest<HTMLButtonElement>('button[data-equip-tab]');
    if (tab) {
      this.showSection(tab.dataset.equipTab as Section);
      this.invalidate();
      this.update();
      return;
    }
    const slotBtn = target.closest<HTMLButtonElement>('button[data-equip-slot]');
    if (slotBtn) {
      const slot = slotBtn.dataset.equipSlot as Slot;
      // A slot narrows the collection to that slot and opens the card of what is worn there.
      const worn = this.controller.sim.state.equipped[slot];
      if (this.filter === slot && !worn) this.filter = 'all';
      else this.filter = slot;
      this.selectedUid = worn?.uid ?? null;
      this.invalidate();
      this.update();
      return;
    }
    const filterBtn = target.closest<HTMLButtonElement>('button[data-filter]');
    if (filterBtn) {
      this.filter = filterBtn.dataset.filter as PackFilter;
      this.invalidate();
      this.update();
      return;
    }
    const tile = target.closest<HTMLElement>('[data-item-pick]');
    if (tile) {
      this.selectedUid = Number(tile.dataset.itemPick);
      this.controller.markSeen(this.selectedUid);
      this.invalidate();
      this.update();
      return;
    }
    const openOne = target.closest<HTMLButtonElement>('button[data-chest-open]');
    const openAll = target.closest<HTMLButtonElement>('button[data-chest-all]');
    if (openOne || openAll) {
      const tier = Number((openOne ?? openAll)!.dataset[openOne ? 'chestOpen' : 'chestAll']);
      const items = this.controller.openChest(tier, openOne ? 1 : 1000);
      if (items.length === 0) this.controller.events.emit('toast', { message: 'Not enough keys, or your pack is full.', tone: 'warn' });
      return;
    }
    const action = target.closest<HTMLElement>('[data-action]');
    if (!action) return;
    const kind = action.dataset.action;
    if (kind === 'guardians') {
      this.openGuardians();
      return;
    }
    if (kind === 'close-sheet') {
      this.closeSheet();
      return;
    }
    if (kind === 'equip-best' || kind === 'open-everything') {
      if (kind === 'equip-best') {
        const done = this.controller.equipBestUpgrades();
        this.flashSlots = new Set(done.map((item) => item.slot));
        this.controller.events.emit('toast', {
          message: done.length ? `Equipped ${done.length} upgrade${done.length === 1 ? '' : 's'}.` : 'You are already wearing your best gear.',
          tone: done.length ? 'good' : 'info',
        });
      } else if (this.controller.openAllChests().length === 0) {
        this.controller.events.emit('toast', { message: 'Not enough keys, or your pack is full.', tone: 'warn' });
      }
      this.invalidate();
      this.update();
      return;
    }
    if (kind === 'mark-seen') {
      this.controller.markSeen();
      if (this.filter === 'new') this.filter = 'all';
      this.invalidate();
      this.update();
      return;
    }
    if (kind === 'loadout-wear' || kind === 'loadout-save' || kind === 'loadout-clear') {
      const index = Number(action.dataset.index);
      const name = this.controller.sim.state.loadouts[index]?.name ?? `Loadout ${index + 1}`;
      if (kind === 'loadout-save') {
        this.controller.saveLoadout(index);
        this.controller.events.emit('toast', { message: `Saved what you wear as ${name}.`, tone: 'good' });
      } else if (kind === 'loadout-clear') {
        this.controller.clearLoadout(index);
      } else {
        const before = new Map(SLOTS.map((slot) => [slot, this.controller.sim.state.equipped[slot]?.uid]));
        const count = this.controller.equipLoadout(index);
        this.flashSlots = new Set(SLOTS.filter((slot) => this.controller.sim.state.equipped[slot]?.uid !== before.get(slot)));
        this.controller.events.emit('toast', { message: count ? `Now wearing ${name}.` : `You are already wearing ${name}.`, tone: count ? 'good' : 'info' });
      }
      this.invalidate();
      this.update();
      return;
    }
    if (kind === 'set-wear' && action.dataset.set) {
      const count = this.controller.equipSetPieces(action.dataset.set);
      this.controller.events.emit('toast', { message: count ? `Put on ${count} set piece${count === 1 ? '' : 's'}.` : 'No other pieces of that set in your pack.', tone: count ? 'good' : 'info' });
      this.invalidate();
      this.update();
      return;
    }
    if (kind === 'codex-claim') {
      const index = Number(action.dataset.index);
      const tier = CHEST_TIERS[BALANCE.gear.codexMilestones[index]?.tier ?? -1];
      if (this.controller.claimCodexMilestone(index) && tier) {
        this.controller.events.emit('toast', { message: `Codex reward: keys for a ${tier.name}!`, tone: 'good' });
      }
      this.codexKey = '';
      this.update();
      return;
    }
    if (kind === 'chest-gear') {
      this.showSection('gear');
      this.filter = 'all';
      this.invalidate();
      this.update();
      return;
    }
    if (kind === 'unequip' && action.dataset.slot) {
      this.controller.unequipSlot(action.dataset.slot as Slot);
      this.invalidate();
    } else if (kind === 'salvage-bulk') {
      const { count, dust } = this.controller.salvageUnlocked(Number(this.sellBelow.value));
      this.controller.events.emit('toast', {
        message: count > 0 ? `Salvaged ${count} item${count === 1 ? '' : 's'} for ${dust} Gear Dust.` : 'Nothing unlocked to salvage in that range.',
        tone: count > 0 ? 'good' : 'info',
      });
    } else if (kind === 'sell-bulk') {
      const count = this.controller.sellUnlocked(Number(this.sellBelow.value));
      this.controller.events.emit('toast', {
        message: count > 0 ? `Sold ${count} item${count === 1 ? '' : 's'}.` : 'Nothing unlocked to sell in that range.',
        tone: count > 0 ? 'good' : 'info',
      });
    } else if (action.dataset.uid) {
      const uid = Number(action.dataset.uid);
      const item = this.controller.sim.state.inventory.find((i) => i.uid === uid);
      if (kind === 'equip' && item) {
        this.controller.equipItem(uid);
        // Close the card and let the socket glow so the change is seen where it happened.
        this.selectedUid = null;
        this.flashSlots = new Set([item.slot]);
        this.controller.events.emit('toast', { message: `Equipped ${itemName(item)}.`, tone: 'good' });
      } else if (kind === 'sell') {
        if (this.controller.sellItem(uid) && this.selectedUid === uid) this.selectedUid = null;
      } else if (kind === 'salvage') {
        const dust = this.controller.salvageItem(uid);
        if (dust !== null) {
          if (this.selectedUid === uid) this.selectedUid = null;
          this.controller.events.emit('toast', { message: `Salvaged for ${dust} Gear Dust.`, tone: 'good' });
        }
      } else if (kind === 'upgrade') {
        if (this.controller.upgradeItem(uid)) {
          const up = this.controller.sim.state.inventory.find((i) => i.uid === uid) ?? SLOTS.map((slot) => this.controller.sim.state.equipped[slot]).find((i) => i?.uid === uid);
          this.upgradeFlash = uid;
          if (up && SLOTS.some((slot) => this.controller.sim.state.equipped[slot]?.uid === uid)) this.flashSlots = new Set([up.slot]);
        }
      } else if (kind === 'lock') this.controller.toggleLock(uid);
      this.invalidate();
    }
    this.update();
  }

  update(): void {
    const c = this.controller;
    const s = c.sim.state;
    const notation = c.settings.notation;
    const fmt = (v: Parameters<typeof formatNumber>[0]) => formatNumber(v, { notation });
    const room = c.sim.cfg.equipment.inventoryCap - s.inventory.length;
    let anyOpenable = false;
    for (let i = 0; i < CHEST_TIERS.length; i++) {
      const t = CHEST_TIERS[i];
      const have = s.keys[i] ?? 0;
      const openable = Math.min(Math.floor(have / t.keysRequired), room);
      const card = this.chests.querySelector<HTMLElement>(`[data-chest-card="${i}"]`)!;
      setText(card.querySelector<HTMLElement>(`[data-chest-keys="${i}"]`)!, `${have}/${t.keysRequired}`);
      setText(this.keyStrip.querySelector<HTMLElement>(`[data-key-chip="${i}"]`)!, String(have));
      const ready = Math.floor(have / t.keysRequired);
      const readyEl = card.querySelector<HTMLElement>(`[data-chest-ready="${i}"]`)!;
      setText(readyEl, ready > 0 && room <= 0 ? 'Pack full' : ready > 0 ? (ready > 1 ? `Ready ×${ready}` : 'Ready') : `${t.keysRequired - (have % t.keysRequired)} more`);
      card.querySelector<HTMLElement>(`[data-chest-meter="${i}"]`)!.style.width = `${Math.min(100, (have / t.keysRequired) * 100)}%`;
      card.classList.toggle('chest-card--ready', openable > 0);
      if (openable > 0) anyOpenable = true;
      const one = card.querySelector<HTMLButtonElement>(`[data-chest-open="${i}"]`)!;
      const all = card.querySelector<HTMLButtonElement>(`[data-chest-all="${i}"]`)!;
      one.disabled = openable < 1;
      all.disabled = openable < 2;
      setText(all, openable >= 2 ? `Open ${openable}` : 'Open all');
      const pity = c.sim.cfg.gear.pity[i];
      if (pity) {
        const left = Math.max(1, pity.after - (s.chestPity[i] ?? 0));
        setText(card.querySelector<HTMLElement>(`[data-chest-pity-text="${i}"]`)!, `${RARITIES[pity.rarity].label} or better guaranteed within ${left} chest${left === 1 ? '' : 's'}`);
        const meter = card.querySelector<HTMLElement>(`[data-chest-pity-meter="${i}"]`)!;
        meter.style.width = `${Math.min(100, ((s.chestPity[i] ?? 0) / pity.after) * 100)}%`;
        meter.style.setProperty('--rarity', RARITIES[pity.rarity].color);
      }
    }
    this.sectionTabs.get('chests')?.classList.toggle('equip-tab--ready', anyOpenable);
    this.renderChestHub(room);
    this.renderCodex();

    this.renderHero();
    const sortValue = this.sort.value as SortKey;
    const key = [
      s.inventory.map((i) => `${i.uid}${i.locked ? 'L' : ''}${i.plus ?? ''}${i.fresh ? 'N' : ''}`).join(','),
      SLOTS.map((slot) => `${s.equipped[slot]?.uid ?? '-'}${s.equipped[slot]?.locked ? 'L' : ''}${s.equipped[slot]?.plus ?? ''}`).join(','),
      s.gearDust,
      JSON.stringify(s.loadouts),
      `${s.autoSalvage.enabled}${s.autoSalvage.maxRarity}`,
      this.filter,
      sortValue,
      this.sellBelow.value,
      this.selectedUid ?? '-',
      [...this.flashSlots].join('+') || '-',
      notation,
    ].join('|');
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.renderFilters(s.inventory, s.equipped);
    this.renderTotals(s.equipped);
    const upgrades = bestUpgrades(s.inventory, s.equipped).length;
    this.bestBtn.hidden = upgrades === 0;
    this.bestBtn.replaceChildren(h('span', { class: 'equip-best-arrow', 'aria-hidden': 'true' }, ['▲']), upgrades === 1 ? 'Equip 1 upgrade' : `Equip ${upgrades} upgrades`);
    this.renderSlots(s.inventory, s.equipped);
    this.flashSlots.clear();
    this.renderSheet(s.inventory, s.equipped, fmt);
    this.renderSets(s.inventory, s.equipped);
    this.renderLoadouts(s.inventory, s.equipped);
    this.autoToggle.checked = s.autoSalvage.enabled;
    this.autoRarity.value = String(s.autoSalvage.maxRarity);
    this.renderInventory(s.inventory, s.equipped, sortValue);
  }

  /** The big "open everything" button, or what the next chest needs; plus a warning when the pack is nearly full. */
  private renderChestHub(room: number): void {
    const s = this.controller.sim.state;
    const cap = this.controller.sim.cfg.equipment.inventoryCap;
    let ready = 0;
    let next: { name: string; need: number } | null = null;
    for (let i = 0; i < CHEST_TIERS.length; i++) {
      const t = CHEST_TIERS[i];
      const have = s.keys[i] ?? 0;
      ready += Math.floor(have / t.keysRequired);
      const need = t.keysRequired - (have % t.keysRequired);
      if (Math.floor(have / t.keysRequired) === 0 && (!next || need < next.need)) next = { name: t.name, need };
    }
    const openable = Math.min(ready, Math.max(0, room));
    const key = `${openable}|${ready}|${room}|${next?.name}|${next?.need}`;
    if (this.chestHub.dataset.key === key) return;
    this.chestHub.dataset.key = key;
    const parts: (El | string)[] = [];
    if (openable > 0) {
      parts.push(
        h('button', { type: 'button', class: 'chest-everything', 'data-action': 'open-everything', 'data-testid': 'chest-open-everything' }, [
          `Open all ready chests`,
          h('span', { class: 'chest-everything-count' }, [String(openable)]),
        ]),
      );
    } else if (next && ready === 0) {
      parts.push(h('p', { class: 'chest-next' }, [h('b', {}, [`${next.need} more key${next.need === 1 ? '' : 's'}`]), ` to open a ${next.name}. Keep battling!`]));
    }
    if (room <= 10) {
      parts.push(
        h('div', { class: 'chest-pack-warn', 'data-testid': 'chest-pack-warn' }, [
          h('span', {}, [room <= 0 ? `Your pack is full (${cap}/${cap}). Sell gear to open chests.` : `Only ${room} pack slot${room === 1 ? '' : 's'} left.`]),
          h('button', { type: 'button', class: 'mini-btn', 'data-action': 'chest-gear' }, ['Manage gear']),
        ]),
      );
    }
    this.chestHub.replaceChildren(...parts);
    this.chestHub.hidden = parts.length === 0;
  }

  /** Portrait, title and name of the Guardian being played. */
  private renderHero(): void {
    const def = getCharacter(this.controller.character) ?? getCharacter(DEFAULT_CHARACTER)!;
    this.el.style.setProperty('--accent', `#${def.accent.toString(16).padStart(6, '0')}`);
    if (this.portraitKey === def.id) return;
    setText(this.dollCaption, def.name);
    setText(this.heroTitle, def.title);
    const ctx = this.portrait.getContext('2d');
    if (!ctx) return;
    this.portraitKey = drawGuardianPortrait(ctx, this.portrait.width, loadoutForGuardian(def)) ? def.id : '';
  }

  /** Gear power, slots filled and sets complete beside the portrait; every bonus the worn gear adds below it. */
  private renderTotals(equipped: Partial<Record<Slot, Item>>): void {
    const sum = new Map<StatKey, number>();
    let power = 0;
    let worn = 0;
    for (const slot of SLOTS) {
      const item = equipped[slot];
      if (!item) continue;
      worn++;
      power += itemScore(item) * (1 + item.rarity * 0.25);
      for (const [stat, value] of statMap(item)) sum.set(stat, (sum.get(stat) ?? 0) + value);
    }
    const combatSets = SETS.filter((set) => !set.vault);
    const setsDone = combatSets.filter((set) => set.slots.every((slot) => equipped[slot]?.setId === set.id)).length;
    this.heroStats.replaceChildren(
      h('span', { class: 'equip-power' }, [h('small', {}, ['Gear power']), h('b', { 'data-testid': 'equip-power' }, [formatNumber(Math.round(power * 100))])]),
      h('span', { class: 'equip-hero-fact' }, [h('b', {}, [`${worn}/5`]), ' worn']),
      h('span', { class: 'equip-hero-fact' }, [h('b', {}, [`${setsDone}/${combatSets.length}`]), ' sets']),
      h('span', { class: 'equip-dust', title: 'Gear Dust: salvage gear to get it, spend it on upgrades', 'data-testid': 'gear-dust' }, [
        h('i', { class: 'dust-gem', 'aria-hidden': 'true' }),
        h('b', {}, [formatNumber(this.controller.sim.state.gearDust)]),
        ' Dust',
      ]),
    );
    if (sum.size === 0) {
      this.totals.replaceChildren(h('p', { class: 'equip-totals-empty' }, ['No gear worn yet. Open chests for gear, then tap an item to equip it.']));
      return;
    }
    this.totals.replaceChildren(
      h(
        'div',
        { class: 'equip-totals-grid' },
        [...sum.entries()].map(([stat, value]) =>
          h('span', { class: 'equip-total' }, [statGem(stat), h('span', { class: 'equip-total-label' }, [STAT_INFO[stat].label]), h('b', {}, [formatBonus(stat, value)])]),
        ),
      ),
    );
  }

  private renderFilters(inventory: Item[], equipped: Partial<Record<Slot, Item>>): void {
    const worn = SLOTS.map((slot) => equipped[slot]).filter((item): item is Item => !!item);
    const all = [...worn, ...inventory];
    const count = (f: PackFilter): number =>
      f === 'all' ? all.length : f === 'worn' ? worn.length : f === 'new' ? all.filter((i) => i.fresh).length : all.filter((i) => i.slot === f).length;
    const fresh = count('new');
    if (this.filter === 'new' && fresh === 0) this.filter = 'all';
    this.filters.replaceChildren(
      ...FILTERS.filter((f) => f.id !== 'new' || fresh > 0).map((f) =>
        h('button', { type: 'button', role: 'radio', class: 'equip-filter', 'aria-checked': String(f.id === this.filter), 'data-filter': f.id, 'data-testid': `equip-filter-${f.id}` }, [
          f.icon ? icon(f.icon, 'icon icon--xs') : '',
          f.label,
          h('span', { class: 'equip-filter-count' }, [String(count(f.id))]),
        ]),
      ),
      fresh > 0 ? h('button', { type: 'button', class: 'equip-filter equip-filter--clear', 'data-action': 'mark-seen', 'data-testid': 'mark-seen' }, ['Clear new']) : '',
    );
  }

  /** The five sockets in a row: the worn item's art in its rarity frame, or an empty socket with its slot symbol. */
  private renderSlots(inventory: Item[], equipped: Partial<Record<Slot, Item>>): void {
    this.slots.replaceChildren(
      ...SLOT_ORDER.map((slot) => {
        const item = equipped[slot];
        const rarity = item ? RARITIES[item.rarity] : null;
        const selected = this.filter === slot;
        const upgrade = inventory.some((i) => i.slot === slot && isUpgrade(i, item));
        const body = item
          ? gearThumb(item.baseId, slot, { className: 'gear-thumb gear-thumb--slot', rarityColor: rarity?.color, rarity: item.rarity, eager: true })
          : h('span', { class: 'equip-slot-empty', 'aria-hidden': 'true' }, [icon(SLOT_INFO[slot].icon as IconName, 'icon equip-slot-icon')]);
        const cls = ['equip-slot', selected ? 'equip-slot--selected' : '', item ? '' : 'equip-slot--empty', this.flashSlots.has(slot) ? 'equip-slot--flash' : '']
          .filter(Boolean)
          .join(' ');
        return h(
          'button',
          {
            type: 'button',
            class: cls,
            role: 'tab',
            'aria-selected': String(selected),
            'aria-label': `${SLOT_INFO[slot].label}: ${item ? itemName(item) : 'empty'}${upgrade ? ', upgrade available' : ''}`,
            'data-equip-slot': slot,
            'data-testid': `equip-pin-${slot}`,
            style: `--rarity: ${rarity?.color ?? '#6b5a88'}`,
          },
          [
            h('span', { class: 'equip-slot-socket' }, [body]),
            upgrade ? h('span', { class: 'equip-slot-up', title: 'Upgrade in your pack', 'data-testid': `equip-pin-up-${slot}` }, ['▲']) : '',
            h('span', { class: 'equip-slot-label' }, [SHORT_SLOT[slot]]),
            h('span', { class: 'equip-slot-rarity' }, [rarity?.label ?? 'Empty']),
          ],
        );
      }),
    );
  }

  /** The item card: art, name, every stat with how it compares with what is worn, and the actions. */
  private renderSheet(inventory: Item[], equipped: Partial<Record<Slot, Item>>, fmt: (v: Parameters<typeof formatNumber>[0]) => string): void {
    const wornItem = SLOTS.map((slot) => equipped[slot]).find((i) => i?.uid === this.selectedUid);
    const item = wornItem ?? inventory.find((i) => i.uid === this.selectedUid);
    if (!item) {
      this.selectedUid = null;
      this.sheetLayer.hidden = true;
      this.sheet.replaceChildren();
      return;
    }
    const opening = this.sheetLayer.hidden;
    this.sheetLayer.hidden = false;
    const rarity = RARITIES[item.rarity];
    const base = getItemBase(item.baseId);
    const look = getGearLook(item.baseId);
    const current = equipped[item.slot];
    const isWorn = current?.uid === item.uid;
    const mine = statMap(item);
    const theirs = isWorn ? new Map<StatKey, number>() : statMap(current);
    const fx = rarityFx(item.rarity);

    const statRows = [...mine.entries()].map(([stat, value], index) => {
      let delta: El | string = '';
      if (!isWorn && current) {
        const diff = value - (theirs.get(stat) ?? 0);
        const tone = Math.abs(diff) < 1e-9 ? 'same' : diff > 0 ? 'up' : 'down';
        delta = h('span', { class: `stat-delta stat-delta--${tone}` }, [tone === 'same' ? '=' : `${tone === 'up' ? '▲' : '▼'} ${signed(stat, diff)}`]);
      }
      return h('li', { class: `item-stat${index === 0 ? ' item-stat--main' : ''}` }, [
        statGem(stat),
        h('span', { class: 'item-stat-label' }, [STAT_INFO[stat].label]),
        h('b', { class: 'item-stat-value' }, [formatBonus(stat, value)]),
        delta,
      ]);
    });
    const lost = isWorn ? [] : [...theirs.entries()].filter(([stat]) => !mine.has(stat));
    for (const [stat, value] of lost) {
      statRows.push(
        h('li', { class: 'item-stat item-stat--lost' }, [
          statGem(stat),
          h('span', { class: 'item-stat-label' }, [STAT_INFO[stat].label]),
          h('b', { class: 'item-stat-value' }, ['—']),
          h('span', { class: 'stat-delta stat-delta--down' }, [`▼ ${signed(stat, -value)}`]),
        ]),
      );
    }
    const verdict = isWorn
      ? h('p', { class: 'item-verdict item-verdict--worn' }, [`Worn as your ${SLOT_INFO[item.slot].label.toLowerCase()}`])
      : !current
        ? h('p', { class: 'item-verdict item-verdict--up' }, [`Fills your empty ${SLOT_INFO[item.slot].label.toLowerCase()} slot`])
        : h('p', { class: `item-verdict ${isUpgrade(item, current) ? 'item-verdict--up' : 'item-verdict--down'}` }, [
            isUpgrade(item, current) ? `Better than your ${itemName(current)}` : `Weaker than your ${itemName(current)}`,
          ]);

    this.sheet.className = `item-sheet item--${fx.className}${opening ? ' item-sheet--opening' : ''}${this.upgradeFlash === item.uid ? ' item-sheet--upgraded' : ''}`;
    this.upgradeFlash = null;
    this.sheet.setAttribute('style', `--rarity: ${rarity.color}; --fx-glow: ${fx.glow}`);
    this.sheet.dataset.testid = 'equip-detail';
    this.sheet.replaceChildren(
      h('div', { class: 'item-sheet-grip', 'aria-hidden': 'true' }),
      h('div', { class: 'item-sheet-hero', 'data-testid': isWorn ? 'equip-detail-worn' : 'equip-detail-item' }, [
        h('div', { class: 'item-sheet-art' }, [
          h('span', { class: 'item-sheet-rays', 'aria-hidden': 'true' }),
          gearThumb(item.baseId, item.slot, { className: 'gear-thumb gear-thumb--detail', rarityColor: rarity.color, rarity: item.rarity, eager: true }),
        ]),
        h('div', { class: 'item-sheet-title' }, [
          h('span', { class: 'item-sheet-rarity' }, [rarity.label, ' ', h('span', { class: 'item-sheet-slot' }, [`· ${SLOT_INFO[item.slot].label}`])]),
          h('p', { class: 'item-sheet-name' }, [itemName(item), item.plus ? h('span', { class: 'item-sheet-plus' }, [` +${item.plus}`]) : '']),
          verdict,
        ]),
        h('button', { type: 'button', class: 'item-sheet-x', 'data-action': 'close-sheet', 'aria-label': 'Close' }, [icon('close', 'icon icon--xs')]),
      ]),
      h('ul', { class: 'item-stats' }, statRows),
      this.upgradeBlock(item),
      look?.motif || base?.lore ? h('p', { class: 'item-sheet-lore' }, [look?.motif ?? base?.lore ?? '']) : '',
      h('div', { class: 'item-sheet-actions' }, [
        isWorn
          ? h('button', { type: 'button', class: 'sheet-btn sheet-btn--dark', 'data-action': 'unequip', 'data-slot': item.slot, 'data-testid': `unequip-item-${item.uid}` }, ['Unequip'])
          : h('button', { type: 'button', class: 'sheet-btn sheet-btn--gold', 'data-action': 'equip', 'data-uid': String(item.uid), 'data-testid': `equip-${item.uid}` }, [
              current ? 'Equip (swap)' : 'Equip',
            ]),
        isWorn
          ? ''
          : h(
              'button',
              { type: 'button', class: 'sheet-btn sheet-btn--dark', 'data-action': 'salvage', 'data-uid': String(item.uid), 'data-testid': `salvage-${item.uid}`, title: 'Salvage for Gear Dust', ...(item.locked ? { disabled: '' } : {}) },
              [h('i', { class: 'dust-gem', 'aria-hidden': 'true' }), item.locked ? 'Locked' : String(salvageDust(item))],
            ),
        isWorn
          ? ''
          : h(
              'button',
              { type: 'button', class: 'sheet-btn sheet-btn--dark', 'data-action': 'sell', 'data-uid': String(item.uid), 'data-testid': `sell-${item.uid}`, title: 'Sell for gold', ...(item.locked ? { disabled: '' } : {}) },
              [icon('gold', 'icon icon--xs'), item.locked ? 'Locked' : fmt(sellValue(item))],
            ),
        isWorn
          ? ''
          : h('button', { type: 'button', class: `sheet-btn sheet-btn--icon${item.locked ? ' sheet-btn--on' : ''}`, 'data-action': 'lock', 'data-uid': String(item.uid), 'aria-pressed': String(item.locked), 'aria-label': item.locked ? 'Unlock' : 'Lock' }, [
              icon('lock', 'icon icon--xs'),
            ]),
      ]),
    );
  }

  /** The collection as a grid of tiles: art in a rarity frame, its main stat, and marks for worn, locked and upgrades. */
  private renderInventory(inventory: Item[], equipped: Partial<Record<Slot, Item>>, sortValue: SortKey): void {
    const cap = this.controller.sim.cfg.equipment.inventoryCap;
    const wornItems = SLOTS.map((slot) => equipped[slot]).filter((item): item is Item => !!item);
    const collection = [...wornItems, ...inventory];
    const wornUids = new Set(wornItems.map((item) => item.uid));

    let rows = collection.filter((item) => {
      if (this.filter === 'all') return true;
      if (this.filter === 'worn') return wornUids.has(item.uid);
      if (this.filter === 'new') return !!item.fresh;
      return item.slot === this.filter;
    });
    rows = rows.filter((item, index, list) => list.findIndex((other) => other.uid === item.uid) === index);
    rows.sort((a, b) => {
      const aWorn = wornUids.has(a.uid) ? 1 : 0;
      const bWorn = wornUids.has(b.uid) ? 1 : 0;
      if (aWorn !== bWorn) return bWorn - aWorn;
      if (sortValue === 'rarity') return b.rarity - a.rarity || itemScore(b) - itemScore(a);
      if (sortValue === 'power') return itemScore(b) - itemScore(a);
      return b.uid - a.uid;
    });

    this.inventoryHead.replaceChildren(
      h('span', {}, [`${collection.length} owned`]),
      h('span', { class: 'inventory-pack' }, [
        `${inventory.length} of ${cap} pack slots`,
        h('i', { class: 'inventory-meter' }, [h('i', { style: `width: ${Math.min(100, (inventory.length / cap) * 100)}%` })]),
      ]),
    );

    if (rows.length === 0) {
      this.inventory.replaceChildren(
        h('div', { class: 'equip-empty' }, [
          icon('key', 'icon equip-empty-icon'),
          h('p', {}, [
            collection.length === 0
              ? 'Nothing owned yet. Monsters drop keys. Open chests to find gear that makes your Guardian stronger.'
              : this.filter !== 'all' && this.filter !== 'worn' && this.filter !== 'new'
                ? `No ${SLOT_INFO[this.filter].label.toLowerCase()} found yet. Open chests to find one.`
                : 'No items match this filter.',
          ]),
          collection.length === 0 ? h('button', { type: 'button', class: 'sheet-btn sheet-btn--gold', 'data-equip-tab': 'chests' }, ['Go to Chests']) : '',
        ]),
      );
      return;
    }

    this.inventory.replaceChildren(
      ...rows.slice(0, 200).map((item) => {
        const rarity = RARITIES[item.rarity];
        const fx = rarityFx(item.rarity);
        const isWorn = wornUids.has(item.uid);
        const better = !isWorn && isUpgrade(item, equipped[item.slot]);
        const selected = item.uid === this.selectedUid;
        return h(
          'button',
          {
            type: 'button',
            class: `item-tile item--${fx.className}${isWorn ? ' item-tile--worn' : ''}${selected ? ' item-tile--selected' : ''}${item.rarity >= 3 ? ' item-tile--shine' : ''}`,
            style: `--rarity: ${rarity.color}; --fx-glow: ${fx.glow}`,
            'data-item-pick': String(item.uid),
            'data-testid': `item-${item.uid}`,
            'aria-pressed': String(selected),
            'aria-label': `${itemName(item)}, ${rarity.label} ${SLOT_INFO[item.slot].label}${isWorn ? ', worn' : ''}${better ? ', upgrade' : ''}`,
          },
          [
            h('span', { class: 'item-tile-art' }, [
              gearThumb(item.baseId, item.slot, { className: 'gear-thumb gear-thumb--tile', rarityColor: rarity.color, rarity: item.rarity, eager: true }),
            ]),
            h('span', { class: 'item-tile-stat' }, [formatBonus(item.primary.stat, item.primary.value)]),
            h('span', { class: 'item-tile-pips', 'aria-hidden': 'true' }, item.secondaries.map(() => h('i'))),
            isWorn ? h('span', { class: 'item-tile-badge item-tile-badge--worn' }, ['Worn']) : '',
            item.fresh && !isWorn ? h('span', { class: 'item-tile-badge item-tile-badge--new', 'data-testid': `item-new-${item.uid}` }, ['New']) : '',
            item.plus ? h('span', { class: 'item-tile-plus' }, [`+${item.plus}`]) : '',
            better ? h('span', { class: 'item-tile-badge item-tile-badge--up', title: 'Better than what is worn' }, ['▲']) : '',
            item.locked ? h('span', { class: 'item-tile-lock', 'aria-hidden': 'true' }, [icon('lock', 'icon icon--xs')]) : '',
          ],
        );
      }),
    );
    if (rows.length > 200) {
      this.inventory.append(h('p', { class: 'empty-note' }, [`Showing the first 200 of ${rows.length} items. Sell or filter to see the rest.`]));
    }
  }

  /** Upgrade row in the item card: next level, what it adds, and the Dust it costs. */
  private upgradeBlock(item: Item): El {
    const cfg = this.controller.sim.cfg.gear;
    const plus = item.plus ?? 0;
    const cost = upgradeCost(item, this.controller.sim.cfg);
    const dust = this.controller.sim.state.gearDust;
    const pips = h('span', { class: 'upgrade-pips', 'aria-hidden': 'true' }, Array.from({ length: cfg.upgradeMax }, (_, i) => h('i', { class: i < plus ? 'on' : '' })));
    if (cost === null) {
      return h('div', { class: 'item-upgrade item-upgrade--max' }, [
        h('div', { class: 'item-upgrade-head' }, [h('b', {}, [plus >= cfg.upgradeMax ? `Fully upgraded +${plus}` : 'Cannot be upgraded']), pips]),
      ]);
    }
    const original = item.primary.value / (1 + cfg.upgradeStep * plus);
    const gain = original * cfg.upgradeStep;
    const afford = dust >= cost;
    return h('div', { class: 'item-upgrade' }, [
      h('div', { class: 'item-upgrade-head' }, [h('b', {}, [`Upgrade to +${plus + 1}`]), pips]),
      h('div', { class: 'item-upgrade-row' }, [
        h('span', { class: 'item-upgrade-gain' }, [`All stats up · ${formatBonus(item.primary.stat, gain)} ${STAT_INFO[item.primary.stat].label}`]),
        h(
          'button',
          { type: 'button', class: `upgrade-btn${afford ? '' : ' upgrade-btn--short'}`, 'data-action': 'upgrade', 'data-uid': String(item.uid), 'data-testid': `upgrade-${item.uid}`, ...(afford ? {} : { disabled: '' }) },
          [h('i', { class: 'dust-gem', 'aria-hidden': 'true' }), `${cost}`],
        ),
      ]),
      afford ? '' : h('p', { class: 'item-upgrade-hint' }, [`You have ${dust} Dust. Salvage spare gear to get more.`]),
    ]);
  }

  /** Three saved gear sets: what each holds, and Wear / Save. */
  private renderLoadouts(inventory: Item[], equipped: Partial<Record<Slot, Item>>): void {
    const s = this.controller.sim.state;
    const owned = new Map<number, Item>();
    for (const item of [...inventory, ...SLOTS.map((slot) => equipped[slot]).filter((i): i is Item => !!i)]) owned.set(item.uid, item);
    this.loadoutsEl.replaceChildren(
      ...s.loadouts.map((loadout, index) => {
        if (!loadout) {
          return h('div', { class: 'loadout loadout--empty' }, [
            h('span', { class: 'loadout-name' }, [`Loadout ${index + 1}`]),
            h('span', { class: 'loadout-note' }, ['Empty']),
            h('button', { type: 'button', class: 'loadout-btn', 'data-action': 'loadout-save', 'data-index': String(index), 'data-testid': `loadout-save-${index}` }, ['Save current']),
          ]);
        }
        const pieces = SLOT_ORDER.map((slot) => {
          const uid = loadout.uids[slot];
          const item = uid ? owned.get(uid) : undefined;
          return h('i', { class: `loadout-pip${item ? '' : uid ? ' loadout-pip--gone' : ' loadout-pip--none'}`, style: item ? `--rarity: ${RARITIES[item.rarity].color}` : '' });
        });
        const wearing = SLOT_ORDER.every((slot) => (loadout.uids[slot] ?? undefined) === (equipped[slot]?.uid ?? undefined));
        return h('div', { class: `loadout${wearing ? ' loadout--on' : ''}` }, [
          h('span', { class: 'loadout-name' }, [loadout.name]),
          h('span', { class: 'loadout-pips', 'aria-hidden': 'true' }, pieces),
          h('div', { class: 'loadout-actions' }, [
            h(
              'button',
              { type: 'button', class: 'loadout-btn loadout-btn--wear', 'data-action': 'loadout-wear', 'data-index': String(index), 'data-testid': `loadout-wear-${index}`, ...(wearing ? { disabled: '' } : {}) },
              [wearing ? 'Wearing' : 'Wear'],
            ),
            h('button', { type: 'button', class: 'loadout-btn', 'data-action': 'loadout-save', 'data-index': String(index), 'data-testid': `loadout-save-${index}`, title: 'Save what you wear now here' }, ['Save']),
          ]),
        ]);
      }),
    );
  }

  /** The Codex: every item in the game at every rarity, with milestone rewards. */
  private renderCodex(): void {
    const s = this.controller.sim.state;
    const bases = codexBases();
    const { found, total } = codexProgress(s.codex);
    const itemsKnown = bases.filter((b) => s.codex[b.id]).length;
    const key = `${JSON.stringify(s.codex)}|${s.codexClaimed.join(',')}`;
    if (key === this.codexKey) return;
    this.codexKey = key;
    const reached = new Set(codexMilestonesReached(found, total));
    const claimable = BALANCE.gear.codexMilestones.filter((_, i) => reached.has(i) && !s.codexClaimed.includes(i)).length;
    this.sectionTabs.get('codex')?.classList.toggle('equip-tab--ready', claimable > 0);
    this.codexEl.replaceChildren(
      h('div', { class: 'codex-head' }, [
        h('div', { class: 'codex-progress' }, [
          h('b', { 'data-testid': 'codex-count' }, [`${found} / ${total}`]),
          ` entries · ${itemsKnown} of ${bases.length} items seen`,
          h('i', { class: 'codex-meter' }, [h('i', { style: `width: ${(found / total) * 100}%` })]),
        ]),
        h(
          'div',
          { class: 'codex-milestones' },
          BALANCE.gear.codexMilestones.map((m, i) => {
            const tier = CHEST_TIERS[m.tier];
            const claimed = s.codexClaimed.includes(i);
            const ready = reached.has(i) && !claimed;
            return h('div', { class: `codex-milestone${claimed ? ' codex-milestone--done' : ''}${ready ? ' codex-milestone--ready' : ''}`, style: `--chest: ${tier?.color ?? '#fff'}` }, [
              chestArt(tier?.id ?? 'wooden', 'chest-art chest-art--mini'),
              h('span', { class: 'codex-milestone-share' }, [`${Math.round(m.share * 100)}%`]),
              ready
                ? h('button', { type: 'button', class: 'loadout-btn loadout-btn--wear', 'data-action': 'codex-claim', 'data-index': String(i), 'data-testid': `codex-claim-${i}` }, ['Claim'])
                : h('span', { class: 'codex-milestone-note' }, [claimed ? 'Claimed' : tier?.name.replace(' Chest', '') ?? '']),
            ]);
          }),
        ),
        h('p', { class: 'codex-hint' }, [
          'Find every item in every rarity, from Common to Divine. Each new one counts, even after selling it or a Rebirth. Milestones pay a free chest.',
        ]),
      ]),
      ...SLOT_ORDER.map((slot) =>
        h('div', { class: 'codex-group' }, [
          h('h3', { class: 'sub-head' }, [SLOT_INFO[slot].label]),
          h(
            'div',
            { class: 'codex-grid' },
            bases
              .filter((b) => b.slot === slot)
              .map((b) => {
                const mask = s.codex[b.id] ?? 0;
                const best = codexBest(mask);
                const known = best >= 0;
                const rarity = known ? RARITIES[best] : null;
                const pips = b.reward
                  ? []
                  : CODEX_RARITIES.map((r) => h('i', { class: mask & (1 << r) ? 'on' : '', style: `--rarity: ${RARITIES[r].color}`, title: RARITIES[r].label }));
                return h('div', { class: `codex-entry${known ? '' : ' codex-entry--unknown'}`, style: rarity ? `--rarity: ${rarity.color}` : '', 'data-testid': `codex-${b.id}` }, [
                  gearThumb(b.id, b.slot, { className: 'gear-thumb gear-thumb--codex', rarityColor: rarity?.color, rarity: best >= 0 ? best : 0, eager: true }),
                  h('span', { class: 'codex-name' }, [known ? b.name : '???']),
                  b.reward
                    ? h('span', { class: 'codex-rarity' }, [known ? 'Special reward' : 'Special reward'])
                    : h('span', { class: 'codex-pips', 'aria-label': `${codexFoundFor(b, mask)} of ${CODEX_RARITIES.length} rarities` }, pips),
                ]);
              }),
          ),
        ]),
      ),
    );
  }

  /** Set tracker: each set's pieces as worn, owned or missing, the bonus, and a button to wear the owned pieces. */
  private renderSets(inventory: Item[], equipped: Partial<Record<Slot, Item>>): void {
    const combatSets = SETS.filter((set) => !set.vault);
    const complete = combatSets.filter((set) => set.slots.every((slot) => equipped[slot]?.setId === set.id)).length;
    setText(this.setsSummary, `Set tracker · ${complete} of ${combatSets.length} complete`);
    this.sets.replaceChildren(
      ...combatSets.map((set) => {
        const worn = set.slots.filter((slot) => equipped[slot]?.setId === set.id).length;
        const done = worn === set.slots.length;
        let canWear = 0;
        const pieces = set.slots.map((slot) => {
          const isWorn = equipped[slot]?.setId === set.id;
          const owned = inventory.some((item) => item.slot === slot && item.setId === set.id);
          if (!isWorn && owned) canWear++;
          const state = isWorn ? 'worn' : owned ? 'owned' : 'missing';
          const base = setPieceName(set.id, slot);
          return h('span', { class: `set-piece set-piece--${state}`, title: `${base ?? SLOT_INFO[slot].label}: ${state === 'worn' ? 'worn' : state === 'owned' ? 'in your pack' : 'not found yet'}` }, [
            icon(SLOT_INFO[slot].icon as IconName, 'icon set-piece-icon'),
            h('span', {}, [state === 'worn' ? 'Worn' : state === 'owned' ? 'Owned' : 'Missing']),
          ]);
        });
        return h('li', { class: done ? 'set set--complete' : 'set' }, [
          h('div', { class: 'set-head' }, [
            h('span', { class: 'set-name' }, [set.name]),
            h('span', { class: 'set-count' }, [done ? 'Active' : `${worn}/${set.slots.length}`]),
          ]),
          h('div', { class: 'set-pieces' }, pieces),
          h('p', { class: 'set-bonus' }, [h('span', { class: 'set-bonus-label' }, [done ? 'Bonus active: ' : 'Full set: ']), set.bonuses.map((bonus) => describeStat(bonus)).join(' · ')]),
          canWear > 0
            ? h('button', { type: 'button', class: 'loadout-btn loadout-btn--wear set-wear', 'data-action': 'set-wear', 'data-set': set.id, 'data-testid': `set-wear-${set.id}` }, [
                `Wear ${canWear} owned piece${canWear === 1 ? '' : 's'}`,
              ])
            : '',
        ]);
      }),
    );
  }
}
