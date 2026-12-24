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
  placeInstances('Embedded road stones', new T.IcosahedronGeometry(1, 0), stones)
  placeInstances('Wayside stems', new T.CylinderGeometry(.38, .7, 1, 4), stems)
  placeInstances('Wayside flowers', new T.IcosahedronGeometry(1, 0), flowers)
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
  for (const { z, scale, tip, base, offset } of palette) {
    const coords = [], colors = []
    const top = new T.Color(tip), bottom = new T.Color(base)
    function add(x, y, tint) {
      coords.push(x, y, z)
      colors.push(tint.r, tint.g, tint.b)
    }
    for (let i = 0; i < profile.length - 1; i++) {
      const x = -190 + i * 15, next = x + 15
      const left = profile[(i + offset) % profile.length] * scale
      const right = profile[(i + offset + 1) % profile.length] * scale
      add(x, -10, bottom); add(next, -10, bottom); add(next, right, top)
      add(x, -10, bottom); add(next, right, top); add(x, left, top)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    ridges.add(new T.Mesh(geometry, new T.MeshBasicMaterial({
      side: T.DoubleSide, vertexColors: true, fog: false, depthWrite: false,
      transparent: true, opacity: 0
    })))
  }
  scene.add(ridges)
  return ridges
}
