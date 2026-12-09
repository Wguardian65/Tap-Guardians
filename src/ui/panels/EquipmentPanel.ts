import { CHEST_TIERS } from '../../content/chests';
import { RARITIES, SETS, SLOT_INFO, SLOTS, getItemBase, type Slot } from '../../content/equipment';
import { getGearLook } from '../../content/gearLooks';
import { DEFAULT_CHARACTER, getCharacter } from '../../content/characters';
import { rarityFx } from '../../content/rarityFx';
import { formatBonus, STAT_INFO, type StatKey } from '../../content/stats';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { drawGuardianPortrait, loadoutForGuardian } from '../../rendering/art/guardianArt';
import { ensureGearHdImages } from '../../rendering/art/gearHd';
import { gearThumb } from '../gearThumb';
import { itemName, itemScore, sellValue } from '../../systems/equipment';
import type { Item, ItemStat } from '../../simulation/state';
import { h, icon, setText, type El } from '../dom';

type SortKey = 'newest' | 'rarity' | 'power';
type Section = 'gear' | 'chests';
type PackFilter = 'all' | Slot | 'worn';

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'gear', label: 'Gear' },
  { id: 'chests', label: 'Chests' },
];

const SORTS: Record<SortKey, string> = { newest: 'Newest', rarity: 'Rarity', power: 'Power' };

const SLOT_ORDER: Slot[] = ['weapon', 'helmet', 'armor', 'aura', 'attackEffect'];
const SHORT_SLOT: Record<Slot, string> = { weapon: 'Weapon', helmet: 'Helmet', armor: 'Armor', aura: 'Aura', attackEffect: 'Effect' };
const FILTERS: { id: PackFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  ...SLOT_ORDER.map((slot) => ({ id: slot as PackFilter, label: SHORT_SLOT[slot] })),
  { id: 'worn', label: 'Worn' },
];

function signed(stat: ItemStat['stat'], value: number): string {
  if (value === 0) return formatBonus(stat, 0);
  return value > 0 ? formatBonus(stat, value) : `-${formatBonus(stat, -value).slice(1)}`;
}

function describeStat(stat: ItemStat): string {
  return `${formatBonus(stat.stat, stat.value)} ${STAT_INFO[stat.stat].label}`;
}

/** True when `item` would raise the main stat of whatever is worn in its slot (or the slot is empty). */
function isUpgrade(item: Item, worn: Item | undefined): boolean {
  if (!worn) return true;
  if (worn.uid === item.uid) return false;
  return item.primary.stat === worn.primary.stat ? item.primary.value > worn.primary.value : itemScore(item) > itemScore(worn);
}

/**
 * Equipment screen. The top card shows the Guardian being played and everything the worn gear adds up to; below it
 * the five gear slots sit in one row (tap one to see what is worn there and filter the collection to that slot); the
 * collection is a grid of item tiles, and tapping a tile opens its details with Equip, Sell and Lock. Gear is numbers
 * only: it never changes how the Guardian looks. Chests are the second section.
 */
export class EquipmentPanel {
  readonly el: El;
  private portrait: HTMLCanvasElement;
  private dollCaption: El;
  private totals: El;
  private slots: El;
  private sheet: El;
  private sets: El;
  private filters: El;
  private sort: HTMLSelectElement;
  private sellBelow: HTMLSelectElement;
  private inventoryHead: El;
  private inventory: El;
  private chests: El;
  private lastKey = '';
  private portraitKey = '';
  private filter: PackFilter = 'all';
  /** The item whose details are open: a worn item or one in the pack. */
  private selectedUid: number | null = null;
  private sectionTabs = new Map<Section, HTMLButtonElement>();
  private sectionBodies = new Map<Section, El>();
  private setsFold: El;
  private setsSummary: El;
  private controller: GameController;
  private readonly openGuardians: () => void;

