// Emberhollow v5 — Diablo Paper-Doll Gear UI, 12-Mission Tracker, Painted 3-Level Map & Phone HUD
import {
  LEVELS, RELICS, GEAR_ITEMS, EQUIP_SLOTS, RARITY_META, BOUNTIES, getLevelConfig,
} from './config.js?v=20261226a';
import { PaintedMapRenderer, worldToMap, MAP_SIZE } from './mapRenderer.js?v=20261226a';
import { PaperDollPreview } from './gearPreview.js?v=20261226a';

const ICON_SVG = {
  sword:    '<svg viewBox="0 0 24 24"><path d="M19.5 3.5l1 1-7.8 7.8 2.3 2.3-1.4 1.4-2.3-2.3-3.5 3.5 1.4 1.4-1.4 1.4-3.8-3.8 1.4-1.4 1.4 1.4 3.5-3.5-2.3-2.3 1.4-1.4 2.3 2.3L19.5 3.5z" fill="currentColor"/></svg>',
  axe:      '<svg viewBox="0 0 24 24"><path d="M14 3l6 4-3 5-3-2-6 10-2-1.2L12 8.8 9 7l5-4z" fill="currentColor"/></svg>',
  shield:   '<svg viewBox="0 0 24 24"><path d="M12 2L4 5v6.5c0 5.1 3.4 9.7 8 11 4.6-1.3 8-5.9 8-11V5l-8-3zm0 3.2L17 7v4.5c0 3.5-2.2 6.8-5 7.9V5.2z" fill="currentColor"/></svg>',
  helm:     '<svg viewBox="0 0 24 24"><path d="M12 3a7 7 0 0 0-7 7v5l3 3h8l3-3v-5a7 7 0 0 0-7-7zm-3 8h6v2H9v-2z" fill="currentColor"/></svg>',
  armor:    '<svg viewBox="0 0 24 24"><path d="M8 3l-4 3 2 4 2-1v11h8V9l2 1 2-4-4-3-2 2h-4L8 3z" fill="currentColor"/></svg>',
  gauntlet: '<svg viewBox="0 0 24 24"><path d="M7 4h3v6h1V3h3v7h1V5h3v9c0 3.3-2.7 6-6 6H9c-2.2 0-4-1.8-4-4V7h2V4z" fill="currentColor"/></svg>',
  greaves:  '<svg viewBox="0 0 24 24"><path d="M6 3h12v6l-2 12h-3l-1-9-1 9H8L6 9V3z" fill="currentColor"/></svg>',
  boots:    '<svg viewBox="0 0 24 24"><path d="M7 3h6v10l5 2v4H6v-4h1V3z" fill="currentColor"/></svg>',
  amulet:   '<svg viewBox="0 0 24 24"><path d="M12 2a6 6 0 0 0-4 10.5L12 22l4-9.5A6 6 0 0 0 12 2zm0 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" fill="currentColor"/></svg>',
  ring:     '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm-1-5h2l1 2h-4l1-2z" fill="currentColor"/></svg>',
  flask:    '<svg viewBox="0 0 24 24"><path d="M9 3h6v2l-1 1v3l4.5 6.8A3 3 0 0 1 16 20H8a3 3 0 0 1-2.5-4.2L10 9V6L9 5V3z" fill="currentColor"/></svg>',
  tonic:    '<svg viewBox="0 0 24 24"><path d="M10 2h4v3l3 4v9a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V9l3-4V2z" fill="currentColor"/></svg>',
  relic:    '<svg viewBox="0 0 24 24"><path d="M12 2l5 7-5 13-5-13 5-7z" fill="currentColor"/></svg>',
};

function itemPower(it) {
  if (!it) return 0;
  return (it.atk || 0) * 2.2 + (it.def || 0) * 1.8 + (it.hp || 0) * 0.45 + (it.crit || 0) * 1.4 + (it.speed || 0) * 80;
}

