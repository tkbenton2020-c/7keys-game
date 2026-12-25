import * as T from '../vendor/three.module.js'
import { height } from '../land.js'

export const farmArrival = { x: -26, z: -34 }

export function farmViewWeight(p) {
  return T.MathUtils.smoothstep(1 - Math.hypot(p.x + 35, p.z + 45) / 29, 0, 0.65)
}

// Dressing is concentrated along the existing walkable road and flush with the terrain.
export function buildApproach(scene) {
  let seed = 9471
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const root = new T.Group()
  root.name = 'Pour Farm road and porch'
  scene.add(root)

  // Mobile 28: bake the road stones, stems & flowers into ONE vertex-coloured mesh (was 3 instanced draw calls).
  const baked = []
  const marker = new T.Object3D()
  function placeInstances(name, geometry, instances, roughness = .88) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    const pos = g.attributes.position, nor = g.attributes.normal
    const v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3()
    instances.forEach(({ x, y, z, sx, sy, sz, angle, tint }) => {
      marker.position.set(x, y, z)
      marker.rotation.set(0, angle, 0)
      marker.scale.set(sx, sy, sz)
      marker.updateMatrix()
      nm.getNormalMatrix(marker.matrix)
      const c = new T.Color(tint)
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(marker.matrix)
        n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize()
        baked.push([v.x, v.y, v.z, n.x, n.y, n.z, c.r, c.g, c.b])
      }
    })
    g.dispose()
  }

  const stones = [], stems = [], flowers = []
  const stoneColors = [0xa39178, 0xbead91, 0x797a6d, 0x988771, 0xbea483]
  const flowerColors = [0xffddd1, 0xfff4d3, 0xcb3e31, 0xe9603a]
  for (let i = 0; i < 360; i++) {
    const z = -55.4 + random() * 28
    const center = Math.max(-40, z * 40 / 52)
    const edge = random() ** .6 * 2.75
    const x = center + (i % 2 ? edge : -edge)
    const radius = .06 + random() ** 2 * .25
    stones.push({
      x, z, y: height(x, z) + .02,
      sx: radius * (1 + random()), sy: radius * .38, sz: radius,
      angle: random() * Math.PI, tint: stoneColors[i % stoneColors.length]
    })
  }
  for (let cluster = 0; cluster < 30; cluster++) {
    const centerZ = -55 + random() * 27
    const centerX = Math.max(-40, centerZ * 40 / 52) + (cluster % 2 ? 1 : -1) * (3.1 + random() * 1.5)
    for (let i = 0; i < 9; i++) {
      const x = centerX + random() * .8 - .4, z = centerZ + random() * 1.25 - .62
      const floor = height(x, z), tall = .13 + random() * .34
      stems.push({ x, z, y: floor + tall * .5, sx: .025, sy: tall, sz: .025, angle: 0,
        tint: i % 2 ? 0x607745 : 0x819250 })
      if (i < 6) {
        flowers.push({ x, z, y: floor + tall, sx: .072, sy: .037, sz: .073, angle: random(),
          tint: flowerColors[cluster % flowerColors.length] })
      }
    }
  }
  // Mobile 35: Cozy wildflower clusters framing farmhouse porch, stone path & Mel's chicken coop (0 extra draw calls!)
  const cozyColors = [0xfff4d3, 0xffd24c, 0xe04b3a, 0xffd8cb, 0xc8b2f0]
  const cozySpots = [
    // Farmhouse porch left & right (front porch faces +z at (-40, -55.6))
    [-44.2, -54.0, 14], [-42.6, -53.2, 12], [-37.4, -53.2, 12], [-35.6, -54.0, 14],
    [-45.0, -56.5, 10], [-34.8, -56.5, 10],
    // Stone path from porch toward yard & road
    [-41.8, -50.6, 11], [-38.0, -50.2, 11], [-34.2, -47.6, 10], [-30.8, -45.5, 10],
    // Around Mel's chicken coop & fence line (-25.2, -43.9)
    [-28.2, -43.0, 12], [-27.6, -45.6, 11], [-23.0, -45.8, 12], [-22.4, -42.2, 11], [-25.0, -40.8, 10],
  ]
  cozySpots.forEach(([cx, cz, count], idx) => {
    for (let i = 0; i < count; i++) {
      const ang = random() * Math.PI * 2, rad = 0.25 + random() * 1.15
      const x = cx + Math.cos(ang) * rad, z = cz + Math.sin(ang) * rad
      const floor = height(x, z), tall = .16 + random() * .34
      stems.push({ x, z, y: floor + tall * .5, sx: .028, sy: tall, sz: .028, angle: 0,
        tint: i % 2 ? 0x55753d : 0x74914a })
      flowers.push({ x, z, y: floor + tall, sx: .092, sy: .048, sz: .092, angle: random() * Math.PI,
        tint: cozyColors[(idx + i) % cozyColors.length] })
    }
  })
    placeInstances('Embedded road stones', new T.OctahedronGeometry(1, 0), stones)
  placeInstances('Wayside stems', new T.CylinderGeometry(.38, .7, 1, 4), stems)
  placeInstances('Wayside flowers', new T.OctahedronGeometry(1, 0), flowers)
  const P = [], N = [], C = []
  for (const b of baked) { P.push(b[0], b[1], b[2]); N.push(b[3], b[4], b[5]); C.push(b[6], b[7], b[8]) }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(P, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(C, 3))
  geo.computeBoundingSphere()
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .88, flatShading: true }))
  mesh.name = 'Pour Farm road stones, stems & flowers'
  root.add(mesh)
  return root
}

