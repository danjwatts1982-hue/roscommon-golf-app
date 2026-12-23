import {mapCredits} from '../map-credits.js?v=ux-r451281r1';
import './guide/terrain/hole1-trees.js?v=ux-r451281r1';
import {teeName} from './tee-cards.js?v=ux-r451281r1';
import {activeTee, hasPlayViews, teeAssumed, teeReference, yardageHazards} from './course.js?v=ux-r451281r1';
import {closestBoundaryPoint} from './map.js?v=ux-r451281r1';
import {esc, icon, openSheet} from './ui.js?v=ux-r451281r1';

const titles = {
  'gorse-tree': 'Landmark tree', 'tee-area': 'Tee', tree: 'Fairway trees', landing: 'Landing area',
  bunker: 'Greenside bunker', pond: 'Pond', green: 'Green',
  'forward-tee': 'Forward tee', 'tee-channel': 'Tee channel', bridges: 'Footbridges',
  'tee-tree': 'Tree by the tee channel', 'rear-tree': 'Tree behind the back bunker',
  'front-bunker': 'Front bunker', 'rear-bunker': 'Back bunker',
  roll: 'Fairway dip', 'dip-left': 'Tree left of the dip', 'dip-right': 'Tree right of the dip',
  'left-bunker': 'Left greenside bunker', 'back-right-bunker': 'Back-right bunker'
};
const models = {stand:'Tee eye level', hole:'Model overview', landing:'Model landing', green:'Model green'};
const reviewViews = {stand:'Tee', flyover:'3D flyover', landing:'Landing area', green:'Green'};
export const featureName = id => titles[id] || (/^sand-\d+$/.test(id) ? 'Bunker' : /^water-\d+$/.test(id) ? 'Water' : '');
export const viewName = mode => ({map:'Flat terrain', satellite:'Flat satellite', lidar:'3D terrain', 'lidar-satellite':'3D satellite'})[mode];

const isUxPilot = n => n === 1 || n === 2;
const aheadOfBall = (f, origin) => !origin || f.point.y <= origin.y + 0.03;

export function holeFeatures(hole, origin) {
  const metres = p => Math.hypot((p.x-origin.x)*hole.widthM, (p.y-origin.y)*hole.heightM);
  const byDistance = (best,p) => metres(p) < metres(best) ? p : best;
  function feature(id, anchors, to, ring = null, point = null) {
    const ys = anchors.map(p => p.y), xs = anchors.map(p => p.x);
    const centre = {x:(Math.max(...xs)+Math.min(...xs))/2, y:(Math.max(...ys)+Math.min(...ys))/2};
    const nearest = point || (ring ? closestBoundaryPoint(hole,origin,ring) : anchors.reduce(byDistance));
    const span = Math.max(55, (Math.max(...xs)-Math.min(...xs))*hole.widthM*1.45, (Math.max(...ys)-Math.min(...ys))*hole.heightM*1.45);
    const half = span/(2*hole.heightM);
    return {id, name:titles[id], to, point:nearest, ring, metres:metres(nearest), focus:{a:{x:centre.x,y:centre.y-half},b:{x:centre.x,y:centre.y+half},minLen:span,fill:.62}};
  }
  const points = ring => ring.map(([x,y]) => ({x,y}));
  const outline = (id, ring) => feature(id,points(ring),'Near edge',ring);
  const tee = feature('tee-area',[hole.tee],teeAssumed(hole.number) ? 'Approximate marker' : 'Tee marker');
  const reference = teeReference(hole.number).referenceTee;
  tee.name = teeName(reference) + (reference === activeTee() ? ' tee' : ' tee reference');
  const fairway = hole.defaultLanding || hole.spots?.fairway;
  const landing = fairway && feature('landing', [fairway], 'Fairway centre');
  const green = feature('green',[hole.green],'Green centre');
  if (hole.number > 3) {
    const rings = yardageHazards(hole);
    const hazards = [];
    for (const [type, name] of [['sand', 'Bunker'], ['water', 'Water']]) {
      const outlines = (rings[type] || []).filter(ring => ring.length > 0);
      outlines.forEach((ring, i) => {
        const f = outline(type + '-' + i, ring);
        f.name = outlines.length === 1 ? name : name + ' ' + (i + 1);
        if (hole.number === 9 && type === 'sand') {
          f.name = ['Front-right bunker', 'Back-left bunker'][i] || f.name;
        }
        hazards.push(f);
      });
    }
    hazards.sort((a, b) => a.metres - b.metres);
    return [tee, ...(landing ? [landing] : []), ...hazards, green];
  }
  if (hole.number === 2) {
    const inPlay = [];
    if (landing) inPlay.push(landing);
    hole.rings.sand.forEach((ring,i) => inPlay.push(outline(['front-bunker','rear-bunker'][i],ring)));
    return inPlay.filter(f => aheadOfBall(f, origin));
  }
  if (hole.number === 3) {
    const result = [tee, landing];
    if (hole.fairwayRoll) {
      const {anchor, band} = hole.fairwayRoll;
      result.push(feature('roll', band?.length ? band : [anchor], 'Centre of the dip', null, anchor));
    }
    for (const tree of hole.featuredTrees) {
      result.push(feature(tree.id, [tree], 'Approximate trunk position'));
    }
    const bunkerNames = ['left-bunker', 'back-right-bunker', 'front-bunker'];
    hole.rings.sand.forEach((ring, i) => result.push(outline(bunkerNames[i], ring)));
    return [...result, green];
  }
  const greenFeatures = [outline('bunker',hole.rings.sand[0]), outline('pond',hole.rings.water[0])];
  return [...(landing ? [landing] : []), ...greenFeatures].filter(f => aheadOfBall(f, origin));
}

