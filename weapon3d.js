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

// Build a true diamond-section medieval tapered blade with beveled steel edges & central fuller
function buildDiamondBlade(yStart, length, baseHalfW, tipHalfW, baseHalfT, tipHalfT, edgeHex, ridgeHex, tipLen = 0.16, curveX = 0) {
 const segs = 10
 const pos = []
 const col = []
 const cEdge = new T.Color(edgeHex)
 const cRidge = new T.Color(ridgeHex)
 function ring(t) {
  const y = yStart + length * t
  const hw = baseHalfW + (tipHalfW - baseHalfW) * Math.pow(t, 1.15)
  const ht = baseHalfT + (tipHalfT - baseHalfT) * Math.pow(t, 1.05)
  const cx = curveX * t * t
  // 4-point diamond cross-section: +X edge, +Z ridge, -X edge, -Z ridge
  return [
   [cx + hw, y, 0, cEdge],
   [cx, y, ht, cRidge],
   [cx - hw, y, 0, cEdge],
   [cx, y, -ht, cRidge]
  ]
 }
 function pushTri(a, b, c) {
  pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2])
  col.push(a[3].r, a[3].g, a[3].b, b[3].r, b[3].g, b[3].b, c[3].r, c[3].g, c[3].b)
 }
 let prev = ring(0)
 for (let i = 1; i <= segs; i++) {
  const cur = ring(i / segs)
  for (let k = 0; k < 4; k++) {
   const kn = (k + 1) % 4
   pushTri(prev[k], cur[k], cur[kn])
   pushTri(prev[k], cur[kn], prev[kn])
  }
  prev = cur
 }
 // Sharp beveled point
 const tip = [curveX * 1.18, yStart + length + tipLen, 0, cEdge]
 for (let k = 0; k < 4; k++) {
  const kn = (k + 1) % 4
  pushTri(prev[k], tip, prev[kn])
 }
 const geo = new T.BufferGeometry()
 geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
 geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
 geo.computeVertexNormals()
 return geo
}

// Ribbed leather-wrapped grip sized to fit cleanly inside the 3.2cm sculpted fist cavity (y = -0.095..+0.095)
function buildLeatherGrip(yCenter, length, radius, leatherHex, wrapHex, ringHex) {
 const parts = [
  paint(new T.CylinderGeometry(radius * 0.94, radius * 1.0, length, 10), leatherHex, 0, yCenter, 0)
 ]
 const ribs = 5
 for (let i = 0; i < ribs; i++) {
  const ry = yCenter - length * 0.38 + (i / (ribs - 1)) * length * 0.76
  parts.push(paint(new T.TorusGeometry(radius * 0.97, radius * 0.14, 5, 10), wrapHex, 0, ry, 0, Math.PI / 2, 0, 0))
 }
 // Top & bottom bronze bolster ferrules
 parts.push(paint(new T.CylinderGeometry(radius * 1.18, radius * 1.06, 0.018, 10), ringHex, 0, yCenter + length * 0.5, 0))
 parts.push(paint(new T.CylinderGeometry(radius * 1.06, radius * 1.18, 0.018, 10), ringHex, 0, yCenter - length * 0.5, 0))
 return parts
}

