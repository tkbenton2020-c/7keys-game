// Emberhollow v2 — Golden-Hour 260m x 300m Sculpted Valley, Real .glb Architecture,
// Regional Instanced Foliage, Animated Pinecrest Creek, PMREM IBL & Living Wildlife
import * as THREE from '../../vendor/three.module.js';
import * as SkeletonUtils from '../../vendor/addons/SkeletonUtils.js';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { RELICS, LEVEL_INTERACTABLES } from './config.js?v=20261225j';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Organic winding creek centerline z(x)
export function getCreekZ(x) {
  return 45.0 + Math.sin(x * 0.042) * 7.2 + Math.cos(x * 0.088 + 0.5) * 2.1;
}

// Bridge definitions (Main Village Bridge & East Forest Footbridge)
export const BRIDGES = [
  { id: 'main_bridge', x: 0,    zCenter: getCreekZ(0),    halfW: 3.3, halfL: 8.8, deckBase: 0.78, arch: 0.42 },
  { id: 'east_bridge', x: 42.0, zCenter: getCreekZ(42.0), halfW: 2.7, halfL: 8.4, deckBase: 0.74, arch: 0.36 },
];

// Raw sculpted terrain elevation (excluding bridge deck)
let activeLevelId = 'level1';
export function setActiveLevel(levelId) {
  activeLevelId = levelId || 'level1';
}
export function getActiveLevel() {
  return activeLevelId;
}

export function getTerrainHeight(x, z) {
  if (activeLevelId === 'level2') {
    // Blackfen Marsh: misty islands connected by elevated boardwalks & Sunken Abbey sanctum
    let h = 0.28 + Math.sin(x * 0.045) * Math.cos(z * 0.045) * 0.22;
    // Landing dock (south)
    if (z > 64 && Math.abs(x) < 34) h = Math.max(h, 1.85);
    // Main central boardwalk causeway + east/west brazier islands
    if (Math.abs(x) < 6.2 && z > -64 && z < 72) h = Math.max(h, 1.55);
    const dWest = Math.hypot(x + 24, z - 16);
    if (dWest < 18) h = Math.max(h, 1.55 * (1 - smoothstep(10, 18, dWest)) + 0.35);
    const dEast = Math.hypot(x - 24, z + 18);
    if (dEast < 18) h = Math.max(h, 1.55 * (1 - smoothstep(10, 18, dEast)) + 0.35);
    // Connecting spurs to islands
    if (z > 10 && z < 22 && x < 2 && x > -26) h = Math.max(h, 1.48);
    if (z > -24 && z < -12 && x > -2 && x < 26) h = Math.max(h, 1.48);
    // Sunken Abbey Sanctum (north)
    const dAbbey = Math.hypot(x, z + 98);
    if (dAbbey < 40) h = Math.max(h, 2.2 * (1 - smoothstep(26, 40, dAbbey)) + 0.5);
    // Outer marsh rim
    const edge = Math.max(Math.abs(x) - 96, Math.abs(z) - 122);
    if (edge > 0) h += edge * 0.22;
    return h;
  }
  if (activeLevelId === 'level3') {
    // Obsidian Caldera: terraced volcanic basalt ridges & glowing lava channels
    let h = 0.25 + Math.sin(x * 0.06) * Math.sin(z * 0.05) * 0.35;
    // South staging camp
    if (z > 62 && Math.abs(x) < 36) h = Math.max(h, 2.1);
    // Central Obsidian Causeway
    if (Math.abs(x) < 9.5 && z > -66 && z < 70) {
      const ramp = smoothstep(55, -55, z) * 1.4;
      h = Math.max(h, 1.9 + ramp);
    }
    // Side basalt islands (chests & knights)
    const dL = Math.hypot(x + 24, z - 12);
    if (dL < 19) h = Math.max(h, 2.0 * (1 - smoothstep(11, 19, dL)) + 0.3);
    const dR = Math.hypot(x - 24, z + 14);
    if (dR < 19) h = Math.max(h, 2.2 * (1 - smoothstep(11, 19, dR)) + 0.3);
    if (z > 6 && z < 18 && x < 4 && x > -26) h = Math.max(h, 1.95);
    if (z > -20 && z < -8 && x > -4 && x < 26) h = Math.max(h, 2.15);
    // Ashen Citadel Throne Arena (north)
    const dThrone = Math.hypot(x, z + 102);
    if (dThrone < 42) h = Math.max(h, 4.2 * (1 - smoothstep(26, 42, dThrone)) + 0.4);
    const edge = Math.max(Math.abs(x) - 96, Math.abs(z) - 124);
    if (edge > 0) h += edge * 0.30;
    return h;
  }

  // Base gentle valley undulation
  let h = 0.65
    + Math.sin(x * 0.032) * Math.cos(z * 0.028) * 0.55
    + Math.sin(x * 0.075 + z * 0.06) * 0.18;

  // 1. Emberhollow Village South Terrace (z: 60..124, flat ~2.2m)
  const villageMask = smoothstep(54, 68, z) * (1 - smoothstep(46, 78, Math.abs(x)));
  h = THREE.MathUtils.lerp(h, 2.2, villageMask * 0.92);

  // Subtle amphitheater hills framing behind the village (z > 116)
  h += smoothstep(112, 138, z) * 5.2;

  // 2. Pinecrest Creek carved channel
  const cz = getCreekZ(x);
  const creekDist = Math.abs(z - cz);
  const creekCut = 1 - smoothstep(3.2, 11.5, creekDist);
  h = THREE.MathUtils.lerp(h, -1.32, creekCut * 0.96);

  // 3. Pinecrest Woods rolling hills (East: x > 30, z: -30..40)
  const woodsMask = smoothstep(26, 48, x) * smoothstep(-38, -10, z) * (1 - smoothstep(32, 46, z));
  const woodsHill = 1.85 + Math.sin(x * 0.08) * 0.95 + Math.cos(z * 0.09) * 0.85;
  h += woodsMask * woodsHill * 0.75;

  // Flatten Hearthstone Shrine glade (80, 12)
  const hearthDist = Math.hypot(x - 80, z - 12);
  const hearthFlat = 1 - smoothstep(9, 18, hearthDist);
  h = THREE.MathUtils.lerp(h, 2.65, hearthFlat);

  // 4. Ironcrag Quarry elevated canyon ridge (Northwest: x < -26, z: -78..22)
  const quarryMask = smoothstep(-20, -44, x) * smoothstep(28, 4, z) * (1 - smoothstep(-68, -92, z));
  h += quarryMask * 3.85;
  // Flatten Raider Camp (-58, -24) and Quarry Shrine (-76, -44)
  const campFlat = 1 - smoothstep(13, 24, Math.hypot(x + 58, z + 24));
  h = THREE.MathUtils.lerp(h, 4.35, campFlat * 0.9);
  const qShrineFlat = 1 - smoothstep(9, 18, Math.hypot(x + 76, z + 44));
  h = THREE.MathUtils.lerp(h, 5.25, qShrineFlat * 0.92);

  // 5. Cinder Keep Ruins grand northern causeway & summit courtyard (0, -116)
  const keepRise = smoothstep(-48, -96, z) * (1 - smoothstep(34, 66, Math.abs(x)));
  h += keepRise * 7.8;
  const keepFlat = 1 - smoothstep(22, 34, Math.hypot(x, z + 116));
  h = THREE.MathUtils.lerp(h, 8.8, keepFlat * 0.98);

  // Smooth the main north-south causeway ramp (x: -9..9, z: -96..-46)
  if (Math.abs(x) < 11 && z < -44 && z > -98) {
    const roadT = smoothstep(-46, -94, z);
    const edgeFade = 1 - smoothstep(5.5, 11, Math.abs(x));
    const targetRamp = THREE.MathUtils.lerp(0.95, 8.8, roadT);
    h = THREE.MathUtils.lerp(h, targetRamp, edgeFade * 0.85);
  }

  // Outer valley mountain rim so edges feel natural
  const rimX = smoothstep(98, 128, Math.abs(x));
  const rimN = smoothstep(-132, -152, z);
  h += Math.max(rimX, rimN) * 9.5;

  return h;
}

// Walkable ground height (includes arched Timber Creek Bridges!)
export function getHeight(x, z) {
  const th = getTerrainHeight(x, z);
  for (const b of BRIDGES) {
    if (Math.abs(x - b.x) <= b.halfW && Math.abs(z - b.zCenter) <= b.halfL) {
      const u = (z - b.zCenter) / b.halfL; // -1..1
      const archY = b.deckBase + Math.cos(u * Math.PI * 0.5) * b.arch;
      return Math.max(th, archY);
    }
  }
  return th;
}

