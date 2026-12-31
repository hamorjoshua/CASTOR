import {commander, transferDay} from './engine.js';
import {consuls} from './consuls.js';
import {art} from './symbols.js';

export const pairing = s => `${consuls[s.personality].name} → ${consuls[s.successor].name}`;

// A diptych has two fixed leaves. Highlight the actual next march, including
// on day five, but keep the outgoing portrait until the transfer is sealed.
export function tablet(s, {brief = false, transferring = false} = {}) {
  const changed = s.turn >= transferDay || transferring;
  const leaf = (id, days, first) => {
    const c = consuls[id];
    const active = !brief && id === commander(s);
    const pose = first && changed ? ' dismissed' : transferring && active ? ' advance' : '';
    return `<div class="leaf${active ? ' appointed' : ''}">
      ${art('portrait ' + id + pose)}
      <div>
        <b>${brief ? c.fullName : c.name}${active && s.status === 'playing' ?
          `<small class="next-day">Day ${s.turn + 1}</small>` : ''}</b>
        <span class="term">Days ${days}</span>
        ${brief ? `<span class="office">${c.title}</span>` : ''}
      </div>
      ${brief ? `<span class="character">${c.description}</span>` : ''}
    </div>`;
  };
  return `<div class="tablet${brief ? ' commission' : ''}" role="group" aria-label="Succession · days of command">
    ${leaf(s.personality, '2 &amp; 4', true)}
    ${leaf(s.successor, '6, 8, 10, 12', false)}
  </div>`;
}

export function transfer(s) {
  return `<div class="ceremony">
    ${art('regalia eagle')}
    <div><h3>Change of command</h3>
      <p>${consuls[s.personality].name} yields the standard to ${consuls[s.successor].name}.</p>
    </div>
    ${art('regalia wax')}
  </div>`;
}

// An early ending leaves the second appointment unfulfilled.
export function dispatch(s) {
  const first = consuls[s.personality].name, next = consuls[s.successor].name;
  const text = s.turn >= transferDay
    ? `${next} took the standard from ${first} on day 6.${s.status === 'playing' ? ' He commands on the remaining even days.' : ''}`
    : s.status === 'playing'
      ? `By order of the Senate, ${next} will relieve ${first} at the close of day 5. He inherits the army as you leave it.`
      : `The campaign ended before ${next} could relieve ${first}.`;
  return `<div class="decree">
    ${art('regalia scroll')}
    <div><b>Consular appointments</b>${text}</div>
    ${art('regalia wax')}
  </div>${tablet(s)}`;
}
