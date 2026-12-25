import {
  REGIONS, RELICS, WEAPON_TIERS, ARMOR_TIERS, VAULT_ITEMS, BOUNTIES, DIFFICULTIES,
} from './config.js';

export class UIController {
  constructor(game) {
    this.game = game;
    this.stick = { active: false, pointerId: null, originX: 0, originY: 0, dx: 0, dy: 0 };
    this.toastTimer = null;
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
      mapModal: document.getElementById('map-modal'),
      mapCanvas: document.getElementById('map-canvas'),
      mapTravelList: document.getElementById('map-travel-list'),
      gearModal: document.getElementById('gear-modal'),
      gearContent: document.getElementById('gear-content'),
      pauseModal: document.getElementById('pause-modal'),
      victoryModal: document.getElementById('victory-modal'),
    };

    // Difficulty buttons (title + pause)
    document.querySelectorAll('.diff-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const diff = btn.dataset.diff;
        this.game.setDifficulty(diff);
        this.syncDifficultyButtons(diff);
      });
    });

    this.el.btnNewGame.addEventListener('click', () => this.game.startGame(true));
    this.el.btnContinue.addEventListener('click', () => this.game.startGame(false));

    // Top HUD buttons
    document.getElementById('btn-map').addEventListener('click', () => this.openMap());
    document.getElementById('btn-gear').addEventListener('click', () => this.openGear());
    document.getElementById('btn-pause').addEventListener('click', () => this.openModal('pause-modal'));
    document.getElementById('btn-resume-play').addEventListener('click', () => this.closeAllModals());
    document.getElementById('btn-return-hub').addEventListener('click', () => {
      this.closeAllModals();
      this.game.fastTravel('outpost');
    });
    document.getElementById('btn-reset-save').addEventListener('click', () => {
      this.game.resetSave();
      this.closeAllModals();
    });
    document.getElementById('btn-keep-playing').addEventListener('click', () => this.closeAllModals());

    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => this.closeModal(btn.dataset.close));
    });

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
      zone.setPointerCapture(e.pointerId);
      const rect = zone.getBoundingClientRect();
      this.stick.active = true;
      this.stick.pointerId = e.pointerId;
      this.stick.originX = e.clientX;
      this.stick.originY = e.clientY;
      this.stick.dx = 0;
      this.stick.dy = 0;
      const bx = Math.max(12, Math.min(rect.width - 130, e.clientX - rect.left - 59));
      const by = Math.max(12, Math.min(rect.height - 130, rect.bottom - e.clientY - 59));
      this.el.stickBase.style.left = bx + 'px';
      this.el.stickBase.style.bottom = by + 'px';
      this.el.stickKnob.style.transform = 'translate(0px, 0px)';
    });

    zone.addEventListener('pointermove', (e) => {
      if (!this.stick.active || e.pointerId !== this.stick.pointerId) return;
      const rx = e.clientX - this.stick.originX;
      const ry = e.clientY - this.stick.originY;
      const dist = Math.hypot(rx, ry);
      const clamped = Math.min(maxR, dist);
      const ang = Math.atan2(ry, rx);
      const kx = Math.cos(ang) * clamped;
      const ky = Math.sin(ang) * clamped;
      this.el.stickKnob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
      this.stick.dx = dist > 5 ? kx / maxR : 0;
      this.stick.dy = dist > 5 ? ky / maxR : 0;
    });

    const endStick = (e) => {
      if (!this.stick.active || e.pointerId !== this.stick.pointerId) return;
      this.stick.active = false;
      this.stick.pointerId = null;
      this.stick.dx = 0;
      this.stick.dy = 0;
      this.el.stickKnob.style.transform = 'translate(0px, 0px)';
    };
    zone.addEventListener('pointerup', endStick);
    zone.addEventListener('pointercancel', endStick);
  }

  syncDifficultyButtons(diff) {
    document.querySelectorAll('.diff-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.diff === diff);
    });
  }

  setHasSave(hasSave) {
    this.el.btnContinue.classList.toggle('hidden', !hasSave);
    this.el.btnNewGame.textContent = hasSave ? 'New Journey' : 'Begin Journey';
  }

  showLoading(pct, sub) {
    this.el.titleScreen.classList.remove('visible');
    this.el.loadingScreen.classList.add('visible');
    this.el.loadingFill.style.width = pct + '%';
    if (sub) this.el.loadingSub.textContent = sub;
  }

  showHUD() {
    this.el.loadingScreen.classList.remove('visible');
    this.el.titleScreen.classList.remove('visible');
    this.el.hud.classList.remove('hidden');
  }

  updateHUD(state, stats, regionName, objectiveText, rollCdFrac, activeBoss, interactTarget) {
    const hp = Math.max(0, Math.round(state.hp));
    const maxHp = Math.round(stats.maxHp);
    this.el.hpText.textContent = `${hp} / ${maxHp}`;
    this.el.hpFill.style.width = `${Math.max(0, Math.min(100, (hp / maxHp) * 100))}%`;
    this.el.goldNum.textContent = state.gold;
    this.el.shardNum.textContent = state.shards;
    const relit = state.relitRelics.length;
    this.el.relicNum.textContent = `${relit}/3`;
    this.el.relicPips.forEach((pip, i) => pip.classList.toggle('lit', i < relit));
    this.el.regionPill.textContent = regionName;
    this.el.objectivePill.textContent = objectiveText;
    this.el.flaskCount.textContent = state.flasks;
    this.el.rollCd.style.transform = `scaleY(${Math.max(0, Math.min(1, rollCdFrac)).toFixed(3)})`;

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
      this.el.bossHpText.textContent = `${Math.max(0, Math.ceil(activeBoss.hp))} / ${activeBoss.maxHp}`;
      this.el.bossHpFill.style.width = `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%`;
    } else {
      this.el.bossBar.classList.add('hidden');
    }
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
    ['npc-modal', 'map-modal', 'gear-modal', 'pause-modal', 'victory-modal'].forEach(id => {
      document.getElementById(id).classList.add('hidden');
    });
  }

  openNPCModal(npc) {
    this.el.npcPortrait.src = npc.portrait;
    this.el.npcRole.textContent = npc.role;
    this.el.npcName.textContent = npc.name;
    this.el.npcLine.textContent = npc.line;
    const body = this.el.npcBody;
    body.innerHTML = '';

    const st = this.game.state;
    const beaconLvl = st.relitRelics.length;

    if (npc.action === 'forge') {
      const nextW = WEAPON_TIERS.find(w => !w.arenaReward && w.tier === st.weaponTier + 1);
      const curW = WEAPON_TIERS[st.weaponTier] || WEAPON_TIERS[0];
      const wRow = document.createElement('div');
      wRow.className = 'shop-row';
      if (nextW) {
        const locked = beaconLvl < nextW.reqBeacon;
        const canAfford = !locked && st.gold >= nextW.gold && st.shards >= nextW.shards;
        wRow.innerHTML = `<div class="shop-info"><h4>Forge: ${nextW.name}</h4><p>Current: ${curW.name} (${curW.dmg} DMG) → <strong>${nextW.dmg} DMG</strong> · Cost: ${nextW.gold} Gold, ${nextW.shards} Shard${nextW.shards > 1 ? 's' : ''}${locked ? ` · Needs Beacon ${nextW.reqBeacon}/3` : ''}</p></div>`;
        const btn = document.createElement('button');
        btn.className = 'shop-btn';
        btn.textContent = locked ? 'Locked' : 'Upgrade';
        btn.disabled = !canAfford;
        btn.onclick = () => { this.game.upgradeWeapon(); this.openNPCModal(npc); };
        wRow.appendChild(btn);
      } else {
        wRow.innerHTML = `<div class="shop-info"><h4>${curW.name} (${curW.dmg} DMG)</h4><p>Ed's finest forge work is already in your hands!</p></div>`;
      }
      body.appendChild(wRow);

      const nextA = ARMOR_TIERS[st.armorTier + 1];
      const curA = ARMOR_TIERS[st.armorTier] || ARMOR_TIERS[0];
      const aRow = document.createElement('div');
      aRow.className = 'shop-row';
      if (nextA) {
        const locked = beaconLvl < nextA.reqBeacon;
        const canAfford = !locked && st.gold >= nextA.gold && st.shards >= nextA.shards;
        aRow.innerHTML = `<div class="shop-info"><h4>Armor: ${nextA.name}</h4><p>Current: ${curA.name} → <strong>${nextA.maxHp} HP / +${nextA.def} DEF</strong> · Cost: ${nextA.gold} Gold, ${nextA.shards} Shard${nextA.shards > 1 ? 's' : ''}${locked ? ` · Needs Beacon ${nextA.reqBeacon}/3` : ''}</p></div>`;
        const btn = document.createElement('button');
        btn.className = 'shop-btn';
        btn.textContent = locked ? 'Locked' : 'Upgrade';
        btn.disabled = !canAfford;
        btn.onclick = () => { this.game.upgradeArmor(); this.openNPCModal(npc); };
        aRow.appendChild(btn);
      } else {
        aRow.innerHTML = `<div class="shop-info"><h4>${curA.name} (${curA.maxHp} HP)</h4><p>Maximum armor tier forged!</p></div>`;
      }
      body.appendChild(aRow);
    }

    if (npc.action === 'healer') {
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `<div class="shop-info"><h4>Hearth Rest &amp; Flask Refill</h4><p>Restores full HP and refills all Healing Flasks for free.</p></div>`;
      const btn = document.createElement('button');
      btn.className = 'shop-btn';
      btn.textContent = 'Heal & Refill';
      btn.onclick = () => { this.game.fullHealFromLeslie(); this.closeAllModals(); };
      row.appendChild(btn);
      body.appendChild(row);
    }

    if (npc.action === 'bounties') {
      // Unlock Mel's scouted valley waystones on first chat
      this.game.unlockScoutMap();
      for (const b of BOUNTIES) {
        const prog = st.bountyProgress[b.id] || 0;
        const claimed = st.claimedBounties.includes(b.id);
        const done = prog >= b.goal;
        const row = document.createElement('div');
        row.className = 'shop-row';
        row.innerHTML = `<div class="shop-info"><h4>${b.title} (${Math.min(prog, b.goal)}/${b.goal})</h4><p>${b.desc} · Reward: ${b.rewardGold} Gold + ${b.rewardShards} Shard</p></div>`;
        const btn = document.createElement('button');
        btn.className = 'shop-btn';
        if (claimed) {
          btn.textContent = 'Claimed';
          btn.disabled = true;
        } else if (done) {
          btn.textContent = 'Claim Reward';
          btn.onclick = () => { this.game.claimBounty(b.id); this.openNPCModal(npc); };
        } else {
          btn.textContent = 'Active';
          btn.disabled = true;
        }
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
        row.innerHTML = `<div class="shop-info"><h4>${item.name}</h4><p>${item.desc} · ${item.gold} Gold${locked ? ` · Needs Beacon ${item.reqBeacon}/3` : ''}</p></div>`;
        const btn = document.createElement('button');
        btn.className = 'shop-btn';
        if (owned) {
          btn.textContent = 'Owned';
          btn.disabled = true;
        } else if (locked) {
          btn.textContent = 'Locked';
          btn.disabled = true;
        } else {
          btn.textContent = 'Buy';
          btn.disabled = st.gold < item.gold;
          btn.onclick = () => { this.game.buyVaultItem(item.id); this.openNPCModal(npc); };
        }
        row.appendChild(btn);
        body.appendChild(row);
      }
    }

    if (npc.action === 'arena') {
      const row = document.createElement('div');
      row.className = 'shop-row';
      const wonBefore = st.travisBeaten;
      row.innerHTML = `<div class="shop-info"><h4>1-on-1 Sparring Match</h4><p>${wonBefore ? 'Rematch Travis anytime for +40 Gold!' : 'Roll through Travis’s swings to win the Champion Sunblade (60 DMG) + 40 Gold!'}</p></div>`;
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
        row.innerHTML = `<div class="shop-info"><h4>Relight the Great Beacon</h4><p>You carry ${carried.length} Ember Relic${carried.length > 1 ? 's' : ''}. Return them to flare the Outpost fire!</p></div>`;
        const btn = document.createElement('button');
        btn.className = 'shop-btn';
        btn.textContent = 'Relight Beacon';
        btn.onclick = () => { this.closeAllModals(); this.game.relightBeacon(); };
        row.appendChild(btn);
      } else {
        const remaining = RELICS.filter(r => !st.relitRelics.includes(r.id)).map(r => r.name).join(', ');
        row.innerHTML = `<div class="shop-info"><h4>Beacon Status: ${st.relitRelics.length} / 3 Lit</h4><p>${remaining ? 'Still missing: ' + remaining : 'All three Ember Relics blaze brightly!'}</p></div>`;
      }
      body.appendChild(row);
    }

    this.openModal('npc-modal');
  }

  openMap() {
    this.openModal('map-modal');
    const c = this.el.mapCanvas;
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    const toX = (wx) => ((wx + 128) / 256) * W;
    const toY = (wz) => ((wz + 150) / 292) * H;

    ctx.fillStyle = '#1b2116';
    ctx.fillRect(0, 0, W, H);

    // Region watercolor zones
    const blobs = [
      [0, 88, 38, 'rgba(182, 152, 108, 0.36)'],
      [68, 18, 44, 'rgba(54, 108, 48, 0.45)'],
      [-64, -26, 44, 'rgba(150, 118, 82, 0.45)'],
      [0, -116, 36, 'rgba(122, 108, 104, 0.50)'],
    ];
    for (const [bx, bz, br, col] of blobs) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(toX(bx), toY(bz), br, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pinecrest Creek ribbon
    ctx.strokeStyle = 'rgba(78, 168, 186, 0.85)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let wx = -124; wx <= 124; wx += 8) {
      const wz = 45 + Math.sin(wx * 0.042) * 7.2 + Math.cos(wx * 0.088 + 0.5) * 2.1;
      if (wx === -124) ctx.moveTo(toX(wx), toY(wz)); else ctx.lineTo(toX(wx), toY(wz));
    }
    ctx.stroke();

    // Frontier Roads
    ctx.strokeStyle = '#a6875c';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    const roads = [
      [[0, 94], [0, 44], [0, -116]],
      [[0, 80], [38, 56], [42, 46], [76, 12]],
      [[0, 20], [-48, -14], [-76, -44]],
    ];
    for (const r of roads) {
      ctx.beginPath();
      r.forEach(([x, z], i) => i === 0 ? ctx.moveTo(toX(x), toY(z)) : ctx.lineTo(toX(x), toY(z)));
      ctx.stroke();
    }

    // Relic markers
    const st = this.game.state;
    for (const rel of RELICS) {
      const done = st.relitRelics.includes(rel.id) || st.carriedRelics.includes(rel.id);
      ctx.fillStyle = done ? '#55c98a' : '#ff8633';
      ctx.beginPath();
      ctx.arc(toX(rel.x), toY(rel.z), 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff2c4';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Region labels
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillStyle = '#f6e7c8';
    ctx.textAlign = 'center';
    for (const reg of REGIONS) {
      ctx.fillText(reg.name, toX(reg.mapPos.x), toY(reg.mapPos.z) - 10);
    }

    // Live Ash marker
    const h = this.game.entities.hero;
    if (h) {
      ctx.fillStyle = '#53f2e0';
      ctx.beginPath();
      ctx.arc(toX(h.x), toY(h.z), 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0d1a1a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Fast Travel List
    const list = this.el.mapTravelList;
    list.innerHTML = '';
    for (const reg of REGIONS) {
      const unlocked = st.discovered.includes(reg.id);
      const btn = document.createElement('button');
      btn.className = 'travel-btn';
      btn.dataset.region = reg.id;
      btn.disabled = !unlocked;
      btn.innerHTML = `<strong>${reg.name}</strong><span>${unlocked ? reg.subtitle + ' · Tap to Travel' : 'Undiscovered (Explore or ask Mel)'}</span>`;
      btn.onclick = () => {
        this.closeAllModals();
        this.game.fastTravel(reg.id);
      };
      list.appendChild(btn);
    }
  }

  openGear() {
    const st = this.game.state;
    const stats = this.game.getHeroStats();
    const w = WEAPON_TIERS[st.weaponTier] || WEAPON_TIERS[0];
    const a = ARMOR_TIERS[st.armorTier] || ARMOR_TIERS[0];
    const gearNames = st.ownedItems.map(id => VAULT_ITEMS.find(v => v.id === id)?.name).filter(Boolean);

    this.el.gearContent.innerHTML = `
      <div class="gear-box">
        <h3>Equipped Steel &amp; Mail</h3>
        <div class="stat-line"><span>Weapon</span><strong>${w.name}</strong></div>
        <div class="stat-line"><span>Armor</span><strong>${a.name}</strong></div>
        <div class="stat-line"><span>Vault Gear</span><strong>${gearNames.length ? gearNames.join(', ') : 'None yet'}</strong></div>
      </div>
      <div class="gear-box">
        <h3>Combat Stats</h3>
        <div class="stat-line"><span>Attack Power</span><strong>${stats.dmg} DMG</strong></div>
        <div class="stat-line"><span>Max Health</span><strong>${stats.maxHp} HP</strong></div>
        <div class="stat-line"><span>Defense</span><strong>${stats.def} DEF</strong></div>
        <div class="stat-line"><span>Healing Flasks</span><strong>${st.flasks} / ${stats.maxFlasks}</strong></div>
        <div class="stat-line"><span>Difficulty</span><strong>${DIFFICULTIES[st.difficulty].label}</strong></div>
      </div>
    `;
    this.openModal('gear-modal');
  }
}
