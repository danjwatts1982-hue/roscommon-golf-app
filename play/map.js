import {bindMapPinch} from './map-pinch.js?v=ux-r451317r1';
import course from './maps/hole-2-shared-course.js?v=ux-r451317r1';

import {hasPlayViews, isPar3Trial, isPilotHole, yardageHazards} from './course.js?v=ux-r451317r1';
import {waterCarryPoint} from './planner-hazard.js?v=ux-r451317r1';
import {CREDITS as SAT_CREDITS, tileSource as satTileSource, fetchBestSatelliteTile, getSatelliteStatus, retryUnavailableGoogle} from './satellite-provider.js?v=ux-r451317r1';
import {drawGreenSlope, drawApproachZones2D} from './green-slope.js?v=ux-r451317r1';
import {drawShotTracer} from './shot-tracer.js?v=ux-r451317r1';
import {drawDecadeTee, drawDecadeApproach} from './decade-tee.js?v=ux-r451317r1';
import {drawGainZoneCanvas} from './gain-zone.js?v=ux-r451317r1';
import {PHOTO, DAY, DUSK, MAP_FONT, paletteFor, surfaceName, isLightPlan, currentLook} from './map-palette.js?v=ux-r451317r1';

export const HOLES = course;
const METRES_PER_YARD = 0.9144;
const imageCache = new Map();
const satelliteCache = new Map();
const states = new WeakMap();
const activeStates = new Set();
const TAU = Math.PI * 2;
const valid = p => p && Number.isFinite(p.x) && Number.isFinite(p.y);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mid = (a, b) => ({x:(a.x+b.x)/2, y:(a.y+b.y)/2});
// Release 1 "Glance": the colours of this draw. draw() sets it from the surface under the labels and puts it back,
// so the ground view, which borrows the exported painters for its own canvas, always gets the photo set.
let PAL = PHOTO;
// The smallest thing a thumb is asked to hit (--tap in tokens.css). The buttons laid over the map are this tall.
const TAP = 48;
// Text drawn on a canvas before its font has loaded keeps the fallback's widths, so plates would be cut to the
// wrong size. Draw every live map once more when the faces arrive.
if (typeof document !== 'undefined' && document.fonts) {
  const redrawAll = () => { for (const state of activeStates) if (state.host?.isConnected && state.options) draw(state); };
  document.fonts.ready?.then(redrawAll).catch(() => {});
  document.fonts.addEventListener?.('loadingdone', redrawAll);
}

export function distanceYards(number, a, b) {
  const h = HOLES[number];
  return !h || !valid(a) || !valid(b) ? 0 : Math.hypot((a.x-b.x)*h.widthM, (a.y-b.y)*h.heightM) / METRES_PER_YARD;
}

// Project in course metres; normalized x and y use different scales.
export function closestBoundaryPoint(hole, origin, ring) {
  let best=null, nearest=Infinity;
  for (let i=0; i<ring.length; i++) {
    const [x,y]=ring[i], [endX,endY]=ring[(i+1)%ring.length];
    const dx=(endX-x)*hole.widthM, dy=(endY-y)*hole.heightM;
    const px=(origin.x-x)*hole.widthM, py=(origin.y-y)*hole.heightM;
    const t=clamp((px*dx+py*dy)/(dx*dx+dy*dy || 1),0,1);
    const dist=(px-t*dx)**2+(py-t*dy)**2;
    if (dist<nearest) { nearest=dist; best={x:x+t*(endX-x),y:y+t*(endY-y)}; }
  }
  return best;
}

// 42.0.8 (item 2): yards from a point to the green's EDGE: 0 inside the green outline (a recorded fringe can be), otherwise
// the nearest point of any green outline. null when the hole, its green outline or the point is unknown.
export function yardsToGreenEdge(number, p) {
  const h = HOLES[number], rings = h?.rings?.green || [];
  if (!h || !valid(p) || !rings.length) return null;
  if (onGreen(number, p)) return 0;
  return Math.min(...rings.map(r => distanceYards(number, p, closestBoundaryPoint(h, p, r))));
}

// Survey outlines stay fixed when the golfer moves a tee marker or pin.
// Group edges by height so a simulated shot checks only the edges its
// horizontal ray can cross. Include both end bands, then apply the same
// crossing test as before, including at a vertex.
const ringBounds = new WeakMap();
function contains(p, ring) {
  let box = ringBounds.get(ring);
  if (!box) {
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const [x, y] of ring) {
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    const count = Math.max(1, Math.ceil(ring.length / 8));
    const scale = bottom > top ? (count - 1) / (bottom - top) : 0;
    const bands = Array.from({length:count}, () => []);
    for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
      const a = ring[i], b = ring[j];
      const low = Math.floor((Math.min(a[1], b[1]) - top) * scale);
      const high = Math.floor((Math.max(a[1], b[1]) - top) * scale);
      for (let band = low; band <= high; band++) bands[band].push(a, b);
    }
    box = {left, right, top, bottom, scale, bands};
    ringBounds.set(ring, box);
  }
  if (p.y < box.top || p.y > box.bottom || p.x < box.left || p.x > box.right) return false;
  const edges = box.bands[Math.floor((p.y - box.top) * box.scale)];
  if (!edges) return false;
  let inside = false;
  for (let i=0; i<edges.length; i+=2) {
    const a = edges[i], b = edges[i+1];
    if ((a[1]>p.y)!==(b[1]>p.y) && p.x<(b[0]-a[0])*(p.y-a[1])/(b[1]-a[1])+a[0]) inside = !inside;
  }
  return inside;
}

// Today's pin can only stand on the green.
export function onGreen(number,p){return !!HOLES[number]&&valid(p)&&(HOLES[number].rings.green||[]).some(r=>contains(p,r));}

// Find the continuous stretch of green that contains the flag on the player's line.
export function greenEdgesOnLine(rings, from, pin) {
  if (!valid(from) || !valid(pin)) return null;
  const dx = pin.x - from.x, dy = pin.y - from.y;
  if (dx === 0 && dy === 0) return null;
  const at = t => ({x:from.x + t * dx, y:from.y + t * dy});
  for (const ring of rings) {
    const crossings = [];
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[j], [bx, by] = ring[i];
      const sideA = dx * (ay - from.y) - dy * (ax - from.x);
      const sideB = dx * (by - from.y) - dy * (bx - from.x);
      // Half-open edges count a shared vertex just once when the line crosses it.
      if ((sideA > 0) === (sideB > 0)) continue;
      const t = ((ax - from.x) * (by - ay) - (ay - from.y) * (bx - ax)) / (sideB - sideA);
      crossings.push(t);
    }
    crossings.sort((a, b) => a - b);
    for (let i = 1; i < crossings.length; i += 2) {
      const front = crossings[i - 1], back = crossings[i];
      if (front >= 0 && front <= 1 && back >= 1 && back > front) return {front:at(front), back:at(back)};
    }
  }
  return null;
}

// Previous pilot builds could copy an edited approach landing into the first-putt mark.
export function recordedPuttStart(number, point) {
  return onGreen(number, point) ? point : null;
}

// The shot log records rough. Caddie distinguishes the low gorse beds within it.
export function inGorse(number,p) {
  return !!HOLES[number]?.rings.gorse?.some(ring => contains(p,ring));
}

export function lieAt(number,p) {
  if (!HOLES[number] || !valid(p)) return 'unknown';
  for (const lie of ['tee','water','sand','green','fairway']) {
    if (HOLES[number].rings[lie].some(r=>contains(p,r))) return lie;
  }
  if (HOLES[number].neighbouringSand?.some(ring => contains(p,ring))) return 'sand';
  return 'rough';
}

export function elevation(h,p) {
  if (!h.elevation) return 0;
  const grid = h.elevation.rows;
  const s = (h.source.top-p.y*h.heightM-h.elevation.startAlong)/h.elevation.step;
  const t = ((p.x-.5)*h.widthM+h.source.mid-h.elevation.startRight)/h.elevation.step;
  const row = clamp(s,0,grid.length-1.001), col = clamp(t,0,grid[0].length-1.001);
  const i=Math.floor(row), j=Math.floor(col), f=row-i, g=col-j;
  return ((1-f)*((1-g)*grid[i][j]+g*grid[i][j+1])+f*((1-g)*grid[i+1][j]+g*grid[i+1][j+1]))*.1;
}

function projection(h,w,canvasHeight,mode,topInset=0,focus=null,course=false) {
  const recap=mode==='recap', terrain=mode==='3d';
  const height=canvasHeight-topInset;
  const ratio=w/height;
  let a=recap ? Math.PI/2 : (ratio>.98 ? .39 : .09);
  if (terrain) a+=.13;
  const wide=recap||focus?0:clamp((ratio-1.3)/.3,0,1);
  const spanX=w*.62;
  // Keep the flag, tee and surrounding hazards away from the map controls.
  const top=topInset?Math.max(34,height*.09):Math.max(74,height*.18), bottom=Math.max(32,height*.15);
  const spanY=Math.max(30,height-top-bottom);
  if(wide){
    const teeBearing=Math.atan2((h.tee.x-h.green.x)*h.widthM,(h.tee.y-h.green.y)*h.heightM);
    const diagonal=teeBearing+Math.atan2(spanX*(terrain?.78:1),spanY);
    a+=(diagonal-a)*wide;
  }
  const cos=Math.cos(a), sin=Math.sin(a);
  let xScale=recap ? Math.min(w*.87/(h.heightM*.73),height/(h.heightM*.23)) : Math.min(height*(terrain?1.24:1.05)/h.heightM,w/((terrain?.52:.47)*h.heightM));
  // A focus draws one stretch of the hole large: the tee shot under an open tee plan.
  const centre=focus?mid(focus.a,focus.b):mid(h.tee,h.green);
  if(focus){const len=Math.max(focus.minLen||60,Math.hypot((focus.a.x-focus.b.x)*h.widthM,(focus.a.y-focus.b.y)*h.heightM));xScale=Math.min(height*(focus.fill||.6)/len,w/(len*.55));}
  const baseHeight=terrain ? elevation(h,centre) : 0;
  function plane(p,lift=0) {
    const dx=(p.x-centre.x)*h.widthM, dy=(p.y-centre.y)*h.heightM;
    const x=dx*cos-dy*sin, y=dx*sin+dy*cos;
    const depth=terrain ? 1+clamp(y/h.heightM,-.8,.8)*.43 : 1;
    const yy=terrain ? y*.78-(elevation(h,p)-baseHeight+lift)*.8 : y;
    return {x:x*depth, y:yy*depth};
  }
  let originX=w*.5, originY=height*(terrain?.46:.49);
  if(wide){
    const tee=plane(h.tee),green=plane(h.green);
    const fit=Math.min(spanX/Math.abs(tee.x-green.x),spanY/Math.abs(tee.y-green.y));
    xScale+=(fit-xScale)*wide;
    originX-=(tee.x+green.x)*xScale*.5*wide;
    originY+=(top+spanY*.5-(tee.y+green.y)*xScale*.5-originY)*wide;
  }
  // Release 39.9.35: the course layout has no controls along the top of the map, so the flat map opens with
  // tee to green filling the height between a flag's clearance at the top and the strip at the foot.
  if(course&&!recap&&!terrain&&!focus&&!wide){
    const tee=plane(h.tee),green=plane(h.green),courseTop=Math.max(60,height*.1),courseBottom=24;
    const room=Math.max(30,height-courseTop-courseBottom);
    const fit=Math.min(room/Math.max(1,Math.abs(tee.y-green.y)),spanX/Math.max(1,Math.abs(tee.x-green.x)));
    // Never smaller than before, and no more than a third larger, so wide hazards stay on the map.
    xScale=clamp(fit,xScale,xScale*1.33);
    originX=w*.5-(tee.x+green.x)*xScale*.5;
    originY=courseTop+room*.5-(tee.y+green.y)*xScale*.5;
  }
  function xy(p,lift=0){
    const v=plane(p,lift);
    return {x:originX+v.x*xScale,y:topInset+originY+v.y*xScale};
  }
  function point(x,y) {
    let p={...centre};
    for(let i=0;i<8;i++) {
      const here=xy(p), ex=xy({x:p.x+.001,y:p.y}), ey=xy({x:p.x,y:p.y+.001});
      const aa=(ex.x-here.x)*1000, bb=(ey.x-here.x)*1000, cc=(ex.y-here.y)*1000, dd=(ey.y-here.y)*1000, det=aa*dd-bb*cc;
      if(Math.abs(det)<.01) break;
      const dx=x-here.x,dy=y-here.y;
      p={x:p.x+(dd*dx-bb*dy)/det,y:p.y+(aa*dy-cc*dx)/det};
      if(Math.abs(dx)+Math.abs(dy)<.05)break;
    }
    return {x:clamp(p.x,0,1), y:clamp(p.y,0,1)};
  }
  return {xy,point,xScale};
}

const ILLUSTRATED_PLATES = new Set([1, 2, 9]);
const illustratedPlateCache = new WeakMap();
const landmarkCache = new Map();
const landmarkLoading = new Set();
let parklandPatternCanvas = null;

// Reuse the modern Plan overview atlases (./first/course.webp, second.webp, hole-3..18.webp)
// across all 18 holes so Shot review, Saved round review, and Move start/finish match the main Plan view.
export function planAtlasSpec(h) {
  if (!h || !h.green || !h.widthM || !h.heightM) return null;
  const n = h.number;
  const centre = n === 1 ? 149 : n === 2 ? 176 : Math.round(0.365 * h.heightM);
  const size = n <= 2 ? 430 : Math.max(280, Math.ceil((2 * centre + 100) / 20) * 20);
  const atlasFile = n === 1 ? 'course.webp' : n === 2 ? 'second.webp' : 'hole-' + n + '.webp';
  const outsideFile = n === 1 ? 'outside.webp' : n === 2 ? 'second-outside.webp' : 'hole-' + n + '-outside.webp';
  const makeBounds = span => [
    h.green.x - (span / 2) / h.widthM,
    h.green.y - (span / 2 - centre) / h.heightM,
    h.green.x + (span / 2) / h.widthM,
    h.green.y + (span / 2 + centre) / h.heightM
  ];
  return {
    atlasUrl: new URL('./first/' + atlasFile, import.meta.url).href,
    outsideUrl: new URL('./first/' + outsideFile, import.meta.url).href,
    bounds: makeBounds(size),
    outsideBounds: makeBounds(1080)
  };
}

function stToNorm(h, s, t) {
  return [0.5 + (t - h.source.mid) / h.widthM, (h.source.top - s) / h.heightM];
}
function loadRoadside12Script() {
  if (globalThis.ROS_ROADSIDE12) return Promise.resolve(globalThis.ROS_ROADSIDE12);
  if (typeof document === 'undefined' || !document.head) return Promise.resolve(null);
  return new Promise(resolve => {
    const s = document.createElement('script');
    s.src = new URL('../survey/roadside12.js', import.meta.url).href;
    s.onload = () => resolve(globalThis.ROS_ROADSIDE12 || null);
    s.onerror = () => resolve(null);
    document.head.append(s);
  });
}
function ensureHoleLandmarks(holeNum, onReady) {
  if (![3, 12].includes(holeNum) || landmarkCache.has(holeNum) || landmarkLoading.has(holeNum)) return;
  const h = HOLES[holeNum];
  if (!h?.source) return;
  landmarkLoading.add(holeNum);
  const convRing = pts => (pts || []).map(([s, t]) => stToNorm(h, s, t));
  const job = holeNum === 3
    ? import('../survey/hole-3.js?v=ux-r451317r1').then(({default: g}) => ({
        yard: g?.contextYard?.yard?.outline ? convRing(g.contextYard.yard.outline) : null,
        buildings: (g?.contextYard?.buildings || []).map(b => ({
          ring: convRing(b.footprint),
          colour: b.roofColour || '#7a807a'
        })),
        boundary: g?.contextYard?.boundary?.points ? convRing(g.contextYard.boundary.points) : null,
        paths: (g?.paths || []).map(convRing)
      }))
    : Promise.all([
        import('../survey/hole-12.js?v=ux-r451317r1').then(({default: g}) => g).catch(() => null),
        loadRoadside12Script()
      ]).then(([g, rs]) => ({
        road: rs?.road?.points ? {points: convRing(rs.road.points), widthM: rs.road.widthMetres || 4.8, name: rs.road.name || 'Golf Links Road'} : null,
        boundary: rs?.boundary?.points ? convRing(rs.boundary.points) : null,
        paths: (g?.paths || []).map(convRing),
        crossing: g?.crossing?.outline ? convRing(g.crossing.outline) : null,
        retainingBank: g?.retainingBank?.line ? convRing(g.retainingBank.line) : null
      }));
  job.then(data => {
    landmarkCache.set(holeNum, data);
    onReady?.();
  }).catch(() => {
    landmarkCache.set(holeNum, null);
  }).finally(() => landmarkLoading.delete(holeNum));
}

function parklandPattern(ctx) {
  if (!parklandPatternCanvas && typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = 180; c.height = 180;
    const g = c.getContext('2d');
    if (g) {
      g.fillStyle = '#476148';
      g.fillRect(0, 0, 180, 180);
      const blobs = [
        [28, 34, 46, 'rgba(90, 118, 78, 0.24)'],
        [124, 26, 52, 'rgba(54, 78, 56, 0.24)'],
        [78, 102, 58, 'rgba(98, 126, 84, 0.20)'],
        [152, 134, 48, 'rgba(52, 76, 55, 0.24)'],
        [34, 148, 44, 'rgba(84, 112, 74, 0.20)'],
        [114, 72, 34, 'rgba(108, 136, 90, 0.16)']
      ];
      for (const [x, y, r, col] of blobs) {
        for (const ox of [-180, 0, 180]) for (const oy of [-180, 0, 180]) {
          const grad = g.createRadialGradient(x + ox, y + oy, 2, x + ox, y + oy, r);
          grad.addColorStop(0, col);
          grad.addColorStop(1, 'rgba(71, 97, 72, 0)');
          g.fillStyle = grad;
          g.beginPath(); g.arc(x + ox, y + oy, r, 0, TAU); g.fill();
        }
      }
      parklandPatternCanvas = c;
    }
  }
  return parklandPatternCanvas ? ctx.createPattern(parklandPatternCanvas, 'repeat') : '#476148';
}

function projectHolePoint(fromHole, toHole, x, y) {
  const s1 = fromHole.source.top - y * fromHole.heightM;
  const t1 = (x - 0.5) * fromHole.widthM + fromHole.source.mid;
  const dEast = s1 * fromHole.source.east + t1 * fromHole.source.north;
  const dNorth = s1 * fromHole.source.north - t1 * fromHole.source.east;
  const lat = fromHole.source.lat + dNorth / 111195;
  const lon = fromHole.source.lon + dEast / (111195 * Math.cos(fromHole.source.lat * Math.PI / 180));
  const e2 = (lon - toHole.source.lon) * 111195 * Math.cos(toHole.source.lat * Math.PI / 180);
  const n2 = (lat - toHole.source.lat) * 111195;
  const s2 = e2 * toHole.source.east + n2 * toHole.source.north;
  const t2 = e2 * toHole.source.north - n2 * toHole.source.east;
  return {
    x: 0.5 + (t2 - toHole.source.mid) / toHole.widthM,
    y: (toHole.source.top - s2) / toHole.heightM,
    s1
  };
}

// Smooth out the feathered Hole-1 fairway stub seam on Hole 2's shared-pond art plate
// using the exact surveyed Hole 1 fairway geometry projected into Hole 2's pixel frame.
function outdoorContrastPlate(im, hole) {
  if (!hole || hole.number !== 2 || !hole.bounds || !HOLES[1]?.rings?.fairway?.length) return im;
  if (typeof document === 'undefined' || !document.createElement) return im;
  if (illustratedPlateCache.has(im)) return illustratedPlateCache.get(im);
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
  if (!w || !h) return im;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return im;
  ctx.drawImage(im, 0, 0, w, h);
  const h1 = HOLES[1];
  const [left, top, right, bottom] = hole.bounds;
  const toPx = (nx, ny) => [(nx - left) * w / (right - left), (ny - top) * h / (bottom - top)];
  const fw1 = (h1.rings.fairway[0] || []).map(([x, y]) => {
    const p = projectHolePoint(h1, hole, x, y);
    const [px, py] = toPx(p.x, p.y);
    return {px, py, s1: p.s1};
  });
  const gr1 = (h1.rings.green?.[0] || []).map(([x, y]) => {
    const p = projectHolePoint(h1, hole, x, y);
    return toPx(p.x, p.y);
  });
  if (fw1.length >= 3 && gr1.length >= 3) {
    // 1. Softly paint out the misaligned feathered green smear immediately left/behind the 1st green approach.
    const seamPts = fw1.filter(p => p.s1 >= 185 && p.s1 <= 268);
    if (seamPts.length) {
      const cx = seamPts.reduce((a, p) => a + p.px, 0) / seamPts.length;
      const cy = seamPts.reduce((a, p) => a + p.py, 0) / seamPts.length;
      const rx = Math.max(42, w * 0.085);
      const ry = Math.max(36, h * 0.055);
      ctx.save();
      ctx.translate(cx - rx * 0.25, cy - ry * 0.1);
      ctx.scale(1, ry / rx);
      const mask = ctx.createRadialGradient(0, 0, rx * 0.28, 0, 0, rx);
      mask.addColorStop(0, 'rgba(69, 94, 70, 0.96)');
      mask.addColorStop(0.68, 'rgba(69, 94, 70, 0.84)');
      mask.addColorStop(1, 'rgba(69, 94, 70, 0)');
      ctx.fillStyle = mask;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // 2. Redraw Hole 1's surveyed fairway smoothly in Hole 2's pixel space so it flows cleanly into the 1st green.
    ctx.save();
    ctx.beginPath();
    fw1.forEach((p, i) => i ? ctx.lineTo(p.px, p.py) : ctx.moveTo(p.px, p.py));
    ctx.closePath();
    const ys = fw1.map(p => p.py);
    const yTop = Math.min(...ys), yBot = Math.max(...ys);
    const fGrad = ctx.createLinearGradient(0, yTop, 0, yBot);
    fGrad.addColorStop(0, '#96b96d');
    fGrad.addColorStop(0.32, '#86a766');
    fGrad.addColorStop(1, '#7c9a63');
    ctx.fillStyle = fGrad;
    ctx.fill();
    ctx.lineWidth = Math.max(2, w * 0.0025);
    ctx.strokeStyle = 'rgba(72, 99, 69, 0.45)';
    ctx.stroke();
    ctx.restore();
    // 3. Restore the untouched original 1st green & bunker pixels cleanly on top.
    ctx.save();
    ctx.beginPath();
    gr1.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(im, 0, 0, w, h);
    ctx.restore();
  }
  illustratedPlateCache.set(im, canvas);
  return canvas;
}

// Coalesce simultaneous draws. Only mounted maps own the decoded images.
// The offline worker still holds the original compressed files for revisits.
function loadImage(path) {
  const prior=imageCache.get(path);
  if(prior)return prior;
  const pending=new Promise((resolve,reject)=>{
    const img=new Image();
    img.decoding='async';
    const finish=ok=>{
      img.onload=img.onerror=null;
      imageCache.delete(path);
      if(ok)resolve(img);else reject(new Error('Map image unavailable'));
    };
    img.onload=()=>finish(true);img.onerror=()=>finish(false);img.src=path;
  });
  imageCache.set(path,pending);
  return pending;
}

function satelliteImage(h, n) {
  if (getSatelliteStatus().fallbackReason === 'network') retryUnavailableGoogle();
  const status = getSatelliteStatus();
  const useGoogle = status.provider === 'google';
  const cacheKey = n + ':' + status.provider;
  if (satelliteCache.has(cacheKey)) return satelliteCache.get(cacheKey);
  // Google returns 512x512 scaleFactor2x Retina tiles, so zoom 18 matches zoom 19 256px
  // sharpness while cutting tile API requests by ~4x (and tighter overscan trims another ~40%).
  const [left,top,right,bottom] = useGoogle ? [-.42,-.12,1.42,1.12] : [-.65,-.18,1.65,1.18];
  const size = useGoogle ? 1800 : 1400;
  const height=Math.ceil(size*(bottom-top)*h.heightM/((right-left)*h.widthM));
  const zoom = useGoogle ? 18 : 19, world=256*2**zoom;
  function pixel(x,y) {
    const s=h.source.top-y*h.heightM,t=(x-.5)*h.widthM+h.source.mid;
    const lat=h.source.lat+(s*h.source.north-t*h.source.east)/111195;
    const lon=h.source.lon+(s*h.source.east+t*h.source.north)/(111195*Math.cos(h.source.lat*Math.PI/180));
    return [(lon+180)/360*world,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*world];
  }
  const corners=[[left,top],[right,top],[left,bottom],[right,bottom]].map(p=>pixel(...p));
  const ox=corners[0][0],oy=corners[0][1];
  const ax=(corners[1][0]-ox)/size, ay=(corners[1][1]-oy)/size, bx=(corners[2][0]-ox)/height, by=(corners[2][1]-oy)/height, det=ax*by-bx*ay;
  const canvas=document.createElement('canvas');canvas.width=size;canvas.height=height;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  const tasks=[];
  const x0=Math.floor(Math.min(...corners.map(p=>p[0]))/256), x1=Math.floor(Math.max(...corners.map(p=>p[0]))/256);
  const y0=Math.floor(Math.min(...corners.map(p=>p[1]))/256), y1=Math.floor(Math.max(...corners.map(p=>p[1]))/256);
  function place(x,y){return [(by*(x-ox)-bx*(y-oy))/det,(-ay*(x-ox)+ax*(y-oy))/det];}
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const corners=[[0,0],[1,0],[1,1],[0,1]].map(([dx,dy])=>place(256*(x+dx),256*(y+dy)));
    if(corners.every(p=>p[0]<0)||corners.every(p=>p[0]>size)||corners.every(p=>p[1]<0)||corners.every(p=>p[1]>height))continue;
    tasks.push({x,y});
  }
  const promise=(async ()=>{
    let cursor=0, googleCount=0, esriCount=0;
    async function tileWorker(){
      while(cursor<tasks.length){
        const {x,y}=tasks[cursor++];
        const tile=await fetchBestSatelliteTile(zoom,x,y);
        if(tile.provider==='google') googleCount++; else esriCount++;
        ctx.setTransform(by/det,-ay/det,-bx/det,ax/det,...place(x*256,y*256));
        if(tile.crop) ctx.drawImage(tile.image,...tile.crop,-0.5,-0.5,257,257);
        else ctx.drawImage(tile.image,-0.5,-0.5,257,257);
        tile.revoke?.();
      }
    }
    await Promise.all(Array.from({length:Math.min(6,tasks.length)},tileWorker));
    const provider = satTileSource(googleCount, esriCount);
    if (useGoogle && provider !== 'google' && satelliteCache.get(cacheKey)===promise) satelliteCache.delete(cacheKey);
    return {image:canvas,bounds:[left,top,right,bottom],provider,credit:SAT_CREDITS[provider]};
  })();
  // A stitched satellite canvas can be many megapixels. The live view
  // holds its own reference, so discard older cache entries without blanking it.
  satelliteCache.set(cacheKey,promise);
  while(satelliteCache.size>2)satelliteCache.delete(satelliteCache.keys().next().value);
  promise.catch(()=>{if(satelliteCache.get(cacheKey)===promise)satelliteCache.delete(cacheKey)});
  return promise;
}

