// Emberhollow v5 — Core Configuration, 3 Playable Levels, 10-Slot Gear Catalog, 12 Missions & XP Leveling
export const VERSION = '20261225i-eh5';
export const SAVE_KEY = 'emberhollow_save_v5';

export const WORLD_BOUNDS = { minX: -124, maxX: 124, minZ: -146, maxZ: 134 };

export const DIFFICULTIES = {
  squire: { label: 'Squire', enemyDmg: 0.65, enemyHp: 0.80, showTelegraph: true,  iFrameBonus: 0.14, xpMult: 1.0 },
  normal: { label: 'Normal', enemyDmg: 1.00, enemyHp: 1.00, showTelegraph: false, iFrameBonus: 0.00, xpMult: 1.0 },
  hero:   { label: 'Hero',   enemyDmg: 1.38, enemyHp: 1.28, showTelegraph: false, iFrameBonus: -0.04, xpMult: 1.25 },
};

// Hero XP & Leveling (Levels 1 -> 20)
export const MAX_HERO_LEVEL = 20;
export function xpForLevel(lvl) {
  if (lvl <= 1) return 0;
  return Math.round(70 * Math.pow(lvl - 1, 1.38) + (lvl - 1) * 35);
}
export function xpToNextLevel(lvl) {
  if (lvl >= MAX_HERO_LEVEL) return 999999;
  return xpForLevel(lvl + 1) - xpForLevel(lvl);
}

// 3 Playable Realms / Levels
export const LEVELS = [
  {
    id: 'level1',
    num: 1,
    name: 'Cinderwilds Valley',
    shortName: 'L1 · Cinderwilds',
    subtitle: 'Golden-Hour Frontier & Outpost',
    recLevel: 'Lv 1–6',
    spawn: { x: 0, z: 95 },
    regions: [
      { id: 'outpost', name: 'Emberhollow Village', subtitle: 'Safe Frontier Terrace', spawn: { x: 0, z: 95 }, mapPos: { x: 0, z: 88 }, bounds: (x, z) => z >= 56 && x > -52 && x < 54 },
      { id: 'pines',   name: 'Pinecrest Creek & Woods', subtitle: 'Wolf-Haunted Timberlands', spawn: { x: 34, z: 45 }, mapPos: { x: 68, z: 18 }, bounds: (x, z) => x >= 24 && z < 60 && z > -36 },
      { id: 'quarry',  name: 'Ironcrag Quarry', subtitle: 'Raider Canyon Ridge', spawn: { x: -34, z: 14 }, mapPos: { x: -64, z: -26 }, bounds: (x, z) => x <= -22 && z < 48 && z > -80 },
      { id: 'keep',    name: 'Cinder Keep Ruins', subtitle: "Warden Skarn's Summit", spawn: { x: 0, z: -64 }, mapPos: { x: 0, z: -116 }, bounds: (x, z) => z <= -62 && x > -54 && x < 54 },
    ],
  },
  {
    id: 'level2',
    num: 2,
    name: 'Blackfen Marsh',
    shortName: 'L2 · Blackfen Marsh',
    subtitle: 'Twilight Boardwalks & Sunken Abbey',
    recLevel: 'Lv 6–12',
    spawn: { x: 0, z: 96 },
    regions: [
      { id: 'marsh_landing', name: 'Blackfen Landing', subtitle: 'Misty Outpost Dock', spawn: { x: 0, z: 96 }, mapPos: { x: 0, z: 90 }, bounds: (x, z) => z >= 52 },
      { id: 'boardwalks',    name: 'Sunken Boardwalks', subtitle: 'Bog Stalker Fens', spawn: { x: 0, z: 18 }, mapPos: { x: 0, z: 18 }, bounds: (x, z) => z < 52 && z > -48 },
      { id: 'abbey',         name: 'Sunken Abbey Sanctum', subtitle: "Abbey Warden Morvath's Crypt", spawn: { x: 0, z: -64 }, mapPos: { x: 0, z: -102 }, bounds: (x, z) => z <= -48 },
    ],
  },
  {
    id: 'level3',
    num: 3,
    name: 'Obsidian Caldera',
    shortName: 'L3 · Obsidian Caldera',
    subtitle: 'Volcanic Ridges & Ashen Citadel',
    recLevel: 'Lv 12–20',
    spawn: { x: 0, z: 96 },
    regions: [
      { id: 'basalt_ridge',  name: 'Basalt Ridge Camp', subtitle: 'Volcanic Staging Point', spawn: { x: 0, z: 96 }, mapPos: { x: 0, z: 90 }, bounds: (x, z) => z >= 52 },
      { id: 'obsidian_gate', name: 'Obsidian Causeway', subtitle: 'Lava Channels & Cinder Knights', spawn: { x: 0, z: 12 }, mapPos: { x: 0, z: 12 }, bounds: (x, z) => z < 52 && z > -50 },
      { id: 'ashen_throne',  name: 'The Ashen Citadel', subtitle: "The Ashen Sovereign's Throne", spawn: { x: 0, z: -66 }, mapPos: { x: 0, z: -106 }, bounds: (x, z) => z <= -50 },
    ],
  },
];

export const REGIONS = LEVELS[0].regions;

export function getLevelConfig(levelId) {
  return LEVELS.find(l => l.id === levelId) || LEVELS[0];
}

export const RELICS = [
  { id: 'hearthstone',  name: 'The Hearthstone',  region: 'pines',  x: 80,  z: 12,   guardianId: 'alpha_fang',     desc: 'Warm heart of the old creek shrine, stolen by the Timberfang pack.' },
  { id: 'quarry_brand', name: 'The Quarry Brand', region: 'quarry', x: -76, z: -44,  guardianId: 'raider_captain', desc: 'Forged iron seal of the Ironcrag ridge, claimed by Raider Captain Krell.' },
  { id: 'cinder_crown', name: 'The Cinder Crown', region: 'keep',   x: 0,   z: -126, guardianId: 'warden_skarn',   desc: 'The ancient flame diadem guarded atop Cinder Keep by Warden Skarn.' },
];

