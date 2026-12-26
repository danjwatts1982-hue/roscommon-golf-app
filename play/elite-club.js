// Saved course data only. Share the Bag's confirmation and full-swing filters.
import {clubPatterns, distanceExclusionKey} from './iron-pattern-data.js?v=ux-r451317r1';
import {roundFacts} from './facts.js?v=ux-r451317r1';
import {onGreen,distanceYards} from './map.js?v=ux-r451317r1';
import {shotFinish} from './round.js?v=ux-r451317r1';
import {esc,icon,plural,yardsIn} from './ui.js?v=ux-r451317r1';
import {demoCard} from './elite-sample.js?v=ux-r451317r1';

// A fictional practice history, kept separate from the selected round.
// The original 7-iron sample has 25 approaches and five lay-ups in its last 30.
function sampleShots() {
  const finishes = [[107,104],[130,81],[142,133],[161,143],[169,101],[192,115],[215,93],[200,75],[189,148],[174,62],[112,131],[136,54],[156,86],[211,130],[124,113],[63,105],[70,60],[39,127],[262,120],[280,92],[242,68],[267,52],[258,157],[235,169],[289,144]];
  const distance = [170,166,172,184,167,158,183,172,176,168,173,174,175,169,185,162,165,181,178,177,163,187,171,174,177,153,180,175,173,173];
  const order = [0,1,15,2,null,16,3,18,4,5,null,19,6,7,17,8,null,20,9,null,10,21,11,12,22,13,23,14,24,null];
  const first = [[169,-14,-2],[164,17,-8],[158,21,-14],[180,8,7],[176,1,2],[169,-2,-4],[159,-15,-13],[161,-10,-9],[178,2,6],[181,16,7]];
  return first.map(([total,side,depth])=>({total,side,depth,hit:Math.abs(side)<11})).concat(order.map((k,i)=>{
    const total = distance[i];
    if(k===null) return {total};
    const [x,y] = finishes[k];
    return {total, hit:k<15, side:(x-161)/5, depth:(108-y)/5};
  }));
}

const sampleBag = {
  'Driver':250,'3-wood':218,'4-iron':204,'5-iron':190,'6-iron':183,'7-iron':173,
  '8-iron':156,'9-iron':140,'Pitching wedge':122,'Wedge':100,'Sand wedge':74
};
function sampleProfile(ctx) {
  const name=Object.hasOwn(sampleBag,ctx.club)?ctx.club:'7-iron';
  const hole=demoCard().holes[ctx.hole];
  const index=hole?.shots.findIndex(s=>s.name===name)??-1;
  const shot=hole?.shots[index];
  const tee=name==='Driver'||name.endsWith('-wood');
  const context=shot?'<div class="e-row ec-context"><b class="e-gold">Hole '+hole.number+' · Shot '+(index+1)+'</b><span>'+esc(shot.dist)+' · '+esc(shot.role==='layup'?'Lay-up':shot.lie)+'</span></div>':'';
  const centre=sampleBag[name];
  if(name==='7-iron')return {name,context,tee,history:sampleShots()};
  // The target width and scatter scale independently, so each club has a
  // repeatable, distinct distribution when switching periods or reopening.
  const width=tee?17:13, length=tee?Infinity:14;
  const history=Array.from({length:40},(_,i)=>{
    const phase=i*2.39996+centre, radius=Math.sqrt(((i*17+centre)%41+1)/41);
    const side=radius*Math.cos(phase)*(7+centre*.1)+((centre%9)-4);
    const depth=radius*Math.sin(phase)*(5+centre*.053);
    const total=Math.round(centre+depth);
    if(!tee && centre>130 && (i+centre)%8===0)return {total};
    return {total,side,depth,hit:(side/width)**2+(depth/length)**2<=1};
  });
  return {name,context,tee,history,width,length};
}

function choices(ctx) {
  const refs = (ctx.references || []).filter(r=>r.group!=='Putters' && r.enabled!==false);
  const isMatch = (ref,name)=>[ref.name,ref.label,...(ref.aliases || [])].some(v=>v && v.toLowerCase()===name.toLowerCase());
  const selected = ctx.club && refs.find(r=>isMatch(r,ctx.club));
  if(ctx.club && !selected)refs.unshift({name:ctx.club});
  const name = selected?.name || ctx.club || refs[0]?.name;
  const options = refs.map(r=>{
    const label=(r.label || r.name).replace(/^(\d+)i$/i,'$1-iron').replace(/^(\d+)w$/i,'$1-wood').replace(/^(\d+)h$/i,'$1-hybrid');
    return '<option value="'+esc(r.name)+'"'+(name===r.name?' selected':'')+'>'+esc(label)+'</option>';
  });
  const html = ctx.demo || !options.length ? '' : '<label class="e-row ec-switch"><b>Club</b><select aria-label="View club">'+options.join('')+'</select></label>';
  return {html,ref:selected || refs[0]};
}

