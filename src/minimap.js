import { LANDMARKS } from './data.js?v=20261221b';

// Exact 1-to-1 orthographic world bounds matching assets/world-map.jpg (1024x1024, 280x280 world units)
export const MAP_MIN_X = -120;
export const MAP_MAX_X = 160;
export const MAP_MIN_Z = -40;
export const MAP_MAX_Z = 240;
export const MAP_SPAN_X = MAP_MAX_X - MAP_MIN_X;
export const MAP_SPAN_Z = MAP_MAX_Z - MAP_MIN_Z;

export const MAP_LANDMARKS = [
  { id: 'pourFarm', discoverId: 'pourFarm', label: 'Pour Farm', short: 'Pour Farm',
    x: LANDMARKS.spawn.x, z: LANDMARKS.spawn.z, tx: 0.0, tz: 3.5, tyaw: 0.35, alwaysUnlocked: true },
  { id: 'cove', discoverId: 'cove', label: 'Pour Farm Cove', short: 'Ocean Cove',
    x: LANDMARKS.cove.x, z: LANDMARKS.cove.z, tx: -51.5, tz: 24.0, tyaw: -Math.PI / 2, alwaysUnlocked: false },
  { id: 'hogbackWoods', discoverId: 'hogbackWoods', label: 'Hogback Woods', short: 'Hogback',
    x: LANDMARKS.hogbackWoods.x, z: LANDMARKS.hogbackWoods.z, tx: 22.8, tz: 53.5, tyaw: 0.25, alwaysUnlocked: false },
  { id: 'trainingYard', discoverId: 'trainingYard', label: "Aaron's Training Yard", short: "Aaron's Yard",
    x: LANDMARKS.trainingYard.x, z: LANDMARKS.trainingYard.z, tx: 4.0, tz: 118.0, tyaw: 0.2, alwaysUnlocked: false },
  { id: 'brackenHollow', discoverId: 'brackenHollow', label: 'Bracken Hollow', short: 'Bracken Hollow',
    x: LANDMARKS.brackenHollow.x, z: LANDMARKS.brackenHollow.z, tx: -18.0, tz: 162.0, tyaw: 0.0, alwaysUnlocked: false },
  { id: 'shanleeSanctuary', discoverId: 'shanleeSanctuary', label: "Shanlee's Post", short: "Shanlee's Post",
    x: LANDMARKS.shanleeSanctuary.x, z: LANDMARKS.shanleeSanctuary.z, tx: -34.0, tz: 196.0, tyaw: -0.4, alwaysUnlocked: false },
  { id: 'homeHollows', discoverId: 'homeHollows', label: 'Millbrook', short: 'Millbrook',
    x: LANDMARKS.homeHollows.x, z: LANDMARKS.homeHollows.z, tx: 36.0, tz: 204.0, tyaw: Math.PI, alwaysUnlocked: false },
  { id: 'ridgebackRavine', discoverId: 'ridgebackRavine', label: 'Ridgeback Ravine', short: 'Ravine',
    x: LANDMARKS.ridgebackRavine.x, z: LANDMARKS.ridgebackRavine.z, tx: 60.0, tz: 209.0, tyaw: Math.PI / 2, alwaysUnlocked: false }
];

let _mapImg = null;
let _mapReady = false;
function getMapImage() {
  if (!_mapImg) {
    _mapImg = new Image();
    _mapImg.onload = () => { _mapReady = true; };
    _mapImg.src = './assets/world-map.jpg?v=20261221b';
  }
  return _mapReady ? _mapImg : null;
}

export function worldToNorm(wx, wz) {
  return {
    mx: (wx - MAP_MIN_X) / MAP_SPAN_X,
    my: (wz - MAP_MIN_Z) / MAP_SPAN_Z
  };
}

export function clampMapPan(view, fw, fh = fw) {
  view.zoom = Math.max(1.0, Math.min(2.4, view.zoom || 1.0));
  const maxPanX = (fw * (view.zoom - 1)) / 2;
  const maxPanY = (fh * (view.zoom - 1)) / 2;
  view.panX = Math.max(-maxPanX, Math.min(maxPanX, view.panX || 0));
  view.panY = Math.max(-maxPanY, Math.min(maxPanY, view.panY || 0));
}

function normToMapScreen(mx, my, fw, fh, view) {
  const z = view.zoom || 1.0;
  return {
    sx: fw / 2 + view.panX + (mx - 0.5) * fw * z,
    sy: fh / 2 + view.panY + (my - 0.5) * fh * z
  };
}

export function hitTestMapLandmark(canvasEl, clientX, clientY, view, state = null) {
  if (!canvasEl) return null;
  const rect = canvasEl.getBoundingClientRect();
  const fw = canvasEl.width || 640;
  const fh = canvasEl.height || 640;
  const px = ((clientX - rect.left) / Math.max(1, rect.width)) * fw;
  const py = ((clientY - rect.top) / Math.max(1, rect.height)) * fh;
  const discovered = (state && state.discovered) || {};
  for (const lm of MAP_LANDMARKS) {
    const n = worldToNorm(lm.x, lm.z);
    const { sx, sy } = normToMapScreen(n.mx, n.my, fw, fh, view || { zoom: 1.0, panX: 0, panY: 0 });
    if (Math.hypot(px - sx, py - sy) <= 26) {
      return { ...lm, unlocked: !!(lm.alwaysUnlocked || discovered[lm.discoverId]) };
    }
  }
  return null;
}

