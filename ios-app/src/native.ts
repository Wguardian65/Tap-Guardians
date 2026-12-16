/**
 * Runs inside the iPhone app before the game: hands the game the few phone features it uses, through
 * `window.__tgNative` (see src/platform/native.ts in the game). Bundled to www/native.js by scripts/prepare.mjs.
 */
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { SignInWithApple } from '@capacitor-community/apple-sign-in';

type HapticKind = 'light' | 'medium' | 'heavy' | 'success' | 'warning';

const pending: string[] = [];
let handler: ((url: string) => void) | null = null;
const deliver = (url: string) => {
  if (handler) handler(url);
  else pending.push(url);
};

void App.addListener('appUrlOpen', (e) => deliver(e.url));
void App.getLaunchUrl()
  .then((r) => {
    if (r?.url) deliver(r.url);
  })
  .catch(() => undefined);

(window as unknown as { __tgNative: unknown }).__tgNative = {
  platform: Capacitor.getPlatform() === 'android' ? 'android' : 'ios',
  openAuth: (url: string) => Browser.open({ url, presentationStyle: 'fullscreen' }),
  closeAuth: () => Browser.close().catch(() => undefined),
  onUrl(cb: (url: string) => void) {
    handler = cb;
    for (const url of pending.splice(0)) cb(url);
  },
  haptic(kind: HapticKind) {
    if (kind === 'success') void Haptics.notification({ type: NotificationType.Success });
    else if (kind === 'warning') void Haptics.notification({ type: NotificationType.Warning });
    else void Haptics.impact({ style: kind === 'heavy' ? ImpactStyle.Heavy : kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light });
  },
  async appleSignIn(nonce: string) {
    // clientId and redirectURI are only used on the web; on iPhone Apple's own sheet is shown.
    const r = await SignInWithApple.authorize({ clientId: 'com.evravynstudios.tapguardians', redirectURI: '', scopes: 'email', nonce });
    return { idToken: r.response.identityToken };
  },
};