function flatImage(ctx,source,bounds,proj) {
  const [x0,y0,x1,y1]=bounds,p=proj.xy({x:x0,y:y0}),r=proj.xy({x:x1,y:y0}),b=proj.xy({x:x0,y:y1});
  ctx.save();ctx.transform((r.x-p.x)/source.width,(r.y-p.y)/source.width,(b.x-p.x)/source.height,(b.y-p.y)/source.height,p.x,p.y);ctx.drawImage(source,0,0);ctx.restore();
}

function terrainImage(ctx,source,bounds,proj,w,h) {
  const [x0,y0,x1,y1]=bounds;const columns=28,rows=32;
  for(let row=0;row<rows;row++) for(let col=0;col<columns;col++) {
    const x=x0+(x1-x0)*col/columns,y=y0+(y1-y0)*row/rows;
    const p=proj.xy({x,y}),rx=proj.xy({x:x+(x1-x0)/columns,y}),dy=proj.xy({x,y:y+(y1-y0)/rows});
    if(p.x<-120||p.y<-100||p.x>w+120||p.y>h+100)continue;
    ctx.save();ctx.transform(rx.x-p.x,rx.y-p.y,dy.x-p.x,dy.y-p.y,p.x,p.y);
    ctx.drawImage(source,col*source.width/columns,row*source.height/rows,source.width/columns,source.height/rows,0,0,1.022,1.022);ctx.restore();
  }
}

function drawTerrainTrees(ctx,h,proj,w,height) {
  const list=h.trees.map(t=>({t,base:proj.xy(t)})).filter(({base})=>base.x>-42&&base.x<w+45&&base.y>-45&&base.y<height+55).sort((a,b)=>a.base.y-b.base.y);
  for(const {t,base} of list){
    const top=proj.xy(t,t.h*.72),r=clamp(t.r*proj.xScale,2.1,35),cx=top.x,cy=top.y;
    ctx.fillStyle='rgba(31,56,42,.27)';ctx.beginPath();ctx.ellipse(base.x+r*.5,base.y+r*.23,r*1.2,r*.54,-.22,0,TAU);ctx.fill();
    ctx.strokeStyle='#594e36';ctx.lineWidth=Math.max(1,r*.16);ctx.beginPath();ctx.moveTo(base.x,base.y);ctx.lineTo(cx,cy);ctx.stroke();
    const g=ctx.createRadialGradient(cx-r*.34,cy-r*.45,.1,cx,cy,r*1.25);
    g.addColorStop(0,t.c?'#71916b':'#839754');g.addColorStop(.47,t.c?'#4c7459':'#637c47');g.addColorStop(1,'#355440');
    const crownHeight=t.habit==='upright'?Math.max(r,Math.abs(base.y-proj.xy(t,t.h).y)*.36):r*.89;
    ctx.fillStyle=g;ctx.beginPath();for(let i=0;i<=16;i++){const theta=i/16*TAU,z=1+.085*Math.sin(i*3.8+t.x*149);const x=cx+Math.cos(theta)*r*z,y=cy+Math.sin(theta)*crownHeight*z;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fill();
  }
}

// Holes with no ready-made picture are drawn from their surveyed outlines.
function drawOutlines(ctx,h,proj,w,height,recap){
  const hasRadial = typeof ctx.createRadialGradient === 'function';
  const hasLinear = typeof ctx.createLinearGradient === 'function';
  // Warm sunlit Roscommon parkland surround matching Holes 1, 2 & 9 illustrated plates.
  ctx.save();
  ctx.fillStyle = typeof ctx.createPattern === 'function' ? parklandPattern(ctx) : '#476148';
  ctx.fillRect(0, 0, w, height);
  if (hasRadial) {
    const sunWash = ctx.createRadialGradient(w * 0.46, height * 0.36, 12, w * 0.5, height * 0.5, Math.max(w, height) * 0.78);
    sunWash.addColorStop(0, 'rgba(128, 158, 102, 0.14)');
    sunWash.addColorStop(0.65, 'rgba(71, 97, 72, 0)');
    sunWash.addColorStop(1, 'rgba(26, 44, 30, 0.22)');
    ctx.fillStyle = sunWash;
    ctx.fillRect(0, 0, w, height);
  }
  ctx.restore();

  const traceRing = ring => {
    ctx.beginPath();
    ring.forEach(([x,y],i)=>{const p=proj.xy({x,y});if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});
    ctx.closePath();
  };
  const traceLine = pts => {
    ctx.beginPath();
    pts.forEach(([x,y],i)=>{const p=proj.xy({x,y});if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});
  };
  const drawStripes = (ring, bandM, colour, angle = -0.32) => {
    const pts = ring.map(([x,y]) => proj.xy({x,y}));
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    const step = Math.max(5, bandM * proj.xScale);
    if (!Number.isFinite(step) || right - left < 4 || bottom - top < 4) return;
    ctx.save();
    traceRing(ring);
    ctx.clip();
    const cx = (left + right) / 2, cy = (top + bottom) / 2;
    const span = Math.hypot(right - left, bottom - top) + step * 2;
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = colour;
    for (let x = -span; x < span; x += step * 2) ctx.fillRect(x, -span, step, span * 2);
    ctx.restore();
  };

  // Mapped course landmarks (e.g. Hole 3 machinery compound, Hole 12 Golf Links Road & crossing).
  const lm = landmarkCache.get(h.number);
  if (lm) {
    if (lm.road?.points?.length >= 2) {
      const rw = Math.max(4, lm.road.widthM * proj.xScale);
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      traceLine(lm.road.points);
      ctx.strokeStyle = '#a4a696'; ctx.lineWidth = rw + 2; ctx.stroke();
      traceLine(lm.road.points);
      ctx.strokeStyle = '#5e6562'; ctx.lineWidth = rw; ctx.stroke();
      ctx.restore();
    }
    if (lm.yard?.length >= 3) {
      traceRing(lm.yard);
      ctx.fillStyle = '#8b8679'; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(54, 62, 52, 0.72)'; ctx.stroke();
    }
    for (const b of lm.buildings || []) {
      if (b.ring?.length < 3) continue;
      traceRing(b.ring);
      ctx.fillStyle = b.colour; ctx.fill();
      ctx.lineWidth = 1.0; ctx.strokeStyle = 'rgba(32, 42, 34, 0.78)'; ctx.stroke();
    }
    for (const path of lm.paths || []) {
      if (path.length < 3) continue;
      traceRing(path);
      ctx.fillStyle = '#979282'; ctx.fill();
      ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(66, 72, 60, 0.55)'; ctx.stroke();
    }
    if (lm.boundary?.length >= 2) {
      ctx.save();
      traceLine(lm.boundary);
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(244, 214, 134, 0.82)'; ctx.stroke();
      ctx.restore();
    }
  }

  for (const ring of h.rings?.gorse || []) {
    if (!ring || ring.length < 3) continue;
    traceRing(ring);
    ctx.fillStyle = '#66753f'; ctx.fill();
    ctx.lineWidth = 1.0; ctx.strokeStyle = 'rgba(64, 78, 42, 0.65)'; ctx.stroke();
  }
  for (const ring of h.rings?.fairway || []) {
    if (!ring || ring.length < 3) continue;
    // Soft semi-rough halo blending fairway gently into parkland rough.
    traceRing(ring);
    ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(116, 148, 90, 0.28)'; ctx.stroke();
    let fStyle = '#89ac64';
    if (hasLinear) {
      const pts = ring.map(([x,y]) => proj.xy({x,y}));
      const ys = pts.map(p => p.y), top = Math.min(...ys), bottom = Math.max(...ys);
      const fGrad = ctx.createLinearGradient(0, top, 0, Math.max(top + 4, bottom));
      fGrad.addColorStop(0, '#96b96c');
      fGrad.addColorStop(0.55, '#89ac64');
      fGrad.addColorStop(1, '#7ea05d');
      fStyle = fGrad;
    }
    traceRing(ring);
    ctx.fillStyle = fStyle; ctx.fill();
    drawStripes(ring, 8.2, 'rgba(226, 240, 184, 0.14)', -0.22);
    traceRing(ring);
    ctx.lineWidth = 1.0; ctx.strokeStyle = 'rgba(60, 88, 56, 0.42)'; ctx.stroke();
  }
  for (const ring of h.rings?.water || []) {
    if (!ring || ring.length < 3) continue;
    let wStyle = '#44829a';
    if (hasLinear) {
      const pts = ring.map(([x,y]) => proj.xy({x,y}));
      const ys = pts.map(p => p.y), top = Math.min(...ys), bottom = Math.max(...ys);
      const grad = ctx.createLinearGradient(0, top, 0, Math.max(top + 4, bottom));
      grad.addColorStop(0, '#366f86'); grad.addColorStop(0.6, '#44829a'); grad.addColorStop(1, '#5594aa');
      wStyle = grad;
    }
    traceRing(ring);
    ctx.fillStyle = wStyle; ctx.fill();
    drawStripes(ring, 3.6, 'rgba(205,235,238,.10)', 0.04);
    traceRing(ring);
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(92, 114, 80, 0.78)'; ctx.stroke();
  }
  if (lm?.crossing?.length >= 3) {
    traceRing(lm.crossing);
    ctx.fillStyle = '#5c605a'; ctx.fill();
    ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(224, 224, 210, 0.65)'; ctx.stroke();
  }
  if (lm?.retainingBank?.length >= 2) {
    ctx.save();
    traceLine(lm.retainingBank);
    ctx.lineWidth = 2.0; ctx.strokeStyle = '#7e7869'; ctx.stroke();
    ctx.restore();
  }
  for (const ring of h.rings?.sand || []) {
    if (!ring || ring.length < 3) continue;
    traceRing(ring);
    ctx.fillStyle = '#ede0b5'; ctx.fill();
    ctx.save();
    traceRing(ring); ctx.clip();
    ctx.translate(1.5, 1.7);
    traceRing(ring);
    ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(118, 94, 58, 0.28)'; ctx.stroke();
    ctx.restore();
    traceRing(ring);
    ctx.lineWidth = 1.0; ctx.strokeStyle = 'rgba(78, 98, 68, 0.60)'; ctx.stroke();
  }
  for (const ring of h.rings?.tee || []) {
    if (!ring || ring.length < 3) continue;
    traceRing(ring);
    ctx.fillStyle = '#a4c777'; ctx.fill();
    ctx.lineWidth = 1.0; ctx.strokeStyle = 'rgba(58, 88, 54, 0.55)'; ctx.stroke();
  }
  for (const ring of h.rings?.green || []) {
    if (!ring || ring.length < 3) continue;
    traceRing(ring);
    ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(138, 174, 96, 0.36)'; ctx.stroke();
    traceRing(ring);
    ctx.fillStyle = '#b4d482'; ctx.fill();
    drawStripes(ring, 4.0, 'rgba(238, 248, 204, 0.18)', -0.38);
    traceRing(ring);
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(70, 108, 64, 0.58)'; ctx.stroke();
  }

  const trees = h.trees || [];
  // Pass 1: soft directional sun-cast canopy shadows.
  for (const t of trees) {
    const p = proj.xy(t);
    if (p.x < -36 || p.y < -36 || p.x > w + 36 || p.y > height + 36) continue;
    const rx = clamp((t.radiusRight || t.r || 3) * proj.xScale, recap ? 1.4 : 2.2, 28);
    const ry = clamp((t.radiusAlong || t.r || 3) * proj.xScale, recap ? 1.4 : 2.2, 28);
    const sx = p.x + Math.max(1.5, rx * 0.28), sy = p.y + Math.max(1.5, ry * 0.26);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx * 1.12, ry * 1.10, 0, 0, TAU);
    ctx.fillStyle = 'rgba(18, 34, 22, 0.30)';
    ctx.fill();
    ctx.restore();
  }
  // Pass 2: layered painterly warm-olive tree canopies matching Holes 1, 2 & 9 art plates.
  const baseTones = ['#36533a', '#405f42', '#4a6b48'];
  const litTones = ['#587852', '#64855b', '#6e8f63'];
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i], p = proj.xy(t);
    if (p.x < -36 || p.y < -36 || p.x > w + 36 || p.y > height + 36) continue;
    const rx = clamp((t.radiusRight || t.r || 3) * proj.xScale, recap ? 1.4 : 2.2, 28);
    const ry = clamp((t.radiusAlong || t.r || 3) * proj.xScale, recap ? 1.4 : 2.2, 28);
    const tone = (i + Math.round((t.h || 8))) % 3;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, ry, 0, 0, TAU);
    ctx.fillStyle = baseTones[tone];
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = 'rgba(26, 46, 30, 0.56)';
    ctx.stroke();
    if (rx >= 3 && ry >= 3) {
      ctx.beginPath();
      ctx.ellipse(p.x - rx * 0.22, p.y - ry * 0.20, rx * 0.62, ry * 0.58, -0.35, 0, TAU);
      ctx.fillStyle = litTones[tone];
      ctx.fill();
    }
    ctx.restore();
  }
}

// Release 1 "Glance": the Plan in daylight, a page from a yardage book. Flat colours from the --m-* tokens (copied
// into map-palette.js), an ink edge on the green, clear sand and water, trees as quiet shapes. No gradients, no
// shadows and no texture: in sunlight they only lower the contrast of what the golfer is looking for.
// All 18 holes are drawn this way, from the same surveyed outlines the dark plan used.
function drawDayPlan(ctx,h,proj,w,height,recap){
  const c=PAL.base;
  ctx.save();
  ctx.fillStyle=c.rough;ctx.fillRect(0,0,w,height);
  ctx.lineJoin='round';
  const ringPath=ring=>{
    ctx.beginPath();
    ring.forEach(([x,y],i)=>{const p=proj.xy({x,y});if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});
    ctx.closePath();
  };
  const linePath=pts=>{
    ctx.beginPath();
    pts.forEach(([x,y],i)=>{const p=proj.xy({x,y});if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});
  };
  // Sun draws the same outlines heavier (lineScale); Daylight and Dusk at their own widths.
  const scale=c.lineScale||1;
  const fillRings=(rings,fill,edge,width=1)=>{
    for(const ring of rings||[]){
      if(!ring||ring.length<3)continue;
      ringPath(ring);ctx.fillStyle=fill;ctx.fill();
      if(edge){ctx.lineWidth=width*scale;ctx.strokeStyle=edge;ctx.stroke();}
    }
  };
  // Mapped landmarks: the machinery yard on the 3rd, Golf Links Road and the crossing on the 12th.
  const lm=landmarkCache.get(h.number);
  if(lm){
    if(lm.road?.points?.length>=2){
      const rw=Math.max(4,lm.road.widthM*proj.xScale);
      ctx.save();ctx.lineCap='round';
      linePath(lm.road.points);ctx.strokeStyle=c.roadEdge;ctx.lineWidth=rw+2;ctx.stroke();
      linePath(lm.road.points);ctx.strokeStyle=c.road;ctx.lineWidth=rw;ctx.stroke();
      ctx.restore();
    }
    if(lm.yard?.length>=3)fillRings([lm.yard],c.yard,c.builtEdge,1);
    fillRings((lm.buildings||[]).map(b=>b.ring),c.building,c.builtEdge,1);
    fillRings(lm.paths,c.path,c.pathEdge,.8);
    if(lm.boundary?.length>=2){
      ctx.save();linePath(lm.boundary);ctx.setLineDash([5,4]);ctx.lineWidth=1.5;ctx.strokeStyle=c.boundary;ctx.stroke();ctx.restore();
    }
  }
  fillRings(h.rings?.gorse,c.gorse,c.gorseEdge,1);
  // Trees sit under the playing surfaces, so a canopy never hides the edge of a fairway, a bunker or the green.
  const trees=h.trees||[];
  ctx.fillStyle=c.trees;ctx.strokeStyle=c.treeEdge;ctx.lineWidth=1;
  for(const t of trees){
    const p=proj.xy(t);
    if(p.x<-36||p.y<-36||p.x>w+36||p.y>height+36)continue;
    const rx=clamp((t.radiusRight||t.r||3)*proj.xScale,recap?1.4:3,28);
    const ry=clamp((t.radiusAlong||t.r||3)*proj.xScale,recap?1.4:3,28);
    ctx.beginPath();ctx.ellipse(p.x,p.y,rx,ry,0,0,TAU);ctx.fill();
    if(rx>=3&&ry>=3)ctx.stroke();
  }
  fillRings(h.rings?.fairway,c.fairway,c.stroke,1);
  fillRings(h.rings?.water,c.water,c.waterEdge,1.2);
  // The channel in front of the 2nd tee and its two crossings were part of that hole's painted plate.
  fillRings(h.channelBanks,c.water,c.waterEdge,1);
  for(const x of h.crossings||[]){
    const p=proj.xy(x),r=Math.max(3,3.2*proj.xScale);
    ctx.beginPath();ctx.roundRect(p.x-r,p.y-r*.7,r*2,r*1.4,2);ctx.fillStyle=c.crossing;ctx.fill();ctx.lineWidth=1;ctx.strokeStyle=c.builtEdge;ctx.stroke();
  }
  if(lm?.crossing?.length>=3)fillRings([lm.crossing],c.crossing,c.builtEdge,1);
  if(lm?.retainingBank?.length>=2){linePath(lm.retainingBank);ctx.lineWidth=2;ctx.strokeStyle=c.bank;ctx.stroke();}
  // Bunkers on the next hole are still sand to a ball that finds them (lieAt), so they are drawn as sand.
  fillRings(h.neighbouringSand,c.sand,c.sandEdge,1);
  fillRings(h.rings?.sand,c.sand,c.sandEdge,1);
  fillRings(h.rings?.tee,c.tee,c.stroke,1);
  fillRings(h.rings?.green,c.green,c.greenEdge,1.5);
  ctx.restore();
}

function circle(ctx,p,r,fill,stroke,width=1.5){
  ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}

// Label plates: the styles (white, gold, tee, reach, water, carry, wetTarget, sand) are in map-palette.js, one set per surface.

