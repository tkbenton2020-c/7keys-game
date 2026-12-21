import { LANDMARKS, POUR_FARM_NPCS } from './data.js?v=20261220m';

// Map projection covering the full continuous overland region (Ocean Cove -> Pour Farm -> Hogback Woods -> Aaron's Training Yard -> South Road)
const MAP_MIN_X = -86;
const MAP_MAX_X = 132;
const MAP_MIN_Z = -38;
const MAP_MAX_Z = 250;
const MAP_SPAN_X = MAP_MAX_X - MAP_MIN_X; // 150m
const MAP_SPAN_Z = MAP_MAX_Z - MAP_MIN_Z; // 190m

export const MAP_LANDMARKS = [
  {
    id: 'pourFarm',
    discoverId: 'pourFarm',
    label: 'Pour Farm',
    short: 'Pour Farm',
    x: 0.0,
    z: 0.0,
    tx: 0.0,
    tz: 2.0,
    tyaw: 0.0,
    color: '#ffd978'
  },
  {
    id: 'cove',
    discoverId: 'cove',
    label: 'Pour Farm Cove',
    short: 'Ocean Cove',
    x: LANDMARKS.cove.x,
    z: LANDMARKS.cove.z,
    tx: -54.0,
    tz: 24.0,
    tyaw: -1.5,
    color: '#48c6e0'
  },
  {
    id: 'hogbackWoods',
    discoverId: 'hogbackWoods',
    label: 'Hogback Woods',
    short: 'Hogback Woods',
    x: LANDMARKS.hogbackWoods.x,
    z: LANDMARKS.hogbackWoods.z,
    tx: 24.0,
    tz: 64.0,
    tyaw: 0.2,
    color: '#8fd96c'
  },
  {
    id: 'trainingYard',
    discoverId: 'trainingYard',
    label: "Aaron's Training Yard",
    short: "Aaron's Yard",
    x: LANDMARKS.trainingYard.x,
    z: LANDMARKS.trainingYard.z,
    tx: 4.0,
    tz: 122.0,
    tyaw: Math.PI,
    color: '#ff9f45'
  },
  {
    id: 'brackenHollow',
    discoverId: 'brackenHollow',
    label: 'Bracken Hollow',
    short: 'Bracken Hollow',
    x: LANDMARKS.brackenHollow.x,
    z: LANDMARKS.brackenHollow.z,
    tx: -16.0,
    tz: 158.0,
    tyaw: 0.4,
    color: '#d98a5f'
  },
  {
    id: 'shanleeSanctuary',
    discoverId: 'shanleeSanctuary',
    label: "Shanlee's Companion Post",
    short: "Shanlee's",
    x: LANDMARKS.shanleeSanctuary.x,
    z: LANDMARKS.shanleeSanctuary.z,
    tx: -36.0,
    tz: 192.0,
    tyaw: 0.0,
    color: '#c89cf5'
  },
  {
    id: 'homeHollows',
    discoverId: 'homeHollows',
    label: 'Home Hollows Village',
    short: 'Home Hollows',
    x: LANDMARKS.homeHollows.x,
    z: LANDMARKS.homeHollows.z,
    tx: 36.0,
    tz: 202.0,
    tyaw: Math.PI,
    color: '#f2c86b'
  },
  {
    id: 'ridgebackRavine',
    discoverId: 'ridgebackRavine',
    label: 'Ridgeback Ravine',
    short: 'Ravine',
    x: LANDMARKS.ridgebackRavine.x,
    z: LANDMARKS.ridgebackRavine.z,
    tx: 61.0,
    tz: 212.0,
    tyaw: Math.PI * 0.5,
    color: '#d48d6a'
  },
  {
    id: 'eagleRidgePeak',
    discoverId: 'eagleRidge',
    label: 'Eagle Ridge Peak (Snared Hawk)',
    short: 'Eagle Ridge',
    x: 106.0,
    z: 204.0,
    tx: 100.0,
    tz: 205.0,
    tyaw: Math.PI * 0.5,
    color: '#9ec5e8'
  }
];

function worldToBase(wx, wz, size) {
  return {
    x: ((wx - MAP_MIN_X) / MAP_SPAN_X) * size,
    y: ((wz - MAP_MIN_Z) / MAP_SPAN_Z) * size
  };
}

export function clampMapPan(view, size) {
  const z = Math.max(1, Math.min(3.5, view.zoom || 1));
  const maxPan = ((z - 1) * size) * 0.5;
  view.zoom = z;
  view.panX = Math.max(-maxPan, Math.min(maxPan, view.panX || 0));
  view.panY = Math.max(-maxPan, Math.min(maxPan, view.panY || 0));
  return view;
}

