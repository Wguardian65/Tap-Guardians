import type { AttackStyle } from './characters';
import type { ItemBase, SetBonus, SetDef, Slot, VaultRarityId } from './equipment';
import type { GearLook, SetPalette } from './gearLooks';
import type { StatKey } from './stats';
import type { Rng } from '../core/rng';

export const VAULT_RARITY_ORDER: VaultRarityId[] = ['ascendant', 'primordial', 'eternal', 'absolute'];

const VAULT_SLOTS: Slot[] = ['weapon', 'helmet', 'armor', 'aura', 'attackEffect'];

interface PieceSpec {
  id: string;
  name: string;
  lore: string;
  motif: string;
  style?: AttackStyle;
}

export interface VaultSetSpec {
  id: string;
  name: string;
  lore: string;
  look: string;
  palette: SetPalette;
  /** Hex accent without # for trail tints. */
  accent: number;
  /** Fixed rarity for every piece in this set — always above Divine. */
  vaultRarity: VaultRarityId;
  bonuses: SetBonus[];
  pieces: Record<Slot, PieceSpec>;
}

function piece(id: string, name: string, lore: string, motif: string, style?: AttackStyle): PieceSpec {
  return { id, name, lore, motif, style };
}

function bonuses(...pairs: [StatKey, number][]): SetBonus[] {
  return pairs.map(([stat, value]) => ({ stat, value }));
}

