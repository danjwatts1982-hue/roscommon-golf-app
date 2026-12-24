import {bindMapPinch} from '../map-pinch.js?v=ux-r451290r1';
// Camera anchors and flag vertices are specific to each surveyed Blender export.
import './blender-orbit.js?v=ux-r451290r1';
import survey4 from '../../survey/hole-4.js?v=ux-r451290r1';
import survey5 from '../../survey/hole-5.js?v=ux-r451290r1';
import survey6 from '../../survey/hole-6.js?v=ux-r451290r1';
import survey7 from '../../survey/hole-7.js?v=ux-r451290r1';
import survey8 from '../../survey/hole-8.js?v=ux-r451290r1';
import survey10 from '../../survey/hole-10.js?v=ux-r451290r1';
import survey11 from '../../survey/hole-11.js?v=ux-r451290r1';
import survey12 from '../../survey/hole-12.js?v=ux-r451290r1';
import survey13 from '../../survey/hole-13.js?v=ux-r451290r1';
import survey14 from '../../survey/hole-14.js?v=ux-r451290r1';
import survey15 from '../../survey/hole-15.js?v=ux-r451290r1';
import survey16 from '../../survey/hole-16.js?v=ux-r451290r1';
import survey17 from '../../survey/hole-17.js?v=ux-r451290r1';
import survey18 from '../../survey/hole-18.js?v=ux-r451290r1';
import {HOLES,drawAimLine,canDragLanding,drawLandingCue,drawShotTags,drawGreenEntry,hitsReviewFlag,openLandingAt,openLandingId,paintedLandingsAt,previewShotStart,shotLandingPoints,startLandingDrag,suppressLandingClick} from '../map.js?v=ux-r451290r1';
function orbitMesh(file) {
  return {url: new URL('../../ground-models/' + file, import.meta.url)};
}
function mappedMesh(number, packedBytes, variant = 'mapped') {
  return {
    url: new URL('../../ground-models/hole'+number+'-'+variant+'-orbit.bin.gz', import.meta.url),
    parts: [1,2,3,4].map(part => new URL('./hole'+number+'-mesh-'+part+'.json', import.meta.url)),
    packedBytes
  };
}

