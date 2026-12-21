import { applyMountedRiderPose } from './anim.js?v=20261220n';
import { createSceneManager, buildScenePerimeters, sceneOf } from './scenes.js?v=20261220n';
import * as THREE from '../vendor/three.module.js';
import * as SkeletonUtils from '../vendor/addons/SkeletonUtils.js';
import { DIFFICULTIES, HEROES, ITEMS, EQUIPMENT_SLOTS, AARON_SHOP_ITEMS, LUCAS_SHOP_ITEMS, BEN_SHOP_ITEMS, HAWK_SECRETS, COMPANIONS, SECRET_DIG_SPOTS, LANDMARKS, POUR_FARM_NPCS, DISCOVERY_ZONES } from './data.js?v=20261220n';
import { createHeroEquipmentManager } from './equipment.js?v=20261220n';
import { SAVE_SLOTS, listSaves, hasAnySave, getLatestSaveSlot, writeSave, readSave, deleteSave, formatSaveDate } from './save.js?v=20261220n';
import { buildPourFarmWorld, loadGLTF, normalizeModel, setLoadProgressCallback, getWalkHeight, isDeepCoveWater } from './world.js?v=20261220n';
import { MAP_LANDMARKS, clampMapPan, hitTestMapLandmark, renderMaps } from './minimap.js?v=20261220n';
import { sfx } from './audio.js?v=20261220n';
import { setupHumanoidAnimation, applyAttackSwing } from './anim.js?v=20261220n';

// ---- DOM ELEMENTS ----
const canvas = document.getElementById('game-canvas');
const titleOverlay = document.getElementById('title-overlay');
const hudEl = document.getElementById('hud');
const hudPortrait = document.getElementById('hud-portrait');
const hudHearts = document.getElementById('hud-hearts');
const hudXpFill = document.getElementById('hud-xp-fill');
const hudXpText = document.getElementById('hud-xp-text');
const hudObjText = document.getElementById('hud-obj-text');
const btnMenu = document.getElementById('btn-menu');
const hudObjective = document.getElementById('hud-objective');
const btnToggleObj = document.getElementById('btn-toggle-obj');
const contextPill = document.getElementById('context-pill');
const interactLbl = document.getElementById('interact-lbl');
const packBadge = document.getElementById('pack-badge');
const toastEl = document.getElementById('toast');

const dlgBox = document.getElementById('dialogue-box');
const dlgPortrait = document.getElementById('dlg-portrait');
const dlgName = document.getElementById('dlg-name');
const dlgRole = document.getElementById('dlg-role');
const dlgText = document.getElementById('dlg-text');
const dlgNext = document.getElementById('dlg-next');
const dlgCompanion = document.getElementById('dlg-companion');
const dlgShop = document.getElementById('dlg-shop');
const dlgCompanions = document.getElementById('dlg-companions');
const companionModal = document.getElementById('companion-modal');
const companionList = document.getElementById('companion-list');
const pauseModal = document.getElementById('pause-modal');
const saveSlotsList = document.getElementById('save-slots-list');
const btnPauseResume = document.getElementById('btn-pause-resume');
const btnPauseMute = document.getElementById('btn-pause-mute');
const btnPauseTitle = document.getElementById('btn-pause-title');
const btnContinue = document.getElementById('btn-continue');
const heroStatsBar = document.getElementById('hero-stats-bar');
const shopModal = document.getElementById('shop-modal');
const shopList = document.getElementById('shop-list');
const shopGoldLbl = document.getElementById('shop-gold-lbl');
const shopTitle = document.getElementById('shop-title');
const btnDismount = document.getElementById('btn-dismount');
let activeShopVendor = 'aaron';

const packModal = document.getElementById('pack-modal');
const packList = document.getElementById('pack-list');
const combineBanner = document.getElementById('combine-banner');
const chestModal = document.getElementById('chest-modal');
const chestPackList = document.getElementById('chest-pack-list');
const chestStoreList = document.getElementById('chest-store-list');
const mapModal = document.getElementById('map-modal');
const miniCanvas = document.getElementById('minimap-canvas');
const fullCanvas = document.getElementById('fullmap-canvas');

// ---- GAME STATE ----
const state = {
  started: false,
  heroId: 'male',
  difficulty: 'normal',
  hp: 10,
  maxHp: 10,
  xp: 0,
  gold: 0,
  level: 1,
  hero: {
    x: LANDMARKS.spawn.x,
    z: LANDMARKS.spawn.z,
    yaw: 0.4,
    modelPath: HEROES[0].model,
    moving: false
  },
  backpack: { farm_apple: 2 },
  chest: {},
  equipped: { head: null, weapon: 'iron_short_sword', shield: null, armor: null, cloak: null },
  collected: { bucket: false, rope: false },
  quest: { barnSaved: false, dummyHits: 0, dummyTrialDone: false, maggieCrateUnlocked: false, maggieRescued: false, murphyRopeCut: false, murphyRescued: false, hawkRescued: false },
  secretsRevealed: {},
  secretsOpened: {},
  mounted: false,
  unlockedCompanions: { maggie: false, murphy: false, hawk: false },
  activeCompanion: null,
  dugSecrets: {},
  currentScene: 'pour_farm',
  discovered: { pourFarm: true, cove: false, hogbackWoods: false, trainingYard: false, brackenHollow: false, shanleeSanctuary: false, homeHollows: false, ridgebackRavine: false },
  combineFirst: null,
  companionId: null,
  dialogue: null,
  nearest: null,
  zoomDist: 13.4,
  camYaw: 0.14,
  camPitch: 0.68,
  npcPos: {},
  mapView: { zoom: 1.0, panX: 0, panY: 0 }
};

// ---- THREE.JS SETUP ----
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;

const scene = new THREE.Scene();
let world = null;
let heroInvulnTimer = 0;
scene.background = new THREE.Color(0xc9d7cf);
scene.fog = new THREE.Fog(0xd8c79e, 34, 78);

// Tight Cinematic 3/4 ARPG Camera (~41 deg elevation, Diablo / Bard's Tale / Fable framing)
const camera = new THREE.PerspectiveCamera(41, window.innerWidth / window.innerHeight, 0.4, 98);

// Golden-Hour Diablo-Meets-Fable Lighting
const hemiLight = new THREE.HemisphereLight(0xfff1d6, 0x4b5e36, 0.96);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe1a8, 2.55);
sunLight.position.set(20, 24, 14);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 4;
sunLight.shadow.camera.far = 75;
const dShadow = 20;
sunLight.shadow.camera.left = -dShadow;
sunLight.shadow.camera.right = dShadow;
sunLight.shadow.camera.top = dShadow;
sunLight.shadow.camera.bottom = -dShadow;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight);
scene.add(sunLight.target);

const fillLight = new THREE.DirectionalLight(0x8cb8e0, 0.42);
fillLight.position.set(-18, 12, -16);
scene.add(fillLight);

// ---- HERO RIG & SLASH VFX ----
const heroRoot = new THREE.Group();
heroRoot.position.set(state.hero.x, 0, state.hero.z);
heroRoot.rotation.y = state.hero.yaw;
heroRoot.userData.isHeroRoot = true;
scene.add(heroRoot);

let heroMeshGroup = null;
let heroRig = null;
let heroMixer = null;
let heroActions = {};
let activeHeroAction = null;
let heroActiveClip = 'idle';
let heroIdleWeight = 1.0;
let heroEquipMgr = null;
let attackComboStep = 0;       // 0 = Hit 1 (R->L side), 1 = Hit 2 (L->R backhand), 2 = Hit 3 (Heavy overhead cleave)
let nextComboStep = 0;
const COMBO_DURATIONS = [0.42, 0.40, 0.56];
const COMBO_WINDOW = 0.85;
let attackDuration = COMBO_DURATIONS[0];
let attackTimer = 0;
let comboWindowTimer = 0;
let attackHeld = false;
let attackBuffered = false;
let attackHitApplied = false;
let hitStopTimer = 0;
let camShake = 0;


