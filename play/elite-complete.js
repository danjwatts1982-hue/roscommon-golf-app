// The demo card is local to this screen. Never add it to the player's round book.
import {roundFacts} from './facts.js?v=ux-r451290r1';
import {teeText} from './round-card.js?v=ux-r451290r1';
import {esc,dayText,ordinal,plural,scoreName,toPar,icon} from './ui.js?v=ux-r451290r1';
import {shotLineFor} from './story-facts.js?v=ux-r451290r1';

import {demoCard} from './elite-sample.js?v=ux-r451290r1';

const relativeScore = h => h.gross == null || h.par == null ? null : h.gross-h.par;
const numeric = n => n>0?'+'+n:n<0?'−'+Math.abs(n):'–';
const fraction = stat => stat.of ? stat.hit+'/'+stat.of : '—';

function counts(holes) {
  const scores = Object.values(holes).map(relativeScore).filter(v=>v!=null);
  const groups = [
    [v=>v<-1, 'eagle or better','eagles or better','ec-eagle'],
    [v=>v===-1,'birdie','birdies','ec-birdie'],
    [v=>v===0,'par','pars',''],
    [v=>v===1,'bogey','bogeys','ec-bogey'],
    [v=>v>1,'double or worse','doubles or worse','ec-double']
  ];
  return groups.map(([test,one,many,color])=>{
    const n=scores.filter(test).length;
    return n ? '<span>'+(color?'<i class="ec-key '+color+'" aria-hidden="true"></i>':'')+plural(n,one,many)+'</span>' : '';
  }).join('');
}

const styles = `
.elite .ec-hero{position:relative;isolation:isolate;margin:-14px -16px 0;padding:19px 20px 21px;color:#fff;overflow:hidden;background:#0b2117}
.elite .ec-hero::before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(6,23,15,.8),transparent 90%),linear-gradient(0deg,#0b1713,transparent 58%,rgba(0,0,0,.54)),var(--ec-cover) center 46%/cover}
.elite .ec-hero .e-row{gap:4px;flex-wrap:wrap}
.elite .ec-hero .ic{width:18px;height:18px;vertical-align:-3px}
.elite .ec-hero .ec-saved{font-size:15px;color:#f8dfab;font-weight:700}
.elite .ec-total{display:flex;align-items:baseline;gap:12px;font-size:72px;font-weight:760;letter-spacing:-.04em;line-height:1;margin:7px 0}
.elite .ec-total span{font-size:26px;letter-spacing:0;color:#ffdd91}
.elite .ec-stamp{font-size:15px;font-weight:600;line-height:1.35}
.elite .ec-card{padding:14px clamp(8px,3vw,16px)}
.elite .ec-nine{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));align-items:end;margin:5px -2px 0}
.elite .ec-nine .ec-hole{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:4px 0;min-height:48px;color:var(--ink2);font-size:14px;font-weight:600;border:0;border-radius:8px;line-height:1.15}
.elite .ec-nine b{display:grid;place-items:center;min-height:26px;min-width:0;padding:0 1px;font-size:15px;line-height:1.15;color:var(--ink)}
.elite .ec-hole b{background:var(--line);border-radius:6px;max-width:30px;width:calc(100% - 2px);aspect-ratio:1;min-height:0}
.elite .ec-hole b.ec-blank{background:none;color:var(--ink2)}
/* 45.12.53: the scorecard's own marks (shell.css .gm): red circle birdie, blue box bogey, orange double box. */
.elite :is(.ec-hole b,.ec-key).ec-eagle{border-radius:50%;background:var(--sc-eagle-bg,#f5c84c24);color:var(--sc-eagle-ink,#fff5d6);border:4.5px double var(--sc-eagle,#f5c84c)}
.elite :is(.ec-hole b,.ec-key).ec-birdie{border-radius:50%;background:var(--sc-birdie-bg,#e53935);color:var(--sc-birdie-ink,#fff)}
.elite :is(.ec-hole b,.ec-key).ec-bogey{background:var(--sc-bogey-bg,#5b9cf61f);color:var(--sc-bogey-ink,#f3f0e6);border:1.5px solid var(--sc-bogey,#5b9cf6)}
.elite :is(.ec-hole b,.ec-key).ec-double{background:var(--sc-double-bg,#e07a4f24);color:var(--sc-double-ink,#ffe3d4);border:4.5px double var(--sc-double,#e07a4f)}
.elite .ec-key{display:inline-block;width:14px;height:14px;margin-right:6px;border-radius:4px;vertical-align:-1px;box-sizing:border-box}
.elite .ec-key:is(.ec-eagle,.ec-double){border-width:3px}
.elite .ec-hole b.ec-long{font-size:13px;width:100%}
.elite .ec-hole[aria-pressed=true]{background:color-mix(in srgb,var(--gold) 13%,transparent);box-shadow:inset 0 0 0 1.5px currentColor}
.elite .ec-nine .ec-subtotal{align-self:end;margin-bottom:4px;height:clamp(26px,7vw,30px);font-size:16px}
.elite .ec-count{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px 12px;border-top:1px solid var(--line);padding-top:12px;margin-top:10px;font-size:15px;font-weight:720}
.elite .ec-feature{background:linear-gradient(120deg,color-mix(in srgb,var(--petrol) 8%,var(--raised)),var(--raised))}
.elite .ec-feature h3{margin:5px 0}
.elite .ec-feature p{color:var(--ink2);line-height:1.35}
.elite .ec-review{margin-top:auto;display:flex;flex-direction:column;gap:4px}
.elite .ec-review .ec-link{width:100%;min-height:44px;text-decoration:underline;text-underline-offset:3px;color:var(--ink);font-weight:650}
.elite .ec-review .ic{width:20px;height:20px}
@media (max-width:350px){.elite .ec-nine b{font-size:14px}.elite .ec-count{font-size:14px;column-gap:5px}}
`;

