// Emberhollow v3 — Animated Hero (Proper Sword Grip), Natural Bone-Posed NPCs & Bosses, Quadruped Wolves
import * as THREE from '../../vendor/three.module.js';
import * as SkeletonUtils from '../../vendor/addons/SkeletonUtils.js';
import { getHeight } from './world.js?v=20261226a';
import { NPCS, LEVEL_ENEMIES } from './config.js?v=20261226a';
import { buildHeroGearRig, applyHeroGearVisuals } from './gearPreview.js?v=20261226a';

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vCur = new THREE.Vector3();
const _vTgt = new THREE.Vector3();
const _qParent = new THREE.Quaternion();
const _qParentInv = new THREE.Quaternion();
const _qDelta = new THREE.Quaternion();
const _qTmp = new THREE.Quaternion();
const _eTmp = new THREE.Euler();

function createSlashTrailTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0.0, 'rgba(255, 220, 120, 0.0)');
  g.addColorStop(0.35, 'rgba(255, 195, 85, 0.35)');
  g.addColorStop(0.82, 'rgba(255, 238, 175, 0.85)');
  g.addColorStop(1.0, 'rgba(255, 255, 240, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 64);
  const vg = ctx.createLinearGradient(0, 0, 0, 64);
  vg.addColorStop(0.0, 'rgba(0,0,0,1)');
  vg.addColorStop(0.3, 'rgba(0,0,0,0)');
  vg.addColorStop(0.75, 'rgba(0,0,0,0)');
  vg.addColorStop(1.0, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function stripRootMotion(clip) {
  const c = clip.clone();
  for (const track of c.tracks) {
    if (/Hips\.position$/i.test(track.name)) {
      const v = track.values;
      for (let i = 3; i < v.length; i += 3) {
        v[i] = v[0];
        v[i + 2] = v[2];
      }
    }
  }
  return c;
}

function createAnimController(model, clips) {
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};

  for (const raw of (clips || [])) {
    const clean = stripRootMotion(raw);
    const key = clean.name.toLowerCase();
    // Skip broken 1-frame 0.00-0.05s Meshy A-pose "Idle" clips so they never overwrite natural poses
    if (key === 'idle' && clean.duration < 0.08) continue;
    actions[key] = mixer.clipAction(clean);
  }

  if (!actions.walk) {
    const walkEntry = Object.entries(actions).find(([k]) => /walk/i.test(k));
    if (walkEntry) actions.walk = walkEntry[1];
  }
  if (!actions.run) {
    const runEntry = Object.entries(actions).find(([k]) => /run|gallop/i.test(k));
    if (runEntry) actions.run = runEntry[1];
  }
  if (!actions.attack) {
    const atkEntry = Object.entries(actions).find(([k]) => /attack/i.test(k));
    if (atkEntry) actions.attack = atkEntry[1];
  }
  if (!actions.idle) {
    const idleEntry = Object.entries(actions).find(([k]) => /^idle/i.test(k));
    if (idleEntry) actions.idle = idleEntry[1];
  }

  let current = null;
  let currentKey = '';

  function play(key, opts = {}) {
    const k = key.toLowerCase();
    const action = actions[k] || actions.idle || actions.walk || Object.values(actions)[0];
    if (!action) return;

    const fade = opts.fade ?? 0.10;
    const isOneShot = Boolean(opts.oneShot);

    if (current === action && !opts.forceRestart) {
      if (opts.timeScale != null) action.setEffectiveTimeScale(opts.timeScale);
      return;
    }

    if (current && current !== action) {
      current.fadeOut(fade);
    }

    action.reset();
    action.setEffectiveWeight(1);
    if (isOneShot) {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      if (opts.duration) action.setDuration(opts.duration);
    } else {
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.setEffectiveTimeScale(opts.timeScale ?? 1.0);
    }
    action.fadeIn(fade).play();
    current = action;
    currentKey = k;
  }

  function stopAll() {
    if (current) {
      current.stop();
      current = null;
      currentKey = '';
    }
  }

  return {
    mixer,
    actions,
    play,
    stopAll,
    getActiveKey: () => currentKey,
    getActiveAction: () => current,
  };
}

// =========================================================================
// EXACT QUATERNION BONE-AIMING POSE SYSTEM FOR 24-BONE MESHY HUMANOIDS
// Guarantees ZERO A-poses or T-poses across all family NPCs, Raiders & Bosses
// =========================================================================
function initMeshyPoseRig(group, model, stance = 'relaxed') {
  const leftArm = model.getObjectByName('LeftArm');
  const leftForeArm = model.getObjectByName('LeftForeArm');
  const leftHand = model.getObjectByName('LeftHand');
  const rightArm = model.getObjectByName('RightArm');
  const rightForeArm = model.getObjectByName('RightForeArm');
  const rightHand = model.getObjectByName('RightHand');
  if (!leftArm || !leftForeArm || !rightArm || !rightForeArm) return null;

  const bones = {
    hips: model.getObjectByName('Hips'),
    spine: model.getObjectByName('Spine'),
    spine01: model.getObjectByName('Spine01'),
    spine02: model.getObjectByName('Spine02'),
    neck: model.getObjectByName('neck'),
    head: model.getObjectByName('Head'),
    leftShoulder: model.getObjectByName('LeftShoulder'),
    leftArm,
    leftForeArm,
    leftHand,
    rightShoulder: model.getObjectByName('RightShoulder'),
    rightArm,
    rightForeArm,
    rightHand,
  };

  group.updateMatrixWorld(true);
  const restQuats = {};
  for (const [k, b] of Object.entries(bones)) {
    if (b) restQuats[k] = b.quaternion.clone();
  }

  // Determine exact left/right X sign in character-root (group) space
  const invGroup = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const lPos = new THREE.Vector3();
  const rPos = new THREE.Vector3();
  leftArm.getWorldPosition(lPos).applyMatrix4(invGroup);
  rightArm.getWorldPosition(rPos).applyMatrix4(invGroup);
  const leftSign = lPos.x >= rPos.x ? 1 : -1;

  return { group, model, bones, restQuats, leftSign, stance };
}

function aimBoneToward(bone, childBone, group, targetCharDir) {
  if (!bone || !childBone || !bone.parent) return;
  bone.updateMatrixWorld(true);
  bone.getWorldPosition(_vA);
  childBone.getWorldPosition(_vB);
  _vCur.subVectors(_vB, _vA);
  if (_vCur.lengthSq() < 1e-8) return;
  _vCur.normalize();

  _vTgt.copy(targetCharDir).normalize().transformDirection(group.matrixWorld).normalize();
  _qDelta.setFromUnitVectors(_vCur, _vTgt);

  bone.parent.getWorldQuaternion(_qParent);
  _qParentInv.copy(_qParent).invert();

  // q_new_local = q_parent^-1 * qDelta * q_parent * q_local
  _qTmp.copy(_qParentInv).multiply(_qDelta).multiply(_qParent).multiply(bone.quaternion);
  bone.quaternion.copy(_qTmp).normalize();
  bone.updateMatrixWorld(true);
}

function applyMeshyPose(rig, mode, elapsed, phase, stateTimer = 0) {
  if (!rig) return;
  const { group, model, bones, restQuats, leftSign, stance } = rig;
  const L = leftSign;
  const R = -leftSign;

  // 1. Reset to clean bind pose so A-pose keyframes never accumulate
  for (const [k, b] of Object.entries(bones)) {
    if (b && restQuats[k]) b.quaternion.copy(restQuats[k]);
  }

  const breath = Math.sin(elapsed * 2.1 + phase);
  const sway = Math.sin(elapsed * 1.15 + phase * 1.3);

  // 2. Spine breathing, posture crouch & head life
  if (bones.spine01) {
    const leanFwd = (stance === 'boss' || stance === 'raider') ? 0.14 : (stance === 'brawler' ? 0.08 : 0.02);
    const windupPitch = mode === 'windup' ? -0.18 : (mode === 'strike' ? 0.28 : 0);
    _eTmp.set(leanFwd + windupPitch + breath * 0.025, sway * 0.03, 0);
    _qTmp.setFromEuler(_eTmp);
    bones.spine01.quaternion.multiply(_qTmp);
  }
  if (bones.spine02) {
    _eTmp.set(breath * 0.022, Math.sin(elapsed * 0.9 + phase) * 0.025, 0);
    _qTmp.setFromEuler(_eTmp);
    bones.spine02.quaternion.multiply(_qTmp);
  }
  if (bones.head) {
    const headYaw = Math.sin(elapsed * 0.75 + phase) * 0.10;
    const headPitch = -0.02 + Math.sin(elapsed * 1.5 + phase) * 0.03;
    _eTmp.set(headPitch, headYaw, 0);
    _qTmp.setFromEuler(_eTmp);
    bones.head.quaternion.multiply(_qTmp);
  }

  model.updateMatrixWorld(true);

  // 3. Role & combat-mode specific arm targets in character-local space (+Y up, +Z forward, L/R horizontal)
  let lUpper, lFore, rUpper, rFore;

  if (mode === 'windup') {
    // Menacing overhead weapon windup!
    if (stance === 'boss') {
      lUpper = _vA.set(L * 0.42, -0.45, 0.78).clone();
      lFore  = _vA.set(L * 0.18,  0.15, 0.95).clone();
      rUpper = _vA.set(R * 0.35,  0.72, 0.58).clone();
      rFore  = _vA.set(R * 0.15,  0.94, 0.26).clone();
    } else if (stance === 'raider') {
      lUpper = _vA.set(L * 0.35, -0.65, 0.66).clone();
      lFore  = _vA.set(L * 0.12, -0.25, 0.95).clone();
      rUpper = _vA.set(R * 0.42,  0.55, 0.72).clone();
      rFore  = _vA.set(R * 0.20,  0.88, 0.42).clone();
    } else {
      // Brawler windup
      lUpper = _vA.set(L * 0.30, -0.50, 0.80).clone();
      lFore  = _vA.set(L * 0.05,  0.20, 0.96).clone();
      rUpper = _vA.set(R * 0.48, -0.30, 0.82).clone();
      rFore  = _vA.set(R * 0.35,  0.35, 0.86).clone();
    }
  } else if (mode === 'strike') {
    // Powerful downward / forward slash follow-through!
    lUpper = _vA.set(L * 0.35, -0.78, 0.50).clone();
    lFore  = _vA.set(L * 0.20, -0.55, 0.80).clone();
    rUpper = _vA.set(R * 0.15, -0.58, 0.80).clone();
    rFore  = _vA.set(L * 0.28, -0.52, 0.81).clone();
  } else {
    // Natural, relaxed or combat-ready IDLE stances — ZERO A-poses!
    if (stance === 'smith') {
      // Ed: Left arm comfortably down at side; right arm bent forward holding his blacksmith hammer with gentle forging tap
      const tap = Math.sin(elapsed * 3.4 + phase) * 0.14;
      lUpper = new THREE.Vector3(L * 0.15, -0.97, 0.14);
      lFore  = new THREE.Vector3(L * 0.06, -0.82, 0.56);
      rUpper = new THREE.Vector3(R * 0.18, -0.88, 0.44);
      rFore  = new THREE.Vector3(R * 0.06, -0.18 + tap, 0.97);
    } else if (stance === 'warm') {
      // Leslie & Charli: Relaxed arms down at sides, forearms gently folded forward
      const gest = Math.sin(elapsed * 1.7 + phase) * 0.06;
      lUpper = new THREE.Vector3(L * 0.12, -0.98, 0.12);
      lFore  = new THREE.Vector3(R * 0.14, -0.76 + gest, 0.62);
      rUpper = new THREE.Vector3(R * 0.12, -0.98, 0.12);
      rFore  = new THREE.Vector3(L * 0.14, -0.76 - gest, 0.62);
    } else if (stance === 'scout') {
      // Mel: Alert relaxed ranger stance, right hand resting near belt/hip
      lUpper = new THREE.Vector3(L * 0.14, -0.98, 0.10);
      lFore  = new THREE.Vector3(L * 0.08, -0.88, 0.46);
      rUpper = new THREE.Vector3(R * 0.24, -0.94, 0.18);
      rFore  = new THREE.Vector3(L * 0.18, -0.74, 0.64);
    } else if (stance === 'brawler') {
      // Travis: Confident arena fighter ready guard
      const bob = breath * 0.08;
      lUpper = new THREE.Vector3(L * 0.24, -0.78, 0.58);
      lFore  = new THREE.Vector3(R * 0.08,  0.22 + bob, 0.96);
      rUpper = new THREE.Vector3(R * 0.24, -0.82, 0.52);
      rFore  = new THREE.Vector3(L * 0.12,  0.14 - bob, 0.98);
    } else if (stance === 'raider') {
      // Goblin Raiders: Hunched combat stance, weapon held forward-ready
      const bob = breath * 0.07;
      lUpper = new THREE.Vector3(L * 0.26, -0.82, 0.50);
      lFore  = new THREE.Vector3(L * 0.08, -0.35 + bob, 0.92);
      rUpper = new THREE.Vector3(R * 0.28, -0.78, 0.55);
      rFore  = new THREE.Vector3(R * 0.10, -0.15 + bob, 0.98);
    } else if (stance === 'boss') {
      // Warden Skarn: Menacing heavy warlord combat guard with flaming greatsword raised ready
      const heave = breath * 0.08;
      lUpper = new THREE.Vector3(L * 0.30, -0.74, 0.58);
      lFore  = new THREE.Vector3(L * 0.05, -0.22 + heave, 0.96);
      rUpper = new THREE.Vector3(R * 0.32, -0.68, 0.65);
      rFore  = new THREE.Vector3(R * 0.12,  0.24 + heave, 0.96);
    } else {
      // Aaron / default relaxed standing watch — arms comfortably down by sides
      lUpper = new THREE.Vector3(L * 0.13, -0.98, 0.08);
      lFore  = new THREE.Vector3(L * 0.08, -0.92, 0.38);
      rUpper = new THREE.Vector3(R * 0.13, -0.98, 0.08);
      rFore  = new THREE.Vector3(R * 0.08, -0.92, 0.38);
    }
  }

  aimBoneToward(bones.leftArm, bones.leftForeArm, group, lUpper);
  if (bones.leftHand) aimBoneToward(bones.leftForeArm, bones.leftHand, group, lFore);
  aimBoneToward(bones.rightArm, bones.rightForeArm, group, rUpper);
  if (bones.rightHand) aimBoneToward(bones.rightForeArm, bones.rightHand, group, rFore);
}

// =========================================================================
// HANDCRAFTED 3D WEAPON & BOSS PROPS ATTACHED TO BONE SOCKETS
// =========================================================================
function buildBlacksmithHammer(invSc) {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022 * invSc, 0.026 * invSc, 0.42 * invSc, 8),
    new THREE.MeshStandardMaterial({ color: 0x5e3c20, roughness: 0.85 })
  );
  handle.position.y = 0.16 * invSc;
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.09 * invSc, 0.11 * invSc, 0.22 * invSc),
    new THREE.MeshStandardMaterial({ color: 0x3a3e44, roughness: 0.35, metalness: 0.86 })
  );
  head.position.y = 0.35 * invSc;
  g.add(handle, head);
  g.rotation.x = Math.PI * 0.45;
  return g;
}

