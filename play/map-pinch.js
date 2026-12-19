// Take over a two-finger gesture at the map surface, before its individual labels handle it.
export function bindMapPinch(host, {enabled, start, move, finish, signal}) {
  const contacts = new Map();
  const capture = {capture:true, signal};
  let ends, pair, initial, previous, suppressUntil = 0;

  function reset() {
    ends?.abort();
    ends = null;
    contacts.clear();
    pair = null;
  }
  signal?.addEventListener('abort', reset, {once:true});

  function measure() {
    const [a,b] = pair.map(id => contacts.get(id));
    const rect = host.getBoundingClientRect();
    return {distance:Math.max(1, Math.hypot(a.x-b.x, a.y-b.y)),
      x:(a.x+b.x)/2-rect.left, y:(a.y+b.y)/2-rect.top};
  }
  function lift(event) {
    if (!contacts.delete(event.pointerId) || contacts.size) return;
    const wasPinching = !!pair;
    reset();
    if (wasPinching) {
      suppressUntil = performance.now() + 300;
      finish?.();
    }
  }

  host.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' || !enabled()) return;
    if (event.isPrimary) {
      const interrupted = !!pair;
      reset();
      if (interrupted) finish?.();
      suppressUntil = 0;
    }
    if (!contacts.size) {
      // Removing a shot label can retarget its last event to the document.
      ends = new AbortController();
      const doc = host.ownerDocument || host;
      for (const type of ['pointerup','pointercancel']) {
        doc.addEventListener(type, lift, {capture:true, signal:ends.signal});
      }
    }
    contacts.set(event.pointerId, {x:event.clientX, y:event.clientY});
    if (contacts.size === 1 && !pair) return;
    if (!pair) {
      pair = [...contacts.keys()];
      initial = previous = measure();
      start(initial);
    }
    for (const id of contacts.keys()) {
      try { host.setPointerCapture?.(id); } catch { /* The platform may already have cancelled this contact. */ }
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  }, capture);
  host.addEventListener('pointermove', event => {
    if (!contacts.has(event.pointerId)) return;
    contacts.set(event.pointerId, {x:event.clientX, y:event.clientY});
    if (!pair) return;
    if (pair.includes(event.pointerId) && pair.every(id => contacts.has(id))) {
      const current = measure();
      move(initial, current, previous);
      previous = current;
    }
    event.stopImmediatePropagation();
  }, capture);
  host.addEventListener('click', event => {
    if (event.detail && (pair || performance.now() < suppressUntil)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, capture);
  return reset;
}
