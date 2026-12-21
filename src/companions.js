import * as THREE from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';
import * as SkeletonUtils from '../vendor/addons/SkeletonUtils.js';
import { LANDMARKS, SECRET_DIG_SPOTS } from './data.js?v=20261221b';

// Floating combat damage number sprite helper (e.g. "-6 🐾")
function spawnFloatingDamage(scene, pool, x, y, z, text) {
  const c = document.createElement('canvas');
  c.width = 160; c.height = 56;
  const ctx = c.getContext('2d');
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(20, 12, 6, 0.92)';
  ctx.strokeText(text, 80, 28);
  ctx.fillStyle = '#ffe066';
  ctx.fillText(text, 80, 28);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(x, y, z);
  sprite.scale.set(1.55, 0.54, 1);
  scene.add(sprite);
  pool.push({ sprite, tex, mat, life: 0.95, maxLife: 0.95 });
}

// Active Animal Companion (Maggie) + Buried Secret Dig Spots
export async function createCompanionSystem(scene, loadGLTF, normalizeModel, getHeight) {
  const gltf = await loadGLTF('./assets/models/maggie_meshy.glb?v=20261221b');
  const cloned = SkeletonUtils.clone(gltf.scene);
  const norm = normalizeModel(cloned, 0.74);
  norm.traverse((c) => {
    if (c.isMesh || c.isSkinnedMesh) c.frustumCulled = false;
  });
  const root = new THREE.Group();
  root.userData.isCompanionRoot = true;
  root.add(norm);
  scene.add(root);

  const mixer = (gltf.animations && gltf.animations.length) ? new THREE.AnimationMixer(cloned) : null;
  let walkAct = null;
  if (mixer) {
    const clip = gltf.animations.find(c => /walk|run/i.test(c.name)) || gltf.animations[0];
    if (clip) {
      walkAct = mixer.clipAction(clip);
      walkAct.play();
    }
  }

  const floaters = [];

  const maggie = {
    root,
    norm,
    x: LANDMARKS.maggieCage.x,
    z: LANDMARKS.maggieCage.z,
    yaw: 0.4,
    attackCooldown: 0,
    lungeTimer: 0,
    barkCooldown: 0,
    alertedSpotId: null,
    lastHitEnemyId: null,
    totalHitsDealt: 0,
    mode: 'trapped'
  };
  root.position.set(maggie.x, getHeight(maggie.x, maggie.z), maggie.z);

  // Build 3 subtle Buried Secret Dirt Mounds + Squire-only golden sparkle ring
  const moundMat = new THREE.MeshStandardMaterial({ color: 0x6b4e31, roughness: 0.96 });
  const dugMat = new THREE.MeshStandardMaterial({ color: 0x3f2d1c, roughness: 0.98 });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffdf78, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
  const moundGeo = new THREE.CylinderGeometry(0.42, 0.78, 0.24, 9);
  const ringGeo = new THREE.RingGeometry(0.62, 0.86, 16);
  ringGeo.rotateX(-Math.PI / 2);
  const pebbleGeo = new THREE.DodecahedronGeometry(0.12, 0);
  const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x8b867b, roughness: 0.92 });

  const secretSpots = SECRET_DIG_SPOTS.map(def => {
    const y = getHeight(def.x, def.z);
    const grp = new THREE.Group();
    grp.position.set(def.x, y, def.z);
    const mound = new THREE.Mesh(moundGeo, moundMat);
    mound.position.y = 0.08;
    mound.receiveShadow = true;
    grp.add(mound);
    const pebGeos = [];
    for (const [px, pz, sc] of [[0.48, 0.22, 1.0], [-0.42, 0.34, 0.85], [0.18, -0.46, 0.9]]) {
      const pg = pebbleGeo.index ? pebbleGeo.toNonIndexed() : pebbleGeo.clone();
      pg.scale(sc, sc, sc);
      pg.translate(px, 0.07, pz);
      pebGeos.push(pg);
    }
    grp.add(new THREE.Mesh(mergeGeometries(pebGeos, false), pebbleMat));
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.06;
    ring.visible = false;
    grp.add(ring);
    scene.add(grp);
    return { ...def, y, grp, mound, ring, dug: false };
  });

  function syncDugSecrets(dugMap) {
    for (const sp of secretSpots) {
      sp.dug = !!(dugMap && dugMap[sp.id]);
      sp.mound.material = sp.dug ? dugMat : moundMat;
      sp.mound.scale.y = sp.dug ? 0.35 : 1.0;
      if (sp.dug) sp.ring.visible = false;
    }
  }

  function teleportToHero(heroPos) {
    if (!heroPos) return;
    maggie.x = heroPos.x - Math.sin(heroPos.yaw || 0) * 2.6 + 1.2;
    maggie.z = heroPos.z - Math.cos(heroPos.yaw || 0) * 2.6;
    maggie.mode = 'follow';
    maggie.root.visible = true;
    maggie.root.position.set(maggie.x, getHeight(maggie.x, maggie.z), maggie.z);
  }

  function getAlertedSecretSpot(heroPos) {
    if (!maggie.alertedSpotId || !heroPos) return null;
    const sp = secretSpots.find(s => s.id === maggie.alertedSpotId && !s.dug);
    if (!sp) return null;
    if (Math.hypot(heroPos.x - sp.x, heroPos.z - sp.z) > 25.0) return null;
    return sp;
  }

  function applyBodyMotion(elapsed, running, lunging) {
    if (lunging) {
      maggie.norm.position.y = 0.16;
      maggie.norm.rotation.x = 0.28;
      maggie.norm.rotation.z = 0;
    } else if (running) {
      maggie.norm.position.y = Math.abs(Math.sin(elapsed * 14.5)) * 0.095;
      maggie.norm.rotation.x = Math.sin(elapsed * 14.5) * 0.07;
      maggie.norm.rotation.z = Math.sin(elapsed * 7.2) * 0.06;
    } else {
      maggie.norm.position.y = Math.sin(elapsed * 3.0) * 0.015;
      maggie.norm.rotation.x = 0;
      maggie.norm.rotation.z = Math.sin(elapsed * 4.5) * 0.025;
    }
  }

  function update(dt, elapsed, heroPos, state, enemies, breakables, onCompanionKill, onMaggieBark) {
    if (mixer) mixer.update(dt);
    maggie.attackCooldown = Math.max(0, maggie.attackCooldown - dt);
    maggie.lungeTimer = Math.max(0, maggie.lungeTimer - dt);
    maggie.barkCooldown = Math.max(0, maggie.barkCooldown - dt);
    maggie.alertedSpotId = null;

    // Update floating damage sprites ("-6 🐾")
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life -= dt;
      f.sprite.position.y += dt * 1.15;
      f.mat.opacity = Math.max(0, f.life / f.maxLife);
      if (f.life <= 0) {
        scene.remove(f.sprite);
        f.tex.dispose();
        f.mat.dispose();
        floaters.splice(i, 1);
      }
    }

    // Distance-cull secret mounds & hide rings by default
    for (const sp of secretSpots) {
      const d = heroPos ? Math.hypot(heroPos.x - sp.x, heroPos.z - sp.z) : 99;
      sp.grp.visible = d < 65;
      sp.ring.visible = false;
    }

    // 1. Trapped in Bracken Hollow padlocked crate (or trembling outside after unlocking before calming)
    const maggieUnlocked = !!(state.quest.maggieRescued || (state.unlockedCompanions && state.unlockedCompanions.maggie));
    if (!maggieUnlocked) {
      const unlocked = !!(state.quest && state.quest.maggieCrateUnlocked);
      maggie.mode = unlocked ? 'calming' : 'trapped';
      maggie.x = LANDMARKS.maggieCage.x + (unlocked ? 1.45 : 0);
      maggie.z = LANDMARKS.maggieCage.z + (unlocked ? 0.55 : 0);
      const dHero = heroPos ? Math.hypot(heroPos.x - maggie.x, heroPos.z - maggie.z) : 99;
      root.visible = dHero < 65;
      if (root.visible) {
        const y = getHeight(maggie.x, maggie.z);
        root.position.set(maggie.x, y, maggie.z);
        if (heroPos) maggie.yaw = Math.atan2(heroPos.x - maggie.x, heroPos.z - maggie.z);
        root.rotation.y = maggie.yaw;
        maggie.norm.position.y = Math.abs(Math.sin(elapsed * (unlocked ? 7.5 : 4.2))) * (unlocked ? 0.055 : 0.03);
        maggie.norm.rotation.z = Math.sin(elapsed * (unlocked ? 9.5 : 3.5)) * 0.04;
        maggie.norm.rotation.x = 0;
      }
      if (walkAct) walkAct.setEffectiveTimeScale(0.35);
      return;
    }

    // 2. Resting at Shanlee's Sanctuary paddock when not the active companion
    if (state.activeCompanion !== 'maggie') {
      maggie.mode = 'sanctuary';
      maggie.x = -41.0;
      maggie.z = 200.0;
      const dHero = heroPos ? Math.hypot(heroPos.x - maggie.x, heroPos.z - maggie.z) : 99;
      root.visible = dHero < 65;
      if (root.visible) {
        root.position.set(maggie.x, getHeight(maggie.x, maggie.z), maggie.z);
        root.rotation.y = 0.6 + Math.sin(elapsed * 0.7) * 0.25;
        applyBodyMotion(elapsed, false, false);
      }
      if (walkAct) walkAct.setEffectiveTimeScale(0.2);
      return;
    }

    // 3. Active Companion! Sprint into combat, deal real damage, and sniff buried secrets up to 25m!
    root.visible = true;
    if (!heroPos) return;

    // Snap if hero fast-traveled far away
    const distToHero = Math.hypot(heroPos.x - maggie.x, heroPos.z - maggie.z);
    if (distToHero > 28) teleportToHero(heroPos);

    // Priority A: Combat — sprint straight at ANY living enemy within 16.5m of hero!
    const target = enemies && enemies.findNearestAlive ? enemies.findNearestAlive(heroPos.x, heroPos.z, 16.5) : null;
    if (target) {
      maggie.mode = 'combat';
      const dx = target.x - maggie.x;
      const dz = target.z - maggie.z;
      const d = Math.hypot(dx, dz);
      maggie.yaw = Math.atan2(dx, dz);
      let running = false;
      if (d > 1.45) {
        running = true;
        const sp = 8.6; // Fast sprint so Maggie visibly charges right into the fight!
        maggie.x += (dx / d) * Math.min(d - 1.0, sp * dt);
        maggie.z += (dz / d) * Math.min(d - 1.0, sp * dt);
        if (walkAct) walkAct.setEffectiveTimeScale(1.6);
      } else {
        if (walkAct) walkAct.setEffectiveTimeScale(0.6);
        if (maggie.attackCooldown <= 0) {
          maggie.attackCooldown = 1.38;
          maggie.lungeTimer = 0.28;
          const biteDmg = 5 + Math.floor(Math.random() * 3); // 5-7 real damage!
          const hit = enemies.damageEnemyById(target.id, biteDmg, { x: maggie.x, z: maggie.z });
          maggie.lastHitEnemyId = target.id;
          maggie.totalHitsDealt++;
          spawnFloatingDamage(scene, floaters, target.x, target.y + 1.55, target.z, '-' + biteDmg + ' 🐾');
          if (breakables) breakables.spawnBurst(target.x, target.y + 0.65, target.z, 'hit', 8);
          if (onMaggieBark) onMaggieBark(null, true);
          if (hit && hit.killed && onCompanionKill) onCompanionKill(hit);
        }
      }
      const ty = getHeight(maggie.x, maggie.z);
      root.position.set(maggie.x, ty, maggie.z);
      root.rotation.y = maggie.yaw;
      applyBodyMotion(elapsed, running, maggie.lungeTimer > 0);
      return;
    }

    // Priority B: Buried Secret Detection — bark & sprint to any undug secret mound within 25m of hero!
    let nearSecret = null;
    let bestSD = 25.0;
    for (const sp of secretSpots) {
      if (sp.dug) continue;
      const d = Math.hypot(heroPos.x - sp.x, heroPos.z - sp.z);
      if (d < bestSD) { bestSD = d; nearSecret = sp; }
    }
    if (nearSecret) {
      maggie.mode = 'secret';
      maggie.alertedSpotId = nearSecret.id;
      nearSecret.ring.visible = (state.difficulty === 'squire');
      nearSecret.ring.rotation.z = elapsed * 1.4;
      const pulse = 1 + Math.sin(elapsed * 5.0) * 0.10;
      nearSecret.ring.scale.setScalar(pulse);

      const tx = nearSecret.x + Math.cos(elapsed * 3.0) * 1.05;
      const tz = nearSecret.z + Math.sin(elapsed * 3.0) * 1.05;
      const dx = tx - maggie.x, dz = tz - maggie.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.25) {
        const sp = Math.min(7.5, 3.0 + d * 1.6);
        maggie.x += (dx / d) * sp * dt;
        maggie.z += (dz / d) * sp * dt;
        maggie.yaw = Math.atan2(dx, dz);
        if (walkAct) walkAct.setEffectiveTimeScale(1.3);
      }
      if (maggie.barkCooldown <= 0) {
        maggie.barkCooldown = 4.0;
        if (onMaggieBark) onMaggieBark(nearSecret, false);
      }
      root.position.set(maggie.x, getHeight(maggie.x, maggie.z), maggie.z);
      root.rotation.y = maggie.yaw;
      applyBodyMotion(elapsed, true, false);
      return;
    }

    // Priority C: Lively Heel Follow (3.0m - 4.2m behind/beside hero)
    maggie.mode = 'follow';
    const hy = heroPos.yaw || 0;
    const goalX = heroPos.x - Math.sin(hy) * 3.2 + Math.cos(hy) * 1.2;
    const goalZ = heroPos.z - Math.cos(hy) * 3.2 - Math.sin(hy) * 1.2;
    const dx = goalX - maggie.x;
    const dz = goalZ - maggie.z;
    const d = Math.hypot(dx, dz);
    let running = false;
    if (d > 0.7) {
      running = true;
      const sp = d > 4.2 ? 7.2 : 4.6;
      maggie.x += (dx / d) * Math.min(d, sp * dt);
      maggie.z += (dz / d) * Math.min(d, sp * dt);
      maggie.yaw = Math.atan2(dx, dz);
      if (walkAct) walkAct.setEffectiveTimeScale(d > 4.2 ? 1.35 : 1.0);
    } else {
      if (walkAct) walkAct.setEffectiveTimeScale(0.15);
    }
    root.position.set(maggie.x, getHeight(maggie.x, maggie.z), maggie.z);
    root.rotation.y = maggie.yaw;
    applyBodyMotion(elapsed, running, false);
  }

  return {
    update,
    syncDugSecrets,
    teleportToHero,
    getAlertedSecretSpot,
    getStatus: () => ({
      x: +maggie.x.toFixed(2),
      z: +maggie.z.toFixed(2),
      mode: maggie.mode,
      alertedSpotId: maggie.alertedSpotId,
      lastHitEnemyId: maggie.lastHitEnemyId,
      totalHitsDealt: maggie.totalHitsDealt,
      visible: root.visible
    })
  };
}
