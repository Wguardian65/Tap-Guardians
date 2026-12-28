import type { CloudStatus, CloudSync, SaveSummary } from '../cloud/CloudSync';
import { returnAddress } from '../cloud/setup';
import { CloudError } from '../cloud/supabase';
import { appleSignIn, openGoogleSignIn } from '../cloud/nativeAuth';
import { nativeApp } from '../platform/native';
import { h, setText, type El } from './dom';

type Toast = (message: string, tone?: 'info' | 'warn' | 'good') => void;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Email sign-in links are off for now: Supabase's built-in mailer only emails the project's own team
 * (2 an hour), and a real email service needs a sender with a postal address. Google sign-in needs
 * neither. Set to true once custom SMTP is set up in Supabase (Authentication, Emails, SMTP Settings).
 */
export const EMAIL_SIGN_IN = false;

function ago(at: number | null): string {
  if (!at) return 'unknown time';
  const s = Math.max(0, Math.round((Date.now() - at) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(at).toLocaleDateString();
}

/**
 * The Account section of Settings (sign in with an email link or Google, sync status, sign out)
 * and the dialog that asks which progress to keep when this device and the cloud disagree.
 */
export class CloudPanel {
  readonly section: El;
  readonly modal: El;
  private readonly cloud: CloudSync;
  private readonly toast: Toast;
  private readonly signedOutView: El;
  private readonly signedInView: El;
  private readonly email: HTMLInputElement;
  private readonly sendBtn: HTMLButtonElement;
  private readonly googleBtn: HTMLButtonElement;
  private readonly formNote: El;
  private readonly who: El;
  private readonly statusLine: El;
  private readonly syncBtn: HTMLButtonElement;
  private readonly signOutBtn: HTMLButtonElement;
  private readonly deleteBtn: HTMLButtonElement;
  /** The delete button asks for a second tap within a few seconds before it acts. */
  private deleteArmedUntil = 0;
  private readonly localCard: El;
  private readonly cloudCard: El;
  private readonly keepLocalBtn: HTMLButtonElement;
  private readonly useCloudBtn: HTMLButtonElement;
  private conflictShownFor: CloudStatus | null = null;

  constructor(cloud: CloudSync, toast: Toast, beforeReload: () => void = () => undefined) {
    this.cloud = cloud;
    this.toast = toast;
    const native = nativeApp();

    this.email = h('input', {
      type: 'email',
      class: 'cloud-email',
      placeholder: 'you@example.com',
      autocomplete: 'email',
      inputmode: 'email',
      'aria-label': 'Email address',
      'data-testid': 'cloud-email',
    });
    this.sendBtn = h('button', { class: 'buy-btn buy-btn--ready cloud-btn', type: 'button', 'data-testid': 'cloud-send-link' }, ['Email me a sign-in link']);
    this.googleBtn = h('button', { class: 'text-btn cloud-btn cloud-google', type: 'button', 'data-testid': 'cloud-google' }, [
      h('span', { class: 'cloud-g', 'aria-hidden': 'true' }, ['G']),
      'Continue with Google',
    ]);
    // Sign in with Apple: in the iPhone app only (App Store guideline 4.8), with Apple's own sheet.
    const appleBtn =
      native?.platform === 'ios' && native.appleSignIn
        ? (h('button', { class: 'text-btn cloud-btn cloud-apple', type: 'button', 'data-testid': 'cloud-apple' }, [
            h('span', { class: 'cloud-apple-logo', 'aria-hidden': 'true' }, ['\uF8FF']),
            'Continue with Apple',
          ]) as HTMLButtonElement)
        : null;
    appleBtn?.addEventListener('click', () => {
      if (!native) return;
      appleBtn.disabled = true;
      setText(this.formNote, '');
      appleSignIn(this.cloud.client, native, beforeReload)
        .catch((err: unknown) => setText(this.formNote, err instanceof CloudError ? err.message : 'Sign in with Apple did not work. Try again.'))
        .finally(() => (appleBtn.disabled = false));
    });
    this.formNote = h('p', { class: 'setting-hint cloud-note', 'aria-live': 'polite', 'data-testid': 'cloud-note' });
    this.signedOutView = h('div', { class: 'cloud-form' }, [
      h('p', { class: 'setting-hint' }, [
        native
          ? `You are playing as a guest: progress is saved only on this ${native.platform === 'ios' ? 'iPhone' : 'phone'}. Sign in to back it up and keep playing on another phone or computer, or on the web.`
          : `You are playing as a guest: progress is saved only ${nativeApp() ? 'on this phone' : 'in this browser'}. Sign in with Google to back it up and keep playing on another phone or computer.`,
      ]),
      ...(appleBtn ? [appleBtn] : []),
      this.googleBtn,
      ...(appleBtn
        ? [h('p', { class: 'setting-hint', 'data-testid': 'cloud-accounts-hint' }, [
            'Apple and Google are separate accounts with separate cloud saves. Use the same one each time.',
          ])]
        : []),
      h('p', { class: 'setting-hint cloud-legal' }, [
        'By signing in you agree to the ',
        h('a', { href: './terms.html', target: '_blank', rel: 'noopener' }, ['Terms of Service']),
        ' and ',
        h('a', { href: './privacy.html', target: '_blank', rel: 'noopener' }, ['Privacy Policy']),
        '.',
      ]),
      ...(EMAIL_SIGN_IN ? [h('div', { class: 'cloud-or' }, ['or']), this.email, this.sendBtn] : []),
      this.formNote,
    ]);

    this.who = h('p', { class: 'cloud-who', 'data-testid': 'cloud-who' });
    this.statusLine = h('p', { class: 'setting-hint', 'aria-live': 'polite', 'data-testid': 'cloud-status' });
    this.syncBtn = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'cloud-sync' }, ['Sync now']);
    this.signOutBtn = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'cloud-sign-out' }, ['Sign out']);
    this.deleteBtn = h('button', { class: 'text-btn text-btn--danger cloud-delete', type: 'button', 'data-testid': 'cloud-delete-account' }, ['Delete cloud account']);
    this.signedInView = h('div', { class: 'cloud-form' }, [
      this.who,
      this.statusLine,
      h('div', { class: 'dialog-actions' }, [this.syncBtn, this.signOutBtn]),
      h('p', { class: 'setting-hint' }, ['Deleting your cloud account erases your cloud save, leaderboard name, guild membership and scores. Progress on this device is kept.']),
      h('div', { class: 'dialog-actions' }, [this.deleteBtn]),
    ]);

    this.section = h('section', { class: 'cloud-section', 'data-testid': 'cloud-section' }, [this.signedOutView, this.signedInView]);

    this.localCard = h('div', { class: 'cloud-choice' });
    this.cloudCard = h('div', { class: 'cloud-choice' });
    this.keepLocalBtn = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'cloud-keep-local' }, ['Keep this device']);
    this.useCloudBtn = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'cloud-use-cloud' }, ['Use cloud save']);
    const dialog = h('div', { class: 'dialog', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'cloud-conflict-title' }, [
      h('div', { class: 'dialog-head' }, [h('h2', { id: 'cloud-conflict-title' }, ['Which progress?']), h('span')]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [
        h('p', {}, ['This device and your cloud save have different progress. Choose the one to keep; the other is replaced.']),
        h('div', { class: 'cloud-choices' }, [this.localCard, this.cloudCard]),
      ]),
      h('div', { class: 'dialog-actions' }, [this.keepLocalBtn, this.useCloudBtn]),
    ]);
    this.modal = h('div', { class: 'modal', hidden: '', 'data-testid': 'cloud-conflict' }, [dialog]);

    this.sendBtn.addEventListener('click', () => void this.sendLink());
    this.email.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') void this.sendLink();
    });
    this.googleBtn.addEventListener('click', () => {
      if (native) {
        // Google refuses sign-in inside an app's web view: the system browser sheet opens, then comes back to the app.
        openGoogleSignIn(this.cloud.client, native).catch(() => setText(this.formNote, 'Could not open Google sign-in. Try again.'));
        return;
      }
      location.assign(this.cloud.client.googleSignInUrl(returnAddress()));
    });
    this.syncBtn.addEventListener('click', () => void this.cloud.sync());
    this.signOutBtn.addEventListener('click', () => {
      void this.cloud.signOut().then(() => this.toast('Signed out. Your progress stays on this device.', 'info'));
    });
    this.deleteBtn.addEventListener('click', () => void this.deleteAccount());
    this.keepLocalBtn.addEventListener('click', () => {
      this.modal.hidden = true;
      void this.cloud.keepLocal();
    });
    this.useCloudBtn.addEventListener('click', () => {
      this.modal.hidden = true;
      this.cloud.useCloud();
    });

    cloud.onStatus((s) => this.render(s));
    this.render(cloud.status);
  }

  private async deleteAccount(): Promise<void> {
    const now = Date.now();
    if (now > this.deleteArmedUntil) {
      this.deleteArmedUntil = now + 5000;
      setText(this.deleteBtn, 'Tap again to delete for good');
      window.setTimeout(() => {
        if (Date.now() >= this.deleteArmedUntil) setText(this.deleteBtn, 'Delete cloud account');
      }, 5100);
      return;
    }
    this.deleteArmedUntil = 0;
    this.deleteBtn.disabled = true;
    setText(this.deleteBtn, 'Deleting…');
    try {
      await this.cloud.deleteAccount();
      this.toast('Your cloud account was deleted. Your progress stays on this device.', 'info');
    } catch (err) {
      this.toast(err instanceof Error ? err.message : 'Could not delete your account.', 'warn');
    } finally {
      this.deleteBtn.disabled = false;
      setText(this.deleteBtn, 'Delete cloud account');
    }
  }

  private async sendLink(): Promise<void> {
    const email = this.email.value.trim();
    if (!EMAIL_RE.test(email)) {
      setText(this.formNote, 'Enter a valid email address.');
      this.email.focus();
      return;
    }
    this.sendBtn.disabled = true;
    setText(this.formNote, 'Sending…');
    try {
      await this.cloud.client.sendMagicLink(email, returnAddress());
      setText(this.formNote, `Check ${email} and tap the link on this device to sign in. It may take a minute; look in spam too.`);
    } catch (err) {
      setText(this.formNote, err instanceof CloudError ? err.message : 'Could not send the email. Try again.');
    } finally {
      this.sendBtn.disabled = false;
    }
  }

  private card(el: El, title: string, s: SaveSummary, better: boolean): void {
    el.replaceChildren(
      h('strong', {}, [title]),
      h('span', {}, [`Best stage ${s.stage}`]),
      h('span', {}, [`${s.rebirths} Rebirth${s.rebirths === 1 ? '' : 's'}`]),
      h('span', { class: 'setting-hint' }, [`Saved ${ago(s.savedAt)}`]),
    );
    el.classList.toggle('cloud-choice--ahead', better);
  }

  private render(s: CloudStatus): void {
    const signedIn = s.kind !== 'signedOut';
    this.signedOutView.hidden = signedIn;
    this.signedInView.hidden = !signedIn;
    if (!signedIn) return;
    setText(this.who, this.cloud.email ? `Signed in as ${this.cloud.email}` : 'Signed in');
    let line = '';
    switch (s.kind) {
      case 'syncing':
        line = 'Syncing…';
        break;
      case 'synced':
        line = `Cloud save is up to date (checked ${new Date(s.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}). Progress uploads about every minute.`;
        break;
      case 'offline':
        line = `${s.message} Progress keeps saving on this device and uploads when you are back online.`;
        break;
      case 'error':
        line = s.message;
        break;
      case 'conflict':
        line = 'Waiting for you to choose which progress to keep.';
        break;
    }
    setText(this.statusLine, line);
    this.syncBtn.disabled = s.kind === 'syncing';
    if (s.kind === 'conflict' && this.conflictShownFor !== s) {
      this.conflictShownFor = s;
      const { local, cloud } = s.conflict;
      const cloudAhead = cloud.rebirths > local.rebirths || (cloud.rebirths === local.rebirths && cloud.stage > local.stage);
      const localAhead = local.rebirths > cloud.rebirths || (local.rebirths === cloud.rebirths && local.stage > cloud.stage);
      this.card(this.localCard, 'This device', local, localAhead);
      this.card(this.cloudCard, 'Cloud save', cloud, cloudAhead);
      this.modal.hidden = false;
      (cloudAhead || !localAhead ? this.useCloudBtn : this.keepLocalBtn).focus();
    }
  }
}
