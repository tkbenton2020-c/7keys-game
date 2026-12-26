// Emberhollow v5 — Live Rotating 3D Ash Paper-Doll Preview + Shared 3D Gear Visuals
import * as THREE from '../../vendor/three.module.js';
import * as SkeletonUtils from '../../vendor/addons/SkeletonUtils.js';
import { GEAR_ITEMS } from './config.js?v=20261225j';

// Attach modular 3D gear sockets (Helm, Pauldrons+Chestplate, Cloak, Shield, Weapon) onto Ash's skeleton
export function buildHeroGearRig(model, scale, swordRoot, shieldGroup) {
  const invSc = 1 / scale;
  const findBone = (...names) => {
    for (const n of names) {
      const b = model.getObjectByName(n);
      if (b) return b;
    }
    return null;
  };

  const headBone  = findBone('mixamorig:Head', 'mixamorigHead', 'Head');
  const spineBone = findBone('mixamorig:Spine2', 'mixamorigSpine2', 'Spine2', 'mixamorig:Spine1', 'Spine1');

  // 1. HELM GROUP (attached to Head bone)
  const helmGroup = new THREE.Group();
  helmGroup.name = 'GearHelmGroup';
  const helmDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.145 * invSc, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    new THREE.MeshStandardMaterial({ color: 0x6f7c8c, roughness: 0.35, metalness: 0.78 })
  );
  helmDome.position.set(0, 0.08 * invSc, 0);
  const helmRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.142 * invSc, 0.022 * invSc, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0xd9a84a, roughness: 0.32, metalness: 0.85 })
  );
  helmRim.rotation.x = Math.PI / 2;
  helmRim.position.set(0, 0.055 * invSc, 0);
  const helmCrest = new THREE.Mesh(
    new THREE.BoxGeometry(0.036 * invSc, 0.13 * invSc, 0.22 * invSc),
    new THREE.MeshStandardMaterial({ color: 0xc068ff, roughness: 0.35, metalness: 0.65 })
  );
  helmCrest.position.set(0, 0.21 * invSc, -0.01 * invSc);
  const helmCrown = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.024 * invSc, 0.095 * invSc, 5),
      new THREE.MeshStandardMaterial({ color: 0xffc84a, roughness: 0.25, metalness: 0.9, emissive: 0xd94800, emissiveIntensity: 0.45 })
    );
    spike.position.set(Math.cos(a) * 0.13 * invSc, 0.15 * invSc, Math.sin(a) * 0.13 * invSc);
    helmCrown.add(spike);
  }
  helmGroup.add(helmDome, helmRim, helmCrest, helmCrown);
  helmGroup.visible = false;
  if (headBone) headBone.add(helmGroup);

  // 2. PAULDRONS, CHESTPLATE & CLOAK (attached to Spine2)
  const armorGroup = new THREE.Group();
  armorGroup.name = 'GearArmorGroup';
  const pauldronMat = new THREE.MeshStandardMaterial({ color: 0x4a3d4f, roughness: 0.38, metalness: 0.72 });
  const trimMat     = new THREE.MeshStandardMaterial({ color: 0xd6b064, roughness: 0.32, metalness: 0.85 });
  const cloakMat    = new THREE.MeshStandardMaterial({ color: 0x264830, roughness: 0.82, metalness: 0.08, side: THREE.DoubleSide });

  const leftPauldron = new THREE.Mesh(new THREE.SphereGeometry(0.115 * invSc, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), pauldronMat);
  leftPauldron.scale.set(0.95, 0.62, 0.92);
  leftPauldron.position.set(0.19 * invSc, 0.145 * invSc, 0);
  leftPauldron.rotation.z = -0.28;
  const rightPauldron = leftPauldron.clone();
  rightPauldron.position.x = -0.19 * invSc;
  rightPauldron.rotation.z = 0.28;

  const chestBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.068 * invSc, 0), trimMat);
  chestBadge.position.set(0, 0.10 * invSc, 0.145 * invSc);
  chestBadge.scale.set(1.0, 1.3, 0.4);

  const cloakGeo = new THREE.PlaneGeometry(0.54 * invSc, 1.02 * invSc, 4, 6);
  const pos = cloakGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = (0.51 * invSc - y) / (1.02 * invSc);
    pos.setX(i, pos.getX(i) * (0.72 + t * 0.48));
    pos.setZ(i, -t * 0.16 * invSc);
  }
  cloakGeo.computeVertexNormals();
  const cloakMesh = new THREE.Mesh(cloakGeo, cloakMat);
  cloakMesh.position.set(0, -0.32 * invSc, -0.17 * invSc);

  armorGroup.add(leftPauldron, rightPauldron, chestBadge, cloakMesh);
  if (spineBone) spineBone.add(armorGroup);

  return {
    swordRoot,
    shieldGroup,
    helmGroup, helmDome, helmRim, helmCrest, helmCrown,
    armorGroup, pauldronMat, trimMat, cloakMat, leftPauldron, rightPauldron, chestBadge, cloakMesh,
  };
}

