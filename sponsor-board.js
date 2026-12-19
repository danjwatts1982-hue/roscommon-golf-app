import {holes, guideScorecard} from './course-guide.js?v=ux-r451241r3';

const sampleSponsor = {name:'Lough & Links', disclosure:'Sample sponsor'};
const teeNames = {red:'Red', green:'Green', white:'White', blue:'Blue'};

export function createSponsorBoard({number, tee='white', unit='yd', scorecard}) {
  const hole = holes.find(item=>item.number===Number(number));
  if (!hole) throw new RangeError('Choose a hole from 1 to 18.');
  const colour = Object.hasOwn(teeNames,tee) ? tee : 'white';
  const teeName = teeNames[colour];
  const metric = unit==='m';
  const distance = (metric ? hole.metres : hole.yards)[colour];
  const card = scorecard || guideScorecard(colour);
  const par = card.pars[hole.number - 1] ?? '—';
  const strokeIndex = card.indexes[hole.number - 1];

  const board = document.createElement('div');
  board.className = 'sponsor-board';
  board.setAttribute('role','img');
  board.setAttribute('aria-label','Roscommon Golf Club. Hole '+hole.number+', par '+par+', stroke index '+(strokeIndex ?? 'unavailable')+', '+card.label+
    ', '+teeName.toLowerCase()+' tee, '+distance+(metric?' metres. ':' yards. ')+
    sampleSponsor.disclosure+', '+sampleSponsor.name+'.');
  // The posts terminate at the bottom of the projection's 560 × 430 plane.
  board.innerHTML = '<div class="sponsor-board-post left" aria-hidden="true"></div>'+
    '<div class="sponsor-board-post right" aria-hidden="true"></div>'+
    '<div class="sponsor-board-frame" aria-hidden="true">'+
      '<div class="sponsor-board-card">'+
        '<div class="sponsor-board-numbers">'+
          '<div class="sponsor-board-hole"><span class="sponsor-board-caption">Hole</span><strong>'+hole.number+'</strong></div>'+
          '<div class="sponsor-board-par"><span class="sponsor-board-caption">Par</span><strong>'+par+'</strong></div>'+
          '<div class="sponsor-board-index"><span class="sponsor-board-caption">S.I.</span><strong>'+(strokeIndex ?? '—')+'</strong></div>'+
          '<div class="sponsor-board-length"><span class="sponsor-board-caption"><i class="sponsor-board-tee '+colour+'"></i>'+teeName+' tee</span>'+
            '<strong>'+distance+'<small>'+(metric?'m':'yd')+'</small></strong></div>'+
        '</div>'+
        '<div class="sponsor-board-partner">'+
          '<div class="sponsor-board-lockup"><span class="sponsor-board-mark">'+
            '<i class="sponsor-board-ridge"></i><i class="sponsor-board-water"></i></span>'+
            '<span class="sponsor-board-name"></span></div>'+
          '<span class="sponsor-board-disclosure"></span>'+
        '</div>'+
        '<div class="sponsor-board-club">Roscommon Golf Club</div>'+
      '</div>'+
    '</div>';
  board.querySelector('.sponsor-board-name').textContent = sampleSponsor.name;
  board.querySelector('.sponsor-board-disclosure').textContent = sampleSponsor.disclosure;
  return board;
}
