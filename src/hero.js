import * as THREE from "three";
import { cloneGLB } from "./assets.js";
import { sfx } from "./audio.js";

// Build crisp, unmistakable 3D weapons with exact hilt-at-origin (0,0,0) and blade pointing along +Y
function createWeaponMesh(id) {
  const g = new THREE.Group();
  g.name = "weapon_" + id;

  if (id === "stick") {
    const wood = new THREE.MeshStandardMaterial({ color: 0x7b522c, roughness: 0.78 });
    const wrap = new THREE.MeshStandardMaterial({ color: 0x3b2615, roughness: 0.9 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x5c646d, metalness: 0.65, roughness: 0.4 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.45, 8), wood);
    shaft.position.y = 0.42;
    shaft.castShadow = true;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.28, 8), wrap);
    grip.position.y = 0.02;
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.09, 8), iron);
    capTop.position.y = 1.12;
    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.028, 0.08, 8), iron);
    capBot.position.y = -0.28;
    g.add(shaft, grip, capTop, capBot);
    return g;
  }

  if (id === "cudgel") {
    const wood = new THREE.MeshStandardMaterial({ color: 0x4f3622, roughness: 0.85 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x4a4f57, metalness: 0.75, roughness: 0.35 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x2c1b10, roughness: 0.92 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.46, 8), gripMat);
    handle.position.y = 0.14;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.042, 0.68, 9), wood);
    head.position.y = 0.66;
    head.castShadow = true;
    const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.093, 0.085, 0.07, 9), iron);
    band1.position.y = 0.84;
    const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.073, 0.064, 0.07, 9), iron);
    band2.position.y = 0.56;
    g.add(handle, head, band1, band2);
    // Steel spikes around club head
    const spikeGeom = new THREE.ConeGeometry(0.018, 0.075, 5);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(spikeGeom, iron);
      sp.position.set(Math.cos(a) * 0.085, 0.78 + (i % 2) * 0.10, Math.sin(a) * 0.085);
      sp.rotation.z = -Math.cos(a) * 1.3;
      sp.rotation.x = Math.sin(a) * 1.3;
      g.add(sp);
    }
    return g;
  }

  if (id === "longsword") {
    const steel = new THREE.MeshStandardMaterial({ color: 0xdbe6f2, metalness: 0.88, roughness: 0.18 });
    const fuller = new THREE.MeshStandardMaterial({ color: 0x9aa9ba, metalness: 0.82, roughness: 0.25 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xd9ad4e, metalness: 0.82, roughness: 0.28 });
    const leather = new THREE.MeshStandardMaterial({ color: 0x4b2e19, roughness: 0.85 });

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.26, 8), leather);
    grip.position.y = -0.02;
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), brass);
    pommel.position.y = -0.17;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.036, 0.048), brass);
    guard.position.y = 0.12;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.96, 0.018), steel);
    blade.position.y = 0.62;
    blade.castShadow = true;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.82, 0.022), fuller);
    ridge.position.y = 0.58;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.18, 4), steel);
    tip.rotation.y = Math.PI / 4;
    tip.scale.set(1, 1, 0.28);
    tip.position.y = 1.19;
    g.add(grip, pommel, guard, blade, ridge, tip);
    return g;
  }

  // tideBlade: Smuggler's Tide-Steel Shortblade (curved dark-steel hunter's blade with sea-gold guard & fuller)
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x4c6e85, metalness: 0.92, roughness: 0.16, emissive: 0x0b1f2e, emissiveIntensity: 0.35 });
  const seaGold = new THREE.MeshStandardMaterial({ color: 0xebc265, metalness: 0.88, roughness: 0.22 });
  const darkWrap = new THREE.MeshStandardMaterial({ color: 0x1e2833, roughness: 0.85 });

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.023, 0.24, 8), darkWrap);
  grip.position.y = -0.02;
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), seaGold);
  pommel.position.y = -0.15;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.034, 0.044), seaGold);
  guard.position.y = 0.11;
  guard.rotation.z = 0.18;

  const bladeLow = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.44, 0.017), darkSteel);
  bladeLow.position.set(0.008, 0.34, 0);
  bladeLow.rotation.z = -0.04;
  bladeLow.castShadow = true;

  const bladeMid = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.42, 0.016), darkSteel);
  bladeMid.position.set(0.042, 0.74, 0);
  bladeMid.rotation.z = -0.12;
  bladeMid.castShadow = true;

  const goldFuller = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.66, 0.022), seaGold);
  goldFuller.position.set(0.022, 0.50, 0);
  goldFuller.rotation.z = -0.07;

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.19, 4), darkSteel);
  tip.rotation.y = Math.PI / 4;
  tip.rotation.z = -0.22;
  tip.scale.set(1, 1, 0.26);
  tip.position.set(0.088, 1.02, 0);

  g.add(grip, pommel, guard, bladeLow, bladeMid, goldFuller, tip);
  return g;
}

