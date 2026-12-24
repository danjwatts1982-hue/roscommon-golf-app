window.RoscommonSurvey ??= {};
// White-tee geometry from the supplied Roscommon QR Caddie Build 5. Distances
// in the strip are metres [along hole, right]. The drawn green approximates its
// edge from mapped front and back markers. Hole 1 canopy and terrain from the
// OPW 2011 survey via Geological Survey Ireland. Contains Irish Public Sector
// Data (GSI and OPW), licensed under CC BY 4.0.
(() => {
  'use strict';
  const holes = {"1":{"n":1,"par":4,"si":10,"yards":336,"tee":[53.618565,-8.181108],"centreLL":[53.616267,-8.178844],"front":[284.7,-3.3],"centre":[296,0],"back":[309,2.8],"fairway":[[15.4,4.1],[37.7,-1.7],[79.0,-2.2],[125.7,-14.5],[146.0,-18.5],[165.0,-20.0],[196.0,-23.5],[198.165,-23.832],[200.884,-24.287],[203.6,-24.781],[206.315,-25.313],[209.026,-25.886],[209.929,-26.087],[211.731,-26.55],[214.429,-27.329],[217.136,-27.966],[219.855,-28.43],[222.58,-28.791],[223.491,-28.866],[225.32,-28.931],[228.072,-28.888],[230.847,-28.49],[233.648,-28.183],[234.584,-28.098],[236.461,-27.98],[239.297,-27.9],[241.195,-27.861],[242.146,-27.84],[245.014,-27.775],[246.933,-27.728],[247.894,-27.7],[250.785,-27.607],[253.682,-27.45],[256.58,-26.765],[259.48,-25.7],[262.36,-24.678],[265.224,-23.5],[268.064,-22.048],[270.878,-20.4],[273.671,-18.679],[276.6,-16.6],[279.3,-14.1],[282.0,-11.2],[284.8,-8.99],[287.5,-8.35],[290.2,-7.79],[292.2,-7.35],[293.7,-6.8],[294.6,-0.5],[293.7,5.75],[291.8,6.35],[289.8,6.79],[287.5,7.15],[284.9,7.37],[282.5,7.37],[280.5,7.31],[278.4,7.15],[276.3,6.77],[274.3,6.01],[272.3,5.11],[270.1,4.0],[267.56,2.77],[265.03,1.52],[262.49,0.22],[259.96,-1.03],[257.43,-1.95],[254.915,-2.629],[252.674,-3.253],[252.394,-3.335],[249.868,-4.121],[247.342,-4.903],[245.197,-5.465],[244.825,-5.548],[242.319,-6.032],[239.817,-6.452],[238.705,-6.64],[237.313,-6.9],[234.807,-7.382],[232.311,-7.709],[232.219,-7.715],[229.831,-7.797],[227.355,-7.826],[225.792,-7.892],[224.869,-8.005],[222.359,-8.54],[220.239,-8.728],[219.874,-8.704],[217.41,-8.541],[214.947,-8.379],[213.852,-8.307],[212.484,-8.201],[210.027,-7.952],[207.572,-7.653],[206.572,-7.525],[205.12,-7.312],[202.676,-6.857],[202.043,-6.725],[200.242,-6.253],[197.818,-5.482],[195.749,-4.907],[195.387,-4.825],[192.948,-4.305],[190.504,-3.834],[188.058,-3.415],[186.697,-3.207],[185.608,-3.051],[183.155,-2.729],[180.7,-2.429],[178.245,-2.136],[176.7,-1.945],[175.791,-1.832],[173.336,-1.537],[170.881,-1.245],[168.427,-0.943],[165.974,-0.619],[164.885,-0.464],[163.525,-0.245],[161.081,0.224],[158.64,0.731],[156.198,1.21],[154.021,1.556],[153.749,1.592],[151.293,1.875],[148.836,2.129],[146.381,2.421],[145.836,2.498],[143.936,2.868],[141.505,3.529],[139.528,4.117],[139.079,4.25],[136.656,5.036],[135.045,5.615],[134.242,5.937],[131.84,7.037],[129.696,7.872],[129.426,7.952],[126.995,8.604],[125.0,9.0],[102.7,19.0],[66.6,17.6],[29.8,13.3]],"bunker":[[276.5,10.8],[280.5,8.2],[285.5,9.5],[286.8,14.3],[292.5,14.4],[291.8,19.7],[285.8,20.3],[279.4,15.7]],"water":[[287.6,-27.8],[308.8,-36],[326.5,-35.4],[334.2,-17.8],[334.1,3.5],[322.7,9],[316.8,-3.4],[306.1,-14.6]],"rows":[[76,79,80,81,83,90,90,90,91,91,91,91,91,95,96,96,97,88,92,93,91],[77,78,79,80,82,90,90,91,91,91,91,91,91,97,97,95,96,89,90,92,91],[77,78,79,79,81,89,90,91,91,91,91,91,91,93,97,95,94,88,90,91,89],[77,78,79,80,81,90,90,91,91,91,91,90,91,98,97,95,91,82,88,90,88],[77,78,79,80,80,89,90,90,90,90,90,90,90,97,99,95,91,83,85,88,88],[77,79,79,80,79,87,89,89,88,89,89,89,89,95,99,99,90,81,81,85,86],[77,79,80,79,78,80,81,83,82,84,86,86,88,91,94,96,89,80,81,85,85],[78,79,80,78,77,77,79,80,81,83,85,86,87,89,91,92,94,82,82,84,84],[78,79,80,78,77,77,78,79,80,82,86,88,86,88,90,91,93,84,80,84,83],[77,78,79,77,77,77,77,79,80,81,85,85,85,86,88,89,91,93,79,83,82],[73,74,76,77,77,77,77,77,79,80,82,82,84,85,86,87,89,91,79,82,81],[72,73,74,76,76,76,76,76,78,79,81,81,82,83,84,85,87,89,90,81,80],[73,76,75,75,74,74,75,75,76,78,79,80,81,82,83,84,85,87,88,91,80],[76,75,77,76,77,77,74,74,75,77,78,78,80,81,82,83,84,86,86,90,79],[75,74,76,77,77,78,75,73,74,75,76,77,79,80,81,82,83,85,85,89,94],[74,75,76,76,76,76,74,73,74,75,76,76,78,79,80,81,83,84,85,87,92],[73,74,75,75,75,74,72,72,74,75,76,76,78,79,80,81,83,84,85,88,90],[73,73,74,76,76,73,71,72,73,73,73,73,75,77,79,79,81,83,83,85,86],[72,72,71,73,74,70,71,71,72,71,71,71,72,74,75,76,78,80,81,83,84],[71,71,71,71,72,70,70,70,71,72,71,71,72,73,75,75,77,79,80,82,84],[70,71,70,69,69,70,70,69,70,71,71,71,71,72,74,75,76,78,79,81,83],[67,68,69,69,69,70,70,69,70,70,70,70,71,71,73,73,76,77,78,80,81],[66,67,68,69,69,69,69,69,69,70,70,70,70,71,72,72,74,76,77,79,80],[65,67,68,68,68,69,69,69,68,70,70,70,70,70,71,72,73,75,76,78,79],[66,67,67,67,67,68,69,69,68,70,70,69,69,70,71,71,72,74,74,76,77],[66,66,66,66,67,67,68,68,68,70,70,70,69,70,70,71,72,73,74,75,77],[66,66,66,66,67,67,67,68,67,70,70,70,69,70,70,70,71,73,73,74,76],[65,66,66,66,66,66,67,67,67,69,70,70,70,70,70,70,71,72,73,74,76],[65,65,66,66,66,66,66,66,66,68,70,69,69,69,70,70,70,71,72,75,76],[66,65,66,66,66,66,66,66,66,67,69,69,69,69,69,69,70,71,72,74,76],[66,66,66,66,66,66,66,65,66,65,68,68,68,68,68,69,69,71,71,74,76],[66,66,66,66,66,66,65,65,65,65,67,67,67,67,67,68,68,70,71,73,75],[66,66,66,66,67,66,65,65,65,64,66,66,66,66,66,67,68,69,70,72,74],[66,66,66,66,67,66,65,65,65,64,66,65,65,65,66,66,67,68,69,71,73],[66,66,66,66,66,65,65,64,64,64,65,65,65,65,65,66,67,68,69,71,72],[66,66,66,66,65,65,64,64,64,64,64,65,64,65,65,66,66,67,68,70,70],[67,67,66,66,65,64,64,64,64,64,63,64,64,64,64,65,66,66,67,68,69],[67,67,67,66,65,65,64,64,64,64,63,64,64,64,64,65,65,65,66,68,68],[67,67,67,67,67,66,65,65,64,63,63,63,63,63,63,64,64,64,65,66,66],[65,66,66,66,66,66,65,65,64,63,63,63,63,62,62,63,63,64,65,65,65],[63,64,65,65,65,66,65,65,65,64,63,63,62,62,62,63,63,63,63,64,64],[61,63,64,64,64,65,65,65,65,65,64,63,62,62,62,62,63,63,63,64,64],[60,61,62,63,63,64,65,64,65,64,64,63,62,62,62,62,62,62,63,63,63],[59,59,60,60,62,63,63,63,63,63,63,63,62,61,61,61,61,62,62,62,62],[58,59,60,59,60,61,62,62,62,62,62,61,61,61,61,61,61,61,62,62,62],[58,58,59,59,59,59,60,60,61,61,61,61,61,60,60,60,60,61,61,61,61],[57,57,57,58,58,58,58,58,59,59,59,60,60,60,59,59,60,60,60,60,60],[56,57,57,57,58,58,57,57,58,58,57,58,59,58,58,58,58,59,59,59,59],[56,56,57,57,57,58,57,57,57,57,57,57,58,57,57,57,58,59,59,59,59],[56,56,56,57,57,57,57,57,57,57,57,57,58,57,57,57,57,58,58,58,58],[55,55,56,56,56,56,56,56,56,56,56,57,57,57,56,56,56,56,57,57,57],[55,55,56,56,55,55,55,56,56,56,55,56,56,55,55,55,55,56,56,56,56],[55,55,55,56,55,55,55,55,55,55,55,55,56,55,55,55,55,56,56,56,56],[55,54,55,55,55,55,54,55,55,54,54,55,54,54,54,54,54,55,55,56,56],[54,54,55,54,54,55,54,54,54,54,54,54,54,54,54,53,54,54,56,56,56],[54,54,54,54,54,54,53,53,54,54,53,53,53,53,53,53,53,53,55,56,59],[54,54,54,54,53,54,53,53,53,53,53,53,53,52,52,53,53,53,54,55,60],[54,54,54,54,53,53,53,53,52,52,52,52,52,51,52,52,52,52,54,55,60],[53,54,54,53,53,52,53,52,52,52,51,52,52,51,51,51,52,53,54,58,62],[53,53,53,53,53,53,52,52,51,51,51,52,52,51,51,51,52,53,54,59,65],[53,53,53,53,52,52,52,52,51,51,50,50,51,51,50,50,52,53,54,59,64],[53,52,52,52,52,52,51,51,50,50,50,49,49,49,49,50,51,51,54,59,64],[52,52,52,52,51,51,50,50,49,49,49,48,47,48,48,49,49,49,54,62,68],[52,52,52,51,51,50,50,50,49,48,48,47,47,47,47,48,48,48,55,63,68],[51,51,52,51,50,49,49,48,48,47,47,46,45,45,45,45,47,50,59,66,69],[51,51,51,50,49,49,48,47,46,45,45,44,44,44,44,45,47,50,62,67,67],[51,51,50,50,49,48,47,46,45,44,44,43,43,43,44,45,47,50,56,60,60],[50,50,49,48,48,47,46,46,45,44,44,43,43,43,43,45,46,48,49,51,52],[49,49,48,47,47,46,46,45,45,44,44,44,43,43,43,44,46,46,46,46,46],[48,48,47,46,46,45,45,45,44,44,44,44,43,43,43,45,45,45,46,45,46],[47,47,47,46,45,44,44,44,44,44,43,43,43,43,42,44,45,45,45,45,46],[46,46,45,44,44,43,43,43,43,44,43,43,43,43,42,43,45,45,45,45,45],[46,45,43,42,42,42,42,42,43,43,43,43,43,44,43,43,44,44,45,44,45],[45,44,43,41,41,41,41,42,42,43,44,44,45,45,45,44,43,43,43,43,43],[43,43,42,40,40,40,41,42,43,44,45,45,45,45,45,45,43,43,43,42,42],[44,42,41,38,38,39,40,42,44,46,47,46,42,42,44,48,43,42,43,44,43],[43,42,40,36,35,38,39,43,45,46,47,47,44,43,48,49,43,42,42,43,43],[43,42,40,34,34,35,38,43,46,46,47,48,48,44,47,49,43,42,42,42,42],[42,39,36,34,35,35,37,44,46,46,47,48,48,47,48,49,43,42,42,42,42],[38,35,34,34,35,35,37,46,48,47,47,48,51,53,53,47,42,41,41,42,42],[34,34,34,34,34,35,37,45,48,47,47,49,51,52,51,45,41,41,41,43,43],[34,34,34,34,34,35,35,40,45,46,47,48,50,50,49,45,41,40,41,42,42],[34,33,33,34,34,34,34,35,40,43,48,49,47,46,44,42,41,40,41,42,42],[36,33,34,34,34,34,34,34,36,39,46,46,43,40,40,41,40,40,41,41,41],[37,34,34,33,34,34,33,34,34,35,38,39,37,35,37,40,40,40,41,40,40],[37,34,34,33,34,34,34,34,34,34,34,35,34,34,35,40,40,40,41,40,40]],"canopy":["000004556665015ee7840","000004566654005fic830","0000034566440076b7630","0000035566440016gc620","0000014455310002bda50","0000000000000000ed430","000000000000000079730","000000000000000003200","000000000000000006110","000000000000000000331","000000000000000000871","000000000000000000621","0000000000000000002c2","000000000000000000080","000000000000000000295","000000000000000000198","000000000000000000068","000000000000000000029","000000000000000000001","000000000000000000000","000000000000000000000","000000000000000000003","000000000000000000038","000000000000000000058","012000000000000000176","010000000000000000366","231000000000000000175","554000000000000000176","330000000000000000037","100000000000000000001","021000000000000000020","165200000000000000120","583111000000000100000","332001000000000001000","110010000000000000001","7a1000000000000000027","681000000000000000027","8c1000000000000000006","dc0100000000000000027","c92100000000000000015","930000000000000000016","210010000000000000003","001000000000000400000","b10000000000000000300","840000000000000000000","510000000000000000053","b1000000000000000007k","1000000000000001004jb","0000000000000024003jd","00000000000000151ddfc","00000000000000135ff89","0012000000000114b7425","0000000000000016d8522","0000000000000004b4216","000000000000000696213","100000000000004cdc138","100000000000006acc316","600000000000046845478","100000000000055216276","0000000000001db712101","1000000000001ec812200","0000000000011cb947311","0000000000011997bc511","000000000000068177411","000000000000038397100","00000000000003aa83000","00000000000259daa4000","0000000000014ce9b7000","0000000000001378a6000","000000000000002961000","000000000000001520000","000000000000000000000","000000000000000000000","000000000000000000000","000000000000000000000","000000000000000000000","100000000000000000000","300000000000000000000","300000000000000000000","000000000000000000000","000000000000000000000","000000000000000000000","000000000000000000000","000000000000000000000","000000000000000000000","000000000000000000000"]}};
  // The first-hole crown footprints replace the earlier canopy dots. Their
  // survey extension keeps the flanking trees grounded outside the old strip.
  if(window.RoscommonSurvey.ROS_HOLE1_TREES)Object.assign(holes[1],window.RoscommonSurvey.ROS_HOLE1_TREES,{canopy:null});
  if(window.RoscommonSurvey.ROS_HOLE2)holes[2]=window.RoscommonSurvey.ROS_HOLE2;
  if(window.RoscommonSurvey.ROS_HOLE3)holes[3]=window.RoscommonSurvey.ROS_HOLE3;
  if(window.ROS_HOLE4)holes[4]=window.ROS_HOLE4;
  if(window.ROS_HOLE5)holes[5]=window.ROS_HOLE5;
  if(window.ROS_HOLE6)holes[6]=window.ROS_HOLE6;
  if(window.ROS_HOLE7)holes[7]=window.ROS_HOLE7;
  if(window.ROS_HOLE8)holes[8]=window.ROS_HOLE8;
  if(window.RoscommonSurvey.ROS_HOLE9)holes[9]=window.RoscommonSurvey.ROS_HOLE9;
  if(window.ROS_HOLE10)holes[10]=window.ROS_HOLE10;
  if(window.ROS_HOLE11)holes[11]=window.ROS_HOLE11;
  if(window.ROS_HOLE12)holes[12]=window.ROS_HOLE12;
  if(window.ROS_HOLE13)holes[13]=window.ROS_HOLE13;
  if(window.ROS_HOLE14)holes[14]=window.ROS_HOLE14;
  if(window.ROS_HOLE15)holes[15]=window.ROS_HOLE15;
  if(window.ROS_HOLE16)holes[16]=window.ROS_HOLE16;
  if(window.ROS_HOLE17)holes[17]=window.ROS_HOLE17;
  if(window.ROS_HOLE18)holes[18]=window.ROS_HOLE18;
  function trees(h) {
    return h?.trees ?? (h?.fairwayTree ? [h.fairwayTree] : []);
  }
  if(holes[13])holes[13].bunkerStudy={
    summary:'Two bunkers right · Open left',
    description:'Two bunkers guard the right side of the green. The smaller one sits short and the larger one farther up the right edge. The front-left entrance is open.'
  };
  if(holes[15])holes[15].bunkerStudy={
    summary:'Two bunkers left · Two right',
    mapLabels:['Near left','Far left','Near right','Far right'],
    description:'Four bunkers frame the green. A larger, lobed bunker sits short on each side, with a smaller one just beyond it. The grass entrance is through the middle.'
  };
  if(holes[16])holes[16].bunkerStudy={
    summary:'Four bunkers around the green',
    mapLabels:['Front','Left','Right','Rear'],
    description:'A round bunker guards the front of the green. Two larger bunkers flank it, and a smaller one sits behind the putting surface.'
  };
  if(holes[17])holes[17].bunkerStudy={
    summary:'One bunker left · Two right',
    description:'A large two-lobed bunker guards the left of the green. Two smaller bunkers sit on the right, with grass through the middle.'
  };
  for(const h of Object.values(holes)){
    h.labelShotLegs=[1,4,5,6,10,13,14,15,16,17].includes(h.n);
    const board=window.ROS_COURSE_APPROACHES?.[h.n]?.sponsorBoard;
    if(board)h.sponsorBoard=board;
    for(const [plural,singular] of [['fairways','fairway'],['bunkers','bunker'],['waters','water']]){
      h[plural]=(h[plural]??[h[singular]]).filter(shape=>Array.isArray(shape)&&shape.length>=3);
    }
  }
  const yards = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]) / .9144;
  const clamp = (v,min,max) => Math.max(min, Math.min(max,v));
  const rad = Math.PI/180;
  const arrayRange = (count, create) => Array.from({length:count},(_,i)=>create(i));

  function fallDirection(arrow){
    const heading=Math.atan2(arrow.end[1]-arrow.start[1],arrow.end[0]-arrow.start[0]);
    // Tee-relative directions in clockwise 22.5° sectors, starting away from the tee.
    const directions=['back','back and slightly right','back right','right and slightly back',
      'right','right and slightly toward the tee','front right','front and slightly right',
      'front','front and slightly left','front left','left and slightly toward the tee',
      'left','left and slightly back','back left','back and slightly left'];
    return directions[(Math.round(heading*8/Math.PI)+16)%16];
  }

  function shotLegs(ball,target,pin,centre,unit) {
    const finish=pin??centre;
    function leg(start,end,caption,remaining=false) {
      const metres=Math.hypot(end[0]-start[0],end[1]-start[1]);
      const distance=Math.round(unit==='m'?metres:metres/.9144)+' '+unit;
      return {start,end,distance,label:distance+' '+caption,remaining};
    }
    if(!target)return [leg(ball,finish,pin?'to pin':'to centre')];
    return [leg(ball,target,'to target'),leg(target,finish,pin?'left to pin':'left',true)];
  }

  function fromGps(h,lat,lon) {
    const metres = 6371008.8*rad, lonScale = metres*Math.cos(h.tee[0]*rad);
    const east=(h.centreLL[1]-h.tee[1])*lonScale, north=(h.centreLL[0]-h.tee[0])*metres;
    const len=Math.hypot(east,north), x=(lon-h.tee[1])*lonScale, y=(lat-h.tee[0])*metres;
    return [(x*east+y*north)/len,(x*north-y*east)/len];
  }

  function trace(ctx,points,close=true) {
    ctx.beginPath();
    for (const [i,[x,y]] of points.entries()) {
      if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    if (close) ctx.closePath();
  }

  // Draw in the same local metres as the fairway, so tufts stay put on zoom
  // and in the 3D ground texture. Keep the photograph readable under the tint.
  function drawLongRough(ctx,patches,point,scale,aerial) {
    for(const {ring} of patches??[]){
      ctx.save();
      trace(ctx,ring.map(point));
      ctx.fillStyle=aerial?'rgba(224,193,112,.19)':'#85834f';ctx.fill();
      if(aerial){
        ctx.strokeStyle='rgba(251,225,159,.73)';ctx.lineWidth=clamp(scale*.36,.85,1.75);
        ctx.setLineDash([2.4*ctx.lineWidth,2.7*ctx.lineWidth]);ctx.stroke();
      }else{
        ctx.clip();
        const along=ring.map(p=>p[0]),across=ring.map(p=>p[1]);
        const lo=Math.min(...along),hi=Math.max(...along),left=Math.min(...across),right=Math.max(...across);
        let seed=31907;
        const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
        // A mix of short stems and paired seed heads makes the longer grass
        // legible at fairway scale, even on the muted illustrated basemap.
        const count=Math.ceil((hi-lo)*(right-left)/8);
        ctx.lineWidth=clamp(.30*scale,.52,2.0);ctx.lineCap='round';
        for(const colour of ['rgba(57,72,38,.50)','rgba(227,210,147,.75)']){
          ctx.beginPath();
          for(let i=0;i<count;i++){
            const s=lo+random()*(hi-lo),t=left+random()*(right-left),stem=.45+random()*.9;
            ctx.moveTo(...point([s+stem*.75,t-stem*.27]));
            ctx.lineTo(...point([s,t]));
            ctx.lineTo(...point([s+stem,t+stem*.50]));
          }
          ctx.strokeStyle=colour;ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  function longRoughAt(hole,point) {
    if(!Array.isArray(point)||!Number.isFinite(point[0])||!Number.isFinite(point[1]))return null;
    return hole?.roughPatches?.find(patch=>pointInOutline(patch.ring,point,true))??null;
  }

  function contourLines(h) {
    const lines=[];
    if(!h.rows)return lines;
    for(let row=0; row<h.rows.length-1; row++) for(let col=0; col<h.rows[row].length-1;col++) {
      const values=[h.rows[row][col],h.rows[row+1][col],h.rows[row+1][col+1],h.rows[row][col+1]];
      if(!values.every(Number.isFinite))continue;
      const lo=Math.min(...values), hi=Math.max(...values);
      const a=-20+4*row,r=(h.gridStartRight??-40)+4*col;
      const corners=[[a,r],[a+4,r],[a+4,r+4],[a,r+4]];
      for(let level=Math.ceil(lo/5)*5;level<=hi;level+=5){
        const cut=[];
        for(let i=0;i<4;i++){
          const j=(i+1)%4;
          if((values[i]<level)===(values[j]<level))continue;
          const t=(level-values[i])/(values[j]-values[i]);
          cut.push(corners[i].map((p,k)=>p+t*(corners[j][k]-p)));
        }
        for(let i=1;i<cut.length;i+=2)lines.push([cut[i-1],cut[i],level%10===0]);
      }
    }
    return lines;
  }
  function centreRanges(h) {
    return window.RoscommonSurvey.CourseRanges.forHole(h);
  }
  function rangeDescription(h) {
    return window.RoscommonSurvey.CourseRanges.describe(centreRanges(h));
  }
  // These distances describe fixed course landmarks relative to green centre.
  // Round to five units to match the precision of the traced vegetation edges.
  function approachMarks(h,unit){
    const distance=point=>Math.hypot(point[0]-h.centre[0],point[1]-h.centre[1]);
    const display=metres=>5*Math.round(metres/(unit==='yd'?.9144:1)/5);
    return (h.approachVegetation??[]).map(feature=>{
      const bush=feature.kind==='gorse',ring=feature.ring;
      const near=display(Math.min(...ring.map((a,i)=>pointSegmentDistance(h.centre,a,ring[(i+1)%ring.length]))));
      const far=display(Math.max(...ring.map(distance)));
      const reading=bush||near===far?display(distance(feature.point)):near+'–'+far;
      return {point:feature.point,label:(bush?'Gorse':'Left trees')+' · ≈'+reading+' '+unit,
        reading:'≈'+reading+' '+unit,color:bush?'#e2bf66':'#b9d6a7',preferRight:bush,lift:feature.height+.6};
    });
  }
  function drawApproachVegetation(ctx,h,view,aerial){
    for(const feature of h.approachVegetation??[]){
      const bush=feature.kind==='gorse';
      // Existing individual crowns form the illustrated tree stand.
      if(!bush&&!aerial)continue;
      trace(ctx,feature.ring.map(view.point));ctx.lineJoin='round';
      ctx.lineWidth=clamp(view.scale*.32,1,2);
      ctx.fillStyle=bush?(aerial?'rgba(183,155,70,.18)':'#778449'):'rgba(94,132,78,.12)';
      ctx.strokeStyle=bush?(aerial?'#ddc477':'#b7a35b'):'rgba(196,219,166,.75)';
      ctx.fill();ctx.stroke();
    }
  }
  function bunkerMarks(h){
    return (h.bunkerLabelPoints??[]).map((point,i)=>({
      point,label:h.bunkerStudy?.mapLabels?.[i]??h.bunkerLabels[i],color:'#f1d99b',preferRight:point[1]>h.centre[1]
    }));
  }
  function channelMarks(channel){
    const front=channel.lip.reduce((a,b)=>a[0]<b[0]?a:b);
    const centres=channel.crossings.map(deck=>[0,1].map(k=>deck.outline.reduce((sum,p)=>sum+p[k],0)/deck.outline.length));
    centres.sort((a,b)=>a[1]-b[1]);
    return [{point:front,label:'Timber face',color:'#edd0a5'},
      ...centres.map((point,i)=>({point,label:i?'Right crossing':'Left crossing',color:'#e0dfcf',preferRight:Boolean(i)}))];
  }
  function teeCrossingMarks(channel){
    const spans=channel.crossings.map(({route})=>[0,1].map(k=>(route[0][k]+route.at(-1)[k])/2))
      .sort((a,b)=>a[1]-b[1]);
    if(spans.length===1){
      const channelPoints=channel.sections.flatMap(section=>section.centreline);
      const centre=channelPoints.reduce((best,p)=>Math.abs(p[1])<Math.abs(best[1])?p:best);
      return [{point:spans[0],label:'Footbridge',color:'#f3e3bc'},
        {point:centre,label:'Drain',color:'#d6dfa8',preferRight:true}];
    }
    const middle=spans[0].map((v,k)=>(v+spans[1][k])/2);
    const distance=p=>Math.hypot(p[0]-middle[0],p[1]-middle[1]);
    const channelPoint=channel.sections.flatMap(section=>section.centreline).reduce((a,b)=>distance(a)<distance(b)?a:b);
    return [{point:spans[0],label:'Left bridge',color:'#f3e3bc'},
      {point:spans[1],label:'Right bridge',color:'#f3e3bc',preferRight:true},
      {point:channelPoint,label:'Reed channel',color:'#d6dfa8'}];
  }
  function drawRangeLines(ctx,ranges,point,outline,stroke) {
    ctx.save();
    ctx.lineJoin='round';ctx.lineCap='round';
    for(const range of ranges){
      trace(ctx,range.points.map(point),false);
      ctx.strokeStyle='rgba(29,43,33,.88)';ctx.lineWidth=outline;ctx.stroke();
      ctx.strokeStyle=range.color;ctx.lineWidth=stroke;ctx.stroke();
    }
    ctx.restore();
  }

  // Place each label just outside its fairway edge, retaining an explicit
  // connection to the measured arc as the map pans or the 3D camera rotates.
  function drawRangeLabels(ctx,ranges,project,bounds,occupied,compactUnit) {
    ctx.save();ctx.textAlign='left';ctx.textBaseline='middle';
    for(const range of ranges){
      const pts=range.points,mid=project(range.anchor);
      const edges=[project(pts[0]),project(pts[pts.length-1])].filter(Boolean).sort((a,b)=>a[0]-b[0]);
      ctx.font='700 12px system-ui,sans-serif';
      const label=compactUnit?window.RoscommonSurvey.CourseRanges.compactLabel(range,compactUnit):range.label;
      const width=Math.ceil(ctx.measureText(label).width)+14,height=compactUnit?21:33;
      if(width+8>bounds.right-bounds.left || height+8>bounds.bottom-bounds.top)continue;
      let placement=null;
      for(const q of [...edges,mid]){
        if(!q)continue;
        const [ax,ay]=q;
        if(ax<bounds.left || ax>bounds.right || ay<bounds.top || ay>bounds.bottom)continue;
        const outward=!mid || ax<=mid[0] ? -1 : 1;
        for(const side of [outward,-outward]){
          const l=clamp(side<0?ax-width-8:ax+8,bounds.left+3,bounds.right-width-3);
          for(const shift of [0,-height*.68,height*.68,-height,height]){
            const t=clamp(ay-height/2+shift,bounds.top+2,bounds.bottom-height-2);
            if(occupied.some(r=>l<r[2]+3 && l+width>r[0]-3 && t<r[3]+3 && t+height>r[1]-3))continue;
            placement={ax,ay,l,t};break;
          }
          if(placement)break;
        }
        if(placement)break;
      }
      if(!placement)continue;
      const {ax,ay,l,t}=placement;
      occupied.push([l,t,l+width,t+height]);
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(clamp(ax,l,l+width),clamp(ay,t+4,t+height-4));
      ctx.lineWidth=2.5;ctx.strokeStyle='#29392c';ctx.stroke();
      ctx.lineWidth=1;ctx.strokeStyle=range.color;ctx.stroke();
      ctx.beginPath();ctx.roundRect(l,t,width,height,5);
      ctx.fillStyle='rgba(23,39,29,.94)';ctx.fill();ctx.stroke();
      ctx.fillStyle=range.color;ctx.fillText(label,l+7,t+10.5);
      if(!compactUnit){
        ctx.font='500 11px system-ui,sans-serif';ctx.fillStyle='#f4f5e9';ctx.fillText('to centre',l+7,t+24);
      }
    }
    ctx.restore();
  }

  function greenEdge(h) {
    if(h.greenOutline?.length>=3)return h.greenOutline;
    const da=h.back[0]-h.front[0], dr=h.back[1]-h.front[1], length=Math.hypot(da,dr);
    const centre=[(h.front[0]+h.back[0])/2,(h.front[1]+h.back[1])/2];
    return arrayRange(72,i=>{
      const u=Math.cos(i*Math.PI/36)*length/2, v=Math.sin(i*Math.PI/36)*length*.42;
      return [centre[0]+(da*u-dr*v)/length, centre[1]+(dr*u+da*v)/length];
    });
  }

  function isOnGreen(h,point) {
    if(!h || !Array.isArray(point) || point.length!==2 || !Number.isFinite(point[0]) || !Number.isFinite(point[1]))return false;
    return pointInOutline(greenEdge(h),point,true);
  }

  function pointInOutline(outline,point,includeBoundary) {
    const [x,y]=point;
    // Crossing parity supports either winding and concave traced outlines.
    let inside=false;
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const [ax,ay]=outline[j],[bx,by]=outline[i];
      const dx=bx-ax,dy=by-ay;
      const cross=dx*(y-ay)-dy*(x-ax);
      if(Math.abs(cross)<=1e-8 && x>=Math.min(ax,bx)-1e-9 && x<=Math.max(ax,bx)+1e-9 &&
          y>=Math.min(ay,by)-1e-9 && y<=Math.max(ay,by)+1e-9)return includeBoundary;
      if((ay>y)!==(by>y) && x<ax+dx*(y-ay)/dy)inside=!inside;
    }
    return inside;
  }

  function pointSegmentDistance([x,y],[ax,ay],[bx,by]){
    const dx=bx-ax,dy=by-ay;
    const f=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);
    return Math.hypot(x-ax-f*dx,y-ay-f*dy);
  }

  // Plan distance along this shot to the farthest mapped edge it crosses.
  // Testing the open intervals discards a line that merely touches a corner.
  function hazardCrossing(outlines,ball,destination,edgeMarginMetres=0) {
    if(outlines.some(ring=>pointInOutline(ring,ball,true)))return {state:'start-inside'};
    if(outlines.some(ring=>pointInOutline(ring,destination,true)))return {state:'end-inside'};
    const ds=destination[0]-ball[0],dt=destination[1]-ball[1],length=Math.hypot(ds,dt);
    const cuts=[0,1];
    for(const ring of outlines)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [s,t]=ring[j],es=ring[i][0]-s,et=ring[i][1]-t;
      const det=ds*et-dt*es;
      if(Math.abs(det)<1e-10)continue;
      const along=((s-ball[0])*et-(t-ball[1])*es)/det;
      const edge=((s-ball[0])*dt-(t-ball[1])*ds)/det;
      if(along>0 && along<1 && edge>=0 && edge<=1)cuts.push(along);
    }
    cuts.sort((a,b)=>a-b);
    const pointAt=f=>[ball[0]+f*ds,ball[1]+f*dt];
    let near=null,far=null;
    for(let i=1;i<cuts.length;i++){
      const start=cuts[i-1],end=cuts[i];
      if(end-start<1e-9)continue;
      const mid=pointAt((start+end)/2);
      if(!outlines.some(ring=>pointInOutline(ring,mid,false)))continue;
      near??=start;
      far=end;
    }
    if(far!==null)return {state:'crossing',nearMetres:near*length,farMetres:far*length,farPoint:pointAt(far)};
    // With no interior crossing, nearest points on two finite segments
    // include an endpoint of at least one of them.
    if(edgeMarginMetres>0 && outlines.some(ring=>ring.some((a,i)=>{
      const b=ring[(i+1)%ring.length];
      return pointSegmentDistance(a,ball,destination)<=edgeMarginMetres
        || pointSegmentDistance(ball,a,b)<=edgeMarginMetres
        || pointSegmentDistance(destination,a,b)<=edgeMarginMetres;
    })))return {state:'skirts-edge'};
    return {state:'clear'};
  }
  function waterCarry(h,ball,destination){
    const crossing=hazardCrossing(h.waters,ball,destination);
    if(crossing.state==='start-inside')return {state:'ball-in-water'};
    if(crossing.state==='end-inside')return {state:'target-in-water'};
    return crossing;
  }

  function createView(h,width,height,insets={},extraPoints=[]) {
    const leftPad=clamp(insets.left||0,0,width*.3),rightPad=clamp(insets.right||0,0,width*.3);
    const topPad=clamp(insets.top||0,0,height*.4),bottomPad=clamp(insets.bottom||0,0,height*.4);
    const safeWidth=width-leftPad-rightPad,safeHeight=height-topPad-bottomPad;
    const angle=clamp(9+(safeWidth/safeHeight-.54)*42,8,74)*rad;
    const sin=Math.sin(angle), cos=Math.cos(angle);
    const rotate=([a,r])=>[a*sin+r*cos,-a*cos+r*sin];
    // Frame the forced carry and crossing on the 12th. The second pond beyond
    // the bridge stays on the map, but its far shore needn't shrink the hole.
    const fitWater=h.n===2?[]:h.n===14?h.waters.map(ring=>ring.filter(([s])=>s<=h.back[0]+12)):h.n===12?h.waters.filter(ring=>waterCarry({waters:[ring]},[0,0],h.centre).state==='crossing'):h.waters;
    const features=[[-7,-5],[-7,5],...extraPoints,...fitWater.flat(),...(h.crossing?.outline??[]),
      ...(h.teeChannel?.crossings??[]).flatMap(deck=>deck.outline),
      ...(h.greenChannel?.outline??[]),...(h.greenChannel?.crossings??[]).flatMap(deck=>deck.outline),
      ...(h.ditches??[]).flat(),...h.fairways.flat(),...h.bunkers.flat(),...greenEdge(h)];
    for(const {ring} of h.roughPatches??[])features.push(...ring);
    for(const {ring} of h.approachVegetation??[])features.push(...ring);
    for(const tree of h.trees??[]){
      if(tree.contextOnly)continue;
      const [s,t]=tree.point;
      for(const along of [s-tree.radiusAlong,s+tree.radiusAlong])
        features.push([along,t-tree.radiusRight],[along,t+tree.radiusRight]);
    }
    for(const line of h.obLines??[])features.push(...line.points);
    const extents=features.map(rotate);
    const left=Math.min(...extents.map(p=>p[0])),right=Math.max(...extents.map(p=>p[0]));
    const top=Math.min(...extents.map(p=>p[1])),bottom=Math.max(...extents.map(p=>p[1]));
    const padX=clamp(safeWidth*.04,10,27),padT=clamp(safeHeight*.05,16,35),padB=clamp(safeHeight*.045,13,30);
    const scale=Math.max(.05,Math.min((safeWidth-2*padX)/(right-left),(safeHeight-padT-padB)/(bottom-top)));
    const ox=leftPad+safeWidth*.5-scale*(left+right)/2, oy=topPad+(safeHeight+padT-padB)*.5-scale*(top+bottom)/2;
    return {
      scale,angle,bounds:{left:leftPad,right:width-rightPad,top:topPad,bottom:height-bottomPad},
      point(p){const [x,y]=rotate(p);return [ox+scale*x,oy+scale*y];},
      strip(x,y){const dx=(x-ox)/scale,dy=(y-oy)/scale;return [dx*sin-dy*cos,dx*cos+dy*sin];}
    };
  }

  const imageryCredit='Imagery © Esri, Microsoft, Vantor';
  const imagerySource='https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9';
  const imageTiles=new Map();

  function latLon(h,along,right) {
    const metres=6371008.8*rad,lonScale=metres*Math.cos(h.tee[0]*rad);
    const east=(h.centreLL[1]-h.tee[1])*lonScale,north=(h.centreLL[0]-h.tee[0])*metres;
    const length=Math.hypot(east,north);
    return [h.tee[0]+(along*north-right*east)/(length*metres),
      h.tee[1]+(along*east+right*north)/(length*lonScale)];
  }
  function tilePoint(lat,lon,count) {
    return [(lon+180)/360*count,(1-Math.asinh(Math.tan(lat*rad))/Math.PI)/2*count];
  }
  function tilePlan(h,view,w,height,z) {
    const count=2**z;
    const corners=[[0,0],[w,0],[w,height],[0,height]].map(p=>tilePoint(...latLon(h,...view.strip(...p)),count));
    function screen(x,y) {
      const lat=Math.atan(Math.sinh(Math.PI*(1-2*y/count)))/rad;
      return view.point(fromGps(h,lat,x/count*360-180));
    }
    const minX=Math.floor(Math.min(...corners.map(p=>p[0]))), maxX=Math.floor(Math.max(...corners.map(p=>p[0])));
    const minY=Math.floor(Math.min(...corners.map(p=>p[1]))), maxY=Math.floor(Math.max(...corners.map(p=>p[1])));
    // Rotation yields a slightly larger bounding box. Reject tiles wholly
    // outside the screen; remaining edge tiles also cover antialiased corners.
    const list=[];
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const points=[screen(x,y),screen(x+1,y),screen(x,y+1),screen(x+1,y+1)];
      if(points.every(p=>p[0]<-1)||points.every(p=>p[0]>w+1)||points.every(p=>p[1]<-1)||points.every(p=>p[1]>height+1))continue;
      list.push({x,y,points});
    }
    return list;
  }
  function fetchTile(z,x,y,provider,status) {
    const key=[status.keyRevision||0,status.provider||'esri',z,x,y].join('/');
    if(imageTiles.has(key))return imageTiles.get(key);
    const result=provider.fetchBestSatelliteTile(z,x,y).then(tile=>{
      const size=tile.provider==='google'&&!tile.crop?512:256;
      const pixels=document.createElement('canvas');
      pixels.width=pixels.height=size;
      try {
        if(tile.crop) pixels.getContext('2d').drawImage(tile.image,...tile.crop,0,0,size,size);
        else pixels.getContext('2d').drawImage(tile.image,0,0,size,size);
      } finally { tile.revoke?.(); }
      if(status.hasKey && tile.provider!=='google')imageTiles.delete(key);
      return {pixels,size,provider:tile.provider};
    });
    imageTiles.set(key,result);
    result.catch(()=>{if(imageTiles.get(key)===result)imageTiles.delete(key);});
    while(imageTiles.size>120)imageTiles.delete(imageTiles.keys().next().value);
    return result;
  }
  async function aerialCanvas(h,view,w,height,ratio,z,list,imagery,status) {
    const tiles=await Promise.all(list.map(t=>fetchTile(z,t.x,t.y,imagery,status)));
    const image=document.createElement('canvas');
    image.width=Math.round(w*ratio);image.height=Math.round(height*ratio);
    const ctx=image.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,0,0);
    list.forEach(({points:[p,right,bottom]},i)=>{
      const s=tiles[i].size;
      ctx.save();
      ctx.transform((right[0]-p[0])/s,(right[1]-p[1])/s,(bottom[0]-p[0])/s,(bottom[1]-p[1])/s,p[0],p[1]);
      ctx.drawImage(tiles[i].pixels,-.2,-.2,s+.4,s+.4);
      ctx.restore();
    });
    const googleCount=tiles.filter(tile=>tile.provider==='google').length;
    const source=imagery.tileSource ? imagery.tileSource(googleCount,tiles.length-googleCount) : (googleCount?'google':'esri');
    const credit=imagery.CREDITS?.[source] || {text:imageryCredit,url:imagerySource};
    return {image,credit};
  }

  function baseLayer(canvas,h,view,lines,w,ht,ratio,unit) {
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(ht*ratio);
    const ctx=canvas.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const {point,scale}=view;
    const background=ctx.createLinearGradient(0,ht,w,0);
    background.addColorStop(0,'#294236');background.addColorStop(.55,'#365744');background.addColorStop(1,'#284a3a');
    ctx.fillStyle=background;ctx.fillRect(0,0,w,ht);
    // A faint paper grain, kept under all course features.
    let seed=54327+h.n;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    ctx.fillStyle='rgba(233,238,189,.085)';
    for(let n=0;n<Math.min(5000,w*ht/60);n++)ctx.fillRect(random()*w,random()*ht,.85,1);
    ctx.strokeStyle='rgba(218,225,183,.05)';ctx.lineWidth=.7;
    const spacing=clamp(30*scale,30,70);
    ctx.beginPath();
    for(let x=spacing/2;x<w;x+=spacing)for(let y=spacing/2;y<ht;y+=spacing){
      ctx.moveTo(x-2,y);ctx.lineTo(x+2,y);ctx.moveTo(x,y-2);ctx.lineTo(x,y+2);
    }
    ctx.stroke();

    const area=(pts,fill,edge,thickness)=>{
      trace(ctx,pts.map(point));ctx.fillStyle=fill;ctx.fill();
      if(edge){ctx.strokeStyle=edge;ctx.lineWidth=thickness;ctx.lineJoin='round';ctx.stroke();}
    };
    const stripe=(shape,step,color)=>{
      ctx.save();trace(ctx,shape.map(point));ctx.clip();ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,scale*step*.5);
      for(let a=-70;a<h.back[0]+110;a+=step){
        const left=point([a-17,-70]),right=point([a+17,70]);ctx.beginPath();ctx.moveTo(...left);ctx.lineTo(...right);ctx.stroke();
      }
      ctx.restore();
    };
    drawLongRough(ctx,h.roughPatches,point,scale,false);
    // Mown fairway, first cut and actual surveyed contour lines.
    for(const shape of h.fairways){
      area(shape,'#8faa70','#68845d',Math.max(3,6*scale));
      stripe(shape,12,'rgba(244,245,186,.14)');
    }
    for(const shape of h.paths??[])area(shape,'#979585','#696e62',Math.max(.5,.3*scale));
    for(const major of [false,true]){
      ctx.strokeStyle=major?'rgba(184,207,146,.24)':'rgba(172,194,141,.13)';ctx.lineWidth=major?.85:.65;ctx.beginPath();
      for(const [a,b,strong] of lines)if(strong===major){ctx.moveTo(...point(a));ctx.lineTo(...point(b));}
      ctx.stroke();
    }
    // Survey canopy offsets use the same strip origin as the ground heights.
    if(h.canopy)h.canopy.forEach((row,i)=>Array.from(row).forEach((char,j)=>{
      const elevation=parseInt(char,36);
      const right=(h.gridStartRight??-40)+j*4;
      if(elevation<3 || (h.n===1 && i<7 && Math.abs(right)<7))return;
      const [x,y]=point([-20+i*4+(random()-.5),right+(random()-.5)]);
      const size=clamp(scale*(2+elevation*.13),1,9);
      ctx.fillStyle='#2a4a35';ctx.beginPath();ctx.ellipse(x+.3*size,y+.24*size,size*1.06,size*.88,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=['#4b6847','#4b714e','#537650','#5f7d50'][Math.floor(random()*4)];
      ctx.beginPath();ctx.ellipse(x,y,size,size*.85,-.36,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='rgba(182,200,140,.25)';ctx.lineWidth=.7;ctx.beginPath();ctx.arc(x,y,size*.83,3.5,4.95);ctx.stroke();
    }));
    for(const shape of h.ditches??[]){
      area(shape,'#646748','#8c8c64',Math.max(.8,.55*scale));
    }
    if(h.shoreBank)area(h.shoreBank,'#939263','#7d865b',Math.max(.5,.3*scale));
    for(const shape of h.waters){
      area(shape,'#426f78','#8da29a',Math.max(1,1.1*scale));
      stripe(shape,5,'rgba(174,215,203,.075)');
    }
    for(const green of h.contextGreens??[])area(green,'#abc584','#788f66',Math.max(1,.8*scale));
    for(const shape of [...h.bunkers,...(h.contextBunkers??[])]){
      area(shape,'#d0bd83','#829263',Math.max(1.5,2.1*scale));
      const outline=shape.map(point),bx=outline.map(p=>p[0]),by=outline.map(p=>p[1]);
      const minX=Math.min(...bx),minY=Math.min(...by),spanX=Math.max(...bx)-minX,spanY=Math.max(...by)-minY;
      ctx.save();trace(ctx,outline);ctx.clip();ctx.fillStyle='#ad985e';
      for(let i=0;i<80;i++)ctx.fillRect(minX+random()*spanX,minY+random()*spanY,1.1,.85);
      ctx.restore();
    }
    for(const shape of h.bunkerIslands??[])area(shape,'#6d905c','#536d47',Math.min(1,.3*scale));
    const green=greenEdge(h);area(green,'#a9c785','#719756',Math.max(2.5,3.5*scale));
    stripe(green,4,'rgba(244,247,196,.1)');
    const teeShape=h.teeOutline??(h.n===1||h.n===9?[[-4,-3.5],[-4,3.5],[4,3.5],[4,-3.5]]:null);
    if(teeShape?.length>=3)area(teeShape,'#b1be89','#81946f',1);
    for(const tee of h.additionalTees??[])area(tee.outline,'#b1be89','#81946f',1);

  }
  // Hatched interiors and observed stake segments are separate layers.
  // Gaps in a survey stay open even where a boundary might continue.
  function courseFeatures(ctx,h,view,aerial) {
    ctx.save();
    const compound=h.contextYard;
    if(compound && !aerial){
      const {yard,buildings}=compound;
      const fill=(outline,colour)=>{
        trace(ctx,outline.map(view.point));ctx.fillStyle=colour;ctx.fill();
      };
      fill(yard.outline,yard.colour);
      for(const surface of yard.surfaces)fill(surface.outline,surface.colour);
      for(const building of buildings)fill(building.footprint,building.roofColour);
    }
    if(h.roadsideContext&&!aerial){
      const {road,coursePerimeter}=h.roadsideContext;
      ctx.lineJoin='round';ctx.lineCap='round';
      trace(ctx,road.centreline.map(view.point),false);
      ctx.strokeStyle='#a2a192';ctx.lineWidth=(road.widthMetres+1.1)*view.scale;ctx.stroke();
      ctx.strokeStyle='#656b69';ctx.lineWidth=road.widthMetres*view.scale;ctx.stroke();
      trace(ctx,coursePerimeter.points.map(view.point),false);
      ctx.strokeStyle='rgba(81,103,68,.63)';ctx.lineWidth=Math.max(.75,.48*view.scale);ctx.stroke();
    }
    const bank=h.retainingBank?.line;
    if(bank?.length>=2){
      trace(ctx,bank.map(view.point),false);
      ctx.lineJoin='round';ctx.lineCap='round';
      const timber=h.retainingBank.material==='timber';
      ctx.strokeStyle=timber?'#534739':aerial?'rgba(44,52,47,.75)':'#535c54';
      ctx.lineWidth=clamp(view.scale*.8,2,4);ctx.stroke();
      ctx.strokeStyle=timber?'#b8a385':aerial?'rgba(213,216,202,.80)':'#c7cbba';
      ctx.lineWidth=clamp(view.scale*.4,.8,2);ctx.stroke();
    }
    const deck=h.crossing?.outline;
    if(deck?.length>=3){
      trace(ctx,deck.map(view.point));
      ctx.fillStyle=aerial?'rgba(167,169,157,.32)':'#a7a99d';ctx.fill();
      ctx.strokeStyle=aerial?'rgba(218,219,202,.66)':'#656d62';
      ctx.lineWidth=clamp(view.scale*.35,.7,1.7);ctx.stroke();
    }
    if(h.teeChannel){
      const channel=h.teeChannel;
      for(const {outline} of channel.sections){
        trace(ctx,outline.map(view.point));
        ctx.fillStyle=channel.reeds===false?(aerial?'rgba(51,67,53,.30)':'#495a49'):(aerial?'rgba(107,109,63,.18)':'#626e43');ctx.fill();
        ctx.strokeStyle=aerial?'rgba(196,200,138,.58)':'#919565';
        ctx.lineWidth=clamp(view.scale*.3,.65,1.4);ctx.stroke();
      }
      for(const deck of channel.crossings){
        trace(ctx,deck.outline.map(view.point));ctx.fillStyle=aerial?'rgba(166,160,144,.36)':'#aaa592';ctx.fill();
        for(const wall of deck.parapets){
          trace(ctx,wall.map(view.point),false);ctx.strokeStyle='#525446';ctx.lineWidth=clamp(view.scale*.40,1,3);ctx.stroke();
        }
      }
    }
    if(h.greenChannel){
      const channel=h.greenChannel;
      ctx.lineJoin='round';ctx.lineCap='round';
      for(const bed of channel.bedPolygons){
        trace(ctx,bed.map(view.point));
        ctx.fillStyle=aerial?'rgba(153,143,111,.53)':'#a59b83';ctx.fill();
        ctx.strokeStyle=aerial?'rgba(79,76,57,.65)':'#78775d';
        ctx.lineWidth=clamp(view.scale*.25,.65,1.2);ctx.stroke();
      }
      trace(ctx,channel.lip.map(view.point),false);ctx.strokeStyle='#5f513c';
      ctx.lineWidth=clamp(view.scale*.65,1.35,4);ctx.stroke();
      ctx.strokeStyle=aerial?'rgba(213,201,166,.86)':'#c7b994';
      ctx.lineWidth=clamp(view.scale*.20,.55,1.5);ctx.stroke();
      for(const crossing of channel.crossings){
        trace(ctx,crossing.outline.map(view.point));
        ctx.fillStyle=aerial?'rgba(171,170,152,.64)':'#a8a696';ctx.fill();
        ctx.strokeStyle=aerial?'rgba(76,77,62,.64)':'#747564';
        ctx.lineWidth=clamp(view.scale*.24,.65,1.3);ctx.stroke();
      }
    }
    for(const tree of h.trees??[]){
      if(aerial&&tree.contextOnly)continue;
      const [x,y]=view.point(tree.point);
      const across=tree.radiusRight*view.scale,along=tree.radiusAlong*view.scale;
      ctx.beginPath();ctx.ellipse(x,y,across,along,view.angle,0,2*Math.PI);
      if(aerial){
        ctx.strokeStyle='rgba(210,230,184,.68)';ctx.lineWidth=1;ctx.stroke();
      }else{
        ctx.fillStyle='#527748';ctx.fill();ctx.strokeStyle='#33583a';ctx.lineWidth=1.1;ctx.stroke();
        ctx.beginPath();ctx.ellipse(x,y,across*.8,along*.8,view.angle,3.35,4.85);
        ctx.strokeStyle='#8ca675';ctx.lineWidth=1;ctx.stroke();
      }
    }
    drawApproachVegetation(ctx,h,view,aerial);
    if(compound?.boundary?.points.length){
      ctx.save();trace(ctx,compound.boundary.points.map(view.point));
      ctx.setLineDash([4,3]);ctx.lineJoin='round';
      ctx.lineWidth=2.6;ctx.strokeStyle='#384139';ctx.stroke();
      ctx.lineWidth=1.3;ctx.strokeStyle='#fffbea';ctx.stroke();ctx.restore();
    }
    let boundaryLabel=null,box=null;
    for(const line of h.obLines??[]){
      const points=line.points.map(view.point);
      if(points.length>1){
        trace(ctx,points,false);ctx.setLineDash([5,4]);ctx.lineJoin='round';
        ctx.lineWidth=3.2;ctx.strokeStyle='#363b36';ctx.stroke();
        ctx.lineWidth=1.6;ctx.strokeStyle='#fffbea';ctx.stroke();ctx.setLineDash([]);
      }
      for(const [i,[x,y]] of points.entries()){
        ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fillStyle='#fffbea';ctx.fill();
        ctx.strokeStyle='#3d4841';ctx.lineWidth=1;ctx.stroke();
        if(!i)continue;
        const [x0,y0]=points[i-1],cx=(x+x0)/2,cy=(y+y0)/2;
        const span=Math.hypot(x-x0,y-y0),b=view.bounds;
        if(span<18 || span<=(boundaryLabel?.span??0) || cx<b.left+8 || cx>b.right-8 || cy<b.top+12 || cy>b.bottom-12)continue;
        boundaryLabel={cx,cy,span};
      }
    }
    if(boundaryLabel){
      const {cx,cy}=boundaryLabel;
      ctx.font='600 11px system-ui,sans-serif';ctx.textBaseline='middle';
      const label='OB · est.',width=ctx.measureText(label).width+10;
      const left=clamp(cx+5,view.bounds.left+2,view.bounds.right-width-2);
      ctx.fillStyle='rgba(42,42,39,.9)';ctx.beginPath();ctx.roundRect(left,cy-16,width,15,4);ctx.fill();
      ctx.fillStyle='#fffbea';ctx.textAlign='left';ctx.fillText(label,left+5,cy-8);
      box=[left,cy-16,left+width,cy-1];
    }
    ctx.restore();
    return box;
  }
  function mapSymbols(ctx,destination,view,w,ht,unit) {
    const {point,scale}=view;
    // The scale follows the selected display units.
    const bar=scale*25*(unit==='m'?1:.9144),x=view.bounds.left+12,y=view.bounds.bottom-7;
    if(bar<w*.35 && ht>145){
      ctx.font='600 9px system-ui,sans-serif';ctx.textAlign='left';ctx.fillStyle='#d4dfc9';ctx.fillText('25 '+unit,x,y-6);
      ctx.strokeStyle='#c2d0b9';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y-3);ctx.lineTo(x,y);ctx.lineTo(x+bar,y);ctx.lineTo(x+bar,y-3);ctx.stroke();
    }
    const [gx,gy]=point(destination);ctx.lineWidth=2.1;ctx.strokeStyle='#f9f3d5';ctx.beginPath();ctx.moveTo(gx,gy);ctx.lineTo(gx,gy-19);ctx.stroke();
    trace(ctx,[[gx+1,gy-20],[gx+14,gy-17],[gx+1,gy-12]]);ctx.fillStyle='#f6d269';ctx.fill();
    ctx.fillStyle='#ffffdf';ctx.beginPath();ctx.arc(gx,gy,2.7,0,Math.PI*2);ctx.fill();
  }
  // Both canvas flags rise 20 pixels above the cup and fly to its right.
  function hitsFlag([x,y],cupX,cupY){
    return Math.abs(x-(cupX+5))<=22 && Math.abs(y-(cupY-10))<=22;
  }
  function drawRedTee(ctx,view,point,selected,occupied){
    const [x,y]=view.point(point),bounds=view.bounds;
    const radius=selected?7.5:6,headY=y-(selected?19:16);
    ctx.save();
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.arc(x,headY,radius,0.55,Math.PI-0.55,true);
    ctx.closePath();ctx.fillStyle=selected?'#bd3341':'#a84049';ctx.fill();
    ctx.strokeStyle='#fff5e8';ctx.lineWidth=1.5;ctx.stroke();
    ctx.beginPath();ctx.arc(x,headY,2.1,0,2*Math.PI);ctx.fillStyle='#fff5e8';ctx.fill();
    occupied.push([x-radius-1,headY-radius-1,x+radius+1,y+1]);
    ctx.font='700 11px system-ui,sans-serif';
    const label='Red tee',width=Math.ceil(ctx.measureText(label).width)+12,height=18;
    const gap=18;
    for(const left of [x+gap,x-gap-width]){
      const top=headY-height/2,right=left+width,bottom=top+height;
      if(left<bounds.left||right>bounds.right||top<bounds.top||bottom>bounds.bottom)continue;
      if(occupied.some(([l,t,r,b])=>left<r+2&&right>l-2&&top<b+2&&bottom>t-2))continue;
      ctx.beginPath();ctx.roundRect(left,top,width,height,5);ctx.fillStyle='#481f24';ctx.fill();
      ctx.strokeStyle='#f0a2a4';ctx.lineWidth=1;ctx.stroke();
      ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#fff6ee';ctx.fillText(label,left+6,headY);
      occupied.push([left,top,right,bottom]);break;
    }
    ctx.restore();
  }
  function overheadLabel(ctx,line,view,occupied){
    if(view.scale<.93)return;
    const bounds=view.bounds,points=line.points.map(view.point);
    ctx.save();ctx.font='600 10px system-ui,sans-serif';ctx.textBaseline='middle';ctx.textAlign='left';
    const label='Overhead line',w=ctx.measureText(label).width+10,h=16;
    for(let i=1;i<points.length;i++){
      const [a,b]=points.slice(i-1,i+1);
      for(const f of [.25,.75,.4,.6,.5]){
        const x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f;
        const left=x-w/2,top=y-h-3;
        if(left<bounds.left+5||left+w>bounds.right-5||top<bounds.top+4||top+h>bounds.bottom-4)continue;
        if(occupied.some(([l,t,r,b])=>left<r+5&&left+w>l-5&&top<b+4&&top+h>t-4))continue;
        ctx.fillStyle='rgba(51,52,65,.88)';ctx.beginPath();ctx.roundRect(left,top,w,h,4);ctx.fill();
        ctx.fillStyle='#eee6ef';ctx.fillText(label,left+5,top+h/2);ctx.restore();return;
      }
    }
    ctx.restore();
  }

  function lateralBounds(h){
    const corridor=h.fairways.flat().map(p=>p[1]);
    for(const tree of h.trees??[])corridor.push(tree.point[1]);
    for(const {ring} of h.roughPatches??[])for(const p of ring)corridor.push(p[1]);
    for(const line of h.obLines??[])for(const point of line.points)corridor.push(point[1]);
    return {minRight:Math.min(-55,...corridor),maxRight:Math.max(55,...corridor)};
  }
  function isPlayableBallPoint(h,point){
    if(!h||!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))return false;
    const {minRight,maxRight}=lateralBounds(h);
    // Match the area the ball can reach using the map's drag and keyboard controls.
    return point[0]>=-20 && point[0]<=h.back[0]+20 && point[1]>=minRight-10 && point[1]<=maxRight+10;
  }

  function mount(container,holeNumber,{onUpdate=()=>{},onBasemap=()=>{},onManualBallMove=()=>{},onClubhouse,onGreenTap,basemap='satellite',insets={},pin:initialPin=null,initialBall=null,teeColour=''}={}) {
    const h=holes[holeNumber];
    if(!h || !container) throw Error('CourseMap needs a mapped hole and a container.');
    const canvas=document.createElement('canvas'), terrain=document.createElement('canvas');
    canvas.tabIndex=0;
    canvas.setAttribute('aria-label','Hole '+h.n+' map. Tap to set a target, or drag the white ball. Use arrow keys for the target, Shift and arrows for the ball, and Escape to clear the target. Pinch to zoom, pan with two fingers, use plus or minus to zoom and zero to fit the hole.');
    const ranges=centreRanges(h);
    const courseRedTee=h.courseTees?.red;
    const selectedRed=teeColour==='red';
    const descriptions=[];
    if(ranges.length)descriptions.push(rangeDescription(h));
    if(courseRedTee)descriptions.push('The red pin marks the red tee.');
    if(descriptions.length)canvas.setAttribute('aria-description',descriptions.join(' '));
    canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;border-radius:inherit;cursor:crosshair;outline-offset:-3px;';
    container.append(canvas);
    // The 18th Blender facade, expressed in this map’s along/right metre frame.
    const clubhousePoint=[439,-6];
    let clubhouseButton=null;
    if(h.n===18 && typeof onClubhouse==='function'){
      clubhouseButton=document.createElement('button');
      clubhouseButton.type='button';
      clubhouseButton.className='clubhouse-plan-mark';
      clubhouseButton.textContent='Clubhouse';
      clubhouseButton.setAttribute('aria-label','Open clubhouse pizza pickup');
      clubhouseButton.setAttribute('aria-haspopup','dialog');
      clubhouseButton.hidden=true;
      clubhouseButton.addEventListener('click',()=>onClubhouse());
      container.append(clubhouseButton);
    }
    const ctx=canvas.getContext('2d'), lines=contourLines(h);
    const initialTarget=h.defaultTarget??(h.n===1?[160.02,1]:null);
    const {minRight,maxRight}=lateralBounds(h);
    const defaultBall=selectedRed&&courseRedTee?courseRedTee:[0,0];
    let startingBall=isPlayableBallPoint(h,initialBall)?[...initialBall]:[...defaultBall];
    let ball=[...startingBall], target=initialTarget&&initialTarget[0]>ball[0]?[...initialTarget]:null, status='', drag=null, w=0, height=0, ratio=1, view, dead=false, locationRequest=0,unit='yd';
    let pin=isOnGreen(h,initialPin)?[...initialPin]:null;
    let defaultTarget=Boolean(target);
    let carryBall,carryDestination,carryResult;
    // A suggested landing point still leaves a second shot. Keep the green
    // hazard reading until the player explicitly chooses a different aim.
    function carryDestinationPoint(){
      return h.n===14&&defaultTarget ? pin||h.centre : target||pin||h.centre;
    }
    function shotCarry(){
      if(h.n!==12&&h.n!==14)return null;
      const destination=carryDestinationPoint();
      if(carryBall!==ball||carryDestination!==destination){
        carryResult=waterCarry(h,ball,destination);
        carryBall=ball;carryDestination=destination;
      }
      return carryResult;
    }
    let fitView,zoomLevel=1,focus=null,terrainView,terrainWidth=0,terrainHeight=0;
    const pointers=new Map();
    let pinch=null,swallowUntilRelease=false;
    const centrePixel=()=>[(fitView.bounds.left+fitView.bounds.right)/2,(fitView.bounds.top+fitView.bounds.bottom)/2];
    function updateView(){
      const base=fitView;
      if(!focus && zoomLevel===1){view=base;return;}
      const centre=centrePixel(),anchor=focus?base.point(focus):centre,z=zoomLevel;
      view={scale:base.scale*z,angle:base.angle,bounds:base.bounds,
        point(p){const [x,y]=base.point(p);return [centre[0]+(x-anchor[0])*z,centre[1]+(y-anchor[1])*z];},
        strip(x,y){return base.strip(anchor[0]+(x-centre[0])/z,anchor[1]+(y-centre[1])/z);}
      };
    }
    function focusOn(point,pixel,magnification){
      zoomLevel=clamp(magnification,1,8);
      const centre=centrePixel(),anchor=fitView.point(point);
      const p=fitView.strip(anchor[0]-(pixel[0]-centre[0])/zoomLevel,anchor[1]-(pixel[1]-centre[1])/zoomLevel);
      // Keep the view in the vicinity of this hole even after a long swipe.
      focus=[clamp(p[0],-60,h.back[0]+60),clamp(p[1],minRight-55,maxRight+55)];
      updateView();
    }
    function drawLayer(image,source,width,height){
      // All gesture views share a bearing. For responsive resizes the new
      // bearing can differ, so transform both source axes from ground points.
      const [x,y]=view.point(source.strip(0,0));
      const [ex,ey]=view.point(source.strip(1,0)),[fx,fy]=view.point(source.strip(0,1));
      ctx.save();ctx.transform(ex-x,ey-y,fx-x,fy-y,x,y);
      ctx.drawImage(image,0,0,width,height);ctx.restore();
    }
    function bakeTerrain(){
      baseLayer(terrain,h,view,lines,w,height,ratio,unit);
      terrainView=view;terrainWidth=w;terrainHeight=height;
    }

    let requested=basemap==='illustrated'?'illustrated':'satellite',aerial=null,loadId=0,imageryTimer=0;
    let currentState='';
    function publishMap(state){
      const visible=aerial && requested==='satellite'?'satellite':'illustrated';
      currentState=state;
      onBasemap({requested,visible,state,credit:visible==='satellite'?(aerial.credit?.text || imageryCredit):'',
        creditUrl:visible==='satellite'?(aerial.credit?.url || imagerySource):''});
    }
    function requestMap(){
      const id=++loadId;
      clearTimeout(imageryTimer);
      if(requested==='illustrated'){aerial=null;publishMap('ready');draw();return;}
      if(!view)return;
      publishMap('loading');
      const stillActive=()=>!dead && id===loadId;
      const sourceView=view,sourceWidth=w,sourceHeight=height;
      let replaced=false;
      imageryTimer=setTimeout(async ()=>{
        if(!stillActive())return;
        try{
          const imagery=await import('../../satellite-provider.js?v=ux-r451290r1');
          if(!stillActive())return;
          const status=imagery.getSatelliteStatus();
          const useGoogle=status.provider==='google';
          // Google returns 512x512 Retina tiles: cap at Z18 and load a single sharp pass
          // to avoid redundant coarse-pass API hits while keeping full Retina resolution.
          const metresPerPixel=1/(view.scale*Math.min(ratio,1.6));
          let z=clamp(Math.round(Math.log2(156543.03*Math.cos(h.tee[0]*rad)/metresPerPixel)),15,useGoogle?18:19);
          let fine=tilePlan(h,view,w,height,z);
          while(fine.length>(useGoogle?24:36) && z>15){z--;fine=tilePlan(h,view,w,height,z);}
          const levels=useGoogle?[z]:[z-1,z];
          for(const level of levels){
            if(!stillActive())return;
            try{
              const plan=level===z?fine:tilePlan(h,view,w,height,level);
              if(!plan.length)continue;
              const picture=await aerialCanvas(h,view,w,height,ratio,level,plan,imagery,status);
              if(!stillActive())return;
              aerial={...picture,view:sourceView,width:sourceWidth,height:sourceHeight};replaced=true;publishMap('ready');draw();
            }catch{ /* A failed overview can still have valid detail tiles. */ }
          }
          if(stillActive()&&!replaced){aerial=null;publishMap('unavailable');draw();}
        }catch{if(stillActive()){aerial=null;publishMap('unavailable');draw();}}
      },100);
    }
    function setBasemap(value){
      const next=value==='illustrated'?'illustrated':'satellite';
      if(next===requested && currentState && currentState!=='unavailable')return;
      requested=next;requestMap();
    }
    function readInsets(){
      const css=window.getComputedStyle(container),values={};
      const override=typeof insets==='function'?insets():insets;
      for(const side of ['top','bottom','left','right']){
        values[side]=Number.isFinite(override?.[side])?override[side]:parseFloat(css.getPropertyValue('--map-inset-'+side))||0;
      }
      return values;
    }
    const within=p=>[clamp(p[0],-20,h.back[0]+20),clamp(p[1],minRight-10,maxRight+10)];
    function notify(){
      onUpdate({front:yards(ball,h.front),centre:yards(ball,h.centre),back:yards(ball,h.back),
        waterCarry:shotCarry(),targetSuggested:defaultTarget,
        ballPoint:[...ball],targetPoint:target?[...target]:null,pinPoint:pin?[...pin]:null,pinDistance:yards(ball,pin||h.centre),
        target:target?yards(ball,target):null,remaining:target?yards(target,pin||h.centre):null,status,zoom:zoomLevel,canFit:zoomLevel!==1 || Boolean(focus)});
    }
    function placeClubhouse(){
      if(!clubhouseButton)return;
      const [x,y]=view.point(clubhousePoint),bounds=view.bounds;
      if(x<bounds.left || x>bounds.right || y<bounds.top || y>bounds.bottom){
        clubhouseButton.hidden=true;
        return;
      }
      clubhouseButton.hidden=false;
      const width=clubhouseButton.offsetWidth,height=clubhouseButton.offsetHeight;
      const top=clamp(y-height/2,bounds.top,bounds.bottom-height);
      const gap=6;
      let left=x+gap;
      let side='right';
      if(left+width>bounds.right){left=x-gap-width;side='left';}
      if(left<bounds.left || top<bounds.top || top+height>bounds.bottom){
        clubhouseButton.hidden=true;
        return;
      }
      clubhouseButton.style.left=Math.round(left)+'px';
      clubhouseButton.style.top=Math.round(top)+'px';
      clubhouseButton.style.setProperty('--anchor-y',Math.round(y-top)+'px');
      clubhouseButton.dataset.side=side;
    }
    function draw(){
      if(dead||!view)return;
      placeClubhouse();
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.fillStyle='#314e3c';ctx.fillRect(0,0,w,height);
      if(terrainView)drawLayer(terrain,terrainView,terrainWidth,terrainHeight);
      const showAerial=aerial && requested==='satellite';
      if(showAerial){
        drawLayer(aerial.image,aerial.view,aerial.width,aerial.height);
        drawLongRough(ctx,h.roughPatches,view.point,view.scale,true);
      }
      if(h.overheadLine?.points?.length>1){
        ctx.save();trace(ctx,h.overheadLine.points.map(view.point),false);
        ctx.lineCap='round';ctx.setLineDash([7,3,1,3]);ctx.strokeStyle='rgba(52,49,65,.65)';
        ctx.lineWidth=2;ctx.stroke();ctx.strokeStyle='rgba(218,198,224,.88)';ctx.lineWidth=.9;ctx.stroke();ctx.restore();
      }
      if(ranges.length)drawRangeLines(ctx,ranges,view.point,4,2);
      const obBox=h.trees?.length || h.obLines?.length || h.retainingBank || h.crossing || h.greenChannel || h.teeChannel || h.contextYard ? courseFeatures(ctx,h,view,showAerial) : null;
      const destination=pin||h.centre;
      const legs=shotLegs(ball,target,pin,h.centre,unit);
      const positions=[ball,...legs.map(leg=>leg.end)];
      const path=positions.map(view.point);
      trace(ctx,path,false);ctx.strokeStyle='rgba(10,26,23,.65)';ctx.lineWidth=3.9;ctx.stroke();
      ctx.lineWidth=1.9;ctx.strokeStyle='#fffefa';ctx.stroke();
      const carry=shotCarry();
      if(carry?.state==='crossing'){
        const [x,y]=view.point(carry.farPoint),[tx,ty]=view.point(carryDestinationPoint());
        const dx=tx-path[0][0],dy=ty-path[0][1];
        const scale=7/Math.hypot(dx,dy);
        ctx.save();ctx.lineCap='round';ctx.beginPath();
        ctx.moveTo(x-dy*scale,y+dx*scale);ctx.lineTo(x+dy*scale,y-dx*scale);
        ctx.strokeStyle='#163b3b';ctx.lineWidth=4;ctx.stroke();
        ctx.strokeStyle='#95f0ec';ctx.lineWidth=2;ctx.stroke();ctx.restore();
      }
      mapSymbols(ctx,destination,view,w,height,unit);
      const tags=[],occupied=obBox?[obBox]:[];
      for(let i=0;i+1<positions.length;i++){
        const [x,y]=path[i],[endX,endY]=path[i+1];
        const dx=endX-x,dy=endY-y,length=Math.hypot(dx,dy);
        const text=h.labelShotLegs?legs[i].label:legs[i].distance;
        const highlight=h.labelShotLegs&&legs[i].remaining;
        ctx.font='700 13px system-ui,sans-serif';
        const tagWidth=Math.ceil(ctx.measureText(text).width)+14,tagHeight=23;
        const side=i===0?1:-1,ax=(x+endX)/2,ay=(y+endY)/2;
        let tx=ax+side*(-dy/Math.max(length,1))*(tagWidth/2+5), ty=ay+side*(dx/Math.max(length,1))*17;
        tx=clamp(tx,view.bounds.left+tagWidth/2+3,view.bounds.right-tagWidth/2-3);
        ty=clamp(ty,view.bounds.top+14,view.bounds.bottom-14);
        if(tags.some(tag=>Math.abs(tag.x-tx)<tagWidth+2 && Math.abs(tag.y-ty)<tagHeight+2))
          ty=clamp(ty+(ty<view.bounds.bottom-42?27:-27),view.bounds.top+14,view.bounds.bottom-14);
        tags.push({x:tx,y:ty});
        occupied.push([tx-tagWidth/2,ty-tagHeight/2,tx+tagWidth/2,ty+tagHeight/2]);
        ctx.beginPath();ctx.roundRect(tx-tagWidth/2,ty-tagHeight/2,tagWidth,tagHeight,6);
        ctx.fillStyle=highlight?'#f4d47e':'rgba(14,33,27,.91)';ctx.fill();ctx.lineWidth=.9;ctx.strokeStyle=highlight?'#604b22':'rgba(255,255,248,.67)';ctx.stroke();
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=highlight?'#302711':'#fffdf0';ctx.fillText(text,tx,ty+.4);ctx.textBaseline='alphabetic';
      }
      if(ranges.length||courseRedTee){
        for(const [x,y] of path)occupied.push([x-13,y-19,x+15,y+13]);
      }
      if(courseRedTee)drawRedTee(ctx,view,selectedRed?startingBall:courseRedTee,selectedRed,occupied);
      if(ranges.length)drawRangeLabels(ctx,ranges,view.point,view.bounds,occupied,unit);
      if(h.overheadLine?.points?.length>1)overheadLabel(ctx,h.overheadLine,view,occupied);
      if(target){
        const [x,y]=view.point(target);
        ctx.strokeStyle='#fff8d2';ctx.lineWidth=2;ctx.fillStyle='rgba(26,47,39,.7)';
        ctx.beginPath();ctx.arc(x,y,8.5,0,2*Math.PI);ctx.fill();ctx.stroke();
        ctx.strokeStyle='#f3d274';ctx.lineWidth=1.55;
        ctx.beginPath();ctx.moveTo(x-13,y);ctx.lineTo(x-5,y);ctx.moveTo(x+5,y);ctx.lineTo(x+13,y);
        ctx.moveTo(x,y-13);ctx.lineTo(x,y-5);ctx.moveTo(x,y+5);ctx.lineTo(x,y+13);ctx.stroke();
        ctx.fillStyle='#f8db85';ctx.beginPath();ctx.arc(x,y,2,0,2*Math.PI);ctx.fill();
      }
      const [x,y]=view.point(ball);
      ctx.beginPath();ctx.arc(x,y,11.5,0,Math.PI*2);ctx.fillStyle='rgba(21,44,33,.63)';ctx.fill();
      ctx.lineWidth=1.3;ctx.strokeStyle='#c3dbac';ctx.stroke();
      ctx.beginPath();ctx.arc(x,y,6.3,0,Math.PI*2);ctx.fillStyle='#fbfeef';ctx.fill();
      ctx.fillStyle='#b3bda7';ctx.beginPath();ctx.arc(x+1.8,y+2,1.2,0,Math.PI*2);ctx.fill();
    }
    function size(force=false){
      if(dead)return;
      const rect=container.getBoundingClientRect();
      if(rect.width<1||rect.height<1)return;
      const nextRatio=Math.min(2.5,window.devicePixelRatio||1),width=Math.round(rect.width),ht=Math.round(rect.height);
      if(force!==true && width===w && ht===height && nextRatio===ratio)return;
      w=width;height=ht;ratio=nextRatio;canvas.width=Math.round(w*ratio);canvas.height=Math.round(height*ratio);
      const padding=readInsets();
      if(clubhouseButton){
        // On phones the HUD and dock include the device safe-area insets.
        const dashboard=container.closest('.map-dashboard');
        const header=dashboard?.querySelector('.map-hud')?.getBoundingClientRect();
        const dock=dashboard?.querySelector('.map-bottom')?.getBoundingClientRect();
        if(header?.height)padding.top=Math.max(padding.top,header.bottom-rect.top+4);
        if(dock?.height)padding.bottom=Math.max(padding.bottom,rect.bottom-dock.top+4);
      }
      const extraPoints=clubhouseButton?[clubhousePoint]:[];
      if(courseRedTee&&!selectedRed)extraPoints.push(courseRedTee);
      if(startingBall[0]!==0||startingBall[1]!==0)extraPoints.push(startingBall);
      fitView=createView(h,w,height,padding,extraPoints);
      updateView();bakeTerrain();draw();
      if(!swallowUntilRelease)requestMap();
    }
    const pointOf=e=>{const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
    const hit=(pt,p,radius)=>p&&Math.hypot(...view.point(p).map((v,i)=>v-pt[i]))<=radius;
    const hasGreenView=h.n===1 && typeof onGreenTap==='function';
    function overFlag(pt){
      if(!hasGreenView || !view)return false;
      const [x,y]=view.point(pin||h.centre);
      return x+14>=0 && x-3<=w && y+3>=0 && y-20<=height && hitsFlag(pt,x,y);
    }
    function moveBall(point){
      ball=point;
      if(defaultTarget && target && ball[0]>=target[0]){target=null;defaultTarget=false;}
    }
    function change(kind,point){
      const p=within(view.strip(...point));
      if(kind==='ball'){moveBall(p);locationRequest++;}else{target=p;defaultTarget=false;}
      status='';draw();notify();
    }
    function frameChanged(){
      bakeTerrain();draw();requestMap();notify();
    }
    function fit(){
      if(!fitView)return;
      focus=null;zoomLevel=1;
      size(true);notify();
    }
    function zoom(delta){
      if(!view || !Number.isFinite(delta) || delta===0)return;
      const next=clamp(zoomLevel*Math.pow(Math.SQRT2,delta),1,8);
      if(Math.abs(next-zoomLevel)<1e-7)return;
      const mid=centrePixel();focusOn(view.strip(...mid),mid,next);
      frameChanged();
    }
    function pair(){
      const [a,b]=Array.from(pointers.values());
      return {mid:[(a[0]+b[0])/2,(a[1]+b[1])/2],span:Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]))};
    }
    function undoDrag(){
      if(!drag?.moved)return;
      ({ball,target,status,defaultTarget}=drag.before);
      // A GPS fix may have arrived after the first finger touched the map.
      if(drag.fix){moveBall(drag.fix.point);status=drag.fix.text;}
      draw();notify();
    }
    function beginPinch(){
      undoDrag();
      drag=null;
      swallowUntilRelease=true;
      const geometry=pair();
      pinch={anchor:view.strip(...geometry.mid),span:geometry.span,zoom:zoomLevel};
      ++loadId;clearTimeout(imageryTimer);draw();
    }
    canvas.addEventListener('pointerdown',e=>{
      if(!view||e.button!==0)return;
      const start=pointOf(e);
      pointers.set(e.pointerId,start);canvas.setPointerCapture(e.pointerId);
      if(pointers.size===2){beginPinch();return;}
      if(swallowUntilRelease||pointers.size!==1)return;
      const kind=hit(start,ball,21)?'ball':hit(start,target,20)?'target':'place';
      drag={id:e.pointerId,kind,start,onFlag:overFlag(start),moved:false,before:{ball,target,status,defaultTarget}};
    });
    canvas.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId)){
        if(hasGreenView && !pointers.size && e.pointerType==='mouse')canvas.style.cursor=overFlag(pointOf(e))?'pointer':'crosshair';
        return;
      }
      const pt=pointOf(e);pointers.set(e.pointerId,pt);
      if(pinch && pointers.size>=2){
        const {mid,span}=pair();
        focusOn(pinch.anchor,mid,pinch.zoom*span/pinch.span);draw();return;
      }
      if(!drag||e.pointerId!==drag.id)return;
      if(Math.hypot(pt[0]-drag.start[0],pt[1]-drag.start[1])>=(drag.onFlag?6:3))drag.moved=true;
      if(drag.moved)change(drag.kind,pt);
    });
    function endPointer(e,commit=false){
      if(!pointers.has(e.pointerId))return;
      pointers.delete(e.pointerId);
      if(swallowUntilRelease){
        if(pointers.size>=2){
          const {mid,span}=pair();pinch={anchor:view.strip(...mid),span,zoom:zoomLevel};
        }else pinch=null;
        if(!pointers.size){swallowUntilRelease=false;frameChanged();}
        return;
      }
      if(drag?.id!==e.pointerId)return;
      const end=pointOf(e);
      if(commit && drag.onFlag && !drag.moved && Math.hypot(end[0]-drag.start[0],end[1]-drag.start[1])<6 && overFlag(end)){
        drag=null;
        onGreenTap(canvas);
        return;
      }
      if(commit && (drag.moved||drag.kind==='place')){
        if(drag.kind==='ball')onManualBallMove();
        change(drag.kind,end);
      }else if(!commit)undoDrag();
      drag=null;
    }
    canvas.addEventListener('pointerup',e=>endPointer(e,true));
    canvas.addEventListener('pointercancel',endPointer);
    canvas.addEventListener('lostpointercapture',endPointer);
    function clearTarget(){target=null;defaultTarget=false;status='';draw();notify();}
    canvas.addEventListener('keydown',e=>{
      if(!view)return;
      const direction={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
      if(['+','=','-','_','0'].includes(e.key)){
        e.preventDefault();
        if(e.key==='0')fit();else zoom(e.key==='-'||e.key==='_'?-1:1);
        return;
      }
      if(e.key==='Escape'){e.preventDefault();clearTarget();return;}
      if(!direction && e.key!=='Enter')return;
      e.preventDefault();
      const destination=pin||h.centre;
      const kind=e.shiftKey?'ball':'target', p=kind==='ball'?ball:target||[(ball[0]+destination[0])/2,(ball[1]+destination[1])/2];
      const pixel=view.point(p),step=3*view.scale;
      if(kind==='ball')onManualBallMove();
      change(kind,pixel.map((v,i)=>v+(direction?direction[i]*step:0)));
    });
    function reset(){onManualBallMove();locationRequest++;ball=[...startingBall];target=null;defaultTarget=false;status='';draw();notify();}
    function setStartingBall(point,{move=true}={}){
      if(dead || (point!==null&&!isPlayableBallPoint(h,point)))return false;
      const next=point??defaultBall;
      const changed=startingBall[0]!==next[0]||startingBall[1]!==next[1];
      startingBall=[...next];
      if(move){
        locationRequest++;
        moveBall([...startingBall]);
        status='';
      }
      if(changed)size(true);else if(move)draw();
      notify();
      return true;
    }
    function applyGpsFix(coords,text=''){
      if(dead)return 'inactive';
      const {latitude,longitude,accuracy}=coords||{};
      if(![latitude,longitude,accuracy].every(Number.isFinite)||accuracy<=0||accuracy>35)return 'weak';
      const point=fromGps(h,latitude,longitude);
      if(point[0]<-15||point[0]>h.back[0]+15||point[1]<minRight||point[1]>maxRight)return 'outside';
      if(drag){
        drag.fix={point,text};
        if(drag.kind==='ball' && drag.moved)return 'ok';
      }
      const moved=point[0]!==ball[0]||point[1]!==ball[1];
      if(moved) {moveBall(point);draw();}
      if(moved||text!==status){status=text;notify();}
      return 'ok';
    }
    function locate(){
      const id=++locationRequest;
      function report(text){if(dead||id!==locationRequest)return;status=text;notify();}
      if(!navigator.geolocation){report('Location unavailable. Drag the ball to your position.');return;}
      report('Finding your position…');
      try{
        navigator.geolocation.getCurrentPosition(({coords})=>{
          if(dead||id!==locationRequest)return;
          const result=applyGpsFix(coords,'GPS position · ±'+Math.round(coords.accuracy)+' m');
          if(result==='weak')report('GPS accuracy is too low. Drag the ball or try GPS again.');
          if(result==='outside')report('GPS is outside the mapped hole. Drag the ball to explore.');
        },err=>report(err.code===1?'Location permission is off. Drag the ball to your position.':'GPS unavailable. Drag the ball or try again.'),{enableHighAccuracy:true,maximumAge:5000,timeout:12000});
      }catch{report('Location unavailable. Drag the ball to your position.');}
    }
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>size()):null;
    observer?.observe(container);
    window.addEventListener('resize',size);
    size();notify();
    return {
      reset,locate,clearTarget,setBasemap,zoom,fit,setStartingBall,
      applyGpsFix(coords){locationRequest++;return applyGpsFix(coords);},
      setPin(point){
        if(point!==null&&!isOnGreen(h,point))return false;
        pin=point?[...point]:null;
        draw();notify();return true;
      },
      setTarget(point){
        if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))return;
        target=within(point);defaultTarget=false;status='';draw();notify();
      },
      setUnit(value){const next=value==='m'?'m':'yd';if(next!==unit){unit=next;draw();}},
      destroy(){dead=true;locationRequest++;loadId++;clearTimeout(imageryTimer);observer?.disconnect();window.removeEventListener('resize',size);clubhouseButton?.remove();canvas.remove();}
    };
  }
  window.RoscommonSurvey.CourseMap={mount,holeData:n=>holes[n],trees,greenEdge,isOnGreen,isPlayableBallPoint,pointInOutline,longRoughAt,drawLongRough,waterCarry,hazardCrossing,centreRanges,rangeDescription,drawRangeLines,drawRangeLabels,bunkerMarks,approachMarks,channelMarks,teeCrossingMarks,shotLegs,fallDirection,hitsFlag};
})();
