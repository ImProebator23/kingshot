window.Game = {
  addResource(key, amount) {
    GameState.data.resources[key] = Math.max(0, (GameState.data.resources[key] || 0) + amount);
    markDirty();
  },

  canAfford(cost) {
    const r = GameState.data.resources;
    return Object.keys(cost).every(k => (r[k] || 0) >= cost[k]);
  },

  spend(cost) {
    if (!this.canAfford(cost)) return false;
    Object.keys(cost).forEach(k => {
      GameState.data.resources[k] -= cost[k];
    });
    markDirty();
    return true;
  },

  getBuilding(id) { return GameState.data.buildings[id]; },

  isBuildingBusy(id) {
    const b = this.getBuilding(id);
    return b.timerEnd && b.timerEnd > Date.now();
  },

  getUpgradeCost(id) {
    const type = BUILDING_TYPES.find(b => b.id === id);
    const b = this.getBuilding(id);
    if (b.level >= type.maxLevel) {
      if (b.aurumStage >= AURUM_MAX_STAGES) return null;
      return aurumStageCost(type, b.aurumStage + 1);
    }
    return buildingCost(type, b.level);
  },

  getUpgradeTime(id) {
    const type = BUILDING_TYPES.find(b => b.id === id);
    const b = this.getBuilding(id);
    if (b.level >= type.maxLevel) {
      return 300 * Math.ceil((b.aurumStage + 1) / 5);
    }
    return buildingTime(type, b.level);
  },

  checkRequirements(id) {
    const type = BUILDING_TYPES.find(b => b.id === id);
    const b = this.getBuilding(id);
    if (!type || !type.requires) return { ok: true };

    const targetLevel = b.level >= type.maxLevel ? type.maxLevel : b.level + 1;
    const isAurumUpgrade = b.level >= type.maxLevel;

    for (const req of type.requires) {
      const reqType = BUILDING_TYPES.find(x => x.id === req.id);
      const reqBuilding = this.getBuilding(req.id);
      if (isAurumUpgrade && req.id === 'embassy' && id === 'cityCenter') {
        if (reqBuilding.aurumStage < b.aurumStage) {
          return { ok: false, msg: `Нужно: Посольство Аурум ${b.aurumStage} (сейчас ${reqBuilding.aurumStage})` };
        }
        continue;
      }
      const needLevel = Math.max(1, targetLevel + (req.levelOffset || 0));
      if (reqBuilding.level < needLevel) {
        return { ok: false, msg: `Нужно: ${reqType.name} до ур. ${needLevel} (сейчас ${reqBuilding.level})` };
      }
    }
    return { ok: true };
  },

  startUpgrade(id) {
    const type = BUILDING_TYPES.find(b => b.id === id);
    const b = this.getBuilding(id);
    if (this.isBuildingBusy(id)) return { ok: false, msg: 'Уже строится' };

    const reqCheck = this.checkRequirements(id);
    if (!reqCheck.ok) return reqCheck;

    const cost = this.getUpgradeCost(id);
    if (!cost) return { ok: false, msg: 'Максимальный уровень' };
    if (!this.canAfford(cost)) return { ok: false, msg: 'Не хватает ресурсов' };

    this.spend(cost);
    const time = this.getUpgradeTime(id);
    b.timerEnd = Date.now() + time * 1000;
    markDirty();
    return { ok: true, msg: 'Строительство начато' };
  },

  finishUpgrade(id) {
    const type = BUILDING_TYPES.find(b => b.id === id);
    const b = this.getBuilding(id);
    if (b.level >= type.maxLevel) {
      b.aurumStage = Math.min(AURUM_MAX_STAGES, b.aurumStage + 1);
    } else {
      b.level += 1;
    }
    b.timerEnd = 0;
    markDirty();
  },

  tick() {
    const now = Date.now();
    let changed = false;

    Object.keys(GameState.data.buildings).forEach(id => {
      const b = GameState.data.buildings[id];
      if (b.timerEnd && b.timerEnd <= now) {
        this.finishUpgrade(id);
        changed = true;
      }
    });

    const q = GameState.data.troopsQueue || [];
    const done = q.filter(t => t.endTime <= now);
    if (done.length) {
      done.forEach(t => {
        GameState.data.troops[t.type] = (GameState.data.troops[t.type] || 0) + t.count;
      });
      GameState.data.troopsQueue = q.filter(t => t.endTime > now);
      changed = true;
    }

    if (this.checkCrucibleReset()) changed = true;
    if (changed) markDirty();
  },

  checkCrucibleReset() {
    const c = GameState.data.crucible;
    const now = Date.now();
    let changed = false;
    const dayMs = 24 * 3600 * 1000;
    const weekMs = 7 * dayMs;

    if (!c.lastDailyReset || now - c.lastDailyReset >= dayMs) {
      c.dailyExchangesUsed = 0;
      c.firstSuperDiscountUsed = false;
      c.lastDailyReset = now;
      changed = true;
    }
    if (!c.lastWeeklyReset || now - c.lastWeeklyReset >= weekMs) {
      c.weeklySuperUsed = 0;
      c.lastWeeklyReset = now;
      changed = true;
    }
    return changed;
  },

  crucibleExchange() {
    this.checkCrucibleReset();
    const c = GameState.data.crucible;
    const b = this.getBuilding('aurumCrucible');
    if (b.level < 5) return { ok: false, msg: 'Тигель: нужен 5 ур.' };
    const max = CRUCIBLE.maxDailyExchanges(b.level);
    if (c.dailyExchangesUsed >= max) return { ok: false, msg: `Лимит обменов: ${max}/день` };

    const cost = CRUCIBLE.exchangeResources(b.level);
    if (!this.canAfford(cost)) return { ok: false, msg: 'Не хватает ресурсов' };
    this.spend(cost);
    const reward = CRUCIBLE.exchangeReward(b.level);
    this.addResource('aurum', reward);
    c.dailyExchangesUsed += 1;
    markDirty();
    return { ok: true, msg: `Получено ${reward} аурума` };
  },

  crucibleSuperExchange() {
    this.checkCrucibleReset();
    const c = GameState.data.crucible;
    const b = this.getBuilding('aurumCrucible');
    const cc = this.getBuilding('cityCenter');
    if (cc.aurumStage < 25) return { ok: false, msg: 'Нужен 6-й уровень аурума (этап 25)' };
    const max = CRUCIBLE.maxWeeklySuper(b.level);
    if (c.weeklySuperUsed >= max) return { ok: false, msg: `Лимит суперпереработок: ${max}/нед.` };

    const idx = Math.min(4, Math.floor(c.weeklySuperUsed / 20));
    const row = CRUCIBLE.superCostTable[idx];
    const aurumCost = c.firstSuperDiscountUsed ? row.aurum : Math.ceil(row.aurum / 2);
    if ((GameState.data.resources.aurum || 0) < aurumCost) return { ok: false, msg: `Нужно ${aurumCost} аурума` };

    this.spend({ aurum: aurumCost });
    const [minH, maxH] = row.hardened;
    const gain = Math.floor(minH + Math.random() * (maxH - minH + 1));
    this.addResource('hardenedAurum', gain);
    c.weeklySuperUsed += 1;
    c.firstSuperDiscountUsed = true;
    markDirty();
    return { ok: true, msg: `Получено ${gain} закалённого аурума` };
  },

  computePower() {
    let power = 0;
    BUILDING_TYPES.forEach(type => {
      const b = GameState.data.buildings[type.id];
      if (!b) return;
      power += b.level * type.powerPerLevel;
      power += b.aurumStage * type.powerPerLevel * 2;
    });
    const t = GameState.data.troops;
    power += (t.infantry + t.archer + t.cavalry) * 10;
    HERO_LIST.forEach(h => {
      const hero = GameState.data.heroes[h.id];
      if (hero && hero.summoned) {
        power += heroPower({ ...hero, rarity: h.rarity });
      }
    });
    GOV_EQUIPMENT_SLOTS.forEach(s => {
      const eq = GameState.data.governorEquipment[s.id];
      if (eq && eq.rarity > 0) {
        const rar = GOV_EQUIP_RARITY[eq.rarity];
        if (rar) power += rar.power * eq.tier;
      }
    });
    power += (GameState.data.vip || 0) * 500;
    return power;
  },

  getTroopCapacity(type) {
    const bId = TROOP_TYPES[type].building;
    const b = this.getBuilding(bId);
    return troopCapacity(b.level, b.aurumStage || 0);
  },

  getTroopCount(type) {
    let total = GameState.data.troops[type] || 0;
    (GameState.data.troopsQueue || []).forEach(q => {
      if (q.type === type) total += q.count;
    });
    return total;
  },

  recruitTroops(type, count) {
    const info = TROOP_TYPES[type];
    if (!info) return { ok: false, msg: 'Неизвестный тип войск' };
    const cap = this.getTroopCapacity(type);
    const current = this.getTroopCount(type);
    if (current + count > cap) return { ok: false, msg: `Лимит ${info.name}: ${cap}` };

    const cost = {};
    Object.keys(info.costPer).forEach(k => cost[k] = info.costPer[k] * count);
    if (!this.canAfford(cost)) return { ok: false, msg: 'Не хватает ресурсов' };
    this.spend(cost);

    const totalSec = info.timePer * count;
    const queue = GameState.data.troopsQueue || [];
    const lastEnd = queue.length ? Math.max(...queue.map(t => t.endTime)) : Date.now();
    queue.push({ type, count, endTime: lastEnd + totalSec * 1000 });
    GameState.data.troopsQueue = queue;
    markDirty();
    return { ok: true, msg: 'Найм начат' };
  },

  healWounded(type, count) {
    const wounded = GameState.data.wounded[type] || 0;
    if (count > wounded) return { ok: false, msg: 'Недостаточно раненых' };
    const cost = { food: 5 * count, gold: 2 * count };
    if (!this.canAfford(cost)) return { ok: false, msg: 'Не хватает ресурсов' };
    this.spend(cost);
    GameState.data.wounded[type] -= count;
    GameState.data.troops[type] = (GameState.data.troops[type] || 0) + count;
    markDirty();
    return { ok: true, msg: 'Раненые вылечены' };
  },

  getHero(id) { return GameState.data.heroes[id]; },

  addHeroFragments(id, count) {
    const hero = GameState.data.heroes[id];
    if (!hero) return;
    hero.fragments += count;
    markDirty();
  },

  summonHero(id) {
    const info = HERO_LIST.find(h => h.id === id);
    const hero = GameState.data.heroes[id];
    if (!info || !hero) return { ok: false, msg: 'Герой не найден' };
    if (hero.summoned) return { ok: false, msg: 'Уже призван' };
    const need = HERO_RARITY[info.rarity].fragmentsToSummon;
    if (hero.fragments < need) return { ok: false, msg: `Нужно ${need} фрагментов` };
    hero.fragments -= need;
    hero.summoned = true;
    markDirty();
    return { ok: true, msg: `${info.name} призван!` };
  },

  levelUpHero(id) {
    const info = HERO_LIST.find(h => h.id === id);
    const hero = GameState.data.heroes[id];
    if (!info || !hero) return { ok: false, msg: 'Герой не найден' };
    if (!hero.summoned) return { ok: false, msg: 'Сначала призови героя' };
    if (hero.level >= HERO_MAX_LEVEL) return { ok: false, msg: 'Максимальный уровень' };

    const cost = heroLevelCost(hero.level);
    if (hero.fragments < cost.fragments) return { ok: false, msg: `Нужно ${cost.fragments} фрагментов` };
    if (!this.canAfford({ gold: cost.gold })) return { ok: false, msg: 'Не хватает золота' };

    this.spend({ gold: cost.gold });
    hero.fragments -= cost.fragments;
    hero.level += 1;
    markDirty();
    return { ok: true, msg: `${info.name} → ур. ${hero.level}` };
  },

  setGovernorEquipment(slotId, rarity, tier) {
    const eq = GameState.data.governorEquipment[slotId];
    if (!eq) return;
    eq.rarity = rarity;
    eq.tier = tier;
    markDirty();
  },

  formatTime(sec) {
    if (sec <= 0) return '0с';
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    if (d) return `${d}д ${h}ч ${m}м`;
    if (h) return `${h}ч ${m}м ${s}с`;
    if (m) return `${m}м ${s}с`;
    return `${s}с`;
  },

  formatNum(n) {
    n = Math.floor(n);
    if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
    return n.toString();
  }
};
