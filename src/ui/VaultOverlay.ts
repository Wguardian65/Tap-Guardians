import { RARITIES, RARITY_INDEX, getItemBase, getSetDef } from '../content/equipment';
import { getGearLook } from '../content/gearLooks';
import { VAULT_PACKS, VAULT_SET_SPECS, type VaultSpinCount } from '../content/vaultCatalog';
import { formatBonus, STAT_INFO } from '../content/stats';
import { formatNumber } from '../core/format';
import type { GameController } from '../game/GameController';
import { itemName } from '../systems/equipment';
import type { Item } from '../simulation/state';
import { h, icon, setText, type El } from './dom';

type Phase = 'idle' | 'spinning' | 'open' | 'reveal';

/**
 * Full-screen Relic Vault: pick a 1/3/5 pack, spin the vault dial, open the door, reveal Divine gear.
 * Crystal costs stand in until real-money Relic Chests are enabled.
 */
export class VaultOverlay {
  readonly el: El;
  private controller: GameController;
  private crystals: El;
  private status: El;
  private door: El;
  private dial: El;
  private handle: El;
  private packs: El;
  private reveal: El;
  private catalog: El;
  private phase: Phase = 'idle';
  private busy = false;

  constructor(controller: GameController) {
    this.controller = controller;
    this.crystals = h('span', { class: 'screen-meta', 'data-testid': 'vault-crystals' });
    this.status = h('p', { class: 'vault-status', 'data-testid': 'vault-status' });
    this.dial = h('div', { class: 'vault-dial', 'aria-hidden': 'true' }, [
      h('span', { class: 'vault-dial-mark' }),
      h('span', { class: 'vault-dial-mark' }),
      h('span', { class: 'vault-dial-mark' }),
      h('span', { class: 'vault-dial-mark' }),
      h('span', { class: 'vault-dial-center' }),
    ]);
    this.handle = h('div', { class: 'vault-handle', 'aria-hidden': 'true' });
    this.door = h('div', { class: 'vault-door', 'data-testid': 'vault-door' }, [
      h('div', { class: 'vault-door-face' }, [
        h('div', { class: 'vault-bolts' }, [h('span'), h('span'), h('span'), h('span')]),
        this.dial,
        this.handle,
        h('p', { class: 'vault-door-label' }, ['RELIC VAULT']),
      ]),
      h('div', { class: 'vault-interior', 'aria-hidden': 'true' }, [
        h('div', { class: 'vault-glow' }),
        h('p', { class: 'vault-interior-copy' }, ['Divine relics sealed within']),
      ]),
    ]);
    this.packs = h('div', { class: 'vault-packs', 'data-testid': 'vault-packs' });
    for (const pack of VAULT_PACKS) {
      const btn = h(
        'button',
        { class: 'vault-pack-btn', type: 'button', 'data-spins': String(pack.spins), 'data-testid': `vault-pack-${pack.spins}` },
        [
          h('span', { class: 'vault-pack-label' }, [pack.label]),
          h('span', { class: 'vault-pack-cost' }, [`${pack.cost} crystals`]),
          h('span', { class: 'vault-pack-blurb' }, [pack.blurb]),
        ],
      ) as HTMLButtonElement;
      btn.addEventListener('click', () => void this.spin(pack.spins));
      this.packs.append(btn);
    }
    this.reveal = h('div', { class: 'vault-reveal', hidden: '', 'data-testid': 'vault-reveal' });
    this.catalog = h('div', { class: 'vault-catalog', 'data-testid': 'vault-catalog' });
    this.buildCatalog();

    const back = h('button', { class: 'screen-back', type: 'button', 'aria-label': 'Leave the Vault', 'data-testid': 'vault-back' }, [
      icon('close', 'icon icon--sm'),
      h('span', {}, ['Back']),
    ]) as HTMLButtonElement;
    back.addEventListener('click', () => this.close());

    this.el = h(
      'section',
      { class: 'screen vault-screen', hidden: '', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'vault-screen-title', 'data-testid': 'vault-modal' },
      [
        h('header', { class: 'screen-head' }, [back, h('h2', { class: 'screen-title', id: 'vault-screen-title' }, ['Relic Vault']), this.crystals]),
        h('div', { class: 'vault-body' }, [
          h('p', { class: 'vault-intro' }, [
            'Spin the lock to open the Vault. Each pull grants one random piece from exclusive sets above Divine — Ascendant, Primordial, Eternal or Absolute. Paid with Realm Crystals for now — real-money Relic Chests are not enabled.',
          ]),
          this.status,
          h('div', { class: 'vault-stage' }, [this.door]),
          this.packs,
          this.reveal,
          h('h3', { class: 'shop-heading' }, ['Vault Collection']),
          h('p', { class: 'panel-intro' }, [
            `${VAULT_SET_SPECS.length} exclusive five-piece sets (five per Vault rarity). Pieces never drop outside the Vault.`,
          ]),
          this.catalog,
        ]),
      ],
    );

    this.el.addEventListener('pointerdown', () => controller.audio.unlock());
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.el.hidden && this.phase !== 'spinning') {
        e.preventDefault();
        this.close();
      }
    });
  }

  get isOpen(): boolean {
    return !this.el.hidden;
  }

  open(): void {
    this.resetDoor();
    this.reveal.hidden = true;
    this.reveal.replaceChildren();
    this.phase = 'idle';
    this.busy = false;
    this.el.hidden = false;
    this.update();
  }

  close(): void {
    if (this.busy) return;
    this.el.hidden = true;
    this.resetDoor();
    this.phase = 'idle';
  }

  update(): void {
    if (this.el.hidden) return;
    const crystals = this.controller.sim.state.realmCrystals;
    setText(this.crystals, `${formatNumber(crystals)} crystals`);
    for (const pack of VAULT_PACKS) {
      const btn = this.packs.querySelector(`[data-spins="${pack.spins}"]`) as HTMLButtonElement | null;
      if (!btn) continue;
      const lock = this.controller.sim.vaultPackLockReason(pack.spins);
      btn.disabled = this.busy || lock !== null;
      const cost = btn.querySelector('.vault-pack-cost');
      if (cost) setText(cost as El, lock && !this.busy ? lock : `${pack.cost} crystals`);
    }
    if (!this.busy) {
      setText(this.status, this.phase === 'reveal' ? 'Take your relics — or spin again.' : 'Choose a pack and spin the lock.');
    }
  }

  private buildCatalog(): void {
    const order = ['absolute', 'eternal', 'primordial', 'ascendant'] as const;
    const sorted = [...VAULT_SET_SPECS].sort((a, b) => order.indexOf(a.vaultRarity) - order.indexOf(b.vaultRarity) || a.name.localeCompare(b.name));
    for (const set of sorted) {
      const rarity = RARITIES[RARITY_INDEX.get(set.vaultRarity)!];
      const bonuses = set.bonuses.map((b) => `${formatBonus(b.stat, b.value)} ${STAT_INFO[b.stat].label}`).join(' · ');
      const swatch = h('span', { class: 'trail-swatch vault-swatch', 'aria-hidden': 'true' });
      swatch.style.setProperty('--trail-color', rarity.color);
      swatch.style.background = `linear-gradient(135deg, ${set.palette.primary}, ${set.palette.secondary} 55%, ${set.palette.glow})`;
      this.catalog.append(
        h('article', { class: 'companion-card trail-card vault-card', 'data-vault-set': set.id }, [
          swatch,
          h('div', { class: 'companion-body' }, [
            h('div', { class: 'companion-head' }, [
              h('h3', {}, [set.name]),
              h('span', { class: 'set-badge', style: `color:${rarity.color};border-color:${rarity.color}` }, [rarity.label]),
            ]),
            h('p', { class: 'companion-lore' }, [set.look]),
            h('div', { class: 'task-meta' }, [h('span', { class: 'trail-price' }, [`5 pieces · ${rarity.label} · ${bonuses}`])]),
          ]),
        ]),
      );
    }
  }

  private resetDoor(): void {
    this.door.classList.remove('vault-door--spinning', 'vault-door--open');
    this.dial.style.removeProperty('--vault-spin');
    this.handle.style.removeProperty('--vault-handle');
  }

  private async spin(spins: VaultSpinCount): Promise<void> {
    if (this.busy) return;
    const lock = this.controller.sim.vaultPackLockReason(spins);
    if (lock) {
      this.controller.audio.play('denied');
      setText(this.status, lock);
      this.update();
      return;
    }
    this.busy = true;
    this.phase = 'spinning';
    this.reveal.hidden = true;
    this.reveal.replaceChildren();
    this.resetDoor();
    this.update();
    setText(this.status, 'Spinning the lock…');
    this.door.classList.add('vault-door--spinning');
    const turns = 4 + Math.floor(Math.random() * 3);
    this.dial.style.setProperty('--vault-spin', `${turns * 360}deg`);
    this.handle.style.setProperty('--vault-handle', `${90 + turns * 20}deg`);
    this.controller.audio.play('ui');
    await wait(1600);
    if (this.el.hidden) {
      this.busy = false;
      return;
    }
    const items = this.controller.buyVaultSpins(spins);
    if (!items || items.length === 0) {
      this.busy = false;
      this.phase = 'idle';
      this.resetDoor();
      setText(this.status, 'The Vault stayed shut.');
      this.update();
      return;
    }
    this.phase = 'open';
    this.door.classList.remove('vault-door--spinning');
    this.door.classList.add('vault-door--open');
    const interior = this.door.querySelector('.vault-interior-copy');
    if (interior) setText(interior as El, items.length === 1 ? 'Relic claimed' : `${items.length} relics claimed`);
    setText(this.status, 'The Vault opens…');
    await wait(700);
    this.phase = 'reveal';
    this.showReveal(items);
    this.busy = false;
    this.update();
  }

  private showReveal(items: Item[]): void {
    this.reveal.hidden = false;
    this.reveal.replaceChildren(
      h('h3', { class: 'shop-heading' }, [items.length === 1 ? 'Relic claimed' : `${items.length} relics claimed`]),
      h(
        'div',
        { class: 'vault-reveal-grid' },
        items.map((item, i) => {
          const rarity = RARITIES[item.rarity];
          const base = getItemBase(item.baseId);
          const set = item.setId ? getSetDef(item.setId) : undefined;
          const look = getGearLook(item.baseId);
          const swatch = h('span', { class: 'vault-loot-swatch', 'aria-hidden': 'true' });
          if (look) {
            swatch.style.background = `linear-gradient(145deg, ${look.primary}, ${look.secondary} 55%, ${look.glow ?? look.metal})`;
            swatch.style.setProperty('--trail-color', look.glow ?? look.secondary);
          }
          const card = h('article', { class: 'vault-loot-card', style: `--rarity: ${rarity.color}`, 'data-testid': `vault-loot-${i}` }, [
            swatch,
            h('div', { class: 'vault-loot-body' }, [
              h('span', { class: 'vault-loot-rarity' }, [rarity.label]),
              h('h4', {}, [itemName(item)]),
              h('p', {}, [set ? set.name : 'Vault relic']),
              h('p', { class: 'companion-lore' }, [look?.motif ?? base?.lore ?? '']),
            ]),
          ]);
          card.style.animationDelay = `${i * 120}ms`;
          return card;
        }),
      ),
    );
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
