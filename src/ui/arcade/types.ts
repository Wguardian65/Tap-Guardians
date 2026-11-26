import type { AudioEngine } from '../../audio/AudioEngine';
import type { ArcadeRound } from '../../arcade/games';
import type { El } from '../dom';

export interface ViewContext {
  /** Strip above the play area for hearts, timers and combo chips. */
  hud: El;
  /** The play area. The view fills it and owns everything inside. */
  stage: El;
  audio: AudioEngine;
}

export interface GameView {
  round: ArcadeRound;
  /** Draws the current state of the round. Called every frame while the game is on screen. */
  update(): void;
  /** Extra lines for the result card, such as the best combo. */
  detail(): string[];
  /** Removes listeners and timers. The overlay clears the DOM itself. */
  destroy(): void;
}
