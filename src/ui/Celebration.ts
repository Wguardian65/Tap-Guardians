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
  /** Hold the card until the battlefield is in view, so it never covers a page the player is reading. */
  onBattlefield?: boolean;
}

const SHOW_MS = 3600;
const RETRY_MS = 500;

/**
 * A big moment over everything: rays, art and a title for a few seconds. It never takes a tap, so a player mid-fight
 * keeps fighting; several in a row wait their turn.
 */
export class Celebration {
  readonly el: El;
  private readonly queue: CelebrationCard[] = [];
  private timer = 0;
  private waiting = false;
  private readonly pageOpen: () => boolean;

  constructor(pageOpen: () => boolean = () => false) {
    this.pageOpen = pageOpen;
    this.el = h('div', { class: 'celebration', role: 'status', hidden: '', 'data-testid': 'celebration' });
  }

  get active(): boolean {
    return !this.el.hidden;
  }

  show(card: CelebrationCard): void {
    this.queue.push(card);
    if (!this.active && !this.waiting) this.next();
  }

  private next(): void {
    window.clearTimeout(this.timer);
    const held = this.pageOpen();
    const at = this.queue.findIndex((c) => !held || !c.onBattlefield);
    const card = at < 0 ? undefined : this.queue.splice(at, 1)[0];
    this.waiting = !card && this.queue.length > 0;
    if (!card) {
      this.el.hidden = true;
      this.el.replaceChildren();
      if (this.waiting) this.timer = window.setTimeout(() => this.next(), RETRY_MS);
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