function buildRaiderCleaver(invSc, isCaptain = false) {
  const g = new THREE.Group();
  const len = isCaptain ? 1.15 : 0.72;
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022 * invSc, 0.024 * invSc, 0.26 * invSc, 7),
    new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 0.85 })
  );
  handle.position.y = 0.08 * invSc;
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.14 * invSc, 0.03 * invSc, 0.05 * invSc),
    new THREE.MeshStandardMaterial({ color: 0x32343a, roughness: 0.4, metalness: 0.82 })
  );
  guard.position.y = 0.20 * invSc;
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.095 * invSc, len * invSc, 0.022 * invSc),
    new THREE.MeshStandardMaterial({ color: 0x8e96a0, roughness: 0.32, metalness: 0.85 })
  );
  blade.position.y = (0.20 + len * 0.5) * invSc;
  g.add(handle, guard, blade);
  g.rotation.x = Math.PI * 0.42;
  return g;
}

function buildCinderGreatsword(invSc) {
  const g = new THREE.Group();
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036 * invSc, 0.04 * invSc, 0.42 * invSc, 8),
    new THREE.MeshStandardMaterial({ color: 0x2c1b12, roughness: 0.85 })
  );
  grip.position.y = 0.12 * invSc;
  const pommel = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.075 * invSc, 0),
    new THREE.MeshStandardMaterial({ color: 0x402620, emissive: 0xff4508, emissiveIntensity: 0.8, metalness: 0.8, roughness: 0.3 })
  );
  pommel.position.y = -0.10 * invSc;
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.46 * invSc, 0.08 * invSc, 0.11 * invSc),
    new THREE.MeshStandardMaterial({ color: 0x2a2426, metalness: 0.88, roughness: 0.3 })
  );
  guard.position.y = 0.34 * invSc;
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.18 * invSc, 1.55 * invSc, 0.038 * invSc),
    new THREE.MeshStandardMaterial({
      color: 0x3b2c2a,
      emissive: 0xff480a,
      emissiveIntensity: 1.35,
      metalness: 0.78,
      roughness: 0.28,
    })
  );
  blade.position.y = 1.14 * invSc;
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.11 * invSc, 0.34 * invSc, 4),
    new THREE.MeshStandardMaterial({
      color: 0x523024,
      emissive: 0xff6218,
      emissiveIntensity: 1.6,
      metalness: 0.75,
      roughness: 0.25,
    })
  );
  tip.rotation.y = Math.PI * 0.25;
  tip.position.y = 2.08 * invSc;
  g.add(grip, pommel, guard, blade, tip);
  g.rotation.set(Math.PI * 0.48, 0, -0.25);
  g.scale.setScalar(1.18);
  return g;
}

