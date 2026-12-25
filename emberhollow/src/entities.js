// Emberhollow v2 — Zero-T-Pose Animated Hero, Family Cast NPCs, Enemies & Combat FX
import * as THREE from '../../vendor/three.module.js';
import * as SkeletonUtils from '../../vendor/addons/SkeletonUtils.js';
import { getHeight } from './world.js';
import { NPCS, ENEMY_SPAWNS, WEAPON_TIERS } from './config.js';

function createSlashTrailTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0.0, 'rgba(255, 220, 120, 0.0)');
  g.addColorStop(0.35, 'rgba(255, 195, 85, 0.35)');
  g.addColorStop(0.82, 'rgba(255, 238, 175, 0.85)');
  g.addColorStop(1.0, 'rgba(255, 255, 240, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 64);
  const vg = ctx.createLinearGradient(0, 0, 0, 64);
  vg.addColorStop(0.0, 'rgba(0,0,0,1)');
  vg.addColorStop(0.3, 'rgba(0,0,0,0)');
  vg.addColorStop(0.75, 'rgba(0,0,0,0)');
  vg.addColorStop(1.0, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function stripRootMotion(clip) {
  const c = clip.clone();
  for (const track of c.tracks) {
    if (/Hips\.position$/i.test(track.name)) {
      const v = track.values;
      for (let i = 3; i < v.length; i += 3) {
        v[i] = v[0];
        v[i + 2] = v[2];
      }
    }
  }
  return c;
}

function createAnimController(model, clips, sharedMeshyIdleClip = null) {
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};

  for (const raw of (clips || [])) {
    const clean = stripRootMotion(raw);
    const key = clean.name.toLowerCase();
    actions[key] = mixer.clipAction(clean);
  }

  // Bind eddie.glb's native Idle onto matching 24-joint Meshy rigs missing Idle (aaron, travis, wolf, scavenger)
  if (!actions.idle && sharedMeshyIdleClip) {
    const hasMeshySpine = Boolean(model.getObjectByName('Hips') && model.getObjectByName('RightArm'));
    if (hasMeshySpine) {
      actions.idle = mixer.clipAction(stripRootMotion(sharedMeshyIdleClip));
    }
  }

  if (!actions.walk) {
    const walkEntry = Object.entries(actions).find(([k]) => /walk/i.test(k));
    if (walkEntry) actions.walk = walkEntry[1];
  }
  if (!actions.run) {
    const runEntry = Object.entries(actions).find(([k]) => /run/i.test(k));
    if (runEntry) actions.run = runEntry[1];
  }

  let current = null;
  let currentKey = '';

  function play(key, opts = {}) {
    const k = key.toLowerCase();
    const action = actions[k] || actions.idle || actions.walk || Object.values(actions)[0];
    if (!action) return;

    const fade = opts.fade ?? 0.10;
    const isOneShot = Boolean(opts.oneShot);

    if (current === action && !opts.forceRestart) {
      if (opts.timeScale != null) action.setEffectiveTimeScale(opts.timeScale);
      return;
    }

    if (current && current !== action) {
      current.fadeOut(fade);
    }

    action.reset();
    action.setEffectiveWeight(1);
    if (isOneShot) {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      if (opts.duration) action.setDuration(opts.duration);
    } else {
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.setEffectiveTimeScale(opts.timeScale ?? 1.0);
    }
    action.fadeIn(fade).play();
    current = action;
    currentKey = k;
  }

  return {
    mixer,
    actions,
    play,
    getActiveKey: () => currentKey,
    getActiveAction: () => current,
  };
}

export class EntityManager {
  constructor(scene, loader) {
    this.scene = scene;
    this.loader = loader;
    this.modelCache = new Map();
    this.sharedMeshyIdleClip = null;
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

  cloneCharacter(gltf, targetHeight, castShadow = true, sharedIdle = null) {
    const group = new THREE.Group();
    if (!gltf || !gltf.scene) {
      const fb = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.35, Math.max(0.4, targetHeight - 0.7), 4, 8),
        new THREE.MeshStandardMaterial({ color: 0xb08a62 })
      );
      fb.position.y = targetHeight * 0.5;
      group.add(fb);
      return { group, model: fb, anim: null, scale: 1 };
    }

    const model = SkeletonUtils.clone(gltf.scene);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const sz = new THREE.Vector3();
    const ctr = new THREE.Vector3();
    box.getSize(sz);
    box.getCenter(ctr);
    const sc = sz.y > 0.01 ? targetHeight / sz.y : 1;

    model.scale.setScalar(sc);
    model.position.set(-ctr.x * sc, -box.min.y * sc, -ctr.z * sc);
    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = castShadow;
        o.receiveShadow = true;
        o.frustumCulled = true;
        if (o.material) {
          o.material = o.material.clone();
          o.material.envMapIntensity = 0.9;
          o.userData.origEmissive = o.material.emissive ? o.material.emissive.clone() : new THREE.Color(0x000000);
        }
      }
    });
    group.add(model);

    const hasBones = Boolean(
      (gltf.animations && gltf.animations.length > 0) ||
      (sharedIdle && model.getObjectByName('Hips'))
    );
    const anim = hasBones ? createAnimController(model, gltf.animations, sharedIdle) : null;
    return { group, model, anim, scale: sc };
  }

  async initHero(startPos, weaponTier = 0) {
    const [heroGltf, swordGltf, eddieGltf] = await Promise.all([
      this.loadCached('../models/male.glb'),
      this.loadCached('../models/militia_longsword.glb'),
      this.loadCached('../models/eddie.glb'),
    ]);

    if (eddieGltf && eddieGltf.animations) {
      this.sharedMeshyIdleClip = eddieGltf.animations.find(a => /^idle$/i.test(a.name)) || eddieGltf.animations[0] || null;
    }

    const { group, model, anim, scale } = this.cloneCharacter(heroGltf, 1.84, false);
    const root = new THREE.Group();
    root.add(group);
    root.updateMatrixWorld(true);

    const rightHand =
      model.getObjectByName('mixamorig:RightHand') ||
      model.getObjectByName('mixamorigRightHand') ||
      model.getObjectByName('RightHand');

    let swordRoot = new THREE.Group();
    if (swordGltf && swordGltf.scene) {
      const sw = swordGltf.scene.clone(true);
      sw.updateMatrixWorld(true);
      const sBox = new THREE.Box3().setFromObject(sw);
      const sSz = new THREE.Vector3();
      const sCtr = new THREE.Vector3();
      sBox.getSize(sSz);
      sBox.getCenter(sCtr);
      const worldLen = 1.18;
      const swScale = (worldLen / Math.max(0.01, sSz.y)) / scale;
      sw.scale.setScalar(swScale);
      sw.position.set(-sCtr.x * swScale, -(sBox.min.y + sSz.y * 0.16) * swScale, -sCtr.z * swScale);
      sw.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.material) {
            o.material = o.material.clone();
            o.material.metalness = Math.max(o.material.metalness ?? 0.5, 0.72);
            o.material.roughness = Math.min(o.material.roughness ?? 0.4, 0.32);
            o.material.envMapIntensity = 1.25;
          }
        }
      });
      swordRoot.add(sw);
    }

    if (rightHand) {
      const handSocket = new THREE.Object3D();
      handSocket.name = 'WeaponHandSocket';
      handSocket.position.set(-0.03152, 0.08800, 0.03696);
      handSocket.quaternion.set(0.69099, 0.69099, 0.15011, 0.15011).normalize();
      handSocket.add(swordRoot);
      rightHand.add(handSocket);
    } else {
      swordRoot.position.set(0.42, 1.05, 0.25);
      root.add(swordRoot);
    }

    const leftForeArm =
      model.getObjectByName('mixamorig:LeftForeArm') ||
      model.getObjectByName('mixamorigLeftForeArm') ||
      model.getObjectByName('LeftForeArm');

    const buckler = new THREE.Group();
    const invSc = 1 / scale;
    const disk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32 * invSc, 0.30 * invSc, 0.06 * invSc, 14),
      new THREE.MeshStandardMaterial({ color: 0x6b4324, roughness: 0.72, metalness: 0.22 })
    );
    disk.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.31 * invSc, 0.035 * invSc, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0xcfa254, roughness: 0.36, metalness: 0.78 })
    );
    const boss = new THREE.Mesh(
      new THREE.SphereGeometry(0.095 * invSc, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xdcb466, roughness: 0.30, metalness: 0.85 })
    );
    boss.position.z = 0.04 * invSc;
    buckler.add(disk, rim, boss);

    if (leftForeArm) {
      const shieldSocket = new THREE.Object3D();
      shieldSocket.name = 'LeftShieldSocket';
      shieldSocket.position.set(-0.065 * invSc, 0.14 * invSc, 0.02 * invSc);
      shieldSocket.rotation.set(0.15, -Math.PI * 0.45, 0.1);
      shieldSocket.add(buckler);
      leftForeArm.add(shieldSocket);
    }

    const slashArc = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 2.15, 20, 1, -Math.PI * 0.42, Math.PI * 0.84),
      new THREE.MeshBasicMaterial({
        map: createSlashTrailTexture(),
        color: 0xffe49e,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    slashArc.rotation.x = -Math.PI / 2;
    slashArc.position.y = 1.15;
    root.add(slashArc);
    const heroShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.58, 12),
      new THREE.MeshBasicMaterial({ color: 0x0e0a06, transparent: true, opacity: 0.40, depthWrite: false })
    );
    heroShadow.rotation.x = -Math.PI / 2;
    heroShadow.position.y = 0.03;
    root.add(heroShadow);

    const startY = getHeight(startPos.x, startPos.z);
    root.position.set(startPos.x, startY, startPos.z);
    root.rotation.y = Math.PI;
    this.scene.add(root);

    if (anim) {
      anim.play('idle', { fade: 0 });
      anim.mixer.update(0.016);
    }

    this.hero = {
      root,
      group,
      model,
      anim,
      rightHandBone: rightHand,
      swordRoot,
      slashArc,
      x: startPos.x,
      z: startPos.z,
      rotY: Math.PI,
      velX: 0,
      velZ: 0,
      attackTimer: 0,
      attackDuration: 0.42,
      attackStep: 0,
      comboWindow: 0,
      hitApplied: false,
      rollTimer: 0,
      rollCooldown: 0,
      rollDirX: 0,
      rollDirZ: -1,
      iFrameTimer: 0,
      counterBuffTimer: 0,
      hurtTimer: 0,
      moving: false,
    };

    this.applyWeaponVisual(weaponTier);
    return this.hero;
  }

  applyWeaponVisual(tierIdx) {
    if (!this.hero || !this.hero.swordRoot) return;
    const t = WEAPON_TIERS[tierIdx] || WEAPON_TIERS[0];
    this.hero.swordRoot.scale.setScalar(t.scale);
    this.hero.swordRoot.traverse((o) => {
      if (o.isMesh && o.material) {
        if (o.material.color) o.material.color.setHex(t.tint);
        if (o.material.emissive) {
          o.material.emissive.setHex(t.glow);
          o.material.emissiveIntensity = tierIdx >= 2 ? 0.55 : 0.08;
        }
      }
    });
  }

  async initNPCs() {
    const gltfs = await Promise.all(NPCS.map((n) => this.loadCached(n.model)));
    this.npcs = [];

    NPCS.forEach((cfg, idx) => {
      const { group, model, anim } = this.cloneCharacter(gltfs[idx], cfg.height, false, this.sharedMeshyIdleClip);
      const root = new THREE.Group();
      root.add(group);

      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshBasicMaterial({ color: 0xffd26a })
      );
      marker.position.y = cfg.height + 0.55;
      root.add(marker);
      const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.55, 12),
        new THREE.MeshBasicMaterial({ color: 0x0e0a06, transparent: true, opacity: 0.36, depthWrite: false })
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.03;
      root.add(shadowDisc);


      const y = getHeight(cfg.x, cfg.z);
      root.position.set(cfg.x, y, cfg.z);
      root.rotation.y = cfg.rotY;
      this.scene.add(root);

      if (anim) {
        anim.play('idle', { fade: 0 });
        anim.mixer.update(0.15 + idx * 0.43);
      }

      this.npcs.push({
        ...cfg,
        root,
        group,
        model,
        anim,
        marker,
        baseY: y,
        phase: idx * 1.1,
      });
    });
  }

  async initEnemies(diffConfig) {
    const uniqueUrls = [...new Set(ENEMY_SPAWNS.map((e) => e.model))];
    await Promise.all(uniqueUrls.map((u) => this.loadCached(u)));

    this.enemies = [];
    for (let i = 0; i < ENEMY_SPAWNS.length; i++) {
      const cfg = ENEMY_SPAWNS[i];
      const gltf = this.modelCache.get(cfg.model);
      const { group, model, anim } = this.cloneCharacter(gltf, cfg.height, false, this.sharedMeshyIdleClip);
      const root = new THREE.Group();
      root.add(group);

      let bossAura = null;
      if (cfg.id === 'warden_skarn') {
        // Warm subtle ember glow at his chest/core instead of a floating ring
        const glowLight = new THREE.PointLight(0xff5a18, 3.6, 12, 1.8);
        glowLight.position.set(0, 1.5, 0.6);
        root.add(glowLight);
      }

      const teleRing = new THREE.Mesh(
        new THREE.RingGeometry(cfg.range * 0.68, cfg.range * 0.96, 24),
        new THREE.MeshBasicMaterial({ color: 0xff4632, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
      );
      teleRing.rotation.x = -Math.PI / 2;
      teleRing.position.y = 0.08;
      teleRing.visible = false;
      root.add(teleRing);
      const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.55, 12),
        new THREE.MeshBasicMaterial({ color: 0x0e0a06, transparent: true, opacity: 0.36, depthWrite: false })
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.03;
      root.add(shadowDisc);


      let hpBarGroup = null, hpBarFill = null;
      if (!cfg.isBoss) {
        hpBarGroup = new THREE.Group();
        hpBarGroup.position.y = cfg.height + 0.42;
        const bg = new THREE.Mesh(
          new THREE.PlaneGeometry(1.15, 0.13),
          new THREE.MeshBasicMaterial({ color: 0x160f0c, side: THREE.DoubleSide })
        );
        hpBarFill = new THREE.Mesh(
          new THREE.PlaneGeometry(1.08, 0.08),
          new THREE.MeshBasicMaterial({ color: 0xe64840, side: THREE.DoubleSide })
        );
        hpBarFill.position.z = 0.01;
        hpBarGroup.add(bg, hpBarFill);
        hpBarGroup.visible = false;
        root.add(hpBarGroup);
      }

      const y = getHeight(cfg.x, cfg.z);
      root.position.set(cfg.x, y, cfg.z);
      this.scene.add(root);

      if (anim) {
        anim.play('idle', { fade: 0 });
        anim.mixer.update(0.1 + i * 0.37);
      }

      const maxHp = Math.round(cfg.hp * diffConfig.enemyHp);
      this.enemies.push({
        ...cfg,
        root,
        group,
        model,
        anim,
        bossAura,
        teleRing,
        hpBarGroup,
        hpBarFill,
        homeX: cfg.x,
        homeZ: cfg.z,
        x: cfg.x,
        z: cfg.z,
        rotY: 0,
        hp: maxHp,
        maxHp,
        alive: true,
        state: 'idle',
        stateTimer: 0,
        attackCooldown: 0.6,
        hitFlash: 0,
        knockX: 0,
        knockZ: 0,
        respawnTimer: 0,
        phase: i * 0.9,
      });
    }
  }

  startTravisSpar(diffConfig) {
    const npc = this.npcs.find((n) => n.id === 'travis');
    if (!npc) return null;
    npc.root.visible = false;

    const gltf = this.modelCache.get(npc.model);
    const { group, model, anim } = this.cloneCharacter(gltf, 2.08, false, this.sharedMeshyIdleClip);
    const root = new THREE.Group();
    root.add(group);

    const teleRing = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.75, 24),
      new THREE.MeshBasicMaterial({ color: 0xff9a36, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
    );
    teleRing.rotation.x = -Math.PI / 2;
    teleRing.position.y = 0.08;
    teleRing.visible = false;
    root.add(teleRing);

    const sx = 34, sz = 71;
    root.position.set(sx, getHeight(sx, sz), sz);
    this.scene.add(root);

    if (anim) {
      anim.play('idle', { fade: 0 });
      anim.mixer.update(0.02);
    }

    const maxHp = Math.round(205 * diffConfig.enemyHp);
    this.sparringTravis = {
      id: 'travis_spar',
      type: 'spar',
      name: 'Travis — Arena Master',
      region: 'outpost',
      isBoss: true,
      root, group, model, anim, teleRing,
      homeX: sx, homeZ: sz,
      x: sx, z: sz,
      rotY: -1.45,
      hp: maxHp, maxHp,
      dmg: 18, speed: 4.3, range: 2.8, height: 2.08,
      gold: 40, shardChance: 0,
      alive: true, state: 'idle', stateTimer: 0, attackCooldown: 0.9,
      hitFlash: 0, knockX: 0, knockZ: 0,
      phase: 0,
    };
    return this.sparringTravis;
  }

  endTravisSpar() {
    if (this.sparringTravis) {
      this.scene.remove(this.sparringTravis.root);
      this.sparringTravis = null;
    }
    const npc = this.npcs.find((n) => n.id === 'travis');
    if (npc) npc.root.visible = true;
  }

  spawnBurst(x, y, z, colorHex, count = 8, speed = 4.2) {
    const geo = new THREE.OctahedronGeometry(0.11, 0);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.7);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * sp,
        vy: 1.8 + Math.random() * 3.0,
        vz: Math.sin(a) * sp,
        life: 0.34 + Math.random() * 0.22,
        maxLife: 0.56,
      });
    }
  }

  flashModel(model, hexColor) {
    model.traverse((o) => {
      if (o.isMesh && o.material && o.material.emissive) {
        o.material.emissive.setHex(hexColor);
        o.material.emissiveIntensity = hexColor ? 0.95 : 0;
      }
    });
  }

  clearFlash(model) {
    model.traverse((o) => {
      if (o.isMesh && o.material && o.material.emissive && o.userData.origEmissive) {
        o.material.emissive.copy(o.userData.origEmissive);
        o.material.emissiveIntensity = 0;
      }
    });
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 9.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.05, p.life / p.maxLife));
    }
  }

  updateNPCs(dt, elapsed, heroX, heroZ) {
    for (const n of this.npcs) {
      if (this.sparringTravis && n.id === 'travis') {
        n.root.visible = false;
        continue;
      }
      const dist = Math.hypot(heroX - n.x, heroZ - n.z);
      n.root.visible = dist < 35;
      if (!n.root.visible) continue;

      if (n.anim) n.anim.mixer.update(dt);
      n.marker.position.y = n.height + 0.55 + Math.sin(elapsed * 2.6 + n.phase) * 0.09;
      n.marker.rotation.y = elapsed * 1.6;

      if (dist < 6.5) {
        const targetRot = Math.atan2(heroX - n.x, heroZ - n.z);
        let diff = targetRot - n.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.root.rotation.y += diff * Math.min(1, dt * 6);
      }
    }
  }
}
