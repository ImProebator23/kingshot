window.Admin = {
  unlocked: false,
  open() {
    document.getElementById('adminModal').classList.remove('hidden');
    if (this.unlocked) {
      document.getElementById('adminLogin').classList.add('hidden');
      document.getElementById('adminPanel').classList.remove('hidden');
    }
  },
  close() { document.getElementById('adminModal').classList.add('hidden'); },
  init() {
    document.getElementById('btnAdmin').addEventListener('click', () => this.open());
    document.getElementById('adminClose').addEventListener('click', () => this.close());

    document.getElementById('adminLoginBtn').addEventListener('click', () => {
      const pass = document.getElementById('adminPass').value.trim();
      if (pass === 'ROOT') {
        this.unlocked = true;
        document.getElementById('adminLogin').classList.add('hidden');
        document.getElementById('adminPanel').classList.remove('hidden');
        UI.toast('Админ unlocked', true);
      } else {
        UI.toast('Неверный пароль', false);
      }
    });

    document.getElementById('admAddRes').addEventListener('click', () => {
      const map = {
        food:'admFood', wood:'admWood', stone:'admStone', iron:'admIron',
        gold:'admGold', aurum:'admAurum', hardenedAurum:'admHardened', aurumDust:'admDust'
      };
      let added = false;
      Object.entries(map).forEach(([key, inputId]) => {
        const el = document.getElementById(inputId);
        if (!el) return;
        const val = parseInt(el.value) || 0;
        if (val) {
          Game.addResource(key, val);
          el.value = '';
          added = true;
        }
      });
      if (added) { UI.renderAll(); UI.toast('Ресурсы добавлены', true); }
    });

    document.getElementById('admSetVip').addEventListener('click', () => {
      const v = parseInt(document.getElementById('admVip').value) || 0;
      GameState.data.vip = v;
      markDirty(); UI.renderAll();
      UI.toast('VIP = ' + v, true);
    });

    document.getElementById('admSpeedUp').addEventListener('click', () => {
      const now = Date.now();
      Object.values(GameState.data.buildings).forEach(b => {
        if (b.timerEnd && b.timerEnd > now) b.timerEnd = now;
      });
      (GameState.data.troopsQueue || []).forEach(t => t.endTime = now);
      markDirty(); Game.tick(); UI.renderAll();
      UI.toast('Таймеры ускорены', true);
    });

    document.getElementById('admHeroFrags').addEventListener('click', () => {
      const val = parseInt(document.getElementById('admHeroFragsInput').value) || 0;
      if (!val) return;
      HERO_LIST.forEach(h => Game.addHeroFragments(h.id, val));
      document.getElementById('admHeroFragsInput').value = '';
      UI.renderAll();
      UI.toast('Фрагменты +' + val + ' всем героям', true);
    });

    document.getElementById('admGovEquip').addEventListener('click', () => {
      GOV_EQUIPMENT_SLOTS.forEach(s => Game.setGovernorEquipment(s.id, 4, 1));
      UI.renderAll();
      UI.toast('Снаряжение губернатора: Золотой T1', true);
    });

    document.getElementById('admMaxAllBuildings').addEventListener('click', () => {
      BUILDING_TYPES.forEach(type => {
        const b = Game.getBuilding(type.id);
        if (b) { b.level = type.maxLevel; }
      });
      markDirty(); UI.renderAll();
      UI.toast('Все здания → 30 ур.', true);
    });

    document.getElementById('admAurumStages').addEventListener('click', () => {
      const stage = parseInt(document.getElementById('admAurumStagesInput').value) || 5;
      BUILDING_TYPES.forEach(type => {
        const b = Game.getBuilding(type.id);
        if (b && b.level >= type.maxLevel) {
          b.aurumStage = Math.min(AURUM_MAX_STAGES, Math.max(b.aurumStage, stage));
        }
      });
      markDirty(); UI.renderAll();
      UI.toast('Аурум-этапы установлены: ' + stage, true);
    });

    document.getElementById('admReset').addEventListener('click', () => {
      if (!confirm('Точно сбросить весь прогресс?')) return;
      if (FirebaseSync.enabled && FirebaseSync.playerRef) FirebaseSync.playerRef.remove();
      localStorage.removeItem('kingshot_player');
      location.reload();
    });
  }
};
