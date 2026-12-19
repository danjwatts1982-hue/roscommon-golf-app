// Demo-only entry point. The normal scorebook, player store and bag own everything
// after this first launch, including any edits and additional rounds.
import {signInPlayer, updatePlayer, activePlayer, listSavedPlayers, playerStorage, PROFILE_KEY, BOOK_KEY, BAG_KEY, PREFS_KEY} from './player-store.js?v=ux-r451241r3';
import {snapshotCard} from './round-card.js?v=ux-r451241r3';
import {createBag, loadSeedFile} from './bag.js?v=ux-r451241r3';
import {comfortPrefs} from './comfort.js?v=ux-r451241r3';
import {jamieRounds} from './data/jamie-rounds.js?v=ux-r451241r3';
import {memoryStorage} from './device-storage.js?v=ux-r451241r3';

export function sampleBook() {
  const recent = [...jamieRounds].sort((a,b) => Date.parse(a.finishedAt)-Date.parse(b.finishedAt)).slice(-10);
  const rounds = recent.map(e => ({
    ...e,
    state: {...e.state, ...snapshotCard({tee:'white', card:'men', playingHandicap:e.playingHandicap})}
  }));
  return {v:2, activeId:null, rounds};
}
export function installPlayer(raw, file) {
  // A refresh, a second tab or signing out must never replace a player's records.
  if (!raw || raw.getItem(PROFILE_KEY) || activePlayer(raw).id || listSavedPlayers(raw).length) return false;
  const temp = memoryStorage();
  const player = signInPlayer(temp,'Jamie');
  const existing = playerStorage(raw,player.id);
  if ([BOOK_KEY, BAG_KEY, PREFS_KEY].some(key => existing.getItem(key) !== null)) return false;
  updatePlayer(temp,player.id,{preferredCard:'men'});
  const data = playerStorage(temp,player.id);
  const book = sampleBook();
  data.setItem(BOOK_KEY, JSON.stringify(book));
  data.setItem(PREFS_KEY, JSON.stringify({
    ...comfortPrefs('caddie',{}), tee:'white', unit:'yd', ref:'h18', range:'all',
    playsLike:true, defaultPlayingHandicap:{value:book.rounds.at(-1).playingHandicap,tee:'white',card:'men'}
  }));
  if (file) createBag({storage:data}).loadSeed(file);
  // Make the profile visible only after all of its records have been stored.
  const keys = Array.from({length:temp.length},(_,i)=>temp.key(i));
  const order = [...keys.filter(k=>k!==PROFILE_KEY && k!=='qr-welcome-member'), PROFILE_KEY, 'qr-welcome-member'];
  const writes = [];
  try {
    for (const k of order) {
      writes.push([k,raw.getItem(k)]);
      raw.setItem(k,temp.getItem(k));
    }
  } catch (e) {
    for (const [k,v] of writes.reverse()) {
      try { if (v===null) raw.removeItem(k); else raw.setItem(k,v); } catch {}
    }
    throw e;
  }
  return true;
}
import {createRoundBook} from './rounds-book.js?v=ux-r451241r3';
import {teeReference} from './course.js?v=ux-r451241r3';
import {deviceStorage, testCase, clubhouseTrial, approachTrial, trialStart, trailTrial, routeTest} from './device-storage.js?v=ux-r451241r3';
// The two shot-history examples use the ordinary shot and penalty records.
// A replay has no known original landing. A marked drop starts a separate leg.
function startTrail(book,store,kind) {
  const round=book.round;
  const tee=teeReference(1,'white').point;
  const shot=(pos,lie,club,drop=false)=>{
    const row=round.mark({pos,lie,club: testCase==='competition'?null:club,trackFinish:true,drop,allowDuplicate:drop,fix:{src:'placed'}});
    if(!row)throw Error('Could not start the shot example');
    return row.id;
  };
  const id=shot(tee,'tee','3W');
  if(kind==='ob'){
    round.edit(id,{penalty:1,strokeAndDistance:true});
    shot(tee,'tee','3W',true);
    return;
  }
  const drive={x:.40340348,y:.34985255}, chip={x:.42139158,y:.13016756};
  const pond={x:.40646146,y:.09481736}, drop={x:.39890646,y:.11622319};
  round.edit(id,{end:drive});
  round.edit(shot(drive,'fairway','50°'),{end:chip});
  const wedge=shot(chip,'rough','58°');
  round.edit(wedge,{end:pond});
  round.edit(wedge,{penalty:1,waterRelief:true});
  const current=shot(drop,'rough','58°',true);
  // In the casual example Jamie has chosen the centre of the green for shot 5.
  // This is the same snapshot used for an ordinary chosen line in first/journal.js.
  if(testCase==='jamie'){
    const plan={version:1,lockedAt:Date.now(),key:'58°',from:[-18.25,148.5],target:[0,149],
      launch:[0,149],pin:[0,149],distance:20,left:0,source:'chosen',shift:0,dispersion:null,score:null,
      weather:{mph:0,deg:0,temp:15,source:'demo',at:0}};
    store.setItem('roscommon.plans.43.'+book.current.id,JSON.stringify({plans:{[current]:plan}}));
  }
}
// A new tab-local example for checking the route back across a saved hole.
// Start on 1, so that Previous on 2 also works in playing order.
function startReturnTrial(round,store){
  const shot=(pos,lie,club,end)=>{
    const row=round.mark({pos,lie,club:testCase==='jamie'?club:null,trackFinish:true,fix:{src:'placed'}});
    if(!row||!round.edit(row.id,{end}))throw Error('Could not mark the example shot');
  };
  const fairway={x:.41419,y:.39389},ball={x:.464563,y:.122};
  shot(teeReference(1,'white').point,'tee','4i',fairway);
  shot(fairway,'fairway','9i',ball);
  if(!round.saveGreen({ball,putts:2,gross:4}))throw Error('Could not save the first hole');
  round.configure({hole:2});
  shot(teeReference(2,'white').point,'tee','2i',{x:.48,y:.40924});
  const prefs=JSON.parse(store.getItem(PREFS_KEY)||'{}');
  store.setItem(PREFS_KEY,JSON.stringify({...prefs,unit:'m'}));
}
export async function beginTest() {
  const raw=deviceStorage();
  if (clubhouseTrial && location.hash==='#new-test') {
    // Only the two prefixed, tab-local stores for the chosen practice mode.
    // Replace the one-shot fragment so a reload keeps any pending penalty.
    raw.clear();
    deviceStorage('sessionStorage').clear();
    history.replaceState(null,'','#play');
  }
  if (!activePlayer(raw).id) {
    const file=await fetch('./data/bag-seed.json?v=ux-r451241r3').then(r=>r.json()).catch(()=>null);
    installPlayer(raw,file);
  }
  const id=activePlayer(raw).id;
  if (!id) return false;
  const store=playerStorage(raw,id);
  const book=createRoundBook({storage:store,sessionStorage:playerStorage(deviceStorage('sessionStorage'),id)});
  if(!book.active && !raw.getItem('started-432')){
    const first=routeTest==='pond'?2:trialStart;
    book.start({source:'course',mode:testCase==='competition'||(clubhouseTrial&&testCase==='score')?'distances':'casual',tracking:testCase!=='score',tee:'white',card:'men',playingHandicap:12,startHole:first,hole:first});
    // Use the same explicit calm preset for both maps in a Jamie trial.
    if(testCase==='jamie')book.round.configure({wind:{mph:0,deg:0,tempC:15,byHand:true,tempByHand:true}});
    if(routeTest==='return')startReturnTrial(book.round,store);
    if(trailTrial)startTrail(book,store,trailTrial);
    if(routeTest==='pond'){
      const round=book.round;
      const shot=round.mark({pos:teeReference(2,'white').point,lie:'tee',club:testCase==='jamie'?'3W':null,trackFinish:true,fix:{src:'placed'}});
      if(!shot||!round.edit(shot.id,{end:{x:.333,y:.71}})||!round.edit(shot.id,{penalty:1,waterRelief:true}))throw Error('Could not start the pond trial');
    }
    if(approachTrial){
      // A disposable, manually marked drive on the first fairway, 115 m out.
      // No live GPS or external player data is used for this example.
      const round=book.round;
      const shot=round.mark({pos:teeReference(1,'white').point,lie:'tee',club:'4i',trackFinish:true,fix:{src:'placed'}});
      if(!shot||!round.edit(shot.id,{end:{x:.41419,y:.39389}}))throw Error('Could not start the approach test');
      const prefs=JSON.parse(store.getItem(PREFS_KEY)||'{}');
      store.setItem(PREFS_KEY,JSON.stringify({...prefs,unit:'m'}))
    }
    raw.setItem('started-432','1')
  }
  return true;
}