/** All Relic Vault sets — lootbox-exclusive gear above Divine. */
export const VAULT_SET_SPECS: VaultSetSpec[] = [
  {
    id: 'hollow-sun',
    name: 'Hollow Sun',
    lore: 'Armour of the king who crowned himself with an eclipse and never saw daylight again.',
    look: 'Black-gold eclipse plates, living corona helm, and a hollow sun that burns without heat.',
    palette: { primary: '#1a1208', secondary: '#ffd56a', metal: '#3a2a18', glow: '#ffc040', cloth: '#0a0804' },
    accent: 0xffc040,
    vaultRarity: 'primordial',
    bonuses: bonuses(['allDamage', 0.18], ['tapDamage', 0.4], ['critDamage', 0.75]),
    pieces: {
      weapon: piece('eclipse-brand', 'Eclipse Brand', 'A black-gold greatblade that drinks the noon and returns it as a corona.', 'black-gold eclipse brand', 'axe'),
      helmet: piece('corona-circlet', 'Corona Circlet', 'A ring of living fire that never quite touches the brow.', 'living corona circlet'),
      armor: piece('umbra-plate', 'Umbra Plate', 'Night-forged plates etched with a sun that refuses to rise.', 'night-etched umbra plate'),
      aura: piece('solar-wake', 'Solar Wake', 'A hollow sun hangs behind the shoulders and burns without heat.', 'hollow sun wake'),
      attackEffect: piece('corona-slash', 'Corona Slash', 'Each swing leaves a golden crescent that fades into eclipse.', 'golden eclipse crescent'),
    },
  },
  {
    id: 'tideglass',
    name: 'Tideglass Reliquary',
    lore: 'Salvaged from a cathedral that sank with its choir still singing.',
    look: 'Pearl and teal tideglass, bioluminescent motes, seafoam trails after every swing.',
    palette: { primary: '#3ad0c8', secondary: '#e8fff8', metal: '#70b8c8', glow: '#7ef0e0', cloth: '#0a3040' },
    accent: 0x7ef0e0,
    vaultRarity: 'primordial',
    bonuses: bonuses(['companionDamage', 0.35], ['goldGain', 0.2], ['manaRegen', 0.15]),
    pieces: {
      weapon: piece('abyssal-glaive', 'Abyssal Glaive', 'Tideglass haft, pearl edge — it sings when deep water is near.', 'pearl-edged abyssal glaive', 'spear'),
      helmet: piece('pearl-diadem', 'Pearl Diadem', 'Seven pearls, each holding a different depth of the sea.', 'seven-pearl diadem'),
      armor: piece('tideglass-mail', 'Tideglass Mail', 'Translucent scales that catch light like stained cathedral windows underwater.', 'cathedral tideglass mail'),
      aura: piece('reliquary-halo', 'Reliquary Halo', 'Bioluminescent motes orbit like lantern fish around a sunken shrine.', 'lantern-fish reliquary halo'),
      attackEffect: piece('foamwake-trail', 'Foamwake Trail', 'A ribbon of seafoam and silver that hangs in the air after every cut.', 'seafoam silver trail'),
    },
  },
  {
    id: 'bloodglass',
    name: 'Bloodglass Covenant',
    lore: 'Sworn in shattered rose windows. The glass remembers every vow; the blade enforces them.',
    look: 'Crimson stained-glass facets, a high mitre of rose light, and sanctum arcs on the swing.',
    palette: { primary: '#c01840', secondary: '#ff90b0', metal: '#6a1028', glow: '#ff4068', cloth: '#2a0810' },
    accent: 0xff4068,
    vaultRarity: 'primordial',
    bonuses: bonuses(['attackSpeed', 0.12], ['abilityPower', 0.25], ['critChance', 0.05]),
    pieces: {
      weapon: piece('covenant-edge', 'Covenant Edge', 'Crimson glass blade sealed with a vow that has never been spoken aloud.', 'crimson glass covenant edge', 'axe'),
      helmet: piece('stained-mitre', 'Stained Mitre', 'A high helm of shattered rose windows that still remember the prayer.', 'rose-window stained mitre'),
      armor: piece('relic-cuirass', 'Relic Cuirass', 'Faceted bloodglass plates that glow when a promise is kept.', 'faceted bloodglass cuirass'),
      aura: piece('crimson-glass-aura', 'Crimson Glass Aura', 'Shards of sanctuary light circle the wearer without cutting them.', 'orbiting sanctuary shards'),
      attackEffect: piece('sanctum-slash', 'Sanctum Slash', "Each swing paints a stained-glass arc that briefly holds a saint's face.", 'stained-glass sanctum arc'),
    },
  },
  {
    id: 'frostvein',
    name: 'Frostvein',
    lore: 'Cut from the heart of a glacier that never thawed, even under a dying sun.',
    look: 'Ice-veined steel, rime crown, and a breath of blizzard that trails the blade.',
    palette: { primary: '#b8e8ff', secondary: '#f4fcff', metal: '#6a90a8', glow: '#9ad8ff', cloth: '#183048' },
    accent: 0x9ad8ff,
    vaultRarity: 'ascendant',
    bonuses: bonuses(['critChance', 0.06], ['critDamage', 0.6], ['attackSpeed', 0.08]),
    pieces: {
      weapon: piece('rime-cleaver', 'Rime Cleaver', 'A cleaver of clear ice with a steel spine that never frosts over.', 'ice-veined rime cleaver', 'axe'),
      helmet: piece('glacier-crown', 'Glacier Crown', 'Spines of blue ice that hum when the wind rises.', 'spined glacier crown'),
      armor: piece('permafrost-plate', 'Permafrost Plate', 'Plates sealed with living frost that crackle on every step.', 'living permafrost plate'),
      aura: piece('blizzard-wake', 'Blizzard Wake', 'A slow swirl of snow that never settles on the ground.', 'swirling blizzard wake'),
      attackEffect: piece('rime-arc', 'Rime Arc', 'Each swing throws a crescent of glittering frost.', 'glittering rime arc'),
    },
  },
  {
    id: 'cindercoil',
    name: 'Cindercoil',
    lore: 'Wound from copper that still remembers the forge, and ash that refused to cool.',
    look: 'Molten copper coils, cinder helm, sparks that chase every strike.',
    palette: { primary: '#d86828', secondary: '#ffc090', metal: '#8a4020', glow: '#ff8040', cloth: '#2a1008' },
    accent: 0xff8040,
    vaultRarity: 'ascendant',
    bonuses: bonuses(['tapDamage', 0.35], ['abilityPower', 0.2], ['attackSpeed', 0.1]),
    pieces: {
      weapon: piece('coilbrand', 'Coilbrand', 'A blade wrapped in copper wire that glows hotter with every kill.', 'copper-coil brand', 'axe'),
      helmet: piece('ash-mask', 'Ash Mask', 'A faceplate of cooled slag with eye slits of living ember.', 'slag ash mask'),
      armor: piece('cinder-harness', 'Cinder Harness', 'Coiled plates that shed sparks when the wearer runs.', 'sparking cinder harness'),
      aura: piece('forge-halo', 'Forge Halo', 'A ring of hammer-sparks that never quite die.', 'hammer-spark forge halo'),
      attackEffect: piece('ember-coil-trail', 'Ember Coil Trail', 'A helix of orange sparks left hanging after the swing.', 'helical ember trail'),
    },
  },
  {
    id: 'briarthorn',
    name: 'Briarthorn',
    lore: 'Grown, not forged — a living thicket that chose a guardian to wear it.',
    look: 'Living briar armour, thorn circlet, petals and sap-light on the swing.',
    palette: { primary: '#3a8040', secondary: '#b8e090', metal: '#506838', glow: '#70d060', cloth: '#142818' },
    accent: 0x70d060,
    vaultRarity: 'ascendant',
    bonuses: bonuses(['companionDamage', 0.4], ['goldGain', 0.15], ['maxMana', 0.12]),
    pieces: {
      weapon: piece('thornlance', 'Thornlance', 'A spear of braided briar with a tip of green glass.', 'braided thornlance', 'spear'),
      helmet: piece('briar-circlet', 'Briar Circlet', 'A crown of living thorns that never prick the wearer.', 'living briar circlet'),
      armor: piece('thicket-mail', 'Thicket Mail', 'Woven vines that harden when struck and bloom when resting.', 'blooming thicket mail'),
      aura: piece('saplight-halo', 'Saplight Halo', 'Soft green motes drift like pollen around the shoulders.', 'drifting saplight halo'),
      attackEffect: piece('petal-wake', 'Petal Wake', 'Each cut scatters luminous petals that fade into moss.', 'luminous petal wake'),
    },
  },
  {
    id: 'thunderwake',
    name: 'Thunderwake',
    lore: 'Struck once by a storm that named itself, and the brass has rung ever since.',
    look: 'Brass storm-plate, lightning crest, and thunder that lags a heartbeat behind the blade.',
    palette: { primary: '#c8a858', secondary: '#fff0c0', metal: '#706030', glow: '#ffe080', cloth: '#282010' },
    accent: 0xffe080,
    vaultRarity: 'ascendant',
    bonuses: bonuses(['attackSpeed', 0.15], ['allDamage', 0.12], ['abilityDuration', 0.12]),
    pieces: {
      weapon: piece('storm-maul', 'Storm Maul', 'A brass-headed maul that cracks with every delayed thunder.', 'brass storm maul', 'axe'),
      helmet: piece('lightning-crest', 'Lightning Crest', 'A helm whose plume is a frozen fork of lightning.', 'forked lightning crest'),
      armor: piece('brass-stormplate', 'Brass Stormplate', 'Hammered brass that smells of rain before the clouds arrive.', 'rain-scented stormplate'),
      aura: piece('charge-nimbus', 'Charge Nimbus', 'Static lifts the hair and sparks jump between the pauldrons.', 'static charge nimbus'),
      attackEffect: piece('aftershock-trail', 'Aftershock Trail', 'A pale flash, then the boom — always a step late.', 'delayed aftershock trail'),
    },
  },
  {
    id: 'bonechoir',
    name: 'Bonechoir',
    lore: 'Carved from saints who sang as they died. The armour still keeps the harmony.',
    look: 'Ivory bone plate, choir mask, pale motes that hum on the swing.',
    palette: { primary: '#e8e0d0', secondary: '#fff8f0', metal: '#a09080', glow: '#f0e8d8', cloth: '#302820' },
    accent: 0xf0e8d8,
    vaultRarity: 'eternal',
    bonuses: bonuses(['abilityPower', 0.3], ['manaRegen', 0.18], ['maxMana', 0.15]),
    pieces: {
      weapon: piece('relic-fluteblade', 'Relic Fluteblade', 'A slender blade that whistles a minor key when swung.', 'whistling fluteblade', 'daggers'),
      helmet: piece('choir-mask', 'Choir Mask', 'A bone mask with three mouths that never move, yet sing.', 'three-mouthed choir mask'),
      armor: piece('ossuary-plate', 'Ossuary Plate', 'Ribbed ivory plates bound with quiet silver wire.', 'ribbed ossuary plate'),
      aura: piece('requiem-halo', 'Requiem Halo', 'Pale notes of light circle like a score written in air.', 'circling requiem halo'),
      attackEffect: piece('hymn-slash', 'Hymn Slash', 'Each swing leaves a staff of glowing notes that fade in tempo.', 'glowing hymn slash'),
    },
  },
  {
    id: 'mirage-sultan',
    name: 'Mirage Sultan',
    lore: 'Worn by a desert prince who ruled a city that existed only at noon.',
    look: 'Sun-bleached gold, silk veil helm, heat-haze trails that bend the eye.',
    palette: { primary: '#e0b050', secondary: '#fff0c8', metal: '#a08040', glow: '#ffd878', cloth: '#403018' },
    accent: 0xffd878,
    vaultRarity: 'eternal',
    bonuses: bonuses(['goldGain', 0.28], ['critChance', 0.05], ['allDamage', 0.1]),
    pieces: {
      weapon: piece('sultan-scimitar', 'Sultan Scimitar', 'A curved blade that looks longer than it is in the heat.', 'heat-bent sultan scimitar', 'axe'),
      helmet: piece('veil-helm', 'Veil Helm', 'Gold filigree and a silk veil that never stirs in the wind.', 'silk veil helm'),
      armor: piece('dune-lamellar', 'Dune Lamellar', 'Overlapping scales the colour of late-afternoon sand.', 'sand-gold dune lamellar'),
      aura: piece('heat-haze', 'Heat Haze', 'The air warps around the wearer like a mirage on the road.', 'warping heat haze'),
      attackEffect: piece('mirage-cut', 'Mirage Cut', 'Two trails appear — only one is real.', 'double mirage cut'),
    },
  },
  {
    id: 'gloamspire',
    name: 'Gloamspire',
    lore: 'Taken from the top of a tower that watches dusk arrive, every day, forever.',
    look: 'Dusk-amber stone plate, spire helm, gloaming motes that dim the room.',
    palette: { primary: '#c07040', secondary: '#f0c090', metal: '#684828', glow: '#e09050', cloth: '#281808' },
    accent: 0xe09050,
    vaultRarity: 'eternal',
    bonuses: bonuses(['tapDamage', 0.3], ['critDamage', 0.55], ['abilityDuration', 0.1]),
    pieces: {
      weapon: piece('spire-pike', 'Spire Pike', 'A long pike tipped with amber that catches the last light.', 'amber-tipped spire pike', 'spear'),
      helmet: piece('dusk-helm', 'Dusk Helm', 'A tall helm like a tower window facing west.', 'west-facing dusk helm'),
      armor: piece('gloam-plate', 'Gloam Plate', 'Stone-and-bronze plates the colour of evening walls.', 'evening gloam plate'),
      aura: piece('twilight-mantle', 'Twilight Mantle', 'A soft umber glow that shortens every shadow.', 'umber twilight mantle'),
      attackEffect: piece('gloaming-arc', 'Gloaming Arc', 'A low amber arc that fades into blue night.', 'amber-to-night arc'),
    },
  },
  {
    id: 'ironhymn',
    name: 'Ironhymn',
    lore: 'Forged in a foundry-cathedral where hammers kept time with the choir.',
    look: 'Cathedral iron, hymn-etched helm, ringing sparks on every strike.',
    palette: { primary: '#708090', secondary: '#d0d8e0', metal: '#405060', glow: '#a0b0c8', cloth: '#181c28' },
    accent: 0xa0b0c8,
    vaultRarity: 'eternal',
    bonuses: bonuses(['allDamage', 0.15], ['companionDamage', 0.25], ['abilityPower', 0.15]),
    pieces: {
      weapon: piece('bell-hammer', 'Bell Hammer', 'A warhammer cast from a cracked cathedral bell.', 'cracked-bell warhammer', 'axe'),
      helmet: piece('cantor-helm', 'Cantor Helm', 'Iron cheeks etched with a hymn only smiths can read.', 'hymn-etched cantor helm'),
      armor: piece('nave-plate', 'Nave Plate', 'Broad plates like church doors, hinged with prayer locks.', 'church-door nave plate'),
      aura: piece('resonant-halo', 'Resonant Halo', 'A low tone you feel in the ribs more than hear.', 'low resonant halo'),
      attackEffect: piece('peal-trail', 'Peal Trail', 'Each swing leaves a ringing silhouette of the hammer.', 'ringing peal trail'),
    },
  },
  {
    id: 'wyrmglass',
    name: 'Wyrmglass',
    lore: 'Scale and glass fused from a dragon that shattered mid-flight.',
    look: 'Viridian dragon-glass scale, horned helm, toxic shimmer on the trail.',
    palette: { primary: '#2a8048', secondary: '#90e0a8', metal: '#184828', glow: '#40c868', cloth: '#0c2010' },
    accent: 0x40c868,
    vaultRarity: 'primordial',
    bonuses: bonuses(['tapDamage', 0.28], ['attackSpeed', 0.1], ['critChance', 0.04]),
    pieces: {
      weapon: piece('scale-fang', 'Scale Fang', 'A curved fang of green glass that never loses its edge.', 'green-glass scale fang', 'daggers'),
      helmet: piece('wyrm-horns', 'Wyrm Horns', 'A helm crowned with two glass horns that drip faint light.', 'glass-horned wyrm helm'),
      armor: piece('scale-glass-mail', 'Scale-Glass Mail', 'Overlapping wyrm scales sealed under clear green glaze.', 'glazed wyrm scale mail'),
      aura: piece('venom-mist', 'Venom Mist', 'A soft green haze that smells of ozone and old coin.', 'green venom mist'),
      attackEffect: piece('glassfang-trail', 'Glassfang Trail', 'A jagged green slash that looks sharp enough to cut light.', 'jagged glassfang trail'),
    },
  },
  {
    id: 'ashenwake',
    name: 'Ashenwake',
    lore: 'Walked out of a burned city with armour made of what the fire left behind.',
    look: 'Charcoal plate, ash veil, pale cinders that follow the swing.',
    palette: { primary: '#3a3838', secondary: '#c0b8b0', metal: '#5a5048', glow: '#d8c8a8', cloth: '#1a1814' },
    accent: 0xd8c8a8,
    vaultRarity: 'primordial',
    bonuses: bonuses(['allDamage', 0.2], ['goldGain', 0.12], ['manaRegen', 0.1]),
    pieces: {
      weapon: piece('cinder-edge', 'Cinder Edge', 'A blackened blade that sheds pale ash when drawn.', 'ash-shedding cinder edge', 'axe'),
      helmet: piece('ash-veil', 'Ash Veil', 'A helm wrapped in cloth that never stops smoking gently.', 'smoking ash veil'),
      armor: piece('char-plate', 'Char Plate', 'Scorched plates that flake like bark when struck hard.', 'flaking char plate'),
      aura: piece('emberdust-halo', 'Emberdust Halo', 'Fine grey ash orbits, punctured by tiny orange sparks.', 'emberdust ash halo'),
      attackEffect: piece('ash-slash', 'Ash Slash', 'A pale grey arc that collapses into falling ash.', 'collapsing ash slash'),
    },
  },
  {
    id: 'saltforge',
    name: 'Saltforge Admiralty',
    lore: 'Commissioned by a navy that sailed on salt flats where no water remained.',
    look: 'Salt-whitened iron, admiral bicorne, brine spray on every cut.',
    palette: { primary: '#c8d0d0', secondary: '#f0f8f8', metal: '#687878', glow: '#d0e8e8', cloth: '#203038' },
    accent: 0xd0e8e8,
    vaultRarity: 'ascendant',
    bonuses: bonuses(['companionDamage', 0.3], ['critDamage', 0.5], ['goldGain', 0.18]),
    pieces: {
      weapon: piece('brine-cutlass', 'Brine Cutlass', 'A cutlass crusted with white salt that never washes off.', 'salt-crusted brine cutlass', 'axe'),
      helmet: piece('admiral-bicorne', 'Admiral Bicorne', 'A formal bicorne stiffened with brine and wire.', 'brine-stiff admiral bicorne'),
      armor: piece('salt-coat', 'Salt Coat', 'Naval coat-armour bleached pale by years of dry spray.', 'bleached salt coat'),
      aura: piece('spray-nimbus', 'Spray Nimbus', 'A fine mist of salt water that never quite falls.', 'fine spray nimbus'),
      attackEffect: piece('brine-wake', 'Brine Wake', 'A white spray arc that tastes of the sea.', 'white brine wake'),
    },
  },
  {
    id: 'nightbloom',
    name: 'Nightbloom Warden',
    lore: 'Grown in a garden that only opens after the last lantern dies.',
    look: 'Deep indigo petals, night-bloom helm, soft violet pollen on the trail.',
    palette: { primary: '#3a2860', secondary: '#c8a0e8', metal: '#504070', glow: '#a070d8', cloth: '#140820' },
    accent: 0xa070d8,
    vaultRarity: 'eternal',
    bonuses: bonuses(['abilityPower', 0.28], ['abilityDuration', 0.15], ['maxMana', 0.18]),
    pieces: {
      weapon: piece('petal-rapier', 'Petal Rapier', 'A thin rapier whose guard is a closed night blossom.', 'night-blossom petal rapier', 'daggers'),
      helmet: piece('bloom-helm', 'Bloom Helm', 'Petals fold into a helm that opens when mana is high.', 'opening bloom helm'),
      armor: piece('night-petal-mail', 'Night-Petal Mail', 'Layered indigo petals that rustle without wind.', 'rustling night-petal mail'),
      aura: piece('pollen-halo', 'Pollen Halo', 'Soft violet pollen drifts and never settles.', 'drifting pollen halo'),
      attackEffect: piece('nightbloom-arc', 'Nightbloom Arc', 'A violet petal-arc that smells faintly of rain.', 'violet nightbloom arc'),
    },
  },
  {
    id: 'meteorwake',
    name: 'Meteorwake',
    lore: 'Hammered from a stone that fell screaming and went quiet only when shaped.',
    look: 'Pitted meteorite iron, crater helm, star-sparks that die mid-air.',
    palette: { primary: '#5a5858', secondary: '#e8d8c0', metal: '#3a3838', glow: '#f0c878', cloth: '#181410' },
    accent: 0xf0c878,
    vaultRarity: 'absolute',
    bonuses: bonuses(['tapDamage', 0.45], ['allDamage', 0.14], ['critChance', 0.035]),
    pieces: {
      weapon: piece('fall-hammer', 'Fall Hammer', 'A short hammer dense enough to bend the floorboards.', 'dense fall hammer', 'axe'),
      helmet: piece('crater-helm', 'Crater Helm', 'A helm dimpled like impact glass, warm at the brow.', 'impact crater helm'),
      armor: piece('meteor-plate', 'Meteor Plate', 'Pitted iron plates flecked with quiet star-metal.', 'pitted meteor plate'),
      aura: piece('starfall-halo', 'Starfall Halo', 'Tiny falling sparks that vanish before they touch ground.', 'vanishing starfall halo'),
      attackEffect: piece('meteor-slash', 'Meteor Slash', 'A bright streak that ends in a silent flash.', 'silent meteor slash'),
    },
  },
  {
    id: 'solargrave',
    name: 'Solargrave',
    lore: 'Buried with a sun that chose to die. The armour remembers the last noon.',
    look: 'White-ash solar plate, sepulchre helm, and pale fire that refuses to warm.',
    palette: { primary: '#f0e8d8', secondary: '#fff8f0', metal: '#a09070', glow: '#ffe8a0', cloth: '#302820' },
    accent: 0xffe8a0,
    vaultRarity: 'absolute',
    bonuses: bonuses(['allDamage', 0.28], ['tapDamage', 0.55], ['critDamage', 0.9]),
    pieces: {
      weapon: piece('grave-sunblade', 'Grave Sunblade', 'A pale blade that casts a shadow toward the light.', 'pale grave sunblade', 'axe'),
      helmet: piece('sepulchre-helm', 'Sepulchre Helm', 'A helm of white ash with a sunburst sealed behind glass.', 'ash sepulchre helm'),
      armor: piece('solargrave-plate', 'Solargrave Plate', 'Bleached plates etched with a funeral sun.', 'funeral solargrave plate'),
      aura: piece('last-noon', 'Last Noon', 'A cold corona that brightens when the wearer stands still.', 'cold last-noon corona'),
      attackEffect: piece('ashen-solar-arc', 'Ashen Solar Arc', 'A white-gold crescent that leaves ash in the air.', 'ashen solar crescent'),
    },
  },
  {
    id: 'deepmere',
    name: 'Deepmere Crown',
    lore: 'Taken from a throne at the bottom of a lake that has no surface.',
    look: 'Abyssal crown-glass, pressure-dark mail, and a wake of silent deep water.',
    palette: { primary: '#1a3858', secondary: '#70b8e0', metal: '#2a4860', glow: '#40a0d0', cloth: '#081828' },
    accent: 0x40a0d0,
    vaultRarity: 'absolute',
    bonuses: bonuses(['companionDamage', 0.5], ['manaRegen', 0.22], ['maxMana', 0.25]),
    pieces: {
      weapon: piece('mere-trident', 'Mere Trident', 'Three tines of deep-glass that never drip, yet are always wet.', 'deep-glass mere trident', 'spear'),
      helmet: piece('pressure-crown', 'Pressure Crown', 'A circlet that feels heavier the longer it is worn.', 'heavy pressure crown'),
      armor: piece('abyss-lamellar', 'Abyss Lamellar', 'Dark scales that drink light like deep water.', 'light-drinking abyss lamellar'),
      aura: piece('silent-depth', 'Silent Depth', 'A sphere of pressure around the wearer; sound arrives late.', 'late-sound silent depth'),
      attackEffect: piece('deepwake-arc', 'Deepwake Arc', 'A dark blue slash that leaves a trail of still water.', 'still-water deepwake arc'),
    },
  },
  {
    id: 'crownglass',
    name: 'Crownglass Regalia',
    lore: 'Royal glass that only shatters for kings who refuse to kneel.',
    look: 'Amber crown-glass facets, royal mitre, and regal sparks on every swing.',
    palette: { primary: '#e0a040', secondary: '#fff0c8', metal: '#8a6020', glow: '#ffd060', cloth: '#402810' },
    accent: 0xffd060,
    vaultRarity: 'absolute',
    bonuses: bonuses(['goldGain', 0.4], ['abilityPower', 0.35], ['allDamage', 0.2]),
    pieces: {
      weapon: piece('regalia-sceptre', 'Regalia Sceptre', 'A sceptre-blade of amber glass capped with a sealed crown.', 'amber regalia sceptre', 'staff'),
      helmet: piece('glass-mitre', 'Glass Mitre', 'A tall mitre of crownglass that refracts every nearby flame.', 'refracting glass mitre'),
      armor: piece('regalia-cuirass', 'Regalia Cuirass', 'Faceted amber plates that ring like goblets when struck.', 'ringing regalia cuirass'),
      aura: piece('royal-corona', 'Royal Corona', 'A thin amber ring that never quite sits level.', 'tilted royal corona'),
      attackEffect: piece('crownglass-arc', 'Crownglass Arc', 'An amber slash that briefly shows a crown in the air.', 'crowned amber arc'),
    },
  },
  {
    id: 'riftborn',
    name: 'Riftborn',
    lore: 'Worn by something that stepped out of a crack in the realm and refused to step back.',
    look: 'Fractured teal-black plate, rift helm, and tears in the air after every cut.',
    palette: { primary: '#102030', secondary: '#60e0d0', metal: '#203848', glow: '#40d8c8', cloth: '#061018' },
    accent: 0x40d8c8,
    vaultRarity: 'absolute',
    bonuses: bonuses(['attackSpeed', 0.18], ['critChance', 0.07], ['abilityDuration', 0.2]),
    pieces: {
      weapon: piece('rift-edge', 'Rift Edge', 'A blade that looks unfinished because the missing half is elsewhere.', 'half-elsewhere rift edge', 'daggers'),
      helmet: piece('fracture-helm', 'Fracture Helm', 'A helm cracked along a glowing seam that never widens.', 'seam-lit fracture helm'),
      armor: piece('rift-plate', 'Rift Plate', 'Plates that do not quite line up, as if measured in two worlds.', 'misaligned rift plate'),
      aura: piece('tear-nimbus', 'Tear Nimbus', 'Hairline rifts orbit the wearer and stitch themselves shut.', 'self-stitching tear nimbus'),
      attackEffect: piece('rift-slash', 'Rift Slash', 'A teal cut that leaves a brief hole in the backdrop.', 'backdrop-tearing rift slash'),
    },
  },
];