export function worldToMapScreen(wx, wz, size, view) {
  const base = worldToBase(wx, wz, size);
  if (!view || view.zoom <= 1.001) return base;
  const cx = size * 0.5;
  const cy = size * 0.5;
  return {
    x: cx + (base.x - cx) * view.zoom + view.panX,
    y: cy + (base.y - cy) * view.zoom + view.panY
  };
}

export function hitTestMapLandmark(canvas, clientX, clientY, view) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const px = ((clientX - rect.left) / rect.width) * canvas.width;
  const py = ((clientY - rect.top) / rect.height) * canvas.height;
  let best = null;
  let bestD = 42;
  for (const lm of MAP_LANDMARKS) {
    const pt = worldToMapScreen(lm.x, lm.z, canvas.width, view);
    const d = Math.hypot(px - pt.x, py - pt.y);
    if (d < bestD) {
      bestD = d;
      best = lm;
    }
  }
  return best;
}

function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

let _baseMapCanvas = null;

function buildBaseMapCanvas() {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const toPt = (wx, wz) => worldToBase(wx, wz, S);
  const sx = (m) => (m / MAP_SPAN_X) * S;

  // 1. Aged illustrated parchment (warm vellum, mottled stains, burnt edges)
  const bg = ctx.createRadialGradient(S * 0.5, S * 0.45, S * 0.05, S * 0.5, S * 0.5, S * 0.8);
  bg.addColorStop(0, '#f1e0b4');
  bg.addColorStop(0.55, '#e3cd9a');
  bg.addColorStop(0.85, '#cdb07a');
  bg.addColorStop(1, '#a8854f');
  ctx.fillStyle = bg;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  // Parchment grain, stains and fibre
  ctx.save();
  for (let i = 0; i < 1400; i++) {
    const x = hash2(i, 1.7) * S, y = hash2(i, 2.9) * S, r = 1 + hash2(i, 4.1) * 3.5;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(120, 84, 40, 0.07)' : 'rgba(255, 244, 214, 0.10)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 26; i++) {
    const x = hash2(i, 5.3) * S, y = hash2(i, 6.7) * S, r = 30 + hash2(i, 8.1) * 90;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(140, 96, 44, 0.10)'); g.addColorStop(1, 'rgba(140, 96, 44, 0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Four illustrated scene regions: soft ink-wash tints + dashed ink borders (matches sceneOf)
  const X = (wx) => toPt(wx, 0).x, Y = (wz) => toPt(0, wz).y;
  const regions = [
    { name: 'POUR FARM & COVE', tint: 'rgba(214, 176, 96, 0.16)', r: [-86, -38, 132, 52], lx: 70, lz: -26 },
    { name: 'TRAINING YARD & BRACKEN HOLLOW', tint: 'rgba(120, 140, 70, 0.14)', r: [-86, 52, 132, 180], lx: 78, lz: 70 },
    { name: 'TRAINING YARD & BRACKEN HOLLOW', tint: 'rgba(120, 140, 70, 0.14)', r: [-86, 180, 10, 250], lx: 0, lz: 0 },
    { name: 'HOME HOLLOWS VILLAGE', tint: 'rgba(190, 120, 70, 0.15)', r: [10, 180, 56, 250], lx: 0, lz: 0 },
    { name: 'RIDGEBACK RAVINE & EAGLE RIDGE', tint: 'rgba(140, 110, 90, 0.18)', r: [56, 180, 132, 186], lx: 0, lz: 0 },
    { name: 'RIDGEBACK RAVINE & EAGLE RIDGE', tint: 'rgba(140, 110, 90, 0.18)', r: [56, 186, 132, 250], lx: 94, lz: 240 },
    { name: 'HOME HOLLOWS VILLAGE', tint: 'rgba(190, 120, 70, 0.15)', r: [10, 180, 56, 250], lx: 30, lz: 240 },
  ];
  for (const rg of regions) {
    const [x0, z0, x1, z1] = rg.r;
    ctx.fillStyle = rg.tint;
    ctx.fillRect(X(x0), Y(z0), X(x1) - X(x0), Y(z1) - Y(z0));
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(84, 52, 24, 0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 9]);
  const inkLine = (a, b, c, d) => { ctx.beginPath(); ctx.moveTo(X(a), Y(b)); ctx.lineTo(X(c), Y(d)); ctx.stroke(); };
  inkLine(-86, 52, 132, 52);
  inkLine(-86, 180, 56, 180);
  inkLine(10, 180, 10, 250);
  inkLine(56, 186, 132, 186);
  inkLine(56, 186, 56, 250);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(92, 56, 24, 0.62)';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  for (const rg of regions) {
    if (!rg.lx && !rg.lz) continue;
    ctx.fillText(rg.name, X(rg.lx), Y(rg.lz));
  }
  ctx.restore();

  // Rolling topographic elevation contour rings around Hogback Hills
  ctx.save();
  ctx.strokeStyle = 'rgba(110, 72, 34, 0.22)';
  ctx.lineWidth = 2;
  for (const [cx, cz, rx, ry] of [
    [36, 56, 26, 20], [-8, 72, 24, 24], [38, 92, 22, 18], [4, 120, 18, 14]
  ]) {
    const p = toPt(cx, cz);
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, sx(rx * k * 0.45), sx(ry * k * 0.45), 0.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 2. Western Ocean & Golden Sandy Beach at Pour Farm Cove!
  const shoreX = toPt(-66, 0).x;
  const beachX = toPt(-54, 0).x;
  // Sandy beach
  const sandGrad = ctx.createLinearGradient(shoreX, 0, beachX + 30, 0);
  sandGrad.addColorStop(0, '#e3c78a');
  sandGrad.addColorStop(0.65, '#cfa866');
  sandGrad.addColorStop(1, 'rgba(207, 168, 102, 0)');
  ctx.fillStyle = sandGrad;
  ctx.fillRect(shoreX - 10, 0, beachX - shoreX + 45, S);

  // Deep ocean water
  const seaGrad = ctx.createLinearGradient(0, 0, shoreX + 18, 0);
  seaGrad.addColorStop(0, '#0f506e');
  seaGrad.addColorStop(0.65, '#1c7c9a');
  seaGrad.addColorStop(0.92, '#3db0c4');
  seaGrad.addColorStop(1, '#bcecf2');
  ctx.fillStyle = seaGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(shoreX + 8, 0);
  for (let y = 0; y <= S; y += 32) {
    const wave = Math.sin(y * 0.025) * 14;
    ctx.lineTo(shoreX + wave, y);
  }
  ctx.lineTo(0, S);
  ctx.closePath();
  ctx.fill();

  // Wooden dock icon on map
  const dockP = toPt(-66, 24);
  ctx.fillStyle = '#7c4f2b';
  ctx.fillRect(dockP.x - 24, dockP.y - 6, 38, 12);

  // 3. Winding Dirt Roads (Pour Farm -> Cove, Pour Farm -> Hogback Woods -> Aaron's Training Yard!)
  const drawRoad = (pts, width, color = '#b89460', dashed = false) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dashed) ctx.setLineDash([12, 12]);
    ctx.beginPath();
    const p0 = toPt(pts[0][0], pts[0][1]);
    ctx.moveTo(p0.x, p0.y);
    for (let i = 1; i < pts.length; i++) {
      const pi = toPt(pts[i][0], pts[i][1]);
      ctx.lineTo(pi.x, pi.y);
    }
    ctx.stroke();
    ctx.restore();
  };

  // Main Hogback Road (border + warm dirt fill)
  const hogbackPts = [
    [0, 2], [6, 16], [8.5, 29], [16.5, 44], [26, 60], [29, 74], [19.5, 92], [8, 108], [4, 120]
  ];
  drawRoad(hogbackPts, 28, 'rgba(65, 45, 24, 0.55)');
  drawRoad(hogbackPts, 18, '#c29d66');

  // Coastal Cove Path
  const covePts = [[-6, 14], [-16, 22], [-34, 23], [-56, 24]];
  drawRoad(covePts, 20, 'rgba(65, 45, 24, 0.45)');
  drawRoad(covePts, 13, '#cca86e');

  // Future chapter roads south of Aaron's Training Yard (dashed parchment trail!)
  drawRoad([[4, 124], [-14, 131], [-38, 136]], 8, 'rgba(235, 212, 155, 0.48)', true);
  drawRoad([[4, 124], [20, 134], [38, 142]], 8, 'rgba(235, 212, 155, 0.48)', true);

  // 4. Pour Farm landmarks (Farmhouse, Barn, Pond)
  const pondP = toPt(LANDMARKS.pond.x, LANDMARKS.pond.z);
  ctx.fillStyle = '#2d8aa8';
  ctx.beginPath();
  ctx.arc(pondP.x, pondP.y, sx(LANDMARKS.pond.r), 0, Math.PI * 2);
  ctx.fill();

  const houseP = toPt(LANDMARKS.farmhouse.x, LANDMARKS.farmhouse.z);
  ctx.fillStyle = '#8b5732';
  ctx.fillRect(houseP.x - 20, houseP.y - 14, 40, 28);

  const barnP = toPt(LANDMARKS.barn.x, LANDMARKS.barn.z);
  ctx.fillStyle = '#9e3326';
  ctx.fillRect(barnP.x - 22, barnP.y - 15, 44, 30);

  // Aaron's Training Yard arena square
  const yardP = toPt(4, 120);
  ctx.fillStyle = 'rgba(186, 148, 92, 0.85)';
  ctx.strokeStyle = '#5c3c22';
  ctx.lineWidth = 4;
  ctx.fillRect(yardP.x - 42, yardP.y - 34, 84, 68);
  ctx.strokeRect(yardP.x - 42, yardP.y - 34, 84, 68);

  // 5. Illustrated forest canopies across Hogback Woods & valley ridges
  for (let i = 0; i < 160; i++) {
    const wx = MAP_MIN_X + 26 + hash2(i, 7.1) * (MAP_SPAN_X - 30);
    const wz = MAP_MIN_Z + 8 + hash2(i, 9.3) * (MAP_SPAN_Z - 16);
    // Keep clear of roads, Pour Farm yard, Cove water, and Aaron's Yard
    if (wx < -48) continue;
    if (Math.hypot(wx, wz) < 26) continue;
    if (Math.hypot(wx - 4, wz - 120) < 18) continue;
    const roadApproxX = wz > 30 && wz < 110 ? 8.5 + Math.sin(((wz - 30) / 80) * Math.PI) * 20 : -999;
    if (Math.abs(wx - roadApproxX) < 10) continue;
    const pt = toPt(wx, wz);
    const r = 9 + hash2(i, 3.3) * 11;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(62, 84, 40, 0.80)' : 'rgba(84, 106, 52, 0.76)';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Illustrated compass rose (top-right of the parchment)
  ctx.save();
  const crx = S * 0.93, cry = S * 0.08, cr = 34;
  ctx.translate(crx, cry);
  ctx.strokeStyle = 'rgba(80, 48, 20, 0.8)'; ctx.fillStyle = 'rgba(110, 66, 28, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, cr, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < 4; k++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, -cr + 3); ctx.lineTo(7, 0); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(70, 40, 16, 0.9)'; ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('N', 0, -cr - 6);
  ctx.restore();

  // Burnt-edge parchment vignette + ink border
  const vg = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.35, S * 0.5, S * 0.5, S * 0.72);
  vg.addColorStop(0, 'rgba(90, 54, 20, 0)');
  vg.addColorStop(1, 'rgba(80, 46, 16, 0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(92, 56, 24, 0.75)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, S - 20, S - 20);
  ctx.strokeStyle = 'rgba(92, 56, 24, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, S - 48, S - 48);

  return c;
}

export function renderMaps(miniCanvas, fullCanvas, state, fullOpen, view) {
  if (!_baseMapCanvas) _baseMapCanvas = buildBaseMapCanvas();
  const discovered = state.discovered || { pourFarm: true };

  // ---- 1. TOP-RIGHT HUD MINIMAP (follows Hero closely as you travel!) ----
  if (miniCanvas) {
    const mctx = miniCanvas.getContext('2d');
    const mw = miniCanvas.width, mh = miniCanvas.height;
    mctx.clearRect(0, 0, mw, mh);

    // Zoomed view centered on Hero's current overland position
    const heroBase = worldToBase(state.hero.x, state.hero.z, _baseMapCanvas.width);
    const srcSpan = 340;
    const sx0 = Math.max(0, Math.min(_baseMapCanvas.width - srcSpan, heroBase.x - srcSpan * 0.5));
    const sy0 = Math.max(0, Math.min(_baseMapCanvas.height - srcSpan, heroBase.y - srcSpan * 0.5));
    mctx.drawImage(_baseMapCanvas, sx0, sy0, srcSpan, srcSpan, 0, 0, mw, mh);

    const toMini = (wx, wz) => {
      const b = worldToBase(wx, wz, _baseMapCanvas.width);
      return { x: ((b.x - sx0) / srcSpan) * mw, y: ((b.y - sy0) / srcSpan) * mh };
    };

    // Draw nearby landmark dots
    for (const lm of MAP_LANDMARKS) {
      const pt = toMini(lm.x, lm.z);
      if (pt.x < -10 || pt.x > mw + 10 || pt.y < -10 || pt.y > mh + 10) continue;
      const isDisc = !!discovered[lm.discoverId];
      mctx.fillStyle = isDisc ? lm.color : '#8b909a';
      mctx.beginPath();
      mctx.arc(pt.x, pt.y, isDisc ? 4.5 : 3.5, 0, Math.PI * 2);
      mctx.fill();
      mctx.strokeStyle = '#1a140d';
      mctx.lineWidth = 1.5;
      mctx.stroke();
    }

    // Hero directional arrow
    const hp = toMini(state.hero.x, state.hero.z);
    mctx.save();
    mctx.translate(hp.x, hp.y);
    mctx.rotate(-state.hero.yaw + Math.PI);
    mctx.fillStyle = '#ffe588';
    mctx.strokeStyle = '#1e140a';
    mctx.lineWidth = 2;
    mctx.beginPath();
    mctx.moveTo(0, -7);
    mctx.lineTo(5, 6);
    mctx.lineTo(0, 3);
    mctx.lineTo(-5, 6);
    mctx.closePath();
    mctx.fill();
    mctx.stroke();
    mctx.restore();
  }

  // ---- 2. FULL WORLD MAP MODAL (Discovery-Locked Fast Travel!) ----
  if (fullOpen && fullCanvas) {
    const fctx = fullCanvas.getContext('2d');
    const fw = fullCanvas.width, fh = fullCanvas.height;
    fctx.clearRect(0, 0, fw, fh);

    const v = clampMapPan(view || { zoom: 1, panX: 0, panY: 0 }, fw);
    fctx.save();
    fctx.translate(fw * 0.5 + v.panX, fh * 0.5 + v.panY);
    fctx.scale(v.zoom, v.zoom);
    fctx.drawImage(_baseMapCanvas, -fw * 0.5, -fh * 0.5, fw, fh);
    fctx.restore();

    // Draw every landmark pin (Discovered = golden glowing Fast Travel pin; Undiscovered = locked pin!)
    for (const lm of MAP_LANDMARKS) {
      const pt = worldToMapScreen(lm.x, lm.z, fw, v);
      const isDisc = !!discovered[lm.discoverId] && !lm.future;

      if (isDisc) {
        // Golden fast-travel halo
        fctx.fillStyle = 'rgba(255, 224, 125, 0.28)';
        fctx.beginPath();
        fctx.arc(pt.x, pt.y, 17, 0, Math.PI * 2);
        fctx.fill();
      }

      fctx.fillStyle = isDisc ? lm.color : '#5a606c';
      fctx.strokeStyle = isDisc ? '#fff4d2' : '#2a2d34';
      fctx.lineWidth = isDisc ? 3 : 2;
      fctx.beginPath();
      fctx.arc(pt.x, pt.y, isDisc ? 10 : 8.5, 0, Math.PI * 2);
      fctx.fill();
      fctx.stroke();

      // Label pill
      const tag = isDisc ? lm.short : ('🔒 ' + lm.short);
      fctx.font = isDisc ? 'bold 15px system-ui, sans-serif' : '600 13px system-ui, sans-serif';
      const tw = fctx.measureText(tag).width + 14;
      const bx = Math.max(8, Math.min(fw - tw - 8, pt.x - tw * 0.5));
      const by = pt.y + 14;
      fctx.fillStyle = isDisc ? 'rgba(24, 18, 12, 0.88)' : 'rgba(24, 26, 32, 0.80)';
      fctx.strokeStyle = isDisc ? '#e5be6a' : '#6c7280';
      fctx.lineWidth = 1.5;
      fctx.beginPath();
      fctx.roundRect(bx, by, tw, 24, 8);
      fctx.fill();
      fctx.stroke();

      fctx.fillStyle = isDisc ? '#fff3d1' : '#b8bec9';
      fctx.textAlign = 'center';
      fctx.textBaseline = 'middle';
      fctx.fillText(tag, bx + tw * 0.5, by + 12.5);
    }

    // Hero live position marker on Full Map
    const hp = worldToMapScreen(state.hero.x, state.hero.z, fw, v);
    fctx.save();
    fctx.translate(hp.x, hp.y);
    fctx.rotate(-state.hero.yaw + Math.PI);
    fctx.fillStyle = '#ffe588';
    fctx.strokeStyle = '#1b1208';
    fctx.lineWidth = 2.5;
    fctx.beginPath();
    fctx.moveTo(0, -11);
    fctx.lineTo(8, 9);
    fctx.lineTo(0, 4);
    fctx.lineTo(-8, 9);
    fctx.closePath();
    fctx.fill();
    fctx.stroke();
    fctx.restore();
  }
}
