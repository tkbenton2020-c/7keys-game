// Murphy — Blueish-White Appaloosa Spotted Horse (Real sculpted 3D GLB + CanvasTexture spotted coat + Animations)
import * as THREE from '../vendor/three.module.js';
import * as SkeletonUtils from '../vendor/addons/SkeletonUtils.js';
import { LANDMARKS } from './data.js?v=20261220i';

function makeAppaloosaCoatTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#eef4fb');
  grad.addColorStop(0.5, '#d9e7f5');
  grad.addColorStop(1, '#c3d6ea');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  let seed = 7731;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 65; i++) {
    const x = rnd() * 512, y = rnd() * 512;
    const r = 14 + rnd() * 28;
    const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, 'rgba(130, 160, 192, 0.24)');
    rg.addColorStop(1, 'rgba(130, 160, 192, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 130; i++) {
    const sx = rnd() * 512, sy = rnd() * 512;
    const rx = 5 + rnd() * 14, ry = rx * (0.68 + rnd() * 0.45);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(rnd() * Math.PI);
    ctx.fillStyle = 'rgba(95, 125, 158, 0.32)';
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.25, ry * 1.25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i % 3 === 0 ? 'rgba(54, 78, 106, 0.85)' : 'rgba(78, 106, 138, 0.78)';
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function buildSaddleMesh() {
  const parts = [];
  const add = (geom, hex, pos, rot) => {
    const g = geom.index ? geom.toNonIndexed() : geom.clone();
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    if (rot) q.setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
    m.compose(new THREE.Vector3(...(pos || [0, 0, 0])), q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    const cnt = g.attributes.position.count;
    const col = new THREE.Color(hex);
    const arr = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    g.computeVertexNormals();
    parts.push(g);
  };
  add(new THREE.CylinderGeometry(0.33, 0.35, 0.58, 12, 1, true, -Math.PI * 0.42, Math.PI * 0.84), 0x2c4a6b, [0, 1.04, 0.02], [Math.PI * 0.5, 0, 0]);
  add(new THREE.CylinderGeometry(0.345, 0.355, 0.46, 12, 1, true, -Math.PI * 0.36, Math.PI * 0.72), 0x6b3d1e, [0, 1.05, 0.02], [Math.PI * 0.5, 0, 0]);
  add(new THREE.TorusGeometry(0.17, 0.042, 6, 10, Math.PI), 0x542e15, [0, 1.34, 0.22], [0.22, 0, 0]);
  add(new THREE.TorusGeometry(0.19, 0.045, 6, 10, Math.PI), 0x542e15, [0, 1.35, -0.20], [-0.26, 0, 0]);
  add(new THREE.SphereGeometry(0.030, 6, 5), 0xdcb34e, [0.31, 1.21, 0.12]);
  add(new THREE.SphereGeometry(0.030, 6, 5), 0xdcb34e, [-0.31, 1.21, 0.12]);

  let total = 0;
  for (const g of parts) total += g.attributes.position.count;
  const pA = new Float32Array(total * 3), nA = new Float32Array(total * 3), cA = new Float32Array(total * 3);
  let off = 0;
  for (const g of parts) {
    pA.set(g.attributes.position.array, off);
    nA.set(g.attributes.normal.array, off);
    cA.set(g.attributes.color.array, off);
    off += g.attributes.position.array.length;
    g.dispose();
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(pA, 3));
  mg.setAttribute('normal', new THREE.BufferAttribute(nA, 3));
  mg.setAttribute('color', new THREE.BufferAttribute(cA, 3));
  const mesh = new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.12, side: THREE.DoubleSide }));
  mesh.castShadow = true;
  return mesh;
}