function buildWeaponMeshes() {
 const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.72, flatShading: true })
 const woodMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.80, metalness: 0.18 })
 const map = {}

 // 1. Aaron's Practice Stick (1 draw call) — wrapped grip centered at y=0, radius 1.55cm
 map.stick = new T.Mesh(mergeGeometries([
  paint(new T.CylinderGeometry(0.018, 0.022, 1.14, 8), 0x9c6230, 0, 0.34, 0),
  ...buildLeatherGrip(0.0, 0.18, 0.0138, 0x452614, 0x2c170b, 0x7c5b34),
  paint(new T.CylinderGeometry(0.021, 0.020, 0.05, 8), 0x8b6a3e, 0, 0.88, 0),
  paint(new T.SphereGeometry(0.021, 8, 6), 0x8b6a3e, 0, -0.23, 0)
 ]), woodMat)

 // 2. Goblin Cudgel (1 draw call) — tapered grip at y=0, spiked iron-banded head
 {
  const parts = [
   paint(new T.CylinderGeometry(0.024, 0.016, 0.66, 8), 0x62371b, 0, 0.18, 0),
   ...buildLeatherGrip(0.0, 0.17, 0.0138, 0x3b2011, 0x24130a, 0x5d646b),
   paint(new T.CylinderGeometry(0.072, 0.034, 0.44, 8), 0x5e341a, 0, 0.66, 0),
   paint(new T.CylinderGeometry(0.078, 0.070, 0.08, 8), 0x5c646c, 0, 0.74, 0),
   paint(new T.CylinderGeometry(0.062, 0.056, 0.06, 8), 0x5c646c, 0, 0.56, 0)
  ]
  for (let i = 0; i < 6; i++) {
   const a = (i * Math.PI) / 3
   parts.push(paint(new T.ConeGeometry(0.018, 0.085, 5), 0x8a939c, Math.cos(a) * 0.078, 0.74, Math.sin(a) * 0.078, Math.sin(a) * (Math.PI / 2), 0, -Math.cos(a) * (Math.PI / 2)))
  }
  map.cudgel = new T.Mesh(mergeGeometries(parts), woodMat)
 }

 // 3. Militia Longsword (1 draw call) — Real medieval faceted sword!
 //    Leather ribbed grip (radius 1.35cm) dead-center in fist, arched forged-bronze crossguard flush above fist,
 //    beveled diamond-section tapered steel blade with central fuller groove, and faceted wheel pommel flush below pinky!
 map.longsword = new T.Mesh(mergeGeometries([
  // Leather-wrapped ribbed grip (y = -0.080..+0.072, centered slightly toward thumb so crossguard & pommel frame fist)
  ...buildLeatherGrip(-0.004, 0.152, 0.0135, 0x432314, 0x29140a, 0xb88b3d),
  // Faceted medieval wheel pommel (flush below pinky at y = -0.104)
  paint(new T.CylinderGeometry(0.031, 0.031, 0.020, 8), 0xc49540, 0, -0.104, 0, Math.PI / 2, 0, 0),
  paint(new T.CylinderGeometry(0.018, 0.018, 0.028, 8), 0x8e6727, 0, -0.104, 0, Math.PI / 2, 0, 0),
  paint(new T.OctahedronGeometry(0.011, 0), 0xdcb25a, 0, -0.136, 0),
  // Forged-bronze medieval crossguard with central ecusson & gracefully flared tapered quillons (flush above fist at y = +0.084)
  paint(new T.BoxGeometry(0.066, 0.030, 0.040), 0xb88938, 0, 0.084, 0),
  paint(new T.ConeGeometry(0.021, 0.040, 4), 0xc99c45, 0, 0.103, 0, 0, Math.PI / 4, 0),
  paint(new T.CylinderGeometry(0.010, 0.018, 0.112, 6), 0xc49540, 0.080, 0.094, 0, 0, 0, -Math.PI / 2 + 0.18),
  paint(new T.CylinderGeometry(0.010, 0.018, 0.112, 6), 0xc49540, -0.080, 0.094, 0, 0, 0, Math.PI / 2 - 0.18),
  paint(new T.OctahedronGeometry(0.015, 0), 0xdcb25a, 0.138, 0.104, 0),
  paint(new T.OctahedronGeometry(0.015, 0), 0xdcb25a, -0.138, 0.104, 0),
  // Beveled diamond-section tapered medieval steel blade (y = 0.096..1.14)
  buildDiamondBlade(0.096, 0.88, 0.034, 0.015, 0.011, 0.0045, 0xe8eff5, 0x9aa9b8, 0.17, 0),
  // Darkened central fuller groove on both flats
  paint(new T.BoxGeometry(0.012, 0.56, 0.018), 0x62707d, 0, 0.40, 0)
 ]), mat)

 // 4. Smuggler's Tide-Steel Shortblade (1 draw call) — Swept curved cutlass/shortblade
 map.tideBlade = new T.Mesh(mergeGeometries([
  ...buildLeatherGrip(-0.004, 0.152, 0.0135, 0x1f3340, 0x122029, 0xd4a94d),
  paint(new T.OctahedronGeometry(0.028, 0), 0x4ee6da, 0, -0.118, 0),
  paint(new T.BoxGeometry(0.062, 0.028, 0.040), 0xd6aa4c, 0, 0.100, 0),
  paint(new T.CylinderGeometry(0.010, 0.016, 0.095, 6), 0xe2b859, 0.070, 0.114, 0, 0, 0, -Math.PI / 2 + 0.28),
  paint(new T.CylinderGeometry(0.010, 0.016, 0.085, 6), 0xe2b859, -0.065, 0.092, 0, 0, 0, Math.PI / 2 + 0.18),
  buildDiamondBlade(0.110, 0.72, 0.034, 0.016, 0.010, 0.004, 0xa8e8f0, 0x4a788f, 0.15, 0.065)
 ]), mat)

 // 5. Grokthar's Raider Cleaver (1 draw call) — Heavy brutal forged war-cleaver
 map.raiderCleaver = new T.Mesh(mergeGeometries([
  ...buildLeatherGrip(-0.004, 0.176, 0.0145, 0x6e1d17, 0x3b0f0c, 0x5c6268),
  paint(new T.OctahedronGeometry(0.032, 0), 0x5c6268, 0, -0.132, 0),
  paint(new T.BoxGeometry(0.150, 0.034, 0.046), 0x555b61, 0, 0.118, 0),
  paint(new T.BoxGeometry(0.110, 0.76, 0.020), 0x4c5258, 0.024, 0.51, 0),
  buildDiamondBlade(0.130, 0.76, 0.028, 0.036, 0.009, 0.007, 0xdce3e8, 0x8d97a1, 0.14, 0.055),
  paint(new T.BoxGeometry(0.145, 0.13, 0.020), 0x4c5258, 0.042, 0.92, 0, 0, 0, -0.24)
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