// The mark's callouts: the number, plays-like and the club in small dark pills, what it is underneath, and on the first one an × to clear it.
function placeBox(layout,anchor,w,h,side,gap,offsets=[0,-26,26,-52,52,-80,80,-110,110]){
  const {width,height,occupied}=layout;
  let best=null,bestCost=Infinity;
  for(const offset of offsets){
    for(const direction of [side,-side]){
      const x=clamp(direction>0?anchor.x+gap:anchor.x-gap-w,5,width-w-5), y=clamp(anchor.y+offset-h/2,5,height-h-5);
      if(anchor.x>x&&anchor.x<x+w&&anchor.y>y&&anchor.y<y+h)continue;
      // The overlap with what is already drawn, plus a little for distance from the point it names.
      const cost=occupied.reduce((t,r)=>t+Math.max(0,Math.min(x+w,r.right+3)-Math.max(x,r.left-3))*Math.max(0,Math.min(y+h,r.bottom+3)-Math.max(y,r.top-3)),0);
      if(!cost)return {left:x,top:y,right:x+w,bottom:y+h};
      const total=cost+Math.abs(offset)*4;
      if(total<bestCost){bestCost=total;best={left:x,top:y,right:x+w,bottom:y+h};}
    }
  }
  // Crowded near the green: the callout still shows, in the least crowded place.
  return best;
}
function drawCallout(ctx,layout,anchor,info,side=1,gap=14,withClose=false){
  if(!valid(anchor)||anchor.x<0||anchor.y<0||anchor.x>layout.width||anchor.y>layout.height)return null;
  ctx.save();
  const big='700 19px '+MAP_FONT, pillFont='700 14px '+MAP_FONT, subFont='500 14px '+MAP_FONT, skin=PAL.callout;
  ctx.font=big;const nw=ctx.measureText(info.num).width;
  ctx.font=pillFont;const pw=info.plays?ctx.measureText(info.plays).width+12:0, cw=info.club?ctx.measureText(info.club).width+12:0;
  const sub=info.sub+(info.note?' · '+info.note:'');ctx.font=subFont;const sw=ctx.measureText(sub).width;
  const arrowW=Number.isFinite(anchor.arrow)?30:0;
  const pad=9, closeW=withClose?40:0, line1=nw+(pw?pw+5:0)+(cw?cw+5:0), w=Math.ceil(Math.max(line1,sw))+pad*2+closeW+arrowW, h=48;
  const box=placeBox(layout,anchor,w,h,side,gap);
  if(!box){ctx.restore();return null;}
  layout.occupied.push(box);if(layout.max)layout.shown++;
  const {left:bx,top:y,right}=box, end={x:clamp(anchor.x,bx,right),y:clamp(anchor.y,y+4,y+h-4)};
  if(!arrowW){ctx.beginPath();ctx.moveTo(anchor.x,anchor.y);ctx.lineTo(end.x,end.y);ctx.strokeStyle=PAL.leaderUnder;ctx.lineWidth=PAL.leaderUnderW;ctx.stroke();ctx.strokeStyle=skin.lead;ctx.lineWidth=PAL.leaderW;ctx.stroke();}
  ctx.beginPath();ctx.roundRect(bx,y,w,h,9);ctx.fillStyle=skin.fill;ctx.fill();ctx.lineWidth=PAL.plate.lw;ctx.strokeStyle=skin.edge;ctx.stroke();
  // Its line runs off the map: a small dark square with an arrow to where it went.
  if(arrowW){const ax=bx+8+10,ay=y+h/2;ctx.beginPath();ctx.roundRect(bx+8,ay-10,20,20,5);ctx.fillStyle=skin.pill;ctx.fill();
    ctx.save();ctx.translate(ax,ay);ctx.rotate(anchor.arrow);ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(5,0);ctx.moveTo(1,-4);ctx.lineTo(5,0);ctx.lineTo(1,4);ctx.strokeStyle=skin.arrow;ctx.lineWidth=2;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.restore();}
  const x=bx+arrowW;
  ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle=skin.num;ctx.font=big;ctx.fillText(info.num,x+pad,y+22);
  let px=x+pad+nw+5;
  for(const [text,ink,pwid] of [[info.plays,skin.playsInk,pw],[info.club,skin.clubInk,cw]]){
    if(!text)continue;
    ctx.beginPath();ctx.roundRect(px,y+6,pwid,20,10);ctx.fillStyle=skin.pill;ctx.fill();
    ctx.font=pillFont;ctx.fillStyle=ink;ctx.textBaseline='middle';ctx.fillText(text,px+6,y+16.5);ctx.textBaseline='alphabetic';px+=pwid+5;
  }
  ctx.font=subFont;ctx.fillStyle=skin.sub;ctx.fillText(sub,x+pad,y+41);
  let close=null;
  if(withClose){
    const cx=right-closeW/2, cy=y+h/2;
    ctx.beginPath();ctx.moveTo(right-closeW,y+8);ctx.lineTo(right-closeW,y+h-8);ctx.strokeStyle=skin.rule;ctx.lineWidth=1;ctx.stroke();
    ctx.beginPath();for(const [a,b] of [[-1,-1],[1,-1]]){ctx.moveTo(cx+a*6,cy+b*6);ctx.lineTo(cx-a*6,cy-b*6);}ctx.strokeStyle=skin.close;ctx.lineWidth=2.2;ctx.lineCap='round';ctx.stroke();
    close={left:right-closeW,top:y,right,bottom:y+h};
  }
  ctx.restore();
  return {box,close};
}
// A target distance stays beside its own line, including while the crosshair moves.
function drawTargetDistance(ctx,layout,start,end,frame,leg,unit,side){
  if(!valid(start) || !valid(end) || !leg)return;
  const anchor=inView(ctx,start,end,frame);
  const text=leg.num+' '+unit;
  ctx.save();
  ctx.font=PAL.plate.font;
  const textWidth=Math.ceil(ctx.measureText(text).width);
  const pillFont='700 14px '+MAP_FONT;
  ctx.font=pillFont;
  // Custom club names can span 40 characters. The card keeps the full name.
  let clubLabel=leg.club || '';
  if(ctx.measureText(clubLabel).width>86){
    let end=clubLabel.length;
    while(end && ctx.measureText(clubLabel.slice(0,end)+'…').width>86)end--;
    clubLabel=clubLabel.slice(0,end)+'…';
  }
  const pillWidth=clubLabel ? Math.ceil(ctx.measureText(clubLabel).width)+12 : 0;
  ctx.restore();
  const plateH=PAL.plate.h;
  const width=textWidth+PAL.plate.pad+(pillWidth ? pillWidth+3 : 0);
  const box=placeBox(layout,anchor,width,plateH,side,12);
  if(!box)return;
  layout.occupied.push(box);
  paintLabel(ctx,layout,anchor,text,'white',box);
  if(pillWidth){
    const left=box.right-pillWidth-4, top=box.top+(plateH-20)/2;
    ctx.save();
    ctx.fillStyle=PAL.clubPill;ctx.beginPath();ctx.roundRect(left,top,pillWidth,20,10);ctx.fill();
    ctx.font=pillFont;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=PAL.clubPillInk;
    ctx.fillText(clubLabel,left+pillWidth/2,top+10.5);ctx.restore();
  }
  layout.drawn.push([text,leg.club].filter(Boolean).join(' · '));
  layout.shown++;
  // Keep the existing landmark allowance. These two readouts take only the space they occupy.
  layout.max++;
}
// Where the club stops short of the mark: its name and distance in the dashed "estimated" skin. Always shown.
function drawReachTag(ctx,layout,anchor,text){
  if(!valid(anchor) || !text)return;
  ctx.save();ctx.font=PAL.plate.font;
  const width=Math.ceil(ctx.measureText(text).width)+PAL.plate.pad;
  ctx.restore();
  const box=placeBox(layout,anchor,width,PAL.plate.h,1,14);
  if(!box)return;
  layout.occupied.push(box);
  paintLabel(ctx,layout,anchor,text,'reach',box);
  layout.drawn.push(text);layout.shown++;layout.max++;
}
// The band the map creeps from: a dashed line 32 px in from the edge, with chevrons pointing out.
function edgeBand(ctx,{dx,dy},f){
  ctx.save();ctx.setLineDash([5,5]);ctx.lineWidth=1.4;ctx.strokeStyle=PAL.edge;ctx.beginPath();
  const L=f.left-8,R=f.right+8,T=f.top-8,B=f.bottom+8,pts=[];
  if(dy<0){ctx.moveTo(L,B-32);ctx.lineTo(R,B-32);pts.push([L+44,B-16,Math.PI/2],[L+64,B-16,Math.PI/2]);}
  if(dy>0){ctx.moveTo(L,T+32);ctx.lineTo(R,T+32);pts.push([L+44,T+16,-Math.PI/2],[L+64,T+16,-Math.PI/2]);}
  if(dx>0){ctx.moveTo(L+32,T);ctx.lineTo(L+32,B);pts.push([L+16,T+60,Math.PI],[L+16,T+80,Math.PI]);}
  if(dx<0){ctx.moveTo(R-32,T);ctx.lineTo(R-32,B);pts.push([R-16,T+60,0],[R-16,T+80,0]);}
  ctx.stroke();ctx.setLineDash([]);ctx.lineWidth=2.4;ctx.lineCap='round';ctx.lineJoin='round';
  for(const [x,y,a] of pts){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(-3,-6);ctx.lineTo(3,0);ctx.lineTo(-3,6);ctx.strokeStyle=PAL.edgeChevron;ctx.stroke();ctx.restore();}
  ctx.restore();
}
// Where a line's callout hangs: the middle of the part on screen. With none on screen, the edge it left, with an arrow.
function inView(ctx,a,b,f){
  let t0=0,t1=1;const dx=b.x-a.x,dy=b.y-a.y;
  for(const [p,q] of [[-dx,a.x-f.left],[dx,f.right-a.x],[-dy,a.y-f.top],[dy,f.bottom-a.y]]){
    if(p===0){if(q<0){t0=2;break;}continue;}
    const r=q/p;if(p<0){if(r>t1){t0=2;break;}if(r>t0)t0=r;}else{if(r<t0){t0=2;break;}if(r<t1)t1=r;}
  }
  const m=(t0+t1)/2;
  if(t0<=t1)return {x:a.x+dx*m,y:a.y+dy*m};
  const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},e={x:clamp(mid.x,f.left+6,f.right-6),y:clamp(mid.y,f.top+6,f.bottom-6)};
  return {...e,arrow:Math.atan2(mid.y-e.y,mid.x-e.x)};
}
// O17: at most four labels on the playing map. Each asks with a priority; the most useful win, the rest hide.
// Order: the ball, his two numbers, Aim, the hazard nearest the line, rings, arcs, the tee label. A line that belongs to a label shows only with it.
function drawLabel(ctx,layout,anchor,text,style,side=1,gap=9,dy=0,art=null){
  if(layout.queue){layout.queue.push({anchor,text,style,side,gap,dy,art,prio:layout.prio??5,seq:layout.queue.length});return true;}
  const box=fitLabel(ctx,layout,anchor,text,style,side,gap,dy);
  if(!box)return false;
  art?.(box);paintLabel(ctx,layout,anchor,text,style,box);return true;
}
function flushLabels(ctx,layout){
  const q=layout.queue;layout.queue=null;if(!q)return;
  q.sort((a,b)=>a.prio-b.prio||a.seq-b.seq);
  const previous=layout.drawn.length;
  let hazardsShown = 0;
  for(const l of q){
    // A task places its own words (the caddie's plan) at its turn, and does not count against the label limit.
    if(l.task){l.task();continue;}
    if(layout.shown>=layout.max)continue;
    const hazard = layout.focusPlan && ['sand','water','carry'].includes(l.style);
    if (hazard && hazardsShown >= 2) continue;
    const box=l.box||fitLabel(ctx,layout,l.anchor,l.text,l.style,l.side,l.gap,l.dy);
    if(!box)continue;
    if (hazard) hazardsShown++;
    l.art?.(box);paintLabel(ctx,layout,l.anchor,l.text,l.style,box);layout.shown++;layout.drawn.push(l.text);
  }
  layout.hidden=q.filter(l=>!l.task).length-(layout.drawn.length-previous);
}
// Try either side of the marker and the free edges around controls and labels.
function focusLabelBox(layout, anchor, w, h, side, gap, dy = 0, leader = false) {
  const xStart = side > 0 ? anchor.x + gap : anchor.x - gap - w;
  const yStart = anchor.y + dy - h / 2;
  const xs = new Set(), ys = new Set();
  const addX = x => xs.add(clamp(x, 8, layout.width - w - 8));
  const addY = y => ys.add(clamp(y, 5, layout.height - h - 5));
  addX(xStart);
  addX(side > 0 ? anchor.x - gap - w : anchor.x + gap);
  addX(anchor.x - w / 2);
  addY(yStart);
  addY(anchor.y - gap - h);
  addY(anchor.y + gap);
  for (const r of layout.occupied) {
    addX(r.right + 4); addX(r.left - w - 4);
    addY(r.bottom + 4); addY(r.top - h - 4);
  }
  let best = null, bestScore = Infinity;
  for (const x of xs) for (const y of ys) {
    if (anchor.x > x && anchor.x < x + w && anchor.y > y && anchor.y < y + h) continue;
    const dx = anchor.x - clamp(anchor.x, x, x + w);
    const dy = anchor.y - clamp(anchor.y, y, y + h);
    const score = dx * dx + dy * dy + 0.1 * ((x - xStart) ** 2 + (y - yStart) ** 2);
    if (score >= bestScore || layout.occupied.some(r => x < r.right + 3 && x + w > r.left - 3 &&
      y < r.bottom + 3 && y + h > r.top - 3)) continue;
    if (leader && layout.occupied.some(r => {
      // The marker or its anchor can legitimately sit inside its own reserved area.
      if (anchor.x >= r.left && anchor.x <= r.right && anchor.y >= r.top && anchor.y <= r.bottom) return false;
      const end = {x:clamp(anchor.x,x,x+w), y:clamp(anchor.y,y+3,y+h-3)};
      return segmentCrossesCrop({x:anchor.x-r.left,y:anchor.y-r.top}, {x:end.x-r.left,y:end.y-r.top},
        r.right-r.left,r.bottom-r.top);
    })) continue;
    bestScore = score;
    best = {left:x, top:y, right:x + w, bottom:y + h};
  }
  return best;
}
function fitLabel(ctx,layout,anchor,text,style,side=1,gap=9,dy=0){
  const {width,height,occupied}=layout;
  if(!valid(anchor)||anchor.x<0||anchor.y<0||anchor.x>width||anchor.y>height)return null;
  const palette=PAL.labels[style], plate=PAL.plate;
  ctx.save();
  ctx.font=plate.font;
  const w=Math.ceil(ctx.measureText(text).width)+(palette.dot?plate.dotPad:plate.pad),h=plate.h;
  ctx.restore();
  let box=null;
  if (layout.focusPlan && ['sand','water','carry'].includes(style)) {
    box = focusLabelBox(layout, anchor, w, h, side, gap, dy, true);
    if (box) occupied.push(box);
    return box;
  }
  for(const offset of [0, -18, 18, -35, 35]){
    for(const direction of [side,-side]){
      const x=clamp(direction>0?anchor.x+gap:anchor.x-gap-w,5,width-w-5);
      const y=clamp(anchor.y+dy+offset-h/2,5,height-h-5);
      if(occupied.some(r=>x<r.right+3 && x+w>r.left-3 && y<r.bottom+3 && y+h>r.top-3))continue;
      if(anchor.x>x && anchor.x<x+w && anchor.y>y && anchor.y<y+h)continue;
      box={left:x,top:y,right:x+w,bottom:y+h};
      break;
    }
    if(box)break;
  }
  if(box)occupied.push(box);
  return box;
}
function paintLabel(ctx,layout,anchor,text,style,box){
  const palette=PAL.labels[style], plate=PAL.plate;
  ctx.save();
  ctx.font=plate.font;
  const h=box.bottom-box.top,w=box.right-box.left;
  {
    const {left:x,top:y,right,bottom}=box;
    const end={x:clamp(anchor.x,x,right),y:clamp(anchor.y,y+3,bottom-3)};
    ctx.save();
    if (layout.focusPlan && layout.paintedBoxes?.length) {
      ctx.beginPath();
      ctx.rect(0,0,layout.width,layout.height);
      for (const prior of layout.paintedBoxes) ctx.rect(prior.left,prior.top,prior.right-prior.left,prior.bottom-prior.top);
      ctx.clip('evenodd');
    }
    ctx.beginPath();ctx.moveTo(anchor.x,anchor.y);ctx.lineTo(end.x,end.y);
    ctx.strokeStyle=PAL.leaderUnder;ctx.lineWidth=PAL.leaderUnderW;ctx.stroke();
    ctx.strokeStyle=palette.lead;ctx.lineWidth=PAL.leaderW;ctx.stroke();ctx.restore();
    if (layout.focusPlan) (layout.paintedBoxes ||= []).push(box);
    ctx.beginPath();ctx.roundRect(x,y,w,h,plate.r);
    ctx.fillStyle=palette.fill;ctx.fill();ctx.lineWidth=palette.dash?plate.dashLw:plate.lw;ctx.strokeStyle=palette.edge;
    if(palette.dash)ctx.setLineDash(palette.dash);ctx.stroke();ctx.setLineDash([]);
    if(palette.dot)circle(ctx,{x:x+10,y:y+h/2},3,palette.dot);
    ctx.fillStyle=palette.ink;ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.fillText(text,x+(palette.dot?plate.dotTextX:plate.textX),y+h/2+.5);
  }
  ctx.restore();
}

function trackLine(ctx,a,b,done=false,selected=false){
  if(!valid(a)||!valid(b))return;
  ctx.save();ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=selected?PAL.track.selUnder:PAL.track.under;ctx.lineWidth=done?4.4:3.3;ctx.stroke();
  ctx.strokeStyle=selected?PAL.track.selOver:PAL.track.over;ctx.lineWidth=selected?3:done?2.6:1.9;if(!done)ctx.setLineDash([7,5]);ctx.stroke();ctx.restore();
}

// The recap resolves older records using the conventions in force when they were saved.
function mappedFinish(shot, implied=null) {
  const end=Object.hasOwn(shot,'end') ? shot.end : Object.hasOwn(shot,'finish') ? shot.finish : implied;
  return valid(end) ? end : null;
}

// A pending shot previews the live ball until its finish is saved.
export function shotLandingPoints(records,liveShotPosition,puttStart,holeNumber=1) {
  const firstPutt = recordedPuttStart(holeNumber, puttStart);
  return records.map((shot,i)=>{
    const next=records[i+1], start=shot.pos||shot.point||shot;
    const end=mappedFinish(shot,next ? (next.drop ? null : next.pos) : firstPutt);
    if(valid(end))return end;
    if(!next && valid(liveShotPosition) && distanceYards(holeNumber,start,liveShotPosition)>3)return liveShotPosition;
    return start;
  });
}

export function suppressLandingClick(state,e) {
  const tap=state.landingClick;
  if(!tap || e.detail===0 || performance.now()>tap.until)return false;
  if(e.pointerId!==tap.pointerId && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>16)return false;
  state.landingClick=null;
  return true;
}

export function canDragLanding(options,shotId,draggableLanding) {
  return !!shotId && typeof options.onShotLanding==='function' &&
    (options.landingDraftId ? options.landingDraftId===shotId : draggableLanding!==false);
}

// A fresh swing can share a screen position with the previous landing until the golfer moves it.
export function openLandingId(hole,shots) {
  const shot=shots?.at(-1);
  return HOLES[hole] && shot?.draggableLanding===true && !mappedFinish(shot) && !shot.landingLabel ? shot.id : null;
}

export function openLandingAt(state,x,y,radius=22) {
  const open=state.markers.at(-1);
  if(!open?.openLanding || !canDragLanding(state.options,open.shotId,open.draggableLanding))return null;
  const distance=Math.hypot(open.x-x,open.y-y);
  if(distance>radius)return null;
  // The current number paints on top. Outside its disc, respect a neighbouring number nearer the finger.
  if(distance>(state.markerR||9.5)+.5 && state.markers.some(m=>m && m!==open && Math.hypot(m.x-x,m.y-y)<distance))return null;
  return open;
}

// A painted number beats overlapping touch padding. For coincident discs, the last stroke is on top.
export function paintedLandingsAt(state,x,y) {
  if(!state.options.onShotLanding)return [];
  const distance=m=>Math.hypot(m.x-x,m.y-y);
  const hits=state.markers.filter(m=>m && !m.numberHidden && canDragLanding(state.options,m.shotId,m.draggableLanding) && distance(m)<=(state.markerR||9.5)+1)
    .reverse().sort((a,b)=>distance(a)-distance(b));
  return hits.filter(m=>distance(m)-distance(hits[0])<.5);
}

function placementOnPin(state,x,y) {
  const pin=state.landingPin;
  if(!pin || !valid(pin.screen))return false;
  const dx=x-pin.screen.x, dy=y-pin.screen.y;
  if(Math.hypot(dx,dy)<=5)return true;
  if(!pin.drawnFlag)return false;
  // Match the pole and cloth actually painted on the course map, without absorbing the rest of the green.
  return Math.abs(dx)<=2.5 && dy>=-26 && dy<=0 ||
    dx>=0 && dx<=16 && Math.abs(dy+20)<=5.5-dx*.29;
}

export function drawLandingCue(state,ctx) {
  const drag=state.landingDrag;
  if(!drag?.point)return;
  const p=state.markers.find(m=>m?.shotId===drag.shotId);
  if(!valid(p))return;
  ctx.save();
  ctx.beginPath();
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
    ctx.moveTo(p.x+dx*14,p.y+dy*14);
    ctx.lineTo(p.x+dx*22,p.y+dy*22);
  }
  ctx.lineCap='round';ctx.lineWidth=4;ctx.strokeStyle=PAL.cueUnder;ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle=PAL.cue;ctx.stroke();
  ctx.restore();
}

// A recorded GPS start, a penalty drop and an explicitly separated leg each keep their own origin.
export function previewShotStart(shot,previous,drag) {
  if(drag?.point && previous?.id===drag.shotId && previous.separateFrom!==shot.id && !shot.drop && shot.fix?.src!=='gps')return drag.point;
  return shot.pos || shot.point || shot;
}

// Only a release on the course writes a finish. Pinch, cancellation and leaving the map discard the preview.
export function startLandingDrag(state,event,marker,element,source='number') {
  if(!canDragLanding(state.options,marker?.shotId,marker?.draggableLanding) || !valid(marker) || !state.proj || event.button!==0 ||
      event.isPrimary===false || state.landingDrag)return false;
  state.landingClick=null;
  const doc=element.ownerDocument, id=event.pointerId, onLanding=state.options.onShotLanding;
  const listeners=new AbortController(), capture={capture:true,signal:listeners.signal};
  const startX=event.clientX,startY=event.clientY, bounds=state.host.getBoundingClientRect();
  const placeAtFinger=source==='tag' && marker.openLanding;
  const grabX=placeAtFinger ? 0 : startX-bounds.left-marker.x;
  const grabY=placeAtFinger ? 0 : startY-bounds.top-marker.y;
  const drag={shotId:marker.shotId,placeAtFinger,anchor:{x:marker.x,y:marker.y},tagBox:marker.tagBox,
    moved:false,point:null,cancel:()=>stop(null,false)};
  state.landingDrag=drag;
  const at=e=>{
    const rect=state.host.getBoundingClientRect(), fingerX=e.clientX-rect.left, fingerY=e.clientY-rect.top;
    const x=fingerX-grabX,y=fingerY-grabY;
    if(fingerX<0 || fingerY<0 || fingerX>rect.width || fingerY>rect.height ||
       x<0 || y<0 || x>rect.width || y>rect.height)return null;
    if(placeAtFinger && placementOnPin(state,x,y))return state.landingPin.point;
    if(state.proj.hit && !state.proj.hit(x,y))return null;
    const p=state.proj.point(x,y);
    return valid(p) ? p : null;
  };
  function move(e) {
    if(e.pointerId!==id)return;
    if(!drag.moved && Math.hypot(e.clientX-startX,e.clientY-startY)<7)return;
    drag.moved=true;
    const p=at(e);
    if(p){
      drag.point=p;
      state.redrawLanding();
    }
  }
  function stop(e,commit) {
    if(state.landingDrag!==drag || (e && e.pointerId!==id))return;
    listeners.abort();
    state.landingDrag=null;
    const moved=drag.moved || (e && Math.hypot(e.clientX-startX,e.clientY-startY)>=7);
    const p=commit && moved ? at(e) : null;
    if(moved || !commit)state.landingClick={pointerId:id,x:e?.clientX??startX,y:e?.clientY??startY,until:performance.now()+600};
    if(element.hasPointerCapture?.(id))element.releasePointerCapture(id);
    if(p && state.options.onShotLanding)onLanding(drag.shotId,p);
    if(drag.moved && state.host.isConnected)state.redrawLanding();
  }
  const up=e=>stop(e,true), cancel=e=>stop(e,false);
  const another=e=>{
    if(e.pointerId===id)return;
    stop(null,false);
  };
  doc.addEventListener('pointermove',move,capture);
  doc.addEventListener('pointerup',up,capture);
  doc.addEventListener('pointercancel',cancel,capture);
  doc.addEventListener('pointerdown',another,capture);
  element.addEventListener('lostpointercapture',cancel,{signal:listeners.signal});
  try{element.setPointerCapture?.(id);}catch{/* Synthetic events have no active platform pointer. */}
  return true;
}

// A single focusable control owns the tee symbol and its name. Its tip stays
// on the course coordinate even when the name switches sides near the edge.
function createTeeEntry(state) {
  const button=document.createElement('button');
  button.type='button';
  button.className='tee-map-entry';
  button.innerHTML='<svg viewBox="0 0 28 30" aria-hidden="true" focusable="false"><path class="tee-glyph-stand" d="M8.5 14 L19.5 14 L15.6 20.5 L14 28 L12.4 20.5Z"/><circle class="tee-glyph-ball" cx="14" cy="6.5" r="10.5"/><text class="tee-glyph-letter" x="14" y="6.5" font-size="14" font-weight="700" text-anchor="middle" dominant-baseline="central" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif"></text></svg><span class="tee-map-caption"></span>';
  const tracking=id=>state.teeDrag?.id===id ? state.teeDrag : null;
  function trackPointer(e) {
    const drag=tracking(e.pointerId);
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && Math.hypot(dx,dy)<5)return;
    drag.moved=true;
    const x=drag.anchor.x+dx,y=drag.anchor.y+dy;
    const inside=x>=0 && x<=state.canvas.clientWidth && y>=0 && y<=state.canvas.clientHeight;
    drag.point=inside && (!drag.proj.hit || drag.proj.hit(x,y)) ? drag.proj.point(x,y) : null;
  }
  function finish(e,commit) {
    const drag=tracking(e.pointerId);
    if(!drag)return;
    if(commit)trackPointer(e);
    state.teeDrag=null;
    if(button.hasPointerCapture?.(e.pointerId))button.releasePointerCapture(e.pointerId);
    if(drag.moved || !commit)state.noClickUntil=performance.now()+400;
    if(drag.moved && commit && valid(drag.point))state.options.teeMarker?.onMove?.(drag.point,button);
    if(state.host.isConnected)draw(state);
  }
  button.addEventListener('pointerdown',e=>{
    const tee=state.options.teeMarker;
    if(e.button!==0 || e.isPrimary===false || !tee || !state.proj || state.pinch)return;
    // A drag that starts on the words must move by the same delta as one on the tee.
    state.teeDrag={id:e.pointerId,x:e.clientX,y:e.clientY,anchor:state.proj.xy(tee.point),proj:state.proj,
      moved:false,point:null,cancel:()=>finish({pointerId:e.pointerId},false)};
    try{button.setPointerCapture?.(e.pointerId);}catch{/* A synthetic event may have no native pointer. */}
  });
  button.addEventListener('pointermove',e=>{
    if(!tracking(e.pointerId))return;
    trackPointer(e);
    if(state.teeDrag.moved && state.options.teeMarker?.onMove)draw(state);
  });
  button.addEventListener('pointerup',e=>finish(e,true));
  button.addEventListener('pointercancel',e=>finish(e,false));
  button.addEventListener('lostpointercapture',e=>finish(e,false));
  button.addEventListener('click',e=>{
    e.stopPropagation();
    if(button.hidden || (e.detail && (state.pinch || performance.now()<state.noClickUntil)))return;
    state.options.teeMarker?.onOpen?.(button);
  });
  button.addEventListener('keydown',e=>{
    const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    const tee=state.options.teeMarker;
    if(!dir || !tee?.onMove || !valid(tee.point))return;
    e.preventDefault();
    const h=HOLES[state.options.hole],p=tee.point,anchor=state.proj.xy(p);
    const nearby=state.proj.point(anchor.x+dir[0],anchor.y+dir[1]);
    if(!valid(nearby))return;
    const dx=nearby.x-p.x,dy=nearby.y-p.y,metres=Math.hypot(dx*h.widthM,dy*h.heightM);
    if(metres<.00001)return;
    const scale=(e.shiftKey?5:1)/metres;
    tee.onMove({x:clamp(p.x+dx*scale,0,1),y:clamp(p.y+dy*scale,0,1)},button);
  });
  state.host.append(button);
  return button;
}
function drawTeeEntry(state,layout,proj) {
  const tee=state.options.teeMarker;
  if(!valid(tee?.point))return;
  const draft=state.teeDrag?.point,point=proj.xy(tee.onMove && valid(draft)?draft:tee.point);
  if(!valid(point) || point.x<0 || point.x>layout.width || point.y<0 || point.y>layout.height){
    if(state.teeEntry)state.teeEntry.hidden=true;
    return;
  }
  const button=state.teeEntry ||= createTeeEntry(state);
  button.hidden=false;
  button.dataset.colour=String(tee.colour||'white').toLowerCase();
  // Tee discs carry a letter everywhere in the app (B, W, G, R): colour is never the only sign.
  const letter=button.querySelector('.tee-glyph-letter'), initial=button.dataset.colour.charAt(0).toUpperCase();
  if(letter && letter.textContent!==initial)letter.textContent=initial;
  button.setAttribute('aria-label',tee.ariaLabel || 'Move '+tee.label);
  if(tee.onMove)button.setAttribute('aria-description','Drag to move. Use the arrow keys for one metre or Shift and an arrow for five metres.');
  else button.removeAttribute('aria-description');
  const caption=button.lastElementChild;
  const captionText = state.options.focusPlan ? tee.label.replace(/^Estimated /i, 'Est. ') : tee.label;
  if(caption.textContent!==captionText)caption.textContent=captionText;
  caption.hidden = !!tee.hideCaption;
  const width=button.offsetWidth,height=button.offsetHeight;
  const top=point.y-35,iconCentre=15;
  if (layout.focusPlan) {
    // Anchor the glyph at the tee, even when a spread caption forces its label to the other side.
    const left = point.x - width / 2;
    layout.occupied.push({left:point.x - 12, top:top + 5, right:point.x + 12, bottom:point.y});
    if (tee.hideCaption) {
      button.classList.remove('label-left');
      button.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
      return;
    }
    const labelWidth = caption.offsetWidth, labelHeight = caption.offsetHeight;
    const centre = {x:point.x, y:top + height / 2};
    const box = focusLabelBox(layout, centre, labelWidth, labelHeight, -1, 16);
    const fallbackTop = clamp(centre.y - labelHeight / 2, 5, layout.height - labelHeight - 5);
    const leftCand = clamp(point.x - labelWidth - 16, 8, layout.width - labelWidth - 8);
    const rightCand = clamp(point.x + 16, 8, layout.width - labelWidth - 8);
    const overlapCost = x => layout.occupied.reduce((sum, r) => sum + Math.max(0, Math.min(x + labelWidth, r.right + 4) - Math.max(x, r.left - 4)) * Math.max(0, Math.min(fallbackTop + labelHeight, r.bottom + 4) - Math.max(fallbackTop, r.top - 4)), 0);
    const labelLeft = box?.left ?? (overlapCost(leftCand) <= overlapCost(rightCand) ? leftCand : rightCand);
    const labelTop = box?.top ?? fallbackTop;
    caption.style.setProperty('--tee-caption-x', Math.round(labelLeft - left) + 'px');
    caption.style.setProperty('--tee-caption-y', Math.round(labelTop - top) + 'px');
    button.classList.remove('label-left');
    button.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
    layout.occupied.push({left:labelLeft, top:labelTop, right:labelLeft + labelWidth, bottom:labelTop + labelHeight});
    layout.drawn.push(tee.label);
    return;
  }
  const rightSide=point.x-iconCentre,leftSide=point.x+iconCentre-width;
  const score=left=>{
    const right=left+width,bottom=top+height;
    let cost=(Math.max(0,-left)+Math.max(0,right-layout.width))*height*2;
    for(const box of layout.occupied)cost+=Math.max(0,Math.min(right,box.right)-Math.max(left,box.left))*
      Math.max(0,Math.min(bottom,box.bottom)-Math.max(top,box.top));
    return cost;
  };
  const reverse=score(leftSide)<score(rightSide);
  // Keep the whole label on the map: on a 320 px phone it could sit a pixel or two past the right edge.
  const left=Math.max(0,Math.min(reverse?leftSide:rightSide,layout.width-width));
  button.classList.toggle('label-left',reverse);
  button.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
  layout.occupied.push({left,top,right:left+width,bottom:top+height});
  layout.drawn.push(tee.label);
}

