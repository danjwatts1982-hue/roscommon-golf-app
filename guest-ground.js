import {
  clamp, model, layout, openGroundAt, teePerspective, standingLens, software, upload
} from './ground-models/ground-engine.js?v=ux-r451241r3';
import {scenes, meshSource} from './ground-models/scenes.js?v=ux-r451241r3';
import {guestTee, loadGuestHole} from './guest-terrain.js?v=ux-r451241r3';
import {isWaterViewpoint} from './guest-measure.js?v=ux-r451241r3';

// Keep only the most recently displayed hole's decoded model. Its camera,
// canvas and GPU resources still belong to each individual Ground view.
let lastDrawnModel = null;

export async function mountGuestGround(host, {
  number, tee = 'white', point, signal, onError, onReady, onInvalidPoint, onSlowLoad
}, mountScenery) {
  const events = new AbortController();
  const stopped = events.signal;
  const pointers = new Map();
  let canvas, observer, gl, mesh, raster, scenery;
  let opening = true, openingLens = standingLens, lastWidth = 0, lastHeight = 0;
  let camera, yaw, pitch, lens = standingLens;
  let frame = 0, waterTimer = 0, refineTimer = 0;
  let loadNoticeTimer, modelForFirstFrame;
  let lowResolution = false, dirty = true, waterVisible = false;
  const pond = number === 12;
  const frontNineTurf = number !== 12;
  const trial = pond ? globalThis.RoscommonScenery12 : null;
  const unsubscribe = trial?.onChange(()=>{
    if(opening && camera)reset();
    else update();
  });
  const motion = pond && window.matchMedia?.('(prefers-reduced-motion: reduce)');

  function destroy() {
    if (stopped.aborted) return;
    events.abort();
    unsubscribe?.();
    signal?.removeEventListener('abort', destroy);
    observer?.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(waterTimer);
    clearTimeout(refineTimer);
    clearTimeout(loadNoticeTimer);
    modelForFirstFrame = null;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    canvas?.remove();
    scenery?.destroy();
    pointers.clear();
    mesh = raster = gl = null;
  }

  function fail(message) {
    if (stopped.aborted) return;
    destroy();
    onError?.(message);
  }

  function rejectPoint(message) {
    destroy();
    (onInvalidPoint ?? onError)?.(message);
  }

  function canDraw() {
    return camera && !stopped.aborted && !document.hidden;
  }

  function update() {
    dirty = true;
    clearTimeout(waterTimer);
    if (!frame && canDraw()) frame = requestAnimationFrame(draw);
  }

  function draw(time) {
    frame = 0;
    if (!canDraw() || !host.clientWidth || !host.clientHeight) return;
    try {
      const animateWater = pond && !motion?.matches;
      const phase = animateWater ? time / 1000 : -1;
      if (dirty || !raster) {
        const extent = Math.max(host.clientWidth,host.clientHeight);
        const scale = raster ? Math.min(lowResolution ? .8 : 1.25, (lowResolution ? 400 : 620) / extent)
          : Math.min(window.devicePixelRatio || 1,1.75);
        const w = Math.max(1,Math.round(host.clientWidth * scale));
        const h = Math.max(1,Math.round(host.clientHeight * scale));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        if ((scenery || trial) && opening && (host.clientWidth !== lastWidth || host.clientHeight !== lastHeight))
          frameScenery();
        lastWidth = host.clientWidth; lastHeight = host.clientHeight;
        const cp = Math.cos(pitch), sp = Math.sin(pitch), sa = Math.sin(yaw), ca = Math.cos(yaw);
        const forward = [-sa*cp,ca*cp,-sp], right = [ca,sa,0], up = [-sa*sp,ca*sp,cp];
        if (raster) {
          waterVisible = raster(w,h,lens,camera.eye,right,up,forward,'ground',phase,trial?.enabled,frontNineTurf);
        } else {
          const {un} = mesh;
          gl.viewport(0,0,w,h);
          gl.uniform3fv(un.eye,camera.eye);
          gl.uniform3fv(un.right,right); gl.uniform3fv(un.up,up); gl.uniform3fv(un.forward,forward);
          gl.uniform2f(un.lens,lens*h/w,lens);
          gl.uniform1f(un.waterTime,phase);
          mesh.setDetailed(Boolean(trial?.enabled));
          mesh.setTurfGrain?.(frontNineTurf);
          if(trial) trial.setSky(gl,canvas,trial.enabled);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.drawElements(gl.TRIANGLES,mesh.baseIndices,gl.UNSIGNED_INT,0);
          if(trial?.enabled)mesh.drawTeeScenery();
          // Skip pond animation when neither mapped pond is in front of this eye.
          waterVisible = ponds.some(({x,y,radius}) =>
            (x-camera.eye[0])*forward[0] + (y-camera.eye[1])*forward[1] > -radius);
        }
        scenery?.draw({eye:camera.eye,forward,right,up,lens,width:host.clientWidth,height:host.clientHeight});
        dirty = false;
        if (modelForFirstFrame) {
          lastDrawnModel = {number, buffer:modelForFirstFrame};
          modelForFirstFrame = null;
          onReady?.();
        }
      } else {
        waterVisible = raster.drawWater(phase);
      }
      if (animateWater && waterVisible)
        waterTimer = setTimeout(() => { if (!frame && canDraw()) frame = requestAnimationFrame(draw); }, raster ? 80 : 50);
    } catch { fail('This device could not draw the ground view.'); }
  }

  function gesture() {
    opening = false;
    if (raster) {
      lowResolution = true;
      clearTimeout(refineTimer);
      refineTimer = setTimeout(() => { lowResolution = false; update(); },180);
    }
    update();
  }

  function rotate(dx,dy) {
    yaw += dx;
    pitch = clamp(pitch+dy,-1.45,1.45);
    gesture();
  }

  function zoom(factor) {
    const nativeMax = number <= 3 ? standingLens*3 : 3.5;
    const min = scenery?.responsiveLens ? Math.min(.93,openingLens*.55) : .93;
    const max = scenery?.responsiveLens ? Math.max(nativeMax,openingLens*2.5) : nativeMax;
    lens = clamp(lens*factor,min,max);
    gesture();
  }

  function createCanvas() {
    const element = document.createElement('canvas');
    element.tabIndex = 0;
    element.setAttribute('aria-label','Hole '+number+' at eye level, facing the green. Drag or use arrow keys to look around. Pinch or use plus and minus to zoom.');
    Object.assign(element.style,{display:'block',width:'100%',height:'100%',touchAction:'none'});
    return element;
  }

  let boardTap=null, suppressBoardClickUntil=0;
  const tapSlop=7;

  function bindLookControls(surface,isBoard=false) {
    const options={signal:stopped};
    surface.addEventListener('pointerdown', event => {
      if (event.button!==0 || !camera) return;
      if (event.pointerType==='touch' && event.isPrimary) pointers.clear();
      boardTap=isBoard && !pointers.size ? {
        id:event.pointerId,x:event.clientX,y:event.clientY,button:surface
      } : null;
      pointers.set(event.pointerId,[event.clientX,event.clientY]);
      // Keep tracking on the stationary canvas even if a drag carries the
      // physical sign out of view. A second contact cancels any pending tap.
      canvas.setPointerCapture(event.pointerId);
    },options);
    surface.addEventListener('pointermove', event => {
      const previous=pointers.get(event.pointerId);
      if (!previous) return;
      const next=[event.clientX,event.clientY];
      if (boardTap?.id===event.pointerId) {
        if (Math.hypot(next[0]-boardTap.x,next[1]-boardTap.y)<=tapSlop) return;
        boardTap=null;
      }
      pointers.set(event.pointerId,next);
      if (pointers.size===1) {
        rotate((next[0]-previous[0])*.008,-(next[1]-previous[1])*.006);
      } else if (pointers.size===2) {
        const other=[...pointers.entries()].find(([id])=>id!==event.pointerId)[1];
        const before=Math.hypot(previous[0]-other[0],previous[1]-other[1]);
        const after=Math.hypot(next[0]-other[0],next[1]-other[1]);
        if (before>4 && after>4) {
          rotate((next[0]-previous[0])*.004,-(next[1]-previous[1])*.003);
          zoom(after/before);
        }
      }
    },options);
    function finishPointer(event,commit) {
      if (!pointers.has(event.pointerId)) return;
      const tap=boardTap;
      pointers.delete(event.pointerId);
      boardTap=null;
      suppressBoardClickUntil=performance.now()+800;
      if (!commit || tap?.id!==event.pointerId || tap.button.disabled || pointers.size ||
          Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>tapSlop) return;
      // Pointer capture retargets the release to the canvas. Confirm that
      // the finger still covers the painted sign before opening its dialog.
      const underFinger=document.elementFromPoint(event.clientX,event.clientY);
      if (!tap.button.contains(underFinger)) return;
      tap.button.focus({preventScroll:true});
      tap.button.click();
    }
    surface.addEventListener('pointerup',event=>finishPointer(event,true),options);
    surface.addEventListener('pointercancel',event=>finishPointer(event,false),options);
    if (!isBoard) surface.addEventListener('lostpointercapture',event=>finishPointer(event,false),options);
    if (isBoard) {
      surface.addEventListener('click',event=>{
        // Some browsers also synthesize a click after pointer capture. The
        // physical tap was handled above; native keyboard/AT clicks pass on.
        if (performance.now()<suppressBoardClickUntil && (event.detail>0 || event.pointerType)) {
          event.preventDefault();
          event.stopPropagation();
        }
      },options);
    }
    surface.addEventListener('wheel',event=>{
      event.preventDefault();
      boardTap=null;
      zoom(Math.exp(-clamp(event.deltaY,-250,250)*.002));
    },{passive:false,signal:stopped});
    surface.addEventListener('keydown', event => {
      switch (event.key) {
        case 'ArrowLeft': rotate(.16,0); break;
        case 'ArrowRight': rotate(-.16,0); break;
        case 'ArrowUp': rotate(0,-.12); break;
        case 'ArrowDown': rotate(0,.12); break;
        case '+': case '=': zoom(1/.78); break;
        case '-': zoom(1/1.28); break;
        default: return;
      }
      event.preventDefault();
    },options);
  }

  let ponds = [];
  function frameScenery() {
    const size=host.clientWidth/host.clientHeight;
    const frame=trial?.enabled && !point ? trial.teeFrame(camera,size) :
      scenery?.framing(host.clientWidth,host.clientHeight) ?? {...camera,lens:standingLens};
    ({yaw,pitch,lens}=frame);
    openingLens = lens;
  }

  function reset() {
    if (!camera || stopped.aborted) return;
    opening = true;
    if ((scenery || trial) && host.clientWidth && host.clientHeight) frameScenery();
    else { yaw = camera.yaw; pitch = camera.pitch; lens = standingLens; }
    update();
  }

  const controller = {destroy,reset};
  if (signal?.aborted) { destroy(); return controller; }
  signal?.addEventListener('abort',destroy,{once:true});
  if (!Number.isInteger(number) || !scenes[number]) {
    fail('Choose a hole from 1 to 18.');
    return controller;
  }
  // Start loading immediately and return a cancellable controller. Only the
  // selected hole's survey and mesh are downloaded on opening Ground.
  async function start() {
    // Let a slow transfer finish unless the visitor chooses to retry or leave.
    if (onSlowLoad) loadNoticeTimer = setTimeout(onSlowLoad,10000);
    const [hole,buffer] = await Promise.all([
      loadGuestHole(number),
      lastDrawnModel?.number === number ? lastDrawnModel.buffer : model(meshSource(number),stopped)
    ]);
    clearTimeout(loadNoticeTimer);
    if (stopped.aborted) return;
    const native = layout(buffer);
    const base = {...native,buffer,contourEnd:native.indices};
    const geometry = trial ? trial.teeScenery(base,(s,t)=>openGroundAt(base,[s,t],null,false,true)?.[2]) : base;
    const position = point ?? guestTee(hole,tee);
    if (!Number.isFinite(position?.s) || !Number.isFinite(position?.t)) {
      fail('Choose a spot on the hole to open Ground.');
      return;
    }
    // Both the plan and the native exports measure from the same reference
    // tee. Cast onto its actual triangles; axis transposition happens there.
    const surveyPoint = [position.s,position.t];
    if (point && isWaterViewpoint(hole,point)) {
      rejectPoint('That spot is in water. Choose a spot on dry ground.');
      return;
    }
    const [along,across,height] = scenes[number].centre;
    // At the cup the flag itself intersects the vertical ray. Stand on the
    // underlying green there; keep the overhead-clearance check everywhere else.
    const atCup = Math.hypot(position.s-along,position.t-across) < .35;
    const origin = openGroundAt(geometry,surveyPoint,null,true,atCup);
    if (!origin) {
      if (point) rejectPoint('There is no clear ground at that spot. Choose another spot.');
      else fail('The tee viewpoint could not load. Choose a viewpoint on the map.');
      return;
    }
    const target = openGroundAt(geometry,[along,across],null,false,true) || [across,along,height];
    camera = teePerspective(origin,target);
    // If the visitor picked the pin itself, keep a horizontal horizon.
    if (Math.hypot(origin[0]-target[0],origin[1]-target[1]) < 1) {
      const reference = guestTee(hole,tee);
      camera.yaw = -Math.atan2(across-reference.t,along-reference.s);
      camera.pitch = 0;
    }
    if (pond) ponds = (hole.waters || []).map(ring => {
      const x = ring.reduce((sum,p)=>sum+p[1],0)/ring.length;
      const y = ring.reduce((sum,p)=>sum+p[0],0)/ring.length;
      return {x,y,radius:Math.max(...ring.map(p=>Math.hypot(p[1]-x,p[0]-y)))};
    });
    canvas = createCanvas();
    try {
      gl = canvas.getContext('webgl2',{alpha:!!trial,antialias:true,depth:true,powerPreference:'low-power'});
      if (gl) mesh = upload(gl,geometry);
    } catch {
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      gl = null;
      canvas = createCanvas();
    }
    if (!mesh) raster = software(canvas,geometry,false,pond);
    host.replaceChildren(canvas);
    if (mountScenery) {
      const teePoint = guestTee(hole,tee);
      const teeOrigin = point ? openGroundAt(geometry,[teePoint.s,teePoint.t],null,true) : origin;
      scenery = mountScenery({
        host,hole,teeOrigin,target,eye:camera.eye,camera,geometry,
        fromTee:!point,
        focusLook() { canvas.focus({preventScroll:true}); },
        groundAt(x,y) { return openGroundAt(geometry,[y,x],null,true); }
      });
      if (scenery?.description) canvas.setAttribute('aria-label',scenery.description);
    }
    bindLookControls(canvas);
    if (scenery?.readButton) bindLookControls(scenery.readButton,true);
    if (gl) canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      if (stopped.aborted) return;
      try {
        gl = mesh = null;
        const oldCanvas = canvas;
        canvas = createCanvas();
        raster = software(canvas,geometry,false,pond);
        oldCanvas.replaceWith(canvas);
        if (scenery?.description) canvas.setAttribute('aria-label',scenery.description);
        boardTap=null; pointers.clear();
        bindLookControls(canvas); update();
      } catch { fail('This device could not draw the ground view.'); }
    },{once:true,signal:stopped});
    observer = new ResizeObserver(update);
    observer.observe(host);
    document.addEventListener('visibilitychange',()=>{
      if (!document.hidden) update();
      else { clearTimeout(waterTimer); cancelAnimationFrame(frame); frame = 0; }
    },{signal:stopped});
    motion?.addEventListener?.('change', update,{signal:stopped});
    modelForFirstFrame = buffer;
    reset();
  }
  start().catch(() => fail(globalThis.navigator?.onLine === false
    ? 'Ground view needs a connection once to download this hole’s 3D model.'
    : 'The ground model could not load. Please try again.'));
  return controller;
}
