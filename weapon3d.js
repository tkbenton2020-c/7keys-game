import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/addons/BufferGeometryUtils.js'

export const WEAPON_STATS = {
 stick:         { dmg: 1.00, reach: 2.65, speed: 1.00, crit: 0.00, stagger: 1.00, color: 0xffe6a6 },
 cudgel:        { dmg: 1.45, reach: 2.75, speed: 1.04, crit: 0.04, stagger: 1.35, color: 0xffb366 },
 longsword:     { dmg: 1.85, reach: 3.15, speed: 0.92, crit: 0.08, stagger: 1.15, color: 0xd6eeff },
 tideBlade:     { dmg: 2.05, reach: 2.95, speed: 0.84, crit: 0.20, stagger: 1.05, color: 0x7ef3e8 },
 raiderCleaver: { dmg: 2.25, reach: 3.22, speed: 1.06, crit: 0.12, stagger: 1.50, color: 0xff8a65 }
}

function paint(geo, hex, tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0) {
 const g = geo.index ? geo.toNonIndexed() : geo.clone()
 g.deleteAttribute('uv')
 if (rx) g.rotateX(rx)
 if (ry) g.rotateY(ry)
 if (rz) g.rotateZ(rz)
 if (tx || ty || tz) g.translate(tx, ty, tz)
 const c = new T.Color(hex)
 const n = g.attributes.position.count
 const arr = new Float32Array(n * 3)
 for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b }
 g.setAttribute('color', new T.BufferAttribute(arr, 3))
 return g
}

function buildWeaponMeshes() {
 const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.55 })
 const woodMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.18 })
 const map = {}

 // 1. Aaron's Practice Stick (1 draw call)
 map.stick = new T.Mesh(mergeGeometries([
  paint(new T.CylinderGeometry(0.025, 0.036, 1.16, 8), 0xa86b35, 0, 0.36, 0),
  paint(new T.CylinderGeometry(0.033, 0.033, 0.24, 8), 0x4b2a17, 0, 0.02, 0),
  paint(new T.CylinderGeometry(0.029, 0.029, 0.07, 8), 0xb8864b, 0, 0.92, 0)
 ]), woodMat)

 // 2. Goblin Cudgel (1 draw call)
 {
  const parts = [
   paint(new T.CylinderGeometry(0.038, 0.026, 0.72, 8), 0x6b3e20, 0, 0.18, 0),
   paint(new T.CylinderGeometry(0.092, 0.048, 0.48, 8), 0x6b3e20, 0, 0.70, 0),
   paint(new T.CylinderGeometry(0.096, 0.088, 0.10, 8), 0x5c646c, 0, 0.78, 0)
  ]
  for (let i = 0; i < 4; i++) {
   const a = (i * Math.PI) / 2
   parts.push(paint(new T.ConeGeometry(0.024, 0.10, 5), 0x5c646c, Math.cos(a) * 0.10, 0.78, Math.sin(a) * 0.10, Math.sin(a) * (Math.PI / 2), 0, -Math.cos(a) * (Math.PI / 2)))
  }
  map.cudgel = new T.Mesh(mergeGeometries(parts), woodMat)
 }

 // 3. Militia Longsword (1 draw call)
 map.longsword = new T.Mesh(mergeGeometries([
  paint(new T.CylinderGeometry(0.023, 0.025, 0.24, 8), 0x4a2918, 0, 0.02, 0),
  paint(new T.SphereGeometry(0.042, 8, 6), 0xd4a44a, 0, -0.11, 0),
  paint(new T.BoxGeometry(0.28, 0.042, 0.052), 0xd4a44a, 0, 0.15, 0),
  paint(new T.BoxGeometry(0.072, 0.96, 0.022), 0xdce4ec, 0, 0.65, 0),
  paint(new T.ConeGeometry(0.042, 0.18, 4), 0xdce4ec, 0, 1.21, 0, 0, Math.PI / 4, 0)
 ]), mat)

 // 4. Smuggler's Tide-Steel Shortblade (1 draw call)
 map.tideBlade = new T.Mesh(mergeGeometries([
  paint(new T.CylinderGeometry(0.022, 0.024, 0.22, 8), 0x263844, 0, 0.01, 0),
  paint(new T.OctahedronGeometry(0.042, 0), 0x49e2d6, 0, -0.11, 0),
  paint(new T.BoxGeometry(0.24, 0.036, 0.048), 0xe6bc55, 0, 0.13, 0, 0, 0, 0.16),
  paint(new T.BoxGeometry(0.068, 0.56, 0.020), 0x5c8094, 0.01, 0.42, 0),
  paint(new T.BoxGeometry(0.056, 0.42, 0.018), 0x6ca2b8, 0.045, 0.86, 0, 0, 0, -0.18)
 ]), mat)

 // 5. Grokthar's Raider Cleaver (1 draw call)
 map.raiderCleaver = new T.Mesh(mergeGeometries([
  paint(new T.CylinderGeometry(0.028, 0.030, 0.36, 8), 0x8e241d, 0, 0.05, 0),
  paint(new T.BoxGeometry(0.22, 0.05, 0.06), 0x62686e, 0, 0.24, 0),
  paint(new T.BoxGeometry(0.18, 0.82, 0.032), 0x62686e, 0.04, 0.68, 0),
  paint(new T.BoxGeometry(0.045, 0.82, 0.018), 0xcfd6dc, 0.13, 0.68, 0),
  paint(new T.BoxGeometry(0.22, 0.16, 0.030), 0x62686e, 0.06, 1.12, 0, 0, 0, -0.22)
 ]), mat)

 return map
}

