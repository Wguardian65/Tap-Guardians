# Vault Guardians, wave 2: 25 new Vault-exclusive Guardians (50 → 75)

These are the rarest, most eye-catching Guardians in the game: the Relic Vault is the only way to get them. Each must
look **more premium than any free Guardian**: rich detail, glowing magic, strong silhouette, a clear colour identity
that reads at phone size.

## Sheet format (same as every Guardian so far)

- **One PNG per Guardian:** `art-src/guardians/incoming/<id>.png` (ids below), plus `incoming/<id>.txt` holding the
  one-line description from this file.
- **Five full-body poses in one row**, left to right: **idle, wind-up, strike, impact, recover**. All **facing right**.
- **Flat solid green background `#00B140`**, edge to edge, no gradient, no floor, no shadow, no text, no frame.
- **No green anywhere on the character** (it is keyed out). No green gems, cloth, magic, leaves or glow.
- Same character, same scale, same ground line in all five poses; feet fully visible; nothing cut off by the edges;
  clear gaps of background between poses (poses must not overlap).
- Landscape sheet, at least **1280 × 720** (larger is better, e.g. 2560 × 1440).
- Style: matches the existing Guardians (painted high-fantasy, detailed, soft rim light), see
  `incoming/astral-empress.png` on branch `art/new-guardians` as the reference sheet.
- Wind-up, strike and impact must read as one attack: the weapon clearly swings or casts, and **impact shows the
  burst** (fire, light, frost, sparks...) at the weapon.
- If a sheet comes out wrong (pose missing, green on the character, overlapping poses), regenerate it.

## The 25 Guardians

Rarity is the Vault tier, rarest first. Style is the attack animation the game uses (axe = heavy swing weapon,
spear, daggers, bow, staff).

### Absolute (4)

| id | Name | Style | Accent | Look |
| --- | --- | --- | --- | --- |
| `eclipse-seraph` | Eclipse Seraph | staff | gold and violet | A six-winged seraph, one half of her wings blazing sun-gold, the other half midnight-violet with stars; a split sun-and-moon halo; flowing white and gold robes; a staff topped by an eclipse orb. Impact: a ring of solar flare and moonlight. |
| `worldserpent-sovereign` | Worldserpent Sovereign | spear | deep blue and gold | A towering emperor in serpent-scale armour of sapphire and gold, a living golden serpent coiled around his shoulders and up his long spear, a crown of serpent fangs, a royal cape. Impact: the serpent lunges out in a burst of gold. |
| `chronarch` | Chronarch, the Hourbreaker | staff | brass and cyan | A clockwork time-mage in brass and ivory, gears orbiting behind him, a shattered glowing hourglass for a halo, a staff ending in a spinning clock face. Impact: a shockwave of frozen clock hands and cyan light. |
| `abyssal-queen` | Abyssal Queen | spear | teal-blue and pearl | A deep-sea queen in pearl and dark-blue armour with bioluminescent blue lights, a crown of coral and pearls, flowing hair like water, a glowing trident. Impact: a crashing wave of glowing water. (Use blue and pearl, not green.) |

### Eternal (6)

| id | Name | Style | Accent | Look |
| --- | --- | --- | --- | --- |
| `phoenix-empress` | Phoenix Empress | daggers | flame orange | A warrior empress with burning phoenix wings and a feathered crown, crimson and gold armour, twin curved daggers wreathed in fire. Impact: a burst of phoenix flame and feathers. |
| `thunderjarl` | Thunderjarl | axe | electric blue | A massive northern warlord with a braided white beard, storm-grey fur and steel armour carved with glowing blue runes, a huge rune-axe crackling with lightning. Impact: a lightning strike from the axe head. |
| `prismatic-archon` | Prismatic Archon | bow | rainbow white | A radiant being of living crystal in white and silver armour that refracts rainbow light, crystal wings, a bow made of light. Impact: a prism arrow bursting into rainbow shards. |
| `voidwyrm-knight` | Voidwyrm Knight | axe | violet and black | A black-and-violet armoured knight with a small void dragon perched on one shoulder, a starfield cape, a jagged greatsword trailing purple void energy. Impact: a tear of violet void. |
| `kitsune-sage` | Kitsune Sage | staff | blue fox-fire and white | A fox spirit sage with nine glowing white tails, a white and crimson robe, a fox mask pushed up on her head, a staff with floating blue fox-fire flames. Impact: a swirl of blue fox-fire. |
| `frostcrown-lich` | Frostcrown Lich | axe | ice blue | A regal undead ice king (stylised, not gory) in dark-blue robes and frost armour, a crown of icicles, glowing blue eyes, a runic ice greataxe. Impact: an explosion of ice shards. |

