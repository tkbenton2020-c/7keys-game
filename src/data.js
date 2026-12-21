// 7 Keys: The Broken Crown — Chapter 1 (Pour Farm -> Pour Farm Cove -> Hogback Woods -> Aaron's Training Yard)
// Canon verified against STORY_BIBLE.md:
// - Pour Farm sits right on the ocean shore (Pour Farm Cove to the west).
// - Hogback Road winds south through wooded hills to Aaron's Training Yard (old valley militia yard).
// - Lucy (German Wirehaired Pointer) stays calmly by Ed & Leslie's porch.
// - Maggie (Aussiedoodle), Murphy (spotted horse), and the Hawk are earned later via rescue quests for Shanlee.

export const DIFFICULTIES = {
  squire: {
    id: 'squire',
    label: 'Squire',
    desc: 'Relaxed · Helper rings ON · 6 Hearts',
    maxHp: 12,
    helperRings: true
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    desc: 'Classic · Natural clues only · 5 Hearts',
    maxHp: 10,
    helperRings: false
  },
  hero: {
    id: 'hero',
    label: 'Hero',
    desc: 'Tough · Natural clues only · 4 Hearts',
    maxHp: 8,
    helperRings: false
  }
};

export const HEROES = [
  {
    id: 'male',
    name: 'Human Warrior',
    sub: 'Male · Knight',
    portrait: './assets/portraits/hero_m.webp',
    model: './assets/models/hero_male.glb',
    height: 1.84
  },
  {
    id: 'female',
    name: 'Human Warrior',
    sub: 'Female · Knight',
    portrait: './assets/portraits/hero_f.webp',
    model: './assets/models/hero_female.glb',
    height: 1.74
  }
];