// 10-Slot Diablo Paper-Doll Equipment Slots
export const EQUIP_SLOTS = [
  { id: 'head',    label: 'Head',     col: 'left',  icon: 'helm' },
  { id: 'weapon',  label: 'Weapon',   col: 'left',  icon: 'sword', hasSwap: true },
  { id: 'hands',   label: 'Hands',    col: 'left',  icon: 'gauntlet' },
  { id: 'ring1',   label: 'Ring I',   col: 'left',  icon: 'ring', accepts: 'ring' },
  { id: 'legs',    label: 'Legs',     col: 'left',  icon: 'greaves' },
  { id: 'amulet',  label: 'Amulet',   col: 'right', icon: 'amulet' },
  { id: 'offhand', label: 'Off-Hand', col: 'right', icon: 'shield' },
  { id: 'chest',   label: 'Chest',    col: 'right', icon: 'armor' },
  { id: 'ring2',   label: 'Ring II',  col: 'right', icon: 'ring', accepts: 'ring' },
  { id: 'feet',    label: 'Feet',     col: 'right', icon: 'boots' },
];

export const RARITY_META = {
  standard:  { label: 'Standard',  color: '#b8a995', border: '#7b6c5a', bg: 'rgba(62,50,38,0.65)',   rank: 1 },
  rare:      { label: 'Rare',      color: '#6ec4ff', border: '#3c8fe6', bg: 'rgba(22,56,96,0.68)',   rank: 2 },
  mythical:  { label: 'Mythical',  color: '#d88aff', border: '#a34de8', bg: 'rgba(66,24,96,0.70)',   rank: 3 },
  legendary: { label: 'Legendary', color: '#ffd966', border: '#f0a828', bg: 'rgba(104,64,14,0.74)',  rank: 4 },
};

