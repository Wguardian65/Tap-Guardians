import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel/900.css';
import '@fontsource/lilita-one/400.css';
import './ui/styles.css';
import './ui/panels.css';
import './ui/arcade.css';
import './ui/vault.css';
import './ui/tower.css';
import './ui/guardians.css';
import './ui/theme.css';
import './ui/polish.css';
import './ui/equipment.css';
import './ui/chests.css';
import './ui/gearSystems.css';
import './ui/rift.css';
import './ui/skills.css';
import './ui/season.css';
import './ui/rewards.css';
import './ui/bestiary.css';
import './ui/corruption.css';
import './ui/arena.css';
import './ui/shopJournal.css';
import './ui/redesign.css';
import './ui/daily.css';
import './ui/firstSteps.css';
import './ui/flow.css';
import './ui/comfort.css';

import Phaser from 'phaser';
import { setupCloud } from './cloud/setup';
import { haptic, nativeApp } from './platform/native';
import { guardFrame } from './core/loopGuard';
import { GameController } from './game/GameController';
import { installInputGuard } from './input/InputGuard';
import { createDefaultStorage } from './persistence/storage';
import { BattleScene } from './scenes/BattleScene';
import { BootScene } from './scenes/BootScene';
import { showBlockedScreen } from './ui/BlockedScreen';
import { GameUI } from './ui/GameUI';

export const LOGICAL_WIDTH = 720;
export const LOGICAL_HEIGHT = 1280;

interface Metrics {
  dpr: number;
  width: number;
  height: number;
  renderScale: number;
}

/** Highest render density. Phones draw at up to 2x so the painted realms stay sharp, and a slow device can step down, but never to a blurry 1x while the screen is denser than that. */
let dprCap = Math.min(window.devicePixelRatio || 1, 2);
const dprFloor = Math.min(dprCap, 1.5);
let loopFaults = 0;

function measure(parent: HTMLElement): Metrics {
  const rect = parent.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  // The logical world is always 720 units wide; its height follows the screen's aspect ratio.
  return { dpr, width, height, renderScale: width / LOGICAL_WIDTH };
}

/** True while a text box has focus, so the phone's on-screen keyboard is (or is about to be) up. */
function typing(): boolean {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable || el instanceof HTMLTextAreaElement) return true;
  return el instanceof HTMLInputElement && !['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'file', 'color'].includes(el.type);
}

let shellHeight = 0;

/**
 * Portrait shell: fills phones, letterboxes into a centred 9:16 column on wide screens. While the player types, the
 * on-screen keyboard shrinks the visible area; the shell keeps its height then (the keyboard covers the bottom of the
 * page instead), so the game does not squash into the strip above the keyboard.
 */
function sizeShell(shell: HTMLElement): void {
  const vw = window.innerWidth;
  let vh = Math.ceil(window.visualViewport?.height ?? window.innerHeight);
  if (typing() && shellHeight > 0 && vh < shellHeight) vh = shellHeight;
  shellHeight = vh;
  const maxAspect = 0.6;
  const width = Math.min(vw, Math.round(vh * maxAspect));
  shell.style.width = `${width}px`;
  shell.style.height = `${vh}px`;
  document.documentElement.classList.toggle('framed', width < vw);
}

async function waitForFonts(): Promise<void> {
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 2000));
  const fonts = Promise.all([
    document.fonts.load('400 32px "Lilita One"'),
    document.fonts.load('700 24px "Cinzel"'),
    document.fonts.load('900 24px "Cinzel"'),
  ]).then(() => undefined);
  await Promise.race([fonts, timeout]).catch(() => undefined);
}

