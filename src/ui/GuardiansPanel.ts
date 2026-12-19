import { BALANCE } from '../config/balance';
import { CHARACTERS, STARTERS, unlockLabel, type CharacterDef } from '../content/characters';
import { RARITIES, RARITY_INDEX } from '../content/equipment';
import { ROLE_LABEL, guardianKit } from '../content/arena';
import { getExclusiveCosmetic } from '../content/cosmetics';
import { getTitleDef } from '../content/titles';
import type { GameController } from '../game/GameController';
import { drawGuardianDoll, loadoutForGuardian } from '../rendering/art/guardianArt';
import { h, setText, type El } from './dom';

const GROUPS: { id: string; title: string; blurb: string; test: (c: CharacterDef) => boolean }[] = [
  { id: 'starter', title: 'Starters', blurb: 'The three who answer the first call.', test: (c) => c.unlock.kind === 'starter' },
  {
    id: 'earned',
    title: 'Campaign',
    blurb: 'Join you as you push deeper, Rebirth and fell bosses.',
    test: (c) => ['stage', 'rebirth', 'bosses'].includes(c.unlock.kind),
  },
  { id: 'arena', title: 'Arena', blurb: 'Gladiators who only follow a champion. Climb the leagues.', test: (c) => c.unlock.kind === 'arena' },
  { id: 'tower', title: 'Towers', blurb: 'Waiting on the high floors.', test: (c) => c.unlock.kind === 'tower' || c.unlock.kind === 'towerFloor' },
  { id: 'rift', title: 'Rift Runs', blurb: 'Found deep in the Rift, by those who make it back.', test: (c) => c.unlock.kind === 'rift' },
  {
    id: 'hunts',
    title: 'Corruption & Bestiary',
    blurb: 'For those who hunt the corrupted realms and fill the Bestiary.',
    test: (c) => c.unlock.kind === 'seals' || c.unlock.kind === 'bestiary',
  },
  { id: 'vault', title: 'Relic Vault', blurb: 'Only the Vault holds these. Looks only: no extra power.', test: (c) => c.unlock.kind === 'vault' },
];

function hex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

/**
 * Full-body painting of a Guardian filling a small canvas (the doll layout leaves room for gear, which Guardians no
 * longer wear, so the figure is enlarged about its feet). Returns false while its painting is still downloading.
 */
export function paintGuardian(canvas: HTMLCanvasElement, def: CharacterDef): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return true;
  const w = canvas.width;
  const hgt = canvas.height;
  ctx.clearRect(0, 0, w, hgt);
  ctx.save();
  const k = 1.3;
  const feet = hgt * 0.92;
  ctx.translate(w / 2, hgt * 0.97);
  ctx.scale(k, k);
  ctx.translate(-w / 2, -feet);
  const drawn = drawGuardianDoll(ctx, hgt, loadoutForGuardian(def));
  ctx.restore();
  return drawn;
}

/** Repaints canvases whose Guardian art had not arrived yet, until all are drawn or the view closes. */
class PaintQueue {
  private pending = new Map<HTMLCanvasElement, CharacterDef>();
  private timer = 0;

  paint(canvas: HTMLCanvasElement, def: CharacterDef): void {
    if (paintGuardian(canvas, def)) this.pending.delete(canvas);
    else this.pending.set(canvas, def);
    this.schedule();
  }

  clear(): void {
    this.pending.clear();
    window.clearTimeout(this.timer);
    this.timer = 0;
  }

  private schedule(): void {
    if (this.timer || this.pending.size === 0) return;
    this.timer = window.setTimeout(() => {
      this.timer = 0;
      for (const [canvas, def] of [...this.pending]) {
        if (!canvas.isConnected) this.pending.delete(canvas);
        else if (paintGuardian(canvas, def)) this.pending.delete(canvas);
      }
      this.schedule();
    }, 350);
  }
}

/**
 * The Guardians page: every Guardian in the game, which ones the player owns, how to earn the rest, and a button to
 * play as any owned one.
 */