function outfitWardenSkarn(model, invSc, bossTheme = 'default') {
  const skinTint = bossTheme === 'marsh' ? 0x305246 : bossTheme === 'caldera' ? 0x3c1f1a : 0x523e3c;
  const emHex    = bossTheme === 'marsh' ? 0x106848 : bossTheme === 'caldera' ? 0x992404 : 0x4a1204;
  const armorEm  = bossTheme === 'marsh' ? 0x18a872 : bossTheme === 'caldera' ? 0xd93800 : 0x6a1804;
  // Scorched volcanic iron skin/armor tint with glowing ember accents
  model.traverse((o) => {
    if (o.isMesh && o.material) {
      if (o.material.color) o.material.color.multiply(new THREE.Color(skinTint));
      if (o.material.emissive) {
        o.material.emissive.setHex(emHex);
        o.material.emissiveIntensity = 0.45;
        o.userData.origEmissive = o.material.emissive.clone();
      }
      o.material.roughness = 0.55;
      o.material.metalness = 0.45;
    }
  });

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x262022,
    emissive: armorEm,
    emissiveIntensity: 0.55,
    metalness: 0.82,
    roughness: 0.34,
  });

  // Horned Cinder Crown on Head
  const head = model.getObjectByName('Head');
  if (head) {
    const crown = new THREE.Group();
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.18 * invSc, 0.032 * invSc, 6, 12), armorMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.20 * invSc;
    crown.add(band);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055 * invSc, 0.34 * invSc, 6), armorMat);
      horn.position.set(s * 0.16 * invSc, 0.34 * invSc, 0.03 * invSc);
      horn.rotation.z = -s * 0.42;
      crown.add(horn);
    }
    head.add(crown);
  }

  // Spiked Obsidian Pauldrons on Left/Right Shoulders
  for (const [bName, s] of [['LeftShoulder', 1], ['RightShoulder', -1]]) {
    const sh = model.getObjectByName(bName);
    if (!sh) continue;
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.18 * invSc, 8, 6), armorMat);
    pad.scale.set(1.2, 0.75, 1.1);
    pad.position.set(0, 0.08 * invSc, 0);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05 * invSc, 0.26 * invSc, 5), armorMat);
    spike.position.set(0, 0.24 * invSc, 0);
    spike.rotation.z = s * 0.25;
    sh.add(pad, spike);
  }

  // Massive Flaming Cinder Greatsword in RightHand
  const rHand = model.getObjectByName('RightHand');
  if (rHand) {
    rHand.add(buildCinderGreatsword(invSc));
  }
}

