import * as THREE from '../../vendor/three.module.js';
import { GLTFLoader } from '../../vendor/addons/GLTFLoader.js';
import { MeshoptDecoder } from '../../vendor/addons/meshopt_decoder.module.js';
import {
  VERSION, SAVE_KEY, DIFFICULTIES, REGIONS, RELICS,
  WEAPON_TIERS, ARMOR_TIERS, VAULT_ITEMS, BOUNTIES,
} from './config.js';
import { sfx } from './audio.js';
import { World, getHeight } from './world.js';
import { EntityManager } from './entities.js';
import { UIController } from './ui.js';

function defaultState() {
  return {
    version: VERSION,
    difficulty: 'normal',
    hp: 100,
    gold: 35,
    shards: 1,
    flasks: 3,
    weaponTier: 0,
    armorTier: 0,
    ownedItems: [],
    discovered: ['outpost', 'pines'],
    carriedRelics: [],
    relitRelics: [],
    openedChests: [],
    bountyProgress: {},
    claimedBounties: [],
    travisBeaten: false,
    victoryShown: false,
    pos: { x: 0, z: 65 },
  };
}

class EmberhollowGame {
  constructor() {
    this.state = this.loadState() || defaultState();
    this.running = false;
    this.time = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.keys = {};
    this.interactTarget = null;
    this.activeBoss = null;

    this.ui = new UIController(this);
    this.ui.syncDifficultyButtons(this.state.difficulty);
    this.ui.setHasSave(!!this.loadState());

    this.setupRenderer();
    this.bindKeyboard();
    window.__EH = this;
  }

  loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return { ...defaultState(), ...JSON.parse(raw) };
    } catch {
      return null;
    }
  }

  saveState() {
    if (this.entities && this.entities.hero) {
      this.state.pos = { x: this.entities.hero.x, z: this.entities.hero.z };
    }
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.state)); } catch {}
  }

  resetSave() {
    localStorage.removeItem(SAVE_KEY);
    this.state = defaultState();
    if (this.entities && this.entities.hero) {
      this.entities.hero.x = 0;
      this.entities.hero.z = 65;
      this.entities.applyWeaponVisual(0);
    }
    if (this.world) {
      this.world.setBeaconStage(0);
      for (const r of RELICS) this.world.setRelicVisible(r.id, true);
    }
    this.ui.showToast('Journey reset — welcome back to Emberhollow!');
  }

  setupRenderer() {
    const canvas = document.getElementById('game-canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.3, 180);

    this.loader = new GLTFLoader();
    this.loader.setMeshoptDecoder(MeshoptDecoder);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (!this.running || this.ui.isModalOpen()) return;
      if (e.code === 'Space') { e.preventDefault(); this.triggerAttack(); }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { e.preventDefault(); this.triggerRoll(); }
      if (e.code === 'KeyE') { e.preventDefault(); this.triggerInteract(); }
      if (e.code === 'KeyQ') { e.preventDefault(); this.useFlask(); }
      if (e.code === 'KeyM') { e.preventDefault(); this.ui.openMap(); }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
  }

  setDifficulty(diff) {
    if (!DIFFICULTIES[diff]) return;
    this.state.difficulty = diff;
    this.saveState();
  }

  getHeroStats() {
    const w = WEAPON_TIERS[this.state.weaponTier] || WEAPON_TIERS[0];
    const a = ARMOR_TIERS[this.state.armorTier] || ARMOR_TIERS[0];
    let dmg = w.dmg;
    let maxHp = a.maxHp;
    let def = a.def;
    let speed = 6.8;
    let rollCd = 0.55;
    let maxFlasks = 3;
    let flaskHeal = 0.52;

    for (const id of this.state.ownedItems) {
      const it = VAULT_ITEMS.find(v => v.id === id);
      if (!it || !it.bonus) continue;
      if (it.bonus.dmg) dmg += it.bonus.dmg;
      if (it.bonus.maxHp) maxHp += it.bonus.maxHp;
      if (it.bonus.speed) speed *= (1 + it.bonus.speed);
      if (it.bonus.rollCd) rollCd = Math.max(0.35, rollCd + it.bonus.rollCd);
      if (it.bonus.maxFlasks) maxFlasks += it.bonus.maxFlasks;
      if (it.bonus.flaskHeal) flaskHeal += it.bonus.flaskHeal;
    }
    return { dmg, maxHp, def, speed, rollCd, maxFlasks, flaskHeal };
  }

  async startGame(isNew) {
    sfx.unlock();
    if (isNew) {
      const diff = this.state.difficulty;
      this.state = defaultState();
      this.state.difficulty = diff;
    }

    this.ui.showLoading(15, 'Sculpting Emberhollow Valley…');
    if (!this.world) {
      this.world = new World(this.scene, this.loader);
      await this.world.build((pct, msg) => this.ui.showLoading(pct, msg));

      this.entities = new EntityManager(this.scene, this.loader);
      this.ui.showLoading(78, 'Summoning Ash & family cast…');
      await this.entities.initHero(this.state.pos, this.state.weaponTier);
      await this.entities.initNPCs();
      this.ui.showLoading(92, 'Awakening the Cinderwilds…');
      await this.entities.initEnemies(DIFFICULTIES[this.state.difficulty]);
    } else {
      this.entities.hero.x = this.state.pos.x;
      this.entities.hero.z = this.state.pos.z;
      this.entities.applyWeaponVisual(this.state.weaponTier);
    }

    // Sync saved state to world
    this.world.setBeaconStage(this.state.relitRelics.length);
    for (const r of RELICS) {
      const gone = this.state.carriedRelics.includes(r.id) || this.state.relitRelics.includes(r.id);
      this.world.setRelicVisible(r.id, !gone);
    }
    for (const ch of this.world.chests) {
      ch.opened = this.state.openedChests.includes(ch.id);
    }

    this.ui.showLoading(100, 'Ready!');
    this.ui.showHUD();
    this.running = true;
    this.lastTime = performance.now();
    this.saveState();
    requestAnimationFrame((t) => this.loop(t));
  }

  worldToScreen(wx, wy, wz) {
    const v = new THREE.Vector3(wx, wy, wz).project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  getCurrentRegion(x, z) {
    for (const r of REGIONS) {
      const b = r.bounds;
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return r;
    }
    return { id: 'wilds', name: 'Cinderwilds Trail' };
  }

  getObjectiveText() {
    if (this.entities && this.entities.sparringTravis && this.entities.sparringTravis.alive) {
      return 'Arena Spar: Defeat Travis! Roll through his swings';
    }
    if (this.state.carriedRelics.length > 0) {
      return 'Return to the Outpost Beacon to relight it!';
    }
    const left = RELICS.filter(r => !this.state.relitRelics.includes(r.id));
    if (left.length === 0) return 'All 3 Relics Burn! Explore, Forge & Hunt Bounties';
    const next = left[0];
    const regName = REGIONS.find(r => r.id === next.region)?.name || 'the wilds';
    return `Recover ${next.name} in ${regName} (${this.state.relitRelics.length}/3 Relics)`;
  }

  // --- COMBAT ACTIONS ---
  triggerAttack() {
    if (!this.running || this.ui.isModalOpen()) return;
    const h = this.entities.hero;
    if (!h || h.rollTimer > 0 || h.attackTimer > 0.08) return;

    sfx.unlock();
    // Advance 3-hit combo if tapped within combo window
    if (h.comboWindow > 0) h.comboStep = (h.comboStep + 1) % 3;
    else h.comboStep = 0;

    h.attackDur = h.comboStep === 2 ? 0.34 : 0.25;
    h.attackTimer = h.attackDur;
    h.comboWindow = 0.72;
    h.hitApplied = false;

    // Smart Soft Lock-On + Gentle Lunge toward nearest enemy within 4.5m!
    let best = null;
    let bestD = 4.5;
    for (const e of this.entities.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - h.x, e.z - h.z);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (best) {
      h.yaw = Math.atan2(best.x - h.x, best.z - h.z);
      if (bestD > 1.7) {
        const lunge = Math.min(1.15, bestD - 1.45);
        const nxt = this.world.resolveCollision(h.x + Math.sin(h.yaw) * lunge, h.z + Math.cos(h.yaw) * lunge, h.radius);
        h.x = nxt.x;
        h.z = nxt.z;
      }
    }
    sfx.swordSwing(h.comboStep);
  }

  triggerRoll() {
    if (!this.running || this.ui.isModalOpen()) return;
    const h = this.entities.hero;
    const stats = this.getHeroStats();
    if (!h || h.rollCd > 0 || h.rollTimer > 0) return;

    sfx.unlock();
    const move = this.getMoveInput();
    if (Math.hypot(move.x, move.z) > 0.12) {
      const len = Math.hypot(move.x, move.z);
      h.rollDirX = move.x / len;
      h.rollDirZ = move.z / len;
      h.yaw = Math.atan2(h.rollDirX, h.rollDirZ);
    } else {
      h.rollDirX = Math.sin(h.yaw);
      h.rollDirZ = Math.cos(h.yaw);
    }
    h.attackTimer = 0;
    h.rollTimer = 0.34;
    h.iframes = 0.45; // Generous 0.45s i-frames!
    h.rollCd = stats.rollCd;
    sfx.dodgeRoll();
  }

  useFlask() {
    if (!this.running || this.ui.isModalOpen()) return;
    const stats = this.getHeroStats();
    if (this.state.flasks <= 0) {
      this.ui.showToast('No flasks left — visit Leslie for a free refill!');
      return;
    }
    if (this.state.hp >= stats.maxHp) {
      this.ui.showToast('Health is already full!');
      return;
    }
    sfx.unlock();
    this.state.flasks--;
    const healAmt = Math.round(stats.maxHp * stats.flaskHeal);
    this.state.hp = Math.min(stats.maxHp, this.state.hp + healAmt);
    sfx.flask();
    const h = this.entities.hero;
    const sc = this.worldToScreen(h.x, getHeight(h.x, h.z) + 2.0, h.z);
    this.ui.spawnFloatingText(sc.x, sc.y, '+' + healAmt + ' HP', 'evade');
    this.saveState();
  }

  triggerInteract() {
    if (!this.running || this.ui.isModalOpen() || !this.interactTarget) return;
    sfx.unlock();
    const t = this.interactTarget;
    if (t.kind === 'npc') {
      this.ui.openNPCModal(t.npc);
    } else if (t.kind === 'beacon') {
      this.relightBeacon();
    } else if (t.kind === 'relic') {
      this.claimRelic(t.relic);
    } else if (t.kind === 'chest') {
      this.openChest(t.chest);
    }
  }

  // --- PROGRESSION & SHOPS ---
  upgradeWeapon() {
    const next = WEAPON_TIERS.find(w => !w.arenaReward && w.tier === this.state.weaponTier + 1);
    if (!next) return;
    if (this.state.gold < next.gold || this.state.shards < next.shards) return;
    this.state.gold -= next.gold;
    this.state.shards -= next.shards;
    this.state.weaponTier = next.tier;
    this.entities.applyWeaponVisual(next.tier);
    sfx.beaconRelight();
    this.ui.showToast(`Forged ${next.name} (${next.dmg} DMG)!`);
    this.saveState();
  }

  upgradeArmor() {
    const next = ARMOR_TIERS[this.state.armorTier + 1];
    if (!next) return;
    if (this.state.gold < next.gold || this.state.shards < next.shards) return;
    this.state.gold -= next.gold;
    this.state.shards -= next.shards;
    this.state.armorTier = next.tier;
    this.state.hp = this.getHeroStats().maxHp;
    sfx.beaconRelight();
    this.ui.showToast(`Equipped ${next.name}!`);
    this.saveState();
  }

  fullHealFromLeslie() {
    const stats = this.getHeroStats();
    this.state.hp = stats.maxHp;
    this.state.flasks = stats.maxFlasks;
    sfx.flask();
    this.ui.showToast('Full HP & Healing Flasks refilled by Leslie!');
    this.saveState();
  }

  unlockScoutMap() {
    let added = false;
    for (const r of REGIONS) {
      if (!this.state.discovered.includes(r.id)) {
        this.state.discovered.push(r.id);
        added = true;
      }
    }
    if (added) {
      this.ui.showToast('Mel marked all Cinderwilds Waystones on your Map!');
      this.saveState();
    }
  }

  claimBounty(id) {
    const b = BOUNTIES.find(x => x.id === id);
    if (!b || this.state.claimedBounties.includes(id)) return;
    if ((this.state.bountyProgress[id] || 0) < b.goal) return;
    this.state.claimedBounties.push(id);
    this.state.gold += b.rewardGold;
    this.state.shards += b.rewardShards;
    sfx.coin();
    this.ui.showToast(`Bounty Claimed: +${b.rewardGold} Gold, +${b.rewardShards} Shard!`);
    this.saveState();
  }

  buyVaultItem(id) {
    const it = VAULT_ITEMS.find(v => v.id === id);
    if (!it || this.state.ownedItems.includes(id) || this.state.gold < it.gold) return;
    this.state.gold -= it.gold;
    this.state.ownedItems.push(id);
    const stats = this.getHeroStats();
    this.state.hp = Math.min(stats.maxHp, this.state.hp + (it.bonus.maxHp || 0));
    if (it.bonus.maxFlasks) this.state.flasks = stats.maxFlasks;
    sfx.coin();
    this.ui.showToast(`Equipped ${it.name}!`);
    this.saveState();
  }

  async beginTravisSpar() {
    // Move Ash inside Sparring Ring
    this.entities.hero.x = -14.2;
    this.entities.hero.z = 41.0;
    this.entities.hero.yaw = -Math.PI / 2;
    const stats = this.getHeroStats();
    this.state.hp = stats.maxHp;
    const t = await this.entities.startTravisSpar(DIFFICULTIES[this.state.difficulty]);
    this.activeBoss = t;
    this.ui.showToast('Arena Spar Started! Roll through Travis’s swings!');
  }

  claimRelic(relic) {
    if (this.state.carriedRelics.includes(relic.id) || this.state.relitRelics.includes(relic.id)) return;
    this.state.carriedRelics.push(relic.id);
    this.world.setRelicVisible(relic.id, false);
    sfx.beaconRelight();
    const sc = this.worldToScreen(relic.x, getHeight(relic.x, relic.z) + 2.2, relic.z);
    this.ui.spawnFloatingText(sc.x, sc.y, 'RELIC CLAIMED!', 'crit');
    this.ui.showToast(`Claimed ${relic.name}! Return it to the Outpost Beacon.`);
    this.saveState();
  }

  relightBeacon() {
    if (this.state.carriedRelics.length === 0) return;
    for (const id of this.state.carriedRelics) {
      if (!this.state.relitRelics.includes(id)) this.state.relitRelics.push(id);
    }
    this.state.carriedRelics = [];
    const stage = this.state.relitRelics.length;
    this.world.setBeaconStage(stage);
    this.state.gold += 30;
    this.state.shards += 1;
    sfx.beaconRelight();
    this.ui.showToast(`Great Beacon Relit (${stage}/3)! New gear unlocked at Ed & Charli!`);
    if (stage >= 3 && !this.state.victoryShown) {
      this.state.victoryShown = true;
      setTimeout(() => this.ui.openModal('victory-modal'), 900);
    }
    this.saveState();
  }

  openChest(chest) {
    if (chest.opened) return;
    chest.opened = true;
    this.state.openedChests.push(chest.id);
    this.state.gold += chest.gold;
    this.state.shards += chest.shards;
    const stats = this.getHeroStats();
    this.state.flasks = Math.min(stats.maxFlasks, this.state.flasks + 1);
    sfx.coin();
    this.entities.spawnBurst(chest.x, getHeight(chest.x, chest.z) + 0.9, chest.z, 0xffd269, 10);
    this.ui.showToast(`${chest.label}: +${chest.gold} Gold, +${chest.shards} Shard, +1 Flask!`);
    this.saveState();
  }

  fastTravel(regionId) {
    const reg = REGIONS.find(r => r.id === regionId);
    if (!reg) return;
    this.entities.endTravisSpar();
    this.entities.hero.x = reg.spawn.x;
    this.entities.hero.z = reg.spawn.z;
    this.activeBoss = null;
    this.ui.showToast('Fast Traveled to ' + reg.name);
    this.saveState();
  }

  getMoveInput() {
    let x = this.ui.stick.dx;
    let z = this.ui.stick.dy;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) x += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) z -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) z += 1;
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    return { x, z };
  }

  applyPlayerHit() {
    const h = this.entities.hero;
    const stats = this.getHeroStats();
    const comboMult = [1.0, 1.15, 1.45][h.comboStep % 3];
    const evadeMult = h.evadeBuffTimer > 0 ? 1.35 : 1.0;
    const hitRange = h.comboStep === 2 ? 3.2 : 2.8;
    const fx = Math.sin(h.yaw);
    const fz = Math.cos(h.yaw);

    let landed = false;

    // 1. Check Enemies
    for (const e of this.entities.enemies) {
      if (!e.alive) continue;
      const dx = e.x - h.x;
      const dz = e.z - h.z;
      const dist = Math.hypot(dx, dz);
      if (dist > hitRange) continue;
      const dot = dist > 0.01 ? (dx * fx + dz * fz) / dist : 1;
      if (dot < -0.15 && dist > 1.3) continue; // Forgiving wide arc

      const dmg = Math.round(stats.dmg * comboMult * evadeMult * (0.94 + Math.random() * 0.12));
      e.hp -= dmg;
      e.hitFlash = 0.14;
      e.vx = (dx / (dist || 1)) * (h.comboStep === 2 ? 6.5 : 4.2);
      e.vz = (dz / (dist || 1)) * (h.comboStep === 2 ? 6.5 : 4.2);
      this.entities.setFlash(e.visual, true, 0xffffff);

      const sc = this.worldToScreen(e.x, getHeight(e.x, e.z) + e.height + 0.3, e.z);
      this.ui.spawnFloatingText(sc.x, sc.y, String(dmg), (h.comboStep === 2 || evadeMult > 1) ? 'crit' : 'dmg');
      this.entities.spawnBurst(e.x, getHeight(e.x, e.z) + 1.0, e.z, 0xffc861, 6);
      landed = true;

      if (e.hp <= 0) this.onEnemyDefeated(e);
    }

    // 2. Check Breakable Crates
    for (const c of this.world.crates) {
      if (!c.alive) continue;
      const dist = Math.hypot(c.x - h.x, c.z - h.z);
      if (dist <= hitRange) {
        c.alive = false;
        c.mesh.visible = false;
        sfx.crateSmash();
        this.entities.spawnBurst(c.x, getHeight(c.x, c.z) + 0.6, c.z, 0x996a3a, 10);
        const g = 6 + Math.floor(Math.random() * 6);
        this.state.gold += g;
        this.state.bountyProgress.smash_crates = (this.state.bountyProgress.smash_crates || 0) + 1;
        const sc = this.worldToScreen(c.x, getHeight(c.x, c.z) + 1.2, c.z);
        this.ui.spawnFloatingText(sc.x, sc.y, '+' + g + ' Gold', 'loot');
        landed = true;
      }
    }

    if (landed) {
      if (evadeMult > 1) h.evadeBuffTimer = 0;
      this.hitStop = 0.035; // Crisp 35ms hit-stop!
      this.shake = h.comboStep === 2 ? 0.24 : 0.12;
      sfx.swordHit(h.comboStep === 2);
    }
  }

  onEnemyDefeated(e) {
    e.alive = false;
    e.root.visible = false;
    e.teleRing.visible = false;
    e.glint.visible = false;
    this.entities.spawnBurst(e.x, getHeight(e.x, e.z) + 1.1, e.z, 0xff8c38, 12);

    const diff = DIFFICULTIES[this.state.difficulty];
    const goldGain = Math.round(e.gold * diff.goldMult);
    this.state.gold += goldGain;

    if (e.isSpar) {
      const firstWin = !this.state.travisBeaten;
      this.state.travisBeaten = true;
      if (firstWin && this.state.weaponTier < 4) {
        this.state.weaponTier = 4;
        this.entities.applyWeaponVisual(4);
        this.ui.showToast('You beat Travis! Earned the Champion Sunblade (60 DMG) + ' + goldGain + ' Gold!');
      } else {
        this.ui.showToast('Arena Victory! +' + goldGain + ' Gold!');
      }
      sfx.beaconRelight();
      this.activeBoss = null;
      setTimeout(() => this.entities.endTravisSpar(), 600);
      this.saveState();
      return;
    }

    let gotShard = Math.random() < e.shardChance;
    if (gotShard) this.state.shards += 1;

    if (e.type === 'wolf') this.state.bountyProgress.hunt_wolves = (this.state.bountyProgress.hunt_wolves || 0) + 1;
    if (e.type === 'raider') this.state.bountyProgress.clear_quarry = (this.state.bountyProgress.clear_quarry || 0) + 1;

    const sc = this.worldToScreen(e.x, getHeight(e.x, e.z) + 1.6, e.z);
    this.ui.spawnFloatingText(sc.x, sc.y, '+' + goldGain + 'g' + (gotShard ? ' +1 Shard' : ''), 'loot');
    if (this.activeBoss === e) this.activeBoss = null;
    e.respawnTimer = e.isBoss ? 120 : 38;
    this.saveState();
  }

  updateHero(dt) {
    const h = this.entities.hero;
    const stats = this.getHeroStats();

    if (h.comboWindow > 0) h.comboWindow -= dt;
    if (h.rollCd > 0) h.rollCd = Math.max(0, h.rollCd - dt);
    if (h.iframes > 0) h.iframes = Math.max(0, h.iframes - dt);
    if (h.evadeBuffTimer > 0) h.evadeBuffTimer = Math.max(0, h.evadeBuffTimer - dt);
    if (h.hurtFlash > 0) {
      h.hurtFlash -= dt;
      if (h.hurtFlash <= 0) this.entities.setFlash(h.visual, false);
    }

    let moving = false;
    if (h.rollTimer > 0) {
      h.rollTimer -= dt;
      const rollSpd = 12.2;
      const nxt = this.world.resolveCollision(h.x + h.rollDirX * rollSpd * dt, h.z + h.rollDirZ * rollSpd * dt, h.radius);
      h.x = nxt.x;
      h.z = nxt.z;
      const frac = 1 - Math.max(0, h.rollTimer / 0.34);
      h.visual.rotation.x = frac * Math.PI * 2;
      h.rollRing.material.opacity = Math.sin(frac * Math.PI) * 0.72;
      h.rollRing.scale.setScalar(0.8 + frac * 0.6);
    } else {
      h.visual.rotation.x = 0;
      h.rollRing.material.opacity = 0;

      if (!this.ui.isModalOpen()) {
        const move = this.getMoveInput();
        const mag = Math.hypot(move.x, move.z);
        if (mag > 0.08) {
          moving = true;
          const spd = stats.speed * (h.attackTimer > 0 ? 0.35 : 1.0);
          const nxt = this.world.resolveCollision(h.x + move.x * spd * dt, h.z + move.z * spd * dt, h.radius);
          h.x = nxt.x;
          h.z = nxt.z;
          if (h.attackTimer <= 0) {
            const targetYaw = Math.atan2(move.x, move.z);
            let diff = targetYaw - h.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            h.yaw += diff * Math.min(1, dt * 15);
          }
        }
      }
    }

    // Attack swing animation & hit window
    if (h.attackTimer > 0) {
      h.attackTimer -= dt;
      const p = 1 - Math.max(0, h.attackTimer / h.attackDur);
      const dir = h.comboStep === 1 ? -1 : 1;
      h.weaponPivot.rotation.y = dir * (-1.3 + p * 2.8);
      h.weaponPivot.rotation.x = Math.sin(p * Math.PI) * 0.65;
      h.slashMesh.material.opacity = Math.sin(p * Math.PI) * 0.75;
      h.slashMesh.rotation.y = dir * (-0.5 + p * 1.1);
      if (!h.hitApplied && p >= 0.34) {
        h.hitApplied = true;
        this.applyPlayerHit();
      }
    } else {
      h.weaponPivot.rotation.y *= 0.8;
      h.weaponPivot.rotation.x *= 0.8;
      h.slashMesh.material.opacity = 0;
    }

    // Walk bob
    if (moving) {
      h.walkPhase += dt * 11.5;
      h.visual.position.y = Math.abs(Math.sin(h.walkPhase)) * 0.11;
    } else {
      h.visual.position.y *= 0.82;
    }

    h.root.position.set(h.x, getHeight(h.x, h.z), h.z);
    h.root.rotation.y = h.yaw;

    // Region discovery
    const reg = this.getCurrentRegion(h.x, h.z);
    if (reg.id !== 'wilds' && !this.state.discovered.includes(reg.id)) {
      this.state.discovered.push(reg.id);
      this.ui.showToast('Discovered: ' + reg.name + '!');
      this.saveState();
    }
  }

  updateEnemies(dt) {
    const h = this.entities.hero;
    const diff = DIFFICULTIES[this.state.difficulty];
    const stats = this.getHeroStats();
    let nearestBoss = null;

    for (const e of this.entities.enemies) {
      if (!e.alive) {
        if (!e.isSpar && e.respawnTimer > 0) {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0 && Math.hypot(h.x - e.homeX, h.z - e.homeZ) > 22) {
            e.alive = true;
            e.hp = e.maxHp;
            e.x = e.homeX;
            e.z = e.homeZ;
            e.state = 'idle';
            e.root.visible = true;
          }
        }
        continue;
      }

      const dHero = Math.hypot(h.x - e.x, h.z - e.z);
      // Distance cull far enemies
      if (dHero > 26 && !e.isSpar) {
        e.root.visible = false;
        continue;
      }
      e.root.visible = true;

      if (e.isBoss && dHero < 22) nearestBoss = e;

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        if (e.hitFlash <= 0) this.entities.setFlash(e.visual, false);
      }

      // Knockback velocity decay
      if (Math.hypot(e.vx, e.vz) > 0.1) {
        const nxt = this.world.resolveCollision(e.x + e.vx * dt, e.z + e.vz * dt, 0.55);
        e.x = nxt.x;
        e.z = nxt.z;
        e.vx *= Math.pow(0.04, dt);
        e.vz *= Math.pow(0.04, dt);
      }

      if (e.attackCd > 0) e.attackCd -= dt;

      const aggroRange = e.isSpar ? 18 : e.isBoss ? 17 : 13.5;
      const leashRange = e.isSpar ? 16 : 26;
      const dHome = Math.hypot(e.x - e.homeX, e.z - e.homeZ);

      e.teleRing.visible = false;
      e.glint.visible = false;

      if (e.state === 'idle') {
        if (dHero < aggroRange) e.state = 'chase';
      } else if (e.state === 'chase') {
        if (dHero > aggroRange + 7 || dHome > leashRange) {
          e.state = 'return';
        } else if (dHero <= e.range && e.attackCd <= 0) {
          e.state = 'windup';
          e.stateTimer = e.isBoss ? 0.62 : 0.52; // Clean, readable windup!
          e.yaw = Math.atan2(h.x - e.x, h.z - e.z);
        } else {
          const ang = Math.atan2(h.x - e.x, h.z - e.z);
          e.yaw = ang;
          const nxt = this.world.resolveCollision(e.x + Math.sin(ang) * e.speed * dt, e.z + Math.cos(ang) * e.speed * dt, 0.55);
          e.x = nxt.x;
          e.z = nxt.z;
          e.walkPhase += dt * 9;
          e.visual.position.y = Math.abs(Math.sin(e.walkPhase)) * 0.1;
        }
      } else if (e.state === 'return') {
        if (dHome < 1.2) {
          e.state = 'idle';
        } else {
          const ang = Math.atan2(e.homeX - e.x, e.homeZ - e.z);
          e.yaw = ang;
          e.x += Math.sin(ang) * e.speed * 0.8 * dt;
          e.z += Math.cos(ang) * e.speed * 0.8 * dt;
        }
      } else if (e.state === 'windup') {
        e.stateTimer -= dt;
        e.glint.visible = true;
        e.glint.rotation.y += dt * 8;
        // Standing rule: Ground telegraph rings ONLY on Squire difficulty!
        e.teleRing.visible = diff.showRings;
        e.visual.rotation.x = -0.22; // Readable pull-back posture
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 0.45;
          e.attackCd = e.isBoss ? 1.15 : 1.05;
          e.visual.rotation.x = 0.3;
          // Resolve strike
          if (dHero <= e.range + 0.55) {
            if (h.iframes > 0) {
              // Perfect Evade!
              h.evadeBuffTimer = 3.5;
              sfx.perfectEvade();
              const sc = this.worldToScreen(h.x, getHeight(h.x, h.z) + 2.1, h.z);
              this.ui.spawnFloatingText(sc.x, sc.y, 'EVADED! +35%', 'evade');
            } else {
              const raw = Math.round(e.dmg * diff.enemyDmg);
              const taken = Math.max(3, raw - stats.def);
              this.state.hp = Math.max(0, this.state.hp - taken);
              h.hurtFlash = 0.18;
              this.entities.setFlash(h.visual, true, 0xff3333);
              this.shake = 0.22;
              sfx.heroHurt();
              const sc = this.worldToScreen(h.x, getHeight(h.x, h.z) + 2.0, h.z);
              this.ui.spawnFloatingText(sc.x, sc.y, '-' + taken, 'hero-dmg');
              if (this.state.hp <= 0) this.onHeroDefeated();
            }
          }
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= dt;
        e.visual.rotation.x *= 0.85;
        if (e.stateTimer <= 0) {
          e.visual.rotation.x = 0;
          e.state = 'chase';
        }
      }

      e.root.position.set(e.x, getHeight(e.x, e.z), e.z);
      e.root.rotation.y = e.yaw;
    }

    this.activeBoss = nearestBoss;
  }

  onHeroDefeated() {
    this.entities.endTravisSpar();
    const stats = this.getHeroStats();
    this.state.hp = stats.maxHp;
    this.state.flasks = stats.maxFlasks;
    this.entities.hero.x = 0;
    this.entities.hero.z = 65;
    this.ui.showToast('Leslie patched you up back at Emberhollow Outpost!');
    this.saveState();
  }

  updateInteractTarget() {
    const h = this.entities.hero;
    let best = null;
    let bestD = 3.8;

    // 1. Great Beacon (if carrying a Relic)
    if (this.state.carriedRelics.length > 0) {
      const db = Math.hypot(h.x - 0, h.z - 56);
      if (db < 4.8) {
        best = { kind: 'beacon', label: 'Relight Beacon' };
        bestD = db;
      }
    }

    // 2. Ember Relic Pedestals
    for (const r of RELICS) {
      if (this.state.carriedRelics.includes(r.id) || this.state.relitRelics.includes(r.id)) continue;
      const d = Math.hypot(h.x - r.x, h.z - r.z);
      if (d < 3.4 && d < bestD) {
        bestD = d;
        best = { kind: 'relic', relic: r, label: 'Claim Relic' };
      }
    }

    // 3. Treasure Chests
    for (const c of this.world.chests) {
      if (c.opened) continue;
      const d = Math.hypot(h.x - c.x, h.z - c.z);
      if (d < 3.0 && d < bestD) {
        bestD = d;
        best = { kind: 'chest', chest: c, label: 'Open Chest' };
      }
    }

    // 4. Family NPCs
    for (const npc of this.entities.npcs) {
      if (!npc.root.visible) continue;
      const d = Math.hypot(h.x - npc.x, h.z - npc.z);
      if (d < 3.6 && d < bestD) {
        bestD = d;
        best = {
          kind: 'npc',
          npc,
          label: npc.action === 'arena' ? 'Spar · Travis' : 'Talk · ' + npc.name,
        };
      }
    }

    this.interactTarget = best;
  }

  updateCamera(dt) {
    const h = this.entities.hero;
    const hy = getHeight(h.x, h.z);
    const tx = h.x;
    const ty = hy + 9.2;
    const tz = h.z + 11.4;
    this.camera.position.x += (tx - this.camera.position.x) * Math.min(1, dt * 7);
    this.camera.position.y += (ty - this.camera.position.y) * Math.min(1, dt * 7);
    this.camera.position.z += (tz - this.camera.position.z) * Math.min(1, dt * 7);

    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 1.4);
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
    }
    this.camera.lookAt(h.x, hy + 1.15, h.z - 0.6);
  }

  loop(now) {
    if (!this.running) return;
    requestAnimationFrame((t) => this.loop(t));

    const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.hitStop > 0) {
      this.hitStop -= rawDt;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const dt = rawDt;
    this.time += dt;

    this.updateHero(dt);
    this.updateEnemies(dt);
    this.entities.updateNPCs(this.time, this.entities.hero);
    this.entities.updateParticles(dt);
    this.world.update(dt, this.time, this.entities.hero);
    this.updateInteractTarget();
    this.updateCamera(dt);

    const stats = this.getHeroStats();
    const reg = this.getCurrentRegion(this.entities.hero.x, this.entities.hero.z);
    const rollFrac = this.entities.hero.rollCd / stats.rollCd;
    this.ui.updateHUD(
      this.state,
      stats,
      reg.name,
      this.getObjectiveText(),
      rollFrac,
      this.activeBoss,
      this.interactTarget
    );

    this.renderer.render(this.scene, this.camera);
  }
}

new EmberhollowGame();
