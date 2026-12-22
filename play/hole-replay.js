import {HOLE_NUMBERS, PILOT_HOLES, isPilotHole, teeReference} from './course.js?v=ux-r451260r1';
import {HOLES, distanceYards} from './map.js?v=ux-r451260r1';
import {TEE_COLORS, holeInfo, teeName} from './tee-cards.js?v=ux-r451260r1';
import {esc, icon} from './ui.js?v=ux-r451260r1';
import {PIN_ESTIMATE_WORDS, PIN_ESTIMATE_GLYPH} from './story-facts.js?v=ux-r451260r1';
// The plan map's daylight colours (the --m-* tokens in tokens.css; keep in step).
const PLAN={rough:'#dfe6cd',trees:'#b4c69d',fair:'#a5cd7f',tee:'#8dbb68',green:'#62a552',sand:'#f2dba8',water:'#7fb9de',ink:'#0f2d23',plate:'#fffdf6',flag:'#a80f3a'};

const LIMIT = 20;
const MIN = 4;
const DRIVER_WOOD = [['driver','Driver'],['3-wood','3-wood']];
const replayDay = new Intl.DateTimeFormat('en-IE',{day:'numeric', month:'short',year:'numeric'});
const finitePoint = p => [p?.x,p?.y].every(v => Number.isFinite(v) && v >= 0 && v <= 1);
const samePoint = (a,b) => finitePoint(a) && finitePoint(b) && a.x === b.x && a.y === b.y;
const mean = xs => xs.reduce((sum,x)=>sum+x,0)/xs.length;
const median = xs => {
  const values = [...xs].sort((a,b)=>a-b), mid=Math.floor(values.length/2);
  return values.length ? (values.length%2 ? values[mid] : (values[mid-1]+values[mid])/2) : null;
};
const describeCount = (n,word) => n + ' ' + word + (n===1?'':'s');

function scoredPlays(entries, hole, tee) {
  return entries.filter(e => e?.source === 'course' && e.finishedAt &&
    Number.isFinite(Date.parse(e.finishedAt)) && e.state?.tee === tee && e.state.tracking !== false)
    .sort((a,b) => Date.parse(b.finishedAt)-Date.parse(a.finishedAt))
    .filter(e => {
      const row=e.state.holes?.[hole];
      return !row?.pickedUp && Number.isInteger(row?.gross) && row.gross > 0;
    }).slice(0,LIMIT);
}
const verifiedGps = shot => shot?.fix?.src === 'gps' && !shot.approx &&
  Number.isFinite(shot.fix.accuracyM) && shot.fix.accuracyM > 0 && shot.fix.accuracyM <= 10;

export function teeTrials(entries, hole, tee) {
  return scoredPlays(entries, hole, tee).flatMap(e => {
    const row=e.state.holes[hole], first=row.shots?.[0], next=row.shots?.[1];
    if (first?.lie !== 'tee' || first.clubSource !== 'confirmed' || typeof first.club !== 'string' || !first.club.trim() || first.drop) return [];
    const club=first.club.trim(), penalty=Number.isInteger(first.penalty) && first.penalty > 0;
    // Use the independently measured next ball position only when it agrees with
    // the saved tee finish. Estimates, drops, and later map corrections do not plot.
    const point=!penalty && !next?.drop && verifiedGps(next) &&
      (!first.separateFrom || first.separateFrom !== next.id) && samePoint(first.end,next.pos) ? next.pos : null;
    // The dot can be verified without a measured tee start. Don't draw a line
    // from a guessed tee, a hand placement, or an approximate GPS reading.
    const start=point && verifiedGps(first) && finitePoint(first.pos) &&
      !samePoint(first.pos,point) ? first.pos : null;
    const playedOn=Number.isFinite(Date.parse(e.startedAt)) ? e.startedAt : e.finishedAt;
    return [{club,gross:row.gross,point,start,penalty,roundId:e.id,playedOn}];
  });
}
export function compareTeeClubs(trials, hole, yardage = distanceYards) {
  const buckets=new Map();
  for (const trial of trials) {
    const key=trial.club.toLowerCase();
    if(!buckets.has(key)) buckets.set(key,[]);
    buckets.get(key).push(trial);
  }
  const green=HOLES[hole]?.green;
  return Array.from(buckets,([id,rows])=>{
    const measured=rows.filter(r=>finitePoint(r.point));
    const remaining=green ? measured.map(r=>yardage(hole,r.point,green)).filter(Number.isFinite) : [];
    return {id,label:rows[0].club,count:rows.length,score:mean(rows.map(r=>r.gross)),
      penalties:rows.filter(r=>r.penalty).length,remaining:median(remaining),measured,rows};
  }).sort((a,b)=>b.count-a.count || a.label.localeCompare(b.label));
}
export function compareMessage(a,b) {
  if (!a || !b || a.count < MIN || b.count < MIN) return 'Keep tracking. Compare at least four scored holes with each club before reading too much into the difference.';
  const gap = Math.abs(a.score-b.score);
  if (gap < .4) return 'Scores were close in these rounds. Try comparing where the clubs left you, rather than picking a winner on score.';
  const low = a.score < b.score ? a : b;
  return low.label + ' came out ahead by ' + gap.toFixed(1) + ' shots per hole in this sample. Try it again and see if the pattern holds.';
}