  constructor(controller: GameController, openGuardians: () => void) {
    this.controller = controller;
    this.openGuardians = openGuardians;
    this.portrait = h('canvas', { class: 'equip-portrait', width: '160', height: '160', 'aria-hidden': 'true', 'data-testid': 'equip-doll' }) as HTMLCanvasElement;
    void ensureGearHdImages().then(() => {
      this.lastKey = '';
      this.update();
    });
    this.dollCaption = h('p', { class: 'equip-hero-name', 'data-testid': 'equip-doll-caption' });
    this.totals = h('div', { class: 'equip-totals', 'data-testid': 'equip-totals' });
    const change = h('button', { type: 'button', class: 'mini-btn mini-btn--primary equip-change-guardian', 'data-action': 'guardians', 'data-testid': 'equip-change-guardian' }, ['Change Guardian']);
    const heroCard = h('div', { class: 'equip-hero' }, [
      h('div', { class: 'equip-hero-portrait' }, [this.portrait]),
      h('div', { class: 'equip-hero-main' }, [this.dollCaption, h('p', { class: 'equip-hero-hint' }, ['Gear adds power. It never changes the look.']), change]),
    ]);
    this.slots = h('div', { class: 'equip-slots', 'data-testid': 'equip-pins', role: 'tablist', 'aria-label': 'Equipment slots' });
    this.sheet = h('div', { class: 'equip-sheet', 'data-testid': 'equip-detail' });
    this.sets = h('ul', { class: 'set-list' });
    this.filters = h(
      'div',
      { class: 'equip-filters', role: 'radiogroup', 'aria-label': 'Show', 'data-testid': 'equip-filter' },
      FILTERS.map((f) => h('button', { type: 'button', role: 'radio', class: 'equip-filter', 'data-filter': f.id, 'data-testid': `equip-filter-${f.id}` }, [f.label])),
    );
    this.sort = h('select', { 'aria-label': 'Sort items', 'data-testid': 'equip-sort' }, (Object.keys(SORTS) as SortKey[]).map((k) => h('option', { value: k }, [SORTS[k]])));
    this.sellBelow = h('select', { 'aria-label': 'Sell rarities up to', 'data-testid': 'sell-below' }, RARITIES.slice(0, 3).map((r, i) => h('option', { value: String(i) }, [`Up to ${r.label}`])));
    this.sellBelow.value = '1';
    this.inventoryHead = h('p', { class: 'inventory-head', 'data-testid': 'inventory-count' });
    this.inventory = h('div', { class: 'item-grid', 'data-testid': 'inventory' });
    this.chests = h('div', { class: 'chest-grid', 'data-testid': 'chests' });
    for (let i = 0; i < CHEST_TIERS.length; i++) {
      const t = CHEST_TIERS[i];
      this.chests.append(
        h('div', { class: 'chest-card', 'data-chest-card': String(i), 'data-testid': `chest-${t.id}`, style: `--chest: ${t.color}` }, [
          h('div', { class: 'chest-head' }, [
            h('span', { class: 'chest-icon', 'aria-hidden': 'true' }),
            h('div', { class: 'chest-title' }, [h('span', { class: 'chest-name' }, [t.name]), h('span', { class: 'chest-blurb' }, [t.blurb])]),
          ]),
          h('div', { class: 'chest-keys' }, [
            h('span', { class: 'chest-key-count', 'data-chest-keys': String(i), 'data-testid': `chest-keys-${t.id}` }),
            h('div', { class: 'chest-meter' }, [h('i', { 'data-chest-meter': String(i) })]),
          ]),
          h('div', { class: 'chest-odds', 'data-chest-odds': String(i) }),
          h('div', { class: 'chest-actions' }, [
            h('button', { type: 'button', class: 'mini-btn mini-btn--primary', 'data-chest-open': String(i), 'data-testid': `chest-open-${t.id}` }, ['Open']),
            h('button', { type: 'button', class: 'mini-btn', 'data-chest-all': String(i), 'data-testid': `chest-open-all-${t.id}` }, ['Open all']),
          ]),
        ]),
      );
    }
    for (let i = 0; i < CHEST_TIERS.length; i++) {
      const t = CHEST_TIERS[i];
      const odds = t.rarityWeights.reduce((a, b) => a + b, 0);
      const best = t.rarityWeights.map((w, r) => ({ w, r })).filter((x) => x.w > 0).pop();
      const top = best ? `${RARITIES[best.r].label} ${((best.w / odds) * 100).toFixed(best.w / odds < 0.01 ? 1 : 0)}%` : '';
      this.chests.querySelector(`[data-chest-odds="${i}"]`)!.textContent = `Rarest: ${top}`;
    }

    this.setsSummary = h('summary', { class: 'sets-summary' });
    this.setsFold = h('details', { class: 'sets-fold', 'data-testid': 'sets-fold' }, [this.setsSummary, this.sets]);

    const gear = h('section', { class: 'equip-section', 'data-equip-section': 'gear' }, [
      heroCard,
      this.totals,
      h('h3', { class: 'sub-head' }, ['Worn gear']),
      this.slots,
      this.sheet,
      this.setsFold,
      h('h3', { class: 'sub-head' }, ['Your collection']),
      this.filters,
      h('div', { class: 'inventory-tools' }, [
        this.sort,
        h('div', { class: 'sell-tool' }, [this.sellBelow, h('button', { type: 'button', class: 'text-btn', 'data-action': 'sell-bulk', 'data-testid': 'sell-bulk' }, ['Sell unlocked'])]),
      ]),
      this.inventoryHead,
      this.inventory,
    ]);
    const chests = h('section', { class: 'equip-section', 'data-equip-section': 'chests' }, [
      h('p', { class: 'panel-intro' }, ['Monsters drop keys, and bosses drop better ones. Spend keys to open a chest of that tier. Higher chests cost more keys and roll better gear.']),
      this.chests,
    ]);
    this.sectionBodies.set('gear', gear);
    this.sectionBodies.set('chests', chests);

    const tabs = h('div', { class: 'equip-tabs', role: 'tablist', 'aria-label': 'Equipment sections' });
    for (const def of SECTIONS) {
      const tab = h('button', { class: 'equip-tab', type: 'button', role: 'tab', 'data-equip-tab': def.id, 'data-testid': `equip-tab-${def.id}` }, [def.label]) as HTMLButtonElement;
      this.sectionTabs.set(def.id, tab);
      tabs.append(tab);
    }

    this.el = h('div', { class: 'equipment-panel', 'data-testid': 'equipment-panel' }, [tabs, gear, chests]);
    this.showSection('gear');

    this.el.addEventListener('click', (e) => this.onClick(e));
    this.sort.addEventListener('change', () => this.invalidate());
    this.sellBelow.addEventListener('change', () => this.invalidate());
  }