const scenes = {1: {
  tee: [1.6, 20.4, 9.7], centre: [296, 0, 4.7], landing: [199, -0.39, 5.33],
  standOnTee: true,
  mesh: {
    url: new URL('../../model/hole1-orbit.bin.gz?v=ux-r451290r1', import.meta.url),
    parts: [1,2,3,4].map(n => new URL('../../model/hole1-mesh-' + n + '.json?v=ux-r451290r1', import.meta.url)),
    packedBytes: 3096116
  },
  pinMesh: {firstVertex:30837, vertices:200, firstTriangle:35578, triangles:126}
}, 2: {
  tee: [0, 0, 4.81], centre: [339.7, 0, 12.044], landing: [203.8, 0, 7.912],
  standOnTee: true,
  mesh: HOLES[2].groundMesh,
  pinMesh: {firstVertex:95744, vertices:200, firstTriangle:104200, triangles:126}
}, 3: {
  tee: [0, 0, 12.27], centre: [299.69, 0, 8.15], landing: [165, 2.46, 9.89],
  standOnTee: true,
  mesh: {
    url: new URL('../../model/hole3-mapped-orbit.bin.gz', import.meta.url),
    parts: [1,2,3,4].map(n => new URL('../../model/hole3-mesh-' + n + '.json', import.meta.url)),
    packedBytes: 1872169
  },
  pinMesh: {firstVertex:44759, vertices:200, firstTriangle:64149, triangles:126}
}, 4: {
  tee: [0, 0, 6.69], centre: [460.04, 0, 7.531], landing: [275, -24.9, 8.002],
  standOnTee: true,
  mesh: mappedMesh(4, 2626882),
  pinMesh: {firstVertex:56706, vertices:200, firstTriangle:90607, triangles:126}
}, 5: {
  tee: [0, 0, 6.85], centre: [361.02, 0, 10.931], landing: [216.6, 4.6, 11.183],
  standOnTee: true,
  mesh: mappedMesh(5, 1862363),
  pinMesh: {firstVertex:39890, vertices:200, firstTriangle:61570, triangles:126}
}, 6: {
  tee: [0, 0, 11.61], centre: [144.71, 0, 12.261], landing: [86.826, 0, 11.948],
  standOnTee: true,
  mesh: mappedMesh(6, 1060824),
  pinMesh: {firstVertex:18023, vertices:200, firstTriangle:27080, triangles:126}
}, 7: {
  tee: [0, 0, 11.7], centre: [407.78, 0, 8.176], landing: [244.7, 0, 10.1],
  standOnTee: true,
  mesh: mappedMesh(7, 2222208),
  pinMesh: {firstVertex:57265, vertices:200, firstTriangle:84388, triangles:126}
}, 8: {
  tee: [0, 0, 7.3], centre: [388.55, 0, 11.8], landing: [227.5, -21, 11.834],
  standOnTee: true,
  mesh: mappedMesh(8, 3583002, 'shed'),
  pinMesh: {firstVertex:64217, vertices:200, firstTriangle:82112, triangles:126}
}, 9: {
  tee: [0, 0, 10], centre: [160.3, 0, 4.79], landing: [96.2, 0, 5.29],
  standOnTee: true,
  mesh: {
    url: new URL('../../ground-models/hole9-orbit.bin.gz?v=ux-r451290r1', import.meta.url),
    parts: [1,2,3,4].map(n => new URL('./hole9-mesh-' + n + '.json?v=ux-r451290r1', import.meta.url)),
    packedBytes: 1883359
  },
  pinMesh: {firstVertex:6575, vertices:200, firstTriangle:10622, triangles:126}
}, 10: {
  tee: [0, 0, 5.1], centre: [405.97, 0, 13.77], landing: [243.6, 0, 9.7],
  standOnTee: true,
  mesh: orbitMesh('hole10-mapped-orbit.bin.gz')
}, 11: {
  tee: [0, 0, 14.1], centre: [448.7, 0, 5.52], landing: [269.2, 0, 9.0],
  standOnTee: true,
  mesh: orbitMesh('hole11-green-orbit.bin.gz')
}, 12: {
  tee: [0, 0, 5.5], centre: [153.78, 0, 4.63], landing: [92.3, 0, 3.69],
  standOnTee: true,
  mesh: {
    url: new URL('../../ground-models/hole12-roadside-orbit.bin.gz', import.meta.url),
    parts: [1,2,3,4].map(n => new URL('./hole12-mesh-' + n + '.json', import.meta.url)),
    packedBytes: 1773520
  },
  pinMesh: {firstVertex:54338, vertices:200, firstTriangle:66900, triangles:126}
}, 13: {
  tee: [0, 0, 4.6], centre: [396.61, 0, 13.515], landing: [238.0, 0, 11.5],
  standOnTee: true,
  mesh: orbitMesh('hole13-mapped-orbit.bin.gz')
}, 14: {
  tee: [0, 0, 13.6], centre: [367.58, 0, 4.67], landing: [220.5, 0, 10.4],
  standOnTee: true,
  mesh: orbitMesh('hole14-mapped-orbit.bin.gz')
}, 15: {
  tee: [0, 0, 4.8], centre: [475.11, 0, 13.199], landing: [285.1, 0, 13.3],
  standOnTee: true,
  mesh: orbitMesh('hole15-mapped-orbit.bin.gz')
}, 16: {
  tee: [0, 0, 12.15], centre: [122.586, 0, 11.903], landing: [73.55, 0, 11.60],
  standOnTee: true,
  mesh: mappedMesh(16, 1765267),
  pinMesh: {firstVertex:30835, vertices:200, firstTriangle:49799, triangles:126}
}, 17: {
  tee: [0, 0, 12.7], centre: [333.42, 0, 6.944], landing: [200.1, 0, 11.4],
  standOnTee: true,
  mesh: orbitMesh('hole17-mapped-orbit.bin.gz')
}, 18: {
  tee: [0, 0, 6.4], centre: [383, 0, 7.3], landing: [229.8, 0, 5.7],
  standOnTee: true,
  mesh: orbitMesh('hole18-orbit.bin.gz')
}};
const groundSurveys = {4:survey4, 5:survey5, 6:survey6, 7:survey7, 8:survey8, 10:survey10, 11:survey11, 12:survey12, 13:survey13, 14:survey14, 15:survey15, 16:survey16, 17:survey17, 18:survey18};

function inside(point,ring) {
  let result=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [x,y]=ring[i],[px,py]=ring[j];
    if ((y>point.y)!==(py>point.y) && point.x<(px-x)*(point.y-y)/(py-y)+x) result=!result;
  }
  return result;
}

