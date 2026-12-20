import * as THREE from '../vendor/three.module.js';

// Shared single PBR material for all procedural 3D hero gear (vertexColors = 1 draw call per equipped piece!)
const sharedGearMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.44,
  metalness: 0.36,
  side: THREE.DoubleSide
});

function colorizeGeom(geom, hex) {
  const g = geom.index ? geom.toNonIndexed() : geom.clone();
  const count = g.attributes.position.count;
  const col = new THREE.Color(hex);
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.computeVertexNormals();
  return g;
}

function mergeParts(parts) {
  let totalVerts = 0;
  const colored = parts.map(({ geom, color, pos, rot, scale }) => {
    const g = colorizeGeom(geom, color);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    if (rot) q.setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
    m.compose(
      new THREE.Vector3(pos ? pos[0] : 0, pos ? pos[1] : 0, pos ? pos[2] : 0),
      q,
      new THREE.Vector3(scale ? scale[0] : 1, scale ? scale[1] : 1, scale ? scale[2] : 1)
    );
    g.applyMatrix4(m);
    totalVerts += g.attributes.position.count;
    return g;
  });

  const posArr = new Float32Array(totalVerts * 3);
  const normArr = new Float32Array(totalVerts * 3);
  const colArr = new Float32Array(totalVerts * 3);
  let off = 0;
  for (const g of colored) {
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const c = g.attributes.color.array;
    posArr.set(p, off);
    normArr.set(n, off);
    colArr.set(c, off);
    off += p.length;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  merged.computeBoundingSphere();
  return merged;
}

const geomCache = {};

function getGearGeometry(itemId) {
  if (geomCache[itemId]) return geomCache[itemId];
  let g = null;

  // ---- WEAPONS (origin at palm grip, blade extends along +Y) ----
  if (itemId === 'iron_short_sword') {
    g = mergeParts([
      { geom: new THREE.CylinderGeometry(0.018, 0.020, 0.19, 6), color: 0x4b311d, pos: [0, -0.02, 0] },
      { geom: new THREE.SphereGeometry(0.028, 6, 5), color: 0x777f8a, pos: [0, -0.125, 0] },
      { geom: new THREE.BoxGeometry(0.20, 0.032, 0.042), color: 0x6f7782, pos: [0, 0.085, 0] },
      { geom: new THREE.BoxGeometry(0.058, 0.56, 0.016), color: 0xc2ccd6, pos: [0, 0.38, 0] },
      { geom: new THREE.ConeGeometry(0.036, 0.14, 4), color: 0xd4dde6, pos: [0, 0.73, 0], rot: [0, Math.PI / 4, 0] }
    ]);
  } else if (itemId === 'homestead_steel_blade') {
    g = mergeParts([
      { geom: new THREE.CylinderGeometry(0.020, 0.022, 0.22, 7), color: 0x3a2416, pos: [0, -0.02, 0] },
      { geom: new THREE.OctahedronGeometry(0.036, 0), color: 0xd4a942, pos: [0, -0.14, 0] },
      { geom: new THREE.BoxGeometry(0.28, 0.038, 0.050), color: 0xd9b04c, pos: [0, 0.095, 0] },
      { geom: new THREE.BoxGeometry(0.072, 0.72, 0.018), color: 0xdde6f0, pos: [0, 0.47, 0] },
      { geom: new THREE.BoxGeometry(0.024, 0.62, 0.022), color: 0x9aa8b8, pos: [0, 0.44, 0] },
      { geom: new THREE.ConeGeometry(0.048, 0.18, 4), color: 0xeef4fa, pos: [0, 0.92, 0], rot: [0, Math.PI / 4, 0] }
    ]);
  } else if (itemId === 'knights_steel_greatsword') {
    g = mergeParts([
      { geom: new THREE.CylinderGeometry(0.022, 0.025, 0.28, 7), color: 0x2c1b12, pos: [0, -0.04, 0] },
      { geom: new THREE.OctahedronGeometry(0.044, 0), color: 0xf2c64f, pos: [0, -0.19, 0] },
      { geom: new THREE.BoxGeometry(0.36, 0.046, 0.056), color: 0xf2c64f, pos: [0, 0.11, 0] },
      { geom: new THREE.BoxGeometry(0.092, 0.88, 0.020), color: 0xe6eef6, pos: [0, 0.57, 0] },
      { geom: new THREE.BoxGeometry(0.032, 0.78, 0.026), color: 0x9aa8b8, pos: [0, 0.54, 0] },
      { geom: new THREE.ConeGeometry(0.062, 0.22, 4), color: 0xf7fbff, pos: [0, 1.12, 0], rot: [0, Math.PI / 4, 0] }
    ]);
  } else if (itemId === 'goblin_cleaver') {
    g = mergeParts([
      { geom: new THREE.CylinderGeometry(0.022, 0.024, 0.21, 6), color: 0x4e3722, pos: [0, -0.02, 0] },
      { geom: new THREE.BoxGeometry(0.16, 0.038, 0.052), color: 0x3f4348, pos: [0, 0.09, 0] },
      { geom: new THREE.BoxGeometry(0.12, 0.58, 0.022), color: 0x6d757c, pos: [0.02, 0.40, 0] },
      { geom: new THREE.BoxGeometry(0.045, 0.56, 0.014), color: 0xb4bec7, pos: [0.075, 0.41, 0] },
      { geom: new THREE.BoxGeometry(0.15, 0.16, 0.022), color: 0x5c6369, pos: [0.03, 0.72, 0], rot: [0, 0, -0.22] }
    ]);
  }

  // ---- SHIELDS (mounted on outer LeftForeArm) ----
  else if (itemId === 'militia_oak_buckler') {
    g = mergeParts([
      { geom: new THREE.CylinderGeometry(0.27, 0.27, 0.036, 12), color: 0x8a582e, rot: [Math.PI / 2, 0, 0] },
      { geom: new THREE.TorusGeometry(0.265, 0.022, 6, 14), color: 0x6b7480, pos: [0, 0, 0.012] },
      { geom: new THREE.SphereGeometry(0.075, 8, 6), color: 0x9aa4b0, pos: [0, 0, 0.024], scale: [1, 1, 0.55] },
      { geom: new THREE.BoxGeometry(0.50, 0.045, 0.042), color: 0x5e6670, pos: [0, 0, 0.005] }
    ]);
  } else if (itemId === 'sunforged_kite_shield') {
    g = mergeParts([
      { geom: new THREE.BoxGeometry(0.46, 0.56, 0.045), color: 0x3a4d66, pos: [0, -0.02, 0] },
      { geom: new THREE.ConeGeometry(0.32, 0.28, 4), color: 0x3a4d66, pos: [0, -0.40, 0], rot: [Math.PI, Math.PI * 0.25, 0] },
      { geom: new THREE.BoxGeometry(0.50, 0.055, 0.058), color: 0xe6be4c, pos: [0, 0.25, 0] },
      { geom: new THREE.BoxGeometry(0.055, 0.56, 0.058), color: 0xe6be4c, pos: [-0.22, -0.02, 0] },
      { geom: new THREE.BoxGeometry(0.055, 0.56, 0.058), color: 0xe6be4c, pos: [0.22, -0.02, 0] },
      { geom: new THREE.OctahedronGeometry(0.11, 0), color: 0xffe27a, pos: [0, 0.02, 0.045] },
      { geom: new THREE.BoxGeometry(0.05, 0.40, 0.055), color: 0xe6be4c, pos: [0, -0.04, 0.02] }
    ]);
  } else if (itemId === 'ironbound_heater_shield') {
    g = mergeParts([
      { geom: new THREE.BoxGeometry(0.46, 0.40, 0.042), color: 0x2a4b7c, pos: [0, 0.10, 0] },
      { geom: new THREE.ConeGeometry(0.32, 0.34, 4), color: 0x2a4b7c, pos: [0, -0.26, 0], rot: [Math.PI, Math.PI / 4, 0], scale: [1.02, 1, 0.14] },
      { geom: new THREE.BoxGeometry(0.50, 0.048, 0.052), color: 0x8b95a2, pos: [0, 0.29, 0.004] },
      { geom: new THREE.BoxGeometry(0.07, 0.52, 0.052), color: 0xd9b04c, pos: [0, -0.02, 0.006] },
      { geom: new THREE.BoxGeometry(0.42, 0.07, 0.052), color: 0xd9b04c, pos: [0, 0.08, 0.006] }
    ]);
  }

  // ---- HEAD (mounted on Head bone) ----
  else if (itemId === 'eds_iron_helm') {
    g = mergeParts([
      { geom: new THREE.SphereGeometry(0.145, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), color: 0x8b96a3, pos: [0, 0.07, 0] },
      { geom: new THREE.CylinderGeometry(0.155, 0.185, 0.045, 12), color: 0x67707c, pos: [0, 0.065, 0] },
      { geom: new THREE.BoxGeometry(0.032, 0.08, 0.29), color: 0xc99c3e, pos: [0, 0.185, 0] },
      { geom: new THREE.TorusGeometry(0.146, 0.014, 5, 12), color: 0xc99c3e, pos: [0, 0.085, 0], rot: [Math.PI / 2, 0, 0] }
    ]);
  } else if (itemId === 'ranger_hooded_cap') {
    g = mergeParts([
      { geom: new THREE.SphereGeometry(0.148, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), color: 0x2f5a34, pos: [0, 0.07, -0.01] },
      { geom: new THREE.ConeGeometry(0.11, 0.22, 7), color: 0x254829, pos: [0, 0.16, -0.10], rot: [-0.75, 0, 0] },
      { geom: new THREE.TorusGeometry(0.145, 0.018, 5, 10), color: 0x6d4726, pos: [0, 0.065, 0.01], rot: [Math.PI / 2, 0, 0] }
    ]);
  }

  // ---- ARMOR (mounted on Spine2 bone — sculpted pauldrons + chest band & buckle) ----
  else if (itemId === 'reinforced_brigandine') {
    g = mergeParts([
      // Left & Right curved bronze/iron shoulder pauldrons
      { geom: new THREE.SphereGeometry(0.125, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), color: 0x9b6b38, pos: [-0.24, 0.15, 0.01], rot: [0, 0, 0.35], scale: [1.05, 0.85, 1.05] },
      { geom: new THREE.SphereGeometry(0.125, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), color: 0x9b6b38, pos: [0.24, 0.15, 0.01], rot: [0, 0, -0.35], scale: [1.05, 0.85, 1.05] },
      { geom: new THREE.TorusGeometry(0.118, 0.014, 5, 10), color: 0xd9b04c, pos: [-0.24, 0.14, 0.01], rot: [Math.PI / 2, 0.35, 0] },
      { geom: new THREE.TorusGeometry(0.118, 0.014, 5, 10), color: 0xd9b04c, pos: [0.24, 0.14, 0.01], rot: [Math.PI / 2, -0.35, 0] },
      // Studded brigandine chest harness + gold emblem plate
      { geom: new THREE.BoxGeometry(0.36, 0.24, 0.26), color: 0x6b4423, pos: [0, 0.02, 0.015] },
      { geom: new THREE.BoxGeometry(0.10, 0.10, 0.28), color: 0xd9b04c, pos: [0, 0.05, 0.02] }
    ]);
  } else if (itemId === 'gilded_plate_pauldrons') {
    g = mergeParts([
      // Layered gilded steel shoulder plates
      { geom: new THREE.SphereGeometry(0.142, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.58), color: 0xd4dde6, pos: [-0.25, 0.16, 0.01], rot: [0, 0, 0.34], scale: [1.08, 0.88, 1.08] },
      { geom: new THREE.SphereGeometry(0.142, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.58), color: 0xd4dde6, pos: [0.25, 0.16, 0.01], rot: [0, 0, -0.34], scale: [1.08, 0.88, 1.08] },
      { geom: new THREE.TorusGeometry(0.136, 0.018, 5, 10), color: 0xf2c64f, pos: [-0.25, 0.14, 0.01], rot: [Math.PI / 2, 0.34, 0] },
      { geom: new THREE.TorusGeometry(0.136, 0.018, 5, 10), color: 0xf2c64f, pos: [0.25, 0.14, 0.01], rot: [Math.PI / 2, -0.34, 0] },
      // Steel breastplate + gilded crest
      { geom: new THREE.BoxGeometry(0.38, 0.26, 0.27), color: 0xbac6d2, pos: [0, 0.02, 0.018] },
      { geom: new THREE.BoxGeometry(0.12, 0.14, 0.29), color: 0xf2c64f, pos: [0, 0.05, 0.022] }
    ]);
  }

  // ---- CLOAKS (mounted on Spine2 bone — draped mantle & back cape) ----
  else if (itemId === 'valley_scout_cloak') {
    g = mergeParts([
      // Shoulder collar mantle
      { geom: new THREE.CylinderGeometry(0.17, 0.25, 0.14, 10, 1, false, Math.PI * 0.55, Math.PI * 0.9), color: 0x2a5c34, pos: [0, 0.13, -0.05] },
      // Flowing back cape panel
      { geom: new THREE.BoxGeometry(0.48, 0.86, 0.036), color: 0x244f2d, pos: [0, -0.30, -0.19], rot: [0.18, 0, 0] },
      // Gold trim hem + brass front clasp
      { geom: new THREE.BoxGeometry(0.49, 0.055, 0.042), color: 0xc99c3e, pos: [0, -0.70, -0.26], rot: [0.18, 0, 0] },
      { geom: new THREE.SphereGeometry(0.032, 6, 5), color: 0xe3be58, pos: [0, 0.14, 0.14] }
    ]);
  } else if (itemId === 'wolf_pelt_mantle') {
    g = mergeParts([
      // Thick silver-grey wolf fur ruff around shoulders
      { geom: new THREE.TorusGeometry(0.21, 0.068, 6, 12), color: 0xa6adb5, pos: [0, 0.15, -0.01], rot: [Math.PI / 2, 0, 0], scale: [1.15, 0.92, 1.0] },
      // Rugged dark pelt back cape
      { geom: new THREE.BoxGeometry(0.48, 0.80, 0.042), color: 0x5d646d, pos: [0, -0.30, -0.175], rot: [0.15, 0, 0] },
      { geom: new THREE.BoxGeometry(0.42, 0.10, 0.048), color: 0x9aa2ab, pos: [0, -0.66, -0.22], rot: [0.15, 0, 0] }
    ]);
  }

  if (g) geomCache[itemId] = g;
  return g;
}

export function createHeroEquipmentManager(heroRoot, heroRig) {
  const attached = {};

  function clearSlot(slot) {
    const prev = attached[slot];
    if (prev && prev.parent) prev.parent.remove(prev);
    delete attached[slot];
  }

  function invBoneScale(bone) {
    heroRoot.updateMatrixWorld(true);
    const s = new THREE.Vector3();
    bone.getWorldScale(s);
    const avg = (Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.z)) / 3;
    return 1 / Math.max(0.0001, avg);
  }

  function attachSlot(slot, itemId) {
    clearSlot(slot);
    if (!itemId) return;
    const geom = getGearGeometry(itemId);
    if (!geom) return;

    let bone = null;
    if (slot === 'weapon') bone = heroRig.rightHand;
    else if (slot === 'shield') bone = heroRig.leftForeArm || heroRig.leftHand;
    else if (slot === 'head') bone = heroRig.head;
    else if (slot === 'armor' || slot === 'cloak') bone = heroRig.spine2 || heroRig.spine02;
    if (!bone) return;

    const inv = invBoneScale(bone);
    const holder = new THREE.Group();
    holder.name = 'gear_' + slot + '_' + itemId;
    const mesh = new THREE.Mesh(geom, sharedGearMat);
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.scale.setScalar(inv);
    holder.add(mesh);

    if (slot === 'weapon') {
      holder.rotation.set(Math.PI * 0.48, 0, Math.PI * 0.05);
    } else if (slot === 'shield') {
      // Mount flush on outer left forearm
      holder.position.set(0.08 * inv, 0.07 * inv, 0.08 * inv);
      holder.rotation.set(0.12, Math.PI * 0.34, 0.08);
    } else if (slot === 'head') {
      holder.position.set(0, 0.03 * inv, 0);
    } else if (slot === 'armor') {
      holder.position.set(0, 0.04 * inv, 0);
    } else if (slot === 'cloak') {
      holder.position.set(0, 0.06 * inv, 0);
    }

    bone.add(holder);
    attached[slot] = holder;
  }

  function syncEquipment(equipped) {
    if (!equipped) return;
    for (const slot of ['head', 'weapon', 'shield', 'armor', 'cloak']) {
      attachSlot(slot, equipped[slot] || null);
    }
  }

  return { syncEquipment, clearSlot };
}