// The flag and its adjacent label share a destination. The cup stays available for a recorded landing.
export function drawGreenEntry(state,ctx,layout,point) {
  const prior=state.greenHit;
  state.greenPoint=null;
  state.greenHit=null;
  if (!state.options.onOpenGreen || state.options.landingDraftId || !valid(point) ||
      point.x<0 || point.x>layout.width || point.y<0 || point.y>layout.height) {
    if(state.greenEntry)state.greenEntry.hidden=true;
    return;
  }
  state.greenPoint=point;
  const anchor={x:point.x+3,y:point.y-17};
  const box=layout.focusPlan ? focusLabelBox(layout,anchor,58,TAP,-1,15) : placeBox(layout,anchor,58,TAP,-1,15);
  if(!box){if(state.greenEntry)state.greenEntry.hidden=true;return;}
  const {hole,mode,camera,relief,targetContext,selectedShotId,selectedFeature,pin,target}=state.options;
  const view=state.view;
  const key=[hole,mode,camera,relief,targetContext,selectedShotId,selectedFeature?.id,pin?.x,pin?.y,
    target?.x,target?.y,view?.k,view?.x,view?.y,layout.width].join('|');
  // The playing map can refit the flag while a shot receipt opens or closes.
  // Its deliberate orbit changes invalidate greenHit in rotateTerrain/resetTerrainOrbit.
  // The separate ground model projects its own camera, without a map mode or orbit callback.
  const sameView=prior && !state.greenEntry?.hidden && prior.key===key &&
    (mode || (Math.abs(prior.point.x-point.x)<1 && Math.abs(prior.point.y-point.y)<1));
  const moved=sameView && (Math.abs(box.left-prior.box.left)>=1 || Math.abs(box.top-prior.box.top)>=1);
  // A new callout can displace the label just as a golfer taps its old position.
  // Keep that one vacated rectangle briefly, only for the same hole and user-selected view.
  state.greenHit={key,point,box,scope:sameView ? prior.scope : {},
    previous:moved ? {box:prior.box,until:performance.now()+600} : sameView ? prior.previous : null};
  if(!state.greenEntry){
    const button=document.createElement('button');
    button.type='button';button.className='green-map-entry';
    const label=document.createElement('span');label.textContent='Green';button.append(label);
    let press=null;
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0 || e.isPrimary===false)return;
      press={id:e.pointerId,x:e.clientX,y:e.clientY,scope:state.greenHit?.scope};
      if(button.setPointerCapture) {
        try{button.setPointerCapture(e.pointerId);}catch{/* Synthetic pointer events may have no capture target. */}
      }
    });
    button.addEventListener('pointercancel',()=>{press=null;});
    button.addEventListener('click',e=>{
      const tap=press;press=null;
      if(button.hidden || !state.greenHit || (e.detail && (!tap || tap.scope!==state.greenHit.scope ||
          Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8)))return;
      state.options.onOpenGreen?.(button);
    });
    state.host.append(button);state.greenEntry=button;
  }
  const button=state.greenEntry;
  button.setAttribute('aria-label','Open Hole '+state.options.hole+' green');
  button.hidden=false;
  button.style.transform='translate('+Math.round(box.left)+'px,'+Math.round(box.top)+'px)';
  // The refreshed map uses the flag alone; its accessible button still opens the green.
  if (!layout.focusPlan) strokeLine(ctx,[anchor,{x:clamp(anchor.x,box.left,box.right),y:(box.top+box.bottom)/2}],{width:1});
  layout.occupied.push(box);
}
export function hitsReviewFlag(state,x,y) {
  const p=state.greenPoint;
  if(!p || !state.options.onOpenGreen || state.options.landingDraftId)return false;
  if(x>=p.x-7 && x<=p.x+22 && y>=p.y-35 && y<=p.y-7)return true;
  const hit=state.greenHit;
  if(!hit || !state.greenEntry || state.greenEntry.hidden)return false;
  const inside=box=>x>=box.left && x<=box.right && y>=box.top && y<=box.bottom;
  return inside(hit.box) || !!(hit.previous && performance.now()<hit.previous.until && inside(hit.previous.box));
}

// 42.0.7 (lead, after item 1): "Re-tee" only for a ball played again from the tee. A stroke-and-distance replay of any
// other shot reads "Replay", whatever lie it was stored with (42.0.6 stored lie 'tee' on approach replays added from Shots).
// Display only, read from the stored shots: records[i] replays records[i - 1] when it is a drop after a penalised shot that
// was not in water, from the same spot (within 5 yd) or marked stroke and distance. A shot was played from the tee when it is
// the hole's first shot, or a replay of a shot that was (a re-tee lost again is still a re-tee).
function replaysPrevious(records, hole, i) {
  const ball = records[i], lost = records[i - 1];
  if (i < 1 || !ball?.drop || !(Number(lost?.penalty) > 0) || lost.waterRelief) return false;
  return !!lost.strokeAndDistance || (valid(lost.pos) && valid(ball.pos) && distanceYards(hole, lost.pos, ball.pos) <= 5);
}
function playedFromTee(records, hole, i) {
  let j = i;
  while (j > 0 && replaysPrevious(records, hole, j)) j--;
  return j === 0 && [undefined, 'tee', 'unknown'].includes(records[0]?.lie);
}

// Each tag is a real button anchored to the same projected point as its numbered marker.
function strokeNumbers(records) {
  let stroke = 1;
  return records.map(s => { const no = stroke; stroke += 1 + (Number(s?.penalty) || 0); return no; });
}

// Keep buttons across camera frames so rotation, GPS updates and zoom preserve keyboard focus.
export function drawShotTags(state,ctx,layout,records,screen) {
  const visible = new Set();
  const strokes = strokeNumbers(records);
  const offsets = [0];
  // A tight group at the very top or foot of the screen may only have room on one side.
  for(let dy=24;dy<layout.height+44;dy+=24)offsets.push(-dy,dy);
  ctx.save();
  ctx.font = '700 14px ' + MAP_FONT;
  const entries=Array.from(records.entries());
  if(state.options.selectedShotId)entries.sort((a,b)=>Number(b[1].id===state.options.selectedShotId)-Number(a[1].id===state.options.selectedShotId));
  for (const [index,shot] of entries) {
    if (state.options.editingLanding && shot.id !== state.options.landingDraftId) continue;
    const p = screen[index];
    if (!shot.id || !valid(p) || p.x < 0 || p.x > layout.width || p.y < 0 || p.y > layout.height) continue;
    const number = strokes[index], suggested = shot.club && shot.clubSource !== 'confirmed';
    const club = shot.club ? shot.club + (suggested ? '?' : '') : 'Add club';
    const penCount = Number(shot.penalty) || 0;
    const drag=state.landingDrag?.shotId===shot.id ? state.landingDrag : null;
    const moving=!!(drag?.moved && drag.point);
    // Release 2: a ball lost or out of bounds reads "1 · Lost +1": a penalty, not in water, and either the next ball
    // was played again from the same spot (stroke and distance) or a stroke-and-distance replay was explicitly recorded.
    const after = records[index + 1];
    const lost = penCount > 0 && !shot.waterRelief && !moving && (after
      ? !!after.drop && valid(after.pos) && valid(shot.pos) && distanceYards(state.options.hole, shot.pos, after.pos) <= 5
      : !!shot.strokeAndDistance && !shot.landingLabel && !valid(mappedFinish(shot)));
    const text = lost ? number + ' · Lost +' + penCount : number + ' · ' + club + (penCount ? ' · +' + penCount + ' pen' : '');
    const canDrag=canDragLanding(state.options,shot.id,shot.draggableLanding);
    const pending=canDrag && !shot.landingLabel && !mappedFinish(shot);
    const unit=state.options.unit==='m'?'m':'yd';
    const start=previewShotStart(shot,records[index-1],state.landingDrag);
    const finish=moving ? drag.point : start===state.landingDrag?.point ? mappedFinish(shot) : null;
    let detail=shot.landingLabel || (pending ? 'Drag to land' : '');
    if(valid(finish)){
      detail=Math.round(distanceYards(state.options.hole,start,finish)*(unit==='m'?METRES_PER_YARD:1))+' '+unit;
    }else if(moving)detail='Release to place';
    const prevShot = index > 0 ? records[index - 1] : null;
    const sameSpot = !!(prevShot && valid(prevShot.pos) && valid(shot.pos) && distanceYards(state.options.hole, prevShot.pos, shot.pos) <= 5);
    const isRetee = !!(shot.drop && prevShot && !prevShot.waterRelief && (shot.lie === 'tee' || sameSpot) && playedFromTee(records, state.options.hole, index - 1));
    const isReplay = !!(shot.drop && !isRetee && !prevShot?.waterRelief && prevShot && valid(prevShot.pos) && valid(shot.pos) && distanceYards(state.options.hole, prevShot.pos, shot.pos) <= 5);
    const dropPrefix = isRetee ? 'Re-tee' : isReplay ? 'Replay' : 'Drop';
    if (lost) detail = '';
    else if (penCount > 0 && !moving && !valid(finish) && !shot.landingLabel) detail = shot.waterRelief ? 'Water hazard' : shot.strokeAndDistance ? 'OB / lost' : '';
    else if (shot.drop && !moving && detail && !/^(Drop|Re-tee|Replay)\b/i.test(detail)) detail = dropPrefix + ' · ' + detail;
    else if (shot.drop && !moving && !detail) detail = isRetee ? 'Re-tee' : isReplay ? 'Replayed' : 'From drop';
    const width = Math.min(Math.max(TAP, Math.ceil(Math.max(ctx.measureText(text).width,ctx.measureText(detail).width)) + 24), layout.width * .62);
    // Keep an offset tag under the finger even if it would otherwise swap sides mid-drag.
    const held=drag?.tagBox;
    let box;
    if(moving && drag.placeAtFinger){
      // Keep the captured button mounted; float its live readout clear of the actual drop point.
      const left=clamp(p.x-width/2,0,layout.width-width);
      const top=clamp(p.y>=72 ? p.y-70 : p.y+26,0,layout.height-TAP);
      box={left,top,right:left+width,bottom:top+TAP};
    }else if(held){
      const w=held.right-held.left;
      const left=clamp(held.left+p.x-drag.anchor.x,0,layout.width-w);
      const top=clamp(held.top+p.y-drag.anchor.y,0,layout.height-TAP);
      box={left,top,right:left+w,bottom:top+TAP};
    }else box=placeBox(layout,p,width,TAP,index % 2 ? -1 : 1,22,offsets);
    if (!box) continue;
    p.tagBox=box;
    layout.occupied.push(box);
    visible.add(shot.id);
    const end = {x:clamp(p.x,box.left,box.right), y:clamp(p.y,box.top+10,box.bottom-10)};
    strokeLine(ctx,[p,end],{width:1.1});
    let button = state.shotTags.get(shot.id);
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'shot-map-tag';
      button.dataset.shotId = shot.id;
      const pill=document.createElement('span');
      pill.append(document.createElement('b'),document.createElement('small'));
      button.append(pill);
      button.addEventListener('pointerdown', e=>{
        const marker=state.markers?.find(m=>m?.shotId===shot.id);
        startLandingDrag(state,e,marker,button,'tag');
      });
      button.addEventListener('click', e=>{
        if(!suppressLandingClick(state,e) && !state.options.landingDraftId)state.options.onPickShots?.([shot.id], 'tag');
      });
      state.host.append(button);
      state.shotTags.set(shot.id,button);
    }
    const [label,sub] = button.firstElementChild.children;
    if (label.textContent !== text) label.textContent = text;
    if (sub.textContent !== detail) sub.textContent = detail;
    sub.hidden=!detail;
    const selected=state.options.selectedShotId===shot.id;
    button.classList.toggle('shot-selected',selected);
    button.classList.toggle('shot-has-penalty',penCount > 0);
    button.classList.toggle('shot-from-drop',!!shot.drop);
    button.classList.toggle('landing-pending',pending);
    button.classList.toggle('landing-moving',!!moving);
    button.setAttribute('aria-label','Shot ' + number + ', ' + (shot.club ? (suggested ? 'suggested ' : '') + shot.club : 'club not recorded') +
      (lost ? ', lost or out of bounds, plus ' + penCount : '') + (detail ? ', '+detail : '') + (canDrag?', drag to move landing':'') + ', shot options');
    button.disabled = !!(state.options.landingDraftId && state.options.landingDraftId!==shot.id) || typeof state.options.onPickShots !== 'function' && !(state.options.onShotLanding && state.options.landingDraftId===shot.id);
    button.setAttribute('aria-pressed',String(selected));
    button.style.transform = 'translate('+Math.round(box.left)+'px,'+Math.round(box.top)+'px)';
    button.style.width = (box.right-box.left)+'px';
    button.style.cursor = moving?'grabbing':canDrag?'grab':'pointer';
  }
  ctx.restore();
  for (const [id,button] of state.shotTags) {
    if (!visible.has(id) && state.landingDrag?.shotId!==id) { button.remove(); state.shotTags.delete(id); }
  }
}

const bearingOf=(h,a,b)=>Math.atan2((b.x-a.x)*h.widthM,-(b.y-a.y)*h.heightM);
const offsetPoint=(h,p,bearing,metres,across=0)=>({x:p.x+(Math.sin(bearing)*metres+Math.cos(bearing)*across)/h.widthM,y:p.y-(Math.cos(bearing)*metres-Math.sin(bearing)*across)/h.heightM});
function arcPoints(h,proj,centre,metres,bearing,half,steps=18){
  return Array.from({length:steps+1},(_,i)=>proj.xy(offsetPoint(h,centre,bearing+(i/steps*2-1)*half,metres)));
}
function strokeLine(ctx,pts,{colour=PAL.line,width=2,dash=null,under=true}={}){
  if(pts.length<2)return;
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
  let continuing=false;
  for(const p of pts){
    if(valid(p)){if(continuing)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);}
    continuing=!!valid(p);
  }
  if(under){ctx.strokeStyle=typeof under==='string'?under:PAL.lineUnder;ctx.lineWidth=width+1.8;ctx.stroke();}
  if(dash)ctx.setLineDash(dash);ctx.strokeStyle=colour;ctx.lineWidth=width;ctx.stroke();ctx.restore();
}
// Plain rings: yards (or metres) to the centre of the green, drawn across the line of play.
// The way the hole is played: from the tee down the middle of the fairway to the green, not the straight line over the trees.
// Worked out once per hole from the mapped fairway: across the hole every 12 m, the middle of the fairway strip nearest the last one.
const fairwayCache=new Map();
export function fairwayLine(number){
  if(fairwayCache.has(number))return fairwayCache.get(number);
  const h=HOLES[number];if(!h)return [];
  const L=Math.hypot((h.green.x-h.tee.x)*h.widthM,(h.green.y-h.tee.y)*h.heightM),b=bearingOf(h,h.tee,h.green),mids=[];
  let last=0;
  for(let s=40;s<=L-35;s+=12){
    const base=offsetPoint(h,h.tee,b,s,0),runs=[];let lo=null;
    for(let a=-90;a<=90;a+=2){const on=lieAt(number,offsetPoint(h,base,b,0,a))==='fairway';if(on&&lo===null)lo=a;if(!on&&lo!==null){runs.push([lo,a-2]);lo=null;}}
    if(lo!==null)runs.push([lo,90]);
    const wide=runs.filter(r=>r[1]-r[0]>=8);if(!wide.length)continue;
    const r=wide.reduce((m,x)=>Math.abs((x[0]+x[1])/2-last)<Math.abs((m[0]+m[1])/2-last)?x:m),mid=(r[0]+r[1])/2;
    mids.push({s,a:mid});last=mid;
  }
  let line=[h.tee,h.green];
  if(mids.length>=3){
    // Smoothed, so a ragged edge of the fairway doesn't put kinks in the line.
    const sm=mids.map((m,i)=>{const w=mids.slice(Math.max(0,i-2),i+3);return {s:m.s,a:w.reduce((t,x)=>t+x.a,0)/w.length};});
    const pts=sm.filter((m,i)=>i%3===1||i===sm.length-1).map(m=>offsetPoint(h,offsetPoint(h,h.tee,b,m.s,0),b,0,m.a));
    line=[h.tee,...pts,h.green];
  }
  fairwayCache.set(number,line);return line;
}
// The line from where he stands to the green, down the middle of the fairway ahead of him.
function playPath(number,h,pos,goal){
  const togo=distanceYards(number,pos,goal);
  if(togo<70)return [pos,goal];
  const ahead=fairwayLine(number).slice(1,-1).filter(p=>{const d=distanceYards(number,p,goal);return d<togo-25&&d>30&&distanceYards(number,pos,p)>25;});
  return [pos,...ahead,goal];
}
const metresFromGreen=(h,p)=>Math.hypot((p.x-h.green.x)*h.widthM,(p.y-h.green.y)*h.heightM);
function drawRings(ctx,h,proj,o,layout){
  const bearing=bearingOf(h,h.green,h.tee), length=distanceYards(o.hole,h.tee,h.green)*METRES_PER_YARD;
  for(const {metres:r, yards} of o.rings||[]){
    if(r>length-12)continue;
    const label=o.unit==='m'?r+' m':yards+' yd';
    // The arc sits where the way down the fairway crosses that distance, so it follows a bending hole.
    const fl=fairwayLine(o.hole);let on=null;
    for(let i=0;i<fl.length-1&&!on;i++){const a=metresFromGreen(h,fl[i]),c=metresFromGreen(h,fl[i+1]);if((a-r)*(c-r)<=0&&a!==c){const f=(a-r)/(a-c);on={x:fl[i].x+(fl[i+1].x-fl[i].x)*f,y:fl[i].y+(fl[i+1].y-fl[i].y)*f};}}
    const pts=arcPoints(h,proj,h.green,r,on?bearingOf(h,h.green,on):bearing,Math.min(.5,30/r));
    drawLabel(ctx,layout,pts.at(-1).x>pts[0].x?pts.at(-1):pts[0],label,'tee',1,6,0,()=>strokeLine(ctx,pts,{dash:[2,5],width:2}));
  }
}
// Where each club finishes from the ball, on the line to the aim point.
function drawArcs(ctx,h,proj,o,layout,from){
  const aim=valid(o.aim)?o.aim:h.green, bearing=bearingOf(h,from,aim);
  // With no aim of his own, each arc sits where the way down the fairway crosses that distance from the ball.
  const path=valid(o.aim)?null:playPath(o.hole,h,from,h.green);
  const along=r=>{if(!path)return bearing;const d=p=>Math.hypot((p.x-from.x)*h.widthM,(p.y-from.y)*h.heightM);
    for(let i=0;i<path.length-1;i++){const a=d(path[i]),c=d(path[i+1]);if((a-r)*(c-r)<=0&&a!==c){const f=(r-a)/(c-a);return bearingOf(h,from,{x:path[i].x+(path[i+1].x-path[i].x)*f,y:path[i].y+(path[i+1].y-path[i].y)*f});}}
    return bearing;};
  for(const arc of o.arcs||[]){
    const r=arc.yards*METRES_PER_YARD, pts=arcPoints(h,proj,from,r,along(r),Math.min(.5,30/r),16);
    drawLabel(ctx,layout,pts.at(-1).x>pts[0].x?pts.at(-1):pts[0],(arc.ticked?'\u2713 ':'')+arc.label,arc.ticked?'white':'tee',1,8,0,()=>strokeLine(ctx,pts,{width:arc.ticked?3:2}));
  }
}
// Adjacent samples can cross a corner of the crop with both endpoints outside.
function segmentCrossesCrop(a,b,width,height) {
  const dx=b.x-a.x, dy=b.y-a.y;
  if (dx) for (const x of [0,width]) {
    const t=(x-a.x)/dx, y=a.y+t*dy;
    if (t>=0 && t<=1 && y>=0 && y<=height) return true;
  }
  if (dy) for (const y of [0,height]) {
    const t=(y-a.y)/dy, x=a.x+t*dx;
    if (t>=0 && t<=1 && x>=0 && x<=width) return true;
  }
  return false;
}
// A ruler centred on the ball. Its radii are whole intervals in the selected unit.
export function greenDistanceArcs(hole, from, unit) {
  if (!HOLES[hole] || !valid(from) || onGreen(hole, from)) return [];
  const scale = unit === 'm' ? METRES_PER_YARD : 1;
  const centre = distanceYards(hole, from, HOLES[hole].green) * scale;
  const middle = Math.round(centre / 10) * 10;
  return [middle - 10, middle, middle + 10].filter(value => value > 0)
    .map(value => ({yards:value / scale, name:value + ' ' + unit}));
}

function drawGreenArcs(ctx,h,proj,overlay,target,layout){
  const labels=[];
  const measured = !!overlay?.ranges;
  const lines = measured ? overlay.ranges : overlay?.clubs;
  if (!valid(overlay?.from) || !Array.isArray(lines)) return labels;
  const from=overlay.from;
  if(Math.hypot((target.x-from.x)*h.widthM,(target.y-from.y)*h.heightM)<.01)return labels;
  const bearing=bearingOf(h,from,target), {width,height}=layout;
  const inside=p=>p.x>=0 && p.x<=width && p.y>=0 && p.y<=height;
  const visibleNames = [];
  for(const line of lines.slice(0,3)){
    if(!Number.isFinite(line?.yards)||line.yards<=0)continue;
    const radius=line.yards*METRES_PER_YARD;
    const arc=arcPoints(h,proj,from,radius,bearing,Math.min(.6,13/radius),24);
    // The middle sample is the first landing point on the straight line to the pin.
    const landing=arc[12], colour=line.color || PAL.greenArc, under=line.color ? PAL.keyedUnder : true;
    if(!arc.every(valid))continue;
    if(!arc.some(inside) && !arc.some((p,i)=>i>0 && segmentCrossesCrop(arc[i-1],p,width,height)))continue;
    visibleNames.push(line.name);
    if(overlay.show===false)continue;
    strokeLine(ctx,arc,measured ? {colour,width:1.75,dash:[5,4],under} : {colour,width:2.6,under});
    if(!inside(landing))continue;
    if(!measured)circle(ctx,landing,4.5,colour,PAL.greenArcDotEdge,1.8);
    const right=arc.filter(inside).reduce((best,p)=>p.x>best.x?p:best,landing);
    labels.push({anchor:right,landing:measured ? null : landing,name:line.name});
  }
  overlay.onVisibility?.(visibleNames.length, visibleNames);
  return labels;
}
const hatches=new Map();
function hatchPattern(ctx){
  if(hatches.has(PAL))return hatches.get(PAL);
  const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d');
  g.strokeStyle=PAL.hatch;g.lineWidth=1.2;g.beginPath();g.moveTo(-2,6);g.lineTo(6,-2);g.moveTo(2,10);g.lineTo(10,2);g.stroke();
  const pattern=ctx.createPattern(c,'repeat');hatches.set(PAL,pattern);return pattern;
}
function drawBoundaries(ctx,h,proj,o,layout){
  for(const b of o.boundaries||[]){
    const sign=b.side==='left'?-1:1, line=b.points.map(p=>proj.xy(p));
    if (b.closed) {
      ctx.save();ctx.beginPath();line.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=hatchPattern(ctx);ctx.fill();ctx.restore();
      strokeLine(ctx,[...line,line[0]],{width:2.4,dash:b.tag==='guessed'?[7,4]:null});
      const cx=line.reduce((s,p)=>s+p.x,0)/line.length, cy=line.reduce((s,p)=>s+p.y,0)/line.length;
      drawLabel(ctx,layout,{x:cx,y:cy},'Out','tee',sign,10);
      continue;
    }
    const outer=b.points.map(p=>proj.xy({x:p.x+sign*26/h.widthM,y:p.y}));
    ctx.save();ctx.beginPath();line.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));outer.reverse().forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();ctx.fillStyle=hatchPattern(ctx);ctx.fill();ctx.restore();
    strokeLine(ctx,line,{width:2.4,dash:b.tag==='guessed'?[7,4]:null});
    const mid1=line[Math.floor(line.length*.45)], mid2=line[Math.floor(line.length*.3)];
    if(mid1)drawLabel(ctx,layout,mid1,b.tag==='guessed'?'Guessed':b.tag==='moved'?'Moved by you':'Boundary','tee',sign,34);
    if(mid2)drawLabel(ctx,layout,{x:mid2.x+sign*14,y:mid2.y},'Out','tee',sign,10);
  }
}
function drawAimRing(ctx,p,colour,dashed) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x,p.y,14,0,TAU);
  ctx.strokeStyle=PAL.aimRingUnder;
  ctx.lineWidth=6;
  ctx.stroke();
  if(dashed)ctx.setLineDash([4,3]);
  ctx.strokeStyle=colour;
  ctx.lineWidth=3;
  ctx.stroke();
  ctx.restore();
  circle(ctx,p,2.6,colour);
}
// The tee plan: a dotted aim line, the oval that holds 8 in 10, and a mark where each club finishes.
function drawPlan(ctx,h,proj,o,layout,from){
  const plan=o.plan;if(!plan||!valid(plan.centre))return;
  const a=proj.xy(from), c=proj.xy(plan.centre), bearing=bearingOf(h,from,plan.centre);
  const keyedAim = isPilotHole(o.hole) && o.focusPlan;
  strokeLine(ctx,[a,c],keyedAim ? {dash:[2,8],width:3,colour:PAL.aimGold,under:PAL.aimUnder} : {dash:[2,5],width:2});
  if(plan.alongM&&plan.acrossM){
    const pts=Array.from({length:41},(_,i)=>{const t=i/40*TAU;return proj.xy(offsetPoint(h,plan.centre,bearing,Math.sin(t)*plan.alongM,Math.cos(t)*plan.acrossM));});
    ctx.save();ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=PAL.planOval.fill;ctx.fill();ctx.setLineDash([3,3]);ctx.strokeStyle=PAL.planOval.line;ctx.lineWidth=1.6;ctx.stroke();ctx.restore();
    if(plan.ovalLabel)drawLabel(ctx,layout,pts.reduce((m,p)=>p.x<m.x?p:m),plan.ovalLabel,'tee',-1,10);
  }
  for(const m of [{point:plan.centre,label:plan.label},...(plan.marks||[])]){
    const p=proj.xy(m.point), selected=keyedAim && m.point===plan.centre;
    if (selected) {
      drawAimRing(ctx,p,PAL.aimGold,true);
      layout.occupied.push({left:p.x-16,top:p.y-16,right:p.x+16,bottom:p.y+16});
    } else {
      circle(ctx,p,6.5,PAL.planMark.fill,PAL.planMark.edge,1.8);circle(ctx,p,2.2,PAL.planMark.dot);
    }
    if(m.label)drawLabel(ctx,layout,p,m.label,'tee',m.side||1,selected?20:14);
  }
}
// Caddie (O14): the dashed oval where 8 in 10 finish, and one white Aim ring. It is a ring, never his crosshair.
// Safe and avoid near the green (O15): texture and words, never red or green. Safe is a white dashed outline; avoid is amber hatching.
function drawZones(ctx,proj,z,layout){
  if(!z)return;
  const path=pts=>{ctx.beginPath();pts.forEach((p,i)=>{const q=proj.xy(p);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);});ctx.closePath();};
  for(const a of z.avoid||[]){
    if(!a.pts?.length)continue;
    ctx.save();path(a.pts);ctx.clip();const xs=a.pts.map(p=>proj.xy(p)),minX=Math.min(...xs.map(q=>q.x))-40,maxX=Math.max(...xs.map(q=>q.x))+40,minY=Math.min(...xs.map(q=>q.y))-40,maxY=Math.max(...xs.map(q=>q.y))+40;
    ctx.strokeStyle=PAL.avoidHatch;ctx.lineWidth=2.2;ctx.beginPath();for(let x=minX-(maxY-minY);x<maxX;x+=7){ctx.moveTo(x,maxY);ctx.lineTo(x+(maxY-minY),minY);}ctx.stroke();ctx.restore();
    ctx.save();path(a.pts);ctx.strokeStyle=PAL.avoidEdge;ctx.lineWidth=1.6;ctx.stroke();ctx.restore();
    const c=xs.reduce((m,q)=>({x:m.x+q.x/xs.length,y:m.y+q.y/xs.length}),{x:0,y:0});
    drawLabel(ctx,layout,c,a.label,'sand',c.x<layout.width/2?-1:1,18);
  }
  if(z.safe?.length){
    ctx.save();path(z.safe);ctx.fillStyle=PAL.safeFill;ctx.fill();ctx.setLineDash([5,4]);ctx.strokeStyle=PAL.safeUnder;ctx.lineWidth=3.4;ctx.stroke();ctx.strokeStyle=PAL.safe;ctx.lineWidth=1.8;ctx.stroke();ctx.restore();
    const xs=z.safe.map(p=>proj.xy(p)),right=xs.reduce((m,q)=>q.x>m.x?q:m);
    drawLabel(ctx,layout,right,'Safe to aim','tee',1,10);
  }
}
// The club to hit is a real button beside the Aim ring: gold, like the Track button, and it opens Why.
function drawPlanEntry(state,ctx,layout,p,text,spoken){
  ctx.save();ctx.font='700 17px '+MAP_FONT;const w=Math.ceil(ctx.measureText(text).width)+44;ctx.restore();
  const box=placeBox(layout,p,w,TAP,p.x>layout.width/2?-1:1,24,[0,-26,26,-52,52,-80,80]);
  if(!state.planEntry){
    const button=document.createElement('button');
    button.type='button';button.className='plan-map-entry';
    button.append(document.createElement('span'));
    button.addEventListener('click',()=>{if(!button.hidden)state.options.onOpenPlan?.(button);});
    state.host.append(button);state.planEntry=button;
  }
  const button=state.planEntry;
  if(button.dataset.text!==text){button.firstChild.textContent=text;button.dataset.text=text;}
  button.setAttribute('aria-label',spoken||text);
  button.hidden=false;
  button.style.width=w+'px';
  button.style.transform='translate('+Math.round(box.left)+'px,'+Math.round(box.top)+'px)';
  strokeLine(ctx,[p,{x:clamp(p.x,box.left,box.right),y:(box.top+box.bottom)/2}],{width:1});
  layout.occupied.push(box);
}
function paintWaterOverlap(ctx,hole,projection) {
  const shoreline = new Path2D();
  for (const ring of hole.rings.water) {
    for (const [i,vertex] of ring.entries()) {
      const p=projection.xy({x:vertex[0],y:vertex[1]});
      if (i===0) shoreline.moveTo(p.x,p.y);
      else shoreline.lineTo(p.x,p.y);
    }
    shoreline.closePath();
  }
  ctx.fillStyle=PAL.wetFill;
  ctx.fill(shoreline);
  ctx.strokeStyle=PAL.wetEdge;ctx.lineWidth=2.5;
  ctx.setLineDash([4,3]);ctx.stroke(shoreline);
}

