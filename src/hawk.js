// The Hawk — Sculpted Feathered 3D Hawk Companion (Eagle Ridge Peak Rescue + Aerial Swoop Combat + Secret Location Reveal)
import * as THREE from '../vendor/three.module.js';
import { LANDMARKS, HAWK_SECRETS } from './data.js?v=20261220i';

function makeHawkFeatherTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#5a361a'); g.addColorStop(0.5, '#8c5a2b'); g.addColorStop(1, '#e8d9be');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  for (let y = 8; y < 256; y += 16) {
    for (let x = (y % 32 === 0 ? 8 : 0); x < 256; x += 20) {
      ctx.fillStyle = y > 155 ? 'rgba(84, 52, 24, 0.58)' : 'rgba(218, 178, 118, 0.34)';
      ctx.beginPath(); ctx.ellipse(x, y, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSculptedHawk() {
  const featherTex = makeHawkFeatherTex();
  const bodyMat = new THREE.MeshStandardMaterial({ map: featherTex, roughness: 0.72, metalness: 0.06, side: THREE.DoubleSide });
  const darkFeatherMat = new THREE.MeshStandardMaterial({ color: 0x5c381c, roughness: 0.76, side: THREE.DoubleSide });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xe6b53c, roughness: 0.38, metalness: 0.25 });
  const grp = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.01, -0.34), new THREE.Vector2(0.11, -0.22), new THREE.Vector2(0.17, -0.04),
    new THREE.Vector2(0.16, 0.14), new THREE.Vector2(0.12, 0.26), new THREE.Vector2(0.09, 0.36), new THREE.Vector2(0.02, 0.42)
  ];
  const bodyGeo = new THREE.LatheGeometry(pts, 12);
  bodyGeo.rotateX(Math.PI * 0.5);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.scale.set(0.95, 0.85, 1.0); bodyMesh.castShadow = true;
  grp.add(bodyMesh);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), darkFeatherMat);
  head.position.set(0, 0.06, 0.36); grp.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 7), beakMat);
  beak.rotation.x = Math.PI * 0.62; beak.position.set(0, 0.04, 0.48); grp.add(beak);
  const tailShape = new THREE.Shape();
  tailShape.moveTo(-0.06, 0); tailShape.lineTo(-0.22, -0.36); tailShape.quadraticCurveTo(0, -0.44, 0.22, -0.36); tailShape.lineTo(0.06, 0);
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.018, bevelEnabled: false });
  tailGeo.rotateX(Math.PI * 0.5);
  const tailMesh = new THREE.Mesh(tailGeo, darkFeatherMat);
  tailMesh.position.set(0, 0.02, -0.26); grp.add(tailMesh);
  function makeWing(side) {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.12); sh.quadraticCurveTo(side * 0.38, 0.22, side * 0.82, 0.05);
    sh.lineTo(side * 0.94, -0.08); sh.quadraticCurveTo(side * 0.55, -0.20, side * 0.22, -0.14); sh.lineTo(0, -0.12);
    const wGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
    wGeo.rotateX(Math.PI * 0.5);
    const wMesh = new THREE.Mesh(wGeo, bodyMat); wMesh.castShadow = true;
    const pivot = new THREE.Group(); pivot.position.set(side * 0.11, 0.05, 0.04); pivot.add(wMesh);
    return pivot;
  }
  const leftWing = makeWing(-1), rightWing = makeWing(1);
  grp.add(leftWing, rightWing);
  return { grp, leftWing, rightWing };
}

