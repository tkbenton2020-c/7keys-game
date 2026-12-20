// 2D Circle-vs-AABB, Circle-vs-OrientedBox, and Circle-vs-Circle collision solver for Pour Farm
export class CollisionWorld {
  constructor(playHalf = 36) {
    this.playHalf = playHalf;
    this.boxes = [];
    this.orientedBoxes = [];
    this.circles = [];
  }

  addBox(x, z, w, d, tag = 'solid') {
    const b = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, tag, enabled: true };
    this.boxes.push(b);
    return b;
  }

  addOrientedBox(cx, cz, w, d, rotY = 0, tag = 'solid') {
    const b = {
      cx, cz,
      hw: w / 2, hd: d / 2,
      cos: Math.cos(rotY),
      sin: Math.sin(rotY),
      tag,
      enabled: true
    };
    this.orientedBoxes.push(b);
    return b;
  }

  addCircle(x, z, r, tag = 'solid') {
    const c = { x, z, r, tag, enabled: true };
    this.circles.push(c);
    return c;
  }

  resolve(x, z, radius = 0.52) {
    let rx = Math.max(-this.playHalf, Math.min(this.playHalf, x));
    let rz = Math.max(-this.playHalf, Math.min(this.playHalf, z));
    let hitTag = null;

    for (let iter = 0; iter < 3; iter++) {
      // Circles
      for (const c of this.circles) {
        if (!c.enabled) continue;
        const dx = rx - c.x;
        const dz = rz - c.z;
        const minDist = c.r + radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < minDist * minDist) {
          hitTag = c.tag;
          const d = Math.sqrt(d2) || 0.0001;
          rx = c.x + (dx / d) * minDist;
          rz = c.z + (dz / d) * minDist;
        }
      }
      // Axis-aligned boxes
      for (const b of this.boxes) {
        if (!b.enabled) continue;
        const cx = Math.max(b.minX, Math.min(b.maxX, rx));
        const cz = Math.max(b.minZ, Math.min(b.maxZ, rz));
        const dx = rx - cx;
        const dz = rz - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < radius * radius) {
          hitTag = b.tag;
          if (d2 > 1e-6) {
            const d = Math.sqrt(d2);
            rx = cx + (dx / d) * radius;
            rz = cz + (dz / d) * radius;
          } else {
            const dl = Math.abs(rx - b.minX);
            const dr = Math.abs(b.maxX - rx);
            const dt = Math.abs(rz - b.minZ);
            const db = Math.abs(b.maxZ - rz);
            const m = Math.min(dl, dr, dt, db);
            if (m === dl) rx = b.minX - radius;
            else if (m === dr) rx = b.maxX + radius;
            else if (m === dt) rz = b.minZ - radius;
            else rz = b.maxZ + radius;
          }
        }
      }
      // Oriented boxes (local +Y rotation matching Three.js Object3D.rotation.y)
      for (const b of this.orientedBoxes) {
        if (!b.enabled) continue;
        const wx = rx - b.cx;
        const wz = rz - b.cz;
        // World -> Local
        let lx =  wx * b.cos - wz * b.sin;
        let lz =  wx * b.sin + wz * b.cos;
        const clx = Math.max(-b.hw, Math.min(b.hw, lx));
        const clz = Math.max(-b.hd, Math.min(b.hd, lz));
        const dx = lx - clx;
        const dz = lz - clz;
        const d2 = dx * dx + dz * dz;
        if (d2 < radius * radius) {
          hitTag = b.tag;
          if (d2 > 1e-6) {
            const d = Math.sqrt(d2);
            lx = clx + (dx / d) * radius;
            lz = clz + (dz / d) * radius;
          } else {
            const dl = Math.abs(lx + b.hw);
            const dr = Math.abs(b.hw - lx);
            const dt = Math.abs(lz + b.hd);
            const db = Math.abs(b.hd - lz);
            const m = Math.min(dl, dr, dt, db);
            if (m === dl) lx = -b.hw - radius;
            else if (m === dr) lx = b.hw + radius;
            else if (m === dt) lz = -b.hd - radius;
            else lz = b.hd + radius;
          }
          // Local -> World
          rx = b.cx + lx * b.cos + lz * b.sin;
          rz = b.cz - lx * b.sin + lz * b.cos;
        }
      }
    }

    return { x: rx, z: rz, hit: hitTag !== null, hitTag };
  }
}
