// Test the actual indexed Blender mesh against the pyramid from the eye to
// the sign face. This is evaluated once per viewpoint, independently of zoom
// and heading. Terrain, roofs and tree crowns can all interrupt the sightline.
const subtract=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

function inwardPlane(a,b,c,inside,inset=0) {
  const n=cross(subtract(b,a),subtract(c,a)), length=Math.hypot(...n);
  const sign=dot(n,subtract(inside,a))<0 ? -1 : 1;
  const normal=n.map(v=>v*sign/length);
  return [...normal,-dot(normal,a)-inset];
}

function clippedTriangle(points,planes) {
  for (const plane of planes) {
    const clipped=[];
    let a=points.at(-1), da=dot(plane,a)+plane[3];
    for (const b of points) {
      const db=dot(plane,b)+plane[3];
      if ((da<0)!==(db<0)) {
        const t=da/(da-db);
        clipped.push(a.map((v,i)=>v+(b[i]-v)*t));
      }
      if (db>=0) clipped.push(b);
      a=b; da=db;
    }
    if (!clipped.length) return false;
    points=clipped;
  }
  return points.length>=3;
}

export function meshOccludesBoard(geometry,eye,quad) {
  const centre=quad[0].map((v,i)=>(v+quad[2][i])/2);
  const planes=quad.map((a,i)=>inwardPlane(eye,a,quad[(i+1)%4],centre));
  // Leave the face and its turf contact outside the occlusion volume.
  planes.push(inwardPlane(quad[0],quad[1],quad[2],eye,.035));
  const {buffer,count,coords,faces,baseIndices,lo,extent}=geometry;
  const position=new Uint16Array(buffer,coords,count*3);
  const index=new Uint32Array(buffer,faces,baseIndices);
  // Evaluate the five planes in the native vertex encoding. Only triangles
  // crossing the pyramid's boundary need full polygon clipping.
  const local=planes.map(p=>[p[0]*extent[0]/65535,p[1]*extent[1]/65535,
    p[2]*extent[2]/65535,dot(p,lo)+p[3]]);
  const masks=new Uint8Array(count);
  for (let i=0,j=0;i<count;i++,j+=3) {
    const x=position[j],y=position[j+1],z=position[j+2];
    let mask=0;
    for (let k=0;k<local.length;k++) {
      const [a,b,c,d]=local[k];
      if (a*x+b*y+c*z+d<0) mask|=1<<k;
    }
    masks[i]=mask;
  }
  function encoded(i) { return [position[3*i],position[3*i+1],position[3*i+2]]; }
  for (let j=0;j<baseIndices;j+=3) {
    const a=index[j],b=index[j+1],c=index[j+2];
    if (masks[a]&masks[b]&masks[c]) continue;
    if (!masks[a] || !masks[b] || !masks[c]) return true;
    if (clippedTriangle([encoded(a),encoded(b),encoded(c)],local)) return true;
  }
  return false;
}
