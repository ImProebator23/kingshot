window.GameState = {
  playerId: null,
  data: null,
  dirty: false,
  saveTimer: null
};

window.createDefaultPlayer = function() {
  return {
    name: 'Губернатор',
    vip: 0,
    vipPoints: 0,
    resources: {
      food: 5000,
      wood: 5000,
      stone: 3000,
      iron: 2000,
      gold: 1000,
      aurum: 0,
      hardenedAurum: 0,
      aurumDust: 0
    },
    buildings: {},
    troops: { infantry: 0, archer: 0, cavalry: 0 },
    wounded: { infantry: 0, archer: 0, cavalry: 0 },
    troopsQueue: [],
    heroes: {},
    governorEquipment: {},
    crucible: {
      dailyExchangesUsed: 0,
      weeklySuperUsed: 0,
      lastDailyReset: 0,
      lastWeeklyReset: 0,
      firstSuperDiscountUsed: false
    },
    lastTick: Date.now()
  };
};

window.initState = function(saved) {
  const def = createDefaultPlayer();
  if (!saved) {
    BUILDING_TYPES.forEach(b => {
      def.buildings[b.id] = { level: 1, aurumStage: 0, timerEnd: 0 };
    });
    HERO_LIST.forEach(h => {
      def.heroes[h.id] = { summoned: false, level: 1, stars: 1, fragments: 0 };
    });
    GOV_EQUIPMENT_SLOTS.forEach(s => {
      def.governorEquipment[s.id] = { rarity: 0, tier: 0 };
    });
    GameState.data = def;
  } else {
    GameState.data = Object.assign(def, saved);
    GameState.data.resources = Object.assign(def.resources, saved.resources || {});
    GameState.data.troops = Object.assign(def.troops, saved.troops || {});
    GameState.data.wounded = Object.assign(def.wounded, saved.wounded || {});
    GameState.data.heroes = Object.assign(def.heroes, saved.heroes || {});
    GameState.data.governorEquipment = Object.assign(def.governorEquipment, saved.governorEquipment || {});
    GameState.data.crucible = Object.assign(def.crucible, saved.crucible || {});
    if (!GameState.data.buildings) GameState.data.buildings = {};

    BUILDING_TYPES.forEach(b => {
      if (!GameState.data.buildings[b.id]) {
        GameState.data.buildings[b.id] = { level: 1, aurumStage: 0, timerEnd: 0 };
      }
    });
    HERO_LIST.forEach(h => {
      if (!GameState.data.heroes[h.id]) {
        GameState.data.heroes[h.id] = { summoned: false, level: 1, stars: 1, fragments: 0 };
      }
    });
    GOV_EQUIPMENT_SLOTS.forEach(s => {
      if (!GameState.data.governorEquipment[s.id]) {
        GameState.data.governorEquipment[s.id] = { rarity: 0, tier: 0 };
      }
    });
  }
};

window.markDirty = function() {
  if (!GameState.playerId) return;
  GameState.dirty = true;
  if (GameState.saveTimer) clearTimeout(GameState.saveTimer);
  GameState.saveTimer = setTimeout(() => {
    if (window.FirebaseSync && FirebaseSync.enabled) {
      FirebaseSync.save(GameState.data);
    }
    GameState.dirty = false;
  }, 800);
};
