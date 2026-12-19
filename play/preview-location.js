// Supply the camera in a private hole preview with the tee or last marked landing.
export function createPreviewLocation(hole, getPoint) {
  const metresPerDegree = 111195;
  const {east, north, top, mid, lat, lon} = hole.source;
  const norm = north ** 2 + east ** 2;
  let watch = null, nextId = 0;
  function fix() {
    const point = getPoint();
    const along = top - point.y * hole.heightM;
    const across = (point.x - .5) * hole.widthM + mid;
    return {
      coords:{
        latitude:lat + (along * north - across * east) / (norm * metresPerDegree),
        longitude:lon + (along * east + across * north) / (norm * metresPerDegree * Math.cos(lat * Math.PI / 180)),
        accuracy:4
      },
      timestamp:Date.now()
    };
  }
  function emit() { if (watch) watch.success(fix()); }
  return {
    emit,
    geolocation:{
      getCurrentPosition(success) { queueMicrotask(() => success(fix())); },
      watchPosition(success) {
        const id = ++nextId;
        watch = {id, success};
        queueMicrotask(() => { if (watch?.id === id) emit(); });
        return id;
      },
      clearWatch(id) { if (watch?.id === id) watch = null; }
    }
  };
}