export function createMurphySystem(scene, getHeight, loadGLTF) {
  const root = new THREE.Group();
  const modelHolder = new THREE.Group();
  root.add(modelHolder);
  const saddleMesh = buildSaddleMesh();
  root.add(saddleMesh);

  let mixer = null;
  const actions = {};
  let activeAction = null;
  function playClip(name, timeScale = 1.0) {
    const next = actions[name] || actions.Idle;
    if (!next) return;
    next.timeScale = timeScale;
    if (activeAction === next) return;
    if (activeAction) activeAction.fadeOut(0.18);
    next.reset().fadeIn(0.18).play();
    activeAction = next;
  }

  const coatMat = new THREE.MeshStandardMaterial({ map: makeAppaloosaCoatTex(), roughness: 0.78, metalness: 0.04 });

  if (loadGLTF) {
    loadGLTF('./assets/models/murphy.glb?v=20261220i').then((gltf) => {
      const model = SkeletonUtils.clone(gltf.scene);
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const s = 2.08 / Math.max(0.01, size.y);
      model.scale.setScalar(s);
      model.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      box2.getCenter(center);
      model.position.set(-center.x, -box2.min.y, -center.z);
      model.traverse((obj) => {
        if (obj.isMesh || obj.isSkinnedMesh) {
          const g = obj.geometry;
          if (g && g.attributes && g.attributes.position) {
            g.computeBoundingBox();
            const bb = g.boundingBox, pos = g.attributes.position;
            const uvArr = new Float32Array(pos.count * 2);
            const sx = Math.max(1e-5, bb.max.x - bb.min.x), sy = Math.max(1e-5, bb.max.y - bb.min.y), sz = Math.max(1e-5, bb.max.z - bb.min.z);
            for (let i = 0; i < pos.count; i++) {
              const px = (pos.getX(i) - bb.min.x) / sx, py = (pos.getY(i) - bb.min.y) / sy, pz = (pos.getZ(i) - bb.min.z) / sz;
              uvArr[i * 2] = pz * 1.45 + px * 0.35; uvArr[i * 2 + 1] = py * 1.25;
            }
            g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
          }
          obj.material = coatMat;
          obj.castShadow = true;
          obj.receiveShadow = true;
          obj.frustumCulled = false;
        }
      });
      modelHolder.add(model);
      if (gltf.animations && gltf.animations.length) {
        mixer = new THREE.AnimationMixer(model);
        for (const clip of gltf.animations) actions[clip.name] = mixer.clipAction(clip);
        playClip('Idle', 1.0);
      }
    }).catch((err) => console.warn('Failed to load murphy.glb:', err));
  }

  root.visible = false;
  scene.add(root);
  const murphy = {
    x: LANDMARKS.murphyBarricade.x + 2.6,
    z: LANDMARKS.murphyBarricade.z,
    yaw: -Math.PI * 0.5,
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

  function update(dt, elapsed, heroPos, state, enemies, breakables, onCompanionKill, onHorseSound) {
    if (mixer) mixer.update(dt);
    const rescued = !!(state.quest && state.quest.murphyRescued);
    if (!rescued) {
      murphy.mode = 'trapped';
      murphy.x = LANDMARKS.murphyBarricade.x + 2.6;
      murphy.z = LANDMARKS.murphyBarricade.z;
      murphy.yaw = -Math.PI * 0.5 + Math.sin(elapsed * 1.6) * 0.16;
      root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);
      root.rotation.y = murphy.yaw;
      root.visible = Math.hypot(heroPos.x - murphy.x, heroPos.z - murphy.z) < 68;
      playClip('Idle', 1.0);
      return;
    }
    if (state.activeCompanion !== 'murphy') {
      murphy.mode = 'sanctuary';
      const sx = LANDMARKS.shanleeSanctuary.x + 5.6;
      const sz = LANDMARKS.shanleeSanctuary.z - 2.6;
      murphy.x = sx; murphy.z = sz;
      root.position.set(sx, getHeight(sx, sz), sz);
      root.rotation.y = -0.8 + Math.sin(elapsed * 0.5) * 0.1;
      root.visible = Math.hypot(heroPos.x - sx, heroPos.z - sz) < 55;
      playClip('Eating', 0.85);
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
      if (moveSpeed > 5.0) playClip('Gallop', 1.2);
      else if (moveSpeed > 0.6) playClip('Walk', 1.15);
      else playClip('Idle', 1.0);
      return;
    }
    murphy.mode = 'following';
    if (murphy.attackCooldown > 0) murphy.attackCooldown -= dt;
    if (murphy.kickTimer > 0) murphy.kickTimer -= dt;
    let targetEnemy = null, bestD = 12.0;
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
        murphy.x += (dx / dist) * 8.4 * dt;
        murphy.z += (dz / dist) * 8.4 * dt;
        playClip('Gallop', 1.15);
      } else if (murphy.attackCooldown <= 0) {
        murphy.attackCooldown = 1.35; murphy.kickTimer = 0.45;
        playClip('Gallop', 1.5);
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
        const spd = Math.min(8.8, dist * 3.1);
        murphy.x += (dx / dist) * spd * dt; murphy.z += (dz / dist) * spd * dt;
        murphy.yaw = Math.atan2(dx, dz);
        playClip(spd > 4.5 ? 'Gallop' : 'Walk', 1.1);
      } else playClip('Idle', 1.0);
    }
    root.position.set(murphy.x, getHeight(murphy.x, murphy.z), murphy.z);
    root.rotation.y = murphy.yaw;
  }

  return {
    update, teleportToHero,
    getPosition: () => ({ x: murphy.x, z: murphy.z }),
    getStatus: () => ({ x: +murphy.x.toFixed(2), z: +murphy.z.toFixed(2), mode: murphy.mode, visible: root.visible })
  };
}