// The survey and mesh use along-course and across-course metres from the same origin.
function surveyMetres(hole,point) {
  return [hole.source.top-point.y*hole.heightM,(point.x-.5)*hole.widthM+hole.source.mid];
}

function groundSurvey(view) {
  const {hole,point,goal}=view || {};
  const survey = groundSurveys[hole?.number];
  const elevation = survey
    ? {startAlong:survey.gridStartAlong ?? -20, startRight:survey.gridStartRight ?? -40, step:survey.gridStep ?? 4, rows:survey.rows}
    : hole?.elevation;
  if(!scenes[hole?.number] || !hole.source || !elevation) return {error:'Surveyed terrain is unavailable for this hole.'};
  function surveyed(p, clampMarginM = 0) {
    if(!p || ![p.x,p.y].every(v=>Number.isFinite(v) && v>=0 && v<=1))return null;
    // Same frame as play-terrain: [along, right] in metres.
    let [s,t]=surveyMetres(hole,p);
    const maxS = elevation.startAlong + (elevation.rows.length - 1) * elevation.step;
    const maxT = elevation.startRight + (elevation.rows[0].length - 1) * elevation.step;
    if (clampMarginM > 0) {
      if (s < elevation.startAlong - clampMarginM || s > maxS + clampMarginM ||
          t < elevation.startRight - clampMarginM || t > maxT + clampMarginM) return null;
      s = Math.max(elevation.startAlong + 0.5, Math.min(maxS - 0.5, s));
      t = Math.max(elevation.startRight + 0.5, Math.min(maxT - 0.5, t));
    }
    const row=(s-elevation.startAlong)/elevation.step,col=(t-elevation.startRight)/elevation.step;
    if(!Number.isFinite(row)||!Number.isFinite(col)||row<0||col<0||
      row>elevation.rows.length-1||col>elevation.rows[0].length-1)return null;
    return [s,t];
  }
  const origin=surveyed(point, 35), target=surveyed(goal, 12);
  if(!origin)return {error:'Choose a position inside the surveyed part of Hole '+hole.number+'.'};
  if(!target)return {error:'The selected goal is outside the Hole '+hole.number+' survey.'};
  if(hole.rings.water.some(ring=>inside(point,ring)))return {error:'This spot is in the pond. Choose a spot on land.'};
  const tee=hole.number===12 ? surveyed(hole.tee) : null;
  const atTee=tee && Math.hypot(origin[0]-tee[0],origin[1]-tee[1])<=3;
  return {origin,target,atTee,aim:surveyed(view.aim),aimKind:view.aimKind, aimInWater:view.aimInWater===true,
    aimLabel:typeof view.aimLabel==='string' && view.aimLabel.trim() ? view.aimLabel.trim() : 'Aim'};
}

