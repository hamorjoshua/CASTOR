import {approaches, commander, initialState, isTransfer, spectators, original, validAppointment} from './engine.js';
import {geography, heartland, regions} from './geography.js';
import {colleague, consuls} from './consuls.js';

export const coord = p => 'ABCDE'[p % 5] + (Math.floor(p / 5) + 1);
export const stages = count => count + (count === 1 ? ' stage' : ' stages');

export function terrain(s, p) {
  const board = geography(s);
  if (board.mountains.includes(p)) return 'mountains';
  if (board.sea.includes(p)) return 'sea';
  if (s.lock === p) return 'palisade';
  if (s.scars.includes(p)) return 'stronghold';
  if (board.towns.includes(p)) return s.goals.includes(p) ? 'town' : 'ally';
  return board.depots.includes(p) ? 'depot' : 'plain';
}

export function place(s, p) {
  const name = geography(s).townNames[p];
  return name && !s.scars.includes(p) ? `${name} (${coord(p)})` : coord(p);
}

export function outcome(s) {
  if (s.status === 'won') return 'All four towns have sworn allegiance to the Republic.';
  const {townNames} = geography(s);
  const sack = s.scars.find(p => townNames[p]);
  if (sack != null) return `${townNames[sack]} was sacked. ${s.hp ? 'The Senate recalls the army.' : 'The army fell.'}`;
  if (!s.hp) return 'The army has fallen. No troops remain in the field.';
  return 'The season ended before all four towns pledged allegiance.';
}

export function stores(s, path, supplies) {
  if (supplies) {
    const {forage, depots} = supplies;
    return [`${s.energy} in camp`, forage && `${forage} forage`, depots && `${depots} depot`].filter(Boolean).join(' + ');
  }
  const resupply = path.some(p => s.cd[geography(s).depots.indexOf(p)] === 0);
  const camp = s.energy === 6 ? '6 in camp · full' : `${s.energy} in camp + 1 forage`;
  return resupply ? camp + ' + depot' : camp;
}

const units = n => `${n} ${n === 1 ? 'supply' : 'supplies'}`;
export function expenditure({march, assault, hold}) {
  return [march && `${units(march)} on the march`, assault && `${units(assault)} in the assault`, hold && `${units(hold)} in camp`]
    .filter(Boolean).join(' and ');
}

// The consul voices his objective. The actual march may stop short of it.
export function intention(s, {aims}) {
  const [first, second] = aims;
  if (!first) return '';
  const at = coord(first.target);
  switch (first.motive) {
    case 'battle': return first.target === s.p ? `Renew the assault at ${at}.` : `${at} is the nearest camp. We strike at dawn.`;
    case 'provisions': return second?.motive === 'plunder'
      ? `Grain at ${at} first. Then plunder ${coord(second.target)}.`
      : `Stores are low. Take the grain at ${at}.`;
    case 'plunder':
      if (!s.energy) return `One stage to ${at}. Take the spoils.`;
      return s.energy > 2 ? `We have grain. Plunder ${at}.` : `No depot is open. Plunder ${at}.`;
    case 'wait': return `No spoils within a stage. Stay at ${at}.`;
    case 'shelter': return first.target === s.p ? `Stay behind the walls of ${at}.` : `Seek shelter behind the walls of ${at}.`;
    case 'retreat':
      if (first.target === s.p) return `The home camp is safe. Hold at ${at}.`;
      return s.hp < 6 ? `We have lost men. Fall back to ${at}.` : `No allied refuge. Retire to ${at}.`;
    case 'ovation': {
      const audience = spectators(s, first.target);
      return `Let ${geography(s).townNames[audience]} see my standard at ${at}.`;
    }
    case 'display': {
      const roads = ['no', 'one', 'two', 'three', 'four'][approaches(s, first.target)];
      return `At ${at} they’ll see me from ${roads} roads.`;
    }
    case 'blocked': return commander(s) === 'coward' ? `No safe road. Hold at ${at}.` : `The road is closed. Hold at ${at}.`;
  }
}

export function warning(s, next) {
  const sack = s.goals.find(p => !next.goals.includes(p));
  const loss = s.hp > next.hp ? ' · −2 strength' : '';
  if (sack != null) return `${geography(s).townNames[sack]} sacked${next.hp ? loss : ' · army lost'} · defeat`;
  if (!next.hp) return 'The army will fall in the assault.';
  if (next.status === 'lost') return `End of season${loss} · defeat`;
  return `${loss ? 'Assault · −2 strength' : 'No losses'} · ${next.energy} supplies on day ${next.turn}`;
}