export function buildVaultItemBases(): ItemBase[] {
  const out: ItemBase[] = [];
  for (const set of VAULT_SET_SPECS) {
    for (const slot of VAULT_SLOTS) {
      const p = set.pieces[slot];
      out.push({ id: p.id, name: p.name, slot, setId: set.id, lore: p.lore, lootbox: true });
    }
  }
  return out;
}

export function buildVaultSets(): SetDef[] {
  return VAULT_SET_SPECS.map((set) => ({
    id: set.id,
    name: set.name,
    lore: set.lore,
    look: set.look,
    vault: true,
    vaultRarity: set.vaultRarity,
    slots: [...VAULT_SLOTS],
    /** Vault sets are cosmetic-only — no combat bonuses (anti pay-to-win). */
    bonuses: [],
  }));
}

/** True when a base id belongs to a Relic Vault cosmetic set. */
export function isVaultCosmeticId(baseId: string): boolean {
  return VAULT_SET_SPECS.some((set) => VAULT_SLOTS.some((slot) => set.pieces[slot].id === baseId));
}

export function vaultPieceSlot(baseId: string): Slot | null {
  for (const set of VAULT_SET_SPECS) {
    for (const slot of VAULT_SLOTS) {
      if (set.pieces[slot].id === baseId) return slot;
    }
  }
  return null;
}