function makeSlashArcTexture(isHeavy = false) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  // Radial fade along arc width (inner transparent -> bright golden-steel core -> crisp white leading edge)
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  if (isHeavy) {
    g.addColorStop(0.0, 'rgba(255,190,70,0.0)');
    g.addColorStop(0.32, 'rgba(255,215,110,0.48)');
    g.addColorStop(0.75, 'rgba(255,244,195,0.92)');
    g.addColorStop(0.95, 'rgba(255,255,255,1.0)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  } else {
    g.addColorStop(0.0, 'rgba(215,228,245,0.0)');
    g.addColorStop(0.35, 'rgba(255,218,125,0.45)');
    g.addColorStop(0.78, 'rgba(255,244,205,0.90)');
    g.addColorStop(0.96, 'rgba(255,255,255,0.98)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Tapered crescent ribbon geometry along angle theta in [0, arcSpan]
function makeCrescentRibbonGeo(innerR, outerR, arcSpan, segs = 22) {
  const pos = [];
  const uvs = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const th = -arcSpan * 0.5 + u * arcSpan;
    // Taper thin at tail (u=0), wide at blade edge (u=0.88), crisp tip at u=1
    const widthFactor = Math.sin(Math.pow(u, 0.72) * Math.PI);
    const rOut = outerR;
    const rIn = outerR - (outerR - innerR) * Math.max(0.12, widthFactor);
    const s = Math.sin(th), c = Math.cos(th);
    pos.push(s * rIn, 0, c * rIn);
    uvs.push(u, 0);
    pos.push(s * rOut, 0, c * rOut);
    uvs.push(u, 1);
    if (i < segs) {
      const a = i * 2, b = a + 1, d = a + 2, e = a + 3;
      idx.push(a, b, d, b, e, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  return geo;
}

const slashHorizMat = new THREE.MeshBasicMaterial({
  map: makeSlashArcTexture(false),
  transparent: true,
  opacity: 0.0,
  side: THREE.DoubleSide,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const slashHorizMesh = new THREE.Mesh(makeCrescentRibbonGeo(0.75, 2.15, Math.PI * 1.15, 24), slashHorizMat);
slashHorizMesh.position.set(0, 1.12, 0.35);
slashHorizMesh.visible = false;
heroRoot.add(slashHorizMesh);

// Bright wider vertical crescent for Hit 3 (Heavy Over-the-Top Overhead Cleave!)
const slashVertGeo = makeCrescentRibbonGeo(0.65, 2.45, Math.PI * 1.12, 24);
slashVertGeo.rotateZ(Math.PI / 2); // Lie cleanly in vertical Y-Z cleave plane!
const slashVertMat = new THREE.MeshBasicMaterial({
  map: makeSlashArcTexture(true),
  transparent: true,
  opacity: 0.0,
  side: THREE.DoubleSide,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const slashVertMesh = new THREE.Mesh(slashVertGeo, slashVertMat);
slashVertMesh.position.set(-0.08, 1.25, 0.32);
slashVertMesh.visible = false;
heroRoot.add(slashVertMesh);

async function loadHeroModel(heroId) {
  if (heroRoot && heroRoot.userData) heroRoot.userData._riderBones = null;
  const def = HEROES.find(h => h.id === heroId) || HEROES[0];
  state.heroId = def.id;
  state.hero.modelPath = def.model;
  hudPortrait.src = def.portrait;

  document.querySelectorAll('.hero-option').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.hero === def.id);
  });

  const gltf = await loadGLTF(def.model);

  if (heroMeshGroup) {
    heroRoot.remove(heroMeshGroup);
    heroMeshGroup = null;
  }
  const cloned = SkeletonUtils.clone(gltf.scene);
  heroMeshGroup = normalizeModel(cloned, def.height);
  heroRoot.add(heroMeshGroup);
  const animSetup = setupHumanoidAnimation(cloned, gltf.animations, true);
  heroRig = animSetup.bones;
  heroMixer = animSetup.mixer;
  heroActions = animSetup.actions;

  // Attach all equipped 3D gear (Weapon, Shield, Head, Armor, Cloak) cleanly to hero bones!
  heroEquipMgr = createHeroEquipmentManager(heroRoot, heroRig);
  heroEquipMgr.syncEquipment(state.equipped);

  const idle = heroActions.idle || Object.values(heroActions)[0];
  if (idle) {
    idle.enabled = true;
    idle.setEffectiveWeight(1);
    idle.reset().play();
    activeHeroAction = idle;
    heroActiveClip = 'idle';
    heroIdleWeight = 1.0;
  }
}

function setHeroAnim(name, fadeDur = 0.16) {
  const next = heroActions[name] || heroActions.walk || heroActions.idle;
  if (!next || next === activeHeroAction) return;
  next.enabled = true;
  next.setEffectiveWeight(1);
  if (activeHeroAction) activeHeroAction.fadeOut(fadeDur);
  next.reset().fadeIn(fadeDur).play();
  activeHeroAction = next;
  heroActiveClip = name;
}

function startComboSwing(step) {
  attackComboStep = step % 3;
  nextComboStep = (attackComboStep + 1) % 3;
  attackDuration = COMBO_DURATIONS[attackComboStep];
  attackTimer = attackDuration;
  comboWindowTimer = COMBO_WINDOW;
  attackBuffered = false;
  attackHitApplied = false;

  sfx.unlock();
  sfx.swing(attackComboStep);

  // Play full-body keyframed sword swing clip cleanly through THREE.AnimationMixer!
  const clipName = attackComboStep === 0 ? 'attack1' : (attackComboStep === 1 ? 'attack2' : 'attack3');
  const atkAct = heroActions[clipName];
  if (atkAct) {
    atkAct.enabled = true;
    atkAct.setEffectiveWeight(1);
    atkAct.setEffectiveTimeScale(1);
    if (activeHeroAction && activeHeroAction !== atkAct) activeHeroAction.fadeOut(0.05);
    atkAct.reset().fadeIn(0.05).play();
    activeHeroAction = atkAct;
    heroActiveClip = clipName;
  }

  // Configure horizontal or vertical overhead blade arc trail!
  if (attackComboStep < 2) {
    slashVertMesh.visible = false;
    slashHorizMesh.visible = true;
    // Hit 1: Right->Left (-X to +X), Hit 2: Left->Right (+X to -X) via scale.x flip!
    slashHorizMesh.scale.set(attackComboStep === 0 ? 1 : -1, 1, 1);
    slashHorizMesh.rotation.set(0, attackComboStep === 0 ? -0.45 : 0.45, attackComboStep === 0 ? 0.14 : -0.14);
    slashHorizMat.opacity = 0.0;
  } else {
    slashHorizMesh.visible = false;
    slashVertMesh.visible = true;
    slashVertMesh.rotation.set(-0.9, 0, 0);
    slashVertMat.opacity = 0.0;
  }
}

function triggerAttack() {
  if (attackTimer > 0) {
    // Buffer next combo hit when tapped during the second half of the current swing!
    if (attackTimer < attackDuration * 0.55) attackBuffered = true;
    return;
  }
  const step = comboWindowTimer > 0 ? nextComboStep : 0;
  startComboSwing(step);
}

function applySwordImpact() {
  if (!world) return;
  const fwdX = Math.sin(state.hero.yaw);
  const fwdZ = Math.cos(state.hero.yaw);

  // Hit 3 (Heavy Overhead Cleave): ground spark/dust burst + micro camera punch + brief hit-stop!
  if (attackComboStep === 2) {
    const impX = state.hero.x + fwdX * 1.55;
    const impZ = state.hero.z + fwdZ * 1.55;
    const impY = world.getTerrainHeight ? world.getTerrainHeight(impX, impZ) : 0;
    if (world.breakables) world.breakables.spawnBurst(impX, impY + 0.12, impZ, 'spark', 12);
    sfx.heavyImpact();
    camShake = 0.24;
    hitStopTimer = 0.045;
  }

  // Check breakables (crates, barrels, clay pots) within sword reach!
  if (world.breakables) {
    const smashed = world.breakables.checkSwordHit(state.hero.x, state.hero.z, state.hero.yaw, attackComboStep);
    if (smashed.length > 0) {
      let woodHit = false, potHit = false;
      for (const s of smashed) {
        if (s.type === 'pot') potHit = true; else woodHit = true;
        if (s.reward) {
          if (s.reward.gold) state.gold += s.reward.gold;
          showToast('💥 ' + s.reward.label, 1700);
        }
      }
      if (potHit) sfx.breakPot();
      if (woodHit) sfx.breakWood();
      camShake = Math.max(camShake, 0.12);
      hitStopTimer = Math.max(hitStopTimer, 0.032);
    }
  }

  // Check Aaron's interactive straw training dummies!
  if (world.overland) {
    const dh = world.overland.checkDummyHit(state.hero.x, state.hero.z, state.hero.yaw, attackComboStep);
    if (dh > 0) {
      sfx.breakWood();
      camShake = Math.max(camShake, 0.10);
      if (!state.quest.dummyTrialDone) {
        state.quest.dummyHits += dh;
        if (state.quest.dummyHits >= 5) {
          state.quest.dummyTrialDone = true;
          state.xp += 50;
          state.gold += 15;
          updateHud();
          sfx.combine();
          autoSaveGame();
          showToast('🎯 Dummy Trial I Passed! Aaron signed off on your combat form. (+50 XP · +15g)', 3600);
        } else {
          showToast('🎯 Training Dummy hit! (' + state.quest.dummyHits + '/5)', 1400);
        }
      }
    }
  }

  // Check hostile overland trail enemies (Goblin Scavengers & Timberfang Wolves)!
  if (world.enemies) {
    const hits = world.enemies.checkPlayerSwordHit(state.hero.x, state.hero.z, state.hero.yaw, attackComboStep, getHeroStats().atk);
    if (hits.length > 0) {
      sfx.breakWood();
      camShake = Math.max(camShake, attackComboStep === 2 ? 0.22 : 0.13);
      hitStopTimer = Math.max(hitStopTimer, attackComboStep === 2 ? 0.048 : 0.028);
      for (const h of hits) {
        if (h.killed) {
          state.xp += h.xp;
          state.gold += h.gold;
          if (state.xp >= state.level * 200) state.level++;
          let dropMsg = '';
          if (h.isKeykeeper && !hasItem('brass_cage_key') && !state.quest.maggieCrateUnlocked && !state.quest.maggieRescued) {
            addItem('brass_cage_key', 1);
            dropMsg = ' · Looted 🔑 Brass Cage Key!';
          } else if (Math.random() < 0.22) {
            addItem('farm_apple', 1);
            dropMsg = ' · Found 🍎 Farm Apple!';
          }
          updateHud();
          sfx.pickup();
          showToast('⚔️ Defeated ' + h.name + '! +' + h.xp + ' XP · +' + h.gold + ' Gold' + dropMsg, 3000);
        }
      }
    }
  }
}

// ---- TOAST ----
let toastTimeout = null;
function showToast(msg, ms = 2600) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toastEl.classList.add('hidden'), ms);
}

// ---- INVENTORY & QUEST HELPERS ----
function addItem(id, qty = 1) {
  state.backpack[id] = (state.backpack[id] || 0) + qty;
  updateHud();
}

function removeItem(id, qty = 1) {
  if (!state.backpack[id]) return false;
  state.backpack[id] -= qty;
  if (state.backpack[id] <= 0) delete state.backpack[id];
  updateHud();
  return true;
}

function hasItem(id) {
  return (state.backpack[id] || 0) > 0;
}

function getQuestStage() {
  if (state.quest.barnSaved) return 'saved';
  if (hasItem('full_well_bucket')) return 'hasWater';
  if (hasItem('well_bucket')) return 'hasWellBucket';
  return 'start';
}

function getObjectiveText() {
  if (state.quest.barnSaved) return state.quest.dummyTrialDone ? 'Explore Pour Farm Cove & Hogback Woods, or check Map fast-travel!' : 'Barn saved! Follow the south gate down Hogback Road to Aaron\'s Training Yard (or visit the west Ocean Cove).';
  if (hasItem('full_well_bucket')) return 'Carry the Full Well Bucket to the smoking east barn to douse the fire!';
  if (hasItem('well_bucket')) return 'Use the Well Bucket at the Stone Well (center-east) to draw water.';
  if (hasItem('wooden_bucket') && hasItem('coil_of_rope')) return 'Open your Backpack and combine Wooden Bucket + Coil of Rope.';
  if (hasItem('wooden_bucket')) return 'Find the Coil of Rope by the hay bales behind the east barn.';
  if (hasItem('coil_of_rope')) return 'Find the Wooden Bucket by the south pasture fence near the pond.';
  return 'Smoke rises from the east barn! Find a Wooden Bucket (south fence) & Coil of Rope (behind barn).';
}


function hasGearOwned(itemId) {
  if ((state.backpack[itemId] || 0) > 0 || (state.chest[itemId] || 0) > 0) return true;
  return Object.values(state.equipped).includes(itemId);
}

function getHeroStats() {
  let atk = 0, def = 0, maxHpBonus = 0;
  for (const slot of ['head', 'weapon', 'shield', 'armor', 'cloak']) {
    const id = state.equipped[slot];
    const item = id ? ITEMS[id] : null;
    if (!item) continue;
    atk += item.atk || 0;
    def += item.def || 0;
    maxHpBonus += item.maxHpBonus || 0;
  }
  const baseHp = (DIFFICULTIES[state.difficulty] || DIFFICULTIES.normal).maxHp;
  return { atk, def, maxHp: baseHp + maxHpBonus };
}

function recalcMaxHp(healGain = false) {
  const prevMax = state.maxHp;
  const nextMax = getHeroStats().maxHp;
  state.maxHp = nextMax;
  if (healGain && nextMax > prevMax) state.hp = Math.min(nextMax, state.hp + (nextMax - prevMax));
  else if (state.hp > nextMax) state.hp = nextMax;
}

function formatGearTags(item) {
  const tags = [];
  if (item.atk) tags.push('+' + item.atk + ' ATK');
  if (item.def) tags.push('+' + item.def + ' DEF');
  if (item.maxHpBonus) tags.push('+' + Math.round(item.maxHpBonus / 2) + ' ♥');
  return tags;
}

function equipItem(itemId) {
  const def = ITEMS[itemId];
  if (!def || !def.gear || !def.slot) return false;
  if (!hasItem(itemId)) return false;
  const slot = def.slot;
  const prev = state.equipped[slot];
  removeItem(itemId, 1);
  if (prev) addItem(prev, 1);
  state.equipped[slot] = itemId;
  if (heroEquipMgr) heroEquipMgr.syncEquipment(state.equipped);
  recalcMaxHp(true);
  sfx.pickup();
  updateHud();
  if (!packModal.classList.contains('hidden')) renderPackModal();
  showToast(def.icon + ' Equipped ' + def.name + '!', 1800);
  return true;
}

function unequipSlot(slot) {
  const cur = state.equipped[slot];
  if (!cur) return false;
  const def = ITEMS[cur];
  state.equipped[slot] = null;
  addItem(cur, 1);
  if (heroEquipMgr) heroEquipMgr.syncEquipment(state.equipped);
  recalcMaxHp(false);
  sfx.ui();
  updateHud();
  if (!packModal.classList.contains('hidden')) renderPackModal();
  showToast('Unequipped ' + (def ? def.name : cur) + ' -> Backpack', 1600);
  return true;
}

function getCurrentLocationLabel() {
  if (state.hero.x > 94 && state.hero.z > 186) return 'Eagle Ridge Peak';
  if (state.hero.x > 76 && state.hero.z > 200) return 'Eagle Ridge Pass';
  if (state.hero.x > 52 && state.hero.z > 196) return 'Ridgeback Ravine';
  if (state.hero.x > 16 && state.hero.z > 178) return 'Home Hollows Village';
  if (state.hero.z > 180) return "Shanlee's Companion Post";
  if (state.hero.z > 142) return 'Bracken Hollow';
  if (state.hero.x < -30 && state.hero.z < 64) return 'Pour Farm Cove';
  if (state.hero.z > 100) return "Aaron's Training Yard";
  if (state.hero.z > 34) return 'Hogback Woods';
  return 'Pour Farm';
}

function buildSavePayload() {
  return {
    version: '20261220n',
    locationLabel: getCurrentLocationLabel(),
    heroId: state.heroId,
    difficulty: state.difficulty,
    hp: state.hp,
    maxHp: state.maxHp,
    xp: state.xp,
    gold: state.gold,
    level: state.level,
    hero: { x: +state.hero.x.toFixed(2), z: +state.hero.z.toFixed(2), yaw: +state.hero.yaw.toFixed(3) },
    backpack: { ...state.backpack },
    chest: { ...state.chest },
    equipped: { ...state.equipped },
    discovered: { ...state.discovered },
    currentScene: state.currentScene || 'pour_farm',
    quest: { ...state.quest },
    unlockedCompanions: { ...state.unlockedCompanions },
    activeCompanion: state.activeCompanion,
    mounted: !!state.mounted,
    dugSecrets: { ...state.dugSecrets },
    collected: { ...state.collected },
    doors: world && world.getDoorsState ? world.getDoorsState() : { farmhouse: false, barn: false }
  };
}

function saveGameToSlot(slotId, silent = false) {
  const ok = writeSave(slotId, buildSavePayload());
  updateTitleContinueBtn();
  if (!pauseModal.classList.contains('hidden')) renderPauseModal();
  if (!silent) {
    sfx.combine();
    showToast(ok ? ('💾 Saved to ' + (slotId === 'autosave' ? 'Auto-Save' : 'Slot ' + slotId.slice(-1)) + '!') : 'Could not save game.');
  }
  return ok;
}

function autoSaveGame() {
  if (!state.started) return;
  saveGameToSlot('autosave', true);
}

async function loadGameFromSlot(slotId) {
  const data = readSave(slotId);
  if (!data) { showToast('Save slot is empty.'); return false; }

  state.difficulty = DIFFICULTIES[data.difficulty] ? data.difficulty : 'normal';
  state.xp = data.xp || 0;
  state.gold = data.gold || 0;
  state.level = data.level || 1;
  state.backpack = { ...(data.backpack || { healing_potion: 2 }) };
  state.chest = { ...(data.chest || {}) };
  state.equipped = {
    head: null, weapon: 'iron_short_sword', shield: null, armor: null, cloak: null,
    ...(data.equipped || {})
  };
  state.discovered = {
    pourFarm: true, cove: false, hogbackWoods: false, trainingYard: false, shanleeSanctuary: false, homeHollows: false,
    ...(data.discovered || {})
  };
  state.quest = { barnSaved: false, dummyHits: 0, dummyTrialDone: false, maggieCrateUnlocked: false, maggieRescued: false, murphyRopeCut: false, murphyRescued: false, hawkRescued: false, ...(data.quest || {}) };
  state.mounted = !!(data.mounted && data.activeCompanion === 'murphy');
  state.unlockedCompanions = { maggie: false, murphy: false, hawk: false, ...(data.unlockedCompanions || {}) };
  state.activeCompanion = data.activeCompanion || null;
  state.dugSecrets = { ...(data.dugSecrets || {}) };
  state.collected = { bucket: false, rope: false, ...(data.collected || {}) };

  recalcMaxHp(false);
  state.hp = Math.min(state.maxHp, Math.max(1, data.hp || state.maxHp));

  const targetHeroId = data.heroId === 'female' ? 'female' : 'male';
  if (state.heroId !== targetHeroId || !heroEquipMgr) {
    await loadHeroModel(targetHeroId);
  } else {
    heroEquipMgr.syncEquipment(state.equipped);
  }

  if (data.currentScene) applyScene(data.currentScene);
  state.hero.x = data.hero ? data.hero.x : LANDMARKS.spawn.x;
  state.hero.z = data.hero ? data.hero.z : LANDMARKS.spawn.z;
  state.hero.yaw = data.hero ? data.hero.yaw : 0.4;
  const ty = world ? getWalkHeight(state.hero.x, state.hero.z) : 0;
  heroRoot.position.set(state.hero.x, ty + (state.mounted ? 0.48 : 0), state.hero.z);
  heroRoot.rotation.y = state.hero.yaw;

  if (world) {
    if (world.syncPickups) world.syncPickups(state.collected);
    if (world.setDoorsState && data.doors) world.setDoorsState(data.doors);
    if (world.overland && world.overland.setMaggieCageBroken) world.overland.setMaggieCageBroken(!!(state.quest.maggieCrateUnlocked || state.quest.maggieRescued));
    if (world.village && world.village.setMurphyBarricadeBroken) world.village.setMurphyBarricadeBroken(!!(state.quest.murphyRopeCut || state.quest.murphyRescued));
    if (world.murphy && state.activeCompanion === 'murphy') world.murphy.teleportToHero(state.hero);
    if (world.companions) {
      world.companions.syncDugSecrets(state.dugSecrets);
      if (state.activeCompanion === 'maggie') world.companions.teleportToHero(state.hero);
    }
    world.squireRingsGroup.visible = DIFFICULTIES[state.difficulty].helperRings;
    world.update(0.016, clock.elapsedTime, state.quest, state.difficulty === 'squire', state.hero, null, state.npcPos, state.companionId, null, camera);
  }

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.diff === state.difficulty);
  });

  closeModals();
  closeDialogue();
  enterWorldNow();
  updateCamera(1, true);
  renderer.render(scene, camera);
  renderMaps(miniCanvas, fullCanvas, state, false, state.mapView);
  sfx.combine();
  showToast('📂 Loaded ' + (data.locationLabel || 'Saved Game') + ' (Lv ' + state.level + ')', 2400);
  return true;
}

function updateTitleContinueBtn() {
  if (!btnContinue) return;
  const latest = getLatestSaveSlot();
  if (latest) {
    const sData = readSave(latest);
    btnContinue.textContent = '▶ Continue · ' + (sData.locationLabel || 'Saved Game') + ' (Lv ' + (sData.level || 1) + ')';
    btnContinue.classList.remove('hidden');
  } else {
    btnContinue.classList.add('hidden');
  }
}

function renderPauseModal() {
  if (!saveSlotsList) return;
  document.querySelectorAll('.pause-diff-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.diff === state.difficulty);
  });
  if (btnPauseMute) {
    btnPauseMute.textContent = sfx.muted ? '🔇 Sound: MUTED' : '🔊 Sound: ON';
  }
  const saves = listSaves();
  saveSlotsList.innerHTML = '';
  for (const slotId of SAVE_SLOTS) {
    const sData = saves[slotId];
    const isAuto = slotId === 'autosave';
    const label = isAuto ? '⚡ Auto-Save' : ('💾 Slot ' + slotId.slice(-1));
    const row = document.createElement('div');
    row.className = 'save-slot-row' + (isAuto ? ' autosave' : '');
    const meta = sData
      ? (sData.locationLabel + ' · Lv ' + sData.level + ' · 🪙 ' + (sData.gold || 0) + ' · ' + formatSaveDate(sData.savedAt))
      : 'Empty slot';
    row.innerHTML = '<div class="save-slot-info"><strong>' + label + '</strong><span>' + meta + '</span></div><div class="save-slot-btns"></div>';
    const btns = row.querySelector('.save-slot-btns');

    if (!isAuto) {
      const saveBtn = document.createElement('button');
      saveBtn.className = 'mini-btn primary';
      saveBtn.textContent = sData ? 'Overwrite' : 'Save';
      saveBtn.onclick = () => saveGameToSlot(slotId);
      btns.appendChild(saveBtn);
    }
    if (sData) {
      const loadBtn = document.createElement('button');
      loadBtn.className = 'mini-btn';
      loadBtn.textContent = 'Load';
      loadBtn.onclick = () => loadGameFromSlot(slotId);
      btns.appendChild(loadBtn);

      const delBtn = document.createElement('button');
      delBtn.className = 'mini-btn';
      delBtn.textContent = '✕';
      delBtn.title = 'Delete save';
      delBtn.onclick = () => {
        deleteSave(slotId);
        updateTitleContinueBtn();
        renderPauseModal();
        sfx.ui();
        showToast('Deleted ' + label);
      };
      btns.appendChild(delBtn);
    }
    saveSlotsList.appendChild(row);
  }
}

