// The map art is projected from the course guide’s per-hole outlines in metres.
const outdoorMaps = [
  { bunkers: 1, water: true },
  { bunkers: 2, water: true, channel: true },
  { bunkers: 3 },
  { bunkers: 5, boundary: true },
  { bunkers: 3, boundary: true },
  { bunkers: 4 },
  { bunkers: 1 },
  { bunkers: 1 },
  { bunkers: 2, water: true },
  { bunkers: 3 },
  { bunkers: 4 },
  { bunkers: 0, water: true },
  { bunkers: 2 },
  { bunkers: 2, water: true },
  { bunkers: 4 },
  { bunkers: 4 },
  { bunkers: 3 },
  { bunkers: 4, boundary: true }
];

const keyStyle = 'display:inline-flex;align-items:center;gap:6px;white-space:nowrap';

function key(label, fill, border) {
  return `<span style="${keyStyle}"><i aria-hidden="true" style="box-sizing:border-box;width:13px;height:10px;border-radius:4px;background:${fill};border:1px solid ${border}"></i>${label}</span>`;
}

export function holePlan(holeNumber, unit = 'm') {
  const number = Number(holeNumber);
  if (!Number.isInteger(number) || number < 1 || number > outdoorMaps.length) return '';
  const map = outdoorMaps[number - 1];
  const legend = [key('Fairway', '#abd085', '#83a46b'), key('Trees', '#588060', '#416a4c')];
  const description = [`Overhead plan of hole ${number}, from the tee at the bottom to the green at the top.`];

  if (map.bunkers) {
    legend.push(key(map.bunkers === 1 ? 'Bunker' : 'Bunkers', '#eed39b', '#957e4e'));
    description.push(`${map.bunkers} mapped ${map.bunkers === 1 ? 'bunker' : 'bunkers'}.`);
  }
  if (map.water) {
    legend.push(key('Water', '#6ba6ae', '#4e8794'));
    description.push('Water is shown in blue.');
  }
  if (map.channel) {
    legend.push(key('Footbridges', '#c6ad83', '#655d45'));
    description.push('Two footbridges cross the channel near the tees.');
  }
  if (map.boundary) {
    legend.push(`<span style="${keyStyle}"><i aria-hidden="true" style="width:16px;border-top:2px dashed #4b584b"></i>Approx. out of bounds</span>`);
    description.push('The approximate out-of-bounds line is on the right.');
  }

  return `<figure class="hole-plan" style="margin:0">
    <img src="plans/hole-${String(number).padStart(2, '0')}.svg#${unit === 'yd' ? 'yards' : 'metres'}" width="340" height="380" alt="${description.join(' ')}" style="display:block;width:100%;height:auto;max-height:54svh;object-fit:contain;background:#adbea3;border-radius:14px">
    <figcaption style="display:flex;flex-wrap:wrap;gap:8px 14px;padding:12px 0 0;color:#294536;font-size:13px;line-height:1.35">${legend.join('')}</figcaption>
    <small style="display:block;padding-top:10px;color:#516553;font-size:11px">Canopy data · GSI / OPW LiDAR 2011 · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" style="color:inherit">CC BY 4.0</a></small>
  </figure>`;
}
