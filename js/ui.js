window.UI = {
  renderAll() {
    this.renderResources();
    this.renderCity();
    this.renderBarracks();
    this.renderHeroes();
    this.renderTopbar();
  },

  renderTopbar() {
    document.getElementById('playerName').textContent = GameState.data.name || 'Губернатор';
    document.getElementById('vipLevel').textContent = GameState.data.vip || 0;
    document.getElementById('statePower').textContent = Game.formatNum(Game.computePower());
  },

  renderResources() {
    const r = GameState.data.resources;
    ['food','wood','stone','iron','gold','aurum','hardenedAurum','aurumDust'].forEach(k => {
      const el = document.getElementById('res-' + k);
      if (el) el.textContent = Game.formatNum(r[k] || 0);
    });
  },

  CITY_LAYOUT: {
    cityCenter:    { x: 50, y: 30 },
    embassy:       { x: 22, y: 18 },
    academy:       { x: 78, y: 18 },
    barracks:      { x: 20, y: 45 },
    archery:       { x: 80, y: 45 },
    stable:        { x: 20, y: 70 },
    commandCenter: { x: 65, y: 55 },
    warAcademy:    { x: 35, y: 55 },
    lumberMill:    { x: 80, y: 70 },
    quarry:        { x: 50, y: 55 },
    ironMine:      { x: 50, y: 82 },
    farm:          { x: 35, y: 90 },
    warehouse:     { x: 65, y: 90 },
    hospital:      { x: 12, y: 90 },
    wall:          { x: 88, y: 90 },
    watchtower:    { x: 35, y: 10 },
    tavern:        { x: 65, y: 10 },
    aurumCrucible: { x: 50, y: 8 }
  },

  renderCity() {
    const container = document.getElementById('tab-city');
    let html = '<div id="city-map">';
    BUILDING_TYPES.forEach(type => {
      const b = GameState.data.buildings[type.id];
      if (!b) return;
      const pos = this.CITY_LAYOUT[type.id] || { x: 50, y: 50 };
      const busy = Game.isBuildingBusy(type.id);
      const isAurum = b.level >= type.maxLevel;
      const maxed = isAurum && b.aurumStage >= AURUM_MAX_STAGES;
      const req = Game.checkRequirements(type.id);

      let iconCls = 'cb-icon';
      if (busy) iconCls += ' busy';
      if (maxed) iconCls += ' max';
      if (!req.ok && !busy && !maxed) iconCls += ' locked';

      let levelText = isAurum ? `A${b.aurumStage}` : `${b.level}`;

      html += `<div class="city-building" style="left:${pos.x}%;top:${pos.y}%" data-id="${type.id}">`;
      if (busy) {
        const left = Math.max(0, Math.floor((b.timerEnd - Date.now()) / 1000));
        html += `<div class="cb-timer" data-timer="${type.id}">⏳${Game.formatTime(left)}</div>`;
      } else if (!req.ok && !maxed) {
        html += `<div class="cb-lock">🔒</div>`;
      }
      html += `<div class="${iconCls}">${type.icon}<div class="cb-level">${levelText}</div></div>`;
      html += `<div class="cb-name">${type.name}</div>`;
      html += `</div>`;
    });
    html += '</div>';
    container.innerHTML = html;

    container.querySelectorAll('.city-building').forEach(el => {
      el.addEventListener('click', () => this.openBuildingModal(el.dataset.id));
    });
  },

  openBuildingModal(id) {
    const type = BUILDING_TYPES.find(b => b.id === id);
    const b = GameState.data.buildings[id];
    const busy = Game.isBuildingBusy(id);
    const cost = Game.getUpgradeCost(id);
    const time = Game.getUpgradeTime(id);
    const isAurum = b.level >= type.maxLevel;
    const maxed = isAurum && b.aurumStage >= AURUM_MAX_STAGES;

    let html = `<div class="bm-header">
      <div class="bm-icon">${type.icon}</div>
      <div class="bm-title">
        <h3>${type.name}</h3>
        <div class="bm-lvl">${isAurum ? 'Аурум ' + b.aurumStage + '/50' : 'Уровень ' + b.level + '/' + type.maxLevel}</div>
      </div>
    </div>`;

    if (busy) {
      const left = Math.max(0, Math.floor((b.timerEnd - Date.now()) / 1000));
      html += `<div class="bm-timer" data-modal-timer="${id}">⏳ Строится: ${Game.formatTime(left)}</div>`;
    } else if (maxed) {
      html += `<div class="bm-timer">🏆 Максимальный уровень</div>`;
    } else {
      const req = Game.checkRequirements(id);
      const costHtml = Object.entries(cost).map(([k,v]) => {
        const ok = (GameState.data.resources[k] || 0) >= v;
        return `<span class="${ok?'ok':'no'}">${this.resIcon(k)} ${Game.formatNum(v)}</span>`;
      }).join('');
      html += `<div class="bm-cost">${costHtml}</div>`;
      html += `<div class="bm-time">⏱ Время: ${Game.formatTime(time)}</div>`;
      if (!req.ok) html += `<div class="bm-req">🔒 ${req.msg}</div>`;
      const can = Game.canAfford(cost) && req.ok;
      html += `<button id="bmUpgrade" ${can ? '' : 'disabled style="opacity:.5"'}>Улучшить</button>`;
    }

    document.getElementById('bmContent').innerHTML = html;
    document.getElementById('buildingModal').classList.remove('hidden');

    const btn = document.getElementById('bmUpgrade');
    if (btn) {
      btn.addEventListener('click', () => {
        const res = Game.startUpgrade(id);
        this.toast(res.msg, res.ok);
        this.closeBuildingModal();
        this.renderAll();
      });
    }
  },

  closeBuildingModal() {
    document.getElementById('buildingModal').classList.add('hidden');
  },

  renderBarracks() {
    const container = document.getElementById('tab-barracks');
    let html = '';

    const cc = Game.getBuilding('commandCenter');
    const hosp = Game.getBuilding('hospital');
    html += `<div class="barracks-info">
      <div>🎯 Лимит марша: <b>${Game.formatNum(marchCapacity(cc.level, cc.aurumStage||0))}</b></div>
      <div>🏥 Вместимость лазарета: <b>${Game.formatNum(hospitalCapacity(hosp.level, hosp.aurumStage||0))}</b></div>
    </div>`;

    html += '<div class="barracks-troops">';
    Object.entries(TROOP_TYPES).forEach(([type, info]) => {
      const bId = info.building;
      const b = Game.getBuilding(bId);
      const tier = troopTier(b.level, b.aurumStage||0);
      const cap = Game.getTroopCapacity(type);
      const current = Game.getTroopCount(type);
      const wounded = GameState.data.wounded[type] || 0;
      const cost = info.costPer;

      html += `<div class="troop-row">
        <div class="troop-head">
          <span>${info.icon} ${info.name} <small>T${tier}</small></span>
          <span class="troop-cap">${current}/${cap}</span>
        </div>
        <div class="troop-cost">
          ${Object.entries(cost).map(([k,v]) => `${this.resIcon(k)}${v}`).join(' ')} за 1
        </div>
        <div class="troop-buttons">
          <button data-recruit="${type}" data-count="1">×1</button>
          <button data-recruit="${type}" data-count="10">×10</button>
          <button data-recruit="${type}" data-count="100">×100</button>
        </div>`;

      if (wounded > 0) {
        html += `<div class="wounded-row">
          🩸 Раненые: ${wounded}
          <button data-heal="${type}" data-count="${wounded}">Вылечить</button>
        </div>`;
      }
      html += `</div>`;
    });
    html += '</div>';

    const q = GameState.data.troopsQueue || [];
    if (q.length) {
      html += `<div class="queue-title">Очередь найма:</div>`;
      q.forEach(item => {
        const left = Math.max(0, Math.floor((item.endTime - Date.now()) / 1000));
        html += `<div class="queue-item">${TROOP_TYPES[item.type]?.icon || ''} ${item.type} ×${item.count} — ${Game.formatTime(left)}</div>`;
      });
    }

    container.innerHTML = html;

    container.querySelectorAll('[data-recruit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = Game.recruitTroops(btn.dataset.recruit, parseInt(btn.dataset.count));
        this.toast(res.msg, res.ok);
        this.renderAll();
      });
    });

    container.querySelectorAll('[data-heal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = Game.healWounded(btn.dataset.heal, parseInt(btn.dataset.count));
        this.toast(res.msg, res.ok);
        this.renderAll();
      });
    });
  },

  renderHeroes() {
    const container = document.getElementById('tab-heroes');
    if (!container) return;
    let html = '<div class="section-title">🦸 Герои</div>';
    html += '<div class="hero-grid">';
    HERO_LIST.forEach(info => {
      const hero = GameState.data.heroes[info.id];
      if (!hero) return;
      const rar = HERO_RARITY[info.rarity];
      const need = rar.fragmentsToSummon;
      const summoned = hero.summoned;

      html += `<div class="hero-card" style="border-color:${rar.color}">`;
      html += `<div class="hero-icon" style="background:${rar.color}22;border-color:${rar.color}">${info.icon}</div>`;
      html += `<div class="hero-name">${info.name}</div>`;
      html += `<div class="hero-rarity" style="color:${rar.color}">${rar.name} · Поколение ${info.gen}</div>`;

      if (summoned) {
        html += `<div class="hero-level">Ур. ${hero.level}/${HERO_MAX_LEVEL}</div>`;
        html += `<div class="hero-frags">Фрагменты: ${hero.fragments}</div>`;
        const cost = heroLevelCost(hero.level);
        const can = hero.level < HERO_MAX_LEVEL && hero.fragments >= cost.fragments && (GameState.data.resources.gold || 0) >= cost.gold;
        html += `<button class="hero-btn ${can?'':'disabled'}" data-hero-levelup="${info.id}">Повысить (${cost.fragments}🧩 + ${Game.formatNum(cost.gold)}🪙)</button>`;
      } else {
        html += `<div class="hero-frags">${hero.fragments}/${need} 🧩</div>`;
        const can = hero.fragments >= need;
        html += `<button class="hero-btn ${can?'':'disabled'}" data-hero-summon="${info.id}">Призвать</button>`;
      }
      html += `<div class="hero-equip-slots">`;
      for (let i = 0; i < 4; i++) html += `<div class="hero-eq-slot">＋</div>`;
      html += `</div></div>`;
    });
    html += '</div>';
    container.innerHTML = html;

    container.querySelectorAll('[data-hero-summon]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = Game.summonHero(btn.dataset.heroSummon);
        this.toast(res.msg, res.ok);
        this.renderAll();
      });
    });
    container.querySelectorAll('[data-hero-levelup]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = Game.levelUpHero(btn.dataset.heroLevelup);
        this.toast(res.msg, res.ok);
        this.renderAll();
      });
    });
  },

  openGovernorModal() {
    let html = `<div class="bm-header">
      <div class="bm-icon" style="border-color:#c99a2e;background:linear-gradient(135deg,#7a1f2b,#3d0f15)">👑</div>
      <div class="bm-title">
        <h3>Губернатор</h3>
        <div class="bm-lvl">Сила: ${Game.formatNum(Game.computePower())} · VIP ${GameState.data.vip || 0}</div>
      </div>
    </div>`;
    html += `<div class="section-title" style="margin-top:0">Снаряжение губернатора</div>`;
    html += '<div class="gov-equip-grid">';
    GOV_EQUIPMENT_SLOTS.forEach(slot => {
      const eq = GameState.data.governorEquipment[slot.id] || { rarity: 0, tier: 0 };
      const rar = GOV_EQUIP_RARITY[eq.rarity];
      const color = rar ? rar.color : '#4a6aa0';
      html += `<div class="gov-eq-card" style="border-color:${color}">
        <div class="gov-eq-icon">${slot.icon}</div>
        <div class="gov-eq-name">${slot.name}</div>
        <div class="gov-eq-rarity" style="color:${color}">${rar ? rar.name + ' T' + eq.tier : 'Нет'}</div>
      </div>`;
    });
    html += '</div>';
    html += `<div class="section-title">Талисманы (18 слотов)</div>`;
    html += `<div class="placeholder" style="padding:14px;font-size:13px">🔮 Талисманы — следующий этап</div>`;

    document.getElementById('bmContent').innerHTML = html;
    document.getElementById('buildingModal').classList.remove('hidden');
  },

  openCrucibleModal() {
    const b = Game.getBuilding('aurumCrucible');
    this.checkCrucibleState();
    const c = GameState.data.crucible;
    const maxDay = CRUCIBLE.maxDailyExchanges(b.level);
    const maxWeek = CRUCIBLE.maxWeeklySuper(b.level);
    const exCost = CRUCIBLE.exchangeResources(b.level);
    const exReward = CRUCIBLE.exchangeReward(b.level);

    let html = `<div class="bm-header">
      <div class="bm-icon">✨</div>
      <div class="bm-title">
        <h3>Тигель аурума</h3>
        <div class="bm-lvl">Уровень ${b.level} · Обмены ${c.dailyExchangesUsed}/${maxDay} · Супер ${c.weeklySuperUsed}/${maxWeek}</div>
      </div>
    </div>`;

    html += `<div class="crucible-block">
      <div class="crucible-title">Обмен ресурсов → Аурум</div>
      <div class="crucible-cost">${this.resIcon('food')}${Game.formatNum(exCost.food)} ${this.resIcon('wood')}${Game.formatNum(exCost.wood)} ${this.resIcon('stone')}${Game.formatNum(exCost.stone)} ${this.resIcon('iron')}${Game.formatNum(exCost.iron)}</div>
      <div class="crucible-reward">Награда: ${exReward} ✨ аурума</div>
      <button id="crucibleExchangeBtn">Обменять</button>
    </div>`;

    const hasAurum = (GameState.data.resources.aurum || 0);
    const idx = Math.min(4, Math.floor(c.weeklySuperUsed / 20));
    const row = CRUCIBLE.superCostTable[idx];
    const discount = !c.firstSuperDiscountUsed;
    const costNow = discount ? Math.ceil(row.aurum / 2) : row.aurum;

    html += `<div class="crucible-block">
      <div class="crucible-title">Суперпереработка → Закалённый аурум</div>
      <div class="crucible-cost">Цена: ${costNow} ✨ аурума ${discount ? '(-50% первая за день)' : ''}</div>
      <div class="crucible-reward">Награда: ${row.hardened[0]}–${row.hardened[1]} 💎 закалённого аурума</div>
      <button id="crucibleSuperBtn" ${hasAurum >= costNow ? '' : 'disabled style="opacity:.5"'}>Суперпереработка</button>
    </div>`;

    document.getElementById('bmContent').innerHTML = html;
    document.getElementById('buildingModal').classList.remove('hidden');

    const exBtn = document.getElementById('crucibleExchangeBtn');
    if (exBtn) exBtn.addEventListener('click', () => {
      const res = Game.crucibleExchange();
      this.toast(res.msg, res.ok);
      this.openCrucibleModal();
    });

    const supBtn = document.getElementById('crucibleSuperBtn');
    if (supBtn) supBtn.addEventListener('click', () => {
      const res = Game.crucibleSuperExchange();
      this.toast(res.msg, res.ok);
      this.openCrucibleModal();
    });
  },

  checkCrucibleState() {
    if (window.Game && Game.checkCrucibleReset) Game.checkCrucibleReset();
  },

  resIcon(k) {
    return { food:'🌾', wood:'🪵', stone:'🪨', iron:'⛏️', gold:'🪙', aurum:'✨', hardenedAurum:'💎', aurumDust:'🌫️' }[k] || k;
  },

  toast(msg, ok) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast ' + (ok ? 'ok' : 'err');
    t.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.add('hidden'), 2000);
  },

  updateTimers() {
    document.querySelectorAll('[data-timer]').forEach(el => {
      const id = el.dataset.timer;
      const b = Game.getBuilding(id);
      if (!b || !b.timerEnd) return;
      const left = Math.max(0, Math.floor((b.timerEnd - Date.now()) / 1000));
      if (left <= 0) this.renderAll();
      else el.textContent = '⏳' + Game.formatTime(left);
    });

    const mt = document.querySelector('[data-modal-timer]');
    if (mt) {
      const id = mt.dataset.modalTimer;
      const b = Game.getBuilding(id);
      if (b && b.timerEnd) {
        const left = Math.max(0, Math.floor((b.timerEnd - Date.now()) / 1000));
        if (left <= 0) { this.closeBuildingModal(); this.renderAll(); }
        else mt.textContent = '⏳ Строится: ' + Game.formatTime(left);
      }
    }

    const q = GameState.data.troopsQueue || [];
    if (q.length) {
      document.querySelectorAll('.queue-item').forEach((el, idx) => {
        const item = q[idx];
        if (!item) return;
        const left = Math.max(0, Math.floor((item.endTime - Date.now()) / 1000));
        el.textContent = `${TROOP_TYPES[item.type]?.icon || ''} ${item.type} ×${item.count} — ${Game.formatTime(left)}`;
      });
    }
  }
};