export function createHawkSystem(scene, getHeight) {
  const { grp: hawkRoot, leftWing, rightWing } = buildSculptedHawk();
  hawkRoot.scale.setScalar(1.38);
  hawkRoot.visible = false;
  scene.add(hawkRoot);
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
  const pineCoords = [[98, 196], [103, 193], [112, 192], [118, 203], [114, 211], [100, 213], [95, 209]];
  for (const [px, pz] of pineCoords) {
    const py = getHeight(px, pz);
    addP(new THREE.CylinderGeometry(0.18, 0.28, 1.8, 6), 0x5c3e26, px, py + 0.9, pz);
    addP(new THREE.ConeGeometry(1.5, 3.0, 7), 0x264b33, px, py + 2.8, pz);
    addP(new THREE.ConeGeometry(1.15, 2.5, 7), 0x315e3f, px, py + 4.3, pz);
    addP(new THREE.ConeGeometry(0.75, 1.9, 7), 0x3c6e4b, px, py + 5.5, pz);
  }
  const cragCoords = [[109, 196, 1.8], [117, 195, 2.2], [105, 212, 1.6], [97, 200, 1.5]];
  for (const [cx, cz, sc] of cragCoords) {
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
  snareGroup.visible = false;
  scene.add(snareGroup);

  const secretMeshes = HAWK_SECRETS.map((sec) => {
    const g = new THREE.Group();
    g.position.set(sec.x, getHeight(sec.x, sec.z), sec.z);
    const rockSeal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), new THREE.MeshStandardMaterial({ color: 0x626b6e, roughness: 0.94 }));
    rockSeal.scale.set(1.2, 0.7, 1.0); rockSeal.position.y = 0.42; g.add(rockSeal);
    const chestGroup = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.62), new THREE.MeshStandardMaterial({ color: 0x6d3f1d, roughness: 0.72 }));
    box.position.y = 0.28;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.14, 0.66), new THREE.MeshStandardMaterial({ color: 0xe6be4c, roughness: 0.34, metalness: 0.62 }));
    band.position.y = 0.46;
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: 0xffe07d, emissive: 0xd99b26, emissiveIntensity: 0.75, roughness: 0.2 }));
    beacon.position.y = 1.25;
    chestGroup.add(box, band, beacon); chestGroup.visible = false; g.add(chestGroup);
    g.visible = false;
    scene.add(g);
    return { sec, group: g, rockSeal, chestGroup, beacon };
  });

  const hawk = { x: sp.x, y: sy + 0.92, z: sp.z, yaw: 0, orbitAngle: 0, diveCooldown: 0, diveTimer: 0, diveTarget: null, mode: 'snared' };

  function update(dt, elapsed, heroPos, state, enemies, onCompanionKill, onHawkScreech, onSecretRevealed) {
    const rescued = !!(state.quest && state.quest.hawkRescued);
    snareRing.visible = !rescued;
    snareGroup.visible = Math.hypot(heroPos.x - sp.x, heroPos.z - sp.z) < 62;
    const revealedMap = state.secretsRevealed || {};
    const openedMap = state.secretsOpened || {};
    for (const item of secretMeshes) {
      const isRev = !!revealedMap[item.sec.id];
      const isOpen = !!openedMap[item.sec.id];
      item.group.visible = Math.hypot(heroPos.x - item.sec.x, heroPos.z - item.sec.z) < 42;
      item.rockSeal.visible = !isRev;
      item.chestGroup.visible = isRev;
      item.beacon.visible = isRev && !isOpen;
      if (item.beacon.visible) { item.beacon.rotation.y = elapsed * 2.4; item.beacon.position.y = 1.2 + Math.sin(elapsed * 3.5) * 0.16; }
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
      hawk.mode = 'snared'; hawk.x = sp.x; hawk.z = sp.z; hawk.y = sy + 0.92;
      hawkRoot.position.set(hawk.x, hawk.y, hawk.z);
      hawkRoot.rotation.set(0, Math.sin(elapsed * 2.2) * 0.4, 0);
      const flutter = Math.sin(elapsed * 14) * 0.42;
      leftWing.rotation.z = 0.25 + flutter; rightWing.rotation.z = -0.25 - flutter;
      hawkRoot.visible = Math.hypot(heroPos.x - sp.x, heroPos.z - sp.z) < 62;
      return;
    }
    if (state.activeCompanion !== 'hawk') {
      hawk.mode = 'sanctuary';
      const sx = LANDMARKS.shanleeSanctuary.x - 4.2, sz = LANDMARKS.shanleeSanctuary.z - 2.2;
      hawkRoot.position.set(sx, getHeight(sx, sz) + 2.4 + Math.sin(elapsed * 2.1) * 0.15, sz);
      hawkRoot.rotation.set(0, 0.7, 0);
      leftWing.rotation.z = 0.12 + Math.sin(elapsed * 3) * 0.08;
      rightWing.rotation.z = -0.12 - Math.sin(elapsed * 3) * 0.08;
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
      leftWing.rotation.z = -0.35; rightWing.rotation.z = 0.35;
      if (Math.hypot(tx - hawk.x, tz - hawk.z) < 1.35) {
        const res = enemies.damageEnemy ? enemies.damageEnemy(hawk.diveTarget, 16, hawk.x, hawk.z) : null;
        if (res && res.killed && onCompanionKill) onCompanionKill(hawk.diveTarget, res);
        hawk.diveTimer = 0; hawk.diveTarget = null;
      }
    } else {
      hawk.mode = 'soaring';
      hawk.orbitAngle += dt * 1.15;
      const tx = heroPos.x + Math.cos(hawk.orbitAngle) * 3.2;
      const tz = heroPos.z + Math.sin(hawk.orbitAngle) * 3.2;
      const ty = getHeight(heroPos.x, heroPos.z) + 2.85 + Math.sin(elapsed * 2.2) * 0.35;
      hawk.x += (tx - hawk.x) * Math.min(1, dt * 4.5);
      hawk.z += (tz - hawk.z) * Math.min(1, dt * 4.5);
      hawk.y += (ty - hawk.y) * Math.min(1, dt * 4.5);
      hawk.yaw = Math.atan2(-Math.sin(hawk.orbitAngle), Math.cos(hawk.orbitAngle));
      const flap = Math.sin(elapsed * 7.2) * 0.38;
      leftWing.rotation.z = flap; rightWing.rotation.z = -flap;
    }
    hawkRoot.position.set(hawk.x, hawk.y, hawk.z);
    hawkRoot.rotation.set(hawk.diveTimer > 0 ? 0.35 : 0, hawk.yaw, 0);
  }

  return {
    update,
    getStatus: () => ({ x: +hawk.x.toFixed(2), y: +hawk.y.toFixed(2), z: +hawk.z.toFixed(2), mode: hawk.mode, visible: hawkRoot.visible })
  };
}