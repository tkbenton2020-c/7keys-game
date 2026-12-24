import * as THREE from "three";
import { cloneGLB, buildInstancedGLB } from "./assets.js";
import { buildTerrainMesh, getHeight, isRoad } from "./terrain.js";

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildWindmill(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8b8a84, roughness: 0.92 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5c3624, roughness: 0.85 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4b2b, roughness: 0.82 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xede2c8, roughness: 0.9, side: THREE.DoubleSide });

  // Solid stone base & tapered tower
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.1, 4.2, 12), stoneMat);
  base.position.y = 2.1;
  base.castShadow = true;
  base.receiveShadow = true;
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 3.4, 5.2, 12), stoneMat);
  upper.position.y = 6.7;
  upper.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.8, 12), roofMat);
  roof.position.y = 10.6;
  roof.castShadow = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.3, 0.5), woodMat);
  door.position.set(0, 1.15, 3.8);

  // Spinning sails rotor
  const rotor = new THREE.Group();
  rotor.position.set(0, 8.2, 2.55);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.6, 8), woodMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);
  for (let i = 0; i < 4; i++) {
    const armG = new THREE.Group();
    armG.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 5.2, 0.14), woodMat);
    spar.position.y = 2.6;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 4.2), sailMat);
    cloth.position.set(0.62, 2.9, 0.04);
    armG.add(spar, cloth);
    rotor.add(armG);
  }

  g.add(base, upper, roof, door, rotor);
  return { group: g, rotor };
}

function buildPracticeDummy(x, y, z, idx) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const wood = new THREE.MeshStandardMaterial({ color: 0x6f4b2a, roughness: 0.85 });
  const straw = new THREE.MeshStandardMaterial({ color: 0xc9a864, roughness: 0.92 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 7), wood);
  post.position.y = 0.95;
  post.castShadow = true;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.85, 8), straw);
  torso.position.y = 1.25;
  torso.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.12), wood);
  arm.position.y = 1.45;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), straw);
  head.position.y = 1.85;
  g.add(post, torso, arm, head);
  return { group: g, pos: new THREE.Vector3(x, y, z), wobble: 0, idx };
}

function buildGateArch(x, y, z, label) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const wood = new THREE.MeshStandardMaterial({ color: 0x5c3c20, roughness: 0.86 });
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.4, 0.45), wood);
  left.position.set(-3.2, 2.2, 0); left.castShadow = true;
  const right = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.4, 0.45), wood);
  right.position.set(3.2, 2.2, 0); right.castShadow = true;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, 0.55), wood);
  beam.position.set(0, 4.3, 0); beam.castShadow = true;
  g.add(left, right, beam);
  g.name = "gate_" + label;
  return g;
}

function buildCellarArch(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const stone = new THREE.MeshStandardMaterial({ color: 0x5f665a, roughness: 0.94 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x452d1a, roughness: 0.88 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x3b4047, metalness: 0.7, roughness: 0.4 });
  const mound = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.8, 3.6), stone);
  mound.position.set(0, 1.4, -1.2);
  mound.castShadow = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.1, 0.25), doorMat);
  door.position.set(0, 1.05, 0.58);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.14), iron);
  lock.position.set(0.65, 1.0, 0.72);
  g.add(mound, door, lock);
  return g;
}