  private invalidate(): void {
    this.lastKey = '';
  }

  showSection(section: Section): void {
    for (const [id, tab] of this.sectionTabs) {
      tab.setAttribute('aria-selected', String(id === section));
      tab.classList.toggle('equip-tab--active', id === section);
    }
    for (const [id, body] of this.sectionBodies) body.hidden = id !== section;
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
      this.update();
      return;
    }
    const slotBtn = target.closest<HTMLButtonElement>('button[data-equip-slot]');
    if (slotBtn) {
      const slot = slotBtn.dataset.equipSlot as Slot;
      // Tapping a slot shows what is worn there and narrows the collection to it; tapping it again shows everything.
      const same = this.filter === slot;
      this.filter = same ? 'all' : slot;
      this.selectedUid = same ? null : (this.controller.sim.state.equipped[slot]?.uid ?? null);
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
      const uid = Number(tile.dataset.itemPick);
      this.selectedUid = this.selectedUid === uid ? null : uid;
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
      this.selectedUid = null;
      this.invalidate();
    } else if (kind === 'unequip' && action.dataset.slot) {
      this.controller.unequipSlot(action.dataset.slot as Slot);
      this.invalidate();
    } else if (kind === 'sell-bulk') {
      const count = this.controller.sellUnlocked(Number(this.sellBelow.value));
      this.controller.events.emit('toast', {
        message: count > 0 ? `Sold ${count} item${count === 1 ? '' : 's'}.` : 'Nothing unlocked to sell in that range.',
        tone: count > 0 ? 'good' : 'info',
      });
    } else if (action.dataset.uid) {
      const uid = Number(action.dataset.uid);
      if (kind === 'equip') {
        this.controller.equipItem(uid);
        this.selectedUid = uid;
      } else if (kind === 'sell') {
        if (this.controller.sellItem(uid) && this.selectedUid === uid) this.selectedUid = null;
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
      setText(card.querySelector<HTMLElement>(`[data-chest-keys="${i}"]`)!, `${t.keyName}s ${have}/${t.keysRequired}`);
      card.querySelector<HTMLElement>(`[data-chest-meter="${i}"]`)!.style.width = `${Math.min(100, (have / t.keysRequired) * 100)}%`;
      card.classList.toggle('chest-card--ready', openable > 0);
      if (openable > 0) anyOpenable = true;
      const one = card.querySelector<HTMLButtonElement>(`[data-chest-open="${i}"]`)!;
      const all = card.querySelector<HTMLButtonElement>(`[data-chest-all="${i}"]`)!;
      one.disabled = openable < 1;
      all.disabled = openable < 2;
      setText(all, openable >= 2 ? `Open ${openable}` : 'Open all');
    }
    this.sectionTabs.get('chests')?.classList.toggle('equip-tab--ready', anyOpenable);

    this.renderHero();
    const sortValue = this.sort.value as SortKey;
    const key = [
      s.inventory.map((i) => `${i.uid}${i.locked ? 'L' : ''}`).join(','),
      SLOTS.map((slot) => `${s.equipped[slot]?.uid ?? '-'}${s.equipped[slot]?.locked ? 'L' : ''}`).join(','),
      this.filter,
      sortValue,
      this.sellBelow.value,
      this.selectedUid ?? '-',
      notation,
    ].join('|');
    if (key === this.lastKey) return;
    this.lastKey = key;
    for (const btn of this.filters.querySelectorAll<HTMLButtonElement>('button[data-filter]')) {
      btn.setAttribute('aria-checked', String(btn.dataset.filter === this.filter));
    }
    this.renderTotals(s.equipped);
    this.renderSlots(s.equipped);
    this.renderSheet(s.inventory, s.equipped, fmt);
    this.renderSets(s.equipped);
    this.renderInventory(s.inventory, s.equipped, sortValue);
  }

