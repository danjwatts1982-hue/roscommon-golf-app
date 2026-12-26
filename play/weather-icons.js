// Open-Meteo current conditions use WMO weather codes. All artwork shares a 24 px viewBox.
const paint = (name, fallback) => 'style="fill:var(--wx-' + name + ',' + fallback + ')"';
const line = (name, fallback, width) => 'style="fill:none;stroke:var(--wx-' + name + ',' + fallback + ');stroke-width:' + width + '"';
const sun = '<circle cx="12" cy="12" r="4.7" ' + paint('sun', '#ffcf5c') + '/><path d="M12 2.300v2.300M12 19.400v2.300M2.300 12h2.300M19.400 12h2.300M5.140 5.140l1.630 1.630M17.230 17.230l1.630 1.630M5.140 18.860l1.630-1.630M17.230 6.770l1.630-1.630" ' + line('sun', '#ffcf5c', 1.7) + '/>';
const moon = '<path d="M19.600 14.900A8.300 8.300 0 0 1 9.100 4.400a8.300 8.300 0 1 0 10.500 10.500z" ' + paint('moon', '#dcdcf2') + '/>';
const cloudAs = (name, fallback) => '<path d="M6.600 16.800a4.300 4.300 0 0 1-.500-8.570 5.900 5.900 0 0 1 11.200-.420 4.550 4.550 0 0 1 .300 8.990z" ' + paint(name, fallback) + '/>';
const cloud = cloudAs('cloud', '#dfe8ed'), cloudBack = cloudAs('cloud-back', '#8499a5');
const drops = '<path d="m8.200 19-1 2.600m5.500-2.600-1 2.600m5.500-2.600-1 2.600" ' + line('rain', '#62bdf0', 1.8) + '/>';
const drizzle = '<path d="m8.200 19.200-.300.800m4.700.400-.300.800m4.600-2-.300.800" ' + line('rain', '#62bdf0', 1.8) + '/>';
const snow = '<path d="M8 19.600h.010M12.200 21.600h.010M16.400 19.600h.010" ' + line('snow', '#c9ebfa', 2.6) + '/>';
const lightning = '<path d="M13 13.200 9.200 18.600h2.900L11 23l4.800-6.100h-3l1.500-3.700z" ' + paint('sun', '#ffcf5c') + '/>';
const mist = '<path d="M4 19h16M7 22h10" ' + line('cloud-back', '#8499a5', 1.7) + '/>';
const thermometer = '<path d="M10 13.2V5a2.4 2.4 0 0 1 4.8 0v8.2a4.9 4.9 0 1 1-4.8 0Z" fill="#a5bfca" stroke="#6c919e" stroke-width="1.4"/><path d="M12.4 8.6v7.6" stroke="#f8d486" stroke-width="1.9"/><circle cx="12.4" cy="17.3" r="2.3" fill="#f8d486"/>';

function artwork(code, isDay) {
  const sky = isDay === 0 ? moon : sun;
  switch (code) {
    case 0: return [isDay === 0 ? 'Clear night' : isDay === 1 ? 'Sunny' : 'Clear sky', sky];
    case 1: case 2:
      return [code === 1 ? 'Mainly clear' : 'Partly cloudy',
        '<g transform="translate(8.500 -.500) scale(.66)">' + sky + '</g><g transform="translate(-.500 5.500) scale(.86)">' + cloud + '</g>'];
    case 3: return ['Overcast', '<g transform="translate(8.500 .500) scale(.66)">' + cloudBack + '</g><g transform="translate(-.500 4.500) scale(.90)">' + cloud + '</g>'];
    case 45: case 48: return [code === 45 ? 'Fog' : 'Freezing fog', '<g transform="translate(2 .5) scale(.84)">' + cloud + '</g>' + mist];
    case 51: case 53: case 55: return ['Drizzle', cloud + drizzle];
    case 56: case 57: return ['Freezing drizzle', cloud + drizzle];
    case 61: case 63: case 65: return ['Rain', cloud + drops];
    case 66: case 67: return ['Freezing rain', cloud + drops];
    case 80: case 81: case 82: return ['Rain showers', cloud + drops];
    case 71: case 73: case 75: case 77: return ['Snow', cloud + snow];
    case 85: case 86: return ['Snow showers', cloud + snow];
    case 95: return ['Thunderstorm', cloud + lightning];
    case 96: case 99: return ['Thunderstorm with hail', cloud + lightning + '<path d="M6.500 19.800h.010M18 20.600h.010" ' + line('snow', '#c9ebfa', 2.4) + '/>'];
    default: return ['Conditions unavailable', thermometer];
  }
}

