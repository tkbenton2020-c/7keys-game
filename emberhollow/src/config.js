// Emberhollow v4 — Core Configuration, Regions, Family Cast, Gear & Bounties
// Spacious 260m x 300m Golden-Hour Valley

export const VERSION = '20261225h-eh4';
export const SAVE_KEY = 'emberhollow_save_v2';

export const WORLD_BOUNDS = { minX: -124, maxX: 124, minZ: -146, maxZ: 134 };

export const DIFFICULTIES = {
  squire: { label: 'Squire', enemyDmg: 0.65, enemyHp: 0.80, showTelegraph: true,  iFrameBonus: 0.14 },
  normal: { label: 'Normal', enemyDmg: 1.00, enemyHp: 1.00, showTelegraph: false, iFrameBonus: 0.00 },
  hero:   { label: 'Hero',   enemyDmg: 1.38, enemyHp: 1.28, showTelegraph: false, iFrameBonus: -0.04 },
};

export const REGIONS = [
  {
    id: 'outpost',
    name: 'Emberhollow Village',
    subtitle: 'Safe Frontier Terrace',
    spawn: { x: 0, z: 95 },
    mapPos: { x: 0, z: 88 },
    bounds: (x, z) => z >= 56 && x > -52 && x < 54,
  },
  {
    id: 'pines',
    name: 'Pinecrest Creek & Woods',
    subtitle: 'Wolf-Haunted Timberlands',
    spawn: { x: 34, z: 45 },
    mapPos: { x: 68, z: 18 },
    bounds: (x, z) => x >= 24 && z < 60 && z > -36,
  },
  {
    id: 'quarry',
    name: 'Ironcrag Quarry',
    subtitle: 'Raider Canyon Ridge',
    spawn: { x: -34, z: 14 },
    mapPos: { x: -64, z: -26 },
    bounds: (x, z) => x <= -22 && z < 48 && z > -80,
  },
  {
    id: 'keep',
    name: 'Cinder Keep Ruins',
    subtitle: "Warden Skarn's Summit",
    spawn: { x: 0, z: -64 },
    mapPos: { x: 0, z: -116 },
    bounds: (x, z) => z <= -62 && x > -54 && x < 54,
  },
];

export const RELICS = [
  {
    id: 'hearthstone',
    name: 'The Hearthstone',
    region: 'pines',
    x: 80, z: 12,
    guardianId: 'alpha_fang',
    desc: 'Warm heart of the old creek shrine, stolen by the Timberfang pack.',
  },
  {
    id: 'quarry_brand',
    name: 'The Quarry Brand',
    region: 'quarry',
    x: -76, z: -44,
    guardianId: 'raider_captain',
    desc: 'Forged iron seal of the Ironcrag ridge, claimed by the Ironjaw raiders.',
  },
  {
    id: 'cinder_crown',
    name: 'The Cinder Crown',
    region: 'keep',
    x: 0, z: -126,
    guardianId: 'warden_skarn',
    desc: 'The ancient flame diadem guarded atop Cinder Keep by Warden Skarn.',
  },
];

export const WEAPON_TIERS = [
  { tier: 0, reqBeacon: 0, name: 'Frontier Shortsword', dmg: 22, gold: 0,   shards: 0, scale: 1.00, tint: 0xdbe6f2, glow: 0x000000 },
  { tier: 1, reqBeacon: 0, name: 'Tempered Steel Blade', dmg: 31, gold: 45,  shards: 1, scale: 1.08, tint: 0xeef6ff, glow: 0x1c2838 },
  { tier: 2, reqBeacon: 1, name: 'Ember-Forged Claymore', dmg: 42, gold: 95,  shards: 2, scale: 1.15, tint: 0xffd2a0, glow: 0x5c2408 },
  { tier: 3, reqBeacon: 2, name: 'Hearthfire Greatsword', dmg: 54, gold: 160, shards: 3, scale: 1.22, tint: 0xffe4b8, glow: 0x99380c },
  { tier: 4, name: 'Champion Sunblade',    dmg: 62, gold: 0,   shards: 0, scale: 1.26, tint: 0xfff0b0, glow: 0xb86610, arenaReward: true, reqBeacon: 0, special: 'Won from Travis' },
];

