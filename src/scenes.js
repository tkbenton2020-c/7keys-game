import * as THREE from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';

// Four loadable regions. Only the active region's props, trees, NPCs and enemies stay mounted.
export const SCENES = {
  pour_farm: { id: 'pour_farm', title: 'Pour Farm & Cove' },
  training_woods: { id: 'training_woods', title: 'Training Yard & Bracken Hollow' },
  home_hollows: { id: 'home_hollows', title: 'Millbrook' },
  ridgeback: { id: 'ridgeback', title: 'Ridgeback Ravine & Eagle Ridge' }
};

export function sceneOf(x, z) {
  if (z < 52) return 'pour_farm';
  if (x >= 56 && z >= 186) return 'ridgeback';
  if (x >= 10 && z >= 180) return 'home_hollows';
  return 'training_woods';
}

const KEEP = new Set(['pour_farm', 'training_woods', 'home_hollows', 'ridgeback']);

function worldPos(o, v) {
  return v.setFromMatrixPosition(o.matrixWorld);
}

// Build visible rustic split-rail perimeter fences, rocky ravine walls, and wooden road-gate archways
// along EVERY scene boundary so players never hit an invisible wall in open grass! (1 draw call per scene)
export function buildScenePerimeters(scene, getHeight) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.04 });
  const cTmp = new THREE.Color();

  function makeBuilder() {
    const geos = [];
    const addBox = (hex, w, h, d, x, y, z, ry = 0) => {
      const g = new THREE.BoxGeometry(w, h, d);
      const ng = g.index ? g.toNonIndexed() : g;
      if (ng !== g) g.dispose();
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
        new THREE.Vector3(1, 1, 1)
      );
      ng.applyMatrix4(m);
      for (const k of Object.keys(ng.attributes)) if (!['position', 'normal'].includes(k)) ng.deleteAttribute(k);
      cTmp.setHex(hex);
      const n = ng.attributes.position.count;
      const col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { col[i * 3] = cTmp.r; col[i * 3 + 1] = cTmp.g; col[i * 3 + 2] = cTmp.b; }
      ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geos.push(ng);
    };
    const addFenceRun = (x0, z0, x1, z1, gapCheck = null) => {
      const dx = x1 - x0, dz = z1 - z0;
      const dist = Math.hypot(dx, dz);
      const steps = Math.max(1, Math.round(dist / 3.8));
      const ry = Math.atan2(dx, dz);
      const segLen = dist / steps;
      for (let i = 0; i < steps; i++) {
        const t = (i + 0.5) / steps;
        const mx = x0 + dx * t, mz = z0 + dz * t;
        if (gapCheck && gapCheck(mx, mz)) continue;
        const y = getHeight ? getHeight(mx, mz) : 0;
        // Two horizontal split rails
        addBox(0x6e4a2b, 0.14, 0.13, segLen + 0.08, mx, y + 0.98, mz, ry);
        addBox(0x5e3d22, 0.14, 0.13, segLen + 0.08, mx, y + 0.52, mz, ry);
        // Fence post at segment start
        const px = x0 + dx * (i / steps), pz = z0 + dz * (i / steps);
        const py = getHeight ? getHeight(px, pz) : 0;
        addBox(0x4f321b, 0.22, 1.38, 0.22, px, py + 0.68, pz, ry);
      }
      // End post
      if (!gapCheck || !gapCheck(x1, z1)) {
        const ey = getHeight ? getHeight(x1, z1) : 0;
        addBox(0x4f321b, 0.22, 1.38, 0.22, x1, ey + 0.68, z1, ry);
      }
    };
    const addGateArch = (cx, cz, span, alongX = true) => {
      const y = getHeight ? getHeight(cx, cz) : 0;
      const half = span * 0.5;
      if (alongX) {
        addBox(0x4c2f18, 0.38, 4.1, 0.38, cx - half, y + 2.0, cz);
        addBox(0x4c2f18, 0.38, 4.1, 0.38, cx + half, y + 2.0, cz);
        addBox(0x5f3c20, span + 1.1, 0.42, 0.46, cx, y + 3.9, cz);
        addBox(0xd4b270, 2.6, 0.52, 0.14, cx, y + 3.35, cz);
      } else {
        addBox(0x4c2f18, 0.38, 4.1, 0.38, cx, y + 2.0, cz - half);
        addBox(0x4c2f18, 0.38, 4.1, 0.38, cx, y + 2.0, cz + half);
        addBox(0x5f3c20, 0.46, 0.42, span + 1.1, cx, y + 3.9, cz);
        addBox(0xd4b270, 0.14, 0.52, 2.6, cx, y + 3.35, cz);
      }
    };
    const addRockWallRun = (x0, z0, x1, z1, gapCheck = null) => {
      const dx = x1 - x0, dz = z1 - z0;
      const dist = Math.hypot(dx, dz);
      const steps = Math.max(1, Math.round(dist / 4.2));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const mx = x0 + dx * t, mz = z0 + dz * t;
        if (gapCheck && gapCheck(mx, mz)) continue;
        const y = getHeight ? getHeight(mx, mz) : 0;
        const h = 1.6 + ((i * 37) % 10) * 0.14;
        const w = 2.6 + ((i * 19) % 7) * 0.25;
        addBox(i % 2 ? 0x6e6a62 : 0x5c5850, w, h, 2.4, mx, y + h * 0.45, mz, (i * 0.7) % 3.14);
      }
    };
    const build = (sceneId) => {
      if (!geos.length) return null;
      const merged = mergeGeometries(geos, false);
      geos.forEach(g => g.dispose());
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.userData.explicitScene = sceneId;
      scene.add(mesh);
      return mesh;
    };
    return { addFenceRun, addGateArch, addRockWallRun, build };
  }

  // 1. POUR FARM & COVE visible perimeter (Hogback Road crosses z=48 at x=22.0!)
  const pf = makeBuilder();
  pf.addFenceRun(-35.2, -29.8, 35.2, -29.8); // North border behind farmhouse & barn
  pf.addFenceRun(35.2, -29.8, 35.2, 48.0);   // East border
  pf.addFenceRun(-35.2, -29.8, -35.2, 10.5); // Northwest border guiding to Cove trail
  pf.addFenceRun(-54.0, 48.0, 35.2, 48.0, (x) => x > 16.5 && x < 27.5); // South border with open Hogback Road gate
  pf.addGateArch(22.0, 47.6, 10.0, true); // Road gate to Training Woods right on Hogback Road
  pf.build('pour_farm');

  // 2. TRAINING YARD & BRACKEN HOLLOW visible perimeter
  const tw = makeBuilder();
  tw.addFenceRun(-54.2, 50.2, 44.8, 50.2, (x) => x > 16.5 && x < 27.5); // North border back to Pour Farm
  tw.addGateArch(22.0, 50.4, 10.0, true);
  tw.addFenceRun(-54.2, 50.2, -54.2, 214.2); // West woods border
  tw.addFenceRun(44.8, 50.2, 44.8, 178.5);   // East woods border
  tw.addFenceRun(12.6, 178.5, 44.8, 178.5, (x) => x > 21.5 && x < 31.5); // Millstone Road gate to Millbrook (x=26.5)
  tw.addGateArch(26.5, 178.4, 9.5, true);
  tw.addFenceRun(12.6, 178.5, 12.6, 214.2, (_, z) => z > 190.5 && z < 201.5); // Sanctuary west trail gate to Millbrook
  tw.addGateArch(12.4, 196.0, 9.0, false);
  tw.addFenceRun(-54.2, 214.2, 12.6, 214.2); // South border
  tw.build('training_woods');

  // 3. MILLBROOK (home_hollows) visible perimeter
  const hh = makeBuilder();
  hh.addFenceRun(12.2, 178.2, 56.2, 178.2, (x) => x > 21.5 && x < 31.5); // North Millstone Road gate back to Training Woods
  hh.addGateArch(26.5, 178.4, 9.5, true);
  hh.addFenceRun(12.2, 221.8, 56.2, 221.8);  // South town fence
  hh.addFenceRun(12.2, 178.2, 12.2, 221.8, (_, z) => z > 190.5 && z < 201.5); // West gate back to Sanctuary / Training Woods
  hh.addGateArch(12.6, 196.0, 9.0, false);
  hh.addFenceRun(56.2, 178.2, 56.2, 221.8, (_, z) => z > 203.0 && z < 214.0); // East gate to Ridgeback Ravine
  hh.addGateArch(55.8, 208.5, 9.0, false);
  hh.build('home_hollows');

  // 4. RIDGEBACK RAVINE & EAGLE RIDGE visible rocky perimeter
  const rb = makeBuilder();
  rb.addRockWallRun(54.8, 184.5, 118.8, 184.5); // North canyon wall
  rb.addRockWallRun(54.8, 225.8, 118.8, 225.8); // South canyon wall
  rb.addRockWallRun(118.8, 184.5, 118.8, 225.8); // East Eagle Ridge summit wall
  rb.addRockWallRun(54.8, 184.5, 54.8, 225.8, (_, z) => z > 203.0 && z < 214.0); // West gate back to Millbrook
  rb.addGateArch(55.2, 208.5, 9.0, false);
  rb.build('ridgeback');
}