async function start(): Promise<void> {
  const shell = document.getElementById('shell')!;
  const parent = document.getElementById('game')!;
  const bootEl = document.getElementById('boot');
  sizeShell(shell);
  installInputGuard(document.body);

  await waitForFonts();

  const storage = createDefaultStorage();
  const controller = new GameController(storage);
  const load = controller.boot();
  // A brand-new player who asked their device for less motion starts with calmer effects in the battle too
  // (the menus already follow that setting through CSS).
  if (load.source === 'new' && !load.problem && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    controller.main.state.settings.reducedEffects = true;
  }
  controller.installLifecycle();
  wireHaptics(controller);
  const signIn = setupCloud(controller, storage);
  const ui = new GameUI(shell, controller);
  if (signIn.kind === 'signedIn') ui.toast(`Signed in${signIn.session.email ? ` as ${signIn.session.email}` : ''}. Your progress now saves to the cloud.`, 'good');
  else if (signIn.kind === 'error') ui.toast(`Sign-in failed: ${signIn.message}`, 'warn');

  if (load.source === 'newer') {
    // Handled by the blocked screen below; the save itself is untouched.
  } else if (load.problem) {
    const message =
      load.source === 'backup'
        ? 'Your latest save could not be read, so the backup save was restored.'
        : 'Your save could not be read and was set aside. A new game has started.';
    // Losing a save is news a player must not miss while the game is still loading.
    ui.toast(message, 'warn', 10_000);
  } else if (load.source === 'primary' && !controller.offlineReport) {
    ui.toast(`Welcome back, Guardian. Stage ${controller.sim.state.stage} awaits.`, 'good');
  }

  let metrics = measure(parent);
  const scenes: Phaser.Types.Scenes.SceneType[] = [BootScene, BattleScene];
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('gallery')) {
    const { GalleryScene } = await import('./scenes/dev/GalleryScene');
    scenes.unshift(GalleryScene);
    document.documentElement.classList.add('gallery');
  }
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: metrics.width,
    height: metrics.height,
    backgroundColor: '#0b0812',
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / metrics.dpr },
    render: { antialias: true, antialiasGL: true, mipmapFilter: 'LINEAR_MIPMAP_LINEAR', powerPreference: 'high-performance' },
    input: { activePointers: 4 },
    disableContextMenu: true,
    banner: false,
    fps: { target: 60, smoothStep: true },
    callbacks: {
      preBoot: (g) => {
        g.registry.set('controller', controller);
        g.registry.set('ui', ui);
        g.registry.set('renderScale', metrics.renderScale);
        g.registry.set('liteRender', false);
        if (import.meta.env.DEV) {
          (window as unknown as { __TG?: { controller: GameController; game: Phaser.Game; ui: GameUI } }).__TG = { controller, game: g, ui };
        }
        const start = g.loop.start.bind(g.loop);
        g.loop.start = (callback) =>
          start(
            guardFrame(callback, (error, count) => {
              loopFaults = count;
              if (count <= 5 || count % 600 === 0) console.error(`Game frame failed (${count} so far); the loop keeps running`, error);
            }),
          );
      },
      postBoot: () => {
        bootEl?.classList.add('boot--done');
        window.setTimeout(() => bootEl?.remove(), 700);
      },
    },
    scene: scenes,
  });

  // Another tab took over, or the save is from a newer build: stop drawing and ask for a reload.
  const onBlocked = (reason: NonNullable<GameController['blocked']>) => {
    showBlockedScreen(reason);
    game.loop.sleep();
  };
  const blockedAtBoot = controller.blocked;
  if (blockedAtBoot) game.events.once(Phaser.Core.Events.READY, () => onBlocked(blockedAtBoot));
  controller.events.on('blocked', ({ reason }) => onBlocked(reason));

  const resize = () => {
    sizeShell(shell);
    const next = measure(parent);
    if (next.width === metrics.width && next.height === metrics.height && next.dpr === metrics.dpr) return;
    metrics = next;
    game.registry.set('renderScale', metrics.renderScale);
    game.scale.resize(metrics.width, metrics.height);
    game.scale.setZoom(1 / metrics.dpr);
  };
  window.addEventListener('resize', resize);
  window.visualViewport?.addEventListener('resize', resize);
  // When typing ends the keyboard slides away; size the game to the full screen again once it has.
  document.addEventListener('focusout', () => window.setTimeout(resize, 350));
  new ResizeObserver(resize).observe(parent);

  // Slow frames make taps feel late. First drop the drifting fog and ambient particles (barely visible, costly to
  // draw), then trade a little sharpness for responsiveness. Both recover once frames are steady.
  let slowChecks = 0;
  let goodChecks = 0;
  let liteGood = 0;
  const nativeCap = dprCap;
  window.setInterval(() => {
    if (document.hidden) return;
    const fps = game.loop.actualFps;
    const lite = Boolean(game.registry.get('liteRender'));
    if (!lite && fps < 50) {
      slowChecks += 1;
      if (slowChecks >= 2) {
        slowChecks = 0;
        game.registry.set('liteRender', true);
      }
      return;
    }
    if (lite && dprCap >= nativeCap) {
      // Back to full effects after a long steady stretch at full sharpness.
      liteGood = fps >= 58 ? liteGood + 1 : 0;
      if (liteGood >= 20) {
        liteGood = 0;
        game.registry.set('liteRender', false);
      }
    }
    if (fps >= 55 && dprCap < nativeCap) {
      slowChecks = 0;
      goodChecks += 1;
      if (goodChecks >= 4) {
        goodChecks = 0;
        dprCap = Math.min(nativeCap, Math.round((dprCap + 0.25) * 4) / 4);
        resize();
      }
      return;
    }
    goodChecks = 0;
    if (dprCap <= dprFloor + 0.01) return;
    slowChecks = fps < 50 ? slowChecks + 1 : 0;
    if (slowChecks >= 2) {
      slowChecks = 0;
      dprCap = Math.max(dprFloor, Math.round((dprCap - 0.25) * 4) / 4);
      resize();
    }
  }, 1000);

  // Published builds install the service worker: offline launch screen, faster repeat loads, and what Android needs to
  // package the game for Google Play. Never in development or the browser tests, so stale caches can't hide changes.
  if (!import.meta.env.DEV && import.meta.env.MODE !== 'e2e' && !nativeApp() && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
    });
  }

  // Read-only hooks for the dev server and the browser tests' `e2e` build; published builds leave them out.
  if (!import.meta.env.DEV && import.meta.env.MODE !== 'e2e') return;
  const battle = () => game.scene.getScene('battle') as BattleScene | null;
  (window as unknown as { __tapGuardians: unknown }).__tapGuardians = {
    ready: () => Boolean(battle()?.sys.isActive()),
    renderer: () => (game.renderer.type === Phaser.WEBGL ? 'webgl' : 'canvas'),
    snapshot: () => {
      const s = controller.sim.state;
      return {
        stage: s.stage,
        highestStage: s.highestStage,
        killsThisStage: s.killsThisStage,
        gold: s.gold.toString(),
        guardianLevel: s.guardianLevel,
        bossActive: s.boss.active,
        bossFailed: s.bossFailed,
        bossTimeLeft: s.boss.timeLeft,
        monster: s.monster
          ? { name: s.monster.name, hp: s.monster.hp.toString(), maxHp: s.monster.maxHp.toString(), phase: s.monster.phase, isBoss: s.monster.isBoss }
          : null,
        taps: s.stats.taps,
        kills: s.stats.kills,
        rebirths: s.rebirths,
        settings: { ...s.settings },
      };
    },
    frame: () => game.loop.frame,
    faults: () => loopFaults + (battle()?.faultCount ?? 0),
    releasedPointers: () => battle()?.releasedPointers ?? 0,
    pointers: () => game.input.pointers.map((p) => ({ id: p.id, active: p.active, down: p.isDown })),
    monsterScreenPoint: () => {
      const scene = battle();
      const p = scene?.monsterWorldCenter();
      if (!p) return null;
      const rect = game.canvas.getBoundingClientRect();
      const k = rect.width / LOGICAL_WIDTH;
      return { x: rect.left + p.x * k, y: rect.top + p.y * k };
    },
    weakPointScreenPoint: () => {
      const p = battle()?.weakPointAt();
      if (!p) return null;
      const rect = game.canvas.getBoundingClientRect();
      const k = rect.width / LOGICAL_WIDTH;
      return { x: rect.left + p.x * k, y: rect.top + p.y * k };
    },
    layoutReport: () => {
      const scene = battle();
      const rect = game.canvas.getBoundingClientRect();
      const k = rect.width / LOGICAL_WIDTH;
      const r = scene?.layoutReport();
      if (!r) return null;
      const X = (n: number) => rect.left + n * k;
      const Y = (n: number) => rect.top + n * k;
      return {
        top: Y(r.top), bottom: Y(r.bottom), ground: Y(r.ground),
        hero: { x: X(r.hero.x), y: Y(r.hero.y), height: r.hero.height * k },
        monster: r.monster && { x: X(r.monster.x), top: Y(r.monster.top), bottom: Y(r.monster.bottom), left: X(r.monster.left), right: X(r.monster.right) },
        party: r.party.map((p) => ({ x: X(p.x), y: Y(p.y) })),
      };
    },
    figureBoxes: () => {
      const rect = game.canvas.getBoundingClientRect();
      const k = rect.width / LOGICAL_WIDTH;
      return (battle()?.figureBoxes() ?? []).map((b) => ({
        id: b.id,
        left: rect.left + b.left * k,
        right: rect.left + b.right * k,
        top: rect.top + b.top * k,
        bottom: rect.top + b.bottom * k,
      }));
    },
    partyScreenPoints: () => {
      const scene = battle();
      const rect = game.canvas.getBoundingClientRect();
      const k = rect.width / LOGICAL_WIDTH;
      return (scene?.partyWorldPoints() ?? []).map((p) => ({ x: rect.left + p.x * k, y: rect.top + p.y * k }));
    },
  };
}

void start();

/** Vibration in the iPhone app for the big moments (taps are handled by the battle scene). Nothing on the web. */
function wireHaptics(controller: GameController): void {
  if (!nativeApp()) return;
  const bind = () => {
    const ev = controller.main.events;
    ev.on('monsterKilled', ({ monster }) => {
      if (monster.isBoss) haptic('success');
    });
    ev.on('bossFailed', () => haptic('warning'));
    ev.on('furyStarted', () => haptic('heavy'));
    ev.on('weakPointHit', () => haptic('medium'));
    ev.on('bossTrick', () => haptic('warning'));
    ev.on('bossTrickEnded', ({ beaten }) => {
      if (beaten) haptic('success');
    });
    ev.on('rebirthed', () => haptic('heavy'));
    ev.on('vaultOpened', () => haptic('heavy'));
    ev.on('arenaResult', ({ won }) => haptic(won ? 'success' : 'warning'));
  };
  bind();
  controller.events.on('reset', bind);
}
