// LOADED BY: the Shot Tracker's Ground view (play/first/hole-ui.js, on demand).
// NOT the welcome page: that uses ground-models/ground-engine.js, which differs.
// 3D is locked (D-010): change neither copy without Daniel's yes.
// Roscommon Blender exporter. Includes the original course camera’s mesh ray tests.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const standingEyeHeight=1.65;
const standingLens=1.45;
// The export groups neighbouring triangles. Reject whole groups outside a
// pointer ray so continuous dragging need not scan the full mesh every frame.
const groundBounds=new WeakMap();
const groundBatch=128*3;
function groundGroups(model,pos,indices) {
  if(groundBounds.has(model))return groundBounds.get(model);
  const bounds=new Uint16Array(Math.ceil(indices.length/groundBatch)*4);
  for(let first=0,g=0;first<indices.length;first+=groundBatch,g+=4){
    let left=65535,bottom=65535,right=0,top=0;
    const end=Math.min(indices.length,first+groundBatch);
    for(let i=first;i<end;i++){
      const j=indices[i]*3,x=pos[j],y=pos[j+1];
      if(x<left)left=x;if(x>right)right=x;
      if(y<bottom)bottom=y;if(y>top)top=y;
    }
    bounds.set([left,bottom,right,top],g);
  }
  groundBounds.set(model,bounds);
  return bounds;
}
function teePerspective(ground,centre){
  const eye=[ground[0],ground[1],ground[2]+standingEyeHeight];
  const dx=centre[0]-eye[0],dy=centre[1]-eye[1],ahead=Math.hypot(dx,dy);
  return {eye,yaw:-Math.atan2(dx,dy),pitch:Math.atan2(eye[2]-centre[2],ahead)};
}
// Vertical intersection with the exported triangles. Require open ground so
// a saved point under a canopy or clubhouse roof cannot start inside a solid.
function openGroundAt(model,point,pinMesh,underBranches=false,surfaceOnly=false){
  const {buffer,count,coords,faces,baseIndices,lo,extent}=model;
  const x=(point[1]-lo[0])*65535/extent[0],y=(point[0]-lo[1])*65535/extent[1];
  const pos=new Uint16Array(buffer,coords,count*3);
  const indices=new Uint32Array(buffer,faces,baseIndices);
  let floor=Infinity,top=-Infinity;
  const hits=underBranches?[]:null;
  const pinStart=pinMesh ? pinMesh.firstTriangle*3 : -1;
  const groups=groundGroups(model,pos,indices);
  for(let i=0;i<indices.length;i+=3){
    if(i%groundBatch===0){
      const j=i/groundBatch*4;
      if(x<groups[j]||y<groups[j+1]||x>groups[j+2]||y>groups[j+3]){i+=groundBatch-3;continue;}
    }
    if(pinMesh && i>=pinStart && i<pinStart+pinMesh.triangles*3)continue;
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
    const ax=pos[a],bx=pos[b],cx=pos[c],ay=pos[a+1],by=pos[b+1],cy=pos[c+1];
    if(x<Math.min(ax,bx,cx)||x>Math.max(ax,bx,cx)||y<Math.min(ay,by,cy)||y>Math.max(ay,by,cy))continue;
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if(!det)continue;
    const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
    const v=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/det;
    if(u<0||v<0||u+v>1)continue;
    const z=lo[2]+extent[2]/65535*((1-u-v)*pos[a+2]+u*pos[b+2]+v*pos[c+2]);
    if(hits)hits.push({z,upward:det>0});
    if(det>0)floor=Math.min(floor,z);
    top=Math.max(top,z);
  }
  if(!Number.isFinite(floor))return null;
  if(!surfaceOnly && top-floor>standingEyeHeight){
    if(!underBranches)return null;
    const head=floor+standingEyeHeight;
    // Along an upward ray, a downward-facing next surface is the underside
    // of an overhead solid. An upward-facing exit means the eye is inside.
    const next=hits.filter(p=>p.z>=head-.2).sort((a,b)=>a.z-b.z)[0];
    if(next && (next.z<head+.25 || next.upward))return null;
  }
  return [point[1],point[0],floor];
}

