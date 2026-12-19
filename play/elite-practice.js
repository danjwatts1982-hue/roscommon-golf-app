// Path to scratch and weekly practice. A drill is never a scored round.
import {demoCard} from './elite-sample.js?v=ux-r451241r3';
import {clubWords} from './caddie-card.js?v=ux-r451241r3';
import {statsFor} from './facts.js?v=ux-r451241r3';
import {esc, icon, one, plural} from './ui.js?v=ux-r451241r3';

const drills = {
  approach: {name:'Approach', title:'7-iron start line', tip:'Hit 10 balls through a target gate. Log where each starts.', question:'Where did it start?', chart:'Where the ball started', labels:['Left','Through the gate','Right']},
  driving: {name:'Tee shots', title:'Fairway finder', tip:'Set two targets as fairway edges. Log 10 drives.', question:'Where did it land?', chart:'Where the drives landed', labels:['Left','Fairway','Right']},
  short: {name:'Short game', title:'Chip to a circle', tip:'Chip 10 balls. Aim to finish within a club length of the cup.', question:'Where did it finish?', chart:'Where the chips finished', labels:['Short','In the circle','Long']},
  putting: {name:'Putting', title:'Six-foot putts', tip:'Putt 10 times from six feet on a flat line. Record makes and misses.', question:'Where did it finish?', chart:'Putting results', labels:['Left','Holed','Right']}
};
const parts = Object.keys(drills);
const validPart = p => parts.includes(p);
// A single replay suggests a task, never an estimate of strokes gained.
// Use only the sample scorecard here. Real practice retains its established benchmark.
function sampleAdvice(number,club){
  const h=demoCard().holes[number];
  if(!h)return null;
  const shots=h.shots.filter(s=>!s.putt), tee=shots[0];
  const target=shots.find(s=>s.name===club)||(h.par===3?tee:shots[1]||tee);
  const teeHistory=h.cloud.filter(x=>x.name===tee.name);
  const teeHits=teeHistory.filter(x=>x.hit).length;
  const missed=h.par>3&&!h.fairway;
  const firstPutt=h.shots.find(s=>s.putt)?.dist;
  const longPutt=parseFloat(firstPutt)>=30;
  const bunker=shots.some(s=>s.lie==='Bunker');
  const focus=h.putts>2||longPutt?'putting':missed&&teeHits<=teeHistory.length*.6?'driving':!h.gir&&shots.length>=h.par-1?'short':missed?'driving':'approach';
  const teeNote=teeHistory.length?tee.name+' hit '+teeHits+' of '+teeHistory.length+' '+(h.par===3?'greens':'fairways')+'.':'';
  return {number, club:target.name, tee:tee.name, bunker, longPutt, focus, reason:{
    approach:'Your '+target.dist+' shot found the '+target.lie.toLowerCase()+'.',
    driving:teeNote,
    short:bunker?'You played from a bunker.':h.gir?'Green in regulation. Practise a backup chip.':'You missed the green in regulation.',
    putting:plural(h.putts,'putt')+' from '+firstPutt+'.'
  }};
}
// Use the very same tracked holes that supply this comparison. Never infer
// swing mechanics, intent or a miss direction from strokes gained.
// Treat sample thresholds as coaching guardrails, not a significance test.
// Contributors arrive oldest first. Compare whole rounds, never split a round.
function clubCandidate(name, rows, roundCount) {
  const count=rows.length, rounds=new Set(rows.map(s=>s.roundIndex)).size;
  if(count<10 || rounds<3) return null;
  const loss=a=>-a.reduce((sum,s)=>sum+s.sg,0);
  const net=loss(rows), average=net/count;
  const losingRounds=new Set(rows.filter(s=>s.sg<-.05).map(s=>s.roundIndex));
  if(average<=.05 || losingRounds.size<2) return null;
  const split=Math.floor(roundCount/2);
  const earlier=rows.filter(s=>s.roundIndex<split), recent=rows.filter(s=>s.roundIndex>=split);
  const enough=a=>a.length>=5 && new Set(a.map(s=>s.roundIndex)).size>=2;
  const change=enough(earlier)&&enough(recent)?loss(recent)/recent.length-loss(earlier)/earlier.length:null;
  // Balance net cost per round with per-shot cost. Damp sparse evidence and
  // bound the trend adjustment so one recent swing cannot dominate the ranking.
  const weight=count/(count+10), trend=1+Math.max(-.2,Math.min(.2,change||0));
  const score=Math.sqrt(net/roundCount*average)*weight*trend;
  return {name,count,rounds,net,average,score,change,rows};
}
function playerAdvice(rounds) {
  const holes=rounds.flatMap((r,roundIndex)=>Object.values(r.holes).filter(h=>h.parts&&!h.pickedUp).map(h=>({...h,roundIndex})));
  if(!holes.length)return null;
  const advice={player:true,practice:rounds.every(r=>r.source!=='course'),reason:{},club:'',tee:'',bunker:false,longPutt:false};
  const examples=rows=>{
    const ids=[...new Set(rows.map(r=>r.number))].sort((a,b)=>a-b);
    return ids.length?' '+(ids.length>3?'Examples include holes ':ids.length===1?'Hole ':'Holes ')+ids.slice(0,3).join(', ')+'.':'';
  };
  const three=holes.filter(h=>h.putts>=3);
  const knownLong=three.filter(h=>h.firstPutt?.source!=='middle'&&h.firstPutt?.feet>=29.5);
  advice.longPutt=new Set(knownLong.map(h=>h.roundIndex)).size>=2;
  advice.reason.putting=(rounds.length<3?'Early results · ':'')+'You took three or more putts on '+three.length+' of '+plural(holes.length,'tracked hole')+'.'+examples(three)+
    (knownLong.length?' On '+plural(knownLong.length,'hole')+' the first putt was about 9 m or longer.':'');
  for(const part of ['driving','approach','short']){
    const shots=holes.flatMap(h=>h.shots.filter(s=>s.cat===part&&s.clubEligible!==false&&!s.approx&&!s.reviewDistance&&!s.dropMissing&&s.index!==h.stretch?.index&&Number.isFinite(s.sg))
      .map(s=>({...s,number:h.number,roundIndex:h.roundIndex})));
    const groups=new Map();
    for(const shot of shots){
      if(shot.clubSource!=='confirmed'||!shot.club)continue;
      const name=clubWords(shot.club);
      if(!name||name.length>36)continue;
      if(!groups.has(name))groups.set(name,[]);
      groups.get(name).push(shot);
    }
    const best=[...groups].map(([name,rows])=>clubCandidate(name,rows,rounds.length))
      .filter(Boolean).sort((a,b)=>b.score-a.score||b.count-a.count||a.name.localeCompare(b.name))[0];
    const label=({driving:'tee shot',approach:'approach shot',short:'short-game shot'})[part];
    if(part==='short'){
      const sand=shots.filter(s=>s.lie==='bunker');
      advice.bunker=!!clubCandidate('Sand',sand,rounds.length);
    }
    if(!best){
      const enough=[...groups.values()].some(rows=>rows.length>=10&&new Set(rows.map(s=>s.roundIndex)).size>=3);
      advice.reason[part]=!shots.length?'No reliable '+label+' data yet. Try this baseline drill.':
        enough?'No clear club priority in this range. Use this drill to check consistency.':
        plural(shots.length,label)+' reviewed. For a club recommendation, confirm at least 10 shots with one club across 3 rounds.';
      continue;
    }
    if(part==='approach')advice.club=best.name;
    if(part==='driving')advice.tee=best.name;
    const trend=best.change==null?'':Math.abs(best.change)<.05?' Recent results are steady.':
      ' Recent shots cost '+Math.abs(best.change).toFixed(2)+(best.change<0?' fewer':' more')+' strokes each than earlier shots.';
    advice.reason[part]=(best.count>=25&&best.rounds>=5?'Larger sample':'Emerging pattern')+' · '+best.name+' · '+best.count+' shots across '+best.rounds+' rounds. Net loss vs scratch of '+best.net.toFixed(1)+' strokes ('+best.average.toFixed(2)+' per shot).'+trend+examples(best.rows.filter(s=>s.sg<-.05));
  }
  return advice;
}
function reasonText(text,unit){
  if(unit!=='m')return text.replaceAll('about 9 m or longer','about 30 ft or longer');
  return text.replace(/(\d+) (ft|yd)\b/g,(_,n,u)=>Math.max(1,Math.round(Number(n)*(u==='ft'?.3048:.9144)))+' m');
}
function taskFor(part,advice,unit){
  const metric=unit==='m';
  if(part==='putting'&&!advice?.longPutt&&metric)return {...drills.putting,title:'Two-metre putts',tip:'Putt 10 times from 2 m on a flat line. Record makes and misses.'};
  const drill=part==='approach'&&!advice?{...drills.approach,title:'Approach start line'}:drills[part];
  if(advice?.player){
    if(part==='approach')return {...drill,title:(advice.club||'Approach')+' start line',tip:'Pick two flags a green-width apart. Start 10 shots between them. Aim for 7 through the gate.'};
    if(part==='driving')return {...drill,title:advice.tee?advice.tee+' accuracy':drill.title,tip:'Mark a fairway about '+(metric?'30 m':'33 yd')+' wide at your usual landing distance. Try to land 7 of 10 inside it.'};
    if(part==='putting'&&advice.longPutt)return {...drill,title:'Lag putting',chart:'Where the lag putts finished',tip:'Alternate '+(metric?'6 m and 9 m':'20 ft and 30 ft')+' putts. Try to leave 8 of 10 within '+(metric?'1 m':'3 ft')+' of the cup.',labels:['Short','In the circle','Long']};
  }
  if(!advice)return drill;
  if(part==='approach')return {...drill,title:advice.club+' start line',tip:'Aim between two flags. Start 10 shots through the gap.'};
  if(part==='driving')return {...drill,title:advice.tee+' accuracy',tip:'Pick two distant targets. Land 10 tee shots between them.'};
  if(part==='short'&&advice.bunker)return {...drill,title:'Bunker distance control',chart:'Where the bunker shots finished',tip:'From sand, finish 10 shots within two club lengths of the hole.'};
  if(part==='putting'&&advice.longPutt)return {...drill,title:metric?'9 m lag putts':'30-foot lag putts',chart:'Where the lag putts finished',tip:metric?'From 9 m, finish 10 putts within 1 m of the hole.':'From 30 feet, finish 10 putts within three feet of the hole.',labels:['Short','In the circle','Long']};
  return drill;
}
// Keep work on different clubs separate. Retain the previous 7-iron and generic drill keys.
function logKey(part,advice){
  if(!advice)return part;
  if(part==='short'&&advice.bunker)return 'short@sand';
  if(part==='putting'&&advice.longPutt)return 'putting@lag';
  if(part==='driving'&&advice.tee)return part+'@'+advice.tee;
  if(part==='approach'&&advice.club&&advice.club!=='7-iron')return part+'@'+advice.club;
  return part;
}
// Positive values below are losses. Synthetic demo data never enters the round book.
const example = {'5':[1.7,.6,.8,1.1],'20':[1.5,.9,1,1.4],all:[1.6,1.2,1.1,1.3]};
function performance(ctx, range) {
  if (ctx.demo) return {sample:true, count:({5:5,20:20,all:30})[range], losses:example[range]};
  const s = statsFor(ctx.entries, {range, ref:'scratch', clubTotal:ctx.clubTotal, handicap:ctx.handicap});
  return {advice:playerAdvice(s.sgContributors),count:s.sgCount, losses:s.sg && parts.map(p=>-s.sg[p]), practice:s.usingPractice};
}