function drawPlayerArrow(ctx, x, y, yaw, size) {
  ctx.save();
  ctx.translate(x, y);
  // Hero faces (sin(yaw), cos(yaw)) in (x, z); on map +x is right, +z is down
  ctx.rotate(Math.atan2(Math.cos(yaw), Math.sin(yaw)) + Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.25);
  ctx.lineTo(size * 0.85, size * 0.95);
  ctx.lineTo(0, size * 0.45);
  ctx.lineTo(-size * 0.85, size * 0.95);
  ctx.closePath();
  ctx.fillStyle = '#ffe56b';
  ctx.strokeStyle = '#1f1206';
  ctx.lineWidth = Math.max(1.8, size * 0.24);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function renderMaps(miniCanvas, fullCanvas, state, drawFull = false, mapView = null) {
  const img = getMapImage();
  const hx = state.hero ? state.hero.x : 0;
  const hz = state.hero ? state.hero.z : 0;
  const hyaw = state.hero ? state.hero.yaw : 0;

  // ---- 1. CORNER MINIMAP (exact 1:1 ground-accurate zoomed window centered on hero) ----
  if (miniCanvas) {
    const mw = miniCanvas.width, mh = miniCanvas.height;
    const ctx = miniCanvas.getContext('2d');
    ctx.clearRect(0, 0, mw, mh);
    ctx.fillStyle = '#cbb88e';
    ctx.fillRect(0, 0, mw, mh);
    if (img) {
      const iw = img.naturalWidth || 1024;
      const ih = img.naturalHeight || 1024;
      const n = worldToNorm(hx, hz);
      // Show a crisp 68-world-unit window around the player
      const winFrac = 68 / MAP_SPAN_X;
      const sw = iw * winFrac;
      const sh = ih * winFrac;
      const sx = Math.max(0, Math.min(iw - sw, n.mx * iw - sw / 2));
      const sy = Math.max(0, Math.min(ih - sh, n.my * ih - sh / 2));
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, mw, mh);
      // Hero arrow at exact projected position inside the crop
      const ax = ((n.mx * iw - sx) / sw) * mw;
      const ay = ((n.my * ih - sy) / sh) * mh;
      drawPlayerArrow(ctx, ax, ay, hyaw, 7.5);
    } else {
      drawPlayerArrow(ctx, mw / 2, mh / 2, hyaw, 7.5);
    }
    // Subtle parchment inner frame
    ctx.strokeStyle = 'rgba(54, 34, 16, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, mw - 3, mh - 3);
  }

  // ---- 2. FULL WORLD MAP MODAL ----
  if (drawFull && fullCanvas) {
    const fw = fullCanvas.width, fh = fullCanvas.height;
    const view = mapView || { zoom: 1.0, panX: 0, panY: 0 };
    clampMapPan(view, fw, fh);
    const ctx = fullCanvas.getContext('2d');
    ctx.clearRect(0, 0, fw, fh);
    ctx.fillStyle = '#c9b487';
    ctx.fillRect(0, 0, fw, fh);

    if (img) {
      const dw = fw * view.zoom;
      const dh = fh * view.zoom;
      const dx = fw / 2 + view.panX - dw / 2;
      const dy = fh / 2 + view.panY - dh / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    // Landmark pins & labels at EXACT world (x, z)
    const discovered = (state && state.discovered) || {};
    ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lm of MAP_LANDMARKS) {
      const unlocked = !!(lm.alwaysUnlocked || discovered[lm.discoverId]);
      const n = worldToNorm(lm.x, lm.z);
      const { sx, sy } = normToMapScreen(n.mx, n.my, fw, fh, view);
      if (sx < -40 || sx > fw + 40 || sy < -30 || sy > fh + 30) continue;
      // Pin dot
      ctx.beginPath();
      ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = unlocked ? '#f6d155' : '#7b7467';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#241406';
      ctx.stroke();
      // Pill label below pin
      const txt = (unlocked ? '' : '🔒 ') + lm.short;
      const tw = ctx.measureText(txt).width + 12;
      const ly = sy + 15;
      ctx.fillStyle = 'rgba(26, 17, 9, 0.84)';
      ctx.beginPath();
      ctx.roundRect(sx - tw / 2, ly - 9, tw, 18, 5);
      ctx.fill();
      ctx.fillStyle = unlocked ? '#fff4d2' : '#cfc5b4';
      ctx.fillText(txt, sx, ly + 0.5);
    }

    // Live hero arrow at EXACT world (x, z)
    const hn = worldToNorm(hx, hz);
    const { sx: px, sy: py } = normToMapScreen(hn.mx, hn.my, fw, fh, view);
    drawPlayerArrow(ctx, px, py, hyaw, 10.5);
  }
}
