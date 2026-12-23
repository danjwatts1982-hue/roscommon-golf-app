// Fictional white-tee round. No player storage, GPS fixes or live recommendations.
import {HOLES, lieAt, distanceYards} from './map.js?v=ux-r451281r1';

const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
// Same projection as courseSurface44 and local434 in first/hole-ui.
export function survey(n,pin) {
  const h=HOLES[n], centre=n===1?149:n===2?176:Math.round(.365*h.heightM);
  const size=n<3?430:Math.max(280,Math.ceil((2*centre+100)/20)*20);
  const toMap=p=>valid(p)?[800+1600*(p.x-h.green.x)*h.widthM/size,800+1600*((p.y-h.green.y)*h.heightM-centre)/size]:null;
  const fromMap=([x,y])=>({x:h.green.x+(x-800)*size/(1600*h.widthM),y:h.green.y+((y-800)*size/1600+centre)/h.heightM});
  return {toMap,fromMap,green:toMap(pin)||toMap(h.green),tee:toMap(h.tee),art:'./first/'+(n===1?'course':n===2?'second':'hole-'+n)+'.webp'};
}

// [club, progress along the direct tee-to-centre line, lateral offset] in yards.
// The last approach finishes on the green. Leave small, individual putts to the cup.
const routes = [
  [['3-wood',221,-21],['Pitching wedge',-3,4]],
  [['Driver',237,19],['8-iron',333,-3],['Wedge',-16,-8],['Sand wedge',-1,1]],
  [['4-iron',204,7],['Pitching wedge',5,-3]],
  null, // Original fourth-hole example uses fixed points on the artwork.
  [['Driver',249,10],['9-iron',-8,3]],
  [['8-iron',-5,-14],['Sand wedge',-17,2],['Wedge',-1,-1]],
  [['3-wood',218,-7],['9-iron',353,-4],['Wedge',-5,-6]],
  [['Driver',240,9],['7-iron',-7,-14],['Sand wedge',-3,1]],
  [['7-iron',-16,9],['Sand wedge',-1,2]],
  [['Driver',249,-26],['8-iron',-5,10],['Sand wedge',-4,-1]],
  [['Driver',258,17],['7-iron',423,11],['Wedge',5,-7]],
  [['9-iron',-4,9]],
  [['Driver',250,-2],['9-iron',3,5]],
  [['Driver',248,5],['9-iron',-2,2]],
  [['Driver',233,3],['5-iron',408,-26],['Wedge',-16,-13],['Sand wedge',-2,-3]],
  [['Pitching wedge',-7,-4]],
  [['3-wood',222,11],['Pitching wedge',-15,-9],['Sand wedge',-1,3]],
  [['Driver',256,-34],['7-iron',-4,-6]]
];
const onePutt = new Set([2,4,6,9,14]);
const yard=.9144;
const lies={green:'Green',fairway:'Fairway',rough:'Rough',sand:'Bunker',water:'Water',tee:'Tee'};
function geometry(n){
  const h=HOLES[n],length=distanceYards(n,h.tee,h.green),map=survey(n);
  const at=(d,x)=>map.toMap({
    x:h.tee.x+(h.green.x-h.tee.x)*d/length+x*yard/h.widthM,
    y:h.tee.y+(h.green.y-h.tee.y)*d/length
  });
  const lie=p=>lieAt(n,map.fromMap(p));
  const dist=(a,b)=>distanceYards(n,map.fromMap(a),map.fromMap(b));
  const hit=p=>lie(p)==='green'||(h.par!==3&&lie(p)==='fairway');
  return {h,length,map,at,lie,dist,hit};
}
function strokes(n,g){
  const {length,map,at,lie,dist}=g;
  const lines=n===4?[['3-wood',[730,891]],['7-iron',[754,440]],['Wedge',[800,146]]]:
    routes[n-1].map(([name,d,x],i,all)=>[name,at(i===all.length-1||d<=0?length+d:d,x)]);
  if(!onePutt.has(n)){
    const leave=[.35,.72,.95,1.3][n%4];
    lines.push(['Putter',at(length+leave*Math.cos(n),leave*Math.sin(n))]);
  }
  lines.push(['Putter',n===4?[800,140]:map.green]);
  return lines.map(([name,b],i)=>{
    const a=i?lines[i-1][1]:map.tee,putt=name==='Putter';
    const role=putt?'putt':!i?'tee':dist(a,b)<50?'short':g.h.par===5&&i===1||n===2&&i===1?'layup':'approach';
    return {name,role,lie:i===lines.length-1?'Holed':lies[lie(b)],a,b,putt,
      dist:putt?Math.round(dist(a,b)*3)+' ft':Math.round(dist(a,b))+' yd'};
  });
}
function fourthCloud(g){
  const wood=[[730,891],[714,925],[743,856],[713,818],[735,958],[711,862],[753,812],[740,781],[628,869],[866,926]];
  const driver=[[716,739],[750,708],[705,684],[747,661],[755,749],[704,779],[610,715],[555,801],[845,761],[875,669]];
  return [wood,driver].flatMap((set,j)=>set.map((point,i)=>({
    point,name:j?'Driver':'3-wood',hit:g.hit(point),active:!i&&!j
  })));
}
// Two ten-shot samples per hole. Spread the clubs around realistic landing zones.
// The first dot is the actual sample drive. Classify every dot from the course rings.
function history(n,g,first){
  if(n===4)return fourthCloud(g);
  const {h,length,at,hit}=g;
  const short=h.par===3;
  const other=short?({6:'7-iron',9:'6-iron',12:'8-iron',16:'9-iron'})[n]:first.name==='Driver'?'3-wood':'Driver';
  const centre=[-21,-4,5,0,9,0,-6,-16,0,-4,17,0,-27,6,-23,0,31,-35][n-1];
  const samples=[{point:first.b,name:first.name,active:true,hit:hit(first.b)}];
  const offsets=[[-3,5],[6,-4],[2,11],[-12,-7],[10,1],[-6,-9],[0,-3],[4,6],[9,-11],[-7,1]];
  for(let j=0;j<2;j++){
    const name=j?other:first.name;
    const target=short?length+(j?5:-3):name==='Driver'?251:name==='4-iron'?204:219;
    for(let i=j?0:1;i<10;i++){
      const [x,y]=offsets[(i+n*3+j)%10],sign=(n+j)%2?1:-1;
      const along=target+y*(short ? .86 : 1.75), side=centre+x*sign*(short ? 1.06 : name==='Driver'?1.9:1.34);
      // Space the fictional examples at creation time, before classifying them.
      // Saved player locations are never offset in the renderer.
      let point=at(along,side);
      const overlaps=([x,y])=>samples.some(({point:[a,b],active})=>
        Math.hypot(x-a,y-b)<(short?16:27)*(active?1.25:1));
      for(let k=1;k<=140&&overlaps(point);k++){
        const angle=k*2.4, radius=Math.sqrt(k)*(short ? .93 : 2);
        point=at(along+radius*Math.cos(angle),side+radius*Math.sin(angle));
      }
      samples.push({point,name,hit:hit(point),active:false});
    }
  }
  return samples;
}
let sample;
export function demoCard(){
  if(sample)return sample;
  const holes={};
  for(let n=1;n<=18;n++){
    const g=geometry(n),par=g.h.par,shots=strokes(n,g),putts=shots.filter(s=>s.putt).length;
    const fairway=par!==3&&g.hit(shots[0].b);
    const gir=shots.slice(0,par-2).some(s=>s.lie==='Green');
    holes[n]={number:n,par,gross:shots.length,putts,shots,pin:shots.at(-1).b,
      cloud:history(n,g,shots[0]),fairway,gir};
  }
  const all=Object.values(holes),sum=(key,rows=all)=>rows.reduce((s,h)=>s+Number(h[key]),0);
  const nine=offset=>({gross:sum('gross',all.slice(offset,offset+9)),scored:9,holes:all.slice(offset,offset+9).map(h=>h.number)});
  sample={holes,state:{tee:'white'},out:nine(0),in:nine(9),total:sum('gross'),toPar:sum('gross')-sum('par'),scored:18,complete:true,
    putts:sum('putts'),puttHoles:18,fairways:{hit:sum('fairway'),of:all.filter(h=>h.par!==3).length},greens:{hit:sum('gir'),of:18}};
  return sample;
}
