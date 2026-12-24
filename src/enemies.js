import * as THREE from "three";
import { cloneGLB } from "./assets.js";
import { DIFFICULTY_CFG } from "./data.js";

const ENEMY_SPECS = {
  goblin: {
    name: "Goblin Scavenger", tier: "normal", url: "models/goblin_scavenger.glb",
    height: 1.38, baseHp: 55, dmg: 12, speed: 4.5, aggroR: 15, attackR: 2.0,
    windup: 0.45, cooldown: 1.35, xp: 24, coin: 8, weapon: "club"
  },
  wolf: {
    name: "Timberfang Wolf", tier: "normal", url: "models/timberfang_wolf.glb",
    height: 1.05, baseHp: 65, dmg: 14, speed: 5.8, aggroR: 17, attackR: 2.1,
    windup: 0.38, cooldown: 1.25, xp: 28, coin: 6, weapon: null
  },
  alpha: {
    name: "Timberfang Alpha", tier: "boss", url: "models/timberfang_wolf.glb",
    height: 1.38, baseHp: 120, dmg: 22, speed: 6.4, aggroR: 18, attackR: 2.4,
    windup: 0.44, cooldown: 1.15, xp: 75, coin: 22, tint: 0x3b444f, weapon: null, doubleBite: true
  },
  brute: {
    name: "Goblin Raider Brute", tier: "boss", url: "models/goblin_scavenger.glb",
    height: 1.88, baseHp: 150, dmg: 26, speed: 4.1, aggroR: 18, attackR: 2.6,
    windup: 0.62, cooldown: 1.55, xp: 100, coin: 35, tint: 0x993832, weapon: "heavyClub", isBrute: true
  }
};

function makeEnemyClub(heavy = false) {
  const g = new THREE.Group();
  const matW = new THREE.MeshStandardMaterial({ color: heavy ? 0x3d2818 : 0x5c3e24, roughness: 0.85 });
  const matI = new THREE.MeshStandardMaterial({ color: heavy ? 0x5c646d : 0x454a52, metalness: 0.78, roughness: 0.32 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(heavy ? 0.045 : 0.03, heavy ? 0.035 : 0.025, heavy ? 1.05 : 0.72, 7), matW);
  shaft.position.y = heavy ? 0.45 : 0.32;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(heavy ? 0.09 : 0.055, heavy ? 0.075 : 0.045, heavy ? 0.24 : 0.14, 7), matI);
  band.position.y = heavy ? 0.82 : 0.58;
  g.add(shaft, band);
  return g;
}

export class EnemyManager {
  constructor(scene, overlayEl) {
    this.scene = scene;
    this.overlayEl = overlayEl;
    this.enemies = [];
    this.projVec = new THREE.Vector3();
  }

  clear() {
    for (const e of this.enemies) {
      this.scene.remove(e.group);
      if (e.hpEl && e.hpEl.parentNode) e.hpEl.parentNode.removeChild(e.hpEl);
    }
    this.enemies = [];
  }