export class UIController {
  constructor(game) {
    this.game = game;
    this.toastTimer = null;
    this.mapRenderer = new PaintedMapRenderer();
    this.mapView = { cx: MAP_SIZE * 0.5, cy: MAP_SIZE * 0.5, zoom: 1.15, minZoom: 0.9, maxZoom: 3.4, fitScale: 1, waystoneHits: [] };
    this.mapSideTab = 'travel';
    this._minimapAccum = 0;

    // Diablo Paper-Doll state
    this.bagTab = 'gear';
    this.selectedBagIdx = null;
    this.paperDoll = null;
    this._drag = null;
    this.stick = { dx: 0, dy: 0 };

    this.el = {
      titleScreen: document.getElementById('title-screen'),
      loadingScreen: document.getElementById('loading-screen'),
      loadingFill: document.getElementById('loading-fill'),
      loadingSub: document.getElementById('loading-sub'),
      hud: document.getElementById('hud'),
      hpText: document.getElementById('hp-text'),
      hpFill: document.getElementById('hp-fill'),
      xpFill: document.getElementById('xp-fill'),
      heroLvBadge: document.getElementById('hero-lv-badge'),
      goldNum: document.getElementById('gold-num'),
      shardNum: document.getElementById('shard-num'),
      relicNum: document.getElementById('relic-num'),
      relicPips: [0, 1, 2].map(i => document.getElementById('relic-pip-' + i)),
      regionPill: document.getElementById('region-pill'),
      objectivePill: document.getElementById('objective-pill'),
      objectiveText: document.getElementById('objective-text'),
      bossBar: document.getElementById('boss-bar'),
      bossName: document.getElementById('boss-name'),
      bossHpText: document.getElementById('boss-hp-text'),
      bossHpFill: document.getElementById('boss-hp-fill'),
      flaskCount: document.getElementById('flask-count'),
      btnInteract: document.getElementById('btn-interact'),
      interactLabel: document.getElementById('interact-label'),
      rollCd: document.getElementById('roll-cd'),
      toast: document.getElementById('toast'),
      fxLayer: document.getElementById('fx-layer'),
      minimapBtn: document.getElementById('minimap-btn'),
      minimapCanvas: document.getElementById('minimap-canvas'),

      npcModal: document.getElementById('npc-modal'),
      npcPortrait: document.getElementById('npc-portrait'),
      npcRole: document.getElementById('npc-role'),
      npcName: document.getElementById('npc-name'),
      npcLine: document.getElementById('npc-line'),
      npcBody: document.getElementById('npc-body'),

      objectiveModal: document.getElementById('objective-modal'),
      objectiveList: document.getElementById('objective-list'),

      mapModal: document.getElementById('map-modal'),
      mapRealmTitle: document.getElementById('map-realm-title'),
      mapLevelBar: document.getElementById('map-level-bar'),
      mapCanvas: document.getElementById('map-canvas'),
      mapZoomLabel: document.getElementById('map-zoom-label'),
      mapTravelList: document.getElementById('map-travel-list'),
      mapObjList: document.getElementById('map-obj-list'),
      mapTabTravel: document.getElementById('map-tab-travel'),
      mapTabObjectives: document.getElementById('map-tab-objectives'),

      gearModal: document.getElementById('gear-modal'),
      bagGrid: document.getElementById('bag-grid'),
      gearGold: document.getElementById('gear-gold'),
      gearShards: document.getElementById('gear-shards'),
      vsName: document.getElementById('vs-name'),
      vsDiff: document.getElementById('vs-diff'),
      btnBagEquip: document.getElementById('btn-bag-equip'),
      dollHeroLv: document.getElementById('doll-hero-lv'),
      dollXpFill: document.getElementById('doll-xp-fill'),
      statAtk: document.getElementById('stat-atk'),
      statDef: document.getElementById('stat-def'),
      statHp: document.getElementById('stat-hp'),
      statCrit: document.getElementById('stat-crit'),
      dollColLeft: document.getElementById('doll-col-left'),
      dollColRight: document.getElementById('doll-col-right'),
      paperdollCanvas: document.getElementById('paperdoll-3d-canvas'),

      pauseModal: document.getElementById('pause-modal'),
      victoryModal: document.getElementById('victory-modal'),
      btnContinue: document.getElementById('btn-continue'),
      btnNewGame: document.getElementById('btn-new-game'),
      btnMute: document.getElementById('btn-mute'),
    };

    this.bindUI();
    this.bindMapInteractions();
    this.bindBagInteractions();
    this.bindThumbstick();
  }