export function vaultLooksForSlot(slot: Slot): string[] {
  return VAULT_SET_SPECS.map((set) => set.pieces[slot].id);
}

/** Pull odds across Vault rarities (Ascendant most common, Absolute rarest). */
export const VAULT_RARITY_PULL_WEIGHTS: Record<VaultRarityId, number> = {
  ascendant: 48,
  primordial: 28,
  eternal: 17,
  absolute: 7,
};

export function vaultSetsForRarity(rarity: VaultRarityId): VaultSetSpec[] {
  return VAULT_SET_SPECS.filter((s) => s.vaultRarity === rarity);
}

/** Rolls a Vault rarity with the pull odds. */
export function rollVaultRarity(rng: Rng): VaultRarityId {
  const total = VAULT_RARITY_ORDER.reduce((sum, id) => sum + VAULT_RARITY_PULL_WEIGHTS[id], 0);
  let roll = rng() * total;
  for (const id of VAULT_RARITY_ORDER) {
    roll -= VAULT_RARITY_PULL_WEIGHTS[id];
    if (roll < 0) return id;
  }
  return 'ascendant';
}

/** Picks one random vault piece base id and its Vault rarity (above Divine). */
export function rollVaultPiece(rng: Rng): { baseId: string; setId: string; vaultRarity: VaultRarityId } {
  const total = VAULT_RARITY_ORDER.reduce((sum, id) => sum + VAULT_RARITY_PULL_WEIGHTS[id], 0);
  let roll = rng() * total;
  let rarity: VaultRarityId = 'ascendant';
  for (const id of VAULT_RARITY_ORDER) {
    roll -= VAULT_RARITY_PULL_WEIGHTS[id];
    if (roll < 0) {
      rarity = id;
      break;
    }
  }
  const sets = vaultSetsForRarity(rarity);
  const set = sets[Math.floor(rng() * sets.length) % sets.length];
  const slot = VAULT_SLOTS[Math.floor(rng() * VAULT_SLOTS.length) % VAULT_SLOTS.length];
  const piece = set.pieces[slot];
  return { baseId: piece.id, setId: set.id, vaultRarity: rarity };
}

