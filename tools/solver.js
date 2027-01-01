import * as engine from '../src/engine.js';

function* candidates(state, rules) {
  yield {type: 'end'};
  for (const to of rules.neighbors(state.p, state)) {
    yield {type: 'step', to};
    yield {type: 'lock', to};
  }
}

// Engine states are plain data with stable field order. Only the dispatch
// text is cosmetic. Keep all other fields, including future variant data.
function stateKey({note, ...state}) {
  return JSON.stringify(state);
}

/** Exhaust the legal game graph, counting distinct positions, not paths. */
export function solve({rules = engine, start = rules.initialState(), actions = candidates, onTransition} = {}) {
  const seen = new Map([[stateKey(start), 0]]);
  let frontier = [{state: start, line: [], id: 0}];
  let winningStates = 0, earliestWinDay = null, winningLine = null;
  const winsByDay = {};
  // A day-five victory is legitimate but does not exercise the new command.
  const afterTransfer = {winningStates: 0, earliestWinDay: null, winningLine: null};

  // Breadth first gives the shortest line for each state. Actions within a
  // day vary, so the first win we encounter need not be the earliest day.
  while (frontier.length) {
    const next = [];
    for (const {state, line, id} of frontier) {
      if (state.status === 'won') {
        winningStates++;
        winsByDay[state.turn] = (winsByDay[state.turn] ?? 0) + 1;
        if (earliestWinDay === null || state.turn < earliestWinDay) {
          earliestWinDay = state.turn;
          winningLine = line;
        }
        if (start.successor && state.turn > engine.transferDay) {
          afterTransfer.winningStates++;
          if (afterTransfer.earliestWinDay === null || state.turn < afterTransfer.earliestWinDay) {
            afterTransfer.earliestWinDay = state.turn;
            afterTransfer.winningLine = line;
          }
        }
        continue;
      }
      if (state.status !== 'playing') continue;

      for (const action of actions(state, rules)) {
        if (!rules.legal(state, action)) continue;
        const child = rules.simulateAction(state, action);
        const key = stateKey(child);
        const prior = seen.get(key);
        const childId = prior ?? seen.size;
        // Keep converging edges visible to analyses without re-expanding them.
        onTransition?.({state, line, action, child, id, childId});
        if (prior !== undefined) continue;
        seen.set(key, childId);
        next.push({state: child, line: [...line, action], id: childId});
      }
    }
    frontier = next;
  }

  return {
    winnable: winningStates > 0,
    reachableStates: seen.size,
    winningStates,
    earliestWinDay,
    winsByDay,
    winningLine,
    ...(start.successor ? {afterTransfer} : {})
  };
}
