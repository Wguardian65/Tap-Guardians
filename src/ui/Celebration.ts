import { h, type El } from './dom';

export interface CelebrationCard {
  /** Small line above the title, such as "First boss defeated". */
  kicker: string;
  title: string;
  /** What it paid, or what it means. */
  detail: string;
  art: El;
  /** Glow colour. */
  color?: string;
}

const SHOW_MS = 3600;

/**
 * A big moment over everything: rays, art and a title for a few seconds. It never takes a tap, so a player mid-fight
 * keeps fighting; several in a row wait their turn.
 */
export class Celebration {
  readonly el: El;
  private readonly queue: CelebrationCard[] = [];
  private timer = 0;

  constructor() {
    this.el = h('div', { class: 'celebration', role: 'status', hidden: '', 'data-testid': 'celebration' });
  }

  get active(): boolean {
    return !this.el.hidden;
  }

  show(card: CelebrationCard): void {
    this.queue.push(card);
    if (!this.active) this.next();
  }

  private next(): void {
    window.clearTimeout(this.timer);
    const card = this.queue.shift();
    if (!card) {
      this.el.hidden = true;
      this.el.replaceChildren();
      return;
    }
    this.el.style.setProperty('--glow', card.color ?? '#f2b632');
    this.el.hidden = false;
    this.el.replaceChildren(
      h('div', { class: 'celebration-card' }, [
        h('span', { class: 'celebration-rays', 'aria-hidden': 'true' }),
        h('div', { class: 'celebration-art' }, [card.art]),
        h('p', { class: 'celebration-kicker' }, [card.kicker]),
        h('p', { class: 'celebration-title' }, [card.title]),
        h('p', { class: 'celebration-detail' }, [card.detail]),
      ]),
    );
    this.timer = window.setTimeout(() => this.next(), SHOW_MS);
  }
}
