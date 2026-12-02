> Note (0.9.0): Ancient Relics and Ancient Shards were removed from the build; the Rebirth skill tree replaces them. See CHANGELOG.md.

# TAP GUARDIANS — Full Game Development Brief

## 1. Project Overview

Build a fully functional, visually polished, animated 2D fantasy idle RPG called **Tap Guardians**, heavily inspired by the gameplay mechanics, progression, responsiveness and overall player experience of Tap Titans and Tap Titans 2.

The game must have its own original characters, monsters, environments, equipment, abilities, lore and visual identity.

**Game Name:** Tap Guardians  
**Universe:** The Shattered Realm  
**Genre:** Incremental Idle Action RPG  
**Platforms:** Mobile and desktop web initially; future native iOS and Android via Capacitor and cloud builds  
**Orientation:** Portrait-first, optimized for mobile devices  
**Art Style:** Stylized 2D dark fantasy with vibrant magical effects, exaggerated character proportions and detailed environments.

This must feel like a professionally developed mobile game, not a traditional website, dashboard, basic clicker or collection of static images.

## 2. World and Lore

Long ago, an ancient magical catastrophe shattered the world into countless fractured realms. A mysterious corruption spread throughout these realms, transforming creatures into powerful monsters and ancient protectors into corrupted gods.

The player takes the role of a Guardian, one of the last warriors capable of restoring balance to the shattered world.

As players progress, they recruit companions, discover ancient relics, collect magical equipment, tame Familiars and unlock extraordinary powers.

The ultimate goal is to become powerful enough to challenge the corrupted gods and reclaim the Shattered Realm.

## 3. Core Gameplay

The player should immediately enter an animated battlefield when opening the game.

The primary gameplay loop is:

1. Tap the battlefield to attack the current monster.
2. Deal damage and reduce its health.
3. Defeat the monster and collect gold.
4. Purchase upgrades and recruit companions.
5. Increase overall damage.
6. Defeat increasingly powerful monsters.
7. Challenge timed bosses.
8. Advance through stages and realms.
9. Rebirth to earn permanent progression resources.
10. Return significantly stronger and progress further.

Combat must continue while players browse upgrade menus, equipment, skills and other progression systems.

The player should never need to manually move their character around the battlefield.

## 4. Visual Design and Interface

Create an immersive full-screen fantasy game interface inspired by the presentation of Tap Titans 2.

Use a dark fantasy color palette featuring charcoal gray, deep purple, metallic gold, dark blue and glowing magical accents. Individual realms should have their own distinctive color palettes.

The battlefield should occupy the majority of the visible screen.

### Top Interface

Display:

- Current stage number.
- Highest stage reached.
- Monster name.
- Animated monster health bar.
- Remaining monsters before the boss.
- Boss countdown timer when applicable.
- Current gold balance.
- Realm Crystal balance.
- Settings and event buttons.

### Central Battlefield

Display:

- A detailed, layered fantasy environment.
- The player's animated Guardian.
- A large animated enemy.
- Recruited companions positioned on platforms surrounding the battlefield.
- The currently equipped Familiar.
- Floating damage numbers.
- Weapon trails and projectile effects.
- Gold drops and loot.
- Environmental animations and particles.

The monster should be substantially larger than the Guardian.

Companions should visibly appear on the battlefield when recruited rather than functioning exclusively as invisible damage bonuses.

### Lower Interface

Display:

- Tap damage.
- Companion damage per second.
- Current mana and maximum mana.
- Active ability buttons.
- Expandable upgrade panels.
- Bottom navigation.

### Bottom Navigation

Include accessible icon-based tabs for:

- Guardian
- Companions
- Equipment
- Familiars
- Guardian Paths
- Ancient Relics
- Guilds
- Shop

Use expandable or scrollable panels so players can manage their progression without completely covering the battlefield.

Avoid excessive whitespace, traditional website navigation, generic dashboard cards and oversized menus.

## 5. Combat and Animation System

Combat must feel fast, responsive and satisfying.

Every valid tap should immediately:

- Trigger a Guardian attack animation.
- Create a weapon slash or magical effect.
- Damage the monster.
- Display a floating damage number.
- Trigger a monster hit reaction.
- Update the health bar.
- Play an appropriate sound effect.

