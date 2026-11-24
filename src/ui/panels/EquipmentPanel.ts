import { RARITIES, SETS, SLOT_INFO, SLOTS, getItemBase, type Slot } from '../../content/equipment';
import { formatBonus, STAT_INFO } from '../../content/stats';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { craftCost, itemName, itemScore, sellValue } from '../../systems/equipment';
import type { Item, ItemStat } from '../../simulation/state';
import { h, setText, type El } from '../dom';

type SortKey = 'newest' | 'rarity' | 'power';

const SORTS: Record<SortKey, string> = { newest: 'Newest', rarity: 'Rarity', power: 'Power' };

function signed(stat: ItemStat['stat'], value: number): string {
  if (value === 0) return formatBonus(stat, 0);
  return value > 0 ? formatBonus(stat, value) : `-${formatBonus(stat, -value).slice(1)}`;
}

function describeStat(stat: ItemStat): string {
  return `${formatBonus(stat.stat, stat.value)} ${STAT_INFO[stat.stat].label}`;
}

/** Inventory, loadout, set progress and crafting. Renders from state and dispatches controller commands through delegated clicks. */
export class EquipmentPanel {
  readonly el: El;
  private loadout: El;
  private sets: El;
  private filter: HTMLSelectElement;
  private sort: HTMLSelectElement;
  private sellBelow: HTMLSelectElement;
  private inventoryHead: El;
  private inventory: El;
  private craft: El;
  private fragments: El;
  private lastKey = '';
  private controller: GameController;

  constructor(controller: GameController) {
    this.controller = controller;
    this.loadout = h('div', { class: 'loadout', 'data-testid': 'loadout' });
    this.sets = h('ul', { class: 'set-list' });
    this.filter = h('select', { 'aria-label': 'Filter by slot', 'data-testid': 'equip-filter' }, [
      h('option', { value: 'all' }, ['All slots']),
      ...SLOTS.map((slot) => h('option', { value: slot }, [SLOT_INFO[slot].label])),
    ]);
    this.sort = h('select', { 'aria-label': 'Sort items', 'data-testid': 'equip-sort' }, (Object.keys(SORTS) as SortKey[]).map((k) => h('option', { value: k }, [SORTS[k]])));
    this.sellBelow = h('select', { 'aria-label': 'Sell rarities up to', 'data-testid': 'sell-below' }, RARITIES.slice(0, 3).map((r, i) => h('option', { value: String(i) }, [`Up to ${r.label}`])));
    this.sellBelow.value = '1';
    this.inventoryHead = h('p', { class: 'inventory-head', 'data-testid': 'inventory-count' });
    this.inventory = h('ul', { class: 'item-list', 'data-testid': 'inventory' });
    this.fragments = h('span', { class: 'fragments', 'data-testid': 'fragments' });
    this.craft = h('div', { class: 'craft-grid' });

    for (let i = 0; i < RARITIES.length; i++) {
      const r = RARITIES[i];
      this.craft.append(
        h('button', { type: 'button', class: 'craft-btn', 'data-craft': String(i), 'data-testid': `craft-${r.id}`, style: `--rarity: ${r.color}` }, [
          h('span', { class: 'craft-name' }, [`Forge ${r.label}`]),
          h('span', { class: 'craft-cost' }, [`${r.craftCost} fragments`]),
        ]),
      );
    }

    this.el = h('div', { class: 'equipment-panel', 'data-testid': 'equipment-panel' }, [
      h('h3', { class: 'sub-head' }, ['Worn']),
      this.loadout,
      h('h3', { class: 'sub-head' }, ['Set bonuses']),
      this.sets,
      h('h3', { class: 'sub-head' }, ['Crafting']),
      h('p', { class: 'panel-intro' }, [h('span', {}, ['Fragments: ']), this.fragments, h('span', {}, [' · Bosses drop fragments, and crafting forges a random item of the chosen rarity.'])]),
      this.craft,
      h('h3', { class: 'sub-head' }, ['Inventory']),
      h('div', { class: 'inventory-tools' }, [
        this.filter,
        this.sort,
        h('div', { class: 'sell-tool' }, [this.sellBelow, h('button', { type: 'button', class: 'text-btn', 'data-action': 'sell-bulk', 'data-testid': 'sell-bulk' }, ['Sell unlocked'])]),
      ]),
      this.inventoryHead,
      this.inventory,
    ]);

    this.el.addEventListener('click', (e) => this.onClick(e));
    this.filter.addEventListener('change', () => this.invalidate());
    this.sort.addEventListener('change', () => this.invalidate());
    this.sellBelow.addEventListener('change', () => this.invalidate());
  }

