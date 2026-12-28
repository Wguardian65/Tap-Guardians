import { getCharacter, VAULT_GUARDIANS, type CharacterDef } from '../content/characters';
import { RARITIES, RARITY_INDEX } from '../content/equipment';
import { VAULT_PACKS, type VaultSpinCount } from '../content/vaultCatalog';
import { formatOdds, vaultOdds, VAULT_DUPLICATE_SIGILS, VAULT_PITY_EVERY } from '../content/vaultOdds';
import { VAULT_PIECE_LABEL, VAULT_SETS, ownedVaultPrizes, type VaultPrizeKind } from '../content/vaultPrizes';
import { BALANCE } from '../config/balance';
import { STORE_PRODUCTS } from '../content/storeProducts';
import { restoreButton, storeCard, type StoreCard } from './storeUi';
import { formatNumber } from '../core/format';
import type { GameController } from '../game/GameController';
import type { VaultDrop } from '../simulation/GameSimulation';
import { h, icon, setText, type El } from './dom';
import { paintGuardian } from './GuardiansPanel';

type Phase = 'idle' | 'spinning' | 'open' | 'reveal';

const DOOR_SRC = `${import.meta.env.BASE_URL}assets/ui/relic-vault-door-cut.webp`;
const CHAMBER_SRC = `${import.meta.env.BASE_URL}assets/ui/relic-vault-chamber.webp`;

/**
 * Paintings wait for the Vault's first opening: drawing a card downloads its Guardian's whole atlas (2-3 MB for the
 * Vault's dozen), which a new player's first load should not pay for.
 */
let vaultArtStarted = false;
const vaultArtWaiting: (() => void)[] = [];

function startVaultArt(): void {
  if (vaultArtStarted) return;
  vaultArtStarted = true;
  for (const paint of vaultArtWaiting.splice(0)) paint();
}

/** A Vault Guardian's painting in a small canvas, repainted until its art has downloaded. */
export function guardianArt(def: CharacterDef, className: string, w: number, hgt: number, now = false): HTMLCanvasElement {
  const canvas = h('canvas', { class: className, width: String(w), height: String(hgt), 'aria-hidden': 'true' }) as HTMLCanvasElement;
  let tries = 0;
  const paint = (): void => {
    if (paintGuardian(canvas, def) || ++tries > 40) return;
    window.setTimeout(paint, 300);
  };
  if (now || vaultArtStarted) paint();
  else vaultArtWaiting.push(paint);
  return canvas;
}

function vaultRarityOf(def: CharacterDef): number {
  return def.unlock.kind === 'vault' ? (RARITY_INDEX.get(def.unlock.rarity) ?? 0) : 0;
}

/** A set piece's painting: the aura or weapon art, or the slash trail. */
function pieceArt(kind: Exclude<VaultPrizeKind, 'guardian'>, id: string, className: string): El {
  const src =
    kind === 'trail' ? `${import.meta.env.BASE_URL}assets/fx/trails/${id}.webp` : `${import.meta.env.BASE_URL}assets/guardian/hd/gear/${id}.png`;
  return h('img', { class: `${className} vault-piece-art vault-piece-art--${kind}`, src, alt: '', draggable: 'false', loading: 'lazy', decoding: 'async' });
}

/** A prize's art: a Guardian painting or a set piece. */
function prizeArt(kind: VaultPrizeKind, id: string, className: string, w: number, hgt: number): El | '' {
  if (kind !== 'guardian') return pieceArt(kind, id, className);
  const def = getCharacter(id);
  return def ? guardianArt(def, className, w, hgt) : '';
}

const SET_BONUS_PCT = Math.round(BALANCE.guardians.vaultSetBonus * 1000) / 10;
const SET_CAP_PCT = Math.round(BALANCE.guardians.vaultSetBonusCap * 100);

/**
 * Full-screen Relic Vault: painted vault door, spin the seal, win Vault Guardians.
 * Crystal costs stand in until real-money Relic Chests are enabled. Looks only — no combat power.
 */
export class VaultOverlay {
  readonly el: El;
  private controller: GameController;
  private sigils: El;
  private status: El;
  private door: El;
  private doorArt: HTMLImageElement;
  private packs: El;
  private reveal: El;
  private catalog: El;
  private sets: El;
  private setSummary: El;
  private pity: El;
  private storeCards: StoreCard[] = [];
  private flash: El;
  private phase: Phase = 'idle';
  private busy = false;

