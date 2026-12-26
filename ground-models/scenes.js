// Survey coordinates [along hole, right of play, metres above datum].
export const scenes = [null,
  {"centre":[296,0,4.7],"mesh":"../model/hole1-orbit.bin.gz?v=ux-r451317r1","packedBytes":3358527,"partCount":5},
  {"centre":[339.7,0,12.044],"mesh":"hole2-shared-pond-orbit.bin.gz?v=ux-r451317r1","partsPrefix":"hole2-shared-pond-mesh-","packedBytes":3181950},
  {"centre":[299.69,0,8.15],"mesh":"../model/hole3-mapped-orbit.bin.gz","packedBytes":1872169},
  {"centre":[460.04,0,7.531],"mesh":"hole4-mapped-orbit.bin.gz"},
  {"centre":[361.02,0,10.931],"mesh":"hole5-mapped-orbit.bin.gz"},
  {"centre":[144.71,0,12.261],"mesh":"hole6-mapped-orbit.bin.gz"},
  {"centre":[407.78,0,8.176],"mesh":"hole7-mapped-orbit.bin.gz"},
  {"centre":[388.55,0,11.8],"mesh":"hole8-shed-orbit.bin.gz"},
  {"centre":[160.3,0,4.79],"mesh":"hole9-orbit.bin.gz?v=ux-r451317r1"},
  {"centre":[405.97,0,13.77],"mesh":"hole10-mapped-orbit.bin.gz"},
  {"centre":[448.7,0,5.52],"mesh":"hole11-green-orbit.bin.gz"},
  {"centre":[153.78,0,4.63],"mesh":"hole12-roadside-orbit.bin.gz"},
  {"centre":[396.61,0,13.515],"mesh":"hole13-mapped-orbit.bin.gz"},
  {"centre":[367.58,0,4.67],"mesh":"hole14-mapped-orbit.bin.gz"},
  {"centre":[475.11,0,13.199],"mesh":"hole15-mapped-orbit.bin.gz"},
  {"centre":[122.586,0,11.903],"mesh":"hole16-mapped-orbit.bin.gz"},
  {"centre":[333.42,0,6.944],"mesh":"hole17-mapped-orbit.bin.gz"},
  {"centre":[383,0,7.3],"mesh":"hole18-orbit.bin.gz"}
];

// Ground and the flyover use the same binary and its matching mobile fallback.
export function meshSource(number) {
  const {mesh, packedBytes, partCount = 4, partsPrefix = `hole${number}-mesh-`} = scenes[number];
  const url = new URL(mesh, import.meta.url);
  if (!packedBytes) return {url};
  const parts = Array.from({length:partCount}, (_, index) =>
    new URL(`${partsPrefix}${index+1}.json${url.search}`, url));
  return {url, parts, packedBytes};
}
