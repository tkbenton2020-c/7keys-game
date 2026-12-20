import * as THREE from '../vendor/three.module.js';
import { LANDMARKS } from './data.js?v=20261220h';

// Paint a crisp blueish-white Appaloosa / dapple-spotted horse coat CanvasTexture
function makeSpottedCoatTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  // Silvery blueish-white base coat
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#e3eef8');
  grad.addColorStop(0.55, '#d2e2f2');
  grad.addColorStop(1, '#bccfe4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Slate-blue Appaloosa dapple spots across barrel & flanks
  let seed = 4209;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 42; i++) {
    const sx = rnd() * 256;
    const sy = rnd() * 256;
    const rx = 7 + rnd() * 14;
    const ry = rx * (0.72 + rnd() * 0.4);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(92, 122, 156, 0.72)' : 'rgba(118, 148, 180, 0.58)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createMurphySystem(scene, getHeight) {
  const coatMat = new THREE.MeshStandardMaterial({ map: makeSpottedCoatTex(), roughness: 0.74, metalness: 0.06 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0x7f9ab8, roughness: 0.85 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x6b3f20, roughness: 0.78 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x2c323b, roughness: 0.70 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdcb34e, roughness: 0.38, metalness: 0.55 });

  const root = new THREE.Group();
  const bodyGrp = new THREE.Group();
  root.add(bodyGrp);

  // Barrel torso & muscular chest/rump
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 1.56), coatMat);
  torso.position.set(0, 1.18, 0); torso.castShadow = true; bodyGrp.add(torso);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.40, 9, 7), coatMat);
  chest.position.set(0, 1.18, 0.64); chest.scale.set(0.92, 0.92, 1.0); chest.castShadow = true; bodyGrp.add(chest);
  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.40, 9, 7), coatMat);
  rump.position.set(0, 1.20, -0.64); rump.scale.set(0.94, 0.94, 1.02); rump.castShadow = true; bodyGrp.add(rump);

  // Arched neck & sculpted head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 1.38, 0.68);
  bodyGrp.add(neckPivot);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.72, 0.36), coatMat);
  neck.position.set(0, 0.28, 0.16); neck.rotation.x = 0.48; neck.castShadow = true; neckPivot.add(neck);
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.70, 0.18), maneMat);
  mane.position.set(0, 0.34, 0.02); mane.rotation.x = 0.48; neckPivot.add(mane);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 0.56), coatMat);
  head.position.set(0, 0.58, 0.44); head.rotation.x = 0.28; head.castShadow = true; neckPivot.add(head);
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.26), maneMat);
  muzzle.position.set(0, 0.48, 0.72); muzzle.rotation.x = 0.28; neckPivot.add(muzzle);
  for (const ex of [-0.09, 0.09]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 4), coatMat);
    ear.position.set(ex, 0.78, 0.28); ear.rotation.x = 0.15; neckPivot.add(ear);
  }
  const bridle = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.38), saddleMat);
  bridle.position.set(0, 0.54, 0.56); bridle.rotation.x = 0.28; neckPivot.add(bridle);

  // Leather saddle + brass stirrup accents
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.62), saddleMat);
  saddle.position.set(0, 1.54, -0.02); saddle.castShadow = true; bodyGrp.add(saddle);
  const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.14), saddleMat);
  pommel.position.set(0, 1.64, 0.24); bodyGrp.add(pommel);
  const cantle = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.15, 0.12), saddleMat);
  cantle.position.set(0, 1.64, -0.28); bodyGrp.add(cantle);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.10), goldMat);
  buckle.position.set(0, 1.50, 0.04); bodyGrp.add(buckle);

  // Flowing silver-blue tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.32, -0.96);
  bodyGrp.add(tailPivot);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.16), maneMat);
  tail.position.set(0, -0.34, -0.10); tail.rotation.x = -0.24; tailPivot.add(tail);

  // 4 Articulated Legs (FL, FR, BL, BR)
  const legs = [];
  const legSpecs = [
    { x: -0.24, z:  0.56, phase: 0 },
    { x:  0.24, z:  0.56, phase: Math.PI },
    { x: -0.24, z: -0.58, phase: Math.PI * 0.85 },
    { x:  0.24, z: -0.58, phase: Math.PI * 1.85 }
  ];
  for (const ls of legSpecs) {
    const piv = new THREE.Group();
    piv.position.set(ls.x, 0.94, ls.z);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.18), coatMat);
    upper.position.y = -0.24; upper.castShadow = true; piv.add(upper);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.44, 0.14), coatMat);
    lower.position.y = -0.68; lower.castShadow = true; piv.add(lower);
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.17), hoofMat);
    hoof.position.y = -0.90; piv.add(hoof);
    bodyGrp.add(piv);
    legs.push({ piv, phase: ls.phase });
  }

  scene.add(root);

  const murphy = {
    x: LANDMARKS.murphyBarricade.x + 2.4,
    z: LANDMARKS.murphyBarricade.z,
    yaw: -Math.PI * 0.5,
    gaitPhase: 0,
    attackCooldown: 0,
    kickTimer: 0,
    mode: 'trapped'
  };
  root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);

  function animateGait(dt, speed, elapsed) {
    if (speed > 0.25) {
      murphy.gaitPhase += dt * (4.8 + speed * 0.72);
      const amp = Math.min(0.68, 0.28 + speed * 0.036);
      for (const l of legs) l.piv.rotation.x = Math.sin(murphy.gaitPhase + l.phase) * amp;
      bodyGrp.position.y = Math.abs(Math.sin(murphy.gaitPhase * 2)) * 0.09;
      neckPivot.rotation.x = Math.sin(murphy.gaitPhase * 2) * 0.08;
      tailPivot.rotation.x = 0.25 + Math.sin(murphy.gaitPhase * 2) * 0.18;
    } else {
      for (const l of legs) l.piv.rotation.x *= Math.max(0, 1 - dt * 10);
      bodyGrp.position.y *= Math.max(0, 1 - dt * 10);
      neckPivot.rotation.x = Math.sin(elapsed * 1.4) * 0.04;
      tailPivot.rotation.z = Math.sin(elapsed * 2.1) * 0.14;
    }
  }

  function teleportToHero(heroPos) {
    if (!heroPos) return;
    murphy.x = heroPos.x - Math.sin(heroPos.yaw || 0) * 3.4 - 1.2;
    murphy.z = heroPos.z - Math.cos(heroPos.yaw || 0) * 3.4;
    murphy.yaw = heroPos.yaw || 0;
    root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);
    root.rotation.y = murphy.yaw;
  }

  function update(dt, elapsed, heroPos, state, enemies, breakables, onCompanionKill, onHorseSound) {
    murphy.attackCooldown = Math.max(0, murphy.attackCooldown - dt);
    murphy.kickTimer = Math.max(0, murphy.kickTimer - dt);

    // 1. Trapped behind Ridgeback Ravine barricade before rescue
    if (!state.quest.murphyRescued) {
      murphy.mode = 'trapped';
      murphy.x = LANDMARKS.murphyBarricade.x + 2.4;
      murphy.z = LANDMARKS.murphyBarricade.z;
      const dHero = heroPos ? Math.hypot(heroPos.x - murphy.x, heroPos.z - murphy.z) : 99;
      root.visible = dHero < 64;
      if (root.visible) {
        root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);
        root.rotation.y = -Math.PI * 0.5 + Math.sin(elapsed * 1.6) * 0.14;
        animateGait(dt, 0, elapsed);
      }
      return;
    }

    // 2. Resting at Shanlee's Sanctuary paddock when not active
    if (state.activeCompanion !== 'murphy') {
      murphy.mode = 'sanctuary';
      murphy.x = -44.2;
      murphy.z = 197.5;
      const dHero = heroPos ? Math.hypot(heroPos.x - murphy.x, heroPos.z - murphy.z) : 99;
      root.visible = dHero < 64;
      if (root.visible) {
        root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);
        root.rotation.y = 0.8 + Math.sin(elapsed * 0.6) * 0.12;
        animateGait(dt, 0, elapsed);
      }
      return;
    }

    // 3. Mounted by Hero!
    root.visible = true;
    if (state.mounted && heroPos) {
      murphy.mode = 'mounted';
      murphy.x = heroPos.x;
      murphy.z = heroPos.z;
      murphy.yaw = heroPos.yaw;
      root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);
      root.rotation.y = murphy.yaw;
      animateGait(dt, heroPos.moving ? 12.0 : 0, elapsed);
      return;
    }

    // 4. Active Companion (Dismounted): Follow + Combat Charge/Kick!
    if (!heroPos) return;
    if (Math.hypot(heroPos.x - murphy.x, heroPos.z - murphy.z) > 28) teleportToHero(heroPos);

    const target = enemies && enemies.findNearestAlive ? enemies.findNearestAlive(heroPos.x, heroPos.z, 12.0) : null;
    if (target) {
      murphy.mode = 'combat';
      const dx = target.x - murphy.x, dz = target.z - murphy.z;
      const d = Math.hypot(dx, dz);
      murphy.yaw = Math.atan2(dx, dz);
      if (d > 2.0) {
        const sp = 6.8;
        murphy.x += (dx / d) * sp * dt;
        murphy.z += (dz / d) * sp * dt;
        animateGait(dt, sp, elapsed);
      } else {
        animateGait(dt, 0, elapsed);
        if (murphy.attackCooldown <= 0) {
          murphy.attackCooldown = 1.75;
          murphy.kickTimer = 0.28;
          const hit = enemies.damageEnemyById(target.id, 14, { x: murphy.x, z: murphy.z });
          if (breakables) breakables.spawnBurst(target.x, target.y + 0.85, target.z, 'hit', 8);
          if (onHorseSound) onHorseSound();
          if (hit && hit.killed && onCompanionKill) onCompanionKill(hit);
        }
      }
      root.position.set(murphy.x, getHeight(murphy.x, murphy.z) + (murphy.kickTimer > 0 ? 0.18 : 0), murphy.z);
      root.rotation.y = murphy.yaw;
      return;
    }

    // Polite follow behind hero
    murphy.mode = 'follow';
    const hy = heroPos.yaw || 0;
    const gx = heroPos.x - Math.sin(hy) * 4.2 - Math.cos(hy) * 1.4;
    const gz = heroPos.z - Math.cos(hy) * 4.2 + Math.sin(hy) * 1.4;
    const dx = gx - murphy.x, dz = gz - murphy.z;
    const d = Math.hypot(dx, dz);
    if (d > 1.0) {
      const sp = d > 6 ? 7.2 : 4.8;
      murphy.x += (dx / d) * Math.min(d, sp * dt);
      murphy.z += (dz / d) * Math.min(d, sp * dt);
      murphy.yaw = Math.atan2(dx, dz);
      animateGait(dt, sp, elapsed);
    } else {
      animateGait(dt, 0, elapsed);
    }
    root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);
    root.rotation.y = murphy.yaw;
  }

  return {
    update,
    teleportToHero,
    getPosition: () => ({ x: murphy.x, z: murphy.z }),
    getStatus: () => ({ x: +murphy.x.toFixed(2), z: +murphy.z.toFixed(2), mode: murphy.mode, visible: root.visible })
  };
}
