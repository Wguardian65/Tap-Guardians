import { RARITIES, RARITY_INDEX, getItemBase, getSetDef } from '../content/equipment';
import { getGearLook } from '../content/gearLooks';
import { VAULT_PACKS, VAULT_SET_SPECS, type VaultSpinCount } from '../content/vaultCatalog';
import { formatNumber } from '../core/format';
import type { GameController } from '../game/GameController';
import type { VaultDrop } from '../simulation/GameSimulation';
import { h, icon, setText, type El } from './dom';
import { gearThumb } from './gearThumb';

type Phase = 'idle' | 'spinning' | 'open' | 'reveal';

const DOOR_SRC = `${import.meta.env.BASE_URL}assets/ui/relic-vault-door-cut.webp`;
const CHAMBER_SRC = `${import.meta.env.BASE_URL}assets/ui/relic-vault-chamber.webp`;

/**
 * Full-screen Relic Vault: painted vault door, spin the seal, unlock cosmetic looks.
 * Crystal costs stand in until real-money Relic Chests are enabled. Cosmetics only — no combat power.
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
          h('span', { class: 'vault-pack-label' }, [pack.label]),
          h('span', { class: 'vault-pack-blurb' }, [pack.blurb]),
          h('span', { class: 'vault-pack-cost' }, [`${pack.cost} crystals`]),
        ],
      );
      btn.addEventListener('click', () => void this.spin(pack.spins));
      this.packs.append(btn);
    }
    this.reveal = h('div', { class: 'vault-reveal', hidden: '', 'data-testid': 'vault-reveal' });
    this.catalog = h('div', { class: 'vault-catalog', 'data-testid': 'vault-catalog' });
    this.buildCatalog();

    const back = h('button', { class: 'screen-back vault-back', type: 'button', 'aria-label': 'Leave the Vault', 'data-testid': 'vault-back' }, [
      icon('close', 'icon icon--sm'),
      'Back',
    ]);
    back.addEventListener('click', () => this.close());

    const motes = h(
      'div',
      { class: 'vault-motes', 'aria-hidden': 'true' },
      Array.from({ length: 12 }, (_, i) => h('i', { class: `vault-mote vault-mote--${(i % 4) + 1}` })),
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
        h('div', { class: 'vault-body', 'data-scroll': '' }, [
          h('div', { class: 'vault-hero' }, [
            h('p', { class: 'vault-brand' }, ['Relic Vault']),
            h('p', { class: 'vault-tagline' }, [
              'Cosmetic looks above Divine — Ascendant, Primordial, Eternal, Absolute. No combat power.',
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
              `${VAULT_SET_SPECS.length} exclusive five-piece cosmetic sets. Wear them over normal gear in Equipment.`,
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
    this.refreshOwnedMarks();
  }

  private buildCatalog(): void {
    const order = ['absolute', 'eternal', 'primordial', 'ascendant'] as const;
    const sorted = [...VAULT_SET_SPECS].sort((a, b) => order.indexOf(a.vaultRarity) - order.indexOf(b.vaultRarity) || a.name.localeCompare(b.name));
    for (const set of sorted) {
      const rarity = RARITIES[RARITY_INDEX.get(set.vaultRarity)!];
      const pieces = h(
        'div',
        { class: 'vault-set-pieces' },
        (['weapon', 'helmet', 'armor', 'aura', 'attackEffect'] as const).map((slot) => {
          const piece = set.pieces[slot];
          return h('div', { class: 'vault-set-piece', title: piece.name, 'data-vault-piece': piece.id }, [
            gearThumb(piece.id, slot, {
              className: 'gear-thumb gear-thumb--vault',
              rarityColor: rarity.color,
              rarity: set.vaultRarity,
              eager: true,
            }),
            h('span', { class: 'vault-set-piece-name' }, [piece.name]),
          ]);
        }),
      );
      this.catalog.append(
        h('article', { class: 'vault-set-card', 'data-vault-set': set.id, 'data-rarity': set.vaultRarity }, [
          h('div', { class: 'vault-set-body' }, [
            h('div', { class: 'vault-set-head' }, [
              h('h4', {}, [set.name]),
              h('span', { class: 'vault-set-rarity', style: `color:${rarity.color};border-color:${rarity.color}` }, [rarity.label]),
            ]),
            h('p', { class: 'vault-set-look' }, [set.look]),
            pieces,
            h('p', { class: 'vault-set-meta' }, ['5 cosmetic pieces · no combat bonuses']),
          ]),
        ]),
      );
    }
  }

  private refreshOwnedMarks(): void {
    const owned = new Set(this.controller.sim.state.cosmetics.vaultLooks ?? []);
    for (const el of this.catalog.querySelectorAll<HTMLElement>('[data-vault-piece]')) {
      el.classList.toggle('vault-set-piece--owned', owned.has(el.dataset.vaultPiece ?? ''));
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
    const drops = this.controller.buyVaultSpins(spins);
    if (!drops || drops.length === 0) {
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
    this.showInteriorRelic(drops[0]!);
    const interior = this.door.querySelector('.vault-interior-copy');
    if (interior) setText(interior as El, drops.length === 1 ? 'A look answers' : `${drops.length} looks answer`);
    setText(this.status, 'The Vault opens…');
    this.controller.audio.play('discovery');
    await wait(820);
    this.phase = 'reveal';
    this.door.classList.add('vault-door--reveal');
    this.showReveal(drops);
    this.busy = false;
    this.update();
  }

  private showInteriorRelic(drop: VaultDrop): void {
    const host = this.door.querySelector('.vault-interior-relic');
    if (!host) return;
    const rarity = RARITIES[drop.rarity];
    const look = getGearLook(drop.baseId);
    const thumb = this.lootThumb(drop);
    host.replaceChildren(
      h('div', { class: 'vault-interior-medal', style: `--rarity: ${rarity.color}` }, [
        thumb,
        h('span', { class: 'vault-interior-name' }, [drop.name]),
        h('span', { class: 'vault-interior-rarity' }, [rarity.label]),
      ]),
    );
    if (look) (host.firstElementChild as HTMLElement | null)?.style.setProperty('--trail-color', look.glow ?? look.secondary);
  }

  private lootThumb(drop: VaultDrop): El {
    return gearThumb(drop.baseId, drop.slot, {
      className: 'gear-thumb gear-thumb--loot',
      rarityColor: RARITIES[drop.rarity].color,
      rarity: drop.rarity,
    });
  }

  private showReveal(drops: VaultDrop[]): void {
    this.reveal.hidden = false;
    const topRarity = Math.max(...drops.map((i) => i.rarity));
    const topLabel = RARITIES[topRarity]?.label ?? 'Vault';
    this.reveal.replaceChildren(
      h('div', { class: 'vault-reveal-banner' }, [
        h('p', { class: 'vault-reveal-kicker' }, ['Cosmetic unlocked']),
        h('h3', { class: 'vault-reveal-title' }, [drops.length === 1 ? `${topLabel} look` : `${drops.length} looks · ${topLabel}`]),
      ]),
      h(
        'div',
        { class: 'vault-reveal-grid' },
        drops.map((drop, i) => {
          const rarity = RARITIES[drop.rarity];
          const base = getItemBase(drop.baseId);
          const set = drop.setId ? getSetDef(drop.setId) : undefined;
          const look = getGearLook(drop.baseId);
          const card = h(
            'article',
            {
              class: `vault-loot-card vault-loot-card--${rarity.id}`,
              style: `--rarity: ${rarity.color}`,
              'data-testid': `vault-loot-${i}`,
            },
            [
              h('span', { class: 'vault-loot-flare', 'aria-hidden': 'true' }),
              this.lootThumb(drop),
              h('div', { class: 'vault-loot-body' }, [
                h('span', { class: 'vault-loot-rarity' }, [drop.duplicate ? `${rarity.label} · Duplicate` : rarity.label]),
                h('h4', {}, [drop.name]),
                h('p', { class: 'vault-loot-set' }, [set ? set.name : 'Vault look']),
                h('p', { class: 'vault-loot-motif' }, [
                  drop.duplicate
                    ? 'Already owned — +1 crystal returned.'
                    : (look?.motif ?? base?.lore ?? 'Cosmetic only — equip it from Equipment.'),
                ]),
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