// Keep aliases scoped to the fixed comparison. In the general view golfers
// can still compare their separately named clubs (including mini drivers).
function driverWoodClub(label) {
  const key=label.normalize('NFKC').toLowerCase().replace(/[\s_‐‑‒–—−-]+/g,'');
  if (['driver','1w','1wood','wood1','onewood'].includes(key)) return 'Driver';
  if (['3w','3wood','wood3','threewood'].includes(key)) return '3-wood';
  return null;
}

export function compareDriverThreeWood(trials,hole,yardage = distanceYards) {
  const matched=trials.flatMap(r=>{
    const club=typeof r.club === 'string' ? driverWoodClub(r.club) : null;
    return club ? [{...r,club}] : [];
  });
  const clubs=compareTeeClubs(matched,hole,yardage);
  return DRIVER_WOOD.map(([id,label])=>clubs.find(c=>c.id===id) ??
    {id,label,count:0,score:null,penalties:0,remaining:null,measured:[]});
}

export function driverThreeWoodInsight(a,b) {
  if (!a.count && !b.count) return 'No Driver or 3-wood plays recorded for this hole and tee. Track a tee shot, confirm the club, and save the score to start.';
  if (a.count < MIN || b.count < MIN) return 'Not enough plays to call a trend. Aim for at least four scored plays with each club on this hole and tee.';
  const gap = Math.abs(a.score-b.score);
  if (gap < .4) return 'Whole-hole scores were close in these rounds. The leaves and tee penalties are worth a look.';
  const lower = a.score < b.score ? a : b;
  return lower.label + ' averaged ' + gap.toFixed(1) + ' fewer strokes per hole in these rounds. That describes this sample, not what caused the scores.';
}

function exampleTrials(hole,tee) {
  const map=HOLES[hole], style=holeInfo(hole,tee);
  const par=style?.par ?? 4;
  if (!map?.tee || !map?.green) return [];
  const teePoint=teeReference(hole,tee)?.point ?? map.tee;
  const short=par === 3 ? '7-iron' : '5-wood', long=par === 3 ? '6-iron' : 'Driver';
  const alternate=par === 3 ? '5-iron' : '3-wood';
  return [[short,.66,[0,1,0,0,1]],[long,.80,[1,0,2,1,1]],[alternate,.73,[0,1,1,0]]].flatMap(([club,progress,results],g)=>
    results.map((gross,i)=>{
      const x=teePoint.x+(map.green.x-teePoint.x)*progress+(i-2)*(g ? .043 : .018);
      const y=teePoint.y+(map.green.y-teePoint.y)*(progress+(i-2)*.027);
      const penalty=g===1 && i===2;
      return {club,gross:par+gross,point:penalty?null:{x,y},start:penalty?null:teePoint,penalty};
    }));
}