const vertex=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 pos;
  layout(location=1) in vec3 normal;
  layout(location=2) in vec3 colour;
  layout(location=3) in vec3 appearance;
    uniform bool detailedScenery;
    uniform vec3 modelMin,modelExtent,eye,right,up,forward;
  uniform vec2 lens;
  uniform vec3 sunDirection, ambient, sunlight;
  out vec3 tint; out float depth; out vec2 groundXY;
  flat out float pondMaterial; flat out float turfMaterial;
  void main(){
    vec3 world=modelMin+pos*modelExtent;
    if(detailedScenery) world.xy+=appearance.xy/16.;
    groundXY=world.xy;
      turfMaterial=(normal.z>.9 && colour.g>.46 && colour.g>1.03*colour.r && colour.g>1.17*colour.b)?1.:0.;
    // The Blender export stores the pond's reflection material as this RGB.
    pondMaterial=all(equal(ivec3(round(colour*255.)),ivec3(85,127,128)))?1.:0.;
    vec3 delta=world-eye;
    depth=dot(delta,forward);
    gl_Position=vec4(dot(delta,right)*lens.x,dot(delta,up)*lens.y,
      depth*1.00067-.80027,depth);
    float sun=max(dot(normalize(normal),normalize(sunDirection)),0.);
    tint=colour*(ambient+sunlight*sun);
    if(detailedScenery) tint*=1.+appearance.z/100.;
  }`;
const fragment=`#version 300 es
  precision highp float; in vec3 tint; in float depth; in vec2 groundXY; out vec4 outColor;
  flat in float pondMaterial; flat in float turfMaterial;
    uniform highp sampler2D turfMap; uniform vec2 atlasCentre; uniform float atlasMetres;
    uniform bool detailedScenery; uniform bool turfGrain; uniform vec3 detailSky;
  uniform vec3 hazeColour, hazeRange;
  uniform float waterTime;
  void main(){
    vec3 lit=tint;
      if(detailedScenery && pondMaterial>.5){
        float surfaceVariation=.5+.5*sin(dot(groundXY,vec2(.28,.09))+1.4*sin(.16*groundXY.y))*sin(dot(groundXY,vec2(-.05,.19)));
        float reflection=(.06+.20*surfaceVariation*surfaceVariation)*clamp(.4+depth/95.,0.,1.);
        lit=mix(lit*vec3(.53,.45,.36),detailSky,reflection);
      }else if((detailedScenery || turfGrain) && turfMaterial>.5){
        vec2 uv=vec2(groundXY.x-atlasCentre.x,atlasCentre.y-groundXY.y)/atlasMetres+.5;
        float visibility=1.-smoothstep(.42,.495,max(abs(uv.x-.5),abs(uv.y-.5)));
        vec3 grass=texture(turfMap,uv).rgb;
        lit=mix(lit,grass,visibility*.72);
        uvec2 cell=uvec2(ivec2(floor(groundXY*41.)) & ivec2(255));
        uint v=cell.x*1597334677u ^ cell.y*3812015801u;
        float grain=float((v^(v>>16))&255u)/255.-.5;
        float surfaceVariation=sin(dot(groundXY,vec2(.31,.13)))*sin(dot(groundXY,vec2(-.11,.19)));
        lit*=vec3(.955,.963,1.025)*(1.+.031*surfaceVariation+.19*grain*clamp(1.-depth/28.,0.,1.));
      }
    if(waterTime>=0.){
      vec2 footprint=fwidth(groundXY);
      if(pondMaterial>.5){
        const vec2 longWave=vec2(.72,2.1), shortWave=vec2(-.93,3.9);
        float longDetail=1.-smoothstep(1.,3.14,dot(footprint,abs(longWave)));
        float shortDetail=1.-smoothstep(1.,3.14,dot(footprint,abs(shortWave)));
        float a=sin(dot(groundXY,longWave)+.8*sin(dot(groundXY,vec2(.24,.18)))-1.35*waterTime);
        float b=shortDetail*sin(dot(groundXY,shortWave)+.62*sin(dot(groundXY,vec2(.37,-.14)))-2.08*waterTime);
        // From a low tee camera, individual wave crests merge into larger bands.
        const vec2 broadWave=vec2(.44,.05);
        float broadDetail=1.-smoothstep(1.,3.14,dot(footprint,broadWave));
        float broad=broadDetail*sin(dot(groundXY,broadWave)-.73*waterTime);
        a=mix(broad,a,longDetail);
        float crest=max(0.,.74*a+.26*b);
        float ripple=7.*a+4.*b+19.*crest*crest*crest*crest;
        lit+=vec3(.85,1.,1.03)*(detailedScenery?.37:1.)*(ripple/255.)*clamp(tint.g*2.,.15,1.15);
      }
    }
    float haze=smoothstep(hazeRange.x,hazeRange.y,depth)*hazeRange.z;
    outColor=vec4(mix(lit,hazeColour,haze),1.);
  }`;
const daylight={sunDirection:[-.55,-.36,.75],ambient:[.66,.73,.78],sunlight:[.43,.37,.28],
  sky:[.73,.84,.90],hazeColour:[.75,.83,.83],hazeRange:[210,900,.38]};
function shader(gl,kind,code){
  const obj=gl.createShader(kind);
  gl.shaderSource(obj,code);gl.compileShader(obj);
  if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj)||'3D shader compilation failed');
  return obj;
}
function layout(buffer){
  const data=new DataView(buffer);
  if(buffer.byteLength<36||data.getUint32(0)!==0x52474331)throw Error('Unrecognised model');
  const count=data.getUint32(4,true),indices=data.getUint32(8,true);
  const coords=36,normals=coords+6*count,colours=normals+3*count;
  const faces=Math.ceil((colours+3*count)/4)*4;
  const end=faces+indices*4;
  let baseIndices=indices;
  // An optional GRN1 footer records where the native contour meshes begin.
  // A plain RGC1 export draws its full range in every camera position.
  if(buffer.byteLength===end+8 && data.getUint32(end)===0x47524e31){
    baseIndices=data.getUint32(end+4,true);
    if(!baseIndices || baseIndices>=indices || baseIndices%3)throw Error('Invalid green contour mesh');
  }else if(end!==buffer.byteLength)throw Error('Incomplete model');
  if(!count||!indices||indices%3)throw Error('Incomplete model');
  return {count,coords,normals,colours,faces,indices,baseIndices,lo:new Float32Array(buffer,12,3),extent:new Float32Array(buffer,24,3)};
}
// The Blender exports contain a fixed centre-green flag. The tracker has
// a live, movable pin overlay, so suppress only that verified mesh prop.
// Keep the original buffers' layout and triangle offsets (including GRN1).
const bakedFlags={
  1:[30837,200,35578,126],2:[95744,200,104200,126],3:[44759,200,64149,126],
  4:[56706,200,90607,126],5:[39890,200,61570,126],6:[18023,200,27080,126],
  7:[57265,200,84388,126],8:[64217,200,82112,126],9:[6575,200,10622,126],
  10:[40230,200,62126,126],11:[17664,200,26709,126],12:[54338,200,66900,126],
  13:[67681,200,113533,126],14:[51744,200,75408,126],15:[81459,200,133011,126],
  16:[30835,200,49799,126],17:[41030,200,64240,126],18:[123285,171,163169,120]
};
function suppressBakedFlag(model,hole){
  const spec=bakedFlags[hole];
  if(!spec)return false;
  const [vertex,vertices,triangle,triangles]=spec,first=triangle*3,end=first+triangles*3;
  const {buffer,count,faces,baseIndices,colours}=model;
  if(vertex+vertices>count||end>baseIndices)return false;
  const ix=new Uint32Array(buffer,faces,baseIndices),rgb=new Uint8Array(buffer,colours,count*3);
  // Guard against a future re-export changing the vertex ordering.
  const red=vertex+(+hole===18?144:180),expected=+hole===18?[237,89,54]:[228,84,56];
  if(!expected.every((v,k)=>rgb[red*3+k]===v))return false;
  for(let i=first;i<end;i++)if(ix[i]<vertex||ix[i]>=vertex+vertices)return false;
  // Degenerate triangles render no pixels and are ignored by ground rays.
  // This leaves every terrain vertex and all other triangles unchanged.
  for(let i=first;i<end;i+=3)ix[i+1]=ix[i+2]=ix[i];
  return true;
}
function upload(gl,geometry,transparentSky=false){
  const {buffer,coords,normals,colours,faces,indices,baseIndices,contourEnd,lo,extent}=geometry;
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const part=shader(gl,type,src);gl.attachShader(program,part);gl.deleteShader(part);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'3D shader linking failed');
  gl.useProgram(program);
  // One contiguous GPU buffer retains the 12-byte quantized vertex footprint.
  const vertexBuffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(buffer,coords,faces-coords),gl.STATIC_DRAW);
  for(const [index,type,offset] of [[0,gl.UNSIGNED_SHORT,coords],[1,gl.BYTE,normals],[2,gl.UNSIGNED_BYTE,colours]]){
    gl.vertexAttribPointer(index,3,type,true,0,offset-coords);gl.enableVertexAttribArray(index);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(buffer,faces,geometry.drawIndices??indices),gl.STATIC_DRAW);
  if(gl.getError()!==gl.NO_ERROR)throw Error('Not enough memory for this model');
  const un=Object.fromEntries(['modelMin','modelExtent','eye','right','up','forward','lens','sunDirection','ambient','sunlight','hazeColour','hazeRange','waterTime','detailedScenery','turfGrain','turfMap','atlasCentre','atlasMetres','detailSky'].map(name=>[name,gl.getUniformLocation(program,name)]));
  gl.uniform3fv(un.modelMin,lo);gl.uniform3fv(un.modelExtent,extent);
  gl.uniform1f(un.waterTime,-1);
  gl.enable(gl.DEPTH_TEST);
  function applyLight(light){
    for(const name of ['sunDirection','ambient','sunlight','hazeColour','hazeRange'])gl.uniform3fv(un[name],light[name]);
    gl.uniform3fv(un.detailSky,light.sky);
      gl.clearColor(...light.sky,transparentSky?0:1);
  }
  applyLight(daylight);
  function refreshVertices(start,count) {
    gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER,6*start,new Uint16Array(buffer,coords+6*start,3*count));
  }
  let appearanceBuffer;
    function setDetailed(active){
      if(active && !appearanceBuffer){
        appearanceBuffer=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,appearanceBuffer);
        gl.bufferData(gl.ARRAY_BUFFER,globalThis.RoscommonScenery12.modelAppearance(geometry),gl.STATIC_DRAW);
        gl.vertexAttribPointer(3,3,gl.BYTE,false,0,0);
        gl.enableVertexAttribArray(3);
      }
      gl.uniform1i(un.detailedScenery,active?1:0);
    }
    function setTurfGrain(active){
      gl.uniform1i(un.turfGrain,active?1:0);
    }
    function drawTeeScenery() {
      if(geometry.drawIndices>indices)gl.drawElements(gl.TRIANGLES,geometry.drawIndices-indices,gl.UNSIGNED_INT,4*indices);
    }
    return {un,indices,baseIndices,contourEnd,applyLight,refreshVertices,setDetailed,setTurfGrain,drawTeeScenery};
}
// A depth-buffered software renderer keeps the same model usable in mobile
// webviews that disable WebGL. Colour and position decoding are done once.
function software(canvas,geometry,transparentSky=false,pond=false){
  const ctx=canvas.getContext('2d',{alpha:transparentSky});
  if(!ctx)throw Error('Canvas unavailable');
  const {buffer,count,coords,normals,colours,faces,indices,baseIndices,contourEnd,lo,extent}=geometry;
  const pos=new Uint16Array(buffer,coords,count*3),normal=new Int8Array(buffer,normals,count*3);
  const rgb=new Uint8Array(buffer,colours,count*3),ix=new Uint32Array(buffer,faces,geometry.drawIndices??indices);
  const xyz=new Float32Array(count*3),shade=new Uint32Array(count);
  const pondVertex=pond?new Uint8Array(count):null;
  const px=new Float32Array(count),py=new Float32Array(count),iz=new Float32Array(count),clip=new Uint8Array(count);
  const vx=new Float32Array(count),vy=new Float32Array(count),vz=new Float32Array(count);
  for(let i=0;i<count;i++){
    const j=i*3;
    if(pond)pondVertex[i]=rgb[j]===85&&rgb[j+1]===127&&rgb[j+2]===128;
    for(let k=0;k<3;k++)xyz[j+k]=lo[k]+pos[j+k]*(extent[k]/65535);
    const light=Math.max(0,(-.55*normal[j]-.36*normal[j+1]+.75*normal[j+2])/127);
    const r=Math.min(255,rgb[j]*(.66+.43*light))|0,g=Math.min(255,rgb[j+1]*(.73+.37*light))|0,b=Math.min(255,rgb[j+2]*(.78+.28*light))|0;
    shade[i]=(0xff000000|(b<<16)|(g<<8)|r)>>>0;
  }
  let appearance, detailedShade, detailedWater=false;
    let atmosphere=null,skyPixel=0xffe6d6ba,fogRGB=null;
  const pack=(r,g,b)=>(0xff000000|(b<<16)|(g<<8)|r)>>>0;
  function applyLight(light){
    atmosphere=light;detailedShade=null;
    const sky=light.sky.map(channel=>Math.round(channel*255));
    skyPixel=pack(...sky);
    fogRGB=light.hazeColour.map(channel=>Math.round(channel*255));
    const sun=light.sunDirection,norm=Math.hypot(...sun)*127;
    for(let i=0,j=0;i<count;i++,j+=3){
      const cosine=Math.max(0,(sun[0]*normal[j]+sun[1]*normal[j+1]+sun[2]*normal[j+2])/norm);
      const r=Math.min(255,rgb[j]*(light.ambient[0]+light.sunlight[0]*cosine))|0;
      const g=Math.min(255,rgb[j+1]*(light.ambient[1]+light.sunlight[1]*cosine))|0;
      const b=Math.min(255,rgb[j+2]*(light.ambient[2]+light.sunlight[2]*cosine))|0;
      shade[i]=pack(r,g,b);
    }
  }
  function fogged(color,depth){
    if(!atmosphere)return color;
    const [near,far,max]=atmosphere.hazeRange;
    const t=clamp((depth-near)/(far-near),0,1);
    if(!t)return color;
    const fog=t*t*(3-2*t)*max,clear=1-fog;
    return pack((color&255)*clear+fogRGB[0]*fog,((color>>>8)&255)*clear+fogRGB[1]*fog,(color>>>16&255)*clear+fogRGB[2]*fog);
  }
  let image,pixels,zbuffer;
  let w=0,h=0,f=0;
  let waterCount=0,waterAddress,waterBase,waterPhase,waterRect;
  function waveDetail(footprint){
    const t=clamp((footprint-1)/2.14,0,1);
    return 1-t*t*(3-2*t);
  }
  function cacheWater(eye,right,up,forward){
    // The hidden alpha marker survives only where a pond triangle won the depth test.
    waterCount=0;
    for(let k=0;k<pixels.length;k++)if(pixels[k]>>>24===254)waterCount++;
    if(!waterCount)return;
    if(!waterAddress||waterAddress.length<waterCount){
      const capacity=Math.min(w*h,Math.ceil(waterCount*1.25));
      waterAddress=new Uint32Array(capacity);waterBase=new Uint32Array(capacity);
      waterPhase=new Float32Array(capacity*6);
    }
    let minX=w,minY=h,maxX=0,maxY=0,i=0;
    for(let py=0;py<h;py++){
      const sy=(h/2-py-.5)/f;
      for(let px=0,k=py*w;px<w;px++,k++){
        if(pixels[k]>>>24!==254)continue;
        const sx=(px+.5-w/2)/f,depth=1/zbuffer[k];
        const rayX=forward[0]+sx*right[0]+sy*up[0],rayY=forward[1]+sx*right[1]+sy*up[1];
        const x=eye[0]+rayX*depth,y=eye[1]+rayY*depth;
        const a=.72*x+2.1*y+.8*Math.sin(.24*x+.18*y);
        const b=-.93*x+3.9*y+.62*Math.sin(.37*x-.14*y);
        const broad=.44*x+.05*y;
        // At a grazing angle the spacing between neighbouring samples can exceed
        // a ripple. Fade those crests into the broader lateral ripple at the tee.
        const rayZ=forward[2]+sx*right[2]+sy*up[2];
        const inverseZ=1/(Math.abs(rayZ)>.0001?rayZ:(rayZ<0?-.0001:.0001));
        const footprintX=depth/f*(Math.abs(right[0]-rayX*right[2]*inverseZ)+Math.abs(up[0]-rayX*up[2]*inverseZ));
        const footprintY=depth/f*(Math.abs(right[1]-rayY*right[2]*inverseZ)+Math.abs(up[1]-rayY*up[2]*inverseZ));
        const fadeA=waveDetail(.72*footprintX+2.1*footprintY),fadeB=waveDetail(.93*footprintX+3.9*footprintY);
        const fadeBroad=(1-fadeA)*waveDetail(.44*footprintX+.05*footprintY);
        const j=i*6;
        waterPhase[j]=Math.sin(a)*fadeA;waterPhase[j+1]=Math.cos(a)*fadeA;
        waterPhase[j+2]=Math.sin(b)*fadeB;waterPhase[j+3]=Math.cos(b)*fadeB;
        waterPhase[j+4]=Math.sin(broad)*fadeBroad;waterPhase[j+5]=Math.cos(broad)*fadeBroad;
        waterAddress[i]=k;waterBase[i++]=pixels[k]|0xff000000;
        minX=Math.min(minX,px);maxX=Math.max(maxX,px);
        minY=Math.min(minY,py);maxY=Math.max(maxY,py);
      }
    }
    waterRect=[minX,minY,maxX-minX+1,maxY-minY+1];
  }
  function paintWater(time){
    if(time<0){
      for(let i=0;i<waterCount;i++)pixels[waterAddress[i]]=waterBase[i];
      return;
    }
    const ca=Math.cos(1.35*time),sa=Math.sin(1.35*time),cb=Math.cos(2.08*time),sb=Math.sin(2.08*time);
    const cc=Math.cos(.73*time),sc=Math.sin(.73*time);
    for(let i=0,j=0;i<waterCount;i++,j+=6){
      const a=waterPhase[j]*ca-waterPhase[j+1]*sa+waterPhase[j+4]*cc-waterPhase[j+5]*sc;
      const b=waterPhase[j+2]*cb-waterPhase[j+3]*sb,crest=Math.max(0,.74*a+.26*b),colour=waterBase[i];
      const delta=(detailedWater?.37:1)*(7*a+4*b+19*crest**4)*clamp((colour>>>8&255)*2/255,.15,1.15);
      pixels[waterAddress[i]]=pack(clamp(Math.round((colour&255)+.85*delta),0,255),
        clamp(Math.round((colour>>>8&255)+delta),0,255),clamp(Math.round((colour>>>16&255)+1.03*delta),0,255));
    }
  }
  function triangle(x0,y0,z0,x1,y1,z1,x2,y2,z2,color){
    if(y0>y1){[x0,x1]=[x1,x0];[y0,y1]=[y1,y0];[z0,z1]=[z1,z0];}
    if(y1>y2){[x1,x2]=[x2,x1];[y1,y2]=[y2,y1];[z1,z2]=[z2,z1];}
    if(y0>y1){[x0,x1]=[x1,x0];[y0,y1]=[y1,y0];[z0,z1]=[z1,z0];}
    if(y2<=.5||y0>=h-.5||y2-y0<.001)return;
    if((x0<.5&&x1<.5&&x2<.5)||(x0>=w-.5&&x1>=w-.5&&x2>=w-.5))return;
    const yStart=Math.max(0,Math.ceil(y0-.5)),yEnd=Math.min(h,Math.ceil(y2-.5));
    const dx=(x2-x0)/(y2-y0),dz=(z2-z0)/(y2-y0);
    for(let y=yStart;y<yEnd;y++){
      const scan=y+.5;
      const first=scan<y1;
      const t=first?(scan-y0)/(y1-y0):(scan-y1)/(y2-y1);
      let l=x0+(scan-y0)*dx,r=first?x0+t*(x1-x0):x1+t*(x2-x1);
      let zl=z0+(scan-y0)*dz,zr=first?z0+t*(z1-z0):z1+t*(z2-z1);
      if(r<l){const x=r;r=l;l=x;const z=zr;zr=zl;zl=z;}
      const start=Math.max(0,Math.ceil(l-.5)),end=Math.min(w,Math.ceil(r-.5));
      if(start>=end)continue;
      const step=(zr-zl)/(r-l);
      let z=zl+(start+.5-l)*step,k=y*w+start;
      for(let x=start;x<end;x++,k++,z+=step){
        if(z>zbuffer[k]){zbuffer[k]=z;pixels[k]=color;}
      }
    }
  }
  function clipped(a,b,c,color){
    // Clip large ground triangles crossing the camera plane.
    const out=[];
    let previous=c;
    for(const current of [a,b,c]){
      if((vz[current]>.4)!==(vz[previous]>.4)){
        const t=(.4-vz[previous])/(vz[current]-vz[previous]);
        out.push([w/2+(vx[previous]+t*(vx[current]-vx[previous]))*f/.4,
          h/2-(vy[previous]+t*(vy[current]-vy[previous]))*f/.4,2.5]);
      }
      if(vz[current]>.4)out.push([px[current],py[current],iz[current]]);
      previous=current;
    }
    for(let k=1;k<out.length-1;k++)triangle(...out[0],...out[k],...out[k+1],color);
  }
  function raster(width,height,lens,eye,right,up,forward,focus,waterTime=-1,detailed=false,turfOnly=false){
    if(w!==width||h!==height){
      w=width;h=height;image=ctx.createImageData(w,h);pixels=new Uint32Array(image.data.buffer);zbuffer=new Float32Array(w*h);
    }
    f=h/2*lens;
      detailedWater=detailed;
      if(detailed){
        appearance??=globalThis.RoscommonScenery12.modelAppearance(geometry);
        detailedShade??=globalThis.RoscommonScenery12.gradeFaces(shade,appearance);
      }
      const activeShade=detailed?detailedShade:shade;
    const visibleVertices=detailed?count:(geometry.nativeCount??count);
    pixels.fill(transparentSky?0:skyPixel);zbuffer.fill(0);
    for(let i=0,j=0;i<visibleVertices;i++,j+=3){
      const x=xyz[j]-eye[0]+(detailed?appearance[j]/16:0);
        const y=xyz[j+1]-eye[1]+(detailed?appearance[j+1]/16:0),z=xyz[j+2]-eye[2];
      const d=vz[i]=x*forward[0]+y*forward[1]+z*forward[2];
      vx[i]=x*right[0]+y*right[1];vy[i]=x*up[0]+y*up[1]+z*up[2];
      if(d<=.4){clip[i]=16;continue;}
      const depth=iz[i]=1/d;
      px[i]=w/2+vx[i]*depth*f;py[i]=h/2-vy[i]*depth*f;
      clip[i]=(px[i]<0?1:px[i]>w?2:0)|(py[i]<0?4:py[i]>h?8:0);
    }
    const showRoll=focus==='roll';
    const visibleIndices=showRoll?indices:focus==='contours'?contourEnd:baseIndices;
    const end=detailed && geometry.drawIndices ? geometry.drawIndices : visibleIndices;
    for(let j=0;j<end;j+=3){
      if(j===visibleIndices && end>visibleIndices)j=indices;
      if(showRoll && j===baseIndices)j=contourEnd;
      const a=ix[j],b=ix[j+1],c=ix[j+2];
      if(clip[a]&clip[b]&clip[c])continue;
      const ca=!(clip[a]&16),cb=!(clip[b]&16),cc=!(clip[c]&16);
      let colour=atmosphere?fogged(activeShade[a],(vz[a]+vz[b]+vz[c])/3):activeShade[a];
      if(pond&&pondVertex[a])colour=(colour&0xffffff)|0xfe000000;
        else if((detailed || turfOnly) && normal[a*3+2]>114 && rgb[a*3+1]>117 && rgb[a*3+1]>1.03*rgb[a*3] && rgb[a*3+1]>1.17*rgb[a*3+2])
          colour=(colour&0xffffff)|0xfd000000;
      if(ca&&cb&&cc)triangle(px[a],py[a],iz[a],px[b],py[b],iz[b],px[c],py[c],iz[c],colour);
      else if(ca||cb||cc)clipped(a,b,c,colour);
    }
    if(detailed) globalThis.RoscommonScenery12.finishPixels(pixels,zbuffer,w,h,f,eye,right,up,forward,
        transparentSky?null:(atmosphere??daylight).sky);
    else if(turfOnly && raster.finishTurf)
      raster.finishTurf(pixels,zbuffer,w,h,f,eye,right,up,forward);
      if(pond){cacheWater(eye,right,up,forward);paintWater(waterTime);}
    ctx.putImageData(image,0,0);
    return waterCount>0;
  }
  raster.drawWater=time=>{
    if(!waterCount)return false;
    paintWater(time);ctx.putImageData(image,0,0,...waterRect);
    return true;
  };
  raster.refreshVertices=(start,n)=>{
    for(let i=3*start;i<3*(start+n);i++) xyz[i]=lo[i%3]+pos[i]*(extent[i%3]/65535);
  };
  raster.applyLight=applyLight;
  return raster;
}
// Expand the native triangle index stream once to the RGC1 renderer layout.
function expandOrbit(buffer) {
  const view = new DataView(buffer);
  if (view.byteLength < 36 || view.getUint32(0) !== 0x52474349) return buffer;
  const vertices = view.getUint32(4, true);
  const indices = view.getUint32(8, true);
  const faces = Math.ceil((36 + 12 * vertices) / 4) * 4;
  if (!vertices || !indices || indices % 3 || faces + 1 + indices > buffer.byteLength) {
    throw Error('Incomplete compact model');
  }
  const bytes = new Uint8Array(buffer);
  const end = faces + 4 * indices;
  const flags = bytes[faces];
  if (flags > 1) throw Error('Unrecognised compact geometry flags');
  const hasFooter = flags === 1;
  if (hasFooter && view.getUint32(bytes.length - 8) !== 0x47524e31) {
    throw Error('Missing compact geometry footer');
  }
  const limit = bytes.length - (hasFooter ? 8 : 0);
  const output = new Uint8Array(end + (hasFooter ? 8 : 0));
  output.set(bytes.subarray(0, faces));
  output[3] = 0x31;
  const outputView = new DataView(output.buffer);
  let nextVertex = 0;
  let offset = faces + 1;
  for (let i = 0; i < indices; i++) {
    let distance = 0;
    let factor = 1;
    let octet;
    do {
      if (offset >= limit || factor > 0x10000000) throw Error('Invalid compact face');
      octet = bytes[offset++];
      distance += (octet & 127) * factor;
      factor *= 128;
    } while (octet & 128);
    const index = nextVertex - distance;
    if (index < 0 || index >= vertices) throw Error('Invalid compact index');
    if (distance === 0) nextVertex++;
    outputView.setUint32(faces + i * 4, index, true);
  }
  if (offset !== limit) throw Error('Unexpected compact geometry');
  if (hasFooter) output.set(bytes.subarray(limit), end);
  return output.buffer;
}
// RGCP restores the vertices of an RGCI mesh. Repeated values refer to an
// earlier vertex and first occurrences draw from the position or normal table.
function restoreVertices(buffer) {
  const view = new DataView(buffer);
  if (buffer.byteLength < 4 || view.getUint32(0) !== 0x52474350) return buffer;
  const bytes = new Uint8Array(buffer);
  function invalid() { throw Error('Incomplete packed vertices'); }
  if (bytes.length < 45) invalid();
  const count = view.getUint32(4, true), indices = view.getUint32(8, true);
  const positions = view.getUint32(36, true), normals = view.getUint32(40, true);
  if (!count || !indices || indices % 3 || !positions || positions > count || !normals || normals > count ||
      45 + 5 * count + 6 * positions + 4 * normals + indices > bytes.length) invalid();
  const refs = new Uint32Array(count);
  let offset = 44;
  function readRefs(expected) {
    let fresh = 0;
    for (let i = 0; i < count; i++) {
      let distance = 0, factor = 1, octet;
      do {
        if (offset >= bytes.length || factor > 0x10000000) invalid();
        octet = bytes[offset++];
        distance += (octet & 127) * factor;
        factor *= 128;
      } while (octet & 128);
      if (distance > i) invalid();
      refs[i] = distance;
      if (!distance) fresh++;
    }
    if (fresh !== expected) invalid();
  }
  readRefs(positions);
  const positionTable = offset;
  offset += 6 * positions;
  if (offset > bytes.length) invalid();
  const coords = new Uint16Array(3 * count);
  const previous = [0, 0, 0];
  let unique = 0;
  for (let i = 0; i < count; i++) {
    const back = refs[i];
    for (let axis = 0; axis < 3; axis++) {
      if (back) coords[3*i + axis] = coords[3*(i-back) + axis];
      else {
        const lo = positionTable + 2*axis*positions + unique;
        const delta = bytes[lo] | (bytes[lo+positions] << 8);
        previous[axis] = (previous[axis] + delta) & 0xffff;
        coords[3*i + axis] = previous[axis];
      }
    }
    if (!back) unique++;
  }
  readRefs(normals);
  const normalTable = offset;
  offset += 4 * normals;
  const tail = offset + 3 * count;
  if (tail + 1 + indices > bytes.length) invalid();
  const faces = Math.ceil((36 + 12*count)/4)*4;
  const output = new Uint8Array(faces + bytes.length - tail);
  output.set(bytes.subarray(0, 36));
  output[3] = 0x49; // RGCI, including the original face stream and contour footer.
  new Uint16Array(output.buffer,36,3*count).set(coords);
  const n8 = new Int8Array(output.buffer,36+6*count,3*count);
  unique = 0;
  for (let i = 0; i < count; i++) {
    const back = refs[i], dest = 3*i;
    if (back) {
      const src = 3*(i-back);
      for (let axis = 0; axis < 3; axis++) n8[dest+axis] = n8[src+axis];
    } else {
      const flag = bytes[normalTable+unique], axis = flag % 3;
      if (flag > 5) invalid();
      const b = view.getInt8(normalTable+normals+unique);
      const c = view.getInt8(normalTable+2*normals+unique);
      const correction = view.getInt8(normalTable+3*normals+unique);
      const magnitude = Math.round(Math.sqrt(Math.max(0, 127*127-b*b-c*c))) + correction;
      if (magnitude < 0 || magnitude > 127) invalid();
      n8[dest+axis] = flag < 3 ? magnitude : -magnitude;
      n8[dest+(axis+1)%3] = b;
      n8[dest+(axis+2)%3] = c;
      unique++;
    }
  }
  output.set(bytes.subarray(offset,tail),36+9*count);
  output.set(bytes.subarray(tail),faces);
  return output.buffer;
}
async function model(source,signal){
  function decode(buffer) {
    const geometry=expandOrbit(restoreVertices(buffer));
    layout(geometry);
    return geometry;
  }
  try {
    const response=await fetch(source.url || source,{signal});
    if(!response.ok)throw Error('Model download failed');
    let buffer=await response.arrayBuffer();
    const start=new Uint8Array(buffer,0,Math.min(buffer.byteLength,2));
    if(start[0]===31 && start[1]===139){
      const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'),{signal});
      buffer=await new Response(stream).arrayBuffer();
    }
    return decode(buffer);
  } catch(error) {
    if(signal.aborted || !source.parts)throw error;
  }
  // Same packed geometry, split into small static text assets for mobile hosts
  // that cannot deliver or decompress the binary response.
  const chunks=await Promise.all(source.parts.map(async url=>{
    const response=await fetch(url,{signal});
    if(!response.ok)throw Error('Model download failed');
    return atob(await response.json());
  }));
  if(chunks.reduce((total,chunk)=>total+chunk.length,0)!==source.packedBytes)throw Error('Incomplete model download');
  const packed=new Uint8Array(source.packedBytes);
  let offset=0;
  for(const chunk of chunks){
    for(let i=0;i<chunk.length;i++)packed[offset++]=chunk.charCodeAt(i);
  }
  return decode(packed.buffer);
}

export {clamp, standingLens, teePerspective, openGroundAt, layout, upload, software, model, suppressBakedFlag};
  // Pick the actual ground seen by this camera ray. Roofs, tree crowns and
  // the flag can sit above the playable surface at the very same x/y.
  function groundUnderRay(model,eye,dir,pinMesh){
    const {buffer,count,coords,faces,baseIndices,lo,extent}=model;
    const pos=new Uint16Array(buffer,coords,count*3),ix=new Uint32Array(buffer,faces,baseIndices);
    const groups=groundGroups(model,pos,ix);
    const e=eye.map((v,k)=>(v-lo[k])*65535/extent[k]),d=dir.map((v,k)=>v*65535/extent[k]);
    let near=.4,far=Infinity;
    for(let k=0;k<3;k++){
      if(Math.abs(d[k])<1e-9){if(e[k]<0||e[k]>65535)return null;continue;}
      const a=-e[k]/d[k],b=(65535-e[k])/d[k];
      near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
    }
    if(far<near)return null;
    const x0=e[0]+near*d[0],x1=e[0]+far*d[0],y0=e[1]+near*d[1],y1=e[1]+far*d[1];
    const left=Math.min(x0,x1),right=Math.max(x0,x1),bottom=Math.min(y0,y1),top=Math.max(y0,y1);
    const hits=[],pinStart=pinMesh ? pinMesh.firstTriangle*3 : -1;
    for(let first=0,j=0;first<baseIndices;first+=groundBatch,j+=4){
      if(left>groups[j+2]||right<groups[j]||bottom>groups[j+3]||top<groups[j+1])continue;
      const end=Math.min(baseIndices,first+groundBatch);
      for(let i=first;i<end;i+=3){
        if(pinMesh && i>=pinStart && i<pinStart+pinMesh.triangles*3)continue;
        const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
        const ax=pos[a],ay=pos[a+1],az=pos[a+2];
        const ux=pos[b]-ax,uy=pos[b+1]-ay,uz=pos[b+2]-az;
        const vx=pos[c]-ax,vy=pos[c+1]-ay,vz=pos[c+2]-az;
        const nz=ux*vy-uy*vx;if(nz<=0)continue;
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,den=nx*d[0]+ny*d[1]+nz*d[2];
        if(Math.abs(den)<1e-9)continue;
        const depth=(nx*(ax-e[0])+ny*(ay-e[1])+nz*(az-e[2]))/den;
        if(depth<near || depth>far)continue;
        const px=e[0]+depth*d[0]-ax,py=e[1]+depth*d[1]-ay;
        const u=(px*vy-py*vx)/nz,v=(ux*py-uy*px)/nz;
        if(u>=-1e-8 && v>=-1e-8 && u+v<=1+1e-8)hits.push(depth);
      }
    }
    for(const depth of hits.sort((a,b)=>a-b)){
      const point=eye.map((v,k)=>v+depth*dir[k]);
      const floor=openGroundAt(model,[point[1],point[0]],pinMesh,false,true);
      if(floor && Math.abs(floor[2]-point[2])<.025)return floor;
    }
    return null;
  }
export {groundUnderRay};
