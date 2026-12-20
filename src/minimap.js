import { LANDMARKS, POUR_FARM_NPCS } from './data.js?v=20261219n';

export const MAP_LANDMARKS = [
  {
    id: 'farmhouse',
    label: 'Farmhouse',
    short: 'House',
    x: LANDMARKS.farmhouse.x,
    z: LANDMARKS.farmhouse.z,
    tx: -6.8,
    tz: -2.6,
    tyaw: Math.PI,
    color: '#d9b06c'
  },
  {
    id: 'well',
    label: 'Stone Well',
    short: 'Well',
    x: LANDMARKS.well.x,
    z: LANDMARKS.well.z,
    tx: 3.2,
    tz: 0.6,
    tyaw: 0.8,
    color: '#6ec5e9'
  },
  {
    id: 'barn',
    label: 'Smoking Barn',
    short: 'Barn',
    x: LANDMARKS.barn.x,
    z: LANDMARKS.barn.z,
    tx: 7.4,
    tz: -4.6,
    tyaw: 1.2,
    color: '#ff9642'
  },
  {
    id: 'pond',
    label: 'Farm Pond',
    short: 'Pond',
    x: LANDMARKS.pond.x,
    z: LANDMARKS.pond.z,
    tx: -8.6,
    tz: 20.5,
    tyaw: -1.1,
    color: '#49b6d6'
  },
  {
    id: 'pasture',
    label: 'West Pasture',
    short: 'Pasture',
    x: LANDMARKS.pasture.x,
    z: LANDMARKS.pasture.z,
    tx: -13.6,
    tz: 3.5,
    tyaw: -1.5,
    color: '#8fd168'
  }
];