function replayMap(hole,selected,demo) {
  const d=HOLES[hole];
  if (!d?.rings || !d.tee || !d.green) return '';
  const aspect=Number.isFinite(d.widthM/d.heightM) ? d.widthM/d.heightM : .6;
  const H=300, W=Math.max(100,Math.min(450,Math.round(H*aspect)));
  const x=p=>Number((p.x*W).toFixed(1)), y=p=>Number((p.y*H).toFixed(1));
  const poly = (rings,fill) => (rings||[]).map(r=>'<polygon fill="'+fill+'" points="'+
    r.map(([x0,y0])=>x({x:x0})+','+y({y:y0})).join(' ')+'"/>').join('');
  const marks=selected.map((c,index)=>c.measured.map(r=>{
    const px=x(r.point), py=y(r.point);
    const shape=index===0?'<circle cx="'+px+'" cy="'+py+'" r="5.6"/>' :
      '<rect x="'+(px-4.6)+'" y="'+(py-4.6)+'" width="9.2" height="9.2" rx="1"/>';
    return '<g class="hr-mark hr-color-'+index+'"><title>'+esc(c.label)+' · '+r.gross+' shots</title>'+shape+'</g>';
  }).join('')).join('');
  const title='Hole '+hole+' · '+(demo?'illustrative':'measured')+' tee finishes. '+
    selected.map(c=>c.label+': '+describeCount(c.measured.length,'position')).join('; ');
  return '<figure class="hr-map"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(title)+'">'+
    '<rect width="100%" height="100%" fill="'+PLAN.rough+'"/>'+poly(d.rings.fairway,PLAN.fair)+
    poly(d.rings.water,PLAN.water)+poly(d.rings.sand,PLAN.sand)+poly(d.rings.green,PLAN.green)+
    '<path d="M'+x(d.tee)+' '+y(d.tee)+'L'+x(d.green)+' '+y(d.green)+'" fill="none" stroke="'+PLAN.ink+'" stroke-opacity=".6" stroke-dasharray="3 5"/>'+
    '<circle cx="'+x(d.tee)+'" cy="'+y(d.tee)+'" r="3" fill="'+PLAN.plate+'" stroke="'+PLAN.ink+'"/><circle cx="'+x(d.green)+'" cy="'+y(d.green)+'" r="3" fill="'+PLAN.ink+'"/>'+
    marks+'</svg><figcaption><b>'+(demo?'Example shot map':'Where your tee shots finished')+'</b><small>'+
    (demo?'Illustrative locations only.':'Only GPS positions that match the saved tee finish are plotted.')+'</small></figcaption></figure>';
}

