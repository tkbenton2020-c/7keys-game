import * as THREE from '../vendor/three.module.js';
import { LANDMARKS } from './data.js?v=20261220n';
import { detailShopExterior, detailShopRoof, makeSignMesh, getDetailMaterials } from './building_detail.js?v=20261220n';

function colorGeom(geom, hex) {
  const g = geom.index ? geom.toNonIndexed() : geom.clone();
  const n = g.attributes.position.count;
  const col = new THREE.Color(hex);
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.computeVertexNormals();
  return g;
}

function mergeColorParts(parts) {
  let total = 0;
  const geos = parts.map(({ geom, color, pos, rot, scale }) => {
    const g = colorGeom(geom, color);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    if (rot) q.setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
    m.compose(
      new THREE.Vector3(pos ? pos[0] : 0, pos ? pos[1] : 0, pos ? pos[2] : 0),
      q,
      new THREE.Vector3(scale ? scale[0] : 1, scale ? scale[1] : 1, scale ? scale[2] : 1)
    );
    g.applyMatrix4(m);
    total += g.attributes.position.count;
    return g;
  });
  const pArr = new Float32Array(total * 3);
  const nArr = new Float32Array(total * 3);
  const cArr = new Float32Array(total * 3);
  let off = 0;
  for (const g of geos) {
    pArr.set(g.attributes.position.array, off);
    nArr.set(g.attributes.normal.array, off);
    cArr.set(g.attributes.color.array, off);
    off += g.attributes.position.array.length;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(nArr, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
  merged.computeBoundingSphere();
  return merged;
}

function buildWalkableShopBuilding(parentGroup, collision, cfg, yBase, interiorParts, wallHex, roofHex, tagPrefix) {
  const { x, z, w, d, rotY } = cfg;
  const hw = w / 2, hd = d / 2;
  const wallH = 3.15;
  const doorW = 1.8;
  const sideW = (w - doorW) / 2;

  const root = new THREE.Group();
  root.position.set(x, yBase, z);
  root.rotation.y = rotY;
  parentGroup.add(root);

  const sharedMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.14 });

  const shellParts = [
    { geom: new THREE.BoxGeometry(w - 0.16, 0.12, d - 0.16), color: 0x6b4b2c, pos: [0, 0.06, 0] },
    { geom: new THREE.BoxGeometry(w, wallH, 0.30), color: wallHex, pos: [0, wallH / 2, -hd + 0.15] },
    { geom: new THREE.BoxGeometry(0.30, wallH, d), color: wallHex, pos: [-hw + 0.15, wallH / 2, 0] },
    { geom: new THREE.BoxGeometry(0.30, wallH, d), color: wallHex, pos: [hw - 0.15, wallH / 2, 0] },
    { geom: new THREE.BoxGeometry(sideW, wallH, 0.30), color: wallHex, pos: [-hw + sideW / 2, wallH / 2, hd - 0.15] },
    { geom: new THREE.BoxGeometry(sideW, wallH, 0.30), color: wallHex, pos: [hw - sideW / 2, wallH / 2, hd - 0.15] },
    { geom: new THREE.BoxGeometry(doorW + 0.2, 0.72, 0.34), color: 0x563920, pos: [0, wallH - 0.36, hd - 0.15] },
    { geom: new THREE.BoxGeometry(0.34, wallH + 0.06, 0.34), color: 0x4d331d, pos: [-hw + 0.12, wallH / 2, -hd + 0.12] },
    { geom: new THREE.BoxGeometry(0.34, wallH + 0.06, 0.34), color: 0x4d331d, pos: [hw - 0.12, wallH / 2, -hd + 0.12] },
    { geom: new THREE.BoxGeometry(0.34, wallH + 0.06, 0.34), color: 0x4d331d, pos: [-hw + 0.12, wallH / 2, hd - 0.12] },
    { geom: new THREE.BoxGeometry(0.34, wallH + 0.06, 0.34), color: 0x4d331d, pos: [hw - 0.12, wallH / 2, hd - 0.12] }
  ];
  const shellMesh = new THREE.Mesh(mergeColorParts(shellParts), sharedMat);
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true; shellMesh.frustumCulled = false;
  root.add(shellMesh);

  // Stocked Interior (1 merged draw call!)
  const interiorMesh = new THREE.Mesh(mergeColorParts(interiorParts), sharedMat);
  interiorMesh.castShadow = true;
  interiorMesh.receiveShadow = true;
  root.add(interiorMesh);

  // Roof Group (cuts away cleanly when hero steps inside or opens door nearby!)
  const roofGroup = new THREE.Group();
  const roofParts = [
    { geom: new THREE.BoxGeometry(w + 0.9, 0.24, d * 0.62), color: roofHex, pos: [0, wallH + 0.68, -d * 0.24], rot: [-0.46, 0, 0] },
    { geom: new THREE.BoxGeometry(w + 0.9, 0.24, d * 0.62), color: roofHex, pos: [0, wallH + 0.68, d * 0.24], rot: [0.46, 0, 0] },
    { geom: new THREE.BoxGeometry(w + 0.95, 0.28, 0.36), color: 0x46301c, pos: [0, wallH + 1.38, 0] }
  ];
  const roofMesh = new THREE.Mesh(mergeColorParts(roofParts), sharedMat);
  roofMesh.castShadow = true;
  roofGroup.add(roofMesh);
  root.add(roofGroup);

  // Hinged Swinging Front Door
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-doorW / 2, 0.12, hd - 0.14);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x623d20, roughness: 0.84 });
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.08, 2.34, 0.14), doorMat);
  doorLeaf.position.set((doorW - 0.08) / 2, 1.17, 0);
  doorLeaf.castShadow = true;
  doorPivot.add(doorLeaf);
  root.add(doorPivot);

  const cos = Math.cos(rotY), sin = Math.sin(rotY);
  const toWorld = (lx, lz) => ({ x: x + lx * cos + lz * sin, z: z - lx * sin + lz * cos });
  const backW = toWorld(0, -hd + 0.15);
  const leftW = toWorld(-hw + 0.15, 0);
  const rightW = toWorld(hw - 0.15, 0);
  const frontLW = toWorld(-hw + sideW / 2, hd - 0.15);
  const frontRW = toWorld(hw - sideW / 2, hd - 0.15);
  const doorWorld = toWorld(0, hd + 0.15);

  collision.addOrientedBox(backW.x, backW.z, w + 0.55, 0.68, rotY, tagPrefix + '_back', 'home_hollows');
  collision.addOrientedBox(leftW.x, leftW.z, 0.68, d + 0.55, rotY, tagPrefix + '_left', 'home_hollows');
  collision.addOrientedBox(rightW.x, rightW.z, 0.68, d + 0.55, rotY, tagPrefix + '_right', 'home_hollows');
  collision.addOrientedBox(frontLW.x, frontLW.z, sideW + 0.35, 0.68, rotY, tagPrefix + '_fl', 'home_hollows');
  collision.addOrientedBox(frontRW.x, frontRW.z, sideW + 0.35, 0.68, rotY, tagPrefix + '_fr', 'home_hollows');
  const doorCol = collision.addOrientedBox(doorWorld.x, doorWorld.z, doorW + 0.18, 0.62, rotY, tagPrefix + '_door', 'home_hollows');

  return {
    isOpen: false,
    openAmt: 0,
    roofGroup,
    doorWorld,
    toggle() {
      this.isOpen = !this.isOpen;
      doorCol.enabled = !this.isOpen;
      return this.isOpen;
    },
    update(dt, heroPos) {
      const target = this.isOpen ? 1 : 0;
      this.openAmt += (target - this.openAmt) * Math.min(1, dt * 8.0);
      doorPivot.rotation.y = -this.openAmt * 1.75;
      if (heroPos) {
        const dx = heroPos.x - x, dz = heroPos.z - z;
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        const inside = Math.abs(lx) < hw - 0.15 && Math.abs(lz) < hd - 0.15;
        roofGroup.visible = !(inside || (this.isOpen && Math.hypot(heroPos.x - doorWorld.x, heroPos.z - doorWorld.z) < 4.5));
      }
    }
  };
}