Include:

- Guardian idle animations.
- Multiple attack animations.
- Monster breathing and idle animations.
- Monster hit reactions.
- Monster death animations.
- Enemy entrance animations.
- Companion attack animations.
- Familiar movement and attacks.
- Critical hit effects.
- Screen shake for powerful attacks.
- Animated gold collection.
- Magical ability effects.
- Boss entrance animations.
- Smooth realm transitions.

Allow players to disable screen shake, reduce visual effects and adjust sound settings.

Target smooth 60 FPS performance where supported.

Do not simply display static character images that shake when tapped. Characters and monsters should feel alive through properly implemented animations.

## 6. Stage and Boss System

Players begin at Stage 1.

Each stage contains a configurable number of regular monsters followed by a boss.

Initially, require 10 regular monsters before a boss.

Regular monsters:

- Have no combat time limit.
- Reward gold.
- Increase in health as stages progress.

Bosses:

- Are larger and visually distinctive.
- Have substantially more health.
- Have a 30-second defeat timer.
- Reward increased gold and potential equipment.
- Must be defeated to advance.

If the player fails a boss encounter, return them to farming regular monsters until they are ready to retry.

Provide an automatic boss challenge setting.

Introduce progression bonuses that eventually allow players to skip monsters and stages.

All stage requirements and scaling values should be configurable.

## 7. Realms and Environments

Create multiple unique fantasy environments, each featuring exclusive monsters, bosses, atmospheric effects and visual themes.

### The Hollowwood

An enchanted forest corrupted by ancient magic, featuring dark trees, purple crystals, spirits and mysterious ruins.

Monsters:

- Corrupted Treant
- Hollow Wolf
- Thorn Beast
- Forest Wraith
- Moss Golem

Boss: The Hollow King

### The Crystal Expanse

A realm of floating islands, enormous magical crystals and shattered mountains.

Monsters:

- Crystal Golem
- Shardling
- Prism Serpent
- Geode Beast
- Crystal Elemental

Boss: The Shard Colossus

### The Frostveil

A frozen kingdom covered in snow, ice and abandoned castles.

Monsters:

- Frost Wraith
- Ice Golem
- Glacial Wolf
- Frozen Knight
- Snow Beast

Boss: The Frozen Sovereign

### The Ashen Wastes

A volcanic realm filled with molten rivers, burning ruins and blackened mountains.

Monsters:

- Magma Elemental
- Ash Demon
- Infernal Hound
- Lava Golem
- Flame Drake

Boss: The Infernal Monarch

### The Drowned Kingdom

An ancient submerged civilization containing forgotten temples and abyssal creatures.

Monsters:

- Abyssal Serpent
- Drowned Knight
- Coral Golem
- Deep Wraith
- Leviathan Spawn

Boss: The Abyssal Emperor

### The Endless Void

A fractured dimension filled with unstable reality, floating debris and cosmic corruption.

Monsters:

- Void Stalker
- Nightmare Beast
- Rift Demon
- Shadow Colossus
- Astral Horror

Boss: The Void God

Create an extensible realm system so additional environments can easily be introduced later.

## 8. Special Monster Encounters

Introduce rare monsters that provide unique rewards.

**Gilded Mimic:** Drops substantially increased gold.

**Crystal Mimic:** Drops Realm Crystals or equipment.

**Rift Walker:** Allows the player to skip multiple stages.

**Mana Wraith:** Restores mana.

**Time Phantom:** Temporarily increases attack speed.

**Relic Keeper:** Provides rare progression rewards.

Special encounters should have distinctive appearances and animations.

Their spawn rates must be configurable.

## 9. Guardian Progression

The main Guardian is the player's primary character.

Players spend gold to upgrade their Guardian's level and increase manual attack damage.

Guardian statistics should include:

- Level
- Tap damage
- Critical hit chance
- Critical damage
- All damage multiplier
- Gold multiplier
- Maximum mana
- Mana regeneration
- Equipment bonuses
- Familiar bonuses
- Permanent progression bonuses

Include purchase options for:

- Buy 1 level
- Buy 10 levels
- Buy 100 levels
- Buy maximum affordable levels

Equipment changes should visually update the Guardian's appearance.

## 10. Recruitable Companions

