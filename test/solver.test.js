import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState, legal, simulateAction, forecast} from '../src/engine.js';
import {solve} from '../tools/solver.js';

test('the fixed board matches its baseline and the earliest win replays', () => {
  const {winningLine, ...summary} = solve();
  assert.deepEqual(summary, {
    winnable: true,
    reachableStates: 94627,
    winningStates: 225,
    earliestWinDay: 7,
    winsByDay: {7: 7, 9: 77, 11: 141}
  });

  let state = initialState();
  for (const action of winningLine) {
    assert.ok(legal(state, action));
    const next = simulateAction(state, action);
    if (action.type === 'end') assert.deepEqual(next, forecast(state).state);
    state = next;
  }
  assert.equal(state.status, 'won');
  assert.equal(state.turn, summary.earliestWinDay);
});

test('a last day without supplies has only a losing handover', () => {
  const start = {...initialState(), turn: 11, energy: 0};
  const before = structuredClone(start);
  assert.deepEqual(solve({start}), {
    winnable: false,
    reachableStates: 2,
    winningStates: 0,
    earliestWinDay: null,
    winsByDay: {},
    winningLine: null
  });
  assert.deepEqual(start, before);
});

test('a campaign already won needs no orders', () => {
  const start = {...initialState(), turn: 9, goals: [], score: 12, status: 'won'};
  const result = solve({start});
  assert.equal(result.reachableStates, 1);
  assert.equal(result.earliestWinDay, 9);
  assert.deepEqual(result.winningLine, []);
});

test('variant actions can converge on a win or reach an earlier day in more actions', () => {
  const rules = {
    initialState: () => ({turn: 1, status: 'playing', route: null}),
    legal: (s, a) => a.type !== 'forbidden',
    simulateAction(s, a) {
      if (a.type === 'prepare') return {...s, route: a.route};
      if (a.type === 'wait') return {...s, status: 'won', turn: 5};
      return {...s, status: 'won', turn: 3, note: a.type};
    }
  };
  const actions = s => s.route === null
    ? [{type: 'wait'}, {type: 'prepare', route: 'east'}, {type: 'prepare', route: 'west'}, {type: 'forbidden'}]
    : [{type: 'march'}, {type: 'advance'}];
  const result = solve({rules, actions});
  assert.equal(result.reachableStates, 6);
  assert.deepEqual(result.winsByDay, {3: 2, 5: 1});
  assert.equal(result.winningStates, 3);
  assert.equal(result.earliestWinDay, 3);
  assert.deepEqual(result.winningLine, [{type: 'prepare', route: 'east'}, {type: 'march'}]);
});