export function createSceneManager(scene, collision = null) {
  scene.updateMatrixWorld(true);
  const buckets = { pour_farm: [], training_woods: [], home_hollows: [], ridgeback: [] };
  const v = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();

  const instanced = [];
  scene.traverse((o) => { if (o.isInstancedMesh) instanced.push(o); });
  for (const inst of instanced) {
    // Dynamic props (breakables + their shard particles) manage per-instance visibility
    // themselves; splitting them into clones would detach them from their owner system.
    if (inst.userData && inst.userData.dynamicBreakable) continue;
    const groups = { pour_farm: [], training_woods: [], home_hollows: [], ridgeback: [] };
    for (let i = 0; i < inst.count; i++) {
      inst.getMatrixAt(i, m);
      p.setFromMatrixPosition(m);
      groups[sceneOf(p.x, p.z)].push(i);
    }
    const used = Object.keys(groups).filter((k) => groups[k].length);
    if (used.length <= 1) {
      if (used.length === 1) buckets[used[0]].push(inst);
      continue;
    }
    for (const sid of used) {
      const idxs = groups[sid];
      const clone = new THREE.InstancedMesh(inst.geometry, inst.material, idxs.length);
      clone.castShadow = inst.castShadow;
      clone.receiveShadow = inst.receiveShadow;
      clone.frustumCulled = inst.frustumCulled;
      idxs.forEach((src, dst) => {
        inst.getMatrixAt(src, m);
        clone.setMatrixAt(dst, m);
        if (inst.instanceColor) {
          const c = new THREE.Color();
          inst.getColorAt(src, c);
          clone.setColorAt(dst, c);
        }
      });
      clone.instanceMatrix.needsUpdate = true;
      clone.computeBoundingSphere();
      inst.parent.add(clone);
      buckets[sid].push(clone);
    }
    inst.parent.remove(inst);
  }

  const meshes = [];
  scene.traverse((o) => {
    if ((o.isMesh || o.isSkinnedMesh || o.isSprite || o.isPoints) && !o.isInstancedMesh) meshes.push(o);
  });
  for (const o of meshes) {
    // Explicit scene override (e.g. scene perimeter fences/gates)
    if (o.userData && o.userData.explicitScene && buckets[o.userData.explicitScene]) {
      buckets[o.userData.explicitScene].push(o);
      continue;
    }
    // The hero and animal companions (Maggie, Murphy, Hawk) stay managed across all regions.
    let anc = o, isPersistent = false;
    while (anc) {
      if (anc.userData && (anc.userData.isHeroRoot || anc.userData.isCompanionRoot)) { isPersistent = true; break; }
      anc = anc.parent;
    }
    if (isPersistent) continue;
    // Dynamic groups (secret chests, snare): bucket by group root so child visibility (rockSeal/beacon) stays intact.
    let da = o, dynRoot = null;
    while (da) { if (da.userData && da.userData.isDynamicSceneGroup) { dynRoot = da; break; } da = da.parent; }
    if (dynRoot) {
      if (!dynRoot.userData._bucketed) {
        dynRoot.userData._bucketed = true;
        worldPos(dynRoot, v);
        buckets[dynRoot.userData.homeScene || sceneOf(v.x, v.z)].push(dynRoot);
      }
      continue;
    }
    // Enemies: bucket by the enemy root's home region and toggle the ROOT, never individual skinned meshes.
    let ea = o, enemyRoot = null;
    while (ea) { if (ea.userData && ea.userData.isEnemyRoot) { enemyRoot = ea; break; } ea = ea.parent; }
    if (enemyRoot) {
      if (!enemyRoot.userData._bucketed) {
        enemyRoot.userData._bucketed = true;
        buckets[enemyRoot.userData.homeScene || 'training_woods'].push(enemyRoot);
      }
      continue;
    }
    // Skip the big terrain / sky-like meshes at origin that span the world.
    if (o.geometry && o.geometry.type === 'PlaneGeometry' && (o.geometry.parameters?.width || 0) > 200) continue;
    worldPos(o, v);
    if (Math.abs(v.x) < 0.01 && Math.abs(v.z) < 0.01 && o.geometry && o.geometry.type === 'PlaneGeometry') continue;
    buckets[sceneOf(v.x, v.z)].push(o);
  }

  let active = 'pour_farm';
  function apply(id) {
    active = id;
    if (collision && collision.setActiveScene) collision.setActiveScene(id);
    for (const sid of KEEP) {
      const on = sid === id;
      for (const o of buckets[sid]) o.visible = on;
    }
  }
  apply('pour_farm');
  return {
    get active() { return active; },
    setScene: apply,
    counts: () => Object.fromEntries(Object.entries(buckets).map(([k, v]) => [k, v.length]))
  };
}