function setMounted(on) {
  if (on && state.activeCompanion !== 'murphy') return false;
  state.mounted = !!on;
  if (btnDismount) btnDismount.classList.toggle('hidden', !state.mounted);
  if (state.mounted) {
    sfx.horseWhinny();
    showToast('🐎 Mounted Murphy! 1.7× speed · Mounted Sword Combat & Steep Mountain Climbing!', 2600);
  } else {
    sfx.ui();
    showToast('Dismounted Murphy.', 1500);
  }
  return true;
}

function setActiveCompanion(compId) {
  if (compId && !state.unlockedCompanions[compId]) {
    showToast('Complete the rescue quest first to unlock this companion!');
    return false;
  }
  if (compId !== 'murphy' && state.mounted) setMounted(false);
  state.activeCompanion = compId || null;
  if (compId === 'murphy' && world && world.murphy) { world.murphy.teleportToHero(state.hero); sfx.horseWhinny(); showToast('🐎 Murphy is now your active companion! Walk up & tap Use to Mount!', 2800); }
  if (compId === 'maggie' && world && world.companions) {
    world.companions.teleportToHero(state.hero);
    sfx.dogBark();
    showToast('🐕 Maggie is now your active companion! (1 animal at a time)', 2600);
  } else {
    sfx.ui();
    showToast('🏡 Companion is resting safely at Shanlee\'s Companion Post.', 2200);
  }
  autoSaveGame();
  if (companionModal && !companionModal.classList.contains('hidden')) renderCompanionModal();
  return true;
}

function renderCompanionModal() {
  if (!companionList) return;
  companionList.innerHTML = '';
  for (const c of COMPANIONS) {
    const unlocked = !!state.unlockedCompanions[c.id];
    const isActive = state.activeCompanion === c.id;
    const row = document.createElement('div');
    row.className = 'comp-row' + (isActive ? ' active-comp' : '') + (!unlocked ? ' locked-comp' : '');
    const avatarHtml = c.portrait
      ? '<img class="comp-avatar" src="' + c.portrait + '" alt="' + c.name + '" />'
      : '<div class="comp-avatar">' + c.icon + '</div>';
    const badge = isActive
      ? '<span class="comp-badge active">ACTIVE</span>'
      : (unlocked ? '<span class="comp-badge active">UNLOCKED</span>' : '<span class="comp-badge locked">🔒 LOCKED</span>');
    const detail = unlocked ? c.desc : (c.desc + ' · ' + c.unlockHint);
    row.innerHTML = avatarHtml +
      '<div class="item-info"><strong>' + c.icon + ' ' + c.name + badge + '</strong><span>' + c.species + ' — ' + detail + '</span></div>' +
      '<div class="item-btns"></div>';
    const btns = row.querySelector('.item-btns');
    const btn = document.createElement('button');
    btn.className = 'mini-btn' + (unlocked && !isActive ? ' primary' : '');
    if (!unlocked) {
      btn.textContent = 'Locked';
      btn.disabled = true;
    } else if (isActive) {
      btn.textContent = 'Rest';
      btn.onclick = () => setActiveCompanion(null);
    } else {
      btn.textContent = 'Choose';
      btn.onclick = () => setActiveCompanion(c.id);
    }
    btns.appendChild(btn);
    companionList.appendChild(row);
  }
}

function digSecretSpot(spot) {
  if (!spot || state.dugSecrets[spot.id]) return false;
  state.dugSecrets[spot.id] = true;
  if (world && world.companions) world.companions.syncDugSecrets(state.dugSecrets);
  if (world && world.breakables) world.breakables.spawnBurst(spot.x, spot.y + 0.25, spot.z, 'wood', 10);
  if (spot.gold) state.gold += spot.gold;
  if (spot.itemId) addItem(spot.itemId, 1);
  sfx.combine();
  updateHud();
  autoSaveGame();
  showToast('🐾 Maggie dug up ' + spot.name + '! Found ' + spot.rewardText + '!', 3800);
  return true;
}

function renderShopModal() {
  if (!shopList) return;
  if (shopGoldLbl) shopGoldLbl.textContent = '🪙 ' + state.gold + ' Gold';
  shopList.innerHTML = '';
  const itemsList = activeShopVendor === 'lucas' ? LUCAS_SHOP_ITEMS : (activeShopVendor === 'ben' ? BEN_SHOP_ITEMS : AARON_SHOP_ITEMS);
  if (shopTitle) shopTitle.textContent = activeShopVendor === 'lucas' ? '🛒 Lucas\'s Trading Post' : (activeShopVendor === 'ben' ? '⚒️ Ben\'s Forge' : '🧪 Aaron\'s Training Supplies');
  for (const id of itemsList) {
    const def = ITEMS[id];
    if (!def) continue;
    const owned = def.gear ? hasGearOwned(id) : false;
    const tags = formatGearTags(def).map(t => '<span class="stat-tag">' + t + '</span>').join('');
    const row = document.createElement('div');
    row.className = 'item-row';
    row.innerHTML = '<div class="item-info"><strong>' + def.icon + ' ' + def.name + tags + '</strong><span>' + def.desc + '</span></div><div class="item-btns"></div>';
    const btns = row.querySelector('.item-btns');
    const buyBtn = document.createElement('button');
    buyBtn.className = 'mini-btn ' + (owned ? '' : 'primary');
    buyBtn.textContent = owned ? 'Owned' : ('Buy · ' + def.price + 'g');
    buyBtn.disabled = owned;
    buyBtn.onclick = () => {
      if (state.gold < def.price) {
        showToast('Need ' + def.price + ' Gold (you have ' + state.gold + 'g). Defeat trail enemies or smash crates!');
        return;
      }
      state.gold -= def.price;
      addItem(id, 1);
      sfx.pickup();
      updateHud();
      renderShopModal();
      showToast('🛡️ Purchased ' + def.name + '! Open Pack to equip it.', 2600);
    };
    btns.appendChild(buyBtn);
    shopList.appendChild(row);
  }
}

