import {mountGuestGround} from './guest-ground.js?v=ux-r451241r3';
import {createSponsorBoard} from './sponsor-board.js?v=ux-r451241r3';
import {meshOccludesBoard} from './sponsor-visibility.js?v=ux-r451241r3';
import {standingLens} from './ground-models/ground-engine.js?v=ux-r451241r3';

const boardWidth = 560, boardHeight = 430;
const metresPerPixel = 3.45 / boardWidth;
const shadowHeight = 160;

function dot(a,b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function difference(a,b) { return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]; }
function offset(p,u,distance) { return p.map((v,i)=>v+u[i]*distance); }
function scale(p,factor) { return p.map(v=>v*factor); }
function axes(yaw,pitch) {
  const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
  return {forward:[-sy*cp,cy*cp,-sp],right:[cy,sy,0],up:[-sy*sp,cy*sp,cp]};
}

function placeBoard({teeOrigin:origin,target,groundAt,hole}, candidates=[[4.7,3.2],[5.3,3.8],[3.9,2.85],[4.4,2.6],[3.6,2.2]]) {
  if (!origin) return null;
  const length=Math.hypot(target[0]-origin[0],target[1]-origin[1]);
  const forward=[(target[0]-origin[0])/length,(target[1]-origin[1])/length,0];
  const right=[forward[1],-forward[0],0];
  const dryGround=(x,y)=>{
    if (hole.waters?.some(ring=>window.CourseMap.pointInOutline(ring,[y,x],true))) return null;
    return groundAt(x,y);
  };

  function footprint(side,along,across) {
    const guess=offset(offset(origin,forward,along),right,side*across);
    const centre=dryGround(guess[0],guess[1]);
    if (!centre) return null;
    const dx=centre[0]-origin[0], dy=centre[1]-origin[1], range=Math.hypot(dx,dy);
    // The sign faces the tee at a slight angle, so the two posts have
    // different depths even while looking directly towards the board.
    const skew=.10*side;
    const tangent=[(dy*Math.cos(skew)+dx*Math.sin(skew))/range,
      (-dx*Math.cos(skew)+dy*Math.sin(skew))/range,0];
    const left=offset(centre,tangent,(67-boardWidth/2)*metresPerPixel);
    const rightFoot=offset(centre,tangent,(493-boardWidth/2)*metresPerPixel);
    const feet=[dryGround(left[0],left[1]),dryGround(rightFoot[0],rightFoot[1])];
    if (feet.some(p=>!p) || Math.abs(feet[0][2]-feet[1][2])>.44 ||
        Math.abs(centre[2]-origin[2])>1.1) return null;
    const middle=offset(origin,difference(centre,origin),.5);
    if (!groundAt(middle[0],middle[1])) return null;
    // Keep both posts in contact on sloping turf. World units are
    // [right of play, along hole, metres above datum].
    const stepX=scale(tangent,metresPerPixel);
    stepX[2]=(feet[1][2]-feet[0][2])/(493-67);
    const base=offset(feet[0],stepX,-67);
    const stepY=[0,0,-metresPerPixel];
    const face={origin:offset(base,stepY,-boardHeight),stepX,stepY,width:boardWidth,height:boardHeight};
    const groundForward=[dx/range,dy/range,0];
    const end=offset(offset(centre,groundForward,1.12),tangent,.48);
    const shadowEnd=groundAt(end[0],end[1]);
    const depthStep=scale([end[0]-centre[0],end[1]-centre[1],(shadowEnd?.[2]??centre[2])-centre[2]],1/120);
    const shadow={origin:offset(base,depthStep,-27),stepX,stepY:depthStep,width:boardWidth,height:shadowHeight};
    return {face,shadow,side};
  }

  for (const [along,across] of candidates) {
    for (const side of [-1,1]) {
      const spot=footprint(side,along,across);
      if (spot) return spot;
    }
  }
  return null;
}

function corners(plane) {
  const {origin:p,stepX,stepY,width,height}=plane;
  const r=offset(p,stepX,width), b=offset(p,stepY,height);
  return [p,r,b,offset(r,stepY,height)];
}

