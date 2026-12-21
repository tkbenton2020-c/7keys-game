// Destructible Breakable Props (Wooden Crates, Barrels, Terracotta Clay Pots)
// Placed inside Pour Farm yard, outside fences, Pour Farm Cove beach, Hogback Woods trail, and Aaron's Training Yard!
// 3 vertex-colored InstancedMeshes + 1 pooled splinter/shard/spark InstancedMesh = 4 draw calls total!
import * as THREE from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';
import { sceneOf } from './scenes.js?v=20261221a';

function makeColoredGeo(parts) {
  const list = [];
  const cTmp = new THREE.Color();
  for (const p of parts) {
    let g;
    if (p.type === 'box') g = new THREE.BoxGeometry(p.w, p.h, p.d);
    else g = new THREE.CylinderGeometry(p.rt, p.rb, p.h, p.segs || 9);
    const nonIdx = g.index ? g.toNonIndexed() : g.clone();
    g.dispose();
    if (nonIdx.attributes.uv) nonIdx.deleteAttribute('uv');
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx || 0, p.ry || 0, p.rz || 0));
    m.compose(new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0), q, new THREE.Vector3(1, 1, 1));
    nonIdx.applyMatrix4(m);
    cTmp.setHex(p.hex);
    const count = nonIdx.attributes.position.count;
    const cols = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      cols[i * 3] = cTmp.r;
      cols[i * 3 + 1] = cTmp.g;
      cols[i * 3 + 2] = cTmp.b;
    }
    nonIdx.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    list.push(nonIdx);
  }
  const merged = mergeGeometries(list, false);
  for (const g of list) g.dispose();
  return merged;
}

const BREAKABLE_DEFS = [
  // ---- INSIDE POUR FARM YARD (7) ----
  { type: 'crate',  x: -3.2,  z: -4.8,  ry: 0.28, area: 'yard' },
  { type: 'pot',    x: -13.4, z: -4.4,  ry: 0.90, area: 'yard' },
  { type: 'crate',  x: 7.4,   z: 2.2,   ry: -0.35, area: 'yard' },
  { type: 'pot',    x: 3.1,   z: 5.4,   ry: 1.20, area: 'yard' },
  { type: 'barrel', x: 15.6,  z: -1.1,  ry: 0.40, area: 'yard' },
  { type: 'crate',  x: 14.3,  z: -4.4,  ry: 0.65, area: 'yard' },
  { type: 'pot',    x: 9.0,   z: -5.6,  ry: 0.15, area: 'yard' },

  // ---- OUTSIDE POUR FARM FENCES (11) ----
  { type: 'crate',  x: -10.4, z: 28.6,  ry: 0.22, area: 'outside_south' },
  { type: 'barrel', x: -9.1,  z: 29.2,  ry: 1.10, area: 'outside_south' },
  { type: 'pot',    x: -4.4,  z: 28.5,  ry: 0.50, area: 'outside_south' },
  { type: 'crate',  x: -2.8,  z: 29.1,  ry: -0.42, area: 'outside_south' },
  { type: 'barrel', x: 16.8,  z: 4.4,   ry: 0.30, area: 'outside_east' },
  { type: 'crate',  x: 18.1,  z: 5.2,   ry: -0.20, area: 'outside_east' },
  { type: 'pot',    x: 21.4,  z: 1.9,   ry: 0.80, area: 'outside_east' },
  { type: 'barrel', x: 22.6,  z: 10.2,  ry: 1.40, area: 'outside_east' },
  { type: 'barrel', x: -19.4, z: 12.1,  ry: 0.55, area: 'outside_west' },
  { type: 'pot',    x: -20.8, z: 12.7,  ry: 2.10, area: 'outside_west' },
  { type: 'crate',  x: -21.6, z: -5.2,  ry: 0.35, area: 'outside_west' },

  // ---- POUR FARM COVE / OCEAN SHORE (4 washed-up props) ----
  { type: 'crate',  x: -55.5, z: 18.2,  ry: 0.45, area: 'cove' },
  { type: 'barrel', x: -57.2, z: 19.4,  ry: 1.15, area: 'cove' },
  { type: 'barrel', x: -54.8, z: 31.5,  ry: 0.20, area: 'cove' },
  { type: 'pot',    x: -52.5, z: 29.8,  ry: 0.85, area: 'cove' },

  // ---- HOGBACK WOODS OVERLAND TRAIL (6 roadside props) ----
  { type: 'crate',  x: 14.5,  z: 41.0,  ry: 0.30, area: 'hogback' },
  { type: 'pot',    x: 22.4,  z: 54.5,  ry: 1.05, area: 'hogback' },
  { type: 'barrel', x: 31.5,  z: 66.2,  ry: -0.25, area: 'hogback' },
  { type: 'crate',  x: 24.8,  z: 81.5,  ry: 0.62, area: 'hogback' },
  { type: 'pot',    x: 12.2,  z: 98.4,  ry: 0.40, area: 'hogback' },
  { type: 'barrel', x: 11.4,  z: 105.5, ry: 1.30, area: 'hogback' }
];

