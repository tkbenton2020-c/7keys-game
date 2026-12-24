import * as THREE from "three";
import {
  SAVE_KEY, ITEMS, SECRETS, createDefaultState, getDerivedStats, saveToKey, loadFromKey
} from "./data.js";
import { sfx } from "./audio.js";
import { getHeight, resolveCollisions } from "./terrain.js";
import { HeroController } from "./hero.js";
import { WorldBuilder } from "./world.js";
import { EnemyManager } from "./enemies.js";
import { FogMap } from "./fog.js";
import { GameUI } from "./ui.js";

class SevenKeysGame {
  constructor() {
    this.state = createDefaultState();
    this.running = false;
    this.keys = {};
    this.cameraDist = 7.4;
    this.cameraHeight = 3.8;
    this.cameraOverride = null;
    this.companionCooldown = 0;
    this.autosaveTimer = 0;
    this.projVec = new THREE.Vector3();

    this._initRenderer();
    this.hero = new HeroController(this.scene);
    this.world = new WorldBuilder(this.scene);
    this.enemies = new EnemyManager(this.scene, document.getElementById("world-overlays"));
    this.fog = new FogMap();

    this.ui = new GameUI({
      getState: () => this.state,
      onNewGame: (opts) => this.startNewGame(opts),
      onContinue: () => this.continueGame(),
      onAttack: () => this.doAttack(),
      onDodge: () => this.doDodge(),
      onBlock: (active) => this.doBlock(active),
      onUse: () => this.doUse(),
      onTalk: () => this.doTalk(),
      onCallCompanion: () => this.callMelBow(),
      onEquipItem: (id) => this.equipItem(id),
      onDrinkTonic: () => this.drinkTonic(),
      onChangeDifficulty: (d) => { this.state.difficulty = d; this.autosave(); this.ui.toast("Difficulty: " + d.toUpperCase()); },
      onSceneJump: (target) => this.sceneJump(target),
      onLoadState: (st) => this.applyLoadedState(st),
      onRenderMap: () => this.renderMap()
    });

    window.addEventListener("error", (ev) => {
      this.ui.toast("Error: " + (ev.message || "Unexpected issue"), true);
    });

    const existing = loadFromKey(SAVE_KEY);
    this.ui.showContinueAvailable(!!existing);

    this._bindKeyboard();
    this._exposeDebugAPI();

    this.clock = new THREE.Clock();
    this._loop();
  }

  _initRenderer() {
    const canvas = document.getElementById("game-canvas");
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8bb6d8);
    this.scene.fog = new THREE.FogExp2(0x9ec0d9, 0.0052);

