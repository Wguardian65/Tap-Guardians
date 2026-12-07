import { CHEST_TIERS } from '../../content/chests';
import { RARITIES, SETS, SLOT_INFO, SLOTS, getItemBase, type Slot } from '../../content/equipment';
import { getGearLook } from '../../content/gearLooks';
import { VAULT_SET_SPECS } from '../../content/vaultCatalog';
import { maxRarityIndex, rarityFx } from '../../content/rarityFx';
import { formatBonus, STAT_INFO } from '../../content/stats';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { drawGuardianDoll, loadoutFromEquipped } from '../../rendering/art/guardianArt';
import { ensureGearHdImages } from '../../rendering/art/gearHd';
import { gearThumb } from '../gearThumb';
import { ensureGuardianHdImage } from '../../rendering/art/guardianHd';
import { itemName, itemScore, sellValue } from '../../systems/equipment';
import type { Item, ItemStat } from '../../simulation/state';
import { h, setClass, setText, type El } from '../dom';

function vaultLooksForSlot(slot: Slot): Array<{ id: string; name: string }> {
  return VAULT_SET_SPECS.map((set) => ({ id: set.pieces[slot].id, name: set.pieces[slot].name }));
}

type SortKey = 'newest' | 'rarity' | 'power';
type Section = 'gear' | 'chests';

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'gear', label: 'Gear' },
  { id: 'chests', label: 'Chests' },
];

const SORTS: Record<SortKey, string> = { newest: 'Newest', rarity: 'Rarity', power: 'Power' };

function signed(stat: ItemStat['stat'], value: number): string {
  if (value === 0) return formatBonus(stat, 0);
  return value > 0 ? formatBonus(stat, value) : `-${formatBonus(stat, -value).slice(1)}`;
}

function describeStat(stat: ItemStat): string {
  return `${formatBonus(stat.stat, stat.value)} ${STAT_INFO[stat.stat].label}`;
}

function hexAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = Number.parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(n)) return `rgba(128, 80, 192, ${alpha})`;
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Equipment screen: a live paper-doll Guardian that wears every equipped piece, with the pack and chests beside it.
 */
export class EquipmentPanel {
  readonly el: El;
  private doll: HTMLCanvasElement;
  private dollCaption: El;
  private loadout: El;
  private sets: El;
  private filter: HTMLSelectElement;
  private sort: HTMLSelectElement;
  private sellBelow: HTMLSelectElement;
  private inventoryHead: El;
  private inventory: El;
  private chests: El;
  private lastKey = '';
  private dollKey = '';
  private sectionTabs = new Map<Section, HTMLButtonElement>();
  private sectionBodies = new Map<Section, El>();
  private setsFold: El;
  private setsSummary: El;
  private dollWrap: El;
  private controller: GameController;

