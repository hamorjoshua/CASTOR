import test from 'node:test';
import assert from 'node:assert/strict';
import {forecast, initialState, legal, simulateAction} from '../src/engine.js';
import {studyOpenings} from '../tools/openings.js';

const campaigns = {
  glory: {
    reachableStates: 94627, winningStates: 225, earliestWinDay: 7,
    winsByDay: {7: 7, 9: 77, 11: 141}, viable: 95, immediate: 121
  },
  greedy: {
    reachableStates: 121408, winningStates: 465, earliestWinDay: 7,
    winsByDay: {7: 20, 9: 154, 11: 291}, viable: 140, immediate: 146
  },
  coward: {
    reachableStates: 53055, winningStates: 83, earliestWinDay: 9,
    winsByDay: {9: 22, 11: 61}, viable: 106, immediate: 0
  },
  vain: {
    reachableStates: 82039, winningStates: 117, earliestWinDay: 7,
    winsByDay: {7: 3, 9: 31, 11: 83}, viable: 90, immediate: 28
  }
};

// The same legal day-one drafts in each campaign. Numbers are earliest
// winning days, "lost" is immediate, null is a live but unwinnable position.
const forks = [
  {steps: [], glory: 'lost', greedy: 'lost', coward: null, vain: 11},
  {steps: [13], lock: 12, glory: 'lost', greedy: 'lost', coward: null, vain: 9},
  {steps: [7, 2], lock: 7, glory: 'lost', greedy: 'lost', coward: 11, vain: 'lost'},
  {steps: [17, 22, 21, 22, 17], glory: null, greedy: 7, coward: null, vain: null},
  {steps: [11, 10, 5, 10, 15, 20, 21, 22], lock: 17, glory: 9, greedy: 'lost', coward: 11, vain: 11},
  {steps: [11, 10, 5, 10, 15, 20, 21, 22, 23, 24], glory: 'lost', greedy: 'lost', coward: 9, vain: null}
];

function replay(id, line) {
  let s = initialState(id);
  for (const action of line) {
    assert.ok(legal(s, action));
    const next = simulateAction(s, action);
    if (action.type === 'end') assert.deepEqual(next, forecast(s).state);
    s = next;
  }
  return s;
}

for (const [id, expected] of Object.entries(campaigns)) {
  test(`${id} exhausts the fixed board and replays an earliest victory`, () => {
    const {winningLine, openings, winnable, ...counts} = studyOpenings(id);
    const {viable, immediate, ...summary} = expected;
    assert.equal(winnable, true);
    assert.deepEqual(counts, summary);
    const last = replay(id, winningLine);
    assert.equal(last.status, 'won');
    assert.equal(last.turn, expected.earliestWinDay);
    assert.equal(last.score, 12);

    assert.equal(openings.length, 399);
    assert.equal(openings.filter(o => o.earliestWinDay !== null).length, viable);
    assert.equal(openings.filter(o => o.immediateDefeat).length, immediate);
    const results = new Map();
    for (const {line, immediateDefeat, earliestWinDay} of openings) {
      const s = replay(id, line);
      const orders = forecast(s);
      assert.deepEqual(simulateAction(s, {type: 'end'}), orders.state);
      assert.equal(orders.state.status === 'lost', immediateDefeat);
      if (immediateDefeat) assert.equal(earliestWinDay, null);
      results.set(JSON.stringify(s), immediateDefeat ? 'lost' : earliestWinDay);
      if (id === 'coward') {
        assert.equal(s.hp, orders.state.hp);
        assert.ok(orders.path.every(p => !s.scars.includes(p) && !s.goals.includes(p)));
      }
    }
    for (const fork of forks) {
      const line = fork.steps.map(to => ({type: 'step', to}));
      if (fork.lock != null) line.push({type: 'lock', to: fork.lock});
      assert.equal(results.get(JSON.stringify(replay(id, line))), fork[id], JSON.stringify(line));
    }
  });
}
