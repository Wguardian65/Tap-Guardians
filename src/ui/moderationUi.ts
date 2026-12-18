import type { Moderation } from '../cloud/Moderation';
import { CloudError } from '../cloud/supabase';
import { h, setText, type El } from './dom';

/** A player's leaderboard name or a guild's name that can be reported (and, for players, hidden). */
export interface ModerationTarget {
  kind: 'player' | 'guild';
  id: string;
  name: string;
}

export interface ModerationControls {
  /** The small button at the end of the row that opens the panel. */
  button: HTMLButtonElement;
  /** Goes right after the row; closed until the button is pressed. */
  panel: El;
}

/**
 * The "..." button on another player's leaderboard row (or an open guild's row) and the small panel it
 * opens: Report name, Hide player / Show player. `onHiddenChange` redraws the list after hiding.
 */
export function moderationControls(mod: Moderation, target: ModerationTarget, onHiddenChange: () => void): ModerationControls {
  const what = target.kind === 'player' ? 'player' : 'guild';
  const button = h('button', {
    type: 'button',
    class: 'board-more',
    'aria-label': `Report or hide ${target.name}`,
    'aria-expanded': 'false',
    'data-testid': 'board-more',
  }, ['\u22EF']);
  const status = h('p', { class: 'setting-hint', 'aria-live': 'polite', 'data-testid': 'report-status' });
  const reportBtn = h('button', { type: 'button', class: 'text-btn board-report', 'data-testid': 'report-name' }, ['Report name']);
  const actions: El[] = [reportBtn];
  if (target.kind === 'player') {
    const hidden = mod.isHidden(target.id);
    const hideBtn = h('button', { type: 'button', class: 'text-btn', 'data-testid': 'hide-player' }, [hidden ? 'Show player' : 'Hide player']);
    hideBtn.addEventListener('click', () => {
      mod.setHidden(target.id, !mod.isHidden(target.id));
      onHiddenChange();
    });
    actions.push(hideBtn);
  }
  const panel = h('li', { class: 'board-actions', 'data-testid': 'board-actions' }, [
    h('p', { class: 'setting-hint' }, [
      target.kind === 'player'
        ? 'Report this name if it is offensive. Hiding shows it as "Hidden player" on this device and keeps their Arena team away from you.'
        : 'Report this guild name if it is offensive.',
    ]),
    h('div', { class: 'board-actions-row' }, actions),
    status,
  ]);
  panel.hidden = true;

  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
  });
  reportBtn.addEventListener('click', () => {
    if (!mod.signedIn) {
      setText(status, 'Sign in from Settings to report a name.');
      return;
    }
    reportBtn.disabled = true;
    setText(status, 'Sending…');
    const send = target.kind === 'player' ? mod.reportPlayer(target.id) : mod.reportGuild(target.id);
    send
      .then((result) => {
        setText(
          status,
          result === 'renamed'
            ? `Thank you. Several players reported this ${what} name, so it has been replaced.`
            : 'Thank you. Your report was sent. Names reported by several players are replaced.',
        );
      })
      .catch((err: unknown) => {
        reportBtn.disabled = false;
        setText(status, err instanceof CloudError ? err.message : 'Could not send the report. Try again in a moment.');
      });
  });
  return { button, panel };
}