// Curated 34-Item Progression Catalog (Standard -> Rare -> Mythical -> Legendary)
// Starter gear only at beginning; higher tiers earned via quests, chests, bosses, Ed's Forge & Charli's Vault
export const GEAR_ITEMS = {
  // === WEAPONS ===
  frontier_shortsword: {
    id: 'frontier_shortsword', name: 'Frontier Shortsword', slot: 'weapon', tab: 'gear', rarity: 'standard', icon: 'sword',
    atk: 16, def: 0, hp: 0, crit: 2, speed: 0, price: 0, shards: 0, source: 'Starter',
    desc: 'Reliable ash-wrapped iron shortsword issued to Emberhollow rangers.',
    visual: { scale: 1.0, tint: 0xdbe6f2, glow: 0x000000, glowInt: 0.05 },
  },
  woodsman_cleaver: {
    id: 'woodsman_cleaver', name: 'Woodsman Handblade', slot: 'weapon', tab: 'gear', rarity: 'standard', icon: 'axe',
    atk: 18, def: 0, hp: 5, crit: 4, speed: 0, price: 30, shards: 0, source: 'Starter Pack / Chest',
    desc: 'Short frontier camp blade — great backup in Weapon Slot II.',
    visual: { scale: 0.96, tint: 0xc9c2b8, glow: 0x1a1410, glowInt: 0.06 },
  },
  tempered_steel_blade: {
    id: 'tempered_steel_blade', name: 'Tempered Steel Blade', slot: 'weapon', tab: 'gear', rarity: 'standard', icon: 'sword',
    atk: 24, def: 0, hp: 0, crit: 4, speed: 0, price: 50, shards: 1, forgeOrder: 1, source: "Ed's Forge",
    desc: 'Quenched in Pinecrest water by Ed for a clean edge.',
    visual: { scale: 1.07, tint: 0xeef6ff, glow: 0x1c2838, glowInt: 0.10 },
  },
  embersteel_blade: {
    id: 'embersteel_blade', name: 'Embersteel Blade', slot: 'weapon', tab: 'gear', rarity: 'rare', icon: 'sword',
    atk: 32, def: 1, hp: 10, crit: 7, speed: 0, price: 95, shards: 2, forgeOrder: 2, source: "Ed's Ingots Mission / Forge",
    desc: 'Forged from recovered Ironcrag ingots; glows with hearthfire along the fuller.',
    visual: { scale: 1.13, tint: 0xffd2a0, glow: 0x7c2d08, glowInt: 0.45 },
  },
  marshbane_edge: {
    id: 'marshbane_edge', name: 'Marshbane Longblade', slot: 'weapon', tab: 'gear', rarity: 'rare', icon: 'sword',
    atk: 38, def: 2, hp: 15, crit: 9, speed: 0, price: 135, shards: 2, source: 'Blackfen Marsh Chest / Drop',
    desc: 'Silver-inlaid abbey sword etched to cleave bog beasts.',
    visual: { scale: 1.16, tint: 0xbef5e0, glow: 0x186e54, glowInt: 0.48 },
  },
  champion_sunblade: {
    id: 'champion_sunblade', name: 'Champion Sunblade', slot: 'weapon', tab: 'gear', rarity: 'mythical', icon: 'sword',
    atk: 48, def: 2, hp: 20, crit: 12, speed: 0, price: 0, shards: 0, source: "Travis's Arena Trial",
    desc: 'Masterwork gilded greatsword awarded for besting Travis in the ring.',
    visual: { scale: 1.22, tint: 0xfff0b0, glow: 0xb86610, glowInt: 0.62 },
  },
  abbey_reaver: {
    id: 'abbey_reaver', name: "Morvath's Spectral Edge", slot: 'weapon', tab: 'gear', rarity: 'mythical', icon: 'sword',
    atk: 54, def: 3, hp: 25, crit: 14, speed: 0, price: 0, shards: 0, source: 'Abbey Warden Morvath (L2 Boss)',
    desc: 'Crowned with cold emerald flame from the Sunken Abbey.',
    visual: { scale: 1.25, tint: 0xaefce0, glow: 0x10a86e, glowInt: 0.72 },
  },
  sovereign_blade: {
    id: 'sovereign_blade', name: "Ashen Sovereign's Blade", slot: 'weapon', tab: 'gear', rarity: 'legendary', icon: 'sword',
    atk: 72, def: 5, hp: 40, crit: 18, speed: 0, price: 0, shards: 0, source: 'The Ashen Sovereign (L3 Boss)',
    desc: 'Volcanic obsidian greatsword pulsing with living caldera fire.',
    visual: { scale: 1.30, tint: 0xffd788, glow: 0xff4500, glowInt: 0.92 },
  },

  // === OFF-HAND / SHIELDS ===
  militia_buckler: {
    id: 'militia_buckler', name: 'Militia Buckler', slot: 'offhand', tab: 'gear', rarity: 'standard', icon: 'shield',
    atk: 0, def: 3, hp: 10, crit: 0, speed: 0, price: 0, shards: 0, source: 'Starter',
    desc: 'Oak-and-brass round buckler strapped to the left forearm.',
    visual: { bodyColor: 0x6b4324, rimColor: 0xcfa254, bossColor: 0xdcb466, scale: 1.0, glow: 0x000000 },
  },
  ironcrag_kite: {
    id: 'ironcrag_kite', name: 'Ironcrag Heater Shield', slot: 'offhand', tab: 'gear', rarity: 'rare', icon: 'shield',
    atk: 2, def: 7, hp: 22, crit: 0, speed: 0, price: 65, shards: 1, forgeOrder: 3, source: "Ed's Forge / Quarry Chest",
    desc: 'Riveted steel shield built to turn raider cleavers.',
    visual: { bodyColor: 0x4b5868, rimColor: 0xaac4e0, bossColor: 0x5ea2ff, scale: 1.16, glow: 0x1a385c },
  },
  abbey_aegis: {
    id: 'abbey_aegis', name: 'Sunken Abbey Aegis', slot: 'offhand', tab: 'gear', rarity: 'mythical', icon: 'shield',
    atk: 4, def: 12, hp: 38, crit: 2, speed: 0, price: 140, shards: 2, source: 'Blackfen Marsh Boss / Chest',
    desc: 'Sanctified bronze bulwark humming with emerald wards.',
    visual: { bodyColor: 0x264b42, rimColor: 0x7ef0c8, bossColor: 0x3ee8a8, scale: 1.24, glow: 0x146e52 },
  },
  caldera_bulwark: {
    id: 'caldera_bulwark', name: 'Obsidian Bulwark', slot: 'offhand', tab: 'gear', rarity: 'legendary', icon: 'shield',
    atk: 6, def: 18, hp: 55, crit: 4, speed: 0, price: 0, shards: 0, source: 'Obsidian Caldera Chest / Boss',
    desc: 'Forged from quenched magma-iron; radiates protective ember heat.',
    visual: { bodyColor: 0x231918, rimColor: 0xffb347, bossColor: 0xff5a1f, scale: 1.30, glow: 0xa82800 },
  },

  // === HEAD / HELMS ===
  scout_hood: {
    id: 'scout_hood', name: 'Frontier Leather Cap', slot: 'head', tab: 'gear', rarity: 'standard', icon: 'helm',
    atk: 0, def: 2, hp: 12, crit: 1, speed: 0, price: 35, shards: 0, source: 'Village / Trail Chest',
    desc: 'Hardened boiled-leather ranger cap.',
    visual: { style: 'cap', color: 0x5c3e26, accent: 0xb68a4c, glow: 0x000000 },
  },
  ironplate_helm: {
    id: 'ironplate_helm', name: 'Ironplate Helm', slot: 'head', tab: 'gear', rarity: 'rare', icon: 'helm',
    atk: 2, def: 6, hp: 24, crit: 2, speed: 0, price: 80, shards: 1, source: "Charli's Crates / Vault",
    desc: 'Steel vanguard helm with nose-guard and brass brow band.',
    visual: { style: 'knight', color: 0x6f7c8c, accent: 0x5ea2ff, glow: 0x102840 },
  },
  cinder_crown_helm: {
    id: 'cinder_crown_helm', name: 'Cinderplate Greathelm', slot: 'head', tab: 'gear', rarity: 'mythical', icon: 'helm',
    atk: 5, def: 10, hp: 40, crit: 5, speed: 0, price: 0, shards: 0, source: 'Warden Skarn / Elite Drop',
    desc: 'Crested dark-steel war helm forged in Cinder Keep.',
    visual: { style: 'crested', color: 0x3b353e, accent: 0xc068ff, glow: 0x5a1e8c },
  },
  sovereign_crown: {
    id: 'sovereign_crown', name: 'Crown of the Ashen Sovereign', slot: 'head', tab: 'gear', rarity: 'legendary', icon: 'helm',
    atk: 10, def: 15, hp: 65, crit: 8, speed: 0, price: 0, shards: 0, source: 'The Ashen Sovereign (L3 Boss)',
    desc: 'Radiant gold-and-obsidian diadem of the Caldera Throne.',
    visual: { style: 'crown', color: 0xffc84a, accent: 0xff5a1f, glow: 0xd94800 },
  },

  // === CHEST / ARMOR & CLOAK ===
  traveler_tunic: {
    id: 'traveler_tunic', name: 'Traveler Tunic', slot: 'chest', tab: 'gear', rarity: 'standard', icon: 'armor',
    atk: 0, def: 2, hp: 15, crit: 0, speed: 0, price: 0, shards: 0, source: 'Starter',
    desc: 'Sturdy wool-and-leather frontier coat.',
    visual: { pauldronColor: 0x6b4b32, trimColor: 0xa88658, cloakColor: 0x4b3b2c, showCloak: false, glow: 0x000000 },
  },
  rangers_cloak: {
    id: 'rangers_cloak', name: "Ranger's Waystone Cloak", slot: 'chest', tab: 'gear', rarity: 'rare', icon: 'armor',
    atk: 3, def: 6, hp: 35, crit: 3, speed: 0.06, price: 85, shards: 1, source: "Mel's Waystone Survey",
    desc: 'Forest-green mantle with riveted shoulder guards woven by Mel.',
    visual: { pauldronColor: 0x3b5c42, trimColor: 0xd6b064, cloakColor: 0x264830, showCloak: true, glow: 0x102818 },
  },
  cinderplate_mail: {
    id: 'cinderplate_mail', name: 'Cinderplate Mail', slot: 'chest', tab: 'gear', rarity: 'mythical', icon: 'armor',
    atk: 6, def: 13, hp: 65, crit: 4, speed: 0, price: 150, shards: 2, forgeOrder: 4, source: "Ed's Master Forge / L2 Boss",
    desc: 'Heavy forged shoulder plates and crimson-lined battle mantle.',
    visual: { pauldronColor: 0x4a3d4f, trimColor: 0xe096ff, cloakColor: 0x5c1824, showCloak: true, glow: 0x4a166e },
  },
  sovereign_plate: {
    id: 'sovereign_plate', name: 'Ashen Sovereign Mantle', slot: 'chest', tab: 'gear', rarity: 'legendary', icon: 'armor',
    atk: 12, def: 20, hp: 100, crit: 7, speed: 0.05, price: 0, shards: 0, source: 'Obsidian Caldera Boss / Chest',
    desc: 'Gilded obsidian pauldrons and blazing ember-hemmed war cloak.',
    visual: { pauldronColor: 0x2a1f1d, trimColor: 0xffc44d, cloakColor: 0x8f1d0e, showCloak: true, glow: 0xc23808 },
  },

  // === HANDS ===
  raider_bracers: {
    id: 'raider_bracers', name: 'Frontier Leather Gloves', slot: 'hands', tab: 'gear', rarity: 'standard', icon: 'gauntlet',
    atk: 2, def: 1, hp: 8, crit: 1, speed: 0, price: 28, shards: 0, source: 'Chest / Drop',
    desc: 'Supple grip gloves stitched for sword work.',
  },
  ironplate_gauntlets: {
    id: 'ironplate_gauntlets', name: 'Ironplate Gauntlets', slot: 'hands', tab: 'gear', rarity: 'rare', icon: 'gauntlet',
    atk: 5, def: 4, hp: 18, crit: 3, speed: 0, price: 70, shards: 1, source: "Charli's Crates / Vault",
    desc: 'Articulated steel gauntlets that add weight to every strike.',
  },
  caldera_grips: {
    id: 'caldera_grips', name: 'Emberfist Gauntlets', slot: 'hands', tab: 'gear', rarity: 'mythical', icon: 'gauntlet',
    atk: 10, def: 7, hp: 30, crit: 6, speed: 0, price: 0, shards: 0, source: 'L2/L3 Elite Drop',
    desc: 'Runed gauntlets radiating dry furnace heat.',
  },

  // === LEGS ===
  trail_greaves: {
    id: 'trail_greaves', name: 'Reinforced Trail Breeches', slot: 'legs', tab: 'gear', rarity: 'standard', icon: 'greaves',
    atk: 0, def: 2, hp: 15, crit: 0, speed: 0.03, price: 32, shards: 0, source: 'Chest / Vault',
    desc: 'Padded leather leggings built for steep ridge climbs.',
  },
  quarry_legplates: {
    id: 'quarry_legplates', name: 'Ironcrag Legplates', slot: 'legs', tab: 'gear', rarity: 'rare', icon: 'greaves',
    atk: 2, def: 6, hp: 30, crit: 1, speed: 0.04, price: 75, shards: 1, source: 'Quarry Crusher / Vault',
    desc: 'Heavy riveted cuisses salvaged from the Ironcrag ridge.',
  },
  abbey_tassets: {
    id: 'abbey_tassets', name: 'Sanctum Greaves', slot: 'legs', tab: 'gear', rarity: 'mythical', icon: 'greaves',
    atk: 4, def: 10, hp: 48, crit: 3, speed: 0.05, price: 0, shards: 0, source: 'Blackfen Marsh Chest',
    desc: 'Warded bronze leg armor that shrugs off bog venom.',
  },

  // === FEET ===
  trailrunner_boots: {
    id: 'trailrunner_boots', name: 'Trailrunner Boots', slot: 'feet', tab: 'gear', rarity: 'rare', icon: 'boots',
    atk: 1, def: 3, hp: 16, crit: 2, speed: 0.14, price: 65, shards: 0, vaultItem: true, source: "Charli's Vault",
    desc: '+14% Move Speed & lighter dodge rolls across rough terrain.',
  },
  cinderstride_boots: {
    id: 'cinderstride_boots', name: 'Cinderstride Sabatons', slot: 'feet', tab: 'gear', rarity: 'mythical', icon: 'boots',
    atk: 4, def: 7, hp: 30, crit: 4, speed: 0.18, price: 0, shards: 0, source: 'Obsidian Caldera Chest',
    desc: 'Ash-forged sabatons that leave faint sparks on basalt.',
  },

  // === AMULETS ===
  hearthfire_talisman: {
    id: 'hearthfire_talisman', name: 'Hearthfire Talisman', slot: 'amulet', tab: 'gear', rarity: 'rare', icon: 'amulet',
    atk: 5, def: 2, hp: 20, crit: 10, speed: 0, price: 95, shards: 1, vaultItem: true, source: "Charli's Vault",
    desc: 'Warm amber pendant that sharpens critical strikes (+10% Crit).',
  },
  sovereign_medallion: {
    id: 'sovereign_medallion', name: 'Caldera Heart Medallion', slot: 'amulet', tab: 'gear', rarity: 'legendary', icon: 'amulet',
    atk: 12, def: 6, hp: 45, crit: 14, speed: 0.05, price: 0, shards: 0, source: 'Obsidian Caldera Elite / Boss',
    desc: 'A living ember caged in gold; empowers every swing.',
  },

  // === RINGS ===
  wayfarer_ring: {
    id: 'wayfarer_ring', name: 'Wayfarer Band', slot: 'ring', tab: 'gear', rarity: 'rare', icon: 'ring',
    atk: 4, def: 2, hp: 18, crit: 5, speed: 0.04, price: 60, shards: 0, source: "Mel's Waystone Survey",
    desc: 'Engraved compass band worn by Cinderwilds scouts.',
  },
  wolfbone_signet: {
    id: 'wolfbone_signet', name: 'Timberfang Signet', slot: 'ring', tab: 'gear', rarity: 'rare', icon: 'ring',
    atk: 6, def: 1, hp: 14, crit: 7, speed: 0, price: 0, shards: 0, source: 'Timberfang Matriarch Bounty',
    desc: 'Carved fang signet pulsing with predator ferocity.',
  },
  ember_seal_ring: {
    id: 'ember_seal_ring', name: 'Seal of the Sunken Abbey', slot: 'ring', tab: 'gear', rarity: 'mythical', icon: 'ring',
    atk: 8, def: 5, hp: 32, crit: 8, speed: 0, price: 0, shards: 0, source: 'Blackfen Marsh Elite / Boss',
    desc: 'Ancient abbey signet set with a glowing emerald cabochon.',
  },

  // === SUPPLIES (Tab II) ===
  supply_flask: {
    id: 'supply_flask', name: 'Moonpetal Flask', slot: 'supply', tab: 'supplies', rarity: 'standard', icon: 'flask',
    healPct: 0.55, price: 20, shards: 0, source: 'Leslie / Chests',
    desc: 'Restores 55% of Max HP immediately when used.',
  },
  supply_ember_tonic: {
    id: 'supply_ember_tonic', name: 'Ember War Tonic', slot: 'supply', tab: 'supplies', rarity: 'rare', icon: 'tonic',
    healPct: 0.35, buffAtk: 10, buffDur: 30, price: 35, shards: 0, source: 'Chests / Charli',
    desc: 'Heals 35% HP and grants +10 ATK for 30 seconds.',
  },

  // === RELICS / TROPHIES (Tab III) ===
  relic_hearthstone:  { id: 'relic_hearthstone',  name: 'The Hearthstone',   slot: 'relic', tab: 'relics', rarity: 'legendary', icon: 'relic', desc: 'Ancient ember relic of Pinecrest Woods. Return to the Great Beacon.' },
  relic_quarry_brand: { id: 'relic_quarry_brand', name: 'The Quarry Brand',  slot: 'relic', tab: 'relics', rarity: 'legendary', icon: 'relic', desc: 'Forged iron relic of Ironcrag Quarry. Return to the Great Beacon.' },
  relic_cinder_crown: { id: 'relic_cinder_crown', name: 'The Cinder Crown',  slot: 'relic', tab: 'relics', rarity: 'legendary', icon: 'relic', desc: 'Flame diadem of Cinder Keep. Unlocks the Realm Gate to Blackfen Marsh.' },
};