function weekAt(date) {
  const start = new Date(date);
  start.setHours(12,0,0,0);
  start.setDate(start.getDate() - (start.getDay()+6)%7);
  const end = new Date(start);
  end.setDate(start.getDate()+6);
  const label = new Intl.DateTimeFormat('en-IE',{day:'numeric', month:'long'});
  const first = start.getMonth()===end.getMonth() ? start.getDate() : label.format(start);
  return {key:[start.getFullYear(),start.getMonth()+1,start.getDate()].join('-'),label:first+'–'+label.format(end)};
}
const weekday = d => new Date(d).toLocaleDateString('en-IE',{weekday:'long'});
const validBalls = balls => Array.isArray(balls) && balls.length<=10 && balls.every(x=>x===0||x===1||x===2);
const hits = (balls, value=1) => balls.filter(n=>n===value).length;
function ring(n) {
  return '<svg viewBox="0 0 100 100" width="100" height="100" aria-label="'+n+' of 2 sessions" role="img"><circle cx="50" cy="50" r="41" fill="none" stroke="var(--line)" stroke-width="9"/>'+
    (n?'<circle cx="50" cy="50" r="41" fill="none" stroke="var(--gold-edge)" stroke-width="9" stroke-dasharray="'+n*50+' 100" pathLength="100" transform="rotate(-90 50 50)" stroke-linecap="round"/>':'')+
    '<text x="50" y="57" text-anchor="middle" fill="var(--ink)" font-size="21" font-weight="700">'+n+' / 2</text></svg>';
}
const KEY='roscommon.elite.practice.v1';
function readBook(storage,demo) {
  const clean={weeks:{}};
  const source=JSON.parse(storage.getItem(KEY)||'{}');
  for(const [key,value] of Object.entries(source?.weeks||{}).slice(-52)){
    if(!/^\d{4}-\d{1,2}-\d{1,2}$/.test(key)||!validPart(value?.focus))continue;
    const week=clean.weeks[key]={focus:value.focus,logs:{}};
    if(demo&&Number.isInteger(value.hole)&&value.hole>=1&&value.hole<=18){
      week.hole=value.hole;
      week.club=value.club;
    }
    // Keep an assigned drill stable if another round is added mid-week.
    const a=value.assignment;
    if(!demo&&a?.player&&typeof a.reason?.[week.focus]==='string'){
      const name=x=>typeof x==='string'&&x.length<=36?x:'';
      week.assignment={player:true,practice:a.practice===true,club:name(a.club),tee:name(a.tee),longPutt:a.longPutt===true,bunker:a.bunker===true,
        reason:{[week.focus]:a.reason[week.focus].slice(0,300)}};
    }
    const keys=Object.keys(value.logs||{}).filter(k=>validPart(k)||k==='short@sand'||k==='putting@lag'||/^(driving|approach)@.{1,36}$/.test(k));
    for(const part of keys){
      const log=value.logs?.[part];
      if(!log)continue;
      const sessions=(Array.isArray(log.sessions)?log.sessions:[]).filter(s=>typeof s?.date==='string' && Number.isFinite(Date.parse(s.date)) && validBalls(s.balls) && s.balls.length===10).slice(0,2);
      week.logs[part]={sessions,draft:validBalls(log.draft)?log.draft:[]};
    }
  }
  return clean;
}
function bar(label,value,width,tone='var(--petrol)'){
  return '<span class="ep-label"><span>'+label+'</span><b>'+value+'</b></span><span class="ep-bar"><i style="width:'+Math.min(100,width)+'%;background:'+tone+'"></i></span>';
}
const css=`<style>
.elite .ep-label{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
.elite .ep-board{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;padding-block:12px}
.elite .ep-bar{display:block;width:100%;margin-top:5px;height:7px;border-radius:8px;overflow:hidden;background:var(--line)}
.elite .ep-bar i{display:block;height:100%;border-radius:8px}
.elite .ep-choice{display:block;width:100%;text-align:left;min-height:44px;padding:3px 0}
.elite .ep-choice[aria-pressed=true] .ep-label{font-weight:750;color:var(--amber-ink)}
.elite .ep-card{display:grid;gap:4px;padding-block:12px;background:linear-gradient(130deg,color-mix(in srgb,var(--petrol) 8%,var(--raised)),var(--raised))}
.elite .ep-card .e-big small{font-size:18px;letter-spacing:0}
.elite .ep-progress{display:grid;align-items:center;grid-template-columns:1fr minmax(74px,31%);gap:10px}
.elite .ep-progress svg{width:100%;height:auto}
.elite .ep-min{font-size:clamp(23px,7vw,30px);margin:4px 0 6px;line-height:1.12;letter-spacing:-.03em}
.elite .ep-session{border-top:1px solid var(--line);margin-top:9px;padding-top:10px}
.elite .ep-session button{display:block;text-align:left;width:100%;min-height:44px}
.elite .ep-picks{display:grid;gap:9px;grid-template-columns:1fr 1.5fr 1fr}
.elite .ep-picks button{min-width:0;min-height:76px;border:1px solid var(--line);border-radius:14px;padding:8px 3px;background:var(--raised)}
.elite .ep-picks button:nth-child(2){color:var(--petrol);border-color:var(--petrol)}
.elite .ep-picks b{display:block;font-size:23px}
.elite .ep-picks button:active{background:var(--line)}
.elite .ep-balls{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px;text-align:center}
.elite .ep-balls span{min-width:0;min-height:0;border-radius:50%;aspect-ratio:1;display:grid;place-items:center;background:var(--line);font-size:14px;font-weight:700}
.elite .ep-balls .ep-hit{background:var(--petrol);color:var(--paper)}
.elite .ep-balls .ep-miss{background:var(--rust);color:var(--paper)}
.elite .ep-note{color:var(--ink2);font-size:15px;line-height:1.35}
.elite .ep-link{min-height:44px;text-decoration:underline;text-underline-offset:4px;padding:6px}
.elite .ep-bottom{margin-top:auto}
.elite .ep-bottom:disabled,.elite .ep-link:disabled{opacity:.55}
</style>`;
const tabs=(selection,items)=>'<div class="e-tabs">'+items.map(([id,text])=>'<button type="button" data-ep="range" data-value="'+id+'" aria-pressed="'+(selection===id)+'">'+text+'</button>').join('')+'</div>';
function btn(id,title,cls='e-primary ep-bottom',disabled=false){
  return '<button type="button" data-ep="'+id+'" class="'+cls+'"'+(disabled?' disabled':'')+'>'+title+'</button>';
}
function gapView(info, range, part, focus, advice,unit){
  const drill=taskFor(part,advice,unit);
  const values=info.losses;
  const total=values?.reduce((a,b)=>a+b,0);
  const max=values && Math.max(.5,Math.ceil(Math.max(...values.map(Math.abs))*2)/2);
  const rows=parts.map((p,i)=>({p,v:values?.[i]})).sort((a,b)=>b.v-a.v);
  const metric=values?'<small class="e-muted">Strokes '+(total<0?'gained':'lost')+' per 18 vs scratch</small><b class="e-big">'+one(Math.abs(total))+' <small>strokes</small></b><small class="e-muted">Based on '+plural(info.count,info.sample?'sample round':info.practice?'tracked practice round':'tracked round')+'</small>':
    '<h3>Build your benchmark</h3><p>Save a round with at least 9 holes tracked from tee to cup, including putts. You can still choose a drill below.</p>';
  const breakdown=rows.map(({p,v})=>{
    const selected=part===p;
    const name=drills[p].name;
    const label=values?bar(name, one(Math.abs(v))+(v<=-.05?' gained':Math.abs(v)<.05?'':' lost'), Math.abs(v)/max*100,selected?'var(--gold)':'var(--petrol)'):'<span class="ep-label">'+name+(selected?icon('check'):'')+'</span>';
    return '<button type="button" class="ep-choice" aria-pressed="'+selected+'" data-ep="choose" data-value="'+p+'">'+label+'</button>';
  }).join('');
  return tabs(range,[['5','Last 5'],['20','Last 20'],['all','All']])+
    '<div class="e-card ep-card">'+metric+'</div>'+
    '<div class="e-card ep-board"><h3>'+(values?'Your game vs scratch':'Choose your focus')+'</h3>'+breakdown+'<small class="ep-note">Tap a skill to change drills.</small>'+(info.advice?'<details class="ep-note"><summary style="padding:14px 0;cursor:pointer">How we choose a drill</summary>We start with the biggest loss per 18 holes against scratch. We compare confirmed clubs within each skill, balancing net loss, cost per shot and recent form. A club needs 10 shots across 3 rounds, losses in at least 2 rounds and an average loss above 0.05 per shot. Trends compare the two halves of this range when both have 5 shots across 2 rounds.</details>':'')+'</div>'+
    '<div class="e-card ep-card" aria-live="polite"><div class="e-kicker e-gold">'+(advice&&!advice.player?'Hole '+advice.number+' · '+(advice.focus===part?'Suggested':'Selected'):values && info.count<3?'Baseline drill':values && part===rows[0].p && rows[0].v>.05?'Suggested drill':'Selected drill')+' · 15 min</div><h3>'+esc(drill.title)+'</h3><p>'+(advice?esc(reasonText(advice.reason[part],unit))+'</p><p>':'')+drill.tip+'</p></div>'+
    btn('add',focus===part?'View weekly plan':focus?'Switch weekly focus':'Add to weekly plan');
}
// Use local Monday boundaries, including weeks when daylight saving changes.
// Only completed course records belong here. The demo has its own sample week.
function weeklyCourse(ctx,today,part){
  if(ctx.demo || ctx.screen!=='week')return '';
  const monday=new Date(today);
  monday.setHours(0,0,0,0);
  monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
  const prior=new Date(monday);
  prior.setDate(prior.getDate()-7);
  const entries=ctx.entries.filter(e=>{
    const time=Date.parse(e.finishedAt);
    return e.source==='course' && time>=prior && time<=today;
  });
  const stats=statsFor(entries,{range:'all',ref:'scratch',clubTotal:ctx.clubTotal,handicap:ctx.handicap});
  const rounds=stats.pool.filter(r=>Date.parse(r.date)>=monday);
  const card=(title,body)=>'<section class="e-card ep-card" aria-label="On the course this week"><div class="e-kicker e-gold">On the course this week</div><h3>'+title+'</h3>'+body+'</section>';
  const note=text=>'<p class="ep-note">'+text+'</p>';
  if(!rounds.length)return card('Your next round',note('Track 9 holes from tee to cup in one round, including putts, to see your first estimate this week.'));
  const scored=rounds.reduce((sum,r)=>sum+r.scored,0);
  const tracked=rounds.reduce((sum,r)=>sum+(r.sg?.holes||0),0);
  const headline=plural(rounds.length,'round')+' · '+plural(scored,'hole')+' scored';
  const qualified=rounds.filter(r=>r.sg?.holes>=9);
  if(!qualified.length){
    const high=Math.max(...rounds.map(r=>r.sg?.holes||0));
    const message=tracked?'Best coverage this week · '+high+' of 9 holes tracked in one round.':'Scores saved. No fully tracked holes yet.';
    return card(headline,note(message+' Track 9 holes in one round, including putts, for a skill estimate.'));
  }
  const estimate=list=>list.reduce((sum,r)=>sum+r.sg[part]*18/r.sg.holes,0)/list.length;
  const title=drills[part].name+' vs scratch';
  const value=estimate(qualified);
  const holes=qualified.reduce((n,r)=>n+r.sg.holes,0);
  const basis='Estimated per 18 from '+plural(holes,'tracked hole')+' in '+plural(qualified.length,'round')+'.';
  const result=Math.abs(value)<.05?'Level':one(Math.abs(value))+' strokes '+(value>0?'gained':'lost');
  let detail=note(basis);
  // A change across mixed tees, partial cards or isolated rounds is too easy to overread.
  const first=qualified[0];
  const comparable=r=>r.complete && r.sg?.holes===18 && r.tee===first.tee && r.card===first.card;
  const previous=stats.pool.filter(r=>Date.parse(r.date)<monday && comparable(r));
  if(qualified.length>=2 && qualified.every(comparable) && previous.length>=2){
    const before=estimate(previous);
    const delta=Number(one(value))-Number(one(before));
    const comparison=Math.abs(delta)<.05?'Level with last week':one(Math.abs(delta))+' '+(delta>0?'better':'worse')+' per 18 than last week';
    detail+=note(comparison+' · '+plural(previous.length,'previous round')+' from the same tees. A snapshot only.');
  }else if(qualified.length===1){
    detail+=note('One round sets a baseline. Repeat the drill and track the same skill next time.');
  }
  return card(headline,'<p><b>'+title+'</b> · '+result+'</p>'+detail);
}
function report(part,log,week,today,demo,idx,advice,course,unit){
  const drill=taskFor(part,advice), n=log.sessions.length, current=log.sessions[idx];
  const reportDate=demo?'Sample week':weekday(today)+' update';
  const title='<div class="ep-label"><b>'+week.label+'</b><small class="ep-note">'+reportDate+'</small></div>';
  const progress='<div class="e-card ep-card"><div class="ep-progress"><div><small class="e-muted">This drill · this week</small><div class="ep-min"><b>'+n+' of 2 sets</b></div><div class="e-gold">'+(n===2?'Weekly goal met':'10 shots per set')+'</div></div>'+ring(n)+'</div><div class="ep-session"><b>'+esc(drill.title)+'</b>'+(advice?'<p class="ep-note">'+(advice.player?(advice.practice?'Practice rounds · ':'Course rounds · '):'Hole '+advice.number+' · ')+esc(reasonText(advice.reason[part],unit))+'</p>':'')+
    log.sessions.map((session,i)=>'<button data-ep="review" data-value="'+i+'" aria-pressed="'+(idx===i)+'"><span class="ep-label"><span>'+weekday(session.date)+' · '+hits(session.balls)+'/10</span><span class="'+(idx===i?'e-blue':'e-muted')+'">'+(n===1?'Complete ✓':idx===i?'Selected':'View')+'</span></span></button>').join('')+'</div></div>';
  const results=current?'<div class="e-card ep-board"><h3>'+drill.chart+'</h3><small class="e-muted">'+weekday(current.date)+' · 10 shots</small>'+drill.labels.map((label,i)=>'<div>'+bar(label,hits(current.balls,i),10*hits(current.balls,i),i===1?'var(--petrol)':'var(--rust)')+'</div>').join('')+'</div>':'';
  const cue=()=>{
    const balls=log.sessions.at(-1).balls;
    const left=hits(balls,0),right=hits(balls,2);
    if(!left&&!right)return 'All 10 on target. Repeat with the same setup.';
    if(left===right)return 'Misses were balanced. Repeat with the same target.';
    return 'Most misses were '+drill.labels[left>right?0:2].toLowerCase()+'. '+(part==='putting'&&advice?.longPutt?'Check your pace.':part==='short'?'Check your carry distance.':'Check your alignment before each shot.');
  };
  const action=n===2?'<div class="e-card ep-card"><h3>Two sessions complete</h3><p>You hit your target '+hits(log.sessions[0].balls)+' times in the first test and '+hits(log.sessions[1].balls)+' times in the second. '+cue()+'</p></div>'+btn('plan','Review practice priorities'):
    '<div class="e-card ep-card"><div class="e-kicker e-gold">Next session · 15 min</div><h3>'+(n?'Repeat the 10-ball test':'First 10-ball test')+'</h3><p>'+(n?cue()+' Compare with your first '+hits(current.balls)+' of 10.':drill.tip)+'</p></div>'+
    btn('start',log.draft.length?'Resume session · '+log.draft.length+'/10':'Start session');
  return title+progress+results+course+action;
}
function session(part,balls,advice,unit){
  const drill=taskFor(part,advice,unit), done=balls.length===10;
  const marks=drill.labels[0]==='Short'?['S','✓','L']:['L','✓','R'];
  const markers=Array.from({length:10},(_,i)=>'<span class="'+(balls[i]==null?'':balls[i]===1?'ep-hit':'ep-miss')+'">'+(balls[i]==null?i+1:marks[balls[i]])+'</span>').join('');
  return '<div class="e-card ep-card"><div class="e-kicker e-gold">Practice · 10 shots</div><h3>'+esc(drill.title)+'</h3><p>'+drill.tip+'</p></div>'+
    '<div class="e-card ep-board"><h3 aria-live="polite">'+(done?'10 shots logged':'Shot '+(balls.length+1)+' of 10')+'</h3><div class="ep-balls" aria-hidden="true">'+markers+'</div><p>'+(done?'Review your results':drill.question)+'</p><div class="ep-picks">'+
    drill.labels.map((label,i)=>btn('log'+i,label+'<b>'+hits(balls,i)+'</b>','',done)).join('')+'</div><div class="ep-label">'+btn('undo','Undo last','ep-link',!balls.length)+btn('pause','Pause','ep-link')+'</div></div>'+
    '<p class="ep-note">Practice stays separate from your on-course scores. Save after all 10 shots.</p>'+btn('save','Save session','e-primary ep-bottom',!done);
}

