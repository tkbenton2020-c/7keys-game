// Canon items, weapons, quests, secrets, NPCs, and save management
export const SAVE_KEY = "leach.explore.1";
export const SLOT_PREFIX = "leach.explore.slot.";

export const SVG_ICONS = {
  longsword: '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M36 6l6 6-19 19-6-6L36 6z" fill="#d8e3ee" stroke="#5b6e82" stroke-width="2"/><path d="M13 23l12 12-3 3-12-12 3-3z" fill="#d9ab4c" stroke="#7d5818" stroke-width="1.5"/><path d="M13 31l4 4-7 7-4-4 7-7z" fill="#6b4423"/><circle cx="7" cy="41" r="3" fill="#d9ab4c"/></svg>',
  tideBlade: '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M39 5c1 9-4 18-16 26l-5-5C27 17 31 11 39 5z" fill="#4f6d82" stroke="#9fd3f0" stroke-width="2"/><path d="M14 24l10 10-3 3-10-10 3-3z" fill="#e6be6c"/><path d="M12 31l5 5-6 6-5-5 6-6z" fill="#2c3947"/></svg>',
  jerkin: '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M15 8l9 5 9-5 7 7-5 7v18H13V22l-5-7 7-7z" fill="#6c5137" stroke="#c9a571" stroke-width="2"/><path d="M24 13v27M17 22h14M17 30h14" stroke="#c9a571" stroke-width="1.8"/></svg>',
  whetstone: '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="16" width="32" height="16" rx="4" transform="rotate(-18 24 24)" fill="#8a96a3" stroke="#dce5ee" stroke-width="2"/></svg>',
  cellarKey: '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><circle cx="15" cy="24" r="7" fill="none" stroke="#c98f49" stroke-width="3.5"/><path d="M22 24h18v6h-4v-3h-4v4h-4v-4h-6" fill="none" stroke="#c98f49" stroke-width="3.5" stroke-linecap="round"/></svg>',
  tonic: '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M20 8h8v6l7 10c2 3 1 14-5 16H18c-6-2-7-13-5-16l7-10V8z" fill="#d94b43" stroke="#f6c7c2" stroke-width="2"/><rect x="19" y="5" width="10" height="4" rx="1" fill="#c99c5b"/></svg>'
};

export const ITEMS = {
  stick: {
    id: "stick", name: "Aaron's Practice Stick", slot: "hand", type: "weapon",
    icon: "art/gear/stick.png", dmgMult: 1.0, reach: 2.1, speed: 1.0, knockback: 1.0, crit: 0.08,
    desc: "Seasoned oak training staff issued by Aaron. Reliable balance for learning your three-hit rhythm."
  },
  cudgel: {
    id: "cudgel", name: "Goblin Cudgel", slot: "hand", type: "weapon",
    icon: "art/gear/cudgel.png", dmgMult: 1.45, reach: 2.2, speed: 0.90, knockback: 1.6, crit: 0.10,
    desc: "Heavy iron-banded spiked club dropped by the Pour Farm Raider Brute. Hits hard with crushing stagger."
  },
  longsword: {
    id: "longsword", name: "Militia Longsword", slot: "hand", type: "weapon",
    svg: "longsword", dmgMult: 1.85, reach: 2.5, speed: 1.08, knockback: 1.25, crit: 0.14,
    desc: "Gleaming valley steel with a brass crossguard from Aaron's rack. Extended reach and crisp combo flow."
  },
  tideBlade: {
    id: "tideBlade", name: "Smuggler's Tide-Steel Shortblade", slot: "hand", type: "weapon",
    svg: "tideBlade", dmgMult: 2.10, reach: 2.35, speed: 1.22, knockback: 1.15, crit: 0.24,
    desc: "Curved dark-steel hunter's blade with sea-gold fuller, hidden in Smuggler's Sea-Cove. Blistering swing speed and high critical strikes."
  },
  boots: {
    id: "boots", name: "Trail Boots", slot: "feet", type: "armor",
    icon: "art/gear/boots.png", speedMult: 1.12, dmgReduce: 0.05, maxHp: 0,
    desc: "Broken-in highland leather boots from Aaron. +12% run speed and sure footing on cliff trails."
  },
  apron: {
    id: "apron", name: "Troll-Hide Work Apron", slot: "body", type: "armor",
    icon: "art/gear/apron.png", dmgReduce: 0.14, maxHp: 8,
    desc: "Thick stitched leather apron from Ed & Leslie's farmstead. +14% damage reduction, +8 Max HP."
  },
  jerkin: {
    id: "jerkin", name: "Padded Jerkin", slot: "body", type: "armor",
    svg: "jerkin", dmgReduce: 0.25, maxHp: 12,
    desc: "Quilted militia leather preserved in the Old Orchard Root Cellar. +25% damage reduction, +12 Max HP."
  },
  locket: {
    id: "locket", name: "Sea-Glass Locket", slot: "charm", type: "charm",
    icon: "art/gear/locket.png", dmgReduce: 0.04, maxHp: 12,
    desc: "Polished ocean-blue glass set in brass. Grants +12 Max HP and steady resolve."
  },
  whetstone: {
    id: "whetstone", name: "Watchman's Whetstone", slot: "passive", type: "passive",
    svg: "whetstone", permDmgBonus: 0.10,
    desc: "Fine-grained river stone from the Old Watchman's Alcove. Permanently sharpens all melee strikes (+10% damage)."
  },
  cellarKey: {
    id: "cellarKey", name: "Rusty Cellar Key", slot: "key", type: "key",
    svg: "cellarKey",
    desc: "Heavy iron key tucked beneath the well-yard flagstones. Fits the mossy root cellar in the southeast orchard."
  },
  tonic: {
    id: "tonic", name: "Healing Tonic", slot: "consumable", type: "consumable",
    svg: "tonic", heal: 45,
    desc: "Leslie's herbal willow-bark brew. Tap Use in Bag to restore 45 HP."
  }
};

