// The same entry points serve the first tee, an existing profile and a returning guest.
import {esc, icon, openSheet, toast} from './ui.js?v=ux-r451317r1';
import {clubText} from './fix-sheet.js?v=ux-r451317r1';

const clubName = c => esc(c.label || clubText(c.name));
const countLabel = n => n + (n === 1 ? ' club' : ' clubs');
const unitValue = (yd, unit) => Number.isFinite(yd) ? String(Math.round(yd * (unit === 'm' ? .9144 : 1))) : '';
export function readyBag(bag, {attr, comp, tracking, caddieOn, unit}) {
  const active = bag.clubs().filter(c => c.enabled), n = active.length;
  const eligible = active.filter(c => c.group !== 'Putters'), saved = eligible.filter(c => c.carryYd != null);
  const review = bag.needsSelection(), complete = bag.configured(), size = saved.length;
  const heading = review ? 'Choose up to 14 clubs' :
    comp ? (n ? countLabel(n) + ' selected' : 'No clubs selected') :
    !size ? (unit === 'm' ? 'No personal distances yet' : 'No personal yardages yet') :
    size === 1 ? clubName(saved[0]) + ' · ' + unitValue(saved[0].carryYd,unit) + ' ' + unit :
    size + ' carries saved';
  const status = n ? (complete ? n+' of 14 clubs' : countLabel(n)+' saved') : '';
  const message = review ? 'All your clubs are safe. Choose which ones you’re carrying before tagging shots.' :
    comp ? (tracking ? 'Track now and add clubs later. No carries needed.' : 'No carries needed to start.') :
    !size && !n ? (tracking ? 'Start now and add clubs as you play. Club suggestions are off.' : 'You can start without entering any distances.') :
    [status,complete && eligible.length ? size + ' of ' + eligible.length + ' carries' : size===1 ? '1 carry saved' : '',size < 2 && caddieOn ? 'Suggestions off' : ''].filter(Boolean).join(' · ');
  const action = (id,txt) => '<button type="button" data-'+attr+'="'+id+'">'+txt+icon('chevron')+'</button>';
  return '<section class="bj-ready" aria-label="My bag"><div class="bj-kicker">'+icon('bag')+'My bag</div>'+
    '<h2>'+heading+'</h2><p>'+message+'</p><div class="bj-buttons">'+
    action('choose-clubs',n && complete ? 'Manage clubs' : 'Choose my clubs')+
    (!comp && !review && (!complete || eligible.length) ? action(attr==='fr'?'carries':'set-carries',
      size ? 'Edit carries' : unit==='m'?'Add a distance':'Add a yardage') : '')+'</div></section>';
}

