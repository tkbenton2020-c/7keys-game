// Rich painterly building-detail toolkit for 7 Keys (v=20261220n)
// - High-detail canvas textures (half-timber plaster, fieldstone, shingles, barn boards, leaded glass, painted signs)
//   each with a matching bump map, shared across every building.
// - Builders that paint every box/prism with WORLD-SCALE planar UVs, so merged detail meshes
//   use the same handful of textured materials (very few extra draw calls).
import * as THREE from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function makePair(size, drawFn, opts = {}) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  drawFn(ctx, size);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  let bumpMap = null;
  if (opts.bump !== false) {
    const b = document.createElement('canvas');
    b.width = size; b.height = size;
    const bctx = b.getContext('2d');
    bctx.drawImage(c, 0, 0);
    const img = bctx.getImageData(0, 0, size, size);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      d[i] = d[i + 1] = d[i + 2] = l;
    }
    bctx.putImageData(img, 0, 0);
    bumpMap = new THREE.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  }
  return { map, bumpMap };
}

function noiseBlobs(ctx, s, n, rand, colors, rMin, rMax, alpha) {
  for (let i = 0; i < n; i++) {
    const x = rand() * s, y = rand() * s, r = rMin + rand() * (rMax - rMin);
    ctx.globalAlpha = alpha * (0.5 + rand() * 0.5);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- Texture painters ----------
function paintPlaster(ctx, s) {
  const rand = rng(11);
  ctx.fillStyle = '#ecdfc4'; ctx.fillRect(0, 0, s, s);
  noiseBlobs(ctx, s, 260, rand, ['#d9c6a4', '#f7efdc', '#e2cfae', '#cdb892'], 8, 34, 0.22);
  // trowel strokes
  for (let i = 0; i < 90; i++) {
    const x = rand() * s, y = rand() * s, len = 20 + rand() * 60, a = (rand() - 0.5) * 0.8;
    ctx.strokeStyle = i % 2 ? 'rgba(255,250,235,0.20)' : 'rgba(160,132,96,0.16)';
    ctx.lineWidth = 2 + rand() * 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len * 0.5, y + Math.sin(a) * 8, x + len * Math.cos(a), y + len * Math.sin(a)); ctx.stroke();
  }
  // hairline cracks
  ctx.strokeStyle = 'rgba(110,88,62,0.28)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 7; i++) {
    let x = rand() * s, y = rand() * s;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rand() - 0.5) * 26; y += 8 + rand() * 14; ctx.lineTo(x, y); }
    ctx.stroke();
  }
}

function paintStone(ctx, s) {
  const rand = rng(23);
  ctx.fillStyle = '#3e3a34'; ctx.fillRect(0, 0, s, s); // mortar
  const rows = 6, rh = s / rows;
  const palette = [[138, 132, 120], [122, 116, 106], [150, 138, 116], [112, 112, 108], [160, 146, 120], [128, 124, 112]];
  for (let r = 0; r < rows; r++) {
    let x = -rand() * 30;
    while (x < s + 10) {
      const w = 34 + rand() * 46;
      const p = palette[Math.floor(rand() * palette.length)];
      const j = () => (rand() - 0.5) * 10;
      ctx.fillStyle = 'rgb(' + p[0] + ',' + p[1] + ',' + p[2] + ')';
      ctx.beginPath();
      const x0 = x + 3, y0 = r * rh + 3, x1 = x + w - 3, y1 = (r + 1) * rh - 3;
      ctx.moveTo(x0 + 4, y0 + j()); ctx.lineTo(x1 - 3, y0 + j()); ctx.lineTo(x1 + j(), y1 - 3);
      ctx.lineTo(x0 + 2, y1 + j()); ctx.closePath(); ctx.fill();
      // top highlight & bottom shade for chiselled depth
      ctx.fillStyle = 'rgba(255,250,235,0.16)'; ctx.fillRect(x0 + 3, y0 + 1, x1 - x0 - 6, 3);
      ctx.fillStyle = 'rgba(20,16,12,0.22)'; ctx.fillRect(x0 + 3, y1 - 4, x1 - x0 - 6, 3);
      // speckles
      for (let k = 0; k < 8; k++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(40,36,30,0.25)' : 'rgba(240,232,214,0.18)';
        ctx.fillRect(x0 + rand() * (x1 - x0), y0 + rand() * (y1 - y0), 2, 2);
      }
      // moss patches
      if (rand() < 0.28) {
        ctx.fillStyle = 'rgba(86,112,52,' + (0.35 + rand() * 0.3).toFixed(2) + ')';
        ctx.beginPath(); ctx.ellipse(x0 + rand() * (x1 - x0), y1 - 4, 8 + rand() * 10, 3 + rand() * 3, 0, 0, Math.PI * 2); ctx.fill();
      }
      x += w;
    }
  }
}

function paintShingle(base, palette, moss) {
  return (ctx, s) => {
    const rand = rng(37);
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    const rows = 8, rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 0.5;
      const cols = 8, cw = s / cols;
      for (let c = -1; c <= cols; c++) {
        const x = (c + off) * cw;
        const col = palette[Math.floor(rand() * palette.length)];
        const y0 = r * rh, h = rh + 3;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x + 1.5, y0);
        ctx.lineTo(x + cw - 1.5, y0);
        ctx.lineTo(x + cw - 1.5, y0 + h - 5);
        ctx.quadraticCurveTo(x + cw / 2, y0 + h + 2, x + 1.5, y0 + h - 5);
        ctx.closePath(); ctx.fill();
        // grain streaks
        ctx.strokeStyle = 'rgba(20,12,8,0.16)'; ctx.lineWidth = 1;
        for (let k = 0; k < 3; k++) {
          const gx = x + 4 + rand() * (cw - 8);
          ctx.beginPath(); ctx.moveTo(gx, y0 + 2); ctx.lineTo(gx + (rand() - 0.5) * 3, y0 + h - 5); ctx.stroke();
        }
        // lit top edge
        ctx.fillStyle = 'rgba(255,240,210,0.12)'; ctx.fillRect(x + 2, y0 + 1, cw - 4, 2);
      }
      // shadow under each course
      const g = ctx.createLinearGradient(0, (r + 1) * rh - 2, 0, (r + 1) * rh + 6);
      g.addColorStop(0, 'rgba(10,6,4,0.55)'); g.addColorStop(1, 'rgba(10,6,4,0)');
      ctx.fillStyle = g; ctx.fillRect(0, (r + 1) * rh - 2, s, 8);
    }
    if (moss) {
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = 'rgba(' + (70 + Math.floor(rand() * 30)) + ',' + (100 + Math.floor(rand() * 30)) + ',44,' + (0.18 + rand() * 0.22).toFixed(2) + ')';
        ctx.beginPath(); ctx.ellipse(rand() * s, rand() * s, 6 + rand() * 16, 3 + rand() * 6, rand(), 0, Math.PI * 2); ctx.fill();
      }
    }
  };
}

function paintBarnBoards(ctx, s) {
  const rand = rng(51);
  const cols = 8, cw = s / cols;
  for (let c = 0; c < cols; c++) {
    const v = rand();
    const r = 132 + Math.floor(v * 26), g = 50 + Math.floor(v * 14), b = 36 + Math.floor(v * 10);
    ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
    ctx.fillRect(c * cw, 0, cw, s);
    // vertical grain
    for (let k = 0; k < 14; k++) {
      const gx = c * cw + 2 + rand() * (cw - 4);
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(70,20,12,0.28)' : 'rgba(190,110,80,0.18)';
      ctx.lineWidth = 0.8 + rand() * 1.4;
      ctx.beginPath(); ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + (rand() - 0.5) * 6, s * 0.33, gx + (rand() - 0.5) * 6, s * 0.66, gx + (rand() - 0.5) * 4, s);
      ctx.stroke();
    }
    // knots
    if (rand() < 0.8) {
      const kx = c * cw + cw * (0.3 + rand() * 0.4), ky = rand() * s;
      ctx.strokeStyle = 'rgba(50,14,8,0.55)'; ctx.lineWidth = 1.6;
      for (let q = 1; q <= 3; q++) { ctx.beginPath(); ctx.ellipse(kx, ky, q * 2.2, q * 3.6, 0, 0, Math.PI * 2); ctx.stroke(); }
    }
    // weathered grey streaks near bottom of boards
    ctx.fillStyle = 'rgba(150,130,110,0.10)'; ctx.fillRect(c * cw + 1, s * 0.7, cw - 2, s * 0.3);
    // plank seam + iron nail heads
    ctx.fillStyle = 'rgba(38,10,6,0.85)'; ctx.fillRect(c * cw, 0, 2.5, s);
    ctx.fillStyle = 'rgba(30,28,26,0.8)';
    ctx.beginPath(); ctx.arc(c * cw + 6, s * 0.08, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c * cw + 6, s * 0.92, 1.8, 0, Math.PI * 2); ctx.fill();
  }
}