Allow players to recruit additional heroes using gold.

Companions automatically attack enemies and contribute damage per second.

Each companion should have:

- Unique name
- Original character artwork
- Attack animation
- Recruitment cost
- Upgrade cost
- Current level
- Damage per second
- Attack classification
- Unlockable passive abilities

Companion classifications:

- Melee
- Ranged
- Magic

Example companions:

- Kael the Bladeborn
- Lyra the Moonweaver
- Thorne the Iron Sentinel
- Seraphina the Flamecaller
- Vex the Shadow Archer
- Darius the Soul Knight
- Nyx the Void Witch
- Orion the Crystal Guardian
- Ragnar the Frostbreaker
- Malrik the Ancient

Companions should unlock additional passive bonuses at level milestones.

Recruited companions must appear on the battlefield and visibly perform automatic attacks.

Create a data-driven companion system supporting an expandable roster of dozens of characters.

## 11. Equipment and Loot

Implement a complete equipment inventory system.

Equipment categories:

- Weapons
- Helmets
- Armor
- Auras
- Attack Effects

Equipment rarities:

- Common — Gray
- Uncommon — Green
- Rare — Blue
- Epic — Purple
- Legendary — Gold
- Mythic — Red
- Divine — Animated cosmic gradient

Equipment should contain:

- Item name
- Original item artwork
- Rarity
- Item level
- Primary statistic
- Secondary bonuses
- Equipment slot
- Set membership
- Lore description

Players should be able to:

- Equip items
- Unequip items
- Compare statistics
- Sell equipment
- Lock valuable equipment
- Sort inventory
- Filter inventory
- Craft equipment
- Collect equipment sets

Completing an equipment set should provide a permanent account bonus.

Equipment must drop from bosses, special monsters and selected progression milestones.

Rare equipment should feature exciting visual and audio effects when discovered.

## 12. Familiars

Familiars are collectible magical creatures that assist the Guardian.

They should appear beside the Guardian, move around the battlefield and perform attacks.

Example Familiars:

- Emberfang — Critical damage
- Frostling — Tap damage
- Void Wisp — Mana regeneration
- Soul Dragon — All damage
- Gilded Mimic — Gold generation
- Crystal Fox — Companion damage
- Shadow Raven — Attack speed
- Arcane Serpent — Spell damage
- Thunder Cub — Critical chance
- Celestial Owl — Relic bonuses

Familiars can be obtained through eggs, rewards and special encounters.

Duplicate Familiars increase their level.

Each Familiar provides an active bonus when equipped and a passive bonus that can contribute to permanent progression.

Players should be able to view, select, upgrade and compare their Familiars.

## 13. Active Abilities and Mana

Implement a mana-based ability system.

Mana regenerates automatically over time.

Abilities unlock as the Guardian levels up.

### Guardian's Judgment

Summons a powerful magical blade that strikes the current enemy.

### Phantom Legion

Summons shadow warriors that automatically attack for a limited duration.

### Infernal Blade

Temporarily increases manual attack damage.

### Guardian's Rally

Temporarily increases companion damage and attack speed.

### Fortune's Blessing

Temporarily increases gold generation.

### Shadow Precision

Temporarily increases critical hit chance and critical damage.

### Familiar Awakening

Temporarily strengthens Familiar attacks.

### Arcane Storm

Summons a powerful storm of magical projectiles.

Each ability should have:

- Unique animated icon
- Mana cost
- Duration
- Cooldown where applicable
- Upgrade levels
- Damage or bonus multiplier
- Unique visual effects
- Clear active-state indicator

Display active ability durations directly on their buttons.

## 14. Guardian Paths — Skill Tree

Create an interactive branching skill tree containing six unique specializations.

Players earn skill points through progression milestones and other rewards.

### The Vanguard

Focuses on manual attacks, critical damage and powerful weapons.

### The Soulbinder

Focuses on automatic combat, summoned spirits and idle damage.

### The Arcanist

Focuses on spells, magical damage and mana regeneration.

### The Beastwarden

Focuses on Familiars and magical creature attacks.

### The Nightblade

Focuses on rapid attacks, critical strikes and summoned blades.

### The Artificer

Focuses on magical technology, automated weapons and resource-powered damage.

Each path should feature:

- Connected skill nodes.
- Multiple skill levels.
- Prerequisite skills.
- Locked advanced abilities.
- Skill point requirements.
- Detailed skill descriptions.
- Stat previews.
- Visual indicators for unlocked and available skills.

Allow players to combine multiple paths and reset their skill points.

Different builds should support both active and idle playstyles.

## 15. Rebirth System

Rebirth is the game's primary permanent progression mechanic.

Rebirth unlocks at Stage 100 (configurable). Realms last 100 stages each. A Rebirth grants skill points for the permanent Rebirth skill tree: 5, plus more for every stage past the unlock. The tree is locked until the first Rebirth, has no respec and uses expensive multi-level upgrades. The Arcade tab adds energy-gated mini-games, and Settings offers a confirmed full account reset.

When a player performs Rebirth, reset:

- Current stage
- Current gold
- Guardian levels
- Companion recruitment and levels
- Temporary ability progression

Retain:

- Equipment
- Familiars
- Ancient Relics
- Ancient Shards
- Realm Crystals
- Skill points
- Guardian Paths
- Achievements
- Permanent bonuses
- Highest stage records

Reward players with Ancient Shards based on their progression.

Ancient Shards allow players to purchase and upgrade permanent Ancient Relics.

Rebirth should make subsequent progression noticeably faster.

Eventually allow players to begin Rebirth runs at higher stages through permanent upgrades.

Display a detailed confirmation screen explaining exactly what will reset, what will remain and what rewards will be earned.

## 16. Ancient Relics

Ancient Relics are permanent collectible magical objects discovered throughout the Shattered Realm.

Example Ancient Relics:

- Heart of the Shattered King
- Crown of Eternal Frost
- Blade of Forgotten Souls
- Eye of the Void
- Ember of Creation
- Tome of Ancient Wisdom
- Crystal of Eternity
- Hourglass of Lost Ages
- Chalice of Fortune
- Orb of the First Guardian

Relics can provide bonuses to:

- All damage
- Tap damage
- Companion damage
- Familiar damage
- Critical damage
- Gold earnings
- Mana regeneration
- Ability duration
- Ancient Shard earnings
- Boss difficulty
- Stage skipping
- Offline progression

Players spend Ancient Shards to discover and upgrade Relics.

Every Relic must have original artwork, upgrade levels, descriptions and visible statistical bonuses.

## 17. Game Economy

Implement the following primary resources:

**Gold:** Used for Guardian upgrades, companion recruitment and run-based progression.

**Realm Crystals:** Scarce premium currency — tiny payouts from quests, achievements, rare specials, Tower milestones/finales and near-perfect arcade runs. Spent in the Realm Exchange (keys, arcade energy, mana, loot, stage skips), Relic Vault spins, and optionally on cosmetic Looks. Crystals persist through Rebirth.

**Ancient Shards:** Permanent resource earned through Rebirth.

**Skill Points:** Used to upgrade Guardian Paths.

**Crafting Fragments:** Used for equipment crafting.

Additional currencies may be introduced through future expansions, but the initial experience should remain approachable.

Implement exponentially scaling:

- Monster health
- Gold rewards
- Guardian damage
- Companion damage
- Upgrade prices
- Rebirth rewards
- Permanent bonuses

Use a reliable large-number system capable of handling extremely large incremental game values without numerical overflow.

Support abbreviated number formats such as:

- K
- M
- B
- T
- aa
- ab
- ac

Provide an optional scientific notation setting.

All balancing formulas should be centralized and configurable rather than hardcoded throughout the application.

## 18. Offline Progression

Allow companions to continue generating progression while the player is away.

When a player returns, display an animated welcome-back screen containing:

- Time spent offline
- Monsters defeated
- Gold earned
- Stages advanced
- Rewards discovered

Offline rewards must be calculated from elapsed time and the player's legitimate progression statistics.

Initially cap offline earnings at eight hours, with permanent upgrades allowing an increased limit.

Do not allow offline progression to automatically bypass major progression walls without appropriate upgrades.

## 19. Accounts and Save System

Create a reliable player account and persistent save system.

Save:

- Guardian level
- Current stage
- Highest stage
- Monster progression
- Currencies
- Companion levels
- Equipment inventory
- Equipped items
- Familiars
- Guardian Paths
- Ancient Relics
- Achievements
- Rebirth history
- Player settings
- Offline timestamps

Automatically save progress regularly and after important transactions.

For the initial playable core, use versioned local saves with recovery and a storage adapter. In the later online release, use persistent database-backed accounts rather than relying solely on browser storage.

Allow players to start playing as a guest and link their progress to an account if supported.

Ensure players cannot lose progress simply by refreshing the page.

Protect currencies, purchases, rewards and competitive statistics through appropriate server-side validation.

## 20. Quests and Achievements

Implement daily quests, weekly quests and permanent achievements.

Examples:

- Defeat 100 monsters.
- Perform 1,000 attacks.
- Reach Stage 100.
- Recruit five companions.
- Discover a Legendary item.
- Perform your first Rebirth.
- Unlock ten Ancient Relics.
- Defeat 50 bosses.
- Collect ten Familiars.

Display quest progress, completion animations and claimable rewards.

Achievements should provide meaningful rewards without forcing players into excessive daily commitments.

## 21. Guilds and Multiplayer

Design the architecture to eventually support multiplayer guilds.

Guild features should include:

- Guild creation
- Guild names and emblems
- Member lists
- Guild ranks
- Guild chat
- Guild leaderboards
- Guild quests
- Cooperative progression
- Guild technology upgrades

### Realm Raids

Guild members cooperatively battle enormous corrupted gods.

Raid bosses feature multiple individually targetable body parts, separate health values and protective armor.

Players participate in timed raid attacks using collectible Divine Runes.

Rune categories:

- Direct damage
- Damage over time
- Support effects

These systems should be introduced after the core single-player gameplay is stable.

## 22. Competitive Modes

Prepare the game for future competitive activities.

**Realm Trials:** Players compete to reach the highest stage within a limited period.

**Void Trials:** Separate temporary progression runs featuring unique modifiers and accelerated progression.

**Global Events:** Players collectively contribute toward community objectives.

**Seasonal Events:** Introduce limited-time monsters, equipment, Familiars and cosmetic rewards.

All competitive systems must use validated progression data.

## 23. Shop and Monetization

Create an integrated fantasy-themed shop.

Potential offerings:

- Guardian cosmetics
- Weapon skins
- Armor appearances
- Familiar appearances
- Attack effects
- Realm Crystals
- Optional reward bundles

Prioritize cosmetic monetization and fair progression.

Avoid forced advertisements, intrusive pop-ups and aggressive pay-to-win mechanics.

Do not enable real-money purchases until a proper payment and platform compliance system has been implemented.

**Relic Vault (lootbox UI live; paid IAP later):** Twenty five-piece exclusive sets live in `vaultCatalog.ts`, five each at Ascendant, Primordial, Eternal and Absolute — four rarities above Divine that never drop from free play. The Vault UI lets players buy 1/3/5 spins for Realm Crystals. Real-money Relic Chest checkout stays disabled until payments and compliance are ready; crystal pricing is the temporary stand-in.

## 24. Sound and Music

Create an immersive audio experience with:

- Atmospheric fantasy background music.
- Individual realm soundtracks.
- Weapon impact sounds.
- Critical hit sounds.
- Magical ability sounds.
- Monster death sounds.
- Gold collection sounds.
- Equipment discovery sounds.
- Upgrade confirmation sounds.
- Boss encounter music.

Include separate music and sound effect volume controls.

Frequently repeated sounds should use subtle pitch variations to prevent repetitive audio fatigue.

Only use original or appropriately licensed audio assets.

## 25. Technical Requirements

Build Tap Guardians using an organized, modular architecture suitable for long-term expansion.

Requirements:

- Responsive portrait-first game interface.
- Desktop and mobile browser compatibility.
- Touch and mouse input support.
- Smooth animation and combat rendering.
- Frame-rate-independent combat calculations.
- Automatic saving.
- Versioned local progression in Phase 1; persistent database-backed player progression before online release.
- Secure account data.
- Large-number handling.
- Configurable progression formulas.
- Reusable game components.
- Data-driven monsters, companions, equipment and realms.
- Efficient asset loading.
- Object pooling for damage numbers and particles where appropriate.
- Optimized performance for mobile devices.
- Accurate offline progression calculations.
- Error handling and save recovery.
- Installable Progressive Web App support where feasible.