  constructor(controller: GameController) {
    this.controller = controller;
    this.sigils = h('span', { class: 'vault-crystal-pill vault-sigil-pill', 'data-testid': 'vault-sigils' });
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
          h('span', { class: 'vault-pack-cost' }, [sigilText(pack.cost)]),
        ],
      );
      btn.addEventListener('click', () => void this.spin(pack.spins));
      this.packs.append(btn);
    }
    this.reveal = h('div', { class: 'vault-reveal', hidden: '', 'data-testid': 'vault-reveal' });
    this.catalog = h('div', { class: 'vault-catalog', 'data-testid': 'vault-catalog' });
    this.sets = h('div', { class: 'vault-sets', 'data-testid': 'vault-sets' });
    this.setSummary = h('p', { class: 'vault-section-copy', 'data-testid': 'vault-set-summary' });
    this.pity = h('p', { class: 'vault-pity', 'data-testid': 'vault-pity' });
    this.buildCatalog();
    this.buildSets();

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
        h('header', { class: 'screen-head vault-head' }, [back, h('h2', { class: 'screen-title vault-title-sr', id: 'vault-screen-title' }, ['Relic Vault']), this.sigils]),
        h('div', { class: 'vault-body', 'data-scroll': '' }, [
          h('div', { class: 'vault-hero' }, [
            h('p', { class: 'vault-brand' }, ['Relic Vault']),
            h('p', { class: 'vault-tagline' }, [
              `Guardians found nowhere else, and the auras, slash trails and weapons of ${VAULT_SETS.length} Vault sets. Complete a set for +${SET_BONUS_PCT}% damage.`,
            ]),
            h('div', { class: 'vault-stage' }, [
              h('img', { class: 'vault-stage-chamber', src: CHAMBER_SRC, alt: '', draggable: 'false', 'aria-hidden': 'true' }),
              this.door,
            ]),
            this.status,
            this.packs,
            this.pity,
            this.buildStore(),
            oddsPanel(),
          ]),
          this.reveal,
          h('section', { class: 'vault-collection' }, [
            h('h3', { class: 'vault-section-title' }, ['Vault Guardians']),
            h('p', { class: 'vault-section-copy' }, [
              `${VAULT_GUARDIANS.length} Guardians live in the Vault. Play as any you own from Equipment.`,
            ]),
            this.catalog,
          ]),
          h('section', { class: 'vault-collection' }, [
            h('h3', { class: 'vault-section-title' }, ['Vault sets']),
            this.setSummary,
            this.sets,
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
    startVaultArt();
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
    const sigils = this.controller.sim.state.vaultSigils;
    setText(this.sigils, sigilText(sigils));
    for (const pack of VAULT_PACKS) {
      const btn = this.packs.querySelector(`[data-spins="${pack.spins}"]`) as HTMLButtonElement | null;
      if (!btn) continue;
      const lock = this.controller.sim.vaultPackLockReason(pack.spins);
      btn.disabled = this.busy || lock !== null;
      const cost = btn.querySelector('.vault-pack-cost');
      if (cost) setText(cost as El, sigilText(pack.cost));
    }
    if (!this.busy) {
      const cheapest = Math.min(...VAULT_PACKS.map((p) => p.cost));
      setText(
        this.status,
        this.phase === 'reveal'
          ? 'Claimed. Spin again when you are ready.'
          : sigils < cheapest
            ? this.controller.store
              ? 'The Vault opens with Vault Sigils. Get some below, then choose a pack.'
              : 'The Vault opens with Vault Sigils, sold in the Tap Guardians iPhone app.'
            : 'Choose a pack. Spin the seal.',
      );
    }
    const left = this.controller.sim.vaultSpinsToGuarantee();
    setText(this.pity, left <= 1 ? 'Your next spin is guaranteed Eternal or better.' : `Eternal or better guaranteed within ${left} spins.`);
    const { sets, bonus } = this.controller.sim.vaultSetBonus();
    setText(
      this.setSummary,
      `Own a set's aura, slash trail and weapon to complete it: +${SET_BONUS_PCT}% damage each, up to +${SET_CAP_PCT}%. ${sets} of ${VAULT_SETS.length} complete · +${Math.round(bonus * 1000) / 10}% damage.`,
    );
    for (const c of this.storeCards) c.update();
    this.refreshOwnedMarks();
  }

  /** Sigil packs for real money: in the iPhone app only; the web says where to buy them. */
  private buildStore(): El {
    const toast = (message: string, tone: 'good' | 'warn'): void => this.controller.events.emit('toast', { message, tone });
    if (!this.controller.store) {
      return h('p', { class: 'vault-section-copy vault-store-note', 'data-testid': 'vault-store-note' }, [
        'Vault Sigils are sold in the Tap Guardians iPhone app, and some come from gift codes (Settings).',
      ]);
    }
    this.storeCards = STORE_PRODUCTS.filter((p) => p.kind === 'sigils').map((p) => storeCard(this.controller, p.id, toast));
    this.controller.store.onChange(() => {
      for (const c of this.storeCards) c.update();
      this.update();
    });
    return h('section', { class: 'vault-store', 'data-testid': 'vault-store' }, [
      h('h3', { class: 'vault-section-title' }, ['Get Vault Sigils']),
      h('div', { class: 'trail-list' }, this.storeCards.map((c) => c.el)),
      h('p', { class: 'vault-section-copy' }, [
        'Paid with your Apple Account. Sigils go to your signed-in Tap Guardians account and are kept in your cloud save.',
      ]),
      restoreButton(this.controller, toast),
    ]);
  }

  private buildSets(): void {
    const order = ['absolute', 'eternal', 'primordial', 'ascendant'];
    for (const set of [...VAULT_SETS].sort((a, b) => order.indexOf(a.rarity) - order.indexOf(b.rarity) || a.name.localeCompare(b.name))) {
      const rarity = RARITIES[RARITY_INDEX.get(set.rarity) ?? 0]!;
      const piece = (kind: Exclude<VaultPrizeKind, 'guardian'>, id: string): El =>
        h('figure', { class: 'vault-set-piece', 'data-vault-piece': id }, [pieceArt(kind, id, 'vault-set-piece-art'), h('figcaption', {}, [VAULT_PIECE_LABEL[kind]])]);
      this.sets.append(
        h('article', { class: 'vault-set-card vault-set-card--pieces', 'data-vault-set': set.id, 'data-rarity': set.rarity, style: `--rarity: ${rarity.color}` }, [
          h('div', { class: 'vault-set-body' }, [
            h('div', { class: 'vault-set-head' }, [
              h('h4', {}, [set.name]),
              h('span', { class: 'vault-set-rarity', style: `color:${rarity.color};border-color:${rarity.color}` }, [rarity.label]),
            ]),
            h('p', { class: 'vault-set-look' }, [set.look]),
            h('div', { class: 'vault-set-pieces' }, [piece('aura', set.aura), piece('trail', set.trail), piece('weapon', set.weapon)]),
            h('p', { class: 'vault-set-meta vault-set-done' }, [`Complete · +${SET_BONUS_PCT}% damage`]),
          ]),
        ]),
      );
    }
  }

  private buildCatalog(): void {
    const sorted = [...VAULT_GUARDIANS].sort((a, b) => vaultRarityOf(b) - vaultRarityOf(a) || a.name.localeCompare(b.name));
    for (const def of sorted) {
      const rarity = RARITIES[vaultRarityOf(def)];
      this.catalog.append(
        h('article', { class: 'vault-set-card vault-guardian-card', 'data-vault-guardian': def.id, 'data-rarity': rarity.id, style: `--rarity: ${rarity.color}` }, [
          guardianArt(def, 'vault-guardian-art', 150, 200),
          h('div', { class: 'vault-set-body' }, [
            h('div', { class: 'vault-set-head' }, [
              h('h4', {}, [def.name]),
              h('span', { class: 'vault-set-rarity', style: `color:${rarity.color};border-color:${rarity.color}` }, [rarity.label]),
            ]),
            h('p', { class: 'vault-set-look' }, [def.description]),
            h('p', { class: 'vault-set-meta vault-guardian-owned' }, ['Owned']),
          ]),
        ]),
      );
    }
  }

  private refreshOwnedMarks(): void {
    const owned = new Set(this.controller.sim.state.cosmetics.guardians ?? []);
    for (const el of this.catalog.querySelectorAll<HTMLElement>('[data-vault-guardian]')) {
      el.classList.toggle('vault-guardian-card--owned', owned.has(el.dataset.vaultGuardian ?? ''));
    }
    const prizes = ownedVaultPrizes(this.controller.sim.state.cosmetics);
    for (const el of this.sets.querySelectorAll<HTMLElement>('[data-vault-piece]')) {
      el.classList.toggle('vault-set-piece--owned', prizes.has(el.dataset.vaultPiece ?? ''));
    }
    for (const set of VAULT_SETS) {
      const card = this.sets.querySelector<HTMLElement>(`[data-vault-set="${set.id}"]`);
      card?.classList.toggle('vault-set-card--complete', prizes.has(set.aura) && prizes.has(set.trail) && prizes.has(set.weapon));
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
    if (interior) setText(interior as El, drops.length === 1 ? 'A relic answers' : `${drops.length} relics answer`);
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
    host.replaceChildren(
      h('div', { class: 'vault-interior-medal', style: `--rarity: ${rarity.color}` }, [
        prizeArt(drop.kind, drop.id, 'vault-interior-art', 120, 160),
        h('span', { class: 'vault-interior-name' }, [drop.name]),
        h('span', { class: 'vault-interior-rarity' }, [rarity.label]),
      ]),
    );
  }

  private showReveal(drops: VaultDrop[]): void {
    this.reveal.hidden = false;
    const topRarity = Math.max(...drops.map((i) => i.rarity));
    const topLabel = RARITIES[topRarity]?.label ?? 'Vault';
    this.reveal.replaceChildren(
      h('div', { class: 'vault-reveal-banner' }, [
        h('p', { class: 'vault-reveal-kicker' }, ['From the Vault']),
        h('h3', { class: 'vault-reveal-title' }, [drops.length === 1 ? `${topLabel} ${drops[0]!.kind === 'guardian' ? 'Guardian' : VAULT_PIECE_LABEL[drops[0]!.kind as Exclude<VaultPrizeKind, 'guardian'>]}` : `${drops.length} relics · best ${topLabel}`]),
      ]),
      h(
        'div',
        { class: 'vault-reveal-grid' },
        drops.map((drop, i) => {
          const rarity = RARITIES[drop.rarity];
          const def = drop.kind === 'guardian' ? getCharacter(drop.id) : undefined;
          const set = drop.kind === 'guardian' ? undefined : VAULT_SETS.find((x) => x.aura === drop.id || x.trail === drop.id || x.weapon === drop.id);
          const kindLabel = drop.kind === 'guardian' ? 'Guardian' : VAULT_PIECE_LABEL[drop.kind];
          const card = h(
            'article',
            {
              class: `vault-loot-card vault-loot-card--${rarity.id}`,
              style: `--rarity: ${rarity.color}`,
              'data-testid': `vault-loot-${i}`,
              'data-kind': drop.kind,
            },
            [
              h('span', { class: 'vault-loot-flare', 'aria-hidden': 'true' }),
              prizeArt(drop.kind, drop.id, 'vault-loot-art', 96, 128),
              h('div', { class: 'vault-loot-body' }, [
                h('span', { class: 'vault-loot-rarity' }, [
                  `${rarity.label} ${kindLabel}${drop.duplicate ? ' · Duplicate' : ''}${drop.guaranteed ? ' · Guaranteed' : ''}`,
                ]),
                h('h4', {}, [drop.name]),
                h('p', { class: 'vault-loot-set' }, [def?.title ?? (set ? `${set.name} set` : 'Vault relic')]),
                h('p', { class: 'vault-loot-motif' }, [
                  drop.duplicate
                    ? `Already yours: +${sigilText(drop.refund)} back.`
                    : drop.kind === 'guardian'
                      ? 'Play as them from Equipment.'
                      : drop.kind === 'trail'
                        ? 'Equip it in the Shop under Looks.'
                        : 'Wear it in the Shop under Exclusive.',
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

function sigilText(n: number): string {
  return `${formatNumber(n)} ${n === 1 ? 'sigil' : 'sigils'}`;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** The published odds, shown under the packs before any spin: per rarity at a glance, every prize when opened. */
function oddsPanel(): El {
  const rows = vaultOdds();
  const summary = rows.map((r) => `${RARITIES[RARITY_INDEX.get(r.rarity) ?? 0]!.label} ${formatOdds(r.chance)}`).join(' · ');
  return h('details', { class: 'vault-odds', 'data-testid': 'vault-odds' }, [
    h('summary', { class: 'vault-odds__summary' }, [h('strong', {}, ['Odds per spin']), h('span', { 'data-testid': 'vault-odds-summary' }, [summary])]),
    h('div', { class: 'vault-odds__body' }, [
      h('p', {}, [
        `Each spin first rolls a rarity with the odds below, then one prize of that rarity (a Guardian or a set's aura, slash trail or weapon), each equally likely. A prize you already own pays back ${VAULT_DUPLICATE_SIGILS} Vault Sigils instead. The odds are the same for every pack and every spin, with one guarantee: if ${VAULT_PITY_EVERY - 1} spins in a row give nothing Eternal or better, the next spin is Eternal or Absolute (in the same proportion as their odds below).`,
      ]),
      ...rows.map((r) => {
        const rarity = RARITIES[RARITY_INDEX.get(r.rarity) ?? 0]!;
        return h('div', { class: 'vault-odds__group', style: `--rarity: ${rarity.color}` }, [
          h('div', { class: 'vault-odds__head' }, [h('span', {}, [rarity.label]), h('strong', {}, [formatOdds(r.chance)])]),
          h(
            'ul',
            { class: 'vault-odds__list' },
            r.prizes.map((g) => h('li', {}, [h('span', {}, [`${g.name} (${g.label})`]), h('span', {}, [formatOdds(g.chance)])])),
          ),
        ]);
      }),
    ]),
  ]);
}
