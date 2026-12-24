import * as THREE from "three";
import { createGroundDetailTexture } from "./assets.js";

// Deterministic smooth pseudo-noise
function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function smoothNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
function fbm(x, z) {
  return smoothNoise(x * 0.035, z * 0.035) * 0.65 + smoothNoise(x * 0.09, z * 0.09) * 0.35;
}
function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export const ZONE_BOUNDS = {
  militia: { minX: -84, maxX: 84, minZ: -74, maxZ: 74, width: 180, depth: 160 },
  pourFarm: { minX: -112, maxX: 118, minZ: -110, maxZ: 110, width: 260, depth: 240 }
};

export function getHeight(zone, x, z) {
  if (zone === "militia") {
    // Spacious highland plateau with gently rolling hills and raised east/west/north ridges
    let h = (fbm(x + 20, z + 15) - 0.5) * 3.6;

    // Flatten training yard around (0, -30)
    const dYard = Math.hypot(x - 0, z + 30);
    h *= smoothstep(14, 34, dYard);

    // Flatten south road corridor x near 0, z from -10 to 72
    const dRoad = Math.abs(x - Math.sin(z * 0.045) * 8);
    if (z > -15) h *= 0.25 + 0.75 * smoothstep(5, 16, dRoad);

    // Raised north watchtower overlook (0, -60)
    const dNorth = Math.hypot(x + 4, z + 60);
    h += (1 - smoothstep(8, 26, dNorth)) * 3.2;

    // East ridge rim (except Secret #1 Watchman's Alcove hollow at x=68, z=-26)
    const eastRim = smoothstep(52, 85, x) * 6.5;
    const dAlcove = Math.hypot(x - 68, z + 26);
    const alcoveCut = 1 - smoothstep(7, 17, dAlcove);
    h += eastRim * (1 - alcoveCut * 0.88);

    // West & North cliff rim
    h += smoothstep(-58, -88, x) * 7.5;
    h += smoothstep(-62, -80, z) * 5.0;

    return h;
  }

  // POUR FARM: spacious coastal valley (~260m x 240m)
  // Ocean shoreline along the west (x < -102 is ocean water at y = -1.6)
  let h = (fbm(x * 0.85 + 50, z * 0.85 - 30) - 0.5) * 5.2;

  // Gentle slope down toward the west ocean shore
  const shoreSlope = smoothstep(-116, -68, x);
  h = h * shoreSlope + (shoreSlope - 0.55) * 4.8;

  // Flatten main farmstead valley around (-10..40, -25..35)
  const dFarm = Math.hypot((x - 10) * 0.8, (z - 5) * 0.85);
  const farmFlat = 1 - smoothstep(22, 56, dFarm);
  h = h * (1 - farmFlat) + 1.8 * farmFlat;

  // Windmill knoll at (-54, -24)
  const dMill = Math.hypot(x + 54, z + 24);
  h += (1 - smoothstep(10, 28, dMill)) * 3.4;

  // Secret #2: Smuggler's Sea-Cove down by the rocky beach at (-96, -74)
  const dCove = Math.hypot(x + 96, z + 74);
  const coveFlat = 1 - smoothstep(10, 24, dCove);
  h = h * (1 - coveFlat) + (-0.55) * coveFlat;

  // Carve winding cliffside trail from windmill (-54,-24) to cove (-96,-74)
  const trailT = Math.max(0, Math.min(1, ((-54 - x) * 42 + (-24 - z) * 50) / (42 * 42 + 50 * 50)));
  const tx = -54 - 42 * trailT;
  const tz = -24 - 50 * trailT;
  const dTrail = Math.hypot(x - tx, z - tz);
  if (dTrail < 10) {
    const tf = 1 - smoothstep(3.5, 10, dTrail);
    const targetH = 3.2 * (1 - trailT) + (-0.45) * trailT;
    h = h * (1 - tf * 0.7) + targetH * (tf * 0.7);
  }

  // East mountain foothills & orchard slope
  h += smoothstep(78, 126, x) * 7.8;
  // Flatten Secret #3: Old Orchard Root Cellar hollow at (88, 82)
  const dCellar = Math.hypot(x - 88, z - 82);
  const cellarFlat = 1 - smoothstep(9, 20, dCellar);
  h = h * (1 - cellarFlat) + 3.2 * cellarFlat;

  // North ridge behind entry road
  h += smoothstep(-86, -118, z) * 6.5 * smoothstep(-60, -10, x);

  return h;
}

