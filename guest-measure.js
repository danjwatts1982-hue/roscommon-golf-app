// Positions in the course survey are horizontal metres along and right of play.
export function guestTee(hole, tee = 'white') {
  const colour = String(tee).toLowerCase();
  const marked = ['red', 'green', 'white', 'blue'].includes(colour) && hole.courseTees?.[colour];
  const [s, t] = marked || hole.referenceTee;
  return {s, t, mapped: Boolean(marked)};
}

export function isWaterViewpoint(hole, point) {
  return hole.waters?.some(ring => window.CourseMap.pointInOutline(ring, [point.s, point.t], true));
}

export function measureLegs(hole, tee, target, unit) {
  if (!Number.isFinite(target?.s) || !Number.isFinite(target?.t)) return null;
  const start = guestTee(hole, tee);
  const [s, t] = hole.centre;
  const metresPerUnit = unit === 'yd' ? 0.9144 : 1;
  return {
    toTarget: Math.round(Math.hypot(target.s - start.s, target.t - start.t) / metresPerUnit),
    toCentre: Math.round(Math.hypot(s - target.s, t - target.t) / metresPerUnit),
    unit: unit === 'yd' ? 'yd' : 'm',
    mapped: start.mapped
  };
}
