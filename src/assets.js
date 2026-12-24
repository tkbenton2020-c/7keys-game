import * as THREE from "three";
import { GLTFLoader } from "three/addons/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/addons/SkeletonUtils.js";

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

const glbCache = new Map();

export async function loadGLB(url) {
  if (!glbCache.has(url)) {
    glbCache.set(url, loader.loadAsync(url));
  }
  return glbCache.get(url);
}

export async function cloneGLB(url, targetHeight = null, castShadow = true) {
  const gltf = await loadGLB(url);
  const root = SkeletonUtils.clone(gltf.scene);
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = castShadow;
      o.receiveShadow = true;
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        }
      }
    }
  });

  const wrapper = new THREE.Group();
  wrapper.add(root);
  wrapper.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);

  if (targetHeight && size.y > 0.0001) {
    const s = targetHeight / size.y;
    root.scale.multiplyScalar(s);
    wrapper.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(root);
    root.position.y -= box2.min.y;
  } else if (isFinite(box.min.y)) {
    root.position.y -= box.min.y;
  }

  return { group: wrapper, model: root, animations: gltf.animations || [] };
}

// Build a single-draw-call InstancedMesh (or small group of InstancedMeshes if multi-material) from a static GLB
export async function buildInstancedGLB(url, transforms, targetHeight = null, castShadow = true) {
  if (!transforms.length) return new THREE.Group();
  const gltf = await loadGLB(url);
  const src = gltf.scene;
  src.updateMatrixWorld(true);
  const bbox = new THREE.Box3().setFromObject(src);
  const sz = new THREE.Vector3();
  bbox.getSize(sz);
  const normScale = (targetHeight && sz.y > 0.0001) ? (targetHeight / sz.y) : 1;
  const minY = isFinite(bbox.min.y) ? bbox.min.y : 0;

  const parts = [];
  src.traverse((o) => {
    if (o.isMesh && o.geometry) {
      const geom = o.geometry.clone();
      geom.applyMatrix4(o.matrixWorld);
      geom.translate(0, -minY, 0);
      geom.scale(normScale, normScale, normScale);
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      parts.push({ geom, mat });
    }
  });

  const group = new THREE.Group();
  const dummy = new THREE.Object3D();

  for (const part of parts) {
    const im = new THREE.InstancedMesh(part.geom, part.mat, transforms.length);
    im.castShadow = castShadow;
    im.receiveShadow = true;
    for (let i = 0; i < transforms.length; i++) {
      const t = transforms[i];
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0);
      const s = t.s ?? 1;
      dummy.scale.set(t.sx ?? s, t.sy ?? s, t.sz ?? s);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    group.add(im);
  }
  return group;
}

// Procedural subtle canvas texture for terrain ground grain (zero external texture 404s)
export function createGroundDetailTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#c8c8c8";
  ctx.fillRect(0, 0, 256, 256);

  // Subtle organic grain + blades
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 175 + Math.floor((Math.random() - 0.5) * 56);
    ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
    ctx.fillRect(x, y, 2, 2 + Math.random() * 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