Separate high-frequency combat rendering from ordinary interface updates.

Do not write to the database on every individual tap. Use appropriate local simulation, periodic save checkpoints and validated server-side transactions.

Use a dedicated game rendering layer where possible, rather than attempting to animate an entire battlefield using ordinary website components.

## 26. Development Phases

Do not attempt to implement every advanced system simultaneously.

Build the game in the following order.

### Phase 1 — Playable Core

- Full-screen battlefield
- Guardian character
- Animated monsters
- Manual tapping
- Damage calculations
- Health bars
- Damage numbers
- Gold rewards
- Guardian upgrades
- Stage progression
- Boss encounters
- Basic saving

### Phase 2 — Visual Polish

- Original fantasy artwork
- Character animations
- Monster animations
- Weapon effects
- Environmental animations
- Particles
- Sound effects
- Smooth interface transitions

### Phase 3 — Progression

- Companion recruitment
- Automatic attacks
- Equipment inventory
- Equipment drops
- Active abilities
- Mana
- Additional realms

### Phase 4 — Permanent Progression

- Rebirth
- Ancient Shards
- Ancient Relics
- Guardian Paths
- Familiars
- Offline progression

### Phase 5 — Expanded Content

- Achievements
- Quests
- Special monsters
- Additional equipment sets
- More companions
- Additional realms
- Collection systems

### Phase 6 — Multiplayer and Endgame

- Guilds
- Realm Raids
- Realm Trials
- Void Trials
- Seasonal events
- Advanced progression

Each phase must be functional and tested before adding the next.

## 27. Asset Requirements

Create or integrate original, visually consistent game assets.

These include:

- Guardian character sprites
- Companion sprites
- Monster sprites
- Boss sprites
- Familiar sprites
- Animated attack effects
- Equipment icons
- Ability icons
- Relic icons
- Currency icons
- Fantasy interface elements
- Layered realm backgrounds
- Particle textures
- Sound effects
- Music

Do not use emojis as permanent replacements for monsters, characters, equipment or ability artwork.

Do not copy proprietary Tap Titans assets, characters, logos, music or exact interface designs.

If temporary assets are required during development, clearly identify them as placeholders and make them easy to replace.

## 28. Final Design Expectations

Tap Guardians must capture the satisfying progression and combat experience of Tap Titans and Tap Titans 2 while maintaining its own original identity.

The player should begin as a lone Guardian with a basic weapon and gradually become an incredibly powerful warrior surrounded by companions, magical creatures and devastating abilities.

The battlefield should evolve visually as the player progresses.

The game should provide:

- Immediate and satisfying combat feedback.
- Continuous character growth.
- Meaningful equipment discoveries.
- Multiple viable character builds.
- Active and idle playstyles.
- Rewarding permanent progression.
- Beautiful fantasy environments.
- Long-term replayability.
- Smooth, polished gameplay.

Above all, prioritize the quality of the actual gameplay experience over the quantity of features.

Do not create a generic website that resembles a game.

Create a game that looks, feels and functions like a professionally developed fantasy idle action RPG.

## 29. Technology Stack and Development Environment

### Required Stack

- Phaser 3: dedicated 2D battlefield rendering, sprites, animation, input, particles and combat presentation; WebGL with Canvas fallback.
- TypeScript: strongly typed gameplay and system logic.
- Vite: development server and production builds.
- HTML/CSS: accessible supporting interface elements where appropriate, not the primary battlefield renderer.
- break_eternity.js: large-number calculations, formatting and serialization throughout the economy.
- Supabase: future authentication, database-backed saves and multiplayer services. Do not require credentials during Phase 1.
- Capacitor: future native iOS and Android packaging, with cloud-based builds and signing when needed.
- GitHub: source control, pull requests and automated build verification.
- Vitest: deterministic unit and gameplay-system tests.
- Playwright: browser integration and mobile viewport tests.

All development must run in Cursor Cloud or a browser-accessible cloud environment. Do not require the user to install Node.js, Unity, an IDE or any other local software. Use compatible stable package versions and commit the dependency lockfile.

### Architecture and Development Rules

