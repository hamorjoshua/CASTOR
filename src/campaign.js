import {chargers, goals, walls, initialState, original} from './engine.js';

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

export function stores(s, path) {
  const resupply = path.some(p => s.cd[chargers.indexOf(p)] === 0);
  const camp = s.energy === 6 ? '6 in camp · full' : `${s.energy} in camp + 1 forage`;
  return resupply ? camp + ' + depot' : camp;
}

export function warning(s, next) {
  const sack = s.goals.find(p => !next.goals.includes(p));
  if (sack != null) return next.hp
    ? `The sack of ${towns.get(sack)} will mean defeat.`
    : `${towns.get(sack)} will be sacked. Army lost.`;
  if (!next.hp) return 'The army will fall in the assault.';
  if (next.status === 'lost') return 'The season will end in defeat.';
  if (s.hp > next.hp) return 'The assault will cost 2 strength.';
  return 'No towns or troops at risk.';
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

  record[0].text += ` Supplies left in camp: ${s.energy}.`;
  const next = orders.state;
  const report = [`Command passed to Consul Vellor. ${orders.path.length ?
    `He marched ${stages(orders.path.length)} to ${place(s, next.p)}.` : 'The army remained in place.'}`];
  if (next.hp < s.hp) report.push('The assault cost 2 strength.');
  if (next.status !== 'playing') report.push(outcome(next));
  return [...record, {day: s.turn + 1, text: report.join(' ')}];
}

export const saveVersion = 3;
export const newCampaign = personality => ({army: initialState(personality), journal: []});

export function migrate({version, state}) {
  if (version !== 1 && version !== 2) return;
  const army = version === 1 ? state : state?.army;
  if (![army?.goals, army?.scars, army?.cd].every(Array.isArray)) return;
  const journal = version === 2 && Array.isArray(state.journal) ? state.journal : [];
  return {army: {...army, personality: original}, journal};
}
