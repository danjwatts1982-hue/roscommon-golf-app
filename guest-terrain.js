import './survey/hole-ranges.js?v=ux-r451260r1';
import './survey/geometry.js?v=ux-r451260r1';
import {guestTee, measureLegs} from './guest-measure.js?v=ux-r451260r1';
export {guestTee};

const loadedHoles = new Map();

export async function loadGuestHole(number) {
  const n = Number(number);
  if (!Number.isInteger(n) || n < 1 || n > 18) throw new RangeError('Choose a hole from 1 to 18.');
  if (!loadedHoles.has(n)) {
    const load = Promise.all([
      n === 2 ? import('./survey/hole-2-shared-pond.js?v=ux-r451260r1') : import('./survey/hole-' + n + '.js?v=ux-r451260r1'),
      n === 8 ? import('./survey/shed8.js?v=ux-r451260r1') : undefined,
      n === 12 ? import('./survey/roadside12.js?v=ux-r451260r1') : undefined
    ]).then(([data]) => {
      window.CourseMap.register(data.default);
      return data.default;
    }).catch(error => {
      loadedHoles.delete(n);
      throw error;
    });
    loadedHoles.set(n, load);
  }
  return loadedHoles.get(n);
}

export async function mountGuestTerrain(host, {number, tee = 'white', unit = 'yd', target = null, picking = false, signal, onPoint, onMeasure, onTargetLayout, onReady, onError} = {}) {
  let viewer, survey;
  let disposed = false;

  function updateMeasurement() {
    if (!viewer) return;
    const legs = !picking && target ? measureLegs(survey, tee, target, unit) : null;
    viewer.setMeasurement(legs ? {...legs, point:[target.s, target.t]} : null);
  }

  function destroy() {
    if (disposed) return;
    disposed = true;
    signal?.removeEventListener('abort', destroy);
    viewer?.destroy();
    viewer = undefined;
  }
  const controls = {
    destroy,
    reset() { viewer?.fit(); },
    setTarget(next) { target=next; updateMeasurement(); },
    setUnit(next) { unit=next==='m'?'m':'yd'; updateMeasurement(); },
    setRelief(scale) { viewer?.setRelief(Number(scale) === 3 ? 3 : 1); }
  };
  if (signal?.aborted) return controls;
  signal?.addEventListener('abort', destroy, {once:true});

  try {
    const [hole] = await Promise.all([loadGuestHole(number), import('./survey/terrain-viewer.js?v=ux-r451260r1')]);
    if (disposed) return controls;
    survey=hole;
    const start = guestTee(hole, tee);
    const select = picking ? onPoint : onMeasure;
    host.style.background = '#e2e8d9';
    viewer = window.Terrain3D.mount(host, hole, {
      guestTee: [start.s, start.t],
      picking,
      onTargetLayout,
      onReady() { if (!disposed) onReady?.(); },
      onError(message) { if (!disposed) onError?.(message); },
      onSelect: select ? point => {
        if (!disposed && point?.every(Number.isFinite)) select({s:point[0], t:point[1]});
      } : undefined
    });
    updateMeasurement();
  } catch {
    if (!disposed) onError?.('The terrain could not load. Please try again.');
  }
  return controls;
}
