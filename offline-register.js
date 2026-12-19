// Register Home and Play together, without forcing a running round to reload.
(() => {
  if (!('serviceWorker' in navigator) || !window.isSecureContext ||
      new URLSearchParams(location.search).get('walk') === '1') return;
  const root = new URL('./', document.currentScript.src);
  const build = 'ux-r451213';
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
  // Ask the active worker, never an installing cache that happens to exist.
  function ask(reg, retry) {
    if (!reg?.active || reg.active.state !== 'activated') return Promise.resolve(null);
    return new Promise(resolve => {
      const channel = new MessageChannel();
      const finish = result => { clearTimeout(timer); channel.port1.close(); resolve(result); };
      const timer = setTimeout(() => finish(null), retry ? 45000 : 2500);
      channel.port1.onmessage = event => finish(event.data);
      try { reg.active.postMessage({type:'roscommon:offline', retry}, [channel.port2]); }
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
    if (regs.some(reg => !reg)) return {state:full ? 'full' : 'unavailable'};
    if (retry) await Promise.all(regs.map(reg =>
      reg.installing || reg.waiting ? null : reg.update().catch(() => {})));
    const [home, play] = await Promise.all(regs.map((reg,i) => ask(reg, retry && i === 1)));
    if (full) return {state:'full'};
    if (regs.some(reg => reg.waiting)) return {state:'waiting'};
    if (regs.some(reg => reg.installing || reg.active?.state === 'activating')) return {state:'saving'};
    if (![home,play].every(result => result?.core && result.build === build)) return {state:'unverified'};
    return {state:play.maps === play.total && play.total === 18 ? 'ready' : 'partial', maps:play.maps};
  };
  // Repair incomplete map pairs on reconnect, including in an existing round.
  window.addEventListener('online', async () => {
    const [, play] = await registrations;
    await ask(play, true);
  });
})();