  async spawn(kind, x, z, terrainYFn, difficulty = "normal", tag = "") {
    const spec = ENEMY_SPECS[kind];
    if (!spec) return null;
    const diff = DIFFICULTY_CFG[difficulty] || DIFFICULTY_CFG.normal;
    const { group: wrapper, animations } = await cloneGLB(spec.url, spec.height, true);

    // Distinct visual tinting for Alpha & Brute
    const origMats = [];
    wrapper.traverse((o) => {
      if (o.isMesh && o.material) {
        o.material = o.material.clone();
        if (spec.tint) {
          o.material.color.multiply(new THREE.Color(spec.tint)).multiplyScalar(1.35);
        }
        origMats.push({ mat: o.material, emissive: o.material.emissive ? o.material.emissive.clone() : new THREE.Color(0) });
      }
    });

    // Attach 3D weapon club to Goblin Scavenger / Raider Brute right hand
    let glintMesh = null;
    if (spec.weapon) {
      let rHand = null;
      wrapper.traverse((o) => { if (o.isBone && /RightHand$/i.test(o.name)) rHand = o; });
      const club = makeEnemyClub(spec.weapon === "heavyClub");
      if (rHand) {
        wrapper.updateMatrixWorld(true);
        const ws = new THREE.Vector3();
        rHand.getWorldScale(ws);
        const inv = ws.x > 0.0001 ? 1 / ws.x : 1;
        club.scale.set(inv, inv, inv);
        club.rotation.set(Math.PI * 0.45, 0, 0);
        rHand.add(club);
      } else {
        club.position.set(0.35, spec.height * 0.55, 0.25);
        wrapper.add(club);
      }
      // Natural windup weapon glint (replaces ground rings on Normal/Hero!)
      glintMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshBasicMaterial({ color: 0xfff0b3, transparent: true, opacity: 0 })
      );
      glintMesh.position.set(0, spec.weapon === "heavyClub" ? 0.95 : 0.65, 0);
      club.add(glintMesh);
    } else {
      // Eye/fang windup glint for Wolves / Alpha
      glintMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.12, 0),
        new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0 })
      );
      glintMesh.position.set(0, spec.height * 0.72, 0.45);
      wrapper.add(glintMesh);
    }

    // Squire-only telegraph ring (strictly hidden on Normal & Hero!)
    const ringGeom = new THREE.RingGeometry(spec.attackR - 0.14, spec.attackR, 28);
    ringGeom.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const squireRing = new THREE.Mesh(ringGeom, ringMat);
    squireRing.position.y = 0.08;
    squireRing.visible = false;
    wrapper.add(squireRing);

    const mixer = new THREE.AnimationMixer(wrapper);
    const actions = {};
    for (const c of animations) actions[c.name.toLowerCase()] = mixer.clipAction(c);
    const walkAct = actions.run || actions.walk || Object.values(actions)[0];
    if (walkAct) walkAct.play();

    const y = terrainYFn(x, z);
    wrapper.position.set(x, y, z);
    this.scene.add(wrapper);

    // Floating HP bar DOM element
    const hpEl = document.createElement("div");
    hpEl.className = "enemy-hp-bar hidden";
    hpEl.innerHTML = '<div class="enemy-hp-name ' + (spec.tier === "boss" ? "tier-boss" : "") + '">' + spec.name + '</div><div class="enemy-hp-track"><div class="enemy-hp-fill" style="width:100%"></div></div>';
    this.overlayEl.appendChild(hpEl);

    const maxHp = Math.round(spec.baseHp * diff.enemyHpMult);
    const enemy = {
      id: kind + "_" + Math.random().toString(36).slice(2, 7),
      kind, tag, spec,
      group: wrapper,
      mixer, walkAct, origMats, glintMesh, squireRing,
      hpEl, hpFill: hpEl.querySelector(".enemy-hp-fill"),
      pos: new THREE.Vector3(x, y, z),
      home: new THREE.Vector3(x, y, z),
      yaw: Math.random() * Math.PI * 2,
      radius: spec.height * 0.36,
      hp: maxHp, maxHp,
      alive: true,
      engaged: false,
      state: "idle", // idle | chase | windup | recover | stagger | dead
      stateTimer: 0,
      hitFlash: 0,
      parryOpen: 0,
      vel: new THREE.Vector3(),
      comboBitePending: false
    };
    this.enemies.push(enemy);
    return enemy;
  }

  getNearestAlive(pos, maxDist = 999) {
    let best = null, bestD = maxDist;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  damageEnemy(enemy, amount, knockDir, knockStrength = 1.0, isHeavy = false) {
    if (!enemy || !enemy.alive) return { killed: false, dealt: 0 };
    const bonus = enemy.parryOpen > 0 ? 1.35 : 1.0;
    const dealt = Math.max(1, Math.round(amount * bonus));
    enemy.hp = Math.max(0, enemy.hp - dealt);
    enemy.engaged = true;
    enemy.hitFlash = 0.16;

    // Knockback + Stagger
    const kb = (enemy.spec.isBrute ? 3.2 : 5.4) * knockStrength * (isHeavy ? 1.4 : 1.0);
    enemy.vel.set(knockDir.x * kb, 0, knockDir.z * kb);
    if (isHeavy || knockStrength >= 1.4 || enemy.parryOpen > 0) {
      enemy.state = "stagger";
      enemy.stateTimer = enemy.spec.isBrute ? 0.45 : 0.65;
    }

    if (enemy.hp <= 0) {
      enemy.alive = false;
      enemy.state = "dead";
      enemy.stateTimer = 1.2;
      enemy.squireRing.visible = false;
      enemy.hpEl.classList.add("hidden");
      return { killed: true, dealt };
    }
    return { killed: false, dealt };
  }

  applyParryStagger(enemy) {
    if (!enemy || !enemy.alive) return;
    enemy.state = "stagger";
    enemy.stateTimer = 1.8;
    enemy.parryOpen = 1.8;
    enemy.hitFlash = 0.25;
  }

  update(dt, hero, difficulty, terrainYFn, resolveCollidersFn, camera, onHitHero) {
    const diff = DIFFICULTY_CFG[difficulty] || DIFFICULTY_CFG.normal;
    const showHelperRing = !!diff.helperRings;

    for (const e of this.enemies) {
      // Hit flash decay
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        const f = Math.max(0, e.hitFlash / 0.16);
        for (const m of e.origMats) {
          if (m.mat.emissive) m.mat.emissive.setRGB(f * 0.9, f * 0.35, f * 0.2);
        }
      } else {
        for (const m of e.origMats) {
          if (m.mat.emissive) m.mat.emissive.copy(m.emissive);
        }
      }

      if (!e.alive) {
        e.stateTimer -= dt;
        e.group.rotation.x = Math.min(Math.PI * 0.48, e.group.rotation.x + dt * 3.8);
        e.group.position.y = e.pos.y - Math.max(0, (1.2 - e.stateTimer) * 0.25);
        if (e.stateTimer <= 0) e.group.visible = false;
        continue;
      }

      if (e.parryOpen > 0) e.parryOpen -= dt;

      // Apply knockback velocity
      if (e.vel.lengthSq() > 0.01) {
        e.pos.x += e.vel.x * dt;
        e.pos.z += e.vel.z * dt;
        e.vel.multiplyScalar(Math.max(0, 1 - dt * 8));
      }

      const dx = hero.pos.x - e.pos.x;
      const dz = hero.pos.z - e.pos.z;
      const dist = Math.hypot(dx, dz);

      if (dist < e.spec.aggroR) e.engaged = true;
      if (dist > e.spec.aggroR * 2.1) e.engaged = false;

      let moving = false;
      e.squireRing.visible = false;
      if (e.glintMesh) e.glintMesh.material.opacity = 0;

      if (e.state === "stagger") {
        e.stateTimer -= dt;
        e.group.rotation.x = -0.22;
        if (e.stateTimer <= 0) {
          e.group.rotation.x = 0;
          e.state = "chase";
        }
      } else if (e.state === "windup") {
        e.stateTimer -= dt;
        e.yaw = Math.atan2(dx, dz);
        // Physical windup silhouette lean + weapon/eye glint (no rings on Normal/Hero!)
        const p = 1 - Math.max(0, e.stateTimer / e.spec.windup);
        e.group.rotation.x = -0.35 * p;
        if (e.glintMesh) {
          e.glintMesh.material.opacity = 0.4 + 0.6 * Math.sin(p * Math.PI);
          const gs = 0.8 + p * 0.9;
          e.glintMesh.scale.set(gs, gs, gs);
        }
        if (showHelperRing) e.squireRing.visible = true;

        if (e.stateTimer <= 0) {
          e.group.rotation.x = 0.28;
          // Lunge forward slightly and check hit
          e.pos.x += Math.sin(e.yaw) * 0.65;
          e.pos.z += Math.cos(e.yaw) * 0.65;
          const hitDist = Math.hypot(hero.pos.x - e.pos.x, hero.pos.z - e.pos.z);
          if (hitDist <= e.spec.attackR + 0.75) {
            const rawDmg = Math.round(e.spec.dmg * diff.enemyDmgMult);
            onHitHero(e, rawDmg);
          }
          if (e.spec.doubleBite && !e.comboBitePending && e.state !== "stagger") {
            e.comboBitePending = true;
            e.state = "windup";
            e.stateTimer = 0.34;
          } else {
            e.comboBitePending = false;
            if (e.state !== "stagger") {
              e.state = "recover";
              e.stateTimer = e.spec.cooldown;
            }
          }
        }
      } else if (e.state === "recover") {
        e.stateTimer -= dt;
        e.group.rotation.x *= Math.max(0, 1 - dt * 8);
        if (e.stateTimer <= 0) e.state = "chase";
      } else if (e.engaged) {
        e.yaw = Math.atan2(dx, dz);
        if (dist <= e.spec.attackR) {
          e.state = "windup";
          e.stateTimer = e.spec.windup;
        } else {
          const spd = e.spec.speed;
          e.pos.x += (dx / dist) * spd * dt;
          e.pos.z += (dz / dist) * spd * dt;
          moving = true;
        }
      } else {
        // Gentle patrol around home
        const hx = e.home.x - e.pos.x;
        const hz = e.home.z - e.pos.z;
        const hd = Math.hypot(hx, hz);
        if (hd > 2.5) {
          e.pos.x += (hx / hd) * 1.8 * dt;
          e.pos.z += (hz / hd) * 1.8 * dt;
          e.yaw = Math.atan2(hx, hz);
          moving = true;
        }
      }

      resolveCollidersFn(e.pos, e.radius);
      e.pos.y = terrainYFn(e.pos.x, e.pos.z);
      e.group.position.copy(e.pos);
      e.group.rotation.y = e.yaw;

      if (e.mixer) {
        e.mixer.update(moving ? dt * 1.15 : dt * 0.25);
      }

      // Project floating HP bar when engaged or damaged
      if ((e.engaged || e.hp < e.maxHp) && dist < 26) {
        this.projVec.set(e.pos.x, e.pos.y + e.spec.height + 0.55, e.pos.z);
        this.projVec.project(camera);
        if (this.projVec.z < 1) {
          const sx = (this.projVec.x * 0.5 + 0.5) * window.innerWidth;
          const sy = (-this.projVec.y * 0.5 + 0.5) * window.innerHeight;
          e.hpEl.style.left = sx + "px";
          e.hpEl.style.top = sy + "px";
          e.hpFill.style.width = Math.max(0, (e.hp / e.maxHp) * 100) + "%";
          e.hpEl.classList.remove("hidden");
        } else {
          e.hpEl.classList.add("hidden");
        }
      } else {
        e.hpEl.classList.add("hidden");
      }
    }
  }
}
