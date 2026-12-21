// The Hawk — Custom Meshy 3D Red-Tailed Mountain Hawk (Soaring Companion + Dive Combat + Secret Reveals)
import * as THREE from '../vendor/three.module.js';
import * as SkeletonUtils from '../vendor/addons/SkeletonUtils.js';
import { LANDMARKS, HAWK_SECRETS } from './data.js?v=20261221b';

export function createHawkSystem(scene, getHeight, loadGLTF) {
  const hawkRoot = new THREE.Group();
  hawkRoot.userData.isCompanionRoot = true;
  const hawkBody = new THREE.Group();
  hawkRoot.add(hawkBody);
  hawkRoot.visible = false;
  scene.add(hawkRoot);

  if (loadGLTF) {
    loadGLTF('./assets/models/hawk_meshy.glb?v=20261221b').then((gltf) => {
      const model = SkeletonUtils.clone(gltf.scene);
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      // ~1.55m majestic mountain hawk wingspan, centered at origin, facing +Z
      const s = 1.55 / Math.max(0.01, size.x);
      model.scale.setScalar(s);
      model.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      box2.getCenter(center);
      model.position.set(-center.x, -center.y, -center.z);
      model.traverse((obj) => {
        if (obj.isMesh || obj.isSkinnedMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          obj.frustumCulled = false;
        }
      });
      hawkBody.add(model);
    }).catch((err) => console.warn('Failed to load hawk_meshy.glb:', err));
  }

  // Hunter's snare stump + rope coil + 1-draw-call alpine pine/crag vista at Eagle Ridge Peak
  const snareGroup = new THREE.Group();
  const sp = LANDMARKS.eagleRidgePeak;
  const sy = getHeight(sp.x, sp.z);
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.72, 9), new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.92 }));
  stump.position.set(sp.x, sy + 0.36, sp.z); stump.castShadow = true; snareGroup.add(stump);
  const snareRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 6, 14), new THREE.MeshStandardMaterial({ color: 0xc8a464, roughness: 0.88 }));
  snareRing.rotation.x = Math.PI * 0.5; snareRing.position.set(sp.x, sy + 0.78, sp.z); snareGroup.add(snareRing);

  const peakParts = [];
  const addP = (geom, hex, px, py, pz, ry = 0) => {
    const g = geom.index ? geom.toNonIndexed() : geom.clone();
    const mat = new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(mat);
    const cnt = g.attributes.position.count, col = new THREE.Color(hex), arr = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); g.computeVertexNormals(); peakParts.push(g);
  };
  for (const [px, pz] of [[98, 196], [103, 193], [112, 192], [118, 203], [114, 211], [100, 213], [95, 209]]) {
    const py = getHeight(px, pz);
    addP(new THREE.CylinderGeometry(0.18, 0.28, 1.8, 6), 0x5c3e26, px, py + 0.9, pz);
    addP(new THREE.ConeGeometry(1.5, 3.0, 7), 0x264b33, px, py + 2.8, pz);
    addP(new THREE.ConeGeometry(1.15, 2.5, 7), 0x315e3f, px, py + 4.3, pz);
    addP(new THREE.ConeGeometry(0.75, 1.9, 7), 0x3c6e4b, px, py + 5.5, pz);
  }
  for (const [cx, cz, sc] of [[109, 196, 1.8], [117, 195, 2.2], [105, 212, 1.6], [97, 200, 1.5]]) {
    const cy = getHeight(cx, cz);
    addP(new THREE.DodecahedronGeometry(sc, 0), 0x6f757a, cx, cy + sc * 0.45, cz, cx * 0.3);
  }
  let pt = 0; for (const g of peakParts) pt += g.attributes.position.count;
  const pp = new Float32Array(pt * 3), pn = new Float32Array(pt * 3), pc = new Float32Array(pt * 3);
  let poff = 0;
  for (const g of peakParts) { pp.set(g.attributes.position.array, poff); pn.set(g.attributes.normal.array, poff); pc.set(g.attributes.color.array, poff); poff += g.attributes.position.array.length; g.dispose(); }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  pGeo.setAttribute('normal', new THREE.BufferAttribute(pn, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const alpinePeakMesh = new THREE.Mesh(pGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90 }));
  alpinePeakMesh.castShadow = true; snareGroup.add(alpinePeakMesh);
  snareGroup.userData.isDynamicSceneGroup = true;
  snareGroup.userData.homeScene = 'ridgeback';
  snareGroup.visible = false;
  scene.add(snareGroup);

  // 2 Secret Treasure Chests (Smuggler's Cove beach chest is always visible & clear!)
  const secretMeshes = HAWK_SECRETS.map((sec) => {
    const alwaysVisible = sec.id === 'smuggler_cove_shrine';
    const g = new THREE.Group();
    g.userData.isDynamicSceneGroup = true;
    g.position.set(sec.x, getHeight(sec.x, sec.z), sec.z);
    const rockSeal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), new THREE.MeshStandardMaterial({ color: 0x626b6e, roughness: 0.94 }));
    rockSeal.scale.set(1.2, 0.7, 1.0); rockSeal.position.y = 0.42;
    rockSeal.visible = !alwaysVisible;
    g.add(rockSeal);

    const chestGroup = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x73421e, roughness: 0.72 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xe8c14e, roughness: 0.32, metalness: 0.68 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd75e, emissive: 0xb88618, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.8 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.48, 0.72), woodMat);
    base.position.y = 0.24; base.castShadow = true; base.receiveShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.11, 0.76), brassMat);
    band.position.y = 0.42;
    const coins = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.56), goldMat);
    coins.position.y = 0.44;
    // Hinged lid pivoting along back edge (z = -0.36)
    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 0.48, -0.36);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.22, 0.74), woodMat);
    lid.position.set(0, 0.11, 0.36); lid.castShadow = true;
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.18, 0.08), brassMat);
    clasp.position.set(0, 0.02, 0.74);
    lidGroup.add(lid, clasp);
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: 0xffe07d, emissive: 0xd99b26, emissiveIntensity: 0.85, roughness: 0.2 }));
    beacon.position.y = 1.28;
    chestGroup.add(base, band, coins, lidGroup, beacon);
    chestGroup.visible = alwaysVisible;
    g.add(chestGroup);
    g.visible = alwaysVisible;
    scene.add(g);
    return { sec, alwaysVisible, group: g, rockSeal, chestGroup, lidGroup, beacon };
  });

  const hawk = { x: sp.x, y: sy + 1.08, z: sp.z, yaw: 0, orbitAngle: 0, diveCooldown: 0, diveTimer: 0, diveTarget: null, mode: 'snared' };

  function update(dt, elapsed, heroPos, state, enemies, onCompanionKill, onHawkScreech, onSecretRevealed) {
    const rescued = !!(state.quest && state.quest.hawkRescued);
    snareRing.visible = !rescued;
    snareGroup.visible = Math.hypot(heroPos.x - sp.x, heroPos.z - sp.z) < 62;
    const revealedMap = state.secretsRevealed || {};
    const openedMap = state.secretsOpened || {};
    for (const item of secretMeshes) {
      const isRev = item.alwaysVisible || !!revealedMap[item.sec.id];
      const isOpen = !!openedMap[item.sec.id];
      item.group.visible = Math.hypot(heroPos.x - item.sec.x, heroPos.z - item.sec.z) < 55;
      item.rockSeal.visible = !isRev;
      item.chestGroup.visible = isRev;
      const targetLid = isOpen ? -1.18 : 0;
      item.lidGroup.rotation.x += (targetLid - item.lidGroup.rotation.x) * Math.min(1, dt * 8);
      item.beacon.visible = isRev && !isOpen;
      if (item.beacon.visible) { item.beacon.rotation.y = elapsed * 2.4; item.beacon.position.y = 1.25 + Math.sin(elapsed * 3.5) * 0.16; }
      if (rescued && state.activeCompanion === 'hawk' && !isRev) {
        if (Math.hypot(heroPos.x - item.sec.x, heroPos.z - item.sec.z) < 13.0) {
          if (!state.secretsRevealed) state.secretsRevealed = {};
          state.secretsRevealed[item.sec.id] = true;
          if (onHawkScreech) onHawkScreech();
          if (onSecretRevealed) onSecretRevealed(item.sec);
        }
      }
    }
    if (!rescued) {
      hawk.mode = 'snared'; hawk.x = sp.x; hawk.z = sp.z; hawk.y = sy + 1.08;
      hawkRoot.position.set(hawk.x, hawk.y + Math.sin(elapsed * 8.0) * 0.06, hawk.z);
      hawkRoot.rotation.set(0.1, Math.sin(elapsed * 2.2) * 0.35, Math.sin(elapsed * 12) * 0.14);
      hawkBody.scale.set(1, 0.92 + Math.abs(Math.sin(elapsed * 12)) * 0.18, 1);
      hawkRoot.visible = Math.hypot(heroPos.x - sp.x, heroPos.z - sp.z) < 62;
      return;
    }
    if (state.activeCompanion !== 'hawk') {
      hawk.mode = 'sanctuary';
      const sx = LANDMARKS.shanleeSanctuary.x - 4.2, sz = LANDMARKS.shanleeSanctuary.z - 2.2;
      hawkRoot.position.set(sx, getHeight(sx, sz) + 2.5 + Math.sin(elapsed * 2.1) * 0.15, sz);
      hawkRoot.rotation.set(0, 0.7, Math.sin(elapsed * 1.8) * 0.08);
      hawkBody.scale.set(1, 1, 1);
      hawkRoot.visible = Math.hypot(heroPos.x - sx, heroPos.z - sz) < 55;
      return;
    }
    hawkRoot.visible = true;
    if (hawk.diveCooldown > 0) hawk.diveCooldown -= dt;
    let targetEnemy = null;
    if (enemies && enemies.getAliveEnemies) {
      let bestD = 15.0;
      for (const e of enemies.getAliveEnemies()) {
        const d = Math.hypot(e.x - heroPos.x, e.z - heroPos.z);
        if (d < bestD) { bestD = d; targetEnemy = e; }
      }
    }
    if (targetEnemy && hawk.diveCooldown <= 0) {
      hawk.mode = 'swooping'; hawk.diveTarget = targetEnemy; hawk.diveTimer = 0.65; hawk.diveCooldown = 2.6;
      if (onHawkScreech) onHawkScreech();
    }
    if (hawk.diveTimer > 0 && hawk.diveTarget && hawk.diveTarget.alive !== false) {
      hawk.diveTimer -= dt;
      const tx = hawk.diveTarget.x, tz = hawk.diveTarget.z, ty = getHeight(tx, tz) + 1.15;
      hawk.x += (tx - hawk.x) * Math.min(1, dt * 8.5);
      hawk.z += (tz - hawk.z) * Math.min(1, dt * 8.5);
      hawk.y += (ty - hawk.y) * Math.min(1, dt * 8.5);
      hawk.yaw = Math.atan2(tx - hawk.x, tz - hawk.z);
      hawkRoot.position.set(hawk.x, hawk.y, hawk.z);
      hawkRoot.rotation.set(0.55, hawk.yaw, 0);
      hawkBody.scale.set(0.86, 1.05, 1.08);
      if (Math.hypot(tx - hawk.x, tz - hawk.z) < 1.35) {
        const res = enemies.damageEnemy ? enemies.damageEnemy(hawk.diveTarget, 16, hawk.x, hawk.z) : null;
        if (res && res.killed && onCompanionKill) onCompanionKill(hawk.diveTarget, res);
        hawk.diveTimer = 0; hawk.diveTarget = null;
      }
    } else {
      hawk.mode = 'soaring';
      hawk.orbitAngle += dt * 1.15;
      const tx = heroPos.x + Math.cos(hawk.orbitAngle) * 2.8;
      const tz = heroPos.z + Math.sin(hawk.orbitAngle) * 2.8;
      const ty = getHeight(heroPos.x, heroPos.z) + 2.75 + Math.sin(elapsed * 2.2) * 0.28;
      hawk.x += (tx - hawk.x) * Math.min(1, dt * 4.5);
      hawk.z += (tz - hawk.z) * Math.min(1, dt * 4.5);
      hawk.y += (ty - hawk.y) * Math.min(1, dt * 4.5);
      hawk.yaw = Math.atan2(-Math.sin(hawk.orbitAngle), Math.cos(hawk.orbitAngle));
      hawkRoot.position.set(hawk.x, hawk.y, hawk.z);
      hawkRoot.rotation.set(-0.08, hawk.yaw, 0.24 + Math.sin(elapsed * 2.4) * 0.12);
      hawkBody.scale.set(1, 0.90 + Math.sin(elapsed * 6.4) * 0.14, 1);
    }
  }

  return {
    update,
    getStatus: () => ({ x: +hawk.x.toFixed(2), y: +hawk.y.toFixed(2), z: +hawk.z.toFixed(2), mode: hawk.mode, visible: hawkRoot.visible })
  };
}