const closeButton = '<button type="button" class="sheet-x" data-act="close" aria-label="Close">'+icon('close')+'</button>';
function panel(name, title, body, trigger, click) {
  const sheet = openSheet({name, label:title, scrim:true,
    html:'<div class="sheet-head"><h2 class="sheet-title">'+title+'</h2>'+closeButton+'</div>'+body,
    onClick:(action, button, view) => action==='close' ? view.close() : click?.(action,button,view),
    onClose:reason => {
      if (reason !== 'replaced' && reason !== 'navigate') requestAnimationFrame(() => {
        const button = typeof trigger === 'function' ? trigger() : trigger;
        button?.focus({preventScroll:true});
      });
    }
  });
  const dialog = sheet.layer.querySelector('[role="dialog"]');
  dialog.setAttribute('aria-modal','true');
  dialog.addEventListener('keydown',e=>{
    if(e.key!=='Tab')return;
    const controls=Array.from(dialog.querySelectorAll('button:enabled,select:enabled,input:enabled,summary,details[open] a[href]'));
    const first=controls[0], last=controls.at(-1);
    if(e.shiftKey && document.activeElement===first) {e.preventDefault();last.focus();}
    else if(!e.shiftKey && document.activeElement===last) {e.preventDefault();first.focus();}
  });
  sheet.body.querySelector('button').focus({preventScroll:true});
  return sheet;
}
export function showShotAids({caddie, plays, apply, trigger}) {
  function control(id, label, description, on) {
    if (on == null) return '';
    return '<label class="trial-plays"><span>' + label + '<small>' + description + '</small></span><input id="' +
      id + '" type="checkbox" role="switch" aria-label="' + label + '"' + (on ? ' checked' : '') + '></label>';
  }
  const body = control('sheetCaddie', 'Caddie', 'Suggest a club from your bag.', caddie) +
    control('sheetPlays', 'Plays-like', 'Adjust distances for wind, temperature and slope.', plays);
  const sheet = panel('shot-aids', 'Shot aids', body, trigger);
  sheet.body.addEventListener('change', event => {
    if (event.target.id === 'sheetCaddie') apply('caddie', event.target.checked);
    if (event.target.id === 'sheetPlays') apply('plays', event.target.checked);
  });
}
export function showMapTools({hole, origin, from, camera, fmt, playsDistance, trigger, select, state, apply,
  selectModel, placeBall, useGps, placeTee, editPin, openGreen, openGround, dropViewpoint, returnToHole, practiceTargetAction, groundDestination, clearGroundTarget, googleSatellite}) {
  let tab = 'features';
  const features = holeFeatures(hole, origin);

  function choice(key, value, label, active) {
    return '<button type="button" data-act="'+key+'" data-value="'+value+'" aria-pressed="'+(value===active)+'">'+label+'</button>';
  }
  function group(title, key, entries, active) {
    return '<fieldset class="trial-options"><legend>'+title+'</legend><div>'+
      entries.map(([value, name]) => choice(key, value, name, active)).join('')+'</div></fieldset>';
  }
  function featureList() {
    const rows = features.map(f => {
      const adjusted = playsDistance?.(f.point);
      const yardage = '<span class="feature-yardage"><strong>'+esc(fmt(f.metres/.9144))+'</strong>'+
        (adjusted == null ? '' : '<small>Plays-like '+esc(adjusted)+'</small>')+'</span>';
      const content = '<span><strong>'+esc(f.name)+'</strong><small>'+esc(f.to)+'</small></span><span>'+
        yardage+(select ? icon('chevron') : '')+'</span>';
      return select
        ? '<button type="button" class="trial-feature" data-act="'+f.id+'" aria-pressed="'+(camera===f.id)+'">'+content+'</button>'
        : '<div class="trial-feature">'+content+'</div>';
    }).join('');
    return '<p class="trial-origin">Measured from '+esc(from)+'</p>'+
      (placeBall ? '<button type="button" class="btn btn-line wide" data-act="place-ball">Move ball</button>' : '')+
      (useGps ? '<button type="button" class="btn btn-line wide" data-act="use-gps">Use GPS now</button>' : '')+
      (placeTee ? '<button type="button" class="btn btn-line wide" data-act="place-tee">Place tee</button>' : '')+
      (rows ? '<div class="trial-features">'+rows+'</div>' : '');
  }
  function settings() {
    const {mode, terrain, mapped, relief, model, originLabel, practice, follow, preview, scenery, planLayout} = state();
    const surface = group('Map surface', 'surface', [['map','Illustrated'], ['satellite','Satellite']], mode.includes('satellite') ? 'satellite' : 'map');
    const dimension = terrain && !mapped ? group('Map view', 'dimension', [['flat','Plan'], ['3d','3D']], mode.startsWith('lidar') ? '3d' : 'flat') : '';
    const height = mapped ? group('3D terrain height', 'height', [['1','True scale'], ['3','3× height']], String(relief)) : '';
    const viewpoints = selectModel ? '<label class="trial-model">Course viewpoint<select data-model><option value="">Choose viewpoint</option>'+
      Object.entries(preview ? reviewViews : models).map(([id, label]) => '<option value="model-'+id+'"'+(model==='model-'+id?' selected':'')+'>'+label+'</option>').join('')+'</select></label>' : '';
    const ground = openGround ? '<fieldset class="trial-options ground-options"><legend>Ground view</legend><div><button type="button" data-act="stand"'+(originLabel ? '' : ' disabled')+'>'+esc(originLabel || 'At my ball')+'</button><button type="button" data-act="drop">Drop a viewpoint</button></div>'+
      (practice ? '<label class="ground-follow"><input type="checkbox" data-follow '+(follow?'checked':'')+'>Open after moving my practice ball</label>' : '')+'</fieldset>' : '';
    const back = returnToHole && model && model !== 'model-ground' ? '<button type="button" class="btn btn-line wide" data-act="return">Return to map</button>' : '';
    const sceneryChoice = scenery===undefined ? '' : group('Hole 12 scenery','scenery',[['original','Original'],['detailed','Detailed']],scenery?'detailed':'original');
    const photo = scenery!==undefined && (model==='model-ground' || model==='model-stand') ? '<a href="https://www.roscommongolfclub.ie/wp-content/uploads/2025/06/Hole-12.png.webp" target="_blank" rel="noopener noreferrer">Club tee photo</a>' : '';
    const layout = planLayout ? group('Plan layout', 'plan-layout', [['standard','Standard'],['focus','Map focus']], planLayout) : '';
    return layout+surface+dimension+height+sceneryChoice+photo+ground+viewpoints+back;
  }
  function markup() {
    const targetAction = practiceTargetAction ? '<button type="button" class="btn btn-line wide" data-act="practice-target">' +
      esc(practiceTargetAction.label) + '</button>' : '';
    const clear = clearGroundTarget ? '<button type="button" class="btn btn-line wide" data-act="clear-ground-target">Clear target</button>' : '';
    const destination = groundDestination ? group('Measure to', 'ground-destination', groundDestination.choices.map(([key,label]) => [key,esc(label)]), groundDestination.selected) : '';
    return destination + clear + targetAction + featureList() + (hasPlayViews(hole.number) ? mapCredits : '');
  }
  const sheet = panel('map-tools','Map tools','<div class="trial-settings">'+markup()+'</div>',trigger,(action, button, open) => {
    if (action === 'ground-destination' && groundDestination) {
      open.close('navigate');
      groundDestination.select(button.dataset.value);
      return;
    }
    if (action === 'clear-ground-target' && clearGroundTarget) {
      open.close('navigate');
      clearGroundTarget();
      return;
    }
    if (action === 'practice-target' && practiceTargetAction) {
      open.close('navigate');
      practiceTargetAction.run();
      return;
    }
    if (action === 'place-ball' && placeBall) { open.close('navigate'); placeBall(); return; }
    if (action === 'use-gps' && useGps) { open.close('navigate'); useGps(); return; }
    if (action === 'place-tee' && placeTee) { open.close('navigate'); placeTee(); return; }
    if (action === 'on-green') { openGreen(); return; }
    if (action === 'edit-pin') { editPin(); return; }
    if (action === 'google-satellite' && googleSatellite) { open.close('navigate'); googleSatellite.open(); return; }
    if (action === 'stand' || action === 'drop' || action === 'return') {
      open.close('navigate');
      if (action === 'stand') openGround();
      else if (action === 'drop') dropViewpoint();
      else returnToHole();
      return;
    }
    const value = button.dataset.value;
    if (action === 'tab') tab = value;
    else if (value) apply(action, value);
    else if (select && features.some(f => f.id === action)) { select(action); open.close(); return; }
    else return;
    const content = open.body.querySelector('.trial-settings');
    content.innerHTML = markup();
    content.querySelector('[data-act="'+action+'"][data-value="'+value+'"]')?.focus({preventScroll:true});
  });
  sheet.layer.addEventListener('change', event => {
    if (event.target.matches('[data-follow]')) apply('follow', event.target.checked);
    if (event.target.matches('[data-model]') && event.target.value) selectModel(event.target.value);
  });
}
