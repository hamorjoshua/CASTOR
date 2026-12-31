import {approaches, chargers, goals, walls, initialState, neighbors, original, personalities} from './engine.js';
import {colleague} from './consuls.js';

const towns = new Map([[1, 'Velora'], [9, 'Nerium'], [15, 'Albara'], [23, 'Sentina']]);
export const coord = p => 'ABCDE'[p % 5] + (Math.floor(p / 5) + 1);
export const stages = count => count + (count === 1 ? ' stage' : ' stages');

export function terrain(s, p) {
  if (walls.includes(p)) return 'mountains';
  if (s.lock === p) return 'palisade';
  if (s.scars.includes(p)) return 'stronghold';
  if (goals.includes(p)) return s.goals.includes(p) ? 'town' : 'ally';
  return chargers.includes(p) ? 'depot' : 'plain';
}

export function place(s, p) {
  const name = towns.get(p);
  return name && !s.scars.includes(p) ? `${name} (${coord(p)})` : coord(p);
}

export function outcome(s) {
  if (s.status === 'won') return 'All four towns have sworn allegiance to the Republic.';
  const sack = s.scars.find(p => towns.has(p));
  if (sack != null) return `${towns.get(sack)} was sacked. ${s.hp ? 'The Senate recalls the army.' : 'The army fell.'}`;
  if (!s.hp) return 'The army has fallen. No troops remain in the field.';
  return 'The season ended before all four towns pledged allegiance.';
}

export function stores(s, path, supplies) {
  if (supplies) {
    const {forage, depots} = supplies;
    return [`${s.energy} in camp`, forage && `${forage} forage`, depots && `${depots} depot`].filter(Boolean).join(' + ');
  }
  const resupply = path.some(p => s.cd[chargers.indexOf(p)] === 0);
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
      if (first.target === s.p) return `The mountains guard us here at ${at}.`;
      return s.hp < 6 ? `We have lost men. Fall back to ${at}.` : `No allied refuge. Retire to ${at}.`;
    case 'ovation': {
      const audience = neighbors(first.target).find(q => towns.has(q));
      return `Let ${towns.get(audience)} see my standard at ${at}.`;
    }
    case 'display': {
      const roads = ['no', 'one', 'two', 'three', 'four'][approaches(s, first.target)];
      return `At ${at} they’ll see me from ${roads} roads.`;
    }
    case 'blocked': return s.personality === 'coward' ? `No safe road. Hold at ${at}.` : `The road is closed. Hold at ${at}.`;
  }
}

export function warning(s, next) {
  const sack = s.goals.find(p => !next.goals.includes(p));
  const loss = s.hp > next.hp ? ' · −2 strength' : '';
  if (sack != null) return `${towns.get(sack)} sacked${next.hp ? loss : ' · army lost'} · defeat`;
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
    if (!s.goals.includes(p)) entries.push(`${towns.get(p)} pledged allegiance.`);
  }
  if (first.hp > s.hp) entries.push(`The army lost ${first.hp - s.hp} strength.`);
  const record = [{day: s.turn, text: entries.join(' ')}];
  if (!orders) {
    record[0].text += ' ' + outcome(s);
    return record;
  }

  record[0].text += ` We left ${units(s.energy)} in camp.`;
  const next = orders.state;
  const report = [`Command passed to Consul ${colleague(s).name}. “${intention(s, orders)}” ${orders.path.length ?
    `He marched ${stages(orders.path.length)} to ${place(s, next.p)}.` : 'The army remained in place.'}`];
  if (orders.supplies.depots) report.push(`The depots yielded ${units(orders.supplies.depots)}.`);
  report.push(`The army used ${expenditure(orders.supplies)}.`);
  if (next.hp < s.hp) report.push('The assault cost 2 strength.');
  if (next.status !== 'playing') report.push(outcome(next));
  return [...record, {day: s.turn + 1, text: report.join(' ')}];
}

export const saveVersion = 3;
export const newCampaign = personality => ({army: initialState(personality), journal: []});

// The shared shell returns current-version saves directly. Check those and
// migrated saves at the same boundary before using them to render the map.
export function validCampaign(campaign) {
  const s = campaign?.army;
  return personalities.includes(s?.personality) &&
    ['playing', 'won', 'lost'].includes(s.status) &&
    [s.turn, s.p, s.energy, s.hp, s.score].every(Number.isInteger) &&
    [s.goals, s.scars, s.cd].every(Array.isArray) &&
    Array.isArray(campaign.journal) && campaign.journal.every(entry =>
      Number.isInteger(entry?.day) && typeof entry.text === 'string');
}

export function migrate({version, state}) {
  if (version !== 1 && version !== 2) return;
  const army = version === 1 ? state : state?.army;
  const journal = version === 2 && Array.isArray(state?.journal) ? state.journal : [];
  const campaign = {army: {...army, personality: original}, journal};
  if (validCampaign(campaign)) return campaign;
}
