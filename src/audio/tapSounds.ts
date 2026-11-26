export const TAP_SOUNDS = [
  { id: 'classic', label: 'Classic', hint: 'Whoosh and thump' },
  { id: 'soft', label: 'Soft thump', hint: 'A low, quiet thud' },
  { id: 'wood', label: 'Wood tap', hint: 'A dry knock' },
  { id: 'pop', label: 'Pop', hint: 'A short bubble' },
  { id: 'chime', label: 'Chime', hint: 'A gentle bell note' },
  { id: 'none', label: 'Silent', hint: 'No tap sound' },
] as const;

export type TapSound = (typeof TAP_SOUNDS)[number]['id'];

export const DEFAULT_TAP_SOUND: TapSound = 'soft';

export function isTapSound(v: unknown): v is TapSound {
  return TAP_SOUNDS.some((s) => s.id === v);
}