// Replay uses the app's surveyed geometry, not an image or a simulated trajectory.
function interactiveReplayMap(hole,tee,selected,demo,layer,chosen,listOpen,yds) {
  const d=HOLES[hole];
  if (!d?.rings || !finitePoint(d.green)) return '';
  const aspect=Number.isFinite(d.widthM/d.heightM) && d.heightM > 0 ? d.widthM/d.heightM : .68;
  const H=300, W=Math.max(100,Math.min(450,Math.round(H*aspect)));
  const x=p=>Number((p.x*W).toFixed(2)), y=p=>Number((p.y*H).toFixed(2));
  const position=p=>'--hr-x:'+(p.x*100).toFixed(3)+'%;--hr-y:'+(p.y*100).toFixed(3)+'%';
  const poly = (rings,fill) => (rings||[]).map(r=>'<polygon fill="'+fill+'" points="'+
    r.map(([px,py])=>x({x:px})+','+y({y:py})).join(' ')+'"/>').join('');
  const teeMark=teeReference(hole,tee);
  const knownTee=teeMark?.referenceTee===tee && finitePoint(teeMark.point) ? teeMark.point : null;
  // 42.0.8 (item 4): no pin is recorded for these plays, so the flag is the middle of the green, drawn as the app's estimate
  // (hollow cloth, dashed pole, open cup) and named under the map; every distance here is to the middle.
  const flag=p=>'<g class="hr-flag" data-pin="estimate" transform="translate('+x(p)+' '+y(p)+')"><path d="M0 0v-13" stroke="'+PLAN.ink+'" stroke-width="1.8" stroke-dasharray="2.5 2"/><path d="M0-13l9 3L0-7z" fill="'+PLAN.plate+'" stroke="'+PLAN.flag+'" stroke-width="1.4" stroke-linejoin="round"/><circle r="2.7" fill="'+PLAN.plate+'" stroke="'+PLAN.ink+'" stroke-width="1.2"/></g>';
  // Trees from the survey, as on the plan (the old picture of the hole is no longer drawn under the shots).
  const trees=(d.trees||[]).map(t=>finitePoint(t)?'<circle cx="'+x(t)+'" cy="'+y(t)+'" r="'+Math.max(2.2,Math.min(8,(t.r||6)/d.heightM*H*.72)).toFixed(1)+'" fill="'+PLAN.trees+'"/>':'').join('');
  const all=selected.flatMap((c,i)=>c.measured.map((r,j)=>({...r,key:i+':'+j,slot:i,roundNumber:j+1,clubLabel:c.label})));
  const visible=all.filter(r=>layer==='both'||String(r.slot)===layer);
  const picked=visible.find(r=>r.key===chosen);
  const length=r=>r.start ? yds(distanceYards(hole,r.start,r.point)) : null;
  const leave=r=>yds(distanceYards(hole,r.point,d.green));
  const date=r=>!demo && r.playedOn ? replayDay.format(new Date(r.playedOn)) : '';
  const rowName=r=>r.clubLabel+' finish '+r.roundNumber+(date(r)?', '+date(r):'')+', '+leave(r)+' to the middle, '+
    describeCount(r.gross,'stroke')+' on the hole'+(length(r)?', '+length(r)+' tee shot':'');
  const label=r=>esc(rowName(r));
  const traces=visible.filter(r=>finitePoint(r.start));
  // Outline first so intersecting traces retain legibility.
  const svgLine=(r,style)=>'<line class="'+style+' hr-color-'+r.slot+(r.key===chosen?' selected':'')+
    '" x1="'+x(r.start)+'" y1="'+y(r.start)+'" x2="'+x(r.point)+'" y2="'+y(r.point)+'" vector-effect="non-scaling-stroke"/>';
  const lines=traces.map(r=>svgLine(r,'hr-shadow')).join('')+traces.map(r=>svgLine(r,'hr-path')).join('');
  const markers=visible.map(r=>'<button type="button" class="hr-point hr-color-'+r.slot+'" style="'+position(r.point)+'" data-hr="finish" data-value="'+r.key+
    '" data-focus="map" aria-label="'+label(r)+'" aria-pressed="'+(r.key===chosen)+'"><span aria-hidden="true"></span></button>').join('');
  const map='<div class="hr-stage" style="--hr-map-w:'+W+';--hr-map-h:'+H+'" role="group" aria-label="'+
    (demo?'Illustrative':'Measured')+' tee finishes on Hole '+hole+'. '+describeCount(visible.length,'position')+
    ' shown.'+(visible.length?' An equivalent list follows.':'')+'"><svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true" focusable="false">'+
    '<rect width="100%" height="100%" fill="'+PLAN.rough+'"/>'+poly(d.rings.gorse,PLAN.trees)+poly(d.rings.fairway,PLAN.fair)+
    poly(d.rings.water,PLAN.water)+poly(d.rings.sand,PLAN.sand)+poly(d.rings.tee,PLAN.tee)+poly(d.rings.green,PLAN.green)+trees+
    (knownTee?'<circle cx="'+x(knownTee)+'" cy="'+y(knownTee)+'" r="3.5" fill="'+PLAN.plate+'" stroke="'+PLAN.ink+'" stroke-width="1.5"/>':'')+
    flag(d.green)+lines+'</svg>'+markers+'</div>';
  const chosenDetail=picked ? '<b>'+esc(picked.clubLabel)+' · '+(demo?'Example finish '+picked.roundNumber:date(picked))+'</b>'+
    '<small>'+esc(leave(picked))+' to the middle · '+describeCount(picked.gross,'stroke')+' on the hole'+(length(picked)?' · '+esc(length(picked))+' tee shot':'')+'</small>' :
    '<b>'+(visible.length?'Select a finish':'No finishes to plot')+'</b><small>'+
    (visible.length?'Tap a marker or choose one from the finish list.':'There are no '+(demo?'illustrative':'verified GPS')+' finishes for this selection.')+'</small>';
  const layerButton=(value,label)=>'<button type="button" data-hr="layer" data-value="'+value+'" aria-pressed="'+(layer===value)+'">'+label+'</button>';
  const controls=selected.length>1 ? '<div class="hr-layers" role="group" aria-label="Show finishes by club">'+layerButton('both','Both')+
    selected.map((c,i)=>layerButton(String(i),'<i class="hr-key hr-color-'+i+'" aria-hidden="true"></i>'+esc(c.label))).join('')+'</div>' : '';
  const list=visible.length ? '<details class="hr-history"'+(listOpen?' open':'')+'><summary>Finish list · '+visible.length+'</summary><div>'+
    visible.map(r=>'<button type="button" class="hr-list-point" data-hr="finish" data-focus="list" data-value="'+r.key+'" aria-pressed="'+(r.key===chosen)+
      '"><i class="hr-key hr-color-'+r.slot+'" aria-hidden="true"></i>'+label(r)+'</button>').join('')+'</div></details>' : '';
  return '<figure class="hr-map hr-map-interactive"><figcaption><div><h2>'+(demo?'Example shot map':'Where your tee shots finished')+
    '</h2><p>'+(demo?'Illustrative locations only.':'Only GPS positions that match the saved tee finish are plotted.')+
    '</p></div></figcaption>'+controls+'<div class="hr-map-deck">'+map+'</div>'+
    '<p class="hr-pin-note">'+PIN_ESTIMATE_GLYPH+'<span>'+esc(PIN_ESTIMATE_WORDS)+'</span></p>'+
    '<p class="hr-map-detail" role="status">'+chosenDetail+'</p>'+
    '<p class="hr-map-key">'+(demo?'Lines are illustrative.':'Lines connect a measured tee start and finish. A dot alone has a verified finish but no measured start.')+
    ' They are not ball flight.</p>'+list+'<p class="hr-map-credit"><a href="https://www.gsi.ie/en-ie/data-and-maps/Pages/Topographic-Data.aspx" target="_blank" rel="noopener noreferrer">GSI / OPW LiDAR</a>'+
    (hole!==1?' · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>':'')+'</p></figure>';
}

