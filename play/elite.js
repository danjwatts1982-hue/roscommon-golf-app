import {icon,esc,dayText} from './ui.js?v=ux-r451281r1';
const pages = {
 complete:['Round complete','rounds',()=>import('./elite-complete.js?v=ux-r451281r1')],
 replay:['Round replay','shots',()=>import('./elite-map.js?v=ux-r451281r1')],
 gain:['Gain Zone','gps',()=>import('./elite-map.js?v=ux-r451281r1')],
 club:['Club profile','bag',()=>import('./elite-club.js?v=ux-r451281r1')]
};
export const steps=Object.keys(pages);
const encode=encodeURIComponent;
function decode(value){try{return decodeURIComponent(value||'')}catch{return ''}}
export function eliteRoute(screen,options={},demo=false){
 return ['elite',demo?'demo':'player',screen,options.hole|| (demo?4:1),encode(options.club||'7i'),encode(options.id||'')].join('/').replace(/\/$/,'')
}
const demoStore={
 getItem:key=>localStorage.getItem('elite.sample.'+key),
 setItem:(key,v)=>localStorage.setItem('elite.sample.'+key,v),
 removeItem:key=>localStorage.removeItem('elite.sample.'+key)
};
let leave=null;
export function clearElite(){leave?.();leave=null}
export function renderElite(root,parts,base){
 clearElite();
 const demo=base.standalone||parts[1]==='demo';
 // 45.12.60: Path to scratch and the Weekly report became one page, Improve.
 if(!demo&&['path','week'].includes(parts[2])){base.navigate('improve',{replace:true});return}
 const screen=demo&&parts[2]==='baglist'?'baglist':parts[2]==='menu'?'menu':steps.includes(parts[2])?parts[2]:'complete';
 let hole=Math.max(1,Math.min(18,parseInt(parts[3],10)||(demo?4:1)));
 const club=decode(parts[4])||'7i',id=decode(parts[5]);
 const entries=demo?[]:base.entries.filter(e=>e.finishedAt).sort((a,b)=>Date.parse(a.finishedAt)-Date.parse(b.finishedAt));
 // A replay always targets a saved card. A missing, malformed or deleted
 // target must never turn into a shortcut to the most recent card.
 const targeted=parts.length>5||screen==='replay';
 const entry=targeted?entries.find(e=>e.id===id):entries.at(-1);
 if(!demo&&targeted&&(!entry||parts.length!==6||String(hole)!==parts[3])){
  base.navigate('rounds',{replace:true});return
 }
 if(screen==='gain'&&!demo){base.navigate('stats/gain-zone/'+hole,{replace:true});return}
 const controller=new AbortController();
 const {signal}=controller;
 let cleanup;
 leave=()=>{controller.abort();if(typeof cleanup==='function')cleanup()};
 const go=(target,options={})=>{
  if(signal.aborted)return;
  // 45.12.55: one Gain Zone, in Stats. The sample tour keeps its own.
  if(target==='gain'&&!demo){base.navigate('stats/gain-zone/'+(options.hole||hole));return}
  if(steps.includes(target)||target==='menu'||demo&&target==='baglist'){
   base.navigate(eliteRoute(target,{hole,club,id:entry?.id,...options},demo));
  }else base.navigate(target);
 };
 const classic=()=>demo?go('menu'):go(entry?'round/'+encode(entry.id)+'?reviewHole='+hole:'rounds');
 const back=()=>base.back(screen);
 const ctx={...base,rememberHole:n=>{hole=n;base.rememberHole?.(n)},setTitle:t=>{if(!signal.aborted)root.querySelector('h1').textContent=t},screen,hole,club,demo,entries,entry,storage:demo?demoStore:base.storage,unit:demo?'yd':base.unit,signal,go,classic,back};
 const title=screen==='baglist'?'Sample bag':screen==='menu'?'Roscommon · Review':pages[screen][0];
 root.dataset.page='elite';
 root.innerHTML='<div class="elite"><header class="e-head"><button type="button" aria-label="Back" data-back>'+icon('left')+'</button><h1 tabindex="-1">'+esc(title)+'</h1><button class="e-menu" type="button" data-menu>'+ (screen==='menu'?'Exit':demo?'Demo':'Elite')+' '+icon(screen==='menu'?'exit':'grid')+'</button></header><div class="e-body"></div></div>';
 root.scrollTop=0;
 const body=root.querySelector('.e-body');
 root.querySelector('[data-back]').onclick=back;
 root.querySelector('[data-menu]').onclick=()=>screen==='menu'?base.navigate('home'):go('menu');
 if(screen==='menu'){
  body.innerHTML='<p class="e-muted">'+(demo?'Sample round · Roscommon Golf Club.':entry?esc(dayText(entry.finishedAt,true))+' · Hole '+hole:'Your saved rounds on this device.')+'</p><div class="e-card e-links">'+steps.map(key=>'<button data-screen="'+key+'">'+icon(pages[key][1])+pages[key][0]+icon('right')+'</button>').join('')+'</div>'+
    (demo?'':'<button class="e-secondary" data-classic>View scorecard &amp; edit round</button>');
  body.onclick=e=>{
   const b=e.target.closest('button');
   if(b?.dataset.screen)go(demo&&b.dataset.screen==='club'?'baglist':b.dataset.screen);
   if(b?.hasAttribute('data-classic'))classic();
  };
  return;
 }
 if(!entry&&!demo&&['complete','replay','gain'].includes(screen)){
  body.innerHTML='<h2>'+(id?'Round unavailable':'No saved rounds yet')+'</h2><p>Save a round to review it here. Track shots to see their positions on the map.</p><button class="e-primary" data-sample>Explore a sample round</button><button class="e-secondary" data-rounds>My rounds</button>';
  body.querySelector('[data-sample]').onclick=()=>base.navigate(eliteRoute(screen,{hole,club},true));
  body.querySelector('[data-rounds]').onclick=()=>go('rounds');return;
 }
 body.innerHTML='<p class="e-muted" role="status">Loading '+esc(title)+'…</p>';
 pages[screen==='baglist'?'club':screen][2]().then(module=>{
  if(signal.aborted)return;
  body.replaceChildren();
  cleanup=module.render(body,ctx);
 }).catch(err=>{
  if(signal.aborted)return;
  console.error(err);
  body.innerHTML='<h2>Couldn’t open this view</h2><p>Check your connection and try again.</p><button class="e-secondary">Retry</button>';
  body.querySelector('button').onclick=()=>renderElite(root,parts,base)
 });
}
