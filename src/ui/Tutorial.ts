import { h, setText, type El } from './dom';

const DONE_KEY = 'tap-guardians.tutorial-done';

export interface TutorialTargets {
  levelUp: () => El | null;
  portrait: () => El | null;
  companionsTab: () => El | null;
  menu: () => El | null;
  fold: () => El | null;
}

interface Step {
  title: string;
  body: string;
  target?: keyof TutorialTargets;
  /** Taps on the monster that finish this step by themselves. */
  taps?: number;
}

const STEPS: Step[] = [
  {
    title: 'Tap to strike',
    body: 'Tap the monster. Your Guardian swings with every tap, and a gold burst is a critical hit.',
    taps: 3,
  },
  {
    title: 'Grow stronger',
    body: 'Spend the gold you win on Level up to hit harder. Milestone levels multiply your damage.',
    target: 'levelUp',
  },
  {
    title: 'Your Guardian',
    body: 'Tap the portrait for gear and to switch Guardians. Gear adds power; more Guardians join as you play. Learn abilities further down this tab as you level up.',
    target: 'portrait',
  },
  {
    title: 'Hire companions',
    body: 'Companions fight beside you on their own, and keep earning while you are away.',
    target: 'companionsTab',
  },
  {
    title: 'The menu',
    body: 'Your daily reward, quests, the Arcade and the Shop live here. The Relic Vault, home of rare Guardians, is in the Shop. A red dot means something is waiting.',
    target: 'menu',
  },
  {
    title: 'See the whole battle',
    body: 'This arrow hides the menu so the battlefield fills the screen. Tap it again to bring the menu back.',
    target: 'fold',
  },
];

function readDone(): boolean {
  try {
    return localStorage.getItem(DONE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeDone(done: boolean): void {
  try {
    if (done) localStorage.setItem(DONE_KEY, '1');
    else localStorage.removeItem(DONE_KEY);
  } catch {
    // Private browsing without storage: the tutorial simply shows again next time.
  }
}

/**
 * A six-step coach card for a brand-new player. It never blocks the battlefield: taps pass through the card to the
 * monster, so the player keeps fighting while it is open. Finishing or skipping it is remembered on this device.
 */
export class Tutorial {
  readonly el: El;
  private readonly count: El;
  private readonly title: El;
  private readonly body: El;
  private readonly next: HTMLButtonElement;
  private step = -1;
  private taps = 0;
  private highlighted: El | null = null;
  private readonly targets: TutorialTargets;
  private readonly onEvent: (name: string, props: Record<string, number | boolean>) => void;
  private startedAt = 0;

  constructor(targets: TutorialTargets, onEvent: (name: string, props: Record<string, number | boolean>) => void = () => undefined) {
    this.targets = targets;
    this.onEvent = onEvent;
    this.count = h('span', { class: 'tut-count' });
    this.title = h('h3', { class: 'tut-title', id: 'tut-title' });
    this.body = h('p', { class: 'tut-body' });
    this.next = h('button', { class: 'buy-btn buy-btn--ready tut-next', type: 'button', 'data-testid': 'tutorial-next' }, ['Next']);
    const skip = h('button', { class: 'text-btn tut-skip', type: 'button', 'data-testid': 'tutorial-skip' }, ['Skip']);
    this.el = h('section', { class: 'tutorial', hidden: '', role: 'dialog', 'aria-labelledby': 'tut-title', 'aria-live': 'polite', 'data-testid': 'tutorial' }, [
      h('div', { class: 'tut-head' }, [this.count, skip]),
      this.title,
      this.body,
      h('div', { class: 'tut-actions' }, [this.next]),
    ]);
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.next.addEventListener('click', () => this.show(this.step + 1));
    skip.addEventListener('click', () => this.finish(true));
  }

  get active(): boolean {
    return this.step >= 0;
  }

  get done(): boolean {
    return readDone();
  }

  /** Starts from the first step unless the player already finished or skipped it (pass `force` to replay). */
  start(force = false): void {
    if (!force && readDone()) return;
    if (force) writeDone(false);
    this.startedAt = Date.now();
    this.show(0);
  }

  /** Called for every tap the player lands on a monster. */
  tapped(): void {
    const step = STEPS[this.step];
    if (!step?.taps) return;
    this.taps += 1;
    if (this.taps >= step.taps) this.show(this.step + 1);
  }

  private show(index: number): void {
    this.highlight(null);
    if (index >= STEPS.length) {
      this.finish();
      return;
    }
    this.step = index;
    this.taps = 0;
    const step = STEPS[index];
    setText(this.count, `${index + 1} of ${STEPS.length}`);
    setText(this.title, step.title);
    setText(this.body, step.body);
    setText(this.next, index === STEPS.length - 1 ? 'Start fighting' : 'Next');
    this.el.hidden = false;
    if (step.target) this.highlight(this.targets[step.target]());
    this.onEvent('tutorial_step', { step: index + 1, of: STEPS.length });
  }

  private highlight(el: El | null): void {
    this.highlighted?.classList.remove('tut-target');
    this.highlighted = el;
    el?.classList.add('tut-target');
  }

  private finish(skipped = false): void {
    if (this.step >= 0) {
      this.onEvent('tutorial_done', { skipped, step: this.step + 1, of: STEPS.length, seconds: Math.round((Date.now() - this.startedAt) / 1000) });
    }
    this.highlight(null);
    this.step = -1;
    this.el.hidden = true;
    writeDone(true);
  }
}