// A blank field never erases a saved number. Saving an unchanged rounded metric
// display does not alter the underlying carry in yards.
export function quickEntry({bag, unit, stillMine, onSave, focusId}) {
  const complete = bag.configured();
  const eligible = bag.clubs().filter(c => c.group!=='Putters' && (c.enabled || (!complete && !c.stored)));
  const picked = new Set();
  const limit = unit === 'm' ? 457 : 500;
  const row = c => {
    picked.add(c.id);
    const val = unitValue(c.carryYd,unit);
    return '<div class="bj-carry"><label><span>'+clubName(c)+'</span><span class="bj-number">'+
      '<input type="number" step="any" min="1" max="'+limit+'" inputmode="decimal" enterkeyhint="next" placeholder="–" data-club="'+esc(c.id)+'" value="'+val+'">'+unit+'</span></label>'+
      (val ? '<button type="button" data-act="clear" aria-label="Clear '+clubName(c)+' carry">Clear</button>' : '')+'</div>';
  };
  const top = [eligible.find(c=>c.id===focusId),...eligible.filter(c=>c.carryYd!=null),...['Driver','7i','PW'].map(n=>eligible.find(c=>c.name===n)),...eligible];
  const initial = [...new Set(top.filter(Boolean))].slice(0,3).sort((a,b)=>eligible.indexOf(a)-eligible.indexOf(b));
  if(!initial.length){toast('Choose a club in My bag first.');return;}
  const options = () => '<option value="">+ Another club</option>'+eligible.filter(c=>!picked.has(c.id)).map(c=>'<option value="'+esc(c.id)+'">'+clubName(c)+'</option>').join('');
  const sheet = openSheet({name:'first-bag',scrim:true,label:'Your club carries',html:
    '<div class="sheet-head"><h2 class="sheet-title">Your club carries</h2><button class="sheet-x" type="button" data-act="close" aria-label="Close">'+icon('close')+'</button></div>'+
    '<p class="bj-copy">How far does the ball fly before it first lands? Leave any you don’t know blank.</p>'+
    '<div class="bj-flight" aria-hidden="true"><svg viewBox="0 0 310 72"><path d="M5 56Q130 -41 225 56" stroke="currentColor" fill="none" stroke-width="2"/><path d="M225 56Q243 28 260 56 Q271 40 280 56H305" stroke="currentColor" fill="none" stroke-dasharray="4 3"/><path d="M4 56H305" stroke="currentColor" opacity=".39"/><circle cx="225" cy="56" r="4" fill="currentColor"/></svg><span>Carry to first bounce</span></div>'+
    '<form class="bj-form" novalidate><div class="bj-fields">'+initial.map(row).join('')+'</div>'+
    '<select aria-label="Another club"'+(picked.size>=eligible.length?' hidden':'')+'>'+options()+'</select>'+
    '<p class="form-error" role="alert"></p><div class="bj-save"><button type="submit" class="btn btn-gold wide">Done</button></div></form>',
    onClick(act,b,me) {
      if(act==='close')me.close();
      if(act==='clear'){
        const input=b.parentElement.querySelector('input'), clear=input.dataset.clear!=='yes';
        input.dataset.clear=clear?'yes':'no';input.value=clear?'':input.defaultValue;
        b.textContent=clear?'Undo':'Clear';b.setAttribute('aria-label',b.textContent+' '+b.parentElement.querySelector('label span').textContent+' carry');
        update();
      }
    }});
  const form=sheet.body.querySelector('form'), select=form.querySelector('select');
  const err=form.querySelector('[role=alert]');
  const fields=()=>[...form.querySelectorAll('input')];
  const changed=()=>fields().filter(i=>i.dataset.clear==='yes'||i.validity.badInput||(i.value!=='' && (i.defaultValue===''||Number(i.value)!==Number(i.defaultValue))));
  function update(){
    err.textContent='';
    const n=changed().length;
    form.querySelector('button[type=submit]').textContent=n?'Save '+n+(n===1?' change':' changes'):'Done';
  }
  select.onchange=()=>{
    const c=eligible.find(c=>c.id===select.value);if(!c||picked.has(c.id))return;
    form.querySelector('.bj-fields').insertAdjacentHTML('beforeend',row(c));select.innerHTML=options();select.hidden=picked.size>=eligible.length;
    fields().at(-1).focus();
  };
  form.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target.matches('input')){
      const inputs=fields(), next=inputs[inputs.indexOf(e.target)+1];
      if(next){e.preventDefault();next.focus();next.select();}
    }
  });
  form.oninput=e=>{
    if(e.target.dataset.clear==='yes'){
      delete e.target.dataset.clear;
      const b=e.target.closest('.bj-carry').querySelector('button');
      b.textContent='Clear';b.setAttribute('aria-label','Clear '+b.parentElement.querySelector('label span').textContent+' carry');
    }
    update();
  };
  form.onsubmit=e=>{
    e.preventDefault();
    if(!stillMine()){sheet.close();return;}
    const inputs=changed();
    if(!inputs.length){sheet.close();return;}
    const invalid=inputs.find(i=>!i.validity.valid || i.valueAsNumber===0);
    if(invalid){err.textContent='Enter a carry between 1 and '+limit+' '+unit+'.';invalid.focus();return;}
    const rows=inputs.map(i=>({id:i.dataset.club,carryYd:i.dataset.clear==='yes'?null:i.valueAsNumber/(unit === 'm' ? .9144 : 1)}));
    const r=bag.saveQuick(rows);
    if(!r.ok){err.textContent=r.error;return;}
    sheet.close('saved');onSave(rows);
  };
}

