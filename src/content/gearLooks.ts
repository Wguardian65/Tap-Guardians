import type { AttackStyle } from './characters';
import type { Slot } from './equipment';
import { buildVaultLooks, buildVaultPalettes } from './vaultCatalog';

/** Shared colour kit used by a set's pieces so a full set reads as one look. */
export interface SetPalette {
  primary: string;
  secondary: string;
  metal: string;
  glow: string;
  cloth: string;
}

export const SET_PALETTES: Record<string, SetPalette> = {
  dawnforged: { primary: '#f0c060', secondary: '#ffe7a8', metal: '#d8b070', glow: '#ffd56a', cloth: '#6a3a18' },
  moonwoven: { primary: '#c8d8f0', secondary: '#f2f6ff', metal: '#9eb0d0', glow: '#a8c8ff', cloth: '#2a3458' },
  emberlord: { primary: '#ff6a3a', secondary: '#ffb070', metal: '#c05028', glow: '#ff9040', cloth: '#3a1410' },
  starweave: { primary: '#e8f0ff', secondary: '#ffffff', metal: '#b0c0e0', glow: '#9ad0ff', cloth: '#1a2040' },
  ...buildVaultPalettes(),
};

export interface GearLook {
  id: string;
  slot: Slot;
  /** Attack style this weapon grants; only weapons use it. */
  style?: AttackStyle;
  /** Slash / trail tint when this piece drives the effect. */
  accent: number;
  primary: string;
  secondary: string;
  metal: string;
  glow: string | null;
  cloth?: string;
  /** Short label used by the doll tooltip. */
  motif: string;
}

