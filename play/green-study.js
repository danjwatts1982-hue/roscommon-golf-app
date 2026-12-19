// A throwaway green for Course guide. No live round, GPS, bag or score controller.
import {mountHoleView} from './first/hole-ui.js?v=ux-r451241r3';
import {HOLES} from './map.js?v=ux-r451241r3';
import {firstScreenLib as lib} from './caddie.js?v=ux-r451241r3';
import {teeReference} from './course.js?v=ux-r451241r3';
import {holeInfo,teeName} from './tee-cards.js?v=ux-r451241r3';

export function openGreenStudy({hole,tee,unit,trigger}) {
  if (!trigger?.isConnected || !HOLES[hole] || document.getElementById('landingStudy89')) return;
  const ref=teeReference(hole,tee);
  if (!ref) throw Error('Unknown tee');
  const dialog=document.createElement('dialog');
  dialog.id='landingStudy89';
  dialog.setAttribute('aria-label','Compare landings on Hole '+hole);
  dialog.style.cssText='position:fixed;inset:0;margin:auto;background:#0a110f;color:white;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;overflow:hidden;padding:0;border:none;box-sizing:border-box';
  dialog.innerHTML='<div style="width:100%;height:100%;visibility:hidden"></div><div style="position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:14px"><span role="status">Opening green…</span><button type="button" style="color:white;background:#20372e;border:1px solid #87978b;border-radius:12px;padding:12px;min-height:48px">Back to guide</button></div>';
  const frame=dialog.firstElementChild,notice=dialog.lastElementChild;
  const controller=new AbortController(),{signal}=controller;
  let handle,timeout;
  function close(){
    if(signal.aborted)return;
    controller.abort();clearTimeout(timeout);observer.disconnect();handle?.unmount();
    dialog.close();dialog.remove();
    if(trigger.isConnected)trigger.focus({preventScroll:true});
  }
  const observer=new MutationObserver(()=>{if(!trigger.isConnected)close()});
  observer.observe(document.body,{childList:true,subtree:true});
  for(const name of ['pagehide','hashchange','popstate','storage'])window.addEventListener(name,close,{signal});
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()},{signal});
  notice.querySelector('button').onclick=close;
  document.body.append(dialog);dialog.showModal();
  const active=()=>dialog.open&&!signal.aborted;
  const legacy=()=>{notice.querySelector('span').textContent='Green unavailable. Check your connection.'};
  timeout=setTimeout(legacy,16000);
  const started=()=>{
    if(!active())return;
    clearTimeout(timeout);notice.remove();frame.style.visibility='visible';
    frame.shadowRoot.getElementById('bkBack')?.focus({preventScroll:true});
  };
  const look={holeId:hole,playing:hole,returnLabel:'guide',ordinal:'Hole '+hole,done:false,
    reference:ref.referenceTee!==tee,hole:{shots:[],putts:null,gross:null,puttStart:null},from:ref.point,
    pin:null,unit:unit==='yd'?'yd':'m',card:holeInfo(hole,tee),tee,teeLabel:teeName(tee),name:'Guide',
    canPlay:true,tracking:false,track:false,plays:false,gps:{ok:false},profile:[],picked:false};
  try {
    handle=mountHoleView(frame,{active,legacy,started,open:close,holeId:hole,roundId:'study',look,
      discovery:true,lib,course:{...HOLES[hole],boundary:lib.boundaries(hole)}},hole);
  } catch(e){close();throw e}
}