export function renderHoleReplay(root,{entries=[],go,hole=1,tee='white',unit='yd',locked=false}) {
  root.dataset.page='hole-replay';
  hole=HOLE_NUMBERS.includes(hole)?hole:1;
  tee=TEE_COLORS.includes(tee)?tee:'white';
  const bar='<div class="sub-bar"><button type="button" class="back dark" data-hr="stats" aria-label="Back to Stats">'+icon('left')+'Stats</button><b>Hole Replay</b></div>';
  if(locked){
    root.innerHTML='<div class="page hr-page">'+bar+'<div class="page-body"><p>Hole Replay is available after your competition round.</p></div></div>';
    root.onclick=e=>{if(e.target.closest('[data-hr=stats],[data-hr=home]')) go('stats');};
    return;
  }
  let demo=false, mode='any', picks=[], layer='both', chosen=null;
  const resetMap=()=>{layer='both';chosen=null;};
  const opts=(items,active,label)=>items.map(v=>'<option value="'+esc(String(v))+'"'+(v===active?' selected':'')+'>'+esc(String(label(v)))+'</option>').join('');
  const labelMetric=(label,value)=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';
  const yds=x=>!Number.isFinite(x)?'—':Math.round(x*(unit==='m'?.9144:1))+' '+unit;
  function paint() {
    const listOpen=root.querySelector('.hr-history')?.open;
    const playing=holeInfo(hole,tee);
    const trials=demo ? exampleTrials(hole,tee) : teeTrials(entries,hole,tee);
    const headToHead=mode==='driver-wood';
    const groups=headToHead ? compareDriverThreeWood(trials,hole) : compareTeeClubs(trials,hole);
    if(!headToHead){
      if(!picks[0] || !groups.some(g=>g.id===picks[0])) picks[0]=groups[0]?.id;
      if(!picks[1] || !groups.some(g=>g.id===picks[1]&&g.id!==picks[0])) picks[1]=groups.find(g=>g.id!==picks[0])?.id;
    }
    const selected=headToHead ? groups : picks.map(id=>groups.find(g=>g.id===id)).filter(Boolean);
    const unavailableExample=headToHead && demo && !selected.some(c=>c.count);
    const block=selected.map((c,i)=>{
      const chooser=headToHead ? '<h3><i aria-hidden="true"></i>'+esc(c.label)+'</h3>' :
        '<label for="hr-club-'+i+'"><i aria-hidden="true"></i>Club '+(i+1)+'</label>'+
        '<select id="hr-club-'+i+'" data-field="club-'+i+'">'+opts(groups.filter(g=>g.id!==picks[1-i]).map(g=>g.id),c.id,id=>groups.find(g=>g.id===id).label)+'</select>';
      const missing=c.count-c.measured.length;
      return '<div class="hr-club hr-color-'+i+'">'+chooser+
        '<p class="hr-count">'+describeCount(c.count,'scored hole')+' · '+(demo?c.measured.length+' plotted':c.measured.length+' GPS '+(c.measured.length===1?'finish':'finishes'))+'</p>'+
        (headToHead && !demo && missing?'<p class="hr-no-fix">'+missing+' not plotted</p>':'')+'<dl>'+
        labelMetric('Avg. score',c.count?c.score.toFixed(1):'—')+labelMetric('Tee penalties',c.count?c.penalties+'/'+c.count:'—')+
        labelMetric('Typical leave',yds(c.remaining))+'</dl></div>';
    }).join('');
    const noTaggedPlays=!selected.length && !demo && scoredPlays(entries,hole,tee).length>0;
    const emptyTitle=noTaggedPlays?'No confirmed tee clubs in your latest scored plays':'No tee shots to compare yet';
    const modeButton=(value,label)=>'<button type="button" data-hr="mode" data-value="'+value+'" aria-pressed="'+(value===mode)+'">'+label+'</button>';
    const map=()=>isPilotHole(hole)?interactiveReplayMap(hole,tee,selected,demo,layer,chosen,listOpen,yds):replayMap(hole,selected,demo);
    const decision=headToHead ? '<section class="hr-headtohead" aria-labelledby="hr-headtohead-title"><header>'+
      '<p>Hole '+hole+' · '+esc(teeName(tee))+' tees</p><h2 id="hr-headtohead-title">Driver vs. 3-wood</h2></header>'+
      (unavailableExample?'<p class="hr-example-unavailable">This Driver vs. 3-wood example uses a par 4 or 5. Choose another hole or return to your rounds.</p>':
        '<div class="hr-compare">'+block+'</div>'+
        '<section class="hr-insight"><h3>What this sample says</h3><p>'+esc(driverThreeWoodInsight(...selected))+'</p></section>'+
        '<p class="hr-note">'+(demo?'The scores and finishes in this example are made up.':
          'From your last 20 scored plays of this hole on these tees. Only confirmed tee clubs in saved course rounds count. Tee penalties show plays with a penalty off the tee.')+
        (demo?' Typical leave is the median distance from the example finishes to the middle of the green.':
          ' Typical leave is the median distance from verified GPS finishes to the middle of the green.')+' A dash means no data.'+
        (!demo&&!selected.some(c=>c.measured.length)?' There are no verified GPS finishes to plot for these clubs yet.':'')+'</p>')+
      '</section>'+(selected.some(c=>c.measured.length)?map():'') : '';
    root.innerHTML='<div class="page hr-page">'+bar+'<header class="band hr-band"><div class="band-top"><h1 class="serif">Play it again</h1></div>'+
      '<p class="band-sub hr-sub">Compare what happens with each club off the tee.</p>'+
      '<div class="seg seg-band hr-modes" role="group" aria-label="Choose comparison">'+modeButton('any','Choose clubs')+modeButton('driver-wood','Driver vs. 3-wood')+'</div></header>'+
      '<div class="page-body hr-body">'+
      '<div class="hr-filters"><label for="hr-hole">Hole<select id="hr-hole" data-field="hole">'+opts(HOLE_NUMBERS,hole,n=>'Hole '+n)+'</select></label>'+
      '<label for="hr-tee">Tees<select id="hr-tee" data-field="tee">'+opts(TEE_COLORS,tee,t=>teeName(t))+'</select></label></div>'+
      '<div class="hr-context"><span>Par '+(playing?.par ?? '—')+'</span>'+
      (selected.length||demo||headToHead?'<button class="link" type="button" data-hr="example">'+
      (demo?'Back to my rounds':'See an example')+'</button>':'')+'</div>'+
      (demo?'<p class="hr-demo"><b>Example only.</b> These fictional shots are not part of your stats.</p>':'')+
      (headToHead?decision:selected.length?'<div class="hr-compare">'+block+'</div>'+map()+
        '<section class="hr-insight"><h2>What this sample says</h2><p>'+esc(selected.length===1?
          'One club recorded so far. Track a round with a second tee club to compare the two here.':compareMessage(...selected))+'</p></section>'+'<p class="hr-note">'+(demo?'Typical leave is the median distance to the middle of the green in this example.':
        'From your last 20 scored plays of this hole on these tees, counting saved course rounds and confirmed tee clubs. Typical leave is the median distance to the middle of the green from plotted GPS positions. Results reflect the whole hole, not just the tee shot.')+'</p>' :
        '<section class="hr-empty"><h2>'+emptyTitle+'</h2><p>Track a scored hole on the course to compare tee clubs — or preview an example below.</p>'+
        '<button class="btn btn-main" type="button" data-hr="example">Try the example</button></section>')+'</div></div>';
  }
  paint();
  // Delegated handlers do not follow the user to other app pages.
  root.onclick=e=>{
    const b=e.target.closest('[data-hr]'), action=b?.dataset.hr, value=b?.dataset.value;
    if(action==='stats') go('stats');
    else if(action==='home') go('home');
    else if(action==='mode' && ['any','driver-wood'].includes(value)){
      mode=value; resetMap(); paint();
      root.querySelector('[data-hr="mode"][data-value="'+value+'"]')?.focus({preventScroll:true});
    } else if(action==='example'){
      demo=!demo; picks=[]; resetMap(); paint();
      root.querySelector('.hr-context [data-hr=example], .hr-empty [data-hr=example]')?.focus({preventScroll:true});
    } else if(action==='hole' && ['1','2','3'].includes(value)){
      hole=Number(value); picks=[]; resetMap(); paint();
      root.querySelector('[data-hr="hole"][data-value="'+value+'"]')?.focus({preventScroll:true});
    } else if(action==='layer' && ['both','0','1'].includes(value)){
      layer=value; chosen=null; paint();
      root.querySelector('[data-hr="layer"][data-value="'+value+'"]')?.focus({preventScroll:true});
    } else if(action==='finish' && /^[01]:[0-9]+$/.test(value || '')){
      const from=b.dataset.focus==='list'?'list':'map';
      // Adjacent finishes can overlap their enlarged tap targets. Resolve a
      // pointer tap to the nearest visible dot, not the topmost hit target.
      // Keyboard/list activation still uses the record activated directly.
      let finish=value;
      if(from==='map' && e.detail>0 && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)){
        let nearest=Infinity;
        for(const pin of root.querySelectorAll('.hr-stage .hr-point')){
          const box=pin.getBoundingClientRect();
          const distance=Math.hypot(box.left+box.width/2-e.clientX,box.top+box.height/2-e.clientY);
          if(distance<nearest && /^[01]:[0-9]+$/.test(pin.dataset.value || '')){nearest=distance;finish=pin.dataset.value;}
        }
      }
      chosen=chosen===finish?null:finish; paint();
      root.querySelector('[data-focus="'+from+'"][data-value="'+finish+'"]')?.focus({preventScroll:true});
    }
  };
  root.onchange=e=>{
    const field=e.target.dataset.field, value=e.target.value;
    if(field==='hole'){hole=Number(value);picks=[];}
    else if(field==='tee'){tee=value;picks=[];}
    else if(/^club-[01]$/.test(field||'')) picks[Number(field.at(-1))]=value;
    else return;
    resetMap(); paint();
    root.querySelector('[data-field="'+field+'"]')?.focus({preventScroll:true});
  };
}