export const ARMOR_TIERS = [
  { tier: 0, reqBeacon: 0, name: 'Traveler Tunic',      maxHp: 100, def: 0,  gold: 0,   shards: 0 },
  { tier: 1, reqBeacon: 0, name: 'Riveted Leather Coat', maxHp: 125, def: 3,  gold: 40,  shards: 1 },
  { tier: 2, reqBeacon: 1, name: 'Ironcrag Brigandine', maxHp: 155, def: 6,  gold: 90,  shards: 2 },
  { tier: 3, reqBeacon: 2, name: 'Cinderplate Mail',    maxHp: 190, def: 10, gold: 150, shards: 3 },
];

export const VAULT_ITEMS = [
  { id: 'flask_pouch', name: 'Reinforced Flask Belt', desc: '+2 Max Healing Flasks (3 → 5)', gold: 55, reqBeacon: 0 },
  { id: 'swift_boots', name: 'Trailrunner Boots',     desc: '+16% Move Speed & Faster Roll',  gold: 75, reqBeacon: 1 },
  { id: 'ember_charm', name: 'Hearthfire Talisman',   desc: '+20% Crit Chance on 3rd Combo Hit', gold: 110, reqBeacon: 2 },
];

export const BOUNTIES = [
  { id: 'b_wolves',  title: 'Pinecrest Pack Hunt',   desc: 'Defeat 3 Timberfang Wolves in Pinecrest Woods', targetType: 'wolf',   need: 3, gold: 55, shards: 1 },
  { id: 'b_raiders', title: 'Clear Ironcrag Camp',   desc: 'Defeat 3 Ironjaw Raiders in Ironcrag Quarry',   targetType: 'raider', need: 3, gold: 75, shards: 1 },
  { id: 'b_boss',    title: 'Fall of Warden Skarn',  desc: 'Defeat Warden Skarn atop Cinder Keep Ruins',    targetType: 'boss',   need: 1, gold: 140, shards: 2 },
];

// Spacious village layout — every NPC has a natural, role-specific animated stance (ZERO A-poses)
export const NPCS = [
  {
    id: 'ed',
    name: 'Ed',
    role: 'Master Blacksmith',
    stance: 'smith',
    portrait: '../art/faceed.webp',
    model: '../models/eddie.glb',
    x: -13.2, z: 73.8, rotY: 0.95, height: 1.84,
    line: "Bring me gold and Ember Shards, Ash. I'll put real bite into your blade and mail.",
    action: 'forge',
  },
  {
    id: 'leslie',
    name: 'Leslie',
    role: 'Apothecary & Healer',
    stance: 'warm',
    portrait: '../art/faceleslie.webp',
    model: '../models/leslie.glb',
    x: -16.8, z: 83.2, rotY: 1.15, height: 1.68,
    line: "You're bruised from the trail, Ash. Come warm up by the cottage — I'll patch you up and top off your flasks.",
    action: 'heal',
  },
  {
    id: 'mel',
    name: 'Mel',
    role: 'Ranger & Scoutmaster',
    stance: 'scout',
    portrait: '../art/facemel.webp',
    model: '../models/mel_villager.glb',
    x: 11.5, z: 71.0, rotY: -0.65, height: 1.72,
    line: "Timberfang packs crossed Pinecrest Creek east of the bridge, and raiders fortified Ironcrag Quarry. Check my bounty board.",
    action: 'bounty',
  },
  {
    id: 'charli',
    name: 'Charli',
    role: 'Outpost Quartermaster',
    stance: 'warm',
    portrait: '../art/facecharli.webp',
    model: '../models/charli.glb',
    x: 17.5, z: 84.0, rotY: -1.15, height: 1.70,
    line: "Every Ember Relic you bring back unlocks rarer supplies from the Outpost Hall vault.",
    action: 'vault',
  },
  {
    id: 'travis',
    name: 'Travis',
    role: 'Arena Sparring Master',
    stance: 'brawler',
    portrait: './art/facetravis.webp',
    model: '../models/travis_ogre.glb',
    x: 48.0, z: 72.0, rotY: -1.45, height: 2.08,
    line: "Think your footwork's sharp enough for Cinder Keep? Step into the ring and beat me — the Champion Sunblade is yours.",
    action: 'arena',
  },
  {
    id: 'aaron',
    name: 'Aaron',
    role: 'Beacon Watchman',
    stance: 'relaxed',
    portrait: '../art/faceaaron.webp',
    model: '../models/aaron.glb',
    x: -3.2, z: 81.8, rotY: 0.45, height: 1.82,
    line: "The Great Beacon's cold without its three Ember Relics. Bring them back to the brazier and watch the valley wake up.",
    action: 'beacon',
  },
];

