// Walkable Pour Farm Buildings (Farmhouse & East Barn)
// Real openable hinged doors, oriented perimeter wall colliders + dynamic door colliders,
// richly stocked lived-in interiors merged into vertex-colored BufferGeometries (1 draw call each!),
// and automatic roof cutaways when stepping inside.
import * as THREE from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';
import { upgradeMaterial, decorateFarmhouse, decorateBarn, getDetailMaterials } from './building_detail.js?v=20261221b';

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
    ctx.fillStyle = '#dfbc86';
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
    ctx.fillStyle = '#344759';
    ctx.fillRect(0, 0, s, s);
    const rows = 10;
    const rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 16;
      for (let c = -1; c < 9; c++) {
        const v = (r * 13 + c * 7) % 3;
        ctx.fillStyle = v === 0 ? '#526675' : (v === 1 ? '#415768' : '#334757');
        const x = c * 32 + off, y = r * rh;
        ctx.fillRect(x + 1, y + 1, 30, rh - 3);
        ctx.fillStyle = '#a2abb43e';
        ctx.fillRect(x + 2, y + 2, 28, 1);
        ctx.fillStyle = '#151a284c';
        ctx.fillRect(x + 2, y + rh - 4, 28, 2);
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

  const mats = {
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
    window:   new THREE.MeshStandardMaterial({ color: 0xffebb8, emissive: 0xffa830, emissiveIntensity: 1.45, roughness: 0.22 }),
    iron:     new THREE.MeshStandardMaterial({ color: 0x2c2b29, roughness: 0.55, metalness: 0.65 }),
    ember:    new THREE.MeshStandardMaterial({ color: 0xff6a1a, emissive: 0xff4d0a, emissiveIntensity: 1.5, roughness: 0.7 }),
    // Shared vertex-colored material so ALL stocked shelves, dishes, jars, books, tools & sacks = 1 draw call per building!
    decor:    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.76, metalness: 0.08 })
  };
  // Rich painterly textures + bump depth on the base building materials (no extra draw calls)
  upgradeMaterial(mats.plaster, 'plaster', 0.35);
  upgradeMaterial(mats.stone, 'stone', 0.9);
  upgradeMaterial(mats.shingle, 'shingle', 0.8);
  upgradeMaterial(mats.barnWall, 'barn', 0.7);
  upgradeMaterial(mats.barnRoof, 'shingle', 0.8);
  upgradeMaterial(mats.timber, 'timber', 0.5);
  mats.window.map = getDetailMaterials().raw.glass.map;
  mats.window.emissiveMap = mats.window.map;
  mats.window.needsUpdate = true;
  return mats;
}
function upgradeWindowTex() {
  return getDetailMaterials().raw.glass.map;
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

// Vertex-colored decor builder: merges 100+ colorful interior items into ONE SINGLE Mesh (1 draw call!)
function makeColorDecorBuilder(mat) {
  const list = [];
  const cTmp = new THREE.Color();
  function pushColored(geo, hex, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    cTmp.setHex(hex);
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    list.push(g);
  }
  function box(hex, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    pushColored(g, hex, x, y, z, rx, ry, rz);
    g.dispose();
  }
  function cyl(hex, rt, rb, h, segs, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.CylinderGeometry(rt, rb, h, segs);
    pushColored(g, hex, x, y, z, rx, ry, rz);
    g.dispose();
  }
  function build(parent, castShadow = true, receiveShadow = true) {
    if (!list.length) return null;
    const merged = mergeGeometries(list, false);
    for (const g of list) g.dispose();
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
        parent.add(mesh);
    return mesh;
  }
  return { box, cyl, build };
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



function mergeDescendantMeshes(container, skip = new Set()) {
  container.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(container.matrixWorld).invert();
  const buckets = new Map();
  const visit = (node, blocked) => {
    for (const child of node.children) {
      const stop = blocked || skip.has(child) || child === skipDoor(child);
      if (child.isMesh && !child.isInstancedMesh && !child.isSkinnedMesh && !blocked && !skip.has(child) && !Array.isArray(child.material)) {
        const mm = child.material;
        const key = [mm.map ? mm.map.uuid : 'nomap', mm.color ? mm.color.getHexString() : '', mm.vertexColors ? 1 : 0, mm.transparent ? 1 : 0, mm.type, child.castShadow ? 1 : 0, child.receiveShadow ? 1 : 0].join('|');
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(child);
      }
      if (child.children && child.children.length) visit(child, blocked || skip.has(child) || child.userData.noMerge);
    }
  };
  visit(container, false);
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const geos = [];
    for (const mesh of list) {
      mesh.updateWorldMatrix(true, false);
      let g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      const rel = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
      g.applyMatrix4(rel);
      for (const name of Object.keys(g.attributes)) {
        if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name);
      }
      geos.push(g);
    }
    const hasUv = geos.every(g => g.attributes.uv);
    const hasCol = geos.every(g => g.attributes.color);
    let bad = false;
    for (const g of geos) {
      if (!hasUv && g.attributes.uv) g.deleteAttribute('uv');
      if (!hasCol && g.attributes.color) g.deleteAttribute('color');
      if (hasUv && !g.attributes.uv) bad = true;
      if (hasCol && !g.attributes.color) bad = true;
    }
    if (bad) { geos.forEach(g => g.dispose()); continue; }
    const merged = mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    if (!merged) continue;
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const out = new THREE.Mesh(merged, list[0].material);
    out.castShadow = list[0].castShadow;
    out.receiveShadow = list[0].receiveShadow;
        for (const mesh of list) mesh.parent.remove(mesh);
    container.add(out);
  }
}
function skipDoor(child) { return null; }

// v=20261221b: merge static sibling meshes that share one material into a single draw call.
// Skips animated/toggled meshes (chest, barn embers, doors live under their own pivots).
function mergeStaticSiblings(group, skip = new Set()) {
  for (const child of [...group.children]) {
    if (child.isGroup || child.isObject3D && !child.isMesh && child.children.length) mergeStaticSiblings(child, skip);
  }
  const buckets = new Map();
  for (const child of group.children) {
    if (!child.isMesh || child.isInstancedMesh || child.isSkinnedMesh || skip.has(child)) continue;
    if (Array.isArray(child.material) || !child.material) continue;
    if (child.geometry.morphAttributes && Object.keys(child.geometry.morphAttributes).length) continue;
    const key = child.material.uuid + '|' + (child.castShadow ? 1 : 0) + '|' + (child.receiveShadow ? 1 : 0) + '|' + child.renderOrder;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(child);
  }
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const geos = [];
    for (const m of list) {
      m.updateMatrix();
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(m.matrix);
      for (const name of Object.keys(g.attributes)) {
        if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name);
      }
      geos.push(g);
    }
    const hasUv = geos.every(g => g.attributes.uv);
    const hasCol = geos.every(g => g.attributes.color);
    for (const g of geos) {
      if (!hasUv && g.attributes.uv) g.deleteAttribute('uv');
      if (!hasCol && g.attributes.color) g.deleteAttribute('color');
      if (hasUv && !g.attributes.uv) return;
    }
    const merged = mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, list[0].material);
    mesh.castShadow = list[0].castShadow;
    mesh.receiveShadow = list[0].receiveShadow;
    mesh.renderOrder = list[0].renderOrder;
    for (const m of list) { group.remove(m); m.geometry.dispose(); }
    group.add(mesh);
  }
}