  bindUI() {
    document.querySelectorAll('.diff-btn').forEach(btn => {
      btn.addEventListener('click', () => this.game.setDifficulty(btn.dataset.diff));
    });
    this.el.btnNewGame.addEventListener('click', () => this.game.startGame(true));
    this.el.btnContinue.addEventListener('click', () => this.game.startGame(false));

    document.getElementById('btn-map').addEventListener('click', () => this.openMap());
    if (this.el.minimapBtn) this.el.minimapBtn.addEventListener('click', () => this.openMap());
    if (this.el.objectivePill) this.el.objectivePill.addEventListener('click', () => this.openObjectiveModal());
    document.getElementById('btn-gear').addEventListener('click', () => this.openGear());
    document.getElementById('btn-pause').addEventListener('click', () => this.openModal('pause-modal'));

    // Bind combat & action buttons cleanly for mobile touch + desktop mouse
    const bindActionBtn = (id, fn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.game.audio.unlock();
        fn();
      });
    };
    bindActionBtn('btn-attack', () => this.game.triggerAttack());
    bindActionBtn('btn-roll', () => this.game.triggerRoll());
    bindActionBtn('btn-interact', () => this.game.triggerInteract());
    bindActionBtn('btn-flask', () => this.game.useFlask());

    document.getElementById('btn-resume-play').addEventListener('click', () => this.closeAllModals());
    document.getElementById('btn-return-hub').addEventListener('click', () => {
      this.closeAllModals();
      const lvlCfg = getLevelConfig(this.game.state.currentLevel || 'level1');
      this.game.fastTravel(lvlCfg.regions[0].id);
    });
    this.el.btnMute.addEventListener('click', () => {
      const m = this.game.audio.toggleMute();
      this.el.btnMute.textContent = m ? 'Sound: OFF' : 'Sound: ON';
    });
    document.getElementById('btn-reset-save').addEventListener('click', () => this.game.resetSave());
    document.getElementById('btn-keep-playing').addEventListener('click', () => this.closeAllModals());

    document.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', () => this.closeAllModals());
    });
    document.querySelectorAll('.modal').forEach(mod => {
      mod.addEventListener('click', (e) => {
        if (e.target === mod) this.closeAllModals();
      });
    });

    if (this.el.mapTabTravel) this.el.mapTabTravel.addEventListener('click', () => this.setMapSideTab('travel'));
    if (this.el.mapTabObjectives) this.el.mapTabObjectives.addEventListener('click', () => this.setMapSideTab('objectives'));
  }

  bindThumbstick() {
    const zone = document.getElementById('stick-zone');
    const baseEl = document.getElementById('stick-base');
    const knob = document.getElementById('stick-knob');
    if (!zone || !baseEl || !knob) return;
    let ptrId = null, cx = 0, cy = 0;
    const maxR = 44;
    zone.addEventListener('pointerdown', (e) => {
      if (ptrId !== null) return;
      ptrId = e.pointerId;
      zone.setPointerCapture?.(ptrId);
      const rect = zone.getBoundingClientRect();
      cx = e.clientX; cy = e.clientY;
      baseEl.style.left = (cx - rect.left) + 'px';
      baseEl.style.top  = (cy - rect.top) + 'px';
      baseEl.classList.add('active');
      knob.style.transform = 'translate(-50%, -50%)';
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== ptrId) return;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
      knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
      this.stick.dx = dx / maxR;
      this.stick.dy = dy / maxR;
    });
    const end = (e) => {
      if (e.pointerId !== ptrId) return;
      ptrId = null;
      this.stick.dx = 0; this.stick.dy = 0;
      baseEl.classList.remove('active');
      knob.style.transform = 'translate(-50%, -50%)';
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }

  bindBagInteractions() {
    document.querySelectorAll('.bag-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        this.bagTab = btn.dataset.bagTab;
        this.selectedBagIdx = null;
        document.querySelectorAll('.bag-tab').forEach(b => b.classList.toggle('active', b === btn));
        this.renderGearModal();
      });
    });
    if (this.el.btnBagEquip) {
      this.el.btnBagEquip.addEventListener('click', () => {
        if (this.selectedBagIdx === null) return;
        this.game.equipItem(this.selectedBagIdx);
      });
    }
  }

  bindMapInteractions() {
    const canvas = this.el.mapCanvas;
    if (!canvas) return;
    const zoomIn = document.getElementById('btn-map-zoom-in');
    const zoomOut = document.getElementById('btn-map-zoom-out');
    const centerBtn = document.getElementById('btn-map-center');
    if (zoomIn) zoomIn.addEventListener('click', () => this.zoomMap(1.32));
    if (zoomOut) zoomOut.addEventListener('click', () => this.zoomMap(1 / 1.32));
    if (centerBtn) centerBtn.addEventListener('click', () => this.centerMapOnHero());

    const activePtrs = new Map();
    let dragMoved = false, lastX = 0, lastY = 0, pinchDist0 = 0, pinchZoom0 = 1;

    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePtrs.size === 1) { dragMoved = false; lastX = e.clientX; lastY = e.clientY; }
      else if (activePtrs.size === 2) {
        const pts = [...activePtrs.values()];
        pinchDist0 = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        pinchZoom0 = this.mapView.zoom;
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!activePtrs.has(e.pointerId)) return;
      activePtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePtrs.size === 2) {
        const pts = [...activePtrs.values()];
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        this.mapView.zoom = Math.max(this.mapView.minZoom, Math.min(this.mapView.maxZoom, pinchZoom0 * (d / pinchDist0)));
        dragMoved = true;
        this.renderMap();
        return;
      }
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      if (Math.hypot(dx, dy) > 4) dragMoved = true;
      lastX = e.clientX; lastY = e.clientY;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / Math.max(1, rect.width);
      const scaleY = canvas.height / Math.max(1, rect.height);
      const fs = this.mapView.fitScale || 1;
      this.mapView.cx -= (dx * scaleX) / fs;
      this.mapView.cy -= (dy * scaleY) / fs;
      this.renderMap();
    });

    const endPtr = (e) => {
      if (!activePtrs.has(e.pointerId)) return;
      activePtrs.delete(e.pointerId);
      if (!dragMoved && activePtrs.size === 0) {
        const rect = canvas.getBoundingClientRect();
        const cx = (e.clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
        const cy = (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
        for (const hit of this.mapView.waystoneHits || []) {
          if (Math.hypot(cx - hit.x, cy - hit.y) <= hit.r) {
            this.closeAllModals();
            this.game.fastTravel(hit.regionId);
            return;
          }
        }
      }
    };
    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoomMap(e.deltaY < 0 ? 1.18 : 1 / 1.18);
    }, { passive: false });
  }

  zoomMap(factor) {
    this.mapView.zoom = Math.max(this.mapView.minZoom, Math.min(this.mapView.maxZoom, this.mapView.zoom * factor));
    this.renderMap();
  }

  centerMapOnHero() {
    const h = this.game.entities.hero;
    if (h) {
      const mp = worldToMap(h.x, h.z);
      this.mapView.cx = mp.x;
      this.mapView.cy = mp.y;
    }
    this.renderMap();
  }

  setMapSideTab(tab) {
    this.mapSideTab = tab;
    this.el.mapTabTravel.classList.toggle('active', tab === 'travel');
    this.el.mapTabObjectives.classList.toggle('active', tab === 'objectives');
    this.el.mapTravelList.classList.toggle('hidden', tab !== 'travel');
    this.el.mapObjList.classList.toggle('hidden', tab !== 'objectives');
  }

  setHasSave(has) { this.el.btnContinue.classList.toggle('hidden', !has); }
  syncDifficultyButtons(diff) { document.querySelectorAll('.diff-btn').forEach(b => b.classList.toggle('active', b.dataset.diff === diff)); }

  showLoading(pct, sub) {
    this.el.titleScreen.classList.remove('visible');
    this.el.loadingScreen.classList.add('visible');
    this.el.loadingFill.style.width = Math.max(5, Math.min(100, pct)) + '%';
    if (sub) this.el.loadingSub.textContent = sub;
  }

  showHUD() {
    this.el.titleScreen.classList.remove('visible');
    this.el.loadingScreen.classList.remove('visible');
    this.el.hud.classList.remove('hidden');
    this.updateMinimap(true);
  }

  updateHUD(state, stats, regionName, objectiveText, rollCdFrac, activeBoss, interactTarget) {
    this.el.hpText.textContent = Math.max(0, Math.ceil(state.hp)) + ' / ' + stats.maxHp;
    this.el.hpFill.style.width = Math.max(0, Math.min(100, (state.hp / stats.maxHp) * 100)) + '%';
    if (this.el.heroLvBadge) this.el.heroLvBadge.textContent = 'LV ' + stats.level;
    if (this.el.xpFill) {
      const xpPct = Math.max(0, Math.min(100, (stats.xpInLevel / Math.max(1, stats.xpNeed)) * 100));
      this.el.xpFill.style.width = xpPct + '%';
    }
    this.el.goldNum.textContent = state.gold;
    this.el.shardNum.textContent = state.shards;
    const lit = state.relitRelics.length;
    this.el.relicNum.textContent = lit + '/3';
    this.el.relicPips.forEach((p, i) => p.classList.toggle('lit', i < lit));
    const lvlCfg = getLevelConfig(state.currentLevel || 'level1');
    this.el.regionPill.textContent = 'L' + lvlCfg.num + ' · ' + regionName;
    if (this.el.objectiveText) this.el.objectiveText.textContent = objectiveText;
    this.el.flaskCount.textContent = state.flasks;
    this.el.rollCd.style.transform = 'scaleY(' + Math.max(0, Math.min(1, rollCdFrac)).toFixed(3) + ')';

    if (interactTarget) {
      this.el.btnInteract.classList.remove('dimmed');
      this.el.btnInteract.classList.add('ready');
      this.el.interactLabel.textContent = interactTarget.label;
    } else {
      this.el.btnInteract.classList.add('dimmed');
      this.el.btnInteract.classList.remove('ready');
      this.el.interactLabel.textContent = 'Interact';
    }

    if (activeBoss && activeBoss.alive) {
      this.el.bossBar.classList.remove('hidden');
      this.el.bossName.textContent = activeBoss.name;
      this.el.bossHpText.textContent = Math.max(0, Math.ceil(activeBoss.hp)) + ' / ' + activeBoss.maxHp;
      this.el.bossHpFill.style.width = Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100) + '%';
    } else {
      this.el.bossBar.classList.add('hidden');
    }
  }

  updateMinimap(force = false, dt = 0.016) {
    if (!this.el.minimapCanvas) return;
    this._minimapAccum += dt;
    if (!force && this._minimapAccum < 0.05) return;
    this._minimapAccum = 0;
    this.mapRenderer.renderMinimap(this.el.minimapCanvas, this.game);
  }

  showToast(msg, duration = 2900) {
    this.el.toast.textContent = msg;
    this.el.toast.classList.remove('hidden');
    this.el.toast.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.el.toast.classList.remove('show');
      setTimeout(() => this.el.toast.classList.add('hidden'), 240);
    }, duration);
  }

  spawnFloatingText(screenX, screenY, text, kind = 'dmg') {
    const el = document.createElement('div');
    el.className = 'float-num ' + kind;
    el.textContent = text;
    el.style.left = Math.round(screenX) + 'px';
    el.style.top = Math.round(screenY) + 'px';
    this.el.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 820);
  }

  openModal(id) {
    this.closeAllModals();
    const m = document.getElementById(id);
    if (m) {
      m.classList.remove('hidden');
      this.game.paused = true;
    }
  }

  isModalOpen() {
    return [...document.querySelectorAll('.modal')].some(m => !m.classList.contains('hidden'));
  }

  closeAllModals() {
    document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
    if (this.paperDoll) this.paperDoll.stop();
    this.game.paused = false;
  }

  openObjectiveModal() {
    this.renderObjectiveList(this.el.objectiveList, true);
    this.openModal('objective-modal');
  }

  renderObjectiveList(container, closeOnPick = false) {
    if (!container) return;
    const list = this.game.getObjectivesList();
    const active = this.game.getActiveObjective();
    const main = list.filter(o => o.category === 'main');
    const side = list.filter(o => o.category !== 'main');

    const renderGroup = (title, items) => {
      if (!items.length) return '';
      let html = '<div class="obj-group-title">' + title + '</div>';
      for (const o of items) {
        const isActive = active && active.id === o.id;
        const lvTag = o.level === 'level2' ? 'L2' : o.level === 'level3' ? 'L3' : 'L1';
        html +=
          '<button class="obj-row ' + (isActive ? 'tracking ' : '') + (o.done ? 'done' : '') + '" data-obj-id="' + o.id + '">' +
            '<span class="obj-dot ' + (isActive ? 'active' : '') + '"></span>' +
            '<span class="obj-info">' +
              '<strong><span class="obj-lv-pill">' + lvTag + '</span> ' + o.title + '</strong>' +
              '<span>' + o.subtitle + (o.reward ? ' · <em>' + o.reward + '</em>' : '') + '</span>' +
            '</span>' +
            '<span class="obj-badge">' + (o.done ? 'Done' : (isActive ? 'Tracking' : (o.progress || 'Track'))) + '</span>' +
          '</button>';
      }
      return html;
    };

    container.innerHTML = renderGroup('Main Story Missions (Levels 1–3)', main) + renderGroup('Family & Frontier Side Missions', side);
    container.querySelectorAll('.obj-row').forEach(btn => {
      btn.addEventListener('click', () => {
        this.game.setActiveObjective(btn.dataset.objId);
        if (closeOnPick) {
          this.closeAllModals();
        } else {
          this.renderObjectiveList(container, false);
          this.renderMap();
        }
      });
    });
  }

  openNPCModal(npc) {
    this.el.npcPortrait.src = npc.portrait;
    this.el.npcRole.textContent = npc.role;
    this.el.npcName.textContent = npc.name;
    this.el.npcLine.textContent = '"' + npc.line + '"';
    this.renderNPCBody(npc);
    this.openModal('npc-modal');
  }

  renderNPCBody(npc) {
    const st = this.game.state;
    const body = this.el.npcBody;
    body.innerHTML = '';

    if (npc.action === 'forge') {
      const forgeIds = ['tempered_steel_blade', 'embersteel_blade', 'ironcrag_kite', 'cinderplate_mail'];
      const wrap = document.createElement('div');
      wrap.className = 'npc-grid';
      for (const id of forgeIds) {
        const it = GEAR_ITEMS[id];
        if (!it) continue;
        const can = st.gold >= (it.price || 0) && st.shards >= (it.shards || 0);
        const card = document.createElement('div');
        card.className = 'shop-card';
        card.innerHTML =
          '<h3>' + it.name + ' <span class="rar-tag rar-' + it.rarity + '">' + it.rarity + '</span></h3>' +
          '<p>' + (it.atk ? '+' + it.atk + ' ATK ' : '') + (it.def ? '+' + it.def + ' DEF ' : '') + (it.hp ? '+' + it.hp + ' HP' : '') + '</p>' +
          '<button class="btn-primary" ' + (can ? '' : 'disabled') + '>Forge (' + it.price + 'g · ' + it.shards + ' Shards)</button>';
        card.querySelector('button').addEventListener('click', () => {
          if (this.game.buyGearItem(id)) this.renderNPCBody(npc);
        });
        wrap.appendChild(card);
      }
      body.appendChild(wrap);
    } else if (npc.action === 'heal') {
      const stats = this.game.getHeroStats();
      const card = document.createElement('div');
      card.className = 'shop-card wide';
      card.innerHTML =
        '<h3>Apothecary Care &amp; Moonpetal Harvest (' + Math.min(4, st.collectedHerbs.length) + '/4)</h3>' +
        '<p>Restore HP to ' + stats.maxHp + ' and refill all ' + stats.maxFlasks + ' Healing Flasks for free.</p>' +
        '<button class="btn-primary" id="btn-do-heal">Rest &amp; Refill Flasks</button>';
      card.querySelector('#btn-do-heal').addEventListener('click', () => {
        this.game.healAtLeslie();
        this.closeAllModals();
      });
      body.appendChild(card);
    } else if (npc.action === 'bounty') {
      const list = document.createElement('div');
      list.className = 'bounty-list';
      for (const b of BOUNTIES) {
        const have = st.kills[b.targetType] || 0;
        const done = st.claimedBounties.includes(b.id);
        const ready = have >= b.need && !done;
        const row = document.createElement('div');
        row.className = 'bounty-row';
        row.innerHTML =
          '<div><strong>' + b.title + '</strong><span>' + b.desc + ' (' + Math.min(have, b.need) + '/' + b.need + ')</span></div>' +
          '<button class="' + (ready ? 'btn-primary' : 'btn-secondary') + '" ' + (ready ? '' : 'disabled') + '>' +
          (done ? 'Claimed' : 'Claim ' + b.gold + 'g') + '</button>';
        if (ready) {
          row.querySelector('button').addEventListener('click', () => {
            this.game.claimBounty(b.id);
            this.game.addXP(b.xp || 60);
            this.renderNPCBody(npc);
          });
        }
        list.appendChild(row);
      }
      body.appendChild(list);
    } else if (npc.action === 'vault') {
      const vaultIds = ['trailrunner_boots', 'hearthfire_talisman', 'ironplate_helm', 'supply_ember_tonic'];
      const wrap = document.createElement('div');
      wrap.className = 'npc-grid';
      for (const id of vaultIds) {
        const it = GEAR_ITEMS[id];
        if (!it) continue;
        const can = st.gold >= (it.price || 0) && st.shards >= (it.shards || 0);
        const card = document.createElement('div');
        card.className = 'shop-card';
        card.innerHTML =
          '<h3>' + it.name + ' <span class="rar-tag rar-' + it.rarity + '">' + it.rarity + '</span></h3>' +
          '<p>' + it.desc + '</p>' +
          '<button class="btn-primary" ' + (can ? '' : 'disabled') + '>Buy (' + it.price + 'g' + (it.shards ? ' · ' + it.shards + ' Shards' : '') + ')</button>';
        card.querySelector('button').addEventListener('click', () => {
          if (this.game.buyGearItem(id)) this.renderNPCBody(npc);
        });
        wrap.appendChild(card);
      }
      body.appendChild(wrap);
    } else if (npc.action === 'arena') {
      const card = document.createElement('div');
      card.className = 'shop-card wide';
      card.innerHTML =
        '<h3>Sparring Ring Challenge</h3>' +
        '<p>' + (st.travisBeaten ? 'Champion Sunblade earned! Rematch Travis anytime for +40 Gold &amp; XP.' : 'Defeat Travis in the East Village Ring to win the Mythical Champion Sunblade (48 ATK)!') + '</p>' +
        '<button class="btn-primary" id="btn-start-spar">Step Into the Ring</button>';
      card.querySelector('#btn-start-spar').addEventListener('click', () => {
        this.closeAllModals();
        this.game.beginTravisSpar();
      });
      body.appendChild(card);
    } else if (npc.action === 'beacon') {
      const card = document.createElement('div');
      card.className = 'shop-card wide';
      const carrying = st.carriedRelics.length;
      card.innerHTML =
        '<h3>Great Beacon (' + st.relitRelics.length + '/3 Relics Lit)</h3>' +
        '<p>' + (carrying ? 'You are carrying ' + carrying + ' Ember Relic(s)! Relight the Beacon now.' : 'Recover The Hearthstone, Quarry Brand, and Cinder Crown — or step through the Realm Gate to Blackfen Marsh (L2).') + '</p>' +
        '<button class="btn-primary" id="btn-beacon-act" ' + (carrying ? '' : 'disabled') + '>Relight the Great Beacon</button>';
      card.querySelector('#btn-beacon-act').addEventListener('click', () => {
        this.closeAllModals();
        this.game.relightBeacon();
      });
      body.appendChild(card);
    }
  }

  openMap() {
    const lvlCfg = getLevelConfig(this.game.state.currentLevel || 'level1');
    if (this.el.mapRealmTitle) this.el.mapRealmTitle.textContent = lvlCfg.name + ' Map';

    // Render 3-Level Realm Switcher buttons
    if (this.el.mapLevelBar) {
      this.el.mapLevelBar.innerHTML = '';
      for (const lv of LEVELS) {
        const active = lv.id === lvlCfg.id;
        const b = document.createElement('button');
        b.className = 'level-pill-btn' + (active ? ' active' : '');
        b.dataset.levelId = lv.id;
        b.innerHTML = '<strong>L' + lv.num + '</strong><span>' + lv.name.split(' ')[0] + '</span>';
        b.addEventListener('click', () => {
          if (lv.id !== this.game.state.currentLevel) this.game.switchLevel(lv.id);
        });
        this.el.mapLevelBar.appendChild(b);
      }
    }

    const h = this.game.entities.hero;
    if (h) {
      const mp = worldToMap(h.x, h.z);
      this.mapView.cx = mp.x;
      this.mapView.cy = mp.y;
    }
    this.mapView.zoom = 1.15;

    const list = this.el.mapTravelList;
    list.innerHTML = '';
    for (const reg of lvlCfg.regions) {
      const btn = document.createElement('button');
      btn.className = 'travel-btn';
      btn.innerHTML = '<strong>' + reg.name + '</strong><span>' + reg.subtitle + '</span>';
      btn.addEventListener('click', () => {
        this.closeAllModals();
        this.game.fastTravel(reg.id);
      });
      list.appendChild(btn);
    }
    this.renderObjectiveList(this.el.mapObjList, false);
    this.setMapSideTab('travel');
    this.openModal('map-modal');
    this.renderMap();
  }

  renderMap() {
    this.mapRenderer.renderWorldMap(this.el.mapCanvas, this.game, this.mapView);
    if (this.el.mapZoomLabel) this.el.mapZoomLabel.textContent = this.mapView.zoom.toFixed(1) + '×';
  }

  // === DIABLO-STYLE PAPER-DOLL & TABBED BAG ===
  async openGear() {
    this.openModal('gear-modal');
    this.renderGearModal();
    if (!this.paperDoll && this.el.paperdollCanvas) {
      this.paperDoll = new PaperDollPreview(this.el.paperdollCanvas, this.game.loader);
    }
    if (this.paperDoll && !this.paperDoll.ready && this.game.entities.heroGltf) {
      await this.paperDoll.init(this.game.entities.heroGltf, this.game.entities.swordGltf);
    }
    if (this.paperDoll && this.paperDoll.ready) {
      this.paperDoll.syncGear(this.game.state.equipped, this.game.state.activeWeaponSlot);
      this.paperDoll.start();
    }
  }

  _getFilteredBagEntries() {
    const bag = this.game.state.bag || [];
    const entries = [];
    if (this.bagTab === 'relics') {
      const relIds = [...new Set([...this.game.state.carriedRelics, ...this.game.state.relitRelics])];
      for (const r of relIds) {
        const key = 'relic_' + r;
        if (GEAR_ITEMS[key]) entries.push({ bagIdx: -1, itemId: key, item: GEAR_ITEMS[key] });
      }
      bag.forEach((id, idx) => {
        const it = GEAR_ITEMS[id];
        if (it && it.tab === 'relics') entries.push({ bagIdx: idx, itemId: id, item: it });
      });
      return entries;
    }
    bag.forEach((id, idx) => {
      const it = GEAR_ITEMS[id];
      if (!it) return;
      if (this.bagTab === 'gear' && it.tab === 'gear') entries.push({ bagIdx: idx, itemId: id, item: it });
      if (this.bagTab === 'supplies' && it.tab === 'supplies') entries.push({ bagIdx: idx, itemId: id, item: it });
    });
    return entries;
  }

  _getEquippedForItem(it) {
    if (!it) return null;
    const eq = this.game.state.equipped || {};
    if (it.slot === 'weapon') {
      const key = this.game.state.activeWeaponSlot === 2 ? 'weapon2' : 'weapon';
      return eq[key] ? GEAR_ITEMS[eq[key]] : null;
    }
    if (it.slot === 'ring') {
      return eq.ring1 ? GEAR_ITEMS[eq.ring1] : (eq.ring2 ? GEAR_ITEMS[eq.ring2] : null);
    }
    return eq[it.slot] ? GEAR_ITEMS[eq[it.slot]] : null;
  }

  renderGearModal() {
    const st = this.game.state;
    const stats = this.game.getHeroStats();

    // Update currencies & hero stats
    if (this.el.gearGold) this.el.gearGold.textContent = st.gold + 'g';
    if (this.el.gearShards) this.el.gearShards.textContent = st.shards + '✦';
    if (this.el.dollHeroLv) this.el.dollHeroLv.textContent = 'LV ' + stats.level;
    if (this.el.dollXpFill) {
      this.el.dollXpFill.style.width = Math.max(0, Math.min(100, (stats.xpInLevel / Math.max(1, stats.xpNeed)) * 100)) + '%';
    }
    if (this.el.statAtk) this.el.statAtk.textContent = stats.dmg;
    if (this.el.statDef) this.el.statDef.textContent = stats.def;
    if (this.el.statHp) this.el.statHp.textContent = stats.maxHp;
    if (this.el.statCrit) this.el.statCrit.textContent = stats.critPct + '%';

    // 1. Render 20-cell Tabbed Bag Grid (5 cols x 4 rows)
    const entries = this._getFilteredBagEntries();
    this.el.bagGrid.innerHTML = '';
    for (let cell = 0; cell < 20; cell++) {
      const ent = entries[cell];
      const div = document.createElement('div');
      div.className = 'bag-cell' + (ent ? ' filled rar-border-' + ent.item.rarity : ' empty');
      if (ent) {
        if (this.selectedBagIdx === ent.bagIdx && ent.bagIdx >= 0) div.classList.add('selected');
        const worn = this._getEquippedForItem(ent.item);
        const isUp = ent.item.tab === 'gear' && itemPower(ent.item) > itemPower(worn);
        div.innerHTML =
          '<span class="cell-icon rar-text-' + ent.item.rarity + '">' + (ICON_SVG[ent.item.icon] || ICON_SVG.sword) + '</span>' +
          '<span class="cell-name">' + ent.item.name.split(' ')[0] + '</span>' +
          (isUp ? '<span class="up-arrow" title="Upgrade">▲</span>' : '');
        div.dataset.bagIdx = String(ent.bagIdx);
        div.dataset.itemSlot = ent.item.slot;

        // Tap to select + VS WORN compare; Drag to equip onto Paper-Doll slot!
        div.addEventListener('pointerdown', (e) => {
          if (ent.bagIdx < 0) {
            this._showVsWorn(ent.item, -1);
            return;
          }
          this.selectedBagIdx = ent.bagIdx;
          this.el.bagGrid.querySelectorAll('.bag-cell').forEach(c => c.classList.toggle('selected', c === div));
          this._showVsWorn(ent.item, ent.bagIdx);

          if (ent.item.tab === 'gear') {
            this._startBagDrag(e, ent);
          }
        });
      }
      this.el.bagGrid.appendChild(div);
    }

    // Refresh VS WORN bar for currently selected item
    if (this.selectedBagIdx !== null && st.bag[this.selectedBagIdx]) {
      this._showVsWorn(GEAR_ITEMS[st.bag[this.selectedBagIdx]], this.selectedBagIdx);
    } else if (entries[0]) {
      this.selectedBagIdx = entries[0].bagIdx >= 0 ? entries[0].bagIdx : null;
      this._showVsWorn(entries[0].item, entries[0].bagIdx);
    } else {
      this.el.vsName.textContent = 'Bag tab empty';
      this.el.vsDiff.textContent = 'Open chests, finish missions, or visit Ed & Charli for gear';
      this.el.btnBagEquip.classList.add('hidden');
    }

    // 2. Render 10 Diablo Paper-Doll Equipment Slots (5 left, 5 right)
    const renderCol = (container, colName) => {
      container.innerHTML = '';
      for (const s of EQUIP_SLOTS.filter(x => x.col === colName)) {
        const key = (s.id === 'weapon' && st.activeWeaponSlot === 2) ? 'weapon2' : s.id;
        const eqId = st.equipped[key];
        const eqItem = eqId ? GEAR_ITEMS[eqId] : null;
        const slotEl = document.createElement('div');
        slotEl.className = 'doll-slot' + (eqItem ? ' equipped rar-border-' + eqItem.rarity : '');
        slotEl.dataset.slotId = s.id;
        slotEl.dataset.accepts = s.accepts || s.id;

        let swapHtml = '';
        if (s.hasSwap) {
          swapHtml =
            '<div class="weapon-swap-tabs">' +
              '<button class="wswap-btn' + (st.activeWeaponSlot === 1 ? ' active' : '') + '" data-wslot="1">I</button>' +
              '<button class="wswap-btn' + (st.activeWeaponSlot === 2 ? ' active' : '') + '" data-wslot="2">II</button>' +
            '</div>';
        }

        slotEl.innerHTML =
          swapHtml +
          '<span class="slot-icon ' + (eqItem ? 'rar-text-' + eqItem.rarity : 'dim') + '">' + (ICON_SVG[eqItem ? eqItem.icon : s.icon] || ICON_SVG.sword) + '</span>' +
          '<div class="slot-meta"><span class="slot-lbl">' + s.label + '</span><strong class="slot-val">' + (eqItem ? eqItem.name : 'Empty') + '</strong></div>';

        slotEl.querySelectorAll('.wswap-btn').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.game.switchWeaponSlot(Number(btn.dataset.wslot));
          });
        });

        slotEl.addEventListener('click', () => {
          if (eqItem) {
            this.el.vsName.innerHTML = '<span class="rar-text-' + eqItem.rarity + '">' + eqItem.name + '</span> <small>(Equipped · ' + s.label + ')</small>';
            this.el.vsDiff.textContent = eqItem.desc;
            this.el.btnBagEquip.classList.add('hidden');
          }
        });

        container.appendChild(slotEl);
      }
    };
    renderCol(this.el.dollColLeft, 'left');
    renderCol(this.el.dollColRight, 'right');

    // Sync live 3D Ash Paper-Doll preview immediately!
    if (this.paperDoll && this.paperDoll.ready) {
      this.paperDoll.syncGear(st.equipped, st.activeWeaponSlot);
    }
  }

  _showVsWorn(it, bagIdx) {
    if (!it) return;
    const rar = RARITY_META[it.rarity] || RARITY_META.standard;
    this.el.vsName.innerHTML = '<span style="color:' + rar.color + '">' + it.name + '</span> <small>(' + rar.label + ')</small>';
    if (it.tab === 'gear') {
      const worn = this._getEquippedForItem(it);
      const dAtk  = (it.atk || 0) - (worn?.atk || 0);
      const dDef  = (it.def || 0) - (worn?.def || 0);
      const dHp   = (it.hp  || 0) - (worn?.hp  || 0);
      const dCrit = (it.crit || 0) - (worn?.crit || 0);
      const fmt = (v, lbl) => v === 0 ? '' : '<span class="' + (v > 0 ? 'diff-pos' : 'diff-neg') + '">' + (v > 0 ? '+' : '') + v + ' ' + lbl + '</span>';
      const diffs = [fmt(dAtk, 'ATK'), fmt(dDef, 'DEF'), fmt(dHp, 'HP'), fmt(dCrit, '% CRIT')].filter(Boolean).join(' · ');
      this.el.vsDiff.innerHTML = 'VS WORN (' + (worn ? worn.name : 'Empty') + '): ' + (diffs || 'Same stats');
      this.el.btnBagEquip.textContent = 'Equip';
      this.el.btnBagEquip.classList.toggle('hidden', bagIdx < 0);
    } else if (it.tab === 'supplies') {
      this.el.vsDiff.textContent = it.desc;
      this.el.btnBagEquip.textContent = 'Use';
      this.el.btnBagEquip.classList.toggle('hidden', bagIdx < 0);
    } else {
      this.el.vsDiff.textContent = it.desc;
      this.el.btnBagEquip.classList.add('hidden');
    }
  }

  _startBagDrag(e, ent) {
    const startX = e.clientX, startY = e.clientY;
    let ghost = null;
    const targetSlots = [...document.querySelectorAll('.doll-slot')].filter(s => s.dataset.accepts === ent.item.slot);

    const onMove = (ev) => {
      if (!ghost && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) {
        ghost = document.createElement('div');
        ghost.className = 'drag-ghost rar-border-' + ent.item.rarity;
        ghost.innerHTML = (ICON_SVG[ent.item.icon] || ICON_SVG.sword) + '<span>' + ent.item.name + '</span>';
        document.body.appendChild(ghost);
        targetSlots.forEach(s => s.classList.add('drop-valid'));
      }
      if (ghost) {
        ghost.style.left = ev.clientX + 'px';
        ghost.style.top = ev.clientY + 'px';
      }
    };

    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      targetSlots.forEach(s => s.classList.remove('drop-valid'));
      if (ghost) {
        ghost.remove();
        const elAt = document.elementFromPoint(ev.clientX, ev.clientY);
        const dropSlot = elAt ? elAt.closest('.doll-slot') : null;
        if (dropSlot && dropSlot.dataset.accepts === ent.item.slot) {
          this.game.equipItem(ent.bagIdx, dropSlot.dataset.slotId);
        }
      }
    };
    const onCancel = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      targetSlots.forEach(s => s.classList.remove('drop-valid'));
      if (ghost) { ghost.remove(); ghost = null; }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  }
}
