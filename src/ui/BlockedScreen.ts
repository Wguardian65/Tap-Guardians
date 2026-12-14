import type { BlockReason } from '../game/GameController';
import { h } from './dom';

const COPY: Record<BlockReason, { title: string; body: string; button: string }> = {
  otherTab: {
    title: 'Playing somewhere else',
    body: 'Tap Guardians was opened in another tab or window. To keep your progress safe, only one copy plays at a time.',
    button: 'Play here',
  },
  newerSave: {
    title: 'Update needed',
    body: 'Your progress was saved by a newer version of Tap Guardians. Reload to get the latest version. Your save is safe.',
    button: 'Reload',
  },
};

/** A full-screen card over the game: this copy has stopped, and reloading is the way back in. */
export function showBlockedScreen(reason: BlockReason): void {
  if (document.querySelector('.blocked-screen')) return;
  const copy = COPY[reason];
  const button = h('button', { type: 'button', class: 'buy-btn buy-btn--ready blocked-screen__btn', 'data-testid': 'blocked-reload' }, [copy.button]);
  button.addEventListener('click', () => window.location.reload());
  const screen = h('div', { class: 'blocked-screen', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'blocked-title', 'data-testid': 'blocked-screen', 'data-reason': reason }, [
    h('div', { class: 'blocked-screen__card' }, [
      h('h2', { class: 'blocked-screen__title', id: 'blocked-title' }, [copy.title]),
      h('p', { class: 'blocked-screen__body' }, [copy.body]),
      button,
    ]),
  ]);
  document.body.append(screen);
  button.focus();
}