// The tracks are shallow tonal bands baked into the farm ground texture.
export function paintFarmApproach(ctx) {
  ctx.save()
  ctx.lineCap = 'round'
  for (const side of [-1, 1]) {
    for (const [width, paint] of [[.54, '#664a322c'], [.20, '#68432638']]) {
      ctx.strokeStyle = paint
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(-22.3 + side * .83, -29)
      ctx.bezierCurveTo(-29 + side * .85, -38, -39 + side * .85, -48, -40 + side * .85, -54.4)
      ctx.stroke()
    }
  }
  ctx.restore()
}

// Three distant ridge silhouettes add depth to the view north from the porch.
export function buildFarmRidges(scene) {
  const ridges = new T.Group()
  ridges.name = 'Mountains beyond Pour Farm'
  const profile = [.12,.16,.25,.20,.43,.48,.64,.55,.77,.92,.78,.61,.66,.46,.51,.38,.45,.26,.21,.25,.10]
  const palette = [
    { z: -159, scale: 37, tip: 0x8ba8bf, base: 0xb4c9d7, offset: 1 },
    { z: -149, scale: 23, tip: 0x72979f, base: 0xa7bfbe, offset: 4 },
    { z: -139, scale: 12, tip: 0x597e79, base: 0x9eb6ae, offset: 8 }
  ]
  const coords = [], colors = []
  for (const { z, scale, tip, base, offset } of palette) {
    const top = new T.Color(tip), bottom = new T.Color(base)
    const add = (x, y, tint) => { coords.push(x, y, z); colors.push(tint.r, tint.g, tint.b) }
    for (let i = 0; i < profile.length - 1; i++) {
      const x = -190 + i * 15, next = x + 15
      const left = profile[(i + offset) % profile.length] * scale
      const right = profile[(i + offset + 1) % profile.length] * scale
      add(x, -10, bottom); add(next, -10, bottom); add(next, right, top)
      add(x, -10, bottom); add(next, right, top); add(x, left, top)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  ridges.add(new T.Mesh(geometry, new T.MeshBasicMaterial({
    side: T.DoubleSide, vertexColors: true, fog: false, depthWrite: false,
    transparent: true, opacity: 0
  })))
  scene.add(ridges)
  return ridges
}

// Mobile 35: 4 pecking farmyard chickens in ONE instanced draw call near Mel's chicken coop & yard
export function buildCoopChickens(scene) {
  const parts = []
  const m = new T.Object3D()
  function addPart(geo, x, y, z, sx, sy, sz, rx, color) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone()
    const pos = g.attributes.position, nor = g.attributes.normal
    const v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3()
    m.position.set(x, y, z); m.rotation.set(rx, 0, 0); m.scale.set(sx, sy, sz); m.updateMatrix()
    nm.getNormalMatrix(m.matrix)
    const c = new T.Color(color)
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrix)
      n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize()
      parts.push([v.x, v.y, v.z, n.x, n.y, n.z, c.r, c.g, c.b])
    }
    g.dispose()
  }
  const sph = new T.IcosahedronGeometry(1, 0)
  const cone = new T.ConeGeometry(1, 1, 5)
  const box = new T.BoxGeometry(1, 1, 1)
  // Plump feathered body, breast, tail feathers, head, beak, red comb & wattle, 2 legs
  addPart(sph, 0, 0.25, 0, 0.16, 0.14, 0.22, 0, 0xf6ebd6)
  addPart(sph, 0, 0.27, 0.10, 0.13, 0.12, 0.13, 0, 0xfff6e5)
  addPart(box, 0, 0.31, -0.22, 0.10, 0.15, 0.14, -0.45, 0xd8b88c)
  addPart(sph, 0, 0.42, 0.19, 0.085, 0.085, 0.09, 0, 0xfff8ea)
  addPart(cone, 0, 0.41, 0.30, 0.032, 0.09, 0.032, Math.PI / 2, 0xf2b535)
  addPart(box, 0, 0.51, 0.19, 0.028, 0.065, 0.085, 0, 0xd4312a)
  addPart(sph, 0, 0.36, 0.25, 0.028, 0.035, 0.025, 0, 0xd4312a)
  addPart(box, -0.05, 0.07, 0.0, 0.022, 0.14, 0.022, 0, 0xd99b26)
  addPart(box, 0.05, 0.07, 0.0, 0.022, 0.14, 0.022, 0, 0xd99b26)
  sph.dispose(); cone.dispose(); box.dispose()

  const P = [], N = [], C = []
  for (const b of parts) { P.push(b[0], b[1], b[2]); N.push(b[3], b[4], b[5]); C.push(b[6], b[7], b[8]) }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(P, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(C, 3))
  geo.computeBoundingSphere()

  const flocks = [
    { cx: -27.2, cz: -42.0, r: 0.95, spd: 0.42, phase: 0.0, sc: 1.12, tint: 0xffffff },
    { cx: -30.5, cz: -46.8, r: 0.85, spd: 0.36, phase: 1.7, sc: 1.05, tint: 0xe8c7a3 },
    { cx: -34.0, cz: -49.2, r: 1.05, spd: 0.38, phase: 3.1, sc: 1.10, tint: 0xf7e3c6 },
    { cx: -36.5, cz: -51.0, r: 0.95, spd: 0.34, phase: 4.6, sc: 1.08, tint: 0xdca77c },
  ]
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true })
  const mesh = new T.InstancedMesh(geo, mat, flocks.length)
  mesh.name = 'Pour Farm coop chickens'
  const col = new T.Color()
  flocks.forEach((f, i) => { col.setHex(f.tint); mesh.setColorAt(i, col) })
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  scene.add(mesh)

  const dummy = new T.Object3D()
  function update(time) {
    for (let i = 0; i < flocks.length; i++) {
      const f = flocks[i]
      const cycle = (time * 0.45 + f.phase) % 5.0
      const pecking = cycle > 2.6
      const ang = time * f.spd * (pecking ? 0.15 : 1.0) + f.phase
      const x = f.cx + Math.cos(ang) * f.r
      const z = f.cz + Math.sin(ang) * f.r
      const y = height(x, z)
      const yaw = Math.atan2(-Math.sin(ang), Math.cos(ang))
      const peckDip = pecking ? Math.max(0, Math.sin((time * 9.5 + f.phase) * 1.4)) * 0.58 : Math.abs(Math.sin(time * 7 + i)) * 0.08
      dummy.position.set(x, y, z)
      dummy.rotation.set(peckDip, yaw, 0)
      dummy.scale.setScalar(f.sc)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  update(0)
  return { mesh, update }
}
