// Clean, rock-solid 2D collision solver (AABB + Circle + World Bounds)
export class CollisionWorld {
  constructor(playHalf = 45.5) {
    this.playHalf = playHalf;
    this.boxes = [];   // { minX, maxX, minZ, maxZ, tag }
    this.circles = []; // { x, z, r, tag }
  }

  addBox(cx, cz, w, d, tag = 'wall') {
    this.boxes.push({
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
      tag
    });
  }

  addCircle(x, z, r, tag = 'prop') {
    this.circles.push({ x, z, r, tag });
  }

  resolve(x, z, radius = 0.55) {
    let rx = x;
    let rz = z;
    let hitTag = null;

    // 2 iterations for crisp corner sliding
    for (let iter = 0; iter < 2; iter++) {
      // World treeline bounds
      const limit = this.playHalf - radius;
      if (rx < -limit) { rx = -limit; hitTag = hitTag || 'treeline'; }
      if (rx >  limit) { rx =  limit; hitTag = hitTag || 'treeline'; }
      if (rz < -limit) { rz = -limit; hitTag = hitTag || 'treeline'; }
      if (rz >  limit) { rz =  limit; hitTag = hitTag || 'treeline'; }

      // AABB boxes (buildings, fences, hay, cart)
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
        const dx = rx - closestX;
        const dz = rz - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          hitTag = hitTag || b.tag;
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          } else {
            // Inside box: push out along shallowest axis
            const penL = Math.abs(rx - b.minX);
            const penR = Math.abs(b.maxX - rx);
            const penT = Math.abs(rz - b.minZ);
            const penB = Math.abs(b.maxZ - rz);
            const m = Math.min(penL, penR, penT, penB);
            if (m === penL) rx = b.minX - radius;
            else if (m === penR) rx = b.maxX + radius;
            else if (m === penT) rz = b.minZ - radius;
            else rz = b.maxZ + radius;
          }
        }
      }

      // Circles (pond water, well, boulders, trees, NPCs)
      for (let i = 0; i < this.circles.length; i++) {
        const c = this.circles[i];
        const dx = rx - c.x;
        const dz = rz - c.z;
        const minD = radius + c.r;
        const distSq = dx * dx + dz * dz;
        if (distSq < minD * minD) {
          hitTag = hitTag || c.tag;
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = minD - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          } else {
            rx += minD;
          }
        }
      }
    }

    return { x: rx, z: rz, hit: hitTag !== null, hitTag };
  }
}
