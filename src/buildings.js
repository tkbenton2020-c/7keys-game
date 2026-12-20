// Walkable Pour Farm Buildings (Farmhouse & East Barn)
// Real openable hinged doors, oriented perimeter wall colliders + dynamic door colliders,
// cozy low-poly merged interiors, and automatic roof cutaways when stepping inside.
import * as THREE from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';

function makeCanvasTex(size, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function createBuildingMaterials() {
  const plasterTex = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#eadcc2';
    ctx.fillRect(0, 0, s, s);
    let seed = 1337;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 650; i++) {
      const x = rnd() * s, y = rnd() * s, r = 6 + rnd() * 14;
      ctx.fillStyle = i % 2 ? 'rgba(176,148,112,0.08)' : 'rgba(255,250,236,0.11)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 2);

  const timberTex = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 48; i++) {
      const y = (i / 48) * s;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(34,20,10,0.28)' : 'rgba(128,88,52,0.16)';
      ctx.fillRect(0, y, s, 4);
    }
  }, 1, 1);

  const floorTex = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#9b6c3e';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const rh = s / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = r % 2 ? '#8f6236' : '#a67645';
      ctx.fillRect(0, r * rh, s, rh - 2);
      ctx.fillStyle = '#5a3a1d';
      ctx.fillRect(0, (r + 1) * rh - 2, s, 2);
      const split = ((r * 89) % (s - 40)) + 20;
      ctx.fillRect(split, r * rh, 2, rh);
    }
  }, 3, 3);

  const stoneTex = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#6f6c66';
    ctx.fillRect(0, 0, s, s);
    const rows = 6;
    const rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 28;
      for (let c = -1; c < 5; c++) {
        const shade = 104 + ((r * 19 + c * 31) & 31);
        ctx.fillStyle = `rgb(${shade},${shade - 4},${shade - 9})`;
        ctx.fillRect(c * 64 + off + 3, r * rh + 3, 58, rh - 6);
      }
    }
  }, 2, 2);

  const shingleTex = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#6e452b';
    ctx.fillRect(0, 0, s, s);
    const rows = 10;
    const rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 16;
      for (let c = -1; c < 9; c++) {
        const v = (r * 13 + c * 7) % 3;
        ctx.fillStyle = v === 0 ? '#7b4d30' : (v === 1 ? '#643d24' : '#58341e');
        ctx.fillRect(c * 32 + off + 1, r * rh + 1, 30, rh - 3);
      }
      ctx.fillStyle = 'rgba(22,12,6,0.32)';
      ctx.fillRect(0, (r + 1) * rh - 2, s, 2);
    }
  }, 3, 2);

  const barnTex = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#8b3727';
    ctx.fillRect(0, 0, s, s);
    const cols = 10;
    const cw = s / cols;
    for (let c = 0; c < cols; c++) {
      const v = c % 3;
      ctx.fillStyle = v === 0 ? '#933b2a' : (v === 1 ? '#833223' : '#7b2e20');
      ctx.fillRect(c * cw + 1, 0, cw - 2, s);
      ctx.fillStyle = '#471911';
      ctx.fillRect(c * cw, 0, 2, s);
    }
  }, 2, 1);

  const barnRoofTex = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#4e3b2e';
    ctx.fillRect(0, 0, s, s);
    const rows = 10;
    const rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 16;
      for (let c = -1; c < 9; c++) {
        ctx.fillStyle = (r + c) % 2 ? '#594435' : '#463428';
        ctx.fillRect(c * 32 + off + 1, r * rh + 1, 30, rh - 3);
      }
    }
  }, 3, 2);

  const rugTex = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#8e2d26';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#e5bc64';
    ctx.lineWidth = 14;
    ctx.strokeRect(18, 18, s - 36, s - 36);
    ctx.strokeStyle = '#f2e3c2';
    ctx.lineWidth = 6;
    ctx.strokeRect(38, 38, s - 76, s - 76);
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.moveTo(s / 2, 64); ctx.lineTo(s - 64, s / 2); ctx.lineTo(s / 2, s - 64); ctx.lineTo(64, s / 2);
    ctx.closePath();
    ctx.fill();
  }, 1, 1);

  const hayTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#d4a64a';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 180; i++) {
      const x = (i * 41) % s, y = (i * 67) % s;
      ctx.fillStyle = i % 2 ? '#e5be66' : '#b2832e';
      ctx.fillRect(x, y, 16, 2);
    }
  }, 2, 2);

  return {
    plaster:  new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.90, metalness: 0.02 }),
    timber:   new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.86, metalness: 0.04 }),
    floor:    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.84, metalness: 0.03 }),
    stone:    new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92, metalness: 0.04 }),
    shingle:  new THREE.MeshStandardMaterial({ map: shingleTex, roughness: 0.88, metalness: 0.03 }),
    barnWall: new THREE.MeshStandardMaterial({ map: barnTex, roughness: 0.88, metalness: 0.03 }),
    barnRoof: new THREE.MeshStandardMaterial({ map: barnRoofTex, roughness: 0.90, metalness: 0.03 }),
    barnFloor:new THREE.MeshStandardMaterial({ color: 0x6f5438, map: floorTex, roughness: 0.94, metalness: 0.02 }),
    rug:      new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95, metalness: 0.0 }),
    hay:      new THREE.MeshStandardMaterial({ map: hayTex, roughness: 0.95, metalness: 0.0 }),
    window:   new THREE.MeshStandardMaterial({ color: 0xffe09a, emissive: 0xffb347, emissiveIntensity: 0.55, roughness: 0.35 }),
    iron:     new THREE.MeshStandardMaterial({ color: 0x2c2b29, roughness: 0.55, metalness: 0.65 }),
    ember:    new THREE.MeshStandardMaterial({ color: 0xff6a1a, emissive: 0xff4d0a, emissiveIntensity: 1.5, roughness: 0.7 }),
    bread:    new THREE.MeshStandardMaterial({ color: 0xd99b4e, roughness: 0.85 })
  };
}

