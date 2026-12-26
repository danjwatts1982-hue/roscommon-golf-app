import {deviceStorage} from './device-storage.js?v=ux-r451317r1';
const STORAGE_KEY = 'roscommon.player.bag.v1';
export function carryGaps(rows) {
  const clubs = rows.filter(c => Number.isFinite(c.carryYd) && c.enabled !== false && c.group !== 'Putters')
    .sort((a, b) => b.carryYd - a.carryYd);
  return clubs.slice(1).map((to, i) => ({from: clubs[i], to}));
}

const catalog = [
  ['Driver','Woods'], ['3W','Woods'], ['5W','Woods'], ['4H','Hybrids'],
  ['4i','Irons'], ['5i','Irons'], ['6i','Irons'], ['7i','Irons'], ['8i','Irons'], ['9i','Irons'],
  ['PW','Wedges'], ['GW','Wedges'], ['SW','Wedges'], ['LW','Wedges'], ['Putter','Putters'],
  ['7W','Woods'], ['3H','Hybrids'], ['5H','Hybrids'], ['2i','Irons'], ['3i','Irons'],
  ...[48,50,52,54,56,58,60].map(loft=>[loft+'°','Wedges']), ['Utility iron','Irons']
];
const groups=['Woods','Hybrids','Irons','Wedges','Putters','Other'];
function catalogAliases(name){
  const longNames={PW:'Pitching wedge',GW:'Gap wedge',SW:'Sand wedge',LW:'Lob wedge'};
  if(Object.hasOwn(longNames,name))return [longNames[name]];
  if(name.endsWith('°'))return [name.slice(0,-1)+' degree wedge',name+' wedge'];
  const match=/^(\d+)([WHIi])$/.exec(name);
  if(!match)return [];
  const word={W:'wood',H:'hybrid',I:'iron',i:'iron'}[match[2]];
  return [match[1]+'-'+word,match[1]+' '+word];
}
const defaultBag=()=>catalog.map(([name,group],i)=>({id:'club-'+(i+1),name,group,carryYd:null,enabled:false,stored:false,aliases:catalogAliases(name)}));
const catalogueOrder = ['Driver','3W','5W','7W','3H','4H','5H','Utility iron','2i','3i','4i','5i','6i','7i','8i','9i','PW','GW','SW','LW','48°','50°','52°','54°','56°','58°','60°','Putter'];
export const byRank = c => {
  const pos=catalogueOrder.indexOf(c.name);
  return pos===-1?catalogueOrder.length:pos;
};
const limit=14;
const duplicate='That name is in use. Add a loft or a model to tell these clubs apart.';
const full='You already have 14 clubs. Swap a club or save it in Other clubs.';
const normalize=s=>String(s??'').trim().replace(/\s+/g,' ').toLowerCase();
const nameOf=s=>String(s??'').trim().replace(/\s+/g,' ').slice(0,40);
const yardLimit=500;
const enabled=c=>c.enabled!==false;
const convert=(v,unit)=>unit==='m'?v*.9144:v;
const fromUnit=(v,unit)=>unit==='m'?v/.9144:v;
const storageDefault = () => deviceStorage();
const SOURCES=['typed','trackman'];
// Illustrative carries for golfers who choose to try Caddie before entering their bag.
export const sampleBagCarries = () => [
  ['Driver','Woods',205], ['3W','Woods',185], ['4H','Hybrids',165],
  ['5i','Irons',155], ['6i','Irons',145], ['7i','Irons',135], ['8i','Irons',125],
  ['9i','Irons',115], ['PW','Wedges',100], ['SW','Wedges',75]
].map(([name,group,carryYd]) => ({name,group,carryYd,source:'sample',shots:0,aliases:catalogAliases(name),spreadOwn:false}));
const yards=v=>Number.isFinite(v)&&v>0&&v<=yardLimit?v:null;
// Version 2 adds where each number came from. A version 1 bag opens with nothing lost.
const reviewTypes = new Set(['mishit','partial','full','review']);
// A shot identity comes from the source round. Never write decisions to the scorecard.
function validShotKey(key) {
  if(typeof key!=='string'||key[0]!=='[')return false;
  try {
    const parts=JSON.parse(key);
    return Array.isArray(parts)&&parts.length===3&&typeof parts[0]==='string'&&parts[0].length>0&&
      Number.isInteger(parts[1])&&parts[1]>=1&&parts[1]<=18&&typeof parts[2]==='string'&&parts[2].length>0;
  }catch{return false}
}
function cleanShotReviews(map){
  if(!map||Array.isArray(map)||typeof map!=='object')return {};
  return Object.fromEntries(Object.entries(map).filter(([id,val])=>validShotKey(id)&&reviewTypes.has(val)));
}
function decode(raw){
  try{
    const data=JSON.parse(raw);
    if(![1,2].includes(data?.v)||!Array.isArray(data.clubs))return null;
    const seen=new Set();
    const clubs=data.clubs.filter(c=>c&&typeof c.id==='string'&&!!nameOf(c.name)&&!seen.has(c.id)&&seen.add(c.id)).map(c=>{
      const carryYd=yards(c.carryYd);
      return {
        id:c.id,name:nameOf(c.name),group:groups.includes(c.group)?c.group:'Other',enabled:enabled(c),carryYd,
        stored:c.stored!==false || enabled(c) || carryYd!==null,
        shotReviews:cleanShotReviews(c.shotReviews),
        distanceExclusions:Array.isArray(c.distanceExclusions)?c.distanceExclusions.filter(k=>typeof k==='string'):[],
        aliases:(Array.isArray(c.aliases)?c.aliases:[]).filter(s=>typeof s==='string').map(nameOf).filter(Boolean),
        source:SOURCES.includes(c.source)?c.source:(carryYd!==null?'typed':null),
        flag:typeof c.flag==='string'&&c.flag?c.flag.slice(0,24):null,
        totalSoftYd:yards(c.totalSoftYd),totalFirmYd:yards(c.totalFirmYd),
        shots:Number.isInteger(c.shots)&&c.shots>=0?c.shots:0,
        carry8in10:Array.isArray(c.carry8in10)&&c.carry8in10.length===2&&c.carry8in10.every(Number.isFinite)?[c.carry8in10[0],c.carry8in10[1]]:null,
        seedCarryYd:yards(c.seedCarryYd),
        label:typeof c.label==='string'&&c.label?nameOf(c.label):null,
        side8in10:Number.isFinite(c.side8in10)&&c.side8in10>0?c.side8in10:null,
        spreadOwn:c.spreadOwn!==false
      };
    });
    const old=data.v===2&&data.seed&&typeof data.seed==='object'?data.seed:{};
    const seed={loaded:old.loaded??null,dismissed:old.dismissed===true,configured:old.configured!==false,
      needsSelection:old.needsSelection===true,skipPrompt:typeof old.skipPrompt==='string'?old.skipPrompt:null};
    // An untouched old sample list was written by merely starting a round. Any edits,
    // removed clubs, imported numbers and custom names still belong to that player.
    if(!('configured' in old)&&!seed.loaded&&old.sample&&clubs.length===15&&clubs.every((c,i)=>
      c.id==='club-'+(i+1)&&c.name===catalog[i][0]&&c.group===catalog[i][1]&&c.enabled===(c.name!=='5W')&&c.carryYd===null&&!c.shots&&!c.seedCarryYd)){
      seed.configured=false;
      for(const c of clubs)c.enabled=c.stored=false;
    }
    const fiveWood=clubs.find(c=>c.id==='club-3'&&c.name==='5W');
    if(!('configured' in old)&&fiveWood&&!fiveWood.enabled&&!fiveWood.carryYd&&!fiveWood.shots)fiveWood.stored=false;
    // Oversized backups retain every identity and yardage. Don't guess which 14 to take.
    if(clubs.filter(enabled).length>limit){
      for(const c of clubs)c.enabled=false;
      seed.needsSelection=true;
    }
    if(seed.needsSelection)seed.configured=true;
    // New catalogue options are never saved as personal clubs just by opening the bag.
    const known=new Set(clubs.flatMap(c=>[c.name,...c.aliases].map(normalize)));
    const ids=new Set(clubs.map(c=>c.id));
    for(const c of defaultBag()){
      if(ids.has(c.id)||[c.name,...c.aliases].some(n=>known.has(normalize(n))))continue;
      clubs.push({...c,...blankExtras()});
    }
    return {clubs,seed};
  }catch{return null}
}
const blankExtras=()=>({shotReviews:{},distanceExclusions:[],source:null,flag:null,totalSoftYd:null,totalFirmYd:null,shots:0,carry8in10:null,seedCarryYd:null,label:null,side8in10:null,spreadOwn:true});
export function createBag({storage=storageDefault(),key=STORAGE_KEY}={}){
  let clubs=defaultBag().map(c=>({...c,...blankExtras()})), seed={loaded:null,dismissed:false,configured:false}, unsaved=false, storedRaw=null;
  function refresh(){
    if(!storage||unsaved)return;
    try{
      const raw=storage.getItem(key);
      if(raw===storedRaw)return;
      storedRaw=raw;
      const stored=decode(raw);
      if(stored){clubs=stored.clubs;seed=stored.seed}
      else {clubs=defaultBag().map(c=>({...c,...blankExtras()}));seed={loaded:null,dismissed:false,configured:false}}
    }catch{}
  }
  function persist(fromRetry=false){
    try{
      if(!storage)throw new Error();
      if((unsaved || fromRetry) && storage.getItem(key)!==storedRaw){unsaved=true;return false;}
      const value=JSON.stringify({v:2,clubs,seed});
      storage.setItem(key,value);
      storedRaw=value;
      unsaved=false;
      return true;
    }catch{unsaved=true;return false;}
  }
  refresh();
  function owner(name){
    const k=normalize(name);
    if(!k)return null;
    return clubs.find(c=>normalize(c.name)===k||c.aliases.some(s=>normalize(s)===k))||null;
  }
  // The chooser commits in one write. Cancelled swaps and temporary custom
  // clubs never affect the playing bag, the history aliases or a current round.
  function select(ids,{keepIds=[],additions=[],carryUpdates=new Map()}={}){
    refresh();
    const picked=new Set(ids), saved=new Set([...ids,...keepIds]);
    if(picked.size>limit)return {ok:false,error:full};
    const next=clubs.slice();
    for(const item of additions){
      const name=nameOf(item.name);
      if(!saved.has(item.id))continue;
      if(!name||!groups.includes(item.group)||typeof item.id!=='string'||!item.id||
         next.some(c=>c.id===item.id||[c.name,...c.aliases].some(n=>normalize(n)===normalize(name))))return {ok:false,error:duplicate};
      const carryYd=yards(item.carryYd);
      if(item.carryYd!=null&&!carryYd)return {ok:false,error:'Check your carry and try again.'};
      next.push({...blankExtras(),id:item.id,name,aliases:catalogAliases(name),group:item.group,
        carryYd,source:carryYd?'typed':null});
    }
    for(const id of saved)if(!next.some(c=>c.id===id))return {ok:false,error:'Your clubs have changed. Reopen My bag to continue.'};
    for(const [id,value] of carryUpdates) {
      const current=next.find(c=>c.id===id);
      if(!current||current.carryYd!=null||current.group==='Putters'||!saved.has(id)||!yards(value))return {ok:false,error:'Check this club’s yardage and try again.'};
    }
    for(const c of next){
      if(carryUpdates.has(c.id))retype(c,carryUpdates.get(c.id));
      c.enabled=picked.has(c.id);
      if(saved.has(c.id))c.stored=true;
    }
    clubs=next;seed.configured=true;seed.needsSelection=false;
    persist();
    return {ok:true,count:picked.size};
  }
  function setShotReview(id,key,status){
    refresh();
    const c=clubs.find(c=>c.id===id);
    if(!c||!validShotKey(key)||(status!==null&&!reviewTypes.has(status)))return false;
    const updated={...c.shotReviews};
    if(status===null)delete updated[key];else updated[key]=status;
    c.shotReviews=updated;
    return persist();
  }
  function setDistanceExcluded(id,key,excluded){
    refresh();
    const c=clubs.find(c=>c.id===id);
    if(!c||typeof key!=='string'||!key)return false;
    const keys=new Set(c.distanceExclusions);
    if(excluded)keys.add(key);else keys.delete(key);
    c.distanceExclusions=[...keys];
    return persist();
  }
  // A known carry isn't a declaration that these are the only clubs the
  // player brought. Keep the unconfigured catalogue available until selection.
  function saveQuick(rows){
    refresh();
    if(seed.needsSelection)return {ok:false,error:'Choose your playing clubs in My bag first.'};
    const changes=new Map();
    for(const {id,carryYd} of rows){
      const c=clubs.find(c=>c.id===id);
      if(!c||c.group==='Putters')return {ok:false,error:'Choose a club that takes a carry.'};
      if(carryYd!==null&&yards(carryYd)===null)return {ok:false,error:'Enter a carry between 1 and 500 yd (457 m).'};
      changes.set(c,carryYd);
    }
    const add=[...changes].filter(([c,v])=>!enabled(c)&&v!==null);
    if(clubs.filter(enabled).length+add.length>limit)return {ok:false,error:full};
    for(const [c,carry] of changes) {
      if(carry!==null)c.enabled=c.stored=true;
      if(c.carryYd!==carry)retype(c,carry);
    }
    persist();
    return {ok:true};
  }
  function save(input){
    refresh();
    const name=nameOf(input.name), existing=input.id?clubs.find(c=>c.id===input.id):null, previous=owner(name);
    if(!name)return {ok:false,error:'Enter a club name.'};
    if(input.id&&!existing)return {ok:false,error:'This club is no longer available.'};
    if(previous&&previous!==existing&&(previous.stored||existing))return {ok:false,error:duplicate};
    const carry=input.carryYd;
    if(carry!==null&&(!Number.isFinite(carry)||carry<=0||carry>yardLimit))return {ok:false,error:'Enter a carry between 1 and 500 yd (457 m), or leave it blank.'};
    if(!groups.includes(input.group))return {ok:false,error:'Choose a club type.'};
    const c=existing||previous||{id:globalThis.crypto?.randomUUID?.()||'custom-'+Date.now()+'-'+Math.random(),aliases:[],...blankExtras()};
    const activate=input.enabled!==false;
    if(activate&&(!clubs.includes(c)||!enabled(c))&&clubs.filter(enabled).length>=limit)return {ok:false,error:full};
    if(activate&&seed.needsSelection)return {ok:false,error:'Choose your playing clubs in My bag first.'};
    if(c.name&&normalize(c.name)!==normalize(name)){c.aliases=[...new Set([...c.aliases,c.name])];c.label=null;}
    // A carry changed by hand is a typed number from then on. The launch-monitor number is kept so it can be put back.
    if((carry??null)!==(c.carryYd??null))retype(c,carry??null);
    Object.assign(c,{name,group:input.group,enabled:activate,stored:true});
    seed.configured=true;
    if(!clubs.includes(c))clubs.push(c);
    persist();return {ok:true,id:c.id};
  }
  function retype(c,carry){
    const shift=carry!==null&&c.carryYd!==null?carry-c.carryYd:null;
    if(shift===null){c.totalSoftYd=null;c.totalFirmYd=null;c.carry8in10=null}
    else{if(c.totalSoftYd!==null)c.totalSoftYd+=shift;if(c.totalFirmYd!==null)c.totalFirmYd+=shift;if(c.carry8in10)c.carry8in10=[c.carry8in10[0]+shift,c.carry8in10[1]+shift]}
    c.carryYd=carry;c.source=carry===null?null:'typed';
  }
  function nudge(id,delta){
    refresh();
    const c=clubs.find(x=>x.id===id);
    if(!c||!enabled(c)||c.carryYd===null||!Number.isFinite(delta))return false;
    const next=Math.round(c.carryYd)+Math.sign(delta);
    if(next<1||next>yardLimit)return false;
    retype(c,next);persist();return true;
  }
  // Seed clubs carry the numbers a launch monitor measured. "original" is the seed row for this club.
  function applySeed(c,row){
    Object.assign(c,{carryYd:yards(row.carryYd),source:'trackman',flag:typeof row.flag==='string'&&row.flag?row.flag:null,
      totalSoftYd:yards(row.totalSoftYd),totalFirmYd:yards(row.totalFirmYd),shots:Number.isInteger(row.shots)?row.shots:0,
      carry8in10:Array.isArray(row.carry8in10)&&row.carry8in10.length===2?[row.carry8in10[0],row.carry8in10[1]]:null,seedCarryYd:yards(row.carryYd),enabled:true,
      label:row.label?nameOf(row.label):null,side8in10:Number.isFinite(row.side8in10EachWayYd)?row.side8in10EachWayYd:null,spreadOwn:row.carry8in10Own!==false});
  }
  function seedRows(file){
    return (Array.isArray(file?.clubs)?file.clubs:[]).filter(r=>r&&nameOf(r.name)&&groups.includes(r.group));
  }
  function seedConflicts(file){
    refresh();
    return seedRows(file).filter(r=>{const c=owner(r.name);return c&&c.source==='typed'&&c.carryYd!==null&&yards(r.carryYd)!==null&&Math.round(c.carryYd)!==Math.round(r.carryYd)}).map(r=>nameOf(r.name));
  }
  function loadSeed(file,{replaceTyped=false,keepExisting=false}={}){
    refresh();
    const rows=seedRows(file);
    if(!rows.length)return {ok:false,conflicts:[]};
    const conflicts=seedConflicts(file);
    if(conflicts.length&&!replaceTyped&&!keepExisting)return {ok:false,conflicts};
    const ordered=[], count=clubs.filter(enabled).length;
    // Import updates a golfer's existing line-up in place. New records occupy
    // free places only. Park extras separately rather than dropping an old club.
    let places=limit-count,spares=0;
    for(const row of rows){
      let c=owner(row.name);
      if(!c){c={id:globalThis.crypto?.randomUUID?.()||'seed-'+normalize(row.name),name:nameOf(row.name),group:row.group,enabled:false,carryYd:null,aliases:[],...blankExtras()};clubs.push(c)}
      if(ordered.includes(c))continue;
      const nextActive=enabled(c)||(!c.stored&&!seed.needsSelection&&places>0);
      if(nextActive&&!enabled(c))places--;
      const personalCarry=keepExisting&&c.source==='typed'?c.carryYd:null;
      c.group=row.group;
      if(row.group!=='Putters'&&yards(row.carryYd)!==null){
        applySeed(c,row);
        if(personalCarry!==null)retype(c,personalCarry);
      }
      c.enabled=nextActive;c.stored=true;
      if(!nextActive)spares++;
      if(row.label&&normalize(row.label)!==normalize(c.name)&&!c.aliases.some(s=>normalize(s)===normalize(row.label))&&!clubs.some(o=>o!==c&&(normalize(o.name)===normalize(row.label)||o.aliases.some(s=>normalize(s)===normalize(row.label)))))c.aliases.push(nameOf(row.label));
      ordered.push(c);
    }
    clubs=[...ordered,...clubs.filter(c=>!ordered.includes(c))];
    seed={...seed,configured:true,loaded:file?.about?.version??1,dismissed:false};
    persist();return {ok:true,conflicts,count:ordered.length,spares};
  }
  // A newer seed file corrects rows he has not touched. A number he typed is left alone; only its way back is updated.
  function refreshSeed(file){
    refresh();
    const version=file?.about?.version??1;
    if(!seed.loaded||seed.loaded>=version)return false;
    for(const row of seedRows(file)){
      const c=owner(row.name);if(!c||yards(row.carryYd)===null)continue;
      if(!enabled(c))continue;
      if(c.source==='trackman')applySeed(c,row);
      else {
        // A number typed before this version lost its run and its spread. They come back, moved by the same amount.
        const shift=c.carryYd!==null?c.carryYd-row.carryYd:null;
        if(shift!==null&&c.totalSoftYd===null&&yards(row.totalSoftYd))c.totalSoftYd=row.totalSoftYd+shift;
        if(shift!==null&&c.totalFirmYd===null&&yards(row.totalFirmYd))c.totalFirmYd=row.totalFirmYd+shift;
        if(shift!==null&&!c.carry8in10&&Array.isArray(row.carry8in10))c.carry8in10=[row.carry8in10[0]+shift,row.carry8in10[1]+shift];
        if(Number.isInteger(row.shots))c.shots=row.shots;c.spreadOwn=row.carry8in10Own!==false;
        c.seedCarryYd=yards(row.carryYd);if(!c.label&&row.label)c.label=nameOf(row.label);if(c.side8in10===null&&Number.isFinite(row.side8in10EachWayYd))c.side8in10=row.side8in10EachWayYd}
    }
    seed={...seed,loaded:version};persist();return true;
  }
  function restoreTrackMan(file) {
    refresh();
    if(!file || seed.dismissed) return false;
    if(seed.loaded) return refreshSeed(file);
    return loadSeed(file,{keepExisting:true}).ok;
  }
  function resetToSeed(id,row){
    refresh();
    const c=clubs.find(x=>x.id===id);
    if(!c||c.seedCarryYd===null||!row||yards(row.carryYd)===null)return false;
    const renamed = c.name && normalize(c.name) !== normalize(row.name);
    const active=enabled(c);
    applySeed(c,row);c.enabled=active;
    if(renamed) c.label = null;
    persist();return true;
  }
  const copy=c=>({...c,shotReviews:{...c.shotReviews},aliases:[...c.aliases],distanceExclusions:[...c.distanceExclusions],carry8in10:c.carry8in10?.slice()||null});
  return {
    clubs(){refresh();return clubs.map(copy)},
    configured(){refresh();return !!seed.configured},
    needsSelection(){refresh();return !!seed.needsSelection},
    trackingNames(){refresh();return clubs.filter(c=>enabled(c)||(!seed.configured&&!c.stored)).sort((a,b)=>groups.indexOf(a.group)-groups.indexOf(b.group)||byRank(a)-byRank(b)).map(c=>c.name)},
    select,setDistanceExcluded,setShotReview,saveQuick,
    skipPrompt(roundId){refresh();seed.skipPrompt=String(roundId);persist()},
    names(){refresh();return clubs.filter(enabled).map(c=>c.name)},
    match(name){refresh();const c=owner(name);return c&&enabled(c)?c.name:null},
    displayName(name){refresh();return owner(name)?.name||name},
    find(name){refresh();const c=owner(name);return c?copy(c):null},
    closest(yards){refresh();if(!Number.isFinite(yards)||yards<0)return null;
      const eligible=clubs.filter(c=>enabled(c)&&c.group!=='Putters'&&c.carryYd!==null);
      return eligible.sort((a,b)=>Math.abs(yards-a.carryYd)-Math.abs(yards-b.carryYd))[0]?.name||null;
    },
    carries(){refresh();return clubs.filter(c=>enabled(c)&&c.group!=='Putters'&&c.carryYd!==null).map(copy).sort((a,b)=>b.carryYd-a.carryYd)},
    shortest(){refresh();return clubs.filter(c=>enabled(c)&&c.group!=='Putters'&&c.carryYd!==null).sort((a,b)=>a.carryYd-b.carryYd)[0]?.name||null},
    save,nudge,loadSeed,seedConflicts,resetToSeed,refreshSeed,restoreTrackMan,
    seedState(){refresh();return {...seed}},
    useSample(){return false},
    dismissSeed(){refresh();seed={...seed,dismissed:true};persist()},
    remove(id){refresh();const c=clubs.find(x=>x.id===id);if(!c||!enabled(c))return false;c.enabled=false;c.stored=true;seed.configured=true;persist();return true;},
    retrySave(){if(!unsaved)return true;return persist(true);},
    pendingBackup(){return unsaved?{[key]:JSON.stringify({v:2,clubs,seed})}:{};},
    get hasUnsavedChanges(){return unsaved;},
    get durable(){return !!storage&&!unsaved}
  };
}
// The launch-monitor numbers that ship with the app, if any. A missing or empty file simply shows nothing.
let seedFile;
export function loadSeedFile(){
  if(seedFile===undefined){
    seedFile=fetch(new URL('./data/bag-seed.json?v=ux-r451317r1',import.meta.url)).then(r=>r.ok?r.json():null).then(d=>Array.isArray(d?.clubs)&&d.clubs.some(c=>Number.isFinite(c?.carryYd))?d:null).catch(()=>null);
  }
  return seedFile;
}
export const BAG_GROUPS=groups;