export function applyHeroGearVisuals(rig, equipped, activeWeaponSlot = 1) {
  if (!rig) return;

  // 1. Weapon visual (Weapon I or Weapon II)
  const wId = activeWeaponSlot === 2 ? (equipped.weapon2 || equipped.weapon) : equipped.weapon;
  const wItem = GEAR_ITEMS[wId] || GEAR_ITEMS.frontier_shortsword;
  if (rig.swordRoot && wItem && wItem.visual) {
    const v = wItem.visual;
    rig.swordRoot.visible = Boolean(wId);
    rig.swordRoot.scale.setScalar(v.scale || 1.0);
    rig.swordRoot.traverse((o) => {
      if (o.isMesh && o.material) {
        if (o.material.color) o.material.color.setHex(v.tint || 0xdbe6f2);
        if (o.material.emissive) {
          o.material.emissive.setHex(v.glow || 0x000000);
          o.material.emissiveIntensity = v.glowInt ?? 0.08;
        }
      }
    });
  }

  // 2. Off-Hand Shield visual
  const sItem = equipped.offhand ? GEAR_ITEMS[equipped.offhand] : null;
  if (rig.shieldGroup) {
    rig.shieldGroup.visible = Boolean(sItem);
    if (sItem && sItem.visual) {
      const sv = sItem.visual;
      rig.shieldGroup.scale.setScalar(sv.scale || 1.0);
      const kids = rig.shieldGroup.children;
      if (kids[0] && kids[0].material) {
        kids[0].material.color.setHex(sv.bodyColor || 0x6b4324);
        kids[0].material.emissive?.setHex(sv.glow || 0x000000);
        kids[0].material.emissiveIntensity = sv.glow ? 0.35 : 0;
      }
      if (kids[1] && kids[1].material) kids[1].material.color.setHex(sv.rimColor || 0xcfa254);
      if (kids[2] && kids[2].material) kids[2].material.color.setHex(sv.bossColor || 0xdcb466);
    }
  }

  // 3. Head / Helm visual
  const hItem = equipped.head ? GEAR_ITEMS[equipped.head] : null;
  if (rig.helmGroup) {
    rig.helmGroup.visible = Boolean(hItem);
    if (hItem && hItem.visual) {
      const hv = hItem.visual;
      rig.helmDome.material.color.setHex(hv.color || 0x6f7c8c);
      rig.helmDome.material.emissive?.setHex(hv.glow || 0x000000);
      rig.helmDome.material.emissiveIntensity = hv.glow ? 0.35 : 0;
      rig.helmRim.material.color.setHex(hv.accent || 0xd9a84a);
      rig.helmCrest.material.color.setHex(hv.accent || 0xc068ff);
      rig.helmCrest.visible = hv.style === 'crested' || hv.style === 'knight';
      rig.helmCrown.visible = hv.style === 'crown';
      rig.helmDome.visible = hv.style !== 'crown';
    }
  }

  // 4. Chest / Pauldrons & Cloak visual
  const cItem = equipped.chest ? GEAR_ITEMS[equipped.chest] : null;
  if (rig.armorGroup) {
    const isStarter = !cItem || cItem.id === 'traveler_tunic';
    rig.leftPauldron.visible = !isStarter;
    rig.rightPauldron.visible = !isStarter;
    rig.chestBadge.visible = !isStarter;
    rig.cloakMesh.visible = Boolean(cItem && cItem.visual && cItem.visual.showCloak);
    if (cItem && cItem.visual) {
      const cv = cItem.visual;
      rig.pauldronMat.color.setHex(cv.pauldronColor || 0x4a3d4f);
      rig.pauldronMat.emissive?.setHex(cv.glow || 0x000000);
      rig.pauldronMat.emissiveIntensity = cv.glow ? 0.35 : 0;
      rig.trimMat.color.setHex(cv.trimColor || 0xd6b064);
      rig.cloakMat.color.setHex(cv.cloakColor || 0x264830);
    }
  }
}