function paintTimber(ctx, s) {
  const rand = rng(67);
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(0, 0, s, s);
  for (let k = 0; k < 70; k++) {
    const gx = rand() * s;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(30,16,8,0.35)' : 'rgba(140,96,56,0.25)';
    ctx.lineWidth = 0.8 + rand() * 2.2;
    ctx.beginPath(); ctx.moveTo(gx, 0);
    ctx.bezierCurveTo(gx + (rand() - 0.5) * 10, s * 0.3, gx + (rand() - 0.5) * 10, s * 0.7, gx + (rand() - 0.5) * 6, s);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const kx = rand() * s, ky = rand() * s;
    ctx.strokeStyle = 'rgba(24,12,6,0.5)'; ctx.lineWidth = 1.5;
    for (let q = 1; q <= 3; q++) { ctx.beginPath(); ctx.ellipse(kx, ky, q * 2.4, q * 4, 0, 0, Math.PI * 2); ctx.stroke(); }
  }
}

function paintLeadedGlass(ctx, s) {
  // warm amber leaded diamond panes
  const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s * 0.7);
  g.addColorStop(0, '#fff1b8'); g.addColorStop(0.55, '#ffc766'); g.addColorStop(1, '#e08a2c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  const rand = rng(71);
  ctx.strokeStyle = 'rgba(40,26,14,0.85)'; ctx.lineWidth = 3;
  const step = s / 4;
  for (let k = -4; k <= 8; k++) {
    ctx.beginPath(); ctx.moveTo(k * step, 0); ctx.lineTo(k * step + s, s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(k * step, 0); ctx.lineTo(k * step - s, s); ctx.stroke();
  }
  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = 'rgba(255,255,230,' + (0.05 + rand() * 0.12).toFixed(2) + ')';
    ctx.fillRect(rand() * s, rand() * s, 6 + rand() * 10, 4 + rand() * 8);
  }
}

function paintThatch(ctx, s) {
  const rand = rng(83);
  ctx.fillStyle = '#b08a44'; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 900; i++) {
    const x = rand() * s, y = rand() * s;
    ctx.strokeStyle = ['#c9a258', '#96712f', '#d8b56a', '#7e5e26'][i % 4];
    ctx.lineWidth = 1 + rand();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 4, y + 8 + rand() * 14); ctx.stroke();
  }
}

let _mats = null;
export function getDetailMaterials() {
  if (_mats) return _mats;
  const plaster = makePair(512, paintPlaster);
  const stone = makePair(512, paintStone);
  const shingle = makePair(512, paintShingle('#5e3a24', ['#7a4c2e', '#6a4028', '#865636', '#5a3620', '#734a30'], true));
  const slate = makePair(512, paintShingle('#3a3f46', ['#4a5560', '#3e4852', '#556270', '#454e58', '#5d6670'], true));
  const barn = makePair(512, paintBarnBoards);
  const timber = makePair(256, paintTimber);
  const glass = makePair(256, paintLeadedGlass, { bump: false });
  const thatch = makePair(256, paintThatch);
  const std = (p, o = {}) => new THREE.MeshStandardMaterial({ map: p.map, bumpMap: p.bumpMap, bumpScale: o.bumpScale ?? 0.6, roughness: o.roughness ?? 0.88, metalness: 0.02, vertexColors: !!o.vertexColors });
  _mats = {
    plaster: std(plaster, { bumpScale: 0.35 }),
    plasterTint: std(plaster, { bumpScale: 0.35, vertexColors: true }),
    stone: std(stone, { bumpScale: 0.9, roughness: 0.94 }),
    shingle: std(shingle, { bumpScale: 0.8 }),
    shingleTint: std(shingle, { bumpScale: 0.8, vertexColors: true }),
    slateTint: std(slate, { bumpScale: 0.8, vertexColors: true }),
    barn: std(barn, { bumpScale: 0.7 }),
    timber: std(timber, { bumpScale: 0.5, roughness: 0.84 }),
    glass: new THREE.MeshStandardMaterial({ map: glass.map, emissive: 0xffb347, emissiveMap: glass.map, emissiveIntensity: 0.95, roughness: 0.3 }),
    thatch: std(thatch, { bumpScale: 0.6 }),
    decor: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.06 }),
    raw: { plaster, stone, shingle, slate, barn, timber, glass }
  };
  return _mats;
}

// Upgrade an existing MeshStandardMaterial in place with a richer map + bump (no new draw calls).
export function upgradeMaterial(mat, key, bumpScale = 0.6) {
  const m = getDetailMaterials();
  const p = m.raw[key];
  if (!mat || !p) return;
  mat.map = p.map;
  if (p.bumpMap) { mat.bumpMap = p.bumpMap; mat.bumpScale = bumpScale; }
  mat.needsUpdate = true;
}

// Painted wooden sign texture (text on a plank board)
export function makeSignTexture(text, opts = {}) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = opts.bg || '#6b4526'; ctx.fillRect(0, 0, 512, 160);
  const rand = rng(5);
  for (let k = 0; k < 40; k++) {
    ctx.strokeStyle = k % 2 ? 'rgba(40,22,10,0.25)' : 'rgba(170,120,70,0.18)';
    ctx.lineWidth = 1 + rand() * 2;
    const y = rand() * 160;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y + (rand() - 0.5) * 6); ctx.stroke();
  }
  ctx.strokeStyle = opts.border || '#d8b26a'; ctx.lineWidth = 8; ctx.strokeRect(10, 10, 492, 140);
  ctx.font = 'bold ' + (opts.size || 64) + 'px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(20,10,4,0.7)'; ctx.fillText(text, 259, 85);
  ctx.fillStyle = opts.fg || '#f3dca0'; ctx.fillText(text, 256, 82);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- Geometry helpers with world-scale planar UVs ----------
const TILE = { plaster: 2.6, stone: 2.2, roof: 2.2, barn: 2.4, timber: 1.4, glass: 1.0, thatch: 1.6 };

function planarUV(g, scale) {
  const pos = g.attributes.position, nor = g.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    let u, v;
    if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }
    else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }
    else { u = pos.getX(i); v = pos.getY(i); }
    uv[i * 2] = u / scale; uv[i * 2 + 1] = v / scale;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function prep(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
  return g;
}

function xform(g, x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4();
  m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  g.applyMatrix4(m);
  return g;
}

// Textured bucket builder (one merged mesh per material)
export function makeTexBuilder() {
  const buckets = new Map();
  function add(mat, geo, scale, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = prep(geo);
    xform(g, x, y, z, rx, ry, rz);
    planarUV(g, scale);
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat).push(g);
  }
  return {
    box(mat, scale, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) { add(mat, new THREE.BoxGeometry(w, h, d), scale, x, y, z, rx, ry, rz); },
    cyl(mat, scale, rt, rb, h, seg, x, y, z, rx = 0, ry = 0, rz = 0) { add(mat, new THREE.CylinderGeometry(rt, rb, h, seg), scale, x, y, z, rx, ry, rz); },
    geo(mat, scale, g, x, y, z, rx = 0, ry = 0, rz = 0) { add(mat, g, scale, x, y, z, rx, ry, rz); },
    build(parent, castShadow = true) {
      const out = [];
      for (const [mat, list] of buckets.entries()) {
        const merged = mergeGeometries(list, false);
        for (const g of list) g.dispose();
        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = castShadow;
        mesh.receiveShadow = true;
        parent.add(mesh);
        out.push(mesh);
      }
      buckets.clear();
      return out;
    }
  };
}

// Vertex-colored builder with optional tint (multiplies texture) — used for painted trim, shutters, flowers, props.
export function makeTintBuilder() {
  const buckets = new Map();
  const cTmp = new THREE.Color();
  function add(mat, geo, scale, hex, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = prep(geo);
    xform(g, x, y, z, rx, ry, rz);
    if (scale) planarUV(g, scale);
    else if (g.attributes.uv) g.deleteAttribute('uv');
    cTmp.setHex(hex);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = cTmp.r; col[i * 3 + 1] = cTmp.g; col[i * 3 + 2] = cTmp.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat).push(g);
  }
  return {
    box(mat, scale, hex, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) { add(mat, new THREE.BoxGeometry(w, h, d), scale, hex, x, y, z, rx, ry, rz); },
    cyl(mat, scale, hex, rt, rb, h, seg, x, y, z, rx = 0, ry = 0, rz = 0) { add(mat, new THREE.CylinderGeometry(rt, rb, h, seg), scale, hex, x, y, z, rx, ry, rz); },
    sph(mat, hex, r, x, y, z, sx = 1, sy = 1, sz = 1) { const g = new THREE.SphereGeometry(r, 6, 4); g.scale(sx, sy, sz); add(mat, g, 0, hex, x, y, z); },
    geo(mat, scale, hex, g, x, y, z, rx = 0, ry = 0, rz = 0) { add(mat, g, scale, hex, x, y, z, rx, ry, rz); },
    build(parent, castShadow = true) {
      const out = [];
      for (const [mat, list] of buckets.entries()) {
        const merged = mergeGeometries(list, false);
        for (const g of list) g.dispose();
        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = castShadow;
        mesh.receiveShadow = true;
        parent.add(mesh);
        out.push(mesh);
      }
      buckets.clear();
      return out;
    }
  };
}

export function makeGablePrism(width, height, depth) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0); shape.lineTo(width / 2, 0); shape.lineTo(0, height); shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

export const TILE_SCALE = TILE;

