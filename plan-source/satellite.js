// World Imagery / Google Map Tiles (512px Retina) use Web Mercator. Hole geometry uses survey metres forward
// from the tee and to the right of play, as in the original course guide.
import {CREDITS, tileSource, fetchBestSatelliteTile, getSatelliteStatus} from '../play/satellite-provider.js?v=ux-r451317r1';
const service = 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer';
const credit = 'Imagery © Esri, Microsoft, Vantor';
const creditUrl = 'https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9';
const radians = Math.PI / 180;
const world = 256 * 2 ** 18;
const worldMetres = 2 * Math.PI * 6378137;
const recent = new Map();
const abortError = () => new DOMException('Satellite request cancelled', 'AbortError');

function plan(hole, coverage) {
  const [lat, lon] = hole.tee;
  const latScale = 6371008.8 * radians;
  const lonScale = latScale * Math.cos(lat * radians);
  const east = (hole.centreLL[1] - lon) * lonScale;
  const north = (hole.centreLL[0] - lat) * latScale;
  const length = Math.hypot(east, north);
  function pixel(s, t) {
    const latitude = lat + (north*s - east*t) / (length*latScale);
    const longitude = lon + (east*s + north*t) / (length*lonScale);
    return [(longitude+180)/360*world, (1-Math.asinh(Math.tan(latitude*radians))/Math.PI)/2*world];
  }
  // Include space past the tee and green for the rotated mobile and desktop views.
  const pad = Math.max(110, length * .50);
  const centres = [hole.referenceTee, hole.front, hole.back, ...Object.values(hole.courseTees || {}),
    ...hole.fairways.flat(), ...hole.bunkers.flat(), ...hole.waters.flat()];
  const forward = centres.map(p => p[0]), across = centres.map(p => p[1]);
  // A diagonal fit can expose much more land than the tee-to-green corridor.
  // Request the actual viewport in survey metres, including some room to pan.
  const visibleS = coverage.map(([s])=>s), visibleT = coverage.map(([,t])=>t);
  const bleed = Math.max(28, length * .18);
  const top = Math.ceil(Math.max(Math.max(...forward)+pad, Math.max(...visibleS)+bleed));
  const bottom = Math.floor(Math.min(Math.min(...forward)-pad, Math.min(...visibleS)-bleed));
  const left = Math.floor(Math.min(Math.min(...across)-pad, Math.min(...visibleT)-bleed));
  const right = Math.ceil(Math.max(Math.max(...across)+pad, Math.max(...visibleT)+bleed));
  const corners = [pixel(top,left), pixel(top,right), pixel(bottom,left), pixel(bottom,right)];
  const [origin, horizontal, vertical] = corners;
  const nativeWidth = Math.hypot(horizontal[0]-origin[0], horizontal[1]-origin[1]);
  const nativeHeight = Math.hypot(vertical[0]-origin[0], vertical[1]-origin[1]);
  const scale = Math.min(1, 2000 / Math.max(nativeWidth, nativeHeight));
  const width = Math.ceil(nativeWidth * scale), height = Math.ceil(nativeHeight * scale);
  const ax = (horizontal[0]-origin[0])/width, ay = (horizontal[1]-origin[1])/width;
  const bx = (vertical[0]-origin[0])/height, by = (vertical[1]-origin[1])/height;
  const det = ax*by-ay*bx;
  const matrix = [by/det, -ay/det, -bx/det, ax/det];
  const minX = Math.floor(Math.min(...corners.map(p=>p[0]))), minY = Math.floor(Math.min(...corners.map(p=>p[1])));
  const maxX = Math.ceil(Math.max(...corners.map(p=>p[0]))), maxY = Math.ceil(Math.max(...corners.map(p=>p[1])));
  return {frame:[top,left,bottom,right], width, height, matrix, origin, minX, minY, maxX, maxY};
}