- Inspect the existing repository before making changes. Preserve existing working code and avoid destructive changes.
- Save this complete brief as GAME_DESIGN.md, and create AGENTS.md, ARCHITECTURE.md, ROADMAP.md, CHANGELOG.md and README.md. AGENTS.md must direct future agents to read the design and architecture before changing the game.
- Organize code into scenes, rendering, combat, progression, economy, content definitions, UI, input, audio, persistence, utilities and tests. Separate simulation state from rendering and UI; centralize balance formulas and content definitions.
- Use a logical portrait reference resolution of 720 x 1280, responsive scaling, safe-area support, touch and mouse input, and prevention of accidental scrolling or selection during gameplay. Support desktop testing without distorting the portrait battlefield.
- Use frame-rate-independent combat, bounded simulation updates, object pooling where useful, and explicit lifecycle handling for backgrounding and resuming.
- Serialize large numbers safely; do not convert them to native numbers for economy calculations. Test extreme values, purchase affordability and save round trips.
- Use versioned local saves initially, with validation, backup recovery, migration support and a storage adapter for future Supabase integration. Save periodically and after important transactions, not on every tap. Do not claim local saves are cloud saves or tamper-proof.
- Before online competitive features launch, implement authenticated server-side validation, database access policies, transactional rewards and anti-abuse controls. Never expose secrets or service-role keys in client code. Do not enable real-money purchases during initial development.
- Keep original assets consistent and replaceable. Clearly label temporary art, animation and audio; record asset provenance and licensing. Do not claim placeholder art is final production artwork.
- Preserve established terminology and functioning features. Document deliberate changes and do not silently alter the master brief.

### Browser Testing and Deployment

- Provide documented npm commands for development, type checking, unit tests, browser tests and production build.
- Configure GitHub Actions to install locked dependencies, validate types, run tests and verify the production build.
- Configure a browser preview through GitHub Pages or an equivalent host. Account for repository-relative asset paths. If the private repository or hosting permissions prevent deployment, explain the blocker and provide an alternative browser-based testing path. Do not make the repository public without approval.
- Test portrait and desktop viewports, tap responsiveness, stage and boss transitions, upgrade affordability, and persistence after reload. Test actual iPhone performance when a device is available; do not equate browser emulation with device verification.
- Before completing each phase, run type checks, automated tests and the production build, resolve discovered errors, update documentation, commit changes to a working branch and create a pull request where permitted. Report actual test outcomes, preview availability, limitations and any actions the user must perform.
- Do not advance to another phase until the user has tested and approved the current phase.

### Phase 1 Acceptance Criteria

- A playable portrait battlefield loads with an original or clearly labeled temporary Guardian, enemy and environment.
- Each valid tap immediately damages the current enemy, with visible attack and hit feedback. Prevent duplicate death rewards or input hitting enemies that are already defeated.
- Defeating regular monsters grants gold exactly once and advances the monster counter. Initially ten regular monsters precede a boss.
- Boss encounters use the configurable 30-second timer; victory advances the stage and failure returns the player to regular-monster farming, with retry and automatic challenge behavior.
- Guardian upgrades deduct the correct gold and increase damage; implement buy-one, buy-ten, buy-100 and maximum-affordable purchases, with appropriate affordability checks.
- Stage, highest stage, gold, health and relevant combat indicators reflect actual simulation state.
- Versioned local saves restore progression and settings after refresh; invalid saves recover safely. Database-backed accounts and offline rewards are not required in Phase 1.
- Settings for available effects function. Future feature panels may be clearly labeled locked or omitted; do not present nonfunctional controls as finished features.
- Include automated coverage of damage, rewards, boss success/failure, upgrade calculations, large-number formatting and save restoration; report any tests that cannot run.

## Initial Implementation Instruction

Begin by building Phase 1 and establishing the visual foundation for Phase 2.

Implement a genuinely playable battlefield with functional combat, animated characters, enemy spawning, gold rewards, Guardian upgrades, stage progression, boss encounters and versioned local persistent saving.

Do not create nonfunctional buttons or claim that unfinished systems are implemented.

Once the core gameplay is working, report what has been completed, what requires additional assets or development, and which systems are ready for the next phase. The architecture and visual direction must support all future systems described in this master development brief.
