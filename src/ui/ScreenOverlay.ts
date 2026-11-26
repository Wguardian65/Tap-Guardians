import { h, icon, setText, type El } from './dom';

export interface ScreenOptions {
  id: string;
  title: string;
}

/**
 * A full-screen page layered over the battlefield, used for the busier parts of the game (equipment, the Rebirth
 * skill tree). It has a back button, a title, a small status chip and a body that holds one panel. Modal dialogs
 * such as the chest reveal and the Rebirth confirmation stack above it.
 */
export class ScreenOverlay {
  readonly el: El;
  private readonly meta: El;
  private readonly closeBtn: HTMLButtonElement;
  private readonly onOpen: () => void;
  private readonly onClose: () => void;

  constructor(options: ScreenOptions, body: El, hooks: { onOpen?: () => void; onClose?: () => void } = {}) {
    this.onOpen = hooks.onOpen ?? (() => {});
    this.onClose = hooks.onClose ?? (() => {});
    this.meta = h('span', { class: 'screen-meta', 'data-testid': `screen-meta-${options.id}` });
    this.closeBtn = h('button', { class: 'screen-back', type: 'button', 'aria-label': 'Back to the battle', 'data-testid': `screen-close-${options.id}` }, [
      icon('close', 'icon icon--sm'),
      h('span', {}, ['Back']),
    ]) as HTMLButtonElement;
    const head = h('header', { class: 'screen-head' }, [
      this.closeBtn,
      h('h2', { class: 'screen-title', id: `screen-title-${options.id}` }, [options.title]),
      this.meta,
    ]);
    const content = h('div', { class: 'screen-body', 'data-scroll': '' }, [body]);
    this.el = h(
      'section',
      { class: 'screen', hidden: '', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': `screen-title-${options.id}`, 'data-testid': `screen-${options.id}` },
      [head, content],
    );

    this.closeBtn.addEventListener('click', () => this.close());
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        this.close();
      }
    });
  }

  get isOpen(): boolean {
    return !this.el.hidden;
  }

  open(): void {
    if (this.isOpen) return;
    this.el.hidden = false;
    this.onOpen();
    this.closeBtn.focus({ preventScroll: true });
  }

  close(): void {
    if (!this.isOpen) return;
    this.el.hidden = true;
    this.onClose();
  }

  setMeta(text: string): void {
    setText(this.meta, text);
  }
}
