import {
  REGIONS, RELICS, WEAPON_TIERS, ARMOR_TIERS, VAULT_ITEMS, BOUNTIES, DIFFICULTIES,
} from './config.js';
import { PaintedMapRenderer, MAP_SIZE, worldToMap } from './mapRenderer.js';

export class UIController {
  constructor(game) {
    this.game = game;
    this.stick = { active: false, pointerId: null, originX: 0, originY: 0, dx: 0, dy: 0 };
    this.toastTimer = null;
    this.mapRenderer = new PaintedMapRenderer();
    this.mapView = { zoom: 1.0, cx: MAP_SIZE / 2, cy: MAP_SIZE / 2, fitScale: 1, waystoneHits: [] };
    this.mapSideTab = 'travel';
    this._minimapAccum = 0;
    this.bindDOM();
  }

  bindDOM() {
    this.el = {
      titleScreen: document.getElementById('title-screen'),
      loadingScreen: document.getElementById('loading-screen'),
      loadingFill: document.getElementById('loading-fill'),
      loadingSub: document.getElementById('loading-sub'),
      hud: document.getElementById('hud'),
      hpText: document.getElementById('hp-text'),
      hpFill: document.getElementById('hp-fill'),
      goldNum: document.getElementById('gold-num'),
      shardNum: document.getElementById('shard-num'),
      relicNum: document.getElementById('relic-num'),
      relicPips: [0, 1, 2].map(i => document.getElementById('relic-pip-' + i)),
      regionPill: document.getElementById('region-pill'),
      objectivePill: document.getElementById('objective-pill'),
      objectiveText: document.getElementById('objective-text'),
      minimapBtn: document.getElementById('minimap-btn'),
      minimapCanvas: document.getElementById('minimap-canvas'),
      bossBar: document.getElementById('boss-bar'),
      bossName: document.getElementById('boss-name'),
      bossHpText: document.getElementById('boss-hp-text'),
      bossHpFill: document.getElementById('boss-hp-fill'),
      fxLayer: document.getElementById('fx-layer'),
      toast: document.getElementById('toast'),
      stickZone: document.getElementById('stick-zone'),
      stickBase: document.getElementById('stick-base'),
      stickKnob: document.getElementById('stick-knob'),
      btnAttack: document.getElementById('btn-attack'),
      btnRoll: document.getElementById('btn-roll'),
      rollCd: document.getElementById('roll-cd'),
      btnInteract: document.getElementById('btn-interact'),
      interactLabel: document.getElementById('interact-label'),
      btnFlask: document.getElementById('btn-flask'),
      flaskCount: document.getElementById('flask-count'),
      btnContinue: document.getElementById('btn-continue'),
      btnNewGame: document.getElementById('btn-new-game'),
      npcModal: document.getElementById('npc-modal'),
      npcPortrait: document.getElementById('npc-portrait'),
      npcRole: document.getElementById('npc-role'),
      npcName: document.getElementById('npc-name'),
      npcLine: document.getElementById('npc-line'),
      npcBody: document.getElementById('npc-body'),
      objectiveModal: document.getElementById('objective-modal'),
      objectiveList: document.getElementById('objective-list'),
      mapModal: document.getElementById('map-modal'),
      mapCanvas: document.getElementById('map-canvas'),
      mapTravelList: document.getElementById('map-travel-list'),
      mapObjList: document.getElementById('map-obj-list'),
      mapZoomLabel: document.getElementById('map-zoom-label'),
      mapTabTravel: document.getElementById('map-tab-travel'),
      mapTabObjectives: document.getElementById('map-tab-objectives'),
      gearModal: document.getElementById('gear-modal'),
      gearContent: document.getElementById('gear-content'),
      pauseModal: document.getElementById('pause-modal'),
      victoryModal: document.getElementById('victory-modal'),
    };

    document.querySelectorAll('.diff-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const diff = btn.dataset.diff;
        this.game.setDifficulty(diff);
        this.syncDifficultyButtons(diff);
      });
    });

    this.el.btnNewGame.addEventListener('click', () => this.game.startGame(true));
    this.el.btnContinue.addEventListener('click', () => this.game.startGame(false));

    // Top HUD & Minimap & Objective Picker buttons
    document.getElementById('btn-map').addEventListener('click', () => this.openMap());
    this.el.minimapBtn.addEventListener('click', () => this.openMap());
    this.el.objectivePill.addEventListener('click', () => this.openObjectives());
    document.getElementById('btn-gear').addEventListener('click', () => this.openGear());
    document.getElementById('btn-pause').addEventListener('click', () => this.openModal('pause-modal'));
    document.getElementById('btn-resume-play').addEventListener('click', () => this.closeAllModals());
    document.getElementById('btn-return-hub').addEventListener('click', () => {
      this.closeAllModals();
      this.game.fastTravel('outpost');
    });
    const btnMute = document.getElementById('btn-mute');
    if (btnMute) {
      btnMute.addEventListener('click', () => {
        this.game.audio.muted = !this.game.audio.muted;
        btnMute.textContent = 'Sound: ' + (this.game.audio.muted ? 'OFF' : 'ON');
      });
    }
    document.getElementById('btn-reset-save').addEventListener('click', () => {
      this.game.resetSave();
      this.closeAllModals();
    });
    document.getElementById('btn-keep-playing').addEventListener('click', () => this.closeAllModals());

    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => this.closeModal(btn.dataset.close));
    });

    // World Map Zoom, Center, Pan, Pinch & Tabs
    document.getElementById('btn-map-zoom-in').addEventListener('click', () => this.setMapZoom(this.mapView.zoom + 0.45));
    document.getElementById('btn-map-zoom-out').addEventListener('click', () => this.setMapZoom(this.mapView.zoom - 0.45));
    document.getElementById('btn-map-center').addEventListener('click', () => this.centerMapOnHero());
    this.el.mapTabTravel.addEventListener('click', () => this.setMapSideTab('travel'));
    this.el.mapTabObjectives.addEventListener('click', () => this.setMapSideTab('objectives'));
    this.bindMapInteractions();

    // Action Cluster Buttons (pointerdown for zero-latency mobile tap!)
    const bindAction = (el, fn) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        fn();
      });
    };
    bindAction(this.el.btnAttack, () => this.game.triggerAttack());
    bindAction(this.el.btnRoll, () => this.game.triggerRoll());
    bindAction(this.el.btnInteract, () => this.game.triggerInteract());
    bindAction(this.el.btnFlask, () => this.game.useFlask());

    // Dynamic Floating Thumbstick
    const zone = this.el.stickZone;
    const maxR = 42;
    zone.addEventListener('pointerdown', (e) => {
      if (this.stick.active) return;
      e.preventDefault();
      e.stopPropagation();
      zone.setPointerCapture(e.pointerId);
      const rect = zone.getBoundingClientRect();
      this.stick.active = true;
      this.stick.pointerId = e.pointerId;
      this.stick.originX = e.clientX;
      this.stick.originY = e.clientY;
      this.stick.dx = 0;
      this.stick.dy = 0;
      this.el.stickBase.style.left = (e.clientX - rect.left - 55) + 'px';
      this.el.stickBase.style.top = (e.clientY - rect.top - 55) + 'px';
      this.el.stickBase.style.bottom = 'auto';
      this.el.stickBase.style.opacity = '0.92';
      this.el.stickKnob.style.transform = 'translate(-50%, -50%)';
    });
    zone.addEventListener('pointermove', (e) => {
      if (!this.stick.active || e.pointerId !== this.stick.pointerId) return;
      e.preventDefault();
      const ox = e.clientX - this.stick.originX;
      const oy = e.clientY - this.stick.originY;
      const d = Math.hypot(ox, oy);
      const cl = Math.min(d, maxR);
      const ang = Math.atan2(oy, ox);
      const kx = Math.cos(ang) * cl;
      const ky = Math.sin(ang) * cl;
      this.stick.dx = kx / maxR;
      this.stick.dy = ky / maxR;
      this.el.stickKnob.style.transform = 'translate(calc(-50% + ' + kx + 'px), calc(-50% + ' + ky + 'px))';
    });
    const endStick = (e) => {
      if (!this.stick.active || e.pointerId !== this.stick.pointerId) return;
      this.stick.active = false;
      this.stick.pointerId = null;
      this.stick.dx = 0;
      this.stick.dy = 0;
      this.el.stickBase.style.opacity = '0.52';
      this.el.stickKnob.style.transform = 'translate(-50%, -50%)';
    };
    zone.addEventListener('pointerup', endStick);
    zone.addEventListener('pointercancel', endStick);
  }

  bindMapInteractions() {
    const c = this.el.mapCanvas;
    const activePointers = new Map();
    let dragStart = null;
    let movedDist = 0;
    let pinchStartDist = 0;
    let pinchStartZoom = 1.0;

    c.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      c.setPointerCapture(e.pointerId);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        dragStart = { x: e.clientX, y: e.clientY, cx: this.mapView.cx, cy: this.mapView.cy };
        movedDist = 0;
      } else if (activePointers.size === 2) {
        const pts = [...activePointers.values()];
        pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStartZoom = this.mapView.zoom;
        dragStart = null;
      }
    });

    c.addEventListener('pointermove', (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2 && pinchStartDist > 10) {
        const pts = [...activePointers.values()];
        const curDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.setMapZoom(pinchStartZoom * (curDist / pinchStartDist));
      } else if (activePointers.size === 1 && dragStart) {
        const rect = c.getBoundingClientRect();
        const scaleX = c.width / Math.max(1, rect.width);
        const scaleY = c.height / Math.max(1, rect.height);
        const dxPx = (e.clientX - dragStart.x) * scaleX;
        const dyPx = (e.clientY - dragStart.y) * scaleY;
        movedDist = Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y);
        const fit = this.mapView.fitScale || 1;
        this.mapView.cx = dragStart.cx - dxPx / fit;
        this.mapView.cy = dragStart.cy - dyPx / fit;
        this.renderMap();
      }
    });

    const endPtr = (e) => {
      const wasTap = activePointers.size === 1 && movedDist < 10;
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) pinchStartDist = 0;
      if (activePointers.size === 0) dragStart = null;
      if (wasTap) {
        const rect = c.getBoundingClientRect();
        const mx = (e.clientX - rect.left) * (c.width / Math.max(1, rect.width));
        const my = (e.clientY - rect.top) * (c.height / Math.max(1, rect.height));
        for (const ws of this.mapView.waystoneHits) {
          if (ws.unlocked && Math.hypot(mx - ws.x, my - ws.y) <= ws.r) {
            this.closeAllModals();
            this.game.fastTravel(ws.regionId);
            return;
          }
        }
      }
    };
    c.addEventListener('pointerup', endPtr);
    c.addEventListener('pointercancel', endPtr);

    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.28 : -0.28;
      this.setMapZoom(this.mapView.zoom + step);
    }, { passive: false });
  }

  setMapZoom(z) {
    this.mapView.zoom = Math.max(1.0, Math.min(3.2, +z.toFixed(2)));
    if (this.el.mapZoomLabel) {
      this.el.mapZoomLabel.textContent = this.mapView.zoom.toFixed(1) + '×';
    }
    this.renderMap();
  }

  centerMapOnHero() {
    const h = this.game.entities.hero;
    if (h) {
      const mp = worldToMap(h.x, h.z);
      this.mapView.cx = mp.x;
      this.mapView.cy = mp.y;
    }
    if (this.mapView.zoom < 1.6) this.mapView.zoom = 1.8;
    if (this.el.mapZoomLabel) this.el.mapZoomLabel.textContent = this.mapView.zoom.toFixed(1) + '×';
    this.renderMap();
  }

  setMapSideTab(tab) {
    this.mapSideTab = tab;
    this.el.mapTabTravel.classList.toggle('active', tab === 'travel');
    this.el.mapTabObjectives.classList.toggle('active', tab === 'objectives');
    this.el.mapTravelList.classList.toggle('hidden', tab !== 'travel');
    this.el.mapObjList.classList.toggle('hidden', tab !== 'objectives');
  }

  setHasSave(has) {
    this.el.btnContinue.classList.toggle('hidden', !has);
  }

  syncDifficultyButtons(diff) {
    document.querySelectorAll('.diff-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.diff === diff);
    });
  }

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
    this.el.goldNum.textContent = state.gold;
    this.el.shardNum.textContent = state.shards;
    const lit = state.relitRelics.length;
    this.el.relicNum.textContent = lit + '/3';
    this.el.relicPips.forEach((p, i) => p.classList.toggle('lit', i < lit));
    this.el.regionPill.textContent = regionName;
    if (this.el.objectiveText) this.el.objectiveText.textContent = objectiveText;
    this.el.flaskCount.textContent = state.flasks;
    this.el.rollCd.style.transform = 'scaleY(' + Math.max(0, Math.min(1, rollCdFrac)).toFixed(3) + ')';

    if (interactTarget) {
      this.el.btnInteract.classList.remove('dimmed');
      this.el.interactLabel.textContent = interactTarget.label;
    } else {
      this.el.btnInteract.classList.add('dimmed');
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

  updateMinimap(force = false, dt = 0.05) {
    this._minimapAccum += dt;
    if (!force && this._minimapAccum < 0.05) return;
    this._minimapAccum = 0;
    this.mapRenderer.renderMinimap(this.el.minimapCanvas, this.game);
  }

  spawnFloatingText(screenX, screenY, text, kind = 'dmg') {
    const d = document.createElement('div');
    d.className = 'float-txt ' + kind;
    d.textContent = text;
    d.style.left = screenX + 'px';
    d.style.top = screenY + 'px';
    this.el.fxLayer.appendChild(d);
    setTimeout(() => d.remove(), 860);
  }

  showToast(msg) {
    this.el.toast.textContent = msg;
    this.el.toast.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.el.toast.classList.add('hidden'), 2600);
  }

  isModalOpen() {
    return !this.el.npcModal.classList.contains('hidden') ||
      !this.el.objectiveModal.classList.contains('hidden') ||
      !this.el.mapModal.classList.contains('hidden') ||
      !this.el.gearModal.classList.contains('hidden') ||
      !this.el.pauseModal.classList.contains('hidden') ||
      !this.el.victoryModal.classList.contains('hidden');
  }

  openModal(id) {
    this.closeAllModals();
    document.getElementById(id).classList.remove('hidden');
  }

  closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  }

  closeAllModals() {
    [this.el.npcModal, this.el.objectiveModal, this.el.mapModal, this.el.gearModal, this.el.pauseModal, this.el.victoryModal]
      .forEach(m => m && m.classList.add('hidden'));
  }

  openObjectives() {
    const list = this.el.objectiveList;
    const objs = this.game.getObjectivesList();
    const active = this.game.getActiveObjective();
    list.innerHTML = '';
    for (const o of objs) {
      const isActive = active && active.id === o.id;
      const btn = document.createElement('button');
      btn.className = 'obj-item' + (isActive ? ' active' : '') + (o.done ? ' done' : '');
      btn.dataset.objId = o.id;
      const badge = isActive ? 'Tracked' : (o.done ? 'Done' : (o.category === 'main' ? 'Main' : 'Side'));
      btn.innerHTML = '<div class="obj-item-top"><strong>' + o.title + '</strong><span class="obj-badge">' + badge + '</span></div><span>' + o.subtitle + '</span>';
      btn.onclick = () => {
        this.game.setActiveObjective(o.id);
        this.closeAllModals();
        this.updateMinimap(true);
      };
      list.appendChild(btn);
    }
    this.openModal('objective-modal');
  }

  openNPCModal(npc) {
    const st = this.game.state;
    const beaconLvl = st.relitRelics.length;
    this.el.npcPortrait.src = npc.portrait;
    this.el.npcPortrait.alt = npc.name;
    this.el.npcRole.textContent = npc.role;
    this.el.npcName.textContent = npc.name;
    this.el.npcLine.textContent = '"' + npc.line + '"';
    const body = this.el.npcBody;
    body.innerHTML = '';

    if (npc.action === 'forge') {
      const nextW = WEAPON_TIERS[st.weaponTier + 1];
      const curW = WEAPON_TIERS[st.weaponTier] || WEAPON_TIERS[0];
      const wRow = document.createElement('div');
      wRow.className = 'shop-row';
      if (nextW && !nextW.arenaReward) {
        const locked = beaconLvl < nextW.reqBeacon;
        const canAfford = !locked && st.gold >= nextW.gold && st.shards >= nextW.shards;
        wRow.innerHTML = '<div class="shop-info"><h4>Weapon: ' + nextW.name + '</h4><p>Current: ' + curW.name + ' → <strong>' + nextW.dmg + ' DMG</strong> · Cost: ' + nextW.gold + ' Gold, ' + nextW.shards + ' Shard' + (nextW.shards > 1 ? 's' : '') + (locked ? ' · Needs Beacon ' + nextW.reqBeacon + '/3' : '') + '</p></div>';
        const btn = document.createElement('button');
        btn.className = 'shop-btn';
        btn.textContent = locked ? 'Locked' : 'Upgrade';
        btn.disabled = !canAfford;
        btn.onclick = () => { this.game.upgradeWeapon(); this.openNPCModal(npc); };
        wRow.appendChild(btn);
      } else {
        wRow.innerHTML = '<div class="shop-info"><h4>' + curW.name + ' (' + curW.dmg + ' DMG)</h4><p>Ed\'s finest forge work is already in your hands!</p></div>';
      }
      body.appendChild(wRow);

      const nextA = ARMOR_TIERS[st.armorTier + 1];
      const curA = ARMOR_TIERS[st.armorTier] || ARMOR_TIERS[0];
      const aRow = document.createElement('div');
      aRow.className = 'shop-row';
      if (nextA) {
        const locked = beaconLvl < nextA.reqBeacon;
        const canAfford = !locked && st.gold >= nextA.gold && st.shards >= nextA.shards;
        aRow.innerHTML = '<div class="shop-info"><h4>Armor: ' + nextA.name + '</h4><p>Current: ' + curA.name + ' → <strong>' + nextA.maxHp + ' HP / +' + nextA.def + ' DEF</strong> · Cost: ' + nextA.gold + ' Gold, ' + nextA.shards + ' Shard' + (nextA.shards > 1 ? 's' : '') + (locked ? ' · Needs Beacon ' + nextA.reqBeacon + '/3' : '') + '</p></div>';
        const btn = document.createElement('button');
        btn.className = 'shop-btn';
        btn.textContent = locked ? 'Locked' : 'Upgrade';
        btn.disabled = !canAfford;
        btn.onclick = () => { this.game.upgradeArmor(); this.openNPCModal(npc); };
        aRow.appendChild(btn);
      } else {
        aRow.innerHTML = '<div class="shop-info"><h4>' + curA.name + ' (' + curA.maxHp + ' HP)</h4><p>Maximum armor tier forged!</p></div>';
      }
      body.appendChild(aRow);
    }

    if (npc.action === 'heal' || npc.action === 'healer') {
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = '<div class="shop-info"><h4>Hearth Rest &amp; Flask Refill</h4><p>Restores full HP and refills all Healing Flasks for free.</p></div>';
      const btn = document.createElement('button');
      btn.className = 'shop-btn';
      btn.textContent = 'Heal & Refill';
      btn.onclick = () => { this.game.fullHealFromLeslie(); this.closeAllModals(); };
      row.appendChild(btn);
      body.appendChild(row);
    }

    if (npc.action === 'bounty' || npc.action === 'bounties') {
      this.game.unlockScoutMap();
      for (const b of BOUNTIES) {
        const prog = (st.kills && st.kills[b.targetType]) || 0;
        const claimed = st.claimedBounties.includes(b.id);
        const done = prog >= b.need;
        const row = document.createElement('div');
        row.className = 'shop-row';
        row.innerHTML = '<div class="shop-info"><h4>' + b.title + ' (' + Math.min(prog, b.need) + '/' + b.need + ')</h4><p>' + b.desc + ' · Reward: ' + b.gold + ' Gold + ' + b.shards + ' Shard' + (b.shards > 1 ? 's' : '') + '</p></div>';
        const btn = document.createElement('button');
        btn.className = 'shop-btn';
        if (claimed) { btn.textContent = 'Claimed'; btn.disabled = true; }
        else if (done) { btn.textContent = 'Claim Reward'; btn.onclick = () => { this.game.claimBounty(b.id); this.openNPCModal(npc); }; }
        else { btn.textContent = 'Active'; btn.disabled = true; }
        row.appendChild(btn);
        body.appendChild(row);
      }
    }

    if (npc.action === 'vault') {
      for (const item of VAULT_ITEMS) {
        const owned = st.ownedItems.includes(item.id);
        const locked = beaconLvl < item.reqBeacon;
        const row = document.createElement('div');
        row.className = 'shop-row';
        row.innerHTML = '<div class="shop-info"><h4>' + item.name + '</h4><p>' + item.desc + ' · ' + item.gold + ' Gold' + (locked ? ' · Needs Beacon ' + item.reqBeacon + '/3' : '') + '</p></div>';
        const btn = document.createElement('button');
        btn.className = 'shop-btn';
        if (owned) { btn.textContent = 'Owned'; btn.disabled = true; }
        else if (locked) { btn.textContent = 'Locked'; btn.disabled = true; }
        else { btn.textContent = 'Buy'; btn.disabled = st.gold < item.gold; btn.onclick = () => { this.game.buyVaultItem(item.id); this.openNPCModal(npc); }; }
        row.appendChild(btn);
        body.appendChild(row);
      }
    }

    if (npc.action === 'arena') {
      const row = document.createElement('div');
      row.className = 'shop-row';
      const wonBefore = st.travisBeaten;
      row.innerHTML = '<div class="shop-info"><h4>1-on-1 Sparring Match</h4><p>' + (wonBefore ? 'Rematch Travis anytime for +40 Gold!' : 'Roll through Travis\'s swings to win the Champion Sunblade (62 DMG) + 40 Gold!') + '</p></div>';
      const btn = document.createElement('button');
      btn.className = 'shop-btn';
      btn.textContent = 'Start Spar!';
      btn.onclick = () => { this.closeAllModals(); this.game.beginTravisSpar(); };
      row.appendChild(btn);
      body.appendChild(row);
    }

    if (npc.action === 'beacon') {
      const carried = st.carriedRelics;
      const row = document.createElement('div');
      row.className = 'shop-row';
      if (carried.length > 0) {
        row.innerHTML = '<div class="shop-info"><h4>Relight the Great Beacon</h4><p>You carry ' + carried.length + ' Ember Relic' + (carried.length > 1 ? 's' : '') + '. Return them to flare the Outpost fire!</p></div>';
        const btn = document.createElement('button');
        btn.className = 'shop-btn';
        btn.textContent = 'Relight Beacon';
        btn.onclick = () => { this.closeAllModals(); this.game.relightBeacon(); };
        row.appendChild(btn);
      } else {
        const remaining = RELICS.filter(r => !st.relitRelics.includes(r.id)).map(r => r.name).join(', ');
        row.innerHTML = '<div class="shop-info"><h4>Beacon Status: ' + st.relitRelics.length + ' / 3 Lit</h4><p>' + (remaining ? 'Still missing: ' + remaining : 'All three Ember Relics blaze brightly!') + '</p></div>';
      }
      body.appendChild(row);
    }

    this.openModal('npc-modal');
  }

  openMap() {
    this.openModal('map-modal');
    this.setMapSideTab('travel');
    if (this.el.mapZoomLabel) this.el.mapZoomLabel.textContent = this.mapView.zoom.toFixed(1) + '×';
    this.renderMap();
    this.populateMapSideLists();
  }

  renderMap() {
    this.mapRenderer.renderWorldMap(this.el.mapCanvas, this.game, this.mapView);
  }

  populateMapSideLists() {
    const st = this.game.state;
    const tList = this.el.mapTravelList;
    tList.innerHTML = '';
    for (const reg of REGIONS) {
      const unlocked = st.discovered.includes(reg.id);
      const btn = document.createElement('button');
      btn.className = 'travel-btn';
      btn.dataset.region = reg.id;
      btn.disabled = !unlocked;
      btn.innerHTML = '<strong>' + reg.name + '</strong><span>' + (unlocked ? reg.subtitle + ' · Tap to Travel' : 'Undiscovered (Explore or ask Mel)') + '</span>';
      btn.onclick = () => { this.closeAllModals(); this.game.fastTravel(reg.id); };
      tList.appendChild(btn);
    }

    const oList = this.el.mapObjList;
    oList.innerHTML = '';
    const active = this.game.getActiveObjective();
    for (const o of this.game.getObjectivesList()) {
      const isActive = active && active.id === o.id;
      const btn = document.createElement('button');
      btn.className = 'travel-btn' + (isActive ? ' active-obj' : '');
      btn.dataset.objId = o.id;
      btn.innerHTML = '<strong>' + (isActive ? '◈ ' : '') + o.title + '</strong><span>' + o.subtitle + (o.done ? ' · Done' : (isActive ? ' · Tracked' : ' · Tap to Track')) + '</span>';
      btn.onclick = () => {
        this.game.setActiveObjective(o.id);
        this.renderMap();
        this.populateMapSideLists();
        this.updateMinimap(true);
      };
      oList.appendChild(btn);
    }
  }

  openGear() {
    const st = this.game.state;
    const stats = this.game.getHeroStats();
    const w = WEAPON_TIERS[st.weaponTier] || WEAPON_TIERS[0];
    const a = ARMOR_TIERS[st.armorTier] || ARMOR_TIERS[0];
    const gearNames = st.ownedItems.map(id => VAULT_ITEMS.find(v => v.id === id)?.name).filter(Boolean);

    this.el.gearContent.innerHTML = '<div class="gear-box"><h3>Equipped Steel &amp; Mail</h3>' +
      '<div class="stat-line"><span>Weapon</span><strong>' + w.name + '</strong></div>' +
      '<div class="stat-line"><span>Armor</span><strong>' + a.name + '</strong></div>' +
      '<div class="stat-line"><span>Vault Gear</span><strong>' + (gearNames.length ? gearNames.join(', ') : 'None yet') + '</strong></div></div>' +
      '<div class="gear-box"><h3>Combat Stats</h3>' +
      '<div class="stat-line"><span>Attack Power</span><strong>' + stats.dmg + ' DMG</strong></div>' +
      '<div class="stat-line"><span>Max Health</span><strong>' + stats.maxHp + ' HP</strong></div>' +
      '<div class="stat-line"><span>Defense</span><strong>' + stats.def + ' DEF</strong></div>' +
      '<div class="stat-line"><span>Healing Flasks</span><strong>' + st.flasks + ' / ' + stats.maxFlasks + '</strong></div>' +
      '<div class="stat-line"><span>Difficulty</span><strong>' + DIFFICULTIES[st.difficulty].label + '</strong></div></div>';
    this.openModal('gear-modal');
  }
}
