// Murphy — Custom Meshy 3D Blueish-White Appaloosa Spotted Mare (Saddle-Ready Mount + Gallop Animation)
import * as THREE from '../vendor/three.module.js';
import * as SkeletonUtils from '../vendor/addons/SkeletonUtils.js';
import { LANDMARKS } from './data.js?v=20261221b';

export function createMurphySystem(scene, getHeight, loadGLTF) {
  const root = new THREE.Group();
  root.userData.isCompanionRoot = true;
  const bodyHolder = new THREE.Group();
  root.add(bodyHolder);

  if (loadGLTF) {
    loadGLTF('./assets/models/murphy_meshy.glb?v=20261221b').then((gltf) => {
      const model = SkeletonUtils.clone(gltf.scene);
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      // Realistic riding horse scale: ~1.86m tall at ears -> leather saddle seat sits at ~1.26m
      const s = 1.86 / Math.max(0.01, size.y);
      model.scale.setScalar(s);
      model.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      box2.getCenter(center);
      model.position.set(-center.x, -box2.min.y, -center.z);
      model.traverse((obj) => {
        if (obj.isMesh || obj.isSkinnedMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          obj.frustumCulled = false;
        }
      });
      bodyHolder.add(model);
    }).catch((err) => console.warn('Failed to load murphy_meshy.glb:', err));
  }

  root.visible = false;
  scene.add(root);

  const murphy = {
    x: LANDMARKS.murphyBarricade.x + 2.6,
    z: LANDMARKS.murphyBarricade.z,
    yaw: -Math.PI * 0.5,
    gaitPhase: 0,
    attackCooldown: 0,
    kickTimer: 0,
    mode: 'trapped'
  };
  root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);
  root.rotation.y = murphy.yaw;

  function teleportToHero(heroPos) {
    murphy.x = heroPos.x - 1.9;
    murphy.z = heroPos.z - 1.4;
    root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);
  }

  function applyGait(dt, speed, elapsed) {
    if (murphy.kickTimer > 0) {
      bodyHolder.position.y = Math.sin((murphy.kickTimer / 0.45) * Math.PI) * 0.22;
      bodyHolder.rotation.x = -Math.sin((murphy.kickTimer / 0.45) * Math.PI) * 0.24;
      bodyHolder.rotation.z = 0;
      return;
    }
    if (speed > 0.5) {
      murphy.gaitPhase += dt * (speed > 5.0 ? 12.5 : 8.2);
      bodyHolder.position.y = Math.abs(Math.sin(murphy.gaitPhase)) * (speed > 5.0 ? 0.10 : 0.055);
      bodyHolder.rotation.x = Math.cos(murphy.gaitPhase) * (speed > 5.0 ? 0.075 : 0.035);
      bodyHolder.rotation.z = Math.sin(murphy.gaitPhase * 0.5) * 0.025;
    } else {
      bodyHolder.position.y = Math.sin(elapsed * 2.1) * 0.014;
      bodyHolder.rotation.x = Math.sin(elapsed * 1.4) * 0.012;
      bodyHolder.rotation.z = 0;
    }
  }

  function update(dt, elapsed, heroPos, state, enemies, breakables, onCompanionKill, onHorseSound) {
    const rescued = !!(state.quest && state.quest.murphyRescued);
    if (!rescued) {
      const ropeCut = !!(state.quest && state.quest.murphyRopeCut);
      murphy.mode = ropeCut ? 'wary_trust' : 'trapped';
      murphy.x = LANDMARKS.murphyBarricade.x + (ropeCut ? 1.8 : 2.6);
      murphy.z = LANDMARKS.murphyBarricade.z;
      murphy.yaw = (ropeCut && heroPos)
        ? Math.atan2(heroPos.x - murphy.x, heroPos.z - murphy.z)
        : (-Math.PI * 0.5 + Math.sin(elapsed * 1.8) * 0.16);
      root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);
      root.rotation.y = murphy.yaw;
      root.visible = Math.hypot(heroPos.x - murphy.x, heroPos.z - murphy.z) < 75;
      applyGait(dt, 0, elapsed);
      return;
    }
    if (state.activeCompanion !== 'murphy') {
      murphy.mode = 'sanctuary';
      const sx = LANDMARKS.shanleeSanctuary.x + 5.6;
      const sz = LANDMARKS.shanleeSanctuary.z - 2.6;
      murphy.x = sx; murphy.z = sz;
      root.position.set(sx, getHeight(sx, sz), sz);
      root.rotation.y = -0.8 + Math.sin(elapsed * 0.5) * 0.08;
      root.visible = Math.hypot(heroPos.x - sx, heroPos.z - sz) < 55;
      applyGait(dt, 0, elapsed);
      return;
    }
    root.visible = true;
    if (state.mounted) {
      murphy.mode = 'mounted';
      const dx = heroPos.x - murphy.x, dz = heroPos.z - murphy.z;
      const moveSpeed = Math.hypot(dx, dz) / Math.max(dt, 0.016);
      murphy.x = heroPos.x; murphy.z = heroPos.z; murphy.yaw = state.hero.yaw;
      root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);
      root.rotation.y = murphy.yaw;
      applyGait(dt, moveSpeed, elapsed);
      return;
    }
    murphy.mode = 'following';
    if (murphy.attackCooldown > 0) murphy.attackCooldown -= dt;
    if (murphy.kickTimer > 0) murphy.kickTimer -= dt;
    let targetEnemy = null, bestD = 12.0, moveSpd = 0;
    if (enemies && enemies.getAliveEnemies) {
      for (const e of enemies.getAliveEnemies()) {
        if (Math.hypot(e.x - heroPos.x, e.z - heroPos.z) < 14.0) {
          const dM = Math.hypot(e.x - murphy.x, e.z - murphy.z);
          if (dM < bestD) { bestD = dM; targetEnemy = e; }
        }
      }
    }
    if (targetEnemy) {
      murphy.mode = 'combat';
      const dx = targetEnemy.x - murphy.x, dz = targetEnemy.z - murphy.z;
      const dist = Math.hypot(dx, dz);
      murphy.yaw = Math.atan2(dx, dz);
      if (dist > 2.0) {
        moveSpd = 8.4;
        murphy.x += (dx / dist) * moveSpd * dt;
        murphy.z += (dz / dist) * moveSpd * dt;
      } else if (murphy.attackCooldown <= 0) {
        murphy.attackCooldown = 1.35; murphy.kickTimer = 0.45;
        if (onHorseSound) onHorseSound();
        const res = enemies.damageEnemy ? enemies.damageEnemy(targetEnemy, 15, murphy.x, murphy.z) : null;
        if (res && res.killed && onCompanionKill) onCompanionKill(targetEnemy, res);
      }
    } else {
      const fx = heroPos.x - Math.sin(state.hero.yaw) * 2.8 - Math.cos(state.hero.yaw) * 1.4;
      const fz = heroPos.z - Math.cos(state.hero.yaw) * 2.8 + Math.sin(state.hero.yaw) * 1.4;
      const dx = fx - murphy.x, dz = fz - murphy.z, dist = Math.hypot(dx, dz);
      if (dist > 22) teleportToHero(heroPos);
      else if (dist > 1.4) {
        moveSpd = Math.min(8.8, dist * 3.1);
        murphy.x += (dx / dist) * moveSpd * dt; murphy.z += (dz / dist) * moveSpd * dt;
        murphy.yaw = Math.atan2(dx, dz);
      }
    }
    applyGait(dt, moveSpd, elapsed);
    root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);
    root.rotation.y = murphy.yaw;
  }

  return {
    update, teleportToHero,
    getPosition: () => ({ x: murphy.x, z: murphy.z }),
    getStatus: () => ({ x: +murphy.x.toFixed(2), z: +murphy.z.toFixed(2), mode: murphy.mode, visible: root.visible })
  };
}