  /** Portrait and name of the Guardian being played. */
  private renderHero(): void {
    const def = getCharacter(this.controller.character) ?? getCharacter(DEFAULT_CHARACTER)!;
    this.el.style.setProperty('--accent', `#${def.accent.toString(16).padStart(6, '0')}`);
    if (this.portraitKey === def.id) return;
    setText(this.dollCaption, def.name);
    const ctx = this.portrait.getContext('2d');
    if (!ctx) return;
    this.portraitKey = drawGuardianPortrait(ctx, this.portrait.width, loadoutForGuardian(def)) ? def.id : '';
  }

  /** Everything the worn gear adds up to, as chips: "+52% Tap damage", "+2.5% Critical chance"… */
  private renderTotals(equipped: Partial<Record<Slot, Item>>): void {
    const sum = new Map<StatKey, number>();
    for (const slot of SLOTS) {
      const item = equipped[slot];
      if (!item) continue;
      for (const st of [item.primary, ...item.secondaries]) sum.set(st.stat, (sum.get(st.stat) ?? 0) + st.value);
    }
    if (sum.size === 0) {
      this.totals.replaceChildren(h('p', { class: 'equip-totals-empty' }, ['No gear worn yet. Open chests to find some, then equip it below.']));
      return;
    }
    this.totals.replaceChildren(
      h('p', { class: 'equip-totals-head' }, ['Your gear adds']),
      h(
        'div',
        { class: 'equip-totals-chips' },
        [...sum.entries()].map(([stat, value]) =>
          h('span', { class: 'equip-total' }, [h('b', {}, [formatBonus(stat, value)]), ` ${STAT_INFO[stat].label}`]),
        ),
      ),
    );
  }