export const ITEMS = {
  farm_apple: {
    id: 'farm_apple',
    name: 'Farm Apple',
    icon: '🍎',
    price: 6,
    desc: 'Crisp valley orchard apple. Restores 2 Hearts (4 HP).',
    usable: true
  },
  healing_potion: {
    id: 'healing_potion',
    name: 'Healing Potion',
    icon: '🧪',
    desc: 'Restores full health. Automatically triggers if your HP ever drops to 0.',
    price: 15,
    usable: true,
    keepable: false
  },
  wooden_bucket: {
    id: 'wooden_bucket',
    name: 'Wooden Bucket',
    icon: '🪣',
    desc: 'Sturdy oak farm bucket with an iron handle. Needs a rope to draw water from the deep stone well.',
    combinableWith: 'coil_of_rope',
    usable: false
  },
  coil_of_rope: {
    id: 'coil_of_rope',
    name: 'Coil of Rope',
    icon: '🪢',
    desc: 'Thick braided hemp rope from the barn hayloft stack. Combine with a Wooden Bucket to make a Well Bucket.',
    combinableWith: 'wooden_bucket',
    usable: false
  },
  well_bucket: {
    id: 'well_bucket',
    name: 'Well Bucket',
    icon: '⛓️',
    desc: 'Wooden Bucket tied securely to the Coil of Rope. Use it at the Stone Well to draw cold water.',
    usable: false
  },
  full_well_bucket: {
    id: 'full_well_bucket',
    name: 'Full Well Bucket',
    icon: '💧',
    desc: 'Brimming with cold well water! Carry it to the smoking east barn to douse the fire.',
    usable: false
  },

  brass_cage_key: {
    id: 'brass_cage_key',
    name: 'Brass Cage Key',
    icon: '🔑',
    desc: 'Heavy brass key taken from the Bracken Keykeeper goblin. Unlocks the iron padlock on Maggie\'s snare crate in Bracken Hollow.',
    usable: false
  },

  // ---- EQUIPABLE CANON GEAR (5 Body Slots: head, weapon, shield, armor, cloak) ----
  iron_short_sword: {
    id: 'iron_short_sword',
    name: 'Iron Short Sword',
    icon: '🗡️',
    slot: 'weapon',
    gear: true,
    atk: 1,
    def: 0,
    desc: 'Balanced homestead iron blade. Reliable starter sword.'
  },
  homestead_steel_blade: {
    id: 'homestead_steel_blade',
    name: 'Homestead Steel Blade',
    icon: '⚔️',
    slot: 'weapon',
    gear: true,
    atk: 4,
    def: 0,
    desc: 'Long fuller steel sword with gold crossguard — Ed\'s reward for saving the barn.'
  },
  knights_steel_greatsword: {
    id: 'knights_steel_greatsword',
    name: "Knight's Steel Greatsword",
    icon: '🗡️',
    slot: 'weapon',
    gear: true,
    atk: 5,
    def: 0,
    price: 160,
    desc: "Ben's master-forged broad-fuller steel greatsword with gilded pommel."
  },
  sunforged_kite_shield: {
    id: 'sunforged_kite_shield',
    name: 'Sunforged Kite Shield',
    icon: '🛡️',
    slot: 'shield',
    gear: true,
    atk: 0,
    def: 4,
    desc: "Ornate gold-trimmed steel kite shield hidden in Eagle's Eyrie Cliff Cache."
  },
  gilded_plate_pauldrons: {
    id: 'gilded_plate_pauldrons',
    name: 'Gilded Plate Pauldrons',
    icon: '🛡️',
    slot: 'armor',
    gear: true,
    atk: 0,
    def: 3,
    price: 140,
    desc: 'Layered gilded steel shoulder plates and breastplate forged at Home Hollows Smithy.'
  },
  goblin_cleaver: {
    id: 'goblin_cleaver',
    name: 'Goblin Cleaver',
    icon: '🪓',
    slot: 'weapon',
    gear: true,
    atk: 3,
    def: 0,
    desc: 'Heavy notched iron blade dropped by Hogback Goblin Scavengers.'
  },
  militia_oak_buckler: {
    id: 'militia_oak_buckler',
    name: 'Militia Oak Buckler',
    icon: '🛡️',
    slot: 'shield',
    gear: true,
    atk: 0,
    def: 2,
    desc: 'Iron-banded oak round shield awarded by Aaron for passing Dummy Trial I.'
  },
  ironbound_heater_shield: {
    id: 'ironbound_heater_shield',
    name: 'Ironbound Heater Shield',
    icon: '🔰',
    slot: 'shield',
    gear: true,
    atk: 0,
    def: 2,
    price: 95,
    desc: 'Crested valley militia heater shield with iron rim and gilded cross.'
  },
  eds_iron_helm: {
    id: 'eds_iron_helm',
    name: "Ed's Iron-Brimmed Helm",
    icon: '⛑️',
    slot: 'head',
    gear: true,
    atk: 0,
    def: 1,
    maxHpBonus: 2,
    desc: 'Steel kettle helm with flared brow rim. Grants +1 DEF and +1 Heart.'
  },
  ranger_hooded_cap: {
    id: 'ranger_hooded_cap',
    name: 'Ranger Hooded Cap',
    icon: '🧢',
    slot: 'head',
    gear: true,
    atk: 0,
    def: 1,
    price: 65,
    desc: 'Sturdy valley scout hood trimmed with dark leather (+1 DEF).'
  },
  reinforced_brigandine: {
    id: 'reinforced_brigandine',
    name: 'Reinforced Brigandine',
    icon: '🦺',
    slot: 'armor',
    gear: true,
    atk: 0,
    def: 2,
    price: 15,
    desc: 'Bronze-plated shoulder pauldrons and studded leather chest harness.'
  },
  valley_scout_cloak: {
    id: 'valley_scout_cloak',
    name: 'Valley Scout Cloak',
    icon: '🧥',
    slot: 'cloak',
    gear: true,
    atk: 0,
    def: 1,
    desc: 'Forest-green mantle with brass clasp awarded at Aaron\'s Training Yard.'
  },
  wolf_pelt_mantle: {
    id: 'wolf_pelt_mantle',
    name: 'Wolf-Pelt Mantle',
    icon: '🐺',
    slot: 'cloak',
    gear: true,
    atk: 0,
    def: 2,
    desc: 'Thick silver-grey Timberfang wolf-fur shoulder cloak.'
  }
};

