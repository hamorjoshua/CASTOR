import {legal, chargers, goals} from './engine.js';
import {coord, place, terrain} from './campaign.js';
import {art, icon} from './symbols.js';

const xy = p => [(p % 5) * 100 + 50, Math.floor(p / 5) * 100 + 50];

function route(start, path) {
  if (!path.length) return '';
  const points = [start, ...path].map(xy);
  // End just inside the destination square, leaving its landmark legible.
  const [x, y] = points.pop();
  const [prevX, prevY] = points.at(-1);
  const dx = (x - prevX) / 100, dy = (y - prevY) / 100;
  const tip = [x - 27 * dx, y - 27 * dy];
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  const line = [...points, tip].join(' ');
  return `<svg class="route" viewBox="0 0 500 500" aria-hidden="true">
    <polyline points="${line}" stroke="#fff1c9" stroke-width="9"/>
    <polyline points="${line}" stroke="currentColor" stroke-width="5.5" stroke-dasharray="9 9"/>
    ${points.slice(1).map(([x,y]) => `<circle cx="${x}" cy="${y}" r="6" fill="currentColor" stroke="#fff1c9" stroke-width="2"/>`).join('')}
    <path transform="translate(${tip}) rotate(${angle})" d="M3 0 -20 -12 -16 0 -20 12Z"
      fill="currentColor" stroke="#fff1c9" stroke-width="2"/>
  </svg>`;
}

function cell(s, mode, p, path) {
  const kind = terrain(s, p);
  const canAct = legal(s, {type: mode, to: p});
  const cooldown = s.cd[chargers.indexOf(p)];
  const occupied = s.p === p;
  const destination = path.at(-1) === p;
  const action = mode === 'lock' ? 'Garrison' : 'March';
  const types = {plain: 'open ground', palisade: 'garrison', ally: 'allied town'};
  const ruins = kind === 'stronghold' && goals.includes(p);
  types.stronghold = ruins ? 'sacked town, enemy camp, costs 2 strength' : 'enemy camp, costs 2 strength';
  const name = [place(s, p), types[kind] ?? kind, occupied && 'army',
    cooldown && `restocking, ${cooldown} remaining`, destination && 'Vellor’s destination',
    canAct && action].filter(Boolean).join(', ');
  const cls = ['square', kind, canAct && 'available', occupied && 'here',
    destination && 'destination', cooldown && 'restocking'].filter(Boolean).join(' ');
  let landmark = '';
  if (kind === 'palisade') landmark = icon('garrison');
  else if (ruins) landmark = art('ruined-camp');
  else if (kind !== 'plain') landmark = art(kind === 'ally' ? 'town' : kind);
  const badge = kind === 'ally' ? icon('tick') : cooldown;
  return `<button type="button" data-do="cell-${p}" class="${cls}" aria-label="${name}"
    ${canAct ? '' : 'disabled'}>${landmark}
    ${badge ? `<span aria-hidden="true" class="badge">${badge}</span>` : ''}
  </button>`;
}

export function map(s, mode, path) {
  const edge = (side, values) => `<div aria-hidden="true" class="axis ${side}">${[...values].map(v => `<span>${v}</span>`).join('')}</div>`;
  const squares = Array.from({length: 25}, (_, p) => cell(s, mode, p, path)).join('');
  const key = [['army', 'Army'], ['town', 'Town'], ['depot', 'Depot'], ['stronghold', 'Enemy camp · −2 strength'], ['mountains', 'Mountains']];
  return `<section class="atlas" aria-label="Campaign map">
    <div class="map-stage"><div class="frame">
      ${edge('north', 'ABCDE')}${edge('south', 'ABCDE')}${edge('west', '12345')}${edge('east', '12345')}
      <div class="fields">
        ${squares}${route(s.p, path)}
        <div class="standard ${s.turn % 2 === 0 ? 'consul' : ''}"
          style="left:${s.p % 5 * 20}%;top:${Math.floor(s.p / 5) * 20}%">${art('army')}</div>
      </div>
    </div></div>
    <div class="map-key">${key.map(([kind, label]) => `<span>${art(kind)}${label}</span>`).join('')}</div>
  </section>`;
}

// Animate only the recorded path. The engine has already committed the result.
export async function march(start, path) {
  const stageMs = 200;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // Show Vellor in command for the shortest turn, with the standard still.
    return new Promise(resolve => setTimeout(resolve, 3 * stageMs));
  }
  const standard = document.querySelector('.standard');
  const [x0, y0] = xy(start);
  const frames = [start, ...path].map(p => {
    const [x, y] = xy(p);
    return {transform: `translate(${x - x0}%, ${y - y0}%)`};
  });
  if (!path.length) frames.push(frames[0]);
  frames.unshift(frames[0]);
  frames.push(frames.at(-1));
  await standard.animate(frames, {duration: (frames.length - 1) * stageMs, fill: 'forwards'}).finished;
}