// Deterministic pseudo-random helper
// Crisp alpha-cutout multi-blade meadow grass tuft texture (ZERO blocky rectangles!)
function createGrassTuftTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  const blades = [
    { bx: 24, bw: 9, tx: 10, ty: 26, col: '#4e752c' },
    { bx: 38, bw: 10, tx: 30, ty: 14, col: '#628e37' },
    { bx: 54, bw: 11, tx: 52, ty: 6,  col: '#73a342' },
    { bx: 70, bw: 11, tx: 76, ty: 10, col: '#67943a' },
    { bx: 86, bw: 10, tx: 98, ty: 18, col: '#5a8433' },
    { bx: 102, bw: 9, tx: 116, ty: 32, col: '#4a6e29' },
    { bx: 46, bw: 8, tx: 40, ty: 38, col: '#7fb04c' },
    { bx: 78, bw: 8, tx: 88, ty: 34, col: '#78a846' },
  ];
  for (const b of blades) {
    const grad = ctx.createLinearGradient(b.bx, 128, b.tx, b.ty);
    grad.addColorStop(0, '#365220');
    grad.addColorStop(0.55, b.col);
    grad.addColorStop(1, '#a4c868');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(b.bx - b.bw * 0.5, 128);
    ctx.quadraticCurveTo((b.bx + b.tx) * 0.5 - 3, (128 + b.ty) * 0.5, b.tx, b.ty);
    ctx.quadraticCurveTo((b.bx + b.tx) * 0.5 + 3, (128 + b.ty) * 0.5, b.bx + b.bw * 0.5, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Painterly multi-layered roaring fire flame texture (no flat geometric cones!)
let _flameTexCache = null;
function getFlameTexture() {
  if (_flameTexCache) return _flameTexCache;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 192);

  // Outer warm orange glow
  const g1 = ctx.createRadialGradient(64, 138, 8, 64, 118, 62);
  g1.addColorStop(0.0, 'rgba(255, 245, 185, 0.98)');
  g1.addColorStop(0.32, 'rgba(255, 175, 55, 0.90)');
  g1.addColorStop(0.68, 'rgba(235, 78, 18, 0.55)');
  g1.addColorStop(1.0, 'rgba(180, 30, 0, 0.0)');
  ctx.fillStyle = g1;
  ctx.beginPath();
  ctx.moveTo(64, 8);
  ctx.bezierCurveTo(106, 62, 116, 132, 92, 180);
  ctx.quadraticCurveTo(64, 194, 36, 180);
  ctx.bezierCurveTo(12, 132, 22, 62, 64, 8);
  ctx.fill();

  // Inner bright golden tongue
  const g2 = ctx.createRadialGradient(64, 148, 4, 64, 136, 36);
  g2.addColorStop(0.0, 'rgba(255, 255, 235, 1.0)');
  g2.addColorStop(0.5, 'rgba(255, 220, 105, 0.85)');
  g2.addColorStop(1.0, 'rgba(255, 140, 20, 0.0)');
  ctx.fillStyle = g2;
  ctx.beginPath();
  ctx.moveTo(64, 52);
  ctx.bezierCurveTo(90, 96, 92, 150, 76, 176);
  ctx.quadraticCurveTo(64, 184, 52, 176);
  ctx.bezierCurveTo(36, 150, 38, 96, 64, 52);
  ctx.fill();

  _flameTexCache = new THREE.CanvasTexture(c);
  _flameTexCache.colorSpace = THREE.SRGBColorSpace;
  return _flameTexCache;
}

// Create a crossed-plane painterly roaring flame cluster (1 draw call per flame group!)
function createPainterlyFlame(width, height) {
  const p1 = new THREE.PlaneGeometry(width, height);
  p1.translate(0, height * 0.45, 0);
  const p2 = new THREE.PlaneGeometry(width, height);
  p2.translate(0, height * 0.45, 0);
  p2.rotateY(Math.PI * 0.5);
  const merged = mergeGeometries([p1, p2], false);
  p1.dispose(); p2.dispose();
  const mat = new THREE.MeshBasicMaterial({
    map: getFlameTexture(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(merged, mat);
}

// Merge static meshes inside a Group by material to slash draw calls from 40+ down to 2-3!
function compressStaticGroup(group) {
  group.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map();
  const toRemove = [];
  group.traverse((o) => {
    if (o.isMesh && o.geometry && !o.userData.keepDynamic) {
      const mat = o.material;
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      const relMat = new THREE.Matrix4().multiplyMatrices(invRoot, o.matrixWorld);
      g.applyMatrix4(relMat);
      // Strip any extra attributes so mergeGeometries always succeeds cleanly
      for (const attr of Object.keys(g.attributes)) {
        if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') g.deleteAttribute(attr);
      }
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) {
        const cnt = g.attributes.position.count;
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
      }
      if (!buckets.has(mat)) buckets.set(mat, { geos: [], cast: o.castShadow, recv: o.receiveShadow });
      const b = buckets.get(mat);
      b.geos.push(g);
      b.cast = b.cast || o.castShadow;
      b.recv = b.recv || o.receiveShadow;
      toRemove.push(o);
    }
  });
  for (const o of toRemove) {
    if (o.parent) o.parent.remove(o);
  }
  for (const [mat, b] of buckets.entries()) {
    const merged = mergeGeometries(b.geos, false);
    for (const g of b.geos) g.dispose();
    if (merged) {
      const m = new THREE.Mesh(merged, mat);
      m.castShadow = b.cast;
      m.receiveShadow = b.recv;
      group.add(m);
    }
  }
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Procedural mortared fieldstone masonry texture (used on Ed's Forge, Great Beacon, Keep Columns)
function createMasonryTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4c4640'; // mortar
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(4211);
  const rows = 12;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -32;
    while (x < 512) {
      const w = 48 + rand() * 52;
      const shade = 92 + Math.floor(rand() * 44);
      const warm = Math.floor(rand() * 14);
      ctx.fillStyle = `rgb(${shade + warm}, ${shade + Math.floor(warm * 0.5)}, ${shade - 6})`;
      const pad = 3.5;
      ctx.beginPath();
      ctx.roundRect(x + pad, r * rowH + pad, w - pad * 2, rowH - pad * 2, 5);
      ctx.fill();
      // Subtle top highlight & bottom shadow
      ctx.fillStyle = 'rgba(255,240,210,0.12)';
      ctx.fillRect(x + pad + 2, r * rowH + pad + 1, w - pad * 2 - 4, 4);
      ctx.fillStyle = 'rgba(18,14,10,0.22)';
      ctx.fillRect(x + pad + 2, (r + 1) * rowH - pad - 4, w - pad * 2 - 4, 4);
      x += w;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Procedural weathered timber plank texture (used on Bridges & Ed's Forge Awning)
function createTimberTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const rand = mulberry32(9917);
  const planks = 8;
  const pw = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const base = 76 + Math.floor(rand() * 28);
    ctx.fillStyle = `rgb(${base + 24}, ${base + 4}, ${base - 18})`;
    ctx.fillRect(i * pw, 0, pw, 512);
    // Grain streaks
    for (let g = 0; g < 22; g++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(35,20,10,0.16)' : 'rgba(210,170,120,0.09)';
      ctx.fillRect(i * pw + rand() * pw, 0, 1 + rand() * 2.5, 512);
    }
    // Plank seam
    ctx.fillStyle = 'rgba(18,11,6,0.65)';
    ctx.fillRect(i * pw, 0, 2.5, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Procedural animated shimmering creek water texture
function createWaterTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#2a6b78');
  grad.addColorStop(0.5, '#35828e');
  grad.addColorStop(1, '#26616e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const rand = mulberry32(7731);
  // Soft sunlit ripple streaks
  for (let i = 0; i < 240; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 24 + rand() * 68;
    const h = 2 + rand() * 4.5;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(255, 224, 172, 0.24)' : 'rgba(160, 232, 240, 0.20)';
    ctx.beginPath();
    ctx.ellipse(x, y, len * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Crisp overlapping cedar/oak wood-shingle texture for Ed's Forge roof
function createShingleTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b281c';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(4211);
  const rows = 12;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -28;
    const y = r * rowH;
    while (x < 512) {
      const w = 44 + Math.floor(rand() * 24);
      const tone = Math.floor((rand() - 0.5) * 28);
      ctx.fillStyle = `rgb(${84 + tone}, ${56 + Math.floor(tone * 0.7)}, ${38 + Math.floor(tone * 0.5)})`;
      ctx.fillRect(x + 2, y + 2, w - 3, rowH - 4);
      // Wood grain streaks
      ctx.fillStyle = 'rgba(24,14,8,0.22)';
      for (let g = 0; g < 4; g++) {
        ctx.fillRect(x + 4 + rand() * (w - 8), y + 3, 1.5, rowH - 6);
      }
      // Crisp lower overlap shadow line
      ctx.fillStyle = 'rgba(14,8,4,0.62)';
      ctx.fillRect(x, y + rowH - 4, w, 4);
      x += w;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Weathered stitched hide/canvas texture for Ironcrag Quarry A-frame Raider War Tents
function createHideCanvasTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7e6349';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(9917);
  // Subtle canvas weave
  for (let i = 0; i < 512; i += 4) {
    ctx.fillStyle = i % 8 === 0 ? 'rgba(255,235,205,0.06)' : 'rgba(28,18,10,0.07)';
    ctx.fillRect(i, 0, 2, 512);
    ctx.fillRect(0, i, 512, 2);
  }
  // Organic weather stains & patched leather panels
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(62,42,26,0.16)' : 'rgba(168,138,102,0.14)';
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 512, 16 + rand() * 44, 12 + rand() * 34, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stitched seams & dark crimson raider stripe along lower hem
  ctx.fillStyle = 'rgba(116, 36, 26, 0.78)';
  ctx.fillRect(0, 412, 512, 46);
  ctx.fillStyle = 'rgba(34, 20, 12, 0.65)';
  ctx.fillRect(0, 408, 512, 5);
  ctx.fillRect(0, 458, 512, 5);
  ctx.strokeStyle = 'rgba(32, 20, 12, 0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  for (const sx of [128, 256, 384]) {
    ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, 512); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 4 Crisp Seamless 512x512 Tiled Terrain Detail Textures (ZERO blurry polka-dot blobs!)
function createGrassDetailTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4e6b35';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(2101);
  // Subtle mossy loam variation
  for (let i = 0; i < 320; i++) {
    const x = rand() * 512, y = rand() * 512, r = 10 + rand() * 26;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(94, 122, 50, 0.22)' : 'rgba(42, 66, 28, 0.24)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Thousands of crisp individual grass blade strokes
  for (let i = 0; i < 6500; i++) {
    const x = rand() * 512, y = rand() * 512;
    const len = 5 + rand() * 11;
    const ang = -Math.PI * 0.5 + (rand() - 0.5) * 0.9;
    const pick = rand();
    ctx.strokeStyle = pick < 0.35 ? 'rgba(118, 148, 62, 0.55)' : (pick < 0.72 ? 'rgba(58, 86, 36, 0.58)' : 'rgba(156, 168, 78, 0.38)');
    ctx.lineWidth = 1.1 + rand() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createDirtDetailTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b6d49';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(2202);
  // Layered packed earth patches
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(162, 132, 92, 0.22)' : 'rgba(88, 64, 40, 0.24)';
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 512, 8 + rand() * 24, 5 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine granular grit & embedded trail pebbles
  for (let i = 0; i < 5200; i++) {
    const x = rand() * 512, y = rand() * 512;
    const r = 0.8 + rand() * 2.4;
    ctx.fillStyle = rand() > 0.48 ? 'rgba(196, 168, 126, 0.42)' : 'rgba(56, 38, 22, 0.46)';
    ctx.fillRect(x, y, r, r);
  }
  for (let i = 0; i < 160; i++) {
    const x = rand() * 512, y = rand() * 512;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(148, 134, 114, 0.65)' : 'rgba(78, 66, 54, 0.65)';
    ctx.beginPath();
    ctx.ellipse(x, y, 2.5 + rand() * 4.5, 1.8 + rand() * 3.0, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createCobbleDetailTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  // Dark recessed mortar bed
  ctx.fillStyle = '#473e34';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(2303);
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 6 + (r % 2);
    const colW = 512 / cols;
    const xOff = (r % 2) * (colW * 0.48);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + xOff;
      const y = r * rowH;
      const pad = 4;
      const w = colW - pad * 2;
      const h = rowH - pad * 2;
      const v = Math.floor((rand() - 0.5) * 34);
      const warm = Math.floor((rand() - 0.5) * 14);
      // Stone body
      ctx.fillStyle = `rgb(${148 + v + warm}, ${136 + v}, ${118 + v - warm})`;
      ctx.beginPath();
      ctx.roundRect(x + pad, y + pad, w, h, 7);
      ctx.fill();
      // Top-left sunlit bevel highlight
      ctx.strokeStyle = 'rgba(232, 220, 196, 0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + pad + 6, y + pad + h - 4);
      ctx.lineTo(x + pad + 4, y + pad + 6);
      ctx.lineTo(x + pad + w - 6, y + pad + 4);
      ctx.stroke();
      // Surface grain speckles
      for (let s = 0; s < 14; s++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,225,0.14)' : 'rgba(42,34,26,0.18)';
        ctx.fillRect(x + pad + 4 + rand() * (w - 8), y + pad + 4 + rand() * (h - 8), 2.5, 2.5);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createRockDetailTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7c6a56';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(2404);
  // Angular fractured stone strata & quarry shale slabs
  for (let i = 0; i < 180; i++) {
    const cx = rand() * 512, cy = rand() * 512;
    const rx = 14 + rand() * 38, ry = 10 + rand() * 24;
    const v = Math.floor((rand() - 0.5) * 44);
    ctx.fillStyle = `rgb(${126 + v}, ${110 + v}, ${92 + v})`;
    ctx.beginPath();
    const sides = 5 + Math.floor(rand() * 3);
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2 + (rand() - 0.5) * 0.4;
      const px = cx + Math.cos(a) * rx * (0.75 + rand() * 0.35);
      const py = cy + Math.sin(a) * ry * (0.75 + rand() * 0.35);
      if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(34, 26, 20, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  // Sharp dark rock crevices & grit
  for (let i = 0; i < 3600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(215, 198, 174, 0.24)' : 'rgba(26, 20, 16, 0.34)';
    ctx.fillRect(rand() * 512, rand() * 512, 1.8 + rand() * 2.2, 1.8 + rand() * 2.2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Low-frequency 512x512 RGBA biome weight map:
// R = Village Cobblestone Plaza, G = Dirt Roads / Sparring Ring / Creek Banks, B = Quarry Shale & Cinder Keep Rock
function createBiomeWeightTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const toU = (wx) => ((wx + 130) / 260) * size;
  const toV = (wz) => ((wz + 155) / 300) * size;

  ctx.fillStyle = 'rgb(0, 0, 0)'; // default = 100% Woodland Grass
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'lighter';

  // B channel: Ironcrag Quarry rocky ridge (Northwest)
  const qGrad = ctx.createRadialGradient(toU(-62), toV(-26), 14, toU(-62), toV(-26), 115);
  qGrad.addColorStop(0, 'rgb(0, 0, 245)');
  qGrad.addColorStop(0.65, 'rgb(0, 0, 175)');
  qGrad.addColorStop(1, 'rgb(0, 0, 0)');
  ctx.fillStyle = qGrad;
  ctx.fillRect(0, 0, size, size);

  // B channel: Cinder Keep Summit volcanic courtyard (North)
  const kGrad = ctx.createRadialGradient(toU(0), toV(-116), 14, toU(0), toV(-116), 74);
  kGrad.addColorStop(0, 'rgb(0, 0, 255)');
  kGrad.addColorStop(0.75, 'rgb(0, 0, 220)');
  kGrad.addColorStop(1, 'rgb(0, 0, 0)');
  ctx.fillStyle = kGrad;
  ctx.fillRect(0, 0, size, size);

  // R channel: Emberhollow Village cobbled central plaza
  const pGrad = ctx.createRadialGradient(toU(0), toV(84), 8, toU(0), toV(84), 56);
  pGrad.addColorStop(0, 'rgb(245, 0, 0)');
  pGrad.addColorStop(0.68, 'rgb(185, 0, 0)');
  pGrad.addColorStop(1, 'rgb(0, 0, 0)');
  ctx.fillStyle = pGrad;
  ctx.fillRect(0, 0, size, size);

  // G channel: Travis's Sparring Ring dirt circle at (34, 71)
  const sGrad = ctx.createRadialGradient(toU(34), toV(71), 6, toU(34), toV(71), 20);
  sGrad.addColorStop(0, 'rgb(0, 240, 0)');
  sGrad.addColorStop(1, 'rgb(0, 0, 0)');
  ctx.fillStyle = sGrad;
  ctx.fillRect(0, 0, size, size);

  // G channel: Pinecrest Creek sandy/pebbled banks
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgb(0, 210, 0)';
  ctx.lineWidth = 24;
  ctx.beginPath();
  for (let wx = -130; wx <= 130; wx += 4) {
    const u = toU(wx);
    const v = toV(getCreekZ(wx));
    if (wx === -130) ctx.moveTo(u, v); else ctx.lineTo(u, v);
  }
  ctx.stroke();

  // G channel: Frontier dirt roads & trails
  const roads = [
    [[0, 96], [0, 84], [0, 62], [0, 44], [0, 22], [0, -10], [0, -56], [0, -112]],
    [[-16, 94], [-15, 76], [0, 80], [16, 94]],
    [[0, 80], [12, 71], [34, 71]],
    [[12, 71], [38, 58], [42, 46], [56, 26], [76, 12]],
    [[0, 20], [-26, 8], [-48, -14], [-62, -26], [-76, -44]],
  ];
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgb(0, 235, 0)';
  ctx.lineWidth = 9.5;
  for (const pts of roads) {
    ctx.beginPath();
    pts.forEach(([x, z], i) => i === 0 ? ctx.moveTo(toU(x), toV(z)) : ctx.lineTo(toU(x), toV(z)));
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

// Multi-biome high-frequency tiled PBR terrain material (1 draw call, full Three.js lighting + shadows)
function createTerrainMaterial() {
  const biomeMap = createBiomeWeightTexture();
  const grassTex = createGrassDetailTex();
  const dirtTex = createDirtDetailTex();
  const cobbleTex = createCobbleDetailTex();
  const rockTex = createRockDetailTex();

  const mat = new THREE.MeshStandardMaterial({
    map: biomeMap,
    roughness: 0.90,
    metalness: 0.03,
    envMapIntensity: 0.52,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrassTex = { value: grassTex };
    shader.uniforms.uDirtTex = { value: dirtTex };
    shader.uniforms.uCobbleTex = { value: cobbleTex };
    shader.uniforms.uRockTex = { value: rockTex };

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_pars_fragment>',
      `#include <map_pars_fragment>
      uniform sampler2D uGrassTex;
      uniform sampler2D uDirtTex;
      uniform sampler2D uCobbleTex;
      uniform sampler2D uRockTex;
      `
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#ifdef USE_MAP
        vec4 bW = texture2D( map, vMapUv );
        vec2 tileUv = vMapUv * vec2(52.0, 60.0);
        float macro = 0.92 + 0.16 * sin(vMapUv.x * 37.0 + sin(vMapUv.y * 29.0)) * cos(vMapUv.y * 41.0);

        vec3 cGrass  = texture2D( uGrassTex,  tileUv ).rgb * macro;
        vec3 cDirt   = texture2D( uDirtTex,   tileUv * 1.15 ).rgb * (0.95 + 0.10 * macro);
        vec3 cCobble = texture2D( uCobbleTex, tileUv * 1.28 ).rgb;
        vec3 cRock   = texture2D( uRockTex,   tileUv * 0.95 ).rgb;

        float wCob = bW.r;
        float wDir = bW.g * (1.0 - wCob * 0.62);
        float wRck = bW.b;
        float wGrs = max(0.0, 1.0 - (wCob + wDir + wRck));
        float invT = 1.0 / max(0.001, wGrs + wCob + wDir + wRck);

        vec3 splatCol = (cGrass * wGrs + cCobble * wCob + cDirt * wDir + cRock * wRck) * invT;

        // Scorched volcanic stone on Cinder Keep summit (north: vMapUv.y < 0.27)
        float cinderMask = smoothstep(0.30, 0.17, vMapUv.y) * smoothstep(0.24, 0.38, vMapUv.x) * smoothstep(0.76, 0.62, vMapUv.x);
        splatCol = mix(splatCol, cRock * vec3(0.56, 0.50, 0.48), cinderMask * 0.85);

        // Rich mossy woodland shade in Pinecrest Woods (east)
        float pineMask = smoothstep(0.56, 0.72, vMapUv.x) * smoothstep(0.30, 0.46, vMapUv.y) * smoothstep(0.76, 0.60, vMapUv.y);
        splatCol *= mix(vec3(1.0), vec3(0.84, 0.92, 0.78), pineMask * 0.62);

        diffuseColor *= vec4( splatCol, 1.0 );
      #endif`
    );
  };

  return mat;
}

// Create warm Golden-Hour Sunset Sky Dome + PMREM IBL Environment
function buildGoldenHourSkyAndIBL(scene, renderer) {
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 512; skyCanvas.height = 256;
  const ctx = skyCanvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.00, '#294872'); // zenith deep twilight blue
  grad.addColorStop(0.28, '#5a7ca0'); // upper sky soft slate blue
  grad.addColorStop(0.50, '#cc956c'); // warm peach-gold
  grad.addColorStop(0.62, '#f4b672'); // bright golden-hour horizon
  grad.addColorStop(0.75, '#c48356'); // warm ground bounce
  grad.addColorStop(1.00, '#5a4332'); // nadir earth bounce
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft golden sun glow in the sky
  const sunG = ctx.createRadialGradient(135, 138, 4, 135, 138, 78);
  sunG.addColorStop(0.0, 'rgba(255, 250, 224, 0.98)');
  sunG.addColorStop(0.2, 'rgba(255, 214, 138, 0.65)');
  sunG.addColorStop(0.6, 'rgba(248, 160, 88, 0.22)');
  sunG.addColorStop(1.0, 'rgba(248, 160, 88, 0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(0, 0, 512, 256);

  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.mapping = THREE.EquirectangularReflectionMapping;

  // Generate real PMREM IBL environment map for metallic steel, stone & foliage reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(skyTex);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();

  // Visible sky dome
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(142, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  scene.add(skyDome);
  return skyDome;
}

export class World {
  constructor(scene, renderer, loader) {
    this.rootScene = scene;
    this.worldGroup = new THREE.Group();
    this.worldGroup.name = 'EmberhollowWorldGroup';
    this.rootScene.add(this.worldGroup);
    this.scene = this.worldGroup;
    this.renderer = renderer;
    this.activeLevel = 'level1';
    this.chests = [];
    this.herbs = [];
    this.ingots = [];
    this.waystones = [];
    this.realmGates = [];
    this.loader = loader;
    this.modelCache = new Map();
    this.colliders = [];   // { x, z, r }
    this.crates = [];      // smashable prop_crates_stacked.glb
    this.relicShrines = new Map();
    this.beaconFire = null;
    this.beaconLight = null;
    this.beaconEmbers = null;
    this.forgeFlames = [];
    this.campfireFlames = [];
    this.brazierFlames = [];
    this.waterMesh = null;
    this.waterTex = null;
    this.fireflies = null;
    this.sunLight = null;
    this.wildlife = [];
    this.hawk = null;
    this.cullGroups = [];  // { obj, x, z, maxDist } for smart distance culling
  }

  async loadModel(url) {
    if (this.modelCache.has(url)) return this.modelCache.get(url);
    const gltf = await new Promise((resolve) => {
      this.loader.load(url, resolve, undefined, () => resolve(null));
    });
    this.modelCache.set(url, gltf);
    return gltf;
  }

  // Place a single .glb model normalized to targetHeight with ground alignment
  placeSingleGLB(gltf, x, z, targetHeight, rotY = 0, options = {}) {
    if (!gltf || !gltf.scene) return null;
    const clone = gltf.scene.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const sz = new THREE.Vector3();
    const ctr = new THREE.Vector3();
    box.getSize(sz);
    box.getCenter(ctr);
    const sc = sz.y > 0.01 ? targetHeight / sz.y : 1;

    const group = new THREE.Group();
    clone.scale.setScalar(sc);
    clone.position.set(-ctr.x * sc, -box.min.y * sc, -ctr.z * sc);
    clone.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = options.castShadow ?? false;
        o.receiveShadow = true;
        o.frustumCulled = true;
        if (o.material) {
          o.material.envMapIntensity = 0.85;
        }
      }
    });
    group.add(clone);
    const y = (options.yOverride ?? getHeight(x, z)) + (options.yOffset ?? -0.04);
    group.position.set(x, y, z);
    group.rotation.y = rotY;
    this.scene.add(group);
    if (options.collideR > 0) {
      const col = { x, z, r: options.collideR };
      this.colliders.push(col);
      group.userData.collider = col;
    }
    if (options.cullDist) {
      this.cullGroups.push({ obj: group, x, z, maxDist: options.cullDist });
    }
    return group;
  }

  // Build an InstancedMesh batch from a .glb model with tight regional boundingSphere for frustum culling
  buildInstancedGLB(gltf, placements, baseHeight, castShadow = false) {
    if (!gltf || !gltf.scene || placements.length === 0) return [];
    gltf.scene.updateMatrixWorld(true);
    const rootBox = new THREE.Box3().setFromObject(gltf.scene);
    const rootSz = new THREE.Vector3();
    const rootCtr = new THREE.Vector3();
    rootBox.getSize(rootSz);
    rootBox.getCenter(rootCtr);
    const normSc = rootSz.y > 0.01 ? baseHeight / rootSz.y : 1;

    const meshes = [];
    gltf.scene.traverse((o) => {
      if (o.isMesh && o.geometry) meshes.push(o);
    });

    const created = [];
    const dummy = new THREE.Object3D();
    const localMat = new THREE.Matrix4();
    const normMat = new THREE.Matrix4().compose(
      new THREE.Vector3(-rootCtr.x * normSc, -rootBox.min.y * normSc, -rootCtr.z * normSc),
      new THREE.Quaternion(),
      new THREE.Vector3(normSc, normSc, normSc)
    );
    const finalMat = new THREE.Matrix4();

    // Compute regional bounding sphere for clean frustum culling
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of placements) {
      const py = p.y ?? getHeight(p.x, p.z);
      if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
      if (py < minY) minY = py; if (py + baseHeight * (p.s || 1) > maxY) maxY = py + baseHeight * (p.s || 1);
      if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z;
    }
    const sphereCenter = new THREE.Vector3((minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5);
    const sphereRadius = Math.hypot((maxX - minX) * 0.5, (maxY - minY) * 0.5, (maxZ - minZ) * 0.5) + baseHeight;

    for (const srcMesh of meshes) {
      const mat = Array.isArray(srcMesh.material) ? srcMesh.material[0] : srcMesh.material;
      if (mat) mat.envMapIntensity = 0.8;
      const im = new THREE.InstancedMesh(srcMesh.geometry, mat, placements.length);
      im.castShadow = castShadow;
      im.receiveShadow = true;
      im.frustumCulled = true;

      // Bake source mesh world transform + normalization
      localMat.copy(normMat).multiply(srcMesh.matrixWorld);

      for (let i = 0; i < placements.length; i++) {
        const p = placements[i];
        const s = p.s ?? 1;
        const py = (p.y ?? getHeight(p.x, p.z)) + (p.yOffset ?? -0.08);
        dummy.position.set(p.x, py, p.z);
        dummy.rotation.set(0, p.rotY ?? 0, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        finalMat.copy(dummy.matrix).multiply(localMat);
        im.setMatrixAt(i, finalMat);
        if (p.collideR > 0) {
          this.colliders.push({ x: p.x, z: p.z, r: p.collideR });
        }
      }
      im.instanceMatrix.needsUpdate = true;
      im.boundingSphere = new THREE.Sphere(sphereCenter.clone(), sphereRadius);
      this.scene.add(im);
      this.cullGroups.push({ obj: im, x: sphereCenter.x, z: sphereCenter.z, maxDist: sphereRadius + 8 });
      created.push(im);
    }
    return created;
  }

  async build(onProgress = () => {}) {
    // 1. Golden-Hour Sky Dome, PMREM IBL, Fog & Lighting
    this.skyDome = buildGoldenHourSkyAndIBL(this.rootScene, this.renderer);
    this.worldGroup.add(this.skyDome);
    this.rootScene.fog = new THREE.FogExp2(0xd8a87a, 0.0056);

    const hemi = new THREE.HemisphereLight(0xffe6bd, 0x4b553c, 0.78);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffcf8a, 2.25);
    sun.position.set(-48, 52, 34);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 6;
    sun.shadow.camera.far = 140;
    const d = 34;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sunLight = sun;

    // 2. Sculpted 260m x 300m Terrain Mesh (104 x 120 = 24,960 tris, 1 draw call)
    onProgress(12, 'Sculpting golden-hour valley terrain…');
    const tGeo = new THREE.PlaneGeometry(260, 300, 56, 64);
    tGeo.rotateX(-Math.PI / 2);
    tGeo.translate(0, 0, -5); // z: -155..+145
    const pos = tGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, getTerrainHeight(pos.getX(i), pos.getZ(i)));
    }
    tGeo.computeVertexNormals();
    const terrainMat = createTerrainMaterial();
    const terrain = new THREE.Mesh(tGeo, terrainMat);
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // 3. Animated Shimmering Pinecrest Creek Water Surface
    this.waterTex = createWaterTexture();
    const waterGeo = new THREE.PlaneGeometry(256, 26, 64, 4);
    waterGeo.rotateX(-Math.PI / 2);
    const wPos = waterGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const localZ = wPos.getZ(i);
      wPos.setZ(i, getCreekZ(wx) + localZ);
      wPos.setY(i, -0.35);
    }
    waterGeo.computeVertexNormals();
    const waterMat = new THREE.MeshStandardMaterial({
      map: this.waterTex,
      color: 0x8ad0dc,
      roughness: 0.16,
      metalness: 0.55,
      transparent: true,
      opacity: 0.86,
      envMapIntensity: 1.35,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // 4. Load all real .glb architecture, foliage, prop & wildlife models in parallel
    onProgress(28, 'Loading 3D cottages, pines, oaks & props…');
    const modelUrls = [
      '../models/farmhouse_cottage.glb',
      '../models/wooden_barn.glb',
      '../models/stone_wishing_well.glb',
      '../models/tall_pine_tree.glb',
      '../models/gnarled_oak_tree.glb',
      '../models/mossy_boulder.glb',
      '../models/mossy_rock_cluster.glb',
      '../models/lantern_post.glb',
      '../models/campfire_stones.glb',
      '../models/supply_cart.glb',
      '../models/wooden_signpost.glb',
      '../models/prop_crates_stacked.glb',
      '../models/barrel_crate_cluster.glb',
      '../models/storage_chest.glb',
      '../models/tree_stump_logs.glb',
      '../models/timber_fence.glb',
      '../models/fern_02.glb',
      '../models/wine_barrel_01.glb',
      '../models/q_hay.glb',
      '../models/fox.glb',
      '../models/chicken.glb',
      '../models/hawk_meshy.glb',
    ];
    await Promise.all(modelUrls.map((u) => this.loadModel(u)));
    onProgress(62, 'Building Emberhollow Village & landmarks…');

    const masonryTex = createMasonryTexture();
    const timberTex = createTimberTexture();
    const shingleTex = createShingleTexture();
    const hideTex = createHideCanvasTexture();

    // 5. Build Handcrafted Hero Centerpieces & Bridges
    this.buildGreatBeacon(0, 84, masonryTex);
    this.buildEdBlacksmithForge(-17.8, 72.5, masonryTex, timberTex, shingleTex);
    for (const b of BRIDGES) {
      this.buildTimberBridge(b, timberTex, masonryTex);
    }

    // 6. Place Real .glb Village Architecture (Spacious Frontier Terrace)
    const cottage = this.modelCache.get('../models/farmhouse_cottage.glb');
    const barn = this.modelCache.get('../models/wooden_barn.glb');
    const well = this.modelCache.get('../models/stone_wishing_well.glb');
    const cart = this.modelCache.get('../models/supply_cart.glb');
    const signpost = this.modelCache.get('../models/wooden_signpost.glb');
    const chest = this.modelCache.get('../models/storage_chest.glb');
    const barrels = this.modelCache.get('../models/barrel_crate_cluster.glb');
    const logs = this.modelCache.get('../models/tree_stump_logs.glb');
    const hay = this.modelCache.get('../models/q_hay.glb');
    const wineBarrel = this.modelCache.get('../models/wine_barrel_01.glb');
    const campfireGltf = this.modelCache.get('../models/campfire_stones.glb');

    // Leslie's Apothecary Cottage (Southwest Terrace)
    this.placeSingleGLB(cottage, -21.5, 81.5, 6.0, 0.85, { castShadow: false, collideR: 4.3, cullDist: 65 });
    // Charli's Outpost Hall & Vault (Southeast Terrace)
    this.placeSingleGLB(barn, 22.8, 82.0, 6.8, -0.85, { castShadow: false, collideR: 4.8, cullDist: 65 });
    // Village Stone Wishing Well (South-East of Beacon)
    this.placeSingleGLB(well, 8.8, 86.2, 3.0, 0.4, { castShadow: false, collideR: 1.5, cullDist: 65 });
    // Supply Cart, Vault Chest, Signpost, Hay & Logs
    this.placeSingleGLB(cart, 15.8, 88.5, 2.1, -0.6, { castShadow: false, collideR: 1.5, cullDist: 62 });
    this.placeSingleGLB(chest, 18.8, 82.5, 1.05, -1.2, { castShadow: false, collideR: 0.8, cullDist: 60 });
    this.placeSingleGLB(signpost, 9.2, 70.2, 2.6, -0.4, { castShadow: true, collideR: 0.45, cullDist: 85 });
    this.placeSingleGLB(logs, -22.0, 82.0, 1.25, 0.6, { castShadow: false, collideR: 1.0, cullDist: 80 });
    this.placeSingleGLB(hay, 29.0, 92.0, 1.45, 0.2, { castShadow: false, collideR: 1.0, cullDist: 80 });

    // Crossroads Signpost north of Main Bridge
    this.placeSingleGLB(signpost, 4.8, 18.0, 2.7, 0.35, { castShadow: true, collideR: 0.45, cullDist: 85 });

    // Ironcrag Quarry Raider Camp — Handcrafted Pitched A-Frame War Tents + Real .glb Props (ZERO flat box canopies!)
    this.buildRaiderWarTents(hideTex, timberTex);
    this.placeSingleGLB(signpost, -38.0, 12.0, 2.7, 0.85, { castShadow: true, collideR: 0.45, cullDist: 85 });
    this.placeSingleGLB(campfireGltf, -57.5, -23.5, 0.72, 0, { castShadow: false, collideR: 1.25, cullDist: 95 });
    this.buildCampfireFlames(-57.5, -23.5);
    this.placeSingleGLB(cart, -50.5, -19.0, 2.1, 1.1, { castShadow: true, collideR: 1.6, cullDist: 90 });

    // 7. Regional Instanced .glb Foliage, Rocks, Lanterns, Tents & Fences (ZERO Cone Trees!)
    onProgress(74, 'Planting instanced pine forests, oaks & boulders…');
    this.populateInstancedProps();

    // 8. Cinder Keep Summit Ruins (Stone Columns, Ruined Lintels & Roaring Braziers)
    this.buildCinderKeepRuins(masonryTex);

    // 9. Three Ember Relic Shrines
    for (const rel of RELICS) {
      this.buildRelicShrine(rel, masonryTex);
    }

    // 10. Smashable Loot Crates (real prop_crates_stacked.glb)
    this.spawnSmashableCrates();

    // 11. Instanced Swaying Meadow Grass & Wildflowers + Golden Fireflies
    this.buildInstancedGrassAndFlowers();
    this.buildFireflies();

    // 12. Animated Living Wildlife (Fox near creek, Chicken by cottage, Hawk soaring overhead)
    this.spawnWildlife();

    // 13. Dense Corridors between objectives (eliminates empty fields!)
    await this.buildLevel1Corridors(masonryTex, timberTex);

    // 14. Interactive Chests, Herbs, Ingots, Waystones & Realm Gates
    await this.spawnInteractiveWorldObjects('level1', masonryTex);

    onProgress(86, 'Spawning animated hero, family cast & foes…');
  }

  clearLevel() {
    this.rootScene.remove(this.worldGroup);
    this.worldGroup = new THREE.Group();
    this.worldGroup.name = 'EmberhollowWorldGroup';
    this.rootScene.add(this.worldGroup);
    this.scene = this.worldGroup;
    this.colliders = [];
    this.crates = [];
    this.chests = [];
    this.herbs = [];
    this.ingots = [];
    this.waystones = [];
    this.realmGates = [];
    this.relicShrines = new Map();
    this.beaconFire = null;
    this.beaconLight = null;
    this.beaconEmbers = null;
    this.forgeFlames = [];
    this.campfireFlames = [];
    this.brazierFlames = [];
    this.waterMesh = null;
    this.waterTex = null;
    this.fireflies = null;
    this.sunLight = null;
    this.skyDome = null;
    this.wildlife = [];
    this.hawk = null;
    this.cullGroups = [];
  }

  async buildLevel(levelId, onProgress = () => {}) {
    this.clearLevel();
    this.activeLevel = levelId;
    setActiveLevel(levelId);
    if (levelId === 'level1') {
      await this.build(onProgress);
    } else if (levelId === 'level2') {
      await this.buildLevel2(onProgress);
    } else {
      await this.buildLevel3(onProgress);
    }
  }

  // Eliminate big empty fields between Village, Pinecrest Woods, Ironcrag Quarry & Cinder Keep!
  async buildLevel1Corridors(masonryTex, timberTex) {
    const [signGltf, logsGltf, rockClustGltf, campGltf] = await Promise.all([
      this.loadModel('../models/wooden_signpost.glb'),
      this.loadModel('../models/tree_stump_logs.glb'),
      this.loadModel('../models/mossy_rock_cluster.glb'),
      this.loadModel('../models/campfire_stones.glb'),
    ]);

    // Regionalized corridor batches (East / West / North) so off-trail props distance-cull cleanly (<75 calls, <140k tris!)
    const placeRegional = (gltf, list, baseH) => {
      const east  = list.filter(p => p.x >= 10);
      const west  = list.filter(p => p.x <= -10);
      const north = list.filter(p => p.x > -10 && p.x < 10);
      for (const batch of [east, west, north]) {
        if (batch.length) this.buildInstancedGLB(gltf, batch, baseH, false);
      }
    };

    placeRegional(signGltf, [
      { x: 5.5,  z: 56,  rotY: -0.6, s: 1.0, collideR: 0.45 },
      { x: 24,   z: 44,  rotY: -1.1, s: 1.0, collideR: 0.45 },
      { x: -16,  z: 42,  rotY: 0.9,  s: 1.0, collideR: 0.45 },
      { x: -24,  z: 16,  rotY: 0.5,  s: 1.0, collideR: 0.45 },
      { x: 5.8,  z: -14, rotY: -0.3, s: 1.0, collideR: 0.45 },
      { x: -5.8, z: -48, rotY: 0.4,  s: 1.0, collideR: 0.45 },
    ], 2.6);

    placeRegional(logsGltf, [
      { x: 16, z: 48, rotY: 0.4, s: 1.0, collideR: 0.85 },
      { x: 32, z: 42, rotY: 1.8, s: 1.1, collideR: 0.85 },
      { x: -16, z: 36, rotY: 2.1, s: 1.05, collideR: 0.85 },
      { x: -28, z: 22, rotY: 0.7, s: 1.1, collideR: 0.85 },
      { x: 8,  z: 16, rotY: 2.5, s: 1.05, collideR: 0.85 },
      { x: -8, z: -22, rotY: 0.3, s: 1.1, collideR: 0.85 },
      { x: 8,  z: -42, rotY: 1.9, s: 1.05, collideR: 0.85 },
    ], 1.45);

    placeRegional(rockClustGltf, [
      { x: 18,  z: 50, rotY: 1.7, s: 1.05, collideR: 1.25 },
      { x: 36,  z: 38, rotY: 2.2, s: 1.1, collideR: 1.25 },
      { x: -20, z: 30, rotY: 0.9, s: 1.1, collideR: 1.25 },
      { x: -32, z: 14, rotY: 1.4, s: 1.15, collideR: 1.25 },
      { x: -8,  z: 8,  rotY: 2.8, s: 1.0, collideR: 1.25 },
      { x: 8,   z: -30, rotY: 1.1, s: 1.15, collideR: 1.25 },
    ], 2.2);

    // Ruined stone watch-pillars & mile-markers along the roads (compressed into 1 draw call!)
    const ruinsGroup = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ map: masonryTex, color: 0xb0a79a, roughness: 0.88, metalness: 0.08 });
    const pillarSpots = [
      [-6.5, 42, 3.2], [6.5, 42, 2.5], [20, 38, 2.8], [-22, 22, 3.1],
      [-7.2, 6, 3.5], [7.2, 6, 2.6], [-7.2, -24, 3.8], [7.2, -24, 3.2],
      [-7.2, -48, 4.1], [7.2, -48, 3.6],
    ];
    for (const [px, pz, ph] of pillarSpots) {
      const py = getHeight(px, pz);
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.15, ph, 1.15), stoneMat);
      col.position.set(px, py + ph * 0.5 - 0.15, pz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.32, 1.42), stoneMat);
      cap.position.set(px, py + ph - 0.05, pz);
      ruinsGroup.add(col, cap);
      this.colliders.push({ x: px, z: pz, r: 0.85 });
    }
    compressStaticGroup(ruinsGroup);
    this.scene.add(ruinsGroup);

    // Abandoned roadside traveler campfires (distance-culled)
    for (const rc of [{ x: 24, z: 39 }, { x: -24, z: 26 }, { x: 11, z: -40 }]) {
      this.placeSingleGLB(campGltf, rc.x, rc.z, 0.9, 0.5, { collideR: 0.9, cullDist: 34 });
    }
  }

  async spawnInteractiveWorldObjects(levelId, masonryTex) {
    const cfg = LEVEL_INTERACTABLES[levelId];
    if (!cfg) return;
    const chestGltf = await this.loadModel('../models/storage_chest.glb');

    for (const c of cfg.chests || []) {
      const g = this.placeSingleGLB(chestGltf, c.x, c.z, 1.15, 0.4, { collideR: 0.72 }) || new THREE.Group();
      const y = getHeight(c.x, c.z);
      if (!g.parent) { g.position.set(c.x, y, c.z); this.scene.add(g); }
      const shimmer = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshBasicMaterial({ color: 0xffd95c })
      );
      shimmer.position.set(0, 1.55, 0);
      g.add(shimmer);
      this.cullGroups.push({ obj: g, x: c.x, z: c.z, maxDist: 30 });
      this.chests.push({ ...c, group: g, shimmer, opened: false });
    }

    const herbMat = new THREE.MeshStandardMaterial({ color: 0x8ef7ff, emissive: 0x2ec8e8, emissiveIntensity: 0.9, roughness: 0.3 });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x2d6b45, roughness: 0.8 });
    for (const h of cfg.herbs || []) {
      const grp = new THREE.Group();
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.10, 0.55, 5), stemMat);
      stem.position.set(0, 0.28, 0);
      const bud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), herbMat);
      bud.position.set(0, 0.62, 0);
      grp.add(stem, bud);
      grp.position.set(h.x, getHeight(h.x, h.z), h.z);
      this.scene.add(grp);
      this.cullGroups.push({ obj: grp, x: h.x, z: h.z, maxDist: 26 });
      this.herbs.push({ ...h, group: grp, collected: false });
    }

    const ingotMat = new THREE.MeshStandardMaterial({ color: 0xc2ccd8, emissive: 0xd97a1e, emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.28 });
    for (const ing of cfg.ingots || []) {
      const grp = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.28), ingotMat);
        bar.position.set((i - 1) * 0.28, 0.18 + (i === 1 ? 0.22 : 0), (i === 1 ? 0 : 0.1));
        grp.add(bar);
      }
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
      beacon.position.y = 1.15;
      grp.add(beacon);
      grp.position.set(ing.x, getHeight(ing.x, ing.z), ing.z);
      this.scene.add(grp);
      this.cullGroups.push({ obj: grp, x: ing.x, z: ing.z, maxDist: 30 });
      this.ingots.push({ ...ing, group: grp, beacon, collected: false });
    }

    const wsMat = new THREE.MeshStandardMaterial({ map: masonryTex, color: 0x8b98a8, roughness: 0.72, metalness: 0.2 });
    for (const ws of cfg.waystones || []) {
      const grp = new THREE.Group();
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.65, 2.8, 6), wsMat);
      pillar.position.y = 1.4;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({ color: 0x5c728a, emissive: 0x243448, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.5 })
      );
      crystal.position.y = 3.25;
      grp.add(pillar, crystal);
      grp.position.set(ws.x, getHeight(ws.x, ws.z), ws.z);
      this.scene.add(grp);
      this.colliders.push({ x: ws.x, z: ws.z, r: 0.85 });
      this.cullGroups.push({ obj: grp, x: ws.x, z: ws.z, maxDist: 32 });
      this.waystones.push({ ...ws, group: grp, crystal, activated: false });
    }

    const gateStoneMat = new THREE.MeshStandardMaterial({ map: masonryTex, color: 0x56525c, roughness: 0.78, metalness: 0.22 });
    for (const gate of cfg.realmGates || []) {
      const grp = new THREE.Group();
      const colL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.2, 0.95), gateStoneMat);
      colL.position.set(-2.1, 2.6, 0);
      const colR = colL.clone();
      colR.position.x = 2.1;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.95, 1.15), gateStoneMat);
      lintel.position.set(0, 5.3, 0);
      const portalDisc = new THREE.Mesh(
        new THREE.CircleGeometry(1.85, 20),
        new THREE.MeshBasicMaterial({ color: gate.color || 0x38e89e, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
      );
      portalDisc.position.set(0, 2.55, 0);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.9, 0.14, 8, 24),
        new THREE.MeshStandardMaterial({ color: gate.color || 0x38e89e, emissive: gate.color || 0x38e89e, emissiveIntensity: 1.0, roughness: 0.2 })
      );
      ring.position.set(0, 2.55, 0);
      grp.add(colL, colR, lintel, portalDisc, ring);
      grp.position.set(gate.x, getHeight(gate.x, gate.z), gate.z);
      this.scene.add(grp);
      this.cullGroups.push({ obj: grp, x: gate.x, z: gate.z, maxDist: 34 });
      this.realmGates.push({ ...gate, group: grp, portalDisc, ring });
    }
  }

  // LEVEL 2: BLACKFEN MARSH & SUNKEN ABBEY
  async buildLevel2(onProgress = () => {}) {
    const skyC = document.createElement('canvas');
    skyC.width = 16; skyC.height = 128;
    const sctx = skyC.getContext('2d');
    const sg = sctx.createLinearGradient(0, 0, 0, 128);
    sg.addColorStop(0.0, '#09181b');
    sg.addColorStop(0.45, '#153833');
    sg.addColorStop(0.76, '#2b6152');
    sg.addColorStop(1.0, '#122924');
    sctx.fillStyle = sg; sctx.fillRect(0, 0, 16, 128);
    const skyTex = new THREE.CanvasTexture(skyC);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(142, 20, 14),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    this.scene.add(this.skyDome);
    this.rootScene.fog = new THREE.FogExp2(0x1b3c35, 0.0085);

    const hemi = new THREE.HemisphereLight(0x88ebd0, 0x162620, 0.95);
    const moon = new THREE.DirectionalLight(0xa8f5de, 1.85);
    moon.position.set(-40, 56, 28);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    const d = 34;
    moon.shadow.camera.left = -d; moon.shadow.camera.right = d;
    moon.shadow.camera.top = d; moon.shadow.camera.bottom = -d;
    this.scene.add(hemi, moon, moon.target);
    this.sunLight = moon;

    const masonryTex = createMasonryTexture();
    const timberTex  = createTimberTexture();
    const waterTex   = createWaterTexture();
    this.waterTex = waterTex;

    const geo = new THREE.PlaneGeometry(256, 280, 64, 70);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vz = pos.getZ(i);
      const vy = getTerrainHeight(vx, vz);
      pos.setY(i, vy);
      const dry = smoothstep(0.5, 1.8, vy);
      cols[i * 3]     = 0.14 + dry * 0.14;
      cols[i * 3 + 1] = 0.24 + dry * 0.16;
      cols[i * 3 + 2] = 0.18 + dry * 0.10;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const grassTex = createGrassDetailTex();
    grassTex.repeat.set(36, 36);
    const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: grassTex, vertexColors: true, roughness: 0.92, metalness: 0.04,
    }));
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(250, 270),
      new THREE.MeshStandardMaterial({ map: waterTex, color: 0x1b5246, roughness: 0.25, metalness: 0.28, transparent: true, opacity: 0.86 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.72;
    this.scene.add(water);
    this.waterMesh = water;

    onProgress(35);

    const structGroup = new THREE.Group();
    const plankMat = new THREE.MeshStandardMaterial({ map: timberTex, color: 0x6b5a46, roughness: 0.86 });
    const abbeyMat = new THREE.MeshStandardMaterial({ map: masonryTex, color: 0x6b7c74, roughness: 0.88 });

    for (let z = -56; z <= 66; z += 4.2) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.28, 3.9), plankMat);
      deck.position.set(0, 1.56, z);
      structGroup.add(deck);
      for (const sx of [-3.3, 3.3]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.5, 0.28), plankMat);
        post.position.set(sx, 1.85, z);
        structGroup.add(post);
      }
    }
    for (let x = -22; x <= -4; x += 4) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.26, 4.4), plankMat);
      sp.position.set(x, 1.50, 16);
      structGroup.add(sp);
    }
    for (let x = 4; x <= 22; x += 4) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.26, 4.4), plankMat);
      sp.position.set(x, 1.50, -18);
      structGroup.add(sp);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      if (Math.abs(a - Math.PI * 0.5) < 0.45) continue;
      const px = Math.cos(a) * 20, pz = -102 + Math.sin(a) * 20;
      const py = getHeight(px, pz);
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.8, 7.5, 1.8), abbeyMat);
      col.position.set(px, py + 3.6, pz);
      structGroup.add(col);
      this.colliders.push({ x: px, z: pz, r: 1.3 });
    }
    compressStaticGroup(structGroup); this.scene.add(structGroup);

    const [oakGltf, rockGltf, fernGltf, lanternGltf, crateGltf] = await Promise.all([
      this.loadModel('../models/gnarled_oak_tree.glb'),
      this.loadModel('../models/mossy_boulder.glb'),
      this.loadModel('../models/fern_02.glb'),
      this.loadModel('../models/lantern_post.glb'),
      this.loadModel('../models/prop_crates_stacked.glb'),
    ]);
    const rng = mulberry32(20262);
    const oaks = [];
    for (let i = 0; i < 20; i++) {
      const ox = (rng() - 0.5) * 140;
      const oz = -115 + rng() * 215;
      if (Math.abs(ox) < 10 || Math.hypot(ox, oz + 102) < 24 || (oz > 65 && Math.abs(ox) < 26)) continue;
      oaks.push({ x: ox, z: oz, s: 0.9 + rng() * 0.5, rotY: rng() * 6.28, collideR: 1.0 });
    }
    this.buildInstancedGLB(oakGltf, oaks.filter(o => o.z >= 0), 9.2, false);
    this.buildInstancedGLB(oakGltf, oaks.filter(o => o.z < 0), 9.2, false);

    const rocks = [];
    for (let i = 0; i < 28; i++) {
      const rx = (rng() - 0.5) * 120;
      const rz = -110 + rng() * 200;
      if (Math.abs(rx) < 8) continue;
      rocks.push({ x: rx, z: rz, s: 0.8 + rng() * 0.7, rotY: rng() * 6.28, collideR: 1.1 });
    }
    this.buildInstancedGLB(rockGltf, rocks, 2.2, false);

    const ferns = [];
    for (let i = 0; i < 22; i++) {
      ferns.push({ x: (rng() - 0.5) * 90, z: -90 + rng() * 175, s: 0.9 + rng() * 0.6, rotY: rng() * 6.28 });
    }
    this.buildInstancedGLB(fernGltf, ferns.filter(f => f.z >= 0), 1.3, false);
    this.buildInstancedGLB(fernGltf, ferns.filter(f => f.z < 0), 1.3, false);

    const lanterns = [
      { x: -4.2, z: 62 }, { x: 4.2, z: 62 }, { x: -4.2, z: 32 }, { x: 4.2, z: 32 },
      { x: -4.2, z: 0 },  { x: 4.2, z: 0 },  { x: -4.2, z: -32 }, { x: 4.2, z: -32 },
      { x: -12, z: -80 }, { x: 12, z: -80 },
    ];
    this.buildInstancedGLB(lanternGltf, lanterns.map(l => ({ ...l, s: 1.0, rotY: 0 })), 3.4, false);

    for (const [cx, cz] of [[-10, 74], [10, 74], [-18, 18], [18, -16], [-12, -74], [12, -74]]) {
      const mesh = this.placeSingleGLB(crateGltf, cx, cz, 1.35, 0.5, { collideR: 0.85 });
      if (mesh) this.crates.push({ mesh, x: cx, z: cz, broken: false, kind: 'crate', collider: mesh.userData.collider });
    }

    await this.spawnInteractiveWorldObjects('level2', masonryTex);
    this.buildFireflies();
    onProgress(100);
  }

  // LEVEL 3: OBSIDIAN CALDERA & ASHEN CITADEL
  async buildLevel3(onProgress = () => {}) {
    const skyC = document.createElement('canvas');
    skyC.width = 16; skyC.height = 128;
    const sctx = skyC.getContext('2d');
    const sg = sctx.createLinearGradient(0, 0, 0, 128);
    sg.addColorStop(0.0, '#120608');
    sg.addColorStop(0.45, '#3b100e');
    sg.addColorStop(0.78, '#8a2b14');
    sg.addColorStop(1.0, '#c44d18');
    sctx.fillStyle = sg; sctx.fillRect(0, 0, 16, 128);
    const skyTex = new THREE.CanvasTexture(skyC);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(142, 20, 14),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    this.scene.add(this.skyDome);
    this.rootScene.fog = new THREE.FogExp2(0x36140f, 0.0072);

    const hemi = new THREE.HemisphereLight(0xff9c6b, 0x260d0a, 0.95);
    const emberSun = new THREE.DirectionalLight(0xffa860, 2.25);
    emberSun.position.set(38, 52, -32);
    emberSun.castShadow = true;
    emberSun.shadow.mapSize.set(1024, 1024);
    const d = 34;
    emberSun.shadow.camera.left = -d; emberSun.shadow.camera.right = d;
    emberSun.shadow.camera.top = d; emberSun.shadow.camera.bottom = -d;
    this.scene.add(hemi, emberSun, emberSun.target);
    this.sunLight = emberSun;

    const masonryTex = createMasonryTexture();
    const rockTex    = createRockDetailTex();
    rockTex.repeat.set(36, 36);

    const geo = new THREE.PlaneGeometry(256, 280, 110, 120);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vz = pos.getZ(i);
      const vy = getTerrainHeight(vx, vz);
      pos.setY(i, vy);
      const heat = 1 - smoothstep(0.4, 2.0, vy);
      cols[i * 3]     = 0.16 + heat * 0.45;
      cols[i * 3 + 1] = 0.13 + heat * 0.14;
      cols[i * 3 + 2] = 0.14 + heat * 0.04;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: rockTex, vertexColors: true, roughness: 0.85, metalness: 0.18,
    }));
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    const lavaTex = createWaterTexture();
    this.waterTex = lavaTex;
    const lava = new THREE.Mesh(
      new THREE.PlaneGeometry(250, 270),
      new THREE.MeshBasicMaterial({ map: lavaTex, color: 0xff4b12 })
    );
    lava.rotation.x = -Math.PI / 2;
    lava.position.y = 0.85;
    this.scene.add(lava);
    this.waterMesh = lava;

    onProgress(40);

    const citGroup = new THREE.Group();
    const obsMat = new THREE.MeshStandardMaterial({ map: masonryTex, color: 0x262028, roughness: 0.42, metalness: 0.55 });
    const glowMat = new THREE.MeshStandardMaterial({ color: 0xff6e24, emissive: 0xff3b00, emissiveIntensity: 1.4, roughness: 0.25 });

    for (let z = -52; z <= 58; z += 14) {
      for (const sx of [-9.8, 9.8]) {
        const py = getHeight(sx * 0.8, z);
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.3, 6.5, 5), obsMat);
        spire.position.set(sx, py + 3.0, z);
        const braz = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), glowMat);
        braz.position.set(sx, py + 6.7, z);
        citGroup.add(spire, braz);
        this.colliders.push({ x: sx, z, r: 1.1 });
      }
    }

    for (const sx of [-8.2, 8.2]) {
      const py = getHeight(sx, -54);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 11.5, 3.2), obsMat);
      tower.position.set(sx, py + 5.5, -54);
      citGroup.add(tower);
      this.colliders.push({ x: sx, z: -54, r: 2.0 });
    }
    const gateSpan = new THREE.Mesh(new THREE.BoxGeometry(19.6, 2.2, 2.8), obsMat);
    gateSpan.position.set(0, getHeight(0, -54) + 10.6, -54);
    citGroup.add(gateSpan);

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      if (Math.abs(a - Math.PI * 0.5) < 0.45) continue;
      const px = Math.cos(a) * 22, pz = -108 + Math.sin(a) * 22;
      const py = getHeight(px, pz);
      const mono = new THREE.Mesh(new THREE.ConeGeometry(1.8, 10.5, 5), obsMat);
      mono.position.set(px, py + 5.0, pz);
      citGroup.add(mono);
      this.colliders.push({ x: px, z: pz, r: 1.5 });
    }
    compressStaticGroup(citGroup); this.scene.add(citGroup);

    const [rockGltf, crateGltf] = await Promise.all([
      this.loadModel('../models/mossy_boulder.glb'),
      this.loadModel('../models/prop_crates_stacked.glb'),
    ]);
    const rng = mulberry32(30363);
    const boulders = [];
    for (let i = 0; i < 24; i++) {
      const rx = (rng() - 0.5) * 110;
      const rz = -110 + rng() * 200;
      if (Math.abs(rx) < 11) continue;
      boulders.push({ x: rx, z: rz, s: 1.0 + rng() * 0.8, rotY: rng() * 6.28, collideR: 1.2 });
    }
    this.buildInstancedGLB(rockGltf, boulders, 2.8, false);

    for (const [cx, cz] of [[-12, 74], [12, 74], [-20, 14], [20, -14], [-14, -76], [14, -76]]) {
      const mesh = this.placeSingleGLB(crateGltf, cx, cz, 1.35, 0.4, { collideR: 0.85 });
      if (mesh) this.crates.push({ mesh, x: cx, z: cz, broken: false, kind: 'crate', collider: mesh.userData.collider });
    }

    await this.spawnInteractiveWorldObjects('level3', masonryTex);
    this.buildFireflies();
    onProgress(100);
  }

  // Handcrafted Tiered Stone & Wrought-Iron Great Outpost Beacon
  buildGreatBeacon(x, z, masonryTex) {
    const g = new THREE.Group();
    const y = getHeight(x, z);
    g.position.set(x, y, z);

    const stoneMat = new THREE.MeshStandardMaterial({ map: masonryTex, color: 0xc8bfb2, roughness: 0.88, metalness: 0.06 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x7a7168, roughness: 0.82, metalness: 0.12 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2726, roughness: 0.42, metalness: 0.82 });

    // Two-tier octagonal mortared stone plinth
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.25, 0.55, 8), stoneMat);
    tier1.position.y = 0.27; tier1.receiveShadow = true; tier1.castShadow = true;
    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 2.15, 0.95, 8), stoneMat);
    tier2.position.y = 1.0; tier2.receiveShadow = true; tier2.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 1.82, 0.18, 8), trimMat);
    rim.position.y = 1.54;
    g.add(tier1, tier2, rim);

    // Wrought-iron brazier bowl & iron bands
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 0.92, 0.72, 10), ironMat);
    bowl.position.y = 1.98; bowl.castShadow = true;
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.07, 6, 16), ironMat);
    band.rotation.x = Math.PI / 2; band.position.y = 2.30;
    g.add(bowl, band);

    // Glowing ember coal bed
    const coalMat = new THREE.MeshStandardMaterial({
      color: 0x3b1808, emissive: 0xff5a16, emissiveIntensity: 1.4, roughness: 0.85,
    });
    const coals = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.25, 0.22, 10), coalMat);
    coals.position.y = 2.26;
    g.add(coals);

    // Multi-tongue animated Beacon Fire group
    const fireGroup = new THREE.Group();
    fireGroup.position.y = 2.38;
    const mainFlame = createPainterlyFlame(1.9, 2.3);
    mainFlame.userData.keepDynamic = true;
    mainFlame.userData.phase = 0;
    const subFlame = createPainterlyFlame(1.3, 1.65);
    subFlame.rotation.y = Math.PI * 0.25;
    subFlame.userData.keepDynamic = true;
    subFlame.userData.phase = 1.7;
    fireGroup.add(mainFlame, subFlame);
    fireGroup.scale.setScalar(0.32); // dim ember until Relics returned
    g.add(fireGroup);
    this.beaconFire = fireGroup;

    const light = new THREE.PointLight(0xff8e36, 3.2, 24, 1.5);
    light.position.y = 3.8;
    g.add(light);
    this.beaconLight = light;

    compressStaticGroup(g);
    this.scene.add(g);
    this.colliders.push({ x, z, r: 3.15 });
  }

  setBeaconLevel(relitCount) {
    if (!this.beaconFire || !this.beaconLight) return;
    const scales = [0.32, 0.78, 1.25, 1.85];
    const intensities = [3.0, 6.2, 9.8, 14.5];
    const s = scales[Math.min(3, relitCount)];
    this.beaconFire.scale.setScalar(s);
    this.beaconLight.intensity = intensities[Math.min(3, relitCount)];
  }

  // Handcrafted Mortared-Stone Blacksmith Hearth, Awning & Iron Horn Anvil for Ed
  buildEdBlacksmithForge(x, z, masonryTex, timberTex, shingleTex) {
    const g = new THREE.Group();
    const y = getHeight(x, z);
    g.position.set(x, y, z);
    g.rotation.y = 0.85; // facing southeast into the village plaza

    const stoneMat = new THREE.MeshStandardMaterial({ map: masonryTex, color: 0xb5aaa0, roughness: 0.9, metalness: 0.05 });
    const darkStone = new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 0.95 });
    const timberMat = new THREE.MeshStandardMaterial({ map: timberTex, color: 0x8b623f, roughness: 0.86 });
    const roofMat = new THREE.MeshStandardMaterial({ map: shingleTex || timberTex, color: 0xb8967a, roughness: 0.86 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x2e3136, roughness: 0.36, metalness: 0.86 });

    // Mortared stone hearth base & back chimney
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 2.2), stoneMat);
    base.position.set(0, 0.6, -0.4); base.castShadow = true; base.receiveShadow = true;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.2, 1.4), stoneMat);
    chimney.position.set(0, 2.8, -0.95); chimney.castShadow = true; chimney.receiveShadow = true;
    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.25, 1.65), darkStone);
    chimneyCap.position.set(0, 4.95, -0.95);
    g.add(base, chimney, chimneyCap);

    // Soot-dark recessed firebox opening & wrought-iron flue hood
    const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 0.85), darkStone);
    firebox.position.set(0, 1.55, -0.35);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.25, 1.15, 4), ironMat);
    hood.rotation.y = Math.PI * 0.25;
    hood.position.set(0, 2.55, -0.15);
    g.add(firebox, hood);

    // Glowing coal bed + animated forge flames
    const coals = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.24, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x421406, emissive: 0xff5212, emissiveIntensity: 2.2, roughness: 0.8 })
    );
    coals.position.set(0, 1.25, -0.05);
    g.add(coals);

    const fl = createPainterlyFlame(1.05, 1.05);
    fl.position.set(0, 1.25, -0.05);
    fl.userData.keepDynamic = true;
    fl.userData.phase = 0.5;
    g.add(fl);
    this.forgeFlames.push(fl);
    const fLight = new THREE.PointLight(0xff7828, 4.2, 16, 1.6);
    fLight.position.set(0, 2.0, 0.9);
    g.add(fLight);

    // Timber awning posts & sloped shingled roof
    const postPositions = [[-2.3, 1.7], [2.3, 1.7], [-2.3, -1.5], [2.3, -1.5]];
    for (const [px, pz] of postPositions) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 3.25, 7), timberMat);
      post.position.set(px, 1.62, pz);
      post.castShadow = true;
      g.add(post);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 4.2), roofMat);
    roof.position.set(0, 3.35, 0.15);
    roof.rotation.x = 0.16;
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

    // Sculpted Anvil on timber chopping stump in front-right of hearth
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.72, 9), timberMat);
    stump.position.set(1.35, 0.36, 1.65); stump.castShadow = true;
    const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.36), ironMat);
    anvilBase.position.set(1.35, 0.78, 1.65);
    const anvilWaist = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.24), ironMat);
    anvilWaist.position.set(1.35, 0.95, 1.65);
    const anvilFace = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.30), ironMat);
    anvilFace.position.set(1.35, 1.12, 1.65); anvilFace.castShadow = true;
    const anvilHorn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 7), ironMat);
    anvilHorn.rotation.z = -Math.PI * 0.5;
    anvilHorn.position.set(1.92, 1.12, 1.65);
    g.add(stump, anvilBase, anvilWaist, anvilFace, anvilHorn);

    // Quenching water barrel on left
    const trough = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.76, 10), timberMat);
    trough.position.set(-1.65, 0.38, 1.55);
    const waterTop = new THREE.Mesh(
      new THREE.CircleGeometry(0.36, 10),
      new THREE.MeshStandardMaterial({ color: 0x386e7a, roughness: 0.15, metalness: 0.5 })
    );
    waterTop.rotation.x = -Math.PI / 2;
    waterTop.position.set(-1.65, 0.77, 1.55);
    g.add(trough, waterTop);

    compressStaticGroup(g);
    this.scene.add(g);
    this.colliders.push({ x, z, r: 2.85 });
  }

  // Handcrafted Plank-and-Beam Timber Bridge spanning Pinecrest Creek
  buildTimberBridge(b, timberTex, masonryTex) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.zCenter);

    const plankMat = new THREE.MeshStandardMaterial({ map: timberTex, color: 0x9b724c, roughness: 0.86 });
    const beamMat = new THREE.MeshStandardMaterial({ map: timberTex, color: 0x6b4b30, roughness: 0.90 });
    const stoneMat = new THREE.MeshStandardMaterial({ map: masonryTex, color: 0x9d9488, roughness: 0.92 });

    // Stone abutments at both riverbanks
    for (const s of [-1, 1]) {
      const abut = new THREE.Mesh(new THREE.BoxGeometry(b.halfW * 2.15, 1.4, 2.2), stoneMat);
      abut.position.set(0, b.deckBase - 0.75, s * (b.halfL - 0.6));
      abut.receiveShadow = true;
      g.add(abut);
    }

    // Arched plank deck segments
    const segs = 12;
    const segLen = (b.halfL * 2) / segs;
    for (let i = 0; i < segs; i++) {
      const lz = -b.halfL + (i + 0.5) * segLen;
      const u = lz / b.halfL;
      const py = b.deckBase + Math.cos(u * Math.PI * 0.5) * b.arch;
      const slope = -Math.sin(u * Math.PI * 0.5) * (b.arch * Math.PI * 0.5 / b.halfL);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(b.halfW * 2.0, 0.22, segLen * 0.94), plankMat);
      plank.position.set(0, py - 0.11, lz);
      plank.rotation.x = -Math.atan(slope);
      plank.receiveShadow = true;
      plank.castShadow = true;
      g.add(plank);
    }

    // Sturdy vertical rail posts & side stringer rails
    for (const side of [-1, 1]) {
      const rx = side * (b.halfW - 0.18);
      for (let i = 0; i <= 4; i++) {
        const lz = -b.halfL + 0.8 + (i / 4) * (b.halfL * 2 - 1.6);
        const u = lz / b.halfL;
        const py = b.deckBase + Math.cos(u * Math.PI * 0.5) * b.arch;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.35, 0.22), beamMat);
        post.position.set(rx, py + 0.55, lz);
        post.castShadow = true;
        g.add(post);
      }
      // Top & mid rail beams
      for (const ryOff of [0.95, 0.48]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, b.halfL * 1.92), beamMat);
        rail.position.set(rx, b.deckBase + b.arch * 0.65 + ryOff, 0);
        g.add(rail);
      }
    }

    compressStaticGroup(g);
    this.scene.add(g);
  }

  buildCampfireFlames(x, z) {
    const y = getHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y + 0.18, z);
    const fl = createPainterlyFlame(1.35, 1.55);
    fl.position.set(0, 0.05, 0);
    fl.userData.keepDynamic = true;
    fl.userData.phase = 1.1;
    g.add(fl);
    this.campfireFlames.push(fl);
    const pt = new THREE.PointLight(0xff7e2c, 4.5, 20, 1.6);
    pt.position.y = 1.4;
    g.add(pt);
    this.scene.add(g);
  }

  // Populate Regional Instanced .glb Trees, Boulders, Lanterns, Tents, Fences & Ferns
  populateInstancedProps() {
    const pineGltf = this.modelCache.get('../models/tall_pine_tree.glb');
    const oakGltf = this.modelCache.get('../models/gnarled_oak_tree.glb');
    const boulderGltf = this.modelCache.get('../models/mossy_boulder.glb');
    const rockClusterGltf = this.modelCache.get('../models/mossy_rock_cluster.glb');
    const lanternGltf = this.modelCache.get('../models/lantern_post.glb');
    const fenceGltf = this.modelCache.get('../models/timber_fence.glb');
    const fernGltf = this.modelCache.get('../models/fern_02.glb');

    const rand = mulberry32(202612);

    // 1. Gnarled Oaks — split into Village Oaks & Woods Oaks for clean frustum culling
    const villageOaks = [
      { x: -29, z: 74, s: 1.15, rotY: 0.4, collideR: 1.4 },
      { x: 31,  z: 76, s: 1.12, rotY: 3.5, collideR: 1.3 },
    ];
    const woodsOaks = [
      { x: 26, z: 32, s: 1.12, rotY: 0.9, collideR: 1.3 },
      { x: 64, z: 36, s: 1.22, rotY: 2.6, collideR: 1.4 },
      { x: 92, z: 24, s: 1.15, rotY: 4.1, collideR: 1.4 },
    ];
    this.buildInstancedGLB(oakGltf, villageOaks, 8.6, false);
    this.buildInstancedGLB(oakGltf, woodsOaks, 8.8, false);

    // 2. Tall Pine Trees — split into 3 regional clusters (Woods, Quarry/West, North/Keep)
    const woodsPines = [
      [34, 24], [48, 42], [54, 14], [62, 46], [70, 28], [76, -8],
      [84, 26], [66, -12], [52, -4], [40, 8], [74, 40], [58, 34],
    ].map(([x, z]) => ({ x, z, s: 0.85 + rand() * 0.42, rotY: rand() * Math.PI * 2, collideR: 0.95 }));

    const westPines = [
      [-28, 62], [-38, 36], [-24, 22], [-44, 26], [-32, -8],
      [-72, -10], [-84, -26], [-68, -56], [-46, -46],
    ].map(([x, z]) => ({ x, z, s: 0.85 + rand() * 0.4, rotY: rand() * Math.PI * 2, collideR: 0.95 }));

    const northPines = [
      [-26, -66], [24, -64], [-34, -84], [32, -82], [-22, -44], [26, -36],
      [-42, -102], [42, -100], [-18, 34], [18, 32],
    ].map(([x, z]) => ({ x, z, s: 0.88 + rand() * 0.38, rotY: rand() * Math.PI * 2, collideR: 0.95 }));

    this.buildInstancedGLB(pineGltf, woodsPines, 10.5, false);
    this.buildInstancedGLB(pineGltf, westPines, 10.2, false);
    this.buildInstancedGLB(pineGltf, northPines, 10.6, false);

    // 3. Mossy Boulders — Creek banks, Woods & Quarry (split into 2 regional batches)
    const eastBoulders = [
      [-12, 42], [14, 44], [26, 48], [52, 48], [32, 34], [62, 18], [72, 2],
      [88, 12], [78, 24], [46, 12], [16, 22], [-10, 26],
    ].map(([x, z]) => ({ x, z, s: 0.8 + rand() * 0.75, rotY: rand() * Math.PI * 2, collideR: 1.25 }));

    const westBoulders = [
      [-30, 14], [-44, 6], [-62, -6], [-72, -24], [-86, -38], [-64, -46],
      [-42, -36], [-24, -56], [22, -58], [-32, -96], [34, -96],
    ].map(([x, z]) => ({ x, z, s: 0.9 + rand() * 0.85, rotY: rand() * Math.PI * 2, collideR: 1.35 }));

    this.buildInstancedGLB(boulderGltf, eastBoulders, 2.1, false);
    this.buildInstancedGLB(boulderGltf, westBoulders, 2.3, false);

    // 4. Mossy Rock Clusters (Ironcrag Quarry canyon walls & Cinder Keep ridge)
    const rockClusters = [
      { x: -46, z: -2,  s: 1.15, rotY: 0.4, collideR: 2.3 },
      { x: -78, z: -18, s: 1.30, rotY: 1.8, collideR: 2.5 },
      { x: -88, z: -48, s: 1.25, rotY: 3.1, collideR: 2.4 },
      { x: -58, z: -52, s: 1.10, rotY: 4.5, collideR: 2.2 },
      { x: -24, z: -86, s: 1.20, rotY: 0.9, collideR: 2.3 },
      { x: 24,  z: -86, s: 1.20, rotY: 2.4, collideR: 2.3 },
    ];
    this.buildInstancedGLB(rockClusterGltf, rockClusters, 3.8, false);

    // 5. (Raider War Tents built via handcrafted pitched A-frame hide tents in buildRaiderWarTents)

    // 6. Lantern Posts along Village Plaza, Bridges & Crossroads (with warm glowing bulbs)
    const lanterns = [
      { x: -6.5,  z: 84.0, rotY: 0 },
      { x: 6.5,   z: 84.0, rotY: Math.PI },
      { x: -4.2,  z: 62.0, rotY: 0.3 },
      { x: 4.2,   z: 62.0, rotY: -0.3 },
      { x: -4.2,  z: 33.5, rotY: 0 },
      { x: 4.2,   z: 33.5, rotY: Math.PI },
      { x: -13.0, z: 85.0, rotY: 0.6 },
      { x: 14.0,  z: 85.0, rotY: -0.6 },
    ];
    this.buildInstancedGLB(lanternGltf, lanterns, 3.35, false);

    // Warm emissive lantern globes (1 InstancedMesh, 1 draw call)
    const bulbGeo = new THREE.SphereGeometry(0.16, 8, 6);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd278 });
    const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lanterns.length);
    const dummy = new THREE.Object3D();
    lanterns.forEach((l, i) => {
      dummy.position.set(l.x, getHeight(l.x, l.z) + 2.85, l.z);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
    });
    bulbs.instanceMatrix.needsUpdate = true;
    this.scene.add(bulbs);

    // 7. Timber Fences framing Village Terrace & Travis's Sparring Ring
    const fences = [
      { x: -11, z: 65, rotY: 0.08 }, { x: -16, z: 65.5, rotY: 0.08 },
      { x: 16,  z: 66, rotY: -0.06 }, { x: 21, z: 65.5, rotY: -0.06 },
      { x: 34,  z: 62.5, rotY: 0 }, { x: 42.5, z: 71, rotY: Math.PI * 0.5 },
      { x: 34,  z: 79.5, rotY: 0 },
    ];
    this.buildInstancedGLB(fenceGltf, fences, 1.35, false);

    // 8. Woodland Ferns along Pinecrest Creek & Woods
    const ferns = [];
    for (let i = 0; i < 18; i++) {
      const fx = 24 + rand() * 68;
      const fz = -8 + rand() * 54;
      ferns.push({ x: fx, z: fz, s: 0.8 + rand() * 0.55, rotY: rand() * Math.PI * 2 });
    }
    this.buildInstancedGLB(fernGltf, ferns, 1.05, false);
  }

  // Handcrafted Pitched A-Frame Hide Raider War Tents in Ironcrag Quarry (merged into 2 draw calls)
  buildRaiderWarTents(hideTex, timberTex) {
    const campGroup = new THREE.Group();
    const hideMat = new THREE.MeshStandardMaterial({ map: hideTex, color: 0xc2aa8e, roughness: 0.88, side: THREE.DoubleSide });
    const darkInterior = new THREE.MeshStandardMaterial({ color: 0x1c1510, roughness: 0.96, side: THREE.DoubleSide });
    const poleMat = new THREE.MeshStandardMaterial({ map: timberTex, color: 0x6b4b2e, roughness: 0.86 });

    const placements = [
      { x: -64, z: -16, s: 1.08, rotY: 0.85 },
      { x: -66, z: -31, s: 1.16, rotY: 1.65 },
      { x: -50, z: -32, s: 1.04, rotY: -0.95 },
      { x: -72, z: -38, s: 1.12, rotY: 0.45 },
    ];

    for (const p of placements) {
      const t = new THREE.Group();
      const y = getHeight(p.x, p.z);
      t.position.set(p.x, y - 0.08, p.z);
      t.rotation.y = p.rotY;
      t.scale.setScalar(p.s);

      // Left & Right pitched canvas/hide roof slopes (A-frame)
      const slopeGeo = new THREE.PlaneGeometry(3.8, 3.05);
      const leftSlope = new THREE.Mesh(slopeGeo, hideMat);
      leftSlope.position.set(-1.02, 1.32, 0);
      leftSlope.rotation.set(0, Math.PI * 0.5, -0.72);
      leftSlope.castShadow = true; leftSlope.receiveShadow = true;

      const rightSlope = new THREE.Mesh(slopeGeo, hideMat);
      rightSlope.position.set(1.02, 1.32, 0);
      rightSlope.rotation.set(0, -Math.PI * 0.5, 0.72);
      rightSlope.castShadow = true; rightSlope.receiveShadow = true;

      // Back triangular canvas flap
      const backShape = new THREE.Shape();
      backShape.moveTo(-2.0, 0);
      backShape.lineTo(2.0, 0);
      backShape.lineTo(0, 2.55);
      backShape.closePath();
      const backFlap = new THREE.Mesh(new THREE.ShapeGeometry(backShape), hideMat);
      backFlap.position.set(0, 0, -1.85);
      backFlap.castShadow = true;

      // Dark interior shadow backing so tent opening has depth
      const innerShadow = new THREE.Mesh(new THREE.ShapeGeometry(backShape), darkInterior);
      innerShadow.scale.set(0.92, 0.92, 1);
      innerShadow.position.set(0, 0.02, -0.35);

      // Timber ridge pole & crossed front/back A-frame poles
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.35, 6), poleMat);
      ridge.rotation.x = Math.PI * 0.5;
      ridge.position.set(0, 2.52, 0);
      t.add(leftSlope, rightSlope, backFlap, innerShadow, ridge);

      for (const fz of [-1.88, 1.88]) {
        for (const s of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 3.35, 6), poleMat);
          pole.position.set(s * 0.95, 1.45, fz);
          pole.rotation.z = s * 0.64;
          pole.castShadow = true;
          t.add(pole);
        }
      }

      campGroup.add(t);
      this.colliders.push({ x: p.x, z: p.z, r: 2.15 * p.s });
    }

    compressStaticGroup(campGroup);
    this.scene.add(campGroup);
  }

    // Cinder Keep Summit Ruins: Stone Columns, Ruined Lintels & 6 Roaring Iron Braziers
  buildCinderKeepRuins(masonryTex) {
    const keepGroup = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ map: masonryTex, color: 0x8e8680, roughness: 0.90, metalness: 0.06 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x262426, roughness: 0.42, metalness: 0.82 });

    // 10 monumental stone columns around the Summit Arena (0, -116)
    const cx = 0, cz = -116, rad = 20.5;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.16;
      // Leave southern entrance open for the grand causeway
      if (Math.sin(a) > 0.72 && Math.abs(Math.cos(a)) < 0.5) continue;
      const px = cx + Math.cos(a) * rad;
      const pz = cz + Math.sin(a) * rad;
      const py = getHeight(px, pz);
      const colH = i % 3 === 0 ? 4.2 : 6.6;

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.75, 1.75), stoneMat);
      plinth.position.set(px, py + 0.35, pz); plinth.receiveShadow = true;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, colH, 10), stoneMat);
      shaft.position.set(px, py + 0.7 + colH * 0.5, pz); shaft.castShadow = true; shaft.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 1.65), stoneMat);
      cap.position.set(px, py + 0.7 + colH + 0.2, pz);
      keepGroup.add(plinth, shaft, cap);
      this.colliders.push({ x: px, z: pz, r: 1.05 });
    }

    // Grand northern ruined archway behind the Cinder Crown shrine
    const archY = getHeight(0, -135);
    for (const sx of [-5.2, 5.2]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.1, 8.2, 2.1), stoneMat);
      pier.position.set(sx, archY + 4.0, -135); pier.castShadow = true;
      keepGroup.add(pier);
      this.colliders.push({ x: sx, z: -135, r: 1.4 });
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.5, 2.2), stoneMat);
    lintel.position.set(0, archY + 8.4, -135); lintel.castShadow = true;
    keepGroup.add(lintel);

    // 6 Roaring Wrought-Iron Keep Braziers lining the causeway & boss arena
    const brazierCoords = [
      [-6.5, -88], [6.5, -88],
      [-11.5, -106], [11.5, -106],
      [-11.5, -124], [11.5, -124],
    ];
    for (let i = 0; i < brazierCoords.length; i++) {
      const [bx, bz] = brazierCoords[i];
      const by = getHeight(bx, bz);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.68, 1.35, 8), stoneMat);
      stand.position.set(bx, by + 0.67, bz);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.52, 0.52, 8), ironMat);
      bowl.position.set(bx, by + 1.55, bz);
      const fl = createPainterlyFlame(1.35, 1.75);
      fl.position.set(bx, by + 1.65, bz);
      fl.userData.keepDynamic = true;
      fl.userData.phase = i * 1.3;
      this.brazierFlames.push(fl);
      keepGroup.add(stand, bowl, fl);
      this.colliders.push({ x: bx, z: bz, r: 0.85 });
    }

    // Two dramatic warm point lights illuminating Warden Skarn's arena
    const arenaLight1 = new THREE.PointLight(0xff7824, 6.5, 36, 1.4);
    arenaLight1.position.set(-10, getHeight(-10, -115) + 4.5, -115);
    const arenaLight2 = new THREE.PointLight(0xff7824, 6.5, 36, 1.4);
    arenaLight2.position.set(10, getHeight(10, -115) + 4.5, -115);
    keepGroup.add(arenaLight1, arenaLight2);

    compressStaticGroup(keepGroup);
    this.scene.add(keepGroup);
    this.cullGroups.push({ obj: keepGroup, x: 0, z: -115, maxDist: 92 });
  }

  // Three Ember Relic Shrines
  buildRelicShrine(rel, masonryTex) {
    const g = new THREE.Group();
    const y = getHeight(rel.x, rel.z);
    g.position.set(rel.x, y, rel.z);

    const stoneMat = new THREE.MeshStandardMaterial({ map: masonryTex, color: 0xa69d92, roughness: 0.86 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.85, 0.52, 8), stoneMat);
    base.position.y = 0.26; base.receiveShadow = true;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 1.05, 8), stoneMat);
    ped.position.y = 1.02; ped.castShadow = true;
    g.add(base, ped);

    // Floating glowing Ember Relic crystal
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.52, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffc864, emissive: 0xff6d1c, emissiveIntensity: 1.9, roughness: 0.18, metalness: 0.45,
      })
    );
    orb.position.y = 2.25;
    g.add(orb);

    const pt = new THREE.PointLight(0xff842c, 4.2, 16, 1.5);
    pt.position.y = 2.4;
    g.add(pt);

    this.scene.add(g);
    this.cullGroups.push({ obj: g, x: rel.x, z: rel.z, maxDist: 52 });
    this.relicShrines.set(rel.id, { group: g, orb, light: pt, collected: false });
  }

  setRelicCollected(id) {
    const s = this.relicShrines.get(id);
    if (!s) return;
    s.collected = true;
    s.orb.visible = false;
    s.light.intensity = 0.35;
  }

  // Smashable Breakables (crisp low-poly PBR wooden crates & iron-banded oak barrels, ~110 tris each!)
  spawnSmashableCrates() {
    const paintGeo = (geo, hex) => {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      const c = new THREE.Color(hex);
      const n = g.attributes.position.count;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      return g;
    };
    const breakMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.14 });

    // 1 draw call per crate (merged wood body + dark oak framing slats)
    const cBody = new THREE.BoxGeometry(0.95, 0.95, 0.95); cBody.translate(0, 0.475, 0);
    const cTop = new THREE.BoxGeometry(1.03, 0.14, 1.03); cTop.translate(0, 0.90, 0);
    const cBot = new THREE.BoxGeometry(1.03, 0.14, 1.03); cBot.translate(0, 0.08, 0);
    const crateMerged = mergeGeometries([paintGeo(cBody, 0xa86f3c), paintGeo(cTop, 0x693e1d), paintGeo(cBot, 0x693e1d)], false);

    // 1 draw call per barrel (merged oak staves + iron hoops)
    const bBody = new THREE.CylinderGeometry(0.41, 0.43, 1.05, 10); bBody.translate(0, 0.525, 0);
    const bH1 = new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10); bH1.translate(0, 0.24, 0);
    const bH2 = new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10); bH2.translate(0, 0.80, 0);
    const barrelMerged = mergeGeometries([paintGeo(bBody, 0x8f592c), paintGeo(bH1, 0x3b3f46), paintGeo(bH2, 0x3b3f46)], false);

    const makeBreakableMesh = (kind, scale = 1.0) => {
      const m = new THREE.Mesh(kind === 'barrel' ? barrelMerged : crateMerged, breakMat);
      m.receiveShadow = true;
      m.scale.setScalar(scale);
      return m;
    };

    const specs = [
      // Emberhollow Village outskirts (right near spawn for immediate testing!)
      { x: 6.8,   z: 92.2,  kind: 'crate',  sc: 1.05, r: 0.72, gold: [8, 14] },
      { x: -7.8,  z: 91.5,  kind: 'barrel', sc: 1.05, r: 0.62, gold: [7, 13] },
      { x: -15.5, z: 86.0,  kind: 'barrel', sc: 1.15, r: 0.70, gold: [10, 16] },
      { x: 18.0,  z: 66.0,  kind: 'crate',  sc: 1.08, r: 0.72, gold: [8, 14] },
      // Pinecrest Creek & Woods
      { x: 12.5,  z: 49.0,  kind: 'barrel', sc: 1.05, r: 0.62, gold: [8, 14] },
      { x: 36.0,  z: 40.0,  kind: 'crate',  sc: 1.08, r: 0.72, gold: [9, 15] },
      { x: 56.0,  z: 30.0,  kind: 'barrel', sc: 1.12, r: 0.68, gold: [10, 16] },
      { x: 74.0,  z: 6.0,   kind: 'crate',  sc: 1.10, r: 0.72, gold: [10, 18] },
      // Ironcrag Quarry & Raider Camp
      { x: -32.0, z: 12.0,  kind: 'crate',  sc: 1.08, r: 0.72, gold: [9, 16] },
      { x: -50.0, z: -10.0, kind: 'barrel', sc: 1.08, r: 0.64, gold: [10, 17] },
      { x: -54.5, z: -26.5, kind: 'barrel', sc: 1.10, r: 0.64, gold: [10, 17] },
      { x: -60.5, z: -31.0, kind: 'crate',  sc: 1.15, r: 0.76, gold: [12, 20] },
      { x: -64.5, z: -20.5, kind: 'barrel', sc: 1.15, r: 0.68, gold: [12, 20] },
      { x: -60.0, z: -34.0, kind: 'crate',  sc: 1.08, r: 0.72, gold: [10, 18] },
      // Cinder Keep Causeway & Summit
      { x: -4.8,  z: -68.0, kind: 'crate',  sc: 1.10, r: 0.74, gold: [12, 20] },
      { x: 5.2,   z: -68.0, kind: 'barrel', sc: 1.10, r: 0.64, gold: [12, 20] },
      { x: -11.0, z: -104,  kind: 'barrel', sc: 1.15, r: 0.68, gold: [14, 22] },
      { x: 11.0,  z: -104,  kind: 'crate',  sc: 1.12, r: 0.74, gold: [14, 22] },
    ];
    specs.forEach((sp, idx) => {
      const grp = makeBreakableMesh(sp.kind, sp.sc);
      grp.position.set(sp.x, getHeight(sp.x, sp.z) - 0.02, sp.z);
      grp.rotation.y = idx * 0.65;
      grp.userData.broken = false;
      this.scene.add(grp);
      const col = { x: sp.x, z: sp.z, r: sp.r };
      this.colliders.push(col);
      this.cullGroups.push({ obj: grp, x: sp.x, z: sp.z, maxDist: 44 });
      this.crates.push({
        id: 'breakable_' + idx,
        kind: sp.kind,
        x: sp.x,
        z: sp.z,
        goldRange: sp.gold,
        mesh: grp,
        collider: col,
        broken: false,
      });
    });
  }

  breakCrate(c) {
    if (!c || c.broken) return false;
    c.broken = true;
    if (c.mesh) {
      c.mesh.userData.broken = true;
      c.mesh.visible = false;
    }
    if (c.collider) {
      c.collider.r = 0;
    }
    return true;
  }

  // Instanced Meadow Grass Clumps & Wildflowers (2 draw calls total)
  buildInstancedGrassAndFlowers() {
    const rand = mulberry32(55123);

    // 3-blade crossed grass clump geometry (6 tris per clump)
    const blades = [];
    for (let b = 0; b < 3; b++) {
      const a = (b / 3) * Math.PI;
      const g = new THREE.PlaneGeometry(0.42, 0.56);
      g.translate(0, 0.28, 0);
      g.rotateY(a);
      blades.push(g);
    }
    const grassGeo = mergeGeometries(blades, false);
    for (const bg of blades) bg.dispose();
    const grassMat = new THREE.MeshStandardMaterial({
      map: createGrassTuftTexture(),
      alphaTest: 0.38,
      roughness: 0.86,
      side: THREE.DoubleSide,
    });

    const grassPts = [];
    for (let i = 0; i < 240; i++) {
      const gx = -92 + rand() * 195;
      const gz = -60 + rand() * 172;
      // Keep out of creek bed & stone keep plaza
      if (Math.abs(gz - getCreekZ(gx)) < 5.5) continue;
      if (Math.hypot(gx, gz - 85) < 12) continue;
      grassPts.push({ x: gx, z: gz, s: 0.75 + rand() * 0.7, r: rand() * Math.PI });
    }
    const grassIM = new THREE.InstancedMesh(grassGeo, grassMat, grassPts.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    grassPts.forEach((p, i) => {
      dummy.position.set(p.x, getHeight(p.x, p.z) - 0.04, p.z);
      dummy.rotation.set(0, p.r, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      grassIM.setMatrixAt(i, dummy.matrix);
      col.setHSL(0.24 + (rand() - 0.5) * 0.05, 0.44, 0.34 + rand() * 0.14);
      grassIM.setColorAt(i, col);
    });
    grassIM.instanceMatrix.needsUpdate = true;
    grassIM.instanceColor.needsUpdate = true;
    this.scene.add(grassIM);

    // Wildflower clusters around Village & Pinecrest Creek
    const flowerGeo = new THREE.OctahedronGeometry(0.11, 0);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
    const fCount = 80;
    const flowerIM = new THREE.InstancedMesh(flowerGeo, flowerMat, fCount);
    const palette = [0xffe074, 0xff9d5c, 0xf2f0e6, 0x9ec8ff];
    for (let i = 0; i < fCount; i++) {
      const fx = -36 + rand() * 120;
      const fz = 10 + rand() * 100;
      dummy.position.set(fx, getHeight(fx, fz) + 0.24, fz);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      dummy.scale.setScalar(0.8 + rand() * 0.6);
      dummy.updateMatrix();
      flowerIM.setMatrixAt(i, dummy.matrix);
      flowerIM.setColorAt(i, col.setHex(palette[i % palette.length]));
    }
    flowerIM.instanceMatrix.needsUpdate = true;
    flowerIM.instanceColor.needsUpdate = true;
    this.scene.add(flowerIM);
  }

  // Floating Golden-Hour Fireflies / Warm Embers
  buildFireflies() {
    const count = 90;
    const arr = new Float32Array(count * 3);
    const rand = mulberry32(8841);
    for (let i = 0; i < count; i++) {
      const x = -80 + rand() * 170;
      const z = -125 + rand() * 235;
      arr[i * 3] = x;
      arr[i * 3 + 1] = getHeight(x, z) + 0.8 + rand() * 3.8;
      arr[i * 3 + 2] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffd67a, size: 0.22, transparent: true, opacity: 0.78, depthWrite: false,
    });
    this.fireflies = new THREE.Points(geo, mat);
    this.scene.add(this.fireflies);
  }

  // Living Animated Wildlife (Fox, Chicken, Soaring Hawk)
  spawnWildlife() {
    // 1. Fox roaming near Pinecrest Creek east bank
    const foxGltf = this.modelCache.get('../models/fox.glb');
    if (foxGltf && foxGltf.scene) {
      const model = SkeletonUtils.clone(foxGltf.scene);
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const sz = new THREE.Vector3(); box.getSize(sz);
      const sc = sz.y > 0.01 ? 0.68 / sz.y : 1;
      model.scale.setScalar(sc);
      model.position.y = -box.min.y * sc;
      const root = new THREE.Group();
      root.add(model);
      this.scene.add(root);
      const mixer = new THREE.AnimationMixer(model);
      const walkClip = foxGltf.animations.find(a => /walk/i.test(a.name)) || foxGltf.animations[0];
      if (walkClip) mixer.clipAction(walkClip).play();
      this.cullGroups.push({ obj: root, x: 24, z: 55, maxDist: 44 });
      this.wildlife.push({
        kind: 'fox', root, mixer, cx: 24, cz: 55, radius: 5.5, angle: 0, speed: 0.42,
      });
    }

    // 2. Chicken pecking beside Leslie's Cottage
    const chickGltf = this.modelCache.get('../models/chicken.glb');
    if (chickGltf && chickGltf.scene) {
      const model = SkeletonUtils.clone(chickGltf.scene);
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const sz = new THREE.Vector3(); box.getSize(sz);
      const sc = sz.y > 0.01 ? 0.48 / sz.y : 1;
      model.scale.setScalar(sc);
      model.position.y = -box.min.y * sc;
      const root = new THREE.Group();
      root.add(model);
      const cx = -13.5, cz = 91.5;
      root.position.set(cx, getHeight(cx, cz), cz);
      root.rotation.y = 0.8;
      this.scene.add(root);
      const mixer = new THREE.AnimationMixer(model);
      const peckClip = chickGltf.animations.find(a => /peck|idle/i.test(a.name)) || chickGltf.animations[0];
      if (peckClip) mixer.clipAction(peckClip).play();
      this.wildlife.push({ kind: 'chicken', root, mixer });
    }

    // 3. Hawk circling high over the golden-hour valley
    const hawkGltf = this.modelCache.get('../models/hawk_meshy.glb');
    if (hawkGltf && hawkGltf.scene) {
      const model = hawkGltf.scene.clone(true);
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const sz = new THREE.Vector3(); box.getSize(sz);
      const sc = sz.x > 0.01 ? 1.85 / sz.x : 1;
      model.scale.setScalar(sc);
      const root = new THREE.Group();
      root.add(model);
      this.scene.add(root);
      this.cullGroups.push({ obj: root, x: 14, z: 32, maxDist: 55 });
      this.hawk = { root, angle: 0.4 };
    }
  }

  // Resolve horizontal circle collisions against buildings, trees, boulders & world bounds
  resolveCollisions(x, z, radius = 0.52) {
    let nx = Math.max(-122, Math.min(122, x));
    let nz = Math.max(-144, Math.min(132, z));
    for (const c of this.colliders) {
      const dx = nx - c.x;
      const dz = nz - c.z;
      const minD = radius + c.r;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD && d2 > 0.00001) {
        const d = Math.sqrt(d2);
        const push = (minD - d) / d;
        nx += dx * push;
        nz += dz * push;
      }
    }
    return { x: nx, z: nz };
  }

  update(dt, elapsed, heroX, heroZ) {
    if (this.skyDome) this.skyDome.position.set(heroX, 0, heroZ);
    // Texel-snapped DirectionalLight shadow camera following Ash
    if (this.sunLight) {
      const snap = 1.0;
      const sx = Math.round(heroX / snap) * snap;
      const sz = Math.round(heroZ / snap) * snap;
      const sy = getHeight(sx, sz);
      this.sunLight.target.position.set(sx, sy, sz);
      this.sunLight.position.set(sx - 44, sy + 52, sz + 32);
    }

    // Distance-cull heavy off-region landmark groups to keep draw calls & tris ultra-lean
    for (const cg of this.cullGroups) {
      if (cg.obj.userData && cg.obj.userData.broken) {
        cg.obj.visible = false;
        continue;
      }
      const d = Math.hypot(heroX - cg.x, heroZ - cg.z);
      cg.obj.visible = d < cg.maxDist;
    }

    // Animate Pinecrest Creek shimmering water flow
    if (this.waterTex) {
      this.waterTex.offset.x = (elapsed * 0.055) % 1;
      this.waterTex.offset.y = Math.sin(elapsed * 0.6) * 0.04;
    }

    // Animate Great Beacon tongues
    if (this.beaconFire) {
      for (const ch of this.beaconFire.children) {
        const ph = ch.userData.phase || 0;
        ch.scale.y = 0.85 + Math.sin(elapsed * 9.5 + ph) * 0.22;
        ch.rotation.y = elapsed * 1.4 + ph;
      }
    }

    // Animate Forge, Campfire & Keep Brazier flames
    for (const fl of this.forgeFlames) {
      fl.scale.y = 0.82 + Math.sin(elapsed * 12 + fl.userData.phase) * 0.26;
    }
    for (const fl of this.campfireFlames) {
      fl.scale.y = 0.84 + Math.sin(elapsed * 10 + fl.userData.phase) * 0.24;
    }
    for (const fl of this.brazierFlames) {
      fl.scale.y = 0.84 + Math.sin(elapsed * 9 + fl.userData.phase) * 0.25;
    }

    // Animate floating Relic Shrine crystals
    for (const [, s] of this.relicShrines) {
      if (!s.collected) {
        s.orb.rotation.y = elapsed * 1.7;
        s.orb.position.y = 2.25 + Math.sin(elapsed * 2.8) * 0.16;
      }
    }

    // Animate chests, herbs, ingots, waystones & realm gates
    for (const c of this.chests) {
      if (!c.opened && c.shimmer) {
        c.shimmer.rotation.y = elapsed * 2.2;
        c.shimmer.position.y = 1.55 + Math.sin(elapsed * 3.0) * 0.14;
      }
    }
    for (const h of this.herbs) {
      if (!h.collected && h.group) h.group.rotation.y = Math.sin(elapsed * 1.6) * 0.12;
    }
    for (const ing of this.ingots) {
      if (!ing.collected && ing.beacon) {
        ing.beacon.rotation.y = elapsed * 2.4;
        ing.beacon.position.y = 1.15 + Math.sin(elapsed * 3.2) * 0.12;
      }
    }
    for (const ws of this.waystones) {
      if (ws.crystal) {
        ws.crystal.rotation.y = elapsed * (ws.activated ? 2.5 : 0.7);
        ws.crystal.position.y = 3.25 + Math.sin(elapsed * 2.2) * 0.12;
      }
    }
    for (const g of this.realmGates) {
      if (g.portalDisc) g.portalDisc.rotation.z = elapsed * 1.4;
      if (g.ring) g.ring.rotation.z = -elapsed * 0.8;
    }

    // Gentle firefly drift
    if (this.fireflies) {
      this.fireflies.position.y = Math.sin(elapsed * 1.1) * 0.28;
    }

    // Animate living wildlife
    for (const w of this.wildlife) {
      if (w.mixer) w.mixer.update(dt);
      if (w.kind === 'fox') {
        w.angle += dt * w.speed;
        const fx = w.cx + Math.cos(w.angle) * w.radius;
        const fz = w.cz + Math.sin(w.angle) * (w.radius * 0.55);
        w.root.position.set(fx, getHeight(fx, fz), fz);
        w.root.rotation.y = -w.angle + Math.PI * 0.5;
      }
    }
    if (this.hawk) {
      this.hawk.angle += dt * 0.26;
      const hx = 14 + Math.cos(this.hawk.angle) * 38;
      const hz = 32 + Math.sin(this.hawk.angle) * 26;
      this.hawk.root.position.set(hx, 22 + Math.sin(elapsed * 0.9) * 1.5, hz);
      this.hawk.root.rotation.y = -this.hawk.angle;
      this.hawk.root.rotation.z = 0.22;
    }
  }
}
