import { RARITIES, RARITY_INDEX, SLOT_INFO, getItemBase, getSetDef } from '../content/equipment';
import { getGearLook } from '../content/gearLooks';
import { VAULT_PACKS, VAULT_SET_SPECS, type VaultSpinCount } from '../content/vaultCatalog';
import { formatBonus, STAT_INFO } from '../content/stats';
import { formatNumber } from '../core/format';
import type { GameController } from '../game/GameController';
import { gearHdUrl, hasPaintedGear } from '../rendering/art/gearHd';
import { itemName } from '../systems/equipment';
import type { Item } from '../simulation/state';
import { h, icon, setText, type El } from './dom';

type Phase = 'idle' | 'spinning' | 'open' | 'reveal';

const DOOR_SRC = '/assets/ui/relic-vault-door-cut.webp';
const CHAMBER_SRC = '/assets/ui/relic-vault-chamber.webp';

/**
 * Full-screen Relic Vault: painted vault door, spin the seal, open, reveal Vault-rarity gear.
 * Crystal costs stand in until real-money Relic Chests are enabled.
 */
export class VaultOverlay {
  readonly el: El;
  private controller: GameController;
  private crystals: El;
  private status: El;
  private door: El;
  private doorArt: HTMLImageElement;
  private packs: El;
  private reveal: El;
  private catalog: El;
  private flash: El;
  private phase: Phase = 'idle';
  private busy = false;