// ---------- Reusable architectural motifs (operate in a local frame) ----------
// T: textured builder, C: tint builder, M: materials

// Leaded window with timber frame, stone sill, painted shutters and an optional flower box.
// face: '+z' | '-z' | '+x' | '-x'  (outward direction). (x,y,z) = window centre on the wall surface.
export function addWindow(T, C, M, face, x, y, z, w, h, opts = {}) {
  const shutter = opts.shutter ?? 0x3f6b45;
  const flowers = opts.flowers !== false;
  const along = (face === '+z' || face === '-z');
  const sgn = (face === '+z' || face === '+x') ? 1 : -1;
  // local mapping: u along wall, n outward
  const P = (u, yy, n) => along ? [x + u, yy, z + sgn * n] : [x + sgn * n, yy, z + u];
  const B = (builder, ...rest) => builder;
  const boxT = (mat, sc, su, sy, sn, u, yy, n) => {
    const [px, py, pz] = P(u, yy, n);
    if (along) T.box(mat, sc, su, sy, sn, px, py, pz); else T.box(mat, sc, sn, sy, su, px, py, pz);
  };
  const boxC = (mat, sc, hex, su, sy, sn, u, yy, n, tilt = 0) => {
    const [px, py, pz] = P(u, yy, n);
    if (along) C.box(mat, sc, hex, su, sy, sn, px, py, pz, 0, 0, tilt); else C.box(mat, sc, hex, sn, sy, su, px, py, pz, tilt, 0, 0);
  };
  // recessed dark reveal
  boxC(M.decor, 0, 0x2a1c10, w + 0.08, h + 0.08, 0.05, 0, y, 0.025);
  // glowing leaded glass
  boxT(M.glass, TILE.glass, w, h, 0.06, 0, y, 0.05);
  // mullions
  boxT(M.timber, TILE.timber, 0.07, h, 0.05, 0, y, 0.09);
  boxT(M.timber, TILE.timber, w, 0.07, 0.05, 0, y, 0.09);
  // timber frame
  boxT(M.timber, TILE.timber, w + 0.22, 0.12, 0.12, 0, y + h / 2 + 0.06, 0.06);
  boxT(M.timber, TILE.timber, 0.12, h + 0.1, 0.12, -w / 2 - 0.06, y, 0.06);
  boxT(M.timber, TILE.timber, 0.12, h + 0.1, 0.12, w / 2 + 0.06, y, 0.06);
  // stone sill
  boxT(M.stone, TILE.stone, w + 0.42, 0.12, 0.24, 0, y - h / 2 - 0.08, 0.10);
  if (opts.shutters !== false) {
    const sw = w * 0.46;
    for (const s of [-1, 1]) {
      const u = s * (w / 2 + 0.12 + sw / 2);
      boxC(M.decor, 0, shutter, sw, h + 0.04, 0.06, u, y, 0.05);
      // shutter slats
      for (const f of [-0.28, 0.0, 0.28]) boxT(M.timber, TILE.timber, sw - 0.06, 0.045, 0.03, u, y + f * h, 0.09);
      // iron hinge straps
      boxC(M.decor, 0, 0x242322, sw * 0.8, 0.05, 0.02, u, y + h * 0.34, 0.095);
      boxC(M.decor, 0, 0x242322, sw * 0.8, 0.05, 0.02, u, y - h * 0.34, 0.095);
    }
  }
  if (flowers) {
    const fy = y - h / 2 - 0.28;
    boxT(M.timber, TILE.timber, w + 0.2, 0.24, 0.26, 0, fy, 0.16);
    const cols = opts.bloomColors || [0xd94b5a, 0xf2c14e, 0xe88bd0, 0xf4f0e0, 0xb565d8];
    const n = Math.max(3, Math.round(w / 0.22));
    for (let i = 0; i < n; i++) {
      const u = -w / 2 + 0.05 + (i + 0.5) * ((w - 0.1) / n);
      const [px, py, pz] = P(u, fy + 0.17, 0.16);
      C.sph(M.decor, 0x3f7a34, 0.11, px, py - 0.03, pz, 1.1, 0.7, 1.0);
      C.sph(M.decor, cols[i % cols.length], 0.075, px + (along ? 0.02 : 0), py + 0.06, pz + (along ? 0 : 0.02));
    }
    // trailing greenery
    for (const s of [-1, 1]) {
      const [px, py, pz] = P(s * (w / 2 - 0.05), fy - 0.2, 0.27);
      C.sph(M.decor, 0x4a8a3a, 0.08, px, py, pz, 0.8, 2.2, 0.6);
    }
  }
}

// Half-timber framing on a wall face: top/bottom rails, vertical studs, diagonal braces.
export function addHalfTimber(T, M, face, cx, cz, len, wallH, opts = {}) {
  const along = (face === '+z' || face === '-z');
  const sgn = (face === '+z' || face === '+x') ? 1 : -1;
  const out = 0.05;
  const P = (u, yy, n) => along ? [cx + u, yy, cz + sgn * n] : [cx + sgn * n, yy, cz + u];
  const box = (su, sy, sn, u, yy, n, tilt = 0) => {
    const [px, py, pz] = P(u, yy, n);
    if (along) T.box(M.timber, TILE.timber, su, sy, sn, px, py, pz, 0, 0, tilt);
    else T.box(M.timber, TILE.timber, sn, sy, su, px, py, pz, tilt, 0, 0);
  };
  const t = 0.16;
  box(len, t, 0.1, 0, wallH - 0.12, out);
  box(len, t * 0.8, 0.1, 0, 0.62, out);
  const studs = opts.studs || [];
  for (const u of studs) box(t, wallH - 0.7, 0.1, u, (wallH - 0.7) / 2 + 0.62, out);
  // mid rail
  if (opts.midRail !== false) box(len, t * 0.75, 0.1, 0, wallH * 0.58, out);
  for (const [u, dir] of (opts.braces || [])) {
    const bh = wallH * 0.40;
    const bl = Math.hypot(bh, bh * 0.8);
    box(0.13, bl, 0.09, u, wallH * 0.58 + bh / 2 + 0.05, out, dir * Math.atan2(bh * 0.8, bh));
  }
  // pegs
  for (const u of studs) {
    const [px, py, pz] = P(u, wallH - 0.12, out + 0.06);
    T.cyl(M.timber, TILE.timber, 0.035, 0.035, 0.03, 6, px, py, pz, along ? Math.PI / 2 : 0, 0, along ? 0 : Math.PI / 2);
  }
}

// Stone foundation course with slightly proud stones look (textured)
export function addStonePlinth(T, M, w, d, h = 0.55, y0 = 0, o = 0.02) {
  T.box(M.stone, TILE.stone, w + 0.22, h, 0.2, 0, y0 + h / 2, d / 2 + o);
  T.box(M.stone, TILE.stone, w + 0.22, h, 0.2, 0, y0 + h / 2, -d / 2 - o);
  T.box(M.stone, TILE.stone, 0.2, h, d + 0.22, w / 2 + o, y0 + h / 2, 0);
  T.box(M.stone, TILE.stone, 0.2, h, d + 0.22, -w / 2 - o, y0 + h / 2, 0);
}

// Climbing ivy patch on a wall: clustered leaves + vine stems
export function addIvy(C, M, face, x, y, z, w, h, seed = 3) {
  const rand = rng(seed);
  const along = (face === '+z' || face === '-z');
  const sgn = (face === '+z' || face === '+x') ? 1 : -1;
  const greens = [0x3d6b2e, 0x4f8238, 0x345c28, 0x5d8f3e];
  const n = Math.round(w * h * 9);
  for (let i = 0; i < n; i++) {
    const u = (rand() - 0.5) * w, yy = y + (rand() - 0.5) * h;
    const px = along ? x + u : x + sgn * 0.06, pz = along ? z + sgn * 0.06 : z + u;
    C.sph(M.decor, greens[i % 4], 0.09 + rand() * 0.07, px, yy, pz, 1.2, 0.9, 0.35);
  }
}