export function mountModel(stage, preset, unit, status, groundView, holeNumber = 1, onTour) {
  const hole=HOLES[holeNumber], baseline=scenes[holeNumber];
  const tee=groundSurvey({hole, point:hole.tee, goal:hole.green}).origin;
  // The orbit viewer fits the camera to the mesh surface under this survey coordinate.
  const scene={...baseline, mesh:hole.groundMesh ?? baseline.mesh,
    tee:tee ? [...tee,baseline.tee[2]] : baseline.tee};
  const tagState={host:stage,shotTags:new Map(),options:{},markers:[]};
  const controlsAbort=new AbortController();
  let groundLine = null, groundLineKey = null;
  let groundCtx = {hazards: [], aimBadge: null, sky: 'overcast'}, groundCtxKey = '';
  let groundElevPill = null, groundResetBtn = null;
  let overlay, records=[], anchors=[], shotKey='', currentCamera, pin=hole.green;
  tagState.redrawLanding=()=>{if(currentCamera)drawShots(currentCamera);};
  function drawPill(ctx, x, y, text, {bg, border, dot, textColor = '#fffdf5'} = {}) {
    ctx.save();
    ctx.font = '700 12px "DM Sans", system-ui, sans-serif';
    const padX = 9, dotSpace = dot ? 11 : 0, tw = ctx.measureText(text).width;
    const w = Math.ceil(tw + padX * 2 + dotSpace), h = 24, r = 12;
    const left = Math.round(x - w / 2), top = Math.round(y - h / 2);
    ctx.beginPath();
    ctx.moveTo(left + r, top); ctx.lineTo(left + w - r, top); ctx.quadraticCurveTo(left + w, top, left + w, top + r);
    ctx.lineTo(left + w, top + h - r); ctx.quadraticCurveTo(left + w, top + h, left + w - r, top + h);
    ctx.lineTo(left + r, top + h); ctx.quadraticCurveTo(left, top + h, left, top + h - r);
    ctx.lineTo(left, top + r); ctx.quadraticCurveTo(left, top, left + r, top); ctx.closePath();
    ctx.fillStyle = bg; ctx.fill();
    if (border) { ctx.lineWidth = 1.25; ctx.strokeStyle = border; ctx.stroke(); }
    if (dot) {
      ctx.beginPath(); ctx.arc(left + padX + 3, top + h / 2, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = dot; ctx.fill();
    }
    ctx.fillStyle = textColor; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, left + padX + dotSpace, top + h / 2 + 0.5);
    ctx.restore();
    return {left, top, right: left + w, bottom: top + h};
  }
  function syncGroundChrome(camera) {
    const inGround = camera?.focus === 'ground';
    const hasElev = inGround && groundCtx.elevLabel !== '' && (typeof groundCtx.elevLabel === 'string' && groundCtx.elevLabel || Number.isFinite(camera.elevationM));
    if (hasElev) {
      if (!groundElevPill) {
        groundElevPill = document.createElement('div');
        groundElevPill.className = 'ground-elev-pill';
        groundElevPill.setAttribute('role', 'status');
        stage.append(groundElevPill);
      }
      let txt = groundCtx.elevLabel;
      if (!txt) {
        const m = camera.elevationM;
        const val = unit === 'yd' ? Math.round(m * 3.28084) : Math.round(m);
        const uLbl = unit === 'yd' ? 'ft' : 'm';
        txt = val === 0 ? '→ Level to green' : (val > 0 ? '↗ +' + val + ' ' + uLbl + ' uphill' : '↘ ' + val + ' ' + uLbl + ' downhill');
      }
      if (groundElevPill.textContent !== txt) groundElevPill.textContent = txt;
      groundElevPill.hidden = false;
    } else if (groundElevPill) {
      groundElevPill.hidden = true;
    }
    if (inGround && camera.groundMoved) {
      if (!groundResetBtn) {
        groundResetBtn = document.createElement('button');
        groundResetBtn.type = 'button';
        groundResetBtn.className = 'ground-reset-btn';
        groundResetBtn.textContent = '↺ Reset view';
        groundResetBtn.setAttribute('aria-label', 'Reset Ground view to face the pin');
        groundResetBtn.onclick = () => model.resetGroundView();
        stage.append(groundResetBtn);
      }
      groundResetBtn.hidden = false;
    } else if (groundResetBtn) {
      groundResetBtn.hidden = true;
    }
  }
  function drawGroundOverlays(ctx, camera, width, height) {
    const {projectSurface, projectWorld, surfaceAt} = camera;
    const placed = [
      {left: width - 78, top: 0, right: width, bottom: 58},
      {left: width - 68, top: height - 240, right: width, bottom: height},
      {left: 0, top: 0, right: 155, bottom: 44}
    ];
    const fits = box => !placed.some(o => box.left < o.right + 4 && box.right > o.left - 4 && box.top < o.bottom + 4 && box.bottom > o.top - 4);
    // 1. True straight 3D parabolic ball-flight arc + translucent shadow curtain + ground sightline
    if (groundLine && surfaceAt && projectWorld) {
      const A = surfaceAt(surveyMetres(hole, groundLine.from));
      const B = surfaceAt(surveyMetres(hole, groundLine.to));
      if (A && B) {
        const distM = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const apexM = Math.max(8, Math.min(18, distM * 0.105));
        const steps = 40;
        const arcPts = [], gPts = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const wx = A[0] + (B[0] - A[0]) * t;
          const wy = A[1] + (B[1] - A[1]) * t;
          const baseZ = A[2] + (B[2] - A[2]) * t;
          const liftZ = apexM * 4 * t * (1 - t);
          const pa = projectWorld([wx, wy, baseZ + liftZ]);
          const pg = projectWorld([wx, wy, baseZ + 0.08]);
          if (pa && pg && Number.isFinite(pa.x) && Number.isFinite(pa.y) && Number.isFinite(pg.x) && Number.isFinite(pg.y)) {
            arcPts.push(pa);
            gPts.push(pg);
          }
        }
        // Subtle vertical flight curtain anchoring the 3D arc directly down to the fairway line
        if (arcPts.length >= 2 && gPts.length === arcPts.length) {
          ctx.save();
          ctx.beginPath();
          arcPts.forEach((p, idx) => idx ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
          for (let i = gPts.length - 1; i >= 0; i--) ctx.lineTo(gPts[i].x, gPts[i].y);
          ctx.closePath();
          const topY = Math.min(...arcPts.map(p => p.y));
          const botY = Math.max(...gPts.map(p => p.y));
          const cGrad = ctx.createLinearGradient(0, topY, 0, Math.max(topY + 10, botY));
          cGrad.addColorStop(0, 'rgba(255, 238, 180, 0.22)');
          cGrad.addColorStop(0.7, 'rgba(255, 238, 180, 0.07)');
          cGrad.addColorStop(1, 'rgba(255, 238, 180, 0.01)');
          ctx.fillStyle = cGrad;
          ctx.fill();
          ctx.restore();
        }
        // Dashed ground shadow line along the turf
        if (gPts.length >= 2) {
          ctx.save();
          ctx.beginPath();
          gPts.forEach((p, idx) => idx ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
          ctx.setLineDash([4, 6]); ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(18, 40, 29, 0.36)'; ctx.lineWidth = 2.8; ctx.stroke();
          ctx.strokeStyle = 'rgba(246, 236, 208, 0.50)'; ctx.lineWidth = 1.4; ctx.stroke();
          ctx.restore();
        }
        // Tapered broadcast-style 3D tracer line (thicker near launch, crisp at landing)
        if (arcPts.length >= 2) {
          ctx.save();
          ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          for (let i = 0; i < arcPts.length - 1; i++) {
            const frac = i / (arcPts.length - 1);
            const alpha = Math.min(1, 0.55 + frac * 0.9);
            const wCore = 3.2 - frac * 1.4;
            ctx.beginPath();
            ctx.moveTo(arcPts[i].x, arcPts[i].y);
            ctx.lineTo(arcPts[i + 1].x, arcPts[i + 1].y);
            ctx.strokeStyle = 'rgba(16, 38, 28, ' + (0.42 * alpha).toFixed(2) + ')';
            ctx.lineWidth = wCore + 2.4;
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255, 240, 184, ' + (0.96 * alpha).toFixed(2) + ')';
            ctx.lineWidth = wCore;
            ctx.stroke();
          }
          // Crisp ball origin dot where the flight launches off the turf
          const ballP = gPts[0];
          if (ballP && ballP.x > 6 && ballP.x < width - 6 && ballP.y > 40 && ballP.y < height - 12) {
            ctx.beginPath(); ctx.arc(ballP.x, ballP.y, 4.2, 0, Math.PI * 2);
            ctx.fillStyle = '#fffef8'; ctx.fill();
            ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(18, 40, 29, 0.85)'; ctx.stroke();
          }
          ctx.restore();
        }
        const endP = projectWorld([B[0], B[1], B[2] + 0.2]);
        if (endP && endP.x > 8 && endP.x < width - 8 && endP.y > 32 && endP.y < height - 20) {
          ctx.save();
          ctx.beginPath(); ctx.ellipse(endP.x, endP.y, 12, 6, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(233, 196, 106, 0.24)'; ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = '#ffdb70'; ctx.stroke();
          ctx.beginPath(); ctx.arc(endP.x, endP.y, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = '#fff8dc'; ctx.fill();
          ctx.restore();
          if (groundCtx.aimBadge?.label) {
            const vDot = groundCtx.aimBadge.verdict === 'red' ? '#f07167' : groundCtx.aimBadge.verdict === 'amber' ? '#f2bd57' : '#63d286';
            const ay = Math.max(54, endP.y - 26);
            const ax = Math.max(56, Math.min(width - 78, endP.x));
            ctx.save();
            ctx.beginPath(); ctx.moveTo(endP.x, endP.y - 6); ctx.lineTo(ax, ay + 12);
            ctx.strokeStyle = 'rgba(255, 235, 168, 0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
            ctx.restore();
            const box = drawPill(ctx, ax, ay, groundCtx.aimBadge.label, {
              bg: 'rgba(18, 39, 30, 0.92)', border: '#e9c46a', dot: vDot
            });
            placed.push(box);
          }
        }
      }
    } else if (groundLine) {
      drawAimLine(ctx, groundLine.from, groundLine.to, p => projectSurface(surveyMetres(hole,p)),
        groundLine.endRing !== false, groundLine.colour, groundLine.ringColour);
    }
    // 2. Horizon hazard pills (Water & Bunker, matching Plan View palette)
    for (const h of groundCtx.hazards || []) {
      const p = projectSurface(surveyMetres(hole, h.point));
      if (!p || p.x < 14 || p.x > width - 14 || p.y < 42 || p.y > height - 96) continue;
      const isWater = h.kind === 'water';
      const style = isWater
        ? {bg: 'rgba(22, 62, 72, 0.90)', border: 'rgba(135, 214, 224, 0.85)', dot: '#7fd7e4'}
        : {bg: 'rgba(67, 50, 27, 0.90)', border: 'rgba(235, 211, 155, 0.85)', dot: '#ebd39b'};
      ctx.font = '700 12px "DM Sans", system-ui, sans-serif';
      const halfW = Math.ceil((ctx.measureText(h.label).width + 32) / 2);
      let bx = Math.max(halfW + 6, Math.min(width - halfW - 6, p.x));
      let by = Math.max(52, p.y - 28);
      for (const [ox, oy] of [[0, 0], [halfW + 14, 0], [-(halfW + 14), 0], [0, -30], [halfW + 14, -28], [0, -58], [0, 28]]) {
        const tryX = Math.max(halfW + 6, Math.min(width - halfW - 6, p.x + ox));
        const tryY = Math.max(52, p.y - 28 + oy);
        const est = {left: tryX - halfW, top: tryY - 12, right: tryX + halfW, bottom: tryY + 12};
        if (fits(est)) { bx = tryX; by = tryY; break; }
      }
      ctx.save();
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(bx, by + (by < p.y ? 12 : -12));
      ctx.strokeStyle = 'rgba(255, 253, 245, 0.72)'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = style.dot; ctx.fill();
      ctx.restore();
      placed.push(drawPill(ctx, bx, by, h.label, style));
    }
  }
  function drawShots(camera) {
    currentCamera=camera;
    syncGroundChrome(camera);
    const hasGroundOverlays = camera?.focus === 'ground' && (!!groundLine || (groundCtx.hazards?.length > 0));
    if(!records.length && !tagState.options.onOpenGreen && !groundLine && !hasGroundOverlays) {
      if (overlay) clearTags();
      return;
    }
    const {width,height,projectSurface,unprojectSurface}=camera;
    tagState.proj={point(x,y){
      const world=unprojectSurface(x,y);
      if(!world)return null;
      const point={x:(world[0]-hole.source.mid)/hole.widthM+.5,y:(hole.source.top-world[1])/hole.heightM};
      return point.x>=0 && point.x<=1 && point.y>=0 && point.y<=1 ? point : null;
    }};
    if(!overlay){
      overlay=document.createElement('canvas');
      overlay.className='shot-model-overlay';
      overlay.setAttribute('aria-hidden','true');
      stage.append(overlay);
    }
    const ctx=overlay.getContext('2d'), scale=Math.min(devicePixelRatio||1,2);
    const w=Math.round(width*scale), h=Math.round(height*scale);
    if(overlay.width!==w || overlay.height!==h){overlay.width=w;overlay.height=h;}
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,width,height);
    if (camera?.focus === 'ground') drawGroundOverlays(ctx, camera, width, height);
    else if (groundLine) drawAimLine(ctx, groundLine.from, groundLine.to, p => projectSurface(surveyMetres(hole,p)),
      groundLine.endRing !== false, groundLine.colour, groundLine.ringColour);
    if (!records.length && !tagState.options.onOpenGreen) return;
    const drag=tagState.landingDrag;
    const openId=openLandingId(holeNumber,records);
    const screen=records.map((shot,i)=>{
      const anchor=(drag?.shotId===shot.id && drag.point) || anchors[i];
      const p=anchor && projectSurface(surveyMetres(hole,anchor));
      return p ? {...p,shotId:shot.id,draggableLanding:shot.draggableLanding,openLanding:!!openId && shot.id===openId} : null;
    });
    tagState.markers=screen;
    const occupied=[];
    for(const [i,p] of screen.entries()){
      if(!p)continue;
      occupied.push({left:p.x-12,top:p.y-12,right:p.x+12,bottom:p.y+12});
      const startPoint=previewShotStart(records[i],records[i-1],drag);
      const start=projectSurface(surveyMetres(hole,startPoint));
      if(!start)continue;
      ctx.setLineDash(records[i].landingLabel || records[i].end || drag?.shotId===records[i].id && drag.point ? [] : [6,4]);
      ctx.beginPath();ctx.moveTo(start.x,start.y);ctx.lineTo(p.x,p.y);
      ctx.strokeStyle='#173529cc';ctx.lineWidth=3.5;ctx.stroke();
      const selected=!!records[i].id && records[i].id===tagState.options.selectedShotId;
      ctx.strokeStyle=selected?'#f8d87e':'#fff4d7';ctx.lineWidth=selected?3:1.5;ctx.stroke();
      ctx.setLineDash([]);
    }
    const rect=stage.getBoundingClientRect();
    const controls=stage.parentElement.querySelectorAll('button:not(.shot-map-tag):not(.green-map-entry), .map-cards, .course-map-credit');
    for(const control of [...controls,document.getElementById('undoBar')]){
      if(!control || control.closest('#courseMap'))continue;
      const r=control.getBoundingClientRect();
      if(r.width && r.height)occupied.push({left:r.left-rect.left,top:r.top-rect.top,right:r.right-rect.left,bottom:r.bottom-rect.top});
    }
    const layout={width,height,occupied};
    tagState.landingPin={screen:projectSurface(surveyMetres(hole,pin)),point:pin};
    drawGreenEntry(tagState,ctx,layout,tagState.options.onOpenGreen ? tagState.landingPin.screen : null);
    drawShotTags(tagState,ctx,layout,records,screen);
    for(const [i,p] of screen.entries()){
      if(!p)continue;
      if(!p.openLanding && i>0 && screen[i-1] && !records[i].end && !records[i].landingLabel &&
         Math.hypot(screen[i-1].x-p.x,screen[i-1].y-p.y)<7){p.numberHidden=true;continue;}
      const selected=!!records[i].id && records[i].id===tagState.options.selectedShotId;
      if(selected){ctx.beginPath();ctx.arc(p.x,p.y,13,0,Math.PI*2);ctx.lineWidth=1.8;ctx.strokeStyle='#ffe6a6';ctx.stroke();}
      ctx.beginPath();ctx.arc(p.x,p.y,9.5,0,Math.PI*2);
      ctx.fillStyle=selected?'#f4d581':'#264c3c';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=selected?'#2b402d':'#f5e3af';ctx.stroke();
      ctx.font='bold 11px system-ui';ctx.fillStyle=selected?'#203727':'#fff5d7';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),p.x,p.y);
    }
    drawLandingCue(tagState,ctx);
  }
  const localPoint=e=>{const r=stage.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
  function hits(x,y) {
    return tagState.markers.filter(p=>p && Math.hypot(p.x-x,p.y-y)<=22);
  }
  const capture={capture:true,signal:controlsAbort.signal};
  let tap=null, moved=false;
  const resetPinch=bindMapPinch(stage,{
    // Only an editable map overlay needs to take a pinch away from the canvas.
    // In Ground the canvas owns the contacts through pinch, lift and continued look.
    enabled:()=>Boolean(tagState.options.onShotLanding || tagState.options.onOpenGreen || tagState.options.onLandingPoint),
    signal:controlsAbort.signal,
    start() { tap=null; moved=true; tagState.landingDrag?.cancel(); },
    move(_origin,now,previous) {
      if(now.distance>4 && previous.distance>4)model.zoom(previous.distance/now.distance);
    }
  });
  stage.addEventListener('pointerdown',e=>{
    if(e.isPrimary!==false)tagState.landingClick=null;
    if(e.target.tagName!=='CANVAS')return;
    if(e.isPrimary===false){tap=null;moved=true;return;}
    tap={id:e.pointerId,x:e.clientX,y:e.clientY};moved=false;
    const {x,y}=localPoint(e);
    const painted=paintedLandingsAt(tagState,x,y)[0];
    if(painted && startLandingDrag(tagState,e,painted,e.target)){e.stopPropagation();return;}
    if(hitsReviewFlag(tagState,x,y))return;
    const open=openLandingAt(tagState,x,y);
    if(open && startLandingDrag(tagState,e,open,e.target)){e.stopPropagation();return;}
    const markers=hits(x,y).filter(m=>!tagState.options.landingDraftId || m.shotId===tagState.options.landingDraftId);
    if(markers.length===1 && startLandingDrag(tagState,e,markers[0],e.target))e.stopPropagation();
    else if(holeNumber===1 && markers.length>1 && tagState.options.onShotLanding)e.stopPropagation();
  },capture);
  stage.addEventListener('pointermove',e=>{
    if(tap?.id===e.pointerId && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6)moved=true;
  },capture);
  stage.addEventListener('pointercancel',()=>{tap=null;moved=true;},capture);
  stage.addEventListener('click',e=>{
    if(e.target.tagName!=='CANVAS')return;
    if(suppressLandingClick(tagState,e) || moved){moved=false;e.stopPropagation();return;}
    const {x,y}=localPoint(e),o=tagState.options;
    const painted=paintedLandingsAt(tagState,x,y);
    if(painted.length && !o.landingDraftId && o.onPickShots){
      e.stopPropagation();o.onPickShots(painted.map(m=>m.shotId));return;
    }
    if(hitsReviewFlag(tagState,x,y)){o.onOpenGreen?.(tagState.greenEntry);e.stopPropagation();return;}
    if(o.onLandingPoint){
      const point=tagState.proj?.point(x,y);
      if(point)o.onLandingPoint(point);
      e.stopPropagation();return;
    }
    if(!o.onPickShots)return;
    const markers=hits(x,y);
    if(markers.length){e.stopPropagation();o.onPickShots(markers.map(p=>p.shotId));}
  },capture);
  function clearTags(){
    tagState.landingDrag?.cancel();tagState.markers=[];tagState.greenPoint=null;tagState.greenEntry?.remove();tagState.greenEntry=null;
    for(const node of tagState.shotTags.values())node.remove();
    tagState.shotTags.clear();
    overlay?.remove();overlay=null;
  }
  const model=window.BlenderOrbit.mount(stage,{
    hole:holeNumber, scene, ranges:[], unit, startPreset:preset, status, onTour,
    onCamera:drawShots, transparentSky:true,
    groundSurvey:preset==='ground' || groundView ? groundSurvey(groundView) : null
  });
  return {...model,
    refreshShotLabels:tagState.redrawLanding,
    setGroundContext(next) {
      const safe = next || {hazards: [], aimBadge: null, sky: 'overcast'};
      const key = JSON.stringify(safe);
      if (key === groundCtxKey) return;
      groundCtxKey = key;
      groundCtx = safe;
      if (safe.sky) stage.dataset.sky = safe.sky;
      model.update();
    },
    setGroundAimLine(line) {
      const key = line ? [line.from.x,line.from.y,line.to.x,line.to.y,line.endRing,line.colour,line.ringColour].join('/') : null;
      if (key === groundLineKey) return;
      groundLineKey = key;
      groundLine = line || null;
      stage.classList.toggle('has-caddie-line', !!line);
      model.update();
    },
    setPin(point){pin=point || hole.green;model.setPin(point ? surveyMetres(hole,point) : null);},
    groundView:view=>model.groundView(groundSurvey(view)),
    setShots(shots,select,{onShotLanding,liveShotPosition,puttStart,selectedShotId,landingDraftId,onLandingPoint,onOpenGreen}={}){
      const previousDraft=tagState.options.landingDraftId;
      tagState.options={hole:holeNumber,unit,onPickShots:select,onShotLanding,selectedShotId,landingDraftId,onLandingPoint,onOpenGreen};
      const next=shotLandingPoints(shots,liveShotPosition,puttStart,holeNumber);
      const key=JSON.stringify([!!select,!!onShotLanding,selectedShotId,landingDraftId,!!onOpenGreen,shots.map((s,i)=>[s.id,s.pos,s.end,s.club,s.clubSource,s.landingLabel,s.draggableLanding,s.fix?.src,s.separateFrom,s.drop,next[i]])]);
      if(key===shotKey)return;
      shotKey=key;records=shots;anchors=next;
      if(tagState.landingDrag && (previousDraft!==landingDraftId || !onShotLanding ||
          !shots.some(s=>s.id===tagState.landingDrag.shotId && canDragLanding(tagState.options,s.id,s.draggableLanding))))tagState.landingDrag.cancel();
      if(!records.length && !onOpenGreen && !groundLine && !(currentCamera?.focus === 'ground' && groundCtx.hazards?.length))clearTags();
      model.update();
    },
    setVisible(value){if(!value){tagState.landingDrag?.cancel();resetPinch();}model.setVisible(value);},
    destroy(){controlsAbort.abort();stage.classList.remove('has-caddie-line');delete stage.dataset.sky;groundElevPill?.remove();groundElevPill=null;groundResetBtn?.remove();groundResetBtn=null;clearTags();model.destroy();}
  };
}