  constructor(controller: GameController) {
    this.controller = controller;
    this.doll = h('canvas', { class: 'equip-doll', width: '280', height: '360', 'data-testid': 'equip-doll' }) as HTMLCanvasElement;
    void Promise.all([ensureGuardianHdImage(), ensureGearHdImages()]).then(() => {
      this.dollKey = '';
      this.update();
    });
    this.dollCaption = h('p', { class: 'equip-doll-caption', 'data-testid': 'equip-doll-caption' }, ['Plain clothes — equip gear to dress the Guardian.']);
    this.dollWrap = h('div', { class: 'equip-doll-wrap' }, [this.doll, this.dollCaption]);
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
      h('div', { class: 'equip-stage' }, [
        this.dollWrap,
        h('div', { class: 'equip-stage-side' }, [
          h('h3', { class: 'sub-head' }, ['Worn']),
          this.loadout,
          this.setsFold,
        ]),
      ]),
      h('h3', { class: 'sub-head' }, ['Pack']),
      h('div', { class: 'inventory-tools' }, [
        this.filter,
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
    this.el.addEventListener('change', (e) => this.onClick(e));
    this.filter.addEventListener('change', () => this.invalidate());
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
    return `Pack ${s.inventory.length}/${c.sim.cfg.equipment.inventoryCap} · ${formatNumber(s.gold, { notation: c.settings.notation })} gold`;
  }

  private onClick(e: Event): void {
    const target = e.target as El;
    const tab = target.closest<HTMLButtonElement>('button[data-equip-tab]');
    if (tab) {
      this.showSection(tab.dataset.equipTab as Section);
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
    const cosmetic = target.closest<HTMLSelectElement>('select[data-slot-look]');
    if (cosmetic) {
      const slot = cosmetic.dataset.slotLook as Slot;
      const value = cosmetic.value;
      this.controller.setSlotLook(slot, value ? value : null);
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

    const filterValue = this.filter.value;
    const sortValue = this.sort.value as SortKey;
    const sellBelow = this.sellBelow.value;
    const slotLooks = s.cosmetics.slotLooks ?? {};
    const key = [
      s.inventory.map((i) => `${i.uid}${i.locked ? 'L' : ''}`).join(','),
      SLOTS.map((slot) => s.equipped[slot]?.uid ?? '-').join(','),
      SLOTS.map((slot) => slotLooks[slot] ?? '-').join(','),
      (s.cosmetics.vaultLooks ?? []).join(','),
      filterValue,
      sortValue,
      sellBelow,
      s.inventory.length,
    ].join('|');
    this.renderDoll(s.equipped, slotLooks);
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.renderLoadout(s.equipped, slotLooks, s.cosmetics.vaultLooks ?? [], fmt);
      this.renderSets(s.equipped);
      this.renderInventory(s.inventory, s.equipped, filterValue, sortValue, fmt);
    }
  }

  private renderDoll(equipped: Partial<Record<Slot, Item>>, slotLooks: Partial<Record<Slot, string>>): void {
    const loadout = loadoutFromEquipped(equipped, slotLooks);
    const key =
      SLOTS.map((slot) => equipped[slot]?.baseId ?? '-').join('|') +
      '|' +
      SLOTS.map((slot) => equipped[slot]?.rarity ?? '-').join(',') +
      '|' +
      SLOTS.map((slot) => slotLooks[slot] ?? '-').join(',');
    if (key === this.dollKey) return;
    const ctx = this.doll.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, this.doll.width, this.doll.height);
    const best = maxRarityIndex(SLOTS.map((slot) => equipped[slot]));
    const fx = rarityFx(best);
    const tint = RARITIES[best]?.color ?? '#8050c0';
    const g = ctx.createRadialGradient(140, 200, 20, 140, 180, 160);
    g.addColorStop(0, hexAlpha(tint, 0.18 + fx.glow * 0.28));
    g.addColorStop(1, 'rgba(10, 6, 20, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.doll.width, this.doll.height);
    // Match the canvas box so the figure stays centred (not drawn for a wider square than we have).
    const painted = drawGuardianDoll(ctx, Math.min(this.doll.width, this.doll.height), loadout);
    // Retry next frame until the WebP body is ready (same race as the HUD portrait).
    this.dollKey = painted ? key : '';

    for (const id of RARITIES.map((r) => `equip-doll-wrap--fx-${r.id}`)) {
      setClass(this.dollWrap, id, false);
    }
    if (best >= 4) {
      setClass(this.dollWrap, `equip-doll-wrap--fx-${fx.id}`, true);
      this.dollWrap.style.setProperty('--doll-fx', tint);
      this.dollWrap.style.setProperty('--fx-glow', String(fx.glow));
    } else {
      this.dollWrap.style.removeProperty('--doll-fx');
      this.dollWrap.style.removeProperty('--fx-glow');
    }

    const worn = SLOTS.map((slot) => loadout[slot]).filter((i): i is Item => !!i);
    if (worn.length === 0) {
      setText(this.dollCaption, 'Plain clothes — equip gear to dress the Guardian.');
      return;
    }
    const motifs = worn.map((item) => getGearLook(item.baseId)?.motif ?? itemName(item));
    const complete = SETS.find((set) => !set.vault && set.slots.every((slot) => equipped[slot]?.setId === set.id));
    setText(this.dollCaption, complete ? `${complete.name} set complete · ${motifs.join(' · ')}` : motifs.join(' · '));
  }

  private renderLoadout(
    equipped: Partial<Record<Slot, Item>>,
    slotLooks: Partial<Record<Slot, string>>,
    vaultLooks: string[],
    fmt: (v: Parameters<typeof formatNumber>[0]) => string,
  ): void {
    const owned = new Set(vaultLooks);
    this.loadout.replaceChildren(
      ...SLOTS.map((slot) => {
        const item = equipped[slot];
        const cosmeticId = slotLooks[slot];
        const displayId = cosmeticId ?? item?.baseId;
        const options = vaultLooksForSlot(slot).filter((p) => owned.has(p.id));
        const cosmeticSelect =
          options.length > 0
            ? h(
                'select',
                {
                  class: 'slot-cosmetic',
                  'data-slot-look': slot,
                  'aria-label': `${SLOT_INFO[slot].label} cosmetic`,
                  'data-testid': `slot-look-${slot}`,
                },
                [
                  h('option', { value: '' }, ['No cosmetic']),
                  ...options.map((p) => h('option', { value: p.id, ...(cosmeticId === p.id ? { selected: '' } : {}) }, [p.name])),
                ],
              )
            : h('span', { class: 'slot-cosmetic-hint' }, ['Vault cosmetics unlock looks for this slot.']);

        if (!item) {
          return h('div', { class: 'slot slot--empty', 'data-slot': slot }, [
            h('span', { class: 'slot-label' }, [SLOT_INFO[slot].label]),
            h('span', { class: 'slot-empty' }, ['Empty']),
            cosmeticSelect,
          ]);
        }
        const rarity = RARITIES[item.rarity];
        const look = getGearLook(displayId ?? item.baseId);
        return h('div', { class: 'slot', 'data-slot': slot, style: `--rarity: ${rarity.color}` }, [
          h('span', { class: 'slot-label' }, [SLOT_INFO[slot].label]),
          h('button', { type: 'button', class: 'slot-body', 'data-action': 'unequip', 'data-slot': slot, title: 'Unequip' }, [
            gearThumb(displayId ?? item.baseId, item.slot, { className: 'gear-thumb gear-thumb--worn', rarityColor: rarity.color, rarity: item.rarity }),
            h('div', { class: 'slot-copy' }, [
              h('span', { class: 'slot-name' }, [itemName(item)]),
              h('span', { class: 'slot-stat' }, [look?.motif ?? describeStat(item.primary)]),
              h('span', { class: 'slot-value' }, [`Sells for ${fmt(sellValue(item))}`]),
            ]),
          ]),
          cosmeticSelect,
        ]);
      }),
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
      this.inventory.replaceChildren(h('li', { class: 'empty-note' }, [inventory.length === 0 ? 'Nothing in your pack yet. Collect keys from monsters and open chests to find equipment.' : 'No items match this filter.']));
      return;
    }
    this.inventory.replaceChildren(
      ...rows.slice(0, 200).map((item) => {
        const rarity = RARITIES[item.rarity];
        const base = getItemBase(item.baseId);
        const look = getGearLook(item.baseId);
        const worn = equipped[item.slot];
        let compare = 'No item worn in this slot';
        if (worn) {
          if (worn.primary.stat === item.primary.stat) {
            compare = `vs worn: ${signed(item.primary.stat, item.primary.value - worn.primary.value)} ${STAT_INFO[item.primary.stat].label}`;
          } else {
            compare = `Worn: ${describeStat(worn.primary)}`;
          }
        }
        const fx = rarityFx(item.rarity);
        const cosmetic = !!base?.lootbox;
        return h('li', { class: `item item--${fx.className}`, style: `--rarity: ${rarity.color}; --fx-glow: ${fx.glow}`, 'data-testid': `item-${item.uid}` }, [
          gearThumb(item.baseId, item.slot, { className: 'gear-thumb gear-thumb--inventory', rarityColor: rarity.color, rarity: item.rarity }),
          h('div', { class: 'item-main' }, [
            h('div', { class: 'item-head' }, [
              h('span', { class: 'item-name' }, [itemName(item)]),
              h('span', { class: 'item-rarity' }, [cosmetic ? `${rarity.label} · Cosmetic` : rarity.label]),
              item.locked ? h('span', { class: 'item-lock' }, ['Locked']) : '',
            ]),
            h('p', { class: 'item-lore' }, [look ? `${look.motif}. ${base?.lore ?? ''}` : (base?.lore ?? '')]),
            h('p', { class: 'item-stats' }, [
              cosmetic
                ? h('span', {}, ['Cosmetic only — no combat stats. Unlock the look, then wear it on this slot.'])
                : h('span', {}, [describeStat(item.primary)]),
              ...(cosmetic ? [] : item.secondaries.map((s) => h('span', { class: 'item-secondary' }, [describeStat(s)]))),
            ]),
            h('p', { class: 'item-compare' }, [cosmetic ? 'Vault looks never grant power.' : compare]),
          ]),
          h('div', { class: 'item-actions' }, [
            h('button', { type: 'button', class: 'mini-btn', 'data-action': 'equip', 'data-uid': String(item.uid), 'data-testid': `equip-${item.uid}` }, [
              cosmetic ? 'Unlock look' : 'Equip',
            ]),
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
