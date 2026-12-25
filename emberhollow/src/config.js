export const VERSION = '20261225e-eh1';
export const SAVE_KEY = 'emberhollow.save.v1';

export const WORLD = {
  minX: -74,
  maxX: 74,
  minZ: -112,
  maxZ: 88,
};

export const DIFFICULTIES = {
  squire: { label: 'Squire', enemyHp: 0.78, enemyDmg: 0.65, goldMult: 1.0, showRings: true },
  normal: { label: 'Normal', enemyHp: 1.0, enemyDmg: 1.0, goldMult: 1.0, showRings: false },
  hero:   { label: 'Hero',   enemyHp: 1.32, enemyDmg: 1.35, goldMult: 1.35, showRings: false },
};

export const REGIONS = [
  {
    id: 'outpost',
    name: 'Emberhollow Outpost',
    subtitle: 'Family Hub · Great Beacon',
    spawn: { x: 0, z: 65 },
    mapPos: { x: 0, z: 58 },
    bounds: { minX: -32, maxX: 32, minZ: 30, maxZ: 86 },
  },
  {
    id: 'pines',
    name: 'Whispering Pines',
    subtitle: 'East Woods · Hearthstone Relic',
    spawn: { x: 32, z: 40 },
    mapPos: { x: 48, z: 22 },
    bounds: { minX: 20, maxX: 74, minZ: -8, maxZ: 56 },
  },
  {
    id: 'quarry',
    name: 'Sunken Stone Quarry',
    subtitle: 'Northwest Basin · Quarry Brand Relic',
    spawn: { x: -24, z: 4 },
    mapPos: { x: -42, z: -22 },
    bounds: { minX: -74, maxX: -12, minZ: -52, maxZ: 24 },
  },
  {
    id: 'keep',
    name: 'Cinder Keep Ruins',
    subtitle: 'North Summit · Warden Skarn',
    spawn: { x: 0, z: -56 },
    mapPos: { x: 0, z: -86 },
    bounds: { minX: -32, maxX: 32, minZ: -112, maxZ: -52 },
  },
];

export const RELICS = [
  {
    id: 'hearthstone',
    name: 'The Hearthstone',
    region: 'pines',
    x: 56,
    z: 12,
    color: 0xff8c38,
    guardianId: 'alpha_fang',
  },
  {
    id: 'quarry_brand',
    name: 'The Quarry Brand',
    region: 'quarry',
    x: -48,
    z: -32,
    color: 0xffb84d,
    guardianId: 'raider_captain',
  },
  {
    id: 'cinder_crown',
    name: 'The Cinder Crown',
    region: 'keep',
    x: 0,
    z: -98,
    color: 0xff5a2a,
    guardianId: 'warden_skarn',
  },
];

export const WEAPON_TIERS = [
  { tier: 0, name: 'Iron Shortsword',      dmg: 18, color: 0xcfd6de, emissive: 0x000000, scale: 1.0,  gold: 0,   shards: 0, reqBeacon: 0 },
  { tier: 1, name: 'Ember-Tempered Blade', dmg: 26, color: 0xe8d5b5, emissive: 0x6b2808, scale: 1.08, gold: 35,  shards: 1, reqBeacon: 0 },
  { tier: 2, name: 'Quarry Greatsword',    dmg: 36, color: 0xf4cf84, emissive: 0x9e3b0c, scale: 1.16, gold: 75,  shards: 2, reqBeacon: 1 },
  { tier: 3, name: 'Cindersteel Broadsword', dmg: 48, color: 0xffdf99, emissive: 0xd95318, scale: 1.24, gold: 130, shards: 3, reqBeacon: 2 },
  { tier: 4, name: 'Champion Sunblade',    dmg: 60, color: 0xfff0b5, emissive: 0xff7b24, scale: 1.30, gold: 0,   shards: 0, reqBeacon: 0, arenaReward: true },
];

export const ARMOR_TIERS = [
  { tier: 0, name: 'Frontier Tunic',    maxHp: 100, def: 0,  gold: 0,   shards: 0, reqBeacon: 0 },
  { tier: 1, name: 'Riveted Leather',   maxHp: 130, def: 4,  gold: 30,  shards: 1, reqBeacon: 0 },
  { tier: 2, name: 'Quarry Plate',      maxHp: 165, def: 9,  gold: 70,  shards: 2, reqBeacon: 1 },
  { tier: 3, name: 'Beacon Vanguard',   maxHp: 210, def: 15, gold: 120, shards: 3, reqBeacon: 2 },
];

