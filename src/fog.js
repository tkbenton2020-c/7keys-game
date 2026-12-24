import { ZONE_BOUNDS, isRoad } from "./terrain.js";
import { SECRETS } from "./data.js";

const COLS = 40;
const ROWS = 34;

export class FogMap {
  constructor() {
    this.grids = {
      militia: new Uint8Array(COLS * ROWS),
      pourFarm: new Uint8Array(COLS * ROWS)
    };
  }

  loadFromState(state) {
    for (const z of ["militia", "pourFarm"]) {
      const arr = this.grids[z];
      arr.fill(0);
      const saved = state.fog?.[z];
      if (typeof saved === "string" && saved.length === COLS * ROWS) {
        for (let i = 0; i < arr.length; i++) arr[i] = saved.charCodeAt(i) === 49 ? 1 : 0;
      }
    }
  }

  saveToState(state) {
    for (const z of ["militia", "pourFarm"]) {
      let s = "";
      const arr = this.grids[z];
      for (let i = 0; i < arr.length; i++) s += arr[i] ? "1" : "0";
      state.fog[z] = s;
    }
  }

  reveal(zone, wx, wz, radiusWorld = 24) {
    const b = ZONE_BOUNDS[zone];
    const grid = this.grids[zone];
    if (!b || !grid) return;
    const cx = ((wx - b.minX) / (b.maxX - b.minX)) * COLS;
    const cz = ((wz - b.minZ) / (b.maxZ - b.minZ)) * ROWS;
    const rx = (radiusWorld / (b.maxX - b.minX)) * COLS;
    const rz = (radiusWorld / (b.maxZ - b.minZ)) * ROWS;

    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(COLS - 1, Math.ceil(cx + rx));
    const z0 = Math.max(0, Math.floor(cz - rz));
    const z1 = Math.min(ROWS - 1, Math.ceil(cz + rz));
    for (let j = z0; j <= z1; j++) {
      for (let i = x0; i <= x1; i++) {
        const dx = (i + 0.5 - cx) / rx;
        const dz = (j + 0.5 - cz) / rz;
        if (dx * dx + dz * dz <= 1.0) {
          grid[j * COLS + i] = 1;
        }
      }
    }
  }

  getExploredPct(zone) {
    const grid = this.grids[zone];
    if (!grid) return 0;
    let count = 0;
    for (let i = 0; i < grid.length; i++) if (grid[i]) count++;
    return Math.round((count / grid.length) * 100);
  }

  render(canvas, zone, heroPos, heroYaw, state, objectivePos) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const b = ZONE_BOUNDS[zone];
    const grid = this.grids[zone];

    const toX = (wx) => ((wx - b.minX) / (b.maxX - b.minX)) * w;
    const toY = (wz) => ((wz - b.minZ) / (b.maxZ - b.minZ)) * h;

    // Unexplored dark slate base
    ctx.fillStyle = "#161b22";
    ctx.fillRect(0, 0, w, h);

    const cw = w / COLS;
    const ch = h / ROWS;

    for (let j = 0; j < ROWS; j++) {
      for (let i = 0; i < COLS; i++) {
        const wx = b.minX + ((i + 0.5) / COLS) * (b.maxX - b.minX);
        const wz = b.minZ + ((j + 0.5) / ROWS) * (b.maxZ - b.minZ);
        if (!grid[j * COLS + i]) {
          ctx.fillStyle = "#1c222b";
          ctx.fillRect(i * cw, j * ch, cw + 0.6, ch + 0.6);
          continue;
        }
        if (zone === "pourFarm" && wx < -98) ctx.fillStyle = "#225c7c";
        else if (zone === "pourFarm" && wx < -86) ctx.fillStyle = "#bca877";
        else if (isRoad(zone, wx, wz)) ctx.fillStyle = "#917958";
        else ctx.fillStyle = zone === "militia" ? "#456835" : "#4b753a";
        ctx.fillRect(i * cw, j * ch, cw + 0.6, ch + 0.6);
      }
    }

    // Landmark labels on revealed terrain
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    const landmarks = zone === "militia"
      ? [
          { name: "Training Yard", x: 0, z: -30 },
          { name: "Watchtower", x: -6, z: -58 },
          { name: "South Gate", x: 0, z: 68, gate: true }
        ]
      : [
          { name: "Ocean Shore", x: -96, z: 10 },
          { name: "Windmill", x: -54, z: -24 },
          { name: "Well Yard", x: 4, z: 8 },
          { name: "Farmhouse", x: 36, z: -24 },
          { name: "Red Barn", x: -28, z: 32 },
          { name: "Apple Orchard", x: 74, z: 62 },
          { name: "North Gate", x: 0, z: -96, gate: true },
          { name: "South Gate", x: 0, z: 98, gate: true }
        ];

    for (const lm of landmarks) {
      const lx = toX(lm.x), ly = toY(lm.z);
      if (lm.gate) {
        ctx.fillStyle = "#6ef094";
        ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillText(lm.name, lx + 1, ly - 7);
      ctx.fillStyle = "#f2ebd9";
      ctx.fillText(lm.name, lx, ly - 8);
    }

    // Secret Area gold star markers (once discovered)
    for (const s of SECRETS) {
      if (s.zone !== zone) continue;
      if (state.secrets[s.id]) {
        const sx = toX(s.x), sy = toY(s.z);
        ctx.fillStyle = "#ffae42";
        ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#1b1204";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText("★", sx, sy + 4);
        const labelX = Math.max(66, Math.min(w - 66, sx));
        ctx.fillStyle = "rgba(0,0,0,0.75)";
        ctx.fillText(s.name, labelX + 1, sy - 10);
        ctx.fillStyle = "#ffe0a3";
        ctx.fillText(s.name, labelX, sy - 11);
      }
    }

    // Objective marker
    if (objectivePos) {
      const ox = toX(objectivePos.x), oy = toY(objectivePos.z);
      ctx.strokeStyle = "#ffcf56";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(ox, oy, 8, 0, Math.PI * 2); ctx.stroke();
    }

    // Hero directional arrow
    const hx = toX(heroPos.x), hy = toY(heroPos.z);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(-heroYaw + Math.PI);
    ctx.fillStyle = "#64e8ff";
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6, 7);
    ctx.lineTo(0, 4);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