  constructor(controller: GameController) {
    this.controller = controller;
    this.crystals = h('span', { class: 'vault-crystal-pill', 'data-testid': 'vault-crystals' });
    this.status = h('p', { class: 'vault-status', 'data-testid': 'vault-status' });
    this.flash = h('div', { class: 'vault-flash', 'aria-hidden': 'true' });

    this.doorArt = h('img', {
      class: 'vault-door-art',
      src: DOOR_SRC,
      alt: '',
      draggable: 'false',
      'aria-hidden': 'true',
    }) as HTMLImageElement;

    this.door = h('div', { class: 'vault-door', 'data-testid': 'vault-door' }, [
      h('div', { class: 'vault-door-face' }, [
        this.doorArt,
        h('div', { class: 'vault-door-shine', 'aria-hidden': 'true' }),
      ]),
      h('div', { class: 'vault-interior', 'aria-hidden': 'true' }, [
        h('div', { class: 'vault-glow' }),
        h('div', { class: 'vault-beam', 'aria-hidden': 'true' }),
        h('div', { class: 'vault-beam vault-beam--late', 'aria-hidden': 'true' }),
        h('div', { class: 'vault-interior-relic', 'data-testid': 'vault-interior-relic' }),
        h('p', { class: 'vault-interior-copy' }, ['Sealed above Divine']),
      ]),
    ]);

    this.packs = h('div', { class: 'vault-packs', 'data-testid': 'vault-packs' });
    for (const pack of VAULT_PACKS) {
      const featured = pack.spins === 5;
      const btn = h(
        'button',
        {
          class: featured ? 'vault-pack-btn vault-pack-btn--featured' : 'vault-pack-btn',
          type: 'button',
          'data-spins': String(pack.spins),
          'data-testid': `vault-pack-${pack.spins}`,
        },
        [
          featured ? h('span', { class: 'vault-pack-tag' }, ['Best rate']) : h('span', { class: 'vault-pack-tag vault-pack-tag--empty' }, ['\u00a0']),
          h('span', { class: 'vault-pack-count' }, [String(pack.spins)]),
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

    const back = h('button', { class: 'screen-back vault-back', type: 'button', 'aria-label': 'Leave the Vault', 'data-testid': 'vault-back' }, [
      icon('close', 'icon icon--sm'),
      h('span', {}, ['Leave']),
    ]) as HTMLButtonElement;
    back.addEventListener('click', () => this.close());

    const motes = h(
      'div',
      { class: 'vault-motes', 'aria-hidden': 'true' },
      Array.from({ length: 12 }, (_, i) => h('span', { class: `vault-mote vault-mote--${(i % 4) + 1}` })),
    );

    this.el = h(
      'section',
      { class: 'screen vault-screen', hidden: '', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'vault-screen-title', 'data-testid': 'vault-modal' },
      [
        this.flash,
        h('div', { class: 'vault-atmosphere', 'aria-hidden': 'true' }, [
          h('img', { class: 'vault-chamber-bg', src: CHAMBER_SRC, alt: '', draggable: 'false' }),
          h('div', { class: 'vault-haze vault-haze--top' }),
          h('div', { class: 'vault-haze vault-haze--floor' }),
          motes,
        ]),
        h('header', { class: 'screen-head vault-head' }, [back, h('h2', { class: 'screen-title vault-title-sr', id: 'vault-screen-title' }, ['Relic Vault']), this.crystals]),
        h('div', { class: 'vault-body' }, [
          h('div', { class: 'vault-hero' }, [
            h('p', { class: 'vault-brand' }, ['Relic Vault']),
            h('p', { class: 'vault-tagline' }, [
              'Exclusive sets above Divine — Ascendant, Primordial, Eternal, Absolute.',
            ]),
            h('div', { class: 'vault-stage' }, [
              h('img', { class: 'vault-stage-chamber', src: CHAMBER_SRC, alt: '', draggable: 'false', 'aria-hidden': 'true' }),
              this.door,
            ]),
            this.status,
            this.packs,
          ]),
          this.reveal,
          h('section', { class: 'vault-collection' }, [
            h('h3', { class: 'vault-section-title' }, ['Vault Collection']),
            h('p', { class: 'vault-section-copy' }, [
              `${VAULT_SET_SPECS.length} exclusive five-piece sets. Never drop outside the Vault.`,
            ]),
            this.catalog,
          ]),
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
    this.flash.classList.remove('vault-flash--burst');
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
      setText(this.status, this.phase === 'reveal' ? 'Claimed. Spin again when you are ready.' : 'Choose a pack. Spin the seal.');
    }
  }

  private buildCatalog(): void {
    const order = ['absolute', 'eternal', 'primordial', 'ascendant'] as const;
    const sorted = [...VAULT_SET_SPECS].sort((a, b) => order.indexOf(a.vaultRarity) - order.indexOf(b.vaultRarity) || a.name.localeCompare(b.name));
    for (const set of sorted) {
      const rarity = RARITIES[RARITY_INDEX.get(set.vaultRarity)!];
      const bonuses = set.bonuses.map((b) => `${formatBonus(b.stat, b.value)} ${STAT_INFO[b.stat].label}`).join(' · ');
      const swatch = h('span', { class: 'vault-set-swatch', 'aria-hidden': 'true' });
      swatch.style.background = `linear-gradient(145deg, ${set.palette.primary}, ${set.palette.secondary} 52%, ${set.palette.glow})`;
      swatch.style.setProperty('--set-glow', set.palette.glow);
      this.catalog.append(
        h('article', { class: 'vault-set-card', 'data-vault-set': set.id, 'data-rarity': set.vaultRarity }, [
          swatch,
          h('div', { class: 'vault-set-body' }, [
            h('div', { class: 'vault-set-head' }, [
              h('h4', {}, [set.name]),
              h('span', { class: 'vault-set-rarity', style: `color:${rarity.color};border-color:${rarity.color}` }, [rarity.label]),
            ]),
            h('p', { class: 'vault-set-look' }, [set.look]),
            h('p', { class: 'vault-set-meta' }, [`5 pieces · ${bonuses}`]),
          ]),
        ]),
      );
    }
  }

  private resetDoor(): void {
    this.door.classList.remove('vault-door--spinning', 'vault-door--open', 'vault-door--reveal');
    this.doorArt.style.removeProperty('--vault-spin');
    const relic = this.door.querySelector('.vault-interior-relic');
    if (relic) relic.replaceChildren();
    const copy = this.door.querySelector('.vault-interior-copy');
    if (copy) setText(copy as El, 'Sealed above Divine');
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
    this.flash.classList.remove('vault-flash--burst');
    this.resetDoor();
    this.update();
    setText(this.status, 'The seal turns…');
    this.door.classList.add('vault-door--spinning');
    const turns = 5 + Math.floor(Math.random() * 3);
    this.doorArt.style.setProperty('--vault-spin', `${turns * 360}deg`);
    this.controller.audio.play('ui');
    await wait(1850);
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
    this.flash.classList.add('vault-flash--burst');
    this.showInteriorRelic(items[0]!);
    const interior = this.door.querySelector('.vault-interior-copy');
    if (interior) setText(interior as El, items.length === 1 ? 'A relic answers' : `${items.length} relics answer`);
    setText(this.status, 'The Vault opens…');
    this.controller.audio.play('discovery');
    await wait(820);
    this.phase = 'reveal';
    this.door.classList.add('vault-door--reveal');
    this.showReveal(items);
    this.busy = false;
    this.update();
  }

  private showInteriorRelic(item: Item): void {
    const host = this.door.querySelector('.vault-interior-relic');
    if (!host) return;
    const rarity = RARITIES[item.rarity];
    const look = getGearLook(item.baseId);
    const thumb = this.lootThumb(item);
    host.replaceChildren(
      h('div', { class: 'vault-interior-medal', style: `--rarity: ${rarity.color}` }, [
        thumb,
        h('span', { class: 'vault-interior-name' }, [itemName(item)]),
        h('span', { class: 'vault-interior-rarity' }, [rarity.label]),
      ]),
    );
    if (look) (host.firstElementChild as HTMLElement | null)?.style.setProperty('--trail-color', look.glow ?? look.secondary);
  }

  private lootThumb(item: Item): El {
    const rarity = RARITIES[item.rarity];
    const look = getGearLook(item.baseId);
    const slotIcon = SLOT_INFO[item.slot]?.icon ?? 'sword';
    if (hasPaintedGear(item.baseId)) {
      const img = h('img', {
        class: 'vault-loot-art',
        src: gearHdUrl(item.baseId),
        alt: '',
        draggable: 'false',
      });
      return h('span', { class: 'vault-loot-swatch vault-loot-swatch--art', style: `--rarity: ${rarity.color}`, 'aria-hidden': 'true' }, [img]);
    }
    const swatch = h('span', { class: 'vault-loot-swatch', style: `--rarity: ${rarity.color}`, 'aria-hidden': 'true' }, [
      h('span', { class: 'vault-loot-swatch-glow' }),
      h('span', { class: 'vault-loot-gem' }),
      icon(slotIcon, 'icon vault-loot-icon'),
    ]);
    if (look) {
      swatch.style.background = `linear-gradient(145deg, ${look.primary}, ${look.secondary} 55%, ${look.glow ?? look.metal})`;
      swatch.style.setProperty('--trail-color', look.glow ?? look.secondary);
    }
    return swatch;
  }

  private showReveal(items: Item[]): void {
    this.reveal.hidden = false;
    const topRarity = Math.max(...items.map((i) => i.rarity));
    const topLabel = RARITIES[topRarity]?.label ?? 'Vault';
    this.reveal.replaceChildren(
      h('div', { class: 'vault-reveal-banner' }, [
        h('p', { class: 'vault-reveal-kicker' }, ['From the Vault']),
        h('h3', { class: 'vault-reveal-title' }, [items.length === 1 ? `${topLabel} relic` : `${items.length} relics · ${topLabel}`]),
      ]),
      h(
        'div',
        { class: 'vault-reveal-grid' },
        items.map((item, i) => {
          const rarity = RARITIES[item.rarity];
          const base = getItemBase(item.baseId);
          const set = item.setId ? getSetDef(item.setId) : undefined;
          const look = getGearLook(item.baseId);
          const card = h(
            'article',
            {
              class: `vault-loot-card vault-loot-card--${rarity.id}`,
              style: `--rarity: ${rarity.color}`,
              'data-testid': `vault-loot-${i}`,
            },
            [
              h('span', { class: 'vault-loot-flare', 'aria-hidden': 'true' }),
              this.lootThumb(item),
              h('div', { class: 'vault-loot-body' }, [
                h('span', { class: 'vault-loot-rarity' }, [rarity.label]),
                h('h4', {}, [itemName(item)]),
                h('p', { class: 'vault-loot-set' }, [set ? set.name : 'Vault relic']),
                h('p', { class: 'vault-loot-motif' }, [look?.motif ?? base?.lore ?? '']),
              ]),
            ],
          );
          card.style.animationDelay = `${120 + i * 140}ms`;
          return card;
        }),
      ),
    );
    this.reveal.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
