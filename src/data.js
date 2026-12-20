// 7 Keys: The Broken Crown — Chapter 1 (Pour Farm) Canon Data
// Story Bible & Broken Crown verified: Ed & Leslie (farmhouse), Mel (villager),
// Lucy (German Wirehaired Pointer, stays by porch/yard) & Maggie (Aussiedoodle, optional companion).
// Rowdy belongs at Marla Brindle's farm later in 7 Keys, NOT Pour Farm.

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
  healing_potion: {
    id: 'healing_potion',
    name: 'Healing Potion',
    icon: '🧪',
    desc: 'Restores full health. Automatically triggers if your HP ever drops to 0.',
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
  }
};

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
        "You saved the barn! Quick thinking, kid. Keep that bucket and rope in your pack—and feel free to head inside the farmhouse or check the barn stalls."
      ]
    }
  },
  {
    id: 'leslie',
    name: 'Leslie',
    role: 'Homestead Keeper · Farmhouse Porch',
    portrait: './assets/portraits/leslie.webp',
    model: './assets/models/leslie.glb',
    x: -11.2,
    z: -3.3,
    yaw: 0.85,
    height: 1.65,
    dialogue: {
      start: [
        "Oh, thank goodness you're awake! I smelled smoke drifting from the east barn a minute ago.",
        "I tucked a couple of Healing Potions in your pack, and our Unlimited Storage Chest is right inside the farmhouse by the hearth whenever you want to stow extra gear."
      ],
      hasWellBucket: [
        "Now take that Well Bucket over to the Stone Well in the yard and fill it to the brim."
      ],
      hasWater: [
        "Careful not to spill! Run that Full Well Bucket straight to the east barn."
      ],
      saved: [
        "Phew, the smoke is finally clearing! You did wonderfully. Push the farmhouse door open anytime if you want to warm up by the hearth."
      ]
    }
  },
  {
    id: 'mel',
    name: 'Mel',
    role: 'The Heart · Steady Nerve',
    portrait: './assets/portraits/mel.webp',
    model: './assets/models/mel_villager.glb?v=20261220d',
    x: -2.8,
    z: -1.4,
    yaw: 0.55,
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
        "You've got water! Sprint to the east barn and douse the fire before it spreads."
      ],
      saved: [
        "Barn's safe and the air's clearing! You've got your sea legs back—and hang onto that bucket and rope, they'll come in handy later."
      ]
    }
  },
  {
    id: 'lucy',
    name: 'Lucy',
    role: 'German Wirehaired Pointer · Farmhouse Yard',
    portrait: './assets/portraits/lucy.webp?v=20261220d',
    model: './assets/models/lucy.glb?v=20261220d',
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
    id: 'maggie',
    name: 'Maggie',
    role: 'Aussiedoodle · Farm Companion',
    portrait: './assets/portraits/maggie.webp?v=20261220d',
    model: './assets/models/maggie.glb?v=20261220d',
    isDog: true,
    canFollow: true,
    x: -4.8,
    z: 3.8,
    yaw: 0.72,
    height: 0.82,
    dialogue: {
      start: [
        "*Happy soft bark!* Maggie tilts her fluffy, curly reddish-brown head at you, tail swishing gently. She'll stay out of your way at the farm—or tag along at a polite distance if you invite her."
      ],
      hasWellBucket: [
        "*Cheerful yip!* Maggie glances toward the Stone Well and waits calmly for your signal."
      ],
      hasWater: [
        "*Encouraging woof!* Maggie watches you carry the water bucket, keeping plenty of room so she never trips you up."
      ],
      saved: [
        "*Fluffy tail wag!* Maggie trots in a happy little circle by the courtyard cobblestones, ready to explore Pour Farm whenever you call her."
      ]
    }
  }
];

// Farmhouse: center (-9.2, -8.8), rotY = 0.24; local front doorway (0, +3.4) -> world (-8.39, -5.50)
// Barn: center (12.2, -7.8), rotY = -0.26; local front doorway (0, +3.7) -> world (11.25, -4.22)
// Storage Chest sits neatly inside Farmhouse at local (+2.75, -2.25) -> world (-7.06, -11.64)
export const LANDMARKS = {
  worldHalf: 42,
  playHalf: 35.5,
  spawn:     { x: 0.0, z: 2.0 },
  farmhouse: { x: -9.2, z: -8.8, w: 9.0, d: 6.8, rotY: 0.24, doorX: -8.39, doorZ: -5.50 },
  chest:     { x: -7.06, z: -11.64, localX: 2.75, localZ: -2.25 },
  well:      { x: 5.4, z: -1.6, r: 1.75 },
  barn:      { x: 12.2, z: -7.8, w: 9.8, d: 7.4, rotY: -0.26, doorX: 11.25, doorZ: -4.22, interactX: 10.6, interactZ: -3.2 },
  hayBales:  { x: 20.5, z: -12.2 },
  rope:      { x: 19.8, z: -10.0 },
  pond:      { x: -15.5, z: 18.5, r: 6.8 },
  bucket:    { x: -7.6, z: 24.5 },
  pasture:   { x: -22.0, z: 3.5, w: 15.0, d: 13.0 }
};