// Project a real world plane into CSS pixels. Homogeneous depth in the last
// row gives the text and the two feet the same perspective as the mesh.
function projectPlane(plane,element,view) {
  const {width:w,height:h,right,up,forward,lens,eye}=view;
  const p=difference(plane.origin,eye),u=plane.stepX,v=plane.stepY;
  const f=h*lens/2, z=dot(p,forward), du=dot(u,forward), dv=dot(v,forward);
  const xDepth=du*plane.width,yDepth=dv*plane.height;
  const near=z+Math.min(0,xDepth)+Math.min(0,yDepth);
  if (near<.2) { element.style.visibility='hidden'; return; }
  const term=(delta,d)=>[(w*d/2+f*dot(delta,right))/z,(h*d/2-f*dot(delta,up))/z,0,d/z];
  const matrix=[...term(u,du),...term(v,dv),0,0,1,0,...term(p,z)];
  const corners=[[0,0],[plane.width,0],[plane.width,plane.height],[0,plane.height]].map(([x,y])=>{
    const d=1+matrix[3]*x+matrix[7]*y;
    return [(matrix[12]+matrix[0]*x+matrix[4]*y)/d,(matrix[13]+matrix[1]*x+matrix[5]*y)/d];
  });
  const xs=corners.map(v=>v[0]),ys=corners.map(v=>v[1]);
  if (Math.max(...xs)<0 || Math.min(...xs)>w || Math.max(...ys)<0 || Math.min(...ys)>h ||
      Math.max(...xs)-Math.min(...xs)<2) {
    element.style.visibility='hidden';
    return;
  }
  element.style.visibility='visible';
  element.style.transform='matrix3d('+matrix.join(',')+')';
  return matrix;
}

// Clip the painted front panel, excluding the legs, to the actual viewport.
// A tiny sliver or a sign turned out of view must not become a focus stop.
function panelCanBeOpened(matrix,width,height) {
  if (!matrix) return false;
  const panelHeight=357;
  let outline=[[0,0],[boardWidth,0],[boardWidth,panelHeight],[0,panelHeight]].map(([x,y])=>{
    const d=1+matrix[3]*x+matrix[7]*y;
    return [(matrix[12]+matrix[0]*x+matrix[4]*y)/d,(matrix[13]+matrix[1]*x+matrix[5]*y)/d];
  });
  for (const [axis,bound,sign] of [[0,0,1],[0,width,-1],[1,0,1],[1,height,-1]]) {
    const clipped=[];
    let a=outline.at(-1), da=(a[axis]-bound)*sign;
    for (const b of outline) {
      const db=(b[axis]-bound)*sign;
      if ((da<0)!==(db<0)) {
        const t=da/(da-db);
        clipped.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
      }
      if (db>=0) clipped.push(b);
      a=b; da=db;
    }
    if (clipped.length<3) return false;
    outline=clipped;
  }
  let twiceArea=0;
  let a=outline.at(-1);
  for (const b of outline) { twiceArea+=a[0]*b[1]-a[1]*b[0]; a=b; }
  const xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1]);
  return Math.abs(twiceArea)>=450 && Math.max(...xs)-Math.min(...xs)>=12 && Math.max(...ys)-Math.min(...ys)>=12;
}

function fairwayFrame(context,placement,width,height) {
  const {camera,eye}=context;
  if (!context.fromTee) return {yaw:camera.yaw,pitch:camera.pitch,lens:standingLens};
  const {face,side}=placement;
  const edges=corners(face);
  const centre=offset(offset(face.origin,face.stepX,boardWidth/2),face.stepY,boardHeight/2);
  const delta=difference(centre,eye);
  const boardYaw=-Math.atan2(delta[0],delta[1]);
  const pitch=camera.pitch;
  const aspect=width/height;
  const blend=Math.max(0,Math.min(1,(aspect-1)/.75));
  // Leave the line to the green open, and allow room above/below both
  // posts when a device is rotated into a very short landscape stage.
  const faceWidth=.49-.16*blend;
  const fraction=Math.min(faceWidth,.78*height/width*boardWidth/boardHeight);
  const margin=.045;
  const centreX=.5+side*Math.min(.5-(margin+fraction/2),fraction*.60);
  // Preserve the original green-facing heading whenever it already shows
  // the complete sign alongside the fairway.
  const native=axes(camera.yaw,pitch);
  const fits=edges.every(p=>{
    const ray=difference(p,eye),depth=dot(ray,native.forward);
    return depth>0 && Math.abs(dot(ray,native.right)/depth*standingLens/aspect)<=1-2*margin &&
      Math.abs(dot(ray,native.up)/depth*standingLens)<=.90;
  });
  if (fits) return {yaw:camera.yaw,pitch,lens:standingLens};
  let lens=1.45,yaw=boardYaw;
  for (let i=0;i<5;i++) {
    const {forward,right}=axes(yaw,pitch);
    const projected=edges.map(p=>{
      const d=difference(p,eye);
      return dot(d,right)/dot(d,forward);
    });
    const lo=Math.min(...projected), hi=Math.max(...projected);
    lens=fraction*2*aspect/(hi-lo);
    const current=(hi+lo)/2, desired=(centreX-.5)*2*aspect/lens;
    yaw+=Math.atan(desired)-Math.atan(current);
  }
  return {yaw,pitch,lens};
}