// Backwards-compatible tier refs for Ed's Forge quick-buy & legacy helpers
export const WEAPON_TIERS = [
  { tier: 0, itemId: 'frontier_shortsword', name: 'Frontier Shortsword', dmg: 16, gold: 0, shards: 0 },
  { tier: 1, itemId: 'tempered_steel_blade', name: 'Tempered Steel Blade', dmg: 24, gold: 50, shards: 1 },
  { tier: 2, itemId: 'embersteel_blade', name: 'Embersteel Blade', dmg: 32, gold: 95, shards: 2 },
  { tier: 3, itemId: 'champion_sunblade', name: 'Champion Sunblade', dmg: 48, gold: 0, shards: 0 },
];

export const BOUNTIES = [
  { id: 'b_wolves',  title: 'Pinecrest Pack Hunt',   desc: 'Defeat 3 Timberfang Wolves in Pinecrest Woods', targetType: 'wolf',   need: 3, gold: 55, shards: 1, xp: 65 },
  { id: 'b_raiders', title: 'Clear Ironcrag Camp',   desc: 'Defeat 3 Ironjaw Raiders in Ironcrag Quarry',   targetType: 'raider', need: 3, gold: 75, shards: 1, xp: 85 },
  { id: 'b_boss',    title: 'Fall of Warden Skarn',  desc: 'Defeat Warden Skarn atop Cinder Keep Ruins',    targetType: 'boss',   need: 1, gold: 140, shards: 2, xp: 180 },
];