function courseShots(ctx,ref) {
  const club = ref?.name;
  if (!club || !ctx.entries.length) return [];
  const rounds = ctx.entries.filter(e=>e.finishedAt && e.source==='course')
    .sort((a,b)=>Date.parse(a.finishedAt)-Date.parse(b.finishedAt))
    .map(e=>roundFacts(e,'h18',ctx.clubTotal));
  // Classify over the same saved history as My bag, before slicing by
  // shot count. A single round can lack enough evidence to spot an outlier.
  const [model] = clubPatterns(rounds,[ref],ctx.fullShot);
  const lookup = new Map(model.points.map(p=>[distanceExclusionKey(p),p]));
  const result = [];
  for (const r of rounds) {
    // Preserve playing order for starts other than the first hole.
    for (const n of r.order) {
      const h = r.state.holes[n], shots = h?.shots || [];
      shots.forEach((s,i)=>{
        const p = lookup.get(distanceExclusionKey({id:s.id,roundId:r.id,hole:n}));
        if (!p) return;
        const end = shotFinish(s,shots[i+1],h.puttStart);
        const point = {total:p.total,normal:p.normal,side:p.side,forward:p.forward,excluded:p.excluded};
        // Default pins, superseded aims and unrecorded aims cannot establish
        // intent. An aim outside the green doesn't count as a missed green.
        if (p.hasAim && ['chosen','accepted'].includes(s.aimSource) && onGreen(n,s.aim) && Number.isFinite(p.aimSide)) {
          const aim = distanceYards(n,s.pos,s.aim), miss = distanceYards(n,end,s.aim);
          // Project onto the saved aim line by the law of cosines.
          point.depth = (p.total*p.total - aim*aim - miss*miss)/(2*aim);
          point.side = p.aimSide;
          point.hit = onGreen(n,end);
        }
        result.push(point);
      });
    }
  }
  return result;
}

function percentile(sorted,q) {
  const pos=(sorted.length-1)*q, j=Math.floor(pos);
  return sorted[j]+(sorted[Math.ceil(pos)]-sorted[j])*(pos-j);
}

function pattern(points,approach,unit,sample) {
  const misses = approach ? points.filter(p=>!p.hit) : points;
  const left=misses.filter(p=>p.side<0).length, right=misses.filter(p=>p.side>0).length;
  const spread = points.reduce((m,p)=>Math.max(m,Math.abs(p.side),Math.abs(p.depth)*1.8),sample?28:10);
  const scale = 136/spread;
  const width=sample?.width*scale, length=sample?.length*scale;
  const area=sample?.tee
    ? '<rect x="'+(161-width)+'" y="21" width="'+(2*width)+'" height="174" rx="3"/>'
    : sample?'<ellipse cx="161" cy="108" rx="'+(width||86)+'" ry="'+(length||76)+'"/>':'';
  const colour = hit=>hit===false?'var(--rust)':'var(--petrol)';
  const marks = points.map(p=>{
    const x=(161+p.side*scale).toFixed(2), y=(108-p.depth*scale).toFixed(2);
    return '<g transform="translate('+x+' '+y+')"><circle r="5.6" fill="'+colour(p.hit)+'" stroke="var(--paper)" stroke-width="1.7"/>'+
      (p.hit===false?'<path d="M-2.1 -2.1L2.1 2.1M-2.1 2.1L2.1 -2.1" stroke="var(--paper)" stroke-width="1.55"/>':'')+'</g>';
  }).join('');
  const yardage = yardsIn(40/scale,unit);
  return '<svg class="ec-plot" viewBox="0 0 322 220" role="img" aria-label="'+
    (approach?'Misses relative to target':'Finishes relative to the line to green centre')+', '+left+' left, '+right+' right. Outer ring about '+yardage+' '+unit+'.">'+
    '<g fill="#52996b" fill-opacity=".23" stroke="#799e82" stroke-dasharray="4 5">'+area+'</g>'+
    '<g fill="none" stroke="var(--ink2)" opacity=".42"><path d="M161 21V195M11 108H311" stroke-dasharray="3 4"/><circle cx="161" cy="108" r="20"/><circle cx="161" cy="108" r="40"/></g>'+
    '<circle cx="161" cy="108" r="4" fill="var(--ink)"/>'+marks+
    '<g font-size="16" text-anchor="middle" font-weight="650" fill="var(--ink2)"><text x="161" y="16">Long</text><text x="161" y="214">Short</text>'+
    '<g fill="'+(approach?'var(--rust)':'var(--petrol)')+'"><text x="40" y="205">'+left+' left</text><text x="282" y="205">'+right+' right</text></g></g></svg>';
}

