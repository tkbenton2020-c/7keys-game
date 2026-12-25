import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/addons/BufferGeometryUtils.js';
import { WORLD, RELICS } from './config.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getHeight(x, z) {
  // Flat outpost plateau around (0, 58)
  const dOutpost = Math.hypot(x * 0.85, (z - 56) * 0.95);
  const outpostFlat = 1 - smoothstep(22, 34, dOutpost);

  // Flat Cinder Keep summit arena around (0, -84)
  const dKeep = Math.hypot(x, z + 84);
  const keepFlat = 1 - smoothstep(18, 30, dKeep);
  const keepLift = smoothstep(-50, -68, z) * 1.6;

  // Slightly sunken quarry basin around (-42, -20)
  const dQuarry = Math.hypot((x + 42) * 0.85, (z + 20) * 0.85);
  const quarryDip = -(1 - smoothstep(14, 28, dQuarry)) * 0.75;

  // Gentle organic meadow/forest rolls
  const wave = (Math.sin(x * 0.055) * Math.cos(z * 0.05) * 0.75 + Math.sin((x + z) * 0.035) * 0.45);
  const raw = wave * (1 - outpostFlat) * (1 - keepFlat) + keepLift + quarryDip * (1 - outpostFlat);
  return raw;
}

function colorizeGeometry(geo, hexColor) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const count = g.attributes.position.count;
  const col = new THREE.Color(hexColor);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const jitter = 0.95 + (((i * 17) % 11) / 110);
    colors[i * 3] = Math.min(1, col.r * jitter);
    colors[i * 3 + 1] = Math.min(1, col.g * jitter);
    colors[i * 3 + 2] = Math.min(1, col.b * jitter);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  if (!g.attributes.normal) g.computeVertexNormals();
  // Remove UVs if mismatched before merge
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function addPart(parts, geo, hex, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(px, py, pz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz)
  );
  geo.applyMatrix4(m);
  parts.push(colorizeGeometry(geo, hex));
}

