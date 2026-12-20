window.HERO_LIST = [
  { id: 'h_valora',   name: 'Валора',   gen: 1, rarity: 'gold',   icon: '👸' },
  { id: 'h_pan',      name: 'Пан',      gen: 1, rarity: 'purple', icon: '🧙' },
  { id: 'h_roman',    name: 'Роман',    gen: 1, rarity: 'blue',   icon: '🛡️' },
  { id: 'h_cassia',   name: 'Кассия',   gen: 2, rarity: 'gold',   icon: '🏹' },
  { id: 'h_ginevra',  name: 'Гвиневра', gen: 2, rarity: 'purple', icon: '⚔️' },
  { id: 'h_wilson',   name: 'Уилсон',   gen: 2, rarity: 'blue',   icon: '🔨' },
  { id: 'h_isnor',    name: 'Иснор',    gen: 3, rarity: 'gold',   icon: '🔥' },
  { id: 'h_ena',      name: 'Эна',      gen: 3, rarity: 'purple', icon: '🌿' },
  { id: 'h_olander',  name: 'Оландер',  gen: 3, rarity: 'blue',   icon: '🗡️' }
];

window.HERO_RARITY = {
  blue:   { name: 'Синий',      color: '#4a9eff', fragmentsToSummon: 10 },
  purple: { name: 'Фиолетовый', color: '#a855f7', fragmentsToSummon: 20 },
  gold:   { name: 'Золотой',    color: '#f5c518', fragmentsToSummon: 30 }
};

window.heroLevelCost = function(level) {
  return {
    gold: Math.floor(50 * Math.pow(1.25, level - 1)),
    fragments: Math.floor(2 * Math.pow(1.15, level - 1))
  };
};

window.HERO_MAX_LEVEL = 30;

window.heroPower = function(hero) {
  if (!hero || !hero.summoned) return 0;
  const rarityMul = { blue: 1, purple: 1.5, gold: 2 }[hero.rarity] || 1;
  return Math.floor(hero.level * 50 * rarityMul * (1 + (hero.stars - 1) * 0.2));
};

window.GOV_EQUIPMENT_SLOTS = [
  { id: 'helmet',  name: 'Шлем',      icon: '⛑️' },
  { id: 'watch',   name: 'Часы',      icon: '⌚' },
  { id: 'chest',   name: 'Нагрудник', icon: '🛡️' },
  { id: 'pants',   name: 'Штаны',     icon: '👖' },
  { id: 'ring',    name: 'Кольцо',    icon: '💍' },
  { id: 'staff',   name: 'Посох',     icon: '🪄' }
];

window.GOV_EQUIP_RARITY = {
  1: { name: 'Зелёный',    color: '#4ade80', power: 100 },
  2: { name: 'Синий',      color: '#4a9eff', power: 250 },
  3: { name: 'Фиолетовый', color: '#a855f7', power: 500 },
  4: { name: 'Золотой',    color: '#f5c518', power: 1000 }
};