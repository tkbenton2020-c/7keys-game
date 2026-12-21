import { createHawkSystem } from './hawk.js?v=20261221b';
import { buildVillageAndRavine } from './village.js?v=20261221b';
import { createMurphySystem } from './murphy.js?v=20261221b';
import { createCompanionSystem } from './companions.js?v=20261221b';
import * as THREE from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';
import { GLTFLoader } from '../vendor/addons/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/addons/meshopt_decoder.module.js';
import * as SkeletonUtils from '../vendor/addons/SkeletonUtils.js';
import { LANDMARKS, POUR_FARM_NPCS, HAWK_SECRETS } from './data.js?v=20261221b';
import { CollisionWorld } from './collision.js?v=20261221b';
import { setupHumanoidAnimation } from './anim.js?v=20261221b';
import { buildWalkableFarmhouse, buildWalkableBarn, createBuildingMaterials } from './buildings.js?v=20261221b';
import { createBreakablesSystem } from './breakables.js?v=20261221b';
import { buildOverlandZones } from './overland.js?v=20261221b';
import { createEnemySystem } from './enemies.js?v=20261221b';

export const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

const gltfCache = new Map();
let _totalLoads = 0;
let _doneLoads = 0;
let _progressCb = null;

export function setLoadProgressCallback(cb) {
  _progressCb = cb;
}

function loadOnceWithRetry(url, retries = 2) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(url, resolve, undefined, (err) => {
      if (retries > 0) {
        setTimeout(() => {
          loadOnceWithRetry(url, retries - 1).then(resolve, reject);
        }, 450);
      } else {
        reject(err);
      }
    });
  });
}

export function loadGLTF(url) {
  if (!gltfCache.has(url)) {
    _totalLoads++;
    if (_progressCb) _progressCb(_doneLoads, _totalLoads);
    const p = loadOnceWithRetry(url, 2).then((res) => {
      _doneLoads++;
      if (_progressCb) _progressCb(_doneLoads, _totalLoads);
      return res;
    });
    gltfCache.set(url, p);
  }
  return gltfCache.get(url);
}

// Deterministic seeded PRNG for lush organic prop scattering
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Road centerline X for winding Hogback Road from Pour Farm (z=30) to Aaron's Training Yard (z=110)
export function hogbackRoadX(z) {
  if (z <= 30) return 8.5;
  if (z >= 110) return 4.0;
  const u = (z - 30) / 80;
  return 8.5 * (1 - u) + 4.0 * u + Math.sin(u * Math.PI) * 21.5;
}

// Sculpted continuous overland height function + exact rendered-mesh barycentric sampler
// Guarantees hero, enemies, Maggie, and Murphy NEVER sink below a rendered grass triangle!
const TERRAIN_SPAN = 380;
const TERRAIN_ORIGIN_X = 12;
const TERRAIN_ORIGIN_Z = 88;
const TERRAIN_SEGS = 56;
let _terrainGridY = null;

function smoothstep01(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function rawTerrainHeight(x, z) {
  // Pond basin depression
  const pdx = x - LANDMARKS.pond.x;
  const pdz = z - LANDMARKS.pond.z;
  const pd = Math.hypot(pdx, pdz);
  if (pd < LANDMARKS.pond.r + 1.8) {
    const t = Math.max(0, 1 - pd / (LANDMARKS.pond.r + 1.8));
    return -0.55 * t * t;
  }

  // Keep Pour Farm homestead strictly flat at y=0
  if (x >= -33 && x <= 33 && z >= -30 && z <= 30) return 0;

  // West coastal slope down to Pour Farm Cove & Ocean (x < -33, z in [-18..60])
  if (x < -33 && z > -18 && z < 60) {
    const sShore = smoothstep01((-33 - x) / 24);
    const coveMaskZ = Math.max(0, 1 - Math.max(0, Math.abs(z - 24) - 18) / 20);
    let h = -0.34 * sShore * coveMaskZ;
    if (x < -65) {
      const tSea = Math.min(1, (-65 - x) / 14);
      h -= 1.05 * tSea;
    }
    if (coveMaskZ < 0.99) {
      const ridge = (1 - coveMaskZ) * sShore * (1.8 + Math.sin(x * 0.1 + z * 0.08) * 0.55);
      h += ridge;
    }
    return h;
  }

  // Continuous rolling base woods height across the entire southern valley (z > 30)
  // Prevents ANY vertical cliff discontinuity west of Aaron's Yard (x < -14, z = 60..180)!
  const southFade = smoothstep01((z - 30) / 10.0);
  const westOceanDrop = (x < -58) ? -smoothstep01((-58 - x) / 18) * 1.1 : 0;
  let baseH = (1.35 + Math.sin(x * 0.085 + 0.3) * 0.65 + Math.cos(z * 0.08 - 0.4) * 0.55) * southFade + westOceanDrop;

  // Smoothly blend Aaron's Training Yard plateau (4, 120) at y=0.6
  if (z >= 100 && z <= 142 && x >= -18 && x <= 26) {
    const dx = Math.max(0, Math.abs(x - 4) - 11);
    const dz = Math.max(0, Math.abs(z - 120) - 11);
    const sb = smoothstep01(1 - Math.hypot(dx, dz) / 9.0);
    if (sb > 0) baseH = 0.6 * sb + baseH * (1 - sb);
  }

  // Hogback Woods & Overland Trail (z in [30..114])
  if (z > 30 && z < 114 && x > -34 && x < 62) {
    const rx = hogbackRoadX(z);
    const distRoad = Math.abs(x - rx);
    const u = Math.max(0, Math.min(1, (z - 30) / 80));
    const roadH = Math.sin(u * Math.PI) * 1.95 + u * 0.6;
    const roadMask = smoothstep01(1 - Math.max(0, distRoad - 4.8) / 12.0) * smoothstep01((z - 30) / 8.0) * smoothstep01((114 - z) / 8.0);
    baseH = roadH * roadMask + baseH * (1 - roadMask);
  }

  // Bracken Hollow clearing (-18, 162) — flat ambush clearing at y=0.85
  if (z >= 144 && z <= 180 && x >= -38 && x <= 4) {
    const dx = Math.max(0, Math.abs(x - (-18)) - 9.5);
    const dz = Math.max(0, Math.abs(z - 162) - 9.5);
    const sb = smoothstep01(1 - Math.hypot(dx, dz) / 8.5);
    if (sb > 0) baseH = 0.85 * sb + baseH * (1 - sb);
  }

  // Shanlee's Animal Sanctuary plateau (-36, 198) — cozy flat meadow at y=0.75
  if (z >= 176 && z <= 218 && x >= -58 && x <= -12) {
    const dx = Math.max(0, Math.abs(x - (-36)) - 14);
    const dz = Math.max(0, Math.abs(z - 198) - 12);
    const sb = smoothstep01(1 - Math.hypot(dx, dz) / 8.5);
    if (sb > 0) baseH = 0.75 * sb + baseH * (1 - sb);
  }

  // Bracken Trail corridor (z in [132..198])
  if (z > 132 && z < 204 && x > -56 && x < 24) {
    const u = Math.max(0, Math.min(1, (z - 132) / 66));
    const rx = 4.0 * (1 - u) + (-36.0) * u - Math.sin(u * Math.PI) * 5.0;
    const distR = Math.abs(x - rx);
    const roadMask = smoothstep01(1 - Math.max(0, distR - 4.5) / 10.0) * smoothstep01((z - 132) / 6.0) * smoothstep01((204 - z) / 6.0);
    const trH = 0.75 + Math.sin(u * Math.PI) * 0.55;
    baseH = trH * roadMask + baseH * (1 - roadMask);
  }

  // Home Hollows Village plateau (36, 198) — flat cobblestone town square at y=0.80
  if (z >= 176 && z <= 220 && x >= 14 && x <= 58) {
    const dx = Math.max(0, Math.abs(x - 36) - 14.5);
    const dz = Math.max(0, Math.abs(z - 198) - 13.5);
    const sb = smoothstep01(1 - Math.hypot(dx, dz) / 7.5);
    if (sb > 0) baseH = 0.80 * sb + baseH * (1 - sb);
  }

  // Ridgeback Ravine floor (50..76, 198..224)
  if (x >= 48 && x <= 78 && z >= 196 && z <= 226) {
    const dx = Math.max(0, Math.abs(x - 64) - 10.0);
    const dz = Math.max(0, Math.abs(z - 212) - 7.5);
    const sb = smoothstep01(1 - Math.hypot(dx, dz) / 6.5);
    if (sb > 0) baseH = 1.10 * sb + baseH * (1 - sb);
  }

  // Millstone Woods Road (Aaron's Yard (4,132) -> Home Hollows Village (36,198))
  if (z > 132 && z < 200 && x >= 0 && x <= 54) {
    const u = Math.max(0, Math.min(1, (z - 132) / 66));
    const rx = 4.0 * (1 - u) + 36.0 * u;
    const distR = Math.abs(x - rx);
    const roadMask = smoothstep01(1 - Math.max(0, distR - 4.8) / 10.0) * smoothstep01((z - 132) / 6.0) * smoothstep01((200 - z) / 6.0);
    const mH = 0.72 + Math.sin(u * Math.PI) * 0.65;
    baseH = mH * roadMask + baseH * (1 - roadMask);
  }

  // Eagle Ridge Pass steep mountain scree climb (x > 75, z in [200..224]) — requires Murphy!
  if (x > 75 && z >= 200 && z <= 224) {
    const su = smoothstep01((x - 75) / 14.0);
    const ridgeH = 1.10 + su * 4.25;
    const edgeZ = Math.max(0, Math.abs(z - 212) - 6.5);
    return ridgeH + edgeZ * 0.25;
  }

  // Eagle Ridge Peak alpine overlook plateau (x in [88..132], z in [184..224])
  if (x >= 88 && x <= 132 && z >= 184 && z <= 224) {
    const sc = smoothstep01((x - 86) / 14);
    const platY = 6.8 + Math.sin(x * 0.14) * 0.25 + Math.cos(z * 0.14) * 0.22;
    const baseRav = 2.6 + Math.max(0, (x - 76) * 0.28);
    return baseRav * (1 - sc) + platY * sc;
  }

  // Outer valley wooded berms framing north, east, and far south
  const dOut = Math.max(0, -30 - z, x - 94, z - 224, -72 - x);
  if (dOut > 0) {
    const smooth = smoothstep01(dOut / 20.0);
    const hills = 2.6 + Math.sin(x * 0.11 + 0.8) * 1.25 + Math.cos(z * 0.10 - 0.5) * 1.15;
    baseH += smooth * Math.max(0.9, hills);
  }
  return baseH;
}

// Exact barycentric triangle lookup against the rendered PlaneGeometry vertex grid!
// v=20261221b: walkable surface height. The Pour Farm Cove fishing dock deck sits at y=0.61,
// well above the beach/water terrain beneath it, so anything standing on the planks must use the deck.
export const COVE_DOCK = { x0: -73.05, x1: -59.2, z: 24.0, halfW: 1.42, deckY: 0.61 };
export function isOnCoveDock(x, z) {
  const D = COVE_DOCK;
  return x >= D.x0 - 0.3 && x <= D.x1 + 0.6 && Math.abs(z - D.z) <= D.halfW - 0.15;
}
// Deep water west of the cove beach is not walkable; the dock planks are.
export function isDeepCoveWater(x, z) {
  if (x > -50) return false;
  if (isOnCoveDock(x, z)) return false;
  // Beside the dock (past the shore end, off the plank sides) is open water even where the
  // terrain shelf is shallow, so the hero cannot step off the dock into the sea.
  const D = COVE_DOCK;
  if (x < D.x1 - 0.6 && x > D.x0 - 3.0 && Math.abs(z - D.z) < 9.0) return true;
  return getTerrainHeight(x, z) < -0.58;
}

export function getWalkHeight(x, z) {
  const t = getTerrainHeight(x, z);
  const D = COVE_DOCK;
  if (x >= D.x0 && x <= D.x1 && Math.abs(z - D.z) <= D.halfW) return Math.max(t, D.deckY);
  return t;
}

export function getTerrainHeight(x, z) {
  if (!_terrainGridY) return rawTerrainHeight(x, z);
  const segs = TERRAIN_SEGS;
  const cols = segs + 1;
  const half = TERRAIN_SPAN * 0.5;
  const gx = ((x - (TERRAIN_ORIGIN_X - half)) / TERRAIN_SPAN) * segs;
  const gz = ((z - (TERRAIN_ORIGIN_Z - half)) / TERRAIN_SPAN) * segs;
  if (gx < 0 || gx >= segs || gz < 0 || gz >= segs) return rawTerrainHeight(x, z);
  const ix = Math.floor(gx);
  const iz = Math.floor(gz);
  const fx = gx - ix;
  const fz = gz - iz;
  // PlaneGeometry rotated -PI/2 around X maps row iz from -half (iz=0) to +half (iz=segs)
  // Wait: original PlaneGeometry has y from +half (row 0) to -half (row segs);
  // rotateX(-PI/2) sends (x, y, 0) -> (x, 0, -y), so row 0 is z = -half and row segs is z = +half!
  // Each quad (a,b,c,d) = (ix,iz), (ix+1,iz), (ix,iz+1), (ix+1,iz+1) is split into triangles (a,c,b) and (c,d,b), diagonal (c)-(b)!
  const y00 = _terrainGridY[iz * cols + ix];
  const y10 = _terrainGridY[iz * cols + (ix + 1)];
  const y01 = _terrainGridY[(iz + 1) * cols + ix];
  const y11 = _terrainGridY[(iz + 1) * cols + (ix + 1)];
  if (fx + fz <= 1) {
    return y00 + (y10 - y00) * fx + (y01 - y00) * fz;
  } else {
    return y11 + (y01 - y11) * (1 - fx) + (y10 - y11) * (1 - fz);
  }
}

// Normalize any GLB into a grounded Group of exact targetHeight (meters)
export function normalizeModel(sceneObj, targetHeight, castShadow = true, receiveShadow = true) {
  const wrapper = new THREE.Group();
  wrapper.add(sceneObj);
  sceneObj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(sceneObj);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = size.y > 0.0001 ? targetHeight / size.y : 1;
  sceneObj.scale.multiplyScalar(scale);
  sceneObj.updateMatrixWorld(true);

  const box2 = new THREE.Box3().setFromObject(sceneObj);
  const center2 = new THREE.Vector3();
  box2.getCenter(center2);
  sceneObj.position.x -= center2.x;
  sceneObj.position.z -= center2.z;
  sceneObj.position.y -= box2.min.y;

  sceneObj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = castShadow;
      child.receiveShadow = receiveShadow;
      child.frustumCulled = true;
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of mats) {
          m.side = THREE.FrontSide;
          if (typeof m.metalness === 'number') m.metalness = Math.min(m.metalness, 0.18);
          if (typeof m.roughness === 'number') m.roughness = Math.max(m.roughness, 0.58);
        }
      }
    }
  });
  return wrapper;
}