function onEnemyHitHero(amount, attackerName) {
  if (heroInvulnTimer > 0) return;
  heroInvulnTimer = 0.90;
  camShake = Math.max(camShake, 0.24);
  sfx.heavyImpact();
  const def = getHeroStats().def;
  const finalDmg = Math.max(0, amount - Math.floor(def / 3));
  if (finalDmg === 0) {
    showToast('🛡️ Armor blocked hit from ' + attackerName + '!', 1200);
    return;
  }
  showToast('💢 Hit by ' + attackerName + '!', 1200);
  damageHero(finalDmg);
}

function damageHero(amount) {
  state.hp -= amount;
  if (state.hp <= 0) {
    if (hasItem('healing_potion')) {
      removeItem('healing_potion', 1);
      state.hp = Math.max(1, Math.ceil(state.maxHp * 0.5));
      sfx.potion();
      showToast('🧪 Healing Potion used automatically — half health restored.');
    } else {
      state.hp = state.maxHp;
      state.hero.x = LANDMARKS.spawn.x;
      state.hero.z = LANDMARKS.spawn.z;
      heroRoot.position.set(state.hero.x, 0, state.hero.z);
      showToast('You fainted with no potions left — revived at the Pour Farm clearing.');
    }
  }
  updateHud();
}

function setDifficulty(diffId) {
  const d = DIFFICULTIES[diffId] || DIFFICULTIES.normal;
  state.difficulty = d.id;
  state.maxHp = d.maxHp;
  state.hp = Math.min(state.hp, state.maxHp);
  if (state.hp <= 0) state.hp = state.maxHp;
  document.querySelectorAll('.diff-btn').forEach(b => {
    b.classList.toggle('selected', b.dataset.diff === d.id);
  });
  if (world && world.squireRingsGroup) {
    world.squireRingsGroup.visible = (d.id === 'squire');
  }
  updateHud();
}

function updateHud() {
  const fullHearts = Math.floor(state.hp / 2);
  const halfHeart = state.hp % 2;
  const maxHearts = Math.floor(state.maxHp / 2);
  let hStr = '';
  for (let i = 0; i < maxHearts; i++) {
    if (i < fullHearts) hStr += '❤️';
    else if (i === fullHearts && halfHeart) hStr += '💔';
    else hStr += '🖤';
  }
  hudHearts.textContent = hStr;
  const pct = Math.min(100, ((state.xp % 200) / 200) * 100);
  hudXpFill.style.width = Math.max(6, pct) + '%';
  hudXpText.textContent = 'Lv ' + state.level + ' · ' + state.xp + ' XP · 🪙 ' + state.gold + ' · 🧪 ' + (state.backpack.healing_potion || 0);
  hudObjText.textContent = getObjectiveText();
  if (btnMenu) btnMenu.textContent = '☰ Menu';
  if (btnDismount) btnDismount.classList.toggle('hidden', !state.mounted);
  const totalItems = Object.values(state.backpack).reduce((a, b) => a + b, 0);
  packBadge.textContent = String(totalItems);
}

// ---- DIALOGUE ----
function openDialogue(npcId) {
  const npc = POUR_FARM_NPCS.find(n => n.id === npcId);
  if (!npc) return;
  const stage = getQuestStage();
  let lines = npc.dialogue[stage] || npc.dialogue.start;
  if (npc.id === 'aaron' && state.quest.dummyTrialDone && npc.dialogue.trialDone) lines = npc.dialogue.trialDone;
  if (npc.id === 'shanlee') lines = state.quest.maggieRescued ? npc.dialogue.maggieRescued : npc.dialogue.start;
  state.dialogue = { npc, lines, idx: 0 };
  renderDialogue();
}

function syncDialogueOpen() {
  const open = !!state.dialogue && !dlgBox.classList.contains('hidden');
  document.body.classList.toggle('dialogue-open', open);
}

function closeDialogue() {
  state.dialogue = null;
  dlgBox.classList.add('hidden');
  syncDialogueOpen();
}

function renderDialogue() {
  if (!state.dialogue) { dlgBox.classList.add('hidden'); syncDialogueOpen(); return; }
  const { npc, lines, idx } = state.dialogue;
  dlgPortrait.src = npc.portrait;
  dlgName.textContent = npc.name;
  dlgRole.textContent = npc.role;
  dlgText.textContent = lines[idx];
  dlgNext.textContent = idx < lines.length - 1 ? 'Continue ▸' : 'Close';
  if (dlgShop) {
    const isShop = npc.id === 'aaron' || npc.id === 'lucas' || npc.id === 'ben';
    dlgShop.classList.toggle('hidden', !isShop);
    if (npc.id === 'aaron') { dlgShop.textContent = '🧪 Training Supplies'; activeShopVendor = 'aaron'; }
    else if (npc.id === 'lucas') { dlgShop.textContent = '🛒 Trading Post'; activeShopVendor = 'lucas'; }
    else if (npc.id === 'ben') { dlgShop.textContent = '⚒️ Smithy Armory'; activeShopVendor = 'ben'; }
  }
  if (dlgCompanions) dlgCompanions.classList.toggle('hidden', npc.id !== 'shanlee');
  if (dlgCompanion) {
    if (npc.canFollow) {
      const following = state.companionId === npc.id;
      dlgCompanion.textContent = following ? '🏡 Stay by the farm, ' + npc.name : '🐾 Come along, ' + npc.name;
      dlgCompanion.classList.remove('hidden');
    } else {
      dlgCompanion.classList.add('hidden');
    }
  }
  dlgBox.classList.remove('hidden');
  syncDialogueOpen();
  sfx.talk();
}

function advanceDialogue() {
  if (!state.dialogue) return;
  if (state.dialogue.idx < state.dialogue.lines.length - 1) {
    state.dialogue.idx++;
    renderDialogue();
  } else {
    closeDialogue();
  }
}

// ---- BACKPACK & COMBINE ----
function combineItems(a, b) {
  const pair = [a, b].sort().join('+');
  if (pair === 'coil_of_rope+wooden_bucket' && hasItem('wooden_bucket') && hasItem('coil_of_rope')) {
    removeItem('wooden_bucket', 1);
    removeItem('coil_of_rope', 1);
    addItem('well_bucket', 1);
    state.combineFirst = null;
    sfx.combine();
    showToast('⛓️ Combined Wooden Bucket + Coil of Rope -> Well Bucket!');
    renderPackModal();
    return true;
  }
  return false;
}

function renderPaperDoll() {
  const stats = getHeroStats();
  if (heroStatsBar) {
    heroStatsBar.innerHTML =
      '<span>⚔️ ATK <strong>' + stats.atk + '</strong></span>' +
      '<span>🛡️ DEF <strong>' + stats.def + '</strong></span>' +
      '<span>❤️ <strong>' + Math.floor(state.maxHp / 2) + '</strong></span>' +
      '<span>🪙 <strong>' + state.gold + '</strong></span>';
  }
  for (const slotDef of EQUIPMENT_SLOTS) {
    const btn = document.querySelector('.equip-slot[data-slot="' + slotDef.id + '"]');
    if (!btn) continue;
    const itemId = state.equipped[slotDef.id];
    const item = itemId ? ITEMS[itemId] : null;
    btn.classList.toggle('filled', !!item);
    if (item) {
      const sub = formatGearTags(item).join(' ');
      btn.innerHTML = '<span class="eq-ico">' + item.icon + '</span><span class="eq-lbl">' + item.name + '</span><span class="eq-sub">' + sub + '</span>';
      btn.title = 'Tap to unequip ' + item.name;
    } else {
      btn.innerHTML = '<span class="eq-ico" style="opacity:0.45">' + slotDef.emptyIcon + '</span><span class="eq-lbl" style="opacity:0.65">' + slotDef.label + '</span>';
      btn.title = slotDef.label + ' slot (empty)';
    }
  }
}

function renderPackModal() {
  renderPaperDoll();
  packList.innerHTML = '';
  const entries = Object.entries(state.backpack).filter(([, q]) => q > 0);

  if (hasItem('wooden_bucket') && hasItem('coil_of_rope')) {
    combineBanner.classList.remove('hidden');
    combineBanner.innerHTML = '<span>🪢 + 🪣 Ready to craft <strong>Well Bucket</strong>!</span>' +
      '<button class="mini-btn primary" id="btn-quick-combine" type="button">Combine Now</button>';
    document.getElementById('btn-quick-combine').onclick = () => combineItems('wooden_bucket', 'coil_of_rope');
  } else if (state.combineFirst) {
    combineBanner.classList.remove('hidden');
    combineBanner.innerHTML = '<span>Select another item to combine with <strong>' + ITEMS[state.combineFirst].name + '</strong></span>' +
      '<button class="mini-btn" id="btn-cancel-combine" type="button">Cancel</button>';
    document.getElementById('btn-cancel-combine').onclick = () => { state.combineFirst = null; renderPackModal(); };
  } else {
    combineBanner.classList.add('hidden');
  }

  if (!entries.length) {
    packList.innerHTML = '<div class="item-row"><div class="item-info"><span>Your backpack is empty. Tap any equipped slot on the left to unequip.</span></div></div>';
    return;
  }

  for (const [id, qty] of entries) {
    const def = ITEMS[id] || { name: id, icon: '📦', desc: '' };
    const tags = def.gear ? formatGearTags(def).map(t => '<span class="stat-tag">' + t + '</span>').join('') : '';
    const row = document.createElement('div');
    row.className = 'item-row' + (state.combineFirst === id ? ' combine-selected' : '');
    row.innerHTML = '<div class="item-info"><strong>' + def.icon + ' ' + def.name + (qty > 1 ? ' ×' + qty : '') + tags + '</strong><span>' + def.desc + '</span></div><div class="item-btns"></div>';
    const btns = row.querySelector('.item-btns');

    if (def.gear && def.slot) {
      const eqBtn = document.createElement('button');
      eqBtn.className = 'mini-btn primary';
      eqBtn.textContent = state.equipped[def.slot] ? 'Swap' : 'Equip';
      eqBtn.onclick = () => equipItem(id);
      btns.appendChild(eqBtn);
    }

    if (def.usable) {
      const useBtn = document.createElement('button');
      useBtn.className = 'mini-btn primary';
      useBtn.textContent = 'Use';
      useBtn.onclick = () => {
        if (id === 'farm_apple') {
          if (state.hp >= state.maxHp) { showToast('Health is already full!'); return; }
          removeItem('farm_apple', 1);
          state.hp = Math.min(state.maxHp, state.hp + 4);
          sfx.potion();
          showToast('🍎 Ate Farm Apple — restored 2 Hearts!');
          renderPackModal();
          return;
        }
        if (id === 'healing_potion') {
          if (state.hp >= state.maxHp) { showToast('Health is already full!'); return; }
          removeItem('healing_potion', 1);
          state.hp = state.maxHp;
          sfx.potion();
          showToast('🧪 Drank Healing Potion — full health restored!');
          renderPackModal();
        }
      };
      btns.appendChild(useBtn);
    }

    if (def.combinableWith) {
      const combBtn = document.createElement('button');
      combBtn.className = 'mini-btn';
      combBtn.textContent = state.combineFirst && state.combineFirst !== id ? 'Combine Here' : 'Combine';
      combBtn.onclick = () => {
        if (!state.combineFirst) {
          state.combineFirst = id;
          renderPackModal();
        } else if (state.combineFirst === id) {
          state.combineFirst = null;
          renderPackModal();
        } else if (!combineItems(state.combineFirst, id)) {
          showToast('Those two items do not combine.');
          state.combineFirst = null;
          renderPackModal();
        }
      };
      btns.appendChild(combBtn);
    }
    packList.appendChild(row);
  }
}

