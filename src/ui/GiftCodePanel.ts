import { formatNumber } from '../core/format';
import type { GiftReward } from '../cloud/GiftCodes';
import type { GameController } from '../game/GameController';
import { h, setText, type El } from './dom';

type Toast = (message: string, tone?: 'info' | 'warn' | 'good') => void;

/** What a gift gave, in words: "50 Vault Sigils, 10 Realm Crystals and 2 keys". */
export function describeGift(gift: Pick<GiftReward, 'sigils' | 'crystals' | 'keys'>): string {
  const parts: string[] = [];
  if (gift.sigils > 0) parts.push(`${formatNumber(gift.sigils)} Vault Sigil${gift.sigils === 1 ? '' : 's'}`);
  if (gift.crystals > 0) parts.push(`${formatNumber(gift.crystals)} Realm Crystal${gift.crystals === 1 ? '' : 's'}`);
  if (gift.keys > 0) parts.push(`${gift.keys} chest key${gift.keys === 1 ? '' : 's'}`);
  if (parts.length === 0) return 'nothing';
  return parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}

/** Settings section: type a gift code, redeem it once per account. Needs Google sign-in. */
export class GiftCodePanel {
  readonly section: El;
  private readonly controller: GameController;
  private readonly toast: Toast;
  private readonly input: HTMLInputElement;
  private readonly button: HTMLButtonElement;
  private readonly status: El;
  private busy = false;

  constructor(controller: GameController, toast: Toast) {
    this.controller = controller;
    this.toast = toast;
    this.input = h('input', {
      class: 'gift-code-input',
      type: 'text',
      inputmode: 'text',
      autocomplete: 'off',
      autocapitalize: 'characters',
      spellcheck: 'false',
      maxlength: '32',
      placeholder: 'Enter a code',
      'aria-label': 'Gift code',
      'data-testid': 'gift-code-input',
    }) as HTMLInputElement;
    this.button = h('button', { class: 'mini-btn mini-btn--primary', type: 'button', 'data-testid': 'gift-code-redeem' }, ['Redeem']) as HTMLButtonElement;
    this.status = h('p', { class: 'setting-hint', 'aria-live': 'polite', 'data-testid': 'gift-code-status' });
    this.section = h('div', { class: 'setting setting--stack gift-code', 'data-testid': 'gift-code' }, [
      h('span', { class: 'setting-hint' }, ['Got a code from the developer? Redeem it here. Each code works once per account.']),
      h('div', { class: 'gift-code-row' }, [this.input, this.button]),
      this.status,
    ]);
    this.button.addEventListener('click', () => void this.redeem());
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') void this.redeem();
    });
    this.input.addEventListener('input', () => setText(this.status, ''));
  }

  /** Refreshes the sign-in hint when Settings opens. */
  update(): void {
    const signedIn = this.controller.giftCodes?.signedIn ?? false;
    if (!this.busy && !this.status.textContent) {
      setText(this.status, signedIn ? '' : 'Sign in with Google above to redeem codes.');
    }
  }

  private async redeem(): Promise<void> {
    const code = this.input.value.trim();
    if (this.busy || !code) return;
    this.busy = true;
    this.button.disabled = true;
    setText(this.status, 'Checking…');
    try {
      const gift = await this.controller.redeemGiftCode(code);
      const got = describeGift(gift);
      setText(this.status, `Redeemed ${gift.code}: ${got}.`);
      this.toast(gift.note ? `${gift.note} +${got}` : `Gift received: ${got}.`, 'good');
      this.input.value = '';
    } catch (e) {
      this.controller.audio.play('denied');
      setText(this.status, e instanceof Error ? e.message : 'That code did not work.');
    } finally {
      this.busy = false;
      this.button.disabled = false;
    }
  }
}
