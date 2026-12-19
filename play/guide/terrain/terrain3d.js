window.RoscommonSurvey ??= {};
/* Roscommon terrain viewer. Strip-space coordinates are metres along the
   tee-to-green line and metres to its right. Vertical datum: Malin Head. */
(() => {
  'use strict';
  const rad=Math.PI/180,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const MIN_S=-20,STEP=4,NEAR=2;
  const yards=distance=>distance/.9144;
  const packed=(r,g,b)=>(0xff000000 | ((b|0)<<16) | ((g|0)<<8) | (r|0))>>>0;
  const magnitude=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const flanksThirdRoll=tree=>tree.id==='dip-left'||tree.id==='dip-right';

  // Ground samples share one diagonal per cell. Querying a point on the terrain
  // therefore gives the same height used by the triangle under the ball.
  function gridHeight(grid,s,t) {
    const a=(s-grid.s0)/grid.step,b=(t-grid.t0)/grid.step;
    const lastR=grid.rows.length-1,lastC=grid.rows[0].length-1;
    if(a<0||a>lastR||b<0||b>lastC)return null;
    const i=Math.min(lastR-1,Math.floor(a)),j=Math.min(lastC-1,Math.floor(b));
    const u=a-i,v=b-j,lo=grid.rows[i],hi=grid.rows[i+1];
    const z=u+v<=1 ? lo[j]*(1-u-v)+hi[j]*u+lo[j+1]*v
      : hi[j+1]*(u+v-1)+lo[j+1]*(1-u)+hi[j]*(1-v);
    return 39+grid.unit*z;
  }
  const coarseGrid=h=>({s0:MIN_S,t0:h.gridStartRight??-40,step:STEP,unit:.1,rows:h.rows});
  const detailCache=new WeakMap();
  function detailGrid(h) {
    const detail=h?.terrainDetail;
    if(!detail)return null;
    if(detailCache.has(h))return detailCache.get(h);
    const base=coarseGrid(h);
    const {s0,t0,step,rows}=detail;
    const sMax=s0+(rows.length-1)*step,tMax=t0+(rows[0].length-1)*step;
    // Ease into the surrounding 4 m mesh across its outermost cell. The edge
    // and its extra midpoint vertices then meet the original coarse triangles.
    const heights=rows.map((row,i)=>row.map((value,j)=>{
      const s=s0+i*step,t=t0+j*step;
      const weight=clamp(Math.min(s-s0,sMax-s,t-t0,tMax-t)/STEP,0,1);
      if(weight===1)return value*detail.unit;
      return value*detail.unit*weight+(gridHeight(base,s,t)-39)*(1-weight);
    }));
    const grid={s0,t0,step,sMax,tMax,unit:1,rows:heights};
    detailCache.set(h,grid);
    return grid;
  }
  function detailHeight(h,s,t) {
    const grid=detailGrid(h);
    return grid?gridHeight(grid,s,t):null;
  }
  // Both 3D views frame the main pond and the putting surface from the tee side.
  // The stream continuing across the neighbouring rough is outside this shot.
  function waterCarryFrame(h) {
    if(![12,14].includes(h?.n)||!h.waters?.[0]?.length||!h.greenOutline?.length)return null;
    // Follow the water beside the 14th green. The pond continues away
    // from play and would shrink the green if framed in full.
    const water=h.n===14?h.waters[0].filter(([s])=>s<=h.back[0]+12):h.waters[0];
    const points=[...water,...h.greenOutline];
    if(h.n===14)points.push(...h.bunkers.flat());
    const along=points.map(p=>p[0]),side=points.map(p=>p[1]);
    const range=[Math.min(...along)-4,Math.max(...along)+4,Math.min(...side)-3,Math.max(...side)+3];
    const focus=[(range[0]+range[1])/2,(range[2]+range[3])/2];
    const height=detailHeight(h,...focus)??gridHeight(coarseGrid(h),...focus);
    return height===null?null:{range,focus,height,points};
  }
  // Keep the measured low ground under each crossing. The deck follows the
  // grade between its bank ends.
  function teeBridgeMesh(channel,g){
    const vertices=[],faces=[];
    const vertex=(point,z,lift)=>vertices.push([...point,z,lift])-1;
    const quad=(a,b,c,d,colour)=>faces.push([a,b,c,colour],[a,c,d,colour]);
    const lerp=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);
    for(const {outline,route,parapets} of channel.crossings){
      const a=route[0],b=route.at(-1);
      const length=magnitude(a,b),ds=(b[0]-a[0])/length,dt=(b[1]-a[1])/length;
      const near=g.height(...a),far=g.height(...b);
      const bankGrade=p=>near+(far-near)*clamp(((p[0]-a[0])*ds+(p[1]-a[1])*dt)/length,0,1);
      // Seat the deck above the highest measured spot in the path. At true
      // scale even a small crossfall can otherwise break through the paving.
      const mid=lerp(a,b,.5);
      let seating=0;
      for(let i=0;i<outline.length;i++){
        const c=outline[i],d=outline[(i+1)%outline.length];
        const steps=Math.ceil(Math.max(magnitude(c,d),magnitude(mid,c),magnitude(mid,d))/.4);
        for(let u=0;u<=steps;u++)for(let v=0;v<=steps-u;v++){
          const p=mid.map((x,k)=>x+((c[k]-x)*u+(d[k]-x)*v)/steps);
          seating=Math.max(seating,g.height(...p)-bankGrade(p)-.015);
        }
      }
      const grade=p=>bankGrade(p)+seating;
      const base=outline.map(p=>vertex(p,grade(p),-.07));
      const top=outline.map(p=>vertex(p,grade(p),.09));
      const middle=vertex(mid,grade(mid),.09);
      for(let i=0;i<outline.length;i++){
        const j=(i+1)%outline.length;
        faces.push([middle,top[i],top[j],packed(164,159,144)]);
        quad(base[i],base[j],top[j],top[i],packed(106,105,93));
      }
      for(const wall of parapets){
        const start=wall[0],end=wall.at(-1),span=magnitude(start,end);
        const nx=(start[1]-end[1])/span,ny=(end[0]-start[0])/span;
        const count=Math.max(2,Math.ceil(span/1.05));let prior;
        for(let i=0;i<=count;i++){
          const f=i/count,axis=lerp(start,end,f),camber=.055*Math.sin(f*Math.PI);
          const corners=[];
          for(const side of [-1,1]){
            const p=[axis[0]+nx*.16*side,axis[1]+ny*.16*side],z=grade(p);
            corners.push(vertex(p,z,.08),vertex(p,z,.56+camber),vertex(p,z,.64+camber));
          }
          if(prior){
            const shade=i%3*4,side=packed(102+shade,101+shade,90+shade);
            for(const j of [0,3]){
              quad(prior[j],corners[j],corners[j+1],prior[j+1],side);
              quad(prior[j+1],corners[j+1],corners[j+2],prior[j+2],packed(128,125,111));
            }
            quad(prior[2],corners[2],corners[5],prior[5],packed(153,149,131));
          }
          if(i===0||i===count)quad(corners[0],corners[3],corners[5],corners[2],packed(112,111,96));
          prior=corners;
        }
      }
    }
    if(channel.reeds===false)return {vertices,faces};
    // Sparse tuft symbols live only within the traced reeds. Their height and
    // placement illustrate vegetation; the channel gradient comes from LiDAR.
    let seed=23027;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(const {outline} of channel.sections){
      const along=outline.map(p=>p[0]),across=outline.map(p=>p[1]);
      const minS=Math.min(...along),maxS=Math.max(...along),minT=Math.min(...across),maxT=Math.max(...across);
      const inside=(s,t)=>{
        let hit=false;
        for(let i=0,j=outline.length-1;i<outline.length;j=i++){
          const [x,y]=outline[i],[u,v]=outline[j];
          if((y>t)!==(v>t)&&s<(u-x)*(t-y)/(v-y)+x)hit=!hit;
        }
        return hit;
      };
      for(let s=minS;s<maxS;s+=.66)for(let t=minT;t<maxT;t+=.66){
        const x=s+rand()*.60,y=t+rand()*.60;
        if(!inside(x,y))continue;
        const z=g.height(x,y),height=.28+.52*rand(),l=rand();
        const colour=l<.4?packed(113,121,67):l<.8?packed(132,135,77):packed(151,148,88);
        for(let blade=0;blade<3;blade++){
          const theta=blade*2*Math.PI/3+l,dx=.18*Math.cos(theta),dy=.18*Math.sin(theta);
          const a=vertex([x-dy,y+dx],z,.025),b=vertex([x+dy,y-dx],z,.025);
          faces.push([a,b,vertex([x+2*dx,y+2*dy],z,height),colour]);
        }
      }
    }
    return {vertices,faces};
  }
  function roadsideMesh(data,g){
    if(!data)return null;
    const vertices=[],faces=[];
    // Sample the same road crown, grassy channel and 3.6 m boundary dashes
    // as the native model. Every transverse vertex follows the terrain below it.
    function ribbon(layer,section,colours,dashed=false){
      const stations=[0],path=layer.points;
      for(let i=1;i<path.length;i++)stations.push(stations[i-1]+magnitude(path[i],path[i-1]));
      const end=stations.at(-1);
      function at(s){
        let i=1;
        while(i<stations.length-1 && stations[i]<s)i++;
        const t=(s-stations[i-1])/(stations[i]-stations[i-1]);
        return [0,1].map(k=>path[i-1][k]+t*(path[i][k]-path[i-1][k]));
      }
      function strip(start,stop){
        const steps=Math.ceil((stop-start)/.85),samples=new Set(stations.filter(s=>s>start&&s<stop));
        for(let i=0;i<=steps;i++)samples.add(start+(stop-start)*i/steps);
        let previous=null;
        for(const s of [...samples].sort((a,b)=>a-b)){
          const p=at(s),a=at(Math.max(0,s-.55)),b=at(Math.min(end,s+.55)),len=magnitude(b,a);
          const row=[];
          for(const [offset,lift] of section){
            const along=p[0]+(b[1]-a[1])*offset/len,side=p[1]-(b[0]-a[0])*offset/len;
            const z=g.height(along,side);
            if(z===null)return;
            row.push(vertices.length);vertices.push([along,side,z,lift]);
          }
          if(previous)for(let j=1;j<row.length;j++){
            const material=colours[j-1];
            faces.push([previous[j-1],previous[j],row[j],material],[previous[j-1],row[j],row[j-1],material]);
          }
          previous=row;
        }
      }
      if(dashed){
        for(let start=0;start<end-.35;start+=6.1)strip(start,Math.min(end,start+3.6));
      }else strip(0,end);
    }
    const road=data.road.widthMetres/2,drain=data.drain.widthMetres/2;
    const gravel=packed(169,165,139),asphalt=packed(101,107,105);
    ribbon(data.road,[[-road-.6,.062],[-road,.097],[0,.144],[road,.097],[road+.6,.062]],[gravel,asphalt,asphalt,gravel]);
    const grass=packed(114,130,75),bank=packed(82,100,59),bed=packed(73,72,58);
    ribbon(data.drain,[[-1.32*drain,.045],[-drain,.165],[-.61*drain,.115],[-.27*drain,.06],[.23*drain,.055],
      [.65*drain,.11],[drain,.175],[1.32*drain,.045]],[grass,bank,bank,bed,bank,bank,grass]);
    const outline=packed(75,68,52),ink=packed(255,198,122);
    ribbon(data.boundary,[[-.5,.267],[-.325,.295],[.325,.295],[.5,.267]],[outline,ink,outline],true);
    return {vertices,faces};
  }
  // The seventh's narrow channel is below the 2 m survey spacing in places.
  // Cut only the mapped opening. Its two banks meet the surveyed turf, and
  // the gravel follows any deeper sampled ground already present in the DTM.
  function greenChannelMesh(channel,g){
    const vertices=[],faces=[],groundFaces=[],rows=[];
    const vertex=(s,t,z)=>{vertices.push([s,t,z,0]);return vertices.length-1;};
    const mix=(a,b,f)=>a+(b-a)*f;
    const between=(a,b,f)=>[mix(a[0],b[0],f),mix(a[1],b[1],f)];
    const timber=[packed(110,92,72),packed(118,99,78),packed(102,87,69)];
    const gravel=[packed(164,153,125),packed(153,145,120),packed(146,137,114)];
    const turf=packed(133,145,95),rim=packed(155,142,110),stone=packed(112,111,94);
    function section(lip,outer){
      const width=magnitude(lip,outer);
      if(width<.15)return;
      const top=g.height(...lip)+.035,bank=g.height(...outer)+.03;
      const bed=Math.min(g.height(...between(lip,outer,.45)),top-.65,bank-.14);
      const run=[[-.30/width,top-.025],[0,top],[.13,bed+.06],[.47,bed],[.72,bed+.07],[1,bank],[1+.30/width,bank-.025]];
      const ids=run.map(([f,z])=>vertex(...between(lip,outer,f),z));
      const index=rows.length,previous=rows.at(-1);
      if(previous){
        const colours=[rim,timber[index%3],gravel[index%3],gravel[(index+1)%3],turf,turf];
        for(let j=0;j<colours.length;j++){
          const triangles=[[previous[j],ids[j],ids[j+1],colours[j]],[previous[j],ids[j+1],previous[j+1],colours[j]]];
          faces.push(...triangles);groundFaces.push(...triangles);
        }
      }
      rows.push(ids);
    }
    for(let i=0;i+1<channel.lip.length;i++){
      const a=channel.lip[i],b=channel.lip[i+1],c=channel.base[i],d=channel.base[i+1];
      const steps=Math.max(1,Math.ceil(Math.max(magnitude(a,b),magnitude(c,d))/.85));
      for(let j=0;j<steps;j++)section(between(a,b,j/steps),between(c,d,j/steps));
    }
    section(channel.lip.at(-1),channel.base.at(-1));

    for(const deck of channel.crossings){
      const ring=deck.outline.map(p=>vertex(...p,g.height(...p)+.07));
      const centre=[0,1].map(k=>deck.outline.reduce((sum,p)=>sum+p[k],0)/ring.length);
      const middle=vertex(...centre,g.height(...centre)+.07);
      for(let i=0;i<ring.length;i++)faces.push([middle,ring[i],ring[(i+1)%ring.length],packed(163,159,138)]);
      if(!deck.mouth||!deck.towardBed)continue;
      const ends=[rows[0],rows.at(-1)];
      const end=ends.reduce((a,b)=>magnitude(vertices[a[3]],deck.mouth)<magnitude(vertices[b[3]],deck.mouth)?a:b);
      const lip=vertices[end[1]],outer=vertices[end[5]],width=magnitude(lip,outer);
      const top=end.map(idx=>{
        const [s,t]=vertices[idx],f=clamp(magnitude([s,t],lip)/width,0,1);
        return vertex(s,t,mix(lip[2],outer[2],f));
      });
      for(let j=1;j<5;j++)faces.push([end[j],top[j],top[j+1],stone],[end[j],top[j+1],end[j+1],stone]);
      const [s,t]=deck.mouth;
      const span=magnitude(deck.mouth,deck.towardBed);
      if(!span)continue;
      const ds=(deck.towardBed[0]-s)/span,dt=(deck.towardBed[1]-t)/span;
      const floor=vertices[end[3]][2],x=s+.07*ds,y=t+.07*dt;
      const centreZ=floor+.22,opening=vertex(x,y,centreZ);
      let last=null;
      for(let i=0;i<=14;i++){
        const a=i*Math.PI/7;
        const ring=[.21,.155].map(r=>vertex(x+dt*r*Math.cos(a),y-ds*r*Math.cos(a),centreZ+r*Math.sin(a)));
        if(last)faces.push([last[0],ring[0],ring[1],rim],[last[0],ring[1],last[1],rim],[opening,last[1],ring[1],packed(52,52,44)]);
        last=ring;
      }
    }
    // Sample the surface actually drawn for the ball, route and target.
    function height(s,t){
      for(const [i,j,k] of groundFaces){
        const a=vertices[i],b=vertices[j],c=vertices[k];
        const ds=s-a[0],dt=t-a[1],bs=b[0]-a[0],bt=b[1]-a[1],cs=c[0]-a[0],ct=c[1]-a[1];
        const det=bs*ct-bt*cs;
        if(Math.abs(det)<1e-8)continue;
        const u=(ds*ct-dt*cs)/det,v=(bs*dt-bt*ds)/det;
        if(u>=0&&v>=0&&u+v<=1)return a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]);
      }
      return g.height(s,t);
    }
    return {vertices,faces,height};
  }
  function shedBuilding(building,g){
    const ring=building.footprint,vertices=[],faces=[];
    const axis=building.ridgeAxis;
    const length=Math.hypot(...axis),normal=[-axis[1]/length,axis[0]/length];
    const across=([s,t])=>s*normal[0]+t*normal[1];
    const coordinates=ring.map(across),low=Math.min(...coordinates),high=Math.max(...coordinates),centre=(low+high)/2;
    const half=(high-low)/2,base=building.groundElevation,ridge=building.ridgeHeightMetres;
    const rise=ridge-building.eaveHeightMetres;
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    const wall=rgb(building.wallColour),roof=rgb(building.roofColour);
    const plan=[];
    // Insert the ridge ends into the outline so the gables and both pitched
    // roof planes share vertices on each independently traced building.
    ring.forEach((a,i)=>{
      const b=ring[(i+1)%ring.length],u=across(a)-centre,v=across(b)-centre;
      plan.push([a[0],a[1],u]);
      if(u*v<0){
        const f=u/(u-v);
        plan.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,0]);
      }
    });
    const count=plan.length;
    for(const [s,t] of plan)vertices.push([s,t,g.height(s,t),-.12]);
    for(const [s,t,u] of plan)vertices.push([s,t,base,ridge-rise*Math.abs(u)/half]);
    for(let i=0;i<count;i++){
      const j=(i+1)%count,a=plan[i],b=plan[j],span=magnitude(a,b);
      const sun=span?((b[0]-a[0])*.65-(b[1]-a[1])*.35)/span:0;
      const walls=packed(...wall.map(value=>value*(1+.12*sun)));
      faces.push([i,j,count+j,walls],[i,count+j,count+i,walls]);
    }
    for(const side of [-1,1]){
      const ids=[];
      plan.forEach((p,i)=>{if(side*p[2]>=0)ids.push(i+count);});
      const tint=side===1?1:.89,colour=packed(...roof.map(v=>v*tint));
      for(let i=1;i+1<ids.length;i++)faces.push([ids[0],ids[i],ids[i+1],colour]);
    }
    const ends=plan.filter(p=>p[2]===0);
    const anchor=ends.length===2?[(ends[0][0]+ends[1][0])/2,(ends[0][1]+ends[1][1])/2]:ring[0];
    return {vertices,faces,anchor,ridge,base};
  }
  function shedHedge(hedge,g){
    const vertices=[],faces=[],points=hedge.points,w=hedge.widthMetres/2,h=hedge.heightMetres;
    const colours=[packed(62,77,48),packed(86,101,58),packed(102,114,68),packed(76,89,52)];
    for(let i=0;i<points.length;i++){
      const [s,t]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      const length=magnitude(a,b),ns=(b[1]-a[1])/length,nt=(a[0]-b[0])/length;
      for(const [offset,lift] of [[-w,0],[-w*.92,h*.75],[0,h],[w*.92,h*.75],[w,0]]){
        const x=s+offset*ns,y=t+offset*nt;
        vertices.push([x,y,g.height(x,y),lift]);
      }
      if(i)for(let j=0;j<4;j++){
        const k=(i-1)*5+j;
        faces.push([k,k+1,k+6,colours[j]],[k,k+6,k+5,colours[j]]);
      }
    }
    return {vertices,faces};
  }
  // On the fourth the film shows a pair about five metres apart on the forward pad.
  function redTeeBlocks([along,right],g){
    const vertices=[],faces=[],sides=10,radius=.155,cap=packed(217,86,79);
    for(const offset of [-2.5,2.5]){
      const across=right+offset,ground=g.height(along,across),base=vertices.length;
      for(const lift of [0,.22])for(let i=0;i<sides;i++){
        const angle=i*2*Math.PI/sides;
        vertices.push([along+radius*Math.sin(angle),across+radius*Math.cos(angle),ground,lift]);
      }
      for(let i=0;i<sides;i++){
        const a=base+i,b=base+(i+1)%sides;
        const light=.77+.13*Math.cos((i+.5)*2*Math.PI/sides);
        const colour=packed(217*light,86*light,79*light);
        faces.push([a,b,b+sides,colour],[a,b+sides,a+sides,colour]);
      }
      for(let i=1;i<sides-1;i++)faces.push([base+sides,base+sides+i,base+sides+i+1,cap]);
    }
    return {vertices,faces};
  }
  function whiteStakes(boundary,g){
    const vertices=[],faces=[],points=boundary.points;
    let station=0,next=0;
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],span=magnitude(a,b);
      for(;next<station+span;next+=15){
        const f=(next-station)/span,s=a[0]+(b[0]-a[0])*f,t=a[1]+(b[1]-a[1])*f,z=g.height(s,t);
        const start=vertices.length;
        for(const lift of [.09,.87])for(let j=0;j<4;j++){
          vertices.push([s+.092*Math.cos(j*Math.PI/2),t+.092*Math.sin(j*Math.PI/2),z,lift]);
        }
        for(let j=0;j<4;j++){
          const k=start+j,l=start+(j+1)%4,colour=j<2?packed(245,244,224):packed(205,207,193);
          faces.push([k,l,l+4,colour],[k,l+4,k+4,colour]);
        }
        const cap=packed(255,251,232);
        faces.push([start+4,start+5,start+6,cap],[start+4,start+6,start+7,cap]);
      }
      station+=span;
    }
    return {vertices,faces};
  }
  // Pole centres come from the mapped span. The three conductors follow the
  // club flyover. Support dimensions, wire heights and sag are illustrative.
  function overheadSpanMesh(line,g){
    const [a,b]=line.points,[za,zb]=line.groundElevations;
    const ds=b[0]-a[0],dt=b[1]-a[1],length=Math.hypot(ds,dt);
    const ns=-dt/length,nt=ds/length,vertices=[],faces=[];
    const wood=packed(101,88,69),metal=packed(78,85,83);
    function beam(start,end,u,v,color){
      const first=vertices.length;
      for(const p of [start,end])for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        vertices.push([p[0]+x*u[0]+y*v[0],p[1]+x*u[1]+y*v[1],p[2],p[3]+x*u[2]+y*v[2]]);
      }
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        faces.push([first+i,first+j,first+4+j,color],[first+i,first+4+j,first+4+i,color]);
      }
    }
    const across=d=>[d*ns,d*nt,0],along=d=>[d*ds/length,d*dt/length,0];
    const point=(f,offset,lift)=>[a[0]+f*ds+offset*ns,a[1]+f*dt+offset*nt,za+f*(zb-za),lift];
    for(const f of [0,1]){
      const p=point(f,0,0);
      if(g.height(p[0],p[1])==null)continue;
      for(const side of [-2.1,2.1]){
        beam(point(f,side,-.15),point(f,side,11.5),across(.16),along(.16),wood);
      }
      beam(point(f,-2.75,11.1),point(f,2.75,11.1),along(.10),[0,0,.12],wood);
    }
    for(const offset of [-2.4,0,2.4]){
      // Clip each conductor to the surveyed plinth before meshing its sag.
      const start=point(0,offset,0),end=point(1,offset,0);
      let min=0,max=1;
      for(const [i,lo,hi] of [[0,MIN_S,g.sMax],[1,g.tMin,g.tMax]]){
        const delta=end[i]-start[i];
        if(!delta){if(start[i]<lo||start[i]>hi)max=-1;continue;}
        const left=(lo-start[i])/delta,right=(hi-start[i])/delta;
        min=Math.max(min,Math.min(left,right));max=Math.min(max,Math.max(left,right));
      }
      if(max<=min)continue;
      const steps=Math.ceil((max-min)*length/4);
      let previous;
      for(let i=0;i<=steps;i++){
        const f=min+(max-min)*i/steps,p=point(f,offset,11.32-6.60*f*(1-f));
        if(previous)beam(previous,p,across(.032),[0,0,.032],metal);
        previous=p;
      }
    }
    return {vertices,faces};
  }
  function mesh(h) {
    if(!h?.rows?.length || h.rows.length<2 || h.rows[0].length<2)throw Error('The elevation grid is unavailable.');
    const rows=h.rows.length,cols=h.rows[0].length;
    if(!h.rows.every(row=>row.length===cols&&row.every(Number.isFinite)))throw Error('The elevation grid is incomplete.');
    const base=coarseGrid(h),detail=detailGrid(h),tMin=base.t0;
    const sMax=MIN_S+(rows-1)*STEP,tMax=tMin+(cols-1)*STEP;
    let minZ=Infinity,maxZ=-Infinity;
    const points=[],tris=[];
    function append(grid,replace) {
      const offset=points.length,columns=grid.rows[0].length;
      for(let i=0;i<grid.rows.length;i++)for(let j=0;j<columns;j++){
        const s=grid.s0+i*grid.step,t=grid.t0+j*grid.step,z=39+grid.unit*grid.rows[i][j];
        points.push([s,t,z,(t-tMin)/(tMax-tMin),1-(s-MIN_S)/(sMax-MIN_S)]);
        minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
        if(i+1===grid.rows.length||j+1===columns)continue;
        if(replace&&s>=replace.s0&&s<replace.sMax&&t>=replace.t0&&t<replace.tMax)continue;
        const k=offset+i*columns+j;
        tris.push([k,k+columns,k+1],[k+1,k+columns,k+columns+1]);
      }
    }
    append(base,detail);
    if(detail)append(detail,null);
    // A shallow display plinth stops at the survey boundary. Only top-face
    // vertices represent measured ground.
    const loop=[];
    for(let j=0;j<cols;j++)loop.push(j);
    for(let i=1;i<rows;i++)loop.push(i*cols+cols-1);
    for(let j=cols-2;j>=0;j--)loop.push((rows-1)*cols+j);
    for(let i=rows-2;i>0;i--)loop.push(i*cols);
    const height=(s,t)=>(detail&&gridHeight(detail,s,t))??gridHeight(base,s,t);
    return {points,tris,loop,height,sMax,tMin,tMax,minZ,maxZ,step:detail?.step??STEP};
  }
  // The surveyed envelope constrains each illustrative crown. All
  // model vertices are metres above the trunk foot, at either terrain scale.
  // Follow the traced clump at ground level. The two upper rings make a
  // low, uneven shrub with no visible trunk.
  function shrubMesh(feature,g){
    const [s,t]=feature.point,ground=g.height(s,t);
    if(ground==null)return null;
    const vertices=[],faces=[],n=feature.ring.length;
    for(const [width,elevation] of [[1,.07],[.92,.52],[.55,.82]]){
      feature.ring.forEach(([a,r],i)=>{
        const x=s+(a-s)*width,y=t+(r-t)*width;
        const ripple=.09*Math.sin(i*2.4+width);
        vertices.push([x,y,(g.height(x,y)??ground)-ground+feature.height*(elevation+ripple)]);
      });
    }
    const peak=vertices.push([s,t,feature.height])-1;
    for(let i=0;i<n;i++){
      const next=(i+1)%n,light=.5+.5*Math.cos(i*2*Math.PI/n-1);
      const leaf=packed(47+24*light,63+26*light,32+11*light);
      const mid=packed(60+24*light,76+24*light,37+10*light);
      const tips=packed(75+24*light,85+24*light,40+10*light);
      for(let level=0;level<2;level++){
        const lo=level*n,hi=lo+n;
        faces.push([lo+i,lo+next,hi+i,level?mid:leaf],[lo+next,hi+next,hi+i,level?mid:leaf]);
      }
      faces.push([2*n+i,2*n+next,peak,tips]);
    }
    return {vertices,faces,ground};
  }
  function treeMesh(tree,g,compact=false) {
    if(tree.kind==='gorse')return shrubMesh(tree,g);
    if(!tree || !tree.point?.every(Number.isFinite) || tree.point.length!==2 ||
       ![tree.height,tree.radiusAlong,tree.radiusRight].every(n=>Number.isFinite(n)&&n>0))return null;
    const [s,t]=tree.point,ground=g.height(s,t);
    const conifer=tree.crownForm==='conifer';
    if(ground===null)return null;
    const vertices=[],faces=[];
    function vertex(x,y,z){
      vertices.push([s+x*tree.radiusAlong,t+y*tree.radiusRight,z*tree.height]);
      return vertices.length-1;
    }
    function face(a,b,c,wood=false){
      const p=vertices[a],q=vertices[b],r=vertices[c];
      const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const size=Math.hypot(nx,ny,nz);
      if(size<.0001)return;
      const illumination=clamp((.28*nx-.49*ny+.82*nz)/size*.59+.53,0,1);
      const noise=Math.sin(a*23.4+b*.62+c*29.1)*.045;
      const k=illumination+noise;
      const colour=wood?packed(68+48*k,54+39*k,38+30*k)
        :conifer?packed(35+52*k,54+59*k,43+38*k):packed(35+74*k,60+80*k,39+28*k);
      faces.push([a,b,c,colour]);
    }
    function branch(base,tip,baseRadius,tipRadius){
      const ring=(point,radius)=>Array.from({length:7},(_,i)=>{
        const a=2*Math.PI*i/7;
        return vertex(point[0]+radius*Math.cos(a)/tree.radiusAlong,point[1]+radius*Math.sin(a)/tree.radiusRight,point[2]);
      });
      const lower=ring(base,baseRadius),upper=ring(tip,tipRadius);
      for(let i=0;i<7;i++){
        const next=(i+1)%7;
        face(lower[i],lower[next],upper[i],true);face(lower[next],upper[next],upper[i],true);
      }
    }
    const trunkRadius=Math.min(tree.radiusAlong,tree.radiusRight)*.07;
    if(conifer){
      branch([0,0,-.012],[0,0,.93],trunkRadius,trunkRadius*.10);
      // Overlapping whorls taper to the tip. Each sits inside the measured
      // crown envelope, with short and long branches alternating around it.
      for(let tier=0;tier<7;tier++){
        const bottom=.20+.10*tier,top=Math.min(1,bottom+.25),radius=(1-bottom)/.8;
        const tip=vertex(0,0,top),centre=vertex(0,0,bottom+.05),rim=[];
        for(let i=0;i<12;i++){
          const angle=i*Math.PI/6+.43*tier+Math.sin(s+t);
          const width=radius*(i%2?.78:1);
          rim.push(vertex(width*Math.cos(angle),width*Math.sin(angle),bottom+(i%2?.04:0)));
        }
        for(let i=0;i<rim.length;i++){
          const j=(i+1)%rim.length;
          face(rim[i],rim[j],tip);face(rim[j],rim[i],centre);
        }
      }
      return {vertices,faces,ground};
    }
    const fork=[.015,-.025,.28];
    branch([0,0,-.012],fork,trunkRadius,trunkRadius*.75);
    const flank=compact&&flanksThirdRoll(tree);
    if(!compact||flank)for(let i=0;i<5;i++){
      const a=i*2.4;
      branch(fork,[.47*Math.cos(a),.43*Math.sin(a),.55+.05*Math.cos(i)],trunkRadius*.69,trunkRadius*.17);
    }
    // Offset lobes give the crown a recognisable silhouette from any orbit.
    function foliage(x,y,z,rx,ry,rz,phase,sectors,bands){
      const bottom=vertex(x,y,z-rz),top=vertex(x,y,z+rz),rings=[];
      for(let j=1;j<bands;j++){
        const phi=Math.PI*j/bands,ring=[];
        for(let i=0;i<sectors;i++){
          const angle=2*Math.PI*(i+.2*(j%2))/sectors+phase;
          const lobe=1+.054*Math.sin(5*angle+phi*2)+.041*Math.sin(3*angle-phi*4);
          const width=Math.sin(phi)*lobe;
          ring.push(vertex(x+rx*width*Math.cos(angle),y+ry*width*Math.sin(angle),
            z-rz*(Math.cos(phi)+.05*Math.sin(7*angle+phase)*Math.sin(phi))));
        }
        rings.push(ring);
      }
      for(let i=0;i<sectors;i++){
        const next=(i+1)%sectors;
        face(bottom,rings[0][next],rings[0][i]);face(rings.at(-1)[i],rings.at(-1)[next],top);
        for(let j=1;j<rings.length;j++){
          const lo=rings[j-1],hi=rings[j];
          face(lo[i],lo[next],hi[i]);face(lo[next],hi[next],hi[i]);
        }
      }
    }
    const phase=compact?Math.sin(s*2+t)*Math.PI:0;
    const [lobes,crownRadius,crownSides,crownBands,lobeSides,lobeBands]=
      !compact?[11,.78,24,12,15,8]:flank?[7,.86,16,7,10,5]:[4,.93,9,5,6,4];
    if(tree.crownHabit==='upright'){
      // An elongated leading crown and ascending side branches make distinct peaks
      // when the taller greenside trees overlap from the ninth tee.
      const turn=Math.sin(s*.43+t*.71)*Math.PI;
      foliage(.04,-.03,.66,.68,.70,.34,turn,crownSides,crownBands);
      for(let i=0;i<6;i++){
        const a=turn+i*2.4,reach=.45+.06*Math.sin(i+turn);
        foliage(reach*Math.cos(a),reach*Math.sin(a),.48+.034*i,
          .46,.47,.23+.02*Math.cos(a),a,lobeSides,lobeBands);
      }
      return {vertices,faces,ground};
    }
    foliage(0,0,.63,crownRadius,crownRadius,.37,.18+phase,crownSides,crownBands);
    for(let i=0;i<lobes;i++){
      const a=2*Math.PI*i/lobes+.09*Math.sin(i*5)+phase;
      const length=.58+.05*Math.sin(3*i),radius=.38+.04*Math.cos(i*2);
      foliage(length*Math.cos(a),length*Math.sin(a),.55+.10*Math.sin(a*3),
        radius,radius,.24+.03*Math.cos(a*5),a,lobeSides,lobeBands);
    }
    return {vertices,faces,ground};
  }
  // Construct one world-space board. Its feet follow the surveyed ground. The
  // panel, lettering and post tops retain their physical dimensions at 3× relief.
  function sponsorMesh(board,g) {
    if(!board)return null;
    const {width,height,clearance,depth,tangent,point,palette}=board;
    const length=Math.hypot(...tangent),a=tangent[0]/length,b=tangent[1]/length;
    const ground=g.height(...point),vertices=[],faces=[];
    const modelPoint=(x,y)=>[point[0]+a*x-b*y,point[1]+b*x+a*y];
    function vertex(x,y,z,foot) {
      const [s,t]=modelPoint(x,y);
      return vertices.push([s,t,foot?g.height(s,t):ground,z])-1;
    }
    const colour=hex=>packed(...[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
    function box(x,span,thick,bottom,top,post) {
      const ids=[];
      for(const z of [bottom,top])for(const y of [-thick/2,thick/2])for(const side of [-1,1])
        ids.push(vertex(x+side*span/2,y,z,post&&z===bottom));
      const shell=colour(post?palette.posts:palette.trim);
      // Quads are ordered bottom left, bottom right, top right, top left
      // for a reader looking at that face, including the reverse lettering.
      for(const [corners,text] of [
        [[2,3,7,6],!post],[[1,0,4,5],!post],[[0,2,6,4],false],
        [[3,1,5,7],false],[[4,6,7,5],false],[[0,1,3,2],false]
      ])faces.push({corners:corners.map(i=>ids[i]),colour:text?0:shell});
    }
    for(const offset of [-.36,.36])box(offset*width,.17,.12,-.10,clearance+.23,true);
    box(0,width,depth,clearance,clearance+height,false);

    const art=document.createElement('canvas');
    art.width=768;art.height=Math.round(art.width*height/width);
    const ctx=art.getContext('2d'),w=art.width,h=art.height;
    ctx.fillStyle=palette.trim;ctx.fillRect(0,0,w,h);
    const edge=.048*w/width;
    ctx.fillStyle=palette.face;ctx.fillRect(edge,edge,w-2*edge,h-2*edge);
    const ppm=w/width;
    ctx.fillStyle=palette.trim;
    for(const x of [-2.8,1.62])ctx.fillRect(w/2+x*ppm,(height-1.66-.015)*ppm,1.18*ppm,.03*ppm);
    function lettering(text,z,glyphHeight,maxWidth,font,ink,spacing) {
      ctx.textAlign='center';ctx.textBaseline='alphabetic';
      ctx.font='bold 100px '+font;ctx.letterSpacing=spacing+'px';
      const m=ctx.measureText(text);
      const cap=m.actualBoundingBoxAscent,desc=m.actualBoundingBoxDescent;
      const scale=Math.min(glyphHeight*ppm/(cap+desc||100),maxWidth*ppm/m.width);
      ctx.save();ctx.translate(w/2,(height-z)*ppm);ctx.scale(scale,scale);
      ctx.fillStyle=ink;ctx.fillText(text,0,(cap-desc)/2);ctx.restore();
    }
    const sans='"Liberation Sans", Arial, sans-serif';
    lettering(board.place,1.66,.21,2.55,sans,palette.trim,5);
    lettering(board.name,.99,.91,width-.75,'"Liberation Serif", Georgia, serif',palette.ink,0);
    lettering(board.caption,.32,.205,3.2,sans,palette.trim,2);
    // Choose a prefiltered face for distant flyover views to avoid shimmering.
    const textures=[];
    for(let image=art;image.width>=6;){
      const dims={w:image.width,ht:image.height};
      const data=image.getContext('2d').getImageData(0,0,dims.w,dims.ht);
      textures.push({...dims,pixels:new Uint32Array(data.data.buffer)});
      const next=document.createElement('canvas');
      next.width=Math.floor(dims.w/2);next.height=Math.max(1,Math.round(dims.ht/2));
      next.getContext('2d').drawImage(image,0,0,next.width,next.height);image=next;
    }
    return {vertices,faces,textures,modelPoint};
  }

  function contourSegments(g) {
    const result=[];
    for(const ids of g.tris){
      const p=ids.map(n=>g.points[n]),z=p.map(v=>v[2]);
      for(let n=Math.ceil(Math.min(...z)*2);n<=Math.max(...z)*2;n++){
        const level=n/2,cut=[];
        for(let c=0;c<3;c++){const a=p[c],b=p[(c+1)%3];if((a[2]<level)===(b[2]<level))continue;
          const f=(level-a[2])/(b[2]-a[2]);cut.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);}
        if(cut.length===2)result.push([cut[0],cut[1],n%2===0]);
      }
    }
    return result;
  }
  // The hole-wide texture has about five texels per metre. Give the small
  // survey overlay its own ground coordinates so its lines stay fine at zoom.
  function makeRollInk(roll,g,w,ht){
    const points=[...roll.band,...roll.profile];
    const tMin=Math.floor(Math.min(...points.map(p=>p[1])))-1,tMax=Math.ceil(Math.max(...points.map(p=>p[1])))+1;
    const sMin=Math.floor(Math.min(...points.map(p=>p[0])))-1,sMax=Math.ceil(Math.max(...points.map(p=>p[0])))+1;
    const ppm=48,c=document.createElement('canvas');
    c.width=(tMax-tMin)*ppm;c.height=(sMax-sMin)*ppm;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const trace=points=>{
      ctx.beginPath();points.forEach(([s,t],i)=>{
        const x=(t-tMin)*ppm,y=(sMax-s)*ppm;
        if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      });
    };
    ctx.lineJoin='round';ctx.lineCap='round';
    trace(roll.band);ctx.closePath();ctx.fillStyle='rgba(244,179,78,.28)';ctx.fill();
    ctx.lineWidth=.24*ppm;ctx.strokeStyle='rgba(255,223,155,.80)';ctx.stroke();
    trace(roll.spine);ctx.lineWidth=.56*ppm;ctx.strokeStyle='#685335';ctx.stroke();
    ctx.lineWidth=.32*ppm;ctx.strokeStyle='#ffd083';ctx.stroke();
    trace(roll.profile);ctx.lineWidth=.35*ppm;ctx.strokeStyle='rgba(60,69,43,.80)';ctx.stroke();
    ctx.setLineDash([1.1*ppm,.55*ppm]);ctx.lineWidth=.22*ppm;ctx.strokeStyle='#fff1cf';ctx.stroke();

    // Pre-filter the ink at several ground resolutions. A low, oblique
    // viewpoint sees many ground texels per screen pixel across the fairway.
    const levels=[];
    let image=c;
    while(image.width>=16&&image.height>=16){
      const context=image.getContext('2d',{willReadFrequently:true});
      const pixels=context.getImageData(0,0,image.width,image.height).data;
      levels.push({pixels,width:image.width,height:image.height});
      const next=document.createElement('canvas');
      next.width=image.width>>1;next.height=image.height>>1;
      next.getContext('2d',{willReadFrequently:true}).drawImage(image,0,0,next.width,next.height);
      image.width=image.height=1;image=next;
    }
    const uMetres=(w-1)/(g.tMax-g.tMin),vMetres=(ht-1)/(g.sMax-MIN_S);
    return {levels,u0:(tMin-g.tMin)*uMetres,v0:(g.sMax-sMax)*vMetres,
      du:(tMax-tMin)*uMetres,dv:(sMax-sMin)*vMetres};
  }

  // Bilinear coverage in premultiplied alpha keeps the ground colour at
  // the edge of a line and avoids a dark fringe against the aerial image.
  function sampleRollInk(level,x,y,ground){
    const width=level.width,p=level.pixels;
    const u=clamp(x*width-.5,0,width-1),v=clamp(y*level.height-.5,0,level.height-1);
    const i=Math.floor(u),j=Math.floor(v),fx=u-i,fy=v-j;
    const a=4*(j*width+i),b=a+(i+1<width?4:0),c=a+(j+1<level.height?4*width:0),d=c+(b-a);
    const wa=p[a+3]*(1-fx)*(1-fy)/255,wb=p[b+3]*fx*(1-fy)/255;
    const wc=p[c+3]*(1-fx)*fy/255,wd=p[d+3]*fx*fy/255;
    const cover=wa+wb+wc+wd;
    if(!cover)return ground;
    const uncovered=1-cover;
    return packed((ground&255)*uncovered+p[a]*wa+p[b]*wb+p[c]*wc+p[d]*wd+.5,
      (ground>>8&255)*uncovered+p[a+1]*wa+p[b+1]*wb+p[c+1]*wc+p[d+1]*wd+.5,
      (ground>>16&255)*uncovered+p[a+2]*wa+p[b+2]*wb+p[c+2]*wc+p[d+2]*wd+.5);
  }

  // The club's first-hole flyover shows two broad lengthwise cuts following the bend.
  function lightHalfOfFairway(polygon) {
    const stations = [...new Set(polygon.map(([s])=>s))].sort((a,b)=>a-b);
    const left=[], centre=[];
    for(const s of stations) {
      const crossings=[];
      for(let i=0;i<polygon.length;i++) {
        const [start,a]=polygon[i], [end,b]=polygon[(i+1)%polygon.length];
        if(s<Math.min(start,end) || s>Math.max(start,end))continue;
        if(start===end)crossings.push(a,b);
        else crossings.push(a+(b-a)*(s-start)/(end-start));
      }
      const lo=Math.min(...crossings), hi=Math.max(...crossings);
      left.push([s,lo]);centre.push([s,(lo+hi)/2]);
    }
    return left.concat(centre.reverse());
  }

  function makeTexture(h,g,contours,surface,relief,showRanges,greenStudy,roll,detailed=false) {
    const long=g.sMax-MIN_S,wide=g.tMax-g.tMin,ppm=Math.min(6,1920/long);
    const canvas=document.createElement('canvas');
    const w=canvas.width=Math.ceil(wide*ppm),ht=canvas.height=Math.ceil(long*ppm);
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const X=t=>(t-g.tMin)/wide*(w-1),Y=s=>(g.sMax-s)/long*(ht-1);
    const ring=points=>{points.forEach(([s,t],i)=>i?ctx.lineTo(X(t),Y(s)):ctx.moveTo(X(t),Y(s)));ctx.closePath();};
    const path=points=>{ctx.beginPath();ring(points);};
    // A shared ground-plan mask clips the terrain and each flat water plane
    // to exactly the same shoreline, including when using satellite colours.
    if((h.waterSurfaceElevations?.length||h.greenChannel)&&!g.waterLayer){
      const patches=[],mask=new Uint8Array(w*ht);
      // Read coverage only. Colour channels on translucent edge pixels can
      // be rounded during canvas premultiplication, changing a region ID.
      function markRegion(outline,id){
        const xs=outline.map(([,t])=>X(t)),ys=outline.map(([s])=>Y(s));
        const x0=clamp(Math.floor(Math.min(...xs)),0,w),x1=clamp(Math.ceil(Math.max(...xs))+1,0,w);
        const y0=clamp(Math.floor(Math.min(...ys)),0,ht),y1=clamp(Math.ceil(Math.max(...ys))+1,0,ht);
        const width=x1-x0,height=y1-y0;
        if(!width||!height)return;
        ctx.clearRect(x0,y0,width,height);ctx.fillStyle='#fff';path(outline);ctx.fill();
        const pixels=ctx.getImageData(x0,y0,width,height).data;
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
          if(pixels[(y*width+x)*4+3]>=128)mask[(y0+y)*w+x0+x]=id;
        }
      }
      (h.waterSurfaceElevations??[]).forEach((height,i)=>{
        const outline=h.waters[i];
        if(!Number.isFinite(height)||!outline?.length)return;
        const id=patches.length+1;
        markRegion(outline,id);
        const ss=outline.map(p=>p[0]),ts=outline.map(p=>p[1]);
        const lo=Math.min(...ss),hi=Math.max(...ss),left=Math.min(...ts),right=Math.max(...ts);
        const bank=h.retainingBank?.material==='timber'?new Set(h.retainingBank.line.map(p=>p.join(','))):null;
        const faced=bank?outline.map((p,j)=>bank.has(p.join(','))&&bank.has(outline[(j+1)%outline.length].join(','))):null;
        patches.push({id,height,outline,faced,corners:[[lo,left],[lo,right],[hi,right],[hi,left]]});
      });
      for(const bed of h.greenChannel?.bedPolygons??[])markRegion(bed,255);
      g.waterLayer={mask,patches};
      ctx.clearRect(0,0,w,ht);
    }
    const water=g.waterLayer;
    const compound=h.n===8?window.ROS_SHED8:h.contextYard;
    const area=(pts,fill,edge,line)=>{path(pts);ctx.fillStyle=fill;ctx.fill();if(edge){ctx.lineJoin='round';ctx.strokeStyle=edge;ctx.lineWidth=line*ppm;ctx.stroke();}};
    function stripes(pts,spacing,colour,slant=.32){
      ctx.save();path(pts);ctx.clip();ctx.strokeStyle=colour;ctx.lineWidth=spacing*ppm*.49;
      for(let s=MIN_S-wide;s<g.sMax+wide;s+=spacing){ctx.beginPath();ctx.moveTo(0,Y(s));ctx.lineTo(w,Y(s+wide*slant));ctx.stroke();}ctx.restore();
    }
    if(surface){
      const b=surface.bounds,c=surface.canvas;
      if(!c?.width || !c.height || !b || ![b.sMin,b.sMax,b.tMin,b.tMax].every(Number.isFinite)||b.sMin>MIN_S+.01||b.sMax<g.sMax-.01||b.tMin>g.tMin+.01||b.tMax<g.tMax-.01)throw Error('Imagery does not cover the surveyed strip.');
      const sx=(g.tMin-b.tMin)/(b.tMax-b.tMin)*c.width,sy=(b.sMax-g.sMax)/(b.sMax-b.sMin)*c.height;
      ctx.drawImage(c,sx,sy,wide/(b.tMax-b.tMin)*c.width,long/(b.sMax-b.sMin)*c.height,0,0,w,ht);
      window.RoscommonSurvey.CourseMap.drawLongRough(ctx,h.roughPatches,([s,t])=>[X(t),Y(s)],ppm,true);
    }else{
      const rough=ctx.createLinearGradient(0,0,w,ht);
      rough.addColorStop(0,'#6d8a60');rough.addColorStop(.55,'#819467');rough.addColorStop(1,'#668359');ctx.fillStyle=rough;ctx.fillRect(0,0,w,ht);
      let seed=45021;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      for(let i=0;i<2200;i++){const r=(random()*2+.3)*ppm;ctx.fillStyle=random()<.55?'rgba(32,69,40,.046)':'rgba(218,221,158,.058)';ctx.beginPath();ctx.ellipse(random()*w,random()*ht,r,r*1.5,.5,0,2*Math.PI);ctx.fill();}
      window.RoscommonSurvey.CourseMap.drawLongRough(ctx,h.roughPatches,([s,t])=>[X(t),Y(s)],ppm,false);
      // General canopy coverage is a ground texture on the course-colour surface.
      if(h.canopy)h.canopy.forEach((row,i)=>Array.from(row).forEach((digit,j)=>{
        const v=parseInt(digit,36);if(v<3)return;
        const x=X(g.tMin+4*j),y=Y(MIN_S+4*i),r=(2.6+v*.12)*ppm,shadow=ctx.createRadialGradient(x,y,0,x,y,r);
        shadow.addColorStop(0,'rgba(33,67,49,.55)');shadow.addColorStop(1,'rgba(46,81,51,0)');ctx.fillStyle=shadow;ctx.fillRect(x-r,y-r,r*2,r*2);
      }));
      for(const polygon of h.fairways){
        if(h.n===1){
          area(polygon,'#8aa662','#708c56',2.4);
          area(lightHalfOfFairway(polygon),'#94b06c');
          continue;
        }
        area(polygon,'#87ad73','#8ea876',4.2);area(polygon,'#84ab6d','#6f965e',.36);
        stripes(polygon,11,detailed?'rgba(223,237,173,.12)':'rgba(223,237,173,.21)',.57);
        stripes(polygon,17,'rgba(81,125,77,.08)',-.45);
      }
      for(const tee of h.additionalTees??[])area(tee.outline,'#afbe83','#627f53',.45);
      for(const polygon of h.paths??[])area(polygon,'#989688','#737769',.22);
      if(h.roadsideContext){
        const {road,coursePerimeter}=h.roadsideContext;
        const line=points=>{
          ctx.beginPath();points.forEach(([s,t],i)=>i?ctx.lineTo(X(t),Y(s)):ctx.moveTo(X(t),Y(s)));
        };
        ctx.lineJoin='round';ctx.lineCap='round';
        line(road.centreline);ctx.strokeStyle='#a2a192';ctx.lineWidth=(road.widthMetres+1.1)*ppm;ctx.stroke();
        ctx.strokeStyle='#656b69';ctx.lineWidth=road.widthMetres*ppm;ctx.stroke();
        line(coursePerimeter.points);ctx.strokeStyle='#75835e';ctx.lineWidth=.48*ppm;ctx.stroke();
      }
      for(const {outline} of h.teeChannel?.sections??[]){
        if(h.teeChannel.reeds===false)area(outline,'#495a49','#778365',.25);
        else area(outline,'#616d41','#899262',.25);
      }
      for(const polygon of h.ditches ?? []){
        area(polygon,'#586549','#77815b',.52);
        stripes(polygon,1.6,'rgba(178,172,120,.19)',-.35);
      }
      if(h.shoreBank){
        area(h.shoreBank,'#8e915d','#7d865b',.25);
        stripes(h.shoreBank,1.3,'rgba(189,175,112,.18)',-.27);
      }
      for(const polygon of h.waters){
        if(detailed) globalThis.RoscommonScenery12.pondSurface(ctx,polygon,X,Y,ppm,path);
        else {
          area(polygon,'#5f9593','#a4b19a',.65);
          stripes(polygon,2.4,'rgba(200,221,198,.12)',.04);
        }
      }
      const bank=h.retainingBank?.line;
      if(bank?.length){
        ctx.save();
        ctx.beginPath();
        bank.forEach(([s,t],i)=>i?ctx.lineTo(X(t),Y(s)):ctx.moveTo(X(t),Y(s)));
        ctx.lineJoin='round';ctx.lineCap='round';
        const timber=h.retainingBank.material==='timber';
        ctx.strokeStyle=timber?'#564a3e':detailed?'#454339':'#666d62';ctx.lineWidth=1.1*ppm;ctx.stroke();
        ctx.strokeStyle=timber?'#a69175':detailed?'#a59a80':'#b9b8a8';ctx.lineWidth=(detailed?.27:.62)*ppm;ctx.stroke();
        ctx.restore();
      }
      if(h.crossing?.outline?.length)area(h.crossing.outline,'#c1bbab','#797b70',.28);
      for(const green of h.contextGreens ?? [])area(green,'#abc584','#788f66',.8);
      for(const polygon of [...h.bunkers,...(h.contextBunkers ?? [])]){
        area(polygon,'#d5c28a','#809366',.8);area(polygon,'#e1ca90','#c1aa73',.35);
        const ys=polygon.map(p=>Y(p[0])),xs=polygon.map(p=>X(p[1]));
        const left=Math.min(...xs),top=Math.min(...ys),dx=Math.max(...xs)-left,dy=Math.max(...ys)-top;
        ctx.save();path(polygon);ctx.clip();ctx.fillStyle='rgba(115,89,53,.14)';
        for(let k=0;k<dx*dy/18;k++)ctx.fillRect(left+random()*dx,top+random()*dy,1.5,1);
        ctx.restore();
      }
      for(const polygon of h.bunkerIslands??[])area(polygon,'#72975e','#596f48',.18);
      const green=window.RoscommonSurvey.CourseMap.greenEdge(h);
      if(h.n===1){
        area(green,'#b0c77c','#6e9159',1.8);
        stripes(green,3.8,'rgba(226,234,184,.06)',-.62);
      }else if(detailed){
        area(green,'#81975d','#788b56',2.8);area(green,'#94a96d','#78945b',.48);
        stripes(green,3.6,'rgba(224,234,184,.11)',.83);
        stripes(green,4.0,'rgba(219,232,174,.10)',-.89);
      }else{
        area(green,'#b7c889','#89a668',2.8);area(green,'#b7ce8c','#799858',.48);
        stripes(green,3.4,'rgba(233,242,177,.18)',-.23);
      }
      if(h.teeOutline?.length)area(h.teeOutline,'#afbe83','#627f53',.45);
      else if(!h.teeLabel)area([[-4.5,-3],[-4.5,3],[4.5,3],[4.5,-3]],'#afbe83','#627f53',.45);
      if(!h.teeLabel)for(const t of [-2.8,2.8]){
        ctx.fillStyle='#f9f6d8';ctx.beginPath();ctx.arc(X(t),Y(0),.4*ppm,0,Math.PI*2);ctx.fill();
      }
    }
    if(compound){
      ctx.save();path(compound.yard.outline);
      ctx.fillStyle=surface?'rgba(164,158,136,.20)':compound.yard.colour;ctx.fill();
      ctx.lineJoin='round';ctx.lineWidth=.8*ppm;
      ctx.strokeStyle=surface?'rgba(105,102,83,.25)':'#95927c';ctx.stroke();
      ctx.globalAlpha=surface?.44:1;
      for(const patch of compound.yard.surfaces??[]){
        path(patch.outline);ctx.fillStyle=patch.colour;ctx.fill();
      }
      ctx.restore();
    }
    // Each run covers only the ground between independently identified stakes.
    for(const {points} of h.obLines ?? []){
      if(!points?.length)continue;
      ctx.save();
      if(points.length>1){
        ctx.beginPath();points.forEach(([s,t],i)=>i?ctx.lineTo(X(t),Y(s)):ctx.moveTo(X(t),Y(s)));
        ctx.lineJoin='round';ctx.lineWidth=.85*ppm;ctx.strokeStyle='rgba(44,42,33,.72)';ctx.stroke();
        ctx.setLineDash([2.4*ppm,1.6*ppm]);ctx.lineWidth=.47*ppm;ctx.strokeStyle='#fff9de';ctx.stroke();
      }
      ctx.setLineDash([]);
      for(const [s,t] of points){
        ctx.beginPath();ctx.arc(X(t),Y(s),.65*ppm,0,Math.PI*2);
        ctx.fillStyle='#fff9de';ctx.fill();ctx.lineWidth=.28*ppm;ctx.strokeStyle='#484837';ctx.stroke();
      }
      ctx.restore();
    }
    if((detailed || (h.n!==12 && globalThis.RoscommonScenery12)) && !surface)
      globalThis.RoscommonScenery12.canopyShadows(ctx,detailed?h.trees:window.RoscommonSurvey.CourseMap.trees(h),X,Y,ppm);
    else if(!surface)for(const tree of window.RoscommonSurvey.CourseMap.trees(h)){
      const [s,t]=tree.point;
      ctx.save();
      ctx.translate(X(t)+tree.radiusRight*ppm*.25,Y(s)+tree.radiusAlong*ppm*.27);
      ctx.scale(tree.radiusRight*ppm*1.07,tree.radiusAlong*ppm*1.12);
      const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,'rgba(25,43,25,.44)');shadow.addColorStop(.67,'rgba(25,43,25,.27)');shadow.addColorStop(1,'rgba(25,43,25,0)');
      ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    // The lines follow the same two triangles per grid cell as the model.
    ctx.save();
    if(water||greenStudy){
      ctx.beginPath();ctx.rect(0,0,w,ht);
      for(const patch of water?.patches??[])ring(patch.outline);
      if(greenStudy)ring(greenStudy.outline);
      ctx.clip('evenodd');
    }
    // At the low roll-study angle the general half-metre contours compete
    // with the surveyed band. On aerial/satellite imagery, marching-squares
    // contours read as jagged white mesh seams across the turf.
    for(const major of (roll || surface)?[]:[false,true]){
      ctx.strokeStyle=surface?(major?'rgba(255,247,203,.48)':'rgba(255,247,203,.25)'):(major?'rgba(37,75,46,.44)':'rgba(49,85,48,.25)');
      ctx.lineWidth=(major?.26:.16)*ppm;ctx.beginPath();
      for(const [a,b,strong] of contours)if(strong===major){ctx.moveTo(X(a[1]),Y(a[0]));ctx.lineTo(X(b[1]),Y(b[0]));}
      ctx.stroke();
    }
    ctx.restore();
    if(greenStudy){
      // Render into the surveyed ground's UV coordinates, so guides rotate,
      // scale and disappear behind nearer terrain and trees with the green.
      ctx.save();path(greenStudy.outline);ctx.clip();
      ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
      for(const line of greenStudy.lines){
        line.points.forEach(([s,t],i)=>i?ctx.lineTo(X(t),Y(s)):ctx.moveTo(X(t),Y(s)));
      }
      ctx.strokeStyle='rgba(55,68,45,.88)';ctx.lineWidth=.46*ppm;ctx.stroke();
      ctx.strokeStyle='#fff0b2';ctx.lineWidth=.24*ppm;ctx.stroke();
      for(const {start,end} of greenStudy.arrows){
        const x=X(end[1]),y=Y(end[0]),dx=x-X(start[1]),dy=y-Y(start[0]),n=Math.hypot(dx,dy);
        if(!n)continue;
        const ux=dx/n,uy=dy/n,head=Math.min(n*.32,1.4*ppm),wing=head*.56;
        ctx.beginPath();ctx.moveTo(X(start[1]),Y(start[0]));ctx.lineTo(x-ux*head*.6,y-uy*head*.6);
        ctx.strokeStyle='#55472a';ctx.lineWidth=.69*ppm;ctx.stroke();
        ctx.strokeStyle='#ffb953';ctx.lineWidth=.39*ppm;ctx.stroke();
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-ux*head-uy*wing,y-uy*head+ux*wing);
        ctx.lineTo(x-ux*head+uy*wing,y-uy*head-ux*wing);ctx.closePath();
        ctx.fillStyle='#ffb953';ctx.fill();ctx.lineWidth=.14*ppm;ctx.strokeStyle='#55472a';ctx.stroke();
      }
      ctx.restore();
    }
    if(compound?.boundary){
      // The internal OB is marked on the course. This approximate mapped ring
      // shows its position without assigning an individual stake to each vertex.
      ctx.save();path(compound.boundary.points);ctx.lineJoin='round';ctx.lineCap='butt';
      ctx.setLineDash([2.15*ppm,1.6*ppm]);
      ctx.strokeStyle='#484638';ctx.lineWidth=1.0*ppm;ctx.stroke();
      ctx.strokeStyle='#fff9e6';ctx.lineWidth=.60*ppm;ctx.stroke();ctx.restore();
    }
    const ranges=showRanges?window.RoscommonSurvey.CourseMap.centreRanges(h):[];
    if(ranges.length)window.RoscommonSurvey.CourseMap.drawRangeLines(ctx,ranges,([s,t])=>[X(t),Y(s)],1.75*ppm,.9*ppm);
    const data=ctx.getImageData(0,0,w,ht),rgba=data.data;
    // Shade the physical slope using smoothly interpolated central differences.
    // Keep the original photograph colours visible beneath the relief shading.
    const sample=g.step,rows=Math.round(long/sample)+1,cols=Math.round(wide/sample)+1;
    const heights=new Float32Array(rows*cols),illumination=new Float32Array(rows*cols);
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)heights[i*cols+j]=g.height(MIN_S+i*sample,g.tMin+j*sample);
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const i0=Math.max(0,i-1),i1=Math.min(rows-1,i+1),j0=Math.max(0,j-1),j1=Math.min(cols-1,j+1);
      const ds=(heights[i1*cols+j]-heights[i0*cols+j])/(sample*(i1-i0));
      const dt=(heights[i*cols+j1]-heights[i*cols+j0])/(sample*(j1-j0));
      illumination[i*cols+j]=clamp((ds*.6+dt*.9)*relief,-.33,.35)*(surface?.48:1);
    }
    for(let y=0;y<ht;y++){
      const a=(ht-1-y)/(ht-1)*(rows-1),i=Math.min(rows-2,Math.floor(a)),fy=a-i;
      for(let x=0;x<w;x++){
        if(water?.mask[y*w+x])continue;
        const b=x/(w-1)*(cols-1),j=Math.min(cols-2,Math.floor(b)),fx=b-j,k=i*cols+j;
        const light=1+(illumination[k]*(1-fx)+illumination[k+1]*fx)*(1-fy)+(illumination[k+cols]*(1-fx)+illumination[k+cols+1]*fx)*fy;
        const idx=4*(y*w+x);rgba[idx]*=light;rgba[idx+1]*=light;rgba[idx+2]*=light;
      }
    }
    if(roll&&!g.rollInk)g.rollInk=makeRollInk(roll,g,w,ht);
    return {w,ht,pixels:new Uint32Array(data.data.buffer),waterMask:water?.mask,region:0,rollInk:roll?g.rollInk:null};
  }

  // Scanline triangle rasterizer. Both z and texture coordinates are
  // perspective-correct, including triangles clipped at the near plane.
  function raster(frame,a,b,c,colour,texture,object=colour?0:1) {
    const w=frame.width,h=frame.height,pixels=frame.pixels,depth=frame.depth;
    const dx1=b.x-a.x,dy1=b.y-a.y,dx2=c.x-a.x,dy2=c.y-a.y;
    const det=dx1*dy2-dx2*dy1;
    const minY=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)-.5)),maxY=Math.min(h-1,Math.floor(Math.max(a.y,b.y,c.y)-.5));
    if(Math.abs(det)<.001||minY>maxY||Math.max(a.x,b.x,c.x)<0||Math.min(a.x,b.x,c.x)>=w)return;
    const grad=k=>[((b[k]-a[k])*dy2-(c[k]-a[k])*dy1)/det,(dx1*(c[k]-a[k])-dx2*(b[k]-a[k]))/det];
    const [zx,zy]=grad('q'),[ux,uy]=grad('u'),[vx,vy]=grad('v');
    const edges=[[a,b],[b,c],[c,a]],tw=texture.w,th=texture.ht,tex=texture.pixels;
    const guide=colour?null:texture.rollInk;
    let level;
    if(guide){
      const u=a.u/a.q,v=a.v/a.q,full=guide.levels[0];
      const dx=Math.hypot((ux-u*zx)*full.width/guide.du,(vx-v*zx)*full.height/guide.dv)/a.q;
      const dy=Math.hypot((uy-u*zy)*full.width/guide.du,(vy-v*zy)*full.height/guide.dv)/a.q;
      const index=clamp(Math.floor(Math.log2(Math.max(1,dx,dy))),0,guide.levels.length-1);
      level=guide.levels[index];
    }
    for(let y=minY;y<=maxY;y++){
      const row=y+.5;let left=Infinity,right=-Infinity;
      for(let e=0;e<3;e++){const [p,n]=edges[e];
        if((p.y<=row && row<n.y)||(n.y<=row && row<p.y)){const x=p.x+(n.x-p.x)*(row-p.y)/(n.y-p.y);if(x<left)left=x;if(x>right)right=x;}
      }
      const start=Math.max(0,Math.ceil(left-.5)),end=Math.min(w-1,Math.floor(right-.5));
      if(start>end)continue;
      const rx=start+.5-a.x,ry=row-a.y;
      let q=a.q+zx*rx+zy*ry,u=a.u+ux*rx+uy*ry,v=a.v+vx*rx+vy*ry,index=y*w+start;
      for(let x=start;x<=end;x++,index++,q+=zx,u+=ux,v+=vx){
        if(q<=depth[index])continue;
        let ink=colour;
        if(!ink){
          const tu=u/q,tv=v/q;
          const sample=clamp((tu+.5)|0,0,tw-1)+tw*clamp((tv+.5)|0,0,th-1);
          if(texture.waterMask&&texture.waterMask[sample]!==texture.region)continue;
          ink=tex[sample];
          if(guide){
            const x=(tu-guide.u0)/guide.du,y=(tv-guide.v0)/guide.dv;
            if(x>=0&&x<=1&&y>=0&&y<=1)ink=sampleRollInk(level,x,y,ink);
          }
        }
        depth[index]=q;frame.ground[index]=object;
        pixels[index]=ink;
      }
    }
  }
  function cutNear(a,b){
    const k=(NEAR-a.z)/(b.z-a.z);
    return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:NEAR,u:a.u+(b.u-a.u)*k,v:a.v+(b.v-a.v)*k};
  }
  function clipped(vertices) {
    const out=[];
    for(let i=0;i<vertices.length;i++){
      const a=vertices[(i+vertices.length-1)%vertices.length],b=vertices[i];
      if((a.z<NEAR)!==(b.z<NEAR))out.push(cutNear(a,b));if(b.z>=NEAR)out.push(b);
    }
    return out;
  }

  function viewer(host,h,g,{onCamera=()=>{},onSelect=()=>{},onSponsorTap,onGreenTap,onFrame,onError=()=>{}}) {
    const canvas=document.createElement('canvas'),rasterCanvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d'),bitmap=rasterCanvas.getContext('2d');
    if(!ctx || !bitmap)throw Error('This browser could not create the terrain canvas.');
    canvas.tabIndex=0;canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab;outline-offset:-3px';
    canvas.setAttribute('aria-label','3D terrain, hole '+h.n+'. Drag or use arrow keys to orbit. Pinch or use plus and minus to zoom. Tap the terrain to measure a target. Press 0 to fit.');
    const ranges=window.RoscommonSurvey.CourseMap.centreRanges(h);
    const rangeDescription=window.RoscommonSurvey.CourseMap.rangeDescription(h);
    host.append(canvas);
    const shrubs=(h.approachVegetation??[]).filter(f=>f.kind==='gorse').map(f=>({...f,contextOnly:true,
      radiusAlong:Math.max(...f.ring.map(p=>Math.abs(p[0]-f.point[0]))),
      radiusRight:Math.max(...f.ring.map(p=>Math.abs(p[1]-f.point[1])))}));
    const landmarks=[...window.RoscommonSurvey.CourseMap.trees(h),...shrubs];
    const multiple=landmarks.length>1;
    const trees=landmarks.map(landmark=>treeMesh(landmark,g,multiple));
    const board=h.sponsorBoard,sign=sponsorMesh(board,g),boardId=2+trees.length;
    const shed=h.n===8?window.ROS_SHED8:null;
    const compound=shed??h.contextYard;
    const buildings=compound?compound.buildings.map(b=>shedBuilding(b,g)):[];
    let shedFrame=null;
    if(shed){
      const yard=shed.anchors.yard;
      const edge=h.fairways.flat().reduce((a,b)=>magnitude(a,yard)<magnitude(b,yard)?a:b);
      const span=magnitude(edge,yard);
      const playingSide=[edge[0]+7*(edge[0]-yard[0])/span,edge[1]+7*(edge[1]-yard[1])/span];
      shedFrame=[...shed.yard.outline,...shed.boundary.points,playingSide];
    }
    const firstTree=trees.findIndex(Boolean);
    const defaultTree=trees[h.treeFocus]?h.treeFocus:firstTree;
    let activeTree=defaultTree,landmark=landmarks[activeTree],detailTree=null;
    const segments=contourSegments(g),textureCache=new Map();
    const hollow=h.n===8?h.terrainDetail?.anchors:null;
    const carry=waterCarryFrame(h);
    let playViews=null;
    const greenStudy=h.n===2?window.ROS_GREEN2_CONTOURS:h.n===3?window.ROS_GREEN3_CONTOURS:h.n===4?window.ROS_GREEN4_CONTOURS:h.n===5?window.ROS_GREEN5_CONTOURS:h.n===6?window.ROS_GREEN6_CONTOURS:h.n===7?window.ROS_GREEN7_CONTOURS:h.n===10?window.ROS_GREEN10_CONTOURS:h.n===13?window.ROS_GREEN13_CONTOURS:h.n===14?window.ROS_GREEN14_CONTOURS:h.n===15?window.ROS_GREEN15_CONTOURS:h.n===16?window.ROS_GREEN16_CONTOURS:h.n===17?window.ROS_GREEN17_CONTOURS:null;
    const arrow=greenStudy?.arrows[0];
    let downhill=greenStudy?.crossFall?.towards;
    if(arrow&&[10,13,14,15,16,17].includes(h.n))downhill=window.RoscommonSurvey.CourseMap.fallDirection(arrow);
    if(arrow&&!downhill){
      const along=arrow.end[0]-arrow.start[0],right=arrow.end[1]-arrow.start[1];
      downhill=Math.abs(along)>=Math.abs(right)?(along<0?'front':'back'):(right<0?'left':'right');
    }
    const roll=h.n===3?h.fairwayRoll:null;
    const rollCrowns=roll?trees.filter((mesh,i)=>mesh&&flanksThirdRoll(landmarks[i])):[];
    const channel=h.greenChannel;
    const channelMarks=channel?window.RoscommonSurvey.CourseMap.channelMarks(channel):[];
    const crossing=h.teeChannel;
    const crossingMarks=crossing?window.RoscommonSurvey.CourseMap.teeCrossingMarks(crossing):[];
    if([1,2,3,4,5,6,7,10,13,14,15,16,17].includes(h.n)){
      const green=window.RoscommonSurvey.CourseMap.greenEdge(h);
      const greenSand=h.bunkers.filter(ring=>ring.some(p=>magnitude(p,h.centre)<42));
      const short=Math.min(...green.map(p=>p[0]));
      const approach=h.fairways.flat().filter(([s])=>s>=short-17);
      const treesAlongPlay=landmarks.filter(({point:[s,t],radiusRight})=>s>=0&&s<=h.centre[0]&&Math.abs(t)<=36&&radiusRight>0);
      playViews={
        tee:[[0,0],...(h.teeOutline??[]),...h.fairways.flat(),...green,...h.bunkers.flat(),...(h.n===2?[]:h.n===14?carry.points:h.waters.flat()),...(h.ditches??[]).flat(),
          ...treesAlongPlay.flatMap(({point:[s,t],radiusRight:r})=>[[s,t-r],[s,t+r]])],
        green:[...green,...greenSand.flat(),...approach]
      };
      if(crossing){
        const bed=crossing.sections.flatMap(section=>section.outline);
        const decks=crossing.crossings.flatMap(bridge=>bridge.outline);
        playViews.crossing=[...bed,...decks,...(h.additionalTees??[]).flatMap(tee=>tee.outline)];
        playViews.tee.push(...decks);
      }
      // Frame the first fairway's tall flanking trees and the second green's
      // rear trees by their crowns as well as their positions on the ground.
      const framedTrees=h.n===1?landmarks.filter(tree=>tree.featured):h.n===2?
        landmarks.filter(tree=>tree.featured&&tree.point[0]>h.centre[0]&&magnitude(tree.point,h.centre)<48):[];
      if (onFrame && h.n===1) {
        playViews.bunker=[...h.bunkers[0],h.front,h.centre];
        playViews.pond=[...h.waters[0],h.centre];
        playViews.tree=[];
      }
      for(const tree of framedTrees){
        const [s,t]=tree.point,z=tree.height*.62;
        const crown=[[s,t,tree.height],[s+tree.radiusAlong,t,z],
          [s,t-tree.radiusRight,z],[s,t+tree.radiusRight,z]];
        if(h.n===1)crown.push([s-tree.radiusAlong,t,z]);
        playViews.tee.push(...crown);
        if(playViews.tree)playViews.tree.push(...crown);
        if(h.n===2)playViews.green.push(...crown);
      }
      if(h.approachVegetation?.length)playViews.landmarks=h.approachVegetation.flatMap(f=>[...f.ring,[...f.point,f.height]]);
      if(h.bunkerStudy)playViews.bunkers=[...green,...greenSand.flat(),...h.fairways.flat().filter(([s])=>s>=short-32)];
      if(channel)playViews.channel=[...channel.outline,...channel.crossings.flatMap(c=>c.outline),...greenSand.flat(),...green];
      if(roll)playViews.roll=[...roll.band,...roll.profile];
      if(h.roughPatches?.length){
        const points=h.roughPatches.flatMap(p=>p.ring);
        playViews.rough=[...points,h.centre];
        playViews.tee.push(...points);
      }
    }
    const roadside=h.n===12?window.ROS_ROADSIDE12:null;
    const verge=roadsideMesh(roadside,g);
    const structures=buildings.map((mesh,i)=>({mesh,id:boardId+1+i}));
    const channelSurface=channel?greenChannelMesh(channel,g):null;
    if(h.courseTees?.red && h.additionalTees?.some(tee=>tee.markerColour==='red')){
      structures.push({mesh:redTeeBlocks(h.courseTees.red,g),id:1});
    }
    if(h.overheadLine?.groundElevations?.length===2)structures.push({mesh:overheadSpanMesh(h.overheadLine,g),id:1});
    if(crossing)structures.push({mesh:teeBridgeMesh(crossing,g),id:1});
    if(channelSurface)structures.push({mesh:channelSurface,id:1});
    if(verge)structures.push({mesh:verge,id:1});
    if(compound?.boundary)structures.push({mesh:whiteStakes(compound.boundary,g),id:1});
    if(compound){
      for(const hedge of compound.yard.hedges)structures.push({mesh:shedHedge(hedge,g),id:boardId+1+buildings.length});
    }
    // Frame the playable hole on a phone. The rear trace continues beyond the
    // green to the right and remains on the terrain when the player zooms out.
    const roadFrames=roadside && {
      tee:[[0,0],h.centre,...h.teeOutline,...h.greenOutline,...h.waters[0],...roadside.road.points,
        ...roadside.boundary.points.filter(([,t])=>t<=20)],
      roadside:[...Object.values(roadside.anchors),
        ...roadside.boundary.points.filter(p=>magnitude(p,roadside.anchors.boundary)<30)]
    };
    let surface=null,relief=1,unit='yd',preset='tee',zoomLevel=1,yawOffset=0,pitchOffset=0,flyoverPose=null;
    const hollowMarks=hollow?[['Left dip',hollow.left],['Centre low',hollow.centre],['Rise',hollow.shelf]]:[];
    function groundLabel(name,anchor) {
      const metres=Math.hypot(anchor[0],anchor[1]),distance=Math.round(unit==='m'?metres:yards(metres));
      return name+' · '+distance+' '+unit;
    }
    let selectedRedTee=null;
    let ball=[0,0],target=null,customPin=null,w=0,ht=0,ratio=1,frame=null,camera=null,pending=0,dead=false;
    const measuredLegs=()=>window.RoscommonSurvey.CourseMap.shotLegs(ball,target,customPin,h.centre,unit);
    function describe() {
      const detail=preset==='tree'&&landmark?landmark.label+'. '+(h.treeSource||'Crown shape is approximate.')
        : preset==='hollow'
        ? 'Fairway hollow. Approximate distances from the mapped back tee. '+hollowMarks.map(([name,p])=>groundLabel(name,p)).join('. ')+'. '+(relief===3?'Heights shown at three times their actual scale.':'Heights shown at true scale.')
        : preset==='roll'?'Fairway roll on the third approach. '+(rollCrowns.length===2?'A tree stands on either side of the roll, with scattered trees farther into the right rough. ':'')+'The amber band traces the steeper ground across the fairway. The pale dashed line follows the measured ground towards the green. '+(relief===3?'Heights shown at three times their actual scale.':'Heights shown at true scale.')
        : preset==='landmarks'?'Approach landmarks. Gorse in the right rough and a stand of trees on the left. Distances are to green centre.'
        : preset==='bunkers'?h.bunkerStudy.description
        : preset==='rough'?'Long rough at the foot of the hill. The broader patch is on the right. Mown shoulders run between the fairway and the rough on both sides.':preset==='roadside'?'Golf Links Road, the grassy drain inside the course and the approximate boundary near the pond.'
        : preset==='crossing'&&h.n===10?'A path crosses the drain in front of the back tee. The green lies uphill beyond the fairway.'
        : preset==='crossing'?'Two stone-sided bridges cross the reed channel between the mapped tee and the forward tee. Each light deck joins the paths on opposite banks.'
        : preset==='channel'?'View of the channel in front of the seventh green. A timber face borders the gravel bed, with a paved crossing at either end.'
        : preset==='shed'?'Machinery sheds beside the fairway. The white dashes show the approximate internal out-of-bounds line. White stakes mark the boundary on the course.'
        : preset==='green'&&greenStudy?'Putting-surface contours at '+Math.round(greenStudy.interval*100)+' centimetre intervals.'+
          (arrow?' The amber arrow points downhill towards the '+downhill+' as seen from the tee.':'')
        : preset==='carry'&&h.n===14?'The pond borders the right side and back of the green. Two bunkers sit on the left.'
        : preset==='carry'?'View across the pond to the front of the green.':preset==='sponsor'?(board.location||'Close-up from the fairway')+'.':rangeDescription;
      const note=board?board.name+' '+board.place+', sponsorship concept on a course-side board.':'';
      const shot=h.labelShotLegs?measuredLegs().map(leg=>leg.label).join(', ')+'.':'';
      canvas.setAttribute('aria-description',[detail,shot,note].filter(Boolean).join(' '));
    }
    describe();
    const trial=h.n===12 ? globalThis.RoscommonScenery12 : null;
    const frontNineSurround=h.n!==12 && Boolean(globalThis.RoscommonScenery12);
    let detailed=Boolean(trial?.enabled),contextTexture=null,flyoverTrees;
    function displayTrees(){
      if(!detailed)return trees;
      return flyoverTrees??=landmarks.map((tree,i)=>trial.pointedTree(tree)
        ? treeMesh({...tree,crownForm:'conifer'},g,true) : trees[i]);
    }
    function getTexture(photo,scale,view) {
      const guides=view==='green'?greenStudy:null;
      const rollStudy=view==='roll'?roll:null;
      const showRanges=!onFrame && !['hollow','sponsor','roadside','shed','roll','channel','crossing','rough','bunkers','landmarks'].includes(view)&&!guides;
      const key=[photo?'aerial':'course',scale,showRanges,detailed,guides?'green':rollStudy?'roll':''].join(':');
      let result=textureCache.get(key);
      if(!result){
        result=makeTexture(h,g,segments,photo,scale,showRanges,guides,rollStudy,detailed);
        if(textureCache.size===4)textureCache.delete(textureCache.keys().next().value);
        textureCache.set(key,result);
      }
      return result;
    }
    let texture=getTexture(surface,relief,preset);
    const pointers=new Map();let orbit=null,pinch=null,suppressTap=false;
    const hasGreenView=h.n===1 && typeof onGreenTap==='function';
    let drawnCup=null;
    const overFlag=p=>drawnCup && window.RoscommonSurvey.CourseMap.hitsFlag(p,drawnCup.x,drawnCup.y);
    let safe,inside,cachedFit,treeBounds;
    function focusTree(index){
      if(index===activeTree||!trees[index])return;
      activeTree=index;landmark=landmarks[index];detailTree=null;cachedFit=null;
    }
    const report=()=>onCamera({preset,treeIndex:preset==='tree'?activeTree:null,relief,zoom:zoomLevel,canFit:preset!=='tee'||Math.abs(zoomLevel-1)>.001||Math.abs(yawOffset)+Math.abs(pitchOffset)>.001});
    const pad=(style,side,max)=>clamp(parseFloat(style.getPropertyValue('scroll-padding-'+side)) || parseFloat(style.getPropertyValue('--terrain-'+side)) || parseFloat(style.getPropertyValue('--map-inset-'+side)) || 0,0,max);
    function resize(){
      if(dead)return;
      const rect=host.getBoundingClientRect(),nw=Math.round(rect.width),nh=Math.round(rect.height);
      if(nw<2||nh<2)return;
      const style=window.getComputedStyle(host);
      const top=pad(style,'top',nh*.44),bottom=nh-pad(style,'bottom',nh*.36),left=pad(style,'left',nw*.45),right=nw-pad(style,'right',nw*.3);
      const sameSize=nw===w&&nh===ht;
      if(sameSize&&safe&&safe.top===top&&safe.bottom===bottom&&safe.left===left&&safe.right===right)return;
      w=nw;ht=nh;safe={top,bottom,left,right};inside={w:right-left,h:bottom-top};
      // A receipt changes camera insets without resizing the bitmap. Keep the current
      // image and its matching ground hit map until the reframed image is painted.
      if(sameSize&&frame){invalidate();return;}
      ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1250000/(w*ht)));
      canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(ht*ratio));
      const density=Math.min(ratio,Math.sqrt(470000/(w*ht)),1.6);
      rasterCanvas.width=Math.max(1,Math.round(w*density));rasterCanvas.height=Math.max(1,Math.round(ht*density));
      const raw=bitmap.createImageData(rasterCanvas.width,rasterCanvas.height),n=raw.width*raw.height;
      frame={width:raw.width,height:raw.height,raw,pixels:new Uint32Array(raw.data.buffer),depth:new Float32Array(n),ground:boardId+buildings.length+1<=255?new Uint8Array(n):new Uint16Array(n)};
      invalidate();
    }
    function zAt(s,t){
      let z=g.height(s,t);
      if(z===null)return null;
      if(g.waterLayer){
        const x=Math.round((t-g.tMin)/(g.tMax-g.tMin)*(texture.w-1));
        const y=Math.round((g.sMax-s)/(g.sMax-MIN_S)*(texture.ht-1));
        const region=g.waterLayer.mask[y*texture.w+x];
        if(region===255&&channelSurface)z=channelSurface.height(s,t);
        else if(region)z=g.waterLayer.patches[region-1].height;
      }
      return (z-g.minZ)*relief;
    }
    function defaultPitch(){
      // Look over the deeper displayed face when vertical relief is exaggerated.
      if(preset==='crossing')return (relief===3?53:43)*rad;
      if(preset==='channel')return (relief===3?58:30)*rad;
      if(preset==='roll')return rollCrowns.length?Math.atan2(10,Math.hypot(6,46)):15*rad;
      if(preset==='roadside')return 66*rad;
      if(preset==='shed')return 46*rad;
      if(preset==='landmarks')return 46*rad;
      if(preset==='bunkers')return 53*rad;
      if(preset==='rough')return 62*rad;
      if(preset==='tee'&&roadside)return (inside.w<inside.h?57:43)*rad;
      if(preset==='sponsor')return 12*rad;
      if(preset==='hollow')return 24*rad;
      if(preset==='carry')return (h.n===14?50:32)*rad;
      if(preset==='tree')return 27*rad;
      if(onFrame && preset==='overview') return (h.n===1 && inside.w<inside.h ? 36 : 32)*rad;
      if(onFrame && (preset==='tee-area'||preset==='landing')) return 36*rad;
      if(preset==='tee' && h.n===1)return (inside.w<inside.h?43:32)*rad;
      if(preset==='green')return (h.n===7?63:h.n===2?56:50)*rad;
      return (inside.w<inside.h?56:35)*rad;
    }
    function setupCamera(){
      const isGreen=preset==='green',isTree=preset==='tree',portrait=inside.w<inside.h;
      const basePitch=defaultPitch();
      let focus=[(g.sMax+MIN_S)/2,(g.tMin+g.tMax)/2],range=[MIN_S,g.sMax,g.tMin,g.tMax];
      if(onFrame && h.n===1) {
        if (preset==='overview') { range=portrait?[-6,314,-24,26]:[-5,321,-35,39];focus=portrait?[152,0]:[151,2]; }
        if (preset==='tee-area') { range=[-12,86,-12,45];focus=[33,15]; }
        if (preset==='landing') { range=[147,251,-32,30];focus=[199,-.39]; }
      } else if (onFrame && (h.n===2 || h.n===3)) {
        if (preset==='overview') { range=[-16,h.back[0]+16,-39,35];focus=[h.centre[0]/2,0]; }
        if (preset==='tee-area') { range=[-16,90,-37,30];focus=[35,-3]; }
        if (preset==='landing') {
          const [s,t]=h.defaultTarget;
          range=[s-52,s+52,t-32,t+32];focus=[s,t];
        }
      }
      const playFocus=playViews?.[preset];
      const featureFocus=playFocus??(preset==='shed'?shedFrame:roadFrames?.[preset]);
      if(featureFocus)focus=[0,1].map(k=>{
        const values=featureFocus.map(p=>p[k]);
        return (Math.max(...values)+Math.min(...values))/2;
      });
      const throughTrees=preset==='roll'&&rollCrowns.length===2;
      if(throughTrees)focus=[roll.anchor[0],roll.anchor[1]+1.2];
      if((isGreen || isTree) && !playFocus){
        focus=isTree?[landmark.point[0],clamp(landmark.point[1]-landmark.radiusRight*.45,g.tMin,g.tMax)]:[h.centre[0]-3,h.centre[1]];
        const ahead=isTree?37:34,behind=isTree?32:35,side=isTree?landmark.radiusRight*2.25:23;
        range=[Math.max(MIN_S,focus[0]-behind),Math.min(g.sMax,focus[0]+ahead),
          Math.max(g.tMin,focus[1]-side),Math.min(g.tMax,focus[1]+side)];
      }
      if(preset==='hollow'){
        const marks=[hollow.centre,hollow.left,hollow.shelf];
        const along=marks.map(p=>p[0]),side=marks.map(p=>p[1]);
        range=[Math.min(...along)-8,Math.max(...along)+7,Math.min(...side)-5,Math.max(...side)+8];
        if(board){
          const sideEdges=[-.5,.5].map(edge=>sign.modelPoint(edge*board.width,0)[1]);
          range[2]=Math.min(range[2],Math.min(...sideEdges)-1);
          range[3]=Math.max(range[3],Math.max(...sideEdges)+1);
        }
        focus=[(range[0]+range[1])/2,(range[2]+range[3])/2];
      }
      if(preset==='carry'){
        focus=carry.focus;
        range=carry.range;
      }
      const boardView=preset==='sponsor';
      if(boardView)focus=board.point;
      const centreZ=throughTrees?zAt(...roll.anchor)+2.7:zAt(...focus)+(boardView?board.clearance+board.height*.5:0);
      // Use a wider lens close to the third fairway to see the approach
      // through the gap between the two trees and the roll at true scale.
      const f=preset==='roll'||preset==='channel'||preset==='crossing'?Math.min(inside.w,inside.h)*1.08:Math.max(inside.w,inside.h)*1.65;
      function basis(y,p){
        const c=Math.cos(y),s=Math.sin(y),cp=Math.cos(p),sp=Math.sin(p);
        return {R:[-s,c,0],U:[c*sp,s*sp,cp],F:[c*cp,s*cp,-sp]};
      }
      const stamp=[preset,relief,inside.w,inside.h].join('/');
      if(cachedFit?.stamp!==stamp){
        const corners=[];
        if(boardView){
          for(const x of [-board.width*.75,board.width*.75])for(const y of [-1.3,1.3]){
            const [s,t]=sign.modelPoint(x,y);
            for(const dz of [-2.2,2.2])corners.push([s-focus[0],t-focus[1],dz]);
          }
        }else if(featureFocus){
          for(const [s,t,lift=0] of featureFocus)corners.push([s-focus[0],t-focus[1],zAt(s,t)+(h.n===1||h.n===2||preset==='landmarks'?lift:0)-centreZ]);
          if(preset==='roll')for(const tree of rollCrowns){
            for(const [s,t,z] of tree.vertices)corners.push([s-focus[0],t-focus[1],(tree.ground-g.minZ)*relief+z-centreZ]);
          }
          if(preset==='shed')for(const building of buildings){
            for(const [s,t,z,lift] of building.vertices)corners.push([s-focus[0],t-focus[1],(z-g.minZ)*relief+lift-centreZ]);
          }
        }else for(const s of range.slice(0,2))for(const t of range.slice(2)){
          corners.push([s-focus[0],t-focus[1],zAt(s,t)-centreZ]);
          if(preset==='tee')corners.push([s-focus[0],t-focus[1],-2.8-centreZ]);
        }
        if(isTree)corners.push([landmark.point[0]-focus[0],landmark.point[1]-focus[1],zAt(...landmark.point)+landmark.height-centreZ]);
        const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
        const usableW=Math.max(16,inside.w-(featureFocus?36:14)),usableH=Math.max(16,inside.h-36);
        let highest=-Infinity;
        // Fit the actual projected silhouette, including perspective, to both
        // safe screen dimensions. Wide desktop stages can take a side view,
        // whereas the shorter 9th usually fits a phone closer to down the line.
        const playAngles=preset==='landmarks'?[0]:preset==='bunkers'?[2]:preset==='rough'?[4]:preset==='crossing'?[portrait?-48:-12]:preset==='channel'?[8]:preset==='roll'?[throughTrees?Math.atan2(6,46)/rad:64]:isGreen?[8]:portrait?[3]:[44,58,71];
        const angles=onFrame&&preset==='overview'?(h.n===1&&portrait?[-9]:[-26]):onFrame&&(preset==='tee-area'||preset==='landing')?[-22]:playFocus?playAngles:preset==='shed'?[32]:featureFocus?[23]:boardView?[Math.atan2(board.tangent[0],board.tangent[1])/rad+6]:preset==='carry'?[-10]:preset==='hollow'?[portrait?32:62]:isTree?[18]:isGreen?[11]:portrait?[0,2,4,6,8,10,12,15,18,21,24,27,30,35]:[25,33,41,49,57,65,72,79];
        for(const degrees of angles){
          const angle=-degrees*rad,B=basis(angle,basePitch);
          const p=corners.map(v=>[dot(v,B.R),dot(v,B.U),dot(v,B.F)]);
          const extents=d=>{
            let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
            for(const v of p){
              const q=f/(d+v[2]),x=v[0]*q,y=-v[1]*q;
              l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
            }
            return {width:r-l,height:b-t,x:(l+r)/2,y:(b+t)/2};
          };
          let lo=Math.max(NEAR+1,...p.map(v=>NEAR+1-v[2])),hi=lo+5000;
          for(let it=0;it<23;it++){
            const d=(lo+hi)/2,box=extents(d);
            if(box.width>usableW||box.height>usableH)lo=d;else hi=d;
          }
          const box=extents(hi),score=(box.width/usableW)*(box.height/usableH);
          if(score>highest){highest=score;cachedFit={stamp,yaw:angle,d:hi,x:box.x,y:box.y};}
        }
      }
      const yaw=flyoverPose?flyoverPose.yaw:cachedFit.yaw+yawOffset;
      const pitch=flyoverPose?clamp(flyoverPose.pitch,minPitch(),78*rad):clamp(basePitch+pitchOffset,minPitch(),78*rad);
      const active=basis(yaw,pitch),d=flyoverPose?flyoverPose.d:cachedFit.d/zoomLevel;
      const activeFocus=flyoverPose?flyoverPose.focus:focus;
      const activeCentreZ=flyoverPose?(zAt(clamp(activeFocus[0],MIN_S,g.sMax),clamp(activeFocus[1],g.tMin,g.tMax))??centreZ):centreZ;
      const weight=flyoverPose?0:Math.max(0,1-Math.abs(yawOffset)*.4-Math.abs(pitchOffset)*.6);
      const ox=(safe.left+safe.right)/2-cachedFit.x*weight,oy=(safe.top+safe.bottom)/2+4-cachedFit.y*weight;
      function eye(s,t,z,u=0,v=0) {
        const ds=s-activeFocus[0],dt=t-activeFocus[1],dz=z-activeCentreZ;
        return {x:ds*active.R[0]+dt*active.R[1],y:ds*active.U[0]+dt*active.U[1]+dz*active.U[2],
          z:d+ds*active.F[0]+dt*active.F[1]+dz*active.F[2],u,v};
      }
      const project=(v,factorX=1,factorY=factorX)=>{
        const q=1/v.z;
        return {x:(ox+f*v.x*q)*factorX,y:(oy-f*v.y*q)*factorY,q,u:v.u*q,v:v.v*q};
      };
      return {eye,project,active,d,f,ox,oy,focus:activeFocus,centreZ:activeCentreZ};
    }
    const abbrev=p=>Number.isFinite(p?.[0])&&Number.isFinite(p?.[1]);
    function groundPoint(p,lift=0){
      if(!abbrev(p))return null;
      const z=zAt(...p);if(z===null)return null;const e=camera.eye(p[0],p[1],z+lift);
      return e.z<NEAR?null:camera.project(e);
    }
    function background(){
      if(detailed){
        const sky=ctx.createLinearGradient(0,0,0,ht);
        sky.addColorStop(0,'#a7c2cf');sky.addColorStop(.6,'#d7e1d5');sky.addColorStop(1,'#b4c39f');
        ctx.fillStyle=sky;ctx.fillRect(0,0,w,ht);return;
      }
      const fill=ctx.createLinearGradient(0,0,w,ht);fill.addColorStop(0,'#d9dfcf');fill.addColorStop(.52,'#e9ebdc');fill.addColorStop(1,'#cdd4bd');
      ctx.fillStyle=fill;ctx.fillRect(0,0,w,ht);
      ctx.fillStyle='rgba(57,77,55,.13)';
      for(let x=8;x<w;x+=17)for(let y=9;y<ht;y+=17)ctx.fillRect(x,y,.8,.8);
      const pts=[[MIN_S,g.tMin],[g.sMax,g.tMin],[g.sMax,g.tMax],[MIN_S,g.tMax]].map(([s,t])=>camera.eye(s,t,-4.8));
      const clippedShadow=clipped(pts).map(p=>camera.project(p));
      if(clippedShadow.length<3)return;
      ctx.save();ctx.fillStyle='rgba(67,76,51,.15)';ctx.shadowBlur=20;ctx.shadowColor='rgba(53,66,45,.32)';ctx.shadowOffsetY=6;ctx.beginPath();
      clippedShadow.forEach(({x,y},i)=>i?ctx.lineTo(x+3,y+4):ctx.moveTo(x+3,y+4));ctx.closePath();ctx.fill();ctx.restore();
    }
    function render(){
      if(!frame || dead)return;
      camera=setupCamera();ctx.setTransform(ratio,0,0,ratio,0,0);
      background();frame.pixels.fill(0);frame.depth.fill(0);frame.ground.fill(0);
      const sx=frame.width/w,sy=frame.height/ht;
      const eye=g.points.map(([s,t,z,u,v])=>camera.eye(s,t,(z-g.minZ)*relief,u*(texture.w-1),v*(texture.ht-1)));
      const projected=eye.map(v=>v.z<NEAR?null:camera.project(v,sx,sy));
      function triangle(a,b,c,colour,object=colour?0:1,tex=texture){
        const points=[a,b,c];if(points.every(p=>p.z<NEAR))return;
        const front=(points.every(p=>p.z>=NEAR)?points:clipped(points)).map(p=>camera.project(p,sx,sy));
        for(let i=1;i+1<front.length;i++)raster(frame,front[0],front[i],front[i+1],colour,tex,object);
      }
      if(detailed){
        trial.drawSurround(g,MIN_S,relief,camera.eye,triangle,contextTexture);
        // Background scenery carries no playable depth or shot coordinates.
        frame.depth.fill(0);
      }else if(frontNineSurround){
        globalThis.RoscommonScenery12.drawSurround(g,MIN_S,relief,camera.eye,triangle,null);
        frame.depth.fill(0);
      }else for(let i=0;i<g.loop.length;i++){
        const k=g.loop[i],l=g.loop[(i+1)%g.loop.length],a=g.points[k],b=g.points[l];
        const at=eye[k],bt=eye[l],ac=camera.eye(a[0],a[1],(a[2]-g.minZ)*relief-.48);
        const bc=camera.eye(b[0],b[1],(b[2]-g.minZ)*relief-.48);
        const ab=camera.eye(a[0],a[1],-2.8),bb=camera.eye(b[0],b[1],-2.8);
        const across=a[0]===b[0],rim=across?packed(151,147,102):packed(167,157,111),earth=across?packed(99,94,71):packed(115,111,82);
        triangle(at,bt,ac,rim);triangle(ac,bt,bc,rim);triangle(ac,bc,ab,earth);triangle(ab,bc,bb,earth);
      }
      for(const [i,j,k] of g.tris){
        if(projected[i]&&projected[j]&&projected[k])raster(frame,projected[i],projected[j],projected[k],0,texture);
        else triangle(eye[i],eye[j],eye[k],0);
      }
      for(const patch of g.waterLayer?.patches??[]){
        const level=(patch.height-g.minZ)*relief;
        const surfaceTex={...texture,region:patch.id};
        const face=patch.corners.map(([s,t])=>camera.eye(s,t,level,
          (t-g.tMin)/(g.tMax-g.tMin)*(texture.w-1),(g.sMax-s)/(g.sMax-MIN_S)*(texture.ht-1)));
        triangle(face[0],face[1],face[2],0,1,surfaceTex);
        triangle(face[0],face[2],face[3],0,1,surfaceTex);
        // Join the water to the surveyed bank where their heights differ.
        const edge=patch.outline.map(([s,t],i)=>{
          const faced=patch.faced?.[i]||patch.faced?.[(i+patch.outline.length-1)%patch.outline.length];
          const top=g.height(s,t);
          return [camera.eye(s,t,level),camera.eye(s,t,((faced?Math.max(top+.05,patch.height+.32):top)-g.minZ)*relief)];
        });
        for(let i=0;i<edge.length;i++){
          const [a,at]=edge[i],[b,bt]=edge[(i+1)%edge.length],earth=patch.faced?.[i]?packed(119,102,80):packed(109,113,91);
          triangle(a,b,bt,earth,1);triangle(a,bt,at,earth,1);
        }
      }
      for(const {mesh,id} of structures){
        const local=mesh.vertices.map(([s,t,z,lift])=>camera.eye(s,t,(z-g.minZ)*relief+lift));
        const screen=local.map(p=>p.z<NEAR?null:camera.project(p,sx,sy));
        for(const [a,b,c,colour] of mesh.faces){
          if(screen[a]&&screen[b]&&screen[c])raster(frame,screen[a],screen[b],screen[c],colour,texture,id);
          else triangle(local[a],local[b],local[c],colour,id);
        }
      }
      treeBounds=null;
      const shownTrees=displayTrees();
      for(let i=0;i<shownTrees.length;i++){
        let tree=shownTrees[i];if(!tree)continue;
        const selected=i===activeTree,treeId=2+i;
        if(multiple && selected && preset==='tree'){
          detailTree??=treeMesh(landmark,g,false);
          tree=detailTree;
        }
        const base=(tree.ground-g.minZ)*relief,[s,t]=landmarks[i].point;
        const centre=camera.eye(s,t,base+landmarks[i].height/2);
        const radius=Math.hypot(landmarks[i].radiusAlong,landmarks[i].radiusRight,landmarks[i].height*.55);
        if(centre.z+radius<NEAR)continue;
        if(centre.z-radius>NEAR){
          const p=camera.project(centre),distance=centre.z-radius;
          const spanX=radius*(camera.f+Math.abs(p.x-camera.ox))/distance;
          const spanY=radius*(camera.f+Math.abs(p.y-camera.oy))/distance;
          if(p.x+spanX<0||p.x-spanX>w||p.y+spanY<0||p.y-spanY>ht)continue;
        }
        const vertices=tree.vertices.map(([s,t,z])=>camera.eye(s,t,base+z));
        if(selected)treeBounds={top:Infinity,bottom:-Infinity,left:Infinity,right:-Infinity};
        const screen=vertices.map(v=>{
          if(v.z<NEAR)return null;
          const p=camera.project(v,sx,sy);
          if(selected){
            const x=p.x/sx,y=p.y/sy;
            treeBounds.top=Math.min(treeBounds.top,y);treeBounds.bottom=Math.max(treeBounds.bottom,y);
            treeBounds.left=Math.min(treeBounds.left,x);treeBounds.right=Math.max(treeBounds.right,x);
          }
          return p;
        });
        for(const [a,b,c,colour] of tree.faces){
          if(screen[a]&&screen[b]&&screen[c])raster(frame,screen[a],screen[b],screen[c],colour,texture,treeId);
          else triangle(vertices[a],vertices[b],vertices[c],colour,treeId);
        }
      }
      if(sign){
        const points=sign.vertices.map(([s,t,ground,z])=>camera.eye(s,t,(ground-g.minZ)*relief+z));
        for(const face of sign.faces){
          let corners=face.corners.map(i=>points[i]),tex=texture;
          if(!face.colour){
            const front=corners.every(v=>v.z>=NEAR);
            const projected=front?corners.map(v=>camera.project(v,sx,sy)):null;
            const span=projected?Math.hypot(projected[1].x-projected[0].x,projected[1].y-projected[0].y):Infinity;
            tex=sign.textures.find(image=>image.w<=span*1.8)??sign.textures.at(-1);
            corners=corners.map((v,i)=>({...v,u:i===1||i===2?tex.w-1:0,v:i<2?tex.ht-1:0}));
          }
          triangle(corners[0],corners[1],corners[2],face.colour,boardId,tex);
          triangle(corners[0],corners[2],corners[3],face.colour,boardId,tex);
        }
      }
      bitmap.putImageData(frame.raw,0,0);ctx.drawImage(rasterCanvas,0,0,w,ht);
      if (onFrame) onFrame(); else annotate();
    }
    function pixelAt(x,y) {
      if(!frame || !camera || x<0 || y<0 || x>=w || y>=ht)return -1;
      return Math.floor(y*frame.height/ht)*frame.width+Math.floor(x*frame.width/w);
    }
    function isSponsorAt(x,y) {
      return Boolean(sign && onSponsorTap && frame?.ground[pixelAt(x,y)]===boardId);
    }
    function pick(x,y) {
      const i=pixelAt(x,y);
      if(i<0)return null;
      if(!frame.ground[i]||(sign&&frame.ground[i]===boardId))return null;
      if(frame.ground[i]>=2 && frame.ground[i]<boardId)return [...landmarks[frame.ground[i]-2].point];
      const px=i%frame.width,py=Math.floor(i/frame.width);
      const depth=1/frame.depth[i],c=camera,ax=(((px+.5)*w/frame.width)-c.ox)/c.f,ay=(c.oy-((py+.5)*ht/frame.height))/c.f;
      const p=[0,1].map(k=>c.focus[k]+(depth-c.d)*c.active.F[k]+depth*(c.active.R[k]*ax+c.active.U[k]*ay));
      return g.height(...p)===null?null:p;
    }
    function drawRoute(start,end,placeLabel=false){
      if(!abbrev(start)||!abbrev(end))return;
      const steps=Math.max(2,Math.ceil(magnitude(start,end)/2));let previous=null;
      let anchor=null,midpointOffset=Infinity;
      ctx.beginPath();
      for(let j=0;j<=steps;j++){
        const f=j/steps,p=groundPoint([start[0]+f*(end[0]-start[0]),start[1]+f*(end[1]-start[1])],.12);
        if((firstTree>=0||sign||buildings.length) && p && p.x>=0 && p.y>=0 && p.x<w && p.y<ht){
          const index=Math.floor(p.y*frame.height/ht)*frame.width+Math.floor(p.x*frame.width/w);
          if(frame.ground[index]>=2 && frame.depth[index]>p.q){previous=null;continue;}
        }
        if(placeLabel && p && p.x>=safe.left && p.x<=safe.right && p.y>=safe.top && p.y<=safe.bottom && Math.abs(f-.5)<midpointOffset){
          anchor=p;midpointOffset=Math.abs(f-.5);
        }
        if(p && previous)ctx.lineTo(p.x,p.y);else if(p)ctx.moveTo(p.x,p.y);
        previous=p;
      }
      ctx.lineWidth=3;ctx.strokeStyle='rgba(34,54,39,.62)';ctx.stroke();ctx.lineWidth=1.6;ctx.strokeStyle='#fffada';ctx.stroke();
      return anchor;
    }
    function annotate(){
      drawnCup=null;
      const labels=[],markers=[],groundLabels=[],shotLabels=[];
      const studying=preset==='landmarks'||preset==='bunkers'||preset==='rough'||(h.n===14&&preset==='carry')||preset==='roadside'||preset==='shed'||preset==='roll'||preset==='channel'||preset==='crossing';
      const readingGreen=preset==='green'&&greenStudy;
      const finish=customPin??h.centre;
      const redTee=selectedRedTee??h.courseTees?.red;
      const atRedTee=redTee && magnitude(ball,redTee)<.05;
      const fromReference=magnitude(ball,[0,0])<2.3;
      const fromTee=atRedTee||(!selectedRedTee&&fromReference);
      if(!studying&&(!readingGreen||target||!fromTee)){
        for(const leg of measuredLegs()){
          const anchor=drawRoute(leg.start,leg.end,h.labelShotLegs);
          if(anchor)shotLabels.push({p:anchor,type:leg.remaining?'leave':'distance',text:leg.label});
        }
      }
      const pin=groundPoint(finish),tee=groundPoint([0,0]),start=groundPoint(ball),landing=groundPoint(target);
      function mark(p,type,text){
        if(!p || p.x<1 || p.x>w-1 || p.y<safe.top-8 || p.y>safe.bottom+6)return;
        const {x,y}=p;markers.push([x,y]);ctx.beginPath();
        if(type==='green'){
          if(hasGreenView)drawnCup=p;
          ctx.strokeStyle='#263e2d';ctx.lineWidth=3.2;ctx.moveTo(x,y);ctx.lineTo(x,y-20);ctx.stroke();
          ctx.lineWidth=1.25;ctx.strokeStyle='#fffae2';ctx.stroke();ctx.beginPath();ctx.moveTo(x+1,y-20);ctx.lineTo(x+14,y-17.3);ctx.lineTo(x+1,y-11);ctx.closePath();ctx.fillStyle='#d89738';ctx.fill();
        }else if(type==='red-tee'){
          ctx.moveTo(x,y);ctx.bezierCurveTo(x-2,y-4,x-7,y-9,x-7,y-13);
          ctx.arc(x,y-13,7,Math.PI,2*Math.PI);
          ctx.bezierCurveTo(x+7,y-9,x+2,y-4,x,y);ctx.closePath();
          ctx.fillStyle='#ca423f';ctx.fill();ctx.strokeStyle='#fff6e9';ctx.lineWidth=1.6;ctx.stroke();
          ctx.beginPath();ctx.arc(x,y-13,2,0,2*Math.PI);ctx.fillStyle='#fff6e9';ctx.fill();
          markers.push([x,y-13]);
        }else if(type==='aim'){
          ctx.arc(x,y,6,0,Math.PI*2);ctx.fillStyle='#3c5142';ctx.fill();ctx.strokeStyle='#f5d577';ctx.lineWidth=2;ctx.stroke();
          ctx.beginPath();ctx.moveTo(x-10,y);ctx.lineTo(x-4,y);ctx.moveTo(x+4,y);ctx.lineTo(x+10,y);ctx.moveTo(x,y-10);ctx.lineTo(x,y-4);ctx.moveTo(x,y+4);ctx.lineTo(x,y+10);ctx.stroke();
        }else{
          ctx.arc(x,y,4.5,0,Math.PI*2);ctx.fillStyle='#ffffed';ctx.fill();ctx.lineWidth=1.8;ctx.strokeStyle='#496149';ctx.stroke();
        }
        if(text)labels.push({p,type,text,ink:type==='red-tee'?'#ffaaa3':undefined});
      }
      if(!studying)mark(pin,'green',customPin?'Pin':readingGreen?'':'Green');
      if(!studying){
        if(!selectedRedTee)mark(tee,'tee',h.teeLabel||'White tee');
        if(redTee)mark(groundPoint(redTee),'red-tee','Red tee');
        if(!fromTee)mark(start,'ball','Ball');
      }
      const number=target?Math.round(magnitude(ball,target)*(unit==='m'?1:1/.9144)):0;
      if(!studying)mark(landing,'aim',h.labelShotLegs?'':'Target · '+number+' '+unit);
      if(!studying&&treeBounds&&!landmark.contextOnly&&(h.n!==1||preset==='tree')){
        const p=groundPoint(landmark.point,landmark.height*.88);
        if(p && p.x>1 && p.x<w-1 && p.y>=safe.top && p.y<safe.bottom){
          const distance=magnitude(ball,landmark.point);
          const value=Math.round(unit==='m'?distance:yards(distance));
          labels.push({p,type:'tree',text:(landmark.label||'Tree')+' · ≈'+value+' '+unit});
          markers.push([p.x,p.y]);
        }
      }
      if(preset==='hollow')for(const [name,anchor] of hollowMarks){
        const p=groundPoint(anchor,.04);
        if(!p||p.x<safe.left||p.x>safe.right||p.y<safe.top||p.y>safe.bottom)continue;
        const index=Math.floor(p.y*frame.height/ht)*frame.width+Math.floor(p.x*frame.width/w);
        if(frame.ground[index]>=2&&frame.depth[index]>p.q)continue;
        markers.push([p.x,p.y]);
        groundLabels.push({p,type:'hollow',text:groundLabel(name,anchor)});
        ctx.beginPath();ctx.arc(p.x,p.y,4.3,0,2*Math.PI);ctx.fillStyle='#f4c779';ctx.fill();
        ctx.lineWidth=1.8;ctx.strokeStyle='#4b361e';ctx.stroke();
      }
      let studyMarks=[];
      if(preset==='carry'&&h.n===14&&h.retainingBank?.line?.length){
        const bank=h.retainingBank.line;
        studyMarks=[[bank[Math.floor(bank.length/2)],'Retaining bank','#dec79d',.18]];
      }
      if(preset==='landmarks')studyMarks=window.RoscommonSurvey.CourseMap.approachMarks(h,unit).map(({point,label,color,lift})=>[point,label,color,lift]);
      if(preset==='bunkers')studyMarks=window.RoscommonSurvey.CourseMap.bunkerMarks(h).map(({point,label,color})=>[point,label,color,.3]);
      if(preset==='rough')studyMarks=h.roughPatches.map(patch=>[patch.labelPoint,patch.name,'#e9d29b',.2]);
      if(preset==='crossing')studyMarks=crossingMarks.map(({point,label,color})=>[point,label,color,.70]);
      if(preset==='channel')studyMarks=channelMarks.map(({point,label,color})=>[point,label,color,.16]);
      if(preset==='roll')studyMarks=[[roll.profile[0],'Tee side','#fff1cf',.06],[roll.profile.at(-1),'Green side','#fff1cf',.06]];
      if(preset==='roadside')studyMarks=[[roadside.anchors.road,'Road','#e2e4de',.3],
        [roadside.anchors.drain,'Inside drain','#a8ded9',.3],[roadside.anchors.boundary,'Boundary corner','#ffd097',.3]];
      if(preset==='shed'){
        const mark=shed.anchors.shed;
        const roof=buildings.reduce((a,b)=>magnitude(a.anchor,mark)<=magnitude(b.anchor,mark)?a:b);
        const roofLift=(roof.base-g.height(...roof.anchor))*relief+roof.ridge+.16;
        studyMarks=[[roof.anchor,'Machinery sheds','#fcdfac',roofLift],[shed.anchors.boundary,'Internal OB','#fff9e6',.15]];
      }
      for(const [point,text,ink,lift] of studyMarks){
        const p=groundPoint(point,lift);
        if(!p||p.x<safe.left||p.x>=safe.right||p.y<safe.top||p.y>=safe.bottom)continue;
        const index=pixelAt(p.x,p.y);
        if(frame.ground[index]>=2&&frame.depth[index]>p.q)continue;
        markers.push([p.x,p.y]);groundLabels.push({p,type:'feature',text,ink});
        ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,2*Math.PI);ctx.fillStyle=ink;ctx.fill();
        ctx.lineWidth=1.5;ctx.strokeStyle='#243c30';ctx.stroke();
      }
      const occupied=markers.map(([x,y])=>[x-5,y-8,x+5,y+5]);
      function drawRanges(){
        window.RoscommonSurvey.CourseMap.drawRangeLabels(ctx,ranges,p=>{
          const q=groundPoint(p,.16);
          if(!q || q.x<0 || q.x>=w || q.y<0 || q.y>=ht)return null;
          const index=Math.floor(q.y*frame.height/ht)*frame.width+Math.floor(q.x*frame.width/w);
          return frame.ground[index]>=2 && frame.depth[index]>q.q ? null : [q.x,q.y];
        },safe,occupied,unit);
      }
      const shownRanges=preset==='hollow'||preset==='sponsor'||studying||readingGreen?[]:ranges;
      const arcBands=shownRanges.flatMap(({points})=>{
        const screen=points.map(p=>groundPoint(p)).filter(Boolean);
        if(!screen.length)return [];
        const xs=screen.map(p=>p.x),ys=screen.map(p=>p.y);
        return [[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]];
      });
      function drawLabel({p:{x,y},type,text,ink}){
        const shot=type==='leave'||type==='distance';
        ctx.font=shot?'700 13px system-ui,sans-serif':type==='hollow'?'650 13px system-ui, sans-serif':'600 12px Arial, sans-serif';
        ctx.textBaseline='middle';
        const width=Math.ceil(ctx.measureText(text).width)+16,height=23;
        if(width+4>safe.right-safe.left)return;
        let offsets=type==='green'?[[18,-32],[-width-12,-30],[14,10],[-width-12,8]]:[[15,-14],[-width-14,-10],[16,10],[-width-13,12]];
        if(shot||type==='hollow'||type==='feature')for(const lift of [-36,24,-62,50]){
          offsets.push([12,lift],[-width-12,lift],[-width/2,lift]);
        }
        if(type==='tree'){
          const above=treeBounds.top-y-height-6;
          offsets=[[12,above],[-width-12,above],[treeBounds.right-x+8,-12],[treeBounds.left-x-width-8,-12],
            [12,above-height-5],[-width-12,above-height-5],[12,treeBounds.bottom-y+8],
            [12,above-2*(height+5)],[12,treeBounds.bottom-y+height+12]];
        }
        const candidates=offsets.map(([dx,dy])=>[clamp(x+dx,safe.left+2,safe.right-width-2),clamp(y+dy,safe.top+3,safe.bottom-height-3)]);
        const obstacles=type==='tree'?[...occupied,[treeBounds.left,treeBounds.top,treeBounds.right,treeBounds.bottom]]:occupied;
        const fits=([left,top],r)=>left>=r[2]+4||left+width<=r[0]-4||top>=r[3]+3||top+height<=r[1]-3;
        const free=candidates.filter(([left,top])=>obstacles.every(r=>fits([left,top],r))&&!markers.some(([mx,my])=>mx>left-2&&mx<left+width+2&&my>top-2&&my<top+height+2));
        const best=free.find(box=>arcBands.every(r=>fits(box,r)))??free[0];
        if(!best)return;
        const [left,top]=best;occupied.push([left,top,left+width,top+height]);
        ctx.strokeStyle='rgba(43,66,46,.7)';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(clamp(x,left,left+width),clamp(y,top,top+height));ctx.stroke();
        ctx.fillStyle=type==='leave'?'#f4d47e':type==='hollow'?'#3e3527':type==='aim'?'#465039':'#243c30';
        ctx.beginPath();ctx.roundRect(left,top,width,height,5);ctx.fill();
        ctx.fillStyle=ink??(type==='leave'?'#302711':type==='hollow'?'#ffe1a7':type==='aim'?'#fff1b4':'#f6f5de');ctx.textAlign='left';ctx.fillText(text,left+8,top+height/2+.4);
      }
      shotLabels.forEach(drawLabel);
      groundLabels.forEach(drawLabel);
      if(shownRanges.length)drawRanges();
      labels.forEach(drawLabel);
      ctx.textBaseline='alphabetic';
    }
    function invalidate(){
      if(pending||dead)return;
      pending=requestAnimationFrame(()=>{pending=0;try{render();}catch(e){onError('The terrain could not be drawn on this device.');}});
    }
    function selectTreeAt(point){
      if(!multiple || !point)return;
      const hit=landmarks.findIndex(item=>magnitude(item.point,point)<.12);
      if(hit<0 || hit===activeTree)return;
      focusTree(hit);
      if(preset==='tree')report();
    }
    function setShot(value={}){
      const previousTarget=target;
      ball=abbrev(value.ball)?[...value.ball]:[0,0];
      target=abbrev(value.target)?[...value.target]:null;
      customPin=abbrev(value.pin)?[...value.pin]:null;
      selectedRedTee=h.courseTees?.red && abbrev(value.redTeePoint)?[...value.redTeePoint]:null;
      if(h.labelShotLegs)describe();
      if(target && (!previousTarget || magnitude(previousTarget,target)>.01))selectTreeAt(target);
      invalidate();
    }
    function setPreset(value,index){
      if(value==='tree' && Number.isInteger(index))focusTree(index);
      const next=onFrame && (['overview','landing','tee-area'].includes(value) || (['bunker','pond'].includes(value) && playViews?.[value]))?value:value==='landmarks'&&playViews?.landmarks?'landmarks':value==='bunkers'&&playViews?.bunkers?'bunkers':value==='rough'&&playViews?.rough?'rough':value==='crossing'&&crossing?'crossing':value==='channel'&&channel?'channel':value==='roll'&&roll?'roll':value==='shed'&&shed?'shed':value==='roadside'&&roadside?'roadside':value==='sponsor'&&sign?'sponsor':value==='hollow'&&hollow?'hollow':value==='carry'&&carry?'carry':value==='tree'&&landmark?'tree':value==='green'?'green':'tee';
      if(next!==preset)texture=getTexture(surface,relief,next);
      preset=next;zoomLevel=1;yawOffset=0;pitchOffset=0;describe();invalidate();report();
    }
    function setSurface(value){
      const next=value||null;if(next===surface)return true;
      try{
        if(next)for(const key of textureCache.keys())if(key.startsWith('aerial:'))textureCache.delete(key);
        texture=getTexture(next,relief,preset);surface=next;invalidate();return true;
      }catch{return false;}
    }
    function setRelief(value){
      const r=value===3?3:1;if(relief===r)return;
      try{
        texture=getTexture(surface,r,preset);relief=r;describe();invalidate();report();
      }catch{onError('The selected terrain scale could not be displayed.');}
    }
    function setZoom(value){
      zoomLevel=clamp(value,preset==='roadside' ? .1 : .7,4);invalidate();
    }
    function zoom(delta){
      if(!Number.isFinite(delta))return;
      setZoom(zoomLevel*Math.pow(1.35,delta));report();
    }
    function minPitch(){return (preset==='roll'||preset==='sponsor'?7:19)*rad;}
    function setPitchOffset(value){
      const pitch0=defaultPitch();
      pitchOffset=clamp(value,minPitch()-pitch0,78*rad-pitch0);
    }
    const xy=e=>{const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
    const pairDistance=()=>{const [a,b]=pointers.values();return Math.max(1,magnitude(a,b));};
    function startPinch(){pinch={span:pairDistance(),zoom:zoomLevel};orbit=null;suppressTap=true;}
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      const p=xy(e);pointers.set(e.pointerId,p);
      try{canvas.setPointerCapture(e.pointerId);}catch{}
      if(pointers.size>1){startPinch();return;}
      if(suppressTap)return;
      orbit={id:e.pointerId,start:p,yaw:yawOffset,pitch:pitchOffset,moved:false,onSign:isSponsorAt(...p),onFlag:overFlag(p)};
      canvas.style.cursor='grabbing';
    });
    canvas.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId)){
        if((hasGreenView || (sign && onSponsorTap)) && !pointers.size && e.pointerType==='mouse'){
          const p=xy(e);
          canvas.style.cursor=(overFlag(p)||isSponsorAt(...p))?'pointer':'grab';
        }
        return;
      }
      const p=xy(e);pointers.set(e.pointerId,p);
      if(pinch && pointers.size>=2){setZoom(pinch.zoom*pairDistance()/pinch.span);return;}
      if(!orbit||orbit.id!==e.pointerId)return;
      if(magnitude(p,orbit.start)>4)orbit.moved=true;
      if(!orbit.moved)return;
      yawOffset=orbit.yaw-(p[0]-orbit.start[0])*.008;
      setPitchOffset(orbit.pitch+(p[1]-orbit.start[1])*.0055);invalidate();
    });
    function endPointer(e,commit=false){
      if(!pointers.has(e.pointerId))return;
      pointers.delete(e.pointerId);
      if(suppressTap){
        if(pointers.size>=2)startPinch();else pinch=null;
        if(!pointers.size){suppressTap=false;canvas.style.cursor='grab';report();}
        return;
      }
      if(orbit?.id!==e.pointerId)return;
      // A tap is unambiguous only if both pointer endpoints remained close.
      const end=xy(e),overSign=isSponsorAt(...end),overGreen=overFlag(end);
      if(commit && !orbit.moved && magnitude(end,orbit.start)<=5){
        if(orbit.onFlag && overGreen)onGreenTap(canvas);
        else if(orbit.onSign && overSign)onSponsorTap();
        else {
          const point=pick(...end);
          if(point){selectTreeAt(point);onSelect(point);invalidate();}
        }
      }
      orbit=null;canvas.style.cursor=e.pointerType==='mouse' && (overGreen||overSign)?'pointer':'grab';report();
    }
    canvas.addEventListener('pointerup',e=>endPointer(e,true));
    canvas.addEventListener('pointercancel',e=>endPointer(e));
    canvas.addEventListener('lostpointercapture',e=>endPointer(e));
    canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(-clamp(e.deltaY/100,-1,1));},{passive:false});
    canvas.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_','0'].includes(e.key))return;
      e.preventDefault();
      if(e.key==='0')setPreset('tee');
      else if(['+','=','-','_'].includes(e.key))zoom(e.key==='+'||e.key==='='?1:-1);
      else{
        if(e.key==='ArrowLeft')yawOffset-=8*rad;else if(e.key==='ArrowRight')yawOffset+=8*rad;
        else setPitchOffset(pitchOffset+(e.key==='ArrowUp'?1:-1)*5*rad);
        invalidate();report();
      }
    });
    function loadContext(){
      if(detailed && !contextTexture) trial.loadSurround().then(value=>{
        if(dead || !value || contextTexture)return;
        contextTexture=value;
        if(detailed)invalidate();
      });
    }
    const unsubscribe=trial?.onChange(()=>{
      detailed=trial.enabled;
      texture=getTexture(surface,relief,preset);
      loadContext();invalidate();
    });
    loadContext();
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
    observer?.observe(host);window.addEventListener('resize',resize);resize();report();
    return {
      setShot,setSurface,setPreset(p){flyoverPose=null;return setPreset(p);},setRelief,zoom,fit(){flyoverPose=null;setPreset('tee');},
      setFlyoverPose(pose){flyoverPose=pose;invalidate();},
      canvas,resize,
      rotate(dx,dy){flyoverPose=null;yawOffset-=dx*.008;setPitchOffset(pitchOffset+dy*.0055);invalidate();},
      project(s,t,lift=0) {
        const z=zAt(clamp(s,MIN_S,g.sMax),clamp(t,g.tMin,g.tMax));
        const point=camera.eye(s,t,(z??0)+lift);
        return {...camera.project(point),inFront:point.z>=NEAR};
      },
      hitsGround(x,y){return pixelAt(x,y)>=0 && frame.ground[pixelAt(x,y)]>0;},
      unproject(x,y) {
        // Intersect the camera ray with the ground beneath the pointer, even beneath a canopy.
        const c=camera, ax=(x-c.ox)/c.f, ay=(c.oy-y)/c.f;
        const dir=c.active.F.map((v,i)=>v+ax*c.active.R[i]+ay*c.active.U[i]);
        const origin=[...c.focus,c.centreZ].map((v,i)=>v-c.d*c.active.F[i]);
        let z=c.centreZ,s,t;
        for(let i=0;i<12;i++){
          const depth=(z-origin[2])/Math.min(-.01,dir[2]);
          s=origin[0]+depth*dir[0];t=origin[1]+depth*dir[1];
          const next=zAt(clamp(s,MIN_S,g.sMax),clamp(t,g.tMin,g.tMax))??0;
          if(Math.abs(next-z)<.005)break;
          z=next;
        }
        return [s,t];
      },
      setUnit(value){unit=value==='m'?'m':'yd';describe();invalidate();},
      destroy(){dead=true;unsubscribe?.();observer?.disconnect();window.removeEventListener('resize',resize);if(pending)cancelAnimationFrame(pending);
        pointers.clear();textureCache.clear();frame=null;texture=null;surface=null;canvas.remove();rasterCanvas.width=rasterCanvas.height=1;}
    };
  }

  function mount(host,h,options={}){
    try {return viewer(host,h,mesh(h),options);}
    catch(error){options.onError?.(error.message||'The terrain is unavailable.');return null;}
  }
  window.RoscommonSurvey.Terrain3D={mount,detailHeight,waterCarryFrame};
})();
