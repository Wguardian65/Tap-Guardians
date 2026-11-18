export const REGIONS = {
  forgotten_forest: {
    id: 'forgotten_forest',
    name: 'The Forgotten Forest',
    stageStart: 1,
    stageEnd: 50,
    bossName: 'The Hollow King',
    atmosphere: 'Mist curls through broken trees and crystal-flecked soil.',
    bgTop: 0x1a2430,
    bgMid: 0x243528,
    bgBottom: 0x16121f,
    accent: 0x3d8b6e,
    particle: 0x7ec8a3,
  },
};

export function regionForStage(stage) {
  return REGIONS.forgotten_forest;
}