export const VAULT_ITEMS = [
  { id: 'ember_ring',    slot: 'ring',  name: 'Emberband Ring',      desc: '+6 Attack Damage',          gold: 40,  reqBeacon: 0, bonus: { dmg: 6 } },
  { id: 'cinder_charm',  slot: 'charm', name: 'Heartfire Charm',     desc: '+25 Max HP & +15% Flask',   gold: 55,  reqBeacon: 0, bonus: { maxHp: 25, flaskHeal: 0.15 } },
  { id: 'strider_boots', slot: 'boots', name: 'Wildstrider Boots',   desc: '+14% Move Speed & Faster Roll', gold: 65, reqBeacon: 1, bonus: { speed: 0.14, rollCd: -0.1 } },
  { id: 'extra_flask_1', slot: 'flask', name: 'Apothecary Satchel I', desc: '+1 Max Healing Flask (4)', gold: 45,  reqBeacon: 0, bonus: { maxFlasks: 1 } },
  { id: 'extra_flask_2', slot: 'flask', name: 'Apothecary Satchel II', desc: '+1 Max Healing Flask (5)', gold: 90, reqBeacon: 1, bonus: { maxFlasks: 1 } },
  { id: 'sun_ring',      slot: 'ring',  name: 'Sunforge Signet',     desc: '+12 Attack Damage',         gold: 110, reqBeacon: 2, bonus: { dmg: 12 } },
];

export const BOUNTIES = [
  { id: 'hunt_wolves',  title: 'Timber Wolf Pack',    desc: 'Slay 4 Shadow Wolves in Whispering Pines',   targetType: 'wolf',   goal: 4, rewardGold: 45, rewardShards: 1 },
  { id: 'smash_crates', title: 'Raider Supply Run',   desc: 'Smash 5 Raider Supply Crates in the wilds',  targetType: 'crate',  goal: 5, rewardGold: 40, rewardShards: 1 },
  { id: 'clear_quarry', title: 'Quarry Raiders',      desc: 'Defeat 4 Ironjaw Raiders in Sunken Quarry',  targetType: 'raider', goal: 4, rewardGold: 65, rewardShards: 2 },
];

export const NPCS = [
  {
    id: 'ed',
    name: 'Ed',
    role: 'Master Blacksmith',
    portrait: '../art/faceed.webp',
    model: '../models/eddie.glb',
    x: -11.5,
    z: 56.5,
    rotY: 1.35,
    height: 1.82,
    line: '"Give me Gold and Ember Shards, Ash — I’ll put real bite into your steel."',
    action: 'forge',
  },
  {
    id: 'leslie',
    name: 'Leslie',
    role: 'Hearth Healer & Apothecary',
    portrait: '../art/faceleslie.webp',
    model: '../models/leslie.glb',
    x: 11.5,
    z: 57.5,
    rotY: -1.4,
    height: 1.72,
    line: '"Stand still a second, Ash. Fresh bandages and full flasks — no charge for family."',
    action: 'healer',
  },
  {
    id: 'mel',
    name: 'Mel',
    role: 'Cinderwilds Ranger & Scout',
    portrait: '../art/facemel.webp',
    model: '../models/mel_villager.glb',
    x: -3.6,
    z: 36.2,
    rotY: 0.25,
    height: 1.74,
    line: '"Three Ember Relics out there: east in the Pines, northwest in the Quarry, and north at Cinder Keep."',
    action: 'bounties',
  },
  {
    id: 'charli',
    name: 'Charli',
    role: 'Quartermaster & Vault Keeper',
    portrait: '../art/facecharli.webp',
    model: '../models/charli.glb',
    x: 11.2,
    z: 45.2,
    rotY: -1.9,
    height: 1.72,
    line: '"Rings, boots, and extra flask satchels. Relight the Beacon and I’ll open the top shelf."',
    action: 'vault',
  },
  {
    id: 'travis',
    name: 'Travis',
    role: 'Outpost Arena Master',
    portrait: './art/facetravis.webp',
    model: '../models/travis_ogre.glb',
    x: -17.5,
    z: 42.5,
    rotY: 1.2,
    height: 2.05,
    line: '"Step in the ring, Ash. Roll through my swings and earn the Champion Sunblade!"',
    action: 'arena',
  },
  {
    id: 'aaron',
    name: 'Aaron',
    role: 'Beacon Watchman',
    portrait: '../art/faceaaron.webp',
    model: '../models/aaron.glb',
    x: 3.1,
    z: 56.8,
    rotY: -0.65,
    height: 1.80,
    line: '"Bring every Ember Relic back to this brazier. When all three burn, Emberhollow stands bright again."',
    action: 'beacon',
  },
];