    this.camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.2, 340);

    const hemi = new THREE.HemisphereLight(0xd9ecff, 0x5c6a43, 0.92);
    this.scene.add(hemi);

    this.sun = new THREE.DirectionalLight(0xfff1d6, 1.65);
    this.sun.position.set(45, 72, 35);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 190;
    const d = 58;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _bindKeyboard() {
    window.addEventListener("keydown", (e) => {
      this.keys[e.code] = true;
      if (!this.running || this.ui.isAnyModalOpen()) return;
      if (e.code === "Space") { e.preventDefault(); this.doAttack(); }
      else if (e.code === "ShiftLeft" || e.code === "ShiftRight") this.doDodge();
      else if (e.code === "KeyB") this.doBlock(true);
      else if (e.code === "KeyE") this.doUse();
      else if (e.code === "KeyT") this.doTalk();
      else if (e.code === "KeyM") this.ui.openModal("map-modal");
      else if (e.code === "KeyI") this.ui.openModal("bag-modal");
    });
    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
      if (e.code === "KeyB") this.doBlock(false);
    });
  }

  async startNewGame(opts) {
    this.state = createDefaultState(opts);
    this.fog.loadFromState(this.state);
    await this.loadZone("militia", { x: 0, z: -38 });
    this.running = true;
    this.autosave();
    this.ui.toast("Welcome to Aaron's Militia Grounds!");
  }

  async continueGame() {
    const saved = loadFromKey(SAVE_KEY);
    if (!saved) return this.startNewGame({});
    await this.applyLoadedState(saved);
  }

  async applyLoadedState(saved) {
    this.state = saved;
    this.fog.loadFromState(this.state);
    await this.loadZone(this.state.zone, this.state.pos);
    this.running = true;
  }

  async loadZone(zone, spawnPos) {
    this.state.zone = zone;
    this.enemies.clear();
    await Promise.all([
      this.hero.load(this.state.gender, this.state.gear.hand),
      this.world.loadZone(zone, this.state)
    ]);

    const sx = spawnPos?.x ?? 0;
    const sz = spawnPos?.z ?? (zone === "militia" ? -38 : -88);
    this.hero.pos.set(sx, getHeight(zone, sx, sz), sz);
    this.hero.yaw = 0;

    if (zone === "pourFarm") {
      this.scene.background.setHex(0x88bddc);
      this.scene.fog.color.setHex(0x9bc8de);
    } else {
      this.scene.background.setHex(0x8eb3d2);
      this.scene.fog.color.setHex(0xa3bfd4);
    }

    const ty = (x, z) => getHeight(zone, x, z);
    if (zone === "militia") {
      await Promise.all([
        this.enemies.spawn("wolf", -36, 20, ty, this.state.difficulty, "ridgeWolf"),
        this.enemies.spawn("goblin", 32, 36, ty, this.state.difficulty, "roadScout")
      ]);
    } else {
      const spawns = [
        this.enemies.spawn("goblin", 58, 52, ty, this.state.difficulty, "orchardGoblin1"),
        this.enemies.spawn("goblin", 72, 64, ty, this.state.difficulty, "orchardGoblin2"),
        this.enemies.spawn("wolf", -64, -46, ty, this.state.difficulty, "coastWolf"),
        this.enemies.spawn("alpha", -86, -64, ty, this.state.difficulty, "seaCoveAlpha")
      ];
      if (!this.state.quests.bruteDefeated) {
        spawns.push(this.enemies.spawn("goblin", -6, 14, ty, this.state.difficulty, "wellGoblin"));
        spawns.push(this.enemies.spawn("brute", 10, 18, ty, this.state.difficulty, "wellBrute"));
      }
      await Promise.all(spawns);
    }

    this.fog.reveal(zone, sx, sz, 28);
    this.autosave();
  }

  async sceneJump(target) {
    if (target === "militia") await this.loadZone("militia", { x: 0, z: -34 });
    else if (target === "pourFarm") await this.loadZone("pourFarm", { x: 0, z: -56 });
    else if (target === "seaCove") await this.loadZone("pourFarm", { x: -82, z: -58 });
    else if (target === "oldOrchard") await this.loadZone("pourFarm", { x: 74, z: 76 });
    this.ui.toast("Jumped to " + target);
  }

  equipItem(id) {
    const item = ITEMS[id];
    if (!item || !["hand", "body", "feet", "charm"].includes(item.slot)) return;
    if (!this.state.bag.includes(id)) this.state.bag.push(id);
    this.state.gear[item.slot] = id;
    if (item.slot === "hand") this.hero.equipWeapon(id);
    const stats = getDerivedStats(this.state);
    this.state.maxHp = stats.maxHp;
    this.state.hp = Math.min(this.state.hp, stats.maxHp);
    this.autosave();
    this.ui.toast("Equipped " + item.name);
  }

  drinkTonic() {
    if (this.state.tonics <= 0) return;
    const stats = getDerivedStats(this.state);
    this.state.tonics--;
    if (this.state.tonics <= 0) {
      this.state.bag = this.state.bag.filter((x) => x !== "tonic");
    }
    this.state.hp = Math.min(stats.maxHp, this.state.hp + 45);
    this._floatOverPos(this.hero.pos, "+45 HP", "heal");
    this.autosave();
  }

  giveItem(id, autoEquipIfEmpty = false) {
    if (id === "tonic") {
      this.state.tonics = (this.state.tonics || 0) + 1;
      if (!this.state.bag.includes("tonic")) this.state.bag.push("tonic");
      return;
    }
    if (!this.state.bag.includes(id)) this.state.bag.push(id);
    const item = ITEMS[id];
    if (item && autoEquipIfEmpty && ["body", "feet", "charm"].includes(item.slot) && !this.state.gear[item.slot]) {
      this.equipItem(id);
    }
  }

  addXP(xp, coin = 0) {
    this.state.xp += xp;
    this.state.coin += coin;
    const needed = this.state.level * 120;
    if (this.state.xp >= needed) {
      this.state.xp -= needed;
      this.state.level++;
      const stats = getDerivedStats(this.state);
      this.state.maxHp = stats.maxHp;
      this.state.hp = stats.maxHp;
      this.ui.toast("Level Up! Now Level " + this.state.level);
    }
  }

  doAttack() {
    if (!this.running || this.ui.isAnyModalOpen()) return;
    const stats = getDerivedStats(this.state);
    const nearest = this.enemies.getNearestAlive(this.hero.pos, stats.reach + 2.4);
    this.hero.triggerAttack(stats, nearest);
  }

  doDodge() {
    if (!this.running || this.ui.isAnyModalOpen()) return;
    const mv = this._getMoveInput();
    if (this.hero.triggerDodge(mv.x, mv.z)) {
      if (this.state.zone === "militia" && this.state.quests.talkedAaron && !this.state.quests.trial1Dodge) {
        this.state.quests.trial1Dodge = true;
        this.ui.toast("Trial I: Dodge complete!");
        this._checkTrial1Complete();
      }
    }
  }

  doBlock(active) {
    if (!this.running) return;
    this.hero.setBlocking(active);
    if (active && this.state.zone === "militia" && this.state.quests.talkedAaron && !this.state.quests.trial1Block) {
      this.state.quests.trial1Block = true;
      this.ui.toast("Trial I: Block stance complete!");
      this._checkTrial1Complete();
    }
  }

  _checkTrial1Complete() {
    const q = this.state.quests;
    if (!q.trial1Done && q.trial1Combo && q.trial1Dodge && q.trial1Block) {
      q.trial1Done = true;
      this.giveItem("boots", true);
      this.addXP(45, 10);
      this.ui.toast("Dummy Trial I Complete! Trail Boots earned — South Gate unlocked!");
      this.autosave();
    }
  }

  _onAttackHitCheck(comboStep) {
    const stats = getDerivedStats(this.state);
    const isFinisher = comboStep === 2;
    const stepMult = isFinisher ? 1.38 : (comboStep === 1 ? 1.12 : 1.0);
    const fwdX = Math.sin(this.hero.yaw);
    const fwdZ = Math.cos(this.hero.yaw);

    for (const d of this.world.dummies) {
      const dist = Math.hypot(d.pos.x - this.hero.pos.x, d.pos.z - this.hero.pos.z);
      if (dist <= stats.reach + 0.9) {
        d.wobble = 1.0;
        const dmg = Math.round(stats.attackDmg * stepMult);
        this.hero.spawnSparks(new THREE.Vector3(d.pos.x, d.pos.y + 1.3, d.pos.z), 0xffd97a);
        this._floatOverPos(d.pos, String(dmg), isFinisher ? "crit" : "");
        sfx.hit(isFinisher, isFinisher);
        if (isFinisher && this.state.quests.talkedAaron && !this.state.quests.trial1Combo) {
          this.state.quests.trial1Combo = true;
          this.ui.toast("Trial I: 3-Hit Combo complete!");
          this._checkTrial1Complete();
        }
      }
    }

    for (const e of this.enemies.enemies) {
      if (!e.alive) continue;
      const dx = e.pos.x - this.hero.pos.x;
      const dz = e.pos.z - this.hero.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > stats.reach + e.radius + 0.45) continue;
      const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);
      if (dot < -0.15 && dist > 1.3) continue;

      const isCrit = Math.random() < stats.crit || isFinisher;
      const raw = stats.attackDmg * stepMult * (isCrit ? 1.4 : 1.0);
      const knockDir = new THREE.Vector3(dx / (dist || 1), 0, dz / (dist || 1));
      const res = this.enemies.damageEnemy(e, raw, knockDir, stats.knockback, isFinisher);

      this.hero.spawnSparks(new THREE.Vector3(e.pos.x, e.pos.y + 1.1, e.pos.z), isCrit ? 0xffe066 : 0xffffff);
      this._floatOverPos(e.pos, (isCrit ? "CRIT " : "") + res.dealt, isCrit ? "crit" : "");
      sfx.hit(isCrit, isFinisher);

      if (res.killed) {
        this.addXP(e.spec.xp, e.spec.coin);
        this.ui.toast(e.spec.name + " defeated! +" + e.spec.coin + " Coin");
        if (e.tag === "wellBrute") {
          this.state.quests.bruteDefeated = true;
          this.giveItem("cudgel");
          this.ui.toast("Looted Goblin Cudgel! Open Bag to equip it!");
        }
        this.autosave();
      }
    }
  }

  _onEnemyHitHero(enemy, rawDmg) {
    if (this.hero.invulnTimer > 0) {
      this._floatOverPos(this.hero.pos, "DODGED!", "parry");
      return;
    }
    const stats = getDerivedStats(this.state);
    if (this.hero.isBlocking) {
      if (this.hero.parryWindow > 0) {
        this.enemies.applyParryStagger(enemy);
        this.hero.spawnSparks(new THREE.Vector3(enemy.pos.x, enemy.pos.y + 1.2, enemy.pos.z), 0x7ce8ff);
        this._floatOverPos(enemy.pos, "PARRY!", "parry");
        sfx.block(true);
        return;
      }
      const blocked = Math.max(1, Math.round(rawDmg * 0.25 * (1 - stats.dmgReduce)));
      this.state.hp = Math.max(1, this.state.hp - blocked);
      this._floatOverPos(this.hero.pos, "BLOCK -" + blocked, "parry");
      sfx.block(false);
      return;
    }

    const finalDmg = Math.max(1, Math.round(rawDmg * (1 - stats.dmgReduce)));
    this.state.hp -= finalDmg;
    this._floatOverPos(this.hero.pos, "-" + finalDmg, "player");
    sfx.hit(false, true);

    if (this.state.hp <= 0) {
      this.state.hp = stats.maxHp;
      const sx = 0, sz = this.state.zone === "militia" ? -36 : -78;
      this.hero.pos.set(sx, getHeight(this.state.zone, sx, sz), sz);
      this.ui.toast("Recovered at the gate — regroup and try blocking or dodging!");
    }
  }

  callMelBow() {
    if (!this.state.companions.mel || this.companionCooldown > 0) return;
    const target = this.enemies.getNearestAlive(this.hero.pos, 26);
    if (!target) {
      this.ui.toast("Mel: No raiders in bow range right now!");
      return;
    }
    this.companionCooldown = 5.0;
    sfx.bow();
    const res = this.enemies.damageEnemy(target, 34, new THREE.Vector3(0, 0, 1), 1.1, false);
    this.hero.spawnSparks(new THREE.Vector3(target.pos.x, target.pos.y + 1.2, target.pos.z), 0xa8f0ff);
    this._floatOverPos(target.pos, "MEL BOW " + res.dealt, "parry");
    if (res.killed) {
      this.addXP(target.spec.xp, target.spec.coin);
      if (target.tag === "wellBrute") {
        this.state.quests.bruteDefeated = true;
        this.giveItem("cudgel");
        this.ui.toast("Mel felled the Brute! Looted Goblin Cudgel!");
      }
      this.autosave();
    }
  }

  _getNearestNPC() {
    let best = null, bestD = 999;
    for (const n of this.world.npcs) {
      const d = Math.hypot(n.pos.x - this.hero.pos.x, n.pos.z - this.hero.pos.z);
      if (d <= n.radius && d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  _getNearestUse() {
    let best = null, bestD = 999;
    for (const it of this.world.interactables) {
      if (it.id === "driveOffFox" && this.state.quests.foxDrivenOff) continue;
      if (it.id === "cellarKeyPickup" && this.state.quests.cellarKeyFound) continue;
      if (it.kind === "chest" && this.state.chestsOpened[it.id]) continue;
      const d = Math.hypot(it.pos.x - this.hero.pos.x, it.pos.z - this.hero.pos.z);
      if (d <= it.radius && d < bestD) { bestD = d; best = it; }
    }
    return best;
  }

  doTalk() {
    const npc = this._getNearestNPC();
    if (!npc) return;
    const q = this.state.quests;

    if (npc.id === "aaron") {
      q.talkedAaron = true;
      if (!q.trial1Done) {
        this.ui.showDialogue(npc.name, npc.role, npc.portrait,
          "Good to see you on your feet, " + this.state.heroName + ". Before I open the South Timber Gate down to Ed & Leslie's Pour Farm, show me you can handle that practice stick.\n\nLand a full 3-hit combo on the dummies, tap Dodge, and hold Block once. Word from the valley is Charli's busy running the school and Grams & Grandy are keeping the Big Sawmill turning together — we need you sharp.",
          [{ label: "I'm on it — starting Dummy Trial I!" }]
        );
      } else if (!q.boughtLongsword) {
        const canBuy = this.state.coin >= 30;
        this.ui.showDialogue(npc.name, npc.role, npc.portrait,
          "You've got real footwork now. Once you clear the goblins at Pour Farm and bring back 30 Raider Coin, step over to my Weapon Rack for a real Militia Longsword.",
          [
            canBuy ? {
              label: "Buy Militia Longsword (30 Coin)",
              action: () => {
                this.state.coin -= 30;
                q.boughtLongsword = true;
                this.giveItem("longsword");
                this.equipItem("longsword");
                this.autosave();
              }
            } : { label: "I'll earn the coin at Pour Farm." },
            { label: "See you soon, Aaron." }
          ]
        );
      } else {
        this.ui.showDialogue(npc.name, npc.role, npc.portrait,
          "That Militia Longsword fits your grip well. Keep an eye on the east ridge too — old watchmen used to stash whetstones behind the mossy pines.",
          [{ label: "Thanks, Aaron." }]
        );
      }
      this.autosave();
      return;
    }

    if (npc.id === "ed" || npc.id === "leslie") {
      q.talkedEdLeslie = true;
      if (!q.bruteDefeated) {
        this.ui.showDialogue(npc.name, npc.role, npc.portrait,
          "Thank goodness Aaron sent you down from the plateau! A big red-painted Goblin Raider Brute and his scavengers tore into our well yard.\n\nGrams and Grandy are busy running the Big Sawmill together — Grams tending the garden, chickens, cooking and cleaning while Grandy shoulders the heavy timber work — and Charli has her hands full running the school, so you're our best blade right now. Check the tracks by the well and clear them out!",
          [{ label: "I'll clear the well yard." }]
        );
      } else {
        const gaveApron = this.state.bag.includes("apron");
        this.ui.showDialogue(npc.name, npc.role, npc.portrait,
          gaveApron
            ? "The yard is quiet again thanks to you! If you ever find that rusty cellar key we dropped by the barn flagstones, there's good militia leather stored in the old orchard root cellar."
            : "You sent that Brute packing! Take this Troll-Hide Work Apron and a Healing Tonic. And check near the red barn flagstones — I think our old orchard cellar key slipped loose there.",
          [{
            label: gaveApron ? "I'll check the orchard cellar!" : "Accept Troll-Hide Work Apron & Tonic",
            action: () => {
              if (!gaveApron) {
                this.giveItem("apron", true);
                this.giveItem("tonic");
                this.ui.toast("Received Troll-Hide Work Apron + Healing Tonic!");
                this.autosave();
              }
            }
          }]
        );
      }
      return;
    }

    if (npc.id === "mel") {
      q.talkedMel = true;
      if (!q.foxDrivenOff) {
        this.ui.showDialogue(npc.name, npc.role, npc.portrait,
          "Hey! Keep your voice low — there's a bold red fox prowling just northwest of my chicken coop. Help me chase it off without spooking the hens, and I'll grab my Ranger's Bow and back you up!",
          [{ label: "I'll drive off the fox!" }]
        );
      } else {
        this.state.companions.mel = true;
        this.ui.showDialogue(npc.name, npc.role, npc.portrait,
          "Nice work! The hens are safe and my Ranger's Bow is strung. Tap my companion badge whenever you want an arrow loosed at a raider!",
          [{ label: "Glad to have you with me, Mel!" }]
        );
        this.autosave();
      }
      return;
    }

    if (npc.id === "shanlee") {
      q.talkedShanlee = true;
      this.ui.showDialogue(npc.name, npc.role, npc.portrait,
        "Hey there! Lucy the German Wirehaired Pointer and Maggie the Aussiedoodle are keeping watch by the stall. Word from the cliff trail past the windmill — smugglers used to hide steel down in a sea-cove guarded by a massive dark Timberfang Alpha.",
        [{ label: "I'll look past the windmill!" }]
      );
    }
  }

  doUse() {
    const it = this._getNearestUse();
    if (!it) return;
    const q = this.state.quests;

    if (it.id === "southGateMilitia") {
      if (!q.trial1Done) {
        this.ui.toast("Finish Aaron's Dummy Trial I (combo, dodge, block) to open the South Gate!");
        return;
      }
      this.loadZone("pourFarm", { x: 0, z: -86 });
      this.ui.toast("Arrived at Pour Farm!");
      return;
    }
    if (it.id === "northGatePourFarm") {
      this.loadZone("militia", { x: 0, z: 60 });
      this.ui.toast("Returned to Militia Grounds!");
      return;
    }
    if (it.id === "southGateHogback") {
      this.ui.toast("South Road Gate leads to Hogback Road — coming in the next chapter build!");
      return;
    }

    if (it.id === "weaponRack") {
      if (q.boughtLongsword) {
        this.ui.toast("You already claimed Aaron's Militia Longsword!");
      } else if (this.state.coin < 30) {
        this.ui.toast("Militia Longsword costs 30 Coin (you have " + this.state.coin + ").");
      } else {
        this.state.coin -= 30;
        q.boughtLongsword = true;
        this.giveItem("longsword");
        this.equipItem("longsword");
        this.autosave();
      }
      return;
    }

    if (it.id === "wellTracks") {
      q.wellTracksFound = true;
      this.ui.toast("Heavy boot prints & club drag marks lead right into the Goblin Raider Brute!");
      this.autosave();
      return;
    }

    if (it.id === "cellarKeyPickup") {
      q.cellarKeyFound = true;
      if (it.mesh) it.mesh.visible = false;
      this.giveItem("cellarKey");
      sfx.secret();
      this.ui.toast("Found Rusty Cellar Key! Fits the Old Orchard Root Cellar in the SE orchard.");
      this.autosave();
      return;
    }

    if (it.id === "driveOffFox") {
      q.foxDrivenOff = true;
      this.state.companions.mel = true;
      if (this.world.foxObj) this.world.foxObj.visible = false;
      sfx.secret();
      this.addXP(40, 12);
      this.ui.toast("Fox driven off! Mel joined as Companion Call-In (Ranger's Bow)!");
      this.autosave();
      return;
    }

    if (it.id === "chest_watchman") {
      this.state.chestsOpened[it.id] = true;
      this.state.secrets.watchmanAlcove = true;
      this.state.passives.whetstone = true;
      this.giveItem("whetstone");
      this.addXP(40, 25);
      sfx.secret();
      this.ui.toast("Secret #1 Looted: Watchman's Whetstone (+10% perm melee dmg) + 25 Coin!");
      this.autosave();
      return;
    }

    if (it.id === "chest_seaCove") {
      this.state.chestsOpened[it.id] = true;
      this.state.secrets.seaCove = true;
      this.giveItem("tideBlade");
      this.giveItem("locket", true);
      this.equipItem("tideBlade");
      this.addXP(65, 20);
      sfx.secret();
      this.ui.toast("Secret #2 Looted: Smuggler's Tide-Steel Shortblade & Sea-Glass Locket!");
      this.autosave();
      return;
    }

    if (it.id === "rootCellarDoor") {
      if (q.cellarUnlocked) {
        this.ui.toast("Old Orchard Root Cellar already looted.");
        return;
      }
      if (!q.cellarKeyFound) {
        this.ui.toast("Locked with a heavy iron padlock. Search near the red barn flagstones for the Rusty Cellar Key!");
        return;
      }
      q.cellarUnlocked = true;
      this.state.secrets.rootCellar = true;
      this.giveItem("jerkin", true);
      this.giveItem("tonic");
      this.giveItem("tonic");
      this.addXP(60, 40);
      sfx.secret();
      this.ui.toast("Secret #3 Unlocked: Padded Jerkin (+25% dmg reduction), 2 Tonics & 40 Coin!");
      this.autosave();
    }
  }

  _checkSecretsProximity() {
    for (const s of SECRETS) {
      if (s.zone !== this.state.zone || this.state.secrets[s.id]) continue;
      if (Math.hypot(this.hero.pos.x - s.x, this.hero.pos.z - s.z) < 12) {
        this.state.secrets[s.id] = true;
        sfx.secret();
        this.ui.toast("★ Secret Area Discovered: " + s.name + "!");
        this.autosave();
      }
    }
  }

  _getCurrentObjective() {
    const q = this.state.quests;
    if (this.state.zone === "militia") {
      if (!q.trial1Done) return { title: "Dummy Trial I with Aaron", sub: "Land 3-hit combo, Dodge, and Block in the training yard", pos: { x: 0, z: -22 } };
      if (!q.boughtLongsword && this.state.coin >= 30) return { title: "Claim Militia Longsword", sub: "Visit Aaron's Weapon Rack (30 Coin)", pos: { x: 11, z: -32 } };
      return { title: "Head South to Pour Farm", sub: "Pass through the South Timber Gate", pos: { x: 0, z: 68 } };
    }
    if (!q.bruteDefeated) return { title: "Defend the Well Yard", sub: "Defeat the Goblin Raider Brute & scavengers", pos: { x: 10, z: 18 } };
    if (!q.foxDrivenOff) return { title: "Help Mel at the Coop", sub: "Drive off the fox so Mel joins with her Ranger's Bow", pos: { x: -24, z: -45 } };
    return { title: "Explore Secrets & Upgrade", sub: "Find Smuggler's Sea-Cove & Old Orchard Root Cellar", pos: { x: -96, z: -74 } };
  }

  renderMap() {
    const zone = this.state.zone;
    const obj = this._getCurrentObjective();
    const explored = this.fog.getExploredPct(zone);
    const secretCount = Object.values(this.state.secrets).filter(Boolean).length;
    document.getElementById("map-title").textContent = (zone === "militia" ? "Militia Grounds" : "Pour Farm") + " Map";
    document.getElementById("map-explored").textContent = "Explored " + explored + "%";
    document.getElementById("map-secrets").textContent = "Secrets " + secretCount + " / 3";
    this.fog.render(document.getElementById("fog-canvas"), zone, this.hero.pos, this.hero.yaw, this.state, obj.pos);
  }

  _getMoveInput() {
    let x = this.ui.stickVec.x;
    let z = this.ui.stickVec.z;
    if (this.keys.KeyW || this.keys.ArrowUp) z -= 1;
    if (this.keys.KeyS || this.keys.ArrowDown) z += 1;
    if (this.keys.KeyA || this.keys.ArrowLeft) x -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    return { x, z };
  }

  _floatOverPos(worldPos, text, kind = "") {
    this.projVec.set(worldPos.x, worldPos.y + 1.8, worldPos.z);
    this.projVec.project(this.camera);
    const sx = (this.projVec.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-this.projVec.y * 0.5 + 0.5) * window.innerHeight;
    this.ui.spawnDamageFloat(sx, sy, text, kind);
  }

  autosave() {
    this.state.pos = { x: +this.hero.pos.x.toFixed(2), z: +this.hero.pos.z.toFixed(2) };
    this.fog.saveToState(this.state);
    saveToKey(SAVE_KEY, this.state);
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    if (this.running && !this.ui.isAnyModalOpen()) {
      const stats = getDerivedStats(this.state);
      const mv = this._getMoveInput();
      const zone = this.state.zone;
      const ty = (x, z) => getHeight(zone, x, z);
      const resCol = (p, r) => resolveCollisions(zone, p, r, this.world.colliders);

      this.hero.update(dt, mv, stats, ty, resCol, (step) => this._onAttackHitCheck(step));
      this.enemies.update(dt, this.hero, this.state.difficulty, ty, resCol, this.camera, (e, dmg) => this._onEnemyHitHero(e, dmg));
      this.world.update(dt, elapsed, this.state.difficulty);

      if (this.companionCooldown > 0) this.companionCooldown -= dt;

      this.fog.reveal(zone, this.hero.pos.x, this.hero.pos.z, 24);
      this._checkSecretsProximity();

      this.sun.position.set(this.hero.pos.x + 36, this.hero.pos.y + 56, this.hero.pos.z + 28);
      this.sun.target.position.copy(this.hero.pos);

      if (this.cameraOverride) {
        const { angle, dist, height } = this.cameraOverride;
        const cx = this.hero.pos.x + Math.sin(angle) * dist;
        const cz = this.hero.pos.z + Math.cos(angle) * dist;
        const cy = Math.max(ty(cx, cz) + 1.2, this.hero.pos.y + height);
        this.camera.position.set(cx, cy, cz);
        this.camera.lookAt(this.hero.pos.x, this.hero.pos.y + 1.1, this.hero.pos.z);
      } else {
        const tx = this.hero.pos.x;
        const tz = this.hero.pos.z + this.cameraDist;
        const tyCam = Math.max(ty(tx, tz) + 1.8, this.hero.pos.y + this.cameraHeight);
        this.camera.position.lerp(new THREE.Vector3(tx, tyCam, tz), Math.min(1, dt * 7.5));
        this.camera.lookAt(this.hero.pos.x, this.hero.pos.y + 1.25, this.hero.pos.z);
      }

      const obj = this._getCurrentObjective();
      this.ui.updateHUD(
        this.state, stats, obj, this._getNearestNPC(), this._getNearestUse(),
        this.hero.yaw, this.hero.comboStep, this.hero.comboResetTimer > 0
      );

      this.autosaveTimer += dt;
      if (this.autosaveTimer > 8) {
        this.autosaveTimer = 0;
        this.autosave();
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  _exposeDebugAPI() {
    window.__7KEYS__ = {
      getStats: () => ({
        running: this.running,
        zone: this.state.zone,
        drawCalls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        heroPos: { x: +this.hero.pos.x.toFixed(2), y: +this.hero.pos.y.toFixed(2), z: +this.hero.pos.z.toFixed(2) },
        weaponId: this.hero.weaponId,
        weaponVisible: !!(this.hero.weaponMesh && this.hero.weaponMesh.visible),
        anim: { ...this.hero.animDebug },
        derived: getDerivedStats(this.state),
        enemies: this.enemies.enemies.map((e) => ({ name: e.spec.name, hp: e.hp, maxHp: e.maxHp, alive: e.alive, tag: e.tag })),
        secrets: { ...this.state.secrets },
        exploredPct: this.fog.getExploredPct(this.state.zone)
      }),
      setMove: (x, z) => { this.ui.stickVec.x = x; this.ui.stickVec.z = z; },
      setPos: (x, z, yaw = 0) => {
        this.hero.pos.set(x, getHeight(this.state.zone, x, z), z);
        this.hero.yaw = yaw;
      },
      setCamera: (angle, dist, height) => {
        this.cameraOverride = angle === null ? null : { angle, dist, height };
      },
      jumpTo: (t) => this.sceneJump(t),
      equip: (id) => this.equipItem(id),
      grantGear: () => {
        ["stick", "cudgel", "longsword", "tideBlade", "boots", "apron", "jerkin", "locket", "whetstone", "cellarKey"].forEach((id) => this.giveItem(id));
        this.state.quests.cellarKeyFound = true;
        this.state.coin = 85;
      },
      attack: () => this.doAttack(),
      dodge: () => this.doDodge(),
      block: (b) => this.doBlock(b),
      use: () => this.doUse(),
      talk: () => this.doTalk(),
      openModal: (id) => this.ui.openModal(id),
      closeModals: () => this.ui.closeModals()
    };
  }
}

new SevenKeysGame();
