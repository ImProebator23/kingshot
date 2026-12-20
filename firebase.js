window.FirebaseSync = {
  enabled: false,
  db: null,
  playerRef: null,

  async init() {
    const cfg = window.FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || !cfg.databaseURL) {
      this.enabled = false;
      return false;
    }
    await this.loadScript('https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js');
    await this.loadScript('https://www.gstatic.com/firebasejs/9.23.0/firebase-database-compat.js');
    firebase.initializeApp(cfg);
    this.db = firebase.database();
    this.enabled = true;
    return true;
  },

  loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  },

  async hash(str) {
    const buf = new TextEncoder().encode(str);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
  },

  // Проверка сложности пароля: ≥8 символов, буквы, цифры
  validateLogin(login) {
    if (!login || login.length < 3) return 'Логин минимум 3 символа';
    if (!/^[a-zA-Z0-9_]+$/.test(login)) return 'Логин: только латиница, цифры, _';
    return null;
  },
  validatePassword(pass) {
    if (!pass || pass.length < 8) return 'Пароль минимум 8 символов';
    if (!/[a-zA-Z]/.test(pass)) return 'Пароль должен содержать буквы';
    if (!/[0-9]/.test(pass)) return 'Пароль должен содержать цифры';
    return null;
  },

  async register(login, pass) {
    if (!this.enabled) return { ok: false, msg: 'Нет связи с Firebase' };
    const loginErr = this.validateLogin(login);
    if (loginErr) return { ok: false, msg: loginErr };
    const passErr = this.validatePassword(pass);
    if (passErr) return { ok: false, msg: passErr };

    const key = login.toLowerCase();
    const ref = this.db.ref('kingshot/accounts/' + key);
    const snap = await ref.once('value');
    if (snap.exists()) return { ok: false, msg: 'Логин занят' };

    const passHash = await this.hash(pass);
    await ref.set({ login: key, passHash, created: Date.now() });

    // создаём дефолтного игрока в его ветке
    const pRef = this.db.ref('kingshot/players/' + key);
    const pSnap = await pRef.once('value');
    if (!pSnap.exists()) {
      const def = createDefaultPlayer();
      BUILDING_TYPES.forEach(b => def.buildings[b.id] = { level: 1, aurumStage: 0, timerEnd: 0 });
      HERO_LIST.forEach(h => def.heroes[h.id] = { summoned: false, level: 1, stars: 1, fragments: 0 });
      GOV_EQUIPMENT_SLOTS.forEach(s => def.governorEquipment[s.id] = { rarity: 0, tier: 0 });
      def.name = login;
      await pRef.set(def);
    }

    GameState.playerId = key;
    this.playerRef = pRef;
    return { ok: true, msg: 'Аккаунт создан' };
  },

  async login(login, pass) {
    if (!this.enabled) return { ok: false, msg: 'Нет связи с Firebase' };
    const key = login.toLowerCase();
    const ref = this.db.ref('kingshot/accounts/' + key);
    const snap = await ref.once('value');
    if (!snap.exists()) return { ok: false, msg: 'Аккаунт не найден' };

    const passHash = await this.hash(pass);
    if (snap.val().passHash !== passHash) return { ok: false, msg: 'Неверный пароль' };

    GameState.playerId = key;
    this.playerRef = this.db.ref('kingshot/players/' + key);
    return { ok: true, msg: 'Вход выполнен' };
  },

  async load() {
    if (!this.enabled || !this.playerRef) return null;
    const snap = await this.playerRef.once('value');
    return snap.val();
  },

  save(data) {
    if (!this.enabled || !this.playerRef) return;
    this.playerRef.set(data).catch(err => console.error('[Firebase] save:', err));
  }
};