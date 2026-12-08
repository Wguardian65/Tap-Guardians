// Written by art-src/gear_art/build_armor.py. Do not edit by hand.
// Armor bases with a painted Guardian body: public/assets/guardian/hd/guardian-<baseId>.webp + .json.
// Values are the body frame in each atlas (used by the canvas doll and portrait).
export const PAINTED_ARMOR_BODIES: Record<string, { x: number; y: number; w: number; h: number }> = {
  'brass-stormplate': { x: 91, y: 6, w: 330, h: 500 },
  'cinder-harness': { x: 99, y: 6, w: 314, h: 500 },
  'permafrost-plate': { x: 101, y: 6, w: 310, h: 500 },
  'salt-coat': { x: 104, y: 6, w: 304, h: 500 },
  'thicket-mail': { x: 105, y: 6, w: 302, h: 500 },
};
