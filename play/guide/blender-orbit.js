// LOADED BY: the Shot Tracker's 3D view in a round (play/app.js -> play/guide/hole-one.js).
// NOT the welcome flyover: that uses model/blender-orbit.js, which differs.
// 3D is locked (D-010): change neither copy without Daniel's yes.
/* WebGL orbit of the geometry exported from the current hole’s Blender scene.
   Coordinates in metres: x right of play, y towards the green, z above 39 m. */
(() => {
  'use strict';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const xyz=([along,side,height])=>[side,along,height];
  function roadsideCamera(roadside,origin,greenCentre){
    const anchors=roadside.anchors;
    const guides=[
      ['road','Road','#e2e4de'],
      ['drain','Inside drain','#a8ded9'],
      ['boundary','Boundary corner','#ffd097']
    ].map(([key,label,color])=>{
      const [s,t,z]=anchors[key];
      return {point:[s,t,z-origin],label,color,preferRight:key==='drain'};
    });
    const points=[greenCentre,...Object.values(anchors).map(([s,t,z])=>[t,s,z-origin])];
    const [cornerS,cornerT,cornerZ]=anchors.boundary;
    // Include both arms of the turn behind the green, as well as the pond.
    for(const [i,[s,t]] of roadside.boundary.points.entries()){
      if(Math.hypot(s-cornerS,t-cornerT)<=28 || (i>roadside.boundary.cornerIndex && t<=greenCentre[0]+8)){
        points.push([t,s,cornerZ-origin]);
      }
    }
    const [roadS,,roadZ]=anchors.road;
    for(const [s,t] of roadside.road.points){
      if(s>=roadS-32 && s<roadS)points.push([t,s,roadZ-origin]);
    }
    // Face along the roadside leg. The lane reads vertically and the rear return
    // runs across the frame, matching the orientation of the aerial reference.
    return landmarkCamera(points,guides,.40,1.16,62);
  }
  function shedCamera(shed,holeData){
    const origin=holeData?.heightOrigin??39;
    const {shed:roof,yard,boundary}=shed.anchors;
    const local=([s,t,z])=>[s,t,z-origin];
    const guides=[
      {point:local(roof),label:'Greenkeepers’ sheds',color:'#f6e4b6'},
      {point:local(boundary),label:'Internal OB',color:'#fbf9f0',preferRight:true}
    ];
    const points=[xyz(local(roof)),...shed.boundary.points.map(([s,t])=>[t,s,yard[2]-origin])];
    // Include the near edge of the 8th fairway so the yard is legible from play.
    const fairway=holeData?.fairways?.[0];
    if(fairway?.length){
      const dist=([s,t])=>Math.hypot(s-yard[0],t-yard[1]);
      const edge=fairway.reduce((near,p)=>dist(p)<dist(near)?p:near);
      points.push([edge[1],edge[0],yard[2]-origin]);
    }
    return landmarkCamera(points,guides,.35,1.16,66);
  }
  function landmarkCamera(points,guides,yaw,pitch,distance,focusPoint){
    const ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const mid=values=>(Math.max(...values)+Math.min(...values))/2;
    const across=mid(points.map(([x,y])=>x*ca+y*sa)),along=mid(points.map(([x,y])=>-x*sa+y*ca));
    const target=focusPoint||[across*ca-along*sa,across*sa+along*ca,mid(points.map(p=>p[2]))];
    const frame=points.map(p=>{
      const x=p[0]-target[0],y=p[1]-target[1],z=p[2]-target[2],along=-x*sa+y*ca;
      return {x:x*ca+y*sa,y:along*sp+z*cp,depth:along*cp-z*sp};
    });
    return {target,yaw,pitch,distance,guides,fit(aspect,h,lens){
      const w=aspect*h,margin=clamp(w*.06,18,30);
      const horizontal=aspect*Math.max(.5,1-2*margin/w),vertical=Math.max(.24,1-116/h);
      const required=Math.max(...frame.map(p=>lens*Math.max(Math.abs(p.x)/horizontal,Math.abs(p.y)/vertical)-p.depth));
      return Math.max(1,required/distance);
    }};
  }
  const standingEyeHeight=1.65;
  const groundEyeHeight=2.55;
  const groundPitchBias=0.036;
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
  function teePerspective(ground,centre,isGround=false){
    const h=isGround?groundEyeHeight:standingEyeHeight;
    let ex=ground[0],ey=ground[1];
    if(isGround){
      const tdx=centre[0]-ground[0],tdy=centre[1]-ground[1],tahead=Math.hypot(tdx,tdy)||1;
      const fx=tdx/tahead,fy=tdy/tahead,rx=fy,ry=-fx;
      // Trail-shoulder caddie offset: keeps the ball on-screen in the foreground fairway so the 3D arc launches cleanly off the turf.
      ex=ground[0]+rx*1.05-fx*4.2;
      ey=ground[1]+ry*1.05-fy*4.2;
    }
    const eye=[ex,ey,ground[2]+h];
    const dx=centre[0]-eye[0],dy=centre[1]-eye[1],ahead=Math.hypot(dx,dy);
    const basePitch=Math.atan2(eye[2]-centre[2],ahead);
    return {eye,yaw:-Math.atan2(dx,dy),pitch:isGround?basePitch+groundPitchBias:basePitch};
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
  // Exactly the same view basis and perspective divide as the mesh shaders.
  // Coordinates outside the frustum have no on-screen ground anchor.
  function projectedGround(point,eye,right,up,forward,lens,aspect,width,height) {
    const dx=point[0]-eye[0],dy=point[1]-eye[1],dz=point[2]-eye[2];
    const dot=v=>dx*v[0]+dy*v[1]+dz*v[2];
    const depth=dot(forward);
    if(depth<=.4)return null;
    const x=dot(right)*lens/(depth*aspect),y=dot(up)*lens/depth;
    if(Math.abs(x)>1 || Math.abs(y)>1)return null;
    return {x:(1+x)*width/2,y:(1-y)*height/2};
  }
  // Keep the original flag and pole as one depth-tested mesh. Moving only
  // their exported vertices avoids a second flag at the old green centre.
  function flagPositioner(g,spec,centre) {
    if(!spec)return null;
    const {firstVertex:start,vertices:count,firstTriangle,triangles}=spec;
    if(start+count>g.count || (firstTriangle+triangles)*3>g.indices)return null;
    const indices=new Uint32Array(g.buffer,g.faces+12*firstTriangle,3*triangles);
    if(!indices.every(i=>i>=start && i<start+count))return null;
    const pos=new Uint16Array(g.buffer,g.coords+6*start,3*count),original=pos.slice();
    const base=openGroundAt(g,centre,spec);
    if(!base || Math.abs(g.lo[0]+original[0]*g.extent[0]/65535-base[0])>1)return null;
    let last=[0,0,0];
    return function(target,renderer){
      const delta=base.map((v,i)=>target?Math.round((target[i]-v)*65535/g.extent[i]):0);
      if(delta.every((v,i)=>v===last[i]))return;
      for(let i=0;i<pos.length;i++)pos[i]=original[i]+delta[i%3];
      renderer?.refreshVertices(start,count);
      last=delta;
    };
  }
  function cameras(n,scene,aspect,unit){
    const tee=xyz(scene.tee),centre=xyz(scene.centre),landing=xyz(scene.landing);
    const length=Math.hypot(centre[0]-tee[0],centre[1]-tee[1]);
    const midpoint=tee.map((v,i)=>(v+centre[i])/2);
    if(n===18)return {
      clubhouse:{target:[-2,405,9],yaw:-.25,pitch:.33,distance:84},
      green:{target:[0,389,5],yaw:-.35,pitch:.60,distance:94},
      landing:{target:[-8,244,6],yaw:-.43,pitch:.54,distance:120},
      hole:{target:[-8,208,6],yaw:-.12,pitch:1.10,distance:510}
    };
    const presets={
      green:{target:centre,yaw:-.35,pitch:.65,distance:68},
      landing:{target:landing,yaw:-.42,pitch:.69,distance:clamp(length*.45,65,145)},
      hole:{target:midpoint,yaw:-.10,pitch:1.13,distance:Math.max(150,length*1.37)}
    };
    if(scene.standOnTee)presets.stand=teePerspective(tee,centre);
    const holeData=window.CourseMap?.holeData(n);
    if(n===1 && holeData?.trees?.some(tree=>tree.featured)){
      const points=[],guides=[];
      for(const tree of holeData.trees.filter(tree=>tree.featured)){
        const [s,t]=tree.point,z=window.CourseProfile.heightAt(holeData,tree.point)-holeData.heightOrigin;
        points.push([t,s,z],[t,s,z+tree.height],[t-tree.radiusRight,s,z+tree.height*.62],
          [t+tree.radiusRight,s,z+tree.height*.62],[t,s-tree.radiusAlong,z],[t,s+tree.radiusAlong,z]);
        guides.push({point:[s,t,z+tree.height],label:tree.label,preferRight:t>0,color:'#d5e2b5'});
      }
      presets.trees=landmarkCamera(points,guides,0,.76,78);
    }
    if([4,5,6,10,13,14,15,16,17].includes(n) && holeData){
      const ground=([s,t])=>[t,s,(window.Terrain3D.detailHeight(holeData,s,t)??(holeData.heightOrigin+tee[2]))-holeData.heightOrigin];
      const surface=[[0,0],...holeData.teeOutline,...holeData.greenOutline,...holeData.fairways.flat(),...holeData.bunkers.flat()];
      // Use the long diagonal in a short landscape stage. Keep the entire
      // starting tee and green clear of the camera controls in either layout.
      presets.hole=landmarkCamera(surface.map(ground),null,aspect>1.2?1.03:.18,1.22,holeData.par===3?100:170);
      if(holeData.approachVegetation?.length){
        const points=holeData.approachVegetation.flatMap(f=>{
          const [x,y,z]=ground(f.point);
          return [...f.ring.map(ground),[x,y,z+f.height]];
        });
        const guides=window.CourseMap.approachMarks(holeData,unit).map(({point,lift,...mark})=>{
          const [x,y,z]=ground(point);
          return {...mark,point:[y,x,z+lift]};
        });
        presets.landmarks=landmarkCamera(points,guides,0,.82,82);
      }
      if(holeData.roughPatches?.length){
        const points=holeData.roughPatches.flatMap(patch=>patch.ring.map(ground));
        const guides=holeData.roughPatches.map(patch=>{
          const [x,y,z]=ground(patch.labelPoint);
          return {point:[y,x,z+.4],label:patch.name,color:'#e4cc8b',preferRight:x>0};
        });
        presets.rough=landmarkCamera(points,guides,0,1.10,80);
      }
      if(n===5 || n===6 || n===10 || n===13 || n===14 || n===15 || n===16 || n===17){
        const greenComplex=[...holeData.greenOutline,...holeData.bunkers.flat()];
        if(holeData.bunkerStudy){
          const front=Math.min(...holeData.greenOutline.map(p=>p[0]));
          const approach=holeData.fairways.flat().filter(([s])=>s>=front-32);
          const guides=window.CourseMap.bunkerMarks(holeData).map(({point,...mark})=>{
            const [x,y,z]=ground(point);
            return {...mark,point:[y,x,z+.3]};
          });
          presets.bunkers=landmarkCamera([...greenComplex,...approach].map(ground),guides,0,.93,50);
        }
        presets.green=landmarkCamera(greenComplex.map(ground),null,-.14,.88,40);
      }
    }
    if(holeData?.teeChannel){
      const crossing=holeData.teeChannel,datum=holeData.heightOrigin??39;
      const local=([s,t])=>[s,t,(window.Terrain3D?.detailHeight(holeData,s,t)??datum)-datum];
      const points=[...crossing.sections.flatMap(v=>v.outline),...crossing.crossings.flatMap(v=>v.outline),
        ...(holeData.additionalTees??[]).flatMap(tee=>tee.outline)];
      const guides=window.CourseMap.teeCrossingMarks(crossing).map(({point,...v})=>{
        const p=local(point);p[2]+=.70;return {...v,point:p};
      });
      presets.crossing=landmarkCamera(points.map(p=>xyz(local(p))),guides,-.80,.75,55);
    }
    if(n===7&&holeData?.greenChannel){
      const channel=holeData.greenChannel,datum=holeData.heightOrigin??39;
      const local=([s,t])=>[s,t,(window.Terrain3D?.detailHeight(holeData,s,t)??(datum+centre[2]))-datum];
      const sand=holeData.bunkers.filter(ring=>ring.some(([s,t])=>Math.hypot(s-holeData.centre[0],t-holeData.centre[1])<42));
      const points=[...channel.outline,...channel.crossings.flatMap(c=>c.outline),...holeData.greenOutline,...sand.flat()].map(p=>xyz(local(p)));
      const marks=window.CourseMap.channelMarks(channel).map(({point,...mark})=>{
        const anchor=local(point);anchor[2]+=.16;return {...mark,point:anchor};
      });
      // Frame the native study target, lifting the phone view enough to see
      // both crossings and to read the face over the front collar trees.
      presets.channel=landmarkCamera(points,marks,8*Math.PI/180,35*Math.PI/180,56.3,[-4.10,402.605,8.304]);
    }
    const roll=n===3 && holeData?.fairwayRoll;
    if(roll){
      // The native camera looks through the flanking trees from the tee side.
      // Fit their crowns and the measured ground on each phone aspect ratio.
      const points=[...roll.band,...roll.profile].map(xyz);
      const target=xyz(roll.anchor);
      const flanks=holeData.trees.filter(tree=>tree.id==='dip-left'||tree.id==='dip-right');
      for(const tree of flanks){
        const [s,t]=tree.point;
        const ground=window.Terrain3D?.detailHeight(holeData,s,t);
        const z=ground==null?target[2]:ground-(holeData.heightOrigin??39);
        points.push([t,s,z],[t,s,z+tree.height]);
        for(const side of [-1,1])for(const along of [-1,1]){
          points.push([t+side*tree.radiusRight,s+along*tree.radiusAlong,z+.65*tree.height]);
        }
      }
      target[0]+=1.2;target[2]+=2.7;
      presets.roll=landmarkCamera(points,[],Math.atan2(6,46),Math.atan2(10,Math.hypot(6,46)),Math.hypot(6,46,10),target);
      presets.roll.description='Fairway roll at true scale. '+(flanks.length===2?'One tree stands on the left and one on the right, with scattered trees farther into the right rough. ':'')+'The amber line traces the roll across the fairway. The pale centre section runs downhill towards the green.';
    }
    if(n===12 && scene.roadside)presets.roadside=roadsideCamera(scene.roadside,holeData?.heightOrigin??39,centre);
    if(n===8 && scene.shed)presets.shed=shedCamera(scene.shed,holeData);
    const {contours}=scene;
    if(contours){
      const {centre}=contours.spots;
      let description='Green contours at '+contours.interval+' metre intervals.';
      const arrow=contours.arrows[0];
      if(arrow){
        const downhill=window.CourseMap.fallDirection(arrow);
        description+=' The arrow points downhill towards the '+downhill+' as viewed from the tee.';
      }
      // Tee-side, high enough to read the entire green in a narrow phone view.
      const pitch=1.20,distance=41,cp=Math.cos(pitch),sp=Math.sin(pitch);
      const edge=contours.outline.map(([along,,z])=>{
        const y=along-centre[0],height=z-centre[2]+.20;
        return {up:y*sp+height*cp,depth:y*cp-height*sp};
      });
      presets.contours={target:xyz([centre[0],centre[1],centre[2]-contours.origin]),yaw:0,pitch,distance,description,
        fit(aspect,cssHeight,lens){
          // Leave room for the camera buttons above and below the green in landscape.
          const clearFraction=Math.max(.22,1-2*56/cssHeight);
          const vertical=Math.max(...edge.map(p=>Math.abs(p.up)*lens/clearFraction-p.depth));
          return Math.max(1,1/aspect,vertical/distance);
        }};
    }
    const anchors=n===8?holeData?.terrainDetail?.anchors:null;
    if(anchors){
      const target=anchors.centre.map((v,i)=>(v+anchors.left[i]+anchors.shelf[i])/3);
      presets.hollow={target:xyz(target),yaw:-1.18,pitch:.23,distance:54};
    }
    const carry=window.Terrain3D?.waterCarryFrame?.(holeData);
    if(carry && n===14){
      const local=([s,t])=>[s,t,(window.Terrain3D.detailHeight(holeData,s,t)??carry.height)-holeData.heightOrigin];
      const bank=holeData.retainingBank?.line;
      const guides=bank?.length?[{point:local(bank[Math.floor(bank.length/2)]),label:'Retaining bank',color:'#dec79d',preferRight:true}]:[];
      presets.carry=landmarkCamera(carry.points.map(p=>xyz(local(p))),guides,-.14,.88,60);
    }else if(carry){
      const {focus,range,height}=carry;
      presets.carry={target:xyz([...focus,height-holeData.heightOrigin]),yaw:-.175,pitch:.56,
        distance:Math.max((range[3]-range[2])*1.6,(range[1]-range[0])*1.15)};
    }
    const board=holeData?.sponsorBoard;
    if(board){
      const [s,t]=board.point;
      const yaw=Math.atan2(board.tangent[0],board.tangent[1])+.095;
      presets.sponsor={target:xyz([s,t,board.groundZ+board.clearance+board.height*.55]),
        yaw,pitch:.135,distance:board.width*1.75};
    }
    return presets;
  }
  function routeSampler(scene){
    const route=(scene.route?.length>=2 ? scene.route : [scene.tee,scene.landing,scene.centre]).map(xyz);
    const stops=[0];
    for(let i=1;i<route.length;i++){
      stops.push(stops[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
    }
    const length=stops.at(-1);
    function point(t){
      const distance=clamp(t,0,1)*length;
      let i=1;
      while(i<stops.length-1 && stops[i]<distance)i++;
      const fraction=(distance-stops[i-1])/(stops[i]-stops[i-1]||1);
      return route[i-1].map((v,k)=>v+(route[i][k]-v)*fraction);
    }
    return {point,length};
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
      turfMaterial=(normal.z>.6 && colour.g>1.03*colour.r && colour.g>1.17*colour.b)?1.:0.;
      // The Blender export stores the pond's reflection material as this RGB.
      pondMaterial=all(equal(ivec3(round(colour*255.)),ivec3(85,127,128)))?1.:0.;
      vec3 delta=world-eye;
      depth=dot(delta,forward);
      gl_Position=vec4(dot(delta,right)*lens.x,dot(delta,up)*lens.y,
        depth*1.00067-.80027,depth);
      vec3 nrm=normalize(normal);
      float ndl=dot(nrm,normalize(sunDirection));
      float sun=max(ndl,0.);
      float wrapSun=max((ndl+.24)/1.24,0.);
      float hemi=clamp(nrm.z*.5+.5,0.,1.);
      vec3 skyAmb=ambient*vec3(.96,1.01,1.06);
      vec3 bounceAmb=ambient*vec3(.76,.82,.72);
      tint=colour*(mix(bounceAmb,skyAmb,hemi)+sunlight*mix(sun,wrapSun,.48));
    if(detailedScenery) tint*=1.+appearance.z/100.;
    }`;
  const fragment=`#version 300 es
    precision highp float; in vec3 tint; in float depth; in vec2 groundXY; out vec4 outColor;
    flat in float pondMaterial; flat in float turfMaterial;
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
        vec2 pA=groundXY*.42, pB=groundXY*1.65;
        float broad=sin(pA.x+sin(pA.y*.7))*cos(pA.y-.6*sin(pA.x*.8));
        float fine=sin(pB.x*1.3+pB.y*.9)*sin(pB.y*1.4-pB.x*.7);
        float nearFade=clamp(1.-depth/34.,0.,1.);
        lit*=vec3(.965,.985,.995)*(1.+.026*broad+.022*fine*nearFade);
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
    sky:[.78,.86,.91],hazeColour:[.82,.87,.89],hazeRange:[95,420,.46]};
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
  function courseGeometry(buffer,roll){
    const base=layout(buffer);
    if(!roll)return {...base,buffer,contourEnd:base.indices};
    // Add only the optional ground markings to the decoded native mesh. Both
    // renderers depth-test these strips against the same turf and trees.
    const vertices=[],triangles=[];
    function ribbon(path,width,rgb,lift,closed=false){
      const first=base.count+vertices.length;
      for(let i=0;i<path.length;i++){
        const previous=path[closed?(i+path.length-1)%path.length:Math.max(0,i-1)];
        const next=path[closed?(i+1)%path.length:Math.min(path.length-1,i+1)];
        const ds=next[0]-previous[0],dt=next[1]-previous[1];
        const r=width/(2*(Math.hypot(ds,dt)||1));
        const [s,t,z]=path[i];
        for(const side of [-1,1])vertices.push({p:[t+side*r*ds,s-side*r*dt,z+lift],rgb});
        if(i || closed){
          const a=first+2*((i+path.length-1)%path.length),b=first+2*i;
          triangles.push(a,a+1,b,b,a+1,b+1);
        }
      }
    }
    const section=roll.profile.filter(([s])=>s>=roll.sectionStart[0] && s<=roll.sectionEnd[0]);
    // The native mowing surface sits 0.11 m over the survey mesh. The small
    // drawing offsets separate coincident marks without scaling the relief.
    ribbon(roll.band,.14,[238,217,160],.134,true);
    ribbon(roll.spine,.40,[68,73,54],.146);
    ribbon(roll.spine,.25,[245,185,85],.165);
    const profileInk=[195,240,232];
    ribbon(roll.profile,.19,profileInk,.182);
    ribbon(section,.34,profileInk,.193);
    for(const [s,t,z] of [roll.sectionStart,roll.sectionEnd]){
      ribbon([[s,t-.63,z],[s,t+.63,z]],.19,profileInk,.202);
    }
    const [s,t,z]=roll.sectionEnd;
    ribbon([[s-.9,t-.52,z],[s,t,z],[s-.9,t+.52,z]],.18,profileInk,.207);

    const count=base.count+vertices.length,indices=base.indices+triangles.length;
    const normals=36+6*count,colours=normals+3*count,faces=Math.ceil((colours+3*count)/4)*4;
    const packed=new ArrayBuffer(faces+4*indices);
    new Uint8Array(packed,0,36).set(new Uint8Array(buffer,0,36));
    const header=new DataView(packed);
    header.setUint32(4,count,true);header.setUint32(8,indices,true);
    const pos=new Uint16Array(packed,36,3*count),normal=new Int8Array(packed,normals,3*count);
    const colour=new Uint8Array(packed,colours,3*count),ix=new Uint32Array(packed,faces,indices);
    pos.set(new Uint16Array(buffer,base.coords,3*base.count));
    normal.set(new Int8Array(buffer,base.normals,3*base.count));
    colour.set(new Uint8Array(buffer,base.colours,3*base.count));
    ix.set(new Uint32Array(buffer,base.faces,base.indices));ix.set(triangles,base.indices);
    vertices.forEach(({p,rgb},i)=>{
      const start=(base.count+i)*3;
      for(let k=0;k<3;k++)pos[start+k]=Math.round((p[k]-base.lo[k])*65535/base.extent[k]);
      normal[start+2]=127;colour.set(rgb,start);
    });
    return {...layout(packed),buffer:packed,baseIndices:base.baseIndices,contourEnd:base.indices};
  }
  // The exported mesh carries no object IDs. Identify its board vertices in
  // the same local frame as Blender, then pick the nearest visible triangle.
  // Consecutive triangle batches have tight bounds because the export groups
  // objects and surfaces. An ordinary miss only tests the board's bounds.
  function sponsorPicker(buffer,board){
    const {count,coords,faces,indices,lo,extent}=layout(buffer);
    const packed=new Uint16Array(buffer,coords,count*3);
    const index=new Uint32Array(buffer,faces,indices);
    const position=new Float32Array(count*3),onBoard=new Uint8Array(count);
    const axisLength=Math.hypot(...board.tangent);
    const tx=board.tangent[1]/axisLength,ty=board.tangent[0]/axisLength;
    const [along,side]=board.point,baseZ=board.groundZ+board.clearance;
    // Include the enamel and raised lettering, and half a vertex quantisation step.
    const tolerance=.5*Math.hypot(...extent)/65535+.003;
    const halfWidth=board.width/2+tolerance,halfDepth=board.depth/2+.061+tolerance;
    const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for(let i=0;i<count;i++){
      const j=i*3;
      for(let k=0;k<3;k++)position[j+k]=lo[k]+packed[j+k]*extent[k]/65535;
      const x=position[j]-side,y=position[j+1]-along,z=position[j+2]-baseZ;
      if(Math.abs(x*tx+y*ty)>halfWidth || Math.abs(x*ty-y*tx)>halfDepth ||
         z < -tolerance || z>board.height+tolerance)continue;
      onBoard[i]=1;
      for(let k=0;k<3;k++){
        box[k]=Math.min(box[k],position[j+k]);box[k+3]=Math.max(box[k+3],position[j+k]);
      }
    }
    const batchSize=128*3,bounds=new Float32Array(Math.ceil(indices/batchSize)*6);
    for(let first=0,b=0;first<indices;first+=batchSize,b+=6){
      for(let k=0;k<3;k++){bounds[b+k]=Infinity;bounds[b+k+3]=-Infinity;}
      const end=Math.min(indices,first+batchSize);
      for(let i=first;i<end;i++){
        const j=index[i]*3;
        for(let k=0;k<3;k++){
          const v=position[j+k];
          if(v<bounds[b+k])bounds[b+k]=v;
          if(v>bounds[b+3+k])bounds[b+3+k]=v;
        }
      }
    }
    return function(camera,screenX,screenY){
      const {eye,right,up,forward,lens,aspect}=camera;
      const dx=screenX*aspect/lens,dy=screenY/lens;
      const dir=forward.map((v,k)=>v+right[k]*dx+up[k]*dy);
      let limit=Infinity;
      function exitDepth(bounds,offset){
        let near=.4,far=limit;
        for(let k=0;k<3;k++){
          const min=bounds[offset+k],max=bounds[offset+k+3];
          if(Math.abs(dir[k])<1e-10){
            if(eye[k]<min||eye[k]>max)return 0;
          }else{
            const a=(min-eye[k])/dir[k],b=(max-eye[k])/dir[k];
            near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
            if(near>far)return 0;
          }
        }
        return far;
      }
      limit=exitDepth(box,0);
      if(!limit)return false;
      let hit=false;
      // Two-sided Möller–Trumbore. Ray distance is in camera-depth units.
      for(let first=0,b=0;first<indices;first+=batchSize,b+=6){
        if(!exitDepth(bounds,b))continue;
        const end=Math.min(indices,first+batchSize);
        for(let i=first;i<end;i+=3){
          const ia=index[i],ib=index[i+1],ic=index[i+2],a=ia*3,b=ib*3,c=ic*3;
          const ax=position[a],ay=position[a+1],az=position[a+2];
          const ex=position[b]-ax,ey=position[b+1]-ay,ez=position[b+2]-az;
          const fx=position[c]-ax,fy=position[c+1]-ay,fz=position[c+2]-az;
          const px=dir[1]*fz-dir[2]*fy,py=dir[2]*fx-dir[0]*fz,pz=dir[0]*fy-dir[1]*fx;
          const det=ex*px+ey*py+ez*pz;
          if(Math.abs(det)<1e-10)continue;
          const sx=eye[0]-ax,sy=eye[1]-ay,sz=eye[2]-az;
          const u=(sx*px+sy*py+sz*pz)/det;
          if(u<0||u>1)continue;
          const qx=sy*ez-sz*ey,qy=sz*ex-sx*ez,qz=sx*ey-sy*ex;
          const v=(dir[0]*qx+dir[1]*qy+dir[2]*qz)/det;
          if(v<0||u+v>1)continue;
          const depth=(fx*qx+fy*qy+fz*qz)/det;
          if(depth<.4 || depth>limit)continue;
          limit=depth;hit=Boolean(onBoard[ia]&&onBoard[ib]&&onBoard[ic]);
        }
      }
      return hit;
    };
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
    const un=Object.fromEntries(['modelMin','modelExtent','eye','right','up','forward','lens','sunDirection','ambient','sunlight','hazeColour','hazeRange','waterTime','detailedScenery','turfGrain','detailSky'].map(name=>[name,gl.getUniformLocation(program,name)]));
    gl.uniform3fv(un.modelMin,lo);gl.uniform3fv(un.modelExtent,extent);
    gl.uniform1f(un.waterTime,-1);
    gl.enable(gl.DEPTH_TEST);
    function applyLight(light){
      for(const name of ['sunDirection','ambient','sunlight','hazeColour','hazeRange'])gl.uniform3fv(un[name],light[name]);
      gl.uniform3fv(un.detailSky,light.sky);
      gl.clearColor(transparentSky?0:light.sky[0],transparentSky?0:light.sky[1],transparentSky?0:light.sky[2],transparentSky?0:1);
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
        else if((detailed || turfOnly) && normal[a*3+2]>76 && rgb[a*3+1]>1.03*rgb[a*3] && rgb[a*3+1]>1.17*rgb[a*3+2])
          colour=(colour&0xffffff)|0xfd000000;
        if(ca&&cb&&cc)triangle(px[a],py[a],iz[a],px[b],py[b],iz[b],px[c],py[c],iz[c],colour);
        else if(ca||cb||cc)clipped(a,b,c,colour);
      }
      if(detailed) globalThis.RoscommonScenery12.finishPixels(pixels,zbuffer,w,h,f,eye,right,up,forward,
        transparentSky?null:(atmosphere??daylight).sky);
      else if(turfOnly && globalThis.RoscommonScenery12?.finishTurfPixels)
        globalThis.RoscommonScenery12.finishTurfPixels(pixels,zbuffer,w,h,f,eye,right,up,forward);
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
  function hollowGuides(detail,unit){
    const {centre,left,shelf}=detail.anchors;
    const points=[
      [left,'Left dip','#ffdda4'],
      [centre,'Centre low','#afe9ee'],
      [shelf,'Rise','#d1ed9c']
    ].map(([point,name,color])=>{
      const distance=Math.round(Math.hypot(point[0],point[1])/(unit==='m'?1:.9144));
      return {point:[point[0],point[1],point[2]+.11],label:name+' · '+distance+' '+unit,color};
    });
    // Drape the guide over measured samples between the central low and the shelf.
    const trail=[],rows=detail.rows,steps=Math.ceil((shelf[0]-centre[0])/detail.step);
    for(let i=0;i<=steps;i++){
      const t=i/steps,along=centre[0]+t*(shelf[0]-centre[0]),side=centre[1]+t*(shelf[1]-centre[1]);
      const row=(along-detail.s0)/detail.step,col=(side-detail.t0)/detail.step;
      const a=Math.floor(row),b=Math.floor(col),dx=col-b,dy=row-a;
      const near=rows[a][b]*(1-dx)+rows[a][b+1]*dx,far=rows[a+1][b]*(1-dx)+rows[a+1][b+1]*dx;
      trail.push([along,side,((1-dy)*near+dy*far)*detail.unit+.11]);
    }
    return {points,trail};
  }
  // Project the fairway arcs with the same camera as both renderers. A separate
  // transparent layer keeps their strokes and type sharp during low-resolution drags.
  function distanceOverlay(host,ranges,hollow,presets){
    const layer=document.createElement('canvas');
    layer.setAttribute('aria-hidden','true');
    layer.style.pointerEvents='none';
    host.append(layer);
    const ctx=layer.getContext('2d');
    const tagHeight=24;
    const tourControl=host.parentElement?.querySelector('.orbit-tour');
    const contourControl=host.parentElement?.querySelector('.orbit-contours');
    const tools=host.parentElement?.querySelector('.orbit-tools');
    function draw(lens,eye,right,up,forward,focus){
      if(!ctx)return;
      const w=host.clientWidth,h=host.clientHeight,scale=Math.min(devicePixelRatio||1,2);
      const pixelW=Math.round(w*scale),pixelH=Math.round(h*scale);
      if(layer.width!==pixelW||layer.height!==pixelH){layer.width=pixelW;layer.height=pixelH;}
      ctx.setTransform(scale,0,0,scale,0,0);
      ctx.clearRect(0,0,w,h);
      ctx.lineJoin='round';ctx.lineCap='round';
      ctx.font=focus==='channel'||focus==='crossing'?'600 13px system-ui, sans-serif':'600 14px system-ui, sans-serif';
      ctx.textBaseline='middle';ctx.textAlign='center';
      const focal=h*.5*lens,occupied=[];
      for(const control of [tourControl,contourControl]){
        if(control?.offsetWidth){
          const button=control.getBoundingClientRect(),stage=host.getBoundingClientRect();
          occupied.push({x:button.left-stage.left,y:button.top-stage.top,w:button.width,h:button.height});
        }
      }
      function project([along,side,height]){
        const x=side-eye[0],y=along-eye[1],z=height-eye[2];
        const depth=x*forward[0]+y*forward[1]+z*forward[2];
        if(depth<=.4)return null;
        return [w*.5+focal*(x*right[0]+y*right[1])/depth,
          h*.5-focal*(x*up[0]+y*up[1]+z*up[2])/depth];
      }
      const bottomLimit=h-Math.max(52,(tools?.offsetHeight||0)+7);
      function strokePath(positions,color,lineWidth){
        const path=new Path2D();
        let prev=null;
        for(const point of positions){
          if(point){
            if(prev)path.lineTo(...point);else path.moveTo(...point);
          }
          prev=point;
        }
        ctx.lineWidth=lineWidth+2;ctx.strokeStyle='rgba(20,37,26,.82)';ctx.stroke(path);
        ctx.lineWidth=lineWidth;ctx.strokeStyle=color;ctx.stroke(path);
      }
      const studying=focus==='hollow' && hollow;
      if(studying)strokePath(hollow.trail.map(project),'rgba(215,241,215,.92)',1.5);
      const guides=presets[focus]?.guides;
      // From very low angles the trees can screen the ground landmarks.
      if(guides && forward[2]>-.54)return;
      if(guides){
        for(const guide of guides){
          const pin=project(guide.point);
          if(pin)occupied.push({x:pin[0]-4,y:pin[1]-4,w:8,h:8});
        }
      }
      // The close-up reads from the tee. Restore the to-green arcs whenever
      // the golfer leaves this inspection, including when starting a tour.
      for(const range of (guides || (studying?hollow.points:ranges))){
        const marker=Boolean(range.point);
        const positions=marker?[project(range.point)]:range.points.map(project);
        if(!marker)strokePath(positions,range.color,2);
        // Place the tag just outside the visible fairway, keeping both labels
        // and the camera controls clear as the player rotates around the hole.
        const onscreen=positions.filter(p=>p&&p[0]>=4&&p[0]<=w-4&&p[1]>=4&&p[1]<=bottomLimit);
        if(onscreen.length<(marker?1:2))continue;
        if(marker){
          ctx.beginPath();ctx.arc(onscreen[0][0],onscreen[0][1],4.5,0,2*Math.PI);
          ctx.fillStyle=range.color;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#203529';ctx.stroke();
        }
        const width=Math.ceil(ctx.measureText(range.label).width)+16;
        const ends=[onscreen[0],onscreen[onscreen.length-1]].sort((a,b)=>a[0]-b[0]);
        const sides=range.metres===150||range.preferRight?[1,0]:[0,1];
        let placed=null,best=Infinity;
        const lifts=guides?[0,-20,20,-40,40,-60,60]:
          marker?[-28,28,-56,56]:[0,-tagHeight-4,tagHeight+4,-2*(tagHeight+4),2*(tagHeight+4)];
        for(const lift of lifts){
          for(const side of sides){
            const pin=ends[side];
            const y=pin[1]-tagHeight/2+lift;
            if(y<3||y+tagHeight>bottomLimit)continue;
            const preferredX=pin[0]+(side?8:-width-8);
            const x=clamp(preferredX,3,w-width-3);
            const cost=Math.abs(preferredX-x)+Math.abs(lift)*1.5;
            if(cost>=best)continue;
            if(occupied.some(box=>x<box.x+box.w+3&&x+width+3>box.x&&
                y<box.y+box.h+3&&y+tagHeight+3>box.y))continue;
            placed={x,y,w:width,h:tagHeight,pin};best=cost;
          }
        }
        if(!placed)continue;
        const {x,y,pin}=placed;
        occupied.push(placed);
        ctx.beginPath();ctx.moveTo(...pin);
        ctx.lineTo(clamp(pin[0],x,x+width),clamp(pin[1],y+3,y+tagHeight-3));
        ctx.lineWidth=2.75;ctx.strokeStyle='rgba(23,39,27,.86)';ctx.stroke();
        ctx.lineWidth=1.25;ctx.strokeStyle=range.color;ctx.stroke();
        ctx.beginPath();ctx.roundRect(x,y,width,tagHeight,5);
        ctx.fillStyle='rgba(21,37,27,.94)';ctx.fill();
        ctx.lineWidth=1;ctx.strokeStyle=range.color;ctx.stroke();
        ctx.fillStyle=range.color;ctx.fillText(range.label,x+width/2,y+tagHeight/2+.5);
      }
    }
    return {draw,clear(){ctx?.clearRect(0,0,layer.width,layer.height);},destroy(){layer.remove();}};
  }
  // The compact export stores each face index as the distance behind the next
  // unseen vertex. Expand it once on load so all renderers share the RGC1 layout.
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
  function mount(host,{hole,scene,ranges,rangeDescription,startPreset='hole',unit='yd',status,onTour,onGesture,onCamera,standingTee,onStandingOrigin,groundSurvey,onSponsorTap,sponsorTapBlocked,transparentSky=false}){
    const presets=cameras(hole,scene,host.clientWidth/host.clientHeight,unit),initial=presets[startPreset]||presets.hole,route=routeSampler(scene);
    const holeData=window.CourseMap?.holeData(hole);
    const hollow=presets.hollow?hollowGuides(holeData.terrainDetail,unit):null;
    let focus=startPreset==='ground' ? 'ground' : presets[startPreset] ? startPreset : 'hole';
    let geometry,moveFlag,groundKey=null,visibleGroundOrigin=null,selectedPin=null,groundElevM=null;
    const surveyPoints = new Map();
    let aimPoint=null,aimKey=null,aimLabel='',aimKind='',aimMarker=null,aimText=null;
    let readingCamera=focus==='contours';
    const stop=new AbortController(),{signal}=stop;
    let canvas=document.createElement('canvas'), canvasEvents;
    function describe(){
      if(focus==='ground'){
        canvas.setAttribute('aria-label','Hole '+hole+' from your selected spot at eye level, facing the selected pin. '+(aimPoint ? (aimKind==='target' ? 'Your landing target. ' : aimKind==='caddie' ? 'Caddie aim. ' : '')+aimLabel+'. ' : '')+'Drag or use arrow keys to look around. Pinch or use plus and minus to zoom.');
        return;
      }
      if(focus==='stand'){
        canvas.setAttribute('aria-label','Hole '+hole+' from the tee at eye level. Drag or use arrow keys to look around. Pinch or use plus and minus to zoom.');
        return;
      }
      let description=rangeDescription;
      if(focus==='hollow')description=hollow.points.map(p=>p.label).join(', ')+' from the mapped back tee.';
      if(focus==='roll')description=presets.roll.description;
      if(focus==='trees')description='Large trees on both sides of the fairway. '+holeData.treeSource;
      if(focus==='landmarks')description='Gorse in the right rough and a tree cluster on the left. '+presets.landmarks.guides.map(g=>g.label).join('. ')+' to green centre.';
      if(focus==='bunkers')description=holeData.bunkerStudy.description;
      if(focus==='rough')description='Long rough on both sides of the fairway near the foot of the hill. The larger patch is on the right.';
      if(focus==='crossing')description=hole===10?'A path crosses the drain between the back and forward tees.':'Two stone-sided bridges cross the reed channel between the mapped tee and the forward tee.';
      if(focus==='channel')description='View of the channel in front of the seventh green. A timber face borders the gravel bed, with a paved crossing at either end.';
      if(focus==='contours')description=presets.contours.description;
      if(focus==='carry')description=hole===14?'The pond borders the right side and back of the green, with two bunkers to the left.':'View across the pond to the front of the green.';
      if(focus==='roadside')description='The road runs outside the course. The drain runs inside the boundary towards the corner beside the pond. Alignments are approximate.';
      if(focus==='shed')description='Greenkeepers’ sheds and the approximate internal out-of-bounds line left of the 8th fairway.';
      if(focus==='sponsor'){
        const board=holeData.sponsorBoard;
        description=board.name+' Roscommon. Sponsorship concept. '+(board.location||'Right of the fairway')+'.';
      }
      canvas.setAttribute('aria-label',['Blender model of hole '+hole+'.',description,'Arrow keys rotate. Plus and minus zoom.'].filter(Boolean).join(' '));
    }
    canvas.tabIndex=0;describe();
    host.replaceChildren(canvas);
    const displayRanges=[1,4,5,10,13,14,15,17].includes(hole)?ranges.map(r=>({...r,label:window.CourseRanges.compactLabel(r,unit)})):ranges;
    const rangeOverlay=ranges.length||hollow||Object.values(presets).some(p=>p.guides?.length)?distanceOverlay(host,displayRanges,hollow,presets):null;
    let gl,mesh,raster,frame=0,refine=0,moving=false,angle=initial.yaw,pitch=initial.pitch;
    let range=initial.distance??presets.hole.distance,target=initial.target??presets.hole.target,light=null;
    let lookLens=standingLens;
    let touring=false,progress=0,lastTime=null;
    const pond=hole===12;
    const frontNineTurf=hole!==12;
    const trial=pond?globalThis.RoscommonScenery12:null;
    const detailActive=()=>Boolean(trial?.enabled && (focus==='stand'||focus==='ground'));
    const turfActive=()=>Boolean(frontNineTurf && (focus==='stand'||focus==='ground'));
    const motion=pond?window.matchMedia?.('(prefers-reduced-motion: reduce)'):null;
    // A conservative bound per pond lets a stationary camera looking away go idle.
    const ponds=pond?(holeData?.waters||[]).map((ring,i)=>{
      const xs=ring.map(p=>p[1]),ys=ring.map(p=>p[0]);
      const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
      return {x,y,z:holeData.waterSurfaceElevations[i]-holeData.heightOrigin,
        radius:Math.max(...ring.map(([along,right])=>Math.hypot(right-x,along-y)))+1};
    }):[];
    let visible=true,sceneDirty=true,waterInView=false,waterTimer=0,waterClock=0,previousWaterTime=null;
    function pondInFrustum(eye,right,up,forward,lens,aspect){
      return ponds.some(({x,y,z,radius})=>{
        const dx=x-eye[0],dy=y-eye[1],dz=z-eye[2];
        const project=v=>dx*v[0]+dy*v[1]+dz*v[2];
        const depth=project(forward),fx=aspect/lens,fy=1/lens;
        return depth+radius>.4 &&
          Math.abs(project(right))<=depth*fx+radius*Math.hypot(1,fx) &&
          Math.abs(project(up))<=depth*fy+radius*Math.hypot(1,fy);
      });
    }
    function canDraw(){return visible&&!document.hidden&&!signal.aborted;}
    function waterTime(time){
      if(!pond||motion?.matches){previousWaterTime=null;return -1;}
      if(previousWaterTime!==null)waterClock+=clamp(time-previousWaterTime,0,240)/1000;
      previousWaterTime=time;
      return waterClock;
    }
    function scheduleWater(){
      if(!waterInView||motion?.matches||!canDraw()||frame||waterTimer)return;
      waterTimer=setTimeout(()=>{
        waterTimer=0;
        if(!frame&&canDraw())frame=requestAnimationFrame(draw);
      },raster?80:50);
    }
    function refreshVisibility(){
      clearTimeout(waterTimer);waterTimer=0;previousWaterTime=null;
      if(canDraw())update();
      else {points.clear();invalidateTap();cancelAnimationFrame(frame);frame=0;setTour(false);}
    }
    function setVisible(value){
      visible=value;
      if(!value)visibleGroundOrigin=null;
      refreshVisibility();
    }
    let pickSponsor=null,displayedCamera=null,boardTap=null;
    function invalidateTap(){
      boardTap=null;
      if(canvas.style.cursor==='pointer')canvas.style.cursor='';
    }
    function hitsSponsor(e){
      if(!pickSponsor||!displayedCamera||touring)return false;
      const rect=canvas.getBoundingClientRect();
      const x=(e.clientX-rect.left)/rect.width*2-1,y=1-(e.clientY-rect.top)/rect.height*2;
      return Math.abs(x)<=1 && Math.abs(y)<=1 && pickSponsor(displayedCamera,x,y) && !sponsorTapBlocked?.(e);
    }
    const orbitLens=2.12,flightMs=clamp(route.length*52,12500,23000);
    const roadView=presets.roadside;
    const tourMs=flightMs+(roadView?3600:0);
    function setTour(value){
      if(touring===value)return;
      invalidateTap();touring=value;lastTime=null;onTour?.(touring,progress,focus);
      if(touring){
        focus='';readingCamera=false;describe();
        if(progress>=1)progress=0;
        update();
      }else {moving=false;update();}
    }
    function advance(time){
      if(lastTime!==null)progress=Math.min(1,progress+Math.min(time-lastTime,180)/tourMs);
      lastTime=time;
      const flight=Math.min(1,progress*tourMs/flightMs);
      const t=flight*flight*(3-2*flight);
      target=route.point(t);
      const behind=route.point(t-.085),ahead=route.point(t+.085);
      const heading=-Math.atan2(ahead[0]-behind[0],ahead[1]-behind[1]);
      angle=heading-.18+.13*t;pitch=.53+.19*t;
      range=clamp(route.length*.24,42,102)*(1-.24*t);
      // Finish the flight over the green, then pull out to the roadside corner.
      if(roadView && progress*tourMs>flightMs){
        const phase=clamp((progress*tourMs-flightMs)/(tourMs-flightMs),0,1);
        const blend=phase*phase*(3-2*phase);
        target=target.map((v,i)=>v+(roadView.target[i]-v)*blend);
        angle+=(roadView.yaw-angle)*blend;
        pitch+=(roadView.pitch-pitch)*blend;
        // Until arrival the renderer applies its regular tour framing. Blend
        // towards the actual fitted distance on this screen to avoid a jump.
        if(progress<1){
          const aspect=host.clientWidth/host.clientHeight;
          const regularFit=Math.min(1,aspect/.75)**-.65;
          const finalDistance=roadView.distance*roadView.fit(aspect,host.clientHeight,orbitLens)/regularFit;
          range+=(finalDistance-range)*blend;
        }else{
          range=roadView.distance;focus='roadside';describe();
        }
      }
      moving=progress<1;
      if(progress>=1)setTour(false);else update();
    }
    const unsubscribe=trial?.onChange(update);
    const points=new Map();
    function paintMesh(time){
      const {un,indices,baseIndices,contourEnd}=mesh;
      gl.uniform1f(un.waterTime,time);
      mesh.setDetailed(detailActive());
      mesh.setTurfGrain?.(turfActive());
      if(trial&&!transparentSky) trial.setSky(gl,canvas,detailActive(),light?.sky);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,focus==='contours'?contourEnd:baseIndices,gl.UNSIGNED_INT,0);
      if(detailActive())mesh.drawTeeScenery();
      if(focus==='roll')gl.drawElements(gl.TRIANGLES,indices-contourEnd,gl.UNSIGNED_INT,4*contourEnd);
    }
    function draw(time){
      frame=0;
      if((focus==='ground'&&!presets.ground)||(!mesh&&!raster)||!canDraw()||!host.clientWidth||!host.clientHeight)return;
      const phase=waterTime(time);
      if(!sceneDirty){
        if(raster)waterInView=raster.drawWater(phase);
        else paintMesh(phase);
        scheduleWater();
        return;
      }
      sceneDirty=false;
      if(touring)advance(time);
      const scale=raster?Math.min(moving ? .8 : 1.25,(moving ? 400 : 620)/Math.max(host.clientWidth,host.clientHeight)):Math.min(devicePixelRatio||1,1.75);
      const width=Math.max(1,Math.round(host.clientWidth*scale)),height=Math.max(1,Math.round(host.clientHeight*scale));
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      const standing=focus==='stand'||focus==='ground';
      const aspect=width/height;
      const atTee=standing && detailActive() && (focus==='stand' || groundSurvey?.atTee ||
        (visibleGroundOrigin && holeData?.teeOutline && window.CourseMap?.pointInOutline?.(holeData.teeOutline,visibleGroundOrigin,true)));
      const framing=atTee ? trial.teeFrame({yaw:angle,pitch},aspect) : null;
      const lens=standing?lookLens*(framing?framing.lens/standingLens:1):orbitLens;
      const viewPitch=framing?.pitch??pitch;
      const cp=Math.cos(viewPitch),sp=Math.sin(viewPitch),sa=Math.sin(angle),ca=Math.cos(angle);
      const fit=(readingCamera?presets.contours:presets[focus])?.fit;
      const d=range*(fit?fit(aspect,host.clientHeight,lens):Math.min(1,aspect/.75)**-.65);
      const f=[-sa*cp,ca*cp,-sp],r=[ca,sa,0],u=[-sa*sp,ca*sp,cp];
      const eye=standing?presets[focus].eye:target.map((v,i)=>v-f[i]*d);
      if(pickSponsor)displayedCamera={lens,eye,right:r,up:u,forward:f,aspect};
      drawAim(eye,r,u,f,lens,aspect);
      const groundMoved=focus==='ground' && !!presets.ground &&
        (Math.abs(angle-presets.ground.yaw)>.04 || Math.abs(pitch-presets.ground.pitch)>.04 || Math.abs(lookLens-standingLens)>.08);
      onCamera?.({lens,eye,right:r,up:u,forward:f,width:host.clientWidth,height:host.clientHeight,
        focus,groundMoved,elevationM:focus==='ground'?groundElevM:null,
        surfaceAt(point) {
          const key=point.join(',');
          if(!surveyPoints.has(key)){
            if(surveyPoints.size>=192)surveyPoints.delete(surveyPoints.keys().next().value);
            surveyPoints.set(key,openGroundAt(geometry,point,scene.pinMesh,false,true));
          }
          return surveyPoints.get(key);
        },
        projectWorld(world) {
          return world && projectedGround(world,eye,r,u,f,lens,aspect,host.clientWidth,host.clientHeight);
        },
        projectSurface(point) {
          const key=point.join(',');
          if(!surveyPoints.has(key)){
            if(surveyPoints.size>=192)surveyPoints.delete(surveyPoints.keys().next().value);
            surveyPoints.set(key,openGroundAt(geometry,point,scene.pinMesh,false,true));
          }
          const world=surveyPoints.get(key);
          return world && projectedGround(world,eye,r,u,f,lens,aspect,host.clientWidth,host.clientHeight);
        },
        unprojectSurface(x,y) {
          const sx=(x*2/host.clientWidth-1)*aspect/lens,sy=(1-y*2/host.clientHeight)/lens;
          const direction=f.map((v,k)=>v+r[k]*sx+u[k]*sy);
          return groundUnderRay(geometry,eye,direction,scene.pinMesh);
        }});
      const showContours=focus==='contours';
      if(standing||focus==='sponsor'||focus==='roll'||showContours)rangeOverlay?.clear();
      else rangeOverlay?.draw(lens,eye,r,u,f,focus);
      if(raster)waterInView=raster(width,height,lens,eye,r,u,f,focus,phase,detailActive(),turfActive());
      else {
        const {un}=mesh;
        gl.viewport(0,0,width,height);
        gl.uniform3fv(un.eye,eye);
        gl.uniform3fv(un.right,r);gl.uniform3fv(un.up,u);gl.uniform3fv(un.forward,f);
        gl.uniform2f(un.lens,lens/aspect,lens);
        waterInView=pond&&pondInFrustum(eye,r,u,f,lens,aspect);
        paintMesh(phase);
      }
      scheduleWater();
    }
    function update(){
      sceneDirty=true;
      if(waterTimer){clearTimeout(waterTimer);waterTimer=0;}
      if(!frame&&canDraw())frame=requestAnimationFrame(draw);
    }
    function stopForGesture(){
      invalidateTap();setTour(false);progress=0;onGesture?.(['stand','ground','hollow','roll','rough','bunkers','landmarks','trees','sponsor','carry','channel','crossing','contours','roadside','shed'].includes(focus)?focus:'');
    }
    function gesture(){
      if(raster){
        moving=true;clearTimeout(refine);
        refine=setTimeout(()=>{moving=false;update();},180);
      }
      update();
    }
    function zoom(factor){
      stopForGesture();
      const pilot=hole >= 1 && hole <= 9;
      if(focus==='stand'||focus==='ground')lookLens=clamp(lookLens/factor,.93,pilot?standingLens*3:3.5);
      else range=clamp(range*factor,focus==='sponsor'?6:pilot?11:15,Math.max(650,presets.hole.distance*1.4));
      gesture();
    }
    function rotate(dx,dy){
      stopForGesture();
      if(focus==='stand'||focus==='ground'){
        angle-=dx;pitch=clamp(pitch-dy,-1.45,1.45);
      }else{
        angle+=dx;pitch=clamp(pitch+dy,.12,1.49);
      }
      gesture();
    }
    function hideAim() {
      if(aimMarker)aimMarker.hidden=true;
    }
    function updateAim(next) {
      const key=next?.aim?.join('/') || null;
      const kind=key ? next.aimKind || '' : '';
      const wet=!!key && next.aimInWater===true;
      const label=key ? (wet ? 'In water · ' : '') + (next.aimLabel || 'Aim') : '';
      if(key===aimKey && label===aimLabel && kind===aimKind)return false;
      if(key!==aimKey)aimPoint=key ? openGroundAt(geometry,next.aim,scene.pinMesh,false,true) : null;
      aimKey=key;aimLabel=label;aimKind=kind;
      if(!aimPoint){hideAim();return true;}
      if(!aimMarker){
        aimMarker=document.createElement('span');aimMarker.className='ground-aim-marker';
        aimMarker.setAttribute('aria-hidden','true');aimMarker.hidden=true;
        aimText=document.createElement('span');aimText.className='ground-aim-label';
        aimMarker.append(aimText);host.append(aimMarker);
      }
      aimMarker.dataset.kind=kind;
      aimMarker.classList.toggle('in-water',wet);
      aimText.textContent=label;
      return true;
    }
    function drawAim(eye,right,up,forward,lens,aspect) {
      if(!aimMarker)return;
      const width=host.clientWidth,height=host.clientHeight;
      const p=focus==='ground' && aimPoint && projectedGround(aimPoint,eye,right,up,forward,lens,aspect,width,height);
      if(!p){hideAim();return;}
      aimMarker.hidden=false;
      aimMarker.style.left=p.x+'px';aimMarker.style.top=p.y+'px';
      // The marker stays at the actual projection. Only its label slides in
      // from an edge so the number remains readable during a pan or pinch.
      const labelWidth=aimText.offsetWidth;
      aimText.style.left=clamp(-labelWidth/2,4-p.x,width-p.x-labelWidth-4)+'px';
      aimText.classList.toggle('above',p.y+aimText.offsetHeight+16>height);
    }
    function setPin(point) {
      const same=point && selectedPin ? point[0]===selectedPin[0] && point[1]===selectedPin[1] : !point && !selectedPin;
      if(same)return;
      selectedPin=point ? [...point] : null;
      if(!moveFlag)return;
      moveFlag(selectedPin ? openGroundAt(geometry,selectedPin,scene.pinMesh,false,true) : null,mesh||raster);
      update();
    }
    function groundView(next) {
      groundSurvey=next;
      if(!geometry){focus='ground';describe();return;}
      const key=JSON.stringify([next?.origin,next?.target,next?.error]);
      if(focus==='ground' && groundKey===key){
        if(presets.ground)visibleGroundOrigin=next.origin;
        if(presets.ground && updateAim(next)){describe();update();}
        return;
      }
      // Moving the flag from this spot should keep the golfer's pan and zoom.
      const keepLook=focus==='ground' && visibleGroundOrigin && next?.origin &&
        visibleGroundOrigin[0]===next.origin[0] && visibleGroundOrigin[1]===next.origin[1];
      groundKey=key;setTour(false);invalidateTap();focus='ground';describe();
      const spec=scene.pinMesh;
      let origin=next?.origin && openGroundAt(geometry,next.origin,spec,true);
      if(!origin && next?.origin && next?.target){
        const ds=next.target[0]-next.origin[0],dt=next.target[1]-next.origin[1],dist=Math.hypot(ds,dt)||1;
        for(const step of [3,6,10,15,22]){
          if(step>=dist)break;
          const hit=openGroundAt(geometry,[next.origin[0]+ds*step/dist,next.origin[1]+dt*step/dist],spec,true);
          if(hit){origin=hit;break;}
        }
        if(!origin && scene.tee && Math.hypot(next.origin[0]-scene.tee[0],next.origin[1]-scene.tee[1])<=40){
          origin=openGroundAt(geometry,[scene.tee[0],scene.tee[1]],spec,true);
        }
      }
      const target=next?.target && openGroundAt(geometry,next.target,spec,false,!spec);
      const error=next?.error || (!origin?'No clear ground at this spot. Choose another position.':
        !target?'The pin could not be located on the model.':spec && !moveFlag?'The model flag is unavailable.':'');
      if(error){
        visibleGroundOrigin=null;
        delete presets.ground;updateAim(null);canvas.hidden=true;status(error,'unavailable');return;
      }
      visibleGroundOrigin=next.origin;
      groundElevM=Math.round((target[2]-origin[2])*10)/10;
      const p=presets.ground=teePerspective(origin,target,true);
      if(!keepLook){angle=p.yaw;pitch=p.pitch;lookLens=standingLens;}
      selectedPin=[...next.target];
      moveFlag?.(target,mesh||raster);canvas.hidden=false;updateAim(next);describe();
      status('','ready');update();
    }
    function preset(name,{keepCamera=false}={}){
      if(name==='ground'){groundView(groundSurvey);return;}
      const p=presets[name];if(!p)return;setTour(false);progress=0;
      if(focus==='ground'){hideAim();canvas.hidden=false;status('','ready');}
      const compare=keepCamera && ['green','contours'].includes(focus) && ['green','contours'].includes(name);
      invalidateTap();focus=name;describe();
      if(!compare){
        readingCamera=name==='contours';
        angle=p.yaw;pitch=p.pitch;
        if(name==='stand')lookLens=standingLens;
        else {target=p.target;range=p.distance;}
      }
      update();
    }
    function setCamera(camera){
      invalidateTap();
      if(focus==='stand'||focus==='ground'){hideAim();focus='';canvas.hidden=false;describe();}
      target=camera.target;
      if(camera.yaw!==undefined)angle=camera.yaw;
      if(camera.pitch!==undefined)pitch=camera.pitch;
      if(camera.distance!==undefined)range=camera.distance;
      if(camera.tracking)gesture();else update();
    }
    function setLight(value){
      light=value;
      (mesh||raster)?.applyLight(light);
      update();
    }
    function fail(message='The phone could not draw the hole model. Try the view again.'){
      if(signal.aborted)return;
      hideAim();invalidateTap();pickSponsor=null;displayedCamera=null;mesh=null;raster=null;setTour(false);rangeOverlay?.clear();status(message,'error');
    }
    document.addEventListener('visibilitychange',refreshVisibility,{signal});
    motion?.addEventListener?.('change',refreshVisibility,{signal});
    const observer=new ResizeObserver(update);observer.observe(host);
    function switchToSoftware() {
      // A canvas which acquired WebGL cannot also acquire a 2D context.
      const previous=canvas, oldGL=gl, focused=document.activeElement===previous;
      canvas=document.createElement('canvas');
      canvas.tabIndex=previous.tabIndex;canvas.hidden=previous.hidden;describe();
      previous.replaceWith(canvas);
      mesh=null;gl=null;points.clear();invalidateTap();
      bindCanvas();
      oldGL?.getExtension('WEBGL_lose_context')?.loseContext();
      raster=software(canvas,geometry,transparentSky,pond);
      if(light)raster.applyLight(light);
      if(focused)canvas.focus({preventScroll:true});
    }
    function bindCanvas() {
      canvasEvents?.abort();
      canvasEvents=new AbortController();
      const {signal}=canvasEvents;
      let pinching=false;
      canvas.addEventListener('webglcontextlost',()=>{
        if(!gl || stop.signal.aborted)return;
        try { switchToSoftware();update(); }
        catch(error){console.warn('Blender fallback:',error.message);fail();}
      },{signal});
      canvas.addEventListener('pointerdown',e=>{
        if(e.button!==0)return;
        if(e.pointerType==='touch' && e.isPrimary){points.clear();pinching=false;}
        canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);
        if(points.size===2)pinching=true;
        boardTap=points.size===1 && hitsSponsor(e)?{id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp}:null;
        canvas.focus({preventScroll:true});
      },{signal});
      canvas.addEventListener('pointermove',e=>{
        let previous=points.get(e.pointerId);
        if(!previous){
          if(pickSponsor && !points.size && e.pointerType==='mouse')canvas.style.cursor=hitsSponsor(e)?'pointer':'';
          return;
        }
        if(boardTap?.id===e.pointerId){
          if(Math.hypot(e.clientX-boardTap.x,e.clientY-boardTap.y)<=6)return;
          previous=[boardTap.x,boardTap.y];invalidateTap();
        }
        const now=[e.clientX,e.clientY];points.set(e.pointerId,now);
        const eyeLevel=focus==='ground' || focus==='stand';
        if(points.size===1 && (eyeLevel || !pinching))rotate(-(now[0]-previous[0])*.008,(now[1]-previous[1])*.006);
        else if(points.size===2){
          const other=[...points.entries()].find(([id])=>id!==e.pointerId)[1];
          const before=Math.hypot(previous[0]-other[0],previous[1]-other[1]);
          const after=Math.hypot(now[0]-other[0],now[1]-other[1]);
          if(before>4&&after>4){
            // Translating both fingers turns the view; separating them changes magnification.
            if(eyeLevel)rotate(-(now[0]-previous[0])*.004,(now[1]-previous[1])*.003);
            zoom(before/after);
          }
        }
      },{signal});
      function endPointer(e,commit){
        const tap=boardTap;
        points.delete(e.pointerId);invalidateTap();
        if(!points.size)pinching=false;
        if(commit && tap?.id===e.pointerId && !points.size && e.timeStamp-tap.time<=650 &&
           Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=6 && hitsSponsor(e))onSponsorTap(e);
      }
      canvas.addEventListener('pointerup',e=>endPointer(e,true),{signal});
      canvas.addEventListener('pointercancel',e=>endPointer(e,false),{signal});
      canvas.addEventListener('lostpointercapture',e=>endPointer(e,false),{signal});
      canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-250,250)*.002));},{passive:false,signal});
      canvas.addEventListener('keydown',e=>{
        switch(e.key){
          case 'ArrowLeft':rotate(-.16,0);break;
          case 'ArrowRight':rotate(.16,0);break;
          case 'ArrowUp':rotate(0,.12);break;
          case 'ArrowDown':rotate(0,-.12);break;
          case '+':case '=':zoom(.78);break;
          case '-':zoom(1.28);break;
          default:return;
        }
        e.preventDefault();
      },{signal});
    }
    bindCanvas();
    async function start(){
      try {
        const data=await model(scene.mesh,signal);if(signal.aborted)return;
        geometry=courseGeometry(data,presets.roll?holeData.fairwayRoll:null);
        if(trial) {
          const native=geometry;
          geometry=trial.teeScenery(native,(s,t)=>openGroundAt(native,[s,t],scene.pinMesh,false,true)?.[2]);
        }
        if(presets.stand){
          const onLand=window.CourseMap?.isPlayableBallPoint?.(holeData,standingTee)
            && !holeData.waters?.some(ring=>window.CourseMap.pointInOutline(ring,standingTee,true));
          const saved=onLand?openGroundAt(geometry,standingTee):null;
          const ground=saved||openGroundAt(geometry,scene.tee)||xyz(scene.tee);
          presets.stand=teePerspective(ground,xyz(scene.centre));
          if(focus==='stand'){angle=presets.stand.yaw;pitch=presets.stand.pitch;}
          onStandingOrigin?.(Boolean(saved));
        }
        try {
          gl=canvas.getContext('webgl2',{alpha:transparentSky||!!trial,antialias:true,depth:true,powerPreference:'low-power'});
          if(gl)mesh=upload(gl,geometry,transparentSky);
        } catch(error) {
          console.warn('Blender GPU fallback:',error.message);
          switchToSoftware();
        }
        if(!mesh && !raster)raster=software(canvas,geometry,transparentSky,pond);
        if(holeData?.sponsorBoard && onSponsorTap)pickSponsor=sponsorPicker(data,holeData.sponsorBoard);
        if(light)(mesh||raster).applyLight(light);
        if(scene.pinMesh) {
          moveFlag=flagPositioner(geometry,scene.pinMesh,scene.centre);
          if(moveFlag && selectedPin)moveFlag(openGroundAt(geometry,selectedPin,scene.pinMesh,false,true),mesh||raster);
        }
        if(focus==='ground')groundView(groundSurvey);else {status('','ready');update();}
      } catch(error) {
        if(signal.aborted)return;
        console.warn('Blender model:',error.message);
        fail(geometry ? undefined : 'Hole model download incomplete. Reconnect and try the view again.');
      }
    }
    function resetGroundView(){
      if(focus!=='ground'||!presets.ground)return;
      setTour(false);progress=0;
      angle=presets.ground.yaw;pitch=presets.ground.pitch;lookLens=standingLens;
      update();
    }
    status('Loading the Blender model…','loading');start();
    return {
      preset,groundView,resetGroundView,setPin,zoom,rotate,update,setCamera,setLight,setVisible,stopTour:()=>setTour(false),toggleTour:()=>setTour(!touring),
      destroy(){unsubscribe?.();stop.abort();canvasEvents.abort();observer.disconnect();clearTimeout(refine);clearTimeout(waterTimer);cancelAnimationFrame(frame);pickSponsor=null;displayedCamera=null;mesh=null;raster=null;gl?.getExtension('WEBGL_lose_context')?.loseContext();canvas.remove();aimMarker?.remove();rangeOverlay?.destroy();}
    };
  }
  window.BlenderOrbit={mount};
})();