export const EQUIPMENT_SLOTS = [
  { id: 'head',   label: 'Head',   emptyIcon: '⛑️' },
  { id: 'weapon', label: 'Weapon', emptyIcon: '⚔️' },
  { id: 'shield', label: 'Shield', emptyIcon: '🛡️' },
  { id: 'armor',  label: 'Armor',  emptyIcon: '🦺' },
  { id: 'cloak',  label: 'Cloak',  emptyIcon: '🧥' }
];

export const AARON_SHOP_ITEMS = ['farm_apple', 'healing_potion'];
export const LUCAS_SHOP_ITEMS = ['farm_apple', 'healing_potion', 'ranger_hooded_cap'];
export const BEN_SHOP_ITEMS = ['ironbound_heater_shield', 'gilded_plate_pauldrons', 'knights_steel_greatsword'];

export const POUR_FARM_NPCS = [
  {
    id: 'ed',
    name: 'Ed',
    role: 'Homestead Elder · Farmhouse Porch',
    portrait: './assets/portraits/ed.webp',
    model: './assets/models/eddie.glb',
    x: -5.4,
    z: -3.6,
    yaw: 0.55,
    height: 1.78,
    dialogue: {
      start: [
        "Morning, kid. Glad you're up—take a look east across the yard. Smoke's curling out of the wooden barn!",
        "The well's right here in the courtyard, but the rope snapped yesterday. Find a Wooden Bucket and a Coil of Rope, tie 'em together in your Backpack, and draw water before that hay catches."
      ],
      hasWellBucket: [
        "Good knot on that Well Bucket! Lower it into the Stone Well in the courtyard and haul it straight to the barn."
      ],
      hasWater: [
        "That's cold well water—hurry over to the smoking east barn and douse those embers!"
      ],
      saved: [
        "You saved the barn! Quick thinking, kid. When you're ready to stretch your legs, follow the south trail down Hogback Road to Aaron's Training Yard—watch for goblins and wolves in the woods.",
        "And if you head further south later, Shanlee's animal sanctuary is down that way—she's been looking for someone brave enough to help rescue Maggie and the other animals."
      ]
    }
  },
  {
    id: 'leslie',
    name: 'Leslie',
    role: 'Homestead Keeper · Farmhouse Porch',
    portrait: './assets/portraits/leslie.webp',
    model: './assets/models/leslie.glb',
    x: -8.6,
    z: -2.2,
    yaw: 0.35,
    height: 1.70,
    dialogue: {
      start: [
        "Oh, thank goodness you're awake! I smelled smoke drifting from the east barn a minute ago.",
        "I tucked a couple of Healing Potions in your pack, and our Unlimited Storage Chest is right inside the farmhouse by the hearth whenever you want to stow extra gear."
      ],
      hasWellBucket: [
        "That bucket and rope should reach the water! Try it at the Stone Well right in the courtyard."
      ],
      hasWater: [
        "Careful not to spill! Run that Full Well Bucket straight to the east barn."
      ],
      saved: [
        "Phew, the smoke is finally clearing! You did wonderfully. Push the farmhouse door open anytime if you want to warm up by the hearth—or take a walk west down to the ocean cove."
      ]
    }
  },
  {
    id: 'mel',
    name: 'Mel',
    role: 'Homestead Scout · Courtyard',
    portrait: './assets/portraits/mel.webp',
    model: './assets/models/mel_villager.glb?v=20261220e',
    x: -2.4,
    z: -2.1,
    yaw: 0.15,
    height: 1.68,
    dialogue: {
      start: [
        "Hey! Look east—the barn is smoking. If we don't douse it fast, we'll lose the winter hay.",
        "I left the Wooden Bucket down by the south pasture fence near the pond, and there's a fresh Coil of Rope stacked with the hay bales behind the barn. Grab both and combine them in your Backpack!"
      ],
      hasWellBucket: [
        "Nice! That Well Bucket is ready. Fill it at the Stone Well right over there to the east, then hit the barn."
      ],
      hasWater: [
        "Go, go! Splash that water on the smoking east barn!"
      ],
      saved: [
        "That was close! Goblin Scavengers and Timberfang Wolves have been prowling Hogback Woods south of the fence since the mountain shook.",
        "Take the south gate down Hogback Road to check in with Aaron at the Training Yard—once you discover a place on foot, you can fast-travel back from your Map."
      ]
    }
  },
  {
    id: 'lucy',
    name: 'Lucy',
    role: 'German Wirehaired Pointer · Farmhouse Yard',
    portrait: './assets/portraits/lucy.webp?v=20261220e',
    model: './assets/models/lucy.glb?v=20261220e',
    isDog: true,
    canFollow: false,
    x: -10.8,
    z: -2.0,
    yaw: 0.85,
    height: 0.88,
    dialogue: {
      start: [
        "*Soft woof.* Lucy lifts her wiry bearded chin from Ed and Leslie's porch yard, watching the homestead with calm, steady eyes."
      ],
      hasWellBucket: [
        "*Sniff, tail thump.* Lucy stays happily by the farmhouse porch, keeping watch over the garden while you fetch water."
      ],
      hasWater: [
        "*Alert ruff!* Lucy points her nose briefly toward the east barn, then settles back by Leslie's porch steps."
      ],
      saved: [
        "*Content sigh.* Lucy leans gently for a scratch behind her floppy brown ears, glad the yard is peaceful again."
      ]
    }
  },
  {
    id: 'aaron',
    name: 'Aaron',
    role: 'Briarwatch Security Chief · Training Yard',
    portrait: './assets/portraits/aaron.webp?v=20261220e',
    model: './assets/models/aaron.glb?v=20261220e',
    x: 9.8,
    z: 117.2,
    yaw: -1.1,
    height: 1.84,
    dialogue: {
      start: [
        "Made it down Hogback Road in one piece? Not bad. I'm Aaron—Briarwatch's security chief, lent to this militia yard every harvest to run the practice dummies.",
        "We start everyone on a stick. Most of them stay on it. Step up to those straw dummies and give me 5 solid hits with your 3-hit combo—let's see if you can hit something that isn't moving."
      ],
      hasWellBucket: [
        "Look at you hauling buckets while goblins are chewing up Hogback Woods. Give those straw dummies 5 solid hits whenever you want to earn your Threat Log."
      ],
      hasWater: [
        "Water's sloshing everywhere, kid—get that back to Pour Farm's barn, then come back and show me 5 clean hits on the dummies."
      ],
      saved: [
        "Heard you saved Ed's barn and fought your way down Hogback Road. Step up to the straw dummies for Dummy Trial I—5 hits and I'll sign off on your form.",
        "South past this yard is the road to Shanlee's Animal Sanctuary and Home Hollows Village. Shanlee's been asking for help rescuing Maggie, Murphy the spotted horse, and a snared hawk—that trail opens up next."
      ],
      trialDone: [
        "By the book, you passed. The book is very forgiving. Keep your blade sharp—follow Bracken Trail southwest past this yard to Bracken Hollow and Shanlee's Animal Sanctuary."
      ]
    }
  },
  {
    id: 'shanlee',
    name: 'Shanlee',
    role: 'Animal Talker · Sanctuary Keeper',
    portrait: './assets/portraits/shanlee.webp',
    model: './assets/models/shanlee.glb',
    x: -32.5,
    z: 195.5,
    yaw: 0.35,
    height: 1.70,
    dialogue: {
      start: [
        "Thank goodness you made it down Bracken Trail! Poachers lured Maggie into Bracken Hollow northeast of here and locked her in an iron-padlocked snare crate.",
        "Their leader—the Bracken Keykeeper goblin—keeps the Brass Cage Key on his belt. Defeat him for the key, unlock Maggie's padlock, and calm her down so she'll follow you!"
      ],
      maggieRescued: [
        "You brought Maggie back safe! Look at that tail going—she trusts you completely and will sprint right into fights to help you and bark at buried spots.",
        "Murphy, my blueish-white spotted mare, is tangled by her lead rope in Ridgeback Ravine east of Home Hollows Village. Drive off the circling wolves, cut her snagged rope, and offer her a Farm Apple to earn her trust!"
      ]
    }
  },
  {
    id: 'lucas',
    name: 'Lucas',
    role: 'General Store & Apothecary · Home Hollows',
    portrait: './assets/portraits/lucas.webp',
    model: './assets/models/eddie.glb',
    x: 25.41,
    z: 192.14,
    yaw: 0.20,
    indoorFloorY: 0.14,
    stationary: true,
    height: 1.78,
    dialogue: {
      start: [
        "Welcome inside Lucas's General Store! Shelves are stocked with crisp Farm Apples, Healing Potions, and a sturdy Ranger Hooded Cap if you've saved the coin.",
        "Word from the east trail is a blueish-white spotted mare named Murphy got her lead rope snagged in Ridgeback Ravine—bring a Farm Apple to earn her trust once you cut her free!"
      ]
    }
  },
  {
    id: 'ben',
    name: 'Ben',
    role: 'Master Blacksmith · Home Hollows Smithy',
    portrait: './assets/portraits/ben.webp',
    model: './assets/models/aaron.glb',
    x: 44.57,
    z: 192.41,
    yaw: -0.22,
    indoorFloorY: 0.14,
    stationary: true,
    height: 1.82,
    dialogue: {
      start: [
        "Somebody's got to fix whatever you break—and forge you real steel when you've earned the coin. Welcome to Home Hollows Smithy.",
        "Every blade and shield on my rack is hand-forged to last: an Ironbound Heater Shield, Gilded Plate Pauldrons, and my Knight's Steel Greatsword."
      ]
    }
  }
];