// Project the same straight aim onto each view's course surface. Extra samples near the
// player keep the eye-level line visible as it enters the bottom of the viewport.
// colour: gold by default; Hole 12 draws the aim cream, so gold is left for the one button (39.9).
export function drawShotPattern(ctx, hole, pattern, project, paintOverlap) {
  const points = Array.from({length:65}, (_, i) => {
    const angle = TAU * i / 64;
    return project(offsetPoint(hole, pattern.centre, pattern.bearing,
      Math.cos(angle) * pattern.alongM, Math.sin(angle) * pattern.acrossM));
  });
  const complete = points.every(valid);
  ctx.save();
  ctx.beginPath();
  let connected = false;
  for (const point of points) {
    if (!valid(point)) { connected = false; continue; }
    if (connected) ctx.lineTo(point.x, point.y);
    else ctx.moveTo(point.x, point.y);
    connected = true;
  }
  if (complete) {
    ctx.closePath();
    ctx.fillStyle = pattern.caddie ? PAL.pattern.caddieFill : PAL.pattern.ownFill;
    ctx.fill();
    if (paintOverlap) {
      ctx.save();
      ctx.clip();
      paintOverlap(ctx);
      ctx.restore();
    }
  }
  ctx.strokeStyle = pattern.caddie ? PAL.pattern.caddieUnder : PAL.pattern.ownUnder;
  ctx.lineWidth = pattern.caddie ? 3 : 3.5; ctx.stroke();
  ctx.setLineDash(pattern.caddie && !pattern.estimated ? [] : [5,4]);
  ctx.strokeStyle = pattern.caddie ? PAL.pattern.caddieLine : PAL.pattern.ownLine; ctx.lineWidth = pattern.caddie ? 1.5 : 2; ctx.stroke();
  ctx.restore();
}

export function drawAimLine(ctx, from, to, project, endRing = false, colour = PAL.aimGold, ringColour = colour) {
  if (!from || !to) return;
  let previous = false, tip = null;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const t = (i / 36) ** 2;
    const point = project({x:from.x + (to.x-from.x)*t, y:from.y + (to.y-from.y)*t});
    if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
      if (previous) ctx.lineTo(point.x, point.y);
      else ctx.moveTo(point.x, point.y);
      previous = true;
      if (i === 36) tip = point;
    } else previous = false;
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([2, 8]);
  ctx.strokeStyle = PAL.aimLineUnder;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (endRing && tip) {
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 7, 0, Math.PI*2);
    ctx.strokeStyle = PAL.aimLineUnder;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = ringColour;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCaddie(state,ctx,h,proj,o,layout){
  const c=o.caddie;if(!c||!valid(c.centre))return;
  drawZones(ctx,proj,c.zones,layout);
  const p=proj.xy(c.centre);
  let legMid=null,legEnd=null;
  // The next legs: thin and dashed, a small hollow ring, "then 8i". No oval: only the shot he is about to hit gets one.
  for(const l of c.legs||[]){
    if(!valid(l.from)||!valid(l.to))continue;
    const a=proj.xy(l.from),b=proj.xy(l.to);
    // Release 3: the leg's colour and weight come from the palette (ink on the light plans, light on the photo and in Dusk).
    const legW=PAL.legLineW||1.5,ringW=PAL.legRingW||1.8;
    strokeLine(ctx,[a,b],{colour:PAL.legLine||PAL.line,width:legW,dash:[4,5]});
    ctx.save();ctx.beginPath();ctx.arc(b.x,b.y,8,0,TAU);ctx.strokeStyle=PAL.legRingUnder;ctx.lineWidth=ringW+2.2;ctx.stroke();ctx.strokeStyle=PAL.legRing;ctx.lineWidth=ringW;ctx.stroke();ctx.restore();
    layout.occupied.push({left:b.x-10,top:b.y-10,right:b.x+10,bottom:b.y+10});
    // With the plan's words on the line, the first leg carries them (below); otherwise "then 8i" sits at its end.
    if(c.tag){legMid=legMid||mid(a,b);legEnd=legEnd||b;}
    else if(l.label){const was=layout.prio;layout.prio=1.5;drawLabel(ctx,layout,b,l.label,'tee',1,12);layout.prio=was;}
  }
  if(c.surfaceAim && c.showAimLine) {
    drawAimLine(ctx, c.from, c.centre, p => proj.xy(p, .12), false, c.cream ? PAL.aimCream : PAL.aimGold);
  }
  if(c.showDispersion!==false&&c.alongM>0&&c.acrossM>0&&valid(c.from)){
    const bearing=bearingOf(h,c.from,c.centre);
    const pts=Array.from({length:41},(_,i)=>{const t=i/40*TAU;return proj.xy(offsetPoint(h,c.centre,bearing,Math.sin(t)*c.alongM,Math.cos(t)*c.acrossM));});
    ctx.save();ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.closePath();ctx.fillStyle=PAL.oval.fill;ctx.fill();
    ctx.setLineDash([5,4]);ctx.strokeStyle=PAL.oval.under;ctx.lineWidth=3.2;ctx.stroke();ctx.strokeStyle=PAL.oval.line;ctx.lineWidth=1.8;ctx.stroke();ctx.restore();
    layout.occupied.push({left:p.x-16,top:p.y-16,right:p.x+16,bottom:p.y+16});
    // "8 in 10" is said in the strip and in Why; the map keeps only the Aim and its oval (O17).
  }
  if(c.ring!==false){
    drawAimRing(ctx,p,c.cream || (c.surfaceAim && c.showAimLine) ? PAL.aimGold : PAL.aimWhite,c.cream);
    layout.occupied.push({left:p.x-18,top:p.y-18,right:p.x+18,bottom:p.y+18});
  }
  if(c.separateSummary)return;
  if(!c.tag){
    // The space kept clear round the ring is 20 px and a 3 px margin: at a gap of 18 the word could never be placed.
    if(c.ring!==false)drawLabel(ctx,layout,p,'Aim','tee',-1,24);
    return;
  }
  // The plan's words. They take their places after the ball's own words and the nearest hazard, which matter more for
  // the shot in hand, and before everything else. The second line is never dropped: with no room on the map it joins
  // the gold label ("Driver 250 \u00b7 leaves 44").
  const words=()=>{
    let placed=null;
    if(c.tail){
      const anchors=legMid?[legMid,legEnd]:[{x:p.x,y:p.y+34},{x:p.x,y:p.y-34}];
      search:for(const anchor of anchors)for(const dy of [0,-52,52])for(const side of [1,-1]){
        const box=fitLabel(ctx,layout,anchor,c.tail,'tee',side,14,dy);
        if(box){placed={box,anchor};break search;}
      }
      if(placed)paintLabel(ctx,layout,placed.anchor,c.tail,'tee',placed.box);
    }
    drawPlanEntry(state,ctx,layout,p,c.tag+(c.tail&&!placed&&c.fold?' \u00b7 '+c.fold:''),c.spoken);
  };
  if(layout.queue)layout.queue.push({task:words,prio:3.2,seq:layout.queue.length});else words();
}
function flag(ctx,p,recap,cloth=PAL.flag.cloth) {
  const height=recap?15:25, fly=recap?8:15, top=p.y-height, skin=PAL.flag;
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  if(!recap)circle(ctx,p,5,skin.cupFill,skin.cupEdge,1);
  ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,top);ctx.strokeStyle=skin.poleUnder;ctx.lineWidth=skin.poleUnderW;ctx.stroke();ctx.lineWidth=skin.poleW;ctx.strokeStyle=skin.pole;ctx.stroke();
  ctx.beginPath();ctx.moveTo(p.x+.8,top);ctx.lineTo(p.x+fly,top+height*.19);ctx.lineTo(p.x+.8,top+height*.38);
  ctx.closePath();if(cloth){ctx.fillStyle=cloth;ctx.fill();}ctx.lineWidth=cloth ? skin.clothEdgeW : 1.6;ctx.strokeStyle=skin.clothEdge;ctx.stroke();
  circle(ctx,p,recap?2:2.3,skin.hole);ctx.restore();
}

// Pinch zoom: the fitted hole drawn k times larger and moved by x,y on screen. Labels and taps stay the same size.
export function zoomedProjection(base,v){
  return {xScale:base.xScale*v.k,hit:base.hit ? (x,y)=>base.hit((x-v.x)/v.k,(y-v.y)/v.k) : undefined,
    xy:(p,lift)=>{const q=base.xy(p,lift);return {x:q.x*v.k+v.x,y:q.y*v.k+v.y};},
    point:(x,y)=>base.point((x-v.x)/v.k,(y-v.y)/v.k)};
}
// A terrain camera has a ground hit mask. Its loading placeholder does not.
export function viewpointAt(projection, x, y, mode) {
  if (projection.hit ? !projection.hit(x, y) : mode.startsWith('lidar')) return null;
  return projection.point(x, y);
}
function zoomOn(state){
  const o=state.options||{};
  // 3D is look-only (2.28): no targets there, so a pinch zooms it like the flat map.
  return o.zoom===true&&o.mode!=='recap'&&!o.greenView&&typeof o.onPin!=='function'&&typeof o.onBoundaryDrag!=='function';
}
function maxZoom(o) {
  if(o.maxZoom)return o.maxZoom;
  if(hasPlayViews(o.hole))return 3;
  const hasImagery=o.mode==='satellite' || HOLES[o.hole]?.pictures!==false;
  if(!hasImagery)return 4;
  return o.shotClubs ? 3 : 2;
}
function setView(state,k,x,y,silent=false){
  const r=state.host.getBoundingClientRect();
  k=clamp(k,1,maxZoom(state.options));if(k<1.02){k=1;x=0;y=0;}
  // The zoomed hole never leaves the frame it was fitted to.
  const v={k,x:clamp(x,r.width-r.width*k,0),y:clamp(y,r.height-r.height*k,0)};
  state.view=v;
  if(state.host.isConnected)draw(state);
  // Tell the page when the map goes from the whole hole to zoomed, or back.
  if(!silent&&!!state.zoomShown!==(k>1)){state.zoomShown=k>1;state.options.onZoom?.(k);}
}
export function terrainViewFrame(host) {
  const options = states.get(host)?.options;
  if (!options?.mode?.startsWith('lidar')) return null;
  const {camera, selectedFeature, topInset, bottomInset, focus} = options;
  return {camera, selectedFeature, topInset, bottomInset, focus};
}
export function terrainRotated(host) { return !!states.get(host)?.rotated; }
export function setTerrainFlyoverPose(host, pose) {
  const state = states.get(host);
  if (!state?.terrain) return false;
  state.terrain.setFlyoverPose?.(pose);
  return true;
}
export function resetTerrainOrbit(host) {
  const state=states.get(host);
  if (!state?.terrain) return;
  state.terrain.setFlyoverPose?.(null);
  state.greenHit=null;
  state.rotated=false;
  state.terrain.resetOrbit();
}
function rotateTerrain(state,dx,dy) {
  if (!state.terrain) return;
  state.greenHit=null;
  state.terrain.rotate(dx,dy);
  if (!state.rotated) { state.rotated=true;state.options.onZoom?.(zoomLevel(state.host)); }
}
export function redrawMap(host) {
  const state = states.get(host);
  if (state) draw(state);
}
export function zoomLevel(host){return states.get(host)?.view?.k||1;}
// Where a course point is on screen now: for tests and for anything laid over the map.
export function screenOf(host,p){const st=states.get(host);return st?.proj&&p?st.proj.xy(p):null;}
function greenPointAt(state,marker,x,y) {
  const {canvas,options,proj}=state;
  if(x<0 || y<0 || x>canvas.clientWidth || y>canvas.clientHeight)return null;
  const point=proj.point(x,y);
  if(marker==='ball' && options.greenEditor.allowFringe)return point;
  return onGreen(options.hole,point)?point:null;
}
// Use the rendered orientation, so keyboard arrows follow the visible green.
export function nudgeGreenMarker(host,key) {
  const state=states.get(host), editor=state?.options.greenEditor;
  const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[key];
  if(!direction || !state?.proj || !editor?.active || !editor.onMove)return false;
  const {hole,pin}=state.options;
  const origin=(editor.active==='ball'?editor.ball:pin)||HOLES[hole].green;
  const xy=state.proj.xy(origin), step=state.proj.xScale*.3048;
  const point=greenPointAt(state,editor.active,xy.x+direction[0]*step,xy.y+direction[1]*step);
  if(point)editor.onMove(editor.active,point,true);
  return true;
}

