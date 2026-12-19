// White-tee geometry from the supplied Roscommon QR Caddie Build 5. Distances
// in the strip are metres [along hole, right]. The drawn green approximates its
// edge from mapped front and back markers. Hole 1 canopy and terrain from the
// OPW 2011 survey via Geological Survey Ireland. Contains Irish Public Sector
// Data (GSI and OPW), licensed under CC BY 4.0.
// Expose the original survey geometry helpers. Each hole is registered on demand.
(() => {
  'use strict';
  const holes = new Map();
  function trees(h) {
    return h?.trees ?? (h?.fairwayTree ? [h.fairwayTree] : []);
  }
  const yards = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]) / .9144;
  const clamp = (v,min,max) => Math.max(min, Math.min(max,v));
  const rad = Math.PI/180;
  const arrayRange = (count, create) => Array.from({length:count},(_,i)=>create(i));

  function fallDirection(arrow){
    const heading=Math.atan2(arrow.end[1]-arrow.start[1],arrow.end[0]-arrow.start[0]);
    // Tee-relative directions in clockwise 22.5° sectors, starting away from the tee.
    const directions=['back','back and slightly right','back right','right and slightly back',
      'right','right and slightly toward the tee','front right','front and slightly right',
      'front','front and slightly left','front left','left and slightly toward the tee',
      'left','left and slightly back','back left','back and slightly left'];
    return directions[(Math.round(heading*8/Math.PI)+16)%16];
  }

  function shotLegs(ball,target,pin,centre,unit) {
    const finish=pin??centre;
    function leg(start,end,caption,remaining=false) {
      const metres=Math.hypot(end[0]-start[0],end[1]-start[1]);
      const distance=Math.round(unit==='m'?metres:metres/.9144)+' '+unit;
      return {start,end,distance,label:distance+' '+caption,remaining};
    }
    if(!target)return [leg(ball,finish,pin?'to pin':'to centre')];
    return [leg(ball,target,'to target'),leg(target,finish,pin?'left to pin':'left',true)];
  }

  function fromGps(h,lat,lon) {
    const metres = 6371008.8*rad, lonScale = metres*Math.cos(h.tee[0]*rad);
    const east=(h.centreLL[1]-h.tee[1])*lonScale, north=(h.centreLL[0]-h.tee[0])*metres;
    const len=Math.hypot(east,north), x=(lon-h.tee[1])*lonScale, y=(lat-h.tee[0])*metres;
    return [(x*east+y*north)/len,(x*north-y*east)/len];
  }

  function trace(ctx,points,close=true) {
    ctx.beginPath();
    for (const [i,[x,y]] of points.entries()) {
      if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    if (close) ctx.closePath();
  }

  // The same world-space start line and modelled landing area are projected by
  // the plan map and by the terrain camera. Ground obscured in 3D returns null.
  // Draw in the same local metres as the fairway, so tufts stay put on zoom
  // and in the 3D ground texture. Keep the photograph readable under the tint.
  function drawLongRough(ctx,patches,point,scale,aerial) {
    for(const {ring} of patches??[]){
      ctx.save();
      trace(ctx,ring.map(point));
      ctx.fillStyle=aerial?'rgba(224,193,112,.19)':'#85834f';ctx.fill();
      if(aerial){
        ctx.strokeStyle='rgba(251,225,159,.73)';ctx.lineWidth=clamp(scale*.36,.85,1.75);
        ctx.setLineDash([2.4*ctx.lineWidth,2.7*ctx.lineWidth]);ctx.stroke();
      }else{
        ctx.clip();
        const along=ring.map(p=>p[0]),across=ring.map(p=>p[1]);
        const lo=Math.min(...along),hi=Math.max(...along),left=Math.min(...across),right=Math.max(...across);
        let seed=31907;
        const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
        // A mix of short stems and paired seed heads makes the longer grass
        // legible at fairway scale, even on the muted illustrated basemap.
        const count=Math.ceil((hi-lo)*(right-left)/8);
        ctx.lineWidth=clamp(.30*scale,.52,2.0);ctx.lineCap='round';
        for(const colour of ['rgba(57,72,38,.50)','rgba(227,210,147,.75)']){
          ctx.beginPath();
          for(let i=0;i<count;i++){
            const s=lo+random()*(hi-lo),t=left+random()*(right-left),stem=.45+random()*.9;
            ctx.moveTo(...point([s+stem*.75,t-stem*.27]));
            ctx.lineTo(...point([s,t]));
            ctx.lineTo(...point([s+stem,t+stem*.50]));
          }
          ctx.strokeStyle=colour;ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  function longRoughAt(hole,point) {
    if(!Array.isArray(point)||!Number.isFinite(point[0])||!Number.isFinite(point[1]))return null;
    return hole?.roughPatches?.find(patch=>pointInOutline(patch.ring,point,true))??null;
  }

  function contourLines(h) {
    const lines=[];
    if(!h.rows)return lines;
    for(let row=0; row<h.rows.length-1; row++) for(let col=0; col<h.rows[row].length-1;col++) {
      const values=[h.rows[row][col],h.rows[row+1][col],h.rows[row+1][col+1],h.rows[row][col+1]];
      if(!values.every(Number.isFinite))continue;
      const lo=Math.min(...values), hi=Math.max(...values);
      const a=-20+4*row,r=(h.gridStartRight??-40)+4*col;
      const corners=[[a,r],[a+4,r],[a+4,r+4],[a,r+4]];
      for(let level=Math.ceil(lo/5)*5;level<=hi;level+=5){
        const cut=[];
        for(let i=0;i<4;i++){
          const j=(i+1)%4;
          if((values[i]<level)===(values[j]<level))continue;
          const t=(level-values[i])/(values[j]-values[i]);
          cut.push(corners[i].map((p,k)=>p+t*(corners[j][k]-p)));
        }
        for(let i=1;i<cut.length;i+=2)lines.push([cut[i-1],cut[i],level%10===0]);
      }
    }
    return lines;
  }
  function centreRanges(h) {
    return window.CourseRanges.forHole(h);
  }
  function rangeDescription(h,unit) {
    return window.CourseRanges.describe(centreRanges(h),unit);
  }
  // These distances describe fixed course landmarks relative to green centre.
  // Round to five units to match the precision of the traced vegetation edges.
  function approachMarks(h,unit){
    const distance=point=>Math.hypot(point[0]-h.centre[0],point[1]-h.centre[1]);
    const display=metres=>5*Math.round(metres/(unit==='yd'?.9144:1)/5);
    return (h.approachVegetation??[]).map(feature=>{
      const bush=feature.kind==='gorse',ring=feature.ring;
      const near=display(Math.min(...ring.map((a,i)=>pointSegmentDistance(h.centre,a,ring[(i+1)%ring.length]))));
      const far=display(Math.max(...ring.map(distance)));
      const reading=bush||near===far?display(distance(feature.point)):near+'–'+far;
      return {point:feature.point,label:(bush?'Gorse':'Left trees')+' · ≈'+reading+' '+unit,
        reading:'≈'+reading+' '+unit,color:bush?'#e2bf66':'#b9d6a7',preferRight:bush,lift:feature.height+.6};
    });
  }
  function vegetationFeatures(h){
    const roughShrubs=(h.roughPatches??[]).flatMap(patch=>patch.shrubs??[]);
    return [...(h.approachVegetation??[]),...roughShrubs];
  }
  function drawVegetation(ctx,features,view,aerial){
    for(const feature of features){
      const bush=feature.kind==='gorse';
      // Existing individual crowns form the illustrated tree stand.
      if(!bush&&!aerial)continue;
      trace(ctx,feature.ring.map(view.point));ctx.lineJoin='round';
      ctx.lineWidth=clamp(view.scale*.32,1,2);
      ctx.fillStyle=bush?(aerial?'rgba(183,155,70,.18)':'#778449'):'rgba(94,132,78,.12)';
      ctx.strokeStyle=bush?(aerial?'#ddc477':'#b7a35b'):'rgba(196,219,166,.75)';
      ctx.fill();ctx.stroke();
    }
  }
  function bunkerMarks(h){
    return (h.bunkerLabelPoints??[]).map((point,i)=>({
      point,label:h.bunkerStudy?.mapLabels?.[i]??h.bunkerLabels[i],color:'#f1d99b',preferRight:point[1]>h.centre[1]
    }));
  }
  function channelMarks(channel){
    const front=channel.lip.reduce((a,b)=>a[0]<b[0]?a:b);
    const centres=channel.crossings.map(deck=>[0,1].map(k=>deck.outline.reduce((sum,p)=>sum+p[k],0)/deck.outline.length));
    centres.sort((a,b)=>a[1]-b[1]);
    return [{point:front,label:'Timber face',color:'#edd0a5'},
      ...centres.map((point,i)=>({point,label:i?'Right crossing':'Left crossing',color:'#e0dfcf',preferRight:Boolean(i)}))];
  }
  function teeCrossingMarks(channel){
    const spans=channel.crossings.map(({route})=>[0,1].map(k=>(route[0][k]+route.at(-1)[k])/2))
      .sort((a,b)=>a[1]-b[1]);
    if(spans.length===1){
      const channelPoints=channel.sections.flatMap(section=>section.centreline);
      const centre=channelPoints.reduce((best,p)=>Math.abs(p[1])<Math.abs(best[1])?p:best);
      return [{point:spans[0],label:'Footbridge',color:'#f3e3bc'},
        {point:centre,label:'Drain',color:'#d6dfa8',preferRight:true}];
    }
    const middle=spans[0].map((v,k)=>(v+spans[1][k])/2);
    const distance=p=>Math.hypot(p[0]-middle[0],p[1]-middle[1]);
    const channelPoint=channel.sections.flatMap(section=>section.centreline).reduce((a,b)=>distance(a)<distance(b)?a:b);
    return [{point:spans[0],label:'Left bridge',color:'#f3e3bc'},
      {point:spans[1],label:'Right bridge',color:'#f3e3bc',preferRight:true},
      {point:channelPoint,label:'Reed channel',color:'#d6dfa8'}];
  }
  function drawRangeLines(ctx,ranges,point,outline,stroke) {
    ctx.save();
    ctx.lineJoin='round';ctx.lineCap='round';
    for(const range of ranges){
      trace(ctx,range.points.map(point),false);
      ctx.strokeStyle='rgba(29,43,33,.88)';ctx.lineWidth=outline;ctx.stroke();
      ctx.strokeStyle=range.color;ctx.lineWidth=stroke;ctx.stroke();
    }
    ctx.restore();
  }

  // Labels follow the measured arc as the map pans or the camera rotates.
  function drawRangeLabels(ctx,ranges,project,bounds,occupied,unit) {
    ctx.save();ctx.textAlign='left';ctx.textBaseline='middle';
    for(const range of ranges){
      const pts=range.points,mid=project(range.anchor);
      const edges=[project(pts[0]),project(pts[pts.length-1])].filter(Boolean).sort((a,b)=>a[0]-b[0]);
      ctx.font='700 12px system-ui,sans-serif';
      const label=window.CourseRanges.compactLabel(range,unit);
      const width=Math.ceil(ctx.measureText(label).width)+14,height=21;
      if(width+8>bounds.right-bounds.left || height+8>bounds.bottom-bounds.top)continue;
      let placement=null;
      const anchors=range.labelOnFairway?[mid,...edges]:[...edges,mid];
      for(const q of anchors){
        if(!q)continue;
        const [ax,ay]=q;
        if(ax<bounds.left || ax>bounds.right || ay<bounds.top || ay>bounds.bottom)continue;
        const centreTag=range.labelOnFairway && q===mid;
        const outward=!mid || ax<=mid[0] ? -1 : 1;
        const shifts=centreTag?[-height*.65,height*.65,0]:[0,-height*.68,height*.68,-height,height];
        for(const side of (centreTag?[0]:[outward,-outward])){
          const left=side===0?ax-width/2:side<0?ax-width-8:ax+8;
          const l=clamp(left,bounds.left+3,bounds.right-width-3);
          for(const shift of shifts){
            const t=clamp(ay-height/2+shift,bounds.top+2,bounds.bottom-height-2);
            if(occupied.some(r=>l<r[2]+3 && l+width>r[0]-3 && t<r[3]+3 && t+height>r[1]-3))continue;
            placement={ax,ay,l,t};break;
          }
          if(placement)break;
        }
        if(placement)break;
      }
      if(!placement)continue;
      const {ax,ay,l,t}=placement;
      occupied.push([l,t,l+width,t+height]);
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(clamp(ax,l,l+width),clamp(ay,t+4,t+height-4));
      ctx.lineWidth=2.5;ctx.strokeStyle='#29392c';ctx.stroke();
      ctx.lineWidth=1;ctx.strokeStyle=range.color;ctx.stroke();
      ctx.beginPath();ctx.roundRect(l,t,width,height,5);
      ctx.fillStyle='rgba(23,39,29,.94)';ctx.fill();ctx.stroke();
      ctx.fillStyle=range.color;ctx.fillText(label,l+7,t+10.5);
    }
    ctx.restore();
  }

  function greenEdge(h) {
    if(h.greenOutline?.length>=3)return h.greenOutline;
    const da=h.back[0]-h.front[0], dr=h.back[1]-h.front[1], length=Math.hypot(da,dr);
    const centre=[(h.front[0]+h.back[0])/2,(h.front[1]+h.back[1])/2];
    return arrayRange(72,i=>{
      const u=Math.cos(i*Math.PI/36)*length/2, v=Math.sin(i*Math.PI/36)*length*.42;
      return [centre[0]+(da*u-dr*v)/length, centre[1]+(dr*u+da*v)/length];
    });
  }

  function isOnGreen(h,point) {
    if(!h || !Array.isArray(point) || point.length!==2 || !Number.isFinite(point[0]) || !Number.isFinite(point[1]))return false;
    return pointInOutline(greenEdge(h),point,true);
  }

  function pointInOutline(outline,point,includeBoundary) {
    const [x,y]=point;
    // Crossing parity supports either winding and concave traced outlines.
    let inside=false;
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const [ax,ay]=outline[j],[bx,by]=outline[i];
      const dx=bx-ax,dy=by-ay;
      const cross=dx*(y-ay)-dy*(x-ax);
      if(Math.abs(cross)<=1e-8 && x>=Math.min(ax,bx)-1e-9 && x<=Math.max(ax,bx)+1e-9 &&
          y>=Math.min(ay,by)-1e-9 && y<=Math.max(ay,by)+1e-9)return includeBoundary;
      if((ay>y)!==(by>y) && x<ax+dx*(y-ay)/dy)inside=!inside;
    }
    return inside;
  }

  function pointSegmentDistance([x,y],[ax,ay],[bx,by]){
    const dx=bx-ax,dy=by-ay;
    const f=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);
    return Math.hypot(x-ax-f*dx,y-ay-f*dy);
  }

  // Plan distance along this shot to the farthest mapped edge it crosses.
  // Testing the open intervals discards a line that merely touches a corner.
  function hazardCrossing(outlines,ball,destination,edgeMarginMetres=0) {
    if(outlines.some(ring=>pointInOutline(ring,ball,true)))return {state:'start-inside'};
    if(outlines.some(ring=>pointInOutline(ring,destination,true)))return {state:'end-inside'};
    const ds=destination[0]-ball[0],dt=destination[1]-ball[1],length=Math.hypot(ds,dt);
    const cuts=[0,1];
    for(const ring of outlines)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [s,t]=ring[j],es=ring[i][0]-s,et=ring[i][1]-t;
      const det=ds*et-dt*es;
      if(Math.abs(det)<1e-10)continue;
      const along=((s-ball[0])*et-(t-ball[1])*es)/det;
      const edge=((s-ball[0])*dt-(t-ball[1])*ds)/det;
      if(along>0 && along<1 && edge>=0 && edge<=1)cuts.push(along);
    }
    cuts.sort((a,b)=>a-b);
    const pointAt=f=>[ball[0]+f*ds,ball[1]+f*dt];
    let near=null,far=null;
    for(let i=1;i<cuts.length;i++){
      const start=cuts[i-1],end=cuts[i];
      if(end-start<1e-9)continue;
      const mid=pointAt((start+end)/2);
      if(!outlines.some(ring=>pointInOutline(ring,mid,false)))continue;
      near??=start;
      far=end;
    }
    if(far!==null)return {state:'crossing',nearMetres:near*length,farMetres:far*length,farPoint:pointAt(far)};
    // With no interior crossing, nearest points on two finite segments
    // include an endpoint of at least one of them.
    if(edgeMarginMetres>0 && outlines.some(ring=>ring.some((a,i)=>{
      const b=ring[(i+1)%ring.length];
      return pointSegmentDistance(a,ball,destination)<=edgeMarginMetres
        || pointSegmentDistance(ball,a,b)<=edgeMarginMetres
        || pointSegmentDistance(destination,a,b)<=edgeMarginMetres;
    })))return {state:'skirts-edge'};
    return {state:'clear'};
  }
  function waterCarry(h,ball,destination){
    const crossing=hazardCrossing(h.waters,ball,destination);
    if(crossing.state==='start-inside')return {state:'ball-in-water'};
    if(crossing.state==='end-inside')return {state:'target-in-water'};
    return crossing;
  }

  function overlayTeePaths(ctx,h,project,scale) {
    if(!h.pathJunction)return;
    // Keep the surface and the tree shadows visible through the traced paths.
    ctx.save();ctx.fillStyle='rgba(219,209,177,.22)';
    ctx.strokeStyle='rgba(239,228,199,.55)';ctx.lineWidth=clamp(scale*.23,.6,1.6);
    ctx.lineJoin='round';
    for(const outline of h.paths){
      trace(ctx,outline.map(project));ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }
  // Hatched interiors and observed stake segments are separate layers.
  // Gaps in a survey stay open even where a boundary might continue.
  function hitsFlag([x,y],cupX,cupY){
    return Math.abs(x-(cupX+5))<=22 && Math.abs(y-(cupY-10))<=22;
  }
  function lateralBounds(h){
    const corridor=h.fairways.flat().map(p=>p[1]);
    for(const tree of h.trees??[])corridor.push(tree.point[1]);
    for(const {ring} of h.roughPatches??[])for(const p of ring)corridor.push(p[1]);
    for(const line of h.obLines??[])for(const point of line.points)corridor.push(point[1]);
    return {minRight:Math.min(-55,...corridor),maxRight:Math.max(55,...corridor)};
  }
  function isPlayableBallPoint(h,point){
    if(!h||!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))return false;
    const {minRight,maxRight}=lateralBounds(h);
    // Match the area the ball can reach using the map's drag and keyboard controls.
    return point[0]>=-20 && point[0]<=h.back[0]+20 && point[1]>=minRight-10 && point[1]<=maxRight+10;
  }

  window.CourseMap = {
    register(h) {
      if (h.fairwayTree && h.trees) {
        const original=h.fairwayTree;
        h.fairwayTree=h.trees.find(t=>t.point[0]===original.point[0] && t.point[1]===original.point[1]) || original;
      }
      holes.set(h.n,h);
    },
    holeData: n => holes.get(Number(n)), fromGps, trees, greenEdge, isOnGreen, isPlayableBallPoint, pointInOutline,
    longRoughAt, drawLongRough, overlayTeePaths, vegetationFeatures, waterCarry, hazardCrossing, centreRanges,
    rangeDescription, drawRangeLines, drawRangeLabels, bunkerMarks, approachMarks, channelMarks, teeCrossingMarks,
    shotLegs, fallDirection, hitsFlag
  };
})();
