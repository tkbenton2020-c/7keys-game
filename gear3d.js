import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/addons/BufferGeometryUtils.js'

const BONE_ALIASES = {
 head: ['mixamorigHead', 'mixamorig:Head', 'Head'],
 headTop: ['mixamorigHeadTop_End', 'mixamorig:HeadTop_End', 'HeadTop_End'],
 neck: ['mixamorigNeck', 'mixamorig:Neck', 'Neck'],
 spine2: ['mixamorigSpine2', 'mixamorig:Spine2', 'Spine2'],
 spine1: ['mixamorigSpine1', 'mixamorig:Spine1', 'Spine1'],
 spine: ['mixamorigSpine', 'mixamorig:Spine', 'Spine'],
 lShoulder: ['mixamorigLeftArm', 'mixamorig:LeftArm', 'LeftArm'],
 rShoulder: ['mixamorigRightArm', 'mixamorig:RightArm', 'RightArm'],
 lForeArm: ['mixamorigLeftForeArm', 'mixamorig:LeftForeArm', 'LeftForeArm'],
 rForeArm: ['mixamorigRightForeArm', 'mixamorig:RightForeArm', 'RightForeArm'],
 lHand: ['mixamorigLeftHand', 'mixamorig:LeftHand', 'LeftHand'],
 rHand: ['mixamorigRightHand', 'mixamorig:RightHand', 'RightHand'],
 lLeg: ['mixamorigLeftLeg', 'mixamorig:LeftLeg', 'LeftLeg'],
 rLeg: ['mixamorigRightLeg', 'mixamorig:RightLeg', 'RightLeg'],
 lFoot: ['mixamorigLeftFoot', 'mixamorig:LeftFoot', 'LeftFoot'],
 rFoot: ['mixamorigRightFoot', 'mixamorig:RightFoot', 'RightFoot']
}

function findBoneIdx(bones, names) {
 for (const n of names) {
  const i = bones.findIndex(b => b.name === n)
  if (i >= 0) return i
 }
 return -1
}

function paintSkinned(geo, hex, boneIdx, matrix) {
 const g = geo.index ? geo.toNonIndexed() : geo.clone()
 g.deleteAttribute('uv')
 if (matrix) g.applyMatrix4(matrix)
 const c = new T.Color(hex)
 const n = g.attributes.position.count
 const col = new Float32Array(n * 3)
 const si = new Uint16Array(n * 4)
 const sw = new Float32Array(n * 4)
 for (let i = 0; i < n; i++) {
  col[i * 3] = c.r
  col[i * 3 + 1] = c.g
  col[i * 3 + 2] = c.b
  si[i * 4] = boneIdx
  sw[i * 4] = 1
 }
 g.setAttribute('color', new T.BufferAttribute(col, 3))
 g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4))
 g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4))
 return g
}

function matAt(pos, quat, sx = 1, sy = 1, sz = 1) {
 const m = new T.Matrix4()
 const q = quat || new T.Quaternion()
 m.compose(pos, q, new T.Vector3(sx, sy, sz))
 return m
}

function alignY(dir) {
 const q = new T.Quaternion()
 q.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize())
 return q
}

