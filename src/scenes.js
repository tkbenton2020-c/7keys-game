import * as THREE from '../vendor/three.module.js';

// Four loadable regions. Only the active region's props, trees, NPCs and enemies stay mounted.
export const SCENES = {
  pour_farm: { id: 'pour_farm', title: 'Pour Farm & Cove' },
  training_woods: { id: 'training_woods', title: 'Training Yard & Bracken Hollow' },
  home_hollows: { id: 'home_hollows', title: 'Home Hollows Village' },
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

export function createSceneManager(scene) {
  scene.updateMatrixWorld(true);
  const buckets = { pour_farm: [], training_woods: [], home_hollows: [], ridgeback: [] };
  const v = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();

  const instanced = [];
  scene.traverse((o) => { if (o.isInstancedMesh) instanced.push(o); });
  for (const inst of instanced) {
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
    // The hero (and anything attached to the hero) must stay visible in every region.
    let anc = o, isHero = false;
    while (anc) { if (anc.userData && anc.userData.isHeroRoot) { isHero = true; break; } anc = anc.parent; }
    if (isHero) continue;
    // Enemies: bucket by the enemy root's home region and toggle the ROOT, never individual
    // skinned meshes (their spawn position can fall in a different region than the encounter).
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

import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';

// Merge sibling static meshes that share a material and parent, so they cost one draw call.
// Skips anything whose own visibility is toggled (pickups, rings, embers, cages) and skinned/instanced meshes.
