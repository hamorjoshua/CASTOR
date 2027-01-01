import {legal, initialState} from './engine.js';
import {boards, geography, regions} from './geography.js';
import {coord, place, terrain} from './campaign.js';
import {colleague} from './consuls.js';
import {art, icon} from './symbols.js';

const xy = p => [(p % 5) * 100 + 50, Math.floor(p / 5) * 100 + 50];

// Draw a track for every physical connection. A wavering line keeps the
// cartographer's roads distinct from the straight red order of march.
function drawRoads(board) {
  let d = '';
  board.roads.forEach((adjacent, p) => {
    for (const q of adjacent) {
      if (q < p) continue;
      const [x, y] = xy(p);
      const bend = (p + q) % 4 === 1 ? 9 : -9;
      d += `M${x} ${y}` + (q === p + 1 ? `q25 ${bend} 50 0t50 0` : `q${bend} 25 0 50t0 50`);
    }
  });
  return `<svg class="roads" viewBox="0 0 500 500" aria-hidden="true">
    <path d="${d}" stroke="#9f7940" opacity=".26" stroke-width="7" stroke-dasharray="15 1 9 .7"/>
    <path d="${d}" stroke="#fff2cc" opacity=".82" stroke-width="5"/>
  </svg>`;
}
const networks = Object.fromEntries(regions.map(id => [id, drawRoads(boards[id])]));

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

// Highlight the landward edges of each water square. The open sea continues
// across cell boundaries and off the chart.
function coast(board, p) {
  const shore = [
    [p - 5, 'M0 4 Q25 2 48 5 T100 4'],
    [p % 5 === 0 ? -1 : p - 1, 'M4 0 Q2 25 5 48 T4 100'],
    [p % 5 === 4 ? -1 : p + 1, 'M96 0 Q98 25 95 48 T96 100'],
    [p + 5, 'M0 96 Q25 98 48 95 T100 96']
  ].filter(([q]) => q >= 0 && q < 25 && !board.sea.includes(q)).map(([,d]) => d).join(' ');
  return `<svg class="shore" viewBox="0 0 100 100" aria-hidden="true"><path d="${shore}" stroke="#f9e6ac" stroke-width="9"/><path d="${shore}" stroke="#85674a" stroke-width="2"/></svg>`;
}

function cell(s, mode, p, path, target, mark) {
  const board = geography(s);
  const kind = terrain(s, p);
  const canAct = mode && legal(s, {type: mode, to: p});
  const cooldown = s.cd[board.depots.indexOf(p)];
  const occupied = s.p === p;
  const destination = path && s.status === 'playing' && (path.at(-1) ?? s.p) === p;
  const objective = target === p && !destination;
  const action = mode === 'lock' ? 'Garrison' : 'March';
  const types = {plain: 'open ground', palisade: 'garrison', ally: 'allied town', sea: 'sea, impassable'};
  const ruins = kind === 'stronghold' && board.towns.includes(p);
  types.stronghold = ruins ? 'sacked town, enemy camp, costs 2 strength' : 'enemy camp, costs 2 strength';
  const name = [place(s, p), types[kind] ?? kind, occupied && 'army',
    cooldown && `restocking, ${cooldown} remaining`, destination && `${colleague(s).name}’s destination`,
    objective && `${colleague(s).name}’s objective, out of reach today`,
    canAct && action].filter(Boolean).join(', ');
  const cls = ['square', kind, canAct && 'available', occupied && 'here',
    destination && 'destination', cooldown && 'restocking', mark === p && 'marked'].filter(Boolean).join(' ');
  let landmark = '';
  if (kind === 'palisade') landmark = icon('garrison');
  else if (kind === 'sea') landmark = coast(board, p);
  else if (ruins) landmark = art('ruined-camp');
  else if (kind !== 'plain') landmark = art(kind === 'ally' ? 'town' : kind);
  const badge = kind === 'ally' ? icon('tick') : cooldown;
  const contents = `${landmark}
    ${objective ? `<span class="aim" aria-hidden="true">${icon('flag')}</span>` : ''}
    ${badge ? `<span aria-hidden="true" class="badge">${badge}</span>` : ''}`;
  if (!mode) return `<span class="${cls}">${contents}</span>`;
  return `<button type="button" data-do="cell-${p}" class="${cls}" aria-label="${name}"
    ${canAct ? '' : 'disabled'}>${contents}</button>`;
}

function fields(s, mode, path, aims = [], mark) {
  const {id} = geography(s);
  const target = aims.at(-1)?.target;
  const squares = Array.from({length: 25}, (_, p) => cell(s, mode, p, path, target, mark)).join('');
  return `<span class="fields ${id}">
    ${networks[id]}${squares}${path ? route(s.p, path) : ''}
    <span class="standard ${s.turn % 2 === 0 ? 'consul' : ''}"
      style="left:${s.p % 5 * 20}%;top:${Math.floor(s.p / 5) * 20}%">${art('army')}</span>
  </span>`;
}

function frame(contents) {
  const edge = (side, values) => `<div aria-hidden="true" class="axis ${side}">${[...values].map(v => `<span>${v}</span>`).join('')}</div>`;
  return `<div class="frame">
    ${edge('north', 'ABCDE')}${edge('south', 'ABCDE')}${edge('west', '12345')}${edge('east', '12345')}
    ${contents}
  </div>`;
}

export function thumbnail(region) {
  return `<span class="thumbnail" aria-hidden="true">${fields(initialState(undefined, region))}</span>`;
}

export function reviewMap(s, path, aims, mark) {
  return `<div class="review-map" aria-hidden="true">${frame(fields(s, null, path, aims, mark))}</div>`;
}

export function map(s, mode, path, aims = []) {
  const board = geography(s);
  const camp = `<span class="sr-only">Enemy</span> Camp −2${icon('strength')}<span class="sr-only"> strength</span>`;
  const barrier = board.sea.length ? ['sea', 'Sea'] : ['mountains', 'Mountains'];
  const key = [['army', 'Army'], ['town', 'Town'], ['depot', 'Depot'], ['stronghold', camp], barrier];
  return `<section class="atlas" aria-label="Campaign map · ${board.name}">
    <div class="map-stage">${frame(fields(s, mode, path, aims))}</div>
    <div class="map-key">${key.map(([kind, label]) => `<span>${art(kind)}${label}</span>`).join('')}</div>
  </section>`;
}

// Animate only the recorded path. The engine has already committed the result.
export async function march(start, path, signal, transferring = false) {
  const stageMs = 200;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const standard = document.querySelector('.standard');
  const [x0, y0] = xy(start);
  const frames = [start, ...path].map(p => {
    const [x, y] = xy(p);
    return {transform: `translate(${x - x0}%, ${y - y0}%)`};
  });
  if (!path.length) frames.push(frames[0]);
  frames.unshift(frames[0]);
  frames.push(frames.at(-1));
  const duration = Math.max(transferring ? 1200 : 600, reduced ? 0 : (frames.length - 1) * stageMs);
  // A still interval respects reduced motion and is interruptible as well.
  const animation = standard.animate(reduced ? [{}, {}] : frames, {duration, fill: 'forwards'});
  signal.addEventListener('abort', () => animation.finish(), {once: true});
  await animation.finished;
}