export function weatherAppearance(code, isDay) {
  const [label, drawing] = artwork(code, isDay);
  const svg = '<svg class="weather-glyph" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + drawing + '</svg>';
  return {label, svg};
}

// 45.12.97: three small instruments, one for each thing that changes how far a shot plays. Drawn here, so they look the same
// on every phone; the colours come from the look (shell.css .fx97). Each shows today's truth: the needle points the way the
// wind blows as he faces the flag (the red mark at the top), the ground rises or falls to the flag, and the scale fills to
// today's temperature.
const n2 = v => Number(v.toFixed(2));
const dial = (kind, drawing) => '<svg class="fx97 fx97-' + kind + '" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle class="d" cx="24" cy="24" r="22"/>' + drawing + '</svg>';
const onDial = (r, deg) => n2(24 + r * Math.sin(deg * Math.PI / 180)) + ' ' + n2(24 - r * Math.cos(deg * Math.PI / 180));
const sweep = (r, a, b) => 'M' + onDial(r, a) + 'A' + r + ' ' + r + ' 0 ' + (b - a > 180 ? 1 : 0) + ' 1 ' + onDial(r, b);
const ticks = Array.from({length:11}, (_, i) => (i + 1) * 30).map(deg => 'M' + onDial(deg % 90 ? 17.9 : 16.9, deg) + 'L' + onDial(19.3, deg)).join('');
export function windIcon(angle) {
  return dial('wind', '<path class="t" d="' + ticks + '"/><path class="f" d="M24 8.900l-2.900-4.700h5.800z"/>' + (Number.isFinite(angle)
    ? '<path class="w" transform="rotate(' + Math.round(angle) + ' 24 24)" d="M24 10.500l6.300 12.400-4.900-1.700V36a1.400 1.400 0 0 1-2.800 0V21.200l-4.900 1.700z"/>'
    : '<circle class="c" cx="24" cy="24" r="4.500"/>'));
}
export function elevationIcon(rise) {
  const flat = !Number.isFinite(rise) || Math.abs(rise) < .05, up = rise > 0, from = flat ? 28 : up ? 33 : 19, to = flat ? 28 : up ? 19.500 : 33;
  const edge = y => n2(Math.sqrt(21.300 ** 2 - (y - 24) ** 2)), left = n2(24 - edge(from)), right = n2(24 + edge(to));
  const ground = 'M' + left + ' ' + from + 'H12C22 ' + from + ' 24 ' + to + ' 34 ' + to + 'H' + right;
  return dial('hill', '<path class="g" d="' + ground + 'A21.300 21.300 0 0 1 ' + left + ' ' + from + 'z"/><path class="l" d="' + ground + '"/>' +
    '<circle class="b" cx="12" cy="' + (from - 3.400) + '" r="2.500"/><path class="p" d="M33 ' + to + 'v-11.500"/><path class="f" d="M33.200 ' + (to - 12) + 'l6 2.400-6 2.400z"/>');
}
export function temperatureIcon(tempC) {
  const known = Number.isFinite(tempC), part = known ? (Math.max(-5, Math.min(35, tempC)) + 5) / 40 : 0;
  return dial(!known ? 'temp' : tempC < 12 ? 'temp cold' : tempC < 20 ? 'temp mild' : 'temp hot', '<path class="s" d="' + sweep(17.500, -132, 132) + '"/>' +
    (known ? '<path class="v" d="' + sweep(17.500, -132, -128 + 260 * part) + '"/>' : '') +
    '<text x="' + (known ? 25.600 : 24) + '" y="29" text-anchor="middle">' + (known ? (Math.round(tempC) < 0 ? '−' : '') + Math.abs(Math.round(tempC)) + '°' : '–') + '</text>');
}
// Longer, shorter or no change: up, down or square, as a golf watch shows it.
export function changeMark(value) {
  if (value == null) return '';
  return '<svg class="fx96-mark" viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path fill="currentColor" d="' +
    (value > 0 ? 'M7 1.500 13 12H1z' : value < 0 ? 'M7 12.500 1 2h12z' : 'M2.500 2.500h9v9h-9z') + '"/></svg>';
}