  private invalidate(): void {
    this.lastKey = '';
  }

  private onClick(e: Event): void {
    const target = e.target as El;
    const craft = target.closest<HTMLButtonElement>('button[data-craft]');
    if (craft) {
      this.controller.craftItem(Number(craft.dataset.craft));
      return;
    }
    const action = target.closest<HTMLElement>('[data-action]');
    if (!action) return;
    const kind = action.dataset.action;
    if (kind === 'unequip' && action.dataset.slot) {
      this.controller.unequipSlot(action.dataset.slot as Slot);
    } else if (kind === 'sell-bulk') {
      const count = this.controller.sellUnlocked(Number(this.sellBelow.value));
      this.controller.events.emit('toast', {
        message: count > 0 ? `Sold ${count} item${count === 1 ? '' : 's'}.` : 'Nothing unlocked to sell in that range.',
        tone: count > 0 ? 'good' : 'info',
      });
    } else if (action.dataset.uid) {
      const uid = Number(action.dataset.uid);
      if (kind === 'equip') this.controller.equipItem(uid);
      else if (kind === 'sell') this.controller.sellItem(uid);
      else if (kind === 'lock') this.controller.toggleLock(uid);
    }
  }

  update(): void {
    const c = this.controller;
    const s = c.sim.state;
    const notation = c.settings.notation;
    const fmt = (v: Parameters<typeof formatNumber>[0]) => formatNumber(v, { notation });
    setText(this.fragments, fmt(s.fragments));

    const filterValue = this.filter.value;
    const sortValue = this.sort.value as SortKey;
    const sellBelow = this.sellBelow.value;
    const key = [
      s.inventory.map((i) => `${i.uid}${i.locked ? 'L' : ''}`).join(','),
      SLOTS.map((slot) => s.equipped[slot]?.uid ?? '-').join(','),
      filterValue,
      sortValue,
      sellBelow,
      s.inventory.length,
    ].join('|');
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.renderLoadout(s.equipped, fmt);
      this.renderSets(s.equipped);
      this.renderInventory(s.inventory, s.equipped, filterValue, sortValue, fmt);
    }

