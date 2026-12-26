// Register Home and Play together, without forcing a running round to reload.
(() => {
  if (!('serviceWorker' in navigator) || !window.isSecureContext ||
      new URLSearchParams(location.search).get('walk') === '1') return;
  const root = new URL('./', document.currentScript.src);
  const build = 'ux-r451317r1';
  const sw = navigator.serviceWorker;
  const scripts = ['sw.js','play/sw.js'];
  let full = false;
  sw.addEventListener('message', event => {
    if (event.data?.type === 'roscommon:offline-full' && event.data.build === build &&
        scripts.some(name => new URL(name, root).href === event.source?.scriptURL)) full = true;
  });
  const register = async script => {
    const url = new URL(script, root);
    try { return await sw.register(url, {updateViaCache:'none'}); }
    catch {
      const current = await sw.getRegistration(url).catch(() => null);
      return current?.scope === new URL('./', url).href ? current : null;
    }
  };
  let registrations = Promise.all(scripts.map(register));
  let updateDismissed = false, reloading = false, pendingRegs = null;
  const inPlayApp = /\/play\/(?:(?:index|round)(?:\.html)?)?$/i.test(location.pathname);
  const playing = () => inPlayApp && (document.body?.dataset.route === 'play' || location.hash === '#play');
  function canShowUpdateBanner() {
    if (playing()) return false;
    if (!inPlayApp) {
      // Never interrupt a first-time visitor on the public Welcome screen with an update bar.
      try { if (!localStorage.getItem('roscommon.member.v1')) return false; } catch { return false; }
      return !document.body?.classList.contains('is-welcome-hybrid');
    }
    const h = (location.hash || '').replace(/^#/, '');
    if (h && h !== 'home') return false;
    if (document.querySelector('.ch-is-playing')) return false;
    const rr = document.getElementById('roundRow');
    if (rr && !rr.hidden) return false;
    return true;
  }
  function syncUpdateBanner(regs) {
    if (regs) pendingRegs = regs;
    const existing = document.getElementById('rgUpdateBanner');
    if (!canShowUpdateBanner()) { existing?.remove(); return; }
    if (pendingRegs?.some(reg => reg?.waiting)) showUpdateBanner(pendingRegs);
  }
  function showUpdateBanner(regs, force = false) {
    if (updateDismissed || !document.body || document.getElementById('rgUpdateBanner')) return;
    if (!force && !canShowUpdateBanner()) { pendingRegs = regs; return; }
    const bar = document.createElement('div');
    bar.id = 'rgUpdateBanner';
    bar.setAttribute('role', 'status');
    bar.setAttribute('aria-live', 'polite');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(74px + env(safe-area-inset-bottom,0px));margin:0 auto;max-width:440px;z-index:9999;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px 10px 14px;border-radius:14px;background:#102921;color:#f4f2ea;border:1px solid #e4c780;box-shadow:0 10px 28px rgba(0,0,0,.45);font:600 15px/1.25 "Hanken Grotesk",system-ui,sans-serif;';
    bar.innerHTML = '<span>New version ready</span>' +
      '<span style="display:flex;align-items:center;gap:6px;flex:none;">' +
      '<button type="button" data-upd="later" style="min-height:40px;padding:0 10px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:transparent;color:#d6dfd9;font:600 14px/1 inherit;cursor:pointer;">Later</button>' +
      '<button type="button" data-upd="refresh" style="min-height:40px;padding:0 14px;border-radius:10px;border:0;background:#e4c780;color:#0f241c;font:700 14px/1 inherit;cursor:pointer;">Refresh</button></span>';
    bar.addEventListener('click', e => {
      const btn = e.target.closest('[data-upd]');
      if (!btn) return;
      if (btn.dataset.upd === 'later') { updateDismissed = true; bar.remove(); return; }
      btn.disabled = true; btn.textContent = 'Updating…';
      let sent = false;
      for (const reg of regs || []) {
        if (reg?.waiting) { try { reg.waiting.postMessage({type:'roscommon:skip-waiting'}); sent = true; } catch {} }
      }
      if (!sent) location.reload();
      else setTimeout(() => { if (!reloading && !playing()) location.reload(); }, 1800);
    });
    document.body.appendChild(bar);
  }
  function watchUpdates(regs) {
    const notify = () => {
      pendingRegs = regs;
      if (regs.some(reg => reg?.waiting)) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => syncUpdateBanner(regs), {once:true});
        else syncUpdateBanner(regs);
      }
    };
    notify();
    window.addEventListener('hashchange', () => setTimeout(() => syncUpdateBanner(), 120));
    // Moving from Home to a hole uses pushState, which emits no hashchange.
    if (inPlayApp && document.body && typeof MutationObserver === 'function') {
      new MutationObserver(() => { if (pendingRegs) syncUpdateBanner(); })
        .observe(document.body, {attributeFilter:['data-route']});
    }
    for (const reg of regs) {
      if (!reg) continue;
      reg.addEventListener('updatefound', () => {
        const next = reg.installing;
        if (!next) return;
        next.addEventListener('statechange', () => {
          if (next.state === 'installed' && sw.controller) notify();
        });
      });
    }
  }
  sw.addEventListener('controllerchange', () => {
    if (reloading || playing() || !document.getElementById('rgUpdateBanner')) return;
    reloading = true;
    location.reload();
  });
  registrations.then(watchUpdates);
  window.roscommonShowUpdatePrompt = () => registrations.then(regs => { updateDismissed = false; showUpdateBanner(regs, true); });
  // Ask the active worker, never an installing cache that happens to exist.
  function ask(reg, retry, progress=false) {
    // An installing worker can report progress, never readiness.
    const worker = progress ? reg?.installing : reg?.active;
    if (!worker || (!progress && worker.state !== 'activated')) return Promise.resolve(null);
    return new Promise(resolve => {
      const channel = new MessageChannel();
      const finish = result => { clearTimeout(timer); channel.port1.close(); resolve(result); };
      const timer = setTimeout(() => finish(null), progress ? 950 : retry ? 45000 : 2500);
      channel.port1.onmessage = event => finish(event.data);
      try { worker.postMessage({type:'roscommon:offline', retry}, [channel.port2]); }
      catch { finish(null); }
    });
  }
  window.roscommonOffline = async (retry = false) => {
    if (retry) {
      full = false;
      // A failed first install may leave no registration to update.
      registrations = Promise.all(scripts.map(register));
    }
    const regs = await registrations;
    if (regs.some(reg => !reg)) return {state:full ? 'full' : 'unverified'};
    if (retry) await Promise.all(regs.map(reg =>
      reg.installing || reg.waiting ? null : reg.update().catch(() => {})));
    const [home, play] = await Promise.all(regs.map((reg,i) => ask(reg, retry && i === 1)));
    if (full) return {state:'full'};
    if (regs.some(reg => reg.waiting)) return {state:'waiting'};
    if (regs.some(reg => reg.installing || reg.active?.state === 'activating')) {
      const current = regs[1].installing ? await ask(regs[1],false,true) : play;
      return {state:'saving', maps:current?.build === build ? current.maps : undefined,
        core:!!(home?.core && home.build === build && current?.core && current.build === build)};
    }
    if (![home,play].every(result => result?.core && result.build === build)) return {state:'unverified'};
    // Scoring is ready. The hole maps are still arriving.
    if (play.maps < play.total && (play.busy || topping && !stuck) && navigator.onLine !== false) return {state:'saving', maps:play.maps, core:true, scoring:true};
    return {state:play.maps === play.total && play.total === 18 ? 'ready' : 'partial', maps:play.maps};
  };
  // 45.12.94: scoring is saved first. While the app is open with signal this asks for what is still missing: every hole
  // map, then the pictures and 3D models. It also starts a first save again if the browser or the signal cut it short.
  const pause = ms => new Promise(done => setTimeout(done, ms));
  let topping = false, stuck = false;
  async function topUp() {
    if (topping) return;
    topping = true;
    stuck = false;
    try {
      let idle = 0, before = '';
      for (let turn = 0; turn < 240 && idle < 6; turn++) {
        if (navigator.onLine === false) return;
        const regs = await registrations;
        if (regs.some(reg => !reg?.active)) {
          if (regs.some(reg => reg?.installing || reg?.waiting)) { await pause(3000); continue; }
          if (turn) idle++;
          await pause(Math.min(120000, 10000 * 2 ** idle));
          if (navigator.onLine === false) return;
          registrations = Promise.all(scripts.map(register));
          continue;
        }
        const [home, play] = regs;
        const maps = await ask(play, true);
        let left = maps && maps.maps < maps.total ? 'maps ' + maps.maps : '';
        if (maps && !left) {
          const pictures = await ask(home, 'all');
          if (pictures?.rest) left = 'pictures ' + pictures.rest;
          else {
            const models = await ask(play, 'all');
            if (models && !models.rest) return;
            left = 'models ' + models?.rest;
          }
        }
        idle = left && left === before ? idle + 1 : 0;
        before = left;
        stuck = idle > 0;
        await pause(idle ? 5000 * 2 ** idle : 3000);
      }
    } catch { /* The offline row still reports what is saved, and offers Retry. */ }
    finally { topping = false; }
  }
  // Opening Play alone never refreshed Home's copy, so the two could sit on different releases. Ask for both, once a visit.
  registrations.then(async regs => {
    await Promise.all(regs.map(reg => reg?.active && navigator.onLine !== false ? reg.update().catch(() => {}) : null));
    topUp();
  });
  window.addEventListener('online', topUp);
})();
