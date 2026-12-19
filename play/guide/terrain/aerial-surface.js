window.RoscommonSurvey ??= {};
/* Stream an origin-clean terrain texture only on request. Survey coordinates
   are metres along and right of the tee-to-green line, as in mapped.js.
   Result canvas: x goes right; y goes back towards the tee. */
(() => {
  'use strict';
  const source='https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile';
  const credit='Imagery © Esri, Vantor, Earthstar Geographics & the GIS community';
  const creditUrl='https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9';
  const rad=Math.PI/180, metresPerDegree=6371008.8*rad;
  const cache=new Map(), active=new Map();
  const stopped=()=>new DOMException('Satellite loading cancelled','AbortError');

  function plan(hole, zoom, tileSize){
    const firstColumn=hole.gridStartRight ?? -40;
    const bounds={sMin:-20,sMax:(hole.rows.length-1)*4-20,tMin:firstColumn,tMax:firstColumn+(hole.rows[0].length-1)*4};
    const [lat,lon]=hole.tee, lngScale=metresPerDegree*Math.cos(lat*rad);
    const east=(hole.centreLL[1]-lon)*lngScale,north=(hole.centreLL[0]-lat)*metresPerDegree;
    const length=Math.hypot(east,north),world=tileSize*2**zoom;
    function pixel(s,t){
      const latitude=lat+(north*s-east*t)/(length*metresPerDegree);
      const longitude=lon+(east*s+north*t)/(length*lngScale);
      return [(longitude+180)/360*world,(1-Math.asinh(Math.tan(latitude*rad))/Math.PI)/2*world];
    }
    const {sMin,sMax,tMin,tMax}=bounds;
    const corners=[pixel(sMax,tMin),pixel(sMax,tMax),pixel(sMin,tMin),pixel(sMin,tMax)];
    const [origin,right,down]=corners;
    const width=Math.ceil(Math.hypot(right[0]-origin[0],right[1]-origin[1]));
    const height=Math.ceil(Math.hypot(down[0]-origin[0],down[1]-origin[1]));
    const xAxis=right.map((p,i)=>(p-origin[i])/width), yAxis=down.map((p,i)=>(p-origin[i])/height);
    const det=xAxis[0]*yAxis[1]-xAxis[1]*yAxis[0];
    const matrix=[yAxis[1]/det,-xAxis[1]/det,-yAxis[0]/det,xAxis[0]/det];
    const [a,b,c,d]=matrix;
    function toSurface(x,y){return [a*(x-origin[0])+c*(y-origin[1]),b*(x-origin[0])+d*(y-origin[1])];}
    const xs=corners.map(p=>Math.floor(p[0]/tileSize)),ys=corners.map(p=>Math.floor(p[1]/tileSize));
    const tiles=[];
    for(let x=Math.min(...xs);x<=Math.max(...xs);x++) for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
      const edges=[[0,0],[1,0],[0,1],[1,1]].map(([dx,dy])=>toSurface((x+dx)*tileSize,(y+dy)*tileSize));
      if(edges.every(p=>p[0]<0)||edges.every(p=>p[0]>width)||edges.every(p=>p[1]<0)||edges.every(p=>p[1]>height))continue;
      tiles.push({x,y});
    }
    return {tiles,width,height,matrix,toSurface,bounds};
  }

  async function tileImage(tile, zoom, signal){
    const provider=globalThis.RoscommonSatellite;
    if(provider?.fetchBestSatelliteTile){
      return provider.fetchBestSatelliteTile(zoom,tile.x,tile.y,{signal});
    }
    const img=await new Promise((resolve,reject)=>{
      const el=new Image();el.crossOrigin='anonymous';el.decoding='async';
      function cleanup(){el.onload=null;el.onerror=null;signal.removeEventListener('abort',abort);}
      function abort(){cleanup();el.removeAttribute('src');reject(stopped());}
      if(signal.aborted){abort();return;}
      signal.addEventListener('abort',abort,{once:true});
      el.onload=()=>{cleanup();resolve(el);};
      el.onerror=()=>{cleanup();reject(new Error('Satellite imagery unavailable'));};
      el.src=`${source}/${zoom}/${tile.y}/${tile.x}`;
    });
    return {image:img,provider:'esri',crop:null};
  }

  async function load(idOrHole,{signal}={}){
    const id=Number(idOrHole?.n??idOrHole?.number??idOrHole);
    const hole=window.RoscommonSurvey.CourseMap.holeData(id);
    if(!hole?.rows?.[0]?.length)throw new RangeError('This hole has no surveyed terrain grid.');
    if(signal?.aborted)throw stopped();
    const sat=globalThis.RoscommonSatellite;
    if(sat?.getSatelliteStatus?.().fallbackReason)sat.retryUnavailableGoogle?.();
    const activeProvider=sat?.getSatelliteStatus?.().provider || 'esri';
    const cacheKey=id+':'+activeProvider;
    if(cache.has(cacheKey))return cache.get(cacheKey);
    // One current request per hole; replacing the view cancels obsolete tile jobs.
    active.get(id)?.abort();
    const controller=new AbortController(), abort=()=>controller.abort();
    active.set(id,controller);signal?.addEventListener('abort',abort,{once:true});
    let timedOut=false;
    const timeout=setTimeout(()=>{timedOut=true;abort();},20000);
    try{
      // Google returns 512x512 Retina tiles: Z18 at 512px matches Z19 at 256px resolution
      // while sharing the exact same Z18 tiles cached by the 2D map (~0 extra API calls).
      const useGoogle = activeProvider === 'google';
      const zoom = useGoogle ? 18 : 19, tileSize = useGoogle ? 512 : 256;
      const {tiles,width,height,matrix,toSurface,bounds}=plan(hole, zoom, tileSize);
      const xs=tiles.map(t=>t.x),ys=tiles.map(t=>t.y),x0=Math.min(...xs),y0=Math.min(...ys);
      const mosaic=document.createElement('canvas');
      mosaic.width=(Math.max(...xs)-x0+1)*tileSize;mosaic.height=(Math.max(...ys)-y0+1)*tileSize;
      const context=mosaic.getContext('2d');let next=0, googleCount=0, esriCount=0;
      async function drawTiles(){
        while(next<tiles.length&&!controller.signal.aborted){
          const tile=tiles[next++],res=await tileImage(tile, zoom, controller.signal);
          if(res.provider==='google')googleCount++; else esriCount++;
          if(res.crop)context.drawImage(res.image,...res.crop,(tile.x-x0)*tileSize,(tile.y-y0)*tileSize,tileSize,tileSize);
          else context.drawImage(res.image,(tile.x-x0)*tileSize,(tile.y-y0)*tileSize,tileSize,tileSize);
          res.revoke?.();
        }
      }
      await Promise.all(Array.from({length:Math.min(6,tiles.length)},drawTiles));
      if(controller.signal.aborted)throw stopped();
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      const output=canvas.getContext('2d',{willReadFrequently:true});
      output.setTransform(...matrix,...toSurface(x0*tileSize,y0*tileSize));output.drawImage(mosaic,0,0);
      mosaic.width=mosaic.height=1;
      // Reading here checks CORS before the illustrated mesh can be replaced.
      const pixels=output.getImageData(0,0,width,height).data;
      const sourceKind = globalThis.RoscommonSatellite?.tileSource?.(googleCount, esriCount) || (googleCount > 0 && googleCount >= esriCount ? 'google' : 'esri');
      const credObj = globalThis.RoscommonSatellite?.CREDITS?.[sourceKind];
      const usedCredit = credObj?.text || credit;
      const usedCreditUrl = credObj?.url || creditUrl;
      const surface={canvas,bounds,provider:sourceKind,credit:usedCredit,creditUrl:usedCreditUrl,width,height,pixels,
        sample(s,t){
          if(!(s>=bounds.sMin&&s<=bounds.sMax&&t>=bounds.tMin&&t<=bounds.tMax))return null;
          const x=Math.min(width-1,Math.floor((t-bounds.tMin)/(bounds.tMax-bounds.tMin)*width));
          const y=Math.min(height-1,Math.floor((bounds.sMax-s)/(bounds.sMax-bounds.sMin)*height));
          const i=4*(x+y*width);return `rgb(${pixels[i]},${pixels[i+1]},${pixels[i+2]})`;
        }};
      // Never poison a ':google' cache entry with an Esri/mixed fallback image after a transient outage.
      if(!useGoogle || sourceKind==='google')cache.set(id+':'+sourceKind,surface);
      return surface;
    }catch(error){
      if(timedOut)throw new Error('Satellite imagery took too long to load');
      throw error;
    }finally{
      clearTimeout(timeout);controller.abort();signal?.removeEventListener('abort',abort);
      if(active.get(id)===controller)active.delete(id);
    }
  }
  // Drop retained textures and stop pending network work. Textures that a
  // renderer still owns remain readable until that renderer releases them.
  function clear(){for(const pending of active.values())pending.abort();active.clear();cache.clear();}
  window.RoscommonSurvey.TerrainAerial=Object.freeze({load,clear,credit,creditUrl});
})();
