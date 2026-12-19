// Home artwork only. Use UTC with the course coordinates, so the sky follows
// Roscommon, not the viewer's time zone, and daylight works offline.
const RAD = Math.PI / 180;
const DAY_MS = 86400000;
export const HOME_WEATHER_MAX_AGE = 30 * 60000;

export function freshHomeConditions(sample, now) {
  return Number.isFinite(sample?.at) && now >= sample.at && now - sample.at < HOME_WEATHER_MAX_AGE ? sample : null;
}

function sunlight(now, {lat, lon} = {}) {
  const d = new Date(now);
  if (!Number.isFinite(d.valueOf()) || !Number.isFinite(lat) || Math.abs(lat) > 90 ||
      !Number.isFinite(lon) || Math.abs(lon) > 180) return null;
  const year = d.getUTCFullYear(), start = Date.UTC(year, 0, 1);
  // Approximate solar elevation for artwork (NOAA General Solar Position Calculations).
  const a = 2 * Math.PI * (now - start - DAY_MS / 2) / (Date.UTC(year + 1, 0, 1) - start);
  const c = Math.cos, s = Math.sin;
  const eq = 229.18 * (.000075 + .001868*c(a) - .032077*s(a) - .014615*c(2*a) - .040849*s(2*a));
  const dec = .006918 - .399912*c(a) + .070257*s(a) - .006758*c(2*a) + .000907*s(2*a) - .002697*c(3*a) + .00148*s(3*a);
  const mins = ((now % DAY_MS + DAY_MS) % DAY_MS) / 60000;
  const ha = ((mins + eq + 4*lon) / 4 + 360) % 360 - 180;
  const up = s(lat*RAD)*s(dec) + c(lat*RAD)*c(dec)*c(ha*RAD);
  return {elevation:Math.asin(Math.max(-1, Math.min(1, up))) / RAD, rising:ha < 0};
}

function coverWeather(code) {
  if (code === 0 || code === 1) return 'clear';
  if (code === 2 || code === 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if ([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(code)) return 'rain';
  if ([71,73,75,77,85,86].includes(code)) return 'snow';
  return 'neutral';
}

export function homeAtmosphere(coords, now = Date.now(), sample = null) {
  const weather = freshHomeConditions(sample, now);
  const sun = sunlight(now, coords);
  const light = !sun ? (weather?.isDay === 0 ? 'night' : 'day') :
    sun.elevation < -6 ? 'night' : sun.elevation <= 4 ? (sun.rising ? 'dawn' : 'dusk') : 'day';
  return {light, sky:coverWeather(weather?.weatherCode), weather};
}