// ---------- Props ----------
export function addBarrel(T, C, M, x, y, z, s = 1) {
  T.cyl(M.timber, TILE.timber, 0.33 * s, 0.37 * s, 0.86 * s, 10, x, y + 0.43 * s, z);
  C.cyl(M.decor, 0, 0x2c2b29, 0.355 * s, 0.365 * s, 0.06 * s, 10, x, y + 0.2 * s, z);
  C.cyl(M.decor, 0, 0x2c2b29, 0.34 * s, 0.345 * s, 0.06 * s, 10, x, y + 0.68 * s, z);
}
export function addCrate(T, C, M, x, y, z, s = 0.7, ry = 0) {
  T.box(M.timber, TILE.timber, s, s, s, x, y + s / 2, z, 0, ry, 0);
  C.box(M.decor, 0, 0x3e2814, s + 0.03, 0.07, s + 0.03, x, y + s * 0.9, z, 0, ry, 0);
  C.box(M.decor, 0, 0x3e2814, s + 0.03, 0.07, s + 0.03, x, y + s * 0.1, z, 0, ry, 0);
}
export function addSack(C, M, x, y, z, col = 0xcdb27a) {
  C.cyl(M.decor, 0, col, 0.24, 0.33, 0.62, 7, x, y + 0.31, z, 0.08, 0, 0.06);
  C.cyl(M.decor, 0, 0x8a6a3a, 0.1, 0.13, 0.1, 6, x, y + 0.66, z);
}
export function addFirewood(T, C, M, face, x, y, z, len = 1.6) {
  const along = (face === '+z' || face === '-z');
  const rows = 3;
  for (let r = 0; r < rows; r++) {
    const cnt = 6 - r;
    for (let i = 0; i < cnt; i++) {
      const u = (i - (cnt - 1) / 2) * 0.25;
      const yy = y + 0.12 + r * 0.22;
      const px = along ? x + u : x, pz = along ? z : z + u;
      T.cyl(M.timber, TILE.timber, 0.11, 0.11, 0.62, 6, px, yy, pz, along ? Math.PI / 2 : 0, 0, along ? 0 : Math.PI / 2);
      C.cyl(M.decor, 0, 0xd8b98a, 0.085, 0.085, 0.02, 6, px + (along ? 0 : (face === '+x' ? 0.32 : -0.32)), yy, pz + (along ? (face === '+z' ? 0.32 : -0.32) : 0), along ? Math.PI / 2 : 0, 0, along ? 0 : Math.PI / 2);
    }
  }
}
export function addLantern(C, M, x, y, z) {
  C.box(M.decor, 0, 0x222120, 0.22, 0.05, 0.22, x, y + 0.2, z);
  C.box(M.decor, 0, 0xffd27a, 0.16, 0.26, 0.16, x, y + 0.04, z);
  C.box(M.decor, 0, 0x222120, 0.22, 0.05, 0.22, x, y - 0.12, z);
  C.cyl(M.decor, 0, 0x222120, 0.02, 0.02, 0.18, 4, x, y + 0.3, z);
}
export function addBench(T, M, x, y, z, ry = 0) {
  T.box(M.timber, TILE.timber, 1.4, 0.08, 0.42, x, y + 0.46, z, 0, ry, 0);
  T.box(M.timber, TILE.timber, 1.4, 0.36, 0.07, x - Math.sin(ry) * 0.18, y + 0.72, z - Math.cos(ry) * 0.18, 0, ry, 0);
  for (const s of [-0.55, 0.55]) T.box(M.timber, TILE.timber, 0.08, 0.44, 0.36, x + Math.cos(ry) * s, y + 0.22, z - Math.sin(ry) * s, 0, ry, 0);
}
export function addWagonWheel(T, C, M, face, x, y, z) {
  const along = (face === '+z' || face === '-z');
  const rx = along ? 0 : Math.PI / 2;
  const rz = along ? Math.PI / 2 : 0;
  // rim as torus-ish: use ring of short boxes
  const R = 0.62;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const u = Math.cos(a) * R, yy = y + R + Math.sin(a) * R;
    const px = along ? x + u : x, pz = along ? z : z + u;
    if (along) T.box(M.timber, TILE.timber, 0.34, 0.09, 0.08, px, yy, pz, 0, 0, a + Math.PI / 2);
    else T.box(M.timber, TILE.timber, 0.08, 0.09, 0.34, px, yy, pz, -(a + Math.PI / 2), 0, 0);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI;
    if (along) T.box(M.timber, TILE.timber, R * 2 - 0.05, 0.06, 0.06, x, y + R, z, 0, 0, a);
    else T.box(M.timber, TILE.timber, 0.06, R * 2 - 0.05, 0.06, x, y + R, z, a, 0, 0);
  }
  C.cyl(M.decor, 0, 0x3a2a1c, 0.12, 0.12, 0.14, 8, x, y + R, z, along ? Math.PI / 2 : 0, 0, along ? 0 : Math.PI / 2);
}
export function addHayBale(C, M, x, y, z, ry = 0) {
  C.box(M.decor, 0, 0xd2ad52, 1.1, 0.62, 0.68, x, y + 0.31, z, 0, ry, 0);
  C.box(M.decor, 0, 0x8a6a30, 1.12, 0.05, 0.06, x, y + 0.31, z, 0, ry, 0);
}

// =====================================================================
// POUR FARM FARMHOUSE — rich exterior (half-timber, stone plinth, shutters,
// flower boxes, porch railing/bench/lantern, ivy, firewood, rain barrel)
// Coordinates are farmhouse-local (front door faces +z).
// =====================================================================
export function decorateFarmhouse(root, roofGroup, lm) {
  const M = getDetailMaterials();
  const w = lm.w, d = lm.d, hw = w / 2, hd = d / 2;
  const wallH = 3.2, doorW = 2.0;
  const T = makeTexBuilder();
  const C = makeTintBuilder();

  // Textured plaster skin slightly proud of the old wall (covers blank walls, keeps doorway open)
  const skin = 0.215; // wall outer face is hw/hd + 0.18 (0.36 thick walls centred on hw)
  T.box(M.plaster, TILE.plaster, w + 0.02, wallH - 0.5, 0.05, 0, 0.5 + (wallH - 0.5) / 2, -hd - skin);
  T.box(M.plaster, TILE.plaster, 0.05, wallH - 0.5, d + 0.02, -hw - skin, 0.5 + (wallH - 0.5) / 2, 0);
  T.box(M.plaster, TILE.plaster, 0.05, wallH - 0.5, d + 0.02, hw + skin, 0.5 + (wallH - 0.5) / 2, 0);
  const segW = (w - doorW) / 2;
  T.box(M.plaster, TILE.plaster, segW, wallH - 0.5, 0.05, -(doorW / 2 + segW / 2), 0.5 + (wallH - 0.5) / 2, hd + skin);
  T.box(M.plaster, TILE.plaster, segW, wallH - 0.5, 0.05, +(doorW / 2 + segW / 2), 0.5 + (wallH - 0.5) / 2, hd + skin);
  T.box(M.plaster, TILE.plaster, doorW + 0.02, wallH - 2.45, 0.05, 0, 2.45 + (wallH - 2.45) / 2, hd + skin);

  // Raised fieldstone plinth + corner quoins
  addStonePlinth(T, M, w, d, 0.52, 0, 0.17);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const qw = k % 2 ? 0.34 : 0.5;
      T.box(M.stone, TILE.stone, qw, 0.6, 0.5, sx * (hw + 0.02), 0.82 + k * 0.6, sz * (hd + 0.0) - sz * 0.0);
      T.box(M.stone, TILE.stone, 0.5, 0.6, qw, sx * (hw + 0.0), 0.82 + k * 0.6, sz * (hd + 0.02));
    }
  }

  // Half-timber framing
  addHalfTimber(T, M, '+z', -(doorW / 2 + segW / 2), hd + 0.22, segW - 0.1, wallH, { studs: [-1.15, 1.15], braces: [[-1.45, 1], [1.45, -1]] });
  addHalfTimber(T, M, '+z', +(doorW / 2 + segW / 2), hd + 0.22, segW - 0.1, wallH, { studs: [-1.15, 1.15], braces: [[-1.45, 1], [1.45, -1]] });
  addHalfTimber(T, M, '-z', 0, -hd - 0.22, w - 0.1, wallH, { studs: [-3.0, -1.0, 1.0, 3.0], braces: [[-3.7, 1], [3.7, -1]] });
  addHalfTimber(T, M, '-x', -hw - 0.22, 0, d - 0.1, wallH, { studs: [-2.1, 2.1], braces: [[-2.7, 1], [2.7, -1]] });
  addHalfTimber(T, M, '+x', hw + 0.22, 0, d - 0.1, wallH, { studs: [-2.1, 2.1], braces: [[-2.7, 1], [2.7, -1]] });

  // Windows: leaded glass, shutters, flower boxes
  addWindow(T, C, M, '+z', -2.75, 1.65, hd + 0.2, 1.2, 1.0, { shutter: 0x3f6b45 });
  addWindow(T, C, M, '+z', 2.75, 1.65, hd + 0.2, 1.2, 1.0, { shutter: 0x3f6b45 });
  addWindow(T, C, M, '-x', -hw - 0.2, 1.65, 0.1, 1.25, 1.0, { shutter: 0x3f6b45, flowers: true });
  addWindow(T, C, M, '+x', hw + 0.2, 1.65, 0.1, 1.25, 1.0, { shutter: 0x3f6b45, flowers: true });
  addWindow(T, C, M, '-z', 2.2, 1.7, -hd - 0.2, 1.2, 1.0, { shutter: 0x3f6b45, flowers: false });

  // Door frame + iron strap details + stone stoop
  T.box(M.stone, TILE.stone, doorW + 0.9, 0.16, 0.7, 0, 0.08, hd + 1.75);

  // Covered porch: railing with balusters between the posts, bench, hanging lantern
  const pz = hd + 1.32;
  for (const s of [-1, 1]) {
    const x0 = s * 2.0, x1 = s * (hw - 0.1);
    T.box(M.timber, TILE.timber, Math.abs(x1 - x0), 0.1, 0.12, (x0 + x1) / 2, 0.98, pz);
    T.box(M.timber, TILE.timber, Math.abs(x1 - x0), 0.08, 0.1, (x0 + x1) / 2, 0.2, pz);
    const n = 6;
    for (let i = 1; i < n; i++) {
      const bx = x0 + (x1 - x0) * (i / n);
      T.box(M.timber, TILE.timber, 0.06, 0.74, 0.06, bx, 0.58, pz);
    }
    T.box(M.timber, TILE.timber, 0.2, 2.62, 0.2, x1, 1.31, pz);
  }
  addBench(T, M, -3.25, 0.1, hd + 0.55);
  addLantern(C, M, 1.75, 2.25, pz + 0.05);
  addLantern(C, M, -1.75, 2.25, pz + 0.05);

  // Climbing ivy on the left wall, firewood under the right eave, rain barrel at the front-right corner
  addIvy(C, M, '-x', -hw - 0.22, 1.9, -1.6, 2.2, 2.4, 9);
  addFirewood(T, C, M, '+x', hw + 0.58, 0, -1.9);
  addBarrel(T, C, M, hw + 0.72, 0, hd - 0.9, 1.0);
  // watering can & flower pot by the stoop
  C.cyl(M.decor, 0, 0x6f8f7a, 0.14, 0.17, 0.26, 8, -1.75, 0.13, hd + 1.7);
  C.cyl(M.decor, 0, 0xb5643a, 0.2, 0.15, 0.26, 8, 1.9, 0.13, hd + 1.75);
  C.sph(M.decor, 0xd94b5a, 0.16, 1.9, 0.36, hd + 1.75, 1, 0.8, 1);

  T.build(root, true);
  C.build(root, true);

  // ---- Roof details (hidden with roof cutaway) ----
  const RT = makeTexBuilder();
  const RC = makeTintBuilder();
  const ridgeH = 2.65;
  // fascia boards along both eaves + gable barge boards
  RT.box(M.timber, TILE.timber, w + 0.95, 0.2, 0.08, 0, wallH - 0.12, hd + 0.66);
  RT.box(M.timber, TILE.timber, w + 0.95, 0.2, 0.08, 0, wallH - 0.12, -hd - 0.66);
  const slopeAng = Math.atan2(ridgeH, hd + 0.65);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const len = Math.hypot(hd + 0.65, ridgeH) + 0.1;
      RT.box(M.timber, TILE.timber, 0.08, 0.2, len, sx * (hw + 0.46), wallH + ridgeH / 2 + 0.06, sz * (hd + 0.65) / 2, sz > 0 ? +slopeAng : -slopeAng, 0, 0);
    }
  }
  // exposed rafter tails under the eaves
  for (let i = -4; i <= 4; i++) {
    RT.box(M.timber, TILE.timber, 0.1, 0.12, 0.55, i * 1.05, wallH - 0.08, hd + 0.42);
    RT.box(M.timber, TILE.timber, 0.1, 0.12, 0.55, i * 1.05, wallH - 0.08, -hd - 0.42);
  }
  // gable half-timber (front & back? gables are on +/-x ends)
  for (const sx of [-1, 1]) {
    RT.box(M.timber, TILE.timber, 0.08, 1.5, 0.14, sx * (hw + 0.19), wallH + 0.75, 0);
    RT.box(M.timber, TILE.timber, 0.08, 0.14, d - 0.2, sx * (hw + 0.19), wallH + 0.08, 0);
    for (const s of [-1, 1]) RT.box(M.timber, TILE.timber, 0.08, 0.12, 2.2, sx * (hw + 0.19), wallH + 1.05, s * 1.25, 0, 0, 0);
  }
  // small gable window on the +x end
  RC.box(M.decor, 0, 0x2a1c10, 0.06, 0.62, 0.62, hw + 0.2, wallH + 0.95, 0);
  RT.box(M.glass, TILE.glass, 0.05, 0.5, 0.5, hw + 0.23, wallH + 0.95, 0);
  RT.box(M.timber, TILE.timber, 0.06, 0.56, 0.05, hw + 0.26, wallH + 0.95, 0);
  // chimney crown pots
  RT.box(M.stone, TILE.stone, 1.3, 0.18, 1.3, -1.8, wallH + 3.62, -hd + 0.65);
  for (const ox of [-0.28, 0.28]) RT.cyl(M.stone, TILE.stone, 0.16, 0.19, 0.42, 8, -1.8 + ox, wallH + 3.9, -hd + 0.65);
  RT.build(roofGroup, true);
  RC.build(roofGroup, true);
}

