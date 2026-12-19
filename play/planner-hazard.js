// Intersect the intended straight line with mapped hazard edges, not the
// nearest point sideways. Only show a carry when the target is past the exit.
function inside(ring,x,y,includeBank = false) {
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ax,ay]=ring[j], [bx,by]=ring[i];
    // A tangent or a path along the bank traverses no open water.
    const dx = bx-ax, dy = by-ay, tolerance = 1e-10;
    if (x >= Math.min(ax,bx)-tolerance && x <= Math.max(ax,bx)+tolerance &&
        y >= Math.min(ay,by)-tolerance && y <= Math.max(ay,by)+tolerance &&
        Math.abs((x-ax)*dy - (y-ay)*dx) <= tolerance*Math.hypot(dx,dy)) return includeBank;
    if ((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) hit=!hit;
  }
  return hit;
}
export function plannerHazard(rings, from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  let last = null;
  for (const [kind,label] of [['sand','bunker'],['water','water']]) {
    for (const ring of rings[kind] || []) {
      const edges = [];
      for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
        const [ax,ay]=ring[j], [bx,by]=ring[i], ex=bx-ax, ey=by-ay;
        const cross=dx*ey-dy*ex;
        if (!cross) continue;
        const qx=ax-from.x, qy=ay-from.y, t=(qx*ey-qy*ex)/cross, u=(qx*dy-qy*dx)/cross;
        if (t>0 && u>=0 && u<1) edges.push(t);
      }
      edges.push(0,1);
      const positions=[...new Set(edges)].sort((a,b)=>a-b);
      for (let i=1;i<positions.length;i++) {
        const a=positions[i-1], b=positions[i];
        if (a>=1) break;
        const t=Math.min(b,1), middle=(a+t)/2;
        if (t-a<1e-8 || !inside(ring,from.x+dx*middle,from.y+dy*middle)) continue;
        if (last && last.t>=t) continue;
        last={t,label,inside:b===1 && inside(ring,to.x,to.y)};
      }
    }
  }
  return last && {...last,point:{x:from.x+dx*last.t,y:from.y+dy*last.t}};
}

// The carry is the last far-bank crossing on this finite shot line.
// Both the ball and its destination have to be on dry ground.
export function waterCarryPoint(water, from, to) {
  if (![from,to].every(p => p && Number.isFinite(p.x) && Number.isFinite(p.y))) return null;
  if (water.some(ring => inside(ring,from.x,from.y,true) || inside(ring,to.x,to.y,true))) return null;
  return plannerHazard({water}, from, to)?.point ?? null;
}
