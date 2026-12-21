import { LANDMARKS } from './data.js?v=20261220l';
// Overland Destinations & Landmarks:
// 1. Pour Farm Cove / Ocean Shore (west of Pour Farm: shimmering ocean, white foam, wooden fishing dock, bobbing rowboat, driftwood)
// 2. Hogback Road Trailhead Archway & Roadside Mileposts
// 3. Aaron's Training Yard (south end of Hogback Road: militia fence, pavilion, weapon rack, south signpost, 3 interactive whacking straw dummies!)
import * as THREE from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';

function makeColorBuilder(mat) {
  const list = [];
  const cTmp = new THREE.Color();
  function push(geo, hex, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    cTmp.setHex(hex);
    const n = g.attributes.position.count;
    const cols = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      cols[i * 3] = cTmp.r;
      cols[i * 3 + 1] = cTmp.g;
      cols[i * 3 + 2] = cTmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    list.push(g);
  }
  function box(hex, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    push(g, hex, x, y, z, rx, ry, rz);
    g.dispose();
  }
  function cyl(hex, rt, rb, h, segs, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.CylinderGeometry(rt, rb, h, segs);
    push(g, hex, x, y, z, rx, ry, rz);
    g.dispose();
  }
  function build(parent, castShadow = true, receiveShadow = true) {
    if (!list.length) return null;
    const merged = mergeGeometries(list, false);
    for (const g of list) g.dispose();
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  }
  return { box, cyl, build };
}

function makeOceanTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, '#0f5d7a');
  g.addColorStop(0.55, '#19829e');
  g.addColorStop(0.88, '#38b2c4');
  g.addColorStop(1.0, '#d8f4f8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle sunlit wave ripples
  ctx.strokeStyle = 'rgba(220,248,255,0.28)';
  ctx.lineWidth = 3;
  for (let y = 12; y < 256; y += 22) {
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const wy = y + Math.sin(x * 0.09 + y * 0.3) * 4;
      if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  return tex;
}

export function buildOverlandZones(scene, collision, getHeight, breakables) {
  const sharedMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.07 });

  // =========================================================================
  // 1. POUR FARM COVE / OCEAN SHORE (West of Pour Farm, x = -54..-112)
  // =========================================================================
  const coveGroup = new THREE.Group();
  scene.add(coveGroup);

  const oceanTex = makeOceanTexture();
  const oceanGeo = new THREE.PlaneGeometry(54, 150, 12, 24);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshStandardMaterial({
    map: oceanTex,
    roughness: 0.22,
    metalness: 0.14,
    transparent: true,
    opacity: 0.90
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(-93, -0.28, 24);
  oceanMesh.receiveShadow = true;
  coveGroup.add(oceanMesh);

  // White surf foam strip gently lapping along the beach edge (x ~ -66.5)
  const foamGeo = new THREE.PlaneGeometry(3.2, 130);
  foamGeo.rotateX(-Math.PI / 2);
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xeafaff, transparent: true, opacity: 0.55, depthWrite: false });
  const foamMesh = new THREE.Mesh(foamGeo, foamMat);
  foamMesh.position.set(-66.8, -0.20, 24);
  coveGroup.add(foamMesh);

  // Merged Cove Wooden Fishing Pier, Driftwood, Coastal Rocks & Dock Lantern (1 draw call!)
  const cb = makeColorBuilder(sharedMat);
  const dockZ = 24.0;
  // Wooden pier extending from x=-60 out over the water to x=-73
  for (let px = -60.5; px >= -72.5; px -= 2.4) {
    cb.cyl(0x523620, 0.14, 0.16, 1.8, 7, px, -0.25, dockZ - 1.25);
    cb.cyl(0x523620, 0.14, 0.16, 1.8, 7, px, -0.25, dockZ + 1.25);
  }
  for (let px = -59.5; px >= -72.8; px -= 0.55) {
    cb.box(px % 1.1 === 0 ? 0x8a603a : 0x7a5330, 0.48, 0.10, 2.85, px, 0.56, dockZ);
  }
  // Pier mooring bollards + lantern post at end of dock
  cb.cyl(0x4a2f1a, 0.14, 0.15, 0.72, 7, -72.2, 0.92, dockZ - 1.15);
  cb.cyl(0x4a2f1a, 0.14, 0.15, 0.72, 7, -72.2, 0.92, dockZ + 1.15);
  cb.box(0x4a2f1a, 0.14, 2.35, 0.14, -61.2, 1.72, dockZ - 1.32);
  cb.box(0x302e2c, 0.45, 0.08, 0.08, -61.0, 2.82, dockZ - 1.32);
  cb.box(0xffd278, 0.24, 0.30, 0.24, -60.8, 2.62, dockZ - 1.32);

  // Weathered driftwood logs & coastal tidepool rocks along beach
  cb.cyl(0x8e7c64, 0.18, 0.24, 3.8, 7, -61.5, getHeight(-61.5, 13.5) + 0.15, 13.5, 0, 0.4, Math.PI / 2);
  cb.cyl(0x7c6b56, 0.15, 0.20, 3.1, 7, -62.2, getHeight(-62.2, 34.5) + 0.14, 34.5, 0, -0.5, Math.PI / 2);
  cb.cyl(0x6c6e6b, 0.85, 1.15, 0.95, 7, -64.5, -0.05, 8.5);
  cb.cyl(0x5c605e, 1.05, 1.35, 1.15, 7, -65.2, 0.02, 38.5);
  cb.build(coveGroup, true, true);

  // Moored wooden rowboat gently bobbing beside the pier (1 draw call)
  const boatGroup = new THREE.Group();
  boatGroup.position.set(-70.5, -0.18, dockZ + 3.1);
  const bb = makeColorBuilder(sharedMat);
  bb.box(0x7c4b28, 3.0, 0.12, 1.25, 0, 0.08, 0);
  bb.box(0x8c5630, 3.1, 0.48, 0.10, 0, 0.32, -0.62);
  bb.box(0x8c5630, 3.1, 0.48, 0.10, 0, 0.32, +0.62);
  bb.box(0x6e4020, 0.14, 0.48, 1.24, -1.52, 0.32, 0);
  bb.box(0x6e4020, 0.14, 0.48, 1.24, +1.52, 0.32, 0);
  bb.box(0x9a653c, 0.32, 0.08, 1.16, 0, 0.40, 0); // Rowing bench
  bb.build(boatGroup, true, true);
  coveGroup.add(boatGroup);

  // =========================================================================
  // 2. HOGBACK ROAD TRAILHEAD ARCHWAY & ROADSIDE MILEPOSTS (1 draw call!)
  // =========================================================================
  const roadPropsGroup = new THREE.Group();
  scene.add(roadPropsGroup);
  const rb = makeColorBuilder(sharedMat);

  // South Pour Farm Gate Archway at (8.5, 29.0) — inviting visual entrance to Hogback Road!
  const gy = getHeight(8.5, 29.0);
  rb.cyl(0x5a3a22, 0.22, 0.26, 3.8, 7, 5.2, gy + 1.9, 29.0);
  rb.cyl(0x5a3a22, 0.22, 0.26, 3.8, 7, 11.8, gy + 1.9, 29.0);
  rb.box(0x6c4628, 7.6, 0.34, 0.36, 8.5, gy + 3.65, 29.0);
  rb.box(0xd8c298, 2.8, 0.52, 0.10, 8.5, gy + 3.25, 29.0); // Timber trail sign board
  collision.addCircle(5.2, 29.0, 0.45, 'gate_post');
  collision.addCircle(11.8, 29.0, 0.45, 'gate_post');

  // Wooden mileposts & directional road signs guiding along Hogback Woods (natural cues, NO rings!)
  const mileposts = [
    { x: 13.5, z: 39.5, ry: -0.35 },
    { x: 24.8, z: 58.0, ry: -0.20 },
    { x: 24.5, z: 82.0, ry: 0.45 },
    { x: 11.5, z: 102.5, ry: 0.25 },
    // Coastal path signpost west of pond
    { x: -34.0, z: 22.0, ry: 1.50 }
  ];
  for (const mp of mileposts) {
    const my = getHeight(mp.x, mp.z);
    rb.cyl(0x5c3c24, 0.10, 0.12, 2.1, 6, mp.x, my + 1.05, mp.z);
    rb.box(0xc8aa78, 0.95, 0.26, 0.08, mp.x, my + 1.82, mp.z, 0, mp.ry, 0);
    rb.box(0xffcc6e, 0.18, 0.24, 0.18, mp.x + Math.sin(mp.ry) * 0.32, my + 1.48, mp.z + Math.cos(mp.ry) * 0.32);
    collision.addCircle(mp.x, mp.z, 0.35, 'milepost');
  }
  rb.build(roadPropsGroup, true, true);

  // =========================================================================
  // 3. AARON'S TRAINING YARD (x = 4, z = 120, plateau y ~ 0.6)
  // =========================================================================
  const yardGroup = new THREE.Group();
  scene.add(yardGroup);
  const yc = { x: 4.0, z: 120.0 };
  const yy = getHeight(yc.x, yc.z);
  const yb = makeColorBuilder(sharedMat);

  // Perimeter rustic timber militia fence around the 24m x 20m yard (open North entrance + open South exit)
  const addRail = (x, z, rotY, addCol = true) => {
    const ry = getHeight(x, z);
    const horiz = Math.abs(Math.sin(rotY)) < 0.5;
    yb.cyl(0x583820, 0.11, 0.13, 1.35, 6, x - (horiz ? 1.15 : 0), ry + 0.66, z - (horiz ? 0 : 1.15));
    yb.cyl(0x583820, 0.11, 0.13, 1.35, 6, x + (horiz ? 1.15 : 0), ry + 0.66, z + (horiz ? 0 : 1.15));
    yb.box(0x7c5432, horiz ? 2.5 : 0.12, 0.14, horiz ? 0.12 : 2.5, x, ry + 1.02, z);
    yb.box(0x7c5432, horiz ? 2.5 : 0.12, 0.14, horiz ? 0.12 : 2.5, x, ry + 0.52, z);
    if (addCol) collision.addBox(x, z, horiz ? 2.5 : 0.45, horiz ? 0.45 : 2.5, 'yard_fence');
  };
  // North fence (leave wide 6m entrance centered at x = 4..8)
  for (const fx of [-6.0, -3.5, -1.0, 10.5, 13.0, 15.5]) addRail(fx, 110.2, 0);
  // South fence (leave 4.5m exit road toward Shanlee's Sanctuary & Home Hollows)
  for (const fx of [-6.0, -3.5, -1.0, 9.5, 12.0, 14.5]) addRail(fx, 129.8, 0);
  // West & East fences
  for (let fz = 111.8; fz <= 128.2; fz += 2.6) {
    addRail(-7.5, fz, Math.PI / 2);
    addRail(16.8, fz, Math.PI / 2);
  }

  // Militia Pavilion / Awning + Weapon & Practice Stick Rack (east side of yard behind Aaron)
  const px = 12.6, pz = 117.0;
  for (const dx of [-2.2, 2.2]) {
    for (const dz of [-2.6, 2.6]) {
      yb.box(0x52341c, 0.22, 3.1, 0.22, px + dx, yy + 1.55, pz + dz);
    }
  }
  yb.box(0x783828, 5.2, 0.18, 6.0, px, yy + 3.15, pz, 0, 0, -0.14); // Sloped crimson-timber roof
  // Weapon & Practice Stick Rack + Wooden Round Shields
  yb.box(0x633e22, 0.35, 1.45, 2.6, px - 1.1, yy + 0.72, pz - 0.5);
  for (let i = 0; i < 4; i++) {
    yb.cyl(0xb0844a, 0.035, 0.035, 1.65, 6, px - 1.25, yy + 0.92, pz - 1.35 + i * 0.55, 0, 0, 0.18); // Practice sticks
  }
  yb.cyl(0x8a582e, 0.38, 0.38, 0.08, 10, px - 1.28, yy + 0.85, pz + 1.25, 0, 0, Math.PI / 2); // Wooden shield
  yb.cyl(0x3a3b3e, 0.12, 0.12, 0.10, 8,  px - 1.30, yy + 0.85, pz + 1.25, 0, 0, Math.PI / 2); // Iron boss
  collision.addBox(px, pz, 4.4, 5.2, 'yard_pavilion');

  // Campfire stone ring & glowing brazier near center-west
  const bx = -3.8, bz = 123.5;
  yb.cyl(0x5c5c58, 0.78, 0.88, 0.34, 8, bx, yy + 0.17, bz);
  yb.cyl(0xff6b1c, 0.42, 0.52, 0.24, 7, bx, yy + 0.32, bz);
  collision.addCircle(bx, bz, 0.9, 'yard_fire');

  // South Exit Road Signpost pointing to Shanlee's Sanctuary & Home Hollows Village!
  const sx = 8.4, sz = 130.6;
  yb.cyl(0x52341c, 0.12, 0.14, 2.4, 6, sx, yy + 1.2, sz);
  yb.box(0xd8bd8a, 1.35, 0.32, 0.08, sx - 0.35, yy + 2.05, sz, 0, 0.35, 0);
  yb.box(0xd8bd8a, 1.35, 0.32, 0.08, sx + 0.35, yy + 1.65, sz, 0, -0.35, 0);
  collision.addCircle(sx, sz, 0.4, 'south_signpost');

  yb.build(yardGroup, true, true);

  // ---- 3 INTERACTIVE STRAW TRAINING DUMMIES (WHACKABLE WITH 3-HIT COMBO!) ----
  const dummyDefs = [
    { x: -1.5, z: 117.5, ry: 0.25 },
    { x: 2.2,  z: 115.8, ry: 0.05 },
    { x: 5.8,  z: 117.5, ry: -0.25 }
  ];
  const dummies = [];
  for (let i = 0; i < dummyDefs.length; i++) {
    const def = dummyDefs[i];
    const dy = getHeight(def.x, def.z);
    const pivot = new THREE.Group();
    pivot.position.set(def.x, dy, def.z);
    pivot.rotation.y = def.ry;

    const db = makeColorBuilder(sharedMat);
    db.cyl(0x5c3c22, 0.08, 0.10, 1.85, 6, 0, 0.92, 0);          // Central oak post
    db.box(0x5c3c22, 1.18, 0.10, 0.10, 0, 1.38, 0);             // Crossbar arms
    db.cyl(0xd8b054, 0.28, 0.32, 0.82, 8, 0, 1.15, 0);          // Stuffed straw torso
    db.cyl(0x8e2a24, 0.30, 0.30, 0.16, 8, 0, 1.18, 0);          // Crimson painted target band
    db.cyl(0xd8b054, 0.20, 0.22, 0.36, 8, 0, 1.76, 0);          // Straw head
    db.cyl(0x4b4e54, 0.24, 0.25, 0.16, 8, 0, 1.94, 0);          // Practice iron helm cap
    db.build(pivot, true, true);
    yardGroup.add(pivot);

    collision.addCircle(def.x, def.z, 0.55, 'training_dummy');
    dummies.push({
      id: 'dummy_' + i,
      x: def.x,
      y: dy,
      z: def.z,
      pivot,
      wobble: 0,
      wobbleVel: 0,
      wobbleDirX: 0,
      wobbleDirZ: 1
    });
  }

  function checkDummyHit(heroX, heroZ, heroYaw, comboStep = 0) {
    const reach = comboStep === 2 ? 2.75 : 2.45;
    const fwdX = Math.sin(heroYaw);
    const fwdZ = Math.cos(heroYaw);
    let hits = 0;
    for (const d of dummies) {
      const dx = d.x - heroX;
      const dz = d.z - heroZ;
      const dist = Math.hypot(dx, dz);
      if (dist > reach) continue;
      const dot = dist > 0.05 ? (dx * fwdX + dz * fwdZ) / dist : 1;
      if (dot < -0.15) continue;
      d.wobbleVel = comboStep === 2 ? 12.0 : 8.5;
      d.wobbleDirX = dx / Math.max(0.1, dist);
      d.wobbleDirZ = dz / Math.max(0.1, dist);
      if (breakables) breakables.spawnBurst(d.x, d.y + 1.15, d.z, 'straw', 10);
      hits++;
    }
    return hits;
  }


  // =========================================================================
  // 4. BRACKEN HOLLOW — MAGGIE'S WOODEN TRAP-CAGE (-18.5, 164.5)
  // =========================================================================
  const brackenGroup = new THREE.Group();
  scene.add(brackenGroup);
  const cagePos = LANDMARKS.maggieCage || { x: -18.5, z: 164.5 };
  const cageY = getHeight(cagePos.x, cagePos.z);
  const cageGroup = new THREE.Group();
  cageGroup.position.set(cagePos.x, cageY, cagePos.z);
  const cageWoodMat = new THREE.MeshStandardMaterial({ color: 0x6c4827, roughness: 0.88 });
  const cageIronMat = new THREE.MeshStandardMaterial({ color: 0x454c54, roughness: 0.55, metalness: 0.45 });
  // Base + top frame + corner posts + slatted bars
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.10, 1.75), cageWoodMat);
  cBase.position.y = 0.05; cageGroup.add(cBase);
  const cTop = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 1.82), cageWoodMat);
  cTop.position.y = 1.38; cTop.castShadow = true; cageGroup.add(cTop);
  for (const [px, pz] of [[-0.80, -0.80], [0.80, -0.80], [-0.80, 0.80], [0.80, 0.80]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 0.14), cageWoodMat);
    post.position.set(px, 0.69, pz); post.castShadow = true; cageGroup.add(post);
  }
  for (let i = -2; i <= 2; i++) {
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.30, 5), cageIronMat);
    b1.position.set(i * 0.28, 0.69, 0.80); cageGroup.add(b1);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.30, 5), cageIronMat);
    b2.position.set(i * 0.28, 0.69, -0.80); cageGroup.add(b2);
  }
  brackenGroup.add(cageGroup);
  const cageCollider = collision.addCircle(cagePos.x, cagePos.z, 1.05, 'maggie_cage');

  // =========================================================================
  // 5. SHANLEE'S ANIMAL SANCTUARY & COMPANION STORE (-36, 198)
  // =========================================================================
  const sanctuaryGroup = new THREE.Group();
  scene.add(sanctuaryGroup);
  const sc = LANDMARKS.shanleeSanctuary || { x: -36.0, z: 198.0 };
  const scY = getHeight(sc.x, sc.z);

  const sanctWoodMat = new THREE.MeshStandardMaterial({ color: 0x77512e, roughness: 0.88 });
  const sanctRoofMat = new THREE.MeshStandardMaterial({ color: 0x456847, roughness: 0.82 });
  const sanctHayMat = new THREE.MeshStandardMaterial({ color: 0xc9a84f, roughness: 0.94 });
  const sanctWaterMat = new THREE.MeshStandardMaterial({ color: 0x3b8fb8, roughness: 0.2, metalness: 0.1 });
  const sanctGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });

  // Timber paddock fence around Shanlee's Sanctuary (-48..-24, 188..209) with open north entrance (-39..-33)
  const addFenceRun = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    const my = getHeight(mx, mz);
    const ang = Math.atan2(x2 - x1, z2 - z1);
    const rail1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, len), sanctWoodMat);
    rail1.position.set(mx, my + 0.92, mz); rail1.rotation.y = ang; rail1.castShadow = true;
    const rail2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, len), sanctWoodMat);
    rail2.position.set(mx, my + 0.48, mz); rail2.rotation.y = ang;
    sanctuaryGroup.add(rail1, rail2);
    const steps = Math.max(2, Math.round(len / 3.2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t, pz = z1 + (z2 - z1) * t;
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.28, 0.22), sanctWoodMat);
      p.position.set(px, getHeight(px, pz) + 0.64, pz); p.castShadow = true;
      sanctuaryGroup.add(p);
    }
  };
  addFenceRun(-48, 188, -39.5, 188);
  addFenceRun(-32.5, 188, -24, 188);
  addFenceRun(-48, 188, -48, 208);
  addFenceRun(-24, 188, -24, 208);
  addFenceRun(-48, 208, -24, 208);
  collision.addBox(-48, 198, 0.8, 20, 'sanctuary_fence_w');
  collision.addBox(-24, 198, 0.8, 20, 'sanctuary_fence_e');
  collision.addBox(-36, 208, 24, 0.8, 'sanctuary_fence_s');

  // Entrance archway ("SHANLEE'S SANCTUARY")
  const archL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), sanctWoodMat);
  archL.position.set(-39.5, scY + 1.6, 188); archL.castShadow = true;
  const archR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), sanctWoodMat);
  archR.position.set(-32.5, scY + 1.6, 188); archR.castShadow = true;
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.36, 0.38), sanctWoodMat);
  archBeam.position.set(-36.0, scY + 3.15, 188); archBeam.castShadow = true;
  sanctuaryGroup.add(archL, archR, archBeam);

  // Covered Companion Store Stall (-30.5, 200.5)
  const stall = new THREE.Group();
  stall.position.set(-30.5, getHeight(-30.5, 200.5), 200.5);
  for (const [px, pz] of [[-2.6, -1.8], [2.6, -1.8], [-2.6, 1.8], [2.6, 1.8]]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.1, 0.24), sanctWoodMat);
    sp.position.set(px, 1.55, pz); sp.castShadow = true; stall.add(sp);
  }
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.28, 4.6), sanctRoofMat);
  sRoof.position.set(0, 3.25, 0); sRoof.rotation.x = 0.09; sRoof.castShadow = true; stall.add(sRoof);
  const sCounter = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.05, 0.85), sanctWoodMat);
  sCounter.position.set(0, 0.52, -1.35); sCounter.castShadow = true; stall.add(sCounter);
  const sLantern = new THREE.Mesh(new THREE.SphereGeometry(0.20, 7, 6), sanctGlowMat);
  sLantern.position.set(-2.1, 2.55, -1.75); stall.add(sLantern);
  sanctuaryGroup.add(stall);
  collision.addBox(-30.5, 200.5, 5.4, 3.8, 'shanlee_stall');

  // Cozy animal paddock hay bales & water trough (-43, 202)
  for (const [hx, hz, ry] of [[-43.5, 203.0, 0.2], [-41.8, 204.2, -0.3], [-44.5, 200.8, 0.6]]) {
    const bale = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.95, 1.05), sanctHayMat);
    bale.position.set(hx, getHeight(hx, hz) + 0.47, hz); bale.rotation.y = ry; bale.castShadow = true;
    sanctuaryGroup.add(bale);
  }
  const sTrough = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.58, 0.95), sanctWoodMat);
  sTrough.position.set(-42.5, getHeight(-42.5, 195.5) + 0.29, 195.5);
  const sWater = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 0.72), sanctWaterMat);
  sWater.position.set(-42.5, getHeight(-42.5, 195.5) + 0.59, 195.5);
  sanctuaryGroup.add(sTrough, sWater);

  function setMaggieCageBroken(broken) {
    cageGroup.visible = !broken;
    if (cageCollider) cageCollider.enabled = !broken;
  }

  function update(dt, elapsed, heroPos) {
    // Distance culling so distant zones cost 0 draw calls & 0 tris!
    if (heroPos) {
      const dCove = Math.hypot(heroPos.x - (-64), heroPos.z - 24);
      coveGroup.visible = dCove < 68;
      const dYard = Math.hypot(heroPos.x - yc.x, heroPos.z - yc.z);
      yardGroup.visible = dYard < 64;
      const dBracken = Math.hypot(heroPos.x - cagePos.x, heroPos.z - cagePos.z);
      brackenGroup.visible = dBracken < 64;
      const dSanct = Math.hypot(heroPos.x - sc.x, heroPos.z - sc.z);
      sanctuaryGroup.visible = dSanct < 70;
    }

    // Gentle ocean surf & bobbing rowboat animation
    if (coveGroup.visible) {
      oceanMesh.position.y = -0.28 + Math.sin(elapsed * 1.4) * 0.04;
      foamMesh.position.x = -66.8 + Math.sin(elapsed * 1.7) * 0.55;
      foamMat.opacity = 0.42 + Math.sin(elapsed * 1.7) * 0.16;
      boatGroup.position.y = -0.18 + Math.sin(elapsed * 1.9) * 0.05;
      boatGroup.rotation.z = Math.sin(elapsed * 1.4) * 0.05;
      boatGroup.rotation.x = Math.cos(elapsed * 1.1) * 0.03;
    }

    // Spring-damper wobble physics on whacked training dummies
    if (yardGroup.visible) {
      for (const d of dummies) {
        if (Math.abs(d.wobble) > 0.001 || Math.abs(d.wobbleVel) > 0.001) {
          const force = -110 * d.wobble - 8.5 * d.wobbleVel;
          d.wobbleVel += force * dt;
          d.wobble += d.wobbleVel * dt;
          d.pivot.rotation.x = d.wobble * 0.55;
          d.pivot.rotation.z = -d.wobble * 0.25;
        }
      }
    }
  }

  return { checkDummyHit, setMaggieCageBroken, update, dummies };
}