    const canAfford = (i: number) => s.fragments.gte(craftCost(i));
    for (const btn of this.craft.querySelectorAll<HTMLButtonElement>('button[data-craft]')) {
      btn.disabled = !canAfford(Number(btn.dataset.craft)) || s.inventory.length >= c.sim.cfg.equipment.inventoryCap;
    }
  }

  private renderLoadout(equipped: Partial<Record<Slot, Item>>, fmt: (v: Parameters<typeof formatNumber>[0]) => string): void {
    this.loadout.replaceChildren(
      ...SLOTS.map((slot) => {
        const item = equipped[slot];
        if (!item) {
          return h('div', { class: 'slot slot--empty', 'data-slot': slot }, [
            h('span', { class: 'slot-label' }, [SLOT_INFO[slot].label]),
            h('span', { class: 'slot-empty' }, ['Empty']),
          ]);
        }
        const rarity = RARITIES[item.rarity];
        return h('button', { type: 'button', class: 'slot', 'data-slot': slot, 'data-action': 'unequip', style: `--rarity: ${rarity.color}`, title: 'Unequip' }, [
          h('span', { class: 'slot-label' }, [SLOT_INFO[slot].label]),
          h('span', { class: 'slot-name' }, [itemName(item)]),
          h('span', { class: 'slot-stat' }, [describeStat(item.primary)]),
          h('span', { class: 'slot-value' }, [`Sells for ${fmt(sellValue(item))}`]),
        ]);
      }),
    );
  }

  private renderSets(equipped: Partial<Record<Slot, Item>>): void {
    this.sets.replaceChildren(
      ...SETS.map((set) => {
        const worn = set.slots.filter((slot) => equipped[slot]?.setId === set.id).length;
        const complete = worn === set.slots.length;
        return h('li', { class: complete ? 'set set--complete' : 'set' }, [
          h('div', { class: 'set-head' }, [h('span', { class: 'set-name' }, [set.name]), h('span', { class: 'set-count' }, [`${worn}/${set.slots.length}`])]),
          h('p', { class: 'set-lore' }, [set.lore]),
          h('p', { class: 'set-bonus' }, [set.bonuses.map((b) => describeStat(b)).join(' · ')]),
        ]);
      }),
    );
  }

  private renderInventory(
    inventory: Item[],
    equipped: Partial<Record<Slot, Item>>,
    filterValue: string,
    sortValue: SortKey,
    fmt: (v: Parameters<typeof formatNumber>[0]) => string,
  ): void {
    const cap = this.controller.sim.cfg.equipment.inventoryCap;
    this.inventoryHead.textContent = `${inventory.length} of ${cap} slots used. Locked items are never sold.`;
    const rows = inventory.filter((i) => filterValue === 'all' || i.slot === filterValue);
    rows.sort((a, b) => {
      if (sortValue === 'rarity') return b.rarity - a.rarity || b.level - a.level;
      if (sortValue === 'power') return itemScore(b) - itemScore(a);
      return b.uid - a.uid;
    });
    if (rows.length === 0) {
      this.inventory.replaceChildren(h('li', { class: 'empty-note' }, [inventory.length === 0 ? 'Nothing in your pack yet. Bosses drop equipment; regular monsters sometimes do too.' : 'No items match this filter.']));
      return;
    }
    this.inventory.replaceChildren(
      ...rows.slice(0, 200).map((item) => {
        const rarity = RARITIES[item.rarity];
        const base = getItemBase(item.baseId);
        const worn = equipped[item.slot];
        let compare = 'No item worn in this slot';
        if (worn) {
          if (worn.primary.stat === item.primary.stat) {
            compare = `vs worn: ${signed(item.primary.stat, item.primary.value - worn.primary.value)} ${STAT_INFO[item.primary.stat].label}`;
          } else {
            compare = `Worn: ${describeStat(worn.primary)}`;
          }
        }
        return h('li', { class: 'item', style: `--rarity: ${rarity.color}`, 'data-testid': `item-${item.uid}` }, [
          h('div', { class: 'item-main' }, [
            h('div', { class: 'item-head' }, [
              h('span', { class: 'item-name' }, [itemName(item)]),
              h('span', { class: 'item-rarity' }, [rarity.label]),
              item.locked ? h('span', { class: 'item-lock' }, ['Locked']) : '',
            ]),
            h('p', { class: 'item-lore' }, [base?.lore ?? '']),
            h('p', { class: 'item-stats' }, [
              h('span', {}, [describeStat(item.primary)]),
              ...item.secondaries.map((s) => h('span', { class: 'item-secondary' }, [describeStat(s)])),
            ]),
            h('p', { class: 'item-compare' }, [compare]),
          ]),
          h('div', { class: 'item-actions' }, [
            h('button', { type: 'button', class: 'mini-btn', 'data-action': 'equip', 'data-uid': String(item.uid), 'data-testid': `equip-${item.uid}` }, ['Equip']),
            h('button', { type: 'button', class: 'mini-btn', 'data-action': 'sell', 'data-uid': String(item.uid), ...(item.locked ? { disabled: '' } : {}) }, [`Sell ${fmt(sellValue(item))}`]),
            h('button', { type: 'button', class: 'mini-btn', 'data-action': 'lock', 'data-uid': String(item.uid) }, [item.locked ? 'Unlock' : 'Lock']),
          ]),
        ]);
      }),
    );
    if (rows.length > 200) {
      this.inventory.append(h('li', { class: 'empty-note' }, [`Showing the first 200 of ${rows.length} items. Sell or filter to see the rest.`]));
    }
  }
}
