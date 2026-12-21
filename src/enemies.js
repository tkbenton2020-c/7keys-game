// Hostile Overland Trail Enemies along Hogback Woods (Goblin Scavengers & Timberfang Wolves)
// Standing rule: NO red/glowing ground telegraph rings on Normal or Hero difficulty!
// Visual windup telegraphs (rearing posture + model flash) on all difficulties; ground ring ONLY on Squire mode.
import * as THREE from '../vendor/three.module.js';
import * as SkeletonUtils from '../vendor/addons/SkeletonUtils.js';
import { setupHumanoidAnimation } from './anim.js?v=20261221b';
import { sceneOf } from './scenes.js?v=20261221b';

const ENEMY_SPAWNS = [
  // Encounter 1: North Hogback Clearing
  { id: 'gob_1', kind: 'goblin', name: 'Goblin Scavenger', x: 16.5, z: 46.5, maxHp: 55, dmg: 2, xp: 18, gold: 3 },
  { id: 'gob_2', kind: 'goblin', name: 'Goblin Scavenger', x: 21.0, z: 50.0, maxHp: 55, dmg: 2, xp: 18, gold: 3 },

  // Encounter 2: Hogback Ridge Bend
  { id: 'wolf_1', kind: 'wolf', name: 'Timberfang Wolf', x: 27.5, z: 70.0, maxHp: 67, dmg: 2, xp: 24, gold: 4 },
  { id: 'wolf_2', kind: 'wolf', name: 'Timberfang Wolf', x: 31.0, z: 74.5, maxHp: 67, dmg: 2, xp: 24, gold: 4 },

  // Encounter 3: South Woods Ambush (approaching Aaron's Training Yard)
  { id: 'gob_3',  kind: 'goblin', name: 'Goblin Scavenger', x: 16.5, z: 92.5, maxHp: 61, dmg: 2, xp: 20, gold: 4 },
  { id: 'gob_4',  kind: 'goblin', name: 'Goblin Scavenger', x: 12.5, z: 95.5, maxHp: 61, dmg: 2, xp: 20, gold: 4 },
  { id: 'wolf_3', kind: 'wolf',   name: 'Timberfang Wolf',  x: 18.5, z: 97.0, maxHp: 72, dmg: 2, xp: 26, gold: 5 },

  // Encounter 4: Bracken Hollow Poacher Camp (Bracken Keykeeper holds the Brass Cage Key for Maggie's padlock!)
  { id: 'bracken_keykeeper', kind: 'goblin', group: 'bracken_ambush', isKeykeeper: true, name: 'Bracken Keykeeper', x: -21.0, z: 158.0, maxHp: 78, dmg: 2, xp: 35, gold: 8 },
  { id: 'bracken_gob_2',     kind: 'goblin', group: 'bracken_ambush', name: 'Goblin Poacher',   x: -14.5, z: 159.5, maxHp: 55, dmg: 2, xp: 22, gold: 4 },
  { id: 'bracken_wolf_1',    kind: 'wolf',   group: 'bracken_ambush', name: 'Timberfang Wolf',  x: -18.0, z: 155.5, maxHp: 67, dmg: 2, xp: 26, gold: 5 },

  // Encounter 5: Millstone Woods Road (Aaron's Yard -> Home Hollows Village)
  { id: 'mill_gob_1',  kind: 'goblin', name: 'Goblin Scavenger', x: 19.0, z: 148.0, maxHp: 61, dmg: 2, xp: 22, gold: 4 },
  { id: 'mill_wolf_1', kind: 'wolf',   name: 'Timberfang Wolf',  x: 25.0, z: 162.0, maxHp: 72, dmg: 2, xp: 28, gold: 5 },
  { id: 'mill_gob_2',  kind: 'goblin', name: 'Goblin Scavenger', x: 29.0, z: 174.0, maxHp: 64, dmg: 2, xp: 24, gold: 5 },

  // Encounter 6: Ridgeback Ravine Wolf Pack (prowling around Murphy's snagged pine post!)
  { id: 'ravine_wolf_1', kind: 'wolf',   group: 'ravine_ambush', name: 'Timberfang Wolf',  x: 63.5, z: 209.5, maxHp: 70, dmg: 2, xp: 28, gold: 5 },
  { id: 'ravine_wolf_2', kind: 'wolf',   group: 'ravine_ambush', name: 'Timberfang Wolf',  x: 65.5, z: 215.0, maxHp: 70, dmg: 2, xp: 28, gold: 5 },
  { id: 'ravine_gob_1',  kind: 'goblin', group: 'ravine_ambush', name: 'Goblin Scavenger', x: 63.0, z: 212.5, maxHp: 61, dmg: 2, xp: 24, gold: 5 },

  // Encounter 7: Eagle Ridge Peak Mountain Ambush (guarding the snared Hawk!)
  { id: 'eagle_gob_1',  kind: 'goblin', group: 'eagle_ambush', name: 'Mountain Goblin',   x: 101.0, z: 206.5, maxHp: 67, dmg: 2, xp: 28, gold: 6 },
  { id: 'eagle_gob_2',  kind: 'goblin', group: 'eagle_ambush', name: 'Mountain Goblin',   x: 103.5, z: 200.5, maxHp: 67, dmg: 2, xp: 28, gold: 6 },
  { id: 'eagle_wolf_1', kind: 'wolf',   group: 'eagle_ambush', name: 'Alpine Timberfang', x: 108.0, z: 208.5, maxHp: 78, dmg: 2, xp: 34, gold: 8 }
];

