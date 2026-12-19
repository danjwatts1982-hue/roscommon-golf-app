'use strict';
const {CourseMap, Terrain3D, TerrainAerial} = window.RoscommonSurvey;
const ground = document.getElementById('ground');
const hole = CourseMap.holeData(1);
const message = document.getElementById('message');
const surfaceButton = document.getElementById('surface');
const credit = document.getElementById('credit');
const scales = [...document.querySelectorAll('[data-scale]')];
function notice(text) {
  message.textContent = text;
  message.hidden = !text;
}
let target = null;
const terrain = Terrain3D.mount(ground, hole, {
  onCamera({relief}) {
    for (const button of scales) button.setAttribute('aria-pressed', String(Number(button.dataset.scale) === relief));
  },
  onSelect(point) {
    target = point;
    terrain.setShot({target});
  },
  onError: notice
});
if (terrain) {
  terrain.setUnit(new URLSearchParams(location.search).get('unit'));
  for (const button of scales) button.onclick = () => terrain.setRelief(Number(button.dataset.scale));
  let controller = new AbortController();
  let hasPhoto = false;
  surfaceButton.onclick = async () => {
    if (hasPhoto) {
      terrain.setSurface(null);
      hasPhoto = false;
    } else {
      notice('Loading satellite imagery…');
      surfaceButton.disabled = true;
      try {
        const photo = await TerrainAerial.load(1, {signal: controller.signal});
        if (!terrain.setSurface(photo)) throw new Error('Surface unavailable');
        hasPhoto = true;
        credit.textContent = photo.credit;
        credit.href = photo.creditUrl;
      } catch {
        if (!controller.signal.aborted) notice('Satellite imagery is unavailable. Tap Satellite surface to retry.');
        return;
      } finally { surfaceButton.disabled = false; }
    }
    notice('');
    credit.hidden = !hasPhoto;
    surfaceButton.setAttribute('aria-pressed', String(hasPhoto));
  };
  window.addEventListener('pagehide', () => {controller.abort(); terrain.destroy();}, {once:true});
} else {
  for (const button of [...scales, surfaceButton]) button.disabled = true;
}
