import {retryUnavailableGoogle} from './play/satellite-provider.js?v=ux-r451260r1';
import {loadGuestHole} from './guest-terrain.js?v=ux-r451260r1';
import {baseLayer, contourLines, courseFeatures, mapSymbols, DAY, PLAN_FONT} from './plan-source/illustrated.js?v=ux-r451260r1';
import {imageFrames} from './plan-source/image-frames.js?v=ux-r451260r1';
import {drawMeasurement} from './plan-source/measurement-overlay.js?v=ux-r451260r1';
import {guestTee,measureLegs} from './guest-measure.js?v=ux-r451260r1';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const tau = Math.PI * 2;
// Release 1 "Glance": the tee is a disc in its tee colour with its letter, as everywhere else in the app.
const teeDiscs = {red:['#a80f3a','#ffffff'], green:['#7ab530','#0b1a0f'], blue:['#1f5fc4','#ffffff'], white:['#ffffff','#0f2d23']};
// Release 1: with no photo the guide's plan is the daylight yardage-book page for all 18 holes, drawn from the survey.
// The hand-painted plates (dark pictures of holes 1, 2, 3 and 9) stay in the tree for a later dusk look.
const DAYLIGHT_PLAN = true;

function bounds(points) {
  const box = {left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
  for (const [x,y] of points) {
    box.left=Math.min(box.left,x); box.right=Math.max(box.right,x);
    box.top=Math.min(box.top,y); box.bottom=Math.max(box.bottom,y);
  }
  return box;
}

function landmarks(h, start) {
  // Avoid shrinking the tee-to-green corridor to include the neighbouring ponds.
  const waters=h.n===2 ? [] : h.waters.flat().filter(([s])=>s>-40 && s<h.back[0]+35);
  const canopy=(h.trees||[]).filter(tree=>!tree.contextOnly).flatMap(tree=>{
    const [s,t]=tree.point;
    return [[s-tree.radiusAlong,t-tree.radiusRight],[s+tree.radiusAlong,t+tree.radiusRight]];
  });
  return [start,h.referenceTee||[0,0],h.front,h.centre,h.back,...window.CourseMap.greenEdge(h),
    ...h.fairways.flat(),...h.bunkers.flat(),...waters,...canopy,
    ...(h.teeOutline||[]), ...(h.additionalTees||[]).flatMap(tee=>tee.outline),
    ...(h.roughPatches||[]).flatMap(patch=>patch.ring), ...(h.obLines||[]).flatMap(line=>line.points)];
}

// The image and pointer inverse both use this same tee-relative metre frame.
function drawImage(ctx, surface, frame, project) {
  const [top,left,bottom,right]=frame;
  const [x,y]=project([top,left]), a=project([top,right]), b=project([bottom,left]);
  ctx.save();
  ctx.transform((a[0]-x)/surface.width,(a[1]-y)/surface.width,
    (b[0]-x)/surface.height,(b[1]-y)/surface.height,x,y);
  ctx.drawImage(surface,0,0);
  ctx.restore();
}

function surveySurface(h, features) {
  const edge=bounds(features.map(([s,t])=>[t,-s]));
  const left=Math.floor(edge.left-90), top=Math.ceil(-edge.top+64);
  const width=Math.ceil(edge.right-left+90), height=Math.ceil(top+edge.bottom+64);
  const scale=Math.min(3.6,2000/height,1800/width);
  const surface=document.createElement('canvas');
  const view={scale,point:([s,t])=>[(t-left)*scale,(top-s)*scale]};
  baseLayer(surface,h,view,contourLines(h),width*scale,height*scale,1);
  return {surface,frame:[top,left,top-surface.height/scale,left+surface.width/scale]};
}

async function planSurface(h, features) {
  const frame=DAYLIGHT_PLAN ? null : imageFrames[h.n];
  if (frame) {
    const image=new Image();
    image.src=new URL(h.n === 2 ? './play/maps/plan-2-shared-pond.webp?v=ux-r451260r1' : './plan-source/plan-'+h.n+'.webp'+([1,9].includes(h.n)?'?v=ux-r451260r1':''),import.meta.url).href;
    try {
      await image.decode();
      return {surface:image,frame,painted:true};
    } catch { /* The surveyed illustration is available if artwork fails to decode. */ }
  }
  return {...surveySurface(h,features),painted:false};
}

// A label on a small plate. On the daylight plan: paper, an ink edge and ink words at 15 px (the player's plates);
// over the photo the dark plate it always had, at the 14 px floor.
function label(ctx, text, x, y, width, height, occupied, allowStacked=false, day=false, gap=12) {
  if (x<0 || x>width || y<0 || y>height) return;
  ctx.save();
  ctx.font=(day?'700 15px ':'600 14px ')+PLAN_FONT;
  const h=day?28:24, w=Math.ceil(ctx.measureText(text).width)+(day?20:16);
  const positions=[[x+gap,y-h/2],[x-w-gap,y-h/2]];
  if(allowStacked) positions.push([x-w/2,y+gap],[x-w/2,y-h-gap-2]);
  for (const [left,top] of positions) {
    if(left<3 || left+w>width-3 || top<3 || top+h>height-3) continue;
    if (occupied.some(([l,t,r,b])=>left<r+2 && left+w>l-2 && top<b+2 && top+h>t-2)) continue;
    ctx.fillStyle=day?DAY.raised:'#19372c'; ctx.strokeStyle=day?DAY.night:'#e7e9c9'; ctx.lineWidth=day?1.5:1.2;
    ctx.beginPath(); ctx.roundRect(left,top,w,h,day?8:6); ctx.fill(); ctx.stroke();
    ctx.fillStyle=day?DAY.ink:'#fff9e9'; ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillText(text,left+w/2-ctx.measureText(text).width/2,top+h/2+.5);
    occupied.push([left,top,left+w,top+h]); break;
  }
  ctx.restore();
}

// The 100 / 150 lines across the hole and their numbers. The placement is the survey's own (survey/geometry.js,
// drawRangeLabels); only the paint and the size are new: 14 px or more, and paper plates on the daylight plan.
function drawRangeLines(ctx, ranges, project, day) {
  if(!day) window.CourseMap.drawRangeLines(ctx,ranges,project,3.8,1.9);
  else {
    ctx.save(); ctx.lineJoin='round'; ctx.lineCap='round';
    for(const range of ranges){
      const pts=range.points.map(project);
      for(const [colour,width] of [[DAY.raised,4.2],[DAY.ink,1.9]]){
        ctx.beginPath(); pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
        ctx.strokeStyle=colour; ctx.lineWidth=width; ctx.stroke();
      }
    }
    ctx.restore();
  }
}
function drawRangeLabels(ctx, ranges, project, bounds, occupied, unit, day) {
  ctx.save(); ctx.textAlign='left'; ctx.textBaseline='middle';
  ctx.font=(day?'700 15px ':'700 14px ')+PLAN_FONT;
  const height=day?28:24;
  for(const range of ranges){
    const pts=range.points, mid=project(range.anchor);
    const edges=[project(pts[0]),project(pts[pts.length-1])].filter(Boolean).sort((a,b)=>a[0]-b[0]);
    const text=window.CourseRanges.compactLabel(range,unit);
    const width=Math.ceil(ctx.measureText(text).width)+(day?20:16);
    if(width+8>bounds.right-bounds.left || height+8>bounds.bottom-bounds.top) continue;
    let placement=null;
    const anchors=range.labelOnFairway?[mid,...edges]:[...edges,mid];
    for(const q of anchors){
      if(!q) continue;
      const [ax,ay]=q;
      if(ax<bounds.left || ax>bounds.right || ay<bounds.top || ay>bounds.bottom) continue;
      const centreTag=range.labelOnFairway && q===mid;
      const outward=!mid || ax<=mid[0] ? -1 : 1;
      const shifts=centreTag?[-height*.65,height*.65,0]:[0,-height*.68,height*.68,-height,height];
      for(const side of (centreTag?[0]:[outward,-outward])){
        const left=side===0?ax-width/2:side<0?ax-width-8:ax+8;
        const l=clamp(left,bounds.left+3,bounds.right-width-3);
        for(const shift of shifts){
          const t=clamp(ay-height/2+shift,bounds.top+2,bounds.bottom-height-2);
          if(occupied.some(r=>l<r[2]+3 && l+width>r[0]-3 && t<r[3]+3 && t+height>r[1]-3)) continue;
          placement={ax,ay,l,t}; break;
        }
        if(placement) break;
      }
      if(placement) break;
    }
    if(!placement) continue;
    const {ax,ay,l,t}=placement;
    occupied.push([l,t,l+width,t+height]);
    ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(clamp(ax,l,l+width),clamp(ay,t+4,t+height-4));
    ctx.lineWidth=day?3.5:2.5; ctx.strokeStyle=day?DAY.raised:'#29392c'; ctx.stroke();
    ctx.lineWidth=day?1.5:1; ctx.strokeStyle=day?DAY.ink:range.color; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(l,t,width,height,day?8:5);
    ctx.fillStyle=day?DAY.raised:'rgba(23,39,29,.94)'; ctx.fill();
    ctx.lineWidth=day?1.5:1; ctx.strokeStyle=day?DAY.night:range.color; ctx.stroke();
    ctx.fillStyle=day?DAY.ink:range.color; ctx.fillText(text,l+(day?10:8),t+height/2+.5);
  }
  ctx.restore();
}

export async function mountGuestPlan(host,{number,tee='white',unit='yd',point=null,picking=false,
  target=null,signal,onPoint,onMeasure,onTargetLayout,onSurface,onError,onReady}) {
  const noop={destroy(){},reset(){},setTarget(){},setUnit(){}};
  const hole=await loadGuestHole(number);
  if(signal?.aborted) return noop;
  const chosen=guestTee(hole,tee);
  const start=[chosen.s,chosen.t], features=landmarks(hole,start);
  const ranges=window.CourseMap.centreRanges(hole);
  const vegetation=window.CourseMap.vegetationFeatures(hole);
  const canvas=document.createElement('canvas');
  canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;user-select:none;';
  canvas.style.cursor=picking?'crosshair':'grab';
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','Hole '+number+' interactive map. Use arrow keys to pan, plus and minus to zoom, or Home to fit the hole.'+
    (picking?' Press Enter to choose the centre of the view as your viewpoint.':' Press Enter to measure to the centre of the view.'));
  host.replaceChildren(canvas);
  const ctx=canvas.getContext('2d');
  if(!ctx) {canvas.remove(); onError?.(); return noop;}
  const events=new AbortController(), pointers=new Map();
  const toolbar=host.closest?.('.scene-wrap')?.querySelector('.scene-tools');
  let bottomTools=null;
  let w=0,height=0,ratio=1,angle=0,cos=1,sin=0,scale=1,zoom=1,originX=0,originY=0;
  let panX=0,panY=0,raf=0,dead=false,gesture=null,ready=false;
  let aerial=null,illustration=null,loading=null,photoFailed=false,illustrationFailed=false,coverageTimer;
  let illustrationTimer,illustrationStarted=false,fallbackAnnounced=false;

  function setTarget(value) {
    target=Number.isFinite(value?.s) && Number.isFinite(value?.t) ? {s:value.s,t:value.t} : null;
    redraw();
  }
  function setUnit(value) {
    unit=value==='m'?'m':'yd';
    redraw();
  }
  function prepareIllustration() {
    clearTimeout(illustrationTimer);
    if(dead || aerial || illustrationStarted) return;
    illustrationStarted=true;
    void planSurface(hole,features).then(background=>{
      if(!dead && !aerial) {illustration=background;draw();}
    }).catch(()=>{
      if(dead) return;
      illustrationFailed=true;
      illustration=null;
      if(photoFailed && !aerial) onError?.('The hole map could not load.');
    });
  }
  async function loadPhoto() {
    if(dead || loading || photoFailed || !w || !height) return;
    const coverage=photoCoverage();
    if(aerial && covers(aerial.frame,coverage)) return;
    const request=new AbortController();
    loading=request;
    if(!aerial) {
      // Give a fast photo the first paint. Slow connections get a usable survey map.
      if(!illustrationStarted && !illustrationTimer) illustrationTimer=setTimeout(prepareIllustration,600);
      onSurface?.({status:'loading'});
    }
    try {
      retryUnavailableGoogle();
      const {loadSatellite}=await import('./plan-source/satellite.js?v=ux-r451260r1');
      if(request.signal.aborted) return;
      const data=await loadSatellite(hole,{signal:request.signal,coverage});
      if(request.signal.aborted || dead) return;
      if(!covers(data.frame,coverage)) throw new Error('Imagery did not cover the requested area.');
      const changeCredit=!aerial || aerial.credit!==data.credit || aerial.creditUrl!==data.creditUrl;
      aerial=data;
      clearTimeout(illustrationTimer);
      illustration=null;
      draw();
      if(changeCredit) onSurface?.({status:'satellite',credit:data.credit,creditUrl:data.creditUrl});
      // Include new corners if the player panned while this request was in flight.
      if(!covers(data.frame,photoCoverage())) scheduleCoverage();
    } catch {
      if(request.signal.aborted || dead) return;
      photoFailed=true;
      if(aerial) {
        keepPhotoInFrame();
        redraw();
      } else if(illustration) draw();
      else if(illustrationFailed) onError?.('The hole map could not load.');
      else prepareIllustration();
    } finally {
      if(loading===request) loading=null;
    }
  }
  function retryPhoto() {
    photoFailed=false;fallbackAnnounced=false;
    void loadPhoto();
  }

  const rotate=([s,t])=>[s*sin+t*cos,-s*cos+t*sin];
  const project=p=>{
    const [x,y]=rotate(p);
    return [originX+panX+x*scale*zoom,originY+panY+y*scale*zoom];
  };
  function toSurvey([x,y],offsetX,offsetY,magnification) {
    const a=(x-originX-offsetX)/(scale*magnification), b=(y-originY-offsetY)/(scale*magnification);
    return [a*sin-b*cos,a*cos+b*sin];
  }
  const unproject=p=>toSurvey(p,panX,panY,zoom);
  const screenCorners=()=>[[0,0],[w,0],[w,height],[0,height]];
  function photoCoverage() {
    const corners=screenCorners();
    const fitted=corners.map(p=>toSurvey(p,0,0,1));
    return panX||panY||zoom!==1 ? fitted.concat(corners.map(unproject)) : fitted;
  }
  function covers([top,left,bottom,right],points) {
    return points.every(([s,t])=>s<=top && s>=bottom && t>=left && t<=right);
  }
  function scheduleCoverage() {
    clearTimeout(coverageTimer);
    if(!aerial || dead || pointers.size) return;
    coverageTimer=setTimeout(()=>{
      if(!dead && !covers(aerial.frame,photoCoverage())) {
        if(photoFailed) {keepPhotoInFrame();redraw();}
        else void loadPhoto();
      }
    },200);
  }
  function keepPhotoInFrame() {
    // When offline, move only as far as the real photograph still covers.
    const [top,left,bottom,right]=aerial.frame;
    const visible=()=>bounds(screenCorners().map(unproject));
    let box=visible();
    zoom=clamp(zoom*Math.max(1,(box.right-box.left)/(top-bottom),(box.bottom-box.top)/(right-left)),.75,9);
    box=visible();
    const shiftS=Math.max(0,bottom-box.left)-Math.max(0,box.right-top);
    const shiftT=Math.max(0,left-box.top)-Math.max(0,box.bottom-right);
    const [dx,dy]=rotate([shiftS,shiftT]);
    panX-=dx*scale*zoom; panY-=dy*scale*zoom;
  }
  function fit() {
    const padX=Math.min(34,w*.08);
    const padTop=bottomTools ? 28 : Math.min(58,height*.12);
    const padBottom=bottomTools ? height-bottomTools[1]+13 : Math.min(36,height*.09);
    const usableHeight=Math.max(1,height-padTop-padBottom);
    // A wide, short phone can show more of the course across its long axis.
    const aspect=w/(bottomTools ? usableHeight : height);
    angle=clamp(8+(aspect-.55)*40,8,bottomTools?82:68)*Math.PI/180;
    cos=Math.cos(angle); sin=Math.sin(angle);
    const box=bounds(features.map(rotate));
    scale=Math.min((w-2*padX)/Math.max(1,box.right-box.left),
      usableHeight/Math.max(1,box.bottom-box.top));
    originX=w/2-(box.left+box.right)*scale/2;
    originY=(height+padTop-padBottom)/2-(box.top+box.bottom)*scale/2;
    panX=0; panY=0; zoom=1;
  }
  function draw() {
    if(dead || w<1 || height<1 || (!aerial && !illustration)) return;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const day=!aerial && !illustration.painted;
    // The stylesheet reads this to light the map's frame and tools for the daylight page.
    const surface=day?'plan':'photo';
    if(host.dataset.surface!==surface) host.dataset.surface=surface;
    ctx.fillStyle=aerial?'#35463d':illustration.painted?'#3b563e':DAY.rough; ctx.fillRect(0,0,w,height);
    const background=aerial||illustration;
    drawImage(ctx,background.surface,background.frame,project);
    const view={scale:scale*zoom,angle,point:project,bounds:{left:3,right:w-3,top:3,bottom:height-3}};
    // Both the measurement callouts and the fixed range labels consult these rectangles.
    const occupied=bottomTools ? [bottomTools,[w*.65-16,height-32,w,height]] : [];
    // The textured plans already contain their trees, fairways and hazards.
    if(!aerial && !illustration.painted) {
      const ob=courseFeatures(ctx,hole,view,false,vegetation);
      if(ob) occupied.push(ob);
    }
    drawRangeLines(ctx,ranges,project,day);
    if(!picking && Number.isFinite(target?.s) && Number.isFinite(target?.t)) {
      const legs=measureLegs(hole,tee,target,unit);
      drawMeasurement(ctx,project(start),project([target.s,target.t]),project(hole.centre),legs,w,height,occupied,day);
    }
    mapSymbols(ctx,hole.centre,view,w,height,unit,bottomTools,day);
    const [tx,ty]=project(start), [gx,gy]=project(hole.centre);
    const disc=chosen.mapped ? 10.5 : 5.5;
    if(!day){ctx.beginPath(); ctx.arc(tx,ty,disc+2,0,tau); ctx.fillStyle='#fffdf6'; ctx.fill();}
    ctx.beginPath(); ctx.arc(tx,ty,disc,0,tau);
    ctx.fillStyle=chosen.mapped ? (teeDiscs[tee]||teeDiscs.white)[0] : day ? DAY.raised : '#eef2de';
    ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle=DAY.ink; ctx.stroke();
    if(chosen.mapped){
      ctx.save(); ctx.font='700 14px '+PLAN_FONT; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle=(teeDiscs[tee]||teeDiscs.white)[1]; ctx.fillText(tee[0].toUpperCase(),tx,ty+.5); ctx.restore();
    }
    if(bottomTools) occupied.push([gx-3,gy-21,gx+15,gy+4],[tx-disc-2,ty-disc-2,tx+disc+2,ty+disc+2]);
    label(ctx,chosen.mapped ? tee[0].toUpperCase()+tee.slice(1)+' tee' : 'Reference tee',tx,ty,w,height,occupied,Boolean(bottomTools),day,chosen.mapped?16:12);
    label(ctx,'Green',gx,gy,w,height,occupied,Boolean(bottomTools),day);
    drawRangeLabels(ctx,ranges,project,view.bounds,occupied,unit,day);
    if(onTargetLayout && target && !picking) {
      if(!bottomTools) occupied.push([0,height-32,w*.35+16,height]);
      onTargetLayout(project([target.s,target.t]),occupied);
    }
    if(picking && Number.isFinite(point?.s) && Number.isFinite(point?.t)) {
      const [x,y]=project([point.s,point.t]);
      ctx.beginPath(); ctx.arc(x,y,6,0,tau); ctx.fillStyle=day?DAY.gold:'#e1bb69'; ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle=day?DAY.goldEdge:'#17362c'; ctx.stroke();
    }
    if(!aerial && photoFailed && !fallbackAnnounced) {
      fallbackAnnounced=true;
      onSurface?.({status:'error'});
    }
    if(!ready) {ready=true;onReady?.();}
  }
  function redraw() {
    if(dead || raf) return;
    raf=requestAnimationFrame(()=>{raf=0;draw();});
  }
  function toolbarBounds(width,height) {
    if(picking || typeof getComputedStyle!=='function' ||
      getComputedStyle(host).getPropertyValue('--plan-bottom-tools').trim()!=='1') return null;
    const box=toolbar?.getBoundingClientRect(), map=host.getBoundingClientRect?.();
    if(!box?.width || !box.height || !map) return [8,height-52,Math.min(width-8,92),height-8];
    return [box.left-map.left,box.top-map.top,box.right-map.left,box.bottom-map.top];
  }
  function resize() {
    const nextW=host.clientWidth,nextH=host.clientHeight;
    if(dead || !nextW || !nextH) return;
    const resized=w!==nextW || height!==nextH;
    const nextTools=toolbarBounds(nextW,nextH);
    const sameTools=nextTools && bottomTools ? nextTools.every((edge,i)=>edge===bottomTools[i]) : nextTools===bottomTools;
    if(!resized && sameTools) return;
    bottomTools=nextTools;
    if(resized) {
      w=nextW;height=nextH; ratio=Math.min(2,window.devicePixelRatio||1);
      canvas.width=Math.max(1,Math.round(w*ratio)); canvas.height=Math.max(1,Math.round(height*ratio));
    }
    if(resized || (zoom===1 && panX===0 && panY===0)) fit();
    draw();
    if((!aerial || !covers(aerial.frame,photoCoverage())) && !photoFailed) {
      if(resized && loading) {loading.abort(); loading=null;}
      void loadPhoto();
    } else if(aerial && photoFailed) {
      keepPhotoInFrame(); redraw();
    }
  }
  function anchor(world, position) {
    const [x,y]=project(world);
    panX+=position[0]-x; panY+=position[1]-y;
    // Keep at least a portion of the documented hole inside the view.
    const corners=features.map(project), box=bounds(corners);
    panX+=Math.max(0,w*.15-box.right)-Math.max(0,box.left-w*.85);
    panY+=Math.max(0,height*.15-box.bottom)-Math.max(0,box.top-height*.85);
    redraw(); scheduleCoverage();
  }
  function zoomAt(position,value) {
    const world=unproject(position);
    zoom=clamp(value,.75,9);
    anchor(world,position);
  }
  function position(e) {
    const rect=canvas.getBoundingClientRect();
    return [e.clientX-rect.left,e.clientY-rect.top];
  }
  function interval() {
    const [a,b]=[...pointers.values()];
    return {mid:[(a[0]+b[0])/2,(a[1]+b[1])/2], span:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))};
  }
  function begin(mayPick) {
    if(pointers.size===1) {
      const p=[...pointers.values()][0];
      gesture={start:p,world:unproject(p),mayPick};
    } else if(pointers.size>=2) {
      const pair=interval();
      gesture={span:pair.span,zoom,world:unproject(pair.mid),mayPick:false};
    } else gesture=null;
  }
  function selectPoint(p) {
    if(!ready) return;
    const [s,t]=unproject(p);
    if(picking) onPoint?.({s,t});
    else onMeasure?.({s,t});
  }
  const opts={signal:events.signal};
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0) return;
    canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId,position(e)); begin(pointers.size===1);
    canvas.style.cursor=picking?'crosshair':'grabbing';
  },opts);
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId) || !gesture) return;
    const p=position(e); pointers.set(e.pointerId,p);
    if(pointers.size===1) {
      if(gesture.mayPick && Math.hypot(p[0]-gesture.start[0],p[1]-gesture.start[1])<6) return;
      gesture.mayPick=false; anchor(gesture.world,p);
    } else {
      const pair=interval();
      zoom=clamp(gesture.zoom*pair.span/gesture.span,.75,9); anchor(gesture.world,pair.mid);
    }
  },opts);
  function finish(e, commit) {
    if(!pointers.has(e.pointerId)) return;
    const p=position(e);
    const select=commit && gesture?.mayPick && pointers.size===1 &&
      Math.hypot(p[0]-gesture.start[0],p[1]-gesture.start[1])<6;
    pointers.delete(e.pointerId); begin(false);
    if(!pointers.size) {
      canvas.style.cursor=picking?'crosshair':'grab';
      scheduleCoverage();
    }
    if(select) selectPoint(p);
  }
  canvas.addEventListener('pointerup',e=>finish(e,true),opts);
  canvas.addEventListener('pointercancel',e=>finish(e,false),opts);
  canvas.addEventListener('lostpointercapture',e=>finish(e,false),opts);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    const delta=e.deltaMode===1?e.deltaY*16:e.deltaMode===2?e.deltaY*height:e.deltaY;
    zoomAt(position(e),zoom*Math.exp(-delta*.002));
  },{...opts,passive:false});
  canvas.addEventListener('keydown',e=>{
    const mid=[w/2,height/2], world=unproject(mid);
    const keys={ArrowUp:[0,48],ArrowDown:[0,-48],ArrowLeft:[48,0],ArrowRight:[-48,0]};
    if(keys[e.key]) anchor(world,mid.map((v,i)=>v+keys[e.key][i]));
    else if(e.key==='+' || e.key==='=') zoomAt(mid,zoom*1.35);
    else if(e.key==='-') zoomAt(mid,zoom/1.35);
    else if(e.key==='Home') reset();
    else if(e.key==='Enter') selectPoint(mid);
    else return;
    e.preventDefault();
  },opts);
  function reset() {if(!w || !height) return;fit();redraw();retryPhoto();}
  const observer=new ResizeObserver(resize); observer.observe(host);
  if(toolbar) observer.observe(toolbar);
  window.addEventListener?.('resize',resize,{signal:events.signal});
  window.addEventListener?.('online',()=>{
    if(loading) {loading.abort();loading=null;}
    retryPhoto();
  },{signal:events.signal});
  function destroy() {
    if(dead) return;
    dead=true; clearTimeout(coverageTimer); clearTimeout(illustrationTimer); loading?.abort();
    events.abort(); observer.disconnect(); cancelAnimationFrame(raf);
    signal?.removeEventListener('abort',destroy); canvas.remove();
  }
  signal?.addEventListener('abort',destroy,{once:true});
  resize();
  return {destroy,reset,setTarget,setUnit};
}