export class GuardiansPanel {
  readonly el: El;
  private readonly controller: GameController;
  private readonly painter = new PaintQueue();
  private readonly cards = new Map<string, { card: El; status: El; action: HTMLButtonElement; canvas: HTMLCanvasElement; stars: El }>();
  private key = '';
  private readonly milestones: El;
  private milestoneKey = '';

  constructor(controller: GameController) {
    this.controller = controller;
    this.milestones = h('div', { class: 'guardian-milestones', 'data-testid': 'guardian-milestones' });
    this.el = h('div', { class: 'guardians-page', 'data-testid': 'guardians-panel' }, [
      h('p', { class: 'panel-intro' }, [
        'Pick who fights for you. In the main game every Guardian is a look only: your gear, levels and companions decide your power. In the Arena each one fights with a kit of its own.',
      ]),
      h('section', { class: 'guardians-group' }, [
        h('h3', { class: 'sub-head' }, ['Collection']),
        h('p', { class: 'guardians-group-blurb' }, ['Rewards for every ten Guardians you own.']),
        this.milestones,
      ]),
      ...GROUPS.filter((group) => CHARACTERS.some(group.test)).map((group) =>
        h('section', { class: 'guardians-group', 'data-group': group.id }, [
          h('h3', { class: 'sub-head' }, [group.title]),
          h('p', { class: 'guardians-group-blurb' }, [group.blurb]),
          h('div', { class: 'guardians-grid' }, CHARACTERS.filter(group.test).map((def) => this.buildCard(def))),
        ]),
      ),
    ]);
    this.el.addEventListener('click', (e) => {
      const claim = (e.target as El).closest<HTMLButtonElement>('button[data-milestone]');
      if (claim && !claim.disabled) {
        const got = this.controller.sim.claimGuardianMilestone(Number(claim.dataset.milestone));
        if (got !== null) {
          this.controller.audio.play('ui');
          this.milestoneKey = '';
          this.update();
        }
        return;
      }
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-play]');
      if (!btn || btn.disabled) return;
      if (this.controller.chooseCharacter(btn.dataset.play ?? '')) this.update();
    });
  }

  private buildCard(def: CharacterDef): El {
    const canvas = h('canvas', { class: 'guardian-card-art', width: '180', height: '230', 'aria-hidden': 'true' }) as HTMLCanvasElement;
    const status = h('span', { class: 'guardian-card-status' });
    const stars = h('span', { class: 'guardian-stars', 'data-testid': `guardian-stars-${def.id}` });
    const action = h('button', { type: 'button', class: 'mini-btn mini-btn--primary', 'data-play': def.id, 'data-testid': `guardian-play-${def.id}` }, ['Play']) as HTMLButtonElement;
    const rarity = def.unlock.kind === 'vault' ? RARITIES[RARITY_INDEX.get(def.unlock.rarity) ?? 0] : null;
    const kit = guardianKit(def.id);
    const kitInfo = h('details', { class: 'guardian-card-kit', 'data-testid': `guardian-kit-${def.id}` }, [
      h('summary', {}, [`Arena: ${ROLE_LABEL[kit.role]} · ${kit.ult.name}`]),
      h('p', {}, [h('strong', {}, [`${kit.passive.name}. `]), kit.passive.text]),
      h('p', {}, [h('strong', {}, [`Ultimate: ${kit.ult.name}. `]), kit.ult.text]),
    ]);
    const card = h(
      'article',
      { class: 'guardian-card', style: `--accent: ${hex(def.accent)}`, 'data-guardian': def.id, 'data-testid': `guardian-card-${def.id}` },
      [
        h('div', { class: 'guardian-card-stage' }, [canvas]),
        h('div', { class: 'guardian-card-body' }, [
          h('h4', { class: 'guardian-card-name' }, [def.name]),
          h('p', { class: 'guardian-card-title' }, [def.title]),
          rarity ? h('span', { class: 'guardian-card-rarity', style: `color:${rarity.color};border-color:${rarity.color}` }, [rarity.label]) : '',
          stars,
          status,
          action,
          kitInfo,
        ]),
      ],
    );
    this.cards.set(def.id, { card, status, action, canvas, stars });
    return card;
  }

  /** Paints every card; called when the page opens. */
  open(): void {
    this.key = '';
    for (const def of CHARACTERS) {
      const parts = this.cards.get(def.id);
      if (parts) this.painter.paint(parts.canvas, def);
    }
    this.update();
  }

  close(): void {
    this.painter.clear();
  }

  headline(): string {
    return `${this.controller.sim.ownedGuardians().length} of ${CHARACTERS.length} Guardians`;
  }

  /** "12 / 38": owned of every free (or every Vault) Guardian. */
  private groupProgress(need: 'free' | 'vault'): string {
    const group = CHARACTERS.filter((c) => (need === 'vault') === (c.unlock.kind === 'vault'));
    const owned = new Set(this.controller.sim.ownedGuardians().map((c) => c.id));
    return `${group.filter((c) => owned.has(c.id)).length} / ${group.length}`;
  }

  private renderMilestones(owned: number): void {
    const list = this.controller.sim.guardianMilestoneStatus();
    const key = `${owned}|${list.map((m) => `${m.claimed ? 1 : 0}${m.ready ? 1 : 0}`).join('')}`;
    if (key === this.milestoneKey) return;
    this.milestoneKey = key;
    this.milestones.replaceChildren(
      ...list.map((m) => {
        const extras = [`${m.crystals} Realm Crystals`];
        if (m.title) extras.push(`title “${getTitleDef(m.title)?.name ?? m.title}”`);
        if (m.cosmetic) extras.push(getExclusiveCosmetic(m.cosmetic)?.name ?? m.cosmetic);
        const btn = h(
          'button',
          {
            type: 'button',
            class: `mini-btn${m.ready ? ' mini-btn--primary' : ''}`,
            'data-milestone': String(m.count),
            'data-testid': `guardian-milestone-${m.count}`,
          },
          [m.claimed ? 'Claimed' : m.ready ? 'Claim' : m.need ? this.groupProgress(m.need) : `${Math.min(owned, m.count)} / ${m.count}`],
        ) as HTMLButtonElement;
        btn.disabled = !m.ready;
        return h('div', { class: `guardian-milestone${m.claimed ? ' guardian-milestone--done' : ''}${m.ready ? ' guardian-milestone--ready' : ''}` }, [
          h('div', { class: 'guardian-milestone-text' }, [h('strong', {}, [m.label]), h('span', {}, [extras.join(' · ')])]),
          btn,
        ]);
      }),
    );
  }

  update(): void {
    const owned = new Set(this.controller.sim.ownedGuardians().map((c) => c.id));
    this.renderMilestones(owned.size);
    const current = this.controller.character;
    const sim = this.controller.sim;
    const starKey = CHARACTERS.map((c) => sim.guardianStarCount(c.id)).join('');
    const key = `${[...owned].join(',')}|${current}|${starKey}`;
    if (key === this.key) return;
    this.key = key;
    for (const def of CHARACTERS) {
      const parts = this.cards.get(def.id);
      if (!parts) continue;
      const has = owned.has(def.id);
      const playing = current === def.id;
      parts.card.classList.toggle('guardian-card--locked', !has);
      parts.card.classList.toggle('guardian-card--playing', playing);
      setText(parts.status, playing ? 'Fighting for you' : has ? 'Ready' : unlockLabel(def));
      parts.action.hidden = !has || playing;
      const count = sim.guardianStarCount(def.id);
      const next = sim.guardianNextStar(def.id);
      const max = BALANCE.guardianStars.max;
      parts.stars.hidden = !has;
      parts.card.dataset.stars = String(count);
      parts.stars.setAttribute('aria-label', `${count} of ${max} stars`);
      parts.stars.title = next
        ? `${count} of ${max} stars, +${Math.round(count * BALANCE.guardianStars.goldPerStar * 100)}% gold while fighting. Next star at ${next.need.toLocaleString('en-US')} monsters defeated (${next.kills.toLocaleString('en-US')} so far).`
        : `${count} of ${max} stars, +${Math.round(count * BALANCE.guardianStars.goldPerStar * 100)}% gold while fighting.`;
      parts.stars.replaceChildren(
        ...Array.from({ length: max }, (_, i) => h('i', { class: `guardian-star${i < count ? ' guardian-star--on' : ''}`, 'aria-hidden': 'true' })),
        ...(next && playing ? [h('span', { class: 'guardian-star-next' }, [`${Math.floor((next.kills / next.need) * 100)}%`])] : []),
      );
    }
  }
}

