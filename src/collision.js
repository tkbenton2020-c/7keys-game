// 2D Circle-vs-AABB, Circle-vs-OrientedBox, and Circle-vs-Circle collision solver
// Scene-scoped so hidden scenes' colliders NEVER block the player in open grass!
import { sceneOf } from './scenes.js?v=20261221b';

export const SCENE_WALK_BOUNDS = {
  pour_farm:      { minX: -72.5, maxX: 34.5,  minZ: -29.0, maxZ: 47.6 },
  training_woods: { minX: -53.5, maxX: 44.0,  minZ: 50.8,  maxZ: 213.5 },
  home_hollows:   { minX: 12.8,  maxX: 55.6,  minZ: 178.8, maxZ: 221.2 },
  ridgeback:      { minX: 55.4,  maxX: 118.0, minZ: 185.0, maxZ: 225.0 },
};

export class CollisionWorld {
  constructor(bounds = 36) {
    if (typeof bounds === 'number') {
      this.minX = -bounds; this.maxX = bounds;
      this.minZ = -bounds; this.maxZ = bounds;
    } else {
      this.minX = bounds.minX; this.maxX = bounds.maxX;
      this.minZ = bounds.minZ; this.maxZ = bounds.maxZ;
    }
    this.activeScene = 'pour_farm';
    this.boxes = [];
    this.orientedBoxes = [];
    this.circles = [];
  }

  setActiveScene(sceneId) {
    this.activeScene = sceneId || 'pour_farm';
  }

  addBox(x, z, w, d, tag = 'solid', sceneId = null) {
    const b = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, tag, enabled: true, scene: sceneId || sceneOf(x, z) };
    this.boxes.push(b);
    return b;
  }

  addOrientedBox(cx, cz, w, d, rotY = 0, tag = 'solid', sceneId = null) {
    const b = {
      cx, cz,
      hw: w / 2, hd: d / 2,
      cos: Math.cos(rotY),
      sin: Math.sin(rotY),
      tag,
      enabled: true,
      scene: sceneId || sceneOf(cx, cz)
    };
    this.orientedBoxes.push(b);
    return b;
  }

  addCircle(x, z, r, tag = 'solid', sceneId = null) {
    const c = { x, z, r, tag, enabled: true, scene: sceneId || sceneOf(x, z) };
    this.circles.push(c);
    return c;
  }

  resolve(x, z, radius = 0.52, sceneOverride = null) {
    const sc = sceneOverride || this.activeScene;
    const sb = SCENE_WALK_BOUNDS[sc];
    const minX = sb ? sb.minX : this.minX;
    const maxX = sb ? sb.maxX : this.maxX;
    const minZ = sb ? sb.minZ : this.minZ;
    const maxZ = sb ? sb.maxZ : this.maxZ;

    let rx = Math.max(minX, Math.min(maxX, x));
    let rz = Math.max(minZ, Math.min(maxZ, z));
    let hitTag = null;

    // Training Woods borders Millbrook along z=178.5 (x>12.6, open Millstone Road gate at x in [21.5..31.5])
    // and along x=12.6 (z>178.5, open Sanctuary trail gate at z in [190.5..201.5]).
    // Clamp against whichever visible fence edge the hero is closer to — NEVER teleport sideways!
    if (sc === 'training_woods' && rz > 178.0 && rx > 12.2) {
      const inNorthGate = (rx >= 21.5 && rx <= 31.5 && rz <= 181.0);
      const inWestGate  = (rz >= 190.5 && rz <= 201.5 && rx <= 14.5);
      if (!inNorthGate && !inWestGate) {
        const dNorth = rz - 178.0;
        const dWest  = rx - 12.2;
        if (dNorth <= dWest) rz = 178.0;
        else rx = 12.2;
        hitTag = 'scene_border';
      }
    }
    // Pour Farm northwest pasture fence along x=-35.0 for z < 10.5 (guides to Cove trail)
    if (sc === 'pour_farm' && rz < 10.5 && rx < -34.6) {
      rx = -34.6;
      hitTag = 'scene_border';
    }

    for (let iter = 0; iter < 3; iter++) {
      for (const c of this.circles) {
        if (!c.enabled) continue;
        if (sc && c.scene !== 'all' && c.scene !== sc) continue;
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
      for (const b of this.boxes) {
        if (!b.enabled) continue;
        if (sc && b.scene !== 'all' && b.scene !== sc) continue;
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
      for (const b of this.orientedBoxes) {
        if (!b.enabled) continue;
        if (sc && b.scene !== 'all' && b.scene !== sc) continue;
        const wx = rx - b.cx;
        const wz = rz - b.cz;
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
          rx = b.cx + lx * b.cos + lz * b.sin;
          rz = b.cz - lx * b.sin + lz * b.cos;
        }
      }
    }

    rx = Math.max(minX, Math.min(maxX, rx));
    rz = Math.max(minZ, Math.min(maxZ, rz));
    return { x: rx, z: rz, hit: hitTag !== null, hitTag };
  }
}
