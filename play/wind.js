// Course conditions and the "plays like" sum that uses them.
import {HOLES, elevation, distanceYards} from './map.js?v=ux-r451290r1';
import {ensureSurveyGround, surveyGroundHeight, surveyGroundState} from './survey-ground.js?v=ux-r451290r1';
export {ensureSurveyGround};

// 42.0.9 (item 1): the ground heights a plan stands on. 'grid' (the hole carries its own heights) and 'survey' (the hole's
// survey has loaded) are complete; 'loading' and 'none' (not asked for yet) are not, and nothing should be planned or shown
// from them; 'flat' means the survey could not be read (offline before it was ever saved): the plan has no slope in it.
export function groundState(number) {
  const h = HOLES[number];
  if (!h) return 'flat';
  if (h.elevation) return 'grid';
  const s = surveyGroundState(number);
  return s === 'ready' ? 'survey' : s === 'unavailable' ? 'flat' : s;
}
export const groundComplete = number => ['grid', 'survey', 'flat'].includes(groundState(number));
// Resolves once the hole's ground is complete (asks for the survey if nobody has yet); true when heights are known.
export function whenGroundComplete(number, tries = 200) {
  if (groundComplete(number)) return Promise.resolve(groundState(number) !== 'flat');
  const started = ensureSurveyGround(number);
  if (started) return started.then(() => groundState(number) !== 'flat');
  // Someone else is loading it: look again shortly (for up to 10 s).
  if (tries <= 0) return Promise.resolve(false);
  return new Promise(resolve => setTimeout(resolve, 50)).then(() => whenGroundComplete(number, tries - 1));
}

// 42.0.9 (item 5): the wind across a shot line, from a to b. mph is the size of the sideways part (whole mph); side is where
// it blows FROM, looking down the line ('left' or 'right'); allow is true from 10 mph. null when the wind is not known.
// The Caddie makes no sideways correction (no drift yardage until there are measured shots); this only says to allow for it.
export const CROSSWIND_MPH = 10;
export function crosswind(number, a, b, wind) {
  if (!(wind?.mph >= 0) || !Number.isFinite(wind.deg) || !HOLES[number] || !a || !b) return null;
  const across = wind.mph * Math.sin((wind.deg - bearingDeg(number, a, b)) * Math.PI / 180);
  const mph = Math.round(Math.abs(across));
  return {mph, side: mph === 0 ? null : across > 0 ? 'right' : 'left', allow: mph >= CROSSWIND_MPH};
}

const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export const compass = deg => POINTS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
export const windText = wind => Number.isFinite(wind?.mph) ? wind.mph + ' mph' + (wind.mph && Number.isFinite(wind.deg) ? ' ' + compass(wind.deg) : '') : '';

// The bag's TrackMan reference carries use a premium ball at 25°C in calm air.
export const REFERENCE_TEMP_C = 25;
// Titleist Golf Ball R&D estimates a 1.5% change in carry per 20°F of air temperature.
const CARRY_CHANGE_PER_C = 0.00135;

// Forecasts and older saved rounds may have only some of these measurements.
export function normalizeWeather(value) {
  if (!value || typeof value !== 'object') return null;
  const result = {};
  if (Number.isFinite(value.mph) && value.mph >= 0) {
    result.mph = Math.round(value.mph);
    if (Number.isFinite(value.deg)) result.deg = ((Math.round(value.deg) % 360) + 360) % 360;
    if (value.byHand === true) result.byHand = true;
  }
  if (Number.isFinite(value.tempC) && value.tempC >= -90 && value.tempC <= 60) {
    result.tempC = Math.round(value.tempC * 10) / 10;
    if (value.tempByHand === true) result.tempByHand = true;
  }
  if (Number.isInteger(value.weatherCode) && value.weatherCode >= 0 && value.weatherCode <= 99) {
    result.weatherCode = value.weatherCode;
    if (value.isDay === 0 || value.isDay === 1) result.isDay = value.isDay;
  }
  if (Number.isFinite(value.humidity) && value.humidity >= 0 && value.humidity <= 100) result.humidity = Math.round(value.humidity);
  if (Number.isFinite(value.pressure) && value.pressure >= 300 && value.pressure <= 1100) result.pressure = Math.round(value.pressure*10)/10;
  if (!Object.keys(result).length) return null;
  result.at = Number.isFinite(value.at) ? value.at : null;
  if (Number.isFinite(value.forecastAt)) result.forecastAt = value.forecastAt;
  return result;
}