// =====================================================================
// POUR FARM BARN — plank skin, stone base, cross-braced look, hayloft door
// + hoist beam on the front gable, wagon wheel, hay bales, hitching rail
// =====================================================================
export function decorateBarn(root, roofGroup, lm) {
  const M = getDetailMaterials();
  const w = lm.w, d = lm.d, hw = w / 2, hd = d / 2;
  const wallH = 3.6, doorW = 2.8;
  const T = makeTexBuilder();
  const C = makeTintBuilder();
  const skin = 0.215; // wall outer face is hw/hd + 0.18 (0.36 thick walls centred on hw)
  T.box(M.barn, TILE.barn, w + 0.02, wallH - 0.36, 0.05, 0, 0.36 + (wallH - 0.36) / 2, -hd - skin);
  T.box(M.barn, TILE.barn, 0.05, wallH - 0.36, d + 0.02, -hw - skin, 0.36 + (wallH - 0.36) / 2, 0);
  T.box(M.barn, TILE.barn, 0.05, wallH - 0.36, d + 0.02, hw + skin, 0.36 + (wallH - 0.36) / 2, 0);
  const segW = (w - doorW) / 2;
  T.box(M.barn, TILE.barn, segW, wallH - 0.36, 0.05, -(doorW / 2 + segW / 2), 0.36 + (wallH - 0.36) / 2, hd + skin);
  T.box(M.barn, TILE.barn, segW, wallH - 0.36, 0.05, +(doorW / 2 + segW / 2), 0.36 + (wallH - 0.36) / 2, hd + skin);
  T.box(M.barn, TILE.barn, doorW + 0.02, wallH - 2.82, 0.05, 0, 2.82 + (wallH - 2.82) / 2, hd + skin);

  // stone foundation
  addStonePlinth(T, M, w, d, 0.4, 0, 0.17);

  // heavy timber framing bands + diagonal braces on the plank walls
  const band = (face) => {
    const along = face === '+z' || face === '-z';
    const sgn = (face === '+z' || face === '+x') ? 1 : -1;
    const len = along ? w : d;
    const P = (u, yy, n) => along ? [u, yy, sgn * ((along ? hd : hw) + 0.18 + n)] : [sgn * (hw + 0.18 + n), yy, u];
    const put = (su, sy, sn, u, yy, n, tilt = 0) => {
      const [px, py, pz] = P(u, yy, n);
      if (along) T.box(M.timber, TILE.timber, su, sy, sn, px, py, pz, 0, 0, tilt);
      else T.box(M.timber, TILE.timber, sn, sy, su, px, py, pz, tilt, 0, 0);
    };
    put(len + 0.1, 0.2, 0.1, 0, wallH - 0.14, 0.06);
    put(len + 0.1, 0.16, 0.1, 0, 0.5, 0.06);
    if (face === '+z') {
      for (const s of [-1, 1]) {
        const c = s * (doorW / 2 + segW / 2);
        put(0.18, wallH - 0.5, 0.1, c, wallH / 2, 0.06);
        const bl = Math.hypot(segW * 0.8, wallH - 1.0);
        put(0.14, bl, 0.09, c - s * 0.0, wallH / 2, 0.06, s * Math.atan2(segW * 0.8, wallH - 1.0));
      }
    } else {
      const n = Math.max(2, Math.round(len / 2.4));
      for (let i = 1; i < n; i++) {
        const u = -len / 2 + (i * len) / n;
        put(0.18, wallH - 0.5, 0.1, u, wallH / 2, 0.06);
      }
      for (const s of [-1, 1]) {
        const bl = Math.hypot(len / n * 0.9, wallH - 1.0);
        put(0.13, bl, 0.09, s * (len / 2 - len / n / 2), wallH / 2, 0.06, s * Math.atan2(len / n * 0.9, wallH - 1.0));
      }
    }
  };
  band('+z'); band('-z'); band('-x'); band('+x');

  // small barn side windows with shutters (no flowers)
  addWindow(T, C, M, '-x', -hw - 0.2, 2.0, -1.2, 0.9, 0.8, { shutter: 0x8a3326, flowers: false });
  addWindow(T, C, M, '+x', hw + 0.2, 2.0, -1.2, 0.9, 0.8, { shutter: 0x8a3326, flowers: false });

  // wagon wheel leaning on the left front wall, hay bales, hitching rail on the right
  addWagonWheel(T, C, M, '+z', -hw + 0.9, 0.0, hd + 0.22);
  addHayBale(C, M, hw + 0.75, 0, -0.4, 0.1);
  addHayBale(C, M, hw + 0.8, 0, 0.55, -0.15);
  addHayBale(C, M, hw + 0.78, 0.62, 0.05, 0.05);
  // hitching rail
  for (const zz of [hd - 0.2, hd - 2.4]) T.box(M.timber, TILE.timber, 0.14, 1.05, 0.14, hw + 1.9, 0.52, zz);
  T.box(M.timber, TILE.timber, 0.12, 0.12, 2.6, hw + 1.9, 0.98, hd - 1.3);
  // water trough by the hitching rail
  T.box(M.timber, TILE.timber, 0.6, 0.42, 1.3, hw + 1.25, 0.21, hd - 1.3);
  C.box(M.decor, 0, 0x3f86a8, 0.48, 0.04, 1.18, hw + 1.25, 0.42, hd - 1.3);
  // lantern by the barn doors
  addLantern(C, M, doorW / 2 + 0.45, 2.55, hd + 0.35);

  T.build(root, true);
  C.build(root, true);

  // Roof: hayloft door + hoist beam on the front gable... barn gables are on +/-x.
  // Put the hayloft + hoist on the FRONT gable end? Barn ridge runs along x, so gables are at +/-x.
  // Instead add a hayloft hatch high on the front wall above the doors (visible from the yard).
  const RT = makeTexBuilder();
  const RC = makeTintBuilder();
  RT.box(M.timber, TILE.timber, w + 0.95, 0.22, 0.08, 0, wallH - 0.12, hd + 0.72);
  RT.box(M.timber, TILE.timber, w + 0.95, 0.22, 0.08, 0, wallH - 0.12, -hd - 0.72);
  for (let i = -4; i <= 4; i++) {
    RT.box(M.timber, TILE.timber, 0.12, 0.14, 0.6, i * 1.15, wallH - 0.08, hd + 0.45);
    RT.box(M.timber, TILE.timber, 0.12, 0.14, 0.6, i * 1.15, wallH - 0.08, -hd - 0.45);
  }
  // hayloft hatch above the doors
  RC.box(M.decor, 0, 0x3a2214, 1.1, 0.72, 0.06, 0, 3.24, hd + 0.2);
  RT.box(M.timber, TILE.timber, 1.0, 0.62, 0.06, 0, 3.24, hd + 0.24);
  RC.box(M.decor, 0, 0x5a3a20, 0.08, 0.62, 0.04, 0, 3.24, hd + 0.28);
  // hoist beam projecting from above the hatch
  RT.box(M.timber, TILE.timber, 0.16, 0.18, 1.3, 0, 3.5, hd + 0.8);
  RT.box(M.timber, TILE.timber, 0.12, 0.7, 0.12, 0, 3.2, hd + 0.5, 0.7, 0, 0);
  C.cyl; // noop
  RC.cyl(M.decor, 0, 0x2a2928, 0.09, 0.09, 0.16, 8, 0, 3.36, hd + 1.32, 0, 0, Math.PI / 2);
  RC.cyl(M.decor, 0, 0xc9a86a, 0.018, 0.018, 0.7, 4, 0, 3.0, hd + 1.32);
  // gable planks trim on ends
  RT.build(roofGroup, true);
  RC.build(roofGroup, true);
}