/**
 * Day one: the player picks one of the three starters. The other two join later; everyone else is earned or found
 * in the Vault.
 */
export class StarterPicker {
  readonly modal: El;
  private readonly controller: GameController;
  private readonly painter = new PaintQueue();
  private readonly onPicked: () => void;
  private chosen: string = STARTERS[0].id;
  private readonly cards: El;
  private readonly confirm: HTMLButtonElement;

  constructor(controller: GameController, onPicked: () => void) {
    this.controller = controller;
    this.onPicked = onPicked;
    this.cards = h(
      'div',
      { class: 'starter-cards', role: 'radiogroup', 'aria-label': 'Starter Guardians' },
      STARTERS.map((def) => {
        const canvas = h('canvas', { class: 'starter-art', width: '200', height: '260', 'aria-hidden': 'true' }) as HTMLCanvasElement;
        const card = h(
          'button',
          {
            type: 'button',
            class: 'starter-card',
            role: 'radio',
            style: `--accent: ${hex(def.accent)}`,
            'data-starter': def.id,
            'data-testid': `starter-${def.id}`,
          },
          [
            h('span', { class: 'starter-stage' }, [canvas]),
            h('span', { class: 'starter-name' }, [def.name]),
            h('span', { class: 'starter-title' }, [def.title]),
          ],
        );
        (card as El & { canvas?: HTMLCanvasElement }).canvas = canvas;
        return card;
      }),
    );
    this.confirm = h('button', { type: 'button', class: 'buy-btn buy-btn--ready', 'data-testid': 'starter-confirm' }, ['Choose']) as HTMLButtonElement;
    const blurb = h('p', { class: 'starter-blurb', 'aria-live': 'polite', 'data-testid': 'starter-blurb' });
    const dialog = h('div', { class: 'dialog dialog--starter', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'starter-heading' }, [
      h('div', { class: 'dialog-head' }, [h('h2', { id: 'starter-heading' }, ['Choose your Guardian']), h('span')]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [
        h('p', { class: 'setting-hint' }, ['The other two join you later. Many more are earned in battle or found in the Relic Vault.']),
        this.cards,
        blurb,
      ]),
      h('div', { class: 'dialog-actions' }, [this.confirm]),
    ]);
    this.modal = h('div', { class: 'modal modal--starter', hidden: '', 'data-testid': 'starter-modal' }, [dialog]);
    this.modal.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.cards.addEventListener('click', (e) => {
      const card = (e.target as El).closest<HTMLElement>('[data-starter]');
      if (card) this.select(card.dataset.starter ?? '', blurb);
    });
    this.confirm.addEventListener('click', () => {
      if (!this.controller.chooseStarter(this.chosen)) return;
      this.close();
      this.onPicked();
    });
    this.select(this.chosen, blurb);
  }

  get isOpen(): boolean {
    return !this.modal.hidden;
  }

  private select(id: string, blurb: El): void {
    const def = STARTERS.find((c) => c.id === id);
    if (!def) return;
    this.chosen = id;
    for (const card of this.cards.querySelectorAll<HTMLElement>('[data-starter]')) {
      const on = card.dataset.starter === id;
      card.classList.toggle('starter-card--chosen', on);
      card.setAttribute('aria-checked', String(on));
    }
    setText(blurb, def.description);
    setText(this.confirm, `Choose ${def.name}`);
  }

  open(): void {
    this.modal.hidden = false;
    for (const card of this.cards.querySelectorAll<HTMLElement>('[data-starter]')) {
      const def = STARTERS.find((c) => c.id === card.dataset.starter);
      const canvas = (card as El & { canvas?: HTMLCanvasElement }).canvas;
      if (def && canvas) this.painter.paint(canvas, def);
    }
    this.confirm.focus({ preventScroll: true });
  }

  close(): void {
    this.modal.hidden = true;
    this.painter.clear();
  }
}