### Primordial (7)

| id | Name | Style | Accent | Look |
| --- | --- | --- | --- | --- |
| `azure-dragon-monk` | Azure Dragon Monk | spear | azure and gold | A martial monk in azure and gold robes, an azure dragon tattoo glowing on his arm, a dragon-head glaive. Impact: a spectral blue dragon bursting from the glaive. |
| `solar-lion-paladin` | Solar Lion Paladin | axe | sun gold | A paladin in gleaming gold plate with a lion's-mane helm, a white tabard with a sun crest, a radiant warhammer. Impact: a sunburst. |
| `moonveil-huntress` | Moonveil Huntress | bow | silver and midnight blue | A huntress in midnight-blue leather and a silver hood, a crescent-moon longbow, a white owl companion on her shoulder. Impact: a silver moonlight arrow burst. |
| `thornqueen` | Thornqueen | daggers | crimson and dark purple | A briar queen in armour of dark crimson thorns and purple roses (no green leaves), a thorn crown, rose-blade daggers. Impact: a burst of crimson petals and thorns. |
| `sandstorm-pharaoh` | Sandstorm Pharaoh | daggers | gold and lapis blue | A pharaoh-king in gold and lapis armour, a golden headdress, twin golden khopesh blades, sand swirling around him. Impact: a golden sandstorm blast. |
| `comet-lancer` | Comet Lancer | spear | white and comet blue | A star knight in white armour with a blue comet-tail cape, a long lance trailing a comet. Impact: a comet crashing in a starburst. |
| `inferno-warden` | Inferno Warden | axe | molten orange | A towering golem-knight of black volcanic rock with molten orange cracks, a magma greataxe. Impact: an eruption of lava and embers. |

### Ascendant (8)

| id | Name | Style | Accent | Look |
| --- | --- | --- | --- | --- |
| `coral-duelist` | Coral Duelist | daggers | coral pink and turquoise blue | A sea duelist in coral-pink and turquoise armour with seashell pauldrons, two coral daggers. Impact: a splash of bubbles and coral shards. |
| `aurora-wolf-ranger` | Aurora Wolf Ranger | bow | aurora pink and blue | A ranger in a white wolf-pelt cloak shimmering with pink and blue aurora light, a carved bone bow. Impact: an aurora arrow streak. (No green in the aurora.) |
| `emberforge-smith` | Emberforge Smith | axe | ember orange | A burly dwarf-like smith in a leather apron and bronze armour, a glowing forge hammer. Impact: a shower of anvil sparks. |
| `glacier-spearmaiden` | Glacier Spearmaiden | spear | ice blue and white | A northern spearmaiden in white fur and ice-blue scale armour, a crystal ice spear. Impact: a frost burst. |
| `lantern-wanderer` | Lantern Wanderer | staff | warm amber | A hooded wanderer in a long dark-blue coat with floating little paper lanterns, a staff with a glowing soul lantern. Impact: a swirl of glowing lantern lights. |
| `sky-pirate-captain` | Sky Pirate Captain | daggers | red and gold | A dashing sky pirate captain in a red longcoat and tricorn with gold trim, goggles, a cutlass and a dagger (no guns). Impact: a slash of golden wind. |
| `blossom-archer` | Blossom Archer | bow | cherry pink | An archer in pink and white with cherry blossoms in her hair, a cherry-wood bow. Impact: an arrow bursting into blossom petals. |
| `runestone-sentinel` | Runestone Sentinel | axe | stone grey and gold runes | A stone-armoured sentinel covered in glowing gold runes, a rune shield on one arm and a stone greataxe. Impact: a golden rune shockwave. |

## Two extra cosmetics (for the shop packs)

Put the raw images in `art-src/cosmetics/incoming/`:

- `trailblazer-trail.png`: the **Trailblazer** slash trail (Starter Pack exclusive). A wide curved sword-slash arc,
  blazing white-gold core fading to orange flame at the tail, with small sparks, on **solid black `#000000`**,
  1024 × 512, the arc filling most of the frame, nothing touching the edges. Same look as the existing trails in
  `public/assets/fx/trails/`.
- `founder-border.png`: the **Founder Border** (Supporter Pack exclusive). A square ornate portrait frame,
  1024 × 1024, polished gold and deep royal purple filigree with small sapphire gems and a little crown at the top,
  a **fully transparent (or solid black) empty centre** taking about 70% of the width, on solid black `#000000`.
  Same style as `public/assets/ui/cosmetics/eternity-border.webp`.