function nine(rf, side, index) {
  const section=rf[side];
  const cells=section.holes.map(n=>{
    const f=rf.holes[n], v=relativeScore(f);
    const word = f.pickedUp ? 'Picked up' : f.gross==null ? 'No score' : plural(f.gross,'stroke')+(v==null?'':', '+scoreName(f.gross,f.par));
    const label = v!=null ? numeric(v) : f.pickedUp ? 'P' : f.gross ?? '·';
    const color = v==null ? 'ec-blank' : v<-1 ? 'ec-eagle' : v===-1 ? 'ec-birdie' : v===1 ? 'ec-bogey' : v>1 ? 'ec-double' : '';
    return '<button type="button" class="ec-hole" data-ec-hole="'+n+'" aria-label="Hole '+n+', '+esc(word)+'" aria-pressed="'+(index===n)+'">'+n+
      '<b class="'+color+(String(label).length>2?' ec-long':'')+'">'+label+'</b></button>';
  }).join('');
  const total=section.scored===9 ? section.gross : '–';
  return '<div class="ec-nine">'+cells+'<b class="ec-subtotal" aria-label="'+(side==='out'?'Front':'Back')+' nine '+(section.scored===9 ? total : 'incomplete')+'">'+total+'</b></div>';
}

function replayable(ctx, h) {
  return ctx.demo ? h.shots.length>0 : h.shots.some(s => s.yards!=null);
}

function feature(ctx, rf, n, best) {
  const f=rf.holes[n], v=relativeScore(f);
  const title=v==null?'Hole '+n:scoreName(f.gross,f.par)+' on the '+ordinal(n);
  const info=['Par '+(f.par??'—'),f.gross==null?(f.pickedUp?'Picked up':'No score recorded'):plural(f.gross,'stroke')];
  const line=ctx.demo ? (f.shots[0].name+' '+f.shots[0].dist+' to '+f.shots[0].lie.toLowerCase()+' · '+plural(f.putts,'putt')) : shotLineFor(rf,n,{unit:ctx.unit});
  if (!line && f.putts!=null) info.push(plural(f.putts,'putt'));
  const detail=ctx.demo && n===4
    ? 'A 7-iron lay-up left 114 yd. You hit your wedge to 7 ft and made the putt.'
    : ctx.demo ? 'Par '+f.par+' · '+line : info.join(' · ')+(line ? '. '+line : '');
  return '<div class="e-kicker e-gold">'+(rf.scored>1&&n===best?'Round highlight':'Hole details')+'</div><h3>'+esc(title)+'</h3><p>'+esc(detail)+'</p>';
}

