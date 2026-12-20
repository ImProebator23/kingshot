window.BUILDING_TYPES = [
  { id: 'cityCenter',    name: 'Центр города',     icon: '🏛️', maxLevel: 30, time: 120,  costMul: 1.0,  powerPerLevel: 100, requires: [{ id: 'embassy', levelOffset: 0 }] },
  { id: 'embassy',       name: 'Посольство',       icon: '🏯', maxLevel: 30, time: 90,   costMul: 0.8,  powerPerLevel: 60  },
  { id: 'academy',       name: 'Академия',         icon: '🎓', maxLevel: 30, time: 100,  costMul: 0.9,  powerPerLevel: 80,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
  { id: 'barracks',      name: 'Казармы',          icon: '⚔️', maxLevel: 30, time: 80,   costMul: 0.7,  powerPerLevel: 50,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
  { id: 'archery',       name: 'Стрельбище',       icon: '🏹', maxLevel: 30, time: 80,   costMul: 0.7,  powerPerLevel: 50,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
  { id: 'stable',        name: 'Конюшня',          icon: '🐎', maxLevel: 30, time: 80,   costMul: 0.7,  powerPerLevel: 50,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
  { id: 'commandCenter', name: 'Командный центр',  icon: '🎯', maxLevel: 30, time: 100,  costMul: 0.9,  powerPerLevel: 70,  requires: [{ id: 'cityCenter', levelOffset: -1 }] },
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

window.aurumStageCost = function(building, stage) {
  const mul = Math.pow(1.15, stage - 1) * building.costMul;
  return {
    aurum: Math.floor(50 * mul),
    hardenedAurum: stage > 10 ? Math.floor(5 * Math.pow(1.12, stage - 11)) : 0
  };
};

window.TROOP_TYPES = {
  infantry: { name: 'Пехота',   icon: '🛡️', building: 'barracks', timePer: 3, costPer: { food: 10, wood: 5, iron: 3, gold: 1 } },
  archer:   { name: 'Лучники',  icon: '🏹', building: 'archery',  timePer: 3, costPer: { food: 10, wood: 5, iron: 3, gold: 1 } },
  cavalry:  { name: 'Конница',  icon: '🐎', building: 'stable',   timePer: 5, costPer: { food: 15, wood: 8, iron: 5, gold: 2 } }
};

window.troopTier = function(level) {
  if (level >= 28) return 10;
  return Math.max(1, Math.floor((level - 1) / 3) + 1);
};

window.troopCapacity = function(level) {
  return Math.floor(100 * level * (1 + (troopTier(level) - 1) * 0.15));
};

window.hospitalCapacity = function(level) {
  return Math.floor(200 * level * (1 + (level - 1) * 0.05));
};

window.marchCapacity = function(level) {
  return Math.floor(1000 * level);
};