// World layout:
// - Pour Farm centered at (0, 0) (untouched baseline!)
// - Pour Farm Cove / Ocean Shore to the west around (-60, 24)
// - Hogback Woods overland trail curving south-southeast from (8, 30) -> (28, 68) -> (8, 108)
// - Aaron's Training Yard plateau at (4, 120)
export const LANDMARKS = {
  worldHalf: 110,
  playBounds: { minX: -63, maxX: 124, minZ: -29, maxZ: 226 },
  ravineApple:  { x: 56.5, z: 209.5 },
  playHalf: 35.5,
  spawn:        { x: 0.0, z: 2.0 },
  farmhouse:    { x: -9.2, z: -8.8, w: 9.0, d: 6.8, rotY: 0.24, doorX: -8.39, doorZ: -5.50 },
  chest:        { x: -7.06, z: -11.64, localX: 2.75, localZ: -2.25 },
  well:         { x: 5.4, z: -1.6, r: 1.75 },
  barn:         { x: 12.2, z: -7.8, w: 9.8, d: 7.4, rotY: -0.26, doorX: 11.25, doorZ: -4.22, interactX: 10.6, interactZ: -3.2 },
  hayBales:     { x: 20.5, z: -12.2 },
  rope:         { x: 19.8, z: -10.0 },
  pond:         { x: -15.5, z: 18.5, r: 6.8 },
  bucket:       { x: -7.6, z: 24.5 },
  pasture:      { x: -22.0, z: 3.5, w: 15.0, d: 13.0 },
  // New Overland Destinations
  cove:         { x: -60.0, z: 24.0, r: 18.0 },
  hogbackWoods: { x: 22.0,  z: 68.0, r: 24.0 },
  trainingYard: { x: 4.0,   z: 120.0, r: 18.0 },
  brackenHollow:    { x: -18.0, z: 162.0, r: 16.0 },
  maggieCage:       { x: -18.5, z: 164.5 },
  shanleeSanctuary: { x: -36.0, z: 198.0, r: 18.0 },
  homeHollows:      { x: 36.0,  z: 198.0, r: 20.0 },
  villageStore:     { x: 26.5,  z: 193.5, w: 8.6, d: 6.4, rotY: 0.20 },
  villageSmithy:    { x: 45.5,  z: 194.0, w: 8.8, d: 6.6, rotY: -0.22 },
  ridgebackRavine:  { x: 66.0,  z: 212.0, r: 16.0 },
  murphyBarricade:  { x: 70.5,  z: 212.5 },
  eagleRidgePass:   { x: 76.5,  z: 212.0 },
  eagleRidgePeak: { x: 106.0, z: 204.0 }
};