function backOfBoard() {
  const back=document.createElement('div');
  back.className='sponsor-board sponsor-board-back';
  back.setAttribute('role','img');
  back.setAttribute('aria-label','Back of the tee sign');
  back.innerHTML='<span class="sponsor-board-post left"></span><span class="sponsor-board-post right"></span>';
  const backing=document.createElement('span');
  Object.assign(backing.style,{position:'absolute',inset:'0 0 auto',height:'357px',background:'#52604b',
    border:'4px solid #354437',borderRadius:'4px',boxShadow:'inset 0 12px #485642,inset 0 -12px #485642'});
  back.append(backing);
  return back;
}

function mountBoard(context,{number,tee,unit,scorecard}) {
  const placement=placeBoard(context);
  if (!placement) return null;
  const {face}=placement;
  const centre=offset(offset(face.origin,face.stepX,boardWidth/2),face.stepY,boardHeight/2);
  const toEye=difference(context.eye,centre);
  const viewerSide=toEye[0]*face.stepX[1]-toEye[1]*face.stepX[0];
  const front=viewerSide>0;
  // Eye position is fixed during a look-around, so visibility belongs to
  // the viewpoint, independent of pan, pinch or a change of distance units.
  const quad=[face.origin,offset(face.origin,face.stepX,boardWidth)];
  const panelHeight=357;
  quad.push(offset(quad[1],face.stepY,panelHeight),offset(quad[0],face.stepY,panelHeight));
  if (Math.abs(viewerSide)<.0002 || meshOccludesBoard(context.geometry,context.eye,quad)) return null;
  let teeBoard=null;
  if(number===12 && context.fromTee && front) {
    const candidate=placeBoard(context,[[12,7],[10,6],[9,5.6]]);
    if(candidate) {
      const f=candidate.face, r=offset(f.origin,f.stepX,boardWidth);
      const corners=[f.origin,r,offset(r,f.stepY,panelHeight),offset(f.origin,f.stepY,panelHeight)];
      if(!meshOccludesBoard(context.geometry,context.eye,corners))teeBoard=candidate;
    }
  }
  const layer=document.createElement('div');
  layer.className='sponsor-scene';
  Object.assign(layer.style,{position:'absolute',inset:'0',overflow:'hidden',pointerEvents:'none'});
  const shadow=document.createElement('div');
  shadow.setAttribute('aria-hidden','true');
  Object.assign(shadow.style,{width:boardWidth+'px',height:shadowHeight+'px',
    background:'radial-gradient(ellipse 4.5% 13% at 12% 17%,#17261999,transparent),radial-gradient(ellipse 4.5% 13% at 88% 17%,#17261999,transparent),radial-gradient(ellipse 49% 39% at 51% 56%,#182c1b65 15%,#182c1b41 64%,transparent 100%)'});
  const frame=document.createElement('div');
  frame.className='sponsor-board-plane';
  Object.assign(frame.style,{width:boardWidth+'px',height:boardHeight+'px'});
  for (const element of [shadow,frame]) {
    Object.assign(element.style,{position:'absolute',left:'0',top:'0',transformOrigin:'0 0',visibility:'hidden',pointerEvents:'none'});
  }
  let figure,readButton;
  function setUnit(selected) {
    if (!front) return;
    const updated=createSponsorBoard({number,tee,unit:selected,scorecard});
    if (readButton) {
      readButton.setAttribute('aria-description',updated.getAttribute('aria-label'));
      updated.setAttribute('aria-hidden','true');
    }
    if (figure) figure.replaceWith(updated); else frame.append(updated);
    figure=updated;
  }
  if (front) {
    readButton=document.createElement('button');
    readButton.type='button';
    readButton.className='sponsor-board-open';
    readButton.setAttribute('data-read-board',String(number));
    readButton.setAttribute('aria-haspopup','dialog');
    readButton.setAttribute('aria-label','Enlarge sponsor board for hole '+number);
    readButton.title='Enlarge sponsor board';
    readButton.hidden=true;
    readButton.disabled=true;
    setUnit(unit);
    frame.append(readButton);
  } else frame.replaceChildren(backOfBoard());
  layer.append(shadow,frame);
  context.host.append(layer);
  return {
    readButton,
    responsiveLens:context.fromTee,
    framing:(w,h)=>fairwayFrame(context,placement,w,h),
    draw(view) {
      const board=teeBoard && globalThis.RoscommonScenery12?.enabled ? teeBoard : placement;
      projectPlane(board.shadow,shadow,view);
      const matrix=projectPlane(board.face,frame,view);
      if (readButton) {
        const available=panelCanBeOpened(matrix,view.width,view.height);
        if (!available && document.activeElement===readButton) context.focusLook();
        readButton.hidden=!available;
        readButton.disabled=!available;
      }
    },
    setUnit,
    destroy:()=>layer.remove()
  };
}

export async function mountGroundWithSponsor(host,options) {
  let board,unit=options.unit;
  const ground=await mountGuestGround(host,options,context=>{
    board=mountBoard(context,{...options,unit});
    return board;
  });
  return {
    ...ground,
    setUnit(next) {
      unit=next;
      board?.setUnit(unit);
    }
  };
}
