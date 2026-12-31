import test from 'node:test';
import assert from 'node:assert/strict';
import {forecast, initialState, legal, simulateAction} from '../src/engine.js';
import {studyOpenings} from '../tools/openings.js';

const campaigns = {
  greedy: {
    reachableStates: 121408, winningStates: 465, earliestWinDay: 7,
    winsByDay: {7: 20, 9: 154, 11: 291}, viable: 140, immediate: 146
  },
  coward: {
    reachableStates: 53055, winningStates: 83, earliestWinDay: 9,
    winsByDay: {9: 22, 11: 61}, viable: 106, immediate: 0
  }
};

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
    for (const {line, immediateDefeat, earliestWinDay} of openings) {
      const s = replay(id, line);
      const orders = forecast(s);
      assert.deepEqual(simulateAction(s, {type: 'end'}), orders.state);
      assert.equal(orders.state.status === 'lost', immediateDefeat);
      if (immediateDefeat) assert.equal(earliestWinDay, null);
      if (id === 'coward') {
        assert.equal(s.hp, orders.state.hp);
        assert.ok(orders.path.every(p => !s.scars.includes(p) && !s.goals.includes(p)));
      }
    }
  });
}