// Crisp close-up green surface polish layered over the painted Plan atlas when zoomed tight onto the green.
function drawGreenTurfDetail(ctx, h, proj) {
  if (!h?.rings?.green?.length) return;
  const trace = ring => {
    ctx.beginPath();
    ring.forEach(([x, y], i) => { const p = proj.xy({x, y}); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    ctx.closePath();
  };
  ctx.save();
  ctx.lineJoin = 'round';
  for (const ring of h.rings.green) {
    if (ring.length < 3) continue;
    const pts = ring.map(([x, y]) => proj.xy({x, y}));
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    // Multi-ring soft collar
    trace(ring);
    ctx.strokeStyle = 'rgba(139, 170, 77, 0.36)'; ctx.lineWidth = Math.max(6, proj.xScale * 2.2); ctx.stroke();
    ctx.strokeStyle = 'rgba(72, 102, 46, 0.58)'; ctx.lineWidth = Math.max(3, proj.xScale * 0.85); ctx.stroke();
    // Sunlit velvet green fill
    const grad = ctx.createLinearGradient(minX, maxY, maxX, minY);
    grad.addColorStop(0, '#6ea147');
    grad.addColorStop(0.55, '#89b859');
    grad.addColorStop(1, '#a0c869');
    ctx.fillStyle = grad;
    ctx.fill();
    // Fine mowed cross-hatch stripes
    ctx.save();
    ctx.clip();
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const span = Math.hypot(maxX - minX, maxY - minY) + 24;
    const band = Math.max(6, proj.xScale * 2.4);
    ctx.translate(cx, cy);
    ctx.rotate(-0.42);
    ctx.fillStyle = 'rgba(255, 254, 224, 0.08)';
    for (let x = -span; x < span; x += band * 2) ctx.fillRect(x, -span, band, span * 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = 'rgba(255, 254, 224, 0.055)';
    for (let x = -span; x < span; x += band * 2) ctx.fillRect(x, -span, band, span * 2);
    ctx.restore();
    trace(ring);
    ctx.strokeStyle = 'rgba(58, 84, 38, 0.55)'; ctx.lineWidth = 1.25; ctx.stroke();
  }
  // Crisp shaded bunker lips around the green
  for (const ring of h.rings.sand || []) {
    if (ring.length < 3) continue;
    trace(ring);
    ctx.fillStyle = '#e7ca91';
    ctx.fill();
    ctx.strokeStyle = 'rgba(116, 86, 44, 0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(92, 62, 26, 0.34)'; ctx.lineWidth = Math.max(3, proj.xScale * 0.9);
    ctx.translate(0, 1.8);
    trace(ring);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
function drawFlatDistanceRings(ctx, P, proj, unit = 'yd', showLabels = true) {
  const rings = unit === 'm' ? [[3, '3 m'], [6, '6 m'], [9, '9 m']] : [[3.048, '10 ft'], [6.096, '20 ft'], [9.144, '30 ft']];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 11px ' + MAP_FONT;
  for (const [metres, label] of rings) {
    const r = metres * proj.xScale;
    if (!Number.isFinite(r) || r < 18 || r > 220) continue;
    ctx.beginPath();
    ctx.arc(P.x, P.y, r, 0, TAU);
    ctx.strokeStyle = 'rgba(243, 240, 230, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([3, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!showLabels) continue;
    const ly = P.y + r;
    ctx.fillStyle = 'rgba(10, 17, 15, 0.72)';
    ctx.beginPath();
    ctx.roundRect?.(P.x - 18, ly - 8, 36, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#e4e7df';
    ctx.fillText(label, P.x, ly + 0.5);
  }
  ctx.restore();
}
// Pick the nearest free centre in CSS pixels. A legal position can be
// bounded by a marker, a previous label, the preferred point or a map edge.
function puttBadgePosition(x,y,w,h,layout) {
  const {width,height,blocked}=layout, dx=w/2+4, dy=h/2+4;
  if(width<2*dx||height<2*dy)return null;
  const xs=[x,dx,width-dx],ys=[y,dy,height-dy];
  for(const b of blocked){xs.push(b.l-dx,b.r+dx);ys.push(b.t-dy,b.b+dy)}
  let best=null, cost=Infinity;
  for(const a of xs)for(const b of ys){
    const cx=clamp(a,dx,width-dx),cy=clamp(b,dy,height-dy);
    const d=(cx-x)**2+(cy-y)**2;
    if(d>=cost||blocked.some(r=>cx+dx>r.l+.001&&cx-dx<r.r-.001&&cy+dy>r.t&&cy-dy<r.b))continue;
    best={x:cx,y:cy};cost=d;
  }
  if(best)blocked.push({l:best.x-w/2,r:best.x+w/2,t:best.y-h/2,b:best.y+h/2});
  return best;
}
function drawPuttBadge(ctx, layout, x, y, text, {bg = 'rgba(13, 22, 19, 0.9)', border = 'rgba(169, 200, 255, 0.7)', fg = '#f3f0e6'} = {}) {
  ctx.save();
  ctx.font = '700 12px ' + MAP_FONT;
  const padX = 7, w = ctx.measureText(text).width + padX * 2, h = 21;
  const centre=puttBadgePosition(x,y,w,h,layout);
  if(!centre){ctx.restore();return}
  x=centre.x;y=centre.y;
  const bx = x - w / 2, by = y - h / 2;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect?.(bx, by, w, h, 999);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}
function fmtPuttDist(ft, unit = 'yd') {
  if (!Number.isFinite(ft)) return '';
  if (ft <= 2) return 'Tap-in';
  if (unit === 'm') return (Math.round(ft * 0.3048 * 2) / 2) + ' m';
  return Math.round(ft) + ' ft';
}

function drawPuttingGreen(ctx,state,proj,h) {
  const {greenEditor:editor,pin,unit = 'yd'}=state.options;
  const drag=state.greenDrag;
  const ball=drag?.marker==='ball' ? drag.point : editor.ball;
  const flagPoint=drag?.marker==='pin' ? drag.point : pin;
  const cup=proj.xy(valid(flagPoint)?flagPoint:h.green), start=valid(ball)?proj.xy(ball):null;
  const putts = Number.isInteger(editor.putts) ? editor.putts : null;
  const trail = Array.isArray(editor.puttDistancesFt) ? editor.puttDistancesFt : null;
  const geomFt = valid(ball) ? Math.max(1, Math.round(distanceYards(h.number, ball, valid(flagPoint) ? flagPoint : h.green) * 3)) : null;
  const firstFt = Number.isFinite(editor.firstPuttFt) ? editor.firstPuttFt : Number.isFinite(trail?.[0]) ? trail[0] : geomFt;
  const leaveFt = putts >= 2 && Number.isFinite(trail?.[1]) ? trail[1] : null;
  const firstLabel = editor.firstPuttFt != null ? fmtPuttDist(editor.firstPuttFt, unit)
    : trail?.[0] != null && editor.presetPuttLength ? editor.presetPuttLength(trail[0], unit)
    : firstFt ? '≈' + fmtPuttDist(firstFt, unit) : '';

  const layout={width:state.canvas.clientWidth,height:state.canvas.clientHeight,
    blocked:[{l:cup.x-17,r:cup.x+18,t:cup.y-28,b:cup.y+17}]};
  const reserve=(p,r)=>layout.blocked.push({l:p.x-r,r:p.x+r,t:p.y-r,b:p.y+r});
  if(start)reserve(start,17);
  drawFlatDistanceRings(ctx, cup, proj, unit, !start);

  if (start) {
    const dx = cup.x - start.x, dy = cup.y - start.y, distPx = Math.hypot(dx, dy);
    const hasSecond = leaveFt != null && distPx >= 36;
    if (hasSecond) {
      const fracFromCup = clamp((leaveFt || 1.5) / Math.max(firstFt || 18, 6), 0.22, 0.54);
      const t = 1 - fracFromCup;
      const nx = distPx > 1 ? -dy / distPx : 0, ny = distPx > 1 ? dx / distPx : 0;
      const curve = Math.min(10, distPx * 0.08);
      const midPt = {x: start.x + dx * t + nx * curve * 0.55, y: start.y + dy * t + ny * curve * 0.55};
      // Putt 1 glowing cyan-white dashed arc
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.quadraticCurveTo((start.x + midPt.x) / 2 + nx * curve, (start.y + midPt.y) / 2 + ny * curve, midPt.x, midPt.y);
      ctx.strokeStyle = 'rgba(10, 17, 15, 0.65)'; ctx.lineWidth = 4.6; ctx.stroke();
      ctx.strokeStyle = '#9fd8ff'; ctx.lineWidth = 2.4; ctx.setLineDash([5, 4]); ctx.stroke();
      ctx.setLineDash([]);
      // Putt 2 warm gold leave path
      ctx.beginPath();
      ctx.moveTo(midPt.x, midPt.y);
      ctx.lineTo(cup.x, cup.y);
      ctx.strokeStyle = 'rgba(10, 17, 15, 0.65)'; ctx.lineWidth = 4.4; ctx.stroke();
      ctx.strokeStyle = '#f5c84c'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.restore();
      // Numbered Ball 2 disc
      circle(ctx, midPt, 8.5, '#f3f0e6', '#0a110f', 1.8);
      ctx.save();
      ctx.font = '700 10px ' + MAP_FONT; ctx.fillStyle = '#0a110f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('2', midPt.x, midPt.y + 0.5);
      ctx.restore();
      reserve(midPt,10);
      if (firstFt) drawPuttBadge(ctx,layout, (start.x + midPt.x) / 2 + nx * (curve + 14), (start.y + midPt.y) / 2 + ny * (curve + 14), firstLabel);
      if (leaveFt) drawPuttBadge(ctx,layout, (midPt.x + cup.x) / 2 - nx * 16, (midPt.y + cup.y) / 2 - ny * 16, editor.presetPuttLength?.(leaveFt, unit, 1) || fmtPuttDist(leaveFt, unit), {bg: 'rgba(34, 28, 10, 0.92)', border: '#f5c84c', fg: '#fff3c9'});
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(cup.x, cup.y);
      ctx.strokeStyle = 'rgba(10, 17, 15, 0.65)'; ctx.lineWidth = 4.4; ctx.stroke();
      ctx.strokeStyle = putts === 1 ? '#f5c84c' : '#9fd8ff'; ctx.lineWidth = 2.4; ctx.setLineDash([5, 4]); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      if (firstFt && (distPx >= 26 || trail?.[0]!=null || editor.firstPuttFt!=null)) {
        drawPuttBadge(ctx,layout, (start.x + cup.x) / 2, (start.y + cup.y) / 2 - 14, firstLabel,
          putts === 1 ? {bg: 'rgba(34, 28, 10, 0.92)', border: '#f5c84c', fg: '#fff3c9'} : {});
      }
    }
  }
  const marker=drag?.marker||editor.active;
  const active=marker==='pin'?cup:marker==='ball'?start:null;
  if(active)circle(ctx,active,15,'rgba(245, 200, 76, 0.22)','#f5c84c',2);
  circle(ctx,cup,11,'rgba(245, 200, 76, 0.14)','rgba(245, 200, 76, 0.72)',1.5);
  flag(ctx,cup,false,valid(flagPoint)?PAL.flag.clothSet:null);
  if (putts != null && putts >= 1 && start) {
    drawPuttBadge(ctx,layout, Math.min(state.canvas.clientWidth - 36, cup.x + 36), Math.max(18, cup.y - 6), '✓ Holed', {bg: 'rgba(20, 42, 31, 0.92)', border: '#e4c780', fg: '#fff3c9'});
  }
  if (start) {
    circle(ctx, start, 9.5, '#ffffff', '#0a110f', 2);
    ctx.save();
    ctx.font = '700 11px ' + MAP_FONT; ctx.fillStyle = '#0a110f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('1', start.x, start.y + 0.5);
    ctx.restore();
  }
}

function startGreenMove(state,e,canvasPoint) {
  const {options:o,canvas}=state, editor=o.greenEditor;
  if(state.greenDrag){state.greenDrag.cancel();return;}
  if(!editor.active || !editor.onMove || !state.proj || e.isPrimary===false || e.button!==0)return;
  const first=canvasPoint(e), flag=o.pin||HOLES[o.hole].green;
  const cup=state.proj.xy(flag);
  const onCloth=first.x>=cup.x-4 && first.x<=cup.x+18 && first.y>=cup.y-28 && first.y<cup.y-9;
  let marker=editor.active;
  if(editor.allowFringe) {
    // At a shared base the selected marker wins. The cloth can still move the flag.
    const ball=valid(editor.ball)?state.proj.xy(editor.ball):null;
    const ballDistance=ball?Math.hypot(first.x-ball.x,first.y-ball.y):Infinity;
    const pinDistance=onCloth?0:Math.hypot(first.x-cup.x,first.y-cup.y);
    if(Math.min(pinDistance,ballDistance)<=18 && pinDistance!==ballDistance)marker=pinDistance<ballDistance?'pin':'ball';
  }
  const original=marker==='ball' ? editor.ball : flag;
  const mark=valid(original)?state.proj.xy(original):null;
  // A finger grabbing the flag cloth moves its base by the same displacement.
  const grabbed=mark && (Math.hypot(first.x-mark.x,first.y-mark.y)<=(editor.allowFringe?18:8) ||
    (marker==='pin' && first.x>=mark.x-4 && first.x<=mark.x+18 && first.y>=mark.y-28 && first.y<mark.y));
  function pointAt(event){
    const hit=canvasPoint(event);
    if(grabbed && Math.hypot(hit.x-first.x,hit.y-first.y)<2) {
      return (marker==='ball' && editor.allowFringe) || onGreen(o.hole,original) ? original : null;
    }
    if(hit.x<0 || hit.y<0 || hit.x>canvas.clientWidth || hit.y>canvas.clientHeight)return null;
    return greenPointAt(state,marker,hit.x+(grabbed?mark.x-first.x:0),hit.y+(grabbed?mark.y-first.y:0));
  }
  const point=pointAt(e);
  if(!point)return;
  const drag={marker,point,selected:editor.active,cancel:()=>finish(null)};
  state.greenDrag=drag;
  function move(event){
    if(event.pointerId!==e.pointerId)return;
    const next=pointAt(event);
    if(next){drag.point=next;draw(state);}
  }
  function finish(event){
    if(event && event.pointerId!==e.pointerId)return;
    const next=event?.type==='pointerup'?pointAt(event):null;
    canvas.removeEventListener('pointermove',move);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.removeEventListener(type,finish);
    state.greenDrag=null;
    if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(next && state.host.isConnected && state.options.greenEditor?.active===drag.selected) {
      state.options.greenEditor.onMove?.(marker,next,true);
    }
    if(state.host.isConnected)draw(state);
  }
  canvas.setPointerCapture?.(e.pointerId);
  canvas.addEventListener('pointermove',move);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,finish);
  draw(state);
}

export function zoomView(host){return {...(states.get(host)?.view||{k:1,x:0,y:0})};}
export function resetZoom(host,ms=0){
  const st=states.get(host);if(!st||!(st.view?.k>1))return;
  cancelAnimationFrame(st.anim);
  if(!ms||!st.host.isConnected){setView(st,1,0,0);return;}
  const from={...st.view},t0=performance.now();
  const step=now=>{const f=Math.min(1,(now-t0)/ms),e=1-(1-f)**3;
    if(f>=1){setView(st,1,0,0);return;}
    setView(st,from.k+(1-from.k)*e,from.x*(1-e),from.y*(1-e),true);st.anim=requestAnimationFrame(step);};
  st.anim=requestAnimationFrame(step);
}
// Release 39.9.27: frame the shot in play. The given course points are fitted inside the free part of the map.
// Quiet: the caller redraws its own chrome. Returns true when the map ends up zoomed.
export function frameView(host,points,inset={}){
  const st=states.get(host);if(!st||!zoomOn(st)||!st.proj)return false;
  const v=st.view||{k:1,x:0,y:0},r=host.getBoundingClientRect();
  const base=points.filter(valid).map(p=>{const q=st.proj.xy(p);return {x:(q.x-v.x)/v.k,y:(q.y-v.y)/v.k};}).filter(valid);
  if(base.length<2)return false;
  const xs=base.map(p=>p.x),ys=base.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const L=inset.left??24,R=r.width-(inset.right??24),T=inset.top??24,B=r.height-(inset.bottom??24);
  if(R-L<40||B-T<40)return false;
  const k=clamp(Math.min((R-L)/Math.max(1,x1-x0),(B-T)/Math.max(1,y1-y0)),1,maxZoom(st.options));
  cancelAnimationFrame(st.anim);
  setView(st,k,(L+R)/2-(x0+x1)/2*k,(T+B)/2-(y0+y1)/2*k,true);
  st.zoomShown=st.view.k>1;
  return st.view.k>1;
}
export function zoomBy(host,factor,at){
  const st=states.get(host);if(!st||!zoomOn(st))return;
  const r=host.getBoundingClientRect(),v=st.view||{k:1,x:0,y:0},m=at||{x:r.width/2,y:r.height/2};
  const k=clamp(v.k*factor,1,maxZoom(st.options)),bx=(m.x-v.x)/v.k,by=(m.y-v.y)/v.k;
  setView(st,k,m.x-bx*k,m.y-by*k);
}

// Keep the target draggable and the separate clear action reachable by touch and keyboard.
function positionTargetClear(state, projected, frame, layout, tags) {
  if (!valid(projected)) { if(state.targetClear)state.targetClear.hidden=true;return; }
  const {left,top,right,bottom}=frame, size=TAP, gap=27;
  const byTarget=projected.x>=left&&projected.x<=right&&projected.y>=top&&projected.y<=bottom;
  const around=[[projected.x+gap,projected.y-size/2],[projected.x-gap-size,projected.y-size/2],
    [projected.x-size/2,projected.y+gap],[projected.x-size/2,projected.y-gap-size]];
  const corners=[[left,top],[right-size,top],[left,bottom-size],[right-size,bottom-size]];
  const candidates=byTarget ? [...around,...corners] : corners;
  const fits=([x,y])=>x>=left&&x+size<=right&&y>=top&&y+size<=bottom&&
    !layout.occupied.some(b=>x+size>b.left&&x<b.right&&y+size>b.top&&y<b.bottom);
  // The target ring is a separate hit area; overlap with its box is only safe on the outer edge.
  const [x,y]=candidates.find(fits) || corners[0];
  if (!state.targetClear) {
    const button=document.createElement('button');
    button.type='button';button.className='planner-target-clear';
    button.setAttribute('aria-label','Clear target');button.title='Clear target';
    const mark=document.createElement('span');mark.setAttribute('aria-hidden','true');mark.textContent='×';button.append(mark);
    button.onclick=()=>{
      if (state.options.onTargetClear) {
        const focused=document.activeElement===button;
        state.options.onTargetClear();
        if (focused) {state.canvas.tabIndex=0;state.canvas.focus({preventScroll:true});}
      }
    };
    state.host.append(button);state.targetClear=button;
  }
  const button=state.targetClear;
  button.style.left=x+'px';button.style.top=y+'px';
  button.setAttribute('aria-description',tags.filter(Boolean).map(tag=>tag.num+' '+(state.options.unit==='m'?'m':'yd')+' '+tag.sub).join(', '));
  button.hidden=false;
  layout.occupied.push({left:x,top:y,right:x+size,bottom:y+size});
}
// Water buttons follow only labels that survived the collision and priority pass.
function syncWaterEntries(state, labels, occupied = []) {
  const buttons = state.waterEntries;
  for (const [key, button] of buttons) {
    if (!labels.has(key)) { button.remove(); buttons.delete(key); }
  }
  for (const [key, detail] of labels) {
    let button = buttons.get(key);
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'water-map-entry';
      button.setAttribute('aria-haspopup', 'dialog');
      button.onclick = event => {
        event.stopPropagation();
        if (event.detail && (state.pinch || performance.now() < state.noClickUntil)) return;
        state.options.onWater?.(button.waterInfo, button);
      };
      buttons.set(key, button);
      state.host.append(button);
    }
    button.waterInfo = detail;
    const label = detail.lineLabel ? 'Water carry, ' + detail.distance + ' to the far bank on the line to ' + detail.lineLabel :
      'Water, ' + detail.distance + ' to nearest bank';
    button.setAttribute('aria-label', label + '. View distances');
    const box = detail.box;
    const grow = Math.max(0,(TAP-(box.bottom-box.top))/2);
    let top = Math.max(0,box.top-grow), bottom = Math.min(state.canvas.clientHeight,box.bottom+grow);
    for (const obstacle of occupied) {
      if (obstacle.right <= box.left || obstacle.left >= box.right) continue;
      if (obstacle.bottom <= box.top) top = Math.max(top,obstacle.bottom);
      if (obstacle.top >= box.bottom) bottom = Math.min(bottom,obstacle.top);
    }
    button.style.left = box.left+'px'; button.style.top = top+'px';
    button.style.width = (box.right-box.left)+'px'; button.style.height = (bottom-top)+'px';
    button.style.setProperty('--water-underline', (bottom-box.bottom+4)+'px');
  }
}
// Every draw picks its palette, and gives it back when it has finished.
function draw(state) {
  if(!activeStates.has(state))return;
  try { paint(state); } finally { PAL = PHOTO; }
}
function paint(state) {
  const {host,canvas,options}=state;
  // The club button beside the Aim ring is shown again by drawPlanEntry, in this same pass, whenever there is a plan.
  if(state.planEntry)state.planEntry.hidden=true;
  const drag=state.drag;
  const o=drag?.moved ? {...options,shots:(options.shots||[]).map((shot,i)=>i===drag.index ? {...shot,pos:drag.point} : shot)} : options;
  if(state.targetClear && !(o.targetClearButton && o.onTargetClear && valid(o.target)))state.targetClear.hidden=true;
  if (!o.shotClubs && state.shotTags.size) {
    for (const button of state.shotTags.values()) button.remove();
    state.shotTags.clear();
  }
  if(!o.onOpenGreen || o.greenView || o.mode==='recap'){state.greenHit=null;state.greenPoint=null;if(state.greenEntry)state.greenEntry.hidden=true;}
  const rect=host.getBoundingClientRect(),w=rect.width,hgt=rect.height;
  if(state.teeEntry && (!valid(o.teeMarker?.point) || o.greenView || o.mode==='recap' || w<2 || hgt<2))state.teeEntry.hidden=true;
  if (!o.onWater || o.greenView || w<2 || hgt<2) syncWaterEntries(state, new Map());
  if(w<2||hgt<2)return;
  const h=HOLES[o.hole], mode=(o.mode==='3d'&&!h.elevation)?'map':(o.mode||'map'), recap=mode==='recap';
  const dpr=clamp(window.devicePixelRatio||1,1,2.25);
  const targetW=Math.round(w*dpr),targetH=Math.round(hgt*dpr);
  if(canvas.width!==targetW||canvas.height!==targetH){canvas.width=targetW;canvas.height=targetH;}
  const hud=recap?null:host.closest?.('.board')?.querySelector?.('.classic-hud')?.getBoundingClientRect();
  // On phones the bar sits above the canvas. Reserve space only for a bar actually over the map.
  const overlap=hud&&hud.width&&hud.height&&hud.bottom>rect.top+1&&hud.top<rect.bottom;
  const topInset=Math.max(overlap?clamp(hud.bottom-rect.top+5,0,hgt*.6):0,clamp(Number(o.topInset)||0,0,hgt*.3));
  const focus=o.greenView?{a:h.front,b:h.back,minLen:24,fill:.78}:!recap&&valid(o.focus?.a)&&valid(o.focus?.b)?o.focus:!recap?o.selectedFeature?.focus:null;
  // Space kept free at the foot of the map for a card laid over it, so the tee and the ball stay in view.
  // A crop (the green above the Putts sheet) may give the sheet most of the screen.
  const usable=Math.max(o.crop?96:160,hgt-(recap?0:clamp(Number(o.bottomInset)||0,0,hgt*(o.crop?.8:.45))));
  let proj=projection(h,w,usable,mode,topInset,focus,!!o.focusPlan);
  const overlay=recap?null:host.closest?.('.map-wrap');
  const distanceDock = overlay?.querySelector('#focusDistanceDock:not([hidden])');
  for (const control of [overlay?.querySelector('.map-switch'), distanceDock]) {
    const box = control?.getBoundingClientRect();
    if (!box?.width) continue;
    const pin=proj.xy(valid(o.pin)?o.pin:h.green);
    const hidesPin=rect.left+pin.x+18>box.left && rect.left+pin.x-6<box.right &&
      rect.top+pin.y+5>box.top && rect.top+pin.y-30<box.bottom;
    if(hidesPin)proj=projection(h,w,usable,mode,clamp(box.bottom-rect.top+5,topInset,hgt*.6),focus,!!o.focusPlan);
  }
  const terrainFrame=state.terrain?.frame(o,w,hgt,Math.max(24,topInset),Math.min(hgt-60,hgt-usable+18));
  if(terrainFrame) proj=terrainFrame.projection;
  state.frame={top:topInset,bottom:usable};
  if(zoomOn(state)&&state.view?.k>1)proj=zoomedProjection(proj,state.view);
  const ctx=canvas.getContext('2d');
  // Daylight on the Plan, the old colours over the photo and the terrain. The hand-painted plates of holes 1, 2 and 9
  // are dark pictures, so they are kept for the dark look only: in daylight those holes are drawn from their outlines.
  // Release 3: the phone's look (Sun or Dusk) on the hole screen and its sheets, read once per draw. In Dusk the
  // painted plates of holes 1, 2 and 9 return; until a plate has loaded, the Dusk plan is drawn from the outlines.
  const look=currentLook();
  const usePlanAtlas = mode !== '3d' && !(mode === 'satellite' && state.sat) && !!state.planAtlas && !!state.base;
  PAL=paletteFor(mode,{terrain:!!terrainFrame,photo:(mode==='satellite'&&!!state.sat)||(usePlanAtlas&&look!=='dusk'),look});
  if(host.dataset.surface!==surfaceName(PAL))host.dataset.surface=surfaceName(PAL);
  const useIllustratedPlate = ILLUSTRATED_PLATES.has(o.hole) && (!PAL.base || PAL === DUSK);
  state.proj=proj;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,hgt);ctx.fillStyle=terrainFrame?'#e4e8da':PAL.ground;ctx.fillRect(0,0,w,hgt);
  if(terrainFrame)terrainFrame.paint(ctx,state.view);
  else if(usePlanAtlas){
    ctx.fillStyle=typeof ctx.createPattern==='function'?parklandPattern(ctx):'#476148';
    ctx.fillRect(0,0,w,hgt);
    if(state.outside)flatImage(ctx,state.outside,state.planAtlas.outsideBounds,proj);
    flatImage(ctx,state.base,state.planAtlas.bounds,proj);
    if(o.greenView)drawGreenTurfDetail(ctx,h,proj);
  }
  else if(useIllustratedPlate&&state.base&&h.bounds){if(mode==='3d'){terrainImage(ctx,state.base,h.bounds,proj,w,hgt);drawTerrainTrees(ctx,h,proj,w,hgt);}else flatImage(ctx,state.base,h.bounds,proj);}
  else if(!(mode==='satellite'&&state.sat)){if(PAL.base)drawDayPlan(ctx,h,proj,w,hgt,recap);else drawOutlines(ctx,h,proj,w,hgt,recap);if(o.greenView)drawGreenTurfDetail(ctx,h,proj);}
  if(mode==='satellite'&&state.sat)flatImage(ctx,state.sat.image,state.sat.bounds,proj);
  if(o.greenView && o.greenEditor) {
    drawPuttingGreen(ctx,state,proj,h);
    state.closeBox=null;state.markers=[];
    setCourseCredit(state,mode);
    return;
  }
  // The green close up, for setting today's pin: its front, centre and back, the line through them, and the flag to drag.
  if(o.greenView){
    const reducedMotion = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const layout={width:w,height:hgt,occupied:[]}, F=proj.xy(h.front), B=proj.xy(h.back), C=proj.xy(h.green), P=proj.xy(valid(o.pin)?o.pin:h.green), tags=o.greenTags||{};
    const pillAvoid = [{left:P.x-26,top:P.y-46,right:P.x+28,bottom:P.y+26}];
    for (const [anchor, text, gap] of [[B,tags.back,26],[C,tags.centre,40],[F,tags.front,26]]) {
      if (!text) continue;
      pillAvoid.push({left:anchor.x-gap-82,top:anchor.y-15,right:anchor.x-gap+8,bottom:anchor.y+15});
    }
    if (o.greenSlope) {
      drawGreenSlope(ctx, h, proj, o.greenSlope, performance.now(), reducedMotion, pillAvoid, isLightPlan(PAL));
      if (!reducedMotion && !state.slopeRaf && host.isConnected) {
        state.slopeRaf = requestAnimationFrame(() => {
          state.slopeRaf = 0;
          if (host.isConnected && state.options?.greenView && state.options?.greenSlope) draw(state);
        });
      }
    } else if (state.slopeRaf) {
      cancelAnimationFrame(state.slopeRaf);
      state.slopeRaf = 0;
    }
    if (!o.greenSlope) drawFlatDistanceRings(ctx, P, proj, o.unit || 'yd');
    const arcs=drawGreenArcs(ctx,h,proj,o.greenRanges || o.greenCarries,o.greenRanges ? h.green : valid(o.pin)?o.pin:h.green,layout);
    const ux=B.x-F.x, uy=B.y-F.y, len=Math.hypot(ux,uy)||1;
    strokeLine(ctx,[{x:F.x-ux/len*12,y:F.y-uy/len*12},{x:B.x+ux/len*12,y:B.y+uy/len*12}],{dash:[3,4],width:1.4,colour:'rgba(243,240,230,0.45)'});
    circle(ctx,C,4,null,PAL.greenCentre,1.5);
    layout.occupied.push({left:P.x-26,top:P.y-48,right:P.x+30,bottom:P.y+26});
    const yardages=[];
    for(const [anchor,text,gap] of [[B,tags.back,26],[C,tags.centre,40],[F,tags.front,26]]){
      if(!text)continue;
      const box=fitLabel(ctx,layout,anchor,text,'tee',-1,gap,0);
      if(box){yardages.push({anchor,text,box});pillAvoid.push(box);}
    }
    if(o.greenApproachZones)drawApproachZones2D(ctx,h,proj,o.greenApproachZones,pillAvoid,isLightPlan(PAL));
    if(o.zones)drawZones(ctx,proj,o.zones,layout);
    for(const {landing:p} of arcs)if(p)layout.occupied.push({left:p.x-6,top:p.y-6,right:p.x+6,bottom:p.y+6});
    ctx.save();ctx.font=PAL.plate.font;
    for(const {anchor,name} of arcs){
      if(name && ctx.measureText(name).width+18<w*.42)drawLabel(ctx,layout,anchor,name,'tee',1,6);
    }
    ctx.restore();
    for(const {anchor,text,box} of yardages)paintLabel(ctx,layout,anchor,text,'tee',box);
    circle(ctx,P,20,'rgba(245, 200, 76, 0.16)','#f5c84c',2.2);
    flag(ctx,P,false);
    state.proj=proj;state.closeBox=null;state.markers=[];state.credit.hidden=true;
    return;
  }
  const landing=state.landingDrag?.point ? state.landingDrag : null;
  const records=(o.shots||[]).filter(s=>valid(s.pos||s.point||s)).map((s,i,list)=>{
    if(!landing)return s;
    if(s.id===landing.shotId)return {...s,end:landing.point};
    const start=previewShotStart(s,list[i-1],landing);
    if(start===landing.point)return {...s,pos:start};
    return s;
  });
  const shots=records.map(s=>s.pos||s.point||s);const pos=valid(o.position) && (!terrainFrame || valid(proj.xy(o.position)))?o.position:null;const end=valid(o.puttStart)?recordedPuttStart(o.hole,o.puttStart):null;const unit=o.unit==='m'?'m':'yd';
  const fmt=(a,b)=>Math.round(distanceYards(o.hole,a,b)*(unit==='m'?METRES_PER_YARD:1))+' '+unit;
  const screen=shots.map((p,i)=>({...proj.xy(p),shotId:records[i].id,draggableLanding:records[i].draggableLanding}));
  const endpoints=records.map((shot,i)=>{
    const implied=o.shotClubs && records[i+1]?.drop ? null : shots[i+1]||end;
    return mappedFinish(shot,implied);
  });
  const preview=valid(o.liveShotPosition)?o.liveShotPosition:null;
  const openId=openLandingId(o.hole,o.shots);
  const markers=o.shotClubs ? shotLandingPoints(records,preview,end,o.hole).map((p,i)=>({...proj.xy(p),shotId:records[i].id,
    draggableLanding:records[i].draggableLanding,openLanding:!!openId && records[i].id===openId})) : screen;
  const last=shots.at(-1),live=endpoints.at(-1)||preview,finish=proj.xy(valid(o.pin)?o.pin:h.green);
  // A numbered landing on the green represents the ball that starts putting.
  const greenLandingMarker = o.shotClubs && onGreen(o.hole,endpoints.at(-1));
  const ballAtTee = pos && valid(o.teeMarker?.point) && distanceYards(o.hole,pos,o.teeMarker.point)<1;
  const showLiveBall = pos && !ballAtTee && !recap && o.ball !== 'none' &&
    !((end || greenLandingMarker) && onGreen(o.hole,pos));
  // Zoomed in, labels keep to the map he can see: none under the cards at the foot.
  const layout={focusPlan:o.focusPlan,width:w,height:state.view?.k>1&&zoomOn(state)?usable:hgt,occupied:[],queue:recap?null:[],max:recap?99:4,shown:0,drawn:[],prio:5};
  const pill=overlay?.querySelector('.whole-pill:not([hidden])')?.getBoundingClientRect();
  if(pill?.width)layout.occupied.push({left:pill.left-rect.left-4,top:pill.top-rect.top-4,right:pill.right-rect.left+4,bottom:pill.bottom-rect.top+4});
  // Labels keep clear of the credit's painted plate (its words), not of the taller tap area round it.
  const creditBox=(state.host.querySelector('.course-map-credit > span') || state.host.querySelector('.course-map-credit'))?.getBoundingClientRect();
  if(creditBox?.width && creditBox.height)layout.occupied.push({left:creditBox.left-rect.left-4,top:creditBox.top-rect.top-2,right:creditBox.right-rect.left+4,bottom:creditBox.bottom-rect.top+6});
  if(!recap){
    if(overlap)layout.occupied.push({left:hud.left-rect.left,top:hud.top-rect.top,right:hud.right-rect.left,bottom:hud.bottom-rect.top});
    if(o.shotClubs || (o.compactTargetTags && valid(o.target))){
      for(const card of overlay?.querySelectorAll('.map-cards > :not([hidden])')||[]){
        const r=card.getBoundingClientRect();
        if(r.width && r.height)layout.occupied.push({left:r.left-rect.left,top:r.top-rect.top,right:r.right-rect.left,bottom:r.bottom-rect.top});
      }
    }
    layout.occupied.push({left:finish.x-5,top:finish.y-27,right:finish.x+17,bottom:finish.y+5});
    for(const p of (pos?[...markers,proj.xy(pos)]:markers)){
      layout.occupied.push({left:p.x-12,top:p.y-12,right:p.x+12,bottom:p.y+12});
    }
    if (layout.focusPlan) {
      // Keep callouts off the actual putting surface, including its front and back edges.
      for (const ring of h.rings?.green || []) {
        const points = ring.map(([x,y]) => proj.xy({x,y})).filter(valid);
        if (!points.length) continue;
        const xs = points.map(p=>p.x), ys = points.map(p=>p.y);
        layout.occupied.push({left:Math.min(...xs), top:Math.min(...ys), right:Math.max(...xs), bottom:Math.max(...ys)});
      }
      const weather = overlay?.querySelector('#focusWeather:not([hidden])');
      const spread = overlay?.querySelector('.ts-pattern-caption');
      for (const element of [weather?.querySelector('summary'), weather?.open && weather.querySelector('#hudConditions'), spread, distanceDock]) {
        const r = element && element.getBoundingClientRect();
        if (r?.width && r.height) layout.occupied.push({left:r.left-rect.left, top:r.top-rect.top, right:r.right-rect.left, bottom:r.bottom-rect.top});
      }
    }
    for(const control of overlay?.querySelectorAll('button:not(.shot-map-tag):not(.water-map-entry):not(.green-map-entry):not(.tee-map-entry):not(.plan-map-entry):not(.planner-target-clear), .map-position, .map-switch')||[]){
      if (control.closest('#focusWeather')) continue;
      const r=control.getBoundingClientRect();
      if(r.width&&r.height)layout.occupied.push({left:r.left-rect.left,top:r.top-rect.top,right:r.right-rect.left,bottom:r.bottom-rect.top});
    }
  }
  state.landingPin={screen:finish,point:valid(o.pin)?o.pin:h.green,drawnFlag:true};
  // Reserve the aim before placing the tappable Green caption or the other labels.
  if (!recap && !o.plan && o.caddie?.ring !== false && valid(o.caddie?.centre)) {
    const aim = proj.xy(o.caddie.centre);
    layout.occupied.push({left:aim.x-20, top:aim.y-20, right:aim.x+20, bottom:aim.y+20});
  }
  if(!recap)drawTeeEntry(state,layout,proj);
  if(!recap)drawGreenEntry(state,ctx,layout,finish);
  if(!recap){layout.prio=2.5;drawBoundaries(ctx,h,proj,o,layout);layout.prio=4;drawRings(ctx,h,proj,o,layout);}
  state.markers=markers;
  for(let i=0;i<shots.length;i++){
    if (records[i].drop && i > 0 && valid(endpoints[i - 1])) {
      const fromPen = proj.xy(endpoints[i - 1]);
      if (valid(fromPen) && valid(screen[i]) && Math.hypot(fromPen.x - screen[i].x, fromPen.y - screen[i].y) > 4) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fromPen.x, fromPen.y);
        ctx.lineTo(screen[i].x, screen[i].y);
        ctx.strokeStyle = PAL.drop.lineUnder;
        ctx.lineWidth = 4;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.strokeStyle = PAL.drop.line;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();
      }
    }
    if(o.shotClubs && i===0)circle(ctx,screen[i],3,PAL.shotDot,PAL.shotDotEdge,1);
    const target=endpoints[i];
    if(!target)continue;
    const p=proj.xy(target);
    trackLine(ctx,screen[i],p,true,o.selectedShotId===records[i].id && !!records[i].id);
    if(!o.shotClubs && mappedFinish(records[i]))circle(ctx,p,recap?2.7:3.5,PAL.shotDot,PAL.shotDotEdge,1);
  }
  if(last&&live&&!endpoints.at(-1)&&distanceYards(o.hole,last,live)>1)trackLine(ctx,screen.at(-1),proj.xy(live));
  // Release 2: the provisional ball (item 10) and any Rule 18.3c continued strokes, from recap().provisional.
  // Never counted: drawn apart from counted shots in a lighter dashed tracked colour.
  const provList = !o.editingLanding ? (Array.isArray(o.provisional?.shots) ? o.provisional.shots : o.provisional?.shot ? [o.provisional.shot] : []).filter(s => valid(s?.pos)) : [];
  if (provList.length) {
    let lastAnchor = null;
    for (let i = 0; i < provList.length; i++) {
      const ps = provList[i], from = proj.xy(ps.pos), finishedAt = ps.finish ?? ps.end;
      const to = valid(finishedAt) ? proj.xy(finishedAt) : null;
      if (valid(from)) lastAnchor = from;
      if (valid(from) && valid(to) && Math.hypot(to.x - from.x, to.y - from.y) > 4) {
        ctx.save();ctx.lineCap = 'round';ctx.setLineDash([9, 8]);
        ctx.beginPath();ctx.moveTo(from.x, from.y);ctx.lineTo(to.x, to.y);
        ctx.strokeStyle = PAL.track.under;ctx.lineWidth = 4.4;ctx.stroke();
        // Lighter than a counted shot (J12-5), in the same tracked colour.
        ctx.globalAlpha = .62;ctx.strokeStyle = PAL.track.over;ctx.lineWidth = 3;ctx.stroke();ctx.restore();
        circle(ctx, to, 6.5, PAL.shotDot, PAL.shotDotEdge, 2);
        lastAnchor = to;
      } else if (i > 0 && valid(from)) {
        circle(ctx, from, 5.5, PAL.shotDot, PAL.shotDotEdge, 1.8);
      }
    }
    // The plate goes on the side away from the counted ball; with no finish it sits above the spot it was played from.
    const counted = valid(live) ? proj.xy(live) : null;
    const lastPs = provList.at(-1), hasFinish = valid(lastPs?.finish ?? lastPs?.end) || provList.length > 1;
    const side = valid(lastAnchor) && valid(counted) && lastAnchor.x >= counted.x ? 1 : -1;
    const plateLabel = provList.length > 1 ? 'Provisional (' + provList.length + ') · not counted' : 'Provisional · not counted';
    if (valid(lastAnchor)) { layout.prio = 1.5; drawLabel(ctx, layout, lastAnchor, plateLabel, 'tee', side, 14, hasFinish ? 0 : -52); }
  }
  state.host.dataset.provisional = provList.length ? (o.provisional.status || 'pending') : '';
  if (!recap && o.gainZone && mode !== '3d' && !mode.startsWith('lidar')) drawGainZoneCanvas(ctx, h, proj, o.gainZone);
  if (!recap && o.decadeTee) drawDecadeTee(ctx, h, proj, o.decadeTee, {is3D: mode === '3d' || mode.startsWith('lidar'), day: isLightPlan(PAL)});
  if (!recap && o.decadeApproach) drawDecadeApproach(ctx, h, proj, o.decadeApproach, {is3D: mode === '3d' || mode.startsWith('lidar'), day: isLightPlan(PAL)});
  if (o.shotPattern) drawShotPattern(ctx, h, o.shotPattern, p => proj.xy(p, .12),
    [1,9].includes(o.hole) && mode === 'map' ? c => paintWaterOverlap(c,h,proj) : null);
  const lineStyle=o.line||'solid';
  // A point he has tapped or dragged to: how far to it, and how far it leaves to the centre of the green.
  const mark=!recap&&!o.plan&&valid(o.target)?o.target:null;
  const wetTarget = hasPlayViews(o.hole) && mark && lieAt(o.hole,mark) === 'water';
  state.closeBox=null;
  if(mark){
    const t=proj.xy(mark), from=valid(o.targetFrom)?proj.xy(o.targetFrom):null, tags=(o.targetTags||[]).map(v=>typeof v==='string'?{num:v,sub:''}:v);
    // The ring itself is kept clear, so a callout never sits on the point he is dragging.
    layout.occupied.push({left:t.x-26,top:t.y-26,right:t.x+26,bottom:t.y+26});
    // No stock club reaches the mark: the app says where the ball stops. The line is solid to there and
    // faint beyond it, and the next shot is drawn from there, not from a spot the ball will not reach.
    const stop=from&&o.targetReach&&valid(o.targetReach.point)?proj.xy(o.targetReach.point):null, reach=valid(stop)?stop:null;
    // Too close to the target to draw apart at this zoom: the tag still names the club and its distance.
    const ringed=reach&&Math.hypot(reach.x-t.x,reach.y-t.y)>=16;
    if(ringed)layout.occupied.push({left:reach.x-13,top:reach.y-13,right:reach.x+13,bottom:reach.y+13});
    if(from)strokeLine(ctx,[from,ringed?reach:t],{width:2});
    if(ringed)strokeLine(ctx,[reach,t],{width:1.6,dash:[3,4],colour:PAL.lineFaint});
    strokeLine(ctx,[reach||t,finish],{width:2,dash:[2,6]});
    // Overlay only the gold dashes, so a coincident white target line is visible between them.
    if(o.caddie?.showAimLine && !o.caddie.surfaceAim && valid(o.caddie.from) && valid(o.caddie.centre)){
      ctx.save();ctx.setLineDash([9,7]);
      strokeLine(ctx,[proj.xy(o.caddie.from),proj.xy(o.caddie.centre)],{colour:PAL.aimDash,width:3,under:PAL.aimUnder});
      ctx.restore();
    }
    const frame={left:8,top:topInset+8,right:w-8,bottom:usable-8};
    if(o.targetClearButton && o.onTargetClear) positionTargetClear(state,t,frame,layout,tags);
    if(o.compactTargetTags){
      if(!o.hideTargetDistances){
        drawTargetDistance(ctx,layout,from,t,frame,tags[0],unit,1);
        drawTargetDistance(ctx,layout,reach||t,finish,frame,tags[1],unit,-1);
      }
      const hazard=o.targetHazard;
      if(hazard && valid(hazard.point) && !(wetTarget && hazard.style === 'water')){
        const crossing=proj.xy(hazard.point);
        if(valid(crossing)){layout.prio=2.8;drawLabel(ctx,layout,crossing,hazard.text,hazard.style,1,16);}
      }
    }else{
      const first=from&&tags[0]?drawCallout(ctx,layout,inView(ctx,from,t,frame),tags[0],1,14,typeof o.onTargetClear==='function'):null;
      if(tags[1])drawCallout(ctx,layout,inView(ctx,t,finish,frame),tags[1],1,14,false);
      state.closeBox=first?.close||null;
    }
    if(state.creepAt&&state.view?.k>1)edgeBand(ctx,state.creepAt,frame);
    if (!wetTarget) {
      circle(ctx,t,15,PAL.target.fill,PAL.target.edge,2.2);circle(ctx,t,3,PAL.target.dot);
      ctx.save();ctx.strokeStyle=PAL.target.tick;ctx.lineWidth=2;ctx.beginPath();for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ctx.moveTo(t.x+dx*15,t.y+dy*15);ctx.lineTo(t.x+dx*23,t.y+dy*23);}ctx.stroke();ctx.restore();
    }
    if(reach){
      // A dashed ring where the ball stops, and the club that puts it there.
      if(ringed){
        ctx.save();circle(ctx,reach,8.5,PAL.target.reachFill,PAL.target.reachUnder,4.6);
        ctx.setLineDash([3.6,2.7]);ctx.beginPath();ctx.arc(reach.x,reach.y,8.5,0,TAU);ctx.strokeStyle=PAL.target.reach;ctx.lineWidth=2.2;ctx.stroke();ctx.restore();
      }
      drawReachTag(ctx,layout,reach,o.targetReach.label);
    }
  }
  if(!recap&&!end&&pos&&!o.plan&&!mark&&lineStyle!=='none'&&distanceYards(o.hole,pos,h.green)>5){
    // Hole 12 is a par 3 over water: the line goes straight at the green, never round the lake (39.9).
    const path=(isPar3Trial(o.hole)?[pos,valid(o.pin)?o.pin:h.green]:playPath(o.hole,h,pos,valid(o.pin)?o.pin:h.green)).map(p=>proj.xy(p));path[path.length-1]=finish;
    strokeLine(ctx,path,{width:lineStyle==='dotted'?2:1.8,dash:lineStyle==='dotted'?[2,6]:null});
    if(o.lineTag){
      // The tag sits 62% of the way along the path, as it did on the straight line.
      const segs=path.slice(1).map((q,i)=>Math.hypot(q.x-path[i].x,q.y-path[i].y)),want=segs.reduce((t,v)=>t+v,0)*.62;let at=path[0],run=0;
      for(let i=0;i<segs.length;i++){if(run+segs[i]>=want){const f=(want-run)/(segs[i]||1);at={x:path[i].x+(path[i+1].x-path[i].x)*f,y:path[i].y+(path[i+1].y-path[i].y)*f};break;}run+=segs[i];}
      layout.prio=6;drawLabel(ctx,layout,at,o.lineTag,'tee',1,12);
    }
  }
  if(!recap&&pos){layout.prio=5;if(!mark)drawArcs(ctx,h,proj,o,layout,pos);layout.prio=2;drawPlan(ctx,h,proj,o,layout,pos);}
  if(!recap&&!o.plan){layout.prio=1;drawCaddie(state,ctx,h,proj,o,layout);}
  if (wetTarget) {
    const target = proj.xy(mark), colours = PAL.labels.wetTarget;
    ctx.save();
    ctx.beginPath();
    ctx.lineCap='round';
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      ctx.moveTo(target.x+dx*14,target.y+dy*14);
      ctx.lineTo(target.x+dx*22,target.y+dy*22);
    }
    ctx.strokeStyle=colours.edge;ctx.lineWidth=5;ctx.stroke();
    ctx.strokeStyle=colours.fill;ctx.lineWidth=2.5;ctx.stroke();
    circle(ctx,target,14,PAL.wetDisc,colours.edge,6);
    circle(ctx,target,14,null,colours.fill,3.5);
    ctx.font='700 17px '+MAP_FONT;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=colours.ink;ctx.fillText('!',target.x,target.y+1);
    ctx.restore();
    layout.prio=0;
    drawLabel(ctx,layout,target,'In water','wetTarget',1,32);
  }
  const waterLabels = new Map();
  const hazardFrom=o.hazardOrigin || pos;
  const showHazards = !recap && valid(hazardFrom) && o.hazards !== false && mode !== '3d';
  if (showHazards && isPar3Trial(o.hole) && !o.crop) {
    const aim = o.caddie?.showAimLine && valid(o.caddie.centre) ? o.caddie : null;
    const destination = mark || aim?.centre || (valid(o.pin) ? o.pin : h.green);
    const from = o.hazardOrigin || (mark ? o.targetFrom : aim?.from) || hazardFrom;
    const farBank = waterCarryPoint(yardageHazards(h).water, from, destination);
    if (farBank) {
      const feature = proj.xy(farBank), distance = fmt(from, farBank);
      const lineLabel = mark ? 'your target' : aim ? 'the Caddie aim' : valid(o.pin) ? 'the pin' : 'the middle of the green';   // Release 2 wording (item 11): middle, not centre
      layout.prio = 1.1;
      drawLabel(ctx,layout,feature,'Water carry ' + distance,'carry',-1,12,4,box => {
        circle(ctx,feature,2.4,PAL.carryDot,PAL.anchorEdge,.8);
        if (o.onWater) waterLabels.set(o.hole + '-carry',{box, from, farBank, lineLabel, distance});
      });
    }
  }
  if(showHazards && distanceYards(o.hole,hazardFrom,h.green)>40){
    // Only the hazard nearest the line of play is sure of a label; the other shows if there is room.
    const ball=proj.xy(hazardFrom), offLine=q=>{const dx=finish.x-ball.x,dy=finish.y-ball.y,L=dx*dx+dy*dy||1,t=clamp(((q.x-ball.x)*dx+(q.y-ball.y)*dy)/L,0,1);return Math.hypot(ball.x+dx*t-q.x,ball.y+dy*t-q.y);};
    const found=[], features=yardageHazards(h);
    for(const [kind,title,side] of [['water','To water',-1],['sand','To bunker',1]]){
      if (isPar3Trial(o.hole) && kind === 'water') continue;
      const rings=hasPlayViews(o.hole) ? features[kind] : features[kind].slice(0,1);
      for(const [index,ring] of rings.entries()){
        if(!ring?.length || o.selectedFeature?.ring===ring)continue;
        if((kind==='sand' && o.selectedFeature?.id==='bunker') || (kind==='water' && o.selectedFeature?.id==='pond'))continue;
        const nearest=(kind==='water' || hasPlayViews(o.hole)) ? closestBoundaryPoint(h,hazardFrom,ring) : ring.map(([x,y])=>({x,y})).reduce((best,p)=>distanceYards(o.hole,hazardFrom,p)<distanceYards(o.hole,hazardFrom,best)?p:best);
        const feature = proj.xy(nearest);
        const labelSide = o.hole === 9 && kind === 'sand' ? (feature.x < finish.x ? -1 : 1) : side;
        found.push({kind,title,side:labelSide,nearest,ring,index,feature});
      }
    }
    found.sort((a,b)=>offLine(a.feature)-offLine(b.feature));
    found.forEach((f,i)=>{
      layout.prio = o.focusPlan ? (i ? 6.5 : 2.8) : (i ? 6.5 : 3);
      const distance = fmt(hazardFrom,f.nearest);
      drawLabel(ctx,layout,f.feature,f.title+' '+parseInt(distance,10),f.kind,f.side,12,f.side>0?14:4,box=>{
        circle(ctx,f.feature,2,PAL.labels[f.kind].dot,PAL.anchorEdge,.7);
        if (f.kind==='water' && o.onWater) waterLabels.set(o.hole+'-'+f.index,{box, ring:f.ring, from:hazardFrom, distance});
      });
    });
  }
  if (!o.editingLanding && (mode === 'map' || mode === 'satellite') && state.view?.k >= 2 && !o.greenView && !o.crop) {
    for (const landmark of h.landmarks || []) {
      if (o.hole === 1 && landmark.kind === 'tree') continue;
      const spot = proj.xy(landmark);
      if (spot.x < 8 || spot.x > w-8 || spot.y < topInset+8 || spot.y > usable-8) continue;
      layout.prio = 8;
      drawLabel(ctx, layout, spot, landmark.label, 'tee', landmark.kind === 'tree' ? 1 : -1, 15, 0,
        () => circle(ctx, spot, 2.2, landmark.kind === 'tree' ? PAL.landmarkTree : PAL.landmark, PAL.landmarkEdge, .8));
    }
  }
  if(!o.editingLanding&&!recap&&!o.crop&&shots.length>0&&last&&live&&distanceYards(o.hole,last,live)>20 && !(o.shotClubs && records.at(-1).landingLabel)){const centre=mid(screen.at(-1),proj.xy(live));layout.prio=2;drawLabel(ctx,layout,centre,(!o.shotClubs&&records.at(-1).club?records.at(-1).club+' · ':'')+fmt(last,live),'tee');}
  {const c=state.closeBox;state.host.dataset.markClose=c?Math.round((c.left+c.right)/2)+','+Math.round((c.top+c.bottom)/2):'';}
  if(!o.editingLanding&&!recap&&valid(o.pin)&&!state.greenPoint){layout.prio=.5;drawLabel(ctx,layout,{x:finish.x+4,y:finish.y-16},'Pin','tee',1,12);}
  // The ball's own words come first; the tee's last.
  if(showLiveBall){
    const p=proj.xy(pos);
    if(o.ball==='hollow'&&o.ballTag){layout.prio=0;drawLabel(ctx,layout,p,o.ballTag,'tee',1,14);}
    if(o.ball!=='hollow'&&o.teeTag&&!shots.length&&distanceYards(o.hole,pos,h.tee)<2){layout.prio=7;drawLabel(ctx,layout,p,o.teeTag,'tee',1,17);}
  }
  if(o.selectedFeature && !o.crop && !o.focus) {
    const f=o.selectedFeature, p=proj.xy(f.point);
    const style=f.id==='bunker'||f.id.startsWith('sand-')||(o.hole===3 && f.ring)?'sand':(f.id==='pond'||f.id.startsWith('water-'))?'water':'tee';
    const label=f.name+' '+Math.round(o.unit==='m'?f.metres:f.metres/METRES_PER_YARD)+' '+(o.unit==='m'?'m':'yd')+(f.adjusted?' · plays '+f.adjusted:'');
    layout.prio=-1;
    drawLabel(ctx,layout,p,label,style,1,14,-8,()=>circle(ctx,p,4,PAL.feature,PAL.featureEdge,1.7));
  }
  if(terrainFrame && !mark && !o.crop) {
    if(!state.greenPoint && !valid(o.pin) && (o.camera==='overview'||(o.camera==='green'&&!o.selectedFeature))){
      layout.prio=o.camera==='green'?2.1:6;
      drawLabel(ctx,layout,finish,'Green','tee',1,17,-8);
    }
    if(o.camera==='tee-area' && !valid(o.teeMarker?.point) && !o.selectedFeature && !(pos && o.teeTag && distanceYards(o.hole,pos,h.tee)<2)){
      layout.prio=3;drawLabel(ctx,layout,proj.xy(h.tee),o.mapTeeLabel || 'Tee','tee',1,15);
    }
  }
  const editAnchor = valid(o.editPoint?.point) ? proj.xy(o.editPoint.point) : null;
  const proposedAnchor = valid(o.editPoint?.candidate) ? proj.xy(o.editPoint.candidate) : null;
  if (editAnchor && proposedAnchor) strokeLine(ctx,[editAnchor,proposedAnchor],{width:1.8,dash:[4,4]});
  if (editAnchor) {
    layout.prio=-2;
    drawLabel(ctx,layout,editAnchor,o.editPoint.label,'tee',proposedAnchor ? -1 : 1,18);
  }
  if (proposedAnchor) {
    layout.prio=-3;
    drawLabel(ctx,layout,proposedAnchor,o.editPoint.candidateLabel,'gold',1,18);
  }
  if (o.shotClubs) {
    const receipt = document.getElementById('undoBar')?.getBoundingClientRect();
    if (receipt?.width && receipt.height) layout.occupied.push({left:receipt.left-rect.left,top:receipt.top-rect.top,right:receipt.right-rect.left,bottom:receipt.bottom-rect.top});
    drawShotTags(state,ctx,layout,records,markers);
  }
  flushLabels(ctx,layout);
  syncWaterEntries(state,waterLabels,layout.occupied);
  state.host.dataset.labels=String(layout.shown);state.host.dataset.labelText=(layout.drawn||[]).join('|');
  flag(ctx,finish,recap);
  const markerStrokes = strokeNumbers(records);
  // Release 1: every number on the map is 14 px, so the discs that carry one are a little larger than they were.
  const MARKER_R = recap ? 10 : 11.5, DROP_R = recap ? 9.5 : 10.5, MARKER_FONT = '700 14px ' + MAP_FONT;
  state.markerR = MARKER_R;
  for (let i = 0; i < shots.length; i++) {
    if (!records[i].drop || !valid(screen[i])) continue;
    const dp = screen[i];
    const isRetee = records[i].lie === 'tee' || (i > 0 && valid(records[i - 1]?.pos) && valid(records[i].pos) && distanceYards(o.hole, records[i - 1].pos, records[i].pos) <= 5);
    circle(ctx, dp, DROP_R, PAL.drop.fill, PAL.drop.edge, 1.6);
    ctx.fillStyle = PAL.drop.ink;
    ctx.font = MARKER_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isRetee ? 'R' : 'D', dp.x, dp.y + .5);
    ctx.textAlign = 'left';
  }
  for(let i=0;i<markers.length;i++){
    const p=markers[i];
    // Keep the current editable number visible even when the previous stroke ended at this position.
    if(o.shotClubs && !p.openLanding && i>0 && !records[i].landingLabel && !mappedFinish(records[i]) &&
       Math.hypot(markers[i-1].x-p.x,markers[i-1].y-p.y)<7){p.numberHidden=true;continue;}
    const selected=!!records[i].id && o.selectedShotId===records[i].id;
    const hasPen = (Number(records[i].penalty) || 0) > 0;
    const skin=PAL.marker;
    if(selected)circle(ctx,p,MARKER_R+3.5,null,skin.selRing,1.8);
    circle(ctx,p,MARKER_R,selected?skin.selFill:(hasPen?skin.penFill:skin.fill),selected?skin.selEdge:(hasPen?skin.penEdge:skin.edge),1.8);ctx.fillStyle=selected?skin.selInk:skin.ink;ctx.font=MARKER_FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(markerStrokes[i]),p.x,p.y+.6);ctx.textAlign='left';
  }
  const editMarker=(Number.isInteger(o.moveIndex) && o.moveIndex >= 0) ? screen[o.moveIndex] : null;
  if(editMarker){
    const p=editMarker;
    ctx.save();ctx.setLineDash([3,3]);circle(ctx,p,18,PAL.moveFill,PAL.moveEdge,1.8);ctx.restore();
  }
  if(end && !greenLandingMarker)circle(ctx,proj.xy(end),3,PAL.puttStart,PAL.puttStartEdge);
  if(showLiveBall){
    const p=proj.xy(pos); const overlaps=markers.some(m=>Math.hypot(m.x-p.x,m.y-p.y)<10);
    const skin=PAL.ball;
    if(o.ball==='amber'){ctx.save();ctx.setLineDash([4,3]);circle(ctx,p,20,skin.weakFill,skin.weakEdge,1.8);ctx.restore();}
    if(o.ball==='hollow'){ctx.save();ctx.setLineDash([3,3]);circle(ctx,p,9,skin.hollowFill,skin.hollowEdge,2);ctx.restore();}
    else if(overlaps)circle(ctx,p,MARKER_R+3.5,null,skin.overlap,2);
    else {circle(ctx,p,11,skin.fill,skin.edge,skin.edgeW);circle(ctx,p,skin.coreR,skin.core);}

  }
  drawLandingCue(state,ctx);
  if (editAnchor) circle(ctx,editAnchor,15,PAL.editFill,PAL.editEdge,2.5);
  if (proposedAnchor) {
    circle(ctx,proposedAnchor,8,PAL.proposed,PAL.proposedInk,2);
    circle(ctx,proposedAnchor,2.6,PAL.proposedInk);
  }
  if (!recap && o.shotTracer) {
    const reducedMotion = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const is3D = mode === '3d' || mode.startsWith('lidar');
    const keep = drawShotTracer(ctx, h, proj, o.shotTracer, performance.now(), {is3D, reducedMotion, day: isLightPlan(PAL)});
    if (keep && !state.tracerRaf && host.isConnected) {
      state.tracerRaf = requestAnimationFrame(() => {
        state.tracerRaf = 0;
        if (host.isConnected && state.options?.shotTracer) draw(state);
      });
    }
  } else if (state.tracerRaf) {
    cancelAnimationFrame(state.tracerRaf);
    state.tracerRaf = 0;
  }
  if(!recap){
    const note=state.credit;
    if (mode.startsWith('lidar')) {
      note.style.whiteSpace='nowrap';note.style.overflow='hidden';note.style.textOverflow='ellipsis';
      creditWords(note,terrainFrame ? state.terrain.credit : state.terrainError ? 'Terrain unavailable · Course map' : 'Loading terrain · Course map');
      note.title=note.textContent;
      note.href=state.terrain?.hasPhoto?(state.terrain.creditUrl || 'https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9'):'https://creativecommons.org/licenses/by/4.0/';
      const illustrated = mode === 'lidar' && terrainFrame && !state.terrainError;
      note.hidden=false;
      setCreditIntro(state, illustrated);
      notifySatelliteState(state, mode);
      return;
    }
    setCourseCredit(state,mode);
    notifySatelliteState(state, mode);
  }else state.credit.hidden=true;
}
function notifySatelliteState(state, mode) {
  let status = 'off', provider = '';
  if (mode === 'satellite') {
    status = state.sat ? 'ready' : state.failed ? 'unavailable' : 'loading';
    provider = state.sat?.provider || '';
  } else if (mode === 'lidar-satellite') {
    const ts = state.terrain?.surfaceStatus;
    status = ts === 'satellite' ? 'ready' : ts === 'unavailable' ? 'unavailable' : 'loading';
    provider = ts === 'satellite' ? (state.terrain?.surfaceProvider || '') : '';
  }
  if (state.host.dataset.satelliteState !== status || (state.host.dataset.satelliteProvider || '') !== provider) {
    state.host.dataset.satelliteState = status;
    if (provider) state.host.dataset.satelliteProvider = provider;
    else delete state.host.dataset.satelliteProvider;
    state.host.dispatchEvent(new CustomEvent('satellite-status', {detail: status}));
  }
}
function creditWords(note, text) {
  const words = note.firstElementChild || note;
  if (words.textContent !== text) words.textContent = text;
}
// The full source list is always available on Home and in the trial holes’ Map tools.
function setCreditIntro(state, illustrated) {
  const intro = !!(state.options.compactCredits && illustrated);
  state.credit.classList.toggle('credit-intro', intro);
  if (intro) {
    // On the light plan the credit is never cut off. Where the full wording does not fit on one line (a 360 px
    // phone at 14 px) it gives way to OpenStreetMap's own short form; the full list is on Home, as the title says.
    const full = 'GSI / OPW LiDAR · © OpenStreetMap contributors', width = state.host.clientWidth + '|' + state.host.dataset.surface;
    const words = state.credit.firstElementChild || state.credit;
    if (state.creditFit?.width !== width) {
      creditWords(state.credit, full);
      const wraps = !state.credit.hidden && words.offsetHeight > 1.7 * (parseFloat(getComputedStyle(words).fontSize) || 14) + 6;
      state.creditFit = {width, text: wraps ? '© OpenStreetMap · GSI / OPW LiDAR' : full};
    }
    creditWords(state.credit, state.creditFit.text);
    state.credit.href = 'https://www.openstreetmap.org/copyright';
    state.credit.title = 'Full map credits on Home';
  }
}
function setCourseCredit(state,mode) {
  const note=state.credit, satellite=mode==='satellite';
  note.style.whiteSpace='';note.style.overflow='';note.style.textOverflow='';note.removeAttribute('title');
  const intro=!!(state.options.compactCredits && mode==='map');
  if(!intro)creditWords(note,satellite && state.sat?(state.sat.credit?.text || 'Imagery © Esri and others'):satellite?(state.failed?'Satellite unavailable · Course map':'Loading satellite · Course map'):[2,3,12].includes(state.options.hole)?'GSI / OPW LiDAR · © OpenStreetMap contributors':'GSI / OPW LiDAR · Course mapping');
  note.href=satellite&&state.sat?(state.sat.credit?.url || 'https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9'):'https://www.gsi.ie/en-ie/data-and-maps/Pages/Topographic-Data.aspx';
  note.hidden=false;
  setCreditIntro(state, mode === 'map');
}

