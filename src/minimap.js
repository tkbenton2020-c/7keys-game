import { LANDMARKS } from './data.js?v=20261220n';

// Hand-painted illustrated parchment World Map (16:9, assets/world-map.jpg)
// Each landmark has its exact normalized (mx, my) coordinate on the illustration + fast-travel spawn (tx, tz).
export const MAP_LANDMARKS = [
  {
    id: 'pourFarm',
    discoverId: 'pourFarm',
    label: 'Pour Farm',
    short: 'Pour Farm',
    x: 0.0, z: 0.0,
    mx: 0.265, my: 0.215,
    tx: 0.0, tz: 2.0, tyaw: 0.0,
    color: '#ffd978'
  },
  {
    id: 'cove',
    discoverId: 'cove',
    label: 'Pour Farm Cove',
    short: 'Ocean Cove',
    x: LANDMARKS.cove.x, z: LANDMARKS.cove.z,
    mx: 0.130, my: 0.675,
    tx: -54.0, tz: 24.0, tyaw: -1.5,
    color: '#48c6e0'
  },
  {
    id: 'hogbackWoods',
    discoverId: 'hogbackWoods',
    label: 'Hogback Woods',
    short: 'Hogback Woods',
    x: LANDMARKS.hogbackWoods.x, z: LANDMARKS.hogbackWoods.z,
    mx: 0.445, my: 0.265,
    tx: 24.0, tz: 64.0, tyaw: 0.2,
    color: '#8fd96c'
  },
  {
    id: 'trainingYard',
    discoverId: 'trainingYard',
    label: "Aaron's Training Yard",
    short: "Aaron's Yard",
    x: LANDMARKS.trainingYard.x, z: LANDMARKS.trainingYard.z,
    mx: 0.470, my: 0.430,
    tx: 4.0, tz: 122.0, tyaw: Math.PI,
    color: '#ff9f45'
  },
  {
    id: 'brackenHollow',
    discoverId: 'brackenHollow',
    label: 'Bracken Hollow',
    short: 'Bracken Hollow',
    x: LANDMARKS.brackenHollow.x, z: LANDMARKS.brackenHollow.z,
    mx: 0.355, my: 0.565,
    tx: -16.0, tz: 158.0, tyaw: 0.4,
    color: '#d98a5f'
  },
  {
    id: 'shanleeSanctuary',
    discoverId: 'shanleeSanctuary',
    label: "Shanlee's Companion Post",
    short: "Shanlee's Post",
    x: LANDMARKS.shanleeSanctuary.x, z: LANDMARKS.shanleeSanctuary.z,
    mx: 0.320, my: 0.790,
    tx: -36.0, tz: 192.0, tyaw: 0.0,
    color: '#c89cf5'
  },
  {
    id: 'homeHollows',
    discoverId: 'homeHollows',
    label: 'Millbrook',
    short: 'Millbrook',
    x: LANDMARKS.homeHollows.x, z: LANDMARKS.homeHollows.z,
    mx: 0.625, my: 0.665,
    tx: 36.0, tz: 202.0, tyaw: Math.PI,
    color: '#f2c86b'
  },
  {
    id: 'ridgebackRavine',
    discoverId: 'ridgebackRavine',
    label: 'Ridgeback Ravine',
    short: 'Ravine',
    x: LANDMARKS.ridgebackRavine.x, z: LANDMARKS.ridgebackRavine.z,
    mx: 0.745, my: 0.515,
    tx: 61.0, tz: 210.0, tyaw: Math.PI * 0.5,
    color: '#d48d6a'
  },
  {
    id: 'eagleRidgePeak',
    discoverId: 'eagleRidge',
    label: 'Eagle Ridge Peak',
    short: 'Eagle Ridge',
    x: 106.0, z: 204.0,
    mx: 0.840, my: 0.275,
    tx: 100.0, tz: 205.0, tyaw: Math.PI * 0.5,
    color: '#9ec5e8'
  }
];

