import type { FirstStepId } from '../content/firstSteps';
import { h, setText, type El } from './dom';

const DONE_KEY = 'tap-guardians.tutorial-done';

interface Lesson {
  title: string;
  body: string;
  /** Taps on the monster that finish this lesson. */
  taps?: number;
  /** The thing to do: the lesson ends when the player has done it, and it pays its first-time reward. */
  first?: FirstStepId;
}

const LESSONS: Lesson[] = [
  {
    title: 'Tap to strike',
    body: 'Tap the monster. Your Guardian swings with every tap, and a gold burst is a critical hit.',
    taps: 3,
  },
  {
    title: 'Grow stronger',
    body: 'Monsters drop gold. Spend it on Level up to hit harder.',
    first: 'level',
  },
  {
    title: 'Hire a companion',
    body: 'Companions fight beside you on their own, and keep earning while you are away.',
    first: 'hire',
  },
  {
    title: 'Beat your first boss',
    body: 'Clear ten monsters and the boss appears. Defeat it before time runs out.',
    first: 'boss',
  },
  {
    title: 'Open your first chest',
    body: 'The boss left you the keys. Chests hold gear that makes your Guardian stronger.',
    first: 'chest',
  },
  {
    title: 'The menu grows with you',
    body: 'Your daily reward and quests are in here, and new places open as you climb. A red dot means something is waiting.',
  },
];

export interface TutorialHost {
  /** The control a lesson points at right now (it changes as the player gets closer), or null. */
  target(id: FirstStepId | 'menu'): El | null;
  /** Whether the player has already done this. */
  done(id: FirstStepId): boolean;
  /** How far along, such as "Gold 12 / 45". */
  progress(id: FirstStepId): string;
  /** What it pays, such as "35 gold". */
  reward(id: FirstStepId): string;
  /** A shortcut for the lesson's button, or null when the control is already on screen. */
  shortcut(id: FirstStepId): { label: string; run: () => void } | null;
  /** A boss fight or a celebration is on: the card steps aside (it would cover the boss timer). */
  hushed(): boolean;
}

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
 * A coach card that teaches by playing: each lesson is something to do, and it moves on when the player has done it.
 * It never blocks the battlefield: taps pass through the card to the monster. Closing the game part-way picks up at
 * the first lesson not done yet. Finishing or skipping is remembered on this device; the first-time rewards belong to
 * the save and are paid either way.
 */
export class Tutorial {
  readonly el: El;
  private readonly count: El;
  private readonly title: El;
  private readonly body: El;
  private readonly status: El;
  private readonly next: HTMLButtonElement;
  private step = -1;
  private taps = 0;
  /** Replaying from Settings: lessons already done are read through with Next. */
  private replay = false;
  private highlighted: El | null = null;
  private readonly host: TutorialHost;
  private readonly onEvent: (name: string, props: Record<string, number | boolean>) => void;
  private startedAt = 0;

  constructor(host: TutorialHost, onEvent: (name: string, props: Record<string, number | boolean>) => void = () => undefined) {
    this.host = host;
    this.onEvent = onEvent;
    this.count = h('span', { class: 'tut-count' });
    this.title = h('h3', { class: 'tut-title', id: 'tut-title', 'aria-live': 'polite' });
    this.body = h('p', { class: 'tut-body' });
    this.status = h('span', { class: 'tut-status', 'data-testid': 'tutorial-status' });
    this.next = h('button', { class: 'buy-btn buy-btn--ready tut-next', type: 'button', 'data-testid': 'tutorial-next' }, ['Next']);
    const skip = h('button', { class: 'text-btn tut-skip', type: 'button', 'data-testid': 'tutorial-skip' }, ['Skip']);
    this.el = h('section', { class: 'tutorial', hidden: '', role: 'dialog', 'aria-labelledby': 'tut-title', 'data-testid': 'tutorial' }, [
      h('div', { class: 'tut-head' }, [this.count, skip]),
      this.title,
      this.body,
      h('div', { class: 'tut-actions' }, [this.status, this.next]),
    ]);
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.next.addEventListener('click', () => {
      const first = LESSONS[this.step]?.first;
      if (first && !this.readThrough(first)) this.host.shortcut(first)?.run();
      else this.show(this.step + 1);
    });
    skip.addEventListener('click', () => this.finish(true));
  }

  get active(): boolean {
    return this.step >= 0;
  }

  get done(): boolean {
    return readDone();
  }

  /** Starts, or picks up where the player left off, unless it was finished or skipped (pass `force` to replay). */
  start(force = false): void {
    if (!force && readDone()) return;
    if (force) writeDone(false);
    this.replay = force;
    this.startedAt = Date.now();
    const resume = !force && LESSONS.some((l) => l.first && this.host.done(l.first));
    this.show(resume ? 1 : 0);
  }

  /** Called for every tap the player lands on a monster. */
  tapped(): void {
    const lesson = LESSONS[this.step];
    if (!lesson?.taps) return;
    this.taps += 1;
    if (this.taps >= lesson.taps) this.show(this.step + 1);
    else this.refresh();
  }

  /** Keeps progress, the pointed-at control and the button current, and moves on once the lesson is done. */
  refresh(): void {
    const lesson = LESSONS[this.step];
    if (!lesson) return;
    const first = lesson.first;
    if (first && !this.replay && this.host.done(first)) {
      this.show(this.step + 1);
      return;
    }
    const todo = !!first && !this.readThrough(first);
    const shortcut = todo ? this.host.shortcut(first) : null;
    this.highlight(first ? this.host.target(first) : lesson.taps ? null : this.host.target('menu'));
    if (lesson.taps) setText(this.status, `${this.taps} / ${lesson.taps} taps`);
    else if (todo) setText(this.status, `${this.host.progress(first)} · Reward: ${this.host.reward(first)}`);
    else setText(this.status, '');
    this.next.hidden = todo ? !shortcut : !!lesson.taps && !this.replay;
    setText(this.next, shortcut ? shortcut.label : this.step === LESSONS.length - 1 ? 'Start fighting' : 'Next');
    this.el.classList.toggle('tutorial--aside', this.host.hushed());
  }

  /** A lesson that is only read, because it was already done before this replay. */
  private readThrough(first: FirstStepId): boolean {
    return this.replay && this.host.done(first);
  }

  private show(index: number): void {
    let i = index;
    while (!this.replay && LESSONS[i]?.first && this.host.done(LESSONS[i]!.first!)) i++;
    const lesson = LESSONS[i];
    if (!lesson) {
      this.finish();
      return;
    }
    this.step = i;
    this.taps = 0;
    setText(this.count, `${i + 1} of ${LESSONS.length}`);
    setText(this.title, lesson.title);
    setText(this.body, lesson.body);
    this.el.hidden = false;
    this.refresh();
    this.onEvent('tutorial_step', { step: i + 1, of: LESSONS.length });
  }

  private highlight(el: El | null): void {
    if (this.highlighted === el) return;
    this.highlighted?.classList.remove('tut-target');
    this.highlighted = el;
    el?.classList.add('tut-target');
  }

  private finish(skipped = false): void {
    if (this.step >= 0) {
      this.onEvent('tutorial_done', { skipped, step: this.step + 1, of: LESSONS.length, seconds: Math.round((Date.now() - this.startedAt) / 1000) });
    }
    this.highlight(null);
    this.step = -1;
    this.el.hidden = true;
    writeDone(true);
  }
}