function sampleBagView(root,ctx){
  const round=demoCard(), h=round.holes[ctx.hole];
  const played=h.shots.filter(s=>!s.putt);
  const primary=played.find(s=>s.name===ctx.club)||(h.par===3?played[0]:played[1]||played[0]);
  const rows=[];
  for(const name of Object.keys(sampleBag)){
    const uses=Object.values(round.holes).filter(h=>h.shots.some(s=>s.name===name));
    if(!uses.length)continue;
    const here=uses.includes(h), hole=here?h.number:uses.at(-1).number;
    const distances=sampleProfile({hole,club:name}).history.slice(-30).map(s=>s.total).sort((a,b)=>a-b);
    const median=Math.round(percentile(distances,.5));
    rows.push({name,hole,median,here});
  }
  rows.sort((a,b)=>Number(b.here)-Number(a.here)||(a.here?played.findIndex(s=>s.name===a.name)-played.findIndex(s=>s.name===b.name):b.median-a.median));
  function renderRows(here){
    return rows.filter(r=>r.here===here).map(({name,hole,median})=>{
      const current=name===primary.name;
      return '<button data-club-name="'+esc(name)+'" data-hole="'+hole+'" class="eb-row'+(current?' eb-current':'')+'">'+
       '<span>'+esc(name)+'<small>'+(here?'Shot '+(played.findIndex(s=>s.name===name)+1)+' · '+esc(played.find(s=>s.name===name).dist):'Last used on Hole '+hole)+'</small></span>'+
       '<span class="eb-dist">'+median+' yd</span>'+icon('right')+'</button>';
    }).join('');
  }
  root.innerHTML=`<style>
  .elite .eb-row{width:100%;display:flex;align-items:center;gap:6px;padding:12px 10px;border-bottom:1px solid var(--line);font-size:1.04em;font-weight:720;text-align:left}
  .elite .eb-row:last-child{border:none}
  .elite .eb-row small{display:block;color:var(--ink2);font-weight:500;margin-top:3px}
  .elite .eb-row .ic{width:18px;height:18px;flex:none}
  .elite .eb-current{border-radius:11px;color:var(--amber-ink);background:color-mix(in srgb,var(--gold) 12%,transparent);box-shadow:inset 0 0 0 1px var(--gold-edge)}
  .elite .eb-dist{margin-left:auto;white-space:nowrap}
  .elite .eb-list{padding:5px}
  </style>`+
  '<p class="e-muted">Distances on the right are median totals from 30 sample swings per club.</p>'+
  '<div class="e-row"><h2>Hole '+h.number+'</h2><small class="e-muted">Median</small></div><div class="e-card eb-list">'+renderRows(true)+'</div>'+
  '<h3>Other clubs used this round</h3><div class="e-card eb-list">'+renderRows(false)+'</div>'+
  '<p class="e-muted">See your '+round.putts+' putts in Round Replay.</p>';
  root.onclick=e=>{
    const row=e.target.closest('[data-club-name]');
    if(row)ctx.go('club',{hole:Number(row.dataset.hole),club:row.dataset.clubName});
  };
}
export function render(root,ctx) {
  if(ctx.demo&&ctx.screen==='baglist')return sampleBagView(root,ctx);
  const unit = ctx.unit==='m'?'m':'yd';
  const {html,ref}=choices(ctx);
  const sample=ctx.demo?sampleProfile(ctx):null;
  if(sample)ctx.setTitle?.(sample.name);
  const all = sample?.history ?? courseShots(ctx,ref);
  function paint(windowSize) {
    const shots = windowSize ? all.slice(-windowSize) : all;
    const values = shots.filter(p=>!p.excluded).map(p=>p.normal??p.total).sort((a,b)=>a-b);
    const distance = q => yardsIn(percentile(values,q),unit);
    const med = values.length ? percentile(values,.5) : shots.length ? percentile(shots.map(p=>p.total).sort((a,b)=>a-b),.5) : 0;
    const approaches = shots.filter(p=>p.hit!==undefined);
    const hits = approaches.filter(p=>p.hit).length;
    const count = approaches.length;
    const other = shots.length-count;
    const heading = sample?.tee?'Tee pattern':count?'Approach pattern':'Shot pattern';
    const plotted = count ? approaches : shots.filter(p=>Number.isFinite(p.side)&&Number.isFinite(p.forward)).map(p=>({...p,depth:p.forward-med}));
    const note = ctx.demo
      ? 'Previous sample shots · × marks a miss.'
      : count ? (other?plural(other,'shot')+' excluded without a saved target on the green.':'Only shots aimed at the green are shown.')
      : 'Compared with your median distance along the line to green centre. Save a target on the green to measure approach accuracy.';
    const tabs = [[10,'Last 10'],[30,'Last 30'],[0,'All shots']].map(([n,label])=>
      '<button type="button" aria-pressed="'+(windowSize===n)+'" data-ec-range="'+n+'">'+label+'</button>').join('');
    root.innerHTML = `<style>
.elite .ec-switch select{color:var(--ink);background:var(--raised);font:inherit;min-height:44px;max-width:76%;border-radius:11px;padding-inline:12px;border:1px solid var(--line)}
.elite .ec-plot{display:block;width:100%;height:auto;max-height:214px;margin:5px auto}
.elite .ec-heading{gap:4px;flex-wrap:wrap}
.elite .ec-distance{background:linear-gradient(125deg,color-mix(in srgb,var(--petrol) 10%,var(--raised)),var(--raised) 82%)}
.elite .ec-distance .e-big{margin:4px 0 0;line-height:1.04}
.elite .ec-context{flex-wrap:wrap;padding-bottom:10px;margin-bottom:12px;border-bottom:1px solid var(--line);font-size:.94em}
.elite .ec-figures{flex-wrap:wrap;align-items:flex-start}
.elite .ec-range b{display:block;font-size:1.12em;margin-top:8px;line-height:1.25}
.elite .ec-range{max-width:100%}
.elite .ec-distance .e-big small{font-size:19px;letter-spacing:0}
.elite .ec-next{margin-top:auto}
.elite .ec-legend{display:block;margin-top:5px;line-height:1.32}
.elite .ec-detail summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-size:15px;text-decoration:underline;text-underline-offset:3px}
</style>`+html+
      '<div class="e-tabs" role="group" aria-label="Shots to include">'+tabs+'</div>'+
      (shots.length?
      '<section class="e-card ec-distance">'+(sample?.context||'')+
      '<div class="e-row ec-figures"><div><p class="e-muted">Median distance</p><div class="e-big">'+(values.length>=3?distance(.5)+' <small class="e-muted">'+unit+'</small>':'—')+'</div></div>'+
      '<div class="ec-range"><small class="e-muted">'+plural(values.length,'full swing')+'</small>'+
      (values.length>=10?'<b>'+distance(.1)+'–'+distance(.9)+' '+unit+'</b><small class="e-muted">Middle 80%</small>':'<p class="e-muted">'+(values.length<3?plural(3-values.length,'more shot')+' for a median':plural(10-values.length,'more shot')+' for a range')+'</p>')+'</div></div>'+
      (values.length<shots.length?'<p class="e-muted">'+plural(shots.length-values.length,'shot')+' left out of this distance.</p>':'')+'</section>'+
      '<section class="e-card"><div class="e-row ec-heading"><h2>'+heading+'</h2>'+(count?'<b class="e-blue">'+Math.round(100*hits/count)+'% hit</b>':'')+'</div>'+
      (count?'<small class="e-muted ec-legend">'+hits+' of '+count+(sample?.tee?' fairways hit':' finished on the green')+'</small>':'')+
      pattern(plotted,count>0,unit,sample)+
      '<small class="e-muted ec-legend" aria-live="polite">'+note+'</small>'+
      (count?'<details class="ec-detail"><summary>How to read this</summary><small class="e-muted ec-legend">Each dot shows a finish relative to its target. The side counts include misses only. '+(sample?'The shaded '+(sample.tee?'fairway':'green')+' is illustrative. The selected round is separate from this history.'+(other?' '+plural(other,'lay-up')+' excluded from the pattern.':''):'Hit status comes from each hole’s mapped green.')+'</small></details>':'')+'</section>'
      :'<section class="e-card"><h2>No full swings yet</h2><p class="e-muted ec-legend">Confirm this club and mark where the ball finished during a round. Save the round to see distance and accuracy here.</p></section>')+
      (sample?'':'<button type="button" class="e-primary ec-next" data-ec-practice>What to work on '+icon('arrowRight')+'</button>');
  }
  paint(30);
  root.onchange = e=>{
    if(e.target.matches('.ec-switch select'))ctx.go('club',{club:e.target.value});
  };
  root.onclick = e=>{
    const button=e.target.closest('button');
    if (!button || !root.contains(button)) return;
    if(button.hasAttribute('data-ec-practice'))ctx.go('improve');
    else if(button.hasAttribute('data-ec-range')){
      paint(Number(button.dataset.ecRange));
      root.querySelector('[data-ec-range][aria-pressed=true]').focus({preventScroll:true});
    }
  };
}
