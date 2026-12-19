import {deviceStorage} from './device-storage.js?v=ux-r451241r3';
const STORAGE_KEY = 'roscommon.player.bag.v1';
export function carryGaps(rows) {
  const clubs = rows.filter(c => Number.isFinite(c.carryYd) && c.enabled !== false && c.group !== 'Putters')
    .sort((a, b) => b.carryYd - a.carryYd);
  return clubs.slice(1).map((to, i) => ({from: clubs[i], to}));
}

const catalog = [
  ['Driver','Woods'], ['3W','Woods'], ['5W','Woods'], ['4H','Hybrids'],
  ['4i','Irons'], ['5i','Irons'], ['6i','Irons'], ['7i','Irons'], ['8i','Irons'], ['9i','Irons'],
  ['PW','Wedges'], ['GW','Wedges'], ['SW','Wedges'], ['LW','Wedges'], ['Putter','Putters']
];
const groups=['Woods','Hybrids','Irons','Wedges','Putters','Other'];
function catalogAliases(name){
  const longNames={PW:'Pitching wedge',GW:'Gap wedge',SW:'Sand wedge',LW:'Lob wedge'};
  if(longNames[name])return [longNames[name]];
  const match=/^(\d+)([WHIi])$/.exec(name);
  if(!match)return [];
  const word={W:'wood',H:'hybrid',I:'iron',i:'iron'}[match[2]];
  return [match[1]+'-'+word,match[1]+' '+word];
}
const defaultBag=()=>catalog.map(([name,group],i)=>({id:'club-'+(i+1),name,group,carryYd:null,enabled:name!=='5W',aliases:catalogAliases(name)}));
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
function decode(raw){
  try{
    const data=JSON.parse(raw);
    if(![1,2].includes(data?.v)||!Array.isArray(data.clubs))return null;
    const seen=new Set();
    const clubs=data.clubs.filter(c=>c&&typeof c.id==='string'&&!!nameOf(c.name)&&!seen.has(c.id)&&seen.add(c.id)).map(c=>{
      const carryYd=yards(c.carryYd);
      return {
        id:c.id,name:nameOf(c.name),group:groups.includes(c.group)?c.group:'Other',enabled:enabled(c),carryYd,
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
    const seed=data.v===2&&data.seed&&typeof data.seed==='object'?{loaded:data.seed.loaded??null,dismissed:data.seed.dismissed===true,...(data.seed.sample===true ? {sample:true} : {})}:{loaded:null,dismissed:false};
    return {clubs,seed};
  }catch{return null}
}
const blankExtras=()=>({source:null,flag:null,totalSoftYd:null,totalFirmYd:null,shots:0,carry8in10:null,seedCarryYd:null,label:null,side8in10:null,spreadOwn:true});
export function createBag({storage=storageDefault(),key=STORAGE_KEY}={}){
  let clubs=defaultBag().map(c=>({...c,...blankExtras()})), seed={loaded:null,dismissed:false}, unsaved=false, storedRaw=null;
  function refresh(){
    if(!storage||unsaved)return;
    try{
      const raw=storage.getItem(key);
      storedRaw=raw;
      const stored=decode(raw);
      if(stored){clubs=stored.clubs;seed=stored.seed}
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
  function save(input){
    refresh();
    const name=nameOf(input.name), existing=input.id?clubs.find(c=>c.id===input.id):null, previous=owner(name);
    if(!name)return {ok:false,error:'Enter a club name.'};
    if(input.id&&!existing)return {ok:false,error:'This club is no longer available.'};
    if(previous&&previous!==existing&&(enabled(previous)||existing))return {ok:false,error:'That name already belongs to a club in your bag history.'};
    const carry=input.carryYd;
    if(carry!==null&&(!Number.isFinite(carry)||carry<=0||carry>yardLimit))return {ok:false,error:'Enter a carry between 1 and 500 yd (457 m), or leave it blank.'};
    if(!groups.includes(input.group))return {ok:false,error:'Choose a club type.'};
    const c=existing||previous||{id:globalThis.crypto?.randomUUID?.()||'custom-'+Date.now()+'-'+Math.random(),aliases:[],...blankExtras()};
    if(c.name&&normalize(c.name)!==normalize(name)){c.aliases=[...new Set([...c.aliases,c.name])];c.label=null;}
    // A carry changed by hand is a typed number from then on. The launch-monitor number is kept so it can be put back.
    if((carry??null)!==(c.carryYd??null))retype(c,carry??null);
    Object.assign(c,{name,group:input.group,enabled:true});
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
    return seedRows(file).filter(r=>{const c=owner(r.name);return c&&enabled(c)&&c.source==='typed'&&c.carryYd!==null&&yards(r.carryYd)!==null&&Math.round(c.carryYd)!==Math.round(r.carryYd)}).map(r=>nameOf(r.name));
  }
  function loadSeed(file,{replaceTyped=false,keepExisting=false}={}){
    refresh();
    const rows=seedRows(file);
    if(!rows.length)return {ok:false,conflicts:[]};
    const conflicts=seedConflicts(file);
    if(conflicts.length&&!replaceTyped&&!keepExisting)return {ok:false,conflicts};
    const ordered=[];
    for(const row of rows){
      let c=owner(row.name);
      if(!c){c={id:globalThis.crypto?.randomUUID?.()||'seed-'+normalize(row.name),name:nameOf(row.name),group:row.group,enabled:true,carryYd:null,aliases:[],...blankExtras()};clubs.push(c)}
      const wasEnabled = enabled(c);
      const personalCarry = keepExisting && c.source === 'typed' ? c.carryYd : null;
      if(row.group==='Putters'||yards(row.carryYd)===null){c.enabled=true;c.group=row.group}
      else {
        c.group=row.group;
        applySeed(c,row);
        if(personalCarry!==null) retype(c,personalCarry);
      }
      if(keepExisting && !wasEnabled)c.enabled=false;
      if(row.label&&normalize(row.label)!==normalize(c.name)&&!c.aliases.some(s=>normalize(s)===normalize(row.label))&&!clubs.some(o=>o!==c&&(normalize(o.name)===normalize(row.label)||o.aliases.some(s=>normalize(s)===normalize(row.label)))))c.aliases.push(nameOf(row.label));
      ordered.push(c);
    }
    // Stock clubs he does not carry are put away. They stay in bag history, so old rounds still read correctly.
    for(const c of clubs)if(!ordered.includes(c)&&enabled(c)&&c.carryYd===null&&c.group!=='Putters')c.enabled=false;
    clubs=[...ordered,...clubs.filter(c=>!ordered.includes(c))];
    seed={loaded:file?.about?.version??1,dismissed:false};
    persist();return {ok:true,conflicts,count:ordered.length};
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
    applySeed(c,row);
    if(renamed) c.label = null;
    persist();return true;
  }
  return {
    clubs(){refresh();return clubs.map(c=>({...c,aliases:[...c.aliases]}))},
    names(){refresh();return clubs.filter(enabled).map(c=>c.name)},
    match(name){refresh();const c=owner(name);return c&&enabled(c)?c.name:null},
    displayName(name){refresh();return owner(name)?.name||name},
    find(name){refresh();const c=owner(name);return c?{...c,aliases:[...c.aliases]}:null},
    closest(yards){refresh();if(!Number.isFinite(yards)||yards<0)return null;
      const eligible=clubs.filter(c=>enabled(c)&&c.group!=='Putters'&&c.carryYd!==null);
      return eligible.sort((a,b)=>Math.abs(yards-a.carryYd)-Math.abs(yards-b.carryYd))[0]?.name||null;
    },
    carries(){refresh();return clubs.filter(c=>enabled(c)&&c.group!=='Putters'&&c.carryYd!==null).map(c=>({...c})).sort((a,b)=>b.carryYd-a.carryYd)},
    shortest(){refresh();return clubs.filter(c=>enabled(c)&&c.group!=='Putters'&&c.carryYd!==null).sort((a,b)=>a.carryYd-b.carryYd)[0]?.name||null},
    save,nudge,loadSeed,seedConflicts,resetToSeed,refreshSeed,restoreTrackMan,
    seedState(){refresh();return {...seed}},
    useSample(){refresh();seed={...seed,sample:true};persist()},
    dismissSeed(){refresh();seed={...seed,dismissed:true};persist()},
    remove(id){refresh();const c=clubs.find(x=>x.id===id);if(!c||!enabled(c))return false;c.enabled=false;persist();return true;},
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
    seedFile=fetch(new URL('./data/bag-seed.json?v=ux-r451241r3',import.meta.url)).then(r=>r.ok?r.json():null).then(d=>Array.isArray(d?.clubs)&&d.clubs.some(c=>Number.isFinite(c?.carryYd))?d:null).catch(()=>null);
  }
  return seedFile;
}
export const BAG_GROUPS=groups;
