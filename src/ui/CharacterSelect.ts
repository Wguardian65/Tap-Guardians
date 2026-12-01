import { availableCharacters, characterCardUrl, getCharacter, type CharacterDef } from '../content/characters';
import type { GameController } from '../game/GameController';
import { h, setText, type El } from './dom';

/**
 * Hero picker. It opens by itself until the player has chosen (a new game, or right after an account reset) and
 * cannot be dismissed then; later it opens from the "Change hero" button and can be closed.
 */
export class CharacterSelect {
  readonly el: El;
  private readonly cards = new Map<string, HTMLButtonElement>();
  private readonly name: El;
  private readonly title: El;
  private readonly blurb: El;
  private readonly weapon: El;
  private readonly confirm: HTMLButtonElement;
  private readonly cancel: HTMLButtonElement;
  private selected = '';
  private required = false;
  /** Runs once the player confirms their very first hero (a new game, or after an account reset). */
  onFirstChoice: (() => void) | null = null;

  private readonly controller: GameController;

  constructor(controller: GameController) {
    this.controller = controller;
    this.name = h('div', { class: 'hero-name', 'data-testid': 'hero-name' });
    this.title = h('div', { class: 'hero-title' });
    this.weapon = h('div', { class: 'hero-weapon' });
    this.blurb = h('p', { class: 'hero-blurb' });
    this.confirm = h('button', { class: 'buy-btn buy-btn--ready hero-confirm', type: 'button', 'data-testid': 'confirm-hero' }, ['Choose hero']);
    this.cancel = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'cancel-hero' }, ['Keep current hero']);

    const grid = h('div', { class: 'hero-grid', role: 'radiogroup', 'aria-label': 'Hero' });
    for (const def of availableCharacters()) {
      const art = h('img', { class: 'hero-card-art', src: characterCardUrl(def.id), alt: '', draggable: 'false' });
      const card = h('button', { class: 'hero-card', type: 'button', role: 'radio', 'data-hero': def.id, 'data-testid': `hero-${def.id}` }, [
        h('span', { class: 'hero-card-frame' }, [art]),
        h('span', { class: 'hero-card-name' }, [def.name]),
        h('span', { class: 'hero-card-weapon' }, [def.weapon]),
      ]);
      card.addEventListener('click', () => this.select(def));
      this.cards.set(def.id, card);
      grid.append(card);
    }

    const dialog = h('div', { class: 'dialog dialog--heroes', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'hero-title' }, [
      h('div', { class: 'dialog-head' }, [h('h2', { id: 'hero-title' }, ['Choose your hero']), h('span')]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [
        h('p', { class: 'hero-intro' }, ['Every hero hits just as hard. Pick the one you like best; you can change later.']),
        grid,
        h('div', { class: 'hero-detail', 'aria-live': 'polite' }, [this.name, this.title, this.weapon, this.blurb]),
      ]),
      h('div', { class: 'dialog-actions' }, [this.cancel, this.confirm]),
    ]);
    this.el = h('div', { class: 'modal modal--center', hidden: '', 'data-testid': 'hero-modal' }, [dialog]);

    this.confirm.addEventListener('click', () => {
      const first = this.required;
      if (!this.controller.chooseCharacter(this.selected)) return;
      this.close();
      if (first) this.onFirstChoice?.();
    });
    this.cancel.addEventListener('click', () => this.close());
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el && !this.required) this.close();
    });
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.required) this.close();
    });

    controller.events.on('reset', () => this.openIfNeeded());
    this.openIfNeeded();
  }

  openIfNeeded(): void {
    if (this.controller.character === null) this.open();
  }

  open(): void {
    const current = this.controller.character;
    this.required = current === null;
    this.cancel.hidden = this.required;
    this.select(getCharacter(current) ?? availableCharacters()[0]);
    this.confirm.textContent = this.required ? 'Begin the journey' : 'Choose hero';
    this.el.hidden = false;
    this.cards.get(this.selected)?.focus();
  }

  private close(): void {
    this.el.hidden = true;
  }

  private select(def: CharacterDef): void {
    this.selected = def.id;
    for (const [id, card] of this.cards) {
      card.setAttribute('aria-checked', String(id === def.id));
      card.tabIndex = id === def.id ? 0 : -1;
    }
    setText(this.name, def.name);
    setText(this.title, def.title);
    setText(this.weapon, `Weapon: ${def.weapon}`);
    setText(this.blurb, def.description);
  }
}