function makeMergedMesh(parts, roughness = 0.86, metalness = 0.08, castShadow = true) {
  const merged = mergeGeometries(parts, false);
  parts.forEach(p => p.dispose());
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness,
    metalness,
  });
  const mesh = new THREE.Mesh(merged, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

function createTerrainTexture() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const toU = (x) => ((x + 84) / 168) * size;
  const toV = (z) => ((z + 120) / 220) * size;

  // Base mossy meadow grass
  const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, '#363b2d');
  baseGrad.addColorStop(0.35, '#3b4a2b');
  baseGrad.addColorStop(0.65, '#465d30');
  baseGrad.addColorStop(1, '#3d5229');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle organic mottling
  for (let i = 0; i < 2400; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * size;
    const y = (Math.sin(i * 78.233) * 19341.123 % 1 + 1) % 1 * size;
    const r = 4 + (i % 16);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(84,108,48,0.14)' : i % 3 === 1 ? 'rgba(42,56,28,0.16)' : 'rgba(110,96,62,0.1)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Whispering Pines deep mossy woodland (East)
  const pineGrad = ctx.createRadialGradient(toU(48), toV(22), 20, toU(48), toV(22), 210);
  pineGrad.addColorStop(0, 'rgba(34, 56, 30, 0.78)');
  pineGrad.addColorStop(1, 'rgba(34, 56, 30, 0)');
  ctx.fillStyle = pineGrad;
  ctx.fillRect(0, 0, size, size);

  // Sunken Stone Quarry ochre/slate basin (Northwest)
  const quarryGrad = ctx.createRadialGradient(toU(-42), toV(-20), 25, toU(-42), toV(-20), 195);
  quarryGrad.addColorStop(0, 'rgba(122, 98, 72, 0.94)');
  quarryGrad.addColorStop(0.6, 'rgba(94, 82, 68, 0.78)');
  quarryGrad.addColorStop(1, 'rgba(94, 82, 68, 0)');
  ctx.fillStyle = quarryGrad;
  ctx.fillRect(0, 0, size, size);

  // Cinder Keep dark stone summit (North)
  const keepGrad = ctx.createRadialGradient(toU(0), toV(-84), 20, toU(0), toV(-84), 165);
  keepGrad.addColorStop(0, 'rgba(78, 74, 72, 0.96)');
  keepGrad.addColorStop(0.7, 'rgba(64, 60, 58, 0.75)');
  keepGrad.addColorStop(1, 'rgba(64, 60, 58, 0)');
  ctx.fillStyle = keepGrad;
  ctx.fillRect(0, 0, size, size);

  // Rutted dirt trails connecting all regions
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const drawRoad = (pts, width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach(([x, z], idx) => {
      if (idx === 0) ctx.moveTo(toU(x), toV(z));
      else ctx.lineTo(toU(x), toV(z));
    });
    ctx.stroke();
  };

  // Main North Road: Outpost -> Crossroads -> Cinder Keep
  const northRoad = [[0, 68], [0, 56], [0, 34], [0, 12], [-4, -12], [0, -38], [0, -64], [0, -84]];
  // East Trail: Outpost -> Whispering Pines
  const eastRoad = [[0, 56], [16, 48], [32, 40], [46, 28], [56, 12]];
  // Northwest Trail: Crossroads -> Sunken Quarry
  const quarryRoad = [[0, 22], [-14, 12], [-26, 2], [-38, -14], [-48, -32]];

  for (const road of [northRoad, eastRoad, quarryRoad]) {
    drawRoad(road, 34, 'rgba(84, 68, 46, 0.55)');
    drawRoad(road, 22, '#7d6343');
    drawRoad(road, 11, '#937752');
  }

  // Emberhollow Outpost Cobblestone Plaza
  const px = toU(0), pz = toV(56);
  const plazaGrad = ctx.createRadialGradient(px, pz, 14, px, pz, 122);
  plazaGrad.addColorStop(0, '#8d806e');
  plazaGrad.addColorStop(0.72, '#7b7061');
  plazaGrad.addColorStop(1, 'rgba(123,112,97,0)');
  ctx.fillStyle = plazaGrad;
  ctx.beginPath();
  ctx.arc(px, pz, 122, 0, Math.PI * 2);
  ctx.fill();

  // Staggered medieval cobblestone paving on plaza
  for (let row = -12; row <= 12; row++) {
    for (let col = -12; col <= 12; col++) {
      const sx = px + col * 9 + (row % 2) * 4.5;
      const sz = pz + row * 7.5;
      if (Math.hypot(sx - px, sz - pz) > 106) continue;
      const shade = 114 + (((row * 31 + col * 17) & 7) * 5);
      ctx.fillStyle = `rgb(${shade + 10}, ${shade}, ${shade - 12})`;
      ctx.fillRect(sx - 3.6, sz - 2.8, 7.2, 5.6);
      ctx.strokeStyle = 'rgba(44, 37, 30, 0.42)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(sx - 3.6, sz - 2.8, 7.2, 5.6);
    }
  }

  // Sparring Ring dirt circle at (-18, 41)
  ctx.fillStyle = '#8b6d4a';
  ctx.beginPath();
  ctx.arc(toU(-18), toV(41), 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5c4428';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Cinder Keep weathered flagstone courtyard at (0, -84)
  const kx = toU(0), kz = toV(-84);
  ctx.fillStyle = '#5a5552';
  ctx.beginPath();
  ctx.arc(kx, kz, 96, 0, Math.PI * 2);
  ctx.fill();
  for (let row = -9; row <= 9; row++) {
    for (let col = -9; col <= 9; col++) {
      const sx = kx + col * 10 + (row % 2) * 5;
      const sz = kz + row * 9;
      if (Math.hypot(sx - kx, sz - kz) > 88) continue;
      const v = 74 + (((row * 19 + col * 13) & 7) * 4);
      ctx.fillStyle = `rgb(${v + 4}, ${v + 1}, ${v})`;
      ctx.fillRect(sx - 4.2, sz - 3.8, 8.4, 7.6);
      ctx.strokeStyle = 'rgba(30, 27, 25, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(sx - 4.2, sz - 3.8, 8.4, 7.6);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSkyDome() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#1e2c44');
  g.addColorStop(0.38, '#46546a');
  g.addColorStop(0.64, '#b87b56');
  g.addColorStop(0.82, '#e2a76f');
  g.addColorStop(1.0, '#6a523e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.SphereGeometry(210, 20, 14);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
  return new THREE.Mesh(geo, mat);
}

export class World {
  constructor(scene, loader) {
    this.scene = scene;
    this.loader = loader;
    this.aabbs = [];
    this.circles = [];
    this.cullables = []; // { obj, x, z, maxDist }
    this.flames = [];
    this.flickerLights = [];
    this.relicMeshes = new Map();
    this.crates = [];
    this.chests = [];
    this.beaconFlames = null;
    this.beaconLight = null;
    this.beaconStage = 0;
  }

  addAABB(minX, maxX, minZ, maxZ, label = '') {
    this.aabbs.push({ minX, maxX, minZ, maxZ, label });
  }

  addCircle(x, z, r, label = '') {
    this.circles.push({ x, z, r, label });
  }

  resolveCollision(x, z, radius = 0.52) {
    let rx = Math.max(WORLD.minX + radius, Math.min(WORLD.maxX - radius, x));
    let rz = Math.max(WORLD.minZ + radius, Math.min(WORLD.maxZ - radius, z));

    for (let pass = 0; pass < 2; pass++) {
      for (const b of this.aabbs) {
        const cx = Math.max(b.minX, Math.min(rx, b.maxX));
        const cz = Math.max(b.minZ, Math.min(rz, b.maxZ));
        const dx = rx - cx;
        const dz = rz - cz;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          if (distSq > 1e-6) {
            const d = Math.sqrt(distSq);
            const push = radius - d;
            rx += (dx / d) * push;
            rz += (dz / d) * push;
          } else {
            // Inside box: push out nearest edge
            const dl = Math.abs(rx - b.minX);
            const dr = Math.abs(b.maxX - rx);
            const dt = Math.abs(rz - b.minZ);
            const db = Math.abs(b.maxZ - rz);
            const m = Math.min(dl, dr, dt, db);
            if (m === dl) rx = b.minX - radius;
            else if (m === dr) rx = b.maxX + radius;
            else if (m === dt) rz = b.minZ - radius;
            else rz = b.maxZ + radius;
          }
        }
      }
      for (const c of this.circles) {
        const dx = rx - c.x;
        const dz = rz - c.z;
        const minD = c.r + radius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minD * minD) {
          if (distSq > 1e-6) {
            const d = Math.sqrt(distSq);
            const push = minD - d;
            rx += (dx / d) * push;
            rz += (dz / d) * push;
          } else {
            rx += minD;
          }
        }
      }
    }
    return { x: rx, z: rz };
  }

  async build(onProgress) {
    // Sky, Fog & Golden-Hour Lighting
    this.scene.fog = new THREE.FogExp2(0x3a2d24, 0.0082);
    this.scene.add(createSkyDome());

    const hemi = new THREE.HemisphereLight(0xffdfc0, 0x3b4834, 0.92);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe1b0, 1.45);
    sun.position.set(42, 62, 34);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 170;
    sun.shadow.camera.left = -46;
    sun.shadow.camera.right = 46;
    sun.shadow.camera.top = 46;
    sun.shadow.camera.bottom = -46;
    sun.shadow.bias = -0.0008;
    this.scene.add(sun);
    this.sun = sun;

    // Terrain Mesh (168m x 220m, centered at x=0, z=-10)
    const tGeo = new THREE.PlaneGeometry(168, 220, 60, 80);
    tGeo.rotateX(-Math.PI / 2);
    const pos = tGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i) - 10;
      pos.setZ(i, vz);
      pos.setY(i, getHeight(vx, vz));
    }
    tGeo.computeVertexNormals();
    const terrain = new THREE.Mesh(
      tGeo,
      new THREE.MeshStandardMaterial({
        map: createTerrainTexture(),
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // Handcrafted Merged Landmarks (Ultra-low draw calls!)
    this.buildGreatBeacon(0, 56);
    this.buildBlacksmithForge(-15.5, 56);
    this.buildApothecaryCottage(16.5, 58);
    this.buildVaultStall(14.8, 45);
    this.buildSparringRing(-18, 41);
    this.buildNorthArchway(0, 34);
    this.buildQuarryCliffs();
    this.buildCinderKeepRuins();
    this.buildRelicPedestals();
    this.buildInstancedFoliage();
    this.buildBreakableCrates();

    if (onProgress) onProgress(40, 'Placing forest, quarry & outpost props…');
    await this.placeGlbProps();
    if (onProgress) onProgress(70, 'Lighting lanterns & chests…');
  }

  buildGreatBeacon(x, z) {
    const y = getHeight(x, z);
    const parts = [];
    // Stepped octagonal stone pedestal
    addPart(parts, new THREE.CylinderGeometry(2.5, 2.9, 0.45, 8), 0x766e64, 0, 0.22, 0);
    addPart(parts, new THREE.CylinderGeometry(1.85, 2.25, 0.55, 8), 0x857c70, 0, 0.72, 0);
    addPart(parts, new THREE.CylinderGeometry(1.2, 1.5, 1.25, 8), 0x6f685f, 0, 1.6, 0);
    // Wrought-iron brazier bowl & rim
    addPart(parts, new THREE.CylinderGeometry(1.75, 1.05, 0.75, 8), 0x2b2928, 0, 2.55, 0);
    addPart(parts, new THREE.TorusGeometry(1.72, 0.11, 6, 12), 0x453b31, 0, 2.92, 0, Math.PI / 2, 0, 0);
    // 4 Corner stone bollards
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      addPart(parts, new THREE.BoxGeometry(0.42, 1.2, 0.42), 0x7c7469, Math.cos(a) * 2.1, 0.8, Math.sin(a) * 2.1);
    }
    const mesh = makeMergedMesh(parts, 0.84, 0.15);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.addCircle(x, z, 2.65, 'Great Beacon');

    // Animated Beacon Fire Group (grows with Relic stage 0..3)
    const fireGroup = new THREE.Group();
    fireGroup.position.set(x, y + 2.85, z);
    const coalMat = new THREE.MeshBasicMaterial({ color: 0xff5a1a });
    const coal = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.1, 0.22, 8), coalMat);
    fireGroup.add(coal);

    const flameMatOuter = new THREE.MeshBasicMaterial({ color: 0xff6b1a, transparent: true, opacity: 0.88 });
    const flameMatInner = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.94 });
    const tongues = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.46;
      const h = i === 0 ? 1.85 : 1.25;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(i === 0 ? 0.65 : 0.42, h, 6), i === 0 ? flameMatInner : flameMatOuter);
      cone.position.set(Math.cos(a) * r, h * 0.48, Math.sin(a) * r);
      fireGroup.add(cone);
      tongues.push({ mesh: cone, baseY: h * 0.48, phase: i * 1.3 });
    }
    this.scene.add(fireGroup);
    this.beaconFlames = { group: fireGroup, tongues };

    const light = new THREE.PointLight(0xff9438, 2.2, 24);
    light.position.set(x, y + 4.4, z);
    this.scene.add(light);
    this.beaconLight = light;
    this.flickerLights.push({ light, baseIntensity: 2.2, amp: 0.45, phase: 0 });
    this.setBeaconStage(0);
  }

  setBeaconStage(stage) {
    this.beaconStage = stage;
    const scale = [0.42, 0.82, 1.22, 1.65][Math.min(3, stage)];
    if (this.beaconFlames) {
      this.beaconFlames.group.scale.set(scale, scale * 1.15, scale);
    }
    if (this.beaconLight) {
      const base = [1.4, 2.8, 4.2, 5.8][Math.min(3, stage)];
      this.beaconLight.distance = 18 + stage * 8;
      const fl = this.flickerLights.find(f => f.light === this.beaconLight);
      if (fl) fl.baseIntensity = base;
    }
  }

  buildBlacksmithForge(x, z) {
    const y = getHeight(x, z);
    const parts = [];
    // Stone floor plinth
    addPart(parts, new THREE.BoxGeometry(5.8, 0.3, 6.2), 0x6f685f, 0, 0.15, 0);
    // Mortared stone hearth & chimney
    addPart(parts, new THREE.BoxGeometry(2.1, 1.6, 2.4), 0x7b7268, -1.6, 0.95, 0);
    addPart(parts, new THREE.BoxGeometry(1.4, 3.6, 1.5), 0x6e665c, -1.8, 3.4, 0);
    addPart(parts, new THREE.BoxGeometry(1.7, 0.35, 1.8), 0x5d564e, -1.8, 5.25, 0);
    // Timber posts & pitched canopy roof
    for (const [px, pz] of [[-2.4, -2.5], [2.4, -2.5], [-2.4, 2.5], [2.4, 2.5]]) {
      addPart(parts, new THREE.BoxGeometry(0.28, 3.1, 0.28), 0x593a22, px, 1.7, pz);
    }
    addPart(parts, new THREE.BoxGeometry(6.2, 0.24, 3.8), 0x6b3a24, 0, 3.55, -1.5, 0.34, 0, 0);
    addPart(parts, new THREE.BoxGeometry(6.2, 0.24, 3.8), 0x613320, 0, 3.55, 1.5, -0.34, 0, 0);
    // Oak stump + Iron Anvil
    addPart(parts, new THREE.CylinderGeometry(0.45, 0.52, 0.72, 8), 0x5b3c22, 0.7, 0.62, 0.4);
    addPart(parts, new THREE.BoxGeometry(1.05, 0.36, 0.45), 0x2c2e33, 0.7, 1.12, 0.4);
    addPart(parts, new THREE.ConeGeometry(0.24, 0.55, 5), 0x35383e, 1.38, 1.16, 0.4, 0, 0, -Math.PI / 2);
    // Quenching barrel
    addPart(parts, new THREE.CylinderGeometry(0.42, 0.38, 0.85, 8), 0x634025, 1.3, 0.68, -1.5);

    const mesh = makeMergedMesh(parts, 0.86, 0.14);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    // Glowing forge coals
    const coals = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.32, 1.3),
      new THREE.MeshBasicMaterial({ color: 0xff6d1c })
    );
    coals.position.set(x - 0.85, y + 1.48, z);
    this.scene.add(coals);

    const fl = new THREE.PointLight(0xff7722, 2.6, 15);
    fl.position.set(x - 0.2, y + 2.2, z);
    this.scene.add(fl);
    this.flickerLights.push({ light: fl, baseIntensity: 2.6, amp: 0.5, phase: 2.1 });

    this.addAABB(x - 3.0, x + 2.8, z - 3.2, z + 3.2, 'Ed Forge');
  }

  buildApothecaryCottage(x, z) {
    const y = getHeight(x, z);
    const parts = [];
    // Stone foundation
    addPart(parts, new THREE.BoxGeometry(7.2, 0.65, 6.4), 0x766e64, 0, 0.32, 0);
    // Warm plaster walls
    addPart(parts, new THREE.BoxGeometry(6.6, 3.0, 5.8), 0xd8c3a3, 0, 2.1, 0);
    // Dark timber framing beams
    for (const px of [-3.32, 0, 3.32]) {
      addPart(parts, new THREE.BoxGeometry(0.24, 3.1, 6.0), 0x4f331d, px, 2.1, 0);
    }
    addPart(parts, new THREE.BoxGeometry(6.8, 0.24, 6.0), 0x4f331d, 0, 3.55, 0);
    // Pitched shingled roof
    addPart(parts, new THREE.ConeGeometry(5.5, 2.9, 4), 0x6f3926, 0, 5.0, 0, 0, Math.PI / 4, 0);
    // Stone chimney
    addPart(parts, new THREE.BoxGeometry(1.1, 4.6, 1.1), 0x6e665c, 2.1, 4.0, -1.6);
    // Door facing west toward plaza
    addPart(parts, new THREE.BoxGeometry(0.2, 2.0, 1.15), 0x52311a, -3.32, 1.62, 0);
    // Flower boxes
    addPart(parts, new THREE.BoxGeometry(0.45, 0.35, 1.25), 0x5c3a21, -3.45, 1.55, -1.8);
    addPart(parts, new THREE.BoxGeometry(0.45, 0.35, 1.25), 0x5c3a21, -3.45, 1.55, 1.8);
    addPart(parts, new THREE.BoxGeometry(0.38, 0.28, 1.15), 0x4e8a3c, -3.45, 1.82, -1.8);
    addPart(parts, new THREE.BoxGeometry(0.38, 0.28, 1.15), 0xe86b7a, -3.45, 1.82, 1.8);

    const mesh = makeMergedMesh(parts, 0.88, 0.04);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    // Glowing leaded-glass windows (proud of wall with warm lantern glow)
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffe296 });
    const wGeo = new THREE.BoxGeometry(0.16, 0.92, 1.02);
    for (const wz of [-1.8, 1.8]) {
      const w = new THREE.Mesh(wGeo, winMat);
      w.position.set(x - 3.38, y + 2.35, z + wz);
      this.scene.add(w);
    }
    const porchGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), winMat);
    porchGlow.position.set(x - 3.65, y + 2.85, z);
    this.scene.add(porchGlow);

    const cl = new THREE.PointLight(0xffcb78, 1.8, 14);
    cl.position.set(x - 4.2, y + 2.8, z);
    this.scene.add(cl);

    this.addAABB(x - 3.7, x + 3.7, z - 3.4, z + 3.4, 'Leslie Cottage');
  }

  buildVaultStall(x, z) {
    const y = getHeight(x, z);
    const parts = [];
    addPart(parts, new THREE.BoxGeometry(4.4, 0.25, 3.8), 0x746d64, 0, 0.12, 0);
    // Counter
    addPart(parts, new THREE.BoxGeometry(0.85, 1.05, 3.2), 0x694326, -1.4, 0.72, 0);
    // Posts & Canopy
    for (const [px, pz] of [[-1.9, -1.6], [1.9, -1.6], [-1.9, 1.6], [1.9, 1.6]]) {
      addPart(parts, new THREE.BoxGeometry(0.22, 2.7, 0.22), 0x4f321c, px, 1.5, pz);
    }
    addPart(parts, new THREE.BoxGeometry(4.8, 0.22, 4.2), 0x8c3a2b, 0, 2.95, 0, 0, 0, -0.14);
    // Stacked vault strongboxes behind counter
    addPart(parts, new THREE.BoxGeometry(1.1, 0.85, 1.1), 0x52341d, 0.9, 0.65, -0.7);
    addPart(parts, new THREE.BoxGeometry(1.1, 0.85, 1.1), 0x4a2e1a, 0.9, 0.65, 0.7);

    const mesh = makeMergedMesh(parts, 0.85, 0.08);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    this.addAABB(x - 2.3, x + 2.3, z - 2.0, z + 2.0, 'Charli Vault');
  }

  buildSparringRing(x, z) {
    const y = getHeight(x, z);
    const parts = [];
    const R = 7.8;
    const count = 14;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      // Leave open east gate (around angle 0)
      if (Math.abs(Math.sin(a)) < 0.34 && Math.cos(a) > 0) continue;
      const px = Math.cos(a) * R;
      const pz = Math.sin(a) * R;
      addPart(parts, new THREE.CylinderGeometry(0.18, 0.22, 1.65, 6), 0x593a22, px, 0.82, pz);
      // Rail to next post if not across gate
      const aNext = ((i + 1) / count) * Math.PI * 2;
      if (!(Math.abs(Math.sin(aNext)) < 0.34 && Math.cos(aNext) > 0)) {
        const mx = (px + Math.cos(aNext) * R) * 0.5;
        const mz = (pz + Math.sin(aNext) * R) * 0.5;
        const len = Math.hypot(Math.cos(aNext) * R - px, Math.sin(aNext) * R - pz);
        const ang = Math.atan2(Math.sin(aNext) * R - pz, Math.cos(aNext) * R - px);
        addPart(parts, new THREE.BoxGeometry(len, 0.14, 0.14), 0x6f4b2c, mx, 1.2, mz, 0, -ang, 0);
        addPart(parts, new THREE.BoxGeometry(len, 0.14, 0.14), 0x6f4b2c, mx, 0.65, mz, 0, -ang, 0);
      }
      this.addCircle(x + px, z + pz, 0.72, 'Arena Fence');
    }
    const mesh = makeMergedMesh(parts, 0.9, 0.04);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
  }

  buildNorthArchway(x, z) {
    const y = getHeight(x, z);
    const parts = [];
    // Left & Right Stone Gate Towers
    for (const side of [-1, 1]) {
      const px = side * 4.2;
      addPart(parts, new THREE.BoxGeometry(2.6, 4.8, 2.6), 0x766e64, px, 2.4, 0);
      addPart(parts, new THREE.BoxGeometry(3.0, 0.45, 3.0), 0x635b52, px, 4.95, 0);
      addPart(parts, new THREE.BoxGeometry(0.65, 0.6, 0.65), 0x766e64, px - 0.9, 5.45, -0.9);
      addPart(parts, new THREE.BoxGeometry(0.65, 0.6, 0.65), 0x766e64, px + 0.9, 5.45, 0.9);
      this.addAABB(x + px - 1.45, x + px + 1.45, z - 1.45, z + 1.45, 'Outpost Arch');
    }
    // Overhead Timber & Stone Lintel
    addPart(parts, new THREE.BoxGeometry(7.2, 0.9, 1.8), 0x5c3c22, 0, 4.55, 0);
    addPart(parts, new THREE.BoxGeometry(7.6, 0.35, 2.2), 0x7d7469, 0, 5.15, 0);

    const mesh = makeMergedMesh(parts, 0.86, 0.06);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    // Two glowing hanging lanterns
    const lMat = new THREE.MeshBasicMaterial({ color: 0xffd274 });
    for (const side of [-1, 1]) {
      const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), lMat);
      lantern.position.set(x + side * 2.75, y + 3.8, z + 1.0);
      this.scene.add(lantern);
    }
    const archLight = new THREE.PointLight(0xffb85c, 1.9, 16);
    archLight.position.set(x, y + 4.0, z + 1.2);
    this.scene.add(archLight);
  }

  buildQuarryCliffs() {
    const parts = [];
    const cliffs = [
      [-62, -16, 10, 6.5, 16],
      [-58, -36, 14, 7.2, 10],
      [-40, -46, 18, 6.8, 9],
      [-22, -38, 9, 5.2, 11],
      [-60, 4, 11, 5.0, 12],
    ];
    for (const [cx, cz, w, h, d] of cliffs) {
      const cy = getHeight(cx, cz);
      const rBase = Math.max(w, d) * 0.48;
      addPart(parts, new THREE.CylinderGeometry(rBase * 0.78, rBase * 1.04, h * 0.65, 7), 0x746352, cx, cy + h * 0.32, cz, 0, cx * 0.3, 0);
      addPart(parts, new THREE.CylinderGeometry(rBase * 0.52, rBase * 0.76, h * 0.55, 6), 0x8b7762, cx + 0.6, cy + h * 0.85, cz - 0.5, 0, cz * 0.2, 0);
      addPart(parts, new THREE.DodecahedronGeometry(rBase * 0.45, 0), 0x99846d, cx - rBase * 0.35, cy + h * 0.55, cz + rBase * 0.25, 0.2, 0.6, 0.1);
      this.addAABB(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, 'Quarry Cliff');
    }
    // Timber scaffolding beam
    addPart(parts, new THREE.BoxGeometry(6.5, 0.3, 2.2), 0x624126, -30, getHeight(-30, -24) + 2.4, -24, 0, 0.25, 0);
    addPart(parts, new THREE.BoxGeometry(0.3, 2.8, 0.3), 0x4f321b, -32.6, getHeight(-32.6, -24) + 1.3, -24);
    addPart(parts, new THREE.BoxGeometry(0.3, 2.8, 0.3), 0x4f321b, -27.4, getHeight(-27.4, -24) + 1.3, -24);

    const mesh = makeMergedMesh(parts, 0.92, 0.04);
    this.scene.add(mesh);

    const qLight = new THREE.PointLight(0xff8432, 2.3, 22);
    qLight.position.set(-40, getHeight(-40, -22) + 2.8, -22);
    this.scene.add(qLight);
    this.flickerLights.push({ light: qLight, baseIntensity: 2.3, amp: 0.45, phase: 4.1 });
  }

  buildCinderKeepRuins() {
    const parts = [];
    const centerZ = -84;
    const baseY = getHeight(0, centerZ);

    // Broken Entrance Archway at (0, -61)
    const archY = getHeight(0, -61);
    addPart(parts, new THREE.BoxGeometry(2.8, 6.2, 2.8), 0x5c5754, -5.2, archY + 3.0, -61);
    addPart(parts, new THREE.BoxGeometry(2.8, 5.4, 2.8), 0x5c5754, 5.2, archY + 2.6, -61);
    addPart(parts, new THREE.BoxGeometry(6.8, 1.1, 2.2), 0x69635f, -1.6, archY + 6.0, -61, 0, 0, -0.08);
    this.addAABB(-6.7, -3.7, -62.5, -59.5, 'Keep Arch Left');
    this.addAABB(3.7, 6.7, -62.5, -59.5, 'Keep Arch Right');

    // Ring of 8 Ancient Moss-Draped Pillars around Boss Courtyard (R = 17m)
    const R = 17.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.38;
      const px = Math.cos(a) * R;
      const pz = centerZ + Math.sin(a) * R;
      if (pz > -68 && Math.abs(px) < 6) continue; // Keep entrance clear
      const h = 4.2 + (i % 3) * 1.4;
      addPart(parts, new THREE.CylinderGeometry(0.95, 1.15, h, 8), 0x5d5956, px, baseY + h * 0.5, pz);
      addPart(parts, new THREE.BoxGeometry(2.4, 0.5, 2.4), 0x4b4744, px, baseY + 0.25, pz);
      this.addCircle(px, pz, 1.35, 'Keep Pillar');
    }

    // 6 Boss Courtyard Braziers
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7724 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bx = Math.cos(a) * 13.5;
      const bz = centerZ + Math.sin(a) * 13.5;
      if (bz > -71 && Math.abs(bx) < 5) continue;
      addPart(parts, new THREE.CylinderGeometry(0.7, 0.55, 1.4, 6), 0x353231, bx, baseY + 0.7, bz);
      const fg = new THREE.Group();
      const fOut = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.15, 6), flameMat);
      const fIn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.8, 5), new THREE.MeshBasicMaterial({ color: 0xffe484 }));
      fIn.position.y = -0.12;
      fg.add(fOut, fIn);
      fg.position.set(bx, baseY + 1.9, bz);
      this.scene.add(fg);
      this.flames.push({ mesh: fg, baseY: baseY + 1.9, phase: i * 1.1 });
      this.addCircle(bx, bz, 0.8, 'Keep Brazier');
    }

    const mesh = makeMergedMesh(parts, 0.88, 0.08);
    this.scene.add(mesh);

    const kLight = new THREE.PointLight(0xff6b24, 3.0, 32);
    kLight.position.set(0, baseY + 5.5, centerZ);
    this.scene.add(kLight);
    this.flickerLights.push({ light: kLight, baseIntensity: 3.0, amp: 0.55, phase: 1.4 });
  }

  buildRelicPedestals() {
    for (const r of RELICS) {
      const y = getHeight(r.x, r.z);
      const pedParts = [];
      addPart(pedParts, new THREE.CylinderGeometry(1.15, 1.45, 0.45, 6), 0x6c655d, 0, 0.22, 0);
      addPart(pedParts, new THREE.CylinderGeometry(0.72, 0.92, 1.05, 6), 0x7c7469, 0, 0.92, 0);
      const ped = makeMergedMesh(pedParts, 0.84, 0.12);
      ped.position.set(r.x, y, r.z);
      this.scene.add(ped);
      this.addCircle(r.x, r.z, 1.2, r.name + ' Pedestal');

      // Glowing floating Ember Relic crystal
      const orbGroup = new THREE.Group();
      orbGroup.position.set(r.x, y + 2.1, r.z);
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.46, 0),
        new THREE.MeshStandardMaterial({
          color: r.color,
          emissive: r.color,
          emissiveIntensity: 0.9,
          roughness: 0.2,
          metalness: 0.3,
        })
      );
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.05, 6, 16),
        new THREE.MeshBasicMaterial({ color: 0xffe08a })
      );
      orbGroup.add(crystal, halo);
      this.scene.add(orbGroup);
      this.relicMeshes.set(r.id, { group: orbGroup, baseY: y + 2.1, crystal, halo });
    }
  }

  setRelicVisible(id, visible) {
    const entry = this.relicMeshes.get(id);
    if (entry) entry.group.visible = visible;
  }

  buildInstancedFoliage() {
    // 1. Instanced Swaying Grass Tufts (1 draw call, 380 tufts)
    const grassCount = 280;
    const grassGeo = new THREE.ConeGeometry(0.24, 0.62, 4);
    grassGeo.translate(0, 0.31, 0);
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x567834, roughness: 0.9 });
    const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
    const dummy = new THREE.Object3D();
    let placed = 0;
    for (let i = 0; i < 900 && placed < grassCount; i++) {
      const rx = ((Math.sin(i * 91.7) * 43758.5 % 1 + 1) % 1) * 136 - 68;
      const rz = ((Math.sin(i * 37.3) * 19341.2 % 1 + 1) % 1) * 184 - 102;
      // Keep plaza, arena, and keep floor clean
      if (Math.hypot(rx, rz - 56) < 16) continue;
      if (Math.hypot(rx + 18, rz - 41) < 9.5) continue;
      if (Math.hypot(rx, rz + 84) < 17) continue;
      if (Math.hypot(rx + 42, rz + 20) < 18) continue;
      const y = getHeight(rx, rz);
      dummy.position.set(rx, y - 0.05, rz);
      dummy.rotation.set(0, (i * 1.7) % 6.28, 0);
      const sc = 0.75 + (i % 5) * 0.16;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      grassInst.setMatrixAt(placed++, dummy.matrix);
    }
    grassInst.count = placed;
    grassInst.receiveShadow = true;
    this.scene.add(grassInst);

    // 2. Instanced Wildflowers (1 draw call, 140 blossoms)
    const flCount = 140;
    const flGeo = new THREE.DodecahedronGeometry(0.14, 0);
    const flMat = new THREE.MeshStandardMaterial({ color: 0xf4cf64, emissive: 0x3b2a08, roughness: 0.7 });
    const flInst = new THREE.InstancedMesh(flGeo, flMat, flCount);
    let fPlaced = 0;
    for (let i = 0; i < 400 && fPlaced < flCount; i++) {
      const rx = ((Math.sin(i * 53.1 + 4) * 29111.7 % 1 + 1) % 1) * 124 - 62;
      const rz = ((Math.sin(i * 19.9 + 2) * 14123.5 % 1 + 1) % 1) * 140 - 52;
      if (Math.hypot(rx, rz - 56) < 14) continue;
      if (Math.hypot(rx + 42, rz + 20) < 16) continue;
      dummy.position.set(rx, getHeight(rx, rz) + 0.18, rz);
      dummy.rotation.set(0, i, 0);
      dummy.scale.setScalar(0.8 + (i % 3) * 0.25);
      dummy.updateMatrix();
      flInst.setMatrixAt(fPlaced++, dummy.matrix);
    }
    flInst.count = fPlaced;
    this.scene.add(flInst);

    // 3. Instanced Perimeter Pine Canopy Framing the Valley (2 draw calls: trunks + foliage)
    const treeCoords = [];
    for (let a = 0; a < 42; a++) {
      const ang = (a / 42) * Math.PI * 2;
      const tx = Math.cos(ang) * 70 + Math.sin(a * 3) * 4;
      const tz = -10 + Math.sin(ang) * 96 + Math.cos(a * 2) * 4;
      treeCoords.push([tx, tz, 1.0 + (a % 4) * 0.22]);
    }
    // Extra Whispering Pines interior trees
    const interiorPines = [
      [27, 48, 1.1], [38, 46, 1.25], [52, 42, 1.15], [62, 30, 1.3],
      [64, 14, 1.2], [58, 2, 1.15], [40, 8, 1.1], [28, 18, 1.0],
      [22, 68, 1.15], [-26, 68, 1.1], [-30, 30, 1.2], [22, -26, 1.1],
      [-26, -64, 1.2], [26, -64, 1.2], [-22, -96, 1.15], [22, -96, 1.15],
    ];
    for (const t of interiorPines) treeCoords.push(t);

    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.44, 3.2, 6);
    trunkGeo.translate(0, 1.6, 0);
    const trunkInst = new THREE.InstancedMesh(
      trunkGeo,
      new THREE.MeshStandardMaterial({ color: 0x4c321e, roughness: 0.92 }),
      treeCoords.length
    );

    const coneParts = [];
    addPart(coneParts, new THREE.ConeGeometry(2.3, 4.2, 7), 0x2a4727, 0, 4.2, 0);
    addPart(coneParts, new THREE.ConeGeometry(1.8, 3.6, 7), 0x32542e, 0, 6.4, 0);
    addPart(coneParts, new THREE.ConeGeometry(1.2, 2.8, 7), 0x3c6335, 0, 8.2, 0);
    const crownGeo = mergeGeometries(coneParts, false);
    coneParts.forEach(p => p.dispose());
    const crownInst = new THREE.InstancedMesh(
      crownGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }),
      treeCoords.length
    );

    treeCoords.forEach(([tx, tz, sc], idx) => {
      const ty = getHeight(tx, tz);
      dummy.position.set(tx, ty - 0.1, tz);
      dummy.rotation.set(0, idx * 1.1, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);
      crownInst.setMatrixAt(idx, dummy.matrix);
      if (Math.abs(tx) < 66 && tz > -104 && tz < 80) {
        this.addCircle(tx, tz, 0.75 * sc, 'Pine Tree');
      }
    });
    trunkInst.castShadow = true;
    crownInst.castShadow = true;
    this.scene.add(trunkInst, crownInst);
  }

  buildBreakableCrates() {
    const spots = [
      // Whispering Pines
      [33, 38], [34.2, 38.6], [46, 30], [51, 18],
      // Sunken Quarry
      [-24, 0], [-32, -8], [-39, -15], [-44, -22], [-47, -25],
      // Cinder Keep approach
      [-7, -56], [7, -56], [-11, -76], [11, -76],
    ];
    const crateGeo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x875c34, roughness: 0.88 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x45311f, roughness: 0.9 });

    spots.forEach(([x, z], idx) => {
      const y = getHeight(x, z);
      const g = new THREE.Group();
      const box = new THREE.Mesh(crateGeo, crateMat);
      box.position.y = 0.46;
      box.castShadow = true;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.16, 0.96), bandMat);
      band.position.y = 0.46;
      g.add(box, band);
      g.position.set(x, y, z);
      g.rotation.y = (idx * 0.7) % 3.14;
      this.scene.add(g);
      this.crates.push({ id: 'crate_' + idx, mesh: g, x, z, alive: true });
    });
  }

  async loadModel(url) {
    return new Promise((resolve) => {
      this.loader.load(url, (gltf) => resolve(gltf.scene), undefined, () => resolve(null));
    });
  }

  async placeGlbProps() {
    const [tentProto, fireProto, boulderProto, chestProto, lanternProto, signProto] = await Promise.all([
      this.loadModel('../models/prop_tent.glb'),
      this.loadModel('../models/campfire_stones.glb'),
      this.loadModel('../models/mossy_boulder.glb'),
      this.loadModel('../models/storage_chest.glb'),
      this.loadModel('../models/lantern_post.glb'),
      this.loadModel('../models/wooden_signpost.glb'),
    ]);

    const place = (proto, x, z, targetH, rotY = 0, collRadius = 0, cullDist = 48) => {
      if (!proto) return null;
      const clone = proto.clone(true);
      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      const size = new THREE.Vector3();
      box.getSize(size);
      const scale = size.y > 0.01 ? targetH / size.y : 1;
      clone.scale.setScalar(scale);
      clone.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(clone);
      clone.position.set(x, getHeight(x, z) - box2.min.y, z);
      clone.rotation.y = rotY;
      clone.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = false;
          o.receiveShadow = true;
        }
      });
      this.scene.add(clone);
      if (collRadius > 0) this.addCircle(x, z, collRadius, 'Prop');
      if (cullDist > 0) this.cullables.push({ obj: clone, x, z, maxDist: cullDist });
      return clone;
    };

    // Outpost Lantern Posts & Signpost
    place(lanternProto, -6.5, 48, 3.2, 0.4, 0.35, 46);
    place(lanternProto, 6.5, 48, 3.2, -0.4, 0.35, 46);
    place(lanternProto, 19, 46, 3.1, 1.2, 0.35, 46);
    place(signProto, 4.5, 29, 2.3, -0.4, 0.35, 46);

    // Whispering Pines Hunter Camp & Boulders
    place(fireProto, 45, 27, 0.7, 0, 0.8, 46);
    {
      const fg = new THREE.Group();
      fg.add(
        new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 6), new THREE.MeshBasicMaterial({ color: 0xff6d1c })),
        new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 5), new THREE.MeshBasicMaterial({ color: 0xffe588 }))
      );
      const fy = getHeight(45, 27) + 0.65;
      fg.position.set(45, fy, 27);
      this.scene.add(fg);
      this.flames.push({ mesh: fg, baseY: fy, phase: 0.7 });
    }
    place(tentProto, 48, 31, 2.6, -2.1, 1.7, 46);
    place(boulderProto, 39, 32, 1.9, 0.5, 1.35, 46);
    place(boulderProto, 52, 24, 2.1, 1.8, 1.5, 46);
    place(lanternProto, 34, 39, 3.0, 0.8, 0.35, 46);

    // Sunken Stone Quarry Raider Camp (Tents + Campfires + Boulders)
    place(tentProto, -34, -18, 2.8, 0.6, 1.8, 46);
    place(tentProto, -46, -15, 2.8, -0.8, 1.8, 46);
    place(fireProto, -40, -21, 0.75, 0, 0.85, 46);
    {
      const fg = new THREE.Group();
      fg.add(
        new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.2, 6), new THREE.MeshBasicMaterial({ color: 0xff6d1c })),
        new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.82, 5), new THREE.MeshBasicMaterial({ color: 0xffe588 }))
      );
      const fy = getHeight(-40, -21) + 0.7;
      fg.position.set(-40, fy, -21);
      this.scene.add(fg);
      this.flames.push({ mesh: fg, baseY: fy, phase: 2.3 });
    }
    place(boulderProto, -28, -10, 2.3, 1.1, 1.6, 46);
    place(boulderProto, -51, -24, 2.4, 2.2, 1.7, 46);

    // 3 Treasure Chests (1 per wild region)
    const chestSpecs = [
      { id: 'chest_pines',  x: 47,  z: 24,  rotY: -0.9, gold: 35, shards: 1, label: 'Hunter Chest' },
      { id: 'chest_quarry', x: -37, z: -24, rotY: 0.7,  gold: 50, shards: 1, label: 'Raider Chest' },
      { id: 'chest_keep',   x: 10,  z: -80, rotY: -1.5, gold: 70, shards: 2, label: 'Keep Reliquary' },
    ];
    for (const cs of chestSpecs) {
      const m = place(chestProto, cs.x, cs.z, 1.05, cs.rotY, 0.75, 48);
      this.chests.push({ ...cs, mesh: m, opened: false });
    }
  }

  update(dt, time, playerPos) {
    // Animate Beacon flames
    if (this.beaconFlames) {
      for (const t of this.beaconFlames.tongues) {
        const s = 0.88 + Math.sin(time * 9.5 + t.phase) * 0.16;
        t.mesh.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
        t.mesh.position.y = t.baseY * s;
      }
    }
    // Animate Keep flames
    for (const f of this.flames) {
      const s = 0.86 + Math.sin(time * 8.2 + f.phase) * 0.18;
      f.mesh.scale.set(1, s, 1);
      f.mesh.position.y = f.baseY + (s - 1) * 0.35;
    }
    // Flicker point lights
    for (const fl of this.flickerLights) {
      fl.light.intensity = fl.baseIntensity + Math.sin(time * 7.5 + fl.phase) * fl.amp;
    }
    // Float & spin Ember Relics
    for (const [, entry] of this.relicMeshes) {
      if (!entry.group.visible) continue;
      entry.group.position.y = entry.baseY + Math.sin(time * 2.6) * 0.22;
      entry.crystal.rotation.y = time * 1.4;
      entry.halo.rotation.x = time * 1.1;
      entry.halo.rotation.y = time * 0.8;
    }
    // Keep sun shadow frustum centered near player
    if (this.sun && playerPos) {
      this.sun.position.set(playerPos.x + 36, 56, playerPos.z + 28);
      this.sun.target.position.set(playerPos.x, 0, playerPos.z);
      this.sun.target.updateMatrixWorld();
    }
    // Distance culling for non-landmark props to stay well under 75 draw calls
    if (playerPos) {
      for (const c of this.cullables) {
        const d = Math.hypot(playerPos.x - c.x, playerPos.z - c.z);
        c.obj.visible = d < c.maxDist;
      }
    }
  }
}