// Build InstancedMesh group from any single- or multi-primitive scenery GLB

// v16: painted bark + foliage detail textures for the untextured oak / pine / autumn trees.
let _treeTex = null;
function treeTextures() {
  if (_treeTex) return _treeTex;
  const mk = (paint) => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    paint(ctx, size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  let seed = 9137;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const bark = mk((ctx, S) => {
    ctx.fillStyle = '#8a6a4a';
    ctx.fillRect(0, 0, S, S);
    // vertical painterly bark ridges
    for (let i = 0; i < 90; i++) {
      const x = rnd() * S;
      const w = 2 + rnd() * 7;
      const dark = rnd() < 0.55;
      ctx.strokeStyle = dark ? `rgba(58,36,22,${0.35 + rnd() * 0.4})` : `rgba(196,160,116,${0.3 + rnd() * 0.4})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let y = -10; y <= S + 10; y += 12) {
        const xx = x + Math.sin(y * 0.05 + i) * 3.5;
        if (y === -10) ctx.moveTo(xx, y); else ctx.lineTo(xx, y);
      }
      ctx.stroke();
    }
    // short horizontal cracks
    for (let i = 0; i < 70; i++) {
      ctx.strokeStyle = 'rgba(40,24,14,0.45)';
      ctx.lineWidth = 1 + rnd() * 1.5;
      const x = rnd() * S, y = rnd() * S;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4 + rnd() * 10, y + (rnd() - 0.5) * 4); ctx.stroke();
    }
  });
  const leaf = mk((ctx, S) => {
    ctx.fillStyle = '#5f8a36';
    ctx.fillRect(0, 0, S, S);
    // clusters of painted leaf dabs, wrapped at edges so it tiles
    for (let i = 0; i < 520; i++) {
      const x = rnd() * S, y = rnd() * S;
      const r = 5 + rnd() * 9;
      const t = rnd();
      const col = t < 0.3 ? '30,58,22' : t < 0.65 ? '70,112,40' : t < 0.88 ? '112,150,58' : '160,186,80';
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        ctx.fillStyle = `rgba(${col},0.75)`;
        ctx.beginPath();
        ctx.ellipse(x + ox, y + oy, r, r * 0.62, rnd() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  _treeTex = { bark, leaf };
  return _treeTex;
}
function applyTreeDetailShader(mat, kind) {
  const tt = treeTextures();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBarkTex = { value: tt.bark };
    shader.uniforms.uLeafTex = { value: tt.leaf };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTreePos;\nvarying vec3 vTreeNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTreePos = position;\nvTreeNrm = normal;');
    const pine = kind === 'pine' ? '1.0' : '0.0';
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGroundWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGroundWPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vTreePos;
varying vec3 vTreeNrm;
uniform sampler2D uBarkTex;
uniform sampler2D uLeafTex;
varying vec3 vGroundWPos;
float vTreeBump = 0.5;
vec3 triSample(sampler2D t, vec3 p, vec3 n, float sc) {
  vec3 b = abs(n); b /= (b.x + b.y + b.z);
  return texture2D(t, p.zy * sc).rgb * b.x + texture2D(t, p.xz * sc).rgb * b.y + texture2D(t, p.xy * sc).rgb * b.z;
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  {
    // Vertex colour tells bark (reddish brown) from foliage (green / orange).
    float barkness = ${kind === 'autumn' ? '1.0 - smoothstep(0.2, 0.3, vColor.r)' : '1.0 - smoothstep(0.004, 0.03, vColor.g - vColor.r)'};
    #ifdef USE_COLOR
    #endif
    vec3 nT = normalize(vTreeNrm);
    vec3 barkD = triSample(uBarkTex, vTreePos, nT, 0.9);
    vec3 leafD = triSample(uLeafTex, vTreePos, nT, ${kind === 'pine' ? '1.3' : '0.75'});
    float lb = dot(barkD, vec3(0.333));
    float ll = dot(leafD, vec3(0.333));
    // lift the very dark base colours into warm hand-painted bark and rich leafy greens
    vec3 barkTint = vec3(0.42, 0.28, 0.17) * (0.65 + lb * 0.7);
    float canopySun = clamp(nT.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 leafDark = ${kind === 'autumn' ? 'vec3(0.46, 0.16, 0.07)' : (kind === 'pine' ? 'vec3(0.08, 0.22, 0.12)' : 'vec3(0.15, 0.32, 0.11)')};
    vec3 leafLit  = ${kind === 'autumn' ? 'vec3(0.76, 0.34, 0.11)' : (kind === 'pine' ? 'vec3(0.20, 0.42, 0.22)' : 'vec3(0.34, 0.56, 0.18)')};
    vec3 leafBase = mix(leafDark, leafLit, canopySun * 0.72 + ll * 0.28);
    vec3 leafTint = leafBase * (0.76 + ll * 0.48);
    if (${pine} > 0.5) {
      leafTint *= 0.88 + 0.24 * triSample(uBarkTex, vTreePos * vec3(1.0, 0.35, 1.0), nT, 1.8).r;
    }
    vec3 detail = mix(leafTint, barkTint, barkness);
    vTreeBump = mix(ll * 0.55, lb, barkness);
    diffuseColor.rgb = mix(diffuseColor.rgb, detail, 0.92);
  }`);

    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float bh = vTreeBump;
        vec3 q0 = vec3( dFdx( vGroundWPos.x ), dFdx( vGroundWPos.y ), dFdx( vGroundWPos.z ) );
        vec3 q1 = vec3( dFdy( vGroundWPos.x ), dFdy( vGroundWPos.y ), dFdy( vGroundWPos.z ) );
        vec3 px = cross( q1, normal );
        vec3 py = cross( normal, q0 );
        float det = dot( q0, px );
        vec3 grad = sign( det ) * ( dFdx( bh ) * px + dFdy( bh ) * py );
        normal = normalize( abs( det ) * normal - grad * 0.24 );
      }`);
  };
  mat.customProgramCacheKey = () => 'tree-detail-v16b-' + kind;
}

async function buildInstancedScenery(url, targetHeight, transforms, castShadow = true, colorTints = null) {
  const gltf = await loadGLTF(url);
  gltf.scene.updateMatrixWorld(true);
  const srcMeshes = [];
  gltf.scene.traverse((c) => { if (c.isMesh) srcMeshes.push(c); });
  // Untextured multi-part scenery (oaks, pines, autumn trees): bake each part's colour into
  // vertex colours and merge the parts so the whole model costs one draw call.
  if (srcMeshes.length > 1 && srcMeshes.every((m) => !Array.isArray(m.material) && m.material && !m.material.map)) {
    const parts = [];
    for (const m of srcMeshes) {
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(m.matrixWorld); // bake each part's node transform, else merged trees collapse to specks
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal'].includes(name)) g.deleteAttribute(name);
      const n = g.attributes.position.count;
      const col = new Float32Array(n * 3);
      const bc = m.material.color || new THREE.Color(1, 1, 1);
      for (let i = 0; i < n; i++) { col[i * 3] = bc.r; col[i * 3 + 1] = bc.g; col[i * 3 + 2] = bc.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      parts.push(g);
    }
    const mergedGeo = mergeGeometries(parts, false);
    if (mergedGeo) {
      const mm = srcMeshes[0].material.clone();
      mm.color = new THREE.Color(1, 1, 1);
      mm.vertexColors = true;
      const holder = new THREE.Mesh(mergedGeo, mm);
      srcMeshes.length = 0;
      srcMeshes.push(holder);
    }
  }
  if (!srcMeshes.length || !transforms.length) return null;

  // Compute combined bounding box across all primitives so multi-mesh models align perfectly
  const fullBox = new THREE.Box3().setFromObject(gltf.scene);
  const fullSize = new THREE.Vector3();
  const fullCenter = new THREE.Vector3();
  fullBox.getSize(fullSize);
  fullBox.getCenter(fullCenter);
  const s = fullSize.y > 0.0001 ? targetHeight / fullSize.y : 1;

  const group = new THREE.Group();
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  for (const srcMesh of srcMeshes) {
    const geom = srcMesh.geometry.clone();
    geom.applyMatrix4(srcMesh.matrixWorld);
    geom.translate(-fullCenter.x, -fullBox.min.y, -fullCenter.z);
    geom.scale(s, s, s);
    geom.computeBoundingSphere();

    const mat = srcMesh.material.clone();
    mat.side = THREE.FrontSide;
    if (/q_oak_3|q_pine_1|q_autumn_1/.test(url) && mat.vertexColors) {
      applyTreeDetailShader(mat, url.includes('pine') ? 'pine' : url.includes('autumn') ? 'autumn' : 'oak');
    }
    if (typeof mat.metalness === 'number') mat.metalness = Math.min(mat.metalness, 0.16);
    if (typeof mat.roughness === 'number') mat.roughness = Math.max(mat.roughness, 0.65);

    const inst = new THREE.InstancedMesh(geom, mat, transforms.length);
    inst.castShadow = castShadow;
    inst.receiveShadow = true;

    for (let i = 0; i < transforms.length; i++) {
      const t = transforms[i];
      const y = t.y !== undefined ? t.y : getTerrainHeight(t.x, t.z);
      dummy.position.set(t.x, y, t.z);
      dummy.rotation.set(t.rotX || 0, t.rotY || 0, t.rotZ || 0);
      const sc = t.scale || 1;
      dummy.scale.set(sc, sc * (t.scaleY || 1), sc);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      if (colorTints) {
        tmpColor.setHex(colorTints[i % colorTints.length]);
        inst.setColorAt(i, tmpColor);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    group.add(inst);
  }
  return group;
}

function loadTex(url) {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(url, (tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      resolve(tex);
    }, undefined, reject);
  });
}

// High-detail procedural weathered medieval cobblestone texture (512x512, seamless)
function createCobblestoneTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');

  // Warm mossy-earth mortar base
  ctx.fillStyle = '#4a4538';
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(7711);
  // Subtle mossy speckles in mortar
  for (let i = 0; i < 442; i++) {
    ctx.fillStyle = rand() > 0.45 ? 'rgba(68, 86, 46, 0.35)' : 'rgba(92, 78, 56, 0.35)';
    ctx.fillRect(rand() * size, rand() * size, 3 + rand() * 5, 3 + rand() * 5);
  }

  // Interlocking stone courses (seamless wrap)
  const rows = 8;
  const rowH = size / rows;
  const palette = ['#8f8778', '#7d7567', '#9c9281', '#746c5f', '#a69a86', '#867f70'];
  for (let r = 0; r < rows; r++) {
    const cols = 6 + (r % 2);
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.48);
    for (let col = -1; col <= cols; col++) {
      const sx = col * colW + offset + (rand() - 0.5) * 4;
      const sy = r * rowH + (rand() - 0.5) * 3;
      const sw = colW - 7 - rand() * 3;
      const sh = rowH - 7 - rand() * 3;
      const rad = 7 + rand() * 5;
      const base = palette[Math.floor(rand() * palette.length)];

      // Drop shadow edge
      ctx.fillStyle = 'rgba(26, 22, 16, 0.55)';
      ctx.beginPath();
      ctx.roundRect(sx + 2, sy + 3, sw, sh, rad);
      ctx.fill();

      // Main stone body
      ctx.fillStyle = base;
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, rad);
      ctx.fill();

      // Top-left sunlit bevel highlight
      ctx.fillStyle = 'rgba(255, 244, 214, 0.16)';
      ctx.beginPath();
      ctx.roundRect(sx + 3, sy + 2, sw - 8, sh * 0.38, rad * 0.6);
      ctx.fill();

      // Fine grain speckle on stone
      for (let g = 0; g < 8; g++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,235,0.08)' : 'rgba(30,24,18,0.12)';
        ctx.fillRect(sx + 4 + rand() * (sw - 8), sy + 4 + rand() * (sh - 8), 3, 2);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Splat Map (512x512 linear): R = Packed Dirt Trail, G = Weathered Cobblestone, B = Forest Floor / Pond Bank
function createSplatMap(worldSpan, originX = 0, originZ = 0) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');

  // Pure black = 100% meadow grass
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const wx = (x) => ((x - originX + worldSpan * 0.5) / worldSpan) * size;
  const wz = (z) => ((z - originZ + worldSpan * 0.5) / worldSpan) * size;
  const ws = (m) => (m / worldSpan) * size;

  // Use additive screen blending so R, G, B channels compose cleanly
  ctx.globalCompositeOperation = 'lighter';

  // B CHANNEL: Rich dark mossy forest floor outside play yard + pond bank
  const edgeGrad = ctx.createRadialGradient(size / 2, size / 2, size * 0.28, size / 2, size / 2, size * 0.52);
  edgeGrad.addColorStop(0, 'rgba(0, 0, 255, 0)');
  edgeGrad.addColorStop(0.75, 'rgba(0, 0, 255, 0.35)');
  edgeGrad.addColorStop(1, 'rgba(0, 0, 255, 0.92)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, size, size);

  // Pond shoreline mud/sand (R + B)
  const pond = LANDMARKS.pond;
  const pg = ctx.createRadialGradient(wx(pond.x), wz(pond.z), ws(pond.r * 0.7), wx(pond.x), wz(pond.z), ws(pond.r + 3.2));
  pg.addColorStop(0, 'rgba(180, 0, 140, 0.95)');
  pg.addColorStop(0.65, 'rgba(195, 0, 75, 0.75)');
  pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(wx(pond.x), wz(pond.z), ws(pond.r + 3.2), 0, Math.PI * 2);
  ctx.fill();

  // R CHANNEL: Winding packed-dirt trails connecting all landmarks
  const paintDirtTrail = (pts, widthM) => {
    const stroke = (w, alpha) => {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 0, 0, ${alpha})`;
      ctx.lineWidth = ws(w);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(wx(pts[0][0]), wz(pts[0][1]));
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
        const mz = (pts[i][1] + pts[i + 1][1]) * 0.5;
        ctx.quadraticCurveTo(wx(pts[i][0]), wz(pts[i][1]), wx(mx), wz(mz));
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(wx(last[0]), wz(last[1]));
      ctx.stroke();
      ctx.restore();
    };
    stroke(widthM + 1.8, 0.35);
    stroke(widthM, 0.78);
  };

  // Courtyard -> Barn -> Hay Bales
  paintDirtTrail([[3.0, 0.2], [8.0, -3.5], [11.5, -6.5], [19.5, -8.5], [22.4, -11.8]], 3.2);
  // Courtyard -> South Pond Trail -> Bucket
  paintDirtTrail([[0, 2.5], [-2.8, 9.0], [-6.2, 16.5], [-7.6, 24.5]], 2.9);
  // Courtyard -> West Pasture Gate
  paintDirtTrail([[-2.5, 2.2], [-9.0, 3.0], [-14.8, 3.5]], 2.8);
  // Pour Farm Pond -> West Coastal Path -> Pour Farm Cove Beach!
  paintDirtTrail([[-18, 22], [-32, 23], [-46, 24], [-60, 24]], 4.0);
  // Golden sandy beach strip along Pour Farm Cove (x = -52..-78, z = -4..+52)
  ctx.fillStyle = 'rgba(255, 0, 0, 0.85)';
  ctx.fillRect(wx(-78), wz(-4), ws(26), ws(56));
  // South Gate -> Hogback Woods -> Aaron's Yard -> Bracken Hollow -> Shanlee's Animal Sanctuary!
  paintDirtTrail([
    [2.0, 4.0], [6.5, 16.0], [8.5, 29.0], [16.5, 44.0],
    [26.0, 60.0], [29.0, 74.0], [19.5, 92.0], [9.0, 108.0], [4.0, 120.0],
    [4.0, 134.0], [-7.0, 148.0], [-18.0, 162.0], [-28.0, 178.0], [-36.0, 192.0]
  ], 4.6);
  // Millstone Woods Road -> Home Hollows Village -> Ridgeback Ravine -> Eagle Ridge Pass!
  paintDirtTrail([[4.0, 132.0], [18.0, 152.0], [28.0, 176.0], [36.0, 198.0], [50.0, 208.0], [66.0, 212.0], [89.0, 212.0]], 4.6);
  // Barn forecourt dirt apron
  const paintDirtSpot = (x, z, r) => {
    const g = ctx.createRadialGradient(wx(x), wz(z), ws(r * 0.3), wx(x), wz(z), ws(r));
    g.addColorStop(0, 'rgba(255, 0, 0, 0.85)');
    g.addColorStop(1, 'rgba(255, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(wx(x), wz(z), ws(r), 0, Math.PI * 2);
    ctx.fill();
  };
  paintDirtSpot(12.0, -7.2, 6.2);
  paintDirtSpot(-7.6, 24.5, 3.2);
  paintDirtSpot(-18.0, 162.0, 10.5);
  paintDirtSpot(-36.0, 198.0, 13.5);
  paintDirtSpot(66.0, 212.0, 10.5);

  // G CHANNEL: Crisp weathered cobblestone courtyard, well apron, and farmhouse porch walkway
  // Switch back to source-over on green so cobblestone cleanly replaces dirt under courtyard
  ctx.globalCompositeOperation = 'source-over';
  const paintCobbleSpot = (x, z, r) => {
    const g = ctx.createRadialGradient(wx(x), wz(z), ws(r * 0.42), wx(x), wz(z), ws(r));
    g.addColorStop(0, 'rgba(0, 255, 0, 0.96)');
    g.addColorStop(0.7, 'rgba(0, 220, 0, 0.65)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(wx(x), wz(z), ws(r), 0, Math.PI * 2);
    ctx.fill();
  };
  paintCobbleSpot(0.5, 1.5, 4.8);         // Spawn courtyard hub
  paintCobbleSpot(5.4, -1.6, 3.8);        // Stone Well cobble apron
  paintCobbleSpot(-7.2, -5.0, 4.8);       // Farmhouse porch & yard
  paintCobbleSpot(36.0, 198.0, 13.5);     // Home Hollows Village cobblestone square!
  // Cobble walkway from courtyard to farmhouse porch
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 240, 0, 0.85)';
  ctx.lineWidth = ws(2.8);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(wx(0), wz(2));
  ctx.quadraticCurveTo(wx(-3.2), wz(-1.6), wx(-7.0), wz(-4.6));
  ctx.stroke();
  // Cobble link from courtyard to Stone Well
  ctx.lineWidth = ws(2.4);
  ctx.beginPath();
  ctx.moveTo(wx(0.5), wz(1.5));
  ctx.lineTo(wx(5.4), wz(-1.6));
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

// v=20261221b: warm painterly sand for the cove beach
function createSandTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d9b77e';
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(4242);
  for (let i = 0; i < 1800; i++) {
    const v = rand();
    ctx.fillStyle = v > 0.6 ? 'rgba(245, 226, 178, 0.30)' : v > 0.3 ? 'rgba(168, 128, 78, 0.22)' : 'rgba(120, 92, 60, 0.16)';
    const r = 0.8 + rand() * 1.8;
    ctx.beginPath(); ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 26; i++) {
    const y0 = rand() * size;
    ctx.strokeStyle = i % 2 ? 'rgba(150, 112, 66, 0.22)' : 'rgba(250, 232, 190, 0.25)';
    ctx.lineWidth = 1.5 + rand() * 2;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 8) ctx.lineTo(x, y0 + Math.sin(x * 0.05 + i) * 5);
    ctx.stroke();
  }
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(250, 244, 230, 0.8)' : 'rgba(110, 100, 90, 0.7)';
    ctx.beginPath(); ctx.ellipse(rand() * size, rand() * size, 2 + rand() * 2.5, 1.4 + rand() * 1.5, rand() * 3, 0, Math.PI * 2); ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Build 1-draw-call swaying 3D grass tufts (InstancedMesh)
function createInstancedGrass(uniforms, avoidZones) {
  // 5 tapered blades arranged in a lush natural tuft
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const bladeDefs = [
    { angle: 0.0,   lean: 0.14, h: 0.44, w: 0.075, ox: 0.0,   oz: 0.0 },
    { angle: 1.25,  lean: 0.17, h: 0.38, w: 0.068, ox: 0.06,  oz: 0.04 },
    { angle: 2.5,   lean: 0.15, h: 0.48, w: 0.072, ox: -0.05, oz: 0.05 },
  ];

  const baseCol = new THREE.Color(0x4a732a);
  const tipCol = new THREE.Color(0xb8d45c);

  let vi = 0;
  for (const b of bladeDefs) {
    const ca = Math.cos(b.angle), sa = Math.sin(b.angle);
    const lx = -sa * b.lean, lz = ca * b.lean;
    // 3 vertices per blade (base-left, base-right, tip)
    positions.push(
      b.ox - ca * b.w, 0.0, b.oz - sa * b.w,
      b.ox + ca * b.w, 0.0, b.oz + sa * b.w,
      b.ox + lx,       b.h, b.oz + lz
    );
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    colors.push(
      baseCol.r, baseCol.g, baseCol.b,
      baseCol.r, baseCol.g, baseCol.b,
      tipCol.r,  tipCol.g,  tipCol.b
    );
    indices.push(vi, vi + 1, vi + 2);
    vi += 3;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    emissive: new THREE.Color(0x2d4818),
    emissiveIntensity: 0.55,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          vec4 gInstW = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float gSway = sin(uTime * 2.1 + gInstW.x * 0.45 + gInstW.z * 0.38) * 0.16 * transformed.y;
          transformed.x += gSway;
          transformed.z += gSway * 0.45;
        #endif
      `);
  };

  const rand = mulberry32(4242);
  const pts = [];
  const isBlocked = (x, z) => {
    for (const a of avoidZones) {
      if (Math.hypot(x - a.x, z - a.z) < a.r) return true;
    }
    return false;
  };

  // Cluster ~580 lush soft grass tufts in natural clumps (3-4 tufts per clump) around meadow & edges
  for (let i = 0; i < 320 && pts.length < 360; i++) {
    const cx = (rand() - 0.5) * 68;
    const cz = (rand() - 0.5) * 68;
    if (isBlocked(cx, cz)) continue;
    const count = 2 + Math.floor(rand() * 3);
    for (let k = 0; k < count && pts.length < 580; k++) {
      const x = cx + (rand() - 0.5) * 1.15;
      const z = cz + (rand() - 0.5) * 1.15;
      if (isBlocked(x, z)) continue;
      pts.push({ x, z, rotY: rand() * Math.PI * 2, sc: 0.72 + rand() * 0.65, sy: 0.55 + rand() * 0.45 });
    }
  }

  const inst = new THREE.InstancedMesh(geom, mat, pts.length);
  inst.castShadow = false;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const tints = [0xffffff, 0xeef5d2, 0xd8e8b8, 0xf5e8b2, 0xcde0a8];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    dummy.position.set(p.x, getTerrainHeight(p.x, p.z) - 0.02, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(p.sc, p.sc * p.sy, p.sc);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    c.setHex(tints[i % tints.length]);
    inst.setColorAt(i, c);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.instanceColor.needsUpdate = true;
  return inst;
}

// Build 1-draw-call Wildflower Clusters (InstancedMesh)
function createWildflowers(avoidZones) {
  const geom = new THREE.OctahedronGeometry(0.062, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.80, metalness: 0.0, emissive: 0x332b14, emissiveIntensity: 0.25 });
  const rand = mulberry32(9917);
  const pts = [];

  // Hand-placed flowerbeds tucked into grass near farmhouse garden & bushes (off cobblestone!)
  const bedCenters = [
    [-14.2, -5.8], [-12.5, -5.2], [-2.8, -8.8],
    [8.2, -2.8], [-6.2, 5.4], [5.8, 6.2],
    [-10.8, 13.8], [-19.8, 13.2], [-10.5, 22.8]
  ];
  for (const [bx, bz] of bedCenters) {
    for (let k = 0; k < 5; k++) {
      const x = bx + (rand() - 0.5) * 1.5;
      const z = bz + (rand() - 0.5) * 1.5;
      if (avoidZones.some(a => Math.hypot(x - a.x, z - a.z) < a.r)) continue;
      pts.push({ x, z, sc: 0.7 + rand() * 0.5 });
    }
  }
  // Natural meadow blooms
  for (let i = 0; i < 240 && pts.length < 130; i++) {
    const x = (rand() - 0.5) * 60;
    const z = (rand() - 0.5) * 60;
    if (avoidZones.some(a => Math.hypot(x - a.x, z - a.z) < a.r)) continue;
    pts.push({ x, z, sc: 0.65 + rand() * 0.5 });
  }

  const inst = new THREE.InstancedMesh(geom, mat, pts.length);
  inst.castShadow = false;
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const palette = [0xf5d44c, 0xfff4d8, 0xe8b24c, 0xffe680];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    dummy.position.set(p.x, getTerrainHeight(p.x, p.z) + 0.08 * p.sc, p.z);
    dummy.rotation.set(rand(), rand() * Math.PI, rand());
    dummy.scale.set(p.sc, p.sc * 0.65, p.sc);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    c.setHex(palette[i % palette.length]);
    inst.setColorAt(i, c);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.instanceColor.needsUpdate = true;
  return inst;
}

// Build 1-draw-call Pond Shoreline Reeds / Cattails
function createPondReeds() {
  const geom = new THREE.CylinderGeometry(0.025, 0.045, 1.05, 5);
  geom.translate(0, 0.52, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x5c7c32, roughness: 0.85 });
  const rand = mulberry32(3105);
  const pond = LANDMARKS.pond;
  const pts = [];
  for (let i = 0; i < 68; i++) {
    const ang = (i / 68) * Math.PI * 2 + (rand() - 0.5) * 0.12;
    // Leave small clear viewing gap on the SE shore facing the bucket trail
    if (ang > 0.35 && ang < 0.95) continue;
    const rad = pond.r - 0.35 + rand() * 0.95;
    pts.push({
      x: pond.x + Math.cos(ang) * rad,
      z: pond.z + Math.sin(ang) * rad,
      rotY: rand() * Math.PI * 2,
      tiltX: (rand() - 0.5) * 0.25,
      tiltZ: (rand() - 0.5) * 0.25,
      sc: 0.75 + rand() * 0.65
    });
  }
  const inst = new THREE.InstancedMesh(geom, mat, pts.length);
  inst.castShadow = false;
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    dummy.position.set(p.x, -0.05, p.z);
    dummy.rotation.set(p.tiltX, p.rotY, p.tiltZ);
    dummy.scale.set(1, p.sc, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  return inst;
}

// Create a recognizable braided hemp Coil of Rope pickup mesh
function createRopePickupMesh() {
  const g = new THREE.Group();
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xc99c58,
    roughness: 0.84,
    metalness: 0.04
  });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32 - i * 0.03, 0.075, 8, 20), ropeMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08 + i * 0.11;
    ring.castShadow = true;
    ring.receiveShadow = true;
    g.add(ring);
  }
  g.updateMatrixWorld(true);
  const geos = [];
  for (const ring of g.children) {
    const geo = ring.geometry.index ? ring.geometry.toNonIndexed() : ring.geometry.clone();
    geo.applyMatrix4(ring.matrix);
    geos.push(geo);
  }
  const merged = mergeGeometries(geos, false);
  if (merged) {
    const m = new THREE.Mesh(merged, ropeMat);
    m.castShadow = true; m.receiveShadow = true;
    g.clear();
    g.add(m);
  }
  return g;
}

// Subtle Squire-only ground helper ring (ONLY visible on Squire difficulty!)
function createSquireRing(radius = 1.35, color = 0xf4c84a) {
  const geo = new THREE.RingGeometry(radius - 0.15, radius, 28);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.65,
    depthWrite: false
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.06;
  return m;
}

// Soft radial glow texture for warm lantern halos & sunlit dust motes
function createGlowSpriteTex(innerHex, outerRgba) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, innerHex);
  g.addColorStop(0.45, outerRgba);
  g.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export async function buildPourFarmWorld(scene) {
  const collision = new CollisionWorld(LANDMARKS.playBounds);
  const breakables = createBreakablesSystem(scene, collision, getTerrainHeight);
  const interactables = [];
  const animatedMixers = [];
  const npcObjects = [];
  const animalEntities = [];
  const shaderUniforms = { uTime: { value: 0 } };

  // 1. SCULPTED MULTI-TEXTURE SPLAT TERRAIN (1 draw call, crisp tiled grass/dirt/cobblestone!)
  const worldSpan = TERRAIN_SPAN;
  const terrainOriginX = TERRAIN_ORIGIN_X;
  const terrainOriginZ = TERRAIN_ORIGIN_Z;
  const [grassTex, dirtTex] = await Promise.all([
    loadTex('./assets/tex/leafy_grass_diff.webp'),
    loadTex('./assets/tex/rocky_trail_diff.jpg')
  ]);
  const cobbleTex = createCobblestoneTexture();
  const sandTex = createSandTexture();
  const splatTex = createSplatMap(worldSpan, terrainOriginX, terrainOriginZ);

  const terrainGeo = new THREE.PlaneGeometry(worldSpan, worldSpan, TERRAIN_SEGS, TERRAIN_SEGS);
  terrainGeo.rotateX(-Math.PI / 2);
  terrainGeo.translate(terrainOriginX, 0, terrainOriginZ);
  const posAttr = terrainGeo.attributes.position;
  const gridY = new Float32Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = rawTerrainHeight(vx, vz);
    posAttr.setY(i, vy);
    gridY[i] = vy;
  }
  _terrainGridY = gridY;
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    map: splatTex,
    roughness: 0.90,
    metalness: 0.0
  });
  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrassTex = { value: grassTex };
    shader.uniforms.uDirtTex = { value: dirtTex };
    shader.uniforms.uCobbleTex = { value: cobbleTex };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGroundWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGroundWPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');

    shader.uniforms.uSandTex = { value: sandTex };

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_pars_fragment>', `
        #include <map_pars_fragment>
        uniform sampler2D uGrassTex;
        uniform sampler2D uDirtTex;
        uniform sampler2D uCobbleTex;
        uniform sampler2D uSandTex;
        varying vec3 vGroundWPos;
        float vGroundDetail;
      `)
      .replace('#include <map_fragment>', `
        #ifdef USE_MAP
          vec4 splat = texture2D( map, vMapUv );
          vec3 grassCol  = texture2D( uGrassTex,  vMapUv * 56.0 ).rgb;
          vec3 dirtCol   = texture2D( uDirtTex,   vMapUv * 52.0 ).rgb;
          vec3 cobbleCol = texture2D( uCobbleTex, vMapUv * 65.0 ).rgb;

          // Macro sunlit meadow mottling so grass feels lush & hand-painted
          float m1 = sin(vMapUv.x * 29.0) * cos(vMapUv.y * 23.0) * 0.5 + 0.5;
          float m2 = sin((vMapUv.x * 17.0) + (vMapUv.y * 19.0)) * 0.5 + 0.5;
          grassCol *= mix(vec3(0.56, 0.86, 0.42), vec3(0.84, 0.98, 0.52), m1 * 0.6 + m2 * 0.4);
          dirtCol  *= vec3(1.05, 0.88, 0.70);

          float wCobble = clamp(splat.g, 0.0, 1.0);
          float wDirt   = clamp(splat.r * (1.0 - wCobble * 0.85), 0.0, 1.0);
          float wForest = clamp(splat.b, 0.0, 1.0);
          float wGrass  = max(0.0, 1.0 - wDirt - wCobble);

          vec3 groundCol = grassCol * wGrass + dirtCol * wDirt + cobbleCol * wCobble;
          groundCol = mix(groundCol, groundCol * vec3(0.55, 0.66, 0.46), wForest * 0.72);
          vec3 grassFine = texture2D( uGrassTex, vMapUv * 150.0 ).rgb;
          vec3 dirtFine  = texture2D( uDirtTex,  vMapUv * 140.0 ).rgb;
          groundCol = mix(groundCol, groundCol * (0.72 + 0.56 * (grassFine * wGrass + dirtFine * (1.0 - wGrass))), 0.55);
          float rut = sin(vGroundWPos.z * 0.9 + sin(vGroundWPos.x * 0.21) * 3.0);
          groundCol *= 1.0 - wDirt * 0.10 * smoothstep(0.55, 0.95, abs(rut));
          float beachBand = (1.0 - smoothstep(-50.0, -44.0, vGroundWPos.x)) * smoothstep(-14.0, -6.0, vGroundWPos.z) * (1.0 - smoothstep(50.0, 58.0, vGroundWPos.z));
          vec3 sandCol = texture2D( uSandTex, vGroundWPos.xz * 0.22 ).rgb;
          sandCol = mix(sandCol, texture2D( uSandTex, vGroundWPos.xz * 0.61 ).rgb, 0.35);
          float wet = 1.0 - smoothstep(-0.30, 0.55, vGroundWPos.y);
          sandCol *= mix(vec3(1.0), vec3(0.58, 0.52, 0.46), wet);
          groundCol = mix(groundCol, sandCol, beachBand * 0.95);
          diffuseColor.rgb *= groundCol;
          vGroundDetail = dot(groundCol, vec3(0.333));
        #endif
      `)
      .replace('#include <normal_fragment_maps>', `
#include <normal_fragment_maps>
        {
          float bh = vGroundDetail;
          vec3 q0 = vec3( dFdx( vGroundWPos.x ), dFdx( vGroundWPos.y ), dFdx( vGroundWPos.z ) );
          vec3 q1 = vec3( dFdy( vGroundWPos.x ), dFdy( vGroundWPos.y ), dFdy( vGroundWPos.z ) );
          vec3 px = cross( q1, normal );
          vec3 py = cross( normal, q0 );
          float det = dot( q0, px );
          vec3 grad = sign( det ) * ( dFdx( bh ) * px + dFdy( bh ) * py );
          normal = normalize( abs( det ) * normal - grad * 0.9 );
        }`);
  };

  const ground = new THREE.Mesh(terrainGeo, terrainMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. ANIMATED FARM POND (South-West: -15.5, 18.5) — solid water collision, NO floating bridge
  const pond = LANDMARKS.pond;
  const pondCanvas = document.createElement('canvas');
  pondCanvas.width = 256; pondCanvas.height = 256;
  const pctx = pondCanvas.getContext('2d');
  const pg = pctx.createRadialGradient(120, 118, 16, 128, 128, 126);
  pg.addColorStop(0.0, '#164252');
  pg.addColorStop(0.48, '#1e6274');
  pg.addColorStop(0.80, '#36878e');
  pg.addColorStop(0.94, '#6aa69b');
  pg.addColorStop(1.0, 'rgba(130, 178, 152, 0.35)');
  pctx.fillStyle = pg;
  pctx.fillRect(0, 0, 256, 256);
  const pRand = mulberry32(5051);
  // Soft organic dappled water caustics & lily-pad tone variation
  for (let i = 0; i < 65; i++) {
    const a = pRand() * Math.PI * 2;
    const rr = pRand() * 98;
    const rx = 128 + Math.cos(a) * rr;
    const ry = 128 + Math.sin(a) * rr;
    pctx.fillStyle = pRand() > 0.45 ? 'rgba(190, 238, 240, 0.09)' : 'rgba(15, 55, 65, 0.14)';
    pctx.beginPath();
    pctx.ellipse(rx, ry, 8 + pRand() * 14, 3 + pRand() * 5, pRand() * Math.PI, 0, Math.PI * 2);
    pctx.fill();
  }
  const pondTex = new THREE.CanvasTexture(pondCanvas);
  pondTex.colorSpace = THREE.SRGBColorSpace;
  const pondMat = new THREE.MeshStandardMaterial({
    map: pondTex,
    roughness: 0.36,
    metalness: 0.08,
    transparent: true,
    opacity: 0.94
  });
  const pondMesh = new THREE.Mesh(new THREE.CircleGeometry(pond.r, 36), pondMat);
  pondMesh.rotation.x = -Math.PI / 2;
  pondMesh.position.set(pond.x, 0.02, pond.z);
  pondMesh.receiveShadow = true;
  scene.add(pondMesh);
  collision.addCircle(pond.x, pond.z, pond.r - 0.35, 'pond_water');

  // 3. LOAD MAJOR LANDMARKS IN PARALLEL (Farmhouse & Barn built as walkable interiors with openable doors!)
  const [
    wellGltf, chestGltf,
    signGltf, cartGltf, bucketGltf
  ] = await Promise.all([
    loadGLTF('./assets/models/scenery/stone_wishing_well.glb'),
    loadGLTF('./assets/models/scenery/storage_chest.glb'),
    loadGLTF('./assets/models/scenery/wooden_signpost.glb'),
    loadGLTF('./assets/models/scenery/supply_cart.glb'),
    loadGLTF('./assets/models/weapons/well_water_bucket.glb')
  ]);

  const bMats = createBuildingMaterials();
  const chest = normalizeModel(chestGltf.scene.clone(), 1.15);

  // Walkable Farmhouse Cottage with hinged door, cozy interior (hearth, table, rug, Storage Chest) & roof cutaway!
  const farmhouseDoor = buildWalkableFarmhouse(scene, collision, {
    ...LANDMARKS.farmhouse,
    chestLocalX: LANDMARKS.chest.localX,
    chestLocalZ: LANDMARKS.chest.localZ
  }, chest, bMats);

  // Subtle white hearth chimney smoke rising from farmhouse chimney
  // Farmhouse chimney smoke: one InstancedMesh (1 draw call instead of 6)
  const chimneyParticles = [];
  const puffGeo = new THREE.SphereGeometry(0.45, 7, 5);
  const chimneyMat = new THREE.MeshBasicMaterial({
    color: 0xf4eee2,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });
  const chimneyInst = new THREE.InstancedMesh(puffGeo, chimneyMat, 6);
  chimneyInst.frustumCulled = false;
  scene.add(chimneyInst);
  for (let i = 0; i < 6; i++) {
    chimneyParticles.push({ userData: { phase: i / 6, speed: 0.22 + (i % 3) * 0.03 } });
  }
  const _puffDummy = new THREE.Object3D();

  // Exact Farmhouse Doorway Trigger
  const farmhouseDoorInter = {
    id: 'farmhouse_door',
    type: 'door',
    doorId: 'farmhouse',
    label: 'Open Farmhouse Door',
    x: farmhouseDoor.doorWorld.x,
    z: farmhouseDoor.doorWorld.z,
    radius: 2.6
  };
  interactables.push(farmhouseDoorInter);

  // Unlimited Storage Chest inside Farmhouse by the hearth
  interactables.push({
    id: 'storage_chest',
    type: 'chest',
    label: 'Unlimited Storage Chest',
    x: LANDMARKS.chest.x,
    z: LANDMARKS.chest.z,
    radius: 2.35
  });

  // Central Courtyard Stone Wishing Well (5.4, -1.6)
  const well = normalizeModel(wellGltf.scene.clone(), 3.2);
  well.position.set(LANDMARKS.well.x, 0, LANDMARKS.well.z);
  well.rotation.y = -0.35;
  scene.add(well);
  collision.addCircle(LANDMARKS.well.x, LANDMARKS.well.z, LANDMARKS.well.r, 'stone_well');
  interactables.push({
    id: 'stone_well',
    type: 'well',
    label: 'Stone Well',
    x: LANDMARKS.well.x,
    z: LANDMARKS.well.z,
    radius: 3.3
  });

  // Walkable East Wooden Barn with double hinged barn doors, stalls, hay bales & roof cutaway!
  const barnDoor = buildWalkableBarn(scene, collision, LANDMARKS.barn, bMats);
  const barnDoorInter = {
    id: 'barn_door',
    type: 'door',
    doorId: 'barn',
    label: 'Open Barn Doors',
    x: barnDoor.doorWorld.x,
    z: barnDoor.doorWorld.z,
    radius: 2.85
  };
  interactables.push(barnDoorInter);

  interactables.push({
    id: 'smoking_barn',
    type: 'barn',
    label: 'Douse Smoking Barn',
    x: LANDMARKS.barn.interactX,
    z: LANDMARKS.barn.interactZ,
    radius: 4.6
  });

  const doors = { farmhouse: farmhouseDoor, barn: barnDoor };
  function toggleDoor(doorId) {
    const d = doors[doorId];
    if (!d) return false;
    const opened = d.toggle();
    if (doorId === 'farmhouse') farmhouseDoorInter.label = opened ? 'Close Farmhouse Door' : 'Open Farmhouse Door';
    if (doorId === 'barn') barnDoorInter.label = opened ? 'Close Barn Doors' : 'Open Barn Doors';
    return opened;
  }

  // Unmistakable Barn Smoke Plume + Warm Firelight & Embers (natural world clue!)
  const smokeGroup = new THREE.Group();
  const smokeParticles = [];
  const smokeGeo = new THREE.SphereGeometry(1.0, 8, 6);
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0x2a2422,
    transparent: true,
    opacity: 0.78,
    depthWrite: false
  });
  const emberMat = new THREE.MeshBasicMaterial({
    color: 0xff7b22,
    transparent: true,
    opacity: 0.90,
    depthWrite: false
  });
  // Barn smoke (11) and embers (5) as two InstancedMeshes instead of 16 separate meshes
  const barnSmokeInst = new THREE.InstancedMesh(smokeGeo, smokeMat, 11);
  const barnEmberInst = new THREE.InstancedMesh(smokeGeo, emberMat, 5);
  barnSmokeInst.frustumCulled = false;
  barnEmberInst.frustumCulled = false;
  smokeGroup.add(barnSmokeInst, barnEmberInst);
  for (let i = 0; i < 16; i++) {
    const isEmber = i >= 11;
    smokeParticles.push({ userData: {
      phase: i / 16,
      isEmber,
      idx: isEmber ? i - 11 : i,
      ox: (Math.sin(i * 2.7) * 1.1),
      oz: (Math.cos(i * 3.1) * 1.1),
      speed: isEmber ? 0.55 + (i % 3) * 0.1 : 0.28 + (i % 4) * 0.04
    } });
  }

  const barnFireLight = new THREE.PointLight(0xff6b1c, 5.2, 18, 1.4);
  barnFireLight.position.set(LANDMARKS.barn.x - 1.6, 4.6, LANDMARKS.barn.z + 1.4);
  smokeGroup.add(barnFireLight);
  scene.add(smokeGroup);

  // 4. PICKUPS (Meaningfully away from NPCs!)
  // Wooden Bucket at south pasture fence (-7.6, 24.5)
  const bucketPickup = normalizeModel(bucketGltf.scene.clone(), 0.78);
  bucketPickup.position.set(LANDMARKS.bucket.x, 0, LANDMARKS.bucket.z);
  scene.add(bucketPickup);
  const bucketInteract = {
    id: 'pickup_bucket',
    type: 'pickup',
    itemId: 'wooden_bucket',
    label: 'Wooden Bucket',
    x: LANDMARKS.bucket.x,
    z: LANDMARKS.bucket.z,
    radius: 2.5,
    mesh: bucketPickup,
    collected: false
  };
  interactables.push(bucketInteract);

  // Coil of Rope by hay bales behind smoking barn (22.4, -11.8)
  const ropePickup = createRopePickupMesh();
  ropePickup.position.set(LANDMARKS.rope.x, 0, LANDMARKS.rope.z);
  scene.add(ropePickup);
  const ropeInteract = {
    id: 'pickup_rope',
    type: 'pickup',
    itemId: 'coil_of_rope',
    label: 'Coil of Rope',
    x: LANDMARKS.rope.x,
    z: LANDMARKS.rope.z,
    radius: 2.5,
    mesh: ropePickup,
    collected: false
  };
  interactables.push(ropeInteract);

  // 5. COURTYARD LANDMARK PROPS
  const signpost = normalizeModel(signGltf.scene.clone(), 2.55);
  signpost.position.set(2.3, 0, -2.6);
  signpost.rotation.y = 0.25;
  scene.add(signpost);
  collision.addCircle(2.3, -2.6, 0.45, 'signpost');

  const cart = normalizeModel(cartGltf.scene.clone(), 2.1);
  cart.position.set(8.6, 0, 4.4);
  cart.rotation.y = -0.75;
  scene.add(cart);
  collision.addBox(8.6, 4.4, 3.0, 2.0, 'supply_cart');

  // 6. INSTANCED SCENERY (1 draw call per prop type — lush world, <60 total draw calls!)
  const oakTransforms = [];
  const pineTransforms = [];
  const addTree = (arr, x, z, sc = 1.0) => {
    arr.push({ x, z, rotY: ((x * 13 + z * 7) % 628) / 100, scale: sc });
    if (Math.abs(x) < 35 && Math.abs(z) < 35) {
      collision.addCircle(x, z, 0.72 * sc, 'tree_trunk');
    }
  };

  // Layered perimeter valley forest on the rolling outer berms (optimized <150k tris!)
  for (let i = -42; i <= 42; i += 14.0) {
    // North treeline (framing behind farmhouse & barn!)
    if (i > -28 && i < 28) addTree(Math.abs(i) % 21 < 10 ? pineTransforms : oakTransforms, i, -34.5 - (Math.abs(i) % 3), 1.15); // v19 budget: <150k tris even with companion active
    // v16 budget: thin the far back row of the north treeline (behind the farm, off-path) 
    // v19 budget: keep pour_farm <150k tris even with active companion (Maggie/Murphy) rendered alongside hero
    // South treeline (OPEN wide gate at x in [2..16] for Hogback Road!)
    if (i < 2 || i > 16) {
      if (!(i <= -42 || i >= 42)) addTree(oakTransforms, i, 36.5 + (Math.abs(i) % 3), 1.15); // v16 budget: drop far south corners
    }
    if (Math.abs(i) < 32) {
      // West treeline (OPEN coastal trail at z in [14..30] to Pour Farm Cove!)
      if (i < 14 || i > 30) {
        if (Math.round((i + 42) / 14) % 3 === 2) addTree(pineTransforms, -36.5, i, 1.18); // v16 budget: thin far west treeline
      }
      // East treeline
      if (Math.round((i + 42) / 14) % 3 === 1) addTree(oakTransforms, 36.5, i, 1.18); // v16 budget: thin far east treeline
    }
  }

  // Hand-placed scenic courtyard & homestead shade oaks (frame spawn view beautifully!)
  const shadeOaks = [
    [-23.5, -18.5, 1.05], [-1.5, -21.5, 1.05], [6.5, -21.0, 1.05],
    [24.5, -18.0, 1.10], [27.0, 3.5, 1.05], [24.5, 14.5, 1.05],
    [21.5, 24.5, 1.05], [-27.5, 26.5, 1.08]
  ];
  for (const [x, z, sc] of shadeOaks) addTree(oakTransforms, x, z, sc);

  // Hand-placed tall pines behind farmhouse & barn for layered skyline depth
  const heroPines = [
    [-16.5, -21.0, 1.2], [-6.0, -21.5, 1.15], [3.5, -22.0, 1.22],
    [16.0, -22.5, 1.25], [27.0, -6.5, 1.15], [-28.5, 15.5, 1.18]
  ];
  for (const [x, z, sc] of heroPines) addTree(pineTransforms, x, z, sc);

  // Wooded Hogback Road corridor, Coastal Cove headlands & Aaron's Training Yard framing (reuses existing InstancedMeshes = 0 extra draw calls!)
  const overlandOakTransforms = [];
  const overlandPineTransforms = [];
  const addOverlandTree = (arr, x, z, sc = 1.12) => {
    arr.push({ x, z, rotY: ((x * 17 + z * 11) % 628) / 100, scale: sc });
    collision.addCircle(x, z, 0.72 * sc, 'tree_trunk');
  };
  const hogbackTrees = [
    // Flanking Hogback Road north-to-south (winding woods & rolling hills!)
    [1.5, 42, 1.18], [26.5, 41, 1.15], [4.5, 52, 1.22], [32.5, 52, 1.16],
    [10.0, 62, 1.14], [39.5, 62, 1.20], [13.5, 73, 1.18], [41.5, 74, 1.15],
    [6.5, 84, 1.22], [33.0, 86, 1.16], [1.0, 96, 1.15], [27.5, 98, 1.20],
    [-2.5, 105, 1.18], [22.0, 107, 1.14], [36.0, 46, 1.28], [44.0, 68, 1.25],
    [-6.0, 64, 1.25], [-4.0, 82, 1.22], [38.0, 92, 1.24],
    // Framing Aaron's Training Yard plateau
    [-12.5, 112, 1.18], [-12.0, 126, 1.22], [21.5, 114, 1.20], [21.0, 127, 1.16],
    [-6.0, 134, 1.22], [15.0, 134, 1.20],
    // Coastal Cove headlands (framing beach north & south)
    [-44.0, 8.0, 1.15], [-52.0, 5.0, 1.20], [-45.0, 39.0, 1.18], [-53.0, 42.0, 1.22],
    // Bracken Trail & Bracken Hollow woods (southwest past Aaron's Yard)
    [-12.0, 142, 1.20], [8.0, 145, 1.18], [-28.0, 154, 1.22], [-4.0, 158, 1.16],
    [-31.0, 168, 1.20], [-8.0, 174, 1.18], [-20.0, 180, 1.15], [-44.0, 182, 1.22],
    // Framing Shanlee's Animal Sanctuary meadow
    [-54.0, 194, 1.22], [-53.0, 208, 1.18], [-20.0, 196, 1.16], [-21.0, 210, 1.20],
    [-36.0, 214, 1.22],
    [10.0, 144, 1.18], [28.0, 146, 1.20], [16.0, 160, 1.22], [35.0, 162, 1.18],
    [20.0, 176, 1.16], [42.0, 178, 1.20], [16.0, 196, 1.18], [55.0, 196, 1.22],
    [24.0, 213, 1.16], [48.0, 214, 1.18], [58.0, 203, 1.20], [64.0, 222, 1.22]
  ];
  hogbackTrees.forEach(([x, z, sc], idx) => {
    addOverlandTree(idx % 2 === 0 ? overlandPineTransforms : overlandOakTransforms, x, z, sc);
  });

  // Timber Fences (Farmhouse garden accent + West Pasture enclosure + South Pond Fence)
  const fenceTransforms = [];
  const addFence = (x, z, rotY, tag = 'pasture_fence') => {
    fenceTransforms.push({ x, z, rotY, scale: 1.0 });
    const horiz = Math.abs(Math.sin(rotY)) < 0.5;
    collision.addBox(x, z, horiz ? 2.8 : 0.55, horiz ? 0.55 : 2.8, tag);
  };
  // West pasture north & south rails
  for (let x = -28.5; x <= -15.5; x += 2.2) {
    addFence(x, -3.0, 0);
    addFence(x, 10.0, 0);
  }
  // West pasture back rail
  for (let z = -1.8; z <= 8.8; z += 2.2) {
    addFence(-29.5, z, Math.PI / 2);
  }
  // West pasture front rail with wide open gate in center (1.5..5.5)
  addFence(-14.5, -1.2, Math.PI / 2);
  addFence(-14.5,  8.2, Math.PI / 2);

  // Scenic farmhouse garden rail (visible right at spawn on the left!)
  addFence(-15.5, -5.8, 0.2, 'garden_fence');
  addFence(-17.6, -6.3, 0.2, 'garden_fence');
  // Scenic courtyard-east paddock rail leading toward barn
  addFence(10.8, 1.6, -0.15, 'yard_fence');
  addFence(13.0, 1.9, -0.15, 'yard_fence');
  // South pasture fence line (where the Wooden Bucket rests!)
  for (let x = -12.5; x <= -1.5; x += 2.2) {
    addFence(x, 26.5, 0, 'south_fence');
  }

  // Mossy Boulders (pond shore + courtyard/path edges)
  const boulderTransforms = [
    { x: -22.2, z: 16.5, rotY: 0.4, scale: 1.25 },
    { x: -21.0, z: 22.8, rotY: 1.8, scale: 1.05 },
    { x: -13.0, z: 25.0, rotY: 2.5, scale: 0.92 },
    { x: -9.5,  z: 14.5, rotY: 0.9, scale: 0.85 },
    { x: -18.5, z: 11.8, rotY: 1.2, scale: 0.95 },
    { x: -6.8,  z: 6.2,  rotY: 1.5, scale: 0.72 },
    { x: 6.2,   z: 6.8,  rotY: 0.3, scale: 0.78 }
  ];
  const overlandBoulders = [
    { x: 11.2, z: 48.0, rotY: 0.7, scale: 1.1 },
    { x: 24.0, z: 65.5, rotY: 1.9, scale: 1.15 },
    { x: 34.5, z: 78.0, rotY: 0.4, scale: 1.2 },
    { x: 9.5,  z: 91.5, rotY: 2.3, scale: 1.05 },
    { x: -48.5, z: 33.0, rotY: 2.4, scale: 1.1 }
  ];
  for (const ob of overlandBoulders) boulderTransforms.push(ob);
  for (const b of boulderTransforms) collision.addCircle(b.x, b.z, 0.9 * b.scale, 'boulder');

  // Natural Bushes (framing farmhouse, well, courtyard, pond & fences!)
  const bushTransforms = [
    { x: -14.8, z: -7.2, rotY: 0.5, scale: 1.05 },
    { x: -3.2,  z: -12.6, rotY: 1.4, scale: 0.95 },
    { x: -2.2,  z: -8.6, rotY: 2.1, scale: 0.88 },
    { x: 9.6,   z: -1.8, rotY: 0.8, scale: 0.82 },
    { x: 9.8,   z: 2.6,  rotY: 1.7, scale: 0.95 },
    { x: -5.8,  z: 4.8,  rotY: 0.4, scale: 0.82 },
    { x: -22.5, z: 19.5, rotY: 0.2, scale: 1.1 },
    { x: -16.5, z: 25.8, rotY: 2.6, scale: 1.05 },
    { x: -9.8,  z: 18.8, rotY: 1.9, scale: 0.9 },
    { x: 20.8,  z: -5.2, rotY: 0.6, scale: 1.0 },
    { x: 3.5,   z: 8.8,  rotY: 1.1, scale: 0.95 },
    { x: -12.5, z: -2.5, rotY: 2.3, scale: 0.9 }
  ];

  // Hay Bales (behind & beside smoking barn!)
  const hayTransforms = [
    { x: 20.5, z: -12.2, rotY: 0.3, scale: 1.25 },
    { x: 22.2, z: -10.8, rotY: 1.1, scale: 1.15 },
    { x: 19.2, z: -13.6, rotY: 2.0, scale: 1.1 },
    { x: 16.5, z: -12.0, rotY: 0.7, scale: 1.05 },
    // West Pasture corral hay stack
    { x: -26.8, z: -0.6, rotY: 0.5, scale: 1.18 },
    { x: -27.4, z: 1.1,  rotY: 1.4, scale: 1.05 }
  ];
  for (const h of hayTransforms) collision.addCircle(h.x, h.z, 1.05, 'hay_bale');

  // Barrels & Crates (farmhouse porch + barn forecourt + cart)
  const barrelTransforms = [
    { x: -14.5, z: -9.5, rotY: 0.5, scale: 1.0 },
    { x: -3.2,  z: -6.8, rotY: 1.2, scale: 0.95 },
    { x: 15.2,  z: -2.8, rotY: 1.4, scale: 1.05 },
    { x: 19.6,  z: -10.5, rotY: 2.2, scale: 1.0 }
  ];
  for (const b of barrelTransforms) collision.addCircle(b.x, b.z, 0.95, 'barrel_cluster');

  // Woodpiles / Stumps (NO free axe! 100% canon!)
  const stumpTransforms = [
    { x: -16.8, z: -13.5, rotY: 0.8, scale: 1.05 },
    { x: 17.5,  z: -2.5,  rotY: 1.7, scale: 1.0 },
    { x: -2.2,  z: 14.5,  rotY: 2.5, scale: 0.95 }
  ];

  // Warm Courtyard Lantern Posts (with glowing golden halos!)
  const lanternTransforms = [
    { x: 3.4,  z: -0.4, rotY: 0.4, scale: 1.0 },
    { x: -4.8, z: -4.5, rotY: 0.8, scale: 1.0 },
    { x: 8.2,  z: -4.0, rotY: -0.5, scale: 1.0 },
    { x: -4.5, z: 12.2, rotY: 1.2, scale: 1.0 }
  ];

  // Rock clusters
  const rockClusterTransforms = [
    { x: -11.5, z: 22.8, rotY: 0.4, scale: 1.05 },
    { x: 13.5,  z: 8.5,  rotY: 1.8, scale: 1.0 },
    { x: -19.5, z: -9.0, rotY: 2.4, scale: 1.05 },
    { x: 4.5,   z: -9.5, rotY: 0.9, scale: 0.9 }
  ];

  const oakTints = [0xffffff, 0xf2f0d4, 0xe8e4be, 0xd8ebc4, 0xf6dfaa];
  const pineTints = [0xffffff, 0xe4f0da, 0xd6e8ce, 0xedf2dc];

  const instResults = await Promise.all([
    buildInstancedScenery('./assets/models/scenery/q_oak_3.glb', 7.8, oakTransforms, false, oakTints),
    buildInstancedScenery('./assets/models/scenery/q_pine_1.glb', 9.8, pineTransforms, false, pineTints),
    buildInstancedScenery('./assets/models/scenery/q_oak_3.glb', 7.8, overlandOakTransforms, false, oakTints),
    buildInstancedScenery('./assets/models/scenery/q_pine_1.glb', 9.8, overlandPineTransforms, false, pineTints),
    buildInstancedScenery('./assets/models/scenery/q_autumn_1.glb', 6.4, [
      { x: -26.5, z: -21.5, rotY: 0.5, scale: 0.92 },
      { x: 2.5,   z: -23.5, rotY: 1.7, scale: 0.90 },
      { x: 25.5,  z: -20.5, rotY: 2.3, scale: 0.95 },
      { x: -28.0, z: 14.5,  rotY: 0.9, scale: 0.92 },
      { x: 26.0,  z: 18.0,  rotY: 1.4, scale: 0.92 }
    ], true),
    buildInstancedScenery('./assets/models/scenery/timber_fence.glb', 1.38, fenceTransforms, true),
    buildInstancedScenery('./assets/models/scenery/mossy_boulder.glb', 1.55, boulderTransforms, true),
    buildInstancedScenery('./assets/models/scenery/natural_bush.glb', 1.35, bushTransforms, true),
    buildInstancedScenery('./assets/models/scenery/q_hay.glb', 1.45, hayTransforms, true),
    buildInstancedScenery('./assets/models/scenery/barrel_crate_cluster.glb', 1.35, barrelTransforms, true),
    buildInstancedScenery('./assets/models/scenery/tree_stump_logs.glb', 0.95, stumpTransforms, true),
    buildInstancedScenery('./assets/models/scenery/lantern_post.glb', 3.15, lanternTransforms, true),
    buildInstancedScenery('./assets/models/scenery/mossy_rock_cluster.glb', 1.25, rockClusterTransforms, true)
  ]);
  const overlandTreeGroup = new THREE.Group();
  overlandTreeGroup.visible = false;
  scene.add(overlandTreeGroup);
  instResults.forEach((inst, idx) => {
    if (!inst) return;
    if (idx === 2 || idx === 3) overlandTreeGroup.add(inst);
    else scene.add(inst);
  });

  // Warm lantern glow halos (sprites)
  const glowTex = createGlowSpriteTex('rgba(255, 240, 185, 0.95)', 'rgba(255, 175, 70, 0.42)');
  // All lantern halos share one THREE.Points (1 draw call instead of one sprite per lantern).
  const haloPos = new Float32Array(lanternTransforms.length * 3);
  lanternTransforms.forEach((lt, i) => { haloPos[i * 3] = lt.x; haloPos[i * 3 + 1] = getTerrainHeight(lt.x, lt.z) + 2.75; haloPos[i * 3 + 2] = lt.z; });
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
  const haloPts = new THREE.Points(haloGeo, new THREE.PointsMaterial({
    map: glowTex, size: 1.65, sizeAttenuation: true, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.78
  }));
  scene.add(haloPts);
  const lanternHalos = [haloPts];

  // 7. SWAYING 3D GRASS TUFTS, WILDFLOWERS, REEDS & GOLDEN DUST MOTES (4 draw calls total!)
  const avoidZones = [
    { x: LANDMARKS.farmhouse.x, z: LANDMARKS.farmhouse.z, r: 6.5 },
    { x: LANDMARKS.barn.x, z: LANDMARKS.barn.z, r: 6.8 },
    { x: LANDMARKS.pond.x, z: LANDMARKS.pond.z, r: LANDMARKS.pond.r + 0.9 },
    { x: LANDMARKS.well.x, z: LANDMARKS.well.z, r: 3.4 },
    { x: 0.5, z: 1.5, r: 4.8 }, // Courtyard cobblestone center
    { x: -7.0, z: -5.2, r: 4.6 }, // Farmhouse porch stone
    { x: -3.5, z: -1.8, r: 2.8 }  // Cobble walkway
  ];
  scene.add(createInstancedGrass(shaderUniforms, avoidZones));
  scene.add(createWildflowers(avoidZones));
  scene.add(createPondReeds());

  // 7b. LIVED-IN AREA DETAILS (Lily Pads & Lotus, Porch Flowerbeds, Water Troughs, Mossy Kerbs)
  // Floating Lily Pads + Lotus Blossoms on Farm Pond (2 instanced draw calls)
  {
    const lRand = mulberry32(4242);
    const padGeo = new THREE.CircleGeometry(0.42, 12, 0.25, Math.PI * 1.84);
    padGeo.rotateX(-Math.PI / 2);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x3b7a36, roughness: 0.65, side: THREE.DoubleSide });
    const padCount = 16;
    const pads = new THREE.InstancedMesh(padGeo, padMat, padCount);
    const lotusGeo = new THREE.ConeGeometry(0.11, 0.14, 6);
    const lotusMat = new THREE.MeshStandardMaterial({ color: 0xfbe3e8, emissive: 0x331820, roughness: 0.5 });
    const lotuses = new THREE.InstancedMesh(lotusGeo, lotusMat, 6);
    const dObj = new THREE.Object3D();
    for (let i = 0; i < padCount; i++) {
      const ang = lRand() * Math.PI * 2;
      const r = 1.6 + lRand() * (LANDMARKS.pond.r - 2.3);
      const px = LANDMARKS.pond.x + Math.cos(ang) * r;
      const pz = LANDMARKS.pond.z + Math.sin(ang) * r;
      const sc = 0.72 + lRand() * 0.65;
      dObj.position.set(px, 0.04, pz);
      dObj.rotation.set(0, lRand() * Math.PI * 2, 0);
      dObj.scale.set(sc, 1, sc);
      dObj.updateMatrix();
      pads.setMatrixAt(i, dObj.matrix);
      if (i < 6) {
        dObj.position.set(px, 0.11, pz);
        dObj.scale.set(1, 1, 1);
        dObj.updateMatrix();
        lotuses.setMatrixAt(i, dObj.matrix);
      }
    }
    pads.instanceMatrix.needsUpdate = true;
    lotuses.instanceMatrix.needsUpdate = true;
    scene.add(pads, lotuses);
  }

  // Farmhouse Porch Flowerbeds & Herb Planters (2 instanced draw calls)
  {
    const boxGeo = new THREE.BoxGeometry(1.35, 0.36, 0.55);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x6b4628, roughness: 0.88 });
    const planterSpots = [
      { x: -11.4, z: -5.3, rotY: 0.0 },
      { x: -5.0,  z: -5.3, rotY: 0.0 },
      { x: -13.4, z: -6.8, rotY: Math.PI / 2 }
    ];
    const planters = new THREE.InstancedMesh(boxGeo, boxMat, planterSpots.length);
    planters.castShadow = true;
    planters.receiveShadow = true;
    const bloomGeo = new THREE.DodecahedronGeometry(0.14, 0);
    const bloomMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
    const blooms = new THREE.InstancedMesh(bloomGeo, bloomMat, planterSpots.length * 7);
    const bColors = [new THREE.Color(0xf4c44e), new THREE.Color(0xe9705b), new THREE.Color(0xd7a8ff), new THREE.Color(0x63a645)];
    const dObj = new THREE.Object3D();
    let bi = 0;
    for (let i = 0; i < planterSpots.length; i++) {
      const p = planterSpots[i];
      dObj.position.set(p.x, 0.18, p.z);
      dObj.rotation.set(0, p.rotY, 0);
      dObj.scale.set(1, 1, 1);
      dObj.updateMatrix();
      planters.setMatrixAt(i, dObj.matrix);
      for (let j = 0; j < 7; j++) {
        const ox = ((j - 3) * 0.17);
        const oz = ((j % 2) - 0.5) * 0.18;
        const rx = ox * Math.cos(p.rotY) - oz * Math.sin(p.rotY);
        const rz = ox * Math.sin(p.rotY) + oz * Math.cos(p.rotY);
        dObj.position.set(p.x + rx, 0.42 + (j % 3) * 0.05, p.z + rz);
        dObj.scale.setScalar(0.85 + (j % 3) * 0.2);
        dObj.updateMatrix();
        blooms.setMatrixAt(bi, dObj.matrix);
        blooms.setColorAt(bi, bColors[j % bColors.length]);
        bi++;
      }
    }
    planters.instanceMatrix.needsUpdate = true;
    blooms.instanceMatrix.needsUpdate = true;
    if (blooms.instanceColor) blooms.instanceColor.needsUpdate = true;
    scene.add(planters, blooms);
  }

  // Rustic Wooden Water Troughs (1 in West Pasture for Cow, 1 near Stone Well) (2 instanced draw calls)
  {
    const troughGeo = new THREE.BoxGeometry(1.9, 0.52, 0.85);
    const troughMat = new THREE.MeshStandardMaterial({ color: 0x5f4228, roughness: 0.9 });
    const watGeo = new THREE.PlaneGeometry(1.66, 0.64);
    watGeo.rotateX(-Math.PI / 2);
    const watMat = new THREE.MeshStandardMaterial({ color: 0x3b8fb8, roughness: 0.18, metalness: 0.1 });
    const troughSpots = [
      { x: -17.0, z: 7.4, rotY: 0.15 },  // West Pasture
      { x: 7.4,   z: 0.6, rotY: -0.35 }  // Beside Stone Well
    ];
    const troughs = new THREE.InstancedMesh(troughGeo, troughMat, troughSpots.length);
    troughs.castShadow = true;
    troughs.receiveShadow = true;
    const waters = new THREE.InstancedMesh(watGeo, watMat, troughSpots.length);
    const dObj = new THREE.Object3D();
    for (let i = 0; i < troughSpots.length; i++) {
      const t = troughSpots[i];
      dObj.position.set(t.x, 0.26, t.z);
      dObj.rotation.set(0, t.rotY, 0);
      dObj.scale.set(1, 1, 1);
      dObj.updateMatrix();
      troughs.setMatrixAt(i, dObj.matrix);
      dObj.position.set(t.x, 0.53, t.z);
      dObj.updateMatrix();
      waters.setMatrixAt(i, dObj.matrix);
      collision.addBox(t.x, t.z, 2.0, 0.95, 'water_trough');
    }
    troughs.instanceMatrix.needsUpdate = true;
    waters.instanceMatrix.needsUpdate = true;
    scene.add(troughs, waters);
  }

  // Mossy Cobble Kerb Stones framing courtyard & well plaza (1 instanced draw call)
  {
    const kerbGeo = new THREE.BoxGeometry(0.68, 0.18, 0.34);
    const kerbMat = new THREE.MeshStandardMaterial({ color: 0x7c7b72, roughness: 0.92 });
    const kerbPts = [];
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      // Leave walking openings toward house, barn & south trail
      if (Math.abs(ang - 1.2) < 0.45 || Math.abs(ang - 3.6) < 0.55 || Math.abs(ang - 5.2) < 0.5) continue;
      kerbPts.push({ x: 0.6 + Math.cos(ang) * 5.8, z: 0.8 + Math.sin(ang) * 5.8, rotY: -ang + Math.PI / 2 });
    }
    const kerbs = new THREE.InstancedMesh(kerbGeo, kerbMat, kerbPts.length);
    kerbs.receiveShadow = true;
    const dObj = new THREE.Object3D();
    for (let i = 0; i < kerbPts.length; i++) {
      const k = kerbPts[i];
      dObj.position.set(k.x, 0.08, k.z);
      dObj.rotation.set(0, k.rotY, 0);
      dObj.scale.set(1, 1, 1);
      dObj.updateMatrix();
      kerbs.setMatrixAt(i, dObj.matrix);
    }
    kerbs.instanceMatrix.needsUpdate = true;
    scene.add(kerbs);
  }

  // Sunlit golden floating dust motes (1 draw call!)
  const moteCount = 90;
  const motePos = new Float32Array(moteCount * 3);
  const motePhase = new Float32Array(moteCount);
  const mRand = mulberry32(1337);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3]     = (mRand() - 0.5) * 44;
    motePos[i * 3 + 1] = 0.6 + mRand() * 4.5;
    motePos[i * 3 + 2] = (mRand() - 0.5) * 44;
    motePhase[i] = mRand() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffe6a3,
    map: glowTex,
    size: 0.32,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const dustMotes = new THREE.Points(moteGeo, moteMat);
  scene.add(dustMotes);

  // 8. LIVING CANON NPCS (Ed, Leslie, Mel, Lucy [GWP], Maggie [Aussiedoodle])
  const npcWaypoints = {
    ed: [
      { x: -5.4, z: -3.6 },
      { x: -4.2, z: -2.6 },
      { x: -6.0, z: -2.5 },
      { x: -5.2, z: -3.8 }
    ],
    leslie: [
      { x: -11.2, z: -3.3 },
      { x: -12.3, z: -2.2 },
      { x: -10.3, z: -3.4 }
    ],
    mel: [
      { x: -2.8, z: -1.4 },
      { x: -1.2, z: -0.2 },
      { x: -4.2, z: -1.9 },
      { x: -2.2, z: 1.2 }
    ],
    lucy: [
      { x: -10.8, z: -2.0 },
      { x: -12.0, z: -1.4 },
      { x: -9.8,  z: -1.8 },
      { x: -11.4, z: -2.8 }
    ],
    maggie: [
      { x: -5.2, z: 4.2 },
      { x: -6.6, z: 2.8 },
      { x: -3.8, z: 5.1 },
      { x: -5.8, z: 5.4 }
    ]
  };

  function smoothYaw(cur, target, rate) {
    let d = target - cur;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return cur + d * Math.min(1, rate);
  }

  function switchAction(entity, clipName, fade = 0.22) {
    const next = entity.actions[clipName] || entity.actions.idle || Object.values(entity.actions)[0];
    if (!next || next === entity.activeAction) return;
    next.enabled = true;
    next.setEffectiveWeight(1);
    if (entity.activeAction) entity.activeAction.fadeOut(fade);
    next.reset().fadeIn(fade).play();
    entity.activeAction = next;
    entity.activeClip = clipName;
  }

  // Build Pour Farm Cove, Hogback Trailhead & Aaron's Training Yard + Canon Chapter 1 Trail Enemies
  const overland = buildOverlandZones(scene, collision, getTerrainHeight, breakables);
  const enemies = await createEnemySystem(scene, collision, getTerrainHeight, loadGLTF, normalizeModel, breakables);
  const companions = await createCompanionSystem(scene, loadGLTF, normalizeModel, getWalkHeight);
  const village = buildVillageAndRavine(scene, collision, getTerrainHeight);
  const murphy = createMurphySystem(scene, getTerrainHeight, loadGLTF);
  const hawk = createHawkSystem(scene, getTerrainHeight, loadGLTF);
  doors.village_store = village.doors.village_store;
  doors.village_smithy = village.doors.village_smithy;
  interactables.push(
    { id: 'village_store_door', type: 'door', doorId: 'village_store', label: 'Open Trading Post Door', x: village.doors.village_store.doorWorld.x, z: village.doors.village_store.doorWorld.z, radius: 3.2 },
    { id: 'village_smithy_door', type: 'door', doorId: 'village_smithy', label: 'Open Smithy Door', x: village.doors.village_smithy.doorWorld.x, z: village.doors.village_smithy.doorWorld.z, radius: 3.2 },
    { id: 'murphy_barricade', type: 'murphy_barricade', label: 'Clear Barricade (Rescue Murphy)', x: LANDMARKS.murphyBarricade.x, z: LANDMARKS.murphyBarricade.z, radius: 4.0 },
    { id: 'hawk_snare', type: 'hawk_snare', label: '🦅 Cut Snare (Rescue The Hawk)', x: LANDMARKS.eagleRidgePeak.x, z: LANDMARKS.eagleRidgePeak.z, radius: 4.0 },
    ...HAWK_SECRETS.map(sec => ({ id: 'secret_' + sec.id, type: 'hawk_secret', secret: sec, label: 'Open ' + sec.name, x: sec.x, z: sec.z, radius: 3.4 }))
  );
  interactables.push({
    id: 'maggie_cage',
    type: 'maggie_cage',
    label: 'Inspect Padlocked Crate (Maggie)',
    x: LANDMARKS.maggieCage.x,
    z: LANDMARKS.maggieCage.z,
    radius: 3.8
  });
  // Wild Orchard Apple basket near Ridgeback Ravine entrance (for Murphy's Farm Apple trust quest!)
  if (LANDMARKS.ravineApple) {
    const ra = LANDMARKS.ravineApple;
    const raGrp = new THREE.Group();
    raGrp.position.set(ra.x, getTerrainHeight(ra.x, ra.z), ra.z);
    const bask = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.28, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9 })
    );
    bask.position.y = 0.14;
    raGrp.add(bask);
    const appMat = new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.45 });
    for (const [ax, ay, az] of [[0, 0.30, 0], [0.14, 0.28, 0.08], [-0.13, 0.28, 0.09], [0.02, 0.28, -0.14]]) {
      const ap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), appMat);
      ap.position.set(ax, ay, az);
      raGrp.add(ap);
    }
    scene.add(raGrp);
    interactables.push({
      id: 'pickup_ravine_apple',
      type: 'pickup',
      itemId: 'farm_apple',
      label: 'Pick Wild Farm Apple',
      x: ra.x,
      z: ra.z,
      radius: 3.2,
      mesh: raGrp,
      collected: false
    });
  }

  const npcGltfs = await Promise.all(POUR_FARM_NPCS.map(n => loadGLTF(n.model)));
  for (let i = 0; i < POUR_FARM_NPCS.length; i++) {
    const def = POUR_FARM_NPCS[i];
    const gltf = npcGltfs[i];
    const cloned = SkeletonUtils.clone(gltf.scene);
    const wrapped = normalizeModel(cloned, def.height);
    const npcBaseY = getTerrainHeight(def.x, def.z) + (def.indoorFloorY || 0);
    wrapped.position.set(def.x, npcBaseY, def.z);
    wrapped.rotation.y = def.yaw;
    scene.add(wrapped);

    const isHuman = !def.isDog;
    let actions = {};
    let mixer = null;
    let rig = null;
    if (isHuman) {
      const animSetup = setupHumanoidAnimation(cloned, gltf.animations);
      mixer = animSetup.mixer;
      actions = animSetup.actions;
      rig = animSetup.bones;
      animatedMixers.push(mixer);
    } else if (gltf.animations && gltf.animations.length) {
      mixer = new THREE.AnimationMixer(cloned);
      for (const clip of gltf.animations) {
        actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
      }
      animatedMixers.push(mixer);
    }
    const inter = {
      id: 'npc_' + def.id,
      type: 'npc',
      npcId: def.id,
      isDog: !!def.isDog,
      label: def.name,
      x: def.x,
      z: def.z,
      radius: def.isDog ? 1.8 : (def.stationary ? 3.8 : 2.8)
    };
    interactables.push(inter);

    const entity = {
      def,
      isHuman,
      root: wrapped,
      cloned,
      rig,
      mixer,
      actions,
      activeAction: null,
      activeClip: 'idle',
      idleWeight: 1.0,
      phase: i * 1.55,
      waypoints: npcWaypoints[def.id] || [{ x: def.x, z: def.z }],
      wpIdx: (npcWaypoints[def.id] && npcWaypoints[def.id].length > 1) ? 1 : 0,
      mode: 'walk', // start lively so players immediately see life in Pour Farm!
      timer: 0.4 + i * 0.6,
      speed: def.isDog ? 1.95 : 1.42,
      inter
    };
    const startClip = isHuman ? (actions.walk ? 'walk' : 'idle') : 'idle';
    if (actions[startClip]) {
      actions[startClip].play();
      entity.activeAction = actions[startClip];
      entity.activeClip = startClip;
      entity.idleWeight = startClip === 'idle' ? 1 : 0;
    }
    npcObjects.push(entity);
  }

  // 9. LIVING PASTURE ANIMALS (1 Cow + 3 Chickens in West Pasture with REAL skeletal clips!)
  const [cowGltf, chickenGltf] = await Promise.all([
    loadGLTF('./assets/animals/cow.glb'),
    loadGLTF('./assets/animals/chicken.glb')
  ]);

  // Cow with Walk / Eating / Idle_Headlow / Idle
  {
    const cowCloned = SkeletonUtils.clone(cowGltf.scene);
    const cowWrap = normalizeModel(cowCloned, 1.55);
    cowWrap.position.set(-22.5, 0, 3.0);
    cowWrap.rotation.y = 0.8;
    scene.add(cowWrap);

    const mixer = new THREE.AnimationMixer(cowCloned);
    const actions = {};
    for (const clip of cowGltf.animations || []) {
      actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
    }
    animatedMixers.push(mixer);
    const cowEntity = {
      id: 'cow',
      kind: 'cow',
      mesh: cowWrap,
      mixer,
      actions,
      activeAction: null,
      activeClip: 'walk',
      waypoints: [
        { x: -22.5, z: 3.0 },
        { x: -19.2, z: 4.8 },
        { x: -24.8, z: 6.2 },
        { x: -24.2, z: 1.0 }
      ],
      wpIdx: 1,
      mode: 'walk',
      timer: 0,
      speed: 1.05,
      phase: 0.3
    };
    const initClip = actions.walk ? 'walk' : (actions.eating ? 'eating' : 'idle');
    if (actions[initClip]) {
      actions[initClip].play();
      cowEntity.activeAction = actions[initClip];
      cowEntity.activeClip = initClip;
    }
    animalEntities.push(cowEntity);
  }

  // 3 Chickens with Run / Idle_Peck / Idle
  const chickenDefs = [
    { id: 'chicken_1', wps: [{ x: -19.2, z: 1.5 }, { x: -17.4, z: 3.2 }, { x: -20.5, z: 0.4 }], phase: 0.5 },
    { id: 'chicken_2', wps: [{ x: -20.8, z: 6.2 }, { x: -18.8, z: 7.5 }, { x: -22.6, z: 7.0 }], phase: 2.1 },
    { id: 'chicken_3', wps: [{ x: -24.5, z: 5.5 }, { x: -22.8, z: 4.1 }, { x: -25.8, z: 3.6 }], phase: 4.0 }
  ];
  for (let i = 0; i < chickenDefs.length; i++) {
    const cd = chickenDefs[i];
    const chCloned = SkeletonUtils.clone(chickenGltf.scene);
    const chWrap = normalizeModel(chCloned, 0.56);
    chWrap.position.set(cd.wps[0].x, 0, cd.wps[0].z);
    scene.add(chWrap);

    const mixer = new THREE.AnimationMixer(chCloned);
    const actions = {};
    for (const clip of chickenGltf.animations || []) {
      actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
    }
    animatedMixers.push(mixer);
    const chEntity = {
      id: cd.id,
      kind: 'chicken',
      mesh: chWrap,
      mixer,
      actions,
      activeAction: null,
      activeClip: 'run',
      waypoints: cd.wps,
      wpIdx: 1,
      mode: i % 2 === 0 ? 'walk' : 'peck',
      timer: 1.4 + i * 0.7,
      speed: 1.65,
      phase: cd.phase
    };
    const initClip = chEntity.mode === 'walk'
      ? (actions.run ? 'run' : 'idle')
      : (actions.idle_peck ? 'idle_peck' : 'idle');
    if (actions[initClip]) {
      actions[initClip].play();
      chEntity.activeAction = actions[initClip];
      chEntity.activeClip = initClip;
    }
    animalEntities.push(chEntity);
  }

  // 10. SQUIRE-ONLY GROUND HELPER RINGS (Strictly hidden on Normal & Hero!)
  const squireRingsGroup = new THREE.Group();
  const bucketRing = createSquireRing(1.2, 0xf7d358);
  bucketRing.position.set(LANDMARKS.bucket.x, 0.06, LANDMARKS.bucket.z);
  const ropeRing = createSquireRing(1.2, 0xf7d358);
  ropeRing.position.set(LANDMARKS.rope.x, 0.06, LANDMARKS.rope.z);
  const wellRing = createSquireRing(2.35, 0x67d8ff);
  wellRing.position.set(LANDMARKS.well.x, 0.06, LANDMARKS.well.z);
  const barnRing = createSquireRing(2.75, 0xff8c42);
  barnRing.position.set(LANDMARKS.barn.interactX, 0.06, LANDMARKS.barn.interactZ);
  squireRingsGroup.add(bucketRing, ropeRing, wellRing, barnRing);
  squireRingsGroup.visible = false;
  scene.add(squireRingsGroup);

  function getLivingStates() {
    const out = {};
    for (const n of npcObjects) {
      out[n.def.id] = {
        x: +n.root.position.x.toFixed(3),
        z: +n.root.position.z.toFixed(3),
        yaw: +n.root.rotation.y.toFixed(3),
        mode: n.mode,
        clip: n.activeClip
      };
    }
    for (const a of animalEntities) {
      out[a.id] = {
        x: +a.mesh.position.x.toFixed(3),
        z: +a.mesh.position.z.toFixed(3),
        yaw: +a.mesh.rotation.y.toFixed(3),
        mode: a.mode,
        clip: a.activeClip
      };
    }
    return out;
  }

  function update(dt, elapsed, questState, isSquire, heroPos = null, talkingNpcId = null, npcPosOut = null, companionId = null, onHeroHit = null, cam) {
    if (heroPos) {
      overlandTreeGroup.visible = heroPos.z > 14 || heroPos.x < -22;
    }
    overland.update(dt, elapsed, heroPos);
    village.update(dt, heroPos);
    enemies.update(dt, elapsed, heroPos, isSquire, onHeroHit, cam);
    // 0. Openable doors + automatic roof cutaway
    farmhouseDoor.update(dt, elapsed, heroPos);
    barnDoor.update(dt, elapsed, heroPos, questState.barnSaved);
    shaderUniforms.uTime.value = elapsed;

    // 1. Advance all character & animal AnimationMixers
    for (const mx of animatedMixers) mx.update(dt);

    // 2. Living NPCs (Ed, Leslie, Mel, Rowdy)
    for (const n of npcObjects) {
      const pos = n.root.position;
      const distHero = heroPos ? Math.hypot(heroPos.x - pos.x, heroPos.z - pos.z) : 99;
      if (heroPos && distHero > 64) { n.root.visible = false; continue; }
      n.root.visible = true;
      const isTalking = talkingNpcId === n.def.id;

      if (n.isHuman && n.def.stationary) {
        n.root.visible = !heroPos || distHero < 64;
        pos.x = n.def.x;
        pos.z = n.def.z;
        pos.y = getTerrainHeight(n.def.x, n.def.z) + (n.def.indoorFloorY || 0);
        switchAction(n, 'idle', 0.25);
        const targetYaw = (heroPos && distHero < 7.5) ? Math.atan2(heroPos.x - pos.x, heroPos.z - pos.z) : n.def.yaw;
        n.root.rotation.y = smoothYaw(n.root.rotation.y, targetYaw, dt * 5.0);
        n.idleWeight = 1.0;
      } else if (n.isHuman) {
        // Humanoid NPCs pause & smoothly turn to face Hero when close or talking
        if (isTalking || distHero < 3.6) {
          n.mode = 'greet';
          switchAction(n, 'idle', 0.2);
          if (heroPos) {
            const faceYaw = Math.atan2(heroPos.x - pos.x, heroPos.z - pos.z);
            n.root.rotation.y = smoothYaw(n.root.rotation.y, faceYaw, dt * 6.5);
          }
        } else {
          if (n.mode === 'greet') {
            n.mode = 'idle';
            n.timer = 1.6;
          }
          if (n.mode === 'idle') {
            switchAction(n, 'idle', 0.22);
            n.timer -= dt;
            if (n.timer <= 0) {
              n.wpIdx = (n.wpIdx + 1) % n.waypoints.length;
              n.mode = 'walk';
            }
          } else {
            const wp = n.waypoints[n.wpIdx];
            const dx = wp.x - pos.x;
            const dz = wp.z - pos.z;
            const d = Math.hypot(dx, dz);
            if (d < 0.25) {
              n.mode = 'idle';
              n.timer = 2.6 + ((n.wpIdx * 1.3 + n.phase) % 2.4);
              switchAction(n, 'idle', 0.22);
            } else {
              switchAction(n, 'walk', 0.2);
              const step = Math.min(d, n.speed * dt);
              pos.x += (dx / d) * step;
              pos.z += (dz / d) * step;
              n.root.rotation.y = smoothYaw(n.root.rotation.y, Math.atan2(dx, dz), dt * 6.0);
            }
          }
        }

        n.idleWeight = n.activeClip === 'idle' ? 1.0 : 0.0;
      } else {
        // Farm Dogs: Lucy (GWP, stays calmly by Farmhouse porch/yard) & Maggie (Aussiedoodle, optional companion!)
        const isCompanion = !!n.def.canFollow && companionId === n.def.id;
        let tx = n.waypoints[n.wpIdx].x;
        let tz = n.waypoints[n.wpIdx].z;
        let followingHero = false;

        if (isCompanion && !isTalking && heroPos) {
          if (distHero > 4.6) {
            // Keep a polite 3.8m heel distance behind/beside the hero — never crowd or block commands!
            const ang = Math.atan2(pos.z - heroPos.z, pos.x - heroPos.x);
            tx = heroPos.x + Math.cos(ang) * 3.8;
            tz = heroPos.z + Math.sin(ang) * 3.8;
            followingHero = true;
            n.mode = 'trot';
          } else {
            // Already within polite 3.5m-4.8m companion zone: relax calmly!
            n.mode = 'idle';
            n.timer = 1.2;
          }
        }

        if (isTalking) {
          n.mode = 'idle';
          if (heroPos) {
            n.root.rotation.y = smoothYaw(n.root.rotation.y, Math.atan2(heroPos.x - pos.x, heroPos.z - pos.z), dt * 6.5);
          }
          pos.y = 0;
          n.root.rotation.z = Math.sin(elapsed * 4.5 + n.phase) * 0.025;
          n.root.scale.y = 1 + Math.sin(elapsed * 3.2 + n.phase) * 0.018;
        } else if (n.mode === 'idle') {
          n.timer -= dt;
          pos.y = 0;
          n.root.rotation.z = Math.sin(elapsed * 2.8 + n.phase) * 0.014;
          n.root.scale.y = 1 + Math.sin(elapsed * 2.6 + n.phase) * 0.016;
          if (isCompanion && heroPos && distHero < 3.0) {
            // Politely face hero from a respectful distance
            n.root.rotation.y = smoothYaw(n.root.rotation.y, Math.atan2(heroPos.x - pos.x, heroPos.z - pos.z), dt * 4.0);
          }
          if (!isCompanion && n.timer <= 0) {
            n.wpIdx = (n.wpIdx + 1) % n.waypoints.length;
            n.mode = 'trot';
          }
        } else {
          const dx = tx - pos.x;
          const dz = tz - pos.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.35 || (isCompanion && heroPos && distHero <= 3.7)) {
            n.mode = 'idle';
            n.timer = 2.6 + (n.wpIdx % 3) * 1.1;
            pos.y = 0;
            n.root.rotation.z = 0;
            n.root.scale.y = 1;
          } else {
            const spd = followingHero ? 3.2 : n.speed;
            const step = Math.min(d, spd * dt);
            const resolved = collision.resolve(pos.x + (dx / d) * step, pos.z + (dz / d) * step, 0.42);
            // Never step closer than 2.8m to hero even when trotting
            const nextDistHero = heroPos ? Math.hypot(resolved.x - heroPos.x, resolved.z - heroPos.z) : 99;
            if (!isCompanion || nextDistHero >= 2.8 || nextDistHero > distHero) {
              pos.x = resolved.x;
              pos.z = resolved.z;
            }
            n.root.rotation.y = smoothYaw(n.root.rotation.y, Math.atan2(dx, dz), dt * 7.5);
            pos.y = Math.abs(Math.sin(elapsed * 8.5 + n.phase)) * 0.045;
            n.root.rotation.z = Math.sin(elapsed * 8.5 + n.phase) * 0.032;
            n.root.scale.y = 1;
          }
        }
      }

      // Sync interactable & live minimap position
      n.inter.x = pos.x;
      n.inter.z = pos.z;
      if (npcPosOut) npcPosOut[n.def.id] = { x: pos.x, z: pos.z };
    }

    // 3. Living West Pasture Animals (Cow + 3 Chickens with real skeletal animations!)
    for (const a of animalEntities) {
      const pos = a.mesh.position;
      if (a.mode === 'walk') {
        const wp = a.waypoints[a.wpIdx];
        const dx = wp.x - pos.x;
        const dz = wp.z - pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.3) {
          a.mode = a.kind === 'cow' ? 'graze' : 'peck';
          a.timer = a.kind === 'cow' ? (3.5 + (a.wpIdx % 3) * 1.1) : (1.8 + (a.wpIdx % 3) * 0.8);
          if (a.kind === 'cow') {
            const grazeClip = (a.wpIdx % 2 === 0 && a.actions.eating) ? 'eating' : (a.actions.idle_headlow ? 'idle_headlow' : 'idle');
            switchAction(a, grazeClip, 0.3);
          } else {
            switchAction(a, a.actions.idle_peck ? 'idle_peck' : 'idle', 0.2);
          }
        } else {
          switchAction(a, a.kind === 'cow' ? 'walk' : 'run', 0.22);
          const step = Math.min(d, a.speed * dt);
          pos.x += (dx / d) * step;
          pos.z += (dz / d) * step;
          a.mesh.rotation.y = smoothYaw(a.mesh.rotation.y, Math.atan2(dx, dz), dt * 5.0);
        }
      } else {
        a.timer -= dt;
        if (a.timer <= 0) {
          a.wpIdx = (a.wpIdx + 1) % a.waypoints.length;
          a.mode = 'walk';
          switchAction(a, a.kind === 'cow' ? 'walk' : 'run', 0.25);
        }
      }
    }

    breakables.update(dt);

    // Pond gentle shimmer rotation
    pondMesh.rotation.z = Math.sin(elapsed * 0.35) * 0.06;

    // Lantern soft flicker
    for (let i = 0; i < lanternHalos.length; i++) {
      lanternHalos[i].material.opacity = 0.72 + Math.sin(elapsed * 5.2) * 0.08;
    }

    // Farmhouse chimney smoke
    chimneyParticles.forEach((m, i) => {
      const p = (m.userData.phase + elapsed * m.userData.speed) % 1.0;
      _puffDummy.position.set(
        LANDMARKS.farmhouse.x - 1.6 + Math.sin(elapsed * 0.7 + p * 4) * 0.5 + p * 1.4,
        6.9 + p * 4.8,
        LANDMARKS.farmhouse.z - 0.6 - p * 0.8
      );
      const s = (0.55 + p * 1.4) * Math.max(0.05, 1 - p * 0.85);
      _puffDummy.scale.setScalar(s);
      _puffDummy.updateMatrix();
      chimneyInst.setMatrixAt(i, _puffDummy.matrix);
    });
    chimneyInst.instanceMatrix.needsUpdate = true;

    // Golden floating sunlit dust motes
    const mp = dustMotes.geometry.attributes.position;
    for (let i = 0; i < moteCount; i++) {
      const y = mp.getY(i) + Math.sin(elapsed * 0.9 + motePhase[i]) * dt * 0.12;
      mp.setY(i, y);
    }
    mp.needsUpdate = true;

    // Barn smoke plume + flickering firelight (clears smoothly when barn is doused!)
    smokeGroup.visible = !questState.barnSaved;
    if (!questState.barnSaved) {
      barnFireLight.intensity = 4.6 + Math.sin(elapsed * 13.5) * 1.1 + Math.cos(elapsed * 7.2) * 0.5;
      for (const m of smokeParticles) {
        const u = m.userData;
        const p = (u.phase + elapsed * u.speed) % 1.0;
        _puffDummy.position.set(
          LANDMARKS.barn.x - 2.4 + u.ox * 0.8 + Math.sin(elapsed * 1.5 + u.phase * 10) * 0.45 - p * 1.4,
          (u.isEmber ? 2.4 : 3.2) + p * (u.isEmber ? 4.2 : 6.8),
          LANDMARKS.barn.z + 1.6 + u.oz * 0.8 - p * 0.8
        );
        const s = (u.isEmber ? (0.16 + (1 - p) * 0.24) : (0.62 + p * 1.65)) * Math.max(0.05, 1 - p * 0.8);
        _puffDummy.scale.setScalar(s);
        _puffDummy.updateMatrix();
        (u.isEmber ? barnEmberInst : barnSmokeInst).setMatrixAt(u.idx, _puffDummy.matrix);
      }
      barnSmokeInst.instanceMatrix.needsUpdate = true;
      barnEmberInst.instanceMatrix.needsUpdate = true;
    }

    // Squire-only helper rings (strictly OFF on Normal and Hero!)
    squireRingsGroup.visible = !!isSquire;
    if (isSquire) {
      bucketRing.visible = !bucketInteract.collected;
      ropeRing.visible = !ropeInteract.collected;
      wellRing.visible = !questState.barnSaved;
      barnRing.visible = !questState.barnSaved;
      const pulse = 1 + Math.sin(elapsed * 3.5) * 0.06;
      bucketRing.scale.setScalar(pulse);
      ropeRing.scale.setScalar(pulse);
      wellRing.scale.setScalar(pulse);
      barnRing.scale.setScalar(pulse);
    }
  }

  function getDoorsState() {
    return {
      farmhouse: !!(doors.farmhouse && doors.farmhouse.isOpen),
      barn: !!(doors.barn && doors.barn.isOpen),
      village_store: !!(doors.village_store && doors.village_store.isOpen),
      village_smithy: !!(doors.village_smithy && doors.village_smithy.isOpen)
    };
  }
  function setDoorsState(saved) {
    if (!saved) return;
    for (const id of ['farmhouse', 'barn', 'village_store', 'village_smithy']) {
      const d = doors[id];
      if (d && typeof saved[id] === 'boolean' && !!d.isOpen !== saved[id]) {
        toggleDoor(id);
      }
    }
  }
  function syncPickups(collected) {
    if (!collected) return;
    for (const it of interactables) {
      if (it.type !== 'pickup') continue;
      const isCol = it.itemId === 'wooden_bucket' ? !!collected.bucket : (it.itemId === 'coil_of_rope' ? !!collected.rope : false);
      it.collected = isCol;
      if (it.mesh) {
        it.mesh.visible = !isCol;
        it.mesh.userData.collected = isCol;
      }
    }
  }
  return {
    collision,
    interactables,
    squireRingsGroup,
    doors,
    toggleDoor, getDoorsState, setDoorsState, syncPickups,
    breakables,
    overland,
    enemies,
    companions,
    village,
    murphy,
    hawk,
    companions,
    getTerrainHeight,
    getLivingStates,
    update
  };
}