// ---- STORAGE CHEST MODAL ----
function renderChestModal() {
  const fillCol = (el, sourceObj, isPack) => {
    el.innerHTML = '';
    const entries = Object.entries(sourceObj).filter(([, q]) => q > 0);
    if (!entries.length) {
      el.innerHTML = '<div class="item-row"><div class="item-info"><span>' + (isPack ? 'Backpack empty' : 'Chest empty') + '</span></div></div>';
      return;
    }
    for (const [id, qty] of entries) {
      const def = ITEMS[id] || { name: id, icon: '📦' };
      const row = document.createElement('div');
      row.className = 'item-row';
      row.innerHTML = '<div class="item-info"><strong>' + def.icon + ' ' + def.name + ' ×' + qty + '</strong></div><button class="mini-btn" type="button">' + (isPack ? 'Store →' : '← Take') + '</button>';
      row.querySelector('button').onclick = () => {
        if (isPack) {
          removeItem(id, 1);
          state.chest[id] = (state.chest[id] || 0) + 1;
        } else {
          state.chest[id]--;
          if (state.chest[id] <= 0) delete state.chest[id];
          addItem(id, 1);
        }
        sfx.ui();
        renderChestModal();
      };
      el.appendChild(row);
    }
  };
  fillCol(chestPackList, state.backpack, true);
  fillCol(chestStoreList, state.chest, false);
}

function closeModals() {
  packModal.classList.add('hidden');
  chestModal.classList.add('hidden');
  mapModal.classList.add('hidden');
  if (pauseModal) pauseModal.classList.add('hidden');
  if (shopModal) shopModal.classList.add('hidden');
  if (companionModal) companionModal.classList.add('hidden');
  state.combineFirst = null;
}

function openModal(which) {
  closeModals();
  sfx.ui();
  if (which === 'pack') { renderPackModal(); packModal.classList.remove('hidden'); }
  if (which === 'chest') { renderChestModal(); chestModal.classList.remove('hidden'); }
  if (which === 'map') { state.mapView = { zoom: 1.0, panX: 0, panY: 0 }; mapModal.classList.remove('hidden'); updateMapZoomUI(); }
  if (which === 'pause') { renderPauseModal(); pauseModal.classList.remove('hidden'); }
  if (which === 'shop') { renderShopModal(); shopModal.classList.remove('hidden'); }
  if (which === 'companion') { renderCompanionModal(); companionModal.classList.remove('hidden'); }
}

// ---- INTERACTION ----


function interactWith(target) {
  if (!target) return;
  sfx.unlock();
  if (target.type === 'npc') { openDialogue(target.npcId); return; }
  if (target.type === 'secret_dig' && target.spot) { digSecretSpot(target.spot); return; }
  if (target.type === 'mount_murphy') { setMounted(true); return; }
  if (target.type === 'hawk_snare') {
    if (state.quest.hawkRescued) { showToast('The Hawk is already free!'); return; }
    const rem = world && world.enemies ? world.enemies.countAliveInGroup('eagle_ambush') : 0;
    if (rem > 0) { showToast('⚔️ Defeat the ' + rem + ' mountain ambush guards on Eagle Ridge Peak first!', 2400); return; }
    state.quest.hawkRescued = true;
    state.unlockedCompanions.hawk = true;
    if (state.mounted) setMounted(false);
    state.activeCompanion = 'hawk';
    state.xp += 120;
    sfx.hawkScreech();
    showToast('🦅 You cut the snare and freed The Hawk! (+120 XP) Soars overhead & reveals secret locations!', 3800);
    saveGameToSlot('auto', true);
    updateHud();
    return;
  }
  if (target.type === 'hawk_secret' && target.secret) {
    const sec = target.secret;
    if (!state.secretsOpened) state.secretsOpened = {};
    if (state.secretsOpened[sec.id]) return;
    state.secretsOpened[sec.id] = true;
    if (sec.rewardItem) addItem(sec.rewardItem);
    if (sec.rewardGold) state.gold += sec.rewardGold;
    if (sec.rewardPotions) state.potions += sec.rewardPotions;
    sfx.pickup();
    showToast('✨ ' + sec.desc, 3800);
    saveGameToSlot('auto', true);
    updateHud();
    return;
  }
  if (target.type === 'murphy_barricade') {
    if (state.quest.murphyRescued) { showToast('Murphy is already rescued!'); return; }
    const rem = world && world.enemies ? world.enemies.countAliveInGroup('ravine_ambush') : 0;
    if (!state.quest.murphyRopeCut) {
      if (rem > 0) {
        sfx.horseWhinny();
        showToast('🐎 Murphy is too spooked while ' + rem + ' wolves & goblins are circling—drive them off first!', 3000);
        return;
      }
      state.quest.murphyRopeCut = true;
      if (world && world.village) world.village.setMurphyBarricadeBroken(true);
      if (world && world.breakables) world.breakables.spawnBurst(LANDMARKS.murphyBarricade.x, 1.6, LANDMARKS.murphyBarricade.z, 'wood', 14);
      sfx.breakWood();
      sfx.horseWhinny();
      updateHud();
      autoSaveGame();
      showToast('✂️ Cut Murphy\'s snagged lead rope! She steps back warily—offer her a 🍎 Farm Apple to earn her trust!', 4200);
      return;
    }
    // Step 3: Earn Murphy's trust with a Farm Apple!
    if (!hasItem('farm_apple')) {
      sfx.horseWhinny();
      showToast('🍎 Murphy is free, but still nervous around strangers. Offer her a Farm Apple to earn her trust! (Wild apple basket at ravine entrance)', 4000);
      return;
    }
    removeItem('farm_apple', 1);
    state.quest.murphyRescued = true;
    state.unlockedCompanions.murphy = true;
    state.activeCompanion = 'murphy';
    state.xp += 100;
    if (state.xp >= state.level * 200) state.level++;
    if (world && world.murphy) world.murphy.teleportToHero(state.hero);
    sfx.horseWhinny();
    sfx.combine();
    updateHud();
    autoSaveGame();
    showToast('🐎 Murphy nuzzled the Farm Apple and trusts you! Tap Use beside her to Mount up! (+100 XP)', 4400);
    return;
  }
  if (target.type === 'maggie_cage') {
    if (state.quest.maggieRescued) { showToast('Maggie is already free!'); return; }
    if (!state.quest.maggieCrateUnlocked) {
      if (!hasItem('brass_cage_key')) {
        sfx.dogBark();
        showToast('🔒 Locked tight with a heavy brass padlock! Defeat the Bracken Keykeeper goblin to recover the 🔑 Brass Cage Key.', 3600);
        return;
      }
      removeItem('brass_cage_key', 1);
      state.quest.maggieCrateUnlocked = true;
      if (world && world.overland) world.overland.setMaggieCageBroken(true);
      if (world && world.breakables) world.breakables.spawnBurst(LANDMARKS.maggieCage.x, 1.4, LANDMARKS.maggieCage.z, 'wood', 12);
      sfx.combine();
      sfx.dogBark();
      updateHud();
      autoSaveGame();
      showToast('🔓 Unlocked the brass padlock! Maggie is trembling outside the crate—step up and calm her!', 3800);
      return;
    }
    // Step 3: Calm Maggie so she joins you!
    state.quest.maggieRescued = true;
    state.unlockedCompanions.maggie = true;
    state.activeCompanion = 'maggie';
    state.xp += 75;
    if (state.xp >= state.level * 200) state.level++;
    sfx.dogBark();
    sfx.combine();
    updateHud();
    autoSaveGame();
    showToast('🐕 Maggie calmed down and bounded to your side! She\'ll sprint into combat & bark at buried spots! (+75 XP)', 4400);
    return;
  }
  if (target.type === 'pickup' && !target.collected) {
    target.collected = true;
    if (target.mesh) { target.mesh.visible = false; target.mesh.userData.collected = true; }
    if (target.itemId === 'wooden_bucket') state.collected.bucket = true;
    if (target.itemId === 'coil_of_rope')  state.collected.rope = true;
    addItem(target.itemId, 1);
    sfx.pickup();
    showToast('Picked up ' + ITEMS[target.itemId].icon + ' ' + ITEMS[target.itemId].name + '!');
    return;
  }
  if (target.type === 'chest') { openModal('chest'); return; }
  if (target.type === 'door') {
    const opened = world.toggleDoor(target.doorId);
    sfx.door(opened);
    const name = target.doorId === 'barn' ? 'Barn doors' : (target.doorId === 'village_store' ? 'Trading Post door' : (target.doorId === 'village_smithy' ? 'Smithy door' : 'Farmhouse door'));
    showToast(opened ? (name + ' opened — step right inside!') : (name + ' closed.'), 2200);
    return;
  }
  if (target.type === 'well') {
    if (hasItem('well_bucket')) {
      removeItem('well_bucket', 1);
      addItem('full_well_bucket', 1);
      sfx.water();
      showToast('💧 Lowered the Well Bucket and drew cold water -> Full Well Bucket!');
    } else if (hasItem('full_well_bucket')) {
      showToast('Your Well Bucket is already brimming with water! Hurry to the smoking east barn.');
    } else if (hasItem('wooden_bucket') && hasItem('coil_of_rope')) {
      showToast('Open your Backpack first to combine the Wooden Bucket and Coil of Rope!');
    } else {
      showToast('The stone well is deep. You need a Wooden Bucket tied to a Coil of Rope to draw water.');
    }
    return;
  }
  if (target.type === 'barn') {
    if (state.quest.barnSaved) {
      showToast('The wooden barn is safe and cool. Winter hay saved!');
    } else if (hasItem('full_well_bucket')) {
      removeItem('full_well_bucket', 1);
      addItem('wooden_bucket', 1);
      addItem('coil_of_rope', 1);
      state.quest.barnSaved = true;
      state.xp += 150;
      if (state.xp >= 200) state.level = 2;
      addItem('eds_iron_helm', 1);
      addItem('homestead_steel_blade', 1);
      sfx.douse();
      updateHud();
      autoSaveGame();
      showToast("🔥 Barn fire doused! Earned ⛑️ Ed's Iron-Brimmed Helm & ⚔️ Homestead Steel Blade! (+150 XP)", 4500);
    } else {
      showToast('Smoke is pouring from the barn loft! Bring a Full Well Bucket of water from the Stone Well.');
    }
  }
}

// ---- INPUT ----
const keys = {};
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (!state.started) return;
  if (k === ' ' || k === 'j') { e.preventDefault(); triggerAttack(); }
  if ((k === 'e' || k === 'f' || k === 'enter') && !e.repeat) {
    if (state.dialogue) advanceDialogue();
    else if (state.nearest) interactWith(state.nearest);
  }
  if (k === 'i' || k === 'b') { if (packModal.classList.contains('hidden')) openModal('pack'); else closeModals(); }
  if (k === 'm') { if (mapModal.classList.contains('hidden')) openModal('map'); else closeModals(); }
  if (k === 'escape') {
    if (state.dialogue) { closeDialogue(); }
    else if (!packModal.classList.contains('hidden') || !chestModal.classList.contains('hidden') || !mapModal.classList.contains('hidden') || !pauseModal.classList.contains('hidden') || !shopModal.classList.contains('hidden')) { closeModals(); }
    else { openModal('pause'); }
  }
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

const stickZone = document.getElementById('stick-zone');
const stickKnob = document.getElementById('stick-knob');
const stickVec = { x: 0, y: 0 };
let stickPointerId = null;
let stickCenter = { x: 0, y: 0 };
const maxStickR = 42;

function updateStick(clientX, clientY) {
  let dx = clientX - stickCenter.x;
  let dy = clientY - stickCenter.y;
  const dist = Math.hypot(dx, dy);
  if (dist > maxStickR) { dx = (dx / dist) * maxStickR; dy = (dy / dist) * maxStickR; }
  stickKnob.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
  stickVec.x = dx / maxStickR;
  stickVec.y = dy / maxStickR;
}

stickZone.addEventListener('pointerdown', (e) => {
  e.preventDefault(); sfx.unlock();
  stickPointerId = e.pointerId;
  stickZone.setPointerCapture(e.pointerId);
  const rect = stickZone.getBoundingClientRect();
  stickCenter.x = rect.left + rect.width * 0.5;
  stickCenter.y = rect.top + rect.height * 0.5;
  updateStick(e.clientX, e.clientY);
});
stickZone.addEventListener('pointermove', (e) => { if (e.pointerId === stickPointerId) updateStick(e.clientX, e.clientY); });
const resetStick = (e) => {
  if (e.pointerId !== stickPointerId) return;
  stickPointerId = null; stickVec.x = 0; stickVec.y = 0;
  stickKnob.style.transform = 'translate(0px, 0px)';
};
stickZone.addEventListener('pointerup', resetStick);
stickZone.addEventListener('pointercancel', resetStick);