export function render(root,ctx) {
  const unit=ctx.unit;
  const today=ctx.demo?new Date(2026,5,18,12):new Date();
  const week=weekAt(today);
  let book,error='';
  try{book=readBook(ctx.storage,ctx.demo)}catch{error='Weekly storage unavailable. Try reopening the app.';book={weeks:{}}}
  const saved=book.weeks[week.key];
  let range='5', info=performance(ctx,range);
  function priority(){
    const i=info.losses?.indexOf(Math.max(...info.losses));
    return parts[i]||'approach';
  }
  const old=ctx.demo&&saved?sampleAdvice(saved.hole||4,saved.club):null;
  let advice=ctx.demo?(ctx.screen==='week'&&old||sampleAdvice(ctx.hole,ctx.club)):
    ctx.screen==='week'&&saved?saved.assignment||null:info.advice;
  let part=ctx.screen==='path'&&advice?(advice.player?priority():advice.focus):saved?.focus||advice?.focus||priority();
  const plan=saved||{focus:part,logs:{}};
  const getLog=()=>plan.logs[logKey(part,advice)]??={draft:[],sessions:ctx.demo&&logKey(part,advice)==='approach'?[{date:new Date(2026,5,16,12).toISOString(),balls:[1,1,0,1,2,1,2,1,1,2]}]:[]};
  let active=false, idx=Math.max(0,getLog().sessions.length-1);
  function commit(){
    if(error)return false;
    try{
      if(ctx.demo&&advice){plan.hole=advice.number;plan.club=advice.club}
      if(!ctx.demo)plan.assignment=advice;
      book.weeks[week.key]=plan;
      const keys=Object.keys(book.weeks);
      if(keys.length>52) delete book.weeks[keys[0]];
      const serialized=JSON.stringify(book);
      ctx.storage.setItem(KEY,serialized);
      if(ctx.storage.getItem(KEY)!==serialized)throw new Error('Write rejected');
      return true;
    } catch {error='Could not save practice. Check available storage and reload.';return false}
  }
  const course=weeklyCourse(ctx,today,part);
  function draw(){
    const log=getLog();
    root.innerHTML=css+(ctx.screen==='path'?gapView(info,range,part,(old&&old.number!==advice.number)||(!ctx.demo&&saved&&logKey(part,saved.assignment)!==logKey(part,advice))?'other':saved?.focus,advice,unit):active?session(part,log.draft,advice,unit):report(part,log,week,today,ctx.demo,idx,advice,course,unit))+(error?'<p role="alert">'+esc(error)+'</p>':'');
  }
  root.onclick=e=>{
    const button=e.target.closest('button[data-ep]');
    if(!button||button.disabled||!root.contains(button))return;
    const {ep,value}=button.dataset, log=getLog();
    if(ep==='range'){range=value;info=performance(ctx,range);if(!ctx.demo){advice=info.advice;part=priority()}}
    else if(ep==='choose'&&validPart(value))part=value;
    else if(ep==='review')idx=Number(value);
    else if(ep==='plan')return ctx.go('path',ctx.demo&&advice?{hole:advice.number,club:advice.club}:{});
    else if(ep==='add'){
      plan.focus=part;
      if(commit())return ctx.go('week');
    }
    else if(ep==='start')active=true;
    else if(ep==='pause')active=false;
    else if(ep==='undo' && log.draft.length){log.draft.pop();commit()}
    else if(/^log[012]$/.test(ep)&&active&&log.draft.length<10){log.draft.push(Number(ep.at(-1)));commit()}
    else if(ep==='save'&&active&&log.draft.length===10&&log.sessions.length<2){
      const date=ctx.demo ? new Date(2026,5,log.sessions.length?20:18,12):new Date();
      const draft=log.draft;
      log.sessions.push({date:date.toISOString(),balls:draft});
      log.draft=[];
      if(commit()){active=false;idx=log.sessions.length-1}
      else{log.draft=draft;log.sessions.pop()}
    }
    draw();
    if(['start','pause','save'].includes(ep))(root.closest('.elite')||root).scrollIntoView({block:'start',behavior:'instant'});
    else root.querySelector('[data-ep="'+ep+'"]'+(value?'[data-value="'+value+'"]':''))?.focus({preventScroll:true});
  };
  draw();
}
