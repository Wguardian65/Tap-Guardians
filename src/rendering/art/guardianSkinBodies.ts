// Written by art-src/guardians/build_guardian.py. Do not edit by hand.
// Guardian bodies built from art-src/guardians/incoming: public/assets/guardian/hd/guardian-<id>.webp + .json.
// Values are the standing (body) frame in each atlas (used by the canvas doll and portraits).
export const GUARDIAN_SKIN_BODIES: Record<string, { x: number; y: number; w: number; h: number }> = {
  'grave-reaper': { x: 57, y: 90, w: 397, h: 416 },
  'ironheart-vanguard': { x: 108, y: 84, w: 295, h: 422 },
  'solar-seraph': { x: 75, y: 6, w: 361, h: 500 },
  'stormcaller': { x: 112, y: 34, w: 287, h: 472 },
  'voidbound': { x: 57, y: 14, w: 398, h: 492 },
};
