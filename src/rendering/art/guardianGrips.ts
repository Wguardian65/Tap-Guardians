// Written by art-src/gear_art/grips.py from grips.json. Do not edit by hand.
/** Where the held weapon sits in each painted frame: rig units from the feet, and its angle (radians). */
export interface Grip {
  x: number;
  y: number;
  rot: number;
}

/** Body id -> frame name -> grip. Bodies that paint their own weapon are not listed. */
export const GUARDIAN_GRIPS: Record<string, Record<string, Grip>> = {
  'plain': {
    body: { x: 52.8, y: -122.5, rot: 0.220 },
    atk_windup: { x: 79.5, y: -211.5, rot: 0.746 },
    atk_strike: { x: 51.2, y: -230.0, rot: 0.413 },
    atk_impact: { x: 98.8, y: -207.5, rot: 0.846 },
    atk_recover: { x: 67.0, y: -167.5, rot: 0.450 },
  },
  'dawn-unarmed': {
    body: { x: 43.0, y: -130.5, rot: 0.220 },
    atk_windup: { x: 16.0, y: -149.5, rot: 0.220 },
    atk_strike: { x: 69.0, y: -222.5, rot: 0.601 },
    atk_impact: { x: 106.2, y: -211.0, rot: 0.838 },
    atk_recover: { x: 26.5, y: -140.0, rot: 0.220 },
  },
  'moon-unarmed': {
    body: { x: -56.2, y: -141.0, rot: -0.220 },
    atk_windup: { x: -71.2, y: -195.5, rot: -0.859 },
    atk_strike: { x: -107.0, y: -198.5, rot: -0.926 },
    atk_impact: { x: -53.0, y: -190.0, rot: -0.809 },
    atk_recover: { x: -62.2, y: -192.5, rot: -0.450 },
  },
  'ember-unarmed': {
    body: { x: 50.2, y: -134.5, rot: 0.220 },
    atk_windup: { x: 34.8, y: -147.5, rot: 0.220 },
    atk_strike: { x: 73.8, y: -205.0, rot: 0.776 },
    atk_impact: { x: 76.8, y: -194.0, rot: 0.892 },
    atk_recover: { x: -70.8, y: -166.5, rot: -0.450 },
  },
  'watch-unarmed': {
    body: { x: 48.5, y: -134.0, rot: 0.220 },
    atk_windup: { x: 85.0, y: -201.0, rot: 0.857 },
    atk_strike: { x: 70.0, y: -202.0, rot: 0.788 },
    atk_impact: { x: 99.0, y: -194.0, rot: 0.945 },
    atk_recover: { x: 77.5, y: -124.5, rot: 0.220 },
  },
  'ancient-unarmed': {
    body: { x: 51.8, y: -135.0, rot: 0.220 },
    atk_windup: { x: 25.2, y: -131.5, rot: 0.220 },
    atk_strike: { x: 105.2, y: -198.0, rot: 0.923 },
    atk_impact: { x: 78.8, y: -211.0, rot: 0.743 },
    atk_recover: { x: 56.2, y: -202.0, rot: 0.450 },
  },
  'brass-stormplate': {
    body: { x: 48.5, y: -138.0, rot: 0.220 },
    atk_windup: { x: 70.0, y: -146.5, rot: 0.220 },
    atk_strike: { x: 109.2, y: -180.0, rot: 0.905 },
    atk_impact: { x: 68.8, y: -173.5, rot: 0.650 },
    atk_recover: { x: 59.2, y: -146.0, rot: 0.450 },
  },
  'char-plate': {
    body: { x: 51.5, y: -125.0, rot: 0.220 },
    atk_windup: { x: 72.2, y: -160.5, rot: 0.866 },
    atk_strike: { x: 85.2, y: -181.5, rot: 0.736 },
    atk_impact: { x: 91.5, y: -148.5, rot: 0.979 },
    atk_recover: { x: 39.0, y: -158.5, rot: 0.450 },
  },
  'cinder-harness': {
    body: { x: 52.2, y: -128.0, rot: 0.220 },
    atk_windup: { x: 67.5, y: -150.0, rot: 1.239 },
    atk_strike: { x: 102.8, y: -181.5, rot: 0.877 },
    atk_impact: { x: 85.5, y: -171.5, rot: 0.730 },
    atk_recover: { x: 61.2, y: -152.0, rot: 0.450 },
  },
  'dune-lamellar': {
    body: { x: 50.5, y: -138.0, rot: 0.220 },
    atk_windup: { x: 41.8, y: -131.0, rot: 0.220 },
    atk_strike: { x: 70.2, y: -155.5, rot: 1.107 },
    atk_impact: { x: 0.2, y: -63.5, rot: -2.095 },
    atk_recover: { x: 49.8, y: -156.5, rot: 0.450 },
  },
  'gloam-plate': {
    body: { x: 52.2, y: -128.0, rot: 0.220 },
    atk_windup: { x: 41.0, y: -134.5, rot: 0.220 },
    atk_strike: { x: 73.0, y: -152.5, rot: 1.189 },
    atk_impact: { x: 30.2, y: -80.0, rot: 2.063 },
    atk_recover: { x: 54.8, y: -162.5, rot: 0.450 },
  },
  'meteor-plate': {
    body: { x: 47.8, y: -128.0, rot: 0.220 },
    atk_windup: { x: 60.0, y: -92.5, rot: 0.220 },
    atk_strike: { x: 67.0, y: -116.5, rot: 1.165 },
    atk_impact: { x: 53.5, y: -22.0, rot: 1.873 },
    atk_recover: { x: 7.8, y: -30.0, rot: 0.220 },
  },
  'nave-plate': {
    body: { x: 48.5, y: -128.0, rot: 0.220 },
    atk_windup: { x: 61.0, y: -78.5, rot: 0.220 },
    atk_strike: { x: 65.5, y: -109.5, rot: 1.250 },
    atk_impact: { x: 52.0, y: -17.5, rot: 1.888 },
    atk_recover: { x: -3.0, y: -25.0, rot: 0.220 },
  },
  'night-petal-mail': {
    body: { x: 50.2, y: -128.0, rot: 0.220 },
    atk_windup: { x: 63.5, y: -82.0, rot: 0.220 },
    atk_strike: { x: 69.5, y: -111.0, rot: 1.210 },
    atk_impact: { x: 59.8, y: -16.0, rot: 1.833 },
    atk_recover: { x: 2.0, y: -25.5, rot: 0.220 },
  },
  'ossuary-plate': {
    body: { x: 55.0, y: -128.0, rot: 0.220 },
    atk_windup: { x: 42.8, y: -137.5, rot: 0.220 },
    atk_strike: { x: 74.5, y: -152.0, rot: 1.168 },
    atk_impact: { x: 31.5, y: -79.0, rot: 2.052 },
    atk_recover: { x: 44.0, y: -159.5, rot: 0.450 },
  },
  'permafrost-plate': {
    body: { x: 53.2, y: -131.5, rot: 0.220 },
    atk_windup: { x: 72.2, y: -192.5, rot: 0.744 },
    atk_strike: { x: 51.2, y: -211.0, rot: 0.439 },
    atk_impact: { x: 94.5, y: -192.0, rot: 0.831 },
    atk_recover: { x: 67.8, y: -146.5, rot: 0.220 },
  },
  'relic-cuirass': {
    body: { x: 54.5, y: -134.0, rot: 0.220 },
    atk_windup: { x: 43.8, y: -134.0, rot: 0.220 },
    atk_strike: { x: 72.8, y: -150.5, rot: 1.196 },
    atk_impact: { x: 31.0, y: -75.5, rot: 2.058 },
    atk_recover: { x: 45.5, y: -159.5, rot: 0.450 },
  },
  'salt-coat': {
    body: { x: 51.8, y: -128.0, rot: 0.220 },
    atk_windup: { x: 69.2, y: -146.5, rot: 0.220 },
    atk_strike: { x: 104.0, y: -180.5, rot: 0.894 },
    atk_impact: { x: 72.2, y: -165.0, rot: 0.732 },
    atk_recover: { x: 60.5, y: -156.0, rot: 0.450 },
  },
  'scale-glass-mail': {
    body: { x: 51.5, y: -128.0, rot: 0.220 },
    atk_windup: { x: 71.2, y: -195.0, rot: 0.734 },
    atk_strike: { x: 51.8, y: -214.0, rot: 0.440 },
    atk_impact: { x: 92.8, y: -193.0, rot: 0.814 },
    atk_recover: { x: 60.5, y: -148.0, rot: 0.450 },
  },
  'thicket-mail': {
    body: { x: 55.8, y: -134.5, rot: 0.220 },
    atk_windup: { x: 66.8, y: -151.0, rot: 1.210 },
    atk_strike: { x: 107.5, y: -177.5, rot: 0.907 },
    atk_impact: { x: 89.8, y: -169.5, rot: 0.796 },
    atk_recover: { x: 61.2, y: -148.5, rot: 0.450 },
  },
  'tideglass-mail': {
    body: { x: 49.8, y: -125.0, rot: 0.220 },
    atk_windup: { x: 73.0, y: -190.0, rot: 0.754 },
    atk_strike: { x: 50.8, y: -209.0, rot: 0.441 },
    atk_impact: { x: 96.5, y: -193.5, rot: 0.831 },
    atk_recover: { x: 68.2, y: -146.5, rot: 0.220 },
  },
  'umbra-plate': {
    body: { x: 51.0, y: -131.5, rot: 0.220 },
    atk_windup: { x: 64.8, y: -130.0, rot: 0.220 },
    atk_strike: { x: 99.8, y: -159.5, rot: 0.968 },
    atk_impact: { x: 34.2, y: -15.0, rot: 2.056 },
    atk_recover: { x: 54.0, y: -135.0, rot: 0.220 },
  },
};
