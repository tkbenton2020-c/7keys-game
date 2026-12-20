import { LANDMARKS, POUR_FARM_NPCS } from './data.js?v=20261219o';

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
    color: '#e6be72'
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
    color: '#93d66c'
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

// Deterministic hash for crisp organic map illustration details
function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

// ---- CACHED 1024x1024 ILLUSTRATED FANTASY HOMESTEAD MAP ----
let _baseMapCanvas = null;

function buildBaseMapCanvas() {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const scale = S / (LANDMARKS.worldHalf * 2);
  const toPt = (wx, wz) => worldToBase(wx, wz, S);

  // 1. Warm sun-dappled meadow & parchment terrain base
  const bg = ctx.createRadialGradient(S * 0.48, S * 0.46, S * 0.06, S * 0.5, S * 0.5, S * 0.72);
  bg.addColorStop(0, '#789649');
  bg.addColorStop(0.45, '#5f7f3a');
  bg.addColorStop(0.78, '#46632c');
  bg.addColorStop(1, '#2b401e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  // Subtle sunlit ochre-meadow clearings & dappled grass patches
  for (let i = 0; i < 140; i++) {
    const rx = hash2(i, 1.3) * S;
    const ry = hash2(i, 2.7) * S;
    const rad = 26 + hash2(i, 4.1) * 72;
    const warm = hash2(i, 5.9) > 0.45;
    const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
    g.addColorStop(0, warm ? 'rgba(186, 174, 98, 0.13)' : 'rgba(42, 68, 28, 0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle topographic elevation contour lines around valley hills
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 214, 158, 0.12)';
  ctx.lineWidth = 1.6;
  for (let r = 0; r < 4; r++) {
    const inset = 34 + r * 36;
    ctx.beginPath();
    ctx.roundRect(inset, inset, S - inset * 2, S - inset * 2, 110 - r * 14);
    ctx.stroke();
  }
  ctx.restore();

  // Fine organic meadow grass & parchment grain flecks
  for (let i = 0; i < 900; i++) {
    const gx = hash2(i, 9.1) * S;
    const gy = hash2(i, 11.4) * S;
    ctx.fillStyle = hash2(i, 13.7) > 0.5 ? 'rgba(220, 210, 145, 0.14)' : 'rgba(26, 44, 16, 0.16)';
    ctx.fillRect(gx, gy, 2.2, 2.2);
  }

  // 2. West Pasture fenced paddock with mowed hay rows, bales & water trough
  const pas = toPt(LANDMARKS.pasture.x, LANDMARKS.pasture.z);
  const pw = LANDMARKS.pasture.w * scale;
  const pd = LANDMARKS.pasture.d * scale;
  const px0 = pas.x - pw * 0.5;
  const py0 = pas.y - pd * 0.5;

  ctx.save();
  ctx.fillStyle = 'rgba(164, 178, 86, 0.38)';
  ctx.beginPath();
  ctx.roundRect(px0, py0, pw, pd, 12);
  ctx.fill();

  // Subtle mowed grass stripes inside pasture
  ctx.clip();
  ctx.fillStyle = 'rgba(202, 198, 108, 0.16)';
  for (let x = px0; x < px0 + pw; x += 26) {
    ctx.fillRect(x, py0, 13, pd);
  }
  ctx.restore();

  // Split-rail timber pasture fence with corner & mid posts
  const drawFenceRect = (x0, y0, w, h, gateSide) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(28, 18, 10, 0.45)';
    ctx.lineWidth = 6.5;
    ctx.strokeRect(x0 + 2, y0 + 3, w, h);

    ctx.strokeStyle = '#8b633c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    // Top, Left, Bottom
    ctx.moveTo(x0, y0); ctx.lineTo(x0 + w, y0);
    ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + h);
    ctx.moveTo(x0, y0 + h); ctx.lineTo(x0 + w, y0 + h);
    // East side with gate opening in middle
    if (gateSide === 'east') {
      ctx.moveTo(x0 + w, y0); ctx.lineTo(x0 + w, y0 + h * 0.36);
      ctx.moveTo(x0 + w, y0 + h * 0.64); ctx.lineTo(x0 + w, y0 + h);
    } else {
      ctx.moveTo(x0 + w, y0); ctx.lineTo(x0 + w, y0 + h);
    }
    ctx.stroke();

    ctx.strokeStyle = '#b98b59';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Fence posts
    ctx.fillStyle = '#5c3c20';
    const postStep = 28;
    for (let x = x0; x <= x0 + w + 1; x += postStep) {
      ctx.fillRect(x - 2.5, y0 - 2.5, 5, 5);
      ctx.fillRect(x - 2.5, y0 + h - 2.5, 5, 5);
    }
    for (let y = y0; y <= y0 + h + 1; y += postStep) {
      ctx.fillRect(x0 - 2.5, y - 2.5, 5, 5);
      if (gateSide !== 'east' || y < y0 + h * 0.37 || y > y0 + h * 0.63) {
        ctx.fillRect(x0 + w - 2.5, y - 2.5, 5, 5);
      }
    }
    ctx.restore();
  };
  drawFenceRect(px0, py0, pw, pd, 'east');

  // Golden hay bales in West Pasture & near Barn
  const drawHayBale = (wx, wz, r = 9) => {
    const p = toPt(wx, wz);
    ctx.save();
    ctx.fillStyle = 'rgba(20, 16, 10, 0.34)';
    ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 4, r, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    const hg = ctx.createRadialGradient(p.x - 2, p.y - 2, 1, p.x, p.y, r);
    hg.addColorStop(0, '#f2d37b');
    hg.addColorStop(0.7, '#cfa042');
    hg.addColorStop(1, '#8c6422');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6c4b18'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
  };
  drawHayBale(-25.5, -1.5, 9);
  drawHayBale(-24.2, -3.0, 8.5);
  drawHayBale(-25.2, 8.2, 9);
  drawHayBale(16.8, -3.2, 9);
  drawHayBale(18.0, -4.4, 8);

  // 3. Textured winding dirt country trails (soft earth verge + warm sandy road + pebbles)
  const roads = [
    [[-7.5, -3.6], [-2.5, -0.5], [0.5, 0.8], [5.4, -1.4], [11.5, -6.2]],
    [[0.5, 0.8], [-2.5, 6.2], [-5.2, 11.8], [-8.2, 20.5]],
    [[0.5, 0.8], [-6.8, 2.2], [-14.2, 3.5]],
    [[11.5, -6.2], [16.2, -8.5], [20.2, -10.2]]
  ];
  const strokeRoad = (pts, width, color) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach(([wx, wz], idx) => {
      const p = toPt(wx, wz);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.restore();
  };
  for (const r of roads) strokeRoad(r, 42, 'rgba(92, 68, 40, 0.42)');
  for (const r of roads) strokeRoad(r, 30, '#b59261');
  for (const r of roads) strokeRoad(r, 18, '#caa976');
  // Subtle sandy pebbles along roads
  for (const r of roads) {
    for (let i = 0; i < r.length - 1; i++) {
      const p0 = toPt(r[i][0], r[i][1]);
      const p1 = toPt(r[i + 1][0], r[i + 1][1]);
      for (let t = 0; t <= 1; t += 0.08) {
        const rx = p0.x + (p1.x - p0.x) * t + (hash2(i * 17 + t * 99, 3.3) - 0.5) * 18;
        const ry = p0.y + (p1.y - p0.y) * t + (hash2(i * 19 + t * 83, 7.1) - 0.5) * 18;
        ctx.fillStyle = hash2(rx, ry) > 0.5 ? 'rgba(240, 222, 182, 0.35)' : 'rgba(92, 68, 40, 0.28)';
        ctx.fillRect(rx, ry, 2.5, 2.2);
      }
    }
  }

  // 4. Hand-laid cobblestone courtyard plaza around (0.5, 0.6) & Farmhouse porch apron
  const yard = toPt(0.5, 0.6);
  const yardR = 6.8 * scale;
  ctx.save();
  // Soft mortar base
  const cg = ctx.createRadialGradient(yard.x, yard.y, yardR * 0.2, yard.x, yard.y, yardR);
  cg.addColorStop(0, 'rgba(98, 90, 78, 0.85)');
  cg.addColorStop(0.82, 'rgba(92, 84, 72, 0.65)');
  cg.addColorStop(1, 'rgba(92, 84, 72, 0)');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.arc(yard.x, yard.y, yardR, 0, Math.PI * 2); ctx.fill();

  // Individual cobblestone flags in courtyard
  const step = 11;
  for (let dy = -yardR + 8; dy < yardR - 8; dy += step) {
    for (let dx = -yardR + 8; dx < yardR - 8; dx += step) {
      const dist = Math.hypot(dx, dy);
      if (dist > yardR - 10) continue;
      const jx = (hash2(dx, dy) - 0.5) * 2.4;
      const jy = (hash2(dy, dx) - 0.5) * 2.4;
      const shade = 165 + Math.floor(hash2(dx * 1.7, dy * 1.3) * 38);
      const alpha = Math.min(0.92, (1 - dist / yardR) * 2.2);
      ctx.fillStyle = `rgba(${shade}, ${shade - 8}, ${shade - 20}, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.roundRect(yard.x + dx + jx - 4, yard.y + dy + jy - 3.5, 8.2, 7.2, 2.2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 5. Shaded turquoise Farm Pond with sandy bank, depth rings, lily pads & boulders
  const pond = toPt(LANDMARKS.pond.x, LANDMARKS.pond.z);
  const pr = LANDMARKS.pond.r * scale;
  ctx.save();
  // Sandy/earth bank rim
  ctx.fillStyle = '#9d855c';
  ctx.beginPath(); ctx.ellipse(pond.x, pond.y, pr * 1.15, pr * 1.08, -0.15, 0, Math.PI * 2); ctx.fill();
  // Shallow water
  const wg = ctx.createRadialGradient(pond.x - pr * 0.2, pond.y - pr * 0.2, pr * 0.08, pond.x, pond.y, pr);
  wg.addColorStop(0, '#5ad0e6');
  wg.addColorStop(0.55, '#2b94b8');
  wg.addColorStop(0.88, '#1b6485');
  wg.addColorStop(1, '#154b66');
  ctx.fillStyle = wg;
  ctx.beginPath(); ctx.ellipse(pond.x, pond.y, pr * 1.04, pr * 0.96, -0.15, 0, Math.PI * 2); ctx.fill();

  // Soft water ripple highlights
  ctx.strokeStyle = 'rgba(205, 248, 255, 0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(pond.x - pr * 0.14, pond.y - pr * 0.12, pr * 0.56, -0.8, 1.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(pond.x + pr * 0.12, pond.y + pr * 0.1, pr * 0.32, 1.4, 3.2); ctx.stroke();

  // Lily pads + tiny pink/cream blossoms
  const pads = [[-0.45, -0.25], [-0.28, -0.38], [0.35, 0.32], [0.48, 0.16], [-0.15, 0.42]];
  for (let i = 0; i < pads.length; i++) {
    const lx = pond.x + pads[i][0] * pr;
    const ly = pond.y + pads[i][1] * pr;
    ctx.fillStyle = '#3f9642';
    ctx.beginPath(); ctx.arc(lx, ly, 7.5, 0.25, Math.PI * 2 - 0.25); ctx.lineTo(lx, ly); ctx.fill();
    if (i % 2 === 0) {
      ctx.fillStyle = '#ffcad8';
      ctx.beginPath(); ctx.arc(lx + 1, ly - 1, 2.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Mossy boulders around pond edge
  const rocks = [[-1.08, -0.25, 11], [-0.95, 0.55, 9], [0.92, -0.58, 10], [0.85, 0.65, 8]];
  for (const [rx, ry, rr] of rocks) {
    const bx = pond.x + rx * pr;
    const by = pond.y + ry * pr;
    ctx.fillStyle = 'rgba(18, 22, 16, 0.35)';
    ctx.beginPath(); ctx.arc(bx + 3, by + 3, rr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7e8378';
    ctx.beginPath(); ctx.arc(bx, by, rr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9ea695';
    ctx.beginPath(); ctx.arc(bx - 2, by - 2, rr * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // 6. Illustrated Top-Down Pitched Timber Buildings
  const drawPitchedBuilding = (wx, wz, bwM, bdM, opts) => {
    const p = toPt(wx, wz);
    const w = bwM * scale;
    const d = bdM * scale;
    const x0 = p.x - w * 0.5;
    const y0 = p.y - d * 0.5;
    ctx.save();

    // Soft angled ground shadow
    ctx.fillStyle = 'rgba(15, 18, 10, 0.42)';
    ctx.beginPath();
    ctx.roundRect(x0 + 10, y0 + 12, w + 4, d + 4, 6);
    ctx.fill();

    // Stone foundation & eaves border
    ctx.fillStyle = '#3b2b1d';
    ctx.fillRect(x0 - 3, y0 - 3, w + 6, d + 6);

    // North roof slope (sun-lit)
    const gTop = ctx.createLinearGradient(x0, y0, x0, y0 + d * 0.5);
    gTop.addColorStop(0, opts.roofDark);
    gTop.addColorStop(1, opts.roofLight);
    ctx.fillStyle = gTop;
    ctx.fillRect(x0, y0, w, d * 0.5);

    // South roof slope (warm shaded)
    const gBot = ctx.createLinearGradient(x0, y0 + d * 0.5, x0, y0 + d);
    gBot.addColorStop(0, opts.roofMid);
    gBot.addColorStop(1, opts.roofDark);
    ctx.fillStyle = gBot;
    ctx.fillRect(x0, y0 + d * 0.5, w, d * 0.5);

    // Shingle / plank texture lines
    ctx.strokeStyle = 'rgba(28, 16, 8, 0.25)';
    ctx.lineWidth = 1.2;
    for (let sx = x0 + 10; sx < x0 + w; sx += 11) {
      ctx.beginPath(); ctx.moveTo(sx, y0); ctx.lineTo(sx, y0 + d); ctx.stroke();
    }

    // Center timber ridge beam
    ctx.fillStyle = opts.ridge;
    ctx.fillRect(x0 - 2, y0 + d * 0.5 - 3, w + 4, 6);
    ctx.strokeStyle = 'rgba(255, 232, 180, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, w, d);

    // Optional stone chimney
    if (opts.chimney) {
      const cx = x0 + w * 0.22;
      const cy = y0 + d * 0.26;
      ctx.fillStyle = '#5a5550';
      ctx.fillRect(cx - 8, cy - 8, 16, 16);
      ctx.fillStyle = '#252220';
      ctx.fillRect(cx - 4, cy - 4, 8, 8);
      ctx.strokeStyle = '#9e978d';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 8, cy - 8, 16, 16);
    }

    // Optional front porch overhang + flowerbeds
    if (opts.porch) {
      const pw2 = w * 0.36;
      ctx.fillStyle = '#6f4c2f';
      ctx.fillRect(p.x - pw2 * 0.5, y0 + d - 2, pw2, 18);
      ctx.strokeStyle = '#d4aa6a';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(p.x - pw2 * 0.5, y0 + d - 2, pw2, 18);
      // Flowerbeds flanking porch
      for (const side of [-1, 1]) {
        const fx = p.x + side * (pw2 * 0.72);
        const fy = y0 + d + 6;
        ctx.fillStyle = '#4e3520';
        ctx.fillRect(fx - 12, fy - 4, 24, 9);
        ctx.fillStyle = '#f28ca8';
        ctx.beginPath(); ctx.arc(fx - 5, fy, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd966';
        ctx.beginPath(); ctx.arc(fx + 2, fy + 1, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c89bff';
        ctx.beginPath(); ctx.arc(fx + 7, fy - 1, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  };

  // Ed & Leslie's Farmhouse
  drawPitchedBuilding(LANDMARKS.farmhouse.x, LANDMARKS.farmhouse.z, LANDMARKS.farmhouse.w, LANDMARKS.farmhouse.d, {
    roofLight: '#a67448',
    roofMid: '#8a5b35',
    roofDark: '#5b391e',
    ridge: '#d8b074',
    chimney: true,
    porch: true
  });

  // East Smoking Barn
  drawPitchedBuilding(LANDMARKS.barn.x, LANDMARKS.barn.z, LANDMARKS.barn.w, LANDMARKS.barn.d, {
    roofLight: '#b34b32',
    roofMid: '#8f3723',
    roofDark: '#5e2114',
    ridge: '#d99862',
    chimney: false,
    porch: false
  });

  // Stone Well (stone parapet + water + timber roof canopy)
  {
    const wl = toPt(LANDMARKS.well.x, LANDMARKS.well.z);
    ctx.save();
    ctx.fillStyle = 'rgba(15, 18, 10, 0.42)';
    ctx.beginPath(); ctx.arc(wl.x + 4, wl.y + 5, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8b8a82';
    ctx.beginPath(); ctx.arc(wl.x, wl.y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#474540'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#3399c6';
    ctx.beginPath(); ctx.arc(wl.x, wl.y, 11.5, 0, Math.PI * 2); ctx.fill();
    // Pitched well canopy beam
    ctx.fillStyle = 'rgba(116, 78, 44, 0.88)';
    ctx.fillRect(wl.x - 16, wl.y - 5, 32, 10);
    ctx.strokeStyle = '#e0ba78'; ctx.lineWidth = 1.2;
    ctx.strokeRect(wl.x - 16, wl.y - 5, 32, 10);
    ctx.restore();
  }

  // 7. Shadowed Perimeter Woods (95 layered oak & pine canopies framing the valley!)
  const drawTreeCanopy = (cx, cy, r, isPine) => {
    ctx.save();
    // Ground shadow
    ctx.fillStyle = 'rgba(14, 24, 10, 0.42)';
    ctx.beginPath(); ctx.arc(cx + 6, cy + 7, r * 1.02, 0, Math.PI * 2); ctx.fill();
    // Outer dark foliage
    ctx.fillStyle = isPine ? '#1f4024' : '#2d5223';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    // Mid crown
    ctx.fillStyle = isPine ? '#2d5c33' : '#43732c';
    ctx.beginPath(); ctx.arc(cx - r * 0.14, cy - r * 0.16, r * 0.78, 0, Math.PI * 2); ctx.fill();
    // Sun-lit golden-green top tuft
    ctx.fillStyle = isPine ? '#477d46' : '#6b9a3c';
    ctx.beginPath(); ctx.arc(cx - r * 0.24, cy - r * 0.26, r * 0.44, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  // Ring of dense perimeter forest trees around all 4 valley borders
  for (let i = 0; i < 96; i++) {
    const side = i % 4;
    const u = (Math.floor(i / 4) + 0.5) / 24;
    const jitterA = (hash2(i, 21.3) - 0.5) * 34;
    const jitterB = hash2(i, 31.7) * 58;
    let tx = 0, ty = 0;
    if (side === 0) { tx = u * S + jitterA; ty = 16 + jitterB; }
    else if (side === 1) { tx = u * S + jitterA; ty = S - 16 - jitterB; }
    else if (side === 2) { tx = 16 + jitterB; ty = u * S + jitterA; }
    else { tx = S - 16 - jitterB; ty = u * S + jitterA; }
    const rad = 20 + hash2(i, 41.9) * 18;
    drawTreeCanopy(tx, ty, rad, hash2(i, 51.1) > 0.55);
  }
  // A few scenic interior homestead trees (matching courtyard/pond/north oak placements)
  const scenicTrees = [
    [-16.5, -12.5, 22, false],
    [1.8, -13.5, 21, true],
    [22.5, 4.5, 23, false],
    [19.5, 16.5, 22, true],
    [-21.0, 17.5, 20, false],
    [8.0, 19.5, 21, false]
  ];
  for (const [wx, wz, r, pine] of scenicTrees) {
    const tp = toPt(wx, wz);
    drawTreeCanopy(tp.x, tp.y, r, pine);
  }

  // 8. Soft antique parchment vignette around edges
  const vig = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.34, S * 0.5, S * 0.5, S * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.82, 'rgba(20, 14, 8, 0.14)');
  vig.addColorStop(1, 'rgba(18, 12, 6, 0.44)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, S, S);

  return c;
}

function getBaseMapCanvas() {
  if (!_baseMapCanvas) _baseMapCanvas = buildBaseMapCanvas();
  return _baseMapCanvas;
}

function drawPill(ctx, text, x, y, bg = 'rgba(20,15,10,0.86)', fg = '#fff4d6', fontSize = 10) {
  ctx.font = 'bold ' + fontSize + 'px system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const padX = 6;
  const h = fontSize + 6;
  const rx = x - tw * 0.5 - padX;
  const ry = y - h * 0.5;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(rx, ry, tw + padX * 2, h, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 184, 102, 0.65)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
}

function drawCompassRose(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  // Dark medallion backdrop
  ctx.fillStyle = 'rgba(18, 14, 10, 0.74)';
  ctx.beginPath(); ctx.arc(0, 0, r + 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(226, 184, 102, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 4-point star
  const dirs = [
    [0, -1, '#ffd873', '#9e742d'],
    [1, 0, '#d9b56a', '#6e5120'],
    [0, 1, '#d9b56a', '#6e5120'],
    [-1, 0, '#d9b56a', '#6e5120']
  ];
  for (const [dx, dy, cLight, cDark] of dirs) {
    const px = -dy * (r * 0.24);
    const py = dx * (r * 0.24);
    ctx.fillStyle = cLight;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx * r, dy * r); ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
    ctx.fillStyle = cDark;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx * r, dy * r); ctx.lineTo(-px, -py); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#fff0c2';
  ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();

  ctx.font = 'bold 9px Georgia, serif';
  ctx.fillStyle = '#ffe59c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -r - 4);
  ctx.fillStyle = 'rgba(235, 212, 160, 0.85)';
  ctx.fillText('S', 0, r + 5);
  ctx.fillText('E', r + 5, 0.5);
  ctx.fillText('W', -r - 5, 0.5);
  ctx.restore();
}

function drawMap(canvas, state, full, view) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const baseCanvas = getBaseMapCanvas();
  const nowSec = performance.now() * 0.001;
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

  // Draw cached 1024x1024 illustrated base map in a single fast GPU blit!
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(baseCanvas, 0, 0, size, size);

  // Dynamic Smoking Barn ember/smoke pulse when still burning
  if (!state.quest.barnSaved) {
    const bn = worldToBase(LANDMARKS.barn.x, LANDMARKS.barn.z, size);
    const pulse = 0.75 + Math.sin(nowSec * 4.2) * 0.25;
    const gr = (full ? 34 : 15) * (0.95 + pulse * 0.12);
    const fg = ctx.createRadialGradient(bn.x, bn.y, 2, bn.x, bn.y, gr);
    fg.addColorStop(0, `rgba(255, 140, 40, ${(0.55 * pulse).toFixed(2)})`);
    fg.addColorStop(0.55, `rgba(255, 80, 20, ${(0.24 * pulse).toFixed(2)})`);
    fg.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(bn.x, bn.y, gr, 0, Math.PI * 2); ctx.fill();
  }

  // Quest items (uncollected)
  const drawQuestDot = (wx, wz) => {
    const p = worldToBase(wx, wz, size);
    const pulse = 0.7 + Math.sin(nowSec * 5.0) * 0.3;
    ctx.fillStyle = `rgba(92, 224, 255, ${(0.28 * pulse).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, full ? 12 : 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5ce0ff';
    ctx.beginPath(); ctx.arc(p.x, p.y, full ? 5.5 : 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#10222b';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  };
  if (!state.collected.bucket) drawQuestDot(LANDMARKS.bucket.x, LANDMARKS.bucket.z);
  if (!state.collected.rope) drawQuestDot(LANDMARKS.rope.x, LANDMARKS.rope.z);

  // Living NPCs (live positions from world!)
  for (const n of POUR_FARM_NPCS) {
    const live = state.npcPos && state.npcPos[n.id];
    const p = worldToBase(live ? live.x : n.x, live ? live.z : n.z, size);
    ctx.fillStyle = n.id === 'rowdy' ? '#f6b868' : '#7ef28a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, full ? 4.5 : 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#102112';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  ctx.restore();

  // Crisp screen-space pins, labels, compass rose & Hero arrow (stay razor-sharp at any zoom!)
  const activeView = full ? view : null;

  if (full) {
    // Ornamental antique-gold inner border on full map
    ctx.strokeStyle = 'rgba(218, 178, 102, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, size - 10, size - 10);

    // Show tiny NPC name tags when zoomed in >= 1.5x
    if (view && view.zoom >= 1.5) {
      for (const n of POUR_FARM_NPCS) {
        const live = state.npcPos && state.npcPos[n.id];
        const pt = worldToMapScreen(live ? live.x : n.x, live ? live.z : n.z, size, activeView);
        if (pt.x < 10 || pt.x > size - 10 || pt.y < 10 || pt.y > size - 10) continue;
        drawPill(ctx, n.name.split(' ')[0], pt.x, pt.y + 13, 'rgba(14,28,16,0.82)', n.id === 'rowdy' ? '#ffd999' : '#b4ffba', 9);
      }
    }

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
      drawPill(ctx, lbl, pt.x, pt.y - 16, 'rgba(18,14,10,0.86)', '#fff4d6', 11);
    }

    if (!state.collected.bucket) {
      const bp = worldToMapScreen(LANDMARKS.bucket.x, LANDMARKS.bucket.z, size, activeView);
      drawPill(ctx, 'Bucket', bp.x, bp.y + 15, 'rgba(12,42,56,0.88)', '#9ef0ff', 10);
    }
    if (!state.collected.rope) {
      const rp = worldToMapScreen(LANDMARKS.rope.x, LANDMARKS.rope.z, size, activeView);
      drawPill(ctx, 'Rope', rp.x, rp.y + 15, 'rgba(12,42,56,0.88)', '#9ef0ff', 10);
    }

    // Antique-gold compass rose in bottom-left corner
    drawCompassRose(ctx, 36, size - 36, 17);
  } else {
    // Compact minimap labels with dark halo for readability
    ctx.font = 'bold 8.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const drawMiniLbl = (txt, wx, wz) => {
      const p = worldToBase(wx, wz, size);
      ctx.strokeStyle = 'rgba(14, 10, 6, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.strokeText(txt, p.x, p.y);
      ctx.fillStyle = '#fff5dc';
      ctx.fillText(txt, p.x, p.y);
    };
    drawMiniLbl('House', LANDMARKS.farmhouse.x, LANDMARKS.farmhouse.z - 5.2);
    drawMiniLbl(state.quest.barnSaved ? 'Barn' : 'Barn!', LANDMARKS.barn.x, LANDMARKS.barn.z - 5.2);
    drawMiniLbl('Pond', LANDMARKS.pond.x, LANDMARKS.pond.z + 1.5);
  }

  // Hero directional arrow pin + subtle camera look cone
  const hp = worldToMapScreen(state.hero.x, state.hero.z, size, activeView);
  ctx.save();
  ctx.translate(hp.x, hp.y);

  const camYaw = typeof state.camYaw === 'number' ? state.camYaw : 0;
  const lookAng = Math.atan2(-Math.cos(camYaw), -Math.sin(camYaw));
  ctx.fillStyle = 'rgba(255, 232, 150, 0.22)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, full ? 26 : 14, lookAng - 0.45, lookAng + 0.45);
  ctx.closePath();
  ctx.fill();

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