// The journal records only orders that were sealed. Undo never touches it.
export function dispatches(draft, orders) {
  const first = draft[0], s = draft.at(-1);
  const count = draft.filter((d, i) => i && d.p !== draft[i - 1].p).length;
  const entries = [count ? `We marched ${stages(count)} to ${place(s, s.p)}.` : 'The army held its position.'];
  if (s.lock !== null) entries.push(`A garrison was posted at ${coord(s.lock)}.`);
  for (const p of first.goals) {
    if (!s.goals.includes(p)) entries.push(`${geography(s).townNames[p]} pledged allegiance.`);
  }
  if (first.hp > s.hp) entries.push(`The army lost ${first.hp - s.hp} strength.`);
  const record = [{day: s.turn, text: entries.join(' ')}];
  if (!orders) {
    record[0].text += ' ' + outcome(s);
    return record;
  }

  record[0].text += ` We left ${units(s.energy)} in camp.`;
  const next = orders.state;
  const handover = isTransfer(s)
    ? `Consul ${consuls[s.personality].name} surrendered the standard to Consul ${colleague(s).name}.`
    : `Command passed to Consul ${colleague(s).name}.`;
  const report = [`${handover} “${intention(s, orders)}” ${orders.path.length ?
    `He marched ${stages(orders.path.length)} to ${place(s, next.p)}.` : 'The army remained in place.'}`];
  if (orders.supplies.depots) report.push(`The depots yielded ${units(orders.supplies.depots)}.`);
  report.push(`The army used ${expenditure(orders.supplies)}.`);
  if (next.hp < s.hp) report.push('The assault cost 2 strength.');
  if (next.status !== 'playing') report.push(outcome(next));
  return [...record, {day: s.turn + 1, text: report.join(' ')}];
}

export const saveVersion = 5;
export const newCampaign = (personality, region, successor) =>
  ({army: initialState(personality, region, successor), journal: [], orders: []});

// Both the board and the finite inquiry need a valid day and region. Live
// armies cannot contain the extra camp created by a sacked town.
export function validArmy(s) {
  if (!s || !validAppointment(s.personality, s.successor) || !regions.includes(s.region)) return false;
  const {roads, towns, camps, depots} = geography(s);
  const square = p => Number.isInteger(p) && !!roads[p]?.length;
  const playing = s.status === 'playing';
  return ['playing', 'won', 'lost'].includes(s.status) &&
    Number.isInteger(s.turn) && s.turn >= 1 && s.turn <= 12 && (!playing || s.turn % 2 === 1) &&
    Number.isInteger(s.energy) && s.energy >= 0 && s.energy <= 6 &&
    [0, 2, 4, 6].includes(s.hp) && (!playing || s.hp > 0) &&
    [0, 3, 6, 9, 12].includes(s.score) && (s.score === 12) === (s.status === 'won') &&
    square(s.p) && (s.lock === null || square(s.lock)) &&
    Array.isArray(s.cd) && s.cd.length === depots.length && s.cd.every(n => [0,1,2].includes(n)) &&
    Array.isArray(s.goals) && s.goals.every(p => towns.includes(p)) &&
    new Set(s.goals).size === s.goals.length &&
    Array.isArray(s.scars) && camps.every(p => s.scars.includes(p)) &&
    s.scars.every(p => camps.includes(p) || towns.includes(p)) &&
    (!playing || (s.scars.length === camps.length && s.score + s.goals.length * 3 === 12));
}

// The shared shell returns current-version saves directly. Check those and
// migrated saves at the same boundary before using them to render the map.
export function validCampaign(campaign) {
  return validArmy(campaign?.army) && (campaign.orders === undefined || Array.isArray(campaign.orders)) &&
    Array.isArray(campaign.journal) && campaign.journal.every(entry =>
      Number.isInteger(entry?.day) && typeof entry.text === 'string');
}

export function migrate({version, state}) {
  // Version four already has a complete order log, including any replay
  // checkpoint and any earlier import anchor. Keep all three intact.
  if (version === 4) return validCampaign(state) && !state.army.successor ? state : undefined;
  if (![1, 2, 3].includes(version)) return;
  const army = version === 1 ? state : state?.army;
  const journal = version >= 2 && Array.isArray(state?.journal) ? state.journal : [];
  const personality = version === 3 ? army?.personality : original;
  // Earlier saves contain prose, not the exact route of each player order.
  const campaign = {army: {...army, personality, region: heartland}, journal};
  if (validCampaign(campaign)) return campaign;
}
