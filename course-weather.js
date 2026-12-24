import {weatherAppearance} from './weather-icons.js?v=ux-r451290r1';

// First tee at Roscommon. The welcome screen works without device location.
const endpoint = 'https://api.open-meteo.com/v1/forecast?latitude=53.6186&longitude=-8.1811&current=temperature_2m,weather_code,is_day,wind_speed_10m,wind_direction_10m&wind_speed_unit=mph&temperature_unit=celsius&timeformat=unixtime';
const compass = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
const wetCodes = new Set([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99]);
export const refreshInterval = 15 * 60 * 1000;

export function isCurrent(conditions, now = Date.now()) {
  const age = now - conditions?.at;
  return age >= -60000 && age < 2 * refreshInterval;
}

export async function fetchCourseWeather() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(endpoint, {signal:controller.signal});
    if (!response.ok) return null;
    const {current} = await response.json();
    if (!Number.isFinite(current?.time)) return null;
    const at = current.time * 1000;
    if (!isCurrent({at})) return null;
    const {temperature_2m:temp, weather_code:code, wind_speed_10m:speed, wind_direction_10m:bearing} = current;
    const {label,svg} = weatherAppearance(code,current.is_day);
    const heading = [label === 'Conditions unavailable' ? '' : label, Number.isFinite(temp) ? Math.round(temp)+'°' : ''].filter(Boolean).join(' · ');
    const mph = Number.isFinite(speed) && speed >= 0 ? Math.round(speed) : null;
    const deg = Number.isFinite(bearing) && bearing >= 0 && bearing <= 360 ? bearing : null;
    const direction = deg == null ? '' : compass[Math.round(deg/22.5)%16]+' ';
    const wind = mph == null ? '' : mph === 0 ? 'Calm' : direction+mph+' mph';
    if (!heading && !wind) return null;
    return {at,heading,svg,wind,mph,deg,sky:wetCodes.has(code) ? 'rain' : 'neutral'};
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