export function createHeroGear(actor) {
 if (!actor || !actor.m) return { update() {}, mesh: null }
 let heroMesh = null
 actor.m.traverse(o => { if (!heroMesh && o.isSkinnedMesh && o.skeleton) heroMesh = o })
 if (!heroMesh || !heroMesh.skeleton) return { update() {}, mesh: null }

 actor.m.updateMatrixWorld(true)
 const skel = heroMesh.skeleton
 const bones = skel.bones
 const rootBind = actor.m.matrixWorld.clone()
 const invBind = rootBind.clone().invert()

 // Compute rest-pose bone positions in heroMesh-local bind space
 const idx = {}
 const restPos = {}
 const tmpM = new T.Matrix4()
 for (const [k, aliases] of Object.entries(BONE_ALIASES)) {
  const bi = findBoneIdx(bones, aliases)
  idx[k] = bi
  if (bi >= 0) {
   tmpM.copy(skel.boneInverses[bi]).invert()
   // boneInverses[bi] is inverse of bone bind-world matrix; bring into heroMesh local space via invBind
   tmpM.premultiply(invBind)
   restPos[k] = new T.Vector3().setFromMatrixPosition(tmpM)
  }
 }

 // Derive character scale factor in mesh-local units (reference height ~1.75 in native GLB meters)
 const headH = (restPos.headTop && restPos.lFoot)
  ? Math.abs(restPos.headTop.y - restPos.lFoot.y)
  : 1.72
 const S = headH / 1.72
 const shW = (restPos.lShoulder && restPos.rShoulder)
  ? restPos.lShoulder.distanceTo(restPos.rShoulder)
  : 0.36 * S
 const isMel = Boolean(actor.m.getObjectByName('char1'))
 const isSlender = isMel || shW < 0.33 * S

 const sharedMat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.56,
  metalness: 0.36
 })

 const gearMesh = new T.SkinnedMesh(new T.BufferGeometry(), sharedMat)
 gearMesh.name = 'HeroVisibleGear3D'
 gearMesh.frustumCulled = false
 gearMesh.visible = false
 gearMesh.bind(skel, rootBind)
 actor.m.add(gearMesh)

 let lastKey = ''

 function buildGeometry(gear, opts = {}) {
  const parts = []
  const add = (geo, hex, bIdx, pos, quat, sx = 1, sy = 1, sz = 1) => {
   if (bIdx < 0) return
   parts.push(paintSkinned(geo, hex, bIdx, matAt(pos, quat, sx, sy, sz)))
  }

  // 1. HEAD: Iron Cap (forged iron dome + bronze brow band + center crest)
  if (gear.head === 'cap' && idx.head >= 0 && restPos.head) {
   const hBase = restPos.head
   const hTop = restPos.headTop || hBase.clone().add(new T.Vector3(0, 0.23 * S, 0))
   const hVec = hTop.clone().sub(hBase)
   const hLen = Math.max(0.16 * S, hVec.length())
   const hUp = hVec.clone().normalize()
   const hQuat = alignY(hUp)
   const capCenter = hBase.clone().addScaledVector(hUp, hLen * 0.80).add(new T.Vector3(0, 0, -0.010 * S))
   const r = (isSlender ? 0.124 : 0.136) * S

   // Main forged iron dome sitting cleanly on crown of skull (above eyes & face)
   add(new T.SphereGeometry(r, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), 0x7a8592, idx.head, capCenter, hQuat, 1.0, 0.92, 1.06)
   // Bronze brow rim right above forehead
   add(new T.CylinderGeometry(r * 1.02, r * 1.05, 0.024 * S, 12), 0xd4a44a, idx.head, capCenter.clone().addScaledVector(hUp, 0.006 * S), hQuat, 1.0, 1.0, 1.06)
   // Top ridge crest running front-to-back
   add(new T.BoxGeometry(0.020 * S, 0.028 * S, r * 1.78), 0xaeb8c4, idx.head, capCenter.clone().addScaledVector(hUp, r * 0.84), hQuat)
  }

  // 2. BODY / CHEST: Troll-hide Work Apron OR Padded Jerkin
  if ((gear.chest === 'apron' || gear.chest === 'jerkin') && idx.spine2 >= 0 && restPos.spine2) {
   const sp2 = restPos.spine2
   const sp1 = restPos.spine1 || sp2.clone().add(new T.Vector3(0, -0.12 * S, 0))
   const sp0 = restPos.spine || sp1.clone().add(new T.Vector3(0, -0.12 * S, 0))
   const torsoW = Math.max(0.24 * S, shW * 0.88)
   const torsoD = (isSlender ? 0.195 : 0.225) * S
   const chestMid = sp2.clone().lerp(sp1, 0.35)

   if (gear.chest === 'apron') {
    // Troll-hide Work Apron: layered russet leather bib + heavy belt + brass buckle + lower apron flap + shoulder straps
    const leather = 0x8a4822
    const trim = 0x522914
    const brass = 0xd4a44a
    // Front leather bib over chest
    add(new T.BoxGeometry(torsoW * 0.82, 0.24 * S, 0.034 * S), leather, idx.spine2, chestMid.clone().add(new T.Vector3(0, 0.03 * S, torsoD * 0.56)))
    // Waist belt wrapping torso
    add(new T.CylinderGeometry(torsoW * 0.54, torsoW * 0.56, 0.055 * S, 10), trim, idx.spine1 >= 0 ? idx.spine1 : idx.spine2, sp1.clone().add(new T.Vector3(0, -0.03 * S, 0)), null, 1.0, 1.0, torsoD / torsoW * 1.08)
    // Brass belt buckle
    add(new T.BoxGeometry(0.065 * S, 0.052 * S, 0.025 * S), brass, idx.spine1 >= 0 ? idx.spine1 : idx.spine2, sp1.clone().add(new T.Vector3(0, -0.03 * S, torsoD * 0.62)))
    // Lower apron skirt panel (front)
    add(new T.BoxGeometry(torsoW * 0.90, 0.24 * S, 0.032 * S), leather, idx.spine1 >= 0 ? idx.spine1 : idx.spine2, sp0.clone().add(new T.Vector3(0, -0.04 * S, torsoD * 0.56)))
    // Front tool pocket
    add(new T.BoxGeometry(torsoW * 0.46, 0.095 * S, 0.026 * S), 0x673519, idx.spine1 >= 0 ? idx.spine1 : idx.spine2, sp0.clone().add(new T.Vector3(0, -0.03 * S, torsoD * 0.62)))
    // Left & right leather shoulder straps
    for (const side of [-1, 1]) {
     add(new T.BoxGeometry(0.042 * S, 0.14 * S, torsoD * 0.98), trim, idx.spine2, sp2.clone().add(new T.Vector3(side * torsoW * 0.30, 0.11 * S, 0)))
    }
   } else if (gear.chest === 'jerkin') {
    const base = 0x563e2c
    const plate = 0x6d523c
    const gold = 0xd6a752
    if (isMel) {
     add(new T.CylinderGeometry(torsoW * 0.50, torsoW * 0.52, 0.052 * S, 10), 0x4b2f1c, idx.spine1 >= 0 ? idx.spine1 : idx.spine2, sp1.clone().add(new T.Vector3(0, -0.03 * S, 0)), null, 1.0, 1.0, (torsoD / torsoW) * 1.06)
     add(new T.BoxGeometry(0.062 * S, 0.048 * S, 0.024 * S), gold, idx.spine1 >= 0 ? idx.spine1 : idx.spine2, sp1.clone().add(new T.Vector3(0, -0.03 * S, torsoD * 0.56)))
    } else {
     add(new T.CylinderGeometry(torsoW * 0.56, torsoW * 0.52, 0.36 * S, 12), base, idx.spine2, chestMid.clone().add(new T.Vector3(0, 0.01 * S, 0)), null, 1.0, 1.0, (torsoD / torsoW) * 1.12)
     add(new T.BoxGeometry(torsoW * 0.86, 0.22 * S, 0.036 * S), plate, idx.spine2, chestMid.clone().add(new T.Vector3(0, 0.05 * S, torsoD * 0.56)))
     for (const dy of [-0.03, 0.03, 0.09]) {
      add(new T.BoxGeometry(torsoW * 0.78, 0.016 * S, 0.024 * S), gold, idx.spine2, chestMid.clone().add(new T.Vector3(0, dy * S, torsoD * 0.61)))
     }
     for (const side of [-1, 1]) {
      const pPos = sp2.clone().add(new T.Vector3(side * (shW * 0.52), 0.08 * S, 0))
      const pQ = new T.Quaternion().setFromEuler(new T.Euler(0, 0, -side * 0.32))
      add(new T.SphereGeometry(0.088 * S, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), plate, idx.spine2, pPos, pQ, 1.1, 0.75, 1.15)
      add(new T.CylinderGeometry(0.090 * S, 0.094 * S, 0.018 * S, 10), gold, idx.spine2, pPos.clone().add(new T.Vector3(0, -0.01 * S, 0)), pQ, 1.1, 1.0, 1.15)
     }
     add(new T.CylinderGeometry(torsoW * 0.55, torsoW * 0.57, 0.058 * S, 10), 0x3b2618, idx.spine1 >= 0 ? idx.spine1 : idx.spine2, sp1.clone().add(new T.Vector3(0, -0.04 * S, 0)), null, 1.0, 1.0, (torsoD / torsoW) * 1.12)
     add(new T.BoxGeometry(0.070 * S, 0.056 * S, 0.028 * S), gold, idx.spine1 >= 0 ? idx.spine1 : idx.spine2, sp1.clone().add(new T.Vector3(0, -0.04 * S, torsoD * 0.63)))
    }
   }
  }

  // 3. BADGE (Watch Badge): gleaming brass militia shield pinned on left chest
  if (gear.pin === 'watch' && idx.spine2 >= 0 && restPos.spine2) {
   const torsoW = Math.max(0.24 * S, shW * 0.88)
   const torsoD = (isSlender ? 0.195 : 0.225) * S
   const zOff = (gear.chest === 'apron' || gear.chest === 'jerkin') ? torsoD * 0.65 : torsoD * 0.56
   const badgePos = restPos.spine2.clone().add(new T.Vector3(torsoW * 0.24, 0.04 * S, zOff))
   add(new T.OctahedronGeometry(0.036 * S, 0), 0xf0be52, idx.spine2, badgePos, null, 0.9, 1.15, 0.35)
   add(new T.OctahedronGeometry(0.022 * S, 0), 0x265f7e, idx.spine2, badgePos.clone().add(new T.Vector3(0, 0, 0.008 * S)), null, 0.85, 1.05, 0.35)
  }

  // 4. NECKLACE (Sea Glass Locket): gold chain + glowing sea-glass pendant at collarbone
  if (gear.neck === 'locket' && idx.spine2 >= 0 && restPos.spine2) {
   const torsoD = (isSlender ? 0.195 : 0.225) * S
   const zOff = (gear.chest === 'apron' || gear.chest === 'jerkin') ? torsoD * 0.62 : torsoD * 0.53
   const neckPos = restPos.spine2.clone().add(new T.Vector3(0, 0.09 * S, zOff))
   add(new T.OctahedronGeometry(0.026 * S, 0), 0x5be6d8, idx.spine2, neckPos, null, 0.85, 1.15, 0.4)
   add(new T.TorusGeometry(0.030 * S, 0.006 * S, 6, 10), 0xe6bc55, idx.spine2, neckPos)
  }

  // 5. HANDS (Work Gloves): fitted reinforced leather bracers + brass cuff on both forearms
  if (gear.hands === 'gloves') {
   for (const [faKey, hKey] of [['lForeArm', 'lHand'], ['rForeArm', 'rHand']]) {
    if (idx[faKey] >= 0 && restPos[faKey] && restPos[hKey]) {
     const a = restPos[faKey], b = restPos[hKey]
     const dir = b.clone().sub(a)
     const len = Math.max(0.14 * S, dir.length())
     const q = alignY(dir)
     const cuffPos = a.clone().lerp(b, 0.72)
     const r = (isSlender ? 0.038 : 0.044) * S
     add(new T.CylinderGeometry(r * 0.92, r * 1.08, len * 0.44, 8), 0x6e3b1f, idx[faKey], cuffPos, q)
     add(new T.CylinderGeometry(r * 1.10, r * 1.12, 0.020 * S, 8), 0xd4a44a, idx[faKey], a.clone().lerp(b, 0.50), q)
    }
   }
  }

  // 6. FEET (Trail Boots): fitted armored leather trail boots + gold top cuff on both shins/ankles
  if (gear.feet === 'boots') {
   for (const [lKey, fKey] of [['lLeg', 'lFoot'], ['rLeg', 'rFoot']]) {
    if (idx[lKey] >= 0 && restPos[lKey] && restPos[fKey]) {
     const a = restPos[lKey], b = restPos[fKey]
     const dir = b.clone().sub(a)
     const len = Math.max(0.24 * S, dir.length())
     const q = alignY(dir)
     const shinPos = a.clone().lerp(b, 0.62)
     const r = (isSlender ? 0.058 : 0.066) * S
     // Boot shaft
     add(new T.CylinderGeometry(r * 0.88, r * 1.16, len * 0.66, 8), 0x5c311b, idx[lKey], shinPos, q)
     // Top cuff + brass trim
     add(new T.CylinderGeometry(r * 1.22, r * 1.18, 0.036 * S, 8), 0xd4a44a, idx[lKey], a.clone().lerp(b, 0.30), q)
     // Boot foot cap
     add(new T.BoxGeometry(r * 1.85, 0.075 * S, r * 3.1), 0x482414, idx[lKey], b.clone().add(new T.Vector3(0, -0.02 * S, 0.045 * S)))
    }
   }
  }

  // 7. BACK QUIVER ACCENT (when Mel's Bow companion call-in is unlocked)
  if (opts.hasBow && idx.spine2 >= 0 && restPos.spine2) {
   const torsoD = (isSlender ? 0.195 : 0.225) * S
   const qPos = restPos.spine2.clone().add(new T.Vector3(0.08 * S, 0.02 * S, -torsoD * 0.68))
   const qQuat = new T.Quaternion().setFromEuler(new T.Euler(0.10, 0, -0.42))
   add(new T.CylinderGeometry(0.044 * S, 0.034 * S, 0.42 * S, 8), 0x6b3a1e, idx.spine2, qPos, qQuat)
   add(new T.CylinderGeometry(0.047 * S, 0.045 * S, 0.030 * S, 8), 0xd4a44a, idx.spine2, qPos.clone().add(new T.Vector3(-0.07 * S, 0.17 * S, 0)), qQuat)
   for (const dx of [-0.015, 0, 0.015]) {
    add(new T.ConeGeometry(0.012 * S, 0.06 * S, 4), 0xf0ead6, idx.spine2, qPos.clone().add(new T.Vector3(-0.09 * S + dx * S, 0.24 * S, 0)), qQuat)
   }
  }

  if (!parts.length) return null
  const merged = mergeGeometries(parts, false)
  for (const p of parts) p.dispose()
  return merged
 }

 function update(gear, opts = {}) {
  const g = gear || {}
  const key = [g.head || '', g.chest || '', g.hands || '', g.feet || '', g.pin || '', g.neck || '', opts.hasBow ? '1' : '0'].join('|')
  if (key === lastKey) return
  lastKey = key
  const nextGeo = buildGeometry(g, opts)
  if (gearMesh.geometry) gearMesh.geometry.dispose()
  if (nextGeo) {
   gearMesh.geometry = nextGeo
   gearMesh.visible = true
  } else {
   gearMesh.geometry = new T.BufferGeometry()
   gearMesh.visible = false
  }
  gearMesh.userData.gearKey = key
 }

 return { update, mesh: gearMesh }
}