export function buildVillageAndRavine(scene, collision, getHeight) {
  const villageGroup = new THREE.Group();
  scene.add(villageGroup);
  const vc = LANDMARKS.homeHollows;
  const vy = getHeight(vc.x, vc.z);

  const plazaMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.14 });
  const plazaParts = [
    // Central Stone Fountain at (36, 198)
    { geom: new THREE.CylinderGeometry(2.35, 2.55, 0.72, 12), color: 0x8a877e, pos: [vc.x, vy + 0.36, vc.z] },
    { geom: new THREE.CylinderGeometry(2.05, 2.05, 0.14, 12), color: 0x3ba4cc, pos: [vc.x, vy + 0.68, vc.z] },
    { geom: new THREE.CylinderGeometry(0.45, 0.58, 1.85, 8), color: 0x99958c, pos: [vc.x, vy + 1.25, vc.z] },
    { geom: new THREE.CylinderGeometry(0.95, 0.55, 0.28, 10), color: 0x9b978d, pos: [vc.x, vy + 2.15, vc.z] },
    // 3 Street Lantern Posts
    { geom: new THREE.CylinderGeometry(0.10, 0.13, 3.2, 6), color: 0x3b332c, pos: [31.5, vy + 1.6, 202.5] },
    { geom: new THREE.SphereGeometry(0.22, 6, 5), color: 0xffe494, pos: [31.5, vy + 3.25, 202.5] },
    { geom: new THREE.CylinderGeometry(0.10, 0.13, 3.2, 6), color: 0x3b332c, pos: [41.0, vy + 1.6, 202.5] },
    { geom: new THREE.SphereGeometry(0.22, 6, 5), color: 0xffe494, pos: [41.0, vy + 3.25, 202.5] },
    { geom: new THREE.CylinderGeometry(0.10, 0.13, 3.2, 6), color: 0x3b332c, pos: [36.0, vy + 1.6, 190.0] },
    { geom: new THREE.SphereGeometry(0.22, 6, 5), color: 0xffe494, pos: [36.0, vy + 3.25, 190.0] },
    // East Signpost ("Ridgeback Ravine & Eagle Ridge Pass ->")
    { geom: new THREE.BoxGeometry(0.20, 2.5, 0.20), color: 0x5c3c22, pos: [47.5, vy + 1.25, 206.5] },
    { geom: new THREE.BoxGeometry(1.55, 0.42, 0.12), color: 0xc9a366, pos: [48.1, vy + 2.05, 206.5] }
  ];
  const plazaMesh = new THREE.Mesh(mergeColorParts(plazaParts), plazaMat);
  plazaMesh.castShadow = true;
  plazaMesh.receiveShadow = true;
  villageGroup.add(plazaMesh);
  collision.addCircle(vc.x, vc.z, 2.55, 'village_fountain');

  // Building 1: Lucas's Trading Post / Apothecary (26.5, 193.5)
  const storeInterior = [
    { geom: new THREE.BoxGeometry(3.8, 1.02, 0.85), color: 0x7c532e, pos: [-0.8, 0.62, -0.55] },
    { geom: new THREE.BoxGeometry(6.8, 2.2, 0.55), color: 0x5c3b1e, pos: [0, 1.22, -2.55] },
    { geom: new THREE.CylinderGeometry(0.11, 0.13, 0.34, 6), color: 0xe63946, pos: [-2.2, 1.55, -2.42] },
    { geom: new THREE.CylinderGeometry(0.11, 0.13, 0.34, 6), color: 0x2ec4b6, pos: [-1.7, 1.55, -2.42] },
    { geom: new THREE.CylinderGeometry(0.11, 0.13, 0.34, 6), color: 0x4ea8de, pos: [-1.2, 1.55, -2.42] },
    { geom: new THREE.CylinderGeometry(0.11, 0.13, 0.34, 6), color: 0xe63946, pos: [-0.7, 1.55, -2.42] },
    { geom: new THREE.BoxGeometry(0.52, 0.24, 0.32), color: 0xd99b43, pos: [0.4, 1.50, -2.42] },
    { geom: new THREE.BoxGeometry(0.52, 0.24, 0.32), color: 0xd99b43, pos: [1.1, 1.50, -2.42] },
    { geom: new THREE.CylinderGeometry(0.14, 0.14, 0.30, 6), color: 0xf4a261, pos: [2.0, 1.52, -2.42] },
    { geom: new THREE.CylinderGeometry(0.14, 0.14, 0.30, 6), color: 0xe9c46a, pos: [2.4, 1.52, -2.42] },
    { geom: new THREE.BoxGeometry(0.46, 0.22, 0.28), color: 0xd99b43, pos: [-1.4, 1.24, -0.55] },
    { geom: new THREE.CylinderGeometry(0.10, 0.12, 0.30, 6), color: 0x2ec4b6, pos: [-0.4, 1.28, -0.55] },
    { geom: new THREE.BoxGeometry(0.95, 0.85, 0.95), color: 0x8d6239, pos: [3.2, 0.54, 0.4] },
    { geom: new THREE.CylinderGeometry(0.42, 0.46, 0.92, 8), color: 0x704825, pos: [3.2, 0.58, 1.55] },
    { geom: new THREE.SphereGeometry(0.14, 6, 5), color: 0xd62828, pos: [3.1, 1.06, 1.50] },
    { geom: new THREE.SphereGeometry(0.14, 6, 5), color: 0xd62828, pos: [3.3, 1.06, 1.62] }
  ];
  const storeDoor = buildWalkableShopBuilding(
    villageGroup, collision, LANDMARKS.villageStore,
    getHeight(LANDMARKS.villageStore.x, LANDMARKS.villageStore.z),
    storeInterior, 0xe8d9be, 0x3b6e52, 'village_store'
  );

  // Building 2: Ben's Village Smithy / Armory (45.5, 194.0)
  const smithyInterior = [
    { geom: new THREE.BoxGeometry(2.4, 1.25, 1.6), color: 0x5c5b59, pos: [-2.6, 0.74, -2.0] },
    { geom: new THREE.BoxGeometry(1.5, 0.28, 1.0), color: 0xff6b24, pos: [-2.6, 1.38, -1.95] },
    { geom: new THREE.BoxGeometry(0.9, 0.22, 0.65), color: 0xffc845, pos: [-2.6, 1.48, -1.95] },
    { geom: new THREE.BoxGeometry(1.4, 1.8, 1.1), color: 0x4f4e4c, pos: [-2.6, 2.25, -2.2] },
    { geom: new THREE.CylinderGeometry(0.42, 0.48, 0.68, 8), color: 0x5e3e22, pos: [-0.2, 0.46, -0.4] },
    { geom: new THREE.BoxGeometry(0.96, 0.36, 0.46), color: 0x3d444d, pos: [-0.2, 0.96, -0.4] },
    { geom: new THREE.ConeGeometry(0.18, 0.42, 5), color: 0x4c5560, pos: [0.42, 1.02, -0.4], rot: [0, 0, -Math.PI / 2] },
    { geom: new THREE.CylinderGeometry(0.42, 0.46, 0.88, 8), color: 0x624022, pos: [-1.6, 0.56, 0.6] },
    { geom: new THREE.CylinderGeometry(0.36, 0.36, 0.08, 8), color: 0x3b8fb8, pos: [-1.6, 0.98, 0.6] },
    { geom: new THREE.BoxGeometry(2.8, 1.85, 0.45), color: 0x5c3b1e, pos: [2.1, 1.04, -2.55] },
    { geom: new THREE.BoxGeometry(0.10, 1.25, 0.04), color: 0xe2eaf2, pos: [1.3, 1.22, -2.28] },
    { geom: new THREE.BoxGeometry(0.34, 0.06, 0.06), color: 0xf2c64f, pos: [1.3, 0.78, -2.28] },
    { geom: new THREE.BoxGeometry(0.12, 1.38, 0.04), color: 0xeef5fc, pos: [2.1, 1.28, -2.28] },
    { geom: new THREE.BoxGeometry(0.40, 0.06, 0.06), color: 0xf2c64f, pos: [2.1, 0.78, -2.28] },
    { geom: new THREE.BoxGeometry(0.10, 1.18, 0.04), color: 0xd0dae4, pos: [2.9, 1.18, -2.28] },
    { geom: new THREE.BoxGeometry(0.55, 1.7, 2.6), color: 0x5c3b1e, pos: [3.6, 0.96, 0.2] },
    { geom: new THREE.CylinderGeometry(0.38, 0.38, 0.08, 10), color: 0x2a4b7c, pos: [3.28, 1.22, -0.4], rot: [0, 0, Math.PI / 2] },
    { geom: new THREE.CylinderGeometry(0.38, 0.38, 0.08, 10), color: 0x8a582e, pos: [3.28, 1.22, 0.65], rot: [0, 0, Math.PI / 2] },
    { geom: new THREE.SphereGeometry(0.20, 8, 6), color: 0xc2ccd6, pos: [3.45, 1.94, 0.12] }
  ];
  const smithyDoor = buildWalkableShopBuilding(
    villageGroup, collision, LANDMARKS.villageSmithy,
    getHeight(LANDMARKS.villageSmithy.x, LANDMARKS.villageSmithy.z),
    smithyInterior, 0xc9c2b6, 0x6e352c, 'village_smithy'
  );

  // ---- Rich exterior detail for Lucas's Trading Post & Ben's Smithy (half-timber, stone plinths,
  // leaded windows with shutters & flower boxes, awnings, signs, props) + village cottages ----
  const chimneys = [];
  {
    const stY = getHeight(LANDMARKS.villageStore.x, LANDMARKS.villageStore.z);
    const smY = getHeight(LANDMARKS.villageSmithy.x, LANDMARKS.villageSmithy.z);
    const stFr = { ...LANDMARKS.villageStore, y: stY };
    const smFr = { ...LANDMARKS.villageSmithy, y: smY };
    villageGroup.add(detailShopExterior(null, stFr, 'store'));
    villageGroup.add(detailShopExterior(null, smFr, 'smithy'));
    const stRoof = detailShopRoof(storeDoor.roofGroup, stFr, 'store');
    const smRoof = detailShopRoof(smithyDoor.roofGroup, smFr, 'smithy');
    const l2w = (fr, lx, lz) => { const c = Math.cos(fr.rotY), sn = Math.sin(fr.rotY); return { x: fr.x + lx * c + lz * sn, z: fr.z - lx * sn + lz * c }; };
    for (const [fr, rr] of [[stFr, stRoof], [smFr, smRoof]]) {
      const p = l2w(fr, rr.chimneyLocal.x, rr.chimneyLocal.z);
      chimneys.push({ x: p.x, y: fr.y + rr.chimneyLocal.y, z: p.z });
    }
    // Hanging signs on wrought-iron brackets beside each door
    const placeSign = (fr, text, opts) => {
      const hd = fr.d / 2;
      const sign = makeSignMesh(text, 1.55, 0.52, opts);
      const lx = 1.8 / 2 + 0.55, lz = hd + 0.62;
      const p = l2w(fr, lx, lz);
      sign.position.set(p.x, fr.y + 1.92, p.z);
      sign.rotation.y = fr.rotY;
      villageGroup.add(sign);
      // little chains
    };
    placeSign(stFr, 'TRADING POST', { bg: '#3d5a3a', fg: '#f6e7b4' });
    placeSign(smFr, "BEN'S FORGE", { bg: '#4a2a22', fg: '#f2d28a' });

  }

  // Gentle chimney smoke wisps (1 instanced draw call for all chimneys)
  let smokeMesh = null;
  const smokeData = [];
  if (chimneys.length) {
    const puffGeo = new THREE.SphereGeometry(0.34, 6, 5);
    const puffMat = new THREE.MeshBasicMaterial({ color: 0xf1ece2, transparent: true, opacity: 0.38, depthWrite: false });
    smokeMesh = new THREE.InstancedMesh(puffGeo, puffMat, chimneys.length * 4);
    smokeMesh.frustumCulled = false;
    for (let i = 0; i < chimneys.length; i++) for (let k = 0; k < 4; k++) smokeData.push({ c: chimneys[i], phase: k / 4 });
    villageGroup.add(smokeMesh);
  }
  const _sm = new THREE.Object3D();

  // Ridgeback Ravine Barricade + Eagle Ridge Pass Scree Boulders
  const ravineGroup = new THREE.Group();
  scene.add(ravineGroup);
  const bp = LANDMARKS.murphyBarricade;
  const by = getHeight(bp.x, bp.z);

  const barGroup = new THREE.Group();
  barGroup.position.set(bp.x, by, bp.z);
  const logMat = new THREE.MeshStandardMaterial({ color: 0x664324, roughness: 0.92 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc4a162, roughness: 0.95 });
  for (const [ly, lz, rx] of [[0.35, -0.2, 0.08], [0.85, 0.15, -0.10], [1.28, -0.05, 0.14]]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 4.2, 7), logMat);
    log.position.set(0, ly, lz);
    log.rotation.x = Math.PI / 2 + rx;
    log.castShadow = true;
    barGroup.add(log);
  }
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.35, 0.62), ropeMat);
  tie.position.set(0, 0.72, 0);
  barGroup.add(tie);
  ravineGroup.add(barGroup);
  const barCollider = collision.addBox(bp.x, bp.z, 1.1, 4.2, 'murphy_barricade');

  const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90 });
  const passParts = [];
  for (const [rx, rz, sc] of [
    [77.5, 206.0, 2.2], [78.5, 218.0, 2.4], [83.5, 205.5, 2.6], [84.5, 218.5, 2.5],
    [91.5, 208.0, 2.8], [91.5, 216.0, 2.8]
  ]) {
    passParts.push({
      geom: new THREE.DodecahedronGeometry(0.95 * sc, 0),
      color: 0x76787a,
      pos: [rx, getHeight(rx, rz) + 0.55 * sc, rz]
    });
  }
  const oy = getHeight(88.5, 212.0);
  passParts.push(
    { geom: new THREE.BoxGeometry(0.22, 2.6, 0.22), color: 0x5c3c22, pos: [88.5, oy + 1.3, 212.0] },
    { geom: new THREE.BoxGeometry(1.6, 0.44, 0.14), color: 0xd6b16a, pos: [88.5, oy + 2.15, 212.0] }
  );
  const passMesh = new THREE.Mesh(mergeColorParts(passParts), rockMat);
  passMesh.castShadow = true;
  passMesh.receiveShadow = true;
  ravineGroup.add(passMesh);

  function setMurphyBarricadeBroken(broken) {
    barGroup.visible = !broken;
    if (barCollider) barCollider.enabled = !broken;
  }

  function update(dt, heroPos) {
    if (heroPos) {
      const dVil = Math.hypot(heroPos.x - vc.x, heroPos.z - vc.z);
      villageGroup.visible = dVil < 74;
      const dRav = Math.hypot(heroPos.x - bp.x, heroPos.z - bp.z);
      ravineGroup.visible = dRav < 68;
    }
    if (villageGroup.visible) {
      storeDoor.update(dt, heroPos);
      smithyDoor.update(dt, heroPos);
    }
    if (villageGroup.visible && smokeMesh) {
      const t = performance.now() * 0.001;
      for (let i = 0; i < smokeData.length; i++) {
        const sd = smokeData[i];
        const u = (t * 0.16 + sd.phase) % 1;
        _sm.position.set(sd.c.x + Math.sin(u * 5 + i) * 0.25 + u * 0.5, sd.c.y + u * 2.4, sd.c.z + Math.cos(u * 4 + i) * 0.2);
        const sc = 0.45 + u * 1.3;
        _sm.scale.set(sc, sc, sc);
        _sm.updateMatrix();
        smokeMesh.setMatrixAt(i, _sm.matrix);
      }
      smokeMesh.instanceMatrix.needsUpdate = true;
    }
  }

  return {
    doors: { village_store: storeDoor, village_smithy: smithyDoor },
    setMurphyBarricadeBroken,
    update
  };
}