function worldToBase(wx, wz, size) {
  const span = LANDMARKS.worldHalf * 2;
  return {
    x: ((wx + LANDMARKS.worldHalf) / span) * size,
    y: ((wz + LANDMARKS.worldHalf) / span) * size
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
  let bestD = 34; // generous tap radius in canvas pixels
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

function drawPill(ctx, text, x, y, bg = 'rgba(18,14,10,0.82)', fg = '#fff4d6', fontSize = 10) {
  ctx.font = 'bold ' + fontSize + 'px system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const padX = 5;
  const h = fontSize + 5;
  const rx = x - tw * 0.5 - padX;
  const ry = y - h * 0.5;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(rx, ry, tw + padX * 2, h, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(218,174,92,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
}

function drawMap(canvas, state, full, view) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const scale = size / (LANDMARKS.worldHalf * 2);
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  if (full && view) {
    clampMapPan(view, size);
    const cx = size * 0.5;
    const cy = size * 0.5;
    ctx.translate(cx + view.panX, cy + view.panY);
    ctx.scale(view.zoom, view.zoom);
    ctx.translate(-cx, -cy);
  }

  // Meadow backdrop
  const bg = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.08, size * 0.5, size * 0.5, size * 0.72);
  bg.addColorStop(0, '#4f7a38');
  bg.addColorStop(0.68, '#365827');
  bg.addColorStop(1, '#22391a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Forest rim border
  ctx.strokeStyle = 'rgba(26, 46, 20, 0.9)';
  ctx.lineWidth = size * 0.075;
  ctx.strokeRect(size * 0.037, size * 0.037, size * 0.926, size * 0.926);

  // West pasture fenced paddock
  const pas = worldToBase(LANDMARKS.pasture.x, LANDMARKS.pasture.z, size);
  ctx.fillStyle = 'rgba(132, 168, 72, 0.34)';
  ctx.fillRect(
    pas.x - (LANDMARKS.pasture.w * scale) / 2,
    pas.y - (LANDMARKS.pasture.d * scale) / 2,
    LANDMARKS.pasture.w * scale,
    LANDMARKS.pasture.d * scale
  );
  ctx.strokeStyle = '#9b7549';
  ctx.lineWidth = full ? 2 : 1.2;
  ctx.strokeRect(
    pas.x - (LANDMARKS.pasture.w * scale) / 2,
    pas.y - (LANDMARKS.pasture.d * scale) / 2,
    LANDMARKS.pasture.w * scale,
    LANDMARKS.pasture.d * scale
  );

  // Dirt paths
  ctx.strokeStyle = '#b49263';
  ctx.lineCap = 'round';
  ctx.lineWidth = full ? 12 : 5;
  const drawRoad = (pts) => {
    ctx.beginPath();
    pts.forEach(([wx, wz], i) => {
      const p = worldToBase(wx, wz, size);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  };
  drawRoad([[-7, -4], [0, 1], [5.4, -1.6], [11.5, -6.5]]);
  drawRoad([[0, 1], [-5, 11], [-8, 22.5]]);
  drawRoad([[0, 1], [-14.5, 3.5]]);
  drawRoad([[12, -7], [19.8, -10.0]]);

  // Cobblestone center courtyard
  const yard = worldToBase(0.5, 0.6, size);
  ctx.fillStyle = 'rgba(180, 174, 158, 0.48)';
  ctx.beginPath();
  ctx.arc(yard.x, yard.y, 6.2 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Farm Pond
  const pond = worldToBase(LANDMARKS.pond.x, LANDMARKS.pond.z, size);
  ctx.fillStyle = '#2d8bb5';
  ctx.beginPath();
  ctx.arc(pond.x, pond.y, LANDMARKS.pond.r * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#89d4ee';
  ctx.lineWidth = full ? 2 : 1;
  ctx.stroke();

  // Farmhouse footprint
  const fh = worldToBase(LANDMARKS.farmhouse.x, LANDMARKS.farmhouse.z, size);
  ctx.fillStyle = '#8b5d3b';
  ctx.fillRect(
    fh.x - (LANDMARKS.farmhouse.w * scale) / 2,
    fh.y - (LANDMARKS.farmhouse.d * scale) / 2,
    LANDMARKS.farmhouse.w * scale,
    LANDMARKS.farmhouse.d * scale
  );
  ctx.strokeStyle = '#f2d08b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(
    fh.x - (LANDMARKS.farmhouse.w * scale) / 2,
    fh.y - (LANDMARKS.farmhouse.d * scale) / 2,
    LANDMARKS.farmhouse.w * scale,
    LANDMARKS.farmhouse.d * scale
  );

  // Smoking Barn footprint
  const bn = worldToBase(LANDMARKS.barn.x, LANDMARKS.barn.z, size);
  ctx.fillStyle = state.quest.barnSaved ? '#7d4d32' : '#b83c24';
  ctx.fillRect(
    bn.x - (LANDMARKS.barn.w * scale) / 2,
    bn.y - (LANDMARKS.barn.d * scale) / 2,
    LANDMARKS.barn.w * scale,
    LANDMARKS.barn.d * scale
  );
  ctx.strokeStyle = state.quest.barnSaved ? '#d8b47c' : '#ffaa44';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(
    bn.x - (LANDMARKS.barn.w * scale) / 2,
    bn.y - (LANDMARKS.barn.d * scale) / 2,
    LANDMARKS.barn.w * scale,
    LANDMARKS.barn.d * scale
  );

  // Stone Well
  const wl = worldToBase(LANDMARKS.well.x, LANDMARKS.well.z, size);
  ctx.fillStyle = '#6ec5e9';
  ctx.beginPath();
  ctx.arc(wl.x, wl.y, full ? 7.5 : 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e7f8ff';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Quest items (uncollected)
  const drawQuestDot = (wx, wz, color) => {
    const p = worldToBase(wx, wz, size);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, full ? 6.5 : 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b140d';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  };
  if (!state.collected.bucket) drawQuestDot(LANDMARKS.bucket.x, LANDMARKS.bucket.z, '#5ce0ff');
  if (!state.collected.rope) drawQuestDot(LANDMARKS.rope.x, LANDMARKS.rope.z, '#5ce0ff');

  // Living NPCs (live positions from world!)
  for (const n of POUR_FARM_NPCS) {
    const live = state.npcPos && state.npcPos[n.id];
    const p = worldToBase(live ? live.x : n.x, live ? live.z : n.z, size);
    ctx.fillStyle = n.id === 'rowdy' ? '#f6b868' : '#7ef28a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, full ? 4.8 : 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#102112';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.restore();

  // Crisp screen-space pins & Hero directional arrow (stay sharp & readable at any zoom!)
  const activeView = full ? view : null;

  if (full) {
    for (const lm of MAP_LANDMARKS) {
      const pt = worldToMapScreen(lm.x, lm.z, size, activeView);
      if (pt.x < -30 || pt.x > size + 30 || pt.y < -20 || pt.y > size + 20) continue;
      // Pin dot
      ctx.fillStyle = lm.id === 'barn' && state.quest.barnSaved ? '#7dd87d' : lm.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1b140c';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const lbl = (lm.id === 'barn' && state.quest.barnSaved) ? 'Barn (Safe)' : lm.label;
      drawPill(ctx, lbl, pt.x, pt.y - 16, 'rgba(18,14,10,0.84)', '#fff4d6', 11);
    }

    // Quest pickup pills when uncollected
    if (!state.collected.bucket) {
      const bp = worldToMapScreen(LANDMARKS.bucket.x, LANDMARKS.bucket.z, size, activeView);
      drawPill(ctx, 'Bucket', bp.x, bp.y + 15, 'rgba(12,42,56,0.88)', '#9ef0ff', 10);
    }
    if (!state.collected.rope) {
      const rp = worldToMapScreen(LANDMARKS.rope.x, LANDMARKS.rope.z, size, activeView);
      drawPill(ctx, 'Rope', rp.x, rp.y + 15, 'rgba(12,42,56,0.88)', '#9ef0ff', 10);
    }
  } else {
    // Compact minimap labels
    ctx.font = 'bold 8px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 245, 220, 0.92)';
    const lHouse = worldToBase(LANDMARKS.farmhouse.x, LANDMARKS.farmhouse.z - 5.2, size);
    const lBarn  = worldToBase(LANDMARKS.barn.x, LANDMARKS.barn.z - 5.2, size);
    const lPond  = worldToBase(LANDMARKS.pond.x, LANDMARKS.pond.z + 1.5, size);
    ctx.fillText('House', lHouse.x, lHouse.y);
    ctx.fillText(state.quest.barnSaved ? 'Barn' : 'Barn!', lBarn.x, lBarn.y);
    ctx.fillText('Pond', lPond.x, lPond.y);
  }

  // Hero directional arrow pin + subtle camera look cone
  const hp = worldToMapScreen(state.hero.x, state.hero.z, size, activeView);
  ctx.save();
  ctx.translate(hp.x, hp.y);

  // Subtle camera forward wedge
  const camYaw = typeof state.camYaw === 'number' ? state.camYaw : 0;
  // Camera looks toward (-sin(camYaw), -cos(camYaw)) in XZ -> in canvas (x, y)=(X, Z)
  const lookAng = Math.atan2(-Math.cos(camYaw), -Math.sin(camYaw));
  ctx.fillStyle = 'rgba(255, 232, 150, 0.18)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, full ? 26 : 14, lookAng - 0.45, lookAng + 0.45);
  ctx.closePath();
  ctx.fill();

  // Hero arrow pointing along hero facing (sin(yaw), cos(yaw))
  const heroAng = Math.atan2(Math.cos(state.hero.yaw), Math.sin(state.hero.yaw));
  ctx.rotate(heroAng);
  const r = full ? 9.5 : 5.5;
  ctx.fillStyle = '#ffd859';
  ctx.strokeStyle = '#1b1207';
  ctx.lineWidth = full ? 2.0 : 1.4;
  ctx.beginPath();
  ctx.moveTo(r * 1.25, 0);
  ctx.lineTo(-r * 0.85, -r * 0.78);
  ctx.lineTo(-r * 0.38, 0);
  ctx.lineTo(-r * 0.85, r * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function renderMaps(miniCanvas, fullCanvas, state, showFull, mapView) {
  if (miniCanvas) drawMap(miniCanvas, state, false, null);
  if (showFull && fullCanvas) drawMap(fullCanvas, state, true, mapView);
}
