import {isWaterViewpoint, measureLegs} from './guest-measure.js?v=ux-r451317r1';
import {placeTargetAction} from './target-action.js?v=ux-r451317r1';
import {guideScorecard} from './course-guide.js?v=ux-r451317r1';

const modes = ['satellite', '3d', 'ground'];
const labels = {satellite:'Plan', '3d':'3D', ground:'Ground'};
const teeNames = {red:'Red', green:'Green', white:'White', blue:'Blue'};

const loaders = {
  satellite: async () => (await import('./guest-plan.js?v=ux-r451317r1')).mountGuestPlan,
  '3d': async () => (await import('./guest-terrain.js?v=ux-r451317r1')).mountGuestTerrain,
  ground: async () => (await import('./guest-sponsor.js?v=ux-r451317r1')).mountGroundWithSponsor
};

function tool(action, label) {
  return '<button type="button" class="view-tool" data-view-action="'+action+'">'+label+'</button>';
}

export function mountHoleGuide(root, {hole, initialMode='satellite', tee, unit, cardForTee=guideScorecard, resuming, competition=false, isCompetitionActive, onTee, onUnit}) {
  const {number, name} = hole;
  const availableModes = competition ? ['satellite'] : modes;
  let mode = availableModes.includes(initialMode) ? initialMode : 'satellite';
  let lastMap = mode === '3d' ? '3d' : 'satellite';
  let point = null, picking = false, relief = 1;
  let pickerReturn = 'ground', previousPoint = null, selectionMessage = '';
  let target = null, geometry = null;
  let surfaceState = null;
  let renderer, request;
  const events = new AbortController();
  const sceneId = 'guest-scene';
  const step = (direction, label, symbol) => {
    const next = number + direction;
    return '<button type="button" class="step-hole" aria-label="'+label+'" data-step-hole="'+next+'"'+(next<1||next>18?' disabled':'')+'><span aria-hidden="true">'+symbol+'</span></button>';
  };
  root.innerHTML = '<article class="hole-review"><header class="review-heading"><div>'+
    '<button type="button" data-guide class="back-guide">All 18 holes</button>'+
    '<div class="hole-intro"><div class="hole-name"><h1>'+name+'</h1><p class="guide-par"></p></div>'+
    (competition ? '' : '<button type="button" class="fly-entry" data-fly="'+number+'" aria-haspopup="dialog" aria-label="3D flyover for hole '+number+'"><svg aria-hidden="true"><use href="#play"/></svg>3D flyover</button>')+'</div></div>'+
    '<div class="hole-steps">'+step(-1,'Previous hole','‹')+'<span>Hole '+number+' / 18</span>'+step(1,'Next hole','›')+'</div></header>'+
    '<section class="guide-score" aria-labelledby="tee-length-title"><div class="guide-score-head"><h2 id="tee-length-title">Scorecard distances</h2><div class="units" role="group" aria-label="Distance units">'+
    '<button type="button" data-view-unit="m" aria-label="Metres">m</button><button type="button" data-view-unit="yd" aria-label="Yards">yd</button></div></div>'+
    '<div class="score-tees" role="group" aria-label="Choose your tee for hole '+number+'"></div><p class="tee-note" hidden></p></section>'+
    '<section class="scene-card">'+(competition ? '<p class="course-card-basis" role="status" style="margin:0 0 10px">Competition keeps 3D, Ground, slopes and club advice off.</p>' : '')+'<div class="review-tabs" role="group" aria-label="Hole view"'+(competition?' hidden':'')+'>'+availableModes.map(key=>
      '<button type="button" data-mode="'+key+'" aria-controls="'+sceneId+'">'+labels[key]+'</button>').join('')+'</div>'+
    '<div class="scene-wrap"><div class="scene-stage" id="'+sceneId+'"></div><div class="scene-tools"></div>'+
    '<div class="scene-notice" role="status" hidden></div></div>'+
    '<div class="map-measure" hidden><div class="measure-readings" role="status" aria-atomic="true"><div class="map-legs"></div><p class="measure-origin" hidden></p></div>'+
    '<div class="measure-actions">'+(competition ? '' : '<button type="button" class="view-target" data-view-action="view-target">View from here</button>')+
    '<button type="button" class="clear-target" data-view-action="clear" aria-label="Clear target">Clear</button></div></div>'+
    // 42.0.1 (review, fix 8): no flyover of any kind while a competition round is in play, the club's own drone film on the
    // 12th included, as the built-in 3D flyover above is locked.
    '<div class="scene-foot"><span class="view-hint"></span><span class="surface-note" role="status" hidden></span><small class="survey-credit">'+(number===12?'<a class="tee-photo-credit" href="https://www.roscommongolfclub.ie/wp-content/uploads/2025/06/Hole-12.png.webp" target="_blank" rel="noopener noreferrer" hidden>Club tee photo</a><span class="tee-photo-separator" hidden> · </span>'+(competition?'':'<a href="https://www.roscommongolfclub.ie/course/#hole-12" target="_blank" rel="noopener noreferrer">Club drone flyover</a> · '):'')+'<span class="imagery-credit" hidden></span>GSI / OPW 2011 · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></small></div></section>'+
    '<div class="guide-actions">'+
    (competition ? '' : '<button type="button" class="btn" data-view-action="study" aria-haspopup="dialog">Compare landings</button>')+
    '<button type="button" class="btn forest round-entry" data-round="'+number+'"><svg aria-hidden="true"><use href="#flag"/></svg>'+(resuming?'Resume round':'Start a round')+'</button></div></article>';
  const article=root.querySelector('.hole-review');
  const stage=article.querySelector('.scene-stage');
  const tools=article.querySelector('.scene-tools');
  const notice=article.querySelector('.scene-notice');
  const hint=article.querySelector('.view-hint');
  const measurement=article.querySelector('.map-measure');
  const scene=article.querySelector('.scene-wrap');
  const actions=article.querySelector('.measure-actions');
  const viewTarget=actions.querySelector('[data-view-action="view-target"]');
  let targetLayout=null;
  const legs=article.querySelector('.map-legs');
  const originNote=article.querySelector('.measure-origin');
  const imageryCredit=article.querySelector('.imagery-credit');
  const surfaceNote=article.querySelector('.surface-note');
  const teeList=article.querySelector('.score-tees');
  const teeNote=article.querySelector('.tee-note');

  function scorecard() {
    const distances = unit === 'yd' ? hole.yards : hole.metres;
    teeList.innerHTML = Object.entries(teeNames).map(([key,title])=>
      '<button type="button" class="score-tee" aria-pressed="'+(tee===key)+'" data-view-tee="'+key+'">'+
      '<span><i class="swatch '+key+'" aria-hidden="true"></i>'+title+'</span><strong>'+distances[key]+' <small>'+unit+'</small></strong></button>').join('');
    for (const button of article.querySelectorAll('[data-view-unit]')) button.setAttribute('aria-pressed',String(button.dataset.viewUnit===unit));
    const card = cardForTee(tee);
    article.querySelector('.guide-par').textContent='Par '+(card.pars[number-1] ?? '—')+' · '+card.label;
  }
  function controls() {
    tools.classList.toggle('plan-tools',mode==='satellite' && !picking);
    for (const button of article.querySelectorAll('[data-mode]')) button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
    if (picking) {
      tools.innerHTML=tool('cancel','Cancel');
      hint.textContent='Tap a spot to see the hole from there.';
    } else if (mode==='ground') {
      tools.innerHTML=tool('pick','Choose viewpoint')+(point?tool('tee','Back to tee'):'');
      hint.textContent=point?'Drag to look around.':'Tap the tee board to enlarge it · Drag to look around.';
    } else {
      tools.innerHTML=tool('reset','Fit hole')+(mode==='3d'?tool('height','Height '+relief+'×'):'');
      hint.textContent=mode==='3d'?'Tap to measure · Drag to orbit.':'Tap to measure · Drag to pan.';
    }
    if (number===12 && !picking && mode!=='satellite' && globalThis.RoscommonScenery12) {
      tools.insertAdjacentHTML('beforeend',tool('scenery','Detailed scenery'));
      tools.lastElementChild.setAttribute('aria-pressed',String(globalThis.RoscommonScenery12.enabled));
    }
    for(const entry of article.querySelectorAll('.tee-photo-credit, .tee-photo-separator'))entry.hidden=mode!=='ground';
    updateHeightButton();
  }
  function updateHeightButton() {
    const height=tools.querySelector('[data-view-action="height"]');
    if(!height) return;
    height.textContent='Height '+relief+'×';
    height.setAttribute('aria-label','Terrain height '+relief+'×');
    height.setAttribute('aria-pressed',String(relief===3));
  }
  function showMeasurement() {
    const visible=(mode==='satellite' || mode==='3d') && !picking && geometry && target;
    measurement.hidden=!visible;
    if(viewTarget) {
      viewTarget.hidden=!visible;
      if(visible) placeViewTarget();
    }
    if(!visible) { legs.textContent=''; originNote.hidden=true; return; }
    const {toTarget,toCentre,mapped}=measureLegs(geometry,tee,target,unit);
    legs.innerHTML='<span><small>Tee to target</small><strong>'+toTarget+' '+unit+'</strong></span>'+
      '<span><small>Target to green centre</small><strong>'+toCentre+' '+unit+'</strong></span>';
    originNote.hidden=mapped;
    originNote.textContent=mapped?'':teeNames[tee]+' tee unmapped · measured from reference tee.';
  }
  function placeViewTarget() {
    if(!viewTarget || viewTarget.hidden || !targetLayout) return;
    const map=scene.getBoundingClientRect();
    const control=viewTarget.getBoundingClientRect();
    const {anchor,occupied}=targetLayout;
    const obstacles=occupied.slice();
    for(const element of [...tools.children,notice]) {
      const box=element.getBoundingClientRect();
      if(box.width && box.height) obstacles.push([box.left-map.left,box.top-map.top,box.right-map.left,box.bottom-map.top]);
    }
    const bounds=[6,6,map.width-6,map.height-6], vp=window.visualViewport;
    const x=vp?.offsetLeft || 0, y=vp?.offsetTop || 0;
    const visible=[Math.max(6,x-map.left+6),Math.max(6,y-map.top+6),
      Math.min(bounds[2],x+(vp?.width||window.innerWidth)-map.left-6),
      Math.min(bounds[3],y+(vp?.height||window.innerHeight)-map.top-6)];
    const at=placeTargetAction(anchor,control.width,control.height,visible,obstacles) ||
      placeTargetAction(anchor,control.width,control.height,bounds,obstacles);
    // At very large text sizes, keep the same button beside the readout if
    // there is no clear space on the map. Preserve focus on any move.
    const container=at?scene:actions;
    if(viewTarget.parentNode!==container) {
      const focused=document.activeElement===viewTarget;
      if(at) scene.append(viewTarget);
      else actions.prepend(viewTarget);
      if(focused) viewTarget.focus({preventScroll:true});
    }
    if(at) {
      viewTarget.style.left=at[0]+'px';
      viewTarget.style.top=at[1]+'px';
    }
  }
  if(viewTarget) {
    const options={passive:true,signal:events.signal};
    window.addEventListener('scroll',placeViewTarget,options);
    window.visualViewport?.addEventListener('resize',placeViewTarget,options);
    window.visualViewport?.addEventListener('scroll',placeViewTarget,options);
    const sizeObserver=new ResizeObserver(placeViewTarget);
    sizeObserver.observe(viewTarget);
    events.signal.addEventListener('abort',()=>sizeObserver.disconnect(),{once:true});
  }
  function setTarget(position) {
    target=position;
    renderer?.setTarget?.(target);
    showMeasurement();
  }
  function surfaceChanged(state) {
    surfaceState=state.status;
    surfaceNote.hidden=surfaceState!=='error';
    surfaceNote.textContent=surfaceState==='error'?'Satellite imagery unavailable. Showing the course illustration.':'';
    imageryCredit.hidden=surfaceState!=='satellite';
    imageryCredit.replaceChildren();
    if(surfaceState==='satellite') {
      const link=document.createElement('a');
      link.href=state.creditUrl;
      link.target='_blank';
      link.rel='noopener';
      link.textContent=state.credit;
      imageryCredit.append(link,' · ');
    }
    if (surfaceState==='loading') status('Loading satellite imagery…');
    else status('');
  }
  function status(text, failed=false) {
    const message = picking && selectionMessage && !failed ? selectionMessage : text;
    notice.textContent=message;
    if(failed) {
      const retry=document.createElement('button');
      retry.type='button'; retry.dataset.viewAction='retry'; retry.textContent='Try again';
      notice.append(retry);
    }
    notice.hidden=!message;
  }
  function release() {
    request?.abort();
    renderer?.destroy();
    renderer=null;
  }
  function changeMode(next,focus) {
    if (!availableModes.includes(next) || (next !== 'satellite' && isCompetitionActive?.())) next = 'satellite';
    mode=next;
    if(next==='satellite' || next==='3d') lastMap=next;
    const suffix=next==='satellite'?'':'/'+next;
    history.replaceState(history.state,'','#hole-'+number+suffix);
    draw(focus);
  }
  function beginPicker() {
    pickerReturn=mode;
    previousPoint=point;
    picking=true;
    selectionMessage='';
    changeMode(lastMap,'canvas');
  }
  function rejectPoint(message) {
    selectionMessage=message;
    if(picking) { status(message); return; }
    point=previousPoint;
    picking=true;
    changeMode(lastMap,'canvas');
  }
  function openPoint(position) {
    if(geometry && isWaterViewpoint(geometry,position)) {
      rejectPoint('That spot is in water. Choose a spot on dry ground.');
      return;
    }
    point={s:position.s,t:position.t};
    picking=false;
    selectionMessage='';
    changeMode('ground','pick');
  }
  function cancelPicker() {
    picking=false;
    selectionMessage='';
    point=previousPoint;
    changeMode(pickerReturn,pickerReturn==='ground'?'pick':'view-target');
  }
  async function draw(focus) {
    release();
    const refreshing = new AbortController();
    request=refreshing;
    const current=() => !refreshing.signal.aborted && stage.isConnected;
    const panel=document.createElement('div');
    targetLayout=null;
    if(viewTarget?.parentNode===scene) actions.prepend(viewTarget);
    panel.className='guest-renderer '+mode;
    panel.tabIndex=-1;
    panel.setAttribute('aria-label','Hole '+number+' '+labels[mode]+' view');
    stage.replaceChildren(panel);
    teeNote.hidden=true;
    surfaceState=null;
    surfaceNote.hidden=true;
    surfaceNote.textContent='';
    imageryCredit.hidden=true;
    controls();
    showMeasurement();
    // Keep focus inside the view while its interactive canvas is loading.
    // Hand off only if the visitor hasn't already moved to another control.
    if(focus==='canvas') panel.focus({preventScroll:true});
    else if(focus) article.querySelector('[data-view-action="'+focus+'"]')?.focus({preventScroll:true});
    const focusCanvas=()=>{
      if(focus==='canvas' && document.activeElement===panel)
        panel.querySelector('canvas')?.focus({preventScroll:true});
    };
    status('Loading '+labels[mode]+'…');
    const onError=(message) => {
      if(current()) status(typeof message==='string' && message ? message : 'This view couldn’t load.',true);
    };
    try {
      const mount=await loaders[mode]();
      if(!current()) return;
      const next=await mount(panel,{number,tee,unit,scorecard:cardForTee(tee),point,picking,target,signal:refreshing.signal,
        onMeasure(position) {
          if(current() && !picking && Number.isFinite(position?.s) && Number.isFinite(position?.t)) {
            setTarget({s:position.s,t:position.t});
          }
        },
        onTargetLayout:viewTarget?(anchor,occupied)=>{
          if(!current()) return;
          targetLayout={anchor,occupied};
          placeViewTarget();
        }:undefined,
        onSurface(state) { if(current() && mode==='satellite') surfaceChanged(state); },
        onPoint(position) {
          if(!current() || !picking || !Number.isFinite(position?.s) || !Number.isFinite(position?.t)) return;
          openPoint(position);
        },
        onInvalidPoint(message) { if(current()) rejectPoint(message); },
        onSlowLoad() { if(current()) status('Ground is taking longer to load.',true); },
        onReady(message) {
          if(!current()) return;
          focusCanvas();
          if(surfaceState!=='loading' && surfaceState!=='error') status(typeof message==='string' ? message : '');
        },onError});
      if(!current()) { next?.destroy(); return; }
      renderer=next;
      focusCanvas();
      if(mode==='3d' && relief!==1) renderer?.setRelief(relief);
      const {loadGuestHole,guestTee}=await import('./guest-terrain.js?v=ux-r451317r1');
      if(!current()) return;
      const data=await loadGuestHole(number);
      if(!current()) return;
      geometry=data;
      showMeasurement();
      if(mode==='ground' && point) return;
      if(!guestTee(geometry,tee).mapped) {
        teeNote.textContent=teeNames[tee]+' tee unmarked. Map uses the reference tee.';
        teeNote.hidden=false;
      }
    } catch { onError(); }
  }
  article.addEventListener('click', event=>{
    const button=event.target.closest('button');
    if(!button) return;
    if(button.dataset.mode) {
      const next=button.dataset.mode;
      if(mode===next) return;
      if(next==='ground') {
        picking=false;
        point=null;
        selectionMessage='';
      }
      changeMode(next,picking?'canvas':null);
    } else if(button.dataset.viewTee && tee!==button.dataset.viewTee) {
      tee=button.dataset.viewTee; point=null; picking=false; selectionMessage=''; onTee(tee); scorecard();
      teeList.querySelector('[data-view-tee="'+tee+'"]').focus({preventScroll:true}); draw();
    } else if(button.dataset.viewUnit && unit!==button.dataset.viewUnit) {
      unit=button.dataset.viewUnit; onUnit(unit); scorecard(); showMeasurement();
      if(renderer?.setUnit) renderer.setUnit(unit);
      else draw();
    } else if(button.dataset.stepHole) {
      location.hash='hole-'+button.dataset.stepHole+(mode==='satellite'?'':'/'+mode);
    } else if(button.dataset.viewAction) {
      switch (button.dataset.viewAction) {
        case 'study': {
          if (competition || button.getAttribute('aria-busy')==='true') return;
          button.setAttribute('aria-busy','true');
          import('./play/green-study.js?v=ux-r451317r1').then(({openGreenStudy})=>{
            if (!button.isConnected || events.signal.aborted) return;
            if (isCompetitionActive?.()) { status('Green study is off during competitions.'); return; }
            return openGreenStudy({hole:number,tee,unit,trigger:button});
          }).catch(()=>{
            if (button.isConnected && !events.signal.aborted) status('Green study could not load. Check your connection and try again.');
          }).finally(()=>button.removeAttribute('aria-busy'));
          break;
        }
        case 'scenery': {
          const trial=globalThis.RoscommonScenery12;
          trial.setEnabled(!trial.enabled);
          button.setAttribute('aria-pressed',String(trial.enabled));
          break;
        }
        case 'clear':
          setTarget(null);
          stage.querySelector('canvas')?.focus({preventScroll:true});
          break;
        case 'view-target':
          if(target && !competition && !isCompetitionActive?.()) {
            previousPoint=point; pickerReturn=mode;
            openPoint(target);
          }
          break;
        case 'pick': if(!competition && !isCompetitionActive?.()) beginPicker(); break;
        case 'cancel': cancelPicker(); break;
        case 'tee': point=null; draw('pick'); break;
        case 'reset': renderer?.reset?.(); break;
        case 'height': relief=relief===1?3:1; renderer?.setRelief?.(relief); updateHeightButton(); break;
        case 'retry': draw('canvas'); break;
      }
    }
  },{signal:events.signal});
  article.addEventListener('keydown',event=>{
    if(event.key==='Escape' && picking) {
      event.preventDefault();
      cancelPicker();
    }
  },{signal:events.signal});
  scorecard();
  draw();
  return {destroy(){events.abort();release();}};
}
