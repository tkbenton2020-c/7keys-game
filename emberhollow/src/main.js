// Emberhollow v2 — Main Game Engine, Cinematic Camera, Skeletal Combat & State Loop
import * as THREE from '../../vendor/three.module.js';
import { GLTFLoader } from '../../vendor/addons/GLTFLoader.js';
import { MeshoptDecoder } from '../../vendor/addons/meshopt_decoder.module.js';
import {
  VERSION, SAVE_KEY, DIFFICULTIES, LEVELS, REGIONS, RELICS, NPCS,
  GEAR_ITEMS, EQUIP_SLOTS, BOUNTIES, MAX_HERO_LEVEL, xpForLevel, xpToNextLevel,
  getLevelConfig,
} from './config.js';
import { World, getHeight } from './world.js';
import { EntityManager } from './entities.js';
import { UIController } from './ui.js';
import { sfx } from './audio.js';

function defaultState(difficulty = 'normal') {
  return {
    version: VERSION,
    difficulty,
    currentLevel: 'level1',
    level: 1,
    xp: 0,
    hp: 125,
    gold: 35,
    shards: 1,
    flasks: 3,
    maxFlasks: 3,
    atkBuffTimer: 0,
    activeWeaponSlot: 1,
    equipped: {
      head: null,
      amulet: null,
      weapon: 'frontier_shortsword',
      weapon2: 'woodsman_cleaver',
      offhand: 'militia_buckler',
      chest: 'traveler_tunic',
      hands: null,
      ring1: null,
      legs: null,
      ring2: null,
      feet: null,
    },
    bag: ['supply_flask', 'supply_flask', 'supply_ember_tonic'],
    discovered: ['outpost', 'marsh_landing', 'basalt_ridge'],
    carriedRelics: [],
    relitRelics: [],
    kills: { wolf: 0, raider: 0, boss: 0 },
    claimedBounties: [],
    talkedAaron: false,
    creekPatrolCleared: 0,
    openedChests: [],
    collectedHerbs: [],
    collectedIngots: [],
    activatedWaystones: [],
    defeatedBosses: [],
    defeatedElites: [],
    completedMissions: [],
    travisBeaten: false,
    victoryShown: false,
    activeObjectiveId: null,
  };
}

class EmberhollowGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.25, 165);

    this.loader = new GLTFLoader();
    this.loader.setMeshoptDecoder(MeshoptDecoder);

    this.audio = sfx;
    this.world = new World(this.scene, this.renderer, this.loader);
    this.entities = new EntityManager(this.scene, this.loader);
    this.ui = new UIController(this);

    this.state = defaultState('normal');
    this.started = false;
    this.paused = false;
    this.currentRegion = REGIONS[0];
    this.interactTarget = null;
    this.hitStop = 0;
    this.camShake = 0;
    this.elapsed = 0;
    this.lastTime = performance.now();
    this.combatStanceTimer = 0;

    // Cinematic closer third-person camera settings (full 360° orbit + pitch + zoom)
    this.camConfig = { yawOffset: 0, pitch: 0.50, dist: 8.8, height: 4.9, heightOverride: null, lookY: 1.45, lookAhead: 1.5 };
    this.camCurrentPos = new THREE.Vector3(0, 8, 100);
    this.camCurrentLook = new THREE.Vector3(0, 3.5, 86);

    // Input state
    this.keys = {};
    this.stickVec = { x: 0, y: 0 };
    this.bindInputs();
    this.checkExistingSave();

    window.addEventListener('resize', () => this.onResize());

    // Verification & debug handle
    window.__eh = {
      version: VERSION,
      game: this,
      switchLevel: (id) => this.switchLevel(id),
      equipItem: (idx, slot) => this.equipItem(idx, slot),
      switchWeaponSlot: (n) => this.switchWeaponSlot(n),
      grantItem: (id) => this.grantItem(id, true),
      addXP: (n) => this.addXP(n),
      getObjectives: () => this.getObjectivesList(),
      scene: this.scene,
      camera: this.camera,
      renderer: this.renderer,
      teleport: (x, z, rotY = null) => {
        if (!this.entities.hero) return;
        const h = this.entities.hero;
        h.x = x; h.z = z;
        if (rotY !== null) h.rotY = rotY;
        const y = getHeight(x, z);
        h.root.position.set(x, y, z);
        h.root.rotation.y = h.rotY;
        this.snapCameraToHero();
        this.checkRegionDiscovery();
      },
      setCameraAngle: (yawOffset = 0, dist = 8.8, height = 4.9, lookY = 1.45) => {
        this.camConfig.yawOffset = yawOffset;
        this.camConfig.dist = dist;
        this.camConfig.height = height;
        this.camConfig.heightOverride = height;
        this.camConfig.pitch = Math.max(0.22, Math.min(0.95, Math.asin(Math.max(0.15, Math.min(0.88, height / Math.max(1, dist))))));
        this.camConfig.lookY = lookY;
        this.snapCameraToHero();
      },
      resetCamera: () => {
        this.camConfig = { yawOffset: 0, pitch: 0.50, dist: 8.8, height: 4.9, heightOverride: null, lookY: 1.45, lookAhead: 1.5 };
        this.snapCameraToHero();
      },
      getCameraState: () => ({
        yawOffset: +this.camConfig.yawOffset.toFixed(3),
        pitch: +this.camConfig.pitch.toFixed(3),
        dist: +this.camConfig.dist.toFixed(2),
      }),
      getBreakableStats: () => ({
        total: this.world.crates.length,
        active: this.world.crates.filter((c) => !c.broken).length,
        broken: this.world.crates.filter((c) => c.broken).length,
        activeDrops: this.entities.lootDrops.length,
      }),
      getObjectives: () => ({
        activeId: this.getActiveObjective()?.id || null,
        active: this.getActiveObjective(),
        list: this.getObjectivesList(),
      }),
      setActiveObjective: (id) => this.setActiveObjective(id),
      getMapState: () => ({
        zoom: this.ui.mapView.zoom,
        cx: Math.round(this.ui.mapView.cx),
        cy: Math.round(this.ui.mapView.cy),
        minimapDot: this._lastMinimapDot || null,
      }),
      getRenderStats: () => ({
        drawCalls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
      }),
      getAnimationAudit: () => {
        const h = this.entities.hero;
        const handPos = new THREE.Vector3();
        if (h?.rightHandBone) h.rightHandBone.getWorldPosition(handPos);
        const measureArmDown = (rig) => {
          if (!rig || !rig.bones.leftArm || !rig.bones.leftForeArm) return null;
          const a = new THREE.Vector3(), b = new THREE.Vector3();
          rig.bones.leftArm.getWorldPosition(a);
          rig.bones.leftForeArm.getWorldPosition(b);
          const d = b.sub(a).normalize();
          return +(-d.y).toFixed(3); // ~0.95 relaxed down, ~0.75 combat guard, <0.65 A-pose
        };
        const npcs = this.entities.npcs
          .filter(n => n.root.visible)
          .map(n => ({
            id: n.id,
            poseActive: Boolean(n.poseRig),
            armDownY: measureArmDown(n.poseRig),
            clip: n.poseRig ? ('pose:' + n.stance) : (n.anim?.getActiveKey() || 'none'),
            time: n.poseRig ? this.elapsed : (n.anim?.mixer?.time || 0),
            weight: n.poseRig ? 1 : (n.anim?.getActiveAction()?.getEffectiveWeight?.() || 0),
          }));
        const enemies = this.entities.enemies
          .filter(e => e.alive && e.root.visible)
          .map(e => ({
            id: e.id,
            hasRig: Boolean(e.anim || e.poseRig),
            isWolfVariant: Boolean(e.isWolfVariant),
            poseActive: Boolean(e.poseRig),
            armDownY: measureArmDown(e.poseRig),
            clip: e.isWolfVariant ? (e.anim?.getActiveKey() || 'none') : (e.poseRig ? ('pose:' + e.state) : (e.anim?.getActiveKey() || 'none')),
            time: e.isWolfVariant ? (e.anim?.mixer?.time || 0) : (e.poseRig ? this.elapsed : (e.anim?.mixer?.time || 0)),
            weight: e.isWolfVariant ? (e.anim?.getActiveAction()?.getEffectiveWeight?.() || 0) : (e.poseRig ? 1 : 0),
          }));
        return {
          hero: {
            clip: h?.anim?.getActiveKey() || 'none',
            time: h?.anim?.mixer?.time || 0,
            weight: h?.anim?.getActiveAction()?.getEffectiveWeight?.() || 0,
            rightHandPos: { x: +handPos.x.toFixed(4), y: +handPos.y.toFixed(4), z: +handPos.z.toFixed(4) },
          },
          visibleNPCs: npcs,
          visibleEnemies: enemies,
        };
      },
    };
  }

  _computeCameraTargets() {
    const h = this.entities.hero;
    const hy = getHeight(h.x, h.z);
    const { yawOffset, pitch, dist, heightOverride, lookY } = this.camConfig;
    const horiz = heightOverride !== null ? dist : Math.cos(pitch) * dist;
    const vert = heightOverride !== null ? heightOverride : Math.sin(pitch) * dist + 0.9;
    const cx = h.x + Math.sin(yawOffset) * horiz;
    const cz = h.z + Math.cos(yawOffset) * horiz;
    const camGround = getHeight(cx, cz);
    const cy = Math.max(hy + vert, camGround + 1.15);
    return {
      pos: new THREE.Vector3(cx, cy, cz),
      look: new THREE.Vector3(h.x - Math.sin(yawOffset) * 1.4, hy + lookY, h.z - Math.cos(yawOffset) * 1.4),
    };
  }

  snapCameraToHero() {
    const h = this.entities.hero;
    if (!h) return;
    const t = this._computeCameraTargets();
    this.camCurrentPos.copy(t.pos);
    this.camCurrentLook.copy(t.look);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
  }

  checkExistingSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version) {
          this.ui.setHasSave(true);
          this.ui.syncDifficultyButtons(parsed.difficulty || 'normal');
        }
      }
    } catch (_) {}
  }

  getObjectivesList() {
    const st = this.state;
    const lvl = st.currentLevel || 'level1';
    const hasRelic = (id) => st.carriedRelics.includes(id) || st.relitRelics.includes(id);
    const charliCount = st.openedChests.filter(id => ['chest_east_road', 'chest_west_road', 'chest_north_camp'].includes(id)).length;
    const l1Waystones = st.activatedWaystones.filter(id => id.startsWith('ws_')).length;
    const l2Braziers  = st.activatedWaystones.filter(id => id.startsWith('brazier_l2_')).length;
    const elitesDone  = st.defeatedElites.length;

    const list = [];
    if (st.carriedRelics.length > 0 && lvl === 'level1') {
      list.push({
        id: 'obj_beacon',
        title: 'Relight the Great Beacon',
        subtitle: 'Emberhollow Village · Return carried Relic',
        category: 'main',
        level: 'level1',
        progress: st.relitRelics.length + '/3',
        reward: '+80 XP · Beacon Flame',
        target: { x: 0, z: 84 },
        done: false,
      });
    }

    list.push(
      // === 6 MAIN STORY MISSIONS (ACROSS ALL 3 LEVELS) ===
      {
        id: 'm1_beacon',
        title: 'M1: Beacon of Emberhollow',
        subtitle: 'Clear Creek Patrol blocking the North Bridge',
        category: 'main',
        level: 'level1',
        progress: Math.min(2, st.creekPatrolCleared) + '/2',
        reward: '+90 XP · 45g',
        target: lvl === 'level1' ? { x: 1, z: 47 } : { x: 0, z: 108 },
        done: st.creekPatrolCleared >= 2,
      },
      {
        id: 'm2_hearthstone',
        title: 'M2: The Hearthstone',
        subtitle: 'Hunt Alpha Fang in Pinecrest Woods & claim Relic',
        category: 'main',
        level: 'level1',
        progress: hasRelic('hearthstone') ? '1/1' : '0/1',
        reward: '+140 XP · Hearthstone Relic',
        target: lvl === 'level1' ? { x: 80, z: 12 } : { x: 0, z: 108 },
        done: hasRelic('hearthstone'),
      },
      {
        id: 'm3_quarry',
        title: 'M3: The Quarry Brand',
        subtitle: 'Storm Ironcrag Quarry & defeat Raider Captain Krell',
        category: 'main',
        level: 'level1',
        progress: hasRelic('quarry_brand') ? '1/1' : '0/1',
        reward: '+180 XP · Quarry Brand',
        target: lvl === 'level1' ? { x: -76, z: -44 } : { x: 0, z: 108 },
        done: hasRelic('quarry_brand'),
      },
      {
        id: 'm4_cinder_crown',
        title: 'M4: The Cinder Crown',
        subtitle: 'Ascend Cinder Keep & defeat Warden Skarn',
        category: 'main',
        level: 'level1',
        progress: hasRelic('cinder_crown') ? '1/1' : '0/1',
        reward: '+260 XP · Cinderplate Greathelm',
        target: lvl === 'level1' ? { x: 0, z: -115 } : { x: 0, z: 108 },
        done: hasRelic('cinder_crown'),
      },
      {
        id: 'm5_sunken_abbey',
        title: 'M5: The Sunken Abbey (L2)',
        subtitle: 'Light 2 Marsh Braziers & defeat Abbey Warden Morvath',
        category: 'main',
        level: 'level2',
        progress: st.defeatedBosses.includes('morvath_boss') ? 'Done' : (l2Braziers + '/2 Braziers'),
        reward: '+420 XP · Mythical Spectral Edge',
        target: lvl === 'level2' ? (l2Braziers < 2 ? { x: l2Braziers === 0 ? -24 : 24, z: l2Braziers === 0 ? 16 : -18 } : { x: 0, z: -102 }) : { x: 0, z: 58 },
        done: st.defeatedBosses.includes('morvath_boss'),
      },
      {
        id: 'm6_ashen_sovereign',
        title: 'M6: The Ashen Sovereign (L3)',
        subtitle: 'Breach Obsidian Gate & slay The Ashen Sovereign',
        category: 'main',
        level: 'level3',
        progress: st.defeatedBosses.includes('ashen_sovereign') ? 'Done' : '0/1 Boss',
        reward: '+650 XP · Legendary Blade & Crown',
        target: lvl === 'level3' ? { x: 0, z: -108 } : { x: 0, z: -122 },
        done: st.defeatedBosses.includes('ashen_sovereign'),
      },

      // === 6 FAMILY & FRONTIER SIDE MISSIONS ===
      {
        id: 's1_ed_ingots',
        title: "Ed's Stolen Ingots",
        subtitle: 'Recover 3 glowing Iron Ingot Crates from Raider camps',
        category: 'side',
        level: 'level1',
        progress: Math.min(3, st.collectedIngots.length) + '/3',
        reward: 'Rare Embersteel Blade + 120 XP',
        target: lvl === 'level1' ? { x: -46, z: -6 } : { x: 0, z: 108 },
        done: st.collectedIngots.length >= 3,
      },
      {
        id: 's2_leslie_herbs',
        title: "Leslie's Moonpetal Harvest",
        subtitle: 'Gather 4 glowing Moonpetal Herbs along Creek & Marsh',
        category: 'side',
        level: 'level1',
        progress: Math.min(4, st.collectedHerbs.length) + '/4',
        reward: 'Max Flasks 3→5 + 110 XP',
        target: lvl === 'level1' ? { x: 19, z: 43 } : { x: -12, z: 62 },
        done: st.collectedHerbs.length >= 4,
      },
      {
        id: 's3_mel_waystones',
        title: "Mel's Waystone Survey",
        subtitle: 'Activate 3 Frontier Waystones along valley trails',
        category: 'side',
        level: 'level1',
        progress: Math.min(3, l1Waystones) + '/3',
        reward: "Rare Ranger's Cloak & Wayfarer Ring",
        target: lvl === 'level1' ? { x: 30, z: 40 } : { x: 0, z: 108 },
        done: l1Waystones >= 3,
      },
      {
        id: 's4_charli_crates',
        title: "Charli's Smuggled Crates",
        subtitle: 'Open 3 marked Outpost Supply Chests on the roads',
        category: 'side',
        level: 'level1',
        progress: Math.min(3, charliCount) + '/3',
        reward: 'Rare Ironplate Helm & Gauntlets',
        target: lvl === 'level1' ? { x: 24, z: 48 } : { x: 0, z: 108 },
        done: charliCount >= 3,
      },
      {
        id: 's5_travis_arena',
        title: "Travis's Arena Trial",
        subtitle: 'Spar & defeat Travis in the East Village Ring',
        category: 'side',
        level: 'level1',
        progress: st.travisBeaten ? '1/1' : '0/1',
        reward: 'Mythical Champion Sunblade',
        target: { x: 48, z: 72 },
        done: !!st.travisBeaten,
      },
      {
        id: 's6_frontier_bounty',
        title: 'Bounty: Frontier Elites',
        subtitle: 'Slay Timberfang Matriarch & Quarry Crusher',
        category: 'side',
        level: 'level1',
        progress: Math.min(2, elitesDone) + '/2',
        reward: 'Guaranteed Rare/Mythical Drops + 180 XP',
        target: lvl === 'level1' ? { x: 48, z: -18 } : { x: 0, z: 108 },
        done: elitesDone >= 2,
      }
    );
    return list;
  }

  getActiveObjective() {
    const list = this.getObjectivesList();
    if (this.state.carriedRelics.length > 0 && (!this.state.activeObjectiveId || this.state.activeObjectiveId.startsWith('obj_'))) {
      const beaconObj = list.find((o) => o.id === 'obj_beacon');
      if (beaconObj && this.state.activeObjectiveId === 'obj_beacon') return beaconObj;
    }
    if (this.state.activeObjectiveId) {
      const found = list.find((o) => o.id === this.state.activeObjectiveId);
      if (found) return found;
    }
    return list.find((o) => !o.done) || list[0];
  }

  setActiveObjective(id) {
    const list = this.getObjectivesList();
    const found = list.find((o) => o.id === id);
    if (!found) return;
    this.state.activeObjectiveId = found.id;
    this.refreshHUD();
    this.save();
    this.ui.showToast('Tracking: ' + found.title);
  }

  getObjectiveText() {
    const obj = this.getActiveObjective();
    return obj ? obj.title : 'Explore Emberhollow';
  }

  refreshHUD() {
    const stats = this.getHeroStats();
    const h = this.entities.hero;
    const rollFrac = h ? (h.rollCooldown / Math.max(0.1, stats.rollCd)) : 0;
    this.ui.updateHUD(
      this.state,
      stats,
      this.currentRegion?.name || 'Emberhollow Village',
      this.getObjectiveText(),
      rollFrac,
      this.activeBoss || null,
      this.interactTarget || null
    );
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
    } catch (_) {}
  }

  resetSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
    location.reload();
  }

  getHeroStats() {
    const st = this.state;
    const lvl = st.level || 1;
    let dmg = 10 + (lvl - 1) * 3;
    let maxHp = 100 + (lvl - 1) * 14;
    let def = Math.floor((lvl - 1) * 1.2);
    let critPct = 5 + (lvl - 1) * 0.8;
    let speedBonus = 0;

    const eq = st.equipped || {};
    const activeW = st.activeWeaponSlot === 2 ? (eq.weapon2 || eq.weapon) : eq.weapon;
    const activeIds = [
      eq.head, eq.amulet, activeW, eq.offhand, eq.chest,
      eq.hands, eq.ring1, eq.legs, eq.ring2, eq.feet,
    ];
    for (const id of activeIds) {
      if (!id) continue;
      const it = GEAR_ITEMS[id];
      if (!it) continue;
      dmg += it.atk || 0;
      maxHp += it.hp || 0;
      def += it.def || 0;
      critPct += it.crit || 0;
      speedBonus += it.speed || 0;
    }
    if (st.atkBuffTimer > 0) dmg += 10;

    const moveSpeed = 6.6 * (1 + speedBonus);
    const rollCd = Math.max(0.45, 0.72 - speedBonus * 0.8);
    const maxFlasks = st.maxFlasks || 3;
    const xpBase = xpForLevel(lvl);
    const xpNeed = xpToNextLevel(lvl);
    const xpInLevel = Math.max(0, (st.xp || 0) - xpBase);

    return {
      dmg: Math.round(dmg),
      maxHp: Math.round(maxHp),
      def: Math.round(def),
      critChance: Math.min(0.65, critPct / 100),
      critPct: Math.round(critPct),
      moveSpeed,
      rollCd,
      maxFlasks,
      level: lvl,
      xp: st.xp || 0,
      xpInLevel,
      xpNeed,
    };
  }

  addXP(amount) {
    if (!amount || amount <= 0) return;
    const diff = DIFFICULTIES[this.state.difficulty] || DIFFICULTIES.normal;
    const gained = Math.round(amount * (diff.xpMult || 1));
    this.state.xp = (this.state.xp || 0) + gained;
    const h = this.entities.hero;
    if (h) this.spawnFloatingText(h.x, getHeight(h.x, h.z) + 2.3, h.z, '+' + gained + ' XP', 'xp');

    let leveled = false;
    while (this.state.level < MAX_HERO_LEVEL && this.state.xp >= xpForLevel(this.state.level + 1)) {
      this.state.level += 1;
      leveled = true;
    }
    if (leveled) {
      const stats = this.getHeroStats();
      this.state.hp = stats.maxHp;
      if (h) {
        this.entities.spawnBurst(h.x, getHeight(h.x, h.z) + 1.4, h.z, 0xffd95c, 26, 5.8);
        this.spawnFloatingText(h.x, getHeight(h.x, h.z) + 2.7, h.z, 'LEVEL UP! LV ' + this.state.level, 'gold');
      }
      this.audio.beaconRelight();
      this.ui.showToast('LEVEL UP! Ash reached Level ' + this.state.level + ' (+14 HP, +3 ATK, +1 DEF)!');
    }
    this.refreshHUD();
  }

  grantItem(itemId, silent = false) {
    const it = GEAR_ITEMS[itemId];
    if (!it) return false;
    if (this.state.bag.length >= 20) this.state.bag.shift();
    this.state.bag.push(itemId);
    if (!silent) this.ui.showToast('Obtained ' + it.name + ' (' + it.rarity.toUpperCase() + ')! Open Gear to equip.');
    this.save();
    return true;
  }

  equipItem(bagIdx, targetSlotId = null) {
    const itemId = this.state.bag[bagIdx];
    const it = GEAR_ITEMS[itemId];
    if (!it) return false;
    if (it.slot === 'supply') return this.useSupplyItem(bagIdx);
    if (it.slot === 'relic') return false;

    let slotKey = targetSlotId;
    if (!slotKey) {
      if (it.slot === 'weapon') {
        slotKey = this.state.activeWeaponSlot === 2 ? 'weapon2' : 'weapon';
      } else if (it.slot === 'ring') {
        slotKey = !this.state.equipped.ring1 ? 'ring1' : (!this.state.equipped.ring2 ? 'ring2' : 'ring1');
      } else {
        slotKey = it.slot;
      }
    } else if (slotKey === 'weapon' && this.state.activeWeaponSlot === 2) {
      slotKey = 'weapon2';
    }

    // Validate slot compatibility
    const valid =
      (it.slot === 'weapon' && (slotKey === 'weapon' || slotKey === 'weapon2')) ||
      (it.slot === 'ring' && (slotKey === 'ring1' || slotKey === 'ring2')) ||
      (it.slot === slotKey);
    if (!valid) return false;

    const prev = this.state.equipped[slotKey] || null;
    this.state.equipped[slotKey] = itemId;
    if (prev) {
      this.state.bag[bagIdx] = prev;
    } else {
      this.state.bag.splice(bagIdx, 1);
    }

    this.entities.applyHeroGear(this.state.equipped, this.state.activeWeaponSlot);
    const stats = this.getHeroStats();
    this.state.hp = Math.min(stats.maxHp, this.state.hp + (it.hp || 0));
    this.audio.coin();
    this.refreshHUD();
    this.ui.renderGearModal();
    this.save();
    return true;
  }

  unequipSlot(slotId) {
    const key = (slotId === 'weapon' && this.state.activeWeaponSlot === 2) ? 'weapon2' : slotId;
    const prev = this.state.equipped[key];
    if (!prev || this.state.bag.length >= 20) return false;
    this.state.equipped[key] = null;
    this.state.bag.push(prev);
    this.entities.applyHeroGear(this.state.equipped, this.state.activeWeaponSlot);
    this.refreshHUD();
    this.ui.renderGearModal();
    this.save();
    return true;
  }

  switchWeaponSlot(slotNum) {
    const n = slotNum === 2 ? 2 : 1;
    this.state.activeWeaponSlot = n;
    this.entities.applyHeroGear(this.state.equipped, n);
    this.audio.dodgeRoll();
    this.refreshHUD();
    this.ui.renderGearModal();
    this.save();
  }

  useSupplyItem(bagIdx) {
    const itemId = this.state.bag[bagIdx];
    const it = GEAR_ITEMS[itemId];
    if (!it || it.slot !== 'supply') return false;
    const stats = this.getHeroStats();
    if (it.healPct) {
      const heal = Math.round(stats.maxHp * it.healPct);
      this.state.hp = Math.min(stats.maxHp, this.state.hp + heal);
      const h = this.entities.hero;
      if (h) this.spawnFloatingText(h.x, getHeight(h.x, h.z) + 2.0, h.z, '+' + heal + ' HP', 'heal');
    }
    if (it.buffAtk) {
      this.state.atkBuffTimer = it.buffDur || 30;
      this.ui.showToast('Ember War Tonic active! +10 ATK for 30s');
    }
    this.state.bag.splice(bagIdx, 1);
    this.audio.flask();
    this.refreshHUD();
    this.ui.renderGearModal();
    this.save();
    return true;
  }

  buyGearItem(itemId) {
    const it = GEAR_ITEMS[itemId];
    if (!it) return false;
    if (this.state.gold < (it.price || 0) || this.state.shards < (it.shards || 0)) return false;
    this.state.gold -= (it.price || 0);
    this.state.shards -= (it.shards || 0);
    this.grantItem(itemId, true);
    this.audio.coin();
    this.ui.showToast('Acquired ' + it.name + '! Check Gear Paper-Doll to equip.');
    this.refreshHUD();
    this.save();
    return true;
  }

  async switchLevel(levelId) {
    const lvlCfg = getLevelConfig(levelId);
    if (!lvlCfg) return;
    this.ui.closeAllModals();
    this.ui.showLoading(15, 'Entering ' + lvlCfg.name + '…');
    this.state.currentLevel = lvlCfg.id;
    await this.world.buildLevel(lvlCfg.id, (pct) => this.ui.showLoading(15 + pct * 0.65, 'Building ' + lvlCfg.name + '…'));
    this.entities.clearLevelEntities();
    await this.entities.initNPCs(lvlCfg.id);
    await this.entities.initEnemies(DIFFICULTIES[this.state.difficulty], lvlCfg.id);

    const h = this.entities.hero;
    if (h) {
      h.x = lvlCfg.spawn.x;
      h.z = lvlCfg.spawn.z;
      h.rotY = Math.PI;
      h.root.position.set(h.x, getHeight(h.x, h.z), h.z);
      h.root.rotation.y = h.rotY;
    }
    this.currentRegion = lvlCfg.regions[0];
    if (lvlCfg.id === 'level1') {
      this.world.setBeaconLevel(this.state.relitRelics.length);
      for (const id of [...this.state.carriedRelics, ...this.state.relitRelics]) {
        this.world.setRelicCollected(id);
      }
    }
    // Restore opened chests / collected herbs / ingots / waystones visuals
    for (const c of this.world.chests) {
      if (this.state.openedChests.includes(c.id)) { c.opened = true; if (c.shimmer) c.shimmer.visible = false; }
    }
    for (const hb of this.world.herbs) {
      if (this.state.collectedHerbs.includes(hb.id)) { hb.collected = true; hb.group.visible = false; }
    }
    for (const ing of this.world.ingots) {
      if (this.state.collectedIngots.includes(ing.id)) { ing.collected = true; ing.group.visible = false; }
    }
    for (const ws of this.world.waystones) {
      if (this.state.activatedWaystones.includes(ws.id)) {
        ws.activated = true;
        ws.crystal.material.color.setHex(0x66ffd2);
        ws.crystal.material.emissive.setHex(0x18e09a);
        ws.crystal.material.emissiveIntensity = 1.3;
      }
    }

    this.snapCameraToHero();
    this.ui.showHUD();
    this.refreshHUD();
    this.save();
    this.ui.showToast('Arrived in ' + lvlCfg.name + ' (' + lvlCfg.recLevel + ')!');
  }

  async startGame(isNewGame = true) {
    this.audio.unlock();
    if (!isNewGame) {
      try {
        const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
        if (saved) this.state = { ...defaultState(saved.difficulty || 'normal'), ...saved };
      } catch (_) {}
    } else {
      this.state = defaultState(this.state.difficulty || 'normal');
    }

    this.ui.showLoading(5, 'Kindling Emberhollow…');

    const lvlCfg = getLevelConfig(this.state.currentLevel || 'level1');
    if (!this.started) {
      await this.world.buildLevel(lvlCfg.id, (pct, txt) => this.ui.showLoading(pct, txt));
      await this.entities.initHero(lvlCfg.spawn, this.state.equipped, this.state.activeWeaponSlot);
      await this.entities.initNPCs(lvlCfg.id);
      await this.entities.initEnemies(DIFFICULTIES[this.state.difficulty], lvlCfg.id);
      this.currentRegion = lvlCfg.regions[0];
      this.started = true;
    }

    this.world.setBeaconLevel(this.state.relitRelics.length);
    for (const id of [...this.state.carriedRelics, ...this.state.relitRelics]) {
      this.world.setRelicCollected(id);
    }

    const stats = this.getHeroStats();
    this.state.hp = Math.min(stats.maxHp, Math.max(20, this.state.hp || stats.maxHp));
    this.snapCameraToHero();

    this.ui.showLoading(100, 'Welcome to Emberhollow!');
    setTimeout(() => {
      this.ui.showHUD();
      this.refreshHUD();
      this.ui.showToast('Welcome to Emberhollow! Speak with Aaron or cross Pinecrest Creek.');
    }, 180);

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  setDifficulty(diffKey) {
    if (!DIFFICULTIES[diffKey]) return;
    this.state.difficulty = diffKey;
    this.ui.syncDifficultyButtons(diffKey);
    this.save();
    this.ui.showToast('Difficulty set to ' + DIFFICULTIES[diffKey].label);
  }

  onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  bindInputs() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      this.keys[k] = true;
      if (!this.started || this.paused) return;
      if (k === ' ' || k === 'j') { e.preventDefault(); this.triggerAttack(); }
      if (k === 'shift' || k === 'k') { e.preventDefault(); this.triggerRoll(); }
      if (k === 'e') { e.preventDefault(); this.triggerInteract(); }
      if (k === 'q') { e.preventDefault(); this.useFlask(); }
      if (k === 'm') { e.preventDefault(); this.ui.openMap(); }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });

    // Smooth 360° Touch & Mouse Camera Panning / Orbiting on open canvas
    const camDrag = { active: false, pointerId: null, lastX: 0, lastY: 0 };
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.started || this.paused || this.ui.isModalOpen()) return;
      if (camDrag.active) return;
      camDrag.active = true;
      camDrag.pointerId = e.pointerId;
      camDrag.lastX = e.clientX;
      camDrag.lastY = e.clientY;
      try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    window.addEventListener('pointermove', (e) => {
      if (!camDrag.active || e.pointerId !== camDrag.pointerId) return;
      const dx = e.clientX - camDrag.lastX;
      const dy = e.clientY - camDrag.lastY;
      camDrag.lastX = e.clientX;
      camDrag.lastY = e.clientY;
      this.camConfig.heightOverride = null;
      this.camConfig.yawOffset -= dx * 0.0075;
      this.camConfig.pitch = Math.max(0.22, Math.min(0.95, this.camConfig.pitch + dy * 0.0045));
    });
    const endCamDrag = (e) => {
      if (!camDrag.active || e.pointerId !== camDrag.pointerId) return;
      camDrag.active = false;
      camDrag.pointerId = null;
    };
    window.addEventListener('pointerup', endCamDrag);
    window.addEventListener('pointercancel', endCamDrag);
    this.canvas.addEventListener('wheel', (e) => {
      if (!this.started || this.paused || this.ui.isModalOpen()) return;
      e.preventDefault();
      this.camConfig.heightOverride = null;
      this.camConfig.dist = Math.max(6.5, Math.min(12.5, this.camConfig.dist + e.deltaY * 0.005));
    }, { passive: false });

    return; // UIController handles touch stick & action buttons
    // Dynamic floating left thumbstick
    const zone = document.getElementById('stick-zone');
    const base = document.getElementById('stick-base');
    const knob = document.getElementById('stick-knob');
    let stickId = null;
    let originX = 0, originY = 0;
    const maxR = 46;

    const resetStick = () => {
      stickId = null;
      this.stickVec.x = 0; this.stickVec.y = 0;
      base.style.opacity = '0.58';
      base.style.left = '22px';
      base.style.bottom = '22px';
      base.style.top = 'auto';
      knob.style.transform = 'translate(-50%, -50%)';
    };

    zone.addEventListener('pointerdown', (e) => {
      if (stickId !== null) return;
      this.audio.unlock();
      stickId = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      const rect = zone.getBoundingClientRect();
      originX = e.clientX;
      originY = e.clientY;
      base.style.opacity = '0.96';
      base.style.left = Math.max(12, Math.min(rect.width - 122, e.clientX - rect.left - 59)) + 'px';
      base.style.top = Math.max(12, Math.min(rect.height - 122, e.clientY - rect.top - 59)) + 'px';
      base.style.bottom = 'auto';
    });

    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickId) return;
      let dx = e.clientX - originX;
      let dy = e.clientY - originY;
      const d = Math.hypot(dx, dy);
      if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
      this.stickVec.x = dx / maxR;
      this.stickVec.y = dy / maxR;
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    });

    zone.addEventListener('pointerup', (e) => { if (e.pointerId === stickId) resetStick(); });
    zone.addEventListener('pointercancel', (e) => { if (e.pointerId === stickId) resetStick(); });

    const bindBtn = (id, fn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlock();
        fn();
      });
    };
    bindBtn('btn-attack', () => this.triggerAttack());
    bindBtn('btn-roll', () => this.triggerRoll());
    bindBtn('btn-interact', () => this.triggerInteract());
    bindBtn('btn-flask', () => this.useFlask());
  }

  getActiveEnemies() {
    const list = this.entities.enemies.filter((e) => e.alive);
    if (this.entities.sparringTravis && this.entities.sparringTravis.alive) {
      list.push(this.entities.sparringTravis);
    }
    return list;
  }

  triggerAttack() {
    const h = this.entities.hero;
    if (!h || this.paused || h.rollTimer > 0) return;
    if (h.attackTimer > 0.12) return;

    h.attackStep = h.comboWindow > 0 ? (h.attackStep % 3) + 1 : 1;
    const isFinisher = h.attackStep === 3;
    h.attackDuration = isFinisher ? 0.52 : 0.40;
    h.attackTimer = h.attackDuration;
    h.comboWindow = 0.92;
    h.hitApplied = false;
    this.combatStanceTimer = 3.2;

    // Soft lock-on to nearest enemy or crate within 6.2m so mobile strikes feel snappy & fair
    let target = null, bestD = 6.2;
    for (const e of this.getActiveEnemies()) {
      const d = Math.hypot(e.x - h.x, e.z - h.z);
      if (d < bestD) { bestD = d; target = e; }
    }
    if (!target) {
      for (const c of this.world.crates) {
        if (c.broken) continue;
        const d = Math.hypot(c.x - h.x, c.z - h.z);
        if (d < 5.0 && d < bestD) { bestD = d; target = c; }
      }
    }
    if (target) {
      h.rotY = Math.atan2(target.x - h.x, target.z - h.z);
    }

    // Play REAL embedded sword combo animation on Ash's skeleton!
    const comboClips = ['slash', 'attack_high', 'heavy'];
    if (h.anim) {
      h.anim.play(comboClips[h.attackStep - 1], {
        oneShot: true,
        forceRestart: true,
        duration: h.attackDuration,
        fade: 0.06,
      });
    }

    const lunge = isFinisher ? 6.6 : 4.8;
    h.velX = Math.sin(h.rotY) * lunge;
    h.velZ = Math.cos(h.rotY) * lunge;
    this.audio.swordSwing(h.attackStep);
  }

  triggerRoll() {
    const h = this.entities.hero;
    if (!h || this.paused || h.rollTimer > 0 || h.rollCooldown > 0) return;

    const stats = this.getHeroStats();
    const diff = DIFFICULTIES[this.state.difficulty];

    let inX = this.ui.stick.dx, inZ = this.ui.stick.dy;
    if (this.keys.a || this.keys.arrowleft) inX -= 1;
    if (this.keys.d || this.keys.arrowright) inX += 1;
    if (this.keys.w || this.keys.arrowup) inZ -= 1;
    if (this.keys.s || this.keys.arrowdown) inZ += 1;
    const yaw = this.camConfig.yawOffset;
    const dx = inX * Math.cos(yaw) + inZ * Math.sin(yaw);
    const dz = -inX * Math.sin(yaw) + inZ * Math.cos(yaw);
    const len = Math.hypot(dx, dz);
    if (len > 0.15) {
      h.rollDirX = dx / len;
      h.rollDirZ = dz / len;
      h.rotY = Math.atan2(h.rollDirX, h.rollDirZ);
    } else {
      h.rollDirX = Math.sin(h.rotY);
      h.rollDirZ = Math.cos(h.rotY);
    }

    h.attackTimer = 0;
    h.rollTimer = 0.36;
    h.rollCooldown = stats.rollCd;
    h.iFrameTimer = 0.45 + diff.iFrameBonus;

    if (h.anim) {
      h.anim.play('dodge', { oneShot: true, forceRestart: true, duration: 0.42, fade: 0.05 });
    }

    this.entities.spawnBurst(h.x, getHeight(h.x, h.z) + 0.3, h.z, 0xd8c3a5, 7, 3.2);
    this.audio.dodgeRoll();
  }

  useFlask() {
    if (this.paused || !this.entities.hero) return;
    const stats = this.getHeroStats();
    if (this.state.flasks <= 0) {
      this.ui.showToast('No flasks left — visit Leslie at her cottage for a free refill!');
      return;
    }
    if (this.state.hp >= stats.maxHp) {
      this.ui.showToast('Health is already full!');
      return;
    }
    this.state.flasks -= 1;
    const heal = Math.round(stats.maxHp * 0.48);
    this.state.hp = Math.min(stats.maxHp, this.state.hp + heal);
    const h = this.entities.hero;
    this.entities.spawnBurst(h.x, getHeight(h.x, h.z) + 1.1, h.z, 0x56f0b0, 10, 3.4);
    this.spawnFloatingText(h.x, getHeight(h.x, h.z) + 2.1, h.z, '+' + heal + ' HP', 'heal');
    this.audio.flask();
    this.refreshHUD();
    this.save();
  }

  triggerInteract() {
    if (this.paused || !this.interactTarget) return;
    const t = this.interactTarget;
    if (t.kind === 'npc') {
      if (t.npc.id === 'aaron') this.state.talkedAaron = true;
      this.ui.openNPCModal(t.npc);
    } else if (t.kind === 'relic') {
      this.collectRelic(t.relic);
    } else if (t.kind === 'beacon') {
      this.relightBeacon();
    } else if (t.kind === 'chest') {
      this.openChest(t.chest);
    } else if (t.kind === 'herb') {
      this.collectHerb(t.herb);
    } else if (t.kind === 'ingot') {
      this.collectIngot(t.ingot);
    } else if (t.kind === 'waystone') {
      this.activateWaystone(t.waystone);
    } else if (t.kind === 'gate') {
      this.switchLevel(t.gate.targetLevel);
    }
  }

  openChest(c) {
    if (c.opened) return;
    c.opened = true;
    if (c.shimmer) c.shimmer.visible = false;
    if (!this.state.openedChests.includes(c.id)) this.state.openedChests.push(c.id);
    this.state.gold += c.gold || 30;
    this.state.shards += c.shards || 1;
    this.entities.spawnBurst(c.x, getHeight(c.x, c.z) + 1.1, c.z, 0xffd95c, 18, 4.8);
    this.audio.coin();
    let msg = 'Opened ' + c.label + '! +' + (c.gold || 30) + 'g';
    if (c.itemId && GEAR_ITEMS[c.itemId]) {
      this.grantItem(c.itemId, true);
      msg += ' · ' + GEAR_ITEMS[c.itemId].name;
    }
    this.addXP(45);
    this.ui.showToast(msg);
    // Check Charli's Smuggled Crates mission (3 marked chests)
    const charliCount = this.state.openedChests.filter(id => ['chest_east_road', 'chest_west_road', 'chest_north_camp'].includes(id)).length;
    if (charliCount >= 3 && !this.state.completedMissions.includes('s4_charli_crates')) {
      this.state.completedMissions.push('s4_charli_crates');
      this.grantItem('ironplate_helm', true);
      this.grantItem('ironplate_gauntlets', true);
      this.addXP(120);
      this.ui.showToast("Mission Complete: Charli's Smuggled Crates! Won Rare Ironplate Helm & Gauntlets!");
    }
    this.refreshHUD();
    this.save();
  }

  collectHerb(hb) {
    if (hb.collected) return;
    hb.collected = true;
    hb.group.visible = false;
    if (!this.state.collectedHerbs.includes(hb.id)) this.state.collectedHerbs.push(hb.id);
    this.entities.spawnBurst(hb.x, getHeight(hb.x, hb.z) + 0.6, hb.z, 0x8ef7ff, 12, 3.8);
    this.audio.flask();
    this.addXP(30);
    const cnt = this.state.collectedHerbs.length;
    if (cnt >= 4 && !this.state.completedMissions.includes('s2_leslie_herbs')) {
      this.state.completedMissions.push('s2_leslie_herbs');
      this.state.maxFlasks = 5;
      this.state.flasks = 5;
      this.state.hp = this.getHeroStats().maxHp;
      this.addXP(110);
      this.ui.showToast("Mission Complete: Leslie's Moonpetal Harvest! Max Flasks increased 3 → 5 & Full Heal!");
    } else {
      this.ui.showToast('Gathered Moonpetal Herb (' + Math.min(4, cnt) + '/4)');
    }
    this.refreshHUD();
    this.save();
  }

  collectIngot(ing) {
    if (ing.collected) return;
    ing.collected = true;
    ing.group.visible = false;
    if (!this.state.collectedIngots.includes(ing.id)) this.state.collectedIngots.push(ing.id);
    this.entities.spawnBurst(ing.x, getHeight(ing.x, ing.z) + 0.8, ing.z, 0xffb347, 14, 4.2);
    this.audio.coin();
    this.addXP(35);
    const cnt = this.state.collectedIngots.length;
    if (cnt >= 3 && !this.state.completedMissions.includes('s1_ed_ingots')) {
      this.state.completedMissions.push('s1_ed_ingots');
      this.grantItem('embersteel_blade', true);
      this.addXP(120);
      this.ui.showToast("Mission Complete: Ed's Stolen Ingots! Crafted Rare Embersteel Blade!");
    } else {
      this.ui.showToast('Recovered Stolen Iron Ingots (' + Math.min(3, cnt) + '/3)');
    }
    this.refreshHUD();
    this.save();
  }

  activateWaystone(ws) {
    if (ws.activated) return;
    ws.activated = true;
    ws.crystal.material.color.setHex(0x66ffd2);
    ws.crystal.material.emissive.setHex(0x18e09a);
    ws.crystal.material.emissiveIntensity = 1.4;
    if (!this.state.activatedWaystones.includes(ws.id)) this.state.activatedWaystones.push(ws.id);
    this.entities.spawnBurst(ws.x, getHeight(ws.x, ws.z) + 3.0, ws.z, 0x66ffd2, 20, 5.2);
    this.audio.beaconRelight();
    this.addXP(55);
    const l1Ws = this.state.activatedWaystones.filter(id => id.startsWith('ws_')).length;
    if (l1Ws >= 3 && !this.state.completedMissions.includes('s3_mel_waystones')) {
      this.state.completedMissions.push('s3_mel_waystones');
      this.grantItem('rangers_cloak', true);
      this.grantItem('wayfarer_ring', true);
      this.addXP(130);
      this.ui.showToast("Mission Complete: Mel's Waystone Survey! Won Rare Ranger's Cloak & Wayfarer Ring!");
    } else {
      this.ui.showToast('Activated ' + ws.label + '!');
    }
    this.refreshHUD();
    this.save();
  }

  collectRelic(relic) {
    if (this.state.carriedRelics.includes(relic.id) || this.state.relitRelics.includes(relic.id)) return;
    this.state.carriedRelics.push(relic.id);
    this.world.setRelicCollected(relic.id);
    this.entities.spawnBurst(relic.x, getHeight(relic.x, relic.z) + 2.0, relic.z, 0xffaa33, 18, 5.2);
    this.audio.beaconRelight();
    this.ui.showToast('Claimed ' + relic.name + '! Return to the Great Beacon in Emberhollow Village.');
    this.refreshHUD();
    this.save();
  }

  relightBeacon() {
    if (this.state.carriedRelics.length === 0) {
      this.ui.showToast('Recover an Ember Relic from the Cinderwilds to relight the Beacon!');
      return;
    }
    const newlyLit = [...this.state.carriedRelics];
    for (const id of newlyLit) {
      if (!this.state.relitRelics.includes(id)) this.state.relitRelics.push(id);
    }
    this.state.carriedRelics = [];
    this.world.setBeaconLevel(this.state.relitRelics.length);
    this.entities.spawnBurst(0, getHeight(0, 84) + 3.0, 84, 0xffbb44, 24, 6.2);
    this.audio.beaconRelight();
    this.ui.showToast('Great Beacon flares higher! (' + this.state.relitRelics.length + '/3 Relics lit)');
    this.refreshHUD();
    this.save();

    if (this.state.relitRelics.length >= 3 && !this.state.victoryShown) {
      this.state.victoryShown = true;
      this.save();
      setTimeout(() => this.ui.openModal('victory-modal'), 550);
    }
  }

  upgradeWeapon() {
    const next = WEAPON_TIERS[this.state.weaponTier + 1];
    if (!next || next.special) return;
    if (this.state.gold < next.gold || this.state.shards < next.shards) return;
    this.state.gold -= next.gold;
    this.state.shards -= next.shards;
    this.state.weaponTier += 1;
    this.entities.applyWeaponVisual(this.state.weaponTier);
    this.audio.coin();
    this.ui.showToast('Forged ' + next.name + ' (' + next.dmg + ' DMG)!');
    this.refreshHUD();
    this.save();
  }

  upgradeArmor() {
    const next = ARMOR_TIERS[this.state.armorTier + 1];
    if (!next) return;
    if (this.state.gold < next.gold || this.state.shards < next.shards) return;
    this.state.gold -= next.gold;
    this.state.shards -= next.shards;
    this.state.armorTier += 1;
    this.state.hp = next.maxHp;
    this.audio.coin();
    this.ui.showToast('Equipped ' + next.name + ' (' + next.maxHp + ' HP)!');
    this.refreshHUD();
    this.save();
  }

  healAtLeslie() {
    const stats = this.getHeroStats();
    this.state.hp = stats.maxHp;
    this.state.flasks = stats.maxFlasks;
    this.audio.flask();
    this.ui.showToast('Leslie restored your health and refilled all ' + stats.maxFlasks + ' flasks!');
    this.refreshHUD();
    this.save();
  }

  claimBounty(id) {
    const b = BOUNTIES.find((x) => x.id === id);
    if (!b || this.state.claimedBounties.includes(id)) return;
    if ((this.state.kills[b.targetType] || 0) < b.need) return;
    this.state.claimedBounties.push(id);
    this.state.gold += b.gold;
    this.state.shards += b.shards;
    this.audio.coin();
    this.ui.showToast('Bounty complete! +' + b.gold + ' Gold, +' + b.shards + ' Ember Shards');
    this.refreshHUD();
    this.save();
  }

  buyVaultItem(id) {
    const item = VAULT_ITEMS.find((x) => x.id === id);
    if (!item || this.state.ownedItems.includes(id)) return;
    if (this.state.relitRelics.length < item.reqBeacon || this.state.gold < item.gold) return;
    this.state.gold -= item.gold;
    this.state.ownedItems.push(id);
    if (id === 'flask_pouch') this.state.flasks = 5;
    this.audio.coin();
    this.ui.showToast('Acquired ' + item.name + '!');
    this.refreshHUD();
    this.save();
  }

  beginTravisSpar() {
    const h = this.entities.hero;
    if (!h) return;
    h.x = 41.5; h.z = 72.0; h.rotY = Math.PI * 0.5;
    h.root.position.set(h.x, getHeight(h.x, h.z), h.z);
    this.entities.startTravisSpar(DIFFICULTIES[this.state.difficulty]);
    this.ui.showToast('Sparring match started! Roll through Travis’s swings!');
  }

  fastTravel(regionId) {
    const lvlCfg = getLevelConfig(this.state.currentLevel || 'level1');
    const reg = lvlCfg.regions.find((r) => r.id === regionId);
    if (!reg || !this.entities.hero) return;
    if (this.entities.sparringTravis) this.entities.endTravisSpar();
    const h = this.entities.hero;
    h.x = reg.spawn.x;
    h.z = reg.spawn.z;
    h.root.position.set(h.x, getHeight(h.x, h.z), h.z);
    this.snapCameraToHero();
    this.currentRegion = reg;
    this.refreshHUD();
    this.ui.showToast('Fast-traveled to ' + reg.name);
    this.audio.dodgeRoll();
  }

  spawnFloatingText(wx, wy, wz, text, kind = 'dmg') {
    const v = new THREE.Vector3(wx, wy, wz).project(this.camera);
    if (v.z > 1) return;
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    this.ui.spawnFloatingText(x, y, text, kind);
  }

  checkRegionDiscovery() {
    const h = this.entities.hero;
    if (!h) return;
    const lvlCfg = getLevelConfig(this.state.currentLevel || 'level1');
    for (const reg of lvlCfg.regions) {
      if (reg.bounds(h.x, h.z)) {
        if (this.currentRegion.id !== reg.id) {
          this.currentRegion = reg;
          this.refreshHUD();
          if (!this.state.discovered.includes(reg.id)) {
            this.state.discovered.push(reg.id);
            this.ui.showToast('Discovered ' + reg.name + '! Waystone unlocked on Map.');
            this.save();
          }
        }
        break;
      }
    }
  }

  updateHero(dt) {
    const h = this.entities.hero;
    if (!h) return;
    const stats = this.getHeroStats();

    if (h.comboWindow > 0) h.comboWindow -= dt;
    if (h.rollCooldown > 0) {
      h.rollCooldown = Math.max(0, h.rollCooldown - dt);
      
    }
    if (h.iFrameTimer > 0) h.iFrameTimer -= dt;
    if (h.counterBuffTimer > 0) h.counterBuffTimer -= dt;
    if (this.combatStanceTimer > 0) this.combatStanceTimer -= dt;
    if (h.hurtTimer > 0) {
      h.hurtTimer -= dt;
      if (h.hurtTimer <= 0) this.entities.clearFlash(h.model);
    }

    let inX = this.ui.stick.dx;
    let inZ = this.ui.stick.dy;
    if (this.keys.a || this.keys.arrowleft) inX -= 1;
    if (this.keys.d || this.keys.arrowright) inX += 1;
    if (this.keys.w || this.keys.arrowup) inZ -= 1;
    if (this.keys.s || this.keys.arrowdown) inZ += 1;
    const yaw = this.camConfig.yawOffset;
    let moveX = inX * Math.cos(yaw) + inZ * Math.sin(yaw);
    let moveZ = -inX * Math.sin(yaw) + inZ * Math.cos(yaw);
    const mLen = Math.hypot(moveX, moveZ);
    if (mLen > 1) { moveX /= mLen; moveZ /= mLen; }

    if (h.rollTimer > 0) {
      h.rollTimer -= dt;
      const rollSpd = 12.6;
      const next = this.world.resolveCollisions(h.x + h.rollDirX * rollSpd * dt, h.z + h.rollDirZ * rollSpd * dt);
      h.x = next.x; h.z = next.z;
    } else if (h.attackTimer > 0) {
      h.attackTimer -= dt;
      const prog = 1 - Math.max(0, h.attackTimer / h.attackDuration);
      h.velX *= Math.pow(0.05, dt);
      h.velZ *= Math.pow(0.05, dt);
      const next = this.world.resolveCollisions(h.x + h.velX * dt, h.z + h.velZ * dt);
      h.x = next.x; h.z = next.z;

      // Golden sword slash arc sweeps cleanly during active strike window
      h.slashArc.material.opacity = prog > 0.14 && prog < 0.72 ? Math.sin(prog * Math.PI) * 0.85 : 0;
      h.slashArc.rotation.z = h.attackStep === 2 ? 0.6 - prog * 1.4 : -0.6 + prog * 1.4;
      h.slashArc.scale.setScalar(h.attackStep === 3 ? 1.25 : 1.0);

      if (!h.hitApplied && prog >= 0.30) {
        h.hitApplied = true;
        this.applyHeroAttackHit();
      }
      if (h.attackTimer <= 0) {
        h.slashArc.material.opacity = 0;
      }
    } else {
      h.slashArc.material.opacity = 0;
      if (mLen > 0.08) {
        h.moving = true;
        const spd = stats.moveSpeed * Math.min(1, mLen);
        const next = this.world.resolveCollisions(h.x + moveX * spd * dt, h.z + moveZ * spd * dt);
        h.x = next.x; h.z = next.z;
        const targetRot = Math.atan2(moveX, moveZ);
        let diff = targetRot - h.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        h.rotY += diff * Math.min(1, dt * 15);
        if (h.anim) h.anim.play(mLen > 0.45 ? 'run' : 'walk', { fade: 0.09, timeScale: 1.05 });
      } else {
        h.moving = false;
        if (h.anim) h.anim.play(this.combatStanceTimer > 0 ? 'combat_idle' : 'idle', { fade: 0.12 });
      }
    }

    if (h.anim) h.anim.mixer.update(dt);
    const y = getHeight(h.x, h.z);
    h.root.position.set(h.x, y, h.z);
    h.root.rotation.y = h.rotY;
  }

  applyHeroAttackHit() {
    const h = this.entities.hero;
    const stats = this.getHeroStats();
    const isFinisher = h.attackStep === 3;
    const reach = isFinisher ? 3.55 : 3.05;
    let dmgMult = isFinisher ? 1.45 : (h.attackStep === 2 ? 1.12 : 1.0);
    if (h.counterBuffTimer > 0) {
      dmgMult *= 1.35;
      h.counterBuffTimer = 0;
    }

    const fwdX = Math.sin(h.rotY), fwdZ = Math.cos(h.rotY);

    // Hit enemies
    for (const e of this.getActiveEnemies()) {
      const dx = e.x - h.x, dz = e.z - h.z;
      const dist = Math.hypot(dx, dz);
      if (dist > reach + (e.isBoss ? 0.65 : 0.25)) continue;
      const dot = dist > 0.01 ? (dx * fwdX + dz * fwdZ) / dist : 1;
      if (dot < -0.15) continue;

      const isCrit = Math.random() < (isFinisher ? stats.critChance + 0.15 : stats.critChance);
      const dmg = Math.round(stats.dmg * dmgMult * (isCrit ? 1.5 : 1.0));
      e.hp = Math.max(0, e.hp - dmg);
      e.hitFlash = 0.14;
      this.entities.flashModel(e.model, 0xffffff);

      const kb = (e.isBoss ? 3.2 : 6.4) * (isFinisher ? 1.35 : 1.0);
      if (dist > 0.01) { e.knockX = (dx / dist) * kb; e.knockZ = (dz / dist) * kb; }

      this.hitStop = isFinisher ? 0.055 : 0.032;
      this.camShake = isFinisher ? 0.24 : 0.12;
      this.entities.spawnBurst(e.x, getHeight(e.x, e.z) + 1.1, e.z, isCrit ? 0xffe066 : 0xff7a33, isCrit ? 12 : 8, 4.8);
      this.spawnFloatingText(e.x, getHeight(e.x, e.z) + e.height + 0.35, e.z, isCrit ? dmg + '!' : String(dmg), isCrit ? 'crit' : 'dmg');
      this.audio.swordHit(isCrit);

      if (e.hp <= 0) this.onEnemyDefeated(e);
    }

    // Smash breakables (crates, barrels, supply stacks) with flying 3D splinters & collectible drops!
    for (const c of this.world.crates) {
      if (c.broken) continue;
      const dx = c.x - h.x, dz = c.z - h.z;
      const d = Math.hypot(dx, dz);
      if (d > reach + 1.15) continue;
      const dot = d > 0.01 ? (dx * fwdX + dz * fwdZ) / d : 1;
      if (d > 2.3 && dot < -0.35) continue;

      this.world.breakCrate(c);
      const cy = getHeight(c.x, c.z);
      this.entities.spawnSplinters(c.x, cy + 0.35, c.z, c.kind);
      this.entities.spawnBurst(c.x, cy + 0.75, c.z, 0xdfb06a, 8, 4.0);
      this.camShake = Math.max(this.camShake, 0.10);
      this.audio.crateSmash(c.kind);

      // Drop glowing bouncing collectible Gold coins + occasional Ember Shard or Health Orb
      const [gMin, gMax] = c.goldRange || [8, 14];
      const totalGold = gMin + Math.floor(Math.random() * (gMax - gMin + 1));
      const coinCount = 2;
      const perCoin = Math.max(3, Math.round(totalGold / coinCount));
      for (let ci = 0; ci < coinCount; ci++) {
        this.entities.spawnLootDrop(c.x, c.z, 'gold', perCoin);
      }
      if (Math.random() < 0.30) {
        this.entities.spawnLootDrop(c.x, c.z, 'shard', 1);
      } else if (this.state.hp < stats.maxHp && Math.random() < 0.45) {
        this.entities.spawnLootDrop(c.x, c.z, 'health', 18);
      }
      this.save();
    }
  }

  onEnemyDefeated(e) {
    e.alive = false;
    e.root.visible = false;
    e.teleRing.visible = false;
    this.entities.spawnBurst(e.x, getHeight(e.x, e.z) + 1.0, e.z, 0xffaa44, 16, 5.2);

    if (e.id === 'travis_spar') {
      this.entities.endTravisSpar();
      this.state.gold += 40;
      if (!this.state.travisBeaten) {
        this.state.travisBeaten = true;
        this.grantItem('champion_sunblade', true);
        this.addXP(160);
        this.ui.showToast('You beat Travis! Won Mythical Champion Sunblade + 160 XP + 40 Gold!');
      } else {
        this.ui.showToast('Great sparring match! Travis tossed you +40 Gold.');
      }
      this.audio.beaconRelight();
      this.refreshHUD();
      this.save();
      return;
    }

    this.state.gold += e.gold;
    let shardMsg = '';
    if (Math.random() < e.shardChance) {
      this.state.shards += 1;
      shardMsg = ' +1 Shard';
    }
    if (this.state.kills[e.type] !== undefined) {
      this.state.kills[e.type] += 1;
    }
    this.spawnFloatingText(e.x, getHeight(e.x, e.z) + 1.8, e.z, '+' + e.gold + 'g' + shardMsg, 'gold');

    if (e.xp) this.addXP(e.xp);
    if (e.missionTag === 'creek_patrol') {
      this.state.creekPatrolCleared = (this.state.creekPatrolCleared || 0) + 1;
      if (this.state.creekPatrolCleared === 2 && !this.state.completedMissions.includes('m1_beacon')) {
        this.state.completedMissions.push('m1_beacon');
        this.state.gold += 45;
        this.addXP(90);
        this.ui.showToast('Mission Complete: Beacon of Emberhollow! North Bridge is clear (+90 XP, +45g)!');
      }
    }
    if (e.isElite && !this.state.defeatedElites.includes(e.id)) {
      this.state.defeatedElites.push(e.id);
    }
    if (e.isBoss && !this.state.defeatedBosses.includes(e.id)) {
      this.state.defeatedBosses.push(e.id);
    }
    if (e.dropItem && GEAR_ITEMS[e.dropItem]) {
      this.grantItem(e.dropItem, false);
    }
    if (e.bonusDrop && GEAR_ITEMS[e.bonusDrop]) {
      this.grantItem(e.bonusDrop, false);
    }
    if (!e.isBoss) {
      e.respawnTimer = 42;
    } else if (e.id === 'warden_skarn') {
      this.ui.showToast('Warden Skarn has fallen! Claim The Cinder Crown & enter Level 2 Blackfen Marsh!');
    } else if (e.id === 'morvath_boss') {
      this.ui.showToast('Abbey Warden Morvath defeated! Enter the northern Realm Gate to Obsidian Caldera (L3)!');
    } else if (e.id === 'ashen_sovereign') {
      this.ui.showToast("The Ashen Sovereign has fallen! Claimed the Legendary Sovereign's Blade & Crown!");
    }
    this.refreshHUD();
    this.save();
  }

  updateEnemies(dt) {
    const h = this.entities.hero;
    if (!h) return;
    const diff = DIFFICULTIES[this.state.difficulty];
    const all = [...this.entities.enemies];
    if (this.entities.sparringTravis) all.push(this.entities.sparringTravis);

    let activeBoss = null;

    for (const e of all) {
      if (!e.alive) {
        if (e.respawnTimer > 0) {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0 && Math.hypot(h.x - e.homeX, h.z - e.homeZ) > 22) {
            e.alive = true;
            e.hp = e.maxHp;
            e.x = e.homeX; e.z = e.homeZ;
            e.state = 'idle';
            e.root.visible = true;
            e.root.position.set(e.x, getHeight(e.x, e.z), e.z);
          }
        }
        continue;
      }

      const dist = Math.hypot(h.x - e.x, h.z - e.z);
      // Distance cull far-away off-region enemies
      e.root.visible = dist < 34 || e.id === 'travis_spar';
      if (!e.root.visible) continue;

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        if (e.hitFlash <= 0) this.entities.clearFlash(e.model);
      }
      if (e.attackCooldown > 0) e.attackCooldown -= dt;

      if (Math.abs(e.knockX) > 0.05 || Math.abs(e.knockZ) > 0.05) {
        const next = this.world.resolveCollisions(e.x + e.knockX * dt, e.z + e.knockZ * dt);
        e.x = next.x; e.z = next.z;
        e.knockX *= Math.pow(0.01, dt);
        e.knockZ *= Math.pow(0.01, dt);
      }

      const aggroR = e.isBoss ? 22 : 14;
      const leashR = e.isBoss ? 30 : 24;

      if (e.isBoss && dist < 26) activeBoss = e;

      if (e.state === 'windup') {
        e.stateTimer -= dt;
        e.teleRing.visible = diff.showTelegraph; // STRICTLY Squire-only!
        if (e.teleRing.visible) {
          e.teleRing.scale.setScalar(1 + Math.sin(this.elapsed * 20) * 0.06);
        }
        if (e.stateTimer <= 0) {
          e.state = 'strike';
          e.stateTimer = 0.28;
          e.teleRing.visible = false;
          if (e.isWolfVariant && e.anim) {
            e.anim.play('attack', { oneShot: true, forceRestart: true, duration: 0.65, fade: 0.06 });
          }
          this.resolveEnemyStrike(e, diff);
        }
      } else if (e.state === 'strike') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'chase';
          e.attackCooldown = e.isBoss ? 1.15 : 1.35;
        }
      } else {
        e.teleRing.visible = false;
        const homeDist = Math.hypot(e.x - e.homeX, e.z - e.homeZ);
        if (dist < aggroR && homeDist < leashR) {
          const dirX = (h.x - e.x) / Math.max(0.01, dist);
          const dirZ = (h.z - e.z) / Math.max(0.01, dist);
          e.rotY = Math.atan2(dirX, dirZ);

          if (dist <= e.range && e.attackCooldown <= 0) {
            e.state = 'windup';
            e.stateTimer = e.isBoss ? 0.68 : 0.56;
            if (e.isWolfVariant && e.anim) {
              e.anim.play('idle_2_headlow', { fade: 0.08 });
            }
            if (e.id === 'warden_skarn') this.entities.flashModel(e.model, 0xff5a18);
          } else if (dist > e.range * 0.85) {
            e.state = 'chase';
            const next = this.world.resolveCollisions(e.x + dirX * e.speed * dt, e.z + dirZ * e.speed * dt);
            e.x = next.x; e.z = next.z;
            if (e.anim) e.anim.play('run', { fade: 0.10 });
          } else {
            e.state = 'idle';
            if (e.isWolfVariant && e.anim) e.anim.play('idle', { fade: 0.10 });
          }
        } else if (homeDist > 1.5) {
          e.state = 'return';
          const dirX = (e.homeX - e.x) / homeDist;
          const dirZ = (e.homeZ - e.z) / homeDist;
          e.rotY = Math.atan2(dirX, dirZ);
          e.x += dirX * e.speed * 0.6 * dt;
          e.z += dirZ * e.speed * 0.6 * dt;
          if (e.anim) e.anim.play('walk', { fade: 0.10 });
        } else {
          e.state = 'idle';
          if (e.isWolfVariant && e.anim) e.anim.play('idle', { fade: 0.12 });
        }
      }

      this.entities.updateEnemyPose(e, dt, this.elapsed);

      e.root.position.set(e.x, getHeight(e.x, e.z), e.z);
      e.root.rotation.y = e.rotY;

      if (e.hpBarGroup) {
        e.hpBarGroup.visible = e.hp < e.maxHp;
        if (e.hpBarGroup.visible) {
          e.hpBarGroup.lookAt(this.camera.position);
          const ratio = Math.max(0.01, e.hp / e.maxHp);
          e.hpBarFill.scale.x = ratio;
          e.hpBarFill.position.x = -(1 - ratio) * 0.54;
        }
      }
    }

    this.activeBoss = activeBoss;
  }

  resolveEnemyStrike(e, diff) {
    const h = this.entities.hero;
    if (!h) return;
    const dist = Math.hypot(h.x - e.x, h.z - e.z);
    if (dist > e.range + 0.85) return;

    if (e.id === 'warden_skarn') {
      this.entities.clearFlash(e.model);
      this.entities.spawnBurst(e.x, getHeight(e.x, e.z) + 0.5, e.z, 0xff6a1a, 14, 5.5);
    }

    if (h.iFrameTimer > 0) {
      h.counterBuffTimer = 2.6;
      this.spawnFloatingText(h.x, getHeight(h.x, h.z) + 2.2, h.z, 'EVADED! +35%', 'evade');
      this.audio.perfectEvade();
      return;
    }

    const stats = this.getHeroStats();
    const raw = Math.round(e.dmg * diff.enemyDmg);
    const dmg = Math.max(3, raw - stats.def);
    this.state.hp = Math.max(0, this.state.hp - dmg);
    h.hurtTimer = 0.16;
    this.camShake = 0.22;
    this.entities.flashModel(h.model, 0xff3030);
    this.spawnFloatingText(h.x, getHeight(h.x, h.z) + 2.0, h.z, '-' + dmg, 'hurt');
    this.audio.heroHurt();
    this.refreshHUD();

    if (this.state.hp <= 0) {
      if (this.entities.sparringTravis) {
        this.entities.endTravisSpar();
        this.state.hp = Math.round(stats.maxHp * 0.65);
        this.ui.showToast('Travis caught you! Heal up with Leslie and try again.');
      } else {
        this.state.hp = stats.maxHp;
        this.state.flasks = stats.maxFlasks;
        h.x = REGIONS[0].spawn.x;
        h.z = REGIONS[0].spawn.z;
        h.root.position.set(h.x, getHeight(h.x, h.z), h.z);
        this.snapCameraToHero();
        this.ui.showToast('Leslie carried you back to Emberhollow Village and healed your wounds.');
      }
      this.refreshHUD();
      this.save();
    }
  }

  updateInteractables() {
    const h = this.entities.hero;
    if (!h) return;
    let best = null, bestD = 4.2;

    for (const n of this.entities.npcs) {
      if (!n.root.visible) continue;
      const d = Math.hypot(n.x - h.x, n.z - h.z);
      if (d < bestD) { bestD = d; best = { kind: 'npc', npc: n, label: n.name }; }
    }

    for (const rel of RELICS) {
      if (this.state.carriedRelics.includes(rel.id) || this.state.relitRelics.includes(rel.id)) continue;
      const guardian = this.entities.enemies.find((e) => e.id === rel.guardianId);
      const d = Math.hypot(rel.x - h.x, rel.z - h.z);
      if (d < 4.5 && (!guardian || !guardian.alive)) {
        best = { kind: 'relic', relic: rel, label: 'Claim' };
        bestD = d;
      }
    }

    const bd = Math.hypot(0 - h.x, 84 - h.z);
    if (bd < 5.6 && this.state.carriedRelics.length > 0 && bd < bestD + 1.5) {
      best = { kind: 'beacon', label: 'Relight' };
    }

    this.interactTarget = best;
    
  }

  updateCamera(dt) {
    const h = this.entities.hero;
    if (!h) return;
    const t = this._computeCameraTargets();
    const desiredPos = t.pos;
    const desiredLook = t.look;

    if (this.camShake > 0) {
      desiredPos.x += (Math.random() - 0.5) * this.camShake;
      desiredPos.y += (Math.random() - 0.5) * this.camShake;
      this.camShake = Math.max(0, this.camShake - dt * 1.6);
    }

    const lerpT = Math.min(1, dt * 7.5);
    this.camCurrentPos.lerp(desiredPos, lerpT);
    this.camCurrentLook.lerp(desiredLook, lerpT);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
  }

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.started) return;

    if (this.paused || this.ui.isModalOpen()) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.hitStop > 0) {
      this.hitStop -= rawDt;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.elapsed += rawDt;
    const h = this.entities.hero;

    this.updateHero(rawDt);
    this.updateEnemies(rawDt);
    this.entities.updateNPCs(rawDt, this.elapsed, h.x, h.z);
    this.entities.updateParticles(rawDt);
    this.entities.updateLootDrops(rawDt, this.elapsed, h.x, h.z, (drop) => {
      const hy = getHeight(h.x, h.z) + 1.8;
      if (drop.kind === 'gold') {
        this.state.gold += drop.amount;
        this.audio.coin();
        this.spawnFloatingText(h.x, hy, h.z, '+' + drop.amount + 'g', 'loot');
      } else if (drop.kind === 'shard') {
        this.state.shards += drop.amount;
        this.audio.coin();
        this.spawnFloatingText(h.x, hy + 0.3, h.z, '+' + drop.amount + ' Shard', 'crit');
      } else if (drop.kind === 'health') {
        const stStats = this.getHeroStats();
        this.state.hp = Math.min(stStats.maxHp, this.state.hp + drop.amount);
        this.audio.flask();
        this.spawnFloatingText(h.x, hy, h.z, '+' + drop.amount + ' HP', 'evade');
      }
      this.save();
    });
    this.world.update(rawDt, this.elapsed, h.x, h.z);
    this.updateInteractables();
    this.checkRegionDiscovery();
    this.updateCamera(rawDt);
    this.refreshHUD();
    this.ui.updateMinimap(false, rawDt);

    this.renderer.render(this.scene, this.camera);
  }
}

new EmberhollowGame();
