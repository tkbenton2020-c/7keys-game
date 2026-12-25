// Emberhollow v2 — Golden-Hour 260m x 300m Sculpted Valley, Real .glb Architecture,
// Regional Instanced Foliage, Animated Pinecrest Creek, PMREM IBL & Living Wildlife
import * as THREE from '../../vendor/three.module.js';
import * as SkeletonUtils from '../../vendor/addons/SkeletonUtils.js';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { RELICS } from './config.js';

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
export function getTerrainHeight(x, z) {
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

// High-res 2048x2048 multi-biome procedural terrain splatmap (260m x 300m)
function createTerrainTexture() {
  const size = 2048;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const toU = (wx) => ((wx + 130) / 260) * size;
  const toV = (wz) => ((wz + 155) / 300) * size;

  // Base warm golden-hour valley grass
  ctx.fillStyle = '#4e6c38';
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(1337);
  // Organic grass mottling
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 48;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(98, 126, 56, 0.16)' : 'rgba(46, 74, 34, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pinecrest Woods deep mossy loam (East)
  const woodsGrad = ctx.createRadialGradient(toU(68), toV(16), 40, toU(68), toV(16), 420);
  woodsGrad.addColorStop(0, 'rgba(42, 68, 32, 0.72)');
  woodsGrad.addColorStop(0.65, 'rgba(54, 78, 38, 0.45)');
  woodsGrad.addColorStop(1, 'rgba(54, 78, 38, 0)');
  ctx.fillStyle = woodsGrad;
  ctx.fillRect(0, 0, size, size);

  // Ironcrag Quarry ochre/rust slate (Northwest)
  const quarryGrad = ctx.createRadialGradient(toU(-62), toV(-26), 40, toU(-62), toV(-26), 430);
  quarryGrad.addColorStop(0, 'rgba(138, 106, 74, 0.88)');
  quarryGrad.addColorStop(0.6, 'rgba(122, 94, 66, 0.58)');
  quarryGrad.addColorStop(1, 'rgba(122, 94, 66, 0)');
  ctx.fillStyle = quarryGrad;
  ctx.fillRect(0, 0, size, size);

  // Cinder Keep Summit stone courtyard (North)
  const keepGrad = ctx.createRadialGradient(toU(0), toV(-116), 30, toU(0), toV(-116), 270);
  keepGrad.addColorStop(0, 'rgba(96, 88, 84, 0.94)');
  keepGrad.addColorStop(0.75, 'rgba(84, 78, 74, 0.80)');
  keepGrad.addColorStop(1, 'rgba(84, 78, 74, 0)');
  ctx.fillStyle = keepGrad;
  ctx.fillRect(0, 0, size, size);

  // Emberhollow Village cobbled central plaza around Beacon & Well
  const plazaGrad = ctx.createRadialGradient(toU(0), toV(85), 15, toU(0), toV(85), 220);
  plazaGrad.addColorStop(0, 'rgba(146, 128, 104, 0.85)');
  plazaGrad.addColorStop(0.65, 'rgba(132, 114, 88, 0.55)');
  plazaGrad.addColorStop(1, 'rgba(132, 114, 88, 0)');
  ctx.fillStyle = plazaGrad;
  ctx.fillRect(0, 0, size, size);

  // Individual subtle cobblestones in Village Plaza & Keep Courtyard
  for (let i = 0; i < 650; i++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * 170;
    const cx = toU(0) + Math.cos(a) * dist;
    const cy = toV(85) + Math.sin(a) * dist;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(176, 162, 140, 0.36)' : 'rgba(96, 84, 70, 0.32)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 4 + rand() * 5, 3 + rand() * 4, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Travis's Sparring Ring dirt circle at (34, 71)
  ctx.fillStyle = 'rgba(148, 116, 78, 0.85)';
  ctx.beginPath();
  ctx.arc(toU(34), toV(71), 64, 0, Math.PI * 2);
  ctx.fill();

  // Pinecrest Creek sandy/pebbled riverbanks
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(154, 134, 98, 0.85)';
  ctx.lineWidth = 105;
  ctx.beginPath();
  for (let wx = -130; wx <= 130; wx += 4) {
    const u = toU(wx);
    const v = toV(getCreekZ(wx));
    if (wx === -130) ctx.moveTo(u, v); else ctx.lineTo(u, v);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(84, 96, 82, 0.78)';
  ctx.lineWidth = 54;
  ctx.stroke();
  ctx.restore();

  // Frontier dirt roads with darker wheel ruts
  const roads = [
    [[0, 96], [0, 84], [0, 62], [0, 44], [0, 22], [0, -10], [0, -56], [0, -112]],
    [[-16, 94], [-15, 76], [0, 80], [16, 94]],
    [[0, 80], [12, 71], [34, 71]],
    [[12, 71], [38, 58], [42, 46], [56, 26], [76, 12]],
    [[0, 20], [-26, 8], [-48, -14], [-62, -26], [-76, -44]],
  ];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pts of roads) {
    ctx.strokeStyle = 'rgba(142, 114, 78, 0.82)';
    ctx.lineWidth = 34;
    ctx.beginPath();
    pts.forEach(([x, z], i) => i === 0 ? ctx.moveTo(toU(x), toV(z)) : ctx.lineTo(toU(x), toV(z)));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(116, 89, 58, 0.45)';
    ctx.lineWidth = 14;
    ctx.stroke();
  }
  ctx.restore();

  // Fine organic turf/soil speckle across entire map
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 240, 195, 0.07)' : 'rgba(24, 18, 12, 0.08)';
    ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 3, 2 + rand() * 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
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
    this.scene = scene;
    this.renderer = renderer;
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
      this.colliders.push({ x, z, r: options.collideR });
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
      this.cullGroups.push({ obj: im, x: sphereCenter.x, z: sphereCenter.z, maxDist: sphereRadius + 16 });
      created.push(im);
    }
    return created;
  }

  async build(onProgress = () => {}) {
    // 1. Golden-Hour Sky Dome, PMREM IBL, Fog & Lighting
    this.skyDome = buildGoldenHourSkyAndIBL(this.scene, this.renderer);
    this.scene.fog = new THREE.FogExp2(0xd8a87a, 0.0056);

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
    const terrainMat = new THREE.MeshStandardMaterial({
      map: createTerrainTexture(),
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.45,
    });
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
      '../models/prop_tent.glb',
      '../models/campfire_stones.glb',
      '../models/supply_cart.glb',
      '../models/wooden_signpost.glb',
      '../models/prop_crates_stacked.glb',
      '../models/barrel_crate_cluster.glb',
      '../models/storage_chest.glb',
      '../models/tree_stump_logs.glb',
      '../models/timber_fence.glb',
      '../models/fern_02.glb',
      '../models/q_watchtower.glb',
      '../models/q_hay.glb',
      '../models/fox.glb',
      '../models/chicken.glb',
      '../models/hawk_meshy.glb',
    ];
    await Promise.all(modelUrls.map((u) => this.loadModel(u)));
    onProgress(62, 'Building Emberhollow Village & landmarks…');

    const masonryTex = createMasonryTexture();
    const timberTex = createTimberTexture();

    // 5. Build Handcrafted Hero Centerpieces & Bridges
    this.buildGreatBeacon(0, 84, masonryTex);
    this.buildEdBlacksmithForge(-17.8, 72.5, masonryTex, timberTex);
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
    const watchtower = this.modelCache.get('../models/q_watchtower.glb');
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
    this.placeSingleGLB(barrels, -15.5, 86.0, 1.4, 0.3, { castShadow: false, collideR: 1.0, cullDist: 60 });
    this.placeSingleGLB(logs, -22.0, 82.0, 1.25, 0.6, { castShadow: false, collideR: 1.0, cullDist: 80 });
    this.placeSingleGLB(hay, 29.0, 92.0, 1.45, 0.2, { castShadow: false, collideR: 1.0, cullDist: 80 });

    // Crossroads Signpost north of Main Bridge
    this.placeSingleGLB(signpost, 4.8, 18.0, 2.7, 0.35, { castShadow: true, collideR: 0.45, cullDist: 85 });

    // Ironcrag Quarry Watchtower & Raider Campfire
    this.placeSingleGLB(watchtower, -36.0, 18.0, 8.2, 0.65, { castShadow: true, collideR: 2.2, cullDist: 70 });
    this.placeSingleGLB(campfireGltf, -57.5, -23.5, 0.72, 0, { castShadow: false, collideR: 1.25, cullDist: 95 });
    this.buildCampfireFlames(-57.5, -23.5);
    this.placeSingleGLB(cart, -50.5, -19.0, 2.1, 1.1, { castShadow: true, collideR: 1.6, cullDist: 90 });
    this.placeSingleGLB(barrels, -64.5, -20.5, 1.5, -0.5, { castShadow: true, collideR: 1.0, cullDist: 90 });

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
    onProgress(86, 'Spawning animated hero, family cast & foes…');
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
  buildEdBlacksmithForge(x, z, masonryTex, timberTex) {
    const g = new THREE.Group();
    const y = getHeight(x, z);
    g.position.set(x, y, z);
    g.rotation.y = 0.85; // facing southeast into the village plaza

    const stoneMat = new THREE.MeshStandardMaterial({ map: masonryTex, color: 0xb5aaa0, roughness: 0.9, metalness: 0.05 });
    const darkStone = new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 0.95 });
    const timberMat = new THREE.MeshStandardMaterial({ map: timberTex, color: 0x8b623f, roughness: 0.86 });
    const roofMat = new THREE.MeshStandardMaterial({ map: timberTex, color: 0x523928, roughness: 0.88 });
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
    const tentGltf = this.modelCache.get('../models/prop_tent.glb');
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

    // 5. Real .glb Raider Tents in Ironcrag Quarry Camp
    const tents = [
      { x: -64, z: -16, s: 1.15, rotY: 0.85,  collideR: 2.1 },
      { x: -66, z: -31, s: 1.22, rotY: 1.65,  collideR: 2.2 },
      { x: -50, z: -32, s: 1.10, rotY: -0.95, collideR: 2.0 },
      { x: -72, z: -38, s: 1.18, rotY: 0.45,  collideR: 2.1 },
    ];
    if (tentGltf && tentGltf.scene) {
      tentGltf.scene.traverse((o) => {
        if (o.isMesh && o.material && o.material.color) o.material.color.setHex(0x8e7660);
      });
    }
    this.buildInstancedGLB(tentGltf, tents, 3.4, true);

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

  // Smashable Loot Crates using real prop_crates_stacked.glb
  spawnSmashableCrates() {
    const crateGltf = this.modelCache.get('../models/prop_crates_stacked.glb');
    const coords = [
      [18, 66], [36, 40], [56, 30], [74, 6],
      [-32, 12], [-50, -10], [-60, -34], [-4, -68], [5, -68],
    ];
    coords.forEach(([x, z], idx) => {
      const grp = this.placeSingleGLB(crateGltf, x, z, 1.15, idx * 0.7, { castShadow: false, collideR: 0, cullDist: 55 });
      if (grp) {
        this.crates.push({ id: 'crate_' + idx, x, z, mesh: grp, broken: false });
      }
    });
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