// NPCs per level
export const NPCS = [
  { id: 'ed',     level: 'level1', name: 'Ed',     role: 'Master Blacksmith',    stance: 'smith',   portrait: '../art/faceed.webp',     model: '../models/eddie.glb',        x: -13.2, z: 73.8, rotY: 0.95,  height: 1.84, line: "Bring me gold, Ember Shards, or my stolen ingots and I'll forge steel worthy of the Caldera.", action: 'forge' },
  { id: 'leslie', level: 'level1', name: 'Leslie', role: 'Apothecary & Healer',  stance: 'warm',    portrait: '../art/faceleslie.webp', model: '../models/leslie.glb',       x: -16.8, z: 83.2, rotY: 1.15,  height: 1.68, line: "Bring me 4 Moonpetal Herbs from the creek and marsh — I'll expand your flask belt to 5 and patch you right up.", action: 'heal' },
  { id: 'mel',    level: 'level1', name: 'Mel',    role: 'Ranger & Scoutmaster', stance: 'scout',   portrait: '../art/facemel.webp',    model: '../models/mel_villager.glb', x: 11.5,  z: 71.0, rotY: -0.65, height: 1.72, line: "Activate the 3 Frontier Waystones along the trails and check my bounty board for elite hunts.", action: 'bounty' },
  { id: 'charli', level: 'level1', name: 'Charli', role: 'Outpost Quartermaster',stance: 'warm',    portrait: '../art/facecharli.webp', model: '../models/charli.glb',       x: 17.5,  z: 84.0, rotY: -1.15, height: 1.70, line: "Recover our 3 smuggled supply chests on the frontier roads and check the Vault for rare gear.", action: 'vault' },
  { id: 'travis', level: 'level1', name: 'Travis', role: 'Arena Sparring Master',stance: 'brawler', portrait: './art/facetravis.webp',  model: '../models/travis_ogre.glb',  x: 48.0,  z: 72.0, rotY: -1.45, height: 2.08, line: "Step into the East Ring and best me — the Mythical Champion Sunblade is yours.", action: 'arena' },
  { id: 'aaron',  level: 'level1', name: 'Aaron',  role: 'Beacon Watchman',      stance: 'relaxed', portrait: '../art/faceaaron.webp',  model: '../models/aaron.glb',        x: -3.2,  z: 81.8, rotY: 0.45,  height: 1.82, line: "Clear the Creek Patrol at the North Bridge and restore the three Ember Relics to open the Realm Gate.", action: 'beacon' },

  // Level 2 — Blackfen Marsh Camp NPCs
  { id: 'mel_l2',    level: 'level2', name: 'Mel',    role: 'Marsh Scoutmaster',   stance: 'scout',   portrait: '../art/facemel.webp',    model: '../models/mel_villager.glb', x: -8.5, z: 86.0, rotY: 0.75,  height: 1.72, line: "Light both Marsh Braziers along the Sunken Boardwalks to weaken Morvath's veil over the Abbey.", action: 'bounty' },
  { id: 'leslie_l2', level: 'level2', name: 'Leslie', role: 'Field Apothecary',    stance: 'warm',    portrait: '../art/faceleslie.webp', model: '../models/leslie.glb',       x: 8.5,  z: 86.0, rotY: -0.75, height: 1.68, line: "The marsh air bites deep, Ash. Rest here anytime for full healing and fresh flasks.", action: 'heal' },

  // Level 3 — Obsidian Caldera Camp NPCs
  { id: 'ed_l3',     level: 'level3', name: 'Ed',     role: 'Caldera Field Smith', stance: 'smith',   portrait: '../art/faceed.webp',     model: '../models/eddie.glb',        x: -9.0, z: 85.0, rotY: 0.80,  height: 1.84, line: "My portable anvil's hot, Ash. Suit up before you cross the Obsidian Gate to face the Ashen Sovereign.", action: 'forge' },
  { id: 'aaron_l3',  level: 'level3', name: 'Aaron',  role: 'Citadel Watchman',    stance: 'relaxed', portrait: '../art/faceaaron.webp',  model: '../models/aaron.glb',        x: 9.0,  z: 85.0, rotY: -0.80, height: 1.82, line: "The Ashen Sovereign waits at the northern throne. Bring everything you've forged.", action: 'heal' },
];

