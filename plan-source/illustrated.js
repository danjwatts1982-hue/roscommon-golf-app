// Illustrated survey Plan layers from the original Roscommon course guide.
const clamp = (v,min,max) => Math.max(min, Math.min(max,v));
const rad = Math.PI / 180;

function trace(ctx,points,close=true) {
  ctx.beginPath();
  for (const [i,[x,y]] of points.entries()) {
    if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  if (close) ctx.closePath();
}

function drawVegetation(ctx,features,view,aerial){
  for(const feature of features){
    const bush=feature.kind==='gorse';
    // Existing individual crowns form the illustrated tree stand.
    if(!bush&&!aerial)continue;
    trace(ctx,feature.ring.map(view.point));ctx.lineJoin='round';
    ctx.lineWidth=clamp(view.scale*.32,1,2);
    ctx.fillStyle=bush?(aerial?'rgba(183,155,70,.18)':DAY.gorse):'rgba(94,132,78,.12)';
    ctx.strokeStyle=bush?(aerial?'#ddc477':DAY.gorseEdge):'rgba(196,219,166,.75)';
    ctx.fill();ctx.stroke();
  }
}

export function contourLines(h) {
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

// Release 1 "Glance": the guide's own plan in daylight, the same yardage-book page as the player's Plan.
// Values are a copy of the --m-* map tokens in tokens.css (and play/map-palette.js): keep the three in step.
export const DAY = Object.freeze({
  rough:'#dfe6cd', longRough:'#d0d9b4', trees:'#b4c69d', treeEdge:'#0f2d2326', gorse:'#c3d0a8', gorseEdge:'#0f2d2333',
  fairway:'#a5cd7f', tee:'#8dbb68', stroke:'#0f2d2340', green:'#62a552', otherGreen:'#8fc47a', ink:'#0f2d23', night:'#0d1815', raised:'#fffdf6',
  sand:'#f2dba8', sandEdge:'#8a6a2a', water:'#7fb9de', waterEdge:'#2c6c94', reeds:'#c3d0a8', ditch:'#cdd4b4', bank:'#d9d4b2',
  road:'#c6c4b6', roadEdge:'#8d8f82', yard:'#d9d5c7', building:'#bdb8a8', builtEdge:'#0f2d2366', path:'#efe9d6', pathEdge:'#0f2d2333',
  deck:'#d2cdbd', wall:'#6d6a58', contour:'rgba(15,45,35,.07)', contourMajor:'rgba(15,45,35,.13)', boundary:'#0f2d2399',
  flag:'#a80f3a', gold:'#e8bf4d', goldEdge:'#6f5311', goldInk:'#1f1804'
});
export const PLAN_FONT='"Atkinson Hyperlegible Next", system-ui, sans-serif';

// The illustrated base is only ever shown when there is no photo, so it is always the daylight page:
// flat fills, thin ink outlines, the green edged in ink, the survey's contour lines kept very quiet.
export function baseLayer(canvas,h,view,lines,w,ht,ratio) {
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(ht*ratio);
  const ctx=canvas.getContext('2d');
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const {point,scale}=view;
  // Match the surrounding map when panning beyond the traced survey strip.
  ctx.fillStyle=DAY.rough;ctx.fillRect(0,0,w,ht);
  // The same seeded sequence as before places the canopy symbols, so the trees stand where they always stood.
  let seed=54327+h.n;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let n=0;n<Math.min(5000,w*ht/60);n++){random();random();}
  // This picture is drawn large and scaled down to the screen, so a hairline here is about a third as wide there.
  const hair=Math.max(1.4,.6*scale);
  const area=(pts,fill,edge,thickness=hair)=>{
    trace(ctx,pts.map(point));ctx.fillStyle=fill;ctx.fill();
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=thickness;ctx.lineJoin='round';ctx.stroke();}
  };
  for(const {ring} of h.roughPatches??[])area(ring,DAY.longRough,DAY.gorseEdge);
  for(const shape of h.fairways)area(shape,DAY.fairway,DAY.stroke);
  for(const shape of h.paths??[])area(shape,DAY.path,DAY.pathEdge,hair*.8);
  for(const major of [false,true]){
    ctx.strokeStyle=major?DAY.contourMajor:DAY.contour;ctx.lineWidth=major?Math.max(1,.45*scale):Math.max(.8,.32*scale);ctx.beginPath();
    for(const [a,b,strong] of lines)if(strong===major){ctx.moveTo(...point(a));ctx.lineTo(...point(b));}
    ctx.stroke();
  }
  // Survey canopy offsets use the same strip origin as the ground heights.
  if(h.canopy)h.canopy.forEach((row,i)=>Array.from(row).forEach((char,j)=>{
    const elevation=parseInt(char,36);
    const right=(h.gridStartRight??-40)+j*4;
    if(elevation<3 || (h.n===1 && i<7 && Math.abs(right)<7))return;
    const along=-20+i*4;
    // Individual crowns replace the coarse canopy symbols inside this mapped stand.
    if(h.sharedGroveOutline&&window.CourseMap.pointInOutline(h.sharedGroveOutline,[along,right],true))return;
    const [x,y]=point([along+(random()-.5),right+(random()-.5)]);
    const size=clamp(scale*(2+elevation*.13),1,9);
    random();
    ctx.fillStyle=DAY.trees;ctx.beginPath();ctx.ellipse(x,y,size*1.05,size*.9,-.36,0,Math.PI*2);ctx.fill();
  }));
  for(const shape of h.ditches??[])area(shape,DAY.ditch,DAY.gorseEdge);
  if(h.shoreBank)area(h.shoreBank,DAY.bank,DAY.gorseEdge);
  for(const shape of h.waters)area(shape,DAY.water,DAY.waterEdge,hair*1.2);
  for(const green of h.contextGreens ?? [])area(green,DAY.otherGreen,DAY.stroke);
  for(const shape of [...h.bunkers,...(h.contextBunkers ?? [])])area(shape,DAY.sand,DAY.sandEdge);
  for(const shape of h.bunkerIslands??[])area(shape,DAY.fairway,DAY.stroke);
  const green=window.CourseMap.greenEdge(h);area(green,DAY.green,DAY.ink,hair*1.5);
  const teeShape=h.teeOutline??(h.n===1||h.n===9?[[-4,-3.5],[-4,3.5],[4,3.5],[4,-3.5]]:null);
  if(teeShape?.length>=3)area(teeShape,DAY.tee,DAY.stroke);
  for(const tee of h.additionalTees??[])area(tee.outline,DAY.tee,DAY.stroke);
}