// Enemies spaced naturally across the 260m x 300m valley
// Wolves use true 51-bone quadruped rig (fox.glb scaled & tinted as Timberfang Wolves)
// Warden Skarn uses rigged 24-bone warlord skeleton with volcanic armor, crown & flaming greatsword
export const ENEMY_SPAWNS = [
  // Pinecrest Creek & Woods (East) — True Four-Legged Timberfang Wolves
  { id: 'wolf_1',     type: 'wolf',   name: 'Timberfang Scout',  region: 'pines',  model: '../models/fox.glb', isWolfVariant: true, x: 46,  z: 36,  hp: 58,  dmg: 11, speed: 4.5, range: 2.3, height: 1.08, gold: 14, shardChance: 0.30 },
  { id: 'wolf_2',     type: 'wolf',   name: 'Timberfang Runner', region: 'pines',  model: '../models/fox.glb', isWolfVariant: true, x: 58,  z: 24,  hp: 64,  dmg: 12, speed: 4.7, range: 2.3, height: 1.12, gold: 15, shardChance: 0.35 },
  { id: 'wolf_3',     type: 'wolf',   name: 'Timberfang Howler', region: 'pines',  model: '../models/fox.glb', isWolfVariant: true, x: 68,  z: 4,   hp: 68,  dmg: 13, speed: 4.5, range: 2.4, height: 1.16, gold: 17, shardChance: 0.40 },
  { id: 'alpha_fang', type: 'wolf',   name: 'Alpha Fang',        region: 'pines',  model: '../models/fox.glb', isWolfVariant: true, x: 76,  z: 14,  hp: 140, dmg: 17, speed: 4.9, range: 2.7, height: 1.40, gold: 42, shardChance: 1.0,  isBoss: true },

  // Ironcrag Quarry & Raider Camp (Northwest)
  { id: 'raider_1',       type: 'raider', name: 'Ironjaw Scout',     region: 'quarry', model: '../models/goblin_scavenger.glb', stance: 'raider', x: -38, z: 4,   hp: 74,  dmg: 14, speed: 4.1, range: 2.3, height: 1.56, gold: 17, shardChance: 0.30 },
  { id: 'raider_2',       type: 'raider', name: 'Ironjaw Cutthroat', region: 'quarry', model: '../models/goblin_scavenger.glb', stance: 'raider', x: -52, z: -16, hp: 82,  dmg: 15, speed: 4.2, range: 2.4, height: 1.62, gold: 19, shardChance: 0.35 },
  { id: 'raider_3',       type: 'raider', name: 'Ironjaw Raider',    region: 'quarry', model: '../models/goblin_scavenger.glb', stance: 'raider', x: -64, z: -28, hp: 86,  dmg: 16, speed: 4.2, range: 2.4, height: 1.65, gold: 20, shardChance: 0.40 },
  { id: 'raider_captain', type: 'raider', name: 'Raider Captain',    region: 'quarry', model: '../models/goblin_spearman.glb',  stance: 'raider', x: -72, z: -40, hp: 190, dmg: 21, speed: 4.3, range: 2.9, height: 2.02, gold: 56, shardChance: 1.0,  isBoss: true },

  // Cinder Keep Ruins (Far North Summit)
  { id: 'keep_guard_1', type: 'raider', name: 'Cinder Guard',  region: 'keep', model: '../models/goblin_scavenger.glb', stance: 'raider', x: -8, z: -76, hp: 105, dmg: 18, speed: 4.1, range: 2.5, height: 1.74, gold: 25, shardChance: 0.45 },
  { id: 'keep_guard_2', type: 'raider', name: 'Cinder Guard',  region: 'keep', model: '../models/goblin_scavenger.glb', stance: 'raider', x: 8,  z: -76, hp: 105, dmg: 18, speed: 4.1, range: 2.5, height: 1.74, gold: 25, shardChance: 0.45 },
  { id: 'warden_skarn', type: 'boss',   name: 'Warden Skarn',  region: 'keep', model: '../models/goblin_spearman.glb',  stance: 'boss',   isWardenBoss: true, x: 0, z: -115, hp: 310, dmg: 25, speed: 3.9, range: 3.4, height: 2.85, gold: 100, shardChance: 1.0, isBoss: true, portrait: '../art/facegrokthar.webp' },
];
