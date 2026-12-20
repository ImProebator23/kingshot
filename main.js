window.addEventListener('DOMContentLoaded', async () => {
  await FirebaseSync.init();

  const authModal = document.getElementById('authModal');
  const authLogin = document.getElementById('authLogin');
  const authPass = document.getElementById('authPass');
  const authBtnLogin = document.getElementById('authBtnLogin');
  const authBtnReg = document.getElementById('authBtnReg');
  const authMsg = document.getElementById('authMsg');

  function showMsg(text, ok) {
    authMsg.textContent = text;
    authMsg.style.color = ok ? '#7dff7d' : '#ff6b6b';
  }

  async function afterLogin() {
    const saved = await FirebaseSync.load();
    initState(saved);
    UI.renderAll();
    authModal.classList.add('hidden');
  }

  authBtnLogin.addEventListener('click', async () => {
    const login = authLogin.value.trim();
    const pass = authPass.value;
    const res = await FirebaseSync.login(login, pass);
    showMsg(res.msg, res.ok);
    if (res.ok) await afterLogin();
  });

  authBtnReg.addEventListener('click', async () => {
    const login = authLogin.value.trim();
    const pass = authPass.value;
    const res = await FirebaseSync.register(login, pass);
    showMsg(res.msg, res.ok);
    if (res.ok) await afterLogin();
  });

  // После входа — открываем профиль по клику
  const openGov = () => UI.openGovernorModal();
  const tbAv = document.querySelector('#topbar .tb-avatar');
  const tbInf = document.querySelector('#topbar .tb-info');
  if (tbAv) tbAv.addEventListener('click', openGov);
  if (tbInf) tbInf.addEventListener('click', openGov);

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    });
  });

  document.getElementById('bmClose').addEventListener('click', () => UI.closeBuildingModal());
  document.getElementById('buildingModal').addEventListener('click', e => {
    if (e.target.id === 'buildingModal') UI.closeBuildingModal();
  });

  Admin.init();

  setInterval(() => {
    if (GameState.data) { Game.tick(); UI.updateTimers(); }
  }, 1000);
  setInterval(() => {
    if (GameState.data) { UI.renderResources(); UI.renderTopbar(); }
  }, 2000);

  if ('serviceWorker' in navigator) {
    try { await navigator.serviceWorker.register('sw.js'); }
    catch (e) {}
  }
});