// Enemies across all 3 Playable Levels (including roadside patrols & elite mini-bosses!)
export const LEVEL_ENEMIES = {
  level1: [
    // Roadside Creek Patrol (blocks North Bridge — M1 objective & fills corridor!)
    { id: 'creek_patrol_1', type: 'raider', name: 'Bridge Raider',     region: 'outpost', model: '../models/goblin_scavenger.glb', stance: 'raider', x: -3,  z: 49,  hp: 48,  dmg: 10, speed: 3.9, range: 2.2, height: 1.52, gold: 14, xp: 30, shardChance: 0.25, missionTag: 'creek_patrol' },
    { id: 'creek_patrol_2', type: 'raider', name: 'Bridge Skirmisher', region: 'outpost', model: '../models/goblin_scavenger.glb', stance: 'raider', x: 5,   z: 45,  hp: 52,  dmg: 11, speed: 4.0, range: 2.2, height: 1.55, gold: 16, xp: 32, shardChance: 0.30, missionTag: 'creek_patrol' },

    // East Trail Roadside Ambush (between Village & Pinecrest Woods)
    { id: 'trail_wolf_1', type: 'wolf', name: 'Roadside Stalker', region: 'pines', model: '../models/fox.glb', isWolfVariant: true, x: 26, z: 54, hp: 52, dmg: 10, speed: 4.4, range: 2.2, height: 1.04, gold: 13, xp: 28, shardChance: 0.25 },

    // Pinecrest Creek & Woods (East)
    { id: 'wolf_1',     type: 'wolf', name: 'Timberfang Scout',  region: 'pines', model: '../models/fox.glb', isWolfVariant: true, x: 46, z: 36, hp: 58,  dmg: 11, speed: 4.5, range: 2.3, height: 1.08, gold: 15, xp: 34, shardChance: 0.30 },
    { id: 'wolf_2',     type: 'wolf', name: 'Timberfang Runner', region: 'pines', model: '../models/fox.glb', isWolfVariant: true, x: 58, z: 24, hp: 64,  dmg: 12, speed: 4.7, range: 2.3, height: 1.12, gold: 16, xp: 36, shardChance: 0.35 },
    { id: 'wolf_3',     type: 'wolf', name: 'Timberfang Howler', region: 'pines', model: '../models/fox.glb', isWolfVariant: true, x: 68, z: 4,  hp: 68,  dmg: 13, speed: 4.5, range: 2.4, height: 1.16, gold: 18, xp: 38, shardChance: 0.40 },
    { id: 'alpha_fang', type: 'wolf', name: 'Alpha Fang',        region: 'pines', model: '../models/fox.glb', isWolfVariant: true, x: 76, z: 14, hp: 145, dmg: 17, speed: 4.9, range: 2.7, height: 1.42, gold: 45, xp: 95, shardChance: 1.0,  isBoss: true, dropItem: 'scout_hood' },

    // Elite Mini-Boss 1: Timberfang Matriarch (Northeast Trail)
    { id: 'elite_matriarch', type: 'wolf', name: 'Timberfang Matriarch', region: 'pines', model: '../models/fox.glb', isWolfVariant: true, x: 48, z: -18, hp: 175, dmg: 19, speed: 4.9, range: 2.8, height: 1.50, gold: 65, xp: 125, shardChance: 1.0, isBoss: true, isElite: true, dropItem: 'wolfbone_signet' },

    // West Trail Roadside Ambush (between Village & Quarry)
    { id: 'trail_raider_1', type: 'raider', name: 'Highway Pillager', region: 'quarry', model: '../models/goblin_scavenger.glb', stance: 'raider', x: -25, z: 32, hp: 62, dmg: 13, speed: 4.0, range: 2.3, height: 1.54, gold: 16, xp: 34, shardChance: 0.30 },

    // Ironcrag Quarry & Raider Camp (Northwest)
    { id: 'raider_1',       type: 'raider', name: 'Ironjaw Scout',     region: 'quarry', model: '../models/goblin_scavenger.glb', stance: 'raider', x: -38, z: 4,   hp: 74,  dmg: 14, speed: 4.1, range: 2.3, height: 1.56, gold: 18, xp: 40, shardChance: 0.30 },
    { id: 'raider_2',       type: 'raider', name: 'Ironjaw Cutthroat', region: 'quarry', model: '../models/goblin_scavenger.glb', stance: 'raider', x: -52, z: -16, hp: 82,  dmg: 15, speed: 4.2, range: 2.4, height: 1.62, gold: 20, xp: 44, shardChance: 0.35 },
    { id: 'raider_3',       type: 'raider', name: 'Ironjaw Raider',    region: 'quarry', model: '../models/goblin_scavenger.glb', stance: 'raider', x: -64, z: -28, hp: 86,  dmg: 16, speed: 4.2, range: 2.4, height: 1.65, gold: 22, xp: 46, shardChance: 0.40 },
    { id: 'raider_captain', type: 'raider', name: 'Raider Captain Krell', region: 'quarry', model: '../models/goblin_spearman.glb', stance: 'raider', x: -72, z: -40, hp: 195, dmg: 21, speed: 4.3, range: 2.9, height: 2.05, gold: 60, xp: 135, shardChance: 1.0, isBoss: true, dropItem: 'ironcrag_kite' },

    // Elite Mini-Boss 2: Quarry Crusher (North-West Ridge)
    { id: 'elite_crusher', type: 'raider', name: 'Quarry Crusher', region: 'quarry', model: '../models/goblin_spearman.glb', stance: 'raider', x: -34, z: -56, hp: 210, dmg: 22, speed: 4.0, range: 3.0, height: 2.18, gold: 75, xp: 145, shardChance: 1.0, isBoss: true, isElite: true, dropItem: 'quarry_legplates' },

    // North Road Patrol & Cinder Keep Ruins
    { id: 'north_road_guard', type: 'raider', name: 'Cinder Outrider', region: 'keep', model: '../models/goblin_scavenger.glb', stance: 'raider', x: 0, z: -32, hp: 88, dmg: 16, speed: 4.1, range: 2.4, height: 1.66, gold: 22, xp: 48, shardChance: 0.40 },
    { id: 'keep_guard_1',     type: 'raider', name: 'Cinder Guard',    region: 'keep', model: '../models/goblin_scavenger.glb', stance: 'raider', x: -8, z: -76, hp: 105, dmg: 18, speed: 4.1, range: 2.5, height: 1.74, gold: 26, xp: 55, shardChance: 0.45 },
    { id: 'keep_guard_2',     type: 'raider', name: 'Cinder Guard',    region: 'keep', model: '../models/goblin_scavenger.glb', stance: 'raider', x: 8,  z: -76, hp: 105, dmg: 18, speed: 4.1, range: 2.5, height: 1.74, gold: 26, xp: 55, shardChance: 0.45 },
    { id: 'warden_skarn',     type: 'boss',   name: 'Warden Skarn',    region: 'keep', model: '../models/goblin_spearman.glb',  stance: 'boss', isWardenBoss: true, x: 0, z: -115, hp: 310, dmg: 25, speed: 3.9, range: 3.4, height: 2.85, gold: 120, xp: 240, shardChance: 1.0, isBoss: true, portrait: '../art/facegrokthar.webp', dropItem: 'cinder_crown_helm' },
  ],

  level2: [
    // Blackfen Marsh — Bog Stalkers, Fen Raiders, Fen Brute & Abbey Warden Morvath
    { id: 'l2_bog_1',     type: 'wolf',   name: 'Bog Stalker',      region: 'boardwalks', model: '../models/fox.glb', isWolfVariant: true, variantTheme: 'marsh', x: -16, z: 46, hp: 115, dmg: 19, speed: 4.7, range: 2.4, height: 1.18, gold: 28, xp: 68, shardChance: 0.40 },
    { id: 'l2_bog_2',     type: 'wolf',   name: 'Mire Prowler',     region: 'boardwalks', model: '../models/fox.glb', isWolfVariant: true, variantTheme: 'marsh', x: 18,  z: 36, hp: 120, dmg: 20, speed: 4.8, range: 2.4, height: 1.22, gold: 30, xp: 72, shardChance: 0.40 },
    { id: 'l2_raider_1',  type: 'raider', name: 'Fen Reaver',       region: 'boardwalks', model: '../models/goblin_scavenger.glb', stance: 'raider', variantTheme: 'marsh', x: -24, z: 10, hp: 135, dmg: 22, speed: 4.2, range: 2.5, height: 1.72, gold: 34, xp: 82, shardChance: 0.45 },
    { id: 'l2_raider_2',  type: 'raider', name: 'Fen Harpooner',    region: 'boardwalks', model: '../models/goblin_scavenger.glb', stance: 'raider', variantTheme: 'marsh', x: 26,  z: 4,  hp: 140, dmg: 23, speed: 4.2, range: 2.5, height: 1.75, gold: 36, xp: 86, shardChance: 0.45 },
    { id: 'l2_fen_brute', type: 'raider', name: 'Fen Brute',        region: 'boardwalks', model: '../models/goblin_spearman.glb',  stance: 'raider', variantTheme: 'marsh', x: 0,   z: -24, hp: 260, dmg: 27, speed: 4.1, range: 3.0, height: 2.25, gold: 85, xp: 180, shardChance: 1.0, isBoss: true, isElite: true, dropItem: 'ember_seal_ring' },
    { id: 'l2_bog_3',     type: 'wolf',   name: 'Abbey Hound',      region: 'abbey',      model: '../models/fox.glb', isWolfVariant: true, variantTheme: 'marsh', x: -14, z: -64, hp: 135, dmg: 22, speed: 4.9, range: 2.5, height: 1.25, gold: 35, xp: 85, shardChance: 0.50 },
    { id: 'l2_raider_3',  type: 'raider', name: 'Crypt Zealot',     region: 'abbey',      model: '../models/goblin_scavenger.glb', stance: 'raider', variantTheme: 'marsh', x: 14,  z: -64, hp: 150, dmg: 24, speed: 4.2, range: 2.6, height: 1.80, gold: 40, xp: 92, shardChance: 0.50 },
    { id: 'morvath_boss', type: 'boss',   name: 'Abbey Warden Morvath', region: 'abbey',  model: '../models/goblin_spearman.glb',  stance: 'boss', isWardenBoss: true, bossTheme: 'marsh', x: 0, z: -102, hp: 460, dmg: 31, speed: 4.0, range: 3.5, height: 3.05, gold: 180, xp: 380, shardChance: 1.0, isBoss: true, dropItem: 'abbey_reaver' },
  ],

  level3: [
    // Obsidian Caldera — Magma Hounds, Cinder Knights, Obsidian Champion & The Ashen Sovereign
    { id: 'l3_hound_1',   type: 'wolf',   name: 'Magma Hound',        region: 'obsidian_gate', model: '../models/fox.glb', isWolfVariant: true, variantTheme: 'caldera', x: -18, z: 44, hp: 165, dmg: 26, speed: 5.0, range: 2.5, height: 1.26, gold: 42, xp: 105, shardChance: 0.50 },
    { id: 'l3_hound_2',   type: 'wolf',   name: 'Cinder Fang',        region: 'obsidian_gate', model: '../models/fox.glb', isWolfVariant: true, variantTheme: 'caldera', x: 18,  z: 34, hp: 170, dmg: 27, speed: 5.1, range: 2.5, height: 1.28, gold: 44, xp: 110, shardChance: 0.50 },
    { id: 'l3_knight_1',  type: 'raider', name: 'Cinder Knight',      region: 'obsidian_gate', model: '../models/goblin_spearman.glb', stance: 'raider', variantTheme: 'caldera', x: -20, z: 2, hp: 210, dmg: 30, speed: 4.2, range: 2.8, height: 1.96, gold: 54, xp: 130, shardChance: 0.60 },
    { id: 'l3_knight_2',  type: 'raider', name: 'Basalt Halberdier',  region: 'obsidian_gate', model: '../models/goblin_spearman.glb', stance: 'raider', variantTheme: 'caldera', x: 20,  z: -6, hp: 215, dmg: 31, speed: 4.2, range: 2.8, height: 1.98, gold: 56, xp: 135, shardChance: 0.60 },
    { id: 'l3_champ',     type: 'raider', name: 'Obsidian Champion',  region: 'obsidian_gate', model: '../models/goblin_spearman.glb', stance: 'raider', variantTheme: 'caldera', x: 0,   z: -34, hp: 340, dmg: 35, speed: 4.2, range: 3.1, height: 2.38, gold: 110, xp: 240, shardChance: 1.0, isBoss: true, isElite: true, dropItem: 'caldera_grips' },
    { id: 'l3_knight_3',  type: 'raider', name: 'Ashen Praetorian',   region: 'ashen_throne',  model: '../models/goblin_spearman.glb', stance: 'raider', variantTheme: 'caldera', x: -12, z: -72, hp: 235, dmg: 33, speed: 4.3, range: 2.9, height: 2.04, gold: 64, xp: 150, shardChance: 0.70 },
    { id: 'l3_knight_4',  type: 'raider', name: 'Ashen Praetorian',   region: 'ashen_throne',  model: '../models/goblin_spearman.glb', stance: 'raider', variantTheme: 'caldera', x: 12,  z: -72, hp: 235, dmg: 33, speed: 4.3, range: 2.9, height: 2.04, gold: 64, xp: 150, shardChance: 0.70 },
    { id: 'ashen_sovereign', type: 'boss', name: 'The Ashen Sovereign', region: 'ashen_throne', model: '../models/goblin_spearman.glb', stance: 'boss', isWardenBoss: true, bossTheme: 'caldera', x: 0, z: -108, hp: 640, dmg: 39, speed: 4.1, range: 3.7, height: 3.30, gold: 300, xp: 600, shardChance: 1.0, isBoss: true, dropItem: 'sovereign_blade', bonusDrop: 'sovereign_crown' },
  ],
};

// Interactive World Pickups / Chests / Waystones / Braziers per level
export const LEVEL_INTERACTABLES = {
  level1: {
    chests: [
      { id: 'chest_east_road',  x: 24,  z: 48,  gold: 28, shards: 1, itemId: 'raider_bracers',  label: 'Roadside Supply Chest', missionTag: 'charli_crate' },
      { id: 'chest_west_road',  x: -28, z: 24,  gold: 34, shards: 1, itemId: 'trail_greaves',   label: 'Smuggled Outpost Chest', missionTag: 'charli_crate' },
      { id: 'chest_north_camp', x: 14,  z: -42, gold: 42, shards: 1, itemId: 'scout_hood',      label: 'Cinder Road Chest',      missionTag: 'charli_crate' },
      { id: 'chest_pines_deep', x: 64,  z: 34,  gold: 40, shards: 1, itemId: 'supply_ember_tonic', label: 'Timberfang Cache' },
      { id: 'chest_quarry_pit', x: -58, z: -36, gold: 50, shards: 2, itemId: 'ironcrag_kite',   label: 'Raider Vault Chest' },
    ],
    herbs: [
      { id: 'herb_creek_1', x: 19, z: 43, label: 'Moonpetal Herb' },
      { id: 'herb_creek_2', x: 42, z: 29, label: 'Moonpetal Herb' },
      { id: 'herb_creek_3', x: -18, z: 41, label: 'Moonpetal Herb' },
      { id: 'herb_pines_4', x: 56, z: 8,  label: 'Moonpetal Herb' },
    ],
    ingots: [
      { id: 'ingot_1', x: -22, z: 29, label: 'Stolen Iron Ingots' },
      { id: 'ingot_2', x: -46, z: -6, label: 'Stolen Iron Ingots' },
      { id: 'ingot_3', x: -66, z: -22, label: 'Stolen Iron Ingots' },
    ],
    waystones: [
      { id: 'ws_east',  x: 30,  z: 40,  label: 'Pinecrest Waystone' },
      { id: 'ws_west',  x: -32, z: 12,  label: 'Ironcrag Waystone' },
      { id: 'ws_north', x: 0,   z: -54, label: 'Cinder Keep Waystone' },
    ],
    realmGates: [
      { id: 'gate_village_l2', x: 0, z: 58, targetLevel: 'level2', label: 'Realm Gate: Blackfen Marsh (L2)', color: 0x38e89e },
      { id: 'gate_keep_l2',    x: 0, z: -132, targetLevel: 'level2', label: 'Realm Gate: Blackfen Marsh (L2)', color: 0x38e89e },
    ],
  },
  level2: {
    chests: [
      { id: 'chest_l2_west',  x: -32, z: 24,  gold: 65, shards: 2, itemId: 'marshbane_edge', label: 'Sunken Marsh Chest' },
      { id: 'chest_l2_east',  x: 32,  z: -12, gold: 75, shards: 2, itemId: 'abbey_tassets',  label: 'Abbey Reliquary Chest' },
      { id: 'chest_l2_crypt', x: 18,  z: -86, gold: 90, shards: 2, itemId: 'abbey_aegis',    label: 'Sanctum Vault Chest' },
    ],
    herbs: [
      { id: 'herb_l2_1', x: -12, z: 62, label: 'Marsh Moonpetal' },
      { id: 'herb_l2_2', x: 15,  z: 22, label: 'Marsh Moonpetal' },
    ],
    ingots: [],
    waystones: [
      { id: 'brazier_l2_west', x: -24, z: 16,  label: 'West Marsh Brazier', isBrazier: true },
      { id: 'brazier_l2_east', x: 24,  z: -18, label: 'East Marsh Brazier', isBrazier: true },
    ],
    realmGates: [
      { id: 'gate_l2_back', x: 0, z: 108,  targetLevel: 'level1', label: 'Return to Cinderwilds (L1)', color: 0xffb347 },
      { id: 'gate_l2_l3',   x: 0, z: -122, targetLevel: 'level3', label: 'Realm Gate: Obsidian Caldera (L3)', color: 0xff4d1f },
    ],
  },
  level3: {
    chests: [
      { id: 'chest_l3_ridge',  x: -26, z: 28,  gold: 110, shards: 2, itemId: 'cinderstride_boots', label: 'Basalt War Chest' },
      { id: 'chest_l3_gate',   x: 26,  z: -18, gold: 130, shards: 3, itemId: 'caldera_bulwark',    label: 'Obsidian Armory Chest' },
      { id: 'chest_l3_throne', x: -18, z: -92, gold: 150, shards: 3, itemId: 'sovereign_plate',    label: 'Sovereign Reliquary' },
    ],
    herbs: [],
    ingots: [],
    waystones: [
      { id: 'brazier_l3_gate', x: 0, z: -48, label: 'Obsidian Gate Brazier', isBrazier: true },
    ],
    realmGates: [
      { id: 'gate_l3_back', x: 0, z: 108, targetLevel: 'level2', label: 'Return to Blackfen Marsh (L2)', color: 0x38e89e },
    ],
  },
};

export const ENEMY_SPAWNS = LEVEL_ENEMIES.level1;
