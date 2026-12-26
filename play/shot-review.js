import {isPuttBound,reviewedClub} from './story-facts.js?v=ux-r451317r1';
import {holeFacts,expected} from './facts.js?v=ux-r451317r1';
import {shotEvidence,shotFinish,puttStartForDistance,roundCardHole,createRound,teeEstimateLabel} from './round.js?v=ux-r451317r1';
import {HOLES,lieAt,onGreen,planAtlasSpec} from './map.js?v=ux-r451317r1';
import {playsLike} from './wind.js?v=ux-r451317r1';
import {ensureSurveyGround} from './survey-ground.js?v=ux-r451317r1';
import {esc} from './ui.js?v=ux-r451317r1';

const num=Number.isFinite, signed=(x,d=0)=>!num(x)?'—':(x>0?'+':'')+x.toFixed(d);
function sg(x){return '<b class="'+(x>0?'gain':x<0?'loss':'')+'">'+signed(x,2)+'</b>'}
export function reviewData(state,n,ref='scratch',clubTotal=()=>null){
 const h=state.holes[n], facts=holeFacts(n,h,ref,clubTotal,state.cardHoles?roundCardHole(state,n):null)
 const ok=h.shots.length>0&&facts.done&&!facts.mismatch&&!facts.pickedUp&&facts.putts!=null
 const rows=facts.shots.map((s,i)=>{
  const raw=h.shots[i],next=h.shots[i+1],prev=h.shots[i-1],ev=shotEvidence(state,n,i)
  const p=raw.pos,q=shotFinish(raw,next,puttStartForDistance(n,h.puttStart))
  const origin=teeEstimateLabel(raw)
  const adj=p&&q&&!origin?playsLike(n,p,ev.weather,q):null
  const reason=!ok?'Check score and putts':!q||!s.yards?'Finish unknown':s.penalty||raw.drop||next?.drop||prev?.penalty?'Penalty or relief':
   origin?'Tee position estimated':raw.inserted||raw.approx||next?.inserted||next?.approx||prev?.inserted?'Reconstructed position':
   s.reviewDistance||facts.stretch?.index===i?'Check distance':!ev.weather?'Weather unavailable':
   !ev.time||!ev.weather.at||ev.time-ev.weather.at>1200000||ev.time<ev.weather.at?'Weather time uncertain':
   !ev.eligible?'Limited position or shot evidence':!num(adj?.dz)?'Elevation unavailable':''
  const neutral=reason?null:Math.round(s.yards)+adj.total
  return {...s,pin:h.greenPin,sg:ok?s.sg:null,p,q,ev,adj,reason,neutral,origin,club:raw.club||'Unknown club'}
 })
 const putts=Math.min(99,Math.max(0,h.putts||0))
 const ft=i=>i===0?facts.firstPutt?.feet:h.puttDistancesFt?.[i]
 const bound=i=>isPuttBound(ft(i),i)&&(i!==0||facts.firstPutt?.source==='preset')
 for(let j=0;j<putts;j++){
  const start=ft(j),last=j===putts-1,leave=last?0:ft(j+1)
  const valued=ok&&num(start)&&num(leave)&&!bound(j)&&!bound(j+1)
  rows.push({club:'Putter',j,start,leave,bound:bound(j),leaveBound:bound(j+1),measured:!j&&facts.firstPutt?.source==='measured',
   sg:valued?expected('green',start,ref)-1-(last?0:expected('green',leave,ref)):null})
 }
 if(bound(0)&&rows[h.shots.length-1])rows[h.shots.length-1].sg=null
 return {rows,facts,ok}
}
// The map, distances and pointer all use the same metre scale. Only the open
// view owns its SVG image. No bitmap cache, canvas or additional render loop.
const actual='var(--sr-actual,#ffdd87)',neutral='var(--sr-neutral,#a3f6e1)',dark='var(--sr-mark,#0c3229)',ink='var(--sr-mark-ink,#fff)'
const validPoint=p=>num(p?.x)&&num(p?.y)
function reviewFrame(h,centre,span){
 const scale=330/span,dx=scale*h.widthM,dy=scale*h.heightM
 const x=p=>100+(p.x-centre.x)*dx,y=p=>165+(p.y-centre.y)*dy
 const point=p=>({x:centre.x+(p.x-100)/dx,y:centre.y+(p.y-165)/dy})
 return {x,y,point,scale}
}
function artwork(h,frame,label){
 const {x,y}=frame,{atlasUrl,bounds,outsideUrl,outsideBounds}=planAtlasSpec(h)
 const layer=(url,[l,t,r,b])=>[url,x({x:l}),y({y:t}),x({x:r})-x({x:l}),y({y:b})-y({y:t})]
 const [l,t,r,b]=bounds,edge=x({x:l})>0||y({y:t})>0||x({x:r})<200||y({y:b})<330
 const layers=edge?[layer(outsideUrl,outsideBounds)]:[]
 layers.push(layer(atlasUrl,bounds))
 return '<svg viewBox="0 0 200 330" role="img" aria-label="'+esc(label)+'" style="overflow:hidden;background:#365943"><image width="200" height="330" data-art="'+esc(JSON.stringify(layers))+'"/>'
}
// Rasterise only the visible crop. The source bitmaps are closed immediately,
// and moving a finish updates just the vector overlay.
function reviewArtwork(dlg){
 let task=null
 const clear=()=>{
  task?.control.abort()
  if(task?.url)URL.revokeObjectURL(task.url)
  task=null
 }
 async function paint(){
  const target=dlg.querySelector('image[data-art]')
  if(!target){clear();return}
  const key=target.dataset.art
  if(task?.key===key){
   task.target=target
   if(task.url)target.setAttribute('href',task.url)
   return
  }
  clear()
  const current=task={key,target,control:new AbortController()}
  const canvas=document.createElement('canvas')
  canvas.width=600;canvas.height=990
  try{
   const ctx=canvas.getContext('2d',{alpha:false})
   ctx.scale(3,3);ctx.imageSmoothingQuality='high'
   for(const [src,x,y,w,h] of JSON.parse(key)){
    const response=await fetch(src,{signal:current.control.signal})
    if(!response.ok)throw Error('Artwork unavailable')
    const im=await createImageBitmap(await response.blob())
    try{if(task!==current)return;ctx.drawImage(im,x,y,w,h)}finally{im.close()}
   }
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.94))
   if(task!==current)return
   current.url=URL.createObjectURL(blob)
   current.target.setAttribute('href',current.url)
  }catch{
   if(task!==current)return
   // Older WebKit can still render the original SVG image layers.
   for(const [src,x,y,width,height] of JSON.parse(key)){
    const layer=document.createElementNS('http://www.w3.org/2000/svg','image')
    for(const [k,v] of Object.entries({href:src,x,y,width,height,preserveAspectRatio:'none'}))layer.setAttribute(k,v)
    current.target.before(layer)
   }
   current.target.remove();task=null
  }finally{canvas.width=canvas.height=0}
 }
 return {paint,clear}
}
function flagAt(x,y){
 return '<g transform="translate('+x+' '+y+')" stroke="white" stroke-width="1.5"><circle r="4" fill="#132f20"/><path d="M0 0v-24" stroke="#142c21" stroke-width="4"/><path d="M0 0v-24l16 5-16 5" fill="var(--sr-pin,#eb5539)"/></g>'
}
function courseFrame(h,rows,drag){
 const wide=drag||rows.some(a=>[a.p,a.q,a.pin].some(p=>validPoint(p)&&(p.x<.17||p.x>.83||p.y<.10||p.y>.87)))
 return reviewFrame(h,{x:.5,y:wide?.5:.475},wide?h.widthM*1.65:h.heightM*.89)
}
function courseMap(n,rows,focus,compare,fmt,drag,frame=courseFrame(HOLES[n],rows,drag),overlayOnly=false){
 const h=HOLES[n],{x,y}=frame
 let svg=''
 const line=(p,q,c,w,d='')=>'<path d="M'+x(p)+' '+y(p)+'L'+x(q)+' '+y(q)+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>'
 const marker=(p,rad,c,stroke='white')=>'<circle cx="'+x(p)+'" cy="'+y(p)+'" r="'+rad+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="2"/>'
 const f=focus
 for(const a of rows)if(a.p&&a.q)svg+=line(a.p,a.q,'#09291de0',a===f?6:4,a===f?'':'5 4')+line(a.p,a.q,a===f?actual:'white',a===f?3.5:2,a===f?'':'5 4')
 for(const [i,a] of rows.entries())if(a.p)svg+=marker(a.p,10,dark,a===f?actual:ink)+'<text x="'+x(a.p)+'" y="'+(y(a.p)+4.5)+'" fill="'+(a===f?actual:ink)+'" text-anchor="middle" font-weight="700" font-size="13">'+(i+1)+'</text>'
 const flag=validPoint(f?.pin)?f.pin:h.green
 svg+=flagAt(x(flag),y(flag))
 if(f?.q){
  if(drag||!rows.some(a=>a.p&&Math.hypot(x(a.p)-x(f.q),y(a.p)-y(f.q))<10))svg+=marker(f.q,drag?9:5,actual,dark)
  if(compare&&num(f.neutral)&&f.yards>0&&f.p){
   const t=f.neutral/f.yards,b={x:f.p.x+(f.q.x-f.p.x)*t,y:f.p.y+(f.q.y-f.p.y)*t}
   const u=x(b)>100?Math.max(3,x(b)-92):Math.min(123,x(b)+18),v=Math.max(3,Math.min(304,y(b)-12))
   svg+=line(f.q,b,neutral,3,'4 3')+marker(b,12,'none',neutral)
   svg+='<rect x="'+u+'" y="'+v+'" width="74" height="23" rx="11" fill="'+dark+'" stroke="'+neutral+'"/><text x="'+(u+37)+'" y="'+(v+16)+'" fill="'+neutral+'" text-anchor="middle" font-weight="700" font-size="14">'+fmt(f.adj.total,true)+'</text>'
  }
 }
 if(!drag&&compare&&f?.ev?.weather?.mph>0&&num(f.ev.weather.deg))svg+='<g transform="translate(24 32) rotate('+(f.ev.weather.deg+180-Math.atan2(h.source.east,h.source.north)*180/Math.PI)+')"><circle r="19" fill="'+dark+'"/><path d="M0 -14L8 10L0 6L-8 10Z" fill="'+neutral+'"/></g>'
 return overlayOnly?svg:artwork(h,frame,'Hole '+n+' plan')+'<g>'+svg+'</g></svg>'
}
function green(n,h,v){
 const hole=HOLES[n],pin=validPoint(h.greenPin)?h.greenPin:hole.green
 // A recorded distance constrains the radius only. Never invent a direction
 // for a leave or use a lower bound as an exact location.
 const radius=num(v.start)&&!v.bound?v.start*.3048:0
 const spread=Math.max(0,...(hole.rings.green||[]).flatMap(ring=>ring.map(([x,y])=>Math.max(Math.abs(x-pin.x)*hole.widthM,Math.abs(y-pin.y)*hole.heightM*.63))))
 const frame=reviewFrame(hole,pin,Math.max(34,spread*3.65,radius*3.8))
 let svg=artwork(hole,frame,'Hole '+n+' green, '+(pin===hole.green?'centre reference':'recorded pin'))
 if(radius){
  const ring='<circle cx="100" cy="165" r="'+(radius*frame.scale)+'" fill="none"'
  svg+=ring+' stroke="#082a20" stroke-width="4"/>'+ring+' stroke="'+actual+'" stroke-width="2"/>'
 }
 svg+=flagAt(100,165)
 const caption=pin===hole.green?'Green centre':'Recorded pin'
 return svg+'<rect x="25" y="291" width="150" height="28" rx="14" fill="'+dark+'"/><text x="100" y="310" text-anchor="middle" fill="'+ink+'" font-size="15" font-weight="700">'+caption+'</text></svg>'
}
export function openReview20({book,number,start=0,unit,clubTotal,yardstick='h18',initialRef=yardstick,onDone,locked,refresh,tools}){
 const round=book.round,id=book.current?.id
 let n=number,index=start,ref=initialRef,analysis=true,compare=true,rows,snapshot,pending,stack=[],generation=0
 const current=()=>book.current?.id===id&&book.isEditing&&book.current?.source==='course'&&round.state.tracking&&!locked()
 if(!current()||document.getElementById('sr20'))return
 const dlg=document.createElement('dialog')
 dlg.id='sr20';dlg.setAttribute('aria-label','Shot Review')
 document.body.append(dlg)
 const art=reviewArtwork(dlg)
 const $=q=>dlg.querySelector(q),btn=(k,text,attr='')=>'<button type="button" data-do="'+k+'" '+attr+'>'+text+'</button>'
 const fmt=(v,sign=false)=>num(v)?(sign?signed(Math.round(v*(unit==='m'?.9144:1))):Math.round(v*(unit==='m'?.9144:1)))+' '+unit:'—'
 const putt=(v,bound=false)=>num(v)?(unit==='m'?(v*.3048).toFixed(1):+v.toFixed(1))+(bound?'+':'')+(unit==='m'?' m':' ft'):'Unknown'
 const length=a=>a.j!=null?putt(a.start,a.bound):(a.origin&&num(a.yards)?'≈ ':'')+fmt(a.yards)
 function fresh(){
  if(!current()||snapshot!==JSON.stringify(round.hole(n))){dlg.close();refresh('Round changed. Reopen Shot Review.',true);return false}
  return true
 }
 function load(){
  const stamp=++generation
  draw()
  const p=ensureSurveyGround(n)
  if(p)p.then(()=>{if(stamp===generation&&dlg.open&&!pending&&fresh())draw()}).catch(()=>{})
 }
 function draw(message=''){
  if(!current()){dlg.close();return}
  pending=null
  const state=round.state,h=state.holes[n],result=reviewData(state,n,ref,clubTotal)
  snapshot=JSON.stringify(h);rows=result.rows
  index=Math.max(0,Math.min(index,rows.length-1))
  const v=rows[index],f=result.facts,isP=v?.j!=null
  let body='<header><select aria-label="Select hole" data-do="hole">'+Array.from({length:18},(_,i)=>'<option value="'+(i+1)+'" '+(n===i+1?'selected':'')+'>Hole '+(i+1)+'</option>').join('')+'</select><strong>Shot Review</strong>'+btn('close','Done')+'</header>'+
  '<section><div class="srline"><b>Par '+f.par+' · '+(f.pickedUp?'Picked up':f.gross?'Score '+f.gross:'Incomplete')+'</b>'+btn('analysis','Analysis '+(analysis?'on':'off'),'role="switch" aria-checked="'+analysis+'"')+'</div>'
  if(v){
   const ev=v.ev,w=ev?.weather,a=v.adj
   const elevation=num(a?.dz)?(unit==='yd'?signed(Math.round(a.dz/.3048))+' ft':signed(a.dz,1)+' m'):''
   const secondary=!analysis?'':w?'<small>Neutral total · est.</small><strong class="neutral">'+fmt(v.neutral)+'</strong>':
    elevation?'<small>Elevation change</small><strong class="srheight">'+elevation.replace('-', '−')+'</strong>':''
   const detail=isP?'<small>'+(num(v.start)?v.measured?'Measured':'Estimated':'Putt')+' start</small><strong>'+length(v)+'</strong><small>'+(v.leave===0&&!f.pickedUp&&result.ok?'Holed':v.leave?'Left '+putt(v.leave,v.leaveBound):'Leave unknown')+'</small>':
   '<small>'+esc(v.origin||'Actual total')+'</small><strong>'+length(v)+'</strong>'+secondary
   body+='<div class="srhero"><div>'+(isP?green(n,h,v):courseMap(n,rows,v,analysis&&compare,fmt,false))+'</div><div aria-live="polite"><small>Shot '+(index+1)+' of '+rows.length+'</small><h2>'+esc(reviewedClub(v))+'</h2>'+(analysis?sg(v.sg)+' SG':'')+detail+btn('edit',isP?'Edit putts':'Edit shot')+'</div></div>'+
    '<div class="srline">'+btn('prev','‹ Prev',index?'':'disabled')+(analysis&&num(v.neutral)?btn('compare','Compare','aria-pressed="'+compare+'"'):'')+btn('next','Next ›',index<rows.length-1?'':'disabled')+'</div>'
   if(analysis){
    if(!isP&&!w){
     // Keep any independent position or scoring warning with the single weather note.
     const issue=v.reason&&v.reason!=='Weather unavailable'?esc(v.reason)+'. ':''
     body+='<p class="srweather">'+issue+'No weather recorded. Neutral distance unavailable.</p>'
    }else if(!isP){
     const effect=(title,value,sub)=>'<div>'+title+'<b>'+value+'</b><small>'+sub+'</small></div>'
     const head=ev.headwind,cross=ev.crosswind
     body+='<div class="srfactors">'+effect('Wind',v.reason?'—':fmt(a.windYd,true),num(head)?(head?Math.abs(head)+' mph '+(head>0?'into':'helping'):w.mph?'Across':'Calm'):'Unknown')+
      effect('Temp',v.reason?'—':fmt(a.tempYd,true),num(w.tempC)?w.tempC+'°C':'Unknown')+effect('Elevation',v.reason?'—':fmt(a.heightYd,true),elevation||'Unknown')+'</div>'+
      '<small>'+esc(String(w.source||'Recorded').replace(/^./,c=>c.toUpperCase()))+' · '+(num(w.mph)?w.mph+' mph':'Wind unknown')+(cross?' · '+Math.abs(cross)+' mph from '+(cross>0?'right':'left'):'')+(v.reason?' · Excluded':' · '+esc(ev.confidence)+' confidence')+'</small>'+
      '<p>'+(v.reason?esc(v.reason)+' · Neutral estimate withheld.':a.total?'Conditions '+(a.total>0?'cost':'added')+' about '+fmt(Math.abs(a.total))+'.':'Estimated effects balanced out.')+'</p>'
    }
    body+='<div class="srline"><b>'+(num(v.sg)?(Math.abs(v.sg)<.005?'Level':(v.sg>0?'Gained ':'Lost ')+Math.abs(v.sg).toFixed(2)+' strokes'):'SG unavailable')+'</b><select aria-label="Benchmark" data-do="ref">'+Object.entries({...(/^hcp-/.test(yardstick)?{[yardstick]:yardstick.slice(4)+' HCP'}:{}),scratch:'Scratch',tour:'Tour',h18:'18 HCP'}).map(([k,t])=>'<option value="'+k+'" '+(ref===k?'selected':'')+'>vs '+t+'</option>').join('')+'</select></div>'
   }
   // Keep the column stable across a hole with mixed weather coverage.
   const showNeutral=analysis&&rows.some(s=>num(s.neutral))
   const grid=analysis&&!showNeutral?'srgrid sractual':'srgrid'
   body+='<div class="'+grid+'"><span>Shot</span><span>'+(rows.some(s=>s.origin)?'Distance':'Actual')+'</span>'+(showNeutral?'<span>Neutral</span>':'')+(analysis?'<span>SG</span>':'<span>Finish</span>')+'</div>'
   rows.forEach((s,i)=>{body+='<button type="button" class="'+grid+' sr20row" data-do="pick" data-i="'+i+'" aria-pressed="'+(i===index)+'"><span>'+(i+1)+' · '+esc(reviewedClub(s))+(s.penalty?' +'+s.penalty:'')+(s.origin?'<small>'+esc(s.origin)+'</small>':'')+'</span><span>'+length(s)+'</span>'+(showNeutral?'<span class="neutral">'+fmt(s.neutral)+'</span>':'')+(analysis?sg(s.sg):'<span>'+esc(s.j!=null?(s.leave===0&&result.ok?'Holed':s.leave?putt(s.leave,s.leaveBound)+' left':'Unknown'):s.endLie||'Unknown')+'</span>')+'</button>'})
   if(analysis)body+='<p>Hole SG '+sg(result.ok?f.sg:null)+' · '+(f.mismatch?'Check stroke count':result.ok?'Based on actual score':'Check hole details')+'</p>'
  }else body+='<p>No strokes recorded here. Open the shot log to correct this hole.</p>'
  body+='<div role="status">'+esc(message)+'</div><div class="srline">'+btn('log','Shot log')+btn('green','Green Studio')+btn('undo','Undo',stack.at(-1)?.n===n?'':'disabled')+'</div>'+
   '<details><summary>How it works</summary>Gold shows the selected shot. The mint ring estimates its finish in calm air at 25°C on level ground with roll held constant. It is not measured carry. The wind arrow points downwind. SG uses actual outcomes. Unknown putts and lower-bound estimates have no individual SG. On the green, the gold ring shows start distance from the saved pin or green centre. Direction and break are unknown. Use Shot log to add or delete strokes, change clubs, lies and penalties. Edits save to this round.</details></section>'
  dlg.innerHTML=body;art.paint()
  dlg.classList.toggle('simple20',!analysis)
  if(book.hasUnsavedChanges||!round.storageAvailable)$('[role=status]').textContent='Storage unavailable. Changes may not survive reload.'
 }
 function edit(){
  // 45.12.59: putts are changed in one place, with the same questions as on the green.
  if(rows[index].j!=null){launch('green');return}
  const v=rows[index],h=round.hole(n)
  if(!v.q||v.penalty||v.dropped){launch('log');return}
  const metric=unit==='m'
  pending={}
  dlg.innerHTML='<header>'+btn('back','Cancel')+'<b>Shot '+(index+1)+(v.clubSource==='suggested'?'<small>Suggested '+esc(v.club)+'</small>':' · '+esc(v.club))+'</b>'+btn('save','Save','disabled')+'</header><section>'+
    (v.origin?'<p>'+esc(v.origin)+'. Use Shot log to move the start.</p>':'')+
    ('<p>Drag the gold finish or tap the map. A manually moved finish is excluded from neutral estimates.</p><div class="srpad"></div><div class="srline">'+btn('up','↑ 1 '+unit)+btn('down','↓ 1 '+unit)+btn('left','← 1 '+unit)+btn('right','→ 1 '+unit)+'</div>')+
    '<div class="srpreview" aria-live="polite">Move the finish to preview changes.</div><div class="srline">'+btn('log','Shot log')+btn('green','Green Studio')+'</div></section>'
  dlg.scrollTop=0
  let q=v.q
  const pad=$('.srpad')
  const frame=courseFrame(HOLES[n],rows,true)
  const paint=()=>{
   const copy=rows.slice();copy[index]={...v,q}
   const overlay=pad.querySelector('svg>g')
   const content=courseMap(n,copy,copy[index],false,fmt,true,frame,!!overlay)
   if(overlay)overlay.innerHTML=content
   else {pad.innerHTML=content;art.paint()}
  }
  function update(pos){
   if(!fresh())return
   const state=round.state,trial=createRound({storage:null,initialRound:{...state,hole:n},lieAt})
   const error=t=>{$('.srpreview').textContent=t;pending={};$('[data-do=save]').disabled=true}
   let apply
   {
    q=pos;paint()
    if(q.x<0||q.y<0||q.x>1||q.y>1||lieAt(n,q)==='water')return error('Select a playable finish.')
    const next=h.shots[index+1],linked=next&&!next.drop&&!h.shots[index].separateFrom&&Math.hypot(next.pos.x-v.q.x,next.pos.y-v.q.y)<.00001
    if(!next&&h.puttStart&&!onGreen(n,q))return error('Keep the putting start on the green or use Shot log.')
    apply=t=>linked?t.edit(next.id,{pos:q}):t.edit(v.id,{end:q})
   }
   apply(trial)
   const changed=reviewData(trial.state,n,ref,clubTotal).rows
   if((changed[index]?.yards<1||changed[index+1]?.yards===0))return error('Move the finish away from the start.')
   const lines=changed.map((s,i)=>{let a=rows[i];if(!a||i!==index&&a.sg===s.sg&&length(a)===length(s)&&a.neutral===s.neutral)return ''
    return '<p><b>'+(i+1)+' · '+esc(reviewedClub(s))+'</b> '+length(a)+' → '+length(s)+(analysis?'<br>SG '+sg(a.sg)+' → '+sg(s.sg):'')+'</p>'}).join('')
   $('.srpreview').innerHTML=lines+(changed[index]?.bound?'<p>This preset is a minimum distance. Individual SG is withheld.</p>':'')
   pending={apply};$('[data-do=save]').disabled=false
  }
  {
   paint()
   const move=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(pad.firstElementChild.getScreenCTM().inverse());update(frame.point(p))}
   pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);move(e)}
   pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))move(e)}
   for(const [k,x,y] of [['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]])$('[data-do='+k+']').onclick=()=>update({x:q.x+x*(metric?1:.9144)/HOLES[n].widthM,y:q.y+y*(metric?1:.9144)/HOLES[n].heightM})
  }
 }
 function launch(k){dlg.close('tools');tools(k,n,index,ref)}
 dlg.onchange=e=>{
  if(!fresh())return
  const key=e.target.dataset.do
  if(key==='hole'){n=+e.target.value;index=0;load();dlg.scrollTop=0}
  if(key==='ref'){ref=e.target.value;draw()}
 }
 dlg.onclick=e=>{
  const b=e.target.closest('button[data-do]')
  if(!b||!fresh())return
  const k=b.dataset.do
  if(k==='close')return dlg.close()
  if(k==='edit')return edit()
  if(k==='green'||k==='log')return launch(k)
  if(k==='save'&&pending?.apply){
   const old=snapshot
   withSelected(()=>pending.apply(round))
   const after=JSON.stringify(round.hole(n))
   if(old!==after){stack.push({n,old,after});if(stack.length>20)stack.shift();refresh()}
   draw(old===after?'No change.':'Saved to this round.');return
  }
  if(k==='undo'){
   const prev=stack.at(-1)
   if(prev?.n===n&&snapshot===prev.after){stack.pop();withSelected(()=>round.restoreHole(prev.old));refresh();draw('Edit undone.')}
   return
  }
  if(k==='pick')index=+b.dataset.i
  else if(k==='prev')index--
  else if(k==='next')index++
  else if(k==='analysis')analysis=!analysis
  else if(k==='compare')compare=!compare
  else if(k!=='back')return
  draw();dlg.scrollTop=0
  const focus=$('[data-do='+k+']:not(:disabled)')||$('[data-do=edit]')
  if(k!=='pick')focus?.focus({preventScroll:true})
 }
 function withSelected(work){
  const was=round.state.hole
  if(n===was)return work()
  const reviewWas=round.state.hole!==book.current.state.hole
  if(!round.beginHoleReview(n))return
  try{return work()}finally{if(reviewWas)round.beginHoleReview(was);else round.endHoleReview()}
 }
 const exit=()=>dlg.close()
 const recheck=()=>{if(dlg.open&&!document.hidden)fresh()}
 window.addEventListener('storage',recheck)
 window.addEventListener('pageshow',recheck)
 document.addEventListener('visibilitychange',recheck)
 window.addEventListener('hashchange',exit)
 dlg.onclose=()=>{
  art.clear();window.removeEventListener('storage',recheck);window.removeEventListener('pageshow',recheck);document.removeEventListener('visibilitychange',recheck);window.removeEventListener('hashchange',exit);dlg.remove();stack=[]
  if(onDone&&dlg.returnValue!=='tools'&&current())onDone(n,ref)
 }
 load();dlg.showModal()
}