export class WorldBuilder {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.colliders = [];
    this.npcs = [];
    this.interactables = [];
    this.dummies = [];
    this.animators = [];
    this.secretLanterns = [];
    this.oceanMesh = null;
    this.windmillRotor = null;
    this.foxObj = null;
    this.squireClueRings = [];
  }

  clear() {
    this.scene.remove(this.root);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.colliders = [];
    this.npcs = [];
    this.interactables = [];
    this.dummies = [];
    this.animators = [];
    this.secretLanterns = [];
    this.oceanMesh = null;
    this.windmillRotor = null;
    this.foxObj = null;
    this.squireClueRings = [];
  }

  _addSquireClueRing(x, y, z, radius = 1.4) {
    const geom = new THREE.RingGeometry(radius - 0.12, radius, 24);
    geom.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd26a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const m = new THREE.Mesh(geom, mat);
    m.position.set(x, y + 0.09, z);
    m.visible = false;
    this.root.add(m);
    this.squireClueRings.push(m);
  }

  async _addNPC(id, name, role, portrait, url, x, z, zone, height = 1.78, yaw = 0) {
    const y = getHeight(zone, x, z);
    const { group, animations } = await cloneGLB(url, height, true);
    group.position.set(x, y, z);
    group.rotation.y = yaw;
    this.root.add(group);
    let mixer = null;
    if (animations.length) {
      mixer = new THREE.AnimationMixer(group);
      const idle = animations.find((a) => /idle/i.test(a.name)) || animations[0];
      const act = mixer.clipAction(idle);
      act.timeScale = /walk/i.test(idle.name) ? 0.15 : 1.0;
      act.play();
      this.animators.push(mixer);
    }
    this.colliders.push({ type: "circle", x, z, r: 0.6 });
    this.npcs.push({ id, name, role, portrait, group, pos: new THREE.Vector3(x, y, z), radius: 3.2 });
  }

  async _addChest(id, label, x, z, zone, yaw = 0) {
    const y = getHeight(zone, x, z);
    const { group } = await cloneGLB("models/storage_chest.glb", 0.95, true);
    group.position.set(x, y, z);
    group.rotation.y = yaw;
    this.root.add(group);
    this.colliders.push({ type: "circle", x, z, r: 0.85 });
    this.interactables.push({ id, kind: "chest", label, pos: new THREE.Vector3(x, y, z), radius: 2.9, group });
    this._addSquireClueRing(x, y, z, 1.3);
  }

  async _addLantern(x, z, zone, flicker = false) {
    const y = getHeight(zone, x, z);
    const { group } = await cloneGLB("models/lantern_post.glb", 2.9, true);
    group.position.set(x, y, z);
    this.root.add(group);
    if (flicker) {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffcf6e })
      );
      bulb.position.set(x, y + 2.45, z);
      this.root.add(bulb);
      this.secretLanterns.push({ mesh: bulb, phase: Math.random() * 6.28 });
    }
  }

  async loadZone(zone, state) {
    this.clear();
    const terrain = buildTerrainMesh(zone);
    this.root.add(terrain);

    if (zone === "militia") {
      await this._buildMilitiaGrounds(state);
    } else {
      await this._buildPourFarm(state);
    }
  }

  async _buildMilitiaGrounds(state) {
    const zone = "militia";
    const rand = seededRand(101);

    // Aaron's Training Yard (spacious highland plateau)
    await this._addNPC("aaron", "Aaron", "Militia Captain", "art/faceaaron.webp", "models/aaron.glb", -4, -32, zone, 1.86, 0.35);

    // 3 Hit-Reactive Practice Dummies spaced nicely in training yard
    const dummyCoords = [[-8, -22], [0, -20], [8, -22]];
    for (let i = 0; i < dummyCoords.length; i++) {
      const [dx, dz] = dummyCoords[i];
      const d = buildPracticeDummy(dx, getHeight(zone, dx, dz), dz, i);
      this.root.add(d.group);
      this.dummies.push(d);
      this.colliders.push({ type: "circle", x: dx, z: dz, r: 0.65 });
    }

    // Aaron's Weapon Rack (buy Militia Longsword once eligible!)
    const rackPos = { x: 11, z: -32 };
    const rackY = getHeight(zone, rackPos.x, rackPos.z);
    const rackGroup = new THREE.Group();
    rackGroup.position.set(rackPos.x, rackY, rackPos.z);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3c20, roughness: 0.85 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xdbe6f2, metalness: 0.88, roughness: 0.2 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 0.45), woodMat);
    frame.position.y = 0.8; frame.castShadow = true;
    const rackSword = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.25, 0.04), steelMat);
    rackSword.position.set(0, 1.15, 0.26); rackSword.rotation.z = 0.15;
    rackGroup.add(frame, rackSword);
    this.root.add(rackGroup);
    this.colliders.push({ type: "box", x: rackPos.x, z: rackPos.z, w: 2.5, d: 0.8 });
    this.interactables.push({
      id: "weaponRack", kind: "rack", label: "Aaron's Weapon Rack (Militia Longsword)",
      pos: new THREE.Vector3(rackPos.x, rackY, rackPos.z), radius: 3.1
    });

    // North Watchtower Overlook, Supply Cart, Campfire Brazier, Signpost
    const [tower, cart, fire, crates, sign] = await Promise.all([
      cloneGLB("models/q_watchtower.glb", 9.5, true),
      cloneGLB("models/supply_cart.glb", 2.2, true),
      cloneGLB("models/campfire_stones.glb", 0.75, true),
      cloneGLB("models/barrel_crate_cluster.glb", 1.6, true),
      cloneGLB("models/wooden_signpost.glb", 2.4, true),
    ]);
    tower.group.position.set(-6, getHeight(zone, -6, -58), -58);
    this.root.add(tower.group);
    this.colliders.push({ type: "box", x: -6, z: -58, w: 4.8, d: 4.8 });

    cart.group.position.set(-22, getHeight(zone, -22, -26), -26);
    cart.group.rotation.y = 0.5;
    this.root.add(cart.group);
    this.colliders.push({ type: "box", x: -22, z: -26, w: 3.2, d: 2.0 });

    fire.group.position.set(14, getHeight(zone, 14, -26), -26);
    this.root.add(fire.group);
    this.colliders.push({ type: "circle", x: 14, z: -26, r: 1.1 });

    crates.group.position.set(-18, getHeight(zone, -18, -36), -36);
    this.root.add(crates.group);
    this.colliders.push({ type: "circle", x: -18, z: -36, r: 1.4 });

    sign.group.position.set(5, getHeight(zone, 5, 42), 42);
    this.root.add(sign.group);

    // South Timber Gate -> Pour Farm
    const gateZ = 68;
    const gateY = getHeight(zone, 0, gateZ);
    this.root.add(buildGateArch(0, gateY, gateZ, "pourFarm"));
    this.interactables.push({
      id: "southGateMilitia", kind: "gate", label: "South Timber Gate → Pour Farm",
      pos: new THREE.Vector3(0, gateY, gateZ), radius: 4.4
    });

    // SECRET AREA #1: Old Watchman's Alcove (East Ridge at x=68, z=-26)
    await this._addLantern(54, -24, zone, true); // Subtle flickering lantern clue near the mossy pine gap!
    await this._addChest("chest_watchman", "Watchman's Supply Chest", 68, -26, zone, -Math.PI * 0.5);

    // Instanced Trees, Boulders, Fences (ultra-low draw calls!)
    const pines = [], oaks = [], boulders = [], fences = [];
    for (let i = 0; i < 62; i++) {
      const x = (rand() - 0.5) * 164;
      const z = (rand() - 0.5) * 144;
      if (isRoad(zone, x, z)) continue;
      if (Math.hypot(x, z + 30) < 25) continue; // keep training yard wide open
      if (Math.hypot(x - 68, z + 26) < 9) continue; // keep secret alcove hollow clear
      if (x > 46 && x < 64 && Math.abs(z + 25) < 4.5) continue; // narrow mossy gap into secret #1!
      const y = getHeight(zone, x, z);
      const t = { x, y, z, ry: rand() * 6.28, s: 0.8 + rand() * 0.55 };
      if (rand() < 0.72) pines.push(t); else oaks.push(t);
      this.colliders.push({ type: "circle", x, z, r: 0.75 });
    }
    for (let i = 0; i < 24; i++) {
      const x = (rand() - 0.5) * 158;
      const z = (rand() - 0.5) * 136;
      if (isRoad(zone, x, z) || Math.hypot(x, z + 30) < 24) continue;
      if (Math.hypot(x - 68, z + 26) < 7) continue;
      const y = getHeight(zone, x, z);
      boulders.push({ x, y: y - 0.15, z, ry: rand() * 6.28, s: 0.75 + rand() * 0.9 });
      this.colliders.push({ type: "circle", x, z, r: 1.1 });
    }
    // Split-rail perimeter fences along south ridge flanking the South Gate
    for (let fx = -74; fx <= 74; fx += 5.2) {
      if (Math.abs(fx) < 4.8) continue;
      fences.push({ x: fx, y: getHeight(zone, fx, 69), z: 69, ry: 0, s: 1.0 });
    }

    const [pineMesh, oakMesh, rockMesh, fenceMesh] = await Promise.all([
      buildInstancedGLB("models/q_pine_1.glb", pines, 7.2, true),
      buildInstancedGLB("models/q_oak_3.glb", oaks, 6.2, true),
      buildInstancedGLB("models/mossy_boulder.glb", boulders, 2.2, true),
      buildInstancedGLB("models/timber_fence.glb", fences, 1.35, true),
    ]);
    this.root.add(pineMesh, oakMesh, rockMesh, fenceMesh);
  }

  async _buildPourFarm(state) {
    const zone = "pourFarm";
    const rand = seededRand(202);

    // OCEAN SHORELINE & ANIMATED SURF on the west (x < -98)
    const oceanGeom = new THREE.PlaneGeometry(140, 280, 12, 12);
    oceanGeom.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x1e6082, roughness: 0.25, metalness: 0.35, transparent: true, opacity: 0.92
    });
    this.oceanMesh = new THREE.Mesh(oceanGeom, oceanMat);
    this.oceanMesh.position.set(-165, -1.55, 0);
    this.root.add(this.oceanMesh);

    // Foam surf strip along shoreline
    const surfGeom = new THREE.PlaneGeometry(6.5, 240);
    surfGeom.rotateX(-Math.PI / 2);
    const surfMat = new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.45 });
    const surf = new THREE.Mesh(surfGeom, surfMat);
    surf.position.set(-101.5, -1.32, 0);
    this.root.add(surf);

    // STONE WINDMILL with SOLID BASE COLLIDER & SPINNING SAILS at (-54, -24)
    const millY = getHeight(zone, -54, -24);
    const { group: millG, rotor } = buildWindmill(-54, millY, -24);
    this.root.add(millG);
    this.windmillRotor = rotor;
    this.colliders.push({ type: "circle", x: -54, z: -24, r: 4.35 }); // Solid stone windmill base!

    // Spacious Farmstead Buildings (well separated, never cramped!)
    const [farmhouse, barn, well, cart, crates] = await Promise.all([
      cloneGLB("models/farmhouse_cottage.glb", 7.2, true),
      cloneGLB("models/wooden_barn.glb", 8.0, true),
      cloneGLB("models/stone_wishing_well.glb", 2.8, true),
      cloneGLB("models/supply_cart.glb", 2.2, true),
      cloneGLB("models/barrel_crate_cluster.glb", 1.7, true),
    ]);

    farmhouse.group.position.set(36, getHeight(zone, 36, -24), -24);
    farmhouse.group.rotation.y = -0.65;
    this.root.add(farmhouse.group);
    this.colliders.push({ type: "box", x: 36, z: -24, w: 9.2, d: 7.4 });

    barn.group.position.set(-28, getHeight(zone, -28, 32), 32);
    barn.group.rotation.y = 0.45;
    this.root.add(barn.group);
    this.colliders.push({ type: "box", x: -28, z: 32, w: 10.5, d: 8.2 });

    const wellY = getHeight(zone, 4, 8);
    well.group.position.set(4, wellY, 8);
    this.root.add(well.group);
    this.colliders.push({ type: "circle", x: 4, z: 8, r: 1.7 });

    cart.group.position.set(-16, getHeight(zone, -16, 18), 18);
    this.root.add(cart.group);
    this.colliders.push({ type: "box", x: -16, z: 18, w: 3.0, d: 1.9 });

    crates.group.position.set(22, getHeight(zone, 22, -12), -12);
    this.root.add(crates.group);
    this.colliders.push({ type: "circle", x: 22, z: -12, r: 1.4 });

    // Well-Yard Goblin Tracks + Hidden Rusty Cellar Key (Environmental Puzzle!)
    this.interactables.push({
      id: "wellTracks", kind: "clue", label: "Inspect Well-Yard Goblin Tracks",
      pos: new THREE.Vector3(6, wellY, 13), radius: 3.2
    });
    this._addSquireClueRing(6, wellY, 13, 1.3);

    const keyY = getHeight(zone, -19, 36);
    const keyGlint = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({ color: 0xe8b95b })
    );
    keyGlint.position.set(-19, keyY + 0.35, 36);
    this.root.add(keyGlint);
    this.interactables.push({
      id: "cellarKeyPickup", kind: "key", label: "Loose Barn Flagstone (Rusty Cellar Key)",
      pos: new THREE.Vector3(-19, keyY, 36), radius: 2.9, mesh: keyGlint
    });
    this._addSquireClueRing(-19, keyY, 36, 1.1);

    // CANON NPCs: Ed & Leslie (Farmhouse porch), Mel (Chicken Coop), Shanlee (Companion Stall with Lucy & Maggie)
    await Promise.all([
      this._addNPC("ed", "Ed Leach", "Pour Farm Homestead", "art/faceed.webp", "models/eddie.glb", 28, -18, zone, 1.82, -0.8),
      this._addNPC("leslie", "Leslie Leach", "Pour Farm Homestead", "art/faceleslie.webp", "models/leslie.glb", 32, -15, zone, 1.70, -1.0),
      this._addNPC("mel", "Mel", "Ranger · Companion", "art/facemel.webp", "models/mel_villager.glb", -14, -36, zone, 1.72, 0.5),
      this._addNPC("shanlee", "Shanlee", "Animal Companion Stall", "art/faceleslie.webp", "models/charli.glb", 44, 24, zone, 1.72, -1.2),
    ]);

    // Mel's Chicken Coop & Chickens + Fox + Shanlee's Companion Dogs (Lucy & Maggie) + Cow
    const [chk1, chk2, fox, lucy, maggie, cow] = await Promise.all([
      cloneGLB("models/chicken.glb", 0.55, true),
      cloneGLB("models/chicken.glb", 0.52, true),
      cloneGLB("models/fox.glb", 0.78, true),
      cloneGLB("models/murphy.glb", 0.88, true),
      cloneGLB("models/murphy.glb", 0.76, true),
      cloneGLB("models/cow.glb", 1.55, true),
    ]);
    chk1.group.position.set(-18, getHeight(zone, -18, -39), -39);
    chk2.group.position.set(-15, getHeight(zone, -15, -42), -42);
    this.root.add(chk1.group, chk2.group);

    // Fox prowling near chicken coop (can be driven off for Mel's quest!)
    const foxX = -24, foxZ = -45;
    const foxY = getHeight(zone, foxX, foxZ);
    fox.group.position.set(foxX, foxY, foxZ);
    fox.group.rotation.y = 0.8;
    fox.group.visible = !state.quests.foxDrivenOff;
    this.root.add(fox.group);
    this.foxObj = fox.group;
    this.interactables.push({
      id: "driveOffFox", kind: "fox", label: "Drive Off the Coop Fox",
      pos: new THREE.Vector3(foxX, foxY, foxZ), radius: 3.8
    });

    // Lucy (German Wirehaired Pointer) & Maggie (Aussiedoodle) at Shanlee's stall
    lucy.group.position.set(41, getHeight(zone, 41, 22), 22);
    maggie.group.position.set(46, getHeight(zone, 46, 21), 21);
    cow.group.position.set(-38, getHeight(zone, -38, 12), 12);
    this.root.add(lucy.group, maggie.group, cow.group);

    // North Gate (back to Militia Grounds) & South Gate (Hogback Road · Coming Next)
    const nGateY = getHeight(zone, 0, -96);
    this.root.add(buildGateArch(0, nGateY, -96, "militiaReturn"));
    this.interactables.push({
      id: "northGatePourFarm", kind: "gate", label: "North Gate → Militia Grounds",
      pos: new THREE.Vector3(0, nGateY, -96), radius: 4.5
    });

    const sGateY = getHeight(zone, 0, 98);
    this.root.add(buildGateArch(0, sGateY, 98, "hogbackNext"));
    this.interactables.push({
      id: "southGateHogback", kind: "gate", label: "South Road Gate (Hogback Road · Next Chapter)",
      pos: new THREE.Vector3(0, sGateY, 98), radius: 4.5
    });

    // SECRET AREA #2: Smuggler's Sea-Cove (-96, -74) down rocky trail past the windmill
    await this._addLantern(-88, -68, zone, true);
    await this._addChest("chest_seaCove", "Sea-Smuggler's Chest", -96, -74, zone, 0.9);

    // SECRET AREA #3: Old Orchard Root Cellar (88, 82) in far SE apple orchard behind thick pines
    const celY = getHeight(zone, 88, 82);
    this.root.add(buildCellarArch(88, celY, 82));
    this.colliders.push({ type: "box", x: 88, z: 80.5, w: 4.6, d: 3.2 });
    await this._addLantern(83, 85, zone, true);
    this.interactables.push({
      id: "rootCellarDoor", kind: "cellar", label: "Old Orchard Root Cellar",
      pos: new THREE.Vector3(88, celY, 83.2), radius: 3.4
    });
    this._addSquireClueRing(88, celY, 83.2, 1.5);

    // Instanced Trees (pines + oaks + autumn apple-orchard trees), Boulders, Fences
    const pines = [], oaks = [], orchard = [], boulders = [], fences = [];
    for (let i = 0; i < 82; i++) {
      const x = -84 + rand() * 194;
      const z = -98 + rand() * 196;
      if (isRoad(zone, x, z)) continue;
      if (Math.hypot(x - 10, z - 5) < 44) continue; // open central farmstead valley!
      if (Math.hypot(x + 54, z + 24) < 16) continue; // clear windmill knoll
      if (Math.hypot(x + 96, z + 74) < 14) continue; // clear sea-cove
      if (Math.hypot(x - 88, z - 82) < 9) continue; // clear cellar door
      const y = getHeight(zone, x, z);
      const t = { x, y, z, ry: rand() * 6.28, s: 0.8 + rand() * 0.55 };
      if (x > 46 && z > 32) orchard.push(t);
      else if (rand() < 0.65) pines.push(t);
      else oaks.push(t);
      this.colliders.push({ type: "circle", x, z, r: 0.78 });
    }
    // Rocky cliffs flanking the coastal cove trail
    for (let i = 0; i < 30; i++) {
      const x = -96 + rand() * 200;
      const z = -98 + rand() * 196;
      if (isRoad(zone, x, z) || Math.hypot(x - 10, z - 5) < 40) continue;
      if (Math.hypot(x + 96, z + 74) < 9 || Math.hypot(x - 88, z - 82) < 8) continue;
      const y = getHeight(zone, x, z);
      boulders.push({ x, y: y - 0.2, z, ry: rand() * 6.28, s: 0.8 + rand() * 1.1 });
      this.colliders.push({ type: "circle", x, z, r: 1.25 });
    }
    // Farmstead split-rail fences along south boundary flanking South Road Gate
    for (let fx = -78; fx <= 84; fx += 5.4) {
      if (Math.abs(fx) < 5.0) continue;
      fences.push({ x: fx, y: getHeight(zone, fx, 99), z: 99, ry: 0, s: 1.0 });
    }

    const [pineMesh, oakMesh, orchMesh, rockMesh, fenceMesh] = await Promise.all([
      buildInstancedGLB("models/q_pine_1.glb", pines, 7.6, true),
      buildInstancedGLB("models/q_oak_3.glb", oaks, 6.4, true),
      buildInstancedGLB("models/q_autumn_1.glb", orchard, 5.8, true),
      buildInstancedGLB("models/mossy_boulder.glb", boulders, 2.4, true),
      buildInstancedGLB("models/timber_fence.glb", fences, 1.35, true),
    ]);
    this.root.add(pineMesh, oakMesh, orchMesh, rockMesh, fenceMesh);
  }

  update(dt, time, difficulty) {
    for (const m of this.animators) m.update(dt);
    if (this.windmillRotor) this.windmillRotor.rotation.z -= dt * 0.65;
    if (this.oceanMesh) {
      this.oceanMesh.position.y = -1.55 + Math.sin(time * 1.4) * 0.14;
    }
    for (const d of this.dummies) {
      if (d.wobble > 0) {
        d.wobble = Math.max(0, d.wobble - dt * 3.2);
        d.group.rotation.z = Math.sin(d.wobble * 22) * d.wobble * 0.35;
      } else {
        d.group.rotation.z = 0;
      }
    }
    for (const l of this.secretLanterns) {
      const s = 0.85 + Math.sin(time * 7 + l.phase) * 0.18;
      l.mesh.scale.set(s, s, s);
    }
    const showRings = difficulty === "squire";
    for (const r of this.squireClueRings) r.visible = showRings;
  }
}
