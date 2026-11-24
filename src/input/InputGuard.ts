/**
 * Stops the browser from treating rapid taps as page gestures: no scrolling, pinch/double-tap
 * zoom, text selection, long-press callouts or context menus over the game. Scrollable panels
 * opt back in with `data-scroll`.
 */
export function installInputGuard(root: HTMLElement): void {
  const allowScroll = (target: EventTarget | null) =>
    target instanceof Element && target.closest('[data-scroll], input[type="range"]') !== null;

  root.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1 || !allowScroll(e.target)) e.preventDefault();
    },
    { passive: false },
  );
  // iOS Safari pinch gestures.
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  }
  let lastTouchEnd = 0;
  root.addEventListener(
    'touchend',
    (e) => {
      const now = performance.now();
      const interactive = e.target instanceof Element && e.target.closest('button, input, label, [role="radio"]');
      if (!interactive && now - lastTouchEnd < 350) e.preventDefault();
      lastTouchEnd = now;
    },
    { passive: false },
  );
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  root.addEventListener('selectstart', (e) => {
    if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
  });
  root.addEventListener('dragstart', (e) => e.preventDefault());
}
