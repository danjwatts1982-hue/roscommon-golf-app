// Use the course guide's renderer as the base of the tracker map. Both share the
// tee-relative survey frame. Overlay coordinates and hit testing use its camera.
import './terrain/hole1-trees.js?v=ux-r451260r1';
import './terrain/hole2.js?v=ux-r451260r1';
import './terrain/hole3.js?v=ux-r451260r1';
import './terrain/hole4.js?v=ux-r451260r1';
import './terrain/hole5.js?v=ux-r451260r1';
import './terrain/hole6.js?v=ux-r451260r1';
import './terrain/hole7.js?v=ux-r451260r1';
import './terrain/hole8.js?v=ux-r451260r1';
import './terrain/hole9.js?v=ux-r451260r1';
import './terrain/hole10.js?v=ux-r451260r1';
import './terrain/hole11.js?v=ux-r451260r1';
import './terrain/hole12.js?v=ux-r451260r1';
import './terrain/hole13.js?v=ux-r451260r1';
import './terrain/hole14.js?v=ux-r451260r1';
import './terrain/hole15.js?v=ux-r451260r1';
import './terrain/hole16.js?v=ux-r451260r1';
import './terrain/hole17.js?v=ux-r451260r1';
import './terrain/hole18.js?v=ux-r451260r1';
import './terrain/hole-ranges.js?v=ux-r451260r1';
import './terrain/mapped.js?v=ux-r451260r1';
import './terrain/terrain3d.js?v=ux-r451260r1';
import './terrain/aerial-surface.js?v=ux-r451260r1';

export function mountPlayTerrain(host, hole, redraw, failed) {
  const {Terrain3D, CourseMap, TerrainAerial} = window.RoscommonSurvey;
  const layer = document.createElement('div');
  layer.className = 'play-terrain-source';
  layer.setAttribute('aria-hidden','true');
  layer.inert = true;
  host.append(layer);
  let camera = '', ready = false, surfaceStatus = 'course', surfaceProvider = '', request, previousCredit = '', previousCreditUrl = '', lastInsets = '';
  const terrain = Terrain3D.mount(layer, CourseMap.holeData(hole.number), {
    onFrame() { ready = true; redraw(); },
    onError: failed
  });
  if (!terrain) { layer.remove(); throw Error('Terrain unavailable'); }

  function setSurface(satellite) {
    if (!satellite) {
      if (surfaceStatus === 'course') return;
      request?.abort();
      request = null;
      terrain.setSurface(null);
      surfaceStatus = 'course';
      surfaceProvider = '';
      return;
    }
    if (surfaceStatus !== 'course') return;
    surfaceStatus = 'loading';
    surfaceProvider = '';
    const current = new AbortController();
    request = current;
    TerrainAerial.load(hole.number,{signal:current.signal}).then(photo => {
      if (current !== request) return;
      if (!terrain.setSurface(photo)) throw Error('Surface unavailable');
      previousCredit = photo.credit;
      previousCreditUrl = photo.creditUrl || '';
      surfaceProvider = photo.provider || '';
      surfaceStatus = 'satellite';
    }).catch(() => {
      if (current === request) { surfaceStatus = 'unavailable'; surfaceProvider = ''; redraw(); }
    });
  }
  function frame(options,width,height,top,bottom) {
    setSurface(options.mode === 'lidar-satellite');
    terrain.setRelief(options.relief);
    const feature=options.selectedFeature;
    const useFeatureFocus=hole.number!==1 && (hole.number!==3 || feature?.id!=='roll');
    const focus=options.focus || (useFeatureFocus ? feature?.focus : null);
    const nextCamera=focus ? 'overview' : options.camera || 'overview';
    if(camera!==nextCamera) {camera=nextCamera;terrain.setPreset(nextCamera);}
    const insets = top + '/' + bottom;
    if (lastInsets !== insets) {
      lastInsets = insets;
      // Fit the tee and flag between the HUD and the cards, but paint to every edge.
      layer.style.setProperty('--terrain-top',top + 'px');
      layer.style.setProperty('--terrain-bottom',bottom + 'px');
      terrain.resize();
    }
    if (!ready || !terrain.canvas.clientHeight) return null;
    function projected(point,lift=0) {
      return terrain.project(hole.source.top-point.y*hole.heightM,
        (point.x-.5)*hole.widthM+hole.source.mid,lift);
    }
    let k = 1, dx = 0, dy = 0;
    if (focus) {
      const {a,b,fill=.65} = focus, p=projected(a), q=projected(b);
      const free=Math.max(90,height-top-bottom);
      k=Math.max(1,Math.min(9,free*fill/Math.max(10,Math.abs(q.y-p.y)),width*.8/Math.max(10,Math.abs(q.x-p.x))));
      dx=width/2-k*(p.x+q.x)/2;dy=top+free/2-k*(p.y+q.y)/2;
    }
    const projection = {
      xy(point,lift) {
        const p=projected(point,lift);
        // At this low angle, projecting the tee behind the eye reflects it into the sky.
        if (camera==='roll' && !p.inFront) return {x:NaN,y:NaN};
        return {x:dx+k*p.x,y:dy+k*p.y};
      },
      point(x,y) {
        const [s,t]=terrain.unproject((x-dx)/k,(y-dy)/k);
        return {x:Math.max(0,Math.min(1,.5+(t-hole.source.mid)/hole.widthM)),
          y:Math.max(0,Math.min(1,(hole.source.top-s)/hole.heightM))};
      },
      hit(x,y) { return terrain.hitsGround((x-dx)/k,(y-dy)/k); },
      xScale:1
    };
    return {projection,paint(ctx,view) {
      ctx.save();
      if (view) { ctx.translate(view.x,view.y);ctx.scale(view.k,view.k); }
      ctx.drawImage(terrain.canvas,dx,dy,k*layer.clientWidth,k*layer.clientHeight);
      ctx.restore();
    }};
  }
  return {frame,resetOrbit(){ if(camera) terrain.setPreset(camera); },rotate:(dx,dy)=>terrain.rotate(dx,dy),
    reloadSurface(){ request?.abort(); request=null; terrain.setSurface(null); surfaceStatus='course'; surfaceProvider=''; },
    setFlyoverPose:pose=>terrain.setFlyoverPose?.(pose),
    get credit(){return surfaceStatus==='satellite' ? previousCredit+' · GSI / OPW LiDAR' :
      (surfaceStatus==='loading'?'Loading satellite · ':surfaceStatus==='unavailable'?'Satellite unavailable · ':'')+'GSI / OPW LiDAR 2011 · CC BY 4.0';},
    get creditUrl(){return surfaceStatus==='satellite' ? previousCreditUrl : '';},
    get hasPhoto(){return surfaceStatus==='satellite';},
    get surfaceStatus(){return surfaceStatus;},
    get surfaceProvider(){return surfaceProvider;},
    destroy(){request?.abort();request=null;terrain.destroy();layer.remove();}
  };
}
