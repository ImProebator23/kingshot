window.BUILDING_TYPES = [
  { id: 'cityCenter',    name: 'Центр города',     icon: '🏛️', maxLevel: 30, time: 120,  costMul: 1.0,  powerPerLevel: 100, requires: [{ id: 'embassy', levelOffset: 0 }] },
  { id: 'embassy',       name: 'Посольство',       icon: '🏯', maxLevel: 30, time: 90,   costMul: 0.8,  powerPerLevel: 60  },
  { id: 'academy',       name: 'Академия',         icon: '🎓', maxLevel: 30, time: 100,  costMul: 0.9,  powerPerLevel: 80,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
  { id: 'barracks',      name: 'Казармы',          icon: '⚔️', maxLevel: 30, time: 80,   costMul: 0.7,  powerPerLevel: 50,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
  { id: 'archery',       name: 'Стрельбище',       icon: '🏹', maxLevel: 30, time: 80,   costMul: 0.7,  powerPerLevel: 50,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
  { id: 'stable',        name: 'Конюшня',          icon: '🐎', maxLevel: 30, time: 80,   costMul: 0.7,  powerPerLevel: 50,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
  { id: 'commandCenter', name: 'Командный центр',  icon: '🎯', maxLevel: 30, time: 100,  costMul: 0.9,  powerPerLevel: 70,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
  { id: 'warAcademy',    name: 'Военная академия', icon: '🎖️', maxLevel: 30, time: 120,  costMul: 1.0,  powerPerLevel: 90,  requires: [{ id: 'cityCenter', levelOffset: 0 }] },
  { id: 'lumberMill',    name: 'Лесопилка',        icon: '🪵', maxLevel: 30, time: 60,   costMul: 0.5,  powerPerLevel: 30  },
  { id: 'quarry',        name: 'Каменоломня',      icon: '🪨', maxLevel: 30, time: 60,   costMul: 0.5,  powerPerLevel: 30  },
  { id: 'ironMine',      name: 'Рудник',           icon: '⛏️', maxLevel: 30, time: 60,   costMul: 0.5,  powerPerLevel: 30  },
  { id: 'farm',          name: 'Кухня',            icon: '🍞', maxLevel: 30, time: 60,   costMul: 0.5,  powerPerLevel: 30  },
  { id: 'warehouse',     name: 'Склад',            icon: '📦', maxLevel: 30, time: 70,   costMul: 0.6,  powerPerLevel: 40  },
  { id: 'hospital',      name: 'Лазарет',          icon: '🏥', maxLevel: 30, time: 70,   costMul: 0.6,  powerPerLevel: 40,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
  { id: 'wall',          name: 'Стена',            icon: '🧱', maxLevel: 30, time: 90,   costMul: 0.8,  powerPerLevel: 55,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
  { id: 'watchtower',    name: 'Сторожевая башня', icon: '🗼', maxLevel: 30, time: 90,   costMul: 0.8,  powerPerLevel: 55,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
  { id: 'tavern',        name: 'Таверна',          icon: '🍺', maxLevel: 30, time: 70,   costMul: 0.6,  powerPerLevel: 35  },
  { id: 'aurumCrucible', name: 'Тигель аурума',    icon: '✨', maxLevel: 30, time: 150,  costMul: 1.2,  powerPerLevel: 120, requires: [{ id: 'cityCenter', levelOffset: 0 }] }
];

window.AURUM_MAX_STAGES = 50;

window.buildingCost = function(building, level) {
  const base = { food: 100, wood: 100, stone: 60, iron: 40, gold: 20 };
  const mul = Math.pow(1.35, level - 1) * building.costMul;
  return {
    food:  Math.floor(base.food  * mul),
    wood:  Math.floor(base.wood  * mul),
    stone: Math.floor(base.stone * mul),
    iron:  Math.floor(base.iron  * mul),
    gold:  Math.floor(base.gold  * mul)
  };
};

window.buildingTime = function(building, level) {
  return Math.floor(building.time * Math.pow(1.18, level - 1));
};

// Затраты аурума на ОДИН ЭТАП (stage 1..50). С 6-го уровня аурума (stage 26+) нужен закалённый аурум.
window.aurumStageCost = function(building, stage) {
  const aurumLevel = Math.ceil(stage / 5);
  const baseAurum = Math.floor(50 * Math.pow(1.18, stage - 1) * building.costMul);
  return {
    aurum: baseAurum,
    hardenedAurum: aurumLevel >= 6 ? Math.max(1, Math.floor(baseAurum * 0.08)) : 0
  };
};

// ---------- ВОЙСКА ----------
window.TROOP_TYPES = {
  infantry: { name: 'Пехота',   icon: '🛡️', building: 'barracks', timePer: 3, costPer: { food: 10, wood: 5, iron: 3, gold: 1 } },
  archer:   { name: 'Лучники',  icon: '🏹', building: 'archery',  timePer: 3, costPer: { food: 10, wood: 5, iron: 3, gold: 1 } },
  cavalry:  { name: 'Конница',  icon: '🐎', building: 'stable',   timePer: 5, costPer: { food: 15, wood: 8, iron: 5, gold: 2 } }
};

window.troopTier = function(level, aurumStage = 0) {
  if (level >= 28) {
    return aurumStage >= 5 ? 11 : 10;
  }
  return Math.max(1, Math.floor((level - 1) / 3) + 1);
};

window.troopCapacity = function(level, aurumStage = 0) {
  const base = Math.floor(100 * level * (1 + (troopTier(level, aurumStage) - 1) * 0.15));
  return base + aurumStage * 200;
};

window.hospitalCapacity = function(level, aurumStage = 0) {
  return Math.floor(200 * level * (1 + (level - 1) * 0.05)) + aurumStage * 300;
};

window.marchCapacity = function(level, aurumStage = 0) {
  return Math.floor(1000 * level) + aurumStage * 1000;
};

// ---------- ТИГЕЛЬ АУРУМА ----------
window.CRUCIBLE = {
  maxDailyExchanges: function(level) { return Math.min(8, 5 + Math.floor(level / 10)); },
  maxWeeklySuper: function(level) { return level >= 28 ? 100 : 50; },
  exchangeResources: function(level) {
    const amount = Math.floor(5000 * level);
    return { food: amount, wood: amount, stone: amount, iron: amount };
  },
  exchangeReward: function(level) { return Math.max(1, Math.floor(level / 6)); },
  superCostTable: [
    { from: 1,  to: 20,  aurum: 20,  hardened: [1,3] },
    { from: 21, to: 40,  aurum: 50,  hardened: [2,3] },
    { from: 41, to: 60,  aurum: 100, hardened: [3,6] },
    { from: 61, to: 80,  aurum: 130, hardened: [3,9] },
    { from: 81, to: 100, aurum: 160, hardened: [3,12] }
  ]
};
