export interface UiLayout {
  /** Shell size in CSS pixels. */
  shellWidth: number;
  shellHeight: number;
  /** Bottom edge of the top HUD and top edge of the lower panel, in CSS pixels from the shell top. */
  battleTop: number;
  battleBottom: number;
  /** Where collected coins should fly (gold counter), CSS pixels relative to the shell. */
  goldTarget: { x: number; y: number };
}

export type BannerKind = 'realm' | 'boss' | 'stage' | 'fail' | 'level' | 'special';

/** What the battle scene needs from the DOM interface. */
export interface UiBridge {
  getLayout(): UiLayout;
  onLayoutChange(cb: () => void): void;
  banner(title: string, subtitle: string, kind: BannerKind): void;
  pulseGold(): void;
}
