import {HOLES, distanceYards, renderMap, resetZoom} from './map.js?v=ux-r451241r3';
import {MAX_ACCURACY_M, MAX_AGE_MS, positionOnHole, withinHole} from './golf-location.js?v=ux-r451241r3';
import {teeName} from './tee-cards.js?v=ux-r451241r3';
import {esc, icon, openSheet, yardsIn} from './ui.js?v=ux-r451241r3';

const isMapPoint = p => Number.isFinite(p?.x) && Number.isFinite(p?.y) &&
  p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;

export function openTeeEditor({hole, tee, point, unit, mode, opener, onSave, onClose, geolocation}) {
  const courseHole = HOLES[hole];
  if (!courseHole || !isMapPoint(point)) return;
  const name = teeName(tee) + ' tee';
  const title = 'Hole ' + hole + ' · ' + name;
  let draft = {x:point.x, y:point.y};
  let anchor = draft;
  let closeUp = true;
  let request = null;
  const sheet = openSheet({
    name:'tee-editor', label:title, scrim:true,
    html:'<div class="tee-editor-scroll"><div class="sheet-head"><div><h2 class="sheet-title">' + esc(title) + '</h2>' +
      '<p class="tee-editor-help">Drag the tee or tap today’s starting spot.</p></div>' +
      '<button class="sheet-x" type="button" data-act="cancel" aria-label="Cancel">' + icon('close') + '</button></div>' +
      '<div id="teeSpotMap" class="tee-spot-map" aria-label="Tee placement map"></div>' +
      '<div class="tee-editor-readout"><strong data-distance></strong><button class="link" type="button" data-act="frame">Whole hole</button></div>' +
      '<p class="tee-editor-status" role="status"></p></div>' +
      '<div class="tee-editor-foot"><button type="button" class="btn btn-line" data-act="location">' + icon('pin') + 'Use my location</button>' +
      '<button type="button" class="btn btn-main" data-act="set">Set tee for this hole</button></div>',
    onClick(action) {
      if (action === 'cancel') sheet.close('cancel');
      if (action === 'location') locate();
      if (action === 'frame') {
        closeUp = !closeUp;
        anchor = draft;
        resetZoom(map);
        draw();
      }
      if (action === 'set') {
        cancelLocation();
        if (onSave({...draft}) === false) status.textContent = 'This hole has changed. Close the tee editor and review the round.';
        else sheet.close('saved');
      }
    },
    onClose(reason) {
      request = null;
      if (reason !== 'replaced' && opener?.isConnected) opener.focus({preventScroll:true});
      onClose?.(reason);
    }
  });
  const map = sheet.body.querySelector('#teeSpotMap');
  const status = sheet.body.querySelector('[role=status]');
  const gps = sheet.body.querySelector('[data-act=location]');
  const frame = sheet.body.querySelector('[data-act=frame]');
  const distance = sheet.body.querySelector('[data-distance]');
  sheet.layer.querySelector('[role=dialog]').setAttribute('aria-modal','true');
  sheet.layer.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...sheet.body.querySelectorAll('button:not(:disabled),a[href],[tabindex]')]
      .filter(el => el.tabIndex >= 0 && el.getClientRects().length);
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && event.target === first || !event.shiftKey && event.target === last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
  function draw() {
    frame.textContent = closeUp ? 'Whole hole' : 'Tee area';
    const remaining = yardsIn(distanceYards(hole, draft, courseHole.green), unit);
    distance.textContent = remaining === null ? '' : remaining + ' ' + unit + ' to centre';
    renderMap(map, {hole, mode:mode === 'satellite' ? 'satellite' : 'map', unit, zoom:true, crop:true,
      focus:closeUp ? {a:anchor, b:anchor, minLen:65, fill:.8} : null,
      teeMarker:{point:draft, colour:tee, label:name, ariaLabel:'Move ' + name.toLowerCase(), onMove:place},
      onPoint:place});
  }
  function cancelLocation() {
    if (request === null) return;
    request = null;
    gps.disabled = false;
    status.textContent = '';
  }
  function place(p) {
    cancelLocation();
    if (!isMapPoint(p)) {
      status.textContent = 'Choose a spot inside the hole map.';
      return;
    }
    draft = {x:p.x, y:p.y};
    status.textContent = '';
    draw();
  }
  function locate() {
    const pending = Symbol();
    request = pending;
    gps.disabled = true;
    status.textContent = 'Finding your location…';
    function finish(message) {
      if (request !== pending || !sheet.layer.isConnected) return false;
      request = null;
      gps.disabled = false;
      status.textContent = message;
      return true;
    }
    function useFix(fix) {
      if (request !== pending || !sheet.layer.isConnected) return;
      const {latitude, longitude, accuracy} = fix?.coords || {};
      if (Number.isFinite(fix?.timestamp) && Date.now() - fix.timestamp >= MAX_AGE_MS) {
        finish('That GPS reading is out of date. Try again or tap the map.');
        return;
      }
      if (!(accuracy > 0 && accuracy <= MAX_ACCURACY_M)) {
        finish('GPS accuracy is too low. Try again or tap the map.');
        return;
      }
      const p = positionOnHole(hole, latitude, longitude);
      if (!p || !withinHole(courseHole, p)) {
        finish('Your location is outside this hole. Tap the map to place the tee.');
        return;
      }
      finish('GPS accuracy ±' + Math.round(accuracy) + ' m. Check the tee before saving.');
      draft = p;
      anchor = p;
      closeUp = true;
      resetZoom(map);
      draw();
    }
    try {
      const provider = geolocation ?? navigator.geolocation;
      if (!provider?.getCurrentPosition) { finish('Location is unavailable. Tap the map to place the tee.'); return; }
      provider.getCurrentPosition(useFix, error => finish(error.code === 1 ?
        'Location is blocked. Tap the map to place the tee.' : 'No GPS reading yet. Try again or tap the map.'),
        {enableHighAccuracy:true, maximumAge:0, timeout:10000});
    } catch {
      finish('Location is unavailable. Tap the map to place the tee.');
    }
  }
  // An in-flight GPS request must yield as soon as a manual drag begins, even before release.
  map.addEventListener('pointerdown', cancelLocation, true);
  draw();
  (map.querySelector('.tee-map-entry:not([hidden])') || sheet.body.querySelector('[data-act=cancel]')).focus({preventScroll:true});
  return sheet;
}
