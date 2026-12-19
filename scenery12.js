// Display-only comparison for the 12th. Survey coordinates, camera and hit testing
// stay with the active renderer. The preference is local to this browser tab.
(() => {
  'use strict';
  const key = 'roscommon.hole12.detailedScenery';
  const events = new EventTarget();
  let enabled = true;
  try { enabled = sessionStorage.getItem(key) !== 'original'; } catch {}
  const asset = new URL('survey/hole12-surround.webp', document.currentScript.src);
  let surround;
  function setEnabled(value) {
    if (enabled === value) return;
    enabled = value;
    try { sessionStorage.setItem(key, value ? 'detailed' : 'original'); } catch {}
    events.dispatchEvent(new Event('change'));
  }
  function onChange(callback) {
    events.addEventListener('change', callback);
    return () => events.removeEventListener('change', callback);
  }
  // Deterministic, world-anchored turf grain shared by the GPU and canvas paths.
  function grain(x, y) {
    let v = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801);
    v ^= v >>> 16;
    return (v & 255) / 255 - .5;
  }
  const noise = new Float32Array(4096);
  for (let y=0;y<64;y++) for (let x=0;x<64;x++) noise[y*64+x]=grain(x,y);
  // Visual anchors already present in the course model. The flyover at 5–15 s
  // shows pointed crowns on the left skyline, over dense, rounded foliage.
  // Crown forms are an interpretation; the surveyed centres and heights stay fixed.
  const pointedCrowns = [
    {s:192,t:-40,base:4.04,height:16.6,radius:7},
    {s:192,t:-51,base:4.05,height:14.8,radius:6.1}
  ];
  function pointedTree(tree) {
    return pointedCrowns.some(c=>tree.point[0]===c.s && tree.point[1]===c.t);
  }
  function modelAppearance(geometry) {
    const {buffer,coords,colours,count,lo,extent}=geometry;
    const pos=new Uint16Array(buffer,coords,count*3),rgb=new Uint8Array(buffer,colours,count*3);
    const appearance=new Int8Array(count*3);
    for(let i=0;i<appearance.length;i+=3) {
      const t=lo[0]+pos[i]*extent[0]/65535, s=lo[1]+pos[i+1]*extent[1]/65535;
      if(s<129 || s>211 || t< -78 || t>48)continue;
      const z=lo[2]+pos[i+2]*extent[2]/65535;
      const r=rgb[i],green=rgb[i+1],b=rgb[i+2];
      if(green>r*1.08 && green>b*1.23 && r<151 && s>143 && z>6.2) {
        appearance[i+2]=-20;
        for(const c of pointedCrowns){
          const across=t-c.t,along=s-c.s,level=(z-c.base)/c.height;
          if(level<.20 || across*across+along*along>c.radius*c.radius)continue;
          const taper=Math.max(0,Math.min(.94,(level-.25)*1.3));
          appearance[i]=Math.round(-across*taper*16);
          appearance[i+1]=Math.round(-along*taper*16);
          appearance[i+2]=-31;
        }
      } else if(s>=131 && s<=146 && t>=-31 && t<=27 && z<4.8 &&
                r>=106 && r<=172 && Math.abs(r-green)<8 && r-b>7 && r-b<39) {
        // Only the neutral stone faces along the existing bank are graded.
        appearance[i+2]=z>3.74?-27:-7;
      }
    }
    return appearance;
  }
  // The club's hole-12 poster is a view from behind the tees. The near
  // canopy and the path before the mapped section are visual estimates.
  function teeFrame(camera,aspect) {
    const lens=1.45*Math.min(1.43,Math.max(1,aspect));
    return {yaw:camera.yaw,pitch:camera.pitch-Math.atan(.10/lens),lens};
  }
  function teeScenery(g,groundAt) {
    const vertices=[], triangles=[];
    let seed=12712;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function vertex(x,y,z,normal,rgb) {
      vertices.push({p:[x,y,z],normal,rgb});
      return vertices.length-1;
    }
    function join(a,b) {
      for(let j=0;j<a.length;j++){
        const k=(j+1)%a.length;
        triangles.push(a[j],a[k],b[j],a[k],b[k],b[j]);
      }
    }
    function crown(x,y,z,r,h,colour) {
      let last;
      for(let band=0;band<=5;band++) {
        const latitude=Math.PI*(band/5-.5), ring=[];
        for(let j=0;j<9;j++) {
          const angle=(j+(band%2)*.35)*2*Math.PI/9;
          const nx=Math.cos(angle)*Math.cos(latitude),ny=Math.sin(angle)*Math.cos(latitude),nz=Math.sin(latitude);
          const radius=r*(.86+.25*random()),shade=.86+.18*random()+.10*nz;
          ring.push(vertex(x+radius*nx,y+radius*ny,z+h*nz,[nx,ny,nz],colour.map(c=>Math.round(c*shade))));
        }
        if(last)join(last,ring);
        last=ring;
      }
    }
    function tree(s,t,height,radius) {
      const floor=groundAt(s,t);
      if(!Number.isFinite(floor))return;
      let previous;
      for(const [level,r] of [[0,.047],[.38,.034],[.70,.015]]) {
        const ring=[];
        for(let j=0;j<7;j++){
          const a=j*2*Math.PI/7,nx=Math.cos(a),ny=Math.sin(a);
          ring.push(vertex(t+level*.7+r*height*nx,s+r*height*ny,floor+height*level,[nx,ny,0],[82,73,53]));
        }
        if(previous)join(previous,ring);
        previous=ring;
      }
      const green=[68+random()*11,91+random()*10,52+random()*7];
      crown(t,s,floor+.78*height,radius*.64,height*.25,green);
      for(let j=0;j<13;j++){
        const a=j*2.4,reach=(.42+.32*random())*radius;
        const level=.45+.32*random();
        crown(t+Math.cos(a)*reach,s+Math.sin(a)*reach,floor+level*height,
          radius*(.34+.20*random()),height*(.13+.095*random()),green);
      }
    }
    // Local distances are metres along / right of play. Keep the centre
    // corridor open. Variation is deterministic in both rendering paths.
    for(const args of [[15,-14,12,8],[21,17,14,9],[39,-23,10,7],[44,30,11,7]])tree(...args);
    // Understorey fills the photographed treeline behind the green.
    // These are scenery groups, without individually surveyed centres.
    for(const args of [[183,4,8,7],[183,16,10,8],[185,27,11,8],[184,40,9,7],[190,53,10,8],
      [181,-8,9,7],[186,-19,10,7],[180,-31,9,7],[186,-47,9,7]])tree(...args);
    let last;
    for(let s=-6;s<=70;s+=2) {
      // Meet the existing surveyed path at its near end (70, 25.4).
      const u=(s+6)/76, t=7.6+17.8*u+2.7*Math.sin(2*Math.PI*u);
      const width=.96+.64*u;
      const strip=[];
      for(const [offset,colour] of [[-1,[126,126,104]],[-.83,[171,167,147]],[.83,[171,167,147]],[1,[126,126,104]]]) {
        const x=t+width*offset,z=groundAt(s,x);
        if(Number.isFinite(z))strip.push(vertex(x,s,z+.055,[0,0,1],colour));
      }
      if(last?.length===4 && strip.length===4)for(let k=0;k<3;k++){
        triangles.push(last[k],last[k+1],strip[k],last[k+1],strip[k+1],strip[k]);
      }
      last=strip;
    }
    // Append a draw-only range. Geometry queries and native contour/roll
    // draws retain their original index ranges, including movable pin IDs.
    const count=g.count+vertices.length, coords=36,normals=coords+6*count,colours=normals+3*count;
    const faces=Math.ceil((colours+3*count)/4)*4, drawIndices=g.indices+triangles.length;
    const buffer=new ArrayBuffer(faces+4*drawIndices);
    const pos=new Uint16Array(buffer,coords,3*count),normal=new Int8Array(buffer,normals,3*count);
    const rgb=new Uint8Array(buffer,colours,3*count),index=new Uint32Array(buffer,faces,drawIndices);
    pos.set(new Uint16Array(g.buffer,g.coords,3*g.count));normal.set(new Int8Array(g.buffer,g.normals,3*g.count));
    rgb.set(new Uint8Array(g.buffer,g.colours,3*g.count));index.set(new Uint32Array(g.buffer,g.faces,g.indices));
    vertices.forEach((v,i)=>{
      const start=(g.count+i)*3;
      for(let k=0;k<3;k++) {
        pos[start+k]=Math.round(65535*(v.p[k]-g.lo[k])/g.extent[k]);
        normal[start+k]=Math.round(127*v.normal[k]);rgb[start+k]=v.rgb[k];
      }
    });
    for(let i=0;i<triangles.length;i++)index[g.indices+i]=g.count+triangles[i];
    return {...g,buffer,count,coords,normals,colours,faces,drawIndices,nativeCount:g.count};
  }
  function gradeFaces(shade,appearance) {
    return shade.map((pixel,i)=>{
      const k=1+appearance[i*3+2]/100;
      if(k===1)return pixel;
      return (0xff000000|(Math.round((pixel>>>16&255)*k)<<16)|
        (Math.round((pixel>>>8&255)*k)<<8)|Math.round((pixel&255)*k))>>>0;
    });
  }
  function finishPixels(pixels, depth, width, height, focal, eye, right, up, forward, sky) {
    for (let row=0;row<height;row++) {
      const sy=(height/2-row-.5)/focal, skyLight=Math.max(-.12,Math.min(.075,-(forward[2]+sy*up[2])*.27));
      const skyPixel=sky && pack(sky[0]+skyLight,sky[1]+skyLight,sky[2]+skyLight*.75,255);
      for (let col=0,k=row*width;col<width;col++,k++) {
        const c=pixels[k], kind=c>>>24;
        if (!depth[k]) { if(sky) pixels[k]=skyPixel; continue; }
        if (kind!==253 && kind!==254) continue;
        const z=1/depth[k], sx=(col+.5-width/2)/focal;
        const x=eye[0]+z*(forward[0]+sx*right[0]+sy*up[0]);
        const y=eye[1]+z*(forward[1]+sx*right[1]+sy*up[1]);
        let r=(c&255)/255,g=(c>>>8&255)/255,b=(c>>>16&255)/255;
        if (kind===254) {
          // Broad, broken reflections seen on the approach, anchored to the pond.
          const patch=.5+.5*Math.sin(.28*x+.09*y+1.4*Math.sin(.16*y))*Math.sin(.19*y-.05*x);
          const reflection=(.06+.20*patch*patch)*Math.min(1,.4+z/95);
          r=r*.53*(1-reflection)+(sky?.[0]??.73)*reflection;
          g=g*.45*(1-reflection)+(sky?.[1]??.84)*reflection;
          b=b*.36*(1-reflection)+(sky?.[2]??.90)*reflection;
        } else {
          const close=Math.max(0,1-z/22), patch=Math.sin(.31*x+.13*y)*Math.sin(.19*y-.11*x);
          const sample=noise[(Math.floor(y*13)&63)*64+(Math.floor(x*13)&63)];
          const light=1+.031*patch+.105*sample*close;
          r*=light*.955;g*=light*.963;b*=light*1.025;
        }
        pixels[k]=pack(r,g,b,kind===254?254:255);
      }
    }
  }
  function finishTurfPixels(pixels, depth, width, height, focal, eye, right, up, forward) {
    for (let row=0;row<height;row++) {
      const sy=(height/2-row-.5)/focal;
      for (let col=0,k=row*width;col<width;col++,k++) {
        const c=pixels[k], kind=c>>>24;
        if (!depth[k] || kind!==253) continue;
        const z=1/depth[k], sx=(col+.5-width/2)/focal;
        const x=eye[0]+z*(forward[0]+sx*right[0]+sy*up[0]);
        const y=eye[1]+z*(forward[1]+sx*right[1]+sy*up[1]);
        let r=(c&255)/255,g=(c>>>8&255)/255,b=(c>>>16&255)/255;
        const close=Math.max(0,1-z/22), patch=Math.sin(.31*x+.13*y)*Math.sin(.19*y-.11*x);
        const sample=noise[(Math.floor(y*13)&63)*64+(Math.floor(x*13)&63)];
        const light=1+.031*patch+.105*sample*close;
        r*=light*.955;g*=light*.963;b*=light*1.025;
        pixels[k]=pack(r,g,b,255);
      }
    }
  }
  function pack(r,g,b,alpha) {
    const byte=v=>Math.min(255,Math.max(0,Math.round(v*255)));
    return ((alpha<<24)|(byte(b)<<16)|(byte(g)<<8)|byte(r))>>>0;
  }
  const skyState=new WeakMap();
  function setSky(gl,canvas,active,sky=[.73,.84,.9]) {
    // Premultiplied WebGL2 needs rgb=0 when alpha=0 so the CSS sky gradient shows through cleanly instead of white.
    if (active) gl.clearColor(0,0,0,0);
    else gl.clearColor(...sky,1);
    const previous=skyState.get(canvas);
    if(previous && previous.active===active && sky.every((v,i)=>v===previous.rgb[i])) return;
    skyState.set(canvas,{active,rgb:sky.slice()});
    const colour=offset=>'rgb('+sky.map((v,i)=>
      Math.round(Math.max(0,Math.min(1,v+offset*(i===2?.75:1)))*255)).join(',')+')';
    canvas.style.backgroundImage=active
      ? 'linear-gradient('+colour(-.12)+', '+colour(.03)+' 52%, '+colour(.07)+')' : '';
  }
  function loadSurround() {
    if (!surround) surround=new Promise(resolve=>{
      const image=new Image();
      image.onload=()=>{
        try {
          const c=document.createElement('canvas'); c.width=image.width;c.height=image.height;
          const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
          resolve({w:c.width,ht:c.height,pixels:new Uint32Array(ctx.getImageData(0,0,c.width,c.height).data.buffer)});
        } catch {resolve(null);}
      };
      image.onerror=()=>resolve(null);
      image.src=asset.href;
    });
    return surround;
  }
  // Join the surveyed perimeter to a softly shaded backdrop. The texture uses
  // neighbouring course outlines reprojected into the metre frame of hole 12.
  function drawSurround(g, minS, relief, eye, triangle, tex) {
    const midS=(minS+g.sMax)/2,midT=(g.tMin+g.tMax)/2;
    const rings=[1,1.35,3.8,11];
    function point(p,factor) {
      const s=midS+(p[0]-midS)*factor,t=midT+(p[1]-midT)*factor;
      const z=(p[2]-g.minZ)*relief/Math.pow(factor,2);
      return eye(s,t,z,t+360,440-s);
    }
    const loops=rings.map(f=>g.loop.map(index=>point(g.points[index],f)));
    const ringColours=[0xff658370,0xff5a7662,0xff516a56];
    for(let j=1;j<loops.length;j++)for(let i=0;i<g.loop.length;i++) {
      const k=(i+1)%g.loop.length,a=loops[j-1][i],b=loops[j-1][k],c=loops[j][i],d=loops[j][k];
      const colour=tex?0:ringColours[j-1]??0xff516a56;
      triangle(a,b,c,colour,0,tex??undefined);triangle(c,b,d,colour,0,tex??undefined);
    }
  }
  function pondSurface(ctx,polygon,X,Y,ppm,path){
    ctx.save();path(polygon);ctx.clip();
    const xs=polygon.map(p=>X(p[1])),ys=polygon.map(p=>Y(p[0]));
    const left=Math.min(...xs),top=Math.min(...ys),width=Math.max(...xs)-left,height=Math.max(...ys)-top;
    const base=ctx.createLinearGradient(0,top,0,top+height);
    base.addColorStop(0,'#383f32');base.addColorStop(.58,'#555747');base.addColorStop(1,'#64665b');
    ctx.fillStyle=base;ctx.fillRect(left,top,width,height);
    // Diffuse gaps in the canopy reflection, drawn once into the course texture.
    let seed=127;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<42;i++){
      const x=left+random()*width,y=top+random()*height;
      ctx.save();ctx.translate(x,y);ctx.scale((1.5+random()*6)*ppm,(1+random()*3.5)*ppm);
      const pool=ctx.createRadialGradient(0,0,0,0,0,1);
      pool.addColorStop(0,'rgba(155,164,159,.28)');pool.addColorStop(1,'rgba(155,164,159,0)');
      ctx.fillStyle=pool;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    ctx.restore();
  }
  function canopyShadows(ctx,trees,X,Y,ppm) {
    for(const tree of trees??[]) {
      const [s,t]=tree.point;
      ctx.save();
      ctx.translate(X(t+tree.height*.24),Y(s+tree.height*.17));
      ctx.scale(Math.max(2,tree.radiusRight)*ppm*1.35,Math.max(2,tree.radiusAlong)*ppm*1.3);
      const shade=ctx.createRadialGradient(0,0,0,0,0,1);
      shade.addColorStop(0,'rgba(22,46,34,.38)');shade.addColorStop(1,'rgba(22,46,34,0)');
      ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
  }
  globalThis.RoscommonScenery12={get enabled(){return enabled;},setEnabled,onChange,teeScenery,teeFrame,pointedTree,modelAppearance,gradeFaces,pondSurface,setSky,finishPixels,finishTurfPixels,loadSurround,drawSurround,canopyShadows};
})();
