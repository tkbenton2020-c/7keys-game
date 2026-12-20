import { LANDMARKS, POUR_FARM_NPCS } from './data.js?v=20261219m';

function drawHomesteadMap(ctx, w, h, state, expanded = false) {
  const span = LANDMARKS.worldHalf * 2; // 84m
  const toX = (wx) => ((wx + LANDMARKS.worldHalf) / span) * w;
  const toY = (wz) => ((wz + LANDMARKS.worldHalf) / span) * h;
  const sc  = (m)  => (m / span) * w;

  ctx.clearRect(0, 0, w, h);

  // Lush golden-hour meadow map background
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.08, w * 0.5, h * 0.5, w * 0.68);
  bg.addColorStop(0, '#5d7c46');
  bg.addColorStop(0.75, '#3e5930');
  bg.addColorStop(1, '#23351c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Treeline border frame
  ctx.strokeStyle = 'rgba(24, 42, 18, 0.92)';
  ctx.lineWidth = sc(6.5);
  ctx.strokeRect(0, 0, w, h);

  // West Pasture tint
  const pas = LANDMARKS.pasture;
  ctx.fillStyle = 'rgba(186, 170, 96, 0.25)';
  ctx.strokeStyle = 'rgba(176, 134, 74, 0.85)';
  ctx.lineWidth = expanded ? 2.5 : 1.5;
  ctx.fillRect(toX(pas.x - pas.w / 2), toY(pas.z - pas.d / 2), sc(pas.w), sc(pas.d));
  ctx.strokeRect(toX(pas.x - pas.w / 2), toY(pas.z - pas.d / 2), sc(pas.w), sc(pas.d));

  // Dirt Trails
  const drawPath = (pts, widthM) => {
    ctx.beginPath();
    ctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
    ctx.strokeStyle = '#b99664';
    ctx.lineWidth = Math.max(expanded ? 5 : 2.5, sc(widthM));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };
  drawPath([[0, 2], [-3.5, -2], [-8.2, -6.4]], 3.4);
  drawPath([[0, 2], [5.4, -1.6], [10.0, -6.5], [19.5, -8.5], [22.4, -11.8]], 3.2);
  drawPath([[0, 2], [-3.5, 9], [-6.5, 17], [-7.6, 24.5]], 3.0);
  drawPath([[0, 2], [-8, 3], [-14.5, 3.5]], 2.8);

  // Courtyard cobblestone circle
  ctx.fillStyle = 'rgba(165, 152, 132, 0.72)';
  ctx.beginPath();
  ctx.arc(toX(1.2), toY(0.4), sc(5.2), 0, Math.PI * 2);
  ctx.fill();

  // Farm Pond
  const pond = LANDMARKS.pond;
  ctx.fillStyle = '#267899';
  ctx.strokeStyle = '#84c5d6';
  ctx.lineWidth = expanded ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.arc(toX(pond.x), toY(pond.z), sc(pond.r), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Farmhouse
  const fh = LANDMARKS.farmhouse;
  ctx.fillStyle = '#9b5838';
  ctx.strokeStyle = '#f3d28c';
  ctx.lineWidth = expanded ? 2 : 1.2;
  ctx.fillRect(toX(fh.x - 4.4), toY(fh.z - 3.3), sc(8.8), sc(6.6));
  ctx.strokeRect(toX(fh.x - 4.4), toY(fh.z - 3.3), sc(8.8), sc(6.6));

  // Smoking Barn
  const barn = LANDMARKS.barn;
  ctx.fillStyle = state.quest.barnSaved ? '#6a7d44' : '#a63822';
  ctx.strokeStyle = state.quest.barnSaved ? '#b7eb8f' : '#ffaa44';
  ctx.fillRect(toX(barn.x - 4.8), toY(barn.z - 3.5), sc(9.6), sc(7.0));
  ctx.strokeRect(toX(barn.x - 4.8), toY(barn.z - 3.5), sc(9.6), sc(7.0));

  // Stone Well
  const well = LANDMARKS.well;
  ctx.fillStyle = '#6ec8e8';
  ctx.strokeStyle = '#e6eef2';
  ctx.lineWidth = expanded ? 2 : 1.2;
  ctx.beginPath();
  ctx.arc(toX(well.x), toY(well.z), Math.max(expanded ? 6.5 : 3.5, sc(well.r)), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Storage Chest
  ctx.fillStyle = '#e6b84c';
  ctx.fillRect(toX(LANDMARKS.chest.x) - (expanded ? 4.5 : 2.5), toY(LANDMARKS.chest.z) - (expanded ? 3.5 : 2), expanded ? 9 : 5, expanded ? 7 : 4);

  // Uncollected pickups
  const drawDot = (x, z, color, r) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = '#1b140d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(toX(x), toY(z), r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };
  if (!state.collected.bucket) drawDot(LANDMARKS.bucket.x, LANDMARKS.bucket.z, '#f7d859', expanded ? 6 : 3.5);
  if (!state.collected.rope)   drawDot(LANDMARKS.rope.x,   LANDMARKS.rope.z,   '#f7d859', expanded ? 6 : 3.5);

  // NPCs
  for (const n of POUR_FARM_NPCS) {
    drawDot(n.x, n.z, n.id === 'rowdy' ? '#d99a5b' : '#7ae896', expanded ? 5 : 2.8);
  }

  if (expanded) {
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    const label = (txt, wx, wz, dy = 0, color = '#fff7e0') => {
      ctx.fillStyle = 'rgba(18, 13, 9, 0.78)';
      const m = ctx.measureText(txt);
      ctx.fillRect(toX(wx) - m.width / 2 - 5, toY(wz) + dy - 11, m.width + 10, 16);
      ctx.fillStyle = color;
      ctx.fillText(txt, toX(wx), toY(wz) + dy + 1);
    };
    label('Farmhouse (Ed & Leslie)', fh.x, fh.z - 5.0);
    label('Chest', LANDMARKS.chest.x + 1.5, LANDMARKS.chest.z - 2.8, 0, '#f5d276');
    label('Stone Well', well.x, well.z - 3.6, 0, '#9ae6ff');
    label(state.quest.barnSaved ? 'Barn (Saved!)' : 'Smoking Barn 🔥', barn.x, barn.z - 5.2, 0, state.quest.barnSaved ? '#b7f5a3' : '#ffb36b');
    label('Farm Pond', pond.x, pond.z + 1, 0, '#d9f6ff');
    label('West Pasture', pas.x, pas.z, 0, '#f7e6a8');
    if (!state.collected.bucket) label('Wooden Bucket', LANDMARKS.bucket.x, LANDMARKS.bucket.z + 4.2, 0, '#ffe37a');
    if (!state.collected.rope)   label('Coil of Rope',  LANDMARKS.rope.x - 1, LANDMARKS.rope.z - 4.0, 0, '#ffe37a');
  } else {
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff5d6';
    ctx.fillText('House', toX(fh.x), toY(fh.z) - 6);
    ctx.fillText(state.quest.barnSaved ? 'Barn' : '🔥Barn', toX(barn.x), toY(barn.z) - 6);
    ctx.fillText('Well', toX(well.x), toY(well.z) - 5);
    ctx.fillText('Pond', toX(pond.x), toY(pond.z) + 3);
  }

  // Hero directional arrow
  const hx = toX(state.hero.x);
  const hy = toY(state.hero.z);
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(Math.atan2(Math.sin(state.hero.yaw), Math.cos(state.hero.yaw)));
  const s = expanded ? 10 : 6.5;
  ctx.beginPath();
  ctx.moveTo(0, s);
  ctx.lineTo(-s * 0.72, -s * 0.75);
  ctx.lineTo(0, -s * 0.35);
  ctx.lineTo(s * 0.72, -s * 0.75);
  ctx.closePath();
  ctx.fillStyle = '#ffd659';
  ctx.strokeStyle = '#1a120a';
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function renderMaps(miniCanvas, fullCanvas, state, isFullOpen) {
  if (miniCanvas) {
    const ctx = miniCanvas.getContext('2d');
    drawHomesteadMap(ctx, miniCanvas.width, miniCanvas.height, state, false);
  }
  if (isFullOpen && fullCanvas) {
    const ctx = fullCanvas.getContext('2d');
    drawHomesteadMap(ctx, fullCanvas.width, fullCanvas.height, state, true);
  }
}