// 360° Camera Orbit (1-finger swipe / desktop drag / Q&E) + 2-finger Pinch-to-Zoom + Wheel Zoom
let pinchStartDist = null;
let pinchStartZoom = state.zoomDist;
let camTouchId = null;
let camTouchLast = { x: 0, y: 0 };
let camMouseDown = false;
let camMouseLast = { x: 0, y: 0 };

function rotateCameraBy(dYaw, dPitch = 0) {
  state.camYaw += dYaw;
  // Normalize camYaw to [-PI, PI]
  while (state.camYaw > Math.PI) state.camYaw -= Math.PI * 2;
  while (state.camYaw < -Math.PI) state.camYaw += Math.PI * 2;
  state.camPitch = Math.max(0.56, Math.min(0.95, state.camPitch + dPitch));
}

canvas.addEventListener('touchstart', (e) => {
  if (e.touches.length === 2) {
    camTouchId = null;
    pinchStartDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    pinchStartZoom = state.zoomDist;
  } else if (e.touches.length === 1) {
    const t = e.touches[0];
    camTouchId = t.identifier;
    camTouchLast.x = t.clientX;
    camTouchLast.y = t.clientY;
  }
}, { passive: true });

canvas.addEventListener('touchmove', (e) => {
  if (e.touches.length === 2 && pinchStartDist) {
    const cur = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    state.zoomDist = Math.max(8.5, Math.min(22.0, pinchStartZoom * (pinchStartDist / Math.max(20, cur))));
  } else if (e.touches.length === 1 && camTouchId !== null) {
    const t = Array.from(e.touches).find(tt => tt.identifier === camTouchId) || e.touches[0];
    const dx = t.clientX - camTouchLast.x;
    const dy = t.clientY - camTouchLast.y;
    camTouchLast.x = t.clientX;
    camTouchLast.y = t.clientY;
    rotateCameraBy(-dx * 0.0075, dy * 0.0042);
  }
}, { passive: true });

canvas.addEventListener('touchend', (e) => {
  if (e.touches.length < 2) pinchStartDist = null;
  if (e.touches.length === 0) camTouchId = null;
});
canvas.addEventListener('touchcancel', () => { pinchStartDist = null; camTouchId = null; });

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  camMouseDown = true;
  camMouseLast.x = e.clientX;
  camMouseLast.y = e.clientY;
});
window.addEventListener('mousemove', (e) => {
  if (!camMouseDown) return;
  const dx = e.clientX - camMouseLast.x;
  const dy = e.clientY - camMouseLast.y;
  camMouseLast.x = e.clientX;
  camMouseLast.y = e.clientY;
  rotateCameraBy(-dx * 0.0065, dy * 0.0038);
});
window.addEventListener('mouseup', () => { camMouseDown = false; });

canvas.addEventListener('wheel', (e) => {
  state.zoomDist = Math.max(8.5, Math.min(22.0, state.zoomDist + e.deltaY * 0.008));
}, { passive: true });

// ---- INTERACTIVE FULL-SCREEN MAP CONTROLS (Zoom, Pan, Tap-to-Travel) ----
const mapZoomValEl = document.getElementById('map-zoom-val');
function updateMapZoomUI() {
  clampMapPan(state.mapView, fullCanvas.width, fullCanvas.height);
  if (mapZoomValEl) mapZoomValEl.textContent = state.mapView.zoom.toFixed(1) + '×';
  renderMaps(miniCanvas, fullCanvas, state, !mapModal.classList.contains('hidden'), state.mapView);
}

function setMapZoom(z) {
  state.mapView.zoom = Math.max(1.0, Math.min(2.0, z));
  if (state.mapView.zoom <= 1.01) {
    state.mapView.panX = 0;
    state.mapView.panY = 0;
  }
  updateMapZoomUI();
}

function checkDiscoveryZones() {
  for (const z of DISCOVERY_ZONES) {
    if (state.discovered[z.id]) continue;
    const d = Math.hypot(state.hero.x - z.x, state.hero.z - z.z);
    if (d <= z.r) {
      state.discovered[z.id] = true;
      autoSaveGame();
      sfx.combine();
      showToast('🗺️ Location Discovered: ' + z.name + '! (Fast Travel unlocked on Map)', 3400);
    }
  }
}

function travelToLandmark(id) {
  const lm = MAP_LANDMARKS.find(l => l.id === id);
  if (!lm) return false;
  if (lm.future) {
    sfx.ui();
    showToast('🔒 ' + lm.label + ' opens further down the road in the next chapter!', 2800);
    return false;
  }
  if (!state.discovered[lm.discoverId]) {
    sfx.ui();
    showToast('🔒 ' + lm.label + ' is undiscovered — travel there on foot first!', 2800);
    return false;
  }
  applyScene(sceneOf(lm.tx, lm.tz));
  state.hero.x = lm.tx;
  state.hero.z = lm.tz;
  state.hero.yaw = lm.tyaw;
  const ty = world && world.getTerrainHeight ? world.getTerrainHeight(lm.tx, lm.tz) : 0;
  heroRoot.position.set(lm.tx, ty + (state.mounted ? 0.48 : 0), lm.tz);
  heroRoot.rotation.y = lm.tyaw;
  closeModals();
  updateCamera(1, true);
  renderer.render(scene, camera);
  sfx.pickup();
  showToast('✨ Fast traveled to ' + lm.label);
  return true;
}

const btnMapZoomIn = document.getElementById('btn-map-zoom-in');
const btnMapZoomOut = document.getElementById('btn-map-zoom-out');
const btnMapReset = document.getElementById('btn-map-reset');
if (btnMapZoomIn) btnMapZoomIn.addEventListener('click', () => { sfx.ui(); setMapZoom(state.mapView.zoom + 0.5); });
if (btnMapZoomOut) btnMapZoomOut.addEventListener('click', () => { sfx.ui(); setMapZoom(state.mapView.zoom - 0.5); });
if (btnMapReset) btnMapReset.addEventListener('click', () => { sfx.ui(); state.mapView = { zoom: 1.0, panX: 0, panY: 0 }; updateMapZoomUI(); });

let mapDrag = null;
let mapPinch = null;

fullCanvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  setMapZoom(state.mapView.zoom + (e.deltaY < 0 ? 0.3 : -0.3));
}, { passive: false });

fullCanvas.addEventListener('pointerdown', (e) => {
  if (mapPinch) return;
  fullCanvas.setPointerCapture(e.pointerId);
  mapDrag = {
    id: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    lastX: e.clientX,
    lastY: e.clientY,
    moved: 0
  };
});
fullCanvas.addEventListener('pointermove', (e) => {
  if (!mapDrag || e.pointerId !== mapDrag.id || mapPinch) return;
  const dx = e.clientX - mapDrag.lastX;
  const dy = e.clientY - mapDrag.lastY;
  mapDrag.lastX = e.clientX;
  mapDrag.lastY = e.clientY;
  mapDrag.moved += Math.hypot(dx, dy);
  if (state.mapView.zoom > 1.01) {
    const rect = fullCanvas.getBoundingClientRect();
    const sx = fullCanvas.width / Math.max(1, rect.width);
    const sy = fullCanvas.height / Math.max(1, rect.height);
    state.mapView.panX += dx * sx;
    state.mapView.panY += dy * sy;
    updateMapZoomUI();
  }
});
fullCanvas.addEventListener('pointerup', (e) => {
  if (!mapDrag || e.pointerId !== mapDrag.id) return;
  const wasTap = mapDrag.moved < 10;
  mapDrag = null;
  if (wasTap) {
    const lm = hitTestMapLandmark(fullCanvas, e.clientX, e.clientY, state.mapView);
    if (lm) travelToLandmark(lm.id);
  }
});
fullCanvas.addEventListener('pointercancel', () => { mapDrag = null; });

fullCanvas.addEventListener('touchstart', (e) => {
  if (e.touches.length === 2) {
    mapDrag = null;
    mapPinch = {
      dist: Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY),
      zoom: state.mapView.zoom
    };
  }
}, { passive: true });
fullCanvas.addEventListener('touchmove', (e) => {
  if (e.touches.length === 2 && mapPinch) {
    const cur = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    setMapZoom(mapPinch.zoom * (cur / Math.max(20, mapPinch.dist)));
  }
}, { passive: true });
fullCanvas.addEventListener('touchend', (e) => {
  if (e.touches.length < 2) mapPinch = null;
});

// ---- UI BUTTONS ----
document.querySelectorAll('.hero-option').forEach(btn => {
  btn.addEventListener('click', () => { sfx.unlock(); sfx.ui(); loadHeroModel(btn.dataset.hero); });
});
document.querySelectorAll('.diff-btn').forEach(btn => {
  btn.addEventListener('click', () => { sfx.unlock(); sfx.ui(); setDifficulty(btn.dataset.diff); });
});

const btnPlay = document.getElementById('btn-play');
const bootStatus = document.getElementById('boot-status');
let worldReady = false;
let pendingStart = false;

function enterWorldNow() {
  state.started = true;
  titleOverlay.classList.remove('visible');
  titleOverlay.classList.add('hidden');
  hudEl.classList.remove('hidden');
  updateHud();
}

function startGame() {
  sfx.unlock(); sfx.ui();
  if (!worldReady) {
    pendingStart = true;
    btnPlay.textContent = 'Entering Pour Farm…';
    return;
  }
  enterWorldNow();
}
btnPlay.addEventListener('click', startGame);
if (btnToggleObj && hudObjective) {
  btnToggleObj.addEventListener('click', () => {
    sfx.ui();
    const collapsed = hudObjective.classList.toggle('collapsed');
    btnToggleObj.textContent = collapsed ? '▸' : '▾';
  });
}
btnMenu.addEventListener('click', () => openModal('pause'));
if (btnDismount) btnDismount.addEventListener('click', () => setMounted(false));

if (btnContinue) {
  btnContinue.addEventListener('click', () => {
    sfx.unlock(); sfx.ui();
    const latest = getLatestSaveSlot();
    if (!latest) return;
    if (!worldReady) {
      pendingStart = true;
      btnContinue.textContent = 'Loading Save…';
      return;
    }
    loadGameFromSlot(latest);
  });
}

if (btnPauseResume) btnPauseResume.addEventListener('click', closeModals);
if (btnPauseMute) {
  btnPauseMute.addEventListener('click', () => {
    sfx.muted = !sfx.muted;
    if (!sfx.muted) { sfx.unlock(); sfx.ui(); }
    renderPauseModal();
  });
}
if (btnPauseTitle) {
  btnPauseTitle.addEventListener('click', () => {
    closeModals();
    closeDialogue();
    state.started = false;
    hudEl.classList.add('hidden');
    updateTitleContinueBtn();
    titleOverlay.classList.remove('hidden');
    titleOverlay.classList.add('visible');
  });
}
document.querySelectorAll('.pause-diff-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    sfx.ui();
    setDifficulty(btn.dataset.diff);
    renderPauseModal();
  });
});
document.querySelectorAll('.equip-slot').forEach(btn => {
  btn.addEventListener('click', () => {
    const slot = btn.dataset.slot;
    if (state.equipped[slot]) unequipSlot(slot);
    else showToast('Equip an item from your Backpack to fill the ' + slot + ' slot.', 1800);
  });
});
if (dlgShop) {
  dlgShop.addEventListener('click', () => {
    closeDialogue();
    openModal('shop');
  });
}
if (dlgCompanions) {
  dlgCompanions.addEventListener('click', () => {
    closeDialogue();
    openModal('companion');
  });
}

const btnAttack = document.getElementById('btn-attack');
btnAttack.addEventListener('pointerdown', (e) => {
  e.preventDefault(); attackHeld = true; btnAttack.classList.add('active'); triggerAttack();
});
const stopAttackHold = () => { attackHeld = false; btnAttack.classList.remove('active'); };
btnAttack.addEventListener('pointerup', stopAttackHold);
btnAttack.addEventListener('pointercancel', stopAttackHold);
btnAttack.addEventListener('pointerleave', stopAttackHold);

