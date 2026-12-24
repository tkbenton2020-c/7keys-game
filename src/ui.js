import { ITEMS, SVG_ICONS, SECRETS, DIFFICULTY_CFG, SLOT_PREFIX, loadFromKey, saveToKey, getDerivedStats } from "./data.js";

function renderItemVisual(item, cls = "") {
  if (item.icon) return '<img class="' + cls + '" src="' + item.icon + '" alt="' + item.name + '" />';
  if (item.svg && SVG_ICONS[item.svg]) return '<div class="' + cls + '" style="display:flex;align-items:center;justify-content:center">' + SVG_ICONS[item.svg] + '</div>';
  return '<div class="' + cls + '">◆</div>';
}

export class GameUI {
  constructor(callbacks) {
    this.cb = callbacks;
    this.selectedBagId = null;
    this.stickVec = { x: 0, z: 0 };
    this.stickPointerId = null;
    this.stickCenter = { x: 78, y: 0 };
    this.dodgeHoldTimer = null;
    this.dodgeHeldBlock = false;
    this.dragState = null;

    this._bindTitle();
    this._bindHUD();
    this._bindThumbstick();
    this._bindActionArc();
    this._bindModals();
  }

  toast(msg, isError = false) {
    const stack = document.getElementById("toast-stack");
    if (!stack) return;
    stack.innerHTML = "";
    const el = document.createElement("div");
    el.className = "toast" + (isError ? " error" : "");
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 2400);
  }

  spawnDamageFloat(screenX, screenY, text, kind = "") {
    const layer = document.getElementById("damage-layer");
    if (!layer) return;
    const el = document.createElement("div");
    el.className = "dmg-float " + kind;
    el.style.left = screenX + "px";
    el.style.top = screenY + "px";
    el.textContent = text;
    layer.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 820);
  }

  _bindTitle() {
    let gender = "male";
    let difficulty = "normal";

    document.querySelectorAll("#gender-group .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#gender-group .seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        gender = btn.dataset.gender;
      });
    });

    document.querySelectorAll("#diff-group .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#diff-group .seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        difficulty = btn.dataset.diff;
        const hint = document.getElementById("diff-hint");
        if (hint) hint.textContent = DIFFICULTY_CFG[difficulty].hint;
      });
    });

    document.getElementById("btn-new-game").addEventListener("click", () => {
      const heroName = (document.getElementById("hero-name-input").value || "Ash").trim();
      document.getElementById("title-screen").classList.add("hidden");
      document.getElementById("hud").classList.remove("hidden");
      this.cb.onNewGame({ heroName, gender, difficulty });
    });

    document.getElementById("btn-continue").addEventListener("click", () => {
      document.getElementById("title-screen").classList.add("hidden");
      document.getElementById("hud").classList.remove("hidden");
      this.cb.onContinue();
    });
  }

  showContinueAvailable(yes) {
    document.getElementById("btn-continue").classList.toggle("hidden", !yes);
  }

  _bindHUD() {
    document.getElementById("btn-map").addEventListener("click", () => this.openModal("map-modal"));
    document.getElementById("btn-tasks").addEventListener("click", () => this.openModal("tasks-modal"));
    document.getElementById("btn-bag").addEventListener("click", () => this.openModal("bag-modal"));
    document.getElementById("btn-pause").addEventListener("click", () => this.openModal("pause-modal"));
    document.getElementById("btn-companion").addEventListener("click", () => this.cb.onCallCompanion());
  }

  _bindThumbstick() {
    const zone = document.getElementById("stick-zone");
    const base = document.getElementById("stick-base");
    const knob = document.getElementById("stick-knob");
    const maxR = 36;

    const resetStick = () => {
      this.stickPointerId = null;
      this.stickVec.x = 0;
      this.stickVec.z = 0;
      base.classList.remove("active");
      base.style.left = "26px";
      base.style.bottom = "26px";
      base.style.top = "";
      knob.style.transform = "translate(0px, 0px)";
    };

    zone.addEventListener("pointerdown", (e) => {
      if (this.stickPointerId !== null) return;
      this.stickPointerId = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      const rect = zone.getBoundingClientRect();
      const lx = Math.max(58, Math.min(rect.width - 58, e.clientX - rect.left));
      const ly = Math.max(58, Math.min(rect.height - 58, e.clientY - rect.top));
      this.stickCenter = { x: e.clientX, y: e.clientY };
      base.style.left = (lx - 52) + "px";
      base.style.top = (ly - 52) + "px";
      base.style.bottom = "auto";
      base.classList.add("active");
    });

    zone.addEventListener("pointermove", (e) => {
      if (e.pointerId !== this.stickPointerId) return;
      const dx = e.clientX - this.stickCenter.x;
      const dy = e.clientY - this.stickCenter.y;
      const d = Math.hypot(dx, dy);
      const clamped = Math.min(maxR, d);
      const nx = d > 0.001 ? (dx / d) : 0;
      const ny = d > 0.001 ? (dy / d) : 0;
      knob.style.transform = "translate(" + (nx * clamped) + "px, " + (ny * clamped) + "px)";
      const mag = clamped / maxR;
      this.stickVec.x = nx * mag;
      this.stickVec.z = ny * mag;
    });

    zone.addEventListener("pointerup", (e) => { if (e.pointerId === this.stickPointerId) resetStick(); });
    zone.addEventListener("pointercancel", (e) => { if (e.pointerId === this.stickPointerId) resetStick(); });
  }

  _bindActionArc() {
    document.getElementById("btn-attack").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.cb.onAttack();
    });

    const dodgeBtn = document.getElementById("btn-dodge");
    dodgeBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.dodgeHeldBlock = false;
      this.dodgeHoldTimer = setTimeout(() => {
        this.dodgeHeldBlock = true;
        dodgeBtn.classList.add("blocking");
        this.cb.onBlock(true);
      }, 170);
    });
    const endDodge = () => {
      if (this.dodgeHoldTimer) {
        clearTimeout(this.dodgeHoldTimer);
        this.dodgeHoldTimer = null;
      }
      if (this.dodgeHeldBlock) {
        this.dodgeHeldBlock = false;
        dodgeBtn.classList.remove("blocking");
        this.cb.onBlock(false);
      } else {
        this.cb.onDodge();
      }
    };
    dodgeBtn.addEventListener("pointerup", endDodge);
    dodgeBtn.addEventListener("pointercancel", endDodge);

    document.getElementById("btn-use").addEventListener("click", () => this.cb.onUse());
    document.getElementById("btn-talk").addEventListener("click", () => this.cb.onTalk());
  }

  _bindModals() {
    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => this.closeModals());
    });
    document.getElementById("btn-resume").addEventListener("click", () => this.closeModals());

    document.querySelectorAll("#pause-diff-group .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.cb.onChangeDifficulty(btn.dataset.diff);
        this.syncPauseDifficulty(btn.dataset.diff);
      });
    });

    document.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.closeModals();
        this.cb.onSceneJump(btn.dataset.jump);
      });
    });
  }

  openModal(id) {
    this.closeModals();
    const ts = document.getElementById("toast-stack");
    if (ts) ts.innerHTML = "";
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("hidden");
    if (id === "bag-modal") this.renderBag(this.cb.getState());
    if (id === "map-modal") this.cb.onRenderMap();
    if (id === "tasks-modal") this.renderTasks(this.cb.getState());
    if (id === "pause-modal") {
      this.syncPauseDifficulty(this.cb.getState().difficulty);
      this.renderSaveSlots();
    }
  }

  closeModals() {
    ["bag-modal", "map-modal", "tasks-modal", "pause-modal", "dialogue-modal"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add("hidden");
    });
  }

  isAnyModalOpen() {
    return ["bag-modal", "map-modal", "tasks-modal", "pause-modal", "dialogue-modal"].some(
      (id) => !document.getElementById(id).classList.contains("hidden")
    );
  }

  syncPauseDifficulty(diff) {
    document.querySelectorAll("#pause-diff-group .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.diff === diff);
    });
  }

  showDialogue(speaker, role, portrait, text, choices) {
    document.getElementById("dlg-speaker").textContent = speaker;
    document.getElementById("dlg-role").textContent = role;
    document.getElementById("dlg-portrait").src = portrait;
    document.getElementById("dlg-text").textContent = text;
    const box = document.getElementById("dlg-choices");
    box.innerHTML = "";
    for (const c of choices) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dlg-choice-btn";
      b.textContent = c.label;
      b.addEventListener("click", () => {
        if (c.action) c.action();
        if (!c.keepOpen) document.getElementById("dialogue-modal").classList.add("hidden");
      });
      box.appendChild(b);
    }
    document.getElementById("dialogue-modal").classList.remove("hidden");
  }

  updateHUD(state, stats, obj, nearbyNPC, nearbyUse, heroYaw, comboStep, comboActive) {
    document.getElementById("hud-name").textContent = state.heroName;
    document.getElementById("hud-weapon-badge").textContent = stats.weapon.name.replace("Aaron's ", "").replace("Smuggler's ", "");
    const pct = Math.max(0, Math.min(100, (state.hp / stats.maxHp) * 100));
    document.getElementById("hud-hp-fill").style.width = pct + "%";
    document.getElementById("hud-hp-text").textContent = Math.ceil(state.hp) + " / " + stats.maxHp;
    document.getElementById("hud-coin").textContent = state.coin + " Coin";
    document.getElementById("hud-xp").textContent = "Lv " + state.level + " · " + state.xp + " XP";
    document.getElementById("hud-zone").textContent = state.zone === "militia" ? "Militia Grounds" : "Pour Farm";

    // Compass direction
    const dirs = ["S", "SW", "W", "NW", "N", "NE", "E", "SE"];
    const norm = ((heroYaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const idx = Math.round(norm / (Math.PI / 4)) % 8;
    document.getElementById("hud-compass").textContent = dirs[idx];
    document.getElementById("hud-obj-title").textContent = obj.title;
    document.getElementById("hud-obj-sub").textContent = obj.sub;

    document.getElementById("btn-companion").classList.toggle("hidden", !state.companions.mel);
    document.getElementById("btn-talk").classList.toggle("disabled", !nearbyNPC);
    document.getElementById("btn-use").classList.toggle("disabled", !nearbyUse);

    const prompt = document.getElementById("interact-prompt");
    if (nearbyUse) {
      prompt.textContent = "Use: " + nearbyUse.label;
      prompt.classList.remove("hidden");
    } else if (nearbyNPC) {
      prompt.textContent = "Talk: " + nearbyNPC.name;
      prompt.classList.remove("hidden");
    } else {
      prompt.classList.add("hidden");
    }

    const pip = document.getElementById("combo-pip");
    pip.textContent = comboActive ? ["I", "II", "III"][comboStep] || "" : "";
  }

  renderBag(state) {
    document.getElementById("bag-coin").textContent = state.coin + " Coin";
    const eqBox = document.getElementById("equipped-slots");
    eqBox.innerHTML = "";

    const slotDefs = [
      { key: "hand", label: "Weapon" },
      { key: "body", label: "Armor" },
      { key: "feet", label: "Boots" },
      { key: "charm", label: "Charm" }
    ];

    for (const sd of slotDefs) {
      const itemId = state.gear[sd.key];
      const item = itemId ? ITEMS[itemId] : null;
      const div = document.createElement("div");
      div.className = "equip-slot" + (item ? " filled" : "");
      div.dataset.slot = sd.key;
      div.innerHTML = (item ? renderItemVisual(item, "slot-icon") : '<div class="slot-icon" style="display:flex;align-items:center;justify-content:center;opacity:0.35">○</div>') +
        '<div class="slot-info"><span class="slot-label">' + sd.label + '</span><span class="slot-name">' + (item ? item.name : "Empty") + '</span></div>';
      div.addEventListener("click", () => {
        if (item) {
          this.selectedBagId = item.id;
          this.renderCompare(state, item);
        }
      });
      eqBox.appendChild(div);
    }

    const grid = document.getElementById("bag-grid");
    grid.innerHTML = "";
    const uniqueBag = [...new Set(state.bag)];
    if (!this.selectedBagId && uniqueBag.length) this.selectedBagId = uniqueBag[0];

    for (const id of uniqueBag) {
      const item = ITEMS[id];
      if (!item) continue;
      const isEquipped = Object.values(state.gear).includes(id);
      const card = document.createElement("div");
      card.className = "bag-item" + (this.selectedBagId === id ? " selected" : "");
      const qty = id === "tonic" ? " ×" + state.tonics : "";
      card.innerHTML = renderItemVisual(item, "") +
        '<div class="bag-item-name">' + item.name + qty + '</div>' +
        '<div class="bag-item-tag">' + (isEquipped ? "EQUIPPED" : item.slot.toUpperCase()) + '</div>';

      // Pointer drag-to-equip + tap-to-select/equip
      card.addEventListener("pointerdown", (e) => {
        this.selectedBagId = id;
        this.renderCompare(state, item);
        document.querySelectorAll(".bag-item").forEach((el) => el.classList.remove("selected"));
        card.classList.add("selected");

        if (!["hand", "body", "feet", "charm"].includes(item.slot)) return;
        const startX = e.clientX, startY = e.clientY;
        let ghost = null;

        const onMove = (ev) => {
          if (!ghost && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) {
            ghost = document.createElement("div");
            ghost.className = "drag-ghost";
            ghost.textContent = item.name;
            document.body.appendChild(ghost);
          }
          if (ghost) {
            ghost.style.left = ev.clientX + "px";
            ghost.style.top = ev.clientY + "px";
            document.querySelectorAll(".equip-slot").forEach((slotEl) => {
              const r = slotEl.getBoundingClientRect();
              const over = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom && slotEl.dataset.slot === item.slot;
              slotEl.classList.toggle("drag-over", over);
            });
          }
        };

        const onUp = (ev) => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          if (ghost) {
            document.querySelectorAll(".equip-slot").forEach((slotEl) => {
              slotEl.classList.remove("drag-over");
              const r = slotEl.getBoundingClientRect();
              if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom && slotEl.dataset.slot === item.slot) {
                this.cb.onEquipItem(id);
                this.renderBag(this.cb.getState());
              }
            });
            ghost.remove();
          }
        };

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });

      grid.appendChild(card);
    }

    if (this.selectedBagId && ITEMS[this.selectedBagId]) {
      this.renderCompare(state, ITEMS[this.selectedBagId]);
    }
  }

  renderCompare(state, item) {
    const box = document.getElementById("compare-card");
    const curId = ["hand", "body", "feet", "charm"].includes(item.slot) ? state.gear[item.slot] : null;
    const cur = curId ? ITEMS[curId] : null;

    let rows = "";
    if (item.type === "weapon") {
      const dDelta = Math.round((item.dmgMult - (cur?.dmgMult || 1)) * 100);
      const rDelta = +(item.reach - (cur?.reach || 2.1)).toFixed(2);
      const sDelta = Math.round((item.speed - (cur?.speed || 1)) * 100);
      rows += '<div class="cmp-stat"><span>Damage</span><span class="' + (dDelta > 0 ? "cmp-up" : dDelta < 0 ? "cmp-down" : "") + '">' + Math.round(item.dmgMult * 100) + '% (' + (dDelta >= 0 ? "+" : "") + dDelta + '%)</span></div>';
      rows += '<div class="cmp-stat"><span>Reach</span><span class="' + (rDelta > 0 ? "cmp-up" : rDelta < 0 ? "cmp-down" : "") + '">' + item.reach + 'm</span></div>';
      rows += '<div class="cmp-stat"><span>Swing Speed</span><span class="' + (sDelta > 0 ? "cmp-up" : sDelta < 0 ? "cmp-down" : "") + '">' + Math.round(item.speed * 100) + '%</span></div>';
      rows += '<div class="cmp-stat"><span>Crit Chance</span><span>' + Math.round(item.crit * 100) + '%</span></div>';
    } else if (item.type === "armor" || item.type === "charm") {
      if (item.dmgReduce) rows += '<div class="cmp-stat"><span>Damage Reduction</span><span class="cmp-up">+' + Math.round(item.dmgReduce * 100) + '%</span></div>';
      if (item.maxHp) rows += '<div class="cmp-stat"><span>Max HP</span><span class="cmp-up">+' + item.maxHp + '</span></div>';
      if (item.speedMult) rows += '<div class="cmp-stat"><span>Run Speed</span><span class="cmp-up">+' + Math.round((item.speedMult - 1) * 100) + '%</span></div>';
    } else if (item.type === "consumable") {
      rows += '<div class="cmp-stat"><span>Restores</span><span class="cmp-up">+' + item.heal + ' HP</span></div>';
    }

    const canEquip = ["hand", "body", "feet", "charm"].includes(item.slot) && state.gear[item.slot] !== item.id;
    const canUse = item.id === "tonic" && state.tonics > 0;

    box.innerHTML = '<div class="cmp-title">' + item.name + '</div><div class="cmp-desc">' + item.desc + '</div>' + rows +
      '<div class="cmp-actions">' +
      (canEquip ? '<button type="button" id="btn-cmp-equip" class="btn-primary">Equip</button>' : '') +
      (canUse ? '<button type="button" id="btn-cmp-use" class="btn-primary">Drink Tonic</button>' : '') +
      '</div>';

    const eqBtn = document.getElementById("btn-cmp-equip");
    if (eqBtn) eqBtn.addEventListener("click", () => { this.cb.onEquipItem(item.id); this.renderBag(this.cb.getState()); });
    const useBtn = document.getElementById("btn-cmp-use");
    if (useBtn) useBtn.addEventListener("click", () => { this.cb.onDrinkTonic(); this.renderBag(this.cb.getState()); });
  }

  renderTasks(state) {
    const list = document.getElementById("tasks-list");
    const q = state.quests;
    const tasks = [
      { title: "Dummy Trial I (Militia Grounds)", done: q.trial1Done, desc: "Speak with Aaron and land a 3-hit combo, a Dodge, and a Block on the yard." },
      { title: "Pour Farm Well-Yard Raid", done: q.bruteDefeated, desc: "Meet Ed & Leslie, inspect the well-yard tracks, and defeat the Goblin Raider Brute." },
      { title: "Mel's Chicken Coop Fox", done: q.foxDrivenOff, desc: "Drive off the fox near Mel's coop so Mel joins with her Ranger's Bow." },
      { title: "Aaron's Militia Longsword", done: q.boughtLongsword, desc: "Earn 30 Raider Coin and claim the Militia Longsword from Aaron's Weapon Rack." }
    ];
    let html = "";
    for (const t of tasks) {
      html += '<div class="task-row ' + (t.done ? "done" : "") + '"><div class="task-title">' + (t.done ? "✓ " : "◆ ") + t.title + '</div><div class="task-desc">' + t.desc + '</div></div>';
    }
    html += '<h3 style="margin:10px 0 4px;font-size:12px;color:#e6be6c;text-transform:uppercase">Secret Areas (' + Object.values(state.secrets).filter(Boolean).length + ' / 3)</h3>';
    for (const s of SECRETS) {
      const found = !!state.secrets[s.id];
      html += '<div class="task-row ' + (found ? "done" : "") + '"><div class="task-title">' + (found ? "★ " + s.name : "? Undiscovered Secret") + '</div><div class="task-desc">' + s.hint + '</div></div>';
    }
    list.innerHTML = html;
  }

  renderSaveSlots() {
    const box = document.getElementById("save-slots");
    box.innerHTML = "";
    for (let i = 1; i <= 3; i++) {
      const key = SLOT_PREFIX + i;
      const saved = loadFromKey(key);
      const row = document.createElement("div");
      row.className = "save-slot-row";
      const label = saved ? ("Slot " + i + ": " + saved.heroName + " · " + (saved.zone === "militia" ? "Militia" : "Pour Farm") + " · Lv " + saved.level) : ("Slot " + i + ": Empty");
      row.innerHTML = '<span>' + label + '</span><div class="save-slot-btns"><button type="button" class="btn-secondary" data-save="' + i + '">Save</button><button type="button" class="btn-secondary" data-load="' + i + '" ' + (saved ? '' : 'disabled') + '>Load</button></div>';
      box.appendChild(row);
    }
    box.querySelectorAll("[data-save]").forEach((b) => {
      b.addEventListener("click", () => {
        saveToKey(SLOT_PREFIX + b.dataset.save, this.cb.getState());
        this.toast("Saved to Slot " + b.dataset.save);
        this.renderSaveSlots();
      });
    });
    box.querySelectorAll("[data-load]").forEach((b) => {
      b.addEventListener("click", () => {
        const loaded = loadFromKey(SLOT_PREFIX + b.dataset.load);
        if (loaded) {
          this.closeModals();
          this.cb.onLoadState(loaded);
          this.toast("Loaded Slot " + b.dataset.load);
        }
      });
    });
  }
}
