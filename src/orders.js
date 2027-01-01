import {art, icon} from './symbols.js';
import {transferDay} from './engine.js';
import {tablet} from './appointments.js';
import {reviewMap} from './map.js';
import {colleague} from './consuls.js';
import {coord, expenditure, intention, outcome, stages, stores, warning} from './campaign.js';

const player = new URL('./art/player.webp', import.meta.url).href;

function itinerary(s, path, next) {
  if (!path.length) return `${s.hp > next.hp ? 'Assault' : 'Hold'} at <b>${coord(s.p)}</b>`;
  // A depot detour can retrace the same road. Spell out every visit.
  const cells = [s.p, ...path].map(coord);
  const last = cells.pop();
  return `<span aria-hidden="true">${cells.join(' → ')} → <b>${last}</b></span>
    <span class="sr-only">From ${[...cells, last].join(' to ')}</span>`;
}

function result(s, consul) {
  const won = s.status === 'won', early = s.successor && s.turn < transferDay;
  return `<section class="orders result ${won ? 'triumph' : 'rout'}">
    ${s.successor ? tablet(s) : ''}
    <div class="citation">
      ${art(won ? 'medal ' + s.region : 'regalia fallen')}
      <div>
        <h3>${won ? 'Victory' : 'Defeat'} <span>with ${consul.name}</span></h3>
        <p>${outcome(s)}</p>
        ${early ? '<small>No transfer took place.</small>' : ''}
      </div>
      ${s.successor ? '' : art('portrait ' + s.personality)}
    </div>
  </section>`;
}

function appointmentOrders(s, orders, consul) {
  return `${tablet(s)}
    <div class="address">
      <div>
        <h3>${consul.name}’s orders <span>Day ${s.turn + 1}</span></h3>
        <p class="intention">“${intention(s, orders)}”</p>
      </div>
    </div>`;
}

export function routeReport(s, orders, actual) {
  const {state, path, aims, supplies} = orders;
  const cost = [supplies.march && `${supplies.march} marching`,
    supplies.hold && `${supplies.hold} at rest`,
    supplies.assault && `${supplies.assault} in battle`].filter(Boolean).join(' · ');
  return `<section class="route-report${actual ? ' actual' : ''}">
    <h3>${colleague(s).name}<span>${actual ? 'Actual orders' : 'If retained'}</span></h3>
    ${reviewMap(s, path, aims)}
    <p class="road">${itinerary(s, path, state)}</p>
    <p class="quote">“${intention(s, orders)}”</p>
    <p>${stores(s, path, supplies)}<br><b>Spent</b> ${cost}.</p>
    <p class="effect">${warning(s, state)}</p>
  </section>`;
}

export function forecastPanel(s, orders) {
  const consul = colleague(s);
  if (s.status !== 'playing') return result(s, consul);
  const {state: next, path, supplies} = orders;
  const danger = next.status === 'lost' || s.hp > next.hp;
  const spent = supplies.march + supplies.assault + supplies.hold;
  const balance = supplies.assault ? `${supplies.assault} in battle` : supplies.hold ? `${supplies.hold} at rest` : '';
  return `<section class="orders">
    ${s.successor ? appointmentOrders(s, orders, consul) : `<div class="forecast">
      ${art('portrait ' + s.personality)}
      <div>
        <h3>${consul.name}’s orders <span>Day ${s.turn + 1}</span></h3>
        <p class="disposition">${consul.title}</p>
        <p class="intention">“${intention(s, orders)}”</p>
      </div>
      <img class="portrait player" src="${player}" alt="You, the consul in white">
    </div>`}
    <dl class="projection">
      <div>
        <dt>${icon('march')}${stages(path.length)}</dt>
        <dd>${itinerary(s, path, next)}</dd>
      </div>
      <div title="${expenditure(supplies)}">
        <dt>${icon('grain')}<span>${spent} <span class="sr-only">${spent === 1 ? 'supply' : 'supplies'} </span>spent</span>
          ${balance ? `<small aria-hidden="true">(${balance})</small>` : ''}
        </dt>
        <dd>${stores(s, path, supplies)}<span class="sr-only">. ${expenditure(supplies)}.</span></dd>
      </div>
    </dl>
    <p class="verdict ${danger ? 'danger' : ''}">${icon(danger ? 'warn' : 'tick')}${warning(s, next)}</p>
  </section>`;
}