const REWARDS = [
  { label: '+2 Gold',      gold: 2 },
  { label: '+3 Gold',      gold: 3 },
  { label: '+1 Wild Herb', gold: 0 },
  { label: '+1 Farm Apple', gold: 0 },
  null,
  null
];

export function createBreakablesSystem(scene, collision, getHeight = () => 0) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.06 });

  const crateGeo = makeColoredGeo([
    { type: 'box', hex: 0x9f6f3c, w: 0.78, h: 0.78, d: 0.78, y: 0.39 },
    { type: 'box', hex: 0x6b4522, w: 0.84, h: 0.11, d: 0.84, y: 0.72 },
    { type: 'box', hex: 0x6b4522, w: 0.84, h: 0.11, d: 0.84, y: 0.06 },
    { type: 'box', hex: 0x7d532a, w: 0.83, h: 0.09, d: 0.12, y: 0.39, z: 0.36, rz: 0.72 },
    { type: 'box', hex: 0x7d532a, w: 0.83, h: 0.09, d: 0.12, y: 0.39, z: -0.36, rz: -0.72 }
  ]);

  const barrelGeo = makeColoredGeo([
    { type: 'cyl', hex: 0x82512c, rt: 0.33, rb: 0.36, h: 0.90, segs: 10, y: 0.45 },
    { type: 'cyl', hex: 0x2f2e2c, rt: 0.36, rb: 0.36, h: 0.07, segs: 10, y: 0.22 },
    { type: 'cyl', hex: 0x2f2e2c, rt: 0.36, rb: 0.36, h: 0.07, segs: 10, y: 0.68 },
    { type: 'cyl', hex: 0x633b1d, rt: 0.30, rb: 0.30, h: 0.04, segs: 10, y: 0.91 }
  ]);

  const potGeo = makeColoredGeo([
    { type: 'cyl', hex: 0xc2623c, rt: 0.30, rb: 0.18, h: 0.36, segs: 10, y: 0.18 },
    { type: 'cyl', hex: 0xb65532, rt: 0.17, rb: 0.30, h: 0.30, segs: 10, y: 0.51 },
    { type: 'cyl', hex: 0xd4744c, rt: 0.22, rb: 0.18, h: 0.10, segs: 10, y: 0.71 },
    { type: 'cyl', hex: 0x422014, rt: 0.15, rb: 0.15, h: 0.04, segs: 8,  y: 0.75 }
  ]);

  const byType = { crate: [], barrel: [], pot: [] };
  const items = [];

  for (let i = 0; i < BREAKABLE_DEFS.length; i++) {
    const def = BREAKABLE_DEFS[i];
    const y = getHeight(def.x, def.z);
    const radius = def.type === 'pot' ? 0.38 : 0.50;
    const collider = collision.addCircle(def.x, def.z, radius, 'breakable_' + def.type);
    const entry = {
      id: 'brk_' + i,
      type: def.type,
      x: def.x,
      y,
      z: def.z,
      ry: def.ry,
      area: def.area,
      broken: false,
      scene: sceneOf(def.x, def.z),
      collider,
      instIndex: byType[def.type].length
    };
    byType[def.type].push(entry);
    items.push(entry);
  }

  const dummy = new THREE.Object3D();
  const makeInst = (geo, list) => {
    const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    inst.castShadow = true;
    inst.receiveShadow = true;
    for (let i = 0; i < list.length; i++) {
      dummy.position.set(list[i].x, list[i].y, list[i].z);
      dummy.rotation.set(0, list[i].ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    // v=20261221a: keep this InstancedMesh whole. The scene manager must NOT split it into
    // per-scene clones, otherwise breaking a prop hides it on the detached original only.
    inst.userData.dynamicBreakable = true;
    inst.frustumCulled = false;
    scene.add(inst);
    return inst;
  };

  const instMap = {
    crate:  makeInst(crateGeo, byType.crate),
    barrel: makeInst(barrelGeo, byType.barrel),
    pot:    makeInst(potGeo, byType.pot)
  };

  const POOL = 56;
  const shardGeo = new THREE.BoxGeometry(0.18, 0.08, 0.10);
  const shardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.05 });
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, POOL);
  shardInst.frustumCulled = false;
  shardInst.userData.dynamicBreakable = true;
  shardInst.castShadow = false;
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  const cTmp = new THREE.Color();
  const particles = [];
  for (let i = 0; i < POOL; i++) {
    shardInst.setMatrixAt(i, zeroMat);
    shardInst.setColorAt(i, cTmp.setHex(0x9c6b3c));
    particles.push({ active: false, x: 0, y: 0, z: 0, floorY: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, sx: 1, sy: 1, sz: 1, life: 0, maxLife: 0.65 });
  }
  shardInst.instanceMatrix.needsUpdate = true;
  if (shardInst.instanceColor) shardInst.instanceColor.needsUpdate = true;
  scene.add(shardInst);

  let poolCursor = 0;
  let dirtyShards = false;

  function spawnBurst(x, y, z, kind = 'wood', count = 12) {
    const palette = kind === 'pot'
      ? [0xc8643c, 0xa84b2a, 0xd97d54, 0x873a20]
      : kind === 'spark'
        ? [0xffe894, 0xffb84a, 0xd9c298, 0xfff5cc]
        : kind === 'straw'
          ? [0xe4be5a, 0xd4a442, 0xc28f34, 0xf2d478]
          : kind === 'hit'
            ? [0xff8c42, 0xffe484, 0xff5a36, 0xffffff]
            : [0xa6743f, 0x7a4e26, 0xc29258, 0x4e3218];

    const floorY = getHeight(x, z);
    for (let k = 0; k < count; k++) {
      const idx = poolCursor;
      poolCursor = (poolCursor + 1) % POOL;
      const p = particles[idx];
      const ang = (k / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const spd = (kind === 'spark' || kind === 'hit') ? (2.2 + Math.random() * 2.8) : (2.4 + Math.random() * 3.4);
      p.active = true;
      p.x = x + Math.cos(ang) * 0.16;
      p.y = y + Math.random() * 0.35;
      p.z = z + Math.sin(ang) * 0.16;
      p.floorY = floorY;
      p.vx = Math.cos(ang) * spd;
      p.vy = (kind === 'spark' || kind === 'hit' ? 2.4 : 3.2) + Math.random() * 2.6;
      p.vz = Math.sin(ang) * spd;
      p.rx = Math.random() * Math.PI;
      p.ry = Math.random() * Math.PI;
      p.rz = Math.random() * Math.PI;
      p.vrx = (Math.random() - 0.5) * 14;
      p.vry = (Math.random() - 0.5) * 14;
      if (kind === 'wood' || kind === 'straw') {
        p.sx = 1.1 + Math.random() * 0.8;
        p.sy = 0.55 + Math.random() * 0.35;
        p.sz = 0.55 + Math.random() * 0.35;
      } else if (kind === 'pot') {
        p.sx = 0.85 + Math.random() * 0.6;
        p.sy = 0.45 + Math.random() * 0.25;
        p.sz = 0.85 + Math.random() * 0.6;
      } else {
        p.sx = 0.65 + Math.random() * 0.45;
        p.sy = 0.65 + Math.random() * 0.45;
        p.sz = 0.65 + Math.random() * 0.45;
      }
      p.maxLife = (kind === 'spark' || kind === 'hit') ? 0.48 : 0.78;
      p.life = p.maxLife;
      cTmp.setHex(palette[k % palette.length]);
      shardInst.setColorAt(idx, cTmp);
    }
    if (shardInst.instanceColor) shardInst.instanceColor.needsUpdate = true;
    dirtyShards = true;
  }

  let rewardIdx = 0;
  let activeScene = 'pour_farm';

  // Rewrite every prop instance: visible only when intact AND in the active scene.
  function refreshInstances() {
    for (const item of items) {
      const inst = instMap[item.type];
      if (item.broken || item.scene !== activeScene) {
        inst.setMatrixAt(item.instIndex, zeroMat);
      } else {
        dummy.position.set(item.x, item.y, item.z);
        dummy.rotation.set(0, item.ry, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(item.instIndex, dummy.matrix);
      }
    }
    for (const k of Object.keys(instMap)) instMap[k].instanceMatrix.needsUpdate = true;
  }

  function setActiveScene(id) {
    activeScene = id || 'pour_farm';
    refreshInstances();
  }

  function getBrokenIds() {
    return items.filter((b) => b.broken).map((b) => b.id);
  }

  function setBrokenIds(ids) {
    const set = new Set(Array.isArray(ids) ? ids : []);
    for (const item of items) {
      item.broken = set.has(item.id);
      if (item.collider) item.collider.enabled = !item.broken;
    }
    refreshInstances();
  }

  function checkSwordHit(heroX, heroZ, heroYaw, comboStep = 0) {
    const reach = comboStep === 2 ? 2.65 : 2.35;
    const fwdX = Math.sin(heroYaw);
    const fwdZ = Math.cos(heroYaw);
    const smashed = [];

    for (const item of items) {
      if (item.broken || item.scene !== activeScene) continue;
      const dx = item.x - heroX;
      const dz = item.z - heroZ;
      const dist = Math.hypot(dx, dz);
      if (dist > reach) continue;
      const dot = dist > 0.05 ? (dx * fwdX + dz * fwdZ) / dist : 1;
      if (dot < -0.15) continue;

      item.broken = true;
      item.collider.enabled = false;
      refreshInstances();

      spawnBurst(item.x, item.y + 0.45, item.z, item.type === 'pot' ? 'pot' : 'wood', 13);
      const reward = REWARDS[rewardIdx++ % REWARDS.length];
      smashed.push({ id: item.id, type: item.type, x: item.x, z: item.z, reward });
    }
    return smashed;
  }

  function update(dt) {
    let anyActive = false;
    for (let i = 0; i < POOL; i++) {
      const p = particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        shardInst.setMatrixAt(i, zeroMat);
        dirtyShards = true;
        continue;
      }
      anyActive = true;
      p.vy -= 14.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < p.floorY + 0.05) {
        p.y = p.floorY + 0.05;
        p.vy *= -0.35;
        p.vx *= 0.68;
        p.vz *= 0.68;
      }
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      const fade = Math.min(1, p.life / (p.maxLife * 0.35));
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.set(p.sx * fade, p.sy * fade, p.sz * fade);
      dummy.updateMatrix();
      shardInst.setMatrixAt(i, dummy.matrix);
      dirtyShards = true;
    }
    if (dirtyShards) {
      shardInst.instanceMatrix.needsUpdate = true;
      if (!anyActive) dirtyShards = false;
    }
  }

  function getStatus() {
    return {
      total: items.length,
      broken: items.filter((b) => b.broken).length,
      remaining: items.filter((b) => !b.broken).length,
      items: items.map((b) => ({ id: b.id, type: b.type, x: b.x, z: b.z, area: b.area, broken: b.broken }))
    };
  }

  refreshInstances();
  return { checkSwordHit, spawnBurst, update, getStatus, setActiveScene, getBrokenIds, setBrokenIds };
}