export const SECRETS = [
  { id: "watchmanAlcove", zone: "militia", name: "Old Watchman's Alcove", hint: "A narrow mossy pine gap on the east ridge of Militia Grounds.", x: 68, z: -26 },
  { id: "seaCove", zone: "pourFarm", name: "Smuggler's Sea-Cove", hint: "A rocky cliffside trail past the stone windmill leading down to the ocean cove.", x: -96, z: -74 },
  { id: "rootCellar", zone: "pourFarm", name: "Old Orchard Root Cellar", hint: "A mossy stone cellar arch hidden behind thick pines in the far southeast apple orchard.", x: 88, z: 82 }
];

export const DIFFICULTY_CFG = {
  squire: { label: "Squire", hint: "Squire: Forgiving damage, ground clue & enemy telegraph rings enabled.", enemyDmgMult: 0.72, enemyHpMult: 0.85, helperRings: true },
  normal: { label: "Normal", hint: "Normal: Balanced foes, natural world clues (no ground helper rings).", enemyDmgMult: 1.0, enemyHpMult: 1.0, helperRings: false },
  hero: { label: "Hero", hint: "Hero: Fiercer enemies, higher stakes, zero helper rings.", enemyDmgMult: 1.32, enemyHpMult: 1.22, helperRings: false }
};

export function createDefaultState(opts = {}) {
  return {
    version: "20261224v2-m26",
    heroName: opts.heroName || "Ash",
    gender: opts.gender || "male",
    difficulty: opts.difficulty || "normal",
    zone: "militia",
    pos: { x: 0, z: -38 },
    hp: 100,
    maxHp: 100,
    xp: 0,
    level: 1,
    coin: 0,
    gear: { hand: "stick", body: null, feet: null, charm: null },
    bag: ["stick", "tonic"],
    tonics: 1,
    passives: { whetstone: false },
    companions: { mel: false },
    quests: {
      talkedAaron: false,
      trial1Combo: false,
      trial1Dodge: false,
      trial1Block: false,
      trial1Done: false,
      trial2Done: false,
      boughtLongsword: false,
      talkedEdLeslie: false,
      wellTracksFound: false,
      bruteDefeated: false,
      talkedMel: false,
      foxDrivenOff: false,
      talkedShanlee: false,
      cellarKeyFound: false,
      cellarUnlocked: false
    },
    secrets: { watchmanAlcove: false, seaCove: false, rootCellar: false },
    chestsOpened: {},
    fog: { militia: null, pourFarm: null }
  };
}

export function getDerivedStats(state) {
  const weapon = ITEMS[state.gear.hand] || ITEMS.stick;
  const body = state.gear.body ? ITEMS[state.gear.body] : null;
  const feet = state.gear.feet ? ITEMS[state.gear.feet] : null;
  const charm = state.gear.charm ? ITEMS[state.gear.charm] : null;
  const baseMaxHp = 100 + (state.level - 1) * 10;
  const maxHp = baseMaxHp + (body?.maxHp || 0) + (feet?.maxHp || 0) + (charm?.maxHp || 0);
  const dmgReduce = Math.min(0.55, (body?.dmgReduce || 0) + (feet?.dmgReduce || 0) + (charm?.dmgReduce || 0));
  const speedMult = feet?.speedMult || 1.0;
  const permBonus = state.passives?.whetstone ? 1.10 : 1.0;
  const baseAttack = 18 + (state.level - 1) * 2;
  const attackDmg = Math.round(baseAttack * weapon.dmgMult * permBonus);
  return { weapon, maxHp, dmgReduce, speedMult, attackDmg, reach: weapon.reach, swingSpeed: weapon.speed, knockback: weapon.knockback, crit: weapon.crit };
}

export function saveToKey(key, state) {
  try { localStorage.setItem(key, JSON.stringify({ ...state, savedAt: Date.now() })); return true; } catch { return false; }
}

export function loadFromKey(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const def = createDefaultState();
    return {
      ...def, ...parsed,
      gear: { ...def.gear, ...(parsed.gear || {}) },
      passives: { ...def.passives, ...(parsed.passives || {}) },
      companions: { ...def.companions, ...(parsed.companions || {}) },
      quests: { ...def.quests, ...(parsed.quests || {}) },
      secrets: { ...def.secrets, ...(parsed.secrets || {}) },
      chestsOpened: { ...(parsed.chestsOpened || {}) },
      fog: { ...def.fog, ...(parsed.fog || {}) }
    };
  } catch { return null; }
}