// Older cards could label an automatic suggestion as confirmed. Never build
// a personal bag from those records. Only count explicit tags on new cards.
function taggedClubs(entry,bag){
  if(!entry?.finishedAt||entry.source!=='course'||!entry.explicitClubTags||entry.state?.tracking===false)return [];
  const uses=new Map();
  for(const hole of Object.values(entry.state.holes||{}))for(const s of hole.shots||[]){
    if(!s.club||s.clubSource!=='confirmed'||s.drop)continue;
    const c=bag.find(s.club);
    if(!c)continue;
    const row=uses.get(c.id)||{...c,count:0};
    row.count++;uses.set(c.id,row);
  }
  return [...uses.values()].sort((a,b)=>b.count-a.count);
}
export function latestTaggedRound(entries){
  return entries.filter(e=>e.source==='course'&&e.finishedAt&&e.explicitClubTags&&e.state?.tracking!==false)
    .sort((a,b)=>new Date(b.finishedAt)-new Date(a.finishedAt))[0];
}
export function nextCarryPrompt(entry,bag){
  if(!entry||bag.seedState().skipPrompt===entry.id)return null;
  const club=taggedClubs(entry,bag).find(c=>c.enabled&&c.group!=='Putters'&&c.carryYd==null);
  return club?{id:club.id,count:club.count,roundId:entry.id}:null;
}
const skipKey='roscommon.last-skipped-club-draft.v1';
export function offerSavedClubs(container,{entry,bag,storage,stillMine,onSave}){
  if(!container||bag.configured()||!entry||container.querySelector('.bj-offer'))return;
  try {if(storage.getItem(skipKey)===entry.id)return;}catch{}
  const picks=taggedClubs(entry,bag);
  const known=bag.clubs().filter(c=>c.enabled);
  const candidates=picks.filter(c=>!c.enabled);
  if(!candidates.length)return;
  const button=document.createElement('button');
  button.type='button';button.className='bj-offer';
  button.innerHTML=icon('bag')+'<span><b>Keep '+(candidates.length===1?'this club':'these clubs')+'?</b><small>Review '+countLabel(candidates.length)+' you used</small></span>'+icon('chevron');
  container.prepend(button);
  button.onclick=()=>{
    if(!stillMine()||bag.configured()){button.remove();return;}
    const space=14-known.length;
    const view=openSheet({name:'save-clubs16',scrim:true,label:'Keep your clubs',html:
      '<div class="sheet-head"><h2 class="sheet-title">Keep '+(candidates.length===1?'this club':'these clubs')+'?</h2><button class="sheet-x" type="button" data-act="close" aria-label="Close">'+icon('close')+'</button></div>'+
      '<p class="bj-copy">Your score is saved. Choose the clubs you want in My bag for next time.</p>'+
      (known.length?'<p class="bj-copy">'+countLabel(known.length)+' already saved. Your carries will stay the same.</p>':'')+
      (candidates.length>space?'<p class="bj-copy">Choose up to '+space+' more for your playing bag. You can keep the rest in Other clubs.</p>':'')+
      '<div class="bj-keeps">'+candidates.map(c=>'<label><input type="checkbox" value="'+esc(c.id)+'" '+(candidates.length<=space?'checked':'')+'><b>'+clubName(c)+'</b><small>'+c.count+(c.count===1?' shot':' shots')+'</small></label>').join('')+'</div>'+
      (candidates.length>space?'<label class="bj-extra"><input type="checkbox" data-extra> Save unselected clubs in Other clubs</label>':'')+
      '<p class="form-error" role="alert"></p><div class="bj-save"><button type="button" data-act="save-bag" class="btn btn-gold wide"></button>'+
      '<button class="btn btn-quiet wide" type="button" data-act="skip">Skip for now</button></div>',
      onClick(act,b,me){
        if(act==='close'){me.close();return;}
        if(!stillMine()||bag.configured()||known.map(c=>c.name).join('\u0000')!==bag.names().join('\u0000')){me.close();button.remove();return;}
        if(act==='skip'){
          try{storage.setItem(skipKey,entry.id);}catch{}
          me.close();button.remove();return;
        }
        if(act!=='save-bag')return;
        const ids=selected(),keepIds=keepSpares()?candidates.map(c=>c.id):[];
        if(ids.length>space||(!ids.length&&!keepIds.length))return;
        const result=bag.select([...known.map(c=>c.id),...ids],{keepIds});
        if(!result.ok){me.body.querySelector('[role=alert]').textContent=result.error;return;}
        me.close('saved');button.remove();onSave();
        if(!bag.hasUnsavedChanges)toast('My bag updated · '+countLabel(bag.names().length)+' selected');
      }
    });
    const selected=()=>[...view.body.querySelectorAll('.bj-keeps input:checked')].map(e=>e.value);
    const keepSpares=()=>!!view.body.querySelector('[data-extra]:checked');
    function update(){
      const n=selected().length, save=view.body.querySelector('[data-act=save-bag]');
      save.disabled=n>space||(!n&&!keepSpares());
      save.textContent=n>space?'Choose up to '+space:keepSpares()?'Save selection and spares':n?'Save '+countLabel(n)+' to My bag':'Choose clubs to keep';
      view.body.querySelectorAll('.bj-keeps input').forEach(el=>{el.disabled=n>=space&&!el.checked;});
    }
    view.body.onchange=update;update();
  };
}