// World-space placement helper: converts a local building frame into a parent group transform.
function framePoint(fr, lx, lz) {
  const c = Math.cos(fr.rotY), s = Math.sin(fr.rotY);
  return { x: fr.x + lx * c + lz * s, z: fr.z - lx * s + lz * c };
}

// Build a gable roof (two shingle slopes + ridge + fascia) in LOCAL coords into builders.
function addGableRoof(RT, RC, M, roofMat, w, d, wallH, ridgeH, tint, overhang = 0.55) {
  const hd = d / 2;
  const slopeLen = Math.hypot(hd + overhang, ridgeH);
  const ang = Math.atan2(ridgeH, hd + overhang);
  const y = wallH + ridgeH / 2 - 0.04;
  RT.box(roofMat, TILE.roof, w + overhang * 2, 0.2, slopeLen, 0, y, -(hd + overhang) / 2, +ang, 0, 0);
  RT.box(roofMat, TILE.roof, w + overhang * 2, 0.2, slopeLen, 0, y, +(hd + overhang) / 2, -ang, 0, 0);
  RT.box(M.timber, TILE.timber, w + overhang * 2 + 0.1, 0.22, 0.26, 0, wallH + ridgeH + 0.02, 0);
  // fascia
  RT.box(M.timber, TILE.timber, w + overhang * 2, 0.18, 0.08, 0, wallH - 0.1, hd + overhang);
  RT.box(M.timber, TILE.timber, w + overhang * 2, 0.18, 0.08, 0, wallH - 0.1, -hd - overhang);
  // gable end barge boards
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    RT.box(M.timber, TILE.timber, 0.08, 0.18, slopeLen, sx * (w / 2 + overhang - 0.02), y + 0.08, sz * (hd + overhang) / 2, sz > 0 ? -ang : ang, 0, 0);
  }
  // tint overlay unused (roofMat already tint-capable)
  void tint; void RC;
}

function addGableEnds(RT, M, wallMat, w, d, wallH, ridgeH, inset = 0.0) {
  const hw = w / 2;
  for (const sx of [-1, 1]) {
    const g = makeGablePrism(d, ridgeH, 0.3);
    RT.geo(wallMat, TILE.plaster, g, sx * (hw - 0.15 + inset), wallH, 0, 0, Math.PI / 2, 0);
    // gable timber: collar + king post
    RT.box(M.timber, TILE.timber, 0.08, 0.14, d - 0.3, sx * (hw + 0.02), wallH + 0.08, 0);
    RT.box(M.timber, TILE.timber, 0.08, ridgeH * 0.7, 0.14, sx * (hw + 0.02), wallH + ridgeH * 0.35, 0);
  }
}

function addChimney(RT, M, x, z, baseY, h) {
  RT.box(M.stone, TILE.stone, 0.85, h, 0.85, x, baseY + h / 2, z);
  RT.box(M.stone, TILE.stone, 1.05, 0.18, 1.05, x, baseY + h + 0.09, z);
  RT.cyl(M.stone, TILE.stone, 0.15, 0.18, 0.36, 8, x, baseY + h + 0.36, z);
}

// ---------- Sign on wrought-iron bracket ----------
const _signMats = new Map();
export function makeSignMesh(text, w = 1.7, h = 0.55, opts = {}) {
  const key = text;
  if (!_signMats.has(key)) {
    _signMats.set(key, new THREE.MeshStandardMaterial({ map: makeSignTexture(text, opts), roughness: 0.8 }));
  }
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), _signMats.get(key));
  m.castShadow = true;
  return m;
}

// =====================================================================
// HOME HOLLOWS — shop exteriors (store / smithy), cottages, shared detail
// All static detail is merged per material into the village group.
// =====================================================================
export function createVillageDetailBuilders() {
  const M = getDetailMaterials();
  return { M, T: makeTexBuilder(), RT: makeTintBuilder(), RC: makeTintBuilder(), roofT: makeTintBuilder() };
}