export class HeroController {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.model = null;
    this.mixer = null;
    this.actions = {};
    this.activeClip = null;
    this.bones = {};
    this.weaponMount = new THREE.Group();
    this.weaponId = null;
    this.weaponMesh = null;

    // Movement & combat state
    this.pos = new THREE.Vector3(0, 0, -38);
    this.yaw = 0;
    this.speed = 0;
    this.radius = 0.55;

    // 3-hit melee combo
    this.attackTimer = 0;
    this.attackDur = 0;
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.attackDidHit = false;
    this.attackHitTime = 0;
    this.currentAttackLunge = 0;

    // Dodge & Block / Parry
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.dodgeDir = new THREE.Vector3(0, 0, 1);
    this.invulnTimer = 0;
    this.isBlocking = false;
    this.parryWindow = 0;

    // Visual slash arc & hit sparks
    this.slashArc = this._createSlashArc();
    this.group.add(this.slashArc);
    this.slashArcTimer = 0;

    this.sparks = this._createSparkPool();
    this.scene.add(this.sparks.mesh);

    this.loadedGender = null;
    this.animDebug = { clips: [], active: "", runTime: 0, rightHandBone: "" };
  }

  _createSlashArc() {
    const geom = new THREE.RingGeometry(0.85, 2.05, 18, 1, -Math.PI * 0.45, Math.PI * 0.9);
    geom.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffe49e,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.y = 1.05;
    mesh.visible = false;
    return mesh;
  }

  _createSparkPool() {
    const count = 24;
    const geom = new THREE.OctahedronGeometry(0.06, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffdf7a });
    const mesh = new THREE.InstancedMesh(geom, mat, count);
    mesh.frustumCulled = false;
    const items = [];
    const dummy = new THREE.Object3D();
    dummy.scale.set(0, 0, 0);
    dummy.updateMatrix();
    for (let i = 0; i < count; i++) {
      items.push({ life: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3() });
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    return { mesh, items, dummy };
  }

  spawnSparks(worldPos, colorHex = 0xffdf7a) {
    this.sparks.mesh.material.color.setHex(colorHex);
    let spawned = 0;
    for (const p of this.sparks.items) {
      if (p.life <= 0 && spawned < 10) {
        p.life = 0.28 + Math.random() * 0.14;
        p.pos.copy(worldPos);
        const a = Math.random() * Math.PI * 2;
        const spd = 2.5 + Math.random() * 4.5;
        p.vel.set(Math.cos(a) * spd, 2.2 + Math.random() * 3.0, Math.sin(a) * spd);
        spawned++;
      }
    }
  }

  async load(gender = "male", weaponId = "stick") {
    if (this.loadedGender === gender && this.model) {
      this.equipWeapon(weaponId);
      return;
    }
    if (this.model) {
      this.group.remove(this.model);
      this.model = null;
    }

    const url = gender === "female" ? "models/female.glb" : "models/male.glb";
    const { group: wrapper, animations } = await cloneGLB(url, 1.82, true);
    this.model = wrapper;
    this.group.add(wrapper);
    this.loadedGender = gender;

    this.mixer = new THREE.AnimationMixer(wrapper);
    this.actions = {};
    this.animDebug.clips = animations.map((a) => a.name);

    for (const clip of animations) {
      const action = this.mixer.clipAction(clip);
      this.actions[clip.name] = action;
    }

    // Locate skeleton bones
    this.bones = {};
    wrapper.traverse((o) => {
      if (o.isBone) {
        if (/RightHand$/i.test(o.name)) this.bones.rightHand = o;
        else if (/RightForeArm$/i.test(o.name)) this.bones.rightForeArm = o;
        else if (/RightArm$/i.test(o.name)) this.bones.rightArm = o;
        else if (/LeftForeArm$/i.test(o.name)) this.bones.leftForeArm = o;
        else if (/LeftArm$/i.test(o.name)) this.bones.leftArm = o;
        else if (/Spine1$/i.test(o.name)) this.bones.spine1 = o;
      }
    });

    if (this.bones.rightHand) {
      this.animDebug.rightHandBone = this.bones.rightHand.name;
      // Compensate for Mixamo bone world scale so weapon is exact real-world meters
      wrapper.updateMatrixWorld(true);
      const ws = new THREE.Vector3();
      this.bones.rightHand.getWorldScale(ws);
      const inv = ws.x > 0.0001 ? 1 / ws.x : 1;
      this.weaponMount.scale.set(inv, inv, inv);
      // Seat hilt cleanly inside right palm, blade pointing outward/forward naturally
      this.weaponMount.position.set(0, 0.07 * inv, 0.02 * inv);
      this.weaponMount.rotation.set(Math.PI * 0.46, 0.12, -0.15);
      this.bones.rightHand.add(this.weaponMount);
    } else {
      this.weaponMount.position.set(0.32, 0.96, 0.25);
      this.weaponMount.rotation.set(0.6, 0, 0);
      this.group.add(this.weaponMount);
    }

    this.equipWeapon(weaponId);
    this._play("idle", 0.01, true);
  }

  equipWeapon(weaponId) {
    if (this.weaponId === weaponId && this.weaponMesh) return;
    if (this.weaponMesh) {
      this.weaponMount.remove(this.weaponMesh);
    }
    this.weaponId = weaponId;
    this.weaponMesh = createWeaponMesh(weaponId);
    this.weaponMount.add(this.weaponMesh);
  }

  _play(name, fade = 0.14, loop = true, timeScale = 1.0) {
    const next = this.actions[name] || this.actions.idle;
    if (!next) return;
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = !loop;
    next.timeScale = timeScale;
    if (this.activeClip === name) return;
    const prev = this.actions[this.activeClip];
    next.reset().play();
    if (prev && prev !== next) {
      prev.crossFadeTo(next, fade, false);
    }
    this.activeClip = name;
    this.animDebug.active = name;
  }

  triggerAttack(stats, nearestEnemy = null) {
    if (this.dodgeTimer > 0) return false;
    // Allow responsive combo chaining in the final 35% of the current swing
    if (this.attackTimer > this.attackDur * 0.35) return false;

    this.isBlocking = false;
    // Gentle auto-face toward nearest enemy within strike range + 2.4m so phone hits connect cleanly!
    if (nearestEnemy) {
      const dx = nearestEnemy.pos.x - this.pos.x;
      const dz = nearestEnemy.pos.z - this.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= stats.reach + 2.4) {
        this.yaw = Math.atan2(dx, dz);
      }
    }

    const step = this.comboResetTimer > 0 ? (this.comboStep + 1) % 3 : 0;
    this.comboStep = step;
    const spd = stats.swingSpeed || 1.0;

    const clipNames = ["slash", "attack_high", "heavy"];
    const baseDurs = [0.36, 0.38, 0.50];
    this.attackDur = baseDurs[step] / spd;
    this.attackTimer = this.attackDur;
    this.attackHitTime = this.attackDur * 0.58;
    this.attackDidHit = false;
    this.comboResetTimer = this.attackDur + 0.55;
    this.currentAttackLunge = step === 2 ? 4.4 : 2.6;

    const clip = this.actions[clipNames[step]] ? clipNames[step] : "slash";
    const action = this.actions[clip];
    if (action) {
      action.reset().setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.timeScale = 1.35 * spd;
      const prev = this.actions[this.activeClip];
      if (prev && prev !== action) prev.crossFadeTo(action, 0.08, false);
      action.play();
      this.activeClip = clip;
      this.animDebug.active = clip;
    }

    // Show luminous weapon swing arc
    const arcColors = { stick: 0xf0c97a, cudgel: 0xffa654, longsword: 0xe8f4ff, tideBlade: 0x76dcff };
    this.slashArc.material.color.setHex(arcColors[this.weaponId] || 0xffe49e);
    this.slashArc.material.opacity = 0.78;
    this.slashArc.visible = true;
    this.slashArc.rotation.set(step === 1 ? 0.35 : (step === 2 ? -0.22 : 0), step === 1 ? 0.4 : -0.4, step === 1 ? 0.25 : 0);
    const scaleR = (stats.reach || 2.1) / 2.0;
    this.slashArc.scale.set(scaleR, 1, scaleR);
    this.slashArcTimer = 0.22;

    sfx.swing(step, this.weaponId === "longsword" || this.weaponId === "tideBlade");
    return true;
  }

  triggerDodge(moveX, moveZ) {
    if (this.dodgeCooldown > 0 || this.dodgeTimer > 0) return false;
    this.isBlocking = false;
    this.attackTimer = 0;
    this.dodgeTimer = 0.30;
    this.dodgeCooldown = 0.55;
    this.invulnTimer = 0.34;
    if (Math.hypot(moveX, moveZ) > 0.15) {
      this.dodgeDir.set(moveX, 0, moveZ).normalize();
      this.yaw = Math.atan2(this.dodgeDir.x, this.dodgeDir.z);
    } else {
      this.dodgeDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    }
    this._play(this.actions.jump ? "jump" : "run", 0.06, false, 1.5);
    sfx.dodge();
    return true;
  }

  setBlocking(active) {
    if (active && !this.isBlocking && this.dodgeTimer <= 0 && this.attackTimer <= 0) {
      this.isBlocking = true;
      this.parryWindow = 0.24; // Timed block triggers Parry Stagger!
      this._play(this.actions.block ? "block" : "idle", 0.08, true, 1.0);
    } else if (!active && this.isBlocking) {
      this.isBlocking = false;
      this.parryWindow = 0;
    }
  }

  update(dt, moveVec, stats, terrainYFn, resolveCollidersFn, onAttackHitCheck) {
    if (this.dodgeCooldown > 0) this.dodgeCooldown -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.parryWindow > 0) this.parryWindow -= dt;
    if (this.comboResetTimer > 0) this.comboResetTimer -= dt;

    let moveSpeed = 0;
    const baseRun = 7.4 * (stats.speedMult || 1.0);

    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      const dashSpd = 14.5;
      this.pos.x += this.dodgeDir.x * dashSpd * dt;
      this.pos.z += this.dodgeDir.z * dashSpd * dt;
      moveSpeed = dashSpd;
    } else if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      // Forward lunge during swing start
      if (this.attackTimer > this.attackDur * 0.52) {
        this.pos.x += Math.sin(this.yaw) * this.currentAttackLunge * dt;
        this.pos.z += Math.cos(this.yaw) * this.currentAttackLunge * dt;
      }
      // Hit frame check
      if (!this.attackDidHit && this.attackTimer <= this.attackHitTime) {
        this.attackDidHit = true;
        if (onAttackHitCheck) onAttackHitCheck(this.comboStep);
      }
      if (this.attackTimer <= 0) {
        this.activeClip = null; // return to idle/run cleanly
      }
    } else {
      const mag = Math.hypot(moveVec.x, moveVec.z);
      if (mag > 0.12) {
        const effSpd = this.isBlocking ? baseRun * 0.45 : baseRun * Math.min(1, mag);
        const nx = moveVec.x / mag;
        const nz = moveVec.z / mag;
        this.pos.x += nx * effSpd * dt;
        this.pos.z += nz * effSpd * dt;
        moveSpeed = effSpd;

        const targetYaw = Math.atan2(nx, nz);
        let diff = targetYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * Math.min(1, dt * 13);

        if (!this.isBlocking) {
          this._play("run", 0.14, true, Math.max(0.85, effSpd / 6.2));
        }
      } else {
        if (this.isBlocking) {
          this._play(this.actions.block ? "block" : "idle", 0.1, true, 1.0);
        } else {
          this._play("idle", 0.14, true, 1.0);
        }
      }
    }

    this.speed = moveSpeed;
    resolveCollidersFn(this.pos, this.radius);
    this.pos.y = terrainYFn(this.pos.x, this.pos.z);

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;

    if (this.mixer) {
      this.mixer.update(dt);
      if (this.activeClip === "run" && this.actions.run) {
        this.animDebug.runTime = this.actions.run.time;
      }
      // POST-MIXER NATURAL IDLE POSE:
      // Mixamo's baked 'idle' is a hunched two-handed combat crouch; relax spine & arms so Ash stands tall & natural with weapon at right side!
      if (this.activeClip === "idle") {
        const qId = new THREE.Quaternion();
        if (this.bones.spine1) this.bones.spine1.quaternion.slerp(qId, 0.72);
        if (this.bones.leftArm) {
          const qL = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.10, 0.0, 1.24));
          this.bones.leftArm.quaternion.slerp(qL, 0.88);
        }
        if (this.bones.leftForeArm) {
          const qLF = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.14, 0.0, 0.08));
          this.bones.leftForeArm.quaternion.slerp(qLF, 0.88);
        }
        if (this.bones.rightArm) {
          const qR = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, 0.0, -1.16));
          this.bones.rightArm.quaternion.slerp(qR, 0.88);
        }
        if (this.bones.rightForeArm) {
          const qRF = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.32, 0.0, -0.06));
          this.bones.rightForeArm.quaternion.slerp(qRF, 0.88);
        }
      }
    }

    // Animate slash arc
    if (this.slashArcTimer > 0) {
      this.slashArcTimer -= dt;
      this.slashArc.rotation.y += dt * (this.comboStep === 1 ? -11 : 11);
      this.slashArc.material.opacity = Math.max(0, (this.slashArcTimer / 0.22) * 0.78);
      if (this.slashArcTimer <= 0) this.slashArc.visible = false;
    }

    // Animate hit sparks
    let sparksDirty = false;
    const { items, dummy, mesh } = this.sparks;
    for (let i = 0; i < items.length; i++) {
      const p = items[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vel.y -= 12 * dt;
        p.pos.addScaledVector(p.vel, dt);
        const s = Math.max(0, p.life * 3.5);
        dummy.position.copy(p.pos);
        dummy.scale.set(s, s, s);
        dummy.rotation.y += dt * 8;
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        sparksDirty = true;
      }
    }
    if (sparksDirty) mesh.instanceMatrix.needsUpdate = true;
  }
}