export function courseFeatures(ctx,h,view,aerial,vegetation) {
  ctx.save();
  const compound=h.contextYard;
  if(compound && !aerial){
    const {yard,buildings}=compound;
    const fill=(outline,colour)=>{
      trace(ctx,outline.map(view.point));ctx.fillStyle=colour;ctx.fill();
    };
    // The survey's own yard and roof colours were chosen for the dark plan: on the daylight page they are quiet greys.
    const edge=()=>{ctx.strokeStyle=DAY.builtEdge;ctx.lineWidth=1;ctx.lineJoin='round';ctx.stroke();};
    fill(yard.outline,DAY.yard);edge();
    for(const surface of yard.surfaces)fill(surface.outline,DAY.deck);
    for(const building of buildings){fill(building.footprint,DAY.building);edge();}
  }
  if(h.roadsideContext&&!aerial){
    const {road,coursePerimeter}=h.roadsideContext;
    ctx.lineJoin='round';ctx.lineCap='round';
    trace(ctx,road.centreline.map(view.point),false);
    ctx.strokeStyle=DAY.roadEdge;ctx.lineWidth=(road.widthMetres+1.1)*view.scale;ctx.stroke();
    ctx.strokeStyle=DAY.road;ctx.lineWidth=road.widthMetres*view.scale;ctx.stroke();
    trace(ctx,coursePerimeter.points.map(view.point),false);
    ctx.strokeStyle=DAY.boundary;ctx.lineWidth=Math.max(.75,.48*view.scale);ctx.stroke();
  }
  const bank=h.retainingBank?.line;
  if(bank?.length>=2){
    trace(ctx,bank.map(view.point),false);
    ctx.lineJoin='round';ctx.lineCap='round';
    const timber=h.retainingBank.material==='timber';
    ctx.strokeStyle=!aerial?DAY.wall:timber?'#534739':'rgba(44,52,47,.75)';
    ctx.lineWidth=clamp(view.scale*.8,2,4);ctx.stroke();
    ctx.strokeStyle=!aerial?DAY.path:timber?'#b8a385':'rgba(213,216,202,.80)';
    ctx.lineWidth=clamp(view.scale*.4,.8,2);ctx.stroke();
  }
  if(aerial)window.CourseMap.overlayTeePaths(ctx,h,view.point,view.scale);
  const deck=h.crossing?.outline;
  if(deck?.length>=3){
    trace(ctx,deck.map(view.point));
    ctx.fillStyle=aerial?'rgba(167,169,157,.32)':DAY.deck;ctx.fill();
    ctx.strokeStyle=aerial?'rgba(218,219,202,.66)':DAY.builtEdge;
    ctx.lineWidth=clamp(view.scale*.35,.7,1.7);ctx.stroke();
  }
  if(h.teeChannel){
    const channel=h.teeChannel;
    for(const {outline} of channel.sections){
      trace(ctx,outline.map(view.point));
      ctx.fillStyle=channel.reeds===false?(aerial?'rgba(51,67,53,.30)':DAY.water):(aerial?'rgba(107,109,63,.18)':DAY.reeds);ctx.fill();
      ctx.strokeStyle=aerial?'rgba(196,200,138,.58)':channel.reeds===false?DAY.waterEdge:DAY.gorseEdge;
      ctx.lineWidth=clamp(view.scale*.3,.65,1.4);ctx.stroke();
    }
    for(const deck of channel.crossings){
      trace(ctx,deck.outline.map(view.point));ctx.fillStyle=aerial?'rgba(166,160,144,.36)':DAY.deck;ctx.fill();
      for(const wall of deck.parapets){
        trace(ctx,wall.map(view.point),false);ctx.strokeStyle=aerial?'#525446':DAY.wall;ctx.lineWidth=clamp(view.scale*.40,1,3);ctx.stroke();
      }
    }
  }
  if(h.greenChannel){
    const channel=h.greenChannel;
    ctx.lineJoin='round';ctx.lineCap='round';
    for(const bed of channel.bedPolygons){
      trace(ctx,bed.map(view.point));
      ctx.fillStyle=aerial?'rgba(153,143,111,.53)':DAY.bank;ctx.fill();
      ctx.strokeStyle=aerial?'rgba(79,76,57,.65)':DAY.gorseEdge;
      ctx.lineWidth=clamp(view.scale*.25,.65,1.2);ctx.stroke();
    }
    trace(ctx,channel.lip.map(view.point),false);ctx.strokeStyle=aerial?'#5f513c':DAY.wall;
    ctx.lineWidth=clamp(view.scale*.65,1.35,4);ctx.stroke();
    ctx.strokeStyle=aerial?'rgba(213,201,166,.86)':DAY.path;
    ctx.lineWidth=clamp(view.scale*.20,.55,1.5);ctx.stroke();
    for(const crossing of channel.crossings){
      trace(ctx,crossing.outline.map(view.point));
      ctx.fillStyle=aerial?'rgba(171,170,152,.64)':DAY.deck;ctx.fill();
      ctx.strokeStyle=aerial?'rgba(76,77,62,.64)':DAY.builtEdge;
      ctx.lineWidth=clamp(view.scale*.24,.65,1.3);ctx.stroke();
    }
  }
  for(const tree of h.trees??[]){
    if(aerial&&tree.contextOnly)continue;
    const [x,y]=view.point(tree.point);
    const across=tree.radiusRight*view.scale,along=tree.radiusAlong*view.scale;
    const angle=view.angle-(tree.sharedFrom?.rotationDegrees??0)*rad;
    ctx.beginPath();ctx.ellipse(x,y,across,along,angle,0,2*Math.PI);
    if(aerial){
      ctx.strokeStyle='rgba(210,230,184,.68)';ctx.lineWidth=1;ctx.stroke();
    }else{
      ctx.fillStyle=DAY.trees;ctx.fill();ctx.strokeStyle=DAY.treeEdge;ctx.lineWidth=1;ctx.stroke();
    }
  }
  drawVegetation(ctx,vegetation,view,aerial);
  if(compound?.boundary?.points.length){
    ctx.save();trace(ctx,compound.boundary.points.map(view.point));
    ctx.setLineDash([4,3]);ctx.lineJoin='round';
    ctx.lineWidth=2.6;ctx.strokeStyle=aerial?'#384139':DAY.raised;ctx.stroke();
    ctx.lineWidth=1.3;ctx.strokeStyle=aerial?'#fffbea':DAY.ink;ctx.stroke();ctx.restore();
  }
  let boundaryLabel=null,box=null;
  for(const line of h.obLines??[]){
    const points=line.points.map(view.point);
    if(points.length>1){
      trace(ctx,points,false);ctx.setLineDash([5,4]);ctx.lineJoin='round';
      ctx.lineWidth=3.2;ctx.strokeStyle=aerial?'#363b36':DAY.raised;ctx.stroke();
      ctx.lineWidth=1.6;ctx.strokeStyle=aerial?'#fffbea':DAY.ink;ctx.stroke();ctx.setLineDash([]);
    }
    for(const [i,[x,y]] of points.entries()){
      ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fillStyle=aerial?'#fffbea':DAY.raised;ctx.fill();
      ctx.strokeStyle=aerial?'#3d4841':DAY.ink;ctx.lineWidth=1;ctx.stroke();
      if(!i)continue;
      const [x0,y0]=points[i-1],cx=(x+x0)/2,cy=(y+y0)/2;
      const span=Math.hypot(x-x0,y-y0),b=view.bounds;
      if(span<18 || span<=(boundaryLabel?.span??0) || cx<b.left+8 || cx>b.right-8 || cy<b.top+12 || cy>b.bottom-12)continue;
      boundaryLabel={cx,cy,span};
    }
  }
  if(boundaryLabel){
    const {cx,cy}=boundaryLabel;
    // 14 px is the floor for a label on the map: the plate grows from 15 to 22 px to hold it.
    ctx.font=(aerial?'600 14px ':'700 14px ')+PLAN_FONT;ctx.textBaseline='middle';
    const label='OB · est.',width=ctx.measureText(label).width+14;
    const left=clamp(cx+5,view.bounds.left+2,view.bounds.right-width-2);
    ctx.fillStyle=aerial?'rgba(42,42,39,.9)':DAY.raised;ctx.beginPath();ctx.roundRect(left,cy-23,width,22,6);ctx.fill();
    if(!aerial){ctx.strokeStyle=DAY.night;ctx.lineWidth=1.5;ctx.stroke();}
    ctx.fillStyle=aerial?'#fffbea':DAY.ink;ctx.textAlign='left';ctx.fillText(label,left+7,cy-11.5);
    box=[left,cy-23,left+width,cy-1];
  }
  ctx.restore();
  return box;
}