document.getElementById('btn-interact').addEventListener('click', () => {
  if (state.dialogue) advanceDialogue();
  else if (state.nearest) interactWith(state.nearest);
  else showToast('Move closer to a person, chest, well, or item to interact.');
});
document.getElementById('btn-pack').addEventListener('click', () => openModal('pack'));
document.getElementById('btn-map').addEventListener('click', () => openModal('map'));
document.getElementById('btn-open-map').addEventListener('click', () => openModal('map'));
dlgNext.addEventListener('click', advanceDialogue);
if (dlgCompanion) {
  dlgCompanion.addEventListener('click', () => {
    if (!state.dialogue || !state.dialogue.npc.canFollow) return;
    const npc = state.dialogue.npc;
    if (state.companionId === npc.id) {
      state.companionId = null;
      sfx.ui();
      showToast(npc.name + ' will relax back at Pour Farm.');
    } else {
      state.companionId = npc.id;
      sfx.pickup();
      showToast(npc.name + ' is now following you at a polite distance.');
    }
    closeDialogue();
  });
}
document.querySelectorAll('.close-btn').forEach(b => b.addEventListener('click', closeModals));

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---- MAIN LOOP ----
const clock = new THREE.Clock();
let mapFrame = 0;
const camTarget = new THREE.Vector3(state.hero.x, 1.05, state.hero.z);

function updateCamera(dt, instant = false) {
  const z = state.zoomDist;
  const lerp = instant ? 1 : Math.min(1, dt * 8.0);
  const heroY = world ? getWalkHeight(state.hero.x, state.hero.z) : 0;
  camTarget.x += (state.hero.x - camTarget.x) * lerp;
  camTarget.y += (heroY - camTarget.y) * lerp;
  camTarget.z += (state.hero.z - camTarget.z) * lerp;
  const horiz = z * Math.cos(state.camPitch);
  const vert  = z * Math.sin(state.camPitch);
  const sinY = Math.sin(state.camYaw);
  const cosY = Math.cos(state.camYaw);
  let sx = 0, sy = 0;
  if (camShake > 0.002) {
    sx = (Math.random() - 0.5) * camShake;
    sy = (Math.random() - 0.5) * camShake * 0.85;
    camShake = Math.max(0, camShake - dt * 1.45);
  }
  camera.position.set(camTarget.x + sinY * horiz + sx, camTarget.y + 0.85 + vert + sy, camTarget.z + cosY * horiz);
  camera.lookAt(camTarget.x - sinY * 0.65, camTarget.y + 1.36 + sy * 0.4, camTarget.z - cosY * 0.65);
  sunLight.position.set(camTarget.x + 20, camTarget.y + 24, camTarget.z + 14);
  sunLight.target.position.set(camTarget.x, camTarget.y, camTarget.z);
  sunLight.target.updateMatrixWorld();
}

function interactPriority(it) {
  if (it.type === 'barn') {
    if (state.quest.barnSaved) return 99; // Barn already safe; use Barn Doors instead
    return hasItem('full_well_bucket') ? 1 : 3; // Holding water -> TOP priority douse!
  }
  if (it.type === 'item') return 1;
  if (it.type === 'door' || it.type === 'chest' || it.type === 'well') return 2;
  if (it.type === 'npc') return it.isDog ? 5 : 4; // Dogs ALWAYS lowest priority — never block commands!
  return 4;
}

function findNearestInteractable() {
  if (!world) return null;
  let best = null, bestPri = Infinity, bestD = Infinity;
  for (const it of world.interactables) {
    if (it.collected) continue;
    if (it.type === 'maggie_cage') {
      if (state.quest.maggieRescued) continue;
      if (!state.quest.maggieCrateUnlocked) {
        it.label = hasItem('brass_cage_key') ? '🔓 Unlock Maggie\'s Crate (Brass Key)' : '🔒 Inspect Padlocked Crate (Maggie)';
      } else {
        it.label = '🐕 Calm Maggie';
      }
    }
    if (it.type === 'murphy_barricade') {
      if (state.quest.murphyRescued) continue;
      if (!state.quest.murphyRopeCut) {
        it.label = '✂️ Cut Snagged Lead Rope (Murphy)';
      } else {
        it.label = hasItem('farm_apple') ? '🍎 Offer Farm Apple to Murphy' : '🐎 Calm Murphy (Needs Farm Apple)';
      }
    }
    const pri = interactPriority(it);
    if (pri >= 99) continue;
    const d = Math.hypot(it.x - state.hero.x, it.z - state.hero.z);
    if (d <= it.radius) {
      if (pri < bestPri || (pri === bestPri && d < bestD)) {
        best = it; bestPri = pri; bestD = d;
      }
    }
  }
  if (world && world.murphy && state.activeCompanion === 'murphy' && !state.mounted) {
    const mp = world.murphy.getPosition();
    const dm = Math.hypot(state.hero.x - mp.x, state.hero.z - mp.z);
    if (dm < 4.2 && dm < bestD) {
      bestD = dm;
      best = { id: 'mount_murphy', type: 'mount_murphy', label: '🐎 Mount Murphy', x: mp.x, z: mp.z };
    }
  }
  if (world && world.companions) {
    const sp = world.companions.getAlertedSecretSpot(state.hero);
    if (sp) {
      const d = Math.hypot(state.hero.x - sp.x, state.hero.z - sp.z);
      if (d < 5.2 && d < bestD) {
        best = { id: 'secret_' + sp.id, type: 'secret_dig', spot: sp, label: '🐾 Dig Secret Spot (' + sp.name + ')', x: sp.x, z: sp.z };
      }
    }
  }
  return best;
}


const SCENE_TITLES = {
  pour_farm: 'Pour Farm & Cove',
  training_woods: 'Training Yard & Bracken Hollow',
  home_hollows: 'Millbrook',
  ridgeback: 'Ridgeback Ravine & Eagle Ridge'
};
let sceneTransitioning = false;
function applyScene(id) {
  if (!window.__sceneMgr) return;
  state.currentScene = id;
  window.__sceneMgr.setScene(id);
}
function transitionToScene(id, x, z, yaw) {
  if (sceneTransitioning || !window.__sceneMgr || id === state.currentScene) return;
  sceneTransitioning = true;
  const fade = document.getElementById('scene-fade');
  const title = document.getElementById('scene-title');
  if (fade) fade.style.opacity = '1';
  setTimeout(() => {
    applyScene(id);
    state.hero.x = x; state.hero.z = z;
    if (typeof yaw === 'number') state.hero.yaw = yaw;
    const ty = getWalkHeight(x, z);
    heroRoot.position.set(x, ty, z);
    if (title) { title.textContent = SCENE_TITLES[id] || id; title.style.opacity = '1'; }
    if (fade) fade.style.opacity = '0';
    setTimeout(() => { if (title) title.style.opacity = '0'; sceneTransitioning = false; }, 900);
  }, 360);
}
function checkSceneGates() {
  if (!state.started || sceneTransitioning) return;
  const x = state.hero.x, z = state.hero.z;
  const sc = state.currentScene || 'pour_farm';
  if (sc === 'pour_farm' && z > 45.2 && x > 2.5 && x < 15.5) transitionToScene('training_woods', 9.0, 53.5, 0);
  else if (sc === 'training_woods' && z < 52.8 && x > 2.5 && x < 15.5) transitionToScene('pour_farm', 9.0, 43.5, Math.PI);
  else if (sc === 'training_woods' && x > 10.6 && z > 190.0 && z < 202.0) transitionToScene('home_hollows', 16.5, 196.0, Math.PI / 2);
  else if (sc === 'home_hollows' && x < 14.8 && z > 190.0 && z < 202.0) transitionToScene('training_woods', 8.5, 196.0, -Math.PI / 2);
  else if (sc === 'home_hollows' && x > 54.0 && z > 202.5 && z < 214.5) transitionToScene('ridgeback', 58.8, 208.5, Math.PI / 2);
  else if (sc === 'ridgeback' && x < 56.8 && z > 202.5 && z < 214.5) transitionToScene('home_hollows', 51.5, 208.5, -Math.PI / 2);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;
  const uiLocked = !state.started || !!state.dialogue ||
    !packModal.classList.contains('hidden') ||
    !chestModal.classList.contains('hidden') ||
    !mapModal.classList.contains('hidden');

  let ix = 0, iy = 0;
  if (!uiLocked) {
    if (keys['w'] || keys['arrowup'])    iy -= 1;
    if (keys['s'] || keys['arrowdown'])  iy += 1;
    if (keys['a'] || keys['arrowleft'])  ix -= 1;
    if (keys['d'] || keys['arrowright']) ix += 1;
    if (keys['q']) rotateCameraBy(-1.9 * dt, 0);
    if (keys['e']) rotateCameraBy(1.9 * dt, 0);
    ix += stickVec.x;
    iy += stickVec.y;
  }

  // Brief crisp hit-stop on heavy cleave / crate smash
  let simDt = dt;
  if (hitStopTimer > 0) {
    hitStopTimer -= dt;
    simDt = dt * 0.14;
  }

  const mag = Math.hypot(ix, iy);
  const isAttacking = attackTimer > 0;
  if (mag > 0.12 && world) {
    const clamped = Math.min(1, mag);
    const nx = ix / mag, ny = iy / mag;
    const fwdX = -Math.sin(state.camYaw);
    const fwdZ = -Math.cos(state.camYaw);
    const rightX = Math.cos(state.camYaw);
    const rightZ = -Math.sin(state.camYaw);
    const wx = (rightX * nx - fwdX * ny) * clamped;
    const wz = (rightZ * nx - fwdZ * ny) * clamped;
    const speed = isAttacking ? (state.mounted ? 5.5 : 2.4) : (state.mounted ? 12.4 : 7.4);
    const res = world.collision.resolve(state.hero.x + wx * speed * simDt, state.hero.z + wz * speed * simDt, 0.55);
    // Keep the hero out of the deep cove water, but let them walk the dock and leave it again.
    if (isDeepCoveWater(res.x, res.z) && !isDeepCoveWater(state.hero.x, state.hero.z)) {
      const rx = world.collision.resolve(res.x, state.hero.z, 0.55);
      const rz = world.collision.resolve(state.hero.x, res.z, 0.55);
      if (!isDeepCoveWater(rx.x, rx.z)) { res.x = rx.x; res.z = rx.z; }
      else if (!isDeepCoveWater(rz.x, rz.z)) { res.x = rz.x; res.z = rz.z; }
      else { res.x = state.hero.x; res.z = state.hero.z; }
    }
    state.hero.x = res.x;
    state.hero.z = res.z;
    checkSceneGates();
    state.hero.moving = true;
    const targetYaw = Math.atan2(wx, wz);
    let diff = targetYaw - state.hero.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    state.hero.yaw += diff * Math.min(1, simDt * (isAttacking ? 6 : 14));
    if (!isAttacking) setHeroAnim(state.mounted ? 'idle' : (clamped > 0.65 ? 'run' : 'walk'));
  } else {
    state.hero.moving = false;
    if (!isAttacking) setHeroAnim('idle');
  }

  const hy = world ? getWalkHeight(state.hero.x, state.hero.z) : 0;
  const seatBack = state.mounted ? -0.24 : 0;
  heroRoot.position.set(state.hero.x + Math.sin(state.hero.yaw) * seatBack, hy + (state.mounted ? 0.48 : 0), state.hero.z + Math.cos(state.hero.yaw) * seatBack);
  heroRoot.rotation.y = state.hero.yaw;
  if (heroInvulnTimer > 0) heroInvulnTimer = Math.max(0, heroInvulnTimer - dt);
  if (state.started) checkDiscoveryZones();

  if (comboWindowTimer > 0 && attackTimer <= 0) {
    comboWindowTimer = Math.max(0, comboWindowTimer - dt);
    if (comboWindowTimer <= 0) nextComboStep = 0;
  }

  if ((attackHeld || attackBuffered) && !uiLocked && attackTimer <= 0) {
    triggerAttack();
  }

  if (attackTimer > 0) {
    attackTimer -= simDt;
    const atkProgress = 1 - Math.max(0, attackTimer / attackDuration);

    // Trigger hit detection & Hit-3 impact burst right at the peak strike frame!
    const hitThreshold = attackComboStep === 2 ? 0.50 : 0.40;
    if (!attackHitApplied && atkProgress >= hitThreshold) {
      attackHitApplied = true;
      applySwordImpact();
    }

    // Update tapered blade arc trail visuals
    if (attackComboStep < 2) {
      const vis = atkProgress >= 0.22 && atkProgress <= 0.86;
      slashHorizMesh.visible = vis;
      if (vis) {
        const u = (atkProgress - 0.22) / 0.64;
        const dir = attackComboStep === 0 ? 1 : -1;
        slashHorizMesh.rotation.y = dir * (-0.55 + u * 1.15);
        slashHorizMat.opacity = Math.sin(u * Math.PI) * 0.95;
      }
    } else {
      const vis = atkProgress >= 0.30 && atkProgress <= 0.82;
      slashVertMesh.visible = vis;
      if (vis) {
        const u = (atkProgress - 0.30) / 0.52;
        slashVertMesh.rotation.x = -1.05 + u * 1.85;
        slashVertMat.opacity = Math.sin(u * Math.PI) * 0.98;
      }
    }

    if (attackTimer <= 0) {
      slashHorizMesh.visible = false;
      slashVertMesh.visible = false;
      if ((attackHeld || attackBuffered) && !uiLocked) {
        startComboSwing(nextComboStep);
      } else {
        setHeroAnim(state.hero.moving ? 'run' : 'idle', 0.12);
      }
    }
  }

  if (heroMixer) heroMixer.update(simDt);
  if (state.mounted && heroRoot) applyMountedRiderPose(heroRoot, heroRoot, { moving: state.hero.moving, attacking: attackTimer > 0, elapsed });
  const targetHeroIdle = heroActiveClip === 'idle' ? 1.0 : 0.0;
  heroIdleWeight += (targetHeroIdle - heroIdleWeight) * Math.min(1, dt * 9.0);

  const talkingId = state.dialogue ? state.dialogue.npcId : null;
  if (world) world.update(dt, elapsed, state.quest, state.difficulty === 'squire', state.hero, talkingId, state.npcPos, state.companionId, onEnemyHitHero, camera);

  state.nearest = uiLocked ? null : findNearestInteractable();
  if (state.nearest) {
    contextPill.textContent = '✋ ' + state.nearest.label;
    contextPill.classList.remove('hidden');
    interactLbl.textContent = state.nearest.type === 'npc' ? 'Talk' : 'Use';
  } else {
    contextPill.classList.add('hidden');
    interactLbl.textContent = 'Use';
  }

  updateCamera(dt, false);
  renderer.render(scene, camera);
  if (++mapFrame % 4 === 0) renderMaps(miniCanvas, fullCanvas, state, !mapModal.classList.contains('hidden'), state.mapView);
}