/** One look per item base. Non-set pieces keep a distinct silhouette; set pieces share a palette. */
export const GEAR_LOOKS: Record<string, GearLook> = {
  greatsword: {
    id: 'greatsword',
    slot: 'weapon',
    style: 'axe',
    accent: 0xc8d0e0,
    primary: '#9aa3b5',
    secondary: '#e8eef8',
    metal: '#6a7080',
    glow: null,
    motif: 'broad steel blade',
  },
  'war-glaive': {
    id: 'war-glaive',
    slot: 'weapon',
    style: 'spear',
    accent: 0x7fe0ff,
    primary: '#7a90a8',
    secondary: '#d0e8f8',
    metal: '#4a6078',
    glow: '#6fd0ff',
    motif: 'long frost glaive',
  },
  shardedge: {
    id: 'shardedge',
    slot: 'weapon',
    style: 'axe',
    accent: 0xb67cff,
    primary: '#a070e0',
    secondary: '#e8d8ff',
    metal: '#6a40a0',
    glow: '#c090ff',
    motif: 'jagged crystal edge',
  },
  'dawn-blade': {
    id: 'dawn-blade',
    slot: 'weapon',
    style: 'axe',
    accent: 0xffd56a,
    ...SET_PALETTES.dawnforged,
    glow: SET_PALETTES.dawnforged.glow,
    motif: 'sunrise greatblade',
  },
  'moon-saber': {
    id: 'moon-saber',
    slot: 'weapon',
    style: 'axe',
    accent: 0xa8c8ff,
    ...SET_PALETTES.moonwoven,
    glow: SET_PALETTES.moonwoven.glow,
    motif: 'curved moon saber',
  },
  'iron-helm': {
    id: 'iron-helm',
    slot: 'helmet',
    accent: 0x9aa0a6,
    primary: '#6a7080',
    secondary: '#b0b8c8',
    metal: '#4a5060',
    glow: null,
    motif: 'plain iron helm',
  },
  visor: {
    id: 'visor',
    slot: 'helmet',
    accent: 0xff9040,
    primary: '#5a4840',
    secondary: '#c08050',
    metal: '#3a3028',
    glow: '#ff7a40',
    motif: 'ashen glowing visor',
  },
  'dawn-helm': {
    id: 'dawn-helm',
    slot: 'helmet',
    accent: 0xffd56a,
    ...SET_PALETTES.dawnforged,
    glow: SET_PALETTES.dawnforged.glow,
    motif: 'crested dawn helm',
  },
  'moon-circlet': {
    id: 'moon-circlet',
    slot: 'helmet',
    accent: 0xa8c8ff,
    ...SET_PALETTES.moonwoven,
    glow: SET_PALETTES.moonwoven.glow,
    motif: 'silver moon circlet',
  },
  'ancient-plate': {
    id: 'ancient-plate',
    slot: 'armor',
    accent: 0x8a90a0,
    primary: '#5a6478',
    secondary: '#a8b0c0',
    metal: '#3a4050',
    glow: null,
    cloth: '#2a2038',
    motif: 'scarred ancient plate',
  },
  'watch-mail': {
    id: 'watch-mail',
    slot: 'armor',
    accent: 0x6fd27a,
    primary: '#4a6858',
    secondary: '#90b8a0',
    metal: '#2a4038',
    glow: '#70d090',
    cloth: '#1a3028',
    motif: 'gatehouse mail',
  },
  'dawn-plate': {
    id: 'dawn-plate',
    slot: 'armor',
    accent: 0xffd56a,
    ...SET_PALETTES.dawnforged,
    glow: SET_PALETTES.dawnforged.glow,
    cloth: SET_PALETTES.dawnforged.cloth,
    motif: 'prayer-cut dawn plate',
  },
  'moon-mantle': {
    id: 'moon-mantle',
    slot: 'armor',
    accent: 0xa8c8ff,
    ...SET_PALETTES.moonwoven,
    glow: SET_PALETTES.moonwoven.glow,
    cloth: SET_PALETTES.moonwoven.cloth,
    motif: 'flowing moon mantle',
  },
  'ember-aura': {
    id: 'ember-aura',
    slot: 'aura',
    accent: 0xff6a3a,
    primary: '#ff6a3a',
    secondary: '#ffb070',
    metal: '#c04020',
    glow: '#ff8040',
    motif: 'warm ember halo',
  },
  'frost-halo': {
    id: 'frost-halo',
    slot: 'aura',
    accent: 0x7fe8ff,
    primary: '#7fe8ff',
    secondary: '#d8f8ff',
    metal: '#40a0c0',
    glow: '#9ff0ff',
    motif: 'ringing frost halo',
  },
  'gilded-nimbus': {
    id: 'gilded-nimbus',
    slot: 'aura',
    accent: 0xffd56a,
    primary: '#ffd56a',
    secondary: '#fff2c0',
    metal: '#c09030',
    glow: '#ffe080',
    motif: 'drifting gold nimbus',
  },
  'azure-arc': {
    id: 'azure-arc',
    slot: 'attackEffect',
    accent: 0x5ad0ff,
    primary: '#5ad0ff',
    secondary: '#d0f0ff',
    metal: '#2080b0',
    glow: '#70e0ff',
    motif: 'cyan arc trail',
  },
  'storm-streak': {
    id: 'storm-streak',
    slot: 'attackEffect',
    accent: 0xb0d0ff,
    primary: '#90b8ff',
    secondary: '#e8f0ff',
    metal: '#4060a0',
    glow: '#c0d8ff',
    motif: 'thunder streak',
  },
  'void-rift': {
    id: 'void-rift',
    slot: 'attackEffect',
    accent: 0x7a4cff,
    primary: '#5a30a0',
    secondary: '#c090ff',
    metal: '#2a1048',
    glow: '#9040ff',
    motif: 'starless rift trail',
  },
  'ember-brand': {
    id: 'ember-brand',
    slot: 'weapon',
    style: 'axe',
    accent: 0xff6a3a,
    ...SET_PALETTES.emberlord,
    glow: SET_PALETTES.emberlord.glow,
    motif: 'ever-warm brand',
  },
  'ember-crown': {
    id: 'ember-crown',
    slot: 'helmet',
    accent: 0xff6a3a,
    ...SET_PALETTES.emberlord,
    glow: SET_PALETTES.emberlord.glow,
    motif: 'triple-flame crown',
  },
  'heart-of-eternity': {
    id: 'heart-of-eternity',
    slot: 'aura',
    accent: 0xff9bf0,
    primary: '#ff7ad0',
    secondary: '#ffd0f0',
    metal: '#a04080',
    glow: '#ff90e0',
    motif: 'beating eternity heart',
  },
  'thronebreaker-crown': {
    id: 'thronebreaker-crown',
    slot: 'helmet',
    accent: 0xffc94a,
    primary: '#6a5040',
    secondary: '#e0b060',
    metal: '#3a2818',
    glow: '#ffc040',
    motif: 'broken iron crown',
  },
  'ember-cuirass': {
    id: 'ember-cuirass',
    slot: 'armor',
    accent: 0xff6a3a,
    ...SET_PALETTES.emberlord,
    glow: SET_PALETTES.emberlord.glow,
    cloth: SET_PALETTES.emberlord.cloth,
    motif: 'scorched ember cuirass',
  },
  'star-edge': {
    id: 'star-edge',
    slot: 'weapon',
    style: 'axe',
    accent: 0x9ad0ff,
    ...SET_PALETTES.starweave,
    glow: SET_PALETTES.starweave.glow,
    motif: 'thin starlit edge',
  },
  'star-halo': {
    id: 'star-halo',
    slot: 'aura',
    accent: 0x9ad0ff,
    ...SET_PALETTES.starweave,
    glow: SET_PALETTES.starweave.glow,
    motif: 'slow constellation',
  },
  'star-trail': {
    id: 'star-trail',
    slot: 'attackEffect',
    accent: 0xe8f0ff,
    ...SET_PALETTES.starweave,
    glow: SET_PALETTES.starweave.glow,
    motif: 'silver star thread',
  },
  ...buildVaultLooks(),
};

export function getGearLook(baseId: string): GearLook | undefined {
  return GEAR_LOOKS[baseId];
}