let _mapImg = null;
let _mapImgReady = false;
function getMapImage() {
  if (!_mapImg) {
    _mapImg = new Image();
    _mapImg.onload = () => { _mapImgReady = true; };
    _mapImg.src = './assets/world-map.jpg?v=20261220n';
  }
  return _mapImgReady ? _mapImg : null;
}

// Smoothly map any world (wx, wz) to normalized illustrated map (mx, my) via inverse-distance weighting
function worldToNorm(wx, wz) {
  let wSum = 0, mxSum = 0, mySum = 0;
  for (const lm of MAP_LANDMARKS) {
    const d2 = (wx - lm.x) * (wx - lm.x) + (wz - lm.z) * (wz - lm.z);
    if (d2 < 1.0) return { mx: lm.mx, my: lm.my };
    const w = 1 / (d2 + 120);
    wSum += w;
    mxSum += lm.mx * w;
    mySum += lm.my * w;
  }
  return {
    mx: Math.max(0.05, Math.min(0.95, mxSum / wSum)),
    my: Math.max(0.05, Math.min(0.95, mySum / wSum))
  };
}

export function clampMapPan(view, fw, fh = fw) {
  const z = Math.max(1.0, Math.min(2.0, view.zoom || 1.0));
  const maxPanX = ((z - 1) * fw) * 0.5;
  const maxPanY = ((z - 1) * fh) * 0.5;
  view.zoom = z;
  view.panX = Math.max(-maxPanX, Math.min(maxPanX, view.panX || 0));
  view.panY = Math.max(-maxPanY, Math.min(maxPanY, view.panY || 0));
  return view;
}

export function normToMapScreen(mx, my, fw, fh, view) {
  const bx = mx * fw;
  const by = my * fh;
  if (!view || view.zoom <= 1.001) return { x: bx, y: by };
  const cx = fw * 0.5;
  const cy = fh * 0.5;
  return {
    x: cx + (bx - cx) * view.zoom + (view.panX || 0),
    y: cy + (by - cy) * view.zoom + (view.panY || 0)
  };
}

export function hitTestMapLandmark(canvas, clientX, clientY, view) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const px = ((clientX - rect.left) / rect.width) * canvas.width;
  const py = ((clientY - rect.top) / rect.height) * canvas.height;
  let best = null;
  let bestD = 54;
  for (const lm of MAP_LANDMARKS) {
    const pt = normToMapScreen(lm.mx, lm.my, canvas.width, canvas.height, view);
    const d = Math.hypot(px - pt.x, py - pt.y);
    if (d < bestD) {
      bestD = d;
      best = lm;
    }
  }
  return best;
}