// Adds exterior detail for a shop. kind: 'store' | 'smithy'. fr = {x, z, w, d, rotY, y}
export function detailShopExterior(B, fr, kind) {
  const M = getDetailMaterials();
  const grp = new THREE.Group();
  grp.position.set(fr.x, fr.y, fr.z);
  grp.rotation.y = fr.rotY;
  const w = fr.w, d = fr.d, hw = w / 2, hd = d / 2;
  const wallH = 3.15, doorW = 1.8;
  const sideW = (w - doorW) / 2;
  const LT = makeTexBuilder();
  const LC = makeTintBuilder();
  const skin = 0.03;
  const plasterKey = M.plaster;
  // plaster skin
  LT.box(plasterKey, TILE.plaster, w + 0.02, wallH - 0.5, 0.05, 0, 0.5 + (wallH - 0.5) / 2, -hd - skin);
  LT.box(plasterKey, TILE.plaster, 0.05, wallH - 0.5, d + 0.02, -hw - skin, 0.5 + (wallH - 0.5) / 2, 0);
  LT.box(plasterKey, TILE.plaster, 0.05, wallH - 0.5, d + 0.02, hw + skin, 0.5 + (wallH - 0.5) / 2, 0);
  LT.box(plasterKey, TILE.plaster, sideW, wallH - 0.5, 0.05, -(doorW / 2 + sideW / 2), 0.5 + (wallH - 0.5) / 2, hd + skin);
  LT.box(plasterKey, TILE.plaster, sideW, wallH - 0.5, 0.05, +(doorW / 2 + sideW / 2), 0.5 + (wallH - 0.5) / 2, hd + skin);
  LT.box(plasterKey, TILE.plaster, doorW + 0.3, wallH - 2.45, 0.05, 0, 2.45 + (wallH - 2.45) / 2, hd + skin);
  // stone plinth
  addStonePlinth(LT, M, w, d, 0.52, 0);
  // corner timbers
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) LT.box(M.timber, TILE.timber, 0.3, wallH - 0.45, 0.3, sx * (hw + 0.02), 0.5 + (wallH - 0.5) / 2, sz * (hd + 0.02));
  // half timber
  const sc = sideW / 2;
  addHalfTimber(LT, M, '+z', -(doorW / 2 + sc), hd + 0.05, sideW - 0.1, wallH, { studs: [-sc * 0.5, sc * 0.5], braces: [[-sc * 0.75, 1]] });
  addHalfTimber(LT, M, '+z', +(doorW / 2 + sc), hd + 0.05, sideW - 0.1, wallH, { studs: [-sc * 0.5, sc * 0.5], braces: [[sc * 0.75, -1]] });
  addHalfTimber(LT, M, '-z', 0, -hd - 0.05, w - 0.1, wallH, { studs: [-2.6, 0, 2.6], braces: [[-3.4, 1], [3.4, -1]] });
  addHalfTimber(LT, M, '-x', -hw - 0.05, 0, d - 0.1, wallH, { studs: [-1.5, 1.5] });
  addHalfTimber(LT, M, '+x', hw + 0.05, 0, d - 0.1, wallH, { studs: [-1.5, 1.5] });
  // door frame
  for (const s of [-1, 1]) LT.box(M.timber, TILE.timber, 0.18, 2.5, 0.16, s * (doorW / 2 + 0.1), 1.25, hd + 0.08);
  LT.box(M.timber, TILE.timber, doorW + 0.4, 0.2, 0.18, 0, 2.55, hd + 0.08);
  // stone steps
  LT.box(M.stone, TILE.stone, doorW + 0.8, 0.14, 0.62, 0, 0.07, hd + 0.45);

  const shutter = kind === 'store' ? 0x3d6a8a : 0x7a3026;
  const blooms = kind === 'store' ? [0xf2c14e, 0xd94b5a, 0xf4f0e0, 0xe88bd0] : [0xd9642e, 0xf2c14e, 0xc9402e];
  // front windows either side of door
  addWindow(LT, LC, M, '+z', -(doorW / 2 + sc), 1.75, hd + 0.18, 1.35, 1.05, { shutter, bloomColors: blooms });
  addWindow(LT, LC, M, '+z', +(doorW / 2 + sc), 1.75, hd + 0.18, 1.35, 1.05, { shutter, bloomColors: blooms });
  addWindow(LT, LC, M, '-x', -hw - 0.18, 1.8, 0.2, 1.2, 1.0, { shutter, flowers: kind === 'store' });
  addWindow(LT, LC, M, '+x', hw + 0.18, 1.8, 0.2, 1.2, 1.0, { shutter, flowers: kind === 'store' });

  if (kind === 'store') {
    // striped cloth awning over the storefront, sloped, on timber brackets
    const aw = w - 0.6, az = hd + 0.95;
    for (let i = 0; i < 10; i++) {
      const sx = -aw / 2 + (i + 0.5) * (aw / 10);
      LC.box(M.decor, 0, i % 2 ? 0xf1e6cc : 0x3f7a4e, aw / 10, 0.06, 1.7, sx, 2.95, az, 0.32, 0, 0);
    }
    // scalloped valance
    for (let i = 0; i < 10; i++) {
      const sx = -aw / 2 + (i + 0.5) * (aw / 10);
      LC.box(M.decor, 0, i % 2 ? 0xf1e6cc : 0x3f7a4e, aw / 10 - 0.02, 0.22, 0.05, sx, 2.58, hd + 1.76);
    }
    for (const s of [-1, 1]) LT.box(M.timber, TILE.timber, 0.1, 0.1, 1.75, s * (aw / 2 - 0.1), 2.98, az, 0.32, 0, 0);
    // hanging sign bracket to the right of the door
    LC.box(M.decor, 0, 0x222120, 0.06, 0.06, 0.9, doorW / 2 + 0.55, 2.42, hd + 0.5);
    LC.box(M.decor, 0, 0x222120, 0.06, 0.5, 0.06, doorW / 2 + 0.55, 2.2, hd + 0.18, -0.7, 0, 0);
    // porch display: crates of apples, bread crate, cloth bolts, barrels, sacks — kept off the doorway
    const px = -(doorW / 2 + sc) - 0.2;
    addCrate(LT, LC, M, px - 0.55, 0, hd + 0.75, 0.62, 0.1);
    addCrate(LT, LC, M, px + 0.25, 0, hd + 0.8, 0.62, -0.08);
    for (const [ax, az2] of [[-0.15, -0.12], [0.12, 0.05], [0.0, 0.16], [-0.2, 0.14], [0.18, -0.15]]) {
      LC.sph(M.decor, 0xc8322a, 0.1, px - 0.55 + ax, 0.68, hd + 0.75 + az2);
      LC.sph(M.decor, 0xd9a441, 0.11, px + 0.25 + ax, 0.68, hd + 0.8 + az2, 1.3, 0.7, 0.8); // bread loaves
    }
    const qx = doorW / 2 + sc + 0.1;
    addBarrel(LT, LC, M, qx + 0.55, 0, hd + 0.8, 0.95);
    addSack(LC, M, qx - 0.15, 0, hd + 0.72);
    addSack(LC, M, qx + 0.05, 0, hd + 1.25, 0xd8c08a);
    // cloth bolts on a small rack
    for (let i = 0; i < 3; i++) LC.cyl(M.decor, 0, [0x8a3f6b, 0x3f6b8a, 0xc9a24a][i], 0.11, 0.11, 0.62, 8, qx + 1.25, 0.36 + i * 0.0, hd + 0.55 + i * 0.0, 0, 0, Math.PI / 2);
    addLantern(LC, M, -(doorW / 2 + 0.45), 2.2, hd + 0.3);
  } else {
    // smithy: open-timber forge awning on the left side, wrought iron sign bracket, coal bin, quench barrel, ingots, tool rack
    LC.box(M.decor, 0, 0x222120, 0.06, 0.06, 0.9, doorW / 2 + 0.55, 2.42, hd + 0.5);
    LC.box(M.decor, 0, 0x222120, 0.06, 0.5, 0.06, doorW / 2 + 0.55, 2.2, hd + 0.18, -0.7, 0, 0);
    // anvil silhouette on the hanging sign (small iron shape under bracket) — sign itself is separate mesh
    const lx = -(doorW / 2 + sc);
    // awning roof (timber shingles) projecting from front-left
    LT.box(M.shingle, TILE.roof, sideW + 0.6, 0.12, 1.9, lx, 2.75, hd + 0.95, 0.3, 0, 0);
    for (const s of [-1, 1]) {
      LT.box(M.timber, TILE.timber, 0.16, 2.55, 0.16, lx + s * (sideW / 2 + 0.1), 1.27, hd + 1.75);
      LT.box(M.timber, TILE.timber, 0.12, 0.12, 1.8, lx + s * (sideW / 2 + 0.1), 2.75, hd + 0.9, 0.3, 0, 0);
    }
    LT.box(M.timber, TILE.timber, sideW + 0.7, 0.14, 0.14, lx, 2.5, hd + 1.75);
    // coal bin
    LT.box(M.timber, TILE.timber, 1.1, 0.62, 0.8, lx - 0.3, 0.31, hd + 1.0);
    LC.sph(M.decor, 0x1e1d1c, 0.42, lx - 0.3, 0.62, hd + 1.0, 1.2, 0.45, 0.85);
    // quench barrel
    addBarrel(LT, LC, M, lx + 0.95, 0, hd + 1.05, 1.0);
    LC.cyl(M.decor, 0, 0x3a6f8c, 0.29, 0.29, 0.03, 10, lx + 0.95, 0.84, hd + 1.05);
    // right side: ingot crate + tool rack + firewood
    const rx = doorW / 2 + sc;
    addCrate(LT, LC, M, rx - 0.2, 0, hd + 0.8, 0.66, 0.1);
    for (let i = 0; i < 4; i++) LC.box(M.decor, 0, 0x5a5e66, 0.42, 0.09, 0.14, rx - 0.2, 0.71 + i * 0.0, hd + 0.62 + i * 0.12);
    addBarrel(LT, LC, M, rx + 0.75, 0, hd + 0.75, 0.9);
    // tool rack leaning: posts + rail + hanging tools
    LT.box(M.timber, TILE.timber, 1.3, 0.1, 0.1, rx + 0.2, 1.35, hd + 0.3);
    for (let i = 0; i < 3; i++) LC.box(M.decor, 0, 0x3a3d42, 0.07, 0.55, 0.05, rx - 0.25 + i * 0.42, 1.02, hd + 0.32);
    addFirewood(LT, LC, M, '+x', hw + 0.45, 0, -0.6);
  }
  // bake local builders into world group via the frame group
  LT.build(grp, true);
  LC.build(grp, false);
  return grp;
}

