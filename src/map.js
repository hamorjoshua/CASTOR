import {legal, chargers, goals} from './engine.js';
import {coord, place, terrain} from './campaign.js';
import {colleague} from './consuls.js';
import {art, icon} from './symbols.js';

const xy = p => [(p % 5) * 100 + 50, Math.floor(p / 5) * 100 + 50];

function route(start, path) {
  if (!path.length) return '';
  const cells = [start, ...path];
  const points = [], stops = [];
  let angle;
  for (const [i, to] of path.entries()) {
    const from = cells[i];
    const [x, y] = xy(from), [endX, endY] = xy(to);
    const dx = (endX - x) / 100, dy = (endY - y) / 100;
    // Maro may retrace a road after collecting grain. Separate the two
    // directions so the return journey doesn't paint over the outward one.
    const doubled = path.some((p, j) => p === from && cells[j] === to);
    const offset = doubled ? 11 : 0;
    const a = [x + dy * offset, y - dx * offset];
    const b = [endX + dy * offset, endY - dx * offset];
    if (i === 0 || a[0] !== points.at(-1)[0] || a[1] !== points.at(-1)[1]) points.push(a);
    if (i === path.length - 1) {
      // Stop short of the landmark or the standard we are returning to.
      const inset = to === start ? 41 : 27;
      points.push([b[0] - inset * dx, b[1] - inset * dy]);
      angle = Math.atan2(dy, dx) * 180 / Math.PI;
    } else {
      points.push(b);
      if (cells[i + 2] === from) points.push([endX + dx * offset, endY + dy * offset]);
      else stops.push(b);
    }
  }
  const tip = points.at(-1), line = points.join(' ');
  return `<svg class="route" viewBox="0 0 500 500" aria-hidden="true">
    <polyline points="${line}" stroke="#fff1c9" stroke-width="9"/>
    <polyline points="${line}" stroke="currentColor" stroke-width="5.5" stroke-dasharray="9 9"/>
    ${stops.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="6" fill="currentColor" stroke="#fff1c9" stroke-width="2"/>`).join('')}
    <path transform="translate(${tip}) rotate(${angle})" d="M3 0 -20 -12 -16 0 -20 12Z"
      fill="currentColor" stroke="#fff1c9" stroke-width="2"/>
  </svg>`;
}

function cell(s, mode, p, path, target) {
  const kind = terrain(s, p);
  const canAct = legal(s, {type: mode, to: p});
  const cooldown = s.cd[chargers.indexOf(p)];
  const occupied = s.p === p;
  const destination = s.status === 'playing' && (path.at(-1) ?? s.p) === p;
  const objective = target === p && !destination;
  const action = mode === 'lock' ? 'Garrison' : 'March';
  const types = {plain: 'open ground', palisade: 'garrison', ally: 'allied town'};
  const ruins = kind === 'stronghold' && goals.includes(p);
  types.stronghold = ruins ? 'sacked town, enemy camp, costs 2 strength' : 'enemy camp, costs 2 strength';
  const name = [place(s, p), types[kind] ?? kind, occupied && 'army',
    cooldown && `restocking, ${cooldown} remaining`, destination && `${colleague(s).name}’s destination`,
    objective && `${colleague(s).name}’s objective, out of reach today`,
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
    ${objective ? `<span class="aim" aria-hidden="true">${icon('flag')}</span>` : ''}
    ${badge ? `<span aria-hidden="true" class="badge">${badge}</span>` : ''}
  </button>`;
}

export function map(s, mode, path, aims = []) {
  const edge = (side, values) => `<div aria-hidden="true" class="axis ${side}">${[...values].map(v => `<span>${v}</span>`).join('')}</div>`;
  const squares = Array.from({length: 25}, (_, p) => cell(s, mode, p, path, aims.at(-1)?.target)).join('');
  const camp = `<span class="sr-only">Enemy</span> Camp −2${icon('strength')}<span class="sr-only"> strength</span>`;
  const key = [['army', 'Army'], ['town', 'Town'], ['depot', 'Depot'], ['stronghold', camp], ['mountains', 'Mountains']];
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
    // Show the co-consul in command briefly, with the standard still.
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
