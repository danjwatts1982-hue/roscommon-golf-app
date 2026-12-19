// Find the nearest free space to a projected target, inside the visible part
// of the map. All coordinates are CSS pixels relative to the map.
export function placeTargetAction([x,y], width, height, bounds, obstacles) {
  const [left,top,right,bottom]=bounds;
  if(right-left<width || bottom-top<height) return null;
  const maxX=right-width, maxY=bottom-height, gap=4;
  const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
  const xs=new Set([clamp(x-width/2,left,maxX),left,maxX]);
  const ys=new Set([clamp(y-height/2,top,maxY),top,maxY]);
  // The closest valid position is centred on the pin or touches an obstacle
  // or viewport edge. Considering those edges handles narrow screens too.
  for(const [l,t,r,b] of obstacles) {
    if(r+gap<left || b+gap<top || l-gap>right || t-gap>bottom) continue;
    xs.add(clamp(l-width-gap,left,maxX)); xs.add(clamp(r+gap,left,maxX));
    ys.add(clamp(t-height-gap,top,maxY)); ys.add(clamp(b+gap,top,maxY));
  }
  let best=null, nearest=Infinity;
  for(const px of xs) for(const py of ys) {
    const distance=(px+width/2-x)**2+(py+height/2-y)**2;
    if(distance>=nearest || obstacles.some(([l,t,r,b])=>
      px<r+gap && px+width>l-gap && py<b+gap && py+height>t-gap)) continue;
    best=[px,py]; nearest=distance;
  }
  return best;
}