// Roof details for a shop, built in the shop's own roofGroup (local coords) so the cutaway hides them.
export function detailShopRoof(roofGroup, fr, kind) {
  const M = getDetailMaterials();
  const w = fr.w, d = fr.d, hd = d / 2;
  const wallH = 3.15, ridgeH = 1.5;
  const RT = makeTintBuilder();
  const roofMat = kind === 'store' ? M.shingleTint : M.slateTint;
  const tint = kind === 'store' ? 0xffffff : 0xffffff;
  // overlay shingle texture onto existing flat roof slabs: add a thin textured shingle layer just above each slope
  const slopeLen = Math.hypot(d * 0.62, 0) ;
  void slopeLen;
  // existing roof: BoxGeometry(w+0.9, 0.24, d*0.62) at [0, wallH+0.68, ±d*0.24], rot x = ∓0.46
  for (const sz of [-1, 1]) {
    RT.box(roofMat, TILE.roof, tint, w + 0.92, 0.06, d * 0.62 + 0.02, 0, wallH + 0.68 + 0.14 * Math.cos(0.46), sz * (d * 0.24 + 0.14 * Math.sin(0.46)), sz > 0 ? 0.46 : -0.46, 0, 0);
  }
  // fascia boards at eaves
  RT.box(M.timber, TILE.timber, 0xffffff, w + 0.95, 0.18, 0.08, 0, wallH + 0.02, hd + 0.62);
  RT.box(M.timber, TILE.timber, 0xffffff, w + 0.95, 0.18, 0.08, 0, wallH + 0.02, -hd - 0.62);
  // gable ends (front & back? ridge runs along x, so gables are at ±x)
  for (const sx of [-1, 1]) {
    const g = makeGablePrism(d + 0.3, 1.42, 0.26);
    RT.geo(M.plasterTint, TILE.plaster, kind === 'store' ? 0xf3e6cc : 0xd8d0c4, g, sx * (w / 2 + 0.02), wallH - 0.02, 0, 0, Math.PI / 2, 0);
    RT.box(M.timber, TILE.timber, 0xffffff, 0.08, 0.14, d + 0.1, sx * (w / 2 + 0.17), wallH + 0.06, 0);
    RT.box(M.timber, TILE.timber, 0xffffff, 0.08, 1.0, 0.14, sx * (w / 2 + 0.17), wallH + 0.5, 0);
    // barge boards following slopes
    const ang = Math.atan2(1.42, (d + 0.3) / 2);
    const sl = Math.hypot((d + 0.3) / 2, 1.42);
    for (const sz of [-1, 1]) RT.box(M.timber, TILE.timber, 0xffffff, 0.08, 0.16, sl, sx * (w / 2 + 0.17), wallH + 0.71, sz * (d + 0.3) / 4, sz > 0 ? -ang : ang, 0, 0);
    // small gable window
    RT.box(M.glass, TILE.glass, 0xffffff, 0.05, 0.46, 0.46, sx * (w / 2 + 0.2), wallH + 0.55, 0);
  }
  // chimney
  const chx = kind === 'store' ? w * 0.28 : -w * 0.3;
  addChimneyTint(RT, M, chx, -d * 0.18, wallH + 0.6, 1.9);
  void ridgeH;
  RT.build(roofGroup, true);
  return { chimneyLocal: { x: chx, z: -d * 0.18, y: wallH + 2.7 } };
}

function addChimneyTint(RT, M, x, z, baseY, h) {
  RT.box(M.stone, TILE.stone, 0xffffff, 0.85, h, 0.85, x, baseY + h / 2, z);
  RT.box(M.stone, TILE.stone, 0xffffff, 1.05, 0.18, 1.05, x, baseY + h + 0.09, z);
  RT.cyl(M.stone, TILE.stone, 0x8a4a36, 0.15, 0.18, 0.36, 8, x, baseY + h + 0.36, z);
}

// =====================================================================
// Village cottages (non-enterable, solid) — varied roofs, chimneys, shutters
// =====================================================================
export function buildCottage(parent, collision, getHeight, cfg) {
  const M = getDetailMaterials();
  const { x, z, w, d, rotY, wallTint = 0xffffff, roofTint = 0xffffff, roofKind = 'shingle', shutter = 0x3f6b45, doorCol = 0x5a3a22 } = cfg;
  const y = getHeight(x, z);
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;
  parent.add(grp);
  const hw = w / 2, hd = d / 2, wallH = 2.9;
  const T = makeTexBuilder();
  const C = makeTintBuilder();
  const wallMat = M.plasterTint;
  // walls
  C.box(wallMat, TILE.plaster, wallTint, w, wallH, d, 0, wallH / 2, 0);
  addStonePlinth(T, M, w, d, 0.55, 0);
  // corner timbers
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) T.box(M.timber, TILE.timber, 0.26, wallH + 0.05, 0.26, sx * hw, wallH / 2, sz * hd);
  // timber frame on front & sides
  T.box(M.timber, TILE.timber, w + 0.06, 0.16, 0.08, 0, wallH - 0.1, hd + 0.02);
  T.box(M.timber, TILE.timber, w + 0.06, 0.14, 0.08, 0, 0.62, hd + 0.02);
  for (const u of [-w * 0.25, w * 0.25]) T.box(M.timber, TILE.timber, 0.14, wallH - 0.6, 0.08, u, 0.6 + (wallH - 0.6) / 2, hd + 0.02);
  // door with frame, cross braces, iron hinges, stoop
  T.box(M.timber, TILE.timber, 1.25, 2.2, 0.1, 0, 1.1, hd + 0.03);
  C.box(M.decor, 0, doorCol, 1.05, 2.05, 0.08, 0, 1.02, hd + 0.08);
  C.box(M.decor, 0, 0x3a2414, 1.0, 0.08, 0.04, 0, 1.02, hd + 0.13, 0, 0, 1.05);
  for (const yy of [0.45, 1.65]) C.box(M.decor, 0, 0x242322, 0.7, 0.07, 0.03, -0.1, yy, hd + 0.13);
  C.sph(M.decor, 0xd8b050, 0.05, 0.36, 1.02, hd + 0.14);
  T.box(M.stone, TILE.stone, 1.7, 0.16, 0.6, 0, 0.08, hd + 0.35);
  // windows
    addWindow(T, C, M, '+z', -w * 0.3, 1.7, hd + 0.05, 0.95, 0.9, { shutter });
  addWindow(T, C, M, '+z', w * 0.3, 1.7, hd + 0.05, 0.95, 0.9, { shutter });
  addWindow(T, C, M, '+x', hw + 0.05, 1.7, 0, 0.95, 0.9, { shutter, flowers: false });
  addWindow(T, C, M, '-x', -hw - 0.05, 1.7, 0, 0.95, 0.9, { shutter, flowers: false });
  // roof
  const ridgeH = 1.7;
  const roofMat = roofKind === 'slate' ? M.slateTint : (roofKind === 'thatch' ? M.thatch : M.shingleTint);
  const overhang = 0.5;
  const slopeLen = Math.hypot(hd + overhang, ridgeH);
  const ang = Math.atan2(ridgeH, hd + overhang);
  for (const sz of [-1, 1]) C.box(roofMat, TILE.roof, roofTint, w + overhang * 2, 0.2, slopeLen, 0, wallH + ridgeH / 2 - 0.04, sz * (hd + overhang) / 2, sz > 0 ? -ang : ang, 0, 0);
  T.box(M.timber, TILE.timber, w + overhang * 2 + 0.1, 0.2, 0.24, 0, wallH + ridgeH + 0.02, 0);
  for (const sz of [-1, 1]) T.box(M.timber, TILE.timber, w + overhang * 2, 0.16, 0.08, 0, wallH - 0.1, sz * (hd + overhang));
  for (const sx of [-1, 1]) {
    const g = makeGablePrism(d, ridgeH, 0.28);
    C.geo(wallMat, TILE.plaster, wallTint, g, sx * (hw - 0.14), wallH, 0, 0, Math.PI / 2, 0);
    T.box(M.timber, TILE.timber, 0.08, ridgeH * 0.75, 0.14, sx * (hw + 0.02), wallH + ridgeH * 0.37, 0);
    const sl = Math.hypot(d / 2 + 0.1, ridgeH);
    for (const sz of [-1, 1]) T.box(M.timber, TILE.timber, 0.08, 0.14, sl, sx * (hw + 0.36), wallH + ridgeH / 2 + 0.02, sz * (d / 4 + 0.05), sz > 0 ? -ang : ang, 0, 0);
    T.box(M.glass, TILE.glass, 0.05, 0.42, 0.42, sx * (hw + 0.03), wallH + 0.6, 0);
  }
  // chimney
  const chx = cfg.chimneyX ?? w * 0.28;
  T.box(M.stone, TILE.stone, 0.75, 2.2, 0.75, chx, wallH + 1.0, -0.4);
  T.box(M.stone, TILE.stone, 0.95, 0.16, 0.95, chx, wallH + 2.15, -0.4);
  T.cyl(M.stone, TILE.stone, 0x8a4a36, 0.14, 0.17, 0.34, 8, chx, wallH + 2.4, -0.4);
  // props
  if (cfg.firewood !== false) addFirewood(T, C, M, '+x', hw + 0.42, 0, -d * 0.15);
  if (cfg.barrel !== false) addBarrel(T, C, M, -hw - 0.5, 0, hd - 0.6, 0.9);
  if (cfg.ivy) addIvy(C, M, '-x', -hw - 0.02, 1.6, -0.4, 1.8, 2.2, 21);
  addLantern(C, M, 0.85, 2.05, hd + 0.22);
  if (cfg.bench) addBench(T, M, -w * 0.32, 0, hd + 1.0);
  T.build(grp, true);
  C.build(grp, true);
  if (collision) {
    collision.addOrientedBox(x, z, w + 0.3, d + 0.3, rotY, 'village_cottage');
  }
  const cp = framePoint({ x, z, rotY }, chx, -0.4);
  return { group: grp, chimney: { x: cp.x, y: y + wallH + 2.6, z: cp.z } };
}
