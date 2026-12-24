import {renderMap, distanceYards, recordedPuttStart} from './map.js?v=ux-r451290r1';
import {HOLE_NUMBERS, ordinal} from './course.js?v=ux-r451290r1';
import {playOrder} from './rounds-book.js?v=ux-r451290r1';
import {roundCardHole} from './round-card.js?v=ux-r451290r1';
import {holeAudit, scoreAfterPuttEdit, teeEstimateLabel} from './round.js?v=ux-r451290r1';
import {holeFacts} from './facts.js?v=ux-r451290r1';
import {firstPuttOf, firstPuttWords, DROP_MISSING_SHORT} from './story-facts.js?v=ux-r451290r1';

// In-round quick logging, editable hole cards and confirmed gross scores.
const defaultClubs = ["Driver", "3W", "5W", "4H", "4i", "5i", "6i", "7i", "8i", "9i", "PW", "GW", "SW", "LW", "Putter"];
const lies = ["tee", "fairway", "rough", "sand", "fringe", "recovery", "green"];
const caps = value => value ? value.charAt(0).toUpperCase() + value.slice(1) : "";
const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const icon = (d, size=18, cls='') => '<svg aria-hidden="true" class="ic'+(cls?' '+cls:'')+'" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const glyph = {
  cross: icon('<g><path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/></g>', 18, 'ic-close'), check: icon('<g><circle cx="12" cy="12" r="8.5"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="m8 12.3 2.8 2.8L16 9.6"/></g>', 18, 'ic-saved'),
  pen: icon('<g><path d="m5 19 1-4L16 5l3 3L9 18z"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="m13.8 7.2 3 3"/></g>', 18, 'ic-edit'),
  add: icon('<path d="M12 5v14M5 12h14"/>'), sub: icon('<path d="M5 12h14"/>'),
  next: icon('<g><path d="m9.5 6 6 6-6 6"/></g>', 16, 'ic-chevron'), flag: icon('<g><path d="M7 20.5V4"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M7 4.5 17.5 8 7 11.5"/></g>', 18, 'ic-flag'),
  pin: icon('<g><path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11z"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="12" cy="10" r="2.3"/></g>', 18, 'ic-gps'),
  undo: icon('<g><path d="M9 6 5 10l4 4"/><path d="M5 10h9a4.5 4.5 0 0 1 0 9h-3"/></g>', 18, 'ic-undo'),
  finish: icon('<g><ellipse cx="12" cy="18" rx="8" ry="2.6"/><path d="M12 18V4.5"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M12 4.5 18 7l-6 2.5"/></g>', 18, 'ic-green'),
  history: icon('<g><rect x="5" y="3.500" width="14" height="17" rx="2.600"/><path d="M8.500 7.800h7"/><path d="M14 12.800h1.800M14 16h1.800"/></g><g style="stroke: var(--icon-accent, currentColor)"><circle cx="9.800" cy="14.400" r="2.500"/></g>', 18, 'ic-rounds'),
  club: icon('<g><path d="M8.5 9.5H16v9a2 2 0 0 1-2 2h-3.500a2 2 0 0 1-2-2z"/><path d="M8.5 14.2H16"/><path d="M16 11.5c2 .4 2.500 3.600 0 5"/><path d="M10.600 9.500V5.200"/></g><g style="stroke: var(--icon-accent, currentColor)"><path d="M13.600 9.500V4c1.500-.5 2.800.1 3.200 1.500"/></g>', 18, 'ic-bag')
};
const scoreName = (gross,par) => {
  if (par == null) return 'Score ' + gross;
  if (gross===1) return "Hole in one";
  return ({"-3":"Albatross","-2":"Eagle","-1":"Birdie","0":"Par","1":"Bogey","2":"Double bogey"})[gross-par] || (gross>par ? "+"+(gross-par) : String(gross-par));
};
function button(text, action, css="", disabled=false) {return '<button type="button" class="ss-btn '+css+'" data-ss="'+action+'"'+(disabled?" disabled":"")+'>'+text+'</button>'}
function choice(label, action, value, selected) {
  return '<button type="button" class="ss-choice" data-ss="'+action+'" data-value="'+safe(value)+'" aria-pressed="'+!!selected+'">'+safe(label)+'</button>';
}
function shotRepr(shot) {
  if (!shot.club) return "Club unrecorded";
  return safe(shot.club)+(shot.clubSource==="suggested" ? "?" : "");
}
export function undoDeleteLabel({index, shot}) {
  return "Undo delete · shot " + (index + 1) + (shot.club ? " · " + shot.club : "");
}
function group(title, inner) {
  return '<fieldset class="ss-field"><legend>'+safe(title)+'</legend>'+inner+'</fieldset>';
}