export function buildVaultPalettes(): Record<string, SetPalette> {
  return Object.fromEntries(VAULT_SET_SPECS.map((s) => [s.id, s.palette]));
}

export function buildVaultLooks(): Record<string, GearLook> {
  const out: Record<string, GearLook> = {};
  for (const set of VAULT_SET_SPECS) {
    for (const slot of VAULT_SLOTS) {
      const p = set.pieces[slot];
      out[p.id] = {
        id: p.id,
        slot,
        style: p.style,
        accent: set.accent,
        ...set.palette,
        glow: set.palette.glow,
        cloth: slot === 'armor' ? set.palette.cloth : undefined,
        motif: p.motif,
      };
    }
  }
  return out;
}

/** Every vault piece eligible for a Relic Vault spin. */
export function vaultLootPool(): ItemBase[] {
  return buildVaultItemBases();
}

/** Vault Sigil cost of a Relic Vault pack. Each spin wins a Vault prize (a Guardian or a set piece). Sigils cannot be earned yet. */
export const VAULT_PACKS = [
  { spins: 1 as const, cost: 45, label: '1 Spin', blurb: 'One Vault prize.' },
  { spins: 3 as const, cost: 120, label: '3 Spins', blurb: 'Three pulls. Small bulk discount.' },
  { spins: 5 as const, cost: 180, label: '5 Spins', blurb: 'Five pulls. Best rate.' },
] as const;

export type VaultSpinCount = (typeof VAULT_PACKS)[number]['spins'];

export function getVaultPack(spins: number) {
  return VAULT_PACKS.find((p) => p.spins === spins);
}
