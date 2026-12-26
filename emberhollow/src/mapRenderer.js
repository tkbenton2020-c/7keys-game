// Emberhollow v4 — Painted Topographical Valley Map & Live Circular HUD Minimap
import { WORLD_BOUNDS, RELICS, NPCS, getLevelConfig } from './config.js?v=20261225j';
import { getHeight, getCreekZ } from './world.js?v=20261225j';

export const MAP_SIZE = 1024;
const SPAN_X = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
const SPAN_Z = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;

export function worldToMap(wx, wz, size = MAP_SIZE) {
  return {
    x: ((wx - WORLD_BOUNDS.minX) / SPAN_X) * size,
    y: ((wz - WORLD_BOUNDS.minZ) / SPAN_Z) * size,
  };
}

export function mapToWorld(mx, my, size = MAP_SIZE) {
  return {
    x: WORLD_BOUNDS.minX + (mx / size) * SPAN_X,
    z: WORLD_BOUNDS.minZ + (my / size) * SPAN_Z,
  };
}

function seeded(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export class PaintedMapRenderer {
  constructor() {
    this.baseCanvases = {};
  }

  ensureBaked(levelId = 'level1') {
    if (this.baseCanvases[levelId]) return this.baseCanvases[levelId];
    if (levelId === 'level2') return this._bakeLevel2();
    if (levelId === 'level3') return this._bakeLevel3();
    const c = document.createElement('canvas');
    c.width = MAP_SIZE;
    c.height = MAP_SIZE;
    const ctx = c.getContext('2d');

    // 1. Sample real world heightmap on 256x256 grid with hillshade & elevation contours
    const G = 256;
    const tmp = document.createElement('canvas');
    tmp.width = G;
    tmp.height = G;
    const tctx = tmp.getContext('2d');
    const img = tctx.createImageData(G, G);
    const data = img.data;

    const heights = new Float32Array(G * G);
    for (let j = 0; j < G; j++) {
      const wz = WORLD_BOUNDS.minZ + (j / (G - 1)) * SPAN_Z;
      for (let i = 0; i < G; i++) {
        const wx = WORLD_BOUNDS.minX + (i / (G - 1)) * SPAN_X;
        heights[j * G + i] = getHeight(wx, wz);
      }
    }

    for (let j = 0; j < G; j++) {
      const wz = WORLD_BOUNDS.minZ + (j / (G - 1)) * SPAN_Z;
      for (let i = 0; i < G; i++) {
        const wx = WORLD_BOUNDS.minX + (i / (G - 1)) * SPAN_X;
        const h = heights[j * G + i];
        const hL = heights[j * G + Math.max(0, i - 1)];
        const hR = heights[j * G + Math.min(G - 1, i + 1)];
        const hU = heights[Math.max(0, j - 1) * G + i];
        const hD = heights[Math.min(G - 1, j + 1) * G + i];

        const nx = (hL - hR) * 0.55;
        const nz = (hU - hD) * 0.55;
        const shade = Math.max(0.68, Math.min(1.24, 0.96 + (nx * -0.65 + nz * -0.55)));

        let r = 104, g = 132, b = 78;
        if (wx > 18 && wz < 64 && wz > -48) {
          const w = Math.min(1, (wx - 18) / 28);
          r = r * (1 - w) + 64 * w; g = g * (1 - w) + 108 * w; b = b * (1 - w) + 60 * w;
        }
        if (wx < -18 && wz < 46 && wz > -86) {
          const w = Math.min(1, (-18 - wx) / 30);
          r = r * (1 - w) + 158 * w; g = g * (1 - w) + 124 * w; b = b * (1 - w) + 88 * w;
        }
        if (wz < -58) {
          const w = Math.min(1, (-58 - wz) / 32);
          r = r * (1 - w) + 92 * w; g = g * (1 - w) + 80 * w; b = b * (1 - w) + 78 * w;
        }
        const vd = Math.hypot((wx - 0) / 34, (wz - 84) / 24);
        if (vd < 1.0) {
          const w = Math.pow(1 - vd, 1.4) * 0.85;
          r = r * (1 - w) + 194 * w; g = g * (1 - w) + 165 * w; b = b * (1 - w) + 116 * w;
        }

        const grain = (seeded(i * 19 + j * 97) - 0.5) * 10;
        const elevTint = Math.max(-14, Math.min(20, h * 1.4));
        const cPhase = Math.abs(((h / 2.4) % 1 + 1) % 1);
        const cMult = (cPhase < 0.055 || cPhase > 0.945) ? 0.84 : 1.0;
        const cDist = Math.abs(wz - getCreekZ(wx));
        const bankTint = cDist < 7.5 ? 0.88 + (cDist / 7.5) * 0.12 : 1.0;

        const idx = (j * G + i) * 4;
        data[idx]     = Math.max(18, Math.min(245, (r * shade + elevTint + grain) * cMult * bankTint));
        data[idx + 1] = Math.max(18, Math.min(240, (g * shade + elevTint * 0.9 + grain) * cMult * bankTint));
        data[idx + 2] = Math.max(16, Math.min(225, (b * shade + elevTint * 0.65 + grain) * cMult * bankTint));
        data[idx + 3] = 255;
      }
    }
    tctx.putImageData(img, 0, 0);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(tmp, 0, 0, MAP_SIZE, MAP_SIZE);

    // 2. Painted Pinecrest Creek water ribbon
    const drawCreekPath = () => {
      ctx.beginPath();
      for (let wx = WORLD_BOUNDS.minX; wx <= WORLD_BOUNDS.maxX; wx += 3) {
        const p = worldToMap(wx, getCreekZ(wx));
        if (wx === WORLD_BOUNDS.minX) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
    };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawCreekPath(); ctx.strokeStyle = 'rgba(182, 158, 114, 0.72)'; ctx.lineWidth = 34; ctx.stroke();
    drawCreekPath(); ctx.strokeStyle = '#2d728a'; ctx.lineWidth = 22; ctx.stroke();
    drawCreekPath(); ctx.strokeStyle = '#5bb5cc'; ctx.lineWidth = 13; ctx.stroke();
    drawCreekPath(); ctx.strokeStyle = 'rgba(218, 248, 255, 0.55)'; ctx.lineWidth = 4; ctx.setLineDash([16, 18]); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 3. Hand-drawn Frontier Dirt Roads
    const roads = [
      [[0, 108], [0, 84], [0, 46], [0, 18], [0, -64], [0, -118]],
      [[0, 82], [22, 66], [42, 46], [56, 32], [78, 12]],
      [[0, 20], [-28, 6], [-48, -14], [-64, -28], [-76, -44]],
      [[-20, 82], [0, 84], [22, 82]],
    ];
    const strokeRoads = (color, width, dash = []) => {
      ctx.save();
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.setLineDash(dash);
      for (const r of roads) {
        ctx.beginPath();
        r.forEach(([x, z], i) => { const p = worldToMap(x, z); if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
        ctx.stroke();
      }
      ctx.restore();
    };
    strokeRoads('rgba(58, 40, 22, 0.55)', 18);
    strokeRoads('#c7a676', 12);
    strokeRoads('rgba(240, 218, 178, 0.55)', 5, [10, 12]);

    // 4. Wooden Bridges across Pinecrest Creek
    const bridges = [
      { x: 0, z: getCreekZ(0), rot: 0 },
      { x: 42, z: getCreekZ(42), rot: 0.15 },
      { x: -34, z: getCreekZ(-34), rot: -0.2 },
    ];
    for (const br of bridges) {
      const p = worldToMap(br.x, br.z);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(br.rot);
      ctx.fillStyle = '#5a3a1e'; ctx.fillRect(-14, -18, 28, 36);
      ctx.fillStyle = '#b98348'; ctx.fillRect(-10, -16, 20, 32);
      ctx.strokeStyle = '#3b2412'; ctx.lineWidth = 2;
      for (let py = -12; py <= 12; py += 6) { ctx.beginPath(); ctx.moveTo(-10, py); ctx.lineTo(10, py); ctx.stroke(); }
      ctx.restore();
    }

    // 5. Painted Woodland Tree Clusters
    const drawTree = (mx, my, rad, tone) => {
      ctx.fillStyle = 'rgba(20, 34, 18, 0.34)'; ctx.beginPath(); ctx.arc(mx + 3, my + 4, rad, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = tone; ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(176, 214, 120, 0.32)'; ctx.beginPath(); ctx.arc(mx - rad * 0.28, my - rad * 0.28, rad * 0.52, 0, Math.PI * 2); ctx.fill();
    };
    const treeZones = [
      { cx: 64, cz: 16, rx: 46, rz: 44, n: 68, tones: ['#2b5a2f', '#356c35', '#234b28', '#3e7738'] },
      { cx: 48, cz: 66, rx: 28, rz: 20, n: 24, tones: ['#356c35', '#427b3a', '#2b5a2f'] },
      { cx: -66, cz: 68, rx: 32, rz: 26, n: 28, tones: ['#356c35', '#2e5d30', '#48743a'] },
      { cx: 66, cz: -70, rx: 36, rz: 36, n: 32, tones: ['#2a4d2c', '#355c33', '#233f26'] },
      { cx: -76, cz: -84, rx: 30, rz: 28, n: 22, tones: ['#3a5034', '#4d5b3e'] },
    ];
    let seed = 101;
    for (const tz of treeZones) {
      for (let i = 0; i < tz.n; i++) {
        seed++;
        const a = seeded(seed * 3.1) * Math.PI * 2;
        const r = Math.sqrt(seeded(seed * 7.3));
        const wx = tz.cx + Math.cos(a) * tz.rx * r;
        const wz = tz.cz + Math.sin(a) * tz.rz * r;
        if (Math.abs(wz - getCreekZ(wx)) < 9) continue;
        if (Math.hypot(wx, wz - 84) < 28) continue;
        const p = worldToMap(wx, wz);
        drawTree(p.x, p.y, 7 + seeded(seed * 11.7) * 7, tz.tones[i % tz.tones.length]);
      }
    }

    // 6. Ironcrag Quarry rocky ridges & Cinder Keep ruin ring
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const wx = -95 + seeded(i * 13) * 62;
      const wz = -66 + seeded(i * 29) * 76;
      const p = worldToMap(wx, wz);
      ctx.fillStyle = 'rgba(78, 58, 42, 0.45)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 12 + seeded(i * 5) * 14, 7 + seeded(i * 9) * 7, seeded(i * 17) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    const kp = worldToMap(0, -118);
    ctx.strokeStyle = '#3b2e2a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(kp.x, kp.y, 44, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#d47c3a'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(kp.x, kp.y, 44, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 7. Emberhollow Village landmarks
    const drawBuilding = (wx, wz, bw, bh, rot, roofColor) => {
      const p = worldToMap(wx, wz);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(rot);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-bw / 2 + 3, -bh / 2 + 3, bw, bh);
      ctx.fillStyle = roofColor; ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      ctx.strokeStyle = '#2d1c10'; ctx.lineWidth = 2; ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
      ctx.beginPath(); ctx.moveTo(-bw / 2, 0); ctx.lineTo(bw / 2, 0); ctx.strokeStyle = 'rgba(255,235,195,0.45)'; ctx.stroke();
      ctx.restore();
    };
    drawBuilding(-21.5, 81.5, 24, 18, 0.85, '#9e4e32');
    drawBuilding(22.8, 82.0, 28, 20, -0.85, '#8c3d2b');
    drawBuilding(-15.5, 72.5, 20, 14, 0.55, '#6b5344');
    const bp = worldToMap(0, 84);
    ctx.save();
    ctx.fillStyle = 'rgba(218, 192, 146, 0.55)'; ctx.beginPath(); ctx.arc(bp.x, bp.y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(110, 78, 42, 0.65)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();

    // 8. Painted Region Cartography Typography
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labels = [
      { text: 'EMBERHOLLOW VILLAGE', x: 0, z: 108, size: 22 },
      { text: 'PINECREST WOODS', x: 68, z: -8, size: 21 },
      { text: 'Pinecrest Creek', x: -64, z: 42, size: 17, italic: true, color: '#d8f6ff' },
      { text: 'IRONCRAG QUARRY', x: -66, z: -56, size: 21 },
      { text: 'CINDER KEEP RUINS', x: 0, z: -136, size: 22 },
    ];
    for (const lb of labels) {
      const p = worldToMap(lb.x, lb.z);
      ctx.font = (lb.italic ? 'italic ' : '') + 'bold ' + lb.size + 'px Georgia, serif';
      ctx.strokeStyle = 'rgba(22, 14, 8, 0.85)'; ctx.lineWidth = 5; ctx.strokeText(lb.text, p.x, p.y);
      ctx.fillStyle = lb.color || '#f9ebd0'; ctx.fillText(lb.text, p.x, p.y);
    }
    ctx.restore();

    // 9. Parchment Vignette Border & Compass Rose
    const grad = ctx.createRadialGradient(MAP_SIZE / 2, MAP_SIZE / 2, MAP_SIZE * 0.36, MAP_SIZE / 2, MAP_SIZE / 2, MAP_SIZE * 0.68);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(26, 17, 10, 0.58)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
    ctx.strokeStyle = 'rgba(232, 186, 102, 0.55)'; ctx.lineWidth = 6; ctx.strokeRect(14, 14, MAP_SIZE - 28, MAP_SIZE - 28);

    const cx = 86, cy = MAP_SIZE - 86;
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(20, 14, 10, 0.65)'; ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8ba66'; ctx.lineWidth = 2.5; ctx.stroke();
    const pts = [[0, -34, '#f7d07a'], [0, 34, '#b88a44'], [34, 0, '#b88a44'], [-34, 0, '#b88a44']];
    for (const [px, py, col] of pts) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(px, py); ctx.lineTo(py === 0 ? 0 : 7, px === 0 ? 0 : 7); ctx.closePath(); ctx.fill();
    }
    ctx.font = 'bold 16px Georgia, serif'; ctx.fillStyle = '#fff0c8'; ctx.textAlign = 'center'; ctx.fillText('N', 0, -48);
    ctx.restore();

    this.baseCanvases.level1 = c;
    return c;
  }

  _bakeLevel2() {
    const c = document.createElement('canvas');
    c.width = MAP_SIZE; c.height = MAP_SIZE;
    const ctx = c.getContext('2d');
    const bg = ctx.createRadialGradient(512, 512, 40, 512, 512, 680);
    bg.addColorStop(0, '#1e4238');
    bg.addColorStop(0.6, '#132d27');
    bg.addColorStop(1, '#0b1b18');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

    // Murky marsh waterways
    ctx.fillStyle = 'rgba(24, 92, 78, 0.55)';
    for (let i = 0; i < 18; i++) {
      const px = seeded(i * 19 + 1) * MAP_SIZE, py = seeded(i * 29 + 3) * MAP_SIZE;
      ctx.beginPath(); ctx.ellipse(px, py, 95 + seeded(i) * 90, 55 + seeded(i + 5) * 60, seeded(i + 9) * 3, 0, Math.PI * 2); ctx.fill();
    }

    // Dry marsh islands
    const islands = [
      [0, 90, 145, 95], [-24, 16, 86, 78], [24, -18, 86, 78], [0, -102, 168, 125],
    ];
    for (const [wx, wz, rx, ry] of islands) {
      const p = worldToMap(wx, wz);
      ctx.fillStyle = '#2d4c3b'; ctx.strokeStyle = '#538a6d'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Timber Boardwalks
    const pTop = worldToMap(0, -64), pBot = worldToMap(0, 74);
    ctx.strokeStyle = '#9b7b54'; ctx.lineWidth = 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pBot.x, pBot.y); ctx.lineTo(pTop.x, pTop.y); ctx.stroke();
    const pWL = worldToMap(-24, 16), pWR = worldToMap(0, 16);
    ctx.beginPath(); ctx.moveTo(pWL.x, pWL.y); ctx.lineTo(pWR.x, pWR.y); ctx.stroke();
    const pEL = worldToMap(0, -18), pER = worldToMap(24, -18);
    ctx.beginPath(); ctx.moveTo(pEL.x, pEL.y); ctx.lineTo(pER.x, pER.y); ctx.stroke();

    // Labels
    ctx.textAlign = 'center';
    const labels = [
      ['BLACKFEN LANDING', 0, 96],
      ['SUNKEN BOARDWALKS', 0, 26],
      ['WEST BRAZIER', -26, 2],
      ['EAST BRAZIER', 26, -32],
      ['SUNKEN ABBEY SANCTUM', 0, -108],
    ];
    ctx.font = 'bold 24px Georgia, serif';
    for (const [txt, wx, wz] of labels) {
      const p = worldToMap(wx, wz);
      ctx.strokeStyle = 'rgba(8,20,16,0.9)'; ctx.lineWidth = 5; ctx.strokeText(txt, p.x, p.y);
      ctx.fillStyle = '#a8f5dc'; ctx.fillText(txt, p.x, p.y);
    }
    this.baseCanvases.level2 = c;
    return c;
  }

  _bakeLevel3() {
    const c = document.createElement('canvas');
    c.width = MAP_SIZE; c.height = MAP_SIZE;
    const ctx = c.getContext('2d');
    const bg = ctx.createRadialGradient(512, 420, 30, 512, 512, 680);
    bg.addColorStop(0, '#591a0d');
    bg.addColorStop(0.55, '#2b1210');
    bg.addColorStop(1, '#14090a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

    // Glowing lava channels
    ctx.strokeStyle = '#ff5719'; ctx.lineWidth = 34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(140, 980); ctx.bezierCurveTo(220, 620, 180, 340, 310, 110); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(884, 980); ctx.bezierCurveTo(800, 620, 840, 340, 710, 110); ctx.stroke();
    ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(140, 980); ctx.bezierCurveTo(220, 620, 180, 340, 310, 110); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(884, 980); ctx.bezierCurveTo(800, 620, 840, 340, 710, 110); ctx.stroke();

    // Basalt platforms & Obsidian Causeway
    const pads = [
      [0, 90, 150, 98], [-24, 12, 86, 76], [24, -14, 86, 76], [0, -106, 175, 130],
    ];
    for (const [wx, wz, rx, ry] of pads) {
      const p = worldToMap(wx, wz);
      ctx.fillStyle = '#33292d'; ctx.strokeStyle = '#ff7b33'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    const pTop = worldToMap(0, -64), pBot = worldToMap(0, 74);
    ctx.strokeStyle = '#4a3d45'; ctx.lineWidth = 34;
    ctx.beginPath(); ctx.moveTo(pBot.x, pBot.y); ctx.lineTo(pTop.x, pTop.y); ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = 'bold 24px Georgia, serif';
    const labels = [
      ['BASALT RIDGE CAMP', 0, 96],
      ['OBSIDIAN CAUSEWAY', 0, 18],
      ['OBSIDIAN GATE', 0, -54],
      ['THE ASHEN CITADEL', 0, -110],
    ];
    for (const [txt, wx, wz] of labels) {
      const p = worldToMap(wx, wz);
      ctx.strokeStyle = 'rgba(20,6,4,0.92)'; ctx.lineWidth = 5; ctx.strokeText(txt, p.x, p.y);
      ctx.fillStyle = '#ffd296'; ctx.fillText(txt, p.x, p.y);
    }
    this.baseCanvases.level3 = c;
    return c;
  }

  renderMinimap(canvas, game) {
    if (!canvas || !game || !game.entities.hero) return;
    const levelId = game.state?.currentLevel || 'level1';
    const levelCfg = getLevelConfig(levelId);
    const base = this.ensureBaked(levelId);
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, R = W * 0.5;
    const h = game.entities.hero;
    const now = performance.now() * 0.004;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath(); ctx.arc(R, R, R - 3, 0, Math.PI * 2); ctx.clip();

    const viewWorldRadius = 54;
    const centerMap = worldToMap(h.x, h.z);
    const srcW = viewWorldRadius * 2 * (MAP_SIZE / SPAN_X);
    const srcH = viewWorldRadius * 2 * (MAP_SIZE / SPAN_Z);
    ctx.fillStyle = '#1d2417'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(base, centerMap.x - srcW / 2, centerMap.y - srcH / 2, srcW, srcH, 0, 0, W, H);

    const toMini = (wx, wz) => ({
      x: R + ((wx - h.x) / viewWorldRadius) * (R - 6),
      y: R + ((wz - h.z) / viewWorldRadius) * (R - 6),
    });

    for (const reg of levelCfg.regions) {
      const p = toMini(reg.spawn.x, reg.spawn.z);
      if (Math.hypot(p.x - R, p.y - R) > R - 10) continue;
      ctx.fillStyle = game.state.discovered.includes(reg.id) ? '#f6d277' : '#8d806e';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 5); ctx.lineTo(p.x + 5, p.y); ctx.lineTo(p.x, p.y + 5); ctx.lineTo(p.x - 5, p.y); ctx.closePath(); ctx.fill();
    }
    for (const n of NPCS.filter(x => (x.level || 'level1') === levelId)) {
      const p = toMini(n.x, n.z);
      if (Math.hypot(p.x - R, p.y - R) > R - 10) continue;
      ctx.fillStyle = '#73d2ff'; ctx.beginPath(); ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0d1b24'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    for (const e of game.getActiveEnemies()) {
      const p = toMini(e.x, e.z);
      if (Math.hypot(p.x - R, p.y - R) > R - 8) continue;
      ctx.fillStyle = e.isBoss ? '#ff3b30' : '#ff6b57';
      ctx.beginPath(); ctx.arc(p.x, p.y, e.isBoss ? 5.5 : 3.8, 0, Math.PI * 2); ctx.fill();
    }

    // Camera view-cone wedge
    const camYaw = game.camConfig ? game.camConfig.yawOffset : 0;
    const camAngle = Math.atan2(-Math.cos(camYaw), -Math.sin(camYaw));
    ctx.save(); ctx.translate(R, R); ctx.fillStyle = 'rgba(255, 240, 195, 0.16)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R * 0.62, camAngle - 0.42, camAngle + 0.42); ctx.closePath(); ctx.fill(); ctx.restore();

    // Ash center directional arrow
    const heroAngle = Math.atan2(Math.cos(h.rotY), Math.sin(h.rotY));
    ctx.save(); ctx.translate(R, R); ctx.rotate(heroAngle + Math.PI / 2);
    ctx.fillStyle = '#53f2e0'; ctx.strokeStyle = '#09181a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();

    const rim = ctx.createRadialGradient(R, R, R * 0.65, R, R, R);
    rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, 'rgba(12, 8, 5, 0.48)');
    ctx.fillStyle = rim; ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Bright pulsing GOLD OBJECTIVE DIRECTION DOT
    const obj = game.getActiveObjective ? game.getActiveObjective() : null;
    if (obj && obj.target) {
      const dx = obj.target.x - h.x;
      const dz = obj.target.z - h.z;
      const worldDist = Math.hypot(dx, dz);
      const pulse = 1 + Math.sin(now * 2.2) * 0.18;
      let dotX, dotY, onRim = false;
      if (worldDist <= viewWorldRadius * 0.86) {
        const p = toMini(obj.target.x, obj.target.z); dotX = p.x; dotY = p.y;
      } else {
        onRim = true;
        const ang = Math.atan2(dz, dx);
        dotX = R + Math.cos(ang) * (R - 9);
        dotY = R + Math.sin(ang) * (R - 9);
      }
      ctx.save();
      ctx.fillStyle = 'rgba(255, 206, 72, 0.38)'; ctx.beginPath(); ctx.arc(dotX, dotY, 11 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd24c'; ctx.strokeStyle = '#2b1604'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(dotX, dotY, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff9de'; ctx.beginPath(); ctx.arc(dotX - 1.4, dotY - 1.4, 2.0, 0, Math.PI * 2); ctx.fill();
      if (onRim) {
        const ang = Math.atan2(dz, dx);
        ctx.translate(dotX, dotY); ctx.rotate(ang); ctx.fillStyle = '#ffe58a';
        ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(5, -4); ctx.lineTo(5, 4); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      game._lastMinimapDot = { x: Math.round(dotX), y: Math.round(dotY), onRim, objId: obj.id };
    }
  }

  renderWorldMap(canvas, game, view) {
    if (!canvas || !game) return;
    const levelId = game.state?.currentLevel || 'level1';
    const levelCfg = getLevelConfig(levelId);
    const base = this.ensureBaked(levelId);
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const zoom = view.zoom;
    const fitScale = Math.max(W / MAP_SIZE, H / MAP_SIZE) * zoom;
    const srcW = W / fitScale;
    const srcH = H / fitScale;
    const sx = Math.max(0, Math.min(MAP_SIZE - srcW, view.cx - srcW / 2));
    const sy = Math.max(0, Math.min(MAP_SIZE - srcH, view.cy - srcH / 2));
    view.cx = sx + srcW / 2;
    view.cy = sy + srcH / 2;
    view.fitScale = fitScale;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#19130d'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(base, sx, sy, srcW, srcH, 0, 0, W, H);

    const worldToScreen = (wx, wz) => {
      const mp = worldToMap(wx, wz);
      return { x: (mp.x - sx) * fitScale, y: (mp.y - sy) * fitScale };
    };

    const st = game.state;
    const h = game.entities.hero;
    const obj = game.getActiveObjective ? game.getActiveObjective() : null;

    if (h && obj && obj.target) {
      const p1 = worldToScreen(h.x, h.z), p2 = worldToScreen(obj.target.x, obj.target.z);
      ctx.save(); ctx.strokeStyle = 'rgba(255, 218, 102, 0.8)'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    }

    view.waystoneHits = [];
    for (const reg of levelCfg.regions) {
      const p = worldToScreen(reg.spawn.x, reg.spawn.z);
      const unlocked = st.discovered.includes(reg.id);
      view.waystoneHits.push({ regionId: reg.id, unlocked, x: p.x, y: p.y, r: 24 });
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.fillStyle = unlocked ? '#f6cf6c' : '#6c655c'; ctx.strokeStyle = '#1e140b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(10, 0); ctx.lineTo(0, 11); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (unlocked) { ctx.fillStyle = '#fff5cf'; ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }

    for (const n of NPCS.filter(x => (x.level || 'level1') === levelId)) {
      const p = worldToScreen(n.x, n.z);
      ctx.save();
      ctx.fillStyle = n.action === 'forge' ? '#ff9f43' : '#68d0ff'; ctx.strokeStyle = '#14110e'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(p.x, p.y, zoom >= 1.4 ? 6.5 : 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (zoom >= 1.35) {
        ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(18, 12, 8, 0.9)'; ctx.lineWidth = 3.5; ctx.strokeText(n.name, p.x, p.y - 11);
        ctx.fillStyle = '#fff3d6'; ctx.fillText(n.name, p.x, p.y - 11);
      }
      ctx.restore();
    }

    for (const rel of (levelId === 'level1' ? RELICS : [])) {
      const p = worldToScreen(rel.x, rel.z);
      const done = st.relitRelics.includes(rel.id) || st.carriedRelics.includes(rel.id);
      ctx.save(); ctx.fillStyle = done ? '#55d490' : '#ff8533'; ctx.strokeStyle = '#fff2c4'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    }

    if (obj && obj.target) {
      const p = worldToScreen(obj.target.x, obj.target.z);
      ctx.save();
      ctx.fillStyle = 'rgba(255, 210, 76, 0.28)'; ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd65c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    if (h) {
      const p = worldToScreen(h.x, h.z);
      const heroAngle = Math.atan2(Math.cos(h.rotY), Math.sin(h.rotY));
      ctx.save();
      ctx.fillStyle = 'rgba(83, 242, 224, 0.28)'; ctx.beginPath(); ctx.arc(p.x, p.y, 18, 0, Math.PI * 2); ctx.fill();
      ctx.translate(p.x, p.y); ctx.rotate(heroAngle + Math.PI / 2);
      ctx.fillStyle = '#53f2e0'; ctx.strokeStyle = '#08181a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 10); ctx.lineTo(0, 5); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();

      ctx.save(); ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 26, 28, 0.88)'; ctx.strokeStyle = '#53f2e0'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(p.x - 19, p.y + 13, 38, 18, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#aefcf2'; ctx.fillText('YOU', p.x, p.y + 26); ctx.restore();
    }
  }
}