// A hidden Play route keeps its host in the DOM. Explicitly retire its
// renderer and discard any disconnected sheet maps on route changes.
export function leavePlayMaps(host){
 for(const state of [...activeStates]){
  if(state.host===host || !state.host.isConnected || state.canvas.parentNode!==state.host){
   detachMap(state);
   if(state.host===host && state.canvas.parentNode===host)host.replaceChildren();
  }
 }
 if(host){
  satelliteCache.clear();
  try{window.RoscommonSurvey?.TerrainAerial?.clear?.()}catch{}
 }
}
function detachMap(state) {
  if(!activeStates.delete(state))return;
  if(states.get(state.host)===state)states.delete(state.host);
  state.observer?.disconnect();
  state.pinchEvents?.abort();
  state.host.removeEventListener("pointerdown",state.resetLanding,true);
  for(const id of [state.anim,state.slopeRaf,state.tracerRaf])if(id)cancelAnimationFrame(id);
  state.loadingTerrain=null;
  state.terrain?.destroy();
  state.satTicket=(state.satTicket||0)+1;
  state.base=state.outside=state.url=state.outsideUrl=state.sat=state.satKey=null;
  state.proj=state.terrain=null;
  state.canvas.width=state.canvas.height=0;
}
export function clearSatelliteCache(host) {
  satelliteCache.clear();
  try { window.RoscommonSurvey?.TerrainAerial?.clear?.(); } catch {}
  for (const state of [...activeStates]) {
    if (!state.host?.isConnected) { detachMap(state); continue; }
    state.sat = null;
    state.failed = false;
    state.satKey = null;
    state.satTicket = (state.satTicket || 0) + 1;
    state.terrain?.reloadSurface?.();
    if (state.host?.dataset) {
      delete state.host.dataset.satelliteState;
      delete state.host.dataset.satelliteProvider;
    }
  }
  if (host) {
    const state = states.get(host);
    if (state) {
      state.sat = null;
      state.failed = false;
      state.satKey = null;
      state.satTicket = (state.satTicket || 0) + 1;
      state.terrain?.reloadSurface?.();
      if (state.host?.dataset) {
        delete state.host.dataset.satelliteState;
        delete state.host.dataset.satelliteProvider;
      }
      if (state.options) renderMap(host, state.options);
    }
  }
}