// Course coordinates only. "at" is the provider's valid time; forecastAt is receipt time.
// A single request can fill missed quarters after sleep or a lost signal. Open-Meteo's
// 15-minute series may be interpolated and has no surface pressure; never invent it.
export const WEATHER_STEP = 15 * 60000;
export async function fetchWind({past = 0, signal} = {}) {
  const {lat, lon} = HOLES[1].source;
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 7000);
  const cancel = () => stop.abort();
  signal?.addEventListener('abort',cancel,{once:true});
  try {
    if (signal?.aborted) return null;
    const series = 'wind_speed_10m,wind_direction_10m,temperature_2m,relative_humidity_2m';
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat.toFixed(4) + '&longitude=' + lon.toFixed(4) +
      '&current=' + series + ',surface_pressure,weather_code,is_day&wind_speed_unit=mph&temperature_unit=celsius&timeformat=unixtime' +
      (past > 0 ? '&minutely_15=' + series + '&past_minutely_15=' + Math.min(48, Math.ceil(past)) + '&forecast_minutely_15=1' : '');
    const r = await fetch(url, {signal:stop.signal,cache:'no-store',referrerPolicy:'no-referrer'});
    if (!r.ok) return null;
    const {current:c,minutely_15:history} = await r.json();
    if (!c || stop.signal.aborted) return null;
    const forecastAt = Date.now(), at = Number.isFinite(c.time) ? c.time*1000 : forecastAt;
    if (at > forecastAt + 60000 || forecastAt-at >= 2*WEATHER_STEP) return null;
    const result = normalizeWeather({mph:c.wind_speed_10m,deg:c.wind_direction_10m,tempC:c.temperature_2m,
      humidity:c.relative_humidity_2m,pressure:c.surface_pressure,weatherCode:c.weather_code,isDay:c.is_day,at,forecastAt});
    if (past > 0 && result && Array.isArray(history?.time)) {
      result.backfill = [];
      history.time.slice(0,49).forEach((time,i) => {
        if (!Number.isFinite(time) || time*1000 >= at) return;
        const row = normalizeWeather({at:time*1000,mph:history.wind_speed_10m?.[i],deg:history.wind_direction_10m?.[i],
          tempC:history.temperature_2m?.[i],humidity:history.relative_humidity_2m?.[i]});
        if (row && (Number.isFinite(row.mph)||Number.isFinite(row.tempC)))
          result.backfill.push({...row,fetchedAt:forecastAt,source:'historical'});
      });
    }
    return result;
  } catch { return null; } finally { clearTimeout(timer); signal?.removeEventListener('abort',cancel); }
}
// Compass bearing, in degrees, of the line from a to b on a hole.
export function bearingDeg(number, a, b) {
  const h = HOLES[number], across = (b.x - a.x) * h.widthM, along = (a.y - b.y) * h.heightM, {east, north} = h.source;
  return (Math.atan2(along * east + across * north, along * north - across * east) * 180 / Math.PI + 360) % 360;
}
// How much longer or shorter a shot plays. Into the wind adds 1% a mph; downwind takes off half that. A metre of climb adds a yard.
// To the green unless told otherwise: the mark's two legs are worked out the same way.
export function playsLike(number, from, wind, to = HOLES[number].green) {
  const h = HOLES[number], yards = distanceYards(number, from, to);
  let windYd = null, heightYd = null, tempYd = null, dz = null;
  if (wind?.mph > 0 && Number.isFinite(wind.deg)) {
    const head = wind.mph * Math.cos((wind.deg - bearingDeg(number, from, to)) * Math.PI / 180);
    // The wind works on the shot, not the hole: nothing is hit further than about 270. A long, low shot loses less than a short, high one.
    const shot = Math.min(yards, 270), t = Math.max(0, Math.min(1, (shot - 180) / 80));
    windYd = Math.round(shot * (head > 0 ? .01 - .003 * t : .005 + .0005 * t) * head);
  } else if (wind?.mph === 0) windYd = 0;
  if (Number.isFinite(wind?.tempC)) {
    const carryFactor = 1 + (wind.tempC - REFERENCE_TEMP_C) * CARRY_CHANGE_PER_C;
    tempYd = Math.round(yards / carryFactor - yards) || 0;
  }
  const groundHeight = h.elevation ? elevation : surveyGroundHeight;
  const first = groundHeight(h, from), last = groundHeight(h, to);
  if (Number.isFinite(first) && Number.isFinite(last)) {
    dz = last - first;
    heightYd = Math.round(dz * 1.0936);
  }
  return {windYd, heightYd, tempYd, dz, total:(windYd ?? 0) + (heightYd ?? 0) + (tempYd ?? 0),
    known:windYd !== null || heightYd !== null || tempYd !== null};
}