function imageFrom(url, signal, timeout) {
  return new Promise((resolve,reject) => {
    if (signal.aborted) {reject(abortError()); return;}
    const image = new Image();
    image.crossOrigin = 'anonymous'; image.decoding = 'async';
    function finish(error) {
      clearTimeout(timer);
      signal.removeEventListener('abort',cancel);
      image.onload = image.onerror = null;
      if (error) {image.removeAttribute('src'); reject(error);} else resolve(image);
    }
    function cancel() {finish(abortError());}
    const timer = setTimeout(()=>finish(new Error('Satellite imagery took too long to load.')), timeout);
    signal.addEventListener('abort',cancel,{once:true});
    image.onerror = () => finish(new Error('Satellite imagery is unavailable.'));
    image.onload = () => finish(image.naturalWidth > 0 ? null : new Error('Empty satellite image.'));
    image.src = url;
  });
}

function drawNorthUp(canvas, layout, image, x, y, worldWidth, worldHeight) {
  const [a,b,c,d] = layout.matrix;
  const dx = x-layout.origin[0], dy = y-layout.origin[1];
  const context = canvas.getContext('2d');
  context.setTransform(a,b,c,d,a*dx+c*dy,b*dx+d*dy);
  context.drawImage(image,0,0,worldWidth,worldHeight);
  context.resetTransform();
}

async function providerImage(canvas, layout, signal) {
  const {minX,minY,maxX,maxY} = layout;
  // Fit an exact-ratio extent so ArcGIS does not extend the requested bounds.
  const stride = Math.max(1,(maxX-minX)/1600,(maxY-minY)/1600);
  const w = Math.ceil((maxX-minX)/stride), h = Math.ceil((maxY-minY)/stride);
  const metresX = x => (x/world-.5)*worldMetres;
  const metresY = y => (.5-y/world)*worldMetres;
  const bbox = [metresX(minX),metresY(minY+h*stride),metresX(minX+w*stride),metresY(minY)].map(m=>m.toFixed(3));
  const query = new URLSearchParams({bbox:bbox.join(','),bboxSR:'3857',imageSR:'3857',size:w+','+h,format:'jpg',f:'image'});
  const image = await imageFrom(service+'/export?'+query,signal,12000);
  drawNorthUp(canvas,layout,image,minX,minY,w*stride,h*stride);
}

async function providerTiles(canvas, layout, signal) {
  // The original guide's tile route also serves browsers where map exports fail.
  let zoom=18, span=256;
  const count = () => (Math.floor(layout.maxX/span)-Math.floor(layout.minX/span)+1)*
    (Math.floor(layout.maxY/span)-Math.floor(layout.minY/span)+1);
  while (count()>28) {zoom--; span*=2;}
  const x0=Math.floor(layout.minX/span), y0=Math.floor(layout.minY/span);
  const x1=Math.floor(layout.maxX/span), y1=Math.floor(layout.maxY/span);
  const mosaic=document.createElement('canvas');
  mosaic.width=(x1-x0+1)*256; mosaic.height=(y1-y0+1)*256;
  const ctx=mosaic.getContext('2d'), tiles=[];
  for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) tiles.push([x,y]);
  let next=0;
  async function drawTiles() {
    while(next<tiles.length && !signal.aborted) {
      const [x,y]=tiles[next++];
      const image=await imageFrom(service+'/tile/'+zoom+'/'+y+'/'+x,signal,8000);
      ctx.drawImage(image,(x-x0)*256,(y-y0)*256,256,256);
    }
  }
  try {
    await Promise.all(Array.from({length:Math.min(6,tiles.length)},drawTiles));
    if(signal.aborted) throw abortError();
    drawNorthUp(canvas,layout,mosaic,x0*span,y0*span,(x1-x0+1)*span,(y1-y0+1)*span);
  } finally {mosaic.width=mosaic.height=1;}
}