export function buildWalkableFarmhouse(scene, collision, landmark, chestMesh, mats) {
  const { x: cx, z: cz, w, d, rotY } = landmark;
  const hw = w / 2; // 4.5
  const hd = d / 2; // 3.4
  const wallH = 3.2;
  const wallT = 0.36;
  const doorW = 2.7;
  const doorH = 2.45;

  const root = new THREE.Group();
  root.position.set(cx, 0, cz);
  root.rotation.y = rotY;
  scene.add(root);

  const shellGroup = new THREE.Group();
  const interiorGroup = new THREE.Group();
  const roofGroup = new THREE.Group();
  root.add(shellGroup);
  shellGroup.add(interiorGroup);
  root.add(roofGroup);

  const sb = makeBucketBuilder();
  const rb = makeBucketBuilder();

  // Floor + low stone foundation skirt + wooden front porch
  sb.addBox(mats.floor, w - 0.25, 0.08, d - 0.25, 0, 0.04, 0);
  sb.addBox(mats.floor, 4.4, 0.10, 1.55, 0, 0.05, hd + 0.72); // Porch deck
  sb.addBox(mats.stone, w + 0.18, 0.42, 0.44, 0, 0.21, -hd); // Back stone plinth
  sb.addBox(mats.stone, 0.44, 0.42, d + 0.18, -hw, 0.21, 0); // Left plinth
  sb.addBox(mats.stone, 0.44, 0.42, d + 0.18, hw, 0.21, 0);  // Right plinth

  // The stone lip is low enough to keep the existing level threshold.
  sb.addBox(mats.stone, 4.46, 0.10, 0.47, 0, 0.028, hd + 1.56);
  for (const side of [-1, 1]) {
    sb.addBox(mats.stone, 0.46, 0.28, 0.48, side * 2.02, 0.12, hd + 1.22);
    sb.addBox(mats.timber, 0.21, 2.47, 0.22, side * 2.02, 1.41, hd + 1.22);
    sb.addBox(mats.timber, 0.16, 0.83, 0.21, side * 1.78, 2.22, hd + 1.22, 0, 0, -side * 0.73);
  }
  sb.addBox(mats.timber, 4.6, 0.19, 0.23, 0, 2.59, hd + 1.22);

  // 4 Perimeter Walls with real 2.0m front doorway at X in [-1.0, +1.0], Z = +hd
  sb.addBox(mats.plaster, w, wallH, wallT, 0, wallH / 2, -hd);
  sb.addBox(mats.plaster, wallT, wallH, d, -hw, wallH / 2, 0);
  sb.addBox(mats.plaster, wallT, wallH, d, hw, wallH / 2, 0);
  const segW = (w - doorW) / 2; // 3.5m
  sb.addBox(mats.plaster, segW, wallH, wallT, -(doorW / 2 + segW / 2), wallH / 2, hd);
  sb.addBox(mats.plaster, segW, wallH, wallT, +(doorW / 2 + segW / 2), wallH / 2, hd);
  sb.addBox(mats.plaster, doorW, wallH - doorH, wallT, 0, doorH + (wallH - doorH) / 2, hd);

  // Half-timber cottage framing
  for (const sx of [-hw, hw]) {
    for (const sz of [-hd, hd]) {
      sb.addBox(mats.timber, 0.44, wallH + 0.08, 0.44, sx, wallH / 2, sz);
    }
  }
  sb.addBox(mats.timber, 0.22, doorH + 0.1, 0.46, -doorW / 2 - 0.04, doorH / 2, hd);
  sb.addBox(mats.timber, 0.22, doorH + 0.1, 0.46, +doorW / 2 + 0.04, doorH / 2, hd);
  sb.addBox(mats.timber, doorW + 0.34, 0.22, 0.48, 0, doorH + 0.08, hd);
  sb.addBox(mats.timber, w + 0.16, 0.22, 0.44, 0, wallH - 0.08, hd);
  sb.addBox(mats.timber, w + 0.16, 0.22, 0.44, 0, wallH - 0.08, -hd);
  sb.addBox(mats.timber, 0.22, 2.6, 0.22, -2.0, 1.3, hd + 1.32);
  sb.addBox(mats.timber, 0.22, 2.6, 0.22, +2.0, 1.3, hd + 1.32);

  // Glowing cottage front & side windows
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

  // Stone hearth & fireplace against back-left wall (-1.8, -2.85): lower firebox + stepped-back upper chimney so mantel ledge is open!
  sb.addBox(mats.stone, 2.3, 2.0, 0.95, -1.8, 1.00, -hd + 0.55);
  sb.addBox(mats.stone, 1.9, 1.15, 0.50, -1.8, 2.58, -hd + 0.34);
  sb.addBox(mats.timber, 2.5, 0.18, 1.16, -1.8, 2.05, -hd + 0.64); // Projecting wooden mantel
  sb.addBox(mats.stone, 2.6, 0.14, 1.45, -1.8, 0.09, -hd + 0.78);  // Hearth apron
  sb.addBox(mats.ember, 1.05, 0.34, 0.45, -1.8, 0.30, -hd + 0.88); // Glowing fire bed
  sb.addCyl(mats.timber, 0.11, 0.11, 0.95, 6, -1.8, 0.34, -hd + 0.92, 0, 0, Math.PI / 2);

  // Woven crimson-gold hearth rug
  sb.addBox(mats.rug, 2.8, 0.03, 2.0, -1.6, 0.095, -0.55);

  // Rustic wooden dining table (+2.15, -0.15)
  sb.addBox(mats.timber, 1.85, 0.12, 1.05, 2.15, 0.84, -0.15);
  for (const lx of [1.35, 2.95]) {
    for (const lz of [-0.55, 0.25]) {
      sb.addBox(mats.timber, 0.12, 0.80, 0.12, lx, 0.40, lz);
    }
  }
  // Glowing candle flames (table + mantel) merged cleanly into mats.window
  sb.addCyl(mats.window, 0.025, 0.04, 0.10, 5, 2.18, 1.15, -0.15);
  sb.addCyl(mats.window, 0.025, 0.04, 0.11, 5, -2.55, 2.53, -hd + 0.92);
  sb.addCyl(mats.window, 0.025, 0.04, 0.11, 5, -1.05, 2.53, -hd + 0.92);

  sb.build(shellGroup, true, true);

  // ---- STOCKED, LIVED-IN FARMHOUSE INTERIOR (ALL MERGED INTO 1 DRAW CALL!) ----
  const id = makeColorDecorBuilder(mats.decor);

  // 1. OPEN PANTRY CUPBOARD along left wall (-3.95, +0.55) with 3 visibly stocked shelves!
  const px = -hw + 0.52;
  const pz = 0.65;
  id.box(0x6b4426, 0.68, 2.25, 0.10, px, 1.16, pz - 0.96); // Left upright
  id.box(0x6b4426, 0.68, 2.25, 0.10, px, 1.16, pz + 0.96); // Right upright
  id.box(0x52321b, 0.08, 2.25, 1.92, px - 0.30, 1.16, pz); // Back panel
  id.box(0x7c502d, 0.70, 0.08, 2.00, px, 0.09, pz);        // Base
  id.box(0x7c502d, 0.66, 0.07, 1.90, px + 0.02, 0.68, pz); // Shelf 1
  id.box(0x7c502d, 0.66, 0.07, 1.90, px + 0.02, 1.28, pz); // Shelf 2
  id.box(0x7c502d, 0.66, 0.07, 1.90, px + 0.02, 1.84, pz); // Shelf 3
  id.box(0x6b4426, 0.74, 0.10, 2.04, px, 2.28, pz);        // Crown top

  // Shelf 1 (y=0.72): Stacked ceramic plates, bowls & stoneware crock
  for (let i = 0; i < 4; i++) {
    id.cyl(i % 2 ? 0xf2ebd9 : 0x4b749f, 0.17, 0.14, 0.032, 8, px + 0.06, 0.74 + i * 0.035, pz - 0.60);
  }
  id.cyl(0xe8dcc2, 0.16, 0.10, 0.11, 8, px + 0.08, 0.77, pz - 0.18); // Cream bowl
  id.cyl(0xc8643c, 0.14, 0.09, 0.10, 8, px + 0.08, 0.77, pz + 0.16); // Terracotta bowl
  id.cyl(0xd8c8a8, 0.15, 0.17, 0.34, 8, px + 0.06, 0.89, pz + 0.60); // Stoneware crock
  id.cyl(0x6b4426, 0.16, 0.16, 0.05, 8, px + 0.06, 1.07, pz + 0.60); // Crock lid

  // Shelf 2 (y=1.32): Honey jars, green preserve jars, & colorful spice bottles!
  id.cyl(0xe6a632, 0.10, 0.11, 0.24, 7, px + 0.06, 1.44, pz - 0.70); // Honey jar
  id.cyl(0xf0e4c8, 0.11, 0.11, 0.05, 7, px + 0.06, 1.57, pz - 0.70); // Cloth lid
  id.cyl(0x528f64, 0.09, 0.10, 0.26, 7, px + 0.08, 1.45, pz - 0.42); // Herb preserve jar
  id.cyl(0xb8423a, 0.09, 0.10, 0.23, 7, px + 0.06, 1.44, pz - 0.15); // Jam jar
  const spiceColors = [0xd4503a, 0xe8b838, 0x4c8c4a, 0x8f4d9e, 0xd47d3a];
  for (let i = 0; i < spiceColors.length; i++) {
    id.cyl(spiceColors[i], 0.045, 0.05, 0.18, 6, px + 0.10, 1.41, pz + 0.12 + i * 0.16);
    id.cyl(0x8c6239, 0.032, 0.032, 0.05, 6, px + 0.10, 1.52, pz + 0.12 + i * 0.16);
  }

  // Shelf 3 (y=1.88): Row of leather-bound books (crimson, navy, forest, tan) + ceramic pitcher!
  const bookColors = [0x8c2424, 0x24406b, 0x2d5a34, 0x9c6b30, 0x6b2c5e, 0x4a3828, 0xb54428];
  for (let i = 0; i < bookColors.length; i++) {
    const h = 0.26 + (i % 3) * 0.04;
    const tilt = i === bookColors.length - 1 ? 0.24 : 0;
    id.box(bookColors[i], 0.22, h, 0.075, px + 0.06, 1.88 + h / 2, pz - 0.72 + i * 0.11 + (tilt ? 0.05 : 0), tilt, 0, 0);
  }
  id.cyl(0xe6dbc4, 0.08, 0.12, 0.28, 7, px + 0.08, 2.02, pz + 0.52); // Ceramic pitcher

  // 2. WALL-MOUNTED SHELVES on back wall (+0.85, -hd+0.34) stocked with jars, bowls & books!
  for (const sy of [1.45, 2.02]) {
    id.box(0x704828, 1.75, 0.08, 0.34, 0.85, sy, -hd + 0.36);
    id.box(0x4e3018, 0.08, 0.20, 0.26, 0.15, sy - 0.12, -hd + 0.34);
    id.box(0x4e3018, 0.08, 0.20, 0.26, 1.55, sy - 0.12, -hd + 0.34);
  }
  id.cyl(0xd99634, 0.09, 0.10, 0.24, 7, 0.25, 1.61, -hd + 0.36);
  id.cyl(0x3f788c, 0.08, 0.09, 0.22, 7, 0.52, 1.60, -hd + 0.36);
  id.cyl(0xf0e6d2, 0.14, 0.10, 0.11, 7, 0.92, 1.55, -hd + 0.36);
  id.cyl(0xb54e36, 0.12, 0.09, 0.12, 7, 1.28, 1.55, -hd + 0.36);
  // Upper back-wall shelf: books & brass kettle
  id.box(0x7a2626, 0.08, 0.28, 0.20, 0.22, 2.20, -hd + 0.36);
  id.box(0x284a36, 0.08, 0.25, 0.20, 0.32, 2.18, -hd + 0.36);
  id.box(0x2a3f66, 0.08, 0.30, 0.20, 0.42, 2.21, -hd + 0.36);
  id.cyl(0xc89b40, 0.12, 0.15, 0.22, 7, 1.15, 2.17, -hd + 0.36);

  // 3. FOUR WOODEN CHAIRS around the dining table (+2.15, -0.15)
  const addChair = (cx0, cz0, dirZ) => {
    id.box(0x734928, 0.48, 0.07, 0.46, cx0, 0.48, cz0); // Seat
    for (const dx of [-0.19, 0.19]) {
      for (const dz of [-0.18, 0.18]) {
        id.box(0x57351c, 0.06, 0.44, 0.06, cx0 + dx, 0.24, cz0 + dz);
      }
      id.box(0x57351c, 0.06, 0.54, 0.06, cx0 + dx, 0.78, cz0 + dirZ * 0.20); // Backrest posts
    }
    id.box(0x734928, 0.46, 0.14, 0.05, cx0, 0.96, cz0 + dirZ * 0.20); // Top rail
    id.box(0x633e22, 0.42, 0.10, 0.04, cx0, 0.76, cz0 + dirZ * 0.20); // Mid rail
  };
  addChair(1.68, -0.84, -1);
  addChair(2.62, -0.84, -1);
  addChair(1.68, +0.54, +1);
  addChair(2.62, +0.54, +1);

  // 4. HEARTY DINING TABLE MEAL SETUP (y=0.90)
  id.box(0xd99645, 0.38, 0.16, 0.24, 1.72, 0.98, -0.18, 0, 0.18, 0); // Golden bread loaf
  id.cyl(0x302e2c, 0.18, 0.15, 0.18, 8, 2.52, 0.99, -0.22);          // Cast-iron stew pot
  id.cyl(0xb85828, 0.15, 0.15, 0.04, 8, 2.52, 1.08, -0.22);          // Hearty stew inside
  id.box(0x8c5c32, 0.03, 0.26, 0.04, 2.60, 1.15, -0.22, 0, 0, -0.35);// Wooden ladle
  for (const [mx, mz] of [[1.55, 0.16], [2.42, 0.18], [2.82, -0.05]]) {
    id.cyl(0x7a4e2a, 0.055, 0.06, 0.13, 7, mx, 0.97, mz);            // Wooden mugs
  }
  id.cyl(0xf0e8d4, 0.15, 0.13, 0.025, 8, 1.95, 0.92, +0.16);         // Ceramic dinner plate
  id.cyl(0xd4a644, 0.06, 0.08, 0.05, 7, 2.18, 0.93, -0.15);          // Brass candle holder
  id.cyl(0xf8f0dc, 0.035, 0.038, 0.16, 7, 2.18, 1.03, -0.15);        // Cream candle

  // 5. HEARTH MANTEL DECOR (-1.8, y=2.14, z=-hd+0.72): Framed family picture, candlesticks, iron kettle!
  // Framed family picture sitting prominently on the projecting mantel ledge!
  id.box(0x523118, 0.64, 0.50, 0.07, -1.80, 2.40, -hd + 0.88);       // Wood frame
  id.box(0xf0e4c8, 0.50, 0.38, 0.08, -1.80, 2.40, -hd + 0.89);       // Cream mat
  id.box(0x5d8aa8, 0.42, 0.28, 0.085, -1.80, 2.41, -hd + 0.895);     // Sky backdrop
  id.box(0x3a6b35, 0.42, 0.10, 0.088, -1.80, 2.32, -hd + 0.898);     // Meadow
  id.box(0x8c3c2e, 0.14, 0.12, 0.09, -1.86, 2.38, -hd + 0.90);       // Family house detail
  // Pair of brass candlesticks flanking frame on the mantel ledge
  for (const bx of [-2.55, -1.05]) {
    id.cyl(0xd4a43e, 0.06, 0.09, 0.18, 7, bx, 2.23, -hd + 0.92);
    id.cyl(0xf8f0dc, 0.036, 0.04, 0.19, 6, bx, 2.39, -hd + 0.92);
  }
  // Iron kettle hanging over the glowing hearth fire
  id.box(0x282726, 0.05, 0.62, 0.05, -1.80, 1.38, -hd + 0.86);       // Hanging iron chain/hook
  id.cyl(0x2a2928, 0.18, 0.22, 0.26, 8, -1.80, 0.96, -hd + 0.86);    // Black iron kettle

  // 6. WALL ART, WOVEN TAPESTRY & HANGING DRIED HERB BUNDLES
  // Woven tapestry on right interior wall (+hw - 0.24)
  id.box(0x57341a, 0.06, 0.06, 1.55, hw - 0.24, 2.52, -0.15);        // Wooden dowel rod
  id.box(0x8c2a2a, 0.04, 1.18, 1.30, hw - 0.23, 1.90, -0.15);        // Crimson woven cloth
  id.box(0xd9a441, 0.045, 0.94, 1.04, hw - 0.235, 1.90, -0.15);      // Gold border weave
  id.box(0x284366, 0.05, 0.68, 0.74, hw - 0.24, 1.90, -0.15);        // Indigo center motif
  // Framed landscape painting on back wall (+0.85, y=2.66)
  id.box(0x57341a, 0.88, 0.56, 0.06, 0.85, 2.66, -hd + 0.22);
  id.box(0x7caad0, 0.74, 0.42, 0.07, 0.85, 2.66, -hd + 0.23);
  id.box(0x4b7d3e, 0.74, 0.16, 0.075, 0.85, 2.53, -hd + 0.235);
  // Hanging dried herb bundles along left & back beams
  const herbColors = [0x5d7a44, 0x8a6ca8, 0x6b8248, 0xc49c48];
  for (let i = 0; i < 4; i++) {
    const hz = -1.6 + i * 0.58;
    id.cyl(herbColors[i], 0.03, 0.11, 0.36, 6, -hw + 0.44, 2.58, hz);
    id.cyl(0xc8a468, 0.04, 0.04, 0.06, 6, -hw + 0.44, 2.74, hz);
  }

  id.build(interiorGroup, true, true);

  // Place Ed & Leslie's Unlimited Storage Chest neatly inside by the right-back wall!
  if (chestMesh) {
    chestMesh.position.set(landmark.chestLocalX ?? 2.75, 0.08, landmark.chestLocalZ ?? -2.25);
    chestMesh.rotation.y = -0.35;
    shellGroup.add(chestMesh);
  }

  // ---- HINGED SWINGING FRONT DOOR (1 draw call via vertex-colored decor mat!) ----
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-doorW / 2 + 0.04, 0.08, hd);
  const db = makeColorDecorBuilder(mats.decor);
  const dw = doorW - 0.08;
  db.box(0x5c3c24, dw, doorH - 0.06, 0.11, dw / 2, (doorH - 0.06) / 2, 0);
  db.box(0x2c2b29, dw - 0.16, 0.10, 0.14, dw / 2, 0.45, 0);
  db.box(0x2c2b29, dw - 0.16, 0.10, 0.14, dw / 2, doorH - 0.50, 0);
  db.box(0x2c2b29, 0.16, 0.16, 0.22, dw - 0.26, 1.12, 0);
  db.build(doorPivot, true, true);
  shellGroup.add(doorPivot);

  // ---- ROOF CUTAWAY GROUP ----
  const ridgeH = 2.65;
  const slopeLen = Math.hypot(hd + 0.65, ridgeH);
  const slopeAng = Math.atan2(ridgeH, hd + 0.65);
  rb.addBox(mats.shingle, w + 0.9, 0.22, slopeLen, 0, wallH + ridgeH / 2 - 0.06, -(hd + 0.65) / 2, -slopeAng, 0, 0);
  rb.addBox(mats.shingle, w + 0.9, 0.22, slopeLen, 0, wallH + ridgeH / 2 - 0.06, +(hd + 0.65) / 2, +slopeAng, 0, 0);
  rb.addBox(mats.timber, w + 0.98, 0.24, 0.28, 0, wallH + ridgeH - 0.02, 0);
  rb.addBox(mats.shingle, 4.7, 0.16, 1.85, 0, 2.75, hd + 0.78, +0.22, 0, 0);
  const gableL = makeGableGeo(d, ridgeH, 0.34);
  rb.addGeo(mats.plaster, gableL, -hw, wallH, 0, 0, Math.PI / 2, 0);
  gableL.dispose();
  const gableR = makeGableGeo(d, ridgeH, 0.34);
  rb.addGeo(mats.plaster, gableR, +hw, wallH, 0, 0, Math.PI / 2, 0);
  gableR.dispose();
  rb.addBox(mats.stone, 1.05, 3.2, 1.05, -1.8, wallH + 1.8, -hd + 0.65);
  rb.addBox(mats.stone, 1.25, 0.22, 1.25, -1.8, wallH + 3.45, -hd + 0.65);
  rb.build(roofGroup, true, true);

  // A steady amber porch glow uses a painted halo and an emissive lantern pane.
  const lantern = makeColorDecorBuilder(mats.decor);
  lantern.box(0x33291e, 0.16, 0.24, 0.15, 1.78, 1.92, hd + 0.24);
  lantern.box(0xffc675, 0.12, 0.15, 0.16, 1.78, 1.91, hd + 0.25);
  lantern.box(0x473122, 0.20, 0.06, 0.20, 1.78, 2.05, hd + 0.24);
  lantern.build(shellGroup);
  const glowTexture = makeCanvasTex(64, ctx => {
    const halo = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
    halo.addColorStop(0, '#ffc47aa0');
    halo.addColorStop(1, '#ffc47a00');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 64, 64);
  });
  // Single merged 1-draw-call amber glow quads for porch lanterns & front farmhouse windows
  const glowGeos = [];
  for (const [gx, gy, gz, sx, sy] of [
    [1.78, 1.92, hd + 0.38, 1.4, 1.4],
    [-1.75, 2.25, hd + 0.24, 1.2, 1.2],
    [1.75, 2.25, hd + 0.24, 1.2, 1.2],
    [-2.75, 1.65, hd + 0.32, 1.85, 1.45],
    [2.75, 1.65, hd + 0.32, 1.85, 1.45],
  ]) {
    const q = new THREE.PlaneGeometry(sx, sy);
    q.translate(gx, gy, gz);
    glowGeos.push(q);
  }
  const glowMesh = new THREE.Mesh(
    mergeGeometries(glowGeos, false),
    new THREE.MeshBasicMaterial({ map: glowTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 })
  );
  glowGeos.forEach(g => g.dispose());
  root.add(glowMesh);

  // Warm hearth PointLight inside
  const hearthLight = new THREE.PointLight(0xffae4a, 4.2, 16, 1.4);
  hearthLight.position.set(-1.4, 2.05, -1.0);
  shellGroup.add(hearthLight);

  // ---- ORIENTED PERIMETER WALL COLLIDERS + DYNAMIC DOOR COLLIDER ----
  const addLocalBox = (lx, lz, bw, bd, tag) => {
    const p = localToWorld(cx, cz, rotY, lx, lz);
    return collision.addOrientedBox(p.x, p.z, bw, bd, rotY, tag);
  };
  addLocalBox(0, -hd, w + 0.65, 0.72, 'farmhouse_wall');
  addLocalBox(-hw, 0, 0.72, d + 0.65, 'farmhouse_wall');
  addLocalBox(+hw, 0, 0.72, d + 0.65, 'farmhouse_wall');
  addLocalBox(-(doorW / 2 + segW / 2), hd, segW + 0.3, 0.72, 'farmhouse_wall');
  addLocalBox(+(doorW / 2 + segW / 2), hd, segW + 0.3, 0.72, 'farmhouse_wall');
  // Interior furniture colliders
  addLocalBox(-1.8, -hd + 0.65, 2.2, 1.0, 'farmhouse_hearth');
  addLocalBox(2.15, -0.15, 1.85, 1.65, 'farmhouse_table');
  addLocalBox(-hw + 0.55, 0.65, 0.85, 2.0, 'farmhouse_cupboard');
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
    interiorGroup,
    doorWorld,
    chimneyWorld,
    toggle() {
      this.isOpen = !this.isOpen;
      this.targetAngle = this.isOpen ? -1.95 : 0;
      this.collider.enabled = !this.isOpen;
      return this.isOpen;
    },
    isHeroInside(hx, hz) {
      const lp = worldToLocal(cx, cz, rotY, hx, hz);
      return Math.abs(lp.x) < hw + 0.15 && Math.abs(lp.z) < hd + 0.15;
    },
    update(dt, elapsed, heroPos, locked = false) {
      if (heroPos) {
        const lp = worldToLocal(cx, cz, rotY, heroPos.x, heroPos.z);
        const inside = Math.abs(lp.x) < hw - 0.15 && Math.abs(lp.z) < hd - 0.15;
        const doorDist = Math.hypot(heroPos.x - doorWorld.x, heroPos.z - doorWorld.z);
        if (!locked) {
          if (!this.isOpen && (inside || doorDist < 4.2)) {
            this.isOpen = true;
            this.targetAngle = -1.85;
            this.collider.enabled = false;
          } else if (this.isOpen && !inside && doorDist > 6.4) {
            this.isOpen = false;
            this.targetAngle = 0;
            this.collider.enabled = true;
          }
        }
        const steppingIn = this.isOpen && Math.abs(lp.x) < 1.8 && lp.z >= hd - 0.3 && lp.z <= hd + 0.55;
        roofGroup.visible = !(inside || steppingIn);
        interiorGroup.visible = inside || steppingIn || this.isOpen || this.angle < -0.08;
      }
      this.angle += (this.targetAngle - this.angle) * Math.min(1, dt * 8.5);
      doorPivot.rotation.y = this.angle;
      hearthLight.intensity = 3.8 + Math.sin(elapsed * 9.5) * 0.45;
    }
  };

  interiorGroup.visible = false;
  decorateFarmhouse(root, roofGroup, { w, d });
  if (chestMesh) chestMesh.userData.noMerge = true;
  doorPivot.userData.noMerge = true;
  mergeDescendantMeshes(shellGroup, new Set(chestMesh ? [chestMesh, interiorGroup, doorPivot] : [interiorGroup, doorPivot]));
  mergeDescendantMeshes(roofGroup);
  mergeDescendantMeshes(root, new Set([shellGroup, roofGroup, doorPivot]));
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
  const interiorGroup = new THREE.Group();
  const roofGroup = new THREE.Group();
  root.add(shellGroup);
  shellGroup.add(interiorGroup);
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
  const segW = (w - doorW) / 2;
  sb.addBox(mats.barnWall, segW, wallH, wallT, -(doorW / 2 + segW / 2), wallH / 2, hd);
  sb.addBox(mats.barnWall, segW, wallH, wallT, +(doorW / 2 + segW / 2), wallH / 2, hd);
  sb.addBox(mats.barnWall, doorW, wallH - doorH, wallT, 0, doorH + (wallH - doorH) / 2, hd);

  // Heavy timber framing
  for (const sx of [-hw, hw]) {
    for (const sz of [-hd, 0, hd]) {
      sb.addBox(mats.timber, 0.44, wallH + 0.06, 0.44, sx, wallH / 2, sz);
    }
  }
  sb.addBox(mats.timber, 0.24, doorH + 0.1, 0.48, -doorW / 2 - 0.05, doorH / 2, hd);
  sb.addBox(mats.timber, 0.24, doorH + 0.1, 0.48, +doorW / 2 + 0.05, doorH / 2, hd);
  sb.addBox(mats.timber, doorW + 0.38, 0.24, 0.50, 0, doorH + 0.10, hd);

  // Wooden Stalls & Stacked Hay Bales
  sb.addBox(mats.timber, 0.16, 1.35, 2.7, -1.65, 0.72, -2.15);
  sb.addBox(mats.timber, 2.9, 0.14, 0.16, -3.15, 1.20, -0.82);
  sb.addBox(mats.timber, 2.9, 0.14, 0.16, -3.15, 0.65, -0.82);
  sb.addBox(mats.hay, 2.6, 0.12, 2.4, -3.15, 0.12, -2.20);

  sb.addBox(mats.timber, 0.16, 1.35, 2.7, +1.65, 0.72, -2.15);
  sb.addBox(mats.timber, 2.9, 0.14, 0.16, +3.15, 1.20, -0.82);
  sb.addBox(mats.timber, 2.9, 0.14, 0.16, +3.15, 0.65, -0.82);
  sb.addBox(mats.hay, 2.6, 0.12, 2.4, +3.15, 0.12, -2.20);

  sb.addBox(mats.hay, 1.25, 0.72, 0.85, -3.65, 0.44, -2.65, 0, 0.08, 0);
  sb.addBox(mats.hay, 1.20, 0.72, 0.82, -2.45, 0.44, -2.75, 0, -0.12, 0);
  sb.addBox(mats.hay, 1.15, 0.68, 0.80, -3.15, 1.14, -2.70, 0, 0.15, 0);
  sb.addBox(mats.hay, 1.20, 0.70, 0.85, +3.55, 0.44, -2.60, 0, -0.10, 0);
  sb.addBox(mats.hay, 1.15, 0.68, 0.80, +3.45, 1.12, -2.65, 0, 0.14, 0);
  sb.addBox(mats.hay, 1.15, 0.68, 0.82, -3.80, 0.42, +2.35, 0, 0.25, 0);

  // Hanging center lantern + back-wall rack lantern glowing glass (merged in mats.window)
  sb.addBox(mats.window, 0.28, 0.36, 0.28, 0, 2.75, -hd + 0.45);
  sb.addBox(mats.window, 0.20, 0.26, 0.20, -1.05, 1.80, -hd + 0.38);

  sb.build(shellGroup, true, true);

  // ---- STOCKED BARN INTERIOR (ALL MERGED INTO 1 DRAW CALL!) ----
  const bd = makeColorDecorBuilder(mats.decor);

  // Center lantern bracket
  bd.box(0x2a2928, 0.12, 0.55, 0.12, 0, 3.10, -hd + 0.45);

  // 1. WALL TOOL RACK on visible center-back wall (between the two stalls, 100% visible from isometric camera!)
  const rz = -hd + 0.28;
  bd.box(0x633d20, 2.75, 0.20, 0.10, 0, 2.15, rz); // Heavy timber rack rail
  for (const px0 of [-1.05, -0.35, 0.35, 1.05]) {
    bd.box(0x4a2c14, 0.07, 0.07, 0.18, px0, 2.15, rz + 0.08); // Wooden pegs
  }
  // Hanging lantern frame on left peg
  bd.box(0x2a2928, 0.24, 0.05, 0.24, -1.05, 1.96, rz + 0.10);
  bd.box(0x2a2928, 0.24, 0.05, 0.24, -1.05, 1.64, rz + 0.10);
  // 3-tine Pitchfork hanging vertically
  bd.cyl(0xb07e46, 0.032, 0.032, 1.75, 6, -0.35, 1.32, rz + 0.11); // Ash handle
  bd.box(0x3a3b3e, 0.38, 0.06, 0.05, -0.35, 2.18, rz + 0.11);      // Crossbar
  for (const tx0 of [-0.15, 0, 0.15]) {
    bd.box(0x52565c, 0.035, 0.38, 0.035, -0.35 + tx0, 2.38, rz + 0.11); // 3 iron tines
  }
  // Garden Hoe hanging vertically
  bd.cyl(0x9c6b3a, 0.032, 0.032, 1.68, 6, 0.35, 1.28, rz + 0.11);
  bd.box(0x45474c, 0.26, 0.15, 0.18, 0.35, 2.08, rz + 0.16);
  // Coiled Hemp Rope hanging on right peg
  bd.cyl(0xd8b470, 0.24, 0.24, 0.10, 10, 1.05, 1.92, rz + 0.12, Math.PI / 2, 0, 0);
  bd.cyl(0xb08a48, 0.15, 0.15, 0.12, 8, 1.05, 1.92, rz + 0.12, Math.PI / 2, 0, 0);

  // 2. WOODEN BARRELS, SUPPLY CRATES & PLUMP BURLAP FEED SACKS (placed along mid-aisle sides in full view!)
  const addBarrel = (bx, bz, sc = 1.0) => {
    bd.cyl(0x82532e, 0.34 * sc, 0.37 * sc, 0.92 * sc, 10, bx, 0.50 * sc, bz);
    bd.cyl(0x2e2d2b, 0.36 * sc, 0.36 * sc, 0.06 * sc, 10, bx, 0.26 * sc, bz);
    bd.cyl(0x2e2d2b, 0.36 * sc, 0.36 * sc, 0.06 * sc, 10, bx, 0.72 * sc, bz);
    bd.cyl(0x633c1e, 0.31 * sc, 0.31 * sc, 0.04 * sc, 10, bx, 0.96 * sc, bz);
  };
  const addCrate = (cx0, cy0, cz0, sz = 0.78, ry = 0) => {
    bd.box(0xa47442, sz, sz, sz, cx0, cy0, cz0, 0, ry, 0);
    bd.box(0x6e4824, sz + 0.04, 0.10, sz + 0.04, cx0, cy0 + sz * 0.42, cz0, 0, ry, 0);
    bd.box(0x6e4824, sz + 0.04, 0.10, sz + 0.04, cx0, cy0 - sz * 0.42, cz0, 0, ry, 0);
  };
  const addSack = (sx, sz, tiltX = 0.12, tiltZ = 0.08, col = 0xd2b278) => {
    bd.cyl(col, 0.26, 0.36, 0.66, 8, sx, 0.38, sz, tiltX, 0, tiltZ);
    bd.cyl(0x8c6b3c, 0.12, 0.15, 0.08, 7, sx, 0.73, sz, tiltX, 0, tiltZ);
    bd.cyl(col, 0.19, 0.11, 0.14, 7, sx, 0.80, sz, tiltX, 0, tiltZ);
  };

  // Left mid-aisle supply cluster (right in front of left stall, 100% visible!)
  addBarrel(-3.85, 0.35, 1.0);
  addBarrel(-3.10, 0.55, 0.92);
  addCrate(-3.85, 0.46, 1.35, 0.78, 0.15);
  addCrate(-3.80, 1.18, 1.32, 0.64, -0.20);
  addSack(-2.35, 0.15, 0.14, -0.10, 0xd4b57c);
  addSack(-2.65, 0.95, -0.10, 0.14, 0xc29e64);

  // Back-center feed sacks & barrel right beneath the tool rack!
  addBarrel(-0.95, -2.75, 0.92);
  addSack(0.95, -2.65, 0.12, -0.10, 0xd0ae72);
  addSack(0.35, -2.85, -0.08, 0.12, 0xbfa066);

  // Right mid-aisle supply cluster
  addBarrel(3.95, 1.45, 0.98);
  addCrate(3.85, 0.46, 0.45, 0.78, -0.12);
  addSack(3.10, 1.35, 0.10, 0.12, 0xd4b57c);

  // 3. WOODEN SADDLE / TACK STAND prominently beside right stall (+2.55, +0.25)
  const tx = 2.55, tz = 0.25;
  bd.box(0x6b4323, 0.92, 0.10, 0.14, tx, 0.96, tz); // Top ridge beam
  for (const dx of [-0.38, 0.38]) {
    bd.box(0x57341a, 0.08, 1.02, 0.08, tx + dx, 0.50, tz - 0.18, +0.24, 0, 0);
    bd.box(0x57341a, 0.08, 1.02, 0.08, tx + dx, 0.50, tz + 0.18, -0.24, 0, 0);
  }
  bd.box(0x57341a, 0.86, 0.07, 0.07, tx, 0.42, tz - 0.18);
  bd.box(0x57341a, 0.86, 0.07, 0.07, tx, 0.42, tz + 0.18);
  // Rich dark-brown leather saddle draped over the rack
  bd.box(0x4d2816, 0.58, 0.12, 0.46, tx, 1.04, tz);              // Saddle seat
  bd.box(0x5c311b, 0.14, 0.16, 0.34, tx - 0.25, 1.14, tz);       // Pommel
  bd.box(0x5c311b, 0.14, 0.18, 0.38, tx + 0.25, 1.15, tz);       // Cantle
  bd.box(0x3f2010, 0.44, 0.38, 0.06, tx, 0.84, tz - 0.24, +0.18, 0, 0); // Saddle flap
  bd.box(0x3f2010, 0.44, 0.38, 0.06, tx, 0.84, tz + 0.24, -0.18, 0, 0); // Saddle flap
  bd.box(0x2a2928, 0.06, 0.12, 0.12, tx, 0.62, tz + 0.28);       // Iron stirrup

  bd.build(interiorGroup, true, true);

  // Subtle interior smoking-ember pile in back-right hay corner (clears when barn is doused!)
  const emberMesh = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.85), mats.ember);
  emberMesh.position.set(2.55, 0.24, -2.35);
  shellGroup.add(emberMesh);

  const barnLantern = new THREE.PointLight(0xffbb66, 3.0, 14, 1.4);
  barnLantern.position.set(0, 2.5, -0.3);
  shellGroup.add(barnLantern);

  // ---- HINGED DOUBLE BARN DOORS (1 draw call per leaf via vertex-colored decor mat!) ----
  const leafW = doorW / 2 - 0.04;
  const makeLeaf = (hingeX, dir) => {
    const p = new THREE.Group();
    p.position.set(hingeX, 0.08, hd);
    p.userData.noMerge = true;
    const db = makeColorDecorBuilder(mats.decor);
    const cxLeaf = dir * (leafW / 2);
    const leafH = doorH - 0.06;
    db.box(0x883526, leafW, leafH, 0.11, cxLeaf, leafH / 2, 0);
    // Timber frame rails & stiles
    db.box(0x5c3c24, leafW + 0.02, 0.14, 0.14, cxLeaf, 0.16, 0);
    db.box(0x5c3c24, leafW + 0.02, 0.14, 0.14, cxLeaf, doorH - 0.22, 0);
    db.box(0x5c3c24, leafW + 0.02, 0.12, 0.14, cxLeaf, doorH / 2, 0);
    db.box(0x5c3c24, 0.12, leafH, 0.14, dir * 0.08, leafH / 2, 0);
    db.box(0x5c3c24, 0.12, leafH, 0.14, dir * (leafW - 0.08), leafH / 2, 0);
    // Diagonal X-brace crossbars (upper & lower bays)
    const diagLen = Math.hypot(leafW - 0.24, leafH * 0.44);
    const diagAng = Math.atan2(leafH * 0.44, leafW - 0.24);
    db.box(0x6c482b, diagLen, 0.10, 0.13, cxLeaf, leafH * 0.27, 0, 0, 0, dir * diagAng);
    db.box(0x6c482b, diagLen, 0.10, 0.13, cxLeaf, leafH * 0.73, 0, 0, 0, -dir * diagAng);
    // Forged iron strap hinges on outer hinge edge + iron pull handle
    db.box(0x2c2b29, 0.46, 0.08, 0.16, dir * 0.24, 0.42, 0);
    db.box(0x2c2b29, 0.46, 0.08, 0.16, dir * 0.24, leafH - 0.42, 0);
    db.box(0x2c2b29, 0.14, 0.16, 0.24, dir * (leafW - 0.22), 1.25, 0);
    db.build(p, true, true);
    shellGroup.add(p);
    return p;
  };
  const leftDoorPivot = makeLeaf(-doorW / 2 + 0.02, +1);
  const rightDoorPivot = makeLeaf(+doorW / 2 - 0.02, -1);

  // ---- BARN ROOF CUTAWAY GROUP ----
  const ridgeH = 3.0;
  const slopeLen = Math.hypot(hd + 0.7, ridgeH);
  const slopeAng = Math.atan2(ridgeH, hd + 0.7);
  rb.addBox(mats.barnRoof, w + 0.9, 0.22, slopeLen, 0, wallH + ridgeH / 2 - 0.06, -(hd + 0.7) / 2, -slopeAng, 0, 0);
  rb.addBox(mats.barnRoof, w + 0.9, 0.22, slopeLen, 0, wallH + ridgeH / 2 - 0.06, +(hd + 0.7) / 2, +slopeAng, 0, 0);
  rb.addBox(mats.timber, w + 1.0, 0.26, 0.30, 0, wallH + ridgeH - 0.02, 0);
  const gableL = makeGableGeo(d, ridgeH, 0.34);
  rb.addGeo(mats.barnWall, gableL, -hw, wallH, 0, 0, Math.PI / 2, 0);
  gableL.dispose();
  const gableR = makeGableGeo(d, ridgeH, 0.34);
  rb.addGeo(mats.barnWall, gableR, +hw, wallH, 0, 0, Math.PI / 2, 0);
  gableR.dispose();
  rb.build(roofGroup, true, true);

  // ---- ORIENTED BARN COLLIDERS + DYNAMIC DOOR COLLIDER ----
  const addLocalBox = (lx, lz, bw, bdSize, tag) => {
    const p = localToWorld(cx, cz, rotY, lx, lz);
    return collision.addOrientedBox(p.x, p.z, bw, bdSize, rotY, tag);
  };
  addLocalBox(0, -hd, w + 0.65, 0.72, 'barn_wall');
  addLocalBox(-hw, 0, 0.72, d + 0.65, 'barn_wall');
  addLocalBox(+hw, 0, 0.72, d + 0.65, 'barn_wall');
  addLocalBox(-(doorW / 2 + segW / 2), hd, segW + 0.3, 0.72, 'barn_wall');
  addLocalBox(+(doorW / 2 + segW / 2), hd, segW + 0.3, 0.72, 'barn_wall');
  addLocalBox(-3.15, -2.1, 2.9, 2.6, 'barn_stall_left');
  addLocalBox(+3.15, -2.1, 2.9, 2.6, 'barn_stall_right');
  addLocalBox(-3.80, +2.35, 1.25, 0.9, 'barn_hay');
  addLocalBox(+3.65, +2.25, 1.5, 1.5, 'barn_barrels');
  addLocalBox(+2.65, +0.35, 1.0, 0.75, 'barn_tack');

  const doorCollider = addLocalBox(0, hd, doorW + 0.14, 0.48, 'barn_door');
  const doorWorld = localToWorld(cx, cz, rotY, 0, hd);

  const barnCtrl = {
    id: 'barn',
    isOpen: false,
    angle: 0,
    targetAngle: 0,
    collider: doorCollider,
    roofGroup,
    interiorGroup,
    doorWorld,
    toggle() {
      this.isOpen = !this.isOpen;
      this.targetAngle = this.isOpen ? 1.98 : 0;
      this.collider.enabled = !this.isOpen;
      return this.isOpen;
    },
    isHeroInside(hx, hz) {
      const lp = worldToLocal(cx, cz, rotY, hx, hz);
      return Math.abs(lp.x) < hw + 0.15 && Math.abs(lp.z) < hd + 0.15;
    },
    update(dt, elapsed, heroPos, barnSaved) {
      if (heroPos) {
        const lp = worldToLocal(cx, cz, rotY, heroPos.x, heroPos.z);
        const inside = Math.abs(lp.x) < hw - 0.15 && Math.abs(lp.z) < hd - 0.15;
        const doorDist = Math.hypot(heroPos.x - doorWorld.x, heroPos.z - doorWorld.z);
        if (!this.isOpen && (inside || doorDist < 4.8)) {
          this.isOpen = true;
          this.targetAngle = 1.92;
          this.collider.enabled = false;
        } else if (this.isOpen && !inside && doorDist > 7.0) {
          this.isOpen = false;
          this.targetAngle = 0;
          this.collider.enabled = true;
        }
        const steppingIn = this.isOpen && Math.abs(lp.x) < 2.2 && lp.z >= hd - 0.3 && lp.z <= hd + 0.55;
        roofGroup.visible = !(inside || steppingIn);
        interiorGroup.visible = inside || steppingIn || this.isOpen || this.angle > 0.08;
      }
      this.angle += (this.targetAngle - this.angle) * Math.min(1, dt * 8.0);
      leftDoorPivot.rotation.y = -this.angle;
      rightDoorPivot.rotation.y = +this.angle;
      emberMesh.visible = !barnSaved;
      barnLantern.intensity = barnSaved ? 2.9 : (3.6 + Math.sin(elapsed * 11.0) * 0.6);
    }
  };

  interiorGroup.visible = false;
  decorateBarn(root, roofGroup, { w, d });
  emberMesh.userData.noMerge = true;
  mergeDescendantMeshes(shellGroup, new Set([emberMesh, interiorGroup, leftDoorPivot, rightDoorPivot]));
  mergeDescendantMeshes(roofGroup);
  return barnCtrl;
}

export { createBuildingMaterials };