  /** The five slots in a row: the worn item's art in its rarity frame, or an empty socket. */
  private renderSlots(equipped: Partial<Record<Slot, Item>>): void {
    this.slots.replaceChildren(
      ...SLOT_ORDER.map((slot) => {
        const item = equipped[slot];
        const rarity = item ? RARITIES[item.rarity] : null;
        const selected = this.filter === slot;
        const body = item
          ? gearThumb(item.baseId, slot, { className: 'gear-thumb gear-thumb--slot', rarityColor: rarity?.color, rarity: item.rarity, eager: true })
          : h('span', { class: 'equip-slot-empty', 'aria-hidden': 'true' }, [icon(SLOT_INFO[slot].icon, 'icon equip-slot-icon')]);
        return h(
          'button',
          {
            type: 'button',
            class: `equip-slot${selected ? ' equip-slot--selected' : ''}${item ? '' : ' equip-slot--empty'}`,
            role: 'tab',
            'aria-selected': String(selected),
            'aria-label': item ? `${SLOT_INFO[slot].label}: ${itemName(item)}` : `${SLOT_INFO[slot].label}: empty`,
            'data-equip-slot': slot,
            'data-testid': `equip-pin-${slot}`,
            style: rarity ? `--rarity: ${rarity.color}` : '',
          },
          [h('span', { class: 'equip-slot-art' }, [body]), h('span', { class: 'equip-slot-label' }, [SHORT_SLOT[slot]])],
        );
      }),
    );
  }

  /** Details of the selected item (worn or in the pack), with its actions; or a short hint when nothing is picked. */
  private renderSheet(inventory: Item[], equipped: Partial<Record<Slot, Item>>, fmt: (v: Parameters<typeof formatNumber>[0]) => string): void {
    const worn = SLOTS.map((slot) => equipped[slot]).find((i) => i?.uid === this.selectedUid);
    const item = worn ?? inventory.find((i) => i.uid === this.selectedUid);
    if (!item) {
      this.selectedUid = null;
      const slot = this.filter !== 'all' && this.filter !== 'worn' ? this.filter : null;
      this.sheet.replaceChildren(
        h('p', { class: 'equip-sheet-hint', 'data-testid': 'equip-detail-empty' }, [
          slot ? `No ${SLOT_INFO[slot].label.toLowerCase()} worn. Pick one from your collection below.` : 'Tap a slot or any item to see its details.',
        ]),
      );
      return;
    }
    const rarity = RARITIES[item.rarity];
    const base = getItemBase(item.baseId);
    const look = getGearLook(item.baseId);
    const current = equipped[item.slot];
    const isWorn = current?.uid === item.uid;
    let compare = '';
    if (!isWorn && current) {
      compare =
        current.primary.stat === item.primary.stat && current.primary.value === item.primary.value
          ? `Same ${STAT_INFO[item.primary.stat].label} as ${itemName(current)}`
          : current.primary.stat === item.primary.stat
          ? `${signed(item.primary.stat, item.primary.value - current.primary.value)} ${STAT_INFO[item.primary.stat].label} compared with ${itemName(current)}`
          : `Replaces ${itemName(current)} (${describeStat(current.primary)})`;
    } else if (!isWorn) compare = `Nothing worn as ${SLOT_INFO[item.slot].label.toLowerCase()} yet`;
    const fx = rarityFx(item.rarity);
    this.sheet.replaceChildren(
      h('div', { class: `equip-sheet-card item--${fx.className}`, style: `--rarity: ${rarity.color}; --fx-glow: ${fx.glow}`, 'data-testid': isWorn ? 'equip-detail-worn' : 'equip-detail-item' }, [
        gearThumb(item.baseId, item.slot, { className: 'gear-thumb gear-thumb--detail', rarityColor: rarity.color, rarity: item.rarity, eager: true }),
        h('div', { class: 'equip-sheet-main' }, [
          h('div', { class: 'equip-sheet-head' }, [
            h('span', { class: 'equip-sheet-rarity' }, [rarity.label]),
            h('span', { class: 'equip-sheet-slot' }, [SLOT_INFO[item.slot].label]),
            isWorn ? h('span', { class: 'item-worn-badge' }, ['Worn']) : '',
            item.locked ? h('span', { class: 'item-lock' }, ['Locked']) : '',
          ]),
          h('p', { class: 'equip-sheet-name' }, [itemName(item)]),
          h('p', { class: 'equip-sheet-stats' }, [
            h('span', { class: 'equip-sheet-primary' }, [describeStat(item.primary)]),
            ...item.secondaries.map((stat) => h('span', { class: 'item-secondary' }, [describeStat(stat)])),
          ]),
          compare ? h('p', { class: 'item-compare' }, [compare]) : '',
          h('p', { class: 'equip-sheet-lore' }, [look?.motif ?? base?.lore ?? '']),
          h('div', { class: 'equip-sheet-actions' }, [
            isWorn
              ? h('button', { type: 'button', class: 'mini-btn', 'data-action': 'unequip', 'data-slot': item.slot, 'data-testid': `unequip-item-${item.uid}` }, ['Unequip'])
              : h('button', { type: 'button', class: 'mini-btn mini-btn--primary', 'data-action': 'equip', 'data-uid': String(item.uid), 'data-testid': `equip-${item.uid}` }, ['Equip']),
            isWorn
              ? ''
              : h('button', { type: 'button', class: 'mini-btn', 'data-action': 'sell', 'data-uid': String(item.uid), 'data-testid': `sell-${item.uid}`, ...(item.locked ? { disabled: '' } : {}) }, [
                  `Sell ${fmt(sellValue(item))}`,
                ]),
            isWorn ? '' : h('button', { type: 'button', class: 'mini-btn', 'data-action': 'lock', 'data-uid': String(item.uid) }, [item.locked ? 'Unlock' : 'Lock']),
            h('button', { type: 'button', class: 'mini-btn equip-sheet-close', 'data-action': 'close-sheet', 'aria-label': 'Close details' }, ['Close']),
          ]),
        ]),
      ]),
    );
  }

