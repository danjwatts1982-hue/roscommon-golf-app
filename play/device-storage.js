// Preview entries keep their tee, bag and round book in this document's memory.
export function isRetiredWalkEntry(location = globalThis.location) {
  const path = location?.pathname || '';
  if (/\/play\/(?:front|back)-nine-trial(?:\.html)?\/?$/.test(path)) return true;
  return /\/play(?:\/[^/]*)?\/?$/.test(path) && new URLSearchParams(location.search).getAll('walk').includes('1');
}

export function phoneTrialHole(location = globalThis.location) {
  const path = location?.pathname;
  if (!path || isRetiredWalkEntry(location)) return null;
  if (/\/play\/hole-2-pond(?:-joined)?(?:\.html)?\/?$/.test(path)) return 2;
  if (/\/play\/hole-9-art(?:\.html)?\/?$/.test(path)) return 9;
  const trial = path.match(/\/play\/hole-([1-9])-trial(?:\.html)?\/?$/);
  if (trial) return Number(trial[1]);
  if (/\/play\/(?:first-tee|hole-1-(?:phone|plan|map-focus))(?:\.html)?\/?$/.test(path)) return 1;
  if (!/\/play\/(?:index\.html)?$/.test(path)) return null;
  const preview = new URLSearchParams(location.search).get('preview')?.match(/^hole-([1-9])$/);
  return preview ? Number(preview[1]) : null;
}
export const isHoleOnePhone = location => phoneTrialHole(location) === 1;

export function memoryStorage() {
  const values = new Map();
  return {
    get length(){return values.size;},
    key(i){return [...values.keys()][i] ?? null;},
    getItem(k){return values.get(String(k)) ?? null;},
    setItem(k,v){values.set(String(k),String(v));},
    removeItem(k){values.delete(String(k));},
    clear(){values.clear();}
  };
}
const previewStores = {localStorage:memoryStorage(),sessionStorage:memoryStorage()};
export function deviceStorage(type='localStorage') {
  if (testCase) return sampleStore(type);
  if (isRetiredWalkEntry() || phoneTrialHole()) return previewStores[type] ?? null;
  try {return globalThis[type] ?? null;} catch {return null;}
}

// Release 43.3. Test links keep the entire player store separate, including the
// round book and bag. Profile selection on the main URL is never changed.
export const testCase = (() => {
 const key=new URLSearchParams(globalThis.location?.search||'').get('test');
 return ['jamie','competition','score'].includes(key) ? key : '';
})();
// The two clubhouse trials are tab-local and have their own storage, separate
// from the signed-in player, the saved Jamie examples and the relief trial.
const requestedTrial=new URLSearchParams(globalThis.location?.search||'').get('trial');
// A separate practice book keeps the Studio link out of both the player's
// round and Jamie's ordinary ninth-hole trial, even after a refresh.
export const studioTrial=testCase==='jamie'&&requestedTrial==='studio9';
const teeTrial=/^hole([1-9]|1[0-8])$/.exec(studioTrial?'hole9':requestedTrial);
export const clubhouseTrial = (testCase==='jamie'||testCase==='competition'||(testCase==='score' && !!teeTrial)) &&
 (!!teeTrial||['pond','green','water','ob','return'].includes(requestedTrial));
export const trialStart=clubhouseTrial && teeTrial ? Number(teeTrial[1]) : 1;
export const approachTrial=clubhouseTrial&&new URLSearchParams(globalThis.location.search).get('trial')==='green';
export const routeTest=clubhouseTrial&&new URLSearchParams(globalThis.location.search).get('trial');
export const trailTrial=['water','ob'].includes(routeTest)?routeTest:'';
const samples={};
function sampleStore(type){
 if(samples[type])return samples[type];
 // The penalty trial has its own round, including on return or reload.
 const relief=new URLSearchParams(globalThis.location?.search||'').get('trial')==='relief';
 const study=teeTrial&&testCase==='jamie'&&new URLSearchParams(location.search).get('view')==='green';
 const prefix='r433-demo-'+(study?'green-book-'+routeTest+'-':trialStart>1||['pond','return'].includes(routeTest)?'start-'+routeTest+'-':trailTrial?'trail-'+trailTrial+'-':approachTrial?'approach-':clubhouseTrial?'clubhouse-':relief?'relief-':'')+testCase+':'+type+':';
 const sources=!clubhouseTrial&&type==='localStorage'?['localStorage','sessionStorage']:['sessionStorage'];
 function wrap(s){
  const keys=()=>Array.from({length:s.length},(_,i)=>s.key(i)).filter(k=>k?.startsWith(prefix));
  return {get length(){return keys().length},key(i){return keys()[i]?.slice(prefix.length)??null},
   getItem(k){return s.getItem(prefix+k)},setItem(k,v){s.setItem(prefix+k,v)},removeItem(k){s.removeItem(prefix+k)},
   clear(){for(const k of keys())s.removeItem(k)}
  }
 }
 for(const source of sources)try{
   const existing=wrap(globalThis[source]);
   if(existing.getItem('roscommon.player.profile.v1')) return samples[type]=existing;
 }catch{}
 for(const source of sources)try{
   const store=wrap(globalThis[source]);store.setItem('capacity',' '.repeat(type==='localStorage'?450000:512));store.removeItem('capacity');
   return samples[type]=store
 }catch{}
 return samples[type]=memoryStorage()
}