export function renderMap(host,options={}) {
  if(!host||!HOLES[options.hole])return;
  // A removed sheet can miss a ResizeObserver notification if it was
  // already hidden. Reap it on the next render too.
  for(const prior of activeStates)if(!prior.host.isConnected || prior.canvas.parentNode!==prior.host)detachMap(prior);
  let state=states.get(host);
  if(!state){
    const canvas=document.createElement('canvas');
    canvas.setAttribute('role','img');canvas.style.cssText='width:100%;height:100%;display:block';
    const credit=document.createElement('a');credit.className='course-map-credit';credit.target='_blank';credit.rel='noopener noreferrer';credit.style.cssText='position:absolute;bottom:6px;left:7px;z-index:1;font:500 14px/1.4 "Atkinson Hyperlegible Next",system-ui,sans-serif;color:#fcf6df;background:#263c30ca;text-decoration:none;padding:1px 4px;border-radius:3px;max-width:78%';
    // Its words sit in a span: on the light plan the span is the painted plate and the link round it is the 48 px tap target (glance-map.css).
    credit.append(document.createElement('span'));
    if(getComputedStyle(host).position==='static')host.style.position='relative';
    host.replaceChildren(canvas,credit);state={host,canvas,credit,options,markers:[],shotTags:new Map(),waterEntries:new Map()};states.set(host,state);activeStates.add(state);
    state.redrawLanding=()=>draw(state);
    canvas.addEventListener('keydown',e=>{
      if(!state.terrain && !zoomOn(state))return;
      const delta={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-14],ArrowDown:[0,14]}[e.key];
      if(delta && state.terrain){e.preventDefault();rotateTerrain(state,...delta);}
      else if(['+','=','-','0'].includes(e.key)){
        e.preventDefault();
        if(e.key==='0')resetZoom(host);else zoomBy(host,e.key==='-'?.8:1.25);
      }
    });
    canvas.addEventListener('wheel',e=>{
      if(!zoomOn(state))return;
      e.preventDefault();zoomBy(host,Math.exp(-clamp(e.deltaY,-200,200)*.002),canvasPoint(e));
    },{passive:false});
    function canvasPoint(e){
      const rect=canvas.getBoundingClientRect();
      return {x:e.clientX-rect.left,y:e.clientY-rect.top};
    }
    function stopDrag(commit,e){
      const drag=state.drag;if(!drag||drag.id!==e.pointerId)return;
      const point=canvasPoint(e);
      if(commit&&Math.hypot(point.x-drag.start.x,point.y-drag.start.y)>=3){
        drag.moved=true;drag.point=state.proj.point(point.x,point.y);
      }
      state.drag=null;
      if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      canvas.style.cursor=Number.isInteger(state.options.moveIndex)?'crosshair':'';
      if(drag.moved){
        state.suppressClick={until:performance.now()+500,x:e.clientX,y:e.clientY};
        if(commit)state.options.onMovePoint?.(drag.point);
      }
      if(host.isConnected)draw(state);
    }
    state.view={k:1,x:0,y:0};
    state.pinchEvents=new AbortController();
    state.resetPinch=bindMapPinch(host,{
      signal:state.pinchEvents.signal,
      enabled:()=>zoomOn(state),
      start() {
        cancelAnimationFrame(state.anim);
        state.pinch={...state.view};
        state.oneFinger?.cancel();
        if(state.drag){const id=state.drag.id;state.drag=null;if(canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id);draw(state);}
        state.landingDrag?.cancel();
        state.teeDrag?.cancel();
      },
      move(origin,now) {
        const view=state.pinch;
        if(!view)return;
        const k=clamp(view.k*now.distance/origin.distance,1,maxZoom(state.options));
        setView(state,k,now.x-(origin.x-view.x)*k/view.k,now.y-(origin.y-view.y)*k/view.k);
      },
      finish() {
        state.pinch=null;
        if(state.view.k<1.1)setView(state,1,0,0);
      }
    });
    state.resetLanding=e=>{if(e.isPrimary!==false)state.landingClick=null};
    host.addEventListener('pointerdown',state.resetLanding,true);
    canvas.addEventListener('pointerdown',e=>{
      const o=state.options;
      state.touchTargetContext=o.targetContext;
      if(e.isPrimary!==false)state.clusterPress=null;
      if(o.greenEditor){startGreenMove(state,e,canvasPoint);return;}
      // The pin view: the flag follows the thumb anywhere on the green; off the green it stays where it was.
      if(typeof o.onPin==='function'&&state.proj&&e.isPrimary!==false){
        const at=ev=>{const q=canvasPoint(ev);return state.proj.point(q.x,q.y);};
        const first=at(e);if(onGreen(o.hole,first))o.onPin(first,false);
        const onMove=ev=>{const p=at(ev);if(onGreen(o.hole,p))state.options.onPin?.(p,false);};
        const onUp=ev=>{canvas.removeEventListener('pointermove',onMove);canvas.removeEventListener('pointerup',onUp);canvas.removeEventListener('pointercancel',onUp);state.suppressClick={until:performance.now()+500,x:ev.clientX,y:ev.clientY};const p=at(ev);state.options.onPin?.(onGreen(o.hole,p)?p:null,true);};
        canvas.setPointerCapture?.(e.pointerId);canvas.addEventListener('pointermove',onMove);canvas.addEventListener('pointerup',onUp);canvas.addEventListener('pointercancel',onUp);
        return;
      }
      // Dragging a finger on the map carries the mark with it; a plain tap is left to the click.
      const q0=canvasPoint(e), cb=state.closeBox, onClose=cb&&q0.x>=cb.left&&q0.x<=cb.right&&q0.y>=cb.top&&q0.y<=cb.bottom;
      const painted=paintedLandingsAt(state,q0.x,q0.y)[0];
      if(painted && startLandingDrag(state,e,painted,canvas))return;
      if(hitsReviewFlag(state,q0.x,q0.y))return;
      const open=!onClose && openLandingAt(state,q0.x,q0.y);
      if(open && startLandingDrag(state,e,open,canvas))return;
      if(!onClose && o.shotClubs && o.onShotLanding && e.isPrimary!==false && e.button===0){
        const hits=state.markers.filter(p=>(!o.landingDraftId || p.shotId===o.landingDraftId) && Math.hypot(q0.x-p.x,q0.y-p.y)<=22);
        if(hits.length){
          if(hits.length===1)startLandingDrag(state,e,hits[0],canvas);
          else state.clusterPress={x:e.clientX,y:e.clientY};
          return; // A clustered circle still opens its chooser; drag an individual club tag to move it.
        }
      }
      const aim=valid(o.target)&&state.proj?.xy(o.target);
      if(state.terrain && state.proj?.hit && !onClose && !o.onBoundaryDrag && !(o.moveIndex>=0) &&
          !(aim && Math.hypot(aim.x-q0.x,aim.y-q0.y)<28) && e.isPrimary!==false && e.button===0){
        let prev=q0,moved=false;
        const move=ev=>{
          const q=canvasPoint(ev);
          if(!moved && Math.hypot(q.x-q0.x,q.y-q0.y)<6)return;
          moved=true;rotateTerrain(state,q.x-prev.x,q.y-prev.y);prev=q;
        };
        const off=()=>{
          canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',off);canvas.removeEventListener('pointercancel',off);
          state.oneFinger=null;
          if(moved)state.noClickUntil=performance.now()+350;
        };
        state.oneFinger={cancel:off};canvas.setPointerCapture(e.pointerId);canvas.addEventListener('pointermove',move);
        canvas.addEventListener('pointerup',off);canvas.addEventListener('pointercancel',off);
        return;
      }
      if(!onClose&&typeof o.onTarget==='function'&&typeof o.onBoundaryDrag!=='function'&&!(Number.isInteger(o.moveIndex)&&o.moveIndex>=0)&&e.isPrimary!==false&&state.proj){
        const x0=e.clientX,y0=e.clientY,before=valid(o.target)?{...o.target}:null;let moved=false;
        const sameStroke=()=>state.options.targetContext===o.targetContext;
        const at=ev=>{const q=canvasPoint(ev),p=state.proj.point(q.x,q.y);return {x:Math.min(1,Math.max(0,p.x)),y:Math.min(1,Math.max(0,p.y))};};
        const off=()=>{canvas.removeEventListener('pointermove',onMove);canvas.removeEventListener('pointerup',onUp);canvas.removeEventListener('pointercancel',onUp);if(state.oneFinger===one)state.oneFinger=null;};
        // Zoomed in, the map creeps after a finger held within 32 px of its edge, so the mark can go past it.
        let last=null,creep=0;
        const edge=()=>{
          creep=0;if(!last||!(state.view?.k>1)||state.oneFinger!==one)return;
          const q=canvasPoint(last),f=state.frame||{top:0,bottom:canvas.clientHeight},w=canvas.clientWidth,E=32;
          const dx=q.x<E?E-q.x:q.x>w-E?-(q.x-(w-E)):0, dy=q.y<f.top+E?f.top+E-q.y:q.y>f.bottom-E?-(q.y-(f.bottom-E)):0;
          if(!dx&&!dy){if(state.creepAt){state.creepAt=null;draw(state);}return;}
          const v=state.view;state.creepAt={dx,dy};setView(state,v.k,v.x+clamp(dx,-E,E)*.18,v.y+clamp(dy,-E,E)*.18,true);
          if(sameStroke()){state.options.onTarget?.(at(last),false);creep=requestAnimationFrame(edge);}
        };
        const onMove=ev=>{if(!sameStroke()||(!moved&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<8))return;moved=true;last=ev;state.options.onTarget?.(at(ev),false);if(!creep)creep=requestAnimationFrame(edge);};
        const onUp=ev=>{cancelAnimationFrame(creep);creep=0;state.creepAt=null;off();if(moved){state.suppressClick={until:performance.now()+500,x:ev.clientX,y:ev.clientY};if(sameStroke())state.options.onTarget?.(at(ev),true);}};
        // A second finger means a pinch: put the target back where it was.
        const one={cancel(){cancelAnimationFrame(creep);creep=0;state.creepAt=null;off();if(moved&&sameStroke()){if(before)state.options.onTarget?.(before,true);else state.options.onTargetClear?.();}}};state.oneFinger=one;
        canvas.setPointerCapture?.(e.pointerId);canvas.addEventListener('pointermove',onMove);canvas.addEventListener('pointerup',onUp);canvas.addEventListener('pointercancel',onUp);
      }
      if(typeof o.onBoundaryDrag==='function'&&e.isPrimary!==false&&state.proj){
        const s=canvasPoint(e), first=state.proj.point(s.x,s.y);
        const moveTo=ev=>{const q=canvasPoint(ev), now=state.proj.point(q.x,q.y);return (now.x-first.x)*HOLES[o.hole].widthM;};
        const onMove=ev=>{state.options.onBoundaryDrag?.(moveTo(ev),false);};
        const onUp=ev=>{canvas.removeEventListener('pointermove',onMove);canvas.removeEventListener('pointerup',onUp);canvas.removeEventListener('pointercancel',onUp);state.suppressClick={until:performance.now()+500,x:ev.clientX,y:ev.clientY};state.options.onBoundaryDrag?.(moveTo(ev),true);};
        canvas.setPointerCapture?.(e.pointerId);canvas.addEventListener('pointermove',onMove);canvas.addEventListener('pointerup',onUp);canvas.addEventListener('pointercancel',onUp);
        return;
      }
      if(e.isPrimary===false||e.button!==0||state.drag||!(Number.isInteger(o.moveIndex) && o.moveIndex >= 0)||typeof o.onMovePoint!=='function')return;
      const marker=state.markers[o.moveIndex],start=canvasPoint(e);
      if(!marker||Math.hypot(start.x-marker.x,start.y-marker.y)>22)return;
      state.drag={id:e.pointerId,index:o.moveIndex,start,moved:false,point:null};
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor='grabbing';
    });
    canvas.addEventListener('pointermove',e=>{
      const drag=state.drag;if(!drag||drag.id!==e.pointerId)return;
      const p=canvasPoint(e);
      if(!drag.moved&&Math.hypot(p.x-drag.start.x,p.y-drag.start.y)<3)return;
      drag.moved=true;drag.point=state.proj.point(p.x,p.y);draw(state);
    });
    canvas.addEventListener('pointerup',e=>stopDrag(true,e));
    canvas.addEventListener('pointercancel',e=>stopDrag(false,e));
    canvas.addEventListener('lostpointercapture',e=>stopDrag(false,e));
    canvas.addEventListener('click',e=>{
      if(suppressLandingClick(state,e))return;
      if(state.noClickUntil&&performance.now()<state.noClickUntil)return;
      const last=state.suppressClick;
      if(last&&performance.now()<last.until&&Math.hypot(last.x-e.clientX,last.y-e.clientY)<12){state.suppressClick=null;return;}
      const {options:o}=state;if(!state.proj||o.mode==='recap')return;
      const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
      const cluster=state.clusterPress;state.clusterPress=null;
      if(cluster && e.detail && Math.hypot(e.clientX-cluster.x,e.clientY-cluster.y)>=7)return;
      if (o.choosingViewpoint) {
        // Use the active camera's inverse projection. A sky tap, or a tap
        // while the first terrain frame loads, cannot choose a ground point.
        const point = viewpointAt(state.proj, x, y, o.mode);
        if (point) o.onPoint?.(point);
        return;
      }
      const painted=paintedLandingsAt(state,x,y);
      if(painted.length && !o.landingDraftId && o.onPickShots){o.onPickShots(painted.map(m=>m.shotId));return;}
      const c=state.closeBox;if(c&&typeof o.onTargetClear==='function'&&x>=c.left&&x<=c.right&&y>=c.top&&y<=c.bottom){o.onTargetClear();return;}
      if(hitsReviewFlag(state,x,y)){o.onOpenGreen?.(state.greenEntry);return;}
      if(o.landingDraftId){if(!state.proj.hit || state.proj.hit(x,y))o.onPoint?.(state.proj.point(x,y));return;}
      if(typeof o.onPickShots==='function'){
        const hits=state.markers.filter(m=>Math.hypot(m.x-x,m.y-y)<=22);
        if(hits.length){o.onPickShots(hits.map(m=>m.shotId));return;}
      }
      if(typeof o.onShot==='function'){const i=state.markers.findLastIndex(m=>Math.hypot(m.x-x,m.y-y)<13);if(i>=0){o.onShot(i);return;}}
      if ((!e.detail || state.touchTargetContext===o.targetContext) && (!state.proj.hit || state.proj.hit(x,y))) o.onPoint?.(state.proj.point(x,y));
    });
    state.observer=new ResizeObserver(()=>{if(host.isConnected && canvas.parentNode===host)draw(state);else detachMap(state);});state.observer.observe(host);
  }
  const prevMode=state.options.mode, nextMode=options.mode;
  if(state.teeDrag && (!valid(options.teeMarker?.point) || options.hole!==state.options.hole ||
      options.teeMarker.colour!==state.options.teeMarker?.colour || prevMode!==nextMode ||
      options.camera!==state.options.camera || options.teeMarker.point.x!==state.options.teeMarker.point.x ||
      options.teeMarker.point.y!==state.options.teeMarker.point.y))state.teeDrag.cancel();
  if(state.greenDrag && (options.greenEditor?.active!==state.greenDrag.selected ||
      options.greenEditor?.allowFringe!==state.options.greenEditor?.allowFringe ||
      options.hole!==state.options.hole || prevMode!==nextMode))state.greenDrag.cancel();
  if(state.landingDrag && (!options.onShotLanding || options.hole!==state.options.hole ||
      prevMode!==nextMode || options.camera!==state.options.camera || options.landingDraftId!==state.options.landingDraftId ||
      !options.shots?.some(s=>s.id===state.landingDrag.shotId && canDragLanding(options,s.id,s.draggableLanding))))state.landingDrag.cancel();
  const sameHole=options.hole===state.options.hole;
  const surveyHole=hasPlayViews(options.hole);
  const sameProjection=sameHole && (prevMode===nextMode ||
    (['map','satellite'].includes(prevMode) && ['map','satellite'].includes(nextMode)) ||
    (surveyHole && prevMode?.startsWith('lidar') && nextMode?.startsWith('lidar')));
  if(!sameProjection || options.camera!==state.options.camera) state.rotated=false;
  if(!sameProjection || options.zoom!==true){
    state.resetPinch();state.pinch=null;
    if(state.view.k>1){cancelAnimationFrame(state.anim);state.view={k:1,x:0,y:0};state.zoomShown=false;}
  }
  if(state.drag&&(options.hole!==state.options.hole||options.moveIndex!==state.options.moveIndex)){
    const id=state.drag.id;state.drag=null;
    if(state.canvas.hasPointerCapture?.(id))state.canvas.releasePointerCapture(id);
  }
  state.canvas.style.touchAction=options.greenEditor?.active||options.zoom===true||typeof options.onTarget==='function'||typeof options.onPin==='function'||(Number.isInteger(options.moveIndex) && options.moveIndex >= 0)||options.onBoundaryDrag?'none':'pan-y';
  if(!state.drag)state.canvas.style.cursor=(Number.isInteger(options.moveIndex) && options.moveIndex >= 0)?'crosshair':'';
  state.options=options;
  host.style.touchAction=zoomOn(state) ? 'none' : '';
  const needsTerrain=surveyHole && options.mode?.startsWith('lidar');
  if(state.loadingTerrain && (!needsTerrain || !sameHole)) {
    state.loadingTerrain=null;
    state.terrain?.destroy();
    state.terrain=null;
    state.terrainError=false;
  }
  if(needsTerrain || options.targetClearButton || zoomOn(state))state.canvas.tabIndex=0;else state.canvas.removeAttribute('tabindex');
  if (needsTerrain && !state.loadingTerrain && !state.terrain && !state.terrainError) {
    const ticket={};state.loadingTerrain=ticket;
    const fail=()=>{if(state.loadingTerrain===ticket){state.terrainError=true;queueMicrotask(()=>{if(state.loadingTerrain===ticket){state.terrain?.destroy();state.terrain=null;draw(state);}});}};
    import('./guide/play-terrain.js?v=ux-r451317r1').then(({mountPlayTerrain})=>{
      if(state.loadingTerrain!==ticket)return;
      state.terrain=mountPlayTerrain(host,HOLES[options.hole],()=>draw(state),fail);
      draw(state);
    }).catch(fail);
  }
  state.canvas.setAttribute('aria-label','Roscommon hole '+options.hole+' '+(options.mode==='recap'?'shot recap':needsTerrain?(options.mode==='lidar-satellite'?'satellite on LiDAR terrain':'LiDAR terrain'):options.mode==='3d'?'terrain view':options.mode==='satellite'?'satellite view':'course map')+(options.selectedFeature?' · '+options.selectedFeature.name+' · '+Math.round(options.unit==='m'?options.selectedFeature.metres:options.selectedFeature.metres/METRES_PER_YARD)+' '+(options.unit==='m'?'metres':'yards')+(options.selectedFeature.adjusted?' · plays like '+options.selectedFeature.adjusted:''):''));
  if (hasPlayViews(options.hole) && !options.plan && options.mode !== 'recap' && lieAt(options.hole, options.target) === 'water') {
    state.canvas.setAttribute('aria-label', state.canvas.getAttribute('aria-label') + '. Your target is in water.');
  }
  if(options.greenEditor){
    const active=options.greenEditor.active;
    const instructions=options.greenEditor.allowFringe && active ? 'Drag the ball or flag, or tap to place the selected marker.' :
      active==='pin'?'Tap or drag to move the flag.':active==='ball'?'Tap or drag to mark the first putt.':'Ball and flag positions.';
    state.canvas.setAttribute('aria-label','Hole '+options.hole+' putting green. '+instructions);
  }
  // Use the modern Plan overview atlases (./first/) on all 18 holes across Plan, Shot review, Saved rounds, and Green views.
  const hSpec = HOLES[options.hole];
  const wantPlanAtlas = options.mode !== '3d' && !!hSpec;
  const atlas = wantPlanAtlas ? planAtlasSpec(hSpec) : null;
  state.planAtlas = atlas;
  if (atlas) {
    if (atlas.atlasUrl !== state.url) {
      state.url = atlas.atlasUrl;
      state.base = null;
      loadImage(atlas.atlasUrl).then(im => { if (state.url === atlas.atlasUrl && host.isConnected) { state.base = im; draw(state); } }).catch(() => {});
    }
    if (atlas.outsideUrl !== state.outsideUrl) {
      state.outsideUrl = atlas.outsideUrl;
      state.outside = null;
      loadImage(atlas.outsideUrl).then(im => { if (state.outsideUrl === atlas.outsideUrl && host.isConnected) { state.outside = im; draw(state); } }).catch(() => {});
    }
  } else {
    state.outsideUrl = null;
    state.outside = null;
    const platePalette=paletteFor(options.mode==='3d'&&!hSpec.elevation?'map':(options.mode||'map'),{look:currentLook()});
    const pictured=ILLUSTRATED_PLATES.has(options.hole) && hSpec.pictures!==false && (platePalette===PHOTO || platePalette===DUSK);
    if (!pictured) ensureHoleLandmarks(options.hole, () => { if (host.isConnected && state.options?.hole === options.hole) draw(state); });
    const imageURL=pictured?new URL('./maps/'+(options.mode==='3d'&&hSpec.elevation?'ground':'plan')+'-'+options.hole+(hSpec.plateSuffix || '')+'.webp'+(hSpec.plateQuery ?? ([1,9].includes(options.hole)?'?v=ux-r451317r1':'')),import.meta.url).href:null;
    if(imageURL!==state.url){state.url=imageURL;state.base=null;if(imageURL)loadImage(imageURL).then(im=>{if(state.url===imageURL&&host.isConnected){state.base=options.mode==='3d'?im:outdoorContrastPlate(im,hSpec);draw(state);}}).catch(()=>{});}
  }
  const key=options.mode==='satellite'?options.hole:null;
  if(state.satKey!==key){
    const ticket=(state.satTicket||0)+1;
    state.satTicket=ticket;
    state.satKey=key;state.sat=null;state.failed=false;
    if(key)satelliteImage(HOLES[key],key).then(im=>{if(state.satKey===key&&state.satTicket===ticket&&host.isConnected){state.sat=im;draw(state);}}).catch(()=>{if(state.satKey===key&&state.satTicket===ticket&&host.isConnected){state.failed=true;draw(state);}});
  }
  draw(state);
}
