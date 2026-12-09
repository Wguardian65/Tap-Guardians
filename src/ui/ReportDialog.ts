import { CloudError } from '../cloud/supabase';
import type { GameController } from '../game/GameController';
import { h, setText, type El } from './dom';

type Toast = (message: string, tone?: 'info' | 'warn' | 'good') => void;

const MIN_LENGTH = 3;
const MAX_LENGTH = 4000;

/**
 * "Report a bug or send feedback": the player's note plus what helps reproduce it (stage, device,
 * settings, the last few things that happened and, if they allow it, a copy of their save) goes to
 * the `reports` table in Supabase. Players can send reports but not read any.
 */
export class ReportDialog {
  readonly modal: El;
  private readonly controller: GameController;
  private readonly toast: Toast;
  private readonly text: HTMLTextAreaElement;
  private readonly includeSave: HTMLInputElement;
  private readonly sendBtn: HTMLButtonElement;
  private readonly cancelBtn: HTMLButtonElement;
  private readonly note: El;
  private readonly count: El;

  constructor(controller: GameController, toast: Toast) {
    this.controller = controller;
    this.toast = toast;
    this.text = h('textarea', {
      class: 'report-text',
      rows: '6',
      maxlength: String(MAX_LENGTH),
      placeholder: 'What happened? What did you expect? Ideas and feedback are welcome too.',
      'aria-label': 'Your report',
      'data-testid': 'report-text',
    });
    this.count = h('span', { class: 'report-count' });
    this.includeSave = h('input', { type: 'checkbox', checked: '', 'data-testid': 'report-include-save' });
    this.note = h('p', { class: 'setting-hint', 'aria-live': 'polite', 'data-testid': 'report-note' });
    this.sendBtn = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'report-send' }, ['Send']);
    this.cancelBtn = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'report-cancel' }, ['Cancel']);
    const dialog = h('div', { class: 'dialog dialog--report', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'report-title' }, [
      h('div', { class: 'dialog-head' }, [h('h2', { id: 'report-title' }, ['Report a bug or send feedback']), h('span')]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [
        this.text,
        this.count,
        h('label', { class: 'setting setting--toggle' }, [
          h('span', { class: 'setting-text' }, [
            h('span', { class: 'setting-label' }, ['Include a copy of my save']),
            h('span', { class: 'setting-hint' }, ['Lets the developer load your exact game to see the problem.']),
          ]),
          this.includeSave,
          h('span', { class: 'switch', 'aria-hidden': 'true' }),
        ]),
        h('p', { class: 'setting-hint' }, [
          'Also sent: your stage, game settings, device and screen size, and the last few things that happened in the game. Not sent: your email or name.',
        ]),
        this.note,
      ]),
      h('div', { class: 'dialog-actions' }, [this.cancelBtn, this.sendBtn]),
    ]);
    this.modal = h('div', { class: 'modal', hidden: '', 'data-testid': 'report-modal' }, [dialog]);
    this.modal.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });
    this.text.addEventListener('input', () => this.renderCount());
    this.cancelBtn.addEventListener('click', () => this.close());
    this.sendBtn.addEventListener('click', () => void this.send());
  }

  get isOpen(): boolean {
    return !this.modal.hidden;
  }

  open(): void {
    setText(this.note, '');
    this.renderCount();
    this.modal.hidden = false;
    this.text.focus();
  }

  close(): void {
    this.modal.hidden = true;
  }

  private renderCount(): void {
    setText(this.count, `${this.text.value.length} / ${MAX_LENGTH}`);
  }

  private context(): Record<string, unknown> {
    const c = this.controller;
    const s = c.sim.state;
    return {
      build: __BUILD__,
      at: new Date().toISOString(),
      stage: s.stage,
      best: s.highestStage,
      rebirths: s.rebirths,
      guardianLevel: s.guardianLevel,
      tower: s.tower ? { mode: s.tower.mode, floor: s.tower.floor } : null,
      bossActive: s.boss.active,
      settings: { ...s.settings },
      signedIn: c.cloud?.signedIn ?? false,
      cloud: c.cloud?.status.kind ?? 'off',
      device: {
        userAgent: navigator.userAgent.slice(0, 300),
        screen: `${window.screen.width}x${window.screen.height}`,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        pixelRatio: window.devicePixelRatio,
        installed: window.matchMedia?.('(display-mode: standalone)').matches ?? false,
        language: navigator.language,
      },
      recent: c.analytics?.recentEvents() ?? [],
    };
  }

  private async send(): Promise<void> {
    const client = this.controller.cloud?.client;
    const message = this.text.value.trim();
    if (!client) return;
    if (message.length < MIN_LENGTH) {
      setText(this.note, 'Write a few words about what happened.');
      this.text.focus();
      return;
    }
    this.sendBtn.disabled = true;
    setText(this.note, 'Sending…');
    try {
      this.controller.saveNow();
      const res = await client.publicRest('reports', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({
          message: message.slice(0, MAX_LENGTH),
          player: this.controller.analytics?.player ?? null,
          context: this.context(),
          save: this.includeSave.checked ? this.controller.saves.readRaw() : null,
        }),
      });
      if (!res.ok) throw new CloudError('The report could not be sent. Try again in a moment.', res.status);
      this.controller.analytics?.track('report_sent', { with_save: this.includeSave.checked });
      this.text.value = '';
      this.close();
      this.toast('Thanks! Your report was sent.', 'good');
    } catch (err) {
      setText(this.note, err instanceof CloudError ? err.message : 'The report could not be sent. Try again in a moment.');
    } finally {
      this.sendBtn.disabled = false;
    }
  }
}