export function createSheets({
  round, onChange=()=>{}, moveShot=()=>{}, moveFinish=()=>{}, chooseShotPoint, onShotReviewExit=()=>{}, onHole=()=>{}, onAdvance=()=>{}, onTrackChip=()=>{}, requestRecording=()=>false,
  addShot=()=>{}, getPosition=()=>null, formatDistance=yd=>Math.round(yd)+" yd",
  getClubs=()=>defaultClubs, isEditing=()=>false, onFinish, onBackToRounds, onMoveFirstPutt, onEditPutts, getUnit=()=>"yd",
  getRoundLabel=()=>"Practice round", getRoundId=()=>"current", undoable=()=>{},
  removeRecordedShot=id=>round.remove(id)
}) {
  const modal=document.createElement("dialog");
  modal.className="ss-dialog";
  modal.setAttribute("aria-labelledby","ss-title");
  document.body.append(modal);
  const notice=document.createElement("section");
  notice.className="ss-notice";notice.hidden=true;
  notice.setAttribute("aria-label","Last marked shot");
  document.body.append(notice);
  const announce=document.createElement("span");
  announce.className="ss-sr";announce.setAttribute("role","status");announce.setAttribute("aria-live","polite");
  document.body.append(announce);
  let page=null, editedId=null, noticeId=null, after=null, currentDraft=null, deleteAsk=false, scoreDraft=null, noticeTimer=null;
  let trigger=null, displayedPage=null, reviewingShots=false;
  let onTrackChoice=null;
  const clubsInBag=()=>[...new Set(getClubs().filter(name=>typeof name==="string" && name.trim()))];
  const roundLabel=()=> isEditing()?"Past round · Editing":safe(getRoundLabel());
  const discrepancyAcknowledged=new Map();
  const n=()=>Number(round.state.hole);
  const par=()=>roundCardHole(round.state,n()).par;
  const nextHole=()=>{const order=playOrder(round.state);return order[order.indexOf(n())+1] ?? null;};
  const h=()=>round.hole(n());
  // 42.0.7 (item 14, D): a shot is named by its stroke number, as Shots, the receipt, the map and the screen reader name it
  // (a +1 on an earlier shot counts): the shot at index i of the hole, or the one a draft adds there.
  const strokeAt=i=>i+1+h().shots.slice(0,Math.max(0,i)).reduce((t,s)=>t+(Number(s.penalty)||0),0);
  const markedPutt=()=>recordedPuttStart(n(),h().puttStart);
  const dist=v=>Number.isFinite(v)?safe(formatDistance(v)):"";
  const byId=id=>h().shots.find(s=>s.id===id);
  function say(s){announce.textContent=s}
  function stopNoticeTimer(){if(noticeTimer!=null)clearTimeout(noticeTimer);noticeTimer=null;}
  function startNoticeTimer(){stopNoticeTimer();if(!notice.hidden && !notice.contains(document.activeElement))noticeTimer=setTimeout(hideNotice,8000);}
  function hideNotice(){stopNoticeTimer();notice.hidden=true;noticeId=null;}
  notice.addEventListener("pointerenter",stopNoticeTimer);
  notice.addEventListener("pointerleave",startNoticeTimer);
  notice.addEventListener("focusin",stopNoticeTimer);
  notice.addEventListener("focusout",()=>queueMicrotask(startNoticeTimer));
  function close(preserveReview=false){
    const leavingReview=modal.open && reviewingShots && !preserveReview;
    hideNotice();
    page=null;displayedPage=null;currentDraft=null;scoreDraft=null;editedId=null;after=null;onTrackChoice=null;
    if(modal.open)modal.close();
    if(leavingReview){reviewingShots=false;onShotReviewExit();}
  }
  function show(title, subtitle, body, foot="", headerAction="") {
    const samePage=modal.open && displayedPage===page;
    const scroll=samePage ? modal.querySelector(".ss-body")?.scrollTop || 0 : 0;
    const oldFocus=samePage && modal.contains(document.activeElement)? document.activeElement : null;
    const prevAction=oldFocus?.dataset.ss, prevValue=oldFocus?.dataset.value;
    displayedPage=page;
    if(!modal.open)trigger=document.activeElement;
    // The undo bar may be sitting in this sheet. Move it out before the sheet is redrawn.
    const undoBar=document.getElementById("undoBar");
    if(undoBar&&modal.contains(undoBar)){undoBar.hidden=true;document.body.append(undoBar);}
    modal.innerHTML='<div class="ss-grip" aria-hidden="true"></div><header class="ss-header"><div><p class="ss-meta">'+subtitle+'</p><h2 id="ss-title">'+title+'</h2></div>'+headerAction+button(glyph.cross,"close","ss-icon ss-close")+'</header><div class="ss-body">'+body+'</div>'+(foot?'<div class="ss-foot">'+foot+'</div>':'');
    modal.querySelector(".ss-close").setAttribute("aria-label","Close");
    const wasOpen=modal.open;
    if(!wasOpen)modal.showModal();
    if(!samePage && (wasOpen || headerAction))modal.querySelector(".ss-close").focus({preventScroll:true});
    modal.querySelector(".ss-body").scrollTop=scroll;
    if(prevAction) {
      const next=[...modal.querySelectorAll("[data-ss]")].find(el=>el.dataset.ss===prevAction && el.dataset.value===prevValue);
      if(next)next.focus({preventScroll:true});
    }
  }
  modal.addEventListener("cancel",e=>{
    if(page==="delete-shot"){e.preventDefault();keepShot();return;}
    if(page==="edit" || reviewingShots){
      e.preventDefault();if(page==="edit")leaveEdit();else close();return;
    }
    page=null;onTrackChoice=null;
  });
  modal.addEventListener("close",()=>{
    if(!modal.open && trigger?.isConnected && !trigger.closest("dialog") && !trigger.closest(".ss-notice"))trigger.focus({preventScroll:true});
  });
  modal.addEventListener("click",e=>{
    if(e.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom){
      if(page==="delete-shot")keepShot();
      else if(page==="edit")leaveEdit();
      else close();
    }
  });
  function marked(id){
    close();
    const s=byId(id);if(!s)return;
    notice.hidden=false;noticeId=id;
    startNoticeTimer();
    const no=strokeAt(h().shots.findIndex(el=>el.id===id));
    const sub=s.club?s.club+' · '+caps(s.lie):caps(s.lie);
    notice.innerHTML='<div class="ss-notice-top"><span class="ss-saved-mark">'+glyph.check+'</span><div><strong>Shot '+no+' started</strong><small>'+safe(sub)+'</small></div>'+button(glyph.undo+" Undo","undo-mark","ss-text")+button(glyph.cross,"hide-notice","ss-icon")+'</div>';
    notice.querySelector('.ss-icon').setAttribute('aria-label','Dismiss');
    say('Shot '+no+' started. Tap Finish shot at your ball.');
  }
  function chooseClub({lie,suggestion,onPick}){
    hideNotice();page="start-shot";onTrackChoice=onPick;
    const clubs=clubsInBag();
    const options=clubs.map(cl=>'<button type="button" class="ss-choice" data-ss="start-club" data-value="'+safe(cl)+'">'+safe(cl)+'</button>').join("");
    const suggested=suggestion&&clubs.includes(suggestion)?'<button type="button" class="ss-btn ss-primary ss-wide" data-ss="start-club" data-value="'+safe(suggestion)+'">Use '+safe(suggestion)+' · suggested</button>':"";
    show("Track shot","Hole "+n()+" · "+safe(caps(lie)),suggested+group("Club played",'<div class="ss-choices ss-clubs">'+options+'</div>'),button("Record club later","start-club","ss-quiet"));
  }
  function confirmShortShot(distance,onConfirm){
    hideNotice();page="short-shot";onTrackChoice=onConfirm;
    show("Finish here?","Hole "+n(),'<p class="ss-note">Your ball is '+dist(distance)+' from the recorded start. If you’ve reached it, save this position.</p>',button("Keep tracking","close","ss-secondary")+button("Save finish","finish-here","ss-primary"));
  }
  notice.addEventListener("click",e=>{
    const el=e.target.closest("[data-ss]"),a=el?.dataset.ss;
    if(a==="undo-mark" && noticeId){if(!round.undo())round.remove(noticeId);hideNotice();onChange();say("Shot removed.");}
    else if(a==="hide-notice")hideNotice();
  });
  function edit(id,origin="card"){
    hideNotice();const s=byId(id);if(!s)return;
    page="edit";editedId=id;after=origin;deleteAsk=false;
    currentDraft={club:s.club,clubSource:s.clubSource,lie:s.lie,penalty:Number(s.penalty)||0,drop:!!s.drop};
    const recap=round.recap().shots.find(row=>row.id===id);
    currentDraft.original={...currentDraft,pos:s.pos,end:recap.finish};
    currentDraft.pos=s.pos;currentDraft.end=recap.finish;
    renderEdit();
  }
  function draftIndex(){
    if(!currentDraft?.inserting)return h().shots.findIndex(row=>row.id===editedId);
    const anchor=currentDraft.afterId;
    if(anchor==null)return 0;
    const i=h().shots.findIndex(row=>row.id===anchor);
    return i<0 ? -1 : i+1;
  }
  function draftNewShot({pos,lie,afterId,onReturn,fromLanding,drop,silent}){
    if(!round.state.tracking)return;
    hideNotice();reviewingShots=true;page="edit";after="shotLog";editedId=null;deleteAsk=false;
    const anchorIndex=afterId==null?-1:h().shots.findIndex(row=>row.id===afterId);
    const prevShot=anchorIndex>=0?h().shots[anchorIndex]:null;
    const defaultDrop=typeof drop==="boolean"?drop:!!(prevShot && Number(prevShot.penalty)>0);
    currentDraft={inserting:true,afterId,pos,lie,club:null,clubSource:"unknown",penalty:0,drop:defaultDrop,onReturn,fromLanding,silent:!!silent};
    const index=draftIndex();
    if(index<0)return shotLog();
    const next=h().shots[index];
    currentDraft.end=next?.drop ? null : next?.pos || markedPutt() || null;
    currentDraft.original={...currentDraft};
    renderEdit();
    if(fromLanding)modal.querySelector("select[data-ss-club]")?.focus({preventScroll:true});
  }
  function leaveEdit(){
    const id=editedId, origin=after, onReturn=currentDraft?.onReturn;
    if(onReturn){close(true);reviewingShots=false;onReturn(id);return;}
    if(origin==="shotLog")shotLog();
    else if(origin==="card")card();
    else {close();return;}
    Array.from(modal.querySelectorAll('[data-ss="edit-shot"]')).find(row=>row.dataset.value===id)?.focus();
  }
  function placeDraftPoint(field){
    const draft=currentDraft,id=editedId,origin=after,roundId=getRoundId(),holeNumber=n(),opener=trigger;
    const number=strokeAt(draftIndex());
    close(true);
    chooseShotPoint({field,id,number,start:draft.pos,finish:draft.end,original:draft.inserting ? null : draft.original,fromLanding:!!draft.fromLanding,complete(point){
      if(n()!==holeNumber || getRoundId()!==roundId)return;
      if(!draft.inserting && !byId(id))return shotLog();
      if(draft.fromLanding && !draft.fromLanding.valid()){draft.onReturn?.();draft.fromLanding.onStale();return;}
      if(point)draft[field]={x:point.x,y:point.y};
      page="edit";editedId=id;after=origin;currentDraft=draft;deleteAsk=false;
      renderEdit();trigger=opener;
      modal.querySelector('[data-ss="'+(field==="pos"?"move":"move-finish")+'"]')?.focus();
    }});
  }
  function keepShot(){
    if(!currentDraft){
      const id=editedId, origin=after;
      if(origin!=="shotLog" && origin!=="card")return close();
      if(origin==="shotLog")shotLog();else card();
      Array.from(modal.querySelectorAll('[data-ss="delete-shot"]')).find(row=>row.dataset.value===id)?.focus();
      return;
    }
    page="edit";
    renderEdit();
    modal.querySelector('[data-ss="ask-delete"]')?.focus({preventScroll:true});
  }
  function backFromNested(){
    if(!modal.open || page!=="delete-shot")return false;
    keepShot();
    return true;
  }
  function confirmDelete(id,origin="map"){
    if(!byId(id))return;
    hideNotice();editedId=id;after=origin;currentDraft=null;
    askDeleteShot();
  }
  function askDeleteShot(){
    const shot=byId(editedId), index=draftIndex();
    if(!shot || index<0)return leaveEdit();
    page="delete-shot";
    const title="Delete shot "+strokeAt(index);
    const detail=shot.club ? safe(shot.club)+" · "+safe(caps(shot.lie)) : safe(caps(shot.lie));
    show(title+"?", "Hole "+n()+" · "+detail, '<p class="ss-note">Remove this shot from your map and shot log?</p>',
      button("Keep shot","keep-shot","ss-secondary")+button(title,"confirm-delete","ss-delete-confirm"));
    modal.querySelector('[data-ss="keep-shot"]').focus({preventScroll:true});
  }
  function renderEdit(){
    const idx=draftIndex();
    if(idx<0)return reviewingShots?shotLog():card();
    const c=currentDraft;
    const enabled=clubsInBag(), recorded=byId(editedId)?.club;
    const removed=recorded && !enabled.includes(recorded);
    const all=removed ? [recorded,...enabled] : enabled;
    let clubText="";
    if(removed)clubText='<p class="ss-note">'+safe(recorded)+' was recorded on this shot and is outside your current bag.</p>';
    else if(c.clubSource==="suggested" && round.state.mode==="casual")clubText='<p class="ss-note">Suggested — tap to confirm.</p>';
    const clubOpts=group("Club played",'<div class="ss-choices ss-clubs">'+all.map(cl=>choice(cl,"club",cl,c.club===cl)).join("")+choice("Club later","club","",!c.club)+'</div>'+clubText);
    const lieOpts=group("Starting lie",'<div class="ss-choices">'+lies.map(l=>choice(caps(l),"lie",l,c.lie===l)).join("")+'</div>');
    const penaltyOpts=group("Penalty strokes",'<div class="ss-choices">'+[0,1,2,3].map(p=>choice(p?"+"+p:"None","penalty",p,c.penalty===p)).join("")+'</div>');
    // A shot normally starts where the last one finished. A penalty drop is the one allowed break.
    const dropOpts=idx>0?group("Played from",'<div class="ss-choices">'+choice("Where the last shot finished","drop","0",!c.drop)+choice("A penalty drop","drop","1",!!c.drop)+'</div>'):"";
    const shot=byId(editedId);
    const origin=teeEstimateLabel(shot);
    const movingStart=origin && (shot.pos.x!==c.pos.x || shot.pos.y!==c.pos.y);
    const originNote=origin ? '<p class="ss-note">'+safe(origin)+(movingStart?'. Saving will use your new start.':'. Move the start to your tee to update the distance.')+'</p>' : '';
    if(chooseShotPoint){
      const detailsOpen=modal.querySelector("details[data-shot-details]")?.open;
      const options=["",...all].map(name=>'<option value="'+safe(name)+'"'+((c.club||"")===name?' selected':'')+'>'+safe(name||"Club later")+'</option>').join("");
      const picker='<label class="ss-club-picker">Club played<select data-ss-club>'+options+'</select></label>';
      if(c.fromLanding){
        const note='<p class="ss-note">Starts at shot '+strokeAt(idx-1)+'’s saved landing'+(c.end?' · '+dist(distanceYards(n(), c.pos, c.end)):'')+'.</p>';
        const position='<div class="ss-position">'+button(glyph.pin+(c.end?" Change landing":" Set landing on map"),"move-finish","ss-secondary")+'</div>';
        show("Add shot "+strokeAt(idx),"Hole "+n(),note+picker+position,
          button("Cancel","discard-edit","ss-secondary")+button("Save shot","save-edit","ss-primary",!c.end));
        return;
      }
      const confirmClub=c.clubSource==="suggested" ? button("Confirm "+safe(c.club),"confirm-club","ss-text") : "";
      const position='<div class="ss-position">'+button(glyph.pin+" Move start","move","ss-secondary")+button(glyph.pin+(c.end?" Move finish":" Set finish"),"move-finish","ss-secondary")+'</div>';
      const details='<details data-shot-details'+(detailsOpen?' open':'')+'><summary>Lie, penalty and drop</summary>'+lieOpts+penaltyOpts+dropOpts+'</details>';
      const remove=c.inserting ? "" : button("Delete shot","ask-delete","ss-header-delete ss-warn");
      const changes=[];
      if(c.original.club!==c.club)changes.push("Club: "+(c.original.club||"Unrecorded")+" to "+(c.club||"Unrecorded"));
      if(c.original.pos!==c.pos || c.original.end!==c.end){
        const from=c.original.end?(origin?"≈ ":"")+dist(distanceYards(n(),c.original.pos,c.original.end)):"Unmarked";
        const to=c.end?(origin && !movingStart?"≈ ":"")+dist(distanceYards(n(),c.pos,c.end)):"Unmarked";
        changes.push((c.original.pos!==c.pos?"Start moved":"")+(c.original.pos!==c.pos && c.original.end!==c.end?" · ":"")+(c.original.end!==c.end?"Finish moved":"")+" · "+from+" to "+to);
      }
      const review=changes.length?'<div class="ss-review-draft" aria-live="polite">'+changes.map(line=>'<p>'+safe(line)+'</p>').join("")+'</div>':"";
      const footer=button(c.inserting?"Cancel":"Discard changes","discard-edit","ss-secondary")+button(c.inserting?"Save shot":"Save changes","save-edit","ss-primary");
      show((c.inserting?"Add shot ":"Edit shot ")+strokeAt(idx),"Hole "+n()+" · Par "+(par()??"—"),originNote+picker+confirmClub+position+review+details,footer,remove);
      return;
    }
    const place='<div class="ss-card-tools">'+button(glyph.pin+" Move start","move","ss-secondary")+button(glyph.pin+(shot.end?" Move finish":" Set finish"),"move-finish","ss-secondary")+'</div><div class="ss-edit-tools">'+button(deleteAsk?"Confirm delete":"Delete shot",deleteAsk?"confirm-delete":"ask-delete","ss-quiet ss-warn")+'</div>';
    show("Edit shot "+strokeAt(idx),"Hole "+n()+" · Par "+(par()??"—"),originNote+clubOpts+lieOpts+penaltyOpts+dropOpts+place,button("Save changes","save-edit","ss-primary ss-wide"));
  }
  function makePatch() {
    const d=currentDraft, s=d?.original || byId(editedId);
    if(!s||!d)return {};
    const patch={};
    if(s.club!==d.club || (s.clubSource!==d.clubSource && d.clubSource==="confirmed"))patch.club=d.club;
    if(s.lie!==d.lie)patch.lie=d.lie;
    if(s.penalty!==d.penalty)patch.penalty=d.penalty;
    if(!!s.drop!==!!d.drop)patch.drop=!!d.drop;
    if(d.original)for(const field of ["pos","end"]){
      const from=s[field],to=d[field];
      if(to && (!from || from.x!==to.x || from.y!==to.y))patch[field]=to;
    }
    return patch;
  }
  // 42.0.7 (item 14, D): a saved hole score is the golfer's own. Adding or editing a shot here changes the shot record only;
  // 42.0.6 moved a score that agreed with the record along with it (2 shots + 2 putts = 4, add a shot: 5). Where the card and
  // the record then differ, the log says so and offers "Make it N" (and Shots "Update to N"), his choice.
  function commitEdit(){
    const p=makePatch(), changed=Object.keys(p).length>0;
    if(currentDraft?.inserting) {
      const d=currentDraft;
      if(draftIndex()<0)return false;
      round.batch(()=>{
        const shot=round.mark({pos:d.original.pos,lie:d.original.lie,club:d.club,penalty:d.penalty,drop:d.drop,afterId:d.afterId,allowDuplicate:true,time:Date.now(),fix:{src:"placed"}});
        if(!shot)return;
        editedId=shot.id;
        if(changed)round.edit(editedId,p);
      });
      if(editedId)d.fromLanding?.onSave(editedId);
      onChange();
      return !!editedId;
    }
    if(changed)round.edit(editedId,p);
    onChange();
    return changed;
  }
  function putts({atBall=false}={}){
    hideNotice();page="putts";
    setupScore(!!atBall,true);
  }
  function enterScore(){
    if(requestRecording(enterScore,'score'))return;
    hideNotice();page="score";setupScore(false,false);
  }
  function setupScore(atBall,isPuttFlow){
    const hole=h(), penalty=hole.shots.reduce((t,s)=>t+(Number(s.penalty)||0),0);
    const puttCount=hole.putts ?? (isPuttFlow?2:null);
    const start=atBall ? recordedPuttStart(n(),getPosition()) : null;
    const recon=hole.shots.length+(puttCount??0)+penalty;
    const estimate=round.state.tracking && hole.shots.length>0 && puttCount!==null;
    const adjustPutts = hole.gross == null ? estimate : Number.isInteger(hole.putts);
    scoreDraft={atBall:!!start,start:start ? {x:start.x,y:start.y} : null,capture:!!(start && !markedPutt()),putts:puttCount,gross:hole.gross??(estimate?recon:par()??5),auto:adjustPutts,isPuttFlow};
    renderScore();
  }
  function step(label,field,value,min,max){
    return '<div class="ss-counter"><span>'+label+'</span><div><button type="button" data-ss="step" data-value="'+field+':-1" aria-label="Decrease '+label.toLowerCase()+'" '+(value==null || value<=min?"disabled":"")+'>'+glyph.sub+'</button><output aria-live="polite">'+(value==null?"—":value)+'</output><button type="button" data-ss="step" data-value="'+field+':1" aria-label="Increase '+label.toLowerCase()+'" '+(value>=max?"disabled":"")+'>'+glyph.add+'</button></div></div>';
  }
  function renderScore(){
    const d=scoreDraft, hole=h();
    const p=hole.shots.reduce((a,s)=>a+(Number(s.penalty)||0),0);
    let body="";
    if(d.isPuttFlow && (markedPutt() || d.atBall)) {
      body+='<div class="ss-location">'+glyph.pin+'<div><strong>First-putt position</strong>';
      if(markedPutt())body+='<small>Marked at the ball</small></div></div>';
      else body+='<small>'+ (d.capture ? 'Current ball position' : 'Location unknown')+'</small></div>'+button(d.capture?"Entering later":"At my ball","capture","ss-text")+'</div>';
    } else if(d.isPuttFlow)body+='<p class="ss-note">Entering putts later leaves the first-putt location unknown.</p>';
    if(d.putts!=null)body+=step("Putts","putts",d.putts,0,30);
    else body+='<div class="ss-optional"><span>Putts <small>Optional</small></span>'+button(glyph.add+' Add putts','add-putts','ss-text')+'</div>';
    body+=step("Gross score","gross",d.gross,1,99);
    if(round.state.tracking && hole.shots.length && d.putts!=null)body+='<p class="ss-recon">'+hole.shots.length+' tracked '+(hole.shots.length===1?"shot":"shots")+' + '+d.putts+' '+(d.putts===1?"putt":"putts")+(p?' + '+p+' penalty '+(p===1?'stroke':'strokes'):'')+' = <strong>'+(hole.shots.length+d.putts+p)+'</strong></p>';
    if(d.isPuttFlow)body+='<div class="ss-chip-link">'+button('On the fringe? Track a chip','track-chip','ss-text')+'</div>';
    if(d.putts!=null && d.putts>d.gross-1)body+='<p class="ss-note ss-invalid" role="status">Putts can be at most your score minus one.</p>';
    show(d.isPuttFlow?"Putts on the "+ordinal(n()):"Enter your score","Hole "+n()+" · Par "+(par()??"—"),body,button('Save '+d.gross+' · '+safe(scoreName(d.gross,par())),'save-score','ss-primary ss-wide'));
    modal.querySelector('[data-ss="save-score"]').disabled=d.gross>99 || (d.putts!=null && d.putts>d.gross-1);
  }
  function commitScore(force=false){
    const d=scoreDraft;
    if(d.gross>99 || (d.putts!=null && d.putts>d.gross-1))return;
    const logged=h().shots.length+h().shots.reduce((t,s)=>t+(Number(s.penalty)||0),0)+(d.putts??0);
    // A score below what the shots add to is asked about first, never saved silently.
    if(!force && round.state.tracking && h().shots.length && d.putts!=null && d.gross<logged){
      page="score-low";
      show("Save "+d.gross+"?","Hole "+n()+" · Par "+(par()??"—"),'<p class="ss-prompt">Your shots add to <strong>'+logged+'</strong>. Save <strong>'+d.gross+'</strong>?</p><p class="ss-note">The hole is marked to check until the two agree.</p>',button("Back","score-back","ss-secondary")+button("Save "+d.gross,"score-force","ss-primary"));
      return;
    }
    const before = round.changes;
    round.batch(()=>{
      if(d.capture && d.start && d.putts>0 && !markedPutt())round.startPutting(d.start);
      round.saveScore({gross:d.gross,putts:d.putts});
    });
    onChange();say('Score '+d.gross+' saved for hole '+n());
    const r=round.recap();
    const reminderKey=getRoundId()+"."+n();
    if(round.state.tracking && r.difference!=null && r.difference>0 && discrepancyAcknowledged.get(reminderKey)!==r.gross+":"+r.trackedGross) {
      discrepancyAcknowledged.set(reminderKey,r.gross+":"+r.trackedGross);
      page="reconcile";
      const t='<p class="ss-prompt">Your card shows <strong>'+r.gross+'</strong>. The shot log adds up to <strong>'+r.trackedGross+'</strong>.</p><p class="ss-note">You can keep your score and fix the log later.</p>';
      show("Check this hole","Hole "+n()+" · score saved",t,button("Review shots","back-card","ss-secondary")+button("Keep my "+r.gross,"back-card","ss-primary")+(r.difference>0?button("Add missed shot","add-more","ss-quiet"):""));if(round.changes !== before) undoable('Score '+d.gross+' saved', 'Undo score');return;
    }
    card();
    if(round.changes !== before) undoable('Score '+d.gross+' saved', 'Undo score');
  }
  function shotLog(){
    reviewingShots=true;card(true);
  }
  function addFirstShot(){
    reviewingShots=true;askAdd();
  }
  function card(compact=false){
    hideNotice();page=compact?"log":"card";after=null;scoreDraft=null;currentDraft=null;
    const hole=h(), r=round.recap(n()), saved=r.gross!=null;
    const tabs='<div class="ss-hole-tabs" aria-label="Review hole">'+HOLE_NUMBERS.map(num=>'<button type="button" class="ss-choice'+(round.state.tracking&&holeAudit(round.hole(num)).mismatch?' ss-flagged':'')+'" data-ss="hole" data-value="'+num+'" aria-pressed="'+(n()===num)+'">'+num+'</button>').join("")+'</div>';
    const gross=saved?r.gross:"—";
    const scoreBand='<div class="ss-summary"><div><small>Gross score</small><strong>'+gross+'</strong></div><div><small>Par</small><strong>'+(par()??'—')+'</strong></div><div><small>Putts</small><strong>'+(r.putts??"—")+'</strong></div></div>';
    const hasPutts=Number.isInteger(r.putts) || !!r.puttStart || !!hole.paces;
    let puttRow="";
    if(hasPutts) {
      const unit=getUnit()==="m"?"m":"yd";
      const isZero=r.putts===0;
      const puttTitle=isZero?"0 putts":Number.isInteger(r.putts)?(r.putts+(r.putts===1?" putt":" putts")):"On the green";
      // 42.0.8 (item 3): the first putt holeFacts uses for this hole (measured > to a placed pin > paces > to the middle),
      // with its source in words; the hole's record is never measured again here.
      const first=isZero ? null : firstPuttWords(firstPuttOf(n(), hole), unit);
      const puttDist=first ? first.length : "";
      const puttSub=isZero ? "Holed out · Chip-in" : first ? "First putt · "+first.label : "On the green";
      const puttInner='<span class="ss-shot-no ss-putt-badge" aria-hidden="true">'+glyph.flag+'</span>'+
        '<span class="ss-log-club"><strong>'+safe(puttTitle)+'</strong><small>'+safe(puttSub)+'</small></span>'+
        '<span class="ss-log-distance">'+(puttDist ? safe(puttDist) : "—")+'</span>'+
        (onEditPutts ? '<span class="ss-log-edit">Edit</span>' : '');
      puttRow='<li class="ss-log-putts">'+(onEditPutts
        ? '<button type="button" data-ss="edit-putts" aria-label="Edit putts on Hole '+n()+'">'+puttInner+'</button>'
        : '<div class="ss-log-putts-static">'+puttInner+'</div>')+'</li>';
    }
    let list="";
    if(hole.shots.length || puttRow) {
      // 42.0.8 (item 1): a shot holeFacts flags (no drop recorded) says so in its row; its value is unchanged.
      const flagged=new Set(holeFacts(n(), hole).shots.filter(x=>x.dropMissing).map(x=>x.id));
      let estimatedTotal=false;
      const shotRows=r.shots.map((s,i)=>{
        const end=Object.hasOwn(s,"end")?null:r.shots[i+1]?.lie ?? (r.puttStart ? "green" : "");
        const pending=s.clubSource==="suggested" && s.club?' · Suggested':"";
        const lost=!!r.shots[i+1]?.drop;
        const to=s.end===null?' · Finish unmarked':lost?' · then a penalty drop':end?' to '+end:"";
        const number=strokeAt(i), id=safe(s.id);
        const remove='<button type="button" class="ss-log-delete" data-ss="delete-shot" data-value="'+id+'" aria-label="Delete shot '+number+'">Delete</button>';
        const length=dist(s.legYards);
        const origin=teeEstimateLabel(s);
        if(origin)estimatedTotal=true;
        const total=i>0 && Number.isFinite(s.cumulativeYards) ? '<small>'+(estimatedTotal?'≈ ':'')+dist(s.cumulativeYards)+' total</small>' : "";
        const from=origin || 'From '+(s.lie==='tee'?'the tee':String(s.lie||'').toLowerCase());
        return '<li class="ss-log-actions"><button type="button" data-ss="edit-shot" data-value="'+id+'"><span class="ss-shot-no">'+number+'</span><span class="ss-log-club"><strong>'+shotRepr(s)+'</strong><small>'+safe(from+to+pending)+(s.penalty?' · +'+s.penalty+' penalty':'')+(flagged.has(s.id)?'<span class="ss-drop-note" data-drop-missing> · '+safe(DROP_MISSING_SHORT)+'</span>':'')+'</small></span><span class="ss-log-distance">'+(origin && length?'≈ ':'')+(length||"—")+(s.approx && !origin && length?" ≈":"")+total+'</span><span class="ss-log-edit">Edit</span></button>'+remove+'</li>';
      }).join("");
      list='<div class="ss-list-head"><h3>Shot log</h3><span>Distance played</span></div><ol class="ss-log">'+shotRows+puttRow+'</ol>';
    } else if(round.state.tracking && !r.deletedShot)list='<p class="ss-empty">Mark a shot at your ball and it will appear here.</p>';
    if(r.deletedShot && round.state.tracking) {
      list+='<button type="button" class="ss-btn ss-secondary ss-wide" data-ss="restore-shot" data-value="'+safe(r.deletedShot.shot.id)+'">'+glyph.undo+' '+safe(undoDeleteLabel(r.deletedShot))+'</button>';
    }
    if(compact) {
      if(saved) {
        const parts=[];
        if(r.shots.length)parts.push(r.shots.length+(r.shots.length===1?" shot":" shots"));
        if(r.penalties)parts.push(r.penalties+(r.penalties===1?" penalty":" penalties"));
        if(Number.isInteger(r.putts))parts.push(r.putts+(r.putts===1?" putt":" putts"));
        const scoreLabel=scoreName(r.gross,par());
        const breakdown=parts.length ? '<span class="ss-log-total-parts">'+safe(parts.join(" + "))+'</span>' : '';
        list+='<div class="ss-log-total">'+breakdown+'<strong>Saved · '+r.gross+(scoreLabel?' · '+safe(scoreLabel):'')+'</strong></div>';
      }
      if(r.difference!=null && r.difference!==0 && round.state.tracking)list+='<div class="ss-mismatch"><span>Card '+r.gross+' · shots &amp; putts add to '+r.trackedGross+'</span>'+button('Make it '+r.trackedGross,'make-score','ss-text')+'</div>';
      if(round.state.tracking)list+=button(glyph.add+(hole.shots.length?" Add missed shot":" Add first shot"),"add-more","ss-text");
      show("Shots on Hole "+n(),roundLabel(),list,button("Done","close","ss-secondary ss-wide"));
      return;
    }
    if(r.difference!=null && r.difference!==0 && round.state.tracking)list+='<div class="ss-mismatch"><span>Card '+r.gross+' · shots add to '+r.trackedGross+'</span>'+button('Make it '+r.trackedGross,'make-score','ss-text')+'</div>';
    // A round saved before the chain rule may hold shots that do not join. Nothing is changed until Join is tapped.
    if(r.gaps.length && round.state.tracking){const g=r.gaps[0];list+='<div class="ss-mismatch ss-gap"><span>'+(g.toPutt?'Shot '+strokeAt(g.after-1)+' and the first putt':'Shots '+strokeAt(g.after-1)+' and '+strokeAt(g.after))+' do not join ('+dist(g.yards)+' apart)</span>'+button('Join','join','ss-text')+'</div>';}
    if(round.state.tracking){
      const editPutt=onMoveFirstPutt && (r.puttStart || hole.putts>0 || hole.shots.length>0) ?
        button(glyph.pin+(r.puttStart?" Move first putt":" Place first putt"),"move-putt","ss-text") : "";
      list+='<div class="ss-card-tools">'+button(glyph.add+" Add missed shot","add-more","ss-text")+editPutt+'</div>';
    }
    let foot=button(glyph.pen+(saved?" Edit score":" Enter score"),"enter-score",saved?"ss-secondary":"ss-primary");
    if(isEditing() && onBackToRounds)foot+=button(glyph.history+" Back to rounds","back-rounds","ss-primary");
    else if(saved && nextHole()===null && onFinish)foot+=button(glyph.finish+" Finish round","finish","ss-primary");
    else if(saved)foot+=button((nextHole()?"Play the "+ordinal(nextHole()):"Back to hole")+glyph.next,"advance","ss-primary");
    const mini=hole.shots.length?'<div class="ss-mini-map" role="img" aria-label="Recorded shots across hole '+n()+'"></div>':"";
    show(saved?(safe(scoreName(gross,par()))+" on the "+ordinal(n())):("Shots on the "+ordinal(n())),roundLabel(),tabs+scoreBand+mini+list,foot);
    if(mini)renderMap(modal.querySelector(".ss-mini-map"),{hole:n(),mode:"recap",shots:r.shots,puttStart:r.puttStart});
    const tabRow=modal.querySelector(".ss-hole-tabs"),tabNow=tabRow?.querySelector('[aria-pressed="true"]');
    if(tabRow&&tabNow)tabRow.scrollLeft=Math.max(0,tabNow.offsetLeft-tabRow.clientWidth/2+tabNow.offsetWidth/2);
  }
  function askAdd(){
    if(requestRecording(askAdd,'shot'))return;
    if(!h().shots.length){const origin=reviewingShots?"shotLog":"card";close(reviewingShots);addShot(null,origin);return;}
    page="add";
    const order=h().shots;
    let content='<p class="ss-note">Choose where the shot belongs. Then place its start on the map.</p><div class="ss-add-list">';
    content+=button('Before shot 1','insert-first','ss-secondary');
    order.forEach((s,i)=>{content+='<button class="ss-btn ss-secondary" type="button" data-ss="insert-after" data-value="'+safe(s.id)+'">After shot '+strokeAt(i)+' · '+shotRepr(s)+'</button>';});
    show("Add a missed shot","Hole "+n(),content+"</div>",button(reviewingShots?"Back to shots":"Back to card","back-card","ss-quiet"));
  }
  modal.addEventListener("click",e=>{
    const el=e.target.closest("[data-ss]");if(!el)return;
    const a=el.dataset.ss, v=el.dataset.value;
    if(page==="delete-shot"){
      if(a==="keep-shot" || a==="close")return keepShot();
      if(a==="confirm-delete"){
        const index=draftIndex(), number=strokeAt(index);
        if(index<0 || !removeRecordedShot(editedId))return leaveEdit();
        onChange();
        if(after==="shotLog" || after==="card"){
          leaveEdit();
          modal.querySelector('[data-ss="restore-shot"]')?.focus({preventScroll:true});
        }else {
          close();
          undoable("Shot "+number+" deleted");
        }
        say("Shot "+number+" deleted");
      }
      return;
    }
    if(a==="close" || a==="discard-edit"){if(page==="edit")leaveEdit();else close();return;}
    if((page==="start-shot" && a==="start-club") || (page==="short-shot" && a==="finish-here")){
      const fn=onTrackChoice;close();return fn?.(v||null);
    }
    if(a==="back-card")return reviewingShots?shotLog():card();
    if(a==="restore-shot" && (page==="log" || page==="card")){
      const restored=round.restoreDeletedShot(v);
      if(restored)onChange();
      card(page==="log");
      const nextUndo=modal.querySelector('[data-ss="restore-shot"]');
      const restoredRow=Array.from(modal.querySelectorAll('[data-ss="edit-shot"]')).find(row=>row.dataset.value===v);
      (nextUndo || restoredRow || modal.querySelector(".ss-close"))?.focus({preventScroll:true});
      say(restored ? "Shot "+strokeAt(h().shots.findIndex(shot=>shot.id===v))+" restored." : "The shot list changed. Check the log.");
      return;
    }
    if(a==="make-score"){const target=round.recap().trackedGross;if(target!=null && round.saveScore({gross:target})){onChange();card(page==="log");undoable('Score changed to '+target, 'Undo score');}return;}
    if(a==="join"){if(round.join()){onChange();card();undoable('Shots joined');}return;}
    if(page==="score-low"){
      if(a==="score-force")return commitScore(true);
      if(a==="score-back"){page=scoreDraft.isPuttFlow?"putts":"score";return renderScore();}
      return;
    }
    if(a==="hole"){const target=Number(v);if(target!==n()){onHole(target);if(n()!==target)round.configure({hole:target});onChange();}return card();}
    if(a==="edit-shot")return edit(v,page==="log"?"shotLog":"card");
    if(a==="delete-shot")return confirmDelete(v,page==="log"?"shotLog":"card");
    if(a==="enter-score")return enterScore();
    if(a==="add-more")return askAdd();
    if(a==="move-putt" && onMoveFirstPutt){close();return onMoveFirstPutt();}
    if(a==="edit-putts" && onEditPutts){const reviewedHole=n(), reviewedRoundId=getRoundId();reviewingShots=false;close(true);return onEditPutts({hole:reviewedHole, roundId:reviewedRoundId});}
    if(a==="back-rounds" && onBackToRounds){close();return onBackToRounds();}
    if(a==="finish" && !isEditing() && onFinish){close();return onFinish();}
    if(a==="insert-first" || a==="insert-after"){const origin=reviewingShots?"shotLog":"card";close(reviewingShots);return addShot(a==="insert-first"?null:v,origin);}
    if(a==="advance"){const next=nextHole();close();if(next)onAdvance(next);return;}
    if(a==="track-chip"){close();return onTrackChip();}
    if(page==="edit") {
      const flow=currentDraft.fromLanding;
      if(flow && (a==="move-finish" || a==="save-edit")){
        if(!flow.valid()){leaveEdit();flow.onStale();return;}
        if(a==="save-edit" && !currentDraft.end)return;
      } else if(flow)return;
      if(chooseShotPoint && (a==="move" || a==="move-finish"))return placeDraftPoint(a==="move"?"pos":"end");
      if(a==="confirm-club")currentDraft.clubSource="confirmed";
      else if(a==="club"){currentDraft.club=v||null;currentDraft.clubSource=v?"confirmed":"unknown";}
      else if(a==="lie")currentDraft.lie=v;
      else if(a==="drop")currentDraft.drop=v==="1";
      else if(a==="penalty")currentDraft.penalty=Number(v);
      else if(a==="ask-delete"){
        if(chooseShotPoint)return askDeleteShot();
        deleteAsk=true;
      }
      else if(a==="confirm-delete"){
        const at=h().shots.findIndex(s=>s.id===editedId), no=strokeAt(at);
        if(at<0 || !removeRecordedShot(editedId))return leaveEdit();
        onChange();say("Shot "+no+" deleted");if(reviewingShots)shotLog();else card();
        modal.querySelector('[data-ss="restore-shot"]')?.focus({preventScroll:true});
        return;
      }
      else if(a==="move"){const id=editedId;commitEdit();close();return moveShot(id);}
      else if(a==="move-finish"){const id=editedId;commitEdit();close();return moveFinish(id);}
      else if(a==="save-edit"){
        const no=strokeAt(draftIndex()),action=currentDraft.inserting?"added":"updated",silent=!!currentDraft.silent;
        const changed=commitEdit();say("Shot "+action);
        leaveEdit();
        if(changed && !flow && !silent)undoable("Shot "+no+" "+action);
        return;
      }
      else return;
      return renderEdit();
    }
    if(page==="putts" || page==="score"){
      if(a==="capture"){scoreDraft.capture=!scoreDraft.capture;return renderScore();}
      if(a==="add-putts" && scoreDraft.putts==null){scoreDraft.putts=2;return renderScore();}
      if(a==="step"){
        const [field,s]=v.split(":"),delta=Number(s), d=scoreDraft;
        if(field==="gross"){d.gross=Math.max(1,Math.min(99,d.gross+delta));d.auto=false;}
        else {
          const old=d.putts??0;d.putts=Math.max(0,Math.min(30,old+delta));
          // 42.0.7 (item 14, D): on a saved hole the proposed score follows the engine's rule (a corrected count fills a gap on
          // the card first); the sheet shows it on its Save button before anything is saved.
          const hh=h(), logged=round.state.tracking && hh.shots.length ? hh.shots.length+hh.shots.reduce((t,s)=>t+(Number(s.penalty)||0),0) : null;
          if(d.auto)d.gross=Number.isInteger(hh.gross) && Number.isInteger(hh.putts) ? Math.max(1,scoreAfterPuttEdit(hh.gross,hh.putts,d.putts,logged)) : Math.max(1,d.gross+d.putts-old);
        }
        return renderScore();
      }
      if(a==="save-score")return commitScore();
    }
  });
  modal.addEventListener("change",event=>{
    if(page!=="edit" || !event.target.matches("select[data-ss-club]"))return;
    currentDraft.club=event.target.value||null;
    currentDraft.clubSource=currentDraft.club?"confirmed":"unknown";
    renderEdit();modal.querySelector("select[data-ss-club]").focus({preventScroll:true});
  });
  // After an undo, redraw whatever sheet is open from the saved round.
  function refresh(){
    if(!modal.open)return;
    if(page==="log")return shotLog();
    if(page==="edit" && byId(editedId))return edit(editedId,after||"card");
    if(page==="card" || page==="edit" || page==="reconcile" || page==="add")return card();
    close();
  }
  return {marked,chooseClub,confirmShortShot,edit,confirmDelete,putts,enterScore,card,shotLog,addFirstShot,draftNewShot,backFromNested,close,refresh};
}