// ---- BOOT ----
async function boot() {
  updateHud();
  // Render sunlit backdrop immediately so phone never sees a dead black screen
  updateCamera(1, true);
  renderer.render(scene, camera);
  btnPlay.textContent = 'Loading Pour Farm… 0%';
  if (bootStatus) bootStatus.textContent = 'Downloading 3D models…';
  setLoadProgressCallback((done, total) => {
    if (worldReady) return;
    const pct = Math.min(99, Math.round((done / Math.max(1, total)) * 100));
    btnPlay.textContent = (pendingStart ? 'Entering Pour Farm… ' : 'Loading Pour Farm… ') + pct + '%';
  });

  const [builtWorld] = await Promise.all([
    buildPourFarmWorld(scene),
    loadHeroModel('male')
  ]);
  world = builtWorld;
  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.groups || o.geometry.groups.length < 2) return;
    if (Array.isArray(o.material)) return;
    o.geometry.clearGroups();
  });
  buildScenePerimeters(scene, getWalkHeight);
  window.__sceneMgr = createSceneManager(scene, world.collision);
  worldReady = true;
  btnPlay.textContent = hasAnySave() ? 'New Game' : 'Enter Pour Farm';
  updateTitleContinueBtn();
  if (bootStatus) bootStatus.textContent = 'Ready — tap Enter Pour Farm!';
  updateCamera(1, true);
  renderer.render(scene, camera);
  renderMaps(miniCanvas, fullCanvas, state, false, state.mapView);
  animate();
  if (pendingStart) {
    pendingStart = false;
    enterWorldNow();
  }

  window.__7KEYS_DEBUG__ = {
    setScene: (id) => { applyScene(id); renderer.render(scene, camera); return window.__sceneMgr.active; },
    transitionToScene,
    sceneCounts: () => window.__sceneMgr.counts(),
    ready: true,
    getRenderInfo: () => ({
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures
    }),
    getState: () => ({
      started: state.started,
      heroId: state.heroId,
      modelPath: state.hero.modelPath,
      difficulty: state.difficulty,
      squireRingsVisible: world.squireRingsGroup.visible,
      hp: state.hp,
      maxHp: state.maxHp,
      xp: state.xp,
      hero: { ...state.hero },
      backpack: { ...state.backpack },
      chest: { ...state.chest },
      collected: { ...state.collected },
      companionId: state.companionId,
      gold: state.gold,
      equipped: { ...state.equipped },
      stats: getHeroStats(),
      discovered: { ...state.discovered },
      unlockedCompanions: { ...state.unlockedCompanions },
      activeCompanion: state.activeCompanion,
      mounted: !!state.mounted,
      dugSecrets: { ...state.dugSecrets },
      quest: { ...state.quest }
    }),
    getCompanionStatus: () => (world && world.companions ? world.companions.getStatus() : null),
    getEnemiesStatus: () => (world && world.enemies ? world.enemies.getStatus() : []),
    getHeroWorldY: () => (heroRoot ? heroRoot.position.y : 0),
    getTerrainY: (x, z) => (world && world.getTerrainHeight ? world.getTerrainHeight(x, z) : 0),
    openDialogue: (npcId) => openDialogue(npcId),
    toggleDoor: (doorId) => (world ? world.toggleDoor(doorId) : false),
    giveItem: (id, qty = 1) => addItem(id, qty),
    stepCompanionCombat: (dt = 0.05) => {
      if (world && world.companions && world.enemies) {
        world.companions.update(dt, clock.elapsedTime, state.hero, state, world.enemies, world.breakables, null, null);
      }
    },
    setActiveCompanion,
    setMounted,
    getHawkStatus: () => (world && world.hawk ? world.hawk.getStatus() : null),
    clearEagleAmbush: () => {
      if (!world || !world.enemies) return;
      for (const id of ['eagle_gob_1', 'eagle_gob_2', 'eagle_wolf_1']) world.enemies.damageEnemyById(id, 999);
    },
    tickHawk: (dt = 0.05) => {
      if (world && world.hawk) world.hawk.update(dt, performance.now() / 1000, state.hero, state, world.enemies, null, null, (sec) => showToast('🦅 The Hawk screeches & reveals: ' + sec.name + '!', 3400));
    },
    equipItem,
    getMurphyStatus: () => (world && world.murphy ? world.murphy.getStatus() : null),
    clearRavineAmbush: () => {
      if (!world || !world.enemies) return;
      for (const id of ['ravine_gob_1', 'ravine_gob_2', 'ravine_wolf_1', 'ravine_wolf_2']) world.enemies.damageEnemyById(id, 999);
    },
    tickMurphy: (secs = 0.5) => {
      if (!world || !world.murphy) return;
      const steps = Math.max(1, Math.round(secs / 0.05));
      for (let i = 0; i < steps; i++) {
        world.murphy.update(0.05, clock.elapsedTime + i * 0.05, state.hero, state, world.enemies, world.breakables, () => {}, () => {});
      }
      renderer.render(scene, camera);
    },
    clearBrackenAmbush: () => {
      if (!world || !world.enemies) return;
      for (const id of ['bracken_gob_1', 'bracken_gob_2', 'bracken_wolf_1']) world.enemies.damageEnemyById(id, 999);
    },
    tickCompanion: (secs = 1.0) => {
      if (!world || !world.companions) return;
      const steps = Math.max(1, Math.round(secs / 0.05));
      for (let i = 0; i < steps; i++) {
        world.companions.update(0.05, clock.elapsedTime + i * 0.05, state.hero, state, world.enemies, world.breakables, () => {}, () => {});
      }
      renderer.render(scene, camera);
    },
    equipItem,
    unequipSlot,
    grantItem: (id, qty = 1) => addItem(id, qty),
    saveSlot: (id) => saveGameToSlot(id, true),
    loadSlot: (id) => loadGameFromSlot(id),
    listSaves: () => listSaves(),
    startGame,
    setHero: (id) => loadHeroModel(id),
    setDifficulty,
    teleport: (x, z, yaw = state.hero.yaw) => {
      state.hero.x = x; state.hero.z = z; state.hero.yaw = yaw;
      const ty = world ? getWalkHeight(x, z) : 0;
      heroRoot.position.set(x, ty + (state.mounted ? 0.48 : 0), z); heroRoot.rotation.y = yaw;
      checkDiscoveryZones();
      checkDiscoveryZones();
      if (world) world.update(0.016, clock.elapsedTime, state.quest, state.difficulty === 'squire', state.hero, null, state.npcPos, state.companionId, null, camera);
      updateCamera(1, true); renderer.render(scene, camera);
    },
    getEnemies: () => (world && world.enemies ? world.enemies.getStatus() : []),
    getDiscovered: () => ({ ...state.discovered }),
    testCollision: (x, z) => world.collision.resolve(x, z, 0.55),
    interactNearest: () => { const n = findNearestInteractable(); if (n) { interactWith(n); return n.id; } return null; },
    combineItems,
    openModal,
    closeModals,
    openDialogue,
    advanceDialogue,
    damageHero,
    setCamYaw: (y) => { state.camYaw = y; },
    selectHero: async (id) => { state.heroId = id; await loadHeroModel(id); },
    setZoom: (d) => { state.zoomDist = Math.max(8.5, Math.min(22.0, d)); updateCamera(1, true); renderer.render(scene, camera); },
    rotateCamera: (dYaw, dPitch = 0) => { rotateCameraBy(dYaw, dPitch); updateCamera(1, true); renderer.render(scene, camera); },
    getCameraState: () => ({ yaw: +state.camYaw.toFixed(3), pitch: +state.camPitch.toFixed(3), zoomDist: +state.zoomDist.toFixed(2) }),
    getLivingStates: () => ({
      hero: { x: +state.hero.x.toFixed(3), z: +state.hero.z.toFixed(3), yaw: +state.hero.yaw.toFixed(3), clip: heroActiveClip, idleWeight: +heroIdleWeight.toFixed(2) },
      ...(world ? world.getLivingStates() : {})
    }),
    setMapZoom: (z) => setMapZoom(z),
    getMapState: () => ({ ...state.mapView }),
    travelTo: (id) => travelToLandmark(id),
    triggerAttack: () => triggerAttack(),
    triggerComboHit: (step = 0, freezeProgress = null) => {
      startComboSwing(step);
      if (typeof freezeProgress === 'number' && heroMixer) {
        const dur = COMBO_DURATIONS[step % 3];
        const t = Math.max(0.01, Math.min(0.95, freezeProgress)) * dur;
        attackTimer = dur - t;
        heroMixer.update(t);
        if (step < 2) {
          slashHorizMesh.visible = true;
          const u = Math.max(0.05, Math.min(0.95, (freezeProgress - 0.22) / 0.64));
          const dir = step === 0 ? 1 : -1;
          slashHorizMesh.rotation.y = dir * (-0.55 + u * 1.15);
          slashHorizMat.opacity = 0.92;
        } else {
          slashVertMesh.visible = true;
          const u = Math.max(0.05, Math.min(0.95, (freezeProgress - 0.30) / 0.52));
          slashVertMesh.rotation.x = -1.05 + u * 1.85;
          slashVertMat.opacity = 0.96;
          if (freezeProgress >= 0.50 && !attackHitApplied) {
            attackHitApplied = true;
            applySwordImpact();
            if (world && world.breakables) world.breakables.update(0.08);
          }
        }
        renderer.render(scene, camera);
      }
      return { step: attackComboStep, clip: heroActiveClip };
    },
    getBreakables: () => (world && world.breakables ? world.breakables.getStatus() : null),
    toggleDoor: (id) => { const o = world.toggleDoor(id); renderer.render(scene, camera); return o; },
    setCompanion: (id) => { state.companionId = id; },
    getDoorsState: () => ({
      farmhouse: { open: world.doors.farmhouse.isOpen, roofVisible: world.doors.farmhouse.roofGroup.visible, doorWorld: world.doors.farmhouse.doorWorld },
      barn: { open: world.doors.barn.isOpen, roofVisible: world.doors.barn.roofGroup.visible, doorWorld: world.doors.barn.doorWorld }
    })
  };
}

boot().catch((err) => {
  console.error('Boot error:', err);
  btnPlay.textContent = 'Load failed — Tap to Reload';
  btnPlay.onclick = () => location.reload();
});