async function googleRetinaTiles(canvas, layout, signal) {
  // Plan coordinates use Z18 world units (256 * 2^18). Google returns 512x512 Retina tiles,
  // so Z18 matches Z19 256px resolution while cutting API calls 4x and sharing the Shot Tracker cache.
  const zoom = 18, span = 256;
  const x0 = Math.floor(layout.minX / span), y0 = Math.floor(layout.minY / span);
  const x1 = Math.floor(layout.maxX / span), y1 = Math.floor(layout.maxY / span);
  const tiles = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles.push([x, y]);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const [a, b, c, d] = layout.matrix;
  let next = 0, googleCount = 0, esriCount = 0;
  async function drawTiles() {
    while (next < tiles.length && !signal.aborted) {
      const [x, y] = tiles[next++];
      const tile = await fetchBestSatelliteTile(zoom, x, y, {signal, preferGoogle: true, googleZoom: zoom});
      if (!tile?.image) continue;
      if (tile.provider === 'google') googleCount++;
      else esriCount++;
      const dx = x * span - layout.origin[0], dy = y * span - layout.origin[1];
      ctx.save();
      ctx.setTransform(a, b, c, d, a * dx + c * dy, b * dx + d * dy);
      if (tile.crop) ctx.drawImage(tile.image, ...tile.crop, -0.25, -0.25, span + 0.5, span + 0.5);
      else ctx.drawImage(tile.image, -0.25, -0.25, span + 0.5, span + 0.5);
      ctx.restore();
      tile.revoke?.();
    }
  }
  await Promise.all(Array.from({length: Math.min(6, tiles.length)}, drawTiles));
  if (signal.aborted) throw abortError();
  return {usedGoogle: googleCount > 0, usedEsri: esriCount > 0};
}

export async function loadSatellite(hole, {signal, coverage = []} = {}) {
  if (signal?.aborted) throw abortError();
  const corners = coverage.filter(p=>Array.isArray(p) && p.length===2 && p.every(Number.isFinite));
  const activeProvider = getSatelliteStatus().provider;
  const cacheKey = hole.n + ':' + activeProvider;
  const cached = recent.get(cacheKey);
  if (cached) {
    const [top,left,bottom,right] = cached.frame;
    if (corners.every(([s,t])=>s<=top && s>=bottom && t>=left && t<=right)) return cached;
  }
  if (globalThis.navigator?.onLine === false) throw new Error('Connect to the internet to load satellite imagery.');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener('abort',cancel,{once:true});
  const timer = setTimeout(cancel,30000);
  try {
    const layout = plan(hole,corners), surface = document.createElement('canvas');
    surface.width = layout.width; surface.height = layout.height;
    let usedGoogle = false, usedEsri = false;
    if (activeProvider === 'google') {
      try {
        const res = await googleRetinaTiles(surface, layout, controller.signal);
        usedGoogle = !!res?.usedGoogle;
        usedEsri = !!res?.usedEsri;
      }
      catch (error) { if (controller.signal.aborted) throw error; usedGoogle = false; usedEsri = false; }
    }
    if (!usedGoogle && !usedEsri) {
      try {await providerImage(surface,layout,controller.signal); usedEsri = true;}
      catch (error) {
        if(controller.signal.aborted) throw error;
        await providerTiles(surface,layout,controller.signal);
        usedEsri = true;
      }
    }
    if(controller.signal.aborted) throw abortError();
    const usedCredit = usedGoogle && usedEsri
      ? CREDITS.google.text + ' · ' + credit
      : usedGoogle ? CREDITS.google.text : credit;
    const usedCreditUrl = usedGoogle ? CREDITS.google.url : creditUrl;
    const result = {surface,frame:layout.frame,credit:usedCredit,creditUrl:usedCreditUrl};
    if (!usedEsri || activeProvider !== 'google') {
      if(!recent.has(cacheKey) && recent.size >= 2) recent.delete(recent.keys().next().value);
      recent.set(cacheKey,result);
    }
    return result;
  } catch (error) {
    if(signal?.aborted) throw abortError();
    if(controller.signal.aborted) throw new Error('Satellite imagery took too long to load.');
    throw error;
  } finally {
    clearTimeout(timer); cancel(); signal?.removeEventListener('abort',cancel);
  }
}
