import * as THREE from '../vendor/three.module.js';
import * as SkeletonUtils from '../vendor/addons/SkeletonUtils.js';
import { LANDMARKS, SECRET_DIG_SPOTS } from './data.js?v=20261220j';

// Active Animal Companion (Maggie) + Buried Secret Dig Spots
export async function createCompanionSystem(scene, loadGLTF, normalizeModel, getHeight) {
  const gltf = await loadGLTF('./assets/models/maggie_meshy.glb?v=20261220j');
  const cloned = SkeletonUtils.clone(gltf.scene);
  const norm = normalizeModel(cloned, 0.74);
  const root = new THREE.Group();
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
    mode: 'trapped'
  };
  root.position.set(maggie.x, getHeight(maggie.x, maggie.z), maggie.z);

  // Build 3 subtle Buried Secret Dirt Mounds + Maggie-revealed golden sparkle ring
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
    for (const [px, pz, sc] of [[0.48, 0.22, 1.0], [-0.42, 0.34, 0.85], [0.18, -0.46, 0.9]]) {
      const peb = new THREE.Mesh(pebbleGeo, pebbleMat);
      peb.position.set(px, 0.07, pz);
      peb.scale.setScalar(sc);
      grp.add(peb);
    }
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
    maggie.x = heroPos.x - Math.sin(heroPos.yaw || 0) * 2.8 + 1.4;
    maggie.z = heroPos.z - Math.cos(heroPos.yaw || 0) * 2.8;
    maggie.root.position.set(maggie.x, getHeight(maggie.x, maggie.z), maggie.z);
  }

  function getAlertedSecretSpot(heroPos) {
    if (!maggie.alertedSpotId || !heroPos) return null;
    const sp = secretSpots.find(s => s.id === maggie.alertedSpotId && !s.dug);
    if (!sp) return null;
    if (Math.hypot(heroPos.x - sp.x, heroPos.z - sp.z) > 15.5) return null;
    return sp;
  }

  function update(dt, elapsed, heroPos, state, enemies, breakables, onCompanionKill, onMaggieBark) {
    if (mixer) mixer.update(dt);
    maggie.attackCooldown = Math.max(0, maggie.attackCooldown - dt);
    maggie.lungeTimer = Math.max(0, maggie.lungeTimer - dt);
    maggie.barkCooldown = Math.max(0, maggie.barkCooldown - dt);
    maggie.alertedSpotId = null;

    // Distance-cull secret mounds & hide rings by default
    for (const sp of secretSpots) {
      const d = heroPos ? Math.hypot(heroPos.x - sp.x, heroPos.z - sp.z) : 99;
      sp.grp.visible = d < 58;
      sp.ring.visible = false;
    }

    // 1. Trapped in Bracken Hollow cage before rescue
    if (!state.quest.maggieRescued) {
      maggie.mode = 'trapped';
      maggie.x = LANDMARKS.maggieCage.x;
      maggie.z = LANDMARKS.maggieCage.z;
      const dHero = heroPos ? Math.hypot(heroPos.x - maggie.x, heroPos.z - maggie.z) : 99;
      root.visible = dHero < 58;
      if (root.visible) {
        const y = getHeight(maggie.x, maggie.z);
        root.position.set(maggie.x, y + Math.abs(Math.sin(elapsed * 5.2)) * 0.08, maggie.z);
        if (heroPos) maggie.yaw = Math.atan2(heroPos.x - maggie.x, heroPos.z - maggie.z);
        root.rotation.y = maggie.yaw;
    const bob = maggie.mode === "trapped" ? Math.sin(elapsed * 2.5) * 0.015 : Math.abs(Math.sin(elapsed * 12.5)) * 0.065;
    maggie.norm.position.y = bob;
    maggie.norm.rotation.z = maggie.mode === "trapped" ? 0 : Math.sin(elapsed * 6.2) * 0.055;
    maggie.norm.rotation.x = maggie.lungeTimer > 0 ? 0.24 : 0;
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
      root.visible = dHero < 58;
      if (root.visible) {
        root.position.set(maggie.x, getHeight(maggie.x, maggie.z), maggie.z);
        root.rotation.y = 0.6 + Math.sin(elapsed * 0.7) * 0.25;
      }
      if (walkAct) walkAct.setEffectiveTimeScale(0.2);
      return;
    }

    // 3. Active Companion! Follow, Fight, and Sniff Buried Secrets!
    root.visible = true;
    if (!heroPos) return;

    // Snap if hero fast-traveled far away
    const distToHero = Math.hypot(heroPos.x - maggie.x, heroPos.z - maggie.z);
    if (distToHero > 24) teleportToHero(heroPos);

    // Priority A: Combat — engage nearest living hostile enemy within 11.5m of hero!
    const target = enemies && enemies.findNearestAlive ? enemies.findNearestAlive(heroPos.x, heroPos.z, 11.5) : null;
    if (target) {
      maggie.mode = 'combat';
      const dx = target.x - maggie.x;
      const dz = target.z - maggie.z;
      const d = Math.hypot(dx, dz);
      maggie.yaw = Math.atan2(dx, dz);
      if (d > 1.55) {
        const sp = 5.6;
        maggie.x += (dx / d) * sp * dt;
        maggie.z += (dz / d) * sp * dt;
        if (walkAct) walkAct.setEffectiveTimeScale(1.35);
      } else {
        if (walkAct) walkAct.setEffectiveTimeScale(0.5);
        if (maggie.attackCooldown <= 0) {
          maggie.attackCooldown = 1.55;
          maggie.lungeTimer = 0.24;
          const hit = enemies.damageEnemyById(target.id, 10, { x: maggie.x, z: maggie.z });
          if (breakables) breakables.spawnBurst(target.x, target.y + 0.65, target.z, 'hit', 6);
          if (onMaggieBark) onMaggieBark(null, true);
          if (hit && hit.killed && onCompanionKill) onCompanionKill(hit);
        }
      }
      const ty = getHeight(maggie.x, maggie.z);
      root.position.set(maggie.x, ty + (maggie.lungeTimer > 0 ? 0.16 : 0), maggie.z);
      root.rotation.y = maggie.yaw;
      return;
    }

    // Priority B: Buried Secret Detection — alert & trot to any undug secret mound within 14.5m of hero!
    let nearSecret = null;
    let bestSD = 14.5;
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

      const tx = nearSecret.x + Math.cos(elapsed * 2.4) * 1.15;
      const tz = nearSecret.z + Math.sin(elapsed * 2.4) * 1.15;
      const dx = tx - maggie.x, dz = tz - maggie.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.25) {
        const sp = Math.min(5.2, 2.2 + d * 1.4);
        maggie.x += (dx / d) * sp * dt;
        maggie.z += (dz / d) * sp * dt;
        maggie.yaw = Math.atan2(dx, dz);
        if (walkAct) walkAct.setEffectiveTimeScale(1.1);
      }
      if (maggie.barkCooldown <= 0) {
        maggie.barkCooldown = 4.5;
        if (onMaggieBark) onMaggieBark(nearSecret, false);
      }
      root.position.set(maggie.x, getHeight(maggie.x, maggie.z) + Math.abs(Math.sin(elapsed * 7)) * 0.07, maggie.z);
      root.rotation.y = maggie.yaw;
      return;
    }

    // Priority C: Polite Heel Follow (3.4m - 4.6m behind/beside hero)
    maggie.mode = 'follow';
    const hy = heroPos.yaw || 0;
    const goalX = heroPos.x - Math.sin(hy) * 3.4 + Math.cos(hy) * 1.25;
    const goalZ = heroPos.z - Math.cos(hy) * 3.4 - Math.sin(hy) * 1.25;
    const dx = goalX - maggie.x;
    const dz = goalZ - maggie.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.75) {
      const sp = d > 4.5 ? 5.6 : 3.9;
      maggie.x += (dx / d) * Math.min(d, sp * dt);
      maggie.z += (dz / d) * Math.min(d, sp * dt);
      maggie.yaw = Math.atan2(dx, dz);
      if (walkAct) walkAct.setEffectiveTimeScale(d > 4.5 ? 1.25 : 0.95);
    } else {
      if (walkAct) walkAct.setEffectiveTimeScale(0.12);
    }
    root.position.set(maggie.x, getHeight(maggie.x, maggie.z), maggie.z);
    root.rotation.y = maggie.yaw;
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
      visible: root.visible
    })
  };
}
