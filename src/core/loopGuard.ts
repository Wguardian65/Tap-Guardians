/**
 * Wraps one frame of a game loop so an exception cannot escape it. Phaser's frame timer only
 * schedules the next frame after the callback returns, so a single uncaught error would stop
 * rendering, input processing and every later tap until the page is reloaded.
 */
export function guardFrame(step: (time: number, delta: number) => void, onError: (error: unknown, count: number) => void): (time: number, delta: number) => void {
  let count = 0;
  return (time, delta) => {
    try {
      step(time, delta);
    } catch (error) {
      count++;
      onError(error, count);
    }
  };
}