function makeHpBarSprite() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 24;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.45, 0.27, 1);
  sprite.visible = false;
  return { sprite, canvas: c, ctx, tex };
}

function drawHpBar(bar, ratio) {
  const { ctx, canvas, tex } = bar;
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(18, 12, 8, 0.85)';
  ctx.fillRect(0, 2, w, h - 4);
  ctx.strokeStyle = '#d9b56c';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 3.5, w - 3, h - 7);
  const fillW = Math.max(0, Math.round((w - 10) * Math.max(0, Math.min(1, ratio))));
  ctx.fillStyle = ratio > 0.45 ? '#d9483b' : '#ff7b29';
  ctx.fillRect(5, 6, fillW, h - 12);
  tex.needsUpdate = true;
}

export async function createEnemySystem(scene, collision, getHeight, loadGLTF, normalizeModel, breakables) {
  const [gobGltf, wolfGltf] = await Promise.all([
    loadGLTF('./assets/models/goblin_scavenger.glb?v=20261221b'),
    loadGLTF('./assets/models/timberfang_wolf.glb?v=20261221b')
  ]);

  const squireRingGeo = new THREE.RingGeometry(0.95, 1.30, 20);
  squireRingGeo.rotateX(-Math.PI / 2);

  const enemies = [];

  for (let i = 0; i < ENEMY_SPAWNS.length; i++) {
    const def = ENEMY_SPAWNS[i];
    const gltf = def.kind === 'wolf' ? wolfGltf : gobGltf;
    const height = def.kind === 'wolf' ? 1.05 : (def.isKeykeeper ? 1.50 : 1.32);

    const root = new THREE.Group();
    const y0 = getHeight(def.x, def.z);
    root.position.set(def.x, y0, def.z);
    // Scene manager must not toggle this enemy's child meshes by their spawn position:
    // gob_1/gob_2 spawn at z<52 (Pour Farm bucket) but live in the Hogback encounter, so their
    // SkinnedMesh was hidden while the enemy root stayed 'visible' -> invisible/!popping enemies.
    root.userData.isEnemyRoot = true;
    root.userData.homeScene = sceneOf(def.x, def.z);
    scene.add(root);

    const cloned = SkeletonUtils.clone(gltf.scene);
    const norm = normalizeModel(cloned, height, true, true);
    root.add(norm);

    // Prevent SkinnedMesh frustum-culling flicker/glitching at distance!
    const mats = [];
    norm.traverse((c) => {
      if (c.isMesh || c.isSkinnedMesh) {
        c.frustumCulled = false;
        if (c.material) {
          c.material = c.material.clone();
          mats.push(c.material);
        }
      }
    });

    // Visual Brass Cage Key glint on the Bracken Keykeeper's belt so player can spot him naturally!
    if (def.isKeykeeper) {
      const keyOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({ color: 0xf5c842, emissive: 0xd4961a, emissiveIntensity: 0.65, metalness: 0.8, roughness: 0.2 })
      );
      keyOrb.position.set(0.26, 0.82, 0.14);
      keyOrb.frustumCulled = false;
      root.add(keyOrb);
    }

    // timberfang_wolf.glb walk/run clips deform the quadruped into an upright, twisted humanoid
    // (bind pose is a correct wolf). Keep wolves in their bind pose instead of playing those clips.
    const animSetup = setupHumanoidAnimation(cloned, def.kind === 'wolf' ? [] : gltf.animations, false);
    if (def.kind === 'wolf') animSetup.actions = {};
    const idleAct = animSetup.actions.idle || animSetup.actions.walk || Object.values(animSetup.actions)[0];
    if (idleAct) {
      idleAct.enabled = true;
      idleAct.setEffectiveWeight(1);
      idleAct.reset().play();
    }

    // Squire-only telegraph ring (STRICTLY hidden on Normal and Hero!)
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff4c3b, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
    const squireRing = new THREE.Mesh(squireRingGeo, ringMat);
    squireRing.position.y = 0.08;
    squireRing.visible = false;
    root.add(squireRing);

    // Floating HP bar (hidden until damaged)
    const hpBar = makeHpBarSprite();
    hpBar.sprite.position.set(0, height + 0.45, 0);
    root.add(hpBar.sprite);

    const collider = collision.addCircle(def.x, def.z, def.kind === 'wolf' ? 0.62 : 0.54, 'enemy_' + def.id);

    enemies.push({
      id: def.id,
      kind: def.kind,
      group: def.group || null,
      isKeykeeper: !!def.isKeykeeper,
      name: def.name,
      homeX: def.x,
      homeZ: def.z,
      x: def.x,
      y: y0,
      z: def.z,
      yaw: (i * 1.3) % (Math.PI * 2),
      hp: def.maxHp,
      maxHp: def.maxHp,
      dmg: def.dmg,
      xp: def.xp,
      gold: def.gold,
      alive: true,
      respawnTimer: 0,
      state: 'patrol', // patrol | chase | windup | recover
      stateTimer: 0,
      hitFlash: 0,
      knockVX: 0,
      knockVZ: 0,
      patrolAngle: i * 1.7,
      root,
      norm,
      mats,
      mixer: animSetup.mixer,
      actions: animSetup.actions,
      activeAct: idleAct,
      squireRing,
      hpBar,
      collider
    });
  }

  function setEnemyAnim(e, name) {
    const next = e.actions[name] || e.actions.walk || e.actions.idle;
    if (!next || next === e.activeAct) return;
    next.enabled = true;
    next.setEffectiveWeight(1);
    if (e.activeAct) e.activeAct.fadeOut(0.14);
    next.reset().fadeIn(0.14).play();
    e.activeAct = next;
  }

  // Player 3-hit sword combo hits enemies within reach + facing cone!
  function checkPlayerSwordHit(heroX, heroZ, heroYaw, comboStep = 0) {
    const reach = comboStep === 2 ? 2.85 : 2.50;
    const dmg = comboStep === 2 ? 26 : (comboStep === 1 ? 16 : 14);
    const knock = comboStep === 2 ? 7.5 : 4.2;
    const fwdX = Math.sin(heroYaw);
    const fwdZ = Math.cos(heroYaw);
    const results = [];

    const activeScene = (typeof window !== 'undefined' && window.__sceneMgr) ? window.__sceneMgr.active : null;
    for (const e of enemies) {
      if (!e.alive) continue;
      if (activeScene && e.root.userData.homeScene !== activeScene) continue;
      const dx = e.x - heroX;
      const dz = e.z - heroZ;
      const dist = Math.hypot(dx, dz);
      if (dist > reach) continue;
      const dot = dist > 0.05 ? (dx * fwdX + dz * fwdZ) / dist : 1;
      if (dot < -0.20) continue;

      e.hp -= dmg;
      e.hitFlash = 0.22;
      const invD = 1 / Math.max(0.15, dist);
      e.knockVX = dx * invD * knock;
      e.knockVZ = dz * invD * knock;

      if (breakables) breakables.spawnBurst(e.x, e.y + 0.85, e.z, 'hit', comboStep === 2 ? 12 : 8);

      if (e.hp <= 0) {
        e.hp = 0;
        e.alive = false;
        e.respawnTimer = 45.0;
        e.collider.enabled = false;
        e.root.visible = false;
        e.hpBar.sprite.visible = false;
        e.squireRing.visible = false;
        results.push({ id: e.id, kind: e.kind, group: e.group, isKeykeeper: e.isKeykeeper, name: e.name, dmg, killed: true, xp: e.xp, gold: e.gold });
      } else {
        drawHpBar(e.hpBar, e.hp / e.maxHp);
        e.hpBar.sprite.visible = true;
        // Interrupt windup slightly on heavy cleave
        if (comboStep === 2 && e.state === 'windup') {
          e.state = 'recover';
          e.stateTimer = 0.35;
        }
        results.push({ id: e.id, name: e.name, dmg, killed: false, hp: e.hp, maxHp: e.maxHp });
      }
    }
    return results;
  }

  const _camPos = new THREE.Vector3();
  const _camDir = new THREE.Vector3();
  function update(dt, elapsed, heroPos, isSquire, onHeroHit, cam) {
    const hasCam = !!cam;
    if (hasCam) {
      cam.getWorldPosition(_camPos);
      cam.getWorldDirection(_camDir);
    }
    for (const e of enemies) {
      if (!e.alive) {
        e.root.visible = false; // scene switches re-show the root; keep corpses hidden
        e.respawnTimer -= dt;
        if (e.respawnTimer <= 0 && heroPos && Math.hypot(heroPos.x - e.homeX, heroPos.z - e.homeZ) > 26) {
          e.alive = true;
          e.hp = e.maxHp;
          e.x = e.homeX;
          e.z = e.homeZ;
          e.y = getHeight(e.x, e.z);
          e.state = 'patrol';
          e.collider.enabled = true;
          e.collider.x = e.x;
          e.collider.z = e.z;
          e.hpBar.sprite.visible = false;
        }
        continue;
      }

      // Distance visibility: rock-solid within 64m (frustumCulled=false prevents SkinnedMesh glitching/flicker!),
      // and cleanly culled beyond fog distance (>64m) to stay strictly under mobile <80 calls / <150k tris budgets!
      const dHero = heroPos ? Math.hypot(heroPos.x - e.x, heroPos.z - e.z) : 999;
      const activeScene = (typeof window !== 'undefined' && window.__sceneMgr) ? window.__sceneMgr.active : null;
      if (activeScene && e.root.userData.homeScene !== activeScene) {
        e.root.visible = false;
        continue;
      }
      if (dHero > 52) {
        e.root.visible = false;
        continue;
      }
      // Camera-side culling with hysteresis: hide only when clearly behind the camera (dot < -0.05),
      // and show again only once clearly back in front (dot > 0.15), so enemies at the screen edge
      // do not flicker in and out.
      let inView = true;
      if (hasCam && dHero > 9.0) {
        const vx = e.x - _camPos.x;
        const vz = e.z - _camPos.z;
        const vd = Math.hypot(vx, vz) || 1;
        const dot = (vx * _camDir.x + vz * _camDir.z) / vd;
        if (e.root.visible) inView = dot >= -0.05;
        else inView = dot > 0.15;
      }
      e.root.visible = inView;

      // Apply knockback decay
      if (Math.abs(e.knockVX) > 0.05 || Math.abs(e.knockVZ) > 0.05) {
        e.x += e.knockVX * dt;
        e.z += e.knockVZ * dt;
        e.knockVX *= Math.max(0, 1 - dt * 9);
        e.knockVZ *= Math.max(0, 1 - dt * 9);
      }

      const dHome = Math.hypot(e.x - e.homeX, e.z - e.homeZ);
      const speed = e.kind === 'wolf' ? 4.3 : 3.2;
      const attackRange = e.kind === 'wolf' ? 2.15 : 1.95;

      // Reset visual posture tilt
      e.norm.rotation.x *= Math.max(0, 1 - dt * 10);

      if (e.state === 'patrol') {
        e.squireRing.visible = false;
        if (dHero < 11.5) {
          e.state = 'chase';
        } else {
          e.patrolAngle += dt * 0.55;
          const tx = e.homeX + Math.cos(e.patrolAngle) * 2.4;
          const tz = e.homeZ + Math.sin(e.patrolAngle) * 2.4;
          const dx = tx - e.x, dz = tz - e.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.25) {
            e.x += (dx / dist) * (speed * 0.45) * dt;
            e.z += (dz / dist) * (speed * 0.45) * dt;
            e.yaw = Math.atan2(dx, dz);
            setEnemyAnim(e, 'walk');
          } else {
            setEnemyAnim(e, 'idle');
          }
        }
      } else if (e.state === 'chase') {
        e.squireRing.visible = false;
        if (dHero > 17.5 || dHome > 18.0) {
          e.state = 'patrol';
        } else if (dHero <= attackRange) {
          e.state = 'windup';
          e.stateTimer = 0.58; // Clear visual telegraph window!
          setEnemyAnim(e, 'idle');
        } else {
          const dx = heroPos.x - e.x, dz = heroPos.z - e.z;
          const inv = 1 / Math.max(0.1, dHero);
          e.x += dx * inv * speed * dt;
          e.z += dz * inv * speed * dt;
          e.yaw = Math.atan2(dx, dz);
          setEnemyAnim(e, 'run');
        }
      } else if (e.state === 'windup') {
        const dx = heroPos.x - e.x, dz = heroPos.z - e.z;
        e.yaw = Math.atan2(dx, dz);
        e.stateTimer -= dt;
        // Clear natural telegraph: rear back before lunging!
        e.norm.rotation.x = -0.32 * Math.sin((1 - e.stateTimer / 0.58) * Math.PI);
        // Squire-only ground telegraph ring (STRICTLY OFF on Normal and Hero!)
        e.squireRing.visible = !!isSquire;
        if (isSquire) {
          const p = 1 + Math.sin(elapsed * 18) * 0.08;
          e.squireRing.scale.set(p, p, 1);
        }
        if (e.stateTimer <= 0) {
          e.squireRing.visible = false;
          // Lunge strike!
          e.norm.rotation.x = 0.36;
          if (dHero <= attackRange + 0.65 && onHeroHit) {
            onHeroHit(e.dmg, e.name);
          }
          e.state = 'recover';
          e.stateTimer = 0.85;
        }
      } else if (e.state === 'recover') {
        e.squireRing.visible = false;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = dHero < 12.5 ? 'chase' : 'patrol';
        }
      }

      // Emissive flash for hit feedback OR subtle natural windup telegraph
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      for (const m of e.mats) {
        if (!m.emissive) continue;
        if (e.hitFlash > 0) {
          m.emissive.setHex(0xffffff);
          m.emissiveIntensity = 0.75 * (e.hitFlash / 0.22);
        } else if (e.state === 'windup') {
          m.emissive.setHex(0xff5a22);
          // Gentle warm telegraph; the old 0.28-0.42 orange emissive washed wolves/goblins into a
          // see-through red "ghost" silhouette that read as a glitch.
          m.emissiveIntensity = 0.10 + Math.sin(elapsed * 14) * 0.04;
        } else {
          m.emissiveIntensity = 0;
        }
      }

      e.y = getHeight(e.x, e.z);
      e.root.position.set(e.x, e.y, e.z);
      let dYaw = e.yaw - e.root.rotation.y;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      e.root.rotation.y += dYaw * Math.min(1, dt * 10);
      e.collider.x = e.x;
      e.collider.z = e.z;
      if (e.mixer) e.mixer.update(dt);
    }
  }

  function getStatus() {
    return enemies.map((e) => ({
      id: e.id, name: e.name, kind: e.kind,
      x: +e.x.toFixed(3), z: +e.z.toFixed(3), y: +e.y.toFixed(3), vis: e.root.visible, ry: +e.root.rotation.y.toFixed(3),
      hp: e.hp, maxHp: e.maxHp, alive: e.alive, state: e.state,
      squireRingVisible: e.squireRing.visible
    }));
  }

  function getAliveEnemies() {
    const activeScene = (typeof window !== 'undefined' && window.__sceneMgr) ? window.__sceneMgr.active : null;
    return enemies.filter(e => e.alive && (!activeScene || e.root.userData.homeScene === activeScene));
  }

  function findNearestAlive(x, z, maxRange = 12) {
    const activeScene = (typeof window !== 'undefined' && window.__sceneMgr) ? window.__sceneMgr.active : null;
    let best = null, bestD = maxRange;
    for (const e of enemies) {
      if (!e.alive) continue;
      if (activeScene && e.root.userData.homeScene !== activeScene) continue;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  function damageEnemy(enemy, dmg, srcX = null, srcZ = null) {
    if (!enemy) return null;
    return damageEnemyById(enemy.id, dmg, (srcX !== null && srcZ !== null) ? { x: srcX, z: srcZ } : null);
  }

  function damageEnemyById(id, dmg, srcPos = null) {
    const e = enemies.find(en => en.id === id && en.alive);
    if (!e) return null;
    e.hp -= dmg;
    e.hitFlash = 0.22;
    if (srcPos) {
      const dx = e.x - srcPos.x, dz = e.z - srcPos.z;
      const invD = 1 / Math.max(0.15, Math.hypot(dx, dz));
      e.knockVX = dx * invD * 3.8;
      e.knockVZ = dz * invD * 3.8;
    }
    if (e.hp <= 0) {
      e.hp = 0;
      e.alive = false;
      e.respawnTimer = (e.group === 'bracken_ambush' || (e.group === 'ravine_ambush' || e.group === 'eagle_ambush')) ? 180.0 : 45.0;
      e.collider.enabled = false;
      e.root.visible = false;
      e.hpBar.sprite.visible = false;
      e.squireRing.visible = false;
      return { id: e.id, kind: e.kind, group: e.group, isKeykeeper: e.isKeykeeper, name: e.name, dmg, killed: true, xp: e.xp, gold: e.gold };
    }
    drawHpBar(e.hpBar, e.hp / e.maxHp);
    e.hpBar.sprite.visible = true;
    return { id: e.id, kind: e.kind, name: e.name, dmg, killed: false, hp: e.hp, maxHp: e.maxHp };
  }

  function countAliveInGroup(groupName) {
    return enemies.filter(e => e.alive && e.group === groupName).length;
  }

  return { checkPlayerSwordHit, findNearestAlive, getAliveEnemies, damageEnemy, damageEnemyById, countAliveInGroup, update, getStatus };
}