export const ENEMY_SPAWNS = [
  // Whispering Pines (East)
  { id: 'wolf_1',     type: 'wolf',   name: 'Shadow Wolf',      region: 'pines',  model: '../models/timberfang_wolf.glb', x: 35,  z: 34,  hp: 58,  dmg: 11, speed: 4.5, range: 2.2, height: 1.15, gold: 12, shardChance: 0.25 },
  { id: 'wolf_2',     type: 'wolf',   name: 'Shadow Wolf',      region: 'pines',  model: '../models/timberfang_wolf.glb', x: 43,  z: 27,  hp: 58,  dmg: 11, speed: 4.6, range: 2.2, height: 1.15, gold: 12, shardChance: 0.25 },
  { id: 'wolf_3',     type: 'wolf',   name: 'Shadow Wolf',      region: 'pines',  model: '../models/timberfang_wolf.glb', x: 50,  z: 22,  hp: 62,  dmg: 12, speed: 4.6, range: 2.2, height: 1.15, gold: 14, shardChance: 0.30 },
  { id: 'wolf_4',     type: 'wolf',   name: 'Timber Stalker',   region: 'pines',  model: '../models/timberfang_wolf.glb', x: 47,  z: 14,  hp: 66,  dmg: 13, speed: 4.7, range: 2.3, height: 1.22, gold: 15, shardChance: 0.35 },
  { id: 'alpha_fang', type: 'wolf',   name: 'Alpha Fang',       region: 'pines',  model: '../models/timberfang_wolf.glb', x: 54,  z: 15,  hp: 135, dmg: 17, speed: 4.9, range: 2.6, height: 1.52, gold: 38, shardChance: 1.0,  isBoss: true },

  // Sunken Stone Quarry (Northwest)
  { id: 'raider_1',       type: 'raider', name: 'Ironjaw Scout',    region: 'quarry', model: '../models/goblin_scavenger.glb', x: -20, z: 7,   hp: 74,  dmg: 14, speed: 4.1, range: 2.3, height: 1.55, gold: 16, shardChance: 0.30 },
  { id: 'raider_2',       type: 'raider', name: 'Ironjaw Spearman', region: 'quarry', model: '../models/goblin_spearman.glb',  x: -31, z: -8,  hp: 86,  dmg: 16, speed: 4.0, range: 2.6, height: 1.65, gold: 18, shardChance: 0.35 },
  { id: 'raider_3',       type: 'raider', name: 'Ironjaw Scout',    region: 'quarry', model: '../models/goblin_scavenger.glb', x: -42, z: -18, hp: 78,  dmg: 15, speed: 4.2, range: 2.3, height: 1.55, gold: 16, shardChance: 0.35 },
  { id: 'raider_captain', type: 'raider', name: 'Raider Captain',   region: 'quarry', model: '../models/goblin_spearman.glb',  x: -46, z: -31, hp: 185, dmg: 21, speed: 4.3, range: 2.9, height: 1.98, gold: 52, shardChance: 1.0,  isBoss: true },

  // Cinder Keep Ruins (Far North Summit)
  { id: 'keep_guard_1', type: 'raider', name: 'Cinder Guard',  region: 'keep', model: '../models/goblin_spearman.glb', x: -6, z: -50, hp: 105, dmg: 18, speed: 4.1, range: 2.6, height: 1.72, gold: 24, shardChance: 0.45 },
  { id: 'keep_guard_2', type: 'raider', name: 'Cinder Guard',  region: 'keep', model: '../models/goblin_spearman.glb', x: 6,  z: -50, hp: 105, dmg: 18, speed: 4.1, range: 2.6, height: 1.72, gold: 24, shardChance: 0.45 },
  { id: 'warden_skarn', type: 'boss',   name: 'Warden Skarn',  region: 'keep', model: '../models/grokthar.glb',        x: 0,  z: -86, hp: 310, dmg: 25, speed: 3.9, range: 3.3, height: 2.65, gold: 95, shardChance: 1.0,  isBoss: true, portrait: '../art/facegrokthar.webp' },
];
