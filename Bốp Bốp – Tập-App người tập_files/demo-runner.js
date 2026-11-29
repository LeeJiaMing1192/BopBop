/* Demo-only controller. It is activated only by ?demo=1 and leaves normal app behavior unchanged. */
(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('demo') !== '1') return;

  const READY_KEY = 'bb.demo.ready';
  const DEMO_USER = { username: 'bopdemo', password: 'bopdemo1', name: 'Bố Demo' };
  const view = document.querySelector('#view');
  let pump = null;

  const textOf = el => (el && el.textContent || '').replace(/\s+/g, ' ').trim();
  const button = label => [...document.querySelectorAll('button')].find(b => textOf(b).includes(label));
  const waitFor = (fn, timeout = 18000) => new Promise((resolve, reject) => {
    const started = Date.now();
    const check = () => {
      let value = null;
      try { value = fn(); } catch (e) { /* app is still rendering */ }
      if (value) return resolve(value);
      if (Date.now() - started > timeout) return reject(new Error('Demo timeout: ' + timeout));
      window.setTimeout(check, 120);
    };
    check();
  });

  const stopPump = () => { if (pump) window.clearInterval(pump); pump = null; };
  const startPump = () => {
    stopPump();
    pump = window.setInterval(() => {
      const skip = button('Bỏ qua nghỉ');
      if (skip) { skip.click(); return; }
      const api = window.__bbApp;
      if (api && api.cur && api.cur.eng) api.step(1, .3);
    }, 70);
  };

  async function prepareDemoAccount() {
    let hasSession = true;
    try { await BB.api('/api/me'); } catch (e) { hasSession = false; }
    if (!hasSession) {
      try { await BB.api('/api/register', DEMO_USER); }
      catch (e) { await BB.api('/api/login', DEMO_USER); }
    }
    let patients = await BB.api('/api/patients');
    if (!patients.length) {
      const patient = await BB.api('/api/patients', { name: 'Bố Demo', call_name: 'Bố', sex: 'M', age: 62, program: 'dotquy', my_role: 'nguoinha' });
      patients = [patient];
    }
    try { localStorage.setItem('bb.app.p', String(patients[0].id)); } catch (e) { /* local storage optional */ }
  }

  async function answerPreSession() {
    await waitFor(() => button('Tiếp tục') && document.querySelectorAll('.seg.pain').length >= 2);
    document.querySelectorAll('.seg.pain').forEach(seg => seg.querySelector('[data-v="0"]')?.click());
    document.querySelector('.yn button:last-child')?.click();
    const next = button('Tiếp tục');
    if (next && !next.disabled) next.click();
  }

  function driveSession() {
    const tick = () => {
      const bodyText = textOf(view);
      if (document.querySelector('.tbl') || /Xong buổi tập|Buổi tập đã dừng/.test(bodyText)) {
        stopPump();
        return;
      }

      const intro = button('Bắt đầu bài này');
      if (intro) {
        intro.click();
        window.setTimeout(() => {
          const auto = button('Tự chạy mô phỏng');
          if (auto) { auto.click(); startPump(); }
        }, 180);
        return window.setTimeout(tick, 260);
      }

      const auto = button('Tự chạy mô phỏng');
      if (auto && auto.getAttribute('data-demo-clicked') !== '1') {
        auto.setAttribute('data-demo-clicked', '1');
        auto.click();
        startPump();
      }

      const afterExercise = document.querySelector('.seg.pain');
      if (!document.querySelector('canvas') && afterExercise && /Sau bài/.test(bodyText)) {
        afterExercise.querySelector('[data-v="0"]')?.click();
      }

      if (!document.querySelector('canvas') && /Cuối buổi/.test(bodyText)) {
        document.querySelectorAll('.seg.pain').forEach(seg => seg.querySelector('[data-v="0"]')?.click());
        const result = button('Xem kết quả');
        if (result && !result.disabled) result.click();
      }
      window.setTimeout(tick, 260);
    };
    tick();
  }

  async function run() {
    try {
      await waitFor(() => button('Bắt đầu buổi tập') || button('Tập thêm một buổi'));
      const start = button('Bắt đầu buổi tập') || button('Tập thêm một buổi');
      start.click();
      await answerPreSession();
      driveSession();
    } catch (e) {
      console.warn('[Bốp Bốp demo]', e);
    }
  }

  (async () => {
    try {
      if (sessionStorage.getItem(READY_KEY) !== '1') {
        await prepareDemoAccount();
        sessionStorage.setItem(READY_KEY, '1');
        window.location.reload();
        return;
      }
      sessionStorage.removeItem(READY_KEY);
      await run();
    } catch (e) {
      console.warn('[Bốp Bốp demo setup]', e);
    }
  })();
})();
