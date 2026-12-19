// Open-Meteo current conditions use WMO weather codes. All artwork shares a 24 px viewBox.
const sun = '<g stroke="#ffc657" stroke-width="1.7"><circle cx="12" cy="12" r="4.6" fill="#ffd474" stroke="#df9d36"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8m10.4 10.4L19 19M5 19l1.8-1.8M17.2 6.8 19 5"/></g>';
const moon = '<path d="M18.8 16.2A8.6 8.6 0 0 1 8.1 4.4 8.6 8.6 0 1 0 20 15.7z" fill="#e9e5ff" stroke="#ada7d4" stroke-width="1.2"/><path d="m17.5 2 .9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" fill="#ffe397"/>';
const cloud = '<path d="M6.1 16.4a4.1 4.1 0 1 1 .2-8.2 5.7 5.7 0 0 1 10.6-.4 4.4 4.4 0 1 1 .7 8.6z" fill="#e0eaf0" stroke="#8da8b9" stroke-width="1.35"/>';
const drops = '<path d="m8 19-1 2m6-2-1 2m6-2-1 2" stroke="#59b9ed" stroke-width="2.2"/>';
const drizzle = '<g fill="#75c9ed"><circle cx="8" cy="19.8" r="1.15"/><circle cx="13" cy="21.2" r="1.15"/><circle cx="18" cy="19.8" r="1.15"/></g>';
const snow = '<path d="M12 16.9v6m-2.6-4.5 5.2 3m0-3-5.2 3" stroke="#6ebfe1" stroke-width="1.5"/><g fill="#98d7ef"><circle cx="6.5" cy="20" r="1.1"/><circle cx="17.5" cy="20" r="1.1"/></g>';
const lightning = '<path d="m12.3 13.2-3.6 6h3.1l-.9 4.2 6.3-8h-3.5l1.4-2.2z" fill="#ffd26a" stroke="#a8782d" stroke-width=".85"/>';
const mist = '<path d="M3 17h11m3 0h4M6 20h12" stroke="#a6c7cd" stroke-width="1.8"/>';
const thermometer = '<path d="M10 13.2V5a2.4 2.4 0 0 1 4.8 0v8.2a4.9 4.9 0 1 1-4.8 0Z" fill="#a5bfca" stroke="#6c919e" stroke-width="1.4"/><path d="M12.4 8.6v7.6" stroke="#f8d486" stroke-width="1.9"/><circle cx="12.4" cy="17.3" r="2.3" fill="#f8d486"/>';

function artwork(code, isDay) {
  const sky = isDay === 0 ? moon : sun;
  switch (code) {
    case 0: return [isDay === 0 ? 'Clear night' : isDay === 1 ? 'Sunny' : 'Clear sky', sky];
    case 1: case 2:
      return [code === 1 ? 'Mainly clear' : 'Partly cloudy',
        '<g transform="translate(8 -1) scale(.73)">' + sky + '</g><g transform="translate(0 6) scale(.83)">' + cloud + '</g>'];
    case 3: return ['Overcast', '<g transform="translate(7 1) scale(.71)">' + cloud + '</g><g transform="translate(0 3) scale(.94)">' + cloud + '</g>'];
    case 45: case 48: return [code === 45 ? 'Fog' : 'Freezing fog', '<g transform="translate(2 .5) scale(.84)">' + cloud + '</g>' + mist];
    case 51: case 53: case 55: return ['Drizzle', cloud + drizzle];
    case 56: case 57: return ['Freezing drizzle', cloud + drizzle];
    case 61: case 63: case 65: return ['Rain', cloud + drops];
    case 66: case 67: return ['Freezing rain', cloud + drops];
    case 80: case 81: case 82: return ['Rain showers', cloud + drops];
    case 71: case 73: case 75: case 77: return ['Snow', cloud + snow];
    case 85: case 86: return ['Snow showers', cloud + snow];
    case 95: return ['Thunderstorm', cloud + lightning];
    case 96: case 99: return ['Thunderstorm with hail', cloud + lightning + '<g fill="#99d6ee"><circle cx="6" cy="19" r="1"/><circle cx="18" cy="21" r="1"/></g>'];
    default: return ['Conditions unavailable', thermometer];
  }
}

export function weatherAppearance(code, isDay) {
  const [label, drawing] = artwork(code, isDay);
  const svg = '<svg class="weather-glyph" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + drawing + '</svg>';
  return {label, svg};
}