export function render(root,ctx) {
  if(!ctx.demo&&!ctx.entry?.state){
    root.innerHTML='<div class="e-card">Choose a saved round to review.</div><button class="e-primary">My rounds</button>';
    root.querySelector('button').onclick=()=>ctx.go('rounds');
    return;
  }
  const f=ctx.demo?demoCard():roundFacts(ctx.entry,'h18',ctx.clubTotal);
  const scored=Object.values(f.holes).filter(h=>h.gross!=null);
  const tracked=scored.filter(h=>replayable(ctx,h));
  // Prefer a scored hole with a real route so Replay never invents shot positions.
  const best=(tracked.length?tracked:scored).sort((a,b)=>
    (relativeScore(a)??100)-(relativeScore(b)??100)||(b.sg??-Infinity)-(a.sg??-Infinity)||a.number-b.number)[0]?.number;
  let n=ctx.demo?ctx.hole:best||f.order?.[0]||1;
  const date=ctx.demo?'Sun 14 Jun':dayText(f.date);
  const holes=f.complete?'18 holes':plural(f.scored,'hole')+' scored'+(f.pickedUp?' · '+f.pickedUp+' picked up':'');
  const metrics=[[fraction(f.fairways),'Fairways'],[fraction(f.greens),'Greens'],[f.putts??'—',f.puttHoles && f.puttHoles<f.scored?'Putts ('+plural(f.puttHoles,'hole')+')':'Putts']];

  const first = !ctx.demo && ctx.entries.length === 1;
  const puttHoles = scored.filter(h => Number.isInteger(h.putts));
  const three = puttHoles.filter(h => h.putts >= 3).length;
  const planLink = '<button class="e-secondary" data-baseline>What to work on</button>';
  const puttingLine = puttHoles.length
    ? 'Three putts or more on ' + three + ' of ' + plural(puttHoles.length,'hole') + ' with putts recorded.'
    : 'Record putts next time to see your putting baseline.';
  const baseline = first
    ? '<section class="e-card"><h3>Your first-round baseline</h3><p>' + puttingLine + '</p>' + planLink + '</section>'
    : !ctx.demo && ctx.entries.at(-1)?.id===ctx.entry.id && f.sg?.holes >= 9 ? planLink : '';
  const totals=counts(f.holes);
  const single=f.scored===1 && !f.pickedUp && !Object.values(f.holes).some(h=>h.number!==n&&h.shots.length);
  root.innerHTML='<style>'+styles+'</style>'+
    '<div class="ec-hero"><div class="e-row"><b>Roscommon Golf Club</b><span class="ec-saved">'+(ctx.demo?'Sample':icon('check')+' Saved')+'</span></div>'+
      '<div class="ec-total">'+(f.total??'—')+(f.toPar==null?'':'<span>'+toPar(f.toPar)+'</span>')+'</div>'+
      '<div class="ec-stamp">'+esc([date,teeText(f.state),holes].join(' · '))+'</div></div>'+
    (metrics.every(([val])=>val==='—')?'':'<div class="e-metrics">'+metrics.map(([val,name])=>'<div><b>'+val+'</b><small>'+name+'</small></div>').join('')+'</div>')+
    (single?'':'<div class="e-card ec-card"><div class="e-row"><h3>Score to par</h3><small class="e-muted">Tap a hole</small></div>'+
      nine(f,'out',n)+nine(f,'in',n)+(totals?'<div class="ec-count">'+totals+'</div>':'')+'</div>')+
    baseline+'<div class="e-card ec-feature" aria-live="polite"></div><div class="ec-review"><button class="e-primary" data-ec-replay></button>'+
      (ctx.demo?'':'<button class="ec-link" data-ec-classic>Full scorecard &amp; round story</button>')+'</div>';

  const action=root.querySelector('[data-ec-replay]');
  function selectHole(hole){
    n=hole;
    // Keep Edit and the review menu on the highlighted hole, even when
    // this summary was reached from a replay of a different hole.
    if(!ctx.demo)ctx.rememberHole?.(n);
    root.querySelectorAll('[data-ec-hole]').forEach(x=>x.setAttribute('aria-pressed',String(Number(x.dataset.ecHole)===n)));
    const cover=new URL('../covers/hole-'+String(n).padStart(2,'0')+'.webp',import.meta.url).href;
    root.querySelector('.ec-hero').style.setProperty('--ec-cover','url("'+cover+'")');
    root.querySelector('.ec-feature').innerHTML=feature(ctx,f,n,best);
    action.innerHTML=(replayable(ctx,f.holes[n])?'Replay Hole '+n:'Review scorecard')+' '+icon('arrowRight');
    const classic=root.querySelector('[data-ec-classic]');
    if(classic)classic.hidden=!replayable(ctx,f.holes[n]);
  }
  selectHole(n);
  root.onclick=e=>{
    const b=e.target.closest('button');
    if(!b||!root.contains(b))return;
    if(b.hasAttribute('data-baseline')){ctx.go('improve');return;}
    if(b.dataset.ecHole){
      selectHole(Number(b.dataset.ecHole));
      if(ctx.standalone)ctx.rememberHole?.(n);
    }else if(b===action && replayable(ctx,f.holes[n])){
      ctx.go('replay',{hole:n});

    }else if(b===action||b.hasAttribute('data-ec-classic'))ctx.classic();
  };
}