export function isRoad(zone, x, z) {
  if (zone === "militia") {
    const roadX = Math.sin(z * 0.045) * 8;
    return (z > -20 && Math.abs(x - roadX) < 4.5) || Math.hypot(x, z + 30) < 15;
  }
  // Pour Farm roads: North gate (0, -96) -> Well yard (4, 8) -> South gate (0, 98) + spur to Farmhouse & Windmill
  const mainX = Math.sin(z * 0.03) * 10;
  if (Math.abs(x - mainX) < 4.8 && z > -100 && z < 102) return true;
  if (Math.hypot(x - 4, z - 8) < 14) return true; // well yard
  // Spur to windmill (-54, -24)
  if (x < 6 && x > -56 && Math.abs(z - (-24 + (x + 54) * 0.52)) < 3.6) return true;
  // Spur to orchard (82, 74)
  if (x > 8 && x < 86 && Math.abs(z - (10 + (x - 8) * 0.88)) < 3.4) return true;
  return false;
}

export function buildTerrainMesh(zone) {
  const b = ZONE_BOUNDS[zone];
  const segsX = zone === "pourFarm" ? 110 : 84;
  const segsZ = zone === "pourFarm" ? 104 : 76;
  const geom = new THREE.PlaneGeometry(b.width, b.depth, segsX, segsZ);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color(zone === "militia" ? 0x4f783b : 0x558341);
  const cGrassAlt = new THREE.Color(zone === "militia" ? 0x628647 : 0x6b9248);
  const cDirt = new THREE.Color(0x9a805d);
  const cSand = new THREE.Color(0xd2be8e);
  const cRock = new THREE.Color(0x6e716d);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getHeight(zone, x, z);
    pos.setY(i, y);

    const n = fbm(x * 1.4, z * 1.4);
    tmp.copy(cGrass).lerp(cGrassAlt, n);

    if (isRoad(zone, x, z)) {
      tmp.lerp(cDirt, 0.82);
    }
    if (zone === "pourFarm" && x < -78) {
      const sandF = smoothstep(-78, -98, x);
      tmp.lerp(cSand, sandF * 0.9);
    }
    if (y > 5.8) {
      tmp.lerp(cRock, smoothstep(5.8, 9.5, y) * 0.85);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();

  const detailTex = createGroundDetailTexture();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: detailTex,
    roughness: 0.92,
    metalness: 0.02
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.receiveShadow = true;
  mesh.name = "terrain_" + zone;
  return mesh;
}

export function resolveCollisions(zone, pos, radius, colliders) {
  const b = ZONE_BOUNDS[zone];
  pos.x = Math.max(b.minX + radius, Math.min(b.maxX - radius, pos.x));
  pos.z = Math.max(b.minZ + radius, Math.min(b.maxZ - radius, pos.z));

  // Keep player out of deep ocean in Pour Farm
  if (zone === "pourFarm" && pos.x < -104) {
    pos.x = -104;
  }

  for (let pass = 0; pass < 2; pass++) {
    for (const c of colliders) {
      if (c.type === "box") {
        const halfW = c.w * 0.5 + radius;
        const halfD = c.d * 0.5 + radius;
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
          const ox = halfW - Math.abs(dx);
          const oz = halfD - Math.abs(dz);
          if (ox < oz) pos.x += dx >= 0 ? ox : -ox;
          else pos.z += dz >= 0 ? oz : -oz;
        }
      } else {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const minD = (c.r || 1) + radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD) {
          const d = Math.sqrt(d2) || 0.001;
          const push = minD - d;
          pos.x += (dx / d) * push;
          pos.z += (dz / d) * push;
        }
      }
    }
  }
}
