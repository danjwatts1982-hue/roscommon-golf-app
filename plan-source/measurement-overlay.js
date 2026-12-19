const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
// Release 1 "Glance": two skins. DARK is what this file always drew over the photo. DAY is for the daylight plan:
// the line to the target in ink, the line on to the green and the target ring in gold, labels on paper plates
// (the "to centre" plate gold), words at 15 px. Over the photo the words go up to the 14 px floor.
const FONT = '"Atkinson Hyperlegible Next", system-ui, sans-serif';
const SKIN = {
  dark: {under:'#25382a', toTarget:'#f9f8e9', toCentre:'#f3d37e', ringUnder:'#2e3b2b', ring:'#f9d782', dot:'#ffedbd',
    lead:'#f8f6df', leadGold:'#efd286', plate:'#19382b', plateGold:'#f3d37e', edge:'#ebe6c5', edgeGold:'#4a452d',
    ink:'#fffbea', inkGold:'#292716', font:'700 14px '+FONT, h:26, r:6, lw:1.2},
  day: {under:'#fffdf6', toTarget:'#0f2d23', toCentre:'#e8bf4d', underGold:'#6f5311', ringUnder:'#fffdf6', ring:'#6f5311', dot:'#6f5311',
    lead:'#0f2d23', leadGold:'#6f5311', plate:'#fffdf6', plateGold:'#e8bf4d', edge:'#0d1815', edgeGold:'#6f5311',
    ink:'#0f2d23', inkGold:'#1f1804', font:'700 15px '+FONT, h:28, r:8, lw:1.5}
};

function routeLine(ctx, a, b, ink, under='#25382a') {
  ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b);
  ctx.strokeStyle=under; ctx.lineWidth=4.5; ctx.stroke();
  ctx.strokeStyle=ink; ctx.lineWidth=2; ctx.stroke();
}

// Anchor each label to the visible portion of its leg, even after zooming in.
function visibleMidpoint(a, b, width, height) {
  let first=0, last=1;
  for (const [axis,limit] of [[0,width],[1,height]]) {
    const delta=b[axis]-a[axis];
    if (delta===0) {
      if (a[axis]<0 || a[axis]>limit) return null;
      continue;
    }
    const p=-a[axis]/delta, q=(limit-a[axis])/delta;
    first=Math.max(first,Math.min(p,q)); last=Math.min(last,Math.max(p,q));
    if (first>last) return null;
  }
  const f=(first+last)/2;
  return a.map((v,i)=>v+(b[i]-v)*f);
}

function legTag(ctx, a, b, text, gold, w, h, occupied, skin=SKIN.dark) {
  const centre=visibleMidpoint(a,b,w,h);
  if (!centre) return;
  const [x,y]=centre;
  const width=Math.ceil(ctx.measureText(text).width)+(skin===SKIN.day?20:16), height=skin.h;
  if (width>w-8 || h<height+10) return;
  const margin=5;
  const topLimit=Math.min(56,Math.max(margin,h/3-height));
  const bottomLimit=Math.max(topLimit,h-height-18);
  const candidates=[
    [x+10,y-height/2],[x-width-10,y-height/2],
    [x-width/2,y-height-11],[x-width/2,y+11],
    [x+10,y-height-14],[x-width-10,y+14],
    [x-width/2,y-height-39],[x-width/2,y+39]
  ];
  let box, smallest=Infinity;
  for (const [rawLeft,rawTop] of candidates) {
    const left=clamp(rawLeft,margin,w-width-margin),top=clamp(rawTop,topLimit,bottomLimit);
    const right=left+width,bottom=top+height;
    let overlap=0;
    for (const rect of occupied) {
      overlap+=Math.max(0,Math.min(right,rect[2]+2)-Math.max(left,rect[0]-2))*
        Math.max(0,Math.min(bottom,rect[3]+2)-Math.max(top,rect[1]-2));
    }
    if (overlap>=smallest) continue;
    smallest=overlap; box=[left,top,right,bottom];
    if (!overlap) break;
  }
  if (!box) return;
  const [left,top,right,bottom]=box;
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(clamp(x,left,right),clamp(y,top,bottom));
  ctx.strokeStyle=gold?skin.leadGold:skin.lead; ctx.lineWidth=1.5; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(left,top,width,height,skin.r);
  ctx.fillStyle=gold?skin.plateGold:skin.plate; ctx.fill();
  ctx.strokeStyle=gold?skin.edgeGold:skin.edge; ctx.lineWidth=skin.lw; ctx.stroke();
  ctx.fillStyle=gold?skin.inkGold:skin.ink; ctx.fillText(text,left+(width-ctx.measureText(text).width)/2,top+height/2+.5);
  occupied.push(box);
}

export function drawMeasurement(ctx,start,target,centre,legs,w,h,occupied,day=false) {
  const skin=day?SKIN.day:SKIN.dark;
  ctx.save();
  ctx.lineJoin='round'; ctx.lineCap='round';
  routeLine(ctx,start,target,skin.toTarget,skin.under);
  routeLine(ctx,target,centre,skin.toCentre,skin.underGold||skin.under);
  const [x,y]=target;
  ctx.beginPath();
  ctx.arc(x,y,7.5,0,Math.PI*2);
  for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    ctx.moveTo(x+dx*5.5,y+dy*5.5);ctx.lineTo(x+dx*12,y+dy*12);
  }
  ctx.strokeStyle=skin.ringUnder; ctx.lineWidth=4.5; ctx.stroke();
  ctx.strokeStyle=skin.ring; ctx.lineWidth=2; ctx.stroke();
  ctx.beginPath(); ctx.arc(x,y,2,0,Math.PI*2); ctx.fillStyle=skin.dot; ctx.fill();
  occupied.push([x-13,y-13,x+13,y+13]);
  for (const [sx,sy] of [start,centre]) occupied.push([sx-7,sy-10,sx+7,sy+7]);
  ctx.font=skin.font; ctx.textAlign='left'; ctx.textBaseline='middle';
  legTag(ctx,start,target,legs.toTarget+' '+legs.unit+' to target',false,w,h,occupied,skin);
  legTag(ctx,target,centre,legs.toCentre+' '+legs.unit+' to centre',true,w,h,occupied,skin);
  ctx.restore();
}