  private renderSets(equipped: Partial<Record<Slot, Item>>): void {
    const combatSets = SETS.filter((set) => !set.vault);
    const complete = combatSets.filter((set) => set.slots.every((slot) => equipped[slot]?.setId === set.id)).length;
    setText(this.setsSummary, `Set bonuses · ${complete} of ${combatSets.length} complete`);
    this.sets.replaceChildren(
      ...combatSets.map((set) => {
        const worn = set.slots.filter((slot) => equipped[slot]?.setId === set.id).length;
        const done = worn === set.slots.length;
        return h('li', { class: done ? 'set set--complete' : 'set' }, [
          h('div', { class: 'set-head' }, [
            h('span', { class: 'set-name' }, [set.name]),
            h('span', { class: 'set-count' }, [`${worn}/${set.slots.length}`]),
          ]),
          h('p', { class: 'set-lore' }, [set.lore]),
          h('p', { class: 'set-bonus' }, [set.bonuses.map((b) => describeStat(b)).join(' · ')]),
        ]);
      }),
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
      return item.slot === this.filter;
    });
    rows = rows.filter((item, index, list) => list.findIndex((other) => other.uid === item.uid) === index);
    rows.sort((a, b) => {
      const aWorn = wornUids.has(a.uid) ? 1 : 0;
      const bWorn = wornUids.has(b.uid) ? 1 : 0;
      if (aWorn !== bWorn) return bWorn - aWorn;
      if (sortValue === 'rarity') return b.rarity - a.rarity || b.level - a.level;
      if (sortValue === 'power') return itemScore(b) - itemScore(a);
      return b.uid - a.uid;
    });

    this.inventoryHead.textContent = `${collection.length} owned · ${inventory.length} of ${cap} pack slots used. Locked items are never sold.`;

    if (rows.length === 0) {
      this.inventory.replaceChildren(
        h('p', { class: 'empty-note' }, [
          collection.length === 0
            ? 'Nothing owned yet. Collect keys from monsters and open chests to find equipment that makes the Guardian stronger.'
            : 'No items match this filter.',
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
            class: `item-tile item--${fx.className}${isWorn ? ' item-tile--worn' : ''}${selected ? ' item-tile--selected' : ''}`,
            style: `--rarity: ${rarity.color}; --fx-glow: ${fx.glow}`,
            'data-item-pick': String(item.uid),
            'data-testid': `item-${item.uid}`,
            'aria-pressed': String(selected),
            'aria-label': `${itemName(item)}, ${rarity.label} ${SLOT_INFO[item.slot].label}${isWorn ? ', worn' : ''}`,
          },
          [
            gearThumb(item.baseId, item.slot, { className: 'gear-thumb gear-thumb--tile', rarityColor: rarity.color, rarity: item.rarity, eager: true }),
            h('span', { class: 'item-tile-stat' }, [formatBonus(item.primary.stat, item.primary.value)]),
            isWorn ? h('span', { class: 'item-tile-badge item-tile-badge--worn' }, ['Worn']) : '',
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
}
