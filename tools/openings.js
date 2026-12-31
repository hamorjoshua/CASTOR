import {initialState} from '../src/engine.js';
import {solve} from './solver.js';

// A single exhaustive search per consul. Walk the edges backwards from wins
// in day order, so each position inherits its earliest attainable victory.
// Include *all* incoming edges, even when several drafts end at the same camp.
export function studyOpenings(personality, {onHandover} = {}) {
  const parents = [], wins = [], handovers = [];
  const result = solve({
    start: initialState(personality),
    onTransition({state, line, action, child, id, childId}) {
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
  const openings = handovers.map(({line, childId, immediateDefeat}) => ({
    line, immediateDefeat, earliestWinDay: earliest[childId] ?? null
  }));
  return {...result, openings};
}
