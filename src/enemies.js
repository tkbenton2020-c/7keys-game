// Hostile Overland Trail Enemies along Hogback Woods (Goblin Scavengers & Timberfang Wolves)
// Standing rule: NO red/glowing ground telegraph rings on Normal or Hero difficulty!
// Visual windup telegraphs (rearing posture + model flash) on all difficulties; ground ring ONLY on Squire mode.
import * as THREE from '../vendor/three.module.js';
import * as SkeletonUtils from '../vendor/addons/SkeletonUtils.js';
import { setupHumanoidAnimation } from './anim.js?v=20261220j';

const ENEMY_SPAWNS = [
  // Encounter 1: North Hogback Clearing
  { id: 'gob_1', kind: 'goblin', name: 'Goblin Scavenger', x: 16.5, z: 46.5, maxHp: 38, dmg: 1, xp: 20, gold: 5 },
  { id: 'gob_2', kind: 'goblin', name: 'Goblin Scavenger', x: 21.0, z: 50.0, maxHp: 38, dmg: 1, xp: 20, gold: 5 },

  // Encounter 2: Hogback Ridge Bend
  { id: 'wolf_1', kind: 'wolf', name: 'Timberfang Wolf', x: 27.5, z: 70.0, maxHp: 46, dmg: 1, xp: 25, gold: 6 },
  { id: 'wolf_2', kind: 'wolf', name: 'Timberfang Wolf', x: 31.0, z: 74.5, maxHp: 46, dmg: 1, xp: 25, gold: 6 },

  // Encounter 3: South Woods Ambush (approaching Aaron's Training Yard)
  { id: 'gob_3',  kind: 'goblin', name: 'Goblin Scavenger', x: 16.5, z: 92.5, maxHp: 42, dmg: 1, xp: 22, gold: 6 },
  { id: 'gob_4',  kind: 'goblin', name: 'Goblin Scavenger', x: 12.5, z: 95.5, maxHp: 42, dmg: 1, xp: 22, gold: 6 },
  { id: 'wolf_3', kind: 'wolf',   name: 'Timberfang Wolf',  x: 18.5, z: 97.0, maxHp: 50, dmg: 1, xp: 28, gold: 8 },

  // Encounter 4: Bracken Hollow Ambush (guarding Maggie's trap-cage!)
  { id: 'bracken_gob_1',  kind: 'goblin', group: 'bracken_ambush', name: 'Goblin Scavenger', x: -21.5, z: 158.0, maxHp: 38, dmg: 1, xp: 24, gold: 6 },
  { id: 'bracken_gob_2',  kind: 'goblin', group: 'bracken_ambush', name: 'Goblin Scavenger', x: -14.5, z: 159.5, maxHp: 38, dmg: 1, xp: 24, gold: 6 },
  { id: 'bracken_wolf_1', kind: 'wolf',   group: 'bracken_ambush', name: 'Timberfang Wolf',  x: -18.0, z: 155.5, maxHp: 46, dmg: 1, xp: 28, gold: 8 },

  // Encounter 5: Millstone Woods Road (Aaron's Yard -> Home Hollows Village)
  { id: 'mill_gob_1',  kind: 'goblin', name: 'Goblin Scavenger', x: 19.0, z: 148.0, maxHp: 42, dmg: 1, xp: 24, gold: 7 },
  { id: 'mill_wolf_1', kind: 'wolf',   name: 'Timberfang Wolf',  x: 25.0, z: 162.0, maxHp: 50, dmg: 1, xp: 30, gold: 8 },
  { id: 'mill_gob_2',  kind: 'goblin', name: 'Goblin Scavenger', x: 29.0, z: 174.0, maxHp: 44, dmg: 1, xp: 26, gold: 7 },

  // Encounter 6: Ridgeback Ravine Ambush (guarding Murphy's fallen timber barricade!)
  { id: 'ravine_gob_1',  kind: 'goblin', group: 'ravine_ambush', name: 'Goblin Scavenger', x: 63.5, z: 209.5, maxHp: 44, dmg: 1, xp: 26, gold: 8 },
  { id: 'ravine_gob_2',  kind: 'goblin', group: 'ravine_ambush', name: 'Goblin Scavenger', x: 64.0, z: 215.5, maxHp: 44, dmg: 1, xp: 26, gold: 8 },
  { id: 'ravine_wolf_1', kind: 'wolf',   group: 'ravine_ambush', name: 'Timberfang Wolf',  x: 66.5, z: 212.0, maxHp: 52, dmg: 1, xp: 32, gold: 10 }
,
  // Encounter 7: Eagle Ridge Peak Mountain Ambush (guarding the snared Hawk!)
  { id: 'eagle_gob_1',  kind: 'goblin', group: 'eagle_ambush', name: 'Mountain Goblin',  x: 101.0, z: 206.5, maxHp: 46, dmg: 1, xp: 28, gold: 8 },
  { id: 'eagle_gob_2',  kind: 'goblin', group: 'eagle_ambush', name: 'Mountain Goblin',  x: 103.5, z: 200.5, maxHp: 46, dmg: 1, xp: 28, gold: 8 },
  { id: 'eagle_wolf_1', kind: 'wolf',   group: 'eagle_ambush', name: 'Alpine Timberfang', x: 108.0, z: 208.5, maxHp: 54, dmg: 1, xp: 34, gold: 10 }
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
    loadGLTF('./assets/models/goblin_scavenger.glb?v=20261220j'),
    loadGLTF('./assets/models/timberfang_wolf.glb?v=20261220j')
  ]);

  const squireRingGeo = new THREE.RingGeometry(0.95, 1.30, 20);
  squireRingGeo.rotateX(-Math.PI / 2);

  const enemies = [];

  for (let i = 0; i < ENEMY_SPAWNS.length; i++) {
    const def = ENEMY_SPAWNS[i];
    const gltf = def.kind === 'wolf' ? wolfGltf : gobGltf;
    const height = def.kind === 'wolf' ? 1.05 : 1.32;

    const root = new THREE.Group();
    const y0 = getHeight(def.x, def.z);
    root.position.set(def.x, y0, def.z);
    scene.add(root);

    const cloned = SkeletonUtils.clone(gltf.scene);
    const norm = normalizeModel(cloned, height, true, true);
    root.add(norm);

    // Clone materials per enemy so windup / hit flash affects ONLY that individual enemy!
    const mats = [];
    norm.traverse((c) => {
      if (c.isMesh && c.material) {
        c.material = c.material.clone();
        mats.push(c.material);
      }
    });

    const animSetup = setupHumanoidAnimation(cloned, gltf.animations, false);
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

    for (const e of enemies) {
      if (!e.alive) continue;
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
        results.push({ id: e.id, kind: e.kind, name: e.name, dmg, killed: true, xp: e.xp, gold: e.gold });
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

  function update(dt, elapsed, heroPos, isSquire, onHeroHit) {
    for (const e of enemies) {
      if (!e.alive) {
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

      // Distance culling: hide enemies > 58m from hero (0 draw calls & 0 tris!)
      const dHero = heroPos ? Math.hypot(heroPos.x - e.x, heroPos.z - e.z) : 999;
      if (dHero > 58) {
        e.root.visible = false;
        continue;
      }
      e.root.visible = true;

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
          m.emissiveIntensity = 0.28 + Math.sin(elapsed * 22) * 0.14;
        } else {
          m.emissiveIntensity = 0;
        }
      }

      e.y = getHeight(e.x, e.z);
      e.root.position.set(e.x, e.y, e.z);
      e.root.rotation.y = e.yaw;
      e.collider.x = e.x;
      e.collider.z = e.z;
      if (e.mixer) e.mixer.update(dt);
    }
  }

  function getStatus() {
    return enemies.map((e) => ({
      id: e.id, name: e.name, kind: e.kind,
      x: +e.x.toFixed(1), z: +e.z.toFixed(1),
      hp: e.hp, maxHp: e.maxHp, alive: e.alive, state: e.state,
      squireRingVisible: e.squireRing.visible
    }));
  }

  function findNearestAlive(x, z, maxRange = 12) {
    let best = null, bestD = maxRange;
    for (const e of enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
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
      return { id: e.id, kind: e.kind, name: e.name, dmg, killed: true, xp: e.xp, gold: e.gold };
    }
    drawHpBar(e.hpBar, e.hp / e.maxHp);
    e.hpBar.sprite.visible = true;
    return { id: e.id, kind: e.kind, name: e.name, dmg, killed: false, hp: e.hp, maxHp: e.maxHp };
  }

  function countAliveInGroup(groupName) {
    return enemies.filter(e => e.alive && e.group === groupName).length;
  }

  return { checkPlayerSwordHit, findNearestAlive, damageEnemyById, countAliveInGroup, update, getStatus };
}
