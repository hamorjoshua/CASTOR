import {initialState} from '../src/engine.js';
import {solve} from './solver.js';

// A single exhaustive search per consul. Walk the edges backwards from wins
// in day order, so each position inherits its earliest attainable victory.
// Include *all* incoming edges, even when several drafts end at the same camp.
export function studyOpenings(personality, {onHandover, onPosition, region, successor} = {}) {
  const parents = [], wins = [], handovers = [];
  const positions = onPosition && [];
  const result = solve({
    start: initialState(personality, region, successor),
    onTransition({state, line, action, child, id, childId}) {
      if (positions) {
        positions[id] ??= state;
        positions[childId] ??= child;
      }
      (parents[childId] ??= []).push(id);
      if (child.status === 'won') wins.push({id: childId, day: child.turn});
      if (action.type !== 'end') return;
      onHandover?.(state, child);
      if (state.turn === 1) {
        handovers.push({line, childId, immediateDefeat: child.status === 'lost'});
      }
    }
  });

  const earliest = [];
  for (const {id, day} of wins.sort((a, b) => a.day - b.day)) {
    const queue = [id];
    for (const current of queue) {
      if (earliest[current] !== undefined) continue;
      earliest[current] = day;
      queue.push(...(parents[current] ?? []));
    }
  }
  // Cross-check the independent, on-demand inquiry against the solved graph
  // without making normal command-line reports keep every position in memory.
  if (positions) positions.forEach((s, id) => onPosition(s, earliest[id] ?? null));
  const openings = handovers.map(({line, childId, immediateDefeat}) => ({
    line, immediateDefeat, earliestWinDay: earliest[childId] ?? null
  }));
  return {...result, openings};
}

// Compare matching pre-handover armies, not just the number of viable ones.
// A succession can rescue as many openings as it closes.
export function changesToOpenings(fixed, scheduled) {
  const baseline = new Map(fixed.openings.map(o => [JSON.stringify(o.line), o]));
  const changes = {total: baseline.size, viable: 0, rescued: 0, invalidated: 0,
    faster: 0, slower: 0, immediateDefeats: 0};
  for (const opening of scheduled.openings) {
    const key = JSON.stringify(opening.line);
    const old = baseline.get(key);
    if (!old || opening.immediateDefeat !== old.immediateDefeat) {
      throw new Error('The opening handover itself must be identical');
    }
    baseline.delete(key);
    const was = old.earliestWinDay, now = opening.earliestWinDay;
    if (opening.immediateDefeat) changes.immediateDefeats++;
    if (now !== null) changes.viable++;
    if (was === null && now !== null) changes.rescued++;
    if (was !== null && now === null) changes.invalidated++;
    if (was !== null && now !== null) {
      if (now < was) changes.faster++;
      if (now > was) changes.slower++;
    }
  }
  if (baseline.size) throw new Error('Missing opening handovers');
  return changes;
}

// The fixed board gives every consul the same canonical day-one drafts.
// Join on the actual orders so the comparison is independent of display order.
export function compareOpenings(reports) {
  const ids = Object.keys(reports);
  const only = Object.fromEntries(ids.map(id => [id, 0]));
  const positions = new Map();
  for (const id of ids) {
    for (const {line, earliestWinDay} of reports[id].openings) {
      const key = JSON.stringify(line);
      if (!positions.has(key)) positions.set(key, new Map());
      positions.get(key).set(id, earliestWinDay);
    }
  }

  let shared = 0, fastestWithAll = 0;
  for (const days of positions.values()) {
    if (days.size !== ids.length) throw new Error('Campaigns have different opening orders');
    const viable = ids.filter(id => days.get(id) !== null);
    if (viable.length === 1) only[viable[0]]++;
    if (viable.length === ids.length) {
      shared++;
      if (ids.every(id => days.get(id) === reports[id].earliestWinDay)) fastestWithAll++;
    }
  }
  return {only, shared, fastestWithAll};
}