// Helper to accumulate BoxGeometry / CylinderGeometry into material buckets and merge into 1 Mesh per material!
function makeBucketBuilder() {
  const buckets = new Map();
  function addGeo(mat, geo, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat).push(g);
  }
  function addBox(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    addGeo(mat, g, x, y, z, rx, ry, rz);
    g.dispose();
  }
  function addCyl(mat, rt, rb, h, segs, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.CylinderGeometry(rt, rb, h, segs);
    addGeo(mat, g, x, y, z, rx, ry, rz);
    g.dispose();
  }
  function build(parent, castShadow = true, receiveShadow = true) {
    for (const [mat, list] of buckets.entries()) {
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      parent.add(mesh);
    }
  }
  return { addBox, addCyl, addGeo, build };
}

function localToWorld(cx, cz, rotY, lx, lz) {
  const c = Math.cos(rotY), s = Math.sin(rotY);
  return { x: cx + lx * c + lz * s, z: cz - lx * s + lz * c };
}

function worldToLocal(cx, cz, rotY, wx, wz) {
  const dx = wx - cx, dz = wz - cz;
  const c = Math.cos(rotY), s = Math.sin(rotY);
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}

// Triangular gable prism geometry along Z (centered at x=0, base at y=0, peak at y=h)
function makeGableGeo(width, height, depth) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function buildWalkableFarmhouse(scene, collision, landmark, chestMesh, mats) {
  const { x: cx, z: cz, w, d, rotY } = landmark;
  const hw = w / 2; // 4.5
  const hd = d / 2; // 3.4
  const wallH = 3.2;
  const wallT = 0.36;
  const doorW = 2.0;
  const doorH = 2.45;

  const root = new THREE.Group();
  root.position.set(cx, 0, cz);
  root.rotation.y = rotY;
  scene.add(root);

  const shellGroup = new THREE.Group();
  const roofGroup = new THREE.Group();
  root.add(shellGroup);
  root.add(roofGroup);

  const sb = makeBucketBuilder();
  const rb = makeBucketBuilder();

  // Floor + low stone foundation skirt + wooden front porch
  sb.addBox(mats.floor, w - 0.25, 0.08, d - 0.25, 0, 0.04, 0);
  sb.addBox(mats.floor, 4.4, 0.10, 1.55, 0, 0.05, hd + 0.72); // Porch deck
  sb.addBox(mats.stone, w + 0.18, 0.42, 0.44, 0, 0.21, -hd); // Back stone plinth
  sb.addBox(mats.stone, 0.44, 0.42, d + 0.18, -hw, 0.21, 0); // Left plinth
  sb.addBox(mats.stone, 0.44, 0.42, d + 0.18, hw, 0.21, 0);  // Right plinth

  // 4 Perimeter Walls with real 2.0m front doorway at X in [-1.0, +1.0], Z = +hd
  sb.addBox(mats.plaster, w, wallH, wallT, 0, wallH / 2, -hd);                    // Back wall
  sb.addBox(mats.plaster, wallT, wallH, d, -hw, wallH / 2, 0);                    // Left wall
  sb.addBox(mats.plaster, wallT, wallH, d, hw, wallH / 2, 0);                     // Right wall
  const segW = (w - doorW) / 2; // 3.5m
  sb.addBox(mats.plaster, segW, wallH, wallT, -(doorW / 2 + segW / 2), wallH / 2, hd); // Front-left
  sb.addBox(mats.plaster, segW, wallH, wallT, +(doorW / 2 + segW / 2), wallH / 2, hd); // Front-right
  sb.addBox(mats.plaster, doorW, wallH - doorH, wallT, 0, doorH + (wallH - doorH) / 2, hd); // Door lintel

  // Half-timber cottage framing (corner posts, doorway jambs, top/mid beams, porch posts)
  for (const sx of [-hw, hw]) {
    for (const sz of [-hd, hd]) {
      sb.addBox(mats.timber, 0.44, wallH + 0.08, 0.44, sx, wallH / 2, sz);
    }
  }
  sb.addBox(mats.timber, 0.22, doorH + 0.1, 0.46, -doorW / 2 - 0.04, doorH / 2, hd); // Left jamb
  sb.addBox(mats.timber, 0.22, doorH + 0.1, 0.46, +doorW / 2 + 0.04, doorH / 2, hd); // Right jamb
  sb.addBox(mats.timber, doorW + 0.34, 0.22, 0.48, 0, doorH + 0.08, hd);             // Door lintel beam
  sb.addBox(mats.timber, w + 0.16, 0.22, 0.44, 0, wallH - 0.08, hd);                 // Front top plate
  sb.addBox(mats.timber, w + 0.16, 0.22, 0.44, 0, wallH - 0.08, -hd);                // Back top plate
  sb.addBox(mats.timber, 0.22, 2.6, 0.22, -2.0, 1.3, hd + 1.32);                     // Porch left post
  sb.addBox(mats.timber, 0.22, 2.6, 0.22, +2.0, 1.3, hd + 1.32);                     // Porch right post

  // Glowing cottage front & side windows with timber frames
  for (const wx of [-2.75, 2.75]) {
    sb.addBox(mats.window, 1.25, 1.05, 0.42, wx, 1.65, hd);
    sb.addBox(mats.timber, 1.42, 0.12, 0.48, wx, 2.20, hd);
    sb.addBox(mats.timber, 1.42, 0.14, 0.50, wx, 1.10, hd);
    sb.addBox(mats.timber, 0.10, 1.05, 0.46, wx, 1.65, hd);
    sb.addBox(mats.timber, 1.25, 0.08, 0.46, wx, 1.65, hd);
  }
  for (const sx of [-hw, hw]) {
    sb.addBox(mats.window, 0.42, 1.05, 1.3, sx, 1.65, 0.1);
    sb.addBox(mats.timber, 0.48, 0.12, 1.45, sx, 2.20, 0.1);
    sb.addBox(mats.timber, 0.48, 0.12, 1.45, sx, 1.10, 0.1);
  }

  // ---- COZY FARMHOUSE INTERIOR ----
  // Stone hearth & fireplace against back-left wall (-1.8, -2.85)
  sb.addBox(mats.stone, 2.3, 2.5, 0.95, -1.8, 1.25, -hd + 0.55);
  sb.addBox(mats.timber, 2.5, 0.18, 1.08, -1.8, 2.05, -hd + 0.58); // Wooden mantel
  sb.addBox(mats.stone, 2.6, 0.14, 1.45, -1.8, 0.09, -hd + 0.78);  // Hearth apron
  sb.addBox(mats.ember, 1.05, 0.34, 0.45, -1.8, 0.30, -hd + 0.88); // Glowing fire bed
  sb.addCyl(mats.timber, 0.11, 0.11, 0.95, 6, -1.8, 0.34, -hd + 0.92, 0, 0, Math.PI / 2);

  // Woven crimson-gold hearth rug
  sb.addBox(mats.rug, 2.8, 0.03, 2.0, -1.6, 0.095, -0.55);

  // Rustic wooden dining table + 2 benches + bread & pitcher (+2.1, -0.2)
  sb.addBox(mats.timber, 1.85, 0.12, 1.05, 2.15, 0.84, -0.15); // Tabletop
  for (const lx of [1.35, 2.95]) {
    for (const lz of [-0.55, 0.25]) {
      sb.addBox(mats.timber, 0.12, 0.80, 0.12, lx, 0.40, lz);
    }
  }
  sb.addBox(mats.timber, 1.6, 0.10, 0.36, 2.15, 0.46, -0.95); // Back bench
  sb.addBox(mats.timber, 1.6, 0.10, 0.36, 2.15, 0.46, +0.65); // Front bench
  sb.addBox(mats.bread, 0.38, 0.16, 0.24, 1.85, 0.98, -0.15); // Bread loaf
  sb.addCyl(mats.stone, 0.10, 0.13, 0.28, 7, 2.45, 1.04, -0.25); // Clay pitcher
  sb.addCyl(mats.window, 0.10, 0.10, 0.24, 6, 2.18, 1.02, -0.05); // Warm table lantern

  // Kitchen cupboard along left wall (-3.95, +0.4)
  sb.addBox(mats.timber, 0.72, 1.95, 1.75, -hw + 0.56, 1.00, 0.45);
  sb.addBox(mats.bread, 0.26, 0.14, 0.42, -hw + 0.60, 2.04, 0.25);

  sb.build(shellGroup, true, true);

  // Place Ed & Leslie's Unlimited Storage Chest neatly inside by the right-back wall!
  if (chestMesh) {
    chestMesh.position.set(landmark.chestLocalX ?? 2.75, 0.08, landmark.chestLocalZ ?? -2.25);
    chestMesh.rotation.y = -0.35;
    shellGroup.add(chestMesh);
  }

  // ---- HINGED SWINGING FRONT DOOR ----
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-doorW / 2 + 0.04, 0.08, hd); // Hinged at left jamb
  const db = makeBucketBuilder();
  const dw = doorW - 0.08;
  db.addBox(mats.timber, dw, doorH - 0.06, 0.11, dw / 2, (doorH - 0.06) / 2, 0);
  // Decorative cross braces + iron strap hinges + ring handle
  db.addBox(mats.iron, dw - 0.16, 0.10, 0.14, dw / 2, 0.45, 0);
  db.addBox(mats.iron, dw - 0.16, 0.10, 0.14, dw / 2, doorH - 0.50, 0);
  db.addBox(mats.iron, 0.16, 0.16, 0.22, dw - 0.26, 1.12, 0);
  db.build(doorPivot, true, true);
  shellGroup.add(doorPivot);

  // ---- ROOF CUTAWAY GROUP (steep pitched shingle roof + gables + chimney + porch eaves) ----
  const ridgeH = 2.65;
  const slopeLen = Math.hypot(hd + 0.65, ridgeH);
  const slopeAng = Math.atan2(ridgeH, hd + 0.65);
  rb.addBox(mats.shingle, w + 0.9, 0.22, slopeLen, 0, wallH + ridgeH / 2 - 0.06, -(hd + 0.65) / 2, +slopeAng, 0, 0);
  rb.addBox(mats.shingle, w + 0.9, 0.22, slopeLen, 0, wallH + ridgeH / 2 - 0.06, +(hd + 0.65) / 2, -slopeAng, 0, 0);
  rb.addBox(mats.timber, w + 0.98, 0.24, 0.28, 0, wallH + ridgeH - 0.02, 0); // Ridge beam
  // Porch roof overhang
  rb.addBox(mats.shingle, 4.7, 0.16, 1.85, 0, 2.75, hd + 0.78, -0.22, 0, 0);
  // Left & Right triangular gable walls
  const gableL = makeGableGeo(d, ridgeH, 0.34);
  rb.addGeo(mats.plaster, gableL, -hw, wallH, 0, 0, Math.PI / 2, 0);
  gableL.dispose();
  const gableR = makeGableGeo(d, ridgeH, 0.34);
  rb.addGeo(mats.plaster, gableR, +hw, wallH, 0, 0, Math.PI / 2, 0);
  gableR.dispose();
  // Stone chimney rising above hearth
  rb.addBox(mats.stone, 1.05, 3.2, 1.05, -1.8, wallH + 1.8, -hd + 0.65);
  rb.addBox(mats.stone, 1.25, 0.22, 1.25, -1.8, wallH + 3.45, -hd + 0.65);
  rb.build(roofGroup, true, true);

  // Warm hearth PointLight inside
  const hearthLight = new THREE.PointLight(0xffae4a, 3.8, 15, 1.4);
  hearthLight.position.set(-1.6, 1.85, -1.2);
  shellGroup.add(hearthLight);

  // ---- ORIENTED PERIMETER WALL COLLIDERS + DYNAMIC DOOR COLLIDER ----
  const addLocalBox = (lx, lz, bw, bd, tag) => {
    const p = localToWorld(cx, cz, rotY, lx, lz);
    return collision.addOrientedBox(p.x, p.z, bw, bd, rotY, tag);
  };
  addLocalBox(0, -hd, w + 0.2, 0.55, 'farmhouse_wall');                      // Back
  addLocalBox(-hw, 0, 0.55, d + 0.2, 'farmhouse_wall');                      // Left
  addLocalBox(+hw, 0, 0.55, d + 0.2, 'farmhouse_wall');                      // Right
  addLocalBox(-(doorW / 2 + segW / 2), hd, segW, 0.55, 'farmhouse_wall');    // Front-left
  addLocalBox(+(doorW / 2 + segW / 2), hd, segW, 0.55, 'farmhouse_wall');    // Front-right
  // Interior furniture colliders (table + hearth + chest)
  addLocalBox(-1.8, -hd + 0.65, 2.2, 1.0, 'farmhouse_hearth');
  addLocalBox(2.15, -0.15, 1.8, 1.1, 'farmhouse_table');
  addLocalBox(2.75, -2.25, 1.25, 0.9, 'storage_chest');

  const doorCollider = addLocalBox(0, hd, doorW + 0.12, 0.48, 'farmhouse_door');

  const doorWorld = localToWorld(cx, cz, rotY, 0, hd);
  const chimneyWorld = localToWorld(cx, cz, rotY, -1.8, -hd + 0.65);

  const doorCtrl = {
    id: 'farmhouse',
    isOpen: false,
    angle: 0,
    targetAngle: 0,
    collider: doorCollider,
    roofGroup,
    doorWorld,
    chimneyWorld,
    toggle() {
      this.isOpen = !this.isOpen;
      this.targetAngle = this.isOpen ? 1.82 : 0; // Swings cleanly inward against left wall
      this.collider.enabled = !this.isOpen;
      return this.isOpen;
    },
    isHeroInside(hx, hz) {
      const lp = worldToLocal(cx, cz, rotY, hx, hz);
      return Math.abs(lp.x) < hw + 0.15 && Math.abs(lp.z) < hd + 0.15;
    },
    update(dt, elapsed, heroPos) {
      this.angle += (this.targetAngle - this.angle) * Math.min(1, dt * 8.5);
      doorPivot.rotation.y = this.angle;
      hearthLight.intensity = 3.6 + Math.sin(elapsed * 8.5) * 0.45 + Math.cos(elapsed * 13.0) * 0.2;
      if (heroPos) {
        const lp = worldToLocal(cx, cz, rotY, heroPos.x, heroPos.z);
        const inside = Math.abs(lp.x) < hw + 0.2 && Math.abs(lp.z) < hd + 0.2;
        const peeking = this.isOpen && Math.abs(lp.x) < 2.2 && lp.z >= hd - 0.3 && lp.z <= hd + 2.0;
        roofGroup.visible = !(inside || peeking);
      }
    }
  };

  return doorCtrl;
}