export function createHeroWeapon(scene) {
 const group = new T.Group()
 const meshes = buildWeaponMeshes()
 for (const [k, m] of Object.entries(meshes)) {
  m.visible = k === 'stick'
  group.add(m)
 }
 scene.add(group)

 const slashMat = new T.MeshBasicMaterial({
  color: 0xffe6a6,
  transparent: true,
  opacity: 0.55,
  side: T.DoubleSide,
  depthWrite: false
 })
 const slash = new T.Mesh(new T.RingGeometry(0.95, 1.85, 16, 1, -0.8, 1.6), slashMat)
 slash.rotation.x = -Math.PI / 2
 slash.visible = false
 scene.add(slash)

 let currentId = 'stick'
 let drawAmount = 0
 const backPos = new T.Vector3()
 const backQuat = new T.Quaternion()
 const handPos = new T.Vector3()
 const handQuat = new T.Quaternion()
 const tmpEuler = new T.Euler()

 function setWeapon(id) {
  const next = meshes[id] ? id : 'stick'
  if (next === currentId) return
  meshes[currentId].visible = false
  meshes[next].visible = true
  currentId = next
  const st = WEAPON_STATS[next] || WEAPON_STATS.stick
  slashMat.color.setHex(st.color)
 }

 function update(actor, p, dt, weaponId, groundY, forceWield = false) {
  setWeapon(weaponId)
  if (p.perform) {
   group.visible = false
   slash.visible = false
   return
  }
  group.visible = true
  const wielding = Boolean(forceWield || p.weaponTime > 0 || p.swing > 0 || p.guard > 0)
  const step = dt > 0 ? dt : 0.016
  drawAmount = Math.max(0, Math.min(1, drawAmount + (wielding ? 1 : -1) * step / (wielding ? 0.09 : 0.28)))
  group.userData.drawn = wielding
  group.userData.drawAmount = drawAmount
  group.userData.weaponId = currentId

  const yaw = p.dir || 0
  backPos.set(-0.10, 1.15, -0.22).applyAxisAngle(T.Object3D.DEFAULT_UP, yaw).add(actor.g.position)
  backQuat.setFromEuler(tmpEuler.set(0.12, yaw, -0.52, 'YXZ'))

  // Update skeleton world matrices so palm socket reflects this frame's exact animation pose
  actor.g.updateMatrixWorld(true)
  if (actor.handSocket) {
   actor.handSocket.getWorldPosition(handPos)
   actor.handSocket.getWorldQuaternion(handQuat)
  } else if (actor.hand) {
   actor.hand.getWorldPosition(handPos)
   actor.hand.getWorldQuaternion(handQuat)
  } else {
   handPos.copy(actor.g.position).add(new T.Vector3(0.3, 1.0, 0.2))
   handQuat.setFromEuler(tmpEuler.set(0.88, yaw, 0, 'YXZ'))
  }

  group.position.copy(backPos).lerp(handPos, drawAmount)
  group.quaternion.copy(backQuat).slerp(handQuat, drawAmount)

  slash.visible = p.swing > 0.04 && p.swing < 0.30
  if (slash.visible) {
   const y = groundY != null ? groundY : actor.g.position.y
   slash.position.set(p.x, y + 1.05, p.z)
   slash.rotation.y = yaw - Math.PI / 2
   slashMat.opacity = Math.min(0.75, p.swing * 2.8)
   const sc = currentId === 'longsword' || currentId === 'raiderCleaver' ? 1.18 : currentId === 'tideBlade' ? 1.08 : 1.0
   slash.scale.setScalar(sc)
  }
 }

 return { group, slash, setWeapon, update }
}

// 1-draw-call atmospheric 3D prop for hidden Secret Areas (NO ground rings on Normal/Hero!)
export function createSecretProp(scene, x, z, groundY, opts = {}) {
 const woodCol = opts.locked ? 0x4b3322 : 0x764724
 const trimCol = opts.locked ? 0xd4a44a : 0x8d959c
 const geo = mergeGeometries([
  paint(new T.BoxGeometry(1.5, 0.24, 1.1), 0x7b786d, 0, 0.12, 0),
  paint(new T.BoxGeometry(0.96, 0.56, 0.62), woodCol, 0, 0.50, 0),
  paint(new T.BoxGeometry(1.00, 0.12, 0.66), trimCol, 0, 0.62, 0),
  paint(new T.BoxGeometry(0.14, 0.18, 0.08), trimCol, 0, 0.52, 0.33),
  paint(new T.CylinderGeometry(0.04, 0.05, 1.45, 6), woodCol, -0.92, 0.72, -0.15),
  paint(new T.OctahedronGeometry(0.13, 0), 0xffd27a, -0.92, 1.48, -0.15)
 ])
 const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.25 }))
 mesh.position.set(x, groundY, z)
 mesh.rotation.y = opts.yaw || 0
 scene.add(mesh)
 return { g: mesh }
}