// Discovery regions checked continuously as the player travels on foot!
export const DISCOVERY_ZONES = [
  { id: 'eagleRidge', label: 'Eagle Ridge Peak', x: 106.0, z: 204.0, r: 16.0 },
  { id: 'pourFarm',     name: 'Pour Farm',             x: 0.0,   z: 2.0,   r: 28.0, startDiscovered: true },
  { id: 'cove',         name: 'Pour Farm Cove',        x: -58.0, z: 24.0,  r: 18.0, startDiscovered: false },
  { id: 'hogbackWoods', name: 'Hogback Woods',         x: 22.0,  z: 64.0,  r: 22.0, startDiscovered: false },
  { id: 'trainingYard',     name: "Aaron's Training Yard",    x: 4.0,   z: 120.0, r: 16.5, startDiscovered: false },
  { id: 'brackenHollow',    name: 'Bracken Hollow',           x: -18.0, z: 162.0, r: 16.0, startDiscovered: false },
  { id: 'shanleeSanctuary', name: "Shanlee's Sanctuary",      x: -36.0, z: 198.0, r: 18.5, startDiscovered: false },
  { id: 'homeHollows',      name: 'Home Hollows Village',     x: 36.0,  z: 198.0, r: 19.5, startDiscovered: false },
  { id: 'ridgebackRavine',  name: 'Ridgeback Ravine',         x: 66.0,  z: 212.0, r: 15.5, startDiscovered: false }
];

