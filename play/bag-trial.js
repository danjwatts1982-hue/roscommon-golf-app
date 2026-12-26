// Pre-round practice uses the same tee marks, measured edges and distance units as the map.
// It never writes a tee, starts a round or fills in an unknown carry.
import {HOLES, distanceYards, lieAt} from './map.js?v=ux-r451317r1';
import {HOLE_NUMBERS, teeReference, isPar3Trial} from './course.js?v=ux-r451317r1';
import {teeName} from './tee-cards.js?v=ux-r451317r1';
import {esc, icon, yardsIn, openSheet} from './ui.js?v=ux-r451317r1';
import {clubText} from './fix-sheet.js?v=ux-r451317r1';
import {plannerHazard} from './planner-hazard.js?v=ux-r451317r1';
import {treeOnLine} from './caddie.js?v=ux-r451317r1';
const label = c => esc(c.label && c.label!==c.name ? c.label : clubText(c.name));
export function trialRows(tee,unit){
  return HOLE_NUMBERS.filter(isPar3Trial).map(n=>{
    const ref=teeReference(n,tee)||teeReference(n,'white'),h=HOLES[n];
    const [front,centre,back]=[h.front,h.green,h.back].map(p=>yardsIn(distanceYards(n,ref.point,p),unit));
    return {n,front,centre,back,reference:ref.referenceTee,estimated:ref.tag==='estimated'};
  });
}
export function renderBagTrial(root,ctx){
  if(ctx.competitionLocked||ctx.roundActive){ctx.back();return;}
  const {bag,unit,tee='white'}=ctx;
  let id;
  try{id=decodeURIComponent(ctx.selectedId||'')}catch{id=''}
  const clubs=bag.clubs().filter(c=>c.enabled&&c.group!=='Putters'&&c.source!=='sample');
  const saved=clubs.filter(c=>Number.isFinite(c.carryYd));
  const order=[...saved.sort((a,b)=>b.carryYd-a.carryYd),...clubs.filter(c=>!saved.includes(c))];
  const wanted=clubs.find(c=>c.id===id);
  const preferred=saved.find(c=>c.name==='7i')||saved[0]||clubs.find(c=>c.name==='7i')||clubs[0];
  let selected=wanted||preferred;
  const rows=trialRows(tee,unit);
  const refs=new Set(rows.map(r=>r.reference)),fallback=rows.some(r=>r.reference!==tee||r.estimated);
  const teeText=!fallback?teeName(tee)+' tees':tee==='white'?'White tees · Includes estimates':refs.size===1&&refs.has('white')?'White reference for '+teeName(tee).toLowerCase()+' tees':teeName(tee)+' tees · Includes estimates';
  root.dataset.page='bag';
  root.innerHTML='<div class="page bt17"><div class="sub-bar"><button type="button" class="back dark" data-return>'+icon('left')+'My bag</button><b>Before play</b></div>'+
    '<div class="page-body"><p class="bt17-kicker">Roscommon <span>·</span> Practice</p><h1>Try the par 3s</h1>'+
    '<p class="bt17-note">'+esc(teeText)+' · Flat distances · '+(unit==='m'?'Metres':'Yards')+'</p>'+
    '<div class="bt17-set"></div><div class="bt17-results" aria-live="polite"></div></div></div>';
  const set=root.querySelector('.bt17-set'),out=root.querySelector('.bt17-results');
  function paint(){
    const yd=selected?.carryYd, carry=yardsIn(yd,unit);
    const status=carry===null?'Carry unknown':carry+' '+unit;
    set.innerHTML='<p class="bt17-kicker">'+(carry===null?'Carry':'Saved carry')+' · To first bounce</p>'+
      (selected?'<div class="bt17-choice"><b>'+label(selected)+'</b><strong>'+status+'</strong></div>'+
        (clubs.length>1?'<label class="bt17-pick"><span>Try another club</span>'+icon('chevron')+'<select aria-label="Try another club">'+order.map(c=>
          '<option value="'+esc(c.id)+'"'+(selected.id===c.id?' selected':'')+'>'+label(c)+' · '+(c.carryYd==null?'Add carry':yardsIn(c.carryYd,unit)+' '+unit)+'</option>').join('')+'</select></label>':'') :
        '<p>Choose an iron, wood or wedge to try it here. Distances can stay blank.</p>')+
      (carry==null?'<button type="button" class="btn btn-gold wide" data-enter>'+(selected?'Add '+label(selected)+' carry':bag.configured()||bag.needsSelection()?'Choose clubs':'Add a carry')+'</button>':'');
    const lo=Math.min(...rows.map(r=>r.front),carry??Infinity), hi=Math.max(...rows.map(r=>r.back),carry??0);
    const x=v=>7+86*(v-lo)/Math.max(1,hi-lo);
    const inside=[];
    const bars=rows.map(({n,front,centre,back,reference,estimated})=>{
      const match=carry!==null&&carry>=front&&carry<=back;
      if(match)inside.push(n);
      const note=carry===null?'':match?'In range':carry<front?(front-carry)+' '+unit+' short':(carry-back)+' '+unit+' past';
      return '<div class="bt17-hole'+(match?' bt17-in':'')+'"><div><b>Hole '+n+'</b>'+
        '<span class="bt17-edge">'+front+'–'+back+' '+unit+'</span><span class="bt17-outcome">'+note+'</span></div>'+
        (fallback&&estimated?'<small>'+(reference===tee?'Estimated tee':esc(teeName(reference))+' reference')+'</small>':'')+
        '<div class="bt17-axis" aria-hidden="true"><i style="left:'+x(front)+'%;width:'+(x(back)-x(front))+'%"></i><b style="left:'+x(centre)+'%"></b>'+
        (carry!==null?'<em style="left:'+x(carry)+'%"></em>':'')+'</div></div>';
    }).join('');
    out.innerHTML='<div class="bt17-key"><span>Green depth</span>'+(carry===null?'':'<span>Your carry</span>')+'</div>'+bars+
      '<div class="bt17-foot"><b>'+(carry===null?'Enter a carry to compare it with each green.':inside.length?'In range on '+(inside.length===1?'Hole ':'Holes ')+(inside.length>1?inside.slice(0,-1).join(', ')+' and ':'')+inside.at(-1)+'.':'Outside all four green depths.')+
      '</b><p class="bt17-note">Front to back only. No allowance for aim, hazards, wind or roll.</p></div>';
  }
  root.onchange=e=>{
    if(!set.contains(e.target)||e.target.tagName!=='SELECT')return;
    selected=clubs.find(c=>c.id===e.target.value)||selected;
    history.replaceState(history.state,'','#bag/try/'+encodeURIComponent(selected.id));
    paint();set.querySelector('select')?.focus({preventScroll:true});
  };
  root.onclick=e=>{
    if(e.target.closest('[data-return]'))ctx.back();
    else if(e.target.closest('[data-enter]')){
      if(!selected&&(bag.needsSelection()||bag.configured()))ctx.choose();
      else ctx.add(selected?.id);
    }
  };
  paint();
}

