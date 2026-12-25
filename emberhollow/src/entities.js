import * as THREE from '../../vendor/three.module.js';
import * as SkeletonUtils from '../../vendor/addons/SkeletonUtils.js';
import { getHeight } from './world.js';
import { NPCS, ENEMY_SPAWNS, WEAPON_TIERS } from './config.js';

export class EntityManager {
  constructor(scene, loader) {
    this.scene = scene;
    this.loader = loader;
    this.modelCache = new Map();
    this.hero = null;
    this.npcs = [];
    this.enemies = [];
    this.sparringTravis = null;
    this.particles = [];
  }

  async loadCached(url) {
    if (this.modelCache.has(url)) return this.modelCache.get(url);
    const gltf = await new Promise((resolve) => {
      this.loader.load(url, resolve, undefined, () => resolve(null));
    });
    this.modelCache.set(url, gltf);
    return gltf;
  }

  normalizeClone(gltf, targetHeight, castShadow = false) {
    const group = new THREE.Group();
    if (!gltf || !gltf.scene) {
      const fallback = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.35, targetHeight - 0.7, 4, 8),
        new THREE.MeshStandardMaterial({ color: 0xb08a62 })
      );
      fallback.position.y = targetHeight * 0.5;
      group.add(fallback);
      return { group, mixer: null, clips: [] };
    }
    const model = SkeletonUtils.clone(gltf.scene);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const sc = size.y > 0.01 ? targetHeight / size.y : 1;
    model.scale.setScalar(sc);
    model.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(model);
    model.position.y = -box2.min.y;
    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = castShadow;
        o.receiveShadow = true;
        if (o.material) {
          o.material = o.material.clone();
          o.userData.origEmissive = o.material.emissive ? o.material.emissive.clone() : new THREE.Color(0x000000);
        }
      }
    });
    group.add(model);
    let mixer = null;
    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
    }
    return { group, model, mixer, clips: gltf.animations || [] };
  }

  async initHero(startPos, weaponTier = 0) {
    const [heroGltf, swordGltf] = await Promise.all([
      this.loadCached('../models/male.glb'),
      this.loadCached('../models/militia_longsword.glb'),
    ]);

    const { group, model, mixer, clips } = this.normalizeClone(heroGltf, 1.82, true);
    const root = new THREE.Group();
    root.add(group);

    // Weapon pivot attached to hero's right side for crisp, readable 3-hit sword combo arcs
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.42, 1.05, 0.25);
    const swordNorm = this.normalizeClone(swordGltf, 1.15);
    swordNorm.group.rotation.set(Math.PI * 0.45, 0, -0.2);
    weaponPivot.add(swordNorm.group);
    root.add(weaponPivot);

    // Handcrafted Frontier Buckler on left side (crisp, ~180 tris instead of 10.6k!)
    const shieldGroup = new THREE.Group();
    const sDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.34, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0x6b4324, roughness: 0.78, metalness: 0.18 })
    );
    sDisk.rotation.z = Math.PI / 2;
    const sRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.04, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xc99c52, roughness: 0.45, metalness: 0.65 })
    );
    sRim.rotation.y = Math.PI / 2;
    const sBoss = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xd8b16a, roughness: 0.35, metalness: 0.75 })
    );
    sBoss.position.x = -0.05;
    shieldGroup.add(sDisk, sRim, sBoss);
    shieldGroup.position.set(-0.44, 1.02, 0.16);
    shieldGroup.rotation.set(0, -0.25, 0);
    root.add(shieldGroup);

    // Glowing golden slash arc ribbon (visible during sword swings)
    const slashGeo = new THREE.RingGeometry(0.95, 2.25, 16, 1, -Math.PI * 0.42, Math.PI * 0.84);
    slashGeo.rotateX(-Math.PI / 2);
    const slashMat = new THREE.MeshBasicMaterial({
      color: 0xffd269,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const slashMesh = new THREE.Mesh(slashGeo, slashMat);
    slashMesh.position.y = 1.05;
    root.add(slashMesh);

    // Golden dodge-roll wind ring
    const rollRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.07, 6, 18),
      new THREE.MeshBasicMaterial({ color: 0x7ef7e8, transparent: true, opacity: 0 })
    );
    rollRing.rotation.x = Math.PI / 2;
    rollRing.position.y = 0.75;
    root.add(rollRing);

    root.position.set(startPos.x, getHeight(startPos.x, startPos.z), startPos.z);
    this.scene.add(root);

    this.hero = {
      root,
      visual: group,
      model,
      mixer,
      clips,
      weaponPivot,
      swordGroup: swordNorm.group,
      slashMesh,
      rollRing,
      x: startPos.x,
      z: startPos.z,
      yaw: Math.PI,
      radius: 0.52,
      // Combat state
      attackTimer: 0,
      attackDur: 0,
      comboStep: 0,
      comboWindow: 0,
      hitApplied: false,
      rollTimer: 0,
      rollCd: 0,
      rollDirX: 0,
      rollDirZ: 1,
      iframes: 0,
      evadeBuffTimer: 0,
      hurtFlash: 0,
      walkPhase: 0,
    };

    this.applyWeaponVisual(weaponTier);
    return this.hero;
  }

  applyWeaponVisual(tierIdx) {
    if (!this.hero) return;
    const t = WEAPON_TIERS[Math.min(WEAPON_TIERS.length - 1, tierIdx)] || WEAPON_TIERS[0];
    this.hero.swordGroup.scale.setScalar(t.scale);
    this.hero.swordGroup.traverse((o) => {
      if (o.isMesh && o.material) {
        o.material.color.setHex(t.color);
        if (o.material.emissive) {
          o.material.emissive.setHex(t.emissive);
          o.material.emissiveIntensity = t.emissive ? 0.65 : 0;
        }
      }
    });
  }

  async initNPCs() {
    for (const def of NPCS) {
      const gltf = await this.loadCached(def.model);
      const { group } = this.normalizeClone(gltf, def.height);
      const y = getHeight(def.x, def.z);
      group.position.set(def.x, y, def.z);
      group.rotation.y = def.rotY;

      // Subtle floating gold role diamond above NPC
      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshBasicMaterial({ color: 0xffd269 })
      );
      marker.position.set(0, def.height + 0.45, 0);
      group.add(marker);

      this.scene.add(group);
      this.npcs.push({ ...def, root: group, marker, baseY: y });
    }
  }

  async initEnemies(diffMult) {
    for (const sp of ENEMY_SPAWNS) {
      const gltf = await this.loadCached(sp.model);
      const e = this.createEnemyInstance(sp, gltf, diffMult);
      this.enemies.push(e);
    }
  }

  createEnemyInstance(sp, gltf, diffMult) {
    const { group } = this.normalizeClone(gltf, sp.height);
    const y = getHeight(sp.x, sp.z);
    const root = new THREE.Group();
    root.add(group);
    root.position.set(sp.x, y, sp.z);

    // Squire-ONLY ground telegraph ring (hidden on Normal/Hero per standing rule!)
    const teleRing = new THREE.Mesh(
      new THREE.RingGeometry(sp.range * 0.68, sp.range * 0.92, 20),
      new THREE.MeshBasicMaterial({
        color: 0xff5a2b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    teleRing.rotation.x = -Math.PI / 2;
    teleRing.position.y = 0.08;
    teleRing.visible = false;
    root.add(teleRing);

    // Warm amber windup glint above enemy weapon/head (readable on ALL difficulties!)
    const glint = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: 0xffc845 })
    );
    glint.position.set(0, sp.height + 0.25, 0.35);
    glint.visible = false;
    root.add(glint);

    this.scene.add(root);
    const maxHp = Math.round(sp.hp * diffMult.enemyHp);
    return {
      ...sp,
      root,
      visual: group,
      teleRing,
      glint,
      homeX: sp.x,
      homeZ: sp.z,
      x: sp.x,
      z: sp.z,
      yaw: 0,
      maxHp,
      hp: maxHp,
      state: 'idle',
      stateTimer: 0,
      attackCd: 0.6,
      hitFlash: 0,
      vx: 0,
      vz: 0,
      walkPhase: Math.random() * 6,
      alive: true,
      respawnTimer: 0,
    };
  }

  async startTravisSpar(diffMult) {
    // Hide NPC Travis while sparring Travis fights inside the ring
    const npcTravis = this.npcs.find(n => n.id === 'travis');
    if (npcTravis) npcTravis.root.visible = false;

    if (this.sparringTravis) {
      this.scene.remove(this.sparringTravis.root);
    }
    const gltf = await this.loadCached('../models/travis_ogre.glb');
    const sp = {
      id: 'travis_spar',
      type: 'spar',
      name: 'Travis — Arena Master',
      region: 'outpost',
      model: '../models/travis_ogre.glb',
      x: -20.5,
      z: 41,
      hp: 150,
      dmg: 14,
      speed: 4.1,
      range: 2.6,
      height: 2.08,
      gold: 40,
      shardChance: 0,
      isBoss: true,
      isSpar: true,
    };
    this.sparringTravis = this.createEnemyInstance(sp, gltf, diffMult);
    this.enemies.push(this.sparringTravis);
    return this.sparringTravis;
  }

  endTravisSpar() {
    if (this.sparringTravis) {
      this.scene.remove(this.sparringTravis.root);
      this.enemies = this.enemies.filter(e => e !== this.sparringTravis);
      this.sparringTravis = null;
    }
    const npcTravis = this.npcs.find(n => n.id === 'travis');
    if (npcTravis) npcTravis.root.visible = true;
  }

  setFlash(visual, active, hex = 0xffffff) {
    visual.traverse((o) => {
      if (o.isMesh && o.material && o.material.emissive) {
        if (active) {
          o.material.emissive.setHex(hex);
          o.material.emissiveIntensity = 0.85;
        } else {
          o.material.emissive.copy(o.userData.origEmissive || new THREE.Color(0));
          o.material.emissiveIntensity = 0;
        }
      }
    });
  }

  spawnBurst(x, y, z, colorHex = 0xd4964e, count = 8) {
    const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 2.2 + Math.random() * 2.8;
      this.particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 2.8 + Math.random() * 2.4,
        vz: Math.sin(ang) * spd,
        life: 0.48 + Math.random() * 0.22,
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= 11 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += 6 * dt;
      p.mesh.rotation.y += 5 * dt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life * 2));
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  updateNPCs(time, heroPos) {
    for (const npc of this.npcs) {
      if (npc.id === 'travis' && this.sparringTravis) { npc.root.visible = false; continue; }
      const d = Math.hypot(heroPos.x - npc.x, heroPos.z - npc.z);
      npc.root.visible = d < 24;
      if (!npc.root.visible) continue;
      npc.marker.position.y = npc.height + 0.45 + Math.sin(time * 3 + npc.x) * 0.1;
      npc.marker.rotation.y = time * 1.6;
      if (d < 6) {
        const targetYaw = Math.atan2(heroPos.x - npc.x, heroPos.z - npc.z);
        npc.root.rotation.y += (targetYaw - npc.root.rotation.y) * 0.08;
      }
    }
  }
}