// Dedicated Live 3D Rotating Ash Renderer for the Diablo Paper-Doll Modal
export class PaperDollPreview {
  constructor(canvas, loader) {
    this.canvas = canvas;
    this.loader = loader;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.heroGroup = null;
    this.gearRig = null;
    this.mixer = null;
    this.ready = false;
    this.active = false;
    this.yaw = 0.25;
    this.dragging = false;
    this.lastX = 0;
    this.rafId = null;
    this.lastTime = 0;

    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', (e) => {
        this.dragging = true;
        this.lastX = e.clientX;
        this.canvas.setPointerCapture?.(e.pointerId);
      });
      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.dragging) return;
        const dx = e.clientX - this.lastX;
        this.lastX = e.clientX;
        this.yaw += dx * 0.015;
      });
      const up = () => { this.dragging = false; };
      this.canvas.addEventListener('pointerup', up);
      this.canvas.addEventListener('pointercancel', up);
    }
  }

  async init(heroGltf, swordGltf) {
    if (this.ready || !this.canvas) return;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    this.camera.position.set(0, 1.15, 3.35);
    this.camera.lookAt(0, 0.96, 0);

    // Warm Diablo forge lighting
    const hemi = new THREE.HemisphereLight(0xffe7c2, 0x2a1c14, 1.15);
    const key = new THREE.DirectionalLight(0xfff0d4, 2.2);
    key.position.set(2.5, 4.0, 3.5);
    const rim = new THREE.DirectionalLight(0xff8c38, 1.5);
    rim.position.set(-2.5, 2.2, -2.5);
    this.scene.add(hemi, key, rim);

    // Forged stone pedestal disc
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.78, 0.12, 24),
      new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.78, metalness: 0.35 })
    );
    ped.position.y = -0.06;
    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.70, 0.025, 8, 28),
      new THREE.MeshStandardMaterial({ color: 0xd99b38, roughness: 0.35, metalness: 0.82, emissive: 0x6b3208, emissiveIntensity: 0.45 })
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.01;
    this.scene.add(ped, pedRing);

    const model = SkeletonUtils.clone(heroGltf.scene);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const sz = new THREE.Vector3();
    box.getSize(sz);
    const scale = 1.84 / Math.max(0.01, sz.y);
    model.scale.setScalar(scale);
    model.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(model);
    const ctr2 = new THREE.Vector3();
    box2.getCenter(ctr2);
    model.position.set(-ctr2.x, -box2.min.y, -ctr2.z);

    // Sword in right hand
    const rightHand = model.getObjectByName('mixamorig:RightHand') || model.getObjectByName('mixamorigRightHand') || model.getObjectByName('RightHand');
    const swordRoot = new THREE.Group();
    if (swordGltf && swordGltf.scene) {
      const sw = swordGltf.scene.clone(true);
      sw.updateMatrixWorld(true);
      const sBox = new THREE.Box3().setFromObject(sw);
      const sSz = new THREE.Vector3(), sCtr = new THREE.Vector3();
      sBox.getSize(sSz); sBox.getCenter(sCtr);
      const swScale = (1.18 / Math.max(0.01, sSz.y)) / scale;
      sw.scale.setScalar(swScale);
      sw.rotation.z = Math.PI;
      const gripY = sBox.max.y - sSz.y * 0.095;
      sw.position.set(sCtr.x * swScale, gripY * swScale, -sCtr.z * swScale);
      sw.traverse(o => {
        if (o.isMesh && o.material) {
          o.material = o.material.clone();
          o.material.metalness = 0.76;
          o.material.roughness = 0.28;
        }
      });
      swordRoot.add(sw);
    }
    if (rightHand) {
      const sock = new THREE.Object3D();
      sock.position.set(-0.03152, 0.08800, 0.03696);
      sock.quaternion.set(0.69099, 0.69099, 0.15011, 0.15011).normalize();
      sock.add(swordRoot);
      rightHand.add(sock);
    }

    // Buckler on left forearm
    const leftForeArm = model.getObjectByName('mixamorig:LeftForeArm') || model.getObjectByName('mixamorigLeftForeArm') || model.getObjectByName('LeftForeArm');
    const buckler = new THREE.Group();
    const invSc = 1 / scale;
    const disk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32 * invSc, 0.30 * invSc, 0.06 * invSc, 14),
      new THREE.MeshStandardMaterial({ color: 0x6b4324, roughness: 0.70, metalness: 0.25 })
    );
    disk.rotation.x = Math.PI / 2;
    const shieldRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.31 * invSc, 0.035 * invSc, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0xcfa254, roughness: 0.35, metalness: 0.80 })
    );
    const boss = new THREE.Mesh(
      new THREE.SphereGeometry(0.095 * invSc, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xdcb466, roughness: 0.30, metalness: 0.85 })
    );
    boss.position.z = 0.04 * invSc;
    buckler.add(disk, shieldRim, boss);
    if (leftForeArm) {
      const shSock = new THREE.Object3D();
      shSock.position.set(-0.065 * invSc, 0.14 * invSc, 0.02 * invSc);
      shSock.rotation.set(0.15, -Math.PI * 0.45, 0.1);
      shSock.add(buckler);
      leftForeArm.add(shSock);
    }

    this.gearRig = buildHeroGearRig(model, scale, swordRoot, buckler);

    this.heroGroup = new THREE.Group();
    this.heroGroup.add(model);
    this.scene.add(this.heroGroup);

    // Play idle clip so Ash breathes naturally in the preview
    if (heroGltf.animations && heroGltf.animations.length) {
      this.mixer = new THREE.AnimationMixer(model);
      const idleClip = heroGltf.animations.find(c => /idle/i.test(c.name)) || heroGltf.animations[0];
      if (idleClip) {
        this.mixer.clipAction(idleClip).play();
        this.mixer.update(0.016);
      }
    }

    this.ready = true;
  }

  syncGear(equipped, activeWeaponSlot = 1) {
    if (!this.ready) return;
    applyHeroGearVisuals(this.gearRig, equipped, activeWeaponSlot);
    this.renderOnce();
  }

  resize() {
    if (!this.ready || !this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(90, Math.round(rect.width || 160));
    const h = Math.max(120, Math.round(rect.height || 220));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  }

  renderOnce() {
    if (!this.ready) return;
    this.resize();
    if (this.heroGroup) this.heroGroup.rotation.y = this.yaw;
    this.renderer.render(this.scene, this.camera);
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.lastTime = performance.now();
    const tick = (now) => {
      if (!this.active) return;
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      if (!this.dragging) this.yaw += dt * 0.45;
      if (this.mixer) this.mixer.update(dt);
      this.renderOnce();
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