// This optional side-by-side comparison is a separate, read-only view.
// No total is passed to the Caddie, club picker, hazard carry or shot log.
export function finishComparison({enabled,hole,from,to,totals}) {
  if(!enabled || !totals || totals.length<2)return null;
  const h=HOLES[hole];
  const valid=p=>p&&[p.x,p.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1);
  if(!h || !valid(from) || !valid(to))return {error:'Mark your ball and choose an open target on the map.'};
  const dist=distanceYards(hole,from,to);
  const open=['green','fairway'].includes(lieAt(hole,to));
  const start=lieAt(hole,from);
  const problem='Use an open target. Tracked totals cannot tell you what you can carry over a hazard.';
  if(!open || ['green','sand','water','unknown'].includes(start) || dist<45)return {error:problem};
  const rings={water:h.rings.water,sand:[...h.rings.sand,...(h.neighbouringSand||[]),...(h.rings.gorse||[])]};
  // Keep the banks and bunker edges away from both the target line and the finish.
  const dx=(to.x-from.x)*h.widthM,dy=(to.y-from.y)*h.heightM,m=Math.hypot(dx,dy);
  const line=(ratio,side)=>({x:from.x+(to.x-from.x)*ratio-dy*side/(m*h.widthM),y:from.y+(to.y-from.y)*ratio+dx*side/(m*h.heightM)});
  const blocked=t=>!valid(t)||!!plannerHazard(rings,from,t)||!!treeOnLine({hole,from,to:t});
  if([0,-3,3].some(side=>blocked(line(1,side))))return {error:problem};
  const nearby=totals.filter(p=>p.trialReady&&p.completedCount>=5&&p.completedRoundCount>=2&&
    Math.abs(p.trialTotalYd-dist)<=Math.min(35,dist*.2));
  if(nearby.length<2)return {error:'Choose a target near two of your tracked totals. Each club needs five consistent full shots across two saved rounds.'};
  const choices=nearby.filter(p=>!blocked(line(p.trialTotalYd/dist,0)))
    .sort((a,b)=>Math.abs(a.trialTotalYd-dist)-Math.abs(b.trialTotalYd-dist)).slice(0,2);
  if(choices.length<2)return {error:problem};
  return {dist,choices:choices.sort((a,b)=>b.trialTotalYd-a.trialTotalYd)};
}
export function showFinishComparison(args,unit,targetLabel) {
  const result=finishComparison(args);
  if(!result)return;
  const print=v=>yardsIn(v,unit)+' '+unit;
  const content=result.error?'<p class="bj-copy">'+esc(result.error)+'</p>':
    '<p class="bj-copy">'+esc(targetLabel)+' · '+print(result.dist)+' flat</p>'+
    '<div class="bt17-totals">'+result.choices.map(p=>'<div><b>'+label(p)+'</b>'+
      '<strong>'+print(p.trialTotalYd)+' total</strong><small>'+p.completedCount+' full shots · '+p.completedRoundCount+' rounds</small></div>').join('')+'</div>'+
    '<p class="bj-copy">Typical finishes including roll, adjusted for calm, level conditions. These are provisional totals. They do not measure carry or hazard clearance.</p>';
  openSheet({name:'course-finishes',scrim:true,textScale:true,label:'Compare tracked totals',
    html:'<div class="sheet-head"><h2 class="sheet-title">Compare tracked totals</h2><button type="button" class="sheet-x" data-act="close" aria-label="Close">'+icon('close')+'</button></div>'+
      content+'<button type="button" class="btn btn-gold wide" data-act="close">Back to map</button>',
    onClick:(act,b,s)=>{if(act==='close')s.close()}});
}