export const COMPANIONS = [
  {
    id: 'maggie',
    name: 'Maggie',
    species: 'Aussiedoodle · Combat & Buried Secrets',
    icon: '🐕',
    portrait: './assets/portraits/maggie.webp',
    desc: 'Fights beside you in combat and barks to uncover buried secret dig spots across Home Hollows.',
    unlockHint: 'Rescue Maggie from the Goblin & Wolf ambush in Bracken Hollow (southwest of Aaron\'s Yard).'
  },
  {
    id: 'murphy',
    name: 'Murphy',
    species: 'Blueish-White Spotted Horse · Mounted Combat & Mountain Path',
    icon: '🐎',
    portrait: './assets/portraits/murphy.webp',
    desc: 'Rideable for faster overland travel & mounted fighting. The only way up the steep mountain path to reach the snared Hawk.',
    unlockHint: 'Rescue Murphy from the Goblin & Wolf barricade in Ridgeback Ravine (east of Home Hollows Village).'
  },
  {
    id: 'hawk',
    name: 'The Hawk',
    species: 'Snared Mountain Bird · Aerial Combat & Secret Locations',
    icon: '🦅',
    portrait: './assets/portraits/hawk.webp',
    desc: 'Caught in a snare high on the mountain ridge. Fights beside you from above and reveals access to hidden secret locations.',
    unlockHint: 'Requires Murphy to climb the steep mountain path first.'
  }
];

export const SECRET_DIG_SPOTS = [
  {
    id: 'cove_driftwood_cache',
    name: 'Cove Driftwood Cache',
    x: -51.5,
    z: 17.5,
    gold: 14,
    itemId: 'healing_potion',
    rewardText: '14 Gold & 🧪 Healing Potion'
  },
  {
    id: 'hogback_moss_stash',
    name: 'Hogback Mossy Stash',
    x: 27.5,
    z: 58.0,
    gold: 12,
    itemId: 'farm_apple',
    rewardText: '12 Gold & 🍎 Farm Apple'
  },
  {
    id: 'bracken_root_burrow',
    name: 'Bracken Root Burrow',
    x: -10.5,
    z: 171.5,
    gold: 18,
    itemId: 'healing_potion',
    rewardText: '18 Gold & 🧪 Healing Potion'
  }
];

export const HAWK_SECRETS = [
  {
    id: 'eyrie_cache',
    name: "Eagle's Eyrie Cliff Cache",
    x: 115.0,
    z: 198.0,
    rewardItem: 'sunforged_kite_shield',
    rewardGold: 20,
    rewardPotions: 0,
    desc: "The Hawk revealed a hidden cliffside cache containing the Sunforged Kite Shield (+4 DEF)!"
  },
  {
    id: 'smuggler_cove_shrine',
    name: "Hidden Smuggler's Cove Shrine",
    x: -54.0,
    z: 18.0,
    rewardItem: null,
    rewardGold: 45,
    rewardPotions: 2,
    desc: "The Hawk revealed a hidden smuggler's sea-shrine (+45 Gold, +2 Healing Potions)!"
  }
];