export class EntityManager {
  constructor(scene, loader) {
    this.scene = scene;
    this.loader = loader;
    this.modelCache = new Map();
    this.hero = null;
    this.npcs = [];
    this.enemies = [];
    this.sparringTravis = null;
    this.particles = [];
    this.lootDrops = [];
    this._splinterGeo = new THREE.BoxGeometry(0.34, 0.08, 0.11);
    this._woodMat = new THREE.MeshStandardMaterial({ color: 0xa46c38, roughness: 0.85, metalness: 0.05 });
    this._barrelMat = new THREE.MeshStandardMaterial({ color: 0x7a4824, roughness: 0.82, metalness: 0.12 });
    this._coinGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.07, 10);
    this._coinMat = new THREE.MeshStandardMaterial({ color: 0xffd24c, emissive: 0xd98a12, emissiveIntensity: 0.7, roughness: 0.25, metalness: 0.85 });
    this._shardGeo = new THREE.OctahedronGeometry(0.24, 0);
    this._shardMat = new THREE.MeshStandardMaterial({ color: 0xff7b29, emissive: 0xff4500, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.35 });
    this._orbGeo = new THREE.SphereGeometry(0.20, 8, 8);
    this._orbMat = new THREE.MeshStandardMaterial({ color: 0x54e888, emissive: 0x1ea852, emissiveIntensity: 0.85, roughness: 0.25 });
  }

  async loadCached(url) {
    if (this.modelCache.has(url)) return this.modelCache.get(url);
    const gltf = await new Promise((resolve) => {
      this.loader.load(url, resolve, undefined, () => resolve(null));
    });
    this.modelCache.set(url, gltf);
    return gltf;
  }

  cloneCharacter(gltf, targetHeight, castShadow = true, opts = {}) {
    const group = new THREE.Group();
    if (!gltf || !gltf.scene) {
      const fb = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.35, Math.max(0.4, targetHeight - 0.7), 4, 8),
        new THREE.MeshStandardMaterial({ color: 0xb08a62 })
      );
      fb.position.y = targetHeight * 0.5;
      group.add(fb);
      return { group, model: fb, anim: null, scale: 1 };
    }

    const model = SkeletonUtils.clone(gltf.scene);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const sz = new THREE.Vector3();
    const ctr = new THREE.Vector3();
    box.getSize(sz);
    box.getCenter(ctr);
    const sc = sz.y > 0.01 ? targetHeight / sz.y : 1;

    model.scale.setScalar(sc);
    if (opts.isWolfVariant) {
      // Muscular timber-wolf build (wider shoulders/chest than slender fox)
      model.scale.x *= 1.18;
      model.scale.z *= 1.06;
    }
    model.position.set(-ctr.x * model.scale.x, -box.min.y * sc, -ctr.z * model.scale.z);
    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = castShadow;
        o.receiveShadow = true;
        o.frustumCulled = true;
        if (o.material) {
          o.material = o.material.clone();
          o.material.envMapIntensity = 0.9;
          if (opts.isWolfVariant && o.material.color) {
            // Timberfang dark charcoal/slate-grey wolf pelt tint
            const wolfTint = opts.variantTheme === 'marsh' ? 0x2f4d3d
              : opts.variantTheme === 'caldera' ? 0x3d241c
              : (opts.isBoss ? 0x3b383d : 0x5c5854);
            o.material.color.setHex(wolfTint);
            o.material.roughness = 0.88;
            if (opts.variantTheme === 'caldera' && o.material.emissive) {
              o.material.emissive.setHex(0x7a1c04);
              o.material.emissiveIntensity = 0.55;
            } else if (opts.variantTheme === 'marsh' && o.material.emissive) {
              o.material.emissive.setHex(0x0d4f38);
              o.material.emissiveIntensity = 0.35;
            } else if (opts.isBoss && o.material.emissive) {
              o.material.emissive.setHex(0x281006);
              o.material.emissiveIntensity = 0.35;
            }
          }
          o.userData.origEmissive = o.material.emissive ? o.material.emissive.clone() : new THREE.Color(0x000000);
        }
      }
    });
    group.add(model);

    const anim = (gltf.animations && gltf.animations.length > 0)
      ? createAnimController(model, gltf.animations)
      : null;
    return { group, model, anim, scale: sc };
  }

  async initHero(startPos, equipped = null, activeWeaponSlot = 1) {
    const [heroGltf, swordGltf] = await Promise.all([
      this.loadCached('../models/male.glb'),
      this.loadCached('../models/militia_longsword.glb'),
    ]);
    this.heroGltf = heroGltf;
    this.swordGltf = swordGltf;

    const { group, model, anim, scale } = this.cloneCharacter(heroGltf, 1.84, false);
    const root = new THREE.Group();
    root.add(group);
    root.updateMatrixWorld(true);

    const rightHand =
      model.getObjectByName('mixamorig:RightHand') ||
      model.getObjectByName('mixamorigRightHand') ||
      model.getObjectByName('RightHand');

    // FIX 1: militia_longsword.glb has blade tip at min.y and hilt/crossguard/pommel at max.y!
    // Flip 180° around Z so Ash grips the leather handle cleanly and the steel blade extends outward!
    let swordRoot = new THREE.Group();
    if (swordGltf && swordGltf.scene) {
      const sw = swordGltf.scene.clone(true);
      sw.updateMatrixWorld(true);
      const sBox = new THREE.Box3().setFromObject(sw);
      const sSz = new THREE.Vector3();
      const sCtr = new THREE.Vector3();
      sBox.getSize(sSz);
      sBox.getCenter(sCtr);
      const worldLen = 1.18;
      const swScale = (worldLen / Math.max(0.01, sSz.y)) / scale;
      sw.scale.setScalar(swScale);
      sw.rotation.z = Math.PI;
      // Leather handle sits at ~91% of sBox.y (between crossguard at ~82% and pommel at 100%)
      const gripY = sBox.max.y - sSz.y * 0.095;
      sw.position.set(sCtr.x * swScale, gripY * swScale, -sCtr.z * swScale);
      sw.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.material) {
            o.material = o.material.clone();
            o.material.metalness = Math.max(o.material.metalness ?? 0.5, 0.72);
            o.material.roughness = Math.min(o.material.roughness ?? 0.4, 0.32);
            o.material.envMapIntensity = 1.25;
          }
        }
      });
      swordRoot.add(sw);
    }

    if (rightHand) {
      const handSocket = new THREE.Object3D();
      handSocket.name = 'WeaponHandSocket';
      handSocket.position.set(-0.03152, 0.08800, 0.03696);
      handSocket.quaternion.set(0.69099, 0.69099, 0.15011, 0.15011).normalize();
      handSocket.add(swordRoot);
      rightHand.add(handSocket);
    } else {
      swordRoot.position.set(0.42, 1.05, 0.25);
      root.add(swordRoot);
    }

    const leftForeArm =
      model.getObjectByName('mixamorig:LeftForeArm') ||
      model.getObjectByName('mixamorigLeftForeArm') ||
      model.getObjectByName('LeftForeArm');

    const buckler = new THREE.Group();
    const invSc = 1 / scale;
    const disk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32 * invSc, 0.30 * invSc, 0.06 * invSc, 14),
      new THREE.MeshStandardMaterial({ color: 0x6b4324, roughness: 0.72, metalness: 0.22 })
    );
    disk.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.31 * invSc, 0.035 * invSc, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0xcfa254, roughness: 0.36, metalness: 0.78 })
    );
    const boss = new THREE.Mesh(
      new THREE.SphereGeometry(0.095 * invSc, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xdcb466, roughness: 0.30, metalness: 0.85 })
    );
    boss.position.z = 0.04 * invSc;
    buckler.add(disk, rim, boss);

    if (leftForeArm) {
      const shieldSocket = new THREE.Object3D();
      shieldSocket.name = 'LeftShieldSocket';
      shieldSocket.position.set(-0.065 * invSc, 0.14 * invSc, 0.02 * invSc);
      shieldSocket.rotation.set(0.15, -Math.PI * 0.45, 0.1);
      shieldSocket.add(buckler);
      leftForeArm.add(shieldSocket);
    }

    const slashArc = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 2.15, 20, 1, -Math.PI * 0.42, Math.PI * 0.84),
      new THREE.MeshBasicMaterial({
        map: createSlashTrailTexture(),
        color: 0xffe49e,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    slashArc.rotation.x = -Math.PI / 2;
    slashArc.position.y = 1.15;
    root.add(slashArc);

    const heroShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.58, 12),
      new THREE.MeshBasicMaterial({ color: 0x0e0a06, transparent: true, opacity: 0.40, depthWrite: false })
    );
    heroShadow.rotation.x = -Math.PI / 2;
    heroShadow.position.y = 0.03;
    root.add(heroShadow);

    const startY = getHeight(startPos.x, startPos.z);
    root.position.set(startPos.x, startY, startPos.z);
    root.rotation.y = Math.PI;
    this.scene.add(root);

    if (anim) {
      anim.play('idle', { fade: 0 });
      anim.mixer.update(0.016);
    }

    const gearRig = buildHeroGearRig(model, scale, swordRoot, buckler);
    this.hero = {
      root,
      group,
      model,
      anim,
      rightHandBone: rightHand,
      swordRoot,
      buckler,
      gearRig,
      slashArc,
      x: startPos.x,
      z: startPos.z,
      rotY: Math.PI,
      velX: 0,
      velZ: 0,
      attackTimer: 0,
      attackDuration: 0.42,
      attackStep: 0,
      comboWindow: 0,
      hitApplied: false,
      rollTimer: 0,
      rollCooldown: 0,
      rollDirX: 0,
      rollDirZ: -1,
      iFrameTimer: 0,
      counterBuffTimer: 0,
      hurtTimer: 0,
      moving: false,
    };

    if (equipped) this.applyHeroGear(equipped, activeWeaponSlot);
    return this.hero;
  }

  applyHeroGear(equipped, activeWeaponSlot = 1) {
    if (!this.hero || !this.hero.gearRig) return;
    applyHeroGearVisuals(this.hero.gearRig, equipped, activeWeaponSlot);
  }

  clearLevelEntities() {
    for (const n of this.npcs) this.scene.remove(n.root);
    for (const e of this.enemies) this.scene.remove(e.root);
    for (const d of this.lootDrops) this.scene.remove(d.mesh);
    if (this.sparringTravis) {
      this.scene.remove(this.sparringTravis.root);
      this.sparringTravis = null;
    }
    this.npcs = [];
    this.enemies = [];
    this.lootDrops = [];
  }

  async initNPCs(levelId = 'level1') {
    const levelNpcs = NPCS.filter((n) => (n.level || 'level1') === levelId);
    const gltfs = await Promise.all(levelNpcs.map((n) => this.loadCached(n.model)));
    this.npcs = [];

    levelNpcs.forEach((cfg, idx) => {
      const { group, model, anim, scale } = this.cloneCharacter(gltfs[idx], cfg.height, false);
      const root = new THREE.Group();
      root.add(group);

      const poseRig = initMeshyPoseRig(group, model, cfg.stance || 'relaxed');

      // Give Ed a real 3D Blacksmith Hammer in his RightHand!
      if ((cfg.id === 'ed' || cfg.id === 'ed_l3') && poseRig && poseRig.bones.rightHand) {
        poseRig.bones.rightHand.add(buildBlacksmithHammer(1 / scale));
      }

      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshBasicMaterial({ color: 0xffd26a })
      );
      marker.position.y = cfg.height + 0.55;
      root.add(marker);

      const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.55, 12),
        new THREE.MeshBasicMaterial({ color: 0x0e0a06, transparent: true, opacity: 0.36, depthWrite: false })
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.03;
      root.add(shadowDisc);

      const y = getHeight(cfg.x, cfg.z);
      root.position.set(cfg.x, y, cfg.z);
      root.rotation.y = cfg.rotY;
      this.scene.add(root);

      // Apply natural relaxed pose immediately so frame 0 has ZERO A-poses
      if (poseRig) applyMeshyPose(poseRig, 'idle', 0.2, idx * 1.1);

      this.npcs.push({
        ...cfg,
        // Keep the GLB URL: `model` below is overwritten by the cloned Object3D.
        modelUrl: cfg.model,
        root,
        group,
        model,
        anim,
        poseRig,
        marker,
        baseY: y,
        phase: idx * 1.1,
      });
    });
  }

  async initEnemies(diffConfig, levelId = 'level1') {
    const spawns = LEVEL_ENEMIES[levelId] || LEVEL_ENEMIES.level1;
    const uniqueUrls = [...new Set(spawns.map((e) => e.model))];
    await Promise.all(uniqueUrls.map((u) => this.loadCached(u)));

    this.enemies = [];
    for (let i = 0; i < spawns.length; i++) {
      const cfg = spawns[i];
      const gltf = this.modelCache.get(cfg.model);
      const { group, model, anim, scale } = this.cloneCharacter(gltf, cfg.height, false, {
        isWolfVariant: cfg.isWolfVariant,
        isBoss: cfg.isBoss,
        variantTheme: cfg.variantTheme,
      });
      const root = new THREE.Group();
      root.add(group);

      const poseRig = cfg.isWolfVariant ? null : initMeshyPoseRig(group, model, cfg.stance || 'raider');

      if (cfg.isWardenBoss) {
        outfitWardenSkarn(model, 1 / scale, cfg.bossTheme || 'default');
        const bossLightHex = cfg.bossTheme === 'marsh' ? 0x26e89a : cfg.bossTheme === 'caldera' ? 0xff3b00 : 0xff5a18;
        const glowLight = new THREE.PointLight(bossLightHex, 4.2, 16, 1.6);
        glowLight.position.set(0, 1.7, 0.7);
        root.add(glowLight);
      } else if (cfg.type === 'raider' && poseRig && poseRig.bones.rightHand) {
        poseRig.bones.rightHand.add(buildRaiderCleaver(1 / scale, Boolean(cfg.isBoss)));
      }

      const teleRing = new THREE.Mesh(
        new THREE.RingGeometry(cfg.range * 0.68, cfg.range * 0.96, 24),
        new THREE.MeshBasicMaterial({ color: 0xff4632, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
      );
      teleRing.rotation.x = -Math.PI / 2;
      teleRing.position.y = 0.08;
      teleRing.visible = false;
      root.add(teleRing);

      const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(cfg.isBoss ? 0.95 : 0.58, 12),
        new THREE.MeshBasicMaterial({ color: 0x0e0a06, transparent: true, opacity: 0.38, depthWrite: false })
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.03;
      root.add(shadowDisc);

      let hpBarGroup = null, hpBarFill = null;
      if (!cfg.isBoss) {
        hpBarGroup = new THREE.Group();
        hpBarGroup.position.y = cfg.height + 0.42;
        const bg = new THREE.Mesh(
          new THREE.PlaneGeometry(1.15, 0.13),
          new THREE.MeshBasicMaterial({ color: 0x160f0c, side: THREE.DoubleSide })
        );
        hpBarFill = new THREE.Mesh(
          new THREE.PlaneGeometry(1.08, 0.08),
          new THREE.MeshBasicMaterial({ color: 0xe64840, side: THREE.DoubleSide })
        );
        hpBarFill.position.z = 0.01;
        hpBarGroup.add(bg, hpBarFill);
        hpBarGroup.visible = false;
        root.add(hpBarGroup);
      }

      const y = getHeight(cfg.x, cfg.z);
      root.position.set(cfg.x, y, cfg.z);
      this.scene.add(root);

      if (cfg.isWolfVariant && anim) {
        anim.play('idle', { fade: 0 });
        anim.mixer.update(0.1 + i * 0.37);
      } else if (poseRig) {
        applyMeshyPose(poseRig, 'idle', 0.2, i * 0.9);
      }

      const maxHp = Math.round(cfg.hp * diffConfig.enemyHp);
      this.enemies.push({
        ...cfg,
        modelUrl: cfg.model,
        root,
        group,
        model,
        anim,
        poseRig,
        teleRing,
        hpBarGroup,
        hpBarFill,
        homeX: cfg.x,
        homeZ: cfg.z,
        x: cfg.x,
        z: cfg.z,
        rotY: 0,
        hp: maxHp,
        maxHp,
        alive: true,
        state: 'idle',
        stateTimer: 0,
        attackCooldown: 0.6,
        hitFlash: 0,
        knockX: 0,
        knockZ: 0,
        respawnTimer: 0,
        phase: i * 0.9,
      });
    }
  }

  updateEnemyPose(e, dt, elapsed) {
    if (e.isWolfVariant) {
      // Quadruped wolf uses ONLY its native 51-bone quadruped animations (Idle, Walk, Gallop, Attack)
      if (e.anim) e.anim.mixer.update(dt);
      return;
    }

    if (e.poseRig) {
      if (e.state === 'chase' && e.anim && e.anim.getActiveKey() === 'run') {
        e.anim.mixer.update(dt);
      } else if (e.state === 'return' && e.anim && e.anim.getActiveKey() === 'walk') {
        e.anim.mixer.update(dt);
      } else {
        // Idle, Windup, or Strike -> clean bone-driven combat stance (ZERO A-pose!)
        if (e.anim) e.anim.stopAll();
        const mode = e.state === 'windup' ? 'windup' : (e.state === 'strike' ? 'strike' : 'idle');
        applyMeshyPose(e.poseRig, mode, elapsed, e.phase, e.stateTimer);
      }
    } else if (e.anim) {
      e.anim.mixer.update(dt);
    }
  }

  startTravisSpar(diffConfig) {
    const npc = this.npcs.find((n) => n.id === 'travis');
    if (!npc) return null;
    npc.root.visible = false;

    // npc.model is the cloned Object3D (spread overwrite); the URL lives in npc.modelUrl.
    const modelUrl = npc.modelUrl || (typeof npc.model === 'string' ? npc.model : '../models/travis_ogre.glb');
    const gltf = this.modelCache.get(modelUrl);
    const { group, model, anim } = this.cloneCharacter(gltf, 2.08, false);
    const root = new THREE.Group();
    root.add(group);

    const poseRig = initMeshyPoseRig(group, model, 'brawler');

    const teleRing = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.75, 24),
      new THREE.MeshBasicMaterial({ color: 0xff9a36, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
    );
    teleRing.rotation.x = -Math.PI / 2;
    teleRing.position.y = 0.08;
    teleRing.visible = false;
    root.add(teleRing);

    const sx = 34, sz = 71;
    root.position.set(sx, getHeight(sx, sz), sz);
    this.scene.add(root);

    if (poseRig) applyMeshyPose(poseRig, 'idle', 0.1, 0);

    const maxHp = Math.round(205 * diffConfig.enemyHp);
    this.sparringTravis = {
      id: 'travis_spar',
      type: 'spar',
      stance: 'brawler',
      name: 'Travis — Arena Master',
      region: 'outpost',
      isBoss: true,
      root, group, model, anim, poseRig, teleRing,
      homeX: sx, homeZ: sz,
      x: sx, z: sz,
      rotY: -1.45,
      hp: maxHp, maxHp,
      dmg: 18, speed: 4.3, range: 2.8, height: 2.08,
      gold: 40, shardChance: 0,
      alive: true, state: 'idle', stateTimer: 0, attackCooldown: 0.9,
      hitFlash: 0, knockX: 0, knockZ: 0,
      phase: 0,
    };
    return this.sparringTravis;
  }

  endTravisSpar() {
    if (this.sparringTravis) {
      this.scene.remove(this.sparringTravis.root);
      this.sparringTravis = null;
    }
    const npc = this.npcs.find((n) => n.id === 'travis');
    if (npc) npc.root.visible = true;
  }

  spawnBurst(x, y, z, colorHex, count = 8, speed = 4.2) {
    const geo = new THREE.OctahedronGeometry(0.11, 0);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.7);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * sp,
        vy: 1.8 + Math.random() * 3.0,
        vz: Math.sin(a) * sp,
        life: 0.34 + Math.random() * 0.22,
        maxLife: 0.56,
      });
    }
  }

  flashModel(model, hexColor) {
    model.traverse((o) => {
      if (o.isMesh && o.material && o.material.emissive) {
        o.material.emissive.setHex(hexColor);
        o.material.emissiveIntensity = hexColor ? 0.95 : 0;
      }
    });
  }

  clearFlash(model) {
    model.traverse((o) => {
      if (o.isMesh && o.material && o.material.emissive && o.userData.origEmissive) {
        o.material.emissive.copy(o.userData.origEmissive);
        o.material.emissiveIntensity = o.userData.origEmissive.getHex() ? 0.45 : 0;
      }
    });
  }

  spawnSplinters(x, y, z, kind = 'crate') {
    const mat = kind === 'barrel' ? this._barrelMat : this._woodMat;
    const count = 12;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this._splinterGeo, mat);
      m.position.set(x + (Math.random() - 0.5) * 0.5, y + 0.25 + Math.random() * 0.55, z + (Math.random() - 0.5) * 0.5);
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      const s = 0.7 + Math.random() * 0.9;
      m.scale.set(s, 0.8 + Math.random() * 0.5, 0.8 + Math.random() * 0.5);
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const sp = 2.6 + Math.random() * 3.8;
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * sp,
        vy: 3.2 + Math.random() * 3.4,
        vz: Math.sin(a) * sp,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        rz: (Math.random() - 0.5) * 14,
        floorY: getHeight(x, z) + 0.06,
        bounce: true,
        life: 0.78 + Math.random() * 0.34,
        maxLife: 1.12,
      });
    }
  }

  spawnLootDrop(x, z, kind = 'gold', amount = 8) {
    const geo = kind === 'shard' ? this._shardGeo : (kind === 'health' ? this._orbGeo : this._coinGeo);
    const mat = kind === 'shard' ? this._shardMat : (kind === 'health' ? this._orbMat : this._coinMat);
    const m = new THREE.Mesh(geo, mat);
    if (kind === 'gold') m.rotation.x = Math.PI * 0.5;
    const baseY = getHeight(x, z);
    m.position.set(x, baseY + 0.65, z);
    const a = Math.random() * Math.PI * 2;
    const sp = 1.6 + Math.random() * 1.9;
    this.scene.add(m);
    this.lootDrops.push({
      mesh: m,
      kind,
      amount,
      x,
      y: baseY + 0.65,
      z,
      vx: Math.cos(a) * sp,
      vy: 3.8 + Math.random() * 1.8,
      vz: Math.sin(a) * sp,
      age: 0,
      phase: Math.random() * Math.PI * 2,
    });
  }

  updateLootDrops(dt, elapsed, heroX, heroZ, onCollect) {
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const d = this.lootDrops[i];
      d.age += dt;
      // Arc & settle on ground
      d.vy -= 12.0 * dt;
      d.x += d.vx * dt;
      d.z += d.vz * dt;
      d.y += d.vy * dt;
      const groundY = getHeight(d.x, d.z) + 0.34;
      if (d.y < groundY) {
        d.y = groundY;
        if (Math.abs(d.vy) > 1.2) {
          d.vy = -d.vy * 0.38;
          d.vx *= 0.6;
          d.vz *= 0.6;
        } else {
          d.vy = 0;
          d.vx *= Math.pow(0.08, dt);
          d.vz *= Math.pow(0.08, dt);
        }
      }

      // Magnetic pull toward Ash after brief pop delay so player sees it drop!
      const dx = heroX - d.x;
      const dz = heroZ - d.z;
      const dist = Math.hypot(dx, dz);
      if (d.age > 0.28 && dist < 3.6) {
        const pull = Math.min(14, 5.5 + (3.6 - dist) * 3.0);
        if (dist > 0.01) {
          d.x += (dx / dist) * pull * dt;
          d.z += (dz / dist) * pull * dt;
        }
      }

      if (d.age > 0.25 && dist < 1.25) {
        this.scene.remove(d.mesh);
        this.lootDrops.splice(i, 1);
        if (onCollect) onCollect(d);
        continue;
      }

      const bob = Math.sin(elapsed * 4.5 + d.phase) * 0.11;
      d.mesh.position.set(d.x, d.y + bob, d.z);
      d.mesh.rotation.y = elapsed * 3.4 + d.phase;
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 11.0 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.bounce && p.mesh.position.y < p.floorY) {
        p.mesh.position.y = p.floorY;
        p.vy = -p.vy * 0.35;
        p.vx *= 0.65;
        p.vz *= 0.65;
      }
      if (p.rx) {
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.y += p.ry * dt;
        p.mesh.rotation.z += p.rz * dt;
      }
      const fade = Math.min(1, p.life / (p.maxLife * 0.45));
      if (!p.bounce) {
        p.mesh.scale.setScalar(Math.max(0.05, p.life / p.maxLife));
      } else if (fade < 1) {
        p.mesh.scale.multiplyScalar(Math.max(0.85, 1 - dt * 1.8));
      }
    }
  }

  updateNPCs(dt, elapsed, heroX, heroZ) {
    for (const n of this.npcs) {
      if (this.sparringTravis && n.id === 'travis') {
        n.root.visible = false;
        continue;
      }
      const dist = Math.hypot(heroX - n.x, heroZ - n.z);
      n.root.visible = dist < 38;
      if (!n.root.visible) continue;

      if (dist < 6.5) {
        const targetRot = Math.atan2(heroX - n.x, heroZ - n.z);
        let diff = targetRot - n.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.root.rotation.y += diff * Math.min(1, dt * 6);
      }

      if (n.poseRig) {
        applyMeshyPose(n.poseRig, 'idle', elapsed, n.phase);
      } else if (n.anim) {
        n.anim.mixer.update(dt);
      }

      n.marker.position.y = n.height + 0.55 + Math.sin(elapsed * 2.6 + n.phase) * 0.09;
      n.marker.rotation.y = elapsed * 1.6;
    }
  }
}