export function mapSymbols(ctx,destination,view,w,ht,unit,bottomTools=null,day=false) {
  const {point,scale}=view;
  // The scale follows the selected display units.
  const pixelsPerUnit=scale*(unit==='m'?1:.9144), end=view.bounds.right-12;
  const room=bottomTools ? Math.min(w*.35,end-bottomTools[2]-8) : w*.35;
  const distance=bottomTools ? [25,10,5,2,1].find(n=>n*pixelsPerUnit<room) : 25;
  const bar=distance*pixelsPerUnit,y=view.bounds.bottom-7;
  if(bar<room && ht>145){
    const x=bottomTools ? end-bar : view.bounds.left+12;
    ctx.save();
    ctx.font='600 14px '+PLAN_FONT;
    ctx.textAlign=bottomTools?'right':'left';ctx.textBaseline='alphabetic';
    if(bottomTools) {
      ctx.strokeStyle=day?DAY.raised:'#263a2d';ctx.lineWidth=day?3.5:2.5;ctx.lineJoin='round';
      ctx.strokeText(distance+' '+unit,end,y-6);
    }
    ctx.fillStyle=day?DAY.ink:bottomTools?'#f7f5de':'#d4dfc9';
    ctx.fillText(distance+' '+unit,bottomTools?end:x,y-6);
    ctx.strokeStyle=day?DAY.ink:'#c2d0b9';ctx.lineWidth=day?1.5:1;ctx.beginPath();ctx.moveTo(x,y-3);ctx.lineTo(x,y);ctx.lineTo(x+bar,y);ctx.lineTo(x+bar,y-3);ctx.stroke();
    ctx.restore();
  }
  const [gx,gy]=point(destination);ctx.lineCap='round';
  if(day){ctx.lineWidth=4.4;ctx.strokeStyle=DAY.raised;ctx.beginPath();ctx.moveTo(gx,gy);ctx.lineTo(gx,gy-19);ctx.stroke();}
  ctx.lineWidth=day?2.4:2.1;ctx.strokeStyle=day?DAY.ink:'#f9f3d5';ctx.beginPath();ctx.moveTo(gx,gy);ctx.lineTo(gx,gy-19);ctx.stroke();
  trace(ctx,[[gx+1,gy-20],[gx+14,gy-17],[gx+1,gy-12]]);ctx.fillStyle=day?DAY.flag:'#f6d269';ctx.fill();
  if(day){ctx.lineWidth=1.2;ctx.lineJoin='round';ctx.strokeStyle=DAY.ink;ctx.stroke();}
  ctx.fillStyle=day?DAY.raised:'#ffffdf';ctx.beginPath();ctx.arc(gx,gy,2.7,0,Math.PI*2);ctx.fill();
  if(day){ctx.lineWidth=1.4;ctx.strokeStyle=DAY.ink;ctx.stroke();}
}