export function renderMaps(miniCanvas, fullCanvas, state, fullOpen, view) {
  const img = getMapImage();
  const discovered = state.discovered || { pourFarm: true };
  const heroN = worldToNorm(state.hero.x, state.hero.z);

  // ---- 1. TOP-RIGHT HUD MINIMAP (cropped illustrated parchment centered on Hero) ----
  if (miniCanvas) {
    const mctx = miniCanvas.getContext('2d');
    const mw = miniCanvas.width, mh = miniCanvas.height;
    mctx.clearRect(0, 0, mw, mh);

    if (img) {
      const cropH = img.height * 0.42;
      const cropW = cropH; // square crop for square minimap
      const sx0 = Math.max(0, Math.min(img.width - cropW, heroN.mx * img.width - cropW * 0.5));
      const sy0 = Math.max(0, Math.min(img.height - cropH, heroN.my * img.height - cropH * 0.5));
      mctx.drawImage(img, sx0, sy0, cropW, cropH, 0, 0, mw, mh);

      const toMini = (mx, my) => ({
        x: ((mx * img.width - sx0) / cropW) * mw,
        y: ((my * img.height - sy0) / cropH) * mh
      });

      for (const lm of MAP_LANDMARKS) {
        const pt = toMini(lm.mx, lm.my);
        if (pt.x < -8 || pt.x > mw + 8 || pt.y < -8 || pt.y > mh + 8) continue;
        const isDisc = !!discovered[lm.discoverId];
        mctx.fillStyle = isDisc ? lm.color : '#8b909a';
        mctx.beginPath();
        mctx.arc(pt.x, pt.y, isDisc ? 4.2 : 3.2, 0, Math.PI * 2);
        mctx.fill();
        mctx.strokeStyle = '#24180d';
        mctx.lineWidth = 1.5;
        mctx.stroke();
      }

      const hp = toMini(heroN.mx, heroN.my);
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
    } else {
      mctx.fillStyle = '#d9c293';
      mctx.fillRect(0, 0, mw, mh);
    }
  }

  // ---- 2. FULL ILLUSTRATED PARCHMENT WORLD MAP MODAL (16:9 Landscape, 1.0x default, max 2.0x) ----
  if (fullOpen && fullCanvas) {
    const fctx = fullCanvas.getContext('2d');
    const fw = fullCanvas.width, fh = fullCanvas.height;
    fctx.clearRect(0, 0, fw, fh);

    const v = clampMapPan(view || { zoom: 1.0, panX: 0, panY: 0 }, fw, fh);
    fctx.save();
    fctx.translate(fw * 0.5 + v.panX, fh * 0.5 + v.panY);
    fctx.scale(v.zoom, v.zoom);
    if (img) {
      fctx.drawImage(img, -fw * 0.5, -fh * 0.5, fw, fh);
    } else {
      fctx.fillStyle = '#dfca9b';
      fctx.fillRect(-fw * 0.5, -fh * 0.5, fw, fh);
    }
    fctx.restore();

    // Draw crisp clickable fast-travel pins
    for (const lm of MAP_LANDMARKS) {
      const pt = normToMapScreen(lm.mx, lm.my, fw, fh, v);
      const isDisc = !!discovered[lm.discoverId];

      if (isDisc) {
        fctx.fillStyle = 'rgba(255, 224, 125, 0.34)';
        fctx.beginPath();
        fctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
        fctx.fill();
      }

      fctx.fillStyle = isDisc ? lm.color : '#5a5348';
      fctx.strokeStyle = isDisc ? '#fff6db' : '#2b241c';
      fctx.lineWidth = isDisc ? 3 : 2;
      fctx.beginPath();
      fctx.arc(pt.x, pt.y, isDisc ? 9.5 : 7.5, 0, Math.PI * 2);
      fctx.fill();
      fctx.stroke();

      // Label pill
      const tag = isDisc ? lm.short : ('🔒 ' + lm.short);
      fctx.font = isDisc ? 'bold 16px Georgia, serif' : '600 14px Georgia, serif';
      const tw = fctx.measureText(tag).width + 16;
      const bx = Math.max(8, Math.min(fw - tw - 8, pt.x - tw * 0.5));
      const by = Math.min(fh - 30, pt.y + 13);
      fctx.fillStyle = isDisc ? 'rgba(32, 22, 12, 0.88)' : 'rgba(36, 30, 24, 0.78)';
      fctx.strokeStyle = isDisc ? '#e8c26b' : '#8a7a62';
      fctx.lineWidth = 1.6;
      fctx.beginPath();
      fctx.roundRect(bx, by, tw, 25, 7);
      fctx.fill();
      fctx.stroke();

      fctx.fillStyle = isDisc ? '#fff4d4' : '#d2c8b4';
      fctx.textAlign = 'center';
      fctx.textBaseline = 'middle';
      fctx.fillText(tag, bx + tw * 0.5, by + 13);
    }

    // Live Hero position arrow
    const hp = normToMapScreen(heroN.mx, heroN.my, fw, fh, v);
    fctx.save();
    fctx.translate(hp.x, hp.y);
    fctx.rotate(-state.hero.yaw + Math.PI);
    fctx.fillStyle = '#ffe588';
    fctx.strokeStyle = '#1b1208';
    fctx.lineWidth = 2.6;
    fctx.beginPath();
    fctx.moveTo(0, -12);
    fctx.lineTo(8.5, 9.5);
    fctx.lineTo(0, 4.5);
    fctx.lineTo(-8.5, 9.5);
    fctx.closePath();
    fctx.fill();
    fctx.stroke();
    fctx.restore();
  }
}