export function buildWalkableBarn(scene, collision, landmark, mats) {
  const { x: cx, z: cz, w, d, rotY } = landmark;
  const hw = w / 2; // 4.9
  const hd = d / 2; // 3.7
  const wallH = 3.6;
  const wallT = 0.36;
  const doorW = 2.8;
  const doorH = 2.82;

  const root = new THREE.Group();
  root.position.set(cx, 0, cz);
  root.rotation.y = rotY;
  scene.add(root);

  const shellGroup = new THREE.Group();
  const roofGroup = new THREE.Group();
  root.add(shellGroup);
  root.add(roofGroup);

  const sb = makeBucketBuilder();
  const rb = makeBucketBuilder();

  // Barn floor + stone foundation
  sb.addBox(mats.barnFloor, w - 0.25, 0.08, d - 0.25, 0, 0.04, 0);
  sb.addBox(mats.stone, w + 0.16, 0.34, 0.44, 0, 0.17, -hd);
  sb.addBox(mats.stone, 0.44, 0.34, d + 0.16, -hw, 0.17, 0);
  sb.addBox(mats.stone, 0.44, 0.34, d + 0.16, +hw, 0.17, 0);

  // 4 Perimeter Walls with wide 2.8m double doorway at X in [-1.4, +1.4], Z = +hd
  sb.addBox(mats.barnWall, w, wallH, wallT, 0, wallH / 2, -hd);
  sb.addBox(mats.barnWall, wallT, wallH, d, -hw, wallH / 2, 0);
  sb.addBox(mats.barnWall, wallT, wallH, d, +hw, wallH / 2, 0);
  const segW = (w - doorW) / 2; // 3.5m
  sb.addBox(mats.barnWall, segW, wallH, wallT, -(doorW / 2 + segW / 2), wallH / 2, hd);
  sb.addBox(mats.barnWall, segW, wallH, wallT, +(doorW / 2 + segW / 2), wallH / 2, hd);
  sb.addBox(mats.barnWall, doorW, wallH - doorH, wallT, 0, doorH + (wallH - doorH) / 2, hd);

  // Heavy timber corner posts, doorway framing, and interior support beams
  for (const sx of [-hw, hw]) {
    for (const sz of [-hd, 0, hd]) {
      sb.addBox(mats.timber, 0.44, wallH + 0.06, 0.44, sx, wallH / 2, sz);
    }
  }
  sb.addBox(mats.timber, 0.24, doorH + 0.1, 0.48, -doorW / 2 - 0.05, doorH / 2, hd);
  sb.addBox(mats.timber, 0.24, doorH + 0.1, 0.48, +doorW / 2 + 0.05, doorH / 2, hd);
  sb.addBox(mats.timber, doorW + 0.38, 0.24, 0.50, 0, doorH + 0.10, hd);

  // ---- COZY BARN INTERIOR (2 Wooden Stalls, Stacked Hay Bales, Hanging Lantern) ----
  // Left stall divider (-4.6..-1.6, Z = -0.7) and front rail
  sb.addBox(mats.timber, 0.16, 1.35, 2.7, -1.65, 0.72, -2.15);
  sb.addBox(mats.timber, 2.9, 0.14, 0.16, -3.15, 1.20, -0.82);
  sb.addBox(mats.timber, 2.9, 0.14, 0.16, -3.15, 0.65, -0.82);
  sb.addBox(mats.hay, 2.6, 0.12, 2.4, -3.15, 0.12, -2.20); // Straw bedding

  // Right stall divider (+1.6..+4.6, Z = -0.7) and front rail
  sb.addBox(mats.timber, 0.16, 1.35, 2.7, +1.65, 0.72, -2.15);
  sb.addBox(mats.timber, 2.9, 0.14, 0.16, +3.15, 1.20, -0.82);
  sb.addBox(mats.timber, 2.9, 0.14, 0.16, +3.15, 0.65, -0.82);
  sb.addBox(mats.hay, 2.6, 0.12, 2.4, +3.15, 0.12, -2.20); // Straw bedding

  // Stacked golden hay bales in back-left & front-left corners
  sb.addBox(mats.hay, 1.25, 0.72, 0.85, -3.65, 0.44, -2.65, 0, 0.08, 0);
  sb.addBox(mats.hay, 1.20, 0.72, 0.82, -2.45, 0.44, -2.75, 0, -0.12, 0);
  sb.addBox(mats.hay, 1.15, 0.68, 0.80, -3.15, 1.14, -2.70, 0, 0.15, 0);
  sb.addBox(mats.hay, 1.20, 0.70, 0.85, +3.55, 0.44, -2.60, 0, -0.10, 0);
  sb.addBox(mats.hay, 1.15, 0.68, 0.80, +3.45, 1.12, -2.65, 0, 0.14, 0);
  sb.addBox(mats.hay, 1.15, 0.68, 0.82, -3.80, 0.42, +2.35, 0, 0.25, 0);

  // Hanging interior lantern post on center-back beam
  sb.addBox(mats.iron, 0.12, 0.55, 0.12, 0, 2.85, -hd + 0.45);
  sb.addBox(mats.window, 0.28, 0.36, 0.28, 0, 2.45, -hd + 0.45);

  sb.build(shellGroup, true, true);

  // Subtle interior smoking-ember pile in back-right hay corner (clears when barn is doused!)
  const emberMesh = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.85), mats.ember);
  emberMesh.position.set(2.55, 0.24, -2.35);
  shellGroup.add(emberMesh);

  const barnLantern = new THREE.PointLight(0xffbb66, 2.6, 13, 1.5);
  barnLantern.position.set(0, 2.4, -0.5);
  shellGroup.add(barnLantern);

  // ---- DOUBLE HINGED SWINGING BARN DOORS ----
  const halfDoorW = doorW / 2 - 0.04; // 1.36m each
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-doorW / 2 + 0.02, 0.08, hd);
  {
    const lb = makeBucketBuilder();
    lb.addBox(mats.barnWall, halfDoorW, doorH - 0.06, 0.12, halfDoorW / 2, (doorH - 0.06) / 2, 0);
    // Classic barn door X-bracing & frame
    lb.addBox(mats.timber, halfDoorW, 0.14, 0.16, halfDoorW / 2, 0.16, 0);
    lb.addBox(mats.timber, halfDoorW, 0.14, 0.16, halfDoorW / 2, doorH - 0.22, 0);
    lb.addBox(mats.timber, halfDoorW, 0.12, 0.16, halfDoorW / 2, doorH / 2, 0);
    lb.addBox(mats.timber, 0.12, 1.55, 0.16, halfDoorW / 2, doorH * 0.28, 0, 0, 0, 0.62);
    lb.addBox(mats.timber, 0.12, 1.55, 0.16, halfDoorW / 2, doorH * 0.28, 0, 0, 0, -0.62);
    lb.addBox(mats.iron, 0.14, 0.22, 0.20, halfDoorW - 0.18, 1.25, 0);
    lb.build(leftDoorPivot, true, true);
  }
  shellGroup.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(+doorW / 2 - 0.02, 0.08, hd);
  {
    const rdb = makeBucketBuilder();
    rdb.addBox(mats.barnWall, halfDoorW, doorH - 0.06, 0.12, -halfDoorW / 2, (doorH - 0.06) / 2, 0);
    rdb.addBox(mats.timber, halfDoorW, 0.14, 0.16, -halfDoorW / 2, 0.16, 0);
    rdb.addBox(mats.timber, halfDoorW, 0.14, 0.16, -halfDoorW / 2, doorH - 0.22, 0);
    rdb.addBox(mats.timber, halfDoorW, 0.12, 0.16, -halfDoorW / 2, doorH / 2, 0);
    rdb.addBox(mats.timber, 0.12, 1.55, 0.16, -halfDoorW / 2, doorH * 0.28, 0, 0, 0, 0.62);
    rdb.addBox(mats.timber, 0.12, 1.55, 0.16, -halfDoorW / 2, doorH * 0.28, 0, 0, 0, -0.62);
    rdb.addBox(mats.iron, 0.14, 0.22, 0.20, -(halfDoorW - 0.18), 1.25, 0);
    rdb.build(rightDoorPivot, true, true);
  }
  shellGroup.add(rightDoorPivot);

  // ---- BARN ROOF CUTAWAY GROUP ----
  const ridgeH = 2.95;
  const slopeLen = Math.hypot(hd + 0.65, ridgeH);
  const slopeAng = Math.atan2(ridgeH, hd + 0.65);
  rb.addBox(mats.barnRoof, w + 0.9, 0.22, slopeLen, 0, wallH + ridgeH / 2 - 0.06, -(hd + 0.65) / 2, +slopeAng, 0, 0);
  rb.addBox(mats.barnRoof, w + 0.9, 0.22, slopeLen, 0, wallH + ridgeH / 2 - 0.06, +(hd + 0.65) / 2, -slopeAng, 0, 0);
  rb.addBox(mats.timber, w + 1.0, 0.26, 0.30, 0, wallH + ridgeH - 0.02, 0);
  const bGableL = makeGableGeo(d, ridgeH, 0.34);
  rb.addGeo(mats.barnWall, bGableL, -hw, wallH, 0, 0, Math.PI / 2, 0);
  bGableL.dispose();
  const bGableR = makeGableGeo(d, ridgeH, 0.34);
  rb.addGeo(mats.barnWall, bGableR, +hw, wallH, 0, 0, Math.PI / 2, 0);
  bGableR.dispose();
  rb.build(roofGroup, true, true);

  // ---- ORIENTED PERIMETER WALL COLLIDERS + DYNAMIC DOOR COLLIDER ----
  const addLocalBox = (lx, lz, bw, bd, tag) => {
    const p = localToWorld(cx, cz, rotY, lx, lz);
    return collision.addOrientedBox(p.x, p.z, bw, bd, rotY, tag);
  };
  addLocalBox(0, -hd, w + 0.2, 0.55, 'barn_wall');
  addLocalBox(-hw, 0, 0.55, d + 0.2, 'barn_wall');
  addLocalBox(+hw, 0, 0.55, d + 0.2, 'barn_wall');
  addLocalBox(-(doorW / 2 + segW / 2), hd, segW, 0.55, 'barn_wall');
  addLocalBox(+(doorW / 2 + segW / 2), hd, segW, 0.55, 'barn_wall');
  // Stall rails & hay colliders (leaves wide central aisle + front area cleanly walkable!)
  addLocalBox(-3.15, -2.1, 2.9, 2.6, 'barn_stall_left');
  addLocalBox(+3.15, -2.1, 2.9, 2.6, 'barn_stall_right');
  addLocalBox(-3.80, +2.35, 1.25, 0.9, 'barn_hay');

  const doorCollider = addLocalBox(0, hd, doorW + 0.14, 0.48, 'barn_door');
  const doorWorld = localToWorld(cx, cz, rotY, 0, hd);

  const barnCtrl = {
    id: 'barn',
    isOpen: false,
    angle: 0,
    targetAngle: 0,
    collider: doorCollider,
    roofGroup,
    doorWorld,
    toggle() {
      this.isOpen = !this.isOpen;
      this.targetAngle = this.isOpen ? 1.98 : 0; // Double doors swing wide outward!
      this.collider.enabled = !this.isOpen;
      return this.isOpen;
    },
    isHeroInside(hx, hz) {
      const lp = worldToLocal(cx, cz, rotY, hx, hz);
      return Math.abs(lp.x) < hw + 0.15 && Math.abs(lp.z) < hd + 0.15;
    },
    update(dt, elapsed, heroPos, barnSaved) {
      this.angle += (this.targetAngle - this.angle) * Math.min(1, dt * 8.0);
      leftDoorPivot.rotation.y = -this.angle;
      rightDoorPivot.rotation.y = +this.angle;
      emberMesh.visible = !barnSaved;
      barnLantern.intensity = barnSaved ? 2.6 : (3.4 + Math.sin(elapsed * 11.0) * 0.6);
      if (heroPos) {
        const lp = worldToLocal(cx, cz, rotY, heroPos.x, heroPos.z);
        const inside = Math.abs(lp.x) < hw + 0.2 && Math.abs(lp.z) < hd + 0.2;
        const peeking = this.isOpen && Math.abs(lp.x) < 2.6 && lp.z >= hd - 0.3 && lp.z <= hd + 2.2;
        roofGroup.visible = !(inside || peeking);
      }
    }
  };

  return barnCtrl;
}

export { createBuildingMaterials };
