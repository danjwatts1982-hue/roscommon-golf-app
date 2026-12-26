// Post-round only. Replay uses recorded endpoints, never simulated ball flight.
import {esc, scoreName, yardsIn, plural, icon} from './ui.js?v=ux-r451317r1';
import {HOLES, lieAt} from './map.js?v=ux-r451317r1';
import {holeFacts} from './facts.js?v=ux-r451317r1';
import {isClubShotEligible, roundCardHole, shotFinish, puttStartForDistance, teeEstimateLabel} from './round.js?v=ux-r451317r1';
import {survey,demoCard} from './elite-sample.js?v=ux-r451317r1';
import {teeName} from './tee-cards.js?v=ux-r451317r1';

const gold='#f5cb70', ink='#0b1c17', light='#fffdf2';
const palette=['#8ad5e9','#ffb68a','#e3b4ff','#ffe38a'];
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
const title=s=>s ? s[0].toUpperCase()+s.slice(1) : '';
const club=s=>s?.trim().replace(/^(\d+)i$/i,'$1-iron').replace(/^(\d+)w$/i,'$1-wood').replace(/^dr$/i,'Driver') || 'Club unrecorded';
const yd=(n,u)=>Number.isFinite(n)?yardsIn(n,u)+' '+u:'—';
function steps(entry,n,map,unit) {
  const state=entry?.state,hole=state?.holes?.[n];
  if (!hole?.shots?.length) return [];
  const f=holeFacts(n,hole,'h18',undefined,roundCardHole(state,n));
  const start=puttStartForDistance(n,hole.puttStart);
  const items=f.shots.map((fact,i)=>{
    const shot=hole.shots[i], next=hole.shots[i+1], end=shotFinish(shot,next,start);
    const lie=!end?'Finish unmarked':title(fact.endLie || lieAt(n,end));
    const origin=teeEstimateLabel(shot);
    return {name:club(shot.club),lie:fact.penalty?'Penalty +'+fact.penalty:lie,origin,
      dist:(origin&&end?'≈ ':'')+yd(fact.yards,unit),a:map.toMap(shot.pos),b:map.toMap(end)};
  });
  // Individual putt locations aren't recorded. Never invent intermediate breaks.
  if(f.putts>0) {
    const feet=f.firstPutt?.feet;
    items.push({name:'Putter',lie:plural(f.putts,'putt'),putt:true,
      dist:feet?(f.putts>1?'First · ':'')+(f.firstPutt.source==='measured'?'':'≈ ')+Math.round(feet)+' ft':'—',
      a:map.toMap(start),b:map.toMap(hole.greenPin)});
  }
  return items;
}
function targetArea(n,map,pos,par){
  // Project the same rings used by lieAt. A par-three target is the green alone.
  const rings=HOLES[n].rings;
  return (par===3?['green']:['fairway','green']).flatMap(key=>(rings[key]||[]).map(ring=>{
    const points=ring.map(([x,y])=>pos(map.toMap({x,y})).join(',')).join(' ');
    return '<polygon points="'+points+'" fill="#c6ff87" fill-opacity=".09" stroke="#092218" stroke-width="3.5" stroke-linejoin="round"/>'+
      '<polygon points="'+points+'" fill="none" stroke="#faffde" stroke-width="1.7" stroke-linejoin="round"/>';
  })).join('');
}
function cloud(ctx,n,map,tee,par){
  // Use only this player's confirmed clubs on the same hole and tees.
  const source=ctx.entry?.source||'course';
  const recent=ctx.entries.filter(e=>e.finishedAt&&(e.source||'course')===source&&(e.state?.tee||'white')===tee&&e.state?.tracking!==false)
    .sort((a,b)=>Date.parse(b.finishedAt)-Date.parse(a.finishedAt));
  const rows=[];
  for(const entry of recent){
    const h=entry.state.holes?.[n], shot=h?.shots?.[0];
    if(!isClubShotEligible(h,0)||shot?.lie!=='tee'||!shot.club||shot.clubSource!=='confirmed'||shot.drop)continue;
    const end=shotFinish(shot,h.shots[1],puttStartForDistance(n,h.puttStart));
    if(!valid(end))continue;
    const result=lieAt(n,end);
    const hit=!shot.penalty&&!h.shots[1]?.drop&&(result==='green'||(par!==3&&result==='fairway'));
    rows.push({point:map.toMap(end),name:club(shot.club),hit,active:ctx.entry?.id===entry.id});
    if(rows.length===20)break;
  }
  return rows;
}
const css=`
.elite .er-map{margin-inline:-16px;position:relative;background:#354d28;overflow:hidden;isolation:isolate;flex:1 0 clamp(240px,45dvh,490px)}
.elite .er-map.er-cloud{flex-basis:clamp(258px,31dvh,360px)}
.er-map::before{content:"";position:absolute;inset:-22px;background:var(--art) center/cover;filter:blur(16px) brightness(.66)}
.er-map svg,.er-map img{position:absolute;display:block;max-width:none;pointer-events:none}
.er-map svg{inset:0;width:100%;height:100%;font-family:inherit}
.er-credit{position:absolute;left:8px;bottom:6px;border-radius:7px;background:#061510dd;color:white;font-size:14px;padding:4px 7px}
.er-options{display:flex;align-items:center;gap:8px}
.er-options .er-chips{display:flex;overflow:auto;gap:7px;flex:1;scrollbar-width:thin}
.elite .er-options button{background:var(--raised);border:1px solid var(--line);font-weight:700;min-height:44px;min-width:44px;border-radius:50%;flex:none}
.elite .er-options .er-run{border-radius:12px;padding:0 12px;display:inline-flex;align-items:center;gap:6px}
.elite .er-options button[aria-pressed=true]:not(.er-run){background:var(--gold);color:var(--gold-ink)}
.elite .er-head{flex-wrap:wrap;gap:4px 8px;overflow-wrap:anywhere}
.elite .er-info{display:flex;flex-direction:column;gap:8px}
.elite .er-info h3{display:flex;justify-content:space-between;align-items:baseline;gap:5px 10px;overflow-wrap:anywhere;flex-wrap:wrap}
.elite .er-filter{display:block;width:100%;padding:10px 0;text-align:left;color:var(--ink);font-weight:700}
.elite .er-filter .e-row{gap:6px}
.elite .er-filter .e-row span:last-child{white-space:nowrap}
.elite .er-filter[aria-pressed=false]{opacity:.64}
.er-meter{display:block;background:var(--line);border-radius:10px;height:7px;overflow:hidden;margin-top:8px}
.er-meter i{display:block;height:100%;border-radius:10px}
.elite .er-board{padding-block:12px 6px}
.elite .er-board button:focus-visible{outline:2px solid var(--ink)}
.elite .er-link{min-height:44px;text-decoration:underline;font-size:15px}
.elite .er-detail{font-size:15px;line-height:1.32;color:var(--ink2)}
.elite .er-primary{margin-top:auto;flex-shrink:0}
.er-map.er-putting img,.er-map.er-putting::before{display:none}
.elite .er-map.er-putting{background:radial-gradient(ellipse at 38% 38%,#478052,#244e37)}
.er-fly{animation:eliteTrace 1.25s ease-out both}
@keyframes eliteTrace{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@media(prefers-reduced-motion:reduce){.er-map.er-putting img,.er-map.er-putting::before{display:none}
.elite .er-map.er-putting{background:radial-gradient(ellipse at 38% 38%,#478052,#244e37)}
.er-fly{animation:none}}
`;
const mapBox=(map,comparison)=>'<div class="er-map'+(comparison?' er-cloud':'')+ '" style="--art:url('+map.art+')"><img alt="" src="'+map.art+'"><svg aria-hidden="true"></svg><span class="er-credit">© OSM · GSI / OPW</span></div>';
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const path=(a,b,color,width,dash='')=>'<path d="M'+a.join(' ')+'L'+b.join(' ')+'" stroke="'+color+'" stroke-width="'+width+'" fill="none" stroke-linecap="round" '+dash+'/>';
const dot=([x,y],r,fill,edge=ink,sw=1.5)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+sw+'"/>';
const text=([x,y],s,c=light)=>'<text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="'+c+'" font-size="15" font-weight="750">'+esc(s)+'</text>';
// Crop the background only. Markers and plate type remain in CSS pixels.
function project(el,pts,zone){
  const w=el.clientWidth,h=el.clientHeight;
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const x=(x0+x1)/2,y=(y0+y1)/2;
  const close=zone==='green';
  const k=Math.min((w-68)/Math.max(x1-x0,close?135:zone?385:1),(h-86)/Math.max(y1-y0,close?105:zone?260:1),close?2.3:zone ? .86:1.2);
  const pos=([px,py])=>[w/2+(px-x)*k,h/2+(py-y)*k];
  const [l,t]=pos([0,0]);
  Object.assign(el.querySelector('img').style,{left:l+'px',top:t+'px',width:1600*k+'px',height:1600*k+'px'});
  return {w,h,pos};
}
function tag(from,at,label,highlight=false){
  const width=Math.max(68,label.length*8.6+16),[x,y]=at,edge=highlight?gold:light;
  return path(from,at,ink,3.8)+path(from,at,edge,1.7)+'<rect x="'+(x-width/2)+'" y="'+(y-14)+'" width="'+width+'" height="28" rx="8" fill="'+ink+'" stroke="'+edge+'" stroke-width="1.5"/>'+text(at,label,edge);
}
// Sample putts have discrete measured endpoints. Show their relative position
// in a flat close-up, without claiming to know the break or ball speed.
function puttingMap(el,map,r,animate,rows){
  const w=el.clientWidth,h=el.clientHeight;
  const pts=[r.a,r.b,map.green,...rows.filter(q=>q.putt).map(q=>q.a)];
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys);
  // Keep the camera and ring spacing fixed as the player taps through putts.
  const k=Math.min((w-114)/Math.max(.1,dx),(h-124)/Math.max(.1,dy));
  const pos=([x,y])=>[w/2+k*(x-Math.min(...xs)-dx/2),h/2-9+k*(y-Math.min(...ys)-dy/2)];
  const [a,b,pin]=pts.map(pos);
  const holed=Math.hypot(pin[0]-b[0],pin[1]-b[1])<2;
  const shade='<g fill="none" stroke="#e6ffcb" stroke-opacity=".16">'+
    Array.from({length:Math.ceil(Math.hypot(w,h)/38)},(_,i)=>'<circle cx="'+pin[0]+'" cy="'+pin[1]+'" r="'+38*(i+1)+'"/>').join('')+'</g>';
  const labels=[a,b,pin],center=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const plates=[[1,0],[-1,0],[0,-1],[0,1]].map(([x,y])=>[clamp(center[0]+x*94,45,w-45),clamp(center[1]+y*57,22,h-56)]);
  const at=plates.find(([x,y])=>labels.every(p=>Math.abs(p[0]-x)>50||Math.abs(p[1]-y)>34))||plates[0];
  const line=path(a,b,ink,5)+path(a,b,gold,3,animate?'class="er-fly" pathLength="1" stroke-dasharray="1"':'');
  const radius=clamp(Math.hypot(pin[0]-b[0],pin[1]-b[1])||Math.hypot(pin[0]-a[0],pin[1]-a[1]),9,28)/2.8;
  el.querySelector('svg').innerHTML=shade+line+tag(center,at,r.dist,true)+dot(pin,radius,ink,light,2)+
    (holed?dot(pin,radius+3,'none',gold,2):dot(b,Math.min(6,radius),gold)) + dot(a,Math.min(8,radius),light);
}
function replayMap(el,map,rows,current,animate){
  const stops=rows.flatMap(r=>[r.a,r.b]).filter(Boolean);
  const {w,h,pos}=project(el,[map.tee,map.green,...stops],false);
  let lines='',markers='',labels='';
  const taken=[];
  const coordinates=rows.map(r=>({...r,a:r.a&&pos(r.a),b:r.b&&pos(r.b)}));
  for (const [i,r] of coordinates.entries()) {
    if(r.a&&r.b&&!r.putt){
      lines+=path(r.a,r.b,ink,5)+path(r.a,r.b,i===current?gold:light,i===current?3.5:2,i===current?(animate?'class="er-fly" pathLength="1" stroke-dasharray="1"':''):'stroke-dasharray="5 6"');
    }
    if(!i&&r.a)markers+=dot(r.a,12,light)+text(r.a,'T',ink);
  }
  const pin=pos(map.green);
  markers+=dot(pin,4,light)+ '<path d="M'+pin.join(' ')+'v-30l23 8-23 9" fill="#db4736" stroke="white" stroke-width="2"/>';
  const order=[current,...rows.map((_,i)=>i).filter(i=>i!==current)];
  for(const i of order){
    const r=coordinates[i];
    if(!r?.b||r.putt)continue;
    const [x,y]=r.b;
    if(taken.some(p=>Math.hypot(p[0]-x,p[1]-y)<27))continue;
    if(Math.hypot(pin[0]-x,pin[1]-y)>22)markers+=dot(r.b,12,i===current?gold:light)+text(r.b,i+1,ink);
    taken.push(r.b);
    if(taken.length>4||r.dist==='—')continue;
    const side=(i%2===0&&x<w-90)||x<90?1:-1;
    const at=[clamp(x+side*104,48,w-48),clamp(y+8,18,h-55)];
    if(taken.slice(0,-1).some(p=>Math.abs(p[1]-at[1]+8)<32))continue;
    labels+=tag(r.b,at,r.dist,i===current);
  }
  if(coordinates[current]?.putt)markers+=dot(pin,15,'none',gold,3);
  el.querySelector('svg').innerHTML=lines+labels+markers;
}
function watchMap(root,paint){
  const element=root.querySelector('.er-map');
  if(!element)return ()=>{};
  const obs=new ResizeObserver(()=>paint(element));
  obs.observe(element);
  return ()=>obs.disconnect();
}
const button=(label,attr='',cls='e-primary er-primary')=>'<button type="button" class="'+cls+'" '+attr+'>'+label+'</button>';
function replay(root,ctx,n,map,card,tee){
  const unit=ctx.unit==='m'?'m':'yd';
  const sample=ctx.demo?demoCard():null;
  const items=sample?sample.holes[n].shots:steps(ctx.entry,n,map,unit);
  const gross=sample?sample.holes[n].gross:ctx.entry?.state?.holes?.[n]?.gross;
  const length=unit==='m'?card.metres:card.yards;
  const selector='<select aria-label="Choose replay hole" style="font:inherit;background:var(--raised);border:1px solid var(--line);border-radius:10px;min-height:44px;color:var(--ink);padding:4px 8px">'+
    Array.from({length:18},(_,i)=>'<option value="'+(i+1)+'" '+(n===i+1?'selected':'')+'>Hole '+(i+1)+(sample||ctx.entry?.state?.holes?.[i+1]?.shots?.length?'':' · No shots')+'</option>').join('')+'</select>';
  const total=Number.isInteger(gross)&&card.par?scoreName(gross,card.par)+' · '+gross:'';
  root.innerHTML='<style>'+css+'</style><div class="e-row er-head"><b>'+selector+'</b><b class="e-gold">'+esc(total)+'</b></div>'+
    '<div class="e-row er-head"><b>Par '+card.par+(length?' · '+Math.round(length)+' '+unit:'')+'</b><small>'+teeName(tee)+' tees · SI '+card.index+'</small></div>'+
    mapBox(map,false)+(items.length?
    '<div aria-live="polite" class="er-info"></div><div class="er-options">'+button('Play','data-play','er-run')+
    '<div class="er-chips">'+items.map((r,i)=>button(i+1,'data-step="'+i+'" aria-label="Shot '+(i+1)+' · '+esc(r.name)+'"','er-step')).join('')+'</div></div>':
    '<div class="e-card"><h3>No shots recorded here</h3><p class="er-detail">Select a tracked hole above to replay it. Score-only rounds have no shot positions.</p></div>')+
    button('Compare my tee shots '+icon('arrowRight'),'data-gain');
  const select=root.querySelector('select');
  if(select)select.onchange=()=>ctx.go('replay',{hole:Number(select.value)});
  const el=root.querySelector('.er-map'),run=root.querySelector('.er-run'),stepsBtns=[...root.querySelectorAll('.er-step')];
  let index=0,timer=null;
  function show(i,animate=false){
    index=i;
    const r=items[index];
    paint(animate);
    if(!r)return;
    const pin=ctx.entry?.state?.holes?.[n]?.greenPin;
    root.querySelector('.er-info').innerHTML='<div class="e-row er-head"><b class="e-gold">Shot '+(i+1)+' of '+items.length+'</b><small class="e-muted">'+(r.putt?(sample?'Putt '+items.slice(0,i+1).filter(x=>x.putt).length+' of '+sample.holes[n].putts:'Putting summary'):ctx.demo||pin?'Reconstructed path':'Flag at centre')+'</small></div>'+
      '<h3><span>'+esc(r.name)+' · '+esc(r.lie)+'</span><span>'+esc(r.dist)+'</span></h3>'+
      (r.origin?'<small>'+esc(r.origin)+'</small>':'');
    stepsBtns.forEach((b,j)=>b.setAttribute('aria-pressed',j===i?'true':'false'));
    const strip=root.querySelector('.er-chips');
    strip.scrollLeft=stepsBtns[i].offsetLeft-stepsBtns[0].offsetLeft-(strip.clientWidth-44)/2;
    run.textContent=timer?'Ⅱ Pause':'▷ Play';
    run.setAttribute('aria-pressed',String(!!timer));
  }
  function stop(){clearInterval(timer);timer=null}
  root.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-gain')){stop();ctx.go('gain',{hole:n});return}
    if(b.dataset.step!=null){stop();show(Number(b.dataset.step),true)}
    if(b===run){
      if(timer){stop();show(index);return}
      timer=setInterval(()=>{
        if(!root.isConnected||ctx.signal?.aborted){stop();return}
        if(index+1===items.length){stop();show(index)}else show(index+1,true)
      },2200);
      show(index===items.length-1?0:index,true);
    }
  };
  function paint(animate){
    const row=items[index];
    const close=!!(sample&&row?.putt&&row.a&&row.b);
    el.classList.toggle('er-putting',close);
    if(close)puttingMap(el,map,row,animate,items);
    else replayMap(el,map,items,index,animate);
  }
  show(0);
  const unwatch=watchMap(root,()=>paint(!!timer));
  return ()=>{stop();unwatch()};
}
function gain(root,ctx,n,map,card,tee) {
  const sample=ctx.demo?demoCard().holes[n]:null;
  const data=sample?sample.cloud:cloud(ctx,n,map,tee,card.par);
  const groups=[];
  for(const item of data){
    let g=groups.find(g=>g.name===item.name);
    if(!g){g={name:item.name,rows:[],hits:0};groups.push(g)}
    g.rows.push(item);
    if(item.hit)g.hits++;
  }
  groups.sort((a,b)=>b.rows.length-a.rows.length);
  const here=ctx.entry?.state?.holes?.[n]?.shots||[];
  const idx=here.findIndex((shot,i)=>i>0&&shot.club&&shot.clubSource==='confirmed'&&!/^putter$/i.test(shot.club));
  const next=sample?(card.par===3||!sample.shots[1]||sample.shots[1].putt?0:1)
    :idx===-1?here.findIndex(shot=>shot.club&&shot.clubSource==='confirmed'):idx;
  const name=sample?sample.shots[next].name:here[next]?.club;
  const target=card.par===3?'greens':'fairways';
  const [a,b]=groups;
  let message='Track confirmed tee shots on these tees to see where they finish.';
  if(a&&!b)message='Save a tee shot with another club to compare the two.';
  if(b){
    const same=a.rows.length===b.rows.length,diff=Math.abs(a.hits-b.hits);
    message=same?(diff?diff+' more '+(diff===1?target.slice(0,-1):target)+' with '+(a.hits>b.hits?a.name:b.name)+'.':'Both clubs hit the same number of '+target+'.'):'Different sample sizes. The bars show hit rates.';
    message+=' '+(card.par===3?'Consider proximity too.':'Consider the next shot too.');
  }
  const symbols=['●','■','◆','▲'];
  root.innerHTML='<style>'+css+'</style><div class="e-row er-head"><b>Hole '+n+' · '+teeName(tee)+' tees</b><small aria-live="polite" data-count>'+plural(data.length,'tee shot')+'</small></div>'+
    (data.length?mapBox(map,true)+'<div class="e-card er-board"><div class="e-row er-head"><b class="er-result" aria-live="polite"></b><small class="e-muted">Solid = hit · × = miss</small></div><div class="e-row er-head"><h3>'+title(target)+' hit</h3>'+button('Show all','data-all disabled','er-link')+'</div>'+
    groups.map((g,i)=>button('<span class="e-row"><span><span style="color:'+palette[i%4]+';text-shadow:0 0 2px #17291c">'+symbols[i%4]+'</span> &nbsp;'+esc(g.name)+'</span><span>'+g.hits+' of '+g.rows.length+'</span></span><span class="er-meter"><i style="width:'+100*g.hits/g.rows.length+'%;background:'+palette[i%4]+'"></i></span>','data-group="'+i+'" aria-pressed="true"','er-filter')).join('')+'</div>':'')+
    '<p class="er-detail">'+esc(message)+'</p>'+
    button(name?'Shot '+(next+1)+' · View '+esc(club(name))+' '+icon('arrowRight'):(ctx.demo?'Sample menu ':'What to work on ')+icon('arrowRight'),'data-profile');
  let chosen=null;
  function paint(el){
    const {w,h,pos}=project(el,data.map(r=>r.point),card.par===3?'green':true);
    const visible=chosen===null?data:groups[chosen].rows;
    const hits=visible.filter(r=>r.hit).length;
    root.querySelector('[data-count]').textContent=plural(visible.length,'tee shot');
    root.querySelector('.er-result').textContent=plural(hits,'hit')+' · '+plural(visible.length-hits,'miss','misses');
    let shapes='',overlay='';
    groups.forEach((g,i)=>{
      if(chosen!==null&&chosen!==i)return;
      for(const row of g.rows){
        const p=pos(row.point),[x,y]=p,c=palette[i%4];
        const body=i%4===0?dot([0,0],6.6,c):'<path d="'+(i%4===1?'M-6 -6H6V6H-6Z':i%4===2?'M0 -8L8 0 0 8 -8 0Z':'M0 -7L7 6H-7Z')+'" stroke="'+ink+'" stroke-width="1.5" fill="'+c+'"/>';
        shapes+='<g data-result="'+(row.hit?'hit':'miss')+'" transform="translate('+x+' '+y+')">'+
          (row.hit?body:body+'<path d="M-3 -3L3 3M-3 3L3 -3" stroke="'+ink+'" stroke-width="2.2" stroke-linecap="round"/>')+'</g>';
        if(row.active){
          // Prefer the nearest open edge. Penalise a leader crossing another
          // finish more heavily than a longer, unobstructed line.
          const label=ctx.demo?'Today':'This round',half=Math.max(34,label.length*4.3+8);
          const others=visible.filter(q=>q!==row).map(q=>pos(q.point));
          const candidates=[];
          for(const lx of [half+10,w-half-10]){
            for(const dy of [0,-32,32,-64,64,-96,96,-128,128,-160,160]){
              const ly=clamp(y+dy,21,h-54),vx=lx-x,vy=ly-y,len=Math.hypot(vx,vy);
              if(Math.abs(vx)<half+17&&Math.abs(vy)<32)continue;
              let cost=len;
              for(const [px,py] of others){
                if(Math.abs(px-lx)<half+12&&Math.abs(py-ly)<26)cost+=10000;
                const f=clamp(((px-x)*vx+(py-y)*vy)/(len*len),0,1);
                if(Math.hypot(px-x-vx*f,py-y-vy*f)<10)cost+=400;
              }
              candidates.push({cost,at:[lx,ly],start:[x+vx*11/len,y+vy*11/len]});
            }
          }
          candidates.sort((a,b)=>a.cost-b.cost);
          const best=candidates[0];
          overlay=tag(best.start,best.at,label)+dot(p,10,'none',light,2.4);
        }
      }
    });
    el.querySelector('svg').innerHTML=targetArea(n,map,pos,card.par)+overlay+shapes;
  }
  root.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-profile'))return name?ctx.go('club',{club:name}):ctx.go(ctx.demo?'menu':'improve');
    if(!b.matches('[data-group],[data-all]'))return;
    const i=Number(b.dataset.group);
    chosen=Number.isInteger(i)&&i!==chosen?i:null;
    root.querySelector('[data-all]').disabled=chosen===null;
    root.querySelectorAll('.er-filter').forEach((btn,j)=>btn.setAttribute('aria-pressed',String(chosen===null||chosen===j)));
    paint(root.querySelector('.er-map'));
  };
  const mapElement=root.querySelector('.er-map');
  if(mapElement)paint(mapElement);
  return watchMap(root,paint);
}
export function render(root,ctx){
  const n=Number(ctx.hole);
  const state=ctx.entry?.state||{tee:'white'},tee=state.tee||'white';
  const card=roundCardHole(state,n);
  const map=survey(n,state.holes?.[n]?.greenPin);
  if(ctx.demo) map.green=demoCard().holes[n].pin;
  return (ctx.screen==='gain'?gain:replay)(root,ctx,n,map,card,